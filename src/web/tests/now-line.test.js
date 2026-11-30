// src/web/tests/now-line.test.js
//
// The Army tab's "Now" line (ruled 2026-11-30: "Is it possible to see why my
// warriors are not attacking the enemy yet, it's taken 3 turns to get
// there"): what a unit is doing now and, when it is not what he ordered,
// why. Read from the battle; never a rule; never an enemy his side has not
// seen.

const { test } = require('node:test')
const assert = require('node:assert/strict')

const { nowLine } = require('../nowLine')
const { createBattleStore } = require('../battles')

// A small made-up field for the plain cases: a ford at F6-NW (21,20).
const terrain = { '21,20': 'ford', '20,20': 'ford' }
const map = { terrainAt: (p) => terrain[`${p.x},${p.y}`] ?? 'plains' }
const NAMES = { red_warriors: 'Warriors', red_axemen: 'Axemen', blue_swordsmen_1: 'enemy swordsmen 1', blue_slingers: 'enemy slingers', blue_hidden: 'enemy archers' }
const name = (text) => Object.entries(NAMES).sort((a, b) => b[0].length - a[0].length).reduce((t, [id, n]) => t.replace(new RegExp(`\\b${id}\\b`, 'g'), n), String(text))
const units = [
  { id: 'red_warriors', side: 'red', position: { x: 21, y: 20 } },
  { id: 'red_axemen', side: 'red', position: { x: 15, y: 20 } },
  { id: 'blue_swordsmen_1', side: 'blue', position: { x: 22, y: 20 } },
  { id: 'blue_slingers', side: 'blue', position: { x: 24, y: 20 } },
  { id: 'blue_hidden', side: 'blue', position: { x: 26, y: 26 } }
]
function lineOf({ unitId = 'red_warriors', order = null, events = [], engaged = [], enemies, crowding = 'organized', position, tick = 5 } = {}) {
  const turn = 5
  const game = {
    battle: {
      map, turn, world: { units }, fledUnits: [], previousEngagementKeys: new Set(engaged),
      log: { forTurn: (t) => events.filter(e => (e.turn ?? turn) === t).map(e => ({ turn, ...e })), all: () => events.map(e => ({ turn, ...e })) }
    },
    history: [{ ticks: [{ battleTurn: turn }] }]
  }
  const unit = units.find(u => u.id === unitId)
  const seen = enemies ?? [
    { id: 'blue_swordsmen_1', position: { x: 22, y: 20 }, status: 'visible', seenOnTurn: turn },
    { id: 'blue_slingers', position: { x: 24, y: 20 }, status: 'visible', seenOnTurn: turn }
  ]
  return nowLine({ game, side: 'red', unit, now: { position: position ?? unit.position, order, crowding, broken: false }, tick, enemies: seen, name })
}
const toF6NE = { action: 'move', target: { x: 22, y: 20 }, then: null }

test('a unit sent to a place an enemy holds says who holds it, and that it fights them from where it stands', () => {
  assert.equal(lineOf({ order: toF6NE, engaged: ['red_warriors|blue_swordsmen_1'] }),
    'Enemy swordsmen 1 hold F6-NE: your Warriors fight them from the ford')
})

test('a unit sent to a place an enemy holds, and not yet at it, is told who holds it', () => {
  assert.equal(lineOf({ order: toF6NE, position: { x: 18, y: 20 }, events: [{ type: 'move', unitId: 'red_warriors', from: { x: 16, y: 20 }, to: { x: 18, y: 20 }, reachedTarget: false, blockedBy: null }] }),
    'Enemy swordsmen 1 hold F6-NE, where you sent them')
})

test('a unit blocked short of a place an enemy holds says it can get no nearer', () => {
  assert.equal(lineOf({ order: toF6NE, events: [{ type: 'move', unitId: 'red_warriors', from: { x: 21, y: 20 }, to: { x: 21, y: 20 }, reachedTarget: false, blockedBy: 'blue_swordsmen_1' }] }),
    'Enemy swordsmen 1 hold F6-NE, where you sent them: your Warriors can get no nearer')
})

test('a unit in a fight says with whom, and the ground it fights on where it matters', () => {
  assert.equal(lineOf({ engaged: ['red_warriors|blue_swordsmen_1'] }), 'Fighting enemy swordsmen 1 in the ford')
  assert.equal(lineOf({ unitId: 'red_axemen', engaged: ['blue_swordsmen_1|red_axemen'] }), 'Fighting enemy swordsmen 1', 'on open ground, no ground is named')
})

test('a unit fighting a stack names everyone it is fighting', () => {
  assert.equal(lineOf({ engaged: ['red_warriors|blue_swordsmen_1', 'red_warriors|blue_slingers'] }), 'Fighting enemy slingers and enemy swordsmen 1 in the ford')
})

test('a unit crossing a ford on the march says it is slow going', () => {
  assert.equal(lineOf({ order: { action: 'move', target: { x: 30, y: 30 } }, enemies: [], events: [{ type: 'move', unitId: 'red_warriors', from: { x: 20, y: 20 }, to: { x: 21, y: 20 }, reachedTarget: false, blockedBy: null }] }),
    'Slow going in the ford')
})

test('a unit shot at and not in a fight says it is under fire, and from whom', () => {
  assert.equal(lineOf({ unitId: 'red_axemen', events: [{ type: 'volley', unitId: 'red_axemen', by: 'blue_slingers', killed: 3 }] }), 'Under fire from enemy slingers')
})

