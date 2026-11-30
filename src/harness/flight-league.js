// src/harness/flight-league.js
//
// How broken units run, in battles between two computer armies (ruled
// November 30, 2026: "Broken troops seem to become the fastest troops in
// the game and sprint past you"; docs/DECISIONS.md, "What was found, and
// how flight was slowed"). The same faction on both sides, played by the
// computer (opponent/planner.js), a day of twelve hours, every field and
// every kind it offers, each battle fought twice: once with the west called
// red, once with it called blue, so the west's share says whether the
// field is fair and not whether one name steps first.
//
// It measures, per field and kind:
//   - the west's share of the battles won (a night or a draw a half);
//   - battle length, and how battles end;
//   - routs, rallies, units fled off the field, men lost running (pursuit),
//     and how far (tiles, minutes) a unit runs before it rallies;
//   - ground covered in each ten minutes, foot and horse, running and
//     marching under orders, by the ground covered (open, road, woods,
//     ford): tiles, and terrain cost spent;
//   - running past the enemy: ticks in which a running unit went by within
//     one tile of a formed enemy unit and ended the tick out of his reach,
//     and ticks in which it got past one (started farther from its own edge
//     than an enemy no more than two tiles to either side of its line, and
//     ended nearer).
//
//   --battles N    battles per field, kind and naming (default 400)
//   --map name     one field only
//   --kind k       one kind only
//   --root dir     the src to measure (default this one): an older build,
//                  to compare before and after on the same seeds
//
//   node src/harness/flight-league.js --battles 400
//
// Movement is read by wrapping the movement resolver before the engine is
// loaded (the engine itself is not changed to be measured).

const path = require('path')
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback }
const ROOT = path.resolve(arg('--root', path.join(__dirname, '..')))
const need = (p) => require(path.join(ROOT, p))

// ── The wrap: every tick's orders and what came of them ──
const simultaneous = need('engine/movement/simultaneous')
const resolve = simultaneous.resolveSimultaneousMovement
let ticks = null
simultaneous.resolveSimultaneousMovement = (world, orders, map, options) => {
  const before = new Map(world.units.filter(u => u.strength > 0).map(u => [u.id, { ...u.position }]))
  const results = resolve(world, orders, map, options)
  if (ticks) ticks.push({ world, orders, map, before, results })
  return results
}

const { createGame, submitOrders, waitingOn } = need('engine/orchestrator')
const { planTurn } = need('opponent/planner')
const { loadScenario, mapChoices } = need('adapters/hotseat/scenarios')
const { fieldFactions, FACTIONS } = need('engine/army/factions')
const { withSecondLine } = need('engine/army/secondLine')
const { kindSpec, kindsOf } = need('data/maps')
const T = need('engine/combat/tables')

const BATTLES = Number(arg('--battles', 400))
const ONLY_MAP = arg('--map', null)
const ONLY_KIND = arg('--kind', null)
const MAX_STOPS = 4000

const other = (s) => (s === 'red' ? 'blue' : 'red')
const renamed = (id) => id.replace(/^(red|blue)_/, (m, s) => `${other(s)}_`)

function specFor(map, kind, faction, west) {
  let spec = withSecondLine(fieldFactions(loadScenario('meeting-battle', { map, deploy: true, kind }), { red: faction, blue: faction }), { red: faction, blue: faction })
  spec = { ...spec, standingOrders: {}, dayMinutes: T.DAY.MINUTES, ...kindSpec(map, kind) }
  if (west === 'red') return spec
  // The west called blue: every unit's side and name the other way.
  return {
    ...spec,
    units: spec.units.map(u => ({ ...u, id: renamed(u.id), side: other(u.side) })),
    sides: { red: spec.sides.blue, blue: spec.sides.red }
  }
}

const tileDistance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
const ground = (tiles) => {
  if (tiles.some(t => t.terrain === 'ford')) return 'ford'
  if (tiles.some(t => t.terrain === 'forest')) return 'woods'
  if (tiles.length && tiles.filter(t => t.terrain === 'road' || t.terrain === 'bridge').length * 2 >= tiles.length) return 'road'
  return 'open'
}

