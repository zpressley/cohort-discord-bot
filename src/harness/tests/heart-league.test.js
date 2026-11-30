// src/harness/tests/heart-league.test.js
//
// Men who are winning do not break (ruled 2026-11-30), measured in whole
// battles between two computer armies (harness/heart-league.js).

const { test } = require('node:test')
const assert = require('node:assert/strict')

const { play } = require('../heart-league')

const BATTLES = [['ashford', 'pitched', 'germania', 1], ['thornwood', 'ground', 'rome', 2], ['ravenridge', 'pitched', 'parthia', 3], ['crownhill', 'pitched', 'celts', 4]]

test('in whole battles, no unit breaks in ten minutes in which it killed three for every man it lost, and every battle ends', () => {
  let won = 0
  for (const [map, kind, faction, seed] of BATTLES) {
    const out = play(map, kind, faction, seed, 'red')
    assert.ok(out.decided, `${map} ${faction} seed ${seed} ended`)
    won += out.won.length
    const winningBreaks = out.breaks.filter(b => !b.driven && b.dealt >= 3 && b.dealt >= 3 * Math.max(1, b.lost))
    assert.deepEqual(winningBreaks, [], `${map} ${faction} seed ${seed}`)
  }
  assert.ok(won > 0, 'units did win ten minutes of fighting')
})

test('in whole battles, every unit that breaks carries the reason it broke', () => {
  for (const [map, kind, faction, seed] of BATTLES) {
    const out = play(map, kind, faction, seed, 'blue')
    assert.ok(out.breaks.length > 0)
    for (const b of out.breaks) assert.ok(b.why, `${b.id} at ${b.turn} broke with a reason`)
  }
})
