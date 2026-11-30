// src/interpreter/orders.js
//
// From what a commander typed to engine orders.
//
//   interpretLines(lines, context)            fixed grammar only, synchronous
//   interpretText(text, context, { ai })      grammar first, the AI for what
//                                             the grammar cannot read
//
// Both return { orders, questions, choices, surrender, understood, source }.
// When there are questions, nothing should be submitted: the player answers
// and tries again.
//
// Grammar first, because it is free, instant and always gives the same
// answer: a plain order ("archers to D7-NE", "everyone advance") never costs
// an AI call. A line goes to the AI only when the grammar cannot read it, or
// when it says more than one simple thing. If the AI is missing or fails,
// the grammar's own answer stands (usually a question).
//
// Context is one side's own view: { map, units, enemies }.

const { parseLine, tidy, EVERYONE_SOURCE } = require('./grammar')
const { resolveIntents, resolveUnitsWide } = require('./resolve')
const { detectFeatures } = require('../engine/map/features')
const { readWithAi } = require('./aiReader')

// ── Never a hang, never a crash ────────────────────────
//
// Whatever is typed, the reader answers: orders, a question, or a plain
// "I could not follow that" (`tangled`; words.js, ORDERS_READ.tangled).
// The grammar is bounded (grammar.js, MAX_DEPTH and MAX_LINE); this is the
// net under it, so a slip in a rule costs the player one line, not the turn.
const TANGLED = (line) => ({ kind: 'ask', unread: String(line ?? '').replace(/\s+/g, ' ').trim().slice(0, 120), tangled: true })
function readLine(line, options) {
  try { return parseLine(line, options) } catch { return TANGLED(line) }
}
const EMPTY_READ = { orders: [], questions: [], notes: [], choices: [], surrender: false, understood: [], counsel: [] }
function cannotFollow(text, context) {
  const asked = resolveIntents([TANGLED(text)], context)
  return { ...EMPTY_READ, questions: asked.questions, source: 'grammar' }
}

// A line that begins "if ..." or "then ..." goes on from the line before
// it: "spears to the ford; if their horse is there, hold" is one order,
// however it was broken up.
function joinContinued(lines) {
  const out = []
  for (const line of lines) {
    if (out.length > 0 && /^(?:but\s+|and\s+)?(?:if|then|after that|afterwards)\b/i.test(line.trim())) out[out.length - 1] += `, ${line.trim()}`
    else out.push(line)
  }
  return out
}

function grammarIntents(lines, context = null) {
  const intents = []
  // (No AI here: an unclear piece is cut away from the clear ones.)
  const options = context ? { ...readOptions(context), apart: true } : {}
  const pieces = context ? joinContinued(lines).flatMap(line => splitLine(line, context, options)) : joinContinued(lines)
  for (const line of pieces) {
    const parsed = readLine(line, options)
    if (parsed.kind === 'done') break
    if (parsed.kind !== 'empty') intents.push(parsed)
  }
  return intents
}

function interpretLines(lines, context) {
  try {
    return { ...resolveIntents(grammarIntents(lines, context), context), source: 'grammar' }
  } catch {
    return cannotFollow([].concat(lines).join(' '), context)
  }
}

// ── Several orders on one line (docs/REVIEW-2026-11.md, D4) ─────
//
// "legionaries advance, everyone else hold", "legionaries to C5, hastati to
// D6", "legionaries hold velites advance": a line is cut into orders where a
// piece that begins with one of his units (or "everyone else", "the rest")
// reads as an order of its own, and only when every piece does. A line the
// grammar reads whole as one order, its units known, is left whole; a chain
// or a condition is never cut.

// The words of his units' and the field's names: kept from being "put right"
// as typos of the grammar's own words.
function readOptions(context) {
  const units = context.allOwn ?? context.units ?? []
  const names = units.flatMap(u => [u.id.replace(/^(?:red|blue)_/, '').replace(/_/g, ' '), ...(u.aliases ?? [])])
  const places = context.map ? detectFeatures(context.map).filter(f => f.name).map(f => f.name) : []
  return { names: [...names, ...places, ...(context.ground ?? []).map(g => g.name)] }
}

// Everyone, in any of its words (grammar.js, EVERYONE), or the rest.
const WHO_START = new RegExp(`^(?:${EVERYONE_SOURCE}|all\\s+(?:others|the\\s+rest)|(?:the\\s+)?(?:rest|others))\\b`, 'i')

