# Design Spec: Family Tree Unseen Branches

The Engineer builds from this document. The user reviewed the first direction on the design preview page on 2026-11-28 and took every recommendation (`decisions.md`, D-52); what follows is that direction, stated as settled.

**Amended 2026-12-01 (section 9, "The tree is always readable").** After a third report from the user's own devices about the tree's zoomed-out state, the user chose that the tree never draws smaller than one readable line per row. Section 9 is that rule; where an earlier sentence of this spec or of the prior spec spoke of the fit, of counts, or of dots, section 9 governs, and the sentences it replaces are marked where they stand.

This spec amends `pipeline/family-rollups-and-tree/design-spec.md`, the spec of the tab as shipped at 1.0.77, and does not restate it. That document is called **the prior spec** below. Everything in the prior spec that this one does not name stands as written. IDs with no "prior" are this run's (`prd.md`, `schema.md`).

The mockup is `pipeline/family-tree-unseen-branches/design.html`, the prior run's approved mockup with the option added, drawn over eBird's whole classification as the bundled family asset holds it. It opens on the approved state. Every value the build needs is in this document; the mockup is the picture, not the source. In it, everything under `.mk-*` is review chrome, the looks and the placement marked "not chosen" in its bar are a record of what was offered, and the `data-treat` attribute that switches them is not built. Class names below are the mockup's; where the built tab's names differ, the built names win and the declarations carry over.

## Visual Direction

Quiet utility, inside the established design system, with nothing minted. The option draws the rest of eBird's classification around the birder's own birds and sets it back three ways at once: the app's existing secondary text color, regular weight, and a dashed branch line. The birder's list stays the subject at every zoom level because nothing about it changes, and everything added is lighter, thinner, and penciled in.

No token is added and no rule for an on-list node, row, or control changes. With the option off the tab is drawn exactly as 1.0.77 draws it, plus the option's own switch.

## Screens / Views

### 1. The option's control (FR-01 to FR-04)

