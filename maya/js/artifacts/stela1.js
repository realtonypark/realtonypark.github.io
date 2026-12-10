import { clamp, ease, el, fitCanvas, lerp, loop, rng } from '../lib/core.js';

const W = 720, H = 480;
const pieces = [
  { slot: [352, 114], start: [146, 124], turn: -.31, edge: 'M293 155 293 133 288 121 291 96 296 77 311 63 324 53 348 47 377 51 399 62 413 87 415 111 411 146 414 160 391 153 376 161 360 156 351 166 327 154 316 161 305 150Z' },
  { slot: [353, 200], start: [565, 153], turn: .34, edge: 'M293 155 305 150 316 161 327 154 351 166 360 156 376 161 391 153 414 160 410 187 419 209 414 236 398 244 394 237 378 248 359 237 352 246 327 242 307 255 293 248 297 221 291 211Z' },
  { slot: [354, 290], start: [144, 297], turn: .18, edge: 'M293 248 307 255 327 242 352 246 359 237 378 248 394 237 398 244 414 236 411 267 418 293 415 317 400 329 381 323 371 335 352 327 338 331 327 321 307 326 299 318 294 290 298 274Z' },
  { slot: [356, 373], start: [558, 317], turn: -.44, edge: 'M299 318 307 326 327 321 338 331 352 327 371 335 381 323 400 329 415 317 413 353 419 369 415 400 404 423 369 427 350 423 329 425 311 417 296 418 292 394 299 368 295 347Z' },
];
const second = 'M320 419 316 393 319 375 315 354 320 329 316 305 320 288 315 266 321 240 322 208 325 177 332 151 347 143 365 142 379 149 389 176 390 202 385 221 393 249 386 275 390 302 387 323 393 350 388 369 393 389 386 416 373 424 350 419 331 425Z';

function grain(g, x0, y0, w, h, count, rand) {
  const colors = ['#3f33271f', '#4e403431', '#fff4d259', '#ede1bc68'];
  for (let i = 0; i < count; i++) {
    const x = x0 + rand() * w, y = y0 + rand() * h;
    g.fillStyle = colors[i % colors.length];
    g.fillRect(x, y, .45 + rand() * 1.35, .45 + rand() * 1.07);
  }
}

function stone(edge, x, y, height, seed) {
  const img = el('canvas', { width: 172, height });
  const g = img.getContext('2d');
  const shape = new Path2D(edge);
  const random = rng(seed);
  g.translate(-x + img.width / 2, -y + height / 2);

  g.shadowColor = '#2e211a82';
  g.shadowBlur = 7;
  g.shadowOffsetX = 3;
  g.shadowOffsetY = 5;
  g.fillStyle = '#7e6f59';
  g.translate(3, 5);
  g.fill(shape);
  g.translate(-3, -5);
  g.shadowColor = 'transparent';

  g.save();
  g.clip(shape);
  const paint = g.createLinearGradient(x - 68, y - height * .52, x + 62, y + height * .52);
  paint.addColorStop(0, '#e5dcc7');
  paint.addColorStop(.36, '#d7ccb5');
  paint.addColorStop(.79, '#c0b197');
  paint.addColorStop(1, '#a99d85');
  g.fillStyle = paint;
  g.fill(shape);
  for (let i = 0; i < 55; i++) {
    const cx = x - 73 + random() * 145, cy = y - height / 2 + random() * height;
    const r = 2 + random() * 19;
    const fleck = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    fleck.addColorStop(0, i % 3 ? '#efe4c14b' : '#887a6949');
    fleck.addColorStop(1, '#a0927800');
    g.fillStyle = fleck;
    g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }
  g.translate(1.2, 1.8);
  g.strokeStyle = '#fcf1cd98';
  g.lineWidth = 3.5;
  g.stroke(shape);
  g.translate(-2.6, -3.4);
  g.strokeStyle = '#8d7d64a0';
  g.lineWidth = 3;
  g.stroke(shape);
  g.translate(1.4, 1.6);

  grain(g, x - 86, y - height / 2, 172, height, 9500, random);
  for (let i = 0; i < 150; i++) {
    const cx = x - 70 + random() * 140, cy = y - height / 2 + random() * height;
    const r = .5 + random() * 1.55;
    const pit = new Path2D(`M${cx} ${cy - r}l${r * 1.6} ${r * .8} -${r} ${r} -${r * 1.2} 0Z`);
    g.fillStyle = i % 3 ? '#85786168' : '#70615087';
    g.fill(pit);
    g.strokeStyle = '#f1e8c8b0';
    g.lineWidth = .45;
    g.stroke(pit);
  }
  g.restore();
  return img;
}

