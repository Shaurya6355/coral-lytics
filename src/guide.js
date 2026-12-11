// "How to read the map": its own page at #/guide, opened from the nav tab,
// the homepage legend and the end of Learn More. "Back to map" returns to the
// exact view the visitor came from (homepage or a region), and so does the
// browser's Back button. The map stays alive underneath, just hidden.
import { state } from './state.js';
import { DOTC } from './data.js';
import { gsap } from 'gsap';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const BACK_ICON = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8.2"/><path d="M11.5 6.5L8 10l3.5 3.5"/></svg>';

export const GUIDE_HTML = `
<main class="guide" id="guide" hidden aria-labelledby="guide-h">
 <div class="gd-top"><a class="gd-back" href="#/" data-back>${BACK_ICON}Back to map</a></div>

 <section class="gd-sec gd-world" aria-labelledby="guide-h">
  <div class="gd-text">
   <h1 class="gd-h" id="guide-h" tabindex="-1">How to read the map</h1>
   <p class="gd-eg">A real example: South Ryukyu Islands, Japan, in 2016.</p>
   <p class="gd-hint">Use Previous and Next, or click a step, to go through them.</p>
   <ol class="gd-steps" data-for="world">
    <li data-k="1"><b>The bubble.</b> Each bubble is one eco-region: a stretch of ocean with similar reefs.</li>
    <li data-k="2"><b>The number.</b> How many bleaching surveys were done there in the chosen year. Here, 70.</li>
    <li data-k="3"><b>The colour.</b> The most common bleaching level in those surveys: None, Mild, Moderate or Severe. Here, Severe. If two levels tie, the map shows the worse one.</li>
    <li data-k="4"><b>The size.</b> Bigger bubbles mean more surveys. Sizes only compare regions within the same year.</li>
    <li data-k="5"><b>The year bar.</b> The bar at the bottom moves through the years. Each bar’s height is the number of surveys that year. The dark part is the surveys that found severe bleaching.</li>
   </ol>
   <div class="gd-nav"><button type="button" class="gd-prev">Previous</button><span class="gd-count" aria-live="polite"></span><button type="button" class="gd-next">Next</button></div>
  </div>
  <div class="gd-fig"><svg class="gd-svg gd-world-svg" viewBox="0 0 640 660" aria-hidden="true"></svg><p class="gd-say" aria-hidden="true"></p></div>
 </section>

 <section class="gd-sec gd-region" aria-labelledby="guide-h2">
  <div class="gd-text">
   <h2 class="gd-h2" id="guide-h2">Inside an <span class="nw">eco-region</span></h2>
   <p class="gd-eg">Click a bubble, or search for a place, to open its eco-region.</p>
   <p class="gd-hint">Use Previous and Next, or click a step, to go through them.</p>
   <ol class="gd-steps" data-for="region">
    <li data-k="1"><b>The dots.</b> Each dot is a survey site. Its colour is the bleaching level found there: None, Mild, Moderate or Severe. Click a dot to see its details.</li>
    <li data-k="2"><b>Grouped sites.</b> Nearby sites are grouped into one circle with a number. The colour shows the worst.</li>
    <li data-k="3"><b>Temperature vs normal.</b> How much warmer or cooler the sea surface is than normal for the time of year, as a monthly average from NOAA Coral Reef Watch. White is normal. Blue is cooler. Brown-red is warmer.</li>
    <li data-k="4"><b>The timeline.</b> It shows surveys per month. Drag the frame to choose the years. Click a month to see its surveys.</li>
   </ol>
   <div class="gd-nav"><button type="button" class="gd-prev">Previous</button><span class="gd-count" aria-live="polite"></span><button type="button" class="gd-next">Next</button></div>
  </div>
  <div class="gd-fig"><svg class="gd-svg gd-region-svg" viewBox="0 0 640 520" aria-hidden="true"></svg><p class="gd-say" aria-hidden="true"></p></div>
 </section>

 <div class="gd-end"><a class="gd-go" href="#/" data-back>Back to map</a></div>
</main>`;

// A numbered marker on a diagram, matching the list.
const badge = (k, x, y) => `<g class="bd" data-k="${k}"><circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${k}</text></g>`;

