# Design Spec: Family Tree Unseen Branches

The Engineer builds from this document. The user reviewed the first direction on the design preview page on 2026-11-28 and took every recommendation (`decisions.md`, D-52); what follows is that direction, stated as settled.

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

**What is set back:** every off-list species (`leaf.off`) and every empty branch (`isEmptyBranch`), the branch's own node and everything beneath it; a level-of-detail count only when every node of its run is set back (`Mark.off`). Nothing else. A branch with one listed species among hundreds is drawn as the birder's own. There are two states only, on the list and off it: a bird the backup holds that the current Region, Year, Media, or Include Escapees setting leaves off the list is set back exactly like one never recorded.

**Tone.** Names, second names, and figures of a set-back node or row use `--sr-text-muted`. Ratios against every surface a set-back name is drawn on, from the tokens and read back as drawn in Chromium and WebKit, which agree to two decimals:

| Surface | Where a set-back name meets it | Light | Dark |
|---|---|---|---|
| `--sr-surface` | tree family and species lanes at rest; table family row and order heading; Find's list | 5.28 | 6.91 |
| `--sr-surface-faint` | tree order and genus lanes at rest; an opened family's rows; the readout | 5.05 | 6.63 |
| `--sr-surface-subtle` | hover on a node or a family row; Find's active option | 4.80 | 5.81 |
| `--sr-accent-bg` | the active node's fill | 4.70 | 5.82 |

`--sr-text-gray` is used on nothing set back: it reads 4.40 (light) and 4.35 (dark) on the hover surface. A set-back second name is therefore `--sr-text-muted` too, told from its leading name by size and italic as today.

**Weight.** A set-back name is 400 at every level, where an own order is 700, an own family 600, and an own genus and species 500. Zeros in a set-back figure are not bold.

**Line.** The branch line to every set-back node is dashed, an open empty branch's leader is dashed, a set-back count's pill has a dashed edge, and the lineage path over set-back nodes is dashed. The dashes reinforce the tone, the weight, and the words; they are not the sole carrier of the state, so they keep the existing lines' token and are not held to 3 to 1, the posture the existing branch lines already have.

**The cues that are not color, by place:**

