// "Number Rush", the first game challenge: the rules, with no drawing (runner.js draws it and
// takes the input). A team runs up a road through waves. Each wave: groups of monsters coming
// down at it, rows of two gates whose sums change the team (gates can't be shot: the player must
// work them out), barrels to shoot open for a better weapon, and a boss to shoot down at the end.
// The waves never end; they get harder (and a little faster each wave).
//
// Balance: a wave is planned when it starts, from the team that starts it. Its gates are made
// first; then its best run (every gate right, every barrel broken) and a forgiving run (the 30% of
// gates that would hurt most taken wrong) are played out on paper, and the monsters' and the boss's
// health are set from the forgiving run: a player who gets 70% right can win; fewer, and the wave
// wins.
//
// Shooting is a skill, not something the team does on its own (Motaz, 12 Dec: «I'm depending on being a
// tank instead of being good at shooting»): monsters walk down their own lane, then, a little over halfway,
// stop, crouch (a warning) and POUNCE on the team, wherever it is. A monster not shot down before it
// pounces bites a real piece out of the team (a whole group untouched takes more than half of it), so a big team
// can't just walk through them. Aim pays: a shot in a monster's middle hits twice as hard, fire kept on
// the same monster grows stronger the longer it stays on it, hits knock monsters back a little, and the
// boss has a glowing weak spot that moves.
//
// Positions: x is across the road (0 left edge .. 1 right edge), y is in road pixels from the top
// of the view (things come in above it, at negative y, and move down to the team).
import { makeGate, applyGate, simplifyStep, isCompound } from './math-expr.js';

export const TEAM_Y_SHARE = 0.8; // the team stands this far down the view
const PLAN_VIEW = 760; // the view height the plan assumes (pixels)
const STEER = 1.8; // road widths a second, steering with keys
// The team never goes past three figures (Motaz, 12 Dec: the numbers grew absurd): a gate that would take it past
// fills the "power" instead: each doubling past the cap is one more level of power, each level POWER_STEP more fire.
// (The power is not counted when monsters are made, so it is felt.)
export const TEAM_CAP = 999;
const MAX_PEOPLE = TEAM_CAP;
export const POWER_STEP = 0.15;
const POWER_MAX = 20;
const LENIENCY = 0.3; // the share of gates a player may get wrong and still win
// BALANCE (Motaz, 12 Dec: «you cannot lose»; bosses died too easily). A boss walks in armoured (BOSS_ARMOUR of each
// shot gets through) and, standing, needs BOSS_FIGHT_S seconds of the team's full fire: aiming at its weak spot, a
// barrel, a snowball or a shield is what makes it short and survivable.
const BOSS_FIGHT_S = 8;
const BOSS_ARMOUR = 0.25;
const BOSS_BITE_S = 1.2; // close in, the boss hits the team with its body this often ...
const BOSS_BITE = 0.1; // ... each blow taking this share of the team it found
const BOSS_CLOSE_S = 1.5; // it stays close this long, then backs off ...
const BOSS_FAR_S = 2.6; // ... and shoots from afar this long, then comes back
const ORB_SPEED = 260; // its orbs fly down the road this fast (px a second) ...
const BOSS_ORB = 0.06; // ... and each that hits takes this share of the team
const BASE_FIRE = 4.76; // a team's fire a second, per (people^0.65), with the first weapon
export const PACES = { slow: 1, medium: 2, fast: 4 }; // how fast the road runs, by the player's choice
const BASE_SPEED = 58.8; // road pixels a second at the easy pace, wave 1
export const START_PEOPLE = 20; // a new race's team
const AIM = 0.8; // the share of the team's fire that finds a monster, roughly (they dodge, the player steers for gates too)
const AIM_BEYOND = 0.8; // ... reckoned higher for a player beyond the allowance of mistakes: the wave is meant to win then
const LEAK = 0.08; // the share of the forgiving team a group of monsters may cost it
const UNTOUCHED = 0.85; // a whole group reaching the team untouched would take this share of it
const BITE_CAP = 4; // ... and one monster never more than this part of the team (a quarter)
// The pounce: past this share of the view a monster stops, crouches WIND_S seconds, then leaps at the team
// CHARGE_X times faster, turning towards it (CHARGE_TURN road widths a second): it hits wherever the team is.
export const CHARGE_AT = 0.55;
export const WIND_S = 0.45;
const CHARGE_X = 4.5;
const CHARGE_TURN = 2.4;
// Aim: a shot within the middle CRIT_ZONE of a monster's width hits CRIT_X as hard; fire kept on one
// monster grows up to (1 + FOCUS_X) as hard over FOCUS_S seconds (it starts again after a pause).
const CRIT_ZONE = 0.42;
const CRIT_X = 2;
const FOCUS_S = 1.2;
const FOCUS_X = 0.6;
// Hits push a monster back up the road: about KNOCK px over all the hits it takes, at most KNOCK_MAX a hit.
const KNOCK = 38;
const KNOCK_MAX = 14;
const STREAK_S = 1.3; // kills this close together make a streak (more points, a rising sound)
// The boss's weak spot: a glowing mark that moves to another place on it every BOSS_WEAK_S seconds; shots
// within BOSS_WEAK_R px of it hit BOSS_WEAK_X as hard.
export const BOSS_WEAK_SPOTS = [-50, 0, 50];
const BOSS_WEAK_S = 2.4;
const BOSS_WEAK_R = 20;
const BOSS_WEAK_X = 2.5;
// Exploding barrels (red, a flame on them): the player THROWS them (Motaz: a skill, earned by solving problems): one
// flies up the road ahead of the team and blows up where the monsters walk, hitting every monster within TNT_R px
// hard (closer than half of it: gone) and the boss a little.
export const TNT_R = 125;
// A shield (earned like barrels, by answering the program's questions): for SHIELD_S seconds nothing that reaches
// the team takes anyone (monsters, the boss's blows and orbs, mines).
export const SHIELD_S = 6;
// Every third boss is a BARREL BOSS (Motaz, 12 Dec): a golden barrel on its head, the toughest of them all (SPECIAL_X
// the health, every skill, minions). Halfway down it is dazed (stars) for DAZE_S: the team may escape it then (no barrel,
// no loss: the race goes on) or stay and fight its angrier second half; beaten, it gives one GOLDEN barrel, whose
// blast is GOLD_X wider. (So barrels mostly come from solving questions.)
const SPECIAL_X = 1.7;
const DAZE_S = 4.5;
export const GOLD_X = 1.35;
// Some waves are different (Motaz, 12 Dec): a QUESTION WAVE (three rows of gates in a row in place of a group of
// monsters, a gate and a group), or a MINE RUN: the road speeds up (RUSH_X) for RUSH_S seconds, the team stops
// shooting, and rows of mines come that it sways between; one that it touches takes MINE_HIT of it.
export const RUSH_X = 1.8;
const SWARM_X = 1.5;
const MID_X = 0.65; // a mid boss is this tough of a final one
// BOSS KINDS (Motaz, 12 Dec): the usual one (a weak spot that hops); TAIL: a long tail swings over it with a ball at its
// tip, the only good target (x3; the body takes a third); SHELL: it hides in its shell (shots ping off) and now and
// then puts its head out (hit it then); ORBIT: three shields circle it and stop shots (shoot through the gaps). The
// mid and final bosses take turns among them; each one's health set so the fights last about as long.
// BOSS BLOWS (Motaz, 12 Dec: "a special way of fighting, dodging, hit the button to dodge"): up close, each blow is
// announced: a red circle on the road where the team is (STRIKE_R px), closing for STRIKE_WARN s; then the boss strikes
// there (each animal its own way) and takes STRIKE_HIT of the team it found from whoever is still inside. Stepping out
// is enough; DASHING (the dodge button) at the last moment, from inside, is a PERFECT dodge: the boss is stunned
// STUN_S s and shots hit it COUNTER_X as hard for COUNTER_S s. A dash: a quick jump aside, DASH_S s in which nothing
// touches the team (orbs pass through), then DASH_COOL s before the next.
export const STRIKE_R = 72;
const STRIKE_WARN = 0.8;
const STRIKE_EVERY = 1.7;
const STRIKE_HIT = 0.14;
const STUN_S = 2;
const COUNTER_S = 3;
const COUNTER_X = 2;
const DASH_S = 0.35;
const DASH_COOL = 0.9;
const DASH_DIST = 0.3;
// THE BOSSES (Motaz, 12 Dec: "we really need tons of bosses; whatever you make, don't throw away; if it looks plain,
// put it in front, beaten early; the best ones later"). Mid bosses: the game's first eight characters (its own
// pictures, by look), taking turns between the hopping weak spot and the circling shields. Final bosses: the animals,
// in order; then round again (each round tougher, by wave).
const FINAL_ROSTER = [
  { art: 'lizard', type: 'default' },
  { art: 'jerboa', type: 'tail' },
  // (Every third, a barrel boss: the dragon guarding its gold, breathing fans of fire; the phoenix that rises again
  // once from its ashes, ringed by burning feathers; the falcon. Motaz, 12 Dec: the team's old creatures as bosses.)
  { art: 'dragon', type: 'default' },
  { art: 'turtle', type: 'shell' },
  { art: 'hedgehog', type: 'orbit' },
  { art: 'phoenix', type: 'orbit' },
  { art: 'scorpion', type: 'tail' },
  { art: 'crab', type: 'shell' },
  { art: 'falcon', type: 'default' },
];
const TYPE_HP = { default: 1, tail: 0.7, shell: 0.55, orbit: 0.9 };
// BOSS STAGES (Motaz, 12 Dec: "I kill bosses before they even get to do what makes them exciting"). A boss's health
// comes in stages; at the end of each it breaks off, guarded (shots glance off), backs away and attacks from afar,
// then comes back for the next stage. However strong the team, every boss shows what it does.
const STAGES_FINAL = [2 / 3, 1 / 3];
const STAGES_MID = [0.5];
const GUARD_FAR_S = 4; // (guarded, it shoots from afar this long: two or three volleys)
// A NEW ATTACK EACH STAGE (Motaz, 15 Dec: "every stage gets a new type of attack; be creative; the closer it is to dying,
// the harder"). Stage 1: its blows and its shots. Each break adds one attack, its own for each boss, shown first:
//  - wall: a wall of spikes comes down the road with one gap (wide enough for the team): get into the gap;
//  - meteors: rocks fall on marked circles, one where the team stands: step between them;
//  - quake: two of four lanes of the road glow, then burst: be in a quiet lane;
//  - homing: a shot that follows the team, locks on (turning red), then dives: move once it locks.
// In the last stage it is fierce: it attacks faster, takes a fifth less from shots, and the team may run away
// (no promotion, no bonus). Each attack takes a share of the team (more than its shots): only a very good player
// comes through a final boss whole. (Wave 1's final boss, while pupils learn: three fifths as hard.)
const STAGE_ATTACKS = {
  lizard: ['wall', 'meteors'],
  jerboa: ['quake', 'homing'],
  dragon: ['meteors', 'wall'],
  turtle: ['quake', 'wall'],
  hedgehog: ['homing', 'meteors'],
  phoenix: ['wall', 'homing'],
  scorpion: ['homing', 'quake'],
  crab: ['wall', 'quake'],
  falcon: ['meteors', 'homing'],
};
const HAZARD_HIT = { wall: 0.12, meteors: 0.1, quake: 0.13, homing: 0.1 };
const HAZARD_NEXT = { wall: 1.9, meteors: 1.8, quake: 1.8, homing: 1.7 }; // (seconds to its next volley)
const WALL_SPEED = 210; // px a second down the road
const METEOR_R = 46; // the circles (px)
const METEOR_WARN = 1.15;
const QUAKE_WARN = 1.05;
const HOMING_LOCK = 1.15; // it follows the team this long ...
const HOMING_DIVE = 560; // ... then dives this fast (px a second)
const FIERCE_X = 0.8; // the last stage: shots do this much
const FIERCE_PACE = 0.75; // ... and it attacks this much sooner
const REBIRTH = 0.4; // the phoenix rises again once with this share of its health ...
const ART_HP = { phoenix: 1 / (1 + REBIRTH) }; // ... so it starts with less (the fight as long as the others')
const FIRE_FAN = 0.2; // the dragon's fireballs: three side by side, at least this far apart (a share of the road): slip between
// From wave 2, final bosses wear ARMOUR (ARMOUR_SHARE of their health again): shots only dent it (ARMOUR_DENT of each,
// all of it while it is frozen by a snowball); a barrel's blast smashes it at once. (So barrels, earned by solving
// the program's questions, matter; without one the fight is long, but can still be won.)
const ARMOUR_SHARE = 0.25;
const ARMOUR_DENT = 0.5;
export const ORBIT_R = 74;
/** Does one of an orbit boss's shields (those on the near side, facing the team) stand in front of a shot `dx` px across? */
function orbitBlocks(t, dx) {
  for (let i = 0; i < 3; i++) {
    const a = (t.orbitA || 0) + (i * Math.PI * 2) / 3;
    if (Math.sin(a) > 0 && Math.abs(dx - Math.cos(a) * ORBIT_R) < 17) return true;
  }
  return false;
}
const SNOW_R = 130; // a snowball freezes whatever is this close to where it lands ...
const SNOW_S = 4.5; // ... this long (monsters slower, the boss far slower)
const GROUP_RHYTHM = [0.8, 1.05, 1.3, 1.05];
const WAVE_RHYTHM = [1, 1.12, 0.88, 1.25];
const RUSH_S = 6;
const MINE_HIT = 0.06;
const FIRE_W = 80; // the team's shots spread over this width (px), however many it is and however it's drawn
const FAN = 60; // ... reached this far (px) from where they leave the team
const LANES = 5; // ... in this many lanes: the middle three straight up the road, the outer two
const CONE = (4 * Math.PI) / 180; // ... leaning out this far (degrees), so a monster by the road's edge can be hit
// ... and the middle lane is the aimed one: it hits hardest, the outer ones least (an even spread of the same
// fire, so a volley is worth what it was; aiming means keeping a monster in the middle of it).
const LANE_WEIGHT = [0.45, 0.95, 2.2, 0.95, 0.45];
const BOSS_BONUS = 0.1; // a boss shot down adds this share to the team
const AHEAD = 0.95; // the share of the fire that hits the boss while it's still coming (nearly all: the lanes lean out only a little)
export const SPRINT_X = 1.5; // how much faster the road runs while the player hurries (holds W, or drags up)
export const DOUBLE_S = 10; // "Double damage" lasts this long
const DOUBLE_X = 2;

