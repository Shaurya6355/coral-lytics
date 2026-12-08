// Landing (global) view: search, bubbles, play bar and year histogram.
// Ported from the mockup's initSearch/worldView/goGlobal/buildYears/setYear/
// renderGlobal/togglePlay/scrub.
import maplibregl from 'maplibre-gl';
import { state } from './state.js';
import { fmt, DOTC } from './data.js';
import { setMode } from './mode.js';
import { worldView } from './map.js';
import { closeDrawer } from './panel.js';
import { selectRegion } from './region.js';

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
  const choose = r => { closeResults(); q.blur(); selectRegion(r.id, null, 900); };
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

export function goGlobal() {
  state.reg = null; state.showAll = false;
  const chk = $('#chkAll'); if (chk) chk.setAttribute('aria-checked', false);
  ['temp', 'bbox', 'all', 'cur'].forEach(s => state.map.getSource(s).setData({ type: 'FeatureCollection', features: [] }));
  state.markers.filter(o => o.cl).forEach(o => o.m.remove());
  state.markers = state.markers.filter(o => !o.cl);
  closeDrawer();
  setMode('global');
  requestAnimationFrame(() => { state.map.resize(); worldView(600); renderGlobal(); });
  onGoGlobalCb && onGoGlobalCb();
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
export function setYear(y) {
  state.gyear = Math.max(FIRST_YEAR, Math.min(LAST_YEAR, y));
  $('#yr').textContent = state.gyear;
  const x = ((state.gyear - FIRST_YEAR) + .5) / state.GY.length * 1000, m = $('#gmk');
  if (m) { m.setAttribute('x1', x); m.setAttribute('x2', x); }
  if (state.ready) renderGlobal();
}
// Bubble diameter in px, compared against the largest count in the selected year.
// 20 px minimum, 46 px maximum; the size above the minimum grows with sqrt(count).
const bubbleSize = (n, maxN) => Math.round(20 + 26 * Math.sqrt(n / maxN));

export function renderGlobal() {
  state.gmk.forEach(m => m.remove()); state.gmk = [];
  if (!state.ready || state.reg) return;
  const y = state.gyear, rows = [];
  state.R.forEach(r => { const e = r.yearly.find(a => a[0] === y); if (e) rows.push([r, e]); });
  rows.sort((a, b) => b[1][1] - a[1][1]);
  const maxN = Math.max(...rows.map(([, e]) => e[1]));
  rows.forEach(([r, e]) => {
    const n = e[1], c = e[3], s = bubbleSize(n, maxN), el = document.createElement('div');
    el.className = 'rb';
    el.style.cssText = `width:${s}px;height:${s}px;background:${DOTC[c]};color:${c >= 2 ? '#fff' : '#0A0A0A'}`;
    el.textContent = n;
    el.title = `${r.name}: ${n} surveys in ${y}`;
    el.onclick = ev => { ev.stopPropagation(); let b = 0, k = null; r.monthly.forEach(([yy, mm, nn]) => { if (yy === y && nn > b) { b = nn; k = yy * 12 + mm - 1; } }); selectRegion(r.id, k, 900); };
    const lon = r.lon360 && r.center[0] > 180 ? r.center[0] - 360 : r.center[0];
    state.gmk.push(new maplibregl.Marker({ element: el }).setLngLat([lon, r.center[1]]).addTo(state.map));
  });
}
export function togglePlay() {
  const b = $('#play');
  if (state.gtimer) { clearInterval(state.gtimer); state.gtimer = null; b.innerHTML = '<svg viewBox="0 0 20 20"><path d="M4 2l14 8-14 8z"/></svg>'; return; }
  b.innerHTML = '<svg viewBox="0 0 20 20"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>';
  state.gtimer = setInterval(() => setYear(state.gyear >= LAST_YEAR ? FIRST_YEAR : state.gyear + 1), 900);
}
export function scrub() {
  const s = $('#gsv');
  const pick = e => { const r = s.getBoundingClientRect(); setYear(FIRST_YEAR + Math.floor((e.clientX - r.left) / r.width * state.GY.length)); };
  s.addEventListener('pointerdown', e => { pick(e); s.setPointerCapture(e.pointerId); s.onpointermove = pick; s.onpointerup = () => { s.onpointermove = null; }; });
  s.addEventListener('keydown', e => { if (e.key === 'ArrowRight') setYear(state.gyear + 1); if (e.key === 'ArrowLeft') setYear(state.gyear - 1); });
}

export function bindGlobalControls() {
  $('#back').onclick = goGlobal;
  $('#play').onclick = togglePlay;
  scrub();
  initSearch();
  $('#lm').addEventListener('click', e => { e.preventDefault(); $('#learn').scrollIntoView({ behavior: 'smooth' }); });
}
