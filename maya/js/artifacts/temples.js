// "How tall is power?" Five temple elevations on one baseline at true scale, then the flip:
// what Chan's farmers actually built (terraces and house platforms, Robin p. 102).
// Heights and counts are measured and sourced. Widths, tier shapes and doorways are schematic and say so.
import { el, svg as S, ease, clamp, lerp, rng } from '../lib/core.js';

const CSS = `
.a-temples { color: var(--ink); }
.a-temples .t-body { padding: 1.05rem 1.1rem .1rem; }
.a-temples .t-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .6rem 1.4rem; margin-bottom: .55rem; }
.a-temples .t-q { margin: 0; font: 420 clamp(1.5rem, 3.6vw, 2.2rem)/1.05 var(--serif-display); letter-spacing: -.012em; font-variation-settings: 'SOFT' 60; }
.a-temples .t-tabs { display: flex; gap: .35rem; flex-wrap: wrap; }
.a-temples .t-plot { position: relative; }
.a-temples .t-plot svg { width: 100%; height: auto; overflow: visible; touch-action: pan-y; }
.a-temples svg .lab { font: 500 11px var(--mono); letter-spacing: .08em; fill: var(--ink-2); }
.a-temples svg .lab.dim { fill: var(--ink-3); }
.a-temples svg .lab.hot { fill: var(--ink); }
.a-temples svg .num { font: 500 12px var(--mono); fill: var(--ink); font-variant-numeric: tabular-nums; letter-spacing: .02em; }
.a-temples svg .mult { font: 600 11px var(--mono); letter-spacing: .04em; fill: var(--cochineal); }
.a-temples svg .halo { paint-order: stroke; stroke: var(--paper-2); stroke-width: 4px; stroke-linejoin: round; }
.a-temples svg .sub { font: italic 400 12.5px var(--serif); fill: var(--ink-3); }
.a-temples svg .big { font: 420 30px var(--serif-display); fill: var(--ink); font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
.a-temples svg .tag { text-transform: none; position: static; transform: none; background: none; box-shadow: none; padding: 0; font: 600 12px var(--mono); fill: var(--paper); font-variant-numeric: tabular-nums; }
.a-temples .tt { cursor: pointer; }
.a-temples .tt:focus-visible { outline: none; }
.a-temples .t-note { margin: .5rem 0 0; max-width: 47rem; font: italic 400 1.04rem/1.45 var(--serif); color: var(--ink-2); }
.a-temples .t-note b { font-style: normal; font-weight: 620; color: var(--ink); }
.a-temples .t-source { margin: .6rem 0 .9rem; font: 500 .7rem/1.45 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ink-3); }
.a-temples .t-chips { display: flex; flex-wrap: wrap; gap: .4rem; }
.a-temples .t-chip { text-transform: none; letter-spacing: .02em; display: inline-flex; gap: .5em; align-items: baseline; }
.a-temples .t-chip i { font-style: normal; font-variant-numeric: tabular-nums; opacity: .7; }
.a-temples .t-chip.unseen { border-style: dashed; color: var(--ink-3); background: transparent; }
.a-temples .t-chip.unseen:hover { color: var(--ink); }
.a-temples .t-chip[aria-pressed='true'] i { opacity: .85; }
@media (max-width: 640px) {
  .a-temples .t-body { padding: .9rem .8rem .1rem; }
}
`;

// Heights are from Robin pp. 94, 112–113. Tiers are [half-width fraction, top height in m]; bays are [centre, half-width] fractions.
// Everything except `h` is a drawing decision, not a finding.
const TEMPLES = [
  { id: 'chan', name: 'Chan', alt: 'Chan, east temple of the E-Group', sub: 'E-Group, east', h: 5.6, wf: .8,
    tiers: [[1, 1.8], [.84, 3.4], [.68, 4.3]], bays: [[-.46, .13], [0, .13], [.46, .13]], apex: .59 },
  { id: 'buenavista', name: 'Buenavista', alt: 'Buenavista', sub: 'Belize Valley', h: 24, wf: .96,
    tiers: [[1, 5], [.9, 10], [.76, 15.5], [.62, 19.5], [.34, 24]], door: [4, .22], apex: .34 },
  { id: 'cahalpech', name: 'Cahal Pech', alt: 'Cahal Pech', sub: 'Belize Valley', h: 24, wf: 1,
    tiers: [[1, 6], [.93, 9], [.68, 15.5], [.62, 17.5]], bays: [[-.36, .13, 21.5], [0, .17, 24], [.36, .13, 21.5]], apex: .17 },
  { id: 'castillo', name: 'El Castillo', alt: 'El Castillo, Xunantunich', sub: 'Xunantunich', h: 43, wf: 1,
    tiers: [[1, 10], [.9, 19], [.76, 28], [.58, 34], [.36, 38.5], [.18, 43]], door: [4, .2], apex: .18 },
  { id: 'tikal4', name: 'Temple IV', alt: 'Temple IV, Tikal', sub: 'Tikal', h: 60, wf: .86,
    tiers: [[1, 14], [.88, 28], [.74, 40], [.52, 46], [.4, 52], [.26, 56], [.14, 60]], door: [4, .2], apex: .14 },
];
const CHAN_H = 5.6, PERSON = 1.6;
const fmtH = (v) => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
const fmtN = (v) => Math.round(v).toLocaleString('en-US');
let uid = 0;

