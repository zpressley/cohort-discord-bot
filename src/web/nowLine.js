// src/web/nowLine.js
//
// The Army tab's "Now" line (ruled 2026-11-30: "Is it possible to see why my
// warriors are not attacking the enemy yet"): what one of his units is doing
// now and, when that is not what he ordered, why. A read of the battle's
// state and events, never a rule: nothing here changes a battle.
//
// Fog of war: built from what his side knows of the unit at the time its
// word last reached him (`tick`: the battle turn now, or with a Commander on
// the field the turn its last report left it), and from the enemies his side
// knows (`known`). An enemy not among them is never named. The fights going
// on now (the engine's previousEngagementKeys) are read only when the word
// is of this very tick; an older report is read from that tick's events.
//
// Words from narrator/words.js (NOW, HELD_BACK, and the dispatch's own
// lines for an officer who lost the thread or a quarry gone).

const { gridLabel } = require('../engine/map/grid')
const { MOVEMENT_COSTS } = require('../engine/map/terrain')
const { moveCost } = require('../engine/combat/perks')
const T = require('../engine/combat/tables')
const { NOW, HELD_BACK } = require('../narrator/words')
const { fact } = require('../narrator/turnNarrator')

const quarter = (p) => (p ? gridLabel(p, { quarter: true }) : null)
const listOf = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const capital = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)
const tilesBetween = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
// Told once, as they happen: shown for the stretch of battle he has not yet
// given orders after (the last of game.history).
const ONCE = ['lostThread', 'quarryGone', 'followLost', 'halted']

/**
 * @param {object} a
 * @param {object} a.game     the game
 * @param {string} a.side     his side
 * @param {object} a.unit     the unit (its id, perks)
 * @param {object} a.now      the unit as he knows it: position, order, crowding, broken
 * @param {number} a.tick     the battle turn that knowledge is of
 * @param {Array}  a.enemies  the enemies his side knows: { id, position, status, seenOnTurn }
 * @param {Function} a.name   ids to names (battles.js, namer)
 * @returns {string|null}     the line, or null when there is nothing to add
 */
function nowLine({ game, side, unit, now, tick, enemies, name }) {
  const battle = game.battle
  if (!now || now.broken || !(tick > 0)) return null
  const map = battle.map
  const id = unit.id
  const known = new Map(enemies.map(e => [e.id, e]))
  const sideOf = (uid) => [...battle.world.units, ...battle.fledUnits].find(u => u.id === uid)?.side ?? null
  const enemy = (uid) => (known.has(uid) ? name(uid) : NOW.unseen)
  const events = battle.log.forTurn(tick)
  const mine = (e) => e.unitId === id

  // Whom it is fighting.
  let foes
  if (tick === battle.turn) {
    foes = [...battle.previousEngagementKeys].map(k => k.split('|'))
      .filter(([x, y]) => x === id || y === id).map(([x, y]) => (x === id ? y : x))
  } else {
    foes = events.flatMap(e => (e.type === 'contact' ? [[e.aId, e.bId]] : e.type === 'exchange' ? [[e.a.unitId, e.b.unitId]] : []))
      .filter(([x, y]) => x === id || y === id).map(([x, y]) => (x === id ? y : x))
  }
  foes = [...new Set(foes)].filter(f => sideOf(f) && sideOf(f) !== side).sort()
  const foeNames = (list) => listOf([...new Set(list.map(enemy))])

  // The ground it stands on, where it matters.
  const terrain = map.terrainAt(now.position)
  const g = NOW.ground[terrain] ?? null
  const at = g ? `${g[0]} ${g[1]}` : null
  const from = g ? g[1] : null

  const move = events.find(e => e.type === 'move' && mine(e)) ?? null
  const moved = move ? tilesBetween(move.from, move.to) : 0
  const stuck = Boolean(move) && moved === 0
  const blockedBy = move?.blockedBy ?? null
  const unitName = name(id)
  const parts = []

  // Sent to a place an enemy holds.
  const order = now.order ?? null
  const target = order && !order.enemy && !order.friend && order.target && ['move', 'defend', 'withdraw'].includes(order.action) ? order.target : null
  const place = quarter(target)
  // (Those his side sees there now, or saw there as of this word.)
  const holders = target && quarter(now.position) !== place
    ? enemies.filter(e => e.position && quarter(e.position) === place && (e.status === 'visible' || e.seenOnTurn >= tick))
      .map(e => e.id).sort()
    : []
  let told = false
  if (holders.length) {
    const who = foeNames(holders)
    const others = foes.filter(f => !holders.includes(f))
    if (holders.every(h => foes.includes(h))) parts.push(NOW.heldFight(who, place, unitName, others.length ? foeNames(others) : null, from))
    else if (foes.length) parts.push(NOW.heldFightOthers(who, place, unitName, foeNames(foes), at))
    else if (stuck || blockedBy) parts.push(NOW.heldWait(who, place, unitName))
    else parts.push(NOW.held(who, place))
    told = true
  } else if (blockedBy && sideOf(blockedBy) && sideOf(blockedBy) !== side && known.has(blockedBy)) {
    const others = foes.filter(f => f !== blockedBy)
    if (foes.includes(blockedBy)) parts.push(NOW.inTheWayFight(name(blockedBy), unitName, others.length ? foeNames(others) : null, from))
    else if (foes.length) parts.push(NOW.fighting(foeNames(foes), at))
    else if (stuck) parts.push(NOW.inTheWay(name(blockedBy), unitName))
    told = foes.length > 0 || stuck
  } else if (blockedBy && sideOf(blockedBy) === side && stuck && !foes.length) {
    parts.push(NOW.friendInTheWay(name(blockedBy), unitName))
    told = true
  }
  if (!told && foes.length) parts.push(NOW.fighting(foeNames(foes), at))

  // Shot at, and not in a fight.
  if (!foes.length) {
    const by = [...new Set(events.filter(e => e.type === 'volley' && mine(e)).map(e => e.by))].sort()
    if (by.length) parts.push(NOW.underFire(foeNames(by)))
  }

  // Slow going: on the march, short of the place, on ground that costs it
  // more than open field; or slowed by the press of men about it.
  if (!foes.length && !blockedBy && move && moved > 0 && !move.reachedTarget) {
    const cost = moveCost(unit, terrain, MOVEMENT_COSTS[terrain] ?? 1)
    if (cost > 1 && g) parts.push(NOW.slow(at))
    const tier = T.CROWDING.TIERS.find(t => t.name === now.crowding)
    if (tier && tier.move > 0) parts.push(NOW.packed)
  }

  // Held back: rallied with no heart.
  if (events.some(e => e.type === 'heldBack' && mine(e))) parts.push(HELD_BACK.line(unitName))

  // Once-told news of its order, in this stretch: the dispatch's own words.
  const stretch = game.history?.at(-1)?.ticks ?? []
  const since = stretch[0]?.battleTurn ?? tick
  const once = battle.log.all().filter(e => ONCE.includes(e.type) && mine(e) && e.turn >= since && e.turn <= tick)
  for (const e of once) {
    if (e.type === 'halted' && (told || (e.blockedBy && !known.has(e.blockedBy) && sideOf(e.blockedBy) !== side))) {
      if (!told) parts.push(name(fact(map, { ...e, blockedBy: null })))
      continue
    }
    const masked = fact(map, e, (uid) => uid === id || sideOf(uid) === side || known.has(uid))
    parts.push(name(masked))
  }

  const line = [...new Set(parts)].map(capital).join('. ')
  return line || null
}

module.exports = { nowLine }
