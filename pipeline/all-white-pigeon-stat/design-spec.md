# Design Spec: All-White Pigeon Stat

**Status: APPROVED DESIGN, 2026-11-28.** The user approved the round 3 design ("looks great, lets build it") after three reviews at Stage 4. This document is what is built. The mockup is `pipeline/all-white-pigeon-stat/design.html`, which opens on the approved design; the decisions behind it are D-43 to D-63 in `decisions.md` (D-63 records the approval and what would reverse each locked choice).

It sits inside the established system (`pipeline/design-system.md`). It mints three color tokens and one `.sr-awp-*` class block, and changes no existing pattern.

## Visual Direction

A small, quiet figure with one warm spot. A white pigeon stands in an amber sun with twelve short rays, drawn as an emblem and not as a cartoon, beside a label and a number. The number is the app's accent green inside a faint green hairline, which says that it, and not the pigeon, is the thing to press. That sun is the only new color on either tab. Everything else is the type, spacing and card registers Statistics and Species Detail already use.

## Screens / Views

### Statistics: the last item in Frivolous Lists

- The figure is the final item of the **Frivolous Lists** card: after Rainbow Connection, behind the section's ordinary `Divider`. It mounts inside `components/FrivolousListsSections.tsx`, after `RainbowList`.
- One row (`.sr-awp-fig`): the mark, then a text column (`.sr-awp-fig-text`) holding the label in the section's `SubLabel` register and, on the line under it (`.sr-awp-fig-line`), the pressable number with the one-line explanation beside it.
- Jump-nav: unchanged. The figure lives in an existing section, so it adds no chip.
- At zero the `Divider` and the item are both absent and the card ends with Rainbow Connection, exactly as it does today.

### Species Detail: the figure in the Summary card

- In the page's top card (the one that carries the species name, the scientific name and the Photo / Audio / Video and breeding pills), at the trailing edge on wide screens and on a row of its own under the pills on the phone tier, with a hairline above it there.
- The mark, the label in the page's `StatLabel` register, then the number. No explanatory line here: the view carries it.
- The Summary card's padded block becomes a wrapping flex row (`.sr-sd-summary`) of the existing identity block (`.sr-sd-ident`, its content unchanged) and the figure (`.sr-awp--species`). The view's panel is a sibling after that row, inside the same card.
- At zero (another species, no match, or a filter that leaves none) nothing is rendered and the Summary card is byte-identical to today's (FR-15).

### The view: a panel in the page

- Pressing the number opens a panel directly under the figure. It is **rendered only while open** (so no `inert` is owed), in the shipped "Subspecies and forms" register. On Statistics it is an inset box under the row; on Species Detail it is a full-bleed band at the foot of the Summary card.
- The page is the only thing that scrolls, at every width. No focus trap, no scroll lock, no document listener, nothing added to the entry graph. **Nothing scrolls on the press.**
- **There is one pigeon, and it is in the figure's row.** The panel carries none. The row is the same at rest and after the press: only the number's fill and hairline color change and the chevron turns.
- Head: a count line, then the note, then, only when opened from a Species Detail view with a county or date filter set, the scope sentence.
- Entries: a `ul role="list"`, one `li` per mounted entry, in the shape of the page's existing Comments entries: the date as a `ChecklistLink`, a middle dot, the location through `HotspotLink`, then the whole comment with the matched phrase underlined. Location is shown; time is not.
- Foot: the paging status and **Show next** button while more remain, and **Hide the list** always.
- On Species Detail the county and date controls stay reachable above the open panel, so the list follows them as they change and closes itself if they take the figure to zero (schema 8.4).

### Zero state

Silent on both tabs. With no counted report Statistics draws the Frivolous Lists card exactly as it is today, and a Species Detail view draws nothing about the figure and holds no space for it: no label, no number, no pigeon, no quiet line. Loading, setup and load-error states are untouched; the feature renders only while `fresh && entries.length > 0` (schema 7.4, 8.1).

## Component Usage