/**
 * The weapons, from the first to the best. Each feels its own (how often it fires, how many shots,
 * how fast they fly, whether they burst), but what it's worth is set by `dps`: damage a second,
 * x the first weapon's.
 */
const BASE_GUNS = [
  { id: 'pistol', dps: 1, every: 0.5, speed: 820 },
  { id: 'rifle', dps: 1.3, every: 0.22, speed: 950 },
  { id: 'shotgun', dps: 1.65, every: 0.75, speed: 760, pellets: 4, spread: 0.16 },
  { id: 'minigun', dps: 2.1, every: 0.07, speed: 1000 },
  { id: 'rocket', dps: 2.6, every: 1.0, speed: 520, splash: 72, splashShare: 0.6 },
  { id: 'laser', dps: 3.2, every: 0.12, speed: 1500 },
  { id: 'plasma', dps: 4, every: 0.55, speed: 650, splash: 52, splashShare: 0.4 },
  // Lightning jumps from what it hits to the two monsters nearest; ice slows what it hits; the
  // railgun's shot goes through three; a meteor's blast is the widest.
  { id: 'tesla', dps: 4.9, every: 0.3, speed: 1300, chain: 2, chainShare: 0.5 },
  { id: 'freeze', dps: 6, every: 0.18, speed: 1050, chill: 1.5 },
  { id: 'railgun', dps: 7.3, every: 0.8, speed: 2200, pierce: 3 },
  { id: 'meteor', dps: 8.9, every: 0.9, speed: 560, splash: 90, splashShare: 0.7 },
];
const GUN_ROUNDS = 4; // after the meteor launcher, the weapons come round again: golden, crystal, cosmic
/** Every weapon there is, in the order barrels give them: each round the same kinds, stronger. `base`: which kind; `tier`: which round. */
export const GUNS = Array.from({ length: BASE_GUNS.length * GUN_ROUNDS }, (_, g) => {
  const base = g % BASE_GUNS.length;
  const last = BASE_GUNS.length - 1;
  return { ...BASE_GUNS[base], base, tier: Math.floor(g / BASE_GUNS.length), dps: g <= last ? BASE_GUNS[g].dps : BASE_GUNS[last].dps * Math.pow(1.22, g - last) };
});

/**
 * The monsters, and the wave each first comes in: how tough (health ×), how fast (× the road),
 * how big (px across), and how it moves. `dodge`: how fast it sidesteps out of the team's line of fire
 * (road widths a second): a team standing still lets them by; one that follows them shoots them down.
 */
export const MONSTERS = [
  { id: 'blob', from: 1, hp: 1, speed: 1.1, size: 44, dodge: 0.24 },
  // (Motaz, 12 Dec: the creatures that were the team's pictures come from the other side now: phoenixes, fast and
  // weaving; dragons, big and slow.)
  { id: 'phoenix', from: 2, hp: 0.9, speed: 1.35, size: 50, zigzag: true, dodge: 0.3 },
  { id: 'dragon', from: 3, hp: 3, speed: 0.75, size: 60, dodge: 0.12 },
  { id: 'spiky', from: 4, hp: 1.6, speed: 0.95, size: 46, dodge: 0.2 },
  // (The light, fast ones zigzag and dart away: harder to aim at. The heavy ones barely bother.)
  { id: 'bat', from: 7, hp: 0.6, speed: 1.6, size: 42, zigzag: true, dodge: 0.5 },
  { id: 'beetle', from: 12, hp: 2.8, speed: 0.75, size: 52, dodge: 0.14 },
  { id: 'ghost', from: 18, hp: 1.3, speed: 1.25, size: 46, zigzag: true, dodge: 0.5 },
  { id: 'golem', from: 25, hp: 5, speed: 0.6, size: 64, dodge: 0.08 },
];
const monsterKind = (id) => MONSTERS.find((m) => m.id === id) || MONSTERS[0];

/**
 * Ranks: the team is shown as one kind of unit at a time, from six ranks each worth ten of the one
 * below: peasants, soldiers, knights, tanks, helicopters, dragons. How many are drawn is the count's
 * first figure, of the rank its size has reached: 7 is seven peasants, 19 one soldier, 20 two, 100
 * one knight, 4,000 four tanks. (Its strength is the real count; the picture just keeps it clear.)
 */
export const RANK_WORTH = Array.from({ length: 40 }, (_, i) => 10 ** i);
export const RANKS = 10; // kinds of unit pictured by the art (10: cave people, added after)
/**
 * The team's ladder of civilization (Motaz, 12 Dec): cave people, farmers, knights, soldiers, tanks, helicopters,
 * jets, robots, starships (the art's unit numbers); after the starship, again from the cave in the next round's
 * colours. (The dragon and the phoenix left the team: they are enemies and bosses now.)
 */
// (Motaz, 12 Dec, later: "build tons of them, so the player doesn't feel a limit; no repeating in other colours".)
// Twenty-four eras, by history: cave people, hunters, farmers, Pharaoh's guards, ancient warriors, desert warriors,
// ninjas, knights, cannoneers, musketeers, pirates, soldiers, biplanes, tanks, armoured cars, helicopters, special
// forces, jets, astronauts, robots, hover tanks, future troopers, flying saucers, starships. (The art's numbers.)
export const LADDER = [10, 11, 0, 14, 12, 15, 16, 2, 17, 13, 18, 1, 19, 3, 20, 4, 21, 7, 22, 6, 23, 24, 25, 9];
// Past the last era the team is not repainted or sent back to the cave: it gains armour and gear, a piece a step.
export const KITS = 10;
const FOOT_UNITS = new Set([0, 1, 2, 10, 11, 12, 13, 14, 15, 16, 18, 21, 22, 24]);
/** The units on foot (they hold the team's weapon). */
export const onFoot = (base) => FOOT_UNITS.has(base);
/**
 * The team's rank (0 for 1-9, 1 for 10-99, ...), the kind of unit it shows (`base`), which round of the ladder
 * (`tier`), and how many to draw. `up`: steps the picture climbs beyond that (Motaz, 12 Dec: the team stops at 999,
 * so its later units were never seen: each power level and each final boss beaten moves the team up the ladder
 * of pictures, tanks, helicopters, dragons ...; a look only: its strength is the count and the power).
 */
export function rankOf(people, up = 0) {
  const n = Math.max(1, Math.floor(people));
  let rank = 0;
  while (rank < RANK_WORTH.length - 1 && n >= RANK_WORTH[rank + 1]) rank++;
  const count = Math.min(9, Math.max(1, Math.floor(n / RANK_WORTH[rank])));
  // (Motaz, 12 Dec: earned, not given: every race starts in the cave; each final boss beaten, one step on.)
  const shown = Math.min(LADDER.length - 1 + KITS, Math.max(0, up));
  const era = Math.min(shown, LADDER.length - 1);
  return { rank: shown, base: LADDER[era], tier: 0, kit: shown - era, count };
}
/** How many steps up the ladder of pictures a race has climbed: power levels and final bosses beaten. */
export const lookUp = (run) => run.stars || 0;
/** Each kind of unit's size on the road (px), drawn about its middle (62% of the way down). */
export const UNITS = [
  { w: 44, h: 59 },
  { w: 46, h: 61 },
  { w: 50, h: 67 },
  { w: 62, h: 76 },
  { w: 84, h: 84 },
  { w: 96, h: 90 },
  { w: 80, h: 88 },
  { w: 84, h: 94 },
  { w: 104, h: 95 },
  { w: 88, h: 96 },
  { w: 44, h: 59 }, // (10: cave people)
  { w: 44, h: 59 }, // (11: hunters)
  { w: 46, h: 61 }, // (12: ancient warriors)
  { w: 46, h: 61 }, // (13: musketeers)
  { w: 44, h: 59 }, // (14: Pharaoh's guards)
  { w: 44, h: 59 }, // (15: desert warriors)
  { w: 44, h: 59 }, // (16: ninjas)
  { w: 56, h: 66 }, // (17: cannons)
  { w: 44, h: 59 }, // (18: pirates)
  { w: 90, h: 80 }, // (19: biplanes)
  { w: 58, h: 76 }, // (20: armoured cars)
  { w: 46, h: 61 }, // (21: special forces)
  { w: 46, h: 61 }, // (22: astronauts)
  { w: 66, h: 80 }, // (23: hover tanks)
  { w: 48, h: 64 }, // (24: future troopers)
  { w: 94, h: 72 }, // (25: flying saucers)
];
/** How high the flying kinds (the helicopter, the dragon, the jet, the phoenix, the starship) are drawn over their shadows (px). */
export const HOVER = [0, 0, 0, 0, 22, 26, 0, 30, 28, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 0, 0, 0, 12, 0, 30];
const NOSE = [0, 0, 0, 0, 5.6, 4.5, 0, 2.6, 7, 2.5, 0, 0, 0, 0, 0, 0, 0, 2, 0, 4, 6, 0, 0, 3, 0, 26]; // (how far below its picture's top each one's shots leave it)
/** Where each kind's shots leave it, from its middle (px), drawn `z` × its size: the weapon's tip, the tank's gun, a nose, a mouth. */
export function muzzleOf(rank, z = 1) {
  const u = UNITS[rank];
  if (onFoot(rank)) return { dx: u.w * z * 0.27, dy: -u.h * z * 0.69 };
  return { dx: 0, dy: (-u.h * 0.62 + NOSE[rank]) * z - HOVER[rank] };
}
// The squad's rows, front first, for one to nine units.
const ROWS = [[1], [1], [2], [1, 2], [2, 2], [2, 3], [3, 3], [2, 3, 2], [3, 2, 3], [3, 3, 3]];
/**
 * Where each unit of the team stands, from the team's middle (px): a squad in rows, a little apart,
 * front row first. `z`: how big each is drawn (× its rank's size): a few are drawn bigger than a full
 * squad, so one strong unit looks it.
 */
