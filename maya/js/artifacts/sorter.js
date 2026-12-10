// "What ended around AD 900?" Eleven museum tags to file under ENDED or CONTINUED. Drag, tap and choose, or use the keyboard.
// Every verdict line is sourced to class material. The caveat about the southern lowlands is on the page from the start.
import { el, ease, clamp, rng } from '../lib/core.js';

const CSS = `
.a-sorter { color: var(--ink); }
.a-sorter .s-body { padding: 1.05rem 1.1rem .1rem; }
.a-sorter .s-q { margin: 0 0 1.1rem; font: 420 clamp(1.5rem, 3.6vw, 2.2rem)/1.05 var(--serif-display); letter-spacing: -.012em; font-variation-settings: 'SOFT' 60; }
.a-sorter .s-tray { display: grid; grid-template-columns: repeat(auto-fill, minmax(14.5rem, 1fr)); gap: .9rem 1.1rem; padding: 0 0 .3rem 1rem; min-height: 4rem; align-items: start; }
.a-sorter .s-tray:empty { display: none; }
.a-sorter .s-bins { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem; margin: 1.1rem 0 .2rem; }
.a-sorter .s-tray:empty + .s-bins { margin-top: 0; }
.a-sorter .s-bin { position: relative; border-radius: 6px; padding: .8rem .85rem .9rem 1.55rem; min-height: 9rem;
  background: linear-gradient(180deg, color-mix(in srgb, var(--soil) 13%, var(--paper-2)), color-mix(in srgb, var(--soil) 7%, var(--paper-2)));
  box-shadow: inset 0 4px 12px rgba(40, 28, 12, .26), inset 0 -1px 0 rgba(255, 255, 255, .5), 0 1px 0 rgba(255, 255, 255, .6);
  border: 1px solid color-mix(in srgb, var(--ink) 16%, transparent); transition: outline-color .25s var(--ease), background .25s var(--ease); outline: 2px solid transparent; outline-offset: 2px; }
.a-sorter .s-bin::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 7px; border-radius: 6px 0 0 6px; background: var(--hue); opacity: .85; }
.a-sorter .s-bin.aim { outline-color: color-mix(in srgb, var(--hue) 55%, transparent); animation: s-aim 1.6s var(--ease) infinite; }
.a-sorter .s-bin.over { outline: 2px dashed var(--hue); background: color-mix(in srgb, var(--hue) 9%, var(--paper-2)); animation: none; }
@keyframes s-aim { 50% { outline-color: color-mix(in srgb, var(--hue) 20%, transparent); } }
.a-sorter .s-plate { appearance: none; display: inline-flex; align-items: baseline; gap: .7rem; margin: 0 0 .9rem -1rem; padding: .42rem .9rem .4rem; border: 1px solid #8a6a2b; border-radius: 3px; cursor: pointer;
  background: linear-gradient(180deg, #ecd197, #cfa95d 55%, #c29a4d); color: #2a1f10; font: 600 .76rem/1 var(--mono); letter-spacing: .16em; text-transform: uppercase;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .65), 0 2px 5px rgba(40, 28, 12, .35); text-shadow: 0 1px 0 rgba(255, 255, 255, .35); }
.a-sorter .s-plate:disabled { cursor: default; }
.a-sorter .s-slots { display: grid; gap: .8rem; align-content: start; }
.a-sorter .s-slots:empty::before { content: ''; display: block; height: 4.4rem; border: 1.5px dashed color-mix(in srgb, var(--hue) 45%, transparent); border-radius: 4px; }
/* the tag */
.a-sorter .s-wrap { position: relative; --rot: 0deg; touch-action: pan-y; cursor: grab; user-select: none; -webkit-user-select: none; }
.a-sorter .s-card { position: relative; transform: rotate(var(--rot)); transition: transform .3s var(--ease), filter .3s var(--ease); filter: drop-shadow(0 1px 0 rgba(40, 28, 12, .28)) drop-shadow(0 7px 7px rgba(40, 28, 12, .16)); }
.a-sorter .s-card::before { content: ''; position: absolute; left: -16px; top: 50%; width: 34px; height: 2px; z-index: 2; pointer-events: none; transform-origin: right center; transform: translateY(-1px) rotate(-19deg);
  background: repeating-linear-gradient(90deg, #8b6a3f 0 2px, #b0895a 2px 4px); border-radius: 1px; }
.a-sorter .s-wrap:hover .s-card { transform: rotate(0deg) translateY(-1px); }
.a-sorter .s-wrap.drag { z-index: 60; cursor: grabbing; }
.a-sorter .s-wrap.drag .s-card { transform: rotate(2.5deg); filter: drop-shadow(0 18px 14px rgba(40, 28, 12, .3)); }
.a-sorter .s-wrap.ph { visibility: hidden; }
.a-sorter .s-wrap.done { cursor: default; }
.a-sorter .s-wrap.done .s-card { transform: none; }
.a-sorter .s-tag { appearance: none; display: block; width: 100%; margin: 0; border: 0; text-align: left; position: relative; cursor: inherit; color: var(--ink); font: inherit;
  padding: .5rem .8rem .55rem 2.75rem;
  background: var(--noise), linear-gradient(100deg, #f0e4c4, #e7d7ae);
  clip-path: polygon(15px 0, 100% 0, 100% 100%, 15px 100%, 0 calc(100% - 15px), 0 15px); }
.a-sorter .s-tag::before { content: ''; position: absolute; left: .55rem; top: 50%; width: 1.5rem; height: 1.5rem; margin-top: -.75rem; border-radius: 50%;
  background: radial-gradient(circle, #2c2218 0 .33rem, #b9a574 .35rem, #f6eed6 .5rem, #d9c9a0 .62rem, transparent .66rem); }
.a-sorter .s-tag::after { content: ''; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 0 0 var(--mayablue); transition: box-shadow .2s var(--ease); }
.a-sorter .s-wrap.sel .s-card { transform: rotate(0deg) translateY(-2px); }
.a-sorter .s-wrap.sel .s-tag::after { box-shadow: inset 0 0 0 2.5px var(--mayablue); }
.a-sorter .s-tag:focus-visible { outline: none; }
.a-sorter .s-tag:focus-visible::after { box-shadow: inset 0 0 0 2.5px var(--ink); }
.a-sorter .s-title { display: block; font: 480 1.06rem/1.12 var(--serif-display); letter-spacing: -.006em; font-variation-settings: 'SOFT' 50; }
.a-sorter .s-stamp { position: absolute; right: .7rem; top: 50%; padding: .28rem .5rem .24rem; border: 1.6px solid var(--hue); border-radius: 3px; color: var(--hue); font: 600 .74rem/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; opacity: 0; transform: translateY(-50%) rotate(-5deg) scale(1.12); mix-blend-mode: multiply; background: rgba(255, 255, 255, .22); transition: opacity .35s var(--ease), transform .4s var(--ease); }
.a-sorter .s-wrap.done .s-stamp { opacity: 1; transform: translateY(-50%) rotate(-5deg) scale(1); }
.a-sorter .s-wrap.done .s-tag { padding-right: 6.6rem; }
.a-sorter .s-acts { display: flex; gap: .4rem; flex-wrap: wrap; padding: .55rem 0 0 1rem; }
.a-sorter .s-acts[hidden] { display: none; }
.a-sorter .s-acts .btn { min-height: 2.1rem; padding: .5rem .75rem .48rem; font-size: .7rem; }
.a-sorter .s-ev { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .5s var(--ease); }
.a-sorter .s-wrap.done .s-ev { grid-template-rows: 1fr; }
.a-sorter .s-ev > div { overflow: hidden; }
.a-sorter .s-ev p { margin: .55rem 0 0 1rem; padding: .1rem 0 .15rem .75rem; border-left: 2px solid var(--hue); font: 400 .95rem/1.42 var(--serif); color: var(--ink); hyphens: manual; }
.a-sorter .s-ev .s-moved { display: block; margin: .45rem 0 0 1rem; font: 600 .7rem/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--cochineal); }
.a-sorter .s-ev cite { display: block; margin-top: .25rem; font: 500 .7rem/1.35 var(--mono); letter-spacing: .04em; font-style: normal; color: var(--ink-3); }
.a-sorter .s-ev + .s-ev { margin-top: 0; }
.a-sorter .s-tally { margin: 1.3rem 0 0; padding: 1rem 0 0; border-top: 1.5px solid var(--ink); display: none; }
.a-sorter .s-tally.on { display: block; animation: s-rise .6s var(--ease); }
@keyframes s-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.a-sorter .s-score { margin: 0 0 .35rem; font: 500 .72rem/1.3 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.a-sorter .s-point { margin: 0; max-width: 46rem; font: 400 1.18rem/1.45 var(--serif); }
.a-sorter .s-point b { font-weight: 620; }
.a-sorter .s-point em { font-style: normal; font: 420 1.45rem/1.2 var(--serif-display); display: block; margin-top: .55rem; letter-spacing: -.01em; }
.a-sorter .s-caveat { position: relative; margin: 1.3rem 0 0; padding: .8rem 1rem .85rem 1.2rem; max-width: 48rem; border: 1px solid color-mix(in srgb, var(--mayablue) 55%, var(--ink) 10%); border-radius: 3px; background: color-mix(in srgb, var(--mayablue) 9%, var(--paper)); transition: box-shadow .5s var(--ease); }
.a-sorter .s-caveat.look { box-shadow: 0 0 0 3px color-mix(in srgb, var(--mayablue) 40%, transparent); }
.a-sorter .s-caveat b { display: block; font: 600 .7rem/1.3 var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--ink-2); margin-bottom: .35rem; }
.a-sorter .s-caveat p { margin: 0 0 .5em; font: 400 .98rem/1.45 var(--serif); }
.a-sorter .s-caveat p:last-of-type { margin-bottom: .2rem; }
.a-sorter .s-caveat cite { font: 500 .7rem/1.4 var(--mono); letter-spacing: .04em; font-style: normal; color: var(--ink-3); }
.a-sorter .s-source { margin: .9rem 0 .9rem; font: 500 .7rem/1.45 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ink-3); }
@media (max-width: 760px) {
  .a-sorter .s-body { padding: .9rem .8rem .1rem; }
  .a-sorter .s-tray { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem .85rem; padding-left: .85rem; }
  .a-sorter .s-bins { grid-template-columns: 1fr; }
  .a-sorter .s-tag { padding-left: 2.45rem; padding-right: .55rem; }
  .a-sorter .s-tag::before { left: .4rem; }
  .a-sorter .s-title { font-size: 1rem; }
  .a-sorter .s-wrap.done .s-tag { padding-right: 5.9rem; }
  .a-sorter .s-bin .s-tag { padding-right: .8rem; }
  .a-sorter .s-wrap.done .s-stamp { right: .5rem; }
}
@media (prefers-reduced-motion: reduce) { .a-sorter .s-bin.aim { animation: none; } }
`;

