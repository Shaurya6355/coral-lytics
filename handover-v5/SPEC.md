# Coral-lytics v5 build spec

Read this whole file before you change any code. It turns the team's design doc (`handover-v5/DESIGN_CHANGES.md`, dated 7 Dec 2026) into exact build steps for this repo.

v5 also switches the site to the team's cleaned dataset, `bleaching_cleaned.csv`, in step 1. Every number in this spec comes from that dataset.

## 0. Rules

1. **Source of truth, in this order:**
   1. This spec.
   2. `handover-v5/DESIGN_CHANGES.md`, the team's decisions.
   3. `handover-v4/SPEC.md`, for anything v5 does not change. Its hard rules still apply.
   4. The live v4 code in `src/`.
2. **Scope is small.** Build only the items in section 3. Anything else stays exactly as v4 has it. Do not restyle, rename or refactor code you are not asked to touch.
3. **Never use or show a bleaching percentage.** Only the classes None, Mild, Moderate and Severe may appear. This is stricter than v4. Surveys record percentages in different ways, so they cannot be compared across sources. They are no longer used even internally.
   - Each survey's class comes only from the team's `Bleaching_Severity` column.
   - When one mark stands for several surveys, use the **dominant class**: the class with the most surveys. **On a tie, use the more severe class.** One helper, `dominantClass()`, does this everywhere (step 1c).
   - Grouped survey dots on the region map keep v4's rule: colour shows the worst site in the group. The legend says so.
4. **Do not change data colours.** Grey to black means bleaching class (`DOTC` in `src/data.js`, `--d0` to `--d3` in `src/styles/tokens.css`). The balance ramp (`BAL`) means temperature.
5. **Site text:** short sentences, one idea each, no em dashes. Use the exact wording this spec gives.
6. **Git:**
   - Work on the `GrantSchumacher` branch, which is already checked out.
   - Commit after each item, with a message such as `v5 H1: show eco-region list on focus`.
   - Do not push, merge, or touch `main` until the user says yes. Pushing to `main` deploys the live site (`.github/workflows/deploy.yml`), and `main` needs the owner's review (`.github/CODEOWNERS`).
7. **Test every item in a browser** against its "Done when" before starting the next one. Use the dev hooks on `window.APP` (section 2).
8. **Write down every judgment call** in `NOTES.md` under a new heading `## v5 build log`. Also record every open question for the team there.
9. **If a "Done when" check cannot pass,** or this spec conflicts with what you find, stop and ask the user. Do not guess.

## 1. Out of scope: do not build

The team decided on 7 Dec 2026 not to build these this round. Leave the v4 behaviour as it is.

| ID | Item | Why not |
| --- | --- | --- |
| M5 | Scroll through time | Team decision: leave the timeline as it is. That includes the year labels highlighting on click. |
| E1 | Precomputed temperature files | Team decision: on hold. Do not write the precompute script or change `src/noaa.js`. E2's loading animation covers the wait for now. |
| E6 | Did the site recover? | Team decision: never build. The data cannot show recovery, and the site must not suggest anything the data does not contain. No recovery verdict, and no "Other surveys at this site" list. |
| H5, H6 | Zoom buttons and bubble overlap | No change, by team decision. |

## 2. How to run and test

```bash
npm ci
npm run dev
```

The app runs at <http://localhost:5173>. Node 20 prints an engine warning for one MapLibre dependency. It is harmless.

Dev-only hooks (defined in `src/main.js` lines 76-83, only when `import.meta.env.DEV`):

- `APP.selectRegion(41, 2005*12+9, 0)` opens Hispaniola at Oct 2005. Region ids are positions in the sorted region list, so the id is 41 after the step 1 data switch, not v4's 42.
- `APP.openSiteById(8554)` opens Cane Bay once the region has loaded. If Cane Bay is in a large group, zoom in on St Croix first (see `NOTES.md` step 1).
- `APP.goGlobal()` returns to the homepage.
- `APP.setMonth(k)` sets the region month.

Add `setYear` (from `src/global.js`) to `window.APP` in the same dev-only block. Several checks below need it.

To test reduced motion, emulate `prefers-reduced-motion: reduce` in the browser's dev tools.

Test at 1280, 1440 and 1920 px wide before you finish.

## 3. Build order

Build in this order. Later items depend on earlier ones.

| Step | ID | Item | Priority |
| --- | --- | --- | --- |
| 1 | – | Setup, switch to the cleaned dataset, baseline | – |
| 2 | F1 | Wordmark returns to the homepage | P1 |
| 3 | H1 | Show the eco-region list on focus | P1 |
| 4 | H3 | Size bubbles against the selected year | P1 |
| 5 | H2 | Morph bubbles between years | P1 |
| 6 | M1 | Hide the region's bubble inside its region | P1 |
| 7 | M2 | World button | P1 |
| 8 | F2 | Scroll down to reach Learn More | P1 |
| 9 | M3 | Easier-to-drag month marker | P1 |
| 10 | M4 | Keep the two timeline markers aligned | P1 |
| 11 | E3 | Copy citation with confirmation | P1 |
| 12 | E2 | Coral loading animation | P1 |
| 13 | E4 | Remove "Substrate name" | P2 |
| 14 | H4 | Smooth play bar and year marker | P2 |
| 15 | E5 | Add turbidity (data check first) | P2 |
| 16 | H7 | Make the homepage clearly about corals | P2 |
| 17 | F3 | Learn More content | P2 |
| 18 | M6 | Slightly larger timeline text | P3 |
| 19 | – | Final checks | – |

---

### Step 1. Setup, switch to the cleaned dataset, baseline

**1a. Setup.**

