# Number Snake («ثعبان الأرقام»)

A snake / worm .io game with maths inside, for the grade 6 and grade 7 review programs. Made 12 Dec 2026 by the
game chat on the gaming PC, on branch `game/number-snake`. The whole design, with his words, is in `DESIGN.md`;
what was studied first is in `STUDY.md`.

## What the pupil does

- Steers a snake with one finger among 9 computer snakes. Eating grows it. A head that hits another snake's body
  falls and turns into food. The edge of the field kills.
- **Question oases:** entering one opens ONE question from the review program. A right answer grows the snake far
  more than eating does and gives one ability.
- **Second life:** once a round, after falling, one right answer brings the snake back at half its length.
- **Three short number events,** about one a minute: number rain (eat only the fruits that fit the rule), number
  duel (the bigger number bites the smaller), the golden dhub (catch it and it asks a question).
- **Abilities** (only from right answers, kept between rounds, at most 3 of each): magnet, speed, shield, freeze,
  double food. The first time one is owned, a short silent film shows what it does.
- **Skins (12) and maps (5):** all on the shelf from day one, the locked ones dark with what opens them.
- A round is 5 minutes; in the last minute a sandstorm closes the field.

## Files

| File | What it holds |
|---|---|
| `index.html` | the page, the back button to the program |
| `js/words.js` | EVERY Arabic word the pupil reads, and the number writers |
| `js/rules.js` | the rules as a world that steps with no screen (`CFG` at the top holds every number and switch) |
| `js/bots.js` | the computer snakes' heads |
| `js/maths.js` | the number-rain rules and the duel cards |
| `js/land.js` | what each map DOES: river and bushes, the tide, falling stars, the frozen lake (`LAND` holds its numbers and switches) |
| `js/art.js` | the scene: food, question oases, fruits, the boss's marks, the night's darkness |
| `js/skins.js` | the look of every snake skin (one table, shared drawing code) |
| `js/maps.js` | the drawing of the five maps, their landmarks and small animals, and the falcon |
| `js/game.js` | the play screen: loop, steering, cards, the question frame, the ability films |
| `js/main.js` | the start screen and the two shelves |
| `js/store.js` | what is saved on the device, the handshakes with the program, and the sending of a ⚑ report |
| `js/report.js` | the «⚑ إبلاغ» button in every question's bar, its small sheet and its notice |
| `js/sound.js` | sounds made in code (silent when muted) |
| `preview.html`, `card-art.png` | the silent glimpse and the picture for the program's game cards |
| `check/` | pages for checking, not for pupils (see below) |

No build step, no outside files. It runs from any web server that serves the folder.

## How it talks to the review program (the same ways as Number Rush)

- **A question:** an iframe at `../../g6/#quiz` or `../../g7/#quiz` (grade from `localStorage.lastGrade`); the answer
  comes back as `postMessage {type:'nr-quiz', ok, skill}` (same-origin check).
- **Play time:** `localStorage.playBank` in ms, drained only while a round is moving (not during a question, a
  card or a film), shown as a cup. `localStorage.playUnlimited === '1'` = no drain.
- **Weak lessons:** the number rain reads the program's own counts (`localStorage['g6r-stats']`, `n_<lesson>` and
  `w_<lesson>`) and gives the rule of a weak lesson more often. Rule → lesson: multiples → `u3-lcm`, factors →
  `u3-gcf`, primes → `u3-prime`, divisibility → `u3-div`, fractions against a half → `u3-order`, integers →
  `g7-int-ord`. If a lesson key changes in the program, change `RULE_LESSON` in `js/store.js`.
- **Back button:** `.backapp`; hidden when `document.body.dataset.snake` is `playing`, `quiz` or `shelf`.
- **Counters for badges** (plain numbers): `snakeRounds`, `snakeKills`, `snakeBestLength`, `snakeRightAnswers`,
  `snakeKing`, `snakeSkins`, `snakeMaps`. The game's own keys start with `snake.`.
- **⚑ A report** (since 15 Dec night, `js/report.js`): the only thing the game sends. A row named «⚑ بلاغ عن خطأ»
  to the teacher's sheet through the program's own Apps Script address (`REG_URL`, the same as in
  `review/grade6/index.html`), POST, `text/plain`, `no-cors`, the report in `mode`, no name. The question page's
  own `.qrep` button is hidden inside the game's frames (the game's button takes its place). A local page and the
  single-file copy never send (`store.reportDry()`; what would have gone is in `window.__snakeReports`).

## Switches (one place each)

In `js/rules.js`, `CFG`:
- `WEAK_RULES` (true): the number rain leans to the pupil's weak lessons.
- `ABILITY_FILMS` (true): the once-only film of what an ability does.
- `GRACE_S` (18): seconds at the start of a round in which the computer snakes move out of the pupil's way; 0 = off.

