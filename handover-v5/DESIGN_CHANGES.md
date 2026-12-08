# Coral-lytics design changes (v5)

Dec 7, 2026 · @Shaurya

## How to read this doc

This doc lists changes to the deployed v4 site only. It does not redesign the site. Anything not listed here stays as it is in v4.

Each item has an ID, a tag and a priority.

- **Decided:** a specific change the team agreed on. Ready to build.
- **Open:** the team wants options. Each one lists alternatives and a recommendation. The team picks one, then it becomes Decided.
- **Parked:** worth keeping, not for this round.
- **No change:** a question the team discussed and chose to keep as is. Listed so nobody reopens it.

Priority: **P1** must ship this round, **P2** should ship, **P3** nice to have.

Each item says where it is, what v4 does now, what changes, why, and how to check it is done.

Status: homepage and user flow reviewed on 7 Dec. Map interaction and other areas come in later sessions.

## Baseline: the deployed v4 homepage

The baseline is the `handover-v4` spec that Claude Code built from. If the live site differs from it, the live site wins. Note the difference here.

| Element | What v4 does |
| --- | --- |
| Top bar | "Coral-lytics" wordmark. |
| Search card | "Global Coral Bleaching" card, top left, with an eco-region search box. The list appears only after typing. |
| Legend | "Severity Aggregation" card, top right: None, Mild, Moderate, Severe. |
| World map | One bubble per eco-region for the selected year. The number is surveys that year. The colour is the region's average class. Click a bubble to open that region. |
| Bubble size | Scaled against the whole database, so one large region (for example 587 surveys) dwarfs the rest. |
| Zoom | + and − buttons on the map. |
| Play bar | Play button and a year histogram along the bottom. Bars show surveys per year, with the severe share dark. Dragging or playing changes the year. |
| Year change | Bubbles swap instantly when the year changes. The year marker jumps from bar to bar. |
| Learn More | A button under the map scrolls to placeholder chapters. |

## 1. Homepage

Six homepage items are settled: four changes and two decisions to keep things as they are. One item, making the page read as being about corals, is open.

| ID | Change | Tag | Priority |
| --- | --- | --- | --- |
| H1 | Show the eco-region list when the search box is clicked | Decided | P1 |
| H2 | Morph bubbles between years instead of swapping them | Decided | P1 |
| H3 | Size bubbles against the selected year only | Decided | P1 |
| H4 | Make the play bar and year marker move smoothly | Decided | P2 |
| H5 | Keep the + and − zoom buttons | No change | — |
| H6 | Keep overlapping bubbles as they are | No change | — |
| H7 | Make the homepage clearly about corals | Open | P2 |

### H1. Show the eco-region list on click

- **Where:** search box in the "Global Coral Bleaching" card.
- **Now:** the list appears only after the user types.
- **Change:** clicking or focusing the box opens the full list of eco-regions straight away. The list is scrollable, sorted A to Z, with the survey count on the right. Typing then filters it, as now.
- **Why:** users don't know the eco-region names, so they can't start typing.
- **Done when:** clicking the empty box shows all eco-regions. Arrow keys, Enter and Escape still work.

### H2. Morph bubbles between years

- **Where:** bubbles on the world map.
- **Now:** when the year changes, bubbles disappear and reappear instantly.
- **Change:** animate each change over about 400 ms.
  - A region present in both years grows or shrinks, and its colour blends to the new class.
  - A region new this year fades and scales in from zero.
  - A region missing this year fades out.
  - The number inside updates at the end of the animation.
- **Why:** abrupt swaps make it hard to follow what changed from one year to the next.
- **Done when:** dragging across years shows bubbles growing, shrinking and fading, with no flashing. With reduced motion turned on in the OS, changes stay instant.

### H3. Size bubbles against the selected year

- **Where:** bubbles on the world map.
- **Now:** size is scaled against the largest count in the whole database, so one big region dominates.
- **Change:** scale size against the largest region count **in the selected year**. Use area, not radius, so a bubble with twice the surveys has twice the area. Keep the current smallest and largest sizes.
- **Why:** within a year, the team wants to compare regions fairly. One outlier year should not shrink everything else.
- **Trade-off:** two bubbles of the same size in different years can hold different counts. The number inside each bubble still gives the real count. Add one line to the legend: "Bubble size compares regions within this year."
- **Done when:** in every year, the largest bubble is the same size, and the number inside matches the survey count.

