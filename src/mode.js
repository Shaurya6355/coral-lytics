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

// Land colours. The homepage map is neutral grey so it matches the black and
// white Learn More section below it. The region page keeps its warm land, which
// sits better under the red and blue temperature layer. MapLibre fades between them.
const LAND = {
  global: { land: '#ECECEC', coast: '#D0D0D0' },
  region: { land: '#E9E2CF', coast: '#C9BFA6' },
};

// Map settings that depend on the mode. Also called once the map first exists.
// On the homepage a plain scroll moves the page (cooperative gestures).
export function applyModeToMap() {
  $('#map').setAttribute('aria-label', MAP_LABEL[state.mode]);
  if (!state.map) return;
  state.map.cooperativeGestures[state.mode === 'global' ? 'enable' : 'disable']();
  const c = LAND[state.mode];
  if (state.map.getLayer('land')) {
    state.map.setPaintProperty('land', 'fill-color', c.land);
    state.map.setPaintProperty('coast', 'line-color', c.coast);
  }
}

export function setMode(m) {
  const a = $('#app');
  const back = m === 'global' && state.mode === 'region';
  a.classList.toggle('global', m === 'global');
  a.classList.toggle('region', m === 'region');
  state.mode = m;
  applyModeToMap();
  const learn = $('#learn');
  if (learn) learn.style.display = m === 'global' ? '' : 'none';
  // Tell the homepage it is being shown again, so Learn More replays its animations.
  if (back) dispatchEvent(new Event('coral:home'));
  if (state.ready) requestAnimationFrame(() => {
    state.map.resize();
    if (m === 'region') drawTimeline();
  });
}
