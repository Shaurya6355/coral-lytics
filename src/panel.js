// The event page (right panel). SPEC.md section 8. Ported from the mockup's
// openGroup/drawDrawer/chart30, generalised so any site's daily chart loads
// live from NOAA (SPEC.md section 9) instead of only Cane Bay.
import { state } from './state.js';
import { DOTC, CLS, MON, monthSamples, avg, monthLabel, dominantClass } from './data.js';
import { dailyAnomaly, storedDaily, loadRegionDaily, NOAA_START } from './noaa.js';
import { markSelected } from './map.js';
import { tempRange, heatMeter, heatVerdict, heatPlain } from './panelviz.js';
import { VS_NORMAL, NORMAL_DEF } from './words.js';

const $ = s => document.querySelector(s);
let onChangeCb = null;
export function setOnChange(fn) { onChangeCb = fn; }

export function closeDrawer() {
  state.selSite = null; state.selSid = null; state.curList = [];
  markSelected();
  drawEmpty();
  onChangeCb && onChangeCb(null);
}
function drawEmpty() {
  const d = $('#dbody');
  if (d) d.innerHTML = '<div class="empty">Click a survey dot on the map to see its details.</div>';
}

// One list entry per survey (Sample ID) at the clicked dot this month, each with
// its own class and depth. Most severe first, then by Sample ID.
export function openGroup(g, site) {
  const v = state.D.samples, month = monthSamples(state.ym), bySid = new Map();
  for (const i of month) {
    if (!g.sites.includes(v.site[i])) continue;
    // A few Sample IDs repeat across rows in the source: they stay one survey.
    const e = bySid.get(v.sid[i]);
    if (e) e.rows.push(i); else bySid.set(v.sid[i], { sid: v.sid[i], site: v.site[i], rows: [i] });
  }
  const list = [...bySid.values()];
  list.forEach(e => { e.cls = dominantClass(e.rows.map(i => v.cls[i])); });
  list.sort((a, b) => b.cls - a.cls || a.sid - b.sid);
  const k = site != null ? Math.max(0, list.findIndex(e => e.site === site)) : 0;
  state.curList = list;
  drawDrawer(list, k);
}

// Find the group (if any) in the current month's grouping that contains a site id.
export function openSiteById(siteId) {
  const si = state.D.sites.id.indexOf(siteId);
  if (si < 0) return false;
  const g = state.groups.find(g => g.sites.includes(si));
  if (!g) return false;
  openGroup(g, si);
  return true;
}

const common = (tab, arr, idx) => { const s = new Set(idx.map(i => arr[i])); return s.size === 1 ? (tab[[...s][0]] || '') : 'Varies'; };
const sgc = x => { if (x == null) return 'n/a'; const col = x > 0 ? 'var(--warm)' : x < 0 ? 'var(--cool)' : 'var(--ink)'; return `<span style="color:${col}">${x > 0 ? '+' : ''}${x.toFixed(2)} °C</span>`; };

function dateFromInt(d) { const y = Math.floor(d / 10000), m = Math.floor(d / 100) % 100, day = d % 100; return new Date(Date.UTC(y, m - 1, day, 12)); }
const isoOf = dt => dt.toISOString().slice(0, 10);
const addDays = (dt, n) => new Date(dt.getTime() + n * 86400000);

