// The single mode switch shared by the landing (global) and eco-region
// (region) views. SPEC.md section 3: "Single page with a mode class on .app:
// global or region."
import { state } from './state.js';
import { drawTimeline } from './timeline.js';

const $ = s => document.querySelector(s);

export function setMode(m) {
  const a = $('#app');
  a.classList.toggle('global', m === 'global');
  a.classList.toggle('region', m === 'region');
  state.mode = m;
  const learn = $('#learn');
  if (learn) learn.style.display = m === 'global' ? '' : 'none';
  if (state.ready) requestAnimationFrame(() => {
    state.map.resize();
    if (m === 'region') drawTimeline();
  });
}
