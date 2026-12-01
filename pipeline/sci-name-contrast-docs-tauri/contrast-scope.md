# Contrast scope (Stage 1, The Evaluator)

Read from `main` at `92587810` (1.0.79). Ratios below are computed from the token values with the WCAG 2.1 relative-luminance formula; The Designer re-measures in the built app, both themes, both engines.

## Three findings, two pairings

| # | Finding | Text token | Fill token | Light | Dark |
|---|---|---|---|---|---|
| 1 | Scientific name (and other gray lines) on a hovered row | `--sr-text-gray` | `--sr-surface-subtle` | 4.40 | 4.35 |
| 2 | Species Detail, Splits/Lumps/Renames: `.sr-lin-sci` in the "you" box (`.sr-lin-node.is-you`) | `--sr-text-gray` | `--sr-accent-bg` | 4.31 | 4.35 |
| 3 | Search, highlighted species row: `.sr-palette-row--active .sr-palette-row-sci`; same pair on the shared `SpeciesCombobox` active option (inline style, `SpeciesCombobox.tsx` ~line 355) | `--sr-text-muted` | `--sr-accent-bg-hover` | 4.95 | 3.79 |

Findings 1 and 2 are the same token. One change to `--sr-text-gray` in each theme closes both, provided the new value clears 4.5:1 on `--sr-surface-subtle` AND `--sr-accent-bg` (the harder of the two in light). Finding 3 is a different token on a different fill and is untouched by the gray change; gray on the dark highlight fill is worse still (2.84), so it cannot be the fix. The written fix (visited-hotspots-in-search decisions; ROADMAP.md, v1.0.73 item 1) is `.sr-palette-row--active .sr-palette-row-sci { color: var(--sr-text); }` (8.84 dark, 17.69 light), plus the matching `isActive` color in `SpeciesCombobox.tsx`, which is the "shared species picker" the note says to check. That picker is drawn on Species Detail, Calendar, the Map Explorer and the weather statistics section, so the highlighted-option change reaches all four plus Search. The location row already does this (DD-4, `.sr-palette-row--active .sr-palette-loc-meta`).

## Token values today (`frontend/src/globals.css`)

- Light `:root`, line 35: `--sr-text-gray: #6B7280`. Dark, line 392: `#8A8A92`.
- `--sr-text-footer` holds the same two values (lines 34, 391) but is its own token. It does not move unless The Designer decides it should.
- Gray today, light: surface 4.83, bg 4.63, faint 4.63, subtle 4.40, accent-bg 4.31, accent-bg-hover 4.53, quote-bg 4.27, error-bg 4.42.
- Gray today, dark: surface 5.17, bg 5.81, faint 4.96, subtle 4.35, accent-bg 4.35, accent-bg-hover 2.84, quote-bg 3.94.
- No gray-token text was found on the quote or error fills in a quick read; The Designer confirms.
- Illustrative only, same hue: light `#686F7D` is the smallest move (subtle 4.59, accent-bg 4.50, at the line); `#676D7B` gives margin (4.72, 4.62). Dark `#8D8D95` is the smallest (4.52, 4.53); `#8F8F97` gives margin (4.64, 4.64). For comparison `--sr-text-muted` is light `#6B6B74` (4.80, 4.70) and dark `#A1A1AA` (5.81, 5.82).

## Every surface the gray token paints (blast radius)

Stylesheet rules:
- `.sr-birdname-sci` (line 880): the shared `BirdName` stacked scientific name. `showSci` callers: `BreedingCodeTable`, `LifeListTable`, `familyTree/FamilyTreeDiagram`, `familyTree/FamilyTreeRollup`, `hotspotReports/HotspotReportLifeList`, `lifeLists/LifeListsRows`, `targets/TargetsList`.
- Calendar legend caption `.sr-cal-legend-cap`; weather lede `.sr-wx-lede .sci`; Targets `.sr-tg-disc-body li i` and `.sr-tg-sci`; Life Lists `.sr-lfl-status` and `.sr-lfl-county`; chart tip kicker `.sr-chart-tip-kicker`; Splits/Lumps `.sr-lin-sci`.
- Family Tree: `.sr-ft-status`, `.sr-ft-oband .alt`, `.sr-ft-genus .alt`, `.sr-ft-fname .s`, `.sr-ft-find-sub`, `.sr-ft-alt`, `.sr-ft-ro-sci`.

