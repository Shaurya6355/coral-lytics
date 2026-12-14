// Learn More: the scrolling story below the homepage map.
// Copy is the approved text in ../LEARN_MORE_DRAFT.md. On 8 Dec 2026 the
// heat, project and limits scenes were cut. On 9 Dec "How to read the map"
// moved to its own page (src/guide.js). Scroll effects use GSAP ScrollTrigger.
// With reduced motion, nothing animates and every scene shows in its final state.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fmt } from './data.js';
import { closeResults } from './global.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const BASE = `${import.meta.env.BASE_URL}img/`;
// A responsive <img>. `name` is a path under public/img/ without the size suffix.
const img = (name, small, large, alt, eager = false) =>
  `<img src="${BASE}${name}-${small}.jpg" srcset="${BASE}${name}-${small}.jpg ${small}w, ${BASE}${name}-${large}.jpg ${large}w" sizes="(max-width: 899px) 100vw, 60vw" alt="${alt}" ${eager ? '' : 'loading="lazy" '}decoding="async">`;
// Openly licensed photo from Wikimedia Commons, credited on the image.
// Full credits and licence links are in Citations (src/citations.js).
const photo = (name, alt, credit, cls = '') =>
  `<figure class="ph ${cls}"><div class="ph-in">${img(`commons/${name}`, 1200, 2400, alt)}</div><figcaption class="credit">${credit}</figcaption></figure>`;

export const LEARN_HTML = `
<section class="learn" id="learn" aria-label="Learn more about coral bleaching">

 <article class="sc sc-b sc-corals">
  <div class="corals-body">
   <h2 class="hl">Corals are animals</h2>
   <p class="tx">A reef looks like rock, but it is built by animals. Most reef-building corals have tiny algae living inside them. The algae make food for the coral. They also give many corals their colour.</p>
  </div>
  ${photo('softcoral', 'A red and white soft coral, its branches covered in small polyps, against dark water.', 'Alexander Vasenin, CC BY-SA 3.0', 'wipe corals-ph')}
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
  ${photo('palmyra', 'A colourful coral reef at Palmyra Atoll, with pink and gold corals and small fish.', 'U.S. Fish and Wildlife Service, CC BY 2.0', 'wipe life-ph')}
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
  <div class="go-row"><button class="go" id="lm-go" type="button">Explore the map</button><a class="go-2" href="#/guide">How to read the map</a></div>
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
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(h);
}

// Every Learn More animation, so they can be rewound when the visitor comes
// back to the homepage and played again as they scroll (see replay()).
const anims = [];

function motion() {
  const root = $('#learn');
  root.classList.add('anim');
  // Each one plays when its element scrolls into view. Scrolling back up does
  // not reverse it; only coming back to the homepage resets it.
  const st = (trigger, start) => ({ trigger, start, toggleActions: 'play none none none' });

  $$('.hl', root).forEach(h => {
    splitWords(h);
    anims.push(gsap.from($$('.wi', h), {
      yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: st(h, 'top 85%'),
    }));
  });
  $$('.tx, .go-row, .lm-src, .cmp-fig figcaption', root).forEach(p => anims.push(gsap.from(p, {
    y: 32, autoAlpha: 0, duration: 1, ease: 'power3.out', delay: 0.15,
    scrollTrigger: st(p, 'top 94%'),
  })));

  // Photo wipes: the mask opens from the left while the image settles.
  $$('.wipe', root).forEach(el => {
    const tl = gsap.timeline({ scrollTrigger: st(el, 'top 80%') });
    anims.push(tl);
    tl.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'expo.inOut' });
    const inner = $$('img', el);
    if (inner.length) tl.from(inner, { scale: 1.18, duration: 1.8, ease: 'expo.out' }, 0.1);
  });

  // The section is hidden in region mode, so measure again when it reappears.
  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 120); }).observe(root);

  // Back on the homepage (from a region or the How to read the map page):
  // rewind everything so the text and photos animate in again on scroll.
  addEventListener('coral:home', replay);
}

let replayTimer = null;
function replay() {
  clearTimeout(replayTimer);
  // Wait for the section to be shown and measured again (the ResizeObserver above).
  replayTimer = setTimeout(() => {
    ScrollTrigger.refresh();
    anims.forEach(a => {
      a.pause(0);
      // Anything already on screen or scrolled past plays straight away;
      // the rest waits for its element to scroll into view.
      const t = a.scrollTrigger;
      if (t && scrollY >= t.start) a.play(0);
    });
  }, 180);
}

export function initLearn() {
  // The Learn More button bounces gently until the visitor starts scrolling.
  const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  drawSources();
  bindCompare();
  bindCta();
  if (still()) return;
  motion();
}
