// src/engine/combat/resolve.js
//
// Step 3 of the build order: the resolver. This is the only file in combat/
// that touches randomness, and it satisfies the contract in section 3 of
// docs/PHASE2_COMBAT_PLAN.md.
//
// Four rules, all enforced by the harness tests:
//   1. Pure with respect to `world` — casualties are returned as intent.
//   2. Never Math.random(). The injected `random` only.
//   3. No I/O, no Date.now().
//   4. No wall-clock or timestamps in the events. Reports get diffed.
//
// ── Why this is a factory ──────────────────────────────
//
// Stamina, morale and rounds-in-contact persist across rounds, and none of them
// live in the harness world model — the resolver may not mutate world, and the
// runner only applies casualties. So that state lives here, in a closure, one
// per run. `createCombatResolver()` hands back a fresh resolver with empty
// state; reusing one across two runs would leak the first battle into the
// second and break the reproducibility guarantee that the whole harness exists
// to provide.
//
// The state is still fully determined by (scenario, seed), so determinism holds.

const T = require('./tables')
const R = require('./ratings')
const D = require('./damage')
const P = require('./perks')
const { getUnit } = require('../world')
const { samePosition } = require('../map/labels')
const { crowdingByUnit } = require('../movement/occupancy')
const { missileRange } = require('./ranged')

/**
 * @param {Object} [options]
 * @param {number} [options.roundsPerTurn]  ten-minute rounds resolved per
 *   player turn. [Q1, elastic time] A turn in contact is several rounds; the
 *   scenario runner drives one turn at a time, so this is where the two clocks
 *   meet. Default 1 — one call, one round — which is what the three tactical
 *   scenarios were scripted against.
 * @param {number} [options.pace]  the share of a round fought per call
 *   (tables.PACE). Default 1, a whole round: the duel harness and the
 *   balance matrix. A battle passes PACE.PER_TICK.
 * @param {string} [options.situation]  key into SITUATION_CHAOS
 * @param {Object} [options.prepared]  unitId -> boolean, overriding the
 *   movement inference below.
 * @param {Object} [options.charging]  unitId -> boolean, likewise.
 *
 *   Both exist for the balance harness, which places two units already in
 *   contact and never moves them. With no movement there is nothing to infer
 *   from, and these are not the same question: a unit can close into contact
 *   without being prepared, and hold ground without being braced. Separating
 *   them is what lets the matrix ask "does cavalry lose a melee it did not
 *   choose?" — which is a design assertion, and unanswerable if arriving in
 *   contact and standing to receive cannot be told apart.
 * @returns {Function} a resolver matching the harness contract, with
 *   `.getState(unitId)` and `.snapshot()` attached for the balance harness.
 */