function plaza() {
  const img = el('canvas', { width: W, height: H });
  const g = img.getContext('2d');
  const rand = rng(1602);
  const earth = g.createLinearGradient(0, 0, W, H);
  earth.addColorStop(0, '#bdb198');
  earth.addColorStop(.5, '#aa997d');
  earth.addColorStop(1, '#948067');
  g.fillStyle = earth;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 76; i++) {
    const x = rand() * W, y = rand() * H, r = 17 + 49 * rand();
    const patch = g.createRadialGradient(x, y, 0, x, y, r);
    patch.addColorStop(0, i % 2 ? '#f8e0b53a' : '#65503b33');
    patch.addColorStop(1, '#a3967a00');
    g.fillStyle = patch;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  grain(g, 0, 0, W, H, 66000, rand);
  for (let i = 0; i < 490; i++) {
    const x = rand() * W, y = rand() * H, r = .4 + rand() ** 2 * 3.6;
    const pebble = new Path2D(`M${x - r} ${y}l${r * .8} -${r * .7} ${r * 1.2} ${r * .3} ${r * .1} ${r * .9} -${r * 1.1} ${r * .34}Z`);
    g.fillStyle = i % 2 ? '#d6c4a399' : '#7868597a';
    g.fill(pebble);
  }
  g.strokeStyle = '#f0e0beb8';
  g.lineWidth = 1;
  g.stroke(new Path2D('M34 64V35h31 M655 35h31v29 M686 415v30h-31 M65 445H34v-30'));
  return img;
}

const styles = `
.a-stela1 { background: var(--paper-2); color: var(--ink); }
.a-stela1 .heading { padding: 1.35rem clamp(1rem, 3vw, 2rem) 1.06rem; }
.a-stela1 .heading h3 { margin: 0; font-size: clamp(1.65rem, 3.5vw, 2.65rem); }
.a-stela1 .plate { display: block; }
.a-stela1 .drawing { position: relative; aspect-ratio: 3/2; overflow: hidden; background: #a5967f; }
.a-stela1 .drawing canvas { position: absolute; inset: 0; }
.a-stela1 .drawing[data-puzzle] canvas { cursor: grab; touch-action: none; }
.a-stela1 .drawing[data-dragging] canvas { cursor: grabbing; }
.a-stela1 .side { display: flex; flex-wrap: wrap; align-items: flex-start; gap: .9rem 1.6rem; padding: .85rem clamp(.85rem, 2vw, 1.25rem); }
.a-stela1 .side > .controls { flex: 0 0 auto; }
.a-stela1 .side > :not(.controls) { flex: 1 1 22rem; margin-top: 0; }
.a-stela1 .side .controls { padding: 0; border: 0; background: transparent; }
.a-stela1 .notes { margin-top: .85rem; }
.a-stela1 .notes:empty { display: none; }
.a-stela1 .notes p { font-size: 1rem; line-height: 1.34; margin: 0 0 .65rem; }
.a-stela1 .notes p:last-child { margin-bottom: 0; }
.a-stela1 .takeaway { color: var(--jade); font-weight: 620; }
.a-stela1 .notes .finding { font: 450 clamp(1.35rem, 2vw, 1.7rem)/1.1 var(--serif-display); }
.a-stela1 .source { color: #605347; font: 400 .7rem/1.5 var(--mono); padding: .65rem 1rem; border-top: 1px solid var(--rule); }
.a-stela1 .controls .btn { min-height: 44px; letter-spacing: .04em; }
.a-stela1 .fit-count { position: absolute; z-index: 1; left: 50%; bottom: 4%; transform: translateX(-50%); color: #30261b; font: 500 .75rem/1.3 var(--mono); font-variant-numeric: tabular-nums; pointer-events: none; }
@media (max-width: 740px) {
  .a-stela1 .plate { grid-template-columns: 1fr; }
}`;

