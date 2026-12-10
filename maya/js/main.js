// Page conductor: mounts artifacts, drives the diorama from scroll, runs the clock, handles reading mode.

import { mountAll } from './lib/mount.js';
import { reducedMotion, clamp } from './lib/core.js';
import { numeral, longCountForYear, LAST_LONG_COUNT, formatYear } from './lib/maya-numerals.js';
import { createDiorama } from './diorama.js';

const RM = reducedMotion();
const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- Act numbers in bar-and-dot ----------
$$('.act-n').forEach((n) => n.append(numeral(+n.dataset.n, { title: `Part ${n.dataset.n}` })));
$$('.c-n[data-n]').forEach((n) => n.append(numeral(+n.dataset.n, { title: `Part ${n.dataset.n}` })));

// ---------- Contents ----------
const contentsBtn = $('[data-action="contents"]');
const contents = $('#contents');
function setContents(open) {
  contents.hidden = !open;
  contentsBtn.setAttribute('aria-expanded', open);
  if (open) {
    const mid = innerHeight / 2;
    const cur = $$('a', contents).filter((a) => { const t = $(a.hash); return t && t.getBoundingClientRect().top < mid; }).pop();
    $$('a', contents).forEach((a) => a.setAttribute('aria-current', a === cur));
    (cur || $('a', contents)).focus({ preventScroll: true });
  }
}
contentsBtn.addEventListener('click', () => setContents(contents.hidden));
contents.addEventListener('click', (e) => { if (e.target.closest('a')) setContents(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !contents.hidden) { setContents(false); contentsBtn.focus(); } });
addEventListener('pointerdown', (e) => { if (!contents.hidden && !e.target.closest('.contents, [data-action="contents"]')) setContents(false); });

// ---------- Artifacts ----------
mountAll();

// ---------- Reading mode ----------
function setLofi(on) {
  root.classList.toggle('lofi', on);
  try { localStorage.setItem('maya-lofi', on ? '1' : '0'); } catch (e) {}
  $$('[data-action="lofi"]').forEach((b) => b.setAttribute('aria-pressed', on));
  update(); // show or hide the diorama and start or stop its loop
}
$$('[data-action="lofi"]').forEach((b) => b.addEventListener('click', () => setLofi(!root.classList.contains('lofi'))));
$$('[data-action="lofi"]').forEach((b) => b.setAttribute('aria-pressed', root.classList.contains('lofi')));

// ---------- Sound (lazy) ----------
// Fetch the module at idle so the click that creates the AudioContext is still inside its user gesture.
let soundModule = null;
const loadSound = () => (soundModule ??= import('./sound.js').catch((err) => {
  soundModule = null;
  throw err;
}));
(window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => loadSound().catch(() => {}));
let sound = null;
$('[data-action="sound"]').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  try {
    sound ??= (await loadSound()).createSound();
    const on = btn.getAttribute('aria-pressed') !== 'true';
    sound.toggle(on);
    btn.setAttribute('aria-pressed', on);
  } catch (err) { console.warn('[maya] sound unavailable', err); btn.disabled = true; }
});

// ---------- Diorama ----------
const dioEl = $('#diorama');
const dio = createDiorama(dioEl, { reducedMotion: RM });
const opening = $('.opening');
dio.onFogCleared = () => opening.classList.add('cleared');
if (RM) dio.clearFog();
$('[data-action="clear-fog"]').addEventListener('click', () => dio.clearFog());

// Wiping: hover on desktop, drag on touch.
let wiping = false;
const wipeAt = (e) => dio.wipe(e.clientX / innerWidth, e.clientY / innerHeight);
opening.addEventListener('pointerdown', (e) => { wiping = true; wipeAt(e); });
addEventListener('pointerup', () => (wiping = false));
opening.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || wiping) wipeAt(e); }, { passive: true });

if (!root.classList.contains('lofi')) dio.start();
dioEl.classList.add('on');
(window.requestIdleCallback || ((f) => setTimeout(f, 2500)))(() => dio.prefetch(), { timeout: 4000 });

// ---------- Scroll conductor ----------
const steps = $$('.timelapse .step');
const timelapse = $('.timelapse');
const yearSections = $$('[data-year]').filter((s) => !s.classList.contains('step'));
const hud = $('.hud');
const progressBar = $('.progress span');

const LABELS = {
  capital: [{ key: 'capital', anchor: 'capital', title: 'Xunantunich' }, { key: 'center', anchor: 'eGroupWest', title: 'Chan' }],
  stelae: [{ key: 'stelae', anchor: 'stelae', title: 'Two plain stelae' }],
  excavation: [{ key: 'dig', anchor: 'excavation', title: 'Excavation' }],
  survivor: [{ key: 'survivor', anchor: 'F01', title: 'The last farmstead' }],
};

