// sprout — "The corn comes back."
// Tedlock, Popol Vuh pp. 116, 130-132, 139-140: each twin plants an ear in the
// middle of the inside of their house; it dries at their death, their bones are
// ground like hard corn and spilled in the river, they return on the fifth day,
// and the ears sprout again — named Living Ears of Green Corn.
import { el, clamp, lerp, ease } from '../lib/core.js';

const PHASES = [
  { until: .22, label: 'Planted in the center of their grandmother\u2019s house' },
  { until: .45, label: 'Dried up \u2014 \u201cPerhaps they died\u201d' },
  { until: .62, label: 'Below, the twins\u2019 bones are ground like corn and spilled in the river' },
  { until: .8, label: 'On the fifth day the twins reappear \u2014 the corn sprouts again' },
  { until: 1.01, label: 'Living Ears of Green Corn' },
];

function ear(x, y, h, lean, dry) {
  const gid = dry ? 'earDry' : 'earGreen';
  let kernels = '';
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const yy = -h * .16 - r * h * .098;
    for (let c = -1; c <= 1; c++) kernels += `<ellipse cx="${c * 6.4}" cy="${yy.toFixed(1)}" rx="2.7" ry="3.8" fill="${dry ? '#a86e17' : '#c98f2a'}" opacity=".5"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${lean})">
    <path d="M-11 -2 C-12 -${h * .5} -7 -${h * .88} 0 -${h} C7 -${h * .88} 12 -${h * .5} 11 -2Z" fill="url(#${gid})"/>
    ${kernels}
    <path d="M-10 -3 C-19 -14 -17 -30 -8 -${h * .46} C-5 -26 -6 -12 -3 -2Z" fill="${dry ? '#b39a68' : '#9fbf8a'}" opacity=".95"/>
    <path d="M10 -3 C19 -14 17 -30 8 -${h * .46} C5 -26 6 -12 3 -2Z" fill="${dry ? '#a8905c' : '#8fb57c'}" opacity=".95"/>
    <path d="M-2 -${h} C-6 -${h + 9} -3 -${h + 14} -7 -${h + 17} M2 -${h} C2 -${h + 10} 7 -${h + 14} 5 -${h + 19}" fill="none" stroke="${dry ? '#c9b183' : '#e8d9a0'}" stroke-width="1.8" stroke-linecap="round"/>
  </g>`;
}
function leaf(len, wid) {
  let veins = '';
  for (let i = 1; i <= 4; i++) { const x = len * i / 5.4, y = -len * .028 * i; veins += `<path d="M${x} ${y} L${x + len * .07} ${y - wid * .45}" stroke="#bcd3a8" stroke-width="1.3" opacity=".5"/>`; }
  const droop = -len * .16;
  return `<path d="M0 0 C${len * .28} ${-wid} ${len * .62} ${-wid * .62} ${len} ${droop} C${len * .62} ${wid * .34} ${len * .3} ${wid * .5} 0 0Z" fill="url(#leafGrad)"/>
    <path d="M3 0 C${len * .4} ${-len * .06} ${len * .7} ${-len * .1} ${len * .97} ${droop}" fill="none" stroke="#dcebc8" stroke-width="2.2" stroke-linecap="round"/>${veins}`;
}
function tassel(h) {
  let branches = '';
  for (let i = 0; i < 5; i++) {
    const a = -42 + i * 21, len = h * (.52 - Math.abs(i - 2) * .08);
    const ex = Math.sin(a * Math.PI / 180) * len, ey = -Math.cos(a * Math.PI / 180) * len;
    branches += `<path d="M0 2 C${ex * .4} ${ey * .5} ${ex * .8} ${ey * .82} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="#d8c38c" stroke-width="2" stroke-linecap="round"/>
      <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="2" fill="#c9a84c"/><circle cx="${(ex * .6).toFixed(1)}" cy="${(ey * .6).toFixed(1)}" r="1.5" fill="#e2c878"/>`;
  }
  return `<g>${branches}<path d="M-2.4 0 C-1.6 ${-h * .7} 0 ${-h} .8 ${-h * 1.05} C2.2 ${-h} 2.4 ${-h * .6} 2.4 0Z" fill="#d8c38c"/></g>`;
}
function plant(bx, by, stalkH, scaleF, delay, withEar) {
  const nodes = [.16, .3, .44, .58, .72, .85];
  const angles = [146, 24, 166, 38, 158, 30];
  const leaves = nodes.map((f, i) => {
    const side = i % 2 ? 1 : -1;
    const ang = angles[i];
    const len = stalkH * [.5, .56, .52, .47, .4, .32][i] * scaleF;
    return `<g class="leaf" data-node="${i}" data-base="translate(${side * 2} ${-stalkH * f}) rotate(${ang}) scale(1)" transform="translate(${side * 2} ${-stalkH * f}) rotate(${ang}) scale(0)">${leaf(len, len * .16)}</g>`;
  }).join('');
  let rings = '';
  nodes.forEach((f) => { rings += `<ellipse cx="0" cy="${-stalkH * f}" rx="6.5" ry="2.6" fill="#5d7d4a"/>`; });
  const earOnPlant = withEar ? `<g class="plantEar" transform="translate(7 ${-stalkH * .42}) rotate(-30)">${ear(0, 0, 82, 0, false)}
    <path d="M-8 -8 C-26 -20 -30 -38 -22 -54 C-12 -40 -8 -22 -8 -8Z" fill="#8fb57c" opacity=".9"/>
    <g class="silk" opacity="0" fill="none" stroke="#e8d9a0" stroke-width="2.2" stroke-linecap="round">
    <path d="M2 -82 C-4 -100 -14 -108 -24 -112 M6 -80 C6 -98 14 -108 24 -114 M-2 -84 C-12 -96 -22 -100 -32 -100"/></g></g>` : '';
  return `<g class="stalkPlant" data-delay="${delay}" data-stalk="${stalkH}" transform="translate(${bx} ${by})">
    <g class="growG">
      <path d="M-5.5 0 L-4 ${-stalkH} L4 ${-stalkH} L5.5 0Z" fill="url(#stalkGrad)"/>${rings}
      ${leaves}${earOnPlant}
      <g class="tasselG" transform="translate(0 ${-stalkH}) scale(0)">${tassel(stalkH * .2)}</g>
    </g></g>`;
}

