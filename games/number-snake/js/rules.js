// THE RULES of Number Snake: a world that can be stepped with no screen at all (the balance check runs it bare).
// Every snake, the pupil's too, is steered through the same door: s.ta (the angle it wants) and s.boost.
// What happened in a step is left in world.notes for the screen (sounds, floating words, the question frame).
import { rainRule, dealCards, newCard } from './maths.js';
import { think } from './bots.js';
import { LAND, makeLand, riverAt, bushAt, shoreY, inSea, onIce, lakeEdge, landFree, rockSlide, offRock, rockAt, more, hillAt } from './land.js';

export const CFG = {
  // the field's radius. 1900 since 13 Dec (his note: «can the maps be a little bit bigger?»); it was 1500.
  // Everything on a field is placed by shares of R, and what stands on it grows in number with its area
  // (`more` in land.js), so putting 1500 back here (with BOTS 9, FOOD 340) gives the old, smaller game.
  R: 1900,
  ROUND: 300,
  STORM: 60,
  SPEED: 150,
  BOOST: 1.7,
  SEG: 6,
  START: 10,
  MAXLEN: 999,
  // (9 and 340 on the old field: the same crowd and the same food to the square step on the bigger one)
  BOTS: 12,
  FOOD: 545,
  CELL: 150,
  OASES: 2,
  OASIS_R: 70,
  OASIS_WAIT: 30,
  FIRST_EVENT: 35,
  EVENT_GAP: 42,
  RAIN_S: 22,
  DUEL_S: 22,
  RUNAWAY_S: 25,
  // how many times the golden dhub's banner tells the pupil how to catch it (his OK, 15 Dec); 0 = never
  DHUB_HINT: 3,
  INTRO_S: 2,
  FRUITS: 11,
  // TURNING (his note, 16 Dec: «they leave a bigger gap than I would like… make the turning angle super close»): a
  // snake turns at TURN ÷ (1 + length ÷ TURN_SOFT) radians a second. It was 4.2 and 400: a small snake turned round in a
  // circle 72 px across, a snake of 400 in one of 140. Now 7 and 700: 44 and 68 px, so a U-turn lays the body almost
  // against itself. The same for the pupil and the computer snakes; the boss keeps the old numbers.
  TURN: 7,
  TURN_SOFT: 700,
  // seconds at the start of a round in which the computer snakes move out of the pupil's way (0 = off)
  GRACE_S: 18,
  // SWITCHES (true = on). Each can be turned off here without touching anything else.
  // The number rain leans towards the rules of the pupil's weak lessons (read from the program's own counts).
  WEAK_RULES: true,
  // The once-only film of what an ability does (the first time it is owned).
  ABILITY_FILMS: true,
  // The second chance (his note, 13 Dec): the pupil comes back in the SAME place at the SAME length, and pulses
  // for GHOST_S seconds in which nothing touches him and he touches nothing. false = the old way (half the
  // length, somewhere else, with a shield).
  REVIVE_IN_PLACE: true,
  GHOST_S: 3,
  // A BIG snake goes OVER the rocks (his note, 15 Dec night: «عندما يصل الثعبان إلى حجم معين لا تؤثر فيه الصخور…
  // فأنا كبير عليها»: a big snake was pushed round rocks into walls and other snakes). From this length on, the head
  // no longer slides round a rock: the snake glides over it, drawn on top of it with a little swell where it
  // crosses (art.js drawWorld), and the computer snakes see rocks the same way (bots.js clear). Why 400: there the
  // body is 54 px wide (58 with its outline), wider than the small and middle rocks (drawn 40 and 56 px wide) and
  // nearly as wide as the biggest (72); and a snake of 400 turns at 4.5 radians a second (CFG.TURN), half of a
  // rock's push (LAND.ROCK_TURN 9), more than it can steer back. The things that stand (camels, the well, trunks, jars…) stay solid at every
  // size, and the boss keeps its own rule (its dash still crashes into rocks: BOSS_CRASH). A snake that drops below
  // this length while over a rock finishes crossing it first. 0 = rocks are solid at every size (as before).
  ROCK_OVER: 400,
  // A right answer at a question oasis (and in a beach chest) grows the snake this many times the first numbers
  // (his note, 15 Dec night: «ضعف الوضع الحالي»): 2 = half his length, at least 60, at most 180, times the map's
  // bonus. 1 = the old quarter, 30 and 90.
  QUIZ_GROW: 2,
  // THE BOSS OF THE MAP (his notes, 13 Dec). Once a round, when the pupil has grown to BOSS_AT, the map's boss
  // comes for him alone, for BOSS_S seconds; then it LEAVES («a time limit, and then they will just go away. Not
  // just for our protection, for their own»). Whoever beats it wins its look, so it is made hard to beat:
  // «the bosses are the lifeline of our game … multiple attacks … very strong».
  // How it fights (each thing shown on the ground in red before it happens, so a child can read it):
  //   it CHASES at about a snake's own speed, turning half as well; every few seconds it makes its next MOVE,
  //   in a fixed order that goes round (js: BOSS_FIRST and bossSpec, which moves each boss has):
  //     dash    stops and AIMS (a red lane; solid = locked), then DASHES down the lane, armoured
  //     triple  three short dashes one after another, each aimed quickly
  //     spit    stops, shows a fan of thin red lines, then spits a ball of venom down each
  //     burst   the same, but all round itself, twice (the second ring between the lines of the first)
  //     burrow  dives under the ground; a red ring follows the pupil, then stops (solid); it comes up there
  //   after a move it is DIZZY for a moment (stars round its head): it hardly moves and sees nothing.
  // It can be hurt ONLY while dizzy: each time its head then meets the pupil's body it loses a heart and backs
  // away; at the last one it falls. A ball of venom on the pupil's HEAD bites off a share of his length and
  // slows him; his own body stops a ball, and so does a rock. A boss that dashes into a rock, a camel, a wall
  // is dizzy at once, and for longer. With half its hearts gone it does everything faster.
  // false = no boss.
  BOSS: true,
  BOSS_AT: 110,
  BOSS_FROM: 50,
  BOSS_WARN: 4,
  BOSS_S: 60,
  BOSS_SPEED: 1.05,
  // (further than BOSS_NEAR from the pupil it sprints at BOSS_CATCH: running away alone does not shake it off)
  BOSS_NEAR: 420,
  BOSS_CATCH: 1.45,
  BOSS_TURN: 0.5,
  // (it aims for BOSS_AIM_S; for the last BOSS_LOCK_S of that the lane no longer follows the pupil: it is
  // locked, and stepping out of it is the way to live)
  BOSS_AIM_S: 1.3,
  BOSS_LOCK_S: 0.55,
  BOSS_DASH: 2.4,
  BOSS_DASH_S: 0.9,
  BOSS_TIRED_S: 2.8,
  // (the first boss of a map has this many hearts; BOSS_FIRST may give a map's boss more)
  BOSS_HEARTS: 4,
  // STAGES (his note, 15 Dec: «make him actually have some stages»). A fight has three:
  //   1  it tests him: ONE move (its first), long rests between;
  //   2  angry: ALL its moves in turn, everything quicker (BOSS_STAGE_PACE), a little faster on its feet;
  //   3  furious: quicker still, and two moves in a row with no rest between (BOSS_STAGE_CHAIN).
  // A stage comes with TIME (BOSS_STAGE_AT, seconds into the fight) or with HEARTS (a third of them gone,
  // two thirds gone), whichever is first: a pupil who only runs still meets all three. Between two stages it
  // stops and roars for BOSS_ROAR_S (it cannot be hurt, and does not hurt). false = one stage, as before.
  BOSS_STAGES: true,
  BOSS_STAGE_AT: [20, 40],
  BOSS_STAGE_PACE: [1, 0.86, 0.72],
  BOSS_STAGE_SPEED: [1, 1.05, 1.1],
  BOSS_STAGE_CHAIN: [0, 0, 1],
  BOSS_STAGE_GAP: [1, 0.7, 0.5],
  BOSS_ROAR_S: 1.3,
  // A SPECIAL for each map's boss (his note, 15 Dec: each map its own special boss): a move no other boss has,
  // used in its LAST stage: first thing after the roar, then every BOSS_SPECIAL_EVERY-th move. It is shown on
  // the ground for BOSS_SPECIAL_TELL_S first. false = no specials. A map's entry set to '' = that map has none.
  //   whirl  (desert)  the sand turns round it for BOSS_WHIRL_S: whoever is inside BOSS_WHIRL_R is pulled in
  //                    (BOSS_WHIRL_PULL px a second at the middle); at the middle he is bitten. Boost out.
  //   spiral (oasis)   two arms of venom turn round it for BOSS_SPIRAL_S.
  //   wave   (beach)   a wall of venom with one gap; then a second wall with the gap somewhere else.
  //   stars  (night)   BOSS_STAR_N rings on the ground, one on him; a star lands in each (a bite, radius BOSS_STAR_R).
  //   frost  (snow)    a wide fan that FREEZES (slow for BOSS_FROST_S) and takes no length; then it dashes at once.
  BOSS_SPECIALS: true,
  BOSS_SPECIAL: { desert: 'whirl', oasis: 'spiral', beach: 'wave', night: 'stars', snow: 'frost' },
  BOSS_SPECIAL_EVERY: 3,
  BOSS_SPECIAL_TELL_S: 1.6,
  BOSS_WHIRL_R: 330,
  BOSS_WHIRL_S: 3,
  BOSS_WHIRL_PULL: 125,
  BOSS_SPIRAL_S: 2.6,
  BOSS_SPIRAL_TURN: 2.3,
  BOSS_WAVE_N: 11,
  BOSS_WAVE_GAP: 50,
  BOSS_STAR_N: 6,
  BOSS_STAR_R: 68,
  BOSS_FROST_N: 9,
  BOSS_FROST_FAN: 1.7,
  BOSS_FROST_S: 2.4,
  BOSS_PRIZE: 40,
  BOSS_RETURN: false,
  // His note (15 Dec, DESIGN §22): which part must be kept safe was not clear. The rule is unchanged (the HEAD is
  // the only weak spot, the body is armour); HIT_CLEAR only shows it: the head blinks red when hurt (s.hurtT),
  // venom stopped by the body says so (note shotBlock). false = shown as before.
  HIT_CLEAR: true,
  HURT_S: 1.2,
  // His wish (15 Dec, DESIGN §22): the bosses' own moves, won by the pupil in an exam, used on the computer snakes.
  // (the boss shrugs them off: only his body beats it.) false = no powers anywhere.
  POWERS: true,
  // the share of a computer snake's length a power's venom takes; how long frost slows it; the whirl's reach
  POWER_BITE: 0.25,
  POWER_FROST_S: 3,
  POWER_WHIRL_R: 360,
  POWER_WHIRL_S: 3,
  POWER_STAR_N: 5,
  // ---- Dear skins (his wish, 15 Dec): a dear skin is seldom seen on a computer snake, so the pupil who wins one
  // feels he is one of few; and the dearer the skin a computer snake wears, the cleverer and bolder it drives.
  // SKIN_RARITY off = every skin as likely as any other; SMART_SKINS off = every computer snake drives alike.
  SKIN_RARITY: true,
  // (how often each step of dearness is picked, plain → dearest)
  SKIN_ODDS: [10, 4, 1.2, 0.35],
  SMART_SKINS: true,
  // ---- A right answer is FELT (his wish, 15 Dec): the snake swells and shrinks a few times, glowing gold, with a
  // rising sound, instead of a line that says it grew. GROW_FX off = the plain words only.
  GROW_FX: true,
  GROW_S: 1.5,
  // ONE THING AT A TIME (15 Dec, his words: "everything has its own time … Nothing shows up on top of each
  // other"). Messages wait in a line and show one by one; after a quiz his snake swells first with nothing over
  // it, then each reward has its own card for REWARD_CARD_S seconds, then the 3-2-1. false = the old way.
  // TITANS (15 Dec, his idea: "the difference in sizes can vary in an absurd way. Like you can have a snake and a
  // worm"). A mode of its own from the start screen: the computer snakes start at TITAN_SIZES (a worm to a giant),
  // a fallen one comes back at another of them, and past length 150 a snake grows THICK fast (TITAN_THICK more
  // radius per length), so a giant is many times wider than a worm. No boss in this mode. false = no Titans button.
  // GIANTS (his note, 16 Dec: «the Giants mode … just exactly the same game, however we are allowed to grow absurdly
  // big»; the old Titans mode was renamed «الكبير يأكل الصغير», Big eats small). A round of the normal game in every
  // way (boss, events, falcon, the usual rules of falling), except: no length cap below GIANTS_MAXLEN, a right
  // answer's half of his length has no top (so every right answer makes him half as big again), and past GIANTS_FROM
  // a snake grows thick (TITAN_THICK) and its body longer more slowly (TITAN_LONG), so it looks like a giant. Below
  // GIANTS_FROM it is the normal game exactly. Its own record: the longest length (snake.giantsLong); towards the
  // normal skins its length counts only up to MAXLEN. false = no Giants button.
  GIANTS: true,
  GIANTS_MAXLEN: 6000,
  GIANTS_FROM: 999,
  TITANS: true,
  TITAN_SIZES: [6, 8, 12, 18, 30, 50, 90, 160, 320, 650, 1300, 2600],
  TITAN_THICK: 0.022,
  // (a giant is thick but not endless: past 150 its body grows longer more slowly; and lengths may pass 999)
  TITAN_LONG: 0.72,
  TITAN_MAXLEN: 4000,
  // THE CLIMB (15 Dec, his words: "you're kind of starting as a worm, and you are crawling up to become … one of
  // these giants"). The field's small food is worth more the longer he is (√(length / TITAN_FEED), at least 1), and a right
  // answer gives a quarter of his length with no top, so he can climb from a worm to a giant in one round.
  TITAN_CLIMB: true,
  TITAN_FEED: 40,
  // what a worm has that a giant has not: it turns sharper and goes quicker; a giant is slow and heavy
  // (its speed falls to TITAN_GIANT_SLOW at TITAN_MAXLEN). false = every size moves alike.
  TITAN_MOVES: true,
  TITAN_WORM_TURN: 1.35,
  TITAN_WORM_SPEED: 1.12,
  TITAN_GIANT_SLOW: 0.68,
  // the ranks he climbs through (lengths), shown as a card each time he reaches the next (words.js ranks)
  TITAN_RANKS: [0, 40, 150, 400, 1000, 2500],
  // SIZE RULES: when one snake is TITAN_GAP times as wide as the other, the giant's BODY is a wall the small one
  // slides along (it does not fall), and the giant's HEAD swallows a small snake it touches (head or body).
  // So a worm fears only giants' heads, and once he is a giant he swallows worms himself. false = the usual rules.
  TITAN_SIZE_RULES: true,
  TITAN_GAP: 3,
  // the computer snakes know the size rules too (15 Dec): a giant hunts small snakes with its head, and a small
  // snake fears only a giant's head (it brushes past its body) and slips away along the body when the head comes.
  // false = they behave as in a normal round.
  TITAN_BOTS: true,
  // a Titans round keeps its own records (best rank, longest): its length and the snakes swallowed do not count
  // towards the skins of the normal game, which a giant would win in one round. false = they count.
  TITAN_OWN_BEST: true,
  // THE HELP MENU (his wish, 15 Dec): every rule explained, opened from the start screen and the pause card
  // (js/help.js, words W.help). false = no help buttons.
  HELP: true,
  // (his note, 15 Dec: "the interface looks quite dull… the cards, the icons… the maps… like a kid made it as a school
  // project… polish it") THE POLISH: the game's own rounded Arabic font (fonts/, no outside service), a richer title,
  // glossy buttons, cards and shelves, a glass HUD, drawn icon badges instead of emoji, glowing food, and soft
  // sunlight with darker edges over every map. false = the look before (body class sn-polish off, emoji back).
  POLISH: true,
  ONE_AT_A_TIME: true,
  REWARD_CARD_S: 1.5,
  // Which moves a boss may use (false = that move is never made; with none left it only dashes).
  BOSS_MOVES: { dash: true, triple: true, spit: true, burst: true, burrow: true },
  // It is hurt only while dizzy. false = the old way: any time but in the dash itself.
  BOSS_ONLY_DIZZY: true,
  // It leaves when its time is up (it fades as it goes, for BOSS_LEAVE_S). false = it is simply gone.
  BOSS_LEAVES: true,
  BOSS_LEAVE_S: 2,
  // A dash that ends in a rock (or anything solid) leaves it dizzy for BOSS_STUN_S. false = it goes over.
  BOSS_CRASH: true,
  BOSS_STUN_S: 3.6,
  // After a map's boss has been beaten, the next one there is a NEW boss with a new look, more hearts and more
  // moves (his note: «a system that generates new bosses with new looks»). false = always the same boss.
  BOSS_MORE: true,
  // the triple dash: seconds of aim before each (the last BOSS_TRIPLE_LOCK_S locked), seconds of each dash
  BOSS_TRIPLE_AIM_S: 0.8,
  BOSS_TRIPLE_LOCK_S: 0.35,
  BOSS_TRIPLE_DASH_S: 0.55,
  // venom: seconds it shows the lines, balls in the fan and how wide the fan is (radians), balls in a ring,
  // their speed and life, the share of his length a ball bites off, seconds he is slow after it
  BOSS_SPIT_S: 1.1,
  BOSS_SPIT_LOCK_S: 0.4,
  BOSS_SPIT_N: 5,
  BOSS_SPIT_FAN: 0.85,
  BOSS_BURST_N: 12,
  BOSS_SHOT_SPEED: 330,
  BOSS_SHOT_S: 1.9,
  BOSS_BITE: 0.2,
  BOSS_BITE_SLOW_S: 1,
  // under the ground: seconds it stays down, the last BOSS_UNDER_LOCK_S of them with the ring standing still;
  // how fast the ring follows him (he moves at 150); how wide it comes up
  BOSS_UNDER_S: 3.4,
  BOSS_UNDER_LOCK_S: 0.8,
  BOSS_UNDER_FOLLOW: 205,
  BOSS_ERUPT_R: 80,
  // THE BOUNTY (his note, 13 Dec). A snake far ahead of all the rest (BOUNTY_AHEAD times the second one, and at
  // least BOUNTY_MIN long) gets a price on its head for BOUNTY_S seconds: the hunters all go for it, and whoever
  // makes it fall wins the price. If nobody does, it keeps the price itself. false = no bounties.
  BOUNTY: true,
  BOUNTY_AHEAD: 1.5,
  BOUNTY_MIN: 70,
  BOUNTY_S: 30,
  BOUNTY_GAP: 25,
  // (after a price on the PUPIL's head, the next one on him waits this long, so he is not hunted all round)
  BOUNTY_GAP_ME: 70,
  // THE FALCON (the surprise of 13 Dec). A right answer calls the pupil's falcon for FALCON_S seconds (another
  // right answer keeps it longer). It circles over his head and, every FALCON_EVERY seconds, stoops on the best
  // food within FALCON_REACH and carries it back to him. false = no falcon.
  FALCON: true,
  FALCON_S: 45,
  FALCON_EVERY: 3,
  // (his note, 15 Dec: "it feels more like it's attacking me") THE FALCON AS A HELPER. It LANDS on his head and rides
  // there (a gold ring under it says it is his). From there it flies out for food: a clear grab (it hovers, the
  // food sparkles up into its feet), then it comes back high over him and LETS GO: the food falls into his mouth
  // (FALCON_FALL_S), and it lands again. false = the old way (circling round his head, flying the food into it).
  FALCON_PERCH: true,
  FALCON_FALL_S: 0.4,
  FALCON_GRAB_S: 0.35,
  // It HUNTS: a computer snake shorter than him (and at most FALCON_PREY_MAX) whose head comes within FALCON_HUNT_R
  // of his is attacked: a peck every FALCON_PECK_S takes FALCON_PECK of its length (at least 3) until it falls (his
  // kill) or FALCON_HUNT_S has passed or it gets 700 away. Then the falcon lands on him again and does not hunt for
  // FALCON_HUNT_GAP seconds. false = it only fetches food.
  FALCON_HUNT: true,
  FALCON_HUNT_R: 300,
  FALCON_PREY_MAX: 160,
  FALCON_HUNT_S: 6,
  FALCON_PECK_S: 0.3,
  FALCON_PECK: 0.1,
  FALCON_HUNT_GAP: 30,
  FALCON_REACH: 430,
  // THE FALCON GUARDS HIM, AND GROWS STRONGER (his note, 16 Dec: «whenever there is a bounty on your head, snakes
  // around you start to attack you… the eagle will defend you from an incoming attack… one that gets attacked is
  // deterred… the eagle's attack grows gradually stronger the more questions you solve»).
  // Guard: while it rides on his head (or is landing, or out for food), a computer snake (never the boss) that is
  // coming for him (it chose him as its prey or as the bounty: s.chasing === 0, bots.js) with its head within
  // the guard reach is struck at once, whatever its size and with no rest between. The first strike DETERS it: for
  // the deter time it runs from him and will not chase him (s.fearUntil, bots.js fearGoal). Then it lands again.
  // Strength: w.falconLevel = the right answers of this round (callFalcon). Each one past the first adds
  // FALCON_PECK_UP to a strike (to FALCON_PECK_MAX of the length), FALCON_GUARD_UP to the guard reach (to
  // FALCON_GUARD_MAX), FALCON_DETER_UP s to the deterring (to FALCON_DETER_MAX), FALCON_PREY_UP to the length of the
  // snakes it hunts (to FALCON_PREY_TOP) and takes FALCON_GAP_DOWN s off its rest between hunts (to FALCON_GAP_MIN).
  // false = no guarding, and the falcon is as strong after ten right answers as after one.
  FALCON_GUARD: true,
  FALCON_GUARD_R: 320,
  FALCON_GUARD_UP: 40,
  FALCON_GUARD_MAX: 520,
  FALCON_DETER_S: 6,
  FALCON_DETER_UP: 2,
  FALCON_DETER_MAX: 16,
  FALCON_PECK_UP: 0.03,
  FALCON_PECK_MAX: 0.25,
  FALCON_PREY_UP: 60,
  FALCON_PREY_TOP: 460,
  FALCON_GAP_DOWN: 4,
  FALCON_GAP_MIN: 10,
};
// The first boss of each map: the skin it wears (the prize for beating it), its moves in their order, its
// hearts. The later maps' bosses know more.
const BOSS_FIRST = {
  desert: { skin: 'hornedviper', moves: ['dash', 'burrow'], hearts: 0 },
  oasis: { skin: 'cobra', moves: ['dash', 'spit'], hearts: 0 },
  beach: { skin: 'seasnake', moves: ['triple', 'burst'], hearts: 0 },
  night: { skin: 'demon', moves: ['dash', 'burrow', 'spit'], hearts: 1 },
  snow: { skin: 'icedragon', moves: ['triple', 'spit', 'burst'], hearts: 1 },
};
const BOSS_POOL = ['dash', 'triple', 'spit', 'burst', 'burrow'];
/**
 * The boss of a map for a pupil who has already beaten n bosses there: n = 0 is the map's first boss; after it,
 * a new one each time (BOSS_MORE), always the same for the same map and n: its own look (js/skins.js makes the
 * skin `boss-<map>-<n>` from that name), more hearts, more moves, a little faster.
 * Returns { skin, moves, hearts, speed, n }.
 */