export function formation(people, roadW = 440, up = 0) {
  const { base: rank, tier, kit, count } = rankOf(people, up);
  const z = 1 + 0.25 * (1 - (count - 1) / 8);
  const w = UNITS[rank].w * z;
  const h = UNITS[rank].h * z;
  const rows = ROWS[count];
  const widest = Math.max(...rows);
  // A gap between them (so each can be seen), but never wider than about half the road.
  const gap = widest > 1 ? Math.max(w * 0.55, Math.min(w * 1.2, (roadW * 0.55 - w) / (widest - 1))) : 0;
  const depth = h * (onFoot(rank) ? 0.66 : 0.62);
  const spots = [];
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i++) {
      // (A little out of line, the same way each time: a squad, not a grid.)
      const k = spots.length;
      const jx = count > 1 ? (((k * 7) % 5) - 2) * w * 0.04 : 0;
      const jy = count > 1 ? (((k * 3) % 5) - 2) * h * 0.03 : 0;
      spots.push({ dx: (i - (n - 1) / 2) * gap + jx, dy: (r - (rows.length - 1) / 2) * depth + jy, rank, tier, kit, z, i: k });
    }
  });
  return spots;
}

/**
 * The team as it is DRAWN (Motaz, 15 Dec: "the soldiers aren't attractive; one figure for 196 looks like nothing"): a
 * crowd, more figures the bigger it is (1-9: that many; then up to 18 on foot, 10 machines), packed into the space the
 * squad takes (at least three figures wide). A picture only: what can hit the team is still `teamRadius`.
 */
export function crowd(people, roadW = 440, up = 0) {
  const base = formation(people, roadW, up);
  const n0 = Math.max(1, Math.floor(people));
  if (n0 <= 9) return base;
  const { rank, tier, kit, z } = base[0];
  const n = Math.min(onFoot(rank) ? 18 : 10, Math.round(9 + 3.9 * Math.log(n0 / 9)));
  const cols = n <= 9 ? 3 : n <= 12 ? 4 : 5;
  const rowsN = Math.ceil(n / cols);
  const w0 = UNITS[rank].w;
  const h0 = UNITS[rank].h;
  const xs = base.map((s) => s.dx);
  const ys = base.map((s) => s.dy);
  const spanX = Math.max(Math.max(...xs) - Math.min(...xs), w0 * z * 1.9);
  const spanY = Math.max(Math.max(...ys) - Math.min(...ys), h0 * z * 0.5);
  const zz = Math.max(0.62, Math.min(z, (spanX + w0 * z) / (cols * w0 * 0.82)));
  const gx = cols > 1 ? spanX / (cols - 1) : 0;
  const gy = rowsN > 1 ? Math.max(h0 * zz * 0.32, spanY / (rowsN - 1)) : 0;
  const spots = [];
  for (let k = 0; k < n; k++) {
    const row = Math.floor(k / cols);
    const inRow = Math.min(cols, n - row * cols);
    const c = k % cols;
    // (A little out of line, the same way each time: a crowd, not a grid.)
    const jx = (((k * 7) % 5) - 2) * w0 * zz * 0.05;
    const jy = (((k * 3) % 5) - 2) * h0 * zz * 0.03;
    spots.push({ dx: (c - (inRow - 1) / 2) * gx + jx, dy: (row - (rowsN - 1) / 2) * gy + jy, rank, tier, kit, z: zz, i: k });
  }
  return spots;
}

/** A seeded random number generator: plain numbers in, so a run can be copied (time warp). */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** How fast the road runs (px a second): the pace the player chose, and 1% faster each wave. */
export const speedOf = (wave, pace = 1) => BASE_SPEED * pace * Math.pow(1.01, wave - 1);
/** The team's fire: damage a second, from how many and which weapon. */
export const firepower = (people, gun) => BASE_FIRE * Math.pow(Math.max(1, people), 0.65) * GUNS[gun].dps;
/** The same with the race's power levels: what the team really fires (monsters and bosses are planned from this). */
const fireOf = (run, people = run.people, gun = run.gun) => firepower(people, gun) * (1 + POWER_STEP * (run.power || 0));
/** Half the width the team takes on the road (px). */
export const teamRadius = (people, roadW = 440, up = 0) => {
  const spots = formation(people, roadW, up);
  return Math.max(...spots.map((s) => Math.abs(s.dx))) + UNITS[spots[0].rank].w * spots[0].z * 0.42;
};
/** How far the team's front reaches up the road from its middle (px). */
export const teamTop = (people, roadW = 440, up = 0) => {
  const spots = formation(people, roadW, up);
  return -Math.min(...spots.map((s) => s.dy)) + UNITS[spots[0].rank].h * spots[0].z * 0.5;
};

/**
 * A new race. `groups`: the operations picked ('add', 'mul', 'pow'); `wave`, `people`, `gun`:
 * where it starts (a continued race starts where it was left).
 */
export function createRun({ groups = ['add'], pace = PACES.medium, wave = 1, people = START_PEOPLE, gun = 0, score = 0, seed = 1, power = 0, stars = 0 } = {}) {
  const run = {
    power, // levels of fire power earned past the cap
    stars, // final bosses beaten (each a step up the ladder of pictures)
    native: true, // (its own era's weapon until it picks one up: cave people throw spears ...)
    powerFill: 0,
    orbs: [], // the boss's shots
    shield: 0, // seconds of shield left
    strike: null, // a boss blow coming: { x, t, max, type }
    dashT: 0, // seconds of a dash left (nothing touches the team)
    dashCool: 0,
    counter: 0, // seconds of double hits on a stunned boss
    rushLeft: 0, // seconds of a mine run left
    mineIn: 0,
    score, // points this race (kept in the run: the time warp takes them back with it)
    combo: 0, // better gates taken in a row
    streak: 0, // monsters shot down in quick succession
    lastKill: -9,
    time: 0, // seconds of play in this race (the game's own clock)
    ids: 0, // (each thing on the road gets a number, kept through the time warp's copies)
    boost: 0, // seconds of "Double damage" left
    sprint: false, // hurrying (the road runs SPRINT_X faster)
    volley: 0,
    groups,
    pace,
    seed,
    wave,
    people,
    gun,
    x: 0.5, // the team, across the road
    target: 0.5, // where it's steered to (pointer)
    steer: 0, // -1 left, 1 right (keys)
    dist: 0,
    events: [],
    next: 0,
    waveStart: 0, // where this wave began (distance)
    waveEnd: 0, // where its boss comes
    things: [], // monsters, gates, barrels, the boss
    shots: [],
    fireIn: 0,
    biteIn: 0,
    rows: 0,
    right: 0, // gates taken the better way (this race)
    gates: 0, // gates passed (this race)
    state: 'play', // 'play' | 'lost'
    news: [], // what just happened, for the screen (sounds, floating words), emptied by it
    boss: null,
  };
  planWave(run);
  return run;
}

/** Plays a wave on paper: the team after each event, gates taken right except on `wrongRows`. */
function playOnPaper(plan, people, gun, wrongRows) {
  let n = people;
  let g = gun;
  const at = [];
  for (const ev of plan) {
    if (ev.kind === 'gates') {
      const outcomes = ev.gates.map((gate) => applyGate(n, gate));
      n = wrongRows.has(ev.row) ? Math.min(...outcomes) : Math.max(...outcomes);
    } else if (ev.kind === 'monsters') {
      // What gets through costs a few (twice what's allowed for, to be safe; and never less than
      // one each, which matters to a small team).
      n = Math.max(1, Math.floor(n * (1 - 2 * LEAK)) - 1);
    } else if (ev.kind === 'mines') {
      n = Math.max(1, Math.floor(n * 0.94));
    }
    // Barrels are broken (the best run gets every weapon there is; missing one is a mistake too).
    else if (ev.kind === 'barrel' && ev.prize === 'gun') g = Math.min(GUNS.length - 1, g + 1);
    at.push({ n: Math.max(1, Math.min(MAX_PEOPLE, n)), gun: g });
  }
  return at;
}

/**
 * The next wave, planned from the team that starts it: what comes and where, the gates' sums,
 * and the monsters' and boss's health from the forgiving run.
 */
