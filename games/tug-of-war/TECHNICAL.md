# Technical paper: «شدّ الحبل» (Tug of War), the class-TV maths game

> **ملخّص للأستاذ معتز:** لعبة «شدّ الحبل» تعمل على جهاز واحد متصل بتلفاز الفصل، بلا إنترنت وبلا هواتف للطلاب.
> المعلّم يعطي النقطة لفريق اليمين أو اليسار، فيُشدّ الحبل خطوة نحوه، ومن يسحب العقدة إلى خطّه يفوز.
> لا تُرسل اللعبة أيّ شيء لأيّ مكان، ولا تحفظ أسماء طلاب؛ هذه الورقة تشرحها لأيّ مختصّ يسأل.

Last updated: 15 Dec 2026, by the tug-of-war session (Claude). Kept current in the same commit as every change to the game
(rule: `CLAUDE.md` at the repo root).

## 1. What it is
- A whole-class game for Motaz's maths lessons (grades 6 and 7, Kuwait), in Arabic, right to left.
- **One device** (the teacher's laptop) on the class TV. Pupils may not bring phones to school, so nothing is online and
  there are no pupil devices. Motaz decided this on 15 Dec 2026; the earlier online/Firebase plan is dropped.
- Two teams, right (blue) and left (red). The teacher asks a question (aloud, or the one shown on screen). When a team
  answers right, the teacher taps «نقطة لليمين» or «نقطة لليسار» (or presses → / ←). Each point pulls the rope one
  step toward that team; a point for the other team pulls it back one step. The team that pulls the knot over **its own
  line** wins, with a celebration and a trophy.
- Users: the teacher (all input) and the class (they watch). Screens: a laptop (1366×768 and up) and a big TV
  (1920×1080, 4K with scaling). Landscape is the target; a phone held upright works but is cramped.
- Where it runs:
  - From the repo: open `games/tug-of-war/index.html` directly in a browser (it works from the file, offline).
  - Not published yet. When the main review session publishes the site, `tools/make-site.sh` copies `games/` as it is,
    so the game would be at `https://motazsmarthub.github.io/math-review/games/tug-of-war/` (unlisted until a line is
    added to `WGAMES` in `tools/welcome.html`, which waits for Motaz's OK, see §7).

## 2. Architecture
One self-contained file, no build step, no libraries, no network requests.

| File | What it does |
|---|---|
| `index.html` | Everything: the styles, the page, the drawn scene (inline SVG), the game logic, the question generator, the sounds. |
| `TECHNICAL.md` | This paper. |

### The page (top to bottom, a CSS grid of 4 fixed rows)
1. `#top`: the two team cards (name, points earned, trophies 🏆) and the tools: ⚙️ الإعدادات, 🔇/🔊 الصوت,
   🔄 مباراة جديدة, ملء الشاشة. On screens narrower than 3:2 the tool captions hide (icons + tooltips stay).
2. `#qc`: the optional question card: its topic tag, the question, «أظهر الإجابة» and «التالي». Hidden when the teacher
   chooses «بلا أسئلة». (Each part has an explicit `grid-row`, so hiding this card gives its height to the scene.)
3. `#scene`: one inline SVG, `viewBox="0 105 1600 490"`, `preserveAspectRatio="xMidYMid meet"`. Sky, sun, drifting
   clouds, two palms, the school wall, the yard, the court, the centre line, the two coloured winning lines with corner
   flags, the step marks, the plumb line and diamond under the knot, six children, the rope and the knot ribbon. Sky and
   ground are drawn far beyond the viewBox, so on wider or taller screens the letterbox areas are still sky and ground.
4. `#pads`: the two big point buttons, «↶ تراجع» and the goal line («الفوز: ٥ خطوات»).

Windows (fixed overlays): `#set` (settings), `#ask` (yes/no confirmation), `#win` (the win card with a confetti canvas;
the scene stays visible under it).

### The rules (state)
- `S.events` is the list of points in order: `+1` = right team, `-1` = left team.
- Rope position `pos = sum(events)`. A team's points shown on its card = how many `+1` / `-1` it has.
- Win when `|pos| >= S.target` (5, 7 or 10 steps). `S.won` = `+1` / `-1` / `0`; while won, the point buttons are off.
- «↶ تراجع» pops the last event. Undo after a win cancels the win and takes the trophy back.
- «مباراة جديدة» (asks first if points exist) clears the events and keeps the trophies. «جولة جديدة» on the win card
  does the same without asking. «تصفير الكؤوس» (settings, asks first) clears the trophies.
- Changing the distance keeps the match; if the knot is already at or over the new (shorter) line when the settings
  close, that team wins at once.
- A point tap is ignored within 220 ms of the previous tap on the same side (an accidental double tap on a touch TV).

### The animation (one `requestAnimationFrame` loop, `frame()`)
- Rope shift: a damped spring (`k=70`, `c=11`) moves the shown position toward `pos`, so each point is a quick jerk with
  a small overshoot. One step = `D / target` SVG units; `D = 240` is the distance from the centre to each line. At a win
  the knot goes `0.45` of a step past the line.
- Children: each is drawn from parts every frame. The legs use two-bone inverse kinematics from the hip to fixed feet;
  the upper body rotates around the hip by the child's lean; the arms use the same IK to put both hands **on the rope
  curve**, so the grip always matches the rope. Lean = a base of 0.34 rad (pulling back) + a per-team spring that a
  point kicks (the pulling team leans back further, the other team stumbles forward) + a small idle sway.
- The rope is a function `ropeY(u)` of the distance from the knot: taut between the hands, a slight sag in the middle,
  a twang wave after each point, and the tails droop to the ground behind the last child. The path is sampled every 15
  units and drawn four times (outline, body, twist dashes, highlight) through `<use>`.
- At a win the rope drops to the ground, the winners jump with arms up and smile, the losers fall forward with an
  "oh" mouth; after 0.9 s the win card and the confetti (a canvas, 9 s) appear.
- Feedback on each point: dust puffs at the pulling team's feet, a «+١» rising in the team colour, the team's score
  bumps, the step marks passed by the knot light in the team colour, and «خطوة واحدة للفوز!» pulses above a team's
  line when it is one step from winning.

### Questions (optional)
- Sets the teacher can tick (any mix): جدول الضرب (2–10 × 2–10), القسمة (facts of the tables), جمع وطرح حتى ٢٠,
  الصف السادس, الصف السابع. «بلا أسئلة» hides the card.
- Grade 6 (book unit 3): powers (u3-pow), divisibility «هل ٤٥ يقبل القسمة على ٣ ؟» → نعم / لا (u3-div),
  ع.م.أ of two numbers ≤ 60 (u3-gcf), م.م.أ of two numbers with result ≤ 60 (u3-lcm).
- Grade 7 (book unit 2): integer + − × ÷ with at least one negative (2-7 to 2-9), one-step equations in س (2-10, 2-11),
  order of operations (2-4), square roots of perfect squares up to 225 (2-3), powers (2-1).
- Writing follows the review programs (`review/grade6/index.html`): Arabic-Indic digits, the raised minus «⁻٥», a
  negative second number in brackets «٥ + (⁻٨)», exponents on the Arabic side (`.pw`), the mirrored root joined to its
  bar (`.rad`, same CSS), the book's abbreviations ع.م.أ / م.م.أ and «يقبل القسمة على».
- No repeat among the last 40 questions. Giving a point reveals the answer (so the class sees it) and «التالي» glows;
  tapping the question or «أظهر الإجابة» toggles the answer. Long questions shrink to fit (`fitQ`).

### Keys (laptop)
→ point right, ← point left, ↑ show/hide the answer, Space = next question (on the win card: new round),
Backspace or Ctrl+Z = undo, F = full screen, Esc closes a window. Key repeat is ignored for points. A mouse click never
leaves a button focused, so Space cannot press it again. Key hints (`kbd`) are hidden on touch-only screens.

## 3. Technology and why
- **Plain HTML + CSS + JavaScript in one file**: opens from a USB stick or a folder with no server and no internet,
  which is how a class TV laptop is often used; nothing to install or build.
- **Inline SVG for the scene**: sharp at any size (laptop to 4K TV) and light; the children are code, not images.
- **Web Audio** (`AudioContext`, oscillators and filtered noise) for the sounds: no audio files to load. Sound is **off by
  default** and the context is only created after the teacher switches sound on (his rule: silent tests; he may be
  teaching).
- **Canvas** only for the confetti (many small pieces).
- **Fonts**: the review programs' own `Digits` and `DecComma` faces are embedded (copied, about 4 KB) so the digits look
  the same as in the programs; Arabic letters use the system font (Segoe UI / Tahoma on Windows, Noto on Android TVs).
- **Screen Wake Lock API** (where the browser has it) keeps the laptop/TV from sleeping during the game.
- **Fullscreen API** for the «ملء الشاشة» button.

## 4. Run, test, publish
- **Run**: double-click `games/tug-of-war/index.html`, or open it from the site once published. Press «ملء الشاشة» on
  the TV.
- **Test mode**: `index.html?test=1` uses its own store (`tugOfWar.v1.test`), forces sound off and exposes
  `window.TUG` (state, generators, `point(±1)`, `undo()`, `newRound()`, `nextQ()`) for scripted checks.
  `?test=1&fresh=1` also clears the test store first. Real use never touches the test store and vice versa.
- **How it was tested (15 Dec 2026)**, silently in the Claude browser pane, no console errors:
  - 1366×768 and 1920×1080: points by click and by keys, the near-win banner, a right win and a left win, undo from
    the win card, Space for the next question, new match with its question, settings (names, 5/7/10, question sets,
    «بلا أسئلة» layout), 60+ generated questions of every type read back as text, power and root drawing checked by eye.
  - Over http (a temporary local server): the match, the trophies and a won state survive a reload; shortening the
    distance past the knot wins on closing the settings.
  - 465×842 (phone upright): works, cramped (not a target).
  - Note: the repo's `.claude/launch.json` server needs Python, which is missing on the school PC (the `python` there is
    the Windows Store stub). For a local http test a 20-line PowerShell `HttpListener` script was used from the scratch
    folder (not committed).
- **Publish**: not done. Publishing is the main review session's job after Motaz's OK: merge this branch, then the
  normal site steps (`bash tools/make-site.sh` copies `games/` as it is, then `bash tools/publish-site.sh`).
- **To list it on the welcome page** (only after his OK): add a line to `WGAMES` in `tools/welcome.html`. That card
  also loads `games/tug-of-war/preview.html` (a silent looping demo) and `games/tug-of-war/card-art.png` (about 30 KB);
  **neither exists yet**, so make them first (see `handover/notes-to-each-other/2026-12-12-for-new-game-chats.md`).

## 5. Data
- Stored only in this browser's `localStorage`, key **`tugOfWar.v1`** (test: `tugOfWar.v1.test`), JSON:
  `{nameR, nameL, target (5|7|10), cats ([] or some of mul/div/addsub/g6/g7), sound (bool), events ([+1|-1,…], last 500),
  trophies {R, L}, won (+1|-1|0)}`. It is validated on load (`clean()`); a broken value falls back to the defaults.
- So a refresh or a closed tab does not lose the match. The current question is not stored (a new one comes on load).
- **Nothing leaves the device**: no network calls, no analytics, no accounts. The page shares no keys with the review
  programs or Number Rush, and reads none of theirs.
- Privacy: team names are typed by the teacher and stay on that laptop. No pupils' names or marks are collected.

## 6. Accounts and outside settings
None. No Google, Firebase, or other service. (Firebase was considered for the online version and dropped on 15 Dec 2026.)

## 7. Decisions and history
- **15 Dec 2026**: built from Motaz's decision of the same day (one device on the TV, the teacher gives the points, two
  cartoon teams, undo, reset, names, 5/7/10, optional questions, sound only if switched on, big Arabic, RTL).