export function bossSpec(map, n = 0) {
  const first = BOSS_FIRST[map] || BOSS_FIRST.desert;
  const on = (m) => CFG.BOSS_MOVES[m] !== false;
  let spec;
  if (!n || !CFG.BOSS_MORE) spec = { skin: first.skin, moves: first.moves.filter(on), hearts: CFG.BOSS_HEARTS + first.hearts, speed: 1, n: 0 };
  else {
    let seed = n * 7919;
    for (const ch of map) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rng = makeRng(seed);
    const pool = BOSS_POOL.filter(on);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    spec = {
      skin: `boss-${map}-${n}`,
      moves: pool.slice(0, Math.min(4, 2 + Math.ceil(n / 2))),
      hearts: Math.min(7, CFG.BOSS_HEARTS + first.hearts + Math.ceil(n / 2)),
      speed: 1 + Math.min(0.15, n * 0.03),
      n,
    };
  }
  if (!spec.moves.length) spec.moves = ['dash'];
  return spec;
}

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
export const angDiff = (to, from) => {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
/** How thick a snake is (its radius) and how long its body lies on the ground, from its length number. */
// (in a Titans round a snake past length 150 also grows thick fast; set by makeWorld for the round being played)
// (and in a Giants round the same past GIANTS_FROM: thickFrom is where the thickening starts)
let titanK = 0;
let thickFrom = 150;
export const radiusOf = (L) => 9 + 0.9 * Math.sqrt(L) + titanK * Math.max(0, L - thickFrom);
export const bodyLenOf = (L) => (titanK && L > thickFrom ? 30 + 6 * Math.pow(thickFrom, 0.85) + 6 * (Math.pow(L, CFG.TITAN_LONG) - Math.pow(thickFrom, CFG.TITAN_LONG)) : 30 + 6 * Math.pow(L, 0.85));
// how fast a snake turns, in radians a second (CFG.TURN, CFG.TURN_SOFT); the boss keeps the old way (4.2, 400), so its
// fight is as it was measured
const turnRate = (L, boss = false) => (boss ? 4.2 / (1 + L / 400) : CFG.TURN / (1 + L / CFG.TURN_SOFT));
/** Is this snake big enough to go over the rocks? (CFG.ROCK_OVER; the boss never: it keeps its own rule) */
export const bigForRocks = (s) => CFG.ROCK_OVER > 0 && !s.boss && s.L >= CFG.ROCK_OVER;

// ---------------------------------------------------------------- the world

export function makeWorld({ seed = 1, map = 'desert', grade = '6', playerSkin = 'sand', botSkins = [], names = [], attract = false, weak = null, bossN = 0, titans = false, giants = false } = {}) {
  const rng = makeRng(seed);
  // (a film or the start screen's scene never changes the sizes of the round being played)
  if (!attract) {
    const big = titans && CFG.TITANS ? 'titans' : giants && CFG.GIANTS ? 'giants' : '';
    titanK = big ? CFG.TITAN_THICK : 0;
    thickFrom = big === 'giants' ? CFG.GIANTS_FROM : 150;
  }
  const w = {
    rng,
    map,
    grade,
    attract,
    // a Titans round (CFG.TITANS): sizes from a worm to a giant
    titans: !!(titans && CFG.TITANS),
    // a Giants round (CFG.GIANTS): the normal game with no length cap
    giants: !!(giants && CFG.GIANTS && !(titans && CFG.TITANS)),
    // how weak each number-rain rule's lesson is for this pupil (js/store.js weakLessons), or null
    weak,
    // until this moment the computer snakes keep out of the pupil's way (the start of a round, a second life)
    graceUntil: CFG.GRACE_S,
    t: 0,
    R: CFG.R,
    snakes: [],
    cells: new Map(),
    foodCount: 0,
    oases: [],
    oasisAt: [2, 12],
    oasisId: 0,
    // what lies on this map: a river, the sea, a frozen lake … (js/land.js)
    land: makeLand(map, CFG.R, rng),
    // a place the computer snakes run to for a few seconds (a fallen star)
    lure: null,
    // the boss's attack { phase: 'warn' | 'run', at, until, snake }, and whether it has already come this round
    boss: null,
    bossDone: false,
    bossAgainAt: 0,
    // how many bosses of this map the pupil has beaten before (which boss comes: bossSpec), and its venom in the air
    bossN: bossN | 0,
    shots: [],
    // the pupil's boss power while it works (usePower)
    power: null,
    // the price on a snake's head { id, value, until }, and when to look for the next one
    bounty: null,
    bountyAt: 40,
    bountyMeAt: 0,
    // the pupil's falcon { x, y, a, h, state: 'come' | 'circle' | 'dive' | 'carry' | 'leave', until, … } or null
    falcon: null,
    event: null,
    eventN: 0,
    lastRain: null,
    nextEventAt: CFG.FIRST_EVENT,
    eventOrder: shuffle(['rain', 'duel', 'runaway'], rng),
    fruits: [],
    fruitId: 0,
    fruitDue: [],
    runaway: null,
    safeUntil: 0,
    waveAt: 20,
    stormTold: false,
    kingTold: false,
    over: false,
    notes: [],
  };
  // (Titans: each computer snake its own size, from a worm to a giant, in a shuffled order; no boss)
  const titanSizes = shuffle(CFG.TITAN_SIZES, rng);
  if (w.titans) w.bossDone = true;
  // The pupil is snake 0 (in the attract scene there is no pupil: ten computer snakes).
  for (let i = 0; i <= CFG.BOTS; i++) {
    const bot = attract || i > 0;
    const s = newSnake(w, i, bot);
    s.name = bot ? names[(i - 1 + names.length) % Math.max(1, names.length)] || '' : '';
    s.skin = bot ? botSkins[(i - 1 + botSkins.length) % Math.max(1, botSkins.length)] || 'sand' : playerSkin;
    if (bot && !attract) smarten(s, w.rng);
    w.snakes.push(s);
    place(w, s, !bot ? CFG.START : w.titans ? titanSizes[(i - 1) % titanSizes.length] : CFG.START + Math.floor(rng() * 36));
  }
  // (Titans: the pupil is put last, in the clearest spot, away from every giant's body)
  if (w.titans) place(w, w.snakes[0], CFG.START);
  for (let i = 0; i < CFG.FOOD; i++) addFood(w, foodSpot(w), 1);
  return w;
}

function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** A random point inside the field (k = how much of the radius may be used). */
function pointIn(w, k = 0.9) {
  const a = w.rng() * TAU;
  const d = Math.sqrt(w.rng()) * w.R * k;
  return { x: Math.cos(a) * d, y: Math.sin(a) * d };
}

// ---- How dear each skin is: 0 plain, 1 fine, 2 rare, 3 the dearest. The order follows how hard each is to
// win (store.js SKINS). Bosses' prize skins are not here: only a boss wears one until it is won.
export const SKIN_TIER = {
  sand: 0, striped: 0, spotted: 0, coral: 0, emerald: 0, ice: 0,
  fire: 1, bolt: 1, rainbow: 1, gold: 1, diamond: 1, galaxy: 1,
  krait: 2, lava: 2, phoenix: 2, neon: 2, peacock: 2, crystal: 2,
  dragon: 3,
};
/** Skins for the computer snakes of one round: the plain ones often, the dear ones seldom (CFG.SKIN_ODDS). */
export function pickBotSkins(ids, n, rand = Math.random) {
  if (!CFG.SKIN_RARITY) {
    const a = [...ids];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const odds = ids.map((id) => CFG.SKIN_ODDS[SKIN_TIER[id] ?? 0]);
  const sum = odds.reduce((a, b) => a + b, 0);
  const out = [];
  for (let k = 0; k < n; k++) {
    let r = rand() * sum;
    let i = 0;
    while (i < ids.length - 1 && (r -= odds[i]) > 0) i++;
    out.push(ids[i]);
  }
  return out;
}
/**
 * A computer snake in a dear skin drives better: it sees danger sooner, reacts faster, aims truer, reads the
 * number events better, and (rare and dearest) it hunts, further and bolder, even snakes a little bigger than
 * itself. s.brain = the skin's step (0 … 3).
 */
function smarten(s, rand) {
  const b = CFG.SMART_SKINS ? SKIN_TIER[s.skin] ?? 0 : 0;
  s.brain = b;
  if (!b) return;
  s.react *= [1, 0.8, 0.6, 0.45][b];
  s.noise *= [1, 0.7, 0.45, 0.25][b];
  s.err *= [1, 0.7, 0.4, 0.2][b];
  if (b >= 2) s.kind = 'hunter';
  else if (s.kind === 'coward') s.kind = 'grazer';
}
const KINDS = ['hunter', 'grazer', 'grazer', 'coward', 'hunter', 'grazer', 'grazer', 'coward', 'hunter', 'grazer'];
function newSnake(w, id, bot) {
  return {
    id,
    bot,
    kind: bot ? KINDS[id % KINDS.length] : 'pupil',
    name: '',
    skin: 'sand',
    x: 0,
    y: 0,
    a: 0,
    ta: 0,
    boost: false,
    L: CFG.START,
    maxL: CFG.START,
    score: 0,
    pts: [],
    alive: true,
    backAt: 0,
    shieldT: 0,
    // the pulsing second chance: while above zero nothing touches this snake and it touches nothing
    ghostT: 0,
    slowT: 0,
    fx: { magnet: 0, turbo: 0, double: 0 },
    burn: 0,
    kills: 0,
    card: null,
    believe: {},
    cd: {},
    // the computer's own head (used by bots.js)
    thinkT: w.rng() * 0.3,
    react: 0.12 + w.rng() * 0.22,
    noise: 0.1 + w.rng() * 0.25,
    err: 0.12 + w.rng() * 0.2,
    wander: w.rng() * TAU,
  };
}

/** Titans: is any other snake's body (a giant's is wide) within `room` of point p? */
function bodyNear(w, s, p, room) {
  for (const o of w.snakes) {
    if (o === s || !o.alive) continue;
    const reach = room + radiusOf(o.L);
    for (let i = 0; i < o.pts.length; i += 3) if (Math.abs(o.pts[i].x - p.x) < reach && Math.hypot(o.pts[i].x - p.x, o.pts[i].y - p.y) < reach) return true;
  }
  return false;
}
/** Put a snake on the field at a free spot, alive, with a short shield. */
function place(w, s, L) {
  let p = pointIn(w, 0.7);
  for (let tries = 0; tries < (w.titans ? 80 : 30); tries++) {
    const near = w.snakes.some((o) => o !== s && o.alive && Math.hypot(o.x - p.x, o.y - p.y) < 380) || (w.titans && bodyNear(w, s, p, s.bot ? 120 : 420));
    // (never in the sea, nor where the tide will reach)
    const wet = w.land.sea && p.y > shoreY(w.land.high, p.x) - 120;
    if (!near && !wet) break;
    p = pointIn(w, 0.7);
  }
  s.x = p.x;
  s.y = p.y;
  // facing along the circle, never straight at the edge
  s.a = Math.atan2(p.y, p.x) + Math.PI / 2 + (w.rng() - 0.5);
  s.ta = s.a;
  s.L = L;
  s.maxL = Math.max(s.maxL, L);
  s.alive = true;
  s.boost = false;
  // (the pupil gets a longer shield than a computer snake)
  s.shieldT = s.bot ? 3 : 5;
  s.ghostT = 0;
  s.slowT = 0;
  s.fx = { magnet: 0, turbo: 0, double: 0 };
  s.cd = {};
  s.card = w.event?.type === 'duel' ? newCard(w.grade, w.rng, null) : null;
  s.pts = [];
  const n = Math.ceil(bodyLenOf(L) / CFG.SEG);
  for (let i = 1; i <= n; i++) s.pts.push({ x: s.x - Math.cos(s.a) * i * CFG.SEG, y: s.y - Math.sin(s.a) * i * CFG.SEG });
}

/**
 * For the small silent scenes (the glimpse on the game's card, the films of what an ability does): a smaller
 * field, with every snake put inside it at the length lenOf(snake) gives.
 */
export function scatter(w, R, lenOf) {
  w.R = R;
  for (const s of w.snakes) s.alive = false;
  for (const s of w.snakes) {
    place(w, s, lenOf(s));
    // (a short shield: it lasts while a head lies on a body, so nobody falls in the first moment)
    s.shieldT = 0.6;
  }
}

// ---------------------------------------------------------------- food (kept in a grid of cells)

const cellOf = (x, y) => `${Math.floor(x / CFG.CELL)},${Math.floor(y / CFG.CELL)}`;
export function addFood(w, p, v, big = false) {
  // (never inside a rock, where no head could reach it)
  const q = offRock(w.land, p.x, p.y) || p;
  const f = { x: q.x, y: q.y, v, big, hue: Math.floor(w.rng() * 6), key: cellOf(q.x, q.y) };
  let cell = w.cells.get(f.key);
  if (!cell) w.cells.set(f.key, (cell = []));
  cell.push(f);
  if (!big) w.foodCount++;
  return f;
}
function removeFood(w, f) {
  const cell = w.cells.get(f.key);
  if (!cell) return;
  const i = cell.indexOf(f);
  if (i >= 0) cell.splice(i, 1);
  if (!f.big) w.foodCount--;
  // (so anything that was on its way to this food knows it is gone)
  f.gone = true;
}
/** Every food within `dist` of a point (the cells around it). */
export function foodNear(w, x, y, dist, out = []) {
  out.length = 0;
  const c0 = Math.floor((x - dist) / CFG.CELL);
  const c1 = Math.floor((x + dist) / CFG.CELL);
  const r0 = Math.floor((y - dist) / CFG.CELL);
  const r1 = Math.floor((y + dist) / CFG.CELL);
  for (let c = c0; c <= c1; c++) {
    for (let r = r0; r <= r1; r++) {
      const cell = w.cells.get(`${c},${r}`);
      if (cell) for (const f of cell) out.push(f);
    }
  }
  return out;
}

// ---------------------------------------------------------------- growing, dying, coming back

export function grow(w, s, n) {
  const before = s.L;
  s.L = Math.max(5, Math.min(w.titans ? CFG.TITAN_MAXLEN : w.giants ? CFG.GIANTS_MAXLEN : CFG.MAXLEN, s.L + n));
  // (the length stays school-sized: what would pass 999 becomes score)
  if (n > 0) s.score += n - (s.L - before);
  if (s.L > s.maxL) s.maxL = s.L;
}

function die(w, s, by, why) {
  if (!s.alive) return;
  s.alive = false;
  s.boost = false;
  s.lostL = s.L;
  // the body becomes food worth half its length
  const total = Math.floor(s.L / 2);
  const n = Math.max(4, Math.min(40, Math.floor(s.L / 3)));
  const each = Math.max(1, Math.round(total / n));
  const drops = [];
  for (let i = 0; i < n; i++) {
    const p = s.pts[Math.floor((i / n) * s.pts.length)] || s;
    if (Math.hypot(p.x, p.y) < w.R - 20) drops.push(addFood(w, { x: p.x + (w.rng() - 0.5) * 16, y: p.y + (w.rng() - 0.5) * 16 }, each, true));
  }
  // the pupil's fall is remembered, so a second chance can put him back exactly as he was
  if (!s.bot) s.fallen = { x: s.x, y: s.y, a: s.a, L: s.L, pts: s.pts, why, drops };
  if (by) by.kills++;
  s.backAt = w.t + 4;
  w.notes.push({ type: 'die', id: s.id, by: by ? by.id : -1, why, x: s.x, y: s.y, boss: !!s.boss });
  // a price was on its head: whoever made it fall wins it
  if (w.bounty && w.bounty.id === s.id && !s.boss) {
    const b = w.bounty;
    w.bounty = null;
    w.bountyAt = w.t + CFG.BOUNTY_GAP;
    if (s.id === 0) w.bountyMeAt = w.t + CFG.BOUNTY_GAP_ME;
    const winner = by && !by.boss ? by : null;
    if (winner) grow(w, winner, b.value);
    w.notes.push({ type: 'bountyEnd', id: s.id, by: winner ? winner.id : -1, value: b.value, result: winner ? 'won' : 'gone', x: s.x, y: s.y });
  }
}

/**
 * The pupil's second chance. He answered a question, so he loses nothing: he is back where he fell, at the same
 * length, and pulses for a few seconds (a ghost: nothing touches him, he touches nothing) until he is real again.
 */
export function revive(w, s) {
  // (the computer snakes give him room again for a few seconds)
  if (CFG.GRACE_S > 0) w.graceUntil = Math.max(w.graceUntil, w.t + 8);
  const f = s.fallen;
  s.fallen = null;
  if (!CFG.REVIVE_IN_PLACE || !f) {
    place(w, s, Math.max(CFG.START, Math.round((s.lostL || CFG.START) / 2)));
  } else {
    // what fell from his body is taken back
    for (const d of f.drops) {
      const cell = w.cells.get(d.key);
      if (cell && cell.includes(d)) removeFood(w, d);
    }
    s.alive = true;
    s.boost = false;
    s.L = f.L;
    s.pts = f.pts;
    s.x = f.x;
    s.y = f.y;
    s.a = f.a;
    // fell at the edge (or the storm's edge has passed him since): a step inside, facing the middle
    const far = Math.hypot(s.x, s.y);
    const max = w.R - radiusOf(s.L) - 60;
    if (far > max) {
      s.x *= max / far;
      s.y *= max / far;
    }
    if (f.why === 'edge' || far > max) s.a = Math.atan2(-s.y, -s.x);
    s.ta = s.a;
    s.slowT = 0;
    s.shieldT = 0;
    s.fx = { magnet: 0, turbo: 0, double: 0 };
    s.cd = {};
    if (w.event?.type === 'duel' && !s.card) s.card = newCard(w.grade, w.rng, null);
    s.ghostT = CFG.GHOST_S;
  }
  w.notes.push({ type: 'back', id: s.id });
}

/** The reward of a right answer at an oasis: far more than eating gives. */
export function rewardGrow(w, s, least = 30, share = 0.25, most = 90) {
  // (a quarter of the length, never less than 30 and never more than 90: worth about a minute of good eating,
  // without one pupil running away with the whole round). The later maps give more.
  // (since 15 Dec night all three are doubled: CFG.QUIZ_GROW)
  const k = CFG.QUIZ_GROW > 0 ? CFG.QUIZ_GROW : 1;
  least *= k;
  share *= k;
  most *= k;
  const more = LAND.BONUS ? LAND.GROW[w.map] || 1 : 1;
  // (Titans: a quarter of his length with no top, so right answers lift him up the ranks: CFG.TITAN_CLIMB)
  if ((w.titans && CFG.TITAN_CLIMB) || w.giants) most = Math.max(most, s.L * share);
  const n = Math.round(Math.min(most, Math.max(least, Math.round(s.L * share))) * more);
  grow(w, s, n);
  return n;
}

export function useAbility(w, s, kind) {
  if (!s.alive) return false;
  if (kind === 'magnet') s.fx.magnet = 8;
  else if (kind === 'turbo') s.fx.turbo = 6;
  else if (kind === 'double') s.fx.double = 10;
  else if (kind === 'shield') s.shieldT = Math.max(s.shieldT, 5);
  else if (kind === 'freeze') {
    for (const o of w.snakes) if (o !== s && o.alive && Math.hypot(o.x - s.x, o.y - s.y) < 650) o.slowT = 4;
    // (the pupil's freeze stops the lizards near him too: LAND.CATCH_LIZARDS, maps.js animal())
    if (!s.bot) w.lizFreeze = { x: s.x, y: s.y, until: w.t + 4 };
  } else return false;
  w.notes.push({ type: 'ability', id: s.id, kind });
  return true;
}

/** The snakes in order of length, longest first (only the living; the pupil always listed). */
export function ranking(w) {
  return w.snakes.filter((s) => (s.alive || !s.bot) && !s.boss).sort((a, b) => (b.alive ? b.L : 0) - (a.alive ? a.L : 0));
}
/**
 * The pupil's place at the end of a round: by his length if he is alive, by the longest he reached if he fell
 * (so a pupil who grew big and fell in the last fight is not thrown to the bottom).
 */
export function placeOf(w, s) {
  const mine = s.alive ? s.L : s.maxL;
  return 1 + w.snakes.filter((o) => o !== s && o.alive && !o.boss && o.L > mine).length;
}

// ---------------------------------------------------------------- one step of the world

const near = [];
// ---- what a head does to the thing it bumps (LAND.TREE_FOOD, LAND.BREAKS)
const TREES = { acacia: 1, palm: 1, pine: 1 };
const BREAKABLE = { jar: 1, tower: 1, snowman: 1 };
function bump(w, s, p) {
  if (w.attract) return;
  if (LAND.TREE_FOOD && TREES[p.kind]) {
    // a tree drops what it carries, then needs a while to have more
    if (w.t < (p.ready || 0)) return;
    p.ready = w.t + LAND.TREE_REST;
    p.shook = w.t;
    for (let i = 0; i < LAND.TREE_FOOD_N; i++) {
      const a = w.rng() * TAU;
      const d = 34 + w.rng() * 46;
      addFood(w, { x: p.x + Math.cos(a) * d, y: p.y - 6 + Math.sin(a) * d * 0.8 }, 2);
    }
    w.notes.push({ type: 'shake', kind: p.kind, x: p.x, y: p.y, id: s.id });
  } else if (LAND.BREAKS && BREAKABLE[p.kind] && s.boost && s.L > CFG.START) smash(w, s, p);
}
/** A jar, a sand tower, a snowman: a head at full speed goes THROUGH it. What was in it lies about; it stands again after a while. */
function smash(w, s, p) {
  if (p.gone > w.t) return;
  p.gone = w.t + LAND.BREAK_BACK;
  for (let i = 0; i < LAND.BREAK_FOOD; i++) {
    const a = w.rng() * TAU;
    const d = 26 + w.rng() * 56;
    addFood(w, { x: p.x + Math.cos(a) * d, y: p.y - 8 + Math.sin(a) * d * 0.8 }, i === 0 ? 5 : 1);
  }
  w.notes.push({ type: 'smash', kind: p.kind, x: p.x, y: p.y - 12, id: s.id });
}

export function step(w, dtReal) {
  if (w.over) return;
  // An event opens with two seconds of slow motion, so its rule is read before anything moves.
  const intro = w.event && w.event.phase === 'intro';
  const dt = dtReal * (intro ? 0.3 : 1);
  w.t += dt;
  // (the land knows the time: a broken jar is not in the way until it stands again)
  w.land.t = w.t;
  const ev = w.event;
  const raining = ev && ev.type === 'rain' && ev.phase === 'run';
  const duel = ev && ev.type === 'duel' && ev.phase === 'run';

  storm(w);
  for (const s of w.snakes) if (s.bot && s.alive) think(w, s, dt);

  for (const s of w.snakes) {
    if (!s.alive) {
      // (once the storm has begun nobody comes back: the field thins out to the last ones standing)
      if (s.bot && w.t >= s.backAt && (w.attract || w.R >= CFG.R)) place(w, s, w.titans ? CFG.TITAN_SIZES[Math.floor(w.rng() * CFG.TITAN_SIZES.length)] : Math.round(CFG.START + w.rng() * 12 + w.t / 9));
      continue;
    }
    move(w, s, dt);
    if (!raining && !s.boss) eat(w, s, dt);
    s.shieldT = Math.max(0, s.shieldT - dt);
    // (a ghost's time never quite runs out here: it ends after the collisions below, and only if he is clear)
    if (s.ghostT > 0) s.ghostT = Math.max(1e-4, s.ghostT - dt);
    s.slowT = Math.max(0, s.slowT - dt);
    if (s.hurtT > 0) s.hurtT = Math.max(0, s.hurtT - dt);
    for (const k in s.fx) s.fx[k] = Math.max(0, s.fx[k] - dt);
  }

  collide(w, duel);
  for (const s of w.snakes) {
    if (s.alive && s.ghostT > 0 && s.ghostT <= 1e-4) {
      s.ghostT = 0;
      w.notes.push({ type: 'real', id: s.id, x: s.x, y: s.y });
    }
  }
  keepFood(w);
  if (!w.attract) oases(w, dt);
  events(w, dtReal);
  if (w.land.sea) tide(w);
  if (w.land.night) stars(w);
  if (!w.attract) {
    bossTick(w);
    bountyTick(w);
  }
  // (venom and powers run in the films too, where the world is an attract one: film.js)
  if (w.shots.length) shotsTick(w, dt);
  if (w.power) powerTick(w, dt);
  if (w.falcon) falconTick(w, dt);

  // the king, told once a round
  const top = ranking(w)[0];
  if (!w.attract && top && top.id === 0 && top.alive && !w.kingTold && w.t > 20) {
    w.kingTold = true;
    w.notes.push({ type: 'king' });
  }
  if (!w.attract && w.t >= CFG.ROUND) {
    w.over = true;
    w.notes.push({ type: 'over' });
  }
}

function move(w, s, dt) {
  const land = w.land;
  const turbo = s.fx.turbo > 0;
  const canBoost = s.boost && s.L > CFG.START;
  let speed = CFG.SPEED * (turbo || canBoost ? CFG.BOOST : 1);
  if (s.slowT > 0) speed *= 0.3;
  // the map under the head: the sea holds a snake back, ice lets it fly but hardly turn
  s.wet = land.sea ? inSea(land, s.x, s.y) : false;
  s.ice = land.lake ? onIce(land, s.x, s.y) : false;
  s.hidden = land.bushes ? !!bushAt(land, s.x, s.y) : false;
  if (s.wet) speed *= LAND.SEA_SLOW;
  if (s.ice) speed *= LAND.ICE_SPEED;
  // a dune is a hill: slower going up its side, faster coming down (see LAND.HILLS)
  if (LAND.HILLS && !s.boss) {
    const h0 = Math.abs(hillAt(land, s.x, s.y));
    const dh = Math.abs(hillAt(land, s.x + Math.cos(s.a) * 24, s.y + Math.sin(s.a) * 24)) - h0;
    s.hill = h0;
    s.climb = dh;
    speed *= Math.max(LAND.HILL_UP, Math.min(LAND.HILL_DOWN, 1 - dh * 1.6));
  }
  let bossTurn = 1;
  if (s.boss) {
    // chase, aim (almost still, turning to face him), dash (straight, fast), tired (slow)
    const him = w.snakes[0];
    const far = s.mode === 'chase' && Math.hypot(him.x - s.x, him.y - s.y) > CFG.BOSS_NEAR;
    const m = s.mode;
    speed *= m === 'aim' ? 0.3 : m === 'dash' ? CFG.BOSS_DASH : m === 'tired' ? 0.3 : m === 'spit' || m === 'special' ? 0.06 : m === 'under' || m === 'roar' ? 0 : m === 'leave' ? 1.6 : (far ? CFG.BOSS_CATCH : CFG.BOSS_SPEED) * (s.fast || 1) * CFG.BOSS_STAGE_SPEED[(s.stage || 1) - 1];
    bossTurn = m === 'aim' ? 1.6 : m === 'dash' ? 0 : m === 'spit' || m === 'special' ? 2.2 : m === 'leave' ? 1.5 : CFG.BOSS_TURN;
  }
  // (Titans: a worm is nimble and quick, a giant heavy and slow: CFG.TITAN_MOVES)
  let titanTurn = 1;
  if (w.titans && CFG.TITAN_MOVES) {
    if (s.L < 150) {
      titanTurn = CFG.TITAN_WORM_TURN;
      speed *= CFG.TITAN_WORM_SPEED;
    } else speed *= 1 - (1 - CFG.TITAN_GIANT_SLOW) * Math.min(1, (s.L - 150) / (CFG.TITAN_MAXLEN - 150));
  }
  const turn = turnRate(s.L, !!s.boss) * titanTurn * (s.ice ? LAND.ICE_TURN : 1) * bossTurn * dt;
  // (a head that was caught between two solid things is on its way out: see LAND.UNWEDGE)
  if (s.pushT > 0) s.pushT -= dt;
  const d = angDiff(s.pushT > 0 ? s.pushA : s.ta, s.a);
  s.a += Math.max(-turn, Math.min(turn, d)) * (s.pushT > 0 ? 2 : 1);
  s.x += Math.cos(s.a) * speed * dt;
  s.y += Math.sin(s.a) * speed * dt;
  s.moving = speed;
  // the river carries whoever is in it: with the water a free ride, against it hard going
  const flow = land.river ? riverAt(land, s.x, s.y) : null;
  s.river = !!flow;
  if (flow) {
    s.x += flow.x * LAND.RIVER_PUSH * dt;
    s.y += flow.y * LAND.RIVER_PUSH * dt;
  }
  // a rock is solid: the head slides round it and the body bends round after it (it never kills); a snake big
  // enough goes over the rocks (CFG.ROCK_OVER), and one that has shrunk while over a rock finishes crossing it
  // (put out at the rock's side all at once, it would jump)
  if (!s.boss) {
    s.overRock = bigForRocks(s) || (!!s.overRock && rockAt(land, s.x, s.y, radiusOf(s.L) * 0.85, 'rocks'));
    s.onRock = rockSlide(land, s, radiusOf(s.L) * 0.85, dt, s.overRock);
    if (s.onRock && s.hitK && s.hitK.p) bump(w, s, s.hitK.p);
    if (LAND.UNWEDGE) {
      // squeezed against a jar (a tower, a snowman): it gives way
      if (s.wedged && s.hitSoft && LAND.BREAKS && !w.attract) smash(w, s, s.hitSoft);
      // pressed on something for a second and no further on: away from it
      if (s.onRock) {
        if (!s.rockFrom) s.rockFrom = { x: s.x, y: s.y, t: w.t };
        else if (w.t - s.rockFrom.t > 1) {
          if (Math.hypot(s.x - s.rockFrom.x, s.y - s.rockFrom.y) < 24 && s.hitK) {
            s.pushA = Math.atan2(s.y - s.hitK.y, s.x - s.hitK.x);
            s.pushT = LAND.UNWEDGE_S * 1.4;
          }
          s.rockFrom = null;
        }
      } else s.rockFrom = null;
    }
  }
  else if (s.mode === 'dash') {
    // the boss in its dash does not slide: it CRASHES, and is dizzy at once, and for longer
    if (CFG.BOSS_CRASH && rockAt(land, s.x, s.y, radiusOf(s.L) * 0.5)) {
      rockSlide(land, s, radiusOf(s.L) * 0.5, dt);
      s.mode = 'tired';
      s.chain = 0;
      s.combo = 0;
      s.modeUntil = w.t + CFG.BOSS_STUN_S;
      w.notes.push({ type: 'bossCrash', x: s.x, y: s.y });
    }
  } else if (s.mode !== 'under' && s.mode !== 'leave') rockSlide(land, s, radiusOf(s.L) * 0.6, dt);

  // the boost burns length and leaves it behind as food
  if (canBoost && !turbo) {
    s.burn += dt * 4;
    while (s.burn >= 1 && s.L > CFG.START) {
      s.burn -= 1;
      s.L -= 1;
      const tail = s.pts[s.pts.length - 1];
      if (tail) addFood(w, tail, 1);
    }
  }

  // the body follows: a point every SEG along the path, cut to the body's length
  const first = s.pts[0];
  if (!first || Math.hypot(s.x - first.x, s.y - first.y) >= CFG.SEG) s.pts.unshift({ x: s.x, y: s.y });
  const want = Math.ceil(bodyLenOf(s.L) / CFG.SEG);
  // (a snake that just grew lengthens as it moves; one that shrank loses its tail quickly)
  let cut = 3;
  while (s.pts.length > want && cut-- > 0) s.pts.pop();
}

function eat(w, s, dt) {
  const r = radiusOf(s.L);
  const magnet = s.fx.magnet > 0;
  const reach = magnet ? 190 : r + 12;
  foodNear(w, s.x, s.y, reach, near);
  for (const f of near) {
    const dx = s.x - f.x;
    const dy = s.y - f.y;
    const dist = Math.hypot(dx, dy);
    if (dist < r + 10) {
      removeFood(w, f);
      // (Titans: the pupil's food is worth more the longer he is: CFG.TITAN_CLIMB)
      // (only the field's own small food: what a fallen snake leaves is already big)
      const climb = w.titans && CFG.TITAN_CLIMB && !s.bot && !f.big && f.v <= 3 ? Math.max(1, Math.round(Math.sqrt(s.L / CFG.TITAN_FEED))) : 1;
      const v = f.v * climb * (s.fx.double > 0 ? 2 : 1);
      grow(w, s, v);
      if (s.id === 0 && !w.attract) w.notes.push({ type: 'eat', v, x: f.x, y: f.y, big: f.big });
    } else if (magnet && dist < 190) {
      const pull = (430 * dt) / dist;
      f.x += dx * pull;
      f.y += dy * pull;
      const key = cellOf(f.x, f.y);
      if (key !== f.key) {
        const old = w.cells.get(f.key);
        const i = old ? old.indexOf(f) : -1;
        if (i >= 0) old.splice(i, 1);
        f.key = key;
        let cell = w.cells.get(key);
        if (!cell) w.cells.set(key, (cell = []));
        cell.push(f);
      }
    }
  }
}

function collide(w, duel) {
  const safe = w.t < w.safeUntil;
  // Everybody is judged on the same picture first, then the falls happen together (so nobody dies only because
  // he was looked at first). When the pupil and a computer snake would both fall, the pupil is spared.
  const doomed = [];
  const doom = (s, by, why) => doomed.push({ s, by, why });
  // (a boss under the ground, or on its way out, touches nothing and nothing touches it)
  const away = (b) => b.boss && (b.mode === 'under' || b.mode === 'leave');
  for (const s of w.snakes) {
    if (!s.alive || away(s)) continue;
    const r = radiusOf(s.L);
    // the edge of the field (a ghost is only turned back from it)
    const far = Math.hypot(s.x, s.y);
    if (far > w.R - r * 0.4) {
      // (the boss too is only turned back: nothing but the pupil's own body brings it down)
      if (s.ghostT > 0 || s.boss) {
        const max = w.R - r * 0.4 - 2;
        s.x *= max / far;
        s.y *= max / far;
        s.ta = Math.atan2(-s.y, -s.x);
      } else doom(s, null, 'edge');
      continue;
    }
    for (const o of w.snakes) {
      if (o === s || !o.alive || away(o)) continue;
      // the boss's head is stopped by one thing only: the pupil's body (so beating it is always his own doing)
      if (s.boss && o.id !== 0) continue;
      // … and by that only while it is dizzy (BOSS_ONLY_DIZZY; the old way: any time but in the dash itself)
      if (s.boss && (CFG.BOSS_ONLY_DIZZY ? s.mode !== 'tired' : s.mode === 'dash')) continue;
      // (the boss film keeps its hearts for the stage it is showing: check/demo.js sets s.noHurt)
      if (s.boss && s.noHurt) continue;
      // (while it roars between two stages it hurts nobody: a head passes through its body)
      if (o.boss && o.mode === 'roar') continue;
      const ro = radiusOf(o.L);
      const dh = Math.hypot(s.x - o.x, s.y - o.y);
      if (dh > bodyLenOf(o.L) + r + ro + 40) continue;
      // A ghost (the pulsing second chance) touches nothing and nothing touches it. While it lies on a body, or
      // a head lies on its body, it stays a ghost: it turns real only once it is clear.
      const ghost = s.ghostT > 0 ? s : o.ghostT > 0 ? o : null;
      if (ghost) {
        let on = dh < (r + ro) * 0.6;
        const reach = r + ro;
        for (let i = 2; !on && i < o.pts.length; i += 2) {
          const p = o.pts[i];
          if (Math.abs(p.x - s.x) < reach && Math.abs(p.y - s.y) < reach && Math.hypot(p.x - s.x, p.y - s.y) < reach) on = true;
        }
        if (on) ghost.ghostT = Math.max(ghost.ghostT, 0.4);
        continue;
      }
      // Titans, sizes far apart (CFG.TITAN_SIZE_RULES): a giant's body is a wall to a small snake, and a giant's
      // head swallows the small one
      if (w.titans && CFG.TITAN_SIZE_RULES && !duel && (ro >= r * CFG.TITAN_GAP || r >= ro * CFG.TITAN_GAP)) {
        if (r >= ro * CFG.TITAN_GAP) {
          // s is the giant: its mouth takes the small one if its head touches any of it
          const mouth = r * 0.85 + ro;
          let inMouth = dh < mouth;
          for (let i = 0; !inMouth && i < o.pts.length; i += 2) {
            const p = o.pts[i];
            if (Math.abs(p.x - s.x) < mouth && Math.abs(p.y - s.y) < mouth && Math.hypot(p.x - s.x, p.y - s.y) < mouth) inMouth = true;
          }
          if (inMouth && !safe && o.shieldT <= 0 && o.ghostT <= 0) doom(o, s, 'eaten');
          continue;
        }
        // s is the small one: its head slides along the giant's body (the giant's head is judged from its side)
        const wall = r * 0.8 + ro * 0.9;
        let near = null;
        let nd = wall;
        for (let i = 2; i < o.pts.length; i += 2) {
          const p = o.pts[i];
          if (Math.abs(p.x - s.x) > nd || Math.abs(p.y - s.y) > nd) continue;
          const d = Math.hypot(p.x - s.x, p.y - s.y);
          if (d < nd) {
            nd = d;
            near = p;
          }
        }
        if (near && nd > 0.01) {
          const nx = (s.x - near.x) / nd;
          const ny = (s.y - near.y) / nd;
          s.x = near.x + nx * wall;
          s.y = near.y + ny * wall;
          // along the wall, whichever way is nearer to where it was going
          const side = Math.cos(s.a) * -ny + Math.sin(s.a) * nx >= 0 ? 1 : -1;
          s.a = Math.atan2(nx * side, -ny * side);
          s.ta = s.a;
        }
        continue;
      }
      // head against head (only a true meeting of heads): the shorter one loses
      if (dh < (r + ro) * 0.6) {
        if (duel) contact(w, s, o);
        // (the boss's head kills only in its dash: what it does to him is always shown on the ground first.
        // Chasing, aiming or dizzy, bumping its head costs the pupil nothing.)
        else if (!safe && s.shieldT <= 0 && o.shieldT <= 0 && s.L <= o.L && !(o.boss && o.mode !== 'dash')) doom(s, o, 'head');
        if (!(s.boss && s.mode === 'tired')) continue;
      }
      // head against body (the pupil's own head is forgiven a graze: his hit area is a little smaller; a tired
      // boss's is much bigger: brushing his body past its nose is enough)
      const hit = r * 0.55 + ro * (s.id === 0 && !w.attract ? 0.6 : 0.8) + (s.boss && s.mode === 'tired' ? 10 : 0);
      let touched = false;
      for (let i = 2; i < o.pts.length; i += 2) {
        const p = o.pts[i];
        if (Math.abs(p.x - s.x) < hit && Math.abs(p.y - s.y) < hit && Math.hypot(p.x - s.x, p.y - s.y) < hit) {
          touched = true;
          break;
        }
      }
      if (!touched) continue;
      if (duel) contact(w, s, o);
      else if (s.shieldT > 0) {
        // a shield never runs out while the head is still on a body: it lasts until the head is clear
        s.shieldT = Math.max(s.shieldT, 0.4);
      } else if (s.boss && s.hearts > 1) {
        // the boss is hurt, not beaten: one heart less, it turns and backs away, armoured for a moment
        s.hearts--;
        s.shieldT = 2.2;
        s.a += Math.PI * 0.8;
        s.ta = s.a;
        s.mode = 'chase';
        s.modeUntil = w.t + 3.2;
        for (let i = 0; i < 8; i++) addFood(w, { x: s.x + (w.rng() - 0.5) * 70, y: s.y + (w.rng() - 0.5) * 70 }, 2, true);
        w.notes.push({ type: 'bossHit', hearts: s.hearts, x: s.x, y: s.y });
      } else if (!safe) doom(s, o, 'body');
    }
  }
  const pupilFalls = !w.attract && doomed.some((d) => d.s.id === 0 && d.by && doomed.some((e) => e.s === d.by));
  for (const d of doomed) {
    // (the pupil and the snake he ran into fell in the same moment: only the computer snake falls)
    if (pupilFalls && d.s.id === 0 && d.why !== 'edge') continue;
    die(w, d.s, d.by && d.by.alive ? d.by : null, d.why);
  }
}

/** In a number duel: snake s touched snake o with its head. The bigger number bites the smaller. */
function contact(w, s, o) {
  if (!s.card || !o.card) return;
  if ((s.cd[o.id] || 0) > w.t || (o.cd[s.id] || 0) > w.t) return;
  s.cd[o.id] = o.cd[s.id] = w.t + 1.2;
  const a = s.card;
  const b = o.card;
  const diff = a.v - b.v;
  if (Math.abs(diff) < 1e-9) {
    w.notes.push({ type: 'equal', a, b, s: s.id, o: o.id, x: s.x, y: s.y });
  } else {
    const win = diff > 0 ? s : o;
    const lose = diff > 0 ? o : s;
    const share = diff > 0 ? 0.25 : 0.2;
    const take = Math.max(0, Math.min(lose.L - 5, Math.max(3, Math.round(lose.L * share))));
    grow(w, lose, -take);
    grow(w, win, take);
    w.notes.push({ type: 'bite', win: win.id, lose: lose.id, big: win.card, small: lose.card, take, x: s.x, y: s.y });
    win.card = newCard(w.grade, w.rng, win.card);
    lose.card = newCard(w.grade, w.rng, lose.card);
    win.believe = {};
    lose.believe = {};
  }
  // the one whose head touched bounces away unless it won
  if (diff <= 0) {
    s.a += Math.PI * 0.85;
    s.ta = s.a;
  }
}

// ---------------------------------------------------------------- the falcon

/** Call the pupil's falcon (a right answer does). True if it was not here already. */
export function callFalcon(w) {
  if (!CFG.FALCON) return false;
  const me = w.snakes[0];
  // (every right answer makes it stronger for the rest of the round: CFG.FALCON_GUARD)
  w.falconLevel = (w.falconLevel || 0) + 1;
  if (w.falcon && w.falcon.state !== 'leave') {
    w.falcon.until = Math.max(w.falcon.until, w.t + CFG.FALCON_S);
    return false;
  }
  // it flies in from beyond the edge of the screen
  const a = w.rng() * TAU;
  w.falcon = { x: me.x + Math.cos(a) * 900, y: me.y + Math.sin(a) * 900, a: a + Math.PI, h: 1, state: 'come', until: w.t + CFG.FALCON_S, nextAt: w.t + 2.5, food: null, carry: 0, flap: 0 };
  return true;
}

/** How strong the falcon is now: 0 after the first right answer of the round, +1 for each one after it. */
const falconK = (w) => (CFG.FALCON_GUARD ? Math.max(0, (w.falconLevel || 1) - 1) : 0);
/** Its numbers at that strength (CFG.FALCON_GUARD). */
export function falconPower(w) {
  const k = falconK(w);
  return {
    level: k + 1,
    peck: Math.min(CFG.FALCON_PECK_MAX, CFG.FALCON_PECK + CFG.FALCON_PECK_UP * k),
    guard: Math.min(CFG.FALCON_GUARD_MAX, CFG.FALCON_GUARD_R + CFG.FALCON_GUARD_UP * k),
    deter: Math.min(CFG.FALCON_DETER_MAX, CFG.FALCON_DETER_S + CFG.FALCON_DETER_UP * k),
    prey: Math.min(CFG.FALCON_PREY_TOP, CFG.FALCON_PREY_MAX + CFG.FALCON_PREY_UP * k),
    gap: Math.max(CFG.FALCON_GAP_MIN, CFG.FALCON_HUNT_GAP - CFG.FALCON_GAP_DOWN * k),
  };
}
/** The nearest computer snake coming for him with its head inside the guard reach, or null (CFG.FALCON_GUARD). */
function falconThreat(w, me, reach) {
  if (!CFG.FALCON_GUARD || !me.alive) return null;
  let best = null;
  let bd = reach;
  for (const o of w.snakes) {
    if (o === me || !o.alive || !o.bot || o.boss || o.chasing !== 0 || o.fearUntil > w.t) continue;
    const d = Math.hypot(o.x - me.x, o.y - me.y);
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  return best;
}
/** The falcon goes for a snake: a hunt (guard = false) or a guard against one coming for him (guard = true). */
function falconStrike(w, f, o, guard) {
  f.state = 'hunt';
  f.prey = o;
  f.guard = guard;
  f.deterred = false;
  f.huntUntil = w.t + (guard ? 3 : CFG.FALCON_HUNT_S);
  f.peckAt = w.t;
  // (food it was fetching is left where it lies)
  f.food = null;
  w.notes.push({ type: 'falconHunt', x: o.x, y: o.y, guard });
}

function falconTick(w, dt) {
  const f = w.falcon;
  const me = w.snakes[0];
  const perch = CFG.FALCON_PERCH;
  const pw = falconPower(w);
  f.level = pw.level;
  // a snake coming for him: it leaves what it is doing (not food already in its feet) and goes for its head
  if (perch && me.alive && (f.state === 'perch' || f.state === 'land' || f.state === 'dive') && w.t >= (f.guardAt || 0)) {
    const o = falconThreat(w, me, pw.guard);
    if (o) {
      falconStrike(w, f, o, true);
      return;
    }
  }
  let tx = f.x;
  let ty = f.y;
  let speed = 340;
  let high = 1;
  // where it sits on him: on his head, a little back from the mouth
  const rr = radiusOf(me.L);
  const ax = me.x - Math.cos(me.a) * rr * 0.35;
  const ay = me.y - Math.sin(me.a) * rr * 0.35;
  // the food it let go, falling into his mouth
  if (f.drop) {
    const d = f.drop;
    d.t += dt;
    d.tx = me.x;
    d.ty = me.y;
    if (!me.alive) {
      addFood(w, { x: d.x, y: d.y }, d.v, true);
      f.drop = null;
    } else if (d.t >= CFG.FALCON_FALL_S) {
      grow(w, me, d.v);
      w.notes.push({ type: 'falconGive', v: d.v, x: me.x, y: me.y });
      f.drop = null;
    }
  }
  // (he came back from a fall: it comes down to him again)
  if (perch && f.state === 'circle' && me.alive) f.state = 'land';
  if (f.state === 'leave') {
    // away, straight on, until it is far outside the field
    tx = f.x + Math.cos(f.a) * 400;
    ty = f.y + Math.sin(f.a) * 400;
    speed = 420;
    if (Math.hypot(f.x - me.x, f.y - me.y) > 1300) {
      w.falcon = null;
      return;
    }
  } else if (f.state === 'dive') {
    if (!f.food || f.food.gone || !me.alive) {
      // somebody ate it first
      f.state = perch ? 'land' : 'circle';
      f.nextAt = w.t + 1;
    } else {
      tx = f.food.x;
      ty = f.food.y;
      speed = 600;
      high = 0;
      if (Math.hypot(tx - f.x, ty - f.y) < 16) {
        removeFood(w, f.food);
        f.carry = f.food.v;
        f.carryBig = f.food.big;
        w.notes.push({ type: 'falconGrab', x: f.food.x, y: f.food.y, big: f.food.big });
        f.food = null;
        f.state = perch ? 'grab' : 'carry';
        f.grabT = CFG.FALCON_GRAB_S;
      }
    }
  } else if (f.state === 'grab') {
    // it hovers over the place a moment, wings beating, the food coming up into its feet
    high = 0.15;
    speed = 0;
    if ((f.grabT -= dt) <= 0) f.state = 'carry';
  } else if (f.state === 'carry') {
    if (!me.alive) {
      // he fell: it lets the food go where it is
      addFood(w, f, f.carry, true);
      f.carry = 0;
      f.state = 'circle';
    } else if (perch) {
      // back high over him, then it lets go: the food falls into his mouth
      tx = me.x + Math.cos(me.a) * 30;
      ty = me.y + Math.sin(me.a) * 30;
      speed = 560;
      high = 0.8;
      if (Math.hypot(tx - f.x, ty - f.y) < 34) {
        f.drop = { x: f.x, y: f.y, tx: me.x, ty: me.y, v: f.carry, big: f.carryBig, t: 0, h: f.h };
        f.carry = 0;
        f.state = 'land';
        f.nextAt = Math.max(f.nextAt, w.t + CFG.FALCON_EVERY);
      }
    } else {
      tx = me.x;
      ty = me.y;
      speed = 520;
      high = 0.35;
      if (Math.hypot(tx - f.x, ty - f.y) < rr + 14) {
        grow(w, me, f.carry);
        w.notes.push({ type: 'falconGive', v: f.carry, x: me.x, y: me.y });
        f.carry = 0;
        f.state = 'circle';
        f.nextAt = w.t + CFG.FALCON_EVERY;
      }
    }
  } else if (f.state === 'hunt') {
    const o = f.prey;
    if (!o || !o.alive || !me.alive || w.t > f.huntUntil || Math.hypot(o.x - me.x, o.y - me.y) > 700) {
      f.state = me.alive ? 'land' : 'circle';
      f.prey = null;
      // (after a guard it is ready to guard again almost at once, and its hunting rest is not used up)
      if (f.guard) f.guardAt = w.t + 0.8;
      else f.huntAt = w.t + pw.gap;
      f.guard = false;
      f.nextAt = Math.max(f.nextAt, w.t + 1.5);
    } else {
      // at its head, striking again and again
      tx = o.x + Math.cos(o.a) * 8;
      ty = o.y + Math.sin(o.a) * 8;
      speed = 700;
      high = 0.1;
      if (Math.hypot(tx - f.x, ty - f.y) < radiusOf(o.L) + 18 && w.t >= f.peckAt) {
        f.peckAt = w.t + CFG.FALCON_PECK_S;
        f.peck = 1;
        const take = Math.max(3, Math.round(o.L * pw.peck));
        // (a snake that was coming for him is deterred by the first strike: it runs from him for a while)
        if (f.guard && !f.deterred) {
          f.deterred = true;
          o.fearUntil = w.t + pw.deter;
          o.chasing = -1;
          f.huntUntil = Math.min(f.huntUntil, w.t + 1.2);
          w.notes.push({ type: 'falconDeter', id: o.id, x: o.x, y: o.y });
        }
        if (o.L - take <= 6) {
          w.notes.push({ type: 'falconPeck', x: o.x, y: o.y, kill: true });
          die(w, o, me, 'falcon');
        } else {
          grow(w, o, -take);
          w.notes.push({ type: 'falconPeck', x: o.x, y: o.y, take });
        }
      }
    }
  } else if (f.state === 'land' || (perch && f.state === 'come')) {
    // down onto his head
    tx = ax;
    ty = ay;
    const d = Math.hypot(tx - f.x, ty - f.y);
    speed = Math.min(620, 200 + d * 2.5);
    high = d < 120 ? 0.1 : 0.7;
    if (!me.alive) f.state = 'circle';
    else if (d < 14) {
      if (f.state === 'come') w.notes.push({ type: 'falconLand', x: ax, y: ay });
      f.state = 'perch';
    }
  }
  if (f.state === 'perch') {
    // riding on his head, wings folded
    f.x = ax;
    f.y = ay;
    f.a = me.a;
    f.h += Math.max(-2.2 * dt, Math.min(2.2 * dt, 0.05 - f.h));
    f.peck = Math.max(0, (f.peck || 0) - dt * 4);
    if (!me.alive) {
      f.state = 'circle';
      return;
    }
    if (w.t >= f.until) {
      f.state = 'leave';
      w.notes.push({ type: 'falconLeave' });
      return;
    }
    // a small snake near him: the hunt
    if (CFG.FALCON_HUNT && w.t >= (f.huntAt || 0)) {
      let prey = null;
      let pd = CFG.FALCON_HUNT_R;
      for (const o of w.snakes) {
        if (o === me || !o.alive || !o.bot || o.boss || o.L >= me.L || o.L > pw.prey) continue;
        const d = Math.hypot(o.x - me.x, o.y - me.y);
        if (d < pd) {
          pd = d;
          prey = o;
        }
      }
      if (prey) {
        falconStrike(w, f, prey, false);
        return;
      }
    }
    if (w.t >= f.nextAt) {
      const best = falconFood(w, me);
      if (best) {
        f.food = best;
        f.state = 'dive';
      } else f.nextAt = w.t + 1;
    }
    return;
  }
  if ((!perch && f.state === 'come') || f.state === 'circle') {
    // round and round over his head (over the place he fell, while he is down)
    const cx = me.alive ? me.x : me.fallen ? me.fallen.x : me.x;
    const cy = me.alive ? me.y : me.fallen ? me.fallen.y : me.y;
    const ang = w.t * 1.25;
    tx = cx + Math.cos(ang) * 105;
    ty = cy + Math.sin(ang) * 105;
    const d = Math.hypot(tx - f.x, ty - f.y);
    speed = Math.min(520, 150 + d * 2.2);
    if (f.state === 'come' && d < 60) f.state = 'circle';
    if (w.t >= f.until) {
      f.state = 'leave';
      w.notes.push({ type: 'falconLeave' });
    } else if (f.state === 'circle' && me.alive && w.t >= f.nextAt) {
      const best = falconFood(w, me);
      if (best) {
        f.food = best;
        f.state = 'dive';
      } else f.nextAt = w.t + 1;
    }
  }
  // it turns towards where it is going (quickly, but never in one jump), and flies
  const want = Math.atan2(ty - f.y, tx - f.x);
  const turn = 7 * dt;
  f.a += Math.max(-turn, Math.min(turn, angDiff(want, f.a)));
  const step = Math.min(speed * dt, Math.hypot(tx - f.x, ty - f.y));
  // (close to what it is after, it goes straight to it, so it never circles a food for ever)
  const near2 = Math.hypot(tx - f.x, ty - f.y) < 70;
  f.x += Math.cos(near2 ? want : f.a) * step;
  f.y += Math.sin(near2 ? want : f.a) * step;
  f.h += Math.max(-2.2 * dt, Math.min(2.2 * dt, high - f.h));
  f.speed = speed;
  f.peck = Math.max(0, (f.peck || 0) - dt * 4);
  f.flap += dt * (f.state === 'grab' || f.state === 'hunt' ? 24 : f.state === 'carry' || f.state === 'come' || f.state === 'leave' || f.state === 'land' ? 15 : 0);
}
/** The best food the falcon can reach for him: not what he is about to eat himself, not at the field's edge. */
function falconFood(w, me) {
  foodNear(w, me.x, me.y, CFG.FALCON_REACH, near);
  let best = null;
  let bestScore = 0;
  for (const food of near) {
    const dm = Math.hypot(food.x - me.x, food.y - me.y);
    if (dm < 70 || Math.hypot(food.x, food.y) > w.R - 30) continue;
    const score = food.v * (food.big ? 3 : 1) + 40 / (dm + 40);
    if (score > bestScore) {
      bestScore = score;
      best = food;
    }
  }
  return best;
}

// ---------------------------------------------------------------- the boss, and the bounty

/** The boss's attack: a warning, then the boss comes for the pupil alone until one of three endings. */
function bossTick(w) {
  if (!CFG.BOSS || w.titans) return;
  const me = w.snakes[0];
  const b = w.boss;
  if (!b) {
    if (w.bossDone || w.event || !me.alive || me.ghostT > 0) return;
    // (w.bossFrom: a test may bring it early, see ?try=boss in game.js)
    if (w.t < (w.bossFrom == null ? CFG.BOSS_FROM : w.bossFrom) || w.t < w.bossAgainAt || me.L < CFG.BOSS_AT) return;
    // (never in the storm, and not while a price is on the pupil's head: one hunt at a time)
    if (w.t > CFG.ROUND - CFG.STORM - CFG.BOSS_S - CFG.BOSS_WARN - 2) return;
    if (w.bounty && w.bounty.id === 0) return;
    w.bossDone = true;
    w.boss = { phase: 'warn', at: w.t + CFG.BOSS_WARN, until: 0, snake: null };
    // no number event opens during the attack
    w.nextEventAt = Math.max(w.nextEventAt, w.t + CFG.BOSS_WARN + CFG.BOSS_S + 8);
    w.notes.push({ type: 'boss', phase: 'warn' });
    return;
  }
  if (b.phase === 'warn') {
    if (w.t < b.at) return;
    if (!me.alive) {
      // he fell before it came: it will come another time
      w.boss = null;
      w.bossDone = false;
      w.notes.push({ type: 'bossEnd', result: 'off', x: 0, y: 0 });
      return;
    }
    b.snake = bossIn(w, me);
    b.phase = 'run';
    b.until = w.t + CFG.BOSS_S;
    b.from = w.t;
    // (it comes for him ALONE: the other snakes keep out of his way until it has gone)
    w.graceUntil = Math.max(w.graceUntil, b.until);
    w.notes.push({ type: 'boss', phase: 'run', x: b.snake.x, y: b.snake.y });
    return;
  }
  const s = b.snake;
  if (b.phase === 'leave') {
    // its time was up: it turns away and fades, then it is gone
    if (w.t < b.at && s.alive) return;
    w.boss = null;
    s.alive = false;
    w.snakes = w.snakes.filter((o) => o !== s);
    return;
  }
  bossMode(w, s, me);
  let result = null;
  // the three endings: the boss crashed, the pupil fell, the time ran out
  if (!s.alive) result = 'defeat';
  else if (!me.alive) result = 'lost';
  else if (w.t >= b.until) result = 'survive';
  if (!result) return;
  if (result === 'survive') grow(w, me, CFG.BOSS_PRIZE);
  w.nextEventAt = Math.max(w.nextEventAt, w.t + 10);
  // (the other snakes come back into his way a few seconds after it is over)
  w.graceUntil = Math.min(w.graceUntil, w.t + 4);
  w.notes.push({ type: 'bossEnd', result, x: s.x, y: s.y, prize: result === 'survive' ? CFG.BOSS_PRIZE : 0, skin: s.skin, n: s.bossN, id: s.id, mode: s.mode });
  if (result === 'survive' && CFG.BOSS_LEAVES) {
    // (it goes away by itself: whatever it was doing, it comes up, turns from him and leaves)
    b.phase = 'leave';
    b.at = w.t + CFG.BOSS_LEAVE_S;
    s.mode = 'leave';
    s.left = w.t;
    s.locked = false;
    s.again = 0;
    return;
  }
  w.boss = null;
  s.alive = false;
  w.snakes = w.snakes.filter((o) => o !== s);
  // (he fell to it: it does not come back this round. BOSS_RETURN = true would bring it back once, later.)
  if (result === 'lost' && CFG.BOSS_RETURN && !w.bossBack) {
    w.bossBack = true;
    w.bossDone = false;
    w.bossAgainAt = w.t + 30;
  }
}

/** The boss begins to aim a dash (one of `left` still to come). */
function bossAim(w, s, rage) {
  const triple = s.move === 'triple';
  s.mode = 'aim';
  s.locked = false;
  s.lockS = triple ? CFG.BOSS_TRIPLE_LOCK_S : CFG.BOSS_LOCK_S;
  s.dashS = triple ? CFG.BOSS_TRIPLE_DASH_S : CFG.BOSS_DASH_S;
  s.modeUntil = w.t + (triple ? CFG.BOSS_TRIPLE_AIM_S : CFG.BOSS_AIM_S) * rage;
  w.notes.push({ type: 'bossAim' });
}
/** One ring or fan of venom leaves the boss's mouth. */
function bossSpit(w, s, ring, turn) {
  const n = ring ? CFG.BOSS_BURST_N : CFG.BOSS_SPIT_N;
  const r = radiusOf(s.L);
  for (let i = 0; i < n; i++) {
    const a = ring ? s.spitA + turn + (i / n) * TAU : s.a + (n > 1 ? i / (n - 1) - 0.5 : 0) * CFG.BOSS_SPIT_FAN;
    w.shots.push({ x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r, vx: Math.cos(a) * CFG.BOSS_SHOT_SPEED, vy: Math.sin(a) * CFG.BOSS_SHOT_SPEED, until: w.t + CFG.BOSS_SHOT_S });
  }
  w.notes.push({ type: 'bossShot', x: s.x, y: s.y });
}

/** The boss's pattern: chase → its next move → dizzy → chase … */
/** Which stage of its fight the boss should be in now (1, 2 or 3): by the clock or by its hearts, whichever is further. */
export function bossStage(w, s) {
  if (!CFG.BOSS_STAGES) return 1;
  // (for the boss demo: s.stageHold keeps it in one stage until the demo moves it on)
  if (s.stageHold) return s.stageHold;
  const el = w.boss ? w.t - (w.boss.from == null ? w.boss.until - CFG.BOSS_S : w.boss.from) : 0;
  const byTime = el >= CFG.BOSS_STAGE_AT[1] ? 3 : el >= CFG.BOSS_STAGE_AT[0] ? 2 : 1;
  const lost = 1 - s.hearts / Math.max(1, s.heartsMax);
  const byHearts = lost >= 2 / 3 - 1e-9 ? 3 : lost >= 1 / 3 - 1e-9 ? 2 : 1;
  return Math.max(byTime, byHearts);
}
/** A move is over: dizzy (the only time it can be hurt), or, furious, straight into the next move. */
function bossRest(w, s, secs) {
  if (s.chain > 0) {
    s.chain--;
    s.mode = 'chase';
    s.modeUntil = w.t + 0.45;
    return;
  }
  s.mode = 'tired';
  s.modeUntil = w.t + secs;
}
/** His head was caught by the boss's venom (a star, the whirl): a share of his length is gone, and he is slow for a moment. */
function bite(w, me, x, y) {
  const lose = Math.min(Math.round(Math.max(6, me.L * CFG.BOSS_BITE)), Math.max(0, Math.round(me.L - CFG.START)));
  grow(w, me, -lose);
  me.slowT = Math.max(me.slowT, CFG.BOSS_BITE_SLOW_S);
  me.hurtT = CFG.HURT_S;
  const each = Math.max(1, Math.round(lose / 16));
  for (let i = 0; i < 8; i++) addFood(w, { x: x + (w.rng() - 0.5) * 110, y: y + (w.rng() - 0.5) * 110 }, each, true);
  w.notes.push({ type: 'venom', lose, x: me.x, y: me.y });
}
const shot = (w, x, y, a, speed, secs, ice) => w.shots.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, until: w.t + secs, ice: !!ice });
/** The map's own move begins: shown on the ground first (s.spec says what and where), then it happens. */
function specialStart(w, s, me, rage) {
  const kind = s.move;
  const tell = CFG.BOSS_SPECIAL_TELL_S * rage;
  const run = kind === 'whirl' ? CFG.BOSS_WHIRL_S : kind === 'spiral' ? CFG.BOSS_SPIRAL_S : kind === 'wave' ? 1.1 : kind === 'stars' ? 0.28 * CFG.BOSS_STAR_N + 0.3 : 0.3;
  s.mode = 'special';
  s.locked = false;
  const sp = { kind, from: w.t, fireAt: w.t + tell, last: w.t, n: 0, a0: w.rng() * TAU };
  if (kind === 'wave') {
    const N = CFG.BOSS_WAVE_N;
    sp.gap = 1 + Math.floor(w.rng() * (N - 3));
    sp.gap2 = (sp.gap + 3 + Math.floor(w.rng() * (N - 6))) % (N - 2);
    if (sp.gap2 < 1) sp.gap2 = 1;
  } else if (kind === 'stars') {
    // one where he is, one where he is heading, the rest round him
    sp.marks = [];
    for (let i = 0; i < CFG.BOSS_STAR_N; i++) {
      const a = i === 1 ? me.a : sp.a0 + (i / CFG.BOSS_STAR_N) * TAU;
      const d = i === 0 ? 0 : i === 1 ? 170 : 130 + w.rng() * 150;
      sp.marks.push({ x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d, at: sp.fireAt + i * 0.28, done: false });
    }
  }
  s.spec = sp;
  s.modeUntil = w.t + tell + run;
  w.notes.push({ type: 'bossAim' });
}
/** The map's own move, step by step. */
function specialTick(w, s, me) {
  const sp = s.spec;
  if (!sp) return;
  const dt = Math.min(0.1, w.t - sp.last);
  sp.last = w.t;
  s.locked = w.t >= sp.fireAt - 0.4;
  if (w.t < sp.fireAt) return;
  const open = me.alive && me.ghostT <= 0;
  const r = radiusOf(s.L);
  if (sp.kind === 'whirl') {
    const dx = s.x - me.x;
    const dy = s.y - me.y;
    const d = Math.hypot(dx, dy);
    if (open && d < CFG.BOSS_WHIRL_R && d > 1) {
      const pull = CFG.BOSS_WHIRL_PULL * (0.45 + 0.55 * (1 - d / CFG.BOSS_WHIRL_R));
      me.x += (dx / d) * pull * dt;
      me.y += (dy / d) * pull * dt;
      if (d < r + radiusOf(me.L) + 26 && !sp.bit) {
        // at the middle: bitten, and the whirl is spent
        sp.bit = true;
        if (me.shieldT <= 0) bite(w, me, me.x, me.y);
        s.modeUntil = Math.min(s.modeUntil, w.t + 0.25);
      }
    }
  } else if (sp.kind === 'spiral') {
    const want = Math.floor((w.t - sp.fireAt) / 0.12);
    while (sp.n <= want) {
      for (let arm = 0; arm < 2; arm++) {
        const a = sp.a0 + sp.n * 0.12 * CFG.BOSS_SPIRAL_TURN + arm * Math.PI;
        shot(w, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, a, CFG.BOSS_SHOT_SPEED * 0.8, CFG.BOSS_SHOT_S);
      }
      if (sp.n % 5 === 0) w.notes.push({ type: 'bossShot', x: s.x, y: s.y });
      sp.n++;
    }
  } else if (sp.kind === 'wave') {
    const row = (gap) => {
      const N = CFG.BOSS_WAVE_N;
      for (let i = 0; i < N; i++) {
        if (i === gap || i === gap + 1) continue;
        const off = (i - (N - 1) / 2) * CFG.BOSS_WAVE_GAP;
        shot(w, sp.x + Math.cos(sp.a) * 30 - Math.sin(sp.a) * off, sp.y + Math.sin(sp.a) * 30 + Math.cos(sp.a) * off, sp.a, CFG.BOSS_SHOT_SPEED * 0.85, 2.3);
      }
      w.notes.push({ type: 'bossShot', x: s.x, y: s.y });
    };
    if (sp.n === 0) {
      sp.a = s.a;
      sp.x = s.x;
      sp.y = s.y;
      row(sp.gap);
      sp.n = 1;
    } else if (sp.n === 1 && w.t >= sp.fireAt + 0.75) {
      row(sp.gap2);
      sp.n = 2;
    }
  } else if (sp.kind === 'stars') {
    for (const m of sp.marks) {
      if (m.done || w.t < m.at) continue;
      m.done = true;
      w.notes.push({ type: 'bossErupt', x: m.x, y: m.y });
      if (open && me.shieldT <= 0 && Math.hypot(me.x - m.x, me.y - m.y) < CFG.BOSS_STAR_R + radiusOf(me.L) * 0.4) bite(w, me, m.x, m.y);
    }
  } else if (sp.kind === 'frost' && sp.n === 0) {
    sp.n = 1;
    const N = CFG.BOSS_FROST_N;
    for (let i = 0; i < N; i++) {
      const a = s.a + (i / (N - 1) - 0.5) * CFG.BOSS_FROST_FAN;
      shot(w, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, a, CFG.BOSS_SHOT_SPEED, CFG.BOSS_SHOT_S, true);
    }
    w.notes.push({ type: 'bossShot', x: s.x, y: s.y });
    // (and it follows its breath with a dash, with no rest between)
    s.chain = Math.max(s.chain, 1);
    s.forceMove = 'dash';
  }
}
function bossMode(w, s, me) {
  if (!s.alive || !me.alive) return;
  if (s.mode === 'special') specialTick(w, s, me);
  // (each stage is quicker than the last)
  const rage = CFG.BOSS_STAGE_PACE[(s.stage || 1) - 1];
  // the next stage: between two moves it stops and roars
  const want = bossStage(w, s);
  if (want > (s.stage || 1) && s.mode === 'chase') {
    s.stage = Math.min(3, (s.stage || 1) + 1);
    s.mode = 'roar';
    s.chain = 0;
    s.roarAt = w.t;
    s.modeUntil = w.t + CFG.BOSS_ROAR_S;
    w.notes.push({ type: 'bossStage', stage: s.stage, x: s.x, y: s.y });
    return;
  }
  if (s.again && w.t >= s.again) {
    // the second ring of a burst, between the lines of the first
    s.again = 0;
    bossSpit(w, s, true, Math.PI / CFG.BOSS_BURST_N);
  }
  if (s.mode === 'under') {
    // the ring on the ground follows him, then stands still: there it will come up
    s.locked = w.t >= s.modeUntil - CFG.BOSS_UNDER_LOCK_S;
    if (!s.locked) {
      const dx = me.x - s.mark.x;
      const dy = me.y - s.mark.y;
      const dm = Math.hypot(dx, dy);
      const go = Math.min(dm, CFG.BOSS_UNDER_FOLLOW * (w.t - s.markT));
      if (dm > 0.01) {
        s.mark.x += (dx / dm) * go;
        s.mark.y += (dy / dm) * go;
      }
    }
    s.markT = w.t;
  }
  if (w.t < s.modeUntil) return;
  const d = Math.hypot(me.x - s.x, me.y - s.y);
  if (s.mode === 'chase') {
    // (it attacks only a pupil it can see and reach)
    if (d > CFG.BOSS_NEAR || (me.hidden && d > 150)) return;
    // (stage 1: only its first move; after that all of them in turn)
    s.move = (s.stage || 1) === 1 && CFG.BOSS_STAGES ? s.moves[0] : s.moves[s.moveK % s.moves.length];
    s.moveK++;
    // (furious: this move and the next one with no rest between)
    if (!s.chainOn) {
      s.chain = CFG.BOSS_STAGE_CHAIN[(s.stage || 1) - 1];
      s.chainOn = s.chain > 0;
    } else s.chainOn = s.chain > 0;
    if (s.forceMove) {
      s.move = s.forceMove;
      s.forceMove = null;
      s.moveK--;
    } else {
      // (the map's own move: the first thing in its last stage, then every few moves)
      const own = CFG.BOSS_SPECIALS && CFG.BOSS_STAGES && s.stage === 3 ? CFG.BOSS_SPECIAL[w.map] : '';
      if (own && s.specK++ % CFG.BOSS_SPECIAL_EVERY === 0) {
        s.moveK--;
        s.move = own;
        specialStart(w, s, me, rage);
        return;
      }
    }
    s.locked = false;
    if (s.move === 'spit' || s.move === 'burst') {
      s.mode = 'spit';
      s.spitA = w.rng() * TAU;
      s.modeUntil = w.t + CFG.BOSS_SPIT_S * rage;
      w.notes.push({ type: 'bossAim' });
    } else if (s.move === 'burrow') {
      s.mode = 'under';
      s.mark = { x: s.x, y: s.y };
      s.markT = w.t;
      s.wentDown = w.t;
      s.modeUntil = w.t + CFG.BOSS_UNDER_S * rage;
      w.notes.push({ type: 'bossUnder', x: s.x, y: s.y });
    } else {
      s.combo = s.move === 'triple' ? 3 : 1;
      bossAim(w, s, rage);
    }
  } else if (s.mode === 'aim') {
    // down the lane it locked on; never off the field
    const a = s.a;
    s.locked = false;
    const dashLen = CFG.SPEED * CFG.BOSS_DASH * s.dashS;
    if (Math.hypot(s.x + Math.cos(a) * dashLen, s.y + Math.sin(a) * dashLen) > w.R - 90) {
      s.mode = 'chase';
      s.modeUntil = w.t + 2;
      return;
    }
    s.ta = a;
    // (armoured while it dashes: see collide)
    s.mode = 'dash';
    s.modeUntil = w.t + s.dashS;
    w.notes.push({ type: 'bossDash' });
  } else if (s.mode === 'dash') {
    s.combo--;
    if (s.combo > 0) bossAim(w, s, rage);
    else bossRest(w, s, CFG.BOSS_TIRED_S);
  } else if (s.mode === 'spit') {
    const ring = s.move === 'burst';
    bossSpit(w, s, ring, 0);
    if (ring) s.again = w.t + 0.5;
    s.locked = false;
    // (a short dizziness: spitting costs it less than a dash)
    bossRest(w, s, CFG.BOSS_TIRED_S * 0.5);
  } else if (s.mode === 'under') {
    // up it comes, where the ring stood: whoever's head is there falls (a shield holds)
    s.x = s.mark.x;
    s.y = s.mark.y;
    s.a = Math.atan2(me.y - s.y, me.x - s.x);
    s.ta = s.a;
    for (const p of s.pts) {
      p.x = s.x;
      p.y = s.y;
    }
    s.locked = false;
    bossRest(w, s, CFG.BOSS_TIRED_S);
    // (it is not hurt by a body that happened to lie where it came up: only by one laid before it afterwards)
    s.shieldT = Math.max(s.shieldT, 0.9);
    w.notes.push({ type: 'bossErupt', x: s.x, y: s.y });
    if (d >= 0 && me.ghostT <= 0 && Math.hypot(me.x - s.x, me.y - s.y) < CFG.BOSS_ERUPT_R + radiusOf(me.L) * 0.4) {
      if (me.shieldT > 0) me.shieldT = Math.max(me.shieldT, 0.6);
      else if (w.t >= w.safeUntil) die(w, me, s, 'boss');
    }
  } else if (s.mode === 'special') {
    s.locked = false;
    s.spec = null;
    // (after its own move it is always dizzy: his chance; only the frost breath runs on into its dash)
    if (!s.forceMove) s.chain = 0;
    bossRest(w, s, CFG.BOSS_TIRED_S);
  } else {
    s.mode = 'chase';
    // (the rest between two moves is shorter in each stage)
    s.modeUntil = w.t + (3.5 + w.rng() * 2.5) * CFG.BOSS_STAGE_GAP[(s.stage || 1) - 1];
  }
}

/** The venom in the air: it flies straight; a rock stops it, the pupil's body stops it, his head is bitten. */
function shotsTick(w, dt) {
  const me = w.snakes[0];
  const rm = radiusOf(me.L);
  const open = me.alive && me.ghostT <= 0;
  for (const q of w.shots) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (q.mine) {
      powerShot(w, q);
      continue;
    }
    if (w.t >= q.until || Math.hypot(q.x, q.y) > w.R) q.dead = true;
    else if (rockAt(w.land, q.x, q.y, 5)) {
      q.dead = true;
      w.notes.push({ type: 'shotEnd', x: q.x, y: q.y });
    } else if (open && Math.abs(q.x - me.x) < bodyLenOf(me.L) + 40 && Math.abs(q.y - me.y) < bodyLenOf(me.L) + 40) {
      if (Math.hypot(q.x - me.x, q.y - me.y) < rm * 0.7 + 9) {
        q.dead = true;
        if (me.shieldT > 0) w.notes.push({ type: 'shotEnd', x: q.x, y: q.y });
        else if (q.ice) {
          // the frost breath: frozen for a while, nothing lost
          me.slowT = Math.max(me.slowT, CFG.BOSS_FROST_S);
          w.notes.push({ type: 'frozen', x: me.x, y: me.y });
        } else {
          // bitten: a share of his length is gone (it lies about him as food), and he is slow for a moment
          const lose = Math.min(Math.round(Math.max(6, me.L * CFG.BOSS_BITE)), Math.max(0, Math.round(me.L - CFG.START)));
          grow(w, me, -lose);
          me.slowT = Math.max(me.slowT, CFG.BOSS_BITE_SLOW_S);
          me.hurtT = CFG.HURT_S;
          const each = Math.max(1, Math.round(lose / 16));
          for (let i = 0; i < 8; i++) addFood(w, { x: q.x + (w.rng() - 0.5) * 110, y: q.y + (w.rng() - 0.5) * 110 }, each, true);
          w.notes.push({ type: 'venom', lose, x: me.x, y: me.y });
        }
        continue;
      }
      const hit = rm * 0.8 + 7;
      for (let i = 2; i < me.pts.length; i += 2) {
        const p = me.pts[i];
        if (Math.abs(p.x - q.x) < hit && Math.abs(p.y - q.y) < hit && Math.hypot(p.x - q.x, p.y - q.y) < hit) {
          // (his own scales stop it: the head is what must be kept out of its way)
          q.dead = true;
          w.notes.push({ type: CFG.HIT_CLEAR ? 'shotBlock' : 'shotEnd', x: q.x, y: q.y });
          break;
        }
      }
    }
  }
  w.shots = w.shots.filter((q) => !q.dead);
}