export default {
  id: 'stela1',
  title: 'A stela without a king',
  caption: 'Fit together the fragments of Chan’s Stela 1. Its plain face shows how a farming community took up a form associated with kings as royal power waned.',
  mount(stage, ctx) {
    stage.classList.add('a-stela1');
    const progress = el('span', { class: 'fit-count', hidden: true });
    const drawing = el('div', { class: 'drawing', 'data-puzzle': true }, progress);
    const notes = el('div', { class: 'notes' });
    const assemble = el('button', { class: 'btn maize', type: 'button', onclick: joinAll }, 'Assemble');
    const reset = el('button', { class: 'btn', type: 'button', onclick: resetPuzzle, hidden: true }, 'Reset');
    stage.append(el('style', {}, styles), el('header', { class: 'heading' }, el('h3', {}, this.title)),
      el('div', { class: 'plate' }, drawing, el('div', { class: 'side' }, el('div', { class: 'controls' }, assemble, reset), notes)),
      el('footer', { class: 'source' }, 'SOURCE · Robin, Everyday Life Matters, pp. 79–80, 171–172, fig. 4.4 · Fragment shapes simplified'));

    const background = plaza();
    const other = stone(second, 354, 283, 306, 94);
    const records = pieces.map((piece, i) => ({
      ...piece, path: new Path2D(piece.edge), art: stone(piece.edge, ...piece.slot, 151, 22 + i * 7),
      x: piece.start[0], y: piece.start[1], angle: piece.turn, fitted: false, move: null,
    }));
    const surface = fitCanvas(drawing);
    const { canvas, ctx: g } = surface;
    canvas.setAttribute('role', 'img');
    const events = new AbortController();
    const animation = loop((_, dt) => animate(dt));
    let active = null, finished = false, paused = false;

    function mark(text, x, y) {
      const size = Math.max(14, 11 * W / surface.w);
      g.font = `500 ${size}px "IBM Plex Mono", monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#30261b';
      g.fillText(text, x, y);
    }

    function drawPiece(piece) {
      g.save();
      g.translate(piece.x, piece.y);
      g.rotate(piece.angle);
      g.drawImage(piece.art, -piece.art.width / 2, -piece.art.height / 2);
      g.restore();
    }

    function render() {
      if (!surface.w) return;
      g.save();
      g.scale(surface.w / W, surface.h / H);
      g.drawImage(background, 0, 0);
      if (!finished) {
        for (const piece of records) {
          if (piece.fitted && !piece.move) continue;
          g.fillStyle = active?.piece === piece ? '#654a3880' : '#5e47334d';
          g.fill(piece.path);
          g.strokeStyle = '#fff3d2';
          g.lineWidth = active?.piece === piece ? 3 : 2.5;
          g.setLineDash(active?.piece === piece ? [] : [6, 4]);
          g.stroke(piece.path);
        }
        g.setLineDash([]);
      }
      for (const piece of records) if (piece !== active?.piece) drawPiece(piece);
      if (active) drawPiece(active.piece);
      if (finished) {
        g.drawImage(other, 530, 106, other.width * .72, other.height);
        mark('Stela 1', 354, 452);
        mark('Stela 2', 594, 452);
      }
      g.restore();
    }

    function refresh() {
      const count = records.filter((piece) => piece.fitted).length;
      finished = count === records.length && !records.some((piece) => piece.move);
      progress.textContent = `${count} / ${records.length} fitted`;
      progress.hidden = count === 0 || count === records.length;
      drawing.toggleAttribute('data-puzzle', !finished);
      assemble.hidden = finished;
      assemble.disabled = count === records.length;
      reset.hidden = count === 0;
      if (finished) {
        canvas.setAttribute('aria-label', 'Stela 1 assembled into a plain limestone monument. A second plain stela is drawn beside it, schematically.');
        notes.replaceChildren(el('p', { class: 'finding' }, 'The face is uncarved.'),
          el('p', { class: 'takeaway' }, 'As royal power waned in the Terminal Classic, Chan’s farmers took up a form long associated with kings.'),
          el('p', {}, 'Everaldo Chi and Ciro Hernandez fitted Stela 1. Bernadette Cap’s team identified the second plain stela in the West Plaza in 2006.'));
        ctx.announce('Stela 1 assembled. Its face is uncarved. A second plain stela was identified in Chan’s West Plaza.');
      } else {
        canvas.setAttribute('aria-label', 'Schematic puzzle with four limestone fragments scattered around a monument outline on the Central Plaza surface.');
        notes.replaceChildren();
      }
    }

    function moveTo(piece, [x, y], angle, duration) {
      if (ctx.reducedMotion) {
        Object.assign(piece, { x, y, angle, move: null });
        return;
      }
      piece.move = { x0: piece.x, y0: piece.y, angle0: piece.angle, x, y, angle, age: 0, duration };
      if (!paused) animation.start();
    }

    function animate(dt) {
      for (const piece of records) {
        if (!piece.move) continue;
        const move = piece.move;
        move.age += dt;
        const t = clamp(move.age / move.duration);
        const f = ease.out(t);
        piece.x = lerp(move.x0, move.x, f);
        piece.y = lerp(move.y0, move.y, f);
        piece.angle = lerp(move.angle0, move.angle, f);
        if (t === 1) piece.move = null;
      }
      if (!records.some((piece) => piece.move)) {
        animation.stop();
        refresh();
      }
      render();
    }

    function joinAll() {
      const buttonHadFocus = document.activeElement === assemble;
      active = null;
      drawing.removeAttribute('data-dragging');
      records.forEach((piece, i) => {
        if (!piece.fitted) {
          piece.fitted = true;
          moveTo(piece, piece.slot, 0, .43 + .085 * i);
        }
      });
      refresh();
      if (buttonHadFocus) reset.focus({ preventScroll: true });
      render();
    }

    function resetPuzzle() {
      animation.stop();
      active = null;
      drawing.removeAttribute('data-dragging');
      records.forEach((piece) => Object.assign(piece, { x: piece.start[0], y: piece.start[1], angle: piece.turn, fitted: false, move: null }));
      refresh();
      render();
      assemble.focus();
      ctx.announce('Fragments are back in the plaza.');
    }

    function position(e) {
      const bounds = canvas.getBoundingClientRect();
      return [(e.clientX - bounds.left) * W / bounds.width, (e.clientY - bounds.top) * H / bounds.height];
    }

    const listen = (type, handler) => canvas.addEventListener(type, handler, { signal: events.signal });
    listen('pointerdown', (e) => {
      if (active || finished || e.button !== 0) return;
      const [x, y] = position(e);
      const piece = [...records].reverse().find((candidate) => {
        if (candidate.fitted || candidate.move) return false;
        const dx = x - candidate.x, dy = y - candidate.y, angle = candidate.angle;
        const u = dx * Math.cos(angle) + dy * Math.sin(angle);
        const v = dy * Math.cos(angle) - dx * Math.sin(angle);
        return Math.abs(u) <= 74 && Math.abs(v) <= 61;
      });
      if (!piece) return;
      canvas.setPointerCapture(e.pointerId);
      active = { pointer: e.pointerId, piece, dx: piece.x - x, dy: piece.y - y };
      drawing.setAttribute('data-dragging', '');
      render();
    });
    listen('pointermove', (e) => {
      if (active?.pointer !== e.pointerId) return;
      const [x, y] = position(e);
      active.piece.x = clamp(x + active.dx, 41, W - 41);
      active.piece.y = clamp(y + active.dy, 39, H - 39);
      render();
    });
    function drop(e, cancelled = false) {
      if (active?.pointer !== e.pointerId) return;
      const { piece } = active;
      active = null;
      drawing.removeAttribute('data-dragging');
      const [x, y] = piece.slot;
      if (!cancelled && Math.hypot(piece.x - x, piece.y - y) < 52) {
        piece.fitted = true;
        moveTo(piece, piece.slot, 0, .24);
        const count = records.filter((p) => p.fitted).length;
        if (count < records.length) ctx.announce(`Fragment fitted. ${count} of 4.`);
        refresh();
      } else {
        moveTo(piece, piece.start, piece.turn, .32);
      }
      render();
    }
    listen('pointerup', drop);
    listen('lostpointercapture', (e) => drop(e, true));

    surface.onResize = render;
    refresh();
    render();
    return {
      pause() { paused = true; animation.stop(); },
      resume() { paused = false; if (records.some((piece) => piece.move)) animation.start(); },
      destroy() { animation.stop(); events.abort(); surface.destroy(); stage.replaceChildren(); },
    };
  },
};
