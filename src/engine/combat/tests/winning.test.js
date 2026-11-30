// src/engine/combat/tests/winning.test.js
//
// Men who are winning do not break (ruled 2026-11-30: "Seems off to have
// killed 3x the men but broke for some reason"), and a unit that breaks
// carries the reason on its rout (docs/DECISIONS.md, "Rulings, November 30,
// 2026 (men who are winning do not break)").

const { test } = require('node:test')
const assert = require('node:assert/strict')

const { createCombatResolver } = require('..')
const D = require('../damage')
const R = require('../ratings')
const T = require('../tables')
const { createRng } = require('../../rng')
const { createWorld } = require('../../world')

function unitSpec(overrides = {}) {
  return {
    id: 'u', side: 'red', position: 'H10', strength: 100, maxStrength: 100,
    quality: 'professional', primaryWeapon: 'sword_standard', armor: 'medium_armor', shield: 'medium_shield',
    ...overrides
  }
}

// Strong men against weak ones: elite in heavy kit against bare levies.
function mismatch(aOverrides = {}, bOverrides = {}) {
  const world = createWorld({
    units: [
      unitSpec({ id: 'a', side: 'red', position: 'H10', quality: 'elite', armor: 'heavy_armor', shield: 'heavy_shield', ...aOverrides }),
      unitSpec({ id: 'b', side: 'blue', position: 'H11', quality: 'levy', primaryWeapon: 'spear_basic', armor: 'no_armor', shield: 'no_shield', ...bOverrides })
    ]
  })
  return { world, engagements: [{ aId: 'a', bId: 'b', distance: 1, aTerrain: 'plains', bTerrain: 'plains' }] }
}

function apply(world, result) {
  for (const c of result.casualties) {
    const unit = world.units.find(u => u.id === c.unitId)
    unit.strength = Math.max(0, unit.strength - c.killed)
  }
}

function lossesOf(result, id) {
  return result.events.filter(e => e.type === 'exchange').reduce((s, e) => s + (e.a.unitId === id ? e.a.killed : e.b.killed), 0)
}

test('a unit that kills three for every man it loses does not break in that fight, however worn and shaken', () => {
  const { world, engagements } = mismatch()
  const resolver = createCombatResolver()
  const a = world.units[0]
  // Spent, and its heart only just above the line: its exhaustion alone
  // would take it under.
  resolver.tire(a, R.staminaPool(a))
  resolver.shake(a, T.MORALE.START - T.MORALE.ROUT_THRESHOLD - 2)
  const exhaustion = D.moraleDamage(a, { stamina: 0 }).total
  assert.ok(exhaustion > 2, 'its weariness alone is enough to break it')

  const result = resolver({ engagements, world, random: createRng(1), turn: 3 })
  const lost = lossesOf(result, 'a')
  const killed = lossesOf(result, 'b')
  assert.ok(killed >= 3 * Math.max(1, lost) && killed >= T.WINNING.MIN_KILLED, `it won its fight: killed ${killed}, lost ${lost}`)
  assert.ok(!result.routed.some(r => r.unitId === 'a'), 'it did not break')
  assert.ok(resolver.getState('a').morale >= T.MORALE.ROUT_THRESHOLD, 'and its heart did not fall below the rout line')
})

test('a unit that is losing its fight still breaks at the rout line', () => {
  const { world, engagements } = mismatch()
  const resolver = createCombatResolver()
  const b = world.units[1]
  resolver.shake(b, T.MORALE.START - T.MORALE.ROUT_THRESHOLD - 1)
  const result = resolver({ engagements, world, random: createRng(1), turn: 3 })
  assert.deepEqual(result.routed.map(r => r.unitId), ['b'])
})

test('two units in one fight cannot both be winning: when both are at breaking point, one of them still breaks', () => {
  const { world, engagements } = mismatch({ quality: 'professional', armor: 'medium_armor', shield: 'medium_shield' }, { quality: 'professional', primaryWeapon: 'sword_standard', armor: 'medium_armor', shield: 'medium_shield' })
  const resolver = createCombatResolver()
  for (const u of world.units) resolver.shake(u, T.MORALE.START - 5)
  const random = createRng(7)
  let broke = []
  for (let turn = 2; turn < 12 && broke.length === 0; turn++) {
    const result = resolver({ engagements, world, random, turn })
    apply(world, result)
    broke = result.routed
  }
  assert.equal(broke.length, 1, 'one of the two broke')
})