- Run `git status`. You should be on `GrantSchumacher` with a clean tree, apart from this `handover-v5/` folder. Commit the folder first: `v5: add handover`.
- Run `npm ci`.
- Add `setYear` to the dev hooks (section 2).
- Add the `## v5 build log` heading to `NOTES.md`.

**1b. Switch the site data to the cleaned dataset.**

What the cleaned file is (checked on 7 Dec 2026):

- `data-raw/bleaching_cleaned.csv` is already in the repo. It has 23,136 surveys, against 41,361 rows in the original `../bleaching.csv`.
- It holds exactly the surveys the v4 site shows today, minus the 145 surveys from before 1998. It adds and changes nothing else.
- Two eco-regions had only pre-1998 surveys, so they disappear: "Cocos Island Costa Rica" (1983) and "Johnston Atoll north central Pacific" (1996). Old links to them already fall back to the homepage (`src/router.js` line 29).
- It has a `Bleaching_Severity` column (none, mild, moderate, severe) that the team created. It is now the only source of bleaching class (rule 3).

Steps:

- The CSV stays where it is. `data-raw/` is git-ignored, so the CSV is not committed. Do not change `.gitignore`. The prep script needs pandas and numpy.
- Replace the data script with the tested v5 version: `git mv scripts/prep_v4.py scripts/prep_v5.py`, then copy the contents of `handover-v5/prep_v5.py` over it. The changes from v4:
  - Each survey's class is read from `Bleaching_Severity`. The script never reads `Percent_Bleaching`.
  - `samples.json` no longer has a `pb` array.
  - In `regions.json`, the 4th value of each `yearly` entry is now the region's dominant class for that year (0 to 3), not the mean percentage.
  - `world_years.json` uses each site's dominant class for the year.
  - Ties go to the more severe class.
- Run `python3 scripts/prep_v5.py data-raw/bleaching_cleaned.csv public/data`. It should print 23,136 samples, 10,959 sites and 112 regions.
- Only `samples.json`, `regions.json`, `world_years.json` and `details.json` may change this way. Leave `handover-v4/` untouched.
- Delete the `pct_bleached` key from `public/data/event_cane_bay_2005.json`. Nothing reads it, and no percentage may ship with the site.
- Update the `surveys` count of each entry in `public/data/sources.json` to match. Nothing on the site shows these counts yet, but they should not be wrong: Reef_Check 11,297, Donner 5,627, AGRRA 2,848, FRRP 2,394, Kumagai 660, McClanahan 226, Safaie 75, Nuryana 5, Setiawan 4.

**1c. Use the dominant class in the site code.**

v4 averages percentages and bins the average in four places. Replace all four with one helper:

- `src/data.js`:
  - Delete `classOf()` and its comment (lines 14-15).
  - Add and export `dominantClass(classes)`. It counts each class (0 to 3) in the array and returns the one with the highest count. On a tie, it returns the higher class. Comment it with the rule.
  - In `cls0()` (lines 48-52), use `dominantClass(ix.map(i => state.D.samples.cls[i]))`.
- `src/global.js` line 88: the bubble's class is now `e[3]` directly. The data script already computed it.
- `src/map.js` `agg()` (lines 173-176): `o.cls = dominantClass(o.ix.map(i => v.cls[i]))`. Delete `o.mean`. `regroup()` keeps `Math.max` over member classes for grouped dots (rule 3).
- `src/panel.js` line 113: the panel's class is `dominantClass(sample.map(i => v.cls[i]))`. Delete the `pbs` and `mean` variables.
- Remove `classOf` from every import.
- Homepage legend (`src/template.js` line 48): change "Colour = average bleaching." to "Colour = most common bleaching class." Step 4 adds a third sentence to this note.

**1d. Fit the year bar to the data.**

The homepage year bar is hard-coded to 1985-2019 in `src/global.js`. With surveys starting in 1998, its first 13 bars are empty, and Play spends about 12 seconds on blank years.

- Add `FIRST_YEAR` and `LAST_YEAR` constants in `src/global.js`, and use them everywhere the code says 1985 or 2019:
  - `buildYears()`: lines 62 and 71.
  - `setYear()`: lines 75 and 77.
  - `togglePlay()`: line 102.
  - `scrub()`: line 106.
- Set `FIRST_YEAR` to the earliest year in `regions.json` (1998). Compute it from the data, not as a literal.
- Keep `LAST_YEAR = 2019`, as in v4. The data has 45 surveys from 2020, but none has a temperature value, and v4 never showed 2020. Add this to `NOTES.md` as a question for the team.
- Axis labels: label every year divisible by 5 inside the range (2000, 2005, 2010, 2015), instead of the hard-coded list on line 71.
- The default year stays 2016.

**1e. Baseline.**

- Run `npm run dev`. Take baseline screenshots of the homepage (2016), Hispaniola Oct 2005, and the Cane Bay panel. You will compare against them in later steps.

**Done when:**

- Hispaniola's card reads "836 sites, 1,911 surveys, 1998 - 2019".
- Cane Bay, Oct 2005 still shows +0.80 °C, +3.38 °C, −3.01 °C, 7.9 °C-weeks and source Donner et al. 2017. Zoom in on St Croix for "1 site at this location" or "Site 1 of 2".
- The year bar runs from 1998 to 2019 with no empty years at the start, and Play loops from 2019 back to 1998.
- Searching "Cocos" finds nothing.
- Dominant class checks, with `APP.setYear(y)` on the homepage:
  - Bahamas and Florida Keys in 2016 (199 surveys: 100 Moderate, 80 Mild, 18 None, 1 Severe) is **Moderate**: fill `#5C6670` with white text.
  - Bahamas and Florida Keys in 2001 (5 surveys: 2 Moderate, 2 Mild, 1 Severe) is **Moderate**. This is the tie rule.
