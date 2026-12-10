// The drought paradox.
// An engraved map of the Maya lowlands. Royal "lights" go out in the order a drought model predicts,
// then in the order they actually went out: the water-rich river capitals first.

import { el, svg, clamp, lerp, ease, loop } from '../lib/core.js';

// ---------- Geography (lat, lon). Approximate; drawn for orientation, not survey. ----------

const BOUNDS = { south: 13.5, north: 21.8, west: -93.8, east: -86.5 };
const COS = Math.cos((17.65 * Math.PI) / 180); // equirectangular, true scale at the map's middle latitude

// Land, traced clockwise from the Gulf coast at the west edge.
const LAND = [
  // Tabasco and the Laguna de Términos barrier
  [18.30, -93.80], [18.37, -93.50], [18.43, -93.20], [18.47, -93.00], [18.55, -92.82], [18.62, -92.68], [18.65, -92.45],
  [18.63, -92.20], [18.63, -91.97], [18.65, -91.84], [18.69, -91.72], [18.75, -91.58], [18.79, -91.47], [18.85, -91.35],
  // Campeche coast
  [18.97, -91.18], [19.15, -90.92], [19.36, -90.72], [19.55, -90.70], [19.64, -90.69], [19.85, -90.54], [20.05, -90.48],
  [20.24, -90.47], [20.45, -90.45], [20.68, -90.43], [20.86, -90.40], [21.02, -90.27],
  // Yucatán north coast
  [21.17, -90.03], [21.25, -89.82], [21.29, -89.66], [21.33, -89.40], [21.36, -89.12], [21.40, -88.88], [21.48, -88.55],
  [21.57, -88.24], [21.60, -88.00], [21.53, -87.68], [21.45, -87.45], [21.55, -87.25], [21.60, -87.10],
  // Quintana Roo coast
  [21.45, -86.98], [21.28, -86.82], [21.13, -86.76], [21.03, -86.79], [20.85, -86.87], [20.63, -87.07], [20.50, -87.22],
  [20.40, -87.31], [20.21, -87.43], [20.00, -87.47], [19.80, -87.45], [19.72, -87.60], [19.58, -87.58], [19.50, -87.44],
  [19.33, -87.46], [19.20, -87.55], [19.05, -87.56], [18.85, -87.64], [18.71, -87.71], [18.50, -87.76], [18.27, -87.83],
  // Ambergris Caye, then into Chetumal Bay and out along the Belize coast
  [18.10, -87.86], [17.92, -87.95], [17.84, -87.99], [17.98, -88.03], [18.15, -88.00], [18.35, -87.95], [18.55, -87.96],
  [18.68, -88.05], [18.62, -88.20], [18.50, -88.29], [18.40, -88.39], [18.37, -88.22], [18.36, -88.12], [18.22, -88.10],
  [18.00, -88.17], [17.75, -88.20], [17.50, -88.19], [17.25, -88.25], [16.97, -88.22], [16.75, -88.30], [16.52, -88.37],
  [16.35, -88.48], [16.18, -88.66], [16.10, -88.80], [15.92, -88.91],
  // Gulf of Honduras: Amatique Bay and the Manabique point, then the Honduran coast
  [15.83, -88.76], [15.78, -88.66], [15.73, -88.60], [15.80, -88.58], [15.90, -88.62], [15.97, -88.62], [15.90, -88.50],
  [15.80, -88.38], [15.72, -88.22], [15.78, -88.04], [15.85, -87.94], [15.82, -87.75], [15.79, -87.46], [15.75, -87.20],
  [15.78, -86.95], [15.78, -86.79], [15.84, -86.40], [15.90, -86.10],
  // corners sit outside the frame so the smoothed outline never bulges into view; then the Pacific coast
  [13.10, -86.10], [13.10, -89.00], [13.49, -89.32], [13.57, -89.83], [13.72, -90.10], [13.83, -90.40], [13.92, -90.82],
  [13.93, -91.15], [14.08, -91.55], [14.29, -91.91], [14.51, -92.19], [14.71, -92.40], [14.95, -92.65], [15.20, -92.92],
  [15.45, -93.20], [15.70, -93.50], [15.95, -93.80], [16.10, -94.20], [18.20, -94.20],
];
const ISLANDS = [
  [[20.59, -86.74], [20.50, -86.75], [20.40, -86.80], [20.30, -86.89], [20.27, -86.99], [20.34, -87.01], [20.45, -86.98], [20.52, -86.95], [20.58, -86.84]], // Cozumel
  [[21.27, -86.75], [21.24, -86.71], [21.20, -86.72], [21.23, -86.75]], // Isla Mujeres
  [[16.10, -86.98], [16.12, -86.88], [16.08, -86.86], [16.07, -86.95]], // Utila
  [[16.29, -86.60], [16.36, -86.52], [16.40, -86.50], [16.31, -86.50]], // Roatán
];
const LAKES = [
  [[18.61, -91.82], [18.66, -91.66], [18.73, -91.52], [18.70, -91.38], [18.58, -91.28], [18.46, -91.50], [18.47, -91.78], [18.55, -91.94], [18.62, -91.89]], // Laguna de Términos
  [[17.04, -89.92], [17.06, -89.80], [17.03, -89.68], [16.98, -89.65], [16.95, -89.72], [16.96, -89.82], [16.91, -89.88], [16.93, -89.93], [16.98, -89.96]], // Petén Itzá
  [[15.62, -89.42], [15.66, -89.20], [15.62, -88.98], [15.53, -88.95], [15.45, -89.10], [15.42, -89.30], [15.48, -89.40]], // Izabal
];
const ATOLLS = [[17.40, -87.83, 0.2, 0.07], [17.37, -87.53, 0.17, 0.05], [16.81, -87.77, 0.09, 0.06]]; // Turneffe, Lighthouse, Glover's
const REEF = [[18.15, -87.82], [17.85, -87.93], [17.50, -88.05], [17.00, -88.07], [16.60, -88.12], [16.25, -88.20], [16.08, -88.28]];

