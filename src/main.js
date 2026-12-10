import './styles/tokens.css';
import './styles/app.css';
import './styles/learn.css';
import './styles/guide.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import { state } from './state.js';
import { loadAll } from './data.js';
import { APP_HTML } from './template.js';
import { initMap, setMapHandlers, worldView } from './map.js';
import { drawTimeline, attachTimelineEvents } from './timeline.js';
import { selectRegion, setMonth, jump, bindRegionControls, setOnChange as setRegionOnChange } from './region.js';
import { bindGlobalControls, buildYears, renderGlobal, setOnGoGlobal, goGlobal, setYear, closeResults } from './global.js';
import { openGroup, openSiteById, closeDrawer, setOnChange as setPanelOnChange, prefetchDaily } from './panel.js';
import { initCitations } from './citations.js';
import { initLearn } from './learn.js';
import { initGuide, hideGuide } from './guide.js';
import { wave, mapSettled } from './transition.js';
import { applyModeToMap } from './mode.js';
import { initRouter, updateHash } from './router.js';

const root = document.getElementById('app-root');
root.innerHTML = APP_HTML;

const loadScreen = document.createElement('div');
loadScreen.id = 'load-screen';
loadScreen.textContent = 'Loading Coral-lytics…';
document.body.appendChild(loadScreen);

// The wordmark and the region page's World button both go home: global view,
// panel closed, page top. Handled here because a link to #/ fires no hashchange
// when already on #/.
function bindHomeLinks() {
  const goHome = e => {
    e.preventDefault();
    closeResults();
    history.replaceState(null, '', '#/');
    const onGuide = !document.getElementById('guide').hidden;
    // From a region: fly back out to the world (zoom transition).
    if (!onGuide && state.mode === 'region') {
      goGlobal();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    // From the How to read the map page: change it behind the wave.
    if (onGuide) {
      wave(() => {
        hideGuide(false);
        if (state.mode === 'region') goGlobal(0); else worldView(0);
        window.scrollTo({ top: 0, behavior: 'instant' });
        return mapSettled();
      });
      return;
    }
    // Already on the homepage: just zoom out and scroll up.
    worldView(600);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
  };
  document.querySelector('nav .logo').addEventListener('click', goHome);
  document.getElementById('zworld').addEventListener('click', goHome);
}

async function boot() {
  try {
    await loadAll(() => {});
  } catch (e) {
    console.error(e);
    loadScreen.textContent = 'Coral-lytics could not load. Check your connection and reload.';
    return;
  }

  document.getElementById('ramp').style.background = `linear-gradient(90deg,${['#181C43', '#293888', '#0C5EBE', '#3888BA', '#75AABE', '#B6C9CF', '#F1ECEB', '#DFBBB0', '#D08B73', '#BF573A', '#A52125', '#730E27', '#3C0912'].join(',')})`;

  setMapHandlers({
    onGroupClick: g => openGroup(g),
    onSampleClick: k => setMonth(k),
  });

  await initMap('map');
  applyModeToMap();
  worldView(0);
  buildYears();
  renderGlobal();

  bindGlobalControls();
  bindRegionControls();
  bindHomeLinks();
  initCitations();
  initLearn();
  initGuide();
  setOnGoGlobal(updateHash);
  setRegionOnChange(updateHash);
  setPanelOnChange(updateHash);

  attachTimelineEvents(k => setMonth(k));

  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (state.mode !== 'region' || !state.reg) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); jump(e.key === 'ArrowRight' ? 1 : -1); }
    if (e.key === 't' || e.key === 'T') document.getElementById('tTemp').click();
    if (e.key === 'Escape') closeDrawer();
  });
  addEventListener('resize', () => { if (state.map) state.map.resize(); drawTimeline(); });

  // Prefetch a site's daily NOAA trace shortly after the user hovers its dot.
  let hoverTimer = null;
  document.getElementById('map').addEventListener('mousemove', e => {
    if (!state.ready || !state.reg) return;
    const f = state.map.queryRenderedFeatures([e.offsetX, e.offsetY], { layers: ['cur'] })[0];
    clearTimeout(hoverTimer);
    if (f) hoverTimer = setTimeout(() => prefetchDaily(state.groups[f.properties.gi]), 300);
  });

  if (/glass=1/.test(location.search)) document.body.classList.add('glass');

  initRouter();
  loadScreen.classList.add('hide');

  if (import.meta.env.DEV) {
    window.APP = {
      setMonth, selectRegion, goGlobal, openSiteById, setYear,
      setTemp(on) { document.getElementById('tTemp').setAttribute('aria-checked', on); state.tempOn = on; },
      get map() { return state.map; }, get D() { return state.D; }, get groups() { return state.groups; },
      get reg() { return state.reg; }, get win() { return state.win; }, get ym() { return state.ym; },
    };
  }
}

boot();