// ---------------------------------------------------------------- the pupil's boss powers (CFG.POWERS, DESIGN §22)

/** The pupil uses a boss's power he won in its exam. Only one at a time. True if it began. */
export function usePower(w, s, kind) {
  if (!CFG.POWERS || !s.alive || (w.power && w.power.until > w.t)) return false;
  const p = { kind, from: w.t, until: w.t + 1, n: 0, a0: s.a };
  const speed = CFG.BOSS_SHOT_SPEED * 1.15;
  const r = radiusOf(s.L);
  if (kind === 'whirl') {
    p.until = w.t + CFG.POWER_WHIRL_S;
    s.fx.magnet = Math.max(s.fx.magnet || 0, CFG.POWER_WHIRL_S);
  }
  else if (kind === 'spiral') p.until = w.t + CFG.BOSS_SPIRAL_S;
  else if (kind === 'wave') {
    // a wall of venom going the way he looks
    const N = CFG.BOSS_WAVE_N;
    const nx = -Math.sin(s.a);
    const ny = Math.cos(s.a);
    for (let i = 0; i < N; i++) {
      const off = (i - (N - 1) / 2) * CFG.BOSS_WAVE_GAP;
      w.shots.push({ x: s.x + Math.cos(s.a) * (r + 14) + nx * off, y: s.y + Math.sin(s.a) * (r + 14) + ny * off, vx: Math.cos(s.a) * speed, vy: Math.sin(s.a) * speed, until: w.t + CFG.BOSS_SHOT_S, mine: true });
    }
  } else if (kind === 'frost') {
    const N = CFG.BOSS_FROST_N;
    for (let i = 0; i < N; i++) {
      const a = s.a + (i / (N - 1) - 0.5) * CFG.BOSS_FROST_FAN;
      w.shots.push({ x: s.x + Math.cos(a) * (r + 14), y: s.y + Math.sin(a) * (r + 14), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, until: w.t + CFG.BOSS_SHOT_S, mine: true, ice: true });
    }
  } else if (kind === 'stars') {
    // a ring on the nearest computer snakes' heads (where they are going), then a star lands in each
    const near = w.snakes.filter((o) => o.bot && !o.boss && o.alive && o.ghostT <= 0 && Math.hypot(o.x - s.x, o.y - s.y) < 900).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
    p.marks = near.slice(0, CFG.POWER_STAR_N).map((o, i) => ({ x: o.x, y: o.y, at: w.t + 1.1 + i * 0.25, done: false, on: o }));
    if (!p.marks.length) p.marks.push({ x: s.x + Math.cos(s.a) * 220, y: s.y + Math.sin(s.a) * 220, at: w.t + 1.1, done: false });
    p.until = w.t + 1.6 + p.marks.length * 0.25;
  } else return false;
  w.power = p;
  w.notes.push({ type: 'power', kind, x: s.x, y: s.y });
  return true;
}
/** A computer snake is caught by the pupil's power: a share of its length is gone (lying about as food). */
function powerBite(w, o, x, y) {
  const lose = Math.max(0, Math.min(Math.round(Math.max(6, o.L * CFG.POWER_BITE)), Math.round(o.L - 6)));
  if (lose > 0) grow(w, o, -lose);
  o.slowT = Math.max(o.slowT, CFG.BOSS_BITE_SLOW_S);
  o.hurtT = CFG.HURT_S;
  const each = Math.max(1, Math.round(lose / 12));
  for (let i = 0; i < 8; i++) addFood(w, { x: x + (w.rng() - 0.5) * 110, y: y + (w.rng() - 0.5) * 110 }, each, true);
  w.notes.push({ type: 'powerHit', lose, x: o.x, y: o.y });
}
/** One of the pupil's own venom shots: it bites a computer snake's head; the boss shrugs it off. */
function powerShot(w, q) {
  if (w.t >= q.until || Math.hypot(q.x, q.y) > w.R) {
    q.dead = true;
    return;
  }
  if (rockAt(w.land, q.x, q.y, 5)) {
    q.dead = true;
    w.notes.push({ type: 'shotEnd', x: q.x, y: q.y });
    return;
  }
  for (const o of w.snakes) {
    if (!o.bot || !o.alive || o.ghostT > 0 || (o.boss && (o.mode === 'under' || o.mode === 'leave'))) continue;
    if (Math.abs(o.x - q.x) > 80 || Math.abs(o.y - q.y) > 80) continue;
    if (Math.hypot(o.x - q.x, o.y - q.y) > radiusOf(o.L) * 0.8 + 12) continue;
    q.dead = true;
    if (o.boss || o.shieldT > 0) w.notes.push({ type: 'shotBlock', x: q.x, y: q.y });
    else if (q.ice) {
      o.slowT = Math.max(o.slowT, CFG.POWER_FROST_S);
      w.notes.push({ type: 'frozen', x: o.x, y: o.y, them: true });
    } else powerBite(w, o, q.x, q.y);
    return;
  }
}
/** The pupil's power, step by step (the whirl pulls, the spiral spins, the stars land). */
function powerTick(w, dt) {
  const p = w.power;
  const me = w.snakes[0];
  if (w.t >= p.until || !me.alive) {
    w.power = null;
    return;
  }
  if (p.kind === 'whirl') {
    const R = CFG.POWER_WHIRL_R;
    // the sand turns round him: the computer snakes near are dragged towards his coils (the food comes by his magnet, set in usePower)
    for (const o of w.snakes) {
      if (!o.bot || o.boss || !o.alive || o.ghostT > 0) continue;
      const dx = me.x - o.x;
      const dy = me.y - o.y;
      const d = Math.hypot(dx, dy);
      if (d < R && d > 1) {
        const pull = CFG.BOSS_WHIRL_PULL * 0.8 * (0.45 + 0.55 * (1 - d / R));
        o.x += (dx / d) * pull * dt;
        o.y += (dy / d) * pull * dt;
      }
    }
  } else if (p.kind === 'spiral') {
    const want = Math.floor((w.t - p.from) / 0.12);
    const speed = CFG.BOSS_SHOT_SPEED * 1.15;
    const r = radiusOf(me.L);
    while (p.n < want) {
      p.n++;
      for (let arm = 0; arm < 2; arm++) {
        const a = p.a0 + p.n * 0.12 * CFG.BOSS_SPIRAL_TURN + arm * Math.PI;
        w.shots.push({ x: me.x + Math.cos(a) * (r + 14), y: me.y + Math.sin(a) * (r + 14), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, until: w.t + CFG.BOSS_SHOT_S, mine: true });
      }
    }
  } else if (p.kind === 'stars') {
    for (const m of p.marks) {
      // (each ring follows its snake until a moment before the star lands: then it stands, and a quick snake may slip out)
      if (!m.done && m.on && m.on.alive && w.t < m.at - 0.3) {
        m.x = m.on.x + Math.cos(m.on.a) * 40;
        m.y = m.on.y + Math.sin(m.on.a) * 40;
      }
      if (m.done || w.t < m.at) continue;
      m.done = true;
      w.notes.push({ type: 'starFall', x: m.x, y: m.y, mine: true });
      for (const o of w.snakes) {
        if (!o.bot || o.boss || !o.alive || o.ghostT > 0 || o.shieldT > 0) continue;
        if (Math.hypot(o.x - m.x, o.y - m.y) < CFG.BOSS_STAR_R + radiusOf(o.L) * 0.4) powerBite(w, o, m.x, m.y);
      }
    }
  }
}

