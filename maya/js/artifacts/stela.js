// Reading a royal press release.
// A carved limestone stela built as a heightfield in code, lit per pixel by a lamp the visitor moves.
// Raking light is how epigraphers read worn carving: the lower the light, the more the relief speaks.

import { el, svg, clamp, lerp, ease, loop } from '../lib/core.js';
import { numeral } from '../lib/maya-numerals.js';

// ---------- Stone geometry (texels; every coordinate below uses these units) ----------

const W = 600, H = 1150;
const DEPTH = 34;              // relief depth: texels per unit of height
const LAMP_Z = 80;             // lamp height above the face of the stone
const LAMP_HOME = [-40, 230];  // where the lamp rests after the opening sweep
const LONG_COUNT = [9, 17, 0, 0, 0]; // an 8th-century period ending, for illustration only

const NOTES = [
  {
    n: 1, side: 'left', row: 1, at: [298, 486], lamp: [90, 300],
    title: 'The holy lord',
    body: 'Classic kings took the title k’uhul ajaw, “holy lord.” The stone shows authority as sacred, not as something granted by subjects.',
    cite: 'Houston & Inomata, p. 132',
    spin: 'Spin: power, presented as holiness.',
  },
  {
    n: 2, side: 'right', row: 1, at: [492, 150], lamp: [640, 90],
    title: 'The feathers',
    body: 'Green quetzal plumes in royal headdresses symbolized fertility, “a direct reference to the vitality of fresh corn plants.” The king wears the harvest.',
    cite: 'McAnany & Gallareta Negrón, p. 158',
    spin: 'Spin: the king takes credit for the corn.',
  },
  {
    n: 3, side: 'left', row: 3, at: [70, 1058], lamp: [-50, 930],
    title: 'The captive',
    body: 'Rulers were shown with captives or called “he of the many captives.” The authors call these images “political statements,” like the 2003 “Mission Accomplished” photo.',
    cite: 'McAnany & Gallareta Negrón, p. 149',
    spin: 'Spin: victory, staged as a photo op.',
  },
  {
    n: 4, side: 'left', row: 2, at: [34, 640], lamp: [-80, 560],
    title: 'The date',
    body: 'A Long Count date fixes the event to a day counted from creation. Stelae and Long Count dates end with Classic kingship; the last known one is AD 909.',
    cite: 'Diamond, Collapse, pp. 167–168',
    spin: 'Spin: a dateline that claims forever.',
  },
  {
    n: 5, side: 'right', row: 2, at: [566, 790], lamp: [680, 720],
    title: 'Who is missing',
    body: 'About 15,000 Maya inscriptions survive. They deal only with kings, nobles and their conquests: “not a single mention of commoners.”',
    cite: 'Diamond, Collapse, p. 167',
    spin: 'Spin: farmers grew the corn; the king got the quote.',
  },
];

const PAYOFF = {
  plain: '',
  spin: 'Read as a press release, every carved element is a claim. None of the ~15,000 inscriptions quotes a farmer.',
};

// ---------- Small math ----------

const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}
function fbm(x, y, s, oct) {
  let f = 0, amp = 0.5, norm = 0;
  for (let i = 0; i < oct; i++) { f += amp * vnoise(x, y, s + i * 17); norm += amp; x *= 2.03; y *= 2.03; amp *= 0.5; }
  return f / norm;
}

// A W×H noise field. Smooth fields are sampled on a coarse grid and upsampled, which keeps the build fast.
function field(sx, sy, seed, oct) {
  const f = Math.max(1, Math.min(6, Math.floor(Math.min(sx, sy) / 5)));
  const gw = Math.ceil(W / f) + 2, gh = Math.ceil(H / f) + 2, grid = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) grid[j * gw + i] = fbm((i * f) / sx, (j * f) / sy, seed, oct);
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const gy = y / f, j = gy | 0, v = gy - j;
    for (let x = 0; x < W; x++) {
      const gx = x / f, i = gx | 0, u = gx - i, k = j * gw + i;
      out[y * W + x] = lerp(lerp(grid[k], grid[k + 1], u), lerp(grid[k + gw], grid[k + gw + 1], u), v);
    }
  }
  return out;
}

// Separable box blur, two passes (close to a Gaussian), radius in texels.
// `box` = [x0, y0, x1, y1] limits the work to a region; outside it the result is a copy of the source.
const FULL = [0, 0, W, H];
function blur(src, r, box = FULL) {
  const R = Math.max(1, Math.round(r)), a = Float32Array.from(src), b = Float32Array.from(src), inv = 1 / (2 * R + 1);
  const [x0, y0, x1, y1] = box;
  const pass = (from, to, lo, hi, lines0, lines1, stride, step) => {
    for (let line = lines0; line < lines1; line++) {
      const o = line * stride;
      let acc = 0;
      for (let k = -R; k <= R; k++) acc += from[o + clamp(lo + k, lo, hi - 1) * step];
      for (let k = lo; k < hi; k++) {
        to[o + k * step] = acc * inv;
        acc += from[o + Math.min(k + R + 1, hi - 1) * step] - from[o + Math.max(k - R, lo) * step];
      }
    }
  };
  for (let i = 0; i < 2; i++) { pass(a, b, x0, x1, y0, y1, W, 1); pass(b, a, y0, y1, x0, x1, 1, W); }
  return a;
}

// ---------- Drawing primitives for the carving ----------

const bez = (p, t) => {
  const u = 1 - t;
  return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]);
};

// A quetzal plume: a long ribbon along a cubic curve, full near the base, tapering to a point.
function plume(p, w) {
  const left = [], right = [], ribs = [];
  for (let i = 0; i <= 56; i++) {
    const t = i / 56, c = bez(p, t), a = bez(p, Math.max(0, t - 0.01)), b = bez(p, Math.min(1, t + 0.01));
    let nx = a[1] - b[1], ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len; ny /= len;
    const hw = w * (t < 0.2 ? 0.55 + 0.45 * Math.sin((t / 0.2) * Math.PI / 2) : Math.pow(1 - (t - 0.2) / 0.8, 0.8));
    left.push([c[0] + nx * hw, c[1] + ny * hw]);
    right.push([c[0] - nx * hw, c[1] - ny * hw]);
    ribs.push({ c, n: [nx, ny], d: [(b[0] - a[0]) / len, (b[1] - a[1]) / len], hw });
  }
  const shape = new Path2D();
  [...left, ...right.reverse()].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const spine = new Path2D();
  ribs.slice(2, -4).forEach(({ c }, i) => (i ? spine.lineTo(...c) : spine.moveTo(...c)));
  const barbs = new Path2D();
  ribs.forEach(({ c, n, d, hw }, i) => {
    if (i < 5 || i > 48 || i % 3) return;
    for (const s of [1, -1]) {
      barbs.moveTo(c[0] + n[0] * hw * 0.2 * s, c[1] + n[1] * hw * 0.2 * s);
      barbs.lineTo(c[0] + n[0] * hw * 0.85 * s + d[0] * hw * 0.7, c[1] + n[1] * hw * 0.85 * s + d[1] * hw * 0.7);
    }
  });
  return { shape, spine, barbs };
}

// The Classic profile: sloping forehead running into the nose, full lips, small chin. Faces left at scale 1.
const HEAD = new Path2D(
  'M-20 -46 C-27 -34 -33 -22 -37 -12 C-41 -3 -46 4 -50 11 C-52 15 -48 18 -43 17 C-41 19 -40 21 -41 23 ' +
  'C-43 26 -42 29 -37 29 L-35 30 C-39 32 -39 35 -36 37 C-34 39 -33 42 -35 45 C-35 51 -29 56 -21 56 ' +
  'C-17 58 -14 64 -15 74 L-17 92 L32 92 C29 72 27 52 26 34 C33 18 37 0 34 -18 C32 -32 26 -42 20 -46 Z',
);
const FACE_LINES = new Path2D(
  'M-37 -7 Q-29 -15 -15 -10 Q-27 -2 -37 -7 Z M-31 -8 Q-28 -5 -25 -8 ' + // almond eye, pupil
  'M-39 -17 Q-28 -22 -14 -17 ' + // brow
  'M-45 12 Q-41 16 -36 13 M-39 30 Q-34 32 -28 30 M-24 55 Q-6 52 8 40', // nostril, parted lips, jaw
);
const HAIR_LINES = new Path2D('M6 -40 C14 -20 16 0 14 18 M14 -40 C22 -20 24 0 22 22 M22 -38 C29 -20 31 2 28 26');