### H4. Smooth play bar and year marker

- **Where:** play bar along the bottom.
- **Now:** during play and dragging, the dark year marker jumps from bar to bar.
- **Change:** the marker glides between years. During play, each year lasts long enough for the H2 animation to finish (about 900 ms per year). When dragging, the map updates when the marker crosses into a new year.
- **Why:** the team found the current play "abrupt". It should read as one continuous story.
- **Done when:** pressing play shows the marker moving steadily and the bubbles morphing in step, with no jumps.

### H5. Keep the zoom buttons (no change)

The team discussed removing + and − from the homepage. They stay, so a user who zooms in can always get back out.

### H6. Keep overlapping bubbles (no change)

The team checked the overlapping bubbles in East Asia. They are legible, so they stay. This closes the overlap question from the v4 handover.

### H7. Make the homepage clearly about corals (open)

- **Problem:** the homepage does not make it obvious that the site is about corals. The map, grey dots and white background could be about anything.
- **Constraint:** data colours must not change. Grey to black means bleaching class. Red and blue mean temperature. A new accent must not look like either.

| Option | What it is | Pros | Cons |
| --- | --- | --- | --- |
| A. Headline line | Add one line under "Global Coral Bleaching", for example "Where and when coral reefs bleached, 1980 to 2019." | Cheapest. Clearest. | Text only. Little visual change. |
| B. Ocean tint | Fill the ocean pale blue instead of white. Keep the beige land. | Instantly reads as a sea map. Doesn't touch data colours. | Grey dots need a check for contrast on blue. |
| C. Coral photo | Add a coral photo or illustration to the search card or behind Learn More. | Strongest coral signal. | Needs a licensed photo with credit. Can clutter the map. |
| D. Homepage colour scheme | A separate palette for the homepage chrome (teal or coral accent). | Distinct look. | Coral pink can be read as "warm". Two schemes across pages feel inconsistent. |

**Recommendation:** A plus B now. Use C inside the Learn More section (see F3), not on the map. Skip D.

**Team to decide:** which options, and the exact headline wording.

## 2. User flow

Two flow changes are decided: the wordmark goes home, and scrolling reaches Learn More. The Learn More content is open.

| ID | Change | Tag | Priority |
| --- | --- | --- | --- |
| F1 | Clicking "Coral-lytics" returns to the homepage from any screen | Decided | P1 |
| F2 | Scrolling down reaches Learn More without a click | Decided | P1 |
| F3 | Write the Learn More content, starting with what coral bleaching is | Open | P2 |

### F1. Wordmark returns to the homepage

- **Where:** "Coral-lytics" in the top bar, on every screen.
- **Now:** the wordmark is not a link. Users go back only through "Back to Global View".
- **Change:** make the wordmark a link to the first screen: the global view, scrolled to the top, any open panel closed. Show a pointer cursor on hover.
- **Why:** clicking the logo to go home is what users expect on any website.
- **Team to decide:** keep the year the user was on, or reset to the default year. Recommendation: keep it, so the user doesn't lose their place.
- **Done when:** from a region page with a site open, clicking the wordmark lands on the homepage top.

### F2. Scroll down to reach Learn More

- **Where:** homepage, below the map.
- **Now:** users must click "Learn More" to reach the chapters below.
- **Change:** scrolling the page moves down to the Learn More section. Keep the button as a shortcut.
- **Catch:** the map currently uses the scroll wheel to zoom. When the cursor is over the map, scrolling zooms instead of moving the page. The map fills most of the screen, so this blocks F2.
- **Fix (recommended):** turn on MapLibre's cooperative gestures on the homepage map. Plain scrolling moves the page. Ctrl + scroll (Cmd + scroll on Mac) zooms the map. A short hint appears when someone scrolls over the map. The + and − buttons (H5) also still zoom.
- **Alternative:** stop wheel zoom on the homepage completely, leaving zoom to + and − only. Simpler, but people who expect wheel zoom lose it.
- **Why:** scrolling is how people expect to read further down a page.
- **Done when:** with the cursor anywhere on the homepage, scrolling down reaches Learn More. Ctrl + scroll still zooms the map.

### F3. Learn More content (open)

