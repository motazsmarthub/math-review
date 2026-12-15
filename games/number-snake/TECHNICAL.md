# Technical paper: «ثعبان الأرقام» (Number Snake), the maths snake game

> **ملخّص للأستاذ معتز:** هذه الورقة تشرح للمختصّين كيف بُنيت لعبة «ثعبان الأرقام» من الداخل: ملفاتها ، وطريقة
> عملها ، وما تحفظه على الجهاز. لا تحتوي على أيّ رمز سرّي ولا أسماء طلاب. إذا سألك مبرمج أو جهة رسمية «كيف تعمل
> اللعبة؟» فأعطه هذه الورقة. تُحدَّث مع كلّ تعديل على اللعبة.

Last updated: 15 Dec 2026, by the game session on the gaming PC (Claude). Kept current in the same commit as every
change to the game (rule: `CLAUDE.md` at the repo root, `RULES.md` §15).

Companion files in this folder: `DESIGN.md` (Motaz's own words, every decision and every number, dated), `README.md`
(file list, switches, check pages), `STUDY.md` (what was studied before building).

## 1. What it is

- A browser snake / worm ".io" game for the pupils of the grade 6 and grade 7 review programs (Kuwait). Arabic,
  right to left. One finger steers a snake among 12 computer snakes on a round field; eating grows it; a head that
  hits another snake's body falls.
- The maths: "question oases" open ONE question from the review program (a right answer grows the snake far more
  than eating and gives an ability); three short number events (number rain, number duel, the golden dhub); a second
  chance after falling costs one right answer. Each map has a boss whose skin is the prize for beating it.
- Users: pupils on phones (portrait), tablets and PCs.
- Status: **built on branch `game/number-snake`, not merged, not published.** The main review session (school PC)
  owns merging and publishing to the pupils' site. When published it will sit beside Number Rush under `games/`.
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
| `js/store.js` | Everything saved on the device, and the handshakes with the review program. |
| `js/words.js` | EVERY Arabic word the pupil reads, and the Arabic-digit number writers. New words need Motaz's OK. |
| `js/sound.js` | Sounds made with Web Audio (silent when muted). |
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
  `http://localhost:8793/games/number-snake/` (or double-click `for-gaming-pc/try-number-snake.cmd`).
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

Everything stays in the browser's `localStorage` on the pupil's device. The game sends nothing to any server.

- Shared with the review program (same origin): `playBank` (play time in ms, drained only while a round is moving),
  `playUnlimited` (`'1'` = no drain), `lastGrade`, and the program's lesson counts (`g6r-stats`), which the number
  rain only reads to favour a weak lesson.
- Counters the program may read for badges (plain numbers): `snakeRounds`, `snakeKills`, `snakeBestLength`,
  `snakeRightAnswers`, `snakeKing`, `snakeSkins`, `snakeMaps`.
- The game's own keys all start with `snake.`: the chosen skin and map, `snake.abilities`, `snake.boss` (maps whose
  first boss was beaten), `snake.bossN` (how many bosses beaten per map), `snake.used`, `snake.rainRight`,
  `snake.duelBites`, `snake.revives`, `snake.bounties`, `snake.days`, `snake.mute`, `snake.hints`, `snake.abFilms`,
  `snake.powers` (boss powers won in their exam, e.g. `{"whirl":true}`), `snake.power` (the one taken into play).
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
- Mistakes worth knowing: testing by script inside the live game misleads (the game overwrites steering every
  frame); test rules in a headless module instead. A hidden browser tab reports false low frame rates.

## 8. Known limits and risks

- Not merged and not published; never played by pupils yet.
- Many pupil-facing Arabic words still wait for Motaz's OK (lists in the handover note
  `handover/notes-to-each-other/2026-12-12-number-snake.md`).
- Boss balance was measured by bots on the desert only, and not at all since the map specials were added; the last
  stage may be too hard. The specials' numbers are first guesses.
- Boss powers: the numbers (a quarter of length per venom hit, whirl reach 360) are first guesses; not yet
  balanced against the computer snakes or tried by him.
- Clever computer snakes were measured on the desert only (14 headless rounds of 2 minutes); a first version made
  them reckless (they died 3 times as often), fixed by having them eat first while small. Not tried by him yet.
- The longer "Watch the boss" film (all five maps) has not been run from start to end.
- Speed was measured on one phone only.
- The lesson keys the number rain reads belong to the review program; if they change there, `RULE_LESSON` in
  `js/store.js` must follow.
- `localStorage` can be cleared by the browser; a pupil then loses skins and counters (nothing is backed up).
