// Page transition: a black panel with a wave-shaped edge sweeps down over the
// page, the page changes underneath, then the panel slides off the bottom with
// a tilted wave edge. Modelled on theoceanagency.org's page changes.
// With reduced motion the page simply changes, with no animation.
import { gsap } from 'gsap';
import { state } from './state.js';

// Slow and gentle, so the change never feels abrupt.
const COVER_S = 0.85, REVEAL_S = 1.0;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let el = null, path = null, busy = false;

function ensure() {
  if (el) return;
  el = document.createElement('div');
  el.className = 'wave';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path/></svg>';
  document.body.append(el);
  path = el.querySelector('path');
}

const f = n => n.toFixed(2);
// Covering: the panel hangs from the top. Its lower edge (p from 0 to 1) moves
// down past the bottom, tilted and curved most in the middle of the move.
function coverShape(p) {
  const s = Math.sin(Math.PI * p), b = p * 125 - 12, tilt = -8 * s, amp = 30 * s;
  const yL = b + tilt, yR = b - tilt;
  return `M0,0 H100 V${f(yR)} C66,${f(yR + amp)} 33,${f(yL - amp)} 0,${f(yL)} Z`;
}
// Revealing: the panel's upper edge moves down and off the bottom, the right
// side trailing a little, like the reference.
function revealShape(p) {
  const s = Math.sin(Math.PI * p), t = p * 125 - 12, tilt = 12 * s, amp = 24 * s;
  const yL = t + tilt, yR = t - tilt;
  return `M0,${f(yL)} C33,${f(yL + amp)} 66,${f(yR - amp)} 100,${f(yR)} V100 H0 Z`;
}

function play(shape, dur) {
  const o = { p: 0 };
  return new Promise(resolve => gsap.to(o, {
    p: 1, duration: dur, ease: 'sine.inOut',
    onUpdate: () => path.setAttribute('d', shape(o.p)), onComplete: resolve,
  }));
}

const frames = n => new Promise(r => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : r()); step(); });

// Resolves once the map has drawn the new view, or after `cap` ms at most.
export function mapSettled(cap = 700) {
  return new Promise(resolve => {
    const m = state.map;
    if (!m) { resolve(); return; }
    const t = setTimeout(done, cap);
    function done() { clearTimeout(t); m.off('idle', done); resolve(); }
    m.once('idle', done);
  });
}

// Runs `swap` (which may return a promise) behind the wave. If a wave is
// already running, or motion is reduced, the swap happens at once.
export async function wave(swap) {
  if (busy || still()) { await swap(); return; }
  busy = true;
  ensure();
  el.classList.add('on');
  try {
    await play(coverShape, COVER_S);
    path.setAttribute('d', 'M0,0 H100 V100 H0 Z');
    await swap();
    await frames(2); // let the new page lay out before it shows
    await new Promise(r => setTimeout(r, 140)); // a short pause while covered, so it never snaps
    await play(revealShape, REVEAL_S);
  } finally {
    el.classList.remove('on');
    path.setAttribute('d', '');
    busy = false;
  }
}

export const waveBusy = () => busy;
