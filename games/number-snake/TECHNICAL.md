# Technical paper: «ثعبان الأرقام» (Number Snake), the maths snake game

> **ملخّص للأستاذ معتز:** هذه الورقة تشرح للمختصّين كيف بُنيت لعبة «ثعبان الأرقام» من الداخل: ملفاتها ، وطريقة
> عملها ، وما تحفظه على الجهاز ، وما ترسله (بلاغ الخطأ فقط ، إلى جدولك). لا تحتوي على أيّ رمز سرّي ولا أسماء طلاب.
> إذا سألك مبرمج أو جهة رسمية «كيف تعمل اللعبة؟» فأعطه هذه الورقة. تُحدَّث مع كلّ تعديل على اللعبة.

Last updated: 15 Dec 2026 (night), by the snake chat on the school PC (Claude): big snakes go over rocks, a ⚑ report
in every question, double oasis reward. Kept current in the same commit as every change to the game (rule:
`CLAUDE.md` at the repo root, `RULES.md` §15).

Companion files in this folder: `DESIGN.md` (Motaz's own words, every decision and every number, dated), `README.md`
(file list, switches, check pages), `STUDY.md` (what was studied before building).

Where to start, if you are a programmer picking this up: §9 says how every part of the game works, §10 what it
depends on, §11 how to change each part and check the change, §12 the step-by-step log of the work.

## 1. What it is

- A browser snake / worm ".io" game for the pupils of the grade 6 and grade 7 review programs (Kuwait). Arabic,
  right to left. One finger steers a snake among 12 computer snakes on a round field; eating grows it; a head that
  hits another snake's body falls.
- The maths: "question oases" open ONE question from the review program (a right answer grows the snake far more
  than eating and gives an ability); three short number events (number rain, number duel, the golden dhub); a second
  chance after falling costs one right answer. Each map has a boss whose skin is the prize for beating it.
- Users: pupils on phones (portrait), tablets and PCs.
- Status: built on the gaming PC (branch `game/number-snake`), **merged into `main` and published on the pupils'
  site** by the main review session (school PC), which owns merging and publishing. It sits beside Number Rush
  under `games/`. Since 15 Dec night a snake chat on the school PC also works on it, on its own branch, and asks the
  main session to merge.
- For trying it without a server: `for-gaming-pc/number-snake-onefile.html` (the whole game in one file).

## 2. Architecture

Plain ES modules, canvas 2D, no build step, no framework, no dependencies, no picture or sound files (everything is
drawn and synthesised in code). `index.html` loads `js/main.js` as a module.

| File | What it does |
|---|---|
| `index.html`, `css/snake.css` | The page, the back button to the program, all styles (start screen, shelves, HUD, cards). |
| `js/main.js` | The start screen and the two shelves (snake skins, maps). Sets `document.body.dataset.snake`. |
| `js/game.js` | The play screen: the frame loop, steering input, cards, the question iframe, toasts, sounds on events. |
| `js/rules.js` | **The rules**, as a world that steps with no screen (`makeWorld`, `step(world, dt)`). `CFG` at the top holds every number and every on/off switch. Bosses (moves, stages, map specials) live here. Events leave the world as `world.notes` for the screen to show. |
| `js/bots.js` | The computer snakes' steering, and the boss's steering while it aims. |
| `js/land.js` | What each map DOES: solid rocks and props, river, bushes, tide, falling stars, frozen lake, breakable jars, the dunes as hills. `LAND` holds its numbers and switches. |
| `js/maths.js` | The number-rain rules and the duel cards. |
| `js/film.js` | A boss power shown alive: a small world of its own that plays one power again and again (the reveal after a power's exam, and the ▶ on a won power's card). |
| `js/art.js` | The scene: ground, food, oases, the boss's marks on the ground, venom, the night's darkness, the HUD on canvas. |
| `js/skins.js` | Every snake skin (one data table, shared drawing code) and the generator of new boss looks. |
| `js/maps.js` | The drawing of the five maps, their landmarks and small animals, the falcon. |
| `js/store.js` | Everything saved on the device, the handshakes with the review program, and the sending of a ⚑ report (`REG_URL`, `postReports`, kept drafts). |
| `js/report.js` | The «⚑ إبلاغ» button in every question's bar (`reportButton`), its sheet, the report text, the notice; `afterReport` holds a question open while a report is written; `quietFrame` hides the program page's own button inside the game's frames. |
| `js/words.js` | EVERY Arabic word the pupil reads, and the Arabic-digit number writers. New words need Motaz's OK. |
| `js/sound.js` | Sounds made with Web Audio (silent when muted). |
| `fonts/` | The game's rounded Arabic font, Baloo Bhaijaan 2 (two woff2 files, 73 KB, SIL Open Font License; `fonts/README.md`). Used only while `CFG.POLISH` is on. |
| `check/` | Pages for checking, never for pupils: `bots.html` (stand-in pupils play whole rounds headless, for balance), `maps.html`, `skins.html`, `props.html`, `mock-quiz.html`, `index.html` (the try-it page), `demo.js` (self-playing films), `make-onefile.py` (builds the single-file copy). |

How the parts talk:
- `game.js` owns one `world` object from `rules.js`, calls `step` every frame, then reads `world.notes` (plain
  objects such as `{type:'bossStage', stage}`) to play sounds, show toasts and write counters. The rules never touch
  the DOM, so the same rules run headless in `check/bots.html`.
- The review program is reached only through `store.js` (shared `localStorage` keys) and one iframe + `postMessage`
  (see §5).
- For tests, `window.__snake.peek()` returns the live world; the films in `check/demo.js` drive the real game
  through it. The pupils' build has no films.

## 3. Technology and why

- **Vanilla JavaScript ES modules + canvas 2D:** runs from any static host (GitHub Pages) with no build, no
  account and no server; light enough for school phones. Measured on Motaz's phone (15 Dec, canvas 768×1372): a
  steady 60 fps on all five maps, also during a boss fight.
- **No art or audio files:** everything is drawn in code, so there is nothing to license and the game is one small
  folder (about 450 KB as a single file).
- **Rules separated from the screen:** balance is checked by bots on the real rules without drawing.
- **Every new rule has a switch** in `CFG` or `LAND` (Motaz's standing rule), so any feature can be turned off
  without removing code. `README.md` lists them.
- **Python 3** is used only for local tools (`make-onefile.py`, a local test server). Nothing of it is published.

## 4. Build, test, publish

There is no build for the game itself: the folder is served as it is.

- Run locally: `python -m http.server 8793` in the repo root, then open
  `http://localhost:8793/games/number-snake/` (or double-click `for-gaming-pc/try-number-snake.cmd`). The school PC
  has no Python: there a tiny PowerShell server is used (`tools/serve.ps1` in the main checkout, not tracked: an
  `HttpListener` that serves a folder with no caching), e.g.
  `powershell -File serve.ps1 -Port 8796 -Root <repo>`.
- Single-file copy: `python games/number-snake/check/make-onefile.py` (from the repo root) writes
  `for-gaming-pc/number-snake-onefile.html`. It inlines every module, uses a stand-in question, has no play-time
  limit, and adds a "Try" panel and three film buttons (Watch the demo, Watch the boss, Measure speed). Re-run it
  after any change; never edit the copy. Its build stamp `bDD-HHMM` is shown in the Try panel.
- Checks: `check/bots.html?seeds=10&map=desert` (balance, result in `window.__result`), `check/maps.html`,
  `check/skins.html`, `check/props.html`; address switches for tests are listed in `README.md` and work only on a
  local page.
- Publish: **not done from the gaming PC.** The branch is pushed to GitHub; the main review session merges it and
  rebuilds the site with its own scripts (`make-site.sh`; see `review/TECHNICAL.md`).
- Phone testing: the single-file copy is also put on a private claude.ai page that only Motaz can open. That page
  depends on a Claude subscription; the file itself does not.

## 5. Data

Everything stays in the browser's `localStorage` on the pupil's device. The ONLY thing the game sends is a ⚑ report
that the pupil writes and sends himself (since 15 Dec night):
- Where: the teacher's Google sheet, through the review program's own Apps Script web app (its address is `REG_URL`
  in `js/store.js`, kept the same as `REG_URL` in `review/grade6/index.html`). Sent like the program's reports:
  `fetch` POST, `Content-Type: text/plain`, `mode: 'no-cors'`, the body a JSON array of rows. With `no-cors` the
  answer cannot be read, so "the fetch resolved" is taken as "arrived" (the program does the same).
- What: one row `{t, name: '⚑ بلاغ عن خطأ', cls: '', grade, skill, mode}`. `mode` holds the whole report text: the
  problem the pupil ticked, his comment, then the game, the screen (oasis, chest, second, runaway or exam, with the
  power and the question number), map and length, the lesson key, the question's text and what he typed (read from
  the same-origin question frame), whether he had answered and if right, the device (browser, phone model, screen
  size), the window size and the time. **No pupil name** (unlike the program's own reports, which add the name of
  a registered pupil): the game never reads the pupil's name.
- When it cannot go: kept in `snake.repDrafts` (at most 20) and sent by itself 6 s after the game opens and when
  the device comes back online.
- A local page (`localhost`, a home address, a file) and the single-file copy never send (`store.reportDry()`):
  the notice then says "(test copy: not sent)" and the row is left in `window.__snakeReports` for checks.

- Shared with the review program (same origin): `playBank` (play time in ms, drained only while a round is moving),
  `playUnlimited` (`'1'` = no drain), the teacher sign-in (`g6r-tkey`: only whether it is there is read; a teacher's device plays without limit), `lastGrade`, and the program's lesson counts (`g6r-stats`), which the number
  rain only reads to favour a weak lesson.
- Counters the program may read for badges (plain numbers): `snakeRounds`, `snakeKills`, `snakeBestLength`,
  `snakeRightAnswers`, `snakeKing`, `snakeSkins`, `snakeMaps`.
- The game's own keys all start with `snake.`: the chosen skin and map, `snake.abilities`, `snake.boss` (maps whose
  first boss was beaten), `snake.bossN` (how many bosses beaten per map), `snake.used`, `snake.rainRight`,
  `snake.duelBites`, `snake.revives`, `snake.bounties`, `snake.days`, `snake.mute`, `snake.hints`, `snake.dhubSeen` (golden dhubs seen, for its hint), `snake.abFilms`,
  `snake.powers` (boss powers won in their exam, e.g. `{"whirl":true}`), `snake.power` (the one taken into play),
  `snake.titansRank` (the highest Titans rank reached, 0 to 5), `snake.titansLong` (the longest Titans length)
  and `snake.repDrafts` (⚑ reports that could not be sent yet, as above).
- A question: an iframe at `../../g6/#quiz` or `../../g7/#quiz`; the answer returns as
  `postMessage {type:'nr-quiz', ok, skill}` with a same-origin check. The power exam (`main.js powerExam`) uses the
  same handshake five times, a fresh iframe for each question; nothing new is asked of the program.
- No names, no marks, no accounts. Computer snakes carry invented animal and weather names.
- Test page only: the "Measure speed" film on the private phone page stores frame-rate numbers (build, screen size,
  fps) in that page's own small database so the developer can read them. No personal data. Not part of the pupils'
  game.
- No secrets exist in this game. (The teacher code of the programs lives only in a gitignored private file; it is
  not used here and must never be written in tracked files.)

## 6. Accounts and outside settings

- GitHub repository `motazsmarthub/school-apps`, branch `game/number-snake` (source). The pupils' site is published
  by the main session from another branch; see `review/TECHNICAL.md`.
- A private claude.ai artifact «NOW · Number Snake (phone test)» in Motaz's Claude account, for his own testing.
- The teacher's Google sheet and its Apps Script web app belong to the review program (see `review/TECHNICAL.md`);
  the game only sends ⚑ report rows to it, exactly as the program does. No key is needed or kept.
- No other service, key or account.

## 7. Decisions and history (short; the full dated record with his words is `DESIGN.md`)

- 12 Dec 2026: built from the idea file after a study of the genre (`STUDY.md`). Same handshakes as Number Rush.
- 13 Dec (night): second chance in place, 12 finer skins, each map given something it DOES, bosses, bounties, falcon.
- 13 Dec (day), after he watched the demo: animals move naturally, props are solid, the boss rebuilt (five moves
  shown on the ground first, hurt only while dizzy, leaves after 60 s), generated bosses with new looks after a
  map's first, bigger field (radius 1900), tree food, breakable jars. A self-playing "Watch the demo" film added
  because he can often watch but not play.
- 15 Dec, after he played on his phone: the shelf shows plainly which snake is his; the dunes became real hills;
  the boss got three stages with a roar between; "Watch the boss" and "Measure speed" films.
  - **Bug fixed:** a head could be caught for good between two solid things (each turned it towards the other,
    harder than any steering). Now it is turned to the open side (`LAND.UNWEDGE`). Checked by pushing a big snake
    into every gap under 70 px on all maps.
- 15 Dec (later): each map's boss has a move of its own in its last stage (`CFG.BOSS_SPECIALS`): desert sand
  whirl, oasis spinning spray, beach wave, night falling stars, snow frost breath.
- 15 Dec (after the switch to Opus): the HEAD is the only weak spot and is now shown so (`CFG.HIT_CLEAR`: red
  screen edges, shake, buzz, red-blinking head, big «−N», a shield spark where the body stops venom, a ring round
  his head in the boss fight). Boss powers for the pupil (`CFG.POWERS`, `rules.js usePower/powerTick/powerShot`):
  won in a 5-question exam (4 right) once that map's boss is beaten; a gold button in play, one use a round plus one
  per right oasis answer (at most two). They act on computer snakes only; the boss shrugs them off.
- 15 Dec (later): rare dear skins among the computer snakes (`CFG.SKIN_RARITY`, `SKIN_TIER`, `pickBotSkins`),
  cleverer and bolder computer snakes in dearer skins (`CFG.SMART_SKINS`), the growth swell instead of the words
  «كبر ثعبانك» (`CFG.GROW_FX`, sound `grow`), and a won power shown alive (`js/film.js`). Venom and powers now
  also step in attract worlds (the films). The single-file builder's ORDER includes `film`.
- 15 Dec (later still): one thing at a time (`CFG.ONE_AT_A_TIME`): `game.js toast()` puts messages on a line that
  `hud()` shows one by one; after a quiz `rewardRun()` holds the world for the swell, then one reward card each
  (`.sn-toast[data-kind=reward]`), then the 3-2-1 (moved above the snake).
- 15 Dec (later still): the Titans mode, first step (`CFG.TITANS`): `makeWorld({titans})`, sizes from
  `TITAN_SIZES`; `radiusOf`/`bodyLenOf` read a module-level `titanK` set by `makeWorld` (films and the start
  screen's scene never change it); `place()` keeps the pupil clear of giants' bodies; no boss. Test switch `?titans=1`.
- 15 Dec (later still): smarter Titans snakes and the rank board (DESIGN §27; steps log §12).
- 15 Dec (later still): the climb in Titans (DESIGN §26): `TITAN_CLIMB` (food and right answers scale with length,
  in `eat()` and `rewardGrow()`), `TITAN_MOVES` (in `move()`), `TITAN_SIZE_RULES` (in `collide()`: a body three
  times as wide is a wall, its head swallows, reason `eaten`), ranks and the rumble in `game.js titanTick()` (sounds
  `rank`, `rumble`). A warning card (`warn`) jumps the message line but never cuts the card showing.
  `__snakeDemo.runTitans()` plays the Titans demo part alone (single-file build only).
- 15 Dec (night), school PC (DESIGN §32): a big snake goes over the rocks (`CFG.ROCK_OVER` 400, reason in §9);
  a ⚑ report button in every question (`js/report.js`; the first thing the game ever sends, §5); a right answer at
  an oasis grows twice as much (`CFG.QUIZ_GROW` 2). The speed button `.sn-boost` had moved to the left (main
  session, commit ed8e40a).
- Mistakes worth knowing: testing by script inside the live game misleads (the game overwrites steering every
  frame); test rules in a headless module instead. A hidden browser tab reports false low frame rates.

## 8. Known limits and risks

- Published, but young: few pupils have played it yet.
- Big snakes over rocks: 400 is a first guess (§9 says why). A snake that shrinks below 400 while on a rock
  finishes crossing it; one whose head is over a rock when the rule is turned off would be pushed out at once.
- The ⚑ report reads the program's question page by its markup (`.card .qtext`, `.card .qmath`, `li.st`, the typed
  boxes `button.inb`, `<sup>` for powers, `.msg`, and the lesson from the address `#s-<lesson>`). If the program
  changes that markup the report still goes, only with less of the question in it. With `no-cors` a report is
  called "arrived" when the request has gone; whether the sheet stored it cannot be seen from the game.
- Double oasis reward: measured on the desert only (6 + 8 headless rounds); beginners now grow about twice as fast,
  so the boss (at length 110) comes sooner and more often. In Titans a right answer is now half his length.
- The single-file copy `for-gaming-pc/number-snake-onefile.html` was NOT rebuilt on 15 Dec night (no Python on the
  school PC), so it lacks the three changes above until the gaming PC runs `make-onefile.py` again; its new demo
  step («bigRocks» in `check/demo.js`) has therefore not been watched yet.
- Many pupil-facing Arabic words still wait for Motaz's OK (lists in the handover note
  `handover/notes-to-each-other/2026-12-12-number-snake.md`).