function createCombatResolver(options = {}) {
  const roundsPerTurn = options.roundsPerTurn ?? 1
  const pace = options.pace ?? 1
  const situation = options.situation ?? 'meeting_engagement'
  const preparedOverride = options.prepared ?? null
  const chargingOverride = options.charging ?? null

  // unitId -> { stamina, morale, routed, routedOnTurn }
  const unitState = new Map()
  // "aId|bId" -> rounds this pair has been in contact
  const contactRounds = new Map()
  // unitId -> position at the end of the previous turn
  const lastPositions = new Map()

  function stateFor(unit) {
    let state = unitState.get(unit.id)
    if (!state) {
      state = {
        stamina: R.staminaPool(unit),
        // The men of an officer who has lost faith in his Commander come to
        // the field in worse heart (tables.LOYALTY).
        morale: T.MORALE.START + (unit.officer && !unit.officer.headless &&
          Number.isFinite(Number(unit.officer.loyalty)) && Number(unit.officer.loyalty) <= T.LOYALTY.DISLOYAL ? T.LOYALTY.DISLOYAL_MORALE : 0),
        // Morale floors at zero, which loses information exactly when it is
        // needed most: two units both at zero look identical to the rout
        // tiebreak. This keeps the undamped running total so "who is worse
        // off" always has an answer. It is never read as morale.
        moraleDamageTaken: 0,
        // Fractional casualties owed but not yet inflicted. Carried between
        // rounds so that repeated rounding does not quantise away differences
        // smaller than one man — see the note in damage.casualtiesFrom.
        casualtyRemainder: 0,
        routed: false,
        routedOnTurn: null
      }
      // The heart it came to the field with: what taking heart from its
      // own success never lifts it above (tables.WINNING).
      state.startMorale = state.morale
      unitState.set(unit.id, state)
    }
    return state
  }

  // This ten minutes' fighting for a unit (ruled 2026-11-30: men who are
  // winning do not break): the men it felled and lost, in every fight and
  // by every missile, whether it was driven back, its heart as the ten
  // minutes began, and the heart it lost to each cause, for the reason it
  // broke. Begun afresh the first time the unit is touched in a tick.
  function tickFor(state, turn) {
    const key = turn ?? null
    if (!state.tick || state.tick.turn !== key) {
      state.tick = { turn: key, dealt: 0, lost: 0, driven: false, flanked: false, startMorale: state.morale, wasShaken: Boolean(state.hasRallied) && state.morale <= T.MORALE.ROUT_THRESHOLD, parts: {} }
    }
    return state.tick
  }

  function resolveCombat({ engagements, world, random, turn, tieKey = null }) {
    const casualties = new Map()
    const events = []
    // Units that broke this turn. Reported alongside casualties so the scenario
    // runner can end an engagement on a rout: a broken unit is out of the fight,
    // and without this the runner only knows about destruction and reports a
    // decided battle as 'undecided'.
    const routed = []
    // Shoves strong enough to move a unit. The resolver stays pure - it
    // reports the shove, and the phase 4 battle runner applies the tile loss
    // (and with it the crest rule, since terrain is read from position).
    const pushes = []

    // Flanking: a unit caught in several engagements at once is attacked from
    // more directions than it can face. Each of its opponents gains a small
    // flat attack bonus per extra engagement, capped - see tables.FLANKING.
    // Impossible in a duel, so the balance matrix never sees this branch.
    const engagementCounts = new Map()
    for (const e of engagements) {
      engagementCounts.set(e.aId, (engagementCounts.get(e.aId) ?? 0) + 1)
      engagementCounts.set(e.bId, (engagementCounts.get(e.bId) ?? 0) + 1)
    }
    const flankBonusAgainst = (targetId) => {
      const extra = (engagementCounts.get(targetId) ?? 1) - 1
      return T.FLANKING.ATTACK_PER_EXTRA_ENGAGEMENT * Math.min(T.FLANKING.CAP, Math.max(0, extra))
    }

    // Who moved this turn. The contract gives the resolver no movement report,
    // but it does give the world every turn, so comparing positions recovers
    // it. This is what answers [Q5]: the unit that moved into contact
    // carries the charge momentum, and a unit that held is prepared.
    //
    // The turn contact is first made is the awkward one: the resolver is only
    // called when an engagement exists, so on that turn there is no previous
    // position for anybody and movement is genuinely unknown. The two
    // consumers want opposite defaults, and each gets the conservative one:
    //
    //   charging  unknown -> yes. Contact was just made, so somebody closed
    //             the distance; assuming otherwise would mean a cavalry charge
    //             never fires on the round of impact, which is the only round
    //             it is supposed to fire on.
    //   prepared  unknown -> no. A defensive bonus we cannot verify is not
    //             awarded. From the second round on, holding is observable and
    //             the bonus applies.
    const charging = new Map()
    const held = new Map()
    for (const unit of world.units) {
      const previous = lastPositions.get(unit.id)
      charging.set(unit.id, previous === undefined || !samePosition(previous, unit.position))
      held.set(unit.id, previous !== undefined && samePosition(previous, unit.position))
    }

    // Crowding (Stage 3): friends packed onto one tile fight worse, and at
    // the worst tier lose heart each round. Read from the world, so it needs
    // no extra input and a duel never sees it.
    const crowding = crowdingByUnit(world)
    const crowdingPenalty = (unit) => crowding.get(unit.id)?.combat ?? 0
    const fighting = [...new Set(engagements.flatMap(e => [e.aId, e.bId]))].sort()
    for (const id of fighting) {
      const unit = getUnit(world, id)
      if (!unit) continue
      const tick = tickFor(stateFor(unit), turn)
      if ((engagementCounts.get(id) ?? 1) > 1) tick.flanked = true
    }

    for (let round = 0; round < roundsPerTurn; round++) {
      for (const id of fighting) {
        const unit = getUnit(world, id)
        const loss = unit ? (crowding.get(id)?.morale ?? 0) : 0
        if (!loss) continue
        const state = stateFor(unit)
        if (state.routed) continue
        state.morale = Math.max(0, state.morale - loss)
        state.moraleDamageTaken += loss
        lostTo(tickFor(state, turn), 'crowded', loss)
      }

      // The fights of a round are taken one after another, and a unit in
      // two takes its second blow after its first: given the battle's
      // tie-break (`tieKey`), in its seeded order each round, not by name.
      const inOrder = tieKey ? [...engagements].sort((x, y) => tieKey(x, round) - tieKey(y, round)) : engagements
      for (const engagement of inOrder) {
        const a = getUnit(world, engagement.aId)
        const b = getUnit(world, engagement.bId)
        if (!a || !b) continue

        const key = `${engagement.aId}|${engagement.bId}`
        const roundsInContact = contactRounds.get(key) ?? 0

        // One chaos roll PER SIDE, per engagement, per round — always in a/b
        // order, and always drawn before any decision to skip, so the stream
        // stays comparable when a rule above it changes. That is the point of
        // seeding at all.
        //
        // Per side, not shared. [locked decision 6] leans on chaos to break the
        // mutual-rout deadlock: "the fight continues until asymmetry emerges
        // (chaos guarantees it eventually does)". A single shared roll applied
        // to two identical units on identical terrain is perfectly symmetric
        // and guarantees the opposite — every mirror match ran to the hard cap
        // as a stalemate until this was split in two. Chaos is still one
        // channel; it just lands on each side separately, which is what makes
        // "no two matchups play out the same" true within a matchup as well as
        // between them.
        const aRoll = random() * T.CHAOS.ROLL_MAX
        const bRoll = random() * T.CHAOS.ROLL_MAX

        const aState = stateFor(a)
        const bState = stateFor(b)

        // Surprise (Stage 3): only on the round contact is made. The battle
        // runner decides who was caught unawares and says so on the
        // engagement.
        const surprised = roundsInContact === 0 ? (engagement.surprisedBy ?? []) : []
        const aSurprises = surprised.includes(a.id)
        const bSurprises = surprised.includes(b.id)
        // (The Celts' fury shakes harder: combat/perks.js.)
        if (aSurprises && !bState.routed) {
          const shock = T.SURPRISE.MORALE * P.surpriseWeight(a)
          bState.morale = Math.max(0, bState.morale - shock)
          bState.moraleDamageTaken += shock
          lostTo(tickFor(bState, turn), 'surprise', shock)
        }
        if (bSurprises && !aState.routed) {
          const shock = T.SURPRISE.MORALE * P.surpriseWeight(b)
          aState.morale = Math.max(0, aState.morale - shock)
          aState.moraleDamageTaken += shock
          lostTo(tickFor(aState, turn), 'surprise', shock)
        }

        // A routed unit is out of the fight. Pursuit casualties and flight
        // across the map are phase 4, when combat meets movement.
        if (aState.routed || bState.routed) continue
        if (a.strength <= 0 || b.strength <= 0) continue

        // Prepared: held ground this turn. [notebook] "a formation set and
        // braced for an incoming attack" — the phase 2 abstraction that named
        // formations refine in phase 8.
        const aPrepared = preparedOverride?.[a.id] ?? held.get(a.id)
        const bPrepared = preparedOverride?.[b.id] ?? held.get(b.id)

        const aChaos = chaosFor(aRoll, engagement.aTerrain, situation, aPrepared)
        const bChaos = chaosFor(bRoll, engagement.bTerrain, situation, bPrepared)

        const aCtx = {
          stamina: aState.stamina,
          roundsInContact: chargeRoundFor(a, chargingOverride?.[a.id] ?? charging.get(a.id), roundsInContact),
          terrain: engagement.aTerrain,
          enemyTerrain: engagement.bTerrain,
          chaos: aChaos,
          prepared: aPrepared,
          bonusAttack: flankBonusAgainst(b.id) + (aSurprises ? T.SURPRISE.ATTACK : 0),
          surprise: aSurprises,
          crowding: crowdingPenalty(a),
          // A camp battle's (battle/camp.js): fighting from inside its own
          // camp, or carrying it. Zero in every other battle.
          bonusDefense: engagement.aCampDefense ?? 0,
          burden: engagement.aBurden ?? 0
        }
        const bCtx = {
          stamina: bState.stamina,
          roundsInContact: chargeRoundFor(b, chargingOverride?.[b.id] ?? charging.get(b.id), roundsInContact),
          terrain: engagement.bTerrain,
          enemyTerrain: engagement.aTerrain,
          chaos: bChaos,
          prepared: bPrepared,
          bonusAttack: flankBonusAgainst(a.id) + (bSurprises ? T.SURPRISE.ATTACK : 0),
          surprise: bSurprises,
          crowding: crowdingPenalty(b),
          bonusDefense: engagement.bCampDefense ?? 0,
          burden: engagement.bBurden ?? 0
        }

        const exchange = D.resolveExchange(a, b, aCtx, bCtx)

        // Split effort: a unit fighting several enemies at once divides its
        // men among them. What it deals in each fight, and what the fighting
        // costs it in wind and nerve, is its share; what it suffers in each
        // is the enemy's share. So three units on one each land a third of
        // the one's blows and all of their own. Before, the one dealt its
        // full weight to each of the three. In a duel both shares are 1.
        const aShare = 1 / (engagementCounts.get(a.id) ?? 1)
        const bShare = 1 / (engagementCounts.get(b.id) ?? 1)
        const aMorale = moraleShare(exchange.a.moraleDamage, bShare, aShare) * pace
        const bMorale = moraleShare(exchange.b.moraleDamage, aShare, bShare) * pace

        // (A veteran unit loses fewer of the men a blow would fell, but is
        // shaken as much by it: tables.VETERANCY.STEPS `survive`.)
        const aKilled = takeCasualties(aState, exchange.a.detail.raw * bShare * pace * survives(a), a.strength)
        const bKilled = takeCasualties(bState, exchange.b.detail.raw * aShare * pace * survives(b), b.strength)

        addCasualty(casualties, a.id, aKilled)
        addCasualty(casualties, b.id, bKilled)

        // Morale falls in a fight and floors at zero. It rises with
        // success nearby (hearten, below), and with the unit's own: what it
        // does to the enemy gives some back (tables.WINNING, ruled
        // 2026-11-30).
        aState.morale = Math.max(0, aState.morale - aMorale)
        bState.morale = Math.max(0, bState.morale - bMorale)
        aState.moraleDamageTaken += aMorale
        bState.moraleDamageTaken += bMorale

        // This ten minutes' tally, for the rule that men who are winning
        // do not break, and for the reason a unit broke.
        const aTick = tickFor(aState, turn)
        const bTick = tickFor(bState, turn)
        aTick.lost += aKilled
        aTick.dealt += bKilled
        bTick.lost += bKilled
        bTick.dealt += aKilled
        const shoved = exchange.push.winner && exchange.push.differential >= T.PUSH.SHOVE_THRESHOLD
        if (shoved && exchange.push.winner === 'b') aTick.driven = true
        if (shoved && exchange.push.winner === 'a') bTick.driven = true
        heartParts(aTick, exchange.a.moraleDamage, bShare, aShare, pace)
        heartParts(bTick, exchange.b.moraleDamage, aShare, bShare, pace)
        // (Held first, then heartened: a unit winning its fight ends the ten
        // minutes no lower than it began, or the rout line, and steadier
        // for what it did.)
        holdIfWinning(aState, a)
        holdIfWinning(bState, b)
        takeHeartFromWinning(aState, exchange.b.detail.raw * aShare * pace * survives(b), b)
        takeHeartFromWinning(bState, exchange.a.detail.raw * bShare * pace * survives(a), a)

        aState.stamina = Math.max(0, aState.stamina - exchange.a.staminaDrain * aShare * pace)
        bState.stamina = Math.max(0, bState.stamina - exchange.b.staminaDrain * bShare * pace)

        contactRounds.set(key, roundsInContact + 1)

        if (exchange.push.winner && exchange.push.differential >= T.PUSH.SHOVE_THRESHOLD) {
          pushes.push({
            winnerId: exchange.push.winner === 'a' ? a.id : b.id,
            loserId: exchange.push.winner === 'a' ? b.id : a.id,
            differential: exchange.push.differential
          })
        }

        events.push(exchangeEvent(a, b, exchange, aCtx, bCtx, aState, bState, roundsInContact, aKilled, bKilled))

        // ── Rout ───────────────────────────────────────
        //
        // [locked decision 6] Rout requires a loser. If both sides would cross
        // the threshold in the same round, neither routs — who would they be
        // running from? The fight continues until asymmetry emerges, and chaos
        // guarantees it eventually does.
        //
        // [notebook] The floor comes first: no rout check may succeed before
        // ROUT_FLOOR_ROUND, so even a levy gets its one or two rounds.
        // (Men whose people fight on break lower: combat/perks.js, routLine.
        // MORALE.ROUT_THRESHOLD for everyone else.)
        // (Men who are winning their ten minutes do not break: winning.)
        const aBroken = aState.morale <= P.routLine(a) && !winning(aTick)
        const bBroken = bState.morale <= P.routLine(b) && !winning(bTick)
        const floorPassed = turn >= T.MORALE.ROUT_FLOOR_ROUND

        if (floorPassed && aBroken && bBroken) {
          // Both are past breaking. The rule is that rout requires a loser, not
          // that a mutual break is permanent amnesty — "the fight continues
          // until asymmetry emerges". So look for the asymmetry.
          //
          // Reading it as a standing exemption is what an earlier version did,
          // and it deadlocked: morale is monotonic down and floors at zero, so
          // once both sides were under the line neither could ever climb back
          // above it and no rout was possible again. Every hard-fought match
          // ran to the cap, and raising the damage coefficients made stalemates
          // MORE common rather than fewer.
          //
          // The tiebreak is the notebook's own sentence: "fewer men with worse
          // morale is what produces the rout." Worse morale first, then fewer
          // men. Only exact symmetry on both counts is a true standoff, and
          // that is the case the rule was written for.
          const loser = breakingLoser(aState, bState, a, b)

          if (loser === 'a') rout(aState, a, b, turn, events, routed)
          else if (loser === 'b') rout(bState, b, a, turn, events, routed)
          else {
            events.push({ type: 'standoff', aId: a.id, bId: b.id })
          }
        } else if (floorPassed && aBroken) {
          rout(aState, a, b, turn, events, routed)
        } else if (floorPassed && bBroken) {
          rout(bState, b, a, turn, events, routed)
        }
      }
    }

    for (const unit of world.units) {
      lastPositions.set(unit.id, { ...unit.position })
    }

    return {
      casualties: [...casualties.entries()]
        .map(([unitId, killed]) => ({ unitId, killed }))
        .sort((x, y) => x.unitId.localeCompare(y.unitId)),
      pushes: pushes.sort((x, y) => x.loserId.localeCompare(y.loserId)),
      routed: routed.sort((x, y) => x.unitId.localeCompare(y.unitId)),
      events
    }
  }

  // Read-only views for the balance harness, which needs the morale and
  // stamina curves that the world snapshot cannot carry.
  resolveCombat.getState = (unitId) => {
    const state = unitState.get(unitId)
    return state ? { ...state } : null
  }
  // Wear a unit down outside a fight (Stage 3: hiding in a marsh). Stamina
  // lives here, so the battle asks the resolver to spend it.
  resolveCombat.tire = (unit, amount) => {
    const state = stateFor(unit)
    state.stamina = Math.max(0, state.stamina - amount)
    return state.stamina
  }
  // Shake a unit's morale outside a fight (Stage 3: a parting blow as it
  // breaks contact).
  resolveCombat.shake = (unit, amount) => {
    const state = stateFor(unit)
    state.morale = Math.max(0, state.morale - amount)
    state.moraleDamageTaken += amount
    return state.morale
  }
  // A volley lands on a unit (combat/ranged.js works out how hard). The men
  // it fells shake morale through the ordinary formula, and a unit already
  // near breaking breaks: no one is at its throat, but it has had enough.
  // Returns the whole men lost, the morale left, and whether it broke.
  // `by`, the unit loosing it, and `close`, a weapon thrown as the two
  // come to blows, count toward what each did this ten minutes (winning;
  // the reason a unit broke). Without `by`, as before.
  resolveCombat.volley = (target, felled, turn = null, by = null, close = false) => {
    const state = stateFor(target)
    const tick = tickFor(state, turn)
    const killed = takeCasualties(state, felled * survives(target), target.strength)
    const loss = D.moraleDamage(target, { killed: felled }).total * T.MISSILES.SHOCK
    state.morale = Math.max(0, state.morale - loss)
    state.moraleDamageTaken += loss
    tick.lost += killed
    // Shot down by men it cannot reach: only a unit with no missiles of its
    // own, and not by a weapon thrown at close quarters.
    lostTo(tick, close || missileRange(target) ? 'casualties' : 'shot', loss)
    if (by) {
      const shooter = stateFor(by)
      tickFor(shooter, turn).dealt += killed
      takeHeartFromWinning(shooter, felled * survives(target), target)
    }
    holdIfWinning(state, target)
    const broke = !state.routed && state.morale <= P.routLine(target) && !winning(tick)
    if (broke) {
      state.routed = true
      state.routedOnTurn = turn
    }
    return { killed, morale: state.morale, broke, ...(broke ? { why: whyBroke(state) } : {}) }
  }
  // Is this unit in a state to form up again? Men standing and fatigue,
  // against a bar its experience lowers (tables.RALLY).
  // (ease, below 1, lowers the bar: a broken unit in its own camp.)
  resolveCombat.canRally = (unit, ease = 1) => {
    if (!(unit.strength > 0)) return false
    const men = unit.strength / (unit.maxStrength || unit.strength)
    const fatigue = R.fatigueMultiplier(stateFor(unit).stamina / R.staminaPool(unit))
    return men * fatigue >= T.RALLY.CONDITION * ease / R.moraleResistance(unit)
  }
  // A night's rest in camp (battle/camp.js): wind back by a share of what
  // the unit can spend, and, if heart, morale back to where it began.
  resolveCombat.rest = (unit, wind, heart) => {
    const state = stateFor(unit)
    state.stamina = Math.min(R.staminaPool(unit), state.stamina + wind * R.staminaPool(unit))
    if (heart) state.morale = Math.max(state.morale, T.MORALE.START)
    return { stamina: state.stamina, morale: state.morale }
  }
  // A broken unit forms up again (ruled 2026-11-21). Its morale is what it
  // was: rallying brings back order, not heart.
  resolveCombat.rally = (unit) => {
    const state = stateFor(unit)
    state.routed = false
    state.routedOnTurn = null
    state.hasRallied = true
    return state.morale
  }
  // Success nearby lifts a unit's morale, never above where it began.
  resolveCombat.hearten = (unit, amount) => {
    const state = stateFor(unit)
    state.morale = Math.min(T.MORALE.START, state.morale + amount)
    return state.morale
  }
  resolveCombat.snapshot = () => {
    const out = {}
    for (const [id, state] of unitState) out[id] = { ...state }
    return out
  }

  return resolveCombat
}

