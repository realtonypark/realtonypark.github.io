import { clamp, el, fitCanvas, lerp, loop, rng } from '../lib/core.js';

const W = 720, H = 480, stormLength = 7.5;
const crest = [[0, 127], [49, 121], [101, 123], [144, 138], [179, 157]];
const slope = [...crest, [235, 178], [299, 213], [370, 244], [440, 272], [540, 316], [624, 345], [720, 350]];
const benches = [[179, 157, 288, 167], [288, 215, 413, 226], [413, 270, 540, 280], [540, 323, 640, 330]];
const terrace = [...crest, ...benches.flatMap(([, , x, y], i) => [[x, y], [x, benches[i + 1]?.[1] ?? 347]]), [720, 350]];

function ground(profile, x) {
  for (let i = 1; i < profile.length; i++) {
    const [nextX, nextY] = profile[i];
    const [prevX, prevY] = profile[i - 1];
    if (x < nextX) return lerp(prevY, nextY, (x - prevX) / (nextX - prevX));
  }
  return profile.at(-1)[1];
}

function path(g, points, close = false) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  if (close) g.closePath();
}

function fill(g, color, points) {
  path(g, points, true);
  g.fillStyle = color;
  g.fill();
}

function gradient(g, y, end, a, b) {
  const paint = g.createLinearGradient(0, y, 0, end);
  paint.addColorStop(0, a);
  paint.addColorStop(1, b);
  return paint;
}

function oval(g, x, y, rx, ry, color, tilt = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}

function drawTree(g, x, y, s, random) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (let i = 0; i < 23; i++) {
    const spread = (random() - 0.5) * 140;
    const depth = 10 + random() * 45;
    g.beginPath();
    g.moveTo(0, 1);
    g.quadraticCurveTo(spread * 0.23, 16, spread, depth);
    g.strokeStyle = i % 2 ? '#64503c' : '#9e7f57';
    g.lineWidth = 0.4 + random() * 1.7;
    g.stroke();
  }
  fill(g, gradient(g, -85, 2, '#857359', '#57432e'), [
    [-14, 2], [-7, -10], [-4, -50], [-9, -73], [-5, -78], [1, -60],
    [10, -86], [13, -84], [5, -53], [7, -7], [14, 1], [4, -2], [-3, 5],
  ]);
  const crowns = [[-33, -75, 30], [-11, -91, 31], [16, -91, 28], [38, -76, 25], [6, -69, 27]];
  for (const [cx, cy, radius] of crowns) {
    oval(g, cx, cy, radius, radius * .51, '#465441');
    for (let i = 0; i < 112; i++) {
      const angle = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * radius;
      const x = cx + r * Math.cos(angle), y = cy + r * Math.sin(angle) * .58;
      const colors = y < cy ? ['#637955', '#728361', '#8a9367'] : ['#495e49', '#596d51', '#6b7c53'];
      oval(g, x, y, 1.2 + random() * 4.3, 0.8 + random() * 2.1, colors[i % 3], (random() - .5) * 2);
    }
  }
  g.restore();
}