- Boss balance was measured by bots on the desert only, and not at all since the map specials were added; the last
  stage may be too hard. The specials' numbers are first guesses.
- Boss powers: the numbers (a quarter of length per venom hit, whirl reach 360) are first guesses; not yet
  balanced against the computer snakes or tried by him.
- Clever computer snakes were measured on the desert only (14 headless rounds of 2 minutes); a first version made
  them reckless (they died 3 times as often), fixed by having them eat first while small. Not tried by him yet.
- Titans: the climb numbers and the giants' hunting were measured with one stand-in pupil on the desert only; the
  size rules let a worm brush along giants freely, which may feel too safe; Titans is harder than a normal round
  (stand-in rounds end after about 2.2 minutes instead of about 4).
- Titans: sizes and thickness are first guesses; `radiusOf` reads a module-level switch, so a Titans round and a
  normal world must never run at the same time in one page (they do not today).
- The longer "Watch the boss" film (all five maps) has not been run from start to end.
- Speed was measured on one phone only.
- The lesson keys the number rain reads belong to the review program; if they change there, `RULE_LESSON` in
  `js/store.js` must follow.
- `localStorage` can be cleared by the browser; a pupil then loses skins and counters (nothing is backed up).

## 9. How each part works (plain words, real numbers)

All numbers below are the defaults in `CFG` (top of `js/rules.js`) or `LAND` (top of `js/land.js`); change them
there. "Length" is a number (`s.L`); the body drawn is `bodyLenOf(L)` pixels long and `radiusOf(L)` wide.