function planWave(run) {
  const w = run.wave;
  const rand = rng(run.seed * 7919 + w * 104729);
  // Five rows of gates a wave (so the 30% that may go wrong is a real share: one or two of five).
  // (One barrel a wave: a new weapon each wave, for as long as there are new ones.)
  // A long run (Motaz, 12 Dec: bosses came far too often): a MID boss halfway, the FINAL boss at the end.
  const half = (n) => Array.from({ length: n }, (_, i) => (i % 2 ? 'gates' : 'monsters'));
  const kinds = [...half(22), 'midboss', ...half(22), 'boss'];
  kinds[2] = 'barrel'; // (a new weapon in each half)
  kinds[25] = 'barrel';
  // (From wave 2, now and then a question wave; from wave 3, now and then a mine run.)
  const special = rand();
  const trio = w >= 2 && special < 0.25;
  if (trio) kinds.splice(6, 3, 'gates', 'gates', 'gates');
  else if (w >= 3 && special < 0.5) kinds[4] = 'mines';
  const plan = kinds.map((kind) => ({ kind }));
  if (trio) {
    plan[6].trio = true;
    for (const i of [6, 7, 8]) plan[i].trioRow = true;
  }
  // From wave 3, the last group of a wave is a SWARM: twice as many, packed close, half as tough again in all: a
  // barrel thrown into it is the way (Motaz: barrels are to be used, not hoarded).
  const lastGroup = kinds.lastIndexOf('monsters');
  if (w >= 3 && lastGroup > 0) plan[lastGroup].swarm = true;
  // The gates first: two different outcomes each, and never one that would wipe a team out alone,
  // even a team that has already had the mistakes a wave allows (lows[j]: the smallest team with j
  // wrong so far).
  const allowedWrong = Math.ceil(kinds.filter((k) => k === 'gates').length * LENIENCY);
  run.allowedWrong = allowedWrong;
  run.waveWrong = 0;
  let guess = run.people;
  const onlyMul = !run.groups.includes('add') && run.groups.includes('mul');
  let lows = [run.people, ...Array(allowedWrong).fill(Infinity)];
  let guns = run.gun;
  for (const ev of plan) {
    if (ev.kind === 'gates') {
      ev.row = ++run.rows;
      const lowest = Math.min(...lows.slice(0, allowedWrong));
      for (let tries = 0; tries < 120 && !ev.gates; tries++) {
        const a = makeGate(rand, w, run.groups);
        const b = makeGate(rand, w, run.groups);
        const ra = applyGate(guess, a);
        const rb = applyGate(guess, b);
        if (ra === rb) continue;
        // (24 Dec) «+» against «−» is chosen by the sign alone, with nothing worked out: two rows in three were like that. From wave 3
        // about half are, and the others ask which sum is bigger (+ against +) or which costs less (− against −).
        if (w > 2 && tries < 60 && SIGN_ONLY[a.lead + b.lead] && rand() < 0.6) continue;
        if (Math.min(ra, rb) < Math.max(3, guess * 0.3)) continue; // a mistake hurts, but isn't the end
        if (w === 1 && Math.min(ra, rb) < guess * 0.7) continue; // (in the very first wave, while learning, a mistake costs little)
        if (Math.min(applyGate(lowest, a), applyGate(lowest, b)) < Math.max(5, lowest * 0.3)) continue; // (nor after others)
        // Early on there's always a way forward; later, now and then, both ways cost something.
        if (Math.max(ra, rb) < guess && (w < 4 || rand() < 0.75)) continue;
        // (No runaway growth; in a race of × and ÷ alone, ×3 against ×2 is the real choice it has.)
        if (Math.max(ra, rb) > (onlyMul ? guess * 3 + 1 : Math.max(guess * 2, guess + 40))) continue;
        ev.gates = rand() < 0.5 ? [a, b] : [b, a];
      }
      if (!ev.gates) {
        // (Motaz, 15 Dec: twin gates felt like a balancing trick.) When no fair choice can be found, the row is a
        // GIFT instead: two different good gates, glowing gold, both counted right. Rare by design.
        let a = makeGate(rand, w, run.groups);
        let b = makeGate(rand, w, run.groups);
        for (let tries = 0; tries < 200 && (applyGate(guess, a) < guess || applyGate(guess, b) < guess || applyGate(guess, a) === applyGate(guess, b)); tries++) {
          a = makeGate(rand, w, run.groups);
          b = makeGate(rand, w, run.groups);
        }
        ev.gates = [a, b];
        ev.gift = true;
      }
      // A question wave's rows each ask a quick sum; one gate shows its answer, the other a near miss (which is
      // which is set when the row comes, from the team then: the better gate always has the right answer).
      if (ev.trioRow) ev.quiz = makeQuiz(rand, run.groups);
      const out = (n) => ev.gates.map((g) => applyGate(n, g));
      guess = Math.min(MAX_PEOPLE, Math.max(...out(guess)));
      lows = lows.map((n, j) => Math.min(Number.isFinite(n) ? Math.max(...out(n)) : Infinity, j && Number.isFinite(lows[j - 1]) ? Math.min(...out(lows[j - 1])) : Infinity));
    } else if (ev.kind === 'barrel') {
      // A barrel holds the next weapon; with the best one already held, monsters come instead.
      if (guns < GUNS.length - 1) {
        ev.prize = 'gun';
        guns++;
      } else ev.kind = 'monsters';
    }
  }
  // The forgiving run: every way of getting up to 30% of this wave's gates wrong is played out,
  // and at each point the smallest team any of them would have is the one the wave is set for
  // (an early mistake can cost more than a late one, when the sums multiply).
  const rows = plan.filter((e) => e.kind === 'gates').map((e) => e.row);
  const allowed = Math.ceil(rows.length * LENIENCY);
  const ways = [[]];
  // (At most three wrong rows are tried: a long run has many rows, and more would take too long to work out.)
  for (const row of rows) for (const w2 of [...ways]) if (w2.length < Math.min(allowed, 3)) ways.push([...w2, row]);
  const runs = ways.map((wrong) => playOnPaper(plan, run.people, run.gun, new Set(wrong)));
  // The wave is set for the weakest team the allowance permits (every barrel broken: missing one is
  // a mistake too); a team behind even that, within the allowance, has what comes cut down to its
  // size when it comes (see fair()).
  const easy = plan.map((_, i) => ({ n: Math.min(...runs.map((r) => r[i].n)), gun: runs[0][i].gun }));
  // ... and its best run (every gate right): what a good player meets is set from this, as long as
  // the forgiving team could still come through it.
  const best = runs[0];
  const speed = speedOf(w, run.pace);
  // Monsters come down at about their own speed: the team has this long to shoot a group.
  const unlocked = MONSTERS.filter((m) => w >= m.from);

  let at = run.dist + 240;
  run.waveStart = run.dist;
  plan.forEach((ev, i) => {
    const before = i ? easy[i - 1] : { n: run.people, gun: run.gun };
    const power = fireOf(run, before.n, before.gun);
    const top = i ? best[i - 1] : before;
    const powerBest = fireOf(run, top.n, top.gun);
    ev.at = at;
    ev.seed = Math.floor(rand() * 1e9);
    if (ev.kind === 'monsters') {
      // The newest kinds come more often. (Four or five at first: more to shoot down, each a little lighter.)
      const n = Math.min(16, (4 + Math.min(6, Math.floor(w / 3)) + Math.floor(rand() * 2)) * (ev.swarm ? 2 : 1));
      ev.monsters = [];
      let slow = 0;
      for (let k = 0; k < n; k++) {
        const pick = unlocked[Math.min(unlocked.length - 1, Math.floor(Math.pow(rand(), 0.6) * unlocked.length))];
        ev.monsters.push(pick.id);
        slow += pick.speed;
      }
      // (The time to shoot them is until they pounce, a little over halfway down.)
      const window = (PLAN_VIEW * CHARGE_AT + 140) / (speed * (slow / n)) - 0.3;
      // What the forgiving team can shoot in the time it has (not every shot finds a monster:
      // they spread across the road), and a little more that gets through and costs it people.
      // (The first waves are gentler while the player finds their feet.)
      // Set from the best run (what a player beyond the allowance meets); a player within it gets
      // the same from its own team, worked out when the group comes (see groupBudget()).
      ev.window = window;
      // A rhythm (Motaz, 12 Dec: "sometimes easy, sometimes challenging"): within a wave an easy group, a harder one,
      // a peak; across waves a normal one, a harder one, a breather, a peak, round again. (Gentler only at the very start.)
      const groupNo = plan.slice(0, i).filter((e) => e.kind === 'monsters').length;
      const rhythm = GROUP_RHYTHM[groupNo % GROUP_RHYTHM.length] * WAVE_RHYTHM[(w - 1) % WAVE_RHYTHM.length];
      ev.ease = Math.min(1, 0.9 + 0.02 * (w - 1)) * (w === 1 && groupNo < 2 ? 0.75 : 1) * rhythm; // (the very first two groups: gentler)
      ev.budget = (powerBest * AIM_BEYOND * window + LEAK * top.n) * ev.ease * (ev.swarm ? SWARM_X : 1);
      // A monster that gets through costs people in step with the team, not its raw health (so a
      // small team isn't wiped out by one that slips by): the whole group untouched takes a quarter.
      // (At a fast pace there's hardly time to shoot: a group that gets through costs less.)
      ev.share = UNTOUCHED * Math.min(1, Math.max(0.2, window / 3));
      ev.n = top.n;
      ev.worth = ev.budget / Math.max(1, top.n * ev.share);
      void power;
    } else if (ev.kind === 'barrel') ev.hp = Math.max(6, power * 0.9);
    else if (ev.kind === 'boss' || ev.kind === 'midboss') {
      // It's shot at all the way in, then stands and bites for about BOSS_FIGHT_S.
      const approach = (PLAN_VIEW * TEAM_Y_SHARE - teamTop(before.n) - 60 + 80) / (speed * 0.55);
      // (Its strikes thin the team, and the team's fire with it, as the fight goes on: about four
      // strikes, four tenths of the team, in the forgiving run.)
      // The best run's team stands and fights it for about BOSS_FIGHT_S; the forgiving one longer,
      // never past about seven strikes.
      ev.approach = approach;
      ev.hp = Math.max(40, power * (approach * AHEAD * BOSS_ARMOUR + BOSS_FIGHT_S)) * (ev.kind === 'midboss' ? MID_X : 1);
      ev.n = top.n;
    }
    at += ev.kind === 'gates' ? 520 : ev.kind === 'monsters' ? 440 : ev.kind === 'mines' ? speed * RUSH_X * RUSH_S + 260 : 300;
  });
  run.waveEnd = plan[plan.length - 1].at;
  run.events.push(...plan);
}

/** Puts what an event brings onto the road, just above the view. */
function spawn(run, ev) {
  const rand = rng(ev.seed);
  if (ev.kind === 'mines') {
    run.rushLeft = RUSH_S;
    run.mineIn = 0.9;
    run.news.push({ kind: 'rush' });
    return;
  }
  if (ev.kind === 'gates' && ev.trio) run.news.push({ kind: 'trio' });
  if (ev.kind === 'gates') {
    ev.gates.forEach((g, side) => run.things.push({ kind: 'gate', id: ++run.ids, row: ev.row, side, x: side ? 0.75 : 0.25, y: -70, lead: g.lead, expr: g.expr, gift: !!ev.gift }));
    if (ev.quiz) {
      // A question row: the better gate (for the team now) shows the right answer, the other the near miss.
      const row = run.things.slice(-2);
      const better = applyGate(run.people, row[0]) >= applyGate(run.people, row[1]) ? 0 : 1;
      row.forEach((g, i) => {
        g.answer = i === better ? ev.quiz.ans : ev.quiz.wrong;
        g.quiz = ev.quiz;
      });
    }
  } else if (ev.kind === 'monsters') {
    const total = ev.monsters.reduce((s, id) => s + monsterKind(id).hp, 0);
    // Within the wave's allowance of mistakes, the group is set from the team as it is now (the
    // 30% promise holds, and a strong team still has a fight); beyond it, as planned for the best run.
    const live = within(run);
    const budget = live ? (fireOf(run) * AIM * ev.window + LEAK * run.people) * ev.ease * (ev.swarm ? SWARM_X : 1) : ev.budget;
    const cx = 0.25 + rand() * 0.5; // (a swarm's middle)
    if (ev.swarm) run.news.push({ kind: 'swarm' });
    const worth = live ? budget / Math.max(1, run.people * ev.share) : ev.worth;
    ev.monsters.forEach((id) => {
      const k = monsterKind(id);
      const hp = Math.max(1, Math.round((budget * k.hp) / total));
      run.things.push({ kind: 'monster', id: ++run.ids, type: id, x: ev.swarm ? cx + (rand() - 0.5) * 0.3 : 0.1 + rand() * 0.8, y: ev.swarm ? -40 - rand() * 110 : -40 - rand() * 200, hp, max: hp, worth, look: Math.floor(rand() * 4), phase: rand() * 6 });
    });
  } else if (ev.kind === 'barrel') {
    const hp = Math.round(ev.hp);
    run.things.push({ kind: 'barrel', id: ++run.ids, x: 0.28 + rand() * 0.44, y: -50, hp, max: hp, prize: ev.prize });
  } else if (ev.kind === 'boss' || ev.kind === 'midboss') {
    // (The same for the boss: within the allowance, a fight of about BOSS_FIGHT_S for this team.)
    // (From the team as it is when it comes: about BOSS_FIGHT_S seconds of its full fire once it stands.)
    const hp = Math.round(Math.max(40, fireOf(run) * (ev.approach * AHEAD * BOSS_ARMOUR + BOSS_FIGHT_S)) * WAVE_RHYTHM[(run.wave - 1) % WAVE_RHYTHM.length]);
    const mid = ev.kind === 'midboss';
    const special = !mid && run.wave % 3 === 0;
    // Its kind (Motaz, 12 Dec: not all the same shape): the mid and final bosses take turns among four.
    const pick = mid ? { art: 'sprite', type: run.wave % 2 ? 'default' : 'orbit' } : FINAL_ROSTER[(run.wave - 1) % FINAL_ROSTER.length];
    const type = pick.type;
    const hp2 = Math.round(hp * (special ? SPECIAL_X : mid ? MID_X : 1) * TYPE_HP[type] * (ART_HP[pick.art] || 1));
    const armour = !mid && run.wave >= 2 ? Math.round(hp2 * ARMOUR_SHARE) : 0;
    run.boss = { kind: 'boss', id: ++run.ids, x: 0.5, y: -130, hp: hp2, max: hp2, armour, armourMax: armour, special, mid, type, art: pick.art, aimDx: 0, look: (run.wave - 1) % 8 }; // (eight bosses, in turn)
    run.things.push(run.boss);
    run.news.push({ kind: 'boss', special: run.boss.special });
  }
}

const SIGN_ONLY = { '+−': 1, '−+': 1 };

/** Are this wave's mistakes still within the allowance? */
const within = (run) => run.waveWrong <= run.allowedWrong;

/** Half the width a thing takes on the road, in road pixels. */
export function halfWidth(t, roadW) {
  if (t.kind === 'gate') return roadW * 0.25 - 8;
  if (t.kind === 'boss') return 80;
  if (t.kind === 'barrel') return 46;
  if (t.kind === 'tnt') return 24;
  return monsterKind(t.type).size / 2;
}

