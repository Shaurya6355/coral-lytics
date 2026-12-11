// Small charts for the survey panel. Each replaces a bare number with the
// context that makes it readable. Values stay as text labels, so nothing
// depends on colour alone, and every chart has a text alternative.
import { state } from './state.js';

// The map's "temperature vs normal" colours (cmocean balance), -3 to +3 °C.
const RAMP = ['#181C43', '#293888', '#0C5EBE', '#3888BA', '#75AABE', '#B6C9CF', '#F1ECEB', '#DFBBB0', '#D08B73', '#BF573A', '#A52125', '#730E27', '#3C0912'];
const rampAt = v => RAMP[Math.round((Math.max(-3, Math.min(3, v)) + 3) / 6 * (RAMP.length - 1))];
const sgn = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)} °C`;
let uid = 0;

// 1. This survey month against the site's record coldest and warmest weeks,
// on one axis centred on normal. The track is painted with the map's own
// colour scale, so it also reads as a key for the map.
export function tempRange(lo, mid, hi) {
  if (lo == null || hi == null || mid == null) return '';
  const W = 320, L = 8, R = W - 8, y = 46;
  const a = Math.min(lo, mid, -0.5) - 0.15, b = Math.max(hi, mid, 0.5) + 0.15;
  const x = v => L + (v - a) / (b - a) * (R - L);
  const id = `tg${++uid}`;
  const stops = Array.from({ length: 13 }, (_, i) => { const v = a + (b - a) * i / 12; return `<stop offset="${i / 12}" stop-color="${rampAt(v)}"/>`; }).join('');
  const xm = x(mid), x0 = x(0);
  const anchor = xm < 70 ? 'start' : xm > W - 70 ? 'end' : 'middle';
  return `<figure class="pv" aria-label="This survey month was ${sgn(mid)} against normal. The coldest week on record here was ${sgn(lo)} and the warmest was ${sgn(hi)}.">
<svg viewBox="0 0 ${W} 92" aria-hidden="true">
 <defs><linearGradient id="${id}">${stops}</linearGradient></defs>
 <rect x="${L}" y="${y - 5}" width="${R - L}" height="10" rx="5" fill="url(#${id})"/>
 <line x1="${x0}" x2="${x0}" y1="${y - 11}" y2="${y + 11}" class="pv-zero"/>
 <text x="${x0}" y="${y + 26}" text-anchor="middle" class="pv-s">normal</text>
 <circle cx="${x(lo)}" cy="${y}" r="3.5" class="pv-end"/><circle cx="${x(hi)}" cy="${y}" r="3.5" class="pv-end"/>
 <text x="${L}" y="${y + 26}" class="pv-s">coldest week</text><text x="${L}" y="${y + 41}" class="pv-v">${sgn(lo)}</text>
 <text x="${R}" y="${y + 26}" text-anchor="end" class="pv-s">warmest week</text><text x="${R}" y="${y + 41}" text-anchor="end" class="pv-v">${sgn(hi)}</text>
 <path d="M${xm - 7},${y - 17} L${xm + 7},${y - 17} L${xm},${y - 8} Z" class="pv-mark"/>
 <text x="${xm}" y="${y - 23}" text-anchor="${anchor}" class="pv-v"><tspan class="pv-s">This survey month </tspan>${sgn(mid)}</text>
</svg></figure>`;
}

// 2. Heat stress as a meter against NOAA's alert levels (4 and 8 °C-weeks).
export function heatMeter(dhw) {
  if (dhw == null) return '';
  const W = 320, L = 8, R = W - 8, y = 34, max = 12, x = v => L + Math.min(v, max) / max * (R - L);
  const label = dhw >= 8 ? 'Severe bleaching likely' : dhw >= 4 ? 'Bleaching likely' : 'Below alert levels';
  return `<figure class="pv" aria-label="Heat stress ${dhw.toFixed(1)} °C-weeks. ${label} (NOAA). NOAA's alert levels are 4 and 8 °C-weeks.">
<svg viewBox="0 0 ${W} 70" aria-hidden="true">
 <text x="${L}" y="14" class="pv-v">${dhw.toFixed(1)}<tspan class="pv-s"> °C-weeks</tspan></text>
 <text x="${R}" y="14" text-anchor="end" class="pv-s">${label} (NOAA)</text>
 <rect x="${L}" y="${y - 5}" width="${R - L}" height="10" rx="5" class="pv-track"/>
 <rect x="${L}" y="${y - 5}" width="${Math.max(10, x(dhw) - L)}" height="10" rx="5" class="pv-heat"/>
 ${[4, 8].map(t => `<line x1="${x(t)}" x2="${x(t)}" y1="${y - 9}" y2="${y + 9}" class="pv-tick"/><text x="${x(t)}" y="${y + 24}" text-anchor="middle" class="pv-s">${t}${t === 4 ? ' risk' : ' likely'}</text>`).join('')}
 <text x="${L}" y="${y + 24}" class="pv-s">0</text><text x="${R}" y="${y + 24}" text-anchor="end" class="pv-s">${max}+</text>
</svg></figure>`;
}

// 3. Turbidity against every survey in the database: where this one sits
// between the clearest and the murkiest water.
let turSorted = null;
function turRank(v) {
  if (!turSorted) turSorted = Float64Array.from(state.DT.tur.filter(t => t != null)).sort();
  let lo = 0, hi = turSorted.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (turSorted[m] < v) lo = m + 1; else hi = m; }
  return lo / turSorted.length;
}
export function turStrip(tur) {
  if (tur == null || !state.DT || !state.DT.tur) return '';
  const p = turRank(tur), pct = Math.round(p * 100);
  const W = 320, L = 10, R = W - 10, y = 16, x = L + p * (R - L);
  const words = pct >= 50 ? `Murkier than ${pct} out of 100 surveys` : `Clearer than ${100 - pct} out of 100 surveys`;
  return `<figure class="pv pv-tur" aria-label="${words} in the database.">
<svg viewBox="0 0 ${W} 40" aria-hidden="true">
 <line x1="${L}" x2="${R}" y1="${y}" y2="${y}" class="pv-axis"/>
 <circle cx="${x}" cy="${y}" r="6" class="pv-ring"/>
 <text x="${L}" y="${y + 20}" class="pv-s">clearest</text><text x="${R}" y="${y + 20}" text-anchor="end" class="pv-s">murkiest</text>
</svg><figcaption>${words} in the database.</figcaption></figure>`;
}
