# Design Refinement: sci-name-contrast-docs-tauri (Part 1, contrast)

Improve lane, Stage 2. Approved by the user as presented, with no changes. The mockup is `pipeline/sci-name-contrast-docs-tauri/design.html`; its defaults (With margin, Retire the swap, Footer follows) are the approved state. Decisions and their reversal conditions are in `decisions.md` beside this file (D-01 to D-05). Only Part 1 of the change brief has a design; Parts 2 and 3 need none.

## Visual Direction

Quiet utility, unchanged. This is a legibility repair inside the established design system, not a change of look: the quietest text tier takes a little more ink so it clears 4.5:1 on every fill it meets, and one highlighted line takes the full text color. In the dark theme the gray stays a clear step quieter than secondary text. In the light theme the two were already close in lightness, and the gray keeps its cooler slate tone. No new token, no new color, no layout change.

## Screens / Views

### Every surface the gray token paints (token change only, no rule edits)

`--sr-text-gray` moves in both themes. Nothing else about these surfaces changes.

- Scientific names under bird names (`.sr-birdname-sci`; `showSci` callers on Breeding Codes, Multimedia, Life Lists, Hotspot Reports, Targets, and the Family Tree table and readout).
- Life Lists: `.sr-lfl-status`, `.sr-lfl-county`.
- Family Tree: `.sr-ft-status`, `.sr-ft-oband .alt`, `.sr-ft-genus .alt`, `.sr-ft-fname .s`, `.sr-ft-find-sub`, `.sr-ft-alt`, `.sr-ft-ro-sci`.
- Species Detail, Splits/Lumps/Renames: `.sr-lin-sci`, including the "Your species" box (`.sr-lin-node.is-you`).
- Calendar: weekday headers and the "fewer → more" legend words (inline, `Calendar.tsx`), `.sr-cal-legend-cap`.
- Weather: `.sr-wx-lede .sci`, and the scientific name in `SpeciesWeatherCard.tsx` (inline).
- Targets: `.sr-tg-disc-body li i`.
- Checklists: the row details line (inline, `Checklists.tsx`).
- Named Birds: `.sr-nbh-dates` (inline, `NamedBirdRow.tsx`), the "Showing N of M" line (inline, `NamedBirdMedia.tsx`).
- Chart view tip: `.sr-chart-tip-kicker`.

### Family Tree table: the hovered family row

The local swap to `--sr-text-muted` on hover is retired (D-03). The second name stays in `--sr-text-gray` at rest and on hover, on fine and coarse pointers alike. Set-back rows (`.is-off`) are untouched: every name, second name and figure stays `--sr-text-muted` at regular weight (D-04).

### Family Tree Find list and tree nodes

No rule edits. The token change alone repairs three sites that fail today and never received the hover swap: the Find option under the pointer, the Find option that is keyboard-active (`.sr-lfl-region-opt.is-active`, same fill, no hover gate, so it applies on touch and keyboard), and a hovered tree node's second name. The selected tree node's second name on `--sr-accent-bg` is repaired the same way.

### Search overlay: the highlighted species row

On the highlighted row only, the scientific name takes `--sr-text` (D-05). Rows at rest and hovered rows keep `--sr-text-muted`. Size (0.71875rem), italics, the 40% cap, truncation and right alignment are unchanged.

### Shared species picker (Species Detail, Calendar, Map Explorer, weather statistics)

On the highlighted (active) option only, the scientific name takes `--sr-text`. At rest, hovered, and on the chosen option's `--sr-accent-bg` fill it keeps `--sr-text-muted`. One edit in the shared component reaches all four hosts.

### App footer

`--sr-text-footer` takes the same two values as the gray (D-02). All four uses sit on the page ground. Not a visible change.

## Component Usage

No component is added, replaced or restructured. `BirdName`, `SpeciesCombobox`, the Search overlay (`CommandPalette`), `Button` and `Link` are used exactly as shipped. The only component edit is one color expression in `SpeciesCombobox.tsx`.

## Design Tokens Applied

### The values

| Token | Light today | Light approved | Dark today | Dark approved |
|---|---|---|---|---|
| `--sr-text-gray` | `#6B7280` | `#676D7B` | `#8A8A92` | `#8F8F97` |
| `--sr-text-footer` | `#6B7280` | `#676D7B` | `#8A8A92` | `#8F8F97` |

`--sr-text-footer` may be the literal or `var(--sr-text-gray)`: the Engineer's call. Check first whether any guard parses the token blocks for hex values, because an alias would read as no hex there.

### Every edit the Engineer makes

