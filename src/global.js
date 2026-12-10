// Landing (global) view: search, bubbles, play bar and year histogram.
// Ported from the mockup's initSearch/worldView/goGlobal/buildYears/setYear/
// renderGlobal/togglePlay/scrub.
import maplibregl from 'maplibre-gl';
import { state } from './state.js';
import { fmt, DOTC } from './data.js';
import { setMode } from './mode.js';
import { worldView } from './map.js';
import { closeDrawer } from './panel.js';
import { selectRegion, FLY_MS } from './region.js';

const $ = s => document.querySelector(s);
let onGoGlobalCb = null;
// Year bar range. FIRST_YEAR is the earliest year in the data (set by buildYears).
export let FIRST_YEAR = null;
export const LAST_YEAR = 2019;
export function setOnGoGlobal(fn) { onGoGlobalCb = fn; }

/* ---------- search */
export function closeResults() { $('#results').classList.remove('open'); $('.search').setAttribute('aria-expanded', 'false'); $('#q').classList.remove('focus'); }
export function initSearch() {
  const q = $('#q'), box = $('#results');
  let sel = 0, items = [];
  const isOpen = () => box.classList.contains('open');
  const row = (r, i, nm) => `<div class="opt" role="option" data-i="${i}" aria-selected="${i === sel}"><span>${nm}</span><small>${fmt(r.surveys)} surveys</small></div>`;
  const render = () => {
    const t = q.value.trim().toLowerCase();
    let h = '';
    if (!t) {
      // Empty box: every eco-region, A to Z, with no realm headers.
      items = [...state.R].sort((a, b) => a.name.localeCompare(b.name));
      h = items.map((r, i) => row(r, i, r.name)).join('');
    } else {
      items = state.R.filter(r => r.name.toLowerCase().includes(t) || r.countries.some(c => c.toLowerCase().includes(t))).sort((a, b) => a.realm.localeCompare(b.realm) || b.surveys - a.surveys);
      let last = '';
      items.forEach((r, i) => {
        if (r.realm !== last) { h += `<div class="grp">${r.realm}</div>`; last = r.realm; }
        h += row(r, i, r.name.replace(new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>'));
      });
    }
    box.innerHTML = h || '<div class="grp">No eco-region matches</div>';
    box.classList.add('open'); $('.search').setAttribute('aria-expanded', 'true');
    box.scrollTop = 0;
  };
  const open = () => { if (!isOpen()) { sel = 0; render(); } };
  // Move the highlight without rebuilding the list, so the scroll position holds.
  const move = to => {
    const rows = box.querySelectorAll('.opt');
    if (!rows.length) return;
    rows[sel]?.setAttribute('aria-selected', 'false');
    sel = Math.max(0, Math.min(rows.length - 1, to));
    rows[sel].setAttribute('aria-selected', 'true');
    rows[sel].scrollIntoView({ block: 'nearest' });
  };
  const choose = r => { closeResults(); q.blur(); selectRegion(r.id, null, FLY_MS); };
  q.addEventListener('focus', open);
  q.addEventListener('click', open);
  q.addEventListener('blur', closeResults);
  q.addEventListener('input', () => { sel = 0; render(); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen()) open(); else move(sel + (e.key === 'ArrowDown' ? 1 : -1));
    }
    if (e.key === 'Enter' && isOpen() && items[sel]) choose(items[sel]);
    if (e.key === 'Escape') closeResults();
  });
  // preventDefault keeps focus in the box, so dragging the list's scrollbar does not close it.
  box.addEventListener('mousedown', e => { e.preventDefault(); const o = e.target.closest('.opt'); if (o) choose(items[+o.dataset.i]); });
  // The map can swallow the focus change, so close on any press outside the box too.
  addEventListener('pointerdown', e => { if (!e.target.closest('.search')) closeResults(); }, true);
  addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== q && state.mode === 'global') { e.preventDefault(); q.focus(); }
  });
}

// Zoom transition back out: the region view fades, the map flies out to the
// world and the bubbles grow back in. dur = 0 jumps (deep links, or when a
// page transition hides the move).
let goTimer = null;
export function goGlobal(dur = FLY_MS) {
  const app = $('#app');
  const animate = dur > 0 && state.mode === 'region' && !reducedMotion();
  clearTimeout(goTimer);
  const leave = () => {
    app.classList.remove('leaving', 'entering');
    state.reg = null; state.showAll = false;
    const chk = $('#chkAll'); if (chk) chk.setAttribute('aria-checked', false);
    ['temp', 'bbox', 'all', 'cur'].forEach(s => state.map.getSource(s).setData({ type: 'FeatureCollection', features: [] }));
    state.markers.filter(o => o.cl).forEach(o => o.m.remove());
    state.markers = state.markers.filter(o => !o.cl);
    closeDrawer();
    setActiveRegionBubble(null);
    setMode('global');
    requestAnimationFrame(() => { state.map.resize(); worldView(animate ? dur : 0, animate); renderGlobal(); });
    onGoGlobalCb && onGoGlobalCb();
  };
  if (animate) { app.classList.add('leaving'); goTimer = setTimeout(leave, 220); }
  else leave();
}