/** One step of the game: `dt` seconds, on a road `roadW` wide and a view `viewH` tall (pixels). */
export function step(run, dt, roadW, viewH) {
  if (run.state !== 'play') return;
  dt = Math.min(dt, 0.05);
  const teamY = viewH * TEAM_Y_SHARE;
  const speed = speedOf(run.wave, run.pace) * (run.sprint ? SPRINT_X : 1) * (run.rushLeft > 0 ? RUSH_X : 1);
  // (Its size for blows, orbs and mines is its count's, whatever picture it shows: the climb is a look, not a risk.)
  const r = teamRadius(run.people, roadW);
  const front = teamTop(run.people, roadW);
  const gun = GUNS[run.gun];
  if (run.boost > 0) run.boost = Math.max(0, run.boost - dt);
  run.time = (run.time || 0) + dt;
  if (run.shield > 0) run.shield = Math.max(0, run.shield - dt);
  if (run.dashT > 0) run.dashT = Math.max(0, run.dashT - dt);
  if (run.dashCool > 0) run.dashCool = Math.max(0, run.dashCool - dt);
  if (run.counter > 0) run.counter = Math.max(0, run.counter - dt);
  if (run.rushLeft > 0) {
    // A mine run: rows of mines, each with a way through.
    run.rushLeft = Math.max(0, run.rushLeft - dt);
    if ((run.mineIn -= dt) <= 0 && run.rushLeft > 1) {
      run.mineIn = 0.45;
      const gap = 0.15 + Math.random() * 0.7;
      for (let i = 0; i < 3; i++) {
        const x = 0.1 + Math.random() * 0.8;
        if (Math.abs(x - gap) > 0.2) run.things.push({ kind: 'mine', id: ++run.ids, x, y: -30 });
      }
    }
    if (run.rushLeft === 0) run.news.push({ kind: 'rushEnd' });
  }
  run.roadW = roadW; // (for an exploding barrel's reach)

  // Steering: keys move it, a pointer sets where it heads.
  if (run.steer) run.target = run.target + run.steer * STEER * dt;
  run.x += (run.target - run.x) * Math.min(1, dt * (run.dashT > 0 ? 28 : 10)); // (a dash: fast)
  // (Free to go anywhere, even past the road's edges, as long as half the squad stays on the screen: the play
  // screen says how far that is, xMin and xMax.)
  run.target = Math.min(run.xMax ?? 1, Math.max(run.xMin ?? 0, run.target));
  run.x = Math.min(run.xMax ?? 1, Math.max(run.xMin ?? 0, run.x));

  // Up the road (it stops while the boss stands in the way).
  const blocked = run.boss && run.boss.stopped;
  if (!blocked) run.dist += speed * dt;
  while (run.next < run.events.length && run.dist >= run.events[run.next].at) {
    // The boss waits until the team has been through the wave's last gates (it's set from the team
    // as it is then).
    if ((run.events[run.next].kind === 'boss' || run.events[run.next].kind === 'midboss') && run.things.some((t) => t.kind === 'gate' && !t.used)) break;
    spawn(run, run.events[run.next++]);
  }

  // Firing: a volley, the weapon's damage shared by its shots. The shots leave the units drawn and
  // fan out to the same lanes whatever the team looks like (one big knight covers what nine soldiers
  // do): three straight ahead, where the player aims, and one leaning out to each side.
  run.fireIn -= dt;
  if (run.rushLeft > 0) run.fireIn = Math.min(run.fireIn, 0.05); // (no shooting in a mine run)
  else if (run.fireIn <= 0 && run.people > 0) {
    run.fireIn += gun.every;
    const pellets = gun.pellets || 1;
    const lanes = LANES;
    const dmg = (firepower(run.people, run.gun) * (run.boost > 0 ? DOUBLE_X : 1) * (1 + POWER_STEP * (run.power || 0)) * gun.every) / (lanes * pellets);
    const spots = crowd(run.people, roadW, lookUp(run));
    const tip = muzzleOf(spots[0].rank, spots[0].z);
    // (Each volley a little to one side of the last, so there are no gaps between the lanes.)
    run.volley = ((run.volley || 0) + 1) % 3;
    const shift = ((run.volley - 1) / 3) * (1 / (lanes - 1));
    for (let i = 0; i < lanes; i++) {
      const across = i / (lanes - 1) - 0.5 + shift; // -0.5 (left) .. 0.5 (right)
      const lean = i === 0 ? -CONE : i === lanes - 1 ? CONE : 0;
      const lane = across * FIRE_W;
      // (Each lane's shots come from the unit nearest it, the front row before the ones behind.)
      const from = spots.reduce((best, sp) => (Math.abs(sp.dx + tip.dx - lane) + sp.dy * 0.5 < Math.abs(best.dx + tip.dx - lane) + best.dy * 0.5 ? sp : best));
      const y = teamY + from.dy + tip.dy;
      for (let k = 0; k < pellets; k++) {
        const angle = lean + (pellets === 1 ? 0 : (k / (pellets - 1) - 0.5) * gun.spread);
        run.shots.push({ x: run.x + (from.dx + tip.dx) / roadW, y, y0: y, cx: run.x, ox: from.dx + tip.dx, lx: lane, drift: 0, vx: Math.sin(angle) * gun.speed, v: Math.cos(angle) * gun.speed, dmg: dmg * LANE_WEIGHT[i], core: i === 2, gun: run.gun, big: run.boost > 0, nat: run.native ? spots[0].rank : -1 });
      }
    }
    run.news.push({ kind: 'fire', gun: run.gun });
  }

  // Shots fly up through the gates (they can't be shot) and hit monsters, barrels and the boss.
  for (const s of run.shots) {
    s.y -= s.v * dt;
    s.drift += s.vx * dt;
    const fan = Math.min(1, (s.y0 - s.y) / FAN);
    s.x = s.cx + (s.ox + (s.lx - s.ox) * fan + s.drift) / roadW;
    for (const t of run.things) {
      if (t.dead || t.kind === 'gate' || t.thrown || (t.y < -30 && t.kind !== 'boss') || t === s.last) continue;
      const hw = halfWidth(t, roadW);
      const tall = t.kind === 'boss' ? 56 : hw;
      if (Math.abs((s.x - t.x) * roadW) > hw || Math.abs(s.y - t.y) > tall) continue;
      const g = GUNS[s.gun];
      // (A railgun's shot goes on through, up to its count.)
      if (g.pierce && (s.hits = (s.hits || 0) + 1) < g.pierce) s.last = t;
      else s.dead = true;
      // Aim pays: the middle of a monster (or the boss's weak spot) hits harder, and so does fire kept
      // on the same monster.
      let dmg = s.dmg;
      let crit = false;
      let focus = 0;
      const off = Math.abs((s.x - t.x) * roadW);
      if (t.kind === 'monster') {
        crit = off < hw * CRIT_ZONE;
        if (run.time - (t.lastHit ?? -9) > Math.max(0.3, g.every * 1.6)) t.focusFrom = run.time;
        t.lastHit = run.time;
        focus = Math.min(1, (run.time - t.focusFrom) / FOCUS_S);
        dmg *= (crit ? CRIT_X : 1) * (1 + FOCUS_X * focus);
      } else if (t.kind === 'boss' && !t.stopped) {
        dmg *= BOSS_ARMOUR; // (walking in, armoured)
      } else if (t.kind === 'boss') {
        // Each kind has its own way to be hurt: see BOSS KINDS.
        const dx = (s.x - t.x) * roadW;
        if (t.type === 'orbit' && orbitBlocks(t, dx)) {
          dmg = 0;
          run.news.push({ kind: 'ping', x: s.x, y: t.y + 30 });
        } else if (t.type === 'shell' && !t.open) {
          dmg *= 0.05;
          if (Math.random() < 0.2) run.news.push({ kind: 'ping', x: s.x, y: t.y + 20 });
        } else {
          crit = Math.abs(dx - (t.aimDx || 0)) < BOSS_WEAK_R;
          dmg *= crit ? (t.type === 'tail' ? 3 : t.type === 'shell' ? 2 : BOSS_WEAK_X) : t.type === 'tail' ? 0.5 : 1;
        }
      }
      if (t.kind === 'boss' && run.counter > 0) dmg *= COUNTER_X; // (after a perfect dodge: double hits)
      if (t.kind === 'boss' && t.armour > 0 && t.stopped) {
        // Armour: the shot only dents it (fully, frozen); the boss itself is untouched until it is gone.
        t.armour = Math.max(0, t.armour - dmg * (t.frozen > 0 ? 1 : ARMOUR_DENT));
        t.flash = 0.06;
        if (Math.random() < 0.25) run.news.push({ kind: 'ping', x: s.x, y: t.y + 20 });
        if (t.armour === 0) run.news.push({ kind: 'armourBroken', x: t.x, y: t.y });
        break;
      }
      hurt(run, t, dmg, s.x, false, crit, focus);
      if (g.chill && t.kind === 'monster') t.chill = g.chill;
      if (g.chain) {
        // Lightning jumps on to the nearest monsters.
        const near = run.things
          .filter((o) => o !== t && !o.dead && o.kind === 'monster' && o.y > -30)
          .map((o) => [o, Math.hypot((o.x - t.x) * roadW, o.y - t.y)])
          .filter(([, d]) => d < 130)
          .sort((a, b) => a[1] - b[1])
          .slice(0, g.chain);
        for (const [o] of near) {
          run.news.push({ kind: 'zap', x0: t.x, y0: t.y, x1: o.x, y1: o.y });
          hurt(run, o, s.dmg * g.chainShare, o.x, true);
        }
      }
      // Rockets, plasma and meteors burst: part of the damage to whatever's close.
      if (g.splash) {
        for (const o of run.things) {
          if (o === t || o.dead || o.kind === 'gate' || o.kind === 'barrel' || o.thrown || o.kind === 'mine') continue;
          if (Math.hypot((o.x - t.x) * roadW, o.y - t.y) < g.splash) hurt(run, o, s.dmg * g.splashShare, o.x, true);
        }
        run.news.push({ kind: 'splash', gun: s.gun, x: s.x, y: t.y });
      }
      break;
    }
  }
  run.shots = run.shots.filter((s) => !s.dead && s.y > -80 && s.x > -0.2 && s.x < 1.2);

  // (Monsters walking close together edge apart, so each one can be seen and aimed at.)
  const walking = run.things.filter((t) => t.kind === 'monster' && !t.mode && t.y > -60);
  for (let i = 0; i < walking.length; i++) {
    for (let j = i + 1; j < walking.length; j++) {
      const a = walking[i];
      const b = walking[j];
      if (Math.abs(a.y - b.y) > 50) continue;
      const room = ((halfWidth(a, roadW) + halfWidth(b, roadW)) * 0.95) / roadW;
      const dx = b.x - a.x;
      if (Math.abs(dx) >= room) continue;
      const push = (dx > 0 || (dx === 0 && a.id < b.id) ? 1 : -1) * 0.4 * dt;
      a.x = Math.min(0.95, Math.max(0.05, a.x - push));
      b.x = Math.min(0.95, Math.max(0.05, b.x + push));
    }
  }

  // Things come down the road.
  for (const t of run.things) {
    if (t.dead) continue;
    if (t.flash > 0) t.flash -= dt;
    if (t.kind === 'boss') {
      const fullDt = dt;
      if (t.frozen > 0) {
        t.frozen -= dt;
        dt *= 0.4; // (frozen by a snowball: everything it does, slower)
      }
      // (Motaz, 12 Dec) Close in, it hits the team with its body, as it always did; now and then it backs off up
      // the road and shoots from afar (orbs that can be dodged), sliding about (its weak spot a moving target),
      // then comes back. Later bosses have more: sudden dashes (from wave 4), teleporting (wave 8), wider bursts
      // (wave 12).
      const closeAt = teamY - front - 60;
      const farAt = teamY - front - 270;
      const tier = t.special ? 3 : Math.floor((run.wave - 1) / 4);
      const follow = (rate) => (t.x += Math.sign(run.x - t.x) * Math.min(Math.abs(run.x - t.x), rate * dt));
      if (t.special && t.stopped && !t.dazedOnce && t.hp < t.max * 0.5) {
        // A barrel boss, halfway down: dazed. The team may escape now (escapeBoss) or fight on.
        t.dazedOnce = true;
        t.move = 'daze';
        t.moveIn = DAZE_S;
        run.orbs = [];
        run.news.push({ kind: 'daze', x: t.x, y: t.y });
      }
      if (t.stopped && t.stun > 0) {
        t.stun -= dt; // (stunned by a perfect dodge: it stands, dazed)
      } else if (!t.stopped) {
        t.y = Math.min(closeAt, t.y + speed * 0.55 * dt);
        follow(0.6);
        if (t.y >= closeAt) {
          t.stopped = true;
          t.move = 'close';
          t.moveIn = BOSS_CLOSE_S;
          t.strike = Math.max(1, Math.ceil(run.people * BOSS_BITE));
          run.biteIn = BOSS_BITE_S;
          run.news.push({ kind: 'roar' });
        }
      } else if (t.move === 'daze') {
        if ((t.moveIn -= dt) <= 0) {
          t.move = 'come';
          t.enraged = true;
          run.news.push({ kind: 'bossWind', x: t.x, y: t.y });
        }
      } else if (t.move === 'close') {
        // Up close: announced blows (see BOSS BLOWS).
        follow(0.35);
        if (!run.strike && (t.strikeIn = (t.strikeIn ?? 0.5) - dt) <= 0) {
          t.strikeIn = (STRIKE_EVERY / (t.enraged ? 1.4 : 1)) * (t.fierce ? FIERCE_PACE : 1);
          run.strike = { x: run.x, t: STRIKE_WARN, max: STRIKE_WARN, type: t.type };
          run.news.push({ kind: 'strikeWarn', x: run.x, type: t.type });
        }
        if ((t.moveIn -= dt * (t.enraged ? 1.6 : 1)) <= 0 && !run.strike) t.move = 'back';
      } else if (t.move === 'back') {
        t.y -= 320 * dt;
        if (t.y <= farAt) {
          t.y = farAt;
          t.move = 'far';
          t.moveIn = t.guard ? GUARD_FAR_S : BOSS_FAR_S;
          t.shotIn = 0.5;
          t.goX = t.x;
        }
      } else if (t.move === 'far') {
        // Far off: sliding from side to side, shooting bursts of orbs at the team.
        if (Math.abs(t.goX - t.x) < 0.003) {
          const side = t.x >= 0.5 ? -1 : 1;
          t.goX = Math.min(0.78, Math.max(0.22, t.x + side * (0.2 + 0.2 * ((run.time * 3.7) % 1))));
          t.dash = tier >= 1 && (run.time * 5.3) % 1 < 0.35; // (a sudden dash)
          if (tier >= 2 && (run.time * 7.1) % 1 < 0.3) {
            // Teleport: gone, and there.
            run.news.push({ kind: 'teleport', x0: t.x, x1: t.goX, y: t.y });
            t.x = t.goX;
          }
        }
        t.x += Math.sign(t.goX - t.x) * Math.min(Math.abs(t.goX - t.x), (t.dash ? 1.6 : 0.35) * dt);
        if ((t.shotIn -= dt) <= 0 && t.special && (t.shots2 = (t.shots2 || 0) + 1) % 3 === 0) {
          // A barrel boss calls up minions now and then: three small monsters that come for the team.
          const hp = Math.max(1, fireOf(run) * 0.35);
          const worth = hp / Math.max(0.5, run.people * 0.04);
          for (let i = 0; i < 3; i++) run.things.push({ kind: 'monster', id: ++run.ids, type: 'blob', x: Math.min(0.9, Math.max(0.1, t.x + (i - 1) * 0.14)), y: t.y + 40, hp, max: hp, worth, look: i, phase: i * 2 });
          run.news.push({ kind: 'summon', x: t.x, y: t.y });
          t.shotIn = 1.1;
        } else if (t.shotIn <= 0 && (t.attacks || []).length && nextAttack(t) !== 'basic') {
          // One of the attacks it learned at its stages (see STAGE_ATTACKS).
          const kind = t.attacks[t.atk % t.attacks.length];
          t.atk++;
          const soft = !!t.guard;
          const mild = run.wave === 1 && !t.mid ? 0.6 : 1;
          const at = { kind, soft, mild, hit: HAZARD_HIT[kind] };
          const lane = (x) => Math.min(0.88, Math.max(0.12, x));
          if (kind === 'wall') {
            // (The gap, never where the team is now: it has to move; always reachable.)
            const side = run.x > 0.5 ? -1 : run.x < 0.5 ? 1 : Math.sign(Math.sin(run.time * 9)) || 1;
            const gap = lane(run.x + side * (0.26 + 0.14 * ((run.time * 3.1) % 1)));
            Object.assign(at, { y: t.y + 40, gap, half: Math.max(r * 1.3 + 18, roadW * 0.13) / roadW });
          } else if (kind === 'meteors') {
            const spots = [run.x];
            for (let k = 0; spots.length < 4 && k < 12; k++) {
              const x = lane(0.12 + ((run.time * (2.3 + k * 0.7)) % 1) * 0.76);
              if (spots.every((s) => Math.abs(s - x) * roadW > METEOR_R * 2.3)) spots.push(x);
            }
            Object.assign(at, { spots, t: METEOR_WARN, max: METEOR_WARN });
          } else if (kind === 'quake') {
            const mine = Math.min(3, Math.floor(run.x * 4));
            let other = (mine + 1 + Math.floor((run.time * 5.7) % 3)) % 4;
            if (other === mine) other = (mine + 2) % 4;
            Object.assign(at, { lanes: [mine, other], t: QUAKE_WARN, max: QUAKE_WARN });
          } else {
            Object.assign(at, { x: t.x, y: t.y + 30, lock: HOMING_LOCK });
          }
          (run.hazards ||= []).push(at);
          run.news.push({ kind: 'attack', attack: kind, x: t.x, y: t.y });
          t.shotIn = HAZARD_NEXT[kind] * (t.fierce ? FIERCE_PACE : 1);
        } else if (t.shotIn <= 0 && t.art === 'dragon') {
          // The dragon breathes a fan of fire: three fireballs side by side; the gap between two is the way out.
          const y0 = t.y + 30;
          // (They spread out quickly into three lanes, then fall straight: the gap between two always wide enough for
          // the team as it is, about one and a half times its width; never quite the same place.)
          const gap = Math.max(FIRE_FAN, (3.2 * (r * 0.75 + 10)) / roadW);
          const lean = (((run.time * 3.3) % 1) - 0.5) * 0.12;
          for (const s of [-1, 0, 1]) run.orbs.push({ x: t.x, y: y0, fire: true, vx: 0, lane: run.x + lean + s * gap, soft: !!t.guard });
          run.news.push({ kind: 'orb', fire: true, x: t.x, y: y0 });
          // (Not again until this fire has gone by the team: one gap to find at a time.)
          t.shotIn = Math.max(t.enraged ? 1.1 : 1.5, (teamY - y0) / ORB_SPEED + 0.5);
        } else if (t.shotIn <= 0) {
          const burst = tier >= 3 ? 5 : 3;
          const y0 = t.y + 20;
          const time = Math.max(0.3, (teamY - y0) / ORB_SPEED);
          for (let i = 0; i < burst; i++) {
            const spread = (i - (burst - 1) / 2) * (burst > 3 ? 0.09 : 0.11);
            run.orbs.push({ x: t.x, y: y0 - i * 26, vx: (run.x + spread - t.x) / time, soft: !!t.guard });
          }
          run.news.push({ kind: 'orb', x: t.x, y: y0 });
          t.shotIn = (t.enraged ? 0.85 : t.special ? 1.05 : 1.3) * (t.fierce ? FIERCE_PACE : 1);
        }
        if ((t.moveIn -= dt) <= 0) {
          t.move = 'come';
          run.news.push({ kind: 'bossWind', x: t.x, y: t.y });
        }
      } else {
        // Back down to hit it with its body again.
        t.y += 300 * dt;
        follow(0.6);
        if (t.y >= closeAt) {
          t.y = closeAt;
          t.move = 'close';
          t.moveIn = BOSS_CLOSE_S;
          run.biteIn = 0.5;
          if (t.guard) {
            // Back for its next stage: open to shots again, and a blow first.
            t.guard = false;
            t.strikeIn = 0.3;
            run.news.push({ kind: 'guardDown', x: t.x, y: t.y });
          }
        }
      }
      t.x = Math.min(1 - 85 / roadW, Math.max(85 / roadW, t.x));
      // The weak spot: shown once the boss stands, moving to another place on it now and then.
      if (t.stopped) {
        t.weakIn = (t.weakIn ?? 0) - dt;
        if (t.weakIn <= 0) {
          t.weakIn = BOSS_WEAK_S;
          t.weak = t.weak == null ? 1 : (t.weak + 1 + (Math.floor(run.time * 7.3) % 2)) % BOSS_WEAK_SPOTS.length;
          run.news.push({ kind: 'weak', id: t.id });
        }
      }
      // Where its target is now: the weak spot (hopping), the tip of its swinging tail, or its head (when out).
      if (t.type === 'tail') t.aimDx = Math.sin(run.time * 1.7) * 58;
      else if (t.type === 'shell') {
        t.aimDx = 0;
        if (t.stopped && (t.shellIn = (t.shellIn ?? 2.4) - dt) <= 0) {
          t.open = !t.open;
          t.shellIn = t.open ? 1.7 : 2.4;
          if (t.open) run.news.push({ kind: 'shellOpen', x: t.x, y: t.y });
        }
      } else t.aimDx = t.weak != null ? BOSS_WEAK_SPOTS[t.weak] : 0;
      if (t.type === 'orbit') t.orbitA = (t.orbitA || 0) + dt * 2.1;
      dt = fullDt;
      continue;
    }
    const k = t.kind === 'monster' ? monsterKind(t.type) : null;
    // (Barrels come down a little slower: there's time to steer under one and break it.)
    if (t.thrown) {
      // A thrown barrel flies up the road in an arc and blows up where it lands (a snowball, at its target, and freezes).
      t.fly += dt;
      const k2 = Math.min(1, t.fly / t.flyS);
      t.y = t.from + (t.to - t.from) * k2;
      if (t.kind === 'snow') {
        t.x = t.x0 + (t.tx - t.x0) * k2;
        if (k2 >= 1) freezeAt(run, t, roadW);
        continue;
      }
      if (k2 >= 1) {
        t.thrown = false;
        hurt(run, t, t.hp + 1, t.x, true);
      }
      continue;
    } else if (!k) t.y += speed * (t.kind === 'barrel' ? 0.75 : 1) * dt;
    else {
      t.phase += dt;
      const chill = t.chill > 0 ? 0.55 : 1;
      if (t.chill > 0) t.chill -= dt; // (frozen a while: slower)
      // Knocked back by the hits it took (played out over a moment, not in one jump).
      if (t.kb > 0.05) {
        const back = t.kb * Math.min(1, dt * 18);
        t.y -= back;
        t.kb -= back;
      }
      if (t.mode === 'charge') {
        // Leaping at the team: fast, turning towards it wherever it goes.
        t.y += speed * k.speed * CHARGE_X * chill * dt;
        t.x += Math.sign(run.x - t.x) * Math.min(Math.abs(run.x - t.x), CHARGE_TURN * dt);
      } else if (t.mode === 'wind') {
        // Crouching, about to pounce: the last moment to shoot it down.
        if ((t.windIn -= dt * chill) <= 0) {
          t.mode = 'charge';
          run.news.push({ kind: 'charge', id: t.id, type: t.type, x: t.x, y: t.y });
        }
      } else {
        t.y += speed * k.speed * chill * dt;
        if (t.y >= viewH * CHARGE_AT) {
          t.mode = 'wind';
          t.windIn = WIND_S;
          run.news.push({ kind: 'wind', id: t.id, type: t.type, x: t.x, y: t.y });
        } else if (t.y > -45) {
          // In the team's line of fire, it sidesteps out of it (the player has to steer after it), to
          // the side with room (the one picked, until clear: no dithering), crossing over at a wall.
          const reach = (FIRE_W / 2 + halfWidth(t, roadW) + 12) / roadW;
          if (Math.abs(t.x - run.x) < reach) {
            if (!t.dodge) {
              t.dodge = t.x >= run.x ? 1 : -1;
              if (run.x + t.dodge * reach > 0.92 || run.x + t.dodge * reach < 0.08) t.dodge = -t.dodge;
            }
            t.x += t.dodge * k.dodge * chill * dt;
          } else {
            t.dodge = 0;
            t.x += (0.5 - t.x) * 0.1 * dt; // (and drifts in a little from the edges)
          }
        }
        if (k.zigzag) t.x += Math.cos(t.phase * 3) * 0.12 * dt;
      }
      t.x = Math.min(0.95, Math.max(0.05, t.x));
    }

    if (t.kind === 'gate') {
      // Through the gate on our side of the road.
      if (t.y >= teamY && !t.used) {
        for (const g of run.things) if (g.kind === 'gate' && g.row === t.row) g.used = true;
        const mine = run.things.find((g) => g.kind === 'gate' && g.row === t.row && g.side === (run.x < 0.5 ? 0 : 1));
        const other = run.things.find((g) => g.kind === 'gate' && g.row === t.row && g !== mine);
        const before = run.people;
        // (A mistake hurts, but never takes more than 70% of the team as it is: the promise the plan makes.)
        const raw = Math.max(Math.min(before, Math.ceil(before * 0.3)), applyGate(run.people, mine));
        run.people = Math.min(MAX_PEOPLE, raw);
        mine.picked = true;
        const good = mine.gift || (mine.quiz ? mine.answer === mine.quiz.ans : !other || raw >= applyGate(before, other)); // (a question row: the right answer is right; a gift: both are)
        // Past the cap, the rest becomes power (each doubling past it, a level).
        if (raw > MAX_PEOPLE && run.power < POWER_MAX) {
          run.powerFill += Math.log2(raw / MAX_PEOPLE);
          run.news.push({ kind: 'overflow', fill: Math.min(1, run.powerFill), x: mine.x, y: teamY });
          while (run.powerFill >= 1 && run.power < POWER_MAX) {
            run.powerFill -= 1;
            run.power += 1;
            run.news.push({ kind: 'powerUp', power: run.power });
          }
        }
        // The verdict shows on the gates: the one taken right or wrong; if wrong, the better one
        // shows what it would have made of the team.
        mine.verdict = good ? 'best' : 'worse';
        if (!good) {
          other.better = true;
          other.wouldBe = applyGate(before, other);
        }
        run.gates += 1;
        if (good) run.right += 1;
        else run.waveWrong += 1;
        // Points: the better gate scores, more for each one in a row (up to double) and more the
        // further the race has gone; the worse one breaks the run of them.
        run.combo = good ? run.combo + 1 : 0;
        if (good) run.score += Math.round(SCORE.gate * run.wave * comboOf(run));
        run.news.push({ kind: 'gate', good, change: run.people - before, capped: raw > MAX_PEOPLE, x: mine.x, y: teamY });
      }
      if (t.y > viewH + 70) t.dead = true;
      continue;
    }
    // Reaching the team (a pounce lands wherever the team is): a monster takes people for the health it
    // has left, and is gone. So every hit on it counts, even if it isn't shot down.
    const hw = halfWidth(t, roadW);
    if (t.kind === 'monster' && t.y + hw * 0.5 >= teamY - front * 0.7 && (t.mode === 'charge' || Math.abs((t.x - run.x) * roadW) < hw + r * 0.8)) {
      // (One monster never takes more than a sixth of the team as it is now. What it takes adds up in
      // parts of a person, so a small team isn't wiped out by a few small monsters.)
      const before = run.people;
      // (One never shot at all bites half as hard again: shooting at them is what counts.)
      const untouched = t.hp >= t.max * 0.98 ? 1.5 : 1;
      run.hurtOwed = (run.hurtOwed || 0) + Math.min((t.hp / (t.worth || 1)) * untouched, run.people / BITE_CAP);
      // (... but one that lands with a good part of its health always takes someone: ignoring them is never free.)
      if (t.hp >= t.max * 0.25) run.hurtOwed = Math.max(1, run.hurtOwed);
      const lost = guard(run, Math.min(run.people, Math.floor(run.hurtOwed)));
      run.hurtOwed -= lost;
      if (lost > 0) run.people -= lost;
      t.dead = true;
      run.streak = 0;
      run.news.push({ kind: 'hurt', lost, share: lost / Math.max(1, before), type: t.type, look: t.look, x: t.x, y: t.y });
    }
    if (t.kind === 'mine' && !t.dead && Math.abs(t.y - teamY) < 24 && Math.abs((t.x - run.x) * roadW) < r * 0.7 + 14) {
      t.dead = true;
      const lost = guard(run, Math.min(run.people, Math.max(1, Math.ceil(run.people * MINE_HIT))));
      run.people -= lost;
      run.news.push({ kind: 'bite', mine: true, lost, x: t.x, y: teamY });
    }
    if (t.y > viewH + 90) t.dead = true; // (a barrel left unbroken rolls past)
  }
  // A boss blow lands: on whoever is still in its circle (not dashing); a dash from inside at the last moment is a
  // perfect dodge.
  if (run.strike) {
    const k = run.strike;
    // (Motaz, 15 Dec: no dodge button: moving is the dodge. Stepping out of the circle in its last moment is a
    // PERFECT dodge: the boss is stunned and open to a counter.)
    if (Math.abs((run.x - k.x) * roadW) < STRIKE_R) k.lastIn = k.t;
    if (!run.boss || run.boss.dead) run.strike = null;
    else if ((k.t -= dt) <= 0) {
      run.strike = null;
      const inside = Math.abs((run.x - k.x) * roadW) < STRIKE_R;
      if ((run.dashT > 0 && run.dashFromInside) || (!inside && k.lastIn != null && k.lastIn <= 0.3)) {
        run.boss.stun = STUN_S;
        run.counter = COUNTER_S;
        run.news.push({ kind: 'perfect', x: run.boss.x, y: run.boss.y });
      } else if (inside && !(run.dashT > 0)) {
        const lost = guard(run, Math.min(run.people, Math.max(1, Math.ceil((run.boss.strike || 1) * (STRIKE_HIT / BOSS_BITE)))));
        run.people -= lost;
        run.news.push({ kind: 'bite', lost, x: run.x, y: teamY });
      } else run.news.push({ kind: 'dodged' });
      run.news.push({ kind: 'strike', x: k.x, type: k.type, hit: inside && !(run.dashT > 0) });
    }
  }
  // The boss's orbs: they fly at where the team was; one that finds it takes a share of it (step aside!).
  for (const o of run.orbs || []) {
    o.y += ORB_SPEED * dt;
    o.x += o.vx * dt;
    if (o.lane != null) o.x += (o.lane - o.x) * Math.min(1, dt * 7); // (the dragon's fireballs, into their lanes)
    if (!(run.dashT > 0) && o.y >= teamY - front * 0.6 && o.y < teamY + 20 && Math.abs((o.x - run.x) * roadW) < r * 0.75 + 10) {
      o.hit = true;
      // (While it is guarded between stages, its shots teach dodging more than they punish: half as much.)
      const lost = guard(run, Math.min(run.people, Math.max(1, Math.ceil(run.people * BOSS_ORB * (o.soft ? 0.5 : 1)))));
      run.people -= lost;
      run.news.push({ kind: 'bite', orb: true, lost, x: o.x, y: teamY });
    }
  }
  run.orbs = (run.orbs || []).filter((o) => !o.hit && o.y < viewH + 40);
  // The bosses' stage attacks (see STAGE_ATTACKS): each lands once.
  for (const h of run.hazards || []) {
    const hurtTeam = () => {
      const lost = guard(run, Math.min(run.people, Math.max(1, Math.ceil(run.people * h.hit * h.mild * (h.soft ? 0.5 : 1)))));
      run.people -= lost;
      run.news.push({ kind: 'bite', orb: true, lost, x: run.x, y: teamY });
      return true;
    };
    if (!run.boss || run.boss.dead) h.done = true;
    else if (h.kind === 'wall') {
      h.y += WALL_SPEED * dt;
      if (!h.done && h.y >= teamY - front * 0.4) {
        h.done = true;
        const safe = Math.abs(run.x - h.gap) * roadW <= h.half * roadW - r * 0.6;
        if (!safe && !(run.dashT > 0)) hurtTeam();
        else run.news.push({ kind: 'dodged' });
        run.news.push({ kind: 'hazard', attack: 'wall', hit: !safe, x: h.gap, y: teamY });
      }
    } else if (h.kind === 'meteors' || h.kind === 'quake') {
      if ((h.t -= dt) <= 0) {
        h.done = true;
        const hit = h.kind === 'meteors' ? h.spots.some((s) => Math.abs(run.x - s) * roadW < METEOR_R + r * 0.5) : h.lanes.includes(Math.min(3, Math.floor(run.x * 4)));
        if (hit && !(run.dashT > 0)) hurtTeam();
        else run.news.push({ kind: 'dodged' });
        run.news.push({ kind: 'hazard', attack: h.kind, hit, x: run.x, y: teamY, spots: h.spots, lanes: h.lanes });
      }
    } else if (h.kind === 'homing') {
      if (h.lock > 0) {
        h.lock -= dt;
        h.x += Math.sign(run.x - h.x) * Math.min(Math.abs(run.x - h.x), 0.7 * dt);
        h.y += 40 * dt;
      } else {
        h.y += HOMING_DIVE * dt;
        if (!h.done && h.y >= teamY - front * 0.6) {
          h.done = true;
          const hit = Math.abs(run.x - h.x) * roadW < r * 0.75 + 12;
          if (hit && !(run.dashT > 0)) hurtTeam();
          else run.news.push({ kind: 'dodged' });
          run.news.push({ kind: 'hazard', attack: 'homing', hit, x: h.x, y: teamY });
        }
      }
    }
  }
  run.hazards = run.boss && !run.boss.dead ? (run.hazards || []).filter((h) => !h.done || (h.kind === 'wall' && h.y < viewH + 30)) : [];

  run.things = run.things.filter((t) => !t.dead);

  if (run.people <= 0 && run.state === 'play') {
    run.people = 0;
    run.state = 'lost';
    run.news.push({ kind: 'lost' });
  }
}

