// src/adapters/hotseat/render.js
//
// Text rendering for the hotseat CLI: the fog-limited map, the roster, the
// intel board, and the turn narrative. Everything is a pure function from
// game state to string — the shell prints, the tests assert on substrings.
//
// The fog rule is absolute here exactly as it is in sideView: a unit the
// side's intel does not carry DOES NOT APPEAR, and a ghost renders at its
// last known position, not its real one. This renderer is the first real
// consumer of the fog contract, which is the point of building it now — the
// Discord embeds will show precisely what this shows.

const { toLabel, fromLabel, samePosition } = require('../../engine/map/labels')
const { gridLabel, SQUARE_TILES } = require('../../engine/map/grid')

// Players see the ruled grid: squares of 100 m ("C7"), quarters of 50 m.
const where = (position) => gridLabel(position, { quarter: true })
const { sideView } = require('../../engine/orchestrator')
const { describeCombatEvent } = require('../../narrator/eventText')
const { visibleEvents, publicEvents, maskNames } = require('../../narrator/turnNarrator')
const { NIGHT, KIT, BROKE_WHY } = require('../../narrator/words')

const TERRAIN_GLYPHS = {
  plains: '.', road: '=', hill: '^', forest: 'F',
  marsh: 'm', river: '~', ford: 'f', bridge: 'B'
}

// ── The map ──────────────────────────────────────────────
//
// A viewport clipped to the action: the bounding box of everything the side
// knows about (own units + intel), padded, clamped to the map's edges. Own
// units draw as uppercase letters, visible enemies as lowercase, ghosts as
// '?'; the legend below decodes them. Rendering the whole map is available
// (`fullMap: true`) but forty rows of scroll between orders helps nobody.
function renderMap(game, side, { fullMap = false, pad = 4, minSpan = 12 } = {}) {
  const view = sideView(game, side)
  const map = game.battle.map
  const markers = new Map() // label -> glyph
  const ownLegend = []
  const enemyLegend = []

  view.own.filter(u => u.strength > 0).forEach((unit, index) => {
    const letter = String.fromCharCode(65 + (index % 26))
    markers.set(toLabel(unit.position), letter)
    ownLegend.push(`${letter}=${unit.id} (${unit.strength}/${unit.maxStrength})`)
  })

  view.intel.forEach((entry, index) => {
    const letter = String.fromCharCode(97 + (index % 26))
    if (entry.status === 'visible') {
      markers.set(toLabel(entry.position), letter)
      enemyLegend.push(`${letter}=${entry.id} (~${entry.strength})`)
    } else {
      const label = toLabel(entry.position)
      if (!markers.has(label)) markers.set(label, '?')
      enemyLegend.push(`?=${entry.id} last seen ${where(entry.position)}, turn ${entry.seenOnTurn}`)
    }
  })

  const box = fullMap
    ? { minRow: 0, maxRow: map.height - 1, minCol: 0, maxCol: map.width - 1 }
    : viewportFor(map, [...markers.keys()], pad, minSpan)

  // Grid letters over the first column of each 100 m square, grid numbers
  // beside its first row; each square is SQUARE_TILES characters wide.
  const lines = []
  const header = Array(box.maxCol - box.minCol + 1).fill(' ')
  for (let col = box.minCol; col <= box.maxCol; col++) {
    if (col % SQUARE_TILES !== 0) continue
    const letters = columnLabel(col)
    for (let i = 0; i < letters.length && col - box.minCol + i < header.length; i++) {
      header[col - box.minCol + i] = letters[i]
    }
  }
  lines.push(('    ' + header.join('')).replace(/\s+$/, ''))

  for (let row = box.minRow; row <= box.maxRow; row++) {
    let line = (row % SQUARE_TILES === 0 ? String(Math.floor(row / SQUARE_TILES) + 1) : '').padStart(3) + ' '
    for (let col = box.minCol; col <= box.maxCol; col++) {
      const position = { x: col, y: row }
      line += markers.get(toLabel(position)) ?? (TERRAIN_GLYPHS[map.terrainAt(position)] ?? '?')
    }
    lines.push(line)
  }

  lines.push('')
  lines.push(`  yours:  ${ownLegend.join('  ') || 'none standing'}`)
  lines.push(`  enemy:  ${enemyLegend.join('  ') || 'nothing sighted'}`)
  lines.push(`  ground: .plains =road ^hill Fforest ~river fford Bbridge  (squares ${columnLabel(box.minCol)}-${columnLabel(box.maxCol)}, 100 m each)`)
  return lines.join('\n')
}

