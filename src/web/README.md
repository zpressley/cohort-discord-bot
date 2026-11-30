# The web app

Cohort in the browser: the Command Tent. Plain Node, no framework, no build
step.

```
npm run web                    http://localhost:3000
PORT=8080 npm run web
COHORT_DATA_DIR=/some/dir      where battles are saved (default data/web)
DATABASE_URL=postgres://...    saved in Postgres instead (docs/HOSTING.md)
GROQ_API_KEY=...               orders read and turns narrated by the AI
                               (without it: the fixed grammar, plain reports;
                               model and costs in docs/ai/MODELS.md)
PUBLIC_URL, DISCORD_...        sign in with Discord, "your move" messages
                               and battle threads (docs/HOSTING.md,
                               "Connecting Discord"); off when not set
npm run test:browser           a full battle in Chromium (needs Playwright)
```

```
battles.js     the battles: muster, seats by link, each side's view (fog of
               war held here), read-back, orders, dispatches, saving and
               rebuilding from the order log, the replay
server.js      the HTTP server: the JSON API (listed at the top of the file),
               the app's files, and /healthz for the host
storage.js     where battles and Commanders are kept: files, or Postgres
               when DATABASE_URL is set; writes queued, in order, retried
import-files.js  copies battles saved as files into Postgres (safe twice)
public/        the browser app: index.html, app.js (screens), map.js (the
               map and its gestures), motion.js (the map's movement
               between turns), app.css (layout)
themes/        one folder per theme; parchment is the only one so far. A
               theme is its theme.css variables and its assets (ASSETS.md)
browser/       the Playwright test
tests/         the API tests (part of npm test)
```

A seat's link is the only key to it: whoever holds the link plays that
side. Battles are JSON files; delete one and that battle is gone.

A friend who opens their link to a two-player battle first sees "Who
leads?": their Commanders whose armies are free, a new Commander, or none.
Their orders wait on that choice; once the first turn has run it is closed.

## The main menu, and going back

The front address (`/`; `/battles` is the same page) is the main menu
(ruled 2026-11-28), the one place everything hangs from. In order: your
battles going on, the one you opened last first, each with one line of
where it stands ("Your orders are wanted", "Your orders are with the
army", "Night has fallen. You can fight again the next day", or the call
to a next day) and one tap back into it; "A new battle" (the muster);
"Your Commanders and officers"; the battles that are over (the last three,
the rest behind "All N battles that are over"); signing in with Discord
when it is offered. A browser with nothing yet is sent to make its
Commander, and comes back to the menu. Every other screen has "Menu" in
its top bar.

The browser's Back never lands on a form that has done its work:

| From | Back goes to |
|---|---|
| a battle (the tent) | the main menu, that battle at the top |
| a battle opened by its link (Discord, a bookmark) | the main menu |
| the muster, Your officers | the main menu |
| making a Commander (from the muster or a friend's battle) | the main menu |
| your army, opened from the muster | the muster |
| a Commander's page | Your officers |
| the next day's battle | the main menu |

The app keeps the browser's history shallow (`go` in `app.js`): the menu
at its foot, a page opened by its link has the menu put under it, a form
that has done its work is replaced by where it leads, and the muster and
Your officers sit straight on the menu.

A sideways swipe (two fingers on a trackpad, a thumb on a phone) does not
take the page Back: `overscroll-behavior-x: none` on the page,
`overscroll-behavior: contain` on the map, and on the map a sideways swipe
moves it sideways (up and down still zoom). Orders written and not sent are
kept for that battle in this browser, and cleared once sent.

## Making a Commander

"A new Commander" (`/commander/new?then=...`) is one screen: what kind of
commander you are (ten), what you fight for (glory or survival), your
faction for life, and your name (a plain one offered). Every answer is
already chosen; "Take command" makes him and goes on to the muster (on a first visit, the main menu), or,
from a friend's link, straight into that battle with him leading. A browser with no Commander free to lead is sent there
from the muster. His own page (`/commander/<his link>`, "Your record" on
Your officers) shows his answers, his title, his battles and how he fell.
`docs/DECISIONS.md`, "How making a Commander was built".

## Buying the army

A Commander buys his standard army himself, within his faction's budget,
on the army screen (`/army/<his link>`; from the muster, "Buy your own
army", or from Your officers). It works as the Discord builder did: a unit
at a time (the men, on foot or on horse, weapon, armour, shield), the
supply points left always in view, the elite unit free and not for sale.
Every choice is priced and judged by the server through the engine's
builder (`armies.js`, `POST /api/factions/:id/appraise`); a refused one is
struck through, and tapping it gives the builder's reason. The army is
kept with the Commander on the server (`POST /api/commander/:token/army`),
checked again there, and changed only while his army is home. Changes
not yet kept wait in the browser as they are made (a reload or a link loses
none), the muster says so, and "Undo your changes" drops them. With none
bought, or with "Take the usual army", he musters with his faction's
default army.

The muster offers the kinds of battle the field chosen is fought as
(ruled 2026-11-25; `src/data/maps`, `kinds`, and `kindsOf`), as a choice
with a line on how each is won, the first offered first (on every field
the pitched battle: one line in each map file to swap). Every battle is
to the end, won when the other side yields the field, loses its army, or
loses its Commander:
- **A pitched battle**: no ground to fight for. If night falls first, the
  army still standing with half the men it began the day with
  (`tables.PITCHED.STAND_SHARE`), when the other's is not, holds the field
  and wins; both or neither is a tie, and the next day may be called.
- **A battle for ground**: the field's own ground to fight for (`ground`),
  held alone for an hour; night ends it with no winner. On Crownhill it is
  the three fords, two of them to hold (`hold`); Thornwood's Thorn Knoll is
  the king of the hill, and its muster line says so.
The kind is saved in the battle's spec (`kind`), so a saved battle
replays; the tent names it in a word in the top bar, the list of your
battles and the verdict name it. Against the computer you choose its faction or let
the lot choose (your own among them); against a friend you do not: his
Commander brings his own army.

In a battle for ground the tent marks the ground on the map and says who
holds it (with several pieces, one line: who holds which, how many must be
held, and the time left to the side on the clock), the first dispatch tells
it, and the verdict says so when holding it alone for an hour decided the
battle. In a pitched battle that line says how it is won.

## The top bar (ruled 2026-11-30)

On a phone the tent's bar is one row, 48 px: Menu, then the turn and the
time of battle ("Turn 3 of 12 · 1 h 20 min") with the kind of battle in a
word under it ("Pitched battle"; "night in 40 min" after it once night is
an hour off), then where the battle stands ("Your orders"). A tap on the
middle opens the rest over the map: the battle's name, your side and the
full time, the kind of battle and how it is won (the first dispatch's
words), and who holds the ground; any tap closes it. A desktop keeps the
fuller bar, with the same tap. Under the bar, only what must not be
missed, while it is so: a side on the clock to win by the ground ("The
enemy has held the Old Mill Bridge long: unless you take it from him
within 1 h, the field is his."), or an army holding out by its camp. The first turn's examples fit the kind: "everyone take the fords" on
Crownhill's fords, the ground's name on a field with one, none in a
pitched battle.

The fields are 1 km (Crownhill, Ashford Vale, Thornwood, Raven Ridge) or
2 km (Greywater: "Greywater (2 km)" in the list). On a 2 km field each army
comes in two lines (`src/engine/army/secondLine.js`): its own, and its
faction's usual army again, raised for the day. The muster says so under
the field; in the tent those units are "Second legionaries" and the like,
all of them answer to "second line", the first turn's examples offer
"second line hold", and they go home after the battle (not on the roster,
not in the company).

The map in the tent opens with your army and the ground to fight for both
in view when they fit at 12 px a tile or more (on a desktop, the 1 km
fields); else at about 15 px a tile on a phone (a 2 km field is then three
screens wide), centred on your army, with a mark at the map's edge ("↑ the
North Ford") pointing to each piece of the ground out of the window: a tap
brings it into view. It moves by finger (drag to pan, pinch to zoom) or by mouse
(drag to pan, the wheel to zoom about the pointer), and by its buttons:
+ and − zoom, ⤢ shows the whole field in the window and, pressed again,
goes back to your army at the zoom you had; ⇕ (phone) makes the map
taller. "Your army" and "You" (top left) bring your army, or the unit you
ride with, into the window; after a turn the map comes back to your army by
itself unless you moved it since the turn began. Labels are placed so they
do not lie on each other, and are never under 11 px on the screen at any
zoom (the map is drawn again for its zoom once a pinch or a button has
done); where there is no room for each its own, as at a fight on a phone,
units share one ("7 of yours, 6 enemy"), and a tap there names them in the
hint under the map. The enemy's read "enemy spears", and his counters
carry a cut corner as well as his colour.

When a turn's new view comes in, the map moves (ruled 2026-11-28;
`public/motion.js`), all at once, over two seconds, while the dispatch is
already there to read and the orders can be written: each unit you could
see before and still see moves from where your map showed it to where it
shows it now along a way over the ground (ruled 2026-11-30): by the road
when the road is the cheapest way, over a river only at a ford or a
bridge, round ground no unit can cross, at a steady speed along it. The
browser finds the way itself (`wayOver`, A* over the view's tiles at the
costs the engine marches by, which the view sends as `map.moveCosts`); it
is a way the unit could have gone, not the way it went, which the view
does not hold. Where none is found, the straight line; a unit new to your map fades in; one
lost from sight fades out while its "last seen" mark fades in; your units
that broke, were destroyed or left the field say so there for a moment; a
short ring pulses where your men, or an enemy unit you saw in both, lost
men; the labels, the orders' arrows and the camps come back at the end. A
tap finishes it at once (and does nothing else); panning and zooming do
not stop it. With reduced motion asked for in the browser, the map changes
at once, as before.

When his own orders bring the new turn (or his Wait, when held), or it
comes in while he waited on the other player with no orders open, he
watches it with the map alone on the screen (ruled 2026-11-30): the bar,
the tabs and the map's buttons step aside, the map fills a phone's screen,
the movement plays over 2.8 s, and then everything comes back as it was,
on the Dispatches tab. A tap brings it back at once. "Watch the turn again"
at the head of the Dispatches tab plays the last movement again the same
way, from the view the browser had before this one (kept for the tab's
life in `sessionStorage`; with none, no button). With reduced motion,
nothing is hidden and there is no button. The verdict's replay slider moves the same way between
its steps. It is drawing only, and only between two views your side was
given: nothing more is asked of the server.

The verdict's table: for each side, men standing of those it went in with
("364 of 400"), men fallen, and how many units broke; under it, each of
your units that broke and what became of it ("Horse: broke twice, and
rallied"; "left the field with 40 men"; "were destroyed"), and the enemy's
units your men saw break, by the names you know them by, and no more. On a desktop the tent fills the
window and the map scrolls inside its own box.

A battle fought on the next day is one battle in Your battles, on the
record and in the officers' records ("fought over two days").

```
armies.js      buying an army: each choice priced and judged, the
               builder's reasons in plain words, the names units are given
```

## The roster

Everything a Commander owns is his roster (`roster.js`): the units he
bought (or his faction's usual army), the units that came to him some other
way (only capture so far), and his elite. At the muster, "Who marches"
(folded under the army line, showing the supply spent and left) lists them
all; a tap leaves a unit at home or brings it. It starts as last time (the
first time, everything bought), so a player who changes nothing still musters
in one tap. What marches may not cost more than his budget; the elite always
marches, free. A unit at home keeps its officer and all it has, and takes
no part.

A unit given in a deal between two players' Commanders goes to the
captor's roster, with its kit, veterancy, training and officer; it costs its
kit's price to march. The army screen shows it under "Taken from the enemy",
with "Let them go". On Your officers, "Move him to other men" moves an
officer to another unit, or in place of the officer there
(`POST /api/commander/:token/officer`). On the army screen, a unit with an
officer has "Name them" (`POST /api/commander/:token/name`); the server
judges the name and says why one will not do. Names are not yet moderated:
they reach other players' screens, always through `esc()`.

```
roster.js      the roster: who marches and what it costs, units taken from
               the enemy (AVENUES: where other ways of gaining a unit go),
               the rules for a unit's name
```

## Discord

Only when configured (docs/HOSTING.md, "Connecting Discord"); with no
settings there is no button and nothing is sent.

"Sign in with Discord" is offered on making a Commander (where a new
browser lands) and on Your officers; it is never required. Signed in, the
Commanders and battles this browser holds go into his account, and his
account's come to this browser, so they follow him to another phone. What
he makes while signed in goes in as well. "Sign out" takes them off this
browser (a phone may be shared); they stay with the account.

In a battle between two players, the bot sends a player who has signed in
a direct message when his orders are wanted, when a friend joins his
battle, when the other side calls the next day, and when it is over; and a
reminder after a day unanswered (once a day, three in all). Each such
battle has its own thread in the battles channel, made when the friend
joins; the tent links to it at the end of the Army tab. Nothing from a
dispatch, and nothing of the other side's doings, goes to Discord.

```
signin.js      sign-in routes (/auth/discord, its callback, /auth/signout,
               /api/me, /api/me/keep), and the hooks where battles change
session.js     the signed session cookie, and the sign-in's state
accounts.js    accounts (kind "account"): his Discord name, his links
../discord/    Discord's HTTP API (client.js), what is sent and when
               (notices.js), which parts are on (config.js)
```
