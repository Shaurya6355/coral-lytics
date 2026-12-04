# Coral-lytics v4 build spec

Read this whole file before you change any code. It replaces every older handover in the repo (for example `BUILD_HANDOVER.md`, any v1 or v2 plan, the old mockups). Where they disagree, this file wins.

## 0. Rules

1. **Source of truth, in this order:**
   1. This spec.
   2. The working reference page `handover-v4/reference/final-mockup/index.html`.
   3. The screenshots in `handover-v4/reference/screenshots/final/`.
   4. `handover-v4/DESIGN_HISTORY.md`, which explains why each decision was made.
2. **Never show a bleaching percentage.** Not in text, tooltips, axes, tables, CSV previews or alt text. Surveys record bleaching in different ways, so only four classes are valid: None, Mild, Moderate, Severe. Percentages may be used internally to derive the class, and nowhere else. `event_cane_bay_2005.json` contains `pct_bleached`; never display it.
3. **Do not redesign.** Match the reference page's layout, colours, sizes and wording. If something is missing, pick the closest existing pattern and write it down in `NOTES.md`.
4. **Git.** Work on a new branch `v4-redesign`. Commit after each build step. Do not push to `main`, force-push, or deploy without asking the user first.
5. **Writing on the site:** short sentences, one idea each, no em dashes.
6. **Test after every step** in a headless browser and look at the screenshot. For WebGL in headless Chrome use `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --no-sandbox`.

## 1. Scope

The site now has **one visualization**: a global landing map that leads into an eco-region map with a survey event panel and a timeline.

In scope:
- Page 1, landing (global view).
- Page 2, eco-region view: region card, temperature card, legend, map with survey dots, right-hand event page, bottom timeline.
- "Learn More" section under the landing map, with placeholder chapters.
- Live NOAA data for the daily chart (every site) and the monthly temperature layer (every region and month).
- Citations / sources dialog, reachable from the page.

Out of scope for now. Remove them from the UI, or hide them behind the "Learn More" placeholders. Keep the code in the git history only.
- The old story chapters as full pages, the gallery, coral detail pages.
- The old survey drawer with percentages, "Later surveys here", recovery wording.
- Region CSV download (later).

## 2. What is in `handover-v4/`

| Path | What |
|---|---|
| `SPEC.md` | This file. |
| `DESIGN_HISTORY.md` | Final design, version history, reasons for changes, known gaps. |
| `reference/final-mockup/index.html` | The approved design as one working HTML file with real data. Run it with `npx serve handover-v4/reference/final-mockup` (or `python3 -m http.server` in that folder). It is a prototype, not production code. Port its behaviour; do not ship it as is. |
| `reference/final-mockup/data/*.json` | Prepared data. Copy these into the app's static data folder (for Vite: `public/data/`). |
| `reference/final-mockup/maplibre-gl*` | MapLibre v5 CSP build used by the prototype. In production install `maplibre-gl@5` from npm instead. |
| `reference/screenshots/final/` | Approved screens at 1440 wide. `L1` landing, `L2` landing scrolled, `R1` region page with Cane Bay open, `R3` the site dropdown open. Files ending `_g` are the optional glass style. |
| `reference/screenshots/rejected/` | A "Did it recover?" tab. Rejected. Do not build it. |
| `scripts/prep_v4.py` | Regenerates the data. `python scripts/prep_v4.py data-raw/global_bleaching_environmental.csv public/data`. Needs pandas and numpy. |

Useful prototype test hooks (dev only): `window.APP.selectRegion(42, 2005*12+9, 0)` opens Hispaniola at Oct 2005. `APP.openSite(8554)` opens Cane Bay. `APP.goGlobal()` returns to the landing view.

## 3. Architecture

