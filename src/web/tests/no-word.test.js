// src/web/tests/no-word.test.js
//
// Units sent far, through the server. Ruled 2026-11-30, of a battle on
// Crownhill: "Units sent on long missions are seemingly lost forever. I sent
// two units around to flank and they are gone and have not heard from
// them." Built in docs/DECISIONS.md, "What was found, and how word from far
// units was mended". With his Commander on the field he hears of units
// beyond his immediate range by rider; he notices when no word comes (ruled
// 2026-11-23), and is never told why.

const { test } = require('node:test')
const assert = require('node:assert/strict')

const { createServer } = require('../server')
const { createBattleStore } = require('../battles')
const { RIDER } = require('../../narrator/words')

async function start(store = createBattleStore({})) {
  const server = createServer(store)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const api = async (method, url, body) => {
    const res = await fetch(base + url, {
      method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined
    })
    return { status: res.status, body: res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text() }
  }
  return { server, base, api, close: () => new Promise(resolve => server.close(resolve)) }
}

// Zach's battle: Crownhill, a pitched battle, Germania (red) against the
// Berbers, his Commander on the field. Two units are sent round the flanks,
// one by Harrow Bridge and the North Ford, one by the South Ford, to behind
// the enemy, a leg at a time as he sees each leg done. Every stop is kept.
const LEGS = { 'Axemen': ['B3-SE', 'F2-NE', 'I3-NE', 'J6-NW'], 'Spearmen': ['C9-NW', 'D9-NE', 'H10-NW', 'J7-SW'] }
async function flankMarch(app, store, seed) {
  const commander = (await app.api('POST', '/api/commanders', { faction: 'germania', kind: 'wall', holds: 'survival' })).body.token
  const seat = (await app.api('POST', '/api/battles', { opponent: 'computer', side: 'red', map: 'crownhill', kind: 'pitched', faction: 'germania', enemyFaction: 'berbers', seed, commander })).body.seats.red
  const game = store.seatOf(seat).entry.game
  const leg = { Axemen: 0, Spearmen: 0 }
  const stops = []
  let tent = (await app.api('GET', `/api/seat/${seat}`)).body
  for (let i = 0; i < 40 && tent.battle.status !== 'finished'; i++) {
    const lines = []
    for (const [name, legs] of Object.entries(LEGS)) {
      const u = tent.own.find(o => o.name === name)
      if (!u) continue
      if (i === 0) lines.push(`${name} march to ${legs[0]}.`)
      else if (u.at === legs[leg[name]] && leg[name] < legs.length - 1) lines.push(`${name} march to ${legs[++leg[name]]}.`)
    }
    await app.api('POST', `/api/seat/${seat}/orders`, { text: lines.join('\n') })
    tent = (await app.api('GET', `/api/seat/${seat}`)).body
    const alive = game.battle.world.units.filter(u => u.side === 'red' && u.strength > 0).map(u => u.id)
    stops.push({ tent, alive, turn: game.battle.turn, word: JSON.parse(JSON.stringify(game.word.red)) })
  }
  return stops
}

// The seeds searched for a battle in which word of both is late and stops
// for a while (seed 1 was Zach's kind of battle when this was built).
async function silentStretch(app, store) {
  for (let seed = 1; seed <= 12; seed++) {
    const stops = await flankMarch(app, store, seed)
    if (stops.some(s => s.tent.battle.status !== 'finished' && s.tent.own.some(u => u.word?.noWord))) return stops
  }
  throw new Error('no flank march went without word for a while')
}

test('a unit he has had no word of is never gone from his Army tab or his map: every unit of his that lives is shown, where he last knew it', async () => {
  const store = createBattleStore({})
  const app = await start(store)
  try {
    const stops = await silentStretch(app, store)
    for (const { tent, alive, word } of stops.filter(s => s.tent.battle.status !== 'finished')) {
      for (const id of alive) {
        const shown = tent.own.find(u => u.id === id)
        assert.ok(shown, `${id} lives, and is shown`)
        assert.ok(shown.position, `${id} has a place on the map`)
        assert.deepEqual(shown.position, word.units[id].position, 'where word last put them')
      }
    }
  } finally { await app.close() }
})

test('a unit he has had no word of says how long, where he last knew it and what it was doing: "no word for 50 min", "last known at F9-NE, marching to H9-SE"', async () => {
  const store = createBattleStore({})
  const app = await start(store)
  try {
    const stops = await silentStretch(app, store)
    let seen = 0
    for (const { tent } of stops.filter(s => s.tent.battle.status !== 'finished')) {
      for (const u of tent.own.filter(o => o.word?.noWord)) {
        seen++
        assert.equal(u.word.said, RIDER.noWord(u.word.minutesAgo))
        assert.match(u.word.said, /^no word for (\d+ h)?( ?\d+ min)?$/)
        assert.equal(u.word.lastKnown, `last known at ${u.at}, ${u.order}`)
        assert.equal(u.word.cutOff, false, 'he is not told they are cut off')
      }
    }
    assert.ok(seen > 0)
  } finally { await app.close() }
})

test('when he is asked for orders, the dispatch says once which units he has had no word of and for how long, and not why', async () => {
  const store = createBattleStore({})
  const app = await start(store)
  try {
    const stops = await silentStretch(app, store)
    let told = 0
    for (const { tent } of stops.filter(s => s.tent.battle.status !== 'finished')) {
      const silent = tent.own.filter(u => u.word?.noWord)
      const lines = tent.dispatches[0].lines
      const said = lines.filter(l => /^You have had no word from /.test(l))
      if (silent.length === 0) { assert.equal(said.length, 0, 'nothing said while word comes'); continue }
      told++
      assert.equal(said.length, 1, 'one line, once')
      for (const u of silent) assert.ok(said[0].includes(`${u.name} for ${u.word.said.replace('no word for ', '')}`), `${u.name}, and for how long`)
      assert.doesNotMatch(lines.join('\n'), /cut off|no rider can get through/i)
    }
    assert.ok(told > 0)
  } finally { await app.close() }
})

test('word that a unit far off got where he sent it reaches him in the dispatch, as old as it is', async () => {
  const store = createBattleStore({})
  const app = await start(store)
  try {
    const stops = await silentStretch(app, store)
    const lines = stops.flatMap(s => s.tent.dispatches[0].lines)
    assert.ok(lines.some(l => /^Word from (\d+ h ?)?(\d+ min)? ago: (Axemen|Spearmen) arrived /.test(l)), 'a far unit\'s arrival, told late')
  } finally { await app.close() }
})

test('fog of war, no word: the line and the card are made from his own word of them, and say nothing of the enemy near them or of where they truly are', async () => {
  const store = createBattleStore({})
  const app = await start(store)
  try {
    const stops = await silentStretch(app, store)
    let seen = 0
    for (const { tent, word, turn } of stops.filter(s => s.tent.battle.status !== 'finished')) {
      for (const u of tent.own.filter(o => o.word?.noWord)) {
        seen++
        const known = word.units[u.id]
        assert.equal(u.word.minutesAgo, (turn - known.heard) * 10, 'as old as his last word of them')
        assert.ok(known.overdue, 'judged from his own ledger')
        assert.deepEqual(u.position, known.position)
        assert.doesNotMatch(u.word.lastKnown, /enemy/)
      }
      const said = tent.dispatches[0].lines.find(l => /^You have had no word from /.test(l))
      if (said) assert.doesNotMatch(said, /enemy/)
    }
    assert.ok(seen > 0)
  } finally { await app.close() }
})
