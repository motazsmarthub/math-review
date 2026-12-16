# Number Snake («ثعبان الأرقام», name waits for his OK): the full design

Written 12 Dec 2026 on the gaming PC, branch `game/number-snake`. Status: BUILT the same day. **Section 15 lists
where the build differs from this design** (numbers tuned by the balance check, and what was added).
Read with: `handover/notes-to-each-other/2026-12-12-for-new-game-chats.md` (how a game joins the programs) and
`games/number-rush/` (the model). A line marked **(his)** is his own decision; **(mine)** is Claude's choice that he
can change; **(check)** must be checked against the book or the code before it is built.

## 1. His words (12 Dec 2026, close to verbatim)
- "I'm gonna concentrate on the snake/worm .io."
- This chat cannot publish; the main chat is on the other PC. Put the work online in a way that the main chat can fit
  it in and fix problems if it finds any.
- "You are a snake, but you also can change your skin." Different skins that players try to unlock, so they feel they
  are achieving something. The designs are shown locked in front of them, "so they have something to play for".
- Abilities like the normal snake games: magnets, speed. "I'm not sure what the abilities. What else?"
- You can kill other snakes and eat them. A normal snake game: the snake gets bigger, eat or be eaten.
- Places with a question: go in, answer, get a reward. "The reward gets you bigger than when you actually eat", so it
  is worth it, "because we want to encourage them to solve the problems".
- "I want to combine all of them [the phone snake games] and put math in it."
- A maths pop-up like an ad that must be solved to carry on: only "if I absolutely have to".
- On the brainstorm: "I mostly agree with you", "amazing and perfect". On events for ideas 3 and 4: "everything is
  sounding perfect".
- "Let's polish our thoughts for the last time before we actually start building, because I don't want you to need me
  later on."

## 2. The game in one paragraph
A top-down desert field. The pupil steers a snake with one finger among nine computer snakes. Eating grows it; a head
that hits another snake's body dies and turns into food. Glowing question oases pause the world and ask ONE question
from the review program; a right answer grows the snake far more than eating and gives an ability. Every minute or so a
short number event runs (number rain, number duel, the golden runaway). A round lasts at most five minutes and ends
with a sandstorm closing the field. Skins are shown locked on a shelf and open by playing and by answering.

## 3. Core play (mine, from the genre; to be re-checked against footage before building)
- **Field:** a round desert arena about 7 phone screens across. The camera follows the head and pulls back a little
  as the snake grows. A mini map in a corner shows the edge, the oases and the king.
- **Snakes:** the pupil + 9 computer snakes. A dead computer snake comes back small after a few seconds, so the field
  never empties.
- **Moving:** the snake always moves. It turns towards the finger (drag anywhere = a floating stick). Bigger snakes
  turn wider. PC: the mouse steers; arrows or A/D turn.
- **Speed boost:** hold the boost button (PC: Space or click). 1.7 × speed, burns 1 length each quarter second and
  drops it as food behind. Not possible under length 10.
- **Eating:** small food everywhere, +1 each. Start length 10. The length is the number on the screen and in the list;
  it stays school-sized (hundreds, capped at 999; extra becomes score).
- **Dying:** head into another snake's body = dead; the body becomes food worth half its length. Head into head: the
  shorter one dies. The edge of the field kills (a red warning band shows first).
- **A fair start:** 3 seconds of shield at the start and after any question.
- **The list:** top five + the pupil's own place; the longest snake wears the crown («الملك»).
- **Idle must lose (his rule for games):** with no finger the snake keeps going straight into the edge or a body.
  Check with bots: no input = dead within about 30 seconds.

## 4. Maths, part one: question oases (his idea; the main maths of the game)
- Two or three glowing oases on the field at a time, shown on the mini map. A used oasis goes; a new one appears
  elsewhere after about 25 seconds.
- Head enters the oasis → the world freezes and dims → the program opens in a frame over the game with ONE test-mode
  question from the pupil's weak lessons, in his typing way (handshake A: `../../g6/#quiz` or `../../g7/#quiz`, grade
  from `localStorage.lastGrade`, answer by `postMessage {type:'nr-quiz', ok, skill}`; same origin check as Number Rush).
- **Right:** the snake grows by 40 % of its length, at least +30 (always more than a good minute of eating), and gets
  one ability (section 6). **Wrong or closed:** nothing, and no penalty.
- While the question is open: the round clock and the play-time cup do NOT run.
- After it closes: «٣ ، ٢ ، ١» and 3 seconds of shield.
- Computer snakes do not use oases.

## 5. Maths, part two: short events inside the normal game (ideas 3 and 4, agreed)
One event about every 60 to 75 seconds, 20 to 25 seconds long. A banner names it, then 2 seconds of slow motion so the
rule is read before anything moves (RULES §5 TIME: first read, then it moves). Never two events at once; never during
the sandstorm. Events are fast recognising and comparing, not solving: the oases stay the real practice.

### A. Number rain («مطر الأرقام»)
- The small food fades; 10 to 12 BIG fruits with large numbers drop on the field near the pupil (numbers readable at
  phone size: RULES §2, never tiny). Eaten fruits are replaced, so about 8 right ones can be had.
- A fruit that fits the rule: +10 and a bright pop. A fruit that does not: −5, the fruit turns red and says why with
  ITS OWN number («١٥ ليس من مضاعفات العدد ٤») (RULES: a wrong choice must look wrong and say why).