const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .3 0 0 0 0 .14 0 0 0 .2 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

// bin: where the evidence puts the card. stamp: the word on the verdict. All evidence is from class material.
const CARDS = [
  { id: 'people', title: 'The Maya people', bin: 'continued', stamp: 'Continued',
    ev: 'Over 6 million Maya and their traditions live today, despite a brutal invasion. Diamond himself notes that hundreds of thousands of Maya met and fought the Spaniards.',
    src: 'Course slides: Maya Introduction, slide 5; Diamond, p. 171' },
  { id: 'longcount', title: 'Long Count dates', bin: 'ended', stamp: 'Ended',
    ev: 'The last Long Count date on any monument is AD 909. Diamond: what collapsed quickly was “the institution of kingship, and the Long Count calendar.”',
    src: 'Diamond, pp. 168, 171' },
  { id: 'trade', title: 'Coastal canoe trade', bin: 'continued', stamp: 'Grew',
    ev: 'Postclassic sites such as Tulum sat on coasts and waterways to use canoes. Postclassic society was “vibrant, particularly in reference to mercantile activity.”',
    src: 'McAnany & Gallareta Negrón, p. 159' },
  { id: 'kings', title: 'Divine kings', bin: 'ended', stamp: 'Ended',
    ev: 'Postclassic rulers did not carry the k’uhul ajaw (“holy or divine lord”) title. In Yucatec they were halach winik, “true men.”',
    src: 'McAnany & Gallareta Negrón, p. 159' },
  { id: 'ritual', title: 'Household ritual', bin: 'continued', stamp: 'Continued',
    ev: 'In the 1500s and 1600s Maya people burned copal and made offerings at the old ruins. At Chan, the ritual complex kept serving farming families after AD 900.',
    src: 'Rosado-Ramírez, pp. 5–8; Robin, pp. 111–112' },
  { id: 'stelae', title: 'Royal stelae', bin: 'ended', stamp: 'Ended',
    ev: 'Hieroglyphs were restricted to bark-paper codices “rather than sculpted on large stelae.” The instructor’s slide: “No more stelae.”',
    src: 'McAnany & Gallareta Negrón, p. 159; Course slides: Maya Chronology, slide 20' },
  { id: 'languages', title: 'Maya languages', bin: 'continued', stamp: 'Continued',
    ev: 'Maya people still live in their ancient homeland and speak Maya languages. The authors count about seven million Mayan-speaking people today.',
    src: 'Diamond, p. 159; McAnany & Gallareta Negrón, p. 145' },
  { id: 'cities', title: 'Southern royal cities', bin: 'ended', stamp: 'Ended',
    ev: 'A political crisis ended divine rule and “the abandonment of their dynastic centers that once housed tens of thousands of people.” The people are a separate question: see the note below.',
    src: 'McAnany & Gallareta Negrón, p. 159' },
  { id: 'writing', title: 'Hieroglyphic writing', bin: 'continued', stamp: 'Changed',
    ev: 'Scribes kept writing in bark-paper books as carved royal inscriptions fell out of use. Bishop Landa later burned the books; only four survive.',
    src: 'McAnany & Gallareta Negrón, p. 159; Diamond, p. 159' },
  { id: 'maize', title: 'Maize farming', bin: 'continued', stamp: 'Continued',
    ev: 'Farming, ritual, tradition and language “exhibited a robustness that defies the term collapse.” At Chan, scattered farming families carried on into the Early Postclassic.',
    src: 'McAnany & Gallareta Negrón, p. 162; Robin, pp. 111–112' },
  { id: 'multepal', title: 'Councils of rule', bin: 'continued', stamp: 'New',
    ev: 'Postclassic rule by councils: mul = together, tepal = govern. Membership rotates; it is not hereditary like the ajaw. Councils were less vulnerable to one raid.',
    src: 'Course slides: Maya Chronology, slides 25–26' },
];
const N = CARDS.length;
const BIN = { ended: { name: 'Ended', hue: 'var(--cochineal)' }, continued: { name: 'Continued', hue: 'var(--jade)' } };
const HUE = { Ended: 'var(--cochineal)', Continued: 'var(--jade)', Changed: 'var(--maize-deep)', Grew: 'var(--jade)', New: 'var(--mayablue)' };