function atHead(g, ox, oy, s, flip, rot, draw) {
  g.save();
  g.translate(ox, oy);
  g.rotate(rot);
  g.scale(flip ? -s : s, s);
  draw(g);
  g.restore();
}

function poly(g, pts) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}
const limb = (g, pts, w) => {
  g.lineWidth = w;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const ring = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

// Plumes: [cubic spine, half-width]. Back sweep, upright crest, front sweep, a fan behind the mask, and the backrack.
const PLUMES = {
  back: [
    [[[318, 120], [380, 30], [500, 36], [540, 150]], 15],
    [[[322, 132], [420, 60], [540, 100], [548, 326]], 17],
    [[[326, 146], [430, 110], [512, 170], [514, 340]], 16],
    [[[328, 160], [410, 150], [462, 214], [470, 338]], 14],
    [[[336, 176], [396, 186], [430, 250], [424, 330]], 12],
  ],
  fan: [
    [[[350, 196], [384, 178], [412, 168], [440, 172]], 13],
    [[[352, 212], [388, 206], [416, 208], [442, 222]], 13],
    [[[350, 228], [382, 236], [404, 250], [418, 272]], 12],
  ],
  rack: [
    [[[376, 470], [452, 520], [448, 700], [440, 860]], 13],
    [[[372, 486], [430, 580], [434, 800], [426, 970]], 14],
    [[[366, 500], [404, 640], [410, 860], [398, 1020]], 12],
  ],
  upright: [
    [[[300, 118], [296, 80], [306, 52], [334, 40]], 12],
    [[[294, 120], [284, 84], [266, 56], [240, 46]], 11],
    [[[306, 120], [316, 82], [352, 62], [380, 62]], 10],
  ],
  front: [
    [[[284, 118], [230, 34], [120, 30], [72, 130]], 14],
    [[[280, 130], [196, 58], [86, 90], [58, 300]], 17],
    [[[278, 146], [186, 112], [98, 166], [94, 336]], 16],
    [[[278, 160], [214, 150], [150, 210], [148, 330]], 13],
  ],
};

// ---------- The carving ----------

function makeCarver() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const h = new Float32Array(W * H);
  // Rasterize a drawing to an alpha mask, and find the box it occupies.
  const mask = (draw, pad = 0) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = g.strokeStyle = '#fff';
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 2;
    draw(g);
    const d = g.getImageData(0, 0, W, H).data, m = new Float32Array(W * H);
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let i = 0; i < m.length; i++) {
      const a = d[i * 4 + 3];
      if (!a) continue;
      m[i] = a / 255;
      const x = i % W, y = (i / W) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    pad = Math.ceil(pad);
    m.box = [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(W, x1 + 1 + pad), Math.min(H, y1 + 1 + pad)];
    return m;
  };
  const each = ([x0, y0, x1, y1], fn) => { for (let y = y0; y < y1; y++) for (let i = y * W + x0, e = y * W + x1; i < e; i++) fn(i); };
  // Yield to the page between steps so building the stone never blocks scrolling for long.
  let last = performance.now();
  const breathe = async () => {
    if (performance.now() - last < 24) return;
    await new Promise((r) => setTimeout(r));
    last = performance.now();
  };
  return {
    h, mask, breathe,
    // Bring a shape to height `to`: a cut wall (`wall` of the step is sharp), then a rounded top (`dome`).
    async level(draw, { to, soft = 1.6, wall = 0.5, dome = 0, domeR = 8 }) {
      await breathe();
      const m = mask(draw, 3 * Math.max(soft, dome ? domeR : 0) + 2), s = blur(m, soft, m.box), d = dome ? blur(m, domeR, m.box) : null;
      each(m.box, (i) => {
        if (!m[i]) return;
        const t = m[i] * (wall + (1 - wall) * clamp((s[i] - 0.5) * 2));
        const top = to + (d ? dome * clamp((d[i] - 0.5) * 2) : 0);
        h[i] += (top - h[i]) * t;
      });
    },
    // Cut a V-groove along strokes.
    async incise(draw, { depth = 0.06, soft = 1 } = {}) {
      await breathe();
      const m = mask(draw, 3 * soft + 2), s = blur(m, soft, m.box);
      each(m.box, (i) => { h[i] -= depth * s[i]; });
    },
  };
}

function slabOutline(g) {
  const pts = [];
  const edge = (x, y, nx, ny, seed) => {
    const n = (fbm(x / 30, y / 30, seed, 3) - 0.5) * 7;
    pts.push([x - nx * n, y - ny * n]);
  };
  for (let y = H; y >= 96; y -= 6) edge(20 + (H - y) * 0.004, y, 1, 0, 3);
  for (let a = 0; a <= 1.0001; a += 0.02) {
    const x = lerp(24, 576, a), y = 96 - Math.sin(a * Math.PI) * 82, len = Math.hypot((x - 300) / 300, 1);
    edge(x, y, -(x - 300) / 300 / len, 1 / len, 5);
  }
  for (let y = 96; y <= H; y += 6) edge(580 - (H - y) * 0.004, y, -1, 0, 7);
  poly(g, pts);
  g.fill();
}

const COLUMNS = { left: [56, 148], right: [454, 546], top: 352 };

// One schematic glyph block: a main sign with a prefix and superfix. Deliberately unreadable.
function glyphBlock(x, y, w, hgt, seed) {
  return {
    main: [x + w * 0.26, y + hgt * 0.24, w * 0.7, hgt * 0.72],
    prefix: [x + 2, y + hgt * 0.26, w * 0.2, hgt * 0.68],
    superfix: [x + w * 0.28, y + 2, w * 0.66, hgt * 0.18],
    seed,
  };
}
function blockMotif(g, [x, y, w, h], seed) {
  const cx = x + w / 2, cy = y + h / 2, k = seed % 6;
  const line = (pts) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
  if (k === 0) for (let i = 1; i < 4; i++) { line([[x + (w * i) / 4, y + 6], [x + (w * i) / 4, y + h - 6]]); line([[x + 6, y + (h * i) / 4], [x + w - 6, y + (h * i) / 4]]); }
  if (k === 1) for (const dx of [-0.22, 0.22]) { g.beginPath(); g.arc(cx + dx * w, cy, h * 0.2, 0.2, 5.4); g.stroke(); }
  if (k === 2) { g.beginPath(); g.arc(cx, cy, Math.min(w, h) * 0.3, 0.4, 5.6); g.arc(cx + 3, cy, Math.min(w, h) * 0.12, 5.6, 0.6, true); g.stroke(); }
  if (k === 3) for (let i = 0; i < 3; i++) disc(g, x + w * (0.28 + i * 0.22), cy + (i % 2 ? 5 : -5), 3);
  if (k === 4) for (let i = 1; i < 4; i++) line([[x + (w * i) / 4, y + 7], [x + (w * i) / 4, y + h - 7]]);
  if (k === 5) { line([[x + 6, y + h - 8], [x + w - 6, y + 8]]); disc(g, x + w * 0.3, y + h * 0.3, 2.6); disc(g, x + w * 0.7, y + h * 0.7, 2.6); }
}

async function numeralImages() {
  const load = async (n) => {
    const s = numeral(n);
    s.setAttribute('width', 40); s.setAttribute('height', 38);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s));
    await img.decode();
    return img;
  };
  return Promise.all(LONG_COUNT.map(load));
}

// Where the ruler's head sits (origin, scale) and the captive's (origin, scale, tilt).
const RULER = [298, 318, 1.25];
const CAPTIVE = [148, 896, 0.92, -0.2];