- Computer snakes take part and sometimes eat a wrong one, so the pupil sees a rival shrink.
- Rules, sized from the book (`handover/from-sessions/g6-book-number-ranges.md`):
  - Grade 6: multiples of 2…9 (numbers up to 60); factors of 12, 18, 20, 24, 30, 36; primes up to 50; «يقبل القسمة
    على» 2, 3, 4, 5, 6, 9, 10 (2 to 4 digit numbers); fractions bigger than ½ / smaller than ½ (denominators up to 12);
    fractions equal to ½ (equivalent fractions).
  - Grade 7: integers smaller / bigger than a given negative number (−12 … 12, the book's raised minus ⁻٥); negative
    numbers only; perfect squares up to 144 **(check the book's word for it in lesson 2-3 first)**.
- The rule list is picked by grade; no rule twice in a row. (Later, with the main session: pick from the pupil's weak
  lessons, as `#quiz` does.)

### B. Number duel («مبارزة الأرقام»)
- Every snake gets a number card on its head for the event; the pupil's own number also shows big at the bottom. The
  number is NOT the length (so a small snake can still win).
- Rule on the banner: «العدد الأكبر يأكل الأصغر». During the duel, bodies do not kill. A head that touches a snake
  with a SMALLER number bites off a quarter of its length. Touching a BIGGER number costs a fifth of your own length
  and bounces you away. Equal values (½ and ٢/٤): nothing, and «متساويان!» flashes.
- After every bite the two numbers show with the sign between them for a moment («⅔ > ⅗»), then both snakes get new
  cards (no farming one victim).
- Values: grade 6 = fractions with unlike denominators up to 12, fractions against decimals (½ against ٠٫٦), mixed
  numbers; grade 7 = integers −12 … 12 (the trap ⁻٨ against ⁻٣), later fractions too.
- When it ends the cards go and the normal rule returns after 1 second of warning.
- Known doubt (said to him): a pupil who cannot compare yet may just hide for 20 seconds. Only real pupils will show it.

### C. The golden runaway
- A golden desert animal runs across the field (mine: the dhub, «الضبّ الذهبي», an animal Kuwaiti children know;
  the jerboa is the other choice). Catching it opens ONE program question. Right: a big growth (+60) and progress to
  the maths skins. It is caught, not eaten: it hands over the prize and runs off.

## 6. Abilities (his: magnet, speed; the rest mine)
- Earned ONLY by right answers (oasis or runaway), one random ability per right answer. Kept between rounds, at most
  3 of each (hoarding allowed, his rule). A new player starts with one magnet and one speed, to learn them.
- Buttons along the bottom, only for what the pupil owns. PC keys 1 to 5.
  1. **Magnet** («مغناطيس»): pulls food from a wide circle for 8 s.
  2. **Speed** («سرعة»): boost that costs no length for 6 s.
  3. **Shield** («درع»): bodies and heads cannot kill you for 5 s.
  4. **Freeze** («تجميد»): snakes near you crawl for 4 s.
  5. **Double food** («ضِعف الطعام»): food counts twice for 10 s.
- The first time an ability is owned, a small once-only film shows what it does (see before read, RULES §9).

## 7. The round
- At most 5 minutes. In the last minute the sandstorm closes the field to a third of its size, so the round ends in a
  fight. Round end card: place out of 10, longest length, snakes eaten, right answers, any new skin.
- **Second life:** once per round, on death: answer one program question to come back at half the length (at least 10)
  with a shield. Wrong or refused: the round ends.
- **Play time (handshake B):** `localStorage.playBank` drains only while the snake moves in a round. Empty mid-round:
  the round is finished, then «اشحن كأسك: حلّ أسئلة في البرنامج» (Number Rush's approved words). Shown as the cup.
- **Teacher's switch (handshake C):** `playUnlimited === '1'` = no drain, «♾️ بلا حدود».

## 8. Skins (his: locked in front of them, something to work for)
- A shelf on the start screen («أشكال الثعبان»): every skin is there from day one; locked ones are dark with a lock,
  their condition and a progress count («٣ / ١٠»). Tapping one shows the snake wearing it, moving. Skins are looks
  only, never power.
- No coins: a skin opens when its condition is met. The best ones open only by maths.

| # | Skin | Opens by |
|---|---|---|
| 1 | الرملي | from the start |
| 2 | المخطّط | reach length 100 |
| 3 | المرقّط | eat 5 snakes (all time) |
| 4 | المرجاني | play 5 rounds |
| 5 | الزمرّدي | reach length 300 |
| 6 | الثلجي | use 10 abilities |
| 7 | الناري (ember trail) | be the king once |
| 8 | البرق | eat 25 snakes |
| 9 | قوس قزح | reach length 600 |
| 10 | الذهبي | 25 right answers in the game |
| 11 | الألماسي (sparkle trail) | 60 right answers |
| 12 | المجرّة (stars in the body) | 30 right fruits in number rain + 10 duel bites |

## 8b. Maps (his, 12 Dec, after reading the design)
His words: "it can have several maps which you will unlock gradually. This is also something that people would like to
work for. Having a new map which will unlock gradually depending on, I guess, how dedicated you are in the game and so
on, and studying and so on."

- A second shelf on the start screen («الميادين»): every map is there from day one, locked ones dark with their
  condition and a progress count, exactly like the skins. The pupil picks any open map before a round.
- Each map is a new look plus ONE small twist in the play; the rules and the maths stay the same.
- Conditions mix dedication in the game with studying (right answers). (mine; he can change the list)

| # | Map | Twist | Opens by |
|---|---|---|---|
| 1 | الصحراء | none (the learning map) | from the start |
| 2 | الواحة الخضراء | ponds: a snake in water is slow | 10 right answers |
| 3 | شاطئ البحر | a wave washes a line of food ashore now and then | 10 rounds played and 25 right answers |
| 4 | ليل الصحراء | dark: you see a circle of light around you; oases glow from far | play on 5 different days |
| 5 | جزيرة الثلج | ice patches: the snake slides (turns wider) | 60 right answers |

- Later, with the main session: conditions that read the PROGRAM's study (days practised, lessons finished), since
  that data lives in the program's own store.
- Counter for badges: `snakeMaps` (how many are open).

## 8c. Online multiplayer (his question, 12 Dec; answered, not planned)
Not possible with the present system (plain files on GitHub Pages + a Google Sheet through Apps Script): live play
needs an always-on server. Possible now: a class leaderboard through the Sheet, rivals carrying classmates' nicknames
and best lengths. The rules are built so a rival's steering comes through the same door as the pupil's, so a real
player could replace a computer snake later without a rewrite.

## 9. Look and sound
- Top-down desert in daylight: sand with soft dunes, a few big readable props (rocks, dry shrubs, palms at the oases).
  The question oasis: a small pool, palms, a glowing ring. No crosses or religious symbols; no people in the game.
- Snakes: jointed body with the skin's pattern, eyes that look where they go, a tongue flick, a soft shadow. Original
  designs only. Study first (his rule): real desert snakes (sand boa, horned viper) for the head and pattern, and
  footage of the genre for speed, turning and camera.
- Numbers: Arabic digits, the book's raised minus, stacked fractions with a bar, the decimal mark as the program
  writes it **(check the engine)**.
- Canvas 2D, phone-light, no outside files. Sounds made in code like Number Rush, plus the program's own sounds for
  right / wrong / win (`audio/sfx/`), so the same thing sounds the same everywhere (RULES §14). Silent until the first
  tap; a mute button; tests always silent.

## 10. Balance targets (check with headless bots on the real rules, as Number Rush did)
- No input: dead within about 30 seconds.
- Beginner bot (noisy steering, slow reactions, a quarter of rule choices wrong): alive at 90 seconds and past length
  60 in most seeds.
- Good bot: top three in most seeds.
- A bot that answers oasis questions right ends clearly longer than the same bot that only eats.

## 11. How it joins the programs (reuse Number Rush's ways; nothing new invented)
- Folder `games/number-snake/`: `index.html`, `preview.html` (silent looping demo), `card-art.png` (about 30 KB),
  `README.md`, this file. Plain modules like Number Rush: rules apart from drawing so bots can test them; ALL Arabic
  words in one file (`js/words.js`).
- Back button: `.backapp` «رجوع إلى البرنامج», hidden in play by `document.body.dataset.snake = 'playing'`
  (`'paused'` / `'menu'` otherwise).
- Saved on the device: keys start with `snake.`.
- Counters for badges (plain JSON numbers): `snakeRounds`, `snakeKills`, `snakeBestLength`, `snakeRightAnswers`,
  `snakeKing`, `snakeSkins`.
- For the main session at merge time: one line in `GAMES` (`review/grade6/index.html`) and one in `WGAMES`
  (`tools/welcome.html`); badges for the counters above if he wants them.
- Delivery: commits on branch `game/number-snake`, pushed to the school-apps repo; a note in
  `handover/notes-to-each-other/`; then «ready to merge» to the main review session. This chat never publishes.
- Local testing needs the BUILT site (`bash tools/make-site.sh`), because the quiz frame points at `../../g6/`.
  Test at 465×842 and desktop, silent, no console errors.

## 12. Arabic words the pupil reads (ALL need his OK before pupils see them)
Reused from Number Rush as already approved: the cup words, «رجوع», «سؤال من البرنامج», «ليست صحيحة هذه المرة: لا
جائزة», the pause card.

- Name: «ثعبان الأرقام». Card line: «اكبرْ بثعبانك ، وحُلَّ الأسئلة لتصير الملك!»
- Start: «ابدأ اللعب» · «أشكال الثعبان» · «أطول ثعبان لك: {n}» · «مقفل» · «مُختار» · «اختر»
- First hints: «اسحب إصبعك ليتبعه ثعبانك» · «لا تصدم رأسك بجسم ثعبان آخر!» · «اضغط للسرعة ، لكنها تُنقص طولك»
- In play: «الطول» · «الملك» · «أنت الملك!» · «انتبه! حافّة الميدان» · «أكلتَ {name}!»
- Oasis: «واحة السؤال» · «أجب لتكبر كثيرًا» · «إجابة صحيحة! كبر ثعبانك» · «ربحت: {ability}» · «استعدّ… ٣ ، ٢ ، ١»
- Abilities: «مغناطيس» · «سرعة» · «درع» · «تجميد» · «ضِعف الطعام» · «لا قدرات معك: ادخل واحة السؤال لتربح»
- Number rain: «مطر الأرقام!» · «كُلْ مضاعفات العدد ٤ فقط» · «كُلْ عوامل العدد ٢٤ فقط» · «كُلْ الأعداد الأولية فقط» ·
  «كُلْ ما يقبل القسمة على ٣ فقط» · «كُلْ الكسور الأكبر من ½ فقط» · «كُلْ الأعداد الأصغر من ⁻٥ فقط»
  - Reasons: «١٥ ليس من مضاعفات العدد ٤» · «٧ ليس من عوامل العدد ٢٤» · «٩ ليس عددًا أوليًّا» · «١٤ لا يقبل القسمة على ٣»
- Number duel: «مبارزة الأرقام!» · «العدد الأكبر يأكل الأصغر» · «عددك» · «متساويان!»
- Runaway: «الضبّ الذهبي! أمسِكه ليسألك»
- Storm: «العاصفة الرملية تقترب! الميدان يصغر»
- Second life: «فرصة ثانية» · «أجب عن سؤال واحد لتعود بنصف طولك» · «أجب» · «أنهِ الجولة»
- Round end: «انتهت الجولة» · «ترتيبك: {n} من ١٠» · «أطول طول: {n}» · «ثعابين أكلتها: {n}» · «إجابات صحيحة: {n}» ·
  «العب مرّة أخرى» · «شكل جديد!»
- Skin names: section 8. Skin conditions: «صِلْ إلى الطول ١٠٠» · «كُلْ ٥ ثعابين» · «العب ٥ جولات» · «استعمل ١٠ قدرات»
  · «كنْ الملك مرّة» · «أجب ٢٥ إجابة صحيحة»
- Rival names (nicknames only, never children's names): الصقر · البرق · النمر · العاصفة · الشهاب · الفهد · الرعد ·
  النسر · الذئب · الصاروخ

## 13. Left out of the first build on purpose (can come later)
Daily missions, chests and keys, a level bar, real players online, free pick-ups lying on the field.
(Picking number-rain rules from the pupil's weak lessons was on this list; it is built, see section 15.)

## 14. His answer (12 Dec)
"I approve of almost everything", then he added the maps (section 8b). So the name, the words of section 12 and
Claude's choices (5-minute round with the storm, the deadly edge, abilities only from answers, the dhub, nicknames,
what is left out) stand as approved. New words since then, NOT yet OK'd by him (all marked NEW in `js/words.js`):

- «الميادين» (the maps shelf) · «ميدان جديد!»
- Map names: «الصحراء» · «الواحة الخضراء» · «شاطئ البحر» · «ليل الصحراء» · «جزيرة الثلج»
- Map lines: «ميدان التعلّم» · «برك الماء تُبطئ الثعبان» · «الموج يرمي الطعام على الشاطئ» · «ظلام: ترى ما حولك فقط» ·
  «الجليد يجعل الثعبان ينزلق»
- Progress: «{a} من {b}» (as in «٣ من ١٠»; a slash could be read either way round)
- Duel result in words: «{a} أكبر من {b}» (the sign «>» would flip in right-to-left text)
- Two reasons in the number rain: «{x} ليس أكبر من ½» · «{x} ليس أصغر من {n}»
- Conditions: «كُلْ {n} ثمرة صحيحة في مطر الأرقام» · «العب في {n} أيام مختلفة» · «العب {a} جولات وأجب {b} إجابة صحيحة»

## 15. What was built, and where it differs from the design above (12 Dec 2026)

Everything in sections 2 to 8b is built. The differences, all found by the balance check (`check/bots.html`) or by
the machine checks:

- **Oases (section 4):** 2 on the field (not 3), a new one after 30 s. A right answer grows the snake by a quarter
  of its length, at least 30 and at most 90 (40 % with no cap let one good pupil run away with the round).
- **The storm (section 7):** closes the field to 55 % of its width, not to a third (at a third, even good stand-in
  pupils never finished a round alive). Once it starts, fallen computer snakes do not come back.
- **A fair start (section 3):** the pupil's shield is 5 s (computer snakes 3 s), and a shield never runs out
  while the head is still on a body. For the first 18 s of a round, and 8 s after a second life, the computer
  snakes move out of the pupil's way (`CFG.GRACE_S`). Hunters leave the pupil alone for the first minute and while
  he is shorter than 60; until the middle of the round only every other hunter goes for him.
- **Fair collisions:** everyone is judged on the same moment, then the falls happen together. If the pupil and the
  computer snake he ran into would both fall, only the computer snake falls. The pupil's head has a slightly
  smaller hit area against bodies. A head-on only counts when the heads truly meet.
- **Place at round end:** by the longest length reached if the pupil fell (so a pupil who grew big and fell in the
  last fight is not thrown to the bottom).
- **The golden dhub (5C):** runs in bursts (2.2 s) and rests (1 s), so a pupil who keeps after it catches it even
  without the speed boost. The burst and rest times are a guess.
- **Number rain rules built:** grade 6: multiples, factors, primes, divisibility, fractions bigger than a half.
  Grade 7: integers smaller than a negative number, plus divisibility, primes and multiples as revision.
  NOT built: "smaller than ½", "equal to ½", "bigger than a negative", "negative only", perfect squares.
- **Number duel values built:** grade 6: fractions (denominators 2 to 12) and decimals; grade 7: integers −12 … 12.
  NOT built: mixed numbers.
- **Weak lessons (was "later"):** built. The number rain reads the program's own counts and gives a weak lesson's
  rule more often (`CFG.WEAK_RULES`, README "Weak lessons").
- **Ability films (section 6):** built with the real rules: a small silent scene with that ability switched on,
  under it the ability's button picture and name, closed by the pupil («أكمل»). Shown when an ability is first won;
  the two starting abilities show theirs at the start of the second and third rounds (not on top of the first
  hints). `CFG.ABILITY_FILMS`.
- **Sounds (section 9):** all made in code; the program's own sound files are not used yet.
- **Back button:** also hidden inside the skins / maps shelf (`data-snake="shelf"`), which has its own back button.
- **Balance, measured** (10 rounds each, desert, grade 6, stand-in pupils): an idle snake falls in 6 to 11 s; a
  beginner is alive at 90 s in 5 of 10 rounds with length 65, never falls before 48 s, and ends about place 2;
  a good pupil is alive at 90 s in 10 of 10 and ends first; answering ends at about twice the length of only
  eating (770 against 400).

## 16. The night of 13 Dec: his notes after playing, and what was built from them

His words (close to verbatim): the second chance should bring him back "almost in the same location", pulsing
until he is real, and "your size is supposed to stay the same… you shouldn't lose anything". A question got stuck
on the screen. He wants 12 more skins with "a lot more effort": slick, deadly, beautiful, bright; black with
shining light blue ("demon-like in the dark"), black and red, black and yellow like a real snake; horns; dragon
heads. The maps were "a bad design": imagine an artist paid 100 KD, not 1 KD; "very beautiful, very interactive,
lovely, and exciting to play". Every map needs a reason to be unlocked. "If the players started to be strong,
literally OP, then let's do some sort of a bounty system"; "a boss… The boss will strictly target him until the
boss either crashes or he kills the boss somehow. It's an attack, a timer. You survive during this timer or
defeat the boss." And: one beautiful surprise he did not know about, for the morning.

Built (every one has a switch, README "Switches"):

- **The stuck question:** an old round's click listener survived; fixed.
- **Second chance:** back in the same place at the same length, pulsing (nothing touches him, he touches nothing)
  for 3 s and for as long as he lies on a body.
- **12 finer skins** (`js/skins.js`): five are the prizes of the five bosses (only the boss wears one until it is
  won), the rest are won by kings, revives, bounties and maths. No skulls, no crescents: the "demon" is named
  «وهج الليل».
- **What each map does** (`js/land.js`): oasis = a river whose current carries a snake (220 a second with it, 80
  against it; plain speed is 150) and nine bushes that hide a snake from hunters and from the boss; beach = a
  tide every 34 s that comes with a warning, slows whoever is in it, then leaves 24 pearls and a chest a question
  opens (a bigger prize than an oasis); night = dark, a right answer lights the whole field for 20 s, a star
  falls every 24 s and leaves ten star foods that everybody races to, glowing skins shine in the dark; snow = a
  frozen lake in the middle holding 30% of the food, where a snake is a quarter faster for free and turns at
  0.6 of its rate. Later maps give more length for a right answer (1, 1.15, 1.3, 1.45, 1.6).
- **The maps redrawn** (`js/maps.js`): a soft far ground for each field, a fine grain over it, landmarks (a
  Bedouin tent camp with camels, a rug with the coffee things and a fire; a well; acacias; palm groves; a
  sandcastle, umbrellas, a fishing boat that floats when the tide is in, a dhow out at sea; lanterns and glowing
  flowers; an igloo, snowmen, a fishing hole, pines), small animals that keep out of a snake's way (dhub lizards,
  crabs, butterflies, ducks on the river, penguins that slide away on their bellies), plants that shake when a
  snake brushes them, tall things the snakes pass under (they fade when the pupil is beneath), fireflies, snow
  that falls, northern lights. Dunes are long ridges, not crescents (no symbols).
- **The boss** (`CFG.BOSS`): once a round, when the pupil reaches length 110 after second 50. A 4 s warning, then
  it comes for him alone for 40 s, in the map's prize skin. Its pattern: it stalks in a ring round him (and
  sprints to catch up when he is far, so running away alone does not shake it off); it stops and aims (a red
  lane that follows him, then locks for the last half second); it dashes down the lane, armoured (a coiled snake
  is run through); then it is tired for 2.8 s (stars round its head). Each time its head meets the pupil's body
  while it is not dashing it loses one of three hearts and backs away; at the third it falls and its skin is won.
  Nothing but the pupil's body hurts it. If the time runs out he gets +40. If he falls, it leaves. No question
  (oasis or chest) opens while it is on the field.
- **The bounty** (`CFG.BOUNTY`): a snake at least 70 long and 1.5 times the second one gets a price on its head
  (20 + 0.3 of its length, at most 120) for 30 s. The hunters go for it from far, grazers from near. Whoever
  makes it fall wins the price; if nobody does it keeps it. On the pupil it comes at most once in 70 s, and never
  while the boss is after him.
- **The surprise: the falcon** (`CFG.FALCON`): a right answer calls the pupil's falcon for 45 s (another right
  answer keeps it longer). It circles over his head and every 2.2 s stoops on the best food within 430 and
  carries it back to him.

Measured with the stand-in pupils (10 rounds each, desert, everything on): an idle snake falls in 6 s; a beginner
is alive at 90 s in 5 of 10 at length 66 and never falls before 48 s; a good pupil ends first and finishes 2 to
5 rounds in 10 (6 in 10 with the boss and the bounty off). The boss on the desert: a good pupil (who steps out
of the lane and lays his body before its nose) beats it 7 times in 10, outlives it 2, falls once; one who only
eats beats it 2 in 10, outlives 4, falls 4; a beginner beats it 2 in 7, falls 5. On the snow island and the
beach a good pupil finishes about 1 round in 10.

Guesses, said plainly: every number above; the falcon's look (a saker, from general knowledge); the horned
viper's sandy colour and the krait's equal bands; how hard the later maps should be.

## 17. 13 Dec, from his phone: floating rocks, and rocks to go round

His words: "most of the rocks in the desert map look floaty… like they're barely touching the ground, if they are
even touching it. Check all the maps and get rid of any similar problem." Then: "instead of you walking on the
rock like it's not even there, let it either deform your body a little bit so it feels like you're rolling on top
of it, or let it be like an object you can roll around without it being capable of killing you."

- **Why they floated:** a rock was a lump with a pointed underside, over an oval shadow lying apart from it.
  Now (one rule for every thing that stands, `js/maps.js`): a rock has a wide flat foot on its ground line, its
  shadow starts under that foot and lies to one side, a darker line where it touches, and the ground's colour
  creeps up its base. Trunks, posts and poles (palms, acacias, pines, parasol, lantern) end in a small heap of
  the ground with shade behind it (`heap`), and a tree's shadow is joined to its foot (`treeShade`). The snowman
  sits a little into the snow. Checked on a new page, `check/props.html`.
- **Rocks are solid** (`LAND.ROCKS`; I took his second choice, and read "roll around" as "go round it"; if he
  meant a rock he can PUSH, that is not built): a head that runs into a rock is put back at its side and turned
  along it, so the snake slides round and its body wraps the rock. A rock never kills. Where the rocks are is
  now said once, in `js/land.js` (`strewAt`), for the drawing and the rules alike. Food never lies inside a rock.
  Computer snakes see rocks when they look ahead. The boss goes over them. A beach rock under the tide is not
  there. A head-on run at the biggest rock costs a quarter of a second.
- Stand-in pupils with solid rocks (10 rounds, desert): a beginner is alive at 90 s in 7 of 10 at length 97; a
  good one finishes 2 in 10 and ends about first. Much the same as before, a little harder in the oasis.

## 18. 13 Dec: a demo to watch

His words: "I cannot really open the game and play it, but I can watch the screen. So I would like for you to
sort of play it yourself as a demo… do all the possibility movements that I'm supposed to check out. And so I
watch them like a video, and I will comment upon something if I feel like something is wrong."

Built as a button in the single-file copy, "Watch the demo" (`check/demo.js`): 27 numbered steps with an English
caption each. Desert: rocks, sliding round one, circling one, a question, the falcon, a fall on purpose, the
second chance, the boss (aim, lock, dash, dizzy, hearts), the bounty. Oasis: river both ways, a bush, palms.
Beach: the tide, the sea's slowness, pearls, the chest. Night: a falling star, the lit field. Snow: the ice, the
snowman. It holds back everything that happens by itself and calls each thing when its step comes; a blue ring
round the head now and then is the demo's own safety, not a new rule. He comments by step number.

## 19. 13 Dec, after watching the demo: lizards, solid props, a real boss, bigger maps

His words, whole:

"When I try to chase the lizard, they keep kind of chasing my tail in some weird way. I look at them, they
teleport, they kind of speed up behind me in unnatural movement way. I'm not sure what's going on. And why can I
walk through the camel or almost on top of it? It makes it feel like it's a drawing. Let's make it feel real,
like the rock felt real. Same thing goes with the other props in the game. The boss is supposed to be hard enough
that you can give him a skin. If we are going to be giving out skins and we have limited ones, the bosses are
really the lifeline of our game. So they need multiple attacks, they need to be very strong, and they need to
have a time limit, and then they will just go away. Not just for our protection, for their own protection. and it
wouldn't help to, I guess, figure out some kind of a system that generates new bosses with new looks. Can the
maps be a little bit bigger? can we add a little bit more interesting things in there too?"

(I read "it wouldn't help to" as "it wouldn't hurt to": he wants a generator of new bosses with new looks.)

### What was built from it (13 Dec, the same day)

**Animals** (`js/maps.js`, switch `LAND.SHY`): each small animal now has a place and a state of its own
(home, run, watch, back, hid) and moves FROM WHERE IT IS, never jumps. A lizard suns itself a few steps from a
burrow that is drawn, and dashes down it; crabs, moths and penguins the same way with their own numbers.

**Solid props** (`js/land.js`, switch `LAND.SOLID_PROPS`): camels, fire, well, tree trunks, lantern and parasol
posts, sandcastle, boat, igloo, snowmen are rounds a head slides along, like the rocks; none kills. The tent
stays a roof to pass under (my choice).

**Boss, second version** (`js/rules.js`, the CFG.BOSS_ block; every part has its own switch):
- five moves, each shown on the ground BEFORE it happens: the dash down a red lane; three short dashes in a row;
  a fan of venom along red lines; a ring of venom all round, twice; going under the ground and coming up inside
  a red ring that follows the pupil and then stands still. `BOSS_MOVES` turns each on or off.
- each map's first boss has its own set (`BOSS_FIRST`): desert dash + burrow, oasis dash + venom fan, beach
  three dashes + venom ring, night dash + burrow + fan, snow three dashes + fan + ring.
- it can be hurt ONLY while it is dizzy (`BOSS_ONLY_DIZZY`): its hearts sit behind a grey guard the rest of
  the time. It is dizzy after a move, and for longer if its dash ran into a rock, a tree or a prop
  (`BOSS_CRASH`): luring it into a rock is the skilled way to beat it.
- its head kills only in the dash; venom costs a fifth of the pupil's length and slows him a second (rocks
  stop venom, and so does his own body); the eruption kills a head inside the ring.