// Does this piece begin with one of his units, or the rest of them?
function startsWithUnit(piece, units) {
  if (WHO_START.test(piece)) return true
  // "hide the archers in the woods", "keep the horse back": the verb first.
  const moved = piece.match(/^(?:hide|keep|send|have|tell|get|bring|pull|order)\s+(.+)$/i)
  if (moved && moved[1] !== piece && startsWithUnit(moved[1].replace(/^(?:the|our|my)\s+/i, ''), units)) return true
  const words = piece.split(/\s+/)
  for (let k = Math.min(4, words.length - 1); k >= 1; k--) {
    const head = words.slice(0, k).join(' ')
    // (No name runs over a full stop: "dig in. Archers" begins "dig".)
    if (/[.;]\s/.test(head)) continue
    if (resolveUnitsWide(head, units).units.length > 0) return true
  }
  return false
}

// Is this piece one whole order, its units known?
function wholeOrder(piece, context, options) {
  const parsed = readLine(piece, options)
  // "ride with the velites": the Commander's own order, whole.
  if (parsed.kind === 'ride') return true
  if (parsed.kind !== 'order') return false
  if (parsed.deep) return true
  if (!grammarReadsWhole(piece, parsed)) return false
  const ref = parsed.unitRef
  if (WHO_START.test(ref) && ref !== 'everyone') return true
  if (ref !== 'everyone' && resolveUnitsWide(ref, context.units ?? []).units.length === 0) return false
  // ... and placed on the field, or a fair "which do you mean?".
  const read = resolveIntents([parsed], context)
  return read.questions.length === 0 || read.choices.length > 0
}

// A line is cut only while it is short enough to read (grammar.js,
// MAX_LINE), and each piece is weighed once (`seen`), so a long line of
// many names is read in bounded time.
const MAX_SPLIT = 600

function splitLine(line, context, options, seen = new Map()) {
  const text = String(line).trim()
  const whole = (piece) => {
    if (!seen.has(piece)) seen.set(piece, wholeOrder(piece, context, options))
    return seen.get(piece)
  }
  if (!text || text.length > MAX_SPLIT) return [text]
  // (Each rest of the line is cut once, too: `seen.cuts`.)
  seen.cuts ??= new Map()
  if (seen.cuts.has(text)) return seen.cuts.get(text)
  let out
  try {
    out = cutLine(text, context, options, seen, whole)
  } catch {
    out = [text]
  }
  seen.cuts.set(text, out)
  return out
}

function cutLine(text, context, options, seen, whole) {
  if (whole(text)) return [text]
  const units = context.units ?? []
  seen.unclear ??= new Map()
  const unclear = (piece) => {
    if (!seen.unclear.has(piece)) seen.unclear.set(piece, unclearPiece(piece, units, options))
    return seen.unclear.get(piece)
  }
  // Cut at a comma, "and", a full stop, or between two words, wherever the
  // rest begins with a unit; the first cut that leaves every piece an order.
  const cuts = []
  const re = /\s*(?:[,.]\s*(?:and\s+)?|\s+(?:and|while|whilst)\s+(?:then\s+)?|\s+)/g
  let m
  while ((m = re.exec(text))) {
    if (m[0].length === 0) { re.lastIndex++; continue }
    cuts.push({ at: m.index, after: m.index + m[0].length, hard: /[,.]|\b(?:and|while|whilst)\b/.test(m[0]) })
  }
  for (const pass of [true, false]) {
    for (const cut of cuts.filter(c => c.hard === pass)) {
      const left = text.slice(0, cut.at).trim()
      const right = text.slice(cut.after).trim()
      if (!left || !right || !startsWithUnit(right, units)) continue
      // At a comma or "and", a piece that says who and not what ("all
      // units enemy, skirmishers hold") is cut off and asked about alone:
      // one unclear piece does not throw away the clear ones.
      // (Only with no AI to read it: with one, the whole line goes to the AI,
      // which reads what the grammar cannot.)
      const fits = (piece) => whole(piece) || (pass && options.apart === true && unclear(piece))
      if (!fits(left)) continue
      const rest = splitLine(right, context, options, seen)
      if (rest.every(fits) && [left, ...rest].some(whole)) return [left, ...rest]
    }
  }
  return [text]
}

// A piece that begins with who and is not read, two words or more: cut off
// from the clear pieces beside it, to be asked about (or read by the AI).
function unclearPiece(piece, units, options) {
  if (piece.split(/\s+/).length < 2 || !startsWithUnit(piece, units)) return false
  const parsed = readLine(piece, options)
  return parsed.kind === 'ask' && !parsed.tangled
}

