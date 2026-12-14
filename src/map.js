// MapLibre setup, land/ocean layers, temperature layer (local + live NOAA),
// and survey dot/group rendering. Ported from the reference mockup's initMap,
// oceanVis, drawTemp, drawAll, agg and regroup, plus the live NOAA path added
// for SPEC.md section 9 (the mockup only draws the Hispaniola 2005 local file).
import maplibregl from 'maplibre-gl';
import { state } from './state.js';
import { balance, ymy, ymm, monthSamples, dominantClass, DOTC } from './data.js';
import { monthAnomaly } from './noaa.js';

const OCEANS = [['Pacific Ocean', -150, 8, 0, 6], ['Atlantic Ocean', -38, 14, 0, 6], ['Atlantic Ocean', -58.4, 14.6, 4, 7], ['Indian Ocean', 78, -14, 0, 6], ['Caribbean Sea', -67.2, 14.9, 3.5, 8], ['Gulf of Mexico', -90, 24.5, 3.5, 8], ['Red Sea', 38.3, 20.5, 3.5, 8], ['Arabian Sea', 64, 14, 3.5, 7], ['South China Sea', 113, 13.5, 3.5, 7], ['Coral Sea', 153, -17.5, 3.5, 7], ['Philippine Sea', 132, 19, 3.5, 7], ['Timor Sea', 127, -11, 4, 8], ['Java Sea', 110.5, -5, 4, 8]];
const EMPTY = { type: 'FeatureCollection', features: [] };
const FIT_PAD = { top: 70, bottom: 40, left: 390, right: 440 };

let handlers = { onRegionClick: null, onGroupClick: null, onSampleClick: null };
export function setMapHandlers(h) { handlers = { ...handlers, ...h }; }

