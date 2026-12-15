# Technical paper: «سباق الأرقام» (Number Rush), the maths runner game

> **ملخّص للأستاذ معتز:** هذه الورقة تشرح للمختصّين كيف بُنيت لعبة «سباق الأرقام» من الداخل: ملفاتها، وطريقة عملها، والأرقام التي توازن صعوبتها، وأين تُحفظ بياناتها، وكيف تتحدث مع برنامج الطلاب.
> لا تحتوي على أيّ رمز سرّي ولا أسماء طلاب. إذا سألك مبرمج أو جهة رسمية «كيف تعمل اللعبة؟» فأعطه هذه الورقة.
> تُحدَّث مع كلّ تعديل على اللعبة.

Last updated: 15 Dec 2026, by the game session (Claude). Kept current in the same commit as every change to the game
(rule: `CLAUDE.md` at the repo root).

## 1. What it is
- A browser runner game for the pupils of the review programs (grades 6 and 7, Kuwait). It is written in Arabic, right
  to left, with an English mode.
  - The squad runs up a road and picks one of two gates; each gate is a small sum (+, −, ×, ÷) that changes the squad's size.
  - The squad shoots monsters on the way, and every long run ends with a boss fight.
  - The maths is in reading the gates quickly and choosing the better one. Question rows put the answer of a quick sum
    on the gates.
- Live: https://motazsmarthub.github.io/math-review/games/number-rush/ (part of the pupils' site; the programs open it).
- Users: pupils on phones (portrait), tablets and PCs; the teacher on the class TV.
- How it ties to learning (see §5): play time is earned by studying in the program. Barrels, shields and snowballs are
  earned by answering the program's questions.
- Origin: ported from the «تحديات اللعبة» mode of another game (see `README.md`), then reworked heavily for this site.

## 2. Architecture
Plain ES modules, no build step, no framework, no dependencies. `index.html` loads `js/main.js` as a module.

| File | What it does |
|---|---|
| `index.html` | The page: the stylesheet, the start-screen shell, the module entry. |
| `css/rush.css` | All styles: the start screen, the HUD, the ability buttons, banners, the boss bar (stage marks), the quiz frame. |
| `js/main.js` | The start screen: the attract scene, the play-time cup, play / refill, the "earn" buttons that open the program's quiz in an iframe (handshake A). Sets `body.dataset.rush`. |
| `js/screens/runner.js` | The play screen (about 3,600 lines). The canvas loop, all drawing (road, gates, monsters, bosses, the squad, shots, effects), the HUD, input (keys, drag, buttons), sounds on the beat, saving. |
| `js/challenges/runner-logic.js` | **The rules**, pure functions with no DOM. It covers: planning a long run, monsters, gates, bosses (moves, stages, armour, blows), fire and damage, skills (barrels, shields, snowballs, dash), power, the eras ladder. It emits `run.news` events that the screen turns into pictures and sounds. |
| `js/challenges/runner-art.js` | All sprites, drawn with code on canvases at load: 24 eras of squad units, their native weapons, the monsters, the bosses' parts, the barrels, the decor, `tint()`. |
| `js/challenges/runner-sound.js`, `js/ui/sound.js` | Sounds made with Web Audio code (no audio files). `playOnBeat` snaps shots and hits to a 16th-note grid at 120 bpm, so the battle plays as music. |
| `js/challenges/runner-store.js` | Everything kept in `localStorage` (see §5): the race save, the stock of skills, play time, counters for badges, the program's URL. |
| `js/challenges/math-expr.js` | Gate sums: building them, simplifying them, applying them to the squad. |
| `js/challenges/runner-attract.js` | The silent "living picture" behind the start screen: the game playing itself with its own sprites. |
| `js/challenges/runner-demo.js` | A short scripted show of a new ability, looping on the card that announces it. |
| `js/challenges/runner-setup.js` | The setup before a race: which operations (+, −, ×/÷), the pace, a new race or carry on. |
| `js/i18n/i18n.js`, `js/i18n/extra/challenges.js` | Every word, in Arabic and English. New pupil-facing words need Motaz's OK. |
| `js/hooks.js` | `askQuestion(context)`: the one place a program page can plug a question into the game from outside. |
| `js/ui/icons.js`, `js/ui/prefs.js`, `js/stats.js` | Icons; keyboard bindings; an empty `track()` (this game sends nothing anywhere). |