const RIVERS = {
  usumacinta: [[16.48, -90.53], [16.62, -90.70], [16.80, -90.90], [16.90, -90.98], [17.02, -91.10], [17.17, -91.27], [17.33, -91.37], [17.43, -91.48], [17.74, -91.77], [17.95, -91.98], [18.09, -92.14], [18.30, -92.40], [18.50, -92.60], [18.61, -92.67]],
  palizada: [[17.95, -91.98], [18.25, -92.09], [18.50, -91.94]],
  pasion: [[15.90, -89.95], [16.10, -90.00], [16.30, -90.10], [16.53, -90.19], [16.55, -90.35], [16.48, -90.53]],
  salinas: [[15.40, -90.65], [15.80, -90.55], [16.10, -90.55], [16.48, -90.53]],
  grijalva: [[17.20, -93.60], [17.55, -93.20], [17.99, -92.93], [18.30, -92.75], [18.55, -92.66]],
  candelaria: [[17.80, -90.55], [18.00, -90.80], [18.18, -91.05], [18.40, -91.20], [18.56, -91.30]],
  hondo: [[17.88, -89.10], [18.05, -88.88], [18.22, -88.68], [18.40, -88.48], [18.49, -88.31]],
  mopan: [[16.40, -89.38], [16.70, -89.30], [16.98, -89.20], [17.07, -89.14], [17.17, -89.07]],
  macal: [[16.75, -88.95], [16.95, -89.00], [17.10, -89.06], [17.17, -89.07]],
  belize: [[17.17, -89.07], [17.24, -88.85], [17.30, -88.65], [17.40, -88.45], [17.52, -88.24]],
  motagua: [[14.95, -91.10], [14.88, -90.70], [14.92, -90.30], [14.97, -90.00], [15.02, -89.65], [15.15, -89.30], [15.27, -89.06], [15.45, -88.80], [15.60, -88.50], [15.72, -88.23]],
  copan: [[14.84, -89.14], [14.86, -89.28], [14.82, -89.42]],
  dulce: [[15.62, -88.98], [15.73, -88.88], [15.82, -88.77]],
};
// River names sit beside a stretch of river: [name, river, from index, to index, side (-1 above, 1 below)].
const RIVER_LABELS = [['Usumacinta', 'usumacinta', 11, 8, -1], ['Pasión', 'pasion', 3, 1, 1], ['Motagua', 'motagua', 2, 4, 1], ['Belize R.', 'belize', 0, 4, -1], ['Río Hondo', 'hondo', 0, 4, -1]];

// Ridges for hachured relief.
const RIDGES = [
  { name: 'puuc', pts: [[20.62, -90.05], [20.47, -89.78], [20.33, -89.45], [20.14, -89.10]], len: 5 },
  { pts: [[16.95, -88.82], [16.72, -88.70], [16.48, -88.74], [16.30, -88.90]], len: 6 }, // Maya Mountains
  { pts: [[15.70, -91.85], [15.55, -91.25]], len: 8 }, // Cuchumatanes
  { pts: [[15.18, -90.25], [15.12, -89.60]], len: 7 }, // Sierra de las Minas
  { pts: [[15.30, -92.45], [14.90, -91.80], [14.65, -91.20], [14.50, -90.60], [14.35, -89.95]], len: 9 }, // volcanic chain
  { pts: [[16.75, -92.85], [16.50, -92.20], [16.20, -91.80]], len: 8 }, // Chiapas highlands
  { pts: [[14.62, -88.45], [14.50, -87.90], [14.38, -87.30]], len: 7 }, // western Honduras
];

// ---------- The argument ----------

const SITES = [
  { name: 'Uxmal', lat: 20.36, lon: -89.77, group: 'puuc', label: [-9, 4, 'end'] },
  { name: 'Labná', lat: 20.17, lon: -89.58, group: 'puuc', label: [9, 8, 'start'] },
  { name: 'Calakmul', lat: 18.11, lon: -89.81, group: 'interior', label: [-9, 4, 'end'] },
  { name: 'Tikal', lat: 17.22, lon: -89.62, group: 'interior', label: [-9, -4, 'end'], date: [869, -9, -17, 'end'] },
  { name: 'Caracol', lat: 16.76, lon: -89.12, group: 'interior', label: [-9, 4, 'end'] },
  { name: 'Piedras Negras', lat: 17.17, lon: -91.26, group: 'river', label: [-9, -3, 'end'] },
  { name: 'Yaxchilán', lat: 16.90, lon: -90.97, group: 'river', label: [-9, 6, 'end'] },
  { name: 'Quiriguá', lat: 15.27, lon: -89.04, group: 'river', label: [9, 13, 'start'] },
  { name: 'Copán', lat: 14.84, lon: -89.14, group: 'river', label: [0, 22, 'middle'], date: [822, 0, 35, 'middle'] },
  { name: 'Chan', lat: 17.05, lon: -89.10, group: 'chan', label: [9, -3, 'start'] },
];
const ROYAL = SITES.filter((s) => s.group === 'river' || s.group === 'interior').length;

