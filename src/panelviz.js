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
  return `<figure class="pv" aria-label="At this survey the sea was ${sgn(mid)} against the average. The coldest week on record here was ${sgn(lo)} and the warmest was ${sgn(hi)}.">
<svg viewBox="0 0 ${W} 92" aria-hidden="true">
 <defs><linearGradient id="${id}">${stops}</linearGradient></defs>
 <rect x="${L}" y="${y - 5}" width="${R - L}" height="10" rx="5" fill="url(#${id})"/>
 <line x1="${x0}" x2="${x0}" y1="${y - 11}" y2="${y + 11}" class="pv-zero"/>
 <text x="${x0}" y="${y + 26}" text-anchor="middle" class="pv-s">average</text>
 <circle cx="${x(lo)}" cy="${y}" r="3.5" class="pv-end"/><circle cx="${x(hi)}" cy="${y}" r="3.5" class="pv-end"/>
 <text x="${L}" y="${y + 26}" class="pv-s">coldest week</text><text x="${L}" y="${y + 41}" class="pv-v">${sgn(lo)}</text>
 <text x="${R}" y="${y + 26}" text-anchor="end" class="pv-s">warmest week</text><text x="${R}" y="${y + 41}" text-anchor="end" class="pv-v">${sgn(hi)}</text>
 <path d="M${xm - 7},${y - 17} L${xm + 7},${y - 17} L${xm},${y - 8} Z" class="pv-mark"/>
 <text x="${xm}" y="${y - 23}" text-anchor="${anchor}" class="pv-v"><tspan class="pv-s">this survey </tspan>${sgn(mid)}</text>
</svg></figure>`;
}

// 2. Heat stress as a meter on NOAA's warning scale. Numbers sit above the
// marks and plain words sit below, so nobody has to know what "8" means.
// The number in everyday terms: N °C-weeks is the same as N weeks at 1 °C
// above the usual summer high.
export const heatPlain = dhw => dhw < 0.5 ? 'Little or no extra heat in the 12 weeks before the survey.'
  : `About the same as ${Math.round(dhw)} week${Math.round(dhw) === 1 ? '' : 's'} at 1 °C above the usual summer high.`;
export const heatVerdict = dhw => dhw >= 8 ? 'Severe bleaching likely' : dhw >= 4 ? 'Bleaching likely' : 'Low risk of bleaching';
export function heatMeter(dhw) {
  if (dhw == null) return '';
  const W = 320, L = 8, R = W - 8, y = 40, max = 12, x = v => L + Math.min(v, max) / max * (R - L);
  const zones = [[0, 4, 'Low risk'], [4, 8, 'Bleaching likely'], [8, 12, 'Severe bleaching']];
  return `<figure class="pv" aria-label="Heat stress ${dhw.toFixed(1)} degree-weeks. ${heatVerdict(dhw)}. Under 4 is low risk, 4 to 8 bleaching is likely, 8 or more severe bleaching is likely.">
<svg viewBox="0 0 ${W} 74" aria-hidden="true">
 <rect x="${L}" y="${y - 6}" width="${R - L}" height="12" rx="6" class="pv-track"/>
 <rect x="${L}" y="${y - 6}" width="${Math.max(12, x(dhw) - L)}" height="12" rx="6" class="pv-heat"/>
 ${[4, 8].map(t => `<line x1="${x(t)}" x2="${x(t)}" y1="${y - 11}" y2="${y + 11}" class="pv-tick"/>`).join('')}
 ${[[0, 'start', L], [4, 'middle', x(4)], [8, 'middle', x(8)], [12, 'end', R]].map(([t, a, px]) => `<text x="${px}" y="${y - 17}" text-anchor="${a}" class="pv-v">${t}${t === 12 ? '+' : ''}</text>`).join('')}
 ${zones.map(([a, b, t]) => `<text x="${(x(a) + x(b)) / 2}" y="${y + 29}" text-anchor="middle" class="pv-s">${t}</text>`).join('')}
</svg></figure>`;
}