async function carve() {
  const c = makeCarver();
  const numerals = await numeralImages();
  const plumes = Object.fromEntries(Object.entries(PLUMES).map(([k, list]) => [k, list.map(([p, w]) => plume(p, w))]));
  const feathers = (list, to) => c.level((g) => list.forEach((p) => g.fill(p.shape)), { to, soft: 1.4, wall: 0.55, dome: 0.06, domeR: 6 });
  const ruler = (q) => atHead(q, RULER[0], RULER[1], RULER[2], false, 0, (k) => k.fill(HEAD));
  const captive = (q) => atHead(q, CAPTIVE[0], CAPTIVE[1], CAPTIVE[2], true, CAPTIVE[3], (k) => k.fill(HEAD));

  // The slab, then the sunken field that carries the image.
  await c.level((g) => slabOutline(g), { to: 1, soft: 3, wall: 0.7 });
  await c.level((g) => {
    g.beginPath(); g.moveTo(48, 1086); g.lineTo(48, 118); g.quadraticCurveTo(300, -30, 552, 118); g.lineTo(552, 1086); g.closePath(); g.fill();
  }, { to: 0.66, soft: 1.4, wall: 0.8 });

  // Behind the figure: plumes of the back sweep, the backrack, the upright crest, the fan behind the mask.
  await feathers(plumes.back, 0.8);
  await feathers(plumes.rack, 0.8);
  await feathers(plumes.upright, 0.83);
  await feathers(plumes.fan, 0.86);

  // Headdress: a tiered frame, then a zoomorphic mask with an upturned snout.
  await c.level((g) => { rr(g, 258, 122, 84, 46, 12); rr(g, 268, 100, 64, 28, 10); }, { to: 0.9, dome: 0.06, domeR: 10 });
  await c.level((g) => {
    g.beginPath();
    g.moveTo(246, 262); g.bezierCurveTo(226, 254, 214, 232, 218, 208); g.bezierCurveTo(206, 202, 200, 188, 210, 178);
    g.bezierCurveTo(222, 170, 236, 178, 240, 188); g.bezierCurveTo(256, 166, 300, 154, 340, 162);
    g.bezierCurveTo(362, 172, 368, 222, 352, 262); g.closePath(); g.fill();
  }, { to: 0.92, dome: 0.08, domeR: 16 });
  await c.level((g) => {
    for (let x = 252; x <= 344; x += 13) disc(g, x, 240, 5.5);
    for (const x of [276, 300, 324]) disc(g, x, 146, 7);
  }, { to: 0.99, soft: 1.1, dome: 0.05, domeR: 3 });

  // The captive kneels in front, lower in relief: torso turned to us, arms bound behind at the elbows,
  // legs in profile, head lifted toward the king. Loose hair; cloth strips in the ears instead of jade.
  await c.level((g) => limb(g, [[124, 862], [102, 912], [94, 962]], 26), { to: 0.76, dome: 0.05, domeR: 7 });
  await c.level((g) => {
    limb(g, [[98, 984], [84, 1028]], 20);
    limb(g, [[184, 988], [186, 1030]], 20);
  }, { to: 0.79, dome: 0.07, domeR: 7 });
  await c.level((g) => {
    g.beginPath();
    g.moveTo(96, 978); g.bezierCurveTo(124, 966, 164, 968, 188, 984); g.bezierCurveTo(182, 1004, 172, 1022, 166, 1036);
    g.lineTo(108, 1038); g.bezierCurveTo(102, 1020, 96, 1000, 96, 978); g.closePath(); g.fill();
    limb(g, [[118, 1040], [204, 1048]], 30);
    limb(g, [[204, 1048], [104, 1058]], 22);
    captive(g);
  }, { to: 0.81, dome: 0.11, domeR: 14 });
  await c.level((g) => {
    rr(g, 130, 902, 7, 34, 3.5); rr(g, 139, 904, 7, 28, 3.5); // cloth strips
    rr(g, 104, 1030, 66, 14, 5); // hip cloth
    rr(g, 76, 1010, 26, 9, 4); rr(g, 176, 1012, 24, 9, 4); // rope at the elbows
  }, { to: 0.86, dome: 0.02, domeR: 3 });

  // The body: torso, legs, skirt, belt, apron, ornaments.
  await c.level((g) => {
    g.beginPath();
    g.moveTo(214, 440); g.bezierCurveTo(252, 424, 344, 424, 382, 440); g.lineTo(394, 464);
    g.bezierCurveTo(384, 530, 366, 590, 354, 636); g.lineTo(242, 636); g.bezierCurveTo(230, 590, 212, 530, 202, 464);
    g.closePath(); g.fill();
  }, { to: 0.84, dome: 0.14, domeR: 28 });
  await c.level((g) => {
    limb(g, [[262, 780], [256, 880], [252, 998]], 38);
    limb(g, [[334, 780], [340, 880], [344, 998]], 38);
    g.beginPath(); g.ellipse(256, 862, 23, 52, 0.04, 0, 7); g.ellipse(340, 862, 23, 52, -0.04, 0, 7); g.fill();
  }, { to: 0.84, dome: 0.12, domeR: 14 });
  await c.level((g) => {
    g.beginPath();
    g.moveTo(236, 640); g.lineTo(360, 640); g.bezierCurveTo(372, 690, 382, 740, 390, 786);
    g.bezierCurveTo(350, 800, 246, 800, 206, 786); g.bezierCurveTo(214, 740, 224, 690, 236, 640); g.closePath(); g.fill();
    for (let x = 212; x <= 386; x += 14) disc(g, x, 791 + Math.sin(((x - 212) / 174) * Math.PI) * 5, 7);
  }, { to: 0.88, dome: 0.06, domeR: 14 });
  await c.level((g) => {
    rr(g, 236, 626, 124, 30, 9);
    poly(g, [[282, 656], [314, 656], [322, 958], [298, 970], [274, 958]]); g.fill();
    for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) rr(g, 242 + i * 15, 656, 11, 34, 4);
  }, { to: 0.93, dome: 0.03, domeR: 5 });
  await c.level((g) => {
    for (const x of [248, 284, 320]) rr(g, x, 622, 28, 36, 10);
    disc(g, 298, 692, 15);
    for (const [x, y] of [[232, 792], [312, 792]]) rr(g, x, y, 52, 16, 6);
    for (const [x, y] of [[228, 984], [320, 984]]) rr(g, x, y, 48, 14, 6);
    for (const x of [240, 258, 276, 320, 338, 356]) disc(g, x, 818, 4.5);
  }, { to: 0.98, dome: 0.05, domeR: 5 });

  // Arms, the ceremonial bar held across the body, then the hands that grip it.
  await c.level((g) => {
    limb(g, [[222, 460], [192, 552], [246, 556]], 34);
    limb(g, [[374, 460], [404, 552], [350, 556]], 34);
  }, { to: 0.9, dome: 0.1, domeR: 11 });
  await c.level((g) => {
    rr(g, 170, 546, 256, 22, 10);
    for (const s of [-1, 1]) {
      const x = 298 + s * 140;
      g.beginPath(); g.ellipse(x, 557, 20, 28, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x + s * 18, 534, 12, 10, s * 0.6, 0, 7); g.fill();
    }
  }, { to: 0.96, dome: 0.05, domeR: 6 });
  await c.level((g) => { rr(g, 232, 538, 32, 38, 12); rr(g, 332, 538, 32, 38, 12); }, { to: 1.01, dome: 0.05, domeR: 7 });

  // The head in profile, the earflare, the jade headband, then the front plumes over the brow.
  await c.level((g) => { g.beginPath(); g.ellipse(342, 332, 16, 52, 0.12, 0, 7); g.fill(); }, { to: 0.86, dome: 0.04, domeR: 6 });
  await c.level(ruler, { to: 0.92, soft: 1.3, wall: 0.6, dome: 0.1, domeR: 18 });
  await c.level((g) => { disc(g, 318, 322, 20); for (const y of [350, 366]) disc(g, 318, y, 6); }, { to: 1.0, dome: 0.05, domeR: 8 });
  await c.level((g) => rr(g, 242, 250, 106, 24, 9), { to: 0.97, dome: 0.03, domeR: 6 });
  // Collar of jade beads and a pectoral.
  await c.level((g) => {
    for (const [r, n] of [[56, 15], [71, 18], [86, 21]]) {
      for (let i = 0; i <= n; i++) {
        const a = lerp(0.38, Math.PI - 0.38, i / n);
        disc(g, 298 + Math.cos(a) * r, 404 + Math.sin(a) * r * 0.62, 7);
      }
    }
    disc(g, 298, 486, 21);
    for (const x of [287, 298, 309]) rr(g, x - 4, 508, 8, 26, 4);
  }, { to: 0.97, soft: 1.2, dome: 0.06, domeR: 4 });

  await feathers(plumes.front, 0.88);

  // Feet in high-backed sandals, turned out, over the ground line.
  await c.level((g) => rr(g, 48, 1060, 504, 24, 4), { to: 0.78, soft: 1.2 });
  await c.level((g) => {
    g.beginPath();
    g.moveTo(274, 996); g.lineTo(276, 1054); g.lineTo(200, 1058); g.bezierCurveTo(186, 1058, 182, 1046, 194, 1040);
    g.bezierCurveTo(214, 1030, 236, 1020, 250, 1002); g.closePath();
    g.moveTo(322, 996); g.lineTo(320, 1054); g.lineTo(396, 1058); g.bezierCurveTo(410, 1058, 414, 1046, 402, 1040);
    g.bezierCurveTo(382, 1030, 360, 1020, 346, 1002); g.closePath(); g.fill();
  }, { to: 0.88, dome: 0.06, domeR: 7 });
  await c.level((g) => { rr(g, 260, 992, 18, 64, 5); rr(g, 318, 992, 18, 64, 5); }, { to: 0.93, dome: 0.02, domeR: 4 });

  // Glyph columns: the Long Count on the left, schematic text on the right, a caption by the captive.
  const left = [], right = [];
  const [lx0, lx1] = COLUMNS.left, [rx0, rx1] = COLUMNS.right;
  const isig = [lx0 + 2, COLUMNS.top, lx1 - lx0 - 4, 104];
  for (let i = 0; i < 5; i++) left.push(glyphBlock(lx0 + 40, 464 + i * 72, lx1 - lx0 - 40, 64, 11 + i));
  for (let i = 0; i < 8; i++) right.push(glyphBlock(rx0, COLUMNS.top + i * 88, rx1 - rx0, 80, 31 + i * 7));
  const caption = [glyphBlock(60, 828, 40, 34, 3), glyphBlock(104, 828, 40, 34, 8)];
  const blocks = [...left, ...right, ...caption];
  await c.level((g) => { rr(g, ...isig, 16); blocks.forEach((b) => rr(g, ...b.main, 10)); }, { to: 0.86, soft: 1.3, wall: 0.6, dome: 0.05, domeR: 8 });
  await c.level((g) => {
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(isig[0] + 22 + i * 23, isig[1] + 14, 10, 8, 0, 0, 7); g.fill(); }
    blocks.forEach((b) => { if (b.main[2] > 50) rr(g, ...b.prefix, 6); rr(g, ...b.superfix, 5); });
    numerals.forEach((img, i) => {
      g.save(); g.translate(lx0 + 20, 496 + i * 72); g.rotate(-Math.PI / 2); g.drawImage(img, -27, -26, 54, 51); g.restore();
    });
  }, { to: 0.9, soft: 1.1, wall: 0.6, dome: 0.04, domeR: 4 });

  // Incised detail: plume ribs and barbs, costume lines, faces, rope, glyph interiors.
  const all = Object.values(plumes).flat();
  await c.incise((g) => { g.lineWidth = 1.8; all.forEach((p) => g.stroke(p.spine)); }, { depth: 0.08 });
  await c.incise((g) => { g.lineWidth = 1.1; all.forEach((p) => g.stroke(p.barbs)); }, { depth: 0.035 });
  await c.incise((g) => {
    g.lineWidth = 2;
    atHead(g, RULER[0], RULER[1], RULER[2], false, 0, (q) => { q.lineWidth = 1.7; q.stroke(FACE_LINES); });
    atHead(g, CAPTIVE[0], CAPTIVE[1], CAPTIVE[2], true, CAPTIVE[3], (q) => { q.lineWidth = 2.5; q.stroke(FACE_LINES); });
    atHead(g, RULER[0], RULER[1], RULER[2], false, 0, (q) => { q.lineWidth = 1.5; q.stroke(HAIR_LINES); });
    // earflare: a four-lobed rim, not a ring with a dot
    g.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) { const r = 11 + 2.6 * Math.cos(4 * a); g.lineTo(318 + Math.cos(a) * r, 322 + Math.sin(a) * r); }
    g.stroke();
    ring(g, 298, 486, 12); disc(g, 298, 692, 5);
    // the mask: a large volute, a snout curl, a jaw line; tier bands on the frame
    g.beginPath(); g.moveTo(236, 224); g.bezierCurveTo(240, 192, 292, 184, 300, 206); g.bezierCurveTo(306, 224, 280, 232, 274, 218); g.stroke();
    g.beginPath(); g.moveTo(312, 176); g.bezierCurveTo(332, 180, 346, 200, 340, 226); g.stroke();
    g.beginPath(); g.arc(214, 188, 8, -0.5, 3.8); g.stroke();
    for (const y of [128, 160]) { g.beginPath(); g.moveTo(262, y); g.lineTo(338, y); g.stroke(); }
    for (const x of [266, 292, 318]) { g.beginPath(); g.roundRect(x - 8, 256, 16, 12, 4); g.stroke(); }
    // belt plaques, skirt bands and spots, apron bands and fringe
    for (const x of [262, 298, 334]) { g.beginPath(); g.roundRect(x - 7, 632, 14, 18, 4); g.stroke(); g.beginPath(); g.moveTo(x, 636); g.lineTo(x, 646); g.stroke(); }
    g.beginPath(); g.moveTo(214, 776); g.quadraticCurveTo(298, 790, 382, 776); g.stroke();
    for (const y of [760, 830, 900]) { g.beginPath(); g.moveTo(280, y); g.lineTo(316, y); g.stroke(); }
    for (let x = 280; x <= 316; x += 5) { g.beginPath(); g.moveTo(x, 930); g.lineTo(x, 958); g.stroke(); }
    for (const [x, y] of [[244, 700], [262, 722], [246, 748], [332, 700], [350, 724], [334, 750], [258, 768], [340, 768], [228, 726], [364, 728]]) ring(g, x, y, 4);
    // fingers over the bar, bar wrapping, cap curls
    for (const x0 of [232, 332]) for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x0 + k * 8, 544); g.lineTo(x0 + k * 8, 570); g.stroke(); }
    for (let x = 182; x <= 414; x += 14) { if (Math.abs(x - 248) < 22 || Math.abs(x - 348) < 22) continue; g.beginPath(); g.moveTo(x, 548); g.lineTo(x + 7, 566); g.stroke(); }
    for (const s of [-1, 1]) { g.beginPath(); g.arc(298 + s * 140, 560, 12, 0, 5.2); g.stroke(); }
    // sandal straps, the captive's rope, the ground line
    g.beginPath(); g.moveTo(272, 1028); g.lineTo(222, 1040); g.moveTo(324, 1028); g.lineTo(374, 1040); g.stroke();
    for (const x0 of [78, 178]) for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + k * 6, 1009); g.lineTo(x0 + 3 + k * 6, 1020); g.stroke(); }
    g.beginPath(); g.moveTo(52, 1068); g.lineTo(548, 1068); g.stroke();
    // glyph interiors
    blocks.forEach((b) => blockMotif(g, b.main, b.seed));
    blocks.forEach((b) => { if (b.main[2] > 50) for (let i = 0; i < 3; i++) disc(g, b.prefix[0] + b.prefix[2] / 2, b.prefix[1] + 10 + i * 16, 2); });
    g.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) { const r = 20 + 6 * Math.cos(4 * a); g.lineTo(isig[0] + isig[2] / 2 + Math.cos(a) * r, isig[1] + 66 + Math.sin(a) * r); }
    g.stroke();
    for (const dx of [-30, 30]) { g.beginPath(); g.moveTo(isig[0] + isig[2] / 2 + dx, isig[1] + 40); g.lineTo(isig[0] + isig[2] / 2 + dx, isig[1] + 92); g.stroke(); }
  }, { depth: 0.08 });

  return weather(c);
}