- First, inspect the repo. It is probably a Vite + plain JS app (from the older handover). Keep that stack: Vite, ES modules, MapLibre GL JS v5, no React, no Tailwind, no UI kit. If the repo uses something else, keep what is there and port into it.
- Split the prototype's single script into modules. Suggested:
  - `src/data.js`: load JSON with progress, build indexes (`by` region → sample indexes), helpers `monthSamples(regionId, ym)`, `classOf(meanPb)`.
  - `src/map.js`: map setup, land layer, ocean labels, bubbles, survey groups.
  - `src/global.js`: landing view and year play bar.
  - `src/region.js`: region view, temperature layer, legend.
  - `src/panel.js`: event page.
  - `src/timeline.js`: bottom timeline.
  - `src/noaa.js`: live NOAA requests (section 9).
  - `src/styles/*.css`: tokens and components.
- Single page with a mode class on `.app`: `global` or `region`. Elements marked `.glob-only` and `.reg-only` toggle with it.
- Hash routing so views can be shared: `#/` landing, `#/region/<slug>/<YYYY-MM>`, `#/region/<slug>/<YYYY-MM>/site/<siteId>`. Update with `history.replaceState`.
- Map: no basemap tiles. White background, Natural Earth land from `land10.json` filled `#E9E2CF`, ocean labels as DOM markers. Natural Earth is public domain. Credit it in Citations.
- Font: Inter Tight (400, 500, 600, 700).
- Remove the `window.APP` test hooks from production builds (keep them only when `import.meta.env.DEV`).
- The liquid glass style (`?glass=1`) was a trial. Keep it only behind that query flag, or drop it. Solid is the default.

## 4. Design tokens

```css
:root{
  --ink:#0A0A0A; --mut:#5C6670; --hair:#D9DEE3; --band:#ECF0F4; --white:#FFFFFF;
  --land:#E9E2CF;
  /* survey class colours, grey to black: None, Mild, Moderate, Severe */
  --c0:#D9DEE3; --c1:#9AA3AC; --c2:#5C6670; --c3:#0A0A0A;
  /* temperature text in the panel */
  --warm:#A52125; --cool:#0C5EBE;
  /* chart fills */
  --warm-fill:#BF573A; --cool-fill:#0C5EBE;
}
```
Temperature scale for the map layer and timeline cells: cmocean "balance", −3 to +3 °C in 0.5 steps.
```js
const BAL=["#181C43","#293888","#0C5EBE","#3888BA","#75AABE","#B6C9CF","#F1ECEB","#DFBBB0","#D08B73","#BF573A","#A52125","#730E27","#3C0912"];
const balance=v=>BAL[Math.max(0,Math.min(12,Math.round(v*2)+6))];
```
Class bins (internal only, never displayed): None = 0, Mild = above 0 to 10, Moderate = above 10 to 50, Severe = above 50 (mean of the samples).

## 5. Data (`public/data/`)

| File | Shape |
|---|---|
| `samples.json` | `{sites:{id,lat,lon,name,place,country,region,cg}, samples:{site,date,pb,cls,src,imp,depth,ssta,dhw}, sources:[codes]}`. Columnar arrays. `samples.site` indexes `sites`. `sites.region` indexes `regions.json`. `date` is `YYYYMMDD`. `imp` = date imputed to the 15th (Donner, Safaie, Setiawan). `ssta` and `dhw` are CoRTAD v6 values from the database. Only samples with a bleaching value are kept. Reef Check substrate pairs are collapsed. |
| `details.json` | Aligned to the sample order: `{expT,exp,subT,sub,comT,com,smin,smax}`. `exp`, `sub`, `com` index the lookup tables `expT`, `subT`, `comT`. `smax`, `smin` are CoRTAD `SSTA_Maximum` and `SSTA_Minimum`. |
| `regions.json` | Array of 114 regions: `{id,name,slug,realm,ocean,countries,surveys,sites,first,last,bbox,lon360,center,yearly,monthly}`. `yearly` = `[year, surveys, severeCount, meanPb]` (meanPb is for deriving the class only). `monthly` = `[year, month, surveys, meanSSTA]`. |
| `world_years.json` | `{year: [[lon, lat, class], ...]}` one entry per site per year. |
| `sources.json` | `{database, environment, survey_sources:[{code,label,citation,doi,url,surveys}]}`. |
| `land10.json` | Natural Earth 10m land GeoJSON. |
| `region_hispaniola_2005_ssta.json` | Local NOAA monthly anomaly grid for the demo region and year. Offline fallback. |
| `event_cane_bay_2005.json` | Local NOAA daily trace for Cane Bay, 15 Oct 2005 (61 days: `date, dhw, sst_c, ssta_c`). Offline fallback. |