/* ---------- year play bar */
export function buildYears() {
  state.R.forEach(r => r.yearly.forEach(([y, n, sv]) => { const o = state.TOT[y] || (state.TOT[y] = { n: 0, sv: 0 }); o.n += n; o.sv += sv; }));
  FIRST_YEAR = Math.min(...state.R.flatMap(r => r.yearly.map(a => a[0])));
  state.GY = []; for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) state.GY.push(y);
  const mx = Math.max(...state.GY.map(y => (state.TOT[y] || { n: 0 }).n)), W = 1000 / state.GY.length;
  let s = '';
  state.GY.forEach((y, i) => {
    const o = state.TOT[y] || { n: 0, sv: 0 }, h = o.n / mx * 56, hs = o.sv / mx * 56, x = i * W + 1.5;
    s += `<rect x="${x.toFixed(1)}" y="${(62 - h).toFixed(1)}" width="${(W - 3).toFixed(1)}" height="${h.toFixed(1)}" fill="#C4CBD2"/><rect x="${x.toFixed(1)}" y="${(62 - hs).toFixed(1)}" width="${(W - 3).toFixed(1)}" height="${hs.toFixed(1)}" fill="#0A0A0A"/>`;
  });
  s += '<line id="gmk" x1="0" x2="0" y1="0" y2="64" stroke="#0A0A0A" stroke-width="3"/><line x1="0" x2="1000" y1="63" y2="63" stroke="#9AA3AC"/>';
  $('#gsv').innerHTML = s;
  $('#pax').innerHTML = state.GY.filter(y => y % 5 === 0).map(y => `<span style="left:${((y - FIRST_YEAR) + .5) / state.GY.length * 100}%">${y}</span>`).join('');
  setYear(state.gyear);
}
const YEAR_MS = 900; // time per year during play
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let markerT = 0, glideId = null;

// The year marker's position is separate from the selected year, so it can glide.
// t is a fractional year index: 0 is the centre of FIRST_YEAR.
export function setMarkerPos(t) {
  markerT = t;
  const x = (t + 0.5) / state.GY.length * 1000, m = $('#gmk');
  if (m) { m.setAttribute('x1', x); m.setAttribute('x2', x); }
}
function stopGlide() { cancelAnimationFrame(glideId); glideId = null; }
function glideTo(t, ms) {
  stopGlide();
  if (reducedMotion()) { setMarkerPos(t); return; }
  const from = markerT, t0 = performance.now();
  const step = now => {
    const p = Math.max(0, Math.min(1, (now - t0) / ms));
    setMarkerPos(from + (t - from) * (1 - (1 - p) ** 3));
    glideId = p < 1 ? requestAnimationFrame(step) : null;
  };
  glideId = requestAnimationFrame(step);
}

// Selects a year. Pass marker=false when the caller is moving the marker itself.
export function setYear(y, marker = true) {
  state.gyear = Math.max(FIRST_YEAR, Math.min(LAST_YEAR, y));
  $('#yr').textContent = state.gyear;
  if (marker) { stopGlide(); setMarkerPos(state.gyear - FIRST_YEAR); }
  if (state.ready) renderGlobal();
}

// Bubble diameter in px, compared against the largest count in the selected year.
// 20 px minimum, 46 px maximum; the size above the minimum grows with sqrt(count).
const bubbleSize = (n, maxN) => Math.round(20 + 26 * Math.sqrt(n / maxN));

const BUBBLE_MS = 400; // matches the .rb transition in app.css

// One marker per region, reused across years. MapLibre writes `transform` on the
// root to position it, so only the inner .rb element is ever animated.
function createBubble(r) {
  const root = document.createElement('div'), inner = document.createElement('div');
  root.className = 'rbw';
  inner.className = 'rb';
  root.appendChild(inner);
  inner.onclick = ev => {
    ev.stopPropagation();
    const y = state.gyear;
    let b = 0, k = null;
    r.monthly.forEach(([yy, mm, nn]) => { if (yy === y && nn > b) { b = nn; k = yy * 12 + mm - 1; } });
    selectRegion(r.id, k, FLY_MS);
  };
  const lon = r.lon360 && r.center[0] > 180 ? r.center[0] - 360 : r.center[0];
  const marker = new maplibregl.Marker({ element: root }).setLngLat([lon, r.center[1]]).addTo(state.map);
  return { marker, root, inner, removeTimer: null, textTimer: null, leaving: false };
}

function showBubble(inner) { inner.style.opacity = '1'; inner.style.transform = 'scale(1)'; }
function hideBubble(inner) { inner.style.opacity = '0'; inner.style.transform = 'scale(0)'; }

function removeBubble(id) {
  const o = state.gmk.get(id);
  if (!o) return;
  clearTimeout(o.removeTimer); clearTimeout(o.textTimer);
  o.marker.remove();
  state.gmk.delete(id);
}

