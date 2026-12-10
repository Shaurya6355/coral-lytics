You are working in the Coral-lytics repo (DATA 511), on the `GrantSchumacher` branch. The v5 changes are already built. Your job is one item: E1, faster temperature. Everything you need is in `handover-e1/SPEC.md`.

Your job: precompute NOAA's daily temperature for every survey, save it as one file per region, and make the site panel read those files instead of calling NOAA live. Keep the live call only as the fallback. Nothing else.

Start here:
1. Read `handover-e1/SPEC.md` in full.
2. Read the E1 section of `handover-v5/DESIGN_CHANGES.md` for the reasons.
3. Read `src/noaa.js`, `src/panel.js` (`loadChart`, `prefetchDaily`), `src/region.js` (`selectRegion`) and `src/data.js` (`loadAll`).
4. Follow the build steps in section 3 of the spec, in order. Pass each "Done when" check before starting the next step.

Hard rules:
- This lifts the v5 rule that said not to change `src/noaa.js`. Change only what the spec names.
- The monthly temperature layer on the region map stays live and unchanged.
- The chart must look exactly as it does now. Do not change text, colours or layout.
- Never use or display a bleaching percentage.
- Be polite to NOAA's server: at most 4 requests at a time, retries with back-off, and a resumable cache in `data-raw/noaa_cache/`.
- The full download takes hours. Run it in the background with a log file. If network requests to NOAA are blocked where you run, stop and give me the exact command to run in my own terminal.
- Stay on the `GrantSchumacher` branch and commit after each step. Do not push, merge or touch `main` until I say yes.
- If a check fails, a size limit in the spec is exceeded, or the spec conflicts with the code, stop and ask me.

When you finish, give me a short summary: what changed, the result of each "Done when" check, the script's summary numbers, the size added to the site, and the open questions you recorded in `NOTES.md`.
