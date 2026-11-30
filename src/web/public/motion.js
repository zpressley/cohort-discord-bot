// src/web/public/motion.js
//
// The map moves between turns (ruled 2026-11-28: "can we have transition
// movement between turns"). Drawing only: it changes nothing about the
// battle or what is told.
//
// It moves only between two views his side was given, and adds nothing to
// them (fog of war is held on the server; nothing more is asked of it):
//   - a unit in both, where he could see it in both (his own, or an enemy
//     in sight in both, or last seen in both), moves from where his map
//     showed it to where it shows it now, by a way over the ground (ruled
//     2026-11-30: "Animation needs to follow terrain"): the cheapest way
//     over the map's tiles at the costs the engine marches by (the view's
//     `map.moveCosts`), worked out here from the map alone. It is not the
//     way the unit took (that is not in the view, and an enemy's is not
//     his to know): it is a way it could have gone, between two places he
//     knew. Where there is none, the straight line;
//   - a unit new to his map fades in where it is shown; one gone from it,
//     or lost from sight (in sight before, last seen now), fades out where
//     it was while its "last seen" mark fades in;
//   - his units that broke, were destroyed or left the field say so, there,
//     for a moment ("broke", "destroyed", "left the field": words.js);
//   - where his men, or an enemy unit he sees in both, lost men, a short
//     pulse: the fight;
//   - the labels, the orders' arrows and the camps fade in at the end.
// With reduced motion asked for, none of it: the map changes at once.
// A tap finishes it at once (app.js).

import { TILE } from './map.js'

const NS = 'http://www.w3.org/2000/svg'
export const MOVE_MS = 2000
export const reducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}

const keyOf = (side, id) => `${side}:${id}`
function known(view) {
  const out = new Map()
  for (const u of view.own ?? []) if (u.position) out.set(keyOf('own', u.id), { position: u.position, seen: true, broken: Boolean(u.broken), strength: u.strength })
  for (const e of view.enemies ?? []) if (e.position) out.set(keyOf('enemy', e.id), { position: e.position, seen: e.status === 'visible', strength: e.strength })
  return out
}
const centre = (p) => ({ x: 26 + p.x * TILE + TILE / 2, y: 26 + p.y * TILE + TILE / 2 })

// ── The way over the ground ─────────────────────────────
// A pure function of (map, from, to): the same two tiles on the same map
// always give the same way, whoever walks it, and no unit is gone round
// (units pass through each other's tiles here; only the ground counts).
// A* over the tiles, four steps as the engine takes them
// (engine/movement/pathfinding.js), each tile costing what the engine
// charges to enter it; then the corners of its steps are smoothed where
// the straight cut stays on ground no dearer than the way it replaces (so
// a way along a road keeps to the road, and none is cut over water).
// Bounded: the search keeps to a box round the two ends and stops after
// WAY_STEPS tiles, falling back to the straight line. Ways are kept per
// map and (from, to), so a replay or a stack finds each once.
const WAY_PAD = 16
const WAY_STEPS = 5000
const SMOOTH_SPAN = 6
const grounds = new Map()
const signed = new WeakMap()

function groundOf(map) {
  if (!map || !Array.isArray(map.terrain) || !map.moveCosts || !(map.width > 0) || !(map.height > 0)) return null
  let sig = signed.get(map.terrain)
  if (!sig) {
    sig = `${map.width}x${map.height}|${JSON.stringify(map.moveCosts)}|${map.terrain.join('/')}`
    signed.set(map.terrain, sig)
  }
  let ground = grounds.get(sig)
  if (ground) return ground
  const { width: w, height: h } = map
  const cost = new Float64Array(w * h)
  let least = Infinity
  for (let y = 0; y < h; y++) {
    const row = map.terrain[y] ?? ''
    for (let x = 0; x < w; x++) {
      const c = map.moveCosts[row[x] ?? 'p']
      const v = typeof c === 'number' && c > 0 ? c : (c === undefined ? 1 : Infinity)
      cost[y * w + x] = v
      if (v < least) least = v
    }
  }
  ground = { w, h, cost, least: Number.isFinite(least) ? least : 1, ways: new Map() }
  if (grounds.size > 8) grounds.clear()
  grounds.set(sig, ground)
  return ground
}

