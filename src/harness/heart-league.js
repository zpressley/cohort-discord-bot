// src/harness/heart-league.js
//
// Men who are winning do not break (ruled 2026-11-30; docs/DECISIONS.md,
// "Rulings, November 30, 2026 (men who are winning do not break)"). The
// computer against itself, the same faction on both sides, every field and
// kind of battle, the west called red in half the battles and blue in the
// other half (the fairness measure of "How sharing a tile and passing
// through were restored"). For each battle: who won, how it ended, how long
// it ran, the men lost, the breaks and rallies; and for each break, what the
// unit did to the enemy in the ten minutes it broke and what state it went
// in with: fresh, worn (its wind at 60% or under: tiring or spent) or
// rallied at breaking point.
//
//   --battles N   battles a field and kind, half each way round (default 40)
//   --map name    one field only
//   --kind k      one kind only
//   --shard i/n   only every n-th battle, from the i-th (to run in parallel)
//   --json file   write the totals as JSON (to merge shards: --merge a,b,...)
//
//   node src/harness/heart-league.js --battles 400

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback }
const fs = require('fs')
const { createGame, submitOrders, waitingOn } = require('../engine/orchestrator')
const { planTurn } = require('../opponent/planner')
const { loadScenario, mapChoices } = require('../adapters/hotseat/scenarios')
const { fieldFactions, FACTIONS } = require('../engine/army/factions')
const { withSecondLine } = require('../engine/army/secondLine')
const { kindsOf, kindSpec } = require('../data/maps')
const R = require('../engine/combat/ratings')
const T = require('../engine/combat/tables')

const MAX_STOPS = 600

// A unit "clearly won" a ten minutes when it killed at least WIN times the
// men it lost, at least FLOOR of them, and was not driven back.
const FLOOR = 3

function swapSides(spec) {
  const flip = (s) => (s === 'red' ? 'blue' : s === 'blue' ? 'red' : s)
  // (Its name too, so that ties broken by name fall the other way.)
  return { ...spec, units: spec.units.map(u => ({ ...u, side: flip(u.side), id: u.id.replace(/^(red|blue)_/, (m, s) => `${flip(s)}_`) })), sides: { red: spec.sides.blue, blue: spec.sides.red } }
}

function play(map, kindId, faction, seed, westIs) {
  let spec = withSecondLine(fieldFactions(loadScenario('meeting-battle', { map, deploy: true, kind: kindId }), { red: faction, blue: faction }), { red: faction, blue: faction })
  const kind = kindSpec(map, kindId)
  spec = { ...spec, standingOrders: {}, dayMinutes: T.DAY.MINUTES, ...kind, ...(kind.objectives?.length ? { objectives: kind.objectives } : {}) }
  if (westIs === 'blue') spec = swapSides(spec)
  const game = createGame(spec, { seed })
  const state = game.battle

  // Each unit's heart and wind as its ten minutes of fighting begin: taken
  // the first time the resolver is called in a tick (a volley, or the
  // fighting itself).
  const before = new Map()
  const orig = state.resolver
  const snap = (turn) => {
    if (turn === null || turn === undefined || before.has(turn)) return
    const s = orig.snapshot()
    const shaken = new Set(state.world.units.filter(u => state.isShaken(u)).map(u => u.id))
    before.set(turn, { s, shaken })
  }
  const wrapped = function (args) { snap(args.turn); return orig(args) }
  Object.assign(wrapped, orig)
  wrapped.volley = (target, felled, turn, ...rest) => { snap(turn); return orig.volley(target, felled, turn, ...rest) }
  state.resolver = wrapped

  let stops = 0
  while (!game.outcome.decided && stops < MAX_STOPS) {
    stops++
    for (const side of ['red', 'blue']) {
      if (game.outcome.decided || !waitingOn(game).includes(side)) continue
      submitOrders(game, side, planTurn(game, side))
    }
  }

  const units = new Map([...state.world.units, ...(state.fledUnits ?? [])].map(u => [u.id, u]))
  const events = state.log.all()
  const byTurn = new Map()
  for (const e of events) {
    if (!byTurn.has(e.turn)) byTurn.set(e.turn, [])
    byTurn.get(e.turn).push(e)
  }
  const breaks = []
  const won = []   // every unit-tick it clearly won, and whether it broke in it
  for (const [turn, list] of byTurn) {
    const tally = new Map()
    const of = (id) => { if (!tally.has(id)) tally.set(id, { dealt: 0, lost: 0, driven: false, fought: false, end: null }); return tally.get(id) }
    for (const e of list) {
      if (e.type === 'exchange') {
        for (const [m, t] of [[e.a, e.b], [e.b, e.a]]) {
          const u = of(m.unitId)
          u.fought = true
          u.end = m.morale
          u.lost += m.killed
          u.dealt += t.killed
          if (e.push?.winnerId && e.push.winnerId !== m.unitId && e.push.differential >= T.PUSH.SHOVE_THRESHOLD) u.driven = true
        }
      } else if (e.type === 'volley' || e.type === 'thrown') {
        of(e.by).dealt += e.killed
        of(e.unitId).lost += e.killed
      } else if (e.type === 'push') {
        of(e.unitId).driven = true
      }
    }
    const routs = new Map(list.filter(e => e.type === 'rout').map(e => [e.unitId, e]))
    const snapAt = before.get(turn)
    for (const [id, t] of tally) {
      const start = snapAt?.s[id]
      const unit = units.get(id)
      if (!unit) continue
      let state0 = 'fresh'
      if (snapAt?.shaken.has(id)) state0 = 'rallied'
      else if (start && start.stamina / R.staminaPool(unit) <= T.STAMINA.FULL_ABOVE) state0 = 'worn'
      const ratio = t.dealt / Math.max(1, t.lost)
      const rec = { id, turn, end: t.end, dealt: t.dealt, lost: t.lost, driven: t.driven, state: state0, heart: start?.morale ?? null, broke: routs.has(id), why: routs.get(id)?.why ?? null, fought: t.fought }
      if (rec.broke) breaks.push(rec)
      if (!t.driven && t.dealt >= FLOOR && ratio >= 2) won.push({ ...rec, ratio })
    }
  }
  const lossOf = (side) => [...units.values()].filter(u => u.side === side).reduce((s, u) => s + ((u.maxStrength ?? u.strength) - u.strength), 0)
  const o = game.outcome
  const west = o.winner === westIs ? 1 : (o.winner === 'red' || o.winner === 'blue') ? 0 : 0.5
  return {
    decided: o.decided, reason: o.reason, west, minutes: game.minutesElapsed,
    routs: events.filter(e => e.type === 'rout').length,
    rallies: events.filter(e => e.type === 'rallied').length,
    lost: lossOf('red') + lossOf('blue'),
    breaks, won
  }
}