// ---------- Weathering: grain, erosion, pitting, spalls, chips, cracks ----------

async function weather(c) {
  const { h } = c;
  const cover = c.mask((g) => slabOutline(g));
  const worn = blur(h, 2);
  await c.breathe();
  const erosion = field(170, 170, 41, 3), grain = field(2.5, 2.5, 43, 2), grit = field(9, 9, 47, 3), spall = field(46, 46, 53, 4);
  await c.breathe();
  for (let i = 0; i < h.length; i++) {
    const y = (i / W) | 0;
    const wear = clamp(smooth(0.48, 0.75, erosion[i]) * 0.7 + smooth(900, 1150, y) * 0.3);
    h[i] = lerp(h[i], worn[i], wear * 0.6);
    h[i] += (grain[i] - 0.5) * 0.018 + (grit[i] - 0.5) * 0.026 * (0.6 + wear);
    h[i] -= 0.04 * smooth(0.74, 0.77, spall[i]);
    if (y > 1094) h[i] += (grit[i] - 0.5) * 0.1; // the rough, undressed butt that stood in the ground
  }
  // Chips knocked out of the edges: irregular bites with a sharp break and a shallow scar.
  await c.level((g) => {
    const chips = [[22, 300, 12], [578, 520, 15], [576, 812, 10], [26, 760, 9], [150, 30, 11], [452, 28, 13], [24, 1010, 14], [578, 1080, 11], [300, 14, 8]];
    chips.forEach(([x, y, r], k) => {
      g.beginPath();
      for (let a = 0; a < 6.28; a += 0.3) { const q = r * (0.55 + fbm(k * 3 + Math.cos(a), Math.sin(a), 90, 2) * 0.9); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8); }
      g.fill();
    });
  }, { to: 0.8, soft: 1, wall: 0.85 });
  // Pits from rain and time, denser where the stone is most worn.
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < 2400; k++) {
    const x = rnd() * W, y = rnd() * H;
    if (rnd() > 0.25 + erosion[(y | 0) * W + (x | 0)]) continue;
    const r = 0.7 + Math.pow(rnd(), 3) * 3, d = 0.02 + rnd() * 0.05;
    for (let j = Math.floor(y - 2 * r); j <= y + 2 * r; j++) for (let i = Math.floor(x - 2 * r); i <= x + 2 * r; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      h[j * W + i] -= d * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (r * r));
    }
  }
  // Two fine cracks.
  await c.incise((g) => {
    g.lineWidth = 1.3;
    for (const [x0, y0, dx] of [[560, 620, -1], [40, 1040, 1]]) {
      let x = x0, y = y0;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 26; k++) { x += dx * (3 + hash(k, x0, 3) * 5); y += (hash(k, y0, 4) - 0.35) * 9; g.lineTo(x, y); }
      g.stroke();
    }
  }, { depth: 0.12 });
  return { h, cover, breathe: c.breathe };
}

