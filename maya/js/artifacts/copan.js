// "Three clocks at Copán." Kings, nobles and people on one AD 600–1300 time chart, every date from Diamond pp. 168–170.
// The Long Count readout uses the shared library and freezes at Copán's last date, AD 822.
import { el, svg as S, ease, clamp, lerp } from '../lib/core.js';
import { numeral, longCountForYear, formatYear } from '../lib/maya-numerals.js';

const CSS = `
.a-copan { color: var(--ink); }
.a-copan .c-body { padding: 1.05rem 1.1rem .1rem; }
.a-copan .c-q { margin: 0; font: 420 clamp(1.5rem, 3.6vw, 2.2rem)/1.05 var(--serif-display); letter-spacing: -.012em; font-variation-settings: 'SOFT' 60; }
.a-copan .c-plate { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem 2rem; margin: .7rem 0 .6rem; }
.a-copan .c-year { display: flex; align-items: baseline; gap: .5rem; font-variant-numeric: tabular-nums lining-nums; }
.a-copan .c-era { font: 500 .9rem/1 var(--mono); letter-spacing: .12em; color: var(--ink-3); }
.a-copan .c-num { font: 400 clamp(3.4rem, 10vw, 5.6rem)/.86 var(--serif-display); letter-spacing: -.02em; min-width: 4.3ch; font-variation-settings: 'SOFT' 40; }
.a-copan .c-lc { position: relative; padding: .55rem .8rem .5rem; border: 1px solid color-mix(in srgb, var(--ink) 24%, transparent); border-radius: 4px; background: color-mix(in srgb, var(--paper) 72%, transparent); transition: border-color .6s var(--ease), background .6s var(--ease); }
.a-copan .c-lc .c-lcl { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; font: 500 .7rem/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-3); margin-bottom: .35rem; }
.a-copan .c-lc .c-dot { font: 500 .82rem/1 var(--mono); font-variant-numeric: tabular-nums; letter-spacing: .06em; color: var(--ink-2); }
.a-copan .c-cells { display: flex; gap: .55rem; }
.a-copan .c-cell { display: flex; flex-direction: column; align-items: center; width: 3.2rem; }
.a-copan .c-cell .c-glyph { height: 3.1rem; display: grid; place-items: center; color: var(--ink); transition: color .6s var(--ease); }
.a-copan .c-cell svg { width: 1.95rem; height: auto; max-height: 3.1rem; }
.a-copan .c-cell .c-glyph.tick svg { animation: c-tick .32s var(--ease); }
.a-copan .c-lc.frozen { border-color: var(--cochineal); background: color-mix(in srgb, var(--cochineal) 6%, var(--paper)); }
.a-copan .c-lc.frozen .c-glyph { color: var(--ink-2); }
.a-copan .c-stamp { position: absolute; right: -.4rem; bottom: -.95rem; transform: rotate(-3deg) scale(.96); opacity: 0; padding: .3rem .5rem .28rem; border: 1.5px solid var(--cochineal); border-radius: 3px; color: var(--cochineal); background: var(--paper); font: 600 .7rem/1.25 var(--mono); letter-spacing: .1em; text-transform: uppercase; text-align: center; transition: opacity .5s var(--ease), transform .6s var(--ease); pointer-events: none; }
.a-copan .c-lc.frozen .c-stamp { opacity: 1; transform: rotate(-3deg) scale(1); }
@keyframes c-tick { from { opacity: .2; transform: translateY(-5px); } to { opacity: 1; transform: none; } }
.a-copan .c-plot svg { display: block; width: 100%; height: auto; overflow: visible; touch-action: pan-y; cursor: ew-resize; user-select: none; -webkit-user-select: none; }
.a-copan svg .lab { font: 500 11px var(--mono); letter-spacing: .06em; fill: var(--ink-2); }
.a-copan svg .lab.dim { fill: var(--ink-3); }
.a-copan svg .lab.b { font-weight: 600; letter-spacing: .1em; fill: var(--ink); }
.a-copan svg .sub { font: italic 400 12.5px var(--serif); fill: var(--ink-3); }
.a-copan svg .halo { paint-order: stroke; stroke: var(--paper-2); stroke-width: 4px; stroke-linejoin: round; }
.a-copan svg .flag { font: 600 12px var(--mono); fill: var(--paper); font-variant-numeric: tabular-nums; letter-spacing: .04em; }
.a-copan .c-note { flex: 1 1 15rem; max-width: 24rem; margin: 0; font: italic 400 1.04rem/1.45 var(--serif); color: var(--ink-2); }
.a-copan .c-note b { font-style: normal; font-weight: 620; color: var(--ink); }
.a-copan .c-source { margin: .6rem 0 .9rem; font: 500 .7rem/1.45 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ink-3); }
.a-copan .c-slide { flex: 1 1 11rem; min-width: 8rem; }
@media (max-width: 640px) {
  .a-copan .c-lc { margin-bottom: 1.1rem; }
  .a-copan .c-body { padding: .9rem .8rem .1rem; }
  .a-copan .c-note { min-height: 3.05em; }
  .a-copan .c-cell { width: 2.6rem; }
  .a-copan .c-cells { gap: .2rem; }
}
@media (min-width: 641px) {
  .a-copan .c-cell .c-glyph { height: 2.7rem; }
  .a-copan .c-cell svg { width: 1.7rem; max-height: 2.7rem; }
}
`;