test('a unit rallied at breaking point that wins its fight takes heart, and is no longer at breaking point', () => {
  const { world, engagements } = mismatch()
  const resolver = createCombatResolver()
  const a = world.units[0]
  resolver.shake(a, T.MORALE.START - 15)
  resolver.rally(a)
  const before = resolver.getState('a').morale
  const result = resolver({ engagements, world, random: createRng(3), turn: 4 })
  assert.ok(!result.routed.some(r => r.unitId === 'a'))
  const after = resolver.getState('a').morale
  assert.ok(after > before, `its heart rose: ${before} -> ${after.toFixed(1)}`)
  assert.ok(after > T.MORALE.ROUT_THRESHOLD, 'above the rout line: no longer at breaking point')
})

test('winning gives heart back only to the unit winning its fight: an even fight wears both sides down as before', () => {
  const { world, engagements } = mismatch({ quality: 'professional', armor: 'medium_armor', shield: 'medium_shield' }, { quality: 'professional', primaryWeapon: 'sword_standard', armor: 'medium_armor', shield: 'medium_shield' })
  const resolver = createCombatResolver()
  resolver({ engagements, world, random: createRng(5), turn: 1 })
  for (const id of ['a', 'b']) assert.ok(resolver.getState(id).morale < T.MORALE.START)
})

test('taking heart from its own success never lifts a unit above the heart it came to the field with', () => {
  const { world, engagements } = mismatch()
  const resolver = createCombatResolver()
  resolver({ engagements, world, random: createRng(5), turn: 1 })
  assert.ok(resolver.getState('a').morale <= T.MORALE.START)
})

test('the rout says why a unit broke: already at breaking point, when it had rallied and not taken heart since', () => {
  const { world, engagements } = mismatch()
  const resolver = createCombatResolver()
  const b = world.units[1]
  resolver.shake(b, T.MORALE.START - 20)
  resolver.rally(b)
  const result = resolver({ engagements, world, random: createRng(1), turn: 3 })
  assert.equal(result.routed[0]?.why, 'breakingPoint')
  assert.equal(result.events.find(e => e.type === 'rout').why, 'breakingPoint')
})

test('the rout says why a unit broke: worn out, when exhaustion took the most of its heart', () => {
  // Spent men against a remnant of a dozen, who kill few and are hard to
  // kill many of.
  const same = { quality: 'professional', primaryWeapon: 'sword_standard', armor: 'medium_armor', shield: 'medium_shield' }
  const { world, engagements } = mismatch({ ...same, strength: 12 }, same)
  const resolver = createCombatResolver()
  const b = world.units[1]
  resolver.tire(b, R.staminaPool(b))
  resolver.shake(b, T.MORALE.START - T.MORALE.ROUT_THRESHOLD - 5)
  const result = resolver({ engagements, world, random: createRng(2), turn: 3 })
  assert.equal(result.routed.find(r => r.unitId === 'b')?.why, 'worn')
})

test('the rout says why a unit broke: shot down with no way to hit back, by missiles it has none to answer', () => {
  const { world } = mismatch()
  const resolver = createCombatResolver()
  const [archers, b] = world.units
  resolver.shake(b, T.MORALE.START - T.MORALE.ROUT_THRESHOLD - 1)
  const hit = resolver.volley(b, 6, 3, archers)
  assert.equal(hit.broke, true)
  assert.equal(hit.why, 'shot')
})

test('a volley counts toward the ten minutes of the unit that loosed it: archers who shoot down more than they lose do not break', () => {
  const { world } = mismatch({ primaryWeapon: 'self_bow_basic' }, { primaryWeapon: 'self_bow_basic' })
  const resolver = createCombatResolver()
  const [a, b] = world.units
  resolver.shake(a, T.MORALE.START - T.MORALE.ROUT_THRESHOLD + 3)
  resolver.volley(b, 8, 5, a)
  const hit = resolver.volley(a, 2, 5, b)
  assert.equal(hit.broke, false)
  // And in the next ten minutes, with nothing to show for it, it breaks.
  assert.equal(resolver.volley(a, 10, 6, b).broke, true)
})

test('only men at breaking point take heart from their own success: a steady unit that wins its fight is not lifted by it', () => {
  const run = (heart) => {
    const saved = T.WINNING.HEART
    T.WINNING.HEART = heart
    try {
      const { world, engagements } = mismatch()
      const resolver = createCombatResolver()
      resolver.shake(world.units[0], 20)
      resolver({ engagements, world, random: createRng(9), turn: 3 })
      return resolver.getState('a').morale
    } finally { T.WINNING.HEART = saved }
  }
  assert.ok(T.WINNING.HEART > 0)
  assert.equal(run(T.WINNING.HEART), run(0))
})