| Part | Component | Notes |
|---|---|---|
| The pressable number | `Button` (`components/ui/Button.tsx`) | `type="button"`, class `sr-awp-num sr-touch-target`; `aria-expanded`, `aria-controls` (an index-keyed id from one `useId()`), `aria-label` from the copy module; no roster row needed |
| The chevron in the number | lucide `ChevronDown`, 16 px, stroke 2.6 | `aria-hidden`, class `sr-awp-num-glyph` (sized by its own class, `display: inline-block`) |
| The mark | `AllWhitePigeonMark` | rendered by the figure, in its row; inline SVG, `aria-hidden="true"`, `focusable="false"`, `pointer-events: none` |
| Date and checklist link | `ChecklistLink` | `submissionId={o.submissionId}`, `label={formatDate(o.date) \|\| UNDATED_LABEL}`, `style={{ fontSize: '0.75rem', fontWeight: 600 }}`; a junk id renders plain text (FR-20) |
| Location | `HotspotLink` | `locId`, `name`, `isHotspot={isHotspot(o.locationId)}`, `className="sr-wrap-anywhere"`, `style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)' }}` |
| Show next, Hide the list | `Button` | the shipped `sr-btn-quiet` register as it is, plus `sr-touch-target` |
| The panel | plain markup | `role="region"`, `aria-label` the view heading, `id` the one `aria-controls` names |

No species name is drawn by the feature (the label says "pigeon" as a plain noun, D-28), so `<BirdName>` is not involved and `bird-names.md` gains no `paths` entry.

## Design Tokens Applied

New tokens, declared in both `:root` and `[data-theme="dark"]`:

| Token | Light | Dark | What it draws |
|---|---|---|---|
| `--sr-awp-bird` | `#FFFFFF` | `#FFFFFF` | the pigeon's body, head, bill and legs |
| `--sr-awp-sun` | `#BF5F06` | `#C96A04` | the disc behind the bird, and the bird's wing outline and eye |
| `--sr-awp-ray` | `#D97706` | `#FBBF24` | the twelve rays, and the underline on a matched phrase |

Contrast, computed from these values by WCAG relative luminance (the parse-the-tokens test of schema 14.5 is what holds them):

- **The bird's edge is the disc.** The bird is drawn wholly inside the disc, so it borders nothing else. Bird on disc: 4.33:1 light, 3.79:1 dark (NFR-07's bar is 3:1).
- Disc on `--sr-surface` (where the mark sits on both tabs): 4.33 light, 4.68 dark.
- Rays on `--sr-surface`: 3.19 light, 10.61 dark. Rays are reinforcement, not the bird's edge.
- Matched-phrase underline on `--sr-surface-faint` (the panel): 3.05 light, 10.18 dark; the phrase's weight carries the mark as well.
- No text is painted on any of the three, so no on-fill text pair is minted. `--sr-plan-sun` is not reused: its dark value gives a white bird about 1.4:1.

Existing tokens used: `--sr-accent` (the number, its chevron, the scope sentence, links), `--sr-accent-border` (the number's resting hairline), `--sr-accent-border-strong` (its hairline while open), `--sr-accent-bg` (the number's hover and open fill), `--sr-surface` (the number's resting fill), `--sr-surface-faint` (the panel), `--sr-border` (the panel's edge), `--sr-border-subtle` (hairlines inside the panel and above the phone-tier figure), `--sr-text`, `--sr-text-muted`, `--sr-gray-300` (the middle dot).

The number's hairline is reinforcement, not what identifies the control: the digits and the chevron do that at the accent's text contrast. Its job is to say which of the two things in the row takes the press.

### The class block

As it joins `globals.css` (values are the approved ones; phone declarations go INSIDE the established 640px tier, never in a new block ahead of it):