| Where | Cue |
|---|---|
| Tree node | Weight 400; the figure "0/{world}" (order, family) or "0" (genus) unbolded; a dashed line to it |
| Tree count | The words "**0** of {m} species"; no fill; a dashed edge |
| A run too small for a count | A hollow dot on its branch line where an own run has a filled dot |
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
/* counts */
.sr-ft-bundle b { font-weight: 600; color: var(--sr-text); }
.sr-ft-bundle.is-off { background: transparent; border-style: dashed; }
.sr-ft-bundle.is-off b { font-weight: 500; color: inherit; }
/* edges: three more paths beside the three the tree has */
.sr-ft-edges .e-line-off { fill: none; stroke: var(--sr-border-medium); stroke-width: 1.25; stroke-dasharray: 3 3; }
.sr-ft-edges .e-path-off { fill: none; stroke: var(--sr-accent); stroke-width: 2; stroke-linecap: butt; stroke-dasharray: 5 4; }
.sr-ft-edges .e-dot-off  { fill: var(--sr-surface); stroke: var(--sr-border-input); stroke-width: 1.25; }
```

The hollow dot is the existing dot's circle (radius 2.5 px) with the fill and ring above. `--sr-border-input` holds 3 to 1 as its ring on both lanes (light 3.43 and 3.28, dark 3.61 and 3.46).

### 3. The tree with the option on (FR-12 to FR-21; schema 7)

- **What is drawn:** every order, family, genus, and species of the option-on model in taxonomic position, as nodes like any other: they expand, collapse, take the active state by pointer and keys, appear in the readout, are found, and are fitted by Focus. Layout, pitches, lanes, the columns and outline forms, level of detail, zoom, Fit, Reset, and the keyboard table are the prior spec's, unchanged.
- **Node content.** A set-back branch is the prior chip with its figure reading "0/{world}" (order, family) or "0" (genus). A set-back species is its name, and its second name where the room holds two lines, with no media cell.
- **Arrival and Reset.** An empty branch arrives closed. Every branch open on arrival with the option off is open with it on. An off-list species inside an open genus that holds a listed species is shown in place, in sequence. So in the columns form the first thing read is still the birder's species by name, now with the rest of each genus they have touched beside them, and one closed gray chip for each genus, family, and order they have not. In the outline form, the birder's orders open to their families and empty orders are closed.
- **Expand all** opens every branch of the model in both option states and lands at full zoom from the top of the tree, as Collapse all and Reset land (amended 2026-11-30, D-99). It used to land at the fit, where the whole classification is 1 to 4% of full zoom and a press that opens or closes a branch has no room to draw what it opened, so on a phone the taps read as dead. Fit remains the one press that shows the whole tree.
  - **The selection after Expand all:** kept, and not scrolled to. The top of the tree is in view, the active node stays active and the readout keeps showing it, and the node itself may be off screen. This is what Collapse all does today, so the pair behaves as one; Reset is the one of the three that clears the selection. The sideways scroll is left where it is.
  - The press rule is the prior spec's (its section 9.7) and is unchanged. Collapse all and Reset are unchanged.
- **Turning the option on or off is a relayout, never an arrival.** No reset, no fit, no scroll to the top. Zoom, expansion, and the active node are kept. Place is kept by one rule with two cases:
  1. When the active node is in the box and is in both models, it holds its place on screen (its row's middle stays at the same height in the box) and the rest of the tree arrives around it.
  2. Otherwise the node at the top of the box holds, with its offset, by the existing anchor rule; if it has left the model its nearest drawn ancestor is used, then the top. This holds at the very top of the tree too: the first node in the box stays where it was and what precedes it in eBird's sequence arrives above it, reached by scrolling up.
- **Turning the option off with a set-back node active:** the active node becomes its nearest ancestor that is in the option-off model, or nothing. If that makes a different node active and it is outside the box, the least scroll that shows it.
- **A node the option adds arrives without animation,** as nodes do on a filter change. The entrance motion stays for children a press adds, under set-back branches as under any.
- **Counts.** With the option off a count reads as it always has ("{m} species"; "{n} {orders | families | genera} · {m} species"). With the option on it says how many of the species it stands for are on the list: "**{seen}** of {m} species" for a run of species, and "{n} {order | orders | family | families | genus | genera} · **{seen}** of {m} species" otherwise, with {seen} in `--sr-text` at 600 and the rest as today. A run with none on the list is set back: the same words with a plain zero, no fill, a dashed edge. A press on a count zooms to its run as today. No total of off-list birds is shown anywhere.
- **The zoom readout** never reads "0%": with the whole classification open the fit is under half a percent of full zoom, and the readout's least value is "1%".
- **The still on the still tier:** the same still, drawn from the option's model with the look applied: the tree from its top at the larger of the true fit and one line per order, cut by its box with the existing fade. With the option on its first lines are eBird's first orders, set back, and the birder's orders stand out below them in the primary color and weight. Its accessible name gains a clause while the option is on (section 8). The opener, its helper line, and full screen are unchanged, and zoom, place, expansion, and the active node survive full screen in both option states.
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

## Component Usage

- **`ToggleSwitch`** (shared, boxed) for the option. No new control form.
- **`<BirdName>`** with `hasEntry` false and no open-species handler for every off-list species, in the table and the readout: the shared plain-text form with both marks. On this tab `hasEntry` is true exactly for a species on the current list.
- **`Button`** for every control, the withheld Expand all included; **`OutboundLink`** for the Birds of the World family link on empty families as on any.
- **The Life Lists media presence cell** is absent on a set-back row and leaf, never drawn empty.
- **The house combobox** for Find, with one added line in a result row.
- The tree's nodes, counts, edges, lanes, and readout and the table's rows are the prior spec's elements with one added class each for the set-back state (`is-off` in the mockup), set from `leaf.off`, `isEmptyBranch`, and `Mark.off` only. Three paths join the tree's edge layer beside the three it has: the lines to set-back nodes, the hollow dots, and the lineage over set-back nodes.

## Design Tokens Applied

No token is added. Every color below exists in both themes.

| Use | Token |
|---|---|
| Set-back names, second names, figures, the words on a row, the readout's state line, Find's phrase | `--sr-text-muted` |
| Set-back branch lines, leaders, and a set-back count's edge, all dashed | `--sr-border-medium` |
| The hollow dot's ring | `--sr-border-input` |
| The hollow dot's fill | `--sr-surface` |
| A set-back count's ground | none (transparent) |
| The listed figure inside a count | `--sr-text` |
| Active fill, ring, and twisty, and the lineage path, on a set-back node | `--sr-accent-bg`, `--sr-accent` |
| Hover | `--sr-surface-subtle` |
| The empty-list line above a view that stays | `--sr-text`, `--sr-border-subtle` |
| The withheld Expand all | `--sr-border`, `--sr-surface-subtle`, `--sr-text-disabled` (the shared disabled-control look); its note in `--sr-text-muted` |

**For the parse-the-tokens test (NFR-09).** Text pairs, each at 4.5 to 1 in both themes: `--sr-text-muted` on `--sr-surface`, `--sr-surface-faint`, `--sr-surface-subtle`, and `--sr-accent-bg`. Non-text pair, at 3 to 1 in both themes: `--sr-border-input` on `--sr-surface` and on `--sr-surface-faint` (the hollow dot's ring against its own fill and against the lane beside it).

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
| Tree count, option on, a run of species | "{seen} of {m} species" |
| Tree count, option on, a run of branches | "{n} order · {seen} of {m} species"; "{n} orders · ..."; "{n} family · ..."; "{n} families · ..."; "{n} genus · ..."; "{n} genera · ..." |
| Tree node names, set back | "Species, {names}, not on this list"; "Genus, {names}, 0 species, not on this list"; "Family, {names}, 0 of {world} species, not on this list"; "Order, {names}, 0 of {world} species, not on this list" |
| The still's name, option on | "Your family tree: {N} species in {F} {family | families} and {O} {order | orders}, shown with the rest of the tree" |
| The withheld Expand all's note, iPhone and iPad apps | "Expand all needs iOS 18 or later while Show the rest of the tree is on. Open one family at a time, or use Find." |
| The same note, anywhere else the predicate is false | "Expand all needs newer system or browser software while Show the rest of the tree is on. Open one family at a time, or use Find." |
| Zoom readout's least value | "1%" |
| Unchanged and reused | "No species match these filters."; "No countable species in your eBird backup yet."; "Family totals are world species and do not change with the filters."; "Nothing matches this search."; "{n} species" (genus line and counts with the option off); "{n} species seen"; "{seen} of {world} world species"; "{n} of {world} world {family | families}"; "Birds of the World" with its accessible name; every other string of the prior spec |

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
| Tree counts with the option on | "{seen} of {m} species" |
| Keeping place on the option's change | The active node when it is in the box, otherwise the top node (section 3) |
| The still | The same still from the option's model |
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
| A count in the tree | Section 3: "{seen} of {m} species" with the option on | Schema 7 and D-36 passed the ruling here; it is not one of FR-08's figures |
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
- **The zoom readout** at the fit with the whole classification open: confirm it reads "1%" and never "0%".
- **The view bar at widths between the still tier and a wide window,** and at 150% and 200% text: where the option wraps, and that it never crowds Names.
- **The withheld Expand all** on the fallback path (WebKit with the containment rule removed): the inert look, the note's place, and that a screen reader reads the reason.
- **Screen readers:** how VoiceOver and TalkBack read a set-back node, a set-back row, the busy state of a family, and the option's switch.
- **A list much larger than the saved backup's,** where few branches are empty and most of the tree is the birder's own.