// Diamond, pp. 168–170. Every number below is his; the chart only draws them.
const Y0 = 600, Y1 = 1300;
const LAST_DATE = 822, PALACE_BURNED = 850, NOBLES_END = 975, EMPTY = 1250;
const PEAK = 27000, AT_950 = 15000;
const PLACES = ["b'ak'tun", "k'atun", 'tun', 'winal', "k'in"];
const COLOR = { kings: 'var(--cochineal)', nobles: 'var(--maize-deep)', people: 'var(--jade)' };
// How the people-track curve is drawn: Diamond gives the peak (750–900), 950 and ~1250. Lines join them. Before 750 it only "rose steeply".
const POP_SHAPE = [[Y0, .26], [750, 1], [900, 1], [950, AT_950 / PEAK], [EMPTY, 0], [Y1, 0]];
const popShape = (y) => {
  for (let i = 1; i < POP_SHAPE.length; i++) if (y <= POP_SHAPE[i][0]) { const [a, b] = [POP_SHAPE[i - 1], POP_SHAPE[i]]; return lerp(a[1], b[1], (y - a[0]) / (b[0] - a[0])); }
  return 0;
};

const noteFor = (y) => y < LAST_DATE ? ''
  : y < 950 ? 'The king’s clock stopped at <b>822</b>. The other two are still running.'
  : y < EMPTY ? `<b>${y - LAST_DATE} years</b> after the last king’s date, people still live in the valley.`
  : '<b>Kingship fell off a cliff. The people tapered over four centuries.</b>';