- **Now:** Learn More holds placeholder chapters.
- **Problem:** the site never explains what coral bleaching is, so visitors land on a map without context.
- **Proposed chapter outline (for the team to edit):**
  1. **What is a coral?** Corals are animals that live with algae inside them.
  2. **What is bleaching?** Under stress, corals push out their algae and turn white. A bleached coral is still alive, but starving.
  3. **Why heat causes it.** Explains temperature vs normal and heat stress, the two ideas used on the region page.
  4. **How to read this map.** Bubbles, classes, the year bar, and why bleaching is shown as classes and not percentages.
- **Format options:**
  - A. Short text blocks with one photo each. Quick to write.
  - B. Scroll-driven story, where each chapter changes a graphic as you scroll. Richer, but much more work.
- **Recommendation:** A for this round. Each chapter: two or three short sentences and one photo with credit.
- **Team to provide:** sources for each fact, and photos with licences (for example Ocean Image Bank).

## 3. Map interaction

The region page gets five map and timeline changes and six event panel changes. Three items are open: timeline scrolling, timeline font size and site recovery. Temperature load time is open on method only; it must get faster.

### 3a. Map and timeline

| ID | Change | Tag | Priority |
| --- | --- | --- | --- |
| M1 | Hide the region's bubble while you are inside that region | Decided | P1 |
| M2 | Add a World button next to Region | Decided | P1 |
| M3 | Make the month marker easy to grab and drag | Decided | P1 |
| M4 | Keep the two timeline markers aligned | Decided | P1 |
| M5 | Move through time by scrolling, not only clicking | Open | P2 |
| M6 | Larger text in the timeline | Open | P3 |

#### M1. Hide the region bubble inside its region

- **Where:** region page map.
- **Now:** after clicking a region bubble and zooming in, the bubble with the region total stays on the map, on top of the survey dots.
- **Change:** hide the bubble for the region you are in. Show it again when you leave the region (Back to Global View, World, or the wordmark).
- **Why:** inside a region, the individual survey dots replace the total. The bubble only covers them.
- **Done when:** after entering Hispaniola, no Hispaniola bubble is visible. Going back shows it again.

#### M2. Add a World button

- **Where:** map controls, next to the Region button.
- **Now:** only Region (zoom to this region) and + / −.
- **Change:** add a "World" button that zooms out to the whole tropics. It stays on the region page; it does not go back to the homepage.
- **Why:** users want to zoom out in one click to see where they are.
- **Team to decide:** after zooming out, should the other regions' bubbles show? Recommendation: yes, and clicking one switches region.

#### M3. Easier-to-drag month marker

- **Where:** the black line with the arrow in the timeline rows ("Temp. vs normal" and "Surveys per month").
- **Now:** it is thin and hard to grab, so users click instead of dragging.
- **Change:** add a visible handle on the marker and a hit area at least 16 px wide. Show a grab cursor on hover and a grabbing cursor while dragging. The map updates as the marker crosses each month.
- **Done when:** a user can grab the marker on the first try and drag it smoothly across months.

#### M4. Keep the two markers aligned

- **Where:** the marker in the "All years" box and the marker in the rows below.
- **Now:** when you drag one, the other does not line up visually.
- **Rule:** both markers always point at the same month. Dragging either one moves the other in the same frame.
- **Change:** fix any pixel offset so each marker sits exactly on its month. Draw a thin connector from the "All years" marker down to the detail rows, so the link between them is visible.
- **Note:** the two scales differ. The top box shows all years and the rows show a shorter window. So the markers can't share one screen position, but they always show the same month.
- **Team to confirm:** this matches what you mean by "aligned".
- **Done when:** dragging either marker keeps both on the same month, with no lag.

#### M5. Scroll through time (open)

- **Problem:** in the "All years" box, clicking jumps the marker and highlights the year labels. The team wants to move through time more fluidly.
- **Options:**
  - A. Drag only: the marker has a handle, as in M3. Clicking still jumps.
  - B. Scroll: with the cursor over the timeline, scrolling or a trackpad swipe moves one month per step. Shift + scroll moves one year.
  - C. Both A and B.
- **Recommendation:** C. Also stop the year labels from highlighting on click.

#### M6. Larger timeline text (open)

- **Now:** year labels and row labels are small (about 10 to 11 px).
- **Proposal:** year labels 12 px, row labels 13 px. Check that the labels still fit at 1280 px wide.
- **Team to decide:** accept, or test at 13 and 14 px first.

### 3b. Event panel (right side)