/** The boss comes onto the field: big, in the map's prize skin, behind the pupil and well away from him. */
function bossIn(w, me) {
  const s = newSnake(w, w.snakes.length, true);
  s.kind = 'boss';
  s.boss = true;
  const spec = bossSpec(w.map, w.bossN);
  s.skin = spec.skin;
  s.bossN = spec.n;
  s.moves = spec.moves;
  s.moveK = 0;
  s.specK = 0;
  s.spec = null;
  s.forceMove = null;
  s.fast = spec.speed;
  s.combo = 0;
  s.again = 0;
  // (big, but not so long that its body alone fences him in: what kills is what it DOES)
  const L = Math.max(170, Math.min(250, Math.round(me.L * 1.3)));
  // behind him first, then round to the sides, until a spot inside the field and out of the sea is found
  let x = 0;
  let y = 0;
  for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, Math.PI]) {
    const a = me.a + Math.PI + off;
    x = me.x + Math.cos(a) * 640;
    y = me.y + Math.sin(a) * 640;
    if (Math.hypot(x, y) < w.R - 220 && !(w.land.sea && inSea(w.land, x, y + 80))) break;
    x = 0;
    y = 0;
  }
  s.x = x;
  s.y = y;
  s.a = Math.atan2(me.y - y, me.x - x);
  s.ta = s.a;
  s.L = L;
  s.maxL = L;
  s.alive = true;
  // (it cannot be hurt in its first moments, so it never dies of where it happened to appear)
  s.shieldT = 2.5;
  s.mode = 'chase';
  s.modeUntil = w.t + 3;
  s.react = 0.1;
  s.hearts = spec.hearts;
  s.heartsMax = spec.hearts;
  s.stage = 1;
  s.chain = 0;
  s.chainOn = false;
  s.pts = [];
  const n = Math.ceil(bodyLenOf(L) / CFG.SEG);
  for (let i = 1; i <= n; i++) s.pts.push({ x: s.x - Math.cos(s.a) * i * CFG.SEG, y: s.y - Math.sin(s.a) * i * CFG.SEG });
  w.snakes.push(s);
  return s;
}