export default {
  id: 'copan',
  title: 'Three clocks at Copán',
  caption: 'Drag the cursor along AD 600–1300, or press Play. Three clocks run side by side: the kings’, the nobles’ and the people’s. The Long Count freezes when the kings’ clock stops.',
  mount(stage, ctx) {
    if (!document.getElementById('a-copan-css')) document.head.append(el('style', { id: 'a-copan-css' }, CSS));
    stage.classList.add('a-copan');
    const reduced = ctx.reducedMotion;
    let year = 780, W = 0, refs = null, playing = false, raf = 0, holdUntil = 0, lastT = 0, milestone = -1, ro, resizeRaf = 0;
    const holds = [LAST_DATE, 950, EMPTY];
    let nextHold = 0;

    // ---------- DOM ----------
    const q = el('p', { class: 'c-q' }, 'Three clocks at Copán.');
    const yearNum = el('span', { class: 'c-num' });
    const cells = PLACES.map((p) => ({ glyph: el('div', { class: 'c-glyph' }), val: -1 }));
    const dotted = el('span', { class: 'c-dot' });
    const stamp = el('div', { class: 'c-stamp' }, 'Frozen · AD 822');
    const lc = el('div', { class: 'c-lc' },
      el('div', { class: 'c-lcl' }, el('span', {}, 'Long Count'), dotted),
      el('div', { class: 'c-cells', role: 'img', 'aria-label': 'Long Count date' }, cells.map((c) => el('div', { class: 'c-cell' }, c.glyph))),
      stamp);
    const note = el('p', { class: 'c-note' });
    const plate = el('div', { class: 'c-plate' },
      el('div', { class: 'c-year', 'aria-hidden': 'true' }, el('span', { class: 'c-era' }, 'AD'), yearNum),
      lc, note);
    const plot = el('div', { class: 'c-plot' });
    const source = el('p', { class: 'c-source' }, 'SOURCE · Diamond, Collapse, pp. 168–170 · Long Count by standard correlation · lines drawn between estimates');
    stage.append(el('div', { class: 'c-body' }, q, plate, plot, source));

    const slider = el('input', { type: 'range', class: 'slider c-slide', min: Y0, max: Y1, step: 1, value: year, 'aria-label': 'Year, AD 600 to 1300',
      oninput: () => { stopPlay(); set(+slider.value, { user: true }); } });
    const playBtn = el('button', { class: 'btn maize', type: 'button', onclick: () => (playing ? stopPlay() : startPlay()) }, 'Play');
    const jumps = [[LAST_DATE, '822'], [PALACE_BURNED, '850'], [950, '950'], [EMPTY, '1250']].map(([y, t]) =>
      el('button', { class: 'btn', type: 'button', 'aria-label': `Jump to AD ${y}`, onclick: () => { stopPlay(); set(y, { user: true, glide: true }); } }, t));
    const controls = el('div', { class: 'controls a-copan' }, reduced ? null : playBtn, jumps, slider);
    ctx.frame.append(controls);

    // ---------- chart ----------
    function build() {
      W = Math.max(280, plot.clientWidth || 640);
      const narrow = W < 640;
      const labW = narrow ? 0 : 80, x0 = labW + 8, x1 = W - 14, ppy = (x1 - x0) / (Y1 - Y0);
      const X = (y) => x0 + (y - Y0) * ppy;
      const bh = narrow ? 96 : 80, gap = narrow ? 6 : 8, top = 28;
      const bt = (i) => top + i * (bh + gap);
      const axisY = bt(3) - gap + 10, H = axisY + 40;
      const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img',
        'aria-label': 'Time chart, AD 600 to 1300, with three tracks. Kings: last Long Count date 822, royal palace burned about 850. Nobles: building palaces after 700, carrying on until about 975. People: peak about 27,000 from 750 to 900, about 15,000 in 950, valley virtually empty by about 1250.' });
      const defs = S('defs',
        S('pattern', { id: 'c-k', width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, S('path', { d: 'M0 0V4', stroke: '#fff', 'stroke-width': .9, opacity: .38 })),
        S('pattern', { id: 'c-n', width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-45)' }, S('path', { d: 'M0 0V4', stroke: '#fff', 'stroke-width': .9, opacity: .42 })),
        S('pattern', { id: 'c-p', width: 3.2, height: 3.2, patternUnits: 'userSpaceOnUse' }, S('path', { d: 'M.8 0V3.2', stroke: 'var(--jade)', 'stroke-width': .9, opacity: .75 })),
        S('linearGradient', { id: 'c-rise', x1: 0, x2: 1, y1: 0, y2: 0 }, S('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0 }), S('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 1 })),
        S('mask', { id: 'c-risem', maskContentUnits: 'userSpaceOnUse' }, S('rect', { x: X(Y0), y: 0, width: X(750) - X(Y0), height: H, fill: 'url(#c-rise)' }), S('rect', { x: X(750), y: 0, width: x1, height: H, fill: '#fff' })),
        S('linearGradient', { id: 'c-fade', x1: 0, x2: 1, y1: 0, y2: 0 }, S('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 1 }), S('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 })),
        S('mask', { id: 'c-endm', maskContentUnits: 'userSpaceOnUse' }, S('rect', { x: 0, y: 0, width: X(NOBLES_END) - 34, height: H, fill: '#fff' }), S('rect', { x: X(NOBLES_END) - 34, y: 0, width: 36, height: H, fill: 'url(#c-fade)' })),
        S('filter', { id: 'c-soft', x: '-10%', y: '-30%', width: '120%', height: '160%' }, S('feGaussianBlur', { stdDeviation: 1.6 })));
      svg.append(defs);

      // band backgrounds, ledger-style
      for (let i = 0; i < 3; i++) {
        svg.append(S('rect', { x: x0 - 6, y: bt(i), width: x1 - x0 + 12, height: bh, fill: 'var(--paper)', opacity: .55, rx: 2 }),
          S('rect', { x: x0 - 6, y: bt(i), width: x1 - x0 + 12, height: bh, fill: 'none', stroke: 'var(--rule)', rx: 2 }));
      }
      // 100-year guides + axis
      const g = S('g');
      let guides = '', ticks = '';
      for (let y = Y0; y <= Y1; y += 25) {
        const major = y % 100 === 0;
        ticks += `M${X(y)} ${axisY}v${major ? 10 : y % 50 === 0 ? 7 : 4}`;
        if (major) guides += `M${X(y)} ${bt(0)}V${axisY}`;
      }
      g.append(S('path', { d: guides, stroke: 'var(--rule)', 'stroke-dasharray': '2 4', fill: 'none' }),
        S('path', { d: `M${x0} ${axisY}H${x1}${ticks}`, stroke: 'var(--ink)', 'stroke-width': 1.2, fill: 'none' }));
      for (let y = Y0; y <= (narrow ? 1200 : Y1); y += narrow ? 200 : 100) g.append(S('text', { class: 'lab', x: X(y), y: axisY + 26, 'text-anchor': y === Y0 ? 'start' : y === Y1 ? 'end' : 'middle' }, y));
      svg.append(g);

      // track labels
      const names = [['KINGS', COLOR.kings], ['NOBLES', COLOR.nobles], ['PEOPLE', COLOR.people]];
      names.forEach(([n, c], i) => {
        if (narrow) {
          svg.append(S('rect', { x: x0 - 6, y: bt(i), width: 4, height: 15, fill: c }), S('text', { class: 'lab b', x: x0 + 3, y: bt(i) + 12 }, n));
        } else {
          svg.append(S('rect', { x: 2, y: bt(i) + bh / 2 - 14, width: 4, height: 28, fill: c, rx: 1 }),
            S('text', { class: 'lab b', x: 14, y: bt(i) + bh / 2 + 4 }, n));
        }
      });
      const ribY = (i) => bt(i) + (narrow ? 20 + (bh - 20) / 2 : bh / 2), RT = 24;
      const rib = (i, a, b, fill, pat, extra = {}) => {
        const gg = S('g', extra);
        gg.append(S('rect', { x: X(a), y: ribY(i) - RT / 2, width: X(b) - X(a), height: RT, fill, rx: 1.5 }),
          S('rect', { x: X(a), y: ribY(i) - RT / 2, width: X(b) - X(a), height: RT, fill: `url(#${pat})`, rx: 1.5 }),
          S('rect', { x: X(a), y: ribY(i) - RT / 2, width: X(b) - X(a), height: RT, fill: 'none', stroke: 'var(--ink)', 'stroke-width': .9, opacity: .55, rx: 1.5 }));
        return gg;
      };
      const txt = (x, y, s, anchor = 'start', cls = 'lab') => S('text', { class: cls + ' halo', x, y, 'text-anchor': anchor }, s);

      // KINGS
      const ky = ribY(0), kyT = ky - RT / 2, kyB = ky + RT / 2;
      svg.append(rib(0, Y0, LAST_DATE, COLOR.kings, 'c-k'));
      // burned ghost, 822–850, torn at the end
      const tornPath = (x, yT, yB) => { let d = `M${x} ${yT}`; const n = 6; for (let i = 1; i <= n; i++) d += `L${x + (i % 2 ? 4 : -2)} ${yT + (yB - yT) * i / n}`; return d; };
      svg.append(S('path', { d: `M${X(LAST_DATE)} ${kyT}H${X(PALACE_BURNED)}${tornPath(X(PALACE_BURNED), kyT, kyB).replace(/^M[^L]*/, '')}H${X(LAST_DATE)}`, fill: 'none', stroke: COLOR.kings, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }));
      // the cliff
      svg.append(S('path', { d: `M${X(LAST_DATE)} ${bt(0) + 4}V${bt(0) + bh - 4}`, stroke: 'var(--ink)', 'stroke-width': 2 }),
        S('path', { d: `M${X(LAST_DATE) - 4} ${bt(0) + 4}h8M${X(LAST_DATE) - 4} ${bt(0) + bh - 4}h8`, stroke: 'var(--ink)', 'stroke-width': 1.2 }));
      svg.append(txt(X(LAST_DATE) - 6, bt(0) + (narrow ? 13 : 17), narrow ? '822' : '822 · LAST LONG COUNT DATE', 'end', 'lab b'));
      svg.append(txt(X(PALACE_BURNED) + 8, bt(0) + (narrow ? 13 : 17), narrow ? '~850' : '~850 · ROYAL PALACE BURNED', 'start', 'lab b'));
      svg.append(S('path', { d: `M${X(909)} ${kyB - 6}l5 6l-5 6l-5 -6z`, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 1 }));
      svg.append(txt(X(909) + 9, kyB + (narrow ? 15 : 4), narrow ? '909' : '909 · last date anywhere', 'start', 'lab dim'));

      // NOBLES
      const ny = ribY(1);
      const ng = S('g', { mask: 'url(#c-endm)' });
      ng.append(rib(1, 700, PALACE_BURNED, COLOR.nobles, 'c-n'), rib(1, PALACE_BURNED, NOBLES_END, COLOR.nobles, 'c-n', { opacity: .5 }));
      svg.append(ng);
      svg.append(txt(X(700) - 1, narrow ? ny - RT / 2 - 7 : bt(1) + 17, narrow ? '700' : '700 · NOBLES BUILD PALACES', 'start', 'lab b'));
      svg.append(txt(X(NOBLES_END) + 8, ny + 4, narrow ? '~975' : '~975 · LUXURY GOODS END', 'start', 'lab b'));

      // PEOPLE: area under a line joined through Diamond's figures
      const pb = bt(2) + bh - 8, ph = bh - (narrow ? 40 : 32);
      const py = (f) => pb - f * ph;
      const pts = POP_SHAPE.map(([y, f]) => [X(y), py(f)]);
      const line = 'M' + pts.map((p) => p.join(' ')).join('L');
      const pg = S('g', { mask: 'url(#c-risem)' });
      pg.append(S('path', { d: `${line}V${pb}H${pts[0][0]}Z`, fill: COLOR.people, opacity: .16 }),
        S('path', { d: `${line}V${pb}H${pts[0][0]}Z`, fill: 'url(#c-p)' }),
        S('path', { d: line, fill: 'none', stroke: COLOR.people, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      svg.append(pg, S('path', { d: `M${x0} ${pb}H${x1}`, stroke: 'var(--ink)', 'stroke-width': 1 }));
      // anchors Diamond actually gives
      [[750, 1], [900, 1], [950, AT_950 / PEAK], [EMPTY, 0]].forEach(([y, f]) => svg.append(S('circle', { cx: X(y), cy: py(f), r: 3.6, fill: 'var(--paper)', stroke: COLOR.people, 'stroke-width': 1.8 })));
      svg.append(txt((X(750) + X(900)) / 2, py(1) - 9, narrow ? '27,000' : '~27,000 · PEAK, 750–900', 'middle', 'lab b'),
        txt(X(950) + 9, py(AT_950 / PEAK) - 8, narrow ? '15,000' : '15,000 IN 950', 'start', 'lab b'),
        txt(X(EMPTY) + 4, py(0) - 24, narrow ? '~1250' : 'EMPTY BY ~1250', 'end', 'lab b'));
      if (!narrow) svg.append(S('text', { class: 'sub halo', x: X(618), y: py(.62) }, 'rising, no figure given'));

      // cursor
      const cur = S('g', { 'pointer-events': 'none' });
      const cline = S('path', { stroke: 'var(--ink)', 'stroke-width': 1.5, d: `M0 ${top - 6}V${axisY}` });
      const flagBg = S('rect', { x: -26, y: top - 24, width: 52, height: 19, rx: 3, fill: 'var(--ink)' });
      const flagTx = S('text', { class: 'flag', x: 0, y: top - 10, 'text-anchor': 'middle' });
      const flagTip = S('path', { d: `M-5 ${top - 5}h10l-5 5z`, fill: 'var(--ink)' });
      const dots = [0, 1, 2].map(() => S('circle', { r: 5, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 2, opacity: 0 }));
      cur.append(cline, flagBg, flagTx, flagTip, ...dots);
      svg.append(cur);
      refs = { svg, cur, flagTx, flagBg, flagTip, dots, X, x0, x1, ppy, ribY, py, pb, narrow };

      // pointer scrubbing
      const yearAt = (e) => {
        const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * (W / r.width);
        return clamp(Math.round(Y0 + (x - x0) / ppy), Y0, Y1);
      };
      svg.addEventListener('pointerdown', (e) => { svg.setPointerCapture(e.pointerId); stopPlay(); set(yearAt(e), { user: true }); svg._drag = true; });
      svg.addEventListener('pointermove', (e) => { if (svg._drag) set(yearAt(e), { user: true }); });
      const up = () => { svg._drag = false; };
      svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
      plot.replaceChildren(svg);
    }

    // ---------- state ----------
    function renderLC(y) {
      const frozen = y > LAST_DATE;
      const v = longCountForYear(Math.min(y, LAST_DATE));
      cells.forEach((c, i) => {
        if (c.val === v[i]) return;
        const first = c.val === -1;
        c.val = v[i];
        c.glyph.replaceChildren(numeral(v[i], { title: `${PLACES[i]} ${v[i]}` }));
        if (!first && !reduced) { c.glyph.classList.remove('tick'); void c.glyph.offsetWidth; c.glyph.classList.add('tick'); }
      });
      dotted.textContent = v.join('.');
      lc.classList.toggle('frozen', frozen);
      lc.setAttribute('aria-label', `Long Count ${v.join('.')}${frozen ? ', frozen at Copán’s last date' : ''}`);
    }

    function set(y, { user = false, glide = false } = {}) {
      if (glide && !reduced) return glideTo(y);
      y = clamp(Math.round(y), Y0, Y1);
      year = y;
      slider.value = y;
      slider.setAttribute('aria-valuetext', formatYear(y));
      yearNum.textContent = y;
      renderLC(y);
      note.innerHTML = noteFor(y);
      if (refs) {
        const r = refs, x = r.X(y);
        r.cur.setAttribute('transform', `translate(${x} 0)`);
        const fl = Math.min(Math.max(x, r.x0 + 12), r.x1 - 12) - x;
        r.flagTx.textContent = y; r.flagTx.setAttribute('x', fl); r.flagBg.setAttribute('x', fl - 26); 
        // dots sit on whatever each track shows at this year
        const on = [y <= LAST_DATE, y >= 700 && y <= NOBLES_END, true];
        const ys = [r.ribY(0), r.ribY(1), r.py(popShape(y))];
        r.dots.forEach((d, i) => { d.setAttribute('cy', ys[i]); d.setAttribute('opacity', on[i] ? 1 : 0); d.setAttribute('stroke', [COLOR.kings, COLOR.nobles, COLOR.people][i]); });
      }
      const m = y >= EMPTY ? 4 : y >= NOBLES_END ? 3 : y >= 950 ? 2 : y >= PALACE_BURNED ? 1 : y >= LAST_DATE ? 0 : -1;
      if (user && m !== milestone && m >= 0) ctx.announce([
        'AD 822. The last Long Count date at Copán. The kings’ clock has stopped.',
        'About AD 850. The royal palace is burned.',
        'AD 950. About 15,000 people remain, 54% of the peak.',
        'About AD 975. The nobles’ luxury goods end.',
        'About AD 1250. The valley is virtually empty. The kings’ clock stopped in 822; the people’s ran about four centuries longer.'][m]);
      milestone = m;
    }

    let glideCancel = 0;
    function glideTo(target) {
      cancelAnimationFrame(glideCancel);
      const from = year, t0 = performance.now(), dur = 450 + Math.abs(target - from) * 2.2;
      const step = (now) => {
        const p = clamp((now - t0) / dur);
        set(lerp(from, target, ease.inOut(p)), { user: p === 1 });
        if (p < 1) glideCancel = requestAnimationFrame(step);
      };
      glideCancel = requestAnimationFrame(step);
    }

    // ---------- play ----------
    function startPlay() {
      if (year >= Y1) set(Y0);
      acc = year; // the clock starts from the year on screen: after a replay or a scrub back
      playing = true; playBtn.textContent = 'Pause'; playBtn.setAttribute('aria-pressed', 'true');
      nextHold = holds.findIndex((h) => h > year); if (nextHold < 0) nextHold = holds.length;
      lastT = performance.now(); holdUntil = 0;
      raf = requestAnimationFrame(tick);
    }
    function stopPlay() {
      cancelAnimationFrame(glideCancel);
      if (!playing) return;
      playing = false; cancelAnimationFrame(raf); playBtn.textContent = year >= Y1 ? 'Replay' : 'Play'; playBtn.removeAttribute('aria-pressed');
    }
    let acc = year;
    function tick(now) {
      if (!playing) return;
      const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
      if (now < holdUntil) { raf = requestAnimationFrame(tick); return; }
      acc = Math.max(acc, year) + 34 * dt;
      const h = holds[nextHold];
      if (h != null && acc >= h) { acc = h; nextHold++; holdUntil = now + (h === EMPTY ? 1800 : 1400); }
      set(acc, { user: true });
      if (acc >= Y1) { stopPlay(); return; }
      raf = requestAnimationFrame(tick);
    }

    // ---------- go ----------
    build();
    acc = year;
    set(year);
    ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => { if (Math.abs((plot.clientWidth || 0) - W) >= 2) { build(); set(year); } });
    });
    ro.observe(plot);
    if (reduced) set(LAST_DATE + 128);

    return {
      pause() { stopPlay(); },
      resume() {},
      destroy() { stopPlay(); ro.disconnect(); cancelAnimationFrame(resizeRaf); controls.remove(); stage.replaceChildren(); },
    };
  },
};