// ---------- Maps for the GPU: normals + height (RGBA), color + coverage (RGBA) ----------

async function bake({ h, cover, breathe }, pal) {
  const normal = new Uint8Array(W * H * 4), color = new Uint8Array(W * H * 4);
  const wide = blur(h, 7);
  const tone = field(90, 90, 61, 4), fleck = field(12, 12, 63, 3), streak = field(14, 170, 67, 3);
  const lichen = field(18, 18, 71, 4), crust = field(30, 30, 73, 4), region = field(200, 200, 79, 2);
  const C = {
    base: mix(rgb(pal.limestone), rgb(pal.husk), 0.28), warm: rgb(pal['soil-2']), grey: rgb(pal['ink-3']), grime: rgb(pal['ink-2']),
    soil: rgb(pal.soil), moss: mix(rgb(pal['jade-2']), rgb(pal['ink-3']), 0.55), pale: rgb(pal.paper), rust: mix(rgb(pal['maize-deep']), rgb(pal.husk), 0.45),
  };
  for (let y = 0; y < H; y++) {
    if (y % 96 === 0) await breathe();
    for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4;
      const l = h[y * W + Math.max(x - 1, 0)], r = h[y * W + Math.min(x + 1, W - 1)];
      const u = h[Math.max(y - 1, 0) * W + x], d = h[Math.min(y + 1, H - 1) * W + x];
      const nx = -(r - l) * 0.5 * DEPTH, ny = -(d - u) * 0.5 * DEPTH, n = Math.hypot(nx, ny, 1);
      normal[o] = (nx / n * 0.5 + 0.5) * 255; normal[o + 1] = (ny / n * 0.5 + 0.5) * 255; normal[o + 2] = (1 / n * 0.5 + 0.5) * 255;
      normal[o + 3] = clamp(h[i] / 1.1) * 255;

      // Weights for each stain, then one mix per channel.
      const cavity = clamp((wide[i] - h[i]) * 7), patchy = smooth(0.5, 0.72, region[i]);
      const wWarm = smooth(0.45, 0.8, tone[i]) * 0.4, wGrey = smooth(0.5, 0.2, tone[i]) * 0.35, grain = 0.9 + fleck[i] * 0.2;
      const wStreak = smooth(0.58, 0.8, streak[i]) * (0.2 - (y / H) * 0.12), wSoil = smooth(900, 1150, y) * 0.45 * tone[i];
      const wMoss = smooth(0.68, 0.74, lichen[i]) * patchy * 0.45, wPale = smooth(0.72, 0.76, crust[i]) * (1 - patchy) * 0.4;
      const wRust = smooth(0.8, 0.82, lichen[i]) * (1 - patchy) * 0.45;
      for (let k = 0; k < 3; k++) {
        let v = C.base[k];
        v += (C.warm[k] - v) * wWarm; v += (C.grey[k] - v) * wGrey; v *= grain;
        v += (C.grime[k] - v) * wStreak; v += (C.soil[k] - v) * wSoil; v += (C.grime[k] - v) * cavity * 0.5;
        v += (C.moss[k] - v) * wMoss; v += (C.pale[k] - v) * wPale; v += (C.rust[k] - v) * wRust;
        color[o + k] = v * 255;
      }
      color[o + 3] = cover[i] * 255;
    }
  }
  return { normal, color };
}

// ---------- Rendering ----------

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `precision highp float;
varying vec2 uv;
uniform sampler2D tN, tC;
uniform vec2 size;
uniform vec3 lamp, lampCol, ambCol;
uniform float amb, depth;
void main() {
  vec4 c = texture2D(tC, uv);
  if (c.a < .004) discard;
  vec4 n4 = texture2D(tN, uv);
  vec3 N = normalize(n4.xyz * 2. - 1.);
  vec3 P = vec3(uv * size, n4.a * 1.1 * depth);
  vec3 D = lamp - P;
  float dist = length(D);
  vec3 L = D / dist;
  // Soft shadow: march toward the lamp over the height field.
  float lit = 1.;
  vec2 dir = normalize(D.xy + 1e-4);
  float run = length(D.xy);
  for (int i = 1; i <= 28; i++) {
    float t = float(i) * float(i) * .22;
    if (t > run) break;
    float rayZ = P.z + D.z * t / run;
    float ground = texture2D(tN, (P.xy + dir * t) / size).a * 1.1 * depth;
    lit = min(lit, clamp(1. - (ground - rayZ) / (.6 + t * .06), 0., 1.));
  }
  float fall = 1. / (1. + pow(dist / 320., 2.));
  float diffuse = max(dot(N, L), 0.) * lit * fall;
  float sky = amb * (.55 + .45 * N.z) * (.7 + .3 * N.y * -1.);
  vec3 H = normalize(L + vec3(0., 0., 1.));
  float sheen = pow(max(dot(N, H), 0.), 18.) * .05 * lit * fall;
  vec3 albedo = pow(c.rgb, vec3(2.2));
  vec3 col = albedo * (ambCol * sky + lampCol * diffuse * 2.6) + lampCol * sheen;
  col = 1. - exp(-col * 1.35);
  gl_FragColor = vec4(pow(col, vec3(1. / 2.2)), c.a);
}`;

