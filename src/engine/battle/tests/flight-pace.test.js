// src/engine/battle/tests/flight-pace.test.js
//
// How fast broken men run, and what running past the enemy costs (ruled
// November 30, 2026: "Broken troops seem to become the fastest troops in
// the game and sprint past you"; docs/DECISIONS.md, "What was found, and
// how flight was slowed").

const { test } = require('node:test')
const assert = require('node:assert/strict')

const { createBattleState, stepTurn, flightPath } = require('../battle')
const { toLabel } = require('../../map/labels')
const T = require('../../combat/tables')

const foot = (o) => ({
  id: 'u', side: 'red', position: { x: 30, y: 5 }, strength: 40, maxStrength: 100, movementRange: 3,
  quality: 'professional', primaryWeapon: 'sword_standard', armor: 'medium_armor', shield: 'medium_shield', ...o
})
const horse = (o) => foot({ movementRange: 5, mounted: true, primaryWeapon: 'lance', armor: 'light_armor', shield: 'no_shield', ...o })
const at = (state, id) => state.world.units.find(u => u.id === id)?.position
const sides = { red: { homeEdge: 'west' }, blue: { homeEdge: 'east' } }
const tiles = (list) => list.map(([x, y]) => toLabel({ x, y }))

// A field 40 wide with one kind of ground down the row the unit runs or
// marches along (row 5).
function ground(kind) {
  const terrain = {}
  const all = []
  for (let x = 0; x < 40; x++) for (let y = 0; y < 11; y++) all.push([x, y])
  if (kind === 'road') terrain.road = tiles(all.filter(([, y]) => y === 5))
  if (kind === 'woods') terrain.forest = tiles(all)
  if (kind === 'ford') {
    terrain.river = tiles(all.filter(([x, y]) => x === 28 && y !== 5))
    terrain.ford = tiles([[28, 5]])
  }
  return { name: `flight-${kind}`, width: 40, height: 11, terrain }
}

// Tiles covered in each of three ten-minute ticks, marching west at full
// pace, or broken (kept from rallying, so that it runs all three).
function covered(kind, kit, how) {
  const state = createBattleState({
    name: 'pace', map: ground(kind), sides,
    units: [kit({ id: 'u' }), foot({ id: 'far', side: 'blue', position: { x: 39, y: 0 }, strength: 100 })]
  }, { seed: 1 })
  if (how === 'broken') { state.broken.add('u'); state.resolver.canRally = () => false }
  const out = []
  for (let t = 0; t < 3; t++) {
    const from = { ...at(state, 'u') }
    const red = how === 'broken' || t > 0 ? [] : [{ unitRef: 'u', action: 'move', target: toLabel({ x: 0, y: 5 }) }]
    stepTurn(state, { red, blue: [{ unitRef: 'far', action: 'hold' }] })
    const to = at(state, 'u')
    if (!to) break
    out.push(Math.abs(to.x - from.x) + Math.abs(to.y - from.y))
  }
  return out
}

test('a broken unit covers no more ground in ten minutes than it could have marched over the same ground', () => {
  // Measured: foot 3 a tick on open ground, 6 on a road, 1 in woods, 2 then
  // 3 over a ford; horse 5, 10, 2, 4 then 5. A broken unit the same.
  for (const [name, kit] of [['foot', foot], ['horse', horse]]) {
    for (const kind of ['open', 'road', 'woods', 'ford']) {
      const marched = covered(kind, kit, 'march')
      const ran = covered(kind, kit, 'broken')
      ran.forEach((n, i) => assert.ok(n <= marched[i], `${name} on ${kind}: ran ${ran}, marched ${marched}`))
      assert.deepEqual(ran.slice(0, 2), marched.slice(0, 2), `${name} on ${kind}: the same pace, not slower either`)
    }
  }
})

test('a broken unit leaving the fight it broke in pays for leaving it, as a unit marching out of one does', () => {
  const step = (broken) => {
    const state = createBattleState({
      name: 'leaving', map: ground('open'), sides,
      units: [foot({ id: 'u', position: { x: 20, y: 5 } }), foot({ id: 'foe', side: 'blue', position: { x: 21, y: 5 }, strength: 100 })]
    }, { seed: 1 })
    state.previousEngagementKeys = new Set(['foe|u'])
    if (broken) { state.broken.add('u'); state.resolver.canRally = () => false }
    stepTurn(state, { red: broken ? [] : [{ unitRef: 'u', action: 'move', target: toLabel({ x: 0, y: 5 }) }], blue: [{ unitRef: 'foe', action: 'hold' }] })
    return 20 - at(state, 'u').x
  }
  assert.equal(step(false), 3 - T.DISENGAGE.MOVE_COST, 'marching out of a fight')
  assert.equal(step(true), step(false), 'running out of one')
})

