// The diorama: era stills of one Blender-rendered hillside, crossfaded in WebGL with depth parallax,
// a "mirror breathed upon" fog the visitor wipes away, hearth smoke, and anchored labels.

import { clamp, lerp, rng } from './lib/core.js';

const ERAS = ['e0', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7'];
const ERA_INDEX = Object.fromEntries(ERAS.map((e, i) => [e, i]));
const BASE = new URL('../img/diorama/', import.meta.url).href;

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D uA, uB, uDepth, uFog;
uniform float uMix, uFogAmt, uTime, uHasDepth;
uniform vec2 uOff, uScale, uShift;   // cover-fit mapping: imageUV = (screenUV - .5) * uScale + .5 + uShift
uniform vec2 uRes;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 tap(vec2 uv){ return mix(texture(uA, uv).rgb, texture(uB, uv).rgb, uMix); }
void main(){
  vec2 s = vec2(v.x, 1. - v.y);
  vec2 uv = (s - .5) * uScale + .5 + uShift;
  float d = uHasDepth > .5 ? texture(uDepth, uv).r : .5;
  uv += uOff * (d - .45);
  vec3 c = tap(uv);
  // Fog: condensation on glass. Blur + milky lift where the mask is fogged.
  float f = texture(uFog, s).r * uFogAmt;
  if (f > .002) {
    vec3 b = vec3(0.); float r = .014 * uScale.x; float n = 0.;
    for (int i = 0; i < 12; i++) { float a = float(i) * 2.3999; float rr = r * sqrt(float(i) + .5) / 3.46;
      b += tap(uv + vec2(cos(a), sin(a)) * rr * vec2(1., uRes.x / uRes.y)); n += 1.; }
    b /= n;
    float bead = smoothstep(.72, .98, hash(floor(s * uRes / 3.)) ) * .06;
    vec3 milk = mix(b, vec3(.80, .79, .76), .42) + bead;
    c = mix(c, milk, smoothstep(0., 1., f));
  }
  // Museum-case grade: gentle vignette and film grain.
  vec2 q = s - .5; float vig = smoothstep(.95, .2, dot(q * vec2(1.05, 1.25), q * vec2(1.05, 1.25)) * 1.9);
  c *= mix(.62, 1., vig);
  c += (hash(s * uRes + uTime) - .5) * .022;
  o = vec4(c, 1.);
}`;

export function createDiorama(root, { reducedMotion = false } = {}) {
  const glCanvas = root.querySelector('.diorama-gl');
  const fxCanvas = root.querySelector('.diorama-fx');
  const labelRoot = root.querySelector('.diorama-labels');
  const fx = fxCanvas.getContext('2d');
  const gl = glCanvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false, alpha: false });

  const state = {
    set: null, gen: 0, anchors: null, imgW: 2560, imgH: 1440, wanted: new Set(),
    a: 'e7', b: 'e7', mix: 0, fog: 1, fogTarget: 1,
    pointer: [0, 0], drift: [0, 0], running: false, raf: 0, t: 0, w: 1, h: 1, dpr: 1,
    labels: new Map(), smoke: [], fogCleared: false, onFogCleared: null,
  };

  // ---- Fog mask: a small 2D canvas, white = fogged ----
  const fogMask = document.createElement('canvas');
  fogMask.width = 320; fogMask.height = 200;
  const fm = fogMask.getContext('2d', { willReadFrequently: true });
  fm.fillStyle = '#fff'; fm.fillRect(0, 0, 320, 200);
  let fogDirty = true;
  function wipe(x, y, r = 0.075) { // x,y normalized screen coords
    const g = fm.createRadialGradient(x * 320, y * 200, 0, x * 320, y * 200, r * 320);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    fm.globalCompositeOperation = 'source-over'; fm.fillStyle = g;
    fm.beginPath(); fm.arc(x * 320, y * 200, r * 320, 0, 7); fm.fill();
    fogDirty = true;
  }
  function fogCoverage() { // fraction still fogged (sampled)
    const d = fm.getImageData(0, 0, 320, 200).data; let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 37) { s += d[i]; n++; }
    return s / n / 255;
  }

  // ---- WebGL setup ----
  let prog, tex = {}, depthTex = null, fogTex = null, uni = {};
  const cache = new Map(); // era -> { img, tex }
  if (gl) {
    document.documentElement.classList.add('gl');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uA', 'uB', 'uDepth', 'uFog', 'uMix', 'uFogAmt', 'uTime', 'uHasDepth', 'uOff', 'uScale', 'uShift', 'uRes'])
      uni[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(uni.uA, 0); gl.uniform1i(uni.uB, 1); gl.uniform1i(uni.uDepth, 2); gl.uniform1i(uni.uFog, 3);
    fogTex = makeTex(); blank(fogTex, [255, 255, 255, 255]);
    tex.blank = makeTex(); blank(tex.blank, [26, 23, 19, 255]);
    depthTex = makeTex(); blank(depthTex, [128, 128, 128, 255]);
  }
  function makeTex() {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function blank(t, rgba) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba)); }
  function upload(t, img) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); }

  function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  // Keep at most 3 era textures on the GPU (phones), loading on demand.
  async function ensure(era) {
    if (!gl || !state.set) return;
    const gen = state.gen;
    let c = cache.get(era);
    if (!c) { c = { p: loadImage(`${BASE}${state.set}-${era}.webp`).catch(() => null), tex: null }; cache.set(era, c); }
    const img = await c.p; if (!img || gen !== state.gen) return; // the orientation changed while this loaded
    if (!c.tex) { c.tex = makeTex(); upload(c.tex, img); state.imgW = img.naturalWidth; state.imgH = img.naturalHeight; }
    evict();
  }
  function evict() {
    const keep = new Set([state.a, state.b]);
    const near = ERA_INDEX[state.b]; [near - 1, near + 1].forEach((i) => ERAS[i] && keep.add(ERAS[i]));
    for (const [era, c] of cache) if (c.tex && !keep.has(era) && [...cache.values()].filter((x) => x.tex).length > 3) {
      gl.deleteTexture(c.tex); c.tex = null;
    }
  }
  const texFor = (era) => cache.get(era)?.tex || tex.blank;

  // Without WebGL the <picture> fallback is the scene: overlays must use the aspect of the frame it picked.
  const fallback = root.querySelector('.diorama-fallback');
  if (!gl && fallback) {
    const sync = () => { if (fallback.naturalWidth) { state.imgW = fallback.naturalWidth; state.imgH = fallback.naturalHeight; placeLabels(); } };
    fallback.addEventListener('load', sync); // fires again when the portrait or landscape source changes
    sync();
  }

  // ---- Layout ----
  function chooseSet() {
    const set = innerWidth / innerHeight >= 1 ? 'land' : 'port';
    if (set === state.set) return;
    state.set = set; state.gen++;
    const gen = state.gen;
    if (gl) for (const c of cache.values()) if (c.tex) gl.deleteTexture(c.tex);
    cache.clear();
    if (gl) loadImage(`${BASE}${set}-depth.webp`).then((img) => { if (gen === state.gen) { upload(depthTex, img); state.hasDepth = true; } }).catch(() => {});
    ensure(state.a); ensure(state.b);
    placeLabels();
  }
  function resize() {
    state.dpr = Math.min(devicePixelRatio || 1, 2);
    state.w = innerWidth; state.h = innerHeight;
    if (gl) { glCanvas.width = Math.round(state.w * state.dpr); glCanvas.height = Math.round(state.h * state.dpr); gl.viewport(0, 0, glCanvas.width, glCanvas.height); }
    fxCanvas.width = Math.round(state.w * state.dpr); fxCanvas.height = Math.round(state.h * state.dpr);
    fx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    chooseSet();
    placeLabels();
  }
  // Cover-fit: returns scale/shift so imageUV = (screenUV - .5) * scale + .5 + shift. Slight overscan for parallax.
  function cover() {
    const sa = state.w / state.h, ia = state.imgW / state.imgH, over = 0.94;
    return sa > ia ? [over, (ia / sa) * over] : [(sa / ia) * over, over];
  }
  // Image-normalized anchor -> screen px
  function toScreen([ax, ay]) {
    const [sx, sy] = cover();
    return [((ax - .5) / sx + .5) * state.w, ((ay - .5) / sy + .5) * state.h];
  }

  // ---- Anchors, labels, smoke ----
  fetch(`${BASE}anchors.json`).then((r) => (r.ok ? r.json() : null)).then((j) => { state.anchors = j; placeLabels(); }).catch(() => {});

  function anchor(name) { // a named anchor, or a farmstead by id (e.g. F01)
    const set = state.anchors?.[state.set];
    if (set?.[name]) return set[name];
    const f = set?.farmsteads?.find((g) => g.id === name);
    return f && [f.x, f.y];
  }
  function setLabels(list) { // [{ key, anchor, title }]
    const wanted = state.wanted = new Set(list.map((l) => l.key));
    for (const [k, node] of state.labels) if (!wanted.has(k)) node.classList.remove('on');
    for (const l of list) {
      let node = state.labels.get(l.key);
      if (!node) {
        node = document.createElement('div'); node.className = 'dlabel';
        node.textContent = l.title; node.dataset.anchor = l.anchor;
        labelRoot.append(node); state.labels.set(l.key, node);
      }
      requestAnimationFrame(() => { if (state.wanted.has(l.key)) node.classList.add('on'); }); // a later call may have dropped it
    }
    placeLabels();
  }
  function placeLabels() {
    for (const node of state.labels.values()) {
      const a = anchor(node.dataset.anchor);
      if (!a) { node.style.display = 'none'; continue; }
      node.style.display = '';
      const [x, y] = toScreen(a);
      if (x < 0 || x > state.w || y < 0 || y > state.h) { node.style.display = 'none'; continue; } // out of frame (portrait crops)
      node.style.left = x + 'px'; node.style.top = y + 'px';
      node.classList.toggle('below', y < 120); // keep clear of the HUD
    }
  }

  const rand = rng(7);
  function occupied(f, eraIndex) { return ERA_INDEX[f.from] <= eraIndex && eraIndex < ERA_INDEX[f.until ?? 'e7']; }
  function drawSmoke(dt) {
    fx.clearRect(0, 0, state.w, state.h);
    const farms = anchor('farmsteads');
    if (!farms || reducedMotion) return;
    const ei = Math.round(lerp(ERA_INDEX[state.a], ERA_INDEX[state.b], state.mix));
    const live = farms.filter((f) => occupied(f, ei));
    const extra = ei === 6 ? [anchor('centralGroup')].filter(Boolean).map((p) => ({ hearth: p })) : [];
    const sources = live.concat(extra);
    // Spawn a few puffs per second across hearths.
    if (sources.length && rand() < dt * Math.min(16, 2 + sources.length * .4)) {
      const s = sources[Math.floor(rand() * sources.length)];
      const [x, y] = toScreen(s.hearth || [s.x, s.y]);
      state.smoke.push({ x, y, vx: (rand() - .3) * 4, vy: -6 - rand() * 5, r: 1.5 + rand() * 1.5, life: 0, max: 5 + rand() * 4 });
    }
    const k = Math.min(state.w, state.h) / 900;
    for (const p of state.smoke) {
      p.life += dt; p.x += (p.vx + Math.sin(p.life * .9 + p.y * .02) * 3) * dt * k; p.y += p.vy * dt * k; p.r += dt * 1.6;
      const a = Math.sin(Math.PI * Math.min(1, p.life / p.max)) * .16;
      const g = fx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * k * 3);
      g.addColorStop(0, `rgba(236,230,218,${a})`); g.addColorStop(1, 'rgba(236,230,218,0)');
      fx.fillStyle = g; fx.beginPath(); fx.arc(p.x, p.y, p.r * k * 3, 0, 7); fx.fill();
    }
    state.smoke = state.smoke.filter((p) => p.life < p.max);
  }

  // ---- Frame ----
  let last = 0, coverageCheck = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; state.t += dt;
    // Parallax drift: follows the pointer gently; idles in a slow figure-eight.
    const idle = reducedMotion ? [0, 0] : [Math.sin(state.t * .11) * .25, Math.sin(state.t * .07) * .18];
    const tx = state.pointer[0] * .9 + idle[0], ty = state.pointer[1] * .6 + idle[1];
    state.drift[0] += (tx - state.drift[0]) * Math.min(1, dt * 1.8);
    state.drift[1] += (ty - state.drift[1]) * Math.min(1, dt * 1.8);
    // Fog eases toward its target; a little breath re-condenses over time until cleared.
    state.fog += (state.fogTarget - state.fog) * Math.min(1, dt * 2.2);
    if (!state.fogCleared && state.fogTarget > 0) {
      fm.globalCompositeOperation = 'source-over'; fm.fillStyle = 'rgba(255,255,255,.012)'; fm.fillRect(0, 0, 320, 200); fogDirty = true;
      if ((coverageCheck += dt) > .4) { coverageCheck = 0; if (fogCoverage() < .38) clearFog(); }
    }
    if (gl) {
      if (fogDirty) { upload(fogTex, fogMask); fogDirty = false; }
      const [sx, sy] = cover();
      gl.uniform2f(uni.uScale, sx, sy); gl.uniform2f(uni.uShift, 0, 0);
      gl.uniform2f(uni.uOff, state.drift[0] * .012, state.drift[1] * .008);
      gl.uniform2f(uni.uRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(uni.uMix, state.mix); gl.uniform1f(uni.uFogAmt, state.fog);
      gl.uniform1f(uni.uTime, reducedMotion ? 0 : (state.t % 60)); gl.uniform1f(uni.uHasDepth, state.hasDepth ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texFor(state.a));
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texFor(state.b));
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, depthTex);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, fogTex);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    drawSmoke(dt);
    if (state.running) state.raf = requestAnimationFrame(frame);
  }

  function clearFog() {
    if (state.fogCleared) return;
    state.fogCleared = true; state.fogTarget = 0;
    state.onFogCleared?.();
  }

  addEventListener('resize', resize, { passive: true });
  addEventListener('pointermove', (e) => {
    state.pointer = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2];
  }, { passive: true });
  resize();

  return {
    // Show era a blending to b by t in [0,1].
    setEra(a, b = a, t = 0) {
      if (a !== state.a || b !== state.b) { state.a = a; state.b = b; ensure(a); ensure(b); }
      state.mix = clamp(t);
    },
    prefetch() { ERAS.forEach((e, i) => setTimeout(() => ensure(e), 400 * i)); },
    wipe(x, y) { if (!state.fogCleared) wipe(x, y); },
    clearFog, setLabels,
    set onFogCleared(fn) { state.onFogCleared = fn; },
    get fogCleared() { return state.fogCleared; },
    start() { if (state.running) return; state.running = true; last = performance.now(); state.raf = requestAnimationFrame(frame); },
    stop() { state.running = false; cancelAnimationFrame(state.raf); },
    hasGL: !!gl,
  };
}