function webgl(canvas, maps) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false });
  if (!gl) return null;
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  [maps.normal, maps.color].forEach((data, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  });
  const u = (name) => gl.getUniformLocation(prog, name);
  gl.uniform1i(u('tN'), 0); gl.uniform1i(u('tC'), 1);
  gl.uniform2f(u('size'), W, H);
  gl.uniform1f(u('depth'), DEPTH);
  return {
    draw({ lamp, amb, lampCol, ambCol }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(u('lamp'), lamp[0], lamp[1], LAMP_Z + DEPTH);
      gl.uniform3fv(u('lampCol'), lampCol); gl.uniform3fv(u('ambCol'), ambCol);
      gl.uniform1f(u('amb'), amb);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

// A canvas that has held a WebGL context can never give a 2D one, so test WebGL on a throwaway canvas first.
function makeRenderer(canvas, maps) {
  try {
    const probe = webgl(document.createElement('canvas'), maps);
    if (probe) { probe.destroy(); return webgl(canvas, maps); }
  } catch (err) { console.warn('[maya] stela: WebGL failed, drawing in software', err); }
  return software(canvas, maps);
}

// Without WebGL: the same lighting on the CPU, without cast shadows.
function software(canvas, maps) {
  const g = canvas.getContext('2d');
  const img = new ImageData(W, H), out = img.data, { normal: nm, color: cm } = maps;
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  return {
    draw({ lamp, amb, lampCol, ambCol }) {
      for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
        const nx = nm[i] / 127.5 - 1, ny = nm[i + 1] / 127.5 - 1, nz = nm[i + 2] / 127.5 - 1;
        const dx = lamp[0] - x, dy = lamp[1] - y, dz = LAMP_Z + DEPTH - (nm[i + 3] / 255) * 1.1 * DEPTH, dist = Math.hypot(dx, dy, dz);
        const diffuse = Math.max(0, (nx * dx + ny * dy + nz * dz) / dist) / (1 + (dist / 320) ** 2);
        const sky = amb * (0.55 + 0.45 * nz);
        for (let k = 0; k < 3; k++) {
          const a = (cm[i + k] / 255) ** 2.2, v = 1 - Math.exp(-a * (ambCol[k] * sky + lampCol[k] * diffuse * 2.6) * 1.35);
          out[i + k] = v ** (1 / 2.2) * 255;
        }
        out[i + 3] = cm[i + 3];
      }
      off.getContext('2d').putImageData(img, 0, 0);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(off, 0, 0, canvas.width, canvas.height);
    },
    destroy() {},
  };
}

// ---------- The editor's red pencil, written on the stone in stone coordinates ----------

// A hand-drawn loop: a slightly irregular ellipse that overshoots where it closes.
function loopPath(cx, cy, rx, ry, rot, seed) {
  let d = '';
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2 * 1.12 - 0.5, k = 1 + (hash(i, seed, 2) - 0.5) * 0.04 + (i / 64) * 0.07;
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    d += `${i ? 'L' : 'M'}${(cx + x * Math.cos(rot) - y * Math.sin(rot)).toFixed(1)} ${(cy + x * Math.sin(rot) + y * Math.cos(rot)).toFixed(1)}`;
  }
  return d;
}

// Writes the markup into `layer`. Needs the layer in the DOM (it measures text to place strike-throughs).
function writePencil(layer) {
  layer.replaceChildren();
  let delay = 0.1;
  const group = (rot = 0, cx = 0, cy = 0) => layer.appendChild(svg('g', { transform: `rotate(${rot} ${cx} ${cy})` }));
  const line = (parent, d, gap = 0.16) => {
    const p = parent.appendChild(svg('path', { d, filter: 'url(#a-stela-pencil)', style: `--delay:${delay.toFixed(2)}s` }));
    p.style.setProperty('--len', Math.ceil(p.getTotalLength()));
    delay += gap;
  };
  const write = (parent, x, y, size, text, anchor = 'start') => {
    const t = parent.appendChild(svg('text', { x, y, 'font-size': size, 'text-anchor': anchor, style: `--delay:${delay.toFixed(2)}s` }, text));
    delay += 0.22;
    return t;
  };
  // A line of words with one word struck through and its replacement written above it.
  const correct = (cx, cy, rot, size, before, struck, after, above) => {
    const g = group(rot, cx, cy), t = write(g, cx, cy, size, before + struck + after, 'middle');
    const x0 = cx - t.getComputedTextLength() / 2;
    const a = x0 + (before ? t.getSubStringLength(0, before.length) : 0), b = x0 + t.getSubStringLength(0, before.length + struck.length);
    line(g, `M${a - 4} ${cy - size * 0.28} Q${(a + b) / 2} ${cy - size * 0.36} ${b + 4} ${cy - size * 0.33}`);
    write(g, (a + b) / 2, cy - size * 0.95, size * 0.92, above, 'middle');
  };

  // The headline across the top of the stone.
  correct(300, 104, -1.5, 27, 'FOR ', 'IMMEDIATE', ' RELEASE', 'eternal');
  // 1 The holy lord: ring the head, correct the title.
  line(layer, loopPath(282, 322, 74, 66, -0.15, 3), 0.3);
  line(layer, 'M222 372 Q206 386 196 398');
  correct(150, 428, -3, 25, '', 'HOLY', ' LORD', 'self-styled');
  // 2 The feathers: loop the plumes and quote the claim.
  line(layer, loopPath(476, 206, 94, 84, 0.3, 5), 0.3);
  const g2 = group(-4, 450, 346);
  write(g2, 450, 346, 23, '“I make the corn grow.”', 'middle');
  // 3 The captive: ring him; the caption goes on the rough base below the scene.
  line(layer, loopPath(136, 960, 82, 108, 0.1, 7), 0.3);
  line(layer, 'M168 1064 Q196 1088 226 1098');
  const g3 = group(-2, 236, 1112);
  write(g3, 232, 1104, 25, 'photo op.', 'start');
  write(g3, 232, 1132, 21, '“Mission Accomplished”', 'start');
  // 4 The date: box the Long Count, note it in the margin.
  line(layer, 'M54 458 L152 455 L155 822 L51 826 Z', 0.3);
  const g4 = group(-90, 40, 800);
  write(g4, 40, 800, 22, 'dateline — they stop by 909', 'start');
  // 5 Who is missing: bracket the inscriptions, note it in the margin.
  line(layer, 'M552 352 Q561 352 561 362 L562 1040 Q562 1050 552 1050', 0.3);
  const g5 = group(90, 572, 380);
  write(g5, 572, 380, 22, 'quotes: royals only. farmers: 0', 'start');
}

// ---------- Styles ----------