/** The bounty: put a price on a snake that is far ahead; pay it out when its time is up. */
function bountyTick(w) {
  if (!CFG.BOUNTY) return;
  const b = w.bounty;
  if (b) {
    const s = w.snakes[b.id];
    if (s && s.alive && w.t >= b.until) {
      // nobody made it fall: it keeps the price itself
      w.bounty = null;
      w.bountyAt = w.t + CFG.BOUNTY_GAP;
      if (s.id === 0) w.bountyMeAt = w.t + CFG.BOUNTY_GAP_ME;
      grow(w, s, b.value);
      w.notes.push({ type: 'bountyEnd', id: s.id, by: s.id, value: b.value, result: 'kept', x: s.x, y: s.y });
    }
    return;
  }
  if (w.t < w.bountyAt || w.event || w.R < CFG.R || w.t > CFG.ROUND - CFG.STORM - 5) return;
  w.bountyAt = w.t + 2;
  let top = null;
  let second = null;
  for (const s of w.snakes) {
    if (!s.alive || s.boss) continue;
    if (!top || s.L > top.L) {
      second = top;
      top = s;
    } else if (!second || s.L > second.L) second = s;
  }
  if (!top || !second || top.L < CFG.BOUNTY_MIN || top.L < second.L * CFG.BOUNTY_AHEAD) return;
  // (one hunt at a time for the pupil: no price on his head while the boss is after him)
  if (top.id === 0 && (w.boss || top.ghostT > 0 || w.t < w.bountyMeAt)) return;
  const value = Math.round(Math.min(120, 20 + top.L * 0.3));
  w.bounty = { id: top.id, value, until: w.t + CFG.BOUNTY_S };
  w.notes.push({ type: 'bounty', id: top.id, value });
}

