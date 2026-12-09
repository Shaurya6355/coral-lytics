// Learn More: the scrolling story below the homepage map.
// Copy is the approved text in ../LEARN_MORE_DRAFT.md. Do not edit it here
// without updating that draft. Scroll effects use GSAP ScrollTrigger. With
// reduced motion, nothing animates and every scene shows in its final state.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state } from './state.js';
import { DOTC, fmt } from './data.js';
import { closeResults } from './global.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Image placeholder. Size and subject are written on it until licensed
// Ocean Image Bank photos are added.
const ph = (size, subject, cls = '') =>
  `<figure class="ph ${cls}" role="img" aria-label="Photo placeholder: ${subject}"><div class="ph-in"><span>${size}</span><span>${subject}</span></div></figure>`;

// Scene 3 illustration: a warm spell, 16 weeks. Not real data.
const WEEKS = [-0.4, -0.2, 0.1, 0.3, 0.6, 1.0, 1.3, 1.6, 1.9, 1.8, 2.0, 1.7, 1.4, 0.9, 0.4, -0.1];

export const LEARN_HTML = `
<section class="learn" id="learn" aria-label="Learn more about coral bleaching">

 <article class="sc sc-w sc1">
  <h2 class="hl hook"><span class="ln">Corals</span><span class="ln"><span class="hook-dot" aria-hidden="true"></span>are</span><span class="ln">animals</span></h2>
  <div class="sc1-body">
   <p class="tx">A reef looks like rock, but it is built by animals. Most reef-building corals have tiny algae living inside them. The algae make food for the coral. They also give many corals their colour.</p>
  </div>
  ${ph('Full screen, 2400 × 1600', 'Close-up of coral polyps, each small animal visible', 'wipe sc1-ph')}
 </article>

 <article class="sc sc-b sc2">
  <h2 class="hl">When corals turn white</h2>
  <div class="row">
   <p class="tx">When the water gets too warm, corals push out their algae and turn white. A bleached coral is not dead. But it has lost its main source of food. If the heat goes on too long, it can die.</p>
   <div class="cmp wipe" id="cmp" style="--p:50%">
    ${ph('1600 × 1100, matched pair', 'Healthy coral, full colour', 'cmp-a')}
    ${ph('1600 × 1100, matched pair', 'The same kind of coral, bleached white', 'cmp-b')}
    <div class="cmp-h" aria-hidden="true"><i></i></div>
    <input type="range" min="0" max="100" value="50" aria-label="Compare a healthy coral with a bleached one" aria-valuetext="Half healthy, half bleached">
   </div>
  </div>
 </article>

 <article class="sc sc-w sc3">
  <h2 class="hl">The trigger is heat</h2>
  <div class="row">
   <p class="tx">Warmer water is the leading cause of bleaching. “Temperature vs normal” is how much warmer the sea is than usual for that place and that time of year. “Heat stress” adds up that extra heat over the last 12 weeks, in °C-weeks. NOAA says bleaching becomes a risk at 4&nbsp;°C-weeks, and reef-wide bleaching is likely by 8.</p>
   <figure class="heat" id="heat" aria-label="Illustration of a warm spell. The temperature line rises above normal for several weeks, and heat stress builds up past 4 and then 8 °C-weeks.">
    <svg viewBox="0 0 640 400" aria-hidden="true"></svg>
    <figcaption>Illustration, not real data</figcaption>
   </figure>
  </div>
 </article>

 <article class="sc sc-b sc4">
  ${ph('Full width, 2400 × 1200', 'A busy, healthy reef full of fish', 'wipe sc4-ph')}
  <h2 class="hl">Tiny in area, vast in life</h2>
  <p class="tx">Reefs cover only a tiny part of the ocean. Yet they are home to at least a quarter of all ocean life. They protect coasts from waves, storms and floods. Visitors to reefs bring billions of dollars to local economies.</p>
 </article>

 <article class="sc sc-w sc5">
  <h2 class="hl">Two decades of bleaching, on one map</h2>
  <div class="row">
   <p class="tx">Coral-lytics puts 22 years of coral bleaching surveys on one map. You can see where and when reefs bleached. You can also see how warm the water was at the time.</p>
   <figure class="dots" id="dots" aria-label="Every eco-region in the database appears as a dot at its place on the globe, year by year, from 1998 to 2019.">
    <svg viewBox="0 0 720 300" aria-hidden="true"></svg>
    <div class="dots-yr" aria-hidden="true">1998</div>
   </figure>
  </div>
 </article>

 <article class="sc sc-b sc6">
  <h2 class="hl">Thousands of dives, one database</h2>
  <p class="tx">The surveys come from the Global Coral-Bleaching Database. It joins records from research teams and Reef Check volunteers. We show 23,091 surveys at 10,952 sites in 112 eco-regions, from 1998 to 2019. Water temperatures come from NOAA Coral Reef Watch and NOAA’s CoRTAD.</p>
  <figure class="src" id="src" aria-label="Surveys by source"></figure>
 </article>

 <article class="sc sc-w sc7" id="read">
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

 <article class="sc sc-b sc8">
  <h2 class="hl">What the map can’t tell you</h2>
  <div class="row">
   <p class="tx">Some years have far more surveys than others. 2005 has 3,297, while 2019 has 595. Fewer surveys does not mean healthier reefs. Groups measured bleaching in different ways, so we show four levels and never an exact amount.</p>
   <figure class="eff" id="eff" aria-label="Surveys per year, 1998 to 2019. 2005 has the most, 3,297. 2019 has the fewest, 595.">
    <svg viewBox="0 0 640 320" aria-hidden="true"></svg>
   </figure>
  </div>
 </article>

 <article class="sc sc-w sc9">
  <h2 class="hl">Pick a region and see what happened</h2>
  <p class="tx">Search for a place, or click any bubble.</p>
  <button class="go" id="lm-go" type="button">Explore the map</button>
  <p class="lm-src">Sources for this section are listed under <a href="#" id="lm-cite">Citations</a>.</p>
 </article>

</section>`;