const CSS = `
.a-stela { container-type: inline-size; color: var(--paper); padding: 24px 28px 0;
  background: radial-gradient(90% 70% at 50% 42%, color-mix(in srgb, var(--night-2) 80%, var(--soil)) 0%, var(--night) 72%); }
.a-stela .st-wrap { position: relative; display: grid; grid-template-columns: 1fr min(364px, 34cqw) 1fr; grid-template-rows: auto auto auto; column-gap: 52px; row-gap: 18px; align-items: center; }
.a-stela .st-stone { grid-column: 2; grid-row: 1 / span 3; position: relative; aspect-ratio: ${W} / ${H}; touch-action: pan-y; cursor: crosshair; outline-offset: 8px; }
.a-stela .st-stone canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.a-stela .st-stone::after { content: ''; position: absolute; left: 3%; right: 3%; bottom: -10px; height: 22px; z-index: -1;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--obsidian) 85%, transparent), transparent); }
.a-stela .st-pencil { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.a-stela .st-pencil path { fill: none; stroke: var(--st-red); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round;
  stroke-dasharray: var(--len); stroke-dashoffset: var(--len); opacity: .92; transition: stroke-dashoffset .7s var(--ease) var(--delay); }
.a-stela .st-pencil text { fill: var(--st-red); font-family: var(--serif-display); font-style: italic; font-weight: 640;
  font-variation-settings: 'SOFT' 100, 'WONK' 1; letter-spacing: .01em; opacity: 0; clip-path: inset(0 100% 0 0);
  paint-order: stroke; stroke: color-mix(in srgb, var(--limestone) 55%, transparent); stroke-width: 5px; stroke-linejoin: round;
  transition: opacity .2s linear var(--delay), clip-path .8s var(--ease) var(--delay); }
.a-stela.spin .st-pencil path { stroke-dashoffset: 0; }
.a-stela.spin .st-pencil text { opacity: .95; clip-path: inset(0 0 0 0); }
.a-stela:not(.spin) .st-pencil * { transition: none; }
.a-stela { --st-red: color-mix(in srgb, var(--cochineal) 84%, var(--maize)); }
.a-stela .st-pin { position: absolute; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; padding: 0;
  border: 1px solid color-mix(in srgb, var(--paper) 70%, transparent); background: color-mix(in srgb, var(--night) 72%, transparent);
  color: var(--paper); font: 500 11px/20px var(--mono); text-align: center; cursor: pointer;
  transition: background .3s var(--ease), color .3s var(--ease), transform .3s var(--ease); }
.a-stela .st-pin.on { background: var(--maize); color: var(--ink); border-color: var(--maize); transform: scale(1.12); }
.a-stela .st-lamp { position: absolute; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; touch-action: none; cursor: grab; z-index: 2;
  background: radial-gradient(circle, color-mix(in srgb, var(--paper) 90%, var(--maize)) 0 9%, color-mix(in srgb, var(--maize) 55%, transparent) 20%, transparent 68%); }
.a-stela .st-lamp::after { content: ''; position: absolute; inset: 11px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--paper) 55%, transparent); }
.a-stela .st-head { margin: 0 0 26px; font-size: clamp(1.65rem, 3.5vw, 2.65rem); color: var(--paper); }
.a-stela .st-lamp:not(.found)::before { content: ''; position: absolute; inset: 4px; border-radius: 50%; border: 1px solid var(--maize); animation: st-call 2.4s var(--ease) 3.2s 3 both; }
@keyframes st-call { 0% { transform: scale(.6); opacity: 0; } 30% { opacity: .9; } 100% { transform: scale(2.2); opacity: 0; } }
.a-stela .st-leaders { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.a-stela .st-leaders path { fill: none; stroke: color-mix(in srgb, var(--paper) 38%, transparent); stroke-width: 1; transition: stroke .3s; }
.a-stela .st-leaders path.on { stroke: var(--maize); }
.a-stela .st-leaders circle { fill: var(--paper); }
.a-stela .st-note { max-width: 19rem; }
.a-stela .st-note[data-side='left'] { grid-column: 1; justify-self: end; text-align: right; }
.a-stela .st-note[data-side='right'] { grid-column: 3; justify-self: start; }
.a-stela .st-note button { all: unset; display: inline-flex; align-items: center; gap: 10px; cursor: pointer; border-radius: 4px; }
.a-stela .st-note[data-side='left'] button { flex-direction: row-reverse; }
.a-stela .st-note button:focus-visible { outline: 2px solid var(--mayablue); outline-offset: 4px; }
.a-stela .st-num { flex: none; width: 22px; height: 22px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--paper) 55%, transparent);
  font: 500 11px/20px var(--mono); text-align: center; transition: background .3s var(--ease), color .3s var(--ease); }
.a-stela .st-title { font: 420 1.24rem/1.1 var(--serif-display); transition: color .3s var(--ease); }
.a-stela .st-note.on .st-num { background: var(--maize); color: var(--ink); border-color: var(--maize); }
.a-stela .st-note.on .st-title { color: var(--maize); }
.a-stela .st-body { margin: .45rem 0 .35rem; font: 400 .93rem/1.45 var(--serif); color: color-mix(in srgb, var(--paper) 80%, transparent); hyphens: none; }
.a-stela .st-spin { margin: .4rem 0 0; font: italic 560 1.02rem/1.25 var(--serif-display); font-variation-settings: 'SOFT' 100, 'WONK' 1; color: var(--st-red);
  max-height: 0; opacity: 0; overflow: hidden; transition: max-height .5s var(--ease), opacity .5s var(--ease); }
.a-stela.spin .st-spin { max-height: 4rem; opacity: 1; }
.a-stela .st-payoff:empty { display: none; }
.a-stela .st-payoff { margin: 48px auto 0; max-width: 40rem; text-align: center; font: italic 400 1.12rem/1.45 var(--serif); color: var(--paper); min-height: 3.3em; }
.a-stela .controls { margin: 18px -28px 0; }
.a-stela .st-slider { display: flex; align-items: center; gap: 10px; flex: 1 1 14rem; font: 500 11px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; }
.a-stela input[type='range'] { appearance: none; -webkit-appearance: none; background: transparent; flex: 1; height: 28px; margin: 0; cursor: pointer; }
.a-stela input[type='range']::-webkit-slider-runnable-track { height: 1px; background: color-mix(in srgb, var(--paper) 35%, transparent); }
.a-stela input[type='range']::-moz-range-track { height: 1px; background: color-mix(in srgb, var(--paper) 35%, transparent); }
.a-stela input[type='range']::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; margin-top: -9px; border-radius: 50%; border: 0;
  background: radial-gradient(circle, var(--paper) 0 22%, var(--maize) 30%, color-mix(in srgb, var(--maize) 25%, transparent) 70%); }
.a-stela input[type='range']::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; border: 0;
  background: radial-gradient(circle, var(--paper) 0 22%, var(--maize) 30%, color-mix(in srgb, var(--maize) 25%, transparent) 70%); }
.a-stela input[type='range']:focus-visible { outline: 2px solid var(--mayablue); outline-offset: 2px; }
.a-stela .st-source { margin: 0 -28px; padding: 10px 28px 14px; font: 500 11px/1.5 var(--mono); letter-spacing: .05em; color: color-mix(in srgb, var(--paper) 55%, transparent); }
@container (max-width: 760px) {
  .a-stela .st-wrap { grid-template-columns: 1fr; row-gap: 22px; }
  .a-stela .st-stone { grid-column: 1; grid-row: auto; width: min(100%, 380px); justify-self: center; margin-bottom: 40px; }
  .a-stela .st-note, .a-stela .st-note[data-side] { grid-column: 1; grid-row: auto !important; justify-self: stretch; text-align: left; max-width: none; }
  .a-stela .st-note[data-side] button { flex-direction: row; }
  .a-stela .st-leaders { display: none; }
  }
@media (max-width: 640px) { .a-stela { padding: 22px 16px 0; } .a-stela .controls { margin: 16px -16px 0; } .a-stela .st-source { margin: 0 -16px; padding: 10px 16px 14px; } }
`;

// ---------- Mount ----------