// ── Chaos ──────────────────────────────────────────────
//
// [locked decision 4] "A 0-N scalar, rolled randomly per engagement/round —
// the single RNG channel in the engine. Preparedness subtracts from it. You can
// mitigate chaos but never eliminate it."
//
// One roll is shared by the engagement; the two sides then diverge on their own
// terrain and their own preparedness. That keeps the RNG draw count fixed at
// one per engagement per round while still letting one side be the disordered
// one — which is what the notebook means by chaos degrading "the disordered
// side".
function chaosFor(roll, terrain, situation, prepared) {
  const terrainChaos = T.TERRAIN_CHAOS[terrain] ?? 0
  const situationChaos = T.SITUATION_CHAOS[situation] ?? 0
  const reduction = prepared ? T.CHAOS.PREPARED_REDUCTION : 0

  return R.clamp(roll + terrainChaos + situationChaos - reduction, 0, T.CHAOS.MAX)
}

// Which entry of the charge decay curve this unit is on.
//
// Only the side that moved into contact is charging. A mounted unit that stood
// still and received the attack is handed a round past the end of the curve, so
// it lands on CHARGE.SUSTAINED — cavalry in a melee it did not choose, which is
// exactly the notebook's "bad in long melee engagements".
//
// [Q5] This is the practical shape of the charge-momentum ruling. It matters only for
// cavalry, because chargeMultiplier returns 1 for everything on foot. When
// movement and combat integrate in phase 4, the real contact direction is
// available and this can be sharpened.
function chargeRoundFor(unit, didMove, roundsInContact) {
  if (!unit.mounted) return roundsInContact
  if (!didMove) return T.CHARGE.DECAY.length
  return roundsInContact
}

