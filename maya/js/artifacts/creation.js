// creation — "Four tries at making people."
// Tedlock, Popol Vuh pp. 66-73, 145-147: animals squawk; mud crumbles; wood has no
// heart or memory; maize ground nine times by Xmucane stands and gives thanks.
import { el, clamp, lerp, ease } from '../lib/core.js';
import { numeral } from '../lib/maya-numerals.js';

const STATIONS = [
  { name: 'Animals', tryLabel: 'Try the animals', stamp: 'NAMED NO ONE', lacked: 'Lacked a voice that could name its makers', verdict: ['They squawked, chattered, howled.', 'The names were never named.'] },
  { name: 'Mud', tryLabel: 'Try the mud figure', stamp: 'DISSOLVED', lacked: 'Lacked a body that holds together', verdict: ['Crumbling, softening, dissolving —', 'its head would not turn.'] },
  { name: 'Wood', tryLabel: 'Try the wooden people', stamp: 'NO MEMORY', lacked: 'Lacked heart, blood, memory', verdict: ['Nothing in their hearts, nothing', 'in their minds. Dry faces.'] },
  { name: 'Maize', tryLabel: '', stamp: 'IT GAVE THANKS', lacked: 'Flesh that remembers', verdict: ['It stood, it saw, it worked —', 'and first gave thanks.'] },
];

