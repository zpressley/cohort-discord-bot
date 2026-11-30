## 6. Rulings (copy to docs/DECISIONS.md)

Ruled by Zach Pressley, October 14, 2026, unless marked as proposed. Proposed items are recommendations Zach has not yet confirmed. Treat them as open.

**Q1. Movement rate vs. round length.** With 25m tiles, the 40×40 map is only 1 km square, and formed infantry covers about half of it in one 10-minute order. Ruling: keep 25m tiles and make the map much bigger. The game is no longer bound by Discord's limits. Exact size is set in Stage 1. *Proposed:* map size is a per-scenario setting starting around 200×200 (5 km), and the engine uses numeric x,y coordinates internally while players mostly refer to landmarks.

**Q2. Old code archival.** Tag `legacy-final`, then move retired code into `archive/` on `main` with a README. Nothing is deleted.

**Q3. Officer death rate.** *Proposed:* tie risk to exposure instead of a flat rate (low while holding, higher in melee, highest when the unit routs or is overrun), with wounded or captured coming before death in most cases. Playtest targets of roughly 1 in 20 to 30 battles on a winning side and 1 in 5 on a side that routs.

**Q4. Weapon effectiveness.** The engine supports both multipliers and flat bonuses, because having both gives more ways to weight the game. Values come from playtesting. What must be fixed in the spec is how and when each applies. *Proposed:* flat bonuses add to the base value first, then multipliers apply to that total, always in that order.

**Q5. Attacker and defender.** Removed permanently. Two units fighting are both attacking; neither role means anything. Units are Side 1 and Side 2. Advantage comes from position and circumstance: a unit coming down a hill gains, a unit in a worse position is penalized, an ambushed unit is penalized, and chaos and preparedness apply as already designed. Charge momentum belongs to the unit that moved into contact. A guard test keeps role language out of the engine.

**Q6. Unit size and tile capacity.** Armies run from a few hundred to about 1,000 per side. Combat math must be scale-invariant: casualties work as proportions, so 300 against 300 plays the same as 25 against 25, while casualty rates stay realistic and every clash feels like it matters. Units stay small enough that each one's commander has a visible effect; very large units would need several commanders and blur that.

**Q7. Tribal Warriors.** A faction-specific unit (for example, Germanic tribes). Same cost and same fighting ability as Militia, plus a morale bonus so they fight longer and rout less. Effectively fiercely loyal militia.

**Q8. The `training` field.** Removed from the army builder for now. Training tier comes from the quality ladder. Buying training may come back later as a purchase.

**Damage system.** The formula in `combat_design_parameters.md` is inverted against its worked examples. The tested damage rebuild on the recovered branch is the starting point. Where code, tests and worked examples agree, fix the doc to match. Where they disagree, log it for Zach.

**Not yet ruled.** Whether commander quality and unit quality are separate stats (proposed: separate, with the quality ladder governing how a unit fights and the commander governing how deep an order it can execute), and the player-facing coordinate format.

## Rulings, October 21, 2026

Ruled by Zach Pressley in conversation, October 21, 2026. Where a ruling
needs interpreting, the reading is marked as such and stays open until
confirmed.

**Player surface.** A web app, for now. The legacy Discord bot stays as it
is until the web app can run a full battle, then retires to `archive/`.

**Commander quality vs. unit quality.** Separate. Every commander has the
same quality (no commander is better at executing orders than another).
Commanders differ in personality. Unit quality still comes from the quality
ladder.

**Q3. Officer death rate.** It should hurt about 1 battle in 10 on a winning
side and about 1 in 5 on a losing side: a chance each battle, not something
that always happens. Risk also rises with the officer's unit's losses: the
fewer men left in a unit, the more likely its officer was killed in action.
Exact numbers are tuned by simulation to hit those rates.

**Officers captured or wounded.** Both, as well as killed. Capture is a fate
in its own right. A wound is a near miss, or the result of the player's
poor choices, such as leaving a unit exposed.

**AI provider.** Groq. When it fails, the game falls back to the
deterministic order grammar and plain event text.

**Q4. How bonuses combine.** The order (flat bonuses before multipliers or
not) does not matter much. What matters is that results scale well and the
game is fun. The current implementation stands; tune for outcomes.

**Player-facing coordinates.** A coarse grid that is easy to say and read:
letters for columns, numbers for rows. Every square is 100 m on every map
(4×4 tiles of 25 m), split into 4 quarters of 50 m (2×2 tiles). Bigger maps
simply have more squares: a 2 km map is 20×20 squares, Crownhill (1 km) is
10×10. Map features and landmarks do most of the work. The engine keeps its
numeric x,y underneath. (Confirmed October 21.)

**Landmarks and navigation.** Named landmarks started as a way to give the
AI something to describe, and turned into the main way to navigate. That
was not the intent. Players should mostly give orders in general terms
about the ground: "approach the ridge to the east", "stop at the clearing
and set up a defensive position". Named landmarks stay for flavour and
summaries.

## Rulings and direction, October 21, 2026 (after Stage 2)

From Zach's review of the Stage 2 movement changes. Items marked
*direction* set the intent for the next stage; details are open.

**Stacking.** *Direction:* units may share a tile instead of blocking each
other, with penalties once a tile holds more than a threshold, growing
worse the more it holds. This is how an earlier build handled unit
collision, and it replaces one-unit-per-tile occupancy (and the Stage 2
detour rule, which works around it). Starting point: the density table
from the earlier build (`archive/docs/Context/Old Context/cohort_task_list.md`,
STACK-002), with thresholds quartered for 25 m tiles as
`docs/design/architecture-roadmap.md` §6 already planned:

| Tier | Old (50 m tile) | 25 m tile | Penalty |
|---|---|---|---|
| organized | 0-400 men | 0-100 | none |
| crowded | 401-600 | 101-150 | -25% move, -1 combat |
| compressed | 601-800 | 151-200 | -50% move, -2 combat |
| crushing | 801-1000 | 201-250 | -75% move, -3 combat |
| critical | 1001-1200 | 251-300 | -90% move, -4 combat, -2 morale |

Hard cap 300 men per tile. Numbers to be tuned in play.

**Contact and defensive movement.** *Direction:* a unit that comes next to
an enemy is not forced to fight. Units can decide not to engage and move
defensively. Stage 2 made contact stop movement, to end a bug where two
units circled each other for ever; that rule should become a choice the
unit's order or posture makes, not an automatic stop.

**Mutual hold.** For testing, a battle has a time limit. When it runs out,
the army with more casualties loses (implemented as the larger share of
its starting men; men who fled are not casualties; equal is a draw). The
hotseat CLI defaults to 4 hours of battle time.

**Veterancy needs fighting.** A unit earns a battle toward veterancy only
if it saw combat, so the incentive is to fight. Open: how to push that
without bad incentives (for example, throwing units into pointless fights
to farm battles, or a time-out rule that rewards turtling).

**Deployment, hidden foes and posture.** *Direction:* how an army is
deployed matters. A column on the march that runs into a hidden enemy does
not know it is happening. A hidden force in woods may let a few units pass
and then strike the rear. Units on guard, in a defensive posture, may make
an attack not worth it at that moment, and then no attack takes place.
This ties to the contact rule above: whether a fight starts depends on
posture and on who has seen whom, not only on being adjacent.
Ruling: ambushes are ordered by the player (for example, "hold in the
woods and hit anything that passes"); units do not spring them on their
own judgement.
Ruling on hiding: woods and reverse slopes reduce how far a unit can be
seen. On top of that, a unit can spend a turn hiding; once hidden, it is
not seen even by an enemy one tile away unless that enemy checks (searches
the ground).

Hiding and seeing, details (Oct 22):

- **Checking takes a turn**, because time passes. A march does not have to
  stop for it (a scout can be sent into the woods while the column moves),
  but a careful inspection is rewarded when an ambush is expected.
- **Woods cut sight both ways.** Inside a forest a unit sees and is seen at
  1 tile instead of normal line of sight. From the edge of a wood a unit
  can see out, but others cannot see in. So a hidden force in the trees may
  itself miss an enemy creeping up through the woods behind it: if a scout
  sees the enemy go into a wood and stay, the commander can send a flanking
  force through the trees, and it may go unseen.
- **Moving or attacking reveals** a hidden unit.
- **A unit can try to hide almost anywhere** the commander tries to hide
  it. How well it works depends on the ground and the unit, and hiding can
  carry costs (for example, archers hidden in a marsh may shoot worse).
  Ruling (Oct 28): **the engine decides** how well a place hides a unit
  and what it costs, from a fixed table of ground and unit types. **The AI
  fits the player's words to the best matching entry**, like a child's
  shape-sorter: a square block fits the square or the rectangle hole, never
  the triangle. "Hide behind the burning farmhouse" goes to the closest
  kind of cover the engine knows; the AI never invents a new number, and
  without the AI the grammar fallback picks the plain match.

**Objective control.** *Direction, for testing:* holding objectives as a
way to win or score, giving units a reason to move and fight. How it fits
the story is still open.

## Rulings, October 29, 2026 (Stage 3 review)

From Zach's review of PR #9.

1. **A fight holds on.** Disengaging takes effort: a unit breaking contact
   loses a tile of movement, and the enemy gets a parting blow. How hard is
   chance (a chaos roll), so even an orderly withdrawal can go wrong. Drilled
   troops do it far better; the Macedonians under Alexander were so well
   drilled that their manoeuvres alone could intimidate a foe. A careful
   withdrawal halves the harm. Broken units are pursued, as before. (Built:
   `DISENGAGE` in `combat/tables.js`.) *Later:* drill as intimidation.
2. **The player springs the trap, and lingering gives it away.** An ambush
   does not strike an enemy that stops beside it; the player springs it
   ("spears spring the trap", or any order to attack). A hidden unit with an
   enemy right beside it is ever likelier to be noticed: 25% the first turn,
   50% the next, and so on. (Built: `EXPOSURE` in `combat/tables.js`.)
3. **Crowding punishes fighting, not moving.** The density table's movement
   losses drop to 0/10/25/50%; its combat penalties stand.

## Rulings, October 29, 2026 (the web app)

From Zach's answers to the Stage 4 plan.

1. **No "Command Tent Interface Design" doc exists.** The Stage 4 plan and
   its wireframes are the design.
2. **Pace: hours and days.** Battles are played by link over hours or days,
   low stress, with plenty of time to go back and forth. Nothing depends on
   both players being online; no timers.
3. **Look: an old parchment battle map,** in the manner of the HistoryMarche
   channel: units as squares with clear markings, a flat detailed map at the
   centre, a minimal interface, readouts on off-white backgrounds.
   *Direction:* each faction later gets its own interface theme, as Age of
   Empires II dressed its interface in the look of the civilisation being
   played. Everything is designed for themes now; the themes wait for
   assets.
4. **Solo first:** Zach tests alone against the standing orders first, then
   with friends.

## Rulings, November 21, 2026 (after the review)

From Zach's answers to `docs/REVIEW-2026-11.md`.

1. **A human side's units hold by default.** A unit given no order stands.
   It attacks of its own accord only when commanded to: an order to attack
   on sight, to seek and destroy, or a related attack order, which lasts
   until countermanded. (The computer's side keeps its standing advance.)
2. **Battles should last longer.** Ten to fifteen player turns is fine for
   testing; the real game can run longer. Pace is tuned up, not down.
3. **Ranged fire: yes, now.** Archers and other missile troops shoot.
4. **Remove the `grog` package** and **move the Discord bot to `archive/`**
   (the web app can run a full battle, as ruled October 14).
5. **Battle length.** Two to three hours of battle time (about 12 to 20
   player turns) is a fine target, especially for testing. (Same day,
   second round of answers.)
6. **Rallying and morale.** This replaces locked decision 5's "morale only
   goes down". In Zach's words: "Broken unit can rally at a safe distance
   and if not pursued. Morale only recovers with nearby success or a
   commander's presence."
   - A broken unit rallies (stops running and forms up) once it is a safe
     distance from the enemy and no one is chasing it.
   - Morale itself comes back only from success nearby (friends breaking an
     enemy close by) or from a commander's presence. It does not come back
     with time or rest.
   - Reading (Claude's, not ruled): commanders are not on the field yet, so
     the commander's presence waits for them; until then nearby success is
     the only way morale rises. A rallied unit comes back shaken, not fresh.
7. **Damage stays as it was.** (Third round of answers, after a first build
   that slowed all fighting to 40%.) "The design direction was for the
   ability to go longer, not for the whole experience to change. Remember
   human players might not dive in to combat right away."
8. **A unit may rally more than once.** "The combat fatigue threshold is
   the right limiter, but have it impact the overall morale formula so
   that it's not always 30% and some veteran units rally because they are
   more experienced."

9. **No limit on arrows, for now.** "From a balance standpoint limiting
   arrows would need more damage up front or factions with ranged based
   unique units have a major disadvantage ... the stopping to fire is
   enough to keep them from being too hard to counter."
10. **Horse archers need reduced numbers to be fair in fights.** They are
    the ones who do not have to stop to shoot.

11. **Names.** "The original commander was literally the player's pov and
    I want a name for that; maybe call commanders officers moving forward."
    The Commander is the player. The men who carry his orders are officers.
    - Reading (Claude's): the October 21 ruling "every commander has the
      same quality ... commanders differ in personality" is about players.
      Officers differ by experience, as the design says.
12. **Officers, memory and delegation.** The design is recorded in
    `docs/design/officers-memory-delegation.md`, with what is built.

### How the pace rulings were built (Claude's choices, open to change)

The numbers are in `src/engine/combat/tables.js` (`PACE`, `RALLY`, `HEART`),
tuned with `npm run soak` and 32 battles through the web app's own code.
With them, and ranged fire below, a battle runs about 9 player turns and
100 minutes of battle time when both sides charge at once, and about 12
turns and 150 minutes when the player holds and lets the enemy come; it
ran 5 turns and 50 minutes. A fight between two units is as
sharp as it was.

- **A tick of a battle is one combat round**, as before. `PACE.PER_TICK`
  (and `combatPace` on a battle's spec) can slow every fight; it is at 1.
- **A unit fighting several enemies splits its effort.** Each enemy takes
  its share of the unit's blows; the unit takes all of theirs. Before, one
  unit against three dealt its full weight to each.
- **Safe distance is 6 tiles (150 m)** from the nearest formed enemy. A
  unit does not rally in the tick it broke.
- **How worn a unit may be and still rally.** Its condition is the share
  of its men still standing, times its fatigue (1 when fresh, down to 0.5
  when spent). It rallies while that is at least 0.64 divided by its
  morale resistance: the same divisor the morale formula uses, made of the
  quality tier and what a veteran unit has earned. Fresh, that asks 64% of
  their men of levies, 46% of militia, 30% of professionals and tribal
  warriors, 22% of the elite; tired units need more.
- **Rallying does not raise morale.** A rallied unit is as shaken as when
  it broke, and will break at the next blow unless it takes heart first.
- **Taking heart: +8 morale** to every unit within 6 tiles of an enemy
  unit that breaks or is destroyed, never above the starting morale.
- **The verdict.** A side is in the battle while it has a steady unit:
  formed up, and not shaken (rallied without having taken heart since).
  With none it is beaten. If neither side has one, the field goes to the
  side with more men still in the ranks; a draw only if neither has a
  formed man left or they are exactly even (asked by Zach: "how often do
  both sides break ... that does not logically make sense"; it was 2
  battles in 960, and in the one examined the unit that had just won the
  last fight was counted as beaten). (The
  first build waited on any broken unit that could still rally. Once
  archers could break a shaken unit from a distance for the loss of a man
  or two, the tail of a battle ran to ten hours, so it was changed with
  ranged fire.)
- **Under the computer's standing advance, a rallied unit that is still
  shaken holds** behind the steadier units until it takes heart.
- **A unit rallying ends the player turn**, like a sighting: it is back in
  hand and wants orders.
- **Found on the way:** what a veteran unit had earned (`veteranResistance`)
  was dropped when the unit was put on the field, so veterans fought and
  broke like new troops. It is carried now.

### How ranged fire was built (Claude's choices, open to change)

Ruling 3 above: missile troops shoot. The numbers are `MISSILES` in
`src/engine/combat/tables.js`; the rules are `src/engine/combat/ranged.js`
and the missile step of `src/engine/battle/battle.js`.

- **Who shoots.** A unit whose weapon reaches 100 m or more: bows, slings,
  crossbows. Javelins, pila and throwing axes are thrown in the charge and
  stay inside the melee tables.
- **How far.** The weapon's range in the tables (a composite bow 200 m, a
  basic bow 125 m, a sling 300 m), and no farther than the unit can see.
- **When.** Every ten-minute tick, without being told, at an enemy it can
  see within reach, if it stood still that tick (horse archers may ride)
  and is not itself in a melee (the design's rule). Not while hidden or
  lying in ambush.
- **At whom.** The nearest enemy in reach, or first the kind it was told
  to shoot ("archers shoot the horse"). "Hold fire" stops it.
- **Into a melee: yes, at half effect, and no friend is harmed.** The
  first build forbade it and the archers loosed one volley in a whole
  battle, because armies close from sight to contact in one tick.
- **How hard.** Light beside a melee: a hundred bowmen at close range fell
  about three men in medium armour a volley, five unarmoured, one or two
  in heavy; a round of melee costs each side about ten. Less past half
  the weapon's reach, against big shields, and into trees. The losses
  shake morale by the ordinary formula, and a unit can break under fire.
- **Arrows do not run out** (ruled, 9 below).
- **Horse archers are raised at 60% of their tier's men** (ruled, 10
  below; the 60% is Claude's starting number). They also shoot at 60%
  effect while riding.
- **"Advance" for missile troops** means close until they can shoot, and
  stand there shooting. The computer's archers do this now.
- **A volley ends the player turn**, like contact.
- **Not done:** an order to attack or follow a named enemy unit hand to
  hand (the rest of L10 in the review).

### How officers and deeper orders were built (Claude's choices, open to change)

The design is Zach's (`docs/design/officers-memory-delegation.md`); these
are the particulars it left open, as first built.

- **Grades:** green at 0 to 1 battles, seasoned at 2 to 4, veteran from 5.
- **What an officer keeps.** The chance he holds the first clause beyond
  the plain order, the second, and the third or later: green 35%, 10%, 5%;
  seasoned 90%, 55%, 25%; veteran 100%, 95%, 85%. A condition is the first
  clause, then each further step. A step lost takes the later steps with
  it.
- **Depth:** at most three steps after the first, and one condition.
- **Personalities:** bold, steady, cautious. Losing the thread, the bold go
  at the enemy (if one is in sight), the cautious stop and hold, the steady
  carry on with the order they remember (and hold when nothing is left of
  it).
- **Conditions:** sees the enemy or a kind of enemy (anywhere, or within 3
  tiles of the place the order goes to); attacked or shot at; a named unit
  of your own breaks. Judged from what that unit can see for itself.
- **The roll is not shown.** It is in the event log; the Commander learns
  of it when the moment comes and the officer does something else. Counsel
  is how he can see it coming.
- **Counsel** is given by the most experienced officer on the field, and
  only if one is at least seasoned.
- **A battle's officers** are drawn from its seed: the elite's is a
  veteran, the rest run from green to seasoned with now and then a veteran.
  Names come from the unit's culture (placeholder lists).
- **Orders are given once per player turn.** The turn loop used to hand
  the same orders in again every ten-minute tick.

### One vocabulary (asked by Zach, 2026-11-21: "make sure language is consistent throughout the app")

The words the app uses to the Commander are in one place,
`src/narrator/words.js`, and the read-back, the Army tab, counsel and the
dispatches all take them from there.

| The thing | The word |
|---|---|
| The player | the Commander |
| The man who carries his orders to a unit | an officer (green, seasoned or veteran; bold, steady or cautious) |
| The other side's player | your opponent; its forces are the enemy |
| The side with no player | the computer |
| The computer's Commander | his name, "said to be" bold, steady or cautious (an officer's natures) |
| The engine's move, hold, advance, attack, withdraw, hide, check, ambush | march, hold, advance on the enemy, attack, fall back, hide, search, lie in ambush |
| Go somewhere and hold it (the engine's defend) | march to ... and hold it |
| Missile troops | shoot, hold fire |
| Morale above 50, 50 or under, 25 or under | firm, wavering, at breaking point |
| What becomes of a unit | broke, rallied, left the field, destroyed |

Changed to fit: the read-back said "move Miller's Crossing", the Army tab
"moving to", a dispatch "made for"; a unit at 25 morale was "at breaking
point" in one place and "badly shaken" in another; a unit "escaped the
field" or "left the field"; an army that lost four men in five had
"collapsed" (now "was destroyed", as a unit is); the computer opponent was
"the standing orders". "Steady" is kept for an officer's nature, so morale
uses "firm".

### How the thinking opponent was built (Claude's choices, open to change)

L3, L5 and L12 of the November review. The code is `src/opponent/planner.js`
and, for what "advance" knows, `src/engine/battle/battle.js`.

**What "advance" knows (the engine, so it holds for a Commander's units
too).** A unit told to press the enemy used to know where every enemy
stood. Now:
- It makes for the nearest enemy its side can see; failing that, the
  nearest place its side last saw one; and it gives a place up once it has
  stood there and found no one.
- With nothing known it goes and looks: straight ahead to the enemy's side
  of the field, then the ground no one has looked over, nearest first.
  Ground is looked over when a unit could see an enemy standing on it, so
  a wood has to be walked.
- Men who are shot at know where it came from, though they cannot see the
  archers.

**The computer's side.** Each player turn it gives its units orders, the
same orders a Commander can give, from what its side has seen. No AI model
is asked anything; the same battle always gets the same opponent.
- **Hold, or come on.** If there is good ground ahead of where it formed up
  (an objective; else a crossing or a hill, within 16 tiles ahead and 9 to
  a side), it holds it about two battles in three, by the battle's seed. A
  crossing is held from the near bank, a hill from the top.
- **Patience.** A side that holds waits 90 to 170 minutes of battle (by
  the seed), then goes to find the enemy. It also stops holding once blows
  have been struck.
- **The line.** Foot abreast, a tile apart, the best in the middle; archers
  two tiles behind; horse off one flank (which, by the seed). Each on its
  own dry ground, so the army no longer piles onto one tile (L5).
- **Going in.** With the enemy within 7 tiles the foot go in together and
  the archers stand off and shoot. Coming on, it forms up 5 tiles short of
  the enemy first.
- **Horse** go for archers they have seen within 10 tiles.
- **A unit near breaking** (morale 30 or under) is pulled out of the fight
  if a steadier one is within 2 tiles to cover, and kept out while any
  steadier unit remains.
- **No reserve.** Keeping the best unit behind the line was tried and
  dropped: it lost more often.

**How good it is.** Over 384 battles on all four maps, both scenarios and
both sides, it beat the old opponent (every unit straight at the enemy) in
235 and lost 149. Holding good ground is what does it: made to hold always
it won 62% of 384, made never to hold it won no more than the charge. It
beats a commander who gives no orders about nine times in ten, and against
itself the two sides come out even (31 to 33 in 64).

**What it cost.** A silent side that falls back into a big wood now has to
be searched for, so the soak's cap went from 60 player turns to 150. The
soak also plays the computer's side against three kinds of commander on
every map.

### How officers who go from battle to battle were built (Claude's choices, open to change)

"The game is about keeping your people alive across battles, not winning
one." The code is `src/engine/command/company.js` (the rules, pure) and
`src/web/commanders.js` (where they are kept).

- **A Commander is a private link**, as a battle's seat is: no account. The
  browser is given one when it musters with a new Commander and keeps it;
  the server keeps the company under it (`data/web/commanders/`). A browser
  can hold several, and the muster asks which one leads.
- **One battle at a time for each army** (ruled November 22). A Commander
  whose army is in an unfinished battle cannot muster; the muster offers
  the others, or a new one. Yielding a battle frees the army.
- **A Commander has a name** from the plain list of names, only to tell
  one from another. It stands in until how a Commander is made is settled
  (`docs/design/commanders-lore-and-tutorial.md`).
- **The company leads the mustering player's side.** Each unit gets the
  officer who led that kind of unit last time; failing that the most
  experienced named officer whose own men are not on the field.
- **The first company** has one named officer, a veteran, with the elite
  unit; every other unit's officer is unknown (ruled November 22, below).
  The battles in the web app have no elite unit yet, so there the veteran
  is with the best unit, the first listed.
- **After a battle,** by the fates the engine already decides (October 21):
  one who came through gains one battle's experience (the grades are
  unchanged: green 0 to 1, seasoned 2 to 4, veteran 5 and more); one
  wounded gains it too, and sits out the next battle; one killed or taken
  leaves the company, which keeps who he was on a roll and nothing else.
  His men fight their next battle headless (below).
- **His record is his memory.** For each battle: which it was and how it
  ended, what his men did (from the engine's log, the same facts the
  dispatches are written from), what became of him, and the orders the
  Commander gave him, in the words they were read back in. Nothing uses the
  record yet but the Officers page; it is what memory and callbacks will
  read.
- **Not settled, and asked of Zach:** how loyalty is earned and what it
  does; what a callback does; whether a friend who joins by link brings his
  own company (for now only the player who musters does). Whether an
  officer may be in two battles at once was settled on November 22: no.

## Rulings, November 22, 2026 (Commanders)

Zach, on reading how officers go from battle to battle:

1. **A new player comes in through the tutorial, and the tutorial is woven
   into the lore.**
2. **"When your commander dies you actually lose everything and have to
   restart."**
3. **"You can only have 1 commander at a time."** Relaxed the same day:
   "people can have more than one game going at a time but that army can
   only fight one battle at a time." So a player may keep several
   Commanders, each with an army of his own; an army in a battle cannot be
   mustered for another until that battle ends.

4. **A new Commander's officers.** "There will be a tutorial and the new
   commander gets a veteran officer for the unique elite unit, you meet
   during the tutorial and win over that officer, the rest you earn
   throughout the game." Built as: one veteran, with the elite unit; every
   other officer starts green and earns his grade in battle. (Claude's
   reading of "the rest you earn"; the other reading, that the other units
   have no officer at all until one is earned, is open to Zach.) Until the
   tutorial is built the veteran is there from the first muster.
   *Answered by ruling 7.*

5. **What kills a Commander.** "If a commander's unit is attacked and it
   gets below a threshold the commander can be killed or captured. It's low
   odds and not possible till a threshold."
6. **Capture.** "Capture means he has to negotiate with the enemy team he
   can bargain units. But the other side of this is the units are still in
   a battle, the captured commander can negotiate and leave the field or
   wait and his units may win the battle and force a surrender even with
   their commander captured.... the risk is if you lose all your troops and
   get captured you don't have much to bargain with or for."
7. **New officers are unknown.** "Worse than green, unknown. Named officers
   come with veterancy so new units are completely green. There is an
   officer but he is just as green, can die early and leave the unit
   headless or just be a liability. Officers are named (created after a few
   battles)."
8. **The ten kinds of commander, and glory or survival,** "are to introduce
   the lore and create the name. The name is unique and when we do stats
   and such each name must live on in the record books. Sort of a final
   addition but know it's coming if we need to build towards it."

What the earlier docs say on each, and where the web app stands against
them, is in `docs/design/commanders-lore-and-tutorial.md`.

### How the Commander on the field and unknown officers were built (Claude's choices, open to change)

The code is `src/engine/command/commander.js`, `src/engine/command/company.js`
and `src/web/battles.js`. The numbers are in `tables.COMMANDER`.

**The Commander on the field (rulings 5 and 6).**
- He rides with his best unit: the elite, else the best, the first listed.
  It is the unit his veteran leads. He cannot yet be told to ride with
  another.
- **The threshold is half strength**, not the quarter of the old design:
  units in this engine break at about half, and over 160 battles a
  Commander's unit was struck under a quarter in only 4. Each ten minutes
  his unit is struck hand to hand, or cut down as it runs, while at or
  under half, he falls on a 10% roll; arrows alone never take him. Of those
  who fall, one in four is killed and the rest are taken.
- If his unit is destroyed around him the roll is 50%; if he comes through
  it, or his unit leaves the field, he gets away to another of his units.
- **Measured over 720 battles** (three kinds of player against the
  computer): taken in about 1 battle in 30, killed in about 1 in 150. A
  Commander whose unit stays out of the fight cannot fall.
- **Killed:** the battle is lost at once, the Commander and his company are
  ended, and he can never be mustered again. He and his company stay on
  the server, for the record books.
- **Taken:** he sends no orders; his units carry on with the ones they
  have. He is free again if the unit that holds him breaks or is
  destroyed, or when his army wins ("force a surrender").
- **Bargaining:** while held he may give up one of his units still on the
  field and leave it. The battle is lost; the unit's officer goes to the
  enemy and is gone from the company.
- **Held when the battle is lost:** the enemy takes the best unit he has
  left on the field as his price. With none left he has nothing to bargain
  with, and is lost exactly as if killed.
- **Not built:** haggling between two players (the captor asking for more,
  or refusing). The price is always one unit, and the enemy always takes
  it. Only the player who musters has a Commander on the field; a friend
  who joins by link has none yet.

**Units with no officer (ruling 7, and the ruling of November 23 below).**
- A new Commander has one officer: the veteran with his elite unit. No
  other unit has an officer until it has earned one.
- **A unit with no officer keeps the plain order and nothing more.** That
  is "worse than green": a green officer keeps a first clause one time in
  three.
- **Earning one:** each battle a unit comes through with no officer counts
  toward one. At 3 battles an officer may come forward from its ranks (an
  even chance); at 4 one does (`EARNED_AT` in `command/officers.js`). He
  has a name, a nature, and the unit's battles for his experience, so he
  comes as a seasoned officer. A unit destroyed in a battle starts its
  count again.
- **Losing one:** a unit whose officer is killed, taken or given up to the
  enemy must earn another from nothing. One whose officer is wounded fights
  the next battle without him, and he comes back.
- An officer whose own men are not on the field takes a unit that has none.
- What this replaced, built the day before and gone: officers who were
  there from the start but unnamed until seasoned.

**Names (ruling 8).** No two Commanders on a server ever share a name,
living or fallen; when the plain names run out they come round as
"Garrick II". A fallen Commander is kept with his company and their
records. The two questions that make a Commander, and the record books
themselves, are not built.

## Rulings, November 23, 2026

1. **"The rest you earn": no officer until the unit has 3 to 4 battles of
   veterancy.** Asked whether the other units start with green officers or
   with none: "yes no officer until 3-4 battles of veterancy."
2. **"The elite unit is the unique unit of the faction, you get it for
   free."** This is the army builder's rule already (`engine/army/builder.js`:
   one elite arrives free with each army, by culture). The web app's muster
   does not use the army builder yet: its battles are fixed armies with no
   faction and no elite unit, so the veteran and the Commander ride with
   the best unit there is. Bringing factions and built armies to the muster
   is the work that makes this ruling visible.
3. **"Don't start tutorials till the game is solid."**
4. **"Reminder the commander represents the player's pov."** What happens
   to the Commander is now told to his own side as "you" (`toTheCommander`
   in `narrator/turnNarrator.js`); the other side hears it as its own men's
   doing. Still true of the app, and not yet squared with this ruling: a
   Commander sees everything any of his units can see, at once, wherever he
   is, and goes on seeing it while he is in the enemy's hands.
5. **"Merge a pull what you need", and work with other agents in
   parallel**, with instructions left in the folders that matter: the
   `CLAUDE.md` at the top of the repository and in `src/engine`, `src/web`,
   `src/interpreter`, `src/narrator` and `src/opponent`.


### How the friend's Commander was built (Claude's choices, open to change)

Asked for: in a two-player battle, the friend who joins by link brings a
Commander as the mustering player does, so both sides have something at
stake. The code is `join` in `src/web/battles.js`, `whoLeads` in
`src/web/public/app.js`, and `POST /api/seat/:token/join` in `server.js`.

- **The friend's first screen is "Who leads?"**: their Commanders whose
  armies are free (the fallen and those in the field are not offered), "A
  new Commander" (one tap: it is made and chosen at once, and kept in the
  friend's own browser, as the mustering player's is), and "Without a
  Commander". Their orders, and the read-back, are refused (409) until they
  have chosen. Once the first turn has run, or the battle is over, the
  choice is closed (409). The mustering seat never chooses here: it chose
  at the muster.
- **The same refusals as the muster:** a Commander who has fallen, or whose
  army is in a battle (this one included), is refused with the muster's own
  409 and words (`mayLead`, taken out of `muster` unchanged).
- **From then on the friend's side is the mustering side's:** their
  company's officers lead their units (`musterOfficers`, as at the muster),
  their Commander rides with their best unit and can be taken or killed,
  their army is in the field until the battle ends, and `settle` writes the
  battle, and the Commander's own fate, into their company. `settle`, the
  verdict and the dispatches already went side by side; nothing in them
  needed changing. "Both commanders killed" ends in a draw and ends both
  companies (tested), and each side is told its own fate as "you" and the
  other's as its own men's doing (tested in the narrator).
- **Entering the spec.** A battle is its spec, seed and order log, and the
  officers and the Commander are in the spec. At the muster the friend's
  side gets officers drawn from the seed, as before. When the friend
  chooses, no turn has run yet (the choice is closed after the first), so
  the game is made again: the spec with the friend's officers and Commander
  put in, the same seed, and the order log so far played back into it
  (which can only be the mustering player's first orders, if sent). The old
  game is thrown away and the battle is saved as one spec and one log, like
  any other, so a restart replays it exactly. Safe because nothing that a
  turn decides has happened yet: orders only wait in the log until both
  sides are in, and the mustering side's reading of them never depended on
  the other side's officers. Tested: a battle joined after the mustering
  player sent orders, played on, then the server restarted, gives both
  seats the identical view.
- **The friend's first veteran** is drawn with a seed of the side's own
  (from the battle's seed), so the two sides' new veterans are not given
  the same name by the same draw.
- **A seat with no Commander** (the friend taps "Without a Commander", or
  their browser cannot keep anything) fights exactly as a new Commander
  would: one veteran with the best unit, no officer on the others, and a
  Commander on the field who can be taken or killed; nothing is written
  anywhere after the battle. Chosen as the simplest fair rule: both sides
  face the same risks and have the same officers as a new player, and
  refusing gains nothing. (The other reading, officers from the seed and no
  Commander on the field as before, gave the side that refused full
  officers and nothing to lose.) A browser with storage off can still tap
  "A new Commander": the server makes him; only the link is not kept.
- **Fog of war:** a seat's view has only its own side's Commander and
  officers; the other side's company, Commander, names and link never
  reach it, before or after the battle (tested).
- **Unchanged:** a battle against the computer, and a battle mustered
  without a Commander (the API only; the app always sends one). Battles
  saved before this change have no friend's choice pending and play on as
  they were.
- **Not built:** the friend cannot see which Commander leads the enemy
  (none is told); a friend who never opens the link holds the battle at
  turn 1, as before.

### What the independent review found, and what was done (November 23)

A second agent reviewed everything merged in pull requests 18 and 19 with
no knowledge of how it was built, and proved each finding by running it.
All of these are fixed, each with a test:

- **A server that stopped between a battle ending and its being written
  into a company** could count the battle twice and free an army still in
  a battle. Now the battle is saved before any company is touched; writing
  a battle into a company twice changes nothing (`company.settled`); and a
  server coming up finishes what was left half done.
- **An army was "home" as soon as its battle was decided**, though the
  last dispatch (which can wait on the AI) is written before the company
  is. A Commander could muster again in that moment, even one just killed.
  Now it is home only once the battle is written into the company.
- **Two requests at once for one battle** could each run a turn. Now they
  run one after the other.
- **On a field without his own kind of unit, the veteran took the first
  unit listed** while the Commander rode with the best. Now a spare
  officer takes the best unit without one, and the Commander rides with
  his most experienced officer.
- **A Commander who only got away to another of his units stopped the
  turn**, which told the enemy something had happened. It no longer does.
- **Held, he could not yield.** He can: "I yield" is read, and there is a
  button.
- A muster that could not be made (ground to hold that is not on the
  field) changed the company anyway and answered as a server fault. It now
  changes nothing and says what was wrong.
- A request body that was JSON but not an object crashed the request.

Put to Zach, not changed: a held Commander can always buy his freedom with
a unit that has no officer, which early on is every unit but the elite and
so costs his company nothing; while the price taken from him at a defeat
is his best unit, the elite with its veteran.


### How attacking a named enemy was built (Claude's choices, open to change)

Review items L10 ("an attack order may name a seen enemy unit; the unit
follows it while it stays in sight") and L11 ("say where they will stop in
the read-back").

- **The order.** An attack may carry `enemy`, an enemy unit's id
  (`battle/orders.js`). Each tick the unit makes for that enemy while its
  side can see it; else for where its side last saw it (`state.lastSeen`);
  once a unit of its side has stood there and found no one (the same memory
  "advance" goes by), it presses the enemy as a plain advance does
  (`toPress`, `whereToLook`), and goes for the named enemy again if it is
  seen again. It never steers by where an unseen enemy truly stands. The
  order never finishes, as advance does not: reaching the place last seen is
  not "arrived", and it does not stop the clock early.
- **When the enemy is gone.** Destroyed, broken or off the field: the order
  becomes a plain advance (careful and any condition kept) and the unit's
  own side is told so (a new private event, `quarryGone`). Guess: a broken
  enemy counts as gone. The other reading was to chase it as it flees; the
  engine's pursuit already does that, and an enemy that rallies is pressed
  by the advance anyway.
- **Missile troops** told to attack a named enemy shoot at that one first.
- **Seen kinds.** To let a Commander say "their archers" for an enemy whose
  id is `blue_unit_3`, a side's intel now records what anyone seeing a unit
  could tell: its role, whether it is mounted, and its weapon
  (`orchestrator/fogOfWar.js`). Nothing decides anything by it.
- **Reading it.** The grammar reads "horse attack their archers", "spears
  charge the enemy swords", "swords go for the archers", "horse ride down
  their slingers": after attack, charge, assault, engage, hit, strike or fall
  on, the words must mark the enemy ("their", "enemy") or name a kind of
  troops; "go for", "go after", "ride down" and "run down" are always an
  enemy. "Attack the ford" and "attack the enemy" read as before. Only an
  enemy the side's intel carries (in sight or last seen) can be named, by
  kind or by a word of its name ("swordsmen" for the enemy swords); nothing
  seen that fits is a question listing what has been seen; two that fit is a
  choice, each option written back as "archers at D2-SE", which picks the
  one seen nearest that square. The read-back: "red_horse: attack
  blue_archers, in sight at D2-SE" (the web app's names make it "attack
  enemy archers"); the Army tab says "attacking enemy archers".
- **The AI reader** has one more field, `enemy` (the name as listed under
  "Enemy seen", or null), defaulted to null for replies without it. The
  briefing now says what kind each seen enemy is. A live benchmark run is
  owed: it was not run.
- **The computer's side is unchanged.** Its horse still attack the square
  where they see archers; it gives orders afresh every player turn, so the
  named order would only help within the ticks of one turn, and that win was
  not measured. Left alone.
- **L11.** "Fall back" with no place named now reads back where each unit
  will stop, from the engine's own home target: "fall back to your own edge
  of the field at A3-NW, 100 m west, and hold there". The reader needs the
  side's home edge in its context (`homeEdge`); the hotseat gives it. The web
  app's reading context does not carry it yet (one line in
  `web/battles.js` `context()`, left for whoever owns that file), so there
  the read-back says "fall back to your own edge of the field, and hold
  there" without the squares.
- **Measured.** A battle that never gives the order runs exactly as before:
  whole event logs of four computer-against-computer games and three meeting
  battles fingerprinted against the code before the change
  (`harness/tests/attack-named-unchanged.test.js`). The balance matrix is
  unchanged; the soak ends every game.

### How factions at the muster were built (Claude's choices, open to change)

Builds ruling 2 of November 23 ("The elite unit is the unique unit of the
faction, you get it for free") and ruling 4 of November 22 (the new
Commander's veteran is with the elite unit). The ten kinds of commander,
glory or survival, and the tutorial are not built (ruled: later).

**What it is.**
- **A Commander belongs to a faction**, chosen when he is made and his for
  life (`commanders.js`: `create({ faction })`, `setFaction`, which refuses a
  change). A Commander made before factions takes one at his first muster
  that names one, and keeps it. His army is always his faction's.
- **The army** is the faction's elite unit, free, plus a standard army
  bought within the culture's budget, defined as data in
  `src/data/factions.js` and built through `engine/army/builder.js` by
  `engine/army/factions.js`, so the budget and permitted kit are checked
  on every muster. The elite is not bought, but its kit is checked as if
  bought by the best troops that can be (so it carries only what its
  culture may field); it is raised at the elite's one size (80). Adding a
  faction is adding an entry; a test fails if it breaks the builder's
  rules.
- **The muster** asks: the field, the kind of battle, the opponent, which
  Commander leads (or a new one, with his faction), and the enemy's
  faction (by default another, drawn from the battle's seed; or chosen,
  for either opponent). The scenario still decides the map, each side's
  home edge and deployment ground, objectives and the time limit: each
  army is formed up (foot in a line with a foot elite at its centre,
  missile foot a step behind, horse on the wings) and set down by
  `map/deploy.js` as the scenario's own armies are. The battle is titled
  "Crownhill: Macedon against Rome".
- **The friend who joins by link** brings his own Commander's faction's
  army (the side's units are replaced before the first turn, through the
  same rebuild `join` already does); a new Commander chooses his faction
  on the "Who leads?" screen, the army the muster gave that side first;
  with no Commander, the muster's army stands. Both paths give out
  officers through one helper, `leadSide` in `battles.js`.
- **Names.** Each unit's id carries the name a player would say
  (`red_sarissa_foot_2` is "Sarissa foot 2"). Two of a kind are numbered;
  the bare name orders both. Every unit answers to its full name.
- **A muster with no Commander and no faction is unchanged**: the
  scenario's own armies, as before (tested). The existing tests that
  muster without a faction run exactly as they did.

**The four factions, and why these.** Three that fight differently and one
with its own flavour, from cultures the builder already prices:

| Faction | Standard army (SP) | Elite, free | Plays as |
|---|---|---|---|
| Rome | legionaries (professional, gladius, medium armour, big shield), hastati (militia, same kit), slingers (levy): 26 of 30 | praetorians: gladius, heavy armour, big shield, on foot | heavy foot |
| Macedon | two sarissa foot (professional pikes), hypaspists (professional spears): 30 of 30 | companions: sword, medium armour, mounted | pike line and a horse guard |
| Sarmatia | two horse archer units (tribal, bows), raiders (tribal horse, swords), spears (levy foot): 30 of 30 | scale riders: sword, heavy armour, mounted | horse and bow |
| Han | crossbows (professional), spears, swords (militia): 25 of 30 | Yulin guard: dao, heavy armour, on foot | crossbows that pierce armour |

The elites follow the old per-culture design
(`docs/Context/Old Context/elite_units_warp_format.js`) where the builder
allows: the builder gives the kontos only to Persia and Parthia, so the
scale riders carry swords; Macedon's elite there was the Silver Shields on
foot, and the Companions were taken instead to give Macedon horse.

**How the armies were chosen.** The first set (each spending its whole
budget, Han with two crossbow units) was lopsided: Han won 88 to 96% of
its pairings, Rome beat Macedon 98 to 3. Four candidate armies per faction,
all legal, were played pairwise (8 seeds, two maps, both ways round) and
the set whose worst pairing was nearest even was kept. Not every army
spends its budget: spending Han's last SP on slingers made it win four
battles in five. Slingers (300 m) are the strongest buy for their price.

**Measured** (`node src/harness/faction-league.js`): every faction against
every other, both sides played by the computer, each side with a Commander
riding with its elite unit, 20 seeds, both ways round, on all four maps,
960 battles. Every battle ended.

| Pairing | Wins | Draws | Player turns |
|---|---|---|---|
| Macedon v Rome | Macedon 45%, Rome 55% | 0% | 13.9 |
| Rome v Sarmatia | Rome 43%, Sarmatia 57% | 0% | 14.1 |
| Han v Rome | Han 60%, Rome 40% | 0% | 19.2 |
| Macedon v Sarmatia | Macedon 63%, Sarmatia 38% | 0% | 13.5 |
| Han v Macedon | Han 52%, Macedon 48% | 0% | 14.2 |
| Han v Sarmatia | Han 53%, Sarmatia 48% | 0% | 14.6 |

No pairing is worse than 63/37. Average 14.9 player turns, 258 battle
minutes.

**The Commander with his elite unit** is taken in 1 battle in 16 and killed
in 1 in 32 (1,920 Commanders). Measured the same way (computer against
computer, both sides with a Commander) the generic armies, where he rides
with the best unit, give 1 in 24 and 1 in 44 (960). The `COMMANDER` note's
1 in 30 and 1 in 150 were against three kinds of player, not the computer
on both sides. So the elite unit is somewhat more dangerous to ride with:
it is in the line, and fights longest. By faction: with the Companions
(mounted) 1 in 14 taken and 1 in 23 killed; praetorians 1 in 17 and 1 in
40; scale riders 1 in 18 and 1 in 40; Yulin guard 1 in 15 and 1 in 32.
Combat was not retuned (the balance matrix is unchanged).

**Also changed.**
- `interpreter/resolve.js`: "spears and archers hold" ordered only the
  archers (the whole phrase matched one unit by its kind before it was
  split on "and"). Names joined by "and" are now split first. It showed
  with the generic armies too.
- The order reader is given a unit's own aliases as well as its shown
  name (`context` in `battles.js`).
- The soak plays every faction's army against every other on every map
  (288 battles). A standoff found on the way, not reachable in the app:
  with both sides given a Commander, a computer side whose Commander was
  taken sends no orders, and against a player who sends none either the
  battle never ends. The soak now musters as the app does (no Commander
  for the computer's side). Between two friends the same standoff could
  happen; the default four-hour day ends it.

**Guessed.** "His army is that faction's" was read as a fixed default army
per faction until an army screen is asked for; the other reading is that a
player buys his standard army. "The kind of battle" is still the
scenario; with armies from the factions the two scenarios differ only in
their names ("Legions and Celts" no longer says who fights).

**Open, for Zach.**
1. Should a player buy his standard army (the builder's budget), or is a
   default army per faction enough for now?
2. Which factions next, and should each faction's elite be its historical
   guard (Silver Shields or Companions for Macedon)?
3. Should the friend who joins choose his own faction even when the
   mustering player picked the enemy's? (Built: his Commander's faction
   wins; with no Commander the muster's choice stands.)
4. Riding with the elite, a Commander falls about 1.5 times as often as
   with the generic best unit. Is that the risk wanted, or should he be
   able to ride with another unit?
5. The two kinds of battle are the same battle now. Should kinds of battle
   be something else (hold ground, a river crossing), or go from the
   muster?

### The Commander's odds, set again for faction armies (November 23)

The first odds (a 10% roll each ten minutes his unit is struck under half,
50% when it is destroyed around him, one in four of the fallen killed) were
measured with the generic armies, where his "best unit" broke early and
left the fight. A faction's elite unit fights on when cut up, so he was
rolled for far more often: over 480 battles a player who sent everyone in
had his Commander taken in 1 battle in 12 and killed in 1 in 48. That is
not "low odds", and death is total loss.

Now: **4% a tick, 30% when overrun, about one in eight of the fallen
killed** (`tables.COMMANDER`). Measured over 960 battles of every faction
against every other, on every map, each battle with a seed of its own: a
player who sends everyone in is taken in about 1 battle in 19; one who
plans as the computer does, 1 in 27; killed, about 1 in 300 either way.

A note for whoever measures this again: the Commander's dice are seeded
from the battle's seed alone, so many battles on a handful of seeds roll
the same dice over and over. The first measurement with factions used five
seeds and showed no deaths in 240 battles; it was wrong. Give every battle
its own seed.

## Rulings, November 23, 2026 (the Commander: capture, point of view, loyalty)

Zach's answers to nine questions, in his words.

1. **Bargaining.** "The opponent has to accept the bargain, otherwise they
   can refuse and the battle can finish with whatever outcome happens.
   Computers are worse than humans naturally and each commander is running
   his own unit at that point. Unpredictable but probably risky to bank
   your future on. So early on losing a whole army is likely, you can also
   surrender the field in return for freedom which some opponents would
   accept since it saves their manpower as well."
   ("Each commander" here is each officer, in the names of November 21:
   while the Commander is held, his officers run their own units.)
2. **Haggling.** "It's more of a trade situation. The captive names a price,
   the captor rejects or asks for more, this continues each turn til the
   battle ends or the captive surrenders, or loses their army. Surrender is
   also an option. The captor does not have to accept anything or even
   respond, they can just ignore and keep fighting."
3. **What a held Commander sees.** "You see everything around your
   position, not everything. You get updates from the captors' point of
   view... as if you are sitting nearby as reports come in."
4. **Point of view, always.** "POV is limited to what the commander can
   see and this was already hashed out. Commands take longer to reach
   troops farther away, there is an immediate range around the commander
   then outside that range every turn of movement by a messenger on
   horseback is a delay in the order... so both ways, you are delayed in
   hearing back from distant troops ... maybe even troops behind enemy
   lines can't communicate. Adds disadvantage to being surrounded and adds
   value to choke points and map control."
   (The earlier design: `docs/design/architecture-roadmap.md`, command
   zones: instant at 2 to 6 tiles, by messenger at 10 to 20, out of
   contact beyond.)
5. **Death.** "Should be lower for death, quarter or less with death odds.
   Otherwise that is good."
6. **The unit he rides with.** "Yes, we built that in the past or it was
   lost, but a commander needed to be adjacent to another unit to switch.
   Always start with elite though."
7. **A friend with no Commander.** "Why can't they have a commander?" They
   can, and now always do: the choice to fight without one is gone from
   the screen.
8. (A question back, about new officers arriving seasoned: see 9.)
9. **Loyalty.** "Earned through glory or survival. The theme of the game.
   You build loyalty through both over time, though sacrificing men for
   glory will cost you with those who value survival and win favor with
   those who value glory. It's a trait you have to manage. Win and it's
   fine, a bloody victory or a boring one cost you in different ways.
   Loyalty adds to officers' experience faster, they get to their highest
   level of experience (need to plan this progression out) faster, maybe
   25% faster with loyalty bonus, they will comment more and follow orders
   without question unless a question is required. Low loyalty impacts
   morale and more likely for an officer to follow personality in a battle
   over orders."

Built at once: **5** (a Commander who falls can be killed only when his
unit is at a quarter of its strength or less, or destroyed; above that he
is taken: `COMMANDER.DEATH_THRESHOLD`) and **7**.

## Rulings, November 23, 2026 (factions and the battle)

Zach, on the four questions the factions work raised:

1. **Buying the army.** "They should buy standard army with a set budget,
   use the army builder that the original discord app ran."
2. **The factions.** "I have a doc for factions and elite units for 20
   factions." It is `docs/Context/final_20_cultures_complete.txt`.
3. **Whose faction.** Asked whether a friend's own faction should override
   the mustering player's choice of enemy: "No, your faction is just the
   starting place, it can be the same (Romans fought Romans all the time)."
   Read as: each player brings his own faction, the mustering player does
   not choose a friend's, and both sides may be the same faction.
4. **The kind of battle.** "One type right now, a deathmatch. Victory
   condition is surrendering the field, army loss, or commander death."

## Rulings, November 23, 2026 (officer levels; the captive's end)

1. **Officer levels.** "Nameless 0-4, Green 4-8, Seasoned 8-12, Vet 13+.
   What other perks can we tie into the progression as 30 is the goal for
   maximum veterancy? Being able to carry out long missions would be a
   great feature for legendary 20+."
   Built as: a unit has no officer for its first three battles; at its
   fourth a green officer comes forward with a name (this replaces "after
   3 or 4 battles, arriving seasoned"); seasoned at 8, veteran at 13,
   legendary at 20; 30 is the most that counts (`GRADES`, `EARNED_AT`,
   `MAX_EXPERIENCE` in `command/officers.js`). A new Commander's one
   officer starts a veteran, at 13 to 16. A legendary officer never loses
   any part of an order. Long missions, and the other perks of each level,
   are not built: see the proposal put to Zach the same day.
2. **A captive is not killed.** "Honor binds a commander from killing his
   foe, but if he won't surrender the field to save his men then he leaves
   a commander of none. Desertion can be another part of a disloyal
   officer as his men abandon the unit by a % every round after the
   commander is captured. Loyal officers rally men and fight for their
   captured commander trying to free him."
   Being built with the negotiation: a Commander held when the battle ends,
   not won, with no deal, goes free with nothing (his company is gone; he
   is not); the only total loss is death in the fighting.
3. **The point of view and messenger ranges.** Put to Zach: orders arrive
   at once within 6 tiles of the Commander; beyond that a rider carries
   them, and each ten minutes of riding is ten minutes of delay; reports
   come back the same way; a rider cannot cross ground the enemy holds, so
   a cut-off unit hears nothing and reports nothing; the map shows what
   the Commander sees now and everything else as last reported, with its
   age. His answer: "Go with the proposed pov/messenger ranges." The
   specification is `docs/design/point-of-view-and-messengers.md`.

## Rulings, November 23, 2026 (officer perks)

Asked what else might come with each level, Zach, on the ideas put to him:

> "The second perk is too powerful and the unreliable officers could make
> the game a bit too hard early on, I would say additional details as
> progression happens but never incorrect details. The other perk is lower
> odds of death as they progress, I like the 30 getting a green officer but
> I would say if the unit itself provides the officer so the veteran status
> of the unit, its average level determine the officers starting spot. A 30
> officer in charge of a 24 unit gets a legendary successor."

So:
- **Not wanted:** an officer of 30 battles as a "second" near whom orders
  arrive at once.
- **Reports:** more detail as an officer rises, never a wrong detail. To
  be built with news by rider (`docs/design/point-of-view-and-messengers.md`).
- **Death:** an officer's odds of being killed fall as he rises.
- **Successors:** the unit provides its officer, and the unit's own
  veterancy sets where he starts.
- **Long missions for legendary officers** (his own, earlier the same
  day): not built.

### How death odds and successors were built (Claude's choices, open to change)

- **Death odds** (`DEATH_ODDS` in `command/officers.js`): a seasoned
  officer runs 85% of a green one's chance of being killed in a battle, a
  veteran 70%, a legend 50%. Capture and wounds are unchanged.
- **A unit's veterancy** is the average experience of its men, by the
  engine's veterancy rules from the old design (`veterans/veterancy.js`):
  every man who comes through a battle banks one, the fallen take theirs
  with them, and the unit is made up to strength with recruits who know
  nothing. A unit kept whole for 24 battles has a veterancy of 24; one
  that loses forty men in a hundred each time never rises above about 2.
  This is where "survival" pays.
- **Who comes forward.** A unit with no officer and at least 4 battles
  behind it finds one in its ranks after a battle, starting at the unit's
  veterancy and never below green. For a unit's first officer that is
  green. So a unit that loses its officer fights its next battle without
  one, and then has a successor at its own level: he has the unit's skill,
  and none of the dead man's memory. This replaces "must earn another from
  nothing".
- **An officer of 30 battles has his successor ready at once**: no battle
  without an officer. Over a unit of 24, a legend; over a unit bled white,
  a green one.
- A unit destroyed, or given to the enemy, starts again from nothing.
- **Claude's reading, the other being open:** "the 30 getting a green
  officer" was read as the level-30 perk being the immediate successor,
  and the unit's level setting where every successor starts. The other
  reading is that only a level-30 officer's unit gets a successor at its
  own level, and every other unit starts again from nothing.
- Not built: a unit's veterancy helping it stand in battle. The engine has
  the rule (`veteranResistance`) and the web app does not pass it in.



### How buying the army and the one kind of battle were built (Claude's choices, open to change)

Builds rulings 1, 3 and 4 of November 23 (factions and the battle).

**Buying the army (ruling 1).**
- **The army screen** (`/army/<Commander's link>`, `armyScreen` in
  `app.js`) carries the Discord builder over to a phone: the elite at the
  top, free and "not for sale"; the bought units as cards (name, kit, men,
  price, officer or battles toward one; Change, Dismiss); a sticky bar of
  supply points spent and left; "Buy a unit" opens the steps the Discord
  builder had (the men, on foot or on horse, weapon in two groups, armour,
  shield), each choice a button with its price. A choice the builder
  refuses is struck through; tapping it says why, in the builder's own
  reason put in plain words ("Heavy shield: the crossbow allows at most a
  medium shield", "Levy troops cannot bear heavy armour", "The army would
  cost 31 supply points against a budget of 30"). Only the culture's own
  weapons are listed. "Keep this army" and "Take the usual army of Rome"
  are at the foot.
- **The server judges everything** (`src/web/armies.js`, on the engine's
  `buildUnit`/`buildArmy` and `engine/army/standard.js`):
  `POST /api/factions/:id/appraise` prices a list and every choice of the
  unit being bought; `POST /api/commander/:token/army` keeps an army after
  checking it again (budget, kit, names), or `{ usual: true }`. A choice is
  refused only for what it would add (a reason the unit has not already,
  or overspending where it was not), so a player is never stuck: what
  stands in the way is named, and he changes that first.
- **Kept with the Commander** (`commander.army`), bought after his faction
  when he is made (the muster's "Make your Commander, and buy his army"),
  changed between battles from the muster or Your officers, and refused
  (409) while his army is in the field. A muster never waits on it: with
  none bought he brings his faction's usual army, built exactly as
  before (tested equal to `fieldFactions`). The default armies in
  `src/data/factions.js` stay the computer's and the one-tap usual army.
- **The friend who joins** brings his own Commander's army (bought or
  usual); a new Commander on "Who leads?" may join with the usual army in
  one tap, or buy his first and come back.
- **The elite** is never in the list: a unit of elite quality is refused
  with the builder's own reason ("elite troops cannot be bought"), its name
  cannot be taken, and it comes with every army.

**Names.** A unit's name is its own while it is kept, given by the game
from its kit, never typed: "spears", "slingers", "horse archers",
"riders", "lancers", or the faction's own name for that weapon where its
usual army has one ("legionaries", then "hastati", for Roman swordsmen on
foot; "sarissa foot" for Macedonian pikes). A second of a name is numbered
("slingers 2") and the first keeps its bare name, so no unit's name
changes when another is bought. Where every unit of a name is numbered (the
usual armies' "sarissa foot 1" and "2") the bare name orders them all, as
before. The server takes only names the game would give that kit (so none
says "everyone" or "the enemy"), distinct, and never the elite's. Changing
a unit's kit keeps its name if its kind of weapon is the same; a new kind
of weapon is a new name. Tested: every unit of five armies a player might
buy, in every faction, is found by the order reader by its name.

**Officers when the army changes** (`armyChanged` in
`engine/command/company.js`): a unit is known by its name. A unit kept
(its kit changed or not) is the same men: its officer, or its count of
battles toward one, stays. A unit dismissed takes its count with it (men
raised again start from nothing); its officer stays in the company, a man
and not a unit, and at the next muster leads a unit that has none, as an
officer whose men are not on the field already did. A new unit has no
officer and no battles. So changing the army moves officers but never
makes one: they are still earned in battle (tested).

**One kind of battle (ruling 4).** The muster asks only: the field, the
opponent, the Commander (or a new one and his faction), his army, the
enemy's faction (against the computer only) and the side. "The kind of
battle", "When the day ends" and "Ground to hold" are gone from the form;
the API still takes `scenario`, `timeLimitMinutes` and `objectives`, and
the tests use them. The scenario (always the meeting battle from the app)
still supplies the map's deployment; bought armies of up to eight units
form up on every map (tested). With no time limit and no ground to hold,
a battle from the app ends only as the ruling says: the enemy yields the
field (or gives up a unit to go free, which is leaving the field), its
army breaks or is destroyed, or its Commander is killed; or both at once,
a draw. The verdict words for "yielded" now say "yielded the field".
Tested over app-style battles; in 1,280 league battles the endings were
army broken 1,241, collapsed 34, Commander killed 5.

**The same faction on both sides (ruling 3).** Against the computer, its
faction is chosen from every faction (the player's own among them) or
drawn by lot from all of them (`anyFaction`, a new seeded draw; the old
`enemyFaction` is left as it was). Against a friend the form does not ask:
the muster gives his side a faction by lot until he joins, and his
Commander's own army replaces it ("Rome against Rome" is a title).

**Measured** (`node src/harness/bought-league.js`): five armies per
faction against every faction's default army played by the computer, both
sides played by the computer's planner (so it measures the army, not the
player), the bought side with its Commander on the elite, on all four
maps, both ways round, two seeds, every battle its own seed: 1,280
battles, all ended, 13.9 player turns on average.

| Army bought (each spends what it can) | Rome | Macedon | Sarmatia | Han |
|---|---|---|---|---|
| the usual army (yardstick) | 47% | 45% | 45% | 47% |
| all levy spears (7 units) | 3% | 0% | 0% | 3% |
| all levy slingers (7 units) | **97%** | 72% | 70% | 83% |
| veteran mercenaries, best kit (2 units) | 44% | 36% | 48% | 61% |
| all horse (3 units) | 16% | 13% | 33% | 17% |

**Close to unbeatable: seven units of levy slingers** (4 points each). They
win 70 to 97% against every default army, 100% against some. The faction
work found slingers the strongest buy for the price; a bought army makes
it the whole army. **Helpless: all cheap spears** (0 to 3%), and all horse
(13 to 33%): three units of horse against four of foot. Combat was not
retuned (the balance table is unchanged). The planner plays both sides,
so a player who closes fast on slingers may do better against them.

**Guessed.**
- "Use the army builder" was read as the builder's rules and the Discord
  builder's steps, not its other parts: no secondary weapon, ranged
  weapon added to a melee one, or support specialists (the engine's
  builder has one weapon per unit and no support).
- Names come from the kit and cannot be typed. The other reading is that a
  player names his units; that needs a guard on names the order reader
  would misread.
- The friend's side gets a placeholder faction by lot at the muster (the
  battle needs both armies before he joins); it is replaced when he joins
  with a Commander of another faction or with a bought army.
- No time limit at all from the app. Between two friends who both only
  hold, a battle could stand for ever; either can yield.

**Open, for Zach.**
1. Seven levy slingers beat everything. Should the price of slingers (or
   of missile troops) go up, the budget favour mixed armies, or a cap on
   units of one kind, or is that for players to find and counter?
2. Should a player name his own units?
3. When a unit is dismissed, should its officer stay (built), or go with
   his men?
4. Should a battle from the app have any end of day at all, for two
   players who both hold?
5. Secondary and ranged weapons on one unit, and support (engineers,
   baggage), as the Discord builder had them: wanted?

Also changed: `formUp` is exported from `engine/army/factions.js` (one
word; the faction data there and in `src/data/factions.js` are untouched);
kit words are in `narrator/words.js` (`KIT`); the soak plays the bought
armies, mirror matches among them, on every map.

## Ruling, November 23, 2026 (the perk of thirty battles)

"Good perk for 30 is training, each battle fought increase the level of the
unit. A 30 officer over militia can have them eventually at professional
level over time."

### How training was built (Claude's choices, open to change)

- A unit that comes through a battle under an officer of 30 battles is
  drilled by him. **Every 5 such battles its quality rises one level**
  (`tables.TRAINING`): levy, militia, professional, veteran mercenaries,
  and no further. Tribal warriors become professionals. The elite are the
  elite already.
- The rise costs nothing and is over and above what was bought: the army
  screen and its budget still show the unit as it was raised, and the
  field shows it as it is now.
- Numbers stay as raised: training makes better men, not more of them.
- It belongs to the unit. A unit dismissed, destroyed or given to the
  enemy loses it; an officer who moves to other men starts on them from
  nothing.
- An officer of thirty battles now has two perks: this, and a successor
  ready at once.

## Rulings, November 23, 2026 (the army, and veterans)

Zach, on the five questions buying the army raised:

1. **Balance.** "This is a balance issue overall we have not dove into.
   That would be a good job for an agent to dig through and recommend a fun
   way to keep things worth it but balance the army builder options.
   Secondary, offer a new better system that stays true to the current
   version and history for the game."
2. **Names.** "You can name units after they get an officer."
3. **The roster.** "You don't have to deploy every unit every game. But you
   cannot field an army over the supply threshold. Additional units from
   capture and other avenues exist. You can transfer officers."
4. **The end of the day.** "So add a cap to the battle at end of day like
   40 turns. We can consider spam blocking and idle games another time."
5. **Secondary weapons.** "Eventually yes, secondary weapons were for
   ranged units to have options."

And on veterans dying less: the newest men falling first, "I like this
since it's realistic." Of veteran units taking fewer casualties in the
fight: "Isn't this the case anyways? Or are veterans just stubborn about
routing?" (As the engine stands: a unit's earned veterancy only makes it
harder to break, and the web app does not yet pass even that in. Put back
to Zach.)

Built at once:
- **The end of the day** (`tables.DAY`): a battle mustered from the app is
  over after 40 player turns, decided as a time limit always was: the side
  that lost the smaller share of its men has it, and an equal share is a
  draw.
- **The newest men fall first** (`tables.VETERANCY.FALLEN_SHARE`): the men
  who fall carry, on average, half the unit's experience, so a unit's
  veterancy wears away more slowly than its numbers. Who wins a battle is
  untouched.

Zach's answer, the same day: "The idea that veterans would not fight
better seems off, but it would need to be balanced into the game." Not
built yet: how earned veterancy should make a unit fight better, and by
how much, is part of the army balance study (`docs/design/army-balance.md`
when it reports), because it changes who wins. What was measured first:
the engine's one old rule for it (harder to break) at its old top
strength takes a side from 53% of its battles to 83%, while it loses
hardly fewer men.



### How the held Commander's negotiation, his officers' own command, his view and riding were built (Claude's choices, open to change)

Built from rulings 1, 2, 3 and 6 above, and from three more given the same
day while it was being built: "Honor binds a commander from killing his
foe, but if he won't surrender the field to save his men then he leaves a
commander of none. Desertion can be another part of a disloyal officer as
his men abandon the unit by a % every round after the commander is
captured. Loyal officers rally men and fight for their captured commander
trying to free him." The code: `command/commander.js`, `command/officers.js`
(`ownCommand`, `loyaltyOf`), `battle/battle.js` (the orders phase),
`orchestrator/orchestrator.js` (the table: `makeOffer`, `answerOffer`),
`opponent/captor.js` (the computer's answers), `web/battles.js` (`offer`,
`answer`, `commanderView_`, `captiveView`, `view`, `heldThrough`,
`settle`), `narrator/turnNarrator.js` (`fromCaptivity`) and the app. The
numbers are in `tables.PARLEY`, `tables.LOYALTY` and `tables.RIDE`.

**The table (rulings 1 and 2).** The automatic bargain is gone.
- Each player turn the held Commander may put one offer down: any of his
  units still on the field, from none to all. **Every deal gives the field:**
  the battle is lost as his yield, so "the field alone" is an offer of no
  units, and the other offers are the field and those units. (Read from
  "an accepted offer ends the battle"; the other reading, units without
  yielding the battle, is open.) A new offer replaces the one before.
- The captor need not answer. A friend who holds him sees the offer above
  his orders box and may Accept, Refuse, Ask for more (tick boxes: what was
  offered and the enemy units his side has seen; nothing else), or send his
  orders and fight on. An answered offer is off the table.
- **A counter binds the captor:** if the captive's next offer gives all
  that was asked, the deal is struck at once. It stands for the turn it is
  made and one more (`PARLEY.COUNTER_LASTS`). The captive sees it with
  those units ticked ready.
- A deal: the battle ends ("enemy commander bargained"), he is free, each
  unit given goes with its officer ('given up'), and a unit with no officer
  starts its count toward one again. The field alone costs no unit.
- Held, he cannot yield by his own word (ruled the same day): `{ surrender }`
  while held is read as no orders, in the engine, and the button is gone.
- Everything goes through `submitOrders` as `{ offer }` and `{ answer }`,
  neither of which is a side's orders for the turn. A battle saved with the
  old `{ bargain }` still plays back.
- **Fog:** the captor's screen names only the units offered and the units
  his side has seen; he may ask only for those (refused otherwise). A
  page waiting on the turn, or at the table, looks again when an offer or an
  answer comes.

**The computer as captor (`opponent/captor.js`).** One roll for each offer,
from a stream seeded by the battle's seed and the offer's number, so the
same battle always gets the same answer (and it is in the log besides). It
accepts with chance `0.08 + 1.0 × (men offered / its own men at the start)
+ 0.35 × (share of its own men dead, fled or broken)`, held between 5% and
70%. A roll that misses by under 0.25 asks for more: what was offered and
the strongest of his units it has seen; a wider miss is refused. It counts
a unit it has never seen as one of the average size of those it has. So the
field alone, from a captor that has lost no one, is an 8% chance; a captor
that has bled will take less; it is never a sure thing.

**At the end, held, no deal (ruled the same day).** "A commander of none":
he goes free and alive; every officer leaves his company (those who sat the
battle out too, kept on the roll of the fallen as 'left') and every unit's
count toward an officer starts again; his name, faction and battles go on,
and he may muster again with no officer at all, not even a new veteran.
It is `heldWhenTheBattleEnds` in `commander.js` and `commanderOfNone` in
`company.js`. The old price (his best unit) and the fate 'lost' are gone:
the only total loss is death in the fighting.

**His officers run their own units (ruling 1).** As each player turn opens
while he is held (`ownCommand`): the bold go at the enemy if their side can
see one, else carry on; the steady carry on with the order they have; the
cautious halt and hold; a unit with no officer holds where it stands. Each
decision is an event (`ownCommand`) his own side is told of, once, when it
changes. Over nature stands loyalty: **loyalty does not exist yet**; an
officer may carry `loyalty`, 0 to 100, and one without it is 50, neutral
(`loyaltyOf`), so today every officer goes by his nature. When loyalty is
built it plugs in there, on the officer the company gives the unit
(`musterOfficers`). At 70 or over he goes for the unit holding his
Commander, whatever his nature, and if his men are shaken they take 15
morale of heart, once; at 30 or under, 3% of his men desert each ten
minutes his Commander is held (an event, `deserted`, his side is told of;
deserters are counted among the fallen in the tally). A unit with no
officer is neutral. When he is free it all stops: his units keep what they
were doing until he orders them. Nothing of it happens in a battle in which
no Commander is held (tested; `npm run balance` unchanged).

**What a held Commander sees (ruling 3).** "The captors' point of view" is
taken as **what the unit holding him can see and takes part in**, not his
captors' whole side's knowledge. His map and Army tab: his own units in
that unit's sight, with where they are and about how many men (no morale,
no orders); the rest named, with their officer, and "out of your sight";
the enemy as that unit sees it now, nothing his side knew before or has
learned since; the units he lost before he was taken, and those he can see
lying where they fell. His dispatch for a turn he was held all through
opens "You are held by ... at ...: this is what could be seen and heard
from where you sit", and tells only events every unit of which was in that
unit's sight at the turn's end, the verdict, ground changing hands, and
what befell him. A turn in which he was taken he spent with his army, and
hears of as before. Free again, or the battle over, he has his side's view.
He cannot have orders read back while held.

**Riding with another unit (ruling 6).** "I ride with the horse",
"commander to the companions", "ride with the spears", or "Ride with them"
on a unit's card (shown only where it is allowed): within one tile of the
unit he is with (the eight round it), not broken, not while held. Read by
the grammar, never the AI; the read-back is "You: ride with Horse", or why
not ("Companions are 6 tiles (about 150 m) from Spears, whom you ride
with: you can ride over only to a unit beside them..."). It goes through
`submitOrders` and is an event (`commanderRode`) only his side hears of.

**Measured** (`node src/harness/captive-league.js`): 3000 battles of the
four factions against each other on every map, each battle with a seed of
its own; red sends everyone in every turn, blue is the computer.
- Red's Commander was taken in 131 (1 in 23).
- Offering (the field alone first, then the field and his weakest unit,
  one more each turn; meeting any counter he can): 240 offers, 1.8 a
  captivity; 38% of offers accepted; 70% of captivities ended in a deal
  (31 for the field alone, 61 with units, 94 units given in all); 46
  counters, 29 met. 21 got free when their captors broke; 18 (14%) were
  still held when the battle was lost and went home commanders of none.
- Waiting, no offers: 75 of 131 (57%) went home commanders of none; 55 got
  free when their captors broke; 1 was freed by his army's victory.
- How his army fares with its officers running their own units: of
  captivities with no deal, the army won 33 of 131 (25%), against 35 of
  129 (27%) on the same seeds with the code before this change, where
  units carried on with their orders. (A new Commander's units but the
  elite have no officer, and now hold where they stand.) The two runs
  differ by two captivities because the computer's own Commander is
  sometimes taken first, and its officers now run its units.

**Guessed at:**
- That every deal yields the field (above).
- That a counter binds the captor for a turn; the other reading is that a
  captive who meets it must still wait for an acceptance.
- "Captors' point of view" as the one unit holding him, not the whole
  enemy side.
- The computer's rule and its numbers, and that it answers at once.
- "Rallies if it is shaken" as a shaken unit taking heart, not a broken
  unit rallying.
- The friend's page polls for offers every 30 seconds while at the table.

**For Zach:**
1. Should a deal be able to keep the battle going (units given without
   yielding the field)?
2. Is "the captors' point of view" the unit holding him, or everything his
   captors' side knows?
3. Is 70% of captivities ending in a deal, for a captive who keeps
   offering, risky enough? The field alone from an unhurt computer is 8%.
4. Should the computer, as a captive, make offers of its own? (Today its
   Commander, when a player takes him, waits.)
5. Should deserters count as fallen, as fled, or as a count of their own?
6. A commander of none musters with no veteran at all: is that the intent,
   or should he get the new Commander's one veteran back?

### How loyalty was built (Claude's choices, open to change)

Zach's ruling 9 of November 23 (quoted above: "Earned through glory or
survival. The theme of the game..."). The numbers are in `tables.LOYALTY`;
the rules in `command/officers.js` (`loyaltyMove`, `loyaltyBand`) and
`command/company.js`.

- **Each officer holds one thing dear: glory or survival.** It is his for
  life, drawn when he comes forward, and shown on his card ("lives for
  glory", "looks to his men").
- **Loyalty runs from 0 to 100 and starts at 50.** At 70 and over he is
  loyal; at 30 and under, disaffected; between, neither, and nothing is
  said.
- **Each battle he fights moves it**, by how the battle ended and what it
  was for his own unit:

  | He values | Victory | Draw | Defeat |
  |---|---|---|---|
  | Glory, and his unit fought | +6 | +2 | -3 |
  | Glory, and it never struck a blow | -4 | -3 | -6 |
  | Survival, and it lost 15% or fewer | +6 | +1 | -3 |
  | Survival, and it lost between | +2 | -2 | -5 |
  | Survival, and it lost 35% or more | -5 | -6 | -8 |

  So a bloody victory pleases the one and costs the other; a victory his
  men only watched does the opposite; a defeat costs both. An officer who
  sat the battle out is not moved. His record says, for each battle,
  whether he thought the better or the worse of his Commander for it.
- **A loyal officer:**
  - learns faster: a battle counts as 1.25 toward his next level;
  - holds to his orders: when he loses the thread he carries on with what
    he remembers, whatever his nature;
  - speaks up: he gives counsel even while green;
  - and, when his Commander is taken, goes for the men who hold him (built
    with the negotiation).
- **A disaffected officer:**
  - his men come to a battle in worse heart (10 off their morale as it
    opens);
  - he keeps less of an order (each clause at 0.6 of his usual chance), and
    so goes by his nature more often;
  - and his men desert while his Commander is held.
- Loyalty does not make a loyal officer cleverer or his men braver: the
  gain is in learning, steadiness and counsel.
- From 50 it takes four good battles to win an officer and four bad ones
  to lose him. That pace is a guess.
- Not built: an officer leaving, or refusing an order, for want of
  loyalty; telling the Commander before a battle what an order will cost
  him with each officer.

## Rulings, November 23, 2026 (the captive, again)

Zach, on four questions the negotiation raised:

1. Whether a deal might give units and let him fight on: "No incentive to
   ever do that. Unless you are freed by your troops, they route the unit
   holding you." Every deal yields the field, as built.
2. What a held Commander knows: "The unit holding you and you get
   dispatches from the enemy side. (Makes earning your freedom even worse
   for the captor, you know where everyone they have is)."
3. What he is left with when a battle is lost while he is held: "They get
   whatever is left at the end of the battle. Let's make it so some
   officers can surrender the field as well."
4. Whether the computer, as a captive, should make offers: "Yea it can but
   it does not really matter." Not built.

### How these were built (Claude's choices, open to change)

- **He reads his captors' dispatches.** While he is held, his dispatch for
  a turn is the other side's: everything their side could know of it,
  their own units and all, told in his own names for everyone ("enemy
  swords", "Spears"). His map and Army tab are still only what the unit
  holding him can see. Nothing of his own army reaches him that his
  captors cannot see.
- **Freed, he brings it out.** When the unit holding him breaks and he gets
  away, his side knows where every enemy unit stood as he left: each one
  it cannot see is marked as last seen there, and his units told to
  advance will go for them.
- **He keeps what the battle left.** A Commander held when the battle is
  lost with no deal is let go, alive, and his officers and units fare as
  in any battle. For a day (the build before this ruling) every officer
  left him whatever had come through; that is gone. An army fought to
  nothing still leaves him "a commander of none".
- **His senior officer may yield the field.** While the Commander is held,
  as each player turn opens: if the most experienced officer on the field
  (of a unit not broken) is one who looks to his men (he values survival;
  or, of an officer whose values are not known, he is cautious by nature),
  and half the army's men are dead, fled or broken
  (`tables.LOYALTY.YIELD_LOSSES`), he yields. The battle is lost at once
  and what is left is saved. One who lives for glory fights on. A loyal
  officer does not yield: he is going for the men who hold his Commander.
  So whom a Commander has made his senior officer decides how a captivity
  ends.


### How the twenty factions were built (Claude's choices, open to change)

Builds ruling 2 of November 23 ("I have a doc for factions and elite units
for 20 factions"): every culture in `docs/Context/final_20_cultures_complete.txt`
is now a faction in `src/data/factions.js`, with the doc's elite unit, free,
at the doc's size, and one default army (the computer's army, and a
ready-made choice for a player). The shape of an entry and what
`engine/army/factions.js` exports are as they were; an elite now carries a
`size`, and the army is raised with it. The doc's perks and restrictions
are not built (table below).

**The factions and their elites.** The elite's kit is as near the doc as
the builder's kit allows; the army is bought within the culture's budget.

| Faction | Elite, free (men: kit) | Default army: SP of budget |
|---|---|---|
| Rome | praetorian guard, 80: gladius, heavy armour, big shield, foot | legionaries (professional, gladius), hastati (militia, gladius), velites (levy, javelins): 26 of 30 |
| Macedon | silver shields, 80: spear, heavy armour, medium shield, foot | 2 sarissa foot (professional pikes, no armour), peltasts (professional, javelins): 28 of 30 |
| Sparta | lacedaimonian guards, 40: spear, heavy armour, big shield, foot | hoplites (professional), skirmishers (levy, javelins), helots (levy, spears): 20 of 25 |
| Carthage | sacred band, 100: spear, heavy armour, big shield, foot | numidian horse (militia, javelins), gauls and iberians (militia, swords), slingers (levy): 28 of 32 |
| Kush | golden bows, 80: professional bow, light armour, foot | 2 spearmen (professional), slingers (levy): 26 of 30 |
| Berbers | blue men, 80: heavy javelin, light armour, light shield, horse | riders (tribal, javelins, horse), 2 swordsmen (tribal), slingers (levy): 29 of 30 |
| Sarmatia | iron scale riders, 80: kontos, heavy armour, horse | horse archers, 2 light riders (all tribal, all horse): 24 of 30 |
| Han | yulin guard, 100: dao, heavy armour, foot | crossbows (professional), swords (militia): 16 of 30 |
| Maurya | gaja vahini, 60: mace, heavy armour, foot | bowmen (professional), horsemen (militia), 2 levies: 29 of 30 |
| Silla | hwarang, 80: sword, heavy armour, medium shield, foot | spearmen (professional), archers, levies (militia): 24 of 25 |
| Persia | immortals, 100: spear, medium armour, medium shield, foot | archers (professional, recurve bow), sparabara, spearmen (militia), slingers (levy): 28 of 30 |
| Parthia | savaran, 80: kontos, heavy armour, horse | horse archers (professional, horse bow), light horse (militia, bows), 2 levy spears: 29 of 30 |
| Germania | comitatus, 80: framea, medium armour, foot | warriors, axemen, spearmen (framea), skirmishers (all tribal): 27 of 30 |
| Thrace | peltast guard, 60: heavy javelin, light armour, light shield, foot | 2 rhomphaia men, javelin men, spearmen (all tribal, no armour above light): 28 of 30 |
| Samnium | sacred spring warriors, 80: gladius, medium armour, big shield, foot | swordsmen (militia), veterans (professional), slingers (levy): 25 of 26 |
| Tibet | snow lion guard, 80: two-handed spear, medium armour, foot | pikemen (professional), 2 spearmen (militia): 25 of 25 |
| Mongolia | eternal sky riders, 100: professional bow, medium armour, horse | horse archers, 2 armoured riders (all tribal, all horse): 28 of 30 |
| Celts | fianna, 80: longsword, medium armour, medium shield, foot | warriors (tribal), horsemen (tribal), slingers, 2 levies: 30 of 30 |
| Bactria | indo hellenic guard, 80: sarissa, heavy armour, foot | cataphracts (professional, kontos), archers (militia), peltasts (levy): 25 of 30 |
| Yayoi | yamatai warriors, 80: spear, medium armour, medium shield, foot | spearmen (militia), clansmen (professional), archers (militia): 25 of 30 |

**The four that existed, against the doc.** Macedon's elite was the
Companions (horse); the doc's is the Silver Shields (80 phalangites), on
foot, now built (the design doc's "fighting-age elite regulars"). Rome's
praetorians are renamed "praetorian guard", as the doc names them; kit
unchanged. Sarmatia's Iron Scale Riders now carry the kontos the doc gives
them (they had swords, because the builder let only Persia and Parthia
field it). Han's Yulin guard are 100 men, as the doc says, and carry no
shield (the doc names none; they had a medium shield). Every elite's size
is now the doc's: Sparta 40, Thrace and Maurya 60, Carthage, Han, Persia
and Mongolia 100, the rest 80.

**Stand-ins: kit the doc names that the builder does not have.** No combat
rule was added or changed; each is the nearest kit the engine has.
- **One weapon each.** A unit carries one weapon here, so the doc's second
  weapon is dropped: the Iron Scale Riders' composite bows, the Hwarang's
  composite bows, the Yamatai Warriors' bows, the Immortals' akinakes, the
  Peltast Guard's curved swords, the Sacred Spring Warriors' javelins, the
  Comitatus' pattern-welded swords and round shields (the framea takes both
  hands in the builder), the Yulin guard's jian.
- **Elephants.** None in the game. Maurya's Gaja Vahini (60 men and 6
  elephants) are heavily armoured foot with maces: slow and crushing. As
  heavy horse they rode ahead of the line and were cut off (the faction won
  about one battle in four; on foot, about half). Carthage's war elephants
  are not represented at all.
- **Mixed units.** The doc's "100 elite mixed troops" (Sacred Band), "mixed
  cavalry/infantry" (Yulin guard), "40 cataphracts + 40 horse archers"
  (Savaran) and "fusion warriors" (Indo-Hellenic Guard) are one kind each:
  heavy spearmen; swordsmen on foot; kontos-armed heavy horse; armoured
  sarissa phalangites.
- **Silver Shields** take the spear and keep their shields (a sarissa takes
  both hands); they cannot change weapons in battle. "Bronze armour" is
  heavy armour.
- **Blue Men**: "light spears" from horseback. A spear cannot be used
  mounted in the builder, so the heavy javelin (with the light javelin they
  won one battle in five).
- **Golden Bows**: the six-foot Nubian bow is the professional bow; **Eternal
  Sky Riders**: composite bows are the professional bow (the builder's
  composite bows are Greek and Parthian).
- **Weapons named for another people**: the Samnites' gladii are the
  builder's `roman_gladius`; the Bactrians' phalanx gear is the
  `macedonian_sarissa`; the Sarmatian and Bactrian lance is the
  `persian_kontos`.
- **Armour**: scale, lamellar, cuirass, mail and hide are mapped to light,
  medium or heavy: "light mail" (Fianna) and "yak-hide" (Snow Lion Guard)
  medium; "scale armour" (Immortals) medium; leather light.
- **Horse-archer elites** (the Eternal Sky Riders) are raised at the doc's
  100; bought horse archers are fewer (`HORSE_ARCHER_NUMBERS`), and the
  elite is not.
- Unit names in the default armies are plain words for what they carry
  ("velites", "sparabara", "numidian horse" name kit, not rules).

**Added to the builder's culture tables** (`engine/army/data.js`):
- Budgets for the eleven new cultures: 30, except Silla and Tibet 25 ("begin
  with 25 SP instead of 30") and Samnium 26 ("only 26 SP"). Carthage's 32
  and Sparta's 25 were there (Sparta's 25 is from the old data; the doc
  gives Sparta no number).
- Tribal warriors: the Mongols (pre-Genghis tribes, a confederation as the
  Sarmatians and Berbers are here).
- Horse cultures (cheaper horses): the Mongols, with the doc's other steppe
  peoples, Sarmatia and Parthia.
- Weapons: `roman_gladius` for the Samnites; `macedonian_sarissa` for the
  Bactrians; `persian_kontos` for the Sarmatians and Bactrians.
- Culture names follow the builder where it had one ("Han Dynasty",
  "Achaemenid Persian", "Germanic Tribes"), the doc's otherwise ("Mauryan
  Empire", "Pre-Genghis Mongolia", "Yayoi Period Japan").

**Officers' names**: twelve given names for each of the thirteen new
cultures in `src/data/officers.js` (Carthage, Kush, the Berbers, Sarmatia,
Han, Maurya, Silla, Thrace, Samnium, Tibet, Mongolia, Bactria, Yayoi), no
two alike in a list, given names only. Many are names real men bore (kings
of Kush and Thrace, Bactrian kings); none is a famous man's full name.

**The doc's perks and restrictions.** None was built. What the builder
already does, what only the default army keeps to (nothing stops a player
breaking it, once he buys his own), and what is not built at all. No supply
trains, siege engineers, fortifications or campaigns of conquest exist yet,
so most adaptation perks have nothing to act on.

| Faction | The builder enforces | The default army keeps to, not enforced | Not built |
|---|---|---|---|
| Rome | pilum and plumbatae are Roman; the gladius Roman and Samnite | at least half heavy foot (3 of 4) | engineering; professional discipline; veteran auxiliaries; units without officers waver faster |
| Macedon | sarissa, xiphos, Greek bow are Macedonian | no militia (all professional) | 10-battle veteran Silver Shields; sarissa or spear in battle; companion integration; higher unit costs |
| Sparta | budget 25 (old data) | no mercenaries | fight on to 50% losses; better perioeci; allied Greeks; supply staff +2 |
| Carthage | merchant wealth: 32 SP | at most 2 SP of professionals (none) | war elephants; mercenaries mid-battle; hired men break first |
| Kush | | no heavy foot | desert mastery; archer and horse together; Forgers of Meroë |
| Berbers | tribal warriors | | desert navigation; small-unit bonuses; master raiders; slowed in forest and swamp |
| Sarmatia | tribal warriors; cheaper horses; kontos | no foot; all horse | switch lance and bow; feigned retreat; unlock a unit from each defeated culture |
| Han | crossbows are Han only | spends no more than 28, leaving 2 for administrators (spends 16) | cloud ladders and catapults; units 20% larger; assimilation; administrators and losing them |
| Maurya | | three kinds of unit at least | elephants that break formations; wootz steel; diplomatic gifts; may not pursue the routed |
| Silla | budget 25 | | veteran leadership from the first battle; mountain bonuses; treaties with the defeated; 10 SP for allies only |
| Persia | recurve bow, akinakes, kontos | | supply train replaced; better support staff; satrap troops; satrap and reorganising penalties |
| Parthia | cheaper horses; horse bow, kontos | at least 10 SP of levy (10); at least half horse | plains bonus; Parthian shot; feudal levies |
| Germania | tribal warriors; framea, throwing axe, war scythe | no siege engineers (none exist) | warband never breaks; forest mobility; champions; champion integration; no complex formations |
| Thrace | tribal warriors; rhomphaia is Thracian only | nothing heavier than light armour and shields | rhomphaia for any foot; hill defence; veterans from the start; cultural crossroads; no mercenaries |
| Samnium | budget 26; gladius | no siege engineers | guerrilla bonuses; break at 30% and 40%; capture kit in battle |
| Tibet | budget 25 | | no cold or mountain penalties; militia as veterans; sanctuary; mercenaries 25% cheaper |
| Mongolia | tribal warriors; cheaper horses | all horse | full accuracy at speed; endurance; units 20% larger; captured specialists; no free supply train |
| Celts | tribal warriors; longsword, champion's sword | no professional archers | fear from ambushes; flanking bonuses; woodland mobility; single combat; no mercy |
| Bactria | sarissa, kontos | heavy foot no more than 30% (the guard, 1 of 4) | fusion army as professionals; noble horse on flanks; synthesis warfare; supply lines |
| Yayoi | | at most one horse unit (none); light and medium armour only | archer and spear bonuses; rapid fortification; cultural exchange |

**How the armies were set.** The first armies, written from the doc, were
far apart: in a first league Carthage won 88% and Macedon 84%, Kush 1% and
Samnium 10%. Each faction was given a pool of plain, legal units in its
own kit (kept to the restrictions in the table, with no more than two of
a kind, no more than two missile units, and the faction's own troops in
it: crossbows for Han, pikes for Macedon), and in three rounds the army
nearest to winning half its battles against the rest of the field was
kept (each candidate played every other faction, both ways round, on two
maps). A last pass by hand on the six still outside 35 to 65%. Findings:
- **Not every army spends its budget**, as before. Han's crossbows and 100
  heavy swordsmen were too strong with anything more than two units (16 of
  30 SP); Macedon's pikes win with no armour on.
- **A mounted elite in a mostly foot army loses**: it rides ahead and is
  cut off (Maurya, the Berbers). In an army all on horse (Sarmatia,
  Mongolia, Parthia) it does not.
- **Light horse with javelins is weak** for its price for a people who pay
  full price for horses; the Berbers win most on foot.

**Measured** (`node src/harness/faction-league.js --seeds 10 --maps
crownhill,thornwood`): all twenty factions, every pairing both ways round,
10 seeds, on Crownhill and Thornwood (one map the armies were set on and
one they were not), 7,600 battles, the computer on both sides, each with a
Commander riding with his elite. **Every battle ended**; average 13.7
player turns, 164 battle minutes.

| Faction | Won | Lost |
|---|---|---|
| Persia | 64% | 36% |
| Samnium | 57% | 43% |
| Han | 56% | 44% |
| Bactria | 56% | 44% |
| Carthage | 55% | 45% |
| Sparta | 53% | 47% |
| Silla | 53% | 48% |
| Macedon | 52% | 48% |
| Yayoi | 51% | 49% |
| Thrace | 50% | 50% |
| Sarmatia | 50% | 50% |
| Germania | 50% | 50% |
| Celts | 49% | 51% |
| Parthia | 48% | 53% |
| Maurya | 46% | 54% |
| Rome | 45% | 55% |
| Kush | 44% | 56% |
| Tibet | 43% | 57% |
| Mongolia | 43% | 58% |
| Berbers | 38% | 62% |

No draws. **No faction wins or loses more than 65% of its battles**
(before the adjustment: Han 70%, Macedon 68%; Tibet, Kush and the Berbers
lost 74 to 76%). **51 of the 190 pairings are worse than 75/25**: with
twenty armies this different, many are matchups. The worst:
Sparta beat Mongolia in all 40; Parthia beat Rome, Yayoi the Berbers and
Mongolia Samnium 98 to 3; horse armies beat Han 95 to 5 (Sarmatia,
Parthia, Mongolia: the crossbows cannot catch them); Persia beat the
Berbers 95 to 5, Bactria beat Mongolia 95 to 5. The whole list is the
league's output. Commanders: 15,200 on the field, taken in 1 battle in 41,
killed in 1 in 362; the Commander's dice are seeded from the battle's seed
alone (20 seeds here), so read nothing into the deaths. Combat was not
retuned: `npm run balance` is unchanged.

**The soak** plays every faction as red on every map, each time against a
different enemy, so each is blue as often (240 battles, each with a seed
of its own), instead of every pairing on every map (4,560 with twenty
factions). All end. The league plays them all.

**Guessed.**
- "Its size where the doc gives one" was read as the elite's men on the
  field. The Q6 ruling had one elite size (80); the other reading keeps 80
  for all and treats the doc's numbers as flavour.
- Where the doc's restrictions are cheap to honour the default armies keep
  them (Sarmatia and Mongolia all on horse, Macedon no militia, Yayoi no
  horse). Read as the doc's intent for these armies, though not built as
  rules.
- The Mongols as tribal (cheaper, steadier warriors) and as a horse
  culture: the doc calls them a confederation and "100% mounted" but does
  not say tribal.
- Han's "+2 administrator SP" was read as leaving 2 SP unspent.
- Unit names: the doc's elite names, shortened where a player would not
  say them ("golden bows" for Children of the Golden Bow, "savaran",
  "hwarang", "comitatus").

**Open, for Zach.**
1. Elite sizes: the doc's 40 to 100, or one size for all (Q6)?
2. Elephants (Maurya, Carthage, and the doc's Bactrian perk): a kind of unit
   of their own, or the stand-in (heavy foot with maces) for now?
3. Should a unit carry a second weapon (bow and lance, spear and sword), as
   so many of the doc's elites do?
4. Which restrictions should the builder enforce when a player buys his own
   army? The cheap ones are counts (all horse, at most one horse unit,
   half heavy foot, no militia); they would stop a Sarmatian buying foot.
5. Which perks come first? Most need things not built yet (supply trains,
   siege engineers, fortifications, the campaign between battles).
6. Pairings: 51 of 190 are worse than 75/25 between two computer
   commanders. Is a lopsided matchup acceptable (Han's crossbows against
   horse armies), so long as no faction is weak overall?
7. The Berbers have no horse-culture discount; the doc does not give them
   one, but their elite is "desert cavalry". Should they?

### How the roster, captured units, officer transfers and unit names were built (Claude's choices, open to change)

Builds rulings 2 and 3 of November 23 (the army, and veterans): "You don't
have to deploy every unit every game. But you cannot field an army over the
supply threshold. Additional units from capture and other avenues exist. You
can transfer officers." and "You can name units after they get an officer."
The code: `src/web/roster.js` (new), `command/company.js` (`musterOfficers`'
`benched`, `handOver`, `takeIn`, `moveOfficer`, `renameUnit`),
`army/standard.js` (`kitPrice`, units taken and former names in
`standardUnits`), `web/battles.js` (`muster`, `join`, `musterArmies`,
`leadSide`, `setArmy`, `settle`, and `whoMarches`, `transfer`, `nameUnit`,
`capturesOf`), `web/commanders.js` (`setRoster`, the view's `roster`), the
muster form, the army screen and Your officers. The one number is
`tables.LOYALTY.CAPTURED`.

**The roster (A).**
- Everything he owns: the units he bought (or his faction's usual army),
  the units that came to him otherwise (`commander.gained`, each with `how`
  it came), and his elite.
- **The loophole is closed by what he buys:** everything bought must fit the
  budget together, at home or not, as buying always was. Only units that came
  otherwise (capture) take the roster beyond it. (The suggestion in the
  brief, taken as it was.)
- **What marches may cost no more than the budget**: a bought unit at its
  price, a captured one at the builder's price for its kit whoever forged it
  (an elite priced as veteran mercenaries, as a faction's elite is checked),
  horses at the captor's culture's price. The elite always marches, free.
  The elite may march alone.
- **A unit at home** keeps everything and takes no part: no battle is
  counted for it or its officer, and its officer is not lent to another unit
  (`benched` in `musterOfficers`; an officer whose unit was dismissed is still
  lent, as before). A wounded officer at home is fit again after the battle,
  as one who sat a battle out always was.
- **Who marches** is kept with the Commander (`commander.marching`): the
  muster and the friend who joins use last time's choice, the first time
  everything bought. A unit just bought joins it; a unit taken from the enemy
  waits at home until chosen. Should a change of army put the choice over
  the budget, taken units stay home, the last taken first.
- **The muster form**: under the army line, a folded "Who marches" showing
  the units marching and the supply spent and left; open, a tap on a unit
  leaves it home or brings it, and the elite is shown fixed. Over the budget
  the line turns red and the server refuses with the cost; one tap still
  musters for a player who changes nothing. (The friend's "Who leads?"
  screen marches last time's choice; it has no chooser of its own.)
- His faction's usual army, marched whole and with no unit named, is
  mustered exactly as before (tested equal); otherwise it is fielded as a
  bought list.

**Captured units (B).**
- A unit given in a deal (`'given up'`) between two players' Commanders goes
  to the captor's roster as `how: 'captured'`: its kit as it was raised (so
  kit his faction cannot buy, Roman gladii in a Macedonian army), its men
  (an elite keeps its faction's size), its culture, its veterancy and
  training with this battle in them, its officer (his experience, record,
  nature and what he holds dear his own, this battle added) and whom it was
  taken from. A name he already uses gives it the next free one by the
  existing rule, and it still answers to its old name.
- **The captured officer's loyalty is 15** (`LOYALTY.CAPTURED`, under
  DISLOYAL 30), whatever it was. Loyalty is built since this was asked for,
  so it bites at once: his men start a battle in worse heart, he is likelier
  to lose the thread of an order, and they desert while his new Commander is
  held. His card says "Given to you by Commander ... in a deal for his own
  freedom. He has every reason to hate you."
- **Given units leave the giver's roster, to a player or to the computer.**
  Before, a unit given was raised again from nothing next battle; now it is
  gone (a usual army missing a unit becomes his own list). His elite, given,
  is raised again: it is his faction's. A unit given whose officer was killed
  in the same battle is gone too (`given` on its fate; before, it stayed).
- **Nothing is captured from or by the computer**: it keeps no roster. A
  Commander with no faction (from before factions) neither captures nor
  loses roster units.
- **Other avenues**: `AVENUES` in `roster.js` names how a unit may come
  (only `captured`), and `addToRoster(commander, unit, how)` takes one in.
  Nothing else is built.

**Transferring officers (C).** On Your officers, "Move him to other men"
under each officer opens a list of his other units: "To the velites, who
have no officer" or "To the hastati, in place of Tullus" (the two change
places). Only between battles (409 while the army is in the field). His
experience, record and loyalty go with him; each unit's veterancy and
training stay. A unit left with no officer finds one in its ranks by the
existing rule. Stripping the elite of its officer is allowed.

**Naming a unit (D).**
- On the army screen, "Name them" on a unit (the elite too) that has an
  officer; kept at once, between battles only, and not while army changes
  are unsaved.
- **The rules** (`nameRefusal`, judged on the server): one to three words of
  plain letters, 3 to 24 characters in all, each word two letters or more;
  kept in lower case with single spaces and no leading "the" (every unit
  name is shown in sentence case, and the order reader takes no account of
  case: "The Iron Wolves" is kept as "iron wolves" and shown "Iron wolves").
  No word the order reader takes for something else: everyone, all, army,
  the enemy, the sides, the order words, directions, pronouns, "and" and
  "then" and the like. No word for a kind of troops: the order reader's
  (horse, archers, foot...), the roles (spearmen, infantry, cavalry...), the
  names the game gives kit (spears, swords, slingers...). No name the game
  gives any unit of any faction (legionaries, silver shields...). No place on
  any field, and no word for a kind of ground (hill, ford, bridge, road...).
  Different from every other unit he owns. Each refusal says which rule.
- **What carries the name:** his company (`units` and the officer's
  `leads`), his bought army or his captured units (or the elite's own name),
  what marches, and every battle mustered after it (the unit's id and
  aliases, so the saved battle replays under it). Battles before keep the
  name the unit bore then, as an officer's record does: changing a saved
  battle would break its replay. A rename is refused while the army is in
  the field, so no battle is between names.
- **It still answers to what it was called before** (`formerly`), where
  nothing else on the field answers to that: no other unit's name, that name
  without its number, or another unit's former name.
- A unit he named keeps its name through a change of kit; the server takes
  `named` only from the army it keeps, never from the browser.
- **Names are not yet moderated.** They reach other players' screens (a
  captured unit, the enemy's dispatches) and always go through `esc()`.

**Measured.** `npm run balance` unchanged. 15 new API tests
(`tests/roster.test.js`) and a phone test in the browser; battles and
Commanders saved by the code before this change (`tests/fixtures/
before-roster`, made with main as it was) load, replay to the same state and
go on.

**Guessed at.**
- That units given to the computer leave the giver's roster too (the other
  reading: only those that go to a player).
- That a captured unit waits at home until chosen, and a newly bought one
  marches.
- Captured officer loyalty 15; captured units priced at the captor's horse
  price.
- That the elite may march alone, and may be named, and when given is raised
  again for its faction under its own name.
- Names kept lower case; "the" dropped from the front.

**For Zach.**
1. Units given to the computer: gone from the roster (built), or raised
   again as before?
2. Should a captured unit's price to march be its kit's price (built), more
   (a premium for kit the faction cannot forge), or less?
3. Is 15 right for a captured officer's loyalty, and should anything win him
   over faster than battles do?
4. Should the friend's "Who leads?" screen let him choose who marches, or is
   last time's choice enough?
5. Names: is the list of refused words right, and should names be moderated
   before they reach another player?
6. A Commander whose elite is given in a deal: raised again from nothing
   (built), or does he lose his elite?

### How the Commander's point of view and messengers were built (Claude's choices, open to change)

Built from the rulings of November 23 ("POV is limited to what the
commander can see ... Commands take longer to reach troops farther away
... you are delayed in hearing back from distant troops ... maybe even
troops behind enemy lines can't communicate"; "Go with the proposed
pov/messenger ranges"), to the specification
`docs/design/point-of-view-and-messengers.md`, in its three steps. The
code: `engine/command/messengers.js` (the rider), `engine/battle/battle.js`
(orders on the road), `engine/orchestrator/word.js` (what each Commander
knows, and when), `engine/orchestrator/orchestrator.js` (turns that stop
on news), `web/battles.js` (the tent, the read-back, the dispatch),
`web/public/map.js` and `app.js`, the words in `narrator/words.js`
(`RIDER`). The numbers are `tables.COMMAND`: immediate range 6 tiles, a
rider's pace 10 (move cost) a ten minutes, no rider within 1 tile of an
enemy. Everything applies only to a side with a Commander on the field,
and to the computer's orders when they come marked (below): a battle with
neither runs exactly as before, event for event
(`harness/tests/messengers-unchanged.test.js`), and so does a battle saved
before riders (below, question 5).

**The rider's path.** One search (Dijkstra) over the whole field from the
Commander's tile, at the same cost per tile a unit pays (road 0.5, open 1,
hill and ford 1.5, wood 2, marsh 3, river impassable), gives every unit's
delay at once: the cost over 10, rounded up to whole ten minutes, at least
ten. Within 6 tiles (the eight-way count, as riding with a unit is
counted) it is at once, whatever the ground. "Within 1 of an enemy unit"
is every tile in the 3 by 3 round an enemy he could see: on the field, not
broken, not hidden. He may set out from such a tile and ride into one (the
unit he carries the order to, in a fight), but not on through it. News
comes back by the same search, read the other way. It is cheap: one cost
table per map, a heap of numbers; the soak took 60 s before riders and 59 s
after all three steps (step 1, before the search was made fast, took 66 s).

**Orders on the road** (step 1). `battle.riders`, a queue in battle state
filled by `stepTurn` as orders are given, so a saved battle rebuilds it by
playing back. Each order to a unit beyond the range waits there with the
battle turn it arrives; as each tick opens, those due are given, oldest
first, and only then the new ones. A newer order to a unit arrives no
sooner than the one before it on the road (so an order that would arrive
at once waits for the older one, and is given after it). What an officer
keeps of a deep order, and his loyalty's part in it, is rolled as the
rider arrives. A unit broken or gone by then never gets it. No path: the
order is not sent, and `riderBlocked` says so in the dispatch. Each sent
order is `riderSent` (with its minutes), which only his side hears of. A
unit with an order on the road is not yet "done" for the turn's stop.

**The read-back** says, after each line, "A rider reaches them in about 20
minutes" (or "Riders reach them in 10 to 30 minutes" for several, or "No
rider can get through to Horse: the order is not sent"). It is judged
from where he believes each unit stands and the enemy he knows of, never
the truth: so it may say 20 minutes and the rider find the way shut (the
dispatch then says so). Nothing is said for an order that arrives at
once. If he rides over to another unit in the same orders, the time is
counted from there (within one reading of the orders).

**What he knows** (step 2). `game.word[side]`, filled in by the
orchestrator after every tick. Every ten minutes each of his units sends a
report: where it is, its men, heart and wind, broken or hidden, its
order, and every enemy it can see; and once more as it is destroyed or
leaves the field. A report reaches him when the rider would. The map, the
Army tab, the enemy list, the units the order reader knows by name and
place, and the captor's list of what to ask for are all read from it, so
the browser is sent no more than has reached him. Units within the range
are live (they and what they see); the rest are shown where word last put
them, faded and dashed, with "20 min ago"; an enemy known only by report
is shown at the place and time of that report. He may still order a unit
he last heard of as broken (it may have rallied): the rider finds out,
and the turn never waits on his orders being unreadable.

**The dispatch** tells what reached him in the turn: what he heard at
once, as before, and news by rider grouped by age, newest first, each line
"Word from 20 min ago: ...". The marching of distant units is left out of
it (the map shows where they are). A piece of news about one of his units
comes with that unit's first report sent at or after it; news of the
enemy alone with the report of a unit that saw every enemy in it. The
battle's end, ground changing hands, and what befalls him himself he
knows at once. The verdict tells all, and the replay (only of a finished
battle) shows all, as before.

**Turns that stop on news.** In a battle with a Commander on the field, a
turn stops when news worth stopping for reaches a Commander: a fight,
shooting, a rout, a sighting (an enemy he had no word of, or one come into
his own sight), his orders carried out, a rally; and, as before, ground
changing hands, a Commander taken or freed, the verdict, and a tick in
which no one moved. A side with no Commander (the computer) no longer
stops the turn for itself: otherwise every contact anywhere would stop
the player's turn and tell him something had happened. News more than 200
minutes old does not stop a turn. A turn still ends after an hour.

**Held, and freed.** While he is held no rider reaches him and his ledger
stands still; what he hears is his captors' (as built before: their
side's reports, his map what the unit holding him sees), and the turn
stops for him when it would for his captors. Free again he brings out
where every enemy stood (as `learnFromCaptivity` does for his side), and
his own riders' news starts again from then: what his army did while he
was held is not told again by rider.

**Cut off** (step 3). A unit no rider can reach sends no word: it is
shown where it last was, with "Cut off. No word of them since 1 h 10 min
into the battle", and a cross on the map. He is told once when a unit is
cut off and once when riders get through again (`cutOff`, `inTouch`, only
his side hears of them). Guessed: that he knows at once his riders cannot
get through; the other reading is that he notices only when word stops
coming. It fights on with the orders it has; an order already on the road
to it when it was cut off still arrives.

**The computer** (step 3). It has no Commander on the field. Its orders,
in the app, come marked as from a command post (`byCommandPost`, in the
order log, so saved battles replay them, and a battle saved before replays
as played), and go by rider by the same rule from its best unit (best
quality, then most men, not broken). Its knowledge is not delayed: it
plans from everything its side has seen. That is its next step.

**Measured** (`node src/harness/messenger-league.js`; 400 battles, each
with its own seed, the twenty factions in turn on every map; red is the
player with his Commander on the field with his elite and officers as a
new Commander has them; blue the computer). Red played two ways: as the
planner plays (the nearest thing to a thinking player the harness has),
and sending everyone in every turn. "Planner, on word" is the planner
told of the enemy only what has reached his Commander. Red's wins, before
the change and after each step, on the same seeds:

| | before | step 1 | step 2 | step 3 |
|---|---|---|---|---|
| Planner | 53% (210) | 52% (209) | 52% (209) | 51% (205) |
| Planner, on word | | | 52% (208) | 51% (205) |
| Everyone in | 43% (170) | 43% (171) | 44% (174) | 44% (177) |
| Player turns (planner) | 15.1 | 15.1 | 14.6 | 14.5 |
| Battle minutes (planner) | 230 | 231 | 232 | 230 |

- Orders: 85% arrive at once (an army forms up within 6 tiles of its
  Commander, and mostly stays near him); 12% go by rider; 2 to 4% cannot
  be sent. By rider: half take 10 minutes, three in four 20 or less; the
  longest an hour (10 min: 1414, 20: 657, 30: 292, 40: 182, 50: 43, 60: 8,
  planner, step 3).
- Cut off: some unit of red's was cut off at some point in 35% of battles
  (planner; 41% sending everyone in), 2 to 3% of unit-turns; mostly a
  unit in a fight with the enemy round it, or the Commander's own unit
  pressed.
- The computer's orders: about 2,000 by rider over the 400 battles,
  median 10 minutes, the longest 50; 300 not sent.
- So far the player is not clearly weaker: the planner's win rate fell 2
  points over the three steps, inside the noise of 400 battles, and the
  side that sends everyone in did no worse. The planner reads its own
  units as they stand even "on word", so a real player, who sees his far
  units late, will feel it more than this shows.

**Guessed at:**
- The path rule above (the 3 by 3 round an enemy; hidden enemies do not
  block; ride into a fight but not through it).
- That the computer, with no Commander, no longer stops a turn for
  itself in a battle with one.
- Grouping late news by age in the dispatch, and leaving out its marching.
- That reports carry morale, wind and the unit's order: what an officer
  would send back. (Reports saying more as an officer rises is not built.)

**For Zach:**
1. Should a turn stop for the computer's own news, as it did? (It now
   stops only for the player's, so that the turn's length tells him
   nothing he has not heard.)
2. Should he know at once that a unit is cut off, or only notice when no
   word comes?
3. Should an order already on the road still reach a unit cut off after
   it left?
4. Armies form up inside the immediate range, so riders matter only once
   a battle spreads. Is 6 tiles right, given that?
5. Battles saved before this was built play back, and go on, without
   riders: the server marks each battle it saves as played with them
   (`riders`), and one without the mark is rebuilt with
   `spec.messengers: false`. Should those battles take up riders from
   their next turn instead?

## Rulings, November 23, 2026 (riders, and the balance of armies)

Zach, on four questions the messengers raised:

1. Whether an immediate range of 6 tiles is right: "For now it does, we
   can manage that later. It's going to be part of the challenge of the
   game."
2. Whether he is told at once that a unit is cut off, or notices only when
   word stops coming: "Notice when no word comes back. The lost legions in
   the tuetoberg forest."
3. Whether an order already on the road still reaches a unit cut off
   afterwards: "Yes but no word returns."
4. Whether a turn should stop for the computer's own news: "No the game
   keeps going. This is true for two human players as well. If one player
   gives move command for a march taking 3 turns don't notify that
   commander for 3 turns unless the units spot the enemy. If the other
   command moves 1 turn of movement at a time that is fine... both would
   only be notified when there are commands to give or things happen to
   them. The asymmetry is great because it allows for a better experience
   and does not pass along additional knowledge to either side."

Zach, on the army balance study (`docs/design/army-balance.md`):

1. Take Recommendation A (the knife for missile troops, a volley's lesser
   shock, steadier levy and militia, the sling's and the horse's price):
   "Yes".
2. Veterans that fight a little better and die less, with the computer's
   army matching the player's average veterancy up to seasoned: "Yes".
3. Whether Recommendation B (a muster roll for each faction, with a core,
   support, and prices that rise on repeats) is the direction: "In some
   ways it makes sense but is not as fun. The balance needs to come from
   the units themselves and the combination of weapons and armor. I would
   recommend looking at giving disadvantages in other places to offset the
   balance issues. Some units should be best but can then cost more. It
   should have a grounding in history so I am not rejecting B just changing
   it to be what was historically reasonable. You can afford to make an
   army of slingers because they were lightly armored and fell to heavy
   infantry in most cases. Rome conquered the world with heavy infantry but
   in many cases was bested and decimated by other infantry types."
4. On the smaller questions (an all-levy army left at a third of its
   battles, the war spear's price, the usual armies picked again, training
   and veterancy together): "See answer to 3, pull more levers and
   rebalance in a way to keeps the fun army building ideas alive."

### How the riders rulings were built (Claude's choices, open to change)

Built from Zach's four answers of November 23 to the questions above (the
immediate range stays; he notices when no word comes; an order on the road
still arrives and no word returns; the game keeps going, and each
Commander is notified only when there are commands to give or things
happen to him). The code: `engine/orchestrator/orchestrator.js` ("Asked
when wanted": `wantedNow`, `nothingToDo`, `waitingOn`, `game.wanted`,
`game.calls`, `game.askedAt`), `engine/orchestrator/word.js` (`overdue`,
`back`, `blocked`), `web/battles.js` (who is waited on, the dispatch, the
tent), `web/public/app.js` and `map.js`, the words in `narrator/words.js`
(`RIDER.noWord`, `wordAgain`, `carryingOut`). The numbers are in
`tables.COMMAND` (`OVERDUE` 2, `QUIET` 6, `LONGEST` 36, in ten minutes)
and `tables.DAY.MINUTES` (600).

**1. The immediate range.** Unchanged: 6 tiles.

**2. He notices; he is not told.** No `cutOff` or `inTouch` event, and
his ledger's `cutOff` stays false. Each unit's last word is judged against
what he could expect: a report should be no older than a rider's ride from
where he last heard the unit was, to where he is, round the enemy he knows
of (the same search the read-back uses, on his ledger, never the truth),
plus 20 minutes of slack. Past that the unit is `overdue`: the Army tab
says "By rider: no word of them since 2 h 10 min into the battle. This is
where they last were", with a "no word" flag; the map draws the cross that
used to mean cut off, and labels it "no word". A unit cut off, one
destroyed where no word of it could come, and one merely far off on ground
he did not know was blocked all look the same. When word comes again it
just arrives; the dispatch adds "Word has come from the hastati again".
Nothing announces either change, and neither stops the battle.
- *The read-back* was already judged from his ledger: it never says a unit
  is cut off unless the enemy he knows of shuts the way.
- *An order no rider can carry* used to be told at once ("no rider could
  get through"), which told him the unit was cut off. Now the Army tab
  shows the order on the road for as long as the ride would take as far as
  he knows, and the dispatch tells him the rider could not get through when
  the rider is back: a ride there and back, as he knows the way. Guessed:
  the other reading is that he hears nothing at all of it (no word
  returns); I took a rider who cannot get through to come back and say so.
- Measured (`messenger-league.js`, 400 battles, planner): units marked "no
  word" as red is asked: 1% of unit-turns (210); of those, 49% truly cut
  off, 8% gone from the field, 43% only late (word on its way, or the way
  longer than he knew). With 40 minutes of slack: 43 marks, 23% late, but
  he notices far fewer. I kept 20.

**3. An order on the road still arrives; no word returns.** As built; the
test is "an order already on the road still reaches a unit cut off after
the rider left, but no word comes back from it".

**4. Each Commander is asked only when wanted.** In a battle with a
Commander on the field the battle no longer runs in turns of up to an
hour that every side answers. It runs on until it stops for a side that
is wanted, and only those are asked; the rest are neither told nor waited
for (`waitingOn`). A side is wanted:
- with his army: when news worth stopping for reaches him (a fight,
  shooting, a rout, a sighting, a rally: the stops as built before), or
  his orders are carried out (`ready`, judged by what reached him);
- with his men having nothing left to do (every unit holding, hidden, or
  at its place, by his ledger, and nothing on the road): after an hour.
  Guessed: Zach said "commands to give (his units ... have none)"; asked at
  once and every ten minutes after would be the literal reading, which
  would stop a holding army every tick. The other reading is that a
  holding army waits until something happens to it;
- held: when his captors hear what would stop them (as before), and every
  hour, for he always has an offer to make; offers and answers go on the
  table between stops whatever, as before;
- with no Commander on the field (the computer): as every side was asked
  before, on its own side's news and every hour (`QUIET`). It plans as
  before; only how often it is asked changed (no change in `src/opponent`).
  Guessed: the other reading is that it is asked only when the player is;
- every side: when ground changes hands, when a Commander is taken or
  freed, and when the battle is decided (all of these both sides know);
- no one waits longer than six hours (`LONGEST`), however busy his men:
  a guard so that no battle can run away. 1% of red's turns in the league
  ended that way (a unit fighting on where no word comes back).

*Two players.* A seat not wanted shows "With the army", "Your officers are
carrying out your orders. You will be asked for more when they have done
what you asked, or when something happens to you", and a button to send
new orders. His tent is his ledger as it stands: the last word to reach
him. Nothing says the battle is waiting on the other seat ("Waiting on the
enemy" and "The enemy commander has not answered yet" are gone, for they
would tell him the other was asked). His turn number is his own (how many
times the battle has stopped for him), not the battle's. If he sends
orders unasked they wait, and go out when the battle moves on; they never
make it wait for him. Your guess, which I kept: he may change his mind
unasked. Sending orders that run the battle on to a stop for the other
side answers him "waiting", not "turn ran". The dispatch is written only
to a side the battle stopped for, and covers every stretch since his last
dispatch (`through`, the history length); its heading gives his own reason.

*Against the computer* the server answers for the computer at each of its
own stops in the same request, so a player's request always ends on his
own turn or the verdict (each of the computer's orders is in the log).

*The day.* Turns are now each Commander's own, so the day is counted in
battle time: `DAY.MINUTES` 600, ten hours (forty turns at the fifteen
minutes a turn ran on average before: 230 battle minutes over 15.1 turns).
The tent says "night falls at 10 h". A `turnLimit` asked for (a testing
aid) still counts the battle's stops. Guessed: the other reading is forty
of each Commander's own turns.

*Saved battles.* The server marks each battle it saves as played with the
rulings (`asked: true`); one without the mark is rebuilt with
`spec.everyoneAsked: true`, which plays it, and goes on with it, as
before: every side asked at every stop, a turn within the hour, and a unit
cut off told at once. Tests: a fixture made with the code of main at
ca49eab (`web/tests/fixtures/before-asked`) replays to the same history
and armies; whole event logs of a battle with a Commander, under
`everyoneAsked`, match those of the old code; and a battle with no
Commander on the field runs exactly as before
(`harness/tests/asked-unchanged.test.js`).

**Measured** (`node src/harness/messenger-league.js --battles 400`, the
same seeds; red the player with his Commander, blue the computer; red now
gives orders only when asked, so "player turns" are his own; before, every
turn was both sides'):

| | before | after |
|---|---|---|
| Red's wins, planner | 51% (205) | 51% (204) |
| Red's wins, planner on word | 51% (205) | 51% (204) |
| Red's wins, everyone in | 44% (177) | 43% (172) |
| Player turns (planner) | 14.5 | 12.5 |
| Stops of the battle, either side (planner) | 14.5 | 15.8 |
| Battle minutes (planner) | 230 | 237 |
| Red's wait between his turns (planner) | median 10, 90% 30, longest 60 | median 10, 90% 30, longest 360; over an hour 3% |
| Why red was asked (planner) | contact 50%, fire 14%, stalled 10%, sighting 8%, time 7%, decided 7% | contact 58%, fire 17%, sighting 10%, decided 8%, ready 3%, time 2%, long 1% |

Fewer turns for the player, a few longer waits, and no change in who
wins. The soak still ends every battle; the balance table is unchanged.

**For Zach:**
1. A Commander whose men only hold is asked again after an hour. Should
   a holding army rather wait until something happens to it?
2. An order no rider can carry: told when the rider is back (a ride there
   and back), or never?
3. The computer is asked on its own news and every hour. Fewer would make
   it weaker; it does not stop the player either way.
4. The day: ten hours of battle time. Right?

### How the army balance was built (Claude's choices, open to change)

Builds Zach's answers of November 23 to the army balance study
(`docs/design/army-balance.md`, whose Part 5 has every table): Recommendation A
taken; veterans who fight a little better and die less taken (the engine part
was on the branch already; the app wiring is other work); no muster roll, the
balance to come "from the units themselves and the combination of weapons and
armor", with "more levers".

**A on twenty factions.**
- A faction's elite is checked only for kit its culture may field, not for
  A's rules on what is sold (`buildUnit(pick, culture, { elite: true })`): the
  Peltast Guard's and Blue Men's javelins and the Eternal Sky Riders' medium
  armour stand, as the doc gives them.
- Every javelin or throwing-axe unit in a usual army re-armed: Rome's velites
  (levy, sword, light kit), Macedon's peltasts (professional, basic spear),
  Sparta's skirmishers (levy bows), Germania's skirmishers (levy slingers) and
  axemen (battle axe), Thrace's javelin men (tribal slingers), the Numidian,
  Berber, Celtic and Sarmatian light horse (swords). Then Han, Kush, Mongolia,
  Sarmatia, Bactria and Sparta re-picked by the twenty-factions method
  (`army-study/usual.js repick`).
- The suite's slowness on that branch was a hang, not a loop:
  `web/tests/factions.test.js` mustered illegal usual armies, one test threw
  before closing its server, and the file never exited.

**The levers kept** (each in `tables.js` or `army/data.js`, with its
measurements in the comment):
- **Armour by its weight**: medium 2 SP, heavy 4 (were 1 and 2). Three
  professionals with a 1-SP spear won 74% in light armour, 94% in medium, 98%
  in heavy. After: heavy infantry 99% -> 88% against the usual armies.
- **Heavy armour's wind**: stamina drain 12 a round (was 6; 9 tried). Heavy
  infantry 88% -> 78% against the usual armies, 79% -> 69% against the other
  classic armies; pikes now beat it (54%).
- **The usual armies re-picked** under those two (Germania, Parthia, Yayoi,
  Kush, Samnium, Bactria, Carthage, Maurya). League, 6,080 battles: every
  faction 40% to 59%; 26 of 190 pairings past 75/25 (41 before A, same
  harness and seeds).

**Tried and dropped** (Part 5 has the numbers): heavy foot marching 2 tiles;
pikes keeping the enemy off on open ground and disordered in rough; the
computer playing horse archers as archers (a planner change, reverted);
the basic spear at 2 SP; professional archers with a sword; the pike at 4 SP.
Stopped after three rounds in a row that did not help.

**Measured, not retuned**: the Commander's odds (taken 1 in 24.4 -> 23.5 for
a player who sends everyone in, `captive-league.js`, 2,000 battles; with the
computer's plan on both sides 1 in 40 -> 34 taken, 1 in 450 -> 368 killed,
12,160 Commanders). `VETERANCY.STEPS` unchanged. `npm run balance`: the
mirror ladder as A left it; the duel matrix's heavy infantry row moved with
its wind (against spearmen 29/71, cavalry 2/98).

**Tests.** A's rules had no tests; each now has one whose title reads as the
rule, as do armour's price and wind. Tests that pinned old numbers pin the new
ones. Fingerprints of whole battles (`attack-named-unchanged`,
`messengers-unchanged`, `asked-unchanged`) were retaken, the old values kept in
each header: combat changed on purpose, so the same battles fall out
differently. The riders tests that search seeds 5 to 10 for a battle that stops
for one Commander alone now search to 40.

**Still failing, for Zach**: `roster.test.js` "battles and Commanders saved
before the roster still load, and replay to the same battle" and `asked.test.js`
"battles saved before the riders rulings load, replay to the same battle...".
A battle saved under the old combat replays differently under the new (the
finished one is no longer decided at its last turn). The fixtures are left as
they were.

**Guessed.**
- "The balance needs to come from the units themselves" was read as prices
  and what kit does, not new kinds of unit or new orders. The other reading
  would allow a skirmish rule (missile troops step back from slower foot),
  which is the lever this work most lacks and is a question below.
- "Some units should be best but can then cost more" was read as armour
  (the best protection, now priced), not the professional tier: at the old
  armour prices the tier price barely mattered (pro 8 SP: 92% for heavy
  infantry, as at 7).
- Elites exempt from A's sale rules: read as "the elite is not bought". The
  other reading re-arms the doc's elites to fit A.
- The usual armies keep to the doc's restrictions as before (Parthia's 10 SP
  of levy, Kush's no heavy foot, Yayoi's no horse, all horse for the steppe).

**Open, for Zach.**
1. Professionals in medium armour are now the best buy (three with a basic
   spear: 92-93%). Medium armour at 3 SP (measured 86%), or wait for players?
2. A skirmish rule, so horse archers and slingers can wear heavy infantry
   down as at Carrhae? (Recommended next.)
3. Battles saved under older rules: replay under the rules they were played
   with (a rules version on each saved battle), or under today's?
4. Kush's Golden Bows fight with a knife hand to hand: give the elite a sword?

### How veterans in battle were built (Claude's choices, open to change)

Builds Part 4 of `docs/design/army-balance.md` ("Veterans who fight
better", and "The fairness problem"), taken 2026-11-23 with the computer
matching the player. The engine's part (`tables.VETERANCY.STEPS`: from
green 4, seasoned 8, veteran 13 and legendary 20 battles a man, +0.25,
+0.5, +0.75 and +1 to attack and defence and 5, 10, 15 and 20 in a hundred
fewer of the men a blow would fell) was on the branch already; nothing
passed a unit's veterancy into a battle. The code: `web/battles.js`
(`leadSide`, `matchComputer`), `veterans/veterancy.js` (`veterancyLevel`,
`matchedVeterancy`), `tables.VETERANCY.MATCH_UP_TO`, `narrator/words.js`
(`VETERANCY_WORDS`), `web/commanders.js` (the view's `units[].level`), the
Officers page and the army screen.

**What was built.**
- **Each unit goes in with its own veterancy.** At the muster, and when a
  friend joins with his Commander, each of his units takes its men's
  average experience (`unitsOf`, to the hundredth) as it stands before the
  battle, onto the unit in the battle's spec. So it is saved with the
  battle and replays. A unit at 0 (raised new, or bled to nothing) gets no
  `veterancy` at all, so it is the same spec, and the same battle, as
  before.
- **The computer matches, up to seasoned.** Against the computer, every
  unit of its army takes one number: the average of the veterancy of the
  units he fields in this battle, **each unit counting once whatever its
  numbers, the elite among them, a unit with none counting as nothing**,
  and no more than 8 (`MATCH_UP_TO`, seasoned). Units left at home do not
  count. It is fixed at the muster, in the spec, for the whole battle.
- **Between two Commanders** each army carries its own; nothing is matched.
  The friend's side carries nothing until he joins with a Commander. No
  "fresh armies" switch (not asked for).
- **He can see it.** On Your officers each officer's card says "His men:
  seasoned, 9 battles a man on average", and a unit with no officer the
  same ("Their men: raw, ..."); on the army screen each unit's line ends
  "· men: seasoned". The words are `VETERANCY_WORDS` in `words.js`: the
  officers' grade words (green, seasoned, veteran, legendary) at the same
  steps, and **"raw"** below green (a new word: nothing in `words.js` named a
  unit below green; "nameless" is an officer's, "fresh" and "recruit" were
  the old ladder's). The server sends the word; the page puts it through
  `esc()`.
- **Fog of war.** No seat's view, his own or the enemy's, says any unit's
  veterancy or what the computer matched (tested). The enemy's veterancy is
  shown nowhere.
- **Training and veterancy stack**, as the study describes: a unit trained
  up a level by an officer of thirty battles goes in at its new quality and
  with its veterancy (tested). No cap.

**Measured** (`node src/harness/army-study/veterans-match.js --seeds 4`,
new: a Commander's usual army, every unit of it carrying the veterancy,
against the computer's usual army of another faction, the planner on both
sides; the 9 factions whose usual army passes the builder on this base
(kush, han, maurya, silla, persia, parthia, samnium, tibet, yayoi), four
maps, both ways round; 288 battles a row, each its own seed, the same seeds
in every row). `veterans.js --vs usual` could not run here: it fields all
twenty factions' usual armies, and eleven fail the builder on this base.

| His units carry | Without the match: won, his men lost, the computer's | With it: the computer carries | won, his men lost, the computer's |
|---|---|---|---|
| none | 51%, 39.1%, 39.5% | none | 51%, 39.1%, 39.5% |
| green (4) | 52%, 37.0%, 39.9% | 4 | 51%, 38.1%, 38.6% |
| seasoned (8) | 55%, 35.4%, 40.9% | 8 | 51%, 36.7%, 37.5% |
| veteran (13) | 59%, 33.8%, 41.3% | 8 | 52%, 35.2%, 38.3% |
| legendary (20) | 59%, 32.6%, 42.0% | 8 | 54%, 33.1%, 38.5% |
| thirty battles (30) | 59%, 32.6%, 42.0% | 8 | 54%, 33.1%, 38.5% |

What the numbers say:
- **Without the match** a long-lived Commander wins clearly more (none 51%,
  veteran and legendary 59%) and loses fewer men.
- **With the match** the computer is never a pushover: the veteran wins
  about what a new Commander wins (51% new, 51% seasoned, 52%
  veteran, 54% legendary), within the noise (about 4
  points at 288 battles). **His reward is almost all in men kept alive**,
  not in battles won: his losses fall from 39 to 33 men in a hundred,
  about as much as without the match, while the computer's matched men
  also die a little less (39.5 to 38.5).
- Thirty battles is the same as legendary: the steps stop at 20.
- So the match does what was asked ("never a pushover"), and the reward
  that is left is the one the game is about (keeping his people alive). If
  Zach wants a veteran to win more often against the computer too, the cap
  could be lower (green), or the match a share of his average.

**Measured again on the rebalanced armies** (the same script after the
army balance above was merged in: all twenty factions' usual armies now
pass the builder; `--seeds 2`, 320 battles a row):

| His units carry | Without the match: won, his men lost, the computer's | With it: the computer carries | won, his men lost, the computer's |
|---|---|---|---|
| none | 55%, 38.0%, 41.5% | none | 55%, 38.0%, 41.5% |
| green (4) | 59%, 36.1%, 42.5% | 4 | 54%, 36.7%, 40.4% |
| seasoned (8) | 61%, 35.1%, 43.0% | 8 | 56%, 35.3%, 39.1% |
| veteran (13) | 65%, 33.7%, 43.5% | 8 | 59%, 34.0%, 40.1% |
| legendary (20) | 68%, 32.0%, 43.8% | 8 | 62%, 32.5%, 40.9% |
| thirty battles (30) | 68%, 32.0%, 43.8% | 8 | 62%, 32.5%, 40.9% |

The same shape, a little wider: without the match legendary veterans win
13 points more than a new army; with it, 7 points more past the cap and
nothing below it. (With no veterancy on either side he wins 55% in this script, not 50%,
though the armies are met both ways round; why was not looked into.)

**Guessed at.**
- **The average weighs units equally and counts the elite** (as
  recommended). The other reading: weigh by men (a big unit of recruits
  pulls it down more), or leave the elite out (it is usually his best).
- **"Up to seasoned" read as a veterancy of 8**, seasoned's step; the
  average itself is passed under it (so 6 is 6, which fights as green).
  The other reading: round the match down to its step.
- **The match is of the units he fields this battle**, not his whole
  roster.
- **A friend's side** carries nothing until he joins with a Commander; a
  friend who joins with none fields no veterancy, and no match is made
  (he is not the computer).
- **"raw"** as the word for a unit below green.
- Veterancy goes in to the hundredth, as the company keeps it; only the
  steps matter in the battle.

**Left open.**
- **A cap on training and veterancy together** (the study's question 8:
  "professional +1"?). Not ruled; none built.
- The muster does not show the enemy's or the computer's veterancy before
  the battle (the study's idea for friends); not asked for.
- `veterans.js` should be run again with the twenty factions once their
  usual armies pass the builder.

**Tests.** `src/engine/veterans/tests/veterancy-in-battle.test.js` (5) and
`src/web/tests/veterans.test.js` (11), and a line in the fog-of-war test
in `server.test.js`. A battle saved before this change is
`tests/fixtures/before-veterans` (made with the code before, by
`fixtures/make-before-veterans.js`): it has no veterancy in its spec and
replays exactly. Like every saved battle, it pins the combat rules of the
day: a change to combat replays it differently (as `before-roster` already
does on this base). `roster.test.js` compares a Commander's units without
the new `level`.

### How the skirmish rule was built (Claude's choices, open to change; a proposal, not taken)

**Not taken** (November 24: "I don't like the skirmish rule. Fire and
retreat is ok"; "No firing on the move"). Fire and retreat was built in
its place: see "How fire and retreat, Kush's sword and the Commander's
odds were built", at the end.

Asked for as the next lever after the army balance (Part 5 of
`docs/design/army-balance.md`, question 2: "a skirmish rule, so horse
archers and slingers can wear heavy infantry down as at Carrhae"), built
from Zach's direction of November 23 that the balance "come from the units
themselves and the combination of weapons and armor", grounded in history.
**Not ruled.** Part 6 of the study has every table. The code:
`engine/battle/skirmish.js` (`canSkirmish`, `outruns`, `fallBack`), its step
in `battle/battle.js`, `tables.SKIRMISH`, `ranged.volley` (foot that fell
back), `opponent/planner.js` (six lines), the `gaveGround` event
(`battle/events.js`), its words (`SKIRMISH_WORDS` in `narrator/words.js`,
`turnNarrator.js`, `adapters/hotseat/render.js`).

**What was built.**
- **A skirmisher is its kit**: a missile weapon, and light armour or none
  (`SKIRMISH.ARMOUR`). No new purchase, no new order.
- **Only while pressing the enemy** (advance, or attack with no target).
  Hold, defend, a march to a place, hiding, or a fight already joined: it
  does not. Pressing, it closes to the first place it can shoot from (the
  nearer of its weapon's reach and its own sight, 6 tiles), and only on an
  enemy in sight: closing on a place an enemy was last seen, a unit stood
  for ever (found by the planner's own "plays every map to a verdict"
  test).
- **It falls back** when seen enemies, formed and not fighting, are within
  their reach (their march plus one tile) and one more tile (`WARY` 1),
  and it outruns them all: horse outrun foot, light foot outrun foot in
  medium or heavy armour (`OUTRUN_ARMOUR`), nothing outruns horse or light
  foot. With any enemy it cannot outrun among them it stands. It goes to
  the tile it can reach this tick (over the ground: the movement costs, a
  first step always allowed, never through an enemy) that is out of reach,
  then still in shot, then farthest, then straight back, then the shortest
  run. Nowhere better (an edge, a river behind): it stands.
- **Its limits**: 5 stamina a tick of running (`WIND`); spent under 40%
  (`SPENT`). Foot shoot after falling back at half rate (`ON_FOOT` 0.5);
  horse archers at `MISSILES.ON_THE_MOVE` as before.
- **The chase**: each enemy it fell back before, if it moved that tick,
  loses its kit's stamina drain a round (armour, shield, horse; not the
  base 8) once a tick (`CHASE` 1).
- **The computer**: its foot skirmishers press any enemy in sight within
  `TUNING.ENGAGE` (7) tiles, whatever its posture. Horse archers are left as
  the planner had them.
- **Told**: one line a turn for each unit ("fell back before X, keeping out
  of their reach", the order's own word for falling back), shown to the
  enemy only if he can see the unit.
- **A battle with no skirmisher in it** is not changed by any of this: the
  rule's code runs only for a unit that `canSkirmish`, and the balance
  matrix is the same line for line.

**Measured** (Part 6 has the tables): heavy infantry 77 -> 70% against the
usual armies and 70 -> 61% against the other classic armies; slingers
against it 29 -> 53%, archers 23 -> 38%, horse archers 33 -> 48%. Kinds
"All" 38 to 68% (was 36 to 70). The usual armies' league 39-60% (was
40-59), 27 pairings past 75/25 (26). The random search's best army
unchanged (93%, Carthage's three professional spears in mail); the best
army of skirmishers only 83%, as before. Soak: every battle ended, a few
player turns longer. `npm run balance`: unchanged. The Commander taken 1 in
16.7 by a player who sends everyone in (23.5 before), 1 in 30 with the
computer on both sides (34). Eight rounds, one change at a time; the one
dropped was the computer playing horse archers as foot skirmishers.

**Guessed.**
- "Keep their distance from slower men" was read as **speed and kit**: equal
  speed but heavier armour counts as slower (a hoplite cannot catch a
  slinger), since every foot unit marches 3 tiles. The other reading would
  give heavy armour a slower march; Part 5 tried 2 tiles a tick and dropped
  it, and with this rule it would double up on the chase's wind.
- **The chase's wind** comes from the unit's own kit, not from a new number
  per kind: "men who run tire" read for both sides of the run.
- **Foot shoot as they fall back**, against the ruling of November 21 that
  missile troops on foot shoot only standing. Without it (measured) the rule
  helps less (slingers against heavy 39%, not 53%). This is question 2 in
  Part 6, for Zach.
- **No ammunition**: arrows do not run out (ruled November 21), and the
  measurement did not need it: the best skirmisher army is no better than
  before.
- **The day's end left alone**: a side that fell back all day can still win
  on fewer losses; archers do so in 26 of 320 battles (16 before). Measured,
  not changed.
- The computer's horse archers keep riding for enemy archers first; the
  other reading (skirmish with them too) was measured and was worse.

**Tests.** `src/engine/battle/tests/skirmish.test.js` (13), a planner test
("a holding side's skirmishers on foot press a near enemy ..."), a narrator
test, `gaveGround` in the event schema test. `attack-named-unchanged` retaken
(its battles have skirmishers in them), the old values in its header;
`asked-unchanged` and `messengers-unchanged` did not change. The battle saved
before veterans (`web/tests/veterans.test.js`, "a battle saved before
veterans went into battle ... replays exactly as it was played") now replays
differently, as the two older saved battles do; its fixture is left as it
was, for Zach's question on old battles.

**Open, for Zach** (Part 6's questions): take the rule; let foot shoot as
they fall back; the Commander's odds (1 in 17 for a player who sends
everyone in); a win at the day's end for a side that never closed.

## Rulings, November 24, 2026 (riders again, the day, old battles, fire and retreat)

Zach's words, answering the questions left open on November 23.

**Riders.**
- On whether a Commander who is not being asked may send new orders:
  "You can interrupt units mid March. But orders don't come over till the
  end of the turn."
- On a Commander whose men only hold: "Holding for several turns would
  still get interrupts from passing enemy troops".
- On the length of the day: "10 hours is fine... might as well make it 12
  armies did not fight in the dark."
- On an order no rider could carry: "Like if the unit is surrounded, the
  rider should return with that news. After turns of travel pass".

**Old saved battles.** "There are not any old battles I care about".

**Armies.**
- Medium armour at 3 SP: "Maybe". (Not taken; left as it is.)
- Kush's Golden Bows: "They don't hit hard from range? They can have a
  sword".
- The skirmish rule (docs/design/army-balance.md, Part 6): "Skirmish rule
  makes sense but evidence like marathon shows heavy infantry can run a
  long way. I don't like the skirmish rule. Fire and retreat is ok".
- On men on foot shooting as they fall back: "No firing on the move."
- On the Commander being taken more often: "Retun commander taken odds".
- On a side winning at the day's end on fewer losses: "No the day just
  ends the battle, you can choose to fight again the next day."

### How the ruling on old battles was built (Claude's choices, open to change)

- A battle saved under older combat rules still loads and plays back under
  today's rules, so it may not be the battle it was (a finished one can
  come back unfinished). Nothing was built to stamp saves with their rules.
- The three tests that held old saves to the battle they were
  (`roster.test.js`, `asked.test.js`, `veterans.test.js`, fixtures
  `before-roster`, `before-asked`, `before-veterans`) now show only that
  such a save loads with the same units, keeps what marked it as old, and
  goes on. The fixtures are untouched.
- Guessed: that "not any old battles I care about" covers battles saved from
  now on as well, until there are players. The other reading is that only
  today's saves are let go; then each save needs a rules stamp before the
  next change to combat.

### How the day, the night and the hold were built (Claude's choices, open to change)

Built from four of Zach's answers of November 24 (above): the day of twelve
hours, the day that just ends the battle, the holding Commander, and the two
rider rulings already built.

**1. The day is twelve hours.** `tables.DAY.MINUTES` 600 -> 720; the app's
battles take it at the muster (`spec.dayMinutes`), and the tent says "night
falls at 12 h". A battle saved before keeps the day it was made with, for
`dayMinutes` is in its spec: one mustered at 600 still ends at 10 h. The
muster's note now gives the length of the day and what night does, from
`narrator/words.js` (`NIGHT.day`, through `GET /api/day`), instead of "the
day ends after 40 turns". `DAY.TURNS` is no longer read.

**2. The day just ends the battle.** Every day's-end verdict, and what was
done with it:
- *The app's day* (`dayMinutes`) and *the older turn-count day*
  (`turnLimit`, a testing aid the API still takes): both now end the
  battle `{ winner: 'draw', reason: 'night fell' }`
  (`orchestrator/victory.js`, `nightFalls` in the orchestrator). The stop
  is `'night'`, not `'decided'`, so the dispatch's heading says "night
  fell". A `nightfall` event is put in the log: both sides see the dark
  come down, so it is told to everyone (`visibleEvents`, `fromCaptivity`,
  and `arrivalOf` at once), weight 0. The plain account, and with it the
  AI dispatch's fall-back, says "Night has ended the fighting, and neither
  side has won" (`NIGHT.ended`); the AI is given the same line among its
  facts. The tent's verdict is titled "Night fell", with the same line.
- *Who was ahead* is kept on the outcome as `ahead` (the side the old rule
  would have named: more ground held, then fewer men lost; or null), for
  the harness's tables only. The server strips it from what it sends the
  browser; the game never calls it a win. The army study
  (`harness/army-study/lib.js`, a day of forty turns) counts `ahead` as
  the winner, so its tables read as they did, and says so.
- *The time limit* (`timeLimitMinutes`, ruled 2026-10-21 as a testing aid;
  the hotseat terminal's default of four hours): left as it was, fewer
  losses wins. Guessed: it is a test harness's clock, not the day. The
  other reading is that the terminal game's clock is a day too, and should
  end in night; that is one line in `victory.js` if so.
- *The soak's "meeting battle: a verdict in 50 of 50"*: that battle has no
  day (`runBattle`, decided only by the fighting), so the line means what
  it did; unchanged. The soak's other games have no day either.
- *The leagues* (messenger, faction, captive, bought): none sets a day.
  The messenger league takes `--day 720` now, to measure it; a night is
  counted there as drawn.

What a battle ended by night does to what follows: it is a battle fought
with no winner, which is what a draw already was everywhere a battle is
settled, so the result written is `'draw'` and nothing new was needed.
- Each Commander's record and his officers' records: "a draw". A battle
  counted; no win, no loss.
- Officers' experience, units' veterancy and training: as after any
  battle (they never depended on the result).
- Officers' fates: the odds of a draw (`FATES.BASE.draw`). Loyalty: moved
  as by a draw (`LOYALTY.MOVES[values].draw`). Guessed: the plainest
  reading of "no winner"; the other is to move loyalty not at all.
- Capture: a Commander taken during the day is still taken. When night
  falls with him held and no deal struck, he is let go, as at any end of a
  battle his side did not win (`heldWhenTheBattleEnds`, 'released'); the
  verdict says "Night fell with you still in the enemy's hands ... they let
  you go" (`NIGHT.released`). Guessed: the other reading is that he stays
  in their hands into the next day, which would need a captive carried
  from battle to battle (a campaign). His offers end with the battle, as
  they do at any end.

*Fight again the next day.* After a battle night ended, the verdict's main
button is "Fight again the next day" (`NIGHT.again`), with a line under it:
"Against the same enemy, on the same field. Your army comes as it stands
after today." It calls `POST /api/seat/:token/again`
(`battles.js`, `again`), which musters a new battle as the muster does:
the same field, kind of battle, side and day, the same Commander (his army
as his company and roster carry it from any battle to the next, and who
marched marches again), and the same enemy faction. Against the computer its army is
its faction's again, matched to his veterancy, as at any muster. A new
seed: a new day. The title ends ", day 2" (3, and so on). It is made once:
the old battle remembers it (`next`, saved), and whoever asks after is
given his own seat in it; the old verdict then links there.
- *Against a friend*: the same, and the friend's Commander is put at the
  head of his side at once, as if he had joined (`join`), so no one has to
  choose again; the friend finds his seat from the old battle's verdict
  (the same button), and each is shown only his own seat. If the friend
  had no Commander, or his army is in another battle, the seat is left for
  him to choose as on the first day. Not built: telling the friend that the
  other has asked for the next day; he sees it when he looks at the old
  battle.
- Guessed: "the same enemy" is the same faction (and, against a friend,
  his Commander). The computer keeps no army from battle to battle (it has
  no roster), so its men are fresh. The other reading is that its losses
  carry over too; that needs the computer to keep an army.

**3. A Commander whose men hold is not called back by the clock.** Built
as I read it: a free Commander with his army is asked when news reaches
him (a sighting, a fight, shooting, a rout, a rally), when his orders are
carried out, when ground changes hands, and no longer when an hour has
passed with his men holding (`wantedNow`; `nothingToDo` retired). The
guard stays: no one waits more than `COMMAND.LONGEST` (six hours). Two
things kept, and why:
- A held Commander is still asked every hour: he always has something to
  do (an offer to make), which the ruling does not touch.
- The computer is still asked on its own news and every hour: it is not
  shown a screen, it does not stop the player, and asking it less would
  only make it slower to answer what it sees.
- Added, so that nothing waits on the hour any more: a rider back with
  word that he could not get through (2b, below) calls him back
  (`'rider'`), for he has commands to give. Before, the hour did it.
The first stop asks everyone, as before. Two Commanders who both hold all
day are each asked at six hours, and night ends it at twelve (tested).
Every soak battle ends.

Guessed: "Holding for several turns would still get interrupts from
passing enemy troops" means he waits. The other reading is that Zach was
only remarking that holders are interrupted anyway, and the hourly call
stays; then it is one line back in `wantedNow`.

Measured (`node src/harness/messenger-league.js --battles 400 --policy
planner`, the same seeds; red the player with his Commander, blue the
computer; no day, as before):

| | before | after |
|---|---|---|
| Red's wins | 51% (205) | 57% (229) |
| Red's own turns a battle | 12.8 | 12.3 |
| Battle minutes | 252 | 220 |
| Stops of the battle, either side | 16.3 | 15.6 |
| Red's wait between turns | median 10, 90% 30, longest 360; over an hour 3% | median 10, 90% 20, longest 360; over an hour 4% |
| Why red was asked | time 2%, long 1% | time 0% (held only), long 0%, rider 0% |

Red wins more: the planner, not called back after an hour of holding, no
longer re-plans into an advance; it holds until the enemy comes. With the
rider's call taken out again the numbers are the same, so it is the hold.
That is a real change in how a holding army fares against the computer.
With the day (`--day 720`): red won 55%, lost 42%, 11 of 400 ended by
night (`--day 600`: 20); the old code with a day of 600, where the day
named a winner: 51%, 47%, 8 drawn.

The soak: every battle ends (the computer's side 18.9 -> 19.2 player
turns; the rest unchanged). The balance table is unchanged.

**4. Two rulings already built, now tested by name.**
- "You can interrupt units mid March. But orders don't come over till the
  end of the turn." As built: a side not wanted may still send orders;
  `submitOrders` holds them (`game.submitted`) and they go out as the next
  stretch begins, when the side wanted answers. Units marching are
  redirected then, not a step later. Test: "you can interrupt units mid
  march, unasked, but the orders do not go out until the end of the turn in
  play" (engine), and the server's "a Commander not asked may still send
  new orders" (against a friend, the "Send new orders" button). Against the
  computer every request ends on the player's own turn, so he is never
  unasked there: his orders, on his turn, redirect a march at once.
- "Like if the unit is surrounded, the rider should return with that news.
  After turns of travel pass". As built, told when the rider would be back
  (a ride there and back, as he knows the way). The words now say why:
  "your rider to the hastati has come back: he could not get through, and
  your order did not reach them" (`RIDER.blocked`; it was "no rider could
  get through to ..."). And the rider's return now calls him back (above).
  Test: "when a unit is surrounded, the rider returns with that news after
  his ride there and back, and the battle stops for him then".

**For Zach:**
1. A holding army now waits for news, and against the computer it wins
   more (57% from 51%). Right, or should the hour come back?
2. Night falling with your Commander in the enemy's hands: let go, as at
   the end of any battle you did not win. Or should he stay their captive
   into the next day?
3. The next day against the computer: its army is fresh, yours carries
   your losses as it does from any battle to the next. Should its losses
   carry over too?
4. The terminal game's four-hour clock still names a winner on losses. Is
   it a day too?

## Rulings, November 24, 2026 (the next day)

- Asked whether, on the next day against the computer, the computer's
  losses should carry over as the player's do: "lol yes, it's just night
  time. Computer does not get to reset." (November 24, 2026)
- Asked whether it is good enough that a friend gets no notice that a next
  day was started: "no they need a notice" (November 24, 2026)
- Asked about a Commander held captive when night falls (built: he is let
  go if no deal was struck): "The battle ends today, I don't have a good
  solution atm" (November 24, 2026). So it stays as built.

### How the next day was built (Claude's choices, open to change)

**1. The next day is the same two armies, as they stood at nightfall.**
"It's just night time": the next day's battle is fought by the armies that
left the field, on both sides, whoever leads them.
- *What carries* (`nightArmies` in `web/battles.js`). Every unit of either
  side with men left, and no other. Its men are those standing, and those
  who ran: men who fled come back to the standards in the night; the dead
  do not. A unit destroyed is gone. Its kit, faction, quality and where it
  was drawn up are the day's. Guessed: the other reading is that a unit
  that fled the field is lost to that battle; I took "it's just night
  time" to mean the men drift back to camp.
- *Strength when whole* (`maxStrength`) stays what it was. A unit of a
  hundred with sixty left is a battered unit of a hundred, not a fresh
  unit of sixty, so it hits softer (`strengthScale`) and its morale reads
  losses against its whole strength. Guessed; the other reading (a fresh
  smaller unit) would make day 2 forgive the day's losses.
- *The computer's side*: no fresh units, no muster from its faction, its
  veterancy not matched again (it keeps the day's); each unit keeps its
  officer, or has a new man if he was killed, taken or wounded in the day.
  The computer keeps no roster: the army is carried in the next battle's
  making (its spec), as the brief said, not in a store.
- *A Commander's side*: the same men, and no recruits or buying in the
  night. Between two battles a unit is made up to strength with recruits
  who know nothing (`settleBattle`), and he may buy or change his army;
  over one night neither happens. So: the units that marched on the day,
  with the men left, whatever he has bought or changed since (that waits
  for his next battle). His officers come from his company as the day
  left them (the dead gone, the wounded sitting it out, a successor where
  one came forward), and training as built. Each unit's veterancy is its
  own men's: the company's experience over the men left
  (`totalExperience / men`), not thinned by recruits who did not come.
  The other reading, that a night between days is like any time between
  battles, is what was built before; it refilled every unit.
- *The company after the next day*: `settleBattle` takes `full` on each
  unit's fate. The unit is counted as going in with the men it had (none
  of the missing are counted among the fallen), and is made up to `full`
  only once the fight is over. With no `full`, every battle settles as it
  did (tested).
- *Against a friend*: the same for both. His Commander is put at his
  side's head at once if he can lead it, as before; if not, the friend
  still chooses who leads (`join`), but the army is the day's: a Commander
  of another faction is refused, and his own roster is not read.
- *Day 3* after a second night is the same (tested to day 3).
- *Nothing left*: if one side has no unit with men left, there is no next
  day: the verdict says "There is no next day: one side has no one left
  able to take the field." (`NIGHT.noNextDay`) in place of the button, and
  the server refuses it (409). In practice a side with nothing left has
  lost before night falls.
- *What he is told*: the note under the button now reads "Against the same
  enemy, on the same field. Both armies come as they stand after today,
  yours and the enemy's: the fallen are gone, those who ran are back with
  the standards, and no fresh men come to either side in the night." No
  numbers of the enemy beyond the verdict's own table; the next day's tent
  is cut to his side as every battle is (tested).
- Replays: the armies are in the next battle's spec (`units`, and
  `nextDay`: its day) when it is made, so a saved next day replays.
- Small change outside the web app: `engine/command/company.js`
  (`settleBattle`, `full`), and `leadSide` now writes `raisedAs` into the
  spec for a unit trained above what it was raised as, so the next day
  trains it from there and not twice (the engine does not read it; the
  balance table and the soak are unchanged).

**2. The friend is told a next day has begun.** No accounts, no email, no
push: the notice is inside the game, wherever he next opens it.
- The words (`NIGHT.calledOut`): "The enemy has called you out for a
  second day. Your orders are wanted." ("third", and so on.) "The enemy",
  not the other Commander's name: the plainest choice that tells nothing
  new across the fog. Naming him is one line if wanted.
- *When*: the other side called the next day (`calledBy`, saved), and the
  new battle is still waiting on this side's first orders (or his choice
  of who leads). Once his orders go it is gone. The one who called it is
  never told he was called out.
- *His list of battles*: the old battle's line names his own seat in the
  new one (`nextDay`); the browser keeps it from then on, so the new day's
  battle is in "Waiting on you", with the notice on it. The home page,
  which opens the battle waiting on him, finds it the same way.
- *His Commander's page*: under "His army is in the field", the notice as
  a dark banner that links to his seat.
- *The old verdict*: the same banner, in place of the button, linking to
  his seat; the note under it as before.
- *Without a reload*: the tent already polls (every 30 s, and when the
  page comes back into view) while a battle runs. A verdict of a night
  between friends with no next day yet now polls its summary the same way,
  and shows the banner when the next day appears.
- *The browser's own notice*: on that verdict, a quiet button "Tell me here
  if the enemy calls a next day" asks for the browser's permission
  (`Notification.requestPermission`); granted, the polling page shows a
  notification when it finds the next day while hidden. Only while the
  page is open: no service worker, no push. Real "your move" messages to
  a closed phone need hosting and an address: a later piece of the
  roadmap, not built.
- Either way round: whoever asks first, the other is told (tested).

### How reports that grow with the officer were built (Claude's choices, open to change)

Built from the ruling of November 23 ("I would say additional details as
progression happens but never incorrect details"; "Rulings, November 23,
2026 (officer perks)" above), to the ladder recorded in
`docs/design/point-of-view-and-messengers.md`. The code:
`engine/orchestrator/reports.js` (what one report holds, and how reports
join), `word.js` and `fogOfWar.js` (each enemy's `told`), the numbers in
`tables.REPORTS`, the words in `narrator/words.js` (`REPORT`, `windWords`),
and `web/battles.js` (`enemyView`, `namer`, `enemyForOrders`,
`menAsTold`). It changes what is told, never what happens: the planner,
the riders' paths and every engine rule still read the side's full
ledger; the fingerprint tests (`*-unchanged.test.js`) are unchanged, and
the balance harness does not touch any of it.

**The ladder** (`REPORTS.TELLS`), by the officer of the unit that saw them:

| | where | kind | how many | holding up |
|---|---|---|---|---|
| no officer | yes | | | |
| green | yes | yes | | |
| seasoned | yes | yes | roughly | |
| veteran | yes | yes | exactly | |
| legendary | yes | yes | exactly | heart, wind, broken |

**The same sighting at each level** (seed 7, Rome against Parthia, the
Velites first to see the Parthian light horse, 60 men; the enemy list, then
the dispatch's line):
- no officer: "Enemy troops at F7-NE: in sight; what kind and how many not
  known: reported by a unit of yours with no officer". "Velites report
  enemy troops in open ground 25 m south-east of the woods (F7-NE)". The
  map marks them "?".
- green: "Light horse at F7-NE: in sight; how many not known: reported by
  a green officer". "Velites report enemy light horse in open ground ...".
- seasoned: "Light horse at F7-NE: in sight; several dozen men".
  "Velites report enemy light horse, several dozen men, in open ground ...".
- veteran: "Light horse at F7-NE: in sight; 60 men".
- legendary: "Light horse at F7-NE: in sight; 60 men; firm, fresh".

**Choices:**
- **Whose report.** The officer of the unit that saw them, not the best in
  the army. Several of his units seeing the same enemy in the same ten
  minutes each send a report, so he has the best of them.
- **Fixed when made, carried by rider.** A report is made when the unit
  sends its word and reaches him with it (word.js), as reports already
  did. A side with no Commander on the field (a friend who leads none, a
  battle saved before riders) knows at once, as before, but by the same
  ladder (`fogOfWar.js`).
- **How reports join** (`join`): he keeps the fullest true thing he has
  been told, each fact as old as the report it came in. Where they are:
  the newest report. Their kind: once told, kept (it does not change).
  How many, and how they hold up: the newest report that told it; of two
  the same age, the exact over the rough. The enemy list gives a fact's
  age when it is older than the sighting ("about a hundred men (40 min
  ago)"). The other reading: an old exact count kept over a newer rough
  one. I took the newer, as truer of now.
- **His own eyes** count as at least a veteran's report
  (`REPORTS.OWN_EYES`). A guess: the design says nothing. The other
  reading: his own unit's officer, as any unit's. A new Commander rides
  with his veteran, so the two agree there.
- **A battle with no officers at all** (the soak, the terminal game)
  tells what it told before, kind and exact numbers: a veteran's report
  (`REPORTS.NO_OFFICERS`).
- **"Roughly how many"**: seven bands (`REPORTS.ABOUT`), one phrase each
  in `REPORT.about`: a handful (1 to 19), a few dozen (20 to 49), several
  dozen (50 to 79), about a hundred (80 to 129), well over a hundred (130
  to 199), a few hundred (200 to 399), many hundreds (400 and more). Set
  for the factions' units of 40 to 100 men. No gaps, no overlaps: the test
  checks every number from 1 to 5,000 falls in exactly one band.
- **"How they are holding up"**: heart in the morale words (firm,
  wavering, at breaking point); wind in three new words, fresh (over 60%,
  where combat counts a unit at full wind), tiring, spent (a quarter or
  under) (`windWords`); or "broken and fleeing".
- **Kind** is the faction's name for the unit ("light horse", "levy
  spears"), as green and above told it before. The other reading: the
  role alone ("horse", "spearmen"). The name says a little more (a guard
  unit's name says it is the guard).
- **Names.** An enemy whose kind he has not been told is "enemy troops"
  everywhere: the map's label, the enemy list, the dispatch, the read-back
  and its questions. Its own id would say its kind ("blue_slingers"), so
  the browser gets a stand-in made from the battle's seed
  (`enemyHandle`); the captor's list of units to ask for uses it too.
- **The plain account.** Enemy numbers in it ("rallied with 60 men",
  "left the field with 40 men") are told as his reports allow: exact,
  roughly, or not at all (`menAsTold`). Men his own units killed are
  their own count and still told. New: a line for each enemy first
  reported to him, by whom and where, with what the report held
  ("Velites report enemy troops ... (F7-NE)"); several he cannot tell
  apart in one line ("enemy troops (2 units)").
- **The dispatch (AI).** It is given the same lines as the plain account,
  so it holds no more. One sentence added to its instructions: "enemy
  troops" stay exactly that, and it never says what kind they are or how
  many. Not benchmarked live.
- **Orders.** He may order an attack on enemy troops by that name ("attack
  the enemy troops"), by grid square ("... at F7-NE"), or by the ground
  they are on ("attack the enemy in the woods", "the enemy at Miller's
  Crossing"): the nearest he has seen to that place. A kind he has not
  been told cannot be named: "attack the light horse" is asked back.
- **Not graded:** what a Commander in the enemy's hands sees from where he
  is held (its own ruling: where, and about how many), the unit holding
  him (he sees them), the verdict, and "both close to breaking" when two
  units stand off (it is his own unit's state as much as theirs).
- **Replay** shows the enemy as his side's reports told it, turn by turn.

**Measured.** A new Commander's first battle (one veteran with the elite,
no officer elsewhere): his first word of the enemy is almost always from a
unit with no officer, so it says "enemy troops" and where, and nothing
more, until they come within sight of his own guard (a veteran's report). Screenshots at 390 px were taken of the enemy list and the map
for a thin and a full report. The thin report reads plainly and the "?"
on the map says at a glance that more is unknown; it does not look broken.
What it costs: he cannot tell foot from horse until his guard sees them,
and "attack the horse" is asked back.

**For Zach:**
1. A new Commander's units have no officer, so his first reports say only
   "enemy troops" and where. Should every unit, officer or not, at least
   tell foot from horse? (The smallest softening, one line in
   `REPORTS.TELLS`.)
2. Should a unit that has fought them for an hour still not know what
   they are? (As built, a fight tells him nothing more than the sighting
   did, but the men killed on each side.)

### How each map's ground to fight for was built (Claude's choices, open to change)

From the standing work list (`docs/REVIEW-2026-11.md`, section 5, item 3:
"Each map should come with its own ('hold the Old Mill Bridge'), so there
is a reason to cross the field"), inside the rulings on objectives
(October 29: "holding objectives as a way to win or score ... direction,
for testing"), on ground changing hands (all sides know at once), and on
the day (twelve hours; night ends an undecided battle with no winner,
November 24).

**What a player sees.** At the muster, under the field chosen: "The ground
to fight for: the Old Mill Bridge. Hold it alone for 1 h, with no enemy on
it, and the field is yours, as surely as if the enemy's army broke. Let the
enemy hold it as long, and the field is his." In the tent, a line under the
top bar ("The enemy holds the Old Mill Bridge, the ground to fight for:
take it within 40 min, or the field is his."), and on the map the ground
washed in its colour inside the dashed ring it already had. His first
dispatch opens with the muster's two sentences. When it changes hands:
"The enemy took the Old Mill Bridge: take it from him, or the field is his"
/ "You took ...: hold it alone and the field is yours" / "... no longer
holds ...". Half an hour before it decides the battle: "The enemy has held
the Old Mill Bridge long: unless you take it from him within 30 min, the
field is his" / "Hold ... 30 min more and the field is yours". The verdict:
"Victory / Defeat: You held (The enemy held) the Old Mill Bridge alone for
1 h, and the field is yours (his)". All words in `narrator/words.js`,
`GROUND`.

**1. The rule is the one that was there, kept and told.** Holding every
named objective alone (effective units of one side on it, none of the
other's) for an hour of battle wins: `'objectives held'` in
`orchestrator/victory.js` since Stage 3. It was decisive already, so no new
rule; the hour moved to `tables.GROUND.HOLD_MINUTES` (60) with where it
came from. Night still ends an undecided battle with no winner (the ground
is checked before night, as before). Measured, the hour is neither too
short nor too long: between equal armies the side that held the ground
first went on to win 57% of the battles, not all (an enemy has time to
come and take it back), and a player who never comes out loses 95 in 100.

**2. Each map's ground** (`src/data/maps/*.js`, `ground`; the muster gets
it from `groundOf` in `src/data/maps/index.js`, and it is in the battle's
spec when the battle is made, so a saved battle replays with it). One
piece of ground each; none of the maps asked for two (two crossings on
Crownhill, tried, ended 80 battles in 80 in night: each side sat on one).

| Map | The ground | Held from | Why there |
|---|---|---|---|
| Crownhill | the Crownhill (the hill, north) | on it | Miller's Crossing, the ford between the armies, was tried first: the east army is 1.5 moves nearer, reaches it first in 69 of 75 and won 88% |
| Ashford Vale | the Old Mill Bridge: the bridge and the open ground of the mill at its west end | on them | The bridge alone (from either end): the west army's way lies through the woods, the east reached it first 72 of 72 and won 82%. The bridge and its west end: 50/50 |
| Thornwood | Thorn Knoll | on it or beside it | The brook cuts its eastern foot: held from on it alone, the west won 63% |
| Raven Ridge | Raven Gap: the open tiles of the saddle, x 19 to 22 | on them | The ridge (87 tiles, far north) 64% west; the gap with its westmost column 66% west |

A crossing or a spot beside water is held "from on it or beside it" with a
new, optional `reach` on an objective (`objectiveArea`); without one,
everything is as before. Neither army starts within 6 tiles of its ground
(tested).

**3. Is either side favoured?** `src/harness/ground-league.js` plays the
same faction on both sides, both by the computer, every faction on every
map, a day of twelve hours; 20 battles a faction, 400 a map. Wins of the
west army among battles won:

| Map | No ground (as before) | With its ground | Decided by the ground | Night | Minutes on average (before / now) |
|---|---|---|---|---|---|
| Crownhill | 58% | 44% | 199 of 400 | 1 | 157 / 235 |
| Ashford Vale | 52% | 50% | 145 | 35 | 328 / 184 |
| Thornwood | 67% | 51% | 60 | 0 | 158 / 129 |
| Raven Ridge | 45% | 50% | 67 | 18 | 251 / 157 |
| All | | | 471 of 1,600 (29%) | 54 (was 88) | 224 / 176 |

Crownhill at 44/56 is at the edge of "about 55/45"; every other piece of
its ground tried was worse (the western half of the hill 60%, two thirds of
it 26%; the hill held from beside it 18%). The numbers swing hard with
small moves of the ground, because the side that gets there first matters.

As the app plays it (`--mode app`: the west a Commander on the field whose
orders go by rider, the computer's by rider from its best unit, unequal
factions; 100 a map): the ground decided 31% of battles, which now run 146
minutes on average (211 before), and none reached night (16 in 400
before). West wins: Crownhill 38% (300 battles; 55% before), Ashford 48%,
Thornwood 54%, Raven Ridge 55% (300). The Crownhill is far from both
armies, and orders by rider cost the player time there.

The soak (`npm run soak`) has a new section: every faction's army on every
map fighting for the map's ground, red played three ways: 240 of 240
finished, 142 decided by the ground, 5 by night, 142 battle minutes on
average. `npm run balance`'s output is unchanged, every line.

**4. The computer** (`src/opponent/planner.js`; two changes, both only
when the battle has ground to fight for). It already went for an objective
and held it for ever, but (a) its line formed only on dry ground, so it
stood beside a bridge or ford and never held it: now, when the ground's
middle is water, the line forms on the first dry tile back from it on its
own side (`strongpoint`); and (b) it went for an enemy only when he stood
on the spot it meant to hold and none of its own units were near: now any
enemy it can see on the ground, or near enough to contest it
(`onTheGround`), is gone for at once (`taken`). It does not march its whole
army onto the ground: the line forms about it as it did about good ground
before, archers behind, horse on a flank, and goes in when the enemy is
close.

**5. Orders.** "spears take the Old Mill Bridge", "hold the bridge",
"everyone occupy the Crownhill" read as going there and holding it
(`grammar.js`: take, occupy, hold with a place; "seize" and "capture" were
already to attack a place, and still are). "Raven Gap" was found as the
nearest stretch of the road it lies on; a landmark tagged `pass` is now
gone to itself (`places.js`). "knoll" reads as a hill. "the gap" is still
asked back (only exact names are names).

**6. Fog of war.** The tent is told, for each piece of ground, where it
is, who holds it and for how long it has to go (all sides know at once
when it changes hands, ruled); nothing of who stands on it (the fog test
checks the keys).

**Guessed, and the other reading.**
- *Moving the ground off the obvious feature to make it fair* (the bridge
  with the mill's ground on its west bank; the Crownhill rather than
  Miller's Crossing). The other reading is to keep the obvious feature and
  move the armies' forming-up ground (`deploy`) so both reach it at once;
  that changes every battle on the map, so I did not.
- *Half an hour's warning stops the battle for every side*, like ground
  changing hands; the other reading is to tell it only in the next
  dispatch.
- *The next day is fought for the same ground* as the day before (even
  ground a player named himself).
- *A player may still name his own* ground through the API (`objectives`),
  or none (`[]`); the form has no box for it, as ruled before.
- Web tests chosen for other things (a volley, a sighting, an officer's
  deeds) muster with `objectives: []`, as their battles were before.

**Left undone.** The hotseat terminal and the leagues other than the new
one still fight without ground. The AI dispatch has no new instruction:
it is given the same lines.

### How fire and retreat, Kush's sword and the Commander's odds were built (Claude's choices, open to change)

From the rulings of November 24 above: "I don't like the skirmish rule.
Fire and retreat is ok"; "No firing on the move"; "Retun commander taken
odds"; "They don't hit hard from range? They can have a sword". Every
table is in Part 7 of `docs/design/army-balance.md`.

**Fire and retreat** (`engine/battle/skirmish.js`, its step in
`battle/battle.js`, `tables.SKIRMISH`, six lines in `opponent/planner.js`).
- Every missile unit (bow, sling, crossbow), whatever its armour, pressing
  the enemy closes to where it can shoot and stands shooting. When seen
  enemies, formed and not fighting, could reach it this tick, and its march
  beats every one of theirs, it falls back to ground it can reach this tick
  out of their reach, still in shot if it can; it shoots again when it
  stands.
- Taken out of the proposal: kit making a man slower (light foot outrunning
  mail and plate); the armour list for who may skirmish; the wind lost in
  falling back (5 a tick) and the "spent" stop; the chase's wind; foot
  shooting as they fall back (`SKIRMISH.ON_FOOT`, and its line in
  `ranged.volley`). No knob was left at zero. Armour's ordinary wind in a
  fight (`ARMOR` stamina drain) is as main had it.
- **Who falls back, from whom**: measured both readings. (a) only from
  enemies its own march beats: horse from foot; foot from no one. (b) from
  any enemy about to reach it: foot ran before foot as fast as they, never
  standing to shoot, and archers fell from 35 to 26% against the other kinds,
  109 of their 320 battles against the usual armies ended by the day.
  Took (a).
- `SKIRMISH.WARY` 1 -> 0: a unit falls back only from men who could reach it
  this tick. At 1, horse archers shooting at men who held their ground
  walked in and out of the margin for ever and a soak battle never ended.
  Measured the same within 3 points on the classic armies.
- **The computer**: kept the proposal's line (its missile troops on foot
  press a near enemy, within `TUNING.ENGAGE` 7 tiles, so that they shoot),
  now for all foot missile troops, crossbowmen in mail too. Without it
  slingers beat heavy infantry 33% rather than 42%. Pressing with horse
  archers too was measured (37 -> 41% against the kinds) and not taken:
  twice their battles ran to the day's end. Offered to Zach.
- **Horse archers**: as on main before the proposal: they shoot as they
  ride (`MISSILES.ON_THE_MOVE` 0.6), and now fall back before foot.
- The telling is the proposal's (`SKIRMISH_WORDS.gaveGround`, "fell back
  before X, keeping out of their reach"), shown to the enemy only if he
  sees the unit.
- **The study's harness** counts a battle the day ended as no win for
  either side (`army-study/lib.js`: `dayEnded`, winner null), and
  `classics.js` and `usual.js` show how many, before and after.

**Measured** (before: main `d7622ab`): heavy infantry 76 -> 72% against the
usual armies, 69 -> 65% against the other classic armies; slingers 51 ->
57% and 51 -> 57%; archers 35 -> 40% and 35 -> 38%; horse archers 35 -> 33%
and 38 -> 37%; pikes 76 -> 74% and 68 -> 67%. The league: 40-58% before and
after (Sparta now the lowest; Kush 40 -> 47%), pairings past 75/25 26 -> 19,
battles ended by the day 15 -> 70 of 6,080. Soak: every battle ends;
hotseat games 13.4 -> 16.3 player turns. `npm run balance`: unchanged.
Less than the proposal did (heavy 61% against the kinds there): with no
kit speed and no chase, foot cannot keep away from foot. As ruled.

**Guessed.**
- "No firing on the move" was read as the answer to the question asked
  (men on foot shooting as they fall back); horse archers keep shooting as
  they ride, as ruled November 21. The other reading (nobody shoots on the
  move) was measured once (`ON_THE_MOVE` 0): horse archers 37 -> 36% against
  the kinds, 35 -> 34% against the usual armies; it would also take away
  the reason they are raised at 0.6 of their men.
- "Fire and retreat" was read as every missile unit, armour or none: with
  no man slower for his kit, a crossbowman in mail falls back as readily
  as a slinger (that is, from horse never, and from foot never). The other
  reading keeps the proposal's light-armour list; it changes no classic
  army.
- "Running to the map's edge all day" is not a way out: foot never run from
  foot, and the edge pins a horse unit. But battles that end with the day
  rose: horse archers 17 -> 56 of their 320 against the usual armies. They
  stand at the edge of shot and shoot, weakly, rather than run. Counted,
  not changed.

**Kush's sword** (`src/data/factions.js`, `engine/combat/ratings.js`
`handWeapon`, `engine/world.js`, `engine/army/factions.js` and
`standard.js`, `web/armies.js` `kitWords`).
- An elite may carry `sidearm`, a key of `WEAPONS`: a hand weapon its
  culture may field (checked in `buildFaction`). A missile unit with one
  fights hand to hand with it instead of `MISSILES.SIDEARM`. Only the
  Golden Bows have one; the builder sells no second weapon.
- The sword: `sword_standard`, "the sword" on screen. Kush has no sword of
  its own in the builder, and Meroe's iron makes a straight sword likely;
  guessed. The other choice would be to add a Kushite weapon (none is in
  the cultures doc).
- The kit words: one line in `src/web/armies.js` (`kitWords`), which is the
  other agent's ground: "elite, war bow and sword, light armour, no shield,
  on foot". A captured elite's kit (`battles.js`, `capturesOf`) does not
  carry the sword over: not changed.
- "They don't hit hard from range?": no. A volley depends on the bow and
  the men, not their training: 80 Golden Bows fell 4.3 / 2.6 / 1.1 men in
  light / medium / heavy armour at close range, against 6.0 / 3.2 / 1.8 for
  100 levy slingers and 9.3 / 8.3 / 6.8 for 100 Han crossbowmen. Their edge
  is reach (9 tiles).
- Measured: Kush in the league 39 -> 47%; its usual army against the field
  39 -> 43%; its 30 random armies 9 -> 11% on average. A bought Kush army is
  still among the worst: the elite, a third of it, is the weakest of the
  twenty.

**The Commander's odds** (`captive-league.js --battles 2000 --policy
wait`): taken 1 in 19.0 for a player who sends everyone in (main 23.5, the
proposal 16.7); 1 in 31 with the computer on both sides, killed 1 in 358.
They were set at "about 1 battle in 19" on November 23: inside the band,
so `tables.COMMANDER` is not changed. The ruling "Retun commander taken
odds" is met by removing the parts of the proposal that raised them.
Guessed: that "the band" is 1 in 19 to about 1 in 24 (Part 5 called 23.5
"within the ruled band"). The other agent's rulings on the day may move
this again.

**Tests.** `engine/battle/tests/skirmish.test.js` rewritten to the rule (14);
the planner's test rewritten (crossbowmen in mail press too); the narrator
test renamed; `ratings.test.js`, `army/tests/factions.test.js` (2) and
`web/tests/army.test.js` for the sword. `asked-unchanged`,
`messengers-unchanged` (Han's crossbowmen now press: the ashford battles)
and `attack-named-unchanged` retaken, the old values in their headers.

**Left open.** Horse archers and archers are still near a third; heavy
infantry and pikes above 70% against the usual armies. Part 7 lists the
levers that fit the ruling, each measured once or not at all, and the
questions.

### How making a Commander was built (Claude's choices, open to change)

Builds ruling 8 of November 22 ("The ten kinds of commander, and glory or
survival, are to introduce the lore and create the name. The name is unique
and when we do stats and such each name must live on in the record books")
and the row "Making a Commander" in
`docs/design/commanders-lore-and-tutorial.md`. No tutorial (ruled November
23). The code: `src/data/commanders.js` (new: the kinds and what each
brings), `narrator/words.js` (`MAKING`, `COMMANDER_KINDS`, `NATURE_SAID`,
`HOLDS_DEAR`, `COMMANDER_TITLES`), `web/commanders.js` (`making`, `create`,
`commanderNameRefusal`, `titleOf`), `command/company.js` (a company's
`founder`), `web/battles.js` (`recordOf`), the screen "A new Commander"
(`/commander/new`) and his own page (`/commander/<his link>`) in
`public/app.js`.

**The screen.** One screen, phone first, every answer already chosen, so one
tap ("Take command") makes a good Commander and brings him to the muster (or
back to "Who leads?" for a friend who joined by link). A browser with no
Commander free to lead is sent there from the muster; "A new Commander" in
the muster's list goes there too. It asks, in this order:

1. **What kind of commander are you?** The ten kinds of the design, each a
   button: the Engineer, the Mountain, the Ghost, the Mirage, the Hero, the
   Wall, the Wind, the Threshold, the Serpent, the Storm. Under them, the
   one chosen in a line ("The Wall: Nothing breaks your line.") and what it
   does.
2. **What do you fight for?** Glory or Survival, and what it does.
3. **Your faction, for life** (asked here now, not at the muster), with its
   elite.
4. **Your name**, the plain name offered already in the box.

**What each answer does.** Nothing new is built for them: each is mapped
onto what the game has.
- **His kind gives his veteran officer his nature** (the one officer a new
  Commander has, with his elite): bold for the Hero, the Storm, the Wind and
  the Mirage; steady for the Engineer, the Ghost and the Serpent; cautious
  for the Wall, the Mountain and the Threshold. Before, the nature was drawn
  from the battle's seed. Bold, steady and cautious are what an officer does
  when he loses the thread of an order (and while his Commander is held), and
  none is simply better. The screen says it: "Your veteran officer is
  cautious: if he loses the thread of an order, he stops and holds."
- **What he fights for is what his veteran holds dear** (before, drawn): so
  his first officer's loyalty is won and lost as he would want it
  (`tables.LOYALTY.MOVES`). Glory and survival are already balanced against
  each other there.
- **Together they make his title**, the design's "titles follow battles
  fought": after his first battle he is "Aurelian the Patient" (the Wall,
  for survival) on the muster's list, Your officers, "Who leads?" and his
  page. The twenty titles are the old ones (`archive/src/commanderName/
  titles`, the first tier), with two changed: the Wall's for glory is "the
  Unbroken" (the old word is one of the two roles the engine bans) and the
  Storm's for glory is "the Thunder" (it was "the Commander").
- Only the founding veteran is touched: his name, experience and unit are
  drawn exactly as before (tested equal), and officers who come forward
  later draw theirs as they always did. A battle with no Commander made with
  the answers runs as before: the whole-battle fingerprint tests, `npm run
  soak` and the last table of `npm run balance` are unchanged.

**His name.** His own, or the plain one offered (as before, one no Commander
here bears or bore; a plain name a player typed is passed over). Kept with a
capital to each word, as typed otherwise ("hannibal barca" is kept "Hannibal
Barca"). Refused, with the reason, by the guards a unit's name has that fit
a man's name: 3 to 24 letters, one to three words of plain letters (no
numbers, marks or other scripts), each word two letters or more, none of the
words the game uses for something else (`RESERVED` in `roster.js`: "the",
"enemy", "commander", the order words). "Garrick the Bold" is refused: a
title is earned. Unique among Commanders living and fallen on the server,
in any case of letters. **Not guarded:** what a name means. Names are still
not moderated. A Commander's name reaches another player only on a captured
officer's card ("Given to you by Commander ..."), always through `esc()`; it
is never in a battle's spec or handed to the AI (tested with a name typed to
steer it). The unit-name guards that keep the order reader right (kinds of
troops, places, ground) are not applied: a Commander's name is never read in
an order.

**His page, and the record.** "His record" on Your officers opens his own
page: his name and title, his faction, the day he took command, his two
answers in his own voice ("You are the Wall: nothing breaks your line. You
fight for survival."), each battle written into his company (its title, the
day, how it ended, and what became of him in it: taken and freed, ransomed,
let go, killed), the officers he lost, and, fallen, where and when he fell.
All of it from what is kept: the battles are found from his company's
`settled` ids; a battle the server no longer has is left out. A Commander
made before the questions shows no answers and no title, and works as
before; nothing about him changed.

**Guessed at.**
- Which nature each kind brings. The other reading of ruling 8 is that the
  kinds are lore and name only, with no effect; the brief asked for a real
  one, and the veteran's nature was the smallest true one.
- That the veteran shares what his Commander holds dear (the other reading:
  officers drawn to a glory Commander lean to glory, all of them; not built).
- That ten choices are "a few": the design names ten, and they fit one
  phone screen as a grid.
- That the name offered is a plain one, not "a name from his kind" (the
  design's old pools by kind and cause are Roman for the Engineer,
  Carthaginian for the Mountain and so on, which no longer matches a
  faction chosen apart). His kind makes his title instead.
- Only the first title (1 battle): the words for 3, 10 and 30 battles were
  never written ("Add tier2 ... See full specification").

**Left undone.** A server-wide record book of every fallen Commander (it
would put unmoderated names in front of strangers); titles at 3, 10 and 30
battles; the computer's Commanders (another agent's work).

**For Zach.**
1. Should a Commander's kind do more than give his first veteran his nature
   (for instance, what his officers who come forward later are like), or is
   it meant to be lore and name only?
2. Before any record book open to every player: are Commanders' names to be
   moderated, and how?

### How the computer's Commanders were given character (Claude's choices, open to change)

Item 5 of the work list (`docs/REVIEW-2026-11.md`): "Commanders with a
personality ... starting with the enemy's: a cautious one, a rash one."
Built inside the ruling of October 21 ("Every commander has the same
quality ... Commanders differ in personality"): equal quality, different
character. The code: `CHARACTERS` in `src/opponent/planner.js`,
`src/opponent/commander.js`, the muster and the tent in `src/web/battles.js`
and `public/app.js`, the words in `src/narrator/words.js`
(`ENEMY_COMMANDER`), the league in `src/harness/character-league.js`.

**The characters.** Three, named in the words the game already has for an
officer's nature, so there is one vocabulary: "rash" is told as *bold*.
Each is the one planner with five of its numbers set another way, never a
second planner.

| | goes in at an enemy in sight within | pulls a unit out of the fight at morale | his horse ride at | within | his horse in reserve until the line fights |
|---|---|---|---|---|---|
| steady (the planner as it was) | 7 tiles | 30 | enemy missile troops on foot | 10 tiles | no |
| bold | 9 | 20 | any enemy | 14 | no |
| cautious | 5 | 40 | (they do not hunt) | 0 | yes, while a line fit to fight has not met the enemy |

All three go for the map's ground to fight for and hold it in the same way,
and wait on good ground (with no ground named) by the same seeded
temperament: see below for why.

**Seeded, in the spec, told by name.** At the muster of a battle against the
computer, `commander.js` draws from the seed (a stream of its own, so
nothing else drawn from the seed moves) a character, each a third, and a
name from his army's culture's names (`src/data/officers.js`, the officers'
lists), never one of his own officers'. Both go into the spec
(`sides[side].character`, `.commanderName`): a saved battle replays with
him, and the next day passes him on (`again`), so it is the same man. A
spec with no character (every battle before this, every harness that does
not ask, the army study's leagues) is played steady, number for number:
a test plays a whole battle both ways and compares every order.

**What the player is told.** His name and what is said of him: "You face
Lucius, who commands the enemy. He is said to be cautious." in his first
dispatch (after the ground to fight for), and "The enemy's Commander:
Lucius, said to be cautious" on the Army tab, over the enemy as he knows
it. Nothing else of the character reaches the browser (the fog test checks
that the view carries only `name` and `said`). A battle against a friend
has no such line. The muster does not tell it: the man is drawn with the
seed when the battle is made.
- Guessed: that a reputation is something his side could know (the
  point-of-view rulings), and that a character never noticed is wasted.
  The other reading: he is told only the name, and learns the character by
  fighting him (or by a dispatch that remarks on it after a few turns).
  Changing it is one line in `enemyCommanderView` and one in the first
  dispatch.
- The reputation is always true. Another reading: said to be cautious, and
  sometimes not.

**Measured: equal.** `node src/harness/character-league.js --rounds 4`:
each character against each other, the same faction on both sides, all 20
factions, every map with its ground to fight for and the twelve-hour day,
each pairing from both ends of the field; 2,880 battles, all ended. Share
against the field (a win 1, night a half): steady 50%, bold 49%, cautious
51%. Pairings: steady-bold 50/50, steady-cautious 50/50, bold-cautious
48/52. With no ground to fight for (`--none`, 1,440 battles): steady 48%,
bold 49%, cautious 53%; worst pairing 47/53.

**Measured: different** (each against itself, with the ground and the day):

| | battle length | first contact | decided by the ground | an army broken | ended by night |
|---|---|---|---|---|---|
| steady | 187 min | 57 min | 36% | 62% | 3% |
| bold | 148 min | 53 min | 35% | 65% | 0% |
| cautious | 193 min | 56 min | 43% | 53% | 5% |

First contact hardly moves: the ground draws both armies to the same place
at the same pace, whoever leads them. They differ in how they fight once
there: the bold man's horse are in at once and his men fight on, so his
battles are short and end in a broken army; the cautious man's horse wait
and his worn units come out, so his battles run longer and are more often
decided by the ground or by night.

**Against the player.** `messenger-league.js --battles 672 --policy planner
--day 720 --ground --character c` (the player's stand-in, a Commander on the
field, orders by rider, the map's ground, the day): the player won 45%
against steady, 45% against bold, 47% against cautious, 47% against the mix
the app draws (two points apart; the bound was ten).

**The Commander's odds.** `captive-league.js --battles 2000 --policy wait`:
1 in 18.9 against steady (unchanged), 1 in 18.2 against bold, 1 in 20.4
against cautious, 1 in 20.8 against the mix the app draws. Inside 1 in 17
to 1 in 24; `tables.COMMANDER` is not changed.

**Tried and dropped** (each measured against steady with only that changed,
160 battles, or the three together, 960):
- A bold Commander who leaves the ground to meet an enemy he sees coming
  ("sally"): 37% against steady, and 43 to 45% at shorter reach; leaving
  the missile troops on the ground did not help. The ground is worth more
  than going out to meet the enemy.
- A cautious Commander who waits on his own ground and goes for the map's
  only when his patience runs out or he sees the enemy on it: 19% against
  steady. Holding the map's ground for an hour wins the field, so waiting
  away from it loses.
- A reserve of foot kept back until the line fights: 33 to 37%, as the
  November planner found (its comment).
- Waiting on good ground with no ground named, by character (a bold man
  seldom, a cautious man always): with no ground to fight for, waiting is
  the stronger play, and the cautious man won 67% against the others and the
  bold 34%. So all three keep the seeded temperament as it was. The
  characters differ less in battles with no ground named (a player's
  choice, not the default).
- A cautious man pulling out at 45: 54% against the field; 40 brings him
  to 51%.
- Keeping the horse in reserve while the army has no foot fit to fight
  left the battle stuck (an all-horse Mongol army waited for ever): the
  horse wait only while there is a line fit to fight. The soak plays bold
  and cautious Commanders as well now (480 battles, no end of the day).

**The army study** (`src/harness/army-study`) and the other leagues
(`ground-league`, `faction-league`, `bought-league`) name no character, so
they are played steady, the planner their tables were measured with, and
stay comparable. `messenger-league` and `captive-league` take
`--character bold|steady|cautious|mix`; `messenger-league` also `--ground`.

**Left undone.** The player's own Commander's character (the other agent's
making of a Commander asks his kind); a fourth character; anything the
enemy Commander does on the field himself (he is not on the field: the
computer's side has no Commander there, as before); telling, after the
battle, how he fought.

### How officers acting on their Commander's intent were built (Claude's choices, open to change)

Builds the first item of "What comes after" in
`docs/design/point-of-view-and-messengers.md`: "Officers who act on their
Commander's intent when out of contact (veterans and above)". Zach's own
words it is built inside: a veteran "fills gaps the way you would";
"Personality sets the default (an aggressive officer attacks, a cautious
one fortifies), loyalty decides how hard he honors your intent, and
experience decides how well he reads it"; "once a long march starts, the
officer is the one who reacts to what he finds"
(`docs/design/officers-memory-delegation.md`); and, ruled out on
November 23, a level-30 officer as a "second" near whom orders arrive at
once ("The second perk is too powerful"). It stays out. The code:
`engine/command/initiative.js` (who may, and what he chooses),
`engine/battle/battle.js` (`ownJudgement`: what his unit sees, and the
order he gives himself), `tables.INITIATIVE`, the `initiative` event
(`narrator/turnNarrator.js`, `words.js` `ON_HIS_OWN`, the hotseat's
`render.js`), and `battle.ground` (the map's ground, set by the
orchestrator so that the officers know it).

- **Who.** An officer of veteran grade or above (13 battles; `INITIATIVE.FROM`),
  not disaffected, of a side whose Commander is on the field and free.
  Below veteran nothing changes: he carries on, or loses the thread as
  before. The computer's side has no Commander on the field, and no
  initiative. A held Commander's officers run their own units as before
  (`ownCommand`).
- **When he is out of contact.** No rider can get through to his unit
  (the riders' path rule, `command/messengers.js`), and none has for
  `INITIATIVE.WAIT` ten minutes (2: the same slack, `COMMAND.OVERDUE`, his
  Commander gives before he notices that no word has come). An order that
  reaches him, or a rider able to, is word: he obeys, and forgets what he
  chose. So a Commander in touch with his men commands exactly as before.
  **Guess:** "cut off or overdue" read as cut off only. A unit merely far
  off, whose Commander chooses to send nothing, does not act: acting there
  would be playing without commanding. The other reading, that a unit with
  no order for a long while acts too, is the question below.
- **What has plainly changed**, as his own unit sees it, and since he last
  had word (so it is never something his Commander already knew when he
  gave the order): the enemy has taken ground to fight for and he can see
  them on it (`groundLost`); half or more of his own men in his sight have
  broken (`friendsBroke`); the enemy he was sent at is beaten or gone
  (`quarryGone`); he is fought or shot at (`attacked`); his order is done,
  or he had none, and an enemy is in his sight (`done`). In that order, if
  several. Nothing from the engine's whole truth: enemies are those his own
  unit sees, the ground is the map's (which every officer knows), and
  where his Commander is, is where he was when the officer last had word.
- **What he does**, one of four orders that already exist: press the enemy
  (advance), go for the ground (attack toward its nearest tile), stand
  (hold), or fall back toward where his Commander was when he last had word
  (withdraw to that tile, then hold). By his nature: **bold** goes for the
  ground being lost, else at an enemy he can see, else holds; **cautious**
  holds good ground (`INITIATIVE.GOOD_GROUND`: hill or woods), else falls
  back toward his Commander; **steady** finishes what he was sent to do,
  and when it is done or cannot be done, holds. **Survival** tips it: one
  who looks to his men falls back when half his men are down
  (`INITIATIVE.BLED`) or the men about him break. **Glory** tips nothing
  (a guess: a bold man already goes at the enemy). **Loyal** officers read
  the intent as steady ones do, as they do when losing the thread; the
  disaffected act on nothing (they keep "half an ear").
- **The intent.** Orders carry no stated purpose today, so the intent is
  his Commander's last order to him. An order to stand (hold, defend, hide,
  ambush) is kept when he is attacked or sees the enemy; only the ground or
  the men about him being lost moves him off it. **Guess:** the other
  reading is that any change frees him.
- **Once.** He does not choose the same thing twice before he has word
  again, and is not told what he is already doing (a steady man with
  nothing to do who "holds" is not news).
- **No roll.** The choice is worked out from the battle's state, so a saved
  battle replays it (tested); no new random stream, and a battle with no
  veteran cut off runs exactly as before: every whole-battle fingerprint
  test passed unchanged, and `npm run balance`'s last table is unchanged.
- **His Commander hears of it in his report** (`initiative`, private to
  his side): when the next report from that unit reaches him, as with any
  news of it (`word.js`, `arrivalOf`), in words that make it the officer's
  judgement: "Decimus of Hastati, with no word from you, fell back toward
  you when he saw your men about him break". The dispatch tells late news
  with its age, so the web app needed nothing new to show it.

**Measured** (`node src/harness/messenger-league.js --battles 1344 --ground
--day 720`, the player's stand-in planning as the computer does; before is
the same harness on the tree before this, by `--root`; the new
`--veterans` puts every unit of his under a veteran):

| Army | Before: won, men lost | After: won, men lost | Officers who acted |
|---|---|---|---|
| A new Commander's (one veteran, with the elite) | 47.3%, 34% | 47.3%, 34% | none |
| All veterans | 47.3%, 34% | 47.3%, 34% | 35 times in 31 battles (2.3%) |
| All veterans, `--policy charge` | 43.0% | 43.0% | 20 times in 15 battles (1.1%) |

- A new Commander's one veteran rides with him (he leads the elite), so
  he is never cut off: nothing changes for a new player.
- All veterans, planner: what they did: 18 fell back when the men about
  them broke, 3 bold ones went at the enemy then; 5 went at the enemy with
  their orders done; 4 went for the ground being lost, 3 cautious ones fell
  back from it; 2 fell back with their orders done. In those 31 battles:
  6 won before and 6 after (2 battles changed hands, one each way), and
  his men lost 41.4% before, 40.8% after. Under charge: 15 battles, 3 won
  before and after, men lost 45.1% and 46.6%.
- So it moves no win rate, well inside the five points asked; it changes a
  battle here and there, and never decides many. It is rare because a unit
  is seldom cut off: in a quarter of battles one is at some point, for 2%
  of unit-turns, mostly briefly, an enemy passing between it and him.
- Of the 35, his Commander heard 30 within the same ten minutes (the unit
  had been cut off close by, and the way opened as the officer moved or the
  enemy did), 2 after 10 minutes, 2 after 30, and 1 never (the battle
  ended with no more word from that unit).
- Every soak battle ended (`npm run soak`). The Commander's odds of being
  taken (`captive-league.js --battles 2000 --policy wait`): 1 in 18.9,
  unchanged.

**Tests.** `src/engine/command/tests/initiative.test.js` (21): the rule by
grade, loyalty, nature, what he holds dear and an order to stand; and in a
battle: the twenty minutes he waits, going at the enemy, falling back
toward where his Commander was, going for ground the enemy took, falling
back when the men about him break, nothing for an officer a rider can
reach or below veteran or on the computer's side, the Commander hearing of
it only when a rider gets through, the enemy never, replay, and a new order
obeyed.

**Left undone.** Long missions for legendary officers (his own words,
November 23: "Being able to carry out long missions would be a great
feature for legendary 20+") are not this: a legend acts as a veteran does
here. Orders with a stated purpose ("hold the ford so the horse can
cross"), which would give him a truer intent than his last order. The
battle does not stop for the Commander when such a report reaches him; it
is in the dispatch at the next stop. The other first-company veterans of
a Commander who musters more than one are not measured in the app's own
battles, only in the league.

### How second weapons were built (Claude's choices, open to change)

Asked for as a roadmap piece, with the small details mine to decide (the
rulings it is built inside: November 23, "The balance needs to come from
the units themselves and the combination of weapons and armor ... Some
units should be best but can then cost more. It should have a grounding in
history"; November 24, "No firing on the move", and the Golden Bows' sword).
The rule and the measures are Part 8 of `docs/design/army-balance.md`.

**What is sold.** One second weapon beside the main one, by the weapon
data's own `stacking`: a thrown weapon (`stackable_ranged` with a reach
under `MISSILES.MIN_RANGE_M`: light and heavy javelins, throwing spears,
pila, plumbatae, throwing axes) beside a one-handed hand weapon
(`stacking: 'primary'`, not a bow or sling); a sword (`sidearm: true` in
`data.js`: the sword, gladius, xiphos, dao, longsword, akinakes) beside a
missile weapon. It costs its `sp`, or its `secondSp` where it has one;
culture, training and horse rules are any weapon's
(`builder.js`, `buildUnit`). The pick carries `second`; a battle unit
carries `sidearm` (a sword: `ratings.handWeapon`, as for the Golden Bows)
or `thrown` and `throws` (`world.js`). Choices, each mine:
- **Not beside a two-handed weapon.** The task allowed "a hand sidearm ...
  beside ... a two-handed one where history allows" (phalangites carried a
  sword). In this engine a pike unit never fights with anything but its
  pike, so a sword there would cost points and do nothing. Not sold. The
  other reading: sell it, and have men drop the pike for the sword when
  flanked or in rough ground: a new rule.
- **No javelins beside a two-handed weapon either** (the shield arm throws,
  and a two-handed weapon has none), nor beside a bow or sling.
- **Daggers, the pugio and the sickle are not sold as second weapons**:
  every missile unit fights with a knife already (`MISSILES.SIDEARM`),
  and they would buy nothing. Axes and maces as a bowman's sidearm (the
  Scythian sagaris) are not offered: swords only, kept simple.
- **A thrown weapon is never the main weapon**, even with a second: it is
  bought as the second ("javelins and a sword", not "a sword and
  javelins").
- **Elites.** The builder's exemption for an elite's thrown weapon (its
  javelins "in its men's hands") is gone: the Peltast Guard and the Blue
  Men carry the standard sword with the heavy javelin, the Sacred Spring
  Warriors heavy javelins beside the gladius (the doc: "gladii, javelins"),
  the Praetorians pila; Kush's Golden Bows' sword is now their `second`
  (it was `sidearm`). Silla's hwarang (sword and bow), Yayoi's spearmen
  (spear and bow) and Sarmatia's lancers (lance and bow) would need a bow
  beside a hand weapon, which the stacking rules do not give: left as they
  were.

**The throw** (`battle/battle.js`, "The throw at contact";
`ranged.thrownVolley`; `tables.THROWN`). One volley as a unit comes to
blows with an enemy, closing or closed on; one a tick, at the first enemy
it met (by name); both sides throw, then fight. Reckoned as a missile
volley (`MISSILES.RATE`, the weapon's damage and effectiveness against the
target's armour, the target's shield, woods), times `THROWN.CLOSE`, and its
losses shake morale as a volley's do (`SHOCK`). Two throws a battle
(`THROWN.THROWS`, a legionary's two pila). A new event, `thrown`, told in
the dispatch first among a unit's fighting ("threw their pila at ...";
the other side "met pila from ..."). `KIT.weapon.roman_pilum` is now
"pila" (it was "pilum", a word no player saw: the pilum was never sold).
- **"No firing on the move."** My reading, as the task suggested: the
  ruling was about archers shooting as they fall back; a throw at contact
  is part of the charge, so men on foot who marched to contact throw.
  **The other reading**: men must stand a tick to throw; then a unit that
  charges never throws, and javelins defend only.
- **At contact, not at range.** The salvaged ranges of thrown weapons (15
  to 35 m) are a tile or less; a volley at a tile before contact would
  need the throwers to stand a tick in reach of the enemy, which the
  planner does not do. At contact is the simple reading of "thrown as its
  men close or are closed on".

**Numbers, measured** (Part 8 has the tables): `THROWN.CLOSE` 2 put Rome's
re-armed usual army at 70% of the league; 1 at 58%, with pila worth less
than their price; 1.5 at 64%, with two professional units with pila level
with the same SP spent on a third unit (85% and 85% against the usual
armies). A sword at a bowman's belt at 2 SP lost to buying more missile
troops (slingers 51% against 69%); at 1 (`secondSp`), 73% against 69%, and
archers 68% against 51%. Throwing spears 1 -> 2 SP: at 1 they were the
cheapest edge (the best army the random search drew, 93%, carried them;
86% without, 88% with light javelins), with nearly a heavy javelin's bite
and open to any troops; at 2 the search's armies over 70% fell from 59 to
47 of 600, but its best stayed at 92-93% (two professional units in heavy
armour with heavy javelins). The ceiling before second weapons was about
90% on this base (three professional spear units in medium armour), not
Part 7's 88% (the best of that draw). I stopped after four rounds; what is
still out of line is in Part 8.

**Usual armies** re-armed where the history is a second weapon, each kept
inside its budget: Rome's legionaries pila, its velites light javelins, the
hastati in light armour to pay for them (the bronze breastplate of the
poorer citizen, Polybius 6.23); Macedon's peltasts and Thrace's spearmen
light javelins; Carthage's Numidian horse light javelins; Germania's axemen
throwing axes. Not re-armed for want of budget: Samnium (26 SP, spent) and
the Berbers (30, spent): their elites carry the javelins. No faction left
35 to 65%, so none was re-picked.

**Saved things.** `kitOf` carries `second` only when there is one, so an
army, roster or captured unit saved before reads as it was; a battle saved
before has no `thrown` in its spec and plays as before (its spec is what it
replays). A unit captured in battle keeps its second weapon (from the
spec's `sidearm` or `thrown`); an unknown second weapon is left behind.

**Tests retaken**: the whole-battle fingerprints (Rome against Han:
`asked-unchanged`, `messengers-unchanged`, old values in their headers);
`night.test.js`'s "men who ran" battle (Rome no longer ran in the day:
Mongolia against Han now, found by search); `held-commander.test.js`'s
battle in which Macedon's Commander is taken (seed 646 to 708); Rome's
roster prices in `roster.test.js` (the hastati 11 to 9 SP). `npm run
balance` is unchanged (no duel archetype carries a second weapon). The
Commander's odds (`captive-league.js --battles 2000 --policy wait`): taken
in 1 battle in 19.0, as on main (18.9).

### How the enemy catching a rider was built (Claude's choices, open to change)

From the messengers design's "What comes after": "The enemy catching a
rider and reading the order." Zach asked for what is on the roadmap and has
not ruled on the details; everything below is my choice. The code:
`engine/command/messengers.js` (`riders` now gives each rider's path;
`rodeOver`, `catcherOf`, `ridersTaken`), `engine/battle/battle.js` (the roll
as each ten minutes opens, `state.riderRandom`, `state.lostRiders`, the
`riderTaken` event), `engine/orchestrator/word.js` (`arrivalOf`) and
`orchestrator.js` (the stop, `ordersCarriedOut`), `narrator/turnNarrator.js`
and `words.js` (`RIDER_TAKEN`), `opponent/planner.js` (`forewarned`),
`web/battles.js` (`onTheRoad`) and `public/app.js` (the stop's words). The
numbers are `tables.RIDER_TAKEN`.

**The rule.** A rider sets out by the path he always took (the cheapest
way, a tile clear of every enemy he could see). The enemy moves while he
rides. As each ten minutes opens, the stretch of that path he rode in the
last ten minutes is looked over (not the tile he set out from, nor the unit
he rides to: there he is among his own). An enemy unit on the field and not
running, within its reach of any tile of it, may catch him on one roll:
- foot: within 1 tile (the eight-way count), 1 in 10;
- horse: within 2 tiles, 1 in 4.
Of several, the likeliest tries (horse first, then the nearest). A hidden
enemy can catch him too: he did not know to ride round it. One roll per
rider per ten minutes, on a stream of its own seeded from the battle's seed
(`riderRandom`), drawn on only when an enemy is near: a battle where none
comes near falls out exactly as before (tested). A battle with no
Commander on the field and no orders from a command post has no riders, and
is unchanged.

**What follows.**
- His order never arrives. The side that sent him is told nothing, ever,
  in keeping with "Yes but no word returns" (November 23) and "Notice when
  no word comes back": his Army tab still shows the rider on the road until
  he should have arrived (`state.lostRiders`, read by `onTheRoad`); after
  that the unit simply goes on as it was, and he notices it did not do what
  he asked. His side's stops are judged as if the rider were still riding,
  so the battle stopping tells him nothing either. Guessed: the other
  reading of the rider rulings is that a rider who does not come back is
  itself news after a while ("your rider to the hastati has not come
  back"); I took no word at all, as with any unit he hears nothing from.
- The side that caught him reads the order (`riderTaken`, its own side
  only). Its Commander hears of it with the next report of the unit that
  took him, at the rider's pace like any news; it stops the battle for him
  when it reaches him ("your men caught an enemy rider"). What he is told
  is the order in the game's own words, for which unit, and where:
  "Savaran took one of the enemy's riders in open ground 125 m south-east
  of North Ford (G3-NW), carrying an order for enemy spears: march to The
  Crownhill (E1-SE) and hold it" (a real battle: seed 25, Parthia against
  Kush). Never the other player's typed words, and no AI. He learns the
  unit's name and the order, nothing of where that unit is: the enemy's
  ledger is not touched.
- A Commander held by the enemy hears what his captors hear (ruled), so he
  may hear that they caught one of his own riders. Left so.

**The computer.** Its orders do travel by rider (from its best unit, as
built in step 3, marked `byCommandPost`), so the player catches them the
same way. When it catches one, the planner takes the place the order names
as where the enemy is going, for an hour (`TUNING.FOREWARNED`, 60): it is
added to the places it last saw the enemy, which it uses only when no enemy
is in sight and it is not holding good ground. An order with no place in
it (hold, advance on the enemy, attack a named unit) gives it nothing.
Guessed: the simplest fair use; it never learns more than the order said,
and only once word would have reached a Commander of its side (it has none,
so at once, as all its knowledge is). I did not measure this apart: it
changes few battles (below).

**Reports going back.** Not caught: orders only. News by rider is not a
rider with a path in the engine but a time each report arrives
(`word.road`), so catching it would mean a second build of the roll on
another shape, not nearly free. Recorded for later.

**On the map.** No mark where the rider was taken: the map drawing is
being reworked by another agent in parallel, and the dispatch line gives
the square. Screenshots of the dispatch at 390 px and desktop are in the
hand-back.

**Measured** (`node src/harness/messenger-league.js --battles 400`, which
now counts riders caught; `--no-catch` sets the chances to nothing on the
same seeds). Red is the player with his Commander on the field, blue the
computer, both sending orders by rider. Before is integration-16 (`--root`).

| | before | after |
|---|---|---|
| Planner: red won | 57% (229) | 57% (228) |
| Everyone in: red won | 46% (183) | 46% (182) |
| Planner on word, the map's ground, night, mixed characters: red won | 50% (198) | 50% (199) |

- How often (planner): a rider caught in 22% of battles (88 of 400); the
  player caught one of the computer's in 11% (45). Of all riders, 1 in 20 of red's (100 of 2068) and 1 in
  40 of blue's (61 of 2392); 93 of the 161 by horse. Sending everyone in:
  17% of battles, red caught one in 9%. Planner on word with the ground:
  20%, red caught one in 6%. In 30 real battles through the app (a rough
  player: everyone advance every third turn), the player's men caught one
  in 2.
- First tried: foot 1 tile at 1 in 4, horse 2 tiles at 1 in 2: a rider
  caught in 32% of battles, 1 in 10 of red's riders. Halved to the values
  above, for an event met now and then.
- The Commander's odds (`captive-league.js --battles 2000 --policy wait`):
  taken 1 in 19.0, as before (19.0). `npm run balance`: unchanged, every
  table.

**Guessed at**, besides the above: the reaches and chances (no source but
the rate aimed for: a formed unit of horse covers 5 tiles in ten minutes,
foot 2 to 3, a lone rider 10); that a rider can be caught near the unit he
rides to when the enemy is fighting it (he rides into that fight, as the
path rule lets him); that a unit in a fight can still catch him; that the
stretch looked over is the whole ten minutes' ride, with the enemy where
it stands at the end of it, not tick by tick.

### How the big map was built (Claude's choices, open to change)

From the ruling of October 14 ("keep 25m tiles and make the map much
bigger ... map size is a per-scenario setting"), the grid ruling of
October 21 ("a 2 km map is 20×20 squares"), and the standing work list
(`docs/REVIEW-2026-11.md`, section 5, item 6: "The 2 km map and scenarios
bigger than four units a side, once battles are slower"). Zach asked for
it to be built and has not ruled on the details.

**What a player meets.** At the muster the field list has "Greywater
(2 km)" after the four 1 km fields. Under it: its ground to fight for
(Elderby), and "A big field: each army comes in two lines. Behind your own
marches your faction's usual army again, raised for the day; its units are
called "second" ("second spears"), all of them answer to "second line",
and they go home when the battle is over." (`words.js`, `FIELD`). In the
tent the map opens on his army at the size a 1 km field always had on a
phone (15 px a tile), so the 2 km field is three screens wide; he drags or
pinches it, or uses + and −, and ⤢ shows the whole field in the window
and, pressed again, takes him back. On a desktop the wheel zooms about the
pointer and a mouse drag pans.

**1. Any map size.** The engine already took the map's own size
everywhere (`map.width`, `map.height`; the grid, deployment, sight, the
rider's road, the planner, the place finder, the hotseat renderer, the
server's views and the browser's map). Nothing in them assumed 40 by 40;
the one place that did was a test ("each 1 km square"), now "four maps of
1 km and Greywater of 2 km". A map may now say how many lines its armies
come in (`lines`, `createMap`); none says 1, and nothing changes.

**2. Greywater** (`src/data/maps/greywater.js`), 80 by 80 tiles, 20 by 20
squares (A to T, 1 to 20). The river Grey, two tiles wide, runs north to
south down the middle; the Old Road crosses it at Elderby, a village
about its bridge; Shepherd's Ford (north) and Ladyford (south) are the
long ways round. Greyhowe and Tor Down (hills), the Long Down and Windle
Ridge (ridges), Hanger Wood and Brackenwood (the drove lanes run through
them), copses, Mere Marsh and the Sallows. Places to name in orders:
Elderby, the Old Road, the two fords, the four heights, the two woods, the
two marshes, and the ground by kind ("the woods to the east", "the
ridge").
- *Fair by construction.* The south half is the north half turned about
  the middle, tile for tile (tested), and the two forming-up spots are
  each other's twins. Measured with both sides played by the computer
  (`ground-league.js --mode mirror --map greywater --rounds 4`, 80
  battles): west 40, east 34. The first drawing, nearly but not exactly
  twinned, gave 28 to 46 and 45 to 30 on two runs, so it was made exact.
- *Elderby is the ground to fight for*: the open ground of the village and
  the bridge, on both banks (52 tiles). The bridge carries the name
  "Elderby" ("Elderby bridge" is an alias), because a place is found by
  the name of the ground it stands on and an open field has none.
- *Where the armies form up*: on the Old Road, 21 tiles (525 m) short of
  Elderby, 1.35 km apart. The first spots were 11 rows apart across the
  road; two armies told only to press the enemy then marched past each
  other out of sight (sight is 150 m), so they were moved onto the road's
  line. With every faction pressing on (60 battles, `runBattle`, no day)
  every battle ended, 3.3 hours on average, the longest 25.

**3. Battles big enough for it.** Today a side fields 4 to 6 units: three
to five bought within its faction's budget and the free elite (4.5 on
average for the twenty usual armies; a player's roster is held to the same
budget). Measured on Greywater, the app's way (`--mode app`: a Commander
on the field, orders by rider, the computer's by rider, a day of twelve
hours, the ground; 80 battles a row; on the first drawing of the field, before it
was made exactly twinned and the forming-up spots moved):

| Armies | Units a side | Hours | Asked of the player | Ground decided | Night |
|---|---|---|---|---|---|
| as on 1 km | 4.5 | 2.5 | 11.4 | 7 | 0 |
| two lines | 8.1 | 3.5 | 16.7 | 10 | 0 |
| three lines | 11.7 | 3.8 | 18.1 | 10 of 40 | 0 |

The usual army alone on a 2 km field is thin (a line of four in a field
twenty squares across, the battle over in two and a half hours), so the
big field has two lines. **The second line** (`src/engine/army/secondLine.js`)
is each side's faction's usual army again, without a second elite:
"second legionaries", all answering to "second line", formed up with the
first (foot abreast, missile foot behind, horse on the wings). Against the
computer both sides have it; against a friend each side has its own;
Rome brings 7 units, the Celts 11. It is not the Commander's to keep: it is
not on his roster, his company takes no note of it (its officers are drawn
for the day, as the computer's are), and the computer's veterancy, matched
to his, is matched to his own men only. Saved in the battle's spec, so a
saved battle replays with it; the next day it comes back as it stood at
nightfall, like the rest.
- *Guessed*: Zach's "bigger budget on the big map". I read it as the
  field calling out more men, not as the player owning more: his roster is
  held to one budget at every field ("you cannot field an army over the
  supply threshold"), and a second budget he could not spend would leave
  him with half the computer's army. The other reading is a budget doubled
  on the big field for what he buys and marches; that changes the roster,
  the army screen and the buying rules (another agent's ground) and
  leaves him outnumbered until he has bought twice. Say if it should be so.
- *Orders to many units on a phone*: "second line hold" reads as an order
  to the whole second line (it is offered on the first turn's card among
  the examples); "everyone", a kind ("archers", "horse") and a name work
  as before. "legionaries" is the first line's legionaries only; the
  second are "second legionaries". Not built: "first line".

**4. The map on a phone and a desktop** (`public/app.js`, `map.js`,
`app.css`). Pinch, the + and − buttons and a finger's drag were there; new
are ⤢ (the whole field in the window, and back to your army at the zoom
you had: one thumb), the wheel (zooms about the pointer, on a desktop), a
mouse drag on open ground (pans, and gives no order; a drag from one of
your units is still an order), and the least zoom is now the whole field
in the window. A 1 km field opens exactly as before on a phone (tested:
15 px a tile). On a desktop the tent now fills the window and the map
scrolls inside its own box; before, the page itself scrolled 155 px past
the window on a 1 km field, and a 2 km field could not be panned up and
down. Counters at the opening zoom are 17 px across; a tap picks the
nearest of your units within 26 px of the finger (a 52 px target), as
before; the buttons are 44 px. Screenshots, phone and desktop, both sizes
of field: `/tmp/claude-0/-home-user-cohort-discord-bot/139f145f-6ee5-5bbb-83bf-96e084a41cbf/scratchpad/big-map/`
(made by `SHOT=.../map.png npm run test:browser`).

**5. Measured.** `messenger-league.js --battles 380 --policy planner
--day 720 --ground --character mix` (the player's stand-in plans as the
computer does, his Commander on the field, orders by rider), the four 1 km
fields against Greywater (`--maps greywater`):

| | 1 km fields | Greywater |
|---|---|---|
| Battle length | 154 min (2.6 h) | 197 min (3.3 h) |
| Turns the player is asked for | 12.0 | 15.1 |
| Ended by night, no winner | 1 of 380 | 5 of 380 |
| The stand-in's wins against the computer | 49% | 51% |
| Orders by rider | 14% | 14% |
| A rider's ride, median / longest | 10 / 60 min | 10 / 70 min |
| Rides of 50 to 70 minutes | 6 of 2,160 | 539 of 5,156 (10%) |
| Battles with a unit cut off at some point | 31% | 59% |

So the far wing is often an hour away by rider, as the design means, and
the battle is still played out in about fifteen asks, with nights rare.
The ground decided 11% of battles on Greywater (`ground-league.js --mode
app`, 80 battles; 18% in a run before the forming-up spots moved), against
31% on the 1 km fields: both armies reach Elderby, each holds its own bank
of it, and neither holds it alone until one breaks. The ground still pulls
both armies to the middle, which is its use.

*The Commander's odds* (`captive-league.js --battles 2000 --policy wait`):
on Greywater he is taken in 1 battle in 12.9; with one line a side on the
same field, 1 in 19.0, as on the 1 km fields. It is the bigger enemy army,
not the field. Not changed: see the question below.

*The server*: a turn played on Greywater (muster, an order, the computer's
plan, the view) takes 19 ms on average and 105 ms at most; a view 3 ms
(Crownhill: 19 ms, 64 ms, 2 ms). Sight and path finding on 6,400 tiles
needed nothing.

**6. The harnesses and the soak.** `mapChoices({ big: false })` gives the
1 km fields; every league and study keeps to them by default (their tables
read as they did), and `--map`/`--maps greywater` measures the big one
(`ground-league`, `messenger-league`, `captive-league`, which also add the
second line). The soak has a short section of its own: half the factions on
Greywater, two lines a side, a day, the ground, red played three ways (30
battles), and the hotseat's two scenarios with every opening (12): every
one ends. The rest of the soak is line for line as before; it runs 2 min 20
to 2 min 30 s (was 2 min 18 s). `npm run balance` is unchanged, every line.

**Left undone.** A map bigger than 2 km (the October proposal's 5 km).
The hotseat terminal's scenarios have no second line (their armies are
drawn, not factions'). "first line" as a name. The AI dispatch is told
nothing new.

**For Zach:**
1. On the big field each army comes in two lines: your own, and your
   faction's usual army again, raised for the day and gone after. Or should
   the big field instead let you buy and march twice the supply, as your
   own men?
2. On the big field your Commander is taken 1 battle in 13 (1 in 19 on the
   1 km fields), because the enemy's army is twice the size. Keep it (a
   bigger battle is a more dangerous one), or bring it back to 1 in 19?

### How each people's perks were built (Claude's choices, open to change)

Asked for as a roadmap piece, with the details mine to decide: the
"Cultural Perks", "Cultural Restrictions" and "Adaptation Perk" of the
owner's factions document (`docs/Context/final_20_cultures_complete.txt`),
as far as the game can carry them. Built inside the rulings of November 23
("The balance needs to come from the units themselves ... It should have a
grounding in history"). Every perk and restriction of the twenty, sorted
into true already, built, and left out with the reason, is Part 9 of
`docs/design/army-balance.md`; with the rounds and the measures.

**What was built.**
- **Perks are data and a small rule each.** A faction names its perks
  (`src/data/factions.js`, `perks`); `tables.PERKS` holds each perk's
  numbers and whom in the army it is for (`who`: all, the elite, levy and
  militia, missile troops, horse, horse archers, bought units). At the
  muster each of the faction's own units gets the keys of its perks
  (`engine/army/perks.js`); in battle `engine/combat/perks.js` reads them.
  A unit with none gets 0 or 1 from every rule, so the balance duels and
  every scenario without faction armies run as before (`npm run balance`
  is unchanged, line for line).
- **Every faction has a perk that acts in battle or at the muster**: Rome
  steadier (morale resistance +0.02); Macedon's Silver Shields seasoned
  (veterancy 10); Sparta breaks at morale 15, not 25, and its levy and
  militia are seasoned; Carthage 32 supply points (true before); Kush tires
  more slowly (wind x0.75), and its shooters shoot x1.25 with its horse
  beside them; the Berbers +0.5 attack against a bigger unit, and slowed in
  woods and marsh (x1.5); Sarmatia's horse take the parting blow at half
  weight; Han's bought units a fifth larger; Maurya's blows leave 0.9 of the
  enemy's armour; Silla +0.5 attack and defence on a hill; Persia saves one
  man in twenty a blow would fell; Parthia's horse +0.5 attack on open
  ground and half a charge's spike through braced spears (not 0.15), and
  its horse archers lose nothing shooting on the move; Germania and the
  Celts cross woods as open ground; Thrace +1 defence on a hill; Samnium
  +0.5 attack on hills and in woods, and breaks at 22 (the elite 20);
  Tibet's militia seasoned and its veteran mercenaries 7 supply points, not
  9; Mongolia's horse archers shoot riding at full; the Celts' surprise
  shakes x1.5; Bactria's horse +0.5 attack on an enemy fighting another;
  Yayoi's archers x1.25 with its spearmen beside them, and +0.5 defence to
  men who held their ground.
- **Restrictions are checked when an army is bought** (`engine/army/
  restrictions.js`, from `web/armies.js`, `checkArmy`), not when one is
  mustered (`battles.js`, `musterArmies`, passes `restrictions: false`):
  an army bought before keeps its units. On the army screen a choice that
  breaks a rule a unit or a count can break (no foot, at most one unit of
  horse) is struck through with the reason; a rule on the army as a whole
  (half of it heavy foot) is said of the army. Built: Rome half heavy foot;
  Macedon no levy or militia; Sparta and Thrace no veteran mercenaries;
  Carthage at most two units of professionals or veteran mercenaries; Kush
  and Yayoi no heavy armour; Sarmatia and Mongolia no foot; Maurya foot,
  shooters and horse; Parthia 10 supply points of levy and half on horses;
  Thrace nothing above light armour and shields; the Celts no trained
  shooters; Bactria heavy foot at most 30%; Yayoi one unit of horse. Every
  usual army keeps to its own (a test), so none was re-picked.
- **Shown** where he chooses his faction, at the muster, and on the army
  screen, a line each (`words.js`, `PERK_WORDS`: "**Woodsmen:** your men
  cross woods as easily as open ground."). Not in the dispatch.
- **No adaptation perk** (Part 9 says what each would need).

**Measured** (Part 9 has the rounds). The usual armies' league
(`usual.js league --seeds 4`, 6,080 battles): Sparta 39% to Rome and
Germania 64% before; Han, Maurya, Sarmatia and Yayoi 44% to Rome 64% after.
Pairings past 75/25: 30 of 190 before, 31 after. The Commander in the
league taken 1 in 31 before, 1 in 32 after. The random search
(`search.js --per 30`, now kept to the restrictions): its best army 92%
(93% before), 45 of 600 over 70% (47 before). The Commander against a
player who sends everyone in (`captive-league.js --battles 2000 --policy
wait`): taken in 1 battle in 21.7 (1 in 19.0 before); not retuned.

**Guessed, and the other reading.**
- **"Fight to the last man, until 50% casualties"** (Sparta), "break at
  30%, 40%" (Samnium): read as men who break later (a lower morale line),
  not as men who cannot break until they have lost so many. The literal
  reading won Sparta 97% of its battles (round 1): morale decides most
  fights here, and a unit that cannot break wins them.
- **"Cannot hire militia"** (Macedon): no levy either, the doc's reason
  being "professional training standards". The other reading bans militia
  alone.
- **"Maximum 2 SP (200 men) of professional soldiers"** (Carthage): two
  units of professionals or veteran mercenaries (a unit was 100 men and 1
  SP in the old blocks). The other reading is 2 supply points, which buys
  none at all.
- **"Heavy infantry"** (Rome, Bactria): foot with a hand weapon in medium
  or heavy armour, the elite counted as one unit of the army. The other
  reading counts only heavy armour, and Rome's legionaries (mail) would not
  count.
- **"Cannot field large heavy infantry formations"** (Kush): no heavy
  armour. The other reading caps the number of heavy units.
- **"Metallurgy deficit: without heavy shields, weapons or armour
  upgrades"** (Thrace): light armour and light shields at most, as the
  usual army was kept already. The other reading allows medium.
- **"Minimum 3 unit types"** (Maurya): foot, shooters and horse. The other
  reading counts any three kinds of kit.
- **Wootz steel** is every Mauryan unit's, free; the doc calls it "an
  expensive upgrade available to any unit". The other reading sells it.
- **Nearest honest things** where the doc's perk needs what the game has
  not got: Kush's desert heat-resistance as wind; Sarmatia's feigned
  retreat as a lighter parting blow; Persia's medical staff as men saved;
  Yayoi's rapid fortification as digging in where they stand; Parthia's
  "break defensive lines" as a charge that braced spears blunt less.
- **The strong get their gentler perk** (as asked): Germania woods, not the
  comitatus that never breaks; Thrace the hill, not veterans from the
  start; Mongolia the Parthian shot, not larger units; Rome's discipline
  set at 0.02 (0.19 put Rome at 73%, 0.05 at 65%).
- **Restrictions on an army already bought**: left alone, by the brief.
  Such an army is checked the next time he changes it; and the units that
  march are not checked (a Parthian may leave his levies at home).
- **Rome's restriction in the tests**: the army test's Roman army had too
  little heavy foot; its second slingers are now levy hastati in mail, and
  its legionaries militia, to stay in budget (`web/tests/army.test.js`).
  The bought-league's kinds a people may not buy (all-levy Rome, foot for
  Sarmatia) are left out of it and of the soak (`bought-league.js`).

**Outside the perks, one line** (`opponent/planner.js`): the computer's
foot missile troops press an enemy within 7 tiles at the least, as part 7
of the balance study built it, not within a cautious Commander's
`engage` of 5. With 5 a cautious Commander's crossbowmen (reach 6) marched
to and fro short of the enemy for ever, and a battle in the soak never
ended. Cautious wins 49% in the character league (48% before).

**Tests retaken**: the whole-battle fingerprints of Rome against Han
(`asked-unchanged`, `messengers-unchanged`, old values in their headers):
Rome steadier, Han larger. On ashford with no Commander the two battles now
run to the 150-turn guard, marching up and down either side of the ford;
not the perks' doing (it happens without them, Mongolia against Tibet on
ashford, seed 77), and the day ends such a battle in the app.
`held-commander.test.js`'s battle in which Macedon's Commander is taken
(Macedon's to Persia's, seed 708: Macedon's Commander, his Silver Shields
seasoned, is now taken only with his army all but gone, and none of some
thousands of seeds searched left the battle on a turn later).

### How the playthrough's fixes were built (Claude's choices, open to change)

From a whole playthrough of the game (`docs/REVIEW-2026-11.md`,
"Playthrough, November 24", P1 to P11). No rule changed; the engine, the
planner and `npm run balance` are untouched (its output identical, every
line).

- **The ground first among the first turn's examples** ("everyone take the
  Crownhill"). Measured through the API on Crownhill, five battles each:
  "everyone advance" lost 5 of 5 to the ground with no man lost; "everyone
  take the Crownhill" gave five real battles (12 to 27 turns). The other
  reading was to leave the examples alone and change the first turn
  (stop it when the enemy is first seen near the ground); that is the
  engine's, and left as D1.
- **Your turn, at the end, is the one the battle ended in**: the count of
  times this side was asked (`game.calls`), which is what the dispatches
  are numbered by. The replay keeps the battle's own stops (they are what
  the saved order log replays) and is told by the clock instead of a turn.
- **The battle's end in each side's words** (`words.js`, `BATTLE_OVER`),
  the reasons as the verdict already gave them on screen; first in the
  last dispatch, for every way a battle ends but night (which has its own
  line). The AI is given the same facts as before.
- **A friend's battle is "against a friend" until he chooses** who leads.
  Guessed: that knowing his faction before he has chosen is no part of the
  game; the other reading is that the lot's faction is a fair default to
  show.
- **A horse people's new unit** starts on horse with a sword (the first
  weapon a rider may carry, the sword if allowed); only when the usual
  starting unit is refused as it stands.
- **The AI's instructions** gained two lines: the Commander is "you", and
  ground not yet held an hour has not won the field. Not measured live
  again: the task allowed one AI battle, and it was spent finding this.

### How the grammar was widened (Claude's choices, open to change)

From the playthrough of November 24 (`docs/REVIEW-2026-11.md`, D4 and D13):
with no AI, the grammar did not read "everyone else hold", "the rest hold",
"legionaries go north 300m", "guard the bridge", "velites throw javelins",
"velites skirmish", "legionnaires", "evryone", "go around the left flank"
or "stay with the legionaries"; "everyone take the hill" went to the
nearest hill; the read-back said "The Crownhill" beside "Old Mill Bridge".
Zach: a new player with no AI must be able to give ordinary orders in
ordinary words and be understood, or be asked a clear question.

**What was measured.** 352 plain orders, as a new player types them on a
phone (`src/interpreter/tests/fixtures/plain-orders.js`): every kind of
order the engine has, units by name, kind, number, "everyone", "everyone
else", "the rest", "the second line"; places by name, grid square, compass
and distance, "the hill", "the ground"; typos, filler words, no
punctuation, several orders on a line. Each is run through the grammar
alone on every field it fits, with a real army mustered as the app musters
it (Rome mostly; Macedon and Parthia for their kinds): 1,609 readings.
`node src/interpreter/tests/fixtures/score.js` prints the table (add
`--by-order` or `--misses` for the detail); `plain-orders.test.js` holds it.

| | Before (main `07b6201`) | After |
|---|---|---|
| Read rightly | 784 (49%) | 1,508 (94%) |
| A fair "which do you mean?" (two woods, two fords) | 76 (5%) | 101 (6%) |
| Read wrongly | 68 (4%) | 0 |
| Not read | 681 (42%) | 0 |
| Orders understood on every field | 195 of 352 | 352 of 352 |

The first 262 orders were written before the work and the grammar was
taught them, so their rate flatters it. Two batches were written after, to
see how an order no one has tried fares. 60 "fresh" orders, run once
before any change for them: 208 of 296 readings right, 13 asked, 0 wrong,
75 not read (75% understood). Then 30 "held out", written last and run
once: 106 of 148 right, 2 asked, 0 wrong, 40 not read (73%). Both batches
were then taught what they showed (the table is after). Expect about three
in four of the orders no one has tried yet to be read, and almost none to
be read wrongly.

**What the grammar reads now** (`grammar.js`, `resolve.js`, `orders.js`;
the words in `words.js`, `PLACE` and `ORDERS_READ`):
- *Everyone else, the rest, the others, all others, everybody else*: every
  unit not named in the same set of orders, on that line or another.
  Alone, with no one else named, a question that says so.
- *Everyone except the velites, all but the velites; the first line, the
  front line; all troops, the men; the foot, the horse, the cavalry, the
  archers, the pikes* (kinds by what the units are: on horse, on foot, with
  a bow, sling or javelin, with a pike); *sarissa 2, spears 2* (a word of a
  name and its number).
- *Compass and distance*: "go north 300m", "move 300 m north", "go 2
  squares north" (a square is 100 m), "go ne", "legionaries 200m north",
  "advance 200 m east" (a march that way, not an advance on the enemy).
  "Fall back 200 m" falls back toward his own edge.
- *Guard, secure, protect, defend, take, occupy, take up position at, wait
  in*: go there and hold it. "Seize", "capture", "storm" stay what they
  were: attack a place.
- *Hold* in more words: stand your ground, stay where you are, stay in
  position, stay back, dig in, form up, defend here. *Advance*: forward,
  move up, push on, go get them, march on the enemy. *Fall back*: back up,
  run away, go back.
- *Typos*: a unit's name one letter off (two in a name of eight letters or
  more; "legionary" for legionaries; "legion", the start of one name), and
  the words an order turns on (advance, hold, north, everyone, woods ...)
  one letter off (two at ten letters or more); only when one word alone is
  that near, and never into a word when it is as near a unit's or a
  place's name.
- *Filler*: ok, now, please, "tell the legionaries to", "I want the hastati
  to", "have the velites", "send the legionaries to", "square C5",
  "legionaries, advance", "legionaries: advance".
- *Several orders on one line*: cut where the rest begins with a unit (or
  "everyone else") and every piece is an order the grammar reads whole and
  can place. A chain or a condition is never cut ("legionaries to C5,
  hastati to D6", "legionaries hold velites advance").
- *Chains*: "then D6" (a bare place), "then east"; "march north 200 m then
  hold"; "go to the woods and hide"; "hold until attacked, then fall back"
  (read as "hold, if attacked, fall back").
- *Places*: a name without its apostrophe, run together or apart, a letter
  or two off, or in part when only one name fits ("millers crossing",
  "crown hill", "the mill bridge"). "Behind the legionaries", "beside the
  hastati": where that unit stands now as he knows it (50 m toward his own
  edge for behind), and the read-back says so.
- *The ground to fight for*: "the ground", "the objective", its name, or
  the kind of ground it is ("the hill" on Crownhill and Thornwood, "the
  bridge" on Ashford and Greywater, "the gap" and "the pass" on Raven
  Ridge, "the village" on Greywater) is it, and the read-back says "the
  Crownhill, the ground to fight for, 550 m north". Where it is not of that
  kind, the nearest of that kind he knows, as before. (The app now gives
  the reader the ground: `web/battles.js`, `context`, one line.)
- *Skirmish, harass, fire and fall back*: for troops with bows or slings,
  the engine's fire and retreat, which is an advance (`skirmish.js`: only a
  unit pressing the enemy falls back), read back as the engine does it
  ("advance on the enemy until in shot, shoot, and fall back before any
  who come at them on foot"; on foot: "they cannot keep away from men on
  foot"). For men with no bow, a question.
- *Throw javelins, throw pila*: troops whose weapon is the javelin shoot;
  men who carry them beside a sword (velites, legionaries) are told they
  throw them as they come to blows, and offered two answers to tap:
  "velites advance" or "velites hold".
- *Stay with, follow, support, cover, escort* another of his units: the
  engine has no such order. A question that says so, offering where that
  unit stands now, or the same order for both.
- *Go around their left, flank them, hit them in the flank*: a question.
  Left and right are not his officers' to guess, so it offers the two ends
  of the enemy he has seen, by the compass ("round the north end of the
  enemy you have seen"), as a march there then an advance. With no enemy
  seen, it says there is no flank yet.
- *Keep going, carry on*: a unit keeps its order until sent another; said.
- *What it cannot read* is answered with the part it did not follow and
  five orders it does read, in his own units' names and on his field: "I
  know Legionaries, but I don't follow what you want of them: "go nuts".
  Orders read like: everyone take the Crownhill · legionaries advance ·
  legionaries to E6 · legionaries go north 200 m · legionaries hold".
- The first turn's "How to give orders" card (`web/public/app.js`, its
  text only) shows "Legionaries go north 200 m" and "everyone else hold"
  in place of a bare hold and fall back, and says several orders may go on
  a line with commas.

**D13, one rule for place names** (`words.js`, `PLACE.name`): a name that
describes the place takes "the", small inside a sentence ("the Crownhill",
"the Old Mill Bridge", "the North Ford", "the Merchant Road"); a name that
is the place's own takes none ("Harrow Bridge", "Raven Gap", "Thorn Knoll",
"Elderby"). The map's data says which: a name written there with "The"
takes it, and so does one beginning with a plain word of description (old,
north, south, long, low, high ...). Applied in the read-back, in "which do
you mean?" and in the dispatches (`turnNarrator.js`, `placeName`). The
map's labels keep the names as written there. The ground's names in the
map data already followed the rule.

**Guessed, and the other reading.**
- *"Everyone else"* is every unit not named anywhere in the orders sent
  together, not only on the lines before it.
- *"Stay back", "hold back"* are hold where they stand; the other reading
  is to fall back a little behind the others.
- *"Form up"* is hold; the engine has no formations to form.
- *"Scout ahead"* is advance carefully (half speed, on guard); the other
  reading is to search the ground where they stand.
- *"Skirmish"* is fire and retreat as the engine does it, for missile
  troops only; men on foot do not fall back from men on foot (ruled
  November 24), and the read-back says so rather than promise it.
- *"Behind the legionaries"* is 50 m toward his own edge from where he
  last heard they were; they do not keep it if the legionaries move.
- *"The archers"* is every unit with a bow, sling or javelin (horse archers
  and light horse alike); a unit whose own name is the word keeps it.
- *"The horse"* is every unit on horse, unless a unit is called "horse".
- *The D13 rule* reads "the" from the map's own spelling and a short list
  of describing words; the other way was to change the map data ("The Old
  Mill Bridge"), which is another agent's.
- *A typo near two units or two words* is not put right: a question.
- *A line of two orders* the grammar can read whole is now the grammar's,
  and costs no AI call; before, any line with "and" or a comma went to the
  AI. A line the grammar can read only half of still goes to the AI.

**The AI's path.** Its prompt, schema and model are unchanged; `npm run
ai:bench` was not run (it costs tokens). What changed around it: (1) fewer
lines reach it, since the grammar reads more whole, the follow and flank
questions among them, which the grammar now answers itself with choices
(the AI used to read "stay with the legionaries" as a march to their
square, which is now one of the two choices); (2) its readings go through
the same resolver, which now also knows "everyone else", kinds, typos in
names, loose place names and the ground to fight for: these only widen
what it can place; (3) the read-back's place names follow D13.

**Left undone, and what the engine would need.**
- *Following another unit* as it moves: a new order (go where a friend is,
  each tick). Not built.
- *Going round a flank* by left and right: needs the enemy's facing, which
  the Commander is never told. The ends of what he has seen are offered.
- *Throwing javelins from range* for men who carry them beside a sword:
  they are thrown at blows only (part 8 of `docs/design/army-balance.md`);
  a ranged throw would be a new rule.
- Conditions the engine does not have ("unless", "until" anything but
  "until attacked", "when the horse arrive") are left to the AI; with no
  AI, they are a question.

### How the app's rough spots were smoothed (Claude's choices, open to change)

From the playthrough of November 24 (`docs/REVIEW-2026-11.md`, D5 to D10
and D12). Zach asked for the game to be solid and for no small questions;
each was decided here. No rule changed: the engine, the planner and
`npm run balance` are untouched.

- **D5. Army changes are kept in the page as they are made**, not warned
  about. Every change on the army screen (a unit bought, changed,
  dismissed, let go, even a unit half chosen) is kept in this browser at
  once; leaving by "Muster", a link or a reload loses none of it, and the
  screen opens with it ("Your changes from last time are here, not yet
  kept"). "Keep this army" is still the moment it becomes his army; the
  muster says plainly when changes wait unkept, and "Undo your changes"
  drops them. Chosen over a warning before leaving because a warning can be
  tapped through, and a phone's back gesture or a closed tab gives none;
  this cannot lose his work. The other reading was a draft on the server:
  it would follow him to another device, at the cost of a new route and
  saved state for no gain he asked for. Changes made to an army that has
  been kept again since (from another tab) are dropped, not merged.
- **D6. The Commander is "you" wherever the player reads about his own**:
  Your officers ("Your record", "Your army is ready to muster", "Buy your
  own army", "You were killed at ..."), the army screen, "Who leads?", the
  muster's buy line, an officer's record ("given up ... for your
  freedom"), and the server's refusals while his army is in the field
  ("Your army is in the field ..."). Left as "he": officers, the other
  side's Commander, and the refusal when choosing among several of your
  Commanders one whose army is out, which names him so you know which.
- **D7. A battle fought on the next day is one battle.** On the record,
  in the company's count, in each officer's record and in "Your battles"
  it is one, under its first day's title, "fought over two days", with
  the last day's verdict. Built in the web app, not the engine: the
  company is written in each day as before (so the wounded, the fallen
  and a unit's losses of the first day stand), and when a next day is
  written in, `oneBattle` (battles.js) takes back what counted it twice:
  the battle count, each unit's battles toward an officer, an officer's
  second line in his record and his second day's experience, and what the
  men banked twice (each unit's total experience is the lesser of before
  and after the second day: the experience its fallen took with them stays
  taken). His loyalty moves with each day's outcome, as it did. The day
  before stays in the browser's list until its next day exists, then the
  list leaves it out. A battle night ended with no next day reads "Night
  fell, and neither side had won". Guessed: that the men should bank it
  once too (the task named only the officers); the other reading is that
  two days' fighting is two days' experience for the men.
- **D8. Labels on the map are placed together, last**: yours first, then
  the enemy in sight, then word by rider, then the enemy last seen; each
  goes under its cluster, a line or two lower, or above, wherever it lies
  on the fewest labels already placed and on the ground's own name. The
  enemy's are worded as the rest of the app words them ("enemy praetorian
  guard", "3 enemy units", "enemy, last seen 20 min ago"), and the Army
  tab's list of the enemy says "Enemy legionaries". Each enemy counter
  also carries a mark of its own, a corner cut in ink, so colour is not
  the only difference. A tap on your own stack already names them; a tap
  on the enemy's does not (left: it would need the place hint to list
  enemies, and the Army tab does).
- **D9. A unit's kind in words is worked out from its whole kit**
  (`words.js`, `kindWords`), not its weapon alone. On horse: horse
  archers, lancers (the kontos), light horse (javelins), else cavalry. On
  foot: archers, crossbowmen, slingers, skirmishers (javelins in hand, or
  javelins with no more than light armour and a light shield), pikemen,
  spearmen, heavy infantry (medium armour or more, or a heavy shield),
  else infantry. Quality reads as an adjective ("tribal", "mercenary").
  Checked against every usual army and elite of the twenty factions; the
  words that changed: Rome's velites (levy heavy infantry to levy
  skirmishers), Macedon's peltasts (professional spearmen to professional
  skirmishers), Thrace's spearmen and peltast guard (to skirmishers),
  every slinger unit (archers to slingers), Han's crossbows
  (crossbowmen), every pike and sarissa unit (pikemen), every kontos unit
  (lancers), every bow on horse (horse archers), Numidian horse and the
  Blue Men (light horse), Germania's framea men (heavy infantry to
  spearmen), and foot with swords or axes and no more than light armour
  (Gauls, Iberians, Berber swordsmen, Han swords, Celtic warriors, German
  axemen, rhomphaia men: heavy infantry to infantry). The engine's `role`
  (army/builder.js, `roleFor`) is not changed: it is not shown to the
  player now, and it is what orders find units by ("heavy infantry
  advance") and what the computer's planner and the order reader use, so
  changing it would change how battles fall out. The other reading was to
  change `roleFor` itself, one rule for both; it would need the
  interpreter's and the planner's owners. Guessed: that Thrace's
  spear-and-javelin men are skirmishers (they are the Thracian peltasts),
  though the faction names them "spearmen".
- **D10. After a turn the map comes back to your army** unless you moved
  it yourself since the turn began (since the map opened or the last
  dispatch came in): a scroll the page made itself does not count, one by
  finger, mouse, wheel, pinch or button does. The other reading of "since
  the turn began" was "since you sent your orders"; that would undo a look
  at the enemy taken while writing them. Two buttons at the top left of
  the map, "Your army" (the whole army in the window, zoomed out if it
  must be, no further than the whole field) and "You" (the unit you ride
  with, or where you are held; hidden with no Commander on the field).
- **D12. A Commander made from a friend's link leads at once**: the
  making screen marks him for that battle in this browser, and "Who
  leads?" takes him straight on (also after buying his army first). If
  that fails (the battle began meanwhile), the choice is shown as before.

### How the first battle, being asked, and forming up were built (Claude's choices, open to change)

From the playthrough of November 24 (`docs/REVIEW-2026-11.md`, D1, D2 and
D11), inside Zach's rulings: holding the ground alone for an hour wins; no
word comes back from a lost rider; orders go by rider; the day is twelve
hours; "each Commander asked only when he has something to do"; "Holding
for several turns would still get interrupts from passing enemy troops".
None of those changed.

**How it was measured.** A new harness, `src/harness/first-battle.js`,
plays a new player's battles through the server's own battle store, as
the app does: a new Commander of each faction in turn, on the field with
his best unit, his words read by the grammar (no AI), his orders by
rider; the computer's Commander's character from the seed, its orders by
rider; a day of twelve hours; the field's ground. He plays one of four
ways: `--play advance` ("everyone advance", then nothing), `take`
("everyone take the Crownhill" and the like, then nothing), `planner` (he
plans as the computer does, each time he is asked), `hold` ("everyone
hold"). 80 battles a field each, the same seeds before and after.

**What was wrong, in numbers (before).** On Crownhill "everyone advance"
won 3 of 80 (4%), with no blow struck in 55: his men marched east to look
for the enemy while the computer walked onto the hill. "take" won 24%,
the planner 29%. Marching alone to the Crownhill, every faction on
average, the west's first unit set foot on it after 106 minutes and the
east's after 86 (half of each army: 191 and 163); between equal armies
played by the computer the east held the hill first in 185 battles of 200
and won 60% (`ground-league.js --mode mirror --rounds 10`).

**1. Both armies as far from the Crownhill by marching time.** The west
must file over the one bridge (Harrow Bridge) and through the woods; the
east has the road north to the ford. The east army now forms up on that
road further south, at (30, 29) (it was (27, 23)): 746 m from the hill as
the crow flies against the west's 587 m, but as long to march. First unit
on the hill after 104 and 107 minutes, half the army after 140 and 146.
I tried a dozen places for one army or both; this one keeps the west
where it was, and was the fairest across three measures (the mirror
league, the app's league, and the first battle). Tested: "on Crownhill the
two armies are as long marching to the Crownhill".
- The other fields were already within ten minutes by the same measure
  (first unit on the ground: Ashford 28 and 29, Thornwood 27 and 27, Raven
  Ridge 19 and 24), so they were left.
- Guessed: that the place to move is where an army forms up, not the
  ground (moving the ground was tried before, "How each map's ground to
  fight for was built"). This changes every battle on Crownhill.

**2. "Advance" with no enemy known goes for the ground.** Before, a unit
told to advance with no enemy seen or last seen went to look for him:
straight across to his side of the field. On Crownhill that is away from
the hill. Now, where the battle has ground to fight for, it makes for the
ground instead, each unit to a tile of it no other of its side has taken;
once an enemy is seen or known, it presses him as before (`battle.js`,
`toPress` with `toGround`, `groundFor`). Only an order to advance (or to
attack an enemy lost from sight, which presses as advance does): a side's
standing order to advance still goes looking, so the computer's idle
units behave as they did. With no ground, advance is as before. Tests:
"told to advance with no enemy known, an army makes for the ground to
fight for, each man to a tile of his own"; "told to advance with no ground
to fight for and no enemy known, an army goes looking toward the enemy's
side, as before"; "an army that knows where the enemy is advances on him,
not on the ground".
- Guessed: that a Commander who says "advance" means "go and fight for
  the field", and the field is fought for on its ground. The other
  reading: advance means find the enemy wherever he is; then the ground
  is reached only by naming it, and a new player must be taught that.
  The read-back still says "advance on the enemy" (`words.js` untouched).

**3. When he is asked: nothing new was needed.** Each piece of news the
task proposed already calls him:
- the enemy first seen: `sighting`, when the word reaches him;
- the enemy first holding the ground alone: `objective`, every side at
  once;
- the enemy close to winning by it: at 30 minutes left
  (`GROUND.CLOSE_MINUTES`).
Across all 1,280 battles of the four plays, before and after, no player
lost by the ground without having been asked while the enemy held it.
But the half-hour notice, and even the call when the enemy first holds
the ground (an hour left), come too late to act on from where the armies
start: 104 to 146 minutes' march on Crownhill, 20 to 46 on the other
fields. So on Crownhill the call that matters is the first one: he must
be moving from the start, which "advance" and "take" now both do. A
Commander who holds from the start is still asked when the enemy takes
the hill, and loses (80 of 80, before and after); that is his choice, and
the muster tells him the ground is what the field is fought for.
- Guessed: that no earlier call should be invented (say, when the enemy
  first marches for the ground, which no one of his can see). The other
  reading is a scout's report of the enemy's march; that would be a new
  kind of news, and was not built.

**4. Light shooting does not call him back again for an hour.** A free
Commander was called back every ten minutes while any shot reached his
men. Now (`orchestrator.js`, `smallFire`; `tables.FIRE_NEWS`): once he has
been called with news of shooting, more shooting calls him again only
after `QUIET` (an hour), or at once if it grows: a unit of his losing
`HEAVY` (5%) of its mustered men to it in ten minutes, a unit of his down
to `SHAKEN` (50 of 100) in heart as its report has it, or a shooter he
did not know of before. A fight hand to hand, a rout, a new sighting,
ground changing hands and orders carried out call him as before, on
their own account. The shooting is still told, in full, in the next
dispatch. Passing enemy troops still interrupt a hold (a sighting).
Tests: "light shooting by an enemy he knows of calls a free Commander
back once, then not again for 60 minutes unless it grows" (the Raven
Ridge case, slingers taking a man a volley from men who hold: asked 18
times in three hours before, 3 now); "shooting that costs a unit of his a
heavy share of its men calls him back at once".
- Guessed: an hour, 5% and half his heart. The other reading of "unless
  it grows" is that losses add up over the hour; I took them per ten
  minutes, so slow bleeding is told at the hour.

**5. Units sent to one place form up beside one another.** Two or more
units of a side given the same move, stand or fall back to one tile in
one turn (and nothing after it) are given a tile each about it, in a line
across the way the enemy lies (seen or last seen; else his edge of the
field), the middle of the line on the spot; off water, on ground joined
to the spot within three tiles (not across a river from it), keeping to
the spot's kind of ground (the hill) while it can, a second rank behind
when the first runs out; each unit to the place on its own side, so none
cross (`battle/formUp.js`; `tables.FORM_UP`). Done as orders reach the
battle, so the computer's orders get it too, and the planner needed no
change. Attacks (on a place or an enemy), hiding, searching, ambushes and
advances are left as they were: units sent into the same fight go
together. Tests: "units sent to one place by one order form up beside one
another there, one to a tile, the first on the spot"; "units sent into
the same fight are not pushed apart"; "one unit sent to a place, or units
sent to different places, go where they were told"; "forming up keeps off
water, and to the place's own side of it".
- Guessed: one order or two naming the same tile in the same turn are
  treated alike (the engine sees only units and places). The other
  reading is that only "everyone X" forms up; then two lines naming the
  same tile would still pack.
- Measured (`take`, 80 battles a field): times his units were packed on or
  beside the ground, Crownhill 189 -> 123, Ashford 485 -> 294, Thornwood
  501 -> 401, Raven Ridge 516 -> 159. What is left is packing in a fight
  (pushes, men stepping in beside a friend) and on the road: the
  playthrough's "280 men packed onto one spot" on Crownhill was the west
  army filing over the one bridge, which forming up at the end does not
  touch. Left as it is.

**A new player's first battle, after** (80 battles a field, won, before
-> after):

| Field | "everyone advance" | "everyone take ..." | the planner | "everyone hold" |
|---|---|---|---|---|
| Crownhill | 4% -> 43% | 24% -> 45% | 29% -> 50% | 0% -> 0% |
| Ashford Vale | 58% -> 53% | 50% -> 33% | 63% -> 63% | 0% -> 0% |
| Thornwood | 46% -> 48% | 28% -> 23% | 43% -> 40% | 0% -> 0% |
| Raven Ridge | 73% -> 44% | 49% -> 60% | 58% -> 58% | 0% -> 0% |

On Crownhill "everyone advance" now has blows struck in every battle (55
of 80 had none), his men losing 129 on average and the computer's 162 (18
and 31 before). He won 34 (33 by breaking the enemy's army), lost 44 (37
by the ground, 7 by his own army breaking), 2 ended by night. He is first
asked again after 60 to 140 minutes (median 90), when his men on the
march to the hill first see the enemy. On Raven Ridge "advance" fell from
73%: it used to march straight at the enemy and now goes for Raven Gap;
44% is in line with the other fields. "take" on Ashford and Thornwood
moves both ways with the seeds (40 battles a field gave 35% and 20%); the
planner, which forms its own lines, barely moved. Tested: "a new player
who orders 'everyone advance' on Crownhill and nothing more gets a real
battle: blows struck, and some won"; "a new player is never lost by the
ground on Crownhill without being asked while the enemy held it".

**Turns he is asked a battle** (`take`, before -> after): Crownhill 13.4
-> 13.1, Ashford 11.6 -> 11.9, Thornwood 14.3 -> 13.2, Raven Ridge 12.3
-> 13.8 (its battles ran 132 -> 174 minutes; per hour of battle 5.6 ->
4.8). Calls for shooting: 196 -> 112, 245 -> 167, 254 -> 161, 184 -> 211
(Raven Ridge's longer battles). The commonest call is now ground changing
hands (every side, each time), which this did not touch.

**The other leagues, before -> after** (main at 07b6201 against this):
- `npm run balance`: unchanged, every line.
- The ground league, mirror (`--rounds 10`, 200 a field), west's share of
  battles won: Crownhill 40% -> 52% (the east held it first in 185 of 200
  -> 94); Ashford 51%, Thornwood 43%, Raven Ridge 54%, unchanged. As the
  app plays (`--mode app`): Crownhill 39% -> 49%; Ashford 61% -> 60%,
  Thornwood 52% -> 51%, Raven Ridge 61% -> 61%.
- The character league: steady 51%, bold 49%, cautious 50% -> 50, 50, 50.
- The messenger league (`--battles 400 --policy planner --day 720 --ground
  --character mix`): red won 50% -> 55%; 11.9 -> 11.1 turns a battle;
  asked for shooting 12% -> 7% of his turns.
- The Commander taken (`captive-league.js --policy wait`): on the 1 km
  fields 1 in 21.5 -> 1 in 20.4 (2,000 battles; the 1 in 21.7 written
  before was measured before later work); on Greywater 1 in 10.8 -> 1 in
  10.8 (400 battles; 12.9 was written before later work).
- The soak: every battle ends; the computer's side 19.8 -> 20.6 player
  turns, faction armies 19.6 -> 20.1; the map's ground decided 146 -> 139,
  139 -> 154 battle minutes on average.
- Fingerprint tests retaken, the old values in their headers:
  `asked-unchanged`, `messengers-unchanged`, `attack-named-unchanged`,
  their Crownhill battles only (the east army's new place; with the old
  place they were as before). Four web tests that needed a battle where
  "everyone advance" and "everyone hold" stop for one side alone now
  muster with no ground (`objectives: []`), as other web tests chosen for
  other things do; one held-Commander test now allows his dispatch a line
  more than his captors' Commander's (he hears their unit at once, their
  Commander hears it by rider).

**Left undone.** Ground changing hands calls every side each time it
changes, and in a fight on the hill that can be several times an hour;
that is the ruling ("all sides know at once") and was not touched.
Packing on the road to a single crossing. The planner (another agent's)
was not changed.
### How armies were made to come to grips (Claude's choices, open to change)

Asked for by Zach (the game solid before anything is added): two armies led
by the computer's planner always come to grips, or one wins by the ground,
on every map, well before nightfall; and the computer does not sit still
against a player who does. Built in the planner only
(`src/opponent/planner.js`); no rule of the engine was changed, and
`npm run balance` is unchanged, every line.

**The study** (`src/harness/no-fight.js`, new). Plays battles as the app
musters them (the map's ground, the twelve-hour day, the computer's
Commander with a character, its orders by rider) on all five maps, under
each character, with each faction's usual army and a bought one (cheap,
slingers, veterans, horse) for the west: 1,140 battles a row. The west is
played four ways: the computer (with a character of its own: all nine
pairings come up), the leagues' stand-in for a player (his Commander on the
field, planning as the computer does), a player who sends everyone in, and
a player who gives no orders. `--none` takes the ground away (a battle
where the player named none), `--noday` the day too (as the whole-battle
fingerprint tests play). It counts:
- *came to nothing*: ended by night or the turn limit with each side
  having lost under a tenth of its men;
- *night*: ended by night or the turn limit at all;
- *two hours quiet*: a stretch of two hours in which no unit came nearer
  the enemy than the armies had ever been, shot, came to blows or took
  ground (positions replayed from the log's moves).

**Before and after** (came to nothing / night / two hours quiet / battle
minutes):

| West played as | Ground | Before | After |
|---|---|---|---|
| the computer | the map's | 0 / 2 / 1 / 156 | 0 / 6 / 0 / 158 |
| the computer | none | **21** / 55 / 125 / 219 | **0** / 6 / 19 / 183 |
| the player's stand-in | the map's | 0 / 4 / 5 / 160 | 0 / 8 / 2 / 160 |
| the player's stand-in | none | **7** / 23 / 109 / 207 | **0** / 6 / 64 / 188 |
| everyone in | the map's | 0 / 1 / 0 / 141 | 0 / 2 / 0 / 142 |
| everyone in | none | **7** / 13 / 28 / 182 | **0** / 7 / 10 / 177 |
| no orders | the map's | **48** / 48 / 48 / 133 | **0** / 0 / 0 / 106 |
| no orders | none | 0 / 51 / 228 / 307 | 0 / 58 / 230 / 330 |

By map, the computer against itself with no ground: Ashford 18 came to
nothing, 42 nights, 76 quiet, 340 minutes, first blow at 174 minutes
before; 0, 0, 1, 197 minutes, first blow at 92 after. Raven Ridge 3, 9, 40
before; 0, 4, 16 after. With no day at all, its Ashford battles ran 440
minutes on average before (some over two days), 196 after. By character
the battles that came to nothing were spread evenly before (steady 6, bold
9, cautious 6 with no ground) and are none for each after. The nights left
with the ground are battles fought all day: Thornwood's horse armies
fighting over Thorn Knoll till dark (1 before, 6 after, losses 16 to 72%).

**The causes, each with a seed that shows it.**
1. *Two armies searching blind pass each other.* With nothing seen, the
   planner left it to the engine's search, which goes straight to the
   enemy's side of the field and then over the ground nearest it. Two such
   armies, or one searching while the other holds its own crossing, march
   past each other out of sight. Ashford, Persia against Sparta, bold
   against cautious, no ground, seed 111: the Persians crossed by the
   bridge as the Spartans held the south ford; each then searched the
   other's side; no blow in twelve hours. Also Kush against Persia, seed 65.
   **Fixed**: a side that knows nothing of the enemy goes first to the
   map's ground worth fighting for, if it lies between the armies, and
   waits there half an hour (`TUNING.MEET_WAIT`; its Commander's `nerve`:
   a bold one 15 minutes, a cautious one 45); then to the good ground the
   enemy would hold (the crossing or hill this planner would choose from
   his side of the field, opposite its own); then it searches as before
   (`lookFor`, `meetingPlace`, `theirGround`).
2. *Crowded units pace either bank of a ford.* Two units pressing each
   other across a ford, each on a tile crowded with friends, take a step
   along the bank first (an equally short way) and then have no march left
   for the water; the next tick the other has stepped too, and they do it
   again, for ever. Ashford, Rome against Han, no Commander, seeds 1 and 2:
   the two whole-battle fingerprints that ran to the 150-turn limit; and
   Mongolia against Tibet, seed 77. **Fixed in the planner**: a unit going
   in at an enemy within 3 tiles whose way lies over a ford or bridge is
   sent into the crossing tile beside it (`intoTheCrossing`,
   `TUNING.CROSSING_NEAR`); a unit can always make one tile of ground, so
   it gets into the water and meets him.
3. *An army of horse holds beside the ground, never on it.* With no foot,
   the line was empty and the horse formed off its flank, a few tiles from
   the ground; holding it alone takes being on it. Raven Ridge, Mongolia
   against a player who gave no orders, seed 181 (and Ashford, Sarmatia
   against Rome, seed 61): night, no blow, 48 such battles in 1,140.
   **Fixed**: an army with no foot forms its line of horse, else of
   missile troops (`front`).
4. *A line called back to form up again.* A line that had formed short of
   the enemy and gone in was, the next turn, past its places, so not
   "formed", and was sent back to form up; then in; then back, for ever,
   while horse archers kept at the field's edge. Crownhill, Sarmatia
   against Macedon, the captive league's seed 3643740. **Fixed**: a unit
   past its place towards the enemy counts as formed.
5. *Ground off to a side is no meeting place.* Tried first with every
   map's ground: on Crownhill (the hill at the north edge) both armies
   marched away from each other, and against a player who gave no orders
   132 of 228 battles there ended in night. Only ground within 9 tiles
   (`TUNING.ASIDE`) of the line between the armies is used: Crownhill's
   is not, the rest are.

Not causes, as it turned out: a cautious Commander against a cautious one
(even with the rest before and after); missile armies that will not close
(the line of November 24, kept); the steady planner's holding of good
ground (its patience, 90 to 170 minutes, is waiting, not stalling: it is
most of the two-hour quiet stretches left against a player who gives no
orders).

**Found and not fixed** (each only with the leagues' stand-in who sends
everyone in every turn, in a league with no day; in the app the day ends
them, and men are fighting):
- Horse archers keeping out of reach of foot along the field's edge, the
  rest of their army spent and holding: Greywater, Carthage against
  Parthia, the captive league's seed 9559233.
- A unit rallied at no heart, sent straight back in, breaks at the first
  volley and rallies the same tick, over and over: Raven Ridge, Kush
  against Samnium, seed 14880801. An engine matter (rally), left alone.

**What the computer now does with no enemy in sight**: holds good ground
as before, if its temperament says so, until its patience runs out; then
marches to the map's ground between the armies, waits there (bold 15
minutes, steady 30, cautious 45), goes to look where the enemy would hold,
and only then searches the field. Against a player who gives no orders it
comes for him: with the ground, it takes the field in 106 minutes on
average (133 before, and 48 battles in 1,140 it never did); with no ground,
it finds him later than before (first blow at 163 minutes, 122 before),
for it looks at the meeting place and his likely ground first. Every such
battle still comes to blows.

**The steady Commander changed.** He was "the planner as it was, number
for number". His numbers are unchanged, but the planner under all three
characters changed (1 to 4 above), so he plays differently: he looks for
the enemy where he should be, steps into crossings, forms horse on the
ground, and does not call a line back. He also now has a `nerve` (1).
Measured again:

| | before | after |
|---|---|---|
| Character league (`character-league.js --rounds 4`, 2,880): steady / bold / cautious against the field | 51% / 50% / 49% | 52% / 50% / 49% |
| worst pairing | 51/49 | 52/48 (steady against bold, and against cautious) |
| each against itself: steady, cautious battle length; night | 188, 200 min; 3%, 5% | 170, 171 min; 1%, 2% |
| Messenger league (`--battles 672 --policy planner --day 720 --ground --character mix`): the stand-in's wins | 48% | 47% |
| Ground league, the computer both sides (`--mode mirror --rounds 20`, 1,600): west's share Crownhill / Ashford / Thornwood / Raven Ridge | 41 / 50 / 44 / 52% | 37 / 53 / 48 / 58% |
| night; decided by the ground; minutes | 62; 37%; 191 | 11; 41%; 167 |
| Ground league as the app plays it (`--mode app --rounds 5`, 400): west's share | 42 / 59 / 55 / 62% | 39 / 54 / 56 / 60% |
| The Commander taken (`captive-league.js --battles 2000 --policy wait`), 1 km fields | 1 in 21.5 | 1 in 20.4 |
| the same on Greywater (`--maps greywater`) | 1 in 11.5 | 1 in 11.4 |
| `npm run balance` | | unchanged, every line |

(The Commander's odds quoted above as 1 in 21.7 and 1 in 12.9 were taken
before later changes; main today gives 21.5 and 11.5, the "before"
column.) Raven Ridge's west share between two computer armies went from
52% to 58%: armies of horse now hold Raven Gap, and the west reaches it
first (283 of 400). Crownhill moved the other way, 41 to 37%. Neither
ground was moved: a question below.

**The soak** has a new section: a fifth of the study (456 battles: the
computer against itself and against a player who gives no orders, with
the ground and without, every map and character), failing if any comes to
nothing. On main the same section finds 6 that do. Every battle of the
soak ends, as before; it runs about two minutes.

**Tests.** `opponent/tests/grips.test.js` (new, 7): an army with no foot
holds the ground on it and takes the field from a player who gives no
orders; a unit across a ford steps into it, not along the bank; Rome and
Han on either side of Ashford's ford come to grips, where they paced the
banks to the turn limit; the meeting place and how long each character
waits there; no meeting place off to a side; the enemy's likely ground is
the one he would choose, wherever he truly stands; every map has somewhere
to look. `harness/tests/no-fight.test.js` (new, 3): how a quiet stretch is
counted, and a slice of the study for the computer against itself and
against a player who gives no orders. `planner.test.js`: a side that does
not hold now goes to look where the enemy would hold (the test said "the
engine's advance goes and looks"). The whole-battle fingerprints were
retaken (`asked-unchanged`, `messengers-unchanged`, `attack-named-unchanged`,
old values in their headers): the Ashford battles with no Commander now
end in 13 and 23 player turns, not 150.

**Guessed, and the other reading.**
- *Where to look first is the map's ground* even in a battle that has none
  to fight for (the place both Commanders know and the roads cross). The
  other reading: the middle of the field. On these maps the ground is near
  the middle except Crownhill's, which is left out.
- *Where the enemy formed up is known* (each field's forming-up places
  face each other), so the planner may guess the good ground he would
  hold. It never reads where he truly stands (tested). The other reading:
  a Commander knows only the enemy's edge of the field; then only the
  meeting place is left, and Ashford's stalls come back in part.
- *"Hold its nerve, sooner for bold, later for cautious"* was built as the
  wait at the meeting place (15, 30, 45 minutes), not as each character's
  patience on good ground, which stays the seed's for all three: in
  November a bold Commander who seldom waited won 34% and a cautious one
  who always did 67%. The other reading changes that patience by
  character; it would need the character league retuned.
- *Half an hour* at the meeting place. Waiting until any holding enemy's
  patience must have run out (three hours and more) fixed Ashford too, but
  against a player who never came out 37 battles in 1,140 then ended in
  night with no blow.
- *Fixed in the planner, not the rules*: the bank-pacing (cause 2) is a
  thing of how a crowded unit's path is chosen, and a player's own units
  pressing an enemy who presses back across a ford could still do it. The
  rule did not make fighting impossible for the computer once it steps
  into the water, so it was left; a question below.

**Left undone.** The two stand-in pathologies above. Against a player
who gives no orders and no ground to fight for, the computer is 40
minutes slower to find him than before. Raven Ridge's and Crownhill's
fairness between two computer armies.

**For Zach:**
1. Raven Ridge now favours the west 58 to 42 when the computer leads both
   armies (52 to 48 before): armies of horse now really hold Raven Gap, and
   the west gets there first. Move the ground (or where the armies form
   up), or leave it?
2. Your own men pressing an enemy who presses back across a ford can
   still pace the banks for ever if both are crowded (the computer now
   steps into the water instead). Should the rules make any unit going in
   across a crossing step into it first?

### How the first battle and coming to grips were put together (Claude's choices, open to change)

Both changes alter how battles fall out, so they were put together
(with the grammar and the app's rough spots, `integration-21`) and
measured again. Four things were done in putting them together:

- **The step into a crossing is the engine's now, for every unit.** A unit
  going at an enemy in its side's sight within `tables.CROSSING.NEAR` (3)
  tiles, whose way to him lies over a ford or bridge, steps into the
  crossing first (`battle/crossing.js`, from the planner's
  `intoTheCrossing`; `battle.js`, `overTheWater`, for advance, an attack on
  a named enemy, and a side's standing order to advance). The planner now
  simply orders "advance" and its copy is gone (`TUNING.CROSSING_NEAR`
  with it); its test calls the engine's. So a player's own units pressing
  across a crossing no longer pace the banks either. `npm run balance` is
  unchanged (a duel does not move).
- **The computer guesses where the enemy would hold from the field's own
  forming-up place for his edge** (`planner.js`, `theirGround`), where the
  field has one, not from its own start mirrored across the field: with
  Crownhill's east army further south the mirror no longer stood where the
  west forms up, and the planner's own test found it. The planner's other
  numbers are untouched.
- **Raven Ridge's east army forms up a tile nearer, at (31, 22)** (it was
  (32, 22)): on the combined code the computer against itself gave the
  west 59% there. Now both are 285 and 284 m from Raven Gap, first unit on
  it after 19 and 20 minutes (19 and 24 before), and the west wins 51%.
  The other fields were within 45/55 and were left. The test of equal
  marches now covers all four 1 km fields.
- **A bug the soak found once both were in**: an enemy in sight began a
  search afresh every ten minutes even when it was broken. A broken unit
  that could not get away (on Ashford, wedged at the bridge) kept the
  searchers walking up and down for ever, and the battle never ended
  (`battle.js`; Sarmatia against Germania, seed 27 of the soak's faction
  armies). Only an enemy not broken ends a search now. Tested: "a broken
  enemy left in sight does not begin a search afresh every ten minutes".
  No fingerprint changed with it.

Fingerprints retaken on the combined code, the planner's values alone in
their headers: `asked-unchanged` and `messengers-unchanged` (Crownhill and
Ashford's second seed), `attack-named-unchanged` (Crownhill; Thornwood is
back to its value before both). One web test's battle
(`held-commander.test.js`, `takenInBattle`) moved from seed 708 to 1477:
at 708 he was now taken with his army as good as beaten.

**The numbers, combined, against each change alone** (the same seeds):

| | before both | first battle alone | planner alone | combined |
|---|---|---|---|---|
| Crownhill, "everyone advance" | 4% | 43% | 4% | 45% |
| Crownhill, "everyone take the Crownhill" | 24% | 45% | 21% | 45% |
| Crownhill, the planner as player | 29% | 50% | 33% | 54% |
| Ashford, advance / take / planner | 58 / 50 / 63% | 53 / 33 / 63% | 55 / 46 / 64% | 50 / 30 / 58% |
| Thornwood, advance / take / planner | 46 / 28 / 43% | 48 / 23 / 40% | 45 / 31 / 45% | 50 / 28 / 39% |
| Raven Ridge, advance / take / planner | 73 / 49 / 58% | 44 / 60 / 58% | 70 / 50 / 60% | 43 / 40 / 56% |
| Computer against itself, west's share: Crownhill, Ashford, Thornwood, Raven Ridge | 40, 51, 43, 54% | 52, 51, 43, 54% | 36, 55, 48, 59% | 47, 49, 48, 51% |
| As the app plays (`--mode app`), west's share | 39, 61, 52, 61% | 49, 60, 51, 61% | | 52, 58, 50, 48% |
| Battles that come to nothing (`no-fight.js`, red computer / planner / charge / idle) | | | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| Character league (steady, bold, cautious) | 51, 49, 50% | 50, 50, 50% | 52, 48, 50% | 52, 50, 48% |
| Messenger league: red won; turns a battle; asked for shooting | 50%; 11.9; 12% | 55%; 11.1; 7% | 50%; 11.9 | 53%; 11.0; 6% |
| Commander taken, 1 km fields / Greywater | 1 in 21.5 / 10.8 | 1 in 20.4 / 10.8 | 1 in 20.4 / | 1 in 17.7 / 12.5 |
| Soak: computer's side, faction armies (player turns) | 19.8, 19.6 | 20.6, 20.1 | | 19.1, 17.8 |
| Soak: the map's ground (by the ground, night, minutes) | 146, 4, 139 | 139, 5, 154 | | 145, 0, 139 |
| `npm run balance` | | unchanged | unchanged | unchanged |

A new player on Crownhill still gets a real battle (blows struck in all
but 3 of 80 with "take", every one with "advance") and wins 45% with
either simple order. The soak ends every battle; "coming to grips" 456 of
456. The Commander taken 1 in 17.7 on the 1 km fields is more often than
either change alone (1 in 20.4 each): the captive league's player sends
everyone in every turn, and both changes bring armies to grips sooner.
Not retuned; set beside Zach's ruling on the odds before anyone retunes
them.

**Guessed, and the other reading.** That the step into a crossing belongs
to every unit (it is how men cross water, not how the computer thinks);
the other reading keeps it the computer's alone, and a player's own units
may pace the banks until he names the ford. That the field's forming-up
places are known to both Commanders (the planner's own reading, kept).

### How kinds of unit in orders and the follow order were built (Claude's choices, open to change)

Two gaps in orders, asked for on November 24 (Zach: decide, keep it simple,
record it). No rule of combat changed: `npm run balance` is the same to
the character, the soak ends every battle, and battles with no follow order
are the same event for event (`harness/tests/follow-unchanged.test.js`,
three faction battles fingerprinted on main at 832d94e; the older
fingerprint tests pass unchanged).

**1. The words on the Army tab work in orders** (`interpreter/kinds.js`;
`words.js`, `kindParts`). The unit lookup reads the kind the Army tab
shows (`kindWords`) before the engine's older role. The engine's `role`
is not changed: the planner and the duel matrix use it.
- *What he may type.* Each kind the screen shows, singular and plural, with
  or without "the", and the everyday forms: horse archers (mounted
  archers), light horse (light cavalry), lancers (lances), heavy infantry
  (heavy foot), archers (bowmen, bows), crossbowmen (crossbows), slingers
  (slings), skirmishers (javelinmen), pikemen (the pikes, pike, phalanx),
  spearmen (spears). A quality word before it narrows it: "levy
  skirmishers", "elite lancers", "professional skirmishers".
- *A kind word finds every unit whose shown kind ends in it*: "archers" is
  archers and horse archers; "heavy infantry" only those.
- *The screen wins over the old role.* Rome's velites (role heavy
  infantry, shown "levy skirmishers") answer to "skirmishers", not "heavy
  infantry"; Macedon's peltasts are skirmishers, not spearmen; "spearmen"
  in Macedon is the Silver shields alone, not the sarissa foot. The
  read-back names the units taken, as always.
- *A unit's own name keeps it*, as ruled when the grammar was widened:
  Thrace's unit called Spearmen (shown as skirmishers) is "spearmen";
  Germania's Skirmishers (slingers) are "skirmishers"; Parthia's "horse
  archers" is the unit of that name, not its Light horse, which the screen
  also shows as horse archers.
- *The enemy*: "attack their skirmishers" finds the enemy his side has seen
  by the kind his Army tab would show them as, from what the reports of
  them tell (weapon, javelins, armour, shield: reports now carry the last
  three where a unit has them, `orchestrator/reports.js`, `kitSeen`; the
  app passes them to the reader, one line in `web/battles.js`). Never how
  good the men are, which no report tells: "their levy skirmishers" is
  their skirmishers. An enemy called by its own name keeps it ("their
  spears" is the unit called spears). An enemy whose kind no report has
  told is not found by kind.
- **Guessed, and the other reading.** "Infantry", "the foot", "cavalry"
  and "the horse" stay every unit on foot and every unit on horse. The
  task read "the infantry" as the units shown as infantry; but every foot
  soldier is infantry whatever else the screen calls him, the fixture
  already wanted Rome's velites in "the infantry", and "the cavalry" that
  left out a Parthian's horse archers and lancers would surprise anyone.
  The other reading is the screen's word exactly: "infantry" the infantry
  and heavy infantry, "cavalry" the plain cavalry. "Archers" is no longer
  slingers and javelinmen too ("missile troops", "shooters" still are);
  where no unit is shown as archers, it falls back to the old, wider
  reading. "Spears" is spearmen, not pikemen; the other reading puts the
  pikes in it.
- Checked for every unit word on every one of the twenty factions' usual
  armies and elites, and a bought army (`interpreter/tests/kinds.test.js`).

**2. The follow order** (`battle/orders.js`, `follow`; `battle.js`,
`followed` and `stationBy`; numbers in `tables.js`, `FOLLOW`).
- *What he types.* Behind and out of the fight: "follow", "keep behind",
  "stay behind", "trail", "shadow". Beside, going at any enemy who comes to
  blows with it: "stay with", "keep with", "stick with", "go with", "march
  with", "ride with", "support", "escort", "accompany", "stay beside";
  and "guard", "cover", "protect", "defend" when the words after it are one
  of his own units (by name or by kind: "cavalry guard the archers").
  "Everyone else follow the legionaries" counts the legionaries as named.
  Several units named to keep by: each follower keeps by the nearest.
  A condition may go with it ("velites follow the legionaries, if
  attacked, fall back").
- *Its station.* Beside: a tile (25 m) to one side, across the way to the
  enemy, on whichever side of it the follower already is. Behind: two tiles
  (50 m, the same 50 m "behind the legionaries" already meant) on the side
  away from the enemy, judged from the enemy his side last saw nearest the
  unit followed, else from the far side of the field. The nearest open,
  passable tile to that. A unit within a tile of its station holds there,
  so as not to shuffle. It keeps station on where the unit it follows is
  making for this ten minutes (as far as it can go), not where it stood:
  units of one pace march abreast. Followers are planned after the rest of
  their side; with no follow order nothing is planned in a new order.
- *Its own pace.* Foot following horse fall behind. When the one followed
  is out of sight, the follower makes for where it was last seen going
  (the end of its march); there, if still out of sight, it holds. Told to
  follow as the order reaches it, it is told where the other unit stands.
- *Fighting.* A follower that is fought stands and fights. One told to
  guard (beside) goes at an enemy fighting the unit it keeps by, looking
  for a fight that ten minutes, then takes up its station again. One
  behind keeps out of the fight unless it is fought itself. Only blows
  count; being shot at does not call a guard in (the other reading: it
  would charge the archers shooting at them).
- *When it ends.* The unit followed breaks, is destroyed or leaves the
  field, or is lost from sight and not where it was going: the follower
  holds where it is, and its side is told (`followLost`, private, in the
  next report: "the legionaries broke, and the velites, who were keeping by
  them, hold where they are"). Any new order ends it. It never finishes on
  its own, so it does not end a turn early.
- *An order like any other.* By rider; in the order log (a saved battle
  plays back the same, `web/tests/follow.test.js`); on the Army tab
  ("keeping beside Legionaries"); in the read-back ("keep beside
  legionaries as they move, and go at any enemy who comes to blows with
  them"). **Guessed:** that guarding is a clause an officer may lose, as a
  condition is: a green officer told to guard keeps by the unit and, two
  times in three, forgets to go in when it is fought (counsel warns of
  it). Keeping behind is the plain order alone. The other reading counts
  nothing extra, so every officer goes in.
- *Not done.* The AI reader was not taught it: its schema is unchanged and
  the benchmark was not run; the grammar reads every form above, so such
  lines do not reach the AI. The computer's planner does not use it.

**Measured.** The plain-orders fixture (`node
src/interpreter/tests/fixtures/score.js`) now has 392 orders, 1,808
readings; 40 new ones for kinds and keeping by a unit, and the five
"follow" orders that wanted a question now want the order.

| | Before (main 832d94e) | After |
|---|---|---|
| Read rightly | 1,526 (84%) | 1,705 (94%) |
| A fair "which do you mean?" | 158 (9%) | 103 (6%) |
| Read wrongly | 25 (1%) | 0 |
| Not read | 99 (5%) | 0 |
| The 40 new orders (199 readings) | 48 right, 32 asked, 25 wrong, 94 not read | 197 right, 2 asked |

The 25 wrong before were kinds read by the old role ("skirmishers" took
no one or the wrong units, "heavy infantry" took the velites, "spearmen"
took the sarissa foot). The two asked after are "attack their
crossbowmen" on Greywater, where the enemy has two units of crossbows: a
fair question. The 352 older orders read as before (1,508 right), but for
the five follow orders, now orders.

Battles played by hand (the app's store, against the computer, seed 7):
- Rome on Crownhill, "velites stay with the legionaries, legionaries
  advance": the velites marched abreast of the legionaries, one or two
  tiles off, through the woods and up to the enemy, and fought when the
  crossbows came at them.
- "Praetorian guard guard the hastati, hastati advance": the guard kept
  beside the hastati, a tile off, all the way; when the hastati broke the
  guard held where it was, and the report said so.
- "Velites keep behind the hastati": the velites kept a tile or two on the
  hastati's western side, away from the enemy, and never fought; they
  broke when the hastati beside them broke.
- Macedon on Thornwood, "peltasts keep behind sarissa foot 1": behind the
  pikes, away from the enemy, until the pikes broke; then they held.
- Parthia on Ashford, "levy spears 1 follow the savaran, savaran go east
  600 m": the spears fell behind at once (the savaran out of sight inside
  the first hour), marched on to where the savaran were going, found them
  there and stood behind them.

### How taking ground, news of the ground, and rallying were mended (Claude's choices, open to change)

Four loose ends found by measuring and by play, inside Zach's rulings
(holding the ground alone for an hour wins; orders travel by rider; no
word comes back from a lost rider; the day is twelve hours; "each
Commander asked only when he has something to do"; "Retun commander taken
odds"). None of those changed. Measured against main at 832d94e, the same
seeds before and after; `first-battle.js` with 200 battles a field (80 was
too few: "take" on Crownhill read 45% at 80 battles and 51% at 200 on the
same code).

**1. "Everyone take the ground" lost on two fields. Cause: his men stood
beside the ground and watched the enemy hold it.** Ashford, Tibet, seed
14756 (`first-battle.js --play take`): the east's horse reached the Old
Mill Bridge first (20 minutes); his spearmen and pikemen came up to the
mill's west end (17, 20), found the tiles they were sent to taken, halted
and held, three units on one tile, beside the enemy. A stand is not
looking for a fight, and the horse were holding too, so no blow was
struck while the horse archers shot into them; the east held the bridge
alone for the hour and won at 80 minutes, having lost no one. Most of the
losses on Ashford and Thornwood went the same way (the computer's horse
on the bridge or on Thorn Knoll first). Not the causes, as it turned out:
where the line formed (at the bridge, as told), the near bank, or who
arrives first (within ten minutes on every field, "How the first battle,
being asked, and forming up were built").
- **Built** (`battle.js`, `groundFoe`; `tables.GROUND_FIGHT`): a unit sent
  to the ground to fight for, by a move or a stand there ("take",
  "defend"), or told to hold while standing on it, fights for it: while an
  enemy its side can see is on that ground (as near as holds it: the
  ground's own reach), it goes at him, looking for the fight, whatever its
  order; with no enemy there and holding, it goes back to its own place on
  the ground. The order is marked as it is given, before the line forms,
  so a unit whose place in the line lies just off the ground still counts.
  Its order is kept; any other order ends it. Not missile troops (they
  shoot from where they stand, as before) and not a unit rallied with no
  heart (3, below). The computer's units get the same rule: its planner
  sends them to their places with the same orders.
- Tried first: going at men a tile beside the ground too (`BESIDE` 1).
  "take" won 56, 50, 57, 47% and the planner as player 54, 63, 57, 54%:
  the planner pulled up too. At `BESIDE` 0 the planner is as before. Tried
  also: only at an enemy within 3 tiles of the unit; Ashford fell back to
  43% and Crownhill did not move, so not kept.
- Where the line forms and where armies start were not touched.

| A new player's first battle, won (200 a field) | before | after |
|---|---|---|
| Crownhill: take / advance / planner | 51 / 43 / 53% | 59 / 46 / 53% |
| Ashford Vale | 32 / 52 / 59% | 47 / 51 / 60% |
| Thornwood | 28 / 53 / 46% | 53 / 53 / 47% |
| Raven Ridge | 42 / 40 / 50% | 50 / 41 / 51% |
| Greywater (Elderby), take / advance (60 battles) | 20 / 42% | 50 / 50% |

"take" on Thornwood now costs him fewer men and the computer more (his
183 -> 173 a battle, the computer's 144 -> 153). Crownhill's "take" is now
59%, over the 55% aimed at: there the whole army stands on a broad hill
and now throws off each enemy unit that steps onto it (of the first 100
seeds, 26 changed outcome, 18 of them to his win, mostly battles the east
had won holding the hill alone). Left as it is: the new player who does
what the screen says on Crownhill wins a little more often than not, and
Crownhill is the field where "advance" is weakest. "advance" and the
planner moved within the noise (one to three battles in a hundred).
Greywater's Elderby, a village on both banks: "take" from 20% to 50%.
- Guessed: that a hold given to a unit already on the ground means "hold
  it", so it fights for it too. The other reading keeps a plain hold a
  plain stand; then the computer's units, which are told to hold once in
  their places, would not fight for ground they stand on while a player's
  would. Measured, it moved nothing.
- Tested: "a unit sent to take the ground to fight for goes at an enemy
  standing on it, rather than stand beside him and watch him hold it";
  "a unit sent to stand off the ground, beside an enemy on it, lets him
  be, as before"; "a unit holding the ground it took does not chase an
  enemy standing off it"; "a unit told to hold where it stands on the
  ground fights for it too".

**2. Ground changing hands called every side every time. Built**
(`orchestrator.js`, `groundCalls`; `game.groundTold`): each side is
called by the ground
- the first time it is taken, lost or contested;
- when the enemy comes to hold it alone, unless what the side was last
  called about was the enemy holding it;
- when the side itself takes it alone, having last been called because
  the enemy held it (he won it back);
- when a side holding it alone is `GROUND.CLOSE_MINUTES` (30) from taking
  the field by it, every side, as before (with the hour at 60 this is
  also the half-hour mark: one mark, not two).
Not when a fight sways over it: contested, the enemy's again, contested.
The ground's news is still told, in full, in the next dispatch (the events
are in the log as before; only whether it stops the battle for him
changed), and every other kind of news calls him as before. Only battles
that ask each side when it is wanted (a Commander on the field) changed.
- Measured (`first-battle.js`, 200 a field), calls for the ground: "take"
  Crownhill 1,058 -> 606, Ashford 741 -> 440, Thornwood 854 -> 427, Raven
  Ridge 655 -> 390; "advance" 1,062 -> 560, 740 -> 421, 766 -> 372, 799 ->
  398. But the times he is asked a battle barely fell (Crownhill "take"
  12.4 -> 12.2, Thornwood 13.0 -> 12.8, the others by 0.1): when the
  ground sways there is a fight on it, and the fight calls him at the same
  stop. Asked an hour of battle, all three changes together: "take" 3.3,
  4.1, 4.5, 4.6 -> 3.2, 4.7, 4.8, 4.8 (more fighting, shorter battles);
  "advance" 3.3, 4.5, 5.0, 5.0 -> 3.2, 4.5, 4.9, 5.0. The messenger league
  (672 battles): the ground was why he was asked 37% of the time -> 19%;
  11.2 -> 10.9 turns a battle, 4.4 -> 4.3 an hour.
- No battle was lost by the ground without his being asked while he could
  still contest it: in every battle lost by the ground of the 2,400 played
  ("take", "advance", the planner), he was asked after the enemy began
  the hold that won it and before it won (`first-battle.js` now counts
  this too: "in the hold that won it: 0").
- Tested: "the ground changing hands calls every side the first time,
  then a fight swaying over it does not call them again at every change";
  "the ground changing hands: the enemy taking it alone calls him, his
  winning it back calls him, the enemy close to winning by it calls
  everyone".
- Guessed: that "matters" is the enemy coming to hold it alone, his
  winning it back, and the close mark; and that being contested again, or
  the enemy's again after a contest he was already called about, is not.
  The other reading also calls him each time the enemy's hour starts
  afresh; it would bring back most of the calls.

**3. A rally loop. Cause:** a broken unit rallies with the morale it had
(ruled 2026-11-21: rallying brings back order, not heart), so at or under
the rout line; a Commander's order to go in sent it straight back, it
broke at the first blow, rallied once clear, was sent in again. A side's
standing order already kept such a unit (shaken) back; a Commander's own
order did not. **Built** (`battle.js`; the event `heldBack`; `words.js`,
`HELD_BACK`): a unit rallied with no heart left will not go at the enemy.
Told to advance or attack, it holds where it stands, looks for no fight,
and keeps the order: once its men take heart (an enemy broken near it, as
before) it goes in. Its report says so once for each order, in plain
words: "<unit> rallied with no heart left, and will not go at the enemy:
they hold where they stand, keeping your order, until a success near them
puts heart back in them". It can still be moved and fall back, and fights
if it is struck; it does not fight for ground (1).
- Measured (the captive league's stand-in, who sends everyone in every
  turn, 800 battles, `--policy wait`): a unit broken again within twenty
  minutes of rallying 1,751 times (2.19 a battle) -> 201 (0.25); the worst
  unit 31 times in one battle (Thornwood, Kush against Berbers, seed
  2550918) -> 2. Raven Ridge, Kush against Samnium, seed 14880801 no
  longer looped on main before this (later work changed that battle), so
  the Thornwood seed stands for it.
- Tested: "a unit rallied with no heart left will not go at the enemy:
  told to, it holds where it stands and its report says why"; "... keeps
  the order, and goes at the enemy once its men take heart"; "... can
  still be moved, and a steady unit beside it goes in as told".
- Guessed: the mark is the one the game already has for "no heart" (the
  rout line, `MORALE.ROUT_THRESHOLD`, as `isShaken` uses), not a new one,
  and heart comes back only as it did before. The other reading lets a
  unit go in again after a rest; that would need morale to come back with
  time, which the ruling of November 21 does not give.
- A web test changed (`web/tests/night.test.js`, the smallest change): its
  battle needed a unit of his to run from the field in the day; Mongolia's
  riders, rallied, no longer go in and break a second time, so it now
  musters Rome against Carthage, seed 1.

**4. Two smaller ones, left, and what each would need.**
- *Horse archers keeping out of reach along the edge for ever*
  (Greywater, Carthage against Parthia, seed 9559233 of the captive
  league). With the rally rule that battle now ends: Carthage's army
  collapses at 37 ticks (166 before), its shaken units no longer feeding
  themselves back in. The running itself is not mended: a missile unit
  falling back before men it can outmarch (`skirmish.js`, `fallBack`) can
  still back along the field's edge while there is room. It would need a
  skirmisher with its back to the edge (no tile further from the enemy)
  to stand, or a limit on how many times in a row it gives ground with
  nothing to shoot.
- *An army filing over one bridge packing onto one tile* ("280 men packed
  onto one spot"): not touched. Forming up spreads the line at the end of
  the march, not on the road. It would need the march to queue at a
  crossing: a bridge tile taking one unit at a time
  (`movement/occupancy.js`), the rest waiting on the bank behind it.

**The other leagues, before -> after:**
- Computer against computer, west's share (`ground-league.js --mode
  mirror --rounds 20`): Crownhill 48 -> 49%, Ashford 50 -> 50%, Thornwood
  49 -> 49%, Raven Ridge 50 -> 50%. As the app plays (`--mode app --rounds
  5`, 100 a field): 54, 56, 55, 47% -> 51, 56, 51, 49%.
- The character league (`--rounds 4`): steady 51, bold 51, cautious 48% ->
  51, 51, 48%.
- The messenger league: red won 50 -> 51%.
- `no-fight.js`, red as the computer, the planner, sending everyone in,
  giving no orders: came to nothing 0, 0, 0, 0 -> 0, 0, 0, 0.
- The Commander taken (`captive-league.js --policy wait`): the 1 km fields
  1 in 17.7 -> 1 in 19.2 (2,000 battles); Greywater 1 in 12.5 -> 1 in 13.3
  (400). Back to about 1 in 19, as Zach asked, without retuning
  `tables.COMMANDER`. Guessed why: that league's player sends everyone in
  every turn, and his own unit, shaken, no longer goes back in with him.
- The soak: every battle ends; the map's ground decided 145 -> 147 battles,
  139 -> 140 minutes; Greywater 202 -> 193 minutes; the rest unchanged.
- `npm run balance`: unchanged, every line.
- No fingerprint test changed.

### How the second playthrough's fixes were built (Claude's choices, open to change)

From the second playthrough (`docs/REVIEW-2026-11.md`, "Second
playthrough, November 24", N1 to N8). No ruling changed; nothing in the
engine, the planner or the interpreter was touched.

- **The AI words the plain account's own lines** (`turnNarrator.js`,
  `narrateTurn` takes `facts`; `battles.js` passes the dispatch's lines).
  Before, it was given the events alone and never saw the ground, whom he
  faced, what was sighted, word by rider or the battle's end, which the
  plain account adds after. Four lines were added to its instructions:
  tell every note, sightings too; nothing befell the Commander unless a
  note says so (the model had copied "you were taken" from the
  instruction that says how to say it); "you took it: hold it alone"
  means it must still be held; open with the battle's end. And one for a
  phrase it made up: never say who holds a place unless a note says so.
  Up to 8 sentences (6) and 420 tokens (320), for a first dispatch with
  five sightings. Measured: the same two battles replayed (Ashford seed
  486254; Thornwood seed 413654 against a friend, the Commander taken):
  before, one invented capture, one field said to be won 30 min early, the
  battle's end and the first sightings left out; after, none of these.
  The benchmark's dispatch check failed once after (it opened with the
  spears, not the rout); it has failed 1 run in 4 before. Guessed: that a
  longer dispatch is worth its tokens (about $0.0001 more a turn).
- **Ground advice ends with the battle** (`report`, `turn.over`;
  `GROUND.tookAtTheEnd`): "you took Raven Gap", with no "hold it alone",
  in the dispatch that ends it.
- **Enemy troops he cannot tell apart are counted once named**:
  "enemy troops (3 units)", in a list or in lines alike. Lines are now
  told once after they are named, not before.
- **The empty orders box shows his own units** in the same three kinds
  of order the old one showed (to a place on a condition, a step then
  advance, hold); with no ground, a grid square.
- **Send with only a question says nothing was sent**, and how on.
- **The elite before the first battle**: "Officer: your veteran, who
  leads them from your first battle", as the making screen promised.
- **A new unit's number fills a gap** where its fellows are numbered from
  1 ("Horse archers 1, 2, 3"); where the first is unnumbered the next is 2,
  as before.

### How the order reader was made safe (Claude's choices, open to change)

From the second playthrough (`docs/REVIEW-2026-11.md`, S1 to S4, and the
paragraph on the AI benchmark). Zach: decide, keep it simple, record it.

**What broke.** "I want the legionaries to stay put, but if the hastati
break, pull the legionaries back" sent the grammar round for ever and the
player read "something went wrong". The cause was smaller than the order:
any line that ends on "if" or "then", or is only "if" or "then", had no
condition and no step to take apart, so the grammar read its first piece,
which was the whole line again (`grammar.js`, `readDeep`). The long order
came to that shape when the line was tried cut in pieces ("... but if").
Typing "then" alone did it too.

**What was built** (`grammar.js`, `orders.js`, `resolve.js`; words in
`words.js`, `ORDERS_READ.tangled` and `ORDERS_READ.whoever`):
- *The loop.* A line with no condition and no second step is not read
  again as deep. A word left hanging at the end ("hold then", "advance
  and") is dropped.
- *A bound on everything.* A piece of a deep order is read one level down,
  and a line deeper than 4 levels or longer than 600 letters is answered
  "I could not follow that: it is too long or too tangled for your
  officers to carry. Give it as shorter orders, one to a line. Orders read
  like: ..." with five orders in his own units' names. Cutting a line into
  several orders weighs each piece once, and is not tried on a line over
  600 letters. Under all of it, a net: if any rule of the reader throws,
  that line (or, last of all, the whole set) gets the same answer, never
  an error. Measured: 2,500 mangled orders on the five fields (words of
  the game, his units' names and the fields' places, joined by "if",
  "then", "but", "and", "unless", commas or nothing, then cut short,
  doubled, run together), all answered, none thrown, the slowest about
  0.1 s; built long lines of names, the slowest about 0.6 s
  (`tests/fixtures/mangled.js`, `tests/safe-reader.test.js`).
- *S1, read rightly.* The engine has "if another unit breaks"
  (`when.type: 'breaks'`), so the order is read: "red_legionaries: hold;
  if red_hastati break, fall back". "Pull the legionaries back", "bring
  the horse back" are a fall back; "the legionaries" and "legionaries"
  are one unit's name inside a deep order. A condition the grammar cannot
  take apart is no longer read as a plain order with the "if" swallowed
  into a place: it goes to the AI, or with no AI is "I don't follow".
- *S2.* "Ride with the velites, velites advance": riding reads up to the
  comma, and a ride is a whole order when a line is cut, so it is two.
- *S3.* "The enemy on (at, by, near, in) the hill" finds the place as his
  own orders would ("the hill" on the Crownhill is the ground to fight
  for), then the enemy his side has seen within 150 m of it (6 tiles), the
  nearest to it if several. With none seen there, or none seen at all,
  his men attack the place, and the read-back says: "attack the Crownhill,
  the ground to fight for, 550 m north (E1-NE), and fight whoever they find
  there: you have seen no enemy on it". This is S12's case too: the ground
  just lost and no word yet of who took it.
- *S4.* I chose the card. Its example is now a whole line, "Legionaries
  advance, everyone else hold" (his own first unit's name;
  `web/public/app.js`, that text only). "Everyone else" alone is still a
  question that says it needs another order named. The other way, reading
  it alone as everyone, would send units a player meant to name next.
- *The benchmark's five, and its looping order.* "Archers, hold your
  ground. If anyone attacks you, get back to the bridge": hold; if
  attacked, fall back to the bridge ("get back to", "go back to" are fall
  back to). "Send the spears to the bridge, hide the archers in the
  woods, and keep the horse back": three orders ("hide the archers in
  ...", "keep the horse back" put the unit first, and a piece may begin
  so when a line is cut). "Spears and swords advance carefully while the
  archers hold" and "Have the archers loose at their cavalry while the
  spears stand fast": "while" cuts a line as "and" does, and a unit's name
  cut out of a line may not hold "while", "if", "their", "enemy" and the
  like ("their cavalry while the spears" had become an order to his own
  horse). "It is over. We yield": a surrender, and only such lines ("we
  yield", "I surrender", "it's over, we give up"); a line that also gives
  an order is not one.

**Measured.**

| | Before | After |
|---|---|---|
| Plain-orders fixture (1,808 readings), right | 1,705 (94%) | 1,705 (94%) |
| ... a fair "which do you mean?" | 103 | 103 |
| ... wrong, not read | 0, 0 | 0, 0 |
| The benchmark's 52 orders, read right by the grammar alone (its own judge, no AI) | 30, one threw | 37, none threw |
| The benchmark's orders the grammar reads whole and wrongly | 5 (and the looping one) | 1 (below) |

Nothing that was right became wrong. The paid benchmark was not run; its
order list loads and every order in it gets an answer from the grammar
step in a test (`safe-reader.test.js`).

**Guessed, and the other reading.**
- *150 m* for "on the hill": the other reading is the place's own ground
  only; a hill is bigger than a tile, and reports place a unit by its
  tile, so a little room was given.
- *With two enemies on the place*, the nearest to it is attacked, as
  "the enemy at the bridge" did before; the other reading is a "which do
  you mean?".
- *Depth 4 and 600 letters*: no order in the fixture or the benchmark
  comes near either (the longest is under 130 letters).
- *"Keep the horse back"* is hold where they stand, as "stay back" was
  read (D4).

**Left.** "The heavy infantry advance" in the benchmark's own little army
reads both its spears and its swords: those units carry no kit, so the
Army tab's kinds cannot tell them apart; in a mustered army it reads
right. The benchmark's world was not changed (another agent's file, and
it would change what the benchmark measures).

### How the verdict, the ground's lines and the map's labels were mended (Claude's choices, open to change)

From the second playthrough (docs/REVIEW-2026-11.md, S9, S11 to S14, and
the part of D8 left). Zach asked for no small questions: these were
decided and are recorded here.

- **The verdict's table** (S9; `battles.js`, `tally`; words in
  `VERDICT`, `words.js`). The old "Fled" column counted only men of units
  that left the field, which is rare (a broken unit usually rallies or is
  cut down), so it read 0 while the dispatches told of units that broke
  and fled. The columns are now **Standing** ("364 of 400": the men on
  the field at the end, of those the side went in with), **Fallen**, and
  **Broke** (how many units broke). Under the table, each of his units
  that broke, with what became of it in the dispatch's own words: "broke,
  and rallied", "broke twice, and rallied", "broke, and left the field
  with 40 men", "broke, and were destroyed", "broke, and were still
  fleeing when the battle ended"; then the enemy's units his men saw
  break, by the names he knows them by ("Enemy horse: broke"), and
  nothing of what became of them. Men who left the field with their unit
  are told in that line, so standing, fallen and those add up to the men
  he went in with (tested). His own side's row comes first.
  - *What his side could know of the enemy.* An enemy unit is in the
    list if one of his units broke it, or word of its breaking reached
    him (`arrivalOf`, the same rule as his dispatches; with no word kept,
    if it is among the enemy he knows of). **Guessed**: the enemy's men
    standing and fallen are still the count at the battle's end, as the
    verdict has told them since it was built ("the verdict tells all",
    and the next day's note leans on that table). The other reading of
    "the enemy's row shows only what his side could know" is to show only
    the enemy dead his men saw fall, and "not known" for those standing;
    that would change what the verdict has always told, so it was not
    done. Say if it should be.
  - Measured: 12 battles (the meeting battle, seeds 1 to 12, "everyone
    advance"): before, Fled 0 in all 12; after, every one names at least
    one unit that broke (his horse in all 12, his archers in one; the
    enemy's horse seen to break in 5).
- **The ground's lines for a Commander in the enemy's hands** (S11;
  `GROUND.held`, `toTheSide`'s `held`, `groundStatus`). He can send no
  orders, so the lines speak of his army: "the enemy took the Crownhill:
  unless your army takes it from him, the field is his"; "the enemy has
  held the Crownhill long: unless your army takes it from him within 30
  min, the field is his"; "your army took the Crownhill: if it holds it
  alone, the field is yours"; "your army has held the Crownhill long: 30
  min more and the field is yours"; at the battle's end "your army took
  the Crownhill". Under the map, "Your army holds ..." and "unless your
  army takes it within 30 min". Held is read as the stretch ends (the
  turn he is taken, the lines are already his army's).
- **Ground lost, said as far as he knows** (S12; `GROUND.lost`,
  `GROUND.contested`, `knownOnGround` in `battles.js`, `turn.onGround`).
  Every side knows at once that the ground is no longer held by one side
  alone (ruled), not who is on it. So: "your men no longer hold the
  Crownhill alone: no word yet of who is on it" (and "the enemy no longer
  holds it alone: no word yet of who is on it"). When he already knows,
  he is told: an enemy unit his reports last placed on it gives "the
  enemy is on the Crownhill with your men: you no longer hold it alone"
  (or, with none of his own known to be there, "you no longer hold the
  Crownhill: the enemy is on it"); his own men there, by their word, when
  it was the enemy's, give "your men are on the Crownhill with the
  enemy's: he no longer holds it alone". Under the map, ground held once
  and no one's alone now is "held by neither side alone" (before it was
  "held by no one", which the map could contradict); before anyone has
  held it, "held by no one" as before. The other ground lines were
  checked against the map at the same moment: "took" and "close" agree
  with the line under the map and the ground's label ("held by you",
  "held by the enemy"), which change at once for every side. "Won back"
  has no line of its own: the event does not say who held it before it
  was contested, and "you took the Crownhill" is true. The AI dispatch
  has one instruction more: "no word yet of who is on it" means he does
  not know, so it may not say who is.
  - Measured: Crownhill, seeds 5 and 6, Rome against Rome, "everyone
    take the Crownhill": the enemy's hastati, reported on the hill at 2 h,
    came up beside his at 2 h 10; the dispatch said "The enemy is on the
    Crownhill with your men: you no longer hold it alone" and the line
    under the map "held by neither side alone".
- **Grammar and places in the plain account** (S13; `plainFact`,
  `digest`, `placeName`). A unit is men, and plural: "Hastati were
  pinned", "enemy troops arrived ... and hold it", "Spears are wavering",
  "were shot at", "were driven back", "were destroyed", "are hidden",
  "and hold firm", "unseen until they struck", "saw the enemy they were
  warned of", "they will not stand long without a success near them".
  The one exception is "an unseen enemy", which is one. Every count of
  men goes through `men()` ("1 man"); the enemy's losses in a fight are a
  bare number, as before. A place is named by the grid quarter it is told
  with (2 x 2 tiles): the most particular named feature touching that
  quarter, the one of fewest tiles (a ford before the road through it,
  a bridge before the river), whichever of the four tiles a unit stands
  on; with none named, the tile's own ground as before. So a fight on the
  road beside Brook Ford is "at Brook Ford (F6-NW)" to both sides.
  **Guessed**: a named road counts as a named feature, so a unit on
  Crownhill's road far from any ford is now "on the Merchant Road", not
  "on the road" (and an order taken from a rider can read "attack the
  Merchant Road (C6-NE)"); the other reading keeps roads unnamed. The AI
  instructions' example lines were made plural too.
- **The map on a phone** (S14 and D8; `app.js`, `openingZoom`,
  `openMap`, `markGround`; `map.js`, `LABEL_PX`, `sharedLabels`).
  - *Opening.* The map opens with his army and the ground both in view
    when a zoom of at least 12 px a tile shows them in the window less
    what the buttons and the hint cover (130 px); else as before (about
    15 px a tile on a phone, the window's width on a desktop), on his
    army, with a mark at the edge the ground lies beyond: a button, 44 px
    high, "↑ the Crownhill", that brings the ground into view and goes
    while the ground is in the window. Measured: Crownhill at 390 x 844
    needs about 7 px a tile for both (the map's window is 354 px high), so
    a phone opens on the army with the mark; at 1366 x 900 both are in
    view at the usual zoom. **Guessed**: 12 px a tile as "readable" (a
    counter is then about 19 px across); 11 px was tried and showed the
    army under the hint and the hill under the buttons.
  - *Labels.* The map is drawn for its zoom: unit labels, the picked
    unit's name, the ground's name and the landmarks are 11 px on the
    screen at any zoom (they were 10 SVG units: 6 px on a phone at 15 px a
    tile). After a pinch, a button or the wheel, once no finger is on the
    map, it is drawn again for the new zoom (250 ms). Every cluster's
    label (yours, the enemy in sight, yours known by rider, the enemy
    last seen) is laid as before; where the map is shown small (a phone:
    labels scaled by more than 1.2), labels that would lie on each other
    where they hang are merged at once into one, "7 of yours, 6 enemy",
    or "4 units", "3 enemy units"; at full size only those that cannot be
    moved clear are merged. A tap on the map with no unit picked now names,
    in the hint, every unit within a tile of the tap ("F7-NE · open field ·
    Hastati, enemy pikes (last seen)"); a tap on a stack of his own still
    asks which. Measured: Greywater, Rome against Macedon, seed 7, at a
    fight at 1 h 20 at 390 px: before, 7 labels 6 px high, several touching
    one another; after, 2 labels at 11 px ("7 of yours, 6 enemy" and one
    enemy unit's name), none touching.
- Also: the Army tab's list of units lost said "fled the field"; it says
  "left the field", the vocabulary's words.

### How columns, wavering under fire and flight were mended (Claude's choices, open to change)

(Its marching rule, part 1, was withdrawn on November 28: units of one side
share a tile and pass through one another. See "How sharing a tile and
passing through were restored".)

From the second playthrough (`docs/REVIEW-2026-11.md`, S5 to S8 and S15),
and the loose end of horse archers along the field's edge. No ruling was
changed: holding the ground alone for an hour wins, orders go by rider,
the day is twelve hours, a rallied unit takes heart only from a success
near it. Friends may still share a tile (ruled 2026-10-21) when sent to
one, pushed, or running. Measured against main at 6bafcf5, the same seeds
before and after.

**1. Marching off in a heap (S5, S8). Cause:** the movement resolver
let a unit step onto any friend's tile under the 300-man cap, and every
path is planned over an empty field, so units sent the same way converged
on the cheapest line (a road costs half a tile) and walked onto one
another: Thornwood seed 256318, turn 3, 280 men of three Roman units on
the road tile beside Brook Ford, "critical". Deployment was not a cause:
500 musters (five fields, every faction, five seeds) start no two units on
one tile. **Built** (`movement/simultaneous.js`, `makeWay`, switched on by
the battle with `keepApart`; `tables.MARCH`): a unit on the march about to
step onto a friend's tile
- goes in if it is the very place it was sent, or (going at an enemy) the
  tile is beside him, unless a tile of its own beside him is in reach this
  ten minutes: it joins the fight;
- else waits while the men there are moving on (a column, one to a tile);
- else goes round if that costs at most `MARCH.ROUND` (3) movement more;
- else passes through if it clears the tile in the same ten minutes;
- else waits behind men in a fight or still on their way, keeping its
  order (it is not "halted"), and goes in among men only standing there.
- A ford or bridge (`MARCH.CROSSINGS`) is never entered while a friend
  stands on it, even to join a fight: the rest wait on the bank.
- Two units of one side each waiting on the other (opposite ways on one
  road) do not wait: the second goes round or through (the soak found it,
  Crownhill, Tibet against Celts, seed 16, 150 turns). And a unit holding
  on a road in a wood no longer stops its own army for good (Thornwood,
  the soak's meeting battle against a Commander who gives no orders,
  seed 4, 150 turns, before the last rule above).
- Tests (`battle/tests/columns.test.js`): "units sent along a road at the
  same time march in column, one unit to a tile, each waiting for the tile
  ahead to clear"; "two units of one side marching opposite ways along one
  road pass each other ..."; "a unit whose road through a wood is held by a
  friend standing on it ... goes on through him"; "a ford passes one unit at
  a time: the rest wait on the bank, not on it"; "a column held up at a ford
  by its head in a fight waits on the bank with its orders ..."; "a unit
  going at an enemy may still step in beside a friend already fighting
  him".

"Ranks were critical" a battle, a new player's "everyone take ..." (100 a
field; the first hour in brackets): Crownhill 3.98 (2.94) -> 0.32 (0);
Ashford 1.60 (1.36) -> 1.48 (1.20); Thornwood 5.11 (4.88) -> 1.87 (1.62);
Raven Ridge 1.67 (1.56) -> 0.71 (0.71); Greywater 12.6 (5.9) -> 5.5
(0.4). "Everyone advance" the same: 4.75, 1.98, 5.19, 1.38, 10.6 -> 0.24,
1.62, 3.37, 0.44, 5.33. Most left are men shoved back by a push into those
behind them (the push rule, not touched). Any crowding at all, a battle:
take 18.8, 14.0, 23.7, 14.1, 49.6 -> 8.0, 11.4, 12.4, 9.4, 28.5. Time for
three quarters of his army to stand on the ground ("take", median): 160,
50, 40, 30, 70 min -> 120, 40, 40, 40, 70; the first unit there as before
(110, 30, 30, 20; Greywater 50 -> 40).

**2. A unit in flight losing men for an hour and more (S7). Cause:**
flight went down the unit's own row, or the first of seven rows whose
first step held no friend; an enemy in the way did not turn it ("running
along the enemy line is not flight"), so a unit broken on the far side of
a crossing the enemy held stood and was cut down as trapped (30% a
pursuer each ten minutes), an hour or more: of the spells of an hour or
more on the 1 km fields, most were this (Thornwood, units broken on the
east bank at (21, 19) with their way home through Brook Ford). And two
broken units of either side, each in the other's way home, stood for
hours, for broken men pursue no one and no formed enemy was ever far
enough to rally: Ashford, Samnium, seed 13779 of `first-battle.js`, 420
minutes on the road west of the bridge. Pursuit itself ends as it should:
only a formed enemy beside a running unit strikes, and no order sends men
after the broken. **Built** (`battle.js`, `flightPath`; `tables.FLIGHT`): a
broken unit runs for its own edge by the cheapest way to any tile of it,
never through an enemy, dearer through its own men (`FRIENDS` 2) and
beside a formed enemy (`BESIDE_ENEMY` 2), its own row on a tie, and to its
right of two ways alike (so two running past each other keep apart); cut
off from its edge altogether, it runs to the ground within `AWAY` (8)
tiles farthest from any formed enemy, where it may rally. A running unit
an enemy steps in front of goes round him, once a ten minutes. Tests:
"a broken unit runs for its own edge round an enemy in its way ...",
"two broken units, each in the other's way home, both get away", "a
broken unit cut off from its own edge runs from the enemy instead, and
rallies once clear of him".

Broken on the field ("take", 100 a field; from breaking to rallying,
leaving the field or being destroyed): median 30, 10, 20, 10, 20 min ->
30, 20, 20, 20, 20; longest 130, 420, 140, 110, 280 -> 90, 60, 130, 60,
170 (Greywater is 2 km: a run home is long). Units destroyed while
running, a hundred battles: 10, 30, 59, 23, 70 -> 0, 2, 0, 0, 2; they
rally instead (328 -> 512 rallies on Crownhill).

**3. A wavering unit called him at every volley (S6). Cause:**
`smallFire` let any unit at or under `FIRE_NEWS.SHAKEN` (50) call him, every
time. **Built** (`orchestrator.js`, `smallFire`, `rememberHeart`;
`FIRE_NEWS.WORSE` 10): wavering is news once, the first time a unit is at
or under 50 under fire; then not again for the spell (an hour) unless its
heart is 10 lower than when he was last called for shooting, it loses 5%
of its men in ten minutes, or a new enemy shoots. Tests
(`orchestrator/tests/wavering.test.js`): "a wavering unit under light
shooting calls a free Commander once, not at every volley" (fails on
main) and "... whose heart falls a further mark under fire calls him
again". Measured with this change alone (100 a field, "take"): asked for
shooting an hour of battle 0.41, 0.77, 0.87, 0.53 -> 0.30, 0.42, 0.65,
0.38; asked at all an hour 3.19, 4.58, 4.76, 4.66 -> 3.10, 4.26, 4.58,
4.53. With everything here, `first-battle.js` "take", times asked for
shooting in 200 battles: 326, 480, 503, 261 -> 244, 196, 277, 226.

**4. Plain plans barely vary with the seed (S15). Not a bug.** The seed
reaches every roll on every path: the server's muster passes it (an
integer only), the hotseat and the harnesses pass it to `createGame`, and
each stream (combat, officers, Commanders, riders) is seeded from it.
Thornwood, Germania against Carthage, "everyone attack", seeds 2 to 15, on
main: the first blows' chaos rolls all differ, the computer's Commander
was steady, bold or cautious, his officers differed; and all 14 were
Germania's by breaking the enemy, in 80 to 110 minutes, Germania losing
99 to 142 men and Carthage 179 to 238. The matchup and the plan decide it.
After: 11 won, 3 lost, 80 to 230 minutes, losses 78 to 199 and 106 to 250.
(The playthrough's 160 minutes each was not seen through the store.)

**5. Horse archers along the field's edge (Greywater, Carthage against
Parthia, seed 9559233 of the captive league). Built** (`skirmish.js`,
`fallBack`): a skirmisher whose next tile straight away from the nearest
threat is off the field has nowhere to fall back to: it stands and shoots,
or fights. Test: "with its back to the edge of the field, a skirmisher
stands and shoots or fights, rather than give ground along the edge".
The captive league's player on Greywater, 200 battles: ground given along
the edge 171 times, one unit 39 times in a row (Rome against Parthia,
seed 80190, 154 ticks) -> 10, at most once.

**6. Two numbers put back.**
- *Fair fields.* Columns and one-at-a-time crossings changed who a field
  favours between two computer armies: Ashford, whose ground is the mill
  at the bridge's west end, the east attacking over the bridge a unit at a
  time, went to 70% west; Thornwood to 36%. Ashford's east army now forms
  up at (33, 25), (32, 25) before; Thornwood's west at (6, 20), (5, 20)
  before. This is not a smooth dial: Ashford's east at 30, 31, 32, 33, 34
  gave 85, 77, 70, 53, 77% (200 battles each); Thornwood's west at 5, 6, 7,
  41, 51, 62% (400).
- *Crownhill, second round.* Why the west: the hill lies on the west bank
  of its river; the east's way up is over the North Ford, which now takes
  a unit at a time, so the east comes onto the hill in file and the west,
  first there, held it first in 335 battles of 400 (250 before columns)
  and won 62%. Forming-up places tried, west's share between two computer
  armies: east at (30, 28) 56% and 61% (two runs), (29, 29) 65%, (31, 29)
  63%, (31, 28) 68%, (30, 26) 59% (200), (30, 22) 77%; west at (10, 23) 59
  to 61%, (11, 24) 67%, (11, 25) 71% (200), (9, 23) 56%; both moved, west
  (9, 23) and east (30, 24), 36%. A wider North Ford (three tiles more) made
  it 69%: the east only gets across faster to be beaten piecemeal on the
  west bank. **Kept: the east at (30, 24)**, five tiles north, 53% (400);
  the two armies' first units reach the hill within ten minutes of each
  other (the test), and the player's three plays on Crownhill are 62, 49
  and 50%.
- *Greywater, second round.* Elderby's bridge was two tiles abreast, each
  fed from one bank's road, so an army crossed it a unit at a time.
  Drawn wider in the map (`data/maps/greywater.js`), not by a rule for one
  crossing: four bridge tiles abreast (rows 38 to 41, the map's twin
  drawing keeping it fair), the village street meeting every lane from
  either bank. Tried first: four abreast with no street to the new lanes,
  "take" 45% but the computer against itself 29% west; the street to both
  old lanes only, "take" 32%. Kept: "take" 45%, "advance" 52%; the computer
  against itself 52% west (it was 42% on main, 53% after the first round).
- *The Commander taken: a new way to be taken, added to hold the ruled
  odds* (about 1 battle in 19 to 24 on the 1 km fields). With fewer units
  cut down running, the captive league's Commander was taken 1 in 45.5 on
  the 1 km fields (19.2 before). Ruled: "Retun commander taken odds". To
  undo it, set `COMMANDER.CAUGHT` to 0: he is then taken only as before,
  and about 1 in 45. **Built**
  (`commander.js`; `tables.COMMANDER.CAUGHT` 0.06): a tick his unit is
  caught running (pursued) he may be taken on a roll of 6%, whatever its
  strength (before, only under half strength, 4%). Tried 0.03, 0.05, 0.08,
  0.15, 0.3: 1 in 38.5, 26.7, 17.2, 9.0, 5.0. Now, with the second round:
  1 in 23.3 on the 1 km fields, 1 in 12.5 on Greywater (13.3 on main). His
  dispatch says how: "You were taken by ... as your men ran" (and the side
  that took him, "... took the enemy Commander as his men ran"). Tests:
  "caught running, his unit broken and pursued, he may be taken whatever
  its strength ..."; "a Commander taken as his men ran is told so ...".
- *Raven Ridge "advance" 41% -> 35%, left.* Of 30 seeds, 5 changed hands
  either way; the lost one looked at (Maurya, seed 7917): the computer's army is over the ford first and
  meets his column on the road at Raven Gap, his units fighting one at a
  time in file as they come up. No one-tile forming-up change is cheap
  where the computer against itself is even (51%); "take" there rose 50
  -> 55%.

**The leagues: before, after the first round, and now** (the second round:
Elderby's bridge four abreast, Crownhill's east army at (30, 24), the line
for a Commander taken as his men ran):

| | before (main 6bafcf5) | first round | now |
|---|---|---|---|
| `first-battle.js`, 200 a field, "take": Crownhill / Ashford / Thornwood / Raven Ridge | 59 / 47 / 53 / 50% | 59 / 46 / 63 / 55% | 62 / 46 / 63 / 55% |
| "advance" | 46 / 51 / 53 / 41% | 59 / 44 / 50 / 35% | 49 / 44 / 50 / 35% |
| his stand-in planner | 53 / 60 / 47 / 51% | 55 / 57 / 55 / 49% | 50 / 57 / 55 / 49% |
| asked an hour, "take" | 3.2 / 4.7 / 4.8 / 4.8 | 3.6 / 4.4 / 4.7 / 4.6 | 3.7 / 4.4 / 4.7 / 4.6 |
| Greywater, "take" / "advance" (100, `measure.js` in the work's scratchpad) | 46 / 49% | 27 / 46% | 45 / 52% |
| "ranks were critical" a battle, "take", five fields | 4.0 / 1.6 / 5.1 / 1.7 / 12.6 | 0.3 / 1.5 / 1.9 / 0.7 / 5.5 | 0.4 / 1.5 / 1.9 / 0.7 / 2.7 |
| `no-fight.js`, came to nothing: computer / planner / charge / idle | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| computer against computer, west's share (`ground-league.js --mode mirror --rounds 20`), the four 1 km fields | 49 / 50 / 49 / 50% | 62 / 51 / 51 / 51% | 53 / 51 / 51 / 51% |
| the same on Greywater (`--map greywater`, 400) | 42% | 53% (200) | 52% |
| as the app plays (`--mode app --rounds 5`) | 51 / 56 / 51 / 49% | 54 / 58 / 51 / 47% | not re-run |
| character league (`--rounds 4`): steady / bold / cautious | 51 / 51 / 48% | 49 / 51 / 49% | 49 / 48 / 52% |
| messenger league (672, `--day 720 --ground --character mix`): red won | 51% | 52% | 53% |
| Commander taken (`captive-league.js --policy wait`): 1 km / Greywater | 1 in 19.2 / 13.3 | 1 in 22.2 / 10.8 | 1 in 23.3 / 12.5 |
| soak | every battle ends | every battle ends | every battle ends |
| `npm run balance` | | unchanged, every line (a duel has no march) | unchanged |

Fingerprints retaken (old values in their headers): `asked-unchanged`,
`messengers-unchanged`, `attack-named-unchanged`, `follow-unchanged`. Web
tests whose battles moved, the smallest change each: `asked.test.js` and
the browser test's two-Commander battle send red "everyone go east 300 m"
(told to advance, every stop of seeds 5 to 150 called both);
`held-commander.test.js` seed 1477 -> 11; `messengers.test.js`, the rider
caught, rides past the enemy's cataphracts where they now form up;
`night.test.js` Ashford seed 1 ->
Thornwood seed 27 (on Ashford no unit of his ran off the field in the day
in seeds 1 to 200); `verdict.test.js` checks the horse's "broke ..." by the
count of its routs (it broke twice, now once).

**Guessed, and the other reading.**
- *A ford or bridge holds one unit, even to join a fight.* The brief said
  so. The other reading lets units share a crossing: tried midway (100
  battles a field, "take"), Thornwood 59%, Ashford 47%, Greywater 43%,
  against 64, 56 and 31% with the rule at that point: Elderby's bridge,
  the village on both banks, is where the rule costs a plain "take" most.
- *Going in among men only standing there* when there is no way round:
  waiting for ever stalled a soak battle. The other reading always waits,
  and needs men told to hold on a road to step aside.
- *Not marching abreast.* Tried (a follower steps beside the road when no
  dearer by a tile): Raven Ridge's computer against computer went to 28%
  west, Thornwood 33%; not kept.
- *Running wide of formed enemies* (`BESIDE_ENEMY` 2). At 0, nearly the
  same: units still run round, rally, and are seldom cut down.
- *Wavering called again at ten lower.* The other reading calls at each
  new mark of the words' morale scale.
- *The Commander's odds put back by "caught running"*, not by raising the
  chance in a fight, which put Greywater at 1 in 7.4 for 1 in 21.5.

**Left undone.**
- Raven Ridge "advance" 41% -> 35% (above); Ashford "advance" 51% -> 44%.
- Crownhill "take" 62%, a little over the 60% aimed at.
- Units shoved back into their own men still pack (the push rule).
- "As the app plays" (`--mode app`) was not re-run after the second round.

## Rulings, November 25, 2026 (hosting and Discord)

- "Need to figure out hosting, I want to connect back to discord, I like their OAuth and it's nice to have an easy chat feature premade."
- Asked whether the game stays in the browser, with Discord for sign-in, "your move" notices and chat: "Yes it is. I have a discord server."
- Asked whether the old bot's Discord application still exists: "It should".
- "A lot of the discord side is built and still in the code, secrets etc you could get most of the way there with what you have now. Server, channel etc."
- "Why can't we do a Postgres's database for this? It feels like I had so many commit issues with my FBP website build on railway."

### How saving to Postgres was built (Claude's choices, open to change)

Where the database and the server are hosted is not decided yet.
`docs/HOSTING.md` says what any host needs.

**What was built.**
- One small saving layer, `src/web/storage.js`, with two backends behind
  the same calls (`put(kind, id, data)`, `all(kind)`, `remove(kind, id)`,
  `flush()`, `health()`, `close()`). Battles are kind `battle`, Commanders
  `commander`; the Discord work can add `account` with no change to the
  layer.
- **No `DATABASE_URL`: files, exactly as before** (`<dir>/<id>.json`,
  `<dir>/commanders/<id>.json`, written at once). The tests, the soak and
  the browser tests need no database.
- **`DATABASE_URL` set: Postgres**, one table:
  `documents(kind text, id text, data json, updated_at timestamptz,
  primary key (kind, id))`, made at start if missing (`create table if not
  exists`; no migration tool). Everything is read in at start, then the
  server listens. Memory stays the truth while it runs.
- **`json`, not `jsonb`.** Found while testing: jsonb sorts an object's
  keys, and a Commander's company came back with its units in another
  order (the game reads that order). `json` keeps the text as written.
  The cost: no indexing inside documents, which nothing needs.
- **Writes are queued per document.** One write at a time for each
  document, in the order made; if several changes come while one is being
  written, only the newest is written next (each is the whole document, so
  nothing is lost). A failed write is tried again after 0.25, 0.5, 1, 2
  and 4 s, then every 5 s for as long as the server runs, each failure
  logged plainly (never the connection string).
- **A turn is never answered as done while its save has failed.** Every
  POST waits for everything written so far to be saved before it is
  answered (about 2 to 4 ms on a local database). If a write has failed
  five times running (about 8 s of trying), that POST is answered 503 ("The game could not be
  saved just now, so nothing new can be played. Try again in a minute."),
  and every POST after it is refused 503 until saving works again; GETs
  still answer. `GET /healthz` is 503 while this lasts. The change stays in
  memory and is written when the database comes back, so a battle refused
  this way can still turn out to have been played: honest, but the page
  only learns it on its next look.
- **On SIGTERM and SIGINT** the server stops taking requests, waits up to
  10 s for those under way, writes the queue (up to 20 s), closes the pool,
  and exits 0.
- **TLS.** `sslmode` is read from the URL by the server, not by the
  driver, so `require` means what it means in every other Postgres client:
  encrypted, certificate not checked (the driver now treats `require` as
  "check the certificate", which hosted databases with their own
  certificates fail). `verify-full`/`verify-ca` check it; `disable` turns
  it off. With no `sslmode`: encrypted unless the host is this machine or
  ends `.internal` (a host's private network). Pool of 3 connections.
- **`GET /healthz`**: `{ ok, saving }` (and `why` when not ok). Nothing
  secret.
- **`node src/web/import-files.js`** copies battles and Commanders saved
  as files into the database, skipping any already there, so it is safe
  twice and never overwrites a game played since.
- `engines` is Node `22.x`; `npm start` is unchanged; `pg` is the only new
  dependency. CI runs a `postgres:16` service and sets `TEST_DATABASE_URL`
  (its user and password are the CI container's own, not a secret).

**What was measured** (this container, Postgres 16 on the same machine).
- 200 battles of five turns each (about 10 KB a battle document): read
  from the database in 12 ms; rebuilding them by replaying their order
  logs took 5.6 s. The replay is the cost, the same as with files.
- A turn's save, waited on before the answer: median 2.4 ms, 95th
  percentile 3.7 ms. A database across a network will add its round trip.
- One whole battle (12 turns) played against the real server on Postgres
  over HTTP, stopped with SIGTERM after turn 3 and killed outright
  (SIGKILL) after turn 5: after each start the battle was the same as
  before it, and it went on to its end; the Commander's battle was counted.

**Guesses, and the other reading.**
- That "the simplest honest behaviour" is: wait for the save, and refuse
  new orders while saving fails. The other reading: queue the change and
  answer at once, telling the page later. Waiting costs a few ms a turn.
- That one copy of the server runs. Two copies on one database would each
  hold their own memory and overwrite each other's battles. Hosts run one
  by default.
- That an unnamed `sslmode` on a remote host should still encrypt. The
  other reading: plain unless asked; some databases refuse that and some
  refuse TLS. `sslmode=disable` or `=require` in the URL settles it.
- That changes arriving during a slow write may be merged into the newest
  version rather than each written in turn. Each document is written
  whole, so the stored result is the same.

**Left undone.**
- Accounts (`account` documents) are for the Discord sign-in work.
- Where to host is not chosen; no host's own config file is added.
- Hosted Postgres was not tried (no account here): TLS was tested only by
  the URL parsing tests, not against a real certificate.

### How Discord sign-in, your-move messages and battle threads were built (Claude's choices, open to change)

Built from the rulings above ("I like their OAuth", "an easy chat
feature", "I have a discord server", the old bot's application reused).
Zach asked not to be brought small questions: these are the details
decided, each open to change.

**What was built.**
- **Off unless configured.** Settings by name from the environment
  (`src/discord/config.js`; `docs/HOSTING.md`, "Connecting Discord"). With
  none set there is no sign-in button, no `/auth/...` route, nothing sent,
  nothing remembered on a battle; every test from before passes unchanged.
  Sign-in and the bot each work without the other.
- **No Discord library, no gateway.** Node's own `fetch` against Discord's
  HTTP API (`src/discord/client.js`): the authorization-code sign-in, and
  four bot calls (open a direct message, send a message, make a thread,
  give a role). The API's address is a setting, so the tests use a local
  stand-in (`src/web/tests/fixtures/discord-standin.js`); no test reaches
  Discord.
- **Sign-in** (`src/web/signin.js`, `session.js`): scope `identify` only; a
  random state in a 10-minute cookie (HttpOnly, SameSite=Lax, path
  `/auth`) that must match what Discord sends back; the page to go back to
  is always one of this game's own. The session is a cookie signed with
  `SESSION_SECRET` (HMAC-SHA256) holding only his Discord id and when it
  runs out: **30 days**, HttpOnly, SameSite=Lax, Secure when `PUBLIC_URL`
  is https. A forged or run-out cookie is no one. His Discord access token
  is used once, to ask who he is, and thrown away.
- **The account** (`src/web/accounts.js`): a document of kind `account`
  keyed by his Discord id: his Discord name and avatar, his Commanders'
  tokens and his seats' tokens (200 of each at most). The browser sends
  the links it holds (`POST /api/me/keep`) on each page load while signed
  in, and a moment after it keeps a new one; the server keeps only links
  that are real, and answers with all the account holds, which the
  browser adds to its own. Links are only ever added, never taken out of
  an account. Mustering, joining, a next day and making a Commander while
  signed in add his link on the server as well.
- **Where it shows**: "Sign in with Discord", with a line saying he need
  not, at the top of making a Commander (where a new browser lands) and at
  the foot of Your officers; once signed in, "Signed in as <name>" and
  "Sign out" there instead. With Discord off, `GET /api/me` answers
  `{ signedIn: false }` with nothing to offer, so the page shows nothing
  (a 404 there would be an error in every page's console). The battle's
  thread is a button at the end of the tent's Army tab. Words in
  `words.js`, `DISCORD`.
- **What the bot sends** (`src/discord/notices.js`), only in a battle
  between two players, only to a player with an account, by direct
  message: "a friend has joined your battle" (with "Your orders are
  wanted" when they are), "your orders are wanted", "the enemy has called
  you out for a second day. Your orders are wanted.", and "the battle is
  over, and you have won / lost" (or "neither side has won", or "night
  fell, and neither side has won"), each as "<title>: ..." and then
  "Your tent: <PUBLIC_URL>/b/<his seat>".
- **The thread**: made in `DISCORD_BATTLES_CHANNEL_ID` when the friend
  joins, a public thread named for the battle ("Crownhill: Rome against
  Parthia"), archived by Discord after a week quiet (a post wakes it). Its
  first post names both players (a mention for one signed in; "Commander
  <name>" or "a friend" for one who is not) and says it is for talking.
  Later posts: "Night fell. <A> has called <B> out for a second day." and
  "The battle is over. <B> won." (or neither won, or night fell). A next
  day goes on in the same thread. No tent's link is ever posted there.
- **Once per event.** What was sent is remembered on the battle's own
  saved document (`discord`: events sent, the wait for each side, the
  thread's id), so a poll sends nothing and a restart sends nothing again.
  An event is marked when it is queued, not when Discord takes it: at most
  once, never twice; one dropped after failing is not tried again later.
- **Reminders**: the server looks the battles over every 10 minutes (and
  5 s after start). A side whose orders have been wanted for 24 hours is
  reminded ("your orders are still wanted. The battle waits on you."),
  then once a day at most, three times in all for that wait. The server's
  clock is used for this; the engine never sees it.
- **Roles**: a signed-in player who makes a Commander, or whose
  Commanders come into his account when he signs in, is given the role of
  each one's kind in the server, from the old bot's mapping, now
  `src/data/discordRoles.js` (`gate` is `threshold`). If the bot may not,
  nothing happens but a log line.
- **Sending never holds up play.** Every call goes through one queue, one
  at a time, after the turn's answer is on its way. A call is tried 4
  times, 1, 2 and 4 s apart; on "slow down" (429) it waits as long as
  Discord says (up to 60 s); a call not answered in 10 s counts as failed.
  Then it is dropped with one plain line ("Discord: a direct message not
  sent (Discord answered 503); dropped."). `/healthz` does not look at
  Discord. Never logged: a secret, a token, a message (it carries a tent's
  link).
- **Battles from before** (a battle with nothing remembered that was not
  mustered with the bot on) are taken as told: their state is marked and
  nothing is sent, so switching Discord on does not send a flood about old
  battles.
- `battles.js` changed only by two small hooks: the `discord` memory kept
  on its saved document, and `allBattles()` / `remember()` for the
  notices. `server.js` calls the hooks; the engine is untouched.

**Guesses, and the other reading.**
- **Signing in is offered, never required** (the task's guess at Zach's
  wish). The other reading: sign-in required to keep a Commander or to
  play a friend. Everything here works either way; requiring it would be
  a few lines on the page.
- **Signing out takes his Commanders and battles off this browser** (every
  `cohort.` key but "hide how to play"), as the safer for a phone that is
  shared; they stay with his account and come back when he signs in. The
  other reading: leave the browser as it was before he signed in. The page
  says what signing out does.
- **The player whose own request changed the battle is not messaged about
  it**: he is looking at the page. Red's orders run the turn, and only
  Blue is told his orders are wanted; the one who yields is not told he
  lost. The other reading: message both every time. If he then walks
  away, the reminder after a day still reaches him.
- **The thread never says whose orders are wanted in the middle of a
  day.** The task listed it among the thread's posts, but the ruling of
  2026-11-23 ("both would only be notified when there are commands to give
  or things happen to them") means a Commander is not told that the battle
  stands for the other; a post where both read would tell him. So the
  thread says only what both are told anyway. For the same reason, a
  player Discord will not message (he has left the server, or takes no
  direct messages) is named in the thread instead only for what both know:
  the day's first orders ("<A>, your orders are wanted.", when the friend
  joins, or he is called out to a next day). A refused mid-day message is
  dropped. The other reading: post every "your orders are wanted" in the
  thread, which would let each player see when the battle waits on the
  other.
- **Three reminders for each wait**, not for the whole battle: a friend
  who answers and later goes quiet again is reminded again. The other
  reading: three in all for the battle.
- **The thread is made even if neither player has signed in**, as long as
  the battles channel is set: the tent links to it and either may join.
  The other reading: only for players with accounts.
- **Night is told to both** as "night fell, and neither side has won",
  without saying a next day may be called (a side with no one left able to
  fight has none; the tent says which).
- `PUBLIC_URL` is needed by the bot as well as by sign-in: every message
  carries the link to his tent.

**What was measured.**
- `src/web/tests/discord.test.js` (15 tests, against the stand-in): the
  sign-in round trip and its state check; forged and expired sessions;
  an account gathering a browser's Commanders and battles and giving them
  to another browser after a restart; nothing of it when not configured;
  "your move" once, not again after five polls of each kind or a restart
  and a look-over; nothing for a battle against the computer; reminders at
  24 h 30 min, once a day, three in all; the thread made once with both
  named; a refused message named in the thread; fog of war over everything
  sent in a whole battle (two days, nightfall, a next day called, a
  yield): no line of any dispatch of either side, no unit's name, no
  other side's link, no link at all in the thread; the same battle played
  with Discord down, slowing us down and refusing gives the same views,
  turn for turn, as with no Discord; a turn answered while Discord does
  not answer at all; no secret or access token in any log line or answer.
  Postgres: an account saved and read back (runs when
  `TEST_DATABASE_URL` is set).
- `src/web/browser/discord.browser.js`, 390 px: the button where a new
  browser lands (44 px tall, no sideways scroll), signing in from Your
  officers, "Signed in as Aulus", his Commander and battle on a second
  phone after signing in there, the thread's button in the tent, signing
  out (the links gone from that phone, still on the first); and with no
  Discord settings, no sign-in anywhere.

**Left undone.**
- Nothing was tried against the real Discord (no keys here): the
  sign-in's consent page, a real direct message, a real thread, a real
  role, and Discord's real rate limits are untested.
- The avatar is in `/api/me` but not shown on the page (it would load an
  image from Discord's servers on every page).
- D3 (a friend who goes quiet) is helped, not settled: there is still no
  way to let the battle go on without him, and a player who has not signed
  in gets no reminder.
- No way to leave Discord: an account cannot be deleted from the page,
  and a link once in an account stays there.
- Unit names and Commander names are still not moderated; a Commander's
  name can reach the thread, with Discord's own markup taken out.

## Rulings, November 25, 2026 (kinds of battle)

Zach's words, on the ground to fight for and the kinds of battle
(November 25, 2026):

- "I don't know if I like ground.... I think it should be used in some
  cases but not in others."
- "In a deathmatch surrendering the field is a loss. A tie is where both
  armies are surviving with some % of their troops by the end of the day.
  Not sure the % but that incentivizes ... fighting."
- "The ground can be used on choke point maps, need a king of the hill
  style one. Crown hill was actually meant to be 3 fords and controlling 2
  fords wins the game. So two grounds."
- "The other option is a point capture situation where each army starts
  far away and can place a camp. They have to defend the camp or they
  start losing wind. Games go as long as they need to multiple days. So
  the camp can be picked up by a unit and moved but if the camp is moving
  the entire army begins to shed wind till it's placed back down and if
  it's destroyed, they must fight on without it. Not sure of the rates but
  it's a solid game type. Capture the flag in a way."

(The camps are a third kind of battle, built after this; the kinds are
left open to it.)

### How the kinds of battle were built (Claude's choices, open to change)

Built from the rulings above, the first three; the camps are left for the
work after this one.

**1. A battle has a kind.** Chosen at the muster, saved in the battle's spec
(`kind`), so a saved battle replays and the next day is the same kind.
`src/data/maps/index.js` has the kinds (`KIND_IDS`), which a field offers
(`kindsOf`, from a `kinds` line in each map file) and what each puts in the
spec (`kindSpec`). A third kind is a new id there, its spec, and its words
(`KINDS` in `narrator/words.js`).
- **The pitched battle** (Zach's "deathmatch"): no ground to fight for. Won
  as every battle is: the enemy yields, his army breaks or is destroyed (below
  20% of his men), his Commander is killed. At nightfall
  (`orchestrator/victory.js`, `kind: 'pitched'`): the army still standing
  with `tables.PITCHED.STAND_SHARE` of the men it began the day with, when
  the other's is not, has held the field and won (`'field held at
  nightfall'`); both, or neither, is a tie (`'night fell'`, as before, so
  either side may call the next day, ruled November 24). Men standing: in
  units on the field that are not broken; those who ran, broken or off the
  field, do not stand. "The men it began the day with": the battle's own
  start (the next day is a battle of its own, begun with the men left).
- **"Surrendering the field is a loss"**: checked, and it already was. A side
  that yields loses (`'enemy surrendered'`, as for any battle); a side whose
  every unit has left the field loses (`checkBattleOutcome`: the side is gone
  from the roster). Unbroken units cannot leave the field (falling back to
  your own edge stands there). Tested by name.
- **The battle for ground**: as before (an hour alone; night with no
  winner), on a field made for it.
- A battle saved before the kinds has no `kind` and ends as it always did;
  so does one whose ground the API names without a kind (a testing aid).

**The name.** "A pitched battle" (Zach's lean was the same): plain,
in-world, and what a deathmatch between two armies was called. Guessed;
the other reading was "a battle to the end", which every kind is.

**The nightfall share: a half.** Measured (a script of the moment over the
app's battles, 20 a field on all five, the stand-in planner, "everyone
advance" and "everyone hold"): when an army breaks, the loser has a third to
two fifths of the men it began with in its ranks (median 0.33 to 0.40), the
winner about 0.70. Battles that reached nightfall (only those where the
player held all day: 7 of 100 before, 7 after) stood at 0.50 to 0.77 a side.
At a half, those seven became five ties and two wins for the side still
whole (one army at 0.22). At 0.6, four of five ties would have become wins
for whoever had lost a little less: a stand-off decided by a few men, which
is not what he asked for. So under a half is beaten, over it still in the
fight. The other reading: a higher share (0.6, 0.7) makes a tie rarer and
pushes harder to fight; it is one number in `tables.js`.

**When only one side has it**: he wins, as the brief said. The other
reading is that a side below the share at nightfall has only "not tied"
and the battle is still a tie; then night would never decide anything.

**2. More than one ground: hold some of several.** A spec may say how many
of its grounds must be held (`objectivesNeeded`; the map's `hold: {
needed, called }`). The orchestrator keeps `game.fieldHold`: the side
holding at least that many, each alone, and since when; the hour runs while
he holds as many, whichever, and starts again when he holds fewer
(`someHeld`). Where `needed` is half the grounds or fewer, both sides could
hold enough at once: then no one is on the clock. With one ground, or every
ground to hold, nothing changes (tested: no new field on any event).
- *What each side is told.* Every change of hands now says how many each
  side holds after it (`holding`, `needed`, `of`, `called` on the event):
  "you took the North Ford, and hold one of the three fords: hold two and
  the field is yours"; "the enemy took Miller's Crossing, and holds two of
  the three fords: take one from him, or the field is his". The half hour's
  notice is one event naming the grounds held: "hold the North Ford and
  Miller's Crossing 30 min more and the field is yours". Who holds which is
  known to every side at once, as before; who stands on them comes by rider
  (S12, unchanged). The held Commander's lines speak of his army (S11).
- *Being called.* `groundCalls` was already per ground; unchanged. A ford
  swaying between two sides calls no one again.
- *The tent.* One line under the map for the whole battle (`groundLine`):
  "You hold the North Ford and Miller's Crossing: hold two of the three
  fords alone for 1 h and the field is yours. 25 min more and it is." The
  map marks each ford, with a mark at the edge for each out of the window.
- *The verdict*: "You held the North Ford and Miller's Crossing, two of the
  three fords, alone for 1 h, and the field is yours".
- *Units sent to a ground* fight for it as before (`GROUND_FIGHT`), each
  for its own.
- *The order reader.* "Take the fords" and "take the ground" share his
  units out between as many as must be held, the nearest (Miller's Crossing
  and the South Ford from where the west forms up), each unit to the nearest
  with fewest, and the read-back says where each goes. "The north ford",
  "millers crossing": that ford. "The nearest ford": the nearest, as before
  (a question when two are as near). "The ford" alone: "There are three
  fords to fight for on this field: the North Ford, Miller's Crossing and the
  South Ford. Which do you mean?", with each as a choice. Guessed: "the
  fords" means as many as win, not all three. Shared among all three, a new
  player who gave that order and nothing more won 11 battles in 40; among
  the nearest two, 9 in 40 (both lose to a computer that takes the third:
  the order is a start, not a plan). The other reading, all three, is one
  argument in `spreadOver`.
- *The computer's planner* (`splitGround`). It goes for as many as must be
  held: those it holds first; then the nearest no one holds; then those the
  enemy holds; always one the enemy holds when he holds enough to be on the
  clock; and among equals one it has men on the way to already (else a
  part turned back and forth between two fords for hours). Its army is
  shared out, every unit in a line at its ford, fit men to ground still to
  take, worn men keeping what is held; the tiles that hold a ford first
  (a ford is held from one or two tiles at its ends, and a line spread
  across beside it held nothing). By character: steady as above; bold goes
  for what the enemy holds before what no one holds; cautious takes them
  one at a time with his whole army, leaving one unit at each he holds.
  Character league (every field, the battle for ground, 640 battles a
  character against the others): steady 51%, bold 48%, cautious 51%.

**3. Crownhill is the battle of the three fords.** Its grounds are the
North Ford, Miller's Crossing and the South Ford, each held from on it or a
tile off it (`reach: 1`), two to hold. The hill is no longer ground;
Harrow Bridge stays a crossing. Fairness, marching alone (every faction):
from where the armies formed up, each side's first unit reached its nearest
ford after 18 minutes, but its second nearest after 37 (west) and 60 (east).
Moving the west instead (to (10, 21)) evened it but moved every unit in a
dozen tests tuned to Crownhill's old ground; moving the east to (28, 17)
gives 18 and 17, 37 and 44 minutes, and the computer against itself 50%
for the west (80 battles; 46 to 52% at other places tried). But the east
there changes the pitched battle and the battles with no kind too, so it is
where the armies form up *for the battle for the fords only*: a map's
`deployFor: { ground: ... }`, read when the scenario is loaded with its
kind (`adapters/hotseat/scenarios.js`) and carried in the spec (`deploy`)
so that armies called out for it form up there (`army/factions.js`,
`standard.js`, `secondLine.js`; one line each, pure). The test that both
are as long marching now compares each side's nearest and second nearest.

**4. Which fields offer what.** Every field offers the pitched battle and
its battle for ground: Crownhill (two of the three fords), Ashford Vale (the
Old Mill Bridge, a choke point), Raven Ridge (Raven Gap, a choke point),
Thornwood (Thorn Knoll, the king of the hill: its muster line begins "King
of the hill."), Greywater (Elderby). Offered first: the pitched battle, on
every field, since Zach doubts ground as the default. Guessed; the other
reading is the ground first where a field is made for it. It is one line in
each map file (`kinds: ['pitched', 'ground']`; swap them). The muster shows
the choice as two large radio cards under the field, each with its line on
how it is won; changing the field keeps the kind if the new field offers
it. The API takes `kind` (`POST /api/battles`); with none, the field's
first. The first turn's examples fit the kind: "everyone take the fords" on
the fords, the ground's name on a field with one, none in a pitched battle
(whose first is "everyone advance").

**5. Measured** (before: main at d3eb86e; after: this branch). Wins are the
new player's, 40 battles a field (`harness/first-battle.js`); fairness is
the west's share between two computer armies (`ground-league.js --mode
mirror`, 80 a field after, 40 before; night a half).

| | before (ground, the hill) | after: battle for ground | after: pitched battle |
|---|---|---|---|
| "everyone advance", wins (Crownhill / Ashford / Thornwood / Raven Ridge) | 50 / 45 / 45 / 45% | 68 / 45 / 45 / 45% | 35 / 28 / 50 / 33% |
| The kind's first example | 65 / 55 / 60 / 55% | 23 / 55 / 60 / 55% ("take the fords") | as "advance" |
| The stand-in planner | 45 / 58 / 63 / 60% | 43 / 58 / 63 / 60% | 40 / 68 / 53 / 40% |
| West's share, computer v computer | 48 / 47 / 53 / 50% | 50 / 44 / 53 / 49% | 59 / 68 / 71 / 44% |
| Battle minutes, computer v computer | 207 / 168 / 127 / 148 | 310 / 166 / 127 / 130 | 199 / 203 / 161 / 218 |
| How computer v computer ended, Crownhill | ground 16, broken 24 of 40 | ground 61, broken 11, night 8 of 80 | broken 80 of 80 |
| Battles that come to nothing (`no-fight.js`, 570) | 0 | 0 (night 17, 15 of them on the fords) | 0 (night 1); against an idle player 0 (night 17) |
| Commander taken, new player, 480 battles | 33 (1 in 15) | 35 (1 in 14) | 45 (1 in 11) |
| Characters (steady / bold / cautious) | 49 / 49 / 52% | 51 / 48 / 51% | 52 / 48 / 50% |

- Every other field's battle for ground is as before, battle for battle
  (the same seeds give the same battles).
- The fords run longer, and one battle in ten between two computer armies
  ends at night with no winner (13% of `no-fight.js`'s on Crownhill): two
  armies each holding one ford and fighting over the third till both are
  worn out. A ground battle's night has no winner, as ruled.
- The pitched battle's west lean (Ashford 68%, Thornwood 71%, Crownhill
  59%) is not new: with no ground at all the same battles gave 63%, 75% and
  68% before (`--none`). The ground's forming-up places were set for the
  ground; nothing was moved for the pitched battle (see below).
- The new player who sends everyone forward and nothing more wins a third
  of pitched battles: the computer, with no ground, holds a crossing or a
  hill ahead of it and lets him come. More of his Commanders are taken in
  pitched battles (1 in 11 against 1 in 14 in this harness; the ruled 1 in
  19 to 24 was measured another way, with more battles): there is more
  fighting at close quarters. Not changed.
- The share of men at the moment battles are decided, and at nightfall, are
  above (the nightfall share).
- `npm run balance`: the last table unchanged.
- The soak plays every kind on every field: 240 battles for ground and 240
  pitched on the 1 km fields, 60 on Greywater (both kinds), and the
  coming-to-grips study in both kinds; every one ends.
- Fingerprints: none changed. (The battles of the "unchanged" tests have no
  kind and no ground, and their forming-up places did not move.)

**Tests whose game changed** (each now names the kind it plays, or a field
whose ground is what it needs): the plain-orders fixture ("the hill" on
Crownhill is Shepherd's Ridge or the hill by name, no longer ground; "take
the fords" and "take the ground" added); the S3 and S12 tests moved from
the Crownhill to Thorn Knoll and Raven Gap; the planner's "ground off to a
side is no meeting place" puts the hill back as ground for itself; the held
Commander's "line for line" no longer counts the captor's own late word
("Word from 10 min ago"), which he heard as it came in.

**Left undone.**
- The pitched battle's lean to the west on Ashford and Thornwood (and the
  new player's third of pitched battles won with "everyone advance"). A
  pitched forming-up place per field, as Crownhill's fords have, is the
  likely mend; small moves on Thornwood swung the west's share from 45% to
  78%, so it needs a proper search, field by field.
- The camps (the next work).

#### Round two (Claude's choices, open to change)

Asked for after the first round: the pitched battle, offered first, was not
yet a fair fight. Five pieces, in order.

**1. A side was ahead for its name.** Found by the camps work: the same
armies on Greywater (its own mirror), the west won about 4 points more when
called "red" than when called "blue". Reproduced (pitched, the computer on
both sides, each faction against another, the same seeds, only the names
swapped): Greywater 50 and 51% for a west called red, 42% called blue (300
and 400 battles); Thornwood 61% and 55% (400). Where a tie between the two
sides was settled by name, every turn:
- *Who steps first* within a speed tier (`movement/initiative.js`): by unit
  id, so every "blue_" unit before every "red_" one. The likeliest cause:
  moving first, a unit came up beside the enemy and stopped; the one moving
  after it chose where to meet it.
- *Which fight is taken first* in a round (`combat/resolve.js`): sorted by
  the first unit's id; a unit in two fights takes its second blow after its
  first, and may break between them.
- *Which volley and which throw land first* (`battle/battle.js`).
Each is now ordered by a seeded draw of its own (`rng.js`, `tieBreak`: a
hash of the battle's seed, the turn and the unit or fight, drawing nothing
from any stream, so no other roll moves). Where no draw is given (the duel
harness, the balance matrix) the order is by name as before. Measured
after: Greywater 53% called red, 55% called blue (800 battles each);
Thornwood 60% and 58% (400); the same army on each side of an empty field,
both pressing, 52% and 49% for Rome, 47% and 49% for Macedon (800). Tested
by name (`battle/tests/even-sides.test.js`). Not changed: ties within one
side (which of his own units goes for which tile) are by name, and fall
the same for both sides; ties between tiles (north before south, west
before east) are by place, not by name, and showed no lean on the empty
field. `npm run balance`: the last table unchanged (its duels use no draw).
Fingerprints: every "unchanged" test retaken, old values in its header.

**2. The pitched battle, field by field.** After the fix, two computer
armies (same faction both sides, 80 battles a field): Crownhill 53%,
Ashford 69%, Thornwood 74%, Raven Ridge 36%, Greywater 54%. What the swing
was, from each battle's two plans (`opponent/planner.js`, `strongpoint`,
`temperament`): with no ground, each side holds a crossing or hill ahead of
where it formed up (two times in three), and the battle goes to whoever
must cross into the other.
- *Ashford*: the west held the Old Mill Bridge, the east the ford by the
  southern marsh; the fight came to the bridge. Formed up three tiles
  north, at (33, 22), the east holds the bridge's other end: 50, 55, 45%
  at (33, 21), (33, 22), (33, 23).
- *Thornwood*: both held the brook's ford, each on its own bank, and the
  east crossed into the west's line under Thorn Knoll; with neither
  holding they met at the knoll, on the west's bank. Moving the west a
  tile at a time along the road changed nothing (69 to 74% from x 7 to 9);
  from y 17 and north of it the share fell off a cliff (65% at (6, 17),
  47% at (6, 16), 43 to 48% from (6, 13) to (6, 15) and a tile either
  way). From the north field, at (6, 14), the west goes through the wood
  to the knoll, not along the road to the ford.
- *Raven Ridge*: the west held the southern ridge, off the road, the east
  the Stone Ford on it. From (9, 19) the west holds the northern half
  above the gap: 48 to 57% a tile either way.
These are each field's places for a pitched battle (`deployFor.pitched`;
the battle for ground keeps its own). After everything below (80 battles a
field): Crownhill 53%, Ashford 53%, Thornwood 50%, Raven Ridge 48%,
Greywater 54%. The battle for ground, the same way: Crownhill 49% (the
east's place for the fords moved from (28, 17) to (27, 18), see 3),
Ashford 55%, Thornwood 49%, Raven Ridge 53%, Greywater 46% (its east army
a tile nearer for the battle for Elderby, at (64, 38): it had drifted to
58% with the fix).

**3. A new player's plain orders.**
- *The fords.* "Everyone take the fords" alone won 8 to 10 battles in 40:
  his army split in two and held still; the computer took the third ford
  and brought half its army on one of his. "Everyone advance" won 33 in 40:
  his whole army met the computer's halves one at a time. So the split
  computer was beaten in detail, and beat in detail a split player. Mended
  in the planner: a computer army shared out among the fords goes in
  together, at the nearest enemy it sees, when a part of it is outnumbered
  by the enemy close by (more of his men than its own:
  `TUNING.OUTNUMBERED`), and shares itself out again when none is near.
  Going in together whenever any enemy came near, it gave up the fords (two
  computer armies took the field by them in 2 battles of 60, the west 33%);
  at 0.9 times its own men, the west 62%. At 1: two computer armies 49%,
  the fords deciding a third of battles; "everyone advance" alone 65 to 70%
  (three runs of 40); "everyone take the fords" 20%. The first example on
  the fords is now "everyone advance", "everyone take the fords" second.
  Above the band asked for (40 to 60%); nearer it than any other plain
  order measured ("everyone take Miller's Crossing": 28%).
- *The pitched battle.* "Everyone advance" with no enemy known sent each
  unit straight ahead along its own row to the far edge. Now (a pitched
  battle only: `battle.js`, `marchOn`) the army marches on where the
  enemy formed up, each unit keeping its place in the line, and searches
  from there. Measured: 23 / 53 / 38 / 23% (Crownhill, Ashford, Thornwood,
  Raven Ridge; it was 35 / 28 / 50 / 33% before round two, and 23 / 30 /
  45 / 33% with the bias fix and the new places but the old advance).
  **Not mended.** Why it loses, from the worst seeds (Raven Ridge, Rome,
  seed 101): the computer holds the crossing in front of it; the
  advancing army strings out on the road (its legionaries at the Stone
  Ford eight tiles ahead of its hastati), and meets the computer's line a
  unit at a time over the ford; men who rally with no heart then hold
  where they are and are shot. Tried and dropped: a unit more than two
  tiles (or one) ahead of its army's middle waiting for the rest, on the
  march and closing on an enemy (23 / 40 / 40 / 23% and 30 / 28 / 28 /
  35%: no better, and more battles ran to night); the computer not
  holding good ground in a pitched battle (30 / 55 / 48 / 30%, and two
  computer armies leaned as far again). His own stand-in, planning each
  turn as the computer does, wins 40 / 55 / 58 / 38%: the plain order is
  the weak part, not the field. What would mend it is an advance that
  forms up short of a held crossing and goes in together, as the planner
  does; not built.

**4. The Commander's odds.** By the captive league's measure (the one the
ruling was made on: 960 battles, a player who sends everyone in, no day):
battles of no kind 1 in 21.3 (1 in 19.6 before round two), battles for
ground 1 in 22.9, pitched battles 1 in 18.5. Within the ruled 1 in 19 to
24, the pitched battle at its edge; not changed. (The new player's harness
counts more, 1 in 11 in pitched battles, 1 in 13 for ground: his Commander
rides with his best unit at the head of an advance, and that harness's 160
battles a kind are few.)

**5. The night**: as ruled, unchanged; the fords included.

**The first browser test** ("alone, on a phone...") timed out waiting for a
dispatch in 2 of 4 full runs on the camps branch. Looked for a fault in
pitched battles first: 150 first turns of new players in pitched battles
(30 a field, random seeds, "everyone advance") came back after 20 to 50
minutes of battle (Greywater the longest) and in under a tenth of a second;
60 whole battles of the test's own kind (Macedon against Rome on Crownhill)
each asked him again within an hour of battle at every turn. In 3 of the
60 his Commander was taken, at his sixth turn. Taken, he can send no
orders: the page shows "Wait, and let them fight" and, after the turn,
stays on the orders tab, so a test waiting for a dispatch to be shown
waits for ever. So it was the test: it now presses whichever button is
there, and waits for the page to finish sending, not for a dispatch.
Five runs alone and the full suite pass.

**A unit that searched for ever.** The soak found one battle that never
ended (Crownhill, Han against Maurya, seed 8, a player who only advances;
no day): the computer's bowmen, sent to look into a wood two tiles off,
walked round a friend standing in the road and back to where they began,
every ten minutes, for five days. (Not new: the tie draws only made this
battle the one to show it.) A searching unit that gets no nearer its place
in `T.SEARCH.STUCK` turns running (three) now gives the place up as looked
over and looks elsewhere. That battle ends now; the fingerprints did not
move.

**Tests whose battles changed** (seeds found again, each test's meaning
kept): the night test's man who ran (Thornwood seed 2, was 27), the
verdict's horse that broke and rallied (seed 1, was 9), ground held and
lost (Raven Ridge seed 3, was 1); two muster tests compare with armies
formed up for the pitched battle, the kind offered first.

| | before round two | after |
|---|---|---|
| Same armies, names swapped (west's share: called red / called blue) | Greywater 50 / 42%, Thornwood 61 / 55% | 53 / 55%, 60 / 58% |
| Pitched, computer v computer (Crownhill / Ashford / Thornwood / Raven Ridge / Greywater) | 59 / 68 / 71 / 44 / 54% | 53 / 53 / 50 / 48 / 54% |
| Ground, computer v computer | 50 / 44 / 53 / 49 / 58% | 49 / 55 / 49 / 53 / 46% |
| Pitched, "everyone advance" alone | 35 / 28 / 50 / 33% | 23 / 53 / 38 / 23% |
| Ground, "everyone advance" alone | 68 / 45 / 45 / 45% | 70 / 43 / 45 / 48% |
| Ground, the ground's order alone ("take the fords" on Crownhill) | 23 / 55 / 60 / 55% | 20 / 53 / 58 / 43% |
| The stand-in planner, ground / pitched | 43 / 58 / 63 / 60%, 40 / 68 / 53 / 40% | 50 / 50 / 55 / 45%, 40 / 55 / 58 / 38% |
| Commander taken, captive league (none / ground / pitched) | 1 in 19.6 / – / – | 1 in 21.3 / 22.9 / 18.5 |
| Characters, steady / bold / cautious (ground; pitched) | 51 / 48 / 51%; 52 / 48 / 50% | 49 / 54 / 48%; 52 / 50 / 48% |
| Battles that come to nothing (ground; pitched; idle player) | 0; 0; 0 | 0; 0; 0 |
| Battle minutes, computer v computer, Crownhill (ground; pitched) | 310; 199 | 341; 187 |
| `npm run balance`, last table | | unchanged |

## Rulings, November 25, 2026 (camps)

The camp battle itself ("The other option is a point capture situation
where each army starts far away and can place a camp ...") is recorded
under "Rulings, November 25, 2026 (kinds of battle)". These follow it.

- Asked whether destroying the enemy's camp is only a blow or wins the
  battle: "I would assume it could take a few hits. It's a few tiles
  deployed so a unit fighting from within gets a defensive bonus but
  without units and undefended camp gets captures in 1 turn. "Your camp
  lay undefended you can see the flames rising along with knowledge that
  your men will have no rest tonight. "" (November 25, 2026)
- "Oh a great mechanic... broken troops would have a place to retreat
  to." (November 25, 2026)
- Asked whether the player chooses where his camp goes before the battle
  starts, or it starts where the army forms up: "No it's packed up and
  placed somewhere" (November 25, 2026)

### How camps were built (Claude's choices, open to change)

Phase 1: the engine, the computer, the grammar, the words and a harness,
all behind `spec.camps`. Not yet offered at the muster or drawn in the
tent (phase 2, after the kinds of battle are merged). A battle without
`camps` runs exactly as before: tested event for event on three fields
(`harness/tests/camps.test.js`, the fingerprints of main before camps),
`npm run balance` unchanged, the soak unchanged.

**How a camp battle plays.** Each army marches out with its camp packed
up, carried by one of its units, and pitches it where its Commander says
("velites pitch the camp at the Long Down"). Choosing where is the opening
decision. Pitched, the camp is a square of tiles 75 m across. While it
stands, broken units run to it rather than off the field, stop there and
rally there the more easily; an army with no steady unit left is not
beaten while it does; a night's rest there gives the army back its wind
and heart; men fighting inside it defend better. While it is carried, or
lies dropped, or once it is burned, the whole army sheds wind each ten
minutes and has no rest at night. An enemy inside it with no formed
unit of its own there burns it at once; defended, it falls after three ten-minute
ticks with an enemy inside. Night does not end the battle: it goes on day
after day until one side yields, breaks, or falls below a fifth of its
men; after seven days it ends with no winner.

**The rules, and the numbers** (`combat/tables.js`, `CAMP`; the engine in
`engine/battle/camp.js`):
- *The camp's ground*: its place and the tiles within 1 (`RADIUS`), 3 by
  3 where the ground allows (no river).
- *Who carries it at the start*: the unit the Commander names in the spec
  (`camps.side.carrier`); with none named, the unit least use in the
  line: not the unit his Commander rides with, not horse while there is
  foot, then the least trained, the fewest men, by name
  (`defaultCarrier`). Guessed: the brief's lean. The other reading, that
  the player chooses at the muster, is phase 2's to offer; the spec
  already takes it.
- *Carrying it*: half pace (`CARRY_PACE` 0.5, a movement order's new
  `pace`), and 1 off its attack and defence (`BURDEN`, the size of a
  hill's edge). The whole army sheds 1 wind a tick (`CARRIED_DRAIN`) after
  the first hour (`GRACE_MINUTES` 60) on the opening march, and at once
  when the camp is moved after it was first pitched.
- *Orders*: two new engine actions. `pitch` (target, or where the unit
  stands): the carrier goes there and pitches it; another unit goes to the
  camp first (pitched or dropped), takes it up, carries it there. `strike`:
  take it up and carry it. A pitch order for a camp already standing there
  is done at once (an order on the road arrived after the one before it
  had pitched it: found in the riders' harness, where the camp was taken
  up and pitched again over and over). Guarding, falling back to and
  burning a camp are the orders there were: defend, withdraw and attack a
  place, the camp being a place.
- *Inside it*: +1 defence (`DEFENSE`) for a unit of its own side, through
  two new fields on an engagement that the resolver hands to the ratings
  (`bonusDefense`, `burden`, zero in every other battle).
- *Taken*: each tick, an unbroken enemy on a tile of a pitched camp with
  no unbroken unit of its own on one burns it ("captures in 1 turn":
  read as the engine's ten-minute tick; the other reading, a player turn,
  can run to six hours now that each side is asked only when wanted). With
  a unit of its own inside, each such tick is a hit, and the third (`HITS`, "a
  few") burns it, however many defend it. A dropped camp is burned by an
  enemy standing on it with no formed unit of its own beside it.
- *Dropped*: the carrier broken or destroyed drops it where it stood (the
  brief's lean); either side may then take it, its own to take up and
  pitch, the enemy to burn.
- *Broken units*: run for a tile of their own pitched camp by the same
  way-finding as for the edge (`flightPath` with a goal); there they stop,
  are not "cornered" (no triple pursuit for standing still), do not count
  as leaving the field, and rally with no formed enemy within 3 tiles
  (`SAFE_TILES`, 6 elsewhere) and at three quarters of the condition
  (`EASE`). A unit rallied in camp is shaken as any rallied unit is: it
  holds, guarding, and will not go at the enemy (the ruling of November
  24) until it takes heart; a night's rest in camp gives heart back. With
  no camp standing they flee for the edge as before. The rally is logged
  `inCamp`.
- *Beaten*: an army with no steady unit is not beaten while its camp is
  pitched and it has men on the field (`holdsOut`, passed to
  `checkBattleOutcome`): its broken units are rallying there. Guessed:
  without it every camp battle was over in three hours on the first day,
  as a pitched battle is, and the camp never mattered (measured: 6 of 6,
  3.1 h). The other reading is that an army broken is beaten, camp or no.
  Below a fifth of its men it is beaten as before.
- *The Commander*: among his own tents (his unit inside its own pitched
  camp) he is not taken or killed while it stands; the enemy must take
  the camp first (`stepCommanders`, `sheltered`). Without it he was taken
  in 32 battles in 100 (9 without camps); with it, 20. Guessed; the other
  reading is that a camp is no safer for him than open ground.
- *Night*: at the end of each day of `dayMinutes` (twelve hours) the
  orchestrator, in place of ending the battle, rests each army
  (`nightRest`): a pitched camp gives every unit its wind back in full
  (`REST_WIND` 1) and its heart back to where it began (`REST_HEART`),
  and its broken units form up. An army with no camp pitched gets nothing
  back. No one is still locked in a fight at first light. The next day
  begins with both armies where night found them. `game.day` counts the
  days; `minutesElapsed` counts daylight. After `MAX_DAYS` (7, the brief's
  lean) the battle ends `{ winner: 'draw', reason: 'the days ran out' }`.
  Guessed: that a night in camp restores heart, as "rest" suggests. The
  rulings say morale comes back only with success nearby or the
  Commander's presence; this is a third way, only in a camp battle. The
  other reading (wind only): measured, two battles in 120 then ran to the
  seventh day.
- *The day's drain without a camp* ("they start losing wind"): measured
  both readings. With no drain, an army whose camp was burned before a
  blow was struck won 59 battles in 100 (the camp had only been a burden
  to it: no carrier, no guard); with 1 wind a tick, 38; 0.5, 55; 1.5, 29;
  2, 18. Taken: 1 (`BURNED_DRAIN`), the same as a camp carried. So the
  simple rule is: no camp pitched, the army tires, and has no rest.
- *What each side knows*: its own camp always; the enemy's once a formed
  unit of its own has seen a tile of it, or where it lies, or the unit
  carrying it (`state.campSeen`, `sideView(game, side).camps`). Found, it
  is news to the finder (`campFound`, its own side's alone). Taken up and
  carried off, it is forgotten once a unit stands where it was seen. A
  burned camp is known to both at once: the owner sees the flames; the
  burners were there. Guessed: smoke seen from afar is no more than that
  (no new sight rule); with riders the burner's Commander hears by his
  unit's report.
- *News* (events): `campPitched`, `campStruck`, `campDropped`,
  `campFound`, `campAssailed`, `campBurned`, `campTiring` (once each spell
  of carrying), `campRest` (each army's night, with its wind as night
  fell), `nightPassed` (told to all). The owner's camp burned, assailed or
  dropped, his army tiring and his night are known to him at once, riders
  or not (`arrivalOf`, `visibleEvents` with the side). A camp found,
  fought in, burned or dropped calls the side it concerns back
  (`'camp'`); a camp pitched or taken up is an order carried out.

**The words** (`narrator/words.js`, `CAMP`; the plain account's lines in
`toTheCamp`, `WEIGHT`, `PRIVATE`; the terminal's in `render.js`). Zach's
line as near his words as plain grammar lets it be: "Your camp lay
undefended: you can see the flames rising, and you know your men will
have no rest tonight." Defended: "Your camp has fallen: its guard could
hold it no longer. You can see the flames rising, and you know your men
will have no rest tonight." Those who burned it: "Horse burned the
enemy's camp ...: the smoke is rising over it, and his men will have no
rest tonight." The night: "Night has fallen. Your men rested in camp, and
will be fresh at first light", or "... your camp is burned: your men have
no rest tonight, and will be as tired at first light as they are now";
then "Dawn: the second day of the battle begins". The read-back: "pitch
the camp at the Long Down (D12-NE)", "strike the camp and carry it".

**The orders in plain words** (`interpreter/grammar.js`, `readCamp`;
`resolve.js`, `campPlace`, `resolveCampWork`): "velites pitch the camp at
the Long Down", "pitch the camp here", "make camp", "move the camp to C5",
"strike the camp", "horse burn their camp", "take the enemy camp", and,
the camp being a place, "guard the camp", "hold the camp", "fall back to
the camp". With no one named, the camp is worked by the unit carrying it,
else the unit nearest it, and the read-back names it. "Their camp" is a
place only once his men have found it ("Your men have not found the
enemy's camp ..."); "the camp" while it is carried says who has it. The
AI reader was not taught these (as with follow). The hotseat terminal
passes the camps to the reader; the app will in phase 2.

**The computer** (`opponent/planner.js`, `campPlan`; numbers in
`CHARACTERS`): it pitches its camp on the opening march, ahead of where it
formed up by its character (`campAhead`: bold 12 tiles, steady 4,
cautious 4 behind), in about 40 minutes; leaves its weakest foot unit to
guard it (`campGuard` 1); takes up a dropped camp with its nearest unit
not fighting; once it has found the enemy's camp, sends its horse at it
when its men to the enemy's it knows of are at least `campOdds` (bold 0.8,
steady 1, cautious 1.3), the bold sending foot if he has no horse; and
when it far outnumbers the enemy still formed (twice those odds, or none
formed), everyone goes for the enemy's camp, or after the men running to
it. Characters, each against steady (120 battles): bold 57%, cautious 47%.
Tried: a cautious Commander guarding with two units, 30%; a bold one with
none, 64% (a guard is a man short in the line, and the computer seldom
raids a defended camp mid-battle).

**Measured** (`node src/harness/camps.js --battles 120 [--mode ...]`;
Greywater, the computer against itself, faction against itself, no
Commander on the field, a seed each; no ground to fight for):

| | camps | no camps |
|---|---|---|
| West's wins (fair 45 to 55) | 53% | 52% |
| Faction against faction, west's wins | 61% | 50% |
| Hours a battle (daylight) | 7.9 | 3.9 |
| Days: 1 / 2 / 3 | 109 / 10 / 1 | (night ends it) |
| How it ends | broken 59, below a fifth 61 | broken 117, night 2 |
| A camp burned | 51% of battles (54 of 61 undefended) | |
| Assaults on a defended camp | 35 ticks in 120 battles | |
| Rallies, of them in camp | 2,586, 624 | 1,444 |
| Units that left the field | 2 | 143 |
| Wind at nightfall, camp pitched | 43% | |
| Every battle ended | 120 of 120 | 120 of 120 |

Plain stand-ins against the computer (west's wins): never pitching its
camp (plays as the computer otherwise) 28%, its wind 6% by nightfall;
its camp pitched where it formed up from the start (the other reading of
"placed somewhere") 48%; its camp burned before a blow is struck 38%;
pitching where it stands and doing nothing else 5%; no orders at all 0%.
A Commander on the field with his orders by rider, against the computer:
43% with camps, 53% without; taken 20% (9% without), killed 3%.

The tuning rounds (one change at a time, 120 battles each):

| Round | Tried | West | What it showed |
|---|---|---|---|
| 1 | as first built | 53% mirror, 28% never pitching | a burned camp's side always lost: the burn ends a battle already lost |
| 2 | never pitching: grace 0 / 60 / 120 min; drain 0.5 / 1 / 2 | 27 / 28 / 32; 28 / 28 / 25 | the camp's shelter matters more than the drain; kept 60 and 1 |
| 3 | hits 1 / 3 / 6; defence 2; burned drain 0.5; no heart at night; no ease in camp | all 52 to 53 | each seldom comes into play; without the ease 77 rallies in camp, not 624 |
| 4 | characters: bold, cautious against steady | 57, 30 | cautious too weak with two guards |
| 5 | cautious with one guard; bold with none | 47; 64 | kept one guard each |
| 6 | camp burned at the start: burned drain 0 / 0.25 / 0.5 / 1 / 1.5 / 2 | 59 / 60 / 55 / 38 / 29 / 18 | took 1 |

What it showed, and left as it is:
- A camp is burned in half the battles, but almost always at the end of
  one already lost: the computer reaches the camp after it has broken
  the army, and the broken army's last refuge falls with it. Burned while
  its army still had steady men half the enemy's or more: 1 battle in
  120. So the defended camp's three hits, and the +1 inside it, seldom
  decide anything between two computers. A player who raids early will
  find out more.
- Most battles still end on the first day (91%). The camp makes them
  twice as long, and a tenth go on into a second day or a third.
- Faction against faction the west won 61% with camps and 50% without:
  the same seeds and pairings, and the field is the same on both sides,
  so it is which factions do well in a long battle, not the side; not
  looked into further.
- A Commander on the field fares worse with camps (43% against 53%):
  his rider-borne orders reach the camp's work late. Not looked into.

**Left undone (phase 2):** the muster's choice of a camp battle, the camp
drawn on the map, the tent's lines, the Army tab, the verdict, the order
examples (pitching first), the day counter and the night shown on a
phone, a soak section, browser tests, and passing the camps to the order
reader in `web/battles.js`.

**Round 7: the three open measures, settled** (the same harness; the west
a Commander on the field, his orders by rider, against the computer, with
`--commander`; 240 battles unless said).

*1. The Commander taken.* Where he fell, by a tally of each battle's
first fall (`fell` in the harness): with camps, at first, 8 of 21 falls
came while his own army had no steady unit and held out by its camp (a
battle that without camps would already be over), 5 of them with his
unit cut down inside the camp by pursuers standing outside it; 3 to 4 on
a second or third day, riding with a unit fought down the day before; the
rest as without camps (caught running, or fighting under half his men, on
the first day). Not once with the unit carrying or guarding the camp, and
not at night. Three changes, each by its cause:
- He is safe once his army has no steady unit left and holds out by its
  camp (`camp.js`, `sheltered`): he rides back to it ahead of his running
  men, as in a battle with no camp he would leave the field with them.
  When the camp falls the battle is lost.
- Inside his own camp he is safe even when his unit is cut down there:
  he goes over to another unit (`stepCommanders`: `sheltered` now asked of
  a unit destroyed too).
- At first light, after a night in a standing camp, if his unit is down
  to half its men or fewer he rides out with his strongest unit (most of
  its men left, then the best trained; never the one carrying the camp),
  and is told so (`commanderRode`, `atNight`).
- Tried and dropped: making pursuers outside a camp unable to strike the
  broken men inside it. The camp became a fortress: battles ran to the
  second and third day (48 and 58 of 120), and the west won 57%.
- Tried and dropped: at first light, with every unit fought down, he
  stays in camp with its strongest unit. Nothing changed (the falls on a
  later day come after a day's fighting, not at dawn).

| | taken or killed, of battles |
|---|---|
| no camps (Greywater) | 10% (24 of 240) |
| camps, as first built | 20% (of 120) |
| + rides out at dawn with his strongest | 17% (of 120) |
| + safe while his army holds out by its camp | 16% (of 120) |
| + safe inside it even cut down | 14.6% (35 of 240) |

What is left is the length of the battle: on the first day he falls as
often as without camps (27 of 240 against 24); the rest (8) is the
second and third days, which a battle without camps does not have. Left
there: a day of camp battle is as dangerous to him as a day of battle
without one.

*2. A player on the field: 43% with camps, 53% without.* Not his
rider-borne orders: both sides pitch at 39 minutes on average, both by
rider (the computer from its command post). Split by whether he fell
(`split`, 240 battles): when he did not fall he won 49% with camps, 47%
without; he fell in 35 battles with camps (24 without), and won 9 of them
(17 of 24 without), for a fall in a camp battle comes more often in one
going badly and leaves his army a long battle without him. After round 7
the whole is 46% with camps, 50% without. So no standing behaviour was
given to the carrier: it is not idle, it pitches as soon as told.
The stand-in that pitches where the carrier stands and does nothing else
(5%): it loses as badly without camps (6%, an army that only holds
anywhere: the computer forms a line and brings it in together, while the
holding army is fought unit by unit and never goes for the enemy); with
camps, its camp, guarded by men who only hold, is overrun mid-battle in
102 battles in 120, and its army fights on with no rest.

*3. Faction against faction: west 61%.* Swapping the factions of every
pairing (`--swap`) left it at 58%: it is not the peoples. Seeds 1000 on:
mirror 54%, mixed 58%, swapped 58%. Then the sides' names (the same
armies, the same seeds, the west called "blue"): the west won 41% with
no camps and 43% with camps carried; 52% with both camps pitched from the
start. Read together: the field is even (the west's edge about 0 to 2
points), and the side called red is ahead by about 5 points without
camps and about 8 with them, in tie-breaks by unit name (units are
sorted by id in many places; "blue" before "red"). That edge is the
engine's, from before camps, longer battles only showing more of it. Not
mended here: it is outside camps, and touches every battle. Flagged for
the review list: which side the player is given in the app decides who
has it.

*4. A battle cannot hang on a broken army in its camp.* The computer goes
for the enemy's camp, every unit, once no enemy it knows of is still
formed (tested on a small field: it finds the camp, burns it, and wins on
the same day). Both sides are told when an army with no steady unit left
begins to hold out by its camp (`campHoldsOut`, to everyone at once,
weight 0): "Their army is broken and shelters in its camp: take the camp
and the field is yours", and to that army's own side "Your army is broken
and shelters in your camp: if the camp falls, the field is the enemy's.
Hold the camp, and your men may rally there and rest tonight". It calls
both sides back. Guessed: that both sides may know an army is broken
and in its camp, as both know who holds the ground to fight for; the
other reading tells only what each side sees. The camp's place is still
told only to those who have found it. Measured (240 battles, the
computer against itself): in every battle the beaten army held out by
its camp before the end, for 3.9 hours on average and 21 hours at the
longest (over a night, after which its men rested and fought on); every
battle ended, none by the days running out.

**Phase 2: the battle of camps in the app** (after the kinds of battle).
- *At the muster*: a third kind, `camps` (`data/maps`, `KIND_IDS`,
  `kindSpec`: `{ kind: 'camps', objectives: [], camps: true }`), offered
  on Greywater only (its `kinds` line), third, as a card: "A battle of
  camps. Each army marches out with its camp packed up, and pitches it
  where you choose. Keep yours standing: your broken men run to it and
  rally there, and it gives your army its night's rest. Carried or burned,
  your men tire and get no rest. Break the enemy and burn his camp, and the
  field is yours. Night does not end it: it may run over several days."
  (`KINDS.camps`). Guessed: Greywater only, as the brief said; the 1 km
  fields put the armies in each other's sight from the start, which leaves
  no march to choose a place on. The other reading is every field.
- *Who carries it*: the default carrier (the unit least use in the line);
  the muster does not ask. The Army tab marks it ("They carry your camp.
  They march at half their pace and fight worse for it, and your whole
  army tires while the camp is carried. Order them to pitch it: "pitch
  the camp here"."), and the tent's line names it. Guessed: asking at
  the muster is one more choice before a new player has seen the field;
  the other reading is a pick at the muster (the spec already takes
  `camps.side.carrier`).
- *The tent's line* (`campLine`, in place of the ground's): "Day 1. Your
  camp is packed up and carried by Second velites: your army tires while
  it is carried. Pitch it: "pitch the camp here". The enemy's camp: not
  yet found." Then "Your camp is pitched at D10-SE[, and has taken 1 of
  the 3 assaults it can]", "lies dropped at ...", or "is burned"; "The
  enemy's camp: at P10-SW / carried, last seen at ... / burned". When an
  army is broken and holds out by its camp, its line leads: "Their army is
  broken and shelters in its camp: take the camp and the field is yours."
- *The map* (`map.js`): his camp pitched, its nine tiles washed in his
  colour inside a dotted square, a tent, "Your camp" beside it (drawn over
  the units, so men standing in it do not hide it); dropped, a tent;
  burned, a flame. Carried, a small tent beside the unit carrying it. The
  enemy's the same in his colour, only once found: the server sends the
  enemy camp's place only from `sideView(...).camps` (fog of war held on
  the server; tested, the enemy carrier's name appears nowhere in the
  view). The map's spoken label says where each is.
- *The bar*: "day 1, first light · night in 12 h", "day 2, 3 h 10 min ·
  night in 8 h 50 min" (`dayClock`), in place of "night falls at 12 h".
- *The night*: the stop is "night fell" for everyone; its dispatch says
  "Night has fallen. Your men rested in camp, and will be fresh at first
  light" (or the no-rest line) and "Dawn: the second day of the battle
  begins". No verdict, no "Fight again the next day": a battle of camps
  never ends in `'night fell'`, so `again` refuses it (409, tested) and the
  verdict offers no next day. When the days run out the verdict says "The
  seventh night has fallen with neither army beaten: the battle is over,
  and neither side has won".
- *The first turn's examples*: "pitch the camp here" and "Second velites
  pitch the camp at C11-SE" (three squares toward the nearer edge) first.
- *Orders*: the order reader in `web/battles.js` is given the camps. An
  order to "everyone" beside one to pitch or strike the camp leaves the
  unit doing it to its camp work, and "the camp" in the same orders is
  where it is being pitched ("pitch the camp here, everyone guard the
  camp" reads whole).
- *Discord*: "your move" goes, as before, when his orders are wanted. The
  night stops the battle for both sides (the day changed, and each army
  rested or did not), so each player is asked once at each dawn; the
  battle never stops for the night when it does not want his orders. Not
  tested with a live Discord; `discord.test.js` passes.
- *The soak*: a section plays the battle of camps on every field that
  offers it, every faction once, red a Commander played by the three kinds
  of commander (one of whom never pitches his camp): 20 of 20 ended, 1.3
  days on average, the longest 2, 9 camps burned, none ran out of days.
- *Measured once on the merged branches* (camps.js, 120 battles): the
  computer against itself 53% west, 7.9 h, 9% into a second day; a
  Commander on the field 44%, taken 13%. To be measured again once the bias
  toward the side named red is mended (the kinds work's second round).
- *Screenshots* at 390 px (looked at): the muster's three cards, the tent
  with the camp carried and pitched, the Army tab, the dawn.
- *Found*: the first browser test ("alone, on a phone ...", a random seed)
  timed out waiting for a dispatch in 2 of 4 full runs here and in none of
  6 runs alone or 2 full runs of the merged branches before camps; it
  plays a pitched battle, which nothing of camps touches. Not chased.

**After the bias fix** (main at e9949dc: ties between the sides a seeded
draw, kind-specific forming-up places). Greywater's battle of camps forms
up where the field always has (`deploy`: 1.3 km apart, out of sight, each
the other's twin), so it needs no `deployFor` entry of its own. Fingerprints
in `camps.test.js` retaken with `follow-unchanged.test.js` (camps changed
none of them). Measured again (`camps.js`, 240 battles unless said; a
"pitched battle" is the same field and seeds with `kind: 'pitched'` and no
camps, measured the same way):

| | before the fix | after |
|---|---|---|
| Computer against itself, west's wins | 53% | 53% (pitched: 53%) |
| Faction against faction; factions swapped | 60%; 58% | 55%; 54% |
| The sides renamed (west called "blue"), west's wins (120) | 43% | 52% (pitched: 56%) |
| Hours a battle (daylight); into a second day or more | 7.9; 9% | 8.4; 14% |
| A camp burned (of battles); of them undefended | 51%; 54 of 61 | 50%; 108 of 119 |
| Rallies, of them in camp | 2,586, 624 (120) | 5,224, 1,467 |
| A Commander on the field: wins | 46% | 53% (pitched: 45%) |
| ... taken or killed | 14.6% | 6% (pitched: 6%) |
| Never pitching (120) | 28% | 27% |
| Camp pitched where it formed up, from the start (120) | 48% | 50% |
| Camp burned before a blow (120) | 38% | 33% |
| Pitching where it stands, nothing more (120) | 5% | 7% |
| No orders at all (120) | 0% | 0% |
| Bold against steady; cautious against steady (120) | 57%; 47% | 53%; 58% |

*Round 8: the Commander.* On the merged code he was taken in 12% of camp
battles against 6% in a pitched battle on the same field. By where (the
first fall in each battle, 240): caught running on the first day 13
(pitched: 7), fighting 6 (7), on a later day 6, while either army held out
by its camp 4. His men broken, they run for the camp and rally there, and
break and run again, where in a pitched battle they run off the field and
the battle ends: so he was caught running twice as often. Now, with his
camp standing, a Commander whose own unit breaks rides back to the camp
ahead of his men (`camp.js`, `sheltered`), as he would leave the field with
them in a pitched battle; when they rally he is with them again. Taken or
killed: 15 battles in 240 (6%), against 14 (6%) in a pitched battle. The
rest is the second day's fighting, and as many first-day falls as before.
No number was changed. The cautious Commander's 58% against steady is
inside the noise of 120 battles (about 4.5 points either way) and was left.


## Rulings, November 28, 2026 (plain orders are not meant to win)

Told that "everyone advance" alone wins only 20 to 50% of pitched battles,
and offered two ways to raise it (fords three tiles wide; no river between
the armies in a pitched battle), Zach said:

- "Why would I want everyone advance to win ? that is the least strategic
  and most boring style of this game... I would think 20% is too high"

What follows from it:

- A single thoughtless order is not tuned to win, in any kind of battle.
  The measure of a field is that it is fair between two sides that plan
  (the computer against itself, 45 to 55%), not that one plain order is an
  even fight.
- Earlier targets that said otherwise are withdrawn: "a new player's plain
  order near 40 to 60%" in "How the first battle, being asked, and forming
  up were built", "How taking ground, news of the ground, and rallying
  were mended", and rounds two and three of "How the kinds of battle were
  built". What those changes did for a first battle (blows are struck, the
  Commander is asked while he can still act, armies come to grips) stands;
  the win rate of one order was the wrong thing to aim at.
- A ford or bridge still takes one unit at a time. Attacking a held
  crossing head-on is meant to be a bad plan.
- Round three of the kinds of battle (an advance that halts short of a
  held crossing and goes in together; branch
  `worktree-agent-a94af84bcb93a711c`, commit 1ff7ec6) is not merged: it
  did not change the outcome, and its purpose is withdrawn.


## Rulings, November 28, 2026 (the main menu, going back, movement between turns)

Zach's first play of the hosted game, on a laptop with a trackpad:

- "If you back out of the battle page you go right back to the army select
  screen. That can't work that way because you lose your progress. Need a
  dedicated main menu and a new screen. some of the trackpad actions make
  the page go back so it happened a few times by accident."
- "Battles look good but what is possible with animation, can we have
  transition movement between turns."

What follows from it:

- The front address is a main menu, the one place everything hangs from.
  It replaces the ruling of 2026-10-30 that the front page opens the
  battle waiting on you: a battle is one tap from the menu, and a link to a
  battle (a Discord message) still goes straight into it.
- The browser's Back never loses his place, and never lands on a form that
  has done its work.
- The map moves between turns. It is drawing only: nothing about a
  battle's outcome or what is told changes.

### How the main menu, going back and movement between turns were built (Claude's choices, open to change)

*The main menu* (`menu` in `src/web/public/app.js`), at `/` (and `/battles`,
the old "Your battles", now the same page). Titled "Cohort", "The main
menu" beside it. In order:
- "Your battles going on": every battle not over, and a battle night ended
  while a next day can still be fought (`fightOn` in the battle's line,
  `NIGHT.fightOn`: "Night has fallen. You can fight again the next day").
  The one he opened last is first (this browser already kept its battles in
  that order). Each says where it stands in one bold line: "Your orders are
  wanted", "Your orders are with the army: sent 5 min ago", the night's
  line, or the call to a next day; then the kind, his side, against whom,
  the turn and the time. One tap opens it.
  Guessed: the brief's example "waiting on your friend" is not used. The
  ruling of November 23 ("Two players") took "Waiting on the enemy" away,
  because it tells him the other side was asked; "Your orders are with
  the army" is the line the tent already uses. The other reading: Zach
  wants it said plainly against a friend, which would undo that ruling.
- Under them, "Every battle is saved as you go. Leave one when you like:
  it is here to come back to."
- "A new battle" (the muster): the main button when nothing is going on,
  a plain one when something is (the battles are what he came back for).
- "Your Commanders and officers", with their names under it ("Niall (army
  in the field)").
- "Battles that are over": the last three, the rest behind one tap ("All
  7 battles that are over"). Three is a guess at "many".
- Signing in with Discord, when it is offered (as on Your officers).
- A browser with nothing (no battle, no Commander) is sent to make its
  Commander, and comes back to the menu, not the muster. Guessed: the
  other reading is that a first visit should go on to the muster; the
  menu is one tap from it, and he learns where home is.
- Every other screen has "Menu" in its top bar (the tent, the muster, Your
  officers, "Who leads?"; the army screen and a Commander's page keep
  their own way back on the left and have "Menu" on the right); the
  verdict's "Your battles" button is "The main menu".

*Going back.* The browser's history is kept shallow, with the menu at its
foot (`go` in `app.js`). Each entry the app makes carries how far above the
menu it is and the page it was opened from:
- a page opened by its link (a Discord message, a bookmark, a new tab) has
  the menu put under it, so Back from it lands on the menu;
- a form that has done its work is replaced by where it leads: the muster
  by the tent, making a Commander by the muster, the menu or the battle,
  "Who leads?" by making a Commander, the army screen by the muster or the
  battle, a verdict by the next day's battle;
- the muster and Your officers sit straight on the menu: opened from a
  deeper page, the history is walked back to the first page above the menu
  and that page becomes them;
- a link back to the page this one was opened from (the army screen's
  "Muster", "Menu" from the tent) is the browser's own Back, so nothing
  piles up.
Back is not trapped: nothing stops it or asks first. Guessed: going back
to the page the muster was opened from (Your officers) was the other
reading of "Back from a battle"; he asked for the menu, so it is the menu
from every battle.

What Back did, before and after (each step the page Back lands on):

| Path | Before | After |
|---|---|---|
| front page, a battle waiting | (went straight into it) Back left the game | the menu; Back leaves the game |
| menu, A new battle, muster, the battle | Back: the muster's form | Back: the menu, the battle at the top |
| first visit: making a Commander, then the muster, then a battle | battle: the muster; muster: making a Commander | battle: the menu; menu: leaves the game |
| muster, Buy your own army, kept | Back: the army screen, then the muster | Back: the menu (the army screen gave way to the muster) |
| a friend's link, Who leads?, a new Commander, the battle | battle: making a Commander; then Who leads? | battle: the menu |
| a battle opened from Discord in a new tab | Back left the game | the menu |
| the verdict, Fight again the next day | Back: the old verdict | the menu |
| Your officers, Your record | Your officers | Your officers (unchanged) |
| Your officers, Muster a new battle, the battle | battle: the muster; muster: Your officers | battle: the menu |

*Accidental swipes.* `overscroll-behavior-x: none` on the page (`html`,
`body`): a sideways swipe that reaches the page's edge goes no further, and
in Chromium on a Mac (Chrome, Edge, Brave) that is what stops the
two-finger swipe from going Back. `overscroll-behavior: contain` on the
map, so its own scrolling never hands the swipe on to the page. On the map
a sideways two-finger swipe now moves the map sideways (the wheel handler
took every wheel event to zoom, and a sideways one zoomed by nothing);
up and down, and a mouse's wheel, zoom as before. Pinch-zoom and the map's
own pan are untouched. Tested in Chromium (a test checks the styles, and
that a sideways wheel on the map moves it and leaves the page where it
was). Not tested: Safari and Firefox. Safari (16 and later) honours
`overscroll-behavior`, but its two-finger swipe Back on a Mac is the
system's and is not stopped by it; on the map, the wheel handler takes the
swipe first, so there it should hold. Firefox on a Mac is meant to honour
`overscroll-behavior-x: none` for its swipe Back in its recent versions;
not checked.
An iPhone's swipe from the screen's edge, and Android's system Back
gesture, cannot be stopped by a page; they now land on the menu, which
is safe.

*Orders not yet sent* were already kept for each battle in this browser
(`cohort.draft.<seat>`) as they were typed, and cleared once sent; the
"Give an order" button on the Army tab did not keep what it put in the box
until a key was pressed, and now does. A test shows them there through
Back, the menu and a reload, and gone once sent. The tent's foot says "The
battle is saved as you go, and your orders not yet sent: leave when you
like, and come back from the menu."

*Movement between turns* (`src/web/public/motion.js`; the map's counters
carry what they are in `map.js`: whose, which, whether seen, where). When a
turn's new view comes in (orders sent and the turn run, or the page finding
the turn ran while it waited), the map is drawn as before and then moved
from the map as it was:
- Everything moves together over 2 seconds (`MOVE_MS`), easing in and out.
  "A couple of seconds" read as two; the other reading is three. The
  dispatch tab is shown at once, as before, and the orders can be written
  while it moves: nothing waits for it.
- *Fog of war decides what moves.* Only the two views his side was given
  are used, and nothing more is asked of the server. A unit slides only
  when it is in both views as the same kind of mark: his own (as he knows
  them, by rider or by sight), an enemy in sight in both, or an enemy last
  seen in both. The slide is a straight line between the two places his
  map showed; no path is drawn through ground he did not see.
- An enemy newly seen fades in where it is seen. One lost from sight: the
  counter fades out where it was seen, and the "last seen" mark fades in
  where it was last seen. A unit gone from his map fades out where it was.
  An enemy unit whose kind he learns this turn is known by a new name (the
  server's stand-in id gives way to its own), so it fades in rather than
  slides: drawing it as the same unit would be the browser deciding
  something the server did not tell it. The other reading: slide it, as
  the eye expects.
- His own units that broke this turn, and those destroyed or that left the
  field (the view's `fallen`), say so where they were, in the vocabulary's
  words ("broke", "destroyed", "left the field"), for about two seconds.
  The enemy's breaking is not shown on the map: the view says it only in
  words (`holding`), and the dispatch tells it.
- *A fight* is a short ring, pulsing once near the end of the movement,
  where one of his units lost men, or where an enemy unit he saw in both
  views lost men he could count. The view has no place for "a fight" as
  such; this is the plainest sign the two views already hold. The other
  reading (a mark at every place blows were struck, from the dispatch's
  events) would need the server to send places it does not now send.
- The labels, the orders' arrows, his range for orders at once and the
  camps fade in over the last third, as the units arrive (the camp a unit
  carries moves with nothing, so it is better faded than left behind).
- A tap anywhere finishes it at once, and on the map that tap does nothing
  else (it would otherwise pick a unit or name a place). Dragging and
  zooming leave it running; the map is drawn again for a new zoom only once
  it has finished.
- *Reduced motion*: with the browser's "reduce motion" set, none of it; the
  map changes at once, as before.
- *Smooth on a phone*: each counter moves by a CSS transform through the
  Web Animations API; nothing is laid out again while it runs. Measured in
  Chromium at 390 px, three times the pixels, the processor slowed four
  times, on Greywater (2 km), 11 to 14 units on the map: 60 frames a
  second, the 95th worst frame 16.8 ms, over six turns. Twenty-odd units
  was not reached in that battle; the work grows by one transform a unit.
  Not measured on a real phone.
- The replay slider on the verdict moves the same way between its steps.
- Turns in their ten-minute steps: left undone. It is not cheap. The
  server builds a side's view once, after the turn has run; the steps
  between are not kept. To play them, the server would have to keep (or
  rebuild, by replaying the order log a step at a time) the side's view
  after each ten-minute step, cut by the same fog code as the view
  (`view` in `battles.js`, what his riders had brought him by then, not
  what was true), send them with the turn, and the fog-of-war test would
  have to cover every step. Then the browser would play them as it now
  plays one step.
- Tested in Chromium: units end exactly where the view puts them (each
  counter's square measured on the screen against the view's square); with
  reduced motion they jump as before; a tap finishes it and picks nothing.
  The other browser tests run with reduced motion set, since they look at
  where things end up.

## Rulings, November 28, 2026 (units share a tile and pass through one another)

Zach, having played the game (November 28, 2026):

- "does not look like units can overlap in the same space. same tile but
  that does not matter."
- Asked what he meant: "Units were supposed to be able to overlap and pass
  through one another but that does not look like the case"
- Told that enemies still do not pass through each other, they fight:
  "Only friendly units can do that"

So: units of one side share tiles and pass through one another; units of
opposite sides never do. This is his direction of October 21 ("Stacking":
units may share a tile instead of blocking each other, with penalties once
a tile holds more than a threshold, growing worse the more it holds; it
replaces one-unit-per-tile occupancy). The marching in column of November
24 ("How columns, wavering under fire and flight were mended", part 1) was
never his ruling: it was an instruction to an earlier agent, to cure armies
packing onto one tile, and it went against that direction. It is withdrawn,
and with it the line "A ford or bridge still takes one unit at a time" in
the rulings of the same day above.

### How sharing a tile and passing through were restored (Claude's choices, open to change)

Measured against main at 96e8ff5, the same seeds before and after.

**What a unit does now.**
- *Meeting its own men* on the march: it walks onto their tile and on
  through, or stops among them if that is where it was sent. It does not
  wait for a friend's tile, go round a friend, or hold back on a bank.
- *At a ford or bridge*: as on any tile. As many units as the tile holds
  may stand on it or cross it at once.
- *When it crowds*: what limits a tile is the crowding table and its cap,
  as directed (`tables.CROWDING`, unchanged): up to 100 men organized; 150
  crowded (-1 in a fight); 200 compressed (-2, a tenth of its march); 250
  crushing (-3, a quarter); 300 critical (-4, half its march, and heart
  lost in each round of fighting); no more than 300 men on a tile. These
  are his table with the thresholds quartered for 25 m tiles, and the
  movement losses of October 29 ("Crowding punishes fighting, not
  moving"); checked against both, and tested ("the crowding table is
  Zach's density table quartered ..."). The player is told when his men
  stand packed at the end of ten minutes, as before: "Spears' ranks were
  critical: 300 men packed onto one spot ..., which blunts their
  fighting".
- *Enemies* never share a tile and never pass through each other. A tile
  with an enemy on it is never entered (`occupancy.js`, `canEnter`), and
  movement goes a step at a time for every unit in turn, so two units
  marching at each other along a road stop face to face; there is no
  stepping through. One looking for a fight that comes up beside an enemy
  stops and fights; one only marching stops at him, or walks round him
  where there is open ground (ruled October 21: coming beside an enemy is
  not a forced fight). A broken unit runs round an enemy in its way, never
  through him (kept, below). A unit shoved back onto an enemy's tile is
  not moved (`crush`), and the winner follows up only into ground no enemy
  holds. Checked after every order in the 8,800 battles of the fairness
  measure below, before and after: no tile ever held both sides. As his
  direction and the older rulings say. Tested: "a unit never shares a tile
  with, or passes through, an enemy unit: two sides marching at each other
  along one road meet, and fight".

**Removed.** `makeWay` and the `keepApart` switch in
`movement/simultaneous.js`, and with them everything added only to cope
with waiting: a unit waiting on a friend who waits on it (two units
marching opposite ways along a road), men only standing on a road being
gone in among after all, the extra pass of the tick when a unit halted, the
`queued` report, and the rule in `battle.js` that a unit queued behind its
own men kept its order. `tables.MARCH` (`ROUND`, `CROSSINGS`) is gone from
`tables.js`. Its test file is retired to
`archive/src/engine/battle/tests/columns.test.js`; the tests that asserted
the rule ("units sent along a road at the same time march in column, one
unit to a tile ...", "a ford passes one unit at a time ...", "a column held
up at a ford by its head in a fight waits on the bank ...") are gone with
it; "two units of one side marching opposite ways ... pass each other",
"a unit whose road ... is held by a friend standing on it ... goes on
through him" and "a unit going at an enemy may still step in beside a
friend already fighting him" are rewritten in
`battle/tests/pass-through.test.js`; the three flight tests moved, as they
were, to `battle/tests/flight.test.js`.

**Kept**, as nothing to do with blocking: a wavering unit calling the
Commander once (`smallFire`); broken units running for their edge by the
open way, round the enemy, and rallying when cut off (`flightPath`; its
step round an enemy in the resolver, which was switched on with
`keepApart`, is now always on: only running units use it); horse archers
with their backs to the field's edge; the Commander caught running
(`COMMANDER.CAUGHT`); units forming up side by side at a place they are all
sent to (`formUp.js`: it only gives each a tile to make for, and no unit
waits for another; on the way they pass through one another); a searching
unit that gets no nearer its place giving it up (`SEARCH.STUCK`); seeded
ties of who steps first; the step into a crossing (`crossing.js`).

**Added: a step onto a crowded tile costs what the crowding costs**
(`occupancy.js`, `crowdingOnEntering`, `crowdedStep`). Before, the table's
movement loss was taken only from the tile a unit began its ten minutes
on, so a unit marching through a packed tile paid nothing. Now a step onto
a tile its own men stand on is dearer by the tier the tile would be in with
it there: onto 100 men (200 with its own) a tenth dearer, onto 200 (300,
critical) twice the cost. Tested: "a ford holds as many men as any tile,
and pays for crowding as any tile does". *Guessed*; the other reading is
that his "-25% move" was only ever meant for a unit standing in the press,
not one going by.

**The forming-up places, measured again.** Between two computer armies of
the same faction, 400 battles a field and kind with the west called red
and 400 with it called blue (800 in all, the same seeds before and after;
a night or draw counts a half), the west's share:

| Field, kind | before (main) | the rule alone | after (places below) | red-west / blue-west after |
|---|---|---|---|---|
| Crownhill, pitched | 45.6% | 47.9% | 47.8% | 49.5 / 46.0 |
| Crownhill, the fords | 48.0% | 40.6% | 48.3% | 47.6 / 49.0 |
| Ashford, pitched | 45.4% | 46.3% | 45.3% | 46.5 / 44.1 |
| Ashford, the bridge | 57.6% | 70.9% | 49.1% | 47.5 / 50.8 |
| Thornwood, pitched | 55.4% | 51.3% | 50.6% | 54.8 / 46.5 |
| Thornwood, the knoll | 57.4% | 40.6% | 48.3% | 50.3 / 46.3 |
| Raven Ridge, pitched | 43.9% | 42.4% | 48.9% | 49.3 / 48.6 |
| Raven Ridge, the gap | 47.2% | 47.6% | 47.3% | 46.0 / 48.5 |
| Greywater, pitched | 55.8% | 47.9% | 46.4% | 47.5 / 45.3 |
| Greywater, Elderby | 42.6% | 41.8% | 49.3% | 49.6 / 48.9 |
| Greywater, camps | 53.6% | 47.8% | 47.4% | 49.8 / 45.0 |

(Main was already outside 45 to 55% on six of these with the column rule:
this measure names the sides both ways and uses more battles than the
rounds before.) Places moved, each for one kind only (`deployFor`), the
others left where they were since they measure fair:
- *Ashford, the bridge*: the west at (6, 27), under the Low Downs (was
  (8, 25)). 43 to 52% a tile either way for either army (400 battles
  each). Its first unit reaches the bridge 11.5 minutes after the east's,
  so the test that both armies are as long marching allows a quarter hour
  on Ashford (from as near as the east, the west won 71%). (7, 26) passed
  the ten minutes at 47.6% but was 45 to 70% a tile either way.
- *Crownhill, the fords*: west (12, 23), east (27, 17) (were (11, 23),
  (27, 18)). 48 to 55% a tile either way but one, the west a tile south
  (36%). (26, 17) gave 50% but stands five tiles from Miller's Crossing,
  and an army starts six or more from any ground (a test).
- *Thornwood, the knoll*: west (6, 21), east (34, 21) (were (6, 20),
  (35, 20)). 40 to 55% a tile either way but one, the east a tile on
  (62%). Who reaches the knoll first decides most of these battles, and a
  tile on the road through the wood often decides that: the east at
  (36, 20) gives 78%.
- *Raven Ridge, pitched*: west (7, 19), east (29, 24), by the river below
  the Stone Ford (were (9, 19), (31, 22)). With the east at x 30 or more
  the west won 36 to 47% wherever it stood (36 places tried); at x 28 or
  29, 50 to 59%. 51 to 57% a tile either way but one, the east a tile
  further east (41%).
- *Greywater, Elderby*: west (13, 41), east (66, 38) (were (14, 41),
  (64, 38)). 41 to 53% a tile either way but one, the east a tile south
  (59%).
Every field has a cliff a tile away somewhere: "fair a tile either way" is
met in most directions, not all, and each exception is in the map's
comment. Not moved back: the places bent for columns that still measure
fair (Ashford's east at (33, 25), Crownhill's east at (30, 24) for the
pitched battle, Thornwood's west at (6, 20) for battles of no kind).
Ashford's east put back at (32, 25) for the bridge gave 69%. *Guessed*:
the other reading puts every place back where it was before columns and
tunes from there.

**Elderby's bridge** is left four abreast, as drawn: with it, all three
kinds on Greywater are even (above). Not measured two abreast.

**Two battles of the soak that did not end within 150 turns** (no day;
red gives no orders; Crownhill, Kush against Berbers, and against Sarmatia
led by a cautious Commander, seed 5). Neither was a jam of men piled on a
tile; in both, both armies were worn to men who would not go in again,
and the computer's last fit unit fought alone while the rest stood.
- *Mended in the planner*: a worn unit (heart at or under its Commander's
  `pullOut`) stays out of the fight only while a steadier unit that will
  close with the enemy is there to fight in its place; slingers or horse
  archers alone do not count (`opponent/planner.js`, `anyFit`; tested: "a
  worn unit stays out of the fight only while a steadier one that will
  close with the enemy is there ..."). Before,
  four worn units stood while one band of slingers searched the whole
  field for the last two enemy units, unseen ten tiles off: 170 turns; now
  122. *Guessed*: the other reading leaves the planner as it was.
- The other, against Sarmatia, ends at 154 turns: horse archers shoot down
  the last of an enemy who stands still. Slow, not stuck. The soak's limit
  is raised from 150 to 200 turns, with the reason in its header.
- The old bug of units packed before a wood never moving stays mended: no
  battle of the soak stalled on a packed tile, and every fairness battle
  ended (8,800 before and after).

**The other measures, before and after.**
- Battle length, median (mean) minutes, the same fairness battles:
  Crownhill pitched 170 (182) -> 170 (183), fords 280 (331) -> 220 (273);
  Ashford 150 (167) -> 140 (172), bridge 130 (149) -> 130 (146); Thornwood
  170 (184) -> 160 (177), knoll 140 (145) -> 120 (133); Raven Ridge 220
  (226) -> 200 (221), gap 110 (124) -> 120 (143); Greywater 180 (227) ->
  170 (209), Elderby 180 (230) -> 180 (220), camps 400 (490) -> 390 (469).
- How they end (of 800): Crownhill's fords by the ground 301 -> 496, an
  army broken 411 -> 262, night 85 -> 41; Raven Gap by the ground 290 ->
  388, broken 497 -> 390, night 11 -> 20; Thorn Knoll by the ground 201 ->
  139, broken 593 -> 656; the Old Mill Bridge by the ground 279 -> 291;
  Elderby 43 -> 38. Pitched battles end by an army broken, as before (797
  to 800 of 800).
- Crowding events a battle (a unit's ranks crowded or worse, told to its
  side; critical in brackets): Crownhill 10.4 (0.7) -> 16.4 (1.1), fords
  5.5 (0) -> 8.1 (0.1); Ashford 11.6 (1.2) -> 16.5 (1.6), bridge 11.5
  (1.0) -> 14.6 (1.1); Thornwood 14.1 (0.8) -> 22.4 (2.4), knoll 13.4
  (1.7) -> 19.2 (2.4); Raven Ridge 10.1 (0.8) -> 14.1 (0.7), gap 8.2 (0.3)
  -> 13.5 (0.6); Greywater 18.7 (1.9) -> 37.3 (5.5), Elderby 17.9 (1.7) ->
  40.4 (5.0), camps 40.4 (4.8) -> 71.5 (11.0). More, as it should be:
  units that share ground pay for it, and are told.
- Units halted with their way blocked, a battle: Crownhill's fords 0.45 ->
  0.35, Thorn Knoll 0.26 -> 0.02, elsewhere about none before and after.
- Battles that come to nothing (`no-fight.js`, 570 each): the computer
  0 -> 0 (night 11 -> 5); pitched 0 -> 0 (night 1 -> 0; two quiet hours
  15 -> 20); against an idle player 0 -> 0.
- Characters (`character-league.js --rounds 4`, against the field):
  steady 48 -> 46%, bold 52 -> 47%, cautious 50 -> 56%. **Worse**: the
  cautious Commander, who pulls worn units out early, gains now that they
  step back through the men behind them. His `pullOut` at 35 and 30 gave
  55 and 54%: not that alone. Left; not tuned here.
- The Commander taken (`captive-league.js --battles 2000 --policy wait`,
  the 1 km fields): 1 in 24.7 -> 1 in 23.3 (ruled about 1 in 19 to 24).
- Camps on Greywater (`camps.js --battles 240`, mirror): the west 53 ->
  49%; over in a day 206 -> 217, two days 31 -> 22, three 3 -> 1; 8.4 ->
  7.7 hours; a camp burned in 50 -> 59% of battles, always by the side
  that lost; rallied in camp 1467 -> 1352.
- The soak: every battle ends (within 200 turns; above).
- `npm run balance`: unchanged, every line (a duel has no march).
- Nothing was tuned so that a plain order wins (ruled November 28).

**Fingerprints retaken** (old values in their headers):
`asked-unchanged`, `messengers-unchanged`, `attack-named-unchanged`,
`follow-unchanged`, and `camps.test.js`'s battles without camps. **Tests
whose seeded battles moved**, the smallest change each (in `src/web`):
`night.test.js` Ashford seed 4 -> 6 (three tests; seed 4 now ends with the
field held at nightfall) and the man who ran, Thornwood seed 2 -> 263 (of
seeds 1 to 360 the only one where a unit of his runs off the field and
night ends the battle); `verdict.test.js`, the horse that broke and
rallied, seed 1 -> 8, and ground held and lost, Raven Ridge seed 3 -> 2;
`follow.test.js` looks after two turns, not three (by the fourth the
velites have met the enemy at the ford, now nearer, and broken). And in
`harness/tests/first-battle.test.js`, Ashford's quarter hour (above).

## Rulings, November 30, 2026 (both armies stack; the cautious Commander)

Zach, told that enemies never share a tile:

- "Enemies can stack as well, just not on my troops"

So the rule is by side and the same for both armies: the enemy's units share
tiles and pass through one another as the Commander's own do, and no tile
ever holds men of both sides. This is what was built on November 28
(`movement/occupancy.js` refuses a tile only for a unit of the other side or
a tile at the cap); nothing was changed.

Zach, asked whether the cautious Commander should be weakened now that he
wins 56% against the other two characters (he pulls worn units out early,
and they can step back through the men behind them):

- "I like cautious commander doing well"

So the cautious Commander stays as he is. His 56% in the character league
is no longer an open item, and nothing is to be tuned to bring it to 50%.

## Rulings, November 30, 2026 (the battle screen on a phone)

Zach, after playing on his phone:

1. "No need to constantly have the game type taking up screen space especially on a phone. Just have it say the game type somewhere."
2. "On a phone shrink the top bar, say more with less, but I like the buttons there"
3. "Can we have an option to replay the movement. When you click give orders it should switch the the map and clear out everything so you just see the movement. Then the hud returns"

### How the smaller bar, the kind of battle and watching the movement were built (Claude's choices, open to change)

All in the browser app (`src/web/public/app.js`, `app.css`), with three
small fields added to the seat's view in `src/web/battles.js` (below).

**The kind of battle.** The paragraph under the bar is gone as a standing
line. The kind is said in a word or two in the bar ("Pitched battle",
"Battle for ground", "Battle of camps": `KINDS[kind].name` from
`words.js`, sent as `battle.kindName`, its first letter made a capital),
dotted-underlined. A tap on the middle of the bar opens a small sheet over
the map: the battle's name, your side, the turn and the full time, the
kind's title, how it is won, and the line that stood under the bar (who
holds which ground; in a battle of camps, where the camps are). Any tap, or
Escape, closes it. "How it is won" is the first dispatch's words
(`kindSaid` in the view: for ground, `GROUND.toFightFor` and its rule; a
pitched battle, `KINDS.pitched.tent`; camps, `KINDS.camps.said`); nothing
new was worded. I guessed the sheet over a chip in the map's corner: the
map's corners already carry "Your army", "You" and the tools.

**What stays live under the bar.** I looked at what the old line carried
that a Commander must not miss: in a battle for ground, a side on the clock
to win by holding it (the battle ends when that runs out), and in a battle
of camps, an army broken and holding out by its camp. Only that is kept in
view, only while it is so (`groundClock` in the view), in the dispatch's
own words: "The enemy has held the Old Mill Bridge long: unless you take it
from him within 1 h, the field is his." (`GROUND.close`, `GROUND.held.close`,
`GROUND.some.close`, `CAMP.holdsOut`). Who holds a piece of ground with no
clock running is not kept: the map already labels it ("held by the enemy").
The other reading: keep the whole who-holds-which line whenever anyone holds
anything. It is two to three lines on a phone, which is what was asked away.

**The top bar on a phone** (under 900 px, the width where the tent's panel
goes under the map): one row, 48 px. Menu (44 px), the middle (a 44 px
button), and where the battle stands ("Your orders", unchanged). The middle
says the turn and the time of battle on one line ("Turn 3 of 12 · 1 h 20
min"; on the first turn only "Turn 1"; in a battle of camps "Day 2 · turn
5 · ..."), and the kind under it, with "night in 40 min" after it once
night is an hour off or less (`NIGHT_NEAR`, a guess: about one or two
turns). The battle's name, your side and the full clock moved into the
sheet. A desktop keeps the fuller bar as it was (name; side, turn, time,
night), with the kind after it and the same tap. The map's own buttons are
untouched.

**Watching the movement.** When the movement starts (`renderMap` with
`state.watch` set), `#app` gets the class `watching`: the bar, the line
under it, the panel (tabs and all), the map's buttons, its hint and its
ground marks are hidden, the page goes to the top and, on a phone, the map
fills the screen (100dvh); what was in the middle of the map's window stays
there. It plays for 2.8 s (`WATCH_MS`, the usual 2 s a little longer, since
it is the only thing on the screen), then a 0.3 s pause on where the units
ended, then everything returns as it was, the page scrolled back to where
it was, on the Dispatches tab as before. A tap (or Escape) finishes the
movement and brings everything back at once. The "broke"/"destroyed" marks
finish fading after the screen returns.

When it is watched, and when not (3b): watched when his own "Send the
orders" brings a new turn back, when his "Wait, and let them fight" (or an
offer) does while he is held, and when a new turn comes in while he waited
on the other player with his orders sent and no orders box open. Not
watched when he has "Change your orders" open or any box focused while he
waits, when he answers an offer at the table (he may be writing orders), on
the call to a next day, and on the verdict's replay slider (as it was).
With reduced motion asked for, nothing moves and nothing is hidden, and
there is no "Watch the turn again".

**Watch the turn again.** A quiet button at the head of the Dispatches tab,
"Watch the turn again" (inline in `app.js`, as the app's other button words
are). It replays the last movement the same way: the map as it was is drawn,
then moves to now, with the screen cleared. The browser keeps the view it
had before this one (its units, enemies as it knew them, the fallen, the
ground and the camps; not the map) in memory and in `sessionStorage`
(`cohort.lastTurn.<link>`, with try/catch), marked with the turn it led to:
a reload in the same tab keeps it; a new tab, or a turn it did not see
arrive, has none and shows no button. Nothing is asked of the server and
nothing the side was not shown is kept. The other reading: a server route
for any earlier turn; not wanted ("cheap and good enough").

**Measured.** The watched movement on Greywater (2 km) at 390x844, device
scale 2, touch, Chromium's CPU slowed 4x and 6x, three turns each with 11 to
19 units on the map (7 of his, 4 to 12 of the enemy's): 60 frames a second
(the frame gap 16.7 ms at the median, 16.8 ms at the 95th percentile and
worst) at 1x, 4x and 6x. (Headless Chromium; the frames counted are the
page's, by requestAnimationFrame.)

**The view** (`battles.js`): `battle.kindName`, `kindSaid` and
`groundClock`, all from what every side already knows (the kind, the rule,
and who holds the ground and since when, which `groundLine` already told).
Tests: `src/web/tests/battle-kinds.test.js`, "the tent names the kind of
battle in a word...", and five new browser tests in
`src/web/browser/battle.browser.js` (the bar; only the map while it moves;
watch again; reduced motion; a turn come in while waiting). The movement
tests now wait for the dispatch to be in the page, not shown, since the
tabs are hidden while the map moves.

## Rulings, November 30, 2026 (why a unit is not doing what you ordered)

Zach, from a phone screenshot of a live battle (Crownhill, a pitched battle,
Germania against the Berbers, he red, turn 5, 1 h in; the Army tab's card
for the Warriors read "F6-NW · ford", "tribal spearmen, 88 of 100 men",
"Order: marching to F6-NE", with an enemy counter beside them):

- "Is it possible to see why my warriors are not attacking the enemy yet, it's taken 3 turns to get there"

Zach, the same day, on giving orders from the map:

- "If you click a unit then click an enemy it should order an attack."

And, asked about several enemies on the tapped tile:

- "If there are several enemies on the same tile you would have to fight them all right. 300 men in a small space can't be selectively attacked."

So each of his unit cards says, under its order, what the unit is doing now
and, when that is not what he ordered, why. A tap on one of his units, then
on an enemy, orders an attack on it; a tile with several enemies is one
attack on them all, with no question.

### How the unit card's 'now' line was built (Claude's choices, open to change)

**What was wrong in his battle.** Replayed on the same field, armies and
order (his seed is unknown; seed 7 comes closest): enemy swordsmen arrived
on F6-NE, the very place the Warriors were sent, and held it. A unit never
enters a tile an enemy stands on, so the Warriors stopped in the ford beside
it (F6-NW), the worst ground to fight on, and fought from there, while the
card still said "marching to F6-NE".

**The line.** `src/web/nowLine.js` builds one line per card, on the server,
into the view's `own[].now`; the card shows it as "Now: ..." under
"Orders:", which reads better at 390 px than a longer order line. A card
with nothing to add has no `now` and looks as before. Its words are
`NOW` in `narrator/words.js`; the officer's own news reuses the dispatch's
lines (`HELD_BACK`, and `plainFact` for a lost thread, a quarry gone, a
unit lost from sight, a halt). Seed 7, the Warriors' card, turn by turn:

| Turn | Before | Now line (after) |
|---|---|---|
| 2 | Orders: marching to F6-NE | Enemy swordsmen 1 hold F6-NE, where you sent them |
| 3 (at the ford) | Orders: marching to F6-NE | Enemy blue men, enemy slingers and enemy swordsmen 1 hold F6-NE, where you sent them. Slow going in the ford |
| 4 (fighting) | Orders: marching to F6-NE | Enemy riders, enemy slingers and enemy swordsmen 1 hold F6-NE, where you sent them; your Warriors fight enemy blue men and enemy slingers in the ford |

When everyone holding the place is among those it fights: "Enemy swordsmen
1 hold F6-NE: your Warriors fight them from the ford".

**Which cases, and from what.** Each is read from what the engine already
keeps; nothing new was added to the engine, and no battle runs differently.

- *In a fight*, with whom: the fights going on now
  (`battle.previousEngagementKeys`); everyone it fights is named, a stack
  included. The ground is named only where it matters (ford, woods, marsh,
  river, high ground, bridge).
- *Sent to a place an enemy holds*: the order's target square, and the
  enemies his side sees there (or saw there as of his word of the unit).
  "Holds" is by the quarter-square his orders name, not the exact tile (the
  other reading): that is how he gave the order and how the dispatch says
  "arrived ... and hold it".
- *In the way*: the `move` event's `blockedBy`, and the `halted` event when
  a carried-over order is given up.
- *Under fire*, from whom: `volley` events this tick, when not in a fight.
- *Slow going*: on the march, short of the place, on ground that costs more
  than open field for that unit (`MOVEMENT_COSTS` through the perks'
  `moveCost`: a ford, woods, marsh or hill); and "slowed by packed ranks"
  when its crowding tier costs movement.
- *Held back* (rallied with no heart): the `heldBack` event.
- *Lost the thread, quarry gone, lost the unit it kept by, halted*: told
  once, in the stretch of battle since his last orders (the last of
  `game.history`), in the dispatch's words.
- *Order not reached yet*: already on the card ("On the road: ...", from
  the riders); not said twice.
- *Kept only part of the order*: the engine keeps no fact for it beyond
  `lostThread`, which is told; nothing more was invented.

**Fog of war.** With no Commander on the field the line is of the last tick
run. With one, it is of the tick his last word of that unit left it
(`word.units[id].heard`): the fights are then read from that tick's
`contact`/`exchange` events, never from the engine's state now. An enemy is
named only if it is among those his side knows (sight, or word of it);
otherwise "an enemy you cannot see". Tests: `src/web/tests/now-line.test.js`
(the rules, and a whole battle in which no line names an unseen enemy) and
the rider test in `messengers.test.js` (no line names an enemy he has not
heard of).

**Guesses.** That the place is "held" when an enemy stands anywhere in the
quarter-square (above). That "slow going" is said only while the unit is
marching and short of its place; the other reading, saying it whenever the
unit stands on slow ground, would put it on every unit holding a wood. That
one-off news (a lost thread) stays on the card until he next gives orders,
not only for the tick it happened.

### How tapping an enemy was built (Claude's choices, open to change)

With one of his units picked, a tap (or a drag) on a tile where an enemy in
sight or last seen stands adds "<Unit> attack <enemy>" to the orders, in the
words the reader already reads ("Warriors attack enemy blue men";
`interpreter/grammar.js`, an attack on a named enemy). A tap on empty
ground still marches there; with no unit picked a tap on an enemy names the
place, as before. Only enemies the server sent can be tapped
(`map.js`, `enemyAt`): nothing new comes from the server.

**A stack is fought together.** A tap on a tile with several enemies adds
one order, with no "Which one?" (that stays for a stack of his own units).
The engine fights his way already: `detectEngagements` pairs a unit with
every enemy within a tile, and the resolver shares its effort among them.
The order names one: the first in sight, in the order the Army tab lists
the enemy (the other reading, the strongest, would need a number his side
is only told roughly). The hint says it is all of them: "Added to your
orders: Warriors attack enemy slingers, and enemy swordsmen 1 who stand
with them", and the read-back adds a note to any attack on one of a stack,
typed or tapped: "Enemy swordsmen 1 stand with enemy slingers: Warriors
will fight them all" (`ATTACK_STACK` in `words.js`). If the named one later
leaves the stack, the attackers follow the named one: the order is an
attack on that unit, not on the tile. A name two enemies share ("enemy
troops") is told apart by its square ("attack enemy troops at F6-NE").

## Rulings, November 30, 2026 (orders for all units)

Zach, playing the live game on his phone (no AI key: the grammar alone
reads orders), typed "All units enemy, skirmishers ho..." and was asked
'Who do you mean by "All units enemy"? Your units: Warriors, Axemen,
Spearmen, Skirmishers, Comitatus.':

- "Does not understand all units"

### How orders for all units were mended (Claude's choices, open to change)

Measured first with a local server and no AI (Germania: Warriors, Axemen,
Spearmen, Skirmishers, Comitatus). "everyone advance, skirmishers hold",
"all units advance, skirmishers hold", "everyone hold, warriors to E6",
"everyone fall back, comitatus hold", the same with "and" or no comma, and
"every unit advance", "each unit advance", "the whole lot advance" all
asked "Who do you mean by ...?". The cause: the grammar read the whole
line as one hold, with "everyone advance, skirmishers" for who, and
`orders.js` took any who that began with "everyone" as whole, so the line
was never cut. (It cut "all units attack enemy, skirmishers hold" only
because the comma made the line look like two things.)

What the engine was sent, when the line did cut: both orders to the
Skirmishers, "advance" then "hold". The engine gives orders in the order
sent and the last one stands, so "all units attack enemy, skirmishers hold"
left them holding, but "skirmishers hold, everyone advance" sent them
forward, and the read-back listed them under both.

What was built (`src/interpreter`, `src/narrator/words.js`):

- **Who is everyone, in one list** (`grammar.js`, `EVERYONE`): everyone,
  everybody, all, all units, every unit, each unit, every single unit,
  all my units, all your units, all my men, all the men, the men, all
  troops, all forces, all of you, the army, the whole army, the entire
  army, the whole lot. The grammar reads any of them as "everyone";
  `orders.js` (`WHO_START`, where a line is cut) and `resolve.js` (finding
  his units, and "everyone except ...") are built from the same list. The
  AI reader's prompt was not changed.
- **Words for who that hold an order are not a who.** "everyone advance,
  skirmishers", "all units enemy, skirmishers": an order word inside the
  who, or more words after "all units" than "else" or "except ...", and
  the piece is not read as one order (`grammar.js`, `whoOnly`). So the line
  is cut, with every plain verb, either way round, with a comma, "and", a
  full stop or nothing between. Also: an enemy or a place to charge never
  holds an order word ("everyone charge skirmishers hold" is two orders,
  not a charge at "skirmishers hold").
- **A unit named wins over "everyone" in the same message**, whichever
  comes first (`resolve.js`): "everyone" orders every unit not given an
  order of its own by name. The engine now gets one order for the
  Skirmishers, "hold", and the read-back lists them once. A unit kept by
  ("velites follow the legionaries") is not taken out of "everyone".
  "Everyone else" works as before. With every unit named elsewhere,
  "everyone" orders no one and asks nothing.
- **The verb left out** ("all units enemy", "everyone enemy", "warriors
  enemy"): asked, never guessed: "What should all your units do about the
  enemy?", with two answers to tap, "advance on the enemy" (the words the
  read-back gives an attack) and "hold". The tap puts "all units attack
  the enemy" or "all units hold" in place of the words (the app's
  existing choices; nothing in `src/web` changed).
- **Who understood, what not**: the question says so, "I know you mean
  all your units, but I don't follow what they should do: "dance"." (the
  existing words for a unit, now "I know you mean ..." for both). The
  paths that asked "Who do you mean by <the whole phrase>" when who was
  known now ask this, and a line whose unit is unknown asks who by that
  unit's own words ('Who do you mean by "legionaries"?', not by
  "legionaries advance").
- **One unclear piece keeps the clear ones**: with no AI, a piece at a
  comma or "and" that begins with who and is not read is cut off and asked
  about alone, so "All units enemy, skirmishers hold" holds the
  Skirmishers ("send the orders that were understood") and asks only about
  the first piece.

Guesses, and the readings not taken:

- "All units enemy" could have been read as "all units attack the enemy"
  (what he almost certainly meant). Not taken: it is an order to the
  whole army, and the rule is never guess; one tap answers it.
- An unclear piece is cut away from the clear ones **only with no AI**
  (or when the AI fails). With an AI the whole line still goes to the AI,
  which reads what the grammar cannot ("spears to the bridge and archers
  slip into the trees unseen"); cutting first would hand it half a
  sentence. The other reading: cut always.
- Without a comma or "and", an unclear piece is not cut off: "all units
  enemy skirmishers hold" asks what all units should do about "enemy
  skirmishers hold", rather than guess where one order ends.
- "the men", "all the men" are everyone, as they already were; "all the
  archers" is not (bare "all" before a kind of troops is those troops).

Measured (the probe, Germania, no AI): every line above reads as two
orders or asks the right question; `npm test` 1236 pass; `npm run soak`
every battle ends. Lines in the interpreter tests and the AI bench read
the same as before, but for the questions' wording and the cases above.

## Rulings, November 30, 2026 (units sent far go silent)

Zach, playing a live battle on his phone (Crownhill, a pitched battle,
Germania against the Berbers, he red, with his Commander on the field):

> "Units sent on long missions are seemingly lost forever. I sent two units around to flank and they are gone and have not heard from them"

### What was found, and how word from far units was mended (Claude's choices, open to change)

The rulings of November 23 stand untouched: he sees for himself within 6
tiles, news of the rest comes by rider, he notices when no word comes and
is never told a unit is cut off, an order on the road still arrives and no
word returns. Nothing in `src/engine` was changed; the balance table is
untouched.

**How it was measured.** Through the server's API, a Commander on the
field the way the muster makes one (a Commander's token in `POST
/api/battles`; the probe handed to this work made its Commander under a
name the server refused, so it fought with none). Crownhill, pitched,
Germania against the Berbers, red: Axemen sent round by Harrow Bridge and
the North Ford to behind the enemy (B3-SE, F2-NE, I3-NE, J6-NW), Spearmen
by the South Ford (C9-NW, D9-NE, H10-NW, J7-SW), a leg at a time as he
saw each leg done; every stop recorded where each truly was, what his
Army tab and map showed, the dispatch, the orders on the road, and
whether a rider could get through and what stopped him. Then a small
league of its own (40 battles on the four 1 km fields, the planner as the
enemy with orders by rider, the planner for the rest of red's army, two
units of red's sent round the two wings to behind the enemy in three legs
each), reading from his own ledger how long each flanker went without
word and, tick by tick, why no rider could get through.

**What he is shown.** No living unit of his is ever missing from the Army
tab or the map: every stop of every run showed each one, where his last
word put it. A unit he has had no word of was shown there, faded, with a
red cross and "no word" on the map, and "no word of them since 2 h 50
min into the battle" on its card. Word comes every ten minutes from each
unit, as old as the ride: flankers far off were routinely known as they
were 30 to 50 minutes before. In the Crownhill run, both flankers went
silent together at 3 h (both were far off, and the Commander's own unit
was in a fight with the enemy on all four sides of it, so no rider could
leave him); they were marked "no word" at 3 h 30, and word of both came
again at 4 h ("Word has come from Axemen again"). Spearmen's next order
was caught by enemy horse near the Commander, so they stood at H10-NW the
rest of the day, as the rule of a rider taken has it.

| Field | Flankers | No word over an hour | Word came again | Longest silence (median, most) | Ticks cut off of ticks lived |
|---|---|---|---|---|---|
| Crownhill | 16 | 2 (13%) | 2 | 50 min, 80 min | 12 of 1,026 |
| Ashford | 20 | 2 (10%) | 2 | 50 min, 80 min | 21 of 1,362 |
| Thornwood | 18 | 0 | | 30 min, 60 min | 24 of 632 |
| Ravenridge | 20 | 1 (5%) | 1 | 30 min, 70 min | 29 of 876 |

Why no rider could get through, counted in flanker-ticks: the
Commander's own unit in a fight, the four tiles about him all within a
tile of the enemy, 57 of 81 (70%); the enemy's line between, 16; one
enemy unit at the only open crossing, 6; the enemy about the flanker, 2.
Never the ground alone. No way stayed shut: the search is made afresh
every ten minutes from where everyone stands, and on a field cut by a
river it goes round by whichever crossing is open (one enemy unit at a
ford shuts that ford, not the river). Eight orders to flankers were caught
by the enemy on the road.

**So the silence is mostly his design, and not long.** What made units
seem "gone" and "not heard from" was in what he was told:

1. **A far unit getting where he sent it was never told.** The dispatch
   kept quiet every march told late ("marching told late is only noise"),
   and arriving with it: 135 arrivals of flankers in the league, every one
   unspoken when it reached him by rider. In the Crownhill run he was
   asked for orders at 6 h 20 min and at 9 h 10 min with nothing in the
   dispatch but a rider sent, the Axemen having reached the marsh behind
   the enemy each time. **Mended:** an arrival is told when word of it
   reaches him, as old as it is ("Word from 50 min ago: Axemen arrived in
   the marsh (J6-NW)"). Marching and halting stay quiet.
2. **"No word of them since 2 h 50 min into the battle"** made him do
   sums, on a card he must find. **Mended:** the card says "No word for
   50 min: last known at E2-SW, marching to F2-NE", the map's label
   "Axemen, no word for 50 min" (`RIDER.noWord`, `RIDER.lastKnown`). Only
   the "By rider" part of the card changed; the "Now:" line is another's.
3. **Nothing told him, when asked, which units had gone quiet.**
   **Mended:** when he is asked for orders, the dispatch says it in one
   line, first: "You have had no word from Axemen for 50 min, or from
   Spearmen for 50 min" (`RIDER.noWordAsked`). It never says why.

A fault found on the way: a map label that stands for units whose labels
were merged (they would have overlapped) said "no word" of all of them
when only one had sent none. It now names which: "Spearmen, no word for
50 min; Skirmishers"; and a label merged with units about him ("3
units", "1 of yours, 3 enemy") dropped "no word" altogether, and now
keeps it ("3 units; Axemen, no word for 50 min").

Guesses, and the readings not taken:

- "Says once" is read as **one line** naming every unit he has no word
  of, in every dispatch he is asked in while it lasts, with the time
  grown. The other reading: say it only the first time a unit goes quiet.
  Not taken: a dispatch is read alone, often hours apart.
- Only an **arrival** late is told, not each march or halt late; the map
  shows where word put a unit.
- "No word for" counts from when the last report he has **left** the
  unit, as "20 min ago" always has, not from when it reached him.
- What a unit was last known to be doing is its order as his last word
  of it says ("marching to F2-NE"), the card's own words for it.

**Choices for Zach (none built).** The measurements do not say the rule
makes ordinary flank marches unplayable: an hour's silence came to 7% of
flankers, all of whom were heard from again. If he wants it eased all the
same, the cheapest ways, in order of preference:

1. **A Commander in a fight still gets riders out.** Today a rider may set
   out from the Commander's tile but not cross the tiles about him that
   are within a tile of the enemy, so once his own unit is engaged on two
   sides no word comes from anyone beyond 6 tiles, nor goes out: 70% of
   the flankers' silence. Letting him through his own unit's ring (the
   tiles next to him) would leave "behind enemy lines" as it is. A change
   to the engine and the balance table. *Recommended*, if anything.
2. **A unit that reaches where it was sent always sends one rider back if
   any way exists, however long.** Small, and it already nearly is so: of
   the silent stretches measured, none lasted to the end.
3. **"Send word every half hour"** as an order, or riders that may pass
   nearer the enemy at a risk of being taken (as orders already can be).
   More words for the interpreter, or a new roll; the most to build.

Checks: `npm test` 1258 pass, 7 skipped; `npm run test:browser --
--trace off` 41 pass; `npm run soak` every battle ends. Phone screenshots of the
map, the Army tab and the dispatch with two units of no word were looked
at (390 by 844).

## Rulings, November 30, 2026 (the movement follows the ground)

Zach, November 30, 2026:

> "Animation needs to follow terrain."

### How the movement was made to follow the ground (Claude's choices, open to change)

**What moves along a way.** Every counter that moved between two views
(`public/motion.js`, `moveBetween`): his own units, enemies in sight in
both, enemies last seen in both, broken units running and units pushed
back alike. The counter goes along a way over the ground from the tile his
map showed it on to the tile it shows it on now: by the road when the road
is the cheapest way, over a river only at a ford or a bridge, round ground
no unit can enter. It keeps a steady speed along its way (each keyframe's
offset is its share of the way's length), under the same ease-in-out over
the same time as before (2 s; 2.8 s watched on the clear screen), so a
longer way moves faster. A unit that did not move does not move; a unit
newly sighted still fades in, one lost from sight still fades to its "last
seen" mark; the rings and the words for losses, breaking and destruction
are as they were. With reduced motion, nothing moves, as before. The
verdict's replay slider already moves through `moveBetween`, and its views
carry the same map and costs, so it follows the ground too (the replay
shows the whole truth after the battle, so nothing is told there that the
step's own view does not already show).

**How the way is found: in the browser, from what it is shown.** `wayOver
(map, from, to)` in `motion.js`, a pure function of the view's map and two
tiles: A* over the map's tiles, the four steps the engine takes
(`engine/movement/pathfinding.js`), each tile costing what the engine
charges to enter it (`engine/map/terrain.js`, `MOVEMENT_COSTS`: plains 1,
road 0.5, hill 1.5, woods 2, marsh 3, ford 1.5, bridge 0.5, river not at
all). Units of either side are never gone round, only the ground, so two
units going from the same tile to the same tile take the same way. The
tile it is shown ending on is entered whatever it is. Then the corners of
the steps are cut where the straight cut, sampled eight times a tile,
stays on ground no dearer than the dearest tile of the stretch it replaces
and at most six tiles long: a way along the road keeps to the road, a way
over open ground is drawn straight, and no cut crosses water.

**The costs have one home.** The server sends them with the map in every
seat's view, `map.moveCosts`, keyed by the map's terrain letters, `null`
where no unit can go (`battles.js`, `MOVE_COSTS`, built from the engine's
`MOVEMENT_COSTS` and `IMPASSABLE`). The same for every side, nothing
secret. Nothing is copied into the browser. With no costs in a view (an
old tab), the straight line.

**Not the true path.** The view does not carry the path a unit took, and
nothing was added to carry it: an enemy's true path, or a far unit's when
the Commander only has word of it by rider, is something his side has not
seen (fog of war is held on the server). The way drawn is a way it could
have gone between two places he knew. The other reading: send his own
units' true paths (the engine's moves for units he saw throughout) and use
the found way only for the enemy. Not taken: it is more for the server to
hold and send each turn, its "saw throughout" rule is a new thing to get
right under fog of war, and the found way is nearly always the one taken,
since the engine marches by the same costs. If he wants his own units to
show exactly the way they went, that is the change to make.

**Bounded.** The search keeps to a box round the two ends, padded by 16
tiles or by as far again as the ends are apart (so a river whose crossing
is well up or down it is still found), and gives up after 5,000 tiles; its
working room (typed arrays the size of the map) is made once per map and
reused, and ways are kept per map and (from, to), so a stack or a replay
finds each once. Where no way is found, or the search gives up, or either
end is off the map, the counter goes in a straight line; nothing throws.

**Stacks.** The counter of a unit sharing a tile is drawn a few pixels off
(`map.js`, `shift`); each mover now carries its offset (`data-shift`), and
the counter moves from its offset in the old stack to its offset in the
new one along the way.

**Measured.**

- The way-finding alone, Node on this machine, Greywater (80 by 80 tiles),
  400 random pairs a round: twenty ways in 0.3 to 2 ms once warm; a single
  way 0.01 to 0.06 ms at the median.
- In the page (headless Chromium, 390x844, device scale 2, touch),
  Greywater, twenty fresh ways from 14 to 20 tiles long: at 4x slowed CPU
  1.1 to 11.8 ms once warm (56.6 ms the first time on a cold page, while
  the browser compiles it); at 6x 1.5 to 5.7 ms warm (37.7 ms cold). The
  search runs before the movement starts, so it delays the start, never a
  frame of the movement.
- Frame times during the watched movement on Greywater, three turns of
  "everyone advance" with 10, 17 and 18 units on the map, at 1x, 4x and
  6x: 16.7 ms at the median and 16.7 to 16.8 ms at the 95th percentile, 60
  frames a second, as before. The worst single frame, and the worst gap
  between the click and the first moving frame, were the same with the
  straight line (measured both ways in the same run): 33 to 133 ms at 6x
  either way, the turn's new map being drawn.

Tests: `src/web/tests/ways.test.js` (the costs in the view; by the ford;
by the bridge; keeps to the road; round ground no unit can cross; the
straight line where there is no way; the same way for the same ends;
twenty ways on Greywater in a few milliseconds) and two browser tests in
`src/web/browser/battle.browser.js` (a unit that crossed a river is never
drawn over the water, only over the ford, sampled every frame, and ends
exactly on its tile; with reduced motion nothing moves).

Guesses, and the readings not taken:

- "Follow terrain" read as: the way follows the ground the engine marches
  by (roads cheap, rivers only at crossings, nothing through what cannot
  be entered). The other reading: also slow down in woods and marsh along
  the way (speed by ground, not steady). Not taken: the task asked for a
  steady speed, and a counter crawling through a wood and racing down a
  road in one 2-second movement reads oddly.
- Four steps, as the engine walks, then cut corners, rather than an
  eight-step search: the same costs the engine uses, and the corner-cut
  makes it look like a march, not a staircase.
- The test of a unit crossing a river on Crownhill draws it, the turn
  before, on the far bank (the tab's kept picture of the turn before), as
  "Watch the turn again" plays it, rather than waiting for a real battle
  to bring one over in a turn: the same drawing, and a test that does not
  turn on how a battle falls out.

### How far units were made findable on a phone (Claude's choices, open to change)

The ruling is above ("Rulings, November 30, 2026 (units sent far go
silent)"). Zach's words, November 30, 2026: "Units sent on long missions
are seemingly lost forever. I sent two units around to flank and they are
gone and have not heard from them". What was left after that ruling was
built: on a phone (390 by 844) the far units sat at or past the edge of
the map's window with their labels cut off, and "Your army" did not bring
them into view.

What was found (Crownhill, a Commander on the field, the Axemen and the
Spearmen sent on wide flank marches, turn 10; the map's window is 390 by
354 px):

- "Your army" centred on the **average** of his units, not the middle of
  them: with the Axemen far north and the Spearmen far south-east, the
  average lay 3.5 tiles below the middle, and the Axemen's label ended up
  at the window's top edge, cut.
- It worked out the zoom from the **whole window**, though the buttons at
  its head, the tools down its right side and the hint at its foot cover
  about a third of it, and it left out the labels, which are as wide as
  160 px ("Spearmen, no word for 50 min").
- A label is drawn where its unit is; nothing kept it inside the window,
  or inside the map where the map ends short of the window (zoomed out to
  the whole field, the Spearmen's label ran off the map's right edge).

What was built (all in `src/web/public/app.js` and `app.css`; nothing
animates):

- **"Your army"** finds the part of the window nothing covers (measured
  from the buttons and the hint on the page, so phone and desktop alike),
  zooms out in steps of 5% until every unit of his, the ones with no word
  at their last known places among them, fits there with room for its
  label (estimated from its words, 11 px type), down to the whole field
  at the least; then puts the middle of them in the middle of that part.
  If even the whole field does not fit it clear of the hint, then clear
  of the buttons only, then anywhere in the window. On the replay above
  it zooms from 633 px to 325 px wide (the whole field) and every unit
  and every label is whole in the window.
- **A label partly out of the window is moved in** until it is whole (4
  px from the edge), on every scroll and every drawing of the map; a
  label wholly out of the window is left where it is. The window's edge
  here is also the map's own edge where the map ends inside the window.
- **When a turn comes back and he has not moved the map himself:** at
  the zoom he has, all his units if they fit the window (clear of the
  buttons), else his **main body**; never the empty ground between two
  groups. His units are taken in groups (each within 6 tiles of another
  of the group); the main body is the biggest group, and of two as big,
  the one he rides with. The same is how the map comes back to the army
  from "the whole field" and where it opens when the army and the ground
  to fight for do not fit together.
- **A mark at the window's edge** for each group of his units out of the
  window and away from every unit of his in it: which way they lie and
  their names ("↑ Axemen", "Axemen and Spearmen", "3 units" for more,
  the word the map's labels use). It is quieter than the marks for the
  ground to fight for (thin rule, softer ink, not bold), 44 px tall, and
  moved along the edge off a mark already there. A tap brings that group
  into view at the zoom he has. Units just over the edge next to others
  in the window get no mark: the window already shows where they are.

Guesses, and the readings not taken:

- "Least surprising" after a turn was read as **keep his zoom, and move
  only to show his army**, as the suggestion in the task said. The other
  reading: zoom out after every turn until the whole army fits, as "Your
  army" does. Not taken: he would lose the zoom he chose each turn, and on
  a phone the whole field is too small to read; "Your army" is one tap.
- The main body is the **biggest group**, not where the Commander is. The
  other reading: always centre on the Commander's unit (that is "You").
- Groups are cut at **6 tiles** apart, about the distance at which a
  unit is no longer "with" the others on a phone's window at the usual
  zoom (15 px a tile, 26 tiles across). A guess, not measured further.
- A label is moved in only when **part** of it is in the window. The
  other reading: pull in the labels of units wholly out of the window
  too. Not taken: a name at the edge with no counter under it would read
  as a unit there; the marks do that job.

Checks: `npm test` 1258 pass, 7 skipped; `npm run test:browser --
--trace off` 44 pass. New browser tests: "on a phone, one tap on "Your army"
brings every one of your units into the window, a far unit with no word
among them"; "on a phone, a unit of yours out of the window and away from
the rest has a mark at the window's edge with its name, and a tap on it
brings it into view"; "a label at the edge of the window is wholly inside
it". The test of the map following his army after a turn now asks that
his army is in the window or a mark points to it, not that the window is
on the average of his units. Screenshots before and after at 390 by 844
were looked at.

## Rulings, November 30, 2026 (broken troops run too fast)

Zach, playing a live battle on his phone:

- "Broken troops seem to become the fastest troops in the game and sprint past you."

### What was found, and how flight was slowed (Claude's choices, open to change)

Measured against main at dc344f3 before anything was changed, then the
same seeds after. The harness is new: `src/harness/flight-league.js`, the
fairness measure of November 28 ("How sharing a tile and passing through
were restored": two computer armies of one faction, 400 battles a field
and kind with the west called red and 400 with it called blue, a night or
a draw a half), which also reads every tick's movement. Its before column
reproduces that table to the tenth (Crownhill 47.8%, the fords 48.3%, ...).

**Was flight faster? No, not tile for tile.** A broken unit runs on the
same budget as a march at full pace (`movementRange`, after crowding), pays
the same terrain costs and crowding, crosses fords and bridges the same
way, and is cut at the budget the same way. Measured on a field built for
it, the same unit over the same ground, tiles in each ten minutes:

| | open | road | woods | ford |
|---|---|---|---|---|
| foot marching at full pace | 3 | 6 | 1 | 2, then 3 |
| foot marching carefully | 1 | 3 | 1 | 1 |
| foot broken | 3 | 6 | 1 | 2, then 3 |
| horse marching at full pace | 5 | 10 | 2 | 4, then 5 |
| horse marching carefully | 2 | 5 | 1 | 2 |
| horse broken | 5 | 10 | 2 | 4, then 5 |

So the replay's foot unit that covered 6 tiles was on a road: a road costs
half (`map/terrain.js`), and foot march 6 tiles of it too. Wind slows no
march (fatigue weakens a unit only in a fight), so it slows no flight; left
out, as directed.

**What made it look like a sprint**, in the 8,800 battles:
- *It always runs flat out; a march seldom does.* Foot running spent 2.74
  of its 3 points of ground each ten minutes; foot marching under orders
  spent 1.95 on roads and 2.56 in the open, for marches stop short: at the
  place, beside an enemy, among friends. On a road, foot running covered
  5.1 tiles a tick on average against 3.7 for foot marching; horse 8.2
  against 4.9.
- *It takes the road.* Its way home is the cheapest way, and a road is
  half price: 71% of the ticks foot ran were mostly on a road, against
  58% of its marching ticks.
- *It paid nothing to leave a fight.* A formed unit stepping out of a
  fight loses a point of ground (`DISENGAGE.MOVE_COST`): foot 2 tiles, not
  3. A unit that broke in the fight ran its full 3 the next ten minutes:
  the one way flight was faster than a march over the same ground.
- *It never stops*, where a unit looking for a fight stops beside the
  first enemy. Kept: running men do not stop for the enemy.
- *Running past the enemy cost nothing.* Pursuit fell only on a broken
  unit beside a formed enemy at the end of its ten minutes. In 16% of the
  ticks a unit ran, it went by within a tile of a formed enemy unit and
  ended out of his reach, untouched; in 4.5% it got past one altogether
  (it began farther from its own edge than an enemy no more than two
  tiles to either side of its line, and ended nearer), in 3,340 of the
  8,800 battles. Raven Ridge's gap 6.1% of ticks, Greywater 6.7 to 7.6%.
- *Nobody could ride it down.* An attack ordered on a broken unit by name
  is dropped (`quarryGone`: broken units are not targets), and a unit
  pressing the enemy that comes up beside a running one stops there, as on
  meeting any enemy, while the runner steps on, so it never ended beside
  it. On open ground, horse pressing after broken foot from 1, 2 or 4
  tiles behind followed it to its edge, 2 to 4 tiles short at the end of
  every ten minutes, and cut down no one; foot after foot the same.
- The tick it breaks it moves no farther than any loser: it marched (as
  any unit), and is pushed back a tile with the others who lose; it runs
  from the next tick.
- Before it rallies a unit ran 8 to 10 tiles (median 8 or 9) for 16 to 23
  minutes (median 20), the same on every field.

**What was changed.**
- *A broken unit pays for leaving the fight it broke in* the same point
  of ground a unit marching out of one pays (`battle.js`, the `engaged`
  given to the movement; no parting blow, for it is pursued instead). It
  now covers no more ground in ten minutes than it could have marched over
  the same ground. Tested: "a broken unit covers no more ground in ten
  minutes than it could have marched over the same ground" (foot and
  horse, on open ground, road, woods and over a ford) and "a broken unit
  leaving the fight it broke in pays for leaving it, as a unit marching
  out of one does".
- *Running past the enemy costs.* Every formed enemy unit not in a fight
  of its own that a broken unit comes within a tile of as it runs (on its
  steps, or on the enemy's) cuts at it, once a tick, after those beside it
  at the end and no more than `PURSUIT.MAX_PURSUERS` in all
  (`simultaneous.js` reports `passedBy`; `applyPursuit` in `battle.js`).
  The blow is the pursuit blow, a tenth of its men
  (`PURSUIT.PASSING_FRACTION`, 0.10, a number of its own so it can be
  tuned alone); the `pursuit` event says `passing`, and the report "as
  they ran past". So horse going after broken foot now rides it down: from
  1 to 4 tiles behind it cut down 16 to 20 of 60 men in twelve ticks,
  where it cut down none. Horse that breaks still outruns foot (its pace
  is its own march). Tested: "a broken unit that runs past a formed enemy
  within a tile is cut at as it goes by, once", "an enemy in a fight of
  its own does not cut at a broken unit running past it", "no more than
  PURSUIT.MAX_PURSUERS enemies cut at a broken unit in ten minutes,
  however many it runs past", "horse that breaks still outruns foot going
  after it ...", "horse going after broken foot comes up beside it as it
  runs, and cuts at it".
- *Not through a gap.* Its way home never takes a tile between two
  formed enemy units a tile apart (one beside it on either side) while
  there is another way home; with none, it goes through rather than stand
  (`flightPath`). It still never enters an enemy's tile, and still prefers
  ways clear of the enemy (`FLIGHT.BESIDE_ENEMY`, unchanged). Tested: "a
  broken unit does not run through a gap between two enemy units a tile
  apart when another way is open", "a broken unit with no other way home
  runs through a gap ... rather than stand".
- *Wind*: nothing, as above. Tested: "wind slows neither a march nor
  flight ...".

*Guessed*: Zach's words read as "broken men are no faster than formed
men". The other reading is that men who have thrown down their shields do
run a little faster than a formed march; then flight's budget would be
raised a little and the cost of running past the enemy kept. Also
guessed: "not in a fight of its own" counts a unit fighting as the ten
minutes opened or by their end; the unit that broke it is in that fight,
and has had its blow at the break.

**Before and after** (the same 8,800 battles; men lost running are all
pursuit, the blow as it breaks with the rest):

| Field, kind | west before | west after | red-west / blue-west after | minutes, median (mean) | men lost running a battle | rallied a battle | got past a formed enemy, % of ticks running |
|---|---|---|---|---|---|---|---|
| Crownhill, pitched | 47.8% | 46.1% | 49.0 / 43.3 | 170 (183) -> 170 (184) | 48.5 -> 54.7 | 5.95 -> 5.84 | 3.3 -> 2.6 |
| Crownhill, the fords | 48.3% | 47.6% | 47.5 / 47.8 | 220 (272) -> 220 (279) | 34.8 -> 37.3 | 5.54 -> 5.43 | 3.9 -> 3.1 |
| Ashford, pitched | 45.3% | 44.8% | 46.0 / 43.6 | 150 (172) -> 150 (172) | 47.3 -> 52.4 | 6.14 -> 5.94 | 2.1 -> 1.2 |
| Ashford, the bridge | 49.1% | 48.7% | 48.9 / 48.5 | 130 (146) -> 130 (145) | 34.2 -> 37.0 | 5.62 -> 5.51 | 3.2 -> 2.4 |
| Thornwood, pitched | 50.6% | 49.5% | 53.5 / 45.5 | 150 (176) -> 150 (175) | 53.7 -> 58.7 | 6.18 -> 5.88 | 1.4 -> 1.1 |
| Thornwood, the knoll | 48.3% | 47.9% | 48.3 / 47.6 | 120 (133) -> 120 (129) | 45.2 -> 48.2 | 5.28 -> 5.10 | 2.1 -> 1.5 |
| Raven Ridge, pitched | 48.9% | 48.2% | 49.1 / 47.3 | 210 (221) -> 210 (220) | 49.1 -> 56.3 | 6.55 -> 6.32 | 3.6 -> 2.7 |
| Raven Ridge, the gap | 47.3% | 47.6% | 46.6 / 48.5 | 120 (142) -> 120 (140) | 40.2 -> 43.2 | 5.76 -> 5.60 | 6.1 -> 3.5 |
| Greywater, pitched | 46.4% | 44.7% | 47.9 / 41.5 | 170 (209) -> 170 (211) | 116.7 -> 130.1 | 12.13 -> 12.01 | 7.6 -> 6.0 |
| Greywater, Elderby | 49.3% | 48.9% | 51.5 / 46.3 | 180 (220) -> 180 (220) | 116.6 -> 126.6 | 12.60 -> 12.21 | 6.7 -> 5.3 |
| Greywater, camps | 47.4% | 45.8% | 48.8 / 42.8 | 390 (469) -> 380 (456) | 305 -> 314 | 21.6 -> 21.1 | 4.5 -> 4.0 |

- *Fairness*: Ashford pitched (44.8%) and Greywater pitched (44.7%) read
  under 45%. Measured again with 2,400 battles each, before and after:
  Greywater pitched 44.8% before and 44.8% after, Ashford pitched 45.4%
  and 45.1%. Flight did not tip them; Greywater's pitched battle stood at
  the edge already. Forming-up places not moved; left, and reported.
- *Battle length*: the same within ten minutes on every field. *How they
  end* (of 800): much as before; Ashford's bridge by the ground 291 -> 261
  and by an army broken 492 -> 524; Thorn Knoll by the ground 139 -> 122;
  Greywater's camps an army collapsed 337 -> 383.
- *Men lost running*, every battle together: 81.0 -> 87.2 a battle (+8%).
  Those cut down after the ten minutes a unit broke in (the blow as it
  breaks aside) rose more, from a small start: 2.8 -> 8.4 a battle on
  Crownhill, 2.3 -> 9.4 on Raven Ridge, 3.4 -> 13.2 on Greywater (camps
  140 -> 154). Routs are not twice as bloody, so the pursuit numbers were
  not softened. *Guessed*: the other reading of "losses in flight" counts
  only those after the break, which more than doubled; then
  `PASSING_FRACTION` would go down to about 0.03.
- *Rallying*: 8.48 -> 8.26 a battle; units ran 8 to 10 tiles before
  rallying, as before, for 20 to 25 minutes (16 to 23 before).
- *Running past*: got past a formed enemy in 4.5% -> 3.6% of the ticks
  running; went by one within a tile and ended out of reach 16.3% ->
  13.6% (this counts enemies in a fight of their own, who do not cut at
  it); cut at as it went by 9,773 times in the 8,800 battles.
- *Ground covered running*: foot on a road 5.06 -> 4.35 tiles a tick, in
  the open 2.65 -> 2.36; horse on a road 8.22 -> 7.62. Marching unchanged.
- *Battles that come to nothing* (`no-fight.js`, 570): nothing 0 -> 0,
  night 5 -> 6, two quiet hours 1 -> 3.
- *Characters* (`character-league.js --rounds 4`, against the field):
  steady 46 -> 49%, bold 47 -> 48%, cautious 56 -> 54%.
- *The Commander taken* (`captive-league.js --battles 2000 --policy
  wait`): 1 in 23.3 before; with `COMMANDER.CAUGHT` at 0.06 it rose to 1
  in 19.6, for he is caught running more often. Set to 0.055: 1 in 21.7
  (0.05 gave 1 in 24.1). In the ruled band of 19 to 24.
- `npm run balance`: unchanged, every line (a duel has no flight).
- *The soak*: one battle with no day (Thornwood, Samnium against Sarmatia
  led by a cautious Commander, red a Commander who only advances, seed 55)
  went past 200 player turns: a band of horse archers giving ground before
  foot and shooting, while the rest of its army stood shaken. It ends at
  254. Slow, not stuck; the soak's limit is raised to 300, with the reason
  in its header.

**Fingerprints retaken** (old values in their headers):
`attack-named-unchanged`, `asked-unchanged`, `messengers-unchanged`,
`follow-unchanged`, and `camps.test.js`'s battles without camps. **Tests
whose seeded battles moved**, the smallest change each: `big-map.test.js`,
the levy that flees off a 2 km field starts a tile further east (from
where it stood it now rallies a tile short of the edge); in `src/web`,
`night.test.js`'s man who ran, Thornwood seed 263 -> 1382 (of seeds 1 to
3000 the first in which a unit of his runs off the field in the day and
night ends the battle), and `battle.browser.js`'s labels at a fight on
Greywater, seed 7 -> 8 (the enemy counter it taps was no longer clear of
the others).

**Left undone**: a unit cannot be ordered to chase a broken enemy by name
(the order is dropped as `quarryGone`, a choice of its own); horse
pressing the enemy now rides down a runner in its way, but no one goes
after one on purpose. Greywater's pitched battle at 44.8% for the west.

## Rulings, November 30, 2026 (men who are winning do not break)

Zach, on a dispatch from a live battle (turn 17, 4 h 10 min of battle): "Axemen: threw their throwing axes at enemy slingers, felling 3 men; fought enemy slingers in open ground 75 m south-east of the woods (E6-SW); lost 5 men and killed 17, then BROKE and fled from enemy slingers, losing 5 more in flight":

- "Seems off to have killed 3x the men but broke for some reason"

### What was found, and how winning a fight was made to count (Claude's choices, open to change)

Measured against main at 0e44337 (with the flight change of the same day)
and the merged build, on the same seeds. The harness is new:
`src/harness/heart-league.js`, the fairness battles of November 28 (two
computer armies of one faction, every field and kind, the west called red
in half and blue in half: 800 a field and kind), reading for each unit and
each ten minutes the men it felled and lost (in fights, by missiles and by
thrown weapons), whether it was driven back, whether it broke, and its
state as the ten minutes began: fresh, worn (its wind at 60% or under:
"tiring" or "spent") or rallied at breaking point (rallied, and its heart
still at or under the rout line).

**What was found.** Heart only ever fell in a fight. `damage.js` takes it
for the unit's own losses (`MORALE.CASUALTY_COEF` 5.5 for each hundredth of
its mustered men), for being shoved, for chaos and for exhaustion (up to
`MORALE.EXHAUSTION_COEF` 66 when spent), all divided by its resistance;
nothing gave any back for what it did to the enemy, and heart rose only
when an enemy broke near it (`HEART`, +8). His case, worked through
(`combat/damage.js` on Germania's axemen, tribal warriors, resistance 2.14,
his 5 men lost): casualties 12.9, chaos 0.7 and, worn to a fifth of their
wind four hours in, exhaustion 10.3: 23.8 heart in ten minutes, whatever
they did to the slingers. A unit at 48 or under breaks on it. Fresh, the
same fight costs 13.6, and they hold. So it was weariness, not the fight.
Through the resolver (axemen at 85 men against slingers at 70 also fought by
another unit): killing 15 for 2.8 lost, worn axemen at heart 40 or 30 broke
in 200 of 200 seeds, and rallied at heart 20 in 200 of 200. Now none do:
the worn end the ten minutes at 25, the rallied at 35.8 on average.

How often, before (8,800 battles, main):

| state as the ten minutes began | breaks | of them, having killed twice the men lost (3 at least, not driven back) | three times | ten minutes won two to one | broke in them |
|---|---|---|---|---|---|
| fresh | 58,877 | 1,030 (1.7%) | 318 (0.5%) | 79,241 | 1.3% |
| worn | 29,392 | 3,693 (12.6%) | 2,219 (7.5%) | 25,460 | 14.5% |
| rallied at breaking point | 11,195 | 1,346 (12.0%) | 945 (8.4%) | 2,522 | 53.4% |
| all | 99,464 | 6,069 (6.1%) | 3,482 (3.5%) | 107,223 | 5.7% |

One break in sixteen came in ten minutes the unit had won two to one; a
worn unit that won its ten minutes broke one time in seven, a rallied one
more than half the time.

**Built: both ways, the first for every unit, the second only for men at
breaking point.**
- *A. No rout in ten minutes clearly won* (`combat/resolve.js`, `winning`,
  `holdIfWinning`; `tables.WINNING`). A unit that in these ten minutes has
  felled at least twice the men it lost (`RATIO` 2), at least three of them
  (`MIN_KILLED`), and was not driven back (no shove against it at
  `PUSH.SHOVE_THRESHOLD`) does not break in them, and its heart does not
  fall below the rout line, or below where it began if that was lower. The
  count is over all its fights, volleys and thrown weapons so far in the
  ten minutes (`resolver.volley` is told who loosed it; `battle.js` passes
  the shooter and thrower: the only change there, with the reason on the
  three rout events). A volley that would break a unit that has been
  winning its ten minutes does not.
- *B. Winning gives heart back, to men at breaking point.* A unit that came
  into the ten minutes with its heart at or under the rout line, and is
  winning them, takes `HEART` 1 for each hundredth of the enemy unit's men
  it fells, never above the heart it came to the field with. So "rallied at
  breaking point" units that win their fight climb out: half of them (773
  of 1,550 ten minutes won two to one) end those ten minutes above the rout
  line, where none did.
- *Why both, and why B so narrow* (each measured):
  - B alone, for every unit and every man felled (1 a hundredth, no rule A):
    2.4% of the ten minutes won two to one still ended in a break (49% for
    the rallied), battles ran a fifth longer (Crownhill pitched 170 -> 190
    minutes median), men lost a battle rose a sixth, and the west won 32%
    of Ashford's bridge battles (4,400 battles, before the flight change).
    Rejected.
  - A alone does the ruling: 0.0% (4 in 52,769 ten minutes won, before the
    flight change). But a
    rallied unit that wins stays at breaking point (none climbed out), and
    "a success near them puts heart back in them" should count its own.
  - A with B for every unit winning (not only at breaking point) tipped the
    armies, B being the larger part of it (faction league, 6 seeds, both
    Commanders on the field): Sparta 49% -> 70%, Han 45% -> 33%, Mongolia
    56% -> 37%, pairings worse than 75/25 40 -> 62; the bought veterans 34%
    -> 48% (52% at 1; bought-league, Crownhill and Ashford, 1 seed). B at breaking point only leaves the armies as A alone
    leaves them (below).
  - `RATIO` 3: 3.0% of the ten minutes won two to one still broke, and the
    armies came out the same (48 pairings worse than 75/25 against 51).
    Kept at 2, the line asked for. `HEART` 0.5: 29% of the rallied
    winners climbed out, against 47 to 50% at 1, with the armies the same.
- Both units in one fight cannot both be winning, so one can always break;
  when both are under the line, the tie rules (`breakingLoser`) choose
  among those not winning, as before. Tested: "two units in one fight
  cannot both be winning: when both are at breaking point, one of them
  still breaks". Every battle of the soak and of every league ended.

**Why a unit broke.** The rout event carries `why` (a field, not a new
event): `breakingPoint` when it came into the ten minutes rallied and at
breaking point, else the largest part of the heart it lost in them:
`casualties`, `flank` (its losses while fighting more than one enemy, the
game's flanking), `shot` (by missiles, when it has none of its own),
`driven`, `worn`, `crowded`, `surprise`, `chaos`. `words.js`, `BROKE_WHY`:
"already at breaking point", "after heavy losses", "taken in the flank",
"shot down with no way to hit back", "driven back", "worn out", "packed
too close to fight", "caught by surprise", "in the confusion of the
fight". His own unit: "Axemen: ...; lost 5 men and killed 17, then BROKE,
worn out, and fled from enemy slingers, losing 5 more in flight". An enemy
unit: only what could be seen (losses, flank, shot, driven back,
surprise), as "broke enemy slingers (driven back)"; how worn or shaken
enemy men are is taken off the event before his side is told
(`visibleEvents`, `publicEvents`), so neither the plain account nor the AI
dispatch, which is built on it, has it. The hotseat prints the reason too.
In the 8,800 battles after: taken in the flank 52,064, heavy losses
23,419, already at breaking point 10,599, shot down 5,265, worn out 4,619,
packed too close 72, surprise 62, driven back 1 (the shove's heart is
small beside the losses that come with it).

*Guessed*:
- "Counted over all its fights that tick" is counted as the ten minutes
  go: a unit in two fights is judged, at each, on what it has done so far
  in the ten minutes, not on fights still to come. The other reading waits
  for the whole ten minutes before any unit breaks, which reorders every
  fight.
- "Never above its starting heart" is read as the heart it came to the
  field with. The other reading (where it began the ten minutes) would
  never let a rallied unit climb out by winning.
- "Driven back" is a shove strong enough to move it (`SHOVE_THRESHOLD`),
  not any shove lost.
- "Taken in the flank" for a unit that broke fighting more than one enemy,
  the engine's flanking (`FLANKING`); the units have no facing, so it
  cannot tell a flank from a second front.

**This changed combat: before and after** (main 0e44337, then the merged
build, the same seeds):
- *Breaks in ten minutes won two to one*: 5.7% -> 0.0% (8 in 106,433; the
  league's count is over the whole ten minutes, the rule's as they go: a
  unit that won its last fight after breaking in its first).
- *`npm run balance`*: unchanged, every line, the last table included.
  (Asked to expect a change: in a duel the winner never breaks in the two
  to eight rounds it takes. With heart back for every unit winning it did
  move one line, heavy infantry against cavalry 2% -> 5% at 0.5 and 18% at
  1, the order of who beats whom unchanged.)
- *Fairness* (`flight-league.js`, 800 a field and kind; west's share,
  before -> after): Crownhill pitched 46.1 -> 46.4, the fords 47.6 -> 48.1;
  Ashford pitched 44.8 -> 46.4, the bridge 48.7 -> 50.2; Thornwood pitched
  49.5 -> 48.6, the knoll 47.9 -> 44.3; Raven Ridge pitched 48.2 -> 48.8,
  the gap 47.6 -> 48.4; Greywater pitched 44.7 -> 45.4, Elderby 48.9 ->
  49.0, camps 45.8 -> 45.6. The knoll measured again with 2,400 battles:
  49.5% before, 46.6% after. Inside 45 to 55% everywhere at that count; the
  knoll moved three points toward the east (who holds it first decides most
  of those battles). Ashford's and Greywater's pitched battles, under 45%
  on main, are inside.
- *Battle length*, median (mean) minutes: Crownhill 170 (184) -> 160
  (176), fords 220 (279) -> 220 (262); Ashford 150 (172) -> 140 (165),
  bridge 130 (145) -> 130 (145); Thornwood 150 (175) -> 150 (168), knoll 120
  (129) -> 120 (132); Raven Ridge 210 (220) -> 200 (212), gap 120 (140) ->
  120 (139); Greywater 170 (211) -> 170 (205), Elderby 180 (220) -> 180
  (215), camps 380 (456) -> 390 (455).
- *Breaks and rallies a battle*, all 8,800: 11.30 -> 10.92 breaks, 8.26 ->
  7.95 rallies. *Men lost a battle*: within 1 to 2% on every field (e.g.
  Crownhill 314 -> 309, Greywater camps 892 -> 898).
- *Battles that come to nothing* (`no-fight.js`, 570): nothing 0 -> 0,
  night 6 -> 3, two quiet hours 3 -> 2.
- *The Commander taken* (`captive-league.js --battles 2000 --policy
  wait`): 1 in 21.7 -> 1 in 23.5, in the ruled band; `COMMANDER.CAUGHT`
  left at 0.055.
- *Characters* (`character-league.js --rounds 4`): steady 49 -> 48%, bold
  48 -> 49%, cautious 54 -> 53%.
- *The armies by faction* (`faction-league.js --seeds 6 --maps
  crownhill,ashford`, 4,560 battles): pairings worse than 75/25 40 -> 51;
  the spread of the factions' shares (standard deviation) 8.9 -> 9.6
  points. Moved most: Sparta 49 -> 60%, Bactria 43 -> 47%, Tibet 49 ->
  52%; Han 45 -> 35%, Mongolia 56 -> 47%. Men who hold a line and win
  their fights (hoplites) keep holding it where weariness broke them;
  armies that win by shooting and wearing the enemy down lose some of that.
  This is the rule itself (A alone measured the same); it is a cost, and
  left for Zach.
- *By quality* (`bought-league.js`, 23,360 battles, a bought army against
  each faction's own): the bought veterans 32.8 -> 40.0%, all levy spears
  ("cheap") 17.8 -> 16.0%, all levy slingers 40.3 -> 37.0%, all horse 25.4
  -> 28.5%, the usual armies 50.9 -> 51.0%. Better troops win more fights
  outright, and now hold through them: veterans clearly stronger, cheap
  troops a little weaker.
- *The soak*: every battle ends.
- Nothing was tuned so that a plain order wins (ruled November 28).

**Fingerprints retaken** (old values in their headers):
`asked-unchanged`, `messengers-unchanged`, `attack-named-unchanged`,
`follow-unchanged`, and `camps.test.js`'s battles without camps. **Tests
whose seeded battles moved**, the smallest change each (in `src/web`):
`verdict.test.js`, his horse that broke and rallied, seed 8 -> 24; and
`night.test.js`, the man who ran: going at the enemy in the battle for
Thornwood's knoll, no unit of his ran off the field in seeds 1 to 6,000,
nor against four other factions, nor in the pitched battle on three
fields; it is now a pitched battle on Thornwood in which he holds, seed 1
(the computer comes to him, and his men break near his own edge).

**Left undone**: the army spread above, for Zach to weigh. A unit judged
on its fights as they go, not the whole ten minutes (guessed above).
"Taken in the flank" waits on units having facing.