// Which of two already-broken units is the one that runs.
//
// [locked decision 6] "Rout requires a loser." The loser is the side that is
// measurably worse off: worse morale first, and if morale has bottomed out for
// both, fewer men. Returns null only when the two are identical on both counts,
// which is the genuine "who would they be running from?" case.
function breakingLoser(aState, bState, a, b) {
  if (aState.morale !== bState.morale) {
    return aState.morale < bState.morale ? 'a' : 'b'
  }
  if (a.strength !== b.strength) {
    return a.strength < b.strength ? 'a' : 'b'
  }
  // Both bottomed out at zero morale with the same number of men standing.
  // Morale has clipped, so it can no longer separate them, and casualties are
  // rounded to whole men so small differences vanish there too — this was the
  // last source of permanent standoffs. The undamped damage total still
  // separates them, and because chaos is rolled per side it effectively always
  // differs.
  if (aState.moraleDamageTaken !== bState.moraleDamageTaken) {
    return aState.moraleDamageTaken > bState.moraleDamageTaken ? 'a' : 'b'
  }
  return null
}

// A unit's morale loss in one fight, when effort is split. The blows it
// takes (casualties, being shoved) come at the enemy's share; the wear of
// its own fighting (chaos, exhaustion) at its own share, so that a unit in
// three fights is not three times as tired as one in a single fight.
function moraleShare(damage, enemyShare, ownShare) {
  const sum = damage.fromCasualties + damage.fromPush + damage.fromChaos + damage.fromExhaustion
  if (!(sum > 0)) return 0
  const resisted = damage.total / sum
  return resisted * ((damage.fromCasualties + damage.fromPush) * enemyShare + (damage.fromChaos + damage.fromExhaustion) * ownShare)
}