- `grep -rnE '\bpb\b|classOf|Percent_Bleaching' src scripts` finds nothing.
- No file in `public/data/` contains `"pb"` or `pct_bleached`.
- `git diff --stat` shows only:
  - the four data files, `sources.json` and `event_cane_bay_2005.json`
  - `scripts/prep_v5.py` (renamed from `prep_v4.py`)
  - `src/data.js`, `src/global.js`, `src/map.js`, `src/panel.js`, `src/template.js`, `src/main.js`
  - `NOTES.md`

  Commit: `v5: switch to cleaned dataset and dominant severity class`.
- In `NOTES.md`, record the rule (rule 3) and that it replaces v4's averaged percentages.

### Step 2. F1: wordmark returns to the homepage

**Files:** `src/template.js` line 6, `src/main.js`, `src/styles/app.css` (`nav .logo`, lines 6 and 123).

**Now:** `<span class="logo">Coral-lytics</span>` is plain text.

**Build:**

- Change it to `<a class="logo" href="#/" aria-label="Coral-lytics home">Coral-lytics</a>`.
- Style: same font, size and colour as now (`color:var(--ink); text-decoration:none`). Add `cursor:pointer`. Keep the `:focus-visible` outline.
- In `main.js`, add a click handler that calls `preventDefault()` and then:
  1. If `state.mode === 'region'`, call `goGlobal()` from `src/global.js`. It already closes the event panel, clears the region layers, runs `worldView(600)` and updates the hash.
  2. If already in global mode, call `worldView(600)` from `src/map.js` so a zoomed-in homepage map resets too.
  3. Close the search list if it is open.
  4. Call `window.scrollTo({ top: 0, behavior: 'smooth' })`. Use `'auto'` when reduced motion is on.
  5. Make sure the hash ends as `#/` (`history.replaceState(null, '', '#/')`).

  Handle the click in JavaScript, not only with `href`. A link to `#/` fires no `hashchange` when the hash is already `#/`, so the page would not scroll back up.
- **Year:** keep the homepage year (`state.gyear`) the user was on. This is the design doc's recommendation, and `goGlobal()` already keeps it. Note in `NOTES.md` that the team still has to confirm it.

**Done when:**
- Open Hispaniola, open Cane Bay, then click the wordmark. The homepage shows with the world view, the panel is closed, the page is at the top, and the URL is `#/`.
- On the homepage, scroll down to Learn More, then click the wordmark. The page returns to the top.
- The pointer cursor shows on hover. Tab reaches the wordmark, and Enter activates it.

### Step 3. H1: show the eco-region list on focus

**Files:** `src/global.js` `initSearch()` (lines 18-45), `src/styles/app.css` `#results` rules (lines 18-24, 106, 133).

**Now:** `render()` closes the list when the box is empty (line 23), so the list appears only after typing.

**Build:**

- When the input gets focus or a click, and the box is empty, open the full list:
  - All regions in `state.R` (111 after the step 1 data switch, since the "Unassigned" region is already filtered out in `data.js`).
  - Sorted A to Z by `name` with `localeCompare`.
  - A flat list with no realm group headers.
  - Each row shows the name on the left and `fmt(r.surveys) + ' surveys'` on the right, using the existing `.opt` markup.
- When the user types, keep today's filtered behaviour exactly: the match rules, realm headers, sort, `<mark>` highlight and "No eco-region matches".
- Clearing the text with Backspace shows the full A to Z list again, not a closed list.
- Close the list on blur and on a click outside it. Selecting with the mouse uses `mousedown` (line 41), which fires before `blur`, so selection still works. Keep it that way.
- Keyboard:
  - ArrowDown and ArrowUp move the selection.
  - Keep the selected row visible with `scrollIntoView({ block: 'nearest' })`.
  - Do not rebuild the whole list on each arrow press. That resets the scroll position. Update `aria-selected` on the old and new rows instead.
  - Enter opens the selected region. Escape closes the list.
- Keep `aria-expanded` on `.search` in step with the list.
- The `/` shortcut (line 43) focuses the box, so it will also open the list. That is fine.

**Done when:**
- Clicking the empty box shows all 111 eco-regions A to Z with survey counts, scrollable inside the card.
- Typing "carib" filters the list as v4 does.
- Arrow keys move through the full list and keep the selection in view. Enter opens the region. Escape closes the list.
- Clicking the map or elsewhere closes the list.

### Step 4. H3: size bubbles against the selected year

**Files:** `src/global.js` `renderGlobal()` (line 88), `src/template.js` line 48 (legend note).

**Now:** the size is `Math.round(Math.min(46, 20 + Math.sqrt(n) * 2.1))`. It is not scaled to the database maximum, as the design doc says. It is a fixed formula that reaches the 46 px cap at 154 surveys. Any region with 154 or more surveys is drawn at full size, whatever the year. Record this difference from the design doc in `NOTES.md`.

**A problem with the rule as written.** The design doc asks for three things: area proportional to count, keeping the 20 px minimum, and keeping the 46 px maximum. With this data, they cannot all hold. Counts are very skewed. Pure proportional area is `d = 46 * sqrt(n / maxN)`, and it puts most bubbles below 20 px, so they all clamp to the same minimum:

| Year | Regions | Largest | Below 20 px with pure area |
| --- | --- | --- | --- |
| 1998 | 69 | 281 | 66 |
| 2005 | 55 | 1,404 | 52 |
| 2016 | 42 | 199 | 34 |
| 2019 | 20 | 109 | 11 |

