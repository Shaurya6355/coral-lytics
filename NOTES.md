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

## Steps 2-9: build log

Built the v4 module structure from SPEC.md section 3 (state.js, data.js, map.js,
mode.js, template.js, global.js, region.js, timeline.js, panel.js, noaa.js,
router.js, citations.js) and ported the reference mockup's CSS and behaviour
into it. Verified in a headless Chrome session (software WebGL) against the
reference mockup and the approved screenshots at every major piece (landing,
eco-region + Cane Bay, dropdown, citations dialog, hash routing, live NOAA for
a non-Cane-Bay site). See the final report for the specific done-when results.

**Found during testing, fixed:** a handful of the dataset's free-text
`Bleaching_Comments` values restate the percent code directly (for example
"Bleaching percent averaged from code: 25-50% Reef Area Bleached" - 7 of the
8 unique comment strings in the whole dataset contain a `%`). SPEC.md's hard
rule against showing a percentage anywhere applies to this field too, so
`src/panel.js` now drops any comment containing `%` before display. Net
effect: with the current dataset, "Bleaching comments" reads "None recorded"
for every site, since the only non-percentage comment value is the empty
string. This is a real limitation of the source data, not a code bug - flagging
it for the team in case they want cleaner free-text comments added upstream
in `scripts/prep_v4.py` later (e.g. stripping just the percentage clause
instead of dropping the whole comment).

## Step 10: polish and checks

- Tested at 1280, 1440 and 1920 px width (landing and eco-region + event panel
  views). No horizontal overflow or broken layout at any width.
- `npm run build` succeeds. `dist/data/` contains exactly the eight v4 JSON
  files.
- Grepped the built `dist/assets/*.js` and `*.css` for `%` and for
  "Percent"/"percentage": the only hits are the Learn More chapter text
  ("Reefs cover less than one percent of the ocean floor" - a reef-area fact
  from the approved mockup copy, not a bleaching figure), a MapLibre GLSL
  shader variable name (`poles_hidden_anim_percentage`), and CSS/SVG-data-URL
  percentages (`width:100%`, `border-radius:50%`, `%23` URL-encoded `#`,
  etc.) that are unrelated styling syntax. Nothing bleaching-related.
- `window.APP` does not appear anywhere in the built `dist/assets/*.js`
  (confirmed both by grep and at runtime: `typeof window.APP` is
  `"undefined"` when the built `dist/` is served and loaded in Chrome). It is
  only defined when `import.meta.env.DEV` is true, i.e. under `vite dev`.
