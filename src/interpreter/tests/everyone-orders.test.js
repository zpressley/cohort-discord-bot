// src/interpreter/tests/everyone-orders.test.js
//
// Orders for the whole army, read by the grammar alone (ruled 2026-11-30:
// "Does not understand all units"). The live game may have no AI, so none
// of these needs one.

const { test } = require('node:test')
const assert = require('node:assert/strict')

const { parseLine } = require('../grammar')
const { interpretText, interpretLines } = require('../orders')
const { contextFor } = require('./fixtures/score')
const { createBattleStore } = require('../../web/battles')
const { scriptedTransport, createAiClient } = require('../../llm')

const store = createBattleStore({})
const context = contextFor(store, 'crownhill', 'germania')
const all = context.units.map(u => u.id).sort()
const skirmishers = context.units.find(u => /skirmishers/.test(u.id)).id
const warriors = context.units.find(u => /warriors/.test(u.id)).id
const read = (text) => interpretText(text, context, {})
const actionOf = (r, id) => r.orders.filter(o => o.unitRef === id).map(o => o.action)
const others = (id) => all.filter(u => u !== id)

// Every plain verb, as the engine gets it.
const VERBS = [['advance', 'advance'], ['charge', 'advance'], ['attack the enemy', 'advance'], ['hold', 'hold'], ['fall back', 'withdraw']]

test('"everyone advance, skirmishers hold" is two orders: everyone else advances, the skirmishers hold', async () => {
  const r = await read('everyone advance, skirmishers hold')
  assert.deepEqual(r.questions, [])
  for (const id of others(skirmishers)) assert.deepEqual(actionOf(r, id), ['advance'])
  assert.deepEqual(actionOf(r, skirmishers), ['hold'])
})

test('an order for everyone and an order naming a unit are two orders, with every plain verb, either way round, with a comma, "and", a full stop or nothing between', async () => {
  const joins = [', ', ' and ', '. ', ' ']
  const whos = ['everyone', 'all units', 'every unit', 'the whole army']
  for (const [verb, action] of VERBS) {
    const theirs = action === 'hold' ? ['advance', 'advance'] : ['hold', 'hold']
    for (const who of whos) {
      for (const join of joins) {
        for (const text of [`${who} ${verb}${join}skirmishers ${theirs[0]}`, `skirmishers ${theirs[0]}${join}${who} ${verb}`]) {
          const r = interpretLines([text], context)
          assert.deepEqual(r.questions, [], text)
          for (const id of others(skirmishers)) assert.deepEqual(actionOf(r, id), [action], `${text}: ${id}`)
          assert.deepEqual(actionOf(r, skirmishers), [theirs[1]], `${text}: skirmishers`)
        }
      }
    }
  }
})

test('"everyone hold, horse to E6": everyone else holds, the unit named marches', async () => {
  const r = await read('everyone hold, warriors to E6')
  assert.deepEqual(r.questions, [])
  assert.deepEqual(actionOf(r, warriors), ['move'])
  for (const id of others(warriors)) assert.deepEqual(actionOf(r, id), ['hold'])
})

test('an order that names a unit wins over "everyone" in the same message, whichever comes first, and the read-back lists the unit once', async () => {
  for (const text of ['all units attack enemy, skirmishers hold', 'skirmishers hold, all units attack enemy', 'everyone advance\nskirmishers hold', 'skirmishers hold; everyone advance']) {
    const r = await read(text)
    assert.deepEqual(actionOf(r, skirmishers), ['hold'], text)
    const lines = r.understood.filter(l => l.includes(skirmishers))
    assert.equal(lines.length, 1, `${text}: ${r.understood.join(' | ')}`)
    assert.match(lines[0], new RegExp(`^${skirmishers}: hold`))
  }
})

test('"everyone else" still means every unit not named in the other orders', async () => {
  const r = await read('warriors advance, everyone else hold')
  assert.deepEqual(actionOf(r, warriors), ['advance'])
  for (const id of others(warriors)) assert.deepEqual(actionOf(r, id), ['hold'])
})

test('with every unit named in other orders, "everyone" has no one left to order and asks nothing', async () => {
  const named = context.units.map(u => `${u.id.replace(/^red_/, '').replace(/_/g, ' ')} hold`)
  const r = interpretLines([...named, 'everyone advance'], context)
  assert.deepEqual(r.questions, [])
  for (const id of all) assert.deepEqual(actionOf(r, id), ['hold'])
})

test('"every unit", "each unit", "all my units", "all my men", "all the men", "all forces", "the whole lot" are everyone', async () => {
  for (const who of ['every unit', 'each unit', 'all my units', 'all my men', 'all the men', 'all forces', 'the whole lot', 'every single unit', 'all your units', 'all of you', 'all troops', 'the whole army']) {
    assert.equal(parseLine(`${who} advance`).unitRef, 'everyone', who)
    const r = await read(`${who} advance`)
    assert.deepEqual(r.questions, [], who)
    assert.deepEqual(r.orders.map(o => o.unitRef).sort(), all, who)
  }
})

