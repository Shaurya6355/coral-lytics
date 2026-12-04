# Coral-lytics design history and final mockups

Last updated 3 Dec 2026, 20:30. Nothing here has been pushed to GitHub.

## Final version: v4.0

Open `site/index.html` through a local server (for example `python3 -m http.server` inside `site/`). Screenshots are in `screenshots/final/`.

Two pages in one file.

Page 1, landing (global view)
- Coral-lytics wordmark bar.
- "Global Coral Bleaching" card with the eco-region search box.
- Severity Aggregation legend, top right.
- World map with one bubble per eco-region. The number is the surveys that year. The colour is the average class (None, Mild, Moderate, Severe).
- Bottom play bar with a year histogram. The dark part is the severe share.
- "Learn More" scrolls to the story chapters (placeholders for now).

Page 2, eco-region view
- Region card with "Back to Global View".
- Temperature card (temperature vs normal, on/off).
- Survey dots on the map, grouped when close together.
- Right-hand event page (below).
- Bottom timeline, unchanged since 3 Dec 15:48. The researcher-driven timeline is approved.

Event page (right panel), top to bottom
1. Prev and next arrows with a closed dropdown "Site 1 of x". Open, it shows 3 rows and scrolls past that.
2. Title, the largest text.
3. Severity word (None, Mild, Moderate, Severe) with a dot, the second largest text.
4. Survey date.
5. One line plot: daily sea temperature vs normal, 30 days before and after the survey. Red fill above normal, blue below.
6. Four rows, colour coded red (warmer) and blue (cooler): this survey month vs normal, warmest week on record here, coldest week on record here, heat stress.
7. "How are these measured?" note.
8. Details: exposure, depth, substrate, bleaching comments.
9. Survey source and Copy citation, at the bottom.

## Rules that apply to every screen
- Never show a bleaching percentage. Surveys record bleaching in different ways. Show only None, Mild, Moderate, Severe.
- Survey dots are grey to black. Temperature uses the cmocean balance scale: red warmer, blue cooler.
- No latitude or longitude in the event page.
- Writing: short sentences, no em dashes.

## Definitions shown in the UI
- Normal (daily chart): NOAA Coral Reef Watch monthly mean temperature for that calendar month at that spot. Baseline 1985 to 1990 plus 1993. Estimated for each day from the monthly means.
- Survey month vs normal, warmest and coldest week on record: from the survey database (NOAA CoRTAD v6). Weekly temperature minus the spot's weekly normal. Records cover 1982 to 2019. The warmest and coldest values are all-time extremes at that spot. The meaning of the minimum is assumed to mirror the documented maximum. Confirm before publishing.
- The two normals are slightly different products. The "How are these measured?" note says so.
- Heat stress: degree heating weeks, in °C-weeks. NOAA marks 4 as bleaching likely and 8 as severe bleaching likely.

## Version history

| Version | Date | What it was | Files |
|---|---|---|---|
| v1 | Nov 2026 | Scrubber prototype with a red heat glow. Replaced after researcher feedback. | Project doc `claude/build/scrubber-prototype-source.html` |
| v2 | 17 Nov | Explore workspace after the coral researcher test. MapLibre map, balance temperature scale, three-row timeline, survey drawer. Spec in `claude/build/BUILD_HANDOVER.md`. | Project docs |
| v3.0 | 1 Dec | Feedback round: one map, play button moved, left panel, timeline, map, survey details. Main page prototype added. | `site/archive/v3.0_main_page_prototype.html`, `screenshots/history/v3.0-explore-first-pass/` |
| v3.1 | 1 Dec to 3 Dec | Explore prototype with the left panel in one column. Kept as a backup before the floating cards. | `site/archive/v3.1_explore_before_floating.html`, `screenshots/history/v3.1-explore-feedback/` |
| v3.2 | 3 Dec 15:48 | Floating cards for search, temperature scale and bleaching legend, like Google Maps. Timeline and scale at the bottom approved. | `site/archive/v3.2_explore_floating_cards.html` |
| v3.3 | 3 Dec 18:35 | Liquid glass trial on the floating cards. Optional. Visibility came first. Switch on with `?glass=1`. | `site/archive/v3.3_glass_trial.html`, `screenshots/history/v3.3-glass-trial/` |
| v4.0 | 3 Dec 18:46 to 20:23 | Landing page and eco-region page from the hand sketches, then the event page rebuilt in the steps below. | `site/index.html`, `screenshots/final/` |

### How the event page changed inside v4.0
1. Restructured: arrows at the top next to the site count, title largest, severity shown as an encoding other than a big word, simpler layout.
2. All bleaching percentages removed after the data audit. Gauge became four classes.
3. Axes labelled on the temperature charts. Relative vs absolute temperature explained.
4. Temperatures colour coded red and blue.
5. Heat stress plot dropped. It looks the same for most surveys because it only adds up.
6. "Did it recover?" tab built, then removed. The data cannot support a recovery claim. Screenshot kept in `screenshots/history/rejected/`.
7. Daily bars tried, then a regional comparison strip. Both dropped for a single line plot. Two different meanings of "normal" confused readers.
8. Latitude and longitude removed. Survey source moved to the bottom. Site dropdown added. Severity word made second largest.
9. "Normal" defined explicitly. Warmest and coldest week on record added back, colour coded.

## Known gaps before production
- The daily line plot loads for Cane Bay (site 8554, 15 Oct 2005) only. Its date ticks are fixed for that survey. Other sites need the live NOAA fetch from the build handover, with date ticks computed per survey.
- Cold NOAA requests take about 17 seconds and warm ones about 1.4 seconds. Options: fewer variables, prefetch and cache, skeleton while loading, precomputed per-site traces, an edge-cached proxy. Parked by the team for later.
- Landing bubbles overlap in East Asia. Merge or shrink them.
- The bubble meaning (number of surveys, colour of average class) was assumed from the sketch. Confirm.
- Prev and next arrows step through the grouped sites at the same location.
- The "Learn More" chapters are placeholders for the story chapters.
- The map credit (OpenStreetMap and OpenFreeMap) moves to Citations because the "i" button was removed. Natural Earth is public domain.
- Test hooks (`window.APP`) and the `?glass=1` switch should be removed or kept behind a flag in the build.
- The legend and the "Show all surveys" checkbox remain on page 2 although the sketch did not draw them.
- The handover docs in the Project describe the pre-audit v2 state. Hold the build until they are refreshed.

## Folder map
- `site/index.html`: final v4.0.
- `site/archive/`: earlier mockups. Each one loads data from `site/data/`.
- `site/data/`: prepared data used by every version.
- `screenshots/final/`: landing, scroll, region page and open dropdown, solid and glass.
- `screenshots/history/`: earlier versions and the rejected recovery tab.
- `tools/`: `prep4.py` (data prep), `build4.py` (generator for the final page), `shot4.py` (screenshot script). Paths inside point to the original work folder.