// Each step: when (tick label), title, text, source. Lights are functions of the scrub position s (0..4).
const fade = (s, from) => ease.inOut(clamp(s - from));
const MODES = {
  predicted: {
    label: 'Drought model',
    light: { river: () => 1, interior: (s) => 1 - fade(s, 1), puuc: () => 0.1 },
    payoff: 'If drought were the prime mover, water should have bought time. Now switch to what happened.',
    steps: [
      { when: '8th c.', title: 'Royal capitals at their height', text: 'Population, building and Long Count dates on monuments all peak in the 8th century.', cite: 'Diamond, Collapse, p. 168' },
      { when: 'c. 760', title: 'Drought arrives', text: 'Lake cores record the worst drought in 7,000 years, peaking around 800, with a first, milder peak around 760. If it drove events, “its effects should have been global across the lowlands.” The Puuc, with only cisterns and aguadas, should not launch water-hungry building.', cite: 'Diamond, Collapse, pp. 173–174 · McAnany & Gallareta Negrón, p. 155' },
      { when: 'dry first', title: 'Dry capitals should fail first', text: 'Tikal, Calakmul and Caracol sit in the interior, where “there are no rivers and water is seasonally in short supply.” A drought should silence them first.', cite: 'McAnany & Gallareta Negrón, p. 155' },
      { when: 'wet last', title: 'Water should buy time', text: 'Copán, Quiriguá, Piedras Negras and Yaxchilán sit “astride a permanent water source.” Diamond expects drought to spare “centers with reliable water supplies, such as cenotes, wells, and lakes.”', cite: 'McAnany & Gallareta Negrón, p. 155 · Diamond, Collapse, p. 174' },
      { when: 'end', title: 'The model’s map', text: 'The last lights burn on the rivers. The dry interior and the Puuc are dark.', cite: 'A prediction, not a record' },
    ],
  },
  happened: {
    label: 'What happened',
    light: { river: (s) => 1 - fade(s, 1), interior: (s) => 1 - fade(s, 2), puuc: (s) => 0.1 + 0.9 * fade(s, 0) },
    payoff: 'The river capitals went quiet first and the dry interior lasted longer: “It is thus unlikely that drought was a prime mover.” (McAnany & Gallareta Negrón, p. 156)',
    steps: [
      { when: '8th c.', title: 'Royal capitals at their height', text: 'Population, building and Long Count dates on monuments all peak in the 8th century.', cite: 'Diamond, Collapse, p. 168' },
      { when: 'c. 760', title: 'The Puuc starts building', text: 'In the Puuc hills, with no water but cisterns and aguadas, an ambitious phase of monumental construction begins around 760, “requiring huge amounts of water” for plaster and mortar. There is “no evidence of drought.”', cite: 'McAnany & Gallareta Negrón, pp. 155–156' },
      { when: '822', title: 'The river capitals go quiet first', text: 'Copán, Quiriguá, Piedras Negras and Yaxchilán, astride permanent water, were “some of the earliest” to stop building and carving Long Count dates. Copán’s last Long Count date is 822.', cite: 'McAnany & Gallareta Negrón, p. 155 · Diamond, Collapse, p. 170' },
      { when: '869', title: 'The dry interior goes quiet later', text: 'Tikal, Calakmul and Caracol, with no rivers, “survived longer.” Tikal’s last dated monument is 869. The abandonment of dynastic centers stretched over 125 years.', cite: 'McAnany & Gallareta Negrón, pp. 155–156 · Diamond, Collapse, p. 171' },
      { when: '909', title: 'The last Long Count date', text: 'The last known Long Count date on any monument falls in 909. The Puuc, which grew after 750, peaks between 900 and 925.', cite: 'Diamond, Collapse, pp. 168, 171' },
    ],
  },
};
const lightOf = (mode, site, s) => (site.group === 'chan' ? 0 : MODES[mode].light[site.group](s));

// ---------- Styles ----------

