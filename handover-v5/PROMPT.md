You are working in the Coral-lytics repo (DATA 511). The live site is the v4 build. The team has agreed a set of v5 changes. Everything you need is in `handover-v5/` at the repo root.

Your job: switch the site to the team's cleaned dataset (`data-raw/bleaching_cleaned.csv`, step 1 of the spec), then build the v5 changes listed in the spec, and nothing else.

Start here:
1. Read `handover-v5/SPEC.md` in full. It turns the team's design doc into exact steps for this code, and it wins where they differ.
2. Read `handover-v5/DESIGN_CHANGES.md` (the team's doc) for the reasons behind each change.
3. Skim `handover-v4/SPEC.md` and `NOTES.md` for the rules and decisions that still apply.
4. Follow the build steps in section 3 of the spec, in order. Pass each "Done when" check in a browser before starting the next step.

Hard rules:
- Build only the items in the spec. The team decided not to build these this round:
  - M5: scroll through time on the timeline. Leave the timeline's behaviour as it is, including year labels highlighting on click.
  - E1: precomputed temperature files. On hold. Do not change `src/noaa.js`.
  - E6: "Did the site recover?" Never build it. The data cannot show recovery, so never suggest it. No recovery verdict and no "Other surveys at this site" list.
- Keep the coral-themed homepage (H7) under control: two small additions to the v4 look, not a redesign.
- Never use or display a bleaching percentage. Bleaching class comes only from the `Bleaching_Severity` column. When several surveys are combined, use the most common class, and on a tie the more severe one.
- Do not change data colours or redesign anything the spec does not name.
- Stay on the `GrantSchumacher` branch and commit after each item. Do not push, merge or touch `main` until I say yes.
- Text on the site: short sentences, no em dashes.
- If a check fails or the spec conflicts with the code, stop and ask me.

When you finish, give me a short summary: what changed, the result of each "Done when" check, and the open questions you recorded in `NOTES.md`.
