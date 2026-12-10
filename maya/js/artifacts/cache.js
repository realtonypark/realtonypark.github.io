import { clamp, el, fitCanvas, rng, svg } from '../lib/core.js';

const W = 720, H = 480;
const excavationFloor = 'M98 76 622 76 632 368 98 378 Z';
const finds = [
  { x: 364, y: 140, radius: 29, angle: -.43, colors: ['#cbb69a', '#77735f', '#d8c9af'] },
  { x: 473, y: 228, radius: 34, angle: .33, colors: ['#9c8272', '#514c45', '#ba9c80'] },
  { x: 359, y: 312, radius: 34, angle: -.34, colors: ['#ba9d66', '#7b6450', '#caba8f'] },
  { x: 251, y: 228, radius: 32, angle: .35, colors: ['#9e8c76', '#5e5a53', '#b08670'] },
  { x: 359, y: 224, radius: 26, angle: -.45, colors: ['#659077', '#294b42', '#99a792'], axe: true },
];

function fill(g, shape, paint) {
  g.fillStyle = paint;
  g.fill(shape);
}

function stone(g, find, seed) {
  const { x, y, radius: r, angle, colors, axe } = find;
  if (!axe) {
    cobble(g, x, y, r, angle, colors, seed);
    return;
  }
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  const edge = new Path2D('M-22 12 -28 4 -25 -8 -11 -15 7 -17 26 -11 21 -4 26 2 14 13 -6 17 Z');
  g.shadowColor = '#241611a0';
  g.shadowBlur = 7;
  g.shadowOffsetY = 4;
  fill(g, edge, '#3b5045');
  g.shadowColor = 'transparent';
  const top = new Path2D('M-21 9 -26 2 -23 -8 -10 -16 7 -17 24 -12 19 -5 24 0 12 10 -5 14 Z');
  const face = g.createLinearGradient(-r, -r, r, r);
  face.addColorStop(0, colors[2]);
  face.addColorStop(.52, colors[0]);
  face.addColorStop(1, colors[1]);
  fill(g, top, face);
  fill(g, new Path2D('M9 -14 24 -12 19 -5 24 0 12 10 6 4 12 -3 Z'), '#2e5149a9');
  g.clip(top);
  grain(g, seed, -r, -r, 2 * r, 2 * r, 1150);
  g.restore();
}

function grain(g, seed, x0, y0, width, height, count) {
  const rand = rng(seed);
  const inks = ['#20161033', '#37281b1d', '#edce9e38', '#f5ddb61d', '#593c30aa'];
  for (let i = 0; i < count; i++) {
    const x = x0 + rand() * width, y = y0 + rand() * height;
    g.fillStyle = inks[i % inks.length];
    g.fillRect(x, y, .35 + rand() * 1.2, .4 + rand() * .83);
  }
}

function cobble(g, x, y, radius, angle, colors, seed) {
  const random = rng(seed);
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(radius / 30, radius / 30);
  const rock = new Path2D('M-31 -3 Q-29 -15 -16 -19 Q0 -25 17 -18 Q31 -11 30 1 Q31 13 15 18 Q0 22 -17 16 Q-31 12 -31 -3Z');
  const paint = g.createRadialGradient(-14, -15, 1, -4, -6, 36);
  paint.addColorStop(0, colors[2]);
  paint.addColorStop(.55, colors[0]);
  paint.addColorStop(1, colors[1]);
  g.shadowColor = '#251810a0';
  g.shadowBlur = 7;
  g.shadowOffsetY = 4;
  g.shadowOffsetX = 2;
  fill(g, rock, paint);
  g.shadowColor = 'transparent';
  g.clip(rock);
  g.strokeStyle = colors[2] + '90';
  g.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const v = -14 + 4 * i + 2 * random();
    g.beginPath();
    g.moveTo(-35, v + 10);
    g.bezierCurveTo(-15, v, 3, v + 17, 34, v - 1);
    g.stroke();
  }
  grain(g, seed + 8, -34, -23, 68, 46, 1650);
  g.restore();
}