/** Where a new small food goes: anywhere, but on the snow map often on the lake, and never in the sea. */
function foodSpot(w) {
  const lk = w.land.lake;
  if (lk && w.rng() < LAND.LAKE_FOOD) {
    const th = w.rng() * TAU;
    const d = Math.sqrt(w.rng()) * lakeEdge(lk, th) * 0.94;
    return { x: lk.x + Math.cos(th) * d, y: lk.y + Math.sin(th) * d };
  }
  let p = pointIn(w, 0.97);
  for (let tries = 0; tries < 6 && inSea(w.land, p.x, p.y); tries++) p = pointIn(w, 0.97);
  return p;
}

/** Keep the small food topped up, and clear what the storm has covered. */
function keepFood(w) {
  for (let i = 0; i < 2 && w.foodCount < CFG.FOOD * (w.R / CFG.R) ** 2; i++) {
    const p = foodSpot(w);
    if (Math.hypot(p.x, p.y) < w.R * 0.97) addFood(w, p, 1);
  }
  if (w.R < CFG.R && Math.floor(w.t * 4) !== Math.floor((w.t - 0.02) * 4)) {
    for (const cell of w.cells.values()) {
      for (let i = cell.length - 1; i >= 0; i--) {
        const f = cell[i];
        if (Math.hypot(f.x, f.y) > w.R) {
          cell.splice(i, 1);
          if (!f.big) w.foodCount--;
        }
      }
    }
  }
}