- angry at half its hearts: everything a little quicker.
- its time is 60 s (`BOSS_S`); then it LEAVES (`BOSS_LEAVES`): fades and goes off the field. The other snakes
  keep out of the pupil's way while it is there (it comes for him alone).
- it is no longer than 250 (it used to be 1.6 times the pupil): what kills is what it does, not a wall of body.

**Made bosses** (`bossSpec` in rules.js, `bossLook` in skins.js, switch `CFG.BOSS_MORE`): the store counts the
bosses beaten on each map (`snake.bossN`). Boss number 0 is the map's own (its written skin). Each next one is
MADE from its number: its look from the skin parts (five builds in turn: dragon, demon, hooded, crested,
armoured; colour stepping through the map's own range; pattern, tail, lights by the number), its moves (3, then
4 of the five), its hearts (up to 7) and its speed (up to +15%). The same number is the same boss on every
device. Beating it puts its look on the shelf as «زعيم {map} {n}»; the shelf also shows the NEXT one, locked.
There is no last boss.

**Bigger field** (`CFG.R` 1500 → 1900, about 1.6 times the ground): 12 other snakes (9), 545 food (340), and
`more()` in land.js grows the count of everything that stands on a field with its area. 1500 / 9 / 340 gives
the old game back.

**More to do on a field** (my choices; each has a switch in `LAND`):
- `TREE_FOOD`: a head that bumps a tree's trunk shakes it and four pieces of food fall; the tree rests 30 s.
- `BREAKS`: clay jars (desert, night, oasis), sand towers (beach) and snowmen (snow) are solid when met slowly,
  and BREAK when a head goes into them at full speed: nine pieces of food spill, one of them worth 5; the thing
  stands again after 45 s. Jars stand by the camp and the well and in twos and threes about the field.