function play(map, kind, faction, west, seed) {
  const spec = specFor(map, kind, faction, west)
  const game = createGame(spec, { seed })
  ticks = []
  let stops = 0
  while (!game.outcome.decided && stops < MAX_STOPS) {
    stops++
    for (const side of ['red', 'blue']) {
      if (game.outcome.decided || !waitingOn(game).includes(side)) continue
      submitOrders(game, side, planTurn(game, side))
    }
  }
  const edgeOf = (side) => spec.sides[side].homeEdge
  // How far a tile is from a side's own edge, along the way it runs.
  const fromEdge = (p, side, m) => ({ west: p.x, east: m.width - 1 - p.x, north: p.y, south: m.height - 1 - p.y }[edgeOf(side)])
  const across = (a, b, side) => (edgeOf(side) === 'west' || edgeOf(side) === 'east' ? Math.abs(a.y - b.y) : Math.abs(a.x - b.x))
  let passedBy = 0; let gotPast = 0; let flightTicks = 0
  for (const t of ticks) {
    const fleeing = new Set(t.orders.filter(o => o.fleeing).map(o => o.unitId))
    for (const r of t.results) {
      const unit = t.world.units.find(u => u.id === r.unitId) ?? null
      if (!unit || r.skipped || r.held || r.failed) continue
      const order = t.orders.find(o => o.unitId === r.unitId)
      const running = fleeing.has(r.unitId)
      const tiles = r.tilesTraversed ?? []
      const cost = Math.round(tiles.reduce((s, x) => s + t.map.moveCost(x.coord), 0) * 100) / 100
      if (tiles.length > 0) {
        const how = running ? 'running' : order?.careful ? 'careful' : 'marching'
        const b = covered[`${unit.movementRange >= 5 ? 'horse' : 'foot'}|${ground(tiles)}|${how}`] ??= { n: 0, tiles: 0, cost: 0, max: 0 }
        b.n++; b.tiles += tiles.length; b.cost += cost; b.max = Math.max(b.max, tiles.length)
      }
      if (!running || tiles.length === 0) continue
      flightTicks++
      // The formed enemy as the tick began.
      const formed = [...t.before].filter(([id]) => {
        const e = t.world.units.find(u => u.id === id)
        return e && e.side !== unit.side && !fleeing.has(id)
      }).map(([, p]) => p)
      const end = r.to
      const besideOnTheWay = tiles.slice(0, -1).some(x => formed.some(p => tileDistance(p, x.coord) <= 1))
      if (besideOnTheWay && !formed.some(p => tileDistance(p, end) <= 1)) passedBy++
      if (formed.some(p => across(p, r.from, unit.side) <= 2 && fromEdge(p, unit.side, t.map) < fromEdge(r.from, unit.side, t.map) && fromEdge(end, unit.side, t.map) < fromEdge(p, unit.side, t.map))) gotPast++
    }
  }
  const log = game.battle.log
  const routs = log.ofType('rout')
  const rallies = log.ofType('rallied')
  const pursuit = log.ofType('pursuit')
  // How far each unit that rallied ran: from where it stood as it broke.
  const runs = []
  for (const r of rallies) {
    const broke = routs.filter(x => x.unitId === r.unitId && x.turn < r.turn).pop()
    if (!broke) continue
    const at = log.all().filter(e => e.type === 'move' && e.unitId === r.unitId && e.turn > broke.turn && e.turn <= r.turn)[0]?.from
    if (!at) continue
    runs.push({ tiles: Math.abs(at.x - r.at.x) + Math.abs(at.y - r.at.y), minutes: (r.turn - broke.turn) * 10 })
  }
  const routTurn = new Map()
  for (const r of routs) routTurn.set(`${r.unitId}|${r.turn}`, true)
  const atBreak = pursuit.filter(p => routTurn.has(`${p.unitId}|${p.turn}`))
  const later = pursuit.filter(p => !routTurn.has(`${p.unitId}|${p.turn}`))
  const o = game.outcome
  const westWon = o.winner === west ? 1 : o.winner === other(west) ? 0 : 0.5
  return {
    decided: o.decided, westWon, reason: o.reason, minutes: game.minutesElapsed,
    routs: routs.length, rallies: rallies.length, fled: game.battle.fledUnits.length,
    killedRunning: pursuit.reduce((s, p) => s + p.killed, 0),
    killedAtBreak: atBreak.reduce((s, p) => s + p.killed, 0),
    killedLater: later.reduce((s, p) => s + p.killed, 0),
    caughtLater: later.length,
    runs, passedBy, gotPast, flightTicks,
    struckPassing: pursuit.filter(p => p.passing).length
  }
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0 }
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const r1 = (x) => Math.round(x * 10) / 10
const r2 = (x) => Math.round(x * 100) / 100