/* ---------- graphics */

function drawHeat() {
  const svg = $('#heat svg');
  const L = 56, R = 600, T = 24, mid = 150, k = 55; // line chart: y = mid - anomaly * k
  const x = i => L + i * (R - L) / (WEEKS.length - 1);
  const pts = WEEKS.map((v, i) => [x(i), mid - v * k]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  // Fill between the line and "normal": red above, blue below (map colours).
  const area = `${line}L${R},${mid}L${L},${mid}Z`;
  // Heat stress bar: 0 to 12 °C-weeks across the full width.
  const BY = 300, BH = 28, bx = v => L + v / 12 * (R - L);
  svg.innerHTML = `
   <defs>
    <clipPath id="hc-up"><rect x="0" y="0" width="640" height="${mid}"/></clipPath>
    <clipPath id="hc-dn"><rect x="0" y="${mid}" width="640" height="200"/></clipPath>
    <clipPath id="hc-draw"><rect class="h-reveal" x="0" y="0" width="640" height="260"/></clipPath>
   </defs>
   <g clip-path="url(#hc-draw)">
    <path d="${area}" fill="var(--warm-fill)" opacity=".85" clip-path="url(#hc-up)"/>
    <path d="${area}" fill="var(--cool-fill)" opacity=".85" clip-path="url(#hc-dn)"/>
    <path d="${line}" fill="none" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
   </g>
   <line x1="${L}" x2="${R}" y1="${mid}" y2="${mid}" stroke="#000" stroke-width="1.5"/>
   <text x="${L - 10}" y="${mid + 5}" text-anchor="end" class="h-t">normal</text>
   <text x="${L - 10}" y="${mid - 70}" text-anchor="end" class="h-t" fill="var(--warm)">warmer</text>
   <text x="${L - 10}" y="${mid + 50}" text-anchor="end" class="h-t" fill="var(--cool)">cooler</text>
   <text x="${L}" y="14" class="h-l">Temperature vs normal</text>
   <text x="${L}" y="${BY - 14}" class="h-l">Heat stress</text>
   <rect x="${L}" y="${BY}" width="${R - L}" height="${BH}" fill="none" stroke="#000" stroke-width="1.5"/>
   <rect class="h-fill" x="${L}" y="${BY}" width="${(R - L) * 9.5 / 12}" height="${BH}" fill="#000"/>
   ${[4, 8].map(v => `<line x1="${bx(v)}" x2="${bx(v)}" y1="${BY - 6}" y2="${BY + BH + 6}" stroke="#000" stroke-width="2"/>
   <text x="${bx(v)}" y="${BY + BH + 30}" text-anchor="middle" class="h-n">${v}</text>`).join('')}
   <text x="${R}" y="${BY + BH + 30}" text-anchor="end" class="h-t">°C-weeks</text>
   <text x="${bx(4) + 8}" y="${BY + BH + 54}" class="h-t">bleaching risk</text>
   <text x="${bx(8) + 8}" y="${BY + BH + 54}" class="h-t">reef-wide bleaching likely</text>`;
}

// Eco-regions on a plain world projection centred on the Pacific.
function drawDots() {
  const svg = $('#dots svg');
  const X = lon => (((lon + 20) % 360 + 360) % 360) / 360 * 720;
  const Y = lat => 150 - lat / 40 * 140; // reefs sit inside about 40°N to 40°S
  const max = Math.max(...state.R.map(r => r.surveys));
  svg.innerHTML =
    `<line x1="0" x2="720" y1="150" y2="150" stroke="currentColor" stroke-opacity=".18" stroke-dasharray="2 6"/>` +
    state.R.map(r => {
      const first = Math.max(1998, Math.min(...r.yearly.map(a => a[0])));
      const rad = 4 + 13 * Math.sqrt(r.surveys / max);
      return `<circle data-y="${first}" cx="${X(r.center[0]).toFixed(1)}" cy="${Y(r.center[1]).toFixed(1)}" r="${rad.toFixed(1)}"/>`;
    }).join('');
}
function setDotsYear(y) {
  $$('#dots circle').forEach(c => c.classList.toggle('on', +c.dataset.y <= y));
  $('#dots .dots-yr').textContent = y;
}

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

function drawEffort() {
  const ys = years(), mx = Math.max(...ys.map(a => a[1]));
  const L = 0, W = 640, B = 260, H = 220, bw = W / ys.length;
  $('#eff svg').innerHTML = ys.map(([y, n], i) => {
    const h = n / mx * H, x = L + i * bw, lab = y === 2005 || y === 2019;
    return `<rect class="${lab ? 'em' : ''}" x="${(x + 2).toFixed(1)}" y="${(B - h).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${h.toFixed(1)}"/>` +
      (lab ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(B - h - 34).toFixed(1)}" text-anchor="middle" class="e-n">${fmt(n)}</text>` : '') +
      (lab || y % 5 === 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${B + 28}" text-anchor="middle" class="e-y${lab ? ' em' : ''}">${y}</text>` : '');
  }).join('') + `<line x1="0" x2="${W}" y1="${B}" y2="${B}" stroke="currentColor" stroke-opacity=".5"/>`;
}

// Scene 7 diagram. Sizes follow the map's own rule, 20 + 26 * sqrt(n / max),
// scaled up five times. 2016: this region 70 surveys, the busiest region 199.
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

function bindCompare() {
  const cmp = $('#cmp'), input = $('input', cmp);
  const set = () => {
    const v = +input.value;
    cmp.style.setProperty('--p', `${v}%`);
    input.setAttribute('aria-valuetext', v < 10 ? 'Healthy' : v > 90 ? 'Bleached' : `${v} percent of the way to bleached`);
  };
  input.addEventListener('input', set);
}

function bindCta() {
  $('#lm-go').addEventListener('click', () => {
    const q = $('#q');
    const focus = () => { q.focus({ preventScroll: true }); };
    if (still() || scrollY < 4) { scrollTo({ top: 0, behavior: 'instant' }); focus(); return; }
    closeResults();
    scrollTo({ top: 0, behavior: 'smooth' });
    // Open the search list once the page has arrived at the map.
    let t = setTimeout(focus, 1800);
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
  $$('.tx, .s7-eg, .go, .lm-src', root).forEach(p => gsap.from(p, {
    y: 32, autoAlpha: 0, duration: 1, ease: 'power3.out', delay: 0.15,
    scrollTrigger: { trigger: p, start: 'top 94%', once: true },
  }));

  // Photo wipes: the mask opens from the left while the image settles.
  $$('.wipe', root).forEach(el => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
    tl.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'expo.inOut' });
    const inner = $$('.ph-in', el);
    if (inner.length) tl.from(inner, { scale: 1.18, duration: 1.8, ease: 'expo.out' }, 0.1);
  });

  // Scene 3: the warm spell draws as the scene scrolls through, and heat stress fills with it.
  gsap.timeline({ scrollTrigger: { trigger: '#heat', start: 'top 95%', end: 'bottom 70%', scrub: 0.6 } })
    .fromTo('#heat .h-reveal', { attr: { width: 56 } }, { attr: { width: 640 }, ease: 'none' }, 0)
    .fromTo('#heat .h-fill', { attr: { width: 0 } }, { attr: { width: 544 * 9.5 / 12 }, ease: 'none' }, 0);

  // Scene 5: eco-regions appear year by year as the scene scrolls through.
  ScrollTrigger.create({
    trigger: '#dots', start: 'top 95%', end: 'bottom 65%',
    onUpdate: s => setDotsYear(1998 + Math.round(s.progress * 21)),
  });
  setDotsYear(1998);

  // Scene 8: bars grow once.
  gsap.from('#eff rect', {
    scaleY: 0, transformOrigin: '50% 100%', duration: 1, ease: 'expo.out', stagger: 0.025,
    scrollTrigger: { trigger: '#eff', start: 'top 80%', once: true },
  });

  // Scene 7: the diagram stays pinned while the five labels appear in turn.
  // Pinned only on wide screens. On narrow screens everything is shown at once.
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (min-height: 600px)', () => {
    const sc = $('.sc7'), steps = $$('.s7-steps li', sc);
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
  drawHeat();
  drawDots();
  drawSources();
  drawEffort();
  drawReadDiagram();
  bindCompare();
  bindCta();
  $('.sc7').dataset.step = 5;
  if (still()) { setDotsYear(2019); return; }
  motion();
}