// Year totals as drawn by the map's year bar.
const years = () => {
  const out = [];
  for (let y = 1998; y <= 2019; y++) out.push([y, (state.TOT[y] || { n: 0 }).n, (state.TOT[y] || { sv: 0 }).sv]);
  return out;
};

// World map diagram. Sizes follow the map's own rule, 20 + 26 * sqrt(n / max),
// scaled up five times. 2016: this region 70 surveys, the busiest region 199.
function drawWorld() {
  const S = 5, size = n => (20 + 26 * Math.sqrt(n / 199)) * S / 2;
  const base = 360, r = size(70), rs = size(5), rb = size(199);
  const cs = 20 + rs, cx = cs + rs + 30 + r, cb = cx + r + 30 + rb, cy = base - r;
  const ys = years(), mx = Math.max(...ys.map(a => a[1])), bw = 560 / ys.length;
  const bars = ys.map(([, n, sv], i) => {
    const h = n / mx * 80, hs = sv / mx * 80, x = 40 + i * bw;
    return `<g class="yb"><rect x="${(x + 1).toFixed(1)}" y="${(600 - h).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${h.toFixed(1)}" fill="#C4CBD2"/>` +
      `<rect x="${(x + 1).toFixed(1)}" y="${(600 - hs).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${hs.toFixed(1)}" fill="#0A0A0A"/></g>`;
  }).join('');
  const mk = 40 + (2016 - 1998 + .5) * bw;
  const sw = ['None', 'Mild', 'Moderate', 'Severe'];
  $('.gd-world-svg').innerHTML = `
   <g class="p" data-k="5">
    ${bars}
    <line class="ymk" x1="${mk}" x2="${mk}" y1="508" y2="604" stroke="#0A0A0A" stroke-width="3" data-x="${mk}"/>
    <text class="ymkl d-t b" x="${mk}" y="628" text-anchor="middle" data-x="${mk}">2016</text>
    <line x1="40" x2="600" y1="600" y2="600" stroke="#9AA3AC"/>
   </g>
   <g class="p" data-k="4">
    <circle class="cmpc" cx="${cs}" cy="${base - rs}" r="${rs}" fill="none" stroke="#0A0A0A" stroke-width="2" stroke-dasharray="5 6"/>
    <circle class="cmpc" cx="${cb}" cy="${base - rb}" r="${rb}" fill="none" stroke="#0A0A0A" stroke-width="2" stroke-dasharray="5 6"/>
    <text x="${cs}" y="${base + 30}" text-anchor="middle" class="d-t">5 surveys</text>
    <text x="${cb}" y="${base + 30}" text-anchor="middle" class="d-t">199 surveys</text>
   </g>
   <g class="p" data-k="1">
    <circle class="bub" cx="${cx}" cy="${cy}" r="${r}" fill="#0A0A0A" stroke="#fff" stroke-width="${2 * S}"/>
    <circle class="bubr" cx="${cx}" cy="${cy}" r="${r + S}" fill="none" stroke="rgba(10,10,10,.35)" stroke-width="${S * .8}"/>
    <circle class="pulse" cx="${cx}" cy="${cy}" r="${r + S}" fill="none" stroke="#0A0A0A" stroke-width="3" opacity="0"/>
   </g>
   <text class="p num" data-k="2" x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central">70</text>
   <g class="p" data-k="3" transform="translate(${cx - 214},${base + 76})">
    ${sw.map((s, i) => `<g class="sw" transform="translate(${i * 116},0)"><circle cx="9" cy="0" r="9" fill="${DOTC[i]}" stroke="#fff" stroke-width="1.5"/><circle class="swr" cx="9" cy="0" r="10" fill="none" stroke="${i === 3 ? '#0A0A0A' : '#9AA3AC'}" stroke-width="${i === 3 ? 2.5 : 1}"/><text x="26" y="5" class="d-t${i === 3 ? ' b' : ''}">${s}</text></g>`).join('')}
   </g>
   ${badge(1, cx - r * .78, cy - r * .78)}
   ${badge(2, cx + 58, cy - 34)}
   ${badge(3, cx - 240, base + 76)}
   ${badge(4, cb + rb * .72, base - rb - rb * .72)}
   ${badge(5, 22, 560)}`;
}