function blank() {
  return { n: 0, west: 0, stuck: 0, minutes: [], reasons: {}, routs: 0, rallies: 0, lost: 0, breaks: { fresh: 0, worn: 0, rallied: 0 }, brokeWinning2: { fresh: 0, worn: 0, rallied: 0 }, brokeWinning3: { fresh: 0, worn: 0, rallied: 0 }, won2: { fresh: 0, worn: 0, rallied: 0 }, ralliedWonSteady: 0, ralliedWonFought: 0, why: {}, examples: [] }
}

function add(r, out, label) {
  r.n++
  if (!out.decided) { r.stuck++; return }
  r.west += out.west
  r.minutes.push(out.minutes)
  r.reasons[out.reason] = (r.reasons[out.reason] ?? 0) + 1
  r.routs += out.routs
  r.rallies += out.rallies
  r.lost += out.lost
  for (const b of out.breaks) {
    r.breaks[b.state]++
    r.why[b.why ?? 'none'] = (r.why[b.why ?? 'none'] ?? 0) + 1
    const ratio = b.dealt / Math.max(1, b.lost)
    if (!b.driven && b.dealt >= FLOOR && ratio >= 2) r.brokeWinning2[b.state]++
    if (!b.driven && b.dealt >= FLOOR && ratio >= 3) {
      r.brokeWinning3[b.state]++
      if (r.examples.length < 5) r.examples.push(`${label} ${b.id} tick ${b.turn}: ${b.state}, heart ${b.heart?.toFixed(1)}, killed ${b.dealt} lost ${b.lost}`)
    }
  }
  for (const w of out.won) {
    r.won2[w.state]++
    if (w.state === 'rallied' && w.end !== null) r.ralliedWonFought++
    if (w.state === 'rallied' && !w.broke && w.end !== null && w.end > T.MORALE.ROUT_THRESHOLD) r.ralliedWonSteady++
  }
}