function viewportFor(map, labels, pad, minSpan) {
  if (labels.length === 0) return { minRow: 0, maxRow: minSpan, minCol: 0, maxCol: minSpan }
  let minRow = map.height, maxRow = 0, minCol = map.width, maxCol = 0
  for (const label of labels) {
    const p = fromLabel(label)
    minRow = Math.min(minRow, p.y); maxRow = Math.max(maxRow, p.y)
    minCol = Math.min(minCol, p.x); maxCol = Math.max(maxCol, p.x)
  }
  minRow -= pad; maxRow += pad; minCol -= pad; maxCol += pad
  while (maxRow - minRow < minSpan) { minRow--; maxRow++ }
  while (maxCol - minCol < minSpan) { minCol--; maxCol++ }
  return {
    minRow: Math.max(0, minRow), maxRow: Math.min(map.height - 1, maxRow),
    minCol: Math.max(0, minCol), maxCol: Math.min(map.width - 1, maxCol)
  }
}

// The grid column letter for a tile column.
function columnLabel(col) {
  return gridLabel({ x: col, y: 0 }).replace(/\d+$/, '')
}

// ── The roster ───────────────────────────────────────────
// The commander knows their own men: strength, and — when the unit has
// fought — morale and stamina from the resolver's ledger. Bars, because a
// number is read and a bar is felt.
function renderRoster(game, side) {
  const view = sideView(game, side)
  const lines = [`── ${side.toUpperCase()} — turn ${game.playerTurn}, ${clock(game.minutesElapsed)} ──`]

  // The dead do not muster. Their end was narrated when it happened; keeping
  // a zero-strength line in the roster reads like a unit awaiting orders.
  for (const unit of view.own.filter(u => u.strength > 0)) {
    const state = game.battle.resolver.getState(unit.id)
    let line = `  ${unit.id.padEnd(14)} ${where(unit.position).padEnd(7)} ` +
      `men ${bar(unit.strength, unit.maxStrength)} ${unit.strength}`
    if (state) {
      line += `   morale ${bar(state.morale, 100)}   wind ${bar(state.stamina, 120)}`
      if (state.routed) line += '  ** BROKEN — fleeing **'
    }
    lines.push(line)
  }
  if (view.own.length === 0) lines.push('  no units standing')

  // Objectives are known to both sides: they are the reason for the fight.
  for (const objective of game.objectives ?? []) {
    const hold = game.objectiveHolds[objective.id]
    const held = hold ? `held by ${hold.side} since ${clock(hold.sinceMinute ?? 0).replace(' of battle', '')}` : 'held by nobody'
    lines.push(`  objective: ${objective.name} (${where(objective.tiles[0])}) — ${held}`)
  }
  return lines.join('\n')
}

function bar(value, max, width = 10) {
  const filled = Math.max(0, Math.min(width, Math.round((value / max) * width)))
  return '[' + '#'.repeat(filled) + '-'.repeat(width - filled) + ']'
}