- **The round.** 300 s on a round field of radius 1900 px. In the last 60 s a storm shrinks the field. The pupil
  starts at length 10 among 12 computer snakes. For the first 18 s the computer snakes move out of his way.
- **Moving.** Every snake (the pupil too) has a wanted angle `s.ta` and turns towards it at `turnRate(L)` =
  `CFG.TURN` ÷ (1 + L / `CFG.TURN_SOFT`) = 7 ÷ (1 + L/700) radians a second since 16 Dec (it was 4.2 ÷ (1 + L/400); the
  boss keeps that), so long snakes turn slower. A small snake turns round in a circle 43 px across (was 73), one of
  400 in 67 px (was 144), so a U-turn lays the body almost against itself. Speed 150 px/s; boost ×1.7, which costs length.
  The pupil's finger sets `ta` (`game.js`); the computer snakes' brains set it (`bots.js think`).
- **Eating and growing.** About 545 food dots lie on the field; a head that passes over one grows by its value.
  `grow()` adds length; the body follows the head as a chain of points (`s.pts`).
- **Falling.** A head that touches another snake's body falls (`collide()`); two heads that meet: the shorter falls.
  Leaving the field falls. A fallen snake leaves half its length as big food (`die()`). The pupil has ONE second
  chance a round: he answers one question and comes back in the same place and length, as a "ghost" for 3 s.