**What the stand-in pupils did against the FIRST boss** (10 rounds each, `check/bots.html`, bigger field):
desert: beginner 5 met it, 4 fell, 1 outlasted; eater 10 met, 6 fell, 4 outlasted; good 10 met, all 10 fell.
Oasis: beginner 8 met, all fell; eater 9 met, 2 beat it, 5 outlasted, 2 fell; good 9 met, 2 beat it, 2
outlasted, 5 fell. Most falls are the pupil's own head on the boss's BODY, not its attacks. These are crude
stand-ins, not children: the real numbers come from his pupils. The knobs: `BOSS_HEARTS`, `BOSS_TIRED_S`,
`BOSS_S`, and the 250 cap in `bossIn`.

## 20. 15 Dec, after playing build b13-1222 on his phone

His words, whole (with a screenshot: his snake's head wedged between the well and a jar beside it, the boss
dizzy with five hearts, and the speed line "60 fps · worst 17 ms · lowest 58 · desert 768×1372 b13-1222"):

"When I'm trying to pick a snake, it's not clear when I'm inside of the long menu that when I click on one, it's
not clear that I actually have picked it. So when I click on something, it just needs to show me while I'm in the
same window, the same button of choosing them, that this is now my character or not, or if I want to confirm that
this is my character or not. And it needs to be obvious that you have chosen this one, you have selected this
one, or you have chosen this one. The difference between them, it needs to be obvious visually. If you are trying
to make the map look cool by making it show that there is some kind of a hill rising or a lower parts of the map,
higher parts, lower parts with a shadow, it looks actually cool. However, it will be better if you can make the
snake show that it's actually going uphill, downhill, or something like that. I got stuck in such a position and
I couldn't get out of it. In the picture you can see it. The boss fight was amazing. I also would like to see a
demo of all the stages of the boss fight and make him actually have some stages, and whenever you're done, make
sure to upload your thing so the other PC is ready to take it from you and implement it, even if we are gonna
change it later on. As for the speed of the phone, you can do it on your own. You can literally give me a button.
When I click on it, it just teleports me from each map, and it plays a little bit of a demo in it, which will
give you the measurements of speed. I can simply you can simply read that measurements later on, or at worst
case, you can make me copy them for you."