- **15 Dec 2026, the win rule** (our reading, **waiting for his confirmation**): the rope moves by the **difference**
  (a real tug of war: a point for the other side pulls it back). A balanced class therefore takes longer than "first
  to N points": about N² points on average when the teams are equal (25 for 5 steps). If he prefers "first team to N
  points wins", only `point()`/`frame()` need to change.
- **15 Dec 2026**: the school is a boys' school, so the six children are boys in PE kit (blue and red shirts numbered
  ١ ٢ ٣, short hair, a cap, curly hair; varied skin tones). Original drawings, no copied characters.
- **15 Dec 2026**: the knot ribbon and its ground marker are yellow (neither team's colour) and turn the winner's colour
  when the knot crosses a line.
- **Mistakes found while testing, and fixed the same day**:
  - The question was drawn tiny: the fit-to-box loop measured the question box at its content height, not the row's
    height. Fix: the box stretches to the row (`align-self:stretch`) before measuring.
  - With «بلا أسئلة», the point buttons grew and took the scene's space: hiding the card made the grid auto-place the
    scene into the question's row. Fix: every part has an explicit `grid-row`.
  - Team names were cut at 18 letters mid-word; now 24, and long names drop to a smaller size and may wrap to 2 lines.

### Pupil-facing words (need Motaz's OK, RULES.md §0)
- Title «🪢 شدّ الحبل»; tools «الإعدادات»، «الصوت»، «مباراة جديدة»، «ملء الشاشة».
- Default team names «الفريق الأزرق» (right) and «الفريق الأحمر» (left).
- Buttons «نقطة لليمين»، «نقطة لليسار»، «↶ تراجع»، «الفوز: ٥ خطوات» (٧ / ١٠).
- Question card «أظهر الإجابة» / «أخفِ الإجابة»، «التالي»، key hint «مسافة».
- Question tags «جدول الضرب»، «القسمة»، «الجمع»، «الطرح»، «الأسس»، «قابلية القسمة»، «العامل المشترك الأكبر»،
  «المضاعف المشترك الأصغر»، «الأعداد الصحيحة»، «حلّ المعادلة»، «ترتيب العمليات»، «الجذر التربيعي».
- Question forms «… = ؟»، «هل ٤٥ يقبل القسمة على ٣ ؟» → «نعم» / «لا»، «ع.م.أ للعددين ١٢ ، ١٨» → «ع.م.أ = ٦»،
  «م.م.أ للعددين ٤ ، ٦» → «م.م.أ = ١٢»، «س + ٧ = ١٥» → «س = ٨».
- Scene «خطوة واحدة للفوز!»، «+١».
- Win card «فاز الفريق الأزرق!» (فاز + the team's name + !)، «🎉 مبروك! 🎉»، «جولة جديدة»، «↶ تراجع عن آخر نقطة».
- Settings «اسم الفريق الأيمن»، «اسم الفريق الأيسر»، «المسافة إلى خطّ الفوز»، «٥ خطوات / ٧ خطوات / ١٠ خطوات»،
  «كلّ نقطة تشدّ الحبل خطوة نحو الفريق صاحب النقطة ، ونقطة الفريق الآخر تعيده خطوة.»، «سؤال على الشاشة»،
  «بلا أسئلة (أسأل بنفسي)»، «جمع وطرح حتى ٢٠»، «الصف السادس: الأسس ، قابلية القسمة ، ع.م.أ ، م.م.أ»،
  «الصف السابع: الأعداد الصحيحة ، المعادلات ، ترتيب العمليات ، الجذور»، «🔇 بلا صوت»، «🔊 مع الصوت»،
  «مفاتيح الحاسوب» (with the key list)، «تصفير الكؤوس»، «تمّ».
- Confirmations «مباراة جديدة؟» «تعود النقاط إلى الصفر ، وتبقى الكؤوس.» «نعم ، مباراة جديدة» «لا»;
  «تصفير الكؤوس؟» «تعود كؤوس الفريقين إلى الصفر.» «نعم ، صفّرها».

## 8. Known limits and risks
- **Not yet seen on the real class TV.** Sizes were checked by emulation (1366×768, 1920×1080, 465×842). Old smart-TV
  browsers may lack the emoji icons (🪢 ⚙️ 🔊), CSS `mask` (the root sign) or the Wake Lock API; the game itself still
  works. Best: run it from the laptop's Chrome or Edge over HDMI.
- **Sounds were never played** (silent-test rule). They are synthesised; their volume and feel need one listen by Motaz
  with «🔊 مع الصوت».
- Animations were watched only in a hidden browser pane, where timing is throttled; the motion was checked from
  still frames and state, not watched live at full speed.
- Questions cover facts and short steps that a class can answer aloud; grade 6 fractions and the longer grade 7 lessons
  (areas, statistics, transformations) are not in the generator.
- The trophies count wins on this device only; they are not linked to any pupil, class or report.
- The win rule (difference) is our reading; see §7.
- If the browser blocks `localStorage` (some private modes, or a page opened as a `data:` snapshot), the game still
  plays but forgets the match on reload.