If the repo already has older data files (`surveys.json`, `explore.json`, `story.json`, `reef.json`, …) remove them from the build once nothing imports them.

## 6. Page 1: landing (global view)

Match `L1_landing_s.png` and `L2_landing_scroll.png`.
- Top bar: "Coral-lytics" wordmark.
- Card top left: "Global Coral Bleaching" with the eco-region search box. Search filters by region name, country or realm. Arrow keys, Enter, Escape. `/` focuses it.
- Top right: "Severity Aggregation" legend (None, Mild, Moderate, Severe dots). No percent ranges.
- World map with one bubble per eco-region for the selected year. Number inside = surveys in that region that year. Fill = class of the region's average for that year. Click a bubble to open page 2 for that region at its busiest month of that year.
- Bottom play bar: play button and a year histogram (1985 to 2019). Bar height = surveys that year. Dark part = severe share. Click or drag to choose a year. Play steps one year at a time.
- "Learn More" button scrolls to the chapters below the map (placeholders for now, keep the headings from the reference).

## 7. Page 2: eco-region view

Match `R1_region_s.png`.
- Region card top left: region name, "N sites, N surveys, first - last", "Back to Global View".
- Temperature card: "Temperature vs normal", info icon, on/off switch, balance scale −3 °C, normal, +3 °C.
- "Coral bleached" legend card: four classes, the grouped-dot explanation ("Nearby sites grouped. Colour shows the worst."), and the "Show all surveys for this eco-region" checkbox.
- Map: monthly temperature anomaly cells under the land, survey dots on top (grouped when close; number = sites in the group; colour = worst class). Status pill "Showing Oct 2005". Zoom +/−, "Region" button.
- Click a dot or group: open the event page for that group.
- Bottom timeline: **approved, port it exactly from the reference.** "All years" overview with a draggable frame, "Temp. vs normal at survey sites" row of balance cells, "Surveys per month" bars, year axis, month marker.

## 8. Event page (right panel)

Match `R1_region_s.png` and `R3_dropdown_s.png`. Right-docked, about 390 px wide, scrolls if needed. Top to bottom:

1. **Site switcher.** Prev arrow, a closed dropdown button "Site k of n" with a chevron, next arrow. The sites are the ones in the clicked group, sorted worst class first. The open list shows at most 3 rows (36 px each) and scrolls beyond that. Each row: class dot and site name. Current site highlighted. Click outside closes it. With one site: "1 site at this location", controls disabled.
2. **Title:** site name, uppercase, 32 px, 700. The largest text in the panel. "Unnamed site" if none.
3. **Severity:** class word with a 16 px class dot, 22 px, 700. Second largest text. Never larger than the title.
4. **Date:** "Oct 2005" (month and year).
5. **Section "Sea temperature vs normal".** One line chart, 30 days before to 30 days after the survey date. Y axis in whole °C with "+" signs. Zero line in ink. Area above zero filled `--warm-fill` at 30%, below zero `--cool-fill` at 30%. Line in ink. Dashed vertical line and dot at the survey date, labelled "Survey". Five date ticks at start, about 1/4, survey date, about 3/4, end. Compute ticks from the actual dates; the prototype hard-codes them for Cane Bay.
   Caption: "Normal is NOAA's long-term average temperature for each calendar month at this spot (baseline 1985 to 1990 and 1993), estimated for each day from the monthly averages."