function report(rows) {
  const sum = (o) => o.fresh + o.worn + o.rallied
  const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0 }
  const total = blank()
  for (const [key, r] of Object.entries(rows)) {
    const done = r.n - r.stuck
    console.log(`${key.padEnd(22)} ${String(r.n).padStart(4)} battles: west ${(100 * r.west / Math.max(1, done)).toFixed(1)}%; ${med(r.minutes)} min median (${Math.round(r.minutes.reduce((a, b) => a + b, 0) / Math.max(1, done))} mean)` +
      `; breaks ${(r.routs / Math.max(1, done)).toFixed(1)}, rallies ${(r.rallies / Math.max(1, done)).toFixed(1)}, men lost ${Math.round(r.lost / Math.max(1, done))} a battle` +
      (r.stuck ? `; ${r.stuck} NOT ENDED` : ''))
    console.log(`${''.padEnd(22)} ends: ${Object.entries(r.reasons).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`)
    console.log(`${''.padEnd(22)} broke winning 2:1 ${sum(r.brokeWinning2)}, 3:1 ${sum(r.brokeWinning3)} of ${sum(r.breaks)} breaks`)
    for (const k of Object.keys(total)) {
      if (k === 'minutes') total.minutes.push(...r.minutes)
      else if (k === 'examples') total.examples.push(...r.examples)
      else if (typeof r[k] === 'number') total[k] += r[k]
      else for (const j of Object.keys(r[k])) total[k][j] = (total[k][j] ?? 0) + r[k][j]
    }
  }
  const pct = (a, b) => (b ? `${(100 * a / b).toFixed(1)}%` : '-')
  console.log(`\nall ${total.n} battles (${total.stuck} not ended): ${(total.routs / Math.max(1, total.n - total.stuck)).toFixed(2)} breaks, ${(total.rallies / Math.max(1, total.n - total.stuck)).toFixed(2)} rallies a battle`)
  console.log('state as the ten minutes began | breaks | broke winning 2:1 (of breaks) | 3:1 | ten minutes won 2:1 | broke in them')
  for (const s of ['fresh', 'worn', 'rallied']) {
    console.log(`${s.padEnd(8)} | ${total.breaks[s]} | ${total.brokeWinning2[s]} (${pct(total.brokeWinning2[s], total.breaks[s])}) | ${total.brokeWinning3[s]} (${pct(total.brokeWinning3[s], total.breaks[s])}) | ${total.won2[s]} | ${pct(total.brokeWinning2[s], total.won2[s])}`)
  }
  console.log(`all      | ${sum(total.breaks)} | ${sum(total.brokeWinning2)} (${pct(sum(total.brokeWinning2), sum(total.breaks))}) | ${sum(total.brokeWinning3)} (${pct(sum(total.brokeWinning3), sum(total.breaks))}) | ${sum(total.won2)} | ${pct(sum(total.brokeWinning2), sum(total.won2))}`)
  console.log(`rallied at breaking point, ten minutes won 2:1 in a fight: ${total.ralliedWonFought}; no longer at breaking point after them: ${total.ralliedWonSteady} (${pct(total.ralliedWonSteady, total.ralliedWonFought)})`)
  console.log(`why they broke: ${Object.entries(total.why).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  for (const e of total.examples.slice(0, 8)) console.log(`  e.g. ${e}`)
}

if (require.main === module) {
  const merge = arg('--merge', null)
  if (merge) {
    const rows = {}
    for (const f of merge.split(',')) {
      for (const [k, r] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) {
        if (!rows[k]) { rows[k] = r; continue }
        const t = rows[k]
        for (const j of Object.keys(t)) {
          if (Array.isArray(t[j])) t[j].push(...r[j])
          else if (typeof t[j] === 'number') t[j] += r[j]
          else for (const x of Object.keys(r[j])) t[j][x] = (t[j][x] ?? 0) + r[j][x]
        }
      }
    }
    report(rows)
  } else {
    const BATTLES = Number(arg('--battles', 40))
    const [shard, shards] = String(arg('--shard', '0/1')).split('/').map(Number)
    const ONLY = arg('--map', null)
    const KIND = arg('--kind', null)
    const factions = Object.keys(FACTIONS)
    const rows = {}
    let i = 0
    for (const { id: map } of mapChoices({ big: true }).filter(m => !ONLY || m.id === ONLY)) {
      for (const kindId of kindsOf(map).filter(k => !KIND || k === KIND)) {
        const key = `${map} ${kindId}`
        rows[key] = blank()
        for (let b = 0; b < BATTLES; b++) {
          if ((i++ % shards) !== shard) continue
          const faction = factions[Math.floor(b / 2) % factions.length]
          const seed = 1 + Math.floor(b / 2)
          add(rows[key], play(map, kindId, faction, seed, b % 2 ? 'blue' : 'red'), `${key} ${faction} seed ${seed}${b % 2 ? ' (west blue)' : ''}`)
        }
      }
    }
    const out = arg('--json', null)
    if (out) fs.writeFileSync(out, JSON.stringify(rows))
    else report(rows)
  }
}

module.exports = { play }