function chartSVG(days, surveyISO) {
  const W = 340, L = 44, Rt = 8, n = days.length, x = i => L + i * (W - L - Rt) / (n - 1), RED = '#BF573A', BLU = '#0C5EBE';
  const an = days.map(p => p.ssta_c), lo = Math.min(0, Math.floor(Math.min(...an))), hi = Math.max(1, Math.ceil(Math.max(...an)));
  const T0 = 16, TH = 110, yT = v => T0 + TH - (v - lo) / (hi - lo) * TH, AX = T0 + TH + 4;
  let sv = days.findIndex(p => p.date === surveyISO);
  const sIdx = sv >= 0 ? sv : Math.floor((n - 1) / 2);
  const xs = x(sIdx);
  const line = an.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + yT(v).toFixed(1)).join('');
  const area = `M${x(0)} ${yT(0)}${an.map((v, i) => 'L' + x(i).toFixed(1) + ' ' + yT(v).toFixed(1)).join('')}L${x(n - 1)} ${yT(0)}Z`;
  let s = `<svg viewBox="0 0 ${W} ${AX + 24}" role="img" aria-label="Daily sea temperature compared with normal, 30 days before and after the survey"><defs><clipPath id="cu"><rect x="${L}" y="${T0 - 4}" width="${W}" height="${yT(0) - T0 + 4}"/></clipPath><clipPath id="cd"><rect x="${L}" y="${yT(0)}" width="${W}" height="${TH}"/></clipPath></defs>`;
  for (let v = lo; v <= hi; v++) s += `<line x1="${L}" x2="${W - Rt}" y1="${yT(v)}" y2="${yT(v)}" stroke="${v === 0 ? '#0A0A0A' : '#E3E8ED'}"/><text x="${L - 5}" y="${yT(v) + 3.5}" font-size="10" fill="#3d4650" text-anchor="end">${v === 0 ? 'normal' : (v > 0 ? '+' : '−') + Math.abs(v)}</text>`;
  s += `<path d="${area}" fill="${RED}" opacity=".3" clip-path="url(#cu)"/><path d="${area}" fill="${BLU}" opacity=".3" clip-path="url(#cd)"/><path d="${line}" fill="none" stroke="#0A0A0A" stroke-width="1.8" stroke-linejoin="round"/>`;
  if (sv >= 0) s += `<line x1="${xs}" x2="${xs}" y1="${T0 - 4}" y2="${AX}" stroke="#0A0A0A" stroke-dasharray="3 3"/><circle cx="${xs}" cy="${yT(an[sv])}" r="4" fill="#0A0A0A"/><text x="${xs + 6}" y="${T0 + 4}" font-size="10" font-weight="700">Survey</text>`;
  const tickIdx = [0, Math.round(sIdx / 2), sIdx, sIdx + Math.round((n - 1 - sIdx) / 2), n - 1];
  tickIdx.forEach((i, j) => {
    const d = days[i].date, day = +d.slice(8, 10), mo = +d.slice(5, 7);
    const lb = `${day} ${MON[mo - 1]}`;
    s += `<line x1="${x(i)}" x2="${x(i)}" y1="${AX}" y2="${AX + 4}" stroke="#5C6670"/><text x="${x(i)}" y="${AX + 16}" font-size="10" fill="#3d4650" text-anchor="${j === 0 ? 'start' : j === 4 ? 'end' : 'middle'}">${lb}</text>`;
  });
  return s + '</svg>';
}
// Loading state, the same shape as the chart so the panel does not jump: a small
// swaying coral with a friendly face.
function loadingChart(hidden = false) {
  return `<div class="loadc${hidden ? ' wait' : ''}"><svg class="coral" viewBox="0 0 60 58" aria-hidden="true">
<path d="M17 57q5-3 5-10v-7q0-8 8-8t8 8v7q0 7 5 10z" fill="#9AA3AC"/>
<g fill="none" stroke="#9AA3AC" stroke-linecap="round" stroke-linejoin="round">
<path d="M27 36C18 32 13 25 12 12M17 25Q10 25 5 19M14 19l5-8" stroke-width="5.5"/>
<path d="M30 34C31 24 27 17 29 6M29 21l8-9M29 15l-6-7" stroke-width="5.5"/>
<path d="M33 36C42 32 47 26 48 13M44 26Q51 26 55 20M47 19l-5-8" stroke-width="5.5"/>
</g>
<circle cx="26" cy="41" r="1.8" fill="#0A0A0A"/><circle cx="34" cy="41" r="1.8" fill="#0A0A0A"/>
<path d="M26 47q4 3.5 8 0" fill="none" stroke="#0A0A0A" stroke-width="1.5" stroke-linecap="round"/>
</svg><div class="cap2">Loading temperature from NOAA…</div></div>`;
}