// Phrases the grammar handles that contain "and" or a comma.
const SAFE_PHRASES = /\s*(?:,|\band\b|\bthen\b)\s*(?:then\s+)?(?:hold(?: it| there| the position)?|dig in|stand|set up (?:a )?defensive positions?|defend it|make a stand|let\s+\S+(?:\s+\S+){0,3}\s+(?:pass|go by|go past|through|by)(?:\s+first)?|hit\b.*|strike\b.*|attack\b.*|fall on\b.*|ambush\b.*|jump\b.*|charge\b.*)/ig
// Words that mean a line says more than one simple order, or asks for
// something conditional.
const COMPOUND = /[,;:]|\b(?:and|then|while|but|unless|if|after|before|when|until|once|have|should|please|tell|send|order|make|let's|want|need)\b/i

// Is this line one the grammar can be trusted to have read whole? Its parse
// must be an order, and outside the unit names it must say only one thing.
function grammarReadsWhole(line, parsed) {
  if (parsed.kind === 'surrender' || parsed.kind === 'ride') return true
  if (parsed.kind !== 'order') return false
  // A chain or a condition the grammar took apart piece by piece.
  if (parsed.deep) return true
  // (Read as the grammar read it: filler words gone, typos put right.)
  let rest = tidy(String(line)).toLowerCase()
  const who = String(parsed.unitRef ?? '').toLowerCase()
  // Unit names are short and hold no place words: "spears to the bridge and
  // archers" is half an order swallowed into a name.
  // Nor words that join orders or name the enemy: "while the archers",
  // "their cavalry while the spears" are pieces cut in the wrong place.
  if (who.split(/\s+/).length > 6 || /\b(?:to|in|at|on|into|from|by|toward|towards|near|while|whilst|if|then|unless|when|but|their|enemy|enemy's)\b/.test(who)) return false
  if (who && who !== 'everyone' && rest.includes(who)) rest = rest.replace(who, ' ')
  rest = rest.replace(SAFE_PHRASES, ' ').replace(/\b(?:seek|search|find) and (?:destroy|attack|kill)\b/g, ' ')
  return !COMPOUND.test(rest)
}

async function interpretText(text, context, { ai } = {}) {
  try {
    return await readText(text, context, ai)
  } catch {
    return cannotFollow(text, context)
  }
}

async function readText(text, context, ai) {
  // With no AI, an unclear piece of a line is cut away from the clear ones
  // ("all units enemy, skirmishers hold"), so that the clear ones stand.
  const options = { ...readOptions(context), apart: !ai }
  const lines = joinContinued(String(text).split(/\n|;/).map(l => l.trim()).filter(Boolean))
    .flatMap(line => splitLine(line, context, options))
  // The units his orders name, for "everyone else" in any of them.
  const named = namedLines(lines, context, options)
  const withNamed = { ...context, named }

  // Each line: read whole by the grammar and placed on the field without a
  // "who?" or "where?" question, or handed to the AI.
  const kept = []
  const hard = []
  for (const line of lines) {
    const parsed = readLine(line, options)
    if (parsed.kind === 'done') break
    if (parsed.kind === 'empty') continue
    if (grammarReadsWhole(line, parsed)) {
      const resolved = resolveIntents([parsed], withNamed)
      // A question with choices ("which ridge?") is the grammar doing its
      // job. A question without is the grammar not understanding.
      // ("I ride with the horse" is the grammar's whole: a refusal is its answer.)
      if (parsed.kind === 'ride' || resolved.questions.length === 0 || resolved.choices.length > 0) { kept.push(parsed); continue }
    }
    hard.push({ line, parsed })
  }

  const fromGrammar = resolveIntents(kept, withNamed)
  if (hard.length === 0) return { ...fromGrammar, source: 'grammar' }

  const fromAi = await readWithAi(ai, hard.map(h => h.line).join('\n'), context)
  // The AI missing or failing: read by the grammar alone, as with no AI.
  if (!fromAi && ai) return readText(text, context, null)
  const rest = fromAi
    ? resolveIntents(fromAi.intents, withNamed)
    : resolveIntents(hard.map(h => h.parsed), withNamed)

  return {
    orders: [...fromGrammar.orders, ...rest.orders],
    questions: [...fromGrammar.questions, ...rest.questions],
    notes: [...fromGrammar.notes, ...rest.notes],
    choices: [...fromGrammar.choices, ...rest.choices],
    surrender: fromGrammar.surrender || rest.surrender,
    understood: [...fromGrammar.understood, ...rest.understood],
    counsel: [...(fromGrammar.counsel ?? []), ...(rest.counsel ?? [])],
    source: fromAi ? (kept.length ? 'grammar+ai' : 'ai') : 'grammar'
  }
}

// The units named in a set of lines, read by the grammar: "everyone else"
// is every unit but these.
function namedLines(lines, context, options) {
  const units = context.units ?? []
  const ids = new Set()
  const OTHERS_REF = /^(?:every(?:one|body)|all|all units|the army|army)$|\belse$|^(?:the\s+)?(?:rest|others)\b|\b(?:except|but)\b/i
  for (const line of lines) {
    const parsed = readLine(line, options)
    if (parsed.kind !== 'order' || OTHERS_REF.test(parsed.unitRef ?? '')) continue
    for (const u of resolveUnitsWide(parsed.unitRef, units).units) ids.add(u.id)
  }
  return [...ids]
}

module.exports = { interpretLines, interpretText, grammarIntents, grammarReadsWhole, splitLine }