- **Question oases.** Two glowing pools; driving into one opens ONE question from the review program in a frame
  (`game.js quiz()`). Right: the snake grows half its length (at least 60, at most 180, times the map's bonus
  `LAND.GROW`: `rewardGrow()`; since 15 Dec night `CFG.QUIZ_GROW` = 2 doubles the old quarter, 30 and 90; a beach
  chest gives 0.7 of his length, 100 to 280), wins an ability or a power use, and calls the falcon. Rewards are
  shown one at a time (§24 of `DESIGN.md`): the swell, then one card each, then a 3-2-1.
- **Rocks, and a big snake over them** (`rockSlide()`, `rockAt()`, `rockSwell()` in `land.js`; `move()` in
  `rules.js`; `clear()` in `bots.js`; `drawWorld()` in `art.js`). A rock is a solid round (`rockOf()`: radius 17,
  24 or 31 for the three sizes). A head that runs into one is put back at its side and turned along it at 9
  radians a second (`LAND.ROCK_TURN`), so a snake slides round. **From length `CFG.ROCK_OVER` = 400**
  (`bigForRocks(s)`) a snake no longer meets the rocks at all: `rockSlide(…, over)` and `rockAt(…, 'props')` look
  only at the things that stand (camels, the well, trunks, posts, jars, the boat, the igloo, snowmen), which stay
  solid at every size. Why 400: there `radiusOf(400)` = 27, a body 54 px wide (58 with its outline), wider than
  the small and middle rocks as drawn (40 and 56 px) and nearly as wide as the biggest (72); and at 400 a snake
  turns at 4.5 rad/s, half the rock's 9 rad/s push, more than it can steer back, which is
  what threw big snakes into walls and other snakes. `s.overRock` is set every step in `move()`: true from 400,
  and kept while a snake that shrank below 400 still has its head over a rock (so it is never thrown out sideways
  in one jump). The computer snakes' look-ahead (`clear()`) uses the same rule. The boss is left out (its dash
  still crashes into rocks, `BOSS_CRASH`). Drawing: rocks are ground, so every snake is drawn over them anyway;
  for a snake with `s.overRock`, `drawWorld` hands `drawSnakeBody` a height function (`setHill`) that also has
  the rocks (`rockSwell()`: a dome 0 to 1 over each rock, below 0 on the sunlit top-left side), so where its body
  crosses a rock it is up to 18% wider (`LAND.HILL_SWELL`) and lit and shaded like over a small dune.
- **⚑ The report in a question** (`js/report.js`, words `W.rep`). `quiz()` (`game.js`) and `powerExam()`
  (`main.js`) put `reportButton(box, where)` at the end of the question's bar (`.sn-rep`). Pressed, it reads the
  question frame (same origin: the lesson from its address `#s-<lesson>`, the question from `.card .qtext/.qmath`
  with powers as `^`, what he typed from `li.st` with each box as `[…]`, the message showing) and opens a sheet
  over the question card (`.sn-rep-ov`): five problem choices from the program's own list, a comment, "what is
  sent" (folded), send and close. While the sheet is open, the question's own next step waits (`afterReport()`
  replaces the `setTimeout` after an answer), so he can report the answer he was just marked on. Send builds the
  same text as the program's report and calls `store.postReports()`; the notice `.sn-rep-note` says sending,
  then «✓ وصل بلاغك إلى المعلّم. شكرًا لك!» (4 s), or that it was kept. `quietFrame()` adds
  `.qrep{display:none}` to the program page inside the game's frames, so the pupil sees one button only.
  `flushReports()` (`main.js`, once) sends kept reports 6 s after the game opens and on `online`.
- **Abilities** (won by right answers, buttons at the bottom): magnet (pulls food, 8 s), turbo (6 s), double food
  (10 s), shield (5 s, nothing kills him), freeze (snakes within 650 px slow down for 4 s). `useAbility()`.