/** The last minute: a sandstorm closes the field to a little over half its width, so the round ends in a fight. */
function storm(w) {
  if (w.attract) return;
  const t0 = CFG.ROUND - CFG.STORM;
  if (w.t < t0) return;
  if (!w.stormTold) {
    w.stormTold = true;
    w.notes.push({ type: 'storm' });
  }
  const k = Math.min(1, (w.t - t0) / (CFG.STORM - 10));
  w.R = CFG.R * (1 - 0.45 * k);
  w.oases = w.oases.filter((o) => Math.hypot(o.x, o.y) < w.R - 90);
}

/** Question oases: up to three glowing spots; the pupil's head going in opens ONE question. */
function oases(w, dt) {
  const me = w.snakes[0];
  for (let i = 0; i < w.oasisAt.length; i++) {
    if (w.oases.length >= CFG.OASES || w.R < 520) break;
    if (w.oasisAt[i] >= 0 && w.t >= w.oasisAt[i]) {
      let p = pointIn(w, 0.8);
      for (let tries = 0; tries < 25; tries++) {
        const far = Math.hypot(p.x - me.x, p.y - me.y) > 420;
        const clear = w.oases.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 500) && landFree(w.land, p.x, p.y);
        if (far && clear) break;
        p = pointIn(w, 0.8);
      }
      w.oases.push({ id: ++w.oasisId, x: p.x, y: p.y, r: CFG.OASIS_R, born: w.t });
      w.oasisAt[i] = -1;
    }
  }
  // (no question opens in the middle of the boss's attack: the oasis waits for him)
  if (!me.alive || me.ghostT > 0 || (w.boss && w.boss.snake)) return;
  for (const o of w.oases) {
    if (Math.hypot(o.x - me.x, o.y - me.y) < o.r) {
      w.oases = w.oases.filter((x) => x !== o);
      const slot = w.oasisAt.indexOf(-1);
      if (slot >= 0) w.oasisAt[slot] = w.t + CFG.OASIS_WAIT;
      w.notes.push({ type: 'oasis', x: o.x, y: o.y });
      break;
    }
  }
}