const CSS = `
.a-drought { container-type: inline-size; padding: 22px 26px 0; color: var(--ink); }
.a-drought .d-head { margin: 0 0 18px; font-size: clamp(1.65rem, 3.5vw, 2.65rem); }
.a-drought .d-wrap { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: 34px; align-items: start; }
.a-drought .d-map { position: relative; }
.a-drought .d-map svg { display: block; width: 100%; height: auto; overflow: visible; }
.a-drought .d-sea { fill: var(--paper); }
.a-drought .d-wl { fill: none; stroke: var(--water); }
.a-drought .d-wl-gap { fill: none; stroke: var(--paper); }
.a-drought .d-land { fill: color-mix(in srgb, var(--paper-2) 78%, var(--husk) 22%); }
.a-drought .d-lake { fill: color-mix(in srgb, var(--paper) 70%, var(--water) 30%); stroke: var(--ink-2); stroke-width: .7; }
.a-drought .d-coast { fill: none; stroke: var(--ink); stroke-width: 1.05; stroke-linejoin: round; }
.a-drought .d-hach { fill: none; stroke: var(--soil); stroke-width: .5; stroke-linecap: round; opacity: .6; }
.a-drought .d-river { fill: none; stroke: var(--water); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }
.a-drought .d-river.minor { stroke-width: .8; opacity: .8; }
.a-drought .d-reef { fill: none; stroke: var(--water); stroke-width: 1; stroke-dasharray: .1 3; stroke-linecap: round; }
.a-drought .d-grat { fill: none; stroke: var(--ink); stroke-width: .5; opacity: .16; }
.a-drought .d-neat { fill: none; stroke: var(--ink); }
.a-drought .d-grad { fill: var(--ink); }
.a-drought .d-hatch line { stroke: var(--soil-2); stroke-width: .7; }
.a-drought .d-drought { transition: opacity .2s linear; }
.a-drought text { font-family: var(--serif); fill: var(--ink); paint-order: stroke; stroke: var(--paper); stroke-width: 3px; stroke-linejoin: round; }
.a-drought .d-site { font-size: 13px; font-variant: small-caps; letter-spacing: .05em; font-weight: 560; transition: fill .4s var(--ease); }
@container (max-width: 480px) { .a-drought .d-site { font-size: 12px; letter-spacing: .02em; } }
.a-drought .d-site.dark { fill: var(--ink-3); }
.a-drought .d-date { font: 500 11px var(--mono); font-variant-numeric: tabular-nums; fill: var(--cochineal); }
.a-drought .d-water { font-style: italic; font-size: 12px; letter-spacing: .14em; fill: color-mix(in srgb, var(--water) 70%, var(--ink)); }
.a-drought .d-rlabel { font-style: italic; font-size: 11.5px; letter-spacing: .03em; fill: color-mix(in srgb, var(--water) 60%, var(--ink)); }
.a-drought .d-region { font-size: 11px; letter-spacing: .24em; fill: var(--ink-3); stroke-width: 2.4px; }
.a-drought .d-deg { font: 500 11px var(--mono); fill: var(--ink-3); }
.a-drought .d-small { font: 500 11px var(--mono); letter-spacing: .08em; fill: var(--ink-2); }
.a-drought .d-title { font-family: var(--serif-display); font-size: 15px; letter-spacing: .12em; }
.a-drought .d-note { font-style: italic; font-size: 12px; fill: var(--ink-2); }
.a-drought .d-glow stop { stop-color: var(--maize); }
.a-drought .d-core { stroke: var(--ink); stroke-width: 1; }
.a-drought .d-ring { fill: none; stroke: var(--ink); stroke-width: .7; }
.a-drought .d-chan { fill: var(--paper); stroke: var(--jade); stroke-width: 1.4; }
.a-drought .d-panel { display: flex; flex-direction: column; gap: 18px; }
.a-drought .d-modes { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
.a-drought .d-step { min-height: 11rem; }
.a-drought .d-step h4 { margin: 0 0 8px; font: 420 1.5rem/1.12 var(--serif-display); letter-spacing: -.01em; }
.a-drought .d-step p.d-text { margin: 0 0 8px; font: 400 1rem/1.5 var(--serif); color: var(--ink-2); hyphens: none; }
.a-drought .d-step > * { transition: opacity .35s var(--ease), transform .35s var(--ease); }
.a-drought .d-step.swap > * { opacity: 0; transform: translateY(4px); }
.a-drought .d-legend { display: grid; gap: 7px; padding: 14px 0 0; border-top: 1px solid var(--rule); font: 400 .9rem/1.35 var(--serif); color: var(--ink-2); }
.a-drought .d-legend div { display: flex; gap: 10px; align-items: center; }
.a-drought .d-legend svg { flex: none; width: 26px; height: 18px; overflow: visible; }
.a-drought .d-legend .d-clarify { display: block; margin-top: 4px; font-style: italic; }
.a-drought .d-fair { margin: 0; padding: 12px 14px; border-left: 2px solid var(--maize); background: color-mix(in srgb, var(--paper) 55%, transparent); font: 400 .9rem/1.45 var(--serif); color: var(--ink-2); }
.a-drought .d-fair b { font: 600 11px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ink); margin-right: 6px; }
.a-drought .d-payoff { margin: 22px auto 0; max-width: 42rem; text-align: center; font: italic 400 1.1rem/1.45 var(--serif); color: var(--ink); min-height: 3em; transition: opacity .4s var(--ease); }
.a-drought .controls { margin: 16px -26px 0; gap: 14px; flex-wrap: nowrap; }
.a-drought .d-play { display: inline-flex; align-items: center; gap: 8px; flex: none; }
.a-drought .d-play svg { width: 10px; height: 10px; fill: currentColor; }
.a-drought .d-time { position: relative; flex: 1; min-width: 0; padding-bottom: 18px; }
.a-drought .d-time input { appearance: none; -webkit-appearance: none; width: 100%; height: 26px; margin: 0; background: transparent; cursor: pointer; display: block; }
.a-drought .d-time input::-webkit-slider-runnable-track { height: 2px; background: linear-gradient(to right, var(--ink) var(--p, 0%), var(--rule) var(--p, 0%)); }
.a-drought .d-time input::-moz-range-track { height: 2px; background: var(--rule); }
.a-drought .d-time input::-moz-range-progress { height: 2px; background: var(--ink); }
.a-drought .d-time input::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; margin-top: -7px; border-radius: 50%; background: var(--paper); border: 1.5px solid var(--ink); }
.a-drought .d-time input::-moz-range-thumb { width: 13px; height: 13px; border-radius: 50%; background: var(--paper); border: 1.5px solid var(--ink); }
.a-drought .d-ticks { position: absolute; left: 8px; right: 8px; top: 24px; height: 14px; pointer-events: none; }
.a-drought .d-ticks span { position: absolute; transform: translateX(-50%); font: 500 11px/1 var(--mono); color: var(--ink-3); white-space: nowrap; font-variant-numeric: tabular-nums; transition: color .3s; }
.a-drought .d-ticks span.on { color: var(--ink); }
.a-drought .d-ticks span::before { content: ''; position: absolute; left: 50%; top: -9px; width: 1px; height: 5px; background: var(--ink-3); }
.a-drought .readout { flex: none; min-width: 12.5rem; text-align: right; }
.a-drought .d-source { margin: 0 -26px; padding: 10px 26px 14px; font: 500 11px/1.5 var(--mono); letter-spacing: .05em; color: var(--ink-3); border-top: 1px solid color-mix(in srgb, var(--ink) 9%, transparent); }
@container (max-width: 760px) {
  .a-drought .d-body { display: flex; flex-direction: column; }
  .a-drought .d-wrap { display: contents; }
  .a-drought .d-map { order: 1; }
  .a-drought .controls { order: 2; flex-wrap: wrap; margin-bottom: 0; border-bottom: 1px solid var(--rule); }
  .a-drought .d-payoff { order: 3; margin: 16px auto 4px; min-height: 0; }
  .a-drought .d-panel { order: 4; margin: 14px 0 22px; }
  .a-drought .d-source { order: 5; }
  .a-drought .d-step { min-height: 0; }
  .a-drought .d-modes .btn { flex: 1 1 0; white-space: normal; line-height: 1.3; }
  .a-drought .d-time { order: 3; flex-basis: 100%; }
  .a-drought .readout { flex: 1 1 0; min-width: 0; margin-left: 0; text-align: right; width: auto; }
}
@media (max-width: 640px) { .a-drought { padding: 18px 16px 0; } .a-drought .controls { margin: 14px -16px 0; } .a-drought .d-source { margin: 0 -16px; padding: 10px 16px 14px; } }
`;

// ---------- Map drawing ----------

function projector(width) {
  const pad = width < 420 ? 10 : 14;
  const inner = width - pad * 2;
  const k = inner / ((BOUNDS.east - BOUNDS.west) * COS);
  const height = Math.round(inner * ((BOUNDS.north - BOUNDS.south) / ((BOUNDS.east - BOUNDS.west) * COS)) + pad * 2);
  const xy = ([lat, lon]) => [pad + (lon - BOUNDS.west) * COS * k, pad + (BOUNDS.north - lat) * k];
  return { width, height, pad, k, xy };
}