- **The falcon** (`callFalcon()`, `falconTick()` in `rules.js`). A right answer calls it for 45 s (another right
  answer adds time). Since 15 Dec (`CFG.FALCON_PERCH`, his note "it feels like it's attacking me") it flies in and
  LANDS on his head (state `perch`: it sits a little behind his mouth, wings folded, a pulsing gold ring under it).
  Every 3 s (`FALCON_EVERY`) it picks the best food within 430 px of him (`falconFood()`: not food within 70 px of
  him, not at the field's edge; big food from fallen snakes counts three times), flies to it (`dive`), hovers
  0.35 s while the food comes up into its talons (`grab`, a gold sparkle: note `falconGrab`), flies back high
  over his mouth (`carry`), and lets go (`f.drop`): the food falls into his mouth in 0.4 s (`FALCON_FALL_S`), then
  he grows by its value (note `falconGive`, the «+N» float). Then it lands again (`land` → `perch`).
  It HUNTS (`CFG.FALCON_HUNT`): while perched, if a computer snake (not a boss) shorter than him and at most 160
  long has its head within 300 px of his, it goes for its head (`hunt`): a strike every 0.3 s takes 10% of its
  length (at least 3; note `falconPeck`, a white puff and «-N»), and when the snake would drop to 6 or less it
  falls as HIS kill (`die(w, o, me, 'falcon')`). The hunt ends after the kill, after 6 s, or if the snake gets
  700 px away; then it lands on him and does not hunt for 30 s (`FALCON_HUNT_GAP`). It never harms him and
  cannot be hurt. If he falls it lets go of what it carries and circles where he fell, and lands on him again
  when he is back. Switches: `FALCON` (all), `FALCON_PERCH` (false = the old circling way), `FALCON_HUNT`.
  It GUARDS him and grows STRONGER (`CFG.FALCON_GUARD`, 16 Dec): a computer snake that is coming for him (its brain
  chose him as prey or as the bounty: `s.chasing === 0`, set in `bots.js think`) with its head inside the guard
  reach is struck at once, whatever its size (`falconThreat()`, `falconStrike(…, true)`; also from `land` and `dive`,
  never with food in its feet). The first strike deters it (`o.fearUntil`, note `falconDeter`, a gold burst): it runs
  from him (`bots.js fearGoal`) and does not chase him for the deter time. The guard ends 1.2 s after that strike and
  it is ready again 0.8 s later (no hunting rest used). Strength `falconPower(w)`: `w.falconLevel` = right answers this
  round (`callFalcon`); level 1 = the old numbers; each level adds 3% to a strike (to 25%), 40 px to the guard reach
  (320 → 520), 2 s to the deterring (6 → 16 s), 60 to the hunted length (160 → 460) and takes 4 s off the hunting rest
  (30 → 10 s). Drawn: one gold bead per level round its ring (`maps.js drawFalcon`, at most 8).
- **Three number events**, one every 42 to 54 s, the first at 35 s, in a shuffled order (`events()`):
  - Number rain (22 s): numbers fall; eating ones that fit the rule (e.g. multiples of 4) grows him, wrong ones
    shrink him. Rules come from `maths.js` and lean to his weak lessons.
  - Number duel (22 s): every snake carries a number; when two heads meet, the bigger number bites the smaller.
  - **The golden dhub** («الضبّ الذهبي», 25 s): a golden lizard runs across the field. It is the ONLY lizard that can
    be caught. It runs at 185 px/s when he is within 420 px (a snake goes 150, boosting 255), so he must boost or
    wait: every 3.2 s it rests for 1 s and nearly stops (25 px/s). Touching it with the head catches it: one
    question; right = +60 length and progress to the maths skins. (`runaway()` in `rules.js`.) The pupil's first 3
    golden dhubs show how to catch it under the banner's title (`DHUB_HINT`, `game.js` on the `event` note).
- **Small animals** (lizards by their burrows, crabs, moths, penguins: `maps.js`, `WAYS`, `animal()`). They see a
  snake coming (185 px for a lizard), run (a lizard at 300 px/s, faster than any snake) and hide. Switch: `LAND.SHY`.
  Crabs, moths and penguins cannot be caught. **The dhub lizards can** (`LAND.CATCH_LIZARDS`, his wish of 15 Dec):
  a lizard runs flat out for only 1.6 s, then is tired for 3 s and runs at 110 px/s (a snake 150, boosting 255).
  One near its burrow (95 px away) dives in, unless the snake comes from the burrow's side: then it runs into the
  open. A pupil's head within `radiusOf(L) + 10` of a lizard out of its burrow eats it: +8 × the map's growth
  (`drawLife()` in `maps.js` does this check, since the lizards live only in the drawing code; it pushes the note
  `lizard`, which `game.js` turns into a sound and a "+8"). The burrow stays empty 30 s. The pupil's freeze ability
  (`useAbility()` → `w.lizFreeze`) stops lizards within 650 px for 4 s. Computer snakes do not catch lizards.
  Known oddity: the lizards are moved by the drawing, so they only move while they are on screen.
- **The boss** of each map comes once a round when he is long enough, attacks only him with moves shown first in red
  on the ground, can be hurt only while dizzy, and leaves after its time. Beating it wins its skin, and its power
  after an exam of 5 questions. (Long comment at `CFG` "THE BOSS OF THE MAP".)
- **The help menu** (`CFG.HELP`, `js/help.js`, words `W.help` in `words.js`): 9 sections, 52 questions, each
  opening to its answer, and a search box (Arabic letters written in more than one way are made the same first).
  Opened by «مساعدة» on the start screen (`main.js showStart`) and on the pause card (`game.js pause()`). The
  answers state the real numbers: when a number changes in `rules.js` or `land.js`, change its answer too.
- **The polish** (`CFG.POLISH`, 15 Dec, his note "looks like a kid made it as a school project… polish it"). When on,
  `main.js` puts the class `sn-polish` on `<body>` before anything is drawn, and:
  1. Font: `css/snake.css` block "THE POLISH" loads `fonts/*.woff2` (`@font-face`) and sets it on the body; the
     canvas text takes the body's font (`font` in `main.js` and `game.js`), and `document.fonts.load()` asks for it
     early. Off = system fonts (what phones showed before: the font was named but never loaded).
  2. Screens (CSS only, every rule starts `.sn-polish`): a purple evening sky with drifting light motes over the
     start screen (`.sn-start::after`, a 22 s loop), a gold gradient title with a dark outline, glossy buttons (the
     play button has a light sweeping across every 3.2 s), framed shelf cards with count pills, glass HUD panels
     (rank board with gold/silver/bronze place badges, the length pill, round buttons), warm cards with a gold
     halo, purple shelf heads.
  3. Icons: `game.js` `DRAWN` (built by `badge()`): round SVG badges for the five boss powers, the falcon, the
     light and the warning, instead of emoji (emoji look different, and cheap, on every phone). `POWER_ICON` and
     the reward cards use them; class `.sn-picon` sizes them like the emoji were.
  4. Food (`art.js foodSprite()`): each food colour is drawn ONCE as a glowing glass bead into a 64 px picture,
     then only copied (`drawImage`), so hundreds of foods cost no more than before. Big food pulses gently.
  5. Light (`art.js drawGrade()`): over the whole screen, after the night's darkness and before the weather, soft
     sunlight from the top left (not on dark maps) and darker edges (warm brown; blue on snow and at night). Two
     gradients made once per screen size and map.
  Measured: 126 fps on the gaming PC at phone size (worst frame 21 ms), no errors.
- **The message line** (`game.js toast()`/`hud()`): messages wait in a queue and show one at a time; a fall jumps
  the queue; a warning goes next but never cuts the card showing. Since 16 Dec (his note: the pop-ups covered the
  field) every notice of the round lives in one container `.sn-notes` (`game.js` markup; CSS block "THE NOTICES" at the
  end of `css/snake.css`): the event strip `.sn-banner` and the message line `.sn-toast` stacked in a narrow column at
  the top edge (154 px down, at most 380 px wide), small (14–16 px), a reward or warning as one line with a 28 px
  picture. On a short landscape screen (`max-height: 520px`) the strip sits right under the clock (88 px) as one run-on
  line and the message line moves to the left, under the rank board (`position: fixed`, 142 px wide). Measured: the
  notices end at y 255 of 812 (phone upright), 148 of 360 with the message at the left (phone on its side), 255 of
  768 (laptop) and 1024 (tablet): never over the middle, where his snake is.
- **The Giants mode** «العمالقة» (since 16 Dec; `CFG.GIANTS`, `makeWorld({giants:true})`, the green button on the start
  screen, test switch `?giants=1`). The normal game in every way (boss, events, falcon, the usual rules of falling, the
  same computer snakes), except: lengths go up to `GIANTS_MAXLEN` 6000 instead of 999 (`grow()`); a right answer's half
  of his length has no top (`rewardGrow()`: at 2000 it gives +1000); past `GIANTS_FROM` 999 a snake grows thick and its
  body longer more slowly (`radiusOf`/`bodyLenOf` with the module-level `titanK`, `thickFrom` set by `makeWorld`: radius
  36 at 900 as in the normal game, 103 at 3000, 189 at 6000). The camera zooms out by radius (`aimCamera`), as for any
  size. Records: `snake.giantsLong` (`store.noteGiants`, shown on its button once past 999); towards the normal skins the
  length counts only up to `MAXLEN` (`saveStats`), kills and right answers count as usual.
- **«الكبير يأكل الصغير» (Big eats small)**, until 16 Dec called «العمالقة» (Titans): the same mode, renamed only (his
  words: the name fits what it does). Inside the code and the saved keys it is still `titans` (`w.titans`, `CFG.TITAN_*`,
  `snake.titansRank`), so old records stay. (`makeWorld({titans:true})`, orange button on the start screen.) No boss. Computer snakes start at
  sizes from 6 to 2600 (`TITAN_SIZES`); above 150 a snake grows thick (`TITAN_THICK`). The pupil starts as a worm:
  - Climb (`TITAN_CLIMB`): small food is worth √(length ÷ 40) times more to him; a right answer gives a quarter of
    his length with no top. Length is capped at 4000.
  - Moves (`TITAN_MOVES`): under 150 a snake turns 1.35× sharper and goes 1.12× faster; above 150 it slows to 0.68×
    at full size.
  - Size rules (`TITAN_SIZE_RULES`, sizes 3× apart in width): a giant's body is a wall the small snake slides along;
    only a giant's head swallows a small snake (reason `eaten`).
  - Brains (`TITAN_BOTS`, `bots.js titanGoal`): giants hunt small snakes' heads; only "hunter" giants go for the
    pupil, never in the first 30 s, never while he is under 40, from no further than 420 px. Small snakes run along
    a giant's body towards its tail when its head comes.
  - Ranks (`TITAN_RANKS` 0/40/150/400/1000/2500 → «دودة … ملك العمالقة»): a card and the swell each time he goes up
    (`game.js titanTick`). A giant near (much wider, within 700 px) shakes the screen and rumbles, at most every 5 s.
  - Records (`TITAN_OWN_BEST`): a Titans round saves its best rank and length on their own keys, and does NOT count
    its length or swallowed snakes towards the normal skins. The end card shows the ladder of ranks.
- **Skins and maps** open by counters (`store.js`, list `SKINS`): longest length, rounds, right answers, days played…

## 10. What it depends on (and what breaks without it)

- **A web browser** with ES modules, canvas 2D, Web Audio and `localStorage` (every phone browser since about 2019).
  Without Web Audio there is no sound; nothing else breaks.
- **The review programs** `g6/` and `g7/` in the same site: the question frame loads `../../g6/#quiz` (or g7) and
  waits for `postMessage {type:'nr-quiz'}`. If the programs move or change that message, no question can open
  (the oases, the second chance and the power exams stop working). The single-file copy carries its own stand-in
  question and does not need them.
- **The program's Apps Script web app** (`REG_URL`) for ⚑ reports. If its address changes in the program, change it
  in `js/store.js` too; if it is gone, a report is kept on the device and tried again later (nothing else breaks).
- **The program's question page markup** for what a report quotes (§8). Without it a report still goes.
- **The program's lesson counts** (`g6r-stats` in `localStorage`): read only to lean the number rain to weak lessons.
  If missing, the rain picks rules evenly.
- **Shared keys** `playBank`, `playUnlimited`, `lastGrade` written by the program. Without `playBank` the game says
  the play time is used up (unless `playUnlimited` is `'1'`).
- **The font files** `fonts/*.woff2` (kept in the folder, nothing fetched while playing). If they are missing the
  game falls back to the phone's own font and works the same. `make-onefile.py` stops with a message if the CSS
  names a font file it cannot find.
- **Python 3** only for `make-onefile.py` and the local server. Not needed to run the game.
- **GitHub** (`motazsmarthub/school-apps`) holds the source; the pupils' site is built from it by the main session.
- **No libraries, no fonts, no pictures, no sounds files, no outside servers.** The private claude.ai phone page
  needs a Claude subscription; the game itself does not.

## 11. How to change it (and check the change)

General: edit the file, reload the page with the cache emptied (the browser keeps old modules: hard reload), then
run `python games/number-snake/check/make-onefile.py` to refresh the single file. Never edit the single file.

- **The polished look:** colours and shapes in `css/snake.css`, block "THE POLISH" at the end (every rule starts
  `.sn-polish`, so deleting the block or `CFG.POLISH: false` gives the old look). Icons: `game.js` `DRAWN` (each is
  `badge(id, light colour, dark colour, inner SVG on a 48×48 grid)`). Food beads: `art.js foodSprite()`. Screen
  light: `art.js drawGrade()` (the alpha numbers in its two gradients). Check: the start screen, a round, the pause
  card and the powers shelf at 412×860; the fps line in the single file.

- **A number or switch** (speeds, sizes, times, any feature on/off): `CFG` in `js/rules.js` or `LAND` in
  `js/land.js`. Check: play a round; for balance open `check/bots.html?seeds=10&map=desert` and read
  `window.__result` (rounds played by stand-in pupils; compare before and after).
- **Words the pupil reads:** only in `js/words.js` (needs Motaz's OK). Check: the start screen and a round.
- **How snakes move or fall:** `move()` and `collide()` in `js/rules.js`. Check: `check/bots.html` (deaths and
  their reasons), then play.
- **Computer snakes' behaviour:** `think()` and the `…Goal()` functions in `js/bots.js`. Check: `check/bots.html`.
- **Questions and rewards:** `quiz()`, `afterQuiz()` and `rewardRun()` in `js/game.js`; growth in `rewardGrow()`
  (how much: `CFG.QUIZ_GROW`; the help answers «ماذا أربح من الإجابة الصحيحة؟» and «كيف أكبر بسرعة؟» state it).
  Check: `?mockquiz=1` on a local page answers with a stand-in question.
- **Big snakes over rocks:** `CFG.ROCK_OVER` (0 = off); `bigForRocks()`, the `s.overRock` line in `move()`;
  `rockSlide`/`rockAt`/`rocksNear` take `'rocks'` or `'props'`; the bump: `rockSwell()` and the `rocky` function in
  `art.js drawWorld()`. The help answer «هل الصخور والأشجار تؤذيني؟» states the length. Check: on a local page,
  in the console `__snake.peek()`, grow the pupil past 400 (`tools.grow(world, me, 400)`) and drive at a rock;
  headless: `rules.js` + `land.js solidsOf()` (a snake aimed at a rock's middle keeps its line from 400, slides
  below it).
- **The ⚑ report:** `js/report.js` (button, sheet, text, notice), words `W.rep` (needs Motaz's OK), sending
  `postReports()` / `keepReport()` / `reportsFlush()` in `js/store.js`, looks `.sn-rep…` in `css/snake.css`.
  Check on a local page (never sends): open a question with `?mockquiz=1`, press «⚑ إبلاغ», send, then read
  `window.__snakeReports` in the console. To see the program's real question inside the frame on the source tree,
  set the frame's `src` to `/review/grade6/index.html#quiz` from the console.
- **Events:** `events()`, `startEvent()`, `rain()`, `runaway()` in `js/rules.js`; rules for the rain in
  `js/maths.js`. Check: `?event=rain|duel|runaway` on a local page starts that event early.
- **The falcon:** `callFalcon()`/`falconTick()`/`falconFood()` (`rules.js`; states come, perch, dive, grab, carry,
  land, hunt, circle, leave), its drawing `drawFalcon()` (`maps.js`: the gold ring, folded wings when perched, the
  food in its talons, open talons and a lunge in the hunt, the falling food), its sparks and sounds (`game.js`,
  notes `falconGrab`, `falconLand`, `falconHunt`, `falconPeck`, `falconGive`). Numbers: the CFG block after
  `FALCON_REACH`. Check: `?try=falcon` (it comes at the start), demo step "falconShow".
- **Bosses:** `bossTick()` and the boss comment block in `rules.js`, steering in `bots.js`, looks in `skins.js`.
  Check: `?try=boss`, and "Watch the boss" in the single file.
- **Titans:** `TITAN_*` in `CFG`; `titanGoal()` (`bots.js`); `titanTick()`, `titanBoard()` (`game.js`);
  `noteTitans()` (`store.js`). Check: `?titans=1`, and `__snakeDemo.runTitans()` in the single file's console.
- **Help texts:** `W.help` in `js/words.js` (needs Motaz's OK); the menu itself in `js/help.js`; looks `.sn-help…`
  in `css/snake.css`. Check: «مساعدة» on the start screen, type a word in the search box.
- **Catching lizards:** `CATCH_LIZARDS`, `LIZ_…` in `LAND` (`js/land.js`); `animal()` and `drawLife()` in
  `js/maps.js`. Check: a desert round; or in the console `__snake.peek().world.land._life` lists them.
- **Maps and animals:** drawing in `js/maps.js`, what the land does in `js/land.js`. Check: `check/maps.html`.
- **Skins:** `js/skins.js` (data table) and `SKINS` in `js/store.js` (how each opens). Check: `check/skins.html`.
- **The look of cards and buttons:** `css/snake.css`. Check at phone size (412 × 842).
- After any change: update this paper (§9 if a part works differently, §12 always) and `DESIGN.md` in the same
  commit, add a step to the demo film (`check/demo.js`) for a new feature, rebuild the single file, commit, push.

## 12. Steps log (every piece of work, in order; newest last)

Older steps: §7 above and `git log` on branch `game/number-snake`; the full words and reasons are in `DESIGN.md`.
Each line: date, which chat/PC, what was done and why, what went wrong and how it was fixed.

- 15 Dec, game chat (gaming PC): Titans "the climb" (DESIGN §26). Faster growth with length, worm/giant moves,
  size rules (body = wall, head swallows), rank cards, giant rumble, demo part. Went wrong: the first climb numbers
  let a pupil reach full size in 16 s (food × length ÷ 40 also multiplied the big food of fallen giants); fixed by
  √ and small food only. The stand-in pupil fell twice as fast in Titans as in a normal round, mostly on giants'
  bodies; fixed by the size rules. A warning card cut a rank card short; fixed (a warning never cuts). Commit
  744db85.
- 15 Dec, game chat (gaming PC): smarter Titans snakes (`TITAN_BOTS`) and the rank score board (`TITAN_OWN_BEST`).
  Measured on 16 headless rounds: giants now swallow about twice as many computer snakes; the stand-in pupil's
  rounds became shorter (2.75 → 2.2 minutes) and its top ranks lower, so giants only hunt the pupil when they are
  hunters, after 30 s, when he is 40 or longer and within 420 px. Went wrong: "run to the giant's tail" led small
  snakes off the edge; fixed by turning aside when the tail lies near the edge. The end board read "worm" when he
  grew and fell in one moment; fixed by working the rank out from his longest length. Decided: Titans lengths no
  longer open normal skins (a giant would open the dragon in one round).
- 15 Dec, game chat (gaming PC): the golden dhub's catching hint (`DHUB_HINT`, words `runawayHint`, key
  `snake.dhubSeen`), on the banner's existing rule line, so nothing new covers the field. Checked at phone size.
- 15 Dec, game chat (gaming PC): the dhub lizards can be eaten (`LAND.CATCH_LIZARDS`) and the help menu
  (`CFG.HELP`, new file `js/help.js`, added to `make-onefile.py`'s ORDER after `film`). Demo step "helpShow". Went
  wrong: in testing, a teleported snake fell (the test moved it onto another snake, not a bug); the site's floating
  «back to the program» link covered the search box, fixed by moving the box down when that link is on the page.
- 15 Dec (night), game chat: the falcon reworked (DESIGN §30): it perches on his head, fetches food with a clear
  grab and drop, and hunts small snakes near him until they fall (his kill), then rests 30 s. New CFG switches
  `FALCON_PERCH`, `FALCON_HUNT` and their numbers; `falconFood()` split out of `falconTick()`; `callFalcon` added
  to the `__snake.peek()` tools; demo step "falconShow" (STEPS 63); help texts of «الصقر» rewritten, one new
  question. Went wrong: on arrival it dived for food before landing (fixed: in perch mode `come` means land
  first); the carried food was hidden under its body (fixed: drawn over the body with talons); a test canvas on
  the check page was stretched by the page's own canvas styles (test-only; used an image instead).
- 15 Dec (night), game chat: THE POLISH (DESIGN §31, `CFG.POLISH`): the Baloo Bhaijaan 2 font kept in `fonts/`
  (downloaded from Google Fonts, OFL) and packed into the single file by `make-onefile.py` (new: base64 font
  data); polished CSS for every screen; drawn icon badges instead of emoji; glowing food beads; screen light and
  vignette over the maps. Went wrong: the rank board touched the length pill at phone size (narrowed to 138 px);
  the browser pane's phone size kept resetting on reloads during testing (test-only).
- 15 Dec, game chat: this paper got §9 to §12 (his rule of the same day: a programmer must be able to carry on from
  the folder alone).
- 15 Dec (night), snake chat on the school PC (DESIGN §32), three of his requests:
  1. Big snakes go over rocks (`CFG.ROCK_OVER` 400, `bigForRocks`, `s.overRock`; `rocksNear/rockSlide/rockAt` got a
     `'rocks' | 'props'` filter; `rockSwell` + `art.js` for the bump; `bots.js clear()` the same rule). Checked
     headless: aimed straight at a rock's middle, lengths 100 and 399 slide round it (46 to 65 px aside), 400, 450
     and 700 keep their line on desert, oasis, beach and snow; at night the 450 snake was turned only by a camel
     (props stay solid). A Titans world ran 40 s with two giants over 400, no error.
  2. «⚑ إبلاغ» in every question (new `js/report.js`, added to `make-onefile.py`'s ORDER after `help`; sending in
     `store.js`; words `W.rep` are the program's own). Checked at 375×812, 812×375 and 1366×768 through a scaled
     test page: the bar fits (exam bar: close, title, «السؤال ١ من ٥», ⚑), the sheet fits, the question and the
     exam wait while it is open and go on after it, the row is built as the program's, the program page's own
     ⚑ is hidden inside the frame, powers read «٤^٣». Went wrong: in landscape the send button was below the fold
     (fixed: the buttons stick to the sheet's bottom, a wider sheet on short screens); the notice wrapped into a
     narrow column (fixed: `width: fit-content`). The real send to the sheet was not tried (local pages never send).
  3. Double oasis reward (`CFG.QUIZ_GROW` 2; help answers changed). `check/bots.html?seeds=8&map=desert` after:
     beginner alive at 90 s 6/8 at length 119, longest 401, place 3.1; good 7/8 at 186, longest 572, place 1.3,
     1 of 8 finished; eater (no oases) at 90 s 117. Side by side on 6 rounds: beginner at 90 s 61 → 106.
  Also: `CFG` added to `__snake.peek().tools`; demo step «bigRocks» (run total 58 → 59), not watched. Not done:
  the single-file copy was not rebuilt (no Python on the school PC); zero console errors on the game page.
- 15 Dec (night, later), snake chat: his note «make sure there are no buttons on top of each other or unnecessary
  repeated buttons». Every screen was checked by a script at 375×812, 812×375 and 1366×768 (each visible button that
  is really on top, against every other: overlaps, same words twice, half off the screen). Found and fixed: (1) with
  all five abilities and a power the row was 376 px wide, wider than a phone, and ran under the speed button since
  it moved to the left: `.sn-abilities` now lies right of the speed button (`left: 104px; right: 8px`) and wraps
  into a second row above (`wrap-reverse`); the empty part lets touches through (`pointer-events: none`). (2) The
  speed button showed the same lightning as the «سرعة» ability: it now has its own two chevrons (`ICON.boost`).
  (3) The skins and maps shelves had the «اختر / مُختار» button twice (under the big picture and in the bar at the
  bottom): the one under the picture is gone; the bottom bar (his 15 Dec design, always under the thumb) stays.
- 16 Dec, snake chat (school PC), his two notes (DESIGN §34): (1) a teacher's device plays without limit in every case:
  `store.isTeacher()` looks whether the program's teacher sign-in key is there (`g6r-tkey`, also `g7r-tkey`; only that
  it exists, never its value) and `isUnlimited()` is now `playUnlimited === '1'` OR a teacher. Before, the game looked
  only at the program's «♾️» switch, so the Titans button (and play) needed play time. Checked: teacher with 0 play
  time sees ♾️ and the Titans; a pupil with 0 does not. (2) A phone on its side: `@media (max-height: 520px) and
  (orientation: landscape)` at the end of `css/snake.css` moves the event banner to the top (under the length and
  the clock, 400 px wide at most, smaller letters: at 812×375 it is 65 px tall instead of 96 and no longer over the
  middle) and makes the message line and reward cards smaller and lower (about 80 px tall, below the snake). The
  duel's «your number» box (`.sn-mine`) now sits above the speed button in every orientation (it lay on top of
  it since the button moved to the left).
- 16 Dec (later), snake chat (DESIGN §35), three notes of his: (1) all notices of a round in one narrow column at the
  top edge (`.sn-notes`, CSS "THE NOTICES"), small, the middle never covered; on a sideways phone a one-line strip under
  the clock and the message line at the left. Measured at 375×812, 812×375, 740×360, 768×1024 and 1366×768 (numbers in §9).
  Went wrong: first the landscape column ended at y 178 of 375, touching his snake (fixed: one-line strip, message to
  the left); a test tab in the background did not step the game (pages hidden from view do not animate: test-only).
  (2) The falcon guards him against snakes coming for him and grows stronger with each right answer (`FALCON_GUARD`,
  `falconPower`, `falconThreat`, `falconStrike`, bots' `s.chasing`, `s.fearUntil`, `fearGoal`), gold beads for its
  level. Checked headless: with a bounty on him and the falcon at level 3, a snake of 500 coming at him was struck at
  400 px, deterred for 10 s and ran 1000 px away. (3) Tighter turning (`CFG.TURN` 7, `TURN_SOFT` 700; the boss
  keeps 4.2 and 400): turning circles 43 / 49 / 67 / 98 px across at lengths 10 / 100 / 400 / 900 (were 73 / 89 /
  144 / 228). Balance (stand-in pupils, desert, 6 rounds each, the falcon called on each right answer), old → turning
  only → falcon only → both: good pupil finished 1 → 2 → 3 → 4 of 6, longest 702 → 583 → 861 → 862, kills 2.3 → 2.2
  → 5.7 → 5; beginner at 90 s 73 → 155 → 115 → 117, finished 0 → 0 → 0 → 2. The game is easier now, mostly through
  the stronger falcon; the falcon's numbers are first guesses for him to tune. Help: one answer changed, one added.
- 16 Dec (later), snake chat (DESIGN §36): the old Titans mode renamed «الكبير يأكل الصغير» (words only), and a NEW Giants
  mode «العمالقة»: the normal game with lengths to 6000, no top on a right answer's half, thick past 999 (`CFG.GIANTS`,
  `GIANTS_MAXLEN`, `GIANTS_FROM`, `thickFrom` in `rules.js`, `makeWorld({giants})`, `mountGame({giants})`, `play(false, true)`,
  `store.giantsBest/noteGiants`, `.sn-giants-btn`). Help: a section for each mode (52 questions). Checked headless: a Giants
  world has the boss, normal computer snakes and the normal sizes up to 999; the normal game and Big eats small are
  unchanged (cap 999, radius 36 at 900; Big eats small radius 53 at 900, no boss). On screen: a 3000-long snake in a
  Giants round, no console error; the start screen at 375×812, 812×375 and 1366×768 with no overlapping buttons.
  Fixed on the way: on a sideways phone the start screen squeezed its buttons (play, powers, modes 21–33 px tall)
  instead of scrolling (`.sn-start-in > * { flex-shrink: 0 }`).