- `REVIVE_IN_PLACE` (true): the second chance puts the pupil back where he fell, at the same length, pulsing for
  `GHOST_S` seconds. false = the old way (half the length, elsewhere).
- `BOSS` (true): the boss of the map. Numbers beside it: when it comes (`BOSS_AT` length, `BOSS_FROM` seconds),
  how long (`BOSS_S`, 60), its pattern (`BOSS_AIM_S`, `BOSS_LOCK_S`, `BOSS_DASH`, `BOSS_TIRED_S`, `BOSS_HEARTS`,
  `BOSS_NEAR` and `BOSS_CATCH` for its catch-up sprint),
  and `BOSS_RETURN` (false) to bring it back once after the pupil falls to it.
  Since 13 Dec (second version): `BOSS_MOVES` (each of the five moves on or off: dash, triple, spit, burst,
  burrow), `BOSS_FIRST` (which moves each map's first boss has), `BOSS_ONLY_DIZZY` (true: it is hurt only while
  dizzy), `BOSS_CRASH` (true: a dash into a rock or a prop leaves it dizzy for `BOSS_STUN_S`), `BOSS_LEAVES`
  (true: when its time is up it goes away), `BOSS_MORE` (true: after a map's first boss is beaten the next ones
  are MADE, each with a new look, more hearts and more moves; false = always the first boss).
  Since 15 Dec: `BOSS_STAGES` (true: a fight has three stages, by time `BOSS_STAGE_AT` or by hearts lost; each
  quicker `BOSS_STAGE_PACE`, with shorter rests `BOSS_STAGE_GAP`, faster `BOSS_STAGE_SPEED`, the last one
  chaining two moves `BOSS_STAGE_CHAIN`; a roar of `BOSS_ROAR_S` between them. false = one stage, as before).
- `R` (1900), `BOTS` (12), `FOOD` (545): the size of the field and what is on it. 1500 / 9 / 340 = the field as
  it was before 13 Dec.
- `BOUNTY` (true): a price on the head of a snake far ahead of the rest.
- `FALCON` (true): a right answer calls the pupil's falcon, which fetches food for him.
- Since 16 Dec: `GIANTS` (true): the Giants mode «العمالقة» (the normal game, lengths to `GIANTS_MAXLEN` 6000, thick past
  `GIANTS_FROM` 999; test `?giants=1`). The old Titans mode (`TITANS`, test `?titans=1`) is now called «الكبير يأكل الصغير».
  `TURN` (7), `TURN_SOFT` (700): how tightly snakes turn. `FALCON_GUARD` (true): the falcon guards him and grows stronger.