/** Damage to a monster, barrel or the boss; what it gives when it breaks. */
function hurt(run, t, dmg, x, quiet = false, crit = false, focus = 0) {
  if (t.dead) return;
  if (t.kind === 'boss') {
    // Guarded between stages: the shots glance off.
    if (t.guard) {
      if (!quiet) run.news.push({ kind: 'ping', x, y: t.y + 30 });
      return;
    }
    if (t.fierce) dmg *= FIERCE_X; // (near its end it fights harder: harder to finish)
    const mark = (t.mid ? STAGES_MID : STAGES_FINAL)[t.stage || 0];
    if (mark != null && t.hp - dmg <= t.max * mark) {
      if (!t.stopped) {
        // (Still coming: it cannot be beaten past its first stage before it stands.)
        dmg = Math.max(0, t.hp - t.max * mark - 1);
      } else {
        // The end of a stage: it breaks off, guarded, backs away and attacks from afar, then comes back.
        t.hp = Math.round(t.max * mark);
        t.stage = (t.stage || 0) + 1;
        t.guard = true;
        t.flash = 0.1;
        t.move = 'back';
        t.stun = 0;
        run.strike = null;
        // Its new attack for this stage, first in turn from now on.
        const list = t.mid ? [run.wave % 2 ? 'wall' : 'meteors'] : STAGE_ATTACKS[t.art] || ['wall', 'meteors'];
        const learned = list[Math.min(list.length - 1, t.stage - 1)];
        t.attacks = [...new Set([...(t.attacks || []), learned])];
        t.atk = t.attacks.indexOf(learned);
        t.fresh = true;
        const last = t.stage >= (t.mid ? STAGES_MID : STAGES_FINAL).length;
        if (last && !t.mid) t.fierce = true;
        run.news.push({ kind: 'bossStage', stage: t.stage, of: (t.mid ? STAGES_MID : STAGES_FINAL).length + 1, attack: learned, fierce: !!t.fierce, x: t.x, y: t.y });
        return;
      }
    }
  }
  t.flash = 0.1;
  const dealt = Math.min(dmg, Math.max(0, t.hp));
  t.hp -= dmg;
  // A hit pushes a monster back up the road a little (more for a bigger share of its health).
  if (t.kind === 'monster') t.kb = (t.kb || 0) + Math.min(KNOCK_MAX, (KNOCK * dmg) / Math.max(1e-9, t.max));
  // (`dmg`: what it took, for the number that pops off it; `quiet`: splash and lightning, no extra spark.)
  run.news.push({ kind: 'hit', id: t.id, what: t.kind, type: t.type, quiet, dmg: dealt, crit, focus, x, ty: t.y, y: t.y + (t.kind === 'boss' ? 40 : halfWidth(t, 400) * 0.5), gun: run.gun });
  if (t.hp > 0) return;
  if (t.kind === 'boss' && t.art === 'phoenix' && !t.reborn) {
    // The phoenix: down in flames ... and up again from its ashes, once.
    t.reborn = true;
    t.hp = Math.round(t.max * REBIRTH);
    t.stun = 0;
    run.news.push({ kind: 'reborn', x: t.x, y: t.y });
    return;
  }
  t.dead = true;
  // Monsters shot down close together make a streak: more points each.
  let streak = 0;
  if (t.kind === 'monster') {
    streak = run.time - run.lastKill < STREAK_S ? (run.streak || 0) + 1 : 1;
    run.streak = streak;
    run.lastKill = run.time;
  }
  const bonus = t.kind === 'monster' ? Math.min(3, 1 + 0.25 * (streak - 1)) : 1;
  run.score += Math.round((t.kind === 'monster' ? SCORE.monster * monsterKind(t.type).hp * bonus : t.kind === 'barrel' ? SCORE.barrel : t.kind === 'tnt' ? SCORE.tnt : SCORE.boss + SCORE.wave) * run.wave);
  run.news.push({ kind: 'pop', id: t.id, what: t.kind, type: t.type, look: t.look, crit, streak, big: t.kind === 'monster' && monsterKind(t.type).hp >= 2.5, x: t.x, y: t.y });
  if (t.kind === 'barrel') {
    run.gun = Math.min(GUNS.length - 1, run.gun + 1);
    run.native = false; // (a weapon picked up: from now on, it fires that)
    run.news.push({ kind: 'prize', gun: run.gun, x: t.x, y: t.y });
  }
  if (t.kind === 'tnt') {
    // An exploding barrel: every monster near is hit hard (the closest ones are gone), and any other barrel near
    // goes off too.
    run.news.push({ kind: 'boom', gold: !!t.gold, x: t.x, y: t.y });
    const rw = run.roadW || 400;
    for (const o of run.things) {
      if (o.dead || (o.kind !== 'monster' && o.kind !== 'tnt' && o.kind !== 'boss') || o.thrown) continue;
      const d = Math.hypot((o.x - t.x) * rw, o.y - t.y);
      const R = t.gold ? TNT_R * GOLD_X : TNT_R; // (a golden barrel's blast is wider ...)
      if (o.kind === 'boss') {
        if (d < R + 70) {
          // (A barrel smashes a boss's armour at once, and hurts it; a golden one more.)
          if (o.armour > 0) {
            o.armour = 0;
            run.news.push({ kind: 'armourBroken', x: o.x, y: o.y });
          }
          hurt(run, o, o.max * (t.gold ? 0.18 : 0.12), o.x, true);
        }
      } else if (d < R) hurt(run, o, o.kind === 'tnt' ? o.hp + 1 : o.max * (d < R * 0.5 ? 1.3 : 0.7), o.x, true);
    }
  }
  if (t.kind === 'boss') {
    // The wave is won: a tenth more for the team (and a barrel boss's golden barrel), the next wave planned from it.
    if (t.mid) {
      // The mid boss: down, the run goes on (a small bonus).
      run.boss = null;
      run.orbs = [];
      const bonus = Math.max(1, Math.round(run.people * BOSS_BONUS * 0.5));
      run.people = Math.min(MAX_PEOPLE, run.people + bonus);
      run.news.push({ kind: 'bonus', n: bonus });
      run.news.push({ kind: 'midWon', x: t.x, y: t.y });
      return;
    }
    if (t.special) run.news.push({ kind: 'goldBarrel', x: t.x, y: t.y });
    endWave(run, true);
  }
}

