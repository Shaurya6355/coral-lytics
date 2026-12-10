# E1: Precomputed daily temperature (handover spec)

Goal from the team's design doc (`handover-v5/DESIGN_CHANGES.md`, E1): the temperature chart in the site panel appears almost instantly. The team picked option A (precompute everything) with option B (the live call and hover prefetch that exist now) kept as the fallback.

This lifts the v5 rule "E1 on hold, do not change `src/noaa.js`". Every other v5 rule still applies.

## 0. Rules

1. Stay on the `GrantSchumacher` branch. Commit after each step. Do not push, merge or touch `main` until the user says yes. Pushing to `main` deploys the site.
2. Never use or show a bleaching percentage. This change touches temperature only. Do not change bleaching classes, colours, or any page layout.
3. The chart must look exactly as it does now. Only where its numbers come from changes.
4. Be polite to NOAA's server: at most 4 requests at a time, retries with back-off, and a resumable cache so nothing is downloaded twice.
5. Text on the site: short sentences, no em dashes.
6. If a check fails, or the spec and the code disagree, stop and ask.

## 1. What happens now

- `src/panel.js` `loadChart()` (about line 96) calls `dailyAnomaly(lat, lon, survey date − 30 days, survey date + 30 days)` in `src/noaa.js`. That is a live request to PacIOOS ERDDAP, dataset `dhw_5km`, variable `CRW_SSTANOMALY`. A cold request can take over 15 seconds.
- While it waits, the panel shows the coral loading animation (v5 E2). On failure or an empty answer it shows "Daily temperature couldn't load. The values below are from the survey data."
- Cane Bay, 15 Oct 2005 is drawn from the local file `public/data/event_cane_bay_2005.json`. Leave that path as it is.
- `prefetchDaily()` (about line 125) warms the live cache on hover.
- The monthly temperature layer on the region map (`monthAnomaly()` in `src/noaa.js`, used by `src/map.js`) is also live. **It is out of scope.** Leave it live and unchanged.

## 2. Size of the job (measured on the current `public/data/samples.json`)