function search(ground, a, b) {
  const { w, h, cost, least } = ground
  // (Room to go round: at least WAY_PAD tiles, and as far again as the two
  // ends are apart, for a river whose crossing is well up or down it.)
  const pad = Math.max(WAY_PAD, Math.abs(a.x - b.x) + Math.abs(a.y - b.y))
  const x0 = Math.max(0, Math.min(a.x, b.x) - pad)
  const x1 = Math.min(w - 1, Math.max(a.x, b.x) + pad)
  const y0 = Math.max(0, Math.min(a.y, b.y) - pad)
  const y1 = Math.min(h - 1, Math.max(a.y, b.y) + pad)
  const start = a.y * w + a.x
  const goal = b.y * w + b.x
  // The search's working room, kept on the ground and marked afresh for
  // each search (`seen`/`shut` hold the search's number), so nothing is
  // allocated per way.
  if (!ground.work) {
    const room = 4 * WAY_STEPS + 8
    ground.work = { run: 0, g: new Float64Array(w * h), from: new Int32Array(w * h), seen: new Int32Array(w * h), shut: new Int32Array(w * h), hf: new Float64Array(room), ho: new Int32Array(room), ht: new Int32Array(room) }
  }
  const work = ground.work
  const run = ++work.run
  const { g, from, seen, shut, hf, ho, ht } = work
  // A binary heap of (f, order, tile): ties go to the one put in first.
  let size = 0
  let order = 0
  const before = (fa, oa, fb, ob) => fa < fb || (fa === fb && oa < ob)
  const push = (f, t) => {
    if (size >= hf.length) return false
    const o = order++
    let i = size++
    while (i > 0) {
      const p = (i - 1) >> 1
      if (!before(f, o, hf[p], ho[p])) break
      hf[i] = hf[p]; ho[i] = ho[p]; ht[i] = ht[p]; i = p
    }
    hf[i] = f; ho[i] = o; ht[i] = t
    return true
  }
  const pop = () => {
    const top = ht[0]
    size--
    if (size > 0) {
      const lf = hf[size]
      const lo = ho[size]
      const lt = ht[size]
      let i = 0
      for (;;) {
        const l = 2 * i + 1
        if (l >= size) break
        const r = l + 1
        const c = r < size && before(hf[r], ho[r], hf[l], ho[l]) ? r : l
        if (!before(hf[c], ho[c], lf, lo)) break
        hf[i] = hf[c]; ho[i] = ho[c]; ht[i] = ht[c]; i = c
      }
      hf[i] = lf; ho[i] = lo; ht[i] = lt
    }
    return top
  }
  const hOf = (x, y) => (Math.abs(x - b.x) + Math.abs(y - b.y)) * least
  g[start] = 0
  from[start] = -1
  seen[start] = run
  push(hOf(a.x, a.y), start)
  let steps = 0
  while (size > 0) {
    const t = pop()
    if (shut[t] === run) continue
    if (t === goal) {
      const way = []
      for (let k = t; k !== -1; k = from[k]) way.push({ x: k % w, y: (k - (k % w)) / w })
      return way.reverse()
    }
    shut[t] = run
    if (++steps > WAY_STEPS) return null
    const tx = t % w
    const ty = (t - tx) / w
    for (let d = 0; d < 4; d++) {
      const nx = tx + (d === 2 ? -1 : d === 3 ? 1 : 0)
      const ny = ty + (d === 0 ? -1 : d === 1 ? 1 : 0)
      if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue
      const n = ny * w + nx
      if (shut[n] === run) continue
      // (Where he was shown to end is entered whatever it is.)
      const step = n === goal && !Number.isFinite(cost[n]) ? 1 : cost[n]
      if (!Number.isFinite(step)) continue
      const tg = g[t] + step
      if (seen[n] !== run || tg < g[n]) {
        seen[n] = run
        g[n] = tg
        from[n] = t
        if (!push(tg + hOf(nx, ny), n)) return null
      }
    }
  }
  return null
}