6. **Four rows**, value right-aligned. Temperatures are red when above 0, blue when below 0, ink at 0, formatted `+0.80 °C`:
   - "This survey month vs normal": mean `samples.ssta` for that site's samples that month.
   - "Warmest week on record here": mean `details.smax`.
   - "Coldest week on record here": mean `details.smin`.
   - "Heat stress": mean `samples.dhw`, `7.9 °C-weeks`, ink.
   - Under the rows: "Severe bleaching likely (NOAA)." if ≥ 8, "Bleaching likely (NOAA)." if ≥ 4, else "Below NOAA bleaching alert levels."
7. **"How are these measured?"** collapsed `<details>`: "The three temperature rows come from the survey dataset (NOAA CoRTAD). Each one is a weekly sea temperature minus that spot's weekly normal. Records cover 1982 to 2019. The chart above uses NOAA Coral Reef Watch daily data, so its normal is slightly different."
8. **Details** (heading with a rule): Exposure, Depth (m), Substrate name, Bleaching comments. Use the shared value or "Varies"; "Not recorded" / "None recorded" when empty.
9. **Bottom:** "Survey source: <label>", a "reported values" chip, and a "Copy citation" button (citation plus DOI from `sources.json`).

Not in the panel: latitude and longitude, any percentage, a percent gauge, a heat stress chart, a regional comparison, "This site over time", a recovery verdict.

## 9. Live NOAA (`src/noaa.js`)

PacIOOS ERDDAP, dataset `dhw_5km`, CORS allowed. Latitude runs north to south on this server. No data before 25 March 1985.

```js
const BASE='https://pae-paha.pacioos.hawaii.edu/erddap/griddap/dhw_5km.csv';
const snap=v=>(Math.round((v-0.025)/0.05)*0.05+0.025).toFixed(3);
const cache=new Map();
function get(url){if(cache.has(url))return cache.get(url);const p=fetch(url).then(r=>{if(!r.ok)throw new Error('NOAA '+r.status);return r.text();});cache.set(url,p);p.catch(()=>cache.delete(url));return p;}
// Daily anomaly for one site. The panel chart needs only CRW_SSTANOMALY.
export async function dailyAnomaly(lat,lon,startISO,endISO){
  const sel=`[(${startISO}T12:00:00Z):1:(${endISO}T12:00:00Z)][(${snap(lat)}):1:(${snap(lat)})][(${snap(lon)}):1:(${snap(lon)})]`;
  const txt=await get(`${BASE}?CRW_SSTANOMALY${sel}`);
  return txt.trim().split('\n').slice(2).map(l=>{const p=l.split(',');return {date:p[0].slice(0,10),ssta_c:+p[3]};}).filter(d=>isFinite(d.ssta_c));
}
// Monthly mean anomaly for a box, 0.25 degree cells. Returns [[lon,lat,anomaly],...]
export async function monthAnomaly([w,s,e,n],year,month){
  const last=new Date(Date.UTC(year,month,0)).getUTCDate(),mm=String(month).padStart(2,'0');
  const q=`CRW_SSTANOMALY[(${year}-${mm}-01T12:00:00Z):7:(${year}-${mm}-${last}T12:00:00Z)][(${snap(n)}):5:(${snap(s)})][(${snap(w)}):5:(${snap(e)})]`;
  const txt=await get(`${BASE}?${q}`);const sum=new Map();
  for(const l of txt.trim().split('\n').slice(2)){const p=l.split(','),v=+p[3];if(!isFinite(v))continue;const k=p[2]+','+p[1];const o=sum.get(k)||{s:0,n:0};o.s+=v;o.n++;sum.set(k,o);}
  return [...sum].map(([k,o])=>{const [lo,la]=k.split(',').map(Number);return [lo,la,o.s/o.n];});
}
```
- Request only the variable you need. Measured: a cold 3-variable request took about 17 s, a 1-variable request 0.5 to 1.6 s.
- Daily chart: use the site's lat and lon and the sample date ±30 days. While loading, show a chart-sized skeleton with "Loading daily temperature from NOAA…". On failure: "Daily temperature could not load. The values below are from the survey data." Keep the four rows visible either way. Before 25 March 1985: "No daily satellite data before 1985."
- Cane Bay 15 Oct 2005 and Hispaniola 2005 use the local files, with no request.
- Monthly layer: debounce month changes 400 ms; keep the previous cells while loading; prefetch next and previous month. Boxes wider than 30 degrees use stride 10 instead of 5. Regions with `lon360` true (date line) need two requests.
- Prefetch the daily trace when the user hovers a dot for 300 ms.

