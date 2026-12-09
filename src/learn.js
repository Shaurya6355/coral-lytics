// Learn More: the scrolling story below the homepage map.
// Copy is the approved text in ../LEARN_MORE_DRAFT.md. On 8 Dec 2026 the
// heat, project and limits scenes were cut and "How to read the map" moved
// first, to keep the homepage short. Scroll effects use GSAP ScrollTrigger.
// With reduced motion, nothing animates and every scene shows in its final state.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state } from './state.js';
import { DOTC, fmt } from './data.js';
import { closeResults } from './global.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const BASE = `${import.meta.env.BASE_URL}img/`;
// A responsive <img>. `name` is a path under public/img/ without the size suffix.
const img = (name, small, large, alt, eager = false) =>
  `<img src="${BASE}${name}-${small}.jpg" srcset="${BASE}${name}-${small}.jpg ${small}w, ${BASE}${name}-${large}.jpg ${large}w" sizes="(max-width: 899px) 100vw, 60vw" alt="${alt}" ${eager ? '' : 'loading="lazy" '}decoding="async">`;
// Ocean Image Bank photo, credited on the image. Non-commercial use with credit.
const photo = (name, alt, credit, cls = '') =>
  `<figure class="ph ${cls}"><div class="ph-in">${img(`oib/${name}`, 1200, 2400, alt)}</div><figcaption class="credit">${credit} / Ocean Image Bank</figcaption></figure>`;

export const LEARN_HTML = `
<section class="learn" id="learn" aria-label="Learn more about coral bleaching">

 <article class="sc sc-w sc-read" id="read">
  <div class="s7-stage">
   <div class="s7-text">
    <h2 class="hl">How to read the map</h2>
    <p class="s7-eg">A real example: South Ryukyu Islands, Japan, in 2016.</p>
    <ol class="s7-steps">
     <li><b>The bubble.</b> Each bubble is one eco-region: a stretch of ocean with similar reefs.</li>
     <li><b>The number.</b> How many bleaching surveys were done there in the chosen year. Here, 70.</li>
     <li><b>The colour.</b> The most common bleaching level in those surveys: None, Mild, Moderate or Severe. Here, Severe. If two levels tie, the map shows the worse one.</li>
     <li><b>The size.</b> Bigger bubbles mean more surveys. Sizes only compare regions within the same year.</li>
     <li><b>The year bar.</b> The bar at the bottom moves through the years. Each bar’s height is the number of surveys that year. The dark part is the surveys that found severe bleaching.</li>
    </ol>
   </div>
   <div class="s7-fig" aria-hidden="true">
    <svg class="s7-svg" viewBox="0 0 640 640"></svg>
   </div>
  </div>
 </article>

 <article class="sc sc-b sc-corals">
  <h2 class="hl hook"><span class="ln">Corals</span><span class="ln"><span class="hook-dot" aria-hidden="true"><img src="${BASE}oib/polyps-1200.jpg" alt=""></span>are</span><span class="ln">animals</span></h2>
  <div class="corals-body">
   <p class="tx">A reef looks like rock, but it is built by animals. Most reef-building corals have tiny algae living inside them. The algae make food for the coral. They also give many corals their colour.</p>
  </div>
  ${photo('reef', 'A healthy shallow coral reef with schools of orange fish in the Ras Mohammed Marine Park, Egypt.', 'Alex Mustard', 'wipe corals-ph')}
 </article>

 <article class="sc sc-w sc-white">
  <h2 class="hl">When corals turn white</h2>
  <div class="row">
   <p class="tx">When the water gets too warm, corals push out their algae and turn white. A bleached coral is not dead. But it has lost its main source of food. If the heat goes on too long, it can die.</p>
   <figure class="cmp-fig">
    <div class="cmp wipe" id="cmp" style="--p:50%">
     <div class="cmp-a">${img('unsplash/corals-healthy', 1200, 1600, 'Colourful healthy corals on a shallow reef.')}</div>
     <div class="cmp-b">${img('unsplash/corals-bleached', 1200, 1600, 'The same corals, edited to look bleached white.')}</div>
     <span class="cmp-tag l" aria-hidden="true">Healthy</span><span class="cmp-tag r" aria-hidden="true">Bleached</span>
     <div class="cmp-h" aria-hidden="true"><i></i></div>
     <input type="range" min="0" max="100" value="50" aria-label="Drag to compare healthy and bleached coral" aria-valuetext="Half healthy, half bleached">
    </div>
    <figcaption>Drag to compare. The bleached side is the same photo, edited by us to show what bleaching looks like. Photo: F. Ungaro / Unsplash.</figcaption>
   </figure>
  </div>
 </article>

 <article class="sc sc-b sc-life">
  ${photo('polyps', 'Close-up of coral polyps, each one a small round animal.', 'Katerina Katopis', 'wipe life-ph')}
  <h2 class="hl">Tiny in area, vast in life</h2>
  <p class="tx">Reefs cover only a tiny part of the ocean. Yet they are home to at least a quarter of all ocean life. They protect coasts from waves, storms and floods. Visitors to reefs bring billions of dollars to local economies.</p>
 </article>

 <article class="sc sc-w sc-data">
  <h2 class="hl">Thousands of dives, one database</h2>
  <p class="tx">The surveys come from the Global Coral-Bleaching Database. It joins records from research teams and Reef Check volunteers. We show 23,091 surveys at 10,952 sites in 112 eco-regions, from 1998 to 2019. Water temperatures come from NOAA Coral Reef Watch and NOAA’s CoRTAD.</p>
  <figure class="src" id="src" aria-label="Surveys by source"></figure>
 </article>

 <article class="sc sc-b sc-go">
  <h2 class="hl">Pick a region and see what happened</h2>
  <p class="tx">Search for a place, or click any bubble.</p>
  <button class="go" id="lm-go" type="button">Explore the map</button>
  <p class="lm-src">Sources for this section are listed under <a href="#" id="lm-cite">Citations</a>.</p>
 </article>

</section>`;