let chartToken = 0;
async function loadChart(selSite, surveyDateInt) {
  const S = state.D.sites, EV = state.EV, container = () => document.getElementById('chart30');
  const token = ++chartToken;
  const surveyDate = dateFromInt(surveyDateInt), surveyISO = isoOf(surveyDate);
  const isCaneBayEvent = S.id[selSite] === EV.site_id && surveyISO === EV.survey_date;
  if (isCaneBayEvent) {
    if (container()) container().innerHTML = chartSVG(EV.days, EV.survey_date);
    return;
  }
  if (surveyISO < NOAA_START) {
    if (container()) container().innerHTML = `<div class="cap2">No daily satellite data before 1985.</div>`;
    return;
  }
  // Precomputed file first (E1). The loading coral shows only if it takes over 150 ms.
  const loader = setTimeout(() => { if (token === chartToken && container()) container().innerHTML = loadingChart(); }, 150);
  const stored = await storedDaily(S.region[selSite], S.id[selSite], surveyISO);
  clearTimeout(loader);
  if (token !== chartToken) return;
  if (stored && stored.length) {
    if (container()) container().innerHTML = chartSVG(stored, surveyISO);
    return;
  }
  if (stored) { // stored as no data: NOAA has nothing for this survey, so no live call
    if (container()) container().innerHTML = `<div class="cap2">Daily temperature couldn't load. The values below are from the survey data.</div>`;
    return;
  }
  // Not in the file (or no file): the live call, as before.
  if (container()) container().innerHTML = loadingChart();
  const startISO = isoOf(addDays(surveyDate, -30)), endISO = isoOf(addDays(surveyDate, 30));
  try {
    const days = await dailyAnomaly(S.lat[selSite], S.lon[selSite], startISO, endISO);
    if (token !== chartToken) return;
    if (!days.length) throw new Error('empty NOAA response');
    if (container()) container().innerHTML = chartSVG(days, surveyISO);
  } catch (e) {
    if (token !== chartToken) return;
    console.warn('NOAA daily chart failed', e);
    if (container()) container().innerHTML = `<div class="cap2">Daily temperature couldn't load. The values below are from the survey data.</div>`;
  }
}

// Fires a background fetch to warm the NOAA cache for a group's first site,
// so the chart in the panel appears instantly after a click. SPEC.md section 9.
export function prefetchDaily(g) {
  if (!g || !g.sites.length) return;
  const si = g.sites[0], S = state.D.sites;
  const ix = monthSamples(state.ym).filter(i => state.D.samples.site[i] === si);
  if (!ix.length) return;
  const d = dateFromInt(state.D.samples.date[ix[0]]), iso = isoOf(d);
  if (iso < NOAA_START) return;
  if (S.id[si] === state.EV.site_id && iso === state.EV.survey_date) return;
  // Skip the live prefetch when the region's precomputed file has this survey (E1).
  loadRegionDaily(S.region[si]).then(f => {
    if (f && `${S.id[si]}_${iso.replaceAll('-', '')}` in f.d) return;
    dailyAnomaly(S.lat[si], S.lon[si], isoOf(addDays(d, -30)), isoOf(addDays(d, 30))).catch(() => {});
  });
}

// Copies the source's citation with its DOI (or its URL when it has no DOI),
// then says so on the button for 2 seconds.
let copyTimer = null;
async function copyCitation(btn, sc) {
  const text = [sc.citation, sc.doi || sc.url].filter(Boolean).join(' ').trim();
  let msg = 'Citation copied';
  try { await navigator.clipboard.writeText(text); } catch { msg = 'Copy failed'; }
  clearTimeout(copyTimer);
  btn.textContent = msg;
  copyTimer = setTimeout(() => { btn.textContent = 'Copy citation'; }, 2000);
}