test('wind slows neither a march nor flight: a spent unit runs as far as a fresh one marches', () => {
  // Nothing in the engine slows a march for wind (fatigue weakens a unit in
  // a fight), so it slows no flight either.
  const run = (tired) => {
    const state = createBattleState({
      name: 'wind', map: ground('open'), sides,
      units: [foot({ id: 'u' }), foot({ id: 'far', side: 'blue', position: { x: 39, y: 0 }, strength: 100 })]
    }, { seed: 1 })
    if (tired) state.resolver.tire(state.world.units[0], 1000)
    state.broken.add('u'); state.resolver.canRally = () => false
    stepTurn(state, { blue: [{ unitRef: 'far', action: 'hold' }] })
    return 30 - at(state, 'u').x
  }
  assert.equal(run(true), run(false))
  assert.equal(run(true), 3)
})

// A lane two tiles wide (rows 4 and 5) between banks of river.
function lane(width = 40) {
  const river = []
  for (let x = 0; x < width; x++) for (let y = 0; y < 11; y++) if (y !== 4 && y !== 5) river.push([x, y])
  return { name: 'lane', width, height: 11, terrain: { river: tiles(river) } }
}

test('a broken unit that runs past a formed enemy within a tile is cut at as it goes by, once', () => {
  // Horse running west along row 5, past foot standing at (8, 4): beside it
  // at 9, 8 and 7, and clear of it by the end of its ten minutes.
  const state = createBattleState({
    name: 'past', map: lane(), sides,
    units: [horse({ id: 'running', position: { x: 11, y: 5 }, strength: 60 }), foot({ id: 'foe', side: 'blue', position: { x: 8, y: 4 }, strength: 100 }),
      foot({ id: 'friend', position: { x: 1, y: 4 }, strength: 100 })]
  }, { seed: 1 })
  state.broken.add('running')
  stepTurn(state, { red: [{ unitRef: 'friend', action: 'hold' }], blue: [{ unitRef: 'foe', action: 'hold' }] })
  assert.ok(at(state, 'running').x <= 6, `clear of him: ${JSON.stringify(at(state, 'running'))}`)
  const cuts = state.log.ofType('pursuit')
  assert.equal(cuts.length, 1, 'once')
  assert.deepEqual({ by: cuts[0].by, passing: cuts[0].passing, killed: cuts[0].killed }, { by: 'foe', passing: true, killed: Math.round(60 * T.PURSUIT.PASSING_FRACTION) })
})

test('an enemy in a fight of its own does not cut at a broken unit running past it', () => {
  const state = createBattleState({
    name: 'busy', map: lane(), sides,
    units: [horse({ id: 'running', position: { x: 11, y: 5 }, strength: 60 }), foot({ id: 'foe', side: 'blue', position: { x: 8, y: 4 }, strength: 100 }),
      foot({ id: 'fighting', position: { x: 7, y: 4 }, strength: 100 })]
  }, { seed: 1 })
  state.broken.add('running')
  state.previousEngagementKeys = new Set(['fighting|foe'])
  stepTurn(state, { red: [{ unitRef: 'fighting', action: 'hold' }], blue: [{ unitRef: 'foe', action: 'hold' }] })
  assert.equal(state.log.ofType('pursuit').filter(e => e.unitId === 'running').length, 0)
})

test('no more than PURSUIT.MAX_PURSUERS enemies cut at a broken unit in ten minutes, however many it runs past', () => {
  // Three foot along the lane's north row, a tile apart; it runs past all.
  const state = createBattleState({
    name: 'gauntlet', map: lane(), sides,
    units: [horse({ id: 'running', position: { x: 12, y: 5 }, strength: 60 }), foot({ id: 'friend', position: { x: 0, y: 4 }, strength: 100 }),
      ...[10, 8, 6].map((x, i) => foot({ id: `foe${i}`, side: 'blue', position: { x, y: 4 }, strength: 100 }))]
  }, { seed: 1 })
  state.broken.add('running')
  stepTurn(state, { red: [{ unitRef: 'friend', action: 'hold' }], blue: [0, 1, 2].map(i => ({ unitRef: `foe${i}`, action: 'hold' })) })
  const cuts = state.log.ofType('pursuit')
  assert.equal(cuts.length, T.PURSUIT.MAX_PURSUERS)
  assert.equal(new Set(cuts.map(e => e.by)).size, cuts.length, 'each enemy once')
})

