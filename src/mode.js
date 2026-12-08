// The single mode switch shared by the landing (global) and eco-region
// (region) views. SPEC.md section 3: "Single page with a mode class on .app:
// global or region."
import { state } from './state.js';
import { drawTimeline } from './timeline.js';

const $ = s => document.querySelector(s);

const MAP_LABEL = {
  global: 'Map. Use Ctrl or Command and scroll to zoom, or the zoom buttons. Drag to pan.',
  region: 'Map. Scroll or pinch to zoom, drag to pan.',
};

// Map settings that depend on the mode. Also called once the map first exists.
// On the homepage a plain scroll moves the page (cooperative gestures).
export function applyModeToMap() {
  $('#map').setAttribute('aria-label', MAP_LABEL[state.mode]);
  if (!state.map) return;
  state.map.cooperativeGestures[state.mode === 'global' ? 'enable' : 'disable']();
  // Pale blue sea on the homepage. White on the region page, where blue means cooler water.
  const ocean = getComputedStyle(document.documentElement).getPropertyValue('--ocean').trim();
  if (state.ready) state.map.setPaintProperty('bg', 'background-color', state.mode === 'global' ? ocean : '#FFFFFF');
}

export function setMode(m) {
  const a = $('#app');
  a.classList.toggle('global', m === 'global');
  a.classList.toggle('region', m === 'region');
  state.mode = m;
  applyModeToMap();
  const learn = $('#learn');
  if (learn) learn.style.display = m === 'global' ? '' : 'none';
  if (state.ready) requestAnimationFrame(() => {
    state.map.resize();
    if (m === 'region') drawTimeline();
  });
}