What he asks, as a list:
1. The shelf of snakes: tapping one must show plainly, in the same window, "this is my snake" against "I am only
   looking at this one", with a clear way to confirm.
2. The hills (dunes with a lit side and a shaded side) look good; the snake should SHOW it is going up or down.
3. A bug: his head got wedged between the well and a jar and could not get out.
4. The boss fight "was amazing": give the boss real STAGES, and a demo that shows every stage.
5. When done: push, so the other PC can take it and put it in, even if it changes later.
6. Phone speed: a button that takes him through every map with a short self-played piece and measures; I read
   the numbers, or at worst he copies them.

### What was built from it (15 Dec, build b15)

1. **The shelf.** Three states told apart at a glance: MINE (thick green frame, a green tag «✓ مُختار» on the
   tile), LOOKING AT (broken purple ring, tile a little bigger), LOCKED (dark, as before). A bar that never
   leaves the bottom of the shelf shows the snake being looked at, its name, and the button: green and beating
   «اختر» to make it mine; white with a tick «✓ مُختار» once it is. Pressing it makes the tile jump and plays a
   sound. No new Arabic word: both were already there.
2. **Hills.** `land.js ridgesOf()` is now the ONE list of dunes: `maps.js` paints from it and `hillAt()` reads
   heights from it (a grid worked out once, 32 px cells), so what is seen and what is felt are the same hills.
   A snake climbing is slower (down to 0.78), one coming down faster (up to 1.22); where its body lies on a dune
   it is thicker (up to 18 %), lighter on the sunny side, darker on the shaded side. Desert and desert night
   only. Switch `LAND.HILLS`; numbers `HILL_UP`, `HILL_DOWN`, `HILL_SWELL`. The boss ignores hills.
3. **Stuck.** Cause: two solid things each turned the head towards the other, harder than any steering. Now a
   head touching two at once is turned to the open side for 0.45 s (`LAND.UNWEDGE`, `UNWEDGE_S`) and the solids
   do not turn it meanwhile; a head pressed on one thing for a second with no progress is sent away from it; a
   jar (tower, snowman) that a head is squeezed against breaks. The jars by the well were moved out so the gap
   he was caught in is gone. Check: a big snake pushed into every gap under 70 px on every map, then steered
   away: before the fix it stayed caught in 6 to 25 tries a map, after it in none.
4. **Boss stages.** Three (`CFG.BOSS_STAGES`): stage 1 one move and long rests; stage 2 all its moves, quicker
   (`BOSS_STAGE_PACE`), shorter rests (`BOSS_STAGE_GAP`), a little faster (`BOSS_STAGE_SPEED`); stage 3 quicker
   still and two moves in a row with no rest (`BOSS_STAGE_CHAIN`). A stage comes with time (`BOSS_STAGE_AT`, 20
   and 40 s) or hearts (a third, two thirds gone), whichever is first. Between stages it roars for
   `BOSS_ROAR_S` (rings of sound, white glow; it cannot be hurt and hurts nobody). Seen on it: three flames
   over its hearts lit one by one; glow red, then orange, then white-hot. One new pupil word: «المرحلة {n}».
   Balance (desert, ten rounds each, first boss): beginner met it 7 times, beat it once, fell 6; eater met 9,
   outlasted 7, fell 2; good met 9, beat 2, outlasted 3, fell 4. Kinder than before the stages (good fell 10
   of 10), because stage 1 is gentle.