test('a broken unit does not run through a gap between two enemy units a tile apart when another way is open', () => {
  const state = createBattleState({
    name: 'gap', map: { name: 'open-30', width: 30, height: 15, terrain: {} }, sides,
    units: [foot({ id: 'running', position: { x: 12, y: 7 } }), foot({ id: 'north', side: 'blue', position: { x: 10, y: 6 }, strength: 100 }),
      foot({ id: 'south', side: 'blue', position: { x: 10, y: 8 }, strength: 100 })]
  }, { seed: 1 })
  const way = flightPath(state.map, state.world, state.world.units[0], 'west', new Set())
  assert.ok(way, 'it has a way home')
  assert.ok(!way.some(p => p.x === 10 && p.y === 7), `not between them: ${JSON.stringify(way.slice(0, 6))}`)
  assert.equal(way[way.length - 1].x, 0, 'and it still runs for its own edge')
})

test('a broken unit with no other way home runs through a gap between two enemy units rather than stand', () => {
  // The lane, its two rows held a tile apart either side of the gap.
  const river = []
  for (let x = 0; x < 30; x++) for (let y = 0; y < 11; y++) if (y < 4 || y > 6) river.push([x, y])
  const state = createBattleState({
    name: 'only-way', map: { name: 'lane-3', width: 30, height: 11, terrain: { river: tiles(river) } }, sides,
    units: [foot({ id: 'running', position: { x: 12, y: 5 } }), foot({ id: 'north', side: 'blue', position: { x: 10, y: 4 }, strength: 100 }),
      foot({ id: 'south', side: 'blue', position: { x: 10, y: 6 }, strength: 100 })]
  }, { seed: 1 })
  const way = flightPath(state.map, state.world, state.world.units[0], 'west', new Set())
  assert.ok(way && way.some(p => p.x === 10 && p.y === 5), 'through the gap')
})

test('horse that breaks still outruns foot going after it: the gap between them grows every ten minutes', () => {
  const state = createBattleState({
    name: 'outrun', map: ground('open'), sides,
    units: [horse({ id: 'running', position: { x: 30, y: 5 }, strength: 60 }), foot({ id: 'friend', position: { x: 0, y: 10 }, strength: 100 }),
      foot({ id: 'chaser', side: 'blue', position: { x: 32, y: 5 }, strength: 100 })]
  }, { seed: 1 })
  state.broken.add('running'); state.resolver.canRally = () => false
  const gaps = []
  for (let t = 0; t < 4; t++) {
    stepTurn(state, { red: [{ unitRef: 'friend', action: 'hold' }], blue: [{ unitRef: 'chaser', action: 'advance' }] })
    if (!at(state, 'running')) break
    gaps.push(at(state, 'chaser').x - at(state, 'running').x)
  }
  assert.ok(gaps.every((g, i) => i === 0 || g > gaps[i - 1]), `the gap grows: ${gaps}`)
})

test('horse going after broken foot comes up beside it as it runs, and cuts at it', () => {
  // Before November 30, 2026 a horse stopped as it came beside the running
  // foot, the foot ran on, and no blow was ever struck: it was never caught.
  const state = createBattleState({
    name: 'ridden-down', map: ground('open'), sides,
    units: [foot({ id: 'running', position: { x: 30, y: 5 }, strength: 60 }), foot({ id: 'friend', position: { x: 0, y: 10 }, strength: 100 }),
      horse({ id: 'rider', side: 'blue', position: { x: 32, y: 5 }, strength: 100 })]
  }, { seed: 3 })
  state.broken.add('running'); state.resolver.canRally = () => false
  for (let t = 0; t < 6; t++) stepTurn(state, { red: [{ unitRef: 'friend', action: 'hold' }], blue: [{ unitRef: 'rider', action: 'advance' }] })
  assert.ok(state.log.ofType('pursuit').filter(e => e.unitId === 'running' && e.by === 'rider').length >= 2)
})
