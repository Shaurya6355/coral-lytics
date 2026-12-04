You are working in the Coral-lytics repo (DATA 511, team Coral Crew). The code in this repo is an older version. The team has since approved a new design, and everything you need for it is in the `handover-v4/` folder at the repo root.

Your job: rebuild the site so it matches the new design, and make it production ready.

Start here:
1. Read `handover-v4/SPEC.md` in full. It replaces every older handover, plan or mockup in the repo. Where they disagree, the spec wins.
2. Read `handover-v4/DESIGN_HISTORY.md` to understand why each decision was made.
3. Run the working reference page: `npx serve handover-v4/reference/final-mockup` (or `python3 -m http.server` inside that folder). Click through it. Compare with the screenshots in `handover-v4/reference/screenshots/final/`.
4. Explore the existing repo, then write a short plan in `NOTES.md` (what to keep, delete and port) before changing code.
5. Follow the build steps in section 11 of the spec, in order. Finish each "Done when" check before the next step.

Hard rules:
- Never display a bleaching percentage anywhere on the site. Only the classes None, Mild, Moderate, Severe.
- Do not redesign. Match the reference page and screenshots. Note any gap in `NOTES.md`.
- Work on a new branch `v4-redesign` and commit after each step. Do not push to main, force-push, or deploy until I say yes.
- Test each step in a headless browser and look at the screenshot.
- Text on the site: short sentences, no em dashes.

When you finish, give me a short summary: what changed, the result of each "Done when" check, and anything in `NOTES.md` I need to decide.
