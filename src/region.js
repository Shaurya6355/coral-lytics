// Eco-region view: region card, temperature card, legend, status pill, zoom,
// and the month/year window used by the timeline. Ported from the mockup's
// selectRegion/setMonth/jump/peak.
import { state } from './state.js';
import { fmt, monthLabel, peak } from './data.js';
import { setMode } from './mode.js';
import { drawTemp, drawAll, regroup, setBBox, fitRegion, setDataOpacity, setTemp as mapSetTemp, setAll as mapSetAll } from './map.js';
import { drawTimeline } from './timeline.js';
import { closeDrawer } from './panel.js';
import { setActiveRegionBubble, stopPlay } from './global.js';
import { loadRegionDaily } from './noaa.js';

const $ = s => document.querySelector(s);
let onChangeCb = null;
export function setOnChange(fn) { onChangeCb = fn; }

// Zoom transition into a region. The homepage cards fade out, the map flies
// into the region, the region cards and timeline rise in, and the survey data
// fades in once the camera arrives. dur = 0 (deep links, reduced motion)
// jumps straight there.
export const FLY_MS = 1600;
const FADE_MS = 220;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let pending = null;

export function selectRegion(id, startYM, dur = 0) {
  const reg = state.regIdx[id];
  if (!reg) return;
  const animate = dur > 0 && !reducedMotion();
  const app = $('#app');
  clearTimeout(pending);
  stopPlay(); // a running play would clear the other regions' bubbles
  loadRegionDaily(reg.id); // precomputed daily temperature downloads during the flight (E1)
  const enter = () => {
    app.classList.remove('leaving');
    state.reg = reg;
    setMode('region');
    setActiveRegionBubble(reg.id);
    const q = $('#q'); if (q) q.value = '';
    closeResultsIfAny();
    closeDrawer();
    $('#rname').textContent = reg.name;
    $('#rstat').textContent = `${fmt(reg.sites)} sites, ${fmt(reg.surveys)} surveys, ${reg.first} - ${reg.last}`;
    setBBox(reg);
    state.win = reg.first >= 2000 ? [reg.first * 12, reg.last * 12 + 11] : [Math.max(reg.first, 2000) * 12, reg.last * 12 + 11];
    const ym = startYM != null ? startYM : peak(reg);
    if (animate) { app.classList.add('entering'); setDataOpacity(false); }
    else { app.classList.remove('entering'); setDataOpacity(true); }
    requestAnimationFrame(() => {
      state.map.resize();
      fitRegion(reg, animate ? FLY_MS : 0, animate);
      pending = setTimeout(() => {
        setMonth(ym);
        if (animate) requestAnimationFrame(() => { app.classList.remove('entering'); setDataOpacity(true); });
      }, (animate ? FLY_MS : 0) + 60);
    });
  };
  if (animate && state.mode === 'global') { app.classList.add('leaving'); pending = setTimeout(enter, FADE_MS); }
  else enter();
}

function closeResultsIfAny() { const r = $('#results'); if (r) { r.classList.remove('open'); $('.search').setAttribute('aria-expanded', 'false'); } }

export function setMonth(k) {
  state.ym = k;
  if (k < state.win[0] || k > state.win[1]) {
    const w = state.win[1] - state.win[0];
    state.win = [Math.max(state.reg.first * 12, k - Math.floor(w / 2)), 0];
    state.win[1] = state.win[0] + w;
  }
  $('#status').textContent = `Showing ${monthLabel(k)}`;
  drawTemp();
  drawAll();
  regroup();
  drawTimeline();
  onChangeCb && onChangeCb(state.reg, state.ym);
}

export function jump(d) {
  const reg = state.reg; if (!reg) return;
  const ks = reg.monthly.map(([y, m]) => y * 12 + m - 1).sort((a, b) => a - b);
  const i = d > 0 ? ks.findIndex(x => x > state.ym) : ks.findLastIndex(x => x < state.ym);
  if (i >= 0) setMonth(ks[i]);
}

export function setTemp(on) { $('#tTemp').setAttribute('aria-checked', on); mapSetTemp(on); }
export function setAll(on) { $('#chkAll').setAttribute('aria-checked', on); mapSetAll(on); }

export function bindRegionControls() {
  $('#tTemp').onclick = () => setTemp(!state.tempOn);
  $('#chkAll').onclick = () => setAll(!state.showAll);
  $('#zin').onclick = () => state.map.zoomIn();
  $('#zout').onclick = () => state.map.zoomOut();
  $('#zreg').onclick = () => { if (state.reg) fitRegion(state.reg, 300); };
}