function deer(x, gy, s) {
  const c = '#5d4630';
  return `<g class="fig" transform="translate(${x} ${gy}) scale(${s})" fill="${c}">
    <path d="M-54 -70 C-36 -84 18 -88 44 -79 C60 -73 63 -62 50 -53 C24 -43 -30 -42 -50 -54 C-60 -60 -62 -64 -54 -70Z"/>
    <path d="M-52 -68 C-62 -84 -66 -96 -60 -105 C-53 -114 -40 -113 -36 -103 L-30 -112 C-28 -104 -34 -96 -40 -90 L-36 -64 C-44 -61 -50 -63 -52 -68Z"/>
    <path d="M-58 -108 C-66 -122 -76 -130 -87 -133 M-76 -125 L-83 -135 M-60 -106 C-59 -121 -67 -133 -77 -141 M-69 -130 L-80 -139 M-52 -104 C-48 -117 -49 -129 -55 -138" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="-51" cy="-99" r="2.2" fill="#1d1915"/>
    <path d="M-58 -96 C-62 -93 -62 -90 -58 -89" fill="none" stroke="#3a2c20" stroke-width="2" stroke-linecap="round"/>
    <path d="M-43 -52 L-46 -28 L-42 -26 L-44 -2 L-38 -2 L-36 -27 L-33 -29 L-28 -50Z M-27 -50 L-26 -27 L-21 -25 L-20 -2 L-14 -2 L-15 -48Z M33 -51 L31 -27 L36 -25 L35 -2 L41 -2 L42 -49Z M46 -53 L49 -26 L54 -24 L56 -2 L62 -2 L58 -50Z"/>
    <path d="M52 -66 L67 -57 L52 -52Z"/>
    <path d="M48 -60 C36 -55 16 -53 -4 -53" fill="none" stroke="#8a6a4b" stroke-width="2.4" opacity=".7"/>
    <path d="M-30 -78 C-10 -84 22 -83 38 -77" fill="none" stroke="#8a6a4b" stroke-width="2" opacity=".55"/>
  </g>`;
}
function backdropTree(x, gy, s) {
  return `<g transform="translate(${x} ${gy}) scale(${s})" opacity=".5">
    <path d="M-6 0 C-4 -52 -2 -88 4 -118 L12 -118 C14 -84 16 -44 20 0Z" fill="#6a4a33"/>
    <path d="M6 -96 C-24 -108 -40 -124 -46 -140 M8 -104 C30 -118 44 -134 50 -150" fill="none" stroke="#6a4a33" stroke-width="5" stroke-linecap="round"/>
    <circle cx="-34" cy="-148" r="26" fill="#2e6a58" opacity=".55"/><circle cx="6" cy="-162" r="32" fill="#2e6a58" opacity=".5"/>
    <circle cx="44" cy="-150" r="24" fill="#2e6a58" opacity=".5"/><circle cx="-2" cy="-140" r="24" fill="#6a9f88" opacity=".45"/>
  </g>`;
}
function maizeBackdrop(x, gy, s) {
  const stalk = (dx, h, flip) => `<g transform="translate(${dx} 0) scale(${flip} 1)">
    <path d="M0 0 L0 ${-h}" stroke="#5d7d4a" stroke-width="4"/>
    <path d="M0 ${-h * .3} C-20 ${-h * .36} -32 ${-h * .48} -38 ${-h * .6} C-26 ${-h * .44} -12 ${-h * .38} 0 ${-h * .34}Z" fill="#5d8a52" opacity=".85"/>
    <path d="M0 ${-h * .45} C-26 ${-h * .52} -40 ${-h * .66} -48 ${-h * .8} C-32 ${-h * .62} -14 ${-h * .56} 0 ${-h * .5}Z" fill="#5d8a52" opacity=".8"/>
    <path d="M0 ${-h * .68} C24 ${-h * .74} 38 ${-h * .86} 46 ${-h * .98} C30 ${-h * .82} 12 ${-h * .78} 0 ${-h * .72}Z" fill="#6a9f5e" opacity=".8"/>
    <path d="M0 ${-h} l2 -14 l3 12Z" fill="#d8c38c"/></g>`;
  return `<g transform="translate(${x} ${gy}) scale(${s})" opacity=".6">${stalk(-80, 190, 1)}${stalk(84, 202, -1)}${stalk(52, 166, 1)}</g>`;
}
function bird(x, gy, s, flip) {
  const c = '#4a4038';
  return `<g transform="translate(${x} ${gy}) scale(${flip ? -s : s} ${s})" fill="${c}">
    <ellipse cx="0" cy="-13" rx="17" ry="12"/>
    <circle cx="13" cy="-23" r="8"/>
    <path d="M20 -23 L30 -20 L20 -17Z" fill="#a86e17"/>
    <path d="M-14 -16 L-30 -26 L-26 -10 L-32 -6 L-15 -7Z"/>
    <path d="M-6 -16 C2 -22 10 -20 15 -14 C8 -8 -2 -9 -6 -16Z" fill="#7a6e62"/>
    <circle cx="15" cy="-24" r="1.8" fill="#f3ecdf"/>
    <path d="M-4 -2 L-5 0 M5 -2 L5 0" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>
  </g>`;
}
function serpent(x, gy, s) {
  return `<g transform="translate(${x} ${gy}) scale(${s})" fill="none" stroke="#2e6a58" stroke-width="6" stroke-linecap="round">
    <path d="M-58 -3 C-30 -12 8 -2 34 -8 C48 -11 58 -8 66 -12"/>
    <circle cx="68" cy="-13" r="5.5" fill="#2e6a58" stroke="none"/>
    <path d="M72 -15 L80 -18 M72 -12 L81 -12" stroke="#a33a2c" stroke-width="2"/>
  </g>`;
}
function mudFigure(x, gy, s) {
  return `<g id="mudFig" transform="translate(${x} ${gy}) scale(${s})">
    <ellipse id="mudPuddle" cx="6" cy="-2" rx="30" ry="6" fill="#6a4a33" opacity=".5"/>
    <path d="M-42 0 C-46 -16 -32 -26 -12 -26 L20 -24 C36 -22 44 -10 42 0Z" fill="#8a6547"/>
    <path d="M-20 -22 C-26 -50 -20 -74 0 -85 C14 -92 28 -84 29 -69 C30 -53 20 -38 8 -28 C-2 -20 -16 -18 -20 -22Z" fill="#9a7454"/>
    <path d="M-16 -44 C-4 -54 12 -56 24 -48" fill="none" stroke="#6a4a33" stroke-width="3" opacity=".55"/>
    <g id="mudHead" transform="rotate(26 16 -82)">
      <circle cx="16" cy="-82" r="15" fill="#a9825f"/>
      <circle cx="10" cy="-85" r="2" fill="#3a2c20"/><circle cx="22" cy="-80" r="2" fill="#3a2c20"/>
      <path d="M11 -72 C15 -68 20 -71 24 -69" fill="none" stroke="#3a2c20" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M6 -92 C12 -100 24 -100 29 -93" fill="none" stroke="#6a4a33" stroke-width="3"/>
    </g>
    <path d="M24 -60 C36 -50 41 -34 40 -16" fill="none" stroke="#9a7454" stroke-width="9.5" stroke-linecap="round"/>
    <circle cx="40" cy="-12" r="4" fill="#8a6547"/>
    <path d="M-8 -70 C-18 -62 -22 -50 -20 -38" fill="none" stroke="#8a6547" stroke-width="8.5" stroke-linecap="round"/>
    <path id="mudCracks" d="M-14 -66 L-6 -52 L-14 -40 M8 -76 L4 -60 L12 -48 M-24 -24 L-12 -18 L-18 -8" fill="none" stroke="#4a3421" stroke-width="2" opacity="0"/>
    <g id="mudParts" fill="#8a6547"></g>
  </g>`;
}
function woodPeople(x, gy, s) {
  const wood = '#b0824f', woodD = '#8a6238';
  const man = `<g transform="translate(-26 0) scale(${s})">
    <path d="M-9 -88 L11 -88 L14 -30 L-12 -30Z" fill="${wood}"/>
    <path d="M-4 -86 L-3 -34 M4 -86 L5 -34" stroke="${woodD}" stroke-width="2" opacity=".7"/>
    <rect x="-11" y="-116" width="22" height="28" rx="6" fill="#c49a63"/>
    <path d="M-6 -104 L-1 -104 M4 -104 L9 -104 M-4 -95 L6 -95" stroke="#5d4226" stroke-width="2" stroke-linecap="round"/>
    <path d="M-16 -86 L-22 -44 L-15 -42 L-10 -80Z M16 -86 L23 -46 L16 -43 L11 -80Z" fill="${wood}"/>
    <circle cx="-18" cy="-44" r="3.4" fill="${woodD}"/><circle cx="20" cy="-46" r="3.4" fill="${woodD}"/>
    <path d="M-11 -30 L-13 0 L-3 0 L-2 -30Z M3 -30 L4 0 L14 0 L12 -30Z" fill="${wood}"/>
    <path d="M-8 -116 L10 -116 L10 -108 L-8 -108Z" fill="${woodD}" opacity=".55"/>
  </g>`;
  const woman = `<g transform="translate(30 0) scale(${s * 0.96})">
    <path d="M-10 -88 L12 -88 L17 -28 L-15 -28Z" fill="#d8c38c"/>
    <path d="M-4 -84 L-3 -34 M5 -84 L6 -34" stroke="#a9905c" stroke-width="2"/>
    <ellipse cx="1" cy="-70" rx="6" ry="8" fill="#8a6238"/>
    <path d="M1 -78 L1 -63 M-4 -72 L6 -72" stroke="#5d4226" stroke-width="1.6"/>
    <rect x="-10" y="-116" width="21" height="28" rx="6" fill="#cbb27e"/>
    <path d="M-10 -112 C-4 -122 8 -122 11 -111 L11 -106 L-10 -106Z" fill="#5d4226"/>
    <path d="M-5 -103 L0 -103 M4 -103 L8 -103 M-4 -94 L6 -94" stroke="#5d4226" stroke-width="2" stroke-linecap="round"/>
    <path d="M-15 -85 L-20 -46 L-13 -43 L-9 -79Z M15 -85 L20 -48 L13 -45 L10 -79Z" fill="#d8c38c"/>
    <path d="M-12 -28 L-14 0 L-4 0 L-3 -28Z M3 -28 L4 0 L14 0 L12 -28Z" fill="#cbb27e"/>
  </g>`;
  return `<g id="woodFigs" transform="translate(${x} ${gy})">${man}${woman}</g>`;
}
function maizePerson(x, gy, s, skin, cloth, i) {
  const arms = (side) => {
    const sx = side * 15, sy = -112;
    return `<g class="arm" data-i="${i}" data-side="${side}" transform="translate(${sx} ${sy}) rotate(${side * 8})">
      <path d="M0 0 C${side * 4} 13 ${side * 4} 26 0 38" fill="none" stroke="${skin}" stroke-width="8.5" stroke-linecap="round"/>
      <circle cx="0" cy="40" r="4.2" fill="${skin}"/>
    </g>`;
  };
  return `<g class="maizePerson" data-i="${i}" transform="translate(${x} ${gy}) scale(${s})">
    <path d="M-9 -52 L-11 -2 L-3 -2 L-1 -40 M3 -40 L5 -2 L13 -2 L11 -52Z" fill="${skin}"/>
    <path d="M-16 -96 L18 -96 L15 -50 L-13 -50Z" fill="${skin}"/>
    <path d="M-17 -68 L19 -68 L22 -22 L-20 -22Z" fill="${cloth}"/>
    <path d="M-20 -40 L21 -40 M-21 -32 L22 -32" stroke="#a33a2c" stroke-width="2.4" opacity=".75"/>
    ${arms(-1)}${arms(1)}
    <circle cx="1" cy="-112" r="14" fill="${skin}"/>
    <path d="M-12 -114 C-10 -126 12 -127 14 -113 C8 -119 -6 -119 -12 -114Z" fill="#2a2019"/>
    <circle cx="-4" cy="-111" r="1.7" fill="#2a2019"/><circle cx="6" cy="-111" r="1.7" fill="#2a2019"/>
    <path d="M-3 -103 C1 -101 5 -102 7 -103" fill="none" stroke="#2a2019" stroke-width="1.8" stroke-linecap="round"/>
  </g>`;
}
function xmucane(x, gy, s) {
  return `<g transform="translate(${x} ${gy}) scale(${s})">
    <g id="xmuBody">
      <ellipse cx="-6" cy="-4" rx="34" ry="8" fill="#7a5b3d"/>
      <path d="M-30 -8 C-34 -34 -22 -58 -2 -66 C14 -72 26 -64 24 -48 C22 -32 8 -22 -6 -24 C-20 -26 -27 -18 -30 -8Z" fill="#8a6a4b"/>
      <path d="M-26 -40 C-14 -52 6 -56 20 -50" fill="none" stroke="#5d4630" stroke-width="3" opacity=".65"/>
      <circle cx="16" cy="-68" r="12" fill="#a9713f"/>
      <path d="M5 -76 C10 -84 24 -83 27 -73 C20 -79 10 -78 5 -76Z" fill="#241a12"/>
      <circle cx="21" cy="-80" r="5" fill="#241a12"/>
      <circle cx="20" cy="-68" r="1.6" fill="#241a12"/>
      <path d="M24 -54 C34 -48 40 -42 44 -36" fill="none" stroke="#a9713f" stroke-width="8" stroke-linecap="round"/>
    </g>
  </g>`;
}
function metate(x, gy, s) {
  let speck = '';
  const r = (seed) => { let v = seed; return () => ((v = (v * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const rnd = r(7);
  for (let i = 0; i < 26; i++) speck += `<circle cx="${(-68 + rnd() * 136).toFixed(1)}" cy="${(-31 + rnd() * 8).toFixed(1)}" r="1.3" fill="#6f675a" opacity=".6"/>`;
  let kernels = '';
  for (let i = 0; i < 14; i++) { const kx = (-24 + rnd() * 48).toFixed(1), ky = (-42 + rnd() * 5).toFixed(1); kernels += `<ellipse cx="${kx}" cy="${ky}" rx="4.6" ry="3" fill="${i % 2 ? '#e2a63c' : '#f0dcb2'}" transform="rotate(${(rnd() * 90 - 45).toFixed(0)} ${kx} ${ky})"/>`; }
  return `<g transform="translate(${x} ${gy}) scale(${s})">
    <ellipse cx="0" cy="3" rx="92" ry="8" fill="#1d1915" opacity=".14"/>
    <path d="M-52 -16 L-44 2 L-32 2 L-38 -16Z M-6 -16 L-4 2 L8 2 L6 -16Z M44 -16 L52 2 L64 2 L56 -16Z" fill="#7d7669"/>
    <path d="M-82 -36 L82 -36 L70 -16 L-70 -16Z" fill="#9a9384"/>
    <path d="M-82 -36 L82 -36 L78 -28 L-78 -28Z" fill="#b3ac9d"/>
    ${speck}
    <g id="kernelPile">${kernels}</g>
    <ellipse id="flourPile" cx="6" cy="-38" rx="34" ry="7" fill="#f0e2c0" opacity=".95" transform="scale(.12 1) translate(52 0)"/>
    <g id="mano" transform="translate(0 -46)">
      <rect x="-28" y="-8" width="56" height="15" rx="7.5" fill="#6f675a"/>
      <path d="M-20 -2.5 L20 -2.5" stroke="#4f4a41" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
      <rect x="-52" y="-22" width="104" height="46" fill="transparent" style="cursor:ew-resize" id="manoHit"/>
    </g>
    <g id="bowl" transform="translate(-76 -28) scale(.7)">
      <path d="M-26 -8 C-24 6 -12 12 0 12 C12 12 24 6 26 -8Z" fill="#a33a2c"/>
      <ellipse cx="0" cy="-8" rx="26" ry="5" fill="#c0503e"/>
      <ellipse cx="-11" cy="-9" rx="5" ry="3.2" fill="#e2a63c"/><ellipse cx="2" cy="-10" rx="5" ry="3.2" fill="#f0dcb2"/><ellipse cx="13" cy="-9" rx="5" ry="3.2" fill="#e2a63c"/>
    </g>
  </g>`;
}

const SKINS = ['#a9713f', '#96603a', '#b57e4a', '#8c5733'];
const CLOTHS = ['#e9e0cd', '#ddd2bb', '#e3d3ac', '#e9e0cd'];

export default {
  id: 'creation',
  title: 'Four tries at making people',
  caption: 'Try each making in order. The first three cannot keep the makers\u2019 days \u2014 then drag the mano, or press Grind, nine times for the maize that can.',
  mount(stage, ctx) {
    stage.classList.add('a-creation');
    const style = el('style');
    style.textContent = `
      .a-creation{background:linear-gradient(180deg,#efe6d2,#e9e0cd);padding:14px 16px 4px}
      .a-creation .c-head{margin:6px 0 10px;font-size:clamp(1.65rem,3.5vw,2.65rem)}
      .a-creation svg.scene{width:100%;height:auto}
      .a-creation .maizePerson{pointer-events:none}
      .a-creation .maya-numeral{width:23px;height:auto;vertical-align:-4px;color:var(--maize-deep)}
      .a-creation .readout{display:inline-flex;align-items:center;gap:7px}
      .a-creation .src{font:500 11px/1.4 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3);padding:6px 0 10px}
    `;
    stage.append(style);
    const head = el('h3', { class: 'c-head' }, 'Four tries at making people');
    const svgWrap = el('div');
    const src = el('div', { class: 'src' }, 'Source \u00b7 Tedlock, Popol Vuh, pp. 66\u201373, 145\u2013147');
    const tryBtn = el('button', { class: 'btn maize', type: 'button' }, 'Try the animals');
    const grindBtn = el('button', { class: 'btn maize', type: 'button', hidden: true }, 'Grind');
    const breatheBtn = el('button', { class: 'btn maize', type: 'button', hidden: true }, 'Breathe on the mirror');
    const numHolder = el('span', { 'aria-hidden': 'true' });
    const readout = el('span', { class: 'readout' }, numHolder, el('span', { id: 'crStatus' }, 'Try 1 of 4'));
    const controls = el('div', { class: 'controls' }, tryBtn, grindBtn, breatheBtn, readout);
    stage.append(head, svgWrap, src, controls);

    const state = { tried: [false, false, false, false], passes: 0, breathed: false, rose: false, busy: false };
    let W = 0, mode = '', refs = {}, H = 0, cells = [];
    // On a phone the stations stack; the viewBox frames one at a time and pans, so the action sits under its scene.
    const SH = 322;
    let view = 0;
    // The last station owns the 12px of canvas below it, where its closing line sits.
    const setView = (v) => { if (mode === 'stack') svgWrap.firstElementChild.setAttribute('viewBox', `0 ${v * SH} ${W} ${SH + 12 * clamp(v - 2)}`); };
    const frameView = () => setView(view);
    function panTo(i, done) {
      const from = view; view = i;
      tween(.9, (e) => setView(lerp(from, i, e)), done, ease.inOut);
    }

    // --- tiny tween loop (paused with the artifact) ---
    let raf = 0, last = 0, tweens = [], destroyed = false;
    const frame = (now) => {
      if (destroyed) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(50, now - (last || now)); last = now;
      const cur = tweens; tweens = [];
      const alive = [];
      for (const tw of cur) {
        tw.t += dt / 1000;
        const k = clamp(tw.t / tw.dur);
        tw.fn((tw.ease || ease.out)(k), k);
        if (k >= 1) tw.done?.(); else alive.push(tw);
      }
      tweens = alive.concat(tweens);
    };
    const tween = (dur, fn, done, easeFn) => { if (ctx.reducedMotion) { fn(1, 1); done?.(); return; } tweens.push({ t: 0, dur, fn, done, ease: easeFn }); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    const pause = () => { cancelAnimationFrame(raf); raf = 0; };
    const resume = () => { if (!raf && !destroyed) { last = 0; raf = requestAnimationFrame(frame); } };

    const figScale = (cw) => mode === 'stack' ? clamp(cw / 320, .85, 1.3) : clamp(cw / 195, .9, 1.6);
    function stationSVG(i, cx, gy, cw, topY = 0) {
      const s = figScale(cw);
      let art = '';
      if (i === 0) art = backdropTree(cx + 88 * s, gy, s * .66) + serpent(cx - 6, gy, s) + deer(cx - 2 * s, gy, s) + bird(cx + 70 * s, gy, s * 1.15, false) + bird(cx + 104 * s, gy - 6, s * .92, true) +
        `<g id="snd" opacity="0" fill="none" stroke="#a86e17" stroke-width="2.4" stroke-linecap="round">
           <path d="M${cx - 88 * s} ${gy - 122 * s} q6 -8 12 0 q6 8 12 0"/><path d="M${cx + 66 * s} ${gy - 44 * s} q5 -7 10 0 q5 7 10 0"/>
           <path d="M${cx - 30 * s} ${gy - 96 * s} q5 -7 10 0 q5 7 10 0"/></g>`;
      if (i === 1) art = mudFigure(cx, gy, s);
      // the flood waits below the ground line and rises into view
      if (i === 2) art = `<clipPath id="floodClip"><rect x="0" y="${gy - 300}" width="${W}" height="303"/></clipPath><g clip-path="url(#floodClip)"><g id="flood" transform="translate(0 ${gy + 58})"><rect x="${cx - 74 * s}" y="-58" width="${148 * s}" height="60" rx="7" fill="#6fa3b5" opacity=".38"/><path d="M${cx - 74 * s} -58 q14 -7 28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="#6fa3b5" stroke-width="3" opacity=".7"/></g></g>` + woodPeople(cx, gy, s) +
        `<g id="resinDots" fill="#a86e17" opacity="0">${Array.from({ length: 9 }, (_, k) => `<circle cx="${cx - cw / 2 + 18 + k * (cw - 36) / 8}" cy="${gy - 150 + (k % 3) * 22}" r="2.6"/>`).join('')}</g>`;
      if (i === 3) {
        const offs = [-48, -17, 17, 48];
        const px = offs.map((o) => cx + o * s);
        const rays = px.map((x, k) => `<line class="ray" x1="${x}" y1="${gy - 118 * s}" x2="${x + (k - 1.5) * 52}" y2="${gy - 134 * s}" stroke="#a86e17" stroke-width="1.6" opacity="0"/>`).join('');
        art = maizeBackdrop(cx, gy, s) +
          `<g id="rays">${rays}</g>` +
          px.map((x, k) => maizePerson(x, gy, s * .85 * [1, 1.06, .94, 1.02][k], SKINS[k], CLOTHS[k], k)).join('') +
          `<g id="grinder" style="transition:opacity .9s">${xmucane(cx - 92 * s, gy, s * 1.02)}${metate(cx + 8 * s, gy + 8, s * .8)}</g>` +
          `<ellipse id="fog" cx="${cx + 10}" cy="${gy - 150}" rx="${cw * .44}" ry="84" fill="url(#fogOnly)" opacity="0"/>`;
      }
      const st = STATIONS[i];
      const lines = st.verdict.map((v, k) => `<tspan x="0" dy="${k ? 17 : 0}">${v}</tspan>`).join('');
      return `<g>${art}
        <g transform="translate(${cx - cw / 2 + 18} ${topY + 24})">
          <circle r="12" fill="none" stroke="var(--maize-deep)" stroke-width="1.6"/><text text-anchor="middle" dy="4.5" font-family="var(--serif-display)" font-size="13" fill="var(--maize-deep)">${['I', 'II', 'III', 'IV'][i]}</text>
          <text x="22" y="4.5" font-family="var(--mono)" font-size="12.5" letter-spacing="2.5" fill="var(--ink)">${st.name.toUpperCase()}</text></g>
        <g class="verdict" transform="translate(${cx} ${mode === 'row' ? gy + 44 : gy + 38})" text-anchor="middle" font-family="var(--serif)" font-size="${Math.min(13.5, cw / 17).toFixed(1)}" fill="var(--ink-2)" opacity="0">
          <text id="verdict${i}">${lines}</text>
          ${i === 3 ? '<text id="dimLine" y="38" font-style="italic" font-size="12.5" opacity="0"><tspan x="0">Perfect sight, dimmed \u2014</tspan><tspan x="0" dy="15">as a mirror breathed upon.</tspan></text>' : ''}</g>
        <g id="stamp${i}" transform="translate(${cx + cw * .1} ${mode === 'row' ? gy - 192 : gy - 158}) rotate(-7)" opacity="0">
          <rect x="-62" y="-15" width="124" height="30" rx="4" fill="none" stroke="${i === 3 ? 'var(--jade)' : 'var(--cochineal)'}" stroke-width="2.2"/>
          <text text-anchor="middle" dy="5" font-family="var(--mono)" font-size="12" letter-spacing="1.6" fill="${i === 3 ? 'var(--jade)' : 'var(--cochineal)'}">${st.stamp}</text></g>
      </g>`;
    }

    function build() {
      W = stage.clientWidth || 900;
      mode = W >= 720 ? 'row' : 'stack';
      const pad = 0;
      cells = [];
      let grounds = '', body = '';
      if (mode === 'row') {
        H = 448; const cw = W / 4, gy = H - 104;
        for (let i = 0; i < 4; i++) cells.push({ cx: cw * i + cw / 2, gy, cw, top: 0 });
        grounds = groundLine(0, W, gy);
      } else {
        const sh = SH; H = sh * 4 + 12;
        for (let i = 0; i < 4; i++) { const gy = sh * i + sh - 86; cells.push({ cx: W / 2, gy, cw: Math.min(W, 520), top: sh * i }); grounds += groundLine(0, W, gy); }
      }
      body = cells.map((c, i) => stationSVG(i, c.cx, c.gy, c.cw, c.top)).join('');
      svgWrap.innerHTML = `<svg class="scene" viewBox="0 0 ${W} ${H}" role="img" aria-label="Four stations: animals, mud, wood, and maize people at a metate.">
        <defs><radialGradient id="fogOnly"><stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset=".55" stop-color="#ffffff" stop-opacity=".78"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6efdd"/><stop offset="1" stop-color="#e9e0cd"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#sky)"/>
        ${mode === 'row' ? `<path d="M0 ${cells[0].gy} C${W * .18} ${cells[0].gy - 150} ${W * .3} ${cells[0].gy - 96} ${W * .44} ${cells[0].gy - 118} C${W * .56} ${cells[0].gy - 150} ${W * .72} ${cells[0].gy - 84} ${W} ${cells[0].gy - 110} L${W} ${cells[0].gy}Z" fill="#5a9cb4" opacity=".13"/>` + treeline(W, cells[0].gy) : ''}
        ${grounds}${body}</svg>`;
      refs = {
        snd: svgWrap.querySelector('#snd'), mudFig: svgWrap.querySelector('#mudFig'), mudCracks: svgWrap.querySelector('#mudCracks'),
        mudParts: svgWrap.querySelector('#mudParts'), woodFigs: svgWrap.querySelector('#woodFigs'), flood: svgWrap.querySelector('#flood'),
        resin: svgWrap.querySelector('#resinDots'), mano: svgWrap.querySelector('#mano'), manoHit: svgWrap.querySelector('#manoHit'),
        flour: svgWrap.querySelector('#flourPile'), kernels: svgWrap.querySelector('#kernelPile'), fog: svgWrap.querySelector('#fog'),
        xmu: svgWrap.querySelector('#xmuBody'), grinder: svgWrap.querySelector('#grinder'), dimLine: svgWrap.querySelector('#dimLine'),
        rays: [...svgWrap.querySelectorAll('.ray')],
        persons: [...svgWrap.querySelectorAll('.maizePerson')],
        arms: [...svgWrap.querySelectorAll('.maizePerson .arm')],
        verdicts: [0, 1, 2, 3].map((i) => svgWrap.querySelectorAll('.verdict')[i]),
        stamps: [0, 1, 2, 3].map((i) => svgWrap.querySelector('#stamp' + i)),
      };
      frameView();
      refs.persons.forEach((g) => { g.dataset.base = g.getAttribute('transform'); });
      // mud crumble particles
      if (refs.mudParts) refs.mudParts.innerHTML = Array.from({ length: 9 }, (_, k) => `<circle cx="${-30 + k * 8}" cy="-6" r="${2 + (k % 3)}" opacity="0"/>`).join('');
      applyAll();
    }
    function groundLine(x1, x2, gy) {
      let hatch = '', tufts = '';
      for (let x = x1 + 8; x < x2; x += 14) hatch += `<path d="M${x} ${gy + 5} l-5 8" stroke="#b3a888" stroke-width="1.6"/>`;
      for (let x = x1 + 46; x < x2 - 20; x += 97) tufts += `<path d="M${x} ${gy} q-3 -10 -8 -13 M${x + 3} ${gy} q0 -11 3 -15 M${x + 6} ${gy} q4 -9 9 -11" fill="none" stroke="#7d8a5c" stroke-width="1.8" stroke-linecap="round"/>`;
      return `<path d="M${x1} ${gy} L${x2} ${gy}" stroke="#8a7a5c" stroke-width="2.4"/>${hatch}${tufts}<path d="M${x1} ${gy + 15} L${x2} ${gy + 15}" stroke="#cfc3ab" stroke-width="1.2"/>`;
    }
    function treeline(w, gy) {
      let p = '', x = 6;
      const hs = [26, 40, 30, 46, 34, 42, 28, 38];
      hs.forEach((h, i) => { const bw = w / 9; p += `<path d="M${x} ${gy} C${x + bw * .3} ${gy - h},${x + bw * .6} ${gy - h * .8},${x + bw} ${gy}Z" fill="#6a9f88" opacity=".16"/>`; x += bw; });
      return p;
    }
    function setNum(n) { numHolder.innerHTML = ''; numHolder.append(numeral(n, { title: n + ' of nine' })); }
    function status(t) { const s = stage.querySelector('#crStatus'); if (s) s.textContent = t; }

    function applyAll() {
      // verdicts + stamps
      state.tried.forEach((done, i) => {
        if (refs.verdicts?.[i]) refs.verdicts[i].setAttribute('opacity', done ? 1 : 0);
        if (refs.stamps?.[i]) refs.stamps[i].setAttribute('opacity', done ? 1 : 0);
      });
      if (refs.snd) refs.snd.setAttribute('opacity', state.tried[0] ? 1 : 0);
      if (refs.mudFig && state.tried[1]) { const c = cells[1]; refs.mudFig.setAttribute('transform', `translate(${c.cx} ${c.gy + 12}) scale(${figScale(c.cw)} .74)`); }
      if (refs.mudCracks) refs.mudCracks.setAttribute('opacity', state.tried[1] ? 1 : 0);
      if (refs.flood) refs.flood.setAttribute('transform', state.tried[2] ? `translate(0 ${cells[2].gy})` : `translate(0 ${cells[2].gy + 58})`);
      if (refs.resin) refs.resin.setAttribute('opacity', state.tried[2] ? .55 : 0);
      if (refs.woodFigs && state.tried[2]) { const c = cells[2]; refs.woodFigs.setAttribute('transform', `translate(${c.cx} ${c.gy}) rotate(7) `); refs.woodFigs.setAttribute('opacity', .45); }
      // flour + kernels
      const p = state.passes;
      if (refs.flour) refs.flour.setAttribute('transform', `translate(${lerp(52, 0, p / 9)} 0) scale(${.12 + .88 * (p / 9)} 1)`);
      if (refs.kernels) refs.kernels.setAttribute('opacity', 1 - p / 9 * .85);
      setNum(p);
      // maize people
      refs.grinder?.setAttribute('opacity', state.rose ? .3 : 1);
      refs.persons?.forEach((g) => {
        const base = g.dataset.base || g.getAttribute('transform');
        g.setAttribute('transform', state.rose ? base : `${base} translate(0 54)`);
        g.setAttribute('opacity', state.rose ? 1 : 0);
      });
      refs.arms?.forEach((a) => {
        const side = +a.dataset.side; const sx = side * 15, sy = -112;
        a.setAttribute('transform', `translate(${sx} ${sy}) rotate(${state.rose ? side * -30 : side * 8})`);
      });
      refs.rays?.forEach((r) => r.setAttribute('opacity', state.rose && !state.breathed ? .4 : 0));
      if (refs.fog) refs.fog.setAttribute('opacity', state.breathed ? 1 : 0);
      if (refs.dimLine) refs.dimLine.setAttribute('opacity', state.breathed ? 1 : 0);
      // buttons + status
      const next = state.tried.findIndex((t) => !t);
      const grinding = next === 3 || state.rose;
      tryBtn.hidden = grinding;
      grindBtn.hidden = !grinding || state.rose;
      breatheBtn.hidden = !state.rose;
      breatheBtn.disabled = state.breathed;
      numHolder.hidden = !grinding;
      if (grinding) status(`Grind ${p} of 9`);
      else { tryBtn.disabled = false; tryBtn.textContent = STATIONS[next].tryLabel; status(`Try ${next + 1} of 4`); }
    }

    function revealVerdict(i) {
      state.tried[i] = true;
      const v = refs.verdicts?.[i], st = refs.stamps?.[i];
      tween(1.15, (e) => {
        const pop = 1 + Math.sin(clamp(e * 1.15) * Math.PI) * .04;
        if (v) v.setAttribute('opacity', clamp(e * 2));
        if (st) { st.setAttribute('opacity', clamp((e - .35) * 2.4)); st.setAttribute('transform', st.getAttribute('transform').replace(/scale\([\d. ]+\)/, '') + ` scale(${pop})`); }
      }, () => {
        applyAll();
        if (i === 2) { grindBtn.focus(); tween(1.2, () => {}, () => panTo(3)); } // the try button hides after the third try
      });
    }
    function failAnim(i) {
      if (i === 0) {
        if (ctx.reducedMotion) { refs.snd?.setAttribute('opacity', 1); return; }
        tween(1.1, (e) => { refs.snd?.setAttribute('opacity', clamp(e * 2.2)); });
      }
      if (i === 1) {
        const c = cells[1], s = figScale(c.cw);
        const parts = refs.mudParts ? [...refs.mudParts.children] : [];
        tween(1.3, (e) => {
          refs.mudFig?.setAttribute('transform', `translate(${c.cx} ${c.gy + 12 * e}) scale(${s} ${lerp(1, .74, e)})`);
          refs.mudCracks?.setAttribute('opacity', e);
          refs.mudParts?.setAttribute('opacity', 1);
          parts.forEach((p, k) => { p.setAttribute('cy', -6 + e * (16 + (k % 4) * 5)); p.setAttribute('opacity', e * (1 - e) * 3); });
        });
      }
      if (i === 2) {
        const dots = refs.resin;
        tween(1.35, (e) => {
          if (refs.flood) refs.flood.setAttribute('transform', `translate(0 ${cells[2].gy + 58 * (1 - e)})`);
          if (dots) dots.setAttribute('opacity', e * .55);
          if (refs.woodFigs) { refs.woodFigs.setAttribute('transform', `translate(${cells[2].cx} ${cells[2].gy}) rotate(${7 * e})`); refs.woodFigs.setAttribute('opacity', 1 - e * .55); }
        });
      }
    }
    tryBtn.addEventListener('click', () => {
      if (state.busy) return;
      const i = state.tried.findIndex((t) => !t);
      if (i < 0 || i === 3) return;
      state.busy = true; tryBtn.disabled = true;
      ctx.announce(`${STATIONS[i].name}: ${STATIONS[i].verdict.join(' ')} ${STATIONS[i].lacked}.`);
      panTo(i, () => { failAnim(i); revealVerdict(i); state.busy = false; });
    });

    function countPass() {
      if (state.passes >= 9 || !state.tried[2]) return;
      state.passes++;
      ctx.announce(`Grind ${state.passes} of nine.`);
      applyAll();
      if (state.passes >= 9) riseMaize();
    }
    function pumpMano(fromDrag) {
      if (fromDrag || state.busy) return;
      if (ctx.reducedMotion) { countPass(); return; }
      state.busy = true;
      const c = cells[3];
      tween(.55, (e, k) => {
        const x = Math.sin(k * Math.PI * 2) * 40;
        refs.mano?.setAttribute('transform', `translate(${x} -46)`);
        refs.xmu?.setAttribute('transform', `rotate(${Math.sin(k * Math.PI * 2) * 2.2} 0 -30)`);
        if (k > .45 && k < .6 && !pumpMano.counted) { pumpMano.counted = true; }
      }, () => { refs.mano?.setAttribute('transform', 'translate(0 -46)'); refs.xmu?.setAttribute('transform', ''); state.busy = false; if (c) countPass(); });
    }
    grindBtn.addEventListener('click', () => { if (!state.busy) { pumpMano(false); } });

    // The scene SVG is rebuilt on resize, so pointerdown lives on the stable wrapper.
    let manoDrag = null;
    const endDrag = () => {
      if (!manoDrag) return;
      manoDrag = null;
      const mano0 = refs.mano;
      const m = mano0 ? /translate\(([-\d.]+)/.exec(mano0.getAttribute('transform') || '') : null;
      const sx = m && Number.isFinite(+m[1]) ? +m[1] : 0;
      tween(.3, (e) => { refs.mano?.setAttribute('transform', `translate(${sx * (1 - e)} -46)`); }, () => refs.mano?.setAttribute('transform', 'translate(0 -46)'));
    };
    const onManoDown = (ev) => {
      if (!state.tried[2] || state.passes >= 9 || !refs.manoHit) return;
      const r = refs.manoHit.getBoundingClientRect(), pad = 30;
      if (ev.clientX < r.left - pad || ev.clientX > r.right + pad || ev.clientY < r.top - pad || ev.clientY > r.bottom + pad) return;
      manoDrag = { x: ev.clientX, acc: 0, last: ev.clientX };
      ev.preventDefault();
    };
    const onManoMove = (ev) => {
      if (!manoDrag || !refs.mano) return;
      const dx = ev.clientX - manoDrag.x;
      refs.mano.setAttribute('transform', `translate(${Number.isFinite(dx) ? clamp(dx, -52, 52) : 0} -46)`);
      manoDrag.acc += Math.abs(ev.clientX - manoDrag.last); manoDrag.last = ev.clientX;
      if (manoDrag.acc >= 110) { manoDrag.acc = 0; manoDrag.x = ev.clientX; countPass(); }
    };
    svgWrap.addEventListener('pointerdown', onManoDown);
    window.addEventListener('pointermove', onManoMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    function riseMaize() {
      state.tried[3] = true;
      grindBtn.disabled = true;
      ctx.announce('Nine grindings done. Yellow corn, white corn alone for the flesh. They stand, and give thanks.');
      const bases = refs.persons.map((g) => g.dataset.base || (g.dataset.base = g.getAttribute('transform')));
      tween(1.9, (e) => {
        refs.persons.forEach((g, i) => {
          const local = clamp(e * 1.25 - i * .09);
          g.setAttribute('transform', `${bases[i]} translate(0 ${54 * (1 - ease.out(local))})`);
          g.setAttribute('opacity', clamp(local * 1.6));
        });
        refs.arms.forEach((a) => {
          const side = +a.dataset.side;
          a.setAttribute('transform', `translate(${side * 15} -112) rotate(${lerp(side * 8, side * -30, clamp(e * 1.3 - .25))})`);
        });
        refs.rays.forEach((r) => r.setAttribute('opacity', e * .4));
        refs.verdicts[3]?.setAttribute('opacity', clamp((e - .5) * 2));
        refs.stamps[3]?.setAttribute('opacity', clamp((e - .62) * 2.6));
      }, () => { state.rose = true; applyAll(); breatheBtn.focus?.(); }, ease.out);
    }
    breatheBtn.addEventListener('click', () => {
      if (!state.rose || state.breathed) return;
      state.breathed = true;
      ctx.announce('Their sight was perfect \u2014 then dimmed, as a mirror breathed upon. Now they see only what is close.');
      tween(1.4, (e) => {
        if (refs.fog) refs.fog.setAttribute('opacity', e);
        refs.rays.forEach((r) => r.setAttribute('opacity', (1 - e) * .4));
        if (refs.dimLine) refs.dimLine.setAttribute('opacity', clamp((e - .4) * 2));
      }, () => applyAll(), ease.inOut);
    });

    let roPending = false;
    const ro = new ResizeObserver(() => { if (roPending) return; roPending = true; requestAnimationFrame(() => { roPending = false; const w = stage.clientWidth; if (w && Math.abs(w - W) > 2) build(); }); });
    ro.observe(stage);
    build();
    return {
      pause, resume,
      destroy() {
        destroyed = true; pause(); ro.disconnect();
        window.removeEventListener('pointermove', onManoMove); window.removeEventListener('pointerup', endDrag); window.removeEventListener('pointercancel', endDrag);
      },
    };
  },
};