test('the line never names an enemy his side has not seen', () => {
  const line = lineOf({ unitId: 'red_axemen', events: [{ type: 'volley', unitId: 'red_axemen', by: 'blue_hidden', killed: 3 }] })
  assert.equal(line, 'Under fire from an enemy you cannot see')
  assert.ok(!/archers|blue_hidden/.test(line))
  const fight = lineOf({ unitId: 'red_axemen', engaged: ['red_axemen|blue_hidden'] })
  assert.equal(fight, 'Fighting an enemy you cannot see')
})

test('a unit with nothing to add shows only its order: no line at all', () => {
  assert.equal(lineOf({ unitId: 'red_axemen', order: { action: 'hold' } }), null)
  assert.equal(lineOf({ unitId: 'red_axemen', order: null }), null)
})

test('a far unit known by rider says what it was doing when word left it, not what it does now', () => {
  // Fighting now, but word of it is from tick 3, when it was not.
  assert.equal(lineOf({ tick: 3, engaged: ['red_warriors|blue_swordsmen_1'] }), null)
  assert.equal(lineOf({ tick: 3, events: [{ type: 'contact', turn: 3, aId: 'red_warriors', bId: 'blue_swordsmen_1' }] }), 'Fighting enemy swordsmen 1 in the ford')
})

test('a unit rallied with no heart says it will not go at the enemy, in the words the dispatch uses', () => {
  assert.match(lineOf({ unitId: 'red_axemen', events: [{ type: 'heldBack', unitId: 'red_axemen', action: 'advance' }] }), /^Axemen rallied with no heart left, and will not go at the enemy/)
})

test('an officer who lost the thread of his orders is told on the card, in the words the dispatch uses', () => {
  assert.match(lineOf({ unitId: 'red_axemen', events: [{ type: 'lostThread', unitId: 'red_axemen', officer: 'Arminius', lost: 'step', did: 'hold' }] }), /^Arminius of Axemen lost the thread of his orders/)
})

// ── Through the server: Zach's field (Crownhill, Germania against the Berbers, red) ──

async function crownhill(seed, turns) {
  const store = createBattleStore({})
  const token = (await store.muster({ opponent: 'computer', side: 'red', map: 'crownhill', kind: 'pitched', faction: 'germania', enemyFaction: 'berbers', seed })).seats.red
  for (let i = 0; i < turns; i++) await store.submit(token, i === 0 ? 'warriors to F6-NE' : '')
  return { store, token, view: store.view(token) }
}

test('on Crownhill, Warriors sent to F6-NE where the enemy stands are told who holds it, then that they fight in the ford beside it', async () => {
  const before = (await crownhill(7, 1)).view.own.find(u => u.name === 'Warriors')
  assert.equal(before.order, 'marching to F6-NE')
  assert.match(before.now, /^Enemy swordsmen 1 hold F6-NE, where you sent them$/)
  const atTheFord = (await crownhill(7, 2)).view.own.find(u => u.name === 'Warriors')
  assert.match(atTheFord.now, /hold F6-NE, where you sent them\. Slow going in the ford$/)
  const fighting = (await crownhill(7, 3)).view.own.find(u => u.name === 'Warriors')
  assert.match(fighting.now, /hold F6-NE, where you sent them; your Warriors fight enemy .* in the ford$/)
})

test('a unit with no news has no "now" in the view at all', async () => {
  const { view } = await crownhill(7, 1)
  const axemen = view.own.find(u => u.name === 'Axemen')
  assert.equal(axemen.order, 'holding (no orders yet)')
  assert.equal('now' in axemen, false)
})

test('every "now" line in a whole battle names only enemies his side knows', async () => {
  const store = createBattleStore({})
  const token = (await store.muster({ opponent: 'computer', side: 'red', map: 'crownhill', kind: 'pitched', faction: 'germania', enemyFaction: 'berbers', seed: 7 })).seats.red
  const { entry } = store.seatOf(token)
  let lines = 0
  for (let t = 0; t < 30 && !entry.game.outcome.decided; t++) {
    const view = store.view(token)
    const knownNames = new Set(view.enemies.map(e => (/^enemy\b/i.test(e.name) ? e.name.toLowerCase() : `enemy ${e.name.toLowerCase()}`)))
    const unknown = entry.game.battle.world.units.filter(u => u.side === 'blue' && !view.enemies.some(e => e.id === u.id))
    for (const u of view.own.filter(o => o.now)) {
      lines += 1
      assert.ok(!/blue_/.test(u.now), u.now)
      for (const e of unknown) {
        const called = `enemy ${e.id.replace(/^blue_/, '').replace(/_/g, ' ')}`
        if (!knownNames.has(called)) assert.ok(!u.now.toLowerCase().includes(called), `${u.name}: "${u.now}" names ${called}, unseen`)
      }
    }
    await store.submit(token, t === 0 ? 'everyone advance' : '')
  }
  assert.ok(lines > 0, 'some unit had something to say')
})

// ── An attack on one of a stack (ruled 2026-11-30: "300 men in a small space can't be selectively attacked") ──

test('an attack on one of several enemies on one tile is read back as a fight with them all', async () => {
  const { store, token } = await crownhill(7, 2)
  const read = await store.readBack(token, 'Warriors attack enemy swordsmen 1')
  assert.deepEqual(read.questions, [])
  assert.match(read.understood[0], /^Warriors: attack enemy swordsmen 1/)
  assert.deepEqual(read.notes, ['Enemy slingers stand with enemy swordsmen 1: Warriors will fight them all'])
  const alone = await store.readBack(token, 'Warriors attack enemy blue men')
  assert.deepEqual(alone.notes, [], 'an enemy alone on its tile: nothing more is said')
})