// Region page diagram: a patch of sea coloured by temperature vs normal, survey
// dots, one grouped circle and a sketch of the timeline. Map colours throughout.
function drawRegion() {
  const dots = [[150, 170, 0], [200, 120, 1], [250, 205, 2], [310, 150, 3], [118, 250, 1], [372, 232, 0], [420, 160, 2], [190, 285, 3]];
  const months = Array.from({ length: 48 }, (_, i) => Math.max(0, Math.round(10 * Math.sin(i / 3.1) ** 2 + (i % 7 === 3 ? 8 : 0))));
  const tl = months.map((n, i) => `<rect x="${(60 + i * 11).toFixed(1)}" y="${470 - n * 3}" width="8" height="${n * 3}" fill="#9AA3AC"/>`).join('');
  $('.gd-region-svg').innerHTML = `
   <defs>
    <linearGradient id="gd-sea" x1="0" y1="0" x2="1" y2="0">
     <stop offset="0" stop-color="#75AABE"/><stop offset=".28" stop-color="#F1ECEB"/><stop offset=".62" stop-color="#DFBBB0"/><stop offset="1" stop-color="#BF573A"/>
    </linearGradient>
   </defs>
   <g class="p" data-k="3">
    <rect class="sea" x="40" y="40" width="560" height="320" fill="url(#gd-sea)"/>
    <text x="52" y="384" class="d-t">cooler</text><text x="200" y="384" class="d-t">normal</text><text x="588" y="384" text-anchor="end" class="d-t">warmer</text>
   </g>
   <g class="p" data-k="1">
    ${dots.map(([x, y, c]) => `<circle class="rd" cx="${x}" cy="${y}" r="11" fill="${DOTC[c]}" stroke="${c === 0 ? '#9AA3AC' : '#fff'}" stroke-width="2.5"/>`).join('')}
   </g>
   <g class="p" data-k="2">
    <g class="gm">${[[462, 206, 3], [546, 222, 2], [512, 296, 1]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="10" fill="${DOTC[c]}" stroke="#fff" stroke-width="2.5" opacity="0"/>`).join('')}</g>
    <g class="grp"><circle cx="500" cy="250" r="22" fill="#0A0A0A" stroke="#fff" stroke-width="3"/>
    <text x="500" y="251" text-anchor="middle" dominant-baseline="central" class="grp-n">3</text></g>
   </g>
   <g class="p" data-k="4">
    <rect x="60" y="420" width="528" height="54" fill="none" stroke="#D9DEE3"/>
    ${tl}
    <rect class="frm" x="236" y="420" width="176" height="54" fill="rgba(10,10,10,.05)" stroke="#0A0A0A" stroke-width="2"/>
   </g>
   ${badge(1, 310, 112)}
   ${badge(2, 534, 222)}
   ${badge(3, 586, 70)}
   ${badge(4, 40, 446)}`;
}

/* ---------- open / close */

let from = '#/';          // the view the guide was opened from
let fromScroll = 0;       // page scroll at that moment
let cameFromApp = false;  // true if Back can simply step back in history
let clickScroll = null;   // scroll position at the moment a guide link was pressed

export function isGuideHash(h = location.hash) { return /^#\/guide\/?$/.test(h); }

export function showGuide(prevHash) {
  const g = $('#guide');
  if (!g.hidden) return;
  if (prevHash && !isGuideHash(prevHash)) { from = prevHash; cameFromApp = true; fromScroll = clickScroll ?? scrollY; }
  clickScroll = null;
  $$('[data-back]', g).forEach(a => a.setAttribute('href', from));
  document.body.classList.add('guide-on');
  g.hidden = false;
  const link = $('#guide-link');
  link.classList.add('on'); link.setAttribute('aria-current', 'page');
  document.title = 'How to read the map · Coral-lytics';
  scrollTo({ top: 0, behavior: 'instant' });
  $('#guide-h').focus({ preventScroll: true });
}

// Returns true if the guide was open. restore=false leaves the page at the top.
export function hideGuide(restore = true) {
  const g = $('#guide');
  if (g.hidden) return false;
  g.hidden = true;
  document.body.classList.remove('guide-on');
  const link = $('#guide-link');
  link.classList.remove('on'); link.removeAttribute('aria-current');
  document.title = 'Coral-lytics: coral bleaching by eco-region';
  // Back on the homepage (unless the guide was opened over a region).
  if (state.mode === 'global') dispatchEvent(new Event('coral:home'));
  // Put the page back where it was. Again after Learn More re-measures its
  // scroll effects (about 120 ms), since that can shift the layout.
  const y = restore ? fromScroll : 0, put = () => scrollTo({ top: y, behavior: 'instant' });
  requestAnimationFrame(() => { if (state.map) state.map.resize(); put(); });
  setTimeout(put, 200);
  return true;
}

export function initGuide() {
  // The guide restores the page position itself (see hideGuide).
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  // Record the position before navigation starts, in case anything moves the page.
  document.addEventListener('pointerdown', e => { if (e.target.closest('a[href="#/guide"]')) clickScroll = scrollY; }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest?.('a[href="#/guide"]')) clickScroll = scrollY; }, true);
  drawWorld();
  drawRegion();
  // Back to map: step back in history when we came from the app, so Back and
  // forward stay in step. A direct visit to #/guide follows the link to #/.
  $$('[data-back]').forEach(a => a.addEventListener('click', e => {
    if (cameFromApp) { e.preventDefault(); history.back(); }
  }));
  $$('.gd-sec').forEach(bindSteps);
}

// A short plain-language line for each step, shown under the diagram.
const SAY = {
  world: ['One bubble = one stretch of ocean with similar reefs.', '70 = surveys done there in 2016.', 'Black = most surveys found Severe bleaching.', 'Bigger bubble = more surveys that year.', 'One bar per year. Dark part = severe surveys.'],
  region: ['Each dot is a survey site, coloured by what it found.', 'Nearby sites join into one circle with a number.', 'Red sea = warmer than normal. Blue = cooler.', 'Drag the frame to pick years. Click a month.'],
};

// Each step plays a short animation of its part of the diagram, ending in the
// same picture as without it. Nothing animates with reduced motion.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ANIM = {
  world: {
    1: svg => gsap.timeline()
      // Animate the shapes, not their group: the group's opacity is what fades
      // parts that belong to other steps, so it must stay under CSS control.
      .fromTo([$('.bub', svg), $('.bubr', svg)], { scale: 0.5, opacity: 0, svgOrigin: `${$('.bub', svg).getAttribute('cx')} ${$('.bub', svg).getAttribute('cy')}` }, { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(1.8)', clearProps: 'opacity' })
      .fromTo($('.pulse', svg), { scale: 1, opacity: 0.9, transformOrigin: '50% 50%' }, { scale: 1.35, opacity: 0, duration: 0.9, ease: 'power2.out', repeat: 1 }, 0.35),
    2: svg => { const t = $('.num', svg), o = { n: 0 };
      return gsap.to(o, { n: 70, duration: 1.2, ease: 'power2.out', onUpdate: () => { t.textContent = Math.round(o.n); }, onComplete: () => { t.textContent = '70'; } }); },
    3: svg => { const bub = $('.bub', svg), num = $('.num', svg), rings = $$('.swr', svg), tl = gsap.timeline();
      DOTC.forEach((c, i) => tl.call(() => {
        bub.setAttribute('fill', c); num.style.fill = i < 2 ? '#0A0A0A' : '#fff';
        rings.forEach((r, j) => { r.setAttribute('stroke', j === i ? '#0A0A0A' : '#9AA3AC'); r.setAttribute('stroke-width', j === i ? 2.5 : 1); });
      }, null, i * 0.45));
      return tl.call(() => { num.style.fill = ''; }, null, 3 * 0.45 + 0.4); },
    4: svg => gsap.fromTo($$('.cmpc', svg), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.7, ease: 'back.out(1.4)', stagger: 0.25 }),
    5: svg => { const mk = $('.ymk', svg), lab = $('.ymkl', svg), x = +mk.dataset.x, o = { x: 40 };
      return gsap.timeline()
        .fromTo($$('.yb', svg), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.5, ease: 'power2.out', stagger: 0.025 })
        .to(o, { x, duration: 0.9, ease: 'power2.inOut', onUpdate: () => { mk.setAttribute('x1', o.x); mk.setAttribute('x2', o.x); lab.setAttribute('x', o.x); } }, 0.3); },
  },
  region: {
    1: svg => gsap.fromTo($$('.rd', svg), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.45, ease: 'back.out(2)', stagger: 0.07 }),
    2: svg => gsap.timeline()
      .set($('.grp', svg), { opacity: 0 })
      .fromTo($$('.gm circle', svg), { opacity: 1, x: 0, y: 0 }, { opacity: 1, duration: 0.4 })
      .to($$('.gm circle', svg), { x: (i, el) => 500 - +el.getAttribute('cx'), y: (i, el) => 250 - +el.getAttribute('cy'), duration: 0.7, ease: 'power2.in' })
      .set($$('.gm circle', svg), { opacity: 0 })
      .fromTo($('.grp', svg), { opacity: 1, scale: 0.4, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.5, ease: 'back.out(2)' }),
    3: svg => gsap.fromTo($('.sea', svg), { opacity: 0 }, { opacity: 1, duration: 1.1, ease: 'power1.inOut' }),
    4: svg => { const f = $('.frm', svg), o = { x: 60 };
      return gsap.to(o, { x: 236, duration: 1, ease: 'power2.inOut', onUpdate: () => f.setAttribute('x', o.x) }); },
  },
};

// Step-through: one step is shown at a time (step 1 to start). Previous and
// Next move between them, and clicking a step jumps to it. There is no hover
// effect. The current step is highlighted in the list, its part of the diagram
// stays sharp and plays a short animation, and a plain line sums it up.
function bindSteps(sec) {
  const svg = $('svg', sec), ol = $('.gd-steps', sec);
  const lis = $$('li', ol), n = lis.length;
  // Each step gets its number shown in a circle.
  const kind = sec.classList.contains('gd-world') ? 'world' : 'region', say = $('.gd-say', sec);
  // Each step is a button, so it can be clicked or chosen with the keyboard.
  lis.forEach(li => {
    li.className = 'gd-step';
    li.innerHTML = `<button type="button" class="gd-sb"><span class="gd-n" aria-hidden="true">${li.dataset.k}</span><span class="gd-t">${li.innerHTML}</span></button>`;
    $('button', li).addEventListener('click', () => select(li.dataset.k));
  });
  let anim = null;
  const prev = $('.gd-prev', sec), next = $('.gd-next', sec), count = $('.gd-count', sec);
  let cur = 1;
  const select = (k, reveal = false) => {
    cur = Math.max(1, Math.min(n, +k));
    svg.dataset.hi = cur;
    lis.forEach(li => {
      const on = +li.dataset.k === cur;
      li.classList.toggle('on', on);
      if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    count.textContent = `Step ${cur} of ${n}`;
    say.textContent = SAY[kind][cur - 1];
    // Play this step's animation from the start (finishing any earlier one first).
    if (anim) anim.progress(1).kill();
    anim = null;
    if (!still() && sec.dataset.ready) anim = ANIM[kind][cur](svg);
    prev.disabled = cur === 1; next.disabled = cur === n;
    // Keep the current step in view (on phones, below the pinned diagram).
    if (reveal) lis[cur - 1].scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  prev.addEventListener('click', () => select(cur - 1, true));
  next.addEventListener('click', () => select(cur + 1, true));
  // Phones: Previous and Next live in the pinned panel with the diagram, so
  // they never scroll out of reach. Wider screens: under the list.
  const nav = $('.gd-nav', sec), fig = $('.gd-fig', sec), home = nav.parentElement;
  const narrow = matchMedia('(max-width: 899px)');
  const place = () => { if (narrow.matches) fig.append(nav); else home.append(nav); };
  narrow.addEventListener('change', place); place();
  select(1);
  sec.dataset.ready = '1'; // animate from the first move on, not on page load
}