// Ground covered in ten minutes: foot|ground|how -> { n, tiles, cost, max }.
const covered = {}

const keys = Object.keys(FACTIONS)
const all = []
for (const { id: map } of mapChoices({ big: true }).filter(m => !ONLY_MAP || m.id === ONLY_MAP)) {
  for (const kind of kindsOf(map).filter(k => !ONLY_KIND || k === ONLY_KIND)) {
    const rows = []
    for (const west of ['red', 'blue']) {
      for (let i = 0; i < BATTLES; i++) rows.push({ west, ...play(map, kind, keys[i % keys.length], west, 1 + i) })
    }
    all.push(...rows)
    const n = rows.length
    const share = (w) => { const rs = rows.filter(r => r.west === w); return Math.round(1000 * mean(rs.map(r => r.westWon))) / 10 }
    const reasons = {}
    for (const r of rows) reasons[r.reason] = (reasons[r.reason] ?? 0) + 1
    const runs = rows.flatMap(r => r.runs)
    const ft = rows.reduce((s, r) => s + r.flightTicks, 0)
    console.log(`${map} ${kind}: west ${Math.round(1000 * mean(rows.map(r => r.westWon))) / 10}% (red-west ${share('red')} / blue-west ${share('blue')}); ` +
      `${median(rows.map(r => r.minutes))} (${Math.round(mean(rows.map(r => r.minutes)))}) min; ${rows.filter(r => !r.decided).length} not ended`)
    console.log(`    ends: ${Object.entries(reasons).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`)
    console.log(`    a battle: routs ${r2(mean(rows.map(r => r.routs)))}, rallied ${r2(mean(rows.map(r => r.rallies)))}, fled ${r2(mean(rows.map(r => r.fled)))}, ` +
      `men lost running ${r1(mean(rows.map(r => r.killedRunning)))} (as it broke ${r1(mean(rows.map(r => r.killedAtBreak)))}, after ${r1(mean(rows.map(r => r.killedLater)))}; caught after ${r2(mean(rows.map(r => r.caughtLater)))})`)
    console.log(`    ran before rallying: ${r1(mean(runs.map(x => x.tiles)))} tiles (median ${median(runs.map(x => x.tiles))}), ${Math.round(mean(runs.map(x => x.minutes)))} min (median ${median(runs.map(x => x.minutes))}); ` +
      `ticks running ${ft}: went by a formed enemy within a tile and got away ${rows.reduce((s, r) => s + r.passedBy, 0)}, struck as it went by ${rows.reduce((s, r) => s + r.struckPassing, 0)}, got past one ${rows.reduce((s, r) => s + r.gotPast, 0)} (${r1(100 * rows.reduce((s, r) => s + r.gotPast, 0) / Math.max(1, ft))}% of ticks running; in ${rows.filter(r => r.gotPast > 0).length} of ${n} battles)`)
  }
}

// Ground covered in ten minutes, every battle together.
console.log('\nGround covered in ten minutes (ticks that moved at all): tiles mean / max, terrain cost mean, ticks')
for (const horse of [false, true]) {
  for (const g of ['open', 'road', 'woods', 'ford']) {
    const line = (how) => { const b = covered[`${horse ? 'horse' : 'foot'}|${g}|${how}`] ?? { n: 0, tiles: 0, cost: 0, max: 0 }; return `${how} ${r2(b.tiles / Math.max(1, b.n))} / ${b.max}, cost ${r2(b.cost / Math.max(1, b.n))}, ${b.n}` }
    console.log(`  ${horse ? 'horse' : 'foot '} ${g.padEnd(5)}  ${line('marching')}  |  ${line('careful')}  |  ${line('running')}`)
  }
}
const ft = all.reduce((s, r) => s + r.flightTicks, 0)
console.log(`\nall: ${all.length} battles; men lost running ${r1(mean(all.map(r => r.killedRunning)))} a battle; rallied ${r2(mean(all.map(r => r.rallies)))}; ` +
  `got past a formed enemy in ${r1(100 * all.reduce((s, r) => s + r.gotPast, 0) / Math.max(1, ft))}% of ticks running, went by one within a tile and got away in ${r1(100 * all.reduce((s, r) => s + r.passedBy, 0) / Math.max(1, ft))}%`)
if (all.some(r => !r.decided)) process.exitCode = 1
