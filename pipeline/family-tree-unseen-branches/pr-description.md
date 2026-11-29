## Family Tree: Show the rest of the tree

### What this does

Adds one switch to the Family Tree tab, **Show the rest of the tree**, beside Names, off by default and remembered. With it on, the table and the tree draw the rest of eBird's classification around the birder's own birds: every order, family, genus and species not on the current list appears in its place, grayed, with dashed branches in the tree and the words "Not on this list". No figure changes, nothing is fetched (the regenerated family asset carries eBird's spelling and each species' code), and turning it off returns the tab to exactly what 1.0.77 drew.

### How to test

1. Start the backend (`cd backend && uvicorn main:app --reload --port 1620`) and the web app (`cd frontend && npm run dev`), open `http://localhost:5173`, and open **Family Tree** with a backup loaded.
2. In the view bar, turn on **Show the rest of the tree**. The table gains every family, the ones not on the list grayed at "0 of" their world count. Open a recorded family: the rest of its species sit between yours, plain text with their eBird and Birds of the World marks and no Species Detail link.
3. Switch to **Tree**: set-back branches are grayed and dashed; a merged count reads "{seen} of {m} species".
4. **Find** a bird you have not recorded (for example "great tinamou"): found only with the switch on, listed after your own birds among equally close matches; choosing it opens its family and focuses its eBird mark.
5. Choose a Year or a Region: the line "Grayed birds are not on the list these settings describe, so some may be birds you have recorded." appears.
6. Turn the switch off: the table returns with the same families open and the same sort; reopen the app and the switch is as you left it.

The full walkthrough for a non-technical reader is `pipeline/family-tree-unseen-branches/how-to-see.md`.

### Notes for reviewer

- **The family asset is at version 3** (`frontend/src/assets/ebird-families.json`): each species' common name as eBird spells it and its species code, held to the snapshot by checks F12 and F13 in the generator and re-derived in `familiesAsset.test.ts`. The generator's revision check read `codes-only`, so the run wrote the families asset and the code asset's date and nothing else. Gzipped it is 172,849 of the 204,800-byte budget (version 2: 135,036); the runbook now says to watch that margin.
- **The table's rows go through a row plan** (`frontend/src/lib/familyTreeRows.ts`): `nextRowStep` is the only writer of what the table mounts, with per-commit budgets enforced in code (`EXPAND_CHUNK_SPECIES` mounted or re-rendered, `TEARDOWN_CHUNK_ROWS` removed), a change of order torn down first, and each open block under `content-visibility: auto` with a row-count size estimate (`--sr-ft-rows`, a registered non-inherited property). With the option off the plan runs too, so a family larger than one step fills in over a few frames where 1.0.77 drew it in one (accepted, D-49).
- **Between two steps the runner yields a frame and then a task** (D-72), and `formatCount` uses one cached `Intl.NumberFormat` (its output is unchanged; the goldens and the markup fixture hold). Both came from built-app readings; the numbers are in `decisions.md` D-72. The frame yield exposed a race in Find's reveal under a non-taxonomic sort (it could finish on a row the regroup then removed, leaving focus on the page); the reveal now waits for the requested sort and a complete block. The block size estimate is fitted to measured heights (`calc(2.58rem + 19px)` per row), which brought the expanded page's estimated height within 0.2% of its true height in the default form.
- **The jsdom suites** wait for the plan through `frontend/src/test/familyTreeSettle.ts` (the document quiet for longer than the runner's slowest yield, capped), not a count of zero-delay timers.
- **Where `content-visibility` is absent** (`tableSkipsOffscreenLayout()` in `lib/platformGates.ts`, its one reading), only the table's Expand all is withheld while the option is on: present, `aria-disabled`, its reason under the toolbar, iOS wording through `expandAllLimitNamesIos()`.
- **Off-list species** render through `<BirdName>` with `hasEntry` false and the asset's code; the Help passage, ACCESSIBILITY.md, `bird-names.md`, `security.md` (T9) and `ui.md` are updated with guard rows in `familyTreePublishedClaims.test.ts`.
- **Goldens first:** `familyTreeOff.golden.json` and `familyTreeOffMarkup.fixture.json` were captured at the base commit before any source edit; the markup fixture now also holds after the option is turned on and off before each reading.
- **Nothing published is written.** README, website, App Store, What's New, the privacy policy and the F-Droid files are untouched; the proposed sentences are held in `pipeline/family-tree-unseen-branches/held/copy.md`. The version is not bumped (another session is shipping 1.0.78 from `main`).
- **The size estimate has a value per form** (D-74): each block writes `--sr-ft-lines` beside its row count, and the stacked and narrow forms set their own fitted pitches, so the estimated page height is within 1.1% of the laid-out height in every form leg 15 measures, in both engines.
- **The real-engine legs** are in `website/tools/verify/verify-family-tree.mjs` as legs 11 to 16 (D-76): the world-size table against the 150 ms line, the network in the browser, the withheld Expand all with the predicate forced false and the switch's reflow, the set-back look as drawn, the estimated height and the reveal, and the tree with the option. Each was seen red with its defect forced (`--expect-broken`). The file now runs longer than `run.mjs`'s budget allows by its own four-times rule; the figures are in D-76 for a decision on `run.mjs` and the CI job, which this change does not touch.
- **The switch back to the table** keeps its shipped form (D-73), measured against keeping the table mounted.
- **Known limitations and open readings** are in `decisions.md` D-72 to D-76 and in the hand-back: an intermittent WebKit hitch on a Names change at world size (D-75), and the rows of QA-11, QA-12, QA-16 and QA-41 that the legs cover only in part.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