### The game loop
1. `runner.js` runs `requestAnimationFrame`. Each frame it calls `step(run, dt, roadW, viewH)` in the rules, then reads
   and clears `run.news`, then draws. Hit-stop (`freeze`) and slow motion only scale `dt`.
2. **A wave is one long run:** 22 stretches (gates and monster groups in turn), a mid boss, 22 more, then a final boss.
   `planWave()` sets every group's health in advance. It works from two simulated squads:
   - a forgiving squad (wrong at up to 30% of gates);
   - a best squad.

   While the player is within the allowance of mistakes, groups are sized live from the squad as it is.
3. Monsters come down the road and pounce at 55% of the view. The squad fires 5 lanes (the middle one aimed and strongest).
   Weapons come from the barrels on the road (shoot one to open it); each is stronger than the last.

### The eras (the squad's picture)
- **Drawn as a crowd** (`crowd()` in the rules): 1–9 people are that many figures; bigger squads have more figures (up
  to 18 on foot, 10 machines), packed into the squad's space and at least three figures wide. What can hit the squad
  is still `teamRadius` (from `formation()`), so the crowd is a picture only.
- **Strength comes only from the count and the power level**, never from the picture. Collisions use the count's
  size, not the picture's.
- The picture climbs by history: **one step per final boss beaten**, and every race starts in the cave. The 24 eras:
  cave people, hunters, farmers, Pharaoh's guards, ancient warriors, desert warriors, ninjas, knights, cannons,
  musketeers, pirates, soldiers, biplanes, tanks, armoured cars, helicopters, special forces, jets, astronauts, robots,
  hover tanks, future troopers, flying saucers, starships (`LADDER` in the rules).
- Past the last era the squad is not repainted: each step adds a kept piece of armour or gear, 10 pieces (`KITS`).
- Each era fires its own weapon (spear, arrows, slingshot, throwing stars, cannonballs, musket balls, lasers…) until a
  weapon is picked up from a road barrel (`run.native`). After each promotion it is its own again.
- The dragon and the phoenix are not squad pictures any more. They are enemies (from waves 2 and 3) and bosses.

### The bosses
- **Mid bosses** are the game's first eight characters. **Final bosses** rotate through 9 animals: lizard, jerboa
  (aim at its tail tuft), dragon (fans of fire), turtle (open shell), hedgehog (rotating shields), phoenix (rises once from
  its ashes), scorpion, crab, falcon.
- Every 3rd final boss is a **golden-barrel boss**. It is bigger; halfway down it is dazed and the squad may escape;
  beating it gives a golden barrel.
- **Moves:**
  - It walks in armoured; the approach takes 25% damage.
  - Up close it lands **announced blows**: a red circle, 0.8 s of warning. There is no dodge button (removed 15 Dec):
    the player moves the squad out. Leaving the circle in its last 0.3 s is a **perfect dodge**, which stuns the boss
    and doubles the shots for 3 s.
  - It backs off and shoots orbs from afar.
  - Later waves add dashes and teleports.
- **Stages:** a final boss has 3 health stages and a mid boss 2 (marks on its bar). At the end of each stage it is
  guarded (shots glance off), backs away and attacks from afar for 4 s, then comes back with a blow first. Its shots
  while guarded take half.
