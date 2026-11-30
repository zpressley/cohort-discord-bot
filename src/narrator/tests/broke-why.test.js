// src/narrator/tests/broke-why.test.js
//
// The dispatch says why a unit broke (ruled 2026-11-30: "Seems off to have
// killed 3x the men but broke for some reason"). The engine puts the reason
// on the rout event; his own units' reasons are told to him in full, an
// enemy's only as far as it could be seen.

const { test } = require('node:test')
const assert = require('node:assert/strict')

const { report, visibleEvents } = require('../turnNarrator')
const { BROKE_WHY } = require('../words')
const { resolveMap } = require('../../engine/map/map')
const { fromLabel } = require('../../engine/map/labels')

const map = resolveMap('crownhill')
const at = (label) => fromLabel(label)
const side = (unitId, killed, morale) => ({ unitId, killed, morale, stamina: 50, chaos: 0, terrain: 'plains', prepared: false, chargeImpact: false, flankBonus: 0, surprise: false, crowding: 0 })
const fight = (a, b) => ({ type: 'exchange', turn: 4, roundInContact: 1, a, b, push: { winnerId: null, differential: 0 } })

function told(routs) {
  return report({
    map,
    ownIds: new Set(['red_axemen', 'red_spears']),
    seenEnemyIds: new Set(['blue_slingers', 'blue_swords']),
    whereIs: (id) => (id === 'red_axemen' ? at('H7') : at('D8')),
    events: [
      fight(side('red_axemen', 5, 20), side('blue_slingers', 17, 30)),
      fight(side('red_spears', 4, 60), side('blue_swords', 12, 20)),
      ...routs
    ]
  })
}

test('the dispatch says why a unit broke: his own unit, worn out', () => {
  const lines = told([{ type: 'rout', turn: 4, unitId: 'red_axemen', by: 'blue_slingers', why: 'worn' }])
  assert.ok(lines.some(l => l.startsWith('red_axemen:') && l.includes('then BROKE, worn out, and fled from blue_slingers')), lines.join('\n'))
})

test('the dispatch says why a unit broke: every reason the engine gives has plain words', () => {
  for (const why of ['breakingPoint', 'worn', 'casualties', 'flank', 'shot', 'driven', 'crowded', 'surprise', 'chaos']) {
    const lines = told([{ type: 'rout', turn: 4, unitId: 'red_axemen', by: 'blue_slingers', why }])
    assert.ok(lines.some(l => l.includes(`then BROKE, ${BROKE_WHY.said[why]}, and fled`)), `${why}: ${lines.join('\n')}`)
  }
})

test('of an enemy unit that broke, only what could be seen is told: driven back, but not worn out', () => {
  const seen = told([{ type: 'rout', turn: 4, unitId: 'blue_swords', by: 'red_spears', why: 'driven' }])
  assert.ok(seen.some(l => l.includes('broke blue_swords (driven back)')), seen.join('\n'))
  const unseen = told([{ type: 'rout', turn: 4, unitId: 'blue_swords', by: 'red_spears', why: 'worn' }])
  assert.ok(unseen.some(l => l.includes('broke blue_swords')), unseen.join('\n'))
  assert.ok(!unseen.some(l => /worn out/.test(l)), 'how worn his men were, no one could see')
})

test('the reason an enemy unit broke is taken off the events his side is told, unless it could be seen', () => {
  const events = [
    { type: 'rout', turn: 4, unitId: 'blue_swords', by: 'red_spears', why: 'breakingPoint' },
    { type: 'rout', turn: 4, unitId: 'blue_slingers', by: 'red_axemen', why: 'flank' },
    { type: 'rout', turn: 4, unitId: 'red_spears', by: 'blue_swords', why: 'worn' }
  ]
  const red = visibleEvents(events, { ownIds: new Set(['red_spears', 'red_axemen']), seenEnemyIds: new Set(['blue_swords', 'blue_slingers']) })
  assert.deepEqual(red.map(e => e.why), [null, 'flank', 'worn'])
})

test('a rout with no reason on it is told as before', () => {
  const lines = told([{ type: 'rout', turn: 4, unitId: 'red_axemen', by: 'blue_slingers' }])
  assert.ok(lines.some(l => l.includes('then BROKE and fled from blue_slingers')), lines.join('\n'))
})