```css
.sr-awp-fig { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; min-width: 0; }
.sr-awp-fig-text { min-width: 0; flex: 1 1 11rem; }
.sr-awp-label { margin: 0 0 6px; }
.sr-awp-fig-line { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; }
.sr-awp-about { font-size: 0.75rem; line-height: 1.5; color: var(--sr-text-muted); flex: 1 1 16rem; min-width: 0; margin: 0; }
.sr-awp-num {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 2px 10px; border: 1.5px solid var(--sr-accent-border); border-radius: 8px;
  background: var(--sr-surface); color: var(--sr-accent); cursor: pointer;
  font-family: inherit; font-size: 1.75rem; font-weight: 700; letter-spacing: -0.02em; line-height: 1.15;
  font-variant-numeric: tabular-nums;
  transition: background-color 140ms ease-out, border-color 140ms ease-out;
}
.sr-awp-num-glyph { display: inline-block; flex: none; transition: transform 200ms ease-out; }
@media (hover: hover) {
  .sr-awp-num:where(:not(:disabled):not([aria-disabled="true"])):hover { background: var(--sr-accent-bg); }
}
.sr-awp-num[aria-expanded="true"] { background: var(--sr-accent-bg); border-color: var(--sr-accent-border-strong); }
.sr-awp-num[aria-expanded="true"] .sr-awp-num-glyph { transform: rotate(180deg); }

.sr-sd-summary { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; padding: 20px 22px 18px; }
.sr-sd-ident { flex: 1 1 18rem; min-width: 0; }
.sr-awp--species { flex: 0 1 auto; min-width: 0; }
.sr-awp--species .sr-awp-num { font-size: 1.5rem; }

.sr-awp-mark { display: inline-block; flex: none; width: min(3.25rem, 72px); height: min(3.25rem, 72px); overflow: visible; pointer-events: none; }
.sr-awp-mark--md { width: min(3rem, 64px); height: min(3rem, 64px); }
.sr-awp-rays { stroke: var(--sr-awp-ray); stroke-width: 2; stroke-linecap: round; fill: none; transform-origin: 32px 32px; }
.sr-awp-sun { fill: var(--sr-awp-sun); transform-origin: 32px 32px; }
.sr-awp-bird { transform-origin: 34px 46px; }
.sr-awp-body { fill: var(--sr-awp-bird); }
.sr-awp-eye { fill: var(--sr-awp-sun); }
.sr-awp-wing { fill: none; stroke: var(--sr-awp-sun); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.sr-awp-feet { fill: none; stroke: var(--sr-awp-bird); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }

.sr-awp-panel {
  margin-top: 12px; border: 1px solid var(--sr-border); border-radius: 10px;
  background: var(--sr-surface-faint); overflow: hidden;
  transform-origin: top left; animation: sr-awp-open 200ms ease-out;
}
.sr-awp-panel--bleed { margin-top: 0; border-width: 1px 0 0; border-radius: 0; }
.sr-awp-panel-head { padding: 12px 16px 10px; border-bottom: 1px solid var(--sr-border-subtle); }
.sr-awp-count { font-size: 0.8125rem; font-weight: 600; color: var(--sr-text); margin: 0; }
.sr-awp-note { font-size: 0.75rem; line-height: 1.5; color: var(--sr-text-muted); margin: 2px 0 0; }
.sr-awp-scope { font-size: 0.75rem; line-height: 1.5; color: var(--sr-accent); font-weight: 500; margin: 4px 0 0; }
.sr-awp-entry { padding: 13px 16px; border-bottom: 1px solid var(--sr-border-subtle); }
.sr-awp-entry:last-child { border-bottom: 0; }
.sr-awp-meta { display: flex; align-items: center; gap: 2px 6px; margin-bottom: 5px; flex-wrap: wrap; font-size: 0.75rem; }
.sr-awp-dot { color: var(--sr-gray-300); }
.sr-awp-comment { font-size: 0.84375rem; line-height: 1.55; color: var(--sr-text); max-width: 78ch; }
.sr-awp-hit { background: none; color: inherit; font-weight: 650; text-decoration: underline; text-decoration-color: var(--sr-awp-ray); text-decoration-thickness: 2px; text-underline-offset: 3px; }
.sr-awp-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 16px 12px; border-top: 1px solid var(--sr-border-subtle); }
.sr-awp-foot-status { font-size: 0.75rem; color: var(--sr-text-muted); margin-right: auto; }

/* inside the established 640px tier */
.sr-awp-num { min-height: 2.75rem; min-width: 2.75rem; }
.sr-awp--species { flex: 1 1 100%; padding-top: 14px; border-top: 1px solid var(--sr-border-subtle); }
.sr-sd-summary { padding: 20px 14px 18px; }
.sr-awp-panel-head, .sr-awp-entry, .sr-awp-foot { padding-left: 12px; padding-right: 12px; }
```