These counts are from the cleaned dataset. The cleaning only removed pre-1998 surveys, so they match v4 for these years.

**Build this default.** Size against the selected year's largest count, and let the size above the minimum grow with the square root of the count:

```js
const maxN = Math.max(...rows.map(([, e]) => e[1]));   // largest count in the selected year
const size = n => Math.round(20 + 26 * Math.sqrt(n / maxN));   // 20 px min, 46 px max
```

- The largest region in every year is 46 px. The smallest stay legible.
- A bubble's extra size grows with the count, as close to proportional area as the 20 px minimum allows. A bubble with twice the surveys is not exactly twice the area.
- Put the size formula in one named helper, so the team can swap it easily.
- Write this choice in `NOTES.md` as a question for the team: "Pure area makes most bubbles the same minimum size. Keep the softer scale, or accept pure area?"

**Legend:** change the note on line 48 to two sentences, both inside `.gnote`:

> Number = surveys in that eco-region this year. Colour = most common bleaching class. Bubble size compares regions within this year.

**Done when:**
- With `APP.setYear(y)` for 1998, 2005, 2010, 2016 and 2019, the largest bubble is 46 px each time.
- Each bubble's number matches the region's count for that year in `regions.json` (`yearly[i][1]`).
- The legend shows the new sentence.

### Step 5. H2: morph bubbles between years

**Files:** `src/global.js` `renderGlobal()` and `goGlobal()`, `src/styles/app.css` `.rb` (lines 153-154), `src/state.js`.

**Now:** `renderGlobal()` removes every MapLibre marker (`state.gmk`) and creates new ones on each year change.

**Build:**

- Keep one marker per region, keyed by region id, for example `state.gmk = new Map()` of id to `{ marker, el, inner, removeTimer, textTimer }`. Create a region's marker the first time it appears, and reuse it after that.
- **Important:** MapLibre writes a `transform` on the marker's root element to position it. Never animate `transform` on that element. Put the visible bubble in an inner element:
  - The root is a plain wrapper with no size, at the region centre (marker anchor `center`).
  - The inner `.rb` element is the bubble. It has the existing `.rb` styles and is centred on the anchor.
  - Animate `width`, `height`, `background-color`, `opacity` and `transform: scale()` on the inner element only.
- On a year change, over 400 ms with `var(--ease)`:
  - **In both years:** animate the size to the new value and blend the colour to the new class.
  - **New this year:** add it at `opacity:0; transform:scale(0)`. On the next frame, animate to `opacity:1; transform:scale(1)`.
  - **Missing this year:** animate to `opacity:0; transform:scale(0)`, then remove the marker after 400 ms. If the region comes back before the timer fires, cancel the timer and animate it back in.
  - **Number:** update the number, the text colour (`#fff` for classes 2 and 3) and the `title` when the animation ends. Use a timer, and cancel any older timer for that bubble first.
- **Stacking:** v4 adds the largest first, so small bubbles sit on top. Keep that order by setting `style.zIndex` on the root by rank (smallest count highest) on every render. Do not re-create elements to reorder them.
- **Click handler:** keep it, but read the current year (`state.gyear`) when it runs, not when the marker was created.
- **Reduced motion:** when `matchMedia('(prefers-reduced-motion: reduce)').matches`, skip every transition. Apply the new size, colour and number at once, and remove missing bubbles at once. Check the media query on each render.
- **Fast changes:** dragging across years changes the year many times a second. CSS transitions start from the current value, which is what we want. Make sure no stale timer removes a bubble that is visible again, or writes an old number.
- **Leaving the homepage:** keep `goGlobal()` and `renderGlobal()` working as now. Step 6 changes what happens in region mode.

**Done when:**
- Dragging along the year bar shows bubbles growing, shrinking, fading in and fading out, with no flashing. No bubble is left behind at the wrong size or with the wrong number.
- `document.querySelectorAll('.rb').length` equals the number of regions with surveys that year, once 400 ms have passed after the last change.
- With reduced motion on, year changes are instant.
- Clicking a bubble still opens that region at its busiest month of the selected year.

### Step 6. M1: hide the region's bubble inside its region

**Files:** `src/region.js` `selectRegion()`, `src/global.js`.

**Now:** `selectRegion()` never touches the homepage bubbles, so all of them stay on the map in region mode. That includes the bubble of the region being viewed. They show the homepage year (`state.gyear`), not the year of the region month. For example, Hispaniola at Oct 2005 shows a bubble titled "Hispaniola Puerto Rico and Lesser Antilles: 24 surveys in 2016".

**Build:**

- Add `setActiveRegionBubble(id)` in `src/global.js`. It hides the bubble for region `id` (`display:none` on its marker root) and shows every other bubble. `null` shows all of them.
- Call it with `reg.id` in `selectRegion()`, and with `null` in `goGlobal()`.
- When the user opens another region by clicking its bubble, the old region's bubble shows again and the new one hides.
- `renderGlobal()` must respect the hidden region, so a later render does not bring it back.
- Leave the other regions' bubbles as they are: visible, showing the homepage year, and clickable to switch region. This matches the design doc's recommendation for M2. Add the year mismatch to `NOTES.md` as a question for the team: "On the region page, other regions' bubbles show the homepage year, not the year being viewed. Keep, hide, or show the viewed year?"

**Done when:**
- After `APP.selectRegion(41, 2005*12+9, 0)`, no Hispaniola bubble is visible.
- Going back with "Back to Global View", World plus another bubble, or the wordmark shows it again.

### Step 7. M2: World button