function rout(state, unit, victor, turn, events, routed) {
  state.routed = true
  state.routedOnTurn = turn
  const why = whyBroke(state)
  events.push({ type: 'rout', unitId: unit.id, by: victor.id, why })
  if (routed) routed.push({ unitId: unit.id, by: victor.id, turn, why })
}

// ── Men who are winning do not break ───────────────────
//
// Ruled 2026-11-30 ("Seems off to have killed 3x the men but broke for some
// reason"): a unit that in this ten minutes' fighting has felled at least
// WINNING.RATIO times the men it lost, and at least WINNING.MIN_KILLED of
// them, and was not driven back, does not break in that ten minutes,
// however low its heart, and its heart does not fall below the rout line
// (or below where it began, if that was lower). Counted over all its
// fights and missiles of the tick so far: a unit in two fights is judged on
// both, as far as they have gone. Two units in one fight cannot both be
// winning, so one of them can always break.
function winning(tick) {
  if (!tick || tick.driven) return false
  return tick.dealt >= T.WINNING.MIN_KILLED && tick.dealt >= T.WINNING.RATIO * tick.lost
}

function holdIfWinning(state, unit) {
  const tick = state.tick
  if (!winning(tick) || state.routed) return
  const floor = Math.min(tick.startMorale, P.routLine(unit))
  if (state.morale < floor) state.morale = floor
}