Sizes and breakpoints, stated once:

- **Mark:** `min(3.25rem, 72px)` square on Statistics (52 px at the default text size), `min(3rem, 64px)` on Species Detail (48 px). Fixed box; it grows with the text size up to its cap.
- **Number:** 1.75rem / 700 on Statistics, 1.5rem / 700 on Species Detail; on the phone tier at least 2.75rem by 2.75rem.
- **Label:** the host's own label register, unchanged: `SubLabel` on Statistics (0.6875rem / 600, uppercase, 0.06em), `StatLabel` on Species Detail (0.6875rem / 600, uppercase, 0.07em), each with the bottom margin above.
- **Wraps, by content and not by breakpoint:** the text column drops under the mark where it cannot keep 11rem beside it; the explanatory line drops under the number where it cannot keep 16rem; on Species Detail the figure drops under the identity block where that block cannot keep 18rem.
- **The one breakpoint is the established 640px phone tier:** the touch target, the Species Detail figure on its own full-width row with a hairline above, and 12px panel gutters.
- The foot buttons are the shipped `sr-btn-quiet` (32px tall, 0.75rem) with `sr-touch-target` raising them to 2.75rem on the phone tier. The mockup drew their type one pixel larger; the shipped register governs.

## Interaction Notes

- **The number.** A real button. Enter and Space toggle the view. Its accessible name comes from `numberAccessibleName(n, open)` and flips with the state; `aria-expanded` follows; `aria-controls` names the panel's id. Focus stays on the number when the panel opens.
- **The pigeon takes no press.** It is decorative, `aria-hidden`, not focusable and `pointer-events: none`.
- **Nothing moves on the press.** The row's box, the pigeon's box and the number's box are identical before and after the press, and the page does not scroll. Measured in the mockup on 24 legs (both tabs; Desktop, Phone 390, and Phone 320 at 200% text; both themes; Chromium and WebKit).
- **Open and close** follow schema 8.4: `open = pressed && visible`, with `pressed` cleared during render when `open` is false.
  - The user closes it by pressing the number again or by **Hide the list**; from the foot button, focus returns to the number.
  - A filter, species or Show subspecies change that leaves the figure above zero keeps the panel open on the new entries; one that takes it to zero unmounts figure and panel together.
  - **Close on file change:** when the files epoch moves, `fresh` is false in that render, so the figure and the panel are gone at once and the view does not reopen when the reload lands (D-37, D-42). The number is unmounting, so a layout effect that finds `document.activeElement` on `<body>` after such a close sends focus to `<main id="sr-main">` and reads it back; focus is never left on `<body>` (FR-25).
- **Paging foot.** `pageList(entries, shown)` from `lib/pageList.ts`: 100 mounted, 100 more per press, no "Show all"; `shown` resets to 100 each time the view opens.
  - While more remain: the status text at the leading edge, then **Show next {n}** (n is 100 or the remainder), then **Hide the list**.
  - When none remain: **Hide the list** alone, at the trailing edge.
  - After **Show next**, focus stays on that button while it still exists; when the last page lands and the button is gone, focus moves to the first newly shown entry's date link, so it is never dropped.
  - The count line always states the whole figure.
- **The matched phrase.** The rule reports every surviving candidate as a `[start, end)` range in UTF-16 code units over the comment as read (Family A: the strengthener through `white`; Family B: the word; Family C: `white` through the bird word), and no longer returns at the first survivor. The view renders the comment by slicing the plain string at those indices into alternating text nodes and `<mark className="sr-awp-hit">` elements whose only child is a text node. Ranges are taken in ascending order, clamped to the string's length, and one that overlaps the previous is skipped. No markup is ever built from comment content, nothing is parsed or decoded, and no `dangerouslySetInnerHTML` is used. A phrase that begins past the 4,096 clamp is not marked; the comment is still drawn whole. The mark is weight plus underline, never color alone.
- **Ids.** React keys and any DOM id or ARIA reference are an index under one `useId()` prefix, never a date, a submission id or comment text.
- **Reserved space.** The mark's box is fixed, so neither its arrival with the figure nor its play shifts layout.