**Files:** `src/template.js` line 54, `src/region.js` `bindRegionControls()` (lines 62-68), `src/map.js`.

**Build:**

- Add `<button class="txt reg-only" id="zworld">World</button>` right after `#zreg` in `.mctl`. It uses the same style as Region.
- Add `worldViewRegion(dur)` in `src/map.js`. It fits the same bounds as `worldView()`, `[[-172, -40], [186, 52]]`, but with padding that clears the region-page overlays: `{ top: 20, bottom: 20, left: 380, right: 420 }`. The left cards are 344 px plus a 16 px inset. The event panel is 392 px. Check at 1280 px that MapLibre does not warn about the padding. If it does, reduce the padding and note it.
- The click calls `worldViewRegion(600)`. It stays on the region page, and the panel, timeline, month and hash do not change.
- Other regions' bubbles stay visible after zooming out (step 6). Clicking one switches region. That is existing behaviour.

**Done when:**
- In Hispaniola, World zooms out to the whole tropics with the region outline still drawn.
- Region zooms back in. The URL and event panel are unchanged.
- Clicking another region's bubble opens that region.

### Step 8. F2: scroll down to reach Learn More

**Files:** `src/map.js` `initMap()`, `src/mode.js` `setMode()`, `src/template.js` line 12.

**Now:** the map takes the scroll wheel to zoom, and it fills most of the screen. Scrolling over it never reaches Learn More.

**Build:**

- Turn on MapLibre's cooperative gestures (installed: `maplibre-gl` 5.24.1) **on the homepage only**:
  - In `setMode()`, call `state.map.cooperativeGestures.enable()` for `global` and `.disable()` for `region`.
  - `setMode` can run before the map exists. Guard with `if (state.map)`, and apply the right state once `initMap` resolves.
  - The region page keeps plain wheel zoom. It has no content below the map.
- With it on, a plain scroll moves the page. Ctrl + scroll (⌘ + scroll on Mac) zooms the map. MapLibre shows its own hint, "Use Ctrl + scroll to zoom the map" or "Use ⌘ + scroll to zoom the map". Keep MapLibre's default wording.
- The + and − buttons keep working (H5).
- Update the map's `aria-label` to match the mode. Set it in `setMode()`:
  - Homepage: "Map. Use Ctrl or Command and scroll to zoom, or the zoom buttons. Drag to pan."
  - Region: keep "Map. Scroll or pinch to zoom, drag to pan."
- **Side effect:** on touch screens, cooperative gestures make one-finger drags scroll the page. The map then needs two fingers to pan. Record this in `NOTES.md`.

**Done when:**
- On the homepage, scrolling with the cursor anywhere, over the map, the cards or the play bar, moves the page down to Learn More.
- Ctrl + scroll (⌘ on Mac) zooms the map, and a plain scroll over the map shows the hint.
- On the region page, plain scroll still zooms.
- The "Learn More" button still scrolls to the chapters.

### Step 9. M3: easier-to-drag month marker

**Files:** `src/timeline.js` `drawTimeline()` (lines 59-61) and `attachTimelineEvents()` (lines 66-101), `src/styles/app.css` `#tl` (line 68).

**Now:**
- The marker is a 2 px line from `TY - 6` to `AY`, with a small triangle on top at `TY - 12`.
- Pressing anywhere below y = 66 already picks a month and drags (lines 92-99), but nothing shows that the marker can be dragged.

**Build:**

- Draw a visible handle where the triangle is now: a rounded ink rectangle about 12 × 16 px, centred on the marker at the top, with two short white grip lines, like the frame handles (`.wh`, line 27). Keep the 2 px line beneath it.
- Add a transparent hit rectangle at least 16 px wide, centred on the line, covering the handle and the full line height. Give it a class such as `mk`.
- Cursors: `grab` on hover over the handle or hit area. `grabbing` on `#tl` while dragging. Set the drag cursor with a class on the `svg`, such as `.dragging`, not on the redrawn elements. `drawTimeline()` replaces `innerHTML` on every month change, so per-element styles are lost mid-drag.
- Dragging uses the existing pick logic: the month changes and `setMonth` runs as the pointer crosses each month. Pressing the handle must not jump the month before the pointer moves.
- Keep `role="slider"` on `#tl`. Add `aria-valuetext` with the current month label, for example "Oct 2005", updated in `drawTimeline()`.

**Done when:**
- Hovering the marker shows the grab cursor.
- You can grab the marker on the first try and drag it smoothly across months, and the map and status pill update each month.

### Step 10. M4: keep the two timeline markers aligned

**Files:** `src/timeline.js`.

**Now:**
- The "All years" marker is at `nx(state.ym) + .5` (line 28). That is the left edge of the month.
- The detail marker is at `dx(state.ym) + bw / 2` (line 60). That is the centre of the month.
- The two rows use different scales, so the markers sit at different x positions. Nothing links them visually. The "All years" marker cannot be dragged.

**Build:**

- Put the "All years" marker at the **centre** of its month: `nx(state.ym) + (wdt / N) / 2`.
- Draw a thin connector (1 px, ink, about 50% opacity) from the bottom of the "All years" marker (`NY + NH`) to the top of the detail handle (step 9). Where the x positions differ, draw it as a straight diagonal.
- Make the "All years" marker draggable:
  - Give it its own hit rectangle, at least 16 px wide and the height of the box.
  - Draw the hit rectangle after `#wf`, so it wins over the frame drag.
  - On drag, convert the pointer x with the overview scale (`k2` in `attachTimelineEvents`), round to a month, clamp to the region's range, and call `onPickMonth(k)`.
  - `setMonth()` already moves the detail window when the month leaves it (`src/region.js` lines 39-43).