- Removed the unused `d3-array`, `d3-geo`, `d3-scale`, `d3-shape` and
  `topojson-client` dependencies from `package.json`; nothing in the v4 code
  uses them (the mockup's map and charts are plain MapLibre/SVG, no d3).

### Known gaps (SPEC.md section 12), carried forward

- **Landing bubble overlap in East Asia.** Not resolved. Ported as-is from the
  reference mockup (same sqrt-scaled bubble sizing, no shrink-by-zoom or
  merge logic added). Needs a team decision on which approach to take.
- **Bubble meaning assumption.** Kept as built: number = surveys in that
  eco-region that year, colour = class of that year's average. Matches the
  reference mockup and DESIGN_HISTORY.md; not independently confirmed with
  the research team.
- **`details.smin` (`SSTA_Minimum`) meaning.** Assumed to mirror the
  documented `SSTA_Maximum` (all-time weekly extreme at the site). Not
  verified against CoRTAD v6 documentation directly.
- **Imputed dates (`imp`).** No special handling needed or added; the panel
  only ever shows month and year.
- **Cross-dateline (`lon360`) live NOAA requests.** Implemented per SPEC.md
  section 9 (split into two ERDDAP requests at the date line, longitudes
  converted back into the region's continuous display frame), but not
  pixel-verified against a live example region that actually crosses the
  date line (e.g. Fiji) - the sandbox's quick testing focused on the
  Hispaniola/Cane Bay and Bahamas cases named in SPEC.md's done-when checks.
  Worth a manual check by the team on a Pacific region before publishing.
- **NOAA daily-chart hover prefetch** (SPEC.md section 9, "prefetch the daily
  trace when the user hovers a dot for 300 ms") is implemented
  (`prefetchDaily` in `src/panel.js`, wired from a `mousemove` listener on
  the map in `src/main.js`), but only warms the fetch cache for the first
  site in a group, not every site in it.
- **Bundle size.** `vite build` warns that `dist/assets/index-*.js` is about
  1.1 MB (mostly MapLibre GL JS). Not addressed - SPEC.md does not ask for
  code-splitting, but it would be a reasonable follow-up (e.g. dynamic
  `import()` of the map module) if load time on the live site is a concern.
- **Bleaching comments effectively always "None recorded."** See the step
  2-9 log entry above - this is a consequence of the hard no-percentage rule
  plus the current dataset's comment text, not a bug.

## v5 build log

Source of truth: `handover-v5/SPEC.md`.

### Step 1: cleaned dataset and dominant class

- The site now reads `data-raw/bleaching_cleaned.csv` (not committed) through
  `scripts/prep_v5.py`: 23,136 surveys, 10,959 sites, 112 regions.
- **Class rule.** Each survey's class comes only from `Bleaching_Severity`. Several
  surveys combined take the most common class; a tie goes to the more severe class
  (`dominantClass()` in `src/data.js`). This replaces v4's averaged percentages.
  Grouped dots on the region map still show the worst site in the group.
- Removed `pct_bleached` from `event_cane_bay_2005.json` and updated the survey
  counts in `sources.json`.
- Year bar runs from the earliest year in the data (1998) to 2019.
- **Question for the team:** the data has 45 surveys from 2020, none with a
  temperature value. v4 never showed 2020. Should the year bar include it?
- Step 1 check "Searching Cocos finds nothing" is worded too widely. "Cocos Keeling
  Atolls Indian Ocean" (33 surveys, also in v4) still matches. The region the spec
  meant, "Cocos Island Costa Rica", is gone. The user accepted this on 7 Dec 2026.

### F1: wordmark goes home

- The wordmark keeps the homepage year the user was on (design doc recommendation).
  **The team still has to confirm this.**
- With reduced motion on, the scroll to top uses `behavior: 'instant'`, not the
  spec's `'auto'`. `html{scroll-behavior:smooth}` would make `'auto'` glide.
  The user accepted this on 7 Dec 2026.

### H3: bubble size within the selected year

- The design doc says v4 scales bubbles against the whole database. It did not. v4
  used a fixed formula (`20 + sqrt(n) * 2.1`) capped at 46 px, so any region with
  154 or more surveys was full size in every year.
- v5 uses `20 + 26 * sqrt(n / maxN)` (`bubbleSize()` in `src/global.js`), where
  `maxN` is the largest count in the selected year. A bubble with twice the surveys
  is not exactly twice the area.
- **Question for the team:** Pure area makes most bubbles the same minimum size.
  Keep the softer scale, or accept pure area?

### M1: no bubble for the region being viewed

- `setActiveRegionBubble()` in `src/global.js` hides it. Other bubbles stay.
- **Question for the team:** On the region page, other regions' bubbles show the
  homepage year, not the year being viewed. Keep, hide, or show the viewed year?

### M2: World button

- Built as specified. MapLibre logs no padding warning at 1280, 1440 or 1920 px.
- **Check not fully met, accepted by the user on 7 Dec 2026.** With
  `renderWorldCopies:false`, MapLibre will not zoom out past the point where the
  world fills the map width, so the padding has no effect. At 1280 px, everything
  east of about 70°E sits behind the event panel (about 106°E at 1920 px), and the
  west is under the left cards. Panning sideways is not possible at that zoom.
- **Question for the team:** keep this, or let World zoom out further so the whole
  world fits between the cards and the panel? A quick prototype did fit it, but the
  map was small and some bubbles drew on the wrong side.

### F2: scroll down to Learn More

- MapLibre cooperative gestures are on for the homepage only, with its default hint.
- Side effect: on touch screens, one finger now scrolls the page on the homepage.
  The map needs two fingers to pan.

### M4: the two timeline markers

- Both markers sit at the centre of the same month and are drawn together. The
  All-years marker can be dragged.
- The connector line was built, then removed after review on 7 Dec 2026: it made
  the timeline confusing to operate.
- **Question for the team:** is "aligned" right as "same month, not the same screen
  position"?
- Seen while testing, not changed (it is v4 behaviour in `setMonth()`): with a
  narrowed frame, picking one of the last months can leave the detail window
  running past the region's last month.

### E2: coral loading animation

- The loading block is the chart's real size (aspect 340 by 154, 157 px tall in the
  panel), not the spec's 134 px, so the panel does not jump. The user accepted this
  on 7 Dec 2026.

### E5: turbidity

- **Data check passed.** The dataset page's parameter table
  (https://www.bco-dmo.org/dataset/773466/description, van Woesik and Burkepile 2022,
  BCO-DMO version 2) defines Turbidity as "Kd490 with a 100-km buffer", in
  reciprocal meters (m-1). Higher Kd490 means higher turbidity.
- That table names no satellite and no averaging period (the page calls it "mean
  turbidity"). So the hint does not say "satellite". It reads: "how fast light
  fades in the water, within 100 km; higher is murkier".
- The Scientific Data paper itself could not be read (login redirect).
- `details.json` gains `tur` and drops the substrate fields.
- **Question for the team:** confirm the unit (m⁻¹) and the hint wording.

### H7: a clearer coral homepage (suggestions for the team to confirm)

- Headline line ("Where and when coral reefs bleached, 1998 to 2019."): built,
  then removed after review on 7 Dec 2026. The change was in commit `bdf0a7a`.
- Homepage sea colour (`#EAF2F7`): built, then removed for now after review on
  7 Dec 2026. The sea is white on both pages. The change was in commit `bdf0a7a`.
- Options C (coral photo) and D (separate colour scheme) were not built.

### F3: Learn More content

Four text chapters replace the placeholders. All sources are in the Citations
dialog under "Learn More sources".

- Chapters are longer than the spec's "two or three short sentences". The required
  points did not fit. The user chose to keep all of them, as short sentences, on
  7 Dec 2026.
- **What is a coral?**
  - https://oceanservice.noaa.gov/facts/coral.html (corals are animals)
  - https://oceanservice.noaa.gov/education/tutorial_corals/coral02_zooxanthellae.html
    (algae live in most coral polyps, supply food, colour many stony corals)
- **What is bleaching?**
  - https://oceanservice.noaa.gov/facts/coral_bleach.html (algae expelled, white,
    not dead, under stress, can recover or die)
  - https://oceanservice.noaa.gov/education/tutorial_corals/coral02_zooxanthellae.html
    (starvation)
- **Why heat causes it**
  - https://oceanservice.noaa.gov/facts/coral_bleach.html (warm water is the
    leading cause)
  - https://coralreefwatch.noaa.gov/product/5km/index_5km_ssta.php and
    https://coralreefwatch.noaa.gov/product/5km/methodology.php (temperature
    compared with the usual for the day of year)
  - https://coralreefwatch.noaa.gov/product/5km/index_5km_dhw.php (heat built up
    over 12 weeks, 4 and 8 °C-weeks)
