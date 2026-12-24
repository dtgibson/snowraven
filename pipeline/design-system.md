# SnowRaven Design System

Canonical design source for all features. Established from the system already
in force across 61 shipped versions (formerly `brand.md`, which remains for
history); captured into the pipeline at the checklists-tab feature (2026-06-10).
Authoritative token values live in `frontend/src/globals.css` (`:root` +
`[data-theme="dark"]`) — this file records intent, patterns, and rationale.

## Feel
Quiet utility — simple, straightforward, intuitive; calm and purposeful, no
clutter. The tool gets out of the user's way. Color is restrained: the green
means "actionable or active," and almost nothing else is colored. Informative,
never promotional.

## Tokens (intent layer — values in globals.css, both themes)
- **Accent:** `--sr-accent` #277448 (the brand's Irish clover green #2D8653,
  darkened to hold 4.5:1 as text on every light surface; dark theme #34D399),
  with `--sr-accent-strong/bg/border`, `--sr-on-accent`. Used for links, active
  states, primary actions, key counts — one accent per surface, not everywhere.
- **Surfaces:** `--sr-bg` page, `--sr-surface` cards, `--sr-surface-subtle`
  hover/inset, `--sr-surface-faint` control strips and expanded panels.
- **Text:** `--sr-text` primary, `--sr-text-muted` secondary,
  `--sr-text-gray` metadata, `--sr-text-disabled` counts/placeholders.
  `--sr-text-gray` is sized to clear 4.5:1 on every fill it meets:
  `--sr-surface`, `--sr-bg`, `--sr-surface-faint`, `--sr-surface-subtle` and
  `--sr-accent-bg`, in both themes, and never to out-ink `--sr-text-muted`
  (`lib/familyTreeCss.test.ts` holds both). It is not sized for
  `--sr-accent-bg-hover` or `--sr-quote-bg`; text on those takes
  `--sr-text-muted` or `--sr-text`. `--sr-text-footer` holds the same two
  values.
- **Borders:** `--sr-border`, `--sr-border-subtle` (row separators),
  `--sr-border-medium` (interactive outlines).
- **Scrim:** `--sr-scrim` is the modal backdrop, the app's own ink at an
  alpha rather than pure black (light `rgba(15,17,23,0.36)`, dark
  `rgba(9,9,11,0.6)`). Every fixed overlay backdrop uses it through
  `.sr-dlg-root`; do not re-inline an `rgba(0,0,0,...)` scrim. The shared
  shell is `components/ui/ModalDialog.tsx` (see Patterns).
- **Quote blocks:** `--sr-quote-bg`/`--sr-quote-border` (v0.5.26) for quoted
  user comments.