const line = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
// A smooth curve through points (Catmull-Rom as cubic Béziers).
function smooth(pts, closed = false) {
  const n = pts.length, at = (i) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? d + 'Z' : d;
}

// Hachures: short strokes falling away from a ridge line, longest at the crest.
function hachures(pts, len, seed) {
  let d = '', walked = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], seg = Math.hypot(x1 - x0, y1 - y0);
    const tx = (x1 - x0) / seg, ty = (y1 - y0) / seg;
    for (let t = 0; t < seg; t += 2.6) {
      const x = x0 + tx * t, y = y0 + ty * t, u = (walked + t) * 0.37 + seed;
      for (const side of [1, -1]) {
        const l = len * (0.55 + 0.45 * Math.abs(Math.sin(u * 1.7))) * (side > 0 ? 1 : 0.75);
        d += `M${(x - ty * side * 1.2).toFixed(1)} ${(y + tx * side * 1.2).toFixed(1)}l${(-ty * side * l).toFixed(1)} ${(tx * side * l).toFixed(1)}`;
      }
    }
    walked += seg;
  }
  return d;
}

function drawMap(width) {
  const P = projector(width), { xy, pad, k, height } = P;
  const small = width < 420;
  const land = smooth(LAND.map(xy), true);
  const root = svg('svg', { viewBox: `0 0 ${width} ${height}`, width, height, role: 'img', 'aria-label': 'Schematic engraved map of the Maya lowlands from the Gulf of Mexico to the Pacific, showing river capitals, interior capitals, the Puuc hills and Chan.' });
  const defs = root.appendChild(svg('defs'));
  defs.append(
    svg('clipPath', { id: 'drought-frame' }, svg('rect', { x: pad, y: pad, width: width - 2 * pad, height: height - 2 * pad })),
    svg('clipPath', { id: 'drought-landclip' }, svg('path', { d: land })),
    svg('radialGradient', { id: 'drought-glow', class: 'd-glow' }, svg('stop', { offset: 0, 'stop-opacity': 0.85 }), svg('stop', { offset: 0.45, 'stop-opacity': 0.32 }), svg('stop', { offset: 1, 'stop-opacity': 0 })),
    svg('pattern', { id: 'drought-hatch', class: 'd-hatch', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(38)' }, svg('line', { x1: 0, y1: 0, x2: 0, y2: 5 })),
  );
  root.append(svg('rect', { class: 'd-sea', x: 0, y: 0, width, height }));
  const map = root.appendChild(svg('g', { 'clip-path': 'url(#drought-frame)' }));

  // Water-lining: concentric lines echoing the coast, fading out to sea.
  const shores = [land, ...ISLANDS.map((p) => smooth(p.map(xy), true))].join('');
  const wl = map.appendChild(svg('g'));
  const rings = small ? 6 : 9;
  for (let i = rings; i >= 1; i--) {
    const r = 2.3 * i + 0.16 * i * i;
    wl.append(
      svg('path', { class: 'd-wl', d: shores, 'stroke-width': 2 * r + 0.7, 'stroke-opacity': (0.55 * (1 - i / (rings + 1))).toFixed(2) }),
      svg('path', { class: 'd-wl-gap', d: shores, 'stroke-width': 2 * r - 0.7 }),
    );
  }
  map.append(svg('path', { class: 'd-land', d: land }));
  ISLANDS.forEach((p) => map.append(svg('path', { class: 'd-land', d: smooth(p.map(xy), true) })));

  // Drought hatching over the land (shown from c. 760), relief hachures, lakes, rivers, coast.
  const drought = map.appendChild(svg('rect', { class: 'd-drought', x: 0, y: 0, width, height, fill: 'url(#drought-hatch)', 'clip-path': 'url(#drought-landclip)', opacity: 0 }));
  map.append(svg('path', { class: 'd-hach', d: RIDGES.map((r, i) => hachures(r.pts.map(xy), r.len * (small ? 0.65 : 1), i * 7)).join(''), 'clip-path': 'url(#drought-landclip)' }));
  LAKES.forEach((p) => map.append(svg('path', { class: 'd-lake', d: smooth(p.map(xy), true) })));
  const minor = new Set(['palizada', 'salinas', 'grijalva', 'candelaria', 'copan', 'dulce', 'macal']);
  for (const [name, pts] of Object.entries(RIVERS)) map.append(svg('path', { class: `d-river${minor.has(name) ? ' minor' : ''}`, d: smooth(pts.map(xy)) }));
  map.append(svg('path', { class: 'd-coast', d: land }));
  ISLANDS.forEach((p) => map.append(svg('path', { class: 'd-coast', d: smooth(p.map(xy), true), 'stroke-width': 0.8 })));
  map.append(svg('path', { class: 'd-reef', d: smooth(REEF.map(xy)) }));
  ATOLLS.forEach(([lat, lon, a, b]) => {
    const [cx, cy] = xy([lat, lon]);
    map.append(svg('ellipse', { class: 'd-reef', cx, cy, rx: b * COS * k, ry: a * k }));
  });

  // Graticule, one line per degree.
  const grat = [];
  for (let lat = 14; lat <= 21; lat++) grat.push(line([xy([lat, BOUNDS.west]), xy([lat, BOUNDS.east])]));
  for (let lon = -93; lon <= -87; lon++) grat.push(line([xy([BOUNDS.south, lon]), xy([BOUNDS.north, lon])]));
  map.append(svg('path', { class: 'd-grat', d: grat.join('') }));

  // Lettering: seas, regions, rivers.
  const text = (parent, x, y, cls, str, attrs = {}) => parent.appendChild(svg('text', { x, y, class: cls, ...attrs }, str));
  const at = (lat, lon) => xy([lat, lon]);
  text(map, ...at(19.35, small ? -92.15 : -92.75), 'd-water', 'GULF  OF  MEXICO', { 'text-anchor': 'middle', 'font-size': small ? 11 : null });
  const [cx, cy] = at(18.0, -86.78);
  text(map, cx, cy, 'd-water', 'CARIBBEAN  SEA', { 'text-anchor': 'middle', transform: `rotate(-90 ${cx} ${cy})` });
  text(map, ...at(14.45, -92.85), 'd-water', small ? 'PACIFIC' : 'PACIFIC  OCEAN', { 'text-anchor': 'middle' });
  text(map, ...at(19.45, -88.75), 'd-region', small ? 'NORTH' : 'NORTHERN LOWLANDS', { 'text-anchor': 'middle' });
  text(map, ...at(18.62, -89.8), 'd-region', small ? 'SOUTH' : 'SOUTHERN LOWLANDS', { 'text-anchor': 'middle' });
  text(map, ...at(15.22, -91.5), 'd-region', 'HIGHLANDS', { 'text-anchor': 'middle' });
  const [px, py] = at(20.74, -89.52);
  text(map, px, py, 'd-region', 'PUUC HILLS', { 'text-anchor': 'middle', transform: `rotate(28 ${px} ${py})` });
  for (const [label, river, a, b, side] of RIVER_LABELS) {
    const pts = RIVERS[river].map(xy);
    const [[x0, y0], [x1, y1]] = pts[a][0] < pts[b][0] ? [pts[a], pts[b]] : [pts[b], pts[a]];
    const deg = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    text(map, mx, my, 'd-rlabel', label, { 'text-anchor': 'middle', dy: side < 0 ? -5 : 13, transform: `rotate(${deg.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})` });
  }

  // Sites: a glow, a core, and the mark of their water.
  const marks = SITES.map((site) => {
    const [x, y] = xy([site.lat, site.lon]);
    const g = map.appendChild(svg('g', { class: 'd-mark' }));
    const [dx, dy, anchor] = site.label;
    if (site.group === 'chan') {
      g.append(svg('rect', { class: 'd-chan', x: x - 3.5, y: y - 3.5, width: 7, height: 7 }));
      const t = text(g, x + dx, y + dy, 'd-site', 'Chan', { 'text-anchor': anchor });
      return { site, g, label: t };
    }
    const glow = g.appendChild(svg('circle', { cx: x, cy: y, r: 16, fill: 'url(#drought-glow)' }));
    if (site.group === 'river') for (const r of [7, 10]) g.append(svg('circle', { class: 'd-ring', cx: x, cy: y, r, 'stroke-dasharray': r === 10 ? '2 2' : null }));
    if (site.group === 'puuc') g.append(svg('path', { class: 'd-ring', d: `M${x - 7} ${y + 5}L${x} ${y - 7}L${x + 7} ${y + 5}Z` }));
    if (site.group === 'interior') g.append(svg('rect', { class: 'd-ring', x: x - 6.5, y: y - 6.5, width: 13, height: 13 }));
    const core = g.appendChild(svg('circle', { class: 'd-core', cx: x, cy: y, r: 3.4 }));
    const label = text(g, x + dx, y + dy, 'd-site', site.name, { 'text-anchor': anchor });
    const [year, ddx, ddy, danchor] = site.date || [];
    const date = year ? text(g, x + ddx, y + ddy, 'd-date', small ? year : `last date ${year}`, { 'text-anchor': danchor, opacity: 0 }) : null;
    return { site, glow, core, label, date };
  });

  // Neatline with a graduated border (alternating half-degree bars), degree labels, cartouche, scale, north.
  const furniture = root.appendChild(svg('g'));
  // Double frame with alternating half-degree bars between the lines, as on an engraved sheet.
  const band = small ? 3 : 4, out = pad - band;
  for (let deg = Math.ceil(BOUNDS.south * 2) / 2; deg < BOUNDS.north; deg += 0.5) {
    if ((deg * 2) % 2) continue;
    const [, y0] = at(Math.min(deg + 0.5, BOUNDS.north), BOUNDS.west), [, y1] = at(deg, BOUNDS.west);
    for (const x of [out, width - pad]) furniture.append(svg('rect', { class: 'd-grad', x, y: y0, width: band, height: y1 - y0 }));
  }
  for (let deg = Math.ceil(BOUNDS.west * 2) / 2; deg < BOUNDS.east; deg += 0.5) {
    if (Math.abs(deg * 2) % 2) continue;
    const [x0] = at(BOUNDS.north, deg), [x1] = at(BOUNDS.north, Math.min(deg + 0.5, BOUNDS.east));
    for (const y of [out, height - pad]) furniture.append(svg('rect', { class: 'd-grad', x: x0, y, width: x1 - x0, height: band }));
  }
  furniture.append(
    svg('rect', { class: 'd-neat', x: out, y: out, width: width - 2 * out, height: height - 2 * out, 'stroke-width': 0.8 }),
    svg('rect', { class: 'd-neat', x: pad, y: pad, width: width - 2 * pad, height: height - 2 * pad, 'stroke-width': 0.8 }),
    svg('rect', { class: 'd-neat', x: 1.5, y: 1.5, width: width - 3, height: height - 3, 'stroke-width': 0.5 }),
  );
  if (!small) {
    for (const lat of [15, 17, 19]) text(furniture, pad + 4, at(lat, BOUNDS.west)[1] - 3, 'd-deg', `${lat}°N`);
    for (const lon of [-92, -90, -88]) text(furniture, at(BOUNDS.south, lon)[0] + 3, height - pad - 4, 'd-deg', `${-lon}°W`);
  }

  // Cartouche in the Gulf.
  // On a phone the figure title names the map and the source line carries the caveat, so no cartouche.
  const cw = small ? 84 : 172, ch = small ? 24 : 56, cxx = pad + (small ? 8 : 14), cyy = pad + (small ? 8 : 14);
  if (!small) furniture.append(
    svg('rect', { x: cxx, y: cyy, width: cw, height: ch, fill: 'var(--paper)', class: 'd-neat', 'stroke-width': 0.8 }),
    svg('rect', { x: cxx + 3, y: cyy + 3, width: cw - 6, height: ch - 6, fill: 'none', class: 'd-neat', 'stroke-width': 0.5 }),
  );
  if (!small) {
    text(furniture, cxx + cw / 2, cyy + 25, 'd-title', 'MAYA LOWLANDS', { 'text-anchor': 'middle' });
    text(furniture, cxx + cw / 2, cyy + 43, 'd-note', 'schematic · AD 750–925', { 'text-anchor': 'middle' });
  }

  // Scale bar (100 km) and north arrow, also in the Gulf.
  const km = (k / 111) * 100, [sx, sy] = [cxx + 2, cyy + ch + (small ? 32 : 56)];
  for (let i = 0; i < 4; i++) furniture.append(svg('rect', { x: sx + (i * km) / 4, y: sy, width: km / 4, height: 4, fill: i % 2 ? 'var(--paper)' : 'var(--ink)', stroke: 'var(--ink)', 'stroke-width': 0.6 }));
  text(furniture, sx, sy - 5, 'd-small', '0');
  text(furniture, sx + km, sy - 5, 'd-small', '100 km', { 'text-anchor': 'middle' });
  const nx = cxx + cw - (small ? 8 : 22), ny = cyy + ch + (small ? 32 : 40), nl = small ? 13 : 18;
  furniture.append(
    svg('path', { d: `M${nx} ${ny - nl}L${nx + 4.5} ${ny + 4}L${nx} ${ny}Z`, fill: 'var(--ink)' }),
    svg('path', { d: `M${nx} ${ny - nl}L${nx - 4.5} ${ny + 4}L${nx} ${ny}Z`, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 0.7 }),
  );
  text(furniture, nx, ny - nl - 4, 'd-small', 'N', { 'text-anchor': 'middle' });

  return { root, marks, drought };
}

// Small legend glyphs drawn to match the map marks.
function legendMark(kind) {
  const s = svg('svg', { viewBox: '-13 -9 26 18', 'aria-hidden': 'true' });
  if (kind === 'river') s.append(svg('circle', { class: 'd-ring', r: 7 }), svg('circle', { class: 'd-ring', r: 10, 'stroke-dasharray': '2 2' }));
  if (kind === 'interior') s.append(svg('rect', { class: 'd-ring', x: -6.5, y: -6.5, width: 13, height: 13 }));
  if (kind === 'puuc') s.append(svg('path', { class: 'd-ring', d: 'M-7 5L0 -7L7 5Z' }));
  if (kind === 'chan') { s.append(svg('rect', { class: 'd-chan', x: -3.5, y: -3.5, width: 7, height: 7 })); return s; }
  if (kind === 'date') { s.append(svg('text', { class: 'd-date', 'text-anchor': 'middle', y: 4 }, '822')); return s; }
  if (kind === 'hatch') { s.append(svg('rect', { x: -12, y: -7, width: 24, height: 14, fill: 'url(#drought-hatch)', stroke: 'var(--rule)' })); return s; }
  s.append(svg('circle', { class: 'd-core', r: 3.4, fill: 'var(--maize)' }));
  return s;
}

// ---------- Mount ----------

export default {
  id: 'drought',
  title: 'The drought paradox',
  caption: 'Press play to watch royal capitals stop raising dated monuments in the order a drought model predicts, then switch to what happened. Water-rich river capitals went quiet first.',

  mount(stage, ctx) {
    stage.classList.add('a-drought');
    if (!document.getElementById('a-drought-style')) document.head.append(el('style', { id: 'a-drought-style' }, CSS));

    const lead = el('h3', { class: 'd-head' }, 'The drought paradox');
    const mapBox = el('div', { class: 'd-map' });
    const modeBtns = Object.entries(MODES).map(([key, m]) => el('button', { type: 'button', class: 'btn', 'data-mode': key, 'aria-pressed': 'false' }, m.label));
    const title = el('h4'), body = el('p', { class: 'd-text' });
    const step = el('div', { class: 'd-step', 'aria-live': 'polite' }, title, body);
    const legend = el('div', { class: 'd-legend' },
      el('div', {}, legendMark('river'), 'River capital'),
      el('div', {}, legendMark('interior'), 'Interior capital, no river'),
      el('div', {}, legendMark('puuc'), 'Puuc city, no river'),
      el('div', {}, legendMark('chan'), 'Chan, a farming community'),
      el('div', {}, legendMark('hatch'), 'Drought peaks, c. 760–910'),
      el('div', {}, legendMark('date'), 'Last dated monument'),
      el('span', { class: 'd-clarify' }, 'A light going out marks the end of royal monuments, not of the people.'));
    const fair = el('p', { class: 'd-fair' }, el('b', {}, 'Fair note'),
      'Drought was real. Diamond reads it in four peaks, around 760, 810–820, 860 and 910, and notes that the last monument dates at large centers cluster near the three worst (Collapse, pp. 173–174). McAnany and Gallareta Negrón call the core evidence for drying “not widespread” (p. 155) but agree that drought could destabilize kingdoms already under political and economic stress (p. 163).');
    const modes = el('div', { class: 'd-modes', role: 'group', 'aria-label': 'Map mode' }, ...modeBtns);
    const panel = el('div', { class: 'd-panel' }, step, legend, fair);
    const payoff = el('p', { class: 'd-payoff' });
    const playIcon = svg('svg', { viewBox: '0 0 10 10', 'aria-hidden': 'true' }, svg('path', { d: 'M1 0L10 5L1 10Z' }));
    const playLabel = el('span', {}, 'Play');
    const play = el('button', { type: 'button', class: 'btn maize d-play' }, playIcon, playLabel);
    const scrub = el('input', { type: 'range', min: 0, max: 4, step: 0.01, value: 0, 'aria-label': 'Sequence position' });
    const ticks = el('div', { class: 'd-ticks', 'aria-hidden': 'true' }, ...[0, 1, 2, 3, 4].map((i) => el('span', { style: { left: `${i * 25}%` } })));
    const readout = el('span', { class: 'readout' });
    const controls = el('div', { class: 'controls' }, play, el('div', { class: 'd-time' }, scrub, ticks), readout);
    const source = el('p', { class: 'd-source' }, 'SOURCE · McAnany & Gallareta Negrón, pp. 155–156, 163 · Diamond, Collapse, pp. 168, 170–171, 173–174 · Robin, Everyday Life Matters, pp. 105–106 · schematic map');
    // On a phone the body becomes one column with the controls right under the map (see CSS); the panel holds no
    // focusable elements, so keyboard order (modes, play, scrubber) matches what is seen at every width.
    stage.append(el('div', { class: 'd-body' }, lead, modes, el('div', { class: 'd-wrap' }, mapBox, panel), payoff, controls, source));

    // State: scrub position s (0..4), mode blend m (0 predicted → 1 happened).
    let mode = 'predicted', s = 0, m = 0, playing = false, holdT = 0, drawn = null, shownStep = -1;
    const stepOf = () => clamp(Math.round(s - 0.15), 0, 4);

    const render = () => {
      if (!drawn) return;
      for (const mk of drawn.marks) {
        if (mk.site.group === 'chan') continue;
        const L = lerp(lightOf('predicted', mk.site, s), lightOf('happened', mk.site, s), m);
        mk.glow.setAttribute('r', (6 + 12 * L).toFixed(2));
        mk.glow.setAttribute('opacity', (L * 0.95).toFixed(3));
        mk.core.setAttribute('fill', L > 0.5 ? 'var(--maize)' : 'var(--paper)');
        mk.core.setAttribute('r', (2.6 + 1.2 * L).toFixed(2));
        mk.label.classList.toggle('dark', L < 0.5);
        if (mk.date) mk.date.setAttribute('opacity', (m * (1 - L)).toFixed(3));
      }
      drawn.drought.setAttribute('opacity', (0.55 * fade(s, 0)).toFixed(3));
      scrub.value = s;
      scrub.style.setProperty('--p', `${(s / 4) * 100}%`);
      const lit = SITES.filter((x) => x.group === 'river' || x.group === 'interior').filter((x) => lerp(lightOf('predicted', x, s), lightOf('happened', x, s), m) > 0.5).length;
      readout.textContent = `${lit} of ${ROYAL} capitals still dating`;
      const k = stepOf();
      if (k !== shownStep) showStep(k);
      payoff.textContent = s > 3.6 ? MODES[mode].payoff : '';
    };

    let swapTimer = 0;
    const showStep = (k, announce = true) => {
      shownStep = k;
      const st = MODES[mode].steps[k];
      const apply = () => {
        title.textContent = st.title;
        body.textContent = st.text;
        step.classList.remove('swap');
      };
      clearTimeout(swapTimer); // a quicker scrub replaces the swap still waiting
      if (ctx.reducedMotion) apply();
      else { step.classList.add('swap'); swapTimer = setTimeout(apply, 180); }
      [...ticks.children].forEach((t, i) => { t.textContent = MODES[mode].steps[i].when; t.classList.toggle('on', i === k); });
      scrub.setAttribute('aria-valuetext', `Step ${k + 1} of 5: ${st.title}`);
      if (announce) ctx.announce(`${st.title}. ${st.text}`);
    };

    // Play: hold on each step, then ease to the next. Reduced motion jumps to the end state.
    const HOLD = 2.4, MOVE = 1.5;
    let from = 0;
    const run = loop((t, dt) => {
      let busy = false;
      const target = mode === 'happened' ? 1 : 0;
      if (Math.abs(m - target) > 0.001) { m += (target - m) * (1 - Math.exp(-dt * 6)); if (Math.abs(m - target) < 0.002) m = target; busy = true; }
      if (playing) {
        busy = true;
        holdT += dt;
        if (holdT > HOLD) {
          const k = clamp((holdT - HOLD) / MOVE);
          s = from + ease.inOut(k);
          if (k >= 1) { from = s = Math.round(s); holdT = 0; if (s >= 4) setPlaying(false); }
        }
      }
      render();
      if (!busy) run.stop();
    });

    const setPlaying = (on) => {
      playing = on;
      playLabel.textContent = on ? 'Pause' : s >= 4 ? 'Replay' : 'Play';
      playIcon.firstChild.setAttribute('d', on ? 'M1 0H4V10H1ZM6 0H9V10H6Z' : 'M1 0L10 5L1 10Z');
      play.setAttribute('aria-label', on ? 'Pause the sequence' : 'Play the sequence');
    };
    play.addEventListener('click', () => {
      if (playing) { setPlaying(false); return; }
      if (s >= 4) s = 0;
      if (ctx.reducedMotion) { s = 4; setPlaying(false); render(); return; }
      from = Math.floor(s); s = from; holdT = HOLD * 0.7;
      setPlaying(true);
      run.start();
    });
    scrub.addEventListener('input', () => { s = +scrub.value; from = Math.floor(s); setPlaying(false); run.start(); render(); });
    scrub.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      s = clamp(d > 0 ? Math.floor(s + 1e-6) + 1 : Math.ceil(s - 1e-6) - 1, 0, 4);
      setPlaying(false); render();
    });
    const setMode = (key) => {
      mode = key;
      modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === key)));
      if (ctx.reducedMotion) m = key === 'happened' ? 1 : 0;
      showStep(stepOf(), false);
      ctx.announce(`${MODES[key].label}. ${MODES[key].steps[stepOf()].title}.`);
      run.start(); render();
    };
    modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

    const draw = () => {
      const w = Math.round(mapBox.clientWidth);
      if (!w || drawn?.width === w) return;
      const d = drawMap(w);
      mapBox.replaceChildren(d.root);
      drawn = { ...d, width: w };
      render();
    };
    const ro = new ResizeObserver(draw);
    ro.observe(mapBox);
    setMode('predicted');
    setPlaying(false);
    draw();

    return {
      pause() { run.stop(); },
      resume() { if (playing || Math.abs(m - (mode === 'happened' ? 1 : 0)) > 0.001) run.start(); },
      destroy() { run.stop(); ro.disconnect(); stage.replaceChildren(); },
    };
  },
};