/* ---------- graphics */

// Surveys by source, 1998 to 2019. Counted from public/data (see LEARN_MORE_DRAFT.md [D]).
const SOURCES = [
  ['Reef Check', 11252], ['Donner et al. 2017', 5627], ['AGRRA', 2848],
  ['Florida Reef Resilience Program', 2394], ['Four smaller studies', 970],
];
function drawSources() {
  const tot = SOURCES.reduce((a, s) => a + s[1], 0);
  let left = 0;
  const segs = SOURCES.map(([name, n], i) => {
    const w = n / tot * 100, html = `<div class="src-seg" style="left:${left}%;width:${w}%"></div>
     <div class="src-lab ${i % 2 ? 'dn' : 'up'}" style="left:${left}%"><b>${fmt(n)}</b><span>${name}</span></div>`;
    left += w;
    return html;
  }).join('');
  $('#src').innerHTML = `<div class="src-bar">${segs}</div>`;
}

// Year totals as drawn by the map's year bar.
const years = () => {
  const out = [];
  for (let y = 1998; y <= 2019; y++) out.push([y, (state.TOT[y] || { n: 0 }).n, (state.TOT[y] || { sv: 0 }).sv]);
  return out;
};

// "How to read the map" diagram. Sizes follow the map's own rule,
// 20 + 26 * sqrt(n / max), scaled up five times. 2016: this region 70 surveys,
// the busiest region 199.
function drawReadDiagram() {
  const S = 5, size = n => (20 + 26 * Math.sqrt(n / 199)) * S / 2;
  const base = 360, r = size(70), rs = size(5), rb = size(199);
  const cs = 20 + rs, cx = cs + rs + 30 + r, cb = cx + r + 30 + rb, cy = base - r;
  const ys = years(), mx = Math.max(...ys.map(a => a[1])), bw = 560 / ys.length;
  const bars = ys.map(([y, n, sv], i) => {
    const h = n / mx * 80, hs = sv / mx * 80, x = 40 + i * bw;
    return `<rect x="${(x + 1).toFixed(1)}" y="${(600 - h).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${h.toFixed(1)}" fill="#C4CBD2"/>` +
      `<rect x="${(x + 1).toFixed(1)}" y="${(600 - hs).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${hs.toFixed(1)}" fill="#0A0A0A"/>`;
  }).join('');
  const mk = 40 + (2016 - 1998 + .5) * bw;
  const sw = ['None', 'Mild', 'Moderate', 'Severe'];
  $('.s7-svg').style.setProperty('--o', `${cx}px ${cy}px`);
  $('.s7-svg').innerHTML = `
   <g class="g g5">
    ${bars}
    <line x1="${mk}" x2="${mk}" y1="508" y2="604" stroke="#0A0A0A" stroke-width="3"/>
    <text x="${mk}" y="628" text-anchor="middle" class="d-t b">2016</text>
    <line x1="40" x2="600" y1="600" y2="600" stroke="#9AA3AC"/>
   </g>
   <g class="g g4">
    <circle cx="${cs}" cy="${base - rs}" r="${rs}" fill="none" stroke="#0A0A0A" stroke-width="2" stroke-dasharray="5 6"/>
    <circle cx="${cb}" cy="${base - rb}" r="${rb}" fill="none" stroke="#0A0A0A" stroke-width="2" stroke-dasharray="5 6"/>
    <text x="${cs}" y="${base + 30}" text-anchor="middle" class="d-t">5 surveys</text>
    <text x="${cb}" y="${base + 30}" text-anchor="middle" class="d-t">199 surveys</text>
   </g>
   <g class="g g1">
    <circle class="bub" cx="${cx}" cy="${cy}" r="${r}" stroke="#fff" stroke-width="${2 * S}"/>
    <circle cx="${cx}" cy="${cy}" r="${r + S}" fill="none" stroke="rgba(10,10,10,.35)" stroke-width="${S * .8}"/>
   </g>
   <text class="g g2 num" x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central">70</text>
   <g class="g g3" transform="translate(${cx - 214},${base + 76})">
    ${sw.map((s, i) => `<g transform="translate(${i * 116},0)"><circle cx="9" cy="0" r="9" fill="${DOTC[i]}" stroke="#fff" stroke-width="1.5"/><circle cx="9" cy="0" r="10" fill="none" stroke="${i === 3 ? '#0A0A0A' : '#9AA3AC'}" stroke-width="${i === 3 ? 2.5 : 1}"/><text x="26" y="5" class="d-t${i === 3 ? ' b' : ''}">${s}</text></g>`).join('')}
   </g>`;
}