- **How to read this map** describes this site, so it has no outside source.
- **Team still to supply:** licensed photos with credits, one per chapter (for
  example from Ocean Image Bank). The chapters are text only.
- **Team to check:** the wording against these pages. "It can recover if conditions
  improve" is the spec's wording; NOAA says recovery is possible when bleaching is
  not severe and that coral dies if the stress continues.

### M6: timeline text one pixel larger

- Two baseline nudges: "at survey sites" down 1 px, and the seasons-view bottom row
  up 4 px. That row was already clipped by 3 px in v4.

### Step 19: final checks (7 Dec 2026)

- `npm run build` succeeds. The built site loads, and `window.APP` is absent.
- Checked at 1280, 1440 and 1920 px, and with reduced motion emulated. No
  horizontal overflow and no console errors. Tests ran in headless Chrome.
- In `dist/assets`, the only "percent" is a MapLibre shader name.
- `src/noaa.js`, `.gitignore` and `handover-v4/` are unchanged.

### Found during testing, not changed

- `details.json` still ships 7 bleaching comment strings that contain percentages,
  as in v4. The panel never shows them. Step 1b says no percentage may ship with
  the site, so this needs a decision.
- Fixed at the user's request (7 Dec 2026): in v4, Play kept running after a region
  was opened and all homepage bubbles disappeared from the region map. Opening a
  region now stops Play.