export default {
  id: 'sorter',
  title: 'What ended around AD 900?',
  caption: 'File eleven tags under Ended or Continued: drag them, or tap one and choose. Then reveal the verdicts and read the evidence for each.',
  mount(stage, ctx) {
    if (!document.getElementById('a-sorter-css')) document.head.append(el('style', { id: 'a-sorter-css' }, CSS));
    stage.classList.add('a-sorter');
    const reduced = ctx.reducedMotion;
    const rnd = rng(7);
    const where = {}; let selected = null, revealed = false, kbd = false, suppress = false;

    // ---------- DOM ----------
    const tray = el('div', { class: 's-tray', role: 'group', 'aria-label': 'Unfiled tags' });
    const bins = {};
    Object.entries(BIN).forEach(([k, b]) => {
      const slots = el('div', { class: 's-slots' });
      const plate = el('button', { class: 's-plate', type: 'button', onclick: (e) => fileSelected(k, e.detail === 0), 'aria-label': `File the selected tag under ${b.name}` }, b.name);
      const node = el('div', { class: 's-bin', role: 'group', 'aria-label': b.name, style: `--hue: ${b.hue}` }, plate, slots);
      bins[k] = { node, slots, plate };
    });
    const score = el('p', { class: 's-score' });
    const point = el('p', { class: 's-point' });
    const tally = el('div', { class: 's-tally', 'aria-live': 'polite' }, score, point);
    const caveat = el('aside', { class: 's-caveat', 'aria-label': 'Caveat' },
      el('b', {}, 'Not sorted: what the south lost'),
      el('p', {}, 'The southern lowlands lost most of their people: Diamond puts the loss above 99%, with “no sign” they all moved north.'),
      el('p', {}, 'The critics concede “a draw down of population” there, with no figure. This site argues a political system ended, not a people. It does not say the south kept its people.'),
      el('cite', {}, 'Diamond, p. 175; McAnany & Gallareta Negrón, pp. 159–160'));
    const source = el('p', { class: 's-source' }, 'SOURCE · Diamond, Collapse, pp. 159, 168, 171, 175 · McAnany & Gallareta Negrón, pp. 145, 159–162 · Robin, Everyday Life Matters, pp. 111–112 · Rosado-Ramírez, pp. 5–8 · Course slides: Maya Chronology, slides 20, 25–26; Maya Introduction, slide 5');
    stage.append(el('div', { class: 's-body' },
      el('p', { class: 's-q' }, 'What ended around AD 900?'),
      tray, el('div', { class: 's-bins' }, bins.ended.node, bins.continued.node), tally, caveat, source));

    const revealBtn = el('button', { class: 'btn maize', type: 'button', disabled: true, onclick: () => reveal() }, 'Reveal verdicts');
    const resetBtn = el('button', { class: 'btn', type: 'button', onclick: () => reset() }, 'Start over');
    const readout = el('span', { class: 'readout', 'aria-live': 'off' });
    const controls = el('div', { class: 'controls a-sorter' }, revealBtn, resetBtn, readout);
    ctx.frame.append(controls);

    // ---------- tags ----------
    const order = ['people', 'longcount', 'trade', 'kings', 'ritual', 'stelae', 'languages', 'cities', 'writing', 'maize', 'multepal'];
    const cards = order.map((id, i) => {
      const c = CARDS.find((x) => x.id === id);
      const act = (label, to) => el('button', { class: 'btn', type: 'button', onclick: (e) => { e.stopPropagation(); kbd = false; file(c.id, to, { focus: e.detail === 0 }); } }, label);
      const acts = el('div', { class: 's-acts', hidden: true }, act('Ended', 'ended'), act('Continued', 'continued'), act('Back to tray', 'tray'));
      const tag = el('button', { class: 's-tag', type: 'button', 'aria-pressed': 'false', 'aria-keyshortcuts': 'E C T', title: 'E ended · C continued · T back to tray', onclick: () => { if (suppress) return; select(c.id); }, onkeydown: (e) => key(e, c.id) },
        el('span', { class: 's-title' }, c.title),
        el('span', { class: 's-stamp' }, c.stamp));
      const evp = el('p', {}, c.ev, el('cite', {}, c.src));
      const moved = el('span', { class: 's-moved' });
      const ev = el('div', { class: 's-ev' }, el('div', {}, moved, evp));
      const wrap = el('div', { class: 's-wrap', style: `--rot: ${((rnd() - .5) * 3.4).toFixed(2)}deg; --hue: ${HUE[c.stamp]}`, 'data-id': c.id }, el('div', { class: 's-card' }, tag), acts, ev);
      tag.style.setProperty('--noise', NOISE);
      wrap.addEventListener('pointerdown', (e) => down(e, c.id));
      where[c.id] = 'tray';
      return { ...c, i, wrap, tag, acts, moved };
    });
    const byId = (id) => cards.find((c) => c.id === id);
    cards.forEach((c) => tray.append(c.wrap));

    // ---------- movement (FLIP) ----------
    const snap = () => new Map(cards.map((c) => [c.id, c.wrap.getBoundingClientRect()]));
    function flip(before, skipId, from) {
      if (reduced) return;
      cards.forEach((c) => {
        const a = c.id === skipId && from ? from : before.get(c.id), b = c.wrap.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) + Math.abs(dy) < 2) return;
        c.wrap.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 460, easing: 'cubic-bezier(.2,.7,.2,1)' });
      });
    }
    function sync() {
      const filed = cards.filter((c) => where[c.id] !== 'tray').length;
      readout.textContent = revealed ? '' : `${filed} of ${N} filed`;
      revealBtn.disabled = revealed || filed < N;
      cards.forEach((c) => {
        const on = selected === c.id && !revealed;
        c.wrap.classList.toggle('sel', on);
        c.tag.setAttribute('aria-pressed', String(on));
        c.acts.hidden = !on;
        c.acts.children[2].hidden = where[c.id] === 'tray';
        c.acts.children[0].hidden = where[c.id] === 'ended';
        c.acts.children[1].hidden = where[c.id] === 'continued';
      });
      Object.values(bins).forEach((b) => { b.node.classList.toggle('aim', !!selected && !revealed); b.plate.disabled = !selected || revealed; });
    }
    function file(id, to, { from, focus } = {}) {
      if (revealed) return;
      const c = byId(id), before = snap();
      if (where[id] === to) return;
      where[id] = to;
      (to === 'tray' ? tray : bins[to].slots).append(c.wrap);
      selected = selected === id ? null : selected;
      flip(before, id, from);
      sync();
      const filed = cards.filter((x) => where[x.id] !== 'tray').length;
      ctx.announce(`${c.title} ${to === 'tray' ? 'returned to the tray' : 'filed under ' + BIN[to].name}. ${filed} of ${N} filed.${filed === N ? ' Press Reveal verdicts.' : ''}`);
      if (kbd || focus) {
        const nxt = cards.find((x) => where[x.id] === 'tray') || c;
        requestAnimationFrame(() => nxt.tag.focus({ preventScroll: true }));
      }
    }
    function select(id) {
      if (revealed) return;
      selected = selected === id ? null : id;
      sync();
      if (selected) ctx.announce(`${byId(id).title} selected. Choose Ended or Continued.`);
    }
    function fileSelected(to, byKey = false) { if (selected) { kbd = false; file(selected, to, { focus: byKey }); } }
    function key(e, id) {
      if (revealed) return;
      const k = e.key.toLowerCase();
      const to = k === 'e' || k === 'arrowleft' ? 'ended' : k === 'c' || k === 'arrowright' ? 'continued' : k === 't' || k === 'backspace' || k === 'arrowdown' ? 'tray' : null;
      if (!to) return;
      e.preventDefault(); kbd = true; file(id, to);
    }

    // ---------- drag ----------
    let drag = null;
    function binAt(x, y) {
      const hit = (n) => { const r = n.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
      return hit(bins.ended.node) ? 'ended' : hit(bins.continued.node) ? 'continued' : hit(tray) ? 'tray' : null;
    }
    function down(e, id) {
      if (revealed || e.button > 0 || e.target.closest('.s-acts')) return;
      kbd = false;
      drag = { id, x: e.clientX, y: e.clientY, on: false, pid: e.pointerId, el: byId(id).wrap };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    }
    // Drop a drag that never got its pointerup (the figure scrolled away, or it was torn down).
    function cancelDrag() {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (!drag) return;
      const d = drag; drag = null;
      if (!d.on) return;
      Object.assign(d.el.style, { position: '', left: '', top: '', width: '', margin: '', transform: '' });
      d.el.classList.remove('drag');
      d.ph.remove();
      Object.values(bins).forEach((b) => b.node.classList.remove('over'));
      sync();
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.hypot(dx, dy) < 7) return;
        drag.on = true;
        const w = drag.el, r = w.getBoundingClientRect();
        drag.ph = el('div', { class: 's-wrap ph', style: { height: r.height + 'px' } });
        w.before(drag.ph);
        Object.assign(w.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', margin: 0 });
        w.classList.add('drag');
        drag.ox = r.left; drag.oy = r.top;
        Object.values(bins).forEach((b) => b.node.classList.add('aim'));
      }
      drag.el.style.transform = `translate(${dx}px, ${dy}px)`;
      const t = binAt(e.clientX, e.clientY);
      Object.entries(bins).forEach(([k, b]) => b.node.classList.toggle('over', k === t));
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      const d = drag; drag = null;
      if (!d.on) return;
      suppress = true; setTimeout(() => { suppress = false; }, 0);
      const w = d.el, from = w.getBoundingClientRect(), to = binAt(e.clientX, e.clientY);
      Object.assign(w.style, { position: '', left: '', top: '', width: '', margin: '', transform: '' });
      w.classList.remove('drag');
      d.ph.remove();
      Object.values(bins).forEach((b) => b.node.classList.remove('over'));
      sync();
      if (to && to !== where[d.id]) file(d.id, to, { from });
      else if (!reduced) {
        const b = w.getBoundingClientRect();
        w.animate([{ translate: `${from.left - b.left}px ${from.top - b.top}px` }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
    }

    // ---------- verdicts ----------
    const timers = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
    const clearLater = () => { timers.forEach(clearTimeout); timers.clear(); };
    function reveal() {
      if (revealed) return;
      const before = snap();
      let right = 0;
      cards.forEach((c) => {
        if (where[c.id] === c.bin) right++;
        else { c.moved.textContent = `You filed this under ${BIN[where[c.id]].name}. The evidence puts it under ${BIN[c.bin].name}.`; where[c.id] = c.bin; bins[c.bin].slots.append(c.wrap); }
      });
      revealed = true; selected = null;
      flip(before);
      sync();
      cards.forEach((c, i) => later(() => { c.wrap.classList.add('done'); c.tag.disabled = true; }, reduced ? 0 : 260 + i * 110));
      const ended = cards.filter((c) => c.bin === 'ended').length;
      score.textContent = right === N ? `${N} of ${N} filed the way the evidence does` : `${right} of ${N} filed the way the evidence does`;
      point.innerHTML = `<b>Four things ended</b>: the title, the calendar on stone, the carved monuments, the dynastic cities. Every one of them belonged to the kings. <b>Seven carried on, changed, or began.</b><em>What ended was a political system.</em>`;
      later(() => { tally.classList.add('on'); caveat.classList.add('look'); later(() => caveat.classList.remove('look'), 2400); }, reduced ? 0 : 260 + N * 110);
      ctx.announce(`${right} of ${N} filed the way the evidence does. ${ended} ended, all of them parts of the royal system. ${N - ended} carried on, changed, or began. What ended was a political system. Read the note on the southern lowlands below.`);
    }
    function reset() {
      clearLater(); // a verdict animation still running must not repaint the fresh tray
      caveat.classList.remove('look');
      const before = snap();
      revealed = false; selected = null;
      cards.forEach((c) => { where[c.id] = 'tray'; tray.append(c.wrap); c.wrap.classList.remove('done'); c.tag.disabled = false; c.moved.textContent = ''; });
      tally.classList.remove('on');
      flip(before);
      sync();
      ctx.announce('Start over. Eleven tags are back in the tray.');
    }
    sync();

    return {
      pause() { cancelDrag(); },
      resume() {},
      destroy() { cancelDrag(); clearLater(); controls.remove(); stage.replaceChildren(); },
    };
  },
};