export function initMap(container) {
  return new Promise(resolve => {
    const map = new maplibregl.Map({
      container, style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#FFFFFF' } }] },
      center: [-150, 8], zoom: 1.6, attributionControl: false, renderWorldCopies: false, dragRotate: false, pitchWithRotate: false, fadeDuration: 0,
    });
    state.map = map;
    // Keep the map from being dragged or zoomed out into empty white space above
    // the Arctic or below Antarctica. Zoom flights are left alone.
    const LAT_N = 78, LAT_S = -66;
    const keepInside = () => {
      const h = map.getContainer().clientHeight, c = map.getCenter().lng;
      const top = map.project([c, LAT_N]).y, bot = map.project([c, LAT_S]).y;
      if (top > 1 && bot < h - 1) map.easeTo({ zoom: map.getZoom() + Math.log2(h / (bot - top)) + .01, duration: 250 });
      else if (top > 1) map.panBy([0, top], { duration: 250 });
      else if (bot < h - 1) map.panBy([0, bot - h], { duration: 250 });
    };
    // Skip the zoom flights between the world and a region.
    let keepT;
    const later = () => {
      clearTimeout(keepT);
      keepT = setTimeout(() => {
        if (map.isMoving() || document.querySelector('.app.leaving,.app.entering')) return later();
        keepInside();
      }, 120);
    };
    map.on('moveend', later);
    map.on('load', () => {
      map.addSource('temp', { type: 'geojson', data: EMPTY });
      map.addSource('land', { type: 'geojson', data: state.LAND });
      map.addSource('bbox', { type: 'geojson', data: EMPTY });
      map.addSource('all', { type: 'geojson', data: EMPTY });
      map.addSource('cur', { type: 'geojson', data: EMPTY, promoteId: 'gi' });
      map.addLayer({ id: 'temp', type: 'fill', source: 'temp', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': .9, 'fill-antialias': false } });
      map.addLayer({ id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#E9E2CF' } });
      map.addLayer({ id: 'coast', type: 'line', source: 'land', paint: { 'line-color': '#C9BFA6', 'line-width': .8 } });
      map.addLayer({ id: 'bbox', type: 'line', source: 'bbox', paint: { 'line-color': '#0A0A0A', 'line-width': 1, 'line-dasharray': [3, 3], 'line-opacity': .55 } });
      map.addLayer({ id: 'all', type: 'circle', source: 'all', paint: { 'circle-color': ['get', 'c'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 2.6, 8, 4.2, 12, 6.5], 'circle-opacity': .8, 'circle-stroke-color': '#fff', 'circle-stroke-width': .6 } });
      // A hovered dot grows a little and gets a black outline (feature state 'hover').
      const HOV = ['boolean', ['feature-state', 'hover'], false];
      // The halo is a black disc just outside the dot's white border, so the
      // highlight shows on every class, Severe (black) included. Same look as
      // the homepage bubbles and the selected-dot ring.
      map.addLayer({ id: 'cur-halo', type: 'circle', source: 'cur', paint: { 'circle-color': '#0A0A0A', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 9, 8, 12.5, 12, 15.5], 'circle-opacity': ['case', HOV, 1, 0], 'circle-opacity-transition': { duration: 150 } } });
      map.addLayer({ id: 'cur', type: 'circle', source: 'cur', paint: { 'circle-color': ['get', 'c'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, ['case', HOV, 5.5, 4.5], 8, ['case', HOV, 9, 7.5], 12, ['case', HOV, 12, 10]], 'circle-stroke-color': ['case', HOV, '#FFFFFF', ['==', ['get', 'k'], 0], '#9AA3AC', '#FFFFFF'], 'circle-stroke-width': ['case', HOV, 2.5, 1.6] } });
      OCEANS.forEach(([name, lon, lat, z0, z1]) => {
        const el = document.createElement('div'); el.className = 'olab'; el.textContent = name;
        const m = new maplibregl.Marker({ element: el }).setLngLat([lon, lat]).addTo(map);
        state.markers.push({ m, el, z0, z1 });
      });
      map.on('zoom', oceanVis);
      map.on('moveend', () => regroup());
      map.on('click', onClick);
      map.on('mousemove', onMove);
      map.getCanvas().addEventListener('mouseleave', () => setHover(null));
      state.ready = true;
      oceanVis();
      resolve(map);
    });
  });
}

function oceanVis() {
  const z = state.map.getZoom();
  state.markers.forEach(o => { if (o.z0 != null) o.el.style.display = z >= o.z0 && z <= o.z1 ? '' : 'none'; });
}

const WORLD = [[-172, -40], [186, 52]], WORLD_PAD = { top: 70, bottom: 170, left: 20, right: 20 };
// fly = true uses MapLibre's flyTo arc (zooms out a little, then in) instead of
// a straight ease, so moving between the world and a region reads as one motion.
function frame(bounds, padding, dur, fly) {
  const m = state.map;
  if (fly && dur) {
    const cam = m.cameraForBounds(bounds, { padding });
    if (cam) { m.flyTo({ ...cam, duration: dur, curve: 1.3, essential: true }); return; }
  }
  m.fitBounds(bounds, { padding, duration: dur || 0 });
}
export function worldView(dur, fly) { frame(WORLD, WORLD_PAD, dur, fly); }

export function fitRegion(reg, dur, fly) {
  const [w, s, e, n] = lonBoxLocal(reg);
  frame([[w, s], [e, n]], FIT_PAD, dur, fly);
}

// Survey dots, groups and temperature cells fade in once the camera arrives.
const DATA_OPACITY = [['temp', 'fill-opacity', .9], ['all', 'circle-opacity', .8], ['cur', 'circle-opacity', 1], ['cur', 'circle-stroke-opacity', 1], ['bbox', 'line-opacity', .55]];
export function setDataOpacity(on) {
  const t = { duration: on ? 650 : 0, delay: 0 };
  DATA_OPACITY.forEach(([layer, prop, v]) => {
    state.map.setPaintProperty(layer, `${prop}-transition`, t);
    state.map.setPaintProperty(layer, prop, on ? v : 0);
  });
}
function lonBoxLocal(r) {
  let [w, s, e, n] = r.bbox;
  if (r.lon360) { if (w > 180) w -= 360; if (e > 180) e -= 360; if (e < w) e += 360; }
  return [w, s, e, n];
}

export function setBBox(reg) {
  const [w, s, e, n] = lonBoxLocal(reg);
  state.map.getSource('bbox').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: [[w, s], [e, s], [e, n], [w, n], [w, s]] } });
}
export function clearBBox() { state.map.getSource('bbox') && state.map.getSource('bbox').setData(EMPTY); }

