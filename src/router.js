// Hash routing. SPEC.md section 3: "#/" landing, "#/region/<slug>/<YYYY-MM>"
// eco-region, "#/region/<slug>/<YYYY-MM>/site/<siteId>" with a site open.
// Updates with history.replaceState so sharing the current URL reproduces
// the view, without building up a back/forward stack for every interaction.
import { state } from './state.js';
import { selectRegion } from './region.js';
import { openSiteById } from './panel.js';
import { goGlobal } from './global.js';
import { showGuide, hideGuide, isGuideHash } from './guide.js';
import { wave, mapSettled } from './transition.js';

const ymToStr = k => { const y = Math.floor(k / 12), m = (k % 12) + 1; return `${y}-${String(m).padStart(2, '0')}`; };
const strToYm = s => { const [y, m] = s.split('-').map(Number); return y * 12 + (m - 1); };

// The guide (#/guide) sits on top of whatever view was open. Leaving it goes
// back to that view without reloading it.
function currentHash() {
  if (!state.reg) return '#/';
  let h = `#/region/${state.reg.slug}/${ymToStr(state.ym)}`;
  if (state.selSite != null) h += `/site/${state.D.sites.id[state.selSite]}`;
  return h;
}

export function updateHash() {
  const h = currentHash();
  if (location.hash !== h) history.replaceState(null, '', h);
}

// Which page a hash shows: the guide, a region, or the homepage.
const pageOf = h => (isGuideHash(h) ? 'guide' : /^#\/region\//.test(h) ? 'region' : 'home');

// On a hash change that switches page (for example opening the guide, or
// Back from it), the change runs behind the wave. The first load does not animate.
function onHashChange(e) {
  const from = pageOf(new URL(e.oldURL).hash), to = pageOf(location.hash);
  // Only the How to read the map page uses the wave. Region changes fly the map.
  if (from === to || (from !== 'guide' && to !== 'guide')) { applyHash(e); return; }
  wave(() => { applyHash(e); return to === 'guide' ? null : mapSettled(400); });
}

function applyHash(e) {
  if (isGuideHash()) { showGuide(e && e.oldURL ? new URL(e.oldURL).hash || '#/' : null); return; }
  const wasGuide = hideGuide();
  if (wasGuide && location.hash === currentHash()) return; // same view as before: nothing to redo
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'region' && parts[1]) {
    const target = state.R.find(r => r.slug === parts[1]);
    if (!target) { goGlobal(0); return; }
    const ym = parts[2] ? strToYm(parts[2]) : null;
    selectRegion(target.id, ym, 0);
    if (parts[3] === 'site' && parts[4]) {
      const siteId = +parts[4];
      // wait for selectRegion's fitBounds + setMonth (see region.js) to settle
      // and populate state.groups before trying to find the site in a group.
      setTimeout(() => openSiteById(siteId), 700);
    }
    return;
  }
  if (state.mode !== 'global') goGlobal(0);
}

export function initRouter() {
  applyHash();
  addEventListener('hashchange', onHashChange);
}