test('"every unit except the skirmishers" is everyone but them', async () => {
  const r = await read('every unit except the skirmishers advance')
  assert.deepEqual(r.questions, [])
  assert.deepEqual(r.orders.map(o => o.unitRef).sort(), others(skirmishers))
})

test('a missing verb asks what, not who, and offers answers to tap: "all units enemy", "everyone enemy", "warriors enemy"', async () => {
  for (const [text, who] of [['All units enemy', 'all your units'], ['everyone enemy', 'all your units'], ['every unit the enemy', 'all your units'], ['warriors enemy', warriors]]) {
    const r = await read(text)
    assert.equal(r.orders.length, 0, text)
    assert.deepEqual(r.questions, [`What should ${who} do about the enemy?`], text)
    assert.doesNotMatch(r.questions[0], /Who do you mean/)
    const choice = r.choices.find(c => c.question === r.questions[0])
    assert.ok(choice, text)
    assert.equal(choice.place, text)
    assert.deepEqual(choice.options.map(o => o.label), ['advance on the enemy', 'hold'])
    // Tapped, the answer takes the place of the words, and reads.
    for (const option of choice.options) {
      const again = await read(option.text)
      assert.deepEqual(again.questions, [], option.text)
      assert.ok(again.orders.length > 0, option.text)
    }
  }
})

test('the clear piece is kept when another piece is unclear: "All units enemy, skirmishers hold" holds the skirmishers and asks only about the first piece', async () => {
  for (const text of ['All units enemy, skirmishers hold', 'skirmishers hold, all units enemy', 'everyone enemy and skirmishers hold']) {
    const r = await read(text)
    assert.deepEqual(r.orders.map(o => [o.unitRef, o.action]), [[skirmishers, 'hold']], text)
    assert.deepEqual(r.questions, ['What should all your units do about the enemy?'], text)
    // The answer tapped: everyone else attacks, the skirmishers still hold.
    const option = r.choices[0].options[0]
    const at = text.toLowerCase().indexOf(r.choices[0].place.toLowerCase())
    assert.ok(at >= 0, text)
    const answered = await read(text.slice(0, at) + option.text + text.slice(at + r.choices[0].place.length))
    assert.deepEqual(answered.questions, [])
    assert.deepEqual(actionOf(answered, skirmishers), ['hold'])
    for (const id of others(skirmishers)) assert.deepEqual(actionOf(answered, id), ['advance'])
  }
})

test('when who is understood but not what, the question says so, and never asks who', async () => {
  for (const [text, who] of [['everyone dance, skirmishers hold', 'all your units'], ['all units enemy skirmishers hold', 'all your units'], ['everyone dance', 'all your units'], ['warriors dance', warriors]]) {
    const r = await read(text)
    assert.equal(r.questions.length, 1, text)
    assert.doesNotMatch(r.questions[0], /Who do you mean/, text)
    assert.match(r.questions[0], new RegExp(`^I know you mean ${who}, but I don't follow what they should do`), text)
  }
})

test('an unknown unit is still asked about by name: "elephants advance" asks who', async () => {
  const r = await read('elephants advance')
  assert.match(r.questions[0], /Who do you mean by "elephants"/)
  // ... and in a line of two orders, by its own name, not the whole piece.
  const two = await read('legionaries advance, everyone else hold')
  assert.match(two.questions[0], /^Who do you mean by "legionaries"\?/)
})

test('with an AI, a line the grammar reads only part of still goes to the AI whole', async () => {
  const transport = scriptedTransport(() => ({
    text: JSON.stringify({ orders: [
      { units: ['all'], action: 'advance', place: null, then_hold: false, careful: false, against: null, let_pass: 0, regardless: false },
      { units: [skirmishers], action: 'hold', place: null, then_hold: false, careful: false, against: null, let_pass: 0, regardless: false }
    ], question: null, note: null, surrender: false }),
    usage: { inputTokens: 900, outputTokens: 60 }
  }))
  const ai = createAiClient({ transport, retries: 0 })
  const r = await interpretText('All units enemy, skirmishers hold', context, { ai })
  assert.equal(transport.calls.length, 1)
  assert.deepEqual(actionOf(r, skirmishers), ['hold'])
  for (const id of others(skirmishers)) assert.deepEqual(actionOf(r, id), ['advance'])
})

test('with an AI that fails, the line is read as with no AI: the clear piece kept, the unclear one asked about', async () => {
  const transport = scriptedTransport(() => { throw new Error('down') })
  const ai = createAiClient({ transport, retries: 0 })
  const r = await interpretText('All units enemy, skirmishers hold', context, { ai })
  assert.deepEqual(r.orders.map(o => [o.unitRef, o.action]), [[skirmishers, 'hold']])
  assert.deepEqual(r.questions, ['What should all your units do about the enemy?'])
})

test('a long line of unclear pieces for everyone is read in bounded time', async () => {
  const text = Array.from({ length: 40 }, (_, i) => (i % 2 ? 'everyone enemy' : 'skirmishers hold')).join(', ').slice(0, 600)
  const start = process.hrtime.bigint()
  await read(text)
  interpretLines([text], context)
  const ms = Number(process.hrtime.bigint() - start) / 1e6
  assert.ok(ms < 3000, `${ms} ms`)
})