// ---------------------------------------------------------------- the three short events

function events(w, dtReal) {
  const me = w.snakes[0];
  const ev = w.event;
  if (!ev) {
    const stormSoon = !w.attract && w.t > CFG.ROUND - CFG.STORM - 30;
    if (w.t >= w.nextEventAt && !stormSoon && (w.attract || me.alive)) startEvent(w);
    return;
  }
  ev.clock += dtReal;
  if (ev.phase === 'intro') {
    if (ev.clock >= CFG.INTRO_S) {
      ev.phase = 'run';
      ev.clock = 0;
      w.notes.push({ type: 'eventRun', kind: ev.type });
    }
    return;
  }
  if (ev.type === 'rain') rain(w, ev);
  if (ev.type === 'runaway') runaway(w, ev, dtReal);
  if (ev.clock >= ev.length || (ev.type === 'runaway' && !w.runaway)) endEvent(w);
}

function startEvent(w) {
  const type = w.attract ? 'rain' : w.eventOrder[w.eventN % w.eventOrder.length];
  w.eventN++;
  const ev = { type, phase: 'intro', clock: 0, length: type === 'rain' ? CFG.RAIN_S : type === 'duel' ? CFG.DUEL_S : CFG.RUNAWAY_S };
  w.event = ev;
  const me = w.snakes[0];
  if (type === 'rain') {
    ev.rule = rainRule(w.grade, w.rng, w.lastRain, CFG.WEAK_RULES ? w.weak : null);
    w.lastRain = ev.rule.kind;
    w.fruits = [];
    // the first fruits: half right, half wrong, mixed
    const wants = shuffle(Array.from({ length: CFG.FRUITS }, (_, i) => i % 2 === 0), w.rng);
    for (const want of wants) addFruit(w, want);
  } else if (type === 'duel') {
    const alive = w.snakes.filter((s) => s.alive);
    const cards = dealCards(alive.length, w.grade, w.rng);
    // the pupil's card is the first one (near the middle of the values)
    const order = [...alive].sort((a, b) => a.id - b.id);
    order.forEach((s, i) => {
      s.card = cards[i];
      s.believe = {};
      s.cd = {};
    });
  } else {
    const a = w.rng() * TAU;
    const d = 380 + w.rng() * 160;
    let x = me.x + Math.cos(a) * d;
    let y = me.y + Math.sin(a) * d;
    const far = Math.hypot(x, y);
    if (far > w.R - 150) {
      x *= (w.R - 150) / far;
      y *= (w.R - 150) / far;
    }
    w.runaway = { x, y, a, wig: 0 };
  }
  w.notes.push({ type: 'event', kind: type, title: ev.rule ? ev.rule.title : '' });
}

function endEvent(w) {
  const ev = w.event;
  if (ev.type === 'duel') {
    for (const s of w.snakes) {
      s.card = null;
      // bodies kill again only once every head is clear of them (a short shield that lasts while on a body)
      if (s.alive) s.shieldT = Math.max(s.shieldT, 1.5);
    }
    w.safeUntil = w.t + 1;
  }
  w.fruits = [];
  w.fruitDue = [];
  w.runaway = null;
  w.event = null;
  w.nextEventAt = w.t + CFG.EVENT_GAP + w.rng() * 12;
  w.notes.push({ type: 'eventEnd', kind: ev.type });
}

function addFruit(w, wantRight) {
  const me = w.snakes[0];
  const ev = w.event;
  let p = null;
  for (let tries = 0; tries < 40; tries++) {
    const a = w.rng() * TAU;
    const d = 170 + w.rng() * 380;
    const q = { x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d };
    if (Math.hypot(q.x, q.y) > w.R - 110) continue;
    if (w.fruits.some((f) => Math.hypot(f.x - q.x, f.y - q.y) < 120)) continue;
    // (on open ground first: not on a rock, in the water or in a bush; near the end of the tries anywhere will do)
    if (tries < 30 && !landFree(w.land, q.x, q.y, 45)) continue;
    p = q;
    break;
  }
  if (!p) return;
  const item = ev.rule.make(wantRight);
  w.fruits.push({ id: ++w.fruitId, x: p.x, y: p.y, val: item.val, ok: item.ok, why: item.why, born: w.t, shape: Math.floor(w.rng() * 4) });
}

function rain(w, ev) {
  for (const s of w.snakes) {
    if (!s.alive) continue;
    const reach = radiusOf(s.L) + 26;
    for (const f of w.fruits) {
      if (Math.abs(f.x - s.x) > reach || Math.hypot(f.x - s.x, f.y - s.y) > reach) continue;
      w.fruits = w.fruits.filter((x) => x !== f);
      grow(w, s, f.ok ? 10 : -5);
      w.fruitDue.push(w.t + 0.8);
      w.notes.push({ type: 'fruit', id: s.id, ok: f.ok, why: f.why, val: f.val, x: f.x, y: f.y });
      break;
    }
  }
  while (w.fruitDue.length && w.fruitDue[0] <= w.t) {
    w.fruitDue.shift();
    const rights = w.fruits.filter((f) => f.ok).length;
    addFruit(w, rights < w.fruits.length / 2);
  }
}

/** The golden runaway flees from the pupil, a little faster than a plain snake, slower than a boost. */
function runaway(w, ev, dt) {
  const g = w.runaway;
  const me = w.snakes[0];
  if (!g || !me.alive) return;
  const dx = g.x - me.x;
  const dy = g.y - me.y;
  const dist = Math.hypot(dx, dy);
  if (dist < radiusOf(me.L) + 22 && !(me.ghostT > 0)) {
    w.runaway = null;
    w.notes.push({ type: 'caught', x: g.x, y: g.y });
    return;
  }
  g.wig += dt * 9;
  let want = Math.atan2(dy, dx) + Math.sin(g.wig * 0.35) * 0.7;
  // it will not run out of the field: near the edge it turns along it
  const far = Math.hypot(g.x, g.y);
  if (far > w.R - 170) want = Math.atan2(-g.y, -g.x) + (angDiff(want, Math.atan2(-g.y, -g.x)) > 0 ? 1.1 : -1.1);
  g.a += Math.max(-5 * dt, Math.min(5 * dt, angDiff(want, g.a)));
  // It runs in short bursts and then stops to catch its breath, so a pupil who keeps after it catches it even
  // without the speed boost (the burst and rest times are a guess, to be tuned by feel).
  g.tire = (g.tire || 0) + dt;
  if (g.tire > 3.2) g.tire = 0;
  const resting = g.tire > 2.2;
  const speed = resting ? 25 : dist < 420 ? 185 : 70;
  g.x += Math.cos(g.a) * speed * dt;
  g.y += Math.sin(g.a) * speed * dt;
  g.run = speed > 100;
}

// ---------------------------------------------------------------- what each map does (js/land.js)

const ease = (k) => k * k * (3 - 2 * k);
/**
 * The beach: the tide. Low water, a warning, the sea rises over half the field (a snake in it is slow), stays,
 * then falls and leaves a line of pearls where it stood, and a chest that holds a question.
 */
function tide(w) {
  const land = w.land;
  const T = land.tide;
  if (!LAND.TIDE) return;
  const el = w.t - T.at;
  if (T.phase === 'low') {
    // (no new tide once the storm has begun: the field is small enough)
    if (w.R < CFG.R || w.attract) return;
    if (!T.told && w.t >= T.at - LAND.TIDE_WARN) {
      T.told = true;
      w.notes.push({ type: 'tide', phase: 'warn' });
    }
    if (w.t >= T.at) {
      T.phase = 'rise';
      T.at = w.t;
      land.chests = [];
      w.notes.push({ type: 'tide', phase: 'rise' });
    }
  } else if (T.phase === 'rise') {
    land.level = land.low + (land.high - land.low) * ease(Math.min(1, el / LAND.TIDE_RISE));
    if (el >= LAND.TIDE_RISE) {
      T.phase = 'hold';
      T.at = w.t;
    }
  } else if (T.phase === 'hold') {
    if (el >= LAND.TIDE_HOLD) {
      T.phase = 'fall';
      T.at = w.t;
      // what the sea leaves behind: pearls along its highest line, and a chest a little above it
      const reach = Math.sqrt(Math.max(0, w.R * w.R - land.high * land.high)) - 120;
      const pearls = more(land, LAND.PEARLS, 1);
      for (let i = 0; i < pearls; i++) {
        const x = -reach + ((i + 0.5) / pearls) * reach * 2 + (w.rng() - 0.5) * 30;
        const f = addFood(w, { x, y: shoreY(land.high, x) + 16 + (w.rng() - 0.5) * 14 }, LAND.PEARL_V, true);
        f.pearl = true;
      }
      if (LAND.CHESTS) {
        const x = (w.rng() - 0.5) * reach * 1.5;
        land.chests.push({ x, y: shoreY(land.high, x) - 70, born: w.t });
      }
      w.notes.push({ type: 'tide', phase: 'fall' });
    }
  } else {
    land.level = land.high + (land.low - land.high) * ease(Math.min(1, el / LAND.TIDE_FALL));
    if (el >= LAND.TIDE_FALL) {
      T.phase = 'low';
      T.at = w.t + LAND.TIDE_EVERY;
      T.told = false;
    }
  }
  // the sand stays dark where the water has just been
  land.wetTo = Math.min(land.level, land.wetTo + 0.12);
  // the chest: the pupil's head on it opens ONE question
  const me = w.snakes[0];
  // (not in the middle of the boss's attack: the chest waits)
  if (w.attract || !me.alive || me.ghostT > 0 || (w.boss && w.boss.snake)) return;
  for (const c of land.chests) {
    if (Math.hypot(c.x - me.x, c.y - me.y) < radiusOf(me.L) + 34) {
      land.chests = land.chests.filter((x) => x !== c);
      w.notes.push({ type: 'chest', x: c.x, y: c.y });
      break;
    }
  }
}

/** The night: now and then a star falls. It is seen coming; where it lands it leaves star food for whoever gets there. */
function stars(w) {
  const land = w.land;
  if (!LAND.STARS || w.attract) return;
  const me = w.snakes[0];
  if (w.t >= land.nextStar && w.R >= CFG.R * 0.75) {
    land.nextStar = w.t + LAND.STAR_EVERY + w.rng() * 8;
    // within reach of the pupil, so the race is his to win
    let p = null;
    for (let tries = 0; tries < 20; tries++) {
      const a = w.rng() * TAU;
      const d = 320 + w.rng() * 420;
      const q = { x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d };
      if (Math.hypot(q.x, q.y) < w.R - 220) {
        p = q;
        break;
      }
    }
    if (p) {
      land.stars.push({ x: p.x, y: p.y, born: w.t, at: w.t + LAND.STAR_WARN });
      w.notes.push({ type: 'star', x: p.x, y: p.y });
    }
  }
  for (const st of land.stars) {
    if (w.t < st.at) continue;
    land.stars = land.stars.filter((x) => x !== st);
    for (let i = 0; i < LAND.STAR_FOOD; i++) {
      const a = (i / LAND.STAR_FOOD) * TAU + w.rng();
      const d = 14 + w.rng() * 60;
      const f = addFood(w, { x: st.x + Math.cos(a) * d, y: st.y + Math.sin(a) * d }, LAND.STAR_V, true);
      f.star = true;
    }
    w.lure = { x: st.x, y: st.y, until: w.t + 9 };
    land.crater = { x: st.x, y: st.y, at: w.t };
    w.notes.push({ type: 'starLand', x: st.x, y: st.y });
  }
}

/** The night: a right answer lights the whole field for a while. */
export function lightUp(w) {
  if (!w.land.night || !LAND.NIGHT_LIGHT) return false;
  w.land.lightUntil = w.t + LAND.LIGHT_S;
  w.notes.push({ type: 'light' });
  return true;
}