/* ---------- interaction */

// Healthy / bleached slider. The value is the slider position, not a bleaching amount.
function bindCompare() {
  const cmp = $('#cmp'), input = $('input', cmp);
  input.addEventListener('input', () => {
    const v = +input.value;
    cmp.style.setProperty('--p', `${v}%`);
    input.setAttribute('aria-valuetext', v < 15 ? 'Mostly bleached' : v > 85 ? 'Mostly healthy' : 'Half healthy, half bleached');
  });
}

function bindCta() {
  $('#lm-go').addEventListener('click', () => {
    const q = $('#q');
    const focus = () => { q.focus({ preventScroll: true }); };
    if (still() || scrollY < 4) { scrollTo({ top: 0, behavior: 'instant' }); focus(); return; }
    closeResults();
    scrollTo({ top: 0, behavior: 'smooth' });
    // Open the search list once the page has arrived at the map.
    const t = setTimeout(focus, 1800);
    const done = () => { if (scrollY < 4) { clearTimeout(t); removeEventListener('scroll', done); focus(); } };
    addEventListener('scroll', done, { passive: true });
    setTimeout(() => removeEventListener('scroll', done), 1900);
  });
  $('#lm-cite').addEventListener('click', e => { e.preventDefault(); $('#cite-link').click(); });
}

/* ---------- scroll */

// Wrap each word of a headline so it can rise out of its own mask.
function splitWords(h) {
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const o = document.createElement('span'), i = document.createElement('span');
          o.className = 'w'; i.className = 'wi'; i.textContent = w;
          o.append(i); frag.append(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('hook-dot')) walk(n);
    });
  };
  walk(h);
}

function motion() {
  const root = $('#learn');
  root.classList.add('anim');

  $$('.hl', root).forEach(h => {
    splitWords(h);
    gsap.from($$('.wi, .hook-dot', h), {
      yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: h, start: 'top 85%', once: true },
    });
  });
  $$('.tx, .s7-eg, .go, .lm-src, .cmp-fig figcaption', root).forEach(p => gsap.from(p, {
    y: 32, autoAlpha: 0, duration: 1, ease: 'power3.out', delay: 0.15,
    scrollTrigger: { trigger: p, start: 'top 94%', once: true },
  }));

  // Photo wipes: the mask opens from the left while the image settles.
  $$('.wipe', root).forEach(el => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
    tl.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'expo.inOut' });
    const inner = $$('img', el);
    if (inner.length) tl.from(inner, { scale: 1.18, duration: 1.8, ease: 'expo.out' }, 0.1);
  });

  // How to read the map: the diagram stays pinned while the five labels appear
  // in turn. Pinned only on wide screens. On narrow screens everything shows at once.
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (min-height: 600px)', () => {
    const sc = $('.sc-read'), steps = $$('.s7-steps li', sc);
    const set = k => {
      sc.dataset.step = k;
      steps.forEach((li, i) => { li.classList.toggle('on', i < k); li.classList.toggle('cur', i === k - 1); });
    };
    set(0);
    const st = ScrollTrigger.create({
      trigger: '.s7-stage', start: 'top top', end: () => `+=${innerHeight * 3.2}`, pin: true,
      onUpdate: s => set(Math.min(5, Math.floor(s.progress * 5.6))),
    });
    return () => { st.kill(); sc.dataset.step = 5; steps.forEach(li => li.classList.remove('on', 'cur')); };
  });

  // The section is hidden in region mode, so measure again when it reappears.
  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 120); }).observe(root);
}

export function initLearn() {
  drawSources();
  drawReadDiagram();
  bindCompare();
  bindCta();
  $('.sc-read').dataset.step = 5;
  if (still()) return;
  motion();
}
