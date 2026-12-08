// Bottom timeline. SPEC.md section 7: "approved, port it exactly from the
// reference." Ported verbatim from the mockup's drawTimeline and the
// timeline-related part of bind(), with bare globals replaced by state.*.
import { state } from './state.js';
import { balance, ymy, ymm, monthLabel } from './data.js';

const $ = s => document.querySelector(s);

export function drawTimeline() {
  const svg = $('#tl');
  if (!svg) return;
  const Wd = svg.getBoundingClientRect().width;
  const reg = state.reg;
  if (!Wd || !reg) return;
  const L = 118, Rr = 8, wdt = Wd - L - Rr;
  const A = reg.first * 12, B = reg.last * 12 + 11, N = B - A + 1, cnt = new Map(), ss = new Map();
  reg.monthly.forEach(([y, m, n, s]) => { cnt.set(y * 12 + m - 1, n); if (s != null) ss.set(y * 12 + m - 1, s); });
  const mx = Math.max(...cnt.values()), out = [];
  const nx = k => L + (k - A) / N * wdt, NY = 4, NH = 40;
  out.push(`<text x="0" y="${NY + 16}" font-size="12" font-weight="600" fill="#0A0A0A">All years</text><text x="0" y="${NY + 31}" font-size="11" fill="#5C6670">drag the frame</text>`);
  out.push(`<rect x="${L}" y="${NY}" width="${wdt}" height="${NH}" fill="#fff" stroke="#D9DEE3"/>`);
  for (const [k, n] of cnt) { const h = Math.sqrt(n / mx) * (NH - 6); out.push(`<rect x="${nx(k).toFixed(1)}" y="${NY + NH - h}" width="${Math.max(1, wdt / N).toFixed(2)}" height="${h.toFixed(1)}" fill="#9AA3AC"/>`); }
  const win = state.win;
  const wa = nx(win[0]), wb = nx(win[1] + 1);
  out.push(`<rect x="${L}" y="${NY}" width="${wa - L}" height="${NH}" fill="#ECF0F4" opacity=".75"/><rect x="${wb}" y="${NY}" width="${L + wdt - wb}" height="${NH}" fill="#ECF0F4" opacity=".75"/>`);
  out.push(`<rect id="wf" x="${wa}" y="${NY}" width="${wb - wa}" height="${NH}" fill="rgba(10,10,10,.05)" stroke="#0A0A0A" stroke-width="1.6" style="cursor:grab"/>`);
  // All-years marker: centre of its month. Its hit area sits above the frame
  // (so it wins over a frame drag) and below the frame's edge handles.
  const ox = nx(state.ym) + (wdt / N) / 2;
  out.push(`<rect class="mk nm" x="${ox - 8}" y="${NY}" width="16" height="${NH}" fill="transparent"/>`);
  [wa, wb].forEach((xx, i) => out.push(`<rect class="wh" data-e="${i}" x="${xx - 5}" y="${NY + 8}" width="10" height="${NH - 16}" rx="4" fill="#0A0A0A" style="cursor:ew-resize"/><path d="M${xx - 1.2} ${NY + 15}v${NH - 30}M${xx + 1.2} ${NY + 15}v${NH - 30}" stroke="#fff" stroke-width=".8"/>`));
  out.push(`<line x1="${ox}" x2="${ox}" y1="${NY}" y2="${NY + NH}" stroke="#0A0A0A" stroke-width="1" pointer-events="none"/>`);
  for (let y = Math.ceil(A / 12 / 5) * 5; y <= B / 12; y += 5) out.push(`<text x="${nx(y * 12)}" y="${NY + NH + 12}" font-size="10" fill="#5C6670" text-anchor="middle">${y}</text>`);
  // detail
  const Wn = win[1] - win[0] + 1, dx = k => L + (k - win[0]) / Wn * wdt, bw = wdt / Wn, TY = 74;
  out.push(`<text x="0" y="${TY + 14}" font-size="12" font-weight="600">Temp. vs normal</text><text x="0" y="${TY + 28}" font-size="11" fill="#5C6670">at survey sites</text>`);
  out.push(`<rect x="${L}" y="${TY}" width="${wdt}" height="16" fill="#fff"/>`);
  for (let k = win[0]; k <= win[1]; k++) { const s = ss.get(k); if (s != null) out.push(`<rect x="${dx(k).toFixed(1)}" y="${TY}" width="${Math.max(bw, 1).toFixed(2)}" height="16" fill="${balance(s)}"/>`); }
  const BY = TY + 26, BH = 56;
  out.push(`<text x="0" y="${BY + BH - 24}" font-size="12" font-weight="600">Surveys per month</text>`);
  const wm = Math.max(1, ...[...cnt].filter(([k]) => k >= win[0] && k <= win[1]).map(([, n]) => n));
  out.push(`<line x1="${L}" x2="${L + wdt}" y1="${BY + BH}" y2="${BY + BH}" stroke="#9AA3AC"/>`);
  for (const [k, n] of cnt) { if (k < win[0] || k > win[1]) continue; const h = n / wm * (BH - 4); out.push(`<rect x="${dx(k).toFixed(1)}" y="${BY + BH - h}" width="${Math.max(bw - (bw > 5 ? 1 : 0), 1).toFixed(2)}" height="${h.toFixed(1)}" fill="#9AA3AC"/>`); }
  // axis
  const AY = BY + BH + 2;
  if (Wn <= 48) { // seasons
    const north = reg.center[1] >= 0, names = north ? ['Winter', 'Spring', 'Summer', 'Autumn'] : ['Summer', 'Autumn', 'Winter', 'Spring'];
    for (let y = ymy(win[0]) - 1; y <= ymy(win[1]) + 1; y++) {
      [[11, 0], [2, 1], [5, 2], [8, 3]].forEach(([sm, si], qi) => {
        const k0 = (sm === 11 ? (y - 1) : y) * 12 + sm, k1 = k0 + 3;
        const a = Math.max(k0, win[0]), b = Math.min(k1, win[1] + 1);
        if (b <= a) return;
        out.push(`<rect x="${dx(a) + .5}" y="${AY}" width="${dx(b) - dx(a) - 1}" height="22" fill="${qi % 2 ? '#E2E7EC' : '#D3DAE1'}"/><text x="${(dx(a) + dx(b)) / 2}" y="${AY + 15}" font-size="11" fill="#0A0A0A" text-anchor="middle">${(dx(b) - dx(a)) > 44 ? names[si] : ''}</text>`);
      });
    }
    for (let y = ymy(win[0]); y <= ymy(win[1]); y++) { const xx = dx(y * 12); if (xx >= L - 1) out.push(`<line x1="${xx}" x2="${xx}" y1="${BY}" y2="${AY + 30}" stroke="#0A0A0A" stroke-width=".8" opacity=".55"/><text x="${xx + 4}" y="${AY + 42}" font-size="12" font-weight="600">${y}</text>`); }
    out.push(`<text x="${L + wdt}" y="${AY + 42}" font-size="10.5" fill="#5C6670" text-anchor="end">Seasons shown for the ${reg.center[1] >= 0 ? 'northern' : 'southern'} hemisphere</text>`);
  } else {
    const step = Wn > 300 ? 5 : Wn > 110 ? 2 : 1;
    out.push(`<line x1="${L}" x2="${L + wdt}" y1="${AY}" y2="${AY}" stroke="#9AA3AC"/>`);
    for (let y = ymy(win[0]); y <= ymy(win[1]) + 1; y++) { const xx = dx(y * 12); if (xx < L - 1 || xx > L + wdt + 1) continue; const lab = y % step === 0; out.push(`<line x1="${xx}" x2="${xx}" y1="${AY}" y2="${AY + (lab ? 7 : 4)}" stroke="#5C6670"/>${lab && xx < L + wdt - 14 ? `<text x="${xx}" y="${AY + 20}" font-size="11" fill="#0A0A0A" text-anchor="middle">${y}</text>` : ''}`); }
  }
  // marker
  const mxp = dx(state.ym) + bw / 2;
  const HY = TY - 12; // top of the drag handle
  // Connector between the two markers, when the month is inside the detail window.
  if (state.ym >= win[0] && state.ym <= win[1]) out.push(`<line class="link" x1="${ox}" y1="${NY + NH}" x2="${mxp}" y2="${HY}" stroke="#0A0A0A" stroke-width="1" opacity=".5"/>`);
  out.push(`<line x1="${mxp}" x2="${mxp}" y1="${TY - 6}" y2="${AY}" stroke="#0A0A0A" stroke-width="2"/><rect x="${mxp - 6}" y="${HY}" width="12" height="16" rx="3" fill="#0A0A0A"/><path d="M${mxp - 2} ${HY + 4}v8M${mxp + 2} ${HY + 4}v8" stroke="#fff" stroke-width="1"/>`);
  out.push(`<rect class="mk" x="${mxp - 8}" y="${HY}" width="16" height="${AY - HY}" fill="transparent"/>`);
  svg.innerHTML = out.join('');
  svg.dataset.L = L; svg.dataset.w = wdt;
  svg.setAttribute('aria-valuetext', monthLabel(state.ym));
}