- Both markers are drawn in the same `drawTimeline()` call, so they always update in the same frame. Keep it that way.
- Note in `NOTES.md` that the team still has to confirm what "aligned" means (same month, linked by the connector, as the design doc proposes).

**Done when:**
- Dragging either marker keeps both on the same month, with no lag.
- Each marker sits exactly on its month's centre.
- The connector links them.
- Dragging the frame and its edge handles still works as before.

### Step 11. E3: copy citation with confirmation

**Files:** `src/panel.js` line 143 (`#copyc`), `public/data/sources.json`.

**Now:**
- It copies `` `${sc.citation || ''} ${sc.doi || ''}` `` with no feedback.
- AGRRA and FRRP have no DOI, so a trailing space is copied.

**Facts checked:** in this data, no site has more than one survey source in the same month. So the source of `sample[0]` is the source of every survey shown in the panel.

**Build:**

- Copy `citation`, then a space and `doi` if there is one. Otherwise add a space and `url` if there is one. AGRRA has `https://www.agrra.org`, and FRRP has `https://ocean.floridamarine.org/FRRP/`. Trim the result.
- After `navigator.clipboard.writeText` resolves, change the button text to "Citation copied" for 2 seconds, then back to "Copy citation". Clear any earlier timer if the button is clicked again.
- If the clipboard call fails or is missing, show "Copy failed" for 2 seconds instead.
- Add `aria-live="polite"` to the button so screen readers hear the change.

**Done when:**
- For Cane Bay (Donner et al. 2017), pasting gives Donner's citation followed by `https://doi.org/10.1371/journal.pone.0175490`.
- For an AGRRA site, pasting ends with the AGRRA URL.
- The label changes for 2 seconds after each click.

### Step 12. E2: coral loading animation

**Files:** `src/panel.js` `skeletonChart()` (line 67) and `loadChart()` (lines 70-95), `src/styles/app.css` (`.skel`, line 213).

**Build:**

- Replace `skeletonChart()` with a loading block the same height as the chart (134 px), so the panel does not jump when the chart arrives:
  - A small inline SVG of a simple branching coral, about 56 px tall, centred.
    - Draw it in grey (`--d1`, `#9AA3AC`), with rounded strokes or fills and three to five branches.
    - Bonus requested by the team: a friendly face on the trunk, two small ink dots and a short smile arc.
    - Keep it simple. No photo, no external file.
  - Under it, the caption "Loading temperature from NOAA…" using the `.cap2` style, centred.
- Animation: a gentle sway. Rotate about ±3° around the base (`transform-origin: 50% 100%`), with `ease-in-out` and a period of about 3 s, repeating.
- Reduced motion: `@media (prefers-reduced-motion: reduce) { animation: none }`. The coral stays still.
- Failure text (line 93) becomes exactly: "Daily temperature couldn't load. The values below are from the survey data."
- The four temperature rows already render while loading. Keep that.
- Remove the `.skel` CSS if nothing else uses it.

**Done when:**
- Opening a non-Cane-Bay site shows the swaying coral and caption until the chart draws. To slow the request, throttle the network in dev tools.
- With reduced motion on, the coral is still.
- If NOAA is blocked (for example, block `pae-paha.pacioos.hawaii.edu` in dev tools), the new failure text shows and the four rows stay.

### Step 13. E4: remove "Substrate name"

**Files:** `src/panel.js` line 131.

**Build:** delete the `<dt>Substrate name:</dt><dd>…</dd>` pair from Details. Leave Exposure, Depth and Bleaching comments. Leave `details.json` as it is until step 15.

**Done when:** the Cane Bay panel's Details shows Exposure, Depth and Bleaching comments, and no Substrate name.

### Step 14. H4: smooth play bar and year marker

**Files:** `src/global.js` `buildYears()`, `setYear()`, `togglePlay()` and `scrub()` (lines 60-109).

**Now:**
- `setYear()` moves the marker line `#gmk` straight to the year's centre.
- Play steps every 900 ms with `setInterval`.
- Dragging snaps the marker to each year.

**Build:**

- **Separate the marker position from the year.** Add `setMarkerPos(t)`, where `t` is a fractional year index (0 = `FIRST_YEAR`, from step 1d). It sets `#gmk` to `x = (t + 0.5) / GY.length * 1000`. `setYear(y)` still sets the year, the `#yr` label and the bubbles.
- **Play:** replace `setInterval` with a `requestAnimationFrame` loop.
  - Each year lasts 900 ms. During those 900 ms, the marker moves linearly from the year's centre to the next year's centre.
  - Call `setYear` as the marker reaches each new year, so the H2 morph (400 ms) runs at the start of each year and finishes well before the next.
  - After `LAST_YEAR`, jump straight to `FIRST_YEAR` without gliding backwards across the bar.
  - Pause stops the loop and leaves the marker on the current year's centre.
- **Drag:** while the pointer is down, the marker follows the pointer exactly, with no snapping. Call `setYear` only when the pointer crosses into a new year (the `Math.floor` logic in `scrub()`). On release, ease the marker to the chosen year's centre over about 150 ms.
- **Arrow keys** on `#gsv`: move one year and glide the marker over about 300 ms.
- **Reduced motion:** the marker jumps to each year's centre with no glide, and play still steps every 900 ms.
- Dragging or pressing an arrow key while playing stops play first.

**Done when:**
- Pressing play shows the marker moving steadily across the bar with no jumps, and the bubbles morphing in step, one year every 900 ms.
- Dragging moves the marker smoothly, and the bubbles change as each year boundary is crossed.

### Step 15. E5: add turbidity (data check first)

