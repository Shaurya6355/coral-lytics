// Data loading, indexes, and small pure helpers shared across modules.
// Ported from handover-v4/reference/final-mockup/index.html.
import { state } from './state.js';

export const BAL = ["#181C43", "#293888", "#0C5EBE", "#3888BA", "#75AABE", "#B6C9CF", "#F1ECEB", "#DFBBB0", "#D08B73", "#BF573A", "#A52125", "#730E27", "#3C0912"];
export const balance = v => BAL[Math.max(0, Math.min(12, Math.round(v * 2) + 6))];
export const DOTC = ['#D9DEE3', '#9AA3AC', '#5C6670', '#0A0A0A'];
export const CLS = ['None', 'Mild', 'Moderate', 'Severe'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const fmt = n => n.toLocaleString('en-US');
export const avg = a => { a = a.filter(x => x != null); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };

// Dominant class of several surveys (classes 0 to 3): the class with the most
// surveys. On a tie, the more severe (higher) class wins.
export function dominantClass(classes) {
  const n = [0, 0, 0, 0];
  for (const c of classes) n[c]++;
  return n.reduce((best, count, c) => count >= n[best] ? c : best, 0);
}

export const ymy = k => Math.floor(k / 12);
export const ymm = k => k % 12;
export const monthLabel = k => `${MON[ymm(k)]} ${ymy(k)}`;
export const ymy2 = d => Math.floor(d / 10000) * 12 + Math.floor(d / 100) % 100 - 1;

// Eco-region bounding box, unwrapped across the date line when the region crosses it.
export function lonBox(r) {
  let [w, s, e, n] = r.bbox;
  if (r.lon360) { if (w > 180) w -= 360; if (e > 180) e -= 360; if (e < w) e += 360; }
  return [w, s, e, n];
}

// The year-month (as y*12+m-1) with the most surveys for a region, used as the
// default month when a region is opened without one specified.
export function peak(reg) {
  let b = 0, k = 0;
  reg.monthly.forEach(([y, m, n]) => { if (n > b) { b = n; k = y * 12 + m - 1; } });
  return k;
}

// Sample indexes for one region in one calendar month.
export function monthSamples(k) {
  const reg = state.reg, y = ymy(k), m = ymm(k) + 1, v = state.D.samples, out = [];
  for (const i of state.by.get(reg.id) || []) {
    const d = v.date[i];
    if (Math.floor(d / 10000) === y && Math.floor(d / 100) % 100 === m) out.push(i);
  }
  return out;
}

// The class of one site's samples in the current month (used to sort/label the site switcher).
export function cls0(si) {
  const ix = monthSamples(state.ym).filter(i => state.D.samples.site[i] === si);
  return dominantClass(ix.map(i => state.D.samples.cls[i]));
}

const FILES = ['samples', 'regions', 'sources', 'land10', 'region_hispaniola_2005_ssta', 'event_cane_bay_2005', 'details'];

// Fetches the eight JSON data files (NB: `samples` is one fetch of samples.json;
// seven listed here plus the implicit eighth, world_years.json, which is not
// currently consumed by any view but is validated for presence in build step 2).
export async function loadAll(onProgress) {
  let done = 0;
  const results = await Promise.all(FILES.map(name =>
    fetch(`./data/${name}.json`).then(r => {
      if (!r.ok) throw new Error(`${name}.json: HTTP ${r.status}`);
      return r.json();
    }).then(j => { done++; onProgress && onProgress(done / FILES.length); return j; })
  ));
  // world_years.json is fetched too so a missing/broken file fails loudly at boot,
  // matching SPEC.md step 2's "loads all eight JSON files" check, even though no
  // view reads it yet (it is prepared for a future per-year world layer).
  await fetch('./data/world_years.json').then(r => { if (!r.ok) throw new Error('world_years.json: HTTP ' + r.status); return r.json(); });

  const [samples, regions, sources, land, ssta, event, details] = results;
  state.D = samples;
  state.R = regions.filter(x => !x.name.startsWith('Unassigned'));
  state.SRC = sources;
  state.LAND = land;
  state.SSTA = ssta;
  state.EV = event;
  state.DT = details;
  state.R.forEach(x => state.regIdx[x.id] = x);
  const v = state.D.samples;
  for (let i = 0; i < v.site.length; i++) {
    const k = state.D.sites.region[v.site[i]];
    if (!state.by.has(k)) state.by.set(k, []);
    state.by.get(k).push(i);
  }
  return state;
}
