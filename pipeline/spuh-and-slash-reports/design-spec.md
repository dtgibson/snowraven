# Design Spec: Slashes and spuhs (spuh-and-slash-reports)

Approved 2026-12-12 as first drawn, with every recommended choice (decisions.md D-07, D-08, D-09). The build reference is `pipeline/spuh-and-slash-reports/design.html` with its switches at their defaults: figure position "Under the species' cards", panel order "Selector order", filtered to zero "Keep the line", wording "Recommended wording". Where this file and the mockup disagree, this file governs, and section 12 lists the parts of the mockup that are not design.

## 1. Visual Direction

Quiet utility, inside the established design system: no new color, type face, radius, shadow, or pattern. The new control is a third member of the taxonomy tools row and is indistinguishable in shape from its two neighbors. The new figure is one more section card in the Species Detail column, at the weight of a single Sightings stat and in the neutral text color, so it reads as a fact about the species and never as part of the species' own totals. The accent stays with what is open, current, or pressable.

## 2. Screens / Views

Everything is on the Species Detail tab, merged view only (Show subspecies off). Nothing is added to any other tab.

### 2.1 The control: "Slashes and spuhs"

Third in `.sr-taxtools-row`, after Splits/Lumps/Renames. It mirrors `SplitsLumpsControl` part for part and reuses the shipped rules unchanged: `.sr-ctl-row` wrapper, `.sr-ssx-toggle`, `.sr-ssx-tile`, `.sr-ssx-label`, `.sr-ssx-count`, `.sr-ssx-caret`.

| Part | Spec |
|---|---|
| Tile icon | lucide `Slash`, size 12, strokeWidth 2.2, `aria-hidden` |
| Label | `CONTROL_LABEL` |
| Chip | `nameCountLabel(list.count)`, for example "15 names", "1 name", "0 names" |
| Caret | lucide `ChevronDown`, size 13, strokeWidth 2.2, class `sr-ssx-caret` |
| Closed | `--sr-surface` fill, 1.5px `--sr-border`, label `--sr-text`, chip and caret `--sr-text-muted` |
| Open | `--sr-accent-bg` fill, `--sr-accent-border-strong` border, label, chip and caret `--sr-accent`, caret rotated 180 degrees, tile `--sr-surface` (dark: `--sr-surface-subtle`) |

Collapsed by default. Drawn even when the backup holds no slash or spuh (chip "0 names").

### 2.2 The panel

Rendered only while open, portaled into the shared host through `PanelSlot`, so panels sit in the order they were opened. Container and head are the shipped `.sr-ssx-panel` and `.sr-ssx-panel-head`. Top to bottom:

1. **Head.** `PANEL_HEAD` in `.sr-ssx-panel-head` (0.71875rem, `--sr-text-muted`, line-height 1.5, padding 10px 14px). This panel's head caps its line length at 96ch through a class of its own; the shipped head rule is not edited.
2. **Group "Slashes"**, then **group "Spuhs"**. A group with no entries is not rendered, label included.
   - Group label band (`.sr-ssp-group-label`): `display: flex; align-items: baseline; gap: 10px; padding: 8px 14px 7px`, fill `--sr-surface-subtle`, `border-top: 1px solid var(--sr-border)`.
   - Group name: the StatLabel register (0.6875rem, 600, uppercase, letter-spacing 0.07em, `--sr-text-muted`). Text is `GROUP_SLASHES` or `GROUP_SPUHS`. It carries the id the list's `aria-labelledby` points at.
   - Group count, right-aligned (`margin-left: auto`): `nameCountLabel(rows in the group)`, 0.6875rem, `--sr-text-muted`, tabular numerals, sentence case. It sits outside the element that carries the id.
   - List: `<ul class="sr-ssx-list" aria-labelledby={group label id}>`, with its top border in `--sr-border` (the band's lower edge) and the shipped `--sr-border-subtle` hairline between rows.
3. **Rows.** One `Button` per entry, classes `sr-sl-row sr-ssp-row` (the Splits/Lumps/Renames row shape: flex, baseline, wrap, padding 10px 14px).
   - Name: `<span class="sr-sl-row-name"><BirdName commonName={entry.name} breakAfterSlash /></span>` in its non-link form (weight 600 through the shipped `.sr-sl-row-name .sr-birdname-text` rule, size 0.84375rem).
   - Count: `reportCountLabel(entry.reports)` in `.sr-ssx-row-count` (0.6875rem, `--sr-text-muted`, tabular numerals, right-aligned, drops under the name when the two do not fit on one line).
   - Current row (`aria-current="true"` when the entry is the selected one): `--sr-accent-bg` fill, name and count in `--sr-accent`. No hover fill on the current row.
   - Unrecognized mark, only on a row with `unrecognizedReports > 0` (wholly or partly, one mark for both): a full-width line under the name, `<span class="sr-lin-mark sr-lin-mark--cannot sr-ssp-mark">` holding lucide `CircleSlash` (class `sr-lin-cannot-glyph`, 1em, strokeWidth 2.4, `aria-hidden`) and `MARK_UNRECOGNIZED`. `.sr-ssp-mark` adds `flex: 0 0 100%; margin-top: 1px` (replacing the mark's shipped 6px top margin on this row).
   - Order within a group: the species selector's order with Show all forms on. An unrecognized name sits wherever the selector puts it (D-09).
4. **Foot** (`.sr-ssp-foot`), rendered only when it has a line: padding 10px 14px 12px, `border-top: 1px solid var(--sr-border)`, 0.71875rem, `--sr-text-muted`, line-height 1.5, each line capped at 96ch, 6px between lines.
   - When `list.hasUnrecognized`: `CircleSlash` (1em, strokeWidth 2.4, `aria-hidden`, own class, top margin 0.22em), a 6px gap, then `UNRECOGNIZED_NOTE`. The glyph is the row mark's glyph, so the line reads as its key.
   - When `list.omittedReports > 0`: `omittedLine(n)`, indented by a 1em spacer and the same 6px gap so it aligns with the text above.

**Empty panel** (`list.count === 0`): the panel holds `EMPTY_LINE` alone, in the panel-head register. No head, no groups, no list, no foot (D-09, FR-21, and what both neighbors do).

### 2.3 The figure: "Potential Slash Reports"

Its own card in the selected-entry detail container, directly after the fragment that holds the Summary card, the Sightings and Media cards, and First of Year, and before the Subspecies and Forms section. Because it is outside that fragment it is still drawn when a filter leaves the species no reports of its own. Merged view only. Three states:

**A. Number with breakdown** (at least one potential report in view)

- `SectionCard` with `SectionHead`: icon lucide `Slash` (the size and stroke the neighbor section heads pass), title `FIGURE_TITLE` in title case.
- Body padding 16px 18px, trimmed at the phone tier the way the neighbor sections trim theirs.
- Total line (`.sr-psf-total`: flex, baseline, wrap, gap 0 7px): the number at the Sightings stat register (1.25rem, 700, letter-spacing -0.02em, line-height 1.25, tabular numerals, `--sr-text`), then the noun "report" or "reports" at 0.8125rem in `--sr-text-muted`. Never the accent color, never larger than a Sightings stat.
- Sentence: `FIGURE_NOTE`, 0.75rem, line-height 1.5, `--sr-text-muted`, max-width 62ch, 4px under the total.
- Breakdown list (`.sr-psf-list`): 14px under the sentence, `border-top: 1px solid var(--sr-border-subtle)`, max-width 36rem. One line per slash with at least one report in view: `display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; padding: 9px 0`, a `--sr-border-subtle` hairline between lines, none after the last, and no bottom padding on the last.
  - Name: `<BirdName commonName={line.name} hasEntry onOpenSpecies={onOpenSlash} breakAfterSlash />`, the house link form (plain text at rest, accent and underline on hover and keyboard focus). No `taxonCode`, so no site marks.
  - Count: `reportCountLabel(line.reports)`, 0.78125rem, `--sr-text-muted`, tabular numerals, right-aligned, dropping under the name when both do not fit.
  - Order: count descending, ties in selector order. The lines add up to the number.
- No share bars, no percentage, no sum with the species' own count, no scope sentence (D-09).
- With one slash the single line repeats the number. It stays, because the name is the link.

**B. Filtered to zero** (the species has a potential report somewhere in the backup, none in view): the same card and head, and the body is one paragraph, `FILTERED_LINE`, in the `.sr-lin-empty` register (0.8125rem, `--sr-text-muted`). No number, no sentence, no list.

**C. Not drawn** (no slash report in the whole backup names the species, or the selected entry is itself a slash or a spuh, or the view is not merged): no card and no zero.

### 2.4 After a pick

A panel row press and a breakdown link both run the one handler of schema section 11. What the user sees: the panel closes (row press only), Show all forms is on, the selector shows the picked name, the detail region shows that name's own page, the page jumps so the detail region's top is in view, and focus is on the detail region. A slash's or spuh's own page has no potential reports card and no member-species links.

### 2.5 The twelve states of the mockup

| State | Selected | Setup | What must be true |
|---|---|---|---|
| 1 | Rufous Hummingbird | no filter, all three controls closed | chip "15 names"; card shows 14 reports and one line, Rufous/Allen's Hummingbird, 14 reports |
| 1b | Townsend's Warbler | no filter | card shows 8 reports; two lines, 6 then 2, the second a three-way slash |
| 2 | Rufous Hummingbird | new control open | head, Slashes (9 names), Spuhs (6 names), one marked row, the foot's unrecognized line; no row is current |
| 2b | Rufous Hummingbird | as 2, with 37 omitted reports | the foot gains the omitted line under the unrecognized line |
| 3 | Rufous/Allen's Hummingbird | reached by a pick | panel closed, Show all forms on, focus on the detail region, no card |
| 3b | Rufous/Allen's Hummingbird | control reopened | that name's row carries `aria-current="true"` |
| 4 | Rufous Hummingbird | county filter with own reports but no slash reports in view | card shows the one filtered line; chip and every panel count unchanged |
| 4b | Rufous Hummingbird | county and date filter with no own reports, two slash reports in view | filter strip reads "Showing 0 of 86 checklists"; Summary and Sightings absent; card drawn with 2 reports |
| 4c | Anna's Hummingbird | no filter | no card |
| 5 | Rufous Hummingbird | backup with no slash or spuh | chip "0 names"; open panel is the one empty line; no card on any species |
| 6 | Rufous Hummingbird | 393px wide, new control open | three full-width controls stacked; panel rows at the phone touch size |
| 6b | Townsend's Warbler | 320px wide at 200% text, new control open | nothing scrolls sideways or clips; long slash names break after their slashes |

The names, counts, counties, and dates in the mockup are synthetic and are not fixtures. Tests and published pictures use the synthetic demo dataset, which gains made-up slash and spuh rows in this build (D-08); every published frame those rows move is retaken and held for the user's yes.

## 3. Component Usage

| Need | Component or class | Notes |
|---|---|---|
| Toggle | `Button` with `.sr-ssx-toggle` | `aria-expanded`, `aria-controls` |
| Panel mount | `PanelSlot` into the shared host | closed means not in the document |
| Rows | `Button` with `.sr-sl-row .sr-ssp-row` | never a link inside, never a nested button |
| Names in rows | `<BirdName breakAfterSlash />` non-link form | no `hasEntry`, no `taxonCode` |
| Names in the breakdown | `<BirdName hasEntry onOpenSpecies breakAfterSlash />` | the link is BirdName's own `Button`-based link |
| Unrecognized mark | the shipped mark register, `--cannot` variant | words carry the state; glyph is decoration |
| Figure card | `SectionCard`, `SectionHead` from `speciesDetail/ui.tsx`, unchanged | no heading or region role the neighbor sections do not have |
| Icons | lucide `Slash`, `ChevronDown`, `CircleSlash` | each inline glyph sized by a class of its own, never a bare `svg` selector |

New classes this build adds: `sr-ssp-row`, `sr-ssp-group`, `sr-ssp-group-label`, `sr-ssp-group-name`, `sr-ssp-group-n`, `sr-ssp-mark`, `sr-ssp-foot`, its glyph and spacer classes, the head's line-length class, and `sr-psf-total`, `sr-psf-num`, `sr-psf-unit`, `sr-psf-note`, `sr-psf-list`, `sr-psf-name`, `sr-psf-count`. No shipped rule is edited. Hover fills sit inside `@media (hover: hover)` with the not-when-current guard inside `:where()`, as the shared-control register rule requires.

## 4. Design Tokens Applied

Colors are `var(--sr-*)` only, as defined for both themes in `globals.css`. No literal color anywhere in the new rules.

| Use | Token | Light | Dark |
|---|---|---|---|
| Card and closed toggle fill | `--sr-surface` | #FFFFFF | #18181B |
| Panel fill | `--sr-surface-faint` | #FAFAFA | #1C1C1F |
| Group label band, row hover | `--sr-surface-subtle` | #F4F4F5 | #27272A |
| Names, the figure's number | `--sr-text` | #0F1117 | #F4F4F5 |
| Counts, head, foot, mark, sentence, noun | `--sr-text-muted` | #6B6B74 | #A1A1AA |
| Open toggle, current row text, link hover, focus ring | `--sr-accent` | #277448 | #34D399 |
| Open toggle and current row fill | `--sr-accent-bg` | #E8F5EE | #052E16 |
| Open toggle border | `--sr-accent-border-strong` | rgba(39,116,72,0.7) | rgba(52,211,153,0.5) |
| Card, panel, group band and foot borders | `--sr-border` | #E4E4E7 | #27272A |
| Row and breakdown hairlines | `--sr-border-subtle` | #F4F4F5 | #1F1F23 |
| Card shadow | `--sr-card-shadow` | as defined | as defined |

Type registers, all in the app's face (`--font-sans`):

| Register | Size and weight | Used for |
|---|---|---|
| Control label | 0.75rem, 500 (phone tier: the `.sr-ctl-row` floor, `max(16px, 0.75rem)`) | toggle label and chip |
| Panel head and foot | 0.71875rem, line-height 1.5 | head, empty line, foot lines |
| StatLabel | 0.6875rem, 600, uppercase, 0.07em | group names, the mark |
| BirdName md | 0.84375rem (600 in panel rows, 500 in the breakdown) | every bird name |
| Row count | 0.6875rem, tabular numerals | panel counts, group counts |
| Sightings stat | 1.25rem, 700, -0.02em | the figure's number |
| Section title | 0.8125rem, 600 | the card's title |
| Description | 0.8125rem and 0.75rem, muted | the filtered line; the figure's noun and sentence |
| Breakdown count | 0.78125rem, muted, tabular numerals | the breakdown's counts |

Radii and depth are the shipped ones: toggle 8px, tile 6px, panel 10px, card 12px with `--sr-card-shadow`. No card sits inside a card.

Measured in the mockup (SF, see section 11): lowest text contrast 4.80:1 in light (group name on `--sr-surface-subtle`) and 5.52:1 in dark.

## 5. Responsive Behavior

| Width | Behavior |
|---|---|
| Desktop and tablet, above 640px | The three controls sit in one wrapping row (gap 8px 10px). When the row is narrower than the three, the third wraps to a second line; it never shrinks its label. The panel spans the tools block's width; names left, counts right. The card spans the detail column; its sentence stops at 62ch and its breakdown at 36rem so a count stays near its name. |
| Phone tier, 640px and below | The row is a column of three full-width toggles, text at the `.sr-ctl-row` floor, 35px tall, the shipped height (D-09: not raised in this build). `.sr-ssp-row` takes `min-height: 2.75rem` with `align-content: center`. Breakdown lines take 11px vertical padding. Card padding trims as the neighbor sections do. |
| 320px at 200% text | Inside the full-width toggle the label keeps the tile's line and the chip and caret wrap to a second line (the shipped `flex-wrap`). A row's count drops under its name. A long slash name breaks after its slashes only (`breakAfterSlash`), never inside a word; the three-way slash takes three lines. The card's title wraps onto two lines. Nothing scrolls sideways and nothing is clipped. |

> Amended at the closeout (decisions.md D-11): the shipped phone control height is 34px, not 35px, measured at HEAD and after this build, which did not change it; and at 320px with 200% text a long name can also break at the hyphen of a hyphenated word (never between two letters), so the three-way slash does not always take exactly three lines.

Panel length: 15 rows is typical and the extreme is 2,037. The panel has no height cap and no inner scroll, as its neighbors have none; it grows the page.

## 6. Interaction Notes

**Keyboard and focus journey**

1. Tab reaches the three toggles in row order. Enter or Space on the new toggle opens its panel; focus stays on the toggle.
2. Tab moves into the open panels in host order, row by row (each row is one tab stop). Enter or Space on a row picks it.
3. Escape on the toggle or anywhere inside its panel closes that panel, returns focus to the toggle, and stops the key from travelling further.
4. A row pick closes the panel, focuses the toggle synchronously, then runs the pick handler, which focuses the detail region (`tabIndex={-1}`, `focus({ preventScroll: true })`), turns Show all forms on, selects through the page's own path, and jumps to the region's top on the next frame.
5. A breakdown link runs the same handler; focus goes to the same detail region (D-09), because the link unmounts with the card.
6. Reopening the control on that page shows the picked name's row with `aria-current="true"`.

**Focus treatment.** Every new control takes the global focus ring unchanged. The detail region takes the global `[tabindex]:focus-visible` ring too (3px `--sr-accent`, 3px offset, the halo), the same treatment the two neighbor sections' focus targets get, so it shows for keyboard use and not after a pointer press. The region rounds its ring to 12px so it follows the cards; that one declaration sits after the global ring block.

**ARIA and ids**

- Toggle: `aria-expanded`, `aria-controls` the panel's id. Tile and caret `aria-hidden`.
- Each group list: `aria-labelledby` the group name's id. The two groups are told apart by their text.
- Row: one `Button` whose accessible name is its content, read once: name, count, then the mark's words when present.
- `aria-current="true"` on the selected entry's row only.
- The foot's glyph, the row mark's glyph, and the spacer are `aria-hidden`.
- Every id and IDREF is built from `useId` or a group or row index, never from a name or any other file text.
- No live region is added. The existing "{N} species" status keeps its own.

**What does not move.** The county and date filters and the three toolbar switches change nothing in the panel or the chip. The card follows the county and date filters. A pick leaves the filters and Show subspecies as they are.

**Hover.** Row and toggle hover fills only under `@media (hover: hover)`, never on the open toggle or the current row.

## 7. Motion Spec

- Panel open: ease-out, 200ms, transform-origin top left, opacity 0 to 1 with translateY(-4px) scale(0.985) to none; reduced motion: none; CSS (the shipped `sr-ssx-pop-in`).
- Panel close: instant (unmount); CSS.
- Toggle fill, border, and text color: ease-out, 140ms; reduced motion: none; CSS (shipped).
- Caret rotation: ease-out, 200ms, own center; reduced motion: none; CSS (shipped).
- Row hover fill: ease-out, 120ms; reduced motion: none; CSS (shipped).
- Detail region after a pick: the page's existing section entrance, ease-out, 160ms, opacity with translateY(3px); reduced motion: none; CSS (the shipped `sr-lin-in`). If the selection path already animates the region, add nothing.
- Jump to the detail region: the app's `jumpTo`, which already honors reduced motion.
- The figure's number: no count-up and no entrance of its own.

The global `prefers-reduced-motion` block covers all of the above; no new keyframes are needed.

## 8. Content Notes

Register: plain and short, no reassurance, American spelling, no em dash, a count of one takes a singular noun, a section title used mid-sentence is lowercase, "eBird" keeps its casing in sentences. Every string lives in `frontend/src/lib/taxonomySlashSpuhCopy.ts` and is used verbatim:

| Export | String |
|---|---|
| `CONTROL_LABEL` | Slashes and spuhs |
| `nameCountLabel(n)` | "{n} names"; "1 name"; "0 names" |
| `reportCountLabel(n)` | the house function: "{n} reports"; "1 report" |
| `GROUP_SLASHES` | Slashes |
| `GROUP_SPUHS` | Spuhs |
| `PANEL_HEAD` | Every slash and spuh in your loaded data, with how many reports you entered under each. A slash names the species a bird could be; a spuh names only a group. Counts cover your whole backup, not the current filter. Pick a name to open its page. |
| `EMPTY_LINE` | Your loaded data contains no slash or spuh reports. |
| `MARK_UNRECOGNIZED` | Not in the app's taxonomy |
| `UNRECOGNIZED_NOTE` | A marked name is not in the eBird taxonomy this version of the app carries. It adds to no species' potential slash reports, because the app does not guess which species it could be. |
| `omittedLine(n)` | "{n} more reports are under unrecognized names not listed here. The list holds up to 256 such names."; for one: "1 more report is under unrecognized names not listed here. The list holds up to 256 such names." |
| `FIGURE_TITLE` | Potential Slash Reports |
| `FIGURE_LABEL` | Potential slash reports |
| `FIGURE_NOTE` | Reports you entered as a slash that names this species. Each could have been this species. None is counted as a report of it. |
| `figureTotalLabel(n)` | "{n} reports"; "1 report", drawn as the number and its noun in two registers (section 10, point 2) |
| `FILTERED_LINE` | No potential slash reports match the current filter. |

Numbers are grouped with the house thousands separator. The mark is drawn in the uppercase mark register, which is why its words hold no brand name; the eBird sentence is the foot's (D-09). `docs/HELP.md` takes its wording from these exports in the same change.

## 9. Accessibility Checklist

- WCAG 2.1 AA in both themes; informative text never uses `--sr-text-disabled`.
- The current row is carried by `aria-current` as well as its fill and text color.
- The unrecognized state is carried by words; the glyph is decoration.
- No horizontal scroll and no clipped text from 320px at 200% text.
- Every bird name goes through `<BirdName>`; countability goes through `isNonCountableForm` only.
- Every button and link is the `Button` primitive or `<BirdName>`'s own link.

## 10. Where the build must reconcile this spec with the schema

1. **Schema section 10 lists one `FIGURE_LABEL`.** The card's title is title case and the Help bullet's lead is sentence case, so the copy module carries both (D-09): `FIGURE_TITLE` is an added export.
2. **`figureTotalLabel(n)` is one string in the schema; the design draws the number and its noun at two sizes.** Either the component renders the number and takes the noun from a small added export, or the function returns the two parts. The visible text must still read "{n} reports" once.
3. **Schema section 9.1 reads as the head line followed by the empty line when the list is empty.** The approved design is the empty line alone (D-09, FR-21).
4. **The group count** ("9 names") uses `nameCountLabel`; no new export, but the schema's panel description does not mention it.

Nothing else here departs from the PRD or the schema.

## 11. Measurements, and what is still owed

- Every text-fit and overflow reading behind this spec was taken on the mockup in SF, the fallback this Mac draws; Inter was not available. The standing testing rule applies at build: measure the built app in Inter, served through `SR_VERIFY_FACE_DIR`, as well as in SF, and name the face. The tightest spots are the toggle label beside its tile at 320px and 200% text, the group label band, and the breakdown line with a three-way slash.
- Sizes taken from the mockup's container are re-measured against the real container in the built app: 96ch, 62ch, 36rem, and the point where the third control wraps.
- The mockup was checked in headless Chromium and WebKit at 320 (100% and 200% text), 393, 768, and 1280px in both themes. No screen reader and no device has seen it.

## 12. Mockup shortcuts that are not design

Do not build any of these:

- The species selector is a native `<select>`; the app keeps `SpeciesCombobox`.
- The rows of the two existing panels do nothing in the mockup, and their sample species and counts are invented.
- The detail region's focus ring is always drawn after a pick so a reviewer can see it; the app shows it for keyboard focus only.
- Turning Show all forms off on a slash's page returns to the "Choose a species" prompt: a guess. The app keeps whatever its selection path does today.
- The 96ch cap is applied to all three panel heads in the mockup; in the app only the new panel's head takes it.
- The mockup's hover guard on the shipped toggle and the count turning accent on the neighbors' current rows are side effects of shared mockup classes; the two neighbor controls are not changed.
- The card is wrapped in a `section` with a heading in the mockup; the app uses `SectionCard` and `SectionHead` as they are.
- The app bar, the "312 species" and "327 species" figures, the Media card's contents, the Splits/Lumps/Renames card's text, the date fields' look, and the dashed "Mockup note" are stand-ins for shipped surfaces.
- The review page around the frame (state menu, theme, view, text size, the Choices section and its switches) and the alternative wording set are review tools only.