// The cut from p to q stays on ground no dearer than `most`.
function cutHolds(ground, p, q, most) {
  const len = Math.hypot(q.x - p.x, q.y - p.y)
  const n = Math.max(2, Math.ceil(len * 8))
  for (let i = 0; i <= n; i++) {
    const x = Math.round(p.x + (q.x - p.x) * i / n)
    const y = Math.round(p.y + (q.y - p.y) * i / n)
    const c = ground.cost[y * ground.w + x]
    if (!(c <= most)) return false
  }
  return true
}

function smooth(ground, tiles) {
  const out = [tiles[0]]
  let i = 0
  while (i < tiles.length - 1) {
    let best = i + 1
    // (Either end may be ground no unit can enter, if he was shown there:
    // it is reached by its own step, never cut to.)
    const first = ground.cost[tiles[i].y * ground.w + tiles[i].x]
    let most = Number.isFinite(first) ? first : 0
    for (let j = i + 1; j < tiles.length && j - i <= SMOOTH_SPAN; j++) {
      const c = ground.cost[tiles[j].y * ground.w + tiles[j].x]
      if (Number.isFinite(c) && c > most) most = c
      if (j === i + 1 || cutHolds(ground, tiles[i], tiles[j], most)) best = j
    }
    out.push(tiles[best])
    i = best
  }
  return out
}

/**
 * A way over the map's tiles from `from` to `to` (tile positions), as the
 * points a counter passes, both ends included. The straight line, [from,
 * to], when the view has no costs, either end is off the map, or no way is
 * found within the search's bounds. Never throws.
 */
export function wayOver(map, from, to) {
  const straight = [{ x: from.x, y: from.y }, { x: to.x, y: to.y }]
  try {
    if (from.x === to.x && from.y === to.y) return straight
    const ground = groundOf(map)
    if (!ground) return straight
    const inside = (p) => Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0 && p.x < ground.w && p.y < ground.h
    if (!inside(from) || !inside(to)) return straight
    const key = `${from.x},${from.y}>${to.x},${to.y}`
    let way = ground.ways.get(key)
    if (!way) {
      const tiles = search(ground, from, to)
      way = tiles ? smooth(ground, tiles) : straight
      if (ground.ways.size > 2000) ground.ways.clear()
      ground.ways.set(key, way)
    }
    return way.map(p => ({ x: p.x, y: p.y }))
  } catch {
    return straight
  }
}

// The keyframes that carry a counter drawn at `to` (with its stack offset
// `shift`) back along `way` from `from`, where it was drawn with `oldShift`:
// translations, at a steady speed along the way.
function along(way, to, shift, oldShift) {
  const lengths = [0]
  for (let i = 1; i < way.length; i++) lengths.push(lengths[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y))
  const total = lengths[lengths.length - 1] || 1
  const ds = oldShift - shift
  return way.map((p, i) => {
    const offset = i === way.length - 1 ? 1 : lengths[i] / total
    const s = ds * (1 - offset)
    const dx = (p.x - to.x) * TILE + s
    const dy = (p.y - to.y) * TILE + s
    return { transform: `translate(${+dx.toFixed(2)}px, ${+dy.toFixed(2)}px)`, offset }
  })
}

/**
 * Move the map just drawn (`svg`, drawn from `after`) from the view before
 * (`before`), whose counters were `leaving` (the old map's `.mover`s).
 * Returns { finish(), done }: finish() puts everything where it ends at
 * once; done resolves when it has.
 */