## Motion Spec

The mark's still frame is its base style. Every keyframe set animates from other values to the base, so with no animation the finished drawing is what shows.

```css
.sr-awp-mark--play .sr-awp-sun  { animation: sr-awp-sun 520ms cubic-bezier(0.2, 0, 0, 1) 1 backwards; }
.sr-awp-mark--play .sr-awp-rays { animation: sr-awp-rays 2400ms cubic-bezier(0.16, 1, 0.3, 1) 200ms 1 backwards; }
.sr-awp-mark--play .sr-awp-bird { animation: sr-awp-land 560ms cubic-bezier(0.2, 0, 0, 1) 420ms 1 backwards; }
.sr-awp-mark--play .sr-awp-head { animation: sr-awp-bob 900ms cubic-bezier(0.3, 0, 0.3, 1) 1250ms 1; }
@keyframes sr-awp-sun  { from { opacity: 0; transform: scale(0.55); } }
@keyframes sr-awp-rays { from { opacity: 0; transform: rotate(-75deg) scale(0.7); } 30% { opacity: 1; } }
@keyframes sr-awp-land { from { opacity: 0; transform: translate(-3px, -6px) rotate(-9deg); } }
@keyframes sr-awp-bob  { 0%, 50%, 100% { transform: none; } 25%, 75% { transform: translate(1.5px, 0.5px); } }
@keyframes sr-awp-open { from { opacity: 0; transform: translateY(-4px) scale(0.985); } }

@media (prefers-reduced-motion: reduce) {
  .sr-awp-mark *, .sr-awp-panel { animation: none !important; }
  .sr-awp-num-glyph { transition: none; }
}
```

- The mark, sun disc: `cubic-bezier(0.2, 0, 0, 1)`, 520 ms, origin the disc's center, reduced motion none, CSS.
- The mark, rays: `cubic-bezier(0.16, 1, 0.3, 1)`, 2400 ms after 200 ms, origin the disc's center, reduced motion none, CSS.
- The mark, bird lands: `cubic-bezier(0.2, 0, 0, 1)`, 560 ms after 420 ms, origin its feet, reduced motion none, CSS. The bird moves as one piece; its wing stays folded.
- The mark, head nods twice: `cubic-bezier(0.3, 0, 0.3, 1)`, 900 ms after 1250 ms, reduced motion none, CSS.
- Panel open: ease-out, 200 ms, origin top left (the number), reduced motion none, CSS.
- Chevron: ease-out, 200 ms, rotates 180 degrees about its center on open, reduced motion no transition, CSS.
- Number fill and hairline: ease-out, 140 ms, background and border color, reduced motion the global rule, CSS.

Rules that go with it:

- **One finite play, 2.6 s end to end** (the bar is 5 s): `animation-iteration-count: 1`, `transform` and `opacity` only. Opacity moves once on every part, from clear to solid, so nothing alternates between light and dark; the nod is a movement, not a change of brightness.
- **What starts a play** is adding `.sr-awp-mark--play` to the mark; the component removes it on the rays' `animationend` (component state, no timer). Two things add it:
  1. **The figure comes into view, once per mount of the figure.** One `IntersectionObserver` on the mark, created when the figure mounts, disconnected the first time it reports the mark intersecting and on unmount. A mark in a hidden tab (`display: none`) never intersects, so this is tied to the tab showing by construction, and it installs no scroll listener. A figure that mounts already in view (the Rock Pigeon view) plays at once. A figure that leaves at zero and returns is a new mount.
  2. **Each press of the number that opens the view.** Never a press that closes it.
