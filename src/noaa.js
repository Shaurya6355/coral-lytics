// Live NOAA data. SPEC.md section 9, used verbatim (PacIOOS ERDDAP, dataset
// dhw_5km, CORS allowed). Latitude runs north to south on this server.
// No data before 25 March 1985.
const BASE = 'https://pae-paha.pacioos.hawaii.edu/erddap/griddap/dhw_5km.csv';
const snap = v => (Math.round((v - 0.025) / 0.05) * 0.05 + 0.025).toFixed(3);
const cache = new Map();
function get(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(url).then(r => { if (!r.ok) throw new Error('NOAA ' + r.status); return r.text(); });
  cache.set(url, p);
  p.catch(() => cache.delete(url));
  return p;
}
// Daily anomaly for one site. The panel chart needs only CRW_SSTANOMALY.
export async function dailyAnomaly(lat, lon, startISO, endISO) {
  const sel = `[(${startISO}T12:00:00Z):1:(${endISO}T12:00:00Z)][(${snap(lat)}):1:(${snap(lat)})][(${snap(lon)}):1:(${snap(lon)})]`;
  const txt = await get(`${BASE}?CRW_SSTANOMALY${sel}`);
  return txt.trim().split('\n').slice(2).map(l => { const p = l.split(','); return { date: p[0].slice(0, 10), ssta_c: +p[3] }; }).filter(d => isFinite(d.ssta_c));
}
// Monthly mean anomaly for a box, 0.25 degree cells. Returns [[lon,lat,anomaly],...]
export async function monthAnomaly([w, s, e, n], year, month) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate(), mm = String(month).padStart(2, '0');
  const stride = (e - w) > 30 ? 10 : 5;
  const q = `CRW_SSTANOMALY[(${year}-${mm}-01T12:00:00Z):7:(${year}-${mm}-${last}T12:00:00Z)][(${snap(n)}):${stride}:(${snap(s)})][(${snap(w)}):${stride}:(${snap(e)})]`;
  const txt = await get(`${BASE}?${q}`);
  const sum = new Map();
  for (const l of txt.trim().split('\n').slice(2)) { const p = l.split(','), v = +p[3]; if (!isFinite(v)) continue; const k = p[2] + ',' + p[1]; const o = sum.get(k) || { s: 0, n: 0 }; o.s += v; o.n++; sum.set(k, o); }
  return [...sum].map(([k, o]) => { const [lo, la] = k.split(',').map(Number); return [lo, la, o.s / o.n]; });
}

// Precomputed daily anomaly, one file per region (E1, scripts/fetch_noaa_daily.py).
const regionFiles = new Map(); // regionId -> Promise<object|null>
export function loadRegionDaily(regionId) {
  if (!regionFiles.has(regionId)) {
    const p = fetch(`./data/noaa/r${regionId}.json`)
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
    regionFiles.set(regionId, p);
  }
  return regionFiles.get(regionId);
}
// Returns: an array of {date, ssta_c} (same shape as dailyAnomaly), [] when NOAA
// has no data for this pair, or undefined when the pair is not in the file.
export async function storedDaily(regionId, siteId, surveyISO) {
  const f = await loadRegionDaily(regionId);
  if (!f) return undefined;
  const key = `${siteId}_${surveyISO.replaceAll('-', '')}`;
  if (!(key in f.d)) return undefined;
  const v = f.d[key];
  if (v === null) return [];
  const t0 = Date.parse(surveyISO + 'T12:00:00Z') - 30 * 86400000;
  return v.flatMap((x, i) => (x === null ? [] : [{ date: new Date(t0 + i * 86400000).toISOString().slice(0, 10), ssta_c: x / 100 }]));
}

// Earliest day with satellite coverage.
export const NOAA_START = '1985-03-25';
export function beforeNoaaStart(iso) { return iso < NOAA_START; }