| ID | Change | Tag | Priority |
| --- | --- | --- | --- |
| E1 | Make temperature load almost instantly | Open (method) | P1 |
| E2 | Show a loading animation while temperature loads | Decided | P1 |
| E3 | Copy citation copies that survey's source and confirms it | Decided | P1 |
| E4 | Remove "Substrate name" from Details | Decided | P2 |
| E5 | Add turbidity to Details | Decided, pending a data check | P2 |
| E6 | Show whether a site recovered | Open (recommend: don't) | — |

#### E1. Faster temperature (open on method)

- **Now:** each click on a site calls NOAA's server live. A cold request can take over 15 seconds.
- **Goal:** the temperature chart appears almost instantly.
- **Size of the job:** 17,351 survey site-and-date pairs after 1985 (11,055 sites). At 61 days each, that is about 1.06 million values.

| Option | How it works | Speed for users | Cost |
| --- | --- | --- | --- |
| A. Precompute everything | A one-off script downloads the 61-day trace for every survey and saves one file per region. The site loads a region's file when the region opens. | Instant after the region loads. | Script runs for several hours, once. About 7 MB in total. The largest region (3,311 surveys) is about 1.4 MB, roughly 400 KB compressed. |
| B. Cache and prefetch | Keep live calls, but start them when the user hovers a dot, and remember results. | Faster on repeat clicks. First click is still slow. | Small code change. |
| C. Caching proxy | A small server in front of NOAA that stores answers. | Fast after the first person asks. | Needs a server to run and pay for. |

**Recommendation:** A. Keep B as the fallback for any survey the script missed. The live NOAA call stays only for that fallback.

#### E2. Loading animation

- **Now:** the chart area is blank while temperature loads. It looks broken.
- **Change:** while loading, show a small coral illustration in the chart area with the text "Loading temperature from NOAA…".
  - Design: a simple, friendly branching coral in grey that gently sways or "breathes". Bonus from the team: make it a happy coral with a small smile.
  - Keep the four temperature rows visible during loading. They come from the survey data and are ready at once.
  - If loading fails: "Daily temperature couldn't load. The values below are from the survey data."
  - With reduced motion on, the coral stays still.
- **Note:** if E1 option A ships, this mostly shows only on the first load of a region.

#### E3. Copy citation

- **Where:** "Copy citation" at the bottom of the panel.
- **Change:** copies the full citation of **this survey's source** (with DOI) to the clipboard. The button text changes to "Citation copied" for about 2 seconds, then changes back.
- **Done when:** pasting after the click gives the right citation for that survey's source.

#### E4. Remove "Substrate name"

Delete the "Substrate name" row from Details. It adds little for the reader.

#### E5. Add turbidity

- **Change:** add a "Turbidity" row to Details, in place of Substrate name.
- **Data:** the source dataset has a `Turbidity` column. The data prep needs a small change to include it.
- **Check first:** the unit and what it measures. It is likely a satellite measure of water clarity, not something divers measured. The label must say what it is and give the unit.
- **Done when:** the row shows a value with its unit, or "Not recorded".

#### E6. Did the site recover? (open, recommend: don't)

The team will add this only if the data can support it with certainty. It can't.

- **Why we can't be certain:**
  - A later survey showing less bleaching can mean the coral recovered. It can also mean the bleached coral died, because dead coral is not counted as bleached.
  - Later surveys often come from a different source or method, so classes aren't comparable.
  - Repeat surveys may cover a different patch of reef at the same site.
  - Most sites have no later survey at all.
- **History:** a "Did it recover?" tab was built on 3 Dec and removed for these reasons.
- **Recommendation:** don't add a recovery verdict. Move this to Parked.
- **Safe alternative, if the team still wants something:** a plain list, "Other surveys at this site", with date, class and source only. One line underneath: "This list doesn't show whether coral recovered or died."

## 4. Other

Not reviewed yet. Covers changes that cut across pages: wording, loading speed, mobile, citations and styling.

## Decision log

| Date | Decision | Why |
| --- | --- | --- |
| 7 Dec 2026 | Keep overlapping homepage bubbles (H6). | They are legible. |
| 7 Dec 2026 | Keep + and − zoom on the homepage (H5). | Users who zoom in need a way back out. |
| 7 Dec 2026 | Size bubbles per year (H3). | One large region was shrinking all the others. |
| 7 Dec 2026 | Doc scope: changes to deployed v4 only. | The team is refining the live site, not redesigning it. |

Also on 7 Dec 2026: the team confirmed F1 applies on the region page too, so the wordmark returns home from there. Temperature must load almost instantly (E1). Only the method is still open.