- **Tiers:** `--sr-tier-N` (+`-rgb` triplets) for breeding-code tiers.
- **Rainbow swatches:** `--sr-rainbow-{red,orange,yellow,green,blue,indigo,violet}` (Statistics → Frivolous Lists / Rainbow Warrior, v0.5.36) — decorative color dots, per-theme (saturated on light, luminous on dark), each with a 1px `--sr-border-medium` ring and `opacity: 0.30` when unfilled. The color NAME is the accessible text, so these are not held to text contrast.
- **County choropleth ramp:** `--sr-county-{1..10}` (+ `-rgb` triplets) — a sequential single-hue green ramp (light `#C3E8D1` → deep `#1A5C38`, geometric-luminance-spaced so every adjacent step stays legible, deepening toward `--sr-accent-strong`) for a magnitude choropleth drawn on a map (Map Explorer county shading). Use THIS ramp — not the purple `--sr-tier` breeding ramp — for any new map magnitude choropleth, so it reads as "how many" and stays visually distinct from the breeding-atlas overlay when both are on. The ten steps serve BOTH tier mappings — quantile classes for count metrics and fixed 0–100% bands for absolute-scale metrics (Completeness) — and the same steps drive the Use Textures density hatch and the popup progress-bar fill (each county's bar filled with its own band token). Declared IDENTICALLY in both themes because the map canvas is the always-light Positron basemap regardless of app theme (same posture as the map-pin / rank / milestone on-map tokens; theme-flipping would wash the fills out over a light base). On-map fills use the solid color at `fill-opacity ~0.85`; the unrecorded tier is outline-only (`fill-opacity 0`, still hit-tested). Legend swatches use the solid color with a `--sr-border-medium` ring; legend text uses the theme-flipping `--sr-text` / `--sr-text-muted` (AA). There is no on-fill map text, so no on-fill text pair is minted.
- **Calendar day-shade ramp (text-bearing):** `--sr-cal-{1..5}` (+ `-rgb`) with one white on-cell number `--sr-cal-fg` (`#FFFFFF`) — a sequential deep-green ramp (`#357E56 → #0C271A`) sized so the single on-fill number clears WCAG AA (≥4.5:1) on EVERY tier. Use THIS ramp — not the fill-only county ramp — whenever a shade cell CARRIES TEXT ON THE FILL: a fill-only ramp can't guarantee on-fill text contrast at every step (a mid ramp fill is a dead zone for any single text color), so a text-bearing surface gets its own ramp with a locked class count (here 5, forced by the AA + adjacency math) and one re-tuned on-fill text token. Declared IDENTICALLY in both themes (same posture as the county / map-pin / milestone on-surface tokens; theme-flipping would break the on-fill contrast guarantee). The steps also drive the colorblind crosshatch companion — a DOM CSS `repeating-linear-gradient` (`calHatchCss` over the `-rgb` tokens; the DOM analogue of the map's MapLibre-sprite hatch, reusing only the pure monotonic density shape). Guard the pair with a parse-the-tokens test asserting on-fill text ≥4.5:1 on every tier in both themes (the county ramp's contrast test omits this because it has no on-fill text).
- **Share pin:** `--sr-share-pin` (#B4341F) + `--sr-share-pin-ink` (#FFFFFF) — the transient user-planted map pin. Declared IDENTICALLY in both themes (map-anchored: only ever drawn on the always-light Positron basemap, same posture as `--sr-map-pin-*` / `--sr-rank-pin-*` / the county ramp; theme-flipping would wash it out over a light base). 5.38:1 on Positron land, 6.08:1 for the ink notch — both clear the 3:1 WCAG 1.4.11 bar for a non-text graphic with the margin that keeps it legible over satellite too. No text is painted on the fill, so no on-fill text pair is minted.
- **Searched-area indicator:** `--sr-search-area-rgb` (180, 52, 31) for the boundary of an area the app has actually queried, and `--sr-search-area-scrim-rgb` (15, 17, 23) for the wash over everything outside it. Both are `-rgb` triplets because both are only ever consumed at an alpha, and both are declared IDENTICALLY in `:root` and `[data-theme="dark"]` — the same map-anchored posture as `--sr-share-pin` / `--sr-map-pin-*` / `--sr-rank-pin-*` / the county ramp. The edge deliberately REUSES `--sr-share-pin`'s audited `#B4341F` rather than minting a near-neighbour: the two never co-occur as a data class (a planted flag against a boundary line) and shape already distinguishes them, so one red-orange in the palette is one fewer to keep audited. The scrim is `--sr-text`'s light value, the app's own ink and never pure black, which is the house rule for every shadow and overlay here. **Show a covered area by dimming what was NOT covered, rather than by drawing its boundary**, whenever the boundary can be off screen exactly when the feature is working — geometry then does the work and there is no visibility state to get wrong. **Its alpha is decided by what the scrim sits ON TOP OF, so it is settled by measuring the rendered stack, not by reasoning about the token**: over an active choropleth ramp the wash also moves that ramp's tiers, and a ramp guarded only at ~1.21:1 adjacency has little to give. Painting the scrim below the fills is not the answer (it blocks 85% of the mark exactly where the claim matters) — enforce the layer order, re-asserted on `styledata`, and pick the alpha against the rendered tiers. No text is painted on either fill, so no on-fill text pair is minted.
- **Hotspot value ramp:** `--sr-hotspot-{1..5}` (#2C89AA → #0E2A47) — a sequential
  cyan-blue ramp for the Hotspots view's color modes (personal species / checklists,
  community recent activity), strictly luminance-monotonic with every adjacent step
  ≥1.2:1, plus the off-ramp state tokens: `--sr-hotspot-unanswered` (gray, paired
  with a dashed stroke ring on the sprite), `--sr-hotspot-zero` (the hollow "asked,
  zero" rim — ONE token deliberately serving both the personal-zero and
  community-quiet states, whose wording differs but whose visual idea is the same;
  two identical-valued tokens would be a name waiting to drift),
  `--sr-hotspot-nodata` (pale "never birded by you") and its non-guarded companion
  `--sr-hotspot-pale` (the hollow inner disc). Declared IDENTICALLY in both themes
  (map-anchored, same posture as the county ramp / share pin). Two rules travel
  with it. **A state that must read as ABSENCE may be a pale fill whose ≥3:1
  boundary is supplied by its stroke ring rather than by the fill** — any
  guard-compliant dark fill inevitably reads as "something", the very confusion the
  state exists to prevent (the pin-scale twin of the county overlay's outline-only
  unrecorded tier). Its contrast guard then encodes the REPLACEMENT clauses (pale
  fill ≥3:1 vs the other state fills and ramp step 1; ring ≥3:1 vs land and vs the
  fill itself), never the uniform clause it deviates from, with the land reference
  bound to `TINT_GRASS` specifically — the stated binding case and the documented
  map-pin practice; an all-tints sweep fails the approved ramp, and the other TINT
  imports stay live so a rename breaks loudly (`hotspotContrast.test.ts`). And **at
  teardrop-pin scale the colorblind path is luminance + structure + words, not
  texture** — a county-style density crosshatch does not resolve on a 28px bulb, so
  the color-independent reading is the grayscale-ordered ramp, the structural
  states (dashed = not checked, hollow = zero, pale = never birded), the kind glyph
  on every pin (white on ramp/unanswered fills, dark slate on the two
  pale-centered states), and the popup + in-view list carrying every value in
  words. No text is painted on the fills, so no on-fill text pair is minted.
- **Sticky band haze:** `--sr-sticky-shadow` — the soft drop shadow under a header that has pinned over content scrolling beneath it, paired with an inset `--sr-border-medium` bottom line. A full-value shadow token (same convention as `--sr-card-shadow`), and one of the tokens that is NOT theme-identical: dark gets its own deeper value, because a light 12% haze is invisible against `--sr-bg` `#09090B`. Both values are tinted with the app's own ink, never pure black. The band's boundary is visual reinforcement only, not the means of identifying the component or its state (the header is identified by its text, the pinned state by the control's `aria-pressed` and its visible pressed styling), so it is deliberately a hairline at about 1.65:1 rather than a 3:1 rule that would read as a divider and break the register.
- **Planner chart:** `--sr-plan-day` / `--sr-plan-night` (the plot ground and the sunset-to-sunrise band: light `#FFFCF5` / `#CBD1DE`, dark `#3E3830` / `#121317`, chosen so the plot reads as daylight and night rather than as one tinted field), `--sr-plan-tide` (curve, high/low marks, the station glyph), `--sr-plan-sun` (sunrise/sunset marks, leaders, event tiles), `--sr-plan-halo` (the ring behind every mark and the stroke behind every chart label; on dark it is the night ground, `#121317`), `--sr-plan-grid-rgb` (gridlines at alpha 0.16 over both bands), `--sr-plan-sunline` with its `-rgb` triplet (the sun-height track above the horizon, light `#703000`, dark `#FDBA74`, filled beneath at alpha 0.14), `--sr-plan-sunline-night` (the track below the horizon, a 1px receded line, light `#6B7080`, dark `#80848F`) and `--sr-plan-pick` (the picked-moment marker and the readout's glyph, light `#0F3D22`, dark `#34D399`). Per-theme, not theme-identical: on light the night band is the shaded one; on dark the DAY is the lit band above the surface and night recedes to just under it, and the halo is the night ground itself. Both bands are always drawn and both are in the legend, so which one is shaded carries no meaning; the day/night boundary is carried by the sunrise and sunset marks, their labels and the sun line's own crossing, so the bands need only differ by the 1.4:1 visible-boundary floor (the same reasoning as the sticky band's hairline; 1.49 light, 1.60 dark). Every mark is haloed so no hue is load-bearing over the night band, and shape plus label distinguish sunrise from sunset and high from low. The contrast invariant is stated per band and guarded by a parse-the-tokens test (`planContrast.test.ts`): over each band every mark's fill or its halo clears 3:1, the tide line, the sun line, its night portion and the pick marker each clear 3:1 against both bands, and the label ink or its halo clears 4.5:1, in both themes. `--sr-plan-sun` also serves as the glyph on `--sr-surface-subtle` tiles. No text is painted on either band by the app's own text tokens, so no on-fill text pair is minted; the chart's labels carry their own halo instead.
- **Emblem (the all-white pigeon mark):** `--sr-awp-bird` (`#FFFFFF` in both themes), `--sr-awp-sun` (light `#BF5F06`, dark `#C96A04`) and `--sr-awp-ray` (light `#D97706`, dark `#FBBF24`), per-theme: a white bird drawn wholly inside an amber disc with twelve rays, the one warm spot on Statistics and Species Detail. A white figure that must read on the light theme takes its edge from a disc it sits wholly inside (at least 1.3 viewBox units in), so the disc is its only neighbor and the pairs to hold are figure on disc (4.33:1 light, 3.79:1 dark) and disc on each surface it sits on (3.93 to 4.68:1); the rays are reinforcement, not the edge. `--sr-awp-ray` also underlines a matched phrase (3.05:1 light, 10.18:1 dark on `--sr-surface-faint`). `--sr-plan-sun` is not reused because its dark value gives a white figure about 1.4:1. No text is painted on any of the three, so no on-fill text pair is minted; `lib/allWhitePigeonCss.test.ts` holds the pairs.
- **Rule:** every color via `var(--sr-*)`; new tokens go in BOTH themes before
  use; rgba alphas via the `-rgb` triplet pattern. **Before minting a new map
  color, check it is free on EVERY surface it will appear on** — the accent is
  the sighting pin, the search-center pin and the rank circle; blue is the
  Statistics rank square; amber and violet are Map Explorer's personal and
  target pins. When no color is free everywhere, let SHAPE carry the
  distinction and mint a token only to keep the new shape from reading as an
  existing data class. **On the Map Explorer canvas the palette is now
  spent**: green is sighting pins, the search-centre pin and the rank circle;
  amber is personal locations; violet is target pins; blue is rank; purple is
  the breeding ramp; green again is the county ramp; slate is every boundary
  line; red-orange is the planted share pin and the searched-area edge; and
  cyan-blue is the hotspot value ramp — the last family that was distinct from
  all of these at pin scale. A further map mark should expect to reuse an
  audited hue with a distinct shape rather than to find a free one.

## Type
Inter / system-ui. Three working roles: headline (1.125rem/700, -0.01em),
body (0.84375rem/1.55 for content, 0.8125rem for descriptions), label/caption
(0.75rem and 0.71875rem, muted; 600 for control labels). Scientific names
italic at 0.71875rem `--sr-text-gray`.

## Patterns (which component for what)
- **Main navigation:** one responsive nav over every destination at three
  densities (sidebar `13.5rem`, icon rail `3.75rem`, phone bottom bar of four
  favourites + a More sheet), chosen from measured available width against a
  640px content floor, never a device check. The saved order is flat and
  authoritative; the only separator is the structural hairline above Settings,
  because Settings is appended after that order and is never part of it, while
  every other destination is peer to every other. The More sheet keeps that
  hairline and Settings in a pinned foot (below), and its cap,
  `min(73dvh, 616px)`, is its measured height, so on a notched phone at the
  default text size every destination shows with nothing to scroll. Active state is
  `--sr-accent-bg` + `--sr-accent` + weight + a 3px leading accent bar, so three
  cues carry it and one of them is a shape. Nav-scale lucide icons run 15 to 20px
  (a deliberate extension of the 11 to 15px in-content range: at these densities
  the icon is doing identification work rather than decorating a label). The
  brand block lives in the nav column at the wide densities and in the page
  header at phone width, so `<main>` starts at the top of the window.
  `--sr-nav-bar-shadow` is the upward twin of `--sr-sticky-shadow`. The width
  transition is opt-in (`.sr-nav-col--anim`) and runs on the manual collapse
  toggle ONLY: a derived density change during a window drag must be instant.
- **Cards:** `SectionCard` + `SectionHead` (icon tile + title + muted sub).
  Radius 10–12px, `--sr-card-shadow`, 1px `--sr-border`.
- **Quiet section (the Settings tab's quietest register):** a section whose job
  is reference or utility rather than configuration drops the icon tile, row
  title, and description entirely — the uppercase `SectionHeader` alone names
  it, over a card holding one quiet bordered button (the Rebuild caches /
  Replace register: 1.5px `--sr-border`, `--sr-surface` fill, `--sr-text`
  label, radius 6). Where the section has content to show, it opens as an
  inline grid-collapse disclosure inside the same card (`0fr/1fr` wrapper,
  `overflow: hidden` inner, `inert` while closed, no live region — the content
  is reference material, and `aria-expanded` carries the state change), with
  the accent appearing only in the toggle's open-state tint. Troubleshooting
  and Acknowledgments are the exemplars; pick this register over the
  icon-tile action row when the section should not compete for attention.
- **Two disclosure controls on one row:** each toggle stays in the row and its
  open panel portals into ONE shared host after the row (`PanelSlot`,
  `speciesDetail/ui.tsx`), so either panel spans the full width below both
  toggles and DOM order is visual order; never reorder with CSS `order`.
  Subspecies and forms beside Splits/Lumps/Renames on Species Detail is the exemplar.
- **Confirmation dialog:** any fixed-position confirmation or short note
  that must be read before an action proceeds renders through the shared
  `components/ui/ModalDialog.tsx` shell (`.sr-dlg-*` in globals.css), never
  a re-inlined overlay. A `position: fixed; inset: 0` root on `--sr-scrim`
  centers a `--sr-surface` panel (`calc(100% - 32px)` wide, max 420px, max
  80vh with internal scroll, 1px `--sr-border`, radius 14,
  `--sr-card-shadow`): a `1rem/700` title over a `--sr-border-subtle` rule,
  body prose, then a right-aligned action row of 96px-minimum buttons that
  stack full width at the 44px posture on the phone tiers. The caller passes
  a `trigger` getter (the control that opened it: the origin of the scale-in
  and where focus returns on close) and, for a trigger that may unmount or
  go disabled while open, a `fallbackFocus`. Escape, the backdrop and every
  button close through one path; the focus trap re-queries its focusables
  per keydown; motion follows the global reduced-motion rule. Use it for the
  destructive or cross-device confirmation (the sync-on Clear, Remove from
  iCloud) and the pre-enable note; a plain local action that reads the same
  as before stays unconfirmed. A note that ends on one quiet promise ("Nothing
  is written to iCloud until you choose Turn on.") carries it in `.sr-dlg-fine`:
  0.75rem muted text over a `--sr-border-subtle` top rule, below the body and
  above the actions.
- **App-level sheet (a view that opens over any tab):** one component at the
  App root, a sibling of the shell like Help and the palette, `role="dialog"
  aria-modal="true"` labelled by its `<h2>`. At phone width it is a bottom
  sheet in the More sheet's register: `--sr-scrim` root, `--sr-surface` panel
  with top radius 16, a 1px `--sr-border` top edge, `--sr-card-shadow`, a
  36x4 `--sr-border-medium` handle in a larger grab area, max height 92dvh,
  rising 220ms, the bottom safe area padded on iOS. At 641px and up the same
  component is a centered panel in the dialog register (max 520px wide, 80dvh,
  radius 14, 1px `--sr-border`, no handle) scaling in from the control that
  opened it. The density is chosen in CSS alone. A header row (16px accent
  glyph, the title with a muted count, a 32px Close as initial focus) sits
  over a body that scrolls on its own (`overscroll-behavior: contain`) and a
  wrapping footer for the fine print and its quiet actions, grouped
  (`.sr-inbox-actions`) so they wrap as one right-aligned pair with the
  destructive one trailing; an action that disables itself on press sends
  focus to Close first, never to its destructive neighbor. One close path: the
  X, a tap on the scrim, a swipe down on the handle (phone, never the only
  way) and Escape. Focus returns to the opener, else to a named fallback,
  else to `<main>`. A confirmation it opens is the shared `ModalDialog`
  rendered inside the sheet's root after the panel, so it stacks above the
  panel within the root's own stacking context; while it is open, the sheet's
  Escape and focus trap stand down, so one Escape closes only the
  confirmation. Root `z-index: 1270`: above the fullscreen map and phone bar
  (1200) and the More sheet (1260), below the palette (1280). The Alerts
  inbox is the exemplar (`.sr-inbox-*`).
- **A sheet row that must always stay in view:** the sheet is a flex column, a
  body that scrolls on its own and may shrink to nothing (`min-height: 0`)
  over a `flex: none` foot outside the scroll area that holds the row. Never a
  `position: sticky` row inside the scroller: a row reached by Tab scrolls
  under it, and on iOS the rows show through the home-indicator strip below
  it. Nothing scrolls under the foot, so it takes the sheet's `--sr-surface`
  and needs no fill of its own; the iOS bottom inset pads the sheet or the
  foot, never the body. A capped sheet's `max-height` includes that padding,
  so size the cap from the measured height of the content, inset included.
  The More sheet (the hairline and Settings in `.sr-nav-sheet-foot`) and the
  Alerts inbox (its fine print and actions in `.sr-inbox-foot`) are the
  exemplars.
- **Header bell with a count (an entry point that announces new items):** a
  36px icon `Button` (in rem, so it keeps its proportions at every text size)
  at the trailing edge of the phone header, inside the `<header>` so it
  inherits the chrome's inert state. The brand takes symmetric inline padding
  while it is present, so the centered wordmark wraps before it runs under
  the bell. The count is an `aria-hidden` badge (`.sr-badge`: 1rem tall,
  `--sr-accent` fill, `--sr-on-accent` 0.625rem/700 tabular figures, "9+"
  above nine, no badge at zero). The count lives in the control's accessible
  name ("Alerts inbox, 3 new") and is never announced live. The wide-nav twin
  is a nav-column item that is not a tab and not in the saved order, carrying
  an accent-tinted count pill (`.sr-nav-count`). At rail density the pill
  becomes a corner badge **anchored by its LEFT edge** just inside the glyph,
  because the rail item and glyph are fixed px while the badge is rem; it
  then grows away from the glyph, where a right-anchored badge covered it at
  200%. Every entry point shares ONE gate and ONE count, and is absent markup
  (not hidden, not disabled) when the gate is closed, so an off feature is
  never advertised. The glyph inside such a control is sized by its own
  class, never by `.x > svg` (`.claude/rules/ui.md`).
- **Tab pages:** house header (30px accent-bg icon tile + h2 + one-line muted
  description); Phase union loading → SetupRequired → error → ready;
  defer-mount via App's `mountedTabs`.
- **Comment search boxes:** controls strip on `--sr-surface-faint` (Search-icon
  input, Newest/Oldest segmented toggle, aria-live count) over rows with
  "Show all N" expander — the Species Detail / MediaCommentsSection pattern.
- **Filters:** pills 30px/15px-radius (`aria-pressed`), accent positive state,
  tokenized negative tint, `Set` multi-select or tri-state; county/protocol via
  native `<select>`; accent filter-strip banner with "Clear filter". Cycling
  tri-state pill (one pill, off→has→no) is the approved evolution when
  categories are many (checklists-tab decisions.md). A pill's hover look
  applies only where the pointer can hover, and every selected state outranks
  it, so a tap shows the new state at once. **A date range is the
  shared `components/ui/DateRangeFields.tsx`**, never a hand-drawn pair: two
  native `<input type="date">` named `From date` / `To date`, a decorative
  `aria-hidden` arrow, and a `register` prop choosing the surface's desktop
  drawing. **On a phone the county picker and the date range are one "where and
  when" block (`.sr-whenwhere`) on a line of their own:** the county select full
  width on top, then the range as a joined From / To pair (one shared edge, the
  set or focused half lifted to win it) whose visible From / To words sit inside
  the fields, because iOS paints an empty date input blank. Every control in the
  block has a 30px minimum and radius 6 (the Map sidebar keeps its 34px panel
  register); a set county or date tints its own row in the accent tokens (a
  date field and its word take `--sr-accent-bg`, `--sr-accent-border-strong`
  and `--sr-accent`); the arrow and the pill-row
  separators (`.sr-pill-sep`) are hidden. The controls stay native, so the
  phone's own pickers open. **On a phone every interactive control in a filter
  block reads at ONE size**: put `.sr-ctl-row` on the block and its buttons,
  selects and inputs share the iOS-safe scale-tracking size, a genuine floor
  (`max(var(--sr-ctl-floor), var(--sr-ctl-rem, 0.75rem))`, which raises a small
  control to the iOS threshold and never lowers a large one). **Its labels are
  sized in relation to it:** a label beside a floored control carries
  `.sr-ctl-label` and a `--sr-label-ratio` of its own register to its
  control's, so the deliberate 1px optical offset survives the floor instead of
  becoming a size gap at 100% and a wider one below it. The uppercase section
  labels stay deliberately smaller **in proportion**. A trailing
  count-and-view cluster is still outside it, because it is not a filter. A
  label on a surface with no floored control is unchanged.
- **Species pickers:** any species selection over a long list goes through the
  shared `SpeciesCombobox` type-to-find picker, never a scroll-only native
  `<select>`: search icon, text input (`role="combobox"` with full ARIA listbox
  wiring, `useId`-namespaced ids so two instances coexist on one page), a
  filtered listbox narrowing by common or scientific name, and an always-present
  unfiltered italic clearing row ("All species") so the control is always
  clearable; Enter commits the active option, else the first *species* match,
  and is a no-op on zero matches. Three size registers map onto their hosts —
  `md` (40px, the Species Detail hero scale), `sm` (30px, 220px cap), `panel`
  (34px / 0.8125rem / radius 6, full-width, the filter panel's SELECT_STYLE
  register) — pick by the host's control register, never restyle per consumer.
  Rows are escaped plain text with the scientific name muted, and in
  `--sr-text` on the highlighted option, where muted on `--sr-accent-bg-hover`
  is 3.79:1 in the dark theme (never `<BirdName>` inside a form control); the secondary span is capped at `max-width: 40%` with
  `.sr-truncate` on both spans, so the common name keeps the majority of the row
  at any width and text scale. The listbox opens with a 140ms ease-out entrance
  scaled from the input (`cubic-bezier(0.2, 0, 0, 1)`, transform-origin top
  center; reduced motion renders it instantly), shared across all sizes so the
  pickers cannot drift; close is instant. Placeholder is state-voiced ("All
  species"), so a filter column keeps reading as current values. Escape closes
  only the open listbox and bubbles once closed, so a hosting sheet or
  fullscreen surface keeps its own Escape behavior. `.sr-input-16` rides the
  `className` prop onto the `<input>` itself.
- **Search overlay results (the app-level type-to-go list):** one
  `role="listbox"` holding a `role="group"` per kind (Destinations, Species,
  Locations), each with its `.sr-palette-group` heading as a
  `role="presentation"` child; a group renders only when it has rows, an empty
  query shows Destinations alone, and a new kind is a new group at the end, so
  every position a user has learned above it holds. **A row that names a place
  is two lines at every width** (`.sr-palette-row--loc`): the name (0.875rem /
  500 / `--sr-text`) over a meta line (0.71875rem / `--sr-text-muted`, not
  italic, since italic is the scientific name's mark) holding the place label
  and, only where name and place both tie, the ID in tabular figures after an
  `aria-hidden` middle dot. Both lines are block boxes inside one flex item
  (never a column flex, which WebKit leaves at a stale width after a text-size
  change), wrap with `overflow-wrap: anywhere`, and are never cut by CSS,
  because place names share long openings and differ at the end. No glyph, no
  `aria-label` (the name comes from the content), nothing interactive inside an
  option. It is the Hotspot Reports picker's name-over-meta option, so the row
  chosen in Search is the row met on the tab. **On the highlighted row,
  secondary text takes `--sr-text`:** `--sr-text-muted` on
  `--sr-accent-bg-hover` is 3.79:1 in the dark theme. That covers the location
  row's meta line, which is what tells namesakes apart, and a species row's
  scientific name, as in the species picker. **A cap line is the last child of its own group:** a
  `div.sr-palette-note` with `role="presentation"` and an index-built id that
  the group names in `aria-describedby`, so it follows its own rows in reading
  order, describes that group to assistive technology and is never an option;
  when another group follows, it takes `margin-bottom: 8px` so it reads as the
  end of the group above. **A placeholder too long for a narrow field is
  swapped, not clipped:** the field is an inline-size container, and under
  `(max-width: 27em) or (max-width: 432px)` the placeholder turns transparent
  and a decorative `aria-hidden`, `pointer-events: none` span holding one short
  word ("Search") draws in its place while the input is empty. The placeholder
  attribute and every accessible name keep the full wording; the `em` term
  tracks the text size and the `px` term covers the phone tier's 16px floor,
  and the hint's phone size `max(16px, 1rem)` is held equal to
  `--sr-ctl-floor` by a guard. New wording re-measures both terms in the built
  app under a classic scrollbar. `.sr-palette-*` is the exemplar. No new
  tokens.
- **A preference whose copy multiplies:** when N independent switches mean 2^N
  labels, generate every string from ONE ordered manifest plus pure functions —
  the switch labels, their accessible names, the primary button, and the sentence
  naming what the action will produce — so a new option is one row and no new copy.
  Keep the manifest noun its own column, never the visible label lowercased. A
  button may collapse a complete family to a short collective ("map links") to stay
  inside a compact container ONLY when the line directly below always spells out
  which; state the character ceiling that collapse serves and keep a test on it.
  The all-off state is structural, not a further string: replace the live example
  with a sentence and **replace the primary control with a sentence rather than
  disabling it** — no control that looks pressable may put an empty string on the
  clipboard. The consequence must appear at the instant the last switch flips, in
  the same block and with zero animation, so it is never discovered later on the
  surface the preference governs.
- **Quoted comments:** `--sr-quote-bg` block, 3px `--sr-accent-border` left edge.
- **Bird names:** ALWAYS `<BirdName>` (link gated on hasEntry, favicons via
  taxon codes). Where a slash name ("Eastern/Western Warbling Vireo") sits in a
  narrow cell, pass `breakAfterSlash`: it adds a `<wbr>` after each "/" so the
  name wraps after the slash instead of mid-word, with text content and
  accessible name unchanged. Default off; a no-op on a name without a slash.
- **Links out:** eBird checklist links only behind `SUBMISSION_ID_RE`
  (`/^S\d+$/`); a species code only behind `SPECIES_CODE_RE`
  (`/^[a-z0-9-]{2,16}$/`), rendering nothing on a miss exactly as a missing code
  already does; `target="_blank" rel="noreferrer"`; accent + ExternalLink glyph.
  On a full (untruncated) name that wraps, the glyph follows the last word,
  never the column's far edge (`HotspotLink`'s full-name link; a cell with spare
  padding may hang it there, as Targets' Last report does).
  **A raster mark that can fail gets a bundled glyph fallback in its own reserved
  slot, never an empty one.** The `<img>` stays mounted and hidden, a lucide glyph
  is revealed in the same fixed slot, and `onLoad` restores the raster in place —
  per image, so a mixed pair is a real and ordinary state. The fallback pair is
  chosen for **silhouette difference** (circle against square) rather than for
  depiction, because at 14px an outline is all that survives; both glyphs are
  full-bleed so they sit beside a surviving raster at matching optical weight.
  The glyph is **set** to `--sr-text` rather than left on `currentColor`, and
  inherits the host anchor's existing opacity step — the muted tokens fail the
  3:1 non-text floor at 0.75 in light theme (`--sr-text-muted` 2.93:1
  measured, `--sr-text-gray` 2.96:1 computed on `--sr-surface-subtle`), so ink
  is the only token that clears in both themes. **A substitution is not an entrance: nothing
  animates.** `SpeciesLinks` is the exemplar.
- **Icons:** Lucide, 11–15px, stroke ~2.2, purposeful only.
  **A direction glyph that must follow a chart's flow is hand-drawn when Lucide
  has no shape for it.** Lucide's `Split` and `Merge` are both drawn vertically
  and there is no horizontal fork, so a split, lump or rename badge carries an inline SVG
  on the Lucide grid (24 viewBox, stroke 2.2, round caps, `currentColor`,
  `aria-hidden`): three strokes fanning out (split), two converging (lump) or
  one line in and one out (rename, `M2 12h19` with an arrowhead) in the chart's
  reading direction, rotated 90deg by CSS in the tier where the chart stacks, so
  the glyph turns with it. The Lucide icon stays where it identifies
  the feature (control tile, section head) rather than a direction. No dependency.
- **Maps:** `<SnowMap>`/`SightingsMap` wrappers only.
- **Map tools & transient pins:** a pointer gesture on a map (right-click /
  long-press) always has a VISIBLE companion control, not a hidden shortcut — a
  gesture-only feature has near-zero discoverability, and making the
  keyboard-reachable route the primary one serves both audiences with one
  control. The control is a small square icon button in the map's bottom-right
  corner (`.sr-share-corner`, 30px in compact), joining the existing
  `.sr-map-fab-cluster` as its FIRST item where that cluster exists, so no
  shipped control moves and the iOS safe-area handling is inherited. A pin the
  user plants is a distinct shape from any data pin (a planted flag against
  teardrops and circles: a precise point rather than a bulb, right for a "this
  exact spot" gesture), draggable to fine-tune, one at a time per map, session-
  scoped with nothing written to disk. Its popup carries the coordinate in
  `--font-mono`, one primary action, and a muted mode line naming what the
  action will produce. Success settles QUIETER, not louder — the button goes
  from accent-filled to accent-tinted (`--sr-accent-bg` on `--sr-accent`) with a
  `Check` icon for ~2s, never a toast. A failed clipboard write reveals the
  payload as selectable text plus a **Select all** control (Selection API only,
  so it cannot fail the way the copy just did) — "select the text below" is
  advice a phone user cannot follow by hand across wrapped lines in a map popup.
  **Compact reduces size, never meaning:** on a small host map the popup
  narrows, tightens padding and caps its body, but keeps every label, the mode
  line, the failure text and `Select all` — the same full-density-degradation
  rule as the inline-media placeholder, and the body cap floors at the
  touch-target size rather than shrinking the action out of reach. **The map surface
  has two anchors and they split by INTERACTIVITY, not by feature.** The
  top-centre anchor holds only transient `pointer-events: none` statements (the
  loading chip, a search-outcome line), because at 320px and 200% text scale
  anything there passes over the top-right layers switcher — tolerable only
  while the switcher stays fully operable underneath, which is true of a
  statement and false of a control. Every ACTION lives in the bottom FAB
  cluster. Beside the corner icon buttons and the full-width message row, the
  cluster also hosts a full-width **action** row on the same mechanism
  (`flex: 0 0 100%`, the cluster's own `row-gap` / `justify-content` /
  `max-width` doing the work): it is where a labelled action goes when the
  action needs words rather than a glyph, it spends none of the disc row's
  horizontal slack, and it inherits the cluster's bottom safe-area inset
  rather than needing a rule of its own. Two transferable rules come with it.
  **A row whose position must be stable under a neighbouring row's appearance
  goes BELOW that neighbour**, because the cluster is bottom-anchored and grows
  upward — that is what keeps a retry sitting where the thumb left it whatever
  else appears. And **a labelled action in this cluster takes the accent-TINTED
  active treatment, never the accent-filled slab**: a solid accent fill on this
  canvas means sighting pin, and the accent-filled Filters pill already sits in
  the same cluster, so two labelled pills in one place need two weights. Where
  a new row genuinely has nowhere to fit, WITHHOLD it and leave its function
  reachable where it already was — measured against a term the control cannot
  itself move, never gated at a fixed breakpoint.
- **Map fullscreen (a small map made to fill the window):** the toggle is the
  Map Explorer's own control repeated verbatim -- the same `.sr-map-fab` disc in
  the map's bottom-right corner, the same `Maximize2` / `Minimize2` glyphs, the
  same "Enter fullscreen" / "Exit fullscreen" names -- so the vocabulary is
  learned once and works everywhere it appears. On an embedded map it joins a
  `.sr-map-corner-row` holding the share button first, then the toggle; the
  Map Explorer's fuller cluster keeps its location button, and a map that is a
  location INPUT rather than a data view gets no row in the page (on the phone
  tier its fullscreen holds Exit alone). **Wherever the toggle is the control
  that was pressed to expand (every width above the phone tier, and the Map
  Explorer at every width), the exit is the same button in the same corner in
  its other state:** it does not move, does not become an X, does not gain a
  label, and does not change size on expanding -- a toggle whose exit moves is
  two controls wearing one name, and a control that grows under the finger that
  just pressed it is a second state change nobody asked for. On the phone tier
  an embedded map is opened from the row under its still and its corner row is
  not drawn until it opens, so neither reason applies there and Exit carries
  its word (the next pattern). Expanding is a class swap on the map's own container, so it is
  literally the same map: same pins, same base map, same centre and zoom, an open
  popup still open, a dropped pin still dropped. **No scrim** -- there is nothing
  behind to dim, a scrim is a modal gesture on something that is not a modal, and
  `--sr-scrim` belongs to the dialog shell. Border and radius drop while
  expanded, the clip stays, and the ground is opaque. Nothing animates but the
  corner row's entrance, because a scaling live canvas tears and a transform on
  the panel would break `position: fixed`. Escape exits and returns focus to the
  toggle (to the opener on the phone tier); Tab stays inside; expanded, the map
  takes the scroll wheel and a one-finger pan, because the page it was sharing
  gestures with is no longer behind it. Controls that sit BESIDE a map rather than on it stay on the page:
  they are set before expanding, not duplicated into the overlay.
- **A map inside a scrolling page on a phone: the still, its opener, and the
  fullscreen it opens.** On the phone tier (`(max-width: 640px)`, a width test
  and nothing else) nothing half-visible can be panned in the page. **The still**
  is the same live map made non-interactive, never a picture or a remount: its
  map subtree sits in one `.sr-map-still-body` that is `inert` and takes no
  pointer, so a swipe that starts on it moves the page. Zoom, the base map
  switcher, the corner row and the cooperative-gestures hint are not drawn (a
  control drawn where it cannot be pressed reads as broken); the map and its
  credits are, the credits drawn open because their "i" cannot be pressed
  there. The still keeps the surface's phone height, is `role="img"` with a short
  name in the `Map showing ...` family, and is not a tab stop. A press anywhere
  on it opens the map; a press on a pin opens the map and chooses nothing.
  **The opener row** (`.sr-fs-open-row`), one register for every surface that
  opens this way: a full-width accent button through `Button`
  (`sr-btn-accent sr-fs-open-btn sr-touch-target`), the `Maximize2` glyph sized
  in rem by `.sr-fs-open-glyph`, then the label (`Open the map`), 2.75rem
  minimum height, radius 8px, 0.875rem / 600; under it one helper line,
  `.sr-fs-open-note`, 0.75rem muted, wired by `aria-describedby`
  (`It opens in fullscreen, where it pans and zooms.`). The row sits AFTER the
  map's container, outside the box that expands, never on the map, where it
  would cover the credits or the data; it is in the layout from the first frame
  the container is, so nothing shifts when a lazy map arrives, and it stays
  mounted while the map is open so focus has somewhere to return. The accent is
  spent here on purpose, because on a phone it is the only way to use the map.
  Its hover is inside `@media (hover: hover)`, and it cancels the ungated
  `.sr-btn-accent:hover` for itself (a dark-theme twin at the same weight).
  **Opened on the phone tier**, the panel is the Map fullscreen pattern above,
  plus four things. The bottom tab bar is hidden while any panel is expanded:
  the shared hook sets `data-sr-fs-open` on `<html>` and one rule hides
  `.sr-navbar` with `visibility: hidden; transition-property: none`, keeping its
  box, so a surface on the hook needs no `z-index`, no bar handling and no width
  test. Exit is the toggle's own button and `Minimize2` glyph as a pill carrying
  the word `Exit` (0.875rem / 600; accessible name still `Exit fullscreen`). Both
  corner controls are 2.75rem tall while expanded, the Named Birds card's
  compact pair included (its 40px density is for the in-card map). The corner
  row stands at `calc(20px + 3rem)` plus the bottom inset, so the open credits
  and the buttons never share a band, and in the apps the credits take the
  bottom inset too. The base map switcher is bounded at the zoom group's painted
  edge (`max-width: calc(100% - 8px - 10px - 29px - 2px) !important`, beating
  the switcher's inline style) and nowhere else. **Exit exists in every state
  the panel can open in**, loading and failed included: until the map's own
  corner row has drawn, `MapExitStandIn` draws the same Exit in the same place,
  and the row takes the focus across when it arrives. Exit and Escape return
  focus to the opener and the page to where it was. **A map that is a location
  input** (the Weather picker) keeps its fields on the page so it can be
  completed with no map, says `Open the map to drop a pin, or type coordinates
  below.` under the still, and in fullscreen shows one top-centre statement that
  takes no pointer (`Tap the map to drop a pin.`, then `Drag the pin to
  fine-tune. Exit when it is in place.`). **A tab-sized map** (the Map Explorer)
  stays live wherever its panel fits the window (its phone floor is 300px) and
  takes the still, with the opener inside the panel, only where the panel sits
  on its floor; its exit stays the icon-only disc, because the cluster's three
  discs have 4px of slack at 320px and 200% text. Above the phone tier and in a
  phone's landscape width none of this applies: the map is live in the page with
  its corner toggle.
  **A surface that is not a map** (the Family Tree's tree) is one more host of
  the same hook and panel class and takes nothing of `<SnowMap>`. Its still is
  its own content drawn at a derived view that is never written back (the top
  level only, one line each from the top, whatever the live view holds): the box
  carries `inert`, does not scroll and holds nothing focusable, its wrapper is
  `role="img"` named for what it shows (`Your family tree: N species in F
  families and O orders`) and opens on a press, and where the box cuts the
  content a 3.5rem fade to `--sr-surface` covers the cut. A still cannot be
  panned, so its plane is exactly the box's width: a row's label ends in an
  ellipsis and its figure stays whole. The tools, the toggle and the readout are
  not drawn in it. The opener is `FsOpenRow` in the surface's own words (`Open
  the tree`; `It opens in fullscreen, where it scrolls and zooms on its own.`).
  **The toggle and Exit are drawn by the host in its own toolbar, outside
  anything lazy**, never by a child that mounts late or portals its tools; on
  the phone tier Exit leads the toolbar by document order (never `order: -1`,
  which moves the box and not the tab stop), and the field beside it shares its
  row (`flex: 1 1 4rem; min-width: 0`) so it never drops under Exit. In the
  panel the surface's own box is the one scroller; the parts above and below it
  shed by the panel's height in rem through a size container query declared
  only under the compound `.host.sr-map-fs-panel` (the host in the page has no
  definite height), never by script, so large text counts as a short panel. The
  surface's view (zoom as a fraction of full zoom, place as a node and offset),
  its expansion and its selection live in the tab, not in the lazy child, so a
  round trip in either direction keeps all of them. `.sr-ft-host` is the
  exemplar.
- **A list opened from a field keeps to the visible room on a phone.** On the
  phone tier a dropdown list that opens under its field (the hotspot, region,
  county and species pickers, the Targets distance chooser) takes the smaller
  of its own cap and the room actually visible under the field, down to the top
  of the bottom bar or of the on-screen keyboard (`visualViewport`), less 8px,
  measured by `lib/useListFit.ts` while the list is open and re-measured only
  when the visible area changes, never on page scroll. When that room is short,
  opening first brings the field to the top of the visible area with an instant
  scroll; when there is not enough either way, the list keeps a floor of one and
  a half option rows measured from its first option, so one whole row always
  shows. A list is one scroller (a nested inner list is released) and carries
  `overscroll-behavior: contain`, so a swipe at its end is not handed to the
  page. The page is not locked while a list is open, and the list is not a
  bottom sheet, which a fixed-bottom panel behind the iOS keyboard would defeat.
  Above the tier each list keeps its cap.
- **Landing chip (an arrival from outside the app says so at once):** when a
  link from outside the app (a home-screen widget tap) lands on the map, the
  map's top-center loading chip (`.sr-map-loading-chip`, the statement slot:
  `pointer-events: none`, spinner plus muted text) shows a line naming what
  is being looked for, from the moment the link arrives, warm or cold, until
  the result, the focused bird, a fallback statement or a failure message is
  on the map. It covers every phase in between (the data load, the location
  fix, the fetch), because a landing that takes seconds with nothing on screen
  reads as a tap that did nothing. Copy is `Finding {name} near you…` when the
  app already holds the name and the search is from the device, `Finding
  {name}…` when it is from a point the link names (an alert's point, or a
  widget list measured from the Default Location), otherwise a fixed line
  (`Finding the bird you tapped…`, `Finding nearby lifers…`); a name is only
  ever the app's own, never text the link carried. The visible chip is
  `aria-hidden` and one ALWAYS-mounted polite live region announces the line
  once per link; the spinner is
  static under reduced motion. The landing chip sizes to its content
  (`.sr-map-landing-chip`, `width: max-content`, still capped at the map less
  24px), because the centered chip's shrink-to-fit width is capped at half the
  map and a named line would wrap on a phone. A view switch ends it, and a
  landing only ever ends its own, never a newer link's.
- **Map focus pill ("Only {name} · Show all"):** when the map is narrowed to
  one species by something the user did outside it (a widget bird tap), the
  search still runs in full and everything else it found stays loaded but
  hidden; the sighting is selected with its popup open and centered, and the
  way back is ONE labeled pill in the FAB cluster's full-width action row, in
  the accent-TINTED register of `.sr-map-search-area-btn` (`.sr-map-focus-btn`
  on `.sr-map-focus-row`), never an accent-filled slab. The whole pill is the
  action; pressing it clears the filter, keeps the search, closes the popup
  and re-fits to every result, with no new request. The name truncates with an
  ellipsis before "Show all" does. Its accessible name states the whole state
  (`Showing only {name}. Show all nearby lifers`). It sits BELOW Search this
  area, so that row can appear above it without moving it. Closing the popup
  does not clear the filter (the pill does, and so does changing the view, the
  search, the Time Range or a type chip), so the way back never disappears
  with the details. When the species
  is not in the fresh results, show everything with a statement line in the
  top-center slot instead (`{name} was not found within 25 miles. Showing all
  lifers.`): never an empty map and never a filter with nothing in it.
- **Inline media (ML embeds):** Macaulay Library `.../asset/<id>/embed` iframe in
  a `.sr-media-grid` (3-up → 1 col ≤640), `.sr-media-iframe` footprint. A surface
  that needs fewer columns at large text names a size container on its own media
  section and queries THAT name, so other users of the shared grid are untouched:
  Named Birds' `.sr-nb-media` gives two columns below 30em and one below 19em, one
  class deep and above the ≤640 block so the phone rule still wins; Species Detail
  Recent Media has not opted in. Height is a
  modifier class per surface, and each surface keeps its own classes so the two can
  be tuned independently: Named Birds uses per-format `--photo`/`--video`/`--audio`,
  Species Detail Recent Media one uniform `--recent`. **Audio is never a short tile
  anywhere** — the Macaulay audio player needs the full height (currently 230px, 280px
  ≤640, matching photo and video) or its transport controls clip under the frame's
  `overflow:hidden` and the embed is visible but unplayable. Each
  item labels its capture date + a `ChecklistLink` in a meta row that wraps, nothing
  `nowrap`, each middle-dot separator paired with the item BEFORE it so a wrapped
  line ends with the dot and never starts with one; the media-type marker follows
  the app's own convention (uppercase muted micro-label + Lucide icon, NOT a
  colored chip — the green stays reserved for the actionable link). A bounded
  initial batch (~6) + a keyboard-operable "Show more" (`.sr-touch-target`), lazy-
  mounted; offline/failed degrades to a same-footprint placeholder that keeps the
  date + checklist + an `OutboundLink` to the single-asset ML URL, never a broken
  frame — at full density, not an icon-only reduction, on every format.
  The app-wide disabled mode replaces only the player footprint with the shared
  neutral `EmbeddedMediaDisabled` presentation: exact copy “Embedded media is
  disabled in Settings.”, `role="status"` (never an alert), muted text on the
  existing faint/subtle surface, no shimmer or error treatment, and no note
  where embed-backed content is absent. Keep the surrounding date, format,
  checklist, and direct-asset links. Settings uses the existing trailing
  `ToggleSwitch` row with explanatory copy; no modal, Save button, or new token.
- **A one-line `date · place · link` row that must keep every item:** the row's
  padded wrapper is a size container and the line stacks by its OWN width in em
  (`@container (max-width: 22em)`, derived from the fixed items' widths plus room
  for about 18 characters of place), not by the viewport tier alone, so a wide
  window at 200% text stacks too. Stacked, the line wraps on the baseline, the
  place takes the rest of the first line, the separator before the link hides,
  and the link's wrapper takes its own line at 2rem (2.75rem in the ≤640 tier),
  so the date still leads and the one control stays easy to tap. On a phone the
  place renders as the full-name `HotspotLink` (a `useIsPhone()` render branch);
  above 640px it keeps its ellipsis and `title`. The Named Birds sighting row
  (`.sr-nbs-*`) is the exemplar, shared with Species Detail's Named Individuals
  cards.
- **Compact numbered link list (an index where every item is its own link):**
  when a set of items each needs an outbound link and a row of full links would
  swamp the surface, a muted lead line names the set and ends in a colon
  (`Winky on Macaulay Library, newest first:`, the name in `--sr-text` 600), then
  one grid row per kind in a fixed order (Photos, Audio, Video): the label in the
  tile format-marker voice (12px lucide icon, uppercase 0.6875rem/700
  `--sr-text-muted`) in a `max-content` column, beside a `<ul>` of bare ordinals in
  a `minmax(0, 1fr)` column that wraps under itself, never under the label. Each
  ordinal is an `OutboundLink` in `--sr-accent` 0.75rem/600 tabular figures, in a
  `1.5rem` box (24px, WCAG 2.5.8 size) that is transparent at rest and fills
  `--sr-accent-bg` and underlines only on hover and focus (120ms ease-out,
  instant under reduced motion), so dozens of items still read as a compact
  index. At ≤640 the grid is one column, each label above its numbers, and the
  boxes are `2.75rem` squares with no gap, so the 44px targets abut; nothing pulls
  the list into the section's padding, because a rem-based negative margin grows
  past fixed px padding at 150% and 200% text. In a run of 24px boxes the house
  ring's 3px offset and halo cover the neighbors, so the link carries a local
  override, `outline-offset: 1px; box-shadow: none`, keeping the 3px `--sr-accent`
  outline plus the box fill, written after the global ring block so it wins the
  cascade. The accessible name leads with the kind and contains the visible number
  (WCAG 2.5.3): `Photo 3 of 24 of Winky, Jan 18, 2026, on Macaulay Library` plus
  `OutboundLink`'s ` (opens in a new tab)`; with no date, the date and its commas
  drop out, and the date is repeated as a `title` tooltip. Each `<ul>` is
  `aria-labelledby` its label, ids from `useId()` plus the kind index only.
  Numbering follows the gallery's own order and counts only linkable items, so it
  stays contiguous; every item is listed, including those behind Show more, at one
  Tab stop each, with no cap. It reads no embed state, so it is identical whether
  the players load or not. The Named Birds "Media of {name}" section (`.sr-mli-*`)
  is the exemplar.
- **Chronological ledger rows with a position number (a whole list in fixed
  tracks):** each row is its own grid, so every track except the free-text ones
  (name, place) is a fixed width and the columns align down the list at every
  text scale: `2.5rem` position, `minmax(0, 1fr)` name, `5.4rem` date, `4rem`
  time, a `1.5rem` link box, `minmax(0, 32%)` place, and an optional trailing
  cell, `column-gap: 14px`, rows divided by `--sr-border-subtle`. Every cell
  aligns to the row's FIRST line; a scientific name hangs beneath the common
  name alone. No column header while the count sentence above the list names
  the row's one figure, the date. A ledger whose rows carry a second figure
  (how many of a place's checklists include the species) takes one visual
  header row at its wide form, `aria-hidden`, every cell still carrying its own
  words for assistive technology and the stacked card spelling them out on
  screen (`.sr-hsr-ll-cols`). The position is the row's place on the list currently shown, counted
  from the oldest (1, at the bottom) to the newest (N, the count sentence's
  figure, at the top) across the WHOLE list, so a second page continues where
  the first stopped and a narrowed list renumbers; it is derived at render, never
  stored, drawn right-aligned in tabular 0.75rem `--sr-text-muted` and
  `aria-hidden`, with an `.sr-only` "N of M." prefix in the name cell carrying it
  to a screen reader. The row stacks into a card under `@container (max-width:
  40em)` on the list AND in the ≤640 tier: the number at the card's leading edge
  (`1.9rem`), date and time on one wrapping line, place below, and the link and
  the trailing cell sharing one right rail sized `max(44px, 1.5rem)`, whose px
  term keeps the touch floor while a rem width (2.75rem) would double at 200%
  and starve the name. A missing value is a hyphen-minus in `--sr-text-muted`
  (content, not a disabled control), with an `.sr-only` word where it stands for
  a link. Paging is the Weather backlog's row, and when the last rows appear it
  unmounts and focus moves to the count sentence (`tabIndex={-1}`). Rows a
  control ADDS fade in from 4px above (180ms); a re-sort, first paint and paging
  are instant. The Life Lists tab (`.sr-lfl-*`) is the exemplar.
- **Media presence on a row (which formats an item has, at a glance):** a
  passive cell at the row's trailing edge, never a link, a button or a tab stop:
  three fixed slots in the media filter's own order and glyphs (lucide `Camera`,
  `Mic`, `Video`, 12px, stroke 2.2, gap 5px), a format the item has in
  `--sr-text` and one it lacks as a faint `--sr-border-medium` placeholder that
  keeps its slot, so position carries identity and ink carries presence; no
  label, no accent. The cell is `role="img"`, named for the formats present in
  that order ("Media: photo, audio") or "No media". Its track is a fixed width,
  `max(46px, 2.5rem)`, because an empty cell collapses an `auto` track and shifts
  the row's other columns, and the track is dropped when the media source is
  absent. It reports what the item HAS, whatever the current selection. Chosen
  over an "N of 3" count, which says how many but never which. The Life Lists
  rows (`.sr-lfl-media`) are the exemplar; the native widgets' missing-media
  glyphs (below) are the inverse register.
- **Switches:** the shared `ToggleSwitch` is a boxed pill-button when it carries
  its own visible label (the app-wide default): chrome on the `.sr-toggle` class
  (`--sr-border` 1.5px, `--sr-surface` fill, radius 6, height 30) with a hover
  state of `--sr-border-medium` + `--sr-surface-subtle` at 120ms ease-out, only
  where the pointer can hover (`@media (hover: hover)`) and gated off `disabled`
  and `aria-disabled` so an inert switch stays at rest; the track
  is `--sr-gray-400` off / `--sr-accent` on. A row whose visible label is the
  row's own text (Settings-style title + description + trailing switch) passes
  `bare`: chromeless, larger 36×20 track / 16px knob, same thumb/track tokens,
  global focus ring, `.sr-touch-target`. Never leave the boxed chrome around a
  label-hidden switch (it reads as an empty box). A switch that is not operable
  but must say why in place (a sub-option gated on another switch) passes
  `ariaDisabled`: `aria-disabled="true"`, still focusable, ignores activation,
  takes the disabled look (`opacity: 0.72`, `cursor: not-allowed`), with the
  one-line reason in its `aria-describedby`; native `disabled` is for a switch
  with nothing to explain at the control.
- **Range slider (a filter over a short ordered ladder of discrete stops):** a native `<input type="range">` with `step="1"` indexing the ladder (Any, 1, 5, 10, 25, 50 mi), drawn from the `ToggleSwitch` tokens so it reads as the switch's sibling: a 4px `--sr-border` track with the span up to the thumb in `--sr-accent`, an 18px `--sr-switch-thumb` knob with `--sr-switch-thumb-shadow` and a 1.5px `--sr-accent` ring, the global focus ring, and the 120ms ease-out colour change. Its value is a phrase shown beside it (0.75rem/600 `--sr-text`: "Any distance", "Within 5 miles") and is the `aria-valuetext`; the `aria-label` names what is measured and from where ("Distance from Arrowwood Marsh to the last report"); `aria-describedby` points at a plain-text twin of the status line that explains it, never at a line that contains a button, whose name would be spliced into the description. Arrow keys step one stop. Stop labels (0.625rem `--sr-text-muted`, tabular) sit under the thumb centres at `9px + (100% - 18px) * i/n`, except that the first and last pin to the track's ends so neither overhangs it; the current stop is `--sr-accent` 700; on a narrow track (a container query on the stops row) the last label drops its unit ("50" for "50 mi") so it cannot collide with its neighbour, while the phrase keeps it. **Disabled, it snaps to the no-narrowing stop**: native `disabled`, track and knob in `--sr-border` / `--sr-gray-400` / `--sr-surface-subtle`, labels and phrase in `--sr-text-disabled`, value "Any distance", because a disabled slider must never show a filter it is not applying. 16rem on desktop, the full row on the phone tier. Reach for it when an ordered choice has about five or more stops and the order is the meaning; four or fewer rungs stay a `SegControl` (Map Explorer's Radius). The Targets tab's Distance is the exemplar.
- **Anchor chooser (the subject of a status line is the button that changes it):** where a line states what a set of figures is measured from ("Distances from your Default Location."), the anchor's name in that line IS the trigger: a `Button` in the line's own type at 600 `--sr-text` with a 1px dashed `--sr-border-medium` underline and an 11px ChevronDown in `--sr-text-muted`, lifting to `--sr-accent` / `--sr-accent-border-strong` on hover; with nothing set, it is the call to action in `--sr-accent` with no underline. `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`, and an accessible name that contains the visible words ("Distances are measured from Arrowwood Marsh. Change"; WCAG 2.5.3 Label in Name). It opens a small `role="dialog"` hung from the trigger (`--sr-surface`, 1px `--sr-border`, radius 10, `--sr-card-shadow`, padding 6, about 22rem and never wider than its row, the full row on the phone tier; a 140ms scale-and-fade from the top left, reduced motion instant) holding section-label headings over `Button` items (34px minimum, radius 6, glyph + name + muted sub-line, hover `--sr-surface-subtle` at 120ms; the item in force `aria-current` on `--sr-accent-bg` / `--sr-accent`; an unavailable item native `disabled` with its reason as the sub-line) and, for a free choice, the shared submit-only place search (`components/AddressSearch.tsx`). Focus goes to the first enabled item on open and the shared `useFocusTrap` holds Tab; Escape, a choice, a successful search and a click outside close through one path and return focus to the trigger (a click that landed on another control keeps its focus); a search miss keeps it open with focus in the field. An item that is busy (locating, searching) is `aria-disabled`, not native `disabled`, so a press never drops focus to `<body>`. No map for a one-control choice. Targets' "Measure distances from" is the exemplar.
- **Row status line (a row that reports where its data came from and its sync
  state):** the shared `SyncLine` in `components/ui/SyncLine.tsx`
  (`.sr-sync-line`), a
  `role="status"` element rendered from the start inside the row's text column
  under the value line, empty when the row has no view, its children replaced
  on change and never unmounted or `display: none`, cross-fading between views
  (first fill and clear-to-empty instant; reduced motion instant). It is
  generic over the view and takes a render prop, so a new row kind supplies
  its content (`SyncContent`, `KeySyncContent`) and never forks the region:
  a 13px lucide cloud glyph (`aria-hidden`), the state as text (600, one of a
  closed label set), an sr-only full stop, then a muted detail span
  (`.sr-sync-more`, `overflow-wrap: anywhere`, its middot inside it) carrying
  provenance ("From this device, changed <time>", "Replaced by the key from
  <device>"), then an inline action (Retry, Download now). The one failure
  state colors the label `--sr-error` as reinforcement of the text, never
  alone. Phone tier: the label wraps and the inline action takes the full row
  width; the row's own value or filename line wraps too, so Show / Hide drops
  under the value at 320px and 200% text. A section that reports a stored
  file's sync state keeps the region at one fixed position in every state,
  the file-absent state included, so it is never remounted. Default Files
  rows, API Keys rows and the Targets tab's eBird bar chart section are the
  instances.
- **Phone wide-table:** a wide matrix/table (many narrow columns beside a label
  column) is made comfortable on a phone by (1) narrowing the data columns to
  dot-width via a single CSS class at the ≤640 tier — never an inline width — with
  smaller (0.625rem) headers; (2) thin `--sr-border-subtle` column rules to keep
  the dense columns readable; (3) a horizontally-sticky first (label) column
  (`left:0`, no `top`); and (4) native viewport pinch-to-zoom for magnification —
  NO CSS `zoom` / `transform:scale` (unreliable in WKWebView). It stays a NATURAL
  full-height, page-scrolling table with any legend in normal flow after the last
  row — NOT a frozen-header / capped-height data-grid (pure CSS can't combine a
  page-frozen header + an unbounded table + contained horizontal scroll, so a
  frozen header forces a capped box; the natural table is the default). **A pinned
  header is offered only where it is FREE** — i.e. in an uncapped / "unbounded"
  view whose scrollport is the page, so a `position: sticky; top: 0` header anchors
  to the viewport and the table keeps its full natural height. Never offer it where
  it would force the capped box: at 200% text scale a capped box has no viable
  height unit (a `dvh` cap leaves a handful of rows with the legend stranded, a
  `rem` cap exceeds the viewport and puts the scrollport's top — and the pinned
  header with it — off screen). Make the mode opt-in, default off, session-only,
  and reachable in one press from either view under a **"pinned implies unbounded"**
  invariant, with the round trip leaving no residue; a muted status note names what
  the press did. `position: sticky` goes on each `<th>` individually, never on
  `<thead>`/`<tr>` (WKWebView honors sticky on cells only), `border-collapse:
  separate` is required, and the pinned CSS must live in the stylesheet rather than
  inline so the iOS variant can re-point `top` to `env(safe-area-inset-top)` under
  the `.sr-ios-app` gate (and its `.sr-android-app` twin to `var(--sr-inset-top)`,
  see Accessibility commitments). Guard keyboard focus from the band with `scroll-margin-top`
  on the focusable DESCENDANTS of the cells, not on the cells. To make the
  phone column widths AUTHORITATIVE — so the narrowing holds even in an uncapped /
  "unbounded" wide view (under the default `table-layout: auto` a cell width is
  only a floor a wide table grows past) — put `table-layout: fixed` on the
  `<table>` at ≤640 with a DEFINITE table width (`width: max-content; min-width: 0`),
  never `width: 100%` inside a `max-content`/shrink-to-fit container (a circular
  constraint that runs the table to the browser's element-width cap). A
  horizontally-scrolling card wrapping such a fixed-width table uses
  `width: min-content` (not `max-content`, which sizes to the columns' intrinsic
  width and leaves trailing whitespace) so the card hugs the table. The Breeding
  Codes matrix is the exemplar. No new tokens.
- **A disclosure table that keeps every name whole: columns, stacked and narrow,
  each by a container query on the list's own width in rem.** The list is an
  inline-size container that flows with the page and has no scroller of its own,
  so a phone page is the only vertical scroller. **Columns** while the list is
  wider than its stacking threshold, which is derived from the fixed tracks so the
  name's column never falls under the longest word a name can hold (50em on the
  Family Tree, where 44em left the name a 48px column and broke family names
  inside words on upright iPads). **Stacked** at and under it: the column header
  goes, and a row is the chevron beside a stack of name, the main figure over its
  bar, and one media line of glyph-and-count pairs, each worded for assistive
  technology. The threshold is one number on the width and never a state, so the
  form does not change when a file is added. **Narrow** under the width where a
  hanging indent and a fixed media track would leave a name about a third of the
  row (15rem): the opened block gives up its hanging indent; a species row with
  media puts the name on the row's whole width, the second name under it, then
  one line with the link marks at its left end and the media cell at its right,
  by `display: contents` on `<BirdName>`'s two unnamed wrapper spans, so the
  document, reading and tab order do not move and only the second name is drawn
  above the marks it follows; a row without media keeps `<BirdName>`'s own form;
  a family row's chevron takes its own 14px, centered on the name's first line,
  and a name whose longest word does not fit beside it takes the next line whole.
  `overflow-wrap: anywhere` stays on every name as the last resort, so a name
  breaks inside a word only when that one word is wider than the whole row. Each
  threshold stays under the list's width at 100% text on the narrowest phone the
  user approved, so the forms change only at larger text or at the widths named
  above, and both are checked by a real-engine leg that counts words broken
  inside a word that fits its row. **A block that fills in over several frames**
  shows the rows it has and nothing in place of the rest (no spinner, no
  placeholder rows, `aria-busy` while it is short), plays its entrance motion
  on its first step only, and while rows are off screen the page height is an
  estimate from each block's row count, accepted on two conditions: no jump
  under a scrollbar drag, and Find lands on its row. The Family Tree table (`.sr-ft-list`,
  `@container sr-ft-list`) is the exemplar.
- **A hovered or selected row needs no color swap for its quieter text.**
  `--sr-text-gray` clears 4.5:1 on the hover fill (`--sr-surface-subtle`,
  4.72:1 light, 4.64:1 dark) and on the accent tint (`--sr-accent-bg`, 4.62:1,
  4.64:1), so a second name or scientific name keeps one color at rest, under
  the pointer, keyboard-active and selected. Every piece of text on a hovered
  row is still read against 4.5:1 in both themes, and a row whose highlight is
  `--sr-accent-bg-hover` sets its secondary text in `--sr-text`.
- **What is not the user's, drawn in place beside what is (a set-back state).**
  Where a view can show the rest of a known set around the user's own entries
  (the whole classification around their list), the rest is drawn in its place
  and set back three ways at once, never by color alone: its names, second
  names and figures in `--sr-text-muted`, at regular weight
  (400, where the user's own are 500 to 700, zeros unbolded), and with a dashed
  line wherever a line leads to it (a branch, a leader, the active path over
  it); the dashes reinforce and keep the existing lines' token.
  Its state is said in words wherever a row has room ("Not on this list" at a
  row's end, and in place of a genus line's count) and in every accessible name
  (", not on this list"); an empty branch says it with its zero ("0 of
  {world}") and adds no word. The phrase stays true under every filter, so it
  never says "unseen". An active set-back node takes the same fill and ring as
  any node and keeps its quiet name, stepping up in weight only.
  It is a remembered display choice, off by default, that changes none of the
  view's figures, and nothing is minted for it. The Family Tree's Show the rest
  of the tree (`.is-off` on `.sr-ft-node`, `.sr-ft-sp`, `.sr-ft-frow`) is the
  exemplar.
- **A zoomable surface of text never goes below one readable line per row, and
  its overview comes from closing levels, never from shrinking.** Zooming out
  stops at compact rows (one line for each name); nothing folds into a count or
  a dot; and "fit" means opening the surface to the deepest level whose rows all
  fit the box, the top level from the top when even that does not fit. The bulk
  controls land at full zoom from the top, each keeps the selection without
  scrolling to it while its row is still drawn, and Reset alone clears it; a
  selection a closed level hides moves to its nearest drawn ancestor, so the
  selection is always a drawn row and every control acts on what is
  highlighted. Why: three reports from the
  user's own phone and tablet. A tree shrunk in proportion to its leaves gives
  the largest branch most of the box and folds the rest, so the fit of a large
  tree was a nearly blank box, presses on it drew nothing and read as dead, a
  count could ignore a press, and the steps back in passed through screens
  holding one thin line (1.0.80 moved Expand all's landing; 1.0.82's report
  showed the state itself was the fault). No device size avoids it, so the
  state is removed and not repaired. The picture a small screen shows in the
  page follows the same rule: the top level only, one line each. The Family
  Tree's tree (`components/familyTree/FamilyTreeDiagram.tsx`) is the exemplar;
  the rule is `pipeline/family-tree-unseen-branches/design-spec.md`, section 9.

- **An expensive answer the app must go and FETCH is a thing you run, not a number
  that appears.** Where a section's figure costs thousands of provider requests, it
  is user-initiated and states the cost in plain words BEFORE the first request:
  how many things will be asked about and roughly how long that will take. It is
  stoppable at any moment, keeps every answer already paid for, and resumes by
  asking only about what is still unanswered. Every tally renders WITH its
  denominator ("3 projects across 412 of 3,300 checklists checked") so a partial
  answer reads as a floor rather than a finished total, and a section that has
  never been run shows **no number at all** — not a zero, which is a claim the app
  has not earned. Progress is a bounded live region plus a bar, both fed from one
  throttled frozen snapshot. The completed state still offers a re-check, routed
  through the same fetch chokepoint with a force flag rather than a second write
  path. Statistics' escapee pass and Projects section are the two exemplars.
- **Event strip over time (a data-scaled positional picture whose marks must be
  reachable but cannot each be a target):** a `role="listbox"` track holding one
  inert `<div role="option">` mark per datum, positioned absolutely by percentage,
  driven by `aria-activedescendant`. **The TRACK is the control** — it holds the
  single `tabIndex={0}` and every handler, the marks carry `pointer-events: none`,
  and a press picks the nearest mark by horizontal position, which partitions the
  full width so every datum owns a non-zero slice. That is what lets marks overlap
  truthfully instead of being spaced, jittered or binned; reach for this form the
  moment the mark count is set by the data rather than the design (six dates inside
  eight days is six marks inside about six pixels at 320px). Classes `.sr-nbt-*`:
  `-track` (the listbox), `-rail` (`::before` is the full shared axis, hairline, in
  `--sr-border-medium`), `-span` (this series' own extent, `--sr-accent`), `-tick`
  (the mark, `--sr-accent`) with `.is-on`, `-ends` (a `1fr auto` grid so the right
  endpoint label stays right-aligned when it wraps at 200%). **The selected mark
  carries two non-colour cues** — it grows, and a 2px halo in the host surface token
  punches a visible gap around it inside a cluster — with the focus ring on the
  full-width track. Selection is deliberately instant: a transition would lag the
  pointer during a scrub, and transitioning `left` on hundreds of absolutely
  positioned elements is the wrong property on the phones and the Pi. Two structural
  rules hold and are guarded: **every track height is a px value and every
  text-sized element is a SIBLING of a track, never a descendant** (a `rem` inside a
  fixed-px box grows when the box does not — the Named Birds card map is this file's
  named example of that trap on this very surface), and **nothing in the pattern sets
  a positive `min-width`**, so it cannot force page scroll at 320px. Where the strip
  repeats as labelled lanes, the lane grid is `minmax(0, 34%) minmax(0, 1fr)`
  collapsing to one column at ≤640, and **the active lane takes `--sr-surface-subtle`
  instead of zebra banding** — it says WHERE YOU ARE, which a stripe cannot, and it
  keeps the halo token single-valued. Monochrome by default: the palette holds four
  distinguishable colours plus slate, so "a colour per series" is only true up to
  four. Named Birds' per-bird and master timelines are the exemplars. No new tokens.
- **Fixed readout (the text that names what is selected, instead of a tooltip):** a
  two-line block in normal flow beneath the plot, **rendered from first paint and
  never unmounted**, so nothing shifts when it fills. Line 1 is identity in
  `--sr-text` at 600; line 2 is position in `--sr-text-muted`; at rest line 1 states
  the affordance and line 2 is empty. It is `aria-hidden` — NOT a live region —
  because the focused option already speaks the same words and a `role="status"`
  beside it double-speaks. Reach for this instead of a popover whenever the anchor
  is small or the surface is narrow: a popover anchored to a 3px mark at 320px has
  nowhere to go, needs collision logic, and covers the marks it describes. It
  reuses the shipped `SyncLine` shape (rendered from the start, children replaced)
  and is never a link. Phrase the position in the unit the marks actually represent
  (`{i} of {n} dates`, not sightings) — that is what explains a card reading
  "8 sightings" with 7 marks.
- **A map popup is contained by what its container can ANCHOR, and becomes a sheet
  when it cannot.** MapLibre's side anchors place a popup EDGE at the click point,
  so a popup is anchorable only while its width stays under two thirds of the map;
  past that every click overflows. Cap the width at the anchorable maximum, and
  below the design's own readable body minimum stop anchoring and pin the popup to
  the container instead. The sheet is the form that makes a phone-width map usable;
  the anchored form is unchanged on any map wide enough to hold it, which is every
  desktop window. The county popup is the exemplar.
- **Share breakdown (one whole split into rows that sum to 100%):** a SectionCard
  opening with a headline stat pair — micro-caps `StatLabel` over a 1.25rem/700
  figure, the accent-colored figure being the share the section exists to answer —
  then one row per part: the name (through `BirdName` when it is a bird; display
  copy in `--sr-text-muted` when it is not), a right-aligned count with its unit
  and a weight-700 percentage in tabular numerals, and a 3px share bar under the
  line (track `--sr-border`, fill `--sr-accent`). The residual "none of the above"
  row is pinned last with a `--sr-gray-400` fill so it reads as a different kind
  of row without relying on color alone, and is absent when its count is zero.
  Percentages come from the shared shaping contract (`lib/subspeciesExplorer.ts`):
  integer tenths, a 0.1% floor for nonzero rows, residue absorbed by the largest
  row so the display sums to exactly 100.0, a flat "100%" for a single row. Where
  the section's total deliberately disagrees with a sibling figure, publish the
  difference as a muted footnote naming both numbers, never a silent discrepancy.
  Bars animate width from zero via a CSS mount animation keyed by a deterministic
  resetKey, so the animation replays exactly when the data changed (reduced-motion
  renders final width instantly); bars are reinforcement only — every value is
  present as text. The Species Detail Subspecies and Forms section is the exemplar.
- **Secondary share bar (a box's part of a whole the section does not headline):**
  the same 3px bar filled from the start, but `--sr-gray-400` on a `--sr-border`
  track, so the accent stays with the figure the section exists to answer. Width
  is the box's figure over the whole its sibling boxes divide (two decimals, one
  inline `width`); it is full when one box holds the whole, and the boxes of one
  whole add to 100%. Drawn only on a box whose figure is above zero, `aria-hidden`,
  with every number it reflects printed as text. The earlier-name boxes of
  Splits/Lumps/Renames are the exemplar (full for a split or a rename, divided for
  a lump; the accent bar stays on "recorded since").
- **A figure the data cannot give is a worded marker, never a zero or a blank:**
  the words carry the state ("Not traceable in your backup", "Not counted on this
  line"), with a sentence saying why, and lucide `CircleSlash` leads them (stroke 2.4, `aria-hidden`, `--sr-text-muted` through
  `currentColor`) sized in em by its own class (1em square, `margin-top: 0.12em`,
  no shrink) inside an inline-flex row aligned to `flex-start`, so a wrapped
  marker keeps the glyph on its first line and the glyph grows with the text. No
  number and no bar are drawn. A true zero keeps its own words ("No reports until
  the update") so the two states never read alike, and the text equivalent
  carries the marker in words. Splits/Lumps/Renames is the exemplar.
- **A count of what a user happened to write down draws nothing at zero.** Where a
  figure counts matches in the user's own free text (a comment), its absence
  means only that nothing was written, so no label, number, mark or line is
  drawn and no space is held; the host renders exactly as it does without the
  feature. This is the opposite of the worded marker above, which is for a figure
  the data should give and cannot. The all-white pigeon figure is the exemplar.
- **A count you can press to see what it counted (the list opens in the page):**
  the number is a real `Button` in `--sr-accent` (tabular figures) inside a faint
  hairline that says which thing in its row takes the press (1.5px
  `--sr-accent-border`, radius 8, on `--sr-surface`; `--sr-accent-bg` with
  `--sr-accent-border-strong` while open), with a 16px chevron sized by its own
  class that turns on open. Its accessible name leads with the number and flips
  with the state ("10 all-white pigeon reports, show them" / "..., hide them"),
  beside `aria-expanded` and an index-keyed `aria-controls`. The list is a panel
  directly under the figure, rendered only while open, in the Subspecies and
  forms register (`--sr-surface-faint`, 1px `--sr-border`, radius 10; a
  full-bleed band at a card's foot): a count line that always states the whole
  figure, the note, then one entry per item in the page's Comments-entry shape
  (date as `ChecklistLink`, a middle dot, place as `HotspotLink`, then the whole
  comment), and a foot with "{shown} of {total} shown", Show next {n} (100 more
  per press through `pageList`, no Show all) and Hide the list always, so a
  reader at the bottom can close it. The page is the only scroller and nothing
  scrolls on the press, so no trap, lock or document listener is owed. A file
  change closes the panel rather than showing the old file's entries, and focus
  that falls to `<body>` goes to `<main id="sr-main">`. The all-white pigeon
  figure (`components/AllWhitePigeonFigure.tsx`, `AllWhitePigeonView.tsx`, the
  `.sr-awp-*` block) is the exemplar.
- **A phrase the app matched inside a user's comment is marked by weight and an
  underline, never by color alone:** weight 650 and a 2px underline offset 3px in
  a token (`.sr-awp-hit`, `--sr-awp-ray`), text color unchanged. It is drawn by
  slicing the plain comment at the matcher's ranges into text nodes and `<mark>`
  elements whose only child is text (ascending, clamped to the string, an
  overlapping range skipped); no markup is built from comment content and
  nothing is decoded. A phrase past the matcher's clamp is not marked and the
  comment is still drawn whole.
- **A decorative emblem that plays once:** inline SVG, `aria-hidden`,
  `focusable="false"`, `pointer-events: none`, in a fixed box sized in rem with a
  px cap (`min(3.25rem, 72px)`), so neither its arrival nor its play shifts
  layout. One finite play well under five seconds (2.6 s), `transform` and
  `opacity` only, opacity moving once from clear to solid on every part while a
  transform may return to rest. The still frame is the base style (every
  keyframe animates from other values to it); the play is a class the component
  adds and removes on `animationend`, with no timer, started once when the
  emblem first comes into view with its tab showing (one `IntersectionObserver`,
  threshold 1 with a bottom root margin of `--sr-navbar-h` so it plays clear of
  the phone bar, disconnected after it fires) and once on each press that opens
  what it sits beside. Under reduced motion the feature's own block sets
  `animation: none` and the component creates no observer and adds no class. A
  white figure on a light surface takes its edge from a disc it sits wholly
  inside (see the emblem tokens). The all-white pigeon mark
  (`components/AllWhitePigeonMark.tsx`) is the exemplar.
- **Two-part partition (one whole split into two complementary parts):** a
  sub-section inside the host card, `SubLabel`, the block, then `Divider`. A
  figures row sits over one bar: each part's percentage at 1rem / 700 in tabular
  numerals (`--sr-text`) with its label in `--sr-text-muted`, the first part at
  the row's start and the second at its end (`margin-left: auto`, right-aligned),
  so each figure sits over its own segment and the row can wrap at 320px / 200%
  (the end figure drops to its own line and keeps its right edge). The bar is
  20px, radius 4, `overflow: hidden`, `aria-hidden`, with NO text inside it: the
  first segment in `--sr-chart-blue-dark` at the unrounded share, with
  `min-width: 3px` when nonzero so a "<1%" share stays visible, and the rest in
  `--sr-surface-subtle`, which is also the bar's own background, so "all one part"
  and "none" are full renderings, never an empty state. A caption beneath states
  both counts and the denominator in one sentence ("1,234 of 3,300 checklists at
  hotspots, 2,066 at personal locations."). The two percentages come from ONE
  rounding so they read as a partition of 100%. **A member the app has not yet
  classified is a third state, never folded into either part:** while any member's
  answer is outstanding the block draws no bar and no percentage, only a status
  row (a 14px muted glyph beside the state sentence, then a muted counts-so-far
  line), because a percentage over an unanswered set reads as settled. The settled
  stack enters with a 160ms fade and rise, and the first segment grows from the
  left (`scaleX`, 240ms) only when the data changed; reduced motion shows the final
  state. Every string comes from a copy module generated from the view state, so
  the plural and em-dash sweeps cover it. Statistics' Checklists at hotspots block
  (`.sr-hs-*`) is the exemplar. No new tokens.
- **Uniform badge set (Statistics milestones):** a set of equal tiles is a
  `ul role="list"` on `repeat(auto-fill, minmax(min(7.25rem, 100%), 1fr))` with
  `grid-auto-rows: 1fr`, so every tile is one width and one height and a short
  last row keeps its columns (`auto-fill`, never `auto-fit`). Each tile is a
  column: the display figure (1.25rem / 700, its tier token), the name through
  `BirdName` centered in a band that grows, the caption link at the foot. A long
  name wraps inside the tile with its marks dropping beneath as one unit
  (`.sr-ms-name` applies the shared BirdName wrap of `.sr-bc-name-col` and
  `.sr-tg-name` at every width, not only the phone tier); the tile never
  widens. The track minimum is sized from the built app, not a mockup: 7.25rem is
  what gives two columns in the 242px card content box at 320px / 100%. Tier
  colors map onto badge-local properties through `data-tier`, so no tier is
  special. The name's hover and focus color is one of them (`--sr-ms-link`, the
  accent on every tier), so a tile whose fill defeats the accent gets its own
  link token (light tier 3's `--sr-milestone-3-link`, #236A41) without touching
  the shared `.sr-birdname-link` rule; where a shared component writes an inline color no class can
  override (`ChecklistLink`), pass it the badge-local property
  (`var(--sr-ms-date)`) so the tier mapping stays in the stylesheet. No
  decorative affirmations: a check on a set that only shows achieved items says
  nothing. `.sr-ms-*` is the exemplar.
- **Opening summary card (a scoped report's own figures, counts over dated
  facts):** a SectionCard with its own section head directly under the report's
  header, holding two definition lists in a column 14px apart, and repeating no
  figure the header shows. **Counts are tiles:** the header's micro-caps figure
  label over a 1.25rem / 700 tabular figure in `--sr-text` (never the accent,
  which stays the header's), a word unit at 0.8125rem / 600 after it, and the
  denominator beneath in the 0.71875rem `--sr-text-muted` note register,
  wrapping freely; nothing in a tile is `nowrap`. The grid is
  `repeat(auto-fit, minmax(min(8rem, 100%), 1fr))`: `auto-fit`, unlike the
  uniform badge set, because these tiles are not one set of equals and three
  should stretch across a wide card rather than sit in three of seven tracks.
  **Dated or linked facts are term-and-value rows** (a muted 8.75rem term
  beside its value, wrapping apart when they must) on
  `repeat(auto-fit, minmax(min(max(19rem, 34%), 100%), 1fr))`, where the 34%
  term caps the grid at two columns with no query; each row's rule is on its
  TOP edge, with no bottom rule, so the first row's rule divides the facts from
  the tiles and a self-collapsing grid leaves no stray line under its last row.
  Every figure states its denominator. A figure that would only restate what a
  thin scope already shows is withheld rather than drawn trivially (days and
  years at one dated checklist, a longest gap below three dates, a first and a
  newest that share a date); with no tile left the facts stand alone in one
  column with no rule above the first row. Both track minimums are measured in
  the built app at every shipped text scale. Hotspot Reports' At a glance card
  (`.sr-hsr-glance`) is the exemplar. No new tokens.
- **A headline of equal count tiles answers its own width, not the window's.**
  Each tile is a count, its label, "of N in the world" with the share, and a
  bar. The tiles' `<dl>` sits alone in a wrapper that is a named inline-size
  container (`.sr-ft-glance-wrap`, `sr-ft-glance`), so its containment can never
  become a fixed panel's containing block. On the phone tier the three-up
  columns (`repeat(3, minmax(0, 1fr))`, label over count over denominator) live
  inside `@container sr-ft-glance (width >= 16.5rem)`; under it the tiles are one
  column, each the wide tier's own wrapping row (count and label on one
  baseline, then the denominator with the share at the row's right end, then the
  bar), so a part that does not fit moves to its own line whole and no label
  breaks inside a word. There is no two-up form (three tiles in two columns leave
  one alone) and no type size changes between the forms. The threshold is a rem
  figure, so large text counts as narrow: it sits under the wrapper's width on
  the narrowest phone at 100% text, where three-up is the approved look, and
  above the width at which the widest count the data can give (five digits, in
  the widest shipped face) reaches the next tile. Checked tile against tile, never
  only each tile against its own box: no tile's text crosses another's. The
  Family Tree headline (`.sr-ft-glance`) is the exemplar.
- **A fixed handful of tiles or cards that must fill its box (`.sr-tile-strip`):**
  a wrapping flex row that counts its own children (two to six) and steps each
  tile's flex basis, so every row spans the box's full width and a narrow box
  wraps into balanced rows with no breakpoint: four go 4, then 2 + 2, never
  3 + 1; five go 5, then 3 + 2, then 2 + 2 + 1; six go 6, then 3 + 3, then
  2 + 2 + 2; three go 3, then 2 + 1 with the last tile filling its row. Two
  inputs, set where the strip is drawn: `--sr-tile-min`, the narrowest a tile
  may be, in rem so large text counts as narrow, chosen by reading each tile's
  contents at the narrowest phone in portrait as well as where the tiles sit;
  and `--sr-tile-gap`, `1px` where the box's fill draws the hairlines between
  tiles, or a real gap between cards that draw their own border or fill. Any
  other count, or an engine without `:has()`, falls back to one tile per row,
  which still fills. It is for a set whose size is known and small; an
  open-ended list stays on `.sr-grid-auto`, and the milestone badges keep
  `auto-fill`'s empty columns by decision. Statistics' Life List Totals,
  Effort & Outings' Totals, Key metrics and Notable outings, Breeding Stats
  and Highlights & Records are the exemplars. No new tokens.
- **Distribution rows (a set of named bands, each with a count and a bar):** one row
  per band, always every band, in a fixed domain order that does not re-sort with the
  data. Desktop is a four-column grid `auto minmax(0, 8.5rem) minmax(0, 1fr) auto` --
  optional leading glyph, left-aligned label (a leading glyph already anchors the left
  edge, so the label does not right-align the way the shipped `BarRow` does), rail,
  then the count and its share. At `<=640px` the row becomes two lines: identity on
  line one, the full-width rail on line two, placed by explicit `grid-area` rather
  than auto-flow, and the label takes `white-space: normal` at that tier only so
  "Scattered clouds" wraps instead of becoming "Scatte...". **No positive `min-width`
  anywhere in the pattern**, so it cannot leak page scroll at 320px; the one
  `min-width: 3px` sits on the bar FILL inside an `overflow: hidden` track, where it
  cannot widen the row. Scale every fill to the largest band in that group, never to
  the group's total -- scaling to the total makes every bar small again the moment
  the data spreads across eleven bands, which is the failure the pattern exists to
  avoid. Each group states its own denominator in words in its header row, because a
  card carrying several such groups will have several legitimately different totals
  and a bare number reads as a disagreement. The Weather section's outings-by-sky,
  by-temperature and by-wind groups are the exemplars.
  **ONE PRIMITIVE, TWO SURFACES.** The same row component (`WeatherSpeciesRow`),
  the same label/condition vocabulary (`lib/weatherDisplay.ts`) and the same
  stylesheet tier serve BOTH the Statistics Weather section and the Species Detail
  Weather card, deliberately: one set of layout rules, so a bird's chart and the
  tab's charts cannot drift apart. The consequence to carry: **a change to this
  tier reaches every surface on it**, so a repair written for one is a repair to
  the others, and "the others are untouched" is a measurement rather than a
  reading. The band row itself, `DistRow` in `components/WeatherDistRow.tsx`,
  also draws Hotspot Reports' weather, protocol, month and year groups on the
  same tier, so the tier serves a third surface, and a markup golden
  (`WeatherDistRow.golden.json`) holds the existing surfaces' rendering byte for
  byte. Its `emphasis` form marks the most common band with a 700-weight label
  beside a sentence naming it (two cues, neither a color); a label that is
  user-file text, such as a protocol name, wraps instead of taking the desktop
  ellipsis, scoped under the host's own class.
- **A row whose trailing figure is incompressible takes its OWN row, at every width.**
  When a row carries two `nowrap` `auto` tracks (a count and a second figure beside
  it) inside a column narrower than the card, the width it needs depends on the width
  of its own TEXT -- `1,234 · 100%` beside `outings 100%` is far wider than `1 · 5%` --
  so the fitting boundary moves with the DATA as well as with the text scale and **no
  breakpoint, in px or in rem, can express the condition**. Do not answer it with a
  second, wider tier or with a container query; give the trailing figure a row of its
  own at every width, leaving the inline content exactly the distribution row's own
  four children. It stays right-aligned, so it still sits under the count and still
  aligns down the group, and the phone tier then moves only the row index rather than
  restating the base rule. The Weather section's per-species reference figure is the
  exemplar. **The one exception is a row that cannot leave a fixed-geometry tile**
  (a day cell): there the component names the data's width class, such as the digit
  length of the widest count, as a class, and the stylesheet carries one measured
  container query per class that switches the tile to its compact form. The
  Calendar's By-category tile is the exemplar.
- **A ZERO band, a THIN band, and a thin DENOMINATOR each get their own shape and
  their own sentence, and never share a treatment.** Three states, three renderings.
  A band with data draws a solid track with its fill, its count and its share. A band
  with none draws a transparent, `1px dashed` track with no fill at all, its label and
  count muted, and says "No outings in this band." A band that has data but too few to
  average draws no rail at all -- an empty rail is the zero treatment and means
  something else -- and says "Too few to average." in italics, against the zero state's
  upright, so the two are separated by a second non-colour cue. A band whose DERIVED
  series is thin while its primary series is not keeps the primary rail and replaces
  only the derived one with its own sentence naming the count it has. **Never drop a
  thin band from the list** -- dropping bands makes the distribution itself lie -- and
  never mute or hide a low count in a chart that derives nothing, since a count of one
  is a fact rather than an estimate. Two floors carry this: a named minimum for showing
  a derived average, and a share floor that prints `<1%` rather than `0%` for a nonzero
  share, each a named constant with its reason in the code. The Weather section's band
  blocks are the exemplar.
- **Comparing a subset against a population, without printing a rate.** Two shares of
  two different wholes sit side by side, each named in words, and nothing divides one
  by the other. Draw the subset's own rows scaled to the SUBJECT's largest value, so
  the biggest row fills the track and the rest are legible against it, and carry the
  population's share of the same band as a muted trailing figure. **A shared rail --
  the population as the track, the subset as the fill -- is the tempting alternative
  and it fails on real data**: against a population of hundreds, anything the user has
  not accumulated dozens of records for paints as a sliver, and a chart that carries no
  information at the size a person reads it is not saved by being well-founded. Reach
  for the shared rail only where the subset is reliably a substantial fraction of the
  population. The misreading the shared rail was answering -- that a subset-only
  distribution reads as a claim about the subject when it partly reflects the
  population -- is then answered in words instead, twice: one sentence above the pair
  saying so, and the per-row reference figure that makes that sentence checkable band
  by band with no scrolling. A row with no population at all carries no reference
  figure, since "0%" only repeats what the row already said. The Weather section's
  per-species chart is the exemplar, and the Species Detail Weather card is the
  second instance -- where the shared rail is refused by name in the spec, so the
  treatment the user rejected on their own export does not quietly return.
- **Two kinds of figure on one row, kept apart without color (a historical estimate beside a live count).** When a row carries a figure of one KIND beside a figure of another, the two are separated four ways at once and never by hue. (1) **Labelled groups:** on a table, two column groups under uppercase kind headers, each with a glyph and a source line naming where its figure comes from ("eBird bar chart, Alameda, CA, 1900-2026" against "eBird API, last 30 days"), divided by a 1px `--sr-border` rule; on the phone tier each row carries the same two labelled blocks inline. (2) **Two shapes:** a proportion is a percent (its sign in `--sr-text-muted`) over a short continuous share bar; a count is a sentence with its window ("Reported 12 of the last 30 days") over discrete day ticks; bars and ticks are `aria-hidden` reinforcement. (3) **The kind's words everywhere:** every header, sort option and accessible name of the first kind carries "%" and its source, and no figure of the second kind is ever a percent, so neither borrows the other's noun. (4) **Restraint:** both kinds monochrome (`--sr-text`, `--sr-text-muted`, `--sr-border`), so neither reads as the better one. A kind that is unavailable collapses its group to ONE muted column whose cells say why ("No file for Alameda, CA"), never a blank. The Targets tab is the exemplar.

- **Segmented control (the `SegControl` register):** a `--sr-surface-subtle` pill (radius 6, 2px padding, 2px gaps) holding one `Button` per option at 0.71875rem, `padding: 0.35rem 12px`, radius 5, muted text and a transparent border at rest, `--sr-surface` fill + 1px `--sr-border` + 600 weight + `--sr-text` when pressed, hover lifting the text to `--sr-text`. `role="group"` with an `aria-label` naming the choice, each option `aria-pressed`, one tab stop per option, the global focus ring. A change that re-lays out a chart is instant, never animated (animating a re-scale misstates the data mid-flight). Omit options that do not apply (a span not below the data's extent) and hide the whole control when only one option remains, because a one-option group is not a choice. Its label sits beside it in the section-label register (0.6875rem/700 uppercase muted) and wraps above it at 200% text scale. The Calendar's view control, the Map sidebar's mode control and the Planner's Days in view are the instances. **A SegControl gated on another switch dims in place rather than hiding:** the wrapper dims to opacity 0.45 (150ms) and carries `aria-disabled`, each option carries `aria-disabled="true"` and an `aria-describedby` to a visually hidden reason sentence ("Turn on Breeding to choose how codes show."), click and key activation are ignored, and the options stay tab stops with no `pointer-events: none`, so a pointer user still gets the cursor and the focus ring. The Calendar's Every code / By category under Breeding is the instance.
- **Opt-in facts on a dense, number-bearing cell: a tile that grows, drawn in the cell's own ink.** A switchable layer that adds facts to a small cell is off by default, and off renders the cell exactly as before. On, the number stays first in its own register and one fact row per item sits under it in `currentColor` (the number's own AA-guarded token, so the fill ramp needs no second contrast family) at 0.5625rem / 600 / tabular: a glyph, then its count right-aligned, at most three rows plus a centered `+N`. The cell drops its 1:1 aspect and grows DOWNWARD (cells in a row stretch to the tallest), never sideways, and the layer adds no page scroll. The cell is a size container, and a container query on its own width picks between two pre-rendered `aria-hidden` blocks, rich and compact (glyph and count, no text), so a resize never re-renders; a row whose width depends on its data takes the fixed-geometry exception to the incompressible-pair rule. Over a hatch the fact block wears the count's own backing. The legend keys each glyph as it sits on a cell (on a mid-ramp swatch) with a caption that states what each count means; the popup carries the full detail and the accessible name the same facts in words. The block enters with a 160ms scale-and-fade only on the flip that turns the layer on; off is instant. The Calendar's Media and Breeding overlays are the exemplar.
- **Breeding category without color: the fill ladder.** Confirmed / Probable / Possible is a circle's fill, solid / half / open, the breeding-atlas convention birders already read: legible at 6px where a letter is not, and a shape, so it survives grayscale. The tier tints reinforce it only where they are legible (a chip on the surface, through the Breeding Codes tab's `data-tier` register: Confirmed 4, Probable 2, Possible 1 with the tier-2 foreground); on the deep-green Calendar ramp they fail 3:1 and are not used. Where a word is wanted and the full name does not fit, the short forms are `Conf` / `Prob` / `Poss`, set at 600 with no tracking so they never read as a code (a code is 700 with 0.02em), and the legend keys each to its word. Per-format media glyphs on the web surfaces are the Multimedia tab's lucide Camera / Mic / Video in the fixed order photo, audio, video, with a generic frame for items whose format is unknown or when no ML export is loaded.
- **Segmented toggle (the `.sr-segbar` register, v1.0.33):** a hand-rolled two- or three-option toggle (sort order, comparison mode, list source, map view, chart interval) drawn as one shell. `.sr-segbar` is an `inline-flex` shell with a 1.5px `--sr-accent-border`, radius 15, `overflow: hidden` and a `--sr-surface` fill; each `.sr-segbar-btn` option is 30px min-height, `0 12px` padding, 0.75rem, weight 500, `border: none`, transparent at rest, with a 1.5px `--sr-accent-border` divider on its leading edge, muted text lifting to `--sr-text` on hover (only where the pointer can hover, and gated off when disabled), `--sr-accent-bg` fill + `--sr-accent` text + weight 600 when `aria-pressed="true"` (declared after `:hover`, which scores no higher, so the selected state wins), the global focus ring inset by 3px so it stays inside the clip, and the filter pill's 120ms ease-out colour fade with reduced motion from the global block. It shares height, type size, states and motion with the filter pill and differs only at the edge, so the two read as one family. `role="group"` with an `aria-label` naming the choice, each option `aria-pressed`, one tab stop per option. It is a CSS register, not a component, and it is NOT `SegControl` (the `--sr-surface-subtle` pill with radius-5 options, above), whose `.sr-seg` / `.sr-seg-btn` class names it deliberately does not reuse.
- **Scrolling timeline chart, with the list as the primary form.** A time series that will not fit a phone scrolls sideways inside its own box (1px `--sr-border`, radius 9, `--sr-surface`, `overflow: hidden`, a 28px right-edge fade to `--sr-surface` that disappears at the end of the scroll, a sticky left gutter for the y labels); the page never scrolls sideways and the list never does. The SCROLL CONTAINER is the one tab stop, carrying `tabIndex={0}` and the accessible name; it is a horizontal `slider` whose value is a picked moment (Now at rest) and whose value text is that moment's figures, so the arrow keys step the pick rather than scroll the box; everything inside is `aria-hidden` and `inert` (with `accessibilityLayer={false}` on a Recharts chart), which still hit-tests wheel, touch and drag to the scroller. A press and release that moved under 5 CSS px is a pick of the instant under the press point; the pick is an HTML overlay marker inside the canvas, never a chart-library line, and a fixed-height readout beneath the legend (three stacked layers sharing one grid cell, the inactive one hidden, a 140ms cross-fade between rest and picked, instant from pick to pick) carries the figures at rem sizes, hidden from assistive technology because the slider's value text says the same words. A mouse drag follows the pointer one to one under pointer capture with no snapping and no post-release motion; alignment to a unit is two quiet 28px icon buttons in the legend row (Earlier / Later), disabled at the ends and whenever the track fits, with the scroll hint hidden then too. Two tiers share one component and one document: the phone tier at a fixed pixels-per-hour, the wide tier (641px and up, via `useIsPhone`) adding a day-header lane, a taller plot and a Days in view control whose choice sets pixels-per-hour so the chosen span fills the box; density rules (which labels drop, which cells collapse) are pure functions of pixels-per-hour in a `lib/` module, and the curve, the bands, the marks, the Now line and the gutter never change with density. Chart text is px on a fixed-px track and deliberately does not follow the in-app text scale; **every figure the chart draws is repeated in a list at rem sizes, which does**, grouped by day under a section-label heading, each item carrying its date sr-only so a screen reader hears the day with the event, and a guard asserts set equality between what is drawn and what is listed. The list is what a screen reader receives and what a phone user reads; the chart is decorative-plus. The list is one chronological column at every tier, capped at a 44rem reading measure beneath the chart and named by a labelled divider rule in the section-label register; it is never set in CSS columns, which would put a later day beside an earlier one. Each day's entry states its moon phase (the checklist weather blocks' own glyph, aria-hidden, beside the phase name) and the sun's highest point of the day in the tides line's register. Resolution is marked on every item by a muted uppercase micro-label ("FORECAST · HOURLY" / "FORECAST · DAILY") rather than the amber pill, so a dozen daily items do not read as a dozen warnings; the amber register is kept for the strip's single "daily from here" tag. The Weather tab's Planner is the instance.
- **A card widens only while a wide result is on screen.** A card that hosts both a narrow form and a wide result keeps its narrow measure by default and takes a modifier class (`.sr-weather-card--plan`: 1080px at 641px and up, with a 220ms `max-width` transition the global reduced-motion block collapses) only while the wide result is mounted, reported by the child through a callback; everything in the card other than the wide result is wrapped once in a narrow wrapper (`.sr-weather-narrow`: 476px, centered) that is inert until the card is widened, so with no wide result on screen nothing moves and the phone tier is untouched. Chosen over a separate wide card below the form (the result belongs in the same region) and over widening the card always (a 1080px form is wrong). The width lives in a class, never an inline style, per the ui rule.

- **Home-screen widget (native SwiftUI in a WidgetKit extension, iPhone and iPad):**
  the raven mark, the view's exact in-app name and the chosen setting as a
  word (`Week`, `Week · Photo`) in a header row that stays in EVERY state,
  the placeholder included (it is marked unredacted, so only the body and
  footer turn to bars; a placeholder is a state); a nearest-first list with
  the distance as the single accented figure; and a muted footer
  (`Updated 9:41 AM`, preceded by `From your default location`, `Offline` or
  `eBird busy`, joined by middle dots). `From your default location` shows
  whenever the list was measured from the Default Location, chosen or as the
  fallback for a position the widget could not get: the tile never shows its
  settings, so on a home screen mixing both choices the caption is the only
  thing that tells two tiles apart. Settings live in iOS's Edit Widget sheet as
  App Intents parameters (`Time range`, then `Media` on Media Targets, then
  `Measure from`), the rows a birder already knows first, each value with a
  one-clause second line, and each default being the shipped behavior, so an
  update leaves a placed widget unchanged. Rows per family are fixed (small one,
  medium three, large eight) and a row that does not fit at the rendered text
  size is dropped WHOLE, never clipped. An empty or error state is one plain
  sentence in the Map Explorer overlay register, with no icon and no color;
  a stale list stays a list and is marked in words in the footer, never by
  color. System text styles only (SF with Dynamic Type), which is the named
  exception to the app's type rule: the widget inherits the roles, not the
  face; the small card takes one text-style step smaller than rows would.
  `containerBackground(for: .widget)` with the system's default content
  margins, never hand-set insets. `widgetAccentable` goes on the raven and
  every distance figure, so the tinted and clear home-screen modes carry the
  user's tint and nothing depends on an opaque container. Tap targets: on
  medium and large each row is its own `Link` (a bird tap) and the rest of
  the tile carries the view link; a small widget has one tap target, so a
  listing card is the bird tap and a state sentence is the view tap. Motion
  is `.contentTransition(.opacity)` on rows and `.numericText()` on figures at
  refresh, instant under Reduce Motion, and nothing else. The VoiceOver label
  is composed per widget, complete where the tile truncates: title and
  setting, then each row as one sentence with the unit spoken in full
  (`3.2 miles`), then the footer parts.
- **Widget colors are Color Sets mapped from the app tokens, light / dark,**
  in the extension's asset catalog: `WidgetBackground` #FFFFFF / #1C1C1E
  (`--sr-surface`; dark takes the system widget surface, which reads the same
  as the app's #18181B on a tile), `WidgetText` #0F1117 / #F4F4F5
  (`--sr-text`), `WidgetMuted` #6B6B74 / #A1A1AA (`--sr-text-muted`: secondary
  text, glyphs, footer), `WidgetAccent` #277448 / #34D399 (`--sr-accent`: the
  distance figure and the raven), `WidgetSeparator` #ECECEF / #2C2C2E (a
  hairline one step off the border tokens). A token change in `globals.css`
  that one of these mirrors updates the Color Set in the same change. No
  meaning rides on color alone: the window, the media type and staleness are
  words, and the media glyphs are shapes.
- **Missing-media glyphs (native surfaces):** SF Symbols `camera.fill`,
  `mic.fill`, `video.fill`, one per missing type, ALWAYS in that fixed order
  (photo, audio, video), in the muted color at caption scale, hidden from
  VoiceOver because the row's label carries the meaning (`needs photo`,
  `needs photo and video`, `needs photo, audio and video`). They appear only
  when the chosen setting spans the types (Any), never under a single type,
  where the header already names it. After the name on a row, as a
  fixed-width group that is never dropped (the name truncates first).
- **Full-window guided flow (the setup flow's register):** a multi-step surface that takes the whole window is a dialog of its own, not a `ModalDialog`: a fixed top band that never scrolls (the brand mark and wordmark, which give way first when space runs out, then a link to Help and the one exit, a quiet button that leaves the band on the closing step) over a scrolling layout that centers by auto margins, so a step taller than the window scrolls from its top in every engine. The band takes the top and side safe-area insets and the layout's end padding takes the bottom, each as `calc(literal + inset)` under `.sr-ios-app` with its `.sr-android-app` twin. From a container width of 56em a non-interactive step list sits beside the step with `aria-current="step"`; below it the step head's position line carries the place. Focus goes to the step's heading (`tabindex="-1"`) on every step change, so a screen reader hears where it is before what it can press. Its parts: the setup button (`.sr-setup-btn`, 2.5rem tall, radius 9, 0.875rem semibold, primary and secondary) for the step's own decision, while quiet actions keep `.sr-btn-quiet`; the tag (`.sr-setup-tag`), a word in a small capsule that is text, has no pressed or hover state, and is repeated in the heading's accessible description; the status box (`.sr-setup-status`), one line of state with an icon in five tones (neutral, note, in place, off, error), where a missing essential is neutral, amber is kept for a permission that is off or a service that is unavailable, and red for a refused import or a failed save; the item list (`.sr-setup-item`), a title over a paragraph in a card, for disclosures; the numbered how-to (`.sr-setup-how`) and the step list's numbers, small circles on `--sr-border` whose digits take `--sr-text`, because `--sr-text-muted` does not clear 4.5:1 on that fill; the summary list (`.sr-setup-sum`), rows of a state icon, a name and a line; the dashed circle (`.sr-setup-dash`) for not known, arriving or waiting; and one secondary shortcut under a hairline below the step's actions (`.sr-setup-wayout`), the only place a navigation shortcut sits beneath the primary controls. A waiting line names the system and no prompt, and leaves the polite live region once its answer is in. Reuse this register for another guided, full-window sequence; a single decision stays a `ModalDialog`.

## Accessibility commitments
Every app-owned button and href link renders through `components/ui/Button` or
`components/ui/Link`, whose only added behavior is the `tabIndex={0}` default
required by WKWebView; native props, styles, refs, and button type semantics pass
through unchanged. Toggles are `role="switch"`; live counts `aria-live="polite"`; visible focus states;
WCAG resize via in-app Text Size; reduced-motion honored for scrolls. A full-screen
overlay (or any pinned band) needs its own safe-area inset on iPhone, iPad and
Android — it does not inherit the body's, so design it expecting a top inset that the
status bar, Dynamic Island, camera cutout and landscape sensor housing occupy, and
expect any viewport-height cap inside it to be short by exactly that inset. On
Android the inset is a `.sr-android-app` twin of the `.sr-ios-app` rule, same
selectors, reading `var(--sr-inset-X, 0px)` where iOS reads
`env(safe-area-inset-X, 0px)`: the Android WebView reports 0 for `env()`, so the
app injects the system-bar and cutout insets as those variables, while the keyboard
pads the webview's host natively and is never a variable. Where a sticky band can cover a focused control, the
focus guard belongs on the focusable itself, not on its container. A live region belongs
OUTSIDE any `inert`-able disclosure that consumes it; where the collapsing content
IS what would be announced (a legend, a ramp, a table), it carries no live semantics
at all — announcing a whole reference panel on every open serves no one, and the
state change that prompted it is already carried by the control's own `aria-pressed`.

## References
brand.md (founding visual identity, #2D8653, dtgibson.com reference);
`frontend/src/globals.css` (authoritative values); the Multimedia, Breeding
Codes, Species Detail, and Named Birds tabs as pattern exemplars. The app
icon / brand mark is the serif SR with the raven's head in the S on the
brand green; its master artwork (vector trace, full-bleed and rounded
rasters, icns/ico) lives in `pipeline/ebird-cooldown-and-app-icon/
icon-source/` — regenerate every platform icon from it, never from a
derived asset (iOS from the FullBleed sources, flattened opaque; macOS on
the Apple icon grid; the web and website SVGs from the traced master).
In-app, the same raven is the `RavenGlyph` component
(`frontend/src/components/RavenGlyph.tsx`): an inline single-path SVG,
`fill="currentColor"` so the caller colors it with a token (`--sr-accent`
at both sites), square viewBox, a `size` prop driving width and height,
always `aria-hidden` + `focusable="false"` because the wordmark carries
the name. Any surface that wants the raven renders that component — never
a lucide bird, never a second inlined copy of the path. Its master SVG is
committed separately at `frontend/src/assets/snowraven-bird-glyph.svg`;
the archival master keeps its baked hex and `<title>`/`<desc>`, which the
component strips.
Outside the app, the App Store screenshot frames set the app's light
screens as a card on the website's dark green band (`#0c1f17`, lifted to
`#132c20` at the top), the tab's name in white over one muted line, and the
raven in the band's accent `#59d499`: the icon's `#2D8653` reads 2.8:1 on
the band and fails the 3:1 non-text bar. The values live in
`website/tools/compose-appstore.mjs` and the recipe in
`pipeline/app-store-listing-polish/design-refinement.md`.

## Rationale
The green stays grounded and natural, not corporate; restraint is the brand.
Patterns are extracted from shipped, accessibility-audited UI rather than
invented per feature — new features extend these patterns and log deliberate
deviations in their feature `decisions.md`.