**Gate. Do this check before writing any code:**

- The cleaned CSV has a `Turbidity` column: 23,132 of 23,136 surveys have a value. The values run from 0 to 1.28, with a median of 0.056.
- These numbers fit a satellite light-attenuation measure, likely Kd490 in m⁻¹, and not a diver measurement. This is not confirmed.
- Confirm the meaning and unit from the database's own documentation: the Global Coral-Bleaching Database paper, van Woesik and Kratochwill 2022, *Scientific Data*, <https://doi.org/10.1038/s41597-022-01121-y>, and its dataset page.
- Write what you found, with the source, in `NOTES.md`.
- **If you cannot confirm the unit from a source, stop and ask the user.** Do not label it from a guess.

**Data (after the check passes):**

- Use the cleaned CSV, `data-raw/bleaching_cleaned.csv`.
- Run `python3 scripts/prep_v5.py data-raw/bleaching_cleaned.csv /tmp/v5check` first. Confirm that all four output files match `public/data/` (as regenerated in step 1b) byte for byte. If they don't, stop and ask.
- Edit `scripts/prep_v5.py`, at the `tab(...)` call and the `det=dict(...)` line:
  - Add `tur=col('Turbidity',4)` to the `det` dict. The order matches the samples, like `smin` and `smax`.
  - Remove `subT` and `sub`. Step 13 removed their only use.
  - Update the docstring.
- Regenerate into `public/data/`. Only `details.json` should change. Check that the other three files are unchanged.
- Leave `handover-v4/` untouched.
- Update the `details.json` row in this spec's section 4.

**Panel:**

- In Details, add a "Turbidity:" row where Substrate name was. The order becomes Exposure, Depth, Turbidity, Bleaching comments.
- Value: the mean of `T.tur` over the site's samples that month, shown to 3 decimals with the confirmed unit, for example `0.035 m⁻¹` for Cane Bay.
- Add a short plain-language hint in the confirmed meaning, in the same `dd`, muted, in parentheses. For example: "(satellite measure of water clarity; higher is murkier)". Adjust the words to match what the source says.
- No value: "Not recorded".

**Done when:**
- Cane Bay (Oct 2005) shows a Turbidity value with its unit. The raw value there is 0.0352.
- A site with no value shows "Not recorded". Only 4 of the 23,136 samples have no turbidity, so find one with a quick script.
- `git diff --stat public/data` lists only `details.json`.

### Step 16. H7: make the homepage clearly about corals

The team asked you to take a first pass at this, **and to keep it under control**. The homepage should look like v4 with two small additions, not a new design. Do not add illustrations, gradients, new fonts, animation or extra cards. If a choice is unclear, pick the quieter option.

Build the design doc's recommendation, options A and B. Do not build option C (coral photo), which waits for licensed photos from the team. Do not build option D (a separate homepage colour scheme).

**Files:** `src/template.js` (lines 15-16, the "Global Coral Bleaching" card), `src/map.js` `initMap()` (the `bg` background layer, line 20), `src/mode.js` `setMode()`, `src/styles/tokens.css`, `src/styles/app.css`.

**A. Headline line.**

- Add one line under the "Global Coral Bleaching" heading: "Where and when coral reefs bleached, 1998 to 2019."
- Build the years from `FIRST_YEAR` and `LAST_YEAR` (step 1d), so the line stays true if the data changes.
- Keep the existing line "Click an eco-region to begin or search below" under it.
- Style it as a subheading: about 15 px, weight 600, ink colour, between the `h2` and the existing `p`.
- The existing `@media (max-height:760px)` rule hides `.lcard p` on short screens. Keep the new line visible there. It is the coral message, so it matters more than the instruction line.

**B. Ocean tint.**

- On the homepage only, fill the map background (the ocean) with a pale blue instead of white. Keep the beige land (`#E9E2CF`) and coast lines.
- Add a token, for example `--ocean:#EAF2F7`. Choose the final value so that:
  - It reads as sea at a glance.
  - It does not look like a temperature colour. The temperature scale's lightest blue is `#B6C9CF`, so stay clearly lighter and less saturated than that.
  - All four class colours stay easy to tell apart on it, including None (`#D9DEE3`). Bubbles have a white border and a dark ring, which helps. Check by eye at 100% zoom.
  - The italic ocean labels (`.olab`, with a white glow) stay readable. Adjust the glow if needed.
- Switch it in `setMode()` with `state.map.setPaintProperty('bg', 'background-color', …)`: the tint for `global`, white for `region`. The region page keeps its white sea, because the temperature layer is drawn on it and uses blue for cooler water.
- `setMode` can run before the map exists. Guard it, as in step 8.
- Data colours do not change (rule 4).

**Record in `NOTES.md`:** the headline wording and the ocean colour you chose, as suggestions for the team to confirm. The design doc left both to the team.

**Done when:**
- The homepage card shows the coral headline line at 1280, 1440 and 1920 px wide, and on a short window under 760 px tall.
- The homepage sea is pale blue. Entering a region turns it white. Going back makes it blue again.
- All four class colours are distinct on the blue at 2005 and 2016.
- No colour in `DOTC`, `BAL` or the class tokens changed.

### Step 17. F3: Learn More content

**Files:** `src/template.js` lines 60-65 (`<section class="learn">`), `src/styles/app.css` (`.learn`, `.chap`, lines 201-202), `src/citations.js`.

**Now:** four placeholder chapters ("What a reef does", "What bleaching looks like", "How the oceans are warming", "Where it is worst"). Two of them say "Existing story chapters continue here".

