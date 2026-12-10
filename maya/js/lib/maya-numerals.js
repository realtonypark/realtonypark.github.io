// Bar-and-dot numerals and the Long Count.
// The Long Count counts days from the creation date, 11 August 3114 BC (Diamond, p. 167).
// We use the standard GMT correlation (JDN 584283) to turn a year into a Long Count. The day number is our calculation;
// the readings give only the creation date, 11 August 3114 BC (Diamond p. 167).

import { svg } from './core.js';

const CREATION_JDN = 584283;
const PLACES = [144000, 7200, 360, 20, 1]; // b'ak'tun, k'atun, tun, winal, k'in

// Julian Day Number for a proleptic Gregorian date. year uses astronomical numbering (1 BC = 0).
export function jdn(year, month = 7, day = 1) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

// Signed display year (negative = BC, no year zero) to astronomical year.
// The calendar has no year zero, so a stray 0 counts as AD 1.
export const astro = (displayYear) => (displayYear < 0 ? displayYear + 1 : displayYear || 1);

export function longCount(julianDay) {
  let d = julianDay - CREATION_JDN;
  return PLACES.map((p) => { const v = Math.floor(d / p); d -= v * p; return v; });
}

export const longCountForYear = (displayYear) => longCount(jdn(astro(displayYear)));
export const formatLongCount = (lc) => lc.join('.');

// Diamond (pp. 167-168) gives the last monument date as AD 909, in baktun 10. Writing it as 10.4.0.0.0 and placing it in
// January 909 is our own GMT-correlation calculation, not a passage in the course readings.
export const LAST_LONG_COUNT = [10, 4, 0, 0, 0];

export function formatYear(displayYear) {
  return displayYear < 0 ? `${-displayYear} BC` : `AD ${displayYear || 1}`;
}

// One bar-and-dot numeral (0–19) as an SVG group, drawn in a unit box of width 1 and height `rows` (auto).
// Returns an <svg> sized by the caller via CSS (width) — viewBox keeps proportions.
export function numeral(n, { title = null, className = 'maya-numeral' } = {}) {
  // Every numeral shares one 40x38 box with its marks centered, so rows of numerals line up.
  n = Math.max(0, Math.min(19, Math.floor(n)));
  const bars = Math.floor(n / 5), dots = n % 5;
  const W = 40, BOX = 38, barH = 6.5, gap = 3.2, dotR = 3.4;
  const g = svg('svg', { viewBox: `0 0 ${W} ${BOX}`, class: className, role: 'img', 'aria-label': title ?? String(n) });
  const fill = 'currentColor';
  if (n === 0) {
    // Shell glyph for zero.
    g.append(
      svg('path', { d: 'M4 19 C 8 9, 32 9, 36 19 C 32 29, 8 29, 4 19 Z', fill: 'none', stroke: fill, 'stroke-width': 2.4 }),
      svg('path', { d: 'M12 15 C 16 19, 16 21, 12 24 M20 13.5 C 24 18, 24 21, 20 25 M28 15 C 31 19, 31 21, 28 24', fill: 'none', stroke: fill, 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    );
    return g;
  }
  const H = (dots ? dotR * 2 : 0) + bars * barH + ((dots ? 1 : 0) + bars - 1) * gap;
  let y = (BOX - H) / 2;
  if (dots) {
    const span = (dots - 1) * 8.4;
    for (let i = 0; i < dots; i++) g.append(svg('circle', { cx: W / 2 - span / 2 + i * 8.4, cy: y + dotR, r: dotR, fill }));
    y += dotR * 2 + gap;
  }
  for (let i = 0; i < bars; i++) {
    g.append(svg('rect', { x: 3, y, width: W - 6, height: barH, rx: 2.6, fill }));
    y += barH + gap;
  }
  return g;
}

// Self-check (runs only in the lab with ?selftest).
export function selfTest() {
  const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m}: ${a} != ${b}`); };
  eq(longCount(CREATION_JDN), [0, 0, 0, 0, 0], 'creation');
  eq(longCount(jdn(909, 1, 18)), [10, 4, 0, 0, 0], 'last long count 909');
  eq(longCount(jdn(2012, 12, 21)), [13, 0, 0, 0, 0], '13 baktun 2012');
  eq(astro(-1), 0, 'astro 1 BC');
  return 'maya-numerals ok';
}