// What it does to the enemy gives heart back to a unit that came into
// these ten minutes at breaking point (its heart at or under the rout
// line: rallied, or worn down to it): WINNING.HEART for each hundredth of
// the enemy unit's men it fells, while it is winning its ten minutes
// (winning, above), never above the heart it came to the field with. Only
// while winning, so that an even fight wears both sides down as it always
// has; only at breaking point, so that a unit already steady is not made
// stronger by it (tables.WINNING: measured, it tipped the armies).
function takeHeartFromWinning(state, felled, enemy) {
  if (state.routed || !(felled > 0) || !T.WINNING.HEART || !winning(state.tick)) return
  if (!(state.tick.startMorale <= T.MORALE.ROUT_THRESHOLD)) return
  const max = enemy.maxStrength || enemy.strength || 1
  const gain = (felled / max) * 100 * T.WINNING.HEART
  state.morale = Math.max(state.morale, Math.min(state.startMorale ?? T.MORALE.START, state.morale + gain))
}

// The heart a unit lost this ten minutes, by cause (as split in
// moraleShare, below), for the reason it broke.
function heartParts(tick, damage, enemyShare, ownShare, pace) {
  const sum = damage.fromCasualties + damage.fromPush + damage.fromChaos + damage.fromExhaustion
  if (!(sum > 0)) return
  const resisted = (damage.total / sum) * pace
  lostTo(tick, tick.flanked ? 'flank' : 'casualties', damage.fromCasualties * enemyShare * resisted)
  lostTo(tick, 'driven', damage.fromPush * enemyShare * resisted)
  lostTo(tick, 'chaos', damage.fromChaos * ownShare * resisted)
  lostTo(tick, 'worn', damage.fromExhaustion * ownShare * resisted)
}

