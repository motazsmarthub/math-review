// "Number Rush": the pictures. Everything is drawn once into small offscreen canvases (sprites)
// at the screen's pixel density and stamped onto the game's canvas each frame, so a team of
// sixty runners costs sixty quick copies, not sixty drawings.
import { UNITS } from './runner-logic.js';

/** A sprite: `w`×`h` CSS pixels, drawn by `draw(g)` at `scale` device pixels per CSS pixel. */
function sprite(w, h, scale, draw) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * scale);
  c.height = Math.ceil(h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  draw(g);
  return c;
}

function rounded(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

const shadow = (g, x, y, rx, ry, a = 0.22) => {
  g.fillStyle = `rgba(30, 20, 10, ${a})`;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};
const circle = (g, x, y, r, fill, stroke, lw = 1.2) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) (g.fillStyle = fill), g.fill();
  if (stroke) (g.strokeStyle = stroke), (g.lineWidth = lw), g.stroke();
};
const grad = (g, x0, y0, x1, y1, stops) => {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
};

// ---- the team: by rank, each worth ten of the one before ---------------------------------------
// A peasant, a soldier, a knight in armour (all three carrying the team's weapon), then a tank, a
// helicopter gunship, a dragon, a battle robot, a jet fighter, a phoenix and a starship; after the
// starship the ladder starts again from the peasant, recoloured (golden, crystal, cosmic: tint()). Seen from behind, heading up the road. Drawn bold
// (a dark outline, light from the top left) so each reads at a glance.
export const UNIT = UNITS;
export const RUNNER = { w: 48, h: 64 }; // the units on foot are drawn in this box
const SKIN = '#f3c597';
const SKIN_DARK = '#c48a5c';
const INK = '#2b1d14';
/** The three ranks on foot: colours and kit. */
const FOOT = [
  // A peasant: a wide straw hat, a tan shirt under a brown waistcoat, a rope belt.
  { shirt: ['#f7e7c6', '#d6b884'], sleeve: '#ecd6a8', legs: ['#6f93c4', '#466a9c'], boots: '#8a5a2b', hand: SKIN, hair: '#4a2f1d' },
  // A soldier: a green helmet, an olive uniform, a big pack with a bedroll.
  { shirt: ['#8daa58', '#5c7535'], sleeve: '#7a9648', legs: ['#6b7d44', '#46552a'], boots: '#2e2620', hand: '#3b3a33', hair: '#3a2a1c' },
  // A knight: plate armour, gold trim, a red crest and a red cape.
  { shirt: ['#f4f8fc', '#9fb0c2'], sleeve: '#d5dee8', legs: ['#d5dee8', '#8796a8'], boots: '#6d7a88', hand: '#a9b7c6', hair: '#6d7a88' },
  // Cave people (Motaz, 12 Dec: the team grows by civilization, from cave people up): a spotted fur tunic, bare
  // arms and feet, shaggy hair.
  { shirt: ['#c98d4a', '#8a5a26'], sleeve: SKIN, legs: ['#f0c09a', '#c48a62'], boots: '#c48a62', hand: SKIN, hair: '#2e1c10' },
  // 4 Hunters: a green hood, a green tunic, a quiver of arrows on the back.
  { shirt: ['#6fae4a', '#3d6e27'], sleeve: '#5e9a3e', legs: ['#8a6a44', '#5e462a'], boots: '#4a3220', hand: SKIN, hair: '#3a2614' },
  // 5 Ancient warriors: a bronze helmet with a red crest, a red tunic, a round bronze shield, sandals.
  { shirt: ['#d9483a', '#9a2a1e'], sleeve: SKIN, legs: ['#f0c09a', '#c48a62'], boots: '#8a5a2b', hand: SKIN, hair: '#3a2614' },
  // 6 Musketeers: a black three-cornered hat, a blue coat with white cross-belts, white breeches, black boots.
  { shirt: ['#3f6fd0', '#22408a'], sleeve: '#3560b8', legs: ['#f4f4f0', '#c9cbc4'], boots: '#1e1e24', hand: SKIN, hair: '#4a3220' },
  // 7 Pharaoh's guards: a striped headdress, a broad collar, a white kilt, sandals.
  { shirt: ['#d9a06a', '#a8703e'], sleeve: '#c98f5a', legs: ['#d9a06a', '#a8703e'], boots: '#c9a25a', hand: '#c98f5a', hair: '#1a1410' },
  // 8 Desert warriors: a white robe under a brown cloak trimmed in gold, a checked head cloth and its black ring.
  { shirt: ['#fbf8f0', '#dcd3c0'], sleeve: '#f2ecdf', legs: ['#fbf8f0', '#dcd3c0'], boots: '#8a5a2b', hand: SKIN, hair: '#2a1a10' },
  // 9 Ninjas: dark from head to foot, a red sash and headband, a sword across the back.
  { shirt: ['#3a3f52', '#1c1f2b'], sleeve: '#2c3040', legs: ['#3a3f52', '#1c1f2b'], boots: '#15171f', hand: '#2c3040', hair: '#20232f' },
  // 10 Pirates: a red-striped shirt, a red bandana, dark breeches, boots.
  { shirt: ['#fbf8f2', '#dcd6c8'], sleeve: '#f4f0e6', legs: ['#3a2e28', '#1f1814'], boots: '#2a1e14', hand: SKIN, hair: '#3a2614' },
  // 11 Special forces: dark grey kit, a vest with pouches, a radio, a helmet.
  { shirt: ['#565c66', '#33373f'], sleeve: '#474c55', legs: ['#565c66', '#33373f'], boots: '#141418', hand: '#26272b', hair: '#1a1a1a' },
  // 12 Astronauts: a white suit, a life-support pack, a big round helmet.
  { shirt: ['#ffffff', '#c9d2de'], sleeve: '#eef2f7', legs: ['#ffffff', '#c9d2de'], boots: '#8a96a8', hand: '#dfe6ee', hair: '#c9d2de' },
  // 13 Future troopers: blue power armour lit with cyan, twin thrusters, a finned helmet.
  { shirt: ['#41639f', '#1f3260'], sleeve: '#33528c', legs: ['#41639f', '#1f3260'], boots: '#182340', hand: '#2c4678', hair: '#1f3260' },
];