function plan() {
  const canvas = el('canvas', { width: W, height: H });
  const g = canvas.getContext('2d');
  const random = rng(1802);
  const outer = new Path2D('M84 61 636 59 648 386 81 394 Z');
  const inner = new Path2D(excavationFloor);
  const earth = g.createLinearGradient(0, 0, W, H);
  earth.addColorStop(0, '#92714f');
  earth.addColorStop(.4, '#a27b54');
  earth.addColorStop(1, '#6b503c');
  g.fillStyle = earth;
  g.fillRect(0, 0, W, H);
  grain(g, 94, 0, 0, W, H, 41000);

  g.shadowColor = '#2b1b118c';
  g.shadowBlur = 11;
  g.shadowOffsetY = 5;
  fill(g, outer, '#644931');
  g.shadowColor = 'transparent';
  fill(g, new Path2D('M81 394 98 378 632 368 648 386Z'), '#b18b63');
  fill(g, new Path2D('M636 59 648 386 632 368 622 76Z'), '#ac865d');
  const floor = g.createRadialGradient(221, 126, 43, 351, 241, 377);
  floor.addColorStop(0, '#b79571');
  floor.addColorStop(.5, '#a78663');
  floor.addColorStop(1, '#8e6d50');
  fill(g, inner, floor);

  g.save();
  g.clip(inner);
  for (let i = 0; i < 410; i++) {
    const x = 90 + random() * 580, y = 70 + random() * 311, length = 3 + random() * 39;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + length * .6, y - 2, x + length, y - 9);
    g.strokeStyle = i % 11 === 0 ? '#67492e59' : i % 4 ? '#52372224' : '#f9d9af52';
    g.lineWidth = .5 + random() * .65;
    g.stroke();
  }
  grain(g, 32, 88, 68, 552, 324, 26500);
  for (let i = 0; i < 185; i++) {
    const x = 98 + random() * 525, y = 76 + random() * 302;
    g.fillStyle = i % 2 ? '#6c5039a0' : '#cfb18e9a';
    g.beginPath();
    g.ellipse(x, y, .7 + random() * 2.5, .4 + random() * 1.1, -.45, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#4a322586';
  g.lineWidth = 2.5;
  g.stroke(inner);
  g.restore();

  // Survey pins sit on the baulk, outside the excavation floor.
  for (const [x, y] of [[85, 62], [635, 60], [646, 385], [81, 393]]) {
    fill(g, new Path2D(`M${x - 3} ${y + 1}l5 1 4 -7 -3 -2 Z`), '#e4c294');
    fill(g, new Path2D(`M${x + 2} ${y + 1}l4 -7 0 4 -3 5 Z`), '#502c1c');
  }
  g.strokeStyle = '#e3c49b81';
  g.lineWidth = 1;
  g.stroke(outer);
  return canvas;
}

function cacheLayer() {
  const canvas = el('canvas', { width: W, height: H });
  const g = canvas.getContext('2d');
  const cap = new Path2D('M299 302 318 285 349 281 379 290 407 294 422 313 409 340 367 356 339 352 312 341 297 325Z');
  const paint = g.createLinearGradient(290, 280, 423, 350);
  paint.addColorStop(0, '#c1aa88');
  paint.addColorStop(.45, '#a99477');
  paint.addColorStop(1, '#867058');
  g.shadowColor = '#30211987';
  g.shadowBlur = 9;
  g.shadowOffsetY = 6;
  fill(g, cap, paint);
  g.shadowColor = 'transparent';
  g.save();
  g.clip(cap);
  grain(g, 62, 294, 277, 135, 84, 4000);
  g.strokeStyle = '#e0ccab9a';
  g.lineWidth = 2;
  g.stroke(new Path2D('M298 314 321 294 351 291 380 300 403 302'));
  g.restore();
  finds.forEach((find, i) => stone(g, find, 29 + 7 * i));
  return canvas;
}

function section() {
  return svg('svg', { viewBox: '0 0 250 105', role: 'img', 'aria-label': 'Schematic cut through the capstone and empty, bell-shaped chamber below it.' },
    svg('path', { d: 'M0 27 36 23 70 28 108 23 149 24 186 27 250 24 V105 H0Z', fill: '#ac8766' }),
    svg('path', { d: 'M0 70 35 64 78 72 109 68 168 72 211 64 250 66 V105 H0Z', fill: '#957052' }),
    svg('path', { d: 'M0 34 36 31 71 35 107 30 M150 32 188 35 250 31 M0 53 32 51 68 55 101 50 M162 52 213 55 250 49 M0 87 43 82 79 89 M173 87 225 81 250 83', fill: 'none', stroke: '#755438', opacity: '.64' }),
    svg('path', { d: 'M109 25 H142 L141 47 C143 60 166 65 164 79 Q166 98 128 98 Q83 98 85 78 C86 62 108 60 109 46Z', fill: '#5c4336', stroke: '#d4b18b', 'stroke-width': '2' }),
    svg('path', { d: 'M114 28 H137 L136 48 C136 60 154 65 156 78 Q161 93 129 93 Q92 93 93 78 C96 64 112 63 114 48Z', fill: '#392b25' }),
    svg('path', { d: 'M101 23 106 17 131 16 148 18 151 25 142 29 104 29Z', fill: '#d1bd99', stroke: '#6d5542' }),
    svg('path', { d: 'M111 17 Q113 8 122 10 Q131 12 128 17Z M133 17 Q137 10 142 13 L146 18Z', fill: '#a99170', stroke: '#6d5542' }),
    svg('path', { d: 'M12 42l4 1m11 14 5 1m23 -12 5 -1m10 35 6 1m14 -43 4 -1m136 7 6 -1m-12 30 6 -2m-17 21 4 -2m-30 -44 6 1m-13 16 3 1m6 25 5 1m-153 4 3 1', fill: 'none', stroke: '#e0b990', opacity: '.7' }));
}

const styles = `
.a-cache { background: var(--paper-2); color: var(--ink); }
.a-cache .heading { padding: 1.35rem clamp(1rem, 3vw, 2rem) 1.06rem; }
.a-cache .heading h3 { margin: 0; font-size: clamp(1.65rem, 3.5vw, 2.65rem); }
.a-cache .plate { display: block; }
.a-cache .drawing { position: relative; aspect-ratio: 3/2; overflow: hidden; background: #8a6c51; }
.a-cache .drawing canvas { position: absolute; inset: 0; }
.a-cache .drawing[data-digging] canvas { cursor: crosshair; touch-action: none; }
.a-cache .side { display: flex; flex-wrap: wrap; align-items: flex-start; gap: .9rem 1.6rem; padding: .85rem clamp(.85rem, 2vw, 1.25rem); }
.a-cache .side > .controls { flex: 0 0 auto; }
.a-cache .side > :not(.controls) { flex: 1 1 22rem; margin-top: 0; }
.a-cache .side .controls { padding: 0; border: 0; background: transparent; }
.a-cache .notes { margin-top: .85rem; }
.a-cache .notes:empty { display: none; }
.a-cache .takeaway { margin: 0 0 .6rem; color: var(--jade); font: 620 1.06rem/1.3 var(--serif); }
.a-cache .notes svg { width: min(100%, 15rem); }
.a-cache .source { color: #605347; font: 400 .7rem/1.5 var(--mono); padding: .65rem 1rem; border-top: 1px solid var(--rule); }
.a-cache .controls .btn { min-height: 44px; letter-spacing: .04em; }
.a-cache .find-count { position: absolute; z-index: 1; right: 5.8%; bottom: 5%; color: #fff1d8; text-shadow: 0 1px 2px #38271b; font: 500 .75rem/1.3 var(--mono); font-variant-numeric: tabular-nums; pointer-events: none; }
@media (max-width: 740px) {
  .a-cache .plate { grid-template-columns: 1fr; }
}`;

export default {
  id: 'cache',
  title: 'Four stones and a broken axe',
  caption: 'Brush away soil at household CN5, then trace the pattern Bernabe Camal Jr. recognized. Four directions and a center turned ordinary objects into evidence of household ritual.',
  mount(stage, ctx) {
    stage.classList.add('a-cache');
    const progress = el('span', { class: 'find-count', hidden: true });
    const drawing = el('div', { class: 'drawing', 'data-digging': true }, progress);
    const notes = el('div', { class: 'notes' });
    const takeaway = el('p', { class: 'takeaway' }, 'A farming family set its home at the center of a sacred world.');
    const cutaway = section();
    const brush = el('button', { type: 'button', class: 'btn maize', onclick: uncover }, 'Brush away soil');
    const read = el('button', { type: 'button', class: 'btn maize', hidden: true, onclick: interpret }, 'Read the pattern');
    const reset = el('button', { type: 'button', class: 'btn', onclick: resetDig, hidden: true }, 'Reset');
    stage.append(el('style', {}, styles), el('header', { class: 'heading' }, el('h3', {}, this.title)),
      el('div', { class: 'plate' }, drawing, el('div', { class: 'side' }, el('div', { class: 'controls' }, brush, read, reset), notes)),
      el('footer', { class: 'source' }, 'SOURCE · Robin, Everyday Life Matters, pp. 76–77, 160–161, fig. 4.3 · Course slides: Finding and Excavating Everyday Life, slides 5–6 · Schematic plan and section'));
    const ground = plan();
    const objects = cacheLayer();
    const soil = el('canvas', { width: W, height: H }).getContext('2d');
    const surface = fitCanvas(drawing);
    const { canvas, ctx: g } = surface;
    canvas.setAttribute('role', 'img');
    let state = 'unexcavated', pointer = null, previous = null;
    const exposed = new Set();
    const events = new AbortController();

    function mark(text, x, y, align = 'left', color = '#fff1d8') {
      const size = Math.max(14, 11 * W / surface.w);
      g.font = `500 ${size}px "IBM Plex Mono", monospace`;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillStyle = color;
      g.strokeStyle = '#38271b94';
      g.lineWidth = 2.5;
      g.strokeText(text, x, y);
      g.fillText(text, x, y);
    }

    function render() {
      if (!surface.w) return;
      g.save();
      g.scale(surface.w / W, surface.h / H);
      g.drawImage(ground, 0, 0);
      g.drawImage(objects, 0, 0);
      if (state === 'unexcavated') {
        g.drawImage(soil.canvas, 0, 0);
        // Four faint survey ticks locate the area to brush.
        g.lineWidth = 1.8;
        g.strokeStyle = '#f8e6c58c';
        g.stroke(new Path2D('M223 142v-25h25 M478 117h25v25 M503 307v25h-25 M248 332h-25v-25'));
      }
      if (state === 'read') {
        g.strokeStyle = '#fff0ca';
        g.lineWidth = 1.6;
        g.setLineDash([5, 5]);
        g.stroke(new Path2D('M364 140 359 224 359 312 M251 228 359 224 473 228'));
        g.setLineDash([]);
        for (const { x, y, radius } of finds) {
          g.beginPath();
          g.arc(x, y, radius + 7, 0, Math.PI * 2);
          g.stroke();
        }
      }

      if (state !== 'unexcavated') {
        g.strokeStyle = '#fff0cabd';
        g.lineWidth = 1.2;
        g.stroke(new Path2D('M404 320 436 342 H450'));
        mark('Capstone', 455, 342);
      }
      if (previous && state === 'unexcavated') {
        g.strokeStyle = '#fff0ca9e';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(...previous, 33, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = '#f4e2bd';
      g.fill(new Path2D('M665 90 679 65 693 90 679 84Z'));
      g.fillStyle = '#503c2d';
      g.fill(new Path2D('M679 65 693 90 679 84Z'));
      mark('N', 679, 51, 'center');

      g.strokeStyle = '#f4e2bd';
      g.lineWidth = 2;
      g.stroke(new Path2D('M41 435v-10m0 5h141m0 -5v10'));
      mark('0.5 m', 112, 451, 'center');
      g.restore();
    }

    function refresh() {
      const uncovered = state !== 'unexcavated';
      brush.hidden = uncovered;
      read.hidden = state !== 'uncovered';
      reset.hidden = state === 'unexcavated' && exposed.size === 0;
      drawing.toggleAttribute('data-digging', !uncovered);
      progress.hidden = uncovered || exposed.size === 0;
      if (state === 'unexcavated') {
        canvas.setAttribute('aria-label', 'Plan of the excavation at Chan Nòohol household CN5, with a north arrow and an illustrative scale. A deposit lies in the center.');
        notes.replaceChildren();
      } else if (state === 'uncovered') {
        canvas.setAttribute('aria-label', 'Four rounded river cobbles surround a greenstone axe fragment. The southern part of the deposit overlaps a capstone.');
      } else {
        canvas.setAttribute('aria-label', 'A quincunx overlays the deposit. The cobbles mark north, south, east and west, with the axe fragment at the center.');
        notes.replaceChildren(takeaway, cutaway);
      }
    }

    function bury() {
      soil.globalCompositeOperation = 'source-over';
      soil.drawImage(ground, 0, 0);
      soil.fillStyle = '#d2a98042';
      soil.fill(new Path2D(excavationFloor));
      soil.globalCompositeOperation = 'destination-out';
    }

    function resetDig() {
      state = 'unexcavated';
      exposed.clear();
      bury();
      refresh();
      render();
      brush.focus();
      ctx.announce('Excavation reset.');
    }

    function uncover() {
      const buttonHadFocus = document.activeElement === brush;
      state = 'uncovered';
      finds.forEach((find) => exposed.add(find));
      refresh();
      render();
      if (buttonHadFocus) read.focus({ preventScroll: true });
      ctx.announce('All five finds uncovered. Four river cobbles surround a greenstone axe fragment.');
    }

    function interpret() {
      const buttonHadFocus = document.activeElement === read;
      state = 'read';
      refresh();
      render();
      if (buttonHadFocus) reset.focus({ preventScroll: true });
      ctx.announce('Four directions and a center suggest a Maya cosmogram. The capstone covered a chamber found empty.');
    }

    function position(e) {
      const box = canvas.getBoundingClientRect();
      return [clamp((e.clientX - box.left) * W / box.width, 0, W), clamp((e.clientY - box.top) * H / box.height, 0, H)];
    }

    function scrape(x, y) {
      const radius = 45;
      const edge = soil.createRadialGradient(x, y, radius * .58, x, y, radius);
      edge.addColorStop(0, '#000');
      edge.addColorStop(1, '#0000');
      soil.fillStyle = edge;
      soil.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
      const before = exposed.size;
      finds.forEach((find) => {
        if (Math.hypot(find.x - x, find.y - y) < radius * .72) exposed.add(find);
      });
      if (before !== exposed.size) {
        progress.textContent = `${exposed.size} / ${finds.length} exposed`;
        progress.hidden = false;
        reset.hidden = false;
      }
    }

    const listen = (type, handler) => canvas.addEventListener(type, handler, { signal: events.signal });
    listen('pointerdown', (e) => {
      if (state !== 'unexcavated' || pointer !== null || e.button !== 0) return;
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      previous = position(e);
      scrape(...previous);
      render();
    });
    listen('pointermove', (e) => {
      if (state !== 'unexcavated' || pointer !== e.pointerId) return;
      const [x, y] = position(e);
      const dx = x - previous[0], dy = y - previous[1];
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12));
      for (let i = 1; i <= steps; i++) scrape(previous[0] + dx * i / steps, previous[1] + dy * i / steps);
      previous = [x, y];
      if (exposed.size === finds.length) uncover();
      else render();
    });
    listen('lostpointercapture', (e) => {
      if (e.pointerId !== pointer) return;
      pointer = previous = null;
      if (state === 'unexcavated' && exposed.size === finds.length) uncover();
      else render();
    });

    surface.onResize = render;
    bury();
    refresh();
    render();
    return { destroy() { events.abort(); surface.destroy(); stage.replaceChildren(); } };
  },
};
