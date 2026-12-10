// Mounts artifact modules into <figure class="artifact" data-artifact="id"> elements.
// Contract for maya/js/artifacts/<id>.js:
//   export default { id, title, mount(stage, ctx) => ({ pause?, resume?, destroy? }) }
//   stage: the .stage div (empty, full frame width). Size yourself by width; set your own height or aspect.
//   ctx:   { reducedMotion, palette, figure, frame, announce }
// Artifacts mount when they come near the viewport and pause when they leave it.

import { reducedMotion, palette, liveRegion } from './core.js';

const modules = import.meta.url.replace(/lib\/mount\.js.*$/, 'artifacts/');

export async function mountFigure(figure) {
  const id = figure.dataset.artifact;
  const frame = figure.querySelector('.frame');
  const stage = figure.querySelector('.stage');
  stage.setAttribute('data-loading', '');
  try {
    const mod = (await import(`${modules}${id}.js`)).default;
    stage.removeAttribute('data-loading');
    const ctx = { reducedMotion: reducedMotion(), palette: palette(), figure, frame, announce: liveRegion(frame) };
    const handle = mod.mount(stage, ctx) || {};
    figure.classList.add('mounted');
    return handle;
  } catch (err) {
    stage.removeAttribute('data-loading');
    console.error(`[maya] artifact "${id}" failed`, err);
    figure.classList.add('failed');
    return {};
  }
}

// Lazy mount + pause/resume by visibility.
export function mountAll(root = document) {
  const handles = new Map();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const fig = e.target;
      if (e.isIntersecting && !handles.has(fig)) {
        handles.set(fig, null);
        mountFigure(fig).then((h) => { handles.set(fig, h); if (!fig._visible) h.pause?.(); });
      }
      fig._visible = e.isIntersecting;
      const h = handles.get(fig);
      if (h) (e.isIntersecting ? h.resume : h.pause)?.call(h);
    }
  }, { rootMargin: '60% 0px 60% 0px' });
  root.querySelectorAll('figure.artifact[data-artifact]').forEach((f) => io.observe(f));
  return handles;
}