function clock(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h${String(m).padStart(2, '0')}m of battle` : `${m}m of battle`
}

// ── The turn narrative ───────────────────────────────────
// The typed event log, worded. This is the plain-prose stand-in for the AI
// narrator: same input (the event log and nothing else), no voice. When the
// narrator lands it replaces these sentences, not this plumbing.
// viewer: the side reading, in solo play, so the report keeps that side's
// fog of war. Without one (two commanders at one screen), each side's
// private doings (hiding, held ambushes, searches) are left out for both.
function renderTurnReport(game, turnEntry, viewer = null) {
  const lines = [`── the field reports (turn ${turnEntry.playerTurn}, ${turnEntry.interrupt}) ──`]
  let filter = publicEvents
  if (viewer) {
    const ownIds = new Set([...game.battle.world.units, ...game.battle.fledUnits]
      .filter(u => u.side === viewer).map(u => u.id))
    const seenEnemyIds = new Set(sideView(game, viewer).intel.filter(e => e.status === 'visible').map(e => e.id))
    const known = (id) => ownIds.has(id) || seenEnemyIds.has(id)
    filter = (events) => visibleEvents(events, { ownIds, seenEnemyIds, side: viewer }).map(e => maskNames(e, known))
  }

  for (const tick of turnEntry.ticks) {
    const events = filter(game.battle.log.forTurn(tick.battleTurn))
    for (const event of events) {
      const line = wordEvent(event)
      if (line) lines.push('  ' + line)
    }
  }
  if (lines.length === 1) lines.push('  nothing to report')

  if (game.outcome.decided) {
    lines.push('')
    lines.push(game.outcome.reason === 'night fell'
      ? `── ${NIGHT.ended.toUpperCase()} ──`
      : game.outcome.winner === 'draw'
      ? `── THE FIELD IS A RUIN: ${game.outcome.reason} ──`
      : `── VICTORY: ${game.outcome.winner.toUpperCase()} — ${game.outcome.reason} ──`)
  }
  return lines.join('\n')
}

function wordEvent(event) {
  switch (event.type) {
    case 'move':
      if (event.blockedBy && samePosition(event.from, event.to)) {
        return `${event.unitId} cannot advance — ${event.blockedBy} bars the way`
      }
      if (event.blockedBy) return `${event.unitId} advances ${where(event.from)}→${where(event.to)}, stopped by ${event.blockedBy}`
      return samePosition(event.from, event.to) ? null : `${event.unitId} moves ${where(event.from)}→${where(event.to)}`
    case 'arrived':
      return `${event.unitId} reaches ${where(event.at)}` + (event.then === 'hold' ? ' and digs in' : '')
    case 'halted':
      return `${event.unitId} can get no further` +
        (event.blockedBy ? ` — ${event.blockedBy} is in the way` : ' — there is no way through') +
        (event.then === 'hold' ? '; it holds where it stands' : '; it rejoins the line')
    case 'contact': return `CONTACT: ${event.aId} meets ${event.bId}`
    case 'surprise': return `SURPRISE: ${event.by} falls on ${event.unitId} while it marches`
    case 'exchange': return describeCombatEvent(event)
    case 'standoff': return describeCombatEvent(event)
    case 'push':
      return `${event.by} drives ${event.unitId} back to ${where(event.to)}` +
        (event.lostHighGround ? ' — off the high ground!' : '')
    case 'crush': return `${event.unitId} has nowhere to give — crushed against ${event.reason}`
    case 'rout': return `${event.unitId} BREAKS${BROKE_WHY.own(event.why)} and runs from ${event.by}`
    case 'pursuit':
      return `${event.by} cuts down ${event.killed} of the fleeing ${event.unitId}` +
        (event.trapped ? ' — they are cornered' : event.passing ? ' as they run past' : '')
    case 'fled': return `${event.unitId} escapes the field with ${event.strength} men`
    case 'volley': return `${event.by} shoots at ${event.unitId}: ${event.killed} fall`
    case 'thrown': return `${event.by} throw their ${KIT.weapon[event.weapon] ?? event.weapon} at ${event.unitId}: ${event.killed} fall`
    case 'reacted': return `${event.unitId}: the moment it was warned of has come (${event.when}); it turns to its other order (${event.action})`
    case 'lostThread': return `${event.headless ? 'With no officer,' : `${event.officer ?? 'The officer'} of`} ${event.unitId} ${event.headless ? 'have' : 'has'} LOST THE THREAD (${event.lost}) and will ${event.did}`
    case 'quarryGone': return `${event.unitId}: ${event.on} is beaten or gone; it advances on the enemy instead`
    case 'followLost': return `${event.unitId}: can keep by ${event.on} no longer (${event.why}); it holds where it is`
    case 'initiative': return `${event.officer ?? 'The officer'} of ${event.unitId}, cut off, ACTED ON HIS OWN (${event.why}) and will ${event.did}${event.ground ? ` (${event.ground})` : ''}`
    case 'ownCommand': return `${event.headless ? 'With no officer,' : `${event.officer ?? 'The officer'} of`} ${event.unitId}, his Commander held, will ${event.did === 'rescue' ? `go for ${event.on} to free him` : event.did}`
    case 'officerYielded': return `${event.officer} of ${event.unitId} YIELDS THE FIELD: the Commander is held and half the army is gone`
    case 'deserted': return `${event.men} men of ${event.unitId} DESERT; ${event.strength} left`
    case 'commanderRode': return `The Commander rides over from ${event.from} to ${event.unitId}`
    case 'riderSent': return `A rider sets out for ${event.unitId}: ${event.minutes} minutes`
    case 'riderBlocked': return `No rider can get through to ${event.unitId}`
    case 'cutOff': return `${event.unitId} is CUT OFF: no rider can get through`
    case 'inTouch': return `Riders get through to ${event.unitId} again`
    case 'riderTaken': return `${event.unitId} CATCHES AN ENEMY RIDER at ${where(event.at)}: his order for ${event.to} was ${event.order.action}${event.order.target ? ` ${where(event.order.target)}` : event.order.enemy ? ` ${event.order.enemy}` : ''}`
    case 'grasp': return null
    case 'heldBack': return `${event.unitId}: rallied with no heart left, will not go at the enemy; holds`
    case 'rallied': return `${event.unitId} RALLIES at ${where(event.at)} with ${event.strength} men`
    case 'heartened': return `${event.unitId} takes heart as ${event.by} breaks`
    case 'destroyed': return `${event.unitId} is wiped out`
    case 'crowding':
      return event.tier === 'organized'
        ? `${event.unitId} has room to fight again at ${where(event.at)}`
        : `${event.unitId} is ${event.tier} at ${where(event.at)} — ${event.men} men packed on one spot`
    case 'objective':
      if (event.close) return `${event.side.toUpperCase()} is ${event.close} minutes from taking the field by holding ${event.name}`
      return event.side
        ? `${event.side.toUpperCase()} takes ${event.name}`
        : `${event.name} is no longer held${event.was ? ` by ${event.was}` : ''}`
    case 'gaveGround': return `${event.unitId} falls back before ${event.from.join(', ')}, keeping out of reach`
    case 'disengage':
      return `${event.unitId} breaks off from ${event.from.join(', ')}` +
        (event.orderly ? ' in good order' : '') +
        (event.killed ? `, losing ${event.killed} men as it goes` : ', cleanly')
    case 'ambush': return `AMBUSH! ${event.unitId} falls on ${event.on} at ${where(event.at)}`
    case 'ambushHeld':
      return event.reason === 'on guard'
        ? `${event.unitId} lets ${event.on} pass: it comes on guard, not worth the strike`
        : `${event.unitId} lets ${event.on} pass, as ordered`
    case 'hidden': return `${event.unitId} goes to ground at ${where(event.at)} (${event.cover})`
    case 'hideFailed':
      return event.reason === 'watched'
        ? `${event.unitId} cannot hide — ${event.by} is watching`
        : `${event.unitId} finds no cover to hide in at ${where(event.at)}`
    case 'checked':
      return `${event.unitId} searches the ground at ${where(event.at)}` +
        (event.found.length ? ` — and finds ${event.found.join(', ')}!` : ' — nothing')
    case 'revealed':
      return {
        moved: `${event.unitId} breaks cover`,
        fought: `${event.unitId} is out of hiding, fighting`,
        found: `${event.unitId} is discovered by ${event.by}`,
        'stumbled on': `${event.by} stumbles onto ${event.unitId}, hidden there`,
        noticed: `${event.by} notices ${event.unitId} hidden close by`
      }[event.reason] ?? `${event.unitId} is seen`
    // A camp battle's (engine/battle/camp.js), as a side's own camp.
    case 'campPitched': return `${event.unitId} pitches ${event.side}'s camp at ${where(event.at)}`
    case 'campStruck': return `${event.unitId} strikes ${event.side}'s camp and carries it`
    case 'campDropped': return `${event.side}'s camp is dropped at ${where(event.at)}${event.unitId ? ` as ${event.unitId} breaks` : ''}`
    case 'campFound': return `${event.unitId} finds ${event.of}'s camp at ${where(event.at)}`
    case 'campAssailed': return `${event.by} is in ${event.side}'s camp, fighting its guard (${event.hits} of ${event.of})`
    case 'campBurned': return `${event.by} burns ${event.side}'s camp${event.undefended ? ', which lay undefended' : ''}: no rest for ${event.side} tonight`
    case 'campTiring': return `${event.side}'s army tires while its camp is carried`
    case 'campRest': return event.rested ? `${event.side} rests in camp through the night` : `${event.side} has no camp to rest in tonight`
    case 'nightPassed': return `── DAWN: DAY ${event.day} ──`
    case 'campHoldsOut': return `${event.side}'s army is broken and shelters in its camp: take the camp and the field is won`
    case 'victory': return null // rendered as the banner instead
    case 'nightfall': return null // rendered as the banner instead
    default: return null
  }
}

// The hotseat curtain between two players at one keyboard.
function renderHandoff(side) {
  return [
    '\n'.repeat(30),
    '═'.repeat(46),
    `   Pass the seat. ${side.toUpperCase()} commander only —`,
    '   press Enter when ready.',
    '═'.repeat(46)
  ].join('\n')
}

module.exports = { renderMap, renderRoster, renderTurnReport, renderHandoff, wordEvent }