// The region being viewed has no bubble of its own. null shows every bubble.
let activeRegionId = null;
export function setActiveRegionBubble(id) {
  activeRegionId = id;
  for (const [rid, o] of state.gmk) o.root.style.display = rid === id ? 'none' : '';
}

export function renderGlobal() {
  if (!state.ready || state.reg) { [...state.gmk.keys()].forEach(removeBubble); return; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const y = state.gyear, rows = [];
  state.R.forEach(r => { const e = r.yearly.find(a => a[0] === y); if (e) rows.push([r, e]); });
  rows.sort((a, b) => b[1][1] - a[1][1]);
  const maxN = Math.max(...rows.map(([, e]) => e[1]));

  const present = new Set(rows.map(([r]) => r.id));
  for (const [id, o] of state.gmk) {
    if (present.has(id)) continue;
    if (still) { removeBubble(id); continue; }
    if (o.leaving) continue;
    o.leaving = true;
    clearTimeout(o.textTimer);
    o.inner.style.transition = '';
    o.inner.style.pointerEvents = 'none';
    hideBubble(o.inner);
    o.removeTimer = setTimeout(() => removeBubble(id), BUBBLE_MS);
  }

  rows.forEach(([r, e], rank) => {
    const n = e[1], c = e[3], s = bubbleSize(n, maxN);
    const isNew = !state.gmk.has(r.id);
    const o = isNew ? createBubble(r) : state.gmk.get(r.id);
    if (isNew) state.gmk.set(r.id, o);
    clearTimeout(o.removeTimer); clearTimeout(o.textTimer);
    o.leaving = false;
    o.root.style.zIndex = rank + 1; // largest at the back, smallest on top
    o.root.style.display = r.id === activeRegionId ? 'none' : '';
    const el = o.inner;
    el.style.transition = still ? 'none' : '';
    el.style.pointerEvents = '';
    el.style.width = el.style.height = `${s}px`;
    el.style.backgroundColor = DOTC[c];
    const label = () => {
      el.textContent = n;
      el.style.color = c >= 2 ? '#fff' : '#0A0A0A';
      el.title = `${r.name}: ${n} surveys in ${y}`;
    };
    if (isNew || still) label();
    else o.textTimer = setTimeout(label, BUBBLE_MS);
    if (isNew && !still) {
      hideBubble(el);
      requestAnimationFrame(() => { if (o.leaving) return; void el.offsetWidth; showBubble(el); });
    } else showBubble(el);
  });
}
const PLAY_ICON = '<svg viewBox="0 0 20 20"><path d="M4 2l14 8-14 8z"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 20 20"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>';

// Stops play and leaves the marker on the current year's centre.
export function stopPlay() {
  if (!state.gtimer) return;
  cancelAnimationFrame(state.gtimer); state.gtimer = null;
  $('#play').innerHTML = PLAY_ICON;
  setMarkerPos(state.gyear - FIRST_YEAR);
}
export function togglePlay() {
  if (state.gtimer) { stopPlay(); return; }
  $('#play').innerHTML = PAUSE_ICON;
  stopGlide();
  setMarkerPos(state.gyear - FIRST_YEAR);
  let t0 = performance.now();
  const frame = now => {
    if (now - t0 >= YEAR_MS) {
      // Advance one year. If frames were paused, restart the clock instead of racing.
      t0 = now - t0 >= 2 * YEAR_MS ? now : t0 + YEAR_MS;
      setYear(state.gyear >= LAST_YEAR ? FIRST_YEAR : state.gyear + 1, false);
    }
    // Glide towards the next year's centre. The last year holds, then jumps back.
    const frac = reducedMotion() || state.gyear >= LAST_YEAR ? 0 : Math.max(0, Math.min(1, (now - t0) / YEAR_MS));
    setMarkerPos(state.gyear - FIRST_YEAR + frac);
    state.gtimer = requestAnimationFrame(frame);
  };
  state.gtimer = requestAnimationFrame(frame);
}
export function scrub() {
  const s = $('#gsv');
  const pick = e => {
    const r = s.getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = FIRST_YEAR + Math.min(state.GY.length - 1, Math.floor(f * state.GY.length));
    if (y !== state.gyear) setYear(y, false);
    // The marker follows the pointer exactly (with reduced motion it jumps by year).
    setMarkerPos(reducedMotion() ? y - FIRST_YEAR : f * state.GY.length - 0.5);
  };
  const release = () => { s.onpointermove = null; glideTo(state.gyear - FIRST_YEAR, 150); };
  s.addEventListener('pointerdown', e => {
    stopPlay(); stopGlide();
    pick(e);
    s.setPointerCapture(e.pointerId);
    s.onpointermove = pick;
  });
  s.addEventListener('lostpointercapture', release);
  s.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    stopPlay();
    setYear(state.gyear + d, false);
    glideTo(state.gyear - FIRST_YEAR, 300);
  });
}

export function bindGlobalControls() {
  $('#back').onclick = () => goGlobal();
  $('#play').onclick = togglePlay;
  scrub();
  initSearch();
  $('#lm').addEventListener('click', e => { e.preventDefault(); $('#learn').scrollIntoView({ behavior: 'smooth' }); });
}