/* ---------- temperature layer (local Hispaniola 2005 file, else live NOAA) */
let tempTimer = null, tempToken = 0;
const monthCache = new Map();

function rectFeature(w, s, e, n, v) {
  return { type: 'Feature', properties: { c: balance(v) }, geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] } };
}

// Turns scattered satellite cells into a gapless grid that covers the box
// exactly. NOAA has no value over land or right at the coast, so empty cells
// copy the average of their filled neighbours, spreading outward until the box
// is full. The land layer sits above the temperature layer, so cells that end up
// under land are hidden. Returns rectangles [w, s, e, n, value], clipped to the box.
function fillBox(cells, d, [bw, bs, be, bn]) {
  if (!cells.length) return [];
  const [lo0, la0] = cells[0], ix = lo => Math.round((lo - lo0) / d), iy = la => Math.round((la - la0) / d);
  const i0 = Math.floor((bw - lo0) / d + .5), i1 = Math.ceil((be - lo0) / d - .5);
  const j0 = Math.floor((bs - la0) / d + .5), j1 = Math.ceil((bn - la0) / d - .5);
  const W = i1 - i0 + 1, H = j1 - j0 + 1;
  if (W < 1 || H < 1 || W * H > 90000) return cells.map(([lo, la, v]) => [lo - d / 2, la - d / 2, lo + d / 2, la + d / 2, v]);
  const g = new Array(W * H).fill(null);
  for (const [lo, la, v] of cells) { const i = ix(lo) - i0, j = iy(la) - j0; if (i >= 0 && i < W && j >= 0 && j < H) g[j * W + i] = v; }
  let left = g.reduce((n, v) => n + (v == null), 0);
  while (left && left < g.length) {
    const nxt = g.slice();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (g[j * W + i] != null) continue;
      let sum = 0, n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj; if (a < 0 || a >= W || b < 0 || b >= H) continue;
        const v = g[b * W + a]; if (v != null) { sum += v; n++; }
      }
      if (n) { nxt[j * W + i] = sum / n; left--; }
    }
    for (let k = 0; k < g.length; k++) g[k] = nxt[k];
  }
  const out = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = g[j * W + i]; if (v == null) continue;
    const cx = lo0 + (i + i0) * d, cy = la0 + (j + j0) * d;
    out.push([Math.max(cx - d / 2, bw), Math.max(cy - d / 2, bs), Math.min(cx + d / 2, be), Math.min(cy + d / 2, bn), v]);
  }
  return out;
}

function requestBoxes(reg) {
  const [w, s, e, n] = reg.bbox;
  if (!reg.lon360) return [[w, s, e, n]];
  const wN = w > 180 ? w - 360 : w, eN = e > 180 ? e - 360 : e;
  if (e <= 180) return [[w, s, e, n]];
  if (w >= 180) return [[wN, s, eN, n]];
  return [[w, s, 180, n], [-180, s, eN, n]]; // crosses the date line: two requests
}

function fetchMonthCells(reg, y, m) {
  const key = `${reg.id}|${y}|${m}`;
  if (monthCache.has(key)) return monthCache.get(key);
  const p = (async () => {
    const boxes = requestBoxes(reg);
    const out = [];
    for (const box of boxes) {
      const stride = (box[2] - box[0]) > 30 ? 10 : 5, cellDeg = stride * .05;
      const cells = await monthAnomaly(box, y, m);
      for (const [w, s, e, n, v] of fillBox(cells, cellDeg, box)) {
        const off = reg.lon360 && w < 0 ? 360 : 0;
        out.push([w + off, s, e + off, n, v]);
      }
    }
    return out;
  })();
  monthCache.set(key, p);
  p.catch(() => monthCache.delete(key));
  return p;
}

function setTempFeatures(cells) {
  const f = cells.map(([w, s, e, n, v]) => rectFeature(w, s, e, n, v));
  state.map.getSource('temp').setData({ type: 'FeatureCollection', features: f });
}