/** "Simplify": one step of working out every gate still ahead. True if any changed. */
export function simplifyGates(run) {
  let any = false;
  for (const t of run.things) {
    if (t.kind !== 'gate' || t.used || !isCompound(t.expr)) continue;
    t.expr = simplifyStep(t.expr);
    any = true;
  }
  // The next row not on the road yet is made simpler as well.
  for (const ev of run.events.slice(run.next)) {
    if (ev.kind !== 'gates') continue;
    if (ev.gates.some((g) => isCompound(g.expr))) any = true;
    ev.gates = ev.gates.map((g) => (isCompound(g.expr) ? { ...g, expr: simplifyStep(g.expr) } : g));
    break;
  }
  return any;
}

/** Points for each thing, times the wave it's in. */
export const SCORE = { gate: 100, monster: 10, barrel: 50, tnt: 20, boss: 500, wave: 200 };
/** The multiplier for better gates in a row: ×1, ×1.1, ... up to ×2. */
export const comboOf = (run) => Math.min(2, 1 + 0.1 * Math.max(0, run.combo - 1));

/** How far through the current wave (0..1). */
export const progress = (run) => Math.min(1, Math.max(0, (run.dist - run.waveStart) / Math.max(1, run.waveEnd - run.waveStart)));
export { monsterKind };