- A shared site link can log a console error if the user leaves the region within
  0.7 s of loading (v4 timer in `src/router.js`).
- Some sites near land get an empty answer from NOAA and show the "couldn't load"
  text.

## Changes after review (user, 7 Dec 2026)

These replace parts of the v5 spec.

- **World button (M2):** it now returns to the homepage, the same as the wordmark.
  It keeps the selected homepage year. This closes the question about the area
  hidden behind the panel.

- **Temperature info popup:** it ran off the left edge of the screen (also in v4).
  It now opens to the right of the icon.

- **Turbidity info button:** the inline hint moved into an info button. Source for
  the wording: the Turbidity row of the parameter table at
  https://www.bco-dmo.org/dataset/773466/description . The repo holds no local
  metadata file.

- **Timeline:** connector line removed (see M4).

- **Selected dot:** the dot or group whose details are in the panel gets a black
  and white ring. It goes away when the panel closes or the timeline moves to
  another month, and returns if you move back.

- **One entry per survey:** the panel's list has one entry per survey
  (`Sample_ID`) at the clicked dot that month, not one per site. Each entry
  shows its own class and depth, and the panel's values come from that survey
  only. Before, a site's surveys were combined, so depth was an average (Wells
  Bay showed 4 m for surveys at 3 m and 5 m). Entries are sorted most severe
  first, then by Sample ID. `prep_v5.py` writes the IDs as `sid`.
- **Survey names:** named sites read `Wells Bay (10323887)`. A site with no
  `Site_Name` reads as its `Data_Source` and the survey's Sample ID, for example
  `Reef Check #10323886` (underscores shown as spaces). 8,600 of the 10,959
  sites have no name.
- **Repeated Sample IDs:** eight IDs repeat across rows in the cleaned CSV (same
  site and date). Each stays one survey. 10290453 and 10323635 have two
  different classes under one ID; the shown class follows the usual rule (most
  common, ties go to the more severe).
- **Page address:** it still names the site, not the survey. Opening a shared
  link shows that site's first survey.

## v5 open questions for the team

1. H3: keep the softer bubble scale, or accept pure area?
2. Should the year bar include 2020 (45 surveys, no temperature values)?
3. Region page: other bubbles show the homepage year. Keep, hide, or show the
   viewed year?
4. F1: the wordmark keeps the homepage year. Confirm.
5. M4: is "same month in both rows" what "aligned" means?
6. E5: confirm turbidity as Kd490 in m⁻¹ and the hint wording.
7. (Closed.) World now returns to the homepage.
8. H7: both additions (headline line, sea colour) are removed. Bring either back later?
9. F3: check the chapter wording and sources, and supply licensed photos.
10. Should the percentage comment strings be removed from `details.json`?