/** The later eras' clothes and kit over the body (seen from behind). */
function bodyMore(g, rank, bob, frame) {
  const body = () => rounded(g, 12.5, 26 - bob, 23, 19.5, 8);
  if (rank === 7) {
    // A broad collar of gold and blue over the shoulders; a pleated white kilt with a gold belt.
    for (const [i, c] of [
      [0, '#2a5fb0'],
      [1, '#f0c040'],
      [2, '#2a5fb0'],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(13.5, 27.5 - bob + i * 2.2);
      g.quadraticCurveTo(24, 33 - bob + i * 2.6, 34.5, 27.5 - bob + i * 2.2);
      g.stroke();
    }
    g.fillStyle = grad(g, 13, 38, 35, 48, ['#ffffff', '#e2dccb']);
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    rounded(g, 12.6, 38.5 - bob, 22.8, 9.5, 3);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(150, 140, 110, 0.6)';
    g.lineWidth = 0.8;
    for (let x = 15.5; x < 34; x += 2.6) {
      g.beginPath();
      g.moveTo(x, 41 - bob);
      g.lineTo(x - 0.6, 47.5 - bob);
      g.stroke();
    }
    g.fillStyle = '#f0c040';
    g.fillRect(12.8, 38.5 - bob, 22.4, 2.4);
  } else if (rank === 8) {
    // The cloak over the robe, its gold-trimmed edges.
    g.fillStyle = grad(g, 10, 27, 38, 48, ['#9a6a36', '#5a3818']);
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(12.5, 27 - bob);
    g.lineTo(35.5, 27 - bob);
    g.lineTo(38, 48.5 - bob);
    g.lineTo(10, 48.5 - bob);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = GOLD[0];
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(13, 28 - bob);
    g.lineTo(10.8, 48 - bob);
    g.moveTo(35, 28 - bob);
    g.lineTo(37.2, 48 - bob);
    g.moveTo(13, 28 - bob);
    g.lineTo(35, 28 - bob);
    g.stroke();
  } else if (rank === 9) {
    // A red sash, its knot's ends fluttering; a sword across the back, its red-bound hilt over the shoulder.
    g.fillStyle = '#d23a2a';
    g.strokeStyle = INK;
    g.lineWidth = 1;
    g.fillRect(12.8, 39.5 - bob, 22.4, 3.4);
    g.strokeRect(12.8, 39.5 - bob, 22.4, 3.4);
    const flap = frame % 2 ? 1.5 : -1.5;
    g.beginPath();
    g.moveTo(33, 42 - bob);
    g.lineTo(38 + flap, 47 - bob);
    g.lineTo(35.5, 43 - bob);
    g.lineTo(36 + flap, 49 - bob);
    g.lineTo(32, 43 - bob);
    g.closePath();
    g.fill();
    g.save();
    g.translate(24, 35 - bob);
    g.rotate(-0.62);
    g.fillStyle = '#16161c';
    g.strokeStyle = '#5b5f6e';
    g.lineWidth = 1;
    rounded(g, -1.7, -13, 3.4, 27, 1.5);
    g.fill();
    g.stroke();
    g.fillStyle = GOLD[1];
    g.fillRect(-3.6, -14.6, 7.2, 1.8);
    g.fillStyle = '#c0392b';
    g.strokeStyle = INK;
    rounded(g, -1.8, -21.5, 3.6, 7.2, 1.4);
    g.fill();
    g.stroke();
    g.strokeStyle = '#f4f0e4';
    g.lineWidth = 0.7;
    for (let y = -20.5; y < -15; y += 1.8) {
      g.beginPath();
      g.moveTo(-1.6, y);
      g.lineTo(1.6, y + 1.2);
      g.stroke();
    }
    g.restore();
  } else if (rank === 10) {
    // Red stripes across the shirt; a wide belt.
    g.save();
    body();
    g.clip();
    g.fillStyle = '#d23a2a';
    for (let y = 28; y < 46; y += 4.4) g.fillRect(12, y - bob, 24, 2);
    g.restore();
    g.fillStyle = '#4a2e18';
    g.strokeStyle = INK;
    g.lineWidth = 1;
    g.fillRect(12.8, 41 - bob, 22.4, 3.2);
    g.strokeRect(12.8, 41 - bob, 22.4, 3.2);
  } else if (rank === 11) {
    // The vest, its pouches; a radio with its aerial.
    g.strokeStyle = '#111';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(30.5, 30 - bob);
    g.lineTo(33.5, 13 - bob);
    g.stroke();
    circle(g, 33.5, 13 - bob, 1.2, '#e33');
    g.fillStyle = grad(g, 14, 27, 34, 43, ['#363a42', '#1f2227']);
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    rounded(g, 14.5, 27.5 - bob, 19, 15.5, 4);
    g.fill();
    g.stroke();
    g.fillStyle = '#4a4f58';
    for (const x of [16.5, 22, 27.5]) for (const y of [30, 36]) {
      rounded(g, x, y - bob, 4.4, 4.4, 1.2);
      g.fill();
    }
    g.fillStyle = '#2a2d33';
    g.strokeStyle = INK;
    g.lineWidth = 1;
    rounded(g, 28.5, 27 - bob, 5, 6.5, 1.2);
    g.fill();
    g.stroke();
  } else if (rank === 12) {
    // The life-support pack, its buttons and vents; a blue patch with a star.
    g.fillStyle = grad(g, 14, 26, 34, 44, ['#ffffff', '#b9c3d1']);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    rounded(g, 14, 26.5 - bob, 20, 17, 4);
    g.fill();
    g.stroke();
    for (const [x, c] of [
      [19, '#e74c3c'],
      [24, '#3498db'],
      [29, '#2ecc71'],
    ])
      circle(g, x, 30.5 - bob, 1.5, c, INK, 0.6);
    g.strokeStyle = '#8a96a8';
    g.lineWidth = 1;
    for (let y = 34; y < 41; y += 2.2) {
      g.beginPath();
      g.moveTo(17, y - bob);
      g.lineTo(24, y - bob);
      g.stroke();
    }
    g.fillStyle = '#2559c4';
    g.fillRect(26, 35 - bob, 6, 5);
    g.fillStyle = '#fff';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 0.9 : 2;
      g.lineTo(29 + Math.cos(a) * r, 37.5 - bob + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  } else if (rank === 13) {
    // Shoulder plates, a back plate with a glowing spine, twin thrusters burning.
    for (const x of [13.5, 34.5]) {
      g.fillStyle = grad(g, x - 5, 25, x + 5, 32, ['#6a8cd0', '#26407a']);
      g.strokeStyle = INK;
      g.lineWidth = 1.3;
      g.beginPath();
      g.ellipse(x, 28.5 - bob, 5, 3.4, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.fillStyle = grad(g, 15, 27, 33, 43, ['#5a7cc0', '#26407a']);
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    rounded(g, 15.5, 28 - bob, 17, 14.5, 5);
    g.fill();
    g.stroke();
    g.strokeStyle = '#6ff3ff';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(24, 29.5 - bob);
    g.lineTo(24, 40.5 - bob);
    g.moveTo(18, 33 - bob);
    g.lineTo(22, 35 - bob);
    g.moveTo(30, 33 - bob);
    g.lineTo(26, 35 - bob);
    g.stroke();
    for (const x of [17, 27]) {
      g.fillStyle = '#1a2540';
      g.strokeStyle = INK;
      g.lineWidth = 1;
      rounded(g, x, 41 - bob, 4.4, 4.6, 1.2);
      g.fill();
      g.stroke();
      const flame = g.createRadialGradient(x + 2.2, 47 - bob, 0.5, x + 2.2, 47 - bob, 4 + (frame % 2));
      flame.addColorStop(0, 'rgba(220, 255, 255, 0.95)');
      flame.addColorStop(1, 'rgba(80, 220, 255, 0)');
      g.fillStyle = flame;
      g.beginPath();
      g.arc(x + 2.2, 47 - bob, 5, 0, Math.PI * 2);
      g.fill();
    }
  }
}

/** The later eras' headgear (seen from behind). */
function headMore(g, rank, hy, frame) {
  if (rank === 7) {
    // The striped headdress, falling to the shoulders, its braided tail down the back.
    g.save();
    g.beginPath();
    g.moveTo(13.6, hy + 2);
    g.quadraticCurveTo(13, hy - 11, 24, hy - 11);
    g.quadraticCurveTo(35, hy - 11, 34.4, hy + 2);
    g.lineTo(37, hy + 12);
    g.lineTo(11, hy + 12);
    g.closePath();
    g.clip();
    for (let x = 9; x < 39; x += 3) {
      g.fillStyle = Math.round((x - 9) / 3) % 2 ? '#2a5fb0' : '#f0c040';
      g.fillRect(x, hy - 12, 3, 25);
    }
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(13.6, hy + 2);
    g.quadraticCurveTo(13, hy - 11, 24, hy - 11);
    g.quadraticCurveTo(35, hy - 11, 34.4, hy + 2);
    g.lineTo(37, hy + 12);
    g.lineTo(11, hy + 12);
    g.closePath();
    g.stroke();
    g.fillStyle = '#f0c040';
    g.strokeStyle = INK;
    g.lineWidth = 1;
    rounded(g, 22.2, hy + 6, 3.6, 10, 1.6);
    g.fill();
    g.stroke();
  } else if (rank === 8) {
    // The head cloth, red-checked on white, falling to a point down the back; the black ring on top.
    const cloth = () => {
      g.beginPath();
      g.moveTo(13.2, hy + 1);
      g.quadraticCurveTo(13, hy - 11, 24, hy - 11);
      g.quadraticCurveTo(35, hy - 11, 34.8, hy + 1);
      g.lineTo(31.5, hy + 13);
      g.lineTo(24, hy + 16.5);
      g.lineTo(16.5, hy + 13);
      g.closePath();
    };
    g.fillStyle = '#fbfaf6';
    cloth();
    g.fill();
    g.save();
    cloth();
    g.clip();
    g.strokeStyle = 'rgba(200, 40, 40, 0.6)';
    g.lineWidth = 1;
    for (let x = 12; x < 37; x += 2.8) {
      g.beginPath();
      g.moveTo(x, hy - 12);
      g.lineTo(x, hy + 17);
      g.stroke();
    }
    for (let y = hy - 11; y < hy + 17; y += 2.8) {
      g.beginPath();
      g.moveTo(12, y);
      g.lineTo(36, y);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    cloth();
    g.stroke();
    g.strokeStyle = '#111';
    g.lineWidth = 2.2;
    for (const dy of [-5, -2.6]) {
      g.beginPath();
      g.ellipse(24, hy + dy, 9.4, 3.2, 0, 0, Math.PI * 2);
      g.stroke();
    }
  } else if (rank === 9) {
    // The dark hood, a red headband, its two ends fluttering behind.
    circle(g, 24, hy, 10.2, '#20232f', INK, 1.5);
    g.strokeStyle = '#d23a2a';
    g.lineWidth = 2.4;
    g.beginPath();
    g.ellipse(24, hy - 1.5, 10, 3.6, 0, 0.1, Math.PI - 0.1);
    g.stroke();
    const sway = frame % 2 ? 2 : -2;
    g.fillStyle = '#d23a2a';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(24, hy + 2);
      g.quadraticCurveTo(24 + s * 4 + sway, hy + 8, 24 + s * 6 + sway * 1.5, hy + 14);
      g.lineTo(24 + s * 3.5 + sway, hy + 13);
      g.closePath();
      g.fill();
    }
  } else if (rank === 10) {
    // A red bandana with white spots, knotted at the back.
    g.fillStyle = grad(g, 14, hy - 11, 34, hy + 4, ['#ef5b4c', '#b3261a']);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(24, hy + 0.5, 10.4, Math.PI * 1.02, Math.PI * 1.98);
    g.quadraticCurveTo(24, hy + 5, 13.6, hy + 0.5);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [x, y] of [
      [19, hy - 5],
      [24, hy - 8],
      [29, hy - 5],
      [21.5, hy - 1],
      [26.5, hy - 1],
    ]) {
      g.beginPath();
      g.arc(x, y, 1, 0, Math.PI * 2);
      g.fill();
    }
    circle(g, 24, hy + 4.5, 2.2, '#c0392b', INK, 1);
    g.fillStyle = '#c0392b';
    g.beginPath();
    g.moveTo(23, hy + 5.5);
    g.lineTo(20.5, hy + 13);
    g.lineTo(23.5, hy + 11.5);
    g.closePath();
    g.moveTo(25, hy + 5.5);
    g.lineTo(28, hy + 12.5);
    g.lineTo(25.2, hy + 11);
    g.closePath();
    g.fill();
  } else if (rank === 11) {
    // A helmet, its straps; a little camera on top.
    g.fillStyle = grad(g, 13, hy - 11, 35, hy + 4, ['#5a606a', '#25282d']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(24, hy + 1, 11, Math.PI, 0);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = '#1a1a1a';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(14.5, hy + 1);
    g.lineTo(16, hy + 8);
    g.moveTo(33.5, hy + 1);
    g.lineTo(32, hy + 8);
    g.stroke();
    g.fillStyle = '#111';
    rounded(g, 21.5, hy - 12.5, 5, 3.6, 1);
    g.fill();
    circle(g, 24, hy - 10.7, 0.9, frame % 2 ? '#3f3' : '#1a6');
  } else if (rank === 12) {
    // The big round helmet, a gold ring where it meets the suit.
    g.fillStyle = grad(g, 12, hy - 12, 36, hy + 12, ['#ffffff', '#cfd8e4']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(24, hy, 11.8, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = '#d9a52a';
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(24, hy, 10.6, Math.PI * 0.18, Math.PI * 0.82);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath();
    g.ellipse(19.5, hy - 6, 3.4, 1.8, -0.5, 0, Math.PI * 2);
    g.fill();
  } else if (rank === 13) {
    // The finned helmet, a glowing ring round it.
    g.fillStyle = '#26407a';
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(24, hy - 15);
    g.lineTo(26.4, hy - 7);
    g.lineTo(21.6, hy - 7);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = grad(g, 13, hy - 11, 35, hy + 10, ['#6a8cd0', '#1f3260']);
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(24, hy, 10.6, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = '#6ff3ff';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(24, hy + 2, 10.2, 3.4, 0, 0, Math.PI * 2);
    g.stroke();
  }
}
const GOLD = ['#ffe58a', '#e0a526'];

/** A thick limb with an outline, from (x0, y0) to (x1, y1). */
function limb(g, pts, width, colour) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [w, c] of [
    [width + 3, INK],
    [width, colour],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
}

function onFoot(g, rank, frame) {
  const R = FOOT[rank];
  const ph = (frame / 4) * Math.PI * 2;
  const swing = Math.sin(ph) * 3.4;
  const bob = Math.abs(Math.sin(ph)) * 1.2; // (up a little at each stride)
  shadow(g, 24, 59.5, 13.5, 4, 0.28);
  // Legs: the one striding forward is further up the road.
  for (const [x, d] of [
    [16.8, swing],
    [24.8, -swing],
  ]) {
    g.fillStyle = grad(g, x, 0, x + 6.6, 0, R.legs);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    rounded(g, x, 40 + d * 0.5, 6.6, 13 + d * 0.3, 3.3);
    g.fill();
    g.stroke();
    g.fillStyle = R.boots;
    rounded(g, x - 0.7, 50.5 + d, 8, 6.2, 3);
    g.fill();
    g.stroke();
    if (rank === 2) {
      // Knee plates.
      g.fillStyle = '#eef3f8';
      rounded(g, x + 0.6, 44 + d * 0.6, 5.4, 3.4, 1.7);
      g.fill();
      g.stroke();
    }
  }
  // The left arm swinging at the side (the right one holds the weapon, drawn last).
  limb(g, [[13.5, 30 - bob], [11, 35 - swing * 0.5], [11.5, 39 - swing]], 5, R.sleeve);
  circle(g, 11.5, 39.5 - swing, 3, R.hand, INK, 1.4);
  // The knight's cape hangs behind (over the back, to us), swaying.
  if (rank === 2) {
    g.fillStyle = grad(g, 12, 26, 36, 52, ['#ef5b4c', '#a8231a']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(14, 27 - bob);
    g.lineTo(34, 27 - bob);
    g.quadraticCurveTo(37 + swing * 0.3, 40, 38 + swing * 0.6, 51);
    g.quadraticCurveTo(31, 53.5 + swing * 0.3, 24, 52);
    g.quadraticCurveTo(17, 53.5 - swing * 0.3, 10 - swing * 0.6, 51);
    g.quadraticCurveTo(11 - swing * 0.3, 40, 14, 27 - bob);
    g.closePath();
    g.fill();
    g.stroke();
    // A gold hem, and folds.
    g.strokeStyle = GOLD[1];
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(37.5 + swing * 0.6, 50);
    g.quadraticCurveTo(31, 52.3 + swing * 0.3, 24, 50.8);
    g.quadraticCurveTo(17, 52.3 - swing * 0.3, 10.5 - swing * 0.6, 50);
    g.stroke();
    g.strokeStyle = 'rgba(110, 15, 10, 0.45)';
    g.lineWidth = 1.2;
    for (const x of [19, 29]) {
      g.beginPath();
      g.moveTo(x, 31);
      g.quadraticCurveTo(x + swing * 0.3, 41, x + (x - 24) * 0.25, 50);
      g.stroke();
    }
  } else {
    // The body.
    g.fillStyle = grad(g, 13, 26, 35, 46, R.shirt);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    rounded(g, 12.5, 26 - bob, 23, 19.5, 8);
    g.fill();
    g.stroke();
  }
  if (rank === 4) {
    // The quiver across the back, arrows' feathers sticking out over the shoulder; a belt.
    g.fillStyle = '#3a2614';
    g.fillRect(13, 40.5 - bob, 22, 2.6);
    g.save();
    g.translate(29, 33 - bob);
    g.rotate(0.45);
    for (const [dx, c] of [
      [-2.4, '#e8e2d0'],
      [0, '#d9452f'],
      [2.4, '#e8e2d0'],
    ]) {
      g.fillStyle = c;
      g.strokeStyle = INK;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(dx, -14);
      g.lineTo(dx - 1.6, -9);
      g.lineTo(dx + 1.6, -9);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.fillStyle = grad(g, -3.5, 0, 3.5, 0, ['#a0703c', '#6a4520']);
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    rounded(g, -3.5, -10, 7, 20, 3);
    g.fill();
    g.stroke();
    g.restore();
  } else if (rank === 5) {
    // A leather strap across the tunic, and the round bronze shield on the left arm.
    g.strokeStyle = '#6a4520';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(14, 28 - bob);
    g.lineTo(33, 42 - bob);
    g.stroke();
    g.fillStyle = grad(g, 2, 28, 22, 46, ['#ffe08a', '#c98a1e', '#8a5a10']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(10.5, 37 - bob, 9.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = '#7a4e0c';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(10.5, 37 - bob, 6.5, 0, Math.PI * 2);
    g.stroke();
    circle(g, 10.5, 37 - bob, 2.2, '#fff3c0', '#7a4e0c', 1);
  } else if (rank === 6) {
    // White cross-belts over the blue coat, gold buttons down the back seam, the coat's tails.
    g.strokeStyle = '#f4f4f0';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(14, 27.5 - bob);
    g.lineTo(34, 43 - bob);
    g.moveTo(34, 27.5 - bob);
    g.lineTo(14, 43 - bob);
    g.stroke();
    g.fillStyle = '#22408a';
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(24, 43 - bob);
      g.lineTo(24 + s * 10, 43 - bob);
      g.lineTo(24 + s * 8, 50 - bob);
      g.lineTo(24 + s * 1.5, 49 - bob);
      g.closePath();
      g.fill();
      g.stroke();
    }
  }
  if (rank >= 7) bodyMore(g, rank, bob, frame);
  if (rank === 3) {
    // The fur tunic: dark spots, a jagged hem.
    g.fillStyle = 'rgba(60, 35, 15, 0.5)';
    for (const [x, y, r] of [
      [17, 31, 2],
      [27, 30, 1.6],
      [22, 37, 2.2],
      [31, 38, 1.8],
      [16, 40, 1.5],
    ]) {
      g.beginPath();
      g.arc(x, y - bob, r, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#8a5a26';
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(12.8, 42 - bob);
    for (let i = 0; i <= 8; i++) g.lineTo(12.8 + i * 2.8, 44 - bob + (i % 2 ? 3.5 : 0));
    g.lineTo(35.2, 42 - bob);
    g.closePath();
    g.fill();
    g.stroke();
  }
  if (rank === 0) {
    // A brown waistcoat with a stitched patch, and a rope belt.
    g.fillStyle = grad(g, 14, 27, 34, 44, ['#b0773f', '#7a4a25']);
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    rounded(g, 14.5, 27.5 - bob, 19, 15.5, 6.5);
    g.fill();
    g.stroke();
    g.fillStyle = '#d9b47a';
    g.fillRect(26, 33 - bob, 5, 5);
    g.strokeStyle = '#6a4220';
    g.lineWidth = 0.8;
    g.setLineDash([1.2, 1]);
    g.strokeRect(26, 33 - bob, 5, 5);
    g.setLineDash([]);
    g.strokeStyle = '#c9a25a';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(13.2, 42 - bob);
    g.lineTo(34.8, 42 - bob);
    g.stroke();
    g.strokeStyle = '#a4803c';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(19, 42 - bob);
    g.lineTo(17.5, 47);
    g.moveTo(19, 42 - bob);
    g.lineTo(20.5, 47.5);
    g.stroke();
  } else if (rank === 1) {
    // A belt with pouches, a big pack, a rolled blanket on top.
    g.fillStyle = '#3a3226';
    g.fillRect(13, 40.5 - bob, 22, 3.4);
    for (const x of [14.5, 29.5]) {
      g.fillStyle = '#5d6b38';
      g.strokeStyle = INK;
      g.lineWidth = 1.1;
      rounded(g, x, 39.5 - bob, 4.2, 5, 1.4);
      g.fill();
      g.stroke();
    }
    g.fillStyle = grad(g, 15, 27, 33, 42, ['#a07a44', '#6a4f28']);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    rounded(g, 15.2, 27.5 - bob, 17.6, 13.5, 4.5);
    g.fill();
    g.stroke();
    g.fillStyle = '#7d5c30';
    rounded(g, 15.2, 27.5 - bob, 17.6, 5.5, 3);
    g.fill();
    g.stroke();
    circle(g, 24, 32 - bob, 1.3, '#d9b47a');
    g.fillStyle = grad(g, 0, 22, 0, 28, ['#7f9a4e', '#4b6428']);
    rounded(g, 13.5, 23.2 - bob, 21, 5.6, 2.8);
    g.fill();
    g.stroke();
    g.strokeStyle = '#2e2620';
    g.lineWidth = 1.2;
    for (const x of [18, 30]) {
      g.beginPath();
      g.moveTo(x, 23.2 - bob);
      g.lineTo(x, 28.8 - bob);
      g.stroke();
    }
  } else if (rank === 2) {
    // Shoulder plates trimmed in gold.
    for (const x of [13.2, 34.8]) {
      g.fillStyle = grad(g, x - 5, 25, x + 5, 34, ['#ffffff', '#9fb0c2']);
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(x, 29.5 - bob, 5.6, 4.6, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = GOLD[1];
      g.lineWidth = 1.3;
      g.beginPath();
      g.ellipse(x, 29.8 - bob, 3.8, 2.8, 0, Math.PI * 0.1, Math.PI * 0.9);
      g.stroke();
    }
  }
  // The head, from behind: hair (or a helmet), ears.
  const hy = 18.5 - bob;
  if (rank !== 2) {
    circle(g, 14.6, hy + 2, 2.4, SKIN, INK, 1.2);
    circle(g, 33.4, hy + 2, 2.4, SKIN, INK, 1.2);
    g.fillStyle = grad(g, 16, hy - 9, 32, hy + 9, [R.hair, '#1e140c']);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(24, hy, 9.6, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  if (rank === 4) {
    // The green hood, pulled up, its point hanging down the back.
    g.fillStyle = grad(g, 13, hy - 11, 35, hy + 12, ['#7cc152', '#3d6e27']);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(13.4, hy + 3);
    g.quadraticCurveTo(12.5, hy - 11.5, 24, hy - 11.5);
    g.quadraticCurveTo(35.5, hy - 11.5, 34.6, hy + 3);
    g.quadraticCurveTo(30, hy + 7, 26, hy + 14);
    g.lineTo(22, hy + 14);
    g.quadraticCurveTo(18, hy + 7, 13.4, hy + 3);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(30, 60, 20, 0.5)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(24, hy - 10);
    g.lineTo(24, hy + 12);
    g.stroke();
  } else if (rank === 5) {
    // A bronze helmet, a red crest running front to back over it.
    g.fillStyle = grad(g, 13, hy - 11, 35, hy + 6, ['#ffe08a', '#c98a1e', '#8a5a10']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(24, hy, 10.6, Math.PI * 0.95, Math.PI * 2.05);
    g.lineTo(34, hy + 6);
    g.lineTo(14, hy + 6);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = grad(g, 20, hy - 16, 28, hy + 8, ['#ff6b5a', '#a8231a']);
    g.strokeStyle = '#5a120c';
    g.lineWidth = 1.2;
    rounded(g, 21, hy - 15, 6, 22, 3);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(90, 18, 12, 0.5)';
    g.lineWidth = 0.8;
    for (let y = hy - 12; y < hy + 6; y += 3) {
      g.beginPath();
      g.moveTo(22, y);
      g.lineTo(26, y);
      g.stroke();
    }
  } else if (rank === 6) {
    // A black three-cornered hat with a gold edge.
    g.fillStyle = grad(g, 10, hy - 10, 38, hy + 8, ['#3a3a44', '#111116']);
    g.strokeStyle = GOLD[1];
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(9.5, hy - 1);
    g.quadraticCurveTo(24, hy - 6, 38.5, hy - 1);
    g.quadraticCurveTo(31, hy + 4, 24, hy + 10);
    g.quadraticCurveTo(17, hy + 4, 9.5, hy - 1);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#1e1e24';
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.beginPath();
    g.ellipse(24, hy - 1, 8.5, 7.5, 0, Math.PI, 0);
    g.closePath();
    g.fill();
    g.stroke();
  }
  if (rank >= 7) headMore(g, rank, hy, frame);
  if (rank === 3) {
    // Shaggy hair: tufts sticking out all round.
    g.fillStyle = '#2e1c10';
    g.strokeStyle = INK;
    g.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      g.beginPath();
      g.moveTo(24 + Math.cos(a) * 8.5, hy + Math.sin(a) * 8.5);
      g.lineTo(24 + Math.cos(a + 0.22) * 13, hy + Math.sin(a + 0.22) * 13);
      g.lineTo(24 + Math.cos(a + 0.45) * 8.5, hy + Math.sin(a + 0.45) * 8.5);
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.arc(24, hy, 9.2, 0, Math.PI * 2);
    g.fill();
  }
  if (rank === 0) {
    // A wide straw hat.
    g.fillStyle = grad(g, 9, hy - 6, 39, hy + 8, ['#fbe08c', '#d7a640']);
    g.strokeStyle = '#7d5a1c';
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(24, hy + 1, 16.5, 7.6, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(150, 105, 30, 0.55)';
    g.lineWidth = 0.9;
    for (const r of [12, 14.6]) {
      g.beginPath();
      g.ellipse(24, hy + 1, r, r * 0.46, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = grad(g, 16, hy - 10, 32, hy, ['#fff0b0', '#e2b553']);
    g.strokeStyle = '#7d5a1c';
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(24, hy - 3.2, 8.4, 7, 0, Math.PI, 0);
    g.lineTo(32.4, hy + 0.6);
    g.quadraticCurveTo(24, hy + 3.4, 15.6, hy + 0.6);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = '#d9452f';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(15.8, hy - 0.6);
    g.quadraticCurveTo(24, hy + 2.2, 32.2, hy - 0.6);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath();
    g.ellipse(20.5, hy - 6.5, 3, 1.6, -0.5, 0, Math.PI * 2);
    g.fill();
  } else if (rank === 1) {
    // A green helmet with a net and chin straps.
    g.strokeStyle = '#2e2620';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(15.2, hy + 2);
    g.lineTo(16.5, hy + 8);
    g.moveTo(32.8, hy + 2);
    g.lineTo(31.5, hy + 8);
    g.stroke();
    g.fillStyle = grad(g, 13, hy - 11, 35, hy + 3, ['#9cbc62', '#4b6428']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(24, hy + 1, 11.2, Math.PI, 0);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#4b6428';
    g.beginPath();
    g.ellipse(24, hy + 1.2, 12.4, 3, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.save();
    g.beginPath();
    g.arc(24, hy + 1, 10.4, Math.PI, 0);
    g.clip();
    g.strokeStyle = 'rgba(40, 55, 20, 0.5)';
    g.lineWidth = 0.9;
    for (let x = 10; x < 40; x += 4.2) {
      g.beginPath();
      g.moveTo(x, hy - 12);
      g.lineTo(x + 8, hy + 2);
      g.moveTo(x + 8, hy - 12);
      g.lineTo(x, hy + 2);
      g.stroke();
    }
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.beginPath();
    g.ellipse(19.5, hy - 5.5, 3.4, 1.7, -0.5, 0, Math.PI * 2);
    g.fill();
  } else if (rank === 2) {
    // A great helm with a ridge and rivets, a gold band, and a tall red crest.
    g.fillStyle = grad(g, 13, hy - 11, 35, hy + 10, ['#ffffff', '#8b9bb0']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    rounded(g, 13.6, hy - 10.5, 20.8, 21, 9);
    g.fill();
    g.stroke();
    g.fillStyle = GOLD[0];
    g.strokeStyle = '#9a6a10';
    g.lineWidth = 1;
    g.fillRect(13.8, hy + 4.5, 20.4, 2.6);
    g.strokeRect(13.8, hy + 4.5, 20.4, 2.6);
    g.strokeStyle = 'rgba(70, 85, 105, 0.7)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(24, hy - 10);
    g.lineTo(24, hy + 4.5);
    g.stroke();
    for (const x of [17, 31]) circle(g, x, hy + 1.5, 0.9, '#6d7a88');
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath();
    g.ellipse(19, hy - 5, 2.6, 4, -0.2, 0, Math.PI * 2);
    g.fill();
    // The crest: a red brush standing up from a gold holder.
    g.fillStyle = grad(g, 20, hy - 22, 28, hy - 8, ['#ff7a66', '#c0261c']);
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(21, hy - 9.5);
    g.quadraticCurveTo(19.5, hy - 19, 23 + swing * 0.15, hy - 23.5);
    g.quadraticCurveTo(28.8, hy - 18, 27, hy - 9.5);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(120, 10, 5, 0.5)';
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(24, hy - 10);
    g.quadraticCurveTo(23, hy - 17, 23.6, hy - 21);
    g.stroke();
    g.fillStyle = GOLD[0];
    g.strokeStyle = '#9a6a10';
    g.lineWidth = 1;
    rounded(g, 20.6, hy - 11.5, 6.8, 3, 1.4);
    g.fill();
    g.stroke();
  }
  // The right arm up at the weapon (the weapon is drawn on top, from the team's kit).
  limb(g, [[34.5, 30 - bob], [39.5, 31], [37.5, 25.5]], 5, R.sleeve);
  circle(g, 37.2, 25, 3, R.hand, INK, 1.4);
}

/** Where the team's weapon is drawn on a unit on foot, in its box: the tip at (37, -4.5), the grip in its hand. */
export const HELD = { x: 37 - 7 * 1.3, y: -4.5, scale: 1.3 };

// ---- the weapons, held pointing up the road (and as pictures on barrels) ------------------------
export const WEAPON = { w: 14, h: 28 }; // drawn with its grip at (7, 22)
export const WEAPON_GLOW = ['#ffd27a', '#ffb060', '#ffe28a', '#fff1a0', '#ff8a4c', '#5fe8ff', '#d68cff', '#9ff6ff', '#bfeeff', '#e8b8ff', '#ffb347'];
const STEEL = '#3a3f4b';
const STEEL_LIGHT = '#6d7586';
function weapon(g, id) {
  if (id >= 7) return weaponMore(g, id);
  const x = 7;
  if (id === 0) {
    // Pistol: short and stubby.
    g.fillStyle = STEEL;
    rounded(g, x - 2, 10, 4, 12, 1.5);
    g.fill();
    g.fillStyle = STEEL_LIGHT;
    g.fillRect(x - 0.6, 11, 1.2, 8);
  } else if (id === 1) {
    // Rifle: long, a wooden stock.
    g.fillStyle = '#8a5a2b';
    rounded(g, x - 2.2, 18, 4.4, 9, 1.5);
    g.fill();
    g.fillStyle = STEEL;
    rounded(g, x - 1.6, 1, 3.2, 19, 1.2);
    g.fill();
    g.fillStyle = STEEL_LIGHT;
    g.fillRect(x - 0.5, 2, 1, 14);
  } else if (id === 2) {
    // Shotgun: two thick barrels.
    g.fillStyle = '#7a4a22';
    rounded(g, x - 3, 17, 6, 10, 2);
    g.fill();
    g.fillStyle = STEEL;
    rounded(g, x - 3.4, 3, 3.2, 16, 1.4);
    g.fill();
    rounded(g, x + 0.2, 3, 3.2, 16, 1.4);
    g.fill();
    circle(g, x - 1.8, 3.6, 1, '#111');
    circle(g, x + 1.8, 3.6, 1, '#111');
  } else if (id === 3) {
    // Minigun: a bundle of spinning barrels.
    g.fillStyle = STEEL;
    rounded(g, x - 4.5, 14, 9, 12, 3);
    g.fill();
    for (const dx of [-3, -1, 1, 3]) {
      g.fillStyle = dx % 2 ? STEEL_LIGHT : STEEL;
      rounded(g, x + dx - 0.9, 1, 1.8, 15, 0.9);
      g.fill();
    }
    g.fillStyle = '#ffd23f';
    g.fillRect(x - 4.5, 18, 9, 1.6);
  } else if (id === 4) {
    // Rocket launcher: a wide tube, the rocket's red nose out the front.
    g.fillStyle = '#5a6b3a';
    rounded(g, x - 4, 4, 8, 22, 3);
    g.fill();
    g.fillStyle = '#3d4a27';
    g.fillRect(x - 4, 9, 8, 2);
    g.fillRect(x - 4, 19, 8, 2);
    g.fillStyle = '#e74c3c';
    g.beginPath();
    g.moveTo(x - 3, 4.5);
    g.lineTo(x, 0);
    g.lineTo(x + 3, 4.5);
    g.closePath();
    g.fill();
  } else if (id === 5) {
    // Laser: white and sleek, a glowing cyan line.
    g.fillStyle = '#e9eef3';
    g.strokeStyle = '#8a97a6';
    g.lineWidth = 1;
    rounded(g, x - 3, 3, 6, 23, 3);
    g.fill();
    g.stroke();
    g.fillStyle = '#5fe8ff';
    g.shadowColor = '#5fe8ff';
    g.shadowBlur = 5;
    g.fillRect(x - 0.8, 4, 1.6, 17);
    circle(g, x, 3, 1.8, '#5fe8ff');
    g.shadowBlur = 0;
  } else {
    // Plasma cannon: dark, with a glowing purple core.
    g.fillStyle = '#2e2a44';
    rounded(g, x - 4.5, 6, 9, 20, 4);
    g.fill();
    g.fillStyle = '#d68cff';
    g.shadowColor = '#d68cff';
    g.shadowBlur = 7;
    circle(g, x, 12, 3, '#e8b8ff');
    g.shadowBlur = 0;
    g.fillStyle = '#4a4466';
    rounded(g, x - 2.5, 0.5, 5, 7, 2);
    g.fill();
  }
}

// ---- the tank, seen from above (drawn in a 50×62 box) ------------------------------------------
const TANK = { w: 50, h: 62 };
function tank(g, frame) {
  const c = 25;
  shadow(g, c, 57, 23, 6, 0.32);
  // Tracks, their links rolling, under olive guards.
  for (const x of [3.5, 36.5]) {
    g.fillStyle = '#23262d';
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    rounded(g, x, 11, 10, 46, 4);
    g.fill();
    g.stroke();
    g.fillStyle = '#545b69';
    for (let y = 12.5 + (frame % 2) * 2.5; y < 55; y += 5) rounded(g, x + 1.2, y, 7.6, 2.2, 1);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fillRect(x + 4.4, 12, 1.2, 44);
  }
  // The hull, its front sloped, a grille over the engine at the back, a little camouflage.
  g.fillStyle = grad(g, 10, 12, 40, 56, ['#8fb15a', '#56732e']);
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  rounded(g, 10, 13, 30, 43, 5);
  g.fill();
  g.stroke();
  g.save();
  rounded(g, 10, 13, 30, 43, 5);
  g.clip();
  for (const [x, y, rx, ry, col] of [
    [15, 20, 5, 3, 'rgba(60, 80, 30, 0.45)'],
    [35, 30, 4, 6, 'rgba(60, 80, 30, 0.45)'],
    [16, 47, 6, 3.5, 'rgba(160, 150, 90, 0.35)'],
    [33, 50, 4, 3, 'rgba(60, 80, 30, 0.45)'],
  ]) {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0.4, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(10, 13, 30, 5);
  g.restore();
  g.strokeStyle = 'rgba(30, 40, 15, 0.7)';
  g.lineWidth = 1;
  for (let x = 15; x <= 35; x += 3.4) {
    g.beginPath();
    g.moveTo(x, 47);
    g.lineTo(x, 53);
    g.stroke();
  }
  for (const x of [12.5, 37.5]) for (const y of [16, 53]) circle(g, x, y, 0.9, '#3d5220');
  // Exhausts at the back.
  for (const x of [14, 33]) {
    g.fillStyle = '#3a3f4b';
    rounded(g, x, 55, 3, 3.4, 1);
    g.fill();
  }
  // The turret, its long gun up the road, a hatch and a star.
  g.fillStyle = '#2f4218';
  rounded(g, c - 2.4, 0.5, 4.8, 26, 2);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  g.stroke();
  g.fillStyle = '#1d2a0f';
  rounded(g, c - 3.6, 0, 7.2, 4.2, 1.5);
  g.fill();
  g.stroke();
  g.fillStyle = '#3d5220';
  rounded(g, c - 4.5, 21, 9, 6, 2);
  g.fill();
  g.stroke();
  g.fillStyle = grad(g, 13, 24, 37, 46, ['#a3c66a', '#5c7a33']);
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  rounded(g, 13.5, 24.5, 23, 21, 9);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath();
  g.ellipse(20, 29, 5, 2.4, -0.4, 0, Math.PI * 2);
  g.fill();
  circle(g, 30, 39, 3.6, '#56732e', INK, 1.2);
  circle(g, 30, 39, 1.4, '#3d5220');
  g.fillStyle = '#fff6d0';
  g.strokeStyle = '#7d5a1c';
  g.lineWidth = 0.8;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 2 : 4.6;
    g.lineTo(20 + Math.cos(a) * r, 36 + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  g.stroke();
}

// ---- the dragon, from behind, wings beating (drawn in an 86×80 box, no shadow: it flies) ------------
const DRAGON = { w: 86, h: 80 };
function dragon(g, frame) {
  const c = 43;
  const up = [-12, -4, 8, -2][frame % 4];
  // Wings: a bony arm, the membrane between its fingers, lit from above.
  for (const s of [-1, 1]) {
    const tip = [c + s * 42, 14 + up];
    g.fillStyle = grad(g, c, 18, c + s * 42, 44, ['#3fbf86', '#16613f']);
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(c + s * 8, 30);
    g.quadraticCurveTo(c + s * 22, 12 + up * 0.6, tip[0], tip[1]);
    g.quadraticCurveTo(c + s * 38, 30 + up * 0.5, c + s * 35, 40 + up * 0.35);
    g.quadraticCurveTo(c + s * 30, 34 + up * 0.4, c + s * 26, 46 + up * 0.2);
    g.quadraticCurveTo(c + s * 21, 39 + up * 0.25, c + s * 16, 48);
    g.quadraticCurveTo(c + s * 13, 40, c + s * 8, 40);
    g.closePath();
    g.fill();
    g.stroke();
    // The bones.
    g.strokeStyle = '#0f4029';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(c + s * 9, 31);
    g.quadraticCurveTo(c + s * 22, 13 + up * 0.6, tip[0], tip[1]);
    for (const [fx, fy] of [
      [35, 40 + up * 0.35],
      [26, 46 + up * 0.2],
      [16, 48],
    ]) {
      g.moveTo(c + s * 22, 17 + up * 0.55);
      g.lineTo(c + s * fx, fy);
    }
    g.stroke();
    circle(g, tip[0], tip[1], 1.8, '#f5e6c8', INK, 1);
  }
  // The tail, curling behind, with a golden spade.
  const sw = frame % 2 ? 7 : -7;
  g.lineCap = 'round';
  for (const [w, col] of [
    [9.5, INK],
    [7, '#2f9e6e'],
  ]) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(c, 50);
    g.quadraticCurveTo(c + sw, 64, c - sw * 0.3, 74);
    g.stroke();
  }
  g.fillStyle = GOLD[0];
  g.strokeStyle = INK;
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(c - sw * 0.3, 80);
  g.lineTo(c - sw * 0.3 + 6, 72);
  g.lineTo(c - sw * 0.3, 74);
  g.lineTo(c - sw * 0.3 - 6, 72);
  g.closePath();
  g.fill();
  g.stroke();
  // Body and neck, scales lit from above, a row of golden spines.
  g.fillStyle = grad(g, c - 13, 24, c + 13, 58, ['#6fe0a8', '#26875a']);
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(c, 41, 13, 16.5, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(15, 64, 41, 0.35)';
  g.lineWidth = 1;
  for (const y of [33, 39, 45, 51]) {
    g.beginPath();
    g.arc(c - 5, y, 4, 0.2, Math.PI - 0.2);
    g.arc(c + 5, y, 4, 0.2, Math.PI - 0.2);
    g.stroke();
  }
  g.fillStyle = grad(g, c - 8, 12, c + 8, 30, ['#6fe0a8', '#2f9e6e']);
  g.strokeStyle = INK;
  g.lineWidth = 2;
  rounded(g, c - 6, 16, 12, 16, 6);
  g.fill();
  g.stroke();
  // The head, horns back, a glow of fire ahead of it.
  const fire = g.createRadialGradient(c, 4, 1, c, 4, 10);
  fire.addColorStop(0, 'rgba(255, 230, 120, 0.9)');
  fire.addColorStop(1, 'rgba(255, 120, 30, 0)');
  g.fillStyle = fire;
  g.beginPath();
  g.arc(c, 4, 10, 0, Math.PI * 2);
  g.fill();
  for (const s of [-1, 1]) {
    g.fillStyle = '#f5e6c8';
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(c + s * 4, 13);
    g.quadraticCurveTo(c + s * 12, 12, c + s * 13, 3);
    g.lineTo(c + s * 7.5, 10);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.fillStyle = grad(g, c - 9, 4, c + 9, 20, ['#7ff0b8', '#2f9e6e']);
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(c, 12, 8.6, 9.4, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath();
  g.ellipse(c - 3, 8.5, 3, 2, -0.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = GOLD[0];
  g.strokeStyle = '#9a6a10';
  g.lineWidth = 0.9;
  for (const y of [14, 22, 30, 37, 44, 51]) {
    g.beginPath();
    g.moveTo(c - 2.6, y + 2.4);
    g.lineTo(c, y - 3);
    g.lineTo(c + 2.6, y + 2.4);
    g.closePath();
    g.fill();
    g.stroke();
  }
}

// ---- the helicopter gunship, from above (drawn in a 90×90 box, no shadow: it flies) ------------------
export const HELI = { w: 90, h: 90 };
function helicopter(g, frame) {
  const c = 45;
  // The tail boom, its fin and rotor (the tail trails behind: down the screen).
  g.fillStyle = grad(g, c - 4, 50, c + 4, 82, ['#4f8a5a', '#2c5634']);
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  rounded(g, c - 3.5, 50, 7, 30, 3);
  g.fill();
  g.stroke();
  g.fillStyle = '#2c5634';
  rounded(g, c - 10, 74, 20, 5, 2);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(30, 34, 40, 0.8)';
  g.lineWidth = 2;
  const ta = frame * 1.3;
  g.beginPath();
  g.moveTo(c + 6 + Math.cos(ta) * 7, 80 + Math.sin(ta) * 2);
  g.lineTo(c + 6 - Math.cos(ta) * 7, 80 - Math.sin(ta) * 2);
  g.stroke();
  // Stub wings with rocket pods.
  g.fillStyle = '#3d6b46';
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  rounded(g, c - 25, 41, 50, 7, 3);
  g.fill();
  g.stroke();
  for (const s of [-1, 1]) {
    g.fillStyle = grad(g, c + s * 22 - 4, 34, c + s * 22 + 4, 54, ['#5d6470', '#2b2f38']);
    rounded(g, c + s * 22 - 4, 34, 8, 20, 3.5);
    g.fill();
    g.stroke();
    for (const dx of [-1.8, 1.8]) circle(g, c + s * 22 + dx, 36.5, 1.3, '#e74c3c');
  }
  // The body: a narrow gunship, glass for two, a gun under the nose.
  g.fillStyle = '#2b2f38';
  rounded(g, c - 1.6, 6, 3.2, 10, 1.5);
  g.fill();
  g.fillStyle = grad(g, c - 12, 14, c + 12, 60, ['#6fbf7c', '#2f6b39']);
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(c, 12);
  g.quadraticCurveTo(c + 12, 16, c + 11, 38);
  g.quadraticCurveTo(c + 10, 56, c, 58);
  g.quadraticCurveTo(c - 10, 56, c - 11, 38);
  g.quadraticCurveTo(c - 12, 16, c, 12);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = grad(g, c - 7, 15, c + 7, 36, ['#e6fbff', '#4fa8d8']);
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  for (const [y, h] of [
    [16, 10],
    [27.5, 9],
  ]) {
    rounded(g, c - 6.5, y, 13, h, 5);
    g.fill();
    g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.beginPath();
  g.ellipse(c - 2.5, 19.5, 2, 3.4, 0, 0, Math.PI * 2);
  g.fill();
  // A yellow stripe and a star.
  g.fillStyle = '#ffd23f';
  g.fillRect(c - 9.5, 49, 19, 2.4);
  // The rotor: its blur, and four blades turning.
  g.fillStyle = 'rgba(40, 44, 52, 0.16)';
  g.beginPath();
  g.arc(c, 40, 42, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(c, 40, 41, 0, Math.PI * 2);
  g.stroke();
  const a = frame * (Math.PI / 8);
  for (let k = 0; k < 4; k++) {
    const b = a + (k * Math.PI) / 2;
    g.strokeStyle = 'rgba(25, 28, 34, 0.9)';
    g.lineWidth = 3.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(c + Math.cos(b) * 4, 40 + Math.sin(b) * 4);
    g.lineTo(c + Math.cos(b) * 41, 40 + Math.sin(b) * 41);
    g.stroke();
  }
  circle(g, c, 40, 4.4, '#3a3f4b', INK, 1.4);
}

// ---- the battle robot, from behind, stomping up the road (drawn in a 64×70 box) ---------------
const MECH = { w: 64, h: 70 };
function mech(g, frame) {
  const c = 32;
  const step = [0, 2.4, 0, -2.4][frame % 4];
  const bob = frame % 2 ? 1.2 : 0;
  shadow(g, c, 66, 22, 5, 0.3);
  // Legs: thick, with knee guards and wide feet.
  for (const [x, d] of [
    [c - 12, step],
    [c + 12, -step],
  ]) {
    g.fillStyle = grad(g, x - 5, 0, x + 5, 0, ['#8d99a6', '#4f5966']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    rounded(g, x - 5, 44 + d * 0.5, 10, 16, 3);
    g.fill();
    g.stroke();
    g.fillStyle = '#ff9f1c';
    rounded(g, x - 6, 47 + d * 0.5, 12, 5, 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#3a414d';
    rounded(g, x - 7.5, 58 + d, 15, 7, 3);
    g.fill();
    g.stroke();
  }
  const y = -bob;
  // Hips, and the body: a broad armoured back, vents, a glowing core.
  g.fillStyle = '#4f5966';
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  rounded(g, c - 15, 40 + y, 30, 8, 3);
  g.fill();
  g.stroke();
  g.fillStyle = grad(g, c - 20, 18, c + 20, 46, ['#c3cdd8', '#6d7a88']);
  rounded(g, c - 20, 18 + y, 40, 26, 8);
  g.fill();
  g.stroke();
  g.fillStyle = '#ff9f1c';
  g.save();
  rounded(g, c - 20, 18 + y, 40, 26, 8);
  g.clip();
  for (let x = c - 26; x < c + 26; x += 7) {
    g.beginPath();
    g.moveTo(x, 44 + y);
    g.lineTo(x + 4, 44 + y);
    g.lineTo(x + 8, 39 + y);
    g.lineTo(x + 4, 39 + y);
    g.closePath();
    g.fill();
  }
  g.restore();
  g.strokeStyle = 'rgba(30, 36, 48, 0.55)';
  g.lineWidth = 1.2;
  for (const vy of [24, 28]) {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(c + s * 8, vy + y);
      g.lineTo(c + s * 16, vy + y);
      g.stroke();
    }
  }
  const core = g.createRadialGradient(c, 31 + y, 1, c, 31 + y, 7);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.5, '#7ff3ff');
  core.addColorStop(1, '#1aa6c4');
  g.fillStyle = core;
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(c, 31 + y, 6, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // Arms hanging at its sides, fists like hammers.
  for (const s of [-1, 1]) {
    g.fillStyle = grad(g, c + s * 26 - 5, 0, c + s * 26 + 5, 0, ['#a9b5c2', '#5d6774']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    rounded(g, c + s * 25 - 5, 26 + y - s * step * 0.4, 10, 18, 4);
    g.fill();
    g.stroke();
    g.fillStyle = '#3a414d';
    rounded(g, c + s * 25 - 6, 42 + y - s * step * 0.4, 12, 9, 3);
    g.fill();
    g.stroke();
  }
  // Shoulders, and the big cannon on its back pointing up the road.
  for (const s of [-1, 1]) {
    g.fillStyle = grad(g, c + s * 22 - 8, 12, c + s * 22 + 8, 26, ['#e0e7ee', '#7d8a98']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(c + s * 22, 20 + y, 9, 7, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#ff9f1c';
    g.beginPath();
    g.ellipse(c + s * 22, 20 + y, 4, 3, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = grad(g, c - 5, 0, c + 5, 0, ['#5d6774', '#2b313b']);
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  rounded(g, c - 4.5, 0.5 + y, 9, 22, 3);
  g.fill();
  g.stroke();
  g.fillStyle = '#1e2230';
  rounded(g, c - 6, 0 + y, 12, 4, 1.5);
  g.fill();
  g.fillStyle = '#7ff3ff';
  g.fillRect(c - 1, 5 + y, 2, 14);
  // The head: a small dome with a glowing band, an aerial.
  g.fillStyle = grad(g, c - 8, 8, c + 8, 20, ['#e0e7ee', '#8d99a6']);
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  rounded(g, c - 8, 9 + y, 16, 11, 5);
  g.fill();
  g.stroke();
  g.fillStyle = '#7ff3ff';
  g.fillRect(c - 6, 15 + y, 12, 2);
}

// ---- the jet fighter, from above, nose up the road (drawn in a 64×72 box, no shadow: it flies) ----
const JET = { w: 64, h: 72 };
function jet(g, frame) {
  const c = 32;
  // Afterburners.
  const flame = frame % 2 ? 16 : 11;
  for (const s of [-1, 1]) {
    const f = g.createLinearGradient(0, 58, 0, 58 + flame);
    f.addColorStop(0, 'rgba(255, 240, 180, 1)');
    f.addColorStop(0.4, 'rgba(255, 150, 40, 0.9)');
    f.addColorStop(1, 'rgba(255, 60, 20, 0)');
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(c + s * 4 - 3, 58);
    g.lineTo(c + s * 4 + 3, 58);
    g.lineTo(c + s * 4, 58 + flame);
    g.closePath();
    g.fill();
  }
  // Wings (swept back), with missiles under them, and the tail fins.
  g.fillStyle = grad(g, 0, 26, 0, 52, ['#c9d3de', '#7d8a98']);
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(c - 5, 24);
  g.lineTo(c - 30, 46);
  g.lineTo(c - 30, 51);
  g.lineTo(c - 5, 44);
  g.lineTo(c + 5, 44);
  g.lineTo(c + 30, 51);
  g.lineTo(c + 30, 46);
  g.lineTo(c + 5, 24);
  g.closePath();
  g.fill();
  g.stroke();
  for (const s of [-1, 1]) {
    g.fillStyle = '#e74c3c';
    rounded(g, c + s * 19 - 1.6, 37, 3.2, 12, 1.5);
    g.fill();
    g.fillStyle = '#ffffff';
    g.fillRect(c + s * 19 - 1.6, 44, 3.2, 5);
    g.fillStyle = grad(g, 0, 50, 0, 62, ['#b4c0cc', '#6d7a88']);
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(c + s * 4, 50);
    g.lineTo(c + s * 14, 60);
    g.lineTo(c + s * 14, 63);
    g.lineTo(c + s * 4, 59);
    g.closePath();
    g.fill();
    g.stroke();
  }
  // The body, the cockpit, a red stripe and a star.
  g.fillStyle = grad(g, c - 6, 0, c + 6, 0, ['#e6edf3', '#8d99a6']);
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(c, 2);
  g.quadraticCurveTo(c + 7, 14, c + 6, 30);
  g.lineTo(c + 6, 58);
  g.lineTo(c - 6, 58);
  g.lineTo(c - 6, 30);
  g.quadraticCurveTo(c - 7, 14, c, 2);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = grad(g, c - 4, 12, c + 4, 26, ['#e6fbff', '#3f8fd0']);
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  g.beginPath();
  g.ellipse(c, 19, 3.6, 7, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.beginPath();
  g.ellipse(c - 1.2, 17, 1, 3, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#e74c3c';
  g.fillRect(c - 6, 34, 12, 3);
  g.fillStyle = '#ffd23f';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 1.4 : 3.2;
    g.lineTo(c + Math.cos(a) * r, 45 + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
}

// ---- the phoenix, from behind, wings of fire (drawn in an 88×80 box, no shadow: it flies) --------
const PHOENIX = { w: 88, h: 80 };
function phoenix(g, frame) {
  const c = 44;
  const up = [-12, -4, 8, -2][frame % 4];
  // The tail: long feathers of flame trailing behind.
  for (const [dx, len, col] of [
    [-7, 30, '#ff7a1a'],
    [7, 30, '#ff7a1a'],
    [0, 36, '#ffd23f'],
  ]) {
    const sway = frame % 2 ? 3 : -3;
    g.fillStyle = grad(g, 0, 44, 0, 44 + len, [col, 'rgba(255, 60, 20, 0)']);
    g.beginPath();
    g.moveTo(c + dx - 4, 44);
    g.quadraticCurveTo(c + dx + sway, 44 + len * 0.6, c + dx + sway * 1.5, 44 + len);
    g.quadraticCurveTo(c + dx + 4 + sway, 44 + len * 0.5, c + dx + 4, 44);
    g.closePath();
    g.fill();
  }
  // Wings: feathers, from gold at the body to red at the tips.
  for (const s of [-1, 1]) {
    g.fillStyle = grad(g, c, 20, c + s * 44, 30, ['#ffe066', '#ff8a1a', '#e0301e']);
    g.strokeStyle = '#8a1f0c';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(c + s * 6, 30);
    g.quadraticCurveTo(c + s * 24, 8 + up * 0.6, c + s * 43, 12 + up);
    g.lineTo(c + s * 38, 22 + up * 0.8);
    g.lineTo(c + s * 42, 26 + up * 0.7);
    g.lineTo(c + s * 34, 31 + up * 0.5);
    g.lineTo(c + s * 37, 36 + up * 0.4);
    g.lineTo(c + s * 27, 38 + up * 0.25);
    g.lineTo(c + s * 28, 44 + up * 0.15);
    g.lineTo(c + s * 17, 42);
    g.quadraticCurveTo(c + s * 10, 40, c + s * 6, 40);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(255, 245, 200, 0.7)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(c + s * 8, 32);
    g.quadraticCurveTo(c + s * 22, 16 + up * 0.5, c + s * 38, 17 + up * 0.9);
    g.stroke();
  }
  // Body and head, glowing, with a golden crest.
  const glow = g.createRadialGradient(c, 30, 2, c, 30, 24);
  glow.addColorStop(0, 'rgba(255, 240, 160, 0.8)');
  glow.addColorStop(1, 'rgba(255, 140, 30, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(c, 30, 24, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = grad(g, c - 9, 20, c + 9, 48, ['#ffe066', '#ff7a1a']);
  g.strokeStyle = '#8a1f0c';
  g.lineWidth = 1.8;
  g.beginPath();
  g.ellipse(c, 34, 9, 13, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = grad(g, c - 7, 8, c + 7, 24, ['#fff3b0', '#ffb020']);
  g.beginPath();
  g.ellipse(c, 15, 7, 8, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  for (const [dx, h] of [
    [-3.5, 9],
    [0, 12],
    [3.5, 9],
  ]) {
    g.fillStyle = '#e0301e';
    g.beginPath();
    g.moveTo(c + dx - 1.8, 9);
    g.lineTo(c + dx, 9 - h);
    g.lineTo(c + dx + 1.8, 9);
    g.closePath();
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.ellipse(c - 2.5, 12, 2.2, 1.5, -0.5, 0, Math.PI * 2);
  g.fill();
}

// ---- the starship, from above, engines blazing (drawn in a 70×76 box, no shadow: it flies) -------
const SHIP = { w: 70, h: 76 };
function ship(g, frame) {
  const c = 35;
  // A faint shield around it.
  g.strokeStyle = `rgba(127, 243, 255, ${frame % 2 ? 0.35 : 0.2})`;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(c, 38, 33, 36, 0, 0, Math.PI * 2);
  g.stroke();
  // Engines' blue flames.
  const len = frame % 2 ? 14 : 10;
  for (const dx of [-12, 0, 12]) {
    const f = g.createLinearGradient(0, 60, 0, 60 + len);
    f.addColorStop(0, 'rgba(230, 255, 255, 1)');
    f.addColorStop(0.4, 'rgba(90, 210, 255, 0.9)');
    f.addColorStop(1, 'rgba(60, 120, 255, 0)');
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(c + dx - 3.5, 60);
    g.lineTo(c + dx + 3.5, 60);
    g.lineTo(c + dx, 60 + len);
    g.closePath();
    g.fill();
  }
  // Wings, with a cannon at each tip.
  for (const s of [-1, 1]) {
    g.fillStyle = grad(g, c, 30, c + s * 30, 58, ['#5b5f8f', '#2e3150']);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(c + s * 8, 26);
    g.lineTo(c + s * 30, 50);
    g.lineTo(c + s * 28, 60);
    g.lineTo(c + s * 8, 56);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#c9d3de';
    rounded(g, c + s * 29 - 2, 36, 4, 16, 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#ff4fd8';
    g.beginPath();
    g.arc(c + s * 29, 36, 1.8, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#7ff3ff';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(c + s * 11, 36);
    g.lineTo(c + s * 24, 51);
    g.stroke();
  }
  // The hull: an arrowhead, a cockpit of glass.
  g.fillStyle = grad(g, c - 10, 0, c + 10, 0, ['#e6edf3', '#8d99a6', '#5d6774']);
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(c, 2);
  g.lineTo(c + 11, 36);
  g.lineTo(c + 14, 60);
  g.lineTo(c - 14, 60);
  g.lineTo(c - 11, 36);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = grad(g, c - 5, 16, c + 5, 32, ['#e6fbff', '#7f6bff']);
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(c, 14);
  g.lineTo(c + 5, 30);
  g.lineTo(c - 5, 30);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#7ff3ff';
  for (const dx of [-8, 8]) g.fillRect(c + dx - 1, 40, 2, 14);
}

// ---- the held weapons after the plasma cannon ------------------------------------------------------
// ---- the later machines (Motaz, 12 Dec: "build tons of them"), from above like the tank ---------------------------
/** A cannon on its carriage: big spoked wheels turning, an iron barrel with gold bands, cannonballs at the back. */
const CANNON = { w: 50, h: 60 };
function cannon(g, frame) {
  const c = 25;
  shadow(g, c, 55, 22, 5.5, 0.3);
  // The trail of the carriage, back down the road.
  g.fillStyle = grad(g, c - 5, 30, c + 5, 58, ['#a8743c', '#6a4520']);
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  rounded(g, c - 4.5, 28, 9, 28, 3);
  g.fill();
  g.stroke();
  for (const [x, y] of [
    [c - 9, 50],
    [c - 4.5, 53],
    [c - 9, 55.5],
  ])
    circle(g, x, y, 2.6, '#2a2a30', INK, 1);
  // The wheels, a little turned toward us, spokes turning.
  for (const x of [8, 42]) {
    g.fillStyle = '#8a5a2b';
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(x, 30, 6, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = '#4a2e14';
    g.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4 + (frame % 2) * (Math.PI / 8);
      g.beginPath();
      g.moveTo(x + Math.cos(a) * 5, 30 + Math.sin(a) * 11.5);
      g.lineTo(x - Math.cos(a) * 5, 30 - Math.sin(a) * 11.5);
      g.stroke();
    }
    circle(g, x, 30, 2, '#3a3f4b', INK, 0.8);
  }
  // The axle and the barrel.
  g.fillStyle = '#4a2e14';
  g.fillRect(9, 28.5, 32, 3);
  g.fillStyle = grad(g, c - 6, 0, c + 6, 0, ['#5a606b', '#23262d']);
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(c - 3.6, 3);
  g.lineTo(c + 3.6, 3);
  g.lineTo(c + 6, 36);
  g.quadraticCurveTo(c, 41, c - 6, 36);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = GOLD[1];
  for (const y of [7, 20, 32]) g.fillRect(c - 4.2 - (y / 36) * 1.6, y, 8.4 + (y / 36) * 3.2, 1.8);
  g.fillStyle = '#16181d';
  rounded(g, c - 4.6, 1, 9.2, 4, 2);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.fillRect(c - 2.6, 8, 1.4, 22);
}

/** A biplane: two wings, the lower peeping out, a striped tail, its propeller a spinning blur, a pilot in goggles. */
const BIPLANE = { w: 90, h: 80 };
function biplane(g, frame) {
  const c = 45;
  // The lower wing, a little behind the upper.
  g.fillStyle = '#9c2a1e';
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  rounded(g, 8, 33, 74, 10, 4);
  g.fill();
  g.stroke();
  // The tail.
  g.fillStyle = grad(g, 30, 62, 60, 72, ['#ef6b4c', '#b3261a']);
  rounded(g, 31, 63, 28, 8, 3);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff';
  g.fillRect(43.5, 63.5, 3, 7);
  // The body, tapering to the tail.
  g.fillStyle = grad(g, c - 7, 10, c + 7, 70, ['#f2f2ee', '#b9b4a6']);
  g.beginPath();
  g.moveTo(c - 6.5, 10);
  g.lineTo(c + 6.5, 10);
  g.lineTo(c + 3, 70);
  g.lineTo(c - 3, 70);
  g.closePath();
  g.fill();
  g.stroke();
  // The upper wing, struts, roundels.
  g.fillStyle = grad(g, 4, 20, 86, 34, ['#ff7a5c', '#c8321f']);
  g.strokeStyle = INK;
  g.lineWidth = 1.7;
  rounded(g, 3, 21, 84, 13, 5);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.fillRect(6, 22.5, 78, 3);
  for (const x of [14, 76]) {
    circle(g, x, 27.5, 4.6, '#fff', INK, 1);
    circle(g, x, 27.5, 3, '#2559c4');
    circle(g, x, 27.5, 1.3, '#fff');
  }
  g.strokeStyle = '#5a1a10';
  g.lineWidth = 1;
  for (const x of [28, 62]) {
    g.beginPath();
    g.moveTo(x, 22);
    g.lineTo(x, 33);
    g.stroke();
  }
  // The pilot: a leather cap, goggles up, a scarf blowing back.
  circle(g, c, 42, 4.6, '#7a4f24', INK, 1.2);
  g.strokeStyle = '#9fd8ff';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(c - 3.5, 40);
  g.lineTo(c + 3.5, 40);
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(c + 2, 45);
  g.quadraticCurveTo(c + 6 + (frame % 2) * 2, 50, c + 4, 56);
  g.lineTo(c + 1, 47);
  g.closePath();
  g.fill();
  // The nose and the propeller, spinning.
  g.fillStyle = '#3a3f4b';
  rounded(g, c - 5, 6, 10, 6, 2);
  g.fill();
  g.fillStyle = 'rgba(200, 200, 200, 0.35)';
  g.beginPath();
  g.ellipse(c, 5, 16, 2.8, 0, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.translate(c, 5);
  g.scale(1, 0.25);
  g.rotate((frame * Math.PI) / 4);
  g.fillStyle = '#5a3a1a';
  rounded(g, -15, -1.8, 30, 3.6, 1.8);
  g.fill();
  g.restore();
  circle(g, c, 5, 2, GOLD[1], INK, 0.8);
}

/** An armoured car: four big wheels, sand-coloured plates, a turret with a machine gun, a spare wheel. */
const CAR = { w: 52, h: 72 };
function armouredCar(g, frame) {
  const c = 26;
  shadow(g, c, 67, 22, 5.5, 0.3);
  for (const [x, y] of [
    [5, 12],
    [39, 12],
    [5, 46],
    [39, 46],
  ]) {
    g.fillStyle = '#1e2026';
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    rounded(g, x, y, 8, 15, 3);
    g.fill();
    g.stroke();
    g.fillStyle = '#4a4f5b';
    for (let k = 0; k < 4; k++) g.fillRect(x + 1.4, y + 1.6 + ((k * 3.6 + (frame % 2) * 1.8) % 13), 5.2, 1.4);
  }
  g.fillStyle = grad(g, 9, 6, 43, 66, ['#e0c48a', '#9c7c44']);
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(c - 10, 5);
  g.lineTo(c + 10, 5);
  g.lineTo(c + 16, 14);
  g.lineTo(c + 16, 62);
  g.lineTo(c + 12, 66);
  g.lineTo(c - 12, 66);
  g.lineTo(c - 16, 62);
  g.lineTo(c - 16, 14);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(90, 70, 30, 0.6)';
  g.lineWidth = 1;
  for (const y of [15, 55]) {
    g.beginPath();
    g.moveTo(c - 15, y);
    g.lineTo(c + 15, y);
    g.stroke();
  }
  for (const x of [c - 13, c + 13]) for (const y of [18, 30, 42, 52]) circle(g, x, y, 0.9, '#6a5428');
  g.fillStyle = '#2a2a30';
  g.fillRect(c - 9, 7, 18, 3);
  circle(g, c, 61, 5.4, '#1e2026', INK, 1.2);
  circle(g, c, 61, 2.2, '#6d7586');
  // The turret and its gun.
  g.fillStyle = STEEL;
  rounded(g, c - 1.6, 1, 3.2, 24, 1.2);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = grad(g, c - 10, 26, c + 10, 46, ['#ecd39c', '#a8874c']);
  g.lineWidth = 1.7;
  g.beginPath();
  g.arc(c, 35, 10, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  circle(g, c + 4, 38, 2.8, '#c4a468', INK, 1);
  g.fillStyle = 'rgba(255,255,255,0.3)';
  g.beginPath();
  g.ellipse(c - 4, 31, 3.5, 1.8, -0.5, 0, Math.PI * 2);
  g.fill();
}

/** A hover tank: no wheels, four glowing pads it floats on, a sleek hull, twin plasma barrels, cyan lines. */
const HOVERT = { w: 64, h: 78 };
function hoverTank(g, frame) {
  const c = 32;
  const pulse = frame % 2 ? 1 : 0.7;
  for (const [x, y] of [
    [12, 20],
    [52, 20],
    [12, 60],
    [52, 60],
  ]) {
    const glow = g.createRadialGradient(x, y, 1, x, y, 11);
    glow.addColorStop(0, `rgba(200, 255, 255, ${pulse})`);
    glow.addColorStop(1, 'rgba(60, 200, 255, 0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(x, y, 11, 0, Math.PI * 2);
    g.fill();
    circle(g, x, y, 5.5, '#2a3446', INK, 1.3);
    circle(g, x, y, 3, '#7ff6ff');
  }
  g.fillStyle = grad(g, 8, 10, 56, 70, ['#b9c6dc', '#56647e']);
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(c - 10, 8);
  g.lineTo(c + 10, 8);
  g.lineTo(c + 22, 24);
  g.lineTo(c + 22, 58);
  g.lineTo(c + 12, 72);
  g.lineTo(c - 12, 72);
  g.lineTo(c - 22, 58);
  g.lineTo(c - 22, 24);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = '#4ff0ff';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(c - 18, 26);
  g.lineTo(c - 18, 56);
  g.moveTo(c + 18, 26);
  g.lineTo(c + 18, 56);
  g.moveTo(c - 9, 69);
  g.lineTo(c + 9, 69);
  g.stroke();
  // Twin barrels, the turret.
  for (const dx of [-4, 4]) {
    g.fillStyle = '#2a3446';
    rounded(g, c + dx - 1.8, 0, 3.6, 30, 1.4);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1;
    g.stroke();
    circle(g, c + dx, 1.5, 1.6, '#7ff6ff');
  }
  g.fillStyle = grad(g, c - 13, 28, c + 13, 52, ['#d4ddec', '#6a7894']);
  g.strokeStyle = INK;
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(c - 8, 27);
  g.lineTo(c + 8, 27);
  g.lineTo(c + 13, 36);
  g.lineTo(c + 10, 50);
  g.lineTo(c - 10, 50);
  g.lineTo(c - 13, 36);
  g.closePath();
  g.fill();
  g.stroke();
  circle(g, c, 40, 3.6, '#1e2a3c', INK, 1);
  circle(g, c, 40, 1.8, '#7ff6ff');
}

/** A flying saucer: a silver disc, a ring of lights running round, a glass dome with a little green pilot in it. */
const SAUCER = { w: 94, h: 72 };
function saucer(g, frame) {
  const c = 47;
  const cy = 36;
  g.fillStyle = grad(g, 4, 10, 90, 62, ['#f0f4fa', '#8d98ab', '#5c667a']);
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.beginPath();
  g.ellipse(c, cy, 44, 30, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(60, 70, 90, 0.6)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.ellipse(c, cy, 32, 21.5, 0, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const on = (i + frame * 3) % 4 === 0;
    const x = c + Math.cos(a) * 38;
    const y = cy + Math.sin(a) * 25.5;
    if (on) {
      const glow = g.createRadialGradient(x, y, 0.5, x, y, 6);
      glow.addColorStop(0, 'rgba(255, 255, 200, 1)');
      glow.addColorStop(1, 'rgba(255, 220, 80, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(x, y, 6, 0, Math.PI * 2);
      g.fill();
    }
    circle(g, x, y, 2.2, on ? '#fff7b0' : ['#ff5a5a', '#5ad1ff', '#7dff7a'][i % 3], INK, 0.8);
  }
  // The dome, and the little pilot waving.
  g.fillStyle = 'rgba(120, 230, 255, 0.55)';
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(c, cy, 15, 13, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  circle(g, c, cy + 1, 6, '#7ad85a', INK, 1.1);
  for (const s of [-1, 1]) {
    circle(g, c + s * 2.4, cy - 0.5, 1.9, '#111');
    circle(g, c + s * 2.4 - 0.5, cy - 1.1, 0.6, '#fff');
    g.strokeStyle = '#4a9a38';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(c + s * 2.5, cy - 4.5);
    g.lineTo(c + s * 4.2, cy - 9);
    g.stroke();
    circle(g, c + s * 4.2, cy - 9.2, 1.2, '#7ad85a');
  }
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.beginPath();
  g.ellipse(c - 6, cy - 6, 5, 2.4, -0.5, 0, Math.PI * 2);
  g.fill();
}

// ---- each era's own weapon, in the weapon's box (tip up, grip at (7, 22)) ---------------------------------------
const WOOD = ['#c08a50', '#7a4f24'];
const NATIVE = {
  // Cave people: a wooden spear with a flint head.
  10: (g) => {
    g.fillStyle = grad(g, 6, 0, 8, 0, WOOD);
    g.strokeStyle = INK;
    g.lineWidth = 0.9;
    rounded(g, 6, 6, 2.2, 22, 1);
    g.fill();
    g.stroke();
    g.fillStyle = grad(g, 4, 0, 10, 9, ['#b9b4aa', '#6d6a64']);
    g.beginPath();
    g.moveTo(7.1, -1);
    g.lineTo(10, 5.5);
    g.lineTo(7.1, 8.5);
    g.lineTo(4.2, 5.5);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = '#6a4220';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(5.6, 9.5);
    g.lineTo(8.6, 11);
    g.moveTo(5.6, 11);
    g.lineTo(8.6, 12.5);
    g.stroke();
  },
  // Hunters: a bow, its string, an arrow on it.
  11: (g) => {
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(3, 2);
    g.quadraticCurveTo(14, 13, 3, 26);
    g.stroke();
    g.strokeStyle = '#a0703c';
    g.lineWidth = 1.8;
    g.stroke();
    g.strokeStyle = '#f0ead8';
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(3, 2);
    g.lineTo(3, 26);
    g.stroke();
    g.strokeStyle = '#6a4520';
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(6, 3);
    g.lineTo(6, 22);
    g.stroke();
    g.fillStyle = '#555';
    g.beginPath();
    g.moveTo(6, 0.5);
    g.lineTo(7.6, 4);
    g.lineTo(4.4, 4);
    g.closePath();
    g.fill();
  },
  // Farmers: a wooden slingshot.
  0: (g) => {
    g.strokeStyle = INK;
    g.lineWidth = 3.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(7, 26);
    g.lineTo(7, 14);
    g.lineTo(3, 6);
    g.moveTo(7, 14);
    g.lineTo(11, 6);
    g.stroke();
    g.strokeStyle = '#a0703c';
    g.lineWidth = 2.2;
    g.stroke();
    g.strokeStyle = '#c0392b';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(3, 6.5);
    g.quadraticCurveTo(7, 11, 11, 6.5);
    g.stroke();
  },
  // Ancient warriors: a javelin with a bronze point.
  12: (g) => {
    g.fillStyle = grad(g, 6, 0, 8, 0, WOOD);
    g.strokeStyle = INK;
    g.lineWidth = 0.8;
    rounded(g, 6.2, 5, 1.8, 23, 0.9);
    g.fill();
    g.stroke();
    g.fillStyle = grad(g, 5, 0, 9, 8, ['#ffe08a', '#b07a14']);
    g.beginPath();
    g.moveTo(7.1, -2);
    g.lineTo(9, 5.5);
    g.lineTo(5.2, 5.5);
    g.closePath();
    g.fill();
    g.stroke();
  },
  // Knights: a crossbow.
  2: (g) => {
    g.fillStyle = grad(g, 5, 0, 9, 0, WOOD);
    g.strokeStyle = INK;
    g.lineWidth = 0.9;
    rounded(g, 5.3, 6, 3.4, 21, 1.2);
    g.fill();
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(0.5, 11);
    g.quadraticCurveTo(7, 4, 13.5, 11);
    g.stroke();
    g.strokeStyle = STEEL_LIGHT;
    g.lineWidth = 1.4;
    g.stroke();
    g.strokeStyle = '#eee';
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(0.8, 11);
    g.lineTo(13.2, 11);
    g.stroke();
    g.fillStyle = STEEL;
    g.beginPath();
    g.moveTo(7, 1);
    g.lineTo(8.4, 5);
    g.lineTo(5.6, 5);
    g.closePath();
    g.fill();
  },
  // Pharaoh's guards: a curved throwing stick.
  14: (g) => {
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(7, 26);
    g.quadraticCurveTo(12, 12, 5, 2);
    g.stroke();
    g.strokeStyle = '#c98a3a';
    g.lineWidth = 2.4;
    g.stroke();
    g.strokeStyle = '#2a5fb0';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(8.6, 15);
    g.lineTo(9.6, 12.5);
    g.stroke();
  },
  // Desert warriors: a dark recurved bow with gold tips, an arrow on it.
  15: (g) => {
    g.strokeStyle = INK;
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(1.5, 3);
    g.quadraticCurveTo(4, 5, 6, 8);
    g.quadraticCurveTo(13, 14, 6, 20);
    g.quadraticCurveTo(4, 23, 1.5, 25);
    g.stroke();
    g.strokeStyle = '#5a3818';
    g.lineWidth = 1.9;
    g.stroke();
    circle(g, 1.5, 3, 1.3, GOLD[0]);
    circle(g, 1.5, 25, 1.3, GOLD[0]);
    g.strokeStyle = '#f0ead8';
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(1.5, 3);
    g.lineTo(1.5, 25);
    g.stroke();
    g.strokeStyle = '#8a5a2b';
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(5, 2);
    g.lineTo(5, 22);
    g.stroke();
    g.fillStyle = GOLD[1];
    g.beginPath();
    g.moveTo(5, -0.5);
    g.lineTo(6.6, 3);
    g.lineTo(3.4, 3);
    g.closePath();
    g.fill();
  },
  // Ninjas: throwing stars in the hand.
  16: (g) => {
    for (const [x, y] of [
      [7, 9],
      [9.5, 15],
    ]) {
      g.fillStyle = '#c9ced8';
      g.strokeStyle = INK;
      g.lineWidth = 0.9;
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 ? 1.4 : 4.6;
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      g.stroke();
      circle(g, x, y, 0.9, '#333');
    }
  },
  // Pirates: a flintlock pistol.
  18: (g) => {
    g.fillStyle = grad(g, 4, 0, 10, 0, WOOD);
    g.strokeStyle = INK;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(5, 27);
    g.quadraticCurveTo(3, 21, 5.5, 17);
    g.lineTo(9, 17);
    g.quadraticCurveTo(10, 22, 9, 27);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = STEEL;
    rounded(g, 5.8, 4, 2.6, 15, 1);
    g.fill();
    g.fillStyle = GOLD[1];
    g.fillRect(5.4, 4, 3.4, 1.6);
    g.fillRect(5.4, 16, 3.4, 1.6);
  },
  // Special forces: a short black rifle, a red aiming light.
  21: (g) => {
    g.fillStyle = '#1e2026';
    g.strokeStyle = INK;
    g.lineWidth = 0.9;
    rounded(g, 4.8, 3, 4.4, 24, 1.2);
    g.fill();
    g.stroke();
    g.fillStyle = '#3a3f4b';
    g.fillRect(4.2, 12, 5.6, 4);
    circle(g, 7, 3.6, 1.1, '#ff3030');
    g.strokeStyle = 'rgba(255, 40, 40, 0.55)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(7, 3);
    g.lineTo(7, -4);
    g.stroke();
  },
  // Astronauts: a white laser pistol, its cyan lens.
  22: (g) => {
    g.fillStyle = grad(g, 4, 0, 10, 0, ['#ffffff', '#b9c3d1']);
    g.strokeStyle = INK;
    g.lineWidth = 1;
    rounded(g, 4.5, 8, 5, 18, 2);
    g.fill();
    g.stroke();
    rounded(g, 5.4, 3, 3.2, 7, 1.2);
    g.fill();
    g.stroke();
    circle(g, 7, 3.4, 1.5, '#5ff4ff', INK, 0.6);
    g.fillStyle = '#3498db';
    g.fillRect(5, 14, 4, 2);
  },
  // Future troopers: a long energy rifle, glowing.
  24: (g) => {
    g.fillStyle = grad(g, 4, 0, 10, 0, ['#4a6aa8', '#1f3260']);
    g.strokeStyle = INK;
    g.lineWidth = 1;
    rounded(g, 4.3, 1, 5.4, 26, 2);
    g.fill();
    g.stroke();
    g.strokeStyle = '#6ff3ff';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(7, 4);
    g.lineTo(7, 20);
    g.stroke();
    circle(g, 7, 1.8, 1.6, '#cffcff', INK, 0.6);
  },
  // Musketeers: a long musket with a bayonet.
  13: (g) => {
    g.fillStyle = grad(g, 4, 0, 10, 0, WOOD);
    g.strokeStyle = INK;
    g.lineWidth = 0.9;
    rounded(g, 4.6, 15, 4.8, 12.5, 1.6);
    g.fill();
    g.stroke();
    g.fillStyle = STEEL;
    rounded(g, 5.9, 3, 2.2, 14, 1);
    g.fill();
    g.fillStyle = '#d0d4dc';
    g.beginPath();
    g.moveTo(8.6, -3);
    g.lineTo(9.4, 4);
    g.lineTo(8, 4);
    g.closePath();
    g.fill();
    g.fillStyle = GOLD[1];
    g.fillRect(5.6, 14, 2.8, 1.6);
  },
};

function weaponMore(g, id) {
  const x = 7;
  if (id === 7) {
    // Lightning gun: copper coils and a crackling blue orb.
    g.fillStyle = '#3a3f4b';
    rounded(g, x - 3, 10, 6, 17, 2);
    g.fill();
    g.fillStyle = '#d98b3a';
    for (const y of [12, 16, 20]) g.fillRect(x - 4, y, 8, 2);
    g.shadowColor = '#7ff3ff';
    g.shadowBlur = 6;
    circle(g, x, 6, 4.5, '#bff8ff', '#1aa6c4', 1);
    g.shadowBlur = 0;
  } else if (id === 8) {
    // Freeze ray: white, a crystal of ice at its tip.
    g.fillStyle = '#e9f6ff';
    g.strokeStyle = '#7ab8e0';
    g.lineWidth = 1;
    rounded(g, x - 3.5, 8, 7, 19, 3);
    g.fill();
    g.stroke();
    g.fillStyle = '#9fe3ff';
    g.shadowColor = '#9fe3ff';
    g.shadowBlur = 5;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 3.5, 5);
    g.lineTo(x, 10);
    g.lineTo(x - 3.5, 5);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
  } else if (id === 9) {
    // Railgun: two long rails, violet light between them.
    g.fillStyle = '#2b2f38';
    rounded(g, x - 4, 16, 8, 11, 2);
    g.fill();
    g.fillRect(x - 4, 0, 2.2, 18);
    g.fillRect(x + 1.8, 0, 2.2, 18);
    g.fillStyle = '#d68cff';
    g.shadowColor = '#d68cff';
    g.shadowBlur = 6;
    g.fillRect(x - 1, 1, 2, 15);
    g.shadowBlur = 0;
  } else {
    // Meteor launcher: a wide, scorched tube with a glowing rock at its mouth.
    g.fillStyle = '#5a3a2a';
    rounded(g, x - 5, 5, 10, 22, 3);
    g.fill();
    g.fillStyle = '#3a2418';
    g.fillRect(x - 5, 12, 10, 2);
    g.fillRect(x - 5, 20, 10, 2);
    g.shadowColor = '#ff8a1a';
    g.shadowBlur = 7;
    circle(g, x, 4, 4.2, '#ff8a1a', '#7a2a0c', 1);
    g.shadowBlur = 0;
  }
}

// ---- and their big pictures over barrels ----------------------------------------------------------
function showcaseMore(g, id) {
  if (id === 7) {
    // Lightning gun: a dark body wound with copper coils, a glass orb crackling at the muzzle.
    rounded(g, 6, 11, 44, 14, 5);
    outlineFill(g, grad(g, 0, 11, 0, 25, ['#5d6774', '#2b313b']));
    for (const x of [16, 23, 30, 37]) {
      rounded(g, x, 8, 4, 20, 2);
      outlineFill(g, grad(g, x, 0, x + 4, 0, ['#ffb366', '#a65a1c']), '#5e2f0c', 1);
    }
    rounded(g, 12, 24, 7, 10, 2);
    outlineFill(g, '#3a3f4b');
    g.shadowColor = '#7ff3ff';
    g.shadowBlur = 10;
    const orb = g.createRadialGradient(58, 18, 1, 58, 18, 10);
    orb.addColorStop(0, '#ffffff');
    orb.addColorStop(0.5, '#9ff6ff');
    orb.addColorStop(1, '#1aa6c4');
    g.fillStyle = orb;
    g.beginPath();
    g.arc(58, 18, 9, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(53, 14);
    g.lineTo(57, 18);
    g.lineTo(55, 20);
    g.lineTo(62, 23);
    g.stroke();
  } else if (id === 8) {
    // Freeze ray: smooth and white, frost-blue lines, a crystal of ice for a muzzle.
    g.beginPath();
    g.moveTo(6, 13);
    g.quadraticCurveTo(30, 6, 52, 12);
    g.lineTo(52, 24);
    g.lineTo(28, 24);
    g.lineTo(22, 33);
    g.lineTo(14, 33);
    g.lineTo(16, 24);
    g.lineTo(6, 23);
    g.closePath();
    outlineFill(g, grad(g, 0, 8, 0, 33, ['#ffffff', '#cfe6f5']), '#5d8fb0');
    g.strokeStyle = '#7fd3ff';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(10, 18);
    g.lineTo(48, 17);
    g.stroke();
    g.shadowColor = '#9fe3ff';
    g.shadowBlur = 10;
    g.beginPath();
    g.moveTo(52, 10);
    g.lineTo(68, 18);
    g.lineTo(52, 26);
    g.lineTo(57, 18);
    g.closePath();
    outlineFill(g, grad(g, 52, 10, 68, 26, ['#ffffff', '#7fd3ff']), '#2a7fb0', 1.2);
    g.shadowBlur = 0;
    shine(g, 12, 10, 30, 2);
  } else if (id === 9) {
    // Railgun: two long rails, violet light running between, a heavy stock.
    rounded(g, 4, 12, 22, 14, 4);
    outlineFill(g, grad(g, 0, 12, 0, 26, ['#4a4f5c', '#20242c']));
    rounded(g, 10, 24, 7, 10, 2);
    outlineFill(g, '#2b2f38');
    for (const y of [9, 23]) {
      rounded(g, 22, y, 48, 4.5, 2);
      outlineFill(g, grad(g, 0, y, 0, y + 4.5, ['#8d99a6', '#3a414d']));
    }
    g.shadowColor = '#d68cff';
    g.shadowBlur = 10;
    g.fillStyle = '#f0d0ff';
    rounded(g, 24, 15.5, 44, 5, 2.5);
    g.fill();
    g.shadowBlur = 0;
  } else {
    // Meteor launcher: a fat scorched barrel, glowing vents, a burning rock at its mouth.
    rounded(g, 6, 8, 46, 20, 7);
    outlineFill(g, grad(g, 0, 8, 0, 28, ['#7a4e36', '#3a2418']));
    for (const x of [18, 26, 34]) {
      rounded(g, x, 12, 4, 12, 2);
      outlineFill(g, '#ff8a1a', '#7a2a0c', 1);
    }
    rounded(g, 12, 26, 7, 9, 2);
    outlineFill(g, '#3a2418');
    g.shadowColor = '#ff8a1a';
    g.shadowBlur = 12;
    const rock = g.createRadialGradient(59, 16, 1, 60, 18, 11);
    rock.addColorStop(0, '#fff0b0');
    rock.addColorStop(0.45, '#ff8a1a');
    rock.addColorStop(1, '#7a2a0c');
    g.fillStyle = rock;
    g.beginPath();
    g.moveTo(51, 14);
    g.lineTo(58, 8);
    g.lineTo(67, 11);
    g.lineTo(70, 19);
    g.lineTo(64, 27);
    g.lineTo(54, 26);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = '#4a1a08';
    g.lineWidth = 1.2;
    g.stroke();
  }
}

// ---- colours for the rounds after the first: the same units and weapons again, recoloured ------------
/** The colour of each round of the ladder after the first (golden, crystal, cosmic). */
export const TIER_COLOURS = [null, '#ffc21a', '#3fe6ff', '#c24bff'];
const TINTS = new WeakMap();
/** A sprite in another colour (its shading kept), made once and kept. */
export function tint(spr, colour) {
  if (!colour) return spr;
  let byColour = TINTS.get(spr);
  if (!byColour) TINTS.set(spr, (byColour = new Map()));
  let out = byColour.get(colour);
  if (out) return out;
  out = document.createElement('canvas');
  out.width = spr.width;
  out.height = spr.height;
  const g = out.getContext('2d');
  g.drawImage(spr, 0, 0);
  g.globalCompositeOperation = 'color';
  g.globalAlpha = 0.8;
  g.fillStyle = colour;
  g.fillRect(0, 0, out.width, out.height);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.22;
  g.fillRect(0, 0, out.width, out.height);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(spr, 0, 0);
  byColour.set(colour, out);
  return out;
}

// ---- monsters ----------------------------------------------------------------------------------
export const MONSTER_LOOKS = [
  { fill: '#a66be0', light: '#d2a6ff', dark: '#5e2f93', belly: '#e9d3ff' },
  { fill: '#4cc777', light: '#9cf0b6', dark: '#1f7d45', belly: '#d6f8e1' },
  { fill: '#ff8a4c', light: '#ffc29a', dark: '#a8471c', belly: '#ffe4d1' },
  { fill: '#4aa8f0', light: '#a6d8ff', dark: '#1d5f9c', belly: '#d8eeff' },
];
/** Each kind's colours (blobs come in four; the rest have their own). */
export const KIND_LOOKS = {
  spiky: { fill: '#ff6b6b', light: '#ffb3a7', dark: '#a12d2d', belly: '#ffd6cf' },
  bat: { fill: '#7d5ba6', light: '#b79be0', dark: '#3f2a5c', belly: '#d9c8f0' },
  beetle: { fill: '#2bb39b', light: '#7fe8d4', dark: '#126357', belly: '#c8f5ec' },
  ghost: { fill: '#e8f1ff', light: '#ffffff', dark: '#8aa4c8', belly: '#ffffff' },
  golem: { fill: '#8d939b', light: '#c9cfd6', dark: '#4d535b', belly: '#b0b6bd' },
  dragon: { fill: '#c8323a', light: '#ff8a70', dark: '#6e1410', belly: '#ffd0b0' },
  phoenix: { fill: '#ff8a1a', light: '#ffe066', dark: '#a8300c', belly: '#fff3b0' },
};
export const BOSS_LOOKS = [
  { fill: '#8e44ad', light: '#c98ce6', dark: '#4a1f5e', belly: '#e8c8f5', crown: '#ffd23f', horns: '#f5e6c8' },
  { fill: '#e8552f', light: '#ffa070', dark: '#7a1f0c', belly: '#ffd0b0', crown: '#3a3a3a', horns: '#3a2a1a', lava: true },
  { fill: '#7ec8f0', light: '#e0f6ff', dark: '#2a6f9c', belly: '#ffffff', crown: '#bfefff', horns: '#ffffff', ice: true },
  { fill: '#2e3150', light: '#5b5f8f', dark: '#11122a', belly: '#4a4e7a', crown: '#c0392b', horns: '#8a8fb5', glow: true },
  { fill: '#e8b420', light: '#ffe58a', dark: '#7a5208', belly: '#fff3c4', crown: '#ff4f4f', horns: '#fff8e0' },
  { fill: '#5aa832', light: '#a8e070', dark: '#24521a', belly: '#d8f0b0', crown: '#ffd23f', horns: '#3a2a1a', lava: true },
  { fill: '#ff8fd0', light: '#ffd6ee', dark: '#9c2a6e', belly: '#ffffff', crown: '#bff8ff', horns: '#ffffff', ice: true },
  { fill: '#2f5fc8', light: '#7fa8ff', dark: '#132a66', belly: '#a8c4ff', crown: '#ffd23f', horns: '#d0dcff', glow: true },
];
export const MONSTER = { w: 84, h: 84 };

/** Eyes looking down the road at the team, with grumpy brows. */
function eyes(g, c, y, look, size = 1, glow = false) {
  for (const s of [-1, 1]) {
    const ex = c + s * 11 * size;
    if (glow) {
      g.fillStyle = '#ffdd55';
      g.shadowColor = '#ffaa00';
      g.shadowBlur = 8;
      g.beginPath();
      g.ellipse(ex, y, 6 * size, 4.5 * size, 0, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;
      continue;
    }
    g.fillStyle = '#fff';
    g.strokeStyle = look.dark;
    g.lineWidth = 1.8;
    g.beginPath();
    g.ellipse(ex, y, 8 * size, 9 * size, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    circle(g, ex - s, y + 3.5 * size, 4.2 * size, '#2b2230');
    circle(g, ex - s - 1.2, y + 2 * size, 1.5 * size, '#fff');
    g.strokeStyle = '#2b2230';
    g.lineWidth = 2.6 * size;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(c + s * 19 * size, y - 11 * size);
    g.lineTo(c + s * 5 * size, y - 7 * size);
    g.stroke();
  }
}
function mouth(g, c, y, w, open) {
  g.fillStyle = '#5a1f2a';
  g.beginPath();
  g.ellipse(c, y, w, open ? 6 : 4.5, 0, 0, Math.PI);
  g.fill();
  g.fillStyle = '#fff';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(c + s * (w * 0.62), y);
    g.lineTo(c + s * (w * 0.4), y + 5);
    g.lineTo(c + s * (w * 0.18), y);
    g.fill();
  }
}
function body(g, c, cy, rx, ry, look) {
  const b = g.createRadialGradient(c - rx * 0.32, cy - ry * 0.45, 3, c, cy, rx + 6);
  b.addColorStop(0, look.light);
  b.addColorStop(0.55, look.fill);
  b.addColorStop(1, look.dark);
  g.fillStyle = b;
  g.strokeStyle = look.dark;
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(c, cy, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
}

function blob(g, look, frame) {
  const c = 42;
  const sq = frame ? 1.04 : 0.97;
  const cy = 46 + (frame ? 1 : 0);
  shadow(g, c, 76, 26, 6, 0.25);
  g.fillStyle = look.dark;
  g.beginPath();
  g.ellipse(c - 14, 72 - (frame ? 2 : 0), 8, 5, 0, 0, Math.PI * 2);
  g.ellipse(c + 14, 72 - (frame ? 0 : 2), 8, 5, 0, 0, Math.PI * 2);
  g.fill();
  for (const s of [-1, 1]) {
    g.fillStyle = look.dark;
    g.beginPath();
    g.moveTo(c + s * 10, cy - 24);
    g.lineTo(c + s * 16, cy - 36);
    g.lineTo(c + s * 20, cy - 22);
    g.closePath();
    g.fill();
  }
  body(g, c, cy, 31 * sq, 28 / sq, look);
  g.fillStyle = look.belly;
  g.globalAlpha = 0.55;
  g.beginPath();
  g.ellipse(c, cy + 10, 17, 12, 0, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  eyes(g, c, cy - 7, look);
  mouth(g, c, cy + 12, 9, frame);
}

function spiky(g, look, frame) {
  const c = 42;
  const cy = 45;
  shadow(g, c, 76, 24, 6, 0.25);
  // Spikes all round, turning a little each step.
  g.fillStyle = look.dark;
  const turn = frame * 0.2;
  for (let i = 0; i < 14; i++) {
    const a = turn + (i / 14) * Math.PI * 2;
    g.beginPath();
    g.moveTo(c + Math.cos(a - 0.18) * 24, cy + Math.sin(a - 0.18) * 24);
    g.lineTo(c + Math.cos(a) * 38, cy + Math.sin(a) * 38);
    g.lineTo(c + Math.cos(a + 0.18) * 24, cy + Math.sin(a + 0.18) * 24);
    g.closePath();
    g.fill();
  }
  body(g, c, cy, 27, 27, look);
  eyes(g, c, cy - 4, look, 0.9);
  mouth(g, c, cy + 12, 8, frame);
}

function bat(g, look, frame) {
  const c = 42;
  const cy = 44;
  shadow(g, c, 78, 18, 4, 0.18);
  // Wings, flapping.
  const up = frame ? -10 : 6;
  for (const s of [-1, 1]) {
    g.fillStyle = look.dark;
    g.strokeStyle = '#2a1a3e';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(c + s * 12, cy - 4);
    g.quadraticCurveTo(c + s * 34, cy - 18 + up, c + s * 41, cy + up * 0.4);
    g.quadraticCurveTo(c + s * 33, cy + 2, c + s * 30, cy + 10 + up * 0.3);
    g.quadraticCurveTo(c + s * 24, cy + 4, c + s * 20, cy + 12);
    g.quadraticCurveTo(c + s * 16, cy + 6, c + s * 12, cy + 8);
    g.closePath();
    g.fill();
    g.stroke();
    // Little ears.
    g.fillStyle = look.fill;
    g.beginPath();
    g.moveTo(c + s * 6, cy - 16);
    g.lineTo(c + s * 13, cy - 30);
    g.lineTo(c + s * 16, cy - 12);
    g.closePath();
    g.fill();
  }
  body(g, c, cy, 20, 19, look);
  eyes(g, c, cy - 3, look, 0.7);
  mouth(g, c, cy + 8, 6, true);
}

function beetle(g, look, frame) {
  const c = 42;
  const cy = 44;
  shadow(g, c, 76, 26, 7, 0.28);
  // Six legs, stepping.
  g.strokeStyle = '#1d2b2a';
  g.lineWidth = 3;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = cy - 10 + i * 12;
      const k = (i + frame) % 2 ? 4 : -4;
      g.beginPath();
      g.moveTo(c + s * 22, y);
      g.lineTo(c + s * 34, y + k);
      g.lineTo(c + s * 38, y + k + 6);
      g.stroke();
    }
  }
  // Head at the front (down the road), then the shell.
  circle(g, c, cy + 24, 11, look.dark, '#0b3a33', 2);
  for (const s of [-1, 1]) {
    g.strokeStyle = '#0b3a33';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(c + s * 5, cy + 32);
    g.quadraticCurveTo(c + s * 12, cy + 40, c + s * 6, cy + 44);
    g.stroke();
  }
  body(g, c, cy - 2, 25, 27, look);
  g.strokeStyle = look.dark;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(c, cy - 28);
  g.lineTo(c, cy + 24);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(c + s * 10, cy - 12, 5, 9, s * 0.3, 0, Math.PI * 2);
    g.fill();
  }
  for (const s of [-1, 1]) circle(g, c + s * 5, cy + 26, 2.6, '#ffef7a');
}

function ghost(g, look, frame) {
  const c = 42;
  const cy = 40;
  g.globalAlpha = 0.9;
  const glow = g.createRadialGradient(c, cy, 10, c, cy, 40);
  glow.addColorStop(0, 'rgba(160, 200, 255, 0.35)');
  glow.addColorStop(1, 'rgba(160, 200, 255, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 84, 84);
  g.fillStyle = grad(g, c, cy - 30, c, cy + 34, ['#ffffff', '#dfe9fb']);
  g.strokeStyle = look.dark;
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(c - 26, cy + 30);
  g.lineTo(c - 26, cy);
  g.arc(c, cy, 26, Math.PI, 0);
  g.lineTo(c + 26, cy + 30);
  // A wavy hem that ripples.
  for (let i = 0; i < 5; i++) {
    const x1 = c + 26 - (i + 0.5) * 10.4;
    const x2 = c + 26 - (i + 1) * 10.4;
    g.quadraticCurveTo(x1, cy + (((i + frame) % 2) ? 38 : 24), x2, cy + 30);
  }
  g.closePath();
  g.fill();
  g.stroke();
  g.globalAlpha = 1;
  for (const s of [-1, 1]) {
    g.fillStyle = '#2b3a5a';
    g.beginPath();
    g.ellipse(c + s * 10, cy - 2, 5.5, 8, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#2b3a5a';
  g.beginPath();
  g.ellipse(c, cy + 14, 5, frame ? 6 : 4, 0, 0, Math.PI * 2);
  g.fill();
}

function golem(g, look, frame) {
  const c = 42;
  const cy = 44;
  shadow(g, c, 78, 30, 7, 0.3);
  // Rock arms, swinging.
  for (const s of [-1, 1]) {
    const k = (frame ? 1 : -1) * s * 4;
    g.fillStyle = look.dark;
    g.beginPath();
    g.ellipse(c + s * 31, cy + 8 + k, 9, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = look.fill;
    g.beginPath();
    g.ellipse(c + s * 31, cy + 6 + k, 7.5, 10, 0, 0, Math.PI * 2);
    g.fill();
  }
  // A body of stacked stones.
  g.fillStyle = look.dark;
  g.beginPath();
  g.moveTo(c - 26, cy + 20);
  g.lineTo(c - 30, cy - 6);
  g.lineTo(c - 16, cy - 28);
  g.lineTo(c + 14, cy - 30);
  g.lineTo(c + 30, cy - 8);
  g.lineTo(c + 26, cy + 22);
  g.lineTo(c, cy + 30);
  g.closePath();
  g.fill();
  g.fillStyle = grad(g, c - 20, cy - 26, c + 20, cy + 24, [look.light, look.fill, look.dark]);
  g.beginPath();
  g.moveTo(c - 23, cy + 17);
  g.lineTo(c - 27, cy - 5);
  g.lineTo(c - 14, cy - 25);
  g.lineTo(c + 12, cy - 27);
  g.lineTo(c + 27, cy - 7);
  g.lineTo(c + 23, cy + 19);
  g.lineTo(c, cy + 26);
  g.closePath();
  g.fill();
  // Cracks, moss.
  g.strokeStyle = 'rgba(40, 44, 50, 0.6)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(c - 10, cy - 22);
  g.lineTo(c - 4, cy - 8);
  g.lineTo(c - 12, cy + 4);
  g.moveTo(c + 14, cy + 2);
  g.lineTo(c + 6, cy + 16);
  g.stroke();
  g.fillStyle = '#5f9e4a';
  g.beginPath();
  g.ellipse(c + 8, cy - 22, 8, 3.5, 0.2, 0, Math.PI * 2);
  g.fill();
  eyes(g, c, cy - 4, look, 0.85, true);
  g.fillStyle = '#ffaa33';
  g.fillRect(c - 8, cy + 10, 16, 3);
}

function boss(g, look, frame) {
  const c = 42;
  const sq = frame ? 1.03 : 0.98;
  const cy = 47;
  shadow(g, c, 77, 30, 7, 0.3);
  if (look.glow) {
    const a = g.createRadialGradient(c, cy, 10, c, cy, 42);
    a.addColorStop(0, 'rgba(120, 90, 255, 0.4)');
    a.addColorStop(1, 'rgba(120, 90, 255, 0)');
    g.fillStyle = a;
    g.fillRect(0, 0, 84, 84);
  }
  g.fillStyle = look.dark;
  g.beginPath();
  g.ellipse(c - 15, 73 - (frame ? 2 : 0), 9, 5.5, 0, 0, Math.PI * 2);
  g.ellipse(c + 15, 73 - (frame ? 0 : 2), 9, 5.5, 0, 0, Math.PI * 2);
  g.fill();
  // Big curved horns.
  g.fillStyle = look.horns;
  g.strokeStyle = look.dark;
  g.lineWidth = 2;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(c + s * 14, cy - 22);
    g.quadraticCurveTo(c + s * 36, cy - 28, c + s * 32, cy - 46);
    g.quadraticCurveTo(c + s * 25, cy - 31, c + s * 7, cy - 24);
    g.closePath();
    g.fill();
    g.stroke();
  }
  body(g, c, cy, 32 * sq, 29 / sq, look);
  if (look.lava) {
    g.strokeStyle = '#ffd23f';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(c - 18, cy + 4);
    g.lineTo(c - 8, cy + 10);
    g.lineTo(c - 12, cy + 20);
    g.moveTo(c + 20, cy - 2);
    g.lineTo(c + 10, cy + 8);
    g.stroke();
  }
  if (look.ice) {
    g.fillStyle = 'rgba(255,255,255,0.6)';
    for (const [x, y] of [
      [c - 18, cy + 10],
      [c + 17, cy + 13],
    ]) {
      g.beginPath();
      g.moveTo(x, y - 6);
      g.lineTo(x + 3, y);
      g.lineTo(x, y + 6);
      g.lineTo(x - 3, y);
      g.closePath();
      g.fill();
    }
  }
  eyes(g, c, cy - 6, look, 1, look.glow);
  mouth(g, c, cy + 13, 13, frame);
  // The crown.
  g.fillStyle = look.crown;
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(c - 14, cy - 24);
  g.lineTo(c - 16, cy - 38);
  g.lineTo(c - 7, cy - 30);
  g.lineTo(c, cy - 42);
  g.lineTo(c + 7, cy - 30);
  g.lineTo(c + 16, cy - 38);
  g.lineTo(c + 14, cy - 24);
  g.closePath();
  g.fill();
  g.stroke();
  circle(g, c, cy - 29, 2.6, look.ice ? '#2a6f9c' : '#e74c3c');
}

// ---- the team's old creatures, turned round (Motaz, 12 Dec: the dragon and the phoenix are on the other side now):
// the same drawings, head first (coming down the road at the team), with eyes that glow -------------------------
function turned(g, box, draw, frame, eyes, W = box.w, H = box.h) {
  const k = Math.min(W / box.w, H / box.h);
  g.save();
  g.translate((W - box.w * k) / 2, (H + box.h * k) / 2);
  g.scale(k, -k);
  draw(g, frame);
  for (const [x, y] of eyes) {
    const glow = g.createRadialGradient(x, y, 0.4, x, y, 4.2);
    glow.addColorStop(0, 'rgba(255, 252, 210, 1)');
    glow.addColorStop(0.45, 'rgba(255, 80, 30, 0.95)');
    glow.addColorStop(1, 'rgba(255, 40, 20, 0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(x, y, 4.2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}
const DRAGON_EYES = [
  [39.5, 9],
  [46.5, 9],
];
const PHOENIX_EYES = [
  [41.2, 13],
  [46.8, 13],
];
const foeDragon = (g, look, frame) => turned(g, DRAGON, dragon, frame * 2, DRAGON_EYES, MONSTER.w, MONSTER.h);
const foePhoenix = (g, look, frame) => turned(g, PHOENIX, phoenix, frame * 2, PHOENIX_EYES, MONSTER.w, MONSTER.h);
const FOE_TINT = { dragon: '#c8323a' }; // (the enemy dragon is red: not the team's green one)
const KINDS = { blob, spiky, bat, beetle, ghost, golem, dragon: foeDragon, phoenix: foePhoenix };

// ---- a barrel, seen from a little above ------------------------------------------------------
export const BARREL = { w: 46, h: 58 };
function barrel(g) {
  shadow(g, 23, 52, 19, 5, 0.28);
  g.fillStyle = grad(g, 4, 0, 42, 0, ['#7a4a22', '#c4813f', '#b06f33', '#6b3f1c']);
  g.strokeStyle = '#4e2c10';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(6, 12);
  g.quadraticCurveTo(2, 30, 6, 48);
  g.quadraticCurveTo(23, 54, 40, 48);
  g.quadraticCurveTo(44, 30, 40, 12);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(70, 38, 14, 0.5)';
  g.lineWidth = 1;
  for (const x of [14, 23, 32]) {
    g.beginPath();
    g.moveTo(x, 12);
    g.quadraticCurveTo(x + (x - 23) * 0.15, 30, x, 50);
    g.stroke();
  }
  g.strokeStyle = '#4b4f58';
  g.lineWidth = 3.4;
  for (const y of [20, 40]) {
    g.beginPath();
    g.moveTo(4.6, y);
    g.quadraticCurveTo(23, y + 4, 41.4, y);
    g.stroke();
  }
  g.fillStyle = grad(g, 0, 6, 0, 18, ['#d9a066', '#a8682e']);
  g.strokeStyle = '#4e2c10';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(23, 12, 17, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
}

// ---- the weapons on show over the barrels: big side views, turned like a model ----------------
// Each is drawn side-on (muzzle to the right) in a 72x36 box. The screen turns it round by
// squeezing it (and stacking a few darker copies behind for its thickness).
export const SHOWCASE = { w: 72, h: 36 };
function outlineFill(g, fill, stroke = '#1e2230', lw = 1.6) {
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = stroke;
  g.lineWidth = lw;
  g.stroke();
}
function shine(g, x, y, w, h) {
  g.fillStyle = 'rgba(255,255,255,0.35)';
  rounded(g, x, y, w, h, h / 2);
  g.fill();
}
function showcase(g, id) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (id >= 7) return showcaseMore(g, id);
  if (id === 0) {
    // Pistol: a steel slide, a wooden grip, a trigger guard.
    rounded(g, 16, 8, 38, 11, 3);
    outlineFill(g, grad(g, 0, 8, 0, 19, ['#9aa3ad', '#5d6670']));
    shine(g, 19, 9.5, 30, 2.4);
    rounded(g, 54, 11, 6, 5, 1.5);
    outlineFill(g, '#3a3f4b');
    g.beginPath();
    g.moveTo(20, 19);
    g.lineTo(31, 19);
    g.lineTo(27, 33);
    g.lineTo(16, 33);
    g.closePath();
    outlineFill(g, grad(g, 16, 19, 31, 33, ['#a0663a', '#6b3f1f']));
    g.beginPath();
    g.arc(35, 21, 4.5, 0, Math.PI);
    g.strokeStyle = '#1e2230';
    g.lineWidth = 2;
    g.stroke();
  } else if (id === 1) {
    // Rifle: a long barrel, a scope, a wooden stock.
    g.beginPath();
    g.moveTo(2, 14);
    g.lineTo(22, 12);
    g.lineTo(24, 24);
    g.lineTo(4, 29);
    g.closePath();
    outlineFill(g, grad(g, 2, 12, 24, 29, ['#b5773f', '#6b3f1f']));
    rounded(g, 22, 12, 30, 10, 2);
    outlineFill(g, grad(g, 0, 12, 0, 22, ['#6d7586', '#3a3f4b']));
    rounded(g, 50, 14.5, 20, 4, 1.5);
    outlineFill(g, '#3a3f4b');
    rounded(g, 28, 5, 18, 6, 3);
    outlineFill(g, '#22262f');
    g.fillStyle = '#7fe8ff';
    g.beginPath();
    g.arc(46, 8, 2, 0, Math.PI * 2);
    g.fill();
    rounded(g, 32, 21, 5, 9, 1.5);
    outlineFill(g, '#3a3f4b');
    shine(g, 24, 13.5, 24, 2);
  } else if (id === 2) {
    // Shotgun: two thick barrels, a pump grip.
    g.beginPath();
    g.moveTo(2, 15);
    g.lineTo(20, 13);
    g.lineTo(22, 25);
    g.lineTo(5, 30);
    g.closePath();
    outlineFill(g, grad(g, 2, 13, 22, 30, ['#a0663a', '#5e3517']));
    rounded(g, 20, 11, 48, 6.5, 3);
    outlineFill(g, grad(g, 0, 11, 0, 17, ['#7d8696', '#3a3f4b']));
    rounded(g, 20, 17, 48, 6.5, 3);
    outlineFill(g, grad(g, 0, 17, 0, 23, ['#6d7586', '#2b2f38']));
    rounded(g, 38, 21, 18, 7, 3);
    outlineFill(g, '#8a5a2b');
    for (const x of [42, 46, 50]) {
      g.strokeStyle = '#5e3517';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, 22);
      g.lineTo(x, 27);
      g.stroke();
    }
    shine(g, 23, 12, 40, 1.8);
  } else if (id === 3) {
    // Minigun: a bundle of barrels, a handle, a golden ammo belt.
    rounded(g, 6, 10, 22, 16, 5);
    outlineFill(g, grad(g, 0, 10, 0, 26, ['#6d7586', '#2b2f38']));
    for (let i = 0; i < 4; i++) {
      rounded(g, 26, 10 + i * 4, 42, 3.4, 1.7);
      outlineFill(g, i % 2 ? '#5d6670' : '#8a94a3', '#1e2230', 1);
    }
    rounded(g, 40, 9, 4, 18, 1.5);
    outlineFill(g, '#3a3f4b');
    rounded(g, 62, 9, 4, 18, 1.5);
    outlineFill(g, '#3a3f4b');
    rounded(g, 12, 4, 10, 6, 2);
    outlineFill(g, '#3a3f4b');
    for (let i = 0; i < 5; i++) {
      rounded(g, 8 + i * 4, 26, 3, 7, 1);
      outlineFill(g, '#f2c230', '#8a6508', 0.8);
    }
  } else if (id === 4) {
    // Rocket launcher: an olive tube, a sight, the red-nosed rocket peeking out.
    g.beginPath();
    g.moveTo(66, 12);
    g.lineTo(72, 18);
    g.lineTo(66, 24);
    g.closePath();
    outlineFill(g, '#e74c3c');
    rounded(g, 6, 9, 60, 18, 6);
    outlineFill(g, grad(g, 0, 9, 0, 27, ['#7f9a52', '#4a5f2a']));
    for (const x of [16, 52]) {
      rounded(g, x, 8, 4, 20, 1.5);
      outlineFill(g, '#2f3d1a', '#1e2230', 1);
    }
    rounded(g, 26, 2, 12, 7, 2);
    outlineFill(g, '#2b2f38');
    rounded(g, 30, 26, 5, 8, 1.5);
    outlineFill(g, '#3a3f4b');
    shine(g, 10, 11, 50, 2.6);
    g.fillStyle = '#ffd23f';
    g.font = '800 7px sans-serif';
    g.fillText('!', 44, 21);
  } else if (id === 5) {
    // Laser: sleek and white, glowing cyan strips and emitter.
    g.beginPath();
    g.moveTo(4, 14);
    g.lineTo(58, 10);
    g.lineTo(66, 15);
    g.lineTo(58, 22);
    g.lineTo(26, 22);
    g.lineTo(20, 32);
    g.lineTo(12, 32);
    g.lineTo(14, 22);
    g.lineTo(4, 22);
    g.closePath();
    outlineFill(g, grad(g, 0, 10, 0, 32, ['#ffffff', '#c9d3de']), '#6d7a88');
    g.shadowColor = '#5fe8ff';
    g.shadowBlur = 6;
    g.fillStyle = '#5fe8ff';
    rounded(g, 12, 15, 40, 2.4, 1.2);
    g.fill();
    g.beginPath();
    g.arc(66, 15.5, 3, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    shine(g, 10, 11.5, 40, 1.8);
  } else {
    // Plasma cannon: dark and heavy, a glowing purple core and coils.
    rounded(g, 6, 8, 54, 20, 8);
    outlineFill(g, grad(g, 0, 8, 0, 28, ['#4a4466', '#1e1a33']), '#0f0c1f');
    for (const x of [40, 46, 52]) {
      rounded(g, x, 6, 3.4, 24, 1.5);
      outlineFill(g, '#8a6cff', '#2a1f5e', 1);
    }
    rounded(g, 58, 12, 12, 12, 4);
    outlineFill(g, '#2e2a44', '#0f0c1f');
    g.shadowColor = '#d68cff';
    g.shadowBlur = 10;
    const core = g.createRadialGradient(24, 18, 1, 24, 18, 8);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.5, '#e8b8ff');
    core.addColorStop(1, '#a24bd6');
    g.fillStyle = core;
    g.beginPath();
    g.arc(24, 18, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d68cff';
    g.beginPath();
    g.arc(68, 18, 3, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    rounded(g, 16, 26, 6, 8, 2);
    outlineFill(g, '#2e2a44', '#0f0c1f');
  }
}
/** The same, in shadow (its far side, as it turns). */
function showcaseDark(g, id) {
  showcase(g, id);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(10, 12, 24, 0.55)';
  g.fillRect(0, 0, SHOWCASE.w, SHOWCASE.h);
  g.globalCompositeOperation = 'source-over';
}

// ---- the roadside -----------------------------------------------------------------------------
export const DECOR = { w: 64, h: 64 };
function tree(g) {
  shadow(g, 34, 40, 24, 14, 0.25);
  for (const [x, y, r, c] of [
    [32, 30, 20, '#3f9a45'],
    [22, 26, 13, '#4caf50'],
    [42, 24, 13, '#4caf50'],
    [31, 18, 14, '#5cc160'],
  ]) {
    circle(g, x, y + 2, r, '#2c6e31');
    circle(g, x, y, r, c);
  }
  circle(g, 26, 14, 7, 'rgba(255,255,255,0.18)');
}
function bush(g) {
  shadow(g, 32, 40, 16, 7, 0.2);
  for (const [x, y, r] of [
    [24, 34, 9],
    [38, 34, 9],
    [31, 28, 10],
  ]) {
    circle(g, x, y + 1.5, r, '#2f7d34');
    circle(g, x, y, r, '#58b65c');
  }
  for (const [x, y, c] of [
    [26, 30, '#ff6b81'],
    [35, 27, '#ffd93d'],
    [38, 35, '#ff6b81'],
  ])
    circle(g, x, y, 2.2, c);
}
function flowers(g) {
  for (const [x, y, c] of [
    [24, 30, '#fff'],
    [34, 26, '#ffd93d'],
    [40, 36, '#ff8fab'],
    [28, 40, '#ffd93d'],
    [20, 36, '#ff8fab'],
  ]) {
    g.fillStyle = '#3d8b3d';
    g.fillRect(x - 0.5, y, 1, 5);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      circle(g, x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 1.6, c);
    }
    circle(g, x, y, 1.2, '#f39c12');
  }
}
function rock(g) {
  shadow(g, 32, 40, 14, 5, 0.22);
  g.fillStyle = '#8d939b';
  g.strokeStyle = '#5d636b';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(20, 38);
  g.lineTo(22, 28);
  g.lineTo(30, 22);
  g.lineTo(40, 25);
  g.lineTo(45, 34);
  g.lineTo(42, 40);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.3)';
  g.beginPath();
  g.moveTo(25, 29);
  g.lineTo(30, 25);
  g.lineTo(34, 27);
  g.lineTo(28, 31);
  g.closePath();
  g.fill();
}
function grassTile(g) {
  g.fillStyle = '#74c25b';
  g.fillRect(0, 0, 64, 64);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const x = r() * 64;
    const y = r() * 64;
    g.strokeStyle = r() < 0.5 ? '#62ad4b' : '#86d06a';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, y + 3);
    g.lineTo(x + (r() - 0.5) * 2, y);
    g.stroke();
  }
}
function roadTile(g) {
  g.fillStyle = '#ecd29a';
  g.fillRect(0, 0, 64, 64);
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(160, 110, 50, 0.16)' : 'rgba(255, 255, 255, 0.22)';
    g.beginPath();
    g.arc(r() * 64, r() * 64, 0.6 + r() * 1.3, 0, Math.PI * 2);
    g.fill();
  }
}

/** Every sprite the game needs, drawn for this screen's pixel density. */
export function makeArt(scale) {
  const kind = (draw, look) => [0, 1].map((f) => sprite(MONSTER.w, MONSTER.h, scale * 1.4, (g) => draw(g, look, f)));
  const unit = (rank, box, draw) => sprite(box.w, box.h, scale * (UNIT[rank].w / box.w), draw);
  const foot = [0, 1, 2].map((rank) => [0, 1, 2, 3].map((f) => unit(rank, RUNNER, (g) => onFoot(g, rank, f))));
  const cave = [0, 1, 2, 3].map((f) => unit(10, RUNNER, (g) => onFoot(g, 3, f)));
  const more = [11, 12, 13].map((u, i) => [0, 1, 2, 3].map((f) => unit(u, RUNNER, (g) => onFoot(g, 4 + i, f))));
  return {
    // Ranks on foot, and the rest (each drawn in its own box, at its rank's size): units[rank] is
    // its frames.
    foot,
    units: [
      ...foot,
      [0, 1].map((f) => unit(3, TANK, (g) => tank(g, f))),
      [0, 1, 2, 3].map((f) => unit(4, HELI, (g) => helicopter(g, f))),
      [0, 1, 2, 3].map((f) => unit(5, DRAGON, (g) => dragon(g, f))),
      [0, 1, 2, 3].map((f) => unit(6, MECH, (g) => mech(g, f))),
      [0, 1].map((f) => unit(7, JET, (g) => jet(g, f))),
      [0, 1, 2, 3].map((f) => unit(8, PHOENIX, (g) => phoenix(g, f))),
      [0, 1].map((f) => unit(9, SHIP, (g) => ship(g, f))),
      cave, // (10)
      ...more, // (11 hunters, 12 ancient warriors, 13 musketeers)
      ...[7, 8, 9].map((foot, i) => [0, 1, 2, 3].map((f) => unit(14 + i, RUNNER, (g) => onFoot(g, foot, f)))), // (14-16)
      [0, 1].map((f) => unit(17, CANNON, (g) => cannon(g, f))),
      [0, 1, 2, 3].map((f) => unit(18, RUNNER, (g) => onFoot(g, 10, f))),
      [0, 1, 2, 3].map((f) => unit(19, BIPLANE, (g) => biplane(g, f))),
      [0, 1].map((f) => unit(20, CAR, (g) => armouredCar(g, f))),
      ...[11, 12].map((foot, i) => [0, 1, 2, 3].map((f) => unit(21 + i, RUNNER, (g) => onFoot(g, foot, f)))), // (21-22)
      [0, 1].map((f) => unit(23, HOVERT, (g) => hoverTank(g, f))),
      [0, 1, 2, 3].map((f) => unit(24, RUNNER, (g) => onFoot(g, 13, f))),
      [0, 1, 2, 3].map((f) => unit(25, SAUCER, (g) => saucer(g, f))),
    ],
    // Each era's own weapon (held until the team picks one up): by unit.
    native: Object.fromEntries(Object.keys(NATIVE).map((u) => [u, sprite(WEAPON.w, WEAPON.h, scale * 1.5, (g) => NATIVE[u](g))])),
    weapons: WEAPON_GLOW.map((_, i) => sprite(WEAPON.w, WEAPON.h, scale * 1.5, (g) => weapon(g, i))),
    // The weapons on show over barrels (crisp: they're drawn big), lit and in shadow.
    showcase: WEAPON_GLOW.map((_, i) => ({ lit: sprite(SHOWCASE.w, SHOWCASE.h, scale * 2, (g) => showcase(g, i)), dark: sprite(SHOWCASE.w, SHOWCASE.h, scale * 2, (g) => showcaseDark(g, i)) })),
    blob: MONSTER_LOOKS.map((look) => kind(blob, look)),
    kinds: Object.fromEntries(Object.entries(KIND_LOOKS).map(([id, look]) => [id, kind(KINDS[id], look).map((s) => tint(s, FOE_TINT[id]))])),
    // The dragon and the phoenix as bosses: big, turned round, four beats of the wings.
    foes: {
      dragon: [0, 1, 2, 3].map((f) => sprite(DRAGON.w, DRAGON.h, scale * 2.6, (g) => turned(g, DRAGON, dragon, f, DRAGON_EYES))),
      phoenix: [0, 1, 2, 3].map((f) => sprite(PHOENIX.w, PHOENIX.h, scale * 2.6, (g) => turned(g, PHOENIX, phoenix, f, PHOENIX_EYES))),
    },
    bosses: BOSS_LOOKS.map((look) => [0, 1].map((f) => sprite(MONSTER.w, MONSTER.h, scale * 2.4, (g) => boss(g, look, f)))),
    barrel: sprite(BARREL.w, BARREL.h, scale * 2, barrel), // (drawn at twice its size: a big, noticeable thing)
    decor: [tree, bush, flowers, rock].map((d) => sprite(DECOR.w, DECOR.h, scale, d)),
    grass: sprite(64, 64, 1, grassTile),
    road: sprite(64, 64, 1, roadTile),
  };
}