1. `frontend/src/globals.css`, `:root`, lines 34 and 35: both tokens to `#676D7B`. Rewrite both comments to state the measurement (the gray's hardest light fill is `--sr-accent-bg`, 4.62:1; `--sr-surface-subtle` 4.71:1).
2. `frontend/src/globals.css`, `[data-theme="dark"]`, lines 391 and 392: both tokens to `#8F8F97`. Rewrite both comments (hardest dark fills are `--sr-surface-subtle` and `--sr-accent-bg`, both 4.64:1).
3. `frontend/src/globals.css`, about lines 6987 to 6989, inside the `@media (hover: hover)` block of `.sr-ft-frow`: delete `.sr-ft-frow:hover .sr-ft-fname .s { color: var(--sr-text-muted); }` and its two-line comment. Keep `.sr-ft-frow:hover { background: var(--sr-surface-subtle); }`.
4. `frontend/src/globals.css`, beside `.sr-palette-row--active .sr-palette-loc-meta` (about line 10022): add `.sr-palette-row--active .sr-palette-row-sci { color: var(--sr-text); }`. It must come after `.sr-palette-row-sci` (about line 9992), which it ties on nothing: it is one class heavier, so order is not load-bearing, but keep it with its sibling rule and extend the DD-4 comment to name both lines.
5. `frontend/src/components/SpeciesCombobox.tsx`, the scientific-name span (about line 354): `color` becomes `isActive ? 'var(--sr-text)' : 'var(--sr-text-muted)'`. The `color` key stays present in both states and only its value varies (`.claude/rules/ui.md`, the inline-style rule).

No other selector or inline site changes. In particular the 24 uses of `var(--sr-text-gray)` keep the token name.

### Measured ratios (the mockup, rendered, Chromium and WebKit; both engines returned identical colors and ratios for every sample)

The gray on each fill it meets:

| Fill | Light today | Light approved | Dark today | Dark approved |
|---|---|---|---|---|
| `--sr-surface` | 4.834 | 5.185 | 5.173 | 5.521 |
| `--sr-bg` | 4.626 | 4.962 | 5.809 | 6.200 |
| `--sr-surface-faint` | 4.632 | 4.968 | 4.963 | 5.297 |
| `--sr-surface-subtle` | 4.398 | 4.717 | 4.349 | 4.641 |
| `--sr-accent-bg` | 4.311 | 4.624 | 4.352 | 4.645 |

The highlighted scientific name on `--sr-accent-bg-hover`:

| Text | Light | Dark |
|---|---|---|
| `--sr-text-muted` (today) | 4.946 | 3.792 |
| `--sr-text` (approved) | 17.689 | 8.842 |

Reference figures, unchanged by this run: `--sr-text-muted` on `--sr-surface` 5.276 light, 6.913 dark; on `--sr-accent-bg` (the picker's chosen option) 4.705 and 5.816; `--sr-text` on `--sr-surface` 18.870 and 16.118.

Fills the gray does not meet (traced from all 24 non-test uses to the first solid fill): `--sr-accent-bg-hover`, `--sr-quote-bg`, `--sr-error-bg`, `--sr-warning-bg`, `--sr-is-target-bg`, `--sr-accent-surface`, milestone tiles, tier tints, map popups, chart tooltips. The approved values are not sized for those. For the record: the light value would also clear `--sr-quote-bg` (4.58) and `--sr-error-bg` (4.74); the dark value would not clear `--sr-quote-bg` (4.21) and cannot clear `--sr-accent-bg-hover` (3.03). A future surface that puts gray text on either of those two needs `--sr-text-muted` or `--sr-text`, as the highlighted row does.

### Corrections to `contrast-scope.md`

- **Hovered table rows take `--sr-surface-faint`, not `--sr-surface-subtle`.** Breeding Codes (inline `rowBg`), Multimedia (inline on the row) and Targets (`.sr-tg-table tbody tr:hover td`) all hover to the faint fill, where the gray passes today. The gray meets `--sr-surface-subtle` only in the Family Tree: the family row, the Find list and tree-node chips. The other tabs' hover rows the note lists carry no gray-token text.
- **Two failing sites the note did not name as such.** A hovered tree node's second name (`.sr-ft-alt` on the chip's hover fill, 4.398 light, 4.349 dark). And Find's option is failing in its keyboard-active state as well as under the pointer: `.sr-lfl-region-opt.is-active` paints `--sr-surface-subtle` with no hover gate. Neither received the D-85 swap. The token fixes both.
- **The Calendar legend sits on the page, not a card.** "fewer → more" and `.sr-cal-legend-cap` (0.5625rem) are on `--sr-bg`: 4.626 light today, 4.962 approved. The weekday headers are on the month card's `--sr-surface`.
- **`.sr-tg-sci` (globals.css about line 6265) is dead CSS.** No component uses it. Reported, not removed by this design; removal is the Engineer's call and changes nothing a user sees.

### Guards and harnesses that must follow

- `frontend/src/lib/familyTreeCss.test.ts`, about lines 575 to 582: the rows pin `var(--sr-text-muted)` on the hovered family row (`ROW_HOVER`, `ROW_HOVER_OPEN`) and `var(--sr-text-gray)` at rest and on touch. With the swap retired the hovered rows resolve to `var(--sr-text-gray)`. Rewrite them to assert the gray in every state rather than deleting them, and confirm each still goes red against the swap rule put back.
- The same file already holds a parse-the-tokens row for `--sr-text-muted` on its fills (about line 122). The durable guard for this run is the same shape for the gray: `--sr-text-gray` at 4.5:1 or more on `--sr-surface`, `--sr-bg`, `--sr-surface-faint`, `--sr-surface-subtle` and `--sr-accent-bg`, in both themes, read from `globals.css`. Recommended; where it lives is the Engineer's call. It should be seen red with today's values before it is trusted.
- `website/tools/verify/verify-family-tree.mjs`, leg 10, the `--expect-broken` mutation at about line 334: it forces the hovered second name to `var(--sr-text-gray)`, which now passes, so the red control would go green. Give it a color under the line by construction, for example the old hex per theme, or a literal that reads under 4.5:1 on both themes' hover fill, and watch the leg go red with it.
- Check `SpeciesCombobox.test.tsx` and the Search overlay's tests for any row that pins the scientific name's color on the active option; none was found by a quick read, but a new row for each site (active takes `--sr-text`, every other state keeps `--sr-text-muted`) is owed either way, since the two sites are an inline style and a class rule and neither proves the other.
- After editing text another guard pins word for word, run the full vitest suite (`.claude/rules/testing.md`).

### Records that change with the token

- `frontend/src/globals.css`: the four token comments (edits 1 and 2), the DD-4 comment (edit 4), and the removed D-85 comment (edit 3).
- `pipeline/design-system.md`:
  - line 23 (text roles): unchanged in meaning; add that the gray is sized to clear 4.5:1 on `--sr-surface-subtle` and `--sr-accent-bg` as well as the plain surfaces, and is not sized for `--sr-accent-bg-hover` or `--sr-quote-bg`.
  - line 90 (scientific names in gray): unchanged wording; the value behind it moves.
  - about line 255 (Species pickers: "the scientific name muted"): add that on the highlighted option it takes `--sr-text`.
  - about line 282 (Search overlay: "On the highlighted row, secondary text takes `--sr-text`"): extend it to name the species row's scientific name beside the location row's meta line.
  - about line 338 (the link-mark glyph note): the gray at 0.75 opacity is quoted as 2.77:1; recompute it from the new value. The conclusion (ink is the only token that clears) is expected to stand.
  - about lines 780 to 787 ("A hovered row's quieter text moves to `--sr-text-muted`"): retire the rule. Replace it with one sentence: the gray clears 4.5:1 on the hover fill and the accent tint, so a hovered or selected row needs no swap, and every piece of text on a hovered row is still read against 4.5:1 in both themes.
- `ROADMAP.md`: the v1.0.73 item 1 (Search highlighted row) and the family-rollups-and-tree hover gap close.
- `ACCESSIBILITY.md` is Part 2's document; its contrast claim becomes true for these pairs once the build is measured.

### Owed downstream (Engineer and Tester)

The figures above are from the mockup, drawn in this Mac's system face. Contrast does not depend on the face, but the built app has not been read. Owed before the claim is made:

- Every gray-painted line and both highlighted scientific names, read in the built app, both themes, Chromium and WebKit, at 4.5:1 or more on the fill actually behind them, in the hover, keyboard-active and selected states as well as at rest.
- The readings taken in Inter served through `SR_VERIFY_FACE_DIR` and again in SF, each naming its face.
- Colors read after entrance animations settle, and hover fills read after their 120ms transition (a reading taken mid-fade is wrong in either direction; the mockup's own first cut had this defect).
- The Family Tree harness run through `run.mjs` the way CI runs it, with leg 10's control red.

### Out of scope, on purpose

- The Search highlight losing to `.sr-palette-row:hover` under the pointer (ROADMAP, v1.0.65). The approved text passes on either fill, so this run does not depend on it.
- The Family Tree readout leaving an off-list species' scientific name gray while the table and tree set it back. An inconsistency in the set-back look, not a contrast defect.
- Two questions left unresolved, neither of which adds a fill: whether a Splits/Lumps box can carry both `is-you` and `is-absent`, and whether a wide tree chip can spill across a lane edge between `--sr-surface` and `--sr-surface-faint`.
- The middle dot in the Checklists details line (`--sr-text-disabled`, decorative separator) and every other token.

## Interaction Notes

- Family Tree family row: on hover the row still takes `--sr-surface-subtle` over 120ms; the second name no longer changes color. Nothing else on the row changes.
- Search and the species picker: the highlight moves in the same frame as the arrow key, as today, and the scientific name's color changes with it, with no transition.
- No new state, control, focus behavior or keyboard path. Tab order, accessible names and ARIA are untouched.

## Motion Spec

No motion changes. No transition, easing, duration or origin is added, removed or altered, and the global reduced-motion rule is untouched.

- Family Tree family row hover fill: unchanged (ease-out, 120ms, background-color only, CSS).
- Highlighted option's scientific name color: instant, no transition, in every motion setting (CSS and inline style).

## Content Notes

No user-facing wording changes in Part 1. In-app copy, Help and published copy belong to Part 2 and follow the change brief's held-patch rule. Records written for this run use American spelling and no em dashes.