// A survey's name. A site with no name in the data is named by its data source
// (underscores shown as spaces) and the survey's Sample ID, e.g. "Reef Check #10323886".
// Named sites get the Sample ID in brackets after the name.
function surveyLabel(e) {
  const v = state.D.samples, name = state.D.sites.name[e.site];
  if (name) return { name, sid: String(e.sid) };
  return { name: `${state.D.sources[v.src[e.rows[0]]].replace(/_/g, ' ')} #${e.sid}`, sid: '' };
}
const labelText = l => l.sid ? `${l.name} (${l.sid})` : l.name;
const fmtDepth = d => d == null ? null : d.toFixed(d % 1 ? 1 : 0) + ' m';

function drawDrawer(list, k) {
  const v = state.D.samples, T = state.DT, cur = list[k], selSite = cur.site, sample = cur.rows, c = cur.cls;
  state.selSite = selSite; state.selSid = cur.sid;
  const srcCode = state.D.sources[v.src[sample[0]]], sc = state.SRC.survey_sources.find(x => x.code === srcCode) || { label: srcCode };
  const n = list.length, depth = avg(sample.map(i => v.depth[i]));
  // Hard rule: never show a bleaching percentage anywhere. A handful of the source
  // dataset's free-text bleaching comments are themselves a restatement of the
  // percent code (e.g. "Bleaching percent averaged from code: 25-50% Reef Area
  // Bleached"), so any comment containing "%" is dropped rather than shown.
  const comments = [...new Set(sample.map(i => T.comT[T.com[i]]).filter(Boolean).filter(c => !/%/.test(c)))].slice(0, 2);
  const arrL = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2L4 7l5 5"/></svg>';
  const arrR = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 2l5 5-5 5"/></svg>';
  const tur = avg(sample.map(i => T.tur[i]));
  const ssta = avg(sample.map(i => v.ssta[i])), dhw = avg(sample.map(i => v.dhw[i]));
  const alert = dhw == null ? '' : heatVerdict(dhw);
  const opt = list.map((e, q) => { const dp = fmtDepth(avg(e.rows.map(i => v.depth[i]))); return `<li role="option" aria-selected="${q === k}" data-q="${q}" class="${q === k ? 'cur' : ''}"><i class="dot" style="background:${DOTC[e.cls]}"></i><span>${labelText(surveyLabel(e))}<span class="lmeta">${CLS[e.cls]}${dp ? `, ${dp}` : ''}</span></span></li>`; }).join('');

  let h = `<div class="pn"><button class="nbtn" id="kprev" aria-label="Previous survey" ${n > 1 ? '' : 'disabled'}>${arrL}</button><div class="dd"><button id="ddb" class="ddb" aria-haspopup="listbox" aria-expanded="false" ${n > 1 ? '' : 'disabled'}>${n > 1 ? `Survey ${k + 1} of ${n}` : '1 survey at this location'}<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4l4 4 4-4"/></svg></button><ul id="ddl" class="ddl" role="listbox" aria-label="Surveys at this location" hidden>${opt}</ul></div><button class="nbtn" id="knext" aria-label="Next survey" ${n > 1 ? '' : 'disabled'}>${arrR}</button></div>`;
  const lab = surveyLabel(cur);
  h += `<h2>${lab.name}${lab.sid ? ` <small>(${lab.sid})</small>` : ''}</h2><div class="sev"><i class="dot" style="background:${DOTC[c]}"></i>${CLS[c]}</div><div class="sub">${monthLabel(state.ym)}</div>`;
  h += `<div class="sec"><h3>${VS_NORMAL}</h3><div class="h3s">Daily, in °C, a month either side of the survey</div><div id="chart30">${loadingChart(true)}</div><div class="cap2">${NORMAL_DEF}</div>`;
  // The three temperature numbers share one scale, so they share one chart;
  // heat stress is a meter against NOAA's alert levels (src/panelviz.js).
  // If a value is missing, the old table row is shown instead.
  const smax = avg(sample.map(i => T.smax[i])), smin = avg(sample.map(i => T.smin[i]));
  const range = tempRange(smin, ssta, smax), meter = heatMeter(dhw);
  h += range ? `<section class="pvbox"><h4 class="pvh">This survey vs the record here<span class="info" tabindex="0" aria-label="About the coldest and warmest weeks" aria-describedby="rngpop">i<span class="pop" id="rngpop" role="tooltip"><b>Same measure, longer view</b>The middle mark is the average: the usual sea temperature here for that time of year, worked out across every year from 1982 to 2019. The two ends are the coldest and warmest single weeks at this spot in that period.</span></span></h4>${range}</section>`
    : `<table class="kt"><tr><td>This survey</td><td>${sgc(ssta)}</td></tr><tr><td>Warmest week on record here</td><td>${sgc(smax)}</td></tr><tr><td>Coldest week on record here</td><td>${sgc(smin)}</td></tr></table>`;
  h += meter ? `<section class="pvbox"><h4 class="pvh">Heat stress<span class="info" tabindex="0" aria-label="About heat stress" aria-describedby="dhwpop">i<span class="pop" id="dhwpop" role="tooltip"><b>A different measure</b>Heat stress is not compared with normal. It only counts water at least 1 °C hotter than the usual summer high (the warmest month of the year here). It adds that heat up over the 12 weeks before the survey. 1 week at 1 °C above the summer high adds 1. NOAA expects bleaching from 4 and severe bleaching from 8.</span></span></h4><div class="hv"><span class="vd">${heatVerdict(dhw)}</span><span class="hn"><b>${dhw.toFixed(1)}</b> °C-weeks</span></div><p class="hplain">${heatPlain(dhw)}</p>${meter}</section>`
    : `<table class="kt"><tr><td>Heat stress</td><td>n/a</td></tr></table>${alert ? `<div class="cap2">${alert}.</div>` : ''}`;
  h += `<details class="how"><summary>How are these measured?</summary><div class="cap2">Both temperature charts compare the sea with normal. The daily chart and the map use NOAA Coral Reef Watch. The record highs and lows, and heat stress, come with the survey data (NOAA CoRTAD). The two sources work out normal from slightly different years, so a value can differ by a little.</div></details></div>`;
  h += `<div class="dh">Details</div><dl class="dl"><dt>Exposure:</dt><dd>${common(T.expT, T.exp, sample) || 'Not recorded'}</dd><dt>Depth:</dt><dd>${fmtDepth(depth) || 'Not recorded'}</dd><dt class="tip">Turbidity:<span class="info" tabindex="0" aria-label="About turbidity" aria-describedby="turpop">i<span class="pop" id="turpop" role="tooltip">How fast light fades as it goes down into the water. Higher means murkier water. It is measured for blue-green light (Kd490, in m⁻¹). It uses a 100 km buffer around the site.</span></span></dt><dd>${tur == null ? 'Not recorded' : `${tur.toFixed(3)} m⁻¹`}</dd><dt>Bleaching comments:</dt><dd>${comments.length ? comments.join('; ') : 'None recorded'}</dd></dl>`;
  h += `<div class="sec"><div class="sub">Survey source: ${sc.label}</div><div class="srcrow"><span class="chip">reported values</span><button class="btn" id="copyc" aria-live="polite">Copy citation</button></div></div>`;
  $('#dbody').innerHTML = h;

  {
    const dd = $('#ddb'), dl = $('#ddl');
    document.onclick = () => { dl.hidden = true; dd.setAttribute('aria-expanded', false); };
    dd.onclick = e => { e.stopPropagation(); const o = dl.hidden; dl.hidden = !o; dd.setAttribute('aria-expanded', o); };
    dl.querySelectorAll('li').forEach(li => li.onclick = () => drawDrawer(list, +li.dataset.q));
  }
  $('#kprev').onclick = () => drawDrawer(list, (k - 1 + n) % n);
  $('#knext').onclick = () => drawDrawer(list, (k + 1) % n);
  $('#copyc').onclick = e => copyCitation(e.currentTarget, sc);

  state.selYM = state.ym;
  markSelected();
  loadChart(selSite, v.date[sample[0]]);
  onChangeCb && onChangeCb(selSite);
}