export function attachTimelineEvents(onPickMonth) {
  const svg = $('#tl');
  // A class on the svg, because the marker elements are redrawn on every month.
  svg.addEventListener('lostpointercapture', () => svg.classList.remove('dragging'));
  svg.addEventListener('pointerdown', e => {
    const reg = state.reg;
    if (!reg) return;
    const L = +svg.dataset.L, w = +svg.dataset.w, r = svg.getBoundingClientRect(), A = reg.first * 12, N = reg.last * 12 + 11 - A + 1, y = e.clientY - r.top;
    const k2 = px => A + (px - r.left - L) / w * N;
    if (e.target.classList.contains('nm')) {
      svg.setPointerCapture(e.pointerId);
      svg.classList.add('dragging');
      svg.onpointermove = ev => { const k = Math.max(A, Math.min(A + N - 1, Math.floor(k2(ev.clientX)))); if (k !== state.ym) onPickMonth(k); };
      svg.onpointerup = () => { svg.onpointermove = null; };
      return;
    }
    if (e.target.classList.contains('wh')) {
      const side = +e.target.dataset.e;
      svg.setPointerCapture(e.pointerId);
      svg.onpointermove = ev => {
        const k = Math.round(k2(ev.clientX));
        if (side === 0) state.win[0] = Math.max(A, Math.min(state.win[1] - 5, k));
        else state.win[1] = Math.min(A + N - 1, Math.max(state.win[0] + 5, k - 1));
        drawTimeline();
      };
      svg.onpointerup = () => { svg.onpointermove = null; };
      return;
    }
    if (e.target.id === 'wf') {
      const k0 = k2(e.clientX), w0 = state.win.slice();
      svg.setPointerCapture(e.pointerId);
      svg.onpointermove = ev => { const dk = Math.round(k2(ev.clientX) - k0), n = w0[1] - w0[0]; let a = Math.max(A, Math.min(A + N - 1 - n, w0[0] + dk)); state.win = [a, a + n]; drawTimeline(); };
      svg.onpointerup = () => { svg.onpointermove = null; };
      return;
    }
    const onMarker = e.target.classList.contains('mk');
    if (onMarker || y > 66) {
      const Wn = state.win[1] - state.win[0] + 1;
      const pick = ev => { const k = Math.max(state.win[0], Math.min(state.win[1], state.win[0] + Math.floor((ev.clientX - r.left - L) / w * Wn))); if (k !== state.ym) onPickMonth(k); };
      if (!onMarker) pick(e); // pressing the marker itself waits for movement
      svg.setPointerCapture(e.pointerId);
      svg.classList.add('dragging');
      svg.onpointermove = pick;
      svg.onpointerup = () => { svg.onpointermove = null; };
    }
  });
}