5. **The boss film** (button "Watch the boss" in the single-file copy): one fight, stage by stage, every one of
   the five moves named as it happens, about two minutes. For the film only the boss gets all five moves, six
   hearts and no clock (`stageHold`, `noHurt` on the boss snake are the film's two hooks in the rules).
6. **The speed tour** (button "Measure speed"): each of the five maps in turn, 8 s of plain play and 9 s of a
   boss fight, measured frame by frame; then a box with the numbers, a Copy button, and (only on the Claude
   phone link) the numbers saved where Claude can read them. The last result is kept on the device ("Show the
   last speed results" in the Try box).
7. The Watch demo has 41 steps now (shelf, hills, the tight gap are new).
8. **His phone's numbers (15 Dec, build b15-0850, screen 384x686, canvas 768x1372):** 60 fps average on every
   map, lowest second 60, worst frame 17 ms, no slow frames, in plain play and in the boss fight alike. The
   bigger field, the hills and the stages cost nothing he can see. No speed work is needed.

## 21. His words, 15 Dec (later): a special for each map's boss, and "always upload"

"Make sure whatever you have right now is uploaded first. Only then we can go for the next step and give each
maps boss its own stage. I mean, each stage its own special boss."

"Always upload. The user is about to hit its limit. Always upload before the limit goes in. Everything needs to
be working, even if the Claude app is not working." … "This goes for every chat."

How I read it (my reading, say if wrong): each map's boss gets a move of its own that no other boss has, used in
its last stage, so the five fights feel different. And: every finished piece is pushed at once.

Plan (each pushed as it is finished; switch `CFG.BOSS_SPECIALS`, table `CFG.BOSS_SPECIAL`):
- desert: the sand whirl (pulls him in towards the boss; boost out of it)
- oasis: the spinning spray (two arms of venom turning round it)
- beach: the wave (a wall of venom with one gap, then a second wall with the gap elsewhere)
- desert night: falling stars (rings on the ground, a star lands in each)
- snow: the frost breath (a wide fan that freezes instead of biting, then it dashes)


## 22. His words, 15 Dec (after switching to Opus): boss powers for the pupil, clear hits, Titans, rare skins

His phone speed test of build b15-1010: 60 fps on all five maps, plain and with the boss; worst frame 17 ms; no
slow frames.

On the bosses: "maybe the player maybe can have their abilities … after maybe they beat something … So maybe we
can lock the abilities of the bosses behind a giant exam, which we already have. You just need to … give the
player the chance of unlocking the abilities of the bosses and using it on other snakes."

On hits: "when I'm playing and being fought with the boss, I'm not sure exactly which part of my body that I should
protect … when the boss does the spray attack … is it okay if it hits my body? … we need to kind of show the impact
of being hit a little bit more clear … The damage needs to be obvious if there is any."

(mid-turn) "we might have another game mode … something Titans, like Game of the Titans … where the difference in
sizes can vary in an absurd way. Like you can have a snake and a worm" … "what usually gets players to actually
get the skins is that they want something … not similar to any other player … if they see that their skin is …
used all over the place … I'm not sure if this is my body or his body … feels like I'm not valuable … So the
expensive skins will also be rare showing up, depending on how expensive they are … And also, expensive skins are
sort of really smart in their movement, and way smarter than the cheap ones … smart and maneuver and be
aggressive … depending on how smart, how expensive they are."

How I read it and what I decided (say if wrong):
1. **The rule stays, it is only shown**: the HEAD is the only weak spot; the body is armour. Venom that hits the
   body is stopped (a grey spark and a little shield). Venom on the head: a red flash at the screen edges, the
   head blinks red, the screen shakes, the phone buzzes, and a big «−N» shows what was lost. In the boss fight a
   ring beats round his head, and the boss banner says it in words.
2. **Boss powers** («قوى الزعماء»): beating a map's boss opens that boss's power for an exam («اختبار القوّة»):
   five questions from the program in a row, four right wins the power for good. A won power is chosen on its own
   shelf and is a button in play: one use each round, and each right answer at an oasis gives one more (at most
   two). The powers act on the computer snakes (the boss shrugs them off: only his body beats it).
3. Rare skins among the computer snakes, and smarter ones in dearer skins.
4. Titans: a later mode (written down, not built this round).

## 23. His words, 15 Dec (later): rare skins, clever snakes, the growth effect, a power shown alive

"Yes, you should absolutely start. And as usual, if there is anything that's been already made, let's just use it
somewhere … I don't want a skin to be made and then we don't reuse it. Just leave it in the folder like that. I
want everything to be used. I want my effort to be counted correctly."

"one of the words in Arabic might sound a little bit wrong … Whenever he finishes a question … it kind of tells him
your snake is bigger … even in English it doesn't sound right. So let's just figure out another word, or just have
I guess a growth effect, like a mushroom in a Mario Kart, sort of a growth effect and sound … if you can find
something already existing that fits whatever is needed, fit it. If it doesn't, it's okay. I'm gonna fit it in the
other game, in the other PC."

"If he wins one of the abilities of the boss snakes after solving a problem … the ability itself should be
introduced in a very special way because it's special … So the ability sort of needs to look like a live thing,
needs to look like a GIF. You know, it has an animation."

What I built (say if wrong):
1. **Rare dear skins** (`CFG.SKIN_RARITY`, `CFG.SKIN_ODDS`): each skin has a step of dearness (`SKIN_TIER` in
   `rules.js`: plain, fine, rare, the dragon), following how hard it is to win. The computer snakes are dressed by
   weighted chance: per snake about 61% plain, 30% fine, 8% rare, 0.4% dragon. A rare one shows in about two
   rounds of three; the dragon in about one round of twenty. Every skin still shows up somewhere (none is left
   unused); his own skin is never on a computer snake.
2. **Dearer skin, cleverer snake** (`CFG.SMART_SKINS`, `rules.js smarten`, `bots.js`): faster reactions, truer aim,
   fewer wrong reads in the number events, sees danger and food further off; rare and dragon skins are hunters
   that cut further ahead and close round the side the prey turns to, but eat first while small. Measured on 14
   headless desert rounds (2 minutes each): kills per snake rise with dearness (0.6, 0.8, 1.0, 1.3) and they die
   no more than the plain ones. The fair-start rules for the pupil stay.
3. **The growth effect** (`CFG.GROW_FX`): «إجابة صحيحة! كبر ثعبانك» is now just «إجابة صحيحة!». A right answer
   that makes him longer (oasis, chest, runaway) makes his snake swell three times, each smaller, in a gold glow,
   with a new rising sound of three swells (`sound.js grow`, made in code like every other sound). The other PC
   can swap in a recorded sound if he wants.
4. **A won power shown alive** (`js/film.js`, `main.js powerReveal`): passing a power's exam opens a full screen
   with gold rays turning, the power's icon popping in, its name, and a little live world on the land of the boss
   it came from where his snake (in his own skin) uses the power again and again on four computer snakes, with the
   gold «−N» over the heads it catches. Fanfare and buzz. A won power's card has a ▶ to watch it again. It reuses
   the idea of the ability films that were already in the game.
5. Reuse: the "dear" ranking reuses the existing skin order; the film reuses the real rules, map drawing and
   power code; the sound reuses the game's own tone maker. Nothing new was drawn that sits unused.

## 24. His words, 15 Dec (later still): one thing at a time

"What does the eagle do when he keeps following me? I'm not sure. And make sure the students get to see what is
happening instead of pop-ups covering the background. If there is an animation of the snake growing, the student
needs to be seeing it, not the pop-ups of the rewards, everything on top of each other. That doesn't work. Make
everything like have its own time … Nothing shows up on top of each other. It needs to look like it's organized,
like a high quality thing. And they look kind of attractive too. And after you have done uploading, as usual,
start with the titles."

What I built (`CFG.ONE_AT_A_TIME`, `CFG.REWARD_CARD_S`):
1. After a right answer his snake swells first, with nothing over it but its «+N». Then each reward gets a card of
   its own for 1.5 s (a big picture over the words, gold frame, popping in): the ability won, one more use of his
   boss power, the night lit up, the falcon. Then the 3-2-1. The words «إجابة صحيحة!» are not shown when the
   swell plays (the swell says it); they still show when the swell is switched off.
2. In play, messages wait in a line and show one at a time with a short breath between; a warning goes to the front;
   a common message that waited over 6 s is dropped as old news.
3. The 3-2-1 now stands above his snake, not on it.
4. The falcon (his question): it is a reward. A right answer calls it for 45 s (more right answers keep it longer);
   it circles over his head and every 2 s dives for the best food near him and brings it to him. Its card now has
   its own moment, so it is read.

## 25. Titans, first playable step (15 Dec, "start with the titles" = the Titans mode of section 22)

His idea (section 22): "another game mode … something Titans … where the difference in sizes can vary in an
absurd way. Like you can have a snake and a worm".

What I built (`CFG.TITANS` and its numbers in `js/rules.js`; say if wrong):
1. An orange button «العمالقة» under «قوى الزعماء» on the start screen (a tiny worm beside a fat, breathing
   giant), with the line «دودةٌ وعمالقة في ميدانٍ واحد!». It plays from the same play time.
2. The twelve computer snakes start at twelve sizes from a worm to a giant: 6, 8, 12, 18, 30, 50, 90, 160, 320,
   650, 1300, 2600 (`TITAN_SIZES`, shuffled). A fallen one comes back at another of those sizes.
3. Past length 150 a snake grows THICK fast (`TITAN_THICK`), and longer more slowly (`TITAN_LONG`): the 2600 giant
   is about 9 times as wide as a worm and fills half a phone screen. Lengths may pass 999 here (up to 4000).
4. The pupil starts as a worm, put in the clearest spot, away from every giant's body.
5. No boss in this mode. Questions, abilities, the falcon, his boss power and the number events work as usual.
6. Measured: 72 frames a second on this PC with the giants in view. Not yet on his phone.
Next steps, if he likes it: what a worm can do that a giant cannot (slip through gaps, turn tighter), a giant's
own sound and ground shake, and a fair Titans score board.


## 26. The climb: from a worm to a giant (15 Dec, his words)

"Yes, you should probably build these things. The giant, we can even, it's like the giants mode is supposed to be
you're kind of starting as a worm, and you are crawling up to become, I guess, eventually one of these giants."

Built (every part has its own switch at the top of `js/rules.js`):
1. The climb (`TITAN_CLIMB`): the field's small food is worth √(length ÷ 40) times more to the pupil (at least 1),
   and a right answer gives a quarter of his length with no top. Measured with a stand-in pupil (8 headless rounds,
   one second chance): everyone reached «ثعبان», most reached «عملاق», 2 of 8 reached «ملك العمالقة».
2. Worm against giant (`TITAN_MOVES`): under 150 a snake turns 1.35 times sharper and goes 1.12 times quicker; above
   150 it slows down to 0.68 at full size (a giant already turned slowly).
3. Size rules (`TITAN_SIZE_RULES`, when one snake is 3 times as wide as the other): a giant's BODY is a wall, and the
   small snake slides along it instead of falling; only a giant's HEAD swallows a small snake. This is the worm's
   "slip past": it can brush along a giant, and only the mouth is danger. Once he is a giant he swallows worms.
   (Before this, the stand-in pupil fell in Titans almost twice as fast as in a normal round, mostly on giants'
   bodies; after it, rounds last about as long as normal ones.)
4. Ranks (`TITAN_RANKS`): «دودة» → «ثعبان صغير» (40) → «ثعبان» (150) → «أفعى كبيرة» (400) → «عملاق» (1000) →
   «ملك العمالقة» (2500). Each new rank: the gold swell, a bright chord, and its own card «صرتَ {rank}!».
5. A giant near (much wider than him, closer than 700): the screen shakes a little and the ground rumbles (made in
   code), at most every 5 seconds; the words «عملاقٌ قريب!» only the first time in a round, as a red card.
6. Watch demo: the Titans step now shows the climb (steps 56 to 58 of 58).

Not done: real gaps between rocks that only small snakes fit through (the wall rule gives the same feel with no
new map work); a Titans score board.

## 27. Smarter Titans snakes, the rank board, and two clear answers (15 Dec, his words)

"Yes, you can build that." (the smarter Titans snakes and the rank score board), and he asked for a clear answer on
what the falcon does and how to catch the lizards.

Built:
1. `TITAN_BOTS`: giants hunt the small snakes' heads; a small snake runs along a giant's body to its tail when the
   head comes, and fears only the head. Only "hunter" giants go for the pupil, after 30 s, when he is at least 40
   long and within 420 px (a first, harsher version shortened the stand-in pupil's rounds too much).
2. `TITAN_OWN_BEST`: a Titans round keeps its own records (best rank, longest) and does not open the normal skins.
   The end card shows the ladder of six ranks: this round's lit, the top one gold, the best ever ★, «رتبة جديدة!»
   when it is a new best. The Titans button shows «أفضل رتبة: …».

The answers given to him (also in TECHNICAL.md §9):
- The falcon: called by a right answer for 45 s; circles over him and every 2.2 s brings him the best food within
  430 px. It never fights.
- The lizards by the burrows are scenery and cannot be caught (they run at 300, faster than a boost). The one that
  can be caught is the golden dhub event: boost after it or catch it in its 1-second rests; it gives a question
  worth +60.

## 28. The golden dhub's hint (15 Dec, his words: "Yes, add the hint")

His first 3 golden dhubs (`CFG.DHUB_HINT`, 0 = off) show under the banner «الضبّ الذهبي! أمسِكه ليسألك» the line
«أسرِعْ خلفه ، أو أمسِكه حين يقف ليرتاح!» (boost after it, or catch it when it stops to rest). Counted in
`snake.dhubSeen`. New words waiting for his OK.

## 29. The help menu, and lizards that can be eaten (15 Dec, his words)

"We would like to have kind of a help menu which has an explanation of almost everything … how the hell should I eat
that lizard? … how to protect myself … how to attack, how to get abilities … the barrier of the world kills you, or
the barrier shrinks or doesn't shrink … how to unlock skins, how to beat bosses, how to avoid that attack … like,
everything." And: "I assumed that now the lizard is capable of being eaten … obviously not going to be the same as
the golden one … There is a method to it."

He also asked again what the falcon does and why it puts «+١» on his head: it brings him food; «+١» is the food it
dropped in his mouth. It never eats him (now also in the help, section «الصقر»).

Built:
1. `LAND.CATCH_LIZARDS`: the method is: come at a lizard from its burrow's side (else it dives in), boost after it
   (it runs 300 for 1.6 s, then tires for 3 s at 110), touch it with the head: +8 (× the map's growth). The freeze
   ability stops lizards within 650 for 4 s. A new one comes out after 30 s.
2. `CFG.HELP`: «مساعدة» on the start screen and the pause card opens «كيف ألعب؟»: 8 sections (basics, questions and
   abilities, the falcon, lizards and animals, number events, the boss and powers, skins and maps, Titans), 49
   questions with answers, and a search box. All its words wait for his OK.

## 30. The falcon as a helper you can see (15 Dec, his words)

"It feels more like it's attacking me… picking on my head." He wanted the grabbing and dropping clearly animated,
and: "a clear indicator of what he is as a helper will be simply if he lands on top of you, stands on top of you
while you are walking around, and maybe if you get close to someone, he will start attacking them rapidly… until
he kills them, and then go back and land on top of you with a very long cooldown… including helping you collect."

Built (`CFG.FALCON_PERCH`, `CFG.FALCON_HUNT`, numbers in `TECHNICAL.md` §9):
1. It lands on his head and rides there, wings folded, a gold ring round it.
2. Every 3 s it flies to food, hovers and grabs it (the food glows in its talons), flies back over him and lets go:
   the food falls into his mouth, «+N», and it lands again.
3. A computer snake shorter than him (at most 160) within 300: it strikes its head every 0.3 s (10% of its length
   each) until it falls (his kill), at most 6 s; then lands on him and rests 30 s.
4. Help section «الصقر» rewritten (one new question: does it attack snakes?), reward card says «ويصطاد الصغار».
   Words wait for his OK.
Guess: 30 s rest, 160 limit, 10% per strike. Tell me if it is too strong or too weak.

## 31. The polish (15 Dec, his words)

"The interface looks quite dull… make it feel a little bit more live, more inviting. And the cards, the icons,
they are really, really dull. And the maps themselves… doesn't look professional… like a kid made it as a school
project. We need it to look like it's something is worthy of selling. In other words, polish it."

Built (`CFG.POLISH`, all of it off with one switch; details in `TECHNICAL.md` §9):
1. A real rounded Arabic game font (Baloo Bhaijaan 2), kept in the game's folder: the game had named it but never
   loaded it, so phones showed plain system letters.
2. Start screen: evening sky, drifting light motes, gold title, glossy play button with a light sweep, framed shelf
   cards, shinier powers and Titans cards.
3. Icons: drawn round badges for the boss powers, the falcon, the light and the warning (emoji before).
4. In a round: glass panels for the rank board (gold, silver, bronze places), the length and the buttons; warm cards
   with a gold halo.
5. Maps: food as glowing beads; soft sunlight and darker screen edges for depth.
Not done yet (next round, if he wants): new ground textures and props per map, and a sharper snake look.


## 32. Rocks under a big snake, a report button in the questions, double the oasis reward (15 Dec night, his words)

His words (relayed by the main review session): «عندما يصل الثعبان إلى حجم معين لا تؤثر فيه الصخور… فأنا كبير عليها»,
and "When you cannot safely pass between them, it's easier and simpler to just walk over them, because you're big
enough." Then, about reports: "everything must be reportable … inside a game solving the questions that give me
superpowers I can't find the report button." Then, to this chat: «لنجعل واحات الأسئلة تزيد وتكافئ الطالب بشكل ضعف
الوضع الحالي» (typed by voice as «واحد الأسئلة»: read as the question oases).

Built:
1. **A big snake goes over the rocks** (`CFG.ROCK_OVER`, 400). Under that length nothing changes: the head slides
   round a rock. From 400 on the snake glides straight over the rocks and is drawn on top of them, with a little
   swell and light and shade where its body crosses one (the "rolling on top of it" he first asked for on 13 Dec,
   §17). The things that stand (camels, the well, trees, jars, posts, the boat, the igloo, snowmen) stay solid at
   every size. The computer snakes use the same rule. The boss keeps its own (its dash still crashes into rocks).
   Why 400: the body is then 54 px wide (58 with its outline), wider than the small and middle rocks (drawn 40
   and 56 px wide) and nearly as wide as the biggest (72), and a snake of 400 turns at half the speed of a small
   one, which is when a rock's push became more than it could steer back. Help answer «هل الصخور والأشجار
   تؤذيني؟» says it (waits for his OK).
2. **«⚑ إبلاغ» in every question of the game** (`js/report.js`): the oasis question, the chest, the second chance,
   the golden dhub and each question of the power exam. A small red-edged button at the end of the question's bar
   opens a small sheet: what kind of problem (five of the program's own choices, optional), a comment (optional),
   and «📨 أرسل البلاغ إلى المعلّم». It goes to his sheet like the program's reports, as a row «⚑ بلاغ عن خطأ»
   saying the game, the screen (which power, which question of five), the lesson, the question, what the pupil
   wrote, the result, the device, the screen size and the time; no name. A notice says «✓ وصل بلاغك إلى المعلّم».
   The question waits while the sheet is open, so a pupil who was just marked wrong can still report it. One that
   cannot go (no internet) is kept and sent by itself later. Every word is the program's, already approved there.
3. **Double the oasis reward** (`CFG.QUIZ_GROW`, 2): a right answer at an oasis now grows the snake by half its
   length (at least 60, at most 180, times the map's bonus) instead of a quarter (30 to 90). The beach chest is
   doubled too (it must stay worth more than an oasis); the golden dhub (+60) is not an oasis and is unchanged.
   In Titans a right answer now gives half his length with no top. Two help answers say the new numbers (wait
   for his OK).

Measured (stand-in pupils, desert, 6 rounds each, before → after): beginner length at 90 s 61 → 106, longest
154 → 439, place 4 → 3.2; good pupil longest 606 → 790. The rock rule alone changed nothing for beginners (they
rarely reach 400) and let good pupils grow a little longer (606 → 652). Guesses: 400 and the double are his to
tune; both are one number.

## 33. No buttons on top of each other, none twice (15 Dec night, his words)

"Make sure there is no buttons on top of each other or unnecessary repeated buttons." Fixed: the ability row no
longer runs under the speed button (it wraps into two rows on a phone); the speed button has its own picture (two
chevrons) instead of the «سرعة» ability's lightning; the shelves keep one «اختر» button (the bottom bar). Checked on
every screen at phone, phone-landscape and laptop sizes.

## 34. The teacher plays without limit; notices out of the way on a phone on its side (16 Dec, his words)

«وضع العمالقة لا يفتح لي مع أنني معلم إلا عندما يكون لدي وقت للعب… إذا علم أنني معلم فلا تجعله يحد وقتي.» Done: on the
teacher's device (the program's teacher sign-in is there) the game never counts play time, whatever the «♾️» switch
in the program says.

«العبارة التي تشجعك على أن تمسكه عندما تكون الشاشة في وضع العرضي تغطي على أغلب الشاشة… جميع الإشعارات بشكل عام
تغطي بشكل كبير عندما تكون الشاشة في وضع العرض.» Done: on a phone on its side the event banner (the golden dhub and
its hint, the rain, the duel, the boss) is a slim strip at the top, and the messages and reward cards are smaller
and low, so the middle of the screen, where his snake is, stays clear. The phone held upright is as before.

## 35. Notices out of the way on every device; the falcon guards and grows stronger; tighter turns (16 Dec, his words)

"All the pop-ups are sort of filling up the screen… you're kind of playing while you're trying to see behind it…
especially when the phone is sideways… even if it's not sideways, why is it always like that? Fix it for both cases…
for any type of device." Done: everything that tells him something during a round (the event, the bounty, rewards,
warnings, messages) is in one small column at the top edge, slim and short; on a phone on its side the event is one
line under the clock and the messages stand at the left under the rank board. The middle of the screen, where his
snake is, is never covered. (Cards that pause the game, like the pause card or the second chance, stay as they were.)

"Whenever there is a bounty on your head, snakes around you start to attack you… the eagle will defend you from an
incoming attack… the one that gets attacked gets deterred… the eagle's attack grows gradually stronger the more you
solve the questions." Done (`CFG.FALCON_GUARD`): a snake coming for him is struck by his falcon whatever its size, and
runs from him for a while; each right answer of the round makes the falcon stronger (harder strikes, guards from
further, frightens longer, hunts bigger snakes, rests less), shown as gold beads round its ring. Help: «هل يهاجم الصقر
الثعابين؟» changed, «هل يقوى الصقر؟» added (both wait for his OK).

"Turning… they're leaving a bigger gap than I would like… make the turning angle super close." Done (`CFG.TURN`): a
snake now turns round in about half the circle it needed, so a U-turn lays its body almost against itself. The same for
the computer snakes; the boss keeps its old turning.

## 36. Two modes: «العمالقة» (Giants) and «الكبير يأكل الصغير» (Big eats small) (16 Dec, his words)

His understanding of the old Titans mode, checked against the code: right in spirit, with one detail. Only when one snake
is at least three times as wide as the other: the big one's HEAD swallows the small one if it touches any part of it,
and the small one hitting the big one's body does not die (it slides along it, like a wall). Between snakes of similar
size the usual rules hold. It also starts him as a worm among computer snakes of every size (6 to 2600), has no boss,
has ranks from «دودة» to «ملك العمالقة», and its own records. He: "this would have a better name… big eats small"; and
"a mode called Giants… exactly the same game, however we are allowed to grow absurdly big".

Built: the old mode is renamed «الكبير يأكل الصغير», unchanged inside (its records kept). The new «العمالقة» is the
normal game exactly, with the length cap raised from 999 to 6000, every right answer worth half his length however long
he is, and from 999 on the snake grows wide like a giant. His longest Giants snake is shown on its button. Words wait for
his OK: «الكبير يأكل الصغير»، «العمالقة» with «اللعبة نفسها ، لكن طولك بلا حدود!» and «أطول عملاق لك: {n}», and two help
answers for the new mode.