Inline styles: `Calendar.tsx` (weekday headers, the "fewer → more" legend), `NamedBirdMedia.tsx`, `SpeciesWeatherCard.tsx` (scientific name), `Checklists.tsx` (row meta line), `NamedBirdRow.tsx` (`.sr-nbh-dates`).

Known places the gray sits on a sub-4.5 fill today, all closed by the token change:
- Hovered rows on `--sr-surface-subtle`: the Family Tree family row (already swapped locally, below), Family Tree Find's hovered option (`.sr-ft-find-sub`), and any other tab's hovered row that carries a gray line. Hover fills on that token include Life Lists' region options and Next, Hotspot Reports' options and rank rows, Species Detail's subspecies and Splits/Lumps rows and first-of-year rows, the Map Explorer's nearest and in-view rows, and inline hovers in Settings and Calendar. The design system calls these "a known gap".
- Gray on `--sr-accent-bg`: the Splits/Lumps "you" box; the Family Tree tree's active node second name (`.sr-ft-node.is-active .sr-ft-chip`, `.sr-ft-node--s.is-active` with `.sr-ft-alt`); rows that hover to the accent fill inline (`NamedBirdLocations`, `MediaCommentsSection`, two in `SpeciesDetail`) where they carry gray text.

## The 1.0.79 "rest of the tree" rows do not use the gray token

Every set-back name, second name and figure is repainted in `--sr-text-muted` (`.sr-ft-*.is-off` rules, globals.css about lines 7160 to 7200; the block says "No token is added"). A gray change does not move them. It does move their on-list neighbors: on-list second names are gray, set-back ones muted. In light the two are almost the same lightness today (`#6B7280` against `#6B6B74`); in dark the set-back one is already the brighter (`#A1A1AA` against `#8A8A92`), and lightening the dark gray narrows that step further. The set-back reads mainly through the name's weight and color, the dashed lines and the "not seen" word, so this is a check for The Designer, not a blocker.

## The Family Tree hover swap

`.sr-ft-frow:hover .sr-ft-fname .s { color: var(--sr-text-muted); }` (line 6989) was the local fix (family-rollups-and-tree D-82(b), D-85, D-86), and `lib/familyTreeCss.test.ts` pins gray at rest and muted on hover. D-85 said the honest fix is at the token and kept idea `18516cc0` open for it: this run is that change. Once gray clears 4.5:1 on the hover fill, the swap is redundant. Keeping or retiring it is The Designer's call; the guard follows either way. `pipeline/design-system.md`'s rule "A hovered row's quieter text moves to `--sr-text-muted`" (about line 781) gets restated or retired with it.

## What names the value

- No test pins the hex values. `lib/familyTreeCss.test.ts` pins the token name on the family row.
- `website/tools/verify/verify-family-tree.mjs` leg 10 measures every piece of text on a hovered family row against 4.5:1, and its `--expect-broken` mutation (about line 334) proves the check can fail by forcing that second name back to `var(--sr-text-gray)`. Once the gray clears 4.5:1 on the hover fill, that mutation no longer breaks anything and the leg's red control goes green. The Engineer must give the mutation a color that is under the line by construction (the old hex, for instance) in the same change.
- The token comments at globals.css lines 35 and 392 state the measurement; they are updated with the value.
- `pipeline/design-system.md`: line 23 (role), line 90 (scientific names in gray), about line 338 (the link-mark glyph note quotes gray at 0.75 opacity as 2.77:1; that figure changes), about line 781 (the hover rule).
- ROADMAP.md: the v1.0.73 item 1 (Search highlighted row) closes; the family-rollups-and-tree hover gap closes.

## Adjacent, not in scope

ROADMAP.md (v1.0.65 item): `.sr-palette-row--active` (0,1,0) loses to `.sr-palette-row:hover` (0,2,0) under the mouse, beneath a comment that claims equal weight. The Engineer edits the same block for finding 3; taking that fix too is its own decision, not part of this brief.