- **Name:** "Show the rest of the tree". It is the visible label and the accessible name, in both views and under every filter.
- **Form:** the shared `ToggleSwitch`, boxed, `role="switch"`, off by default, with `.sr-touch-target`. Its own state change is the announcement; the headline's live region does not speak on the change (NFR-08).
- **Place: the view bar, beside Names.** DOM and tab order in `.sr-ft-viewbar`: the view switch, the option, Names. The option takes `margin-left: auto`, so it and Names sit together at the row's right end with the bar's ordinary 10 px gap between them; Names gives up its own `margin-left: auto` while the option precedes it. The filter strip is unchanged from 1.0.77. The bar is the wrapping row it already is: in a narrow window or at large text the option moves to the next line whole.
- **Still tier:** a row of its own between the view switch and Names: `flex: 1 1 100%`, at least 2.75rem tall, label wrapping allowed (`white-space: normal`), `margin-left: 0`. The 16 px control-font floor applies through `.sr-ctl-row` as for the bar's other controls. Measured on the mockup in both engines: 44 px tall at 320 and 390 px at 100% text, 66 px at 390 px and 150%, 88 px at 320 px and 200%, with no sideways page scroll.
- **Where it renders:** in the ready state on every tier, including when the filters leave an empty list and when the birder has no countable species at all (FR-35, where it stores its change and draws nothing). Not in the setup, loading, or load-error states.
- **Focus** stays on the control after a press, in both engines (the `Button` primitive's `tabIndex`).

```css
.sr-ft-viewbar .sr-ft-resttoggle { margin-left: auto; }
.sr-ft-viewbar .sr-ft-resttoggle + .sr-ft-namesseg { margin-left: 0; }
/* inside the tab's still-tier block */
.sr-ft-viewbar .sr-ft-resttoggle { flex: 1 1 100%; min-height: 2.75rem; white-space: normal; margin-left: 0; }
```

### 2. The set-back look (FR-13, NFR-09)

**What is set back:** every off-list species (`leaf.off`) and every empty branch (`isEmptyBranch`), the branch's own node and everything beneath it. Nothing else. (Until 2026-12-01 a level-of-detail count was set back too; counts are no longer drawn, section 9.) A branch with one listed species among hundreds is drawn as the birder's own. There are two states only, on the list and off it: a bird the backup holds that the current Region, Year, Media, or Include Escapees setting leaves off the list is set back exactly like one never recorded.

**Tone.** Names, second names, and figures of a set-back node or row use `--sr-text-muted`. Ratios against every surface a set-back name is drawn on, from the tokens and read back as drawn in Chromium and WebKit, which agree to two decimals:

| Surface | Where a set-back name meets it | Light | Dark |
|---|---|---|---|
| `--sr-surface` | tree family and species lanes at rest; table family row and order heading; Find's list | 5.28 | 6.91 |
| `--sr-surface-faint` | tree order and genus lanes at rest; an opened family's rows; the readout | 5.05 | 6.63 |
| `--sr-surface-subtle` | hover on a node or a family row; Find's active option | 4.80 | 5.81 |
| `--sr-accent-bg` | the active node's fill | 4.70 | 5.82 |

`--sr-text-gray` is used on nothing set back: it reads 4.40 (light) and 4.35 (dark) on the hover surface. A set-back second name is therefore `--sr-text-muted` too, told from its leading name by size and italic as today.

**Weight.** A set-back name is 400 at every level, where an own order is 700, an own family 600, and an own genus and species 500. Zeros in a set-back figure are not bold.

**Line.** The branch line to every set-back node is dashed, an open empty branch's leader is dashed, and the lineage path over set-back nodes is dashed. The dashes reinforce the tone, the weight, and the words; they are not the sole carrier of the state, so they keep the existing lines' token and are not held to 3 to 1, the posture the existing branch lines already have.

**The cues that are not color, by place:**

| Where | Cue |
|---|---|
| Tree node | Weight 400; the figure "0/{world}" (order, family) or "0" (genus) unbolded; a dashed line to it |
| Table species row | The visible words "Not on this list"; the name plain text at 400 where an own name is a link at 500 |
| Table family row, order heading | The zeros of "0 of {world}" as text; the name at 400 |
| Table genus line | "Not on this list" in place of a count; the name at 400 |
| Readout, Find | "Not on this list" as text |
| Accessible names | ", not on this list" (section 8) |

**States of a set-back node in the tree:**

| State | Look |
|---|---|
| Rest | Name and second name `--sr-text-muted` at 400; figure `--sr-text-muted` at 400 |
| Hover | The shared hover fill, `--sr-surface-subtle`, inside `@media (hover: hover)`, guarded off the active node inside `:where()`: the existing rule, which already applies. No new hover rule |
| Active | The same fill (`--sr-accent-bg`) and the same 2 px inset ring in `--sr-accent` as any active node, drawn above its neighbors; the twisty in `--sr-accent`; the name stays `--sr-text-muted` and steps up to 600. Three cues, two of them shape, as on any node. The focus frame over the box is unchanged |
| On the active lineage | The name stays `--sr-text-muted` at 400; the lineage is carried by the accent path, dashed over set-back nodes |

A set-back ancestor can only occur when the active node is itself set back.

**The rules** (to sit after the rules they out-rank; each selector is one class heavier than the rule it overrides):

```css
/* tree nodes */
.sr-ft-node.is-off .sr-ft-nm,
.sr-ft-node.is-off .sr-ft-alt { color: var(--sr-text-muted); font-weight: 400; }
.sr-ft-node.is-off .sr-ft-ct,
.sr-ft-node.is-off .sr-ft-ct b { color: var(--sr-text-muted); font-weight: 400; }
.sr-ft-node.is-off.is-path .sr-ft-nm { color: var(--sr-text-muted); }
.sr-ft-node.is-off.is-active .sr-ft-nm { color: var(--sr-text-muted); font-weight: 600; }
.sr-ft-node.is-off .sr-ft-leader { border-top-style: dashed; }
/* edges: two more paths beside the tree's own */
.sr-ft-edges .e-line-off { fill: none; stroke: var(--sr-border-medium); stroke-width: 1.25; stroke-dasharray: 3 3; }
.sr-ft-edges .e-path-off { fill: none; stroke: var(--sr-accent); stroke-width: 2; stroke-linecap: butt; stroke-dasharray: 5 4; }
```

The count rules (`.sr-ft-bundle`) and the hollow dot (`.e-dot-off`) that stood here are retired with counts and dots (2026-12-01, section 9).

### 3. The tree with the option on (FR-12 to FR-21; schema 7)

- **What is drawn:** every order, family, genus, and species of the option-on model in taxonomic position, as nodes like any other: they expand, collapse, take the active state by pointer and keys, appear in the readout, are found, and are brought into the box by Focus. Layout, pitches, lanes, the columns and outline forms, Reset, and the keyboard table are the prior spec's, unchanged. Zoom's lower limit, Fit, Focus, the `0` key, and level of detail are section 9's (amended 2026-12-01).
- **Node content.** A set-back branch is the prior chip with its figure reading "0/{world}" (order, family) or "0" (genus). A set-back species is its name, and its second name where the room holds two lines, with no media cell.
- **Arrival and Reset.** An empty branch arrives closed. Every branch open on arrival with the option off is open with it on. An off-list species inside an open genus that holds a listed species is shown in place, in sequence. So in the columns form the first thing read is still the birder's species by name, now with the rest of each genus they have touched beside them, and one closed gray chip for each genus, family, and order they have not. In the outline form, the birder's orders open to their families and empty orders are closed.
- **Expand all** opens every branch of the model in both option states and lands at full zoom from the top of the tree, as Collapse all and Reset land (amended 2026-11-30, D-99). It used to land at the fit, where the whole classification is 1 to 4% of full zoom and a press that opens or closes a branch has no room to draw what it opened, so on a phone the taps read as dead. Fit no longer shrinks the tree at all: it closes levels until the tree fits the box (amended 2026-12-01, section 9.2).
  - **The selection after Expand all:** kept, and not scrolled to. The top of the tree is in view, the active node stays active and the readout keeps showing it, and the node itself may be off screen. This is what Collapse all does today, so the pair behaves as one; Reset is the one of the three that clears the selection. The sideways scroll is left where it is.
  - The press rule is the prior spec's (its section 9.7) and is unchanged. Collapse all and Reset are unchanged.
- **Turning the option on or off is a relayout, never an arrival.** No reset, no fit, no scroll to the top. Zoom, expansion, and the active node are kept. Place is kept by one rule with two cases:
  1. When the active node is in the box and is in both models, it holds its place on screen (its row's middle stays at the same height in the box) and the rest of the tree arrives around it.
  2. Otherwise the node at the top of the box holds, with its offset, by the existing anchor rule; if it has left the model its nearest drawn ancestor is used, then the top. This holds at the very top of the tree too: the first node in the box stays where it was and what precedes it in eBird's sequence arrives above it, reached by scrolling up.
- **Turning the option off with a set-back node active:** the active node becomes its nearest ancestor that is in the option-off model, or nothing. If that makes a different node active and it is outside the box, the least scroll that shows it.
- **A node the option adds arrives without animation,** as nodes do on a filter change. The entrance motion stays for children a press adds, under set-back branches as under any.
- **Counts are not drawn** (amended 2026-12-01, section 9.1). The tree never folds a run of branches into a count or a dot, with the option on or off, so the count wording this bullet gave ("{seen} of {m} species") is retired. No total of off-list birds is shown anywhere.
- **The zoom readout** is section 9.5's (amended 2026-12-01): a percentage of full zoom that never falls below the floor's share. The "1%" least value is retired with the fit.
- **The still on the still tier** is section 9.6's (amended 2026-12-01): the option's model's orders only, one line each, from the top, with the look applied, cut by its box with the existing fade. With the option on its first lines are eBird's first orders, set back, and the birder's orders stand out below them in the primary color and weight, which is the picture the user approved. Its accessible name gains a clause while the option is on (section 8). The opener, its helper line, and full screen are unchanged, and zoom, place, expansion, and the active node survive full screen in both option states.
- **Footer lines** are unchanged in both option states.

### 4. The readout with a set-back node active (FR-15)

The state is one line, "Not on this list" (`.sr-ft-ro-state`: 0.75rem, line-height 1.45, `--sr-text-muted`, 4 px above it), directly under the names and inside the identity part, so the short and least forms of the readout in full screen keep it. A set-back node's leading name in the readout is `--sr-text-muted` at 600 where an own name is `--sr-text` at 700; its second name keeps the readout's own second-name style.

| Active node | Identity | Figures | Lineage | Actions and links |
|---|---|---|---|---|
| Off-list species | Eyebrow "SPECIES"; `<BirdName>` with `hasEntry` false at the readout size and `showSci`: the common name as plain text (not a button or a link), its eBird and Birds of the World marks, the scientific name beneath; then the state line | None. No media cell and no media words, with or without an export | Genus, Family, Order | None |
| Empty genus | Eyebrow "GENUS"; names as for any genus; the state line | "**0** species seen" | Family, Order | Expand or Collapse; Focus |
| Empty family | Eyebrow "FAMILY"; names; the state line | "**0** of {world} world species", "0%", a bar with no fill; with a readable export the three media rows, each "**0** species" | Order | Expand or Collapse; Focus; the Birds of the World family link, under the same flag, guard, and accessible name as any family |
| Empty order | Eyebrow "ORDER"; names; the state line | "**0** of {world} world species" and "**0** of {families} world {family | families}", each "0%" with an unfilled bar | | Expand or Collapse; Focus |

**Tab stops the readout adds, for the off-list forms.** These rows join the prior spec's table (its section 9.9) and govern the counts FR-15 and QA-14 defer to. They are fixed by the kind of node and whether it is on the list, never by the roster or the option.

| Active node | Stops, in order | Count |
|---|---|---|
| Off-list species | the eBird mark, the Birds of the World mark, Genus, Family, Order | 5, always (its code comes from the asset, so both marks are always present; the name is not a stop) |
| Empty genus | Family, Order, Expand or Collapse, Focus | 4 |
| Empty family | Order, Expand or Collapse, Focus, the Birds of the World link | 4 (3 if the link's flag were off or the code failed its shape guard) |
| Empty order | Expand or Collapse, Focus | 2 |

In full screen in the outline form, where the readout drops parts: short form, off-list species 2, empty genus 2, empty family 2, empty order 2; least form, off-list species 2, the others 0. Enter or Space on an off-list species in the tree moves focus to its eBird mark, where on a listed species it moves to the name.

### 5. The table with the option on (FR-22 to FR-28)

- **Empty order heading** (`.sr-ft-oband.is-off`), in taxonomic sequence: the prior heading with the name at 400 in `--sr-text-muted`, its second name in `--sr-text-muted`, and its figures unbolded in `--sr-text-muted`: "0 of {world} species · 0 of {world families} {family | families}".
- **Empty family row** (`.sr-ft-frow.is-off`): the prior row and the prior disclosure. Name at 400 in `--sr-text-muted`; the line beneath it in `--sr-text-muted`; "0 of {world}" and "0%" unbolded in `--sr-text-muted`; the bar's track with no fill; with a readable export each media figure a zero in the existing zero style. The zero and the world count are always text. The row carries no extra word. Under every sort it falls where the comparator puts it, with no special placement.
- **An opened family** shows every genus of it in the model and, under each, every species, listed and set back together in taxonomic sequence. The Birds of the World family link is the block's first line for an empty family as for any.
- **Genus line.** A genus with a listed species keeps its one figure. With the option on it reads "{n} on this list"; with the option off it reads "{n} species", unchanged. An empty genus (`.sr-ft-genus.is-off`) reads "Not on this list" in place of a count, with its name at 400 in `--sr-text-muted` and its second name in `--sr-text-muted`. No genus denominator is added.
- **Off-list species row** (`.sr-ft-sp.is-off`). `<BirdName>` with `hasEntry` false and no open-species handler, in every Names state with the same `showSci` and `lead` as any row: the name as plain text at 400 in `--sr-text-muted`, its two link marks, the second name beneath in Both in `--sr-text-muted`. No media cell, with or without an export. The words "Not on this list" (`.sr-ft-offword`: 0.71875rem, line-height 1.4, `--sr-text-muted`, one line) sit on every such row:
  - **Wide:** at the row's right end, where a listed row has its media marks. The row's grid is `minmax(0, 1fr) auto` with or without an export.
  - **The list 26rem wide or narrower** (phones at ordinary text sizes): on a line of their own under the names, left aligned, 2 px below, so the name keeps the row.
  - **The shipped narrow form** (the list under 15rem): the set-back row takes the form a listed row with media marks takes, with or without an export: the name on the whole row, the second name, then one line with the two link marks at its left and the words at its right, where the media marks sit.
  - An on-list species row is the prior spec's, unchanged.
- **Turning the option on or off:** focus stays on the switch, every open family stays open and gains or loses its set-back rows in place, the sort is unchanged, and the tab issues no scroll.
- **Expand all** opens every family in the model, empty ones included, and stays interruptible as FR-28 lists. Its one limit is in Interaction Notes.
- **While a family fills in or catches up,** it shows the rows it has and nothing in place of the rest: no spinner, no placeholder rows, no line. The block carries `aria-busy="true"`. Rows near the window come first, and every family row's figures are current the whole time. A family larger than one step fills in over a few frames with the option off as well; that is accepted.
- **The page's height is an estimate while families are off screen** (schema 6.5). Accepted on two conditions the Engineer confirms in both engines: the scrollbar does not jump under the pointer during a drag, and Find's reveal lands on its row.

```css
.sr-ft-sp.is-off { grid-template-columns: minmax(0, 1fr) auto; }
.sr-ft-tab[data-media="off"] .sr-ft-sp.is-off { grid-template-columns: minmax(0, 1fr) auto; }
.sr-ft-sp.is-off .sr-birdname-text { font-weight: 400; color: var(--sr-text-muted); }
.sr-ft-sp.is-off .sr-birdname-sci { color: var(--sr-text-muted); }
.sr-ft-offword { font-size: 0.71875rem; line-height: 1.4; color: var(--sr-text-muted); white-space: nowrap; justify-self: end; }
.sr-ft-genus.is-off b { font-weight: 400; color: var(--sr-text-muted); }
.sr-ft-genus.is-off .alt { color: var(--sr-text-muted); }
.sr-ft-frow.is-off .sr-ft-fname .n { font-weight: 400; color: var(--sr-text-muted); }
.sr-ft-frow.is-off .sr-ft-fname .s { color: var(--sr-text-muted); }
.sr-ft-frow.is-off .sr-ft-seen-figs b,
.sr-ft-frow.is-off .sr-ft-seen-figs .pct { font-weight: 400; color: var(--sr-text-muted); }
.sr-ft-oband.is-off h3 { font-weight: 400; color: var(--sr-text-muted); }
.sr-ft-oband.is-off .alt { color: var(--sr-text-muted); }
.sr-ft-oband.is-off p b { font-weight: 400; color: var(--sr-text-muted); }
@container sr-ft-list (max-width: 26rem) {
  .sr-ft-sp.is-off { grid-template-columns: minmax(0, 1fr); row-gap: 2px; }
  .sr-ft-sp.is-off .sr-ft-offword { justify-self: start; }
}
```

In the shipped narrow form's block (`@container sr-ft-list (width < 15rem)`, after the still tier's rules and after the 26rem rule above), every selector that today begins `.sr-ft-tab[data-media="on"] .sr-ft-sp` also matches `.sr-ft-sp.is-off`, and `.sr-ft-offword` joins `.sr-lfl-media` in the last of them (`order: 3; grid-column: 2; margin-top: 6px; justify-self: end`). Tried on the mockup at 320 px and 200% text in both engines: no text of a set-back row leaves the list and the page does not scroll sideways.

### 6. Standing lines and empty lists (FR-31, FR-34, FR-35)

- **The line under a filter** joins the standing notes under the headline (`.sr-ft-notes`, the note register), after "Family totals are world species and do not change with the filters." and before the media scoping note: "Grayed birds are not on the list these settings describe, so some may be birds you have recorded." Plain text, no link or button. It shows exactly when `model.recordedOffList` is true. Because Include Escapees is off by default, a birder whose backup holds an escapee sees it as soon as the option is on, with no filter set.
- **When the filters leave an empty list and the option is on,** the views stay, everything in them is set back, the headline reads its zeros with unfilled bars, and the prior sentence, "No species match these filters.", is one line directly above the view, inside the host, where the sentence stands today: left aligned, 0.8125rem, `--sr-text`, padding 10px 18px (10px 12px on the still tier), a 1 px rule beneath in `--sr-border-subtle`. In full screen it sits under the toolbar at its own height and does not scroll. The tree's tools, Find, full screen, and the opener stay available.
- **With the option off,** and when the birder has no countable species at all in either option state, the prior states are unchanged: the sentence replaces the views.

### 7. Find (FR-29, FR-32, FR-33)

- With the option off Find is unchanged and says nothing about a match among set-back taxa.
- With the option on, a result for an off-list species or an empty branch shows its leading name and its other name in `--sr-text-muted`, and at the right a stack, right aligned, 1 px apart: the level label as today, and beneath it "Not on this list" (`.sr-ft-opt-state`: 0.6875rem, line-height 1.3, `--sr-text-muted`, one line). Inside each rank the birder's own results list first.
- A reveal of an off-list species in the table lands focus on its eBird mark; in the tree it becomes the active node as any taxon does. On the still it opens full screen first, as any reveal does.

### 8. Accessible names (FR-14, FR-22, FR-25)

| Element | Name |
|---|---|
| The option | "Show the rest of the tree", `role="switch"`, state from `aria-checked` |
| Tree, off-list species | "Species, {leading name}[, {second name}], not on this list" (the phrase stands where a listed species says its media kinds or "no media") |
| Tree, empty genus | "Genus, {names}, 0 species, not on this list" |
| Tree, empty family or order | "{Family | Order}, {names}, 0 of {world} species, not on this list" |
| Table, empty family row | the row's text, with ", not on this list" after "world species" as visually hidden text |
| Table, empty order heading | the heading's text, with ", not on this list" after the name as visually hidden text |
| Table, off-list species row | the visible words are the row's own text; the name is not a control; the two marks keep the accessible names `<BirdName>` gives them everywhere |
| Table, empty genus line | its visible words |
| Find result, set back | its visible text, the phrase included |
| The still, option on | "Your family tree: {N} species in {F} {family | families} and {O} {order | orders}, shown with the rest of the tree" ({N}, {F}, {O} are the listed figures, as today) |
| An open family that is not complete | `aria-busy="true"` on the block |
| The withheld Expand all | "Expand all", `aria-disabled="true"`, described by its note |

An on-list node or row never carries the phrase.

### 9. The tree is always readable (re-entry from the device check, 2026-12-01)

**Why.** Three reports from the user's own iPhone and iPad named the tree's zoomed-out state: taps that read as dead after Expand all (fixed at 1.0.80 by moving Expand all's landing, D-99), and then, on 1.0.82, a tree that after Fit did not seem to answer taps and at its smallest was not visible at all. The measurement found nothing stuck. Below one line per row the tree gives each branch height in proportion to its species, so the largest order takes most of the box, everything else folds into a count, and the result is a nearly blank box, a count that does nothing when pressed, and whole screens holding one thin line. No size of device avoids it. The user was shown the pictures and two options and chose this one: **the tree never draws smaller than one readable line per row, and the whole tree at a glance comes from closing branches, never from shrinking them.** They accepted what it costs: the shrunken one-screen picture and most of the zoom range.

Pitches named below (`line`, `twoLine`, `full`) are the prior spec's, section 9.4, unchanged. "Usable height" is the box's height less the column header (columns form) and the plane's top and bottom padding, the same figure the old fit divided.

#### 9.1 The rule

- **The floor.** The pitch is never below `line` and never above `full`, in every form, on every tier, in every Names state, at every text size, with the option on or off. Nothing the user can do, and nothing the code does on its own, produces a pitch under `line`.
- **Every row is named.** At a pitch of `line` or more every sibling has room for a line, so every drawn node is a name on a line of its own. The prior spec's level-of-detail rule 2 never applies and is removed: no count, no dot, and no hidden run is drawn anywhere on the tab, the still included.
- **In Both,** a label takes its second line where its row holds `twoLine` and shows its leading name alone where it does not, as today. At the floor every label is one line.
- **Connectors stay as shipped** (1.25 px in `--sr-border-medium`, dashed to set-back nodes). They are never the only thing in the box, because every row they lead to is a name, and column or indent position carries the hierarchy with them.
- **The box is never nearly blank.** At every scroll position the number of named rows inside the box is at least the smaller of two figures: the rows the drawn tree has, and the rows the box holds at `full` (usable height over `full`, rounded down). Space is empty only below the last row of a tree shorter than the box.
- **Every press shows.** A press on a branch's arrow, or on a branch that is already active, opens or closes it and the rows it adds or removes are drawn inside the box, starting at the pressed row. A press on a name selects it: the row takes the active look and the readout fills. No mark on the tree ignores a press.

#### 9.2 Fit

Fit keeps its place in the toolbar, its glyph, and its word. It no longer changes the pitch below `line`. It closes levels.

- **Levels.** Orders, families, genera, species. "Opened to a level" means every branch above that level is open and every branch at that level is closed; opened to species means every branch is open. Empty branches (option on) are opened and closed on the same terms as any.
- **Which level.** Fit opens the tree to the deepest level whose rows all fit: rows at that level, times `line`, is no more than the usable height. Rows are the slot total the layout itself reports for that expansion in the current form, never a separate count. If not even the orders fit, it opens to orders.
- **Pitch.** Usable height over those rows, held between `line` and `full`. So a tree that fits with room to spare spreads up to full size and no further, and a tree that does not fit is at `line`.
- **Place.** From the top of the tree. The sideways scroll is left where it is, as Collapse all leaves it.
- **The selection.** Fit does not leave the selected node's branch open, so its result is the same for any selection and it always fits. **Records correction (D-114, D-115), superseding "Kept, and not shown":** whenever a change to the open set leaves the active node undrawn (Fit, the zero key, Collapse all, an ancestor's arrow, a change of model), the active node becomes its nearest drawn ancestor, at the one place the rows are laid out, the still excepted; so the panel, Focus, Expand, the parent links and every key act on a drawn node. Kept and not shown, the panel showed a node whose Focus and Expand did nothing and the keys did nothing in the columns form (the Tester's D-1). The same correction governs section 9.9's Help passage ("all three keep what you have selected", reworded in Help) and section 9.11's item 5 ("the selection is what it was").
- **No motion.** The rows arrive at once, as after Collapse all.
- **It is computed at the press.** A later resize, rotation, or change of the readout's height keeps the expansion and the zoom as any relayout does; it does not fit again.
- **What a person sees.** With the option on, on a phone, the 45 orders at one line each, which scroll about two boxes. With the option off and a list of some twenty orders, the orders in one box on most screens. Under a Region or Year filter that leaves a small list, families or genera as well.
- **Enabled or not.** Fit is `disabled` exactly when a press would change nothing: the expansion already equals the level Fit would choose, the pitch equals the pitch Fit would set, and the box is at its top. Otherwise it is enabled. **Records correction (D-113, family-rollups-and-tree D-38(b)):** it carries `aria-disabled` and keeps its tab stop, as Zoom in does at full zoom; this sentence first read "native `disabled`", which misread how Zoom in is built. It is also disabled, with the other tree tools, while there is no tree.
- **Accessible name.** "Fit the tree to the box". The visible word stays "Fit", and the still-tier cell's caption stays "Fit".

#### 9.3 Zoom out, Zoom in, pinch, the wheel, and the keys

- **Zoom out** steps by 1.5 about the box's middle and stops at `line`, snapping to it within 6% as it snapped to the fit. It is disabled at `line` (**records correction, D-113:** `aria-disabled` with its tab stop kept, not native `disabled`), with no reason line: it has reached its limit, as Zoom in has at `full`, and the readout beside it says where the zoom is.
- **Zoom in** is unchanged: it steps to `full` and is `disabled` there.
- **Pinch out, a trackpad pinch out, and Ctrl or Command with the wheel** stop at `line`. Past the limit the gesture does nothing; the tree does not rubber-band below it.
- **Keys, with focus in the tree:** `+` or `=` zooms in one step; `-` zooms out one step and does nothing at `line`; `0` does exactly what the Fit control does at that moment, and nothing while Fit is disabled.
- From `full`, Zoom out reaches the floor in at most two presses in every form, tier, and Names state, because the step is 1.5 and `full` is never more than 2.25 times `line`.

#### 9.4 Focus, a press on a branch, a filter change, and Find

- **Focus** (the readout's action on a branch) sets the pitch to the usable height over that branch's rows as it is now expanded, held between `line` and `full`. If the branch then fits in the box it is centered, as today. If it does not, its first row sits at the top of the box and the rest scrolls. Focus changes no expansion.
- **A press that opens or closes a branch** keeps the pitch. The branch that re-fitted the tree when it was at the fit is removed with the fit.
- **A filter change that removes the selected node or the anchor** keeps the zoom and falls back by the anchor rule (the nearest drawn ancestor, then the top). It never fits. (With the option on this cannot happen, FR-19.)
- **Find's reveal** lands as it does today. Its rule of raising the zoom to one line per leaf can no longer be needed, since the zoom is never below it.
- **A press on a count** no longer exists, because no count is drawn.

#### 9.5 The zoom readout and the hint

- **The readout** shows the pitch as a whole percentage of `full`, as today: `round(pitch / full x 100)` and a percent sign. Its least value is the floor's share of `full`, read from the metrics and never typed in: 69% (columns) and 79% (outline) in Common and Scientific, 50% and 55% in Both; on the still tier 60% and 65%, and 45% and 50% in Both. Every enabled press of Zoom out or Zoom in changes the figure.
- **The hint** in the resting readout is one sentence in every state: "Drag to move. Pinch, or hold Ctrl or Command and scroll, to zoom." The second hint, about counts, is removed.

#### 9.6 The still (phone in the page)

- **What it draws.** The model's orders only, one line each at the outline's `line`, in eBird's sequence from the top, each with its leading name and its "seen/world" figure, with the set-back look on empty orders. Nothing beneath an order is drawn, whatever is open in the tab's own view.
- **What it ignores.** The tab's expansion, zoom, place, and selection. It draws no active look and no lineage, even when the last state had a selection: it is an inert picture, and a highlighted row in it would read as a control. The selection is still held and is drawn again in full screen.
- **Cut and fade.** Where the orders are taller than the box, the box cuts them and the existing 3.5rem fade covers the bottom edge; where they are not, there is no fade. Its box, its name, the opener, and the press that opens full screen are unchanged.
- **Why restated.** The old rule drew the current expansion at the larger of the fit and one line per order, which after Expand all in full screen came out as one name and two counts. At arrival the old rule and this one draw the same picture, the one the user approved.

#### 9.7 A view kept from before

- The tree's zoom is per-session and is not stored, so an update or a relaunch starts at arrival, which is full zoom. No saved view at the old fit exists on disk.
- Within a session a view is kept as a fraction of `full` and a place. When a kept view is turned back into a pitch (on a resize, a rotation, entering or leaving full screen, a change of form, Names, or text size, a new model, or a return from the table), the pitch is held between the new form's `line` and `full` **inside the layout function, before anything is drawn.** A fraction below the floor, from any source, lands at `line` at the kept place.
- No frame is ever drawn below the floor and then corrected: the clamp is not an effect that runs after a paint.
- The kept view's "at the fit" flag is removed. Nothing follows the fit on a relayout.

#### 9.8 By surface, and what stays as shipped

- **One rule everywhere.** Phone in full screen, tablet in both orientations, and desktop in the page and in full screen follow sections 9.1 to 9.5 and 9.7 with no branch by device, width, or orientation. Only the figures of `line` and `full` differ, through the metrics the tree already has. The phone in the page is the still, section 9.6.
- **Stays exactly as shipped:** where Expand all, Collapse all, and Reset land (full zoom, from the top; section 3); where Find lands; keeping place when the option changes (section 3); the press rule and the keyboard table apart from `0`; the set-back look apart from counts and dots; full screen, the opener, and the still's box and name; the table; every figure.

#### 9.9 Strings

| Home | String, exactly |
|---|---|
| Fit, visible word and still-tier caption | "Fit" (unchanged) |
| Fit, accessible name | "Fit the tree to the box" (was "Fit the whole tree") |
| Zoom readout | "{n}%", n as section 9.5 gives it |
| Readout hint, every state | "Drag to move. Pinch, or hold Ctrl or Command and scroll, to zoom." (unchanged) |
| Removed | "Where names do not fit, a branch shows as a count. Zoom in, or press a count, to see every name."; "Zoom in to this part of the tree"; every tree count form ("{m} species", "{n} {orders, families, genera} · {m} species", and the option-on forms with "{seen} of") |

**Help** (`docs/HELP.md`, the Family Tree section; in-app, written without a stop). Three passages change, and the claims guard follows them:

- In place of the sentences from "Zoom with the toolbar's buttons" through "to see every name.": "Zoom with the toolbar's buttons, with Ctrl or Command and the scroll wheel, or by pinching. Zooming out stops at compact rows, one line for each name, so every name stays readable. **Fit** closes branches until the tree fits in the box, down to the deepest level that fits (species, genera, families, or orders), and shows the orders from the top when even those do not fit; **Reset** returns to where it opened. In the tree, **Expand all** opens every branch and shows the tree from its top at full size, and **Collapse all** closes every branch down to the orders; all three keep what you have selected. Drag to move around, or scroll."
- In place of "and **Focus**, which fits that branch in the box": "and **Focus**, which brings that branch into the box, zooming out as far as compact rows if it needs to".
- In place of "and plus, minus and zero zoom in, out and to fit": "plus and minus zoom in and out, and zero does what **Fit** does".

No sentence of the README, the website, or the App Store listing changes: "a tree you can zoom" stays true. No published picture changes: the toolbar keeps the Fit control and the readout, and the published Family Tree picture shows the tree at full zoom.

#### 9.10 For the Engineer

1. No code path yields a pitch under `line`: the zoom tools, pinch and wheel, the keys, Focus, Fit, a branch press, every relayout, and a kept view all hold it. `kFit`, the at-fit state, and the re-fit inside the branch press are removed.
2. Fit is the level rule of section 9.2, with its disabled state computed from the same function that performs it, so the two cannot disagree.
3. Counts, dots, their press, their title, the counts hint, the count strings, the `.sr-ft-bundle` rules, and the set-back count and hollow-dot rules are deleted, not hidden.
4. The window clamp (`DIAGRAM_MOUNTED_MAX`) only trims what is mounted outside the box. It never folds or drops a row inside the box. By arithmetic it does not bind at `line` until a box is several thousand pixels tall; confirm that at the tallest box the app can have, and state the figure.
5. The still draws from the model's orders alone (section 9.6); it does not read the tab's expansion, view, or active node.
6. The clamp of a kept view happens before layout (section 9.7).
7. A tool that becomes disabled by its own press (Fit, Zoom out at the floor) is handled as Zoom in at full zoom is handled today; this section changes no focus behavior.
8. The harness legs that go to the fit to count marks, or press Fit last, are rewritten to the properties of section 9.11.

#### 9.11 For the Tester

Each holds in WebKit and Chromium, with touch and without, at phone full screen, tablet portrait and landscape, and desktop in the page and in full screen; at 100% and 200% text; in both forms and all three Names states; with the option off and on; on the demo list, a made-up list, and a list of every species; and after every way in (the Fit control, `0`, Zoom out held, `-` held, pinch out, the wheel, Focus on the largest order, a filter change, rotation, full screen in and out, the table and back).

1. The pitch is at least `line` and at most `full`.
2. The tree holds no count and no dot element, and the still holds none.
3. Named rows inside the box are at least the smaller of the drawn tree's rows and the rows the box holds at `full`, read at the top, the middle, the bottom, and inside the largest order.
4. A tap on a branch's arrow changes the rows drawn inside the box. A tap on a name gives that row the active look and fills the readout. Each is checked by what is drawn, not by the state it sets.
5. After Fit: either every row of the tree is inside the box, or only orders are open; the box is at its top; the selection is what it was; Fit is disabled; a second press and `0` change nothing.
6. Fit is enabled after any change that would make its press visible (a branch opened, a zoom step, a scroll away from the top).
7. Zoom out is disabled exactly at `line` and Zoom in exactly at `full`; the readout never shows the same figure after two enabled presses in a row, and never a figure under the floor's share.
8. Focus on a branch taller than the box lands at `line` with the branch's first row at the top of the box; Focus on one that fits centers it.
9. The still, after each of arrival, Expand all, Collapse all, Fit, and a selection made in full screen: orders only, one line each from the top, no active look, the same picture every time for the same model.
10. A view forced below the floor (a kept fraction under the floor's share, set by the test) draws its first frame at `line`: no frame below it is ever observed.
11. The hint reads the one sentence in every state, and the removed strings appear nowhere in the tab.
12. The mounted-mark clamp is never exceeded and never removes a row from inside the box.

## Component Usage

- **`ToggleSwitch`** (shared, boxed) for the option. No new control form.
- **`<BirdName>`** with `hasEntry` false and no open-species handler for every off-list species, in the table and the readout: the shared plain-text form with both marks. On this tab `hasEntry` is true exactly for a species on the current list.
- **`Button`** for every control, the withheld Expand all included; **`OutboundLink`** for the Birds of the World family link on empty families as on any.
- **The Life Lists media presence cell** is absent on a set-back row and leaf, never drawn empty.
- **The house combobox** for Find, with one added line in a result row.
- The tree's nodes, edges, lanes, and readout and the table's rows are the prior spec's elements with one added class each for the set-back state (`is-off` in the mockup), set from `leaf.off` and `isEmptyBranch` only. Two paths join the tree's edge layer: the lines to set-back nodes and the lineage over set-back nodes. The count pill and the dot, own and set back, are not components of the tree any more (2026-12-01, section 9).

## Design Tokens Applied

No token is added. Every color below exists in both themes.

| Use | Token |
|---|---|
| Set-back names, second names, figures, the words on a row, the readout's state line, Find's phrase | `--sr-text-muted` |
| Set-back branch lines and leaders, all dashed | `--sr-border-medium` |
| Active fill, ring, and twisty, and the lineage path, on a set-back node | `--sr-accent-bg`, `--sr-accent` |
| Hover | `--sr-surface-subtle` |
| The empty-list line above a view that stays | `--sr-text`, `--sr-border-subtle` |
| The withheld Expand all | `--sr-border`, `--sr-surface-subtle`, `--sr-text-disabled` (the shared disabled-control look); its note in `--sr-text-muted` |

**For the parse-the-tokens test (NFR-09).** Text pairs, each at 4.5 to 1 in both themes: `--sr-text-muted` on `--sr-surface`, `--sr-surface-faint`, `--sr-surface-subtle`, and `--sr-accent-bg`. No non-text pair carries the state alone since 2026-12-01: the hollow dot, whose ring was the one such pair, is retired with dots (section 9), so the rows that held it are removed, not left to pass on a mark that is never drawn.

**Type.** No new role. A set-back name keeps its level's size; only its weight and color change. The words on a row use the note size (0.71875rem); the readout's state line 0.75rem; Find's phrase 0.6875rem.

## Interaction Notes

- **The option is one input of the one model.** Both views render from it; neither decides on-list or empty by its own computation.
- **Stored on:** the first model drawn after loading follows the stored value, so a stored "on" never shows the option-off tab first. Arrival is then the option-on arrival: from the top, the birder's branches open, empty branches closed.
- **Pointer and keys** on a set-back node are the prior spec's, with one difference already stated: Enter or Space on an off-list species moves focus to its eBird mark in the readout.
- **Find's reveal** of a set-back taxon opens its ancestors (tree) or its family (table) as for any taxon and changes neither a filter nor the option.
- **Expand all on an engine that cannot skip off-screen layout** (`tableSkipsOffscreenLayout()` false: the iPhone and iPad apps before iOS 18, the Mac app where the system's WebKit is older than 18, and an older browser on the self-hosted web version). The option stays available there, with the tree, Find, and opening any family by a press. Only the table's Expand all is withheld, and only while the option is on:
  - The control keeps its place, its glyph, its word, and its focus stop. It carries `aria-disabled="true"` (not `disabled`), takes the shared disabled look (`--sr-border` edge, `--sr-surface-subtle` ground, `--sr-text-disabled` text, `cursor: not-allowed`), and ignores a press, Enter, and Space.
  - A note sits directly under the toolbar, inside the host, wired to the control with `aria-describedby`: the tab's note register (0.75rem, line-height 1.5, `--sr-text-muted`), padding 0 18px 10px (0 12px 10px on the still tier), plain text. Its words are in Content Notes.
  - The note and the inert state show only in the table view while the option is on. With the option off, and in the tree view, Expand all is as today. Collapse all is never affected.
  - On the still tier the control is the existing cell (glyph over "Expand") with the same disabled look.
  - This is the house pattern for a control that cannot act (the Media pills without an export). The control is never removed.
- **Layout is by class.** The words' place on a row, the narrow forms, and the option's row on the still tier are container or tier rules in the stylesheet; nothing responsive sits in an inline style.
- **Reduced motion:** nothing new moves, so nothing new needs a fallback.

## Motion Spec

No new motion is introduced, and no library is added. One line for each interaction the option touches:

- The option's switch knob and track: ease-out, 180ms, no origin, instant under reduced motion, CSS (the shared `ToggleSwitch`).
- Nodes and rows the option adds or removes: no motion, instant by design (a model change re-lays the view at once, as a filter change does), nothing to reduce, none.
- The relayout that keeps place on the option's change: no motion, instant, nothing to reduce, none.
- Children a press adds under a set-back branch, columns form: `cubic-bezier(0.2, 0, 0, 1)`, 180ms, from 0.5rem toward the parent (left), instant under reduced motion, CSS (the prior rule, unchanged).
- Children a press adds under a set-back branch, outline form: `cubic-bezier(0.2, 0, 0, 1)`, 180ms, from 0.25rem above, instant under reduced motion, CSS (unchanged).
- A set-back branch's twisty and an empty family's row chevron: ease-out, 140ms, its own center, instant under reduced motion, CSS (unchanged).
- An opened family's first step of rows: `cubic-bezier(0.2, 0, 0, 1)`, 180ms, from 4px above, instant under reduced motion, CSS (unchanged).
- Later steps of the same family, and rows arriving while a family catches up: no motion, instant, nothing to reduce, none.
- Hover on a set-back node or row: ease-out, 120ms, no origin, instant under reduced motion, CSS (unchanged).
- Readout content when a set-back node becomes active: `cubic-bezier(0.2, 0, 0, 1)`, 140ms, opacity only, instant under reduced motion, CSS (unchanged).
- Find's list opening with set-back results in it: `cubic-bezier(0.2, 0, 0, 1)`, 140ms, `scaleY(0.92)` from the field's top left, close instant, instant under reduced motion, CSS (unchanged).
- The withheld Expand all and its note appearing or leaving with the option: no motion, instant, nothing to reduce, none.

## Content Notes

No em dashes, American spelling ("grayed"), the serial comma, tab names from `TAB_LABELS`. Every string below is built in `familyTreeCopy.ts`, with count-of-one agreement and locale grouping for every count. The phrase has one source and two forms. No string says a bird is unseen, not seen, or never recorded.

| Home | String, exactly |
|---|---|
| The option's label and accessible name | "Show the rest of the tree" |
| The phrase, inside an accessible name | "not on this list" |
| The phrase, as a visible label (table species row, empty genus line, readout state line, Find result) | "Not on this list" |
| Standing note under a filter | "Grayed birds are not on the list these settings describe, so some may be birds you have recorded." |
| Table genus line, option on, a genus with listed species | "{n} on this list" |
| Tree node names, set back | "Species, {names}, not on this list"; "Genus, {names}, 0 species, not on this list"; "Family, {names}, 0 of {world} species, not on this list"; "Order, {names}, 0 of {world} species, not on this list" |
| The still's name, option on | "Your family tree: {N} species in {F} {family | families} and {O} {order | orders}, shown with the rest of the tree" |
| The withheld Expand all's note, iPhone and iPad apps | "Expand all needs iOS 18 or later while Show the rest of the tree is on. Open one family at a time, or use Find." |
| The same note, anywhere else the predicate is false | "Expand all needs newer system or browser software while Show the rest of the tree is on. Open one family at a time, or use Find." |
| The tree's zoom, Fit, hint, and Help strings | Section 9.9 (2026-12-01). The tree count strings and the readout's "1%" least value that stood in this table are retired |
| Unchanged and reused | "No species match these filters."; "No countable species in your eBird backup yet."; "Family totals are world species and do not change with the filters."; "Nothing matches this search."; "{n} species" (the table's genus line with the option off); "{n} species seen"; "{seen} of {world} world species"; "{n} of {world} world {family | families}"; "Birds of the World" with its accessible name; every other string of the prior spec |

The option's name inside the two notes is read from the label constant, not retyped. Which of the two notes shows is a named predicate's answer, never a raw platform read. Help (`docs/HELP.md`) follows FR-38 and uses the option's name, "grayed" for the set-back birds, and the phrase above.

## Settled with the user (D-52)

| Subject | Settled |
|---|---|
| The set-back look | Grayed with dashed branches: `--sr-text-muted`, weight 400, dashed lines, no new token |
| The option's name and place | "Show the rest of the tree", beside Names in the view bar, a row of its own on a phone |
| A bird recorded but left off the list by the current settings | Looks the same as one never recorded: two states only, with the standing note |
| Estimated page height in the table | Accepted on the two conditions in section 5 |
| Engines that cannot skip off-screen layout | The option stays; the table's Expand all is present and inert with its reason in place while the option is on |
| The words on every set-back table row | Kept: "Not on this list", visible |
| Tree counts with the option on | "{seen} of {m} species" at D-52; superseded 2026-12-01 by the user's later choice (section 9): no count is drawn |
| Keeping place on the option's change | The active node when it is in the box, otherwise the top node (section 3) |
| The still | The same still from the option's model; its rule restated 2026-12-01 as orders only (section 9.6), the same picture at arrival |
| A family filling in | Nothing new is drawn |

## Considered and not built

One line each, so none is read as scope:

- **Grayed with no line cue:** offered; tone and weight alone do not tell the birder's branches from the rest at Fit.
- **Grayed with a hollow ring before each name:** offered; the busiest of the three at world size. No ring is built anywhere.
- **The switch beside Include Escapees:** the plan's first default; the strip's controls decide which birds count and reset each session, and this one does neither.
- **Expand all absent while the option is on:** offered; a control that vanishes says nothing about why.
- **A third look for a bird recorded outside the current settings:** not built; it would change the model and re-enter the plan at its first stage.
- **A spinner, placeholder rows, or a line while a family fills in:** not built.
- **A mark in place of the words on a table row:** not built; it is the first thing to try if the repeated words prove too much at the live look.

## Where this spec governs

The Planner's errand of the same day (`decisions.md`, D-53) amends the PRD on FR-18, FR-24, FR-08, FR-27, FR-28, FR-45, and QA-37 to match what is settled here. On the subjects below this spec governs; if a requirement still reads otherwise after that errand, it is returned to The Planner and not built around.

| Subject | This spec | What it refines |
|---|---|---|
| Keeping place on the option's change | Section 3: the active node in the box holds; otherwise the top node, at the very top too | FR-18's top anchor together with "the active node is in view"; schema 7's "the existing anchor rule" |
| The genus line's words with the option on | Section 5: "{n} on this list" | FR-24 fixes the figure; the words are this spec's |
| A count in the tree | Section 9.1: none is drawn (2026-12-01; it was "{seen} of {m} species" with the option on) | Schema 7 and D-36 passed the ruling here; the prior spec's level-of-detail rule 2 |
| The tree's lower zoom limit, Fit, Focus, and the still | Section 9 | The prior spec's sections 9.4 to 9.6 and 10.1; prior QA-55's "every drawn node inside the box" now holds by closing levels, not by shrinking |
| A set-back active node | Section 2: the same fill and ring; the name stays muted and steps to 600 | FR-13's "no weaker": the two shape cues are identical and the weight step is kept |
| The option's place | Section 1: the view bar | PRD Open Question 3's default |
| The limit on older engines | Interaction Notes: Expand all withheld, present and inert | FR-45 as first written; schema 6.6 and D-34 recommend this form |
| Readout tab stops for the off-list forms | Section 4 | FR-15 and QA-14 defer to this spec's counts |
| Class names and row pitches | The built tab's names; the Engineer's measured pitches (schema 6.5) | The mockup's names and its rough estimates |

## Open for the live look at the built app

Not settled on the mockup, and owed a look in the built app before the deploy gate:

- **The dashes at every zoom level and text size,** in WebKit and Chromium, in the columns and outline forms, and in the still. The mockup draws them at 100% text on one roster.
- **The words under the name on a real phone** in a family of several hundred species: the row is three lines in Both.
- **The estimated page height:** the largest single shift when scrolling back up through families never drawn, in WebKit, and the two conditions of section 5.
- **The row pitch estimates** for containment, measured per form in both engines and both faces. The mockup's are rough.
- **The always-readable tree (section 9) on the user's iPhone and iPad,** in Safari before anything ships: Fit at each orientation and with the readout grown by a selection; zooming out to compact rows and tapping there; the still after Expand all in full screen. The list in section 9.11 is what to try.
- **Compact rows under a thumb:** a row at the floor is one line tall (1.375rem in the outline). Every action on a row also has a toolbar, readout, or keyboard path, but the look says whether the floor is comfortable to tap.
- **The view bar at widths between the still tier and a wide window,** and at 150% and 200% text: where the option wraps, and that it never crowds Names.
- **The withheld Expand all** on the fallback path (WebKit with the containment rule removed): the inert look, the note's place, and that a screen reader reads the reason.
- **Screen readers:** how VoiceOver and TalkBack read a set-back node, a set-back row, the busy state of a family, and the option's switch.
- **A list much larger than the saved backup's,** where few branches are empty and most of the tree is the birder's own.