| Count | Value |
| --- | --- |
| Site and date pairs (what the panel can show) | 17,226 |
| Sites | 10,959 |
| Distinct NOAA grid cells (0.05°) | 3,730 |
| Requests if windows that overlap in the same cell are merged | 9,367 |
| Days fetched | about 623,000 |
| Survey dates | 15 Jan 1998 to 15 Aug 2020 (all after NOAA's start on 25 Mar 1985) |
| Regions | 112 (111 plus Unassigned). Largest: id 5, 3,283 pairs |

Many sites share a 0.05° cell, so the script fetches per cell, not per site. This cuts the requests by about half.

## 3. Build steps

### Step 1. The download script

Create `scripts/fetch_noaa_daily.py`. Python 3 standard library only (`urllib`, `json`, `concurrent.futures`, `pathlib`, `datetime`, `time`).

**Input:** `public/data/samples.json`, not the raw CSV. This keeps the files in step with what the app shows. Use `sites.id`, `sites.lat`, `sites.lon`, `sites.region`, `samples.site` (an index into `sites`) and `samples.date` (an integer, `YYYYMMDD`).

**Plan the requests:**

1. Build the set of unique `(site index, date)` pairs.
2. Snap each site to its NOAA cell exactly as `src/noaa.js` does: `snap(v) = round((v - 0.025) / 0.05) * 0.05 + 0.025`, formatted to 3 decimals. Use the same function for lat and lon.
3. For each cell, sort its dates. Each date needs the window date − 30 to date + 30 (61 days). Merge windows that overlap or touch into one range.
4. One request per merged range:
   `https://pae-paha.pacioos.hawaii.edu/erddap/griddap/dhw_5km.csv?CRW_SSTANOMALY[(START T12:00:00Z):1:(END T12:00:00Z)][(LAT):1:(LAT)][(LON):1:(LON)]`
   This is the same URL shape as `dailyAnomaly()`. The CSV has two header lines. Columns: `time, latitude, longitude, CRW_SSTANOMALY`.

**Fetch:**

- At most 4 requests at a time. Timeout 90 s. On a timeout or a 5xx answer, retry up to 4 times, waiting 5, 15, 45, then 120 s.
- Cache each raw answer to `data-raw/noaa_cache/<lat>_<lon>_<START>_<END>.csv` (`data-raw/` is git-ignored). Skip any request whose cache file exists. A rerun after a crash continues where it stopped.
- A 404 whose body says "Your query produced no matching results" means NOAA has no data there (usually a cell on land). Cache it as an empty file and treat it as "no data". Any other failure after retries is "failed". Do not cache failures.
- Print progress every 100 requests: done, total, failed, and an estimated time left.

**Build the output:** one file per region, `public/data/noaa/r<regionId>.json`:

```json
{
  "v": 1,
  "src": "NOAA Coral Reef Watch v3.1 CRW_SSTANOMALY, via PacIOOS ERDDAP dhw_5km",
  "made": "2026-12-08",
  "d": {
    "<siteId>_<YYYYMMDD>": [12, 15, null, 18, ...],
    "<siteId>_<YYYYMMDD>": null
  }
}
```

- Key: the site's `id` (from `sites.id`, not its index) and the survey date, joined by `_`.
- Value: exactly 61 numbers, one per day from survey date − 30 to survey date + 30. Each is the anomaly × 100, rounded to an integer. A missing or NaN day is `null`.
- `null` instead of an array means NOAA has no data for that pair, or all 61 days are missing.
- A pair whose request failed is **left out**. The app then falls back to the live call.
- Write compact JSON (no spaces). Use `ensure_ascii=True`.

At the end, print a summary: pairs written, pairs with no data, pairs failed, file count, total size and the largest file.

**Checks inside the script** (run with a `--check N` option, default 25): pick N random written pairs. Fetch each live with the exact `dailyAnomaly()` URL (its own ±30-day window). Assert every non-missing day matches the stored value to ±0.01 °C. Print pass or fail.

**Commands:**

```bash
python3 scripts/fetch_noaa_daily.py --dry-run
```

Prints the request plan (pairs, cells, requests, days). It must match the table in section 2. It fetches nothing.

```bash
python3 scripts/fetch_noaa_daily.py
```

The full run. It takes several hours. Start it in the background with output to `data-raw/noaa_fetch.log`. Do not poll it in a tight loop.

Done when:
- `--dry-run` shows 17,226 pairs, 3,730 cells and 9,367 requests.
- A trial run with `--limit 20` (only the first 20 requests) writes files, and `--check 5` passes on them.

Commit: `E1: script to precompute daily NOAA temperature`.

> **If network requests to NOAA are blocked in your environment,** stop. Give the user the exact command above to run in their own terminal, and wait until they say it has finished.

### Step 2. Run it and commit the files

- Run the full script. When it finishes, rerun it once. The rerun should only retry failures.
- Run `--check 25`. It must pass.
- Record the summary numbers in `NOTES.md`.

Done when:
- 112 files exist in `public/data/noaa/`.
- Failed pairs are under 1% of 17,226. If there are more, stop and ask.
- Total size is under about 8 MB, and the largest file is under about 1.5 MB. If either is bigger, stop and ask before committing.
- `--check 25` passes.

Commit the files: `E1: precomputed daily temperature for every survey`.

### Step 3. Use the files in the app

**`src/noaa.js`:** add

```js
const regionFiles = new Map(); // regionId -> Promise<object|null>
export function loadRegionDaily(regionId) {
  if (!regionFiles.has(regionId)) {
    const p = fetch(`./data/noaa/r${regionId}.json`)
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
    regionFiles.set(regionId, p);
  }
  return regionFiles.get(regionId);
}
// Returns: an array of {date, ssta_c} (same shape as dailyAnomaly), [] when NOAA
// has no data for this pair, or undefined when the pair is not in the file.
export async function storedDaily(regionId, siteId, surveyISO) {
  const f = await loadRegionDaily(regionId);
  if (!f) return undefined;
  const key = `${siteId}_${surveyISO.replaceAll('-', '')}`;
  if (!(key in f.d)) return undefined;
  const v = f.d[key];
  if (v === null) return [];
  const t0 = Date.parse(surveyISO + 'T12:00:00Z') - 30 * 86400000;
  return v.flatMap((x, i) => (x === null ? [] : [{ date: new Date(t0 + i * 86400000).toISOString().slice(0, 10), ssta_c: x / 100 }]));
}
```

This uses the same relative `./data/` path as `src/data.js` `loadAll`, so it works on GitHub Pages under the repo's base path.

**`src/region.js` `selectRegion()`:** call `loadRegionDaily(reg.id)` when a region opens, without awaiting it. The file downloads while the user looks at the map.

**`src/panel.js` `loadChart()`:** keep the Cane Bay and before-1985 branches first, as now. Then:

1. Show the loading coral only if the stored answer is not ready within 150 ms. This stops a flash on fast loads.
2. `const stored = await storedDaily(S.region[selSite], S.id[selSite], surveyISO)`.
3. If `stored` is an array with days, draw `chartSVG(stored, surveyISO)`.
4. If `stored` is `[]`, show the existing failure text at once. Do not call NOAA live.
5. If `stored` is `undefined` (file missing, or pair not in it), use the existing live `dailyAnomaly()` path, unchanged.

Keep the `chartToken` check after every `await`.

**`prefetchDaily()`:** skip the live prefetch when the region file has loaded and contains the pair. Otherwise keep it as it is.

**Citations and text:** the source is already listed (NOAA Coral Reef Watch v3.1). Do not change any text on the page.

Done when (in a browser, dev server):
- Open Hispaniola (region 41). Click five different sites in different months. Each chart appears in under 300 ms. The Network tab shows `r41.json` loaded once and **no** request to `pae-paha.pacioos.hawaii.edu` for these charts. (The monthly layer still calls NOAA. That is expected.)
- Each of those charts looks the same as the live chart for that site. Check at least two by comparing against the v4 behaviour (temporarily rename the region file, reload, click the same site).
- Block `pae-paha.pacioos.hawaii.edu` in dev tools. Stored charts still draw.
- Rename `public/data/noaa/r41.json`, reload, click a site. The coral loader shows, then the live chart. Put the file back.
- Cane Bay, Oct 2005 still matches the v4 check (Site 1 of 2, 7.9 °C-weeks, the same chart).
- A pair stored as `null` shows the failure text with no NOAA request. Find one with the script's summary, or report that none exist.
- `npm run build` succeeds and `dist/data/noaa/` has 112 files.

Commit: `E1: load daily temperature from precomputed files`.

### Step 4. Notes

Update `NOTES.md`:
- E1 is done: the method, file format, summary numbers, how to rerun the script, and that the monthly map layer is still live.
- Rerun the script whenever `samples.json` changes (for example after `prep_v5.py` runs).
- Open questions: anything you could not check.

Commit: `E1: notes`.

## 4. Final report to the user

Short summary: what changed, each "Done when" result, the script's summary numbers, total size added to the site, and open questions.