function lostTo(tick, cause, amount) {
  if (!(amount > 0)) return
  tick.parts[cause] = (tick.parts[cause] ?? 0) + amount
}

// Why a unit broke, from the engine's own numbers, as a code the narrator
// words (narrator/words.js, BROKE_WHY): already at breaking point (rallied
// and not yet taken heart, as the ten minutes began), else the largest part
// of the heart it lost in them: 'casualties' (heavy losses), 'flank' (its
// losses while fighting more than one enemy), 'shot' (by missiles it had
// none to answer), 'driven' (driven back), 'worn' (exhaustion), 'crowded',
// 'surprise', 'chaos' (the confusion of the fight).
function whyBroke(state) {
  const tick = state.tick
  if (!tick) return 'casualties'
  if (tick.wasShaken) return 'breakingPoint'
  let best = null
  for (const [cause, amount] of Object.entries(tick.parts).sort(([x], [y]) => x.localeCompare(y))) {
    if (!best || amount > tick.parts[best]) best = cause
  }
  return best ?? 'casualties'
}

// Turn an unrounded casualty figure into whole men, carrying the fraction
// forward. Over an engagement the men inflicted match the damage dealt; within
// a round the remainder waits rather than being rounded away.
//
// Without this, differences smaller than one man vanish every round, and at
// 100-man units almost every difference is smaller than one man — two runs with
// visibly different chaos rolls produced identical casualties, round after
// round, which made the seeded RNG decorative.
// docs/design/army-balance.md, part 4 (taken 2026-11-23): the share of the men a
// blow would fell that a veteran unit loses (1 for a unit with none).
// Persia's surgeons save a share more (combat/perks.js; 0 for most).
function survives(unit) {
  return 1 - (R.veteranEdge(unit).survive ?? 0) - P.saved(unit)
}