function landscape(terraced, colors) {
  const canvas = el('canvas', { width: W, height: H });
  const g = canvas.getContext('2d');
  const random = rng(231);
  const profile = terraced ? terrace : slope;
  g.fillStyle = gradient(g, 0, 355, '#c5d2c5', '#ebe1c8');
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 42; i++) {
    oval(g, random() * W, 18 + random() * 160, 20 + random() * 72, 4 + random() * 17, '#f8edcf19');
  }
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(0, 235 + i * 24);
    g.bezierCurveTo(172, 194 + i * 22, 194, 263 + i * 18, 330, 210 + i * 30);
    g.bezierCurveTo(500, 127 + i * 30, 524, 240 + i * 18, 720, 174 + i * 34);
    g.lineTo(W, 415);
    g.lineTo(0, 415);
    g.fillStyle = ['#a8b09a', '#9ba68b', '#8d9b7c'][i];
    g.fill();
  }

  const layer = (offset, wiggle) => profile.map(([x, y], i) => [
    x, Math.min(408 + offset * .3, y + offset + Math.sin(i * 1.7) * wiggle),
  ]);
  const bed = slope.map(([x, y], i) => [x, Math.min(430, y + 90 + Math.sin(i * 1.7) * 11)]);
  const subsoil = layer(31, 5);
  g.save();
  path(g, [...profile, [W, H], [0, H]], true);
  g.clip();
  g.fillStyle = gradient(g, 252, H, '#d3c4a8', '#a6957c');
  g.fillRect(0, 0, W, H);

  for (let row = 0; row < 15; row++) {
    const y = 217 + row * 19;
    let x = -30;
    while (x < W) {
      const width = 28 + random() * 66, rise = (random() - .5) * 14;
      fill(g, ['#c8b79c', '#bca98d', '#d5c4a7', '#bdad96', '#cbbca1'][Math.floor(random() * 5)], [
        [x, y], [x + width * .43, y - 3 + rise], [x + width, y + rise - 3],
        [x + width - 4, y + 7], [x + width * .76, y + 16], [x + 2, y + 17], [x - 3, y + 10],
      ]);
      path(g, [[x + 1, y + 17], [x + width * .76, y + 16], [x + width - 4, y + 7]]);
      g.strokeStyle = '#8e7b64a8';
      g.lineWidth = 1;
      g.stroke();
      x += width;
    }
  }

  fill(g, gradient(g, 129, 400, '#b78a5f', '#98724f'), [...subsoil, ...bed.toReversed()]);
  fill(g, gradient(g, 122, 385, colors.soil, '#784e33'), [...profile, ...subsoil.toReversed()]);
  for (let i = 0; i < 18800; i++) {
    const x = random() * W, y = 120 + random() * (H - 120);
    g.fillStyle = i % 3 ? '#432a201e' : '#fff4d646';
    g.fillRect(x, y, .35 + random() * 2.2, .4 + random() * 1.2);
  }
  for (let i = 0; i < 620; i++) {
    const x = random() * W, y = ground(profile, x) + 3 + random() * 75;
    if (i % 4 === 0) oval(g, x, y, 1.8 + random() * 4.9, .6 + random() * 2, '#dab89068', -.25);
    else {
      path(g, [[x, y], [x + 2, y + 2], [x + 8, y + 2.5]]);
      g.strokeStyle = '#4c352a46';
      g.lineWidth = .8;
      g.stroke();
    }
  }
  g.restore();

  if (terraced) {
    for (const [, , lip, y] of benches) {
      const wallEnd = ground(profile, lip);
      for (let h = y - 8, row = 0; h < wallEnd + 9; h += 10, row++) {
        for (let col = 0; col < 2; col++) {
          const x = lip - 18 + col * 13 - (row % 2) * 3, w = 15 - random() * 3;
          fill(g, gradient(g, h, h + 11, '#ddcfb1', '#a89577'), [
            [x, h + 3], [x + 5, h], [x + w - 2, h + 1], [x + w, h + 6],
            [x + w - 3, h + 11], [x + 2, h + 10],
          ]);
          path(g, [[x + 2, h + 10], [x + w - 3, h + 11], [x + w, h + 6]]);
          g.strokeStyle = '#6e5b43a0';
          g.stroke();
        }
      }
    }
  }

  for (let i = 0; i < 1250; i++) {
    const x = random() * W, y = ground(profile, x) + random() * 4;
    if (terraced && benches.some(([, , lip]) => x >= lip - 20 && x <= lip + 10)) continue;
    if (!terraced && x > 178 && x < 650 && i % 3) continue;
    path(g, [[x, y + 1], [x + (random() - .5) * 8, y - random() * 5]]);
    g.strokeStyle = ['#627148', '#80845a', '#a19b64'][i % 3];
    g.lineWidth = .6 + random() * 1.2;
    g.stroke();
  }

  if (terraced) {
    for (const [start, y, end] of benches) {
      for (let x = start + 27; x < end - 24; x += 19) {
        const sy = y + (x - end) * .08, h = 8 + random() * 11;
        g.beginPath();
        g.moveTo(x, sy);
        g.quadraticCurveTo(x - 3, sy - h * .75, x + 1, sy - h);
        g.moveTo(x, sy - 2);
        g.quadraticCurveTo(x - 6, sy - h * .68, x - 10, sy - h * .58);
        g.moveTo(x, sy - 5);
        g.quadraticCurveTo(x + 5, sy - h * .85, x + 8, sy - h * .74);
        g.strokeStyle = '#586e43';
        g.lineWidth = 1.55;
        g.stroke();
      }
    }
  }
  drawTree(g, 105, 128, .84, random);
  drawTree(g, 48, 126, 1.05, random);
  drawTree(g, 151, 143, .65, random);
  return canvas;
}

