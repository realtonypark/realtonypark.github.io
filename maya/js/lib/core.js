// Shared helpers for every artifact. Keep this small: anything used by only one artifact lives in that artifact.

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Read a design token from :root, e.g. token('--maize').
export const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// Palette resolved once from CSS so canvas drawings match the page.
export function palette() {
  const names = ['paper', 'paper-2', 'ink', 'ink-2', 'ink-3', 'rule', 'maize', 'maize-deep', 'husk', 'jade', 'jade-2',
    'mayablue', 'cochineal', 'soil', 'soil-2', 'limestone', 'night', 'night-2', 'obsidian', 'water'];
  return Object.fromEntries(names.map((n) => [n, token('--' + n)]));
}

// Tiny DOM builder: el('button', { class: 'btn', onclick }, 'Label')
export function el(tag, attrs = {}, ...children) {
  const node = tag.includes(':')
    ? document.createElementNS('http://www.w3.org/2000/svg', tag.split(':')[1])
    : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) node.append(c.nodeType ? c : String(c));
  return node;
}

export const svg = (tag, attrs, ...children) => el('svg:' + tag, attrs, ...children);

// A canvas that tracks its CSS box and devicePixelRatio. Returns { canvas, ctx, w, h, dpr } (w/h in CSS px), kept current.
export function fitCanvas(parent, { aspect = null, maxDpr = 2 } = {}) {
  const canvas = el('canvas');
  parent.append(canvas);
  const ctx = canvas.getContext('2d');
  const state = { canvas, ctx, w: 0, h: 0, dpr: 1, onResize: null };
  const resize = () => {
    const w = parent.clientWidth;
    const h = aspect ? Math.round(w / aspect) : parent.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Object.assign(state, { w, h, dpr });
    state.onResize?.(state);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(parent);
  // Moving a window between screens changes the pixel ratio without changing the CSS box.
  let dprQuery = null;
  const onDpr = () => { resize(); watchDpr(); };
  const watchDpr = () => {
    dprQuery?.removeEventListener('change', onDpr);
    dprQuery = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    dprQuery.addEventListener('change', onDpr);
  };
  watchDpr();
  resize();
  state.destroy = () => { ro.disconnect(); dprQuery.removeEventListener('change', onDpr); canvas.remove(); };
  return state;
}

// requestAnimationFrame loop with pause/resume. frame(t, dt) gets seconds.
export function loop(frame) {
  let id = 0, last = 0, running = false, t = 0;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; t += dt;
    frame(t, dt);
    if (running) id = requestAnimationFrame(tick);
  };
  return {
    start() { if (running) return; running = true; last = performance.now(); id = requestAnimationFrame(tick); },
    stop() { running = false; cancelAnimationFrame(id); },
    get running() { return running; },
  };
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a));
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
};

// Deterministic PRNG so drawings look the same on every visit.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Polite screen-reader announcement inside an artifact.
export function liveRegion(parent) {
  const r = el('p', { class: 'sr-only', 'aria-live': 'polite' });
  parent.append(r);
  return (msg) => { r.textContent = ''; requestAnimationFrame(() => (r.textContent = msg)); };
}