/**
 * Throws an exploding barrel from the team up the road (the player's skill, see TNT_R): it lands a little past
 * halfway up the view, where the monsters walk, and blows up. False if the race isn't running.
 */
export function throwBarrel(run, viewH, gold = false) {
  if (run.state !== 'play') return false;
  const from = viewH * TEAM_Y_SHARE - 50;
  // (At a boss standing in the road, it lands on the boss; else where the monsters walk.)
  const to = run.boss && run.boss.stopped ? Math.min(from - 60, run.boss.y) : viewH * 0.4;
  run.things.push({ kind: 'tnt', id: ++run.ids, thrown: true, gold, x: run.x, y: from, from, to, fly: 0, flyS: 0.55, hp: 1, max: 1 });
  run.news.push({ kind: 'throw', x: run.x, y: from });
  return true;
}

/** What a blow takes, unless the shield is up (then nothing, and it says so). */
function guard(run, lost) {
  if (!(run.shield > 0) || lost <= 0) return lost;
  run.news.push({ kind: 'blocked' });
  return 0;
}

/** Raises the shield (the player's other skill). False if the race isn't running. */
export function raiseShield(run) {
  if (run.state !== 'play') return false;
  run.shield = SHIELD_S;
  run.news.push({ kind: 'shield' });
  return true;
}

/** The wave is over (`won`: the boss beaten: its bonus; else escaped): the next is planned from the team. */
function endWave(run, won) {
  const before = rankOf(run.people, lookUp(run)).rank;
  if (won && run.boss && !run.boss.mid) run.stars = (run.stars || 0) + 1;
  if (rankOf(run.people, lookUp(run)).rank > before) {
    run.native = true; // (a new era: its own weapon again, until the next one picked up)
    const now = rankOf(run.people, lookUp(run));
    run.news.push({ kind: 'promoted', rank: now.base, kit: now.kit });
  }
  if (run.boss) run.boss.dead = true;
  run.boss = null;
  run.orbs = [];
  run.hazards = [];
  if (won) {
    run.news.push({ kind: 'wave', wave: run.wave });
    const bonus = Math.max(1, Math.round(run.people * BOSS_BONUS));
    run.people = Math.min(MAX_PEOPLE, run.people + bonus);
    run.news.push({ kind: 'bonus', n: bonus });
  }
  run.wave += 1;
  run.biteIn = 0;
  planWave(run);
  run.news.push({ kind: 'waveStart', wave: run.wave, people: run.people, gun: run.gun, score: run.score });
}

/** Escapes a dazed barrel boss: no golden barrel, no bonus, the race goes on to the next wave. */
export function escapeBoss(run) {
  if (run.state !== 'play' || !canEscape(run.boss)) return false;
  run.news.push({ kind: 'escaped', special: !!run.boss.special, x: run.boss.x, y: run.boss.y });
  endWave(run, false);
  return true;
}

/** May the team run from this boss now? A dazed barrel boss, or any final boss in its last, fiercest stage. */
export const canEscape = (b) => !!b && !b.dead && (b.move === 'daze' || (!b.mid && !!b.fierce && b.stopped));

/** The attack a boss will use next when it shoots from afar: 'basic' (its shots) or one learned at a stage. */
function nextAttack(t) {
  // (Right after a break, its new attack; after that, its shots and its attacks in turn.)
  if (t.fresh) {
    t.fresh = false;
    return t.attacks[t.atk % t.attacks.length];
  }
  t.turn = ((t.turn || 0) + 1) % (t.attacks.length + 1);
  if (t.turn === 0) return 'basic';
  t.atk = t.turn - 1;
  return t.attacks[t.atk];
}

/** A quick sum for a question wave's row (from the operations picked), its answer, and a near miss. */
function makeQuiz(rand, groups) {
  const r = (n) => Math.floor(rand() * n);
  let a;
  let b;
  let op;
  let ans;
  if (groups.includes('mul') && rand() < 0.6) {
    a = 2 + r(8);
    b = 2 + r(8);
    op = '×';
    ans = a * b;
  } else if (rand() < 0.5) {
    a = 5 + r(40);
    b = 2 + r(20);
    op = '+';
    ans = a + b;
  } else {
    a = 15 + r(40);
    b = 2 + r(14);
    op = '−';
    ans = a - b;
  }
  let wrong = ans;
  for (let i = 0; i < 20 && (wrong === ans || wrong < 0); i++) wrong = ans + (rand() < 0.5 ? -1 : 1) * (op === '×' && rand() < 0.5 ? a : 1 + r(3));
  if (wrong === ans || wrong < 0) wrong = ans + 1;
  return { a, b, op, ans, wrong };
}

/** A snowball lands: whatever is near is frozen a while (monsters slower, the boss far slower). */
function freezeAt(run, t, roadW) {
  t.dead = true;
  for (const o of run.things) {
    if (o.dead || (o.kind !== 'monster' && o.kind !== 'boss')) continue;
    const d = Math.hypot((o.x - t.x) * roadW, o.y - t.y);
    if (o.kind === 'boss' ? d < SNOW_R + 80 : d < SNOW_R) {
      if (o.kind === 'boss') o.frozen = SNOW_S;
      else o.chill = SNOW_S;
    }
  }
  run.news.push({ kind: 'freeze', x: t.x, y: t.y });
}

/**
 * Throws a snowball (the player's third skill, earned by answering the program's questions): at the boss if one
 * is there, else at the nearest monster still walking, else straight up the road.
 */
export function throwSnow(run, viewH) {
  if (run.state !== 'play') return false;
  const from = viewH * TEAM_Y_SHARE - 50;
  const mon = run.things.filter((m) => m.kind === 'monster' && !m.dead && m.y > 0 && m.mode !== 'charge').sort((a, b) => b.y - a.y)[0];
  const target = run.boss || mon;
  const tx = target ? target.x : run.x;
  const to = target ? Math.min(from - 60, target.y) : viewH * 0.4;
  run.things.push({ kind: 'snow', id: ++run.ids, thrown: true, x: run.x, x0: run.x, tx, y: from, from, to, fly: 0, flyS: 0.45 });
  run.news.push({ kind: 'throw', x: run.x, y: from });
  return true;
}

/**
 * A dash (the dodge button): a quick jump aside, away from a boss blow's circle if one is coming (else towards the
 * middle), nothing touching the team for a moment. False while it cools down.
 */
export function dashTeam(run) {
  if (run.state !== 'play' || run.dashCool > 0) return false;
  const k = run.strike;
  let dir = k ? (run.x >= k.x ? 1 : -1) : run.x < 0.5 ? 1 : -1;
  if ((dir > 0 && run.x > 0.85) || (dir < 0 && run.x < 0.15)) dir = -dir;
  run.dashFromInside = !!k && Math.abs(run.x - k.x) * (run.roadW || 400) < STRIKE_R;
  run.target = Math.min(run.xMax ?? 1, Math.max(run.xMin ?? 0, run.x + dir * DASH_DIST));
  run.dashT = DASH_S;
  run.dashCool = DASH_COOL;
  run.news.push({ kind: 'dash', x: run.x, dir });
  return true;
}
