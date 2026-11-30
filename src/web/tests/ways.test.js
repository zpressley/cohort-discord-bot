// src/web/tests/ways.test.js
//
// The movement between turns follows the ground (ruled 2026-11-30:
// "Animation needs to follow terrain"): the way a counter is drawn moving
// (public/motion.js, wayOver) is found in the browser over the map its
// view carries, at the costs the engine marches by, which the server sends
// with the map. Drawing only: nothing here changes a battle.

const { test } = require('node:test')
const assert = require('node:assert/strict')
const path = require('path')
const { pathToFileURL } = require('url')

const { createBattleStore } = require('../battles')
const { MOVEMENT_COSTS, IMPASSABLE } = require('../../engine/map/terrain')

const motion = () => import(pathToFileURL(path.join(__dirname, '../public/motion.js')).href)

// The costs as the view sends them, from the view itself.
const store = createBattleStore({})
const crownhill = store.view(store.muster({ opponent: 'standing', side: 'red', seed: 5, map: 'crownhill' }).seats.red).map
const COSTS = crownhill.moveCosts

// A small map drawn in the view's letters: p plains, r road, w river, d
// ford, b bridge, f woods, m marsh, h hill.
const mapOf = (rows) => ({ name: 'test', width: rows[0].length, height: rows.length, terrain: rows, moveCosts: COSTS })
const at = (map, p) => map.terrain[Math.round(p.y)][Math.round(p.x)]

// Every point a counter passes along the way, in fine steps.
function passes(way) {
  const out = []
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1]
    const b = way[i]
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 10))
    for (let k = 0; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n })
  }
  return out
}

test('the view sends the costs the engine marches by with the map, the same for every side, with no unit able to enter where the engine lets none', () => {
  assert.deepEqual(COSTS, { p: MOVEMENT_COSTS.plains, r: MOVEMENT_COSTS.road, h: MOVEMENT_COSTS.hill, f: MOVEMENT_COSTS.forest, m: MOVEMENT_COSTS.marsh, w: null, d: MOVEMENT_COSTS.ford, b: MOVEMENT_COSTS.bridge })
  assert.ok(MOVEMENT_COSTS.river >= IMPASSABLE)
  const seats = store.muster({ opponent: 'friend', side: 'red', seed: 5 }).seats
  assert.deepEqual(store.view(seats.red).map.moveCosts, store.view(seats.blue).map.moveCosts)
})

test('a way over a river goes by the ford', async () => {
  const { wayOver } = await motion()
  const map = mapOf([
    'pppwppp',
    'pppwppp',
    'pppwppp',
    'pppdppp',
    'pppwppp'
  ])
  const way = wayOver(map, { x: 1, y: 0 }, { x: 5, y: 0 })
  assert.ok(way.length > 2, 'not the straight line')
  const over = passes(way).map(p => at(map, p))
  assert.ok(!over.includes('w'), 'never over the water')
  assert.ok(over.includes('d'), 'over the ford')
})

test('a way over a river goes by the bridge', async () => {
  const { wayOver } = await motion()
  const map = mapOf([
    'pppppppp',
    'wwwwwbww',
    'pppppppp'
  ])
  const way = wayOver(map, { x: 1, y: 0 }, { x: 1, y: 2 })
  const over = passes(way).map(p => at(map, p))
  assert.ok(!over.includes('w'), 'never over the water')
  assert.ok(over.includes('b'), 'over the bridge')
})

test('a way between two points on a road keeps to the road when that is cheapest', async () => {
  const { wayOver } = await motion()
  // The road bends round; the straight line over the field is shorter, but
  // dearer than the road.
  const map = mapOf([
    'rrrrrrr',
    'rpppppr',
    'rpppppr'
  ])
  const way = wayOver(map, { x: 0, y: 2 }, { x: 6, y: 2 })
  for (const p of passes(way)) assert.equal(at(map, p), 'r', `on the road at ${p.x.toFixed(1)},${p.y.toFixed(1)}`)
})

test('a way goes round ground no unit can cross', async () => {
  const { wayOver } = await motion()
  const map = mapOf([
    'ppppp',
    'pwwwp',
    'ppppp'
  ])
  const way = wayOver(map, { x: 2, y: 0 }, { x: 2, y: 2 })
  assert.ok(!passes(way).some(p => at(map, p) === 'w'))
})

test('where no way exists over the shown ground, the straight line', async () => {
  const { wayOver } = await motion()
  const map = mapOf([
    'pppwppp',
    'pppwppp'
  ])
  assert.deepEqual(wayOver(map, { x: 1, y: 0 }, { x: 5, y: 1 }), [{ x: 1, y: 0 }, { x: 5, y: 1 }])
  // And with no costs, or off the map, or nonsense: the straight line, never a throw.
  assert.deepEqual(wayOver({ ...map, moveCosts: undefined }, { x: 0, y: 0 }, { x: 2, y: 0 }), [{ x: 0, y: 0 }, { x: 2, y: 0 }])
  assert.deepEqual(wayOver(map, { x: 0, y: 0 }, { x: 40, y: 0 }), [{ x: 0, y: 0 }, { x: 40, y: 0 }])
  assert.deepEqual(wayOver(null, { x: 0, y: 0 }, { x: 2, y: 0 }), [{ x: 0, y: 0 }, { x: 2, y: 0 }])
})

test('a unit that did not move has no way to go', async () => {
  const { wayOver } = await motion()
  assert.deepEqual(wayOver(crownhill, { x: 3, y: 3 }, { x: 3, y: 3 }), [{ x: 3, y: 3 }, { x: 3, y: 3 }])
})

test('the same from and to give the same way, on a fresh copy of the map as on the first', async () => {
  const { wayOver } = await motion()
  const a = wayOver(crownhill, { x: 15, y: 5 }, { x: 28, y: 6 })
  const b = wayOver(crownhill, { x: 15, y: 5 }, { x: 28, y: 6 })
  const c = wayOver(JSON.parse(JSON.stringify(crownhill)), { x: 15, y: 5 }, { x: 28, y: 6 })
  assert.deepEqual(a, b)
  assert.deepEqual(a, c)
  assert.ok(!passes(a).some(p => at(crownhill, p) === 'w'), 'and it keeps off Crownhill\'s river')
})

test('on the big field the ways for twenty units are found in a few milliseconds', async () => {
  const { wayOver } = await motion()
  const greywater = store.view(store.muster({ opponent: 'standing', side: 'red', seed: 5, map: 'greywater' }).seats.red).map
  assert.ok(greywater.width >= 80)
  const pairs = []
  for (let i = 0; i < 20; i++) pairs.push([{ x: 4 + i * 3, y: 10 + (i * 7) % 50 }, { x: 10 + i * 3, y: 20 + (i * 11) % 50 }])
  const t0 = performance.now()
  for (const [a, b] of pairs) wayOver(greywater, a, b)
  const took = performance.now() - t0
  // (On a desktop; a phone slowed 4x to 6x is measured in the browser.)
  assert.ok(took < 60, `${took.toFixed(1)} ms`)
})