export function drawTemp() {
  const reg = state.reg, src = state.map.getSource('temp');
  if (!state.tempOn || !reg) { src.setData(EMPTY); clearTimeout(tempTimer); return; }
  const y = ymy(state.ym), m = ymm(state.ym) + 1;
  if (y === 2005 && reg.slug.startsWith('hispaniola')) {
    clearTimeout(tempTimer);
    const key = `2005-${String(m).padStart(2, '0')}`, g = state.SSTA.ssta[key];
    if (!g) { src.setData(EMPTY); return; }
    const raw = [];
    state.SSTA.lats.forEach((la, r) => state.SSTA.lons.forEach((lo, c) => { const v = g[r][c]; if (v != null) raw.push([lo, la, v]); }));
    setTempFeatures(fillBox(raw, state.SSTA.cell_deg, lonBoxLocal(reg)));
    return;
  }
  if (y < 1985 || (y === 1985 && m < 4)) { clearTimeout(tempTimer); src.setData(EMPTY); return; }
  // Live NOAA path: debounce 400ms, keep the previous cells on screen while loading,
  // prefetch the neighbouring months once the current one resolves.
  clearTimeout(tempTimer);
  const myTok = ++tempToken, myReg = reg, myY = y, myM = m;
  tempTimer = setTimeout(async () => {
    try {
      const cells = await fetchMonthCells(myReg, myY, myM);
      if (tempToken !== myTok || state.reg !== myReg) return;
      setTempFeatures(cells);
    } catch (e) {
      console.warn('NOAA monthly temperature layer failed', e);
    }
    fetchMonthCells(myReg, ymy(state.ym - 1), ymm(state.ym - 1) + 1).catch(() => {});
    fetchMonthCells(myReg, ymy(state.ym + 1), ymm(state.ym + 1) + 1).catch(() => {});
  }, 400);
}

export function setTemp(on) { state.tempOn = on; drawTemp(); }

/* ---------- survey dots (the "Show all surveys" layer) */
export function drawAll() {
  const src = state.map.getSource('all');
  if (!state.showAll || !state.reg) { src.setData(EMPTY); return; }
  const v = state.D.samples, S = state.D.sites, seen = new Set(), f = [];
  for (const i of state.by.get(state.reg.id) || []) {
    const si = v.site[i], key = si + '|' + Math.floor(v.date[i] / 100);
    if (seen.has(key)) continue; seen.add(key);
    f.push({ type: 'Feature', properties: { c: DOTC[v.cls[i]] }, geometry: { type: 'Point', coordinates: [S.lon[si], S.lat[si]] } });
  }
  src.setData({ type: 'FeatureCollection', features: f });
}
export function setAll(on) { state.showAll = on; drawAll(); }

/* ---------- grouping sites close together for the current month */
export function agg(idx) {
  const v = state.D.samples, S = state.D.sites, m = new Map();
  for (const i of idx) {
    const si = v.site[i], c = S.cg[si];
    let o = m.get(c);
    if (!o) m.set(c, o = { cg: c, lon: S.lon[si], lat: S.lat[si], sites: new Set(), ix: [] });
    o.sites.add(si); o.ix.push(i);
  }
  return [...m.values()].map(o => {
    o.cls = dominantClass(o.ix.map(i => v.cls[i])); o.sites = [...o.sites];
    return o;
  });
}