- Since 15 Dec night: `ROCK_OVER` (400): from this length a snake goes OVER the rocks (no sliding round them),
  drawn on top with a small bump; the computer snakes too; 0 = rocks are solid at every size. `QUIZ_GROW` (2): a
  right answer at an oasis (and in a beach chest) grows the snake this many times the first numbers (2 = half his
  length, 60 to 180, times the map's bonus); 1 = the old quarter, 30 to 90.

In `js/land.js`, `LAND`: `RIVER`, `BUSHES`, `TIDE`, `CHESTS`, `NIGHT_LIGHT`, `STARS`, `LAKE`, `BONUS` (later maps
give more length for a right answer), `ROCKS` (rocks are solid: a head slides round one and the body bends round
after it; a rock never kills; false = rocks are only painted), `SOLID_PROPS` (camels, well, trunks, posts, boat,
igloo and the rest are solid like the rocks), `SHY` (the small animals run from a snake), `TREE_FOOD` (a bumped
tree drops food), `BREAKS` (jars, sand towers and snowmen break when a head boosts into them, and stand again
later), each true, with the numbers of each under them.
Since 15 Dec: `HILLS` (the dunes are hills: slower up `HILL_UP`, faster down `HILL_DOWN`, the body thicker
`HILL_SWELL` and lit or shaded on them; false = the dunes are only painted), `UNWEDGE` (a head caught between
two solid things is turned out to the open side for `UNWEDGE_S`; false = as before, it could stay caught).

For a single visit, in the address: `?weak=0`, `?nohints=1` (no first hints and no films), `?open=1` (every skin
and map open, for looking), `?try=boss` (the boss comes at once), `?bossn=3` (boss number 3 of the map comes:
a made one). `check/skins.html?made=4` shows the made bosses 1 to 4 of every map.

## Checking it

The game needs a web server (a browser does not load its script files straight from the disk). On a PC with
Python: double-click `for-gaming-pc/try-number-snake.cmd` (it serves the project folder on port 8793 and opens the
try-it page), or run `python -m http.server 8793` in the project folder and open
`http://localhost:8793/games/number-snake/check/index.html`. Once published with the site it runs online.

Open `check/index.html` (the try-it page): one link per thing, with the state already set up. If a built `site`
folder is there, it also offers the game with the program's REAL questions.

**The single-file copy** (`for-gaming-pc/number-snake-onefile.html`) needs no server at all: double-click it, or
open it inside an app's file viewer. It is made by `python games/number-snake/check/make-onefile.py` from the
game's own files (run it again after any change; never edit the copy). It is for TRYING only: its question is the
stand-in, play time has no limit, and a folded "Try" pill on the first screen picks what the next round starts
with (event, map, ability film, grade, the new things, the speed meter). It lives outside `games/`, so it is not
published with the site. Its Try panel shows a build stamp (`bDD-HHMM`, day and time it was made), so a tester on
a phone can say which copy he has.

**Testing from a phone, away from the PC (13 Dec):** the single-file copy is also put on a PRIVATE page only he
can open (a claude.ai artifact named «NOW · Number Snake (phone test)»). It is for his own testing, not the
pupils' site, and it stops working if the Claude subscription ends; the file itself keeps working.

**The address switches below work only on a local page** (this computer, a file from the disk, a home network
address). On the pupils' site they are ignored, so nobody opens a locked map or the stand-in question by typing
an address (`store.testParams`).

Address switches for tests: `?mockquiz=1` (a stand-in question page instead of the program), `?seed=N`,
`?nohints=1`, `?event=rain|duel|runaway` (that event 3 s into the round), `?map=desert|oasis|beach|night|snow`,
`?grade=6|7`, `?abfilm=magnet|turbo|shield|freeze|double`, `?weak=0`, `?open=1`,
`?try=boss|bounty|falcon` (the round starts with that thing three seconds away), `?fps=1` (a small line, bottom
left, with how fast the game draws on THIS device: frames a second now, the slowest frame of the last second,
the lowest second of the round, the map and the canvas size).

- `check/bots.html?seeds=10`: stand-in pupils play whole rounds on the real rules, no screen, no sound.
  Targets: an idle snake falls within about 10 s; a beginner is alive at 90 s past length 60 in about half the
  rounds; a good pupil ends in the top three; answering ends clearly longer than only eating.
  It also counts what the boss did (came, beaten, outlived, fell to it) and the bounties won. `&map=snow` plays
  another map; `&boss=0&bounty=0` turns those two off, to compare.
- `check/maps.html`: walk round each of the five maps with the real rules running (drag to look, or follow a
  snake). Buttons bring the tide, a falling star, the night's light and the falcon at once. It shows how long
  the drawing of a frame takes; `?dpr=3` draws as a phone's sharp screen does.
- `check/skins.html`: every skin side by side (`?only=a,b`, `?dark=1`, `?big=1`, `?still=1`).
- `check/demo.js`: the self-playing demo. It is put only into the single-file copy (button "Watch the demo"):
  the game plays itself through every new thing in 41 numbered, captioned steps over all five maps (about seven
  minutes), so it can be WATCHED when there is no hand free to play. Two more buttons beside it: "Watch the
  boss" (one fight, its three stages and all five moves, two minutes) and "Measure speed" (every map in turn,
  plain play and a boss fight, frame times measured; results in a box with a Copy button). It drives the real game from outside through
  `window.__snake.peek()`; the pupils' game has none of it. A new feature gets a step here.
- `check/props.html`: every stamped thing of every map, enlarged, on that map's ground, with red ticks at its
  foot. Look here after any change to a map's art: each thing must STAND on its foot line, its shadow joined to
  it (`?map=desert`, `?k=3`).
- `check/mock-quiz.html`: the stand-in question (one right button, one wrong).
- `check/card-art.html`: draws `card-art.png` with the game's own snakes (save it from there to change it).
- `check/make-onefile.py`: makes the single-file copy (above).

Where the browser gives no storage (private mode, the single-file copy inside an app), the game keeps everything
in memory for that visit, so skins, maps and counters still work until the page closes.

Tests are silent: set `localStorage['snake.mute'] = 'true'` first (the try-it page has a button).

## Known limits

- Speeds, turning and the dhub's run-and-rest are guesses tuned by stand-in bots, not yet by children. The same
  holds for the boss, the bounty and every map's numbers (13 Dec).
- The later maps are much harder for the stand-in pupils than the desert (a good one finishes 3 rounds in 10 on
  the desert, about 1 in 10 on the snow island and the beach). Whether that is right needs children.
- The maps' speed was not measured on a real phone (on the gaming PC the drawing commands take about half a
  millisecond a frame at phone size).
- The falcon's look, the horned viper's colours and the krait's bands are from general knowledge, not studied.
- The boss's five moves, the made bosses' colours and builds, tree food and the breakable things are my own
  designs (13 Dec), not copied from a game and not yet judged by him. Against the first boss the stand-in
  pupils mostly fall (see DESIGN.md section 19); whether that is right needs children.
- The bigger field (13 Dec) was not timed on a real phone.
- The events are fast recognising and comparing; the real solving is in the program's questions.
- No online play: the present hosting has no server. The rules take every snake's steering through one door
  (`s.ta`, `s.boost`), so a real player could replace a computer snake later.
