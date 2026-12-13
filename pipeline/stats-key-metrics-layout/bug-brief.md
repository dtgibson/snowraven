# Bug Brief: Statistics key metrics layout

## What is broken
On Statistics, Effort & Outings, the Key metrics tiles are pushed to the left of their gray box, and the rest of the box is empty. At the Mac app's default 1100px window the four tiles take up 44% of the box. From a 1200px window up they take 40% (with Area data, five tiles take 55% and 50%).
Root cause: `frontend/src/components/BirdingStats.tsx:1734` lays the tiles out with `repeat(auto-fill, minmax(5rem, 1fr))`. That creates one column for every 5rem of width (9 columns at 1100px, 10 at the page's 900px cap), auto-fill keeps the columns no tile uses, and the box paints its `--sr-border-subtle` background across them.
It is not engine-specific. Chromium and WebKit give the same column counts, in SF and in Inter. It shows on the Mac because a desktop window leaves room for more columns than there are tiles.
It is not a 1.0.84 regression. The template is the same at v1.0.83 and has been there since v0.1.17 (the Totals strip since v0.5.10).

## Steps to reproduce
1. Load any eBird backup: the Mac app, or the built web app serving the synthetic `website/demo/snowraven-demo-ebird-backup.csv` with no key.
2. Open Statistics and scroll to Effort & Outings.
3. In a 1100px window, Key metrics puts 4 tiles in the left 44% of its box, and Totals puts 2 tiles in the left 25%.
4. Widen the window to 1200px or more. Key metrics drops to 40% and Totals stays at 25%. Life List Totals now puts 6 tiles in 7 columns, which leaves a blank column at the right.
5. At 390px, or at 1100px with 200% text, Key metrics wraps 3 + 1 and paints two empty cells beside the last tile.

## Expected behavior
Each fixed set of stat tiles fills its box. In every row, at every window width and text size, the tiles share the box's full width, with no empty painted cell and no blank column after the last tile.
When the box is too narrow for one row, the tiles wrap into balanced rows (for example 2 + 2), never a single tile beside empty cells.
Per `.claude/rules/ui.md`, the layout moves into a class instead of another inline template.

## Blast radius
Broken, same cause (auto-fill over a small fixed set of tiles): Key metrics (`:1734`); Totals in the same card (`:1625`, 2 or 3 tiles in up to 8 columns, 25% to 37% filled); Life List Totals (`:854`, 6 tiles in 7 columns from a 1200px window, unpainted, so it shows as a blank column).
Also use auto-fill, render as intended, and must not change: the milestone badges `.sr-ms-grid` (keeping the empty columns is a recorded decision, DECISIONS.md, stats-badges-uniform), the Frivolous Lists name columns, Calendar's `.sr-cal-months`, and Highlights & Records (4 cards, full rows).
Every auto-fit grid (Notable outings, Media, Top Species, List Comparer, Settings) and the other tabs measured clean in the same sweep.
Different cause, found in the same sweep: Breeding Stats' fixed 3-up (`:2163`) runs "Confirmed" into "Probable" at 320px with 200% text (ink 23.9px past its cell in both engines). Fix it in this run.
The house guidance names the auto-fill `.sr-grid-auto` as the default for tile grids (ui.md, shared layout vocabulary), and that guidance produced this layout. Amend it: auto-fill suits an open-ended list, not a fixed handful of tiles.

## What done looks like
A real-engine check runs in Chromium and WebKit, in Inter and SF, from 320 to 1920px at 100% and 200% text, with 4 and 5 Key metrics tiles and 2 and 3 Totals tiles. In every row the last tile reaches the box's right edge, and no row has an empty painted cell. Life List Totals has no blank column at 1200px and up.
The milestone badges and the other auto-fill lists measure unchanged, and Breeding Stats' labels stay inside their cells at 320px with 200% text.

## Amendment (deploy sign-off, 2026-12-12)
Two lines of the blast radius above no longer hold. Both card sets were measured wrapping 3 + 1 on the build before them, and both moved onto the same strip before the ship (`decisions.md`, D-1 and D-2):
- **Notable outings** (line 24, "measured clean"): the user asked at the sign-off for these cards to wrap into even rows (`0dbadb9d`).
- **Highlights & Records** (line 23, "must not change"): the orchestrator extended the fix to these cards on its own judgment, as the same class of defect (`7d2cccdd`). The user was told, but not asked beforehand. The commit message's "by the user's direction" is corrected in D-2.