export function regroup() {
  if (!state.ready || !state.reg) return;
  state.markers.filter(o => o.cl).forEach(o => o.m.remove());
  state.markers = state.markers.filter(o => !o.cl);
  const pts = agg(monthSamples(state.ym)).map(o => ({ ...o, p: state.map.project([o.lon, o.lat]) }));
  const RAD = 30, cs = [];
  pts.sort((a, b) => b.cls - a.cls);
  for (const p of pts) {
    let hit = null;
    for (const c of cs) { if (Math.hypot(c.x - p.p.x, c.y - p.p.y) < RAD) { hit = c; break; } }
    if (hit) { hit.m.push(p); hit.x = hit.m.reduce((a, b) => a + b.p.x, 0) / hit.m.length; hit.y = hit.m.reduce((a, b) => a + b.p.y, 0) / hit.m.length; }
    else cs.push({ x: p.p.x, y: p.p.y, m: [p] });
  }
  state.groups = cs.map(c => ({
    members: c.m, sites: c.m.flatMap(o => o.sites), cls: Math.max(...c.m.map(o => o.cls)),
    // Count surveys (Sample IDs), not sites, to match the panel and the homepage.
    n: new Set(c.m.flatMap(o => o.ix.map(i => state.D.samples.sid[i]))).size,
    lon: c.m.reduce((a, o) => a + o.lon, 0) / c.m.length, lat: c.m.reduce((a, o) => a + o.lat, 0) / c.m.length,
    x: c.x, y: c.y,
  }));
  // A dot is one survey. Anything holding more than one survey is a numbered circle.
  const singles = state.groups.filter(g => g.n === 1), multi = state.groups.filter(g => g.n > 1);
  // Dot ids change when sites regroup, so drop any hover left on the old ones.
  hovered = null; state.map.removeFeatureState({ source: 'cur' });
  state.map.getSource('cur').setData({
    type: 'FeatureCollection',
    features: singles.map((g, i) => ({ type: 'Feature', id: i, properties: { c: DOTC[g.cls], k: g.cls, gi: state.groups.indexOf(g) }, geometry: { type: 'Point', coordinates: [g.lon, g.lat] } })),
  });
  multi.forEach(g => {
    const el = document.createElement('div'), s = clusterSize(g.n);
    el.className = 'cl';
    el.style.cssText = `width:${s}px;height:${s}px;background:${DOTC[g.cls]};color:${g.cls >= 2 ? '#fff' : '#0A0A0A'}`;
    el.textContent = g.n;
    el.onclick = ev => { ev.stopPropagation(); handlers.onGroupClick && handlers.onGroupClick(g); };
    const m = new maplibregl.Marker({ element: el }).setLngLat([g.lon, g.lat]).addTo(state.map);
    state.markers.push({ m, el, cl: true, z0: -1, z1: 99 });
  });
  markSelected();
}

/* ---------- ring around the dot whose details are in the panel */
const clusterSize = n => Math.min(40, 20 + n * 3);
// Outer size of a single site dot: radius stops match the 'cur' layer, plus its 1.6px stroke.
const dotSize = z => 2 * (z <= 3 ? 4.5 : z <= 8 ? 4.5 + (z - 3) * .6 : z <= 12 ? 7.5 + (z - 8) * .625 : 10) + 3.2;
let ring = null;
export function markSelected() {
  if (ring) { ring.remove(); ring = null; }
  // The panel keeps its month when the timeline moves, so only mark that month.
  if (!state.ready || state.selSite == null || state.selYM !== state.ym) return;
  const g = state.groups.find(g => g.sites.includes(state.selSite));
  if (!g) return;
  const el = document.createElement('div');
  el.className = 'selring';
  const s = (g.n > 1 ? clusterSize(g.n) : dotSize(state.map.getZoom())) + 12;
  el.style.width = el.style.height = `${s}px`;
  ring = new maplibregl.Marker({ element: el }).setLngLat([g.lon, g.lat]).addTo(state.map);
}

let hovered = null; // gi of the survey dot under the pointer
function setHover(gi) {
  if (gi === hovered) return;
  if (hovered != null) state.map.setFeatureState({ source: 'cur', id: hovered }, { hover: false });
  hovered = gi;
  if (gi != null) state.map.setFeatureState({ source: 'cur', id: gi }, { hover: true });
}
function onMove(e) {
  if (!state.ready) return;
  const f = state.map.queryRenderedFeatures(e.point, { layers: ['cur'] })[0];
  state.map.getCanvas().style.cursor = f ? 'pointer' : '';
  setHover(f ? f.properties.gi : null);
}
function onClick(e) {
  if (!state.ready || !state.reg) return;
  const f = state.map.queryRenderedFeatures(e.point, { layers: ['cur', 'all'] })[0];
  if (!f) return;
  if (f.layer.id === 'cur') { handlers.onGroupClick && handlers.onGroupClick(state.groups[f.properties.gi]); return; }
  if (f.layer.id === 'all') {
    const c = f.geometry.coordinates, v = state.D.samples, S = state.D.sites;
    let best = null, bd = 1e9;
    for (const i of state.by.get(state.reg.id)) { const si = v.site[i], d = Math.hypot(S.lon[si] - c[0], S.lat[si] - c[1]); if (d < bd) { bd = d; best = i; } }
    if (best != null) handlers.onSampleClick && handlers.onSampleClick(Math.floor(v.date[best] / 10000) * 12 + Math.floor(v.date[best] / 100) % 100 - 1);
  }
}