const styles = `
.a-terraces { background: var(--paper-2); color: var(--ink); }
.a-terraces .heading { padding: 1.35rem clamp(1rem, 3vw, 2rem) 1.06rem; }
.a-terraces .heading h3 { margin: 0; font-size: clamp(1.65rem, 3.5vw, 2.65rem); }
.a-terraces .drawing { position: relative; aspect-ratio: 9/5; overflow: hidden; background: #b7c3b2; }
.a-terraces .drawing canvas { position: absolute; inset: 0; }
.a-terraces .soil-meter { position: absolute; z-index: 1; top: .75rem; right: .75rem; padding: .4rem .55rem; border-radius: 3px; background: var(--paper-2); font: 500 .8rem/1.25 var(--mono); font-variant-numeric: tabular-nums; }
.a-terraces .takeaway { flex: 1 1 15rem; min-height: 1.35em; margin: 0; color: var(--jade); font: 620 1rem/1.35 var(--serif); }
.a-terraces .takeaway:empty { display: none; }
.a-terraces .source { color: #605347; font: 400 .7rem/1.5 var(--mono); padding: .65rem 1rem; border-top: 1px solid var(--rule); }
.a-terraces .controls .btn { min-height: 44px; letter-spacing: .04em; }
.a-terraces .controls .rain { min-width: 8.25rem; }
@media (max-width: 450px) {
  .a-terraces .controls .rain { flex-basis: 100%; }
}`;