- **A new attack each stage** (`STAGE_ATTACKS`), its own pair for each animal, shown first with a banner and a hint:
  - **the spike wall** «جدار الأشواك»: a wall comes down the road with one green gap (about 1.5× the squad's width),
    never where the squad stands;
  - **meteor rain** «مطر النيازك»: rocks fall on 3–4 marked circles, one of them on the squad;
  - **the quake** «الزلزال»: two of four lanes crack red, then burst; one of them is the squad's lane;
  - **the homing shot** «القذيفة المتتبعة»: it follows the squad for 1.15 s, turns red and dives.

  Mid bosses learn one (the wall or the meteors). From stage 2 on, the boss alternates its shots with what it has learned.
- **The last stage is fierce** (final bosses): it attacks 25% sooner and takes 20% less from shots. An «اهرب!» button
  appears in the corner: running keeps the army but gives no promotion and no bonus (`canEscape`, `escapeBoss`).
- From wave 2, final bosses wear **armour**. Shots only dent it; a barrel blast smashes it at once.

### Balance numbers (all in `runner-logic.js`, near the top)
- **The squad:**
  - It starts at 20 people and is capped at 999 (`TEAM_CAP`).
  - Past the cap, each doubling is one power level: +15% fire each, at most 20. Power is counted when monsters and
    bosses are planned (`fireOf`).
- **Gates:** a wrong gate always keeps at least 30% of the squad. The first two groups of wave 1 are eased (×0.75).
  The two gates of a row always differ. In a race of × and ÷ alone, ×3 against ×2 is allowed, because that is the real
  choice there. Before 15 Dec, about 1 row in 8 of those races fell back to two random gates, often identical («×2 | ×2»).
  If no fair pair can be found, the row becomes a rare golden **gift** row «هدية!»: both gates are good and both count
  as right. In checks over 2,700 rows it never happened.
- **Boss health:**
  - It equals the squad's fire × (approach × 0.95 × 0.25 + 8 s).
  - Mid bosses get ×0.65, golden bosses ×1.7.
  - By type: tail ×0.7, shell ×0.55, orbit ×0.9; the phoenix starts at 1/1.4.
  - The wave rhythm multiplies it by [1, 1.12, 0.88, 1.25].
- **Boss damage to the squad:**
  - Body blow: 10% of the squad.
  - Announced blow: 14%.
  - Orb: 6% (3% while guarded).
  - Stage attacks: wall 12%, meteors 10%, quake 13%, homing 10% (half while guarded; ×0.6 for wave 1's final boss).
- **The dragon's fire:** three fireballs settle into lanes. The gap between them is ≥ 1.5× the squad's width, and the
  dragon never fires again until the last fan has passed.
- **Monster kinds unlock by wave:**
  - blob 1, phoenix 2, dragon 3, spiky 4, bat 7, beetle 12, ghost 18, golem 25;
  - newer kinds come more often.
- **Targets checked with bots** (§4; last run 15 Dec):
  - Standing still must lose (about 1–2 minutes).
  - Beginners (70% right gates, no dodging) must pass the first long run: 6 of 6 pass, but the final boss costs them
    30–57% of the squad. Half-dodgers lose about 20–30%; a strong dodger comes out almost whole.
  - Wave 2 beginners still pass, losing about half at the final boss.
  - At 999 with top weapons and power, a strong dodger keeps 60–80% at a final boss: a boss costs the squad, and only
    very good play keeps it whole. (Motaz: "he needs to be really good to come out unharmed".)
  - Fights: mid bosses about 17–19 s, final bosses about 25–30 s (golden ones about 35–45 s), so every boss shows
    all its stages and attacks.

## 3. Technology and why
- **Vanilla JavaScript ES modules + Canvas 2D:** no build and no dependencies, so the site copies the folder as it is.
  It is fast on school phones.
- **Sprites drawn by code at load** (`makeArt(scale)`), not image files: the game stays small, sharp at any pixel
  density, and easy to recolour or extend (a new era is data plus a drawing function).
- **Web Audio synthesis** (no audio files): small, and it works offline. Sounds are quantized to a beat.
- **localStorage** for everything kept: no accounts and no server. The game sends nothing off the device.
- **Hosting:** GitHub Pages, as part of the pupils' site (HTTPS, free, a push publishes).

## 4. Run, test, publish
- **Run locally:** any static server from the repo root, for example the `school-apps` entry in `.claude/launch.json`
  (`python -m http.server 3031 --bind 127.0.0.1`). Open `/games/number-rush/`. It does not run from `file://`, because
  of the ES modules.
- **Test:**
  - Always test **silent**, because the teacher's PC may be in a lesson: stub `AudioContext` or set `localStorage['rush.mute']='1'`.
  - Test at phone size, 465×842.
  - The rules are pure functions, so balance is checked by headless **bots** in the browser: import
    `runner-logic.js`, `createRun({wave, people, seed})`, then loop `step(run, 1/30, 385, 760)`. Policies:
    - idle;
    - beginner: 70% right gates, aims at the nearest monster;
    - half-dodger and good: they move out of blows, into the wall's gap, between meteors, to a quiet lane, and away
      from a diving homing shot; they aim at the weak spot and use barrels.

    Compare the pass rates and the squad left before and after a change.
  - For visual checks, a temporary page overrides `requestAnimationFrame` to step frames by hand. It is not committed.
  - There is no committed automated test suite yet (see §8).
- **Publish:** the game session commits on its own branch and asks the main review session to merge (Motaz
  pre-approved merges). The main session builds and publishes the site:
  1. `tools/make-site.sh` copies `games/` into `site/games/`.
  2. `tools/publish-site.sh` pushes it to github.com/motazsmarthub/math-review (GitHub Pages).
  3. The source is backed up to github.com/motazsmarthub/school-apps (see `review/TECHNICAL.md` §4).

## 5. Data (all on the pupil's device, in `localStorage`, same origin as the programs)
Nothing leaves the device. There are no names, no marks and no accounts. Values are JSON.

**The game's own keys:**
- `mg.runner`: the race in progress, `{ groups, pace, wave, people, gun, score, power, stars, maxWave, best, bestScore }`.
  `stars` is the number of final bosses beaten in this race (the era).
- `mg.runner.prefs`: the choices for the next race, `{ groups, pace }`.
- **The stock of skills:**
  - `rush.barrels`: 0–5, a new player gets 3.
  - `rush.shields`: 0–5, starts at 1.
  - `rush.snowballs`: 0–5, starts at 1.
  - `rush.goldBarrels`: 0–3, only from golden bosses.
- **Settings:** `rush.mute` (sound off), `rush.lang` (ar/en), `rush.keys` (PC key bindings).

**Shared with the pupils' programs (the handshakes):**
- **A, questions for skills:** the start screen opens `../../g6/#quiz` or `../../g7/#quiz` in an iframe, picking the
  program from `lastGrade` ('6' or '7', written by the program). The program asks one question from the pupil's weak
  lessons, then posts `{ type: 'nr-quiz', ok }` to the game. The game checks that the message comes from the same origin.
  A right answer adds one barrel, shield or snowball.
- **B, play time:** `playBank` holds milliseconds of play (full is 30 min). The program fills it when the pupil studies;
  the game drains it while a race is running and shows it as a cup, with warnings at a half, a quarter and the last
  minute. A first visit with no value gets 10 minutes, once.
- **C, the teacher's switch:** when `playUnlimited` is `'1'` («لعب بلا حدود»), play time is not counted.
- **Badge counters** (the game writes them; the program's badges read them):
  - `rushBarrelsUsed`, `rushShieldsUsed`;
  - `rushBraveWins` (stayed and beat a golden boss), `rushBraveFalls` (stayed and fell), `rushEscapes` (escaped it).
- **While a race runs:** `document.body.dataset.rush` is `playing`, `paused` or `menu`, so the program's back button can
  hide during play.

**Privacy:** the game sends nothing anywhere; `track()` is empty. Clearing the browser's site data resets the game.

## 6. Accounts and outside settings
None of its own. It is hosted inside the pupils' site (GitHub account `motazsmarthub`, repos `math-review` for the site
and `school-apps` for the source). No API keys, no analytics, no outside services.

## 7. Decisions and history
- **12 Dec 2026:** ported into `games/number-rush/` and published inside the pupils' site.
- **12 Dec:** feel and balance work, at Motaz's requests:
  - **Feel:** musical shooting on a beat, hit flashes and damage numbers.
  - **Squad rules:** the squad is capped at 999 and extra people become power. Free movement (half the squad always
    on screen).
  - **Skills:** shields, snowballs, and barrels thrown as a skill.
  - **Runs:** question rows, mine runs, swarms, an easy/hard rhythm, and long runs (22 + mid boss + 22 + final boss).
  - **Program links:** the handshakes A, B and C, and `body.dataset.rush`.
- **12 Dec, "you cannot lose":** standing still used to survive.
  - Small-squad protections were removed; only the 30% floor on wrong gates remains.
  - Bosses no longer die before standing (the armoured approach).
- **12 Dec:** the animal boss roster, announced blows with a dodge button and perfect dodges, and boss armour that only
  barrels smash.
- **12 Dec:** the squad's picture climbs a ladder of eras; it cheers, it falls, and it carries a flag.
- **12 Dec:** the dragon and the phoenix moved from the squad to the enemy side as monsters and bosses.
  - Fixed: the dragon's fireball gap was narrower than a big squad, and new fans overlapped old ones.
  - Now the gap follows the squad's width, and there is one fan at a time.
- **12–13 Dec, "too easy, boring, bosses die before they do anything":**
  - Root cause: power levels (up to ×4 fire) were never counted in planning. Fixed with `fireOf`.
  - Bosses now fight in stages.
  - The climb is earned (final bosses only; it used to move with power).
  - Each era fires its own weapon.
- **13 Dec:** 24 eras (12 new pictures). Past the last era there are armour pieces instead of repainting in other
  colours (Motaz: "not just colouring the whole character").
- **15 Dec, "more exciting; twin gates feel like balancing; every stage a new attack; the dodge button is useless;
  after a boss he should be brought down; the soldiers aren't attractive":**
  - Twin gates found: only in × and ÷ races, from the plan's fallback. They are now real choices, with a golden gift
    row as the rare fallback.
  - Bosses got four new attacks, one per stage, and a fierce last stage with an escape.
  - The dodge button was removed; moving is the dodge, and a last-moment step out is a perfect dodge.
  - Boss attacks cost a real share of the squad (balance re-checked with four bot types).
  - The squad is drawn as a crowd: one figure for 196 people looked like nothing, since the eras made the picture
    independent of the count.
  - Not done, on purpose: a huge crowd that really takes up space, and cars that shield it from mines. Motaz ranked
    them below the attacks, and a big squad cannot dodge them.
- **Bugs met and fixed on the way:**
  - A `const art` inside `drawBoss` shadowed the sprite set (a TDZ crash); it was renamed `kind`.
  - Mid bosses had NaN health, because the plan branch missed `midboss`.
  - The forgiving-run enumeration blew up on long runs; it is now capped at 3 wrong rows (about 60 ms).

## 8. Known limits and risks
- **No committed automated tests.** Balance depends on the bot checks being re-run by hand after rule changes.
  - Worth adding: a small `tools/check` script that runs the bots and fails on regressions.
- **The squad's width is set by the first digit of its count**, so 9 people stand wider than 10, and 100–199 people
  are hit as one figure while the crowd drawing is wider. This is lenient for the player; smoothing it would change
  the balance and would need the bots re-run.
- **Most pupils reach waves 1–4.** Monster kinds from wave 4 on (spiky, bat, beetle, ghost, golem) are rarely seen.
- **Weapons still change colour in rounds** after the last one (golden, crystal, cosmic). Only the squad's pictures
  moved to armour pieces.
- **Everything is per device and per browser.** Clearing site data loses progress, and the cup and the stock live in
  `localStorage`, which a pupil could edit.
- **Performance:** it uses Canvas 2D with many effects, and it has not been profiled on very old phones. The visuals scale
  with `devicePixelRatio`.
- **It needs a web server** (ES modules), so it does not run from a double-clicked file.
