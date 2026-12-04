# v4 build notes

Replaces the old (v1/v2) NOTES.md. Source of truth is `handover-v4/SPEC.md`.

## Step 1: read and run

Read `handover-v4/SPEC.md` and `handover-v4/DESIGN_HISTORY.md` in full. Ran the reference
mockup (`handover-v4/reference/final-mockup/`) with `python3 -m http.server` and drove it
headlessly (Chrome DevTools Protocol, software WebGL):
- Landing view at 1440 wide matches `L1_landing_s.png` pixel for pixel.
- `window.APP.selectRegion(42, 2005*12+9, 0)` opens Hispaniola Oct 2005: region card reads
  "838 sites, 1,913 surveys, 1987 - 2019", status pill "Showing Oct 2005", temperature layer on.
- `window.APP.openSite(8554)` opens Cane Bay. With the map zoomed to the St Croix cluster
  (so Cane Bay and Salt River are the only two sites in the group, as in `R1_region_s.png`),
  the panel reads: CANE BAY, Severe, Oct 2005, "This survey month vs normal" +0.80 degC (red),
  "Warmest week on record here" +3.38 degC (red), "Coldest week on record here" -3.01 degC
  (blue), Heat stress 7.9 degC-weeks, "Bleaching likely (NOAA).", source "Donner et al. 2017".
  Opening the site dropdown lists "Cane Bay" and "Salt River", matching `R3_dropdown_s.png`.
  No "%" appears anywhere in the panel or page chrome.

Note: at the mockup's default region-level zoom, `openSite(8554)` groups Cane Bay with ~100+
other St Croix sites ("Site k of 110"), because grouping radius is a fixed 30px regardless of
zoom. The "Site 1 of 2" grouping shown in the approved screenshot only appears once the map is
zoomed in further (about zoom 8, centered on St Croix). This is expected prototype behaviour,
not a bug: production keeps the same fixed-pixel-radius grouping, so group size will depend on
how far the user has zoomed in, same as the reference.

## Plan: keep, delete, port

**Delete (out of scope for v4, per SPEC.md section 1):**
- `src/pages/*` (coral.js, corals.js, explore.js/css, gallery.js/css, sources.js, story.js/css)
- `src/explore/*` (cites.js, csv.js, drawer.js, mapStyle.js, search.js, timeline.js) - old v2
  Explore workspace, superseded by the v4 eco-region page.
- `src/map/*` (MapView.js, projection.js) - old canvas map, superseded by MapLibre.
- `src/ui/*` (footer.js, loading.js, nav.js, slider.js, tooltip.js) - old chrome for the removed
  pages. A new, much smaller nav/loading treatment is written for v4.
- `src/base.css`, `src/tokens.css` - replaced by v4 tokens and component CSS.
- `src/noaa.js` (old 22-line version) - replaced by the SPEC.md section 9 implementation.
- `scripts/prep_data.py` - old v1/v2 data prep, replaced by `scripts/prep_v4.py`.
- `public/img/*` - gallery-only images, gallery is out of scope.
- Old `public/data/*` not in the v4 list (`explore.json`, `land-110m.json`, `land-50m.json`,
  `offline-borders.json`, `offline-land.json`, `reef.json`, `region_hispaniola_2005.json` [old
  shape], `story.json`, `surveys.json`, `world_heat_yearly.json`, old `NOAA_README.md`,
  old `regions.json`/`sources.json`/`event_cane_bay_2005.json`/`region_hispaniola_2005_ssta.json`
  which have different shapes to the v4 ones of the same name).
- `reference/` (old mockup/scrubber folder at repo root - superseded by `handover-v4/reference/`).
- `BUILD_HANDOVER.md`, `START_HERE.md`, `DEPLOY_PROMPT.md`, `PUSH_PROMPT.md` - superseded by
  `handover-v4/SPEC.md` per its rule 0.1. Left in git history, removed from the working tree
  so they cannot be confused with current instructions.

**Keep as-is:** `vite.config.js` (base: './' still correct), `package.json` scripts, `maplibre-gl`
dependency. `d3-array`, `d3-geo`, `d3-scale`, `d3-shape`, `topojson-client` are no longer used
by anything in v4 (the mockup does its own SVG/Canvas drawing with no d3 or topojson) - removed
from `package.json` in the cleanup step.

**Port (behavior, not files) from `handover-v4/reference/final-mockup/index.html` into the
module structure suggested by SPEC.md section 3:**
- `src/data.js`: fetch with progress, `by` region index, `monthSamples`, `classOf`.
- `src/map.js`: MapLibre setup, land/coast layers, ocean label markers, temperature layer,
  survey dot + group layers/markers, region bbox outline.
- `src/global.js`: landing view (search, legend, bubbles, play bar, year histogram, Learn More).
- `src/region.js`: eco-region view (region card, temperature card, legend, status pill, zoom).
- `src/panel.js`: event page (site switcher, title/severity/date, chart, four rows, details,
  citation).
- `src/timeline.js`: bottom timeline, ported as-is (SPEC.md says "approved, port it exactly").
- `src/noaa.js`: live NOAA (SPEC.md section 9 code, used verbatim) plus prefetch/debounce glue.
- `src/citations.js`: new, not in the mockup - the Citations dialog (SPEC.md section 10).
- `src/router.js`: new, not in the mockup - hash routing (SPEC.md section 3).
- `src/styles/tokens.css`, `src/styles/app.css`: tokens (SPEC.md section 4) and the mockup's
  component CSS, ported close to verbatim since the design is approved and must not change.

## Assumptions / things for the team to confirm (SPEC.md section 12)

- Landing bubble meaning (number = surveys that year, colour = average class for that year) is
  assumed from the sketch, per SPEC.md. Keeping it as built in the reference mockup.
- East Asia bubble overlap: left as in the reference mockup (bubbles can touch/overlap there).
  Not resolved - the mockup does not merge or shrink them beyond the existing sqrt-scaled sizing,
  and SPEC.md section 2 says the mockup, not the sketch, is the source of truth for exact pixel
  layout. Flagged here per section 12 for a team decision (shrink-by-zoom vs. merge).
- `details.smin` (`SSTA_Minimum`) is assumed to mirror the documented `SSTA_Maximum` meaning
  (all-time weekly extreme at the site). Not independently verified against CoRTAD docs.
- Imputed-date samples (`imp`): no special handling needed since the panel only ever shows
  month and year.

## Loading state

The mockup has no loading screen (it fetches 8 JSON files, including a 6 MB `land10.json`, with
a single `Promise.all` and nothing shown to the user meanwhile). Since this is noticeable on a
real network, v4 adds a minimal "Loading Coral-lytics..." message centered on a white page while
data loads, replaced by the app once ready. This is not in the SPEC or the screenshots; it is a
judgment call to avoid a blank white flash, not a design change to any approved screen.

(Further log entries added as later build steps complete.)
