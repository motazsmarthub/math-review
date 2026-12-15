// EVERY word the pupil reads is here, so the teacher can check them in one place (DESIGN.md section 12).
// Words marked NEW were added after his approval of 12 Dec and still wait for his OK.

export const W = {
  title: 'ثعبان الأرقام',
  sub: 'اكبرْ بثعبانك ، وحُلَّ الأسئلة لتصير الملك!',
  play: 'ابدأ اللعب',
  skins: 'أشكال الثعبان',
  // NEW
  maps: 'الميادين',
  best: 'أطول ثعبان لك: {n}',
  // NEW: how far the pupil has come, «٣ من ١٠» (a slash could be read either way round)
  of: '{a} من {b}',
  locked: 'مقفل',
  chosen: 'مُختار',
  choose: 'اختر',
  close: 'رجوع',

  // The cup (Number Rush's approved words)
  cupLabel: 'وقت اللعب',
  cupUnlimited: 'بلا حدود',
  cupEmpty: 'اشحن كأسك: حلّ أسئلة في البرنامج',
  cupToProgram: 'إلى البرنامج',
  minLess: 'أقل من دقيقة',
  minOne: 'دقيقة واحدة',
  minTwo: 'دقيقتان',
  minFew: '{n} دقائق',
  minMany: '{n} دقيقة',

  // First hints
  hintSteer: 'اسحب إصبعك ليتبعه ثعبانك',
  hintBody: 'لا تصدم رأسك بجسم ثعبان آخر!',
  hintBoost: 'اضغط للسرعة ، لكنها تُنقص طولك',

  // In play
  length: 'الطول',
  king: 'الملك',
  youKing: 'أنت الملك!',
  edge: 'انتبه! حافّة الميدان',
  ate: 'أكلتَ {name}!',
  you: 'أنت',

  // Question oasis
  oasis: 'واحة السؤال',
  oasisGo: 'أجب لتكبر كثيرًا',
  quizTitle: 'سؤال من البرنامج',
  // (15 Dec: «كبر ثعبانك» sounded wrong to him; the growth is now shown and heard, CFG.GROW_FX)
  right: 'إجابة صحيحة!',
  won: 'ربحت: {ability}',
  wrong: 'ليست صحيحة هذه المرة: لا جائزة',
  ready: 'استعدّ…',

  // Abilities
  ab: { magnet: 'مغناطيس', turbo: 'سرعة', shield: 'درع', freeze: 'تجميد', double: 'ضِعف الطعام' },
  noAbilities: 'لا قدرات معك: ادخل واحة السؤال لتربح',

  // Number rain
  rain: 'مطر الأرقام!',
  rainMul: 'كُلْ مضاعفات العدد {n} فقط',
  rainFac: 'كُلْ عوامل العدد {n} فقط',
  rainPrime: 'كُلْ الأعداد الأولية فقط',
  rainDiv: 'كُلْ ما يقبل القسمة على {n} فقط',
  rainBigHalf: 'كُلْ الكسور الأكبر من ½ فقط',
  rainLess: 'كُلْ الأعداد الأصغر من {n} فقط',
  whyMul: '{x} ليس من مضاعفات العدد {n}',
  whyFac: '{x} ليس من عوامل العدد {n}',
  whyPrime: '{x} ليس عددًا أوليًّا',
  whyDiv: '{x} لا يقبل القسمة على {n}',
  // NEW (the two reasons below were not in the approved list)
  whyBigHalf: '{x} ليس أكبر من ½',
  whyLess: '{x} ليس أصغر من {n}',

  // Number duel
  duel: 'مبارزة الأرقام!',
  duelRule: 'العدد الأكبر يأكل الأصغر',
  yourNumber: 'عددك',
  equal: 'متساويان!',
  // NEW (in words instead of the sign «>», which right-to-left text would flip)
  bigger: '{a} أكبر من {b}',

  // The golden runaway
  runaway: 'الضبّ الذهبي! أمسِكه ليسألك',

  // The storm
  storm: 'العاصفة الرملية تقترب! الميدان يصغر',

  // NEW (13 Dec): what each map does
  // NEW (13 Dec): the boss of the map, and the bounty
  bossName: 'الزعيم',
  bossWarn: 'الزعيم قادم إليك!',
  bossRun: 'الزعيم يطاردك!',
  bossRule: 'اصمدْ ، أو اجعله يصطدم بجسمك {n} مرّات',
  bossWin: 'هزمتَ الزعيم!',
  bossSkin: 'ربحتَ شكله: {skin}',
  // NEW (15 Dec): the fight has three stages; this is told when the next one begins
  bossStage: 'المرحلة {n}',
  // (DESIGN §22: the head is the weak spot, the body is armour; said when the boss comes)
  bossGuard: 'احمِ رأسك! جسمك درعٌ يصدّ السمّ',
  // the bosses' powers, won in an exam (DESIGN §22)
  powers: 'قوى الزعماء',
  pw: { whirl: 'الإعصار', spiral: 'الرشّ الدوّار', wave: 'الموجة', stars: 'النجوم الساقطة', frost: 'نفَس الصقيع' },
  pwSay: {
    whirl: 'يسحب الثعابين القريبة إلى جسمك ، ويجذب الطعام',
    spiral: 'سمٌّ يدور حولك ويعضّ رؤوس الثعابين',
    wave: 'جدارٌ من السمّ أمامك',
    stars: 'نجومٌ تسقط على أقرب الثعابين',
    frost: 'نفَسٌ باردٌ يُبطئ الثعابين أمامك',
  },
  powerLocked: 'اهزم زعيم {map} أوّلًا',
  powerExam: 'اختبار القوّة',
  examRule: '{n} أسئلة ، أجب عن {k} منها إجابةً صحيحة لتربح القوّة',
  examStart: 'ابدأ الاختبار',
  examQ: 'السؤال {a} من {b}',
  examWin: 'نجحت! ربحت قوّة «{power}»',
  examFail: '{a} من {b} … تحتاج {k}. حاول مرّة أخرى',
  powerWon: 'قوّة مربوحة',
  powerNone: 'لا قوّة بعد: اهزم زعيمًا ، ثم انجح في اختبار قوّته',
  // NEW (13 Dec): the name of a made boss's skin, e.g. «زعيم الصحراء ٢»
  bossMade: 'زعيم {map} {n}',
  bossSurvive: 'نجوتَ من الزعيم!',
  bountyOn: 'مكافأة على رأس {name}! أسقِطه لتربحها',
  bountyMe: 'على رأسك مكافأة! الكلّ يطاردك',
  bountyWon: 'ربحتَ المكافأة!',
  bountyKept: 'نجوتَ ، والمكافأة لك!',
  // NEW (13 Dec): the falcon a right answer calls
  falconCome: 'صقرك معك الآن! يجلب لك الطعام',
  tideWarn: 'المدّ قادم! ابتعد عن البحر',
  tidePearls: 'البحر ترك لآلئ على الشاطئ!',
  starFalls: 'نجمة تسقط! اسبق الجميع إليها',
  lit: 'أضأتَ الميدان كلّه!',

  // Second life
  second: 'فرصة ثانية',
  // NEW (his note, 13 Dec: the second chance brings the snake back whole, in the same place)
  secondText: 'أجب عن سؤال واحد لتعود بطولك كاملاً',
  answer: 'أجب',
  endRound: 'أنهِ الجولة',

  // Round end
  over: 'انتهت الجولة',
  place: 'ترتيبك: {n} من ١٠',
  longest: 'أطول طول: {n}',
  eaten: 'ثعابين أكلتها: {n}',
  rights: 'إجابات صحيحة: {n}',
  again: 'العب مرّة أخرى',
  newSkin: 'شكل جديد!',
  // NEW
  newMap: 'ميدان جديد!',

  // Pause (Number Rush's approved words)
  paused: 'إيقاف مؤقت',
  pausedText: 'اللعبة متوقفة مؤقتاً. خذ وقتك، وأكمل متى شئت.',
  resume: 'أكمل',
  exit: 'خروج',

  skin: {
    sand: 'الرملي',
    striped: 'المخطّط',
    spotted: 'المرقّط',
    coral: 'المرجاني',
    emerald: 'الزمرّدي',
    ice: 'الثلجي',
    fire: 'الناري',
    bolt: 'البرق',
    rainbow: 'قوس قزح',
    gold: 'الذهبي',
    diamond: 'الألماسي',
    galaxy: 'المجرّة',
    // NEW (13 Dec): the finer twelve. («وهج الليل» is the black one with the shining light blue.)
    hornedviper: 'الأفعى المقرّنة',
    cobra: 'الكوبرا',
    seasnake: 'أفعى البحر',
    demon: 'وهج الليل',
    icedragon: 'تنّين الجليد',
    krait: 'المطوَّق',
    lava: 'البركاني',
    phoenix: 'العنقاء',
    neon: 'النيون',
    peacock: 'الطاووس',
    crystal: 'البلّوري',
    dragon: 'التنّين',
  },
  // Conditions: {n} is the target, shown with a progress count beside it.
  cond: {
    start: 'معك من البداية',
    length: 'صِلْ إلى الطول {n}',
    kills: 'كُلْ {n} ثعابين',
    killsMany: 'كُلْ {n} ثعبانًا',
    rounds: 'العب {n} جولات',
    used: 'استعمل {n} قدرات',
    king: 'كنْ الملك مرّة',
    rights: 'أجب {n} إجابة صحيحة',
    // NEW (the galaxy skin and the maps)
    events: 'كُلْ {n} ثمرة صحيحة في مطر الأرقام',
    days: 'العب في {n} أيام مختلفة',
    roundsRights: 'العب {a} جولات وأجب {b} إجابة صحيحة',
    // NEW (13 Dec): what opens the finer skins
    boss: 'اهزم الزعيم في {map}',
    // NEW (13 Dec): the made bosses. {n} = which boss of the map it is (the second, third …), as a number.
    bossNext: 'اهزم الزعيم رقم {n} في {map}',
    kingMany: 'كنْ الملك {n} مرّات',
    revives: 'عُدْ بفرصة ثانية {n} مرّات',
    bounties: 'اربح {n} مكافآت',
  },
  // NEW: the maps and their one-line twists
  map: {
    desert: 'الصحراء',
    oasis: 'الواحة الخضراء',
    beach: 'شاطئ البحر',
    night: 'ليل الصحراء',
    snow: 'جزيرة الثلج',
  },
  mapTwist: {
    desert: 'ميدان التعلّم',
    // NEW (13 Dec): the four lines below changed with the maps
    oasis: 'نهر يحملك مع تيّاره ، وشجيرات تخفيك',
    beach: 'المدّ يملأ الشاطئ ثم يترك لآلئ وكنزًا',
    night: 'ظلام ونجوم تسقط: إجابتك تضيء الميدان',
    snow: 'بحيرة متجمّدة: سرعة أكبر وانعطاف أصعب',
  },

  // Rival nicknames (never children's names)
  rivals: ['الصقر', 'البرق', 'النمر', 'العاصفة', 'الشهاب', 'الفهد', 'الرعد', 'النسر', 'الذئب', 'الصاروخ', 'الإعصار', 'الليث'],
};

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** 125 → «١٢٥». */
export const ar = (n) => String(n).replace(/\d/g, (c) => AR_DIGITS[c]);
/** A whole number the way the book writes it: negatives with the raised minus, «⁻١٥». */
export const arInt = (n) => (n < 0 ? `⁻${ar(-n)}` : ar(n));
/** A decimal with the book's mark: 0.6 → «٠,٦». */
export const arDec = (x) => ar(String(x).replace('.', ','));
/** Fill {n}, {name}… in a line. */
export const fill = (line, vals) => line.replace(/\{(\w+)\}/g, (m, k) => (k in vals ? vals[k] : m));

/** «١٢ دقيقة» for the cup. */
export function minutesText(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return W.minLess;
  if (m === 1) return W.minOne;
  if (m === 2) return W.minTwo;
  return fill(m <= 10 ? W.minFew : W.minMany, { n: ar(m) });
}