- **What never starts a play:** returning to the tab, scrolling, a filter change that leaves the figure showing, paging, closing.
- A play cut short by leaving the tab runs once from its start on return, because `animationend` never fired; that is CSS's own behavior for a hidden tab and is within FR-27.
- **Reduced motion:** the feature's own block sets `animation: none` on every part (the global rule only shortens durations and leaves delays in force), and the component does not add the class or create the observer when `prefers-reduced-motion: reduce` matches. The pigeon does not move and shows the still frame; the panel appears without its pop-in.
- Nothing above the Chromium 111 floor: no CSS nesting, `@starting-style`, `animation-timeline`, `linear()` or `light-dark()`. `transform-origin` on the SVG parts is in viewBox units, the same in Chromium and WebKit; the frames were captured identical in both.
- The mockup's observer uses a threshold of 0.9 against its own scroller. In the app the root is the viewport, and on phones the bottom bar covers part of it; the Engineer sets the threshold and any bottom margin so a play starts only when the mark is clear of the bar, and records the values.

## Content Notes

Every string below lives in `lib/allWhitePigeonCopy.ts` as a constant or a builder. All say reports and describes, never birds or seen (FR-28). No em dash, American spelling. `{n}`, `{shown}` and `{total}` are formatted with thousands separators.

| Constant or builder | Text |
|---|---|
| `LABEL` (both tabs) | All-white pigeon reports |
| `ABOUT` (Statistics only) | Reports where your species comment describes an all-white pigeon. |
| `numberAccessibleName(n, false)` | {n} all-white pigeon reports, show them <br>At one: 1 all-white pigeon report, show it |
| `numberAccessibleName(n, true)` | {n} all-white pigeon reports, hide them <br>At one: 1 all-white pigeon report, hide it |
| `VIEW_HEADING` (the panel's `aria-label`) | All-white pigeon reports |
| `entryCountText(n)` | {n} reports, newest first <br>At one: 1 report |
| `VIEW_NOTE` | Counted from your species comments. A report counts once, however many birds it describes. |
| `SCOPE_SENTENCE` (filtered Species Detail only) | Following this page's county and date filters. |
| `shownStatus(shown, total)` | {shown} of {total} shown |
| `showNextLabel(n)` | Show next {n} |
| `HIDE_LABEL` | Hide the list |
| `UNDATED_LABEL` | Date not recorded |

The visible text of the number button is the formatted number alone; its name leads with that number (WCAG 2.5.3). The panel does not repeat the label as a visible heading, because the label sits directly above it. The checklist and hotspot links keep their shared accessible-name formulas.

No README, website, App Store or What's New copy is proposed by this design.

## The mark

A 64 by 64 viewBox; the bird stands in profile facing right. Static markup, as `AllWhitePigeonMark` renders it (the size class is `sr-awp-mark` alone on Statistics and `sr-awp-mark sr-awp-mark--md` on Species Detail):

```html
<svg class="sr-awp-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <g class="sr-awp-rays">
    <line x1="54.02" y1="37.90" x2="60.98" y2="39.76"/><line x1="48.12" y1="48.12" x2="50.95" y2="50.95"/>
    <line x1="37.90" y1="54.02" x2="39.76" y2="60.98"/><line x1="26.10" y1="54.02" x2="25.06" y2="57.89"/>
    <line x1="15.88" y1="48.12" x2="10.79" y2="53.21"/><line x1="9.98" y1="37.90" x2="6.11" y2="38.94"/>
    <line x1="9.98" y1="26.10" x2="3.02" y2="24.24"/><line x1="15.88" y1="15.88" x2="13.05" y2="13.05"/>
    <line x1="26.10" y1="9.98" x2="24.24" y2="3.02"/><line x1="37.90" y1="9.98" x2="38.94" y2="6.11"/>
    <line x1="48.12" y1="15.88" x2="53.21" y2="10.79"/><line x1="54.02" y1="26.10" x2="57.89" y2="25.06"/>
  </g>
  <circle class="sr-awp-sun" cx="32" cy="32" r="19"/>
  <g class="sr-awp-bird">
    <path class="sr-awp-feet" d="M32.2 43.4V46.6H34.5M36.7 43V46.6H39"/>
    <path class="sr-awp-body" d="M36.6 24.2C34.8 27.4 30.6 28.2 26.8 30.2C23 32.2 20 35.6 16.4 40.4L18.8 43.2C21.6 42 24.4 42 27.2 42.8C31.4 44.4 37 43.8 40.6 40.8C44.6 37.4 46 32 43.8 27.4C43.2 25.8 42.8 24.8 42.6 23.6Z"/>
    <path class="sr-awp-wing" d="M19.6 39.8C24.8 35.8 29.4 32.5 33.6 31.4C37.6 30.4 40.4 32.6 39 35.4C37.2 38.9 29.4 40.7 19.6 39.8Z"/>
    <g class="sr-awp-head">
      <circle class="sr-awp-body" cx="39.8" cy="22.2" r="4.3"/>
      <path class="sr-awp-body" d="M43.5 20.8L47 22.8L43.5 24.1Z"/>
      <circle class="sr-awp-eye" cx="41" cy="21.4" r="0.95"/>
    </g>
  </g>
</svg>
```

- **Rays:** twelve round-capped lines from radius 22.8, alternately to 30 and 26.8, the set turned 15 degrees.
- **Wing:** a closed teardrop outline in the disc's color. Its rounded leading edge sits at the shoulder, behind the breast; its point trails back over the rump toward the tail, away from the head. If the bird is ever mirrored the wing mirrors with it.
- **Head:** its own group so it can nod; body and head share one fill with no outline, so their overlap shows no seam.
- **The margin that makes the disc the edge:** at rest every point of the bird is at least 1.3 units inside the disc's edge (the tail tip is nearest). Keep it if the drawing is touched.

## Considered and not chosen

- A dialog (a widened `ModalDialog`) for the list: needs a scroll lock and a tab-showing read on the entry graph, and its heading crowds the list at large text. Still switchable in the mockup for reference.
- The pigeon playing on press only, with no play on coming into view.
- The pigeon hidden until the press, arriving at the head of the list (built in round 2, reversed by the user in round 3).
- A scroll on the press to bring the list or the pigeon into view: it moves the number from under the finger.
- Leading the Frivolous Lists section, and a fifth Highlights & Records tile, as the Statistics placement.
- The Sightings grid as the Species Detail placement: Sightings shares a row with Media, so the list could not open under the number.
- The comment drawn plain, with no matched phrase marked.
- A bare green number with no hairline.
- A quiet line on Statistics at zero.
- The time in each entry.
- A second pigeon at the head of the view, a dark outline on the bird, and an open-hook wing.

## Owed against the built app

None of these was or could be settled in the mockup. Each is looked at in the built app, and what it finds comes back to The Designer before the deploy gate.

1. **The Inter reading.** Every mockup measurement was taken in SF; Inter does not resolve on this Mac. Text and overflow readings are taken in Inter served through `SR_VERIFY_FACE_DIR`, and again in SF, each naming its face (`.claude/rules/testing.md`, v1.0.77).
2. **The 11rem wrap threshold, in the real containers.** It came from the mockup's containers. Re-measure the figure's row in the Frivolous Lists card and in the Summary card, in both engines, at 320 px and 200% text, and with a classic scrollbar; move the threshold if the real container asks for it. The 16rem and 18rem bases are re-measured with it.
3. **The list opening below the fold on Statistics at 320 px and 200% text.** Known and accepted: with the figure last on the page and no scroll on the press, the mockup showed 76 px of the panel at the desktop width and 63 px at Phone 390 (the count line in view), and none of it at Phone 320 with 200% text, where the list starts under the bottom bar. To be looked at live before the ship, with the user deciding whether it stays as it is.
4. **The wing's legibility at 1x.** At 52 px on a 1x screen the wing is a loop about 17 px long drawn about one pixel wide; its taper toward the tail is visible but fine. Look at it at real size on a 1x display in both themes, and at the 48 px Species Detail size.
5. **A screen reader pass.** Accessible names were read from the DOM only. With VoiceOver: the number's name and expanded state on both tabs, the panel's region name, the list's item count, the date link's name, how the marked phrase is read inside a comment, and that the pigeon is not announced.
6. **The in-view trigger in the app.** That a play starts only when the mark is clear of the phone's bottom bar, never on a hidden tab, and once per mount; that returning to the tab shows the still frame.
7. **Contrast in built-app screenshots** of both themes, beside the token test (QA-28).
8. **Published pictures.** Whether any App Store, website or F-Droid picture draws the foot of Frivolous Lists or a Rock Pigeon Summary card with a counted report (D-53).
