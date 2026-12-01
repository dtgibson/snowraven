# Change Brief: sci-name-contrast-docs-tauri

Improve lane, from `main` at `92587810` (1.0.79). Three parts. Detail lives beside this file: `contrast-scope.md`, `docs-drift.md`, `tauri-assessment.md`.

## What is changing
**Part 1, contrast (bundle).** `--sr-text-gray` (light `#6B7280`, dark `#8A8A92`, `frontend/src/globals.css` lines 35 and 392) moves in both themes until it clears 4.5:1 on `--sr-surface-subtle` (hovered rows, today 4.40 / 4.35) and `--sr-accent-bg` (the Splits/Lumps "you" box and the tree's active node, today 4.31 / 4.35). One token change covers saved ideas 1 and 2. Idea 3 is a separate pairing: the highlighted option's scientific name in Search (`.sr-palette-row--active .sr-palette-row-sci`) and in the shared species picker (`SpeciesCombobox.tsx`, its `isActive` color) leaves `--sr-text-muted`, 3.79:1 dark on `--sr-accent-bg-hover`. The gray paints secondary lines on most tabs; every rule and inline use is in `contrast-scope.md`.
**Part 2, documentation currency.** `docs/HELP.md` and `ACCESSIBILITY.md` are corrected directly. Every change to published copy (website, README, App Store listing, privacy policy and its page, F-Droid listing) is prepared as a **HELD patch in `held/` with the exact before and after and applied only after the user reads it and says yes, one-word fixes included**. README and website stay one or two sentences per tab; a tab's copy is at most one proposed sentence, never an append. Findings by surface: `docs-drift.md`.
**Part 3, Tauri.** The written assessment, plus one security patch bump: `tauri` 2.11.2 to 2.11.6 and `tauri-plugin-fs` 2.5.1 to 2.5.2 (crate and npm) with two fs deny permissions. Nothing else moves; Tauri 2.13 is its own later build.
**Not changing:** the 1.0.79 set-back rows (already `--sr-text-muted`), `--sr-text-footer` unless The Designer says so, any app layout, the F-Droid recipe, `tauri-cli`, every other plugin.

## Why now
The user confirmed three saved ideas (inbox `18516cc0`, `d4911df4`, `b54b4bfb`), asked for every document to be brought up to date after the recent releases, and asked whether the newest Tauri affects the app. `ACCESSIBILITY.md` says the app meets WCAG 2.1 AA in both themes and three measured pairs do not; family-rollups-and-tree D-85 fixed one row locally and said the honest fix is at the token. Tauri 2.13.0 shipped 2026-11-28, and a High advisory (GHSA-w28w-mhc8-qvjv) affects the pinned 2.11.2, fixed in 2.11.6 on the same line.

## User-facing impact
Scientific names and other gray secondary lines, on most tabs, are slightly darker in light and slightly lighter in dark. The highlighted option's scientific name in Search and the species pickers (Species Detail, Calendar, Map Explorer, weather statistics) reads in fuller ink. Help's wording is corrected in a few places. The Tauri patch is not visible. Published pages, store listings and the privacy policy change only on the user's yes; the main candidates are a missing Targets row on the website, Android missing from the App Store's availability line, three tabs missing from the F-Droid description, and the privacy policy's stale effective date.
**Bundle:** Part 1, Help edits and the Tauri patch change the shipped app, so this is **1.0.80** (patch) with the six-file bump and the all-platform ship. `ACCESSIBILITY.md`, `VENDORED.md` and the assessment are repo-only. Published copy ships through its own channels once approved (F-Droid's before the tag).

## Design pass
**Needed.** Surfaces: every line `--sr-text-gray` paints (scientific names under bird names on Breeding Codes, Multimedia, Family Tree, Hotspot Reports, Life Lists and Targets; Species Detail's Splits/Lumps/Renames; Family Tree status, second names and Find; Life Lists status and county; Calendar legend and weekday headers; weather; Checklists' meta line; Named Birds dates; the chart tip kicker) and the highlighted option in Search and the four species pickers. The Designer decides: the two gray values with margin (illustrative minimums in `contrast-scope.md`), whether gray stays a tier apart from muted, whether `--sr-text-footer` follows, whether the Family Tree's hover swap to muted is kept or retired, that 1.0.79's set-back still reads against the moved gray, and the highlighted scientific name's color (`--sr-text` is the written fix). Measured in the built app, both themes, Chromium and WebKit, Inter and SF. Part 2 and Part 3 need no design pass.

## Decisions touched
- family-rollups-and-tree D-82(b), D-85, D-86 (v1.0.77): this is the token-level fix D-85 deferred; the local hover swap may be retired, and `pipeline/design-system.md`'s "a hovered row's quieter text moves to `--sr-text-muted`" is restated or retired with it.
- visited-hotspots-in-search (v1.0.73): "recorded, not acted on: the shipped species row has the contrast pair DD-4 avoided" is now acted on; ROADMAP v1.0.73 item 1 closes.
- family-tree-unseen-branches (v1.0.79): the set-back look's "no token is added" stands; its contrast with the moved on-list gray is re-checked, not reversed.
- recorded-names-in-splits-and-lumps (v1.0.74): the QA flag on `.sr-lin-sci` at 4.31:1 closes.
- security-bloat-deps-and-tests-cleanup D-08 (v1.0.75): the held `zip` advisories stay held (they clear only at Tauri 2.12+); its edge-level lockfile reading applies to the bump. `VENDORED.md`'s "no Tauri 2.x can pull the fix in" is corrected (stale since 2.12.0).
- CLAUDE.md's published-copy rule and the plugin-http/urlpattern probe rule are upheld (urlpattern does not move in this bump).

## What done looks like
1. Every piece of text the gray paints, and the highlighted scientific name, reads 4.5:1 or more on every fill it meets, both themes, both engines, in the built app; Family Tree leg 10's broken-build control gets a color under the line by construction and still goes red; `npm run build` and the full vitest suite are green.
2. Help and the accessibility statement are corrected; every published-copy finding is either applied after the user's explicit yes, from a held patch they read, or recorded as declined.
3. `Cargo.lock` reads `tauri` 2.11.6, plugin-fs 2.5.2 and tao still from the vendored path, the dev-mode file probe passes with the new denies, and 1.0.80 ships to every platform with the user's iOS launch check.