export default {
  id: 'sprout',
  title: 'The corn comes back',
  caption: 'Scrub, or press on: while the twins die below, the ears they planted in the house dry \u2014 then sprout again.',
  mount(stage, ctx) {
    stage.classList.add('a-sprout');
    ctx.frame.classList.add('dark');
    const style = el('style');
    style.textContent = `
      .a-sprout{background:#171310;position:relative}
      .a-sprout svg.scene{display:block;width:100%;height:auto}
      .a-sprout .wrap{position:relative}
      .a-sprout input.slider{-webkit-appearance:none;appearance:none;background:transparent;height:28px}
      .a-sprout input.slider::-webkit-slider-runnable-track{height:5px;border-radius:3px;background:rgba(243,236,223,.28)}
      .a-sprout input.slider::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:var(--maize);border:2px solid #171310;margin-top:-6.5px}
      .a-sprout input.slider::-moz-range-track{height:5px;border-radius:3px;background:rgba(243,236,223,.28)}
      .a-sprout input.slider::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:var(--maize);border:2px solid #171310}
      .a-sprout .phase{position:absolute;top:12px;left:16px;max-width:min(430px,86%);pointer-events:none}
      .a-sprout .phase .t{font:italic 400 17px/1.4 var(--serif);color:#f0e6d2;text-shadow:0 1px 10px rgba(0,0,0,.7)}
      .a-sprout .s-head{margin:0;padding:16px 16px 10px;font-size:clamp(1.65rem,3.5vw,2.65rem);color:var(--paper)}
      .a-sprout .src{font:500 11px/1.4 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:rgba(230,205,160,.7);padding:10px 16px}
      .a-sprout .payoff{position:absolute;left:6%;top:34%;max-width:30%;text-align:left;pointer-events:none;font:italic 400 clamp(17px,3.4vw,24px)/1.35 var(--serif);color:#f6efdd;text-shadow:0 2px 14px rgba(0,0,0,.85);padding:0 16px}
      .a-sprout .names{position:absolute;left:0;right:0;bottom:18px;text-align:center;pointer-events:none;font:500 11px/1.5 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:rgba(190,215,170,.92);text-shadow:0 1px 8px rgba(0,0,0,.85);padding:0 12px}
      @media (max-width:640px){ .a-sprout .payoff{left:12px;right:12px;top:auto;bottom:88px;max-width:none;text-align:center;background:rgba(23,19,16,.78);border-radius:6px;padding:6px 10px} }
    `;
    stage.append(style);
    const head = el('h3', { class: 's-head' }, 'The corn comes back');
    const phaseEl = el('div', { class: 'phase' }, el('div', { class: 't' }));
    const src = el('div', { class: 'src' }, 'Source \u00b7 Tedlock, Popol Vuh, pp. 116, 130\u2013132, 139\u2013140');
    const payoffEl = el('div', { class: 'payoff', style: { opacity: 0 } }, 'What is ground like corn can sprout again.');
    const namesEl = el('div', { class: 'names', style: { opacity: 0 } }, 'Middle of the House \u00b7 Middle of the Harvest \u00b7 Bed of Earth \u00b7 Living Ears of Green Corn');
    const svgWrap = el('div');
    const slider = el('input', { class: 'slider', type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Scrub through the years: planted, dried, ground like corn, sprouting again' });
    const stepBtn = el('button', { class: 'btn maize', type: 'button' }, 'Let the corn dry');
    const resetBtn = el('button', { class: 'btn', type: 'button' }, 'Start over');
    const controls = el('div', { class: 'controls' }, stepBtn, resetBtn, slider);
    const wrap = el('div', { class: 'wrap' }, svgWrap, phaseEl, payoffEl, namesEl);
    stage.append(head, wrap, src, controls);

    let t = 0, W = 0, H = 0, refs = {}, lastPhase = -1, fullPNow = 0;
    let tweens = [], raf = 0, lastTs = 0, tSec = 0, destroyed = false;

    function build() {
      W = stage.clientWidth || 900;
      H = W < 720 ? 560 : Math.round(clamp(W * .5, 430, 600));
      const floorY = H - 96, cx = W * (W < 720 ? .5 : .52), moundTop = floorY - 14;
      const hx = Math.max(52, W * .15);
      let pebbles = '', hatch = '';
      let v = 99; const rnd = () => ((v = (v * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < 30; i++) pebbles += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(floorY + 8 + rnd() * 52).toFixed(0)}" r="${1.4 + rnd() * 2.2}" fill="#3a2d20"/>`;
      for (let x = 8; x < W; x += 17) hatch += `<path d="M${x} ${floorY + 6} l-6 9" stroke="#2e2419" stroke-width="1.6"/>`;
      let plank = '';
      for (let x = 24; x < W; x += 74) plank += `<path d="M${x} 30 L${x} ${floorY}" stroke="#ffffff" stroke-width="1" opacity=".045"/>`;
      const specks = Array.from({ length: 12 }, (_, i) => `<circle cx="${cx - 130 + (i * 53) % 260}" cy="${H - 30 + (i % 3) * 9}" r="${2 + (i % 3)}" fill="#e9e0cd" opacity=".8"/>`).join('');
      svgWrap.innerHTML = `<svg class="scene" viewBox="0 0 ${W} ${H}" role="img" aria-label="Inside a house at night: two ears of corn planted in the earth floor grow tall and green.">
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2118"/><stop offset="1" stop-color="#1a140f"/></linearGradient>
          <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d2c1e"/><stop offset="1" stop-color="#241a11"/></linearGradient>
          <radialGradient id="glow"><stop offset="0" stop-color="#e2a63c" stop-opacity=".55"/><stop offset="1" stop-color="#e2a63c" stop-opacity="0"/></radialGradient>
          <linearGradient id="earGreen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e2b34c"/><stop offset=".5" stop-color="#f2cd72"/><stop offset="1" stop-color="#d9a63a"/></linearGradient>
          <linearGradient id="earDry" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c2a15e"/><stop offset=".5" stop-color="#d9bd85"/><stop offset="1" stop-color="#b08e4c"/></linearGradient>
          <linearGradient id="leafGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3e6b47"/><stop offset="1" stop-color="#5d8a52"/></linearGradient>
          <linearGradient id="stalkGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d9a68"/><stop offset=".5" stop-color="#9dbb84"/><stop offset="1" stop-color="#6d8a58"/></linearGradient>
          <linearGradient id="riverG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c4a55"/><stop offset="1" stop-color="#16272e"/></linearGradient>
        </defs>
        <rect width="${W}" height="${floorY}" fill="url(#wall)"/>${plank}
        <path d="M0 0 L${W * .34} 58 L${W * .66} 58 L${W} 0Z" fill="#120d09"/>
        <path d="M14 6 L${W * .3} 62 M${W - 14} 6 L${W * .7} 62" stroke="#4a3421" stroke-width="9" stroke-linecap="round"/>
        <path d="M${W * .3} 62 L${W * .7} 62" stroke="#4a3421" stroke-width="8" stroke-linecap="round"/>
        <path d="M8 ${floorY} L8 44 M${W - 8} ${floorY} L${W - 8} 44" stroke="#3d2b1a" stroke-width="11"/>
        <g transform="translate(${W * .84} ${floorY - 118})" opacity=".8">
          <path d="M-52 0 L52 0" stroke="#4a3421" stroke-width="6" stroke-linecap="round"/>
          <path d="M-38 0 C-40 -16 -28 -22 -20 -22 C-12 -22 -6 -14 -8 0Z" fill="#3a2a1a"/>
          <path d="M-2 0 C-4 -20 8 -28 16 -26 C24 -24 24 -10 20 0Z" fill="#332619"/>
          <circle cx="38" cy="-12" r="11" fill="#3a2a1a"/><path d="M48 -22 C52 -14 52 -6 48 0" fill="none" stroke="#2e2115" stroke-width="4"/>
        </g>
        <rect y="${floorY}" width="${W}" height="${H - floorY}" fill="url(#floorG)"/>${hatch}${pebbles}
        <circle id="hearthGlow" cx="${hx}" cy="${floorY - 26}" r="${170}" fill="url(#glow)"/>
        <g transform="translate(${hx} ${floorY})">
          <ellipse cx="0" cy="-2" rx="34" ry="7" fill="#0c0a08"/>
          <path d="M-30 -4 a10 8 0 0 1 20 0 a10 8 0 0 1 18 0 a9 7 0 0 1 16 -2 l2 10 l-56 0Z" fill="#241a12"/>
          <g id="flames">
            <path d="M-10 -6 C-16 -26 -8 -40 0 -52 C8 -40 16 -26 10 -6Z" fill="#c96a2c"/>
            <path d="M-5 -6 C-8 -20 -3 -30 1 -38 C6 -28 8 -18 5 -6Z" fill="#e2a63c"/>
            <path d="M-1 -6 C-2 -13 1 -18 2 -22 C4 -16 4 -10 2 -6Z" fill="#f6dd9a"/>
          </g>
          <path d="M-14 -4 L16 -4" stroke="#0c0a08" stroke-width="4" stroke-linecap="round"/>
        </g>
        <g id="river" opacity=".15">
          <path d="M0 ${H - 38} C${W * .25} ${H - 50} ${W * .45} ${H - 28} ${W * .7} ${H - 42} C${W * .88} ${H - 52} ${W * .96} ${H - 36} ${W} ${H - 40} L${W} ${H} L0 ${H}Z" fill="url(#riverG)"/>
          <path d="M0 ${H - 38} C${W * .25} ${H - 50} ${W * .45} ${H - 28} ${W * .7} ${H - 42} C${W * .88} ${H - 52} ${W * .96} ${H - 36} ${W} ${H - 40}" fill="none" stroke="#6fa3b5" stroke-width="2" opacity=".6"/>
          <g id="riverSpecks">${specks}</g>
        </g>
        <ellipse id="lightPool" cx="${cx}" cy="${floorY + 6}" rx="${W * .3}" ry="26" fill="#e2a63c" opacity=".13"/>
        <ellipse cx="${cx}" cy="${floorY + 2}" rx="118" ry="17" fill="#17100a"/>
        <ellipse cx="${cx}" cy="${floorY - 4}" rx="104" ry="14" fill="#4a3421"/>
        <g id="flourMound" opacity="0">
          <path d="M${cx - 66} ${moundTop + 2} C${cx - 40} ${moundTop - 12} ${cx - 14} ${moundTop - 9} ${cx + 8} ${moundTop - 13} C${cx + 34} ${moundTop - 10} ${cx + 58} ${moundTop - 8} ${cx + 68} ${moundTop + 2} C${cx + 40} ${moundTop + 7} ${cx - 34} ${moundTop + 7} ${cx - 66} ${moundTop + 2}Z" fill="#e6d7b8"/>
          <circle cx="${cx - 30}" cy="${moundTop - 5}" r="2" fill="#c9a84c"/><circle cx="${cx + 6}" cy="${moundTop - 8}" r="1.7" fill="#c9a84c"/><circle cx="${cx + 36}" cy="${moundTop - 4}" r="2.2" fill="#b39a68"/><circle cx="${cx - 4}" cy="${moundTop - 2}" r="1.5" fill="#b39a68"/>
        </g>
        <g transform="translate(${W * .3} 60)" opacity=".75">
          <path d="M0 0 L0 30" stroke="#8a6a4b" stroke-width="2.4"/>
          ${ear(-17, 30, 44, 168, true)}${ear(0, 34, 50, 180, true)}${ear(18, 28, 40, 193, true)}
        </g>
        <g id="shoot" transform="translate(${cx - 6} ${moundTop}) scale(0)">
          <path d="M0 0 C-4 -22 -14 -34 -26 -40 C-14 -40 -3 -28 0 -12Z" fill="#6a9f6a"/>
          <path d="M0 0 C5 -26 16 -38 28 -42 C16 -40 4 -26 1 -10Z" fill="#7fae72"/>
        </g>
        <g id="earsGreen">${ear(cx - 32, moundTop + 4, 118, -7, false)}${ear(cx + 36, moundTop + 4, 110, 6, false)}</g>
        <g id="earsDry" opacity="0">${ear(cx - 32, moundTop + 4, 118, -7, true)}${ear(cx + 36, moundTop + 4, 110, 6, true)}</g>
        <g id="dust" fill="#e9e0cd" opacity="0">${Array.from({ length: 10 }, (_, i) => `<circle cx="${cx - 60 + i * 14}" cy="${moundTop - 10 - (i % 3) * 14}" r="${2 + (i % 3)}"/>`).join('')}</g>
        ${plant(cx - 12, moundTop, Math.min(H * .62, 360), 1, 0, true)}
        ${plant(cx + 46, moundTop + 2, Math.min(H * .5, 290), .82, .12, false)}
        <g transform="translate(${cx + 128} ${floorY + 2})">
          <path d="M-16 -12 L-10 0 L10 0 L16 -12Z" fill="#332619"/>
          <ellipse cx="0" cy="-13" rx="16" ry="4.5" fill="#4a3421"/>
          <circle cx="-6" cy="-14" r="2.4" fill="#8a6238"/><circle cx="4" cy="-15" r="2.2" fill="#a87c48"/>
        </g>
        <path id="smoke" d="M${cx + 128} ${moundTop - 16} C${cx + 112} ${moundTop - 60} ${cx + 146} ${moundTop - 92} ${cx + 128} ${moundTop - 128} C${cx + 118} ${moundTop - 152} ${cx + 136} ${moundTop - 170} ${cx + 130} ${moundTop - 196}" fill="none" stroke="#cfc3ab" stroke-width="2.4" stroke-linecap="round" opacity="0"/>
      </svg>`;
      refs = {
        green: svgWrap.querySelector('#earsGreen'), dry: svgWrap.querySelector('#earsDry'),
        flour: svgWrap.querySelector('#flourMound'), dust: svgWrap.querySelector('#dust'), shoot: svgWrap.querySelector('#shoot'),
        river: svgWrap.querySelector('#river'), specks: svgWrap.querySelector('#riverSpecks'),
        glow: svgWrap.querySelector('#hearthGlow'), flames: svgWrap.querySelector('#flames'), smoke: svgWrap.querySelector('#smoke'),
        plants: [...svgWrap.querySelectorAll('.stalkPlant')],
        pivot: { x: cx, y: moundTop },
      };
      lastPhase = -1;
      render();
    }

    const seg = (a, b) => ease.inOut(clamp((t - a) / (b - a)));
    function render() {
      const dryP = seg(0, .26), groundP = seg(.24, .54), sproutP = seg(.5, .72), fullP = seg(.68, 1);
      fullPNow = fullP;
      if (refs.green) refs.green.setAttribute('opacity', 1 - dryP);
      const pv = refs.pivot || { x: 0, y: 0 };
      if (refs.dry) {
        refs.dry.setAttribute('opacity', dryP * (1 - groundP * .8));
        refs.dry.setAttribute('transform', `translate(${pv.x} ${pv.y + groundP * 12}) scale(1 ${1 - groundP * .45}) translate(${-pv.x} ${-pv.y})`);
      }
      if (refs.flour) { refs.flour.setAttribute('opacity', groundP * (1 - fullP * .7)); refs.flour.setAttribute('transform', `translate(${pv.x} ${pv.y}) scale(${.3 + groundP * .7} 1) translate(${-pv.x} ${-pv.y})`); }
      if (refs.dust) refs.dust.setAttribute('opacity', groundP * (1 - sproutP) * .45);
      if (refs.shoot) { refs.shoot.setAttribute('transform', `translate(${pv.x - 6} ${pv.y}) scale(${ease.out(sproutP) * (1 - fullP * .5)})`); refs.shoot.setAttribute('opacity', sproutP * (1 - fullP * .7)); }
      if (refs.river) refs.river.setAttribute('opacity', .15 + .8 * groundP * (1 - fullP * .35));
      if (refs.specks) refs.specks.setAttribute('transform', `translate(0 ${groundP * 20})`);
      refs.plants?.forEach((p) => {
        const delay = +p.dataset.delay || 0;
        const fp = ease.out(clamp(fullP - delay));
        const grow = p.querySelector('.growG');
        if (grow) grow.setAttribute('transform', `scale(1 ${.06 + .94 * fp})`);
        p.querySelectorAll('.leaf').forEach((lf) => {
          const idx = +lf.dataset.node;
          const lp = ease.out(clamp(fp * 1.55 - idx * .1 - delay * .4));
          lf.setAttribute('transform', `${lf.dataset.base} scale(${lp})`);
        });
        const tg = p.querySelector('.tasselG');
        if (tg) tg.setAttribute('transform', `translate(0 ${-p.dataset.stalk}) scale(${ease.out(clamp((fp - .62) * 2.4))})`);
        const pe = p.querySelector('.plantEar');
        if (pe) pe.setAttribute('opacity', clamp((fp - .5) * 2.2));
        const silk = p.querySelector('.silk');
        if (silk) silk.setAttribute('opacity', clamp((fp - .72) * 3));
        p.setAttribute('opacity', fp <= 0 ? 0 : 1);
      });
      if (refs.smoke) refs.smoke.setAttribute('opacity', clamp((fullP - .45) * 1.8) * .75);
      payoffEl.style.opacity = clamp((fullP - .8) * 4);
      namesEl.style.opacity = clamp((fullP - .9) * 8);
      const pi = PHASES.findIndex((p) => t < p.until);
      const idx = pi < 0 ? PHASES.length - 1 : pi;
      if (idx !== lastPhase) {
        lastPhase = idx;
        phaseEl.children[0].textContent = PHASES[idx].label;
        stepBtn.textContent = t >= .999 ? 'It has come back' : ['Let the corn dry', 'Go down to the river', 'Wait for the fifth day', 'Let it sprout again', 'It has come back'][idx];
        stepBtn.disabled = t >= .999;
      }
      if (document.activeElement !== slider) slider.value = Math.round(t * 1000);
    }

    function animateTo(target, dur = 1.1) {
      if (ctx.reducedMotion) { t = target; render(); return; }
      const from = t;
      tweens.length = 0;
      tweens.push({ t: 0, dur, fn: (e) => { t = lerp(from, target, e); render(); } });
      ensureLoop();
    }
    const MILES = [0, .3, .55, .75, 1];
    stepBtn.addEventListener('click', () => {
      const next = MILES.find((m) => m > t + .01);
      if (next == null) return;
      animateTo(next, next === 1 ? 2.2 : 1.3);
      const pi = PHASES.findIndex((p) => next < p.until);
      ctx.announce(PHASES[pi < 0 ? 4 : pi].label + '.');
    });
    resetBtn.addEventListener('click', () => { animateTo(0, 1); ctx.announce('Back to the planting.'); });
    slider.addEventListener('input', () => { tweens.length = 0; t = +slider.value / 1000; render(); });

    function frame(now) {
      if (destroyed) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - (lastTs || now)) / 1000 || 0); lastTs = now; tSec += dt;
      tweens = tweens.filter((tw) => { tw.t += dt; const k = clamp(tw.t / tw.dur); tw.fn(ease.inOut(k)); return k < 1; });
      if (!ctx.reducedMotion) {
        const fl = Math.sin(tSec * 9.3) * .5 + Math.sin(tSec * 23.7) * .3 + Math.sin(tSec * 4.1) * .2;
        if (refs.glow) refs.glow.setAttribute('opacity', .82 + fl * .16);
        if (refs.flames) refs.flames.setAttribute('transform', `translate(0 ${fl * 1.6}) scale(1 ${1 + fl * .045})`);
        if (refs.smoke && fullPNow > .4) refs.smoke.setAttribute('opacity', clamp((fullPNow - .45) * 1.8) * (.55 + Math.sin(tSec * 1.7) * .18));
      }
    }
    function ensureLoop() { if (!raf && !destroyed) { lastTs = 0; raf = requestAnimationFrame(frame); } }
    const pause = () => { cancelAnimationFrame(raf); raf = 0; };
    const resume = () => ensureLoop();

    let roPending = false, roRaf = 0;
    const ro = new ResizeObserver(() => { if (roPending) return; roPending = true; roRaf = requestAnimationFrame(() => { roPending = false; const w = stage.clientWidth; if (!destroyed && w && Math.abs(w - W) > 2) build(); }); });
    ro.observe(stage);
    build();
    ensureLoop();
    return {
      pause, resume,
      destroy() { destroyed = true; pause(); ro.disconnect(); cancelAnimationFrame(roRaf); },
    };
  },
};