export function moveBetween(svg, before, after, leaving = [], { ms = MOVE_MS, k = 1 } = {}) {
  const anims = []
  const extra = []
  const was = known(before)
  const now = known(after)
  const slid = new Set()
  // Where each counter sat in its stack on the old map (map.js, data-shift).
  const oldShift = new Map(leaving.map(n => [keyOf(n.dataset.side, n.dataset.unit), Number(n.dataset.shift) || 0]))

  for (const g of svg.querySelectorAll('.mover')) {
    const key = keyOf(g.dataset.side, g.dataset.unit)
    const old = was.get(key)
    const seen = g.dataset.seen === '1'
    if (old && old.seen === seen) {
      slid.add(key)
      const to = { x: Number(g.dataset.x), y: Number(g.dataset.y) }
      if (old.position.x !== to.x || old.position.y !== to.y) {
        const way = wayOver(after.map, old.position, to)
        const shift = Number(g.dataset.shift) || 0
        anims.push(g.animate(along(way, to, shift, oldShift.get(key) ?? shift), { duration: ms, easing: 'ease-in-out' }))
      }
    } else {
      anims.push(g.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }))
    }
  }

  // What is gone from the map, or lost from sight: the old counter fades
  // where it was.
  const layer = document.createElementNS(NS, 'g')
  layer.setAttribute('class', 'leaving')
  layer.setAttribute('aria-hidden', 'true')
  for (const n of leaving) {
    if (slid.has(keyOf(n.dataset.side, n.dataset.unit))) continue
    for (const t of n.querySelectorAll('.unit-name')) t.remove()
    layer.appendChild(n)
    anims.push(n.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' }))
  }
  const labels = svg.querySelector('.map-labels')
  svg.insertBefore(layer, labels)
  extra.push(layer)

  // His units that broke, were destroyed or left the field: said where.
  const fell = new Map((after.fallen ?? []).map(f => [f.id, f.fled ? 'left the field' : 'destroyed']))
  const marks = []
  for (const u of after.own ?? []) {
    const old = was.get(keyOf('own', u.id))
    if (old && !old.broken && u.broken && u.position) marks.push({ at: u.position, said: 'broke' })
  }
  for (const [id, said] of fell) {
    const old = was.get(keyOf('own', id))
    if (old && !now.has(keyOf('own', id))) marks.push({ at: old.position, said })
  }
  // A fight: where men were lost that he can count, in both views.
  const pulses = []
  for (const [key, n] of now) {
    const old = was.get(key)
    if (!old || !old.seen || !n.seen) continue
    if (typeof old.strength === 'number' && typeof n.strength === 'number' && n.strength < old.strength) pulses.push(n.position)
  }
  for (const at of pulses) {
    const c = centre(at)
    const ring = document.createElementNS(NS, 'circle')
    ring.setAttribute('cx', c.x)
    ring.setAttribute('cy', c.y)
    ring.setAttribute('r', TILE * 0.9)
    ring.setAttribute('class', 'fight-pulse')
    ring.setAttribute('aria-hidden', 'true')
    ring.style.cssText = 'fill: none; stroke: var(--ink); stroke-width: 2.5; transform-box: fill-box; transform-origin: center; opacity: 0'
    svg.insertBefore(ring, labels)
    extra.push(ring)
    anims.push(ring.animate([{ opacity: 0, transform: 'scale(0.5)' }, { opacity: 0.9, transform: 'scale(0.7)', offset: 0.15 }, { opacity: 0, transform: 'scale(1.7)' }],
      { duration: Math.round(ms * 0.45), delay: Math.round(ms * 0.55), easing: 'ease-out', fill: 'forwards' }))
  }
  for (const m of marks) {
    const c = centre(m.at)
    const t = document.createElementNS(NS, 'text')
    t.setAttribute('x', c.x)
    t.setAttribute('y', (c.y - 16 * k).toFixed(1))
    t.setAttribute('text-anchor', 'middle')
    t.setAttribute('font-size', (12 * k).toFixed(1))
    t.setAttribute('font-weight', '700')
    t.setAttribute('class', 'fate-mark')
    t.style.cssText = 'fill: var(--ink); font-family: var(--font-ui); paint-order: stroke; stroke: var(--paper); stroke-width: 3px; stroke-linejoin: round; opacity: 0'
    t.textContent = m.said
    svg.appendChild(t)
    extra.push(t)
    anims.push(t.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: ms + 1200, delay: Math.round(ms * 0.4), fill: 'forwards' }))
  }

  // The words, the orders' arrows, his range and the camps, at the end.
  for (const g of svg.querySelectorAll('.map-labels, .map-orders, .immediate, .camp')) {
    anims.push(g.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: ms }))
  }

  let over = false
  const clear = () => {
    if (over) return
    over = true
    for (const n of extra) n.remove()
  }
  const done = Promise.all(anims.map(a => a.finished.catch(() => null))).then(clear)
  return {
    finish() {
      for (const a of anims) { try { a.finish() } catch { /* gone with the map */ } }
      clear()
    },
    get running() { return !over },
    done
  }
}