**Build:** replace them with the design doc's four chapters, using format A: short text blocks in the existing `.chap` layout, with an eyebrow (`.k`), a heading and a paragraph. Keep the look exactly as it is now.

| Eyebrow | Heading | What it must say |
| --- | --- | --- |
| Corals | What is a coral? | Corals are animals. Tiny algae live inside their tissue and give them food and colour. |
| Bleaching | What is bleaching? | Under stress, mostly heat, corals push out their algae and turn white. A bleached coral is still alive but starving. It can recover if conditions improve, or die if they don't. |
| Heat | Why heat causes it | Explain "temperature vs normal" (how much warmer the sea is than usual for that time of year) and "heat stress" (heat that builds up over weeks, in °C-weeks). These are the two ideas on the region page. NOAA's alert levels on the panel are 4 and 8 °C-weeks. |
| This map | How to read this map | Bubbles are eco-regions. The number is surveys that year. The colour is the most common bleaching class. Size compares regions within the year. The year bar plays through time. Explain why the site shows four classes and not percentages: surveys measured bleaching in different ways, so only the classes can be compared. |

Rules for the text:

- Two or three short sentences per chapter. Short sentences, one idea each, no em dashes (rule 5). Plain words for a general reader.
- **State only facts you can source.** Use reputable sources, such as NOAA Ocean Service, NOAA Coral Reef Watch, or the Great Barrier Reef Marine Park Authority. Chapter 4 describes this site, so it needs no outside source.
- Do not claim anything the data cannot show. In particular, never say whether a reef recovered (see E6). Do not give global percentages or statistics.
- Add each outside source to the Citations dialog (`src/citations.js`) under a heading "Learn More sources".
- List every source per chapter in `NOTES.md`, so the team can check them.

**Photos:** the design doc asks for one photo per chapter, with a licence and credit. Do not add photos yourself. Leave the chapters text-only, and note in `NOTES.md` that the team still needs to supply licensed photos (for example from Ocean Image Bank).

**Learn More button:** keep it, and keep it scrolling to this section (F2 keeps it as a shortcut).

**Done when:**
- Scrolling down the homepage shows the four new chapters in the existing layout, with no placeholder text left.
- Every outside fact has a source in `NOTES.md` and in the Citations dialog.
- No percentage or recovery claim appears.

### Step 18. M6: slightly larger timeline text

**Files:** `src/timeline.js` `drawTimeline()`.

The team asked for a small bump: one pixel more for every text size in the timeline.

| Text | Line | Now | New |
| --- | --- | --- | --- |
| Row titles ("All years", "Temp. vs normal", "Surveys per month") | 20, 32, 36 | 12 | 13 |
| Row sublabels ("drag the frame", "at survey sites") | 20, 32 | 11 | 12 |
| Year labels under the "All years" box | 29 | 10 | 11 |
| Season names | 49 | 11 | 12 |
| Year labels on the detail axis (seasons view) | 52 | 12 | 13 |
| "Seasons shown for the … hemisphere" | 53 | 10.5 | 11.5 |
| Year labels on the detail axis (years view) | 57 | 11 | 12 |

- The label column is 118 px wide (`L = 118`). At 13 px, "Surveys per month" measures about 111 px, so it fits. Do not change `L` unless a check below fails.
- Text baselines may need a 1 px nudge so labels don't touch the bars or each other. Keep the timeline's 200 px height (`#tl`, `app.css` line 68).

**Done when:** at 1280, 1440 and 1920 px wide, every timeline label is fully visible, does not overlap its neighbours, and is one pixel larger than before. Compare with the step 1 baseline.

### Step 19. Final checks

- `npm run build` succeeds.
- Search the built `dist/` for "%" next to bleaching words and for "Percent". Nothing new may appear, compared with the v4 notes in `NOTES.md` step 10.
- `window.APP` is absent from the production build.
- Check at 1280, 1440 and 1920 px wide:
  - The homepage at the top and scrolled to Learn More.
  - The search list open.
  - Hispaniola Oct 2005 with Cane Bay open.
  - The World view.
- Check with reduced motion on.
- Go through every "Done when" in steps 1 to 18 once more.
- Finish the `## v5 build log` in `NOTES.md`.
- Report to the user (section 5).

## 4. Data reference (after step 1b; `details.json` changes again in step 15)

Source: `bleaching_cleaned.csv`, 23,136 surveys from 1998 to 2020 at 10,959 sites.

| File | Used for |
| --- | --- |
| `public/data/regions.json` | 112 regions, of which 111 are not "Unassigned". `yearly` = `[year, surveys, severeCount, dominantClass]`. Bubbles use `surveys` for the number and `dominantClass` for the colour. |
| `public/data/samples.json` | Columnar sites and samples. `samples` = `site, date, cls, src, imp, depth, ssta, dhw`. `cls` comes from `Bleaching_Severity`. There is no `pb`. |
| `public/data/details.json` | Aligned to samples: `expT, exp, subT, sub, comT, com, smin, smax`. After step 15: `expT, exp, comT, com, smin, smax, tur`. |
| `public/data/sources.json` | `survey_sources[]` with `code, label, citation, doi, url, surveys`. |

## 5. When you finish

Give the user a short summary with:

- What changed, item by item, with the commit for each.
- The result of every "Done when" check.
- The open questions you wrote in `NOTES.md`. At least:
  - H3 scale (pure area or the softer scale).
  - Whether the year bar should include 2020 (45 surveys, no temperature values).
  - Which year other regions' bubbles show on the region page.
  - F1 year behaviour.
  - What "aligned" means for M4.
  - The confirmed turbidity unit.
- A reminder that nothing has been pushed, and that pushing to `main` deploys the live site.