## Learn More story (branch `learn-more-story`, Dec 2026)

Built from the approved text in `../LEARN_MORE_DRAFT.md` and the brief in
`../LEARN_MORE_BRIEF.md`. Code: `src/learn.js` (markup, graphics, GSAP
ScrollTrigger), `src/styles/learn.css`. Nine full-screen scenes, white and black
in turn. Scenes 3 and 7 are the only ones that use the map's colours.

Sources, resolved 8 Dec 2026 from the database paper's full text (Europe PMC, PMC8776938):
- Scene 6, "Reef Check volunteers": the acknowledgements thank "the thousands of
  volunteer scientists and citizen scientists who have collected Reef Check data".
- Scene 7, eco-region: sites are assigned to Veron et al. (2015)'s 150 ecoregions.
  Veron: "each ecoregion has a known internal consistency and significant external
  differences from other ecoregions", based on coral species. The approved line
  ("a stretch of ocean with similar reefs") is kept. A tighter option, if wanted:
  "a part of the ocean whose reefs share a similar mix of coral species".

Changes on 8 Dec 2026 (user request, to shorten the homepage):
- Cut: "The trigger is heat", "Two decades of bleaching, on one map" and
  "What the map can't tell you". Six scenes remain: How to read the map,
  Corals are animals, When corals turn white, Tiny in area vast in life,
  Thousands of dives one database, Pick a region.