function takeCasualties(state, raw, available) {
  const owed = state.casualtyRemainder + Math.max(0, raw)
  const killed = Math.min(available, Math.floor(owed))
  state.casualtyRemainder = owed - killed
  return killed
}

function addCasualty(map, unitId, killed) {
  if (!killed) return
  map.set(unitId, (map.get(unitId) ?? 0) + killed)
}

// One combat round between a pair, as data. Everything a narrator or a test
// needs is here, so nobody has to read engine state to say what happened.
// Wording it is not the engine's job: see src/narrator/eventText.js.
// Stable and diffable: no wall clock, fixed key order.
function exchangeEvent(a, b, exchange, aCtx, bCtx, aState, bState, roundsInContact, aKilled, bKilled) {
  const side = (unit, ctx, state, killed) => ({
    unitId: unit.id,
    killed,
    morale: state.morale,
    stamina: state.stamina,
    chaos: ctx.chaos,
    terrain: ctx.terrain,
    prepared: Boolean(ctx.prepared),
    // The round of impact of a cavalry charge: the unit moved into contact,
    // is mounted, and the decay curve is at its start.
    chargeImpact: Boolean(unit.mounted && ctx.roundsInContact === 0),
    flankBonus: (ctx.bonusAttack ?? 0) - (ctx.surprise ? T.SURPRISE.ATTACK : 0),
    surprise: Boolean(ctx.surprise),
    crowding: ctx.crowding ?? 0
  })

  return {
    type: 'exchange',
    roundInContact: roundsInContact + 1,
    a: side(a, aCtx, aState, aKilled),
    b: side(b, bCtx, bState, bKilled),
    push: {
      winnerId: exchange.push.winner ? (exchange.push.winner === 'a' ? a.id : b.id) : null,
      differential: exchange.push.differential
    }
  }
}

module.exports = {
  createCombatResolver,
  chaosFor,
  chargeRoundFor,
  breakingLoser
}