export default {
  id: 'stela',
  title: 'Reading a royal press release',
  caption: 'Move the lamp across the stone: low, raking light brings worn carving out of the surface. Select a note to read each claim, then read the whole stela as a press release.',

  mount(stage, ctx) {
    stage.classList.add('a-stela');
    ctx.frame.classList.add('dark');
    if (!document.getElementById('a-stela-style')) document.head.append(el('style', { id: 'a-stela-style' }, CSS));

    const pal = ctx.palette;
    const lampCol = mix(rgb(pal.maize), rgb(pal.paper), 0.55), ambCol = mix(rgb(pal.mayablue), rgb(pal.paper), 0.55);

    // DOM
    const canvas = el('canvas', { role: 'img', 'aria-label': 'A carved limestone stela: a ruler in a towering quetzal-feather headdress holds a ceremonial bar across his chest; a bound captive kneels at his feet; columns of glyph blocks frame him, with a Long Count date in bar-and-dot numerals on the left.' });
    const lampDot = el('div', { class: 'st-lamp', 'aria-hidden': 'true' });
    const pencil = svg('svg', { class: 'st-pencil', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
      svg('filter', { id: 'a-stela-pencil', x: '-5%', y: '-5%', width: '110%', height: '110%' },
        svg('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.8', numOctaves: '2', seed: '4' }),
        svg('feDisplacementMap', { in: 'SourceGraphic', scale: '2.4' })));
    const marks = pencil.appendChild(svg('g'));
    const stone = el('div', { class: 'st-stone', tabindex: '0', 'aria-label': 'Stone. Arrow keys move the lamp.' }, canvas, pencil, lampDot);
    const leaders = svg('svg', { class: 'st-leaders', 'aria-hidden': 'true' });
    const pins = NOTES.map((n) => {
      const pin = el('button', { class: 'st-pin', tabindex: '-1', 'aria-hidden': 'true', style: { left: `${(n.at[0] / W) * 100}%`, top: `${(n.at[1] / H) * 100}%` } }, n.n);
      stone.append(pin);
      return pin;
    });
    const notes = NOTES.map((n) => el('div', { class: 'st-note', 'data-side': n.side, style: { gridRow: n.row } },
      el('button', { type: 'button', 'aria-pressed': 'false' }, el('span', { class: 'st-num' }, n.n), el('span', { class: 'st-title' }, n.title)),
      el('p', { class: 'st-body' }, n.body),
      el('p', { class: 'st-spin' }, n.spin)));
    const wrap = el('div', { class: 'st-wrap' }, stone, ...notes, leaders);
    const lead = el('h3', { class: 'st-head' }, 'A royal press release');
    const payoff = el('p', { class: 'st-payoff' }, PAYOFF.plain);
    const slider = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': 'Lamp position, left to right' });
    const spinBtn = el('button', { type: 'button', class: 'btn', 'aria-pressed': 'false' }, 'Read it as a press release');
    const controls = el('div', { class: 'controls' }, el('label', { class: 'st-slider' }, 'Lamp', slider), spinBtn);
    const source = el('p', { class: 'st-source' }, 'SOURCE · Houston & Inomata, p. 132 · McAnany & Gallareta Negrón, pp. 149, 158 · Diamond, Collapse, pp. 167–168 · schematic composite, not a specific monument');
    stage.append(lead, wrap, payoff, controls, source);

    // Red pencil: written once the fonts are in, so the strike-throughs land on their words.
    document.fonts.ready.then(() => alive && writePencil(marks));

    let alive = true, visible = true;
    // State
    const lamp = { x: LAMP_HOME[0], y: LAMP_HOME[1], tx: LAMP_HOME[0], ty: LAMP_HOME[1] };
    let amb = 0.08, ambTarget = 0.08, renderer = null, active = -1, touched = false, intro = null;

    const fit = () => {
      const r = stone.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      drawLeaders();
      dirty = true; run.start();
    };
    let dirty = true;
    const draw = () => {
      renderer?.draw({ lamp: [lamp.x, lamp.y], amb, lampCol, ambCol });
      const r = stone.getBoundingClientRect(), s = stage.getBoundingClientRect();
      // On a phone the lamp can sit past the frame edge; keep its handle on screen (the light itself stays put).
      const x = clamp((lamp.x / W) * r.width, s.left - r.left + 20, s.right - r.left - 20);
      lampDot.style.transform = `translate(${x}px, ${(lamp.y / H) * r.height}px)`;
    };

    const run = loop((t, dt) => {
      if (intro) {
        intro.t += dt;
        const k = ease.inOut(clamp(intro.t / 2.6));
        lamp.tx = lamp.x = lerp(intro.from[0], LAMP_HOME[0], k);
        lamp.ty = lamp.y = lerp(intro.from[1], LAMP_HOME[1], k);
        if (k >= 1) intro = null;
        dirty = true;
      } else {
        const f = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 9);
        const dx = lamp.tx - lamp.x, dy = lamp.ty - lamp.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.2) { lamp.x += dx * f; lamp.y += dy * f; dirty = true; }
      }
      if (Math.abs(ambTarget - amb) > 0.002) { amb += (ambTarget - amb) * (ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 5)); dirty = true; }
      if (dirty) { draw(); dirty = false; } else run.stop();
    });

    const setLamp = (x, y) => {
      lamp.tx = clamp(x, -90, W + 90);
      lamp.ty = clamp(y, -60, H + 20);
      intro = null;
      slider.value = Math.round(((lamp.tx + 90) / (W + 180)) * 100);
      if (!touched) { touched = true; lampDot.classList.add('found'); }
      run.start();
    };

    const select = (i) => {
      active = i;
      notes.forEach((n, k) => { n.classList.toggle('on', k === i); n.querySelector('button').setAttribute('aria-pressed', String(k === i)); });
      pins.forEach((p, k) => p.classList.toggle('on', k === i));
      leaders.querySelectorAll('path').forEach((p, k) => p.classList.toggle('on', k === i));
      setLamp(...NOTES[i].lamp);
      ctx.announce(`${NOTES[i].title}. ${NOTES[i].body} ${stage.classList.contains('spin') ? NOTES[i].spin : ''}`);
    };

    function drawLeaders() {
      const wr = wrap.getBoundingClientRect(), sr = stone.getBoundingClientRect();
      leaders.replaceChildren();
      if (sr.width > wr.width * 0.6) return; // single column: the pins carry the numbers
      NOTES.forEach((n, i) => {
        const num = notes[i].querySelector('.st-num').getBoundingClientRect();
        const px = sr.left - wr.left + (n.at[0] / W) * sr.width, py = sr.top - wr.top + (n.at[1] / H) * sr.height;
        const left = n.side === 'left';
        const edge = left ? sr.left - wr.left - 14 : sr.right - wr.left + 14;
        const nx = (left ? num.right + 6 : num.left - 6) - wr.left, ny = num.top + num.height / 2 - wr.top;
        leaders.append(svg('path', { d: `M${px} ${py} H${edge} L${nx} ${ny}`, class: i === active ? 'on' : '' }));
      });
    }

    // Input: hover follows on mouse; drag anywhere on touch; arrow keys; slider; notes.
    const toStone = (e) => {
      const r = stone.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    let dragging = false;
    const onMove = (e) => { if (dragging || e.pointerType === 'mouse') setLamp(...toStone(e)); };
    const onDown = (e) => {
      if (e.target.closest('.st-pin')) return;
      dragging = true;
      stone.setPointerCapture?.(e.pointerId);
      setLamp(...toStone(e));
    };
    const onUp = () => { dragging = false; };
    stone.addEventListener('pointermove', onMove);
    stone.addEventListener('pointerdown', onDown);
    stone.addEventListener('pointerup', onUp);
    stone.addEventListener('pointercancel', onUp);
    stone.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 80 : 30, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      setLamp(lamp.tx + d[0], lamp.ty + d[1]);
    });
    slider.addEventListener('input', () => setLamp(-90 + (slider.value / 100) * (W + 180), lamp.ty));
    notes.forEach((n, i) => n.querySelector('button').addEventListener('click', () => select(i)));
    pins.forEach((p, i) => p.addEventListener('click', () => select(i)));
    spinBtn.addEventListener('click', () => {
      const on = !stage.classList.contains('spin');
      stage.classList.toggle('spin', on);
      spinBtn.setAttribute('aria-pressed', String(on));
      payoff.textContent = on ? PAYOFF.spin : PAYOFF.plain;
      ambTarget = on ? 0.42 : 0.08;
      run.start();
      ctx.announce(on ? `Press-release reading on. ${PAYOFF.spin}` : 'Press-release reading off.');
    });

    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    slider.value = Math.round(((LAMP_HOME[0] + 90) / (W + 180)) * 100);

    carve().then((stoneData) => bake(stoneData, pal)).then((maps) => {
      if (!alive) return;
      renderer = makeRenderer(canvas, maps);
      if (!ctx.reducedMotion) intro = { t: 0, from: [-90, 1100] };
      fit();
      if (!visible) run.stop();
    });

    return {
      pause() { visible = false; run.stop(); },
      resume() { visible = true; dirty = true; run.start(); },
      destroy() { alive = false; run.stop(); ro.disconnect(); renderer?.destroy(); stage.replaceChildren(); },
    };
  },
};