- "How to read the map" moved first, directly under the map.
- Homepage map land is now neutral grey (#ECECEC, coast #D0D0D0) to match
  Learn More. The region page keeps its warm land (#E9E2CF). MapLibre fades
  between them when you switch (`src/mode.js`).

Changes on 9 Dec 2026 (user flow and coherence):
- "How to read the map" is its own page at `#/guide` (`src/guide.js`,
  `src/styles/guide.css`), opened from a new nav tab, a link in the homepage
  legend and a link on the last Learn More screen. A sticky "Back to map" link
  (and one at the bottom) returns to the exact view you came from, homepage or
  region, at the same scroll position. Browser Back/Forward work. Direct visits
  to `#/guide` go back to `#/`. The logo also closes it.
- New section on that page, "Inside an eco-region", explains the region page.
  Its wording is taken from the site's own legend, info text and empty state,
  but it was not in the approved draft. Check it.
- The orange polyps photo is gone from the homepage entirely. "Tiny in area,
  vast in life" is now type only. Learn More is five screens.
- Flow tests: `tests/guide_flows.py` (Playwright, uses installed Chrome via
  `~/.venvs/playwright`). 26 checks, all passing on 9 Dec, including the
  guide step-through on desktop and with phone taps. `tests/explore_flows.py`:
  11 checks for the region page (selected-dot ring, Sample IDs, daily
  temperature from the precomputed files with no live NOAA call).

Photos (credited on each image, full credits and licence links in Citations):
- Corals are animals: red soft coral (Dendronephthya hemprichi), Gili Lawa Laut,
  Indonesia. Alexander Vasenin, CC BY-SA 3.0, Wikimedia Commons.
- When corals turn white: drag-to-compare slider. Healthy corals by F. Ungaro /
  Unsplash (Unsplash licence allows edits). The bleached side is our edit of the
  same photo, made with `scripts/bleach_photo.py`, and the caption says so.
- Tiny in area, vast in life: coral reef at Palmyra Atoll. U.S. Fish and
  Wildlife Service, Pacific Region, CC BY 2.0, Wikimedia Commons.
- Ocean Image Bank photos were removed (9 Dec). Their terms of service
  (oceanimagebank.theoceanagency.org/terms-of-service, section 3 and 16) allow
  personal, non-commercial use but exclude "public display" and re-posting on
  other websites. To use them on the public site, ask info@theoceanagency.org
  for written permission first.

Open:
1. Not ported from `learn-more-photos`: the smoother world-to-region flight
   (`src/region.js`, `src/global.js`, `src/map.js`). It is outside this brief.
   Port it separately if wanted.

## E1: precomputed daily temperature (9 Dec 2026)

**What:** the "Sea temperature vs normal" chart now reads the 61 days around
each survey from a file, not from NOAA live. The monthly temperature layer on
the region map is unchanged and still calls NOAA live.

**Method:** `scripts/fetch_noaa_daily.py` (Python stdlib only).
- Reads `public/data/samples.json`. Each unique (site, survey date) pair gets the
  window survey date ±30 days.
- Snaps each site to the 0.05° grid exactly as `src/noaa.js` does (round half up,
  not Python's banker's rounding). Pairs in the same cell share requests;
  windows that overlap or touch are merged.
- Fetches `CRW_SSTANOMALY` (NOAA Coral Reef Watch v3.1) from PacIOOS ERDDAP
  `dhw_5km`, the same source the live chart used. At most 4 requests at a time,
  retries after 5, 15, 45 and 120 s.
- Every answer is cached in `data-raw/noaa_cache/` (git-ignored), so a stopped
  run resumes where it left off. NOAA's "no matching results" is cached as empty.

**File format:** `public/data/noaa/r<regionId>.json`, one per region:
`{v:1, src, made, d:{"<siteId>_<YYYYMMDD>": [61 values] | null}}`. Values are
the anomaly in hundredths of a °C (integers), day 0 is 30 days before the
survey, `null` for a missing day. A pair stored as `null` means NOAA has no data
there; the chart shows the existing failure text and makes no NOAA call.

**Summary numbers:** 17,226 pairs, 10,959 sites, 3,729 grid cells, 9,368
requests, 622,864 days fetched. Pairs written 17,226 (804 with no data), failed
0. 112 files, 3.64 MB in total, largest `r5.json` 0.73 MB. `--check 25`: 25 of
25 random pairs match a live call exactly.

**Rerun:** `python3 scripts/fetch_noaa_daily.py` (about 4 to 5 hours from an
empty cache; seconds when cached). `--dry-run` prints the plan, `--limit N`
fetches only N requests, `--check [N]` compares N stored pairs against live.
Rerun it whenever `samples.json` changes, for example after `prep_v5.py` runs.

**App:** `src/noaa.js` adds `loadRegionDaily` and `storedDaily` (spec code).
The region file starts downloading when a region opens. `loadChart` uses the
stored days; it falls back to the live call only when the file or the pair is
missing. The loading coral now shows only after 150 ms: the drawer used to draw
it at once, so it starts hidden (same space, no layout jump).

**Checks (Hispaniola, region 41, dev server):**
- Five sites in five months: charts in 6 to 11 ms, `r41.json` loaded once, no
  daily NOAA request.
- Same five with the file renamed (live): 0.6 to 5.7 s, loader shown, one NOAA
  call each. One chart is byte-identical; four differ by at most 0.1 px in the
  SVG, from float noise in NOAA's CSV (0.35000000000000003). Not visible.
- NOAA blocked: stored charts still draw.
- Null pair (site 1380, 15 Oct 2005): failure text at once, no NOAA request.
- Cane Bay, Oct 2005: same chart, 7.9 °C-weeks. The list label now reads
  "Survey 10 of 196", not the spec's "Site 1 of 2", because each survey has its
  own entry since the review changes.
- `npm run build`: `dist/data/noaa/` has 112 files.

**Decision:** the spec's estimate was 3,730 cells and 9,367 requests. Matching
`src/noaa.js` rounding gives 3,729 and 9,368 (user chose this).

### E1 open questions

1. (Closed.) The survey data is fixed, so the script will not need a rerun.
2. (Closed.) Same reason: the live fallback should never be needed.
3. 804 pairs have no NOAA data. Keep the current failure
   text for them, or a clearer "no satellite data here" line?