function yearOf(v) { return v === 'today' ? new Date().getFullYear() : v === 'myth' ? null : +v; }

function update() {
  const vh = innerHeight, mid = vh * 0.5;
  progressBar.style.transform = `scaleX(${clamp(scrollY / (document.documentElement.scrollHeight - vh))})`;

  // Diorama visibility: opening or time-lapse on screen.
  const oRect = opening.getBoundingClientRect();
  const tRect = timelapse.getBoundingClientRect();
  const showOpening = oRect.bottom > 0;
  if (oRect.bottom < vh * .5) dio.clearFog(); // the fog belongs to the opening only
  const showTime = tRect.top < vh && tRect.bottom > 0;
  const lofi = root.classList.contains('lofi');
  const live = !lofi && (showOpening || showTime);
  dioEl.classList.toggle('on', live);
  live ? dio.start() : dio.stop(); // no WebGL or canvas work while the diorama is off screen
  hud.classList.toggle('paper', lofi || !(oRect.bottom > 60 || (tRect.top < 60 && tRect.bottom > 60)));

  let year = null, era = null;
  if (showTime && tRect.top < mid) {
    // Interpolate between the two steps around the viewport middle, holding on each step.
    const centers = steps.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
    let i = centers.findIndex((c) => c > mid);
    if (i === -1) i = steps.length;
    const a = steps[Math.max(0, i - 1)], b = steps[Math.min(steps.length - 1, i)];
    const ca = centers[Math.max(0, i - 1)], cb = centers[Math.min(steps.length - 1, i)];
    const raw = cb === ca ? 0 : clamp((mid - ca) / (cb - ca));
    const t = clamp((raw - 0.3) / 0.4); // hold 30% at each end
    const eased = t * t * (3 - 2 * t);
    dio.setEra(a.dataset.era, b.dataset.era, eased);
    const ya = yearOf(a.dataset.year), yb = yearOf(b.dataset.year);
    year = Math.round(ya + (yb - ya) * eased);
    steps.forEach((s) => s.classList.toggle('active', s === (eased < .5 ? a : b)));
    const cur = eased < .5 ? a : b;
    dio.setLabels(LABELS[cur.dataset.label] || []);
    era = cur.dataset.era;
  } else if (showOpening) {
    dio.setEra('e7'); dio.setLabels([]);
    year = 'today';
  } else {
    dio.setLabels([]);
    const s = yearSections.filter((s) => s.getBoundingClientRect().top < mid).pop();
    year = s ? s.dataset.year : 'today';
  }
  clock.target(year);
}

// ---------- Clock ----------
const clock = (() => {
  const clockEl = $('.clock'), yEl = $('.clock-year'), lcEl = $('.clock-lc');
  let shown = null, target = null, raf = 0, lastLc = '';
  const period = (y) => y < -1000 ? 'Before the Preclassic' : y < 300 ? 'Preclassic' : y < 900 ? 'Classic' : y < 1513 ? 'Postclassic' : y < new Date().getFullYear() ? 'After the conquest' : 'Present';
  function render(y) {
    if (y === null) { yEl.textContent = 'Mythic time'; clockEl.title = 'Popol Vuh'; lcEl.replaceChildren(); lastLc = ''; return; }
    const now = new Date().getFullYear();
    yEl.textContent = formatYear(Math.min(y, now));
    const frozen = y >= 909; // the last monument date is in 909 (Diamond, p. 168); 10.4.0.0.0 is our calculation
    const lc = frozen ? LAST_LONG_COUNT : longCountForYear(y);
    const key = lc.join('.') + frozen;
    if (key !== lastLc) {
      lastLc = key;
      lcEl.replaceChildren(...lc.map((n) => numeral(n)));
      lcEl.setAttribute('aria-label', `Long Count ${lc.join('.')}`);
      lcEl.title = `Long Count ${lc.join('.')}`;
      lcEl.classList.toggle('frozen', frozen);
    }
    clockEl.title = [period(y), frozen ? 'Long Count dates stop after AD 909' : y < 197 ? 'Long Count projected back' : ''].filter(Boolean).join(' · ');
  }
  function tick() {
    if (target === null) { shown = null; render(null); return; }
    if (shown === null || RM) shown = target;
    const d = target - shown;
    shown = Math.abs(d) < 1 ? target : shown + d * 0.14 + Math.sign(d) * 0.5;
    render(Math.round(shown));
    if (shown !== target) raf = requestAnimationFrame(tick);
  }
  return {
    target(v) {
      const y = typeof v === 'number' ? v : yearOf(v);
      if (y === target) return;
      target = y; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    },
  };
})();

let ticking = false;
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); } }, { passive: true });
addEventListener('resize', update, { passive: true });
update();