export default {
  id: 'terraces',
  title: 'Rain on a terraced hill',
  caption: 'Run the same illustrative storm on a bare slope and on contour terraces. At Chan, limestone walls slowed runoff and kept soil on the hill.',
  mount(stage, ctx) {
    stage.classList.add('a-terraces');
    const index = el('output', { class: 'soil-meter', 'aria-label': 'Illustrative soil remaining index', 'aria-live': 'off' }, 'Soil kept 100%');
    const drawing = el('div', { class: 'drawing' }, index);
    const outcome = el('p', { class: 'takeaway' });
    const bare = el('button', { class: 'btn', type: 'button', 'aria-pressed': 'true', onclick: () => select(false) }, 'Bare slope');
    const built = el('button', { class: 'btn', type: 'button', 'aria-pressed': 'false', onclick: () => select(true) }, 'Contour terraces');
    const rain = el('button', { class: 'btn maize rain', type: 'button', onclick: run }, 'Run rain');
    stage.append(el('style', {}, styles), el('header', { class: 'heading' }, el('h3', {}, this.title)), drawing,
      el('div', { class: 'controls' }, rain, bare, built, outcome),
      el('footer', { class: 'source' }, 'SOURCE · Robin, Everyday Life Matters, pp. 10–11, 74–75, 85, 102 · Illustrative storm'));
    const surface = fitCanvas(drawing);
    surface.canvas.setAttribute('role', 'img');
    surface.canvas.setAttribute('aria-label', 'Illustrative hillside section with mature trees, roots, topsoil, subsoil and fractured limestone bedrock.');
    const g = surface.ctx;
    const scenes = [landscape(false, ctx.palette), landscape(true, ctx.palette)];
    const random = rng(182);
    const grit = Array.from({ length: 83 }, () => [random(), random(), random()]);
    const particles = [];
    let builtMode = false, elapsed = 0, started = false, running = false, paused = false, lastIndex = 100;
    const animation = loop((_, dt) => step(dt));

    function label(text, x, y, tx, ty, light = false, align = 'left') {
      const size = Math.max(13, 11 * W / surface.w);
      g.font = `500 ${size}px "IBM Plex Mono", monospace`;
      g.textAlign = align;
      g.textBaseline = 'alphabetic';
      const width = g.measureText(text).width;
      const left = align === 'right' ? x - width : x;
      path(g, [[tx, ty], [tx, y - size * .35], [clamp(tx, left, left + width), y - size * .35]]);
      g.strokeStyle = light ? '#f5ead2ab' : '#403c31a0';
      g.lineWidth = 1;
      g.stroke();
      oval(g, tx, ty, 2, 2, light ? '#f2e1c4' : '#504737');
      g.fillStyle = light ? '#fff2d9' : '#292a22';
      g.fillText(text, x, y);
    }

    function render() {
      if (!surface.w) return;
      const profile = builtMode ? terrace : slope;
      const wet = clamp((elapsed - .65) / 3.5);
      g.save();
      g.scale(surface.w / W, surface.w / W);
      g.drawImage(scenes[Number(builtMode)], 0, 0);
      if (builtMode && wet > 0) {
        for (const [, , x, y] of benches) {
          g.save();
          path(g, [...profile, [W, H], [0, H]], true);
          g.clip();
          const patch = g.createRadialGradient(x - 35, y + 3, 2, x - 35, y + 3, 54);
          patch.addColorStop(0, `rgba(30,39,34,${wet * .77})`);
          patch.addColorStop(1, '#273a3000');
          oval(g, x - 35, y + 12, 53, 29 + wet * 16, patch);
          g.restore();
          g.globalAlpha = wet;
          fill(g, '#547e83', [[x - 73, y - 6], [x - 16, y - 6], [x - 18, y + 2], [x - 47, y - 2]]);
          path(g, [[x - 69, y - 6], [x - 18, y - 6]]);
          g.strokeStyle = '#d1e1d5';
          g.lineWidth = 1;
          g.stroke();
          g.globalAlpha = 1;
        }
      } else if (wet > 0) {
        const fan = Math.sqrt(clamp((elapsed - 1.25) / (stormLength - 1.25)));
        g.globalAlpha = wet;
        g.beginPath();
        g.moveTo(580, 330);
        g.bezierCurveTo(620, 340, 641 + 44 * fan, 340 - 14 * fan, 660 + 59 * fan, 340 - 10 * fan);
        g.bezierCurveTo(674 + 52 * fan, 354, 659 + 21 * fan, 349 + 23 * fan, 633, 351);
        g.fillStyle = gradient(g, 336, 376, '#b79164', '#9b643f');
        g.fill();
        for (const [u, v, r] of grit) {
          const x = 612 + u * (18 + 78 * fan), y = 344 + (v - .55) * u * 39 * fan;
          oval(g, x, y, .4 + r * 1.6, .4 + r * .5, r > .5 ? '#d8b48b' : '#70472f');
        }
        g.globalAlpha = 1;
        g.beginPath();
        for (let x = 179; x <= 680; x += 3) {
          const y = ground(profile, x) - 1.8;
          if (x === 179) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokeStyle = `rgba(186,211,209,${wet * .69})`;
        g.lineWidth = 1.6;
        g.stroke();
      }

      for (const type of ['rain', 'flow', 'silt', 'seep']) {
        g.beginPath();
        for (const p of particles) {
          if (p.type !== type) continue;
          g.moveTo(p.x, p.y);
          g.lineTo(p.x + (type === 'rain' ? -3 : type === 'seep' ? 0 : -7), p.y + (type === 'rain' ? -12 : type === 'seep' ? -3 : -1.5));
        }
        g.strokeStyle = { rain: '#f0f8e9b7', flow: '#bfe5e1ce', silt: '#dab187e1', seep: '#9ebdbc80' }[type];
        g.lineWidth = type === 'rain' ? 1.1 : 1.65;
        g.stroke();
      }
      label('Topsoil', 26, 198, 27, 140, true);
      if (wet > .35) {
        if (builtMode) label('Water pools', 685, 157, 384, 220, false, 'right');
        else label('Sediment fan', 685, 287, 665, 350, false, 'right');
      }
      g.restore();
    }

    function setIndex() {
      const soil = builtMode ? 100 : 100 - Math.round(36 * clamp((elapsed - 1.1) / (stormLength - 1.1)));
      if (lastIndex === soil) return;
      lastIndex = soil;
      index.value = `Soil kept ${soil}%`;
    }

    function finish() {
      running = false;
      animation.stop();
      particles.length = 0;
      rain.textContent = 'Replay rain';
      outcome.textContent = builtMode
        ? 'Water soaked in. Terraces held the soil.'
        : 'Runoff carried soil downhill.';
      ctx.announce(builtMode
        ? 'Water pooled and soaked in. The illustrative soil index stayed at 100.'
        : 'Runoff formed a sediment fan. The illustrative soil index fell to 64.');
    }

    function step(dt) {
      elapsed += dt;
      const profile = builtMode ? terrace : slope;
      if (elapsed < stormLength - .5) {
        for (let i = 0; i < 5; i++) {
          if (random() < dt * 48) particles.push({ x: random() * W, y: -4, speed: 245 + random() * 160, type: 'rain', age: 0 });
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.type === 'rain') {
          p.y += p.speed * dt;
          p.x += 54 * dt;
          if (p.y >= ground(profile, p.x)) {
            if (p.x > 179 && p.x < 690) {
              p.type = builtMode ? 'flow' : random() < .66 ? 'silt' : 'flow';
              p.end = (benches.find(([, , x]) => x > p.x)?.[2] ?? W) - 18;
              p.age = 0;
            } else particles.splice(i, 1);
          }
        } else if (p.type === 'seep') {
          p.y += 21 * dt;
          if (p.age > .65) particles.splice(i, 1);
        } else {
          p.x += (builtMode ? 63 : 144) * dt;
          p.y = ground(profile, p.x) - 1.8;
          if (p.x >= p.end && builtMode) {
            p.type = 'seep';
            p.age = 0;
          } else if (p.x > 711 || p.age > 3.6) particles.splice(i, 1);
        }
      }
      if (elapsed >= stormLength) finish();
      setIndex();
      render();
    }

    function run() {
      started = true;
      elapsed = 0;
      particles.length = 0;
      rain.textContent = 'Restart rain';
      outcome.textContent = builtMode ? 'Water is collecting behind the walls.' : 'Runoff is picking up soil.';
      if (ctx.reducedMotion) {
        elapsed = stormLength;
        finish();
        setIndex();
      } else {
        running = true;
        setIndex();
        if (!paused) animation.start();
      }
      render();
    }

    function select(mode) {
      if (mode === builtMode) return;
      builtMode = mode;
      bare.setAttribute('aria-pressed', String(!mode));
      built.setAttribute('aria-pressed', String(mode));
      surface.canvas.setAttribute('aria-label', mode
        ? 'Illustrative hill with contour terrace walls, mature trees above the fields, roots, topsoil, subsoil and limestone bedrock.'
        : 'Illustrative bare slope with mature trees uphill, roots, topsoil, subsoil and limestone bedrock.');
      if (started) run();
      else render();
    }

    surface.onResize = render;
    render();
    return {
      pause() { paused = true; animation.stop(); },
      resume() { paused = false; if (running) animation.start(); },
      destroy() { animation.stop(); surface.destroy(); stage.replaceChildren(); },
    };
  },
};