## 10. Citations

A "Citations" link in the top bar opens a dialog listing: the Global Coral-Bleaching Database (van Woesik and Kratochwill 2022, Scientific Data, CC BY 4.0), each survey source from `sources.json`, NOAA Coral Reef Watch v3.1 (Skirving et al. 2020), CoRTAD v6, cmocean (Thyng et al. 2016), Natural Earth.

## 11. Build steps

Finish each "Done when" before moving on.

1. **Read and run.** Read this spec, `DESIGN_HISTORY.md`, and the repo. Run the reference page and click through it. Write a short plan in `NOTES.md`: what to keep, what to delete, what to port.
   Done when: you have opened Hispaniola Oct 2005 and Cane Bay in the reference.
2. **Branch, data and cleanup.** Create `v4-redesign`. Copy the data into `public/data/`. Add `scripts/prep_v4.py`. Remove routes, pages and files that are out of scope (section 1).
   Done when: the app builds and loads all eight JSON files.
3. **Tokens, layout, map shell.** Mode switch, top bar, land layer, ocean labels.
4. **Page 1.** Search, legend, bubbles, play bar, Learn More.
   Done when: it matches `L1_landing_s.png`. Clicking the Hispaniola bubble in 2005 opens page 2.
5. **Page 2 map and cards.** Region card, temperature card and layer (local file for Hispaniola 2005), legend, grouped survey dots.
   Done when: Hispaniola reads "838 sites, 1,913 surveys, 1987 - 2019".
6. **Timeline.** Port it as is.
7. **Event page.** Everything in section 8, using the local Cane Bay trace.
   Done when: Cane Bay, Oct 2005 shows "Site 1 of 2" (the other site is Salt River), "CANE BAY", "Severe", "Oct 2005", +0.80 °C (red), +3.38 °C (red), −3.01 °C (blue), 7.9 °C-weeks, "Bleaching likely (NOAA).", source Donner et al. 2017. It matches `R1_region_s.png` and `R3_dropdown_s.png`. No "%" appears anywhere on the page.
8. **Live NOAA.** Daily chart for any site and month, monthly layer for any region, with loading and error states.
   Done when: a non-Cane-Bay site in another region and year draws its chart from NOAA, and the layer loads for that month.
9. **Routing, citations, accessibility.** Hash routes, Citations dialog, keyboard access, visible focus, `role="listbox"` dropdown, `aria-label` on charts.
10. **Polish and checks.** 1280, 1440 and 1920 wide. Run a text search over the built `dist/` for "%" next to bleaching words and for "Percent". Remove dev hooks.
11. **Deploy (ask first).** Use the repo's existing setup (for example GitHub Pages via Actions). Do not push or deploy until the user says yes.

## 12. Known gaps to handle or note

- Landing bubbles overlap in East Asia. Shrink them by zoom or merge overlapping ones; note what you chose.
- The bubble meaning (number = surveys that year, colour = average class) is assumed from the sketch. Keep it, and list it in `NOTES.md` for the team to confirm.
- The meaning of `SSTA_Minimum` is assumed to mirror the documented `SSTA_Maximum` (all-time weekly extreme at the spot). Note it for the team.
- Imputed dates (`imp`): the panel shows only month and year, so no change is needed. Do not show a day for those samples anywhere.