// A standing figure, normalised to height 1 (feet at y = 0). Left half is listed; the right half mirrors it.
const HALF = [[-.024, .868], [-.09, .842], [-.116, .8], [-.124, .52], [-.104, .5], [-.088, .64], [-.084, .68], [-.1, .42], [-.058, .37], [-.054, .02], [-.05, 0], [-.006, 0], [-.006, .33]];
function person(parent, x, base, s, cls = '') {
  const pts = [...HALF, ...HALF.map(([px, py]) => [-px, py]).reverse()];
  parent.append(
    S('path', { class: cls, fill: 'var(--ink)', d: 'M' + pts.map(([px, py]) => `${(x + px * s).toFixed(2)} ${(base - py * s).toFixed(2)}`).join('L') + 'Z' }),
    S('circle', { class: cls, fill: 'var(--ink)', cx: x, cy: base - .935 * s, r: .062 * s }),
  );
}

export default {
  id: 'temples',
  title: 'How tall is power?',
  caption: 'Raise five temples one by one, all on one baseline at one scale, then flip the question: what did Chan’s farmers build? Heights are measured; widths and shapes are schematic.',
  mount(stage, ctx) {
    if (!document.getElementById('a-temples-css')) document.head.append(el('style', { id: 'a-temples-css' }, CSS));
    stage.classList.add('a-temples');
    const reduced = ctx.reducedMotion;
    const P = `t${++uid}-`;
    let view = 1, sel = 0, reading = CHAN_H, units = false, played = false;
    const revealed = new Set(reduced ? [0, 1, 2, 3, 4] : [0]);
    let refs = null, cancels = new Set(), ro, raf = 0;

    // ---------- DOM ----------
    const q = el('p', { class: 't-q' }, 'How tall is power?');
    const tabs = [1, 2].map((v) => el('button', { class: 'btn', type: 'button', onclick: () => setView(v) }, v === 1 ? 'Height' : 'Effort'));
    const head = el('div', { class: 't-head' }, q, el('div', { class: 't-tabs', role: 'group', 'aria-label': 'View' }, tabs));
    const plot = el('div', { class: 't-plot' });
    const note = el('p', { class: 't-note' });
    const source = el('p', { class: 't-source' });
    const body = el('div', { class: 't-body' }, head, plot, note, source);
    stage.append(body);

    const chips = TEMPLES.map((t, i) => el('button', { class: 'btn t-chip', type: 'button', onclick: () => pick(i) },
      el('span', {}, t.name), el('i', {}, t.h + ' m')));
    const unitBtn = el('button', { class: 'btn', type: 'button', 'aria-pressed': 'false', onclick: () => { units = !units; syncUnits(); } }, 'Chan units');
    const replayBtn = el('button', { class: 'btn', type: 'button', onclick: () => { played = false; renderEffort(); } }, 'Replay');
    const bar1 = el('div', { class: 't-chips' }, chips, unitBtn);
    const controls = el('div', { class: 'controls a-temples' }, bar1, replayBtn);
    ctx.frame.append(controls);

    // ---------- helpers ----------
    const tween = (dur, fn, done) => {
      if (reduced || dur <= 0) { fn(1); done?.(); return () => {}; }
      let t0 = 0, id = 0, dead = false;
      const cancel = () => { dead = true; cancelAnimationFrame(id); cancels.delete(finish); };
      const finish = () => { if (dead) return; cancel(); fn(1); done?.(); }; // jump to the end state
      const step = (now) => {
        if (dead) return;
        t0 ||= now;
        const p = clamp((now - t0) / dur);
        fn(p);
        if (p < 1) id = requestAnimationFrame(step); else { cancels.delete(finish); done?.(); }
      };
      id = requestAnimationFrame(step);
      cancels.add(finish);
      return cancel;
    };
    // Settle every running animation at its end state, so a paused figure is never left half-raised.
    const stopAll = () => { [...cancels].forEach((finish) => finish()); };

    function defs(svg, W, H) {
      const d = S('defs');
      d.append(
        S('linearGradient', { id: P + 'lit', x1: 0, x2: 1, y1: 0, y2: 0 }, S('stop', { offset: 0, 'stop-color': '#f8f2e4' }), S('stop', { offset: 1, 'stop-color': '#e2d7bd' })),
        S('linearGradient', { id: P + 'ao', x1: 0, x2: 0, y1: 0, y2: 1 }, S('stop', { offset: 0, 'stop-color': '#4a3520', 'stop-opacity': 0 }), S('stop', { offset: 1, 'stop-color': '#4a3520', 'stop-opacity': .2 })),
        S('linearGradient', { id: P + 'fade', x1: 0, x2: 1, y1: 0, y2: 0 }, S('stop', { offset: .35, 'stop-color': '#fff', 'stop-opacity': 0 }), S('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 1 })),
        S('mask', { id: P + 'rside', maskContentUnits: 'objectBoundingBox' }, S('rect', { x: 0, y: 0, width: 1, height: 1, fill: `url(#${P}fade)` })),
        S('linearGradient', { id: P + 'rule', x1: 0, x2: 1, y1: 0, y2: 0 }, S('stop', { offset: 0, 'stop-color': '#c9b27a' }), S('stop', { offset: .5, 'stop-color': '#e6d3a0' }), S('stop', { offset: 1, 'stop-color': '#d6c18b' })),
        S('pattern', { id: P + 'hatch', width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(38)' }, S('path', { d: 'M0 0V4', stroke: '#3a2d1f', 'stroke-width': .6, opacity: .55 })),
        S('filter', { id: P + 'grain', x: 0, y: 0, width: 1, height: 1 },
          S('feTurbulence', { type: 'fractalNoise', baseFrequency: .9, numOctaves: 2, seed: 4, result: 'n' }),
          S('feColorMatrix', { in: 'n', values: '0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .13  0 0 0 .55 -.17' })),
        S('filter', { id: P + 'blur', x: '-30%', y: '-200%', width: '160%', height: '500%' }, S('feGaussianBlur', { stdDeviation: 3.2 })),
      );
      svg.append(d);
      return d;
    }

    // One temple elevation. Returns { g, apexX, apexY, topW }. `idp` keeps clip ids unique (main plot vs. inset).
    function drawTemple(parent, d, t, cx, hw, k, base, idp, { labels = true } = {}) {
      const g = S('g');
      const polys = [];
      let y0 = 0;
      const union = { L: [], R: [] };
      t.tiers.forEach(([w, y]) => {
        const bw = w * hw, tw = bw * .978;
        polys.push(`M${cx - bw} ${base - y0 * k}L${cx - tw} ${base - y * k}H${cx + tw}L${cx + bw} ${base - y0 * k}Z`);
        union.L.push([cx - bw, base - y0 * k], [cx - tw, base - y * k]);
        union.R.unshift([[cx + tw, base - y * k], [cx + bw, base - y0 * k]]);
        y0 = y;
      });
      const u = 'M' + [...union.L, ...union.R.flat()].map((p) => p.join(' ')).join('L') + 'Z';
      const bayPolys = (t.bays || []).map(([c, w, tp]) => {
        const x = cx + c * hw, bw = w * hw, top = tp || t.h;
        return `M${x - bw} ${base - y0 * k}V${base - top * k}H${x + bw}V${base - y0 * k}Z`;
      });
      const allU = u + bayPolys.join('');
      const clipId = `${P}${idp}u`;
      d.append(S('clipPath', { id: clipId }, S('path', { d: allU })));
      // contact shadow
      g.append(S('ellipse', { cx, cy: base + 1, rx: hw * 1.06, ry: 3.2, fill: '#2a1d10', opacity: .28, filter: `url(#${P}blur)` }));
      const faces = S('g');
      polys.concat(bayPolys).forEach((p) => faces.append(
        S('path', { d: p, fill: `url(#${P}lit)` }), S('path', { d: p, fill: `url(#${P}ao)` }),
        S('path', { d: p, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1, 'stroke-linejoin': 'round', opacity: .8 })));
      g.append(faces);
      const tex = S('g', { 'clip-path': `url(#${clipId})` });
      tex.append(S('rect', { x: cx - hw - 2, y: base - t.h * k - 2, width: hw * 2 + 4, height: t.h * k + 4, filter: `url(#${P}grain)` }));
      let courses = '';
      const cr2 = rng(idp.length * 7 + Math.round(t.h));
      for (let y = base - 3; y > base - t.h * k; y -= 3.4 + cr2() * 3.6) courses += `M${cx - hw} ${y.toFixed(1)}H${cx + hw}`;
      tex.append(S('path', { d: courses, stroke: 'var(--ink)', 'stroke-width': .5, opacity: .17, fill: 'none' }));
      const hatchR = S('rect', { x: cx - hw * .1, y: base - t.h * k - 2, width: hw * 1.12, height: t.h * k + 4, fill: `url(#${P}hatch)`, opacity: .55 });
      hatchR.setAttribute('mask', `url(#${P}rside)`);
      tex.append(hatchR);
      g.append(tex);
      if (t.door) {
        const [ti, dw] = t.door, ty0 = ti ? t.tiers[ti - 1][1] : 0, ty1 = t.tiers[ti][1], w = t.tiers[ti][0] * hw * dw;
        g.append(S('path', { d: `M${cx - w} ${base - ty0 * k}V${base - (ty0 + (ty1 - ty0) * .5) * k}Q${cx} ${base - (ty0 + (ty1 - ty0) * .66) * k} ${cx + w} ${base - (ty0 + (ty1 - ty0) * .5) * k}V${base - ty0 * k}Z`, fill: 'var(--ink)', opacity: .8 }));
      }
      g.append(S('path', { d: allU, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }));
      parent.append(g);
      return { g, apexX: cx - t.apex * hw, apexY: base - t.h * k };
    }

    // ---------- view 1: heights ----------
    function renderHeights() {
      stopAll();
      const W = Math.max(280, plot.clientWidth || 640);
      const narrow = W < 640;
      const H = narrow ? 480 : clamp(Math.round(W * .5), 430, 580);
      const padT = 26, labelH = narrow ? 62 : 68, base = H - labelH;
      const k = (base - padT - 18) / 62;
      const rulerW = narrow ? 34 : 42, rx = 6, rr = rx + rulerW;
      const x0 = rr + 12, x1 = W - 10;
      const wts = narrow ? [.4, .75, 1, 1.05, 1.35, 1.25] : [.5, .8, 1.05, 1.15, 1.45, 1.35];
      const unit = (x1 - x0) / wts.reduce((a, b) => a + b);
      const slots = []; let acc = x0;
      wts.forEach((w) => { slots.push({ x: acc, w: w * unit, c: acc + w * unit / 2 }); acc += w * unit; });

      const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img',
        'aria-label': 'Elevations of five temples on one baseline at true scale: Chan 5.6 metres, Buenavista 24, Cahal Pech 24, Xunantunich El Castillo 43, Tikal Temple IV 60. A 1.6 metre person and a metre ruler give the scale.' });
      const d = defs(svg, W, H);
      const rnd = rng(11);

      // sky grid every 10 m
      const grid = S('g', { stroke: 'var(--rule)', 'stroke-width': 1, 'stroke-dasharray': '2 5', opacity: .9 });
      for (let m = 10; m <= 60; m += 10) grid.append(S('path', { d: `M${rr} ${base - m * k}H${x1}` }));
      svg.append(grid);

      // Chan-unit rungs (toggle)
      const rungs = S('g', { opacity: units ? 1 : 0, style: 'transition: opacity .35s var(--ease)' });
      for (let n = 1; n * CHAN_H <= 60.5; n++) {
        const y = base - n * CHAN_H * k;
        rungs.append(S('path', { d: `M${rr} ${y}H${x1 - 22}`, stroke: 'var(--cochineal)', 'stroke-width': 1, 'stroke-dasharray': '6 4', opacity: .55 }),
          S('text', { class: 'lab', x: x1, y: y + 4, 'text-anchor': 'end', fill: 'var(--cochineal)', style: 'fill: var(--cochineal)' }, '×' + n));
      }
      svg.append(rungs);

      // ground
      const gr = S('g');
      let dd = '';
      for (let x = rr + 4; x < x1; x += 5 + rnd() * 3) { const l = 4 + rnd() * 9; dd += `M${x.toFixed(1)} ${base + 3}l-${(l * .6).toFixed(1)} ${l.toFixed(1)}`; }
      gr.append(S('path', { d: dd, stroke: 'var(--soil-2)', 'stroke-width': .7, opacity: .4, fill: 'none' }),
        S('path', { d: `M${rr} ${base}H${x1}`, stroke: 'var(--ink)', 'stroke-width': 1.8 }));
      svg.append(gr);

      const proj = S('path', { stroke: 'var(--ink-3)', 'stroke-width': 1, 'stroke-dasharray': '3 4', fill: 'none' });
      svg.append(proj);
      // temples
      const items = TEMPLES.map((t, i) => {
        const s = slots[i + 1];
        const hw = Math.min(s.w / 2 * (narrow ? 1.02 : .94) * t.wf, t.h * k * 1.5);
        const wrap = S('g', { class: 'tt', tabindex: -1, 'data-i': i });
        const body = S('g');
        const cid = P + 'reveal' + i;
        const cr = S('rect', { x: s.x - 20, width: s.w + 40, y: base, height: 0 });
        d.append(S('clipPath', { id: cid }, cr));
        body.setAttribute('clip-path', `url(#${cid})`);
        const dr = drawTemple(body, d, t, s.c, hw, k, base, 'm' + i);
        // a forgiving hit area
        const hit = S('rect', { x: s.c - Math.max(hw, 14), y: dr.apexY - 18, width: Math.max(hw, 14) * 2, height: base - dr.apexY + 18, fill: 'transparent' });
        wrap.append(body, hit);
        // labels
        const lab = S('g', { opacity: 0, style: 'transition: opacity .5s var(--ease)' });
        if (i) lab.append( // Chan's height lives in the inset, clear of the ruler tag
          S('text', { class: 'num', x: s.c, y: dr.apexY - 9, 'text-anchor': 'middle' }, fmtH(t.h) + ' m'),
          S('path', { d: `M${s.c} ${dr.apexY - 6}V${dr.apexY - 2}`, stroke: 'var(--ink-3)', 'stroke-width': 1 }));
        const row = narrow && i % 2 ? 15 : 0;
        const nm = S('text', { class: 'lab', x: s.c, y: base + 20 + row, 'text-anchor': 'middle' }, t.name.toUpperCase());
        lab.append(nm);
        if (!narrow) lab.append(S('text', { class: 'sub', x: s.c, y: base + 37, 'text-anchor': 'middle' }, t.sub));
        if (narrow && row) lab.append(S('path', { d: `M${s.c} ${base + 4}V${base + 9}`, stroke: 'var(--ink-3)', 'stroke-width': 1 }));
        wrap.append(lab);
        wrap.addEventListener('click', () => pick(i));
        svg.append(wrap);
        return { t, cr, lab, nm, apexX: dr.apexX, apexY: dr.apexY, cx: s.c, hw };
      });

      // ruler (drawn after temples so its edge sits on top)
      const ruler = S('g');
      ruler.append(S('rect', { x: rx, y: base - 62 * k - 6, width: rulerW, height: 62 * k + 6, fill: `url(#${P}rule)`, stroke: 'var(--ink)', 'stroke-width': 1, rx: 2 }));
      let tk = '';
      for (let m = 0; m <= 62; m++) { const len = m % 10 === 0 ? 15 : m % 5 === 0 ? 10 : 5; tk += `M${rr} ${base - m * k}h-${len}`; }
      ruler.append(S('path', { d: tk, stroke: 'var(--ink)', 'stroke-width': 1 }));
      for (let m = 10; m <= 60; m += 10) ruler.append(S('text', { class: 'num', x: rx + 5, y: base - m * k + 4, style: 'font-size:11px' }, m));
      ruler.append(S('text', { class: 'lab dim', x: rx + 5, y: base - 62 * k - 12 }, 'METRES'));
      svg.append(ruler);

      // person + inset
      const pc = slots[0].c + (narrow ? 4 : 8);
      const pg = S('g'); person(pg, pc, base, PERSON * k);
      svg.append(pg);

      const z = 3, kz = k * z, chan = items[0];
      const hwz = chan.hw * z, pad = 12, pw = 0.3 * PERSON * kz, bw = pad + pw + 20 + hwz * 2 + pad;
      const bh = CHAN_H * kz + 58, bx = x0, byB = base - 28 * k, byT = byB - bh;
      const inset = S('g');
      const bx2 = Math.min(bx, W - bw - 8);
      proj.setAttribute('d', `M${chan.cx - chan.hw} ${base - CHAN_H * k - 2}L${bx2} ${byB}M${chan.cx + chan.hw} ${base - CHAN_H * k - 2}L${bx2 + bw} ${byB}`);
      inset.append(
        S('rect', { x: bx2, y: byT, width: bw, height: bh, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 1, rx: 2 }),
        S('path', { d: `M${bx2 + 6} ${byB - 26}H${bx2 + bw - 6}`, stroke: 'var(--ink)', 'stroke-width': 1.4 }));
      const ib = byB - 26;
      person(inset, bx2 + pad + pw / 2 + 4, ib, PERSON * kz);
      inset.append(S('text', { class: 'lab dim', x: bx2 + pad + pw / 2 + 4, y: ib + 11, 'text-anchor': 'middle' }, '1.6'));
      drawTemple(inset, d, TEMPLES[0], bx2 + pad + pw + 20 + hwz, hwz, kz, ib, 'z');
      inset.append(S('text', { class: 'lab dim', x: bx2 + bw - pad, y: ib + 11, 'text-anchor': 'end' }, '5.6 m'));
      svg.append(inset);

      // reading: ruler tag + hairline to the selected apex
      const rd = S('g', { 'pointer-events': 'none' });
      const line = S('path', { stroke: 'var(--cochineal)', 'stroke-width': 1.3, 'stroke-dasharray': '5 4', fill: 'none' });
      const tagBg = S('path', { d: `M${rr - 2} 0l8 -10h42a3 3 0 0 1 3 3v14a3 3 0 0 1 -3 3h-42z`, fill: 'var(--cochineal)' });
      const tagTx = S('text', { class: 'tag', x: rr + 12, y: 4 }, '');
      const mult = S('text', { class: 'mult halo', 'text-anchor': 'end', y: -6 }, '');
      rd.append(line, tagBg, tagTx, mult);
      svg.append(rd);

      refs = { W, H, base, k, items, rd, line, tagTx, mult, rungs, narrow, rr };
      plot.replaceChildren(svg);
      // state
      items.forEach((it, i) => { if (revealed.has(i)) { it.cr.setAttribute('y', padT - 12); it.cr.setAttribute('height', base - padT + 14); it.lab.setAttribute('opacity', 1); } });
      placeReading(reading, sel);
      syncSel();
    }

    function placeReading(v, i) {
      const r = refs, it = r.items[i];
      const y = r.base - v * r.k;
      r.rd.setAttribute('transform', `translate(0 ${y})`);
      r.line.setAttribute('d', `M${r.rr + 54} 0H${it.apexX - 3}`);
      r.tagTx.textContent = fmtH(v) + ' m';
      r.mult.setAttribute('x', it.apexX - (r.narrow ? 6 : 12));
      r.mult.setAttribute('y', r.narrow ? 18 : -6);
      r.mult.textContent = i === 0 ? '' : `${(TEMPLES[i].h / CHAN_H).toFixed(1)}× Chan`;
    }

    function syncSel() {
      if (!refs || view !== 1) return;
      refs.items.forEach((it, i) => {
        it.nm.setAttribute('class', 'lab' + (i === sel ? ' hot' : ' dim'));
        it.nm.style.fontWeight = i === sel ? 600 : 500;
      });
      chips.forEach((c, i) => {
        c.title = revealed.has(i) ? '' : 'Raise ' + TEMPLES[i].name;
        c.setAttribute('aria-pressed', String(i === sel && revealed.has(i)));
        c.classList.toggle('unseen', !revealed.has(i));
        c.setAttribute('aria-label', (revealed.has(i) ? '' : 'Raise ') + TEMPLES[i].alt + ', ' + TEMPLES[i].h + ' metres');
      });
    }

    function pick(i) {
      if (view !== 1) setView(1);
      const was = revealed.has(i);
      if (!was) { revealed.add(i); rise(i); }
      select(i);
      if (!was) ctx.announce(`${TEMPLES[i].alt}, ${TEMPLES[i].h} metres, ${(TEMPLES[i].h / CHAN_H).toFixed(1)} times the height of Chan’s tallest temple.`);
    }
    function rise(i) {
      const r = refs, it = r.items[i], full = r.base - 14;
      const dur = 650 + 900 * (it.t.h / 60);
      tween(dur, (p) => {
        const e = ease.inOut(p), h = e * (r.base - 14 + 14);
        it.cr.setAttribute('y', r.base - h); it.cr.setAttribute('height', h + 2);
        if (p > .8) it.lab.setAttribute('opacity', 1);
      }, () => it.lab.setAttribute('opacity', 1));
    }
    let cancelSelect = () => {};
    function select(i) {
      cancelSelect(); // a newer pick replaces the one still gliding
      const from = reading, to = TEMPLES[i].h;
      sel = i;
      if (refs) {
        const r = refs;
        r.line.setAttribute('d', `M${r.rr + 54} 0H${r.items[i].apexX - 3}`);
        cancelSelect = tween(from === to ? 0 : 520 + Math.abs(to - from) * 14, (p) => {
          const v = lerp(from, to, ease.inOut(p));
          reading = v; placeReading(v, i);
        });
      }
      syncSel();
    }
    function syncUnits() {
      unitBtn.setAttribute('aria-pressed', String(units));
      refs?.rungs.setAttribute('opacity', units ? 1 : 0);
      if (units) ctx.announce('Rungs every 5.6 metres, the height of Chan’s tallest temple. Tikal’s Temple IV reaches the tenth and a bit.');
    }

    // ---------- view 2: what the farmers built ----------
    function renderEffort() {
      stopAll();
      const W = Math.max(280, plot.clientWidth || 640);
      const narrow = W < 640;
      const rnd = rng(23);
      const ks = narrow ? 62 : clamp(Math.round(W * .088), 78, 106);
      const aTop = 14, aBase = aTop + ks * 3.5 + 8, aW = narrow ? W : Math.round(W * .47);
      const gap = 24, bx = narrow ? 0 : aW + gap, bW = narrow ? W : W - bx;
      const by = narrow ? aBase + 56 : 0;
      const c = narrow ? 7 : 9;
      const cols = Math.floor((bW - 4) / c);
      const rowsT = Math.ceil(1223 / cols), rowsM = Math.ceil(562 / cols);
      const bHead = 32, tY = by + bHead, mY = tY + rowsT * c + 62;
      const bEnd = mY + 4 + rowsM * c + 16;
      const cY = Math.max(aBase + 60, bEnd) + 26;
      const H = cY + 138;

      const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img',
        'aria-label': 'At Chan, house platforms average 0.55 metres high and terrace walls 0.90 metres, drawn at true scale beside a 1.6 metre person. The survey counted 1,223 terraces against 562 mounds in 3.2 square kilometres. A terrace ran 53 to 85 metres in length, about as long as Tikal’s Temple IV is tall.' });
      const d = defs(svg, W, H);

      // ---- panel A: sections at true scale
      const rW = 30, rL = 4;
      const ruler = S('g');
      ruler.append(S('rect', { x: rL, y: aBase - 3.5 * ks, width: rW, height: 3.5 * ks + 2, fill: `url(#${P}rule)`, stroke: 'var(--ink)', rx: 2 }));
      let tk = '';
      for (let m = 0; m <= 3.5001; m += .1) { const i = Math.round(m * 10), len = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 4; tk += `M${rL + rW} ${aBase - m * ks}h-${len}`; }
      ruler.append(S('path', { d: tk, stroke: 'var(--ink)', 'stroke-width': 1 }));
      [1, 2, 3].forEach((m) => ruler.append(S('text', { class: 'num', x: rL + 4, y: aBase - m * ks + 4 }, m)));
      svg.append(ruler);

      const hx = narrow ? rL + rW + 30 : rL + rW + 40;
      const houseX = hx + (narrow ? 30 : 34);
      const availA = (narrow ? W - 20 : aW - 6) - houseX - (narrow ? 20 : 34);
      const houseW = Math.min(130, Math.round(availA * (narrow ? .4 : .46))), terrX = houseX + houseW + (narrow ? 20 : 34), terrW = Math.min(150, availA - houseW);
      const aR = Math.min(aW, terrX + terrW + 14);
      // ground
      let gd = '';
      for (let x = rL + rW + 8; x < aR; x += 5 + rnd() * 3) { const l = 4 + rnd() * 8; gd += `M${x.toFixed(1)} ${aBase + 3}l-${(l * .6).toFixed(1)} ${l.toFixed(1)}`; }
      svg.append(S('path', { d: gd, stroke: 'var(--soil-2)', 'stroke-width': .7, opacity: .4, fill: 'none' }));

      const stones = (parent, x, y, w, h, rows, seed) => {
        const r = rng(seed), rh = h / rows;
        for (let ro = 0; ro < rows; ro++) {
          let xx = x + (ro % 2 ? -r() * 12 : 0);
          while (xx < x + w) {
            const sw = ks * (.26 + r() * .26), x2 = Math.min(x + w, xx + sw), sx = Math.max(x, xx);
            if (x2 - sx > 4) {
              const tone = 238 - Math.round(r() * 22);
              parent.append(S('rect', { x: sx + .6, y: y + ro * rh + .6, width: x2 - sx - 1.2, height: rh - 1.2, rx: 2.4, fill: `rgb(${tone},${tone - 7},${tone - 28})`, stroke: 'var(--ink)', 'stroke-width': .8, opacity: .98 }));
            }
            xx += sw;
          }
        }
      };
      const shadow = (cx, w) => svg.append(S('ellipse', { cx, cy: aBase + 1, rx: w, ry: 3.4, fill: '#2a1d10', opacity: .28, filter: `url(#${P}blur)` }));
      const ghostTop = (x, w, m, txt, anchor = 'end', dx = 0) => {
        const y = aBase - m * ks;
        svg.append(S('path', { d: `M${x} ${y}H${x + w}`, stroke: 'var(--ink-3)', 'stroke-width': 1, 'stroke-dasharray': '2 4' }),
          S('text', { class: 'lab dim', x: anchor === 'end' ? x + w : x + dx, y: y - 6, 'text-anchor': anchor }, txt));
      };

      // person
      shadow(hx, 14); person(svg, hx, aBase, PERSON * ks);
      svg.append(S('text', { class: 'lab dim', x: hx, y: aBase - PERSON * ks - 9, 'text-anchor': 'middle' }, '1.6 m'));

      // house platform: 0.55 m, with a ghost of its thatched superstructure
      shadow(houseX + houseW / 2, houseW / 2);
      const hg = S('g'); stones(hg, houseX, aBase - .55 * ks, houseW, .55 * ks, 3, 5);
      svg.append(hg);
      const roofId = P + 'roof';
      d.append(S('linearGradient', { id: roofId + 'g', gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: aBase - .55 * ks, y2: aBase - 2.5 * ks },
        S('stop', { offset: 0, 'stop-color': '#fff' }), S('stop', { offset: 1, 'stop-color': '#000' })),
        S('mask', { id: roofId }, S('rect', { x: 0, y: 0, width: W, height: H, fill: `url(#${roofId}g)` })));
      const wy = aBase - .55 * ks, rx0 = houseX + 8, rx1 = houseX + houseW - 8;
      svg.append(S('path', { d: `M${rx0} ${wy}V${wy - 1.0 * ks}L${houseX + houseW / 2} ${wy - 2.05 * ks}L${rx1} ${wy - 1.0 * ks}V${wy}M${rx0 - 8} ${wy - .95 * ks}H${rx1 + 8}`, fill: 'none', stroke: 'var(--ink-2)', 'stroke-width': 1.2, 'stroke-dasharray': '3 4', mask: `url(#${roofId})` }));
      svg.append(S('path', { d: `M${houseX} ${aBase - .55 * ks}H${houseX + houseW}`, stroke: 'var(--ink)', 'stroke-width': 1.6 }));

      // terrace: 0.90 m retaining wall seen from the front, with the hillside behind it
      const tx = terrX, tw = terrW, ty = aBase - .9 * ks;
      shadow(tx + tw / 2, tw * .52);
      svg.append(S('path', { d: `M${tx - 16} ${ty}L${tx + tw + 14} ${aBase - 1.75 * ks}V${aBase}H${tx - 16}Z`, fill: 'var(--soil-2)', opacity: .3 }),
        S('path', { d: `M${tx - 16} ${ty}L${tx + tw + 14} ${aBase - 1.75 * ks}`, stroke: 'var(--soil)', 'stroke-width': 1, opacity: .6, fill: 'none' }));
      const tg = S('g'); stones(tg, tx, ty, tw, .9 * ks, 6, 9); svg.append(tg);
      svg.append(S('path', { d: `M${tx} ${ty}H${tx + tw}`, stroke: 'var(--soil)', 'stroke-width': 3, 'stroke-linecap': 'round' }),
        S('path', { d: `M${tx} ${aBase}V${ty}H${tx + tw}V${aBase}`, stroke: 'var(--ink)', 'stroke-width': 1.5, fill: 'none' }));

      // tallest ghosts + means
      ghostTop(houseX - 6, houseW + 12, 2.15, 'TALLEST 2.15 m');
      ghostTop(terrX - 6, terrW + 12, 3.15, 'TALLEST 3.15 m');
      const meanTag = (x, m, txt) => svg.append(S('text', { class: 'num halo', x, y: aBase - m * ks - 7, 'text-anchor': 'middle', style: 'fill: var(--cochineal)' }, txt));
      meanTag(houseX + houseW / 2, .55, 'MEAN 0.55 m');
      meanTag(tx + tw / 2, .9, 'MEAN 0.90 m');
      svg.append(S('text', { class: 'lab', x: houseX + houseW / 2, y: aBase + 22, 'text-anchor': 'middle' }, 'HOUSE PLATFORM'));
      svg.append(S('text', { class: 'lab', x: tx + tw / 2, y: aBase + 22, 'text-anchor': 'middle' }, 'TERRACE WALL'));
      svg.append(S('text', { class: 'sub', x: houseX + houseW / 2, y: aBase + 38, 'text-anchor': 'middle' }, 'thatch not preserved'));
      svg.append(S('path', { d: `M${rL + rW} ${aBase}H${aR}`, stroke: 'var(--ink)', 'stroke-width': 1.8 }));

      // ---- panel B: the count
      const field = (y, rows, n, color, kind, label, sub) => {
        const g = S('g');
        let dpath = '';
        for (let i = 0; i < n; i++) {
          const cx0 = bx + 2 + (i % cols) * c, cy0 = y + Math.floor(i / cols) * c;
          if (kind === 't') dpath += `M${cx0 + 1} ${cy0 + c - 3.4}h${c - 2.4}v2.3h-${c - 2.4}z`;
          else dpath += `M${cx0 + 1} ${cy0 + c - 1.6}l1.5 -3.3h${c - 5.4}l1.5 3.3z`;
        }
        const cid = P + 'cnt' + kind;
        const cr = S('rect', { x: bx - 2, y: y - 2, width: bW + 4, height: 0 });
        d.append(S('clipPath', { id: cid }, cr));
        const fg = S('g', { 'clip-path': `url(#${cid})` }, S('path', { d: dpath, fill: color }));
        const num = S('text', { class: 'big', x: bx + 2, y: y - 30 }, '0');
        g.append(num, S('text', { class: 'lab', x: bx + 2 + (kind === 't' ? 112 : 78), y: y - 31 }, label), S('text', { class: 'sub', x: bx + 2 + (kind === 't' ? 112 : 78), y: y - 15 }, sub), fg);
        svg.append(g);
        return { num, cr, rows, n, y };
      };
      const ft = field(tY + 28, rowsT, 1223, 'var(--jade)', 't', 'TERRACES', narrow ? '382 per km²' : '382 per km² · 164–227 near Xunantunich');
      const fm = field(mY + 28, rowsM, 562, 'var(--soil)', 'm', 'MOUNDS', 'stone bases, often of houses');

      // ---- panel C: along the ground
      const sc = (W - 12) / 92, cx0 = 6;
      const barY1 = cY + 24, barY2 = cY + 66;
      const hatchId = P + 'chatch';
      d.append(S('pattern', { id: hatchId, width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, S('path', { d: 'M0 0V5', stroke: 'var(--jade)', 'stroke-width': 1.4, opacity: .7 })));
      svg.append(
        S('rect', { x: cx0, y: barY1 - 8, width: 60 * sc, height: 16, fill: `url(#${P}lit)`, stroke: 'var(--ink)', 'stroke-width': 1.3 }),
        S('text', { class: 'num', x: narrow ? W - 4 : cx0 + 60 * sc + 8, y: narrow ? barY1 - 14 : barY1 + 4, 'text-anchor': narrow ? 'end' : 'start' }, '60 m'),
        S('text', { class: 'lab', x: cx0, y: barY1 - 14 }, 'TIKAL TEMPLE IV, HEIGHT'),
        S('rect', { x: cx0, y: barY2 - 8, width: 53 * sc, height: 16, fill: 'var(--jade)', stroke: 'var(--ink)', 'stroke-width': 1.3 }),
        S('rect', { x: cx0 + 53 * sc, y: barY2 - 8, width: 32 * sc, height: 16, fill: `url(#${hatchId})`, stroke: 'var(--ink)', 'stroke-width': 1.3, 'stroke-dasharray': '3 3' }),
        S('text', { class: 'num', x: narrow ? W - 4 : cx0 + 85 * sc + 8, y: narrow ? barY2 - 14 : barY2 + 4, 'text-anchor': narrow ? 'end' : 'start' }, '53–85 m'),
        S('text', { class: 'lab', x: cx0, y: barY2 - 14 }, 'ONE CHAN TERRACE, LENGTH'));
      let ax = '';
      for (let m = 0; m <= 90; m += 10) ax += `M${cx0 + m * sc} ${barY2 + 22}v6`;
      svg.append(S('path', { d: `M${cx0} ${barY2 + 22}H${cx0 + 90 * sc}${ax}`, stroke: 'var(--ink-3)', fill: 'none' }));
      for (let m = 0; m <= 90; m += narrow ? 30 : 10) svg.append(S('text', { class: 'lab dim', x: cx0 + m * sc, y: barY2 + 42, 'text-anchor': m === 0 ? 'start' : m === 90 ? 'end' : 'middle' }, m === 90 ? '90 m' : m));

      refs = { W, H };
      plot.replaceChildren(svg);
      const run = (f) => {
        const n = f.n, hh = f.rows * c + 4;
        f.cr.setAttribute('y', f.y - 2);
        tween(played ? 0 : 1500 + 600 * (n / 1223), (p) => {
          const e = ease.out(p);
          f.cr.setAttribute('height', hh * e + (p === 1 ? 4 : 0));
          f.num.textContent = fmtN(n * e);
        }, () => { f.num.textContent = fmtN(n); f.cr.setAttribute('height', hh + 4); });
      };
      run(ft); run(fm);
      played = true;
    }

    // ---------- view switching ----------
    function setView(v) {
      if (v === view && refs) return;
      view = v;
      tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === v)));
      bar1.style.display = v === 1 ? '' : 'none';
      replayBtn.style.display = v === 2 ? '' : 'none';
      note.style.display = v === 2 ? '' : 'none';
      if (v === 1) {
        q.textContent = 'How tall is power?';
        source.textContent = 'SOURCE · Robin, Everyday Life Matters, pp. 94, 112–113 · shapes schematic';
        renderHeights();
        syncSel();
      } else {
        q.textContent = 'Now measure something else.';
        source.textContent = 'SOURCE · Robin, Everyday Life Matters, pp. 9, 102 · survey of 3.2 km² at Chan, Belize';
        note.innerHTML = '<b>Height measures kings. What lasted was built low and wide.</b>';
        renderEffort();
        ctx.announce('Chan’s terraces averaged 0.90 metres high against 0.55 for house platforms, and there were 1,223 terraces to 562 mounds.');
      }
    }

    setView(1);
    ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (Math.abs((plot.clientWidth || 0) - (refs?.W || 0)) < 2) return;
        const keep = played; played = true; // no replay on resize
        view === 1 ? renderHeights() : renderEffort();
        played = keep;
      });
    });
    ro.observe(plot);

    return {
      pause() { stopAll(); },
      resume() {},
      destroy() { stopAll(); ro.disconnect(); cancelAnimationFrame(raf); controls.remove(); body.remove(); },
    };
  },
};
