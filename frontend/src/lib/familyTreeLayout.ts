// The Family Tree diagram's layout (family-rollups-and-tree schema 11.3, 11.4
// and 11.6; design-spec 9). Pure: no DOM and no React, so every length, every
// mounted count and every keyboard move is a function of numbers a test can
// hand in.
//
// THE MODEL OF THE PICTURE. The tree runs left to right with one leaf axis.
// Zoom is one number, `k`, the pixels one leaf slot gets; a node's span on the
// leaf axis is its slots times `k`. Nothing is ever scaled: a zoom step is a
// new `k`, new positions and a new plane size, and every label stays real text
// at the body size (11.1; ui.md v0.5.64's reason). Pan is the box's own native
// scrolling, so the view is `k` plus a scroll offset, held across a relayout as
// a fraction of full zoom and the node at the top of the box (11.3).
//
// TWO FORMS of one tree, chosen by the box's own width (`formFor`): columns, a
// column per level, at 54rem and over; the outline, indented, below it, where
// an open branch takes a slot of its own above its children.
//
// THE FLOOR (family-tree-unseen-branches design-spec 9, D-112). The tree is
// never drawn smaller than one readable line per row: `k` is held in
// [`line`, `kMax`] by `clampK`, and every function here that yields a pitch
// goes through it (`kOf` for a kept view, `zoomTo`, `fitPlan`, `focusPlacement`,
// `stillView`, `viewOf`). There is no fit pitch and no at-fit state. At a line
// or more every drawn node has room for its name, so nothing is folded: the
// cull returns one named mark per drawn node in its window and nothing else.
// The whole tree at a glance comes from closing levels (`fitPlan`), never from
// shrinking rows.
//
// THE MOUNTED BOUND is a clamp inside `cullTree`, not a property of the data
// (NFR-04). The window is the box plus a margin above and below it; a pass
// that would mount more than DIAGRAM_MOUNTED_MAX marks is run again with the
// margin narrowed (WINDOW_MARGINS, down to none), which removes only rows
// outside the box. Only if the marks inside the box alone outnumber the cap is
// the list cut at it, with the active node and its lineage kept. A STATED
// LIMIT, accepted (D-112): that cut is the one place a row inside the box can
// go unmounted, and it starts past the windows the app is given. Where it
// starts, at one line per row and 100% text, read over the whole plane in
// 500 px steps (`familyTreeLayout.test.ts` pins each figure):
//   - every species open (a figure of the bundled taxonomy, not a bound on a
//     file): a box over 7,500 px tall in the columns form, and over 13,000 px
//     in the outline, where a row is one mark;
//   - the list built to reach it soonest, one species from each family, so
//     nearly every row brings a genus and a family label with it: a box over
//     3,000 px in the columns form (13,000 px in the outline). A file cannot
//     do worse, because orders, families and genera come from the bundled
//     asset and a name it does not hold is not placed on the tree; names that
//     differ only by case add rows to one genus, a mark each.
// Each figure scales with the text size, since a row is a rem figure.
//
// WHAT THE CLAMP BOUNDS IS WHAT IS MOUNTED, NEVER THE WALK (security review
// L-1 of the always-readable build). The walk tests each child of an open
// node it visits against the window, so a pass costs one test for every row
// under the open branches it reaches, and that follows the FILE, not the
// asset: names that differ only by case are rows of one genus, so a file of a
// million such names is a million tests a pass, and up to four passes when
// the margin is trimmed. It is linear in the rows the file yields, with no
// scan nested in it (`cullWork` counts the tests, and `familyTreeLayout.test.ts`
// holds the count at N and 2N rows): about 15 ms a cull at a million case
// variants by the review's reading, 17 to 18 ms on the dev Mac. A cull runs
// on each frame that moves the window.
//
// Expansion is three Sets of ASSET indices (orders, families, genera), keyed on
// nothing from a user file, so it survives a taxon leaving the model and coming
// back (FR-58).
//
// SHOW THE REST OF THE TREE (family-tree-unseen-branches schema 7). The drawn
// tree carries one set-back flag per node (an off-list species, or a branch
// with nothing on the list beneath it, read through `isEmptyBranch`). The
// arrival opens only branches that are not set back, so the option's arrival
// opens exactly what the option-off arrival opens. With the option off every
// flag is 0.

import type { FamilyIndex } from './familyTreeAsset'
import { isEmptyBranch, type FamilyModel, type SpeciesLeaf } from './familyTreeModel'

export type TreeLevel = 0 | 1 | 2 | 3
export type Form = 'columns' | 'outline'

/** Columns from this many rem of box width, the outline below it (Open Question 9). */
export const COLUMNS_MIN_REM = 54
/** The most marks (tree items) one pass may mount (NFR-04). */
export const DIAGRAM_MOUNTED_MAX = 600
/** The window's margin above and below the box, as shares of the box's height:
 *  the first is the ordinary one, and a pass over the cap is run again with
 *  the next, down to no margin at all. */
export const WINDOW_MARGINS: readonly number[] = [0.5, 0.25, 0.125, 0]
/** Zoom in and Zoom out step by this factor (design-spec 9.5). */
export const ZOOM_STEP = 1.5
/** A zoom within 6% of either end snaps to it. */
const SNAP = 1.06

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

// -- The drawn tree ----------------------------------------------------------------

/** A node's identity in the asset, the same in either form and after any filter. */
export function nodeKey(level: TreeLevel, ref: number): number {
  return ref * 4 + level
}

export interface DrawnTree {
  readonly size: number
  /** 0 order, 1 family, 2 genus, 3 species. */
  readonly level: Uint8Array
  /** The order, family or genus index in the asset, or the species' sequence. */
  readonly ref: Int32Array
  /** -1 for an order. */
  readonly parent: Int32Array
  /** Preorder: a node's subtree is [i, end[i]). */
  readonly end: Int32Array
  readonly childCount: Int32Array
  /** 1-based place among its siblings (aria-posinset). */
  readonly posInSet: Int32Array
  /** Species seen (orders, families, genera) and world species (orders, families). */
  readonly seen: Int32Array
  readonly world: Int32Array
  readonly leaves: readonly (SpeciesLeaf | null)[]
  readonly orderNodes: Int32Array
  readonly byKey: ReadonlyMap<number, number>
  /** 1 for an off-list species and for a branch with nothing on the list (FR-13). */
  readonly off: Uint8Array
  /** The model was built with the option on. */
  readonly offList: boolean
}

/** The model as an indexed preorder array; once per model (QA-52). */
export function buildDrawnTree(model: FamilyModel): DrawnTree {
  const level: number[] = []
  const ref: number[] = []
  const parent: number[] = []
  const end: number[] = []
  const childCount: number[] = []
  const pos: number[] = []
  const seen: number[] = []
  const world: number[] = []
  const leaves: (SpeciesLeaf | null)[] = []
  const orderNodes: number[] = []
  const byKey = new Map<number, number>()
  const off: number[] = []
  const add = (lv: TreeLevel, r: number, p: number, place: number, kids: number, s: number, w: number, leaf: SpeciesLeaf | null, flag: boolean) => {
    const i = level.length
    level.push(lv); ref.push(r); parent.push(p); end.push(i + 1); childCount.push(kids); pos.push(place)
    seen.push(s); world.push(w); leaves.push(leaf)
    off.push(flag ? 1 : 0)
    byKey.set(nodeKey(lv, r), i)
    return i
  }
  model.orders.forEach((o, oi) => {
    const on = add(0, o.order, -1, oi + 1, o.families.length, o.seen, o.world, null, isEmptyBranch(o))
    orderNodes.push(on)
    o.families.forEach((f, fi) => {
      const fn = add(1, f.family, on, fi + 1, f.genera.length, f.seen, f.world, null, isEmptyBranch(f))
      f.genera.forEach((g, gi) => {
        const gn = add(2, g.genus, fn, gi + 1, g.species.length, g.seen, 0, null, isEmptyBranch(g))
        g.species.forEach((s, si) => { add(3, s.seq, gn, si + 1, 0, 0, 0, s, s.off === true) })
        end[gn] = level.length
      })
      end[fn] = level.length
    })
    end[on] = level.length
  })
  return {
    size: level.length,
    level: Uint8Array.from(level),
    ref: Int32Array.from(ref),
    parent: Int32Array.from(parent),
    end: Int32Array.from(end),
    childCount: Int32Array.from(childCount),
    posInSet: Int32Array.from(pos),
    seen: Int32Array.from(seen),
    world: Int32Array.from(world),
    leaves,
    orderNodes: Int32Array.from(orderNodes),
    byKey,
    off: Uint8Array.from(off),
    offList: model.offList === true,
  }
}

/** The children of node i, in order. */
export function childrenOf(tree: DrawnTree, i: number): number[] {
  const out: number[] = []
  for (let j = i + 1; j < tree.end[i]; j = tree.end[j]) out.push(j)
  return out
}

/** The setsize of node i (aria-setsize). */
export function setSizeOf(tree: DrawnTree, i: number): number {
  const p = tree.parent[i]
  return p < 0 ? tree.orderNodes.length : tree.childCount[p]
}

// -- Expansion ---------------------------------------------------------------------

export interface Expansion {
  readonly orders: ReadonlySet<number>
  readonly families: ReadonlySet<number>
  readonly genera: ReadonlySet<number>
}
export const NO_EXPANSION: Expansion = { orders: new Set(), families: new Set(), genera: new Set() }

function setFor(exp: Expansion, lv: number): ReadonlySet<number> {
  return lv === 0 ? exp.orders : lv === 1 ? exp.families : exp.genera
}

export function isOpen(tree: DrawnTree, exp: Expansion, i: number): boolean {
  const lv = tree.level[i]
  return lv < 3 && tree.childCount[i] > 0 && setFor(exp, lv).has(tree.ref[i])
}

function withSets(exp: Expansion, edit: (sets: [Set<number>, Set<number>, Set<number>]) => void): Expansion {
  const sets: [Set<number>, Set<number>, Set<number>] = [new Set(exp.orders), new Set(exp.families), new Set(exp.genera)]
  edit(sets)
  return { orders: sets[0], families: sets[1], genera: sets[2] }
}

/** Node i opened or closed. */
export function toggled(tree: DrawnTree, exp: Expansion, i: number): Expansion {
  const lv = tree.level[i]
  if (lv === 3) return exp
  return withSets(exp, s => { const set = s[lv]; if (set.has(tree.ref[i])) set.delete(tree.ref[i]); else set.add(tree.ref[i]) })
}

/** Every ancestor of node i open (a find reveal). */
export function withAncestorsOpen(tree: DrawnTree, exp: Expansion, i: number): Expansion {
  return withSets(exp, s => { for (let p = tree.parent[i]; p >= 0; p = tree.parent[p]) s[tree.level[p]].add(tree.ref[p]) })
}

/** The node a selection rests on once its own row is gone: itself while it has
 *  a row, else the nearest ancestor that has one (the closed branch that holds
 *  it), or -1 where no ancestor is drawn. At most three steps.
 *
 *  THE SELECTION ALWAYS HAS A ROW (D-114). Fit, the zero key, Collapse all, a
 *  press on an ancestor's arrow and a change of model can each close a level
 *  over the selected node. The diagram passes its selection through this at
 *  one place, where the rows are laid out, so the selection moves to the branch
 *  still shown, as a tree's selection does when its branch is closed, and the
 *  panel, Focus, Expand, the parent links and every key act on a drawn node. */
export function drawnAncestor(tree: DrawnTree, slots: Slots, i: number): number {
  let n = i
  while (n >= 0 && slots.first[n] < 0) n = tree.parent[n]
  return n
}

/** Every branch of the model open. */
export function fullExpansion(tree: DrawnTree): Expansion {
  return withSets(NO_EXPANSION, s => { for (let i = 0; i < tree.size; i++) if (tree.level[i] < 3) s[tree.level[i]].add(tree.ref[i]) })
}

/** The tree opened to a level (design-spec 9.2): 0 orders, 1 families, 2 genera,
 *  3 species. Every branch above the level is open and every branch at it is
 *  closed, a set-back branch on the same terms as any. */
export function levelExpansion(tree: DrawnTree, depth: TreeLevel): Expansion {
  return withSets(NO_EXPANSION, s => { for (let i = 0; i < tree.size; i++) if (tree.level[i] < depth) s[tree.level[i]].add(tree.ref[i]) })
}

/** The arrival state (design-spec 9.6): columns, every branch open; the outline, orders open to families.
 *  A branch with nothing on the list arrives closed (FR-16, D-45), so with the
 *  option on the arrival opens exactly what the option-off arrival opens. */
export function arrivalExpansion(tree: DrawnTree, form: Form): Expansion {
  if (form === 'columns') return withSets(NO_EXPANSION, s => { for (let i = 0; i < tree.size; i++) if (tree.level[i] < 3 && tree.off[i] === 0) s[tree.level[i]].add(tree.ref[i]) })
  return withSets(NO_EXPANSION, s => { for (const o of tree.orderNodes) if (tree.off[o] === 0) s[0].add(tree.ref[o]) })
}

// -- Slots ---------------------------------------------------------------------------

export interface Slots {
  readonly outline: boolean
  /** A node's first slot, or -1 when it is not drawn. */
  readonly first: Int32Array
  readonly count: Int32Array
  readonly total: number
  /** The node that owns each slot. */
  readonly slotNode: Int32Array
  /** The drawn nodes, in reading order. */
  readonly drawn: Int32Array
}

/** A collapsed node is one slot; an open node's slots are its children's, plus
 *  its own row in the outline (schema 11.3). O(drawn nodes). */
export function assignSlots(tree: DrawnTree, exp: Expansion, form: Form): Slots {
  const outline = form === 'outline'
  const first = new Int32Array(tree.size).fill(-1)
  const count = new Int32Array(tree.size)
  const slotNode: number[] = []
  const drawn: number[] = []
  const walk = (i: number) => {
    drawn.push(i)
    first[i] = slotNode.length
    if (isOpen(tree, exp, i)) {
      if (outline) slotNode.push(i)
      for (let j = i + 1; j < tree.end[i]; j = tree.end[j]) walk(j)
    } else slotNode.push(i)
    count[i] = slotNode.length - first[i]
  }
  for (const o of tree.orderNodes) walk(o)
  return { outline, first, count, total: slotNode.length, slotNode: Int32Array.from(slotNode), drawn: Int32Array.from(drawn) }
}

// -- Metrics -------------------------------------------------------------------------

export interface Metrics {
  readonly rem: number
  readonly boxW: number
  readonly boxH: number
  readonly form: Form
  readonly outline: boolean
  /** Names is Both: full zoom gives every leaf two lines. */
  readonly both: boolean
  /** The least extent for a label of one line: the pitch's floor (design-spec 9.1). */
  readonly line: number
  /** The room a label needs to take its second line. */
  readonly twoLine: number
  /** The pitch of one leaf at full zoom. */
  readonly kMax: number
  readonly headH: number
  readonly padTop: number
  readonly padBot: number
  readonly padX: number
  readonly linkW: number
  readonly indentW: number
  readonly planeW: number
  /** The four column starts (columns form). */
  readonly xs: readonly [number, number, number, number]
}

export function formFor(boxW: number, rem: number): Form {
  return boxW >= COLUMNS_MIN_REM * rem ? 'columns' : 'outline'
}

/** The full-zoom pitch in rem (schema 11.3's table). */
export function kMaxRem(form: Form, both: boolean, stillTier: boolean): number {
  if (form === 'outline') return both ? (stillTier ? 2.75 : 2.5) : (stillTier ? 2.125 : 1.75)
  return both ? (stillTier ? 2.5 : 2.25) : (stillTier ? 1.875 : 1.625)
}

export interface MetricsInput {
  readonly rem: number
  readonly boxW: number
  readonly boxH: number
  readonly both: boolean
  readonly stillTier: boolean
  /** The still (design-spec 10.1): it cannot be panned, so its plane is the box. */
  readonly still?: boolean
}

/** Every length in pixels from the root font size, so it follows the in-app text scale. */
export function metricsFor({ rem, boxW, boxH, both, stillTier, still = false }: MetricsInput): Metrics {
  const form = formFor(boxW, rem)
  const outline = form === 'outline'
  const padX = 0.75 * rem
  // The outline's 17rem least width is for a box that pans sideways; in the
  // still, which cannot, the plane is exactly the box, so a name ends in an
  // ellipsis inside it and its figure stays whole (D-73(c)).
  const planeW = outline ? (still ? boxW : Math.max(boxW, 17 * rem)) : Math.max(boxW, COLUMNS_MIN_REM * rem)
  const W = planeW - 2 * padX
  return {
    rem, boxW, boxH, form, outline, both,
    line: (outline ? 1.375 : 1.125) * rem,
    twoLine: (outline ? 2.125 : 1.875) * rem,
    kMax: kMaxRem(form, both, stillTier) * rem,
    headH: outline ? 0 : 1.75 * rem,
    padTop: 0.5 * rem,
    padBot: 0.75 * rem,
    padX,
    linkW: 1.75 * rem,
    indentW: 1.125 * rem,
    planeW,
    xs: [padX, padX + 0.26 * W, padX + 0.545 * W, padX + 0.7 * W],
  }
}

/** The box's height less the column header and the plane's padding: the room rows have. */
export function usableHeight(m: Metrics): number {
  return Math.max(1, m.boxH - m.headH - m.padTop - m.padBot)
}

/** THE FLOOR (design-spec 9.1): a pitch held between one readable line per row
 *  and full zoom. Every pitch this module yields passes through here, so no
 *  input (a kept view, a gesture, a number that is not one) draws the tree
 *  smaller than a line per row. */
export function clampK(k: number, m: Metrics): number {
  return Number.isFinite(k) ? clamp(k, m.line, m.kMax) : m.kMax
}

/** The zoom figure the readout shows, a whole percent of full zoom, TRUE AT
 *  BOTH ENDS: 100 only at full zoom and the floor's figure only at the floor,
 *  the two states in which Zoom in and Zoom out are at their limits. Fit and
 *  Focus compute a pitch from the box, which can land within half a percent of
 *  an end; rounded, the readout then read "100%" with Zoom in still offered,
 *  and its press changed no figure. The pitch itself is left alone: snapped up
 *  to full, a tree Fit had just fitted would overflow its box by that half
 *  percent. */
export function zoomFigure(k: number, m: Metrics): number {
  if (k >= m.kMax - 0.01) return 100
  const floor = Math.min(99, Math.round((m.line / m.kMax) * 100))
  if (k <= m.line + 0.01) return floor
  return clamp(Math.round((k / m.kMax) * 100), Math.min(99, floor + 1), 99)
}

/** The pitch at which `rows` rows fill the box, held to the floor and to full zoom. */
function fillK(rows: number, m: Metrics): number {
  return clampK(usableHeight(m) / Math.max(1, rows), m)
}

export function planeHeight(m: Metrics, total: number, k: number): number {
  return m.padTop + total * k + m.padBot
}

function maxScroll(m: Metrics, total: number, k: number): number {
  return Math.max(0, m.headH + planeHeight(m, total, k) - m.boxH)
}

// -- The view ------------------------------------------------------------------------

export interface TreeAnchor {
  readonly level: TreeLevel
  readonly ref: number
  /** How far the node's top sits from the box's top, in pixels, in (-k, 0]. */
  readonly offset: number
}

/** Session state in the tab (schema 11.3): kept by every relayout. */
export interface TreeView {
  /** k / kMax: 1 is full zoom. */
  readonly zoom: number
  /** The node at the top of the box; null is the top of the tree. */
  readonly anchor: TreeAnchor | null
}
export const ARRIVAL_VIEW: TreeView = { zoom: 1, anchor: null }

/** `k` for a kept view in a box: its fraction of full zoom, held to the floor
 *  (design-spec 9.7). The diagram derives every frame's pitch through this, so
 *  a fraction under the floor's share, from any source, is drawn at `line`
 *  and never drawn smaller and then corrected. */
export function kOf(view: TreeView, m: Metrics): number {
  return clampK(view.zoom * m.kMax, m)
}

/** The node whose row holds the top of the box. */
export function captureAnchor(tree: DrawnTree, slots: Slots, scrollTop: number, k: number, m: Metrics): TreeAnchor | null {
  const y = scrollTop - m.padTop
  if (y <= 0.5 || slots.total === 0) return null
  const s = Math.min(slots.total - 1, Math.floor(y / k))
  const n = slots.slotNode[s]
  return { level: tree.level[n] as TreeLevel, ref: tree.ref[n], offset: clamp(m.padTop + slots.first[n] * k - scrollTop, -k, 0) }
}

/** The asset parent of a taxon (species to genus to family to order). */
function assetParent(index: FamilyIndex, level: TreeLevel, ref: number): { level: TreeLevel; ref: number } | null {
  if (level === 3) return ref >= 0 && ref < index.speciesGenus.length ? { level: 2, ref: index.speciesGenus[ref] } : null
  if (level === 2) return ref >= 0 && ref < index.genera.length ? { level: 1, ref: index.genera[ref].family } : null
  if (level === 1) return ref >= 0 && ref < index.families.length ? { level: 0, ref: index.families[ref].order } : null
  return null
}

/** The scroll offset that puts the anchor back at its offset; a node no longer
 *  in the model falls back to its nearest ancestor in the asset, a node not
 *  drawn to its nearest drawn ancestor, and then to the top (schema 11.3). */
export function anchorScrollTop(tree: DrawnTree, slots: Slots, index: FamilyIndex, anchor: TreeAnchor | null, k: number, m: Metrics): number {
  if (anchor === null) return 0
  let level: TreeLevel = anchor.level
  let ref = anchor.ref
  let exact = true
  let i = tree.byKey.get(nodeKey(level, ref))
  while (i === undefined) {
    const up = assetParent(index, level, ref)
    if (up === null) return 0
    level = up.level; ref = up.ref; exact = false
    i = tree.byKey.get(nodeKey(level, ref))
  }
  while (i >= 0 && slots.first[i] < 0) { i = tree.parent[i]; exact = false }
  if (i < 0) return 0
  const off = exact ? clamp(anchor.offset, -k, 0) : 0
  return clamp(m.padTop + slots.first[i] * k - off, 0, maxScroll(m, slots.total, k))
}

export interface Placement {
  readonly k: number
  readonly scrollTop: number
}

/** A zoom to `kWanted` about a point `anchorY` from the box's top (the
 *  middle by default), keeping the slot under that point fixed (11.2's rule);
 *  held to [line, full] (design-spec 9.3), snapping to either end within 6%. */
export function zoomTo(kWanted: number, anchorY: number | null, kNow: number, scrollTop: number, m: Metrics, total: number): Placement {
  let k = clampK(kWanted, m)
  if (k / m.line < SNAP) k = m.line
  if (m.kMax / k < SNAP) k = m.kMax
  const ay = anchorY ?? m.headH + (m.boxH - m.headH) / 2
  const slot = (scrollTop + ay - m.headH - m.padTop) / (kNow > 0 ? kNow : k)
  return { k, scrollTop: clamp(m.padTop + slot * k + m.headH - ay, 0, maxScroll(m, total, k)) }
}

/** The scroll offset that centers a span of slots in the visible part of the box. */
export function centeredScroll(first: number, count: number, k: number, m: Metrics, total: number): number {
  const c = m.padTop + (first + count / 2) * k
  return clamp(c - (m.boxH - m.headH) / 2, 0, maxScroll(m, total, k))
}

/** Focus on a span of slots (design-spec 9.4): the pitch at which the span
 *  fills the box, held to the floor and to full zoom. A span that then fits is
 *  centered; one that does not sits with its first row at the top of the box. */
export function focusPlacement(first: number, count: number, m: Metrics, total: number): Placement {
  const k = fillK(count, m)
  const fits = count * k <= usableHeight(m) + 0.01
  return { k, scrollTop: fits ? centeredScroll(first, count, k, m, total) : clamp(m.padTop + first * k, 0, maxScroll(m, total, k)) }
}

export interface FitPlan {
  /** The level the tree is opened to: 0 orders, 1 families, 2 genera, 3 species. */
  readonly depth: TreeLevel
  readonly exp: Expansion
  readonly slots: Slots
  readonly k: number
  /** Every row is inside the box at `k`; false only when not even the orders fit. */
  readonly fits: boolean
}

/** Fit (design-spec 9.2): the tree opened to the deepest level whose rows all
 *  fit the box at one line each, at the pitch that then fills the box, held to
 *  the floor and to full zoom. If not even the orders fit it is opened to
 *  orders, at one line each, and scrolls. Rows are the slot total `assignSlots`
 *  reports for that level in the box's form. The totals never fall as levels
 *  open, so the search stops at the first level that does not fit.
 *
 *  ITS WORK FOLLOWS THE FILE (security review L-1). Each level tried builds
 *  its expansion with one pass over every node of the drawn tree
 *  (`levelExpansion`) and its slots with another, so a plan is linear in the
 *  rows the file yields, at most four levels of them: about 35 ms at a
 *  million case variants of one name by the review's reading (a first, cold
 *  call read 100 ms on the dev Mac). The diagram memoizes the plan on the tree
 *  and the box's metrics, so that is paid once per model or box size, never
 *  per frame. `isFitted`, which every render runs, stops at the first
 *  difference and is otherwise one comparison per drawn node: 1.1 to 1.4 ms
 *  over a million drawn rows. */
export function fitPlan(tree: DrawnTree, m: Metrics): FitPlan {
  const room = usableHeight(m)
  let depth: TreeLevel = 0
  let exp = levelExpansion(tree, 0)
  let slots = assignSlots(tree, exp, m.form)
  for (let d = 1; d <= 3 && slots.total * m.line <= room; d++) {
    const e = levelExpansion(tree, d as TreeLevel)
    const s = assignSlots(tree, e, m.form)
    if (s.total * m.line > room) break
    depth = d as TreeLevel; exp = e; slots = s
  }
  const k = fillK(slots.total, m)
  return { depth, exp, slots, k, fits: slots.total * k <= room + 0.01 }
}

/** Whether the tree already is what Fit would make it: the same nodes drawn in
 *  the same rows, at the plan's pitch, from the top. The Fit control is
 *  disabled exactly when this holds and its press is a no-op exactly then,
 *  both reading this one function (design-spec 9.2). */
export function isFitted(plan: FitPlan, slots: Slots, k: number, scrollTop: number): boolean {
  if (Math.abs(k - plan.k) > 0.01 || scrollTop >= 1) return false
  const a = slots, b = plan.slots
  if (a.total !== b.total || a.drawn.length !== b.drawn.length || a.outline !== b.outline) return false
  for (let i = 0; i < a.drawn.length; i++) if (a.drawn[i] !== b.drawn[i]) return false
  return true
}

/** The scroll offset after a selection: centered when out of view (a keyboard
 *  move, find, the readout's lineage), or the least scroll that shows it (a
 *  press on the node itself; design-spec 9.6). */
export function selectionScroll(slots: Slots, i: number, k: number, scrollTop: number, m: Metrics, least: boolean): number {
  const first = slots.first[i]
  if (first < 0) return scrollTop
  const visH = m.boxH - m.headH
  const L = m.line
  const y0 = m.padTop + first * k
  if (least) {
    const y1 = y0 + Math.min(slots.count[i], 2) * k
    if (y1 > scrollTop + visH - 4) return clamp(y1 - visH + 8, 0, maxScroll(m, slots.total, k))
    if (y0 < scrollTop + 4) return clamp(y0 - 8, 0, maxScroll(m, slots.total, k))
    return scrollTop
  }
  const y1 = m.padTop + (first + slots.count[i]) * k
  const out = y1 < scrollTop + L || y0 > scrollTop + visH - L
  return out ? centeredScroll(first, slots.count[i], k, m, slots.total) : scrollTop
}

export interface StillView {
  readonly exp: Expansion
  readonly slots: Slots
  readonly k: number
  readonly scrollTop: number
  /** The orders are taller than the box, which cuts them. */
  readonly cut: boolean
}

/**
 * The still's own view (schema 11.10; family-tree-unseen-branches design-spec
 * 9.6): the model's orders only, one line each, from the top. It reads nothing
 * of the tab's expansion, zoom, place or selection, so it is the same picture
 * for the same model whatever was done in full screen, and it is never written
 * to the tab's TreeView. Orders taller than the box are cut by it (`cut`).
 */
export function stillView(tree: DrawnTree, m: Metrics): StillView {
  const slots = assignSlots(tree, NO_EXPANSION, m.form)
  const k = m.line
  return { exp: NO_EXPANSION, slots, k, scrollTop: 0, cut: m.headH + planeHeight(m, slots.total, k) > m.boxH + 1 }
}

/** A view written from a placement, its pitch held to the floor. */
export function viewOf(tree: DrawnTree, slots: Slots, p: Placement, m: Metrics): TreeView {
  const k = clampK(p.k, m)
  return { zoom: k / m.kMax, anchor: captureAnchor(tree, slots, p.scrollTop, k, m) }
}

// -- Geometry along the depth axis -----------------------------------------------------

export function xOf(m: Metrics, depth: number): number {
  return m.outline ? m.padX + depth * m.indentW : m.xs[depth]
}

/** A label's width at a depth. */
export function widthOf(m: Metrics, depth: number): number {
  if (m.outline) return m.planeW - xOf(m, depth) - m.padX
  if (depth < 3) return m.xs[depth + 1] - m.xs[depth] - m.linkW
  return Math.min(m.planeW - m.padX - m.xs[3], 19 * m.rem)
}

// -- The cull (11.4; family-tree-unseen-branches design-spec 9.1) --------------------

export interface Mark {
  /** The drawn node. */
  readonly node: number
  readonly depth: number
  /** The label's center on the leaf axis, in plane pixels. */
  readonly c: number
  /** Takes its second line (Both). */
  readonly two: boolean
  /** The parent label's center, or NaN for an order. */
  readonly parentC: number
  readonly parentDepth: number
  /** The active node or one of its ancestors. */
  readonly onPath: boolean
  /** Present, and true, only on a set-back node. */
  readonly off?: true
}

export interface Culled {
  /** One named mark per drawn node in the window, in reading order. */
  readonly marks: readonly Mark[]
  /** How many times the window's margin was narrowed to meet the cap. */
  readonly trimmed: number
  /** The rows inside the box alone outnumbered the cap, and the list was cut. */
  readonly truncated: boolean
  /** The drawn window on the leaf axis (the box plus its margin each side). */
  readonly win0: number
  readonly win1: number
}

export interface CullInput {
  readonly tree: DrawnTree
  readonly slots: Slots
  readonly exp: Expansion
  readonly k: number
  readonly scrollTop: number
  readonly m: Metrics
  /** The active node, or -1. */
  readonly active: number
  /** Whether a node has a second name to show in Both. */
  readonly hasAlt: (i: number) => boolean
}

/** Test seams: the cap, and the margin held at its first value (the non-vacuity leg). */
export interface CullOptions {
  readonly cap?: number
  readonly trim?: boolean
}

/** Work done by the last cull, for the linearity rows. */
export const cullWork = { items: 0 }

/**
 * One pass: every drawn node whose rows meet the window, by name.
 *
 * A node's rows are its slots times `k`, and at a line or more per slot (the
 * floor) every node has room for its label, so nothing is folded or hidden.
 * In the outline a label sits in the node's own row. In the columns form a
 * branch's label sits beside the middle of the visible part of its rows
 * (computed, not CSS sticky), held a half line inside them, so labels in one
 * column are never closer than a line. In Both a label takes its second line
 * where its rows hold `twoLine`. The active node and its ancestors are drawn
 * wherever they are.
 */
function runPass(input: CullInput, margin: number): Mark[] {
  const { tree, slots, exp, k, scrollTop, m } = input
  const L = m.line
  const L2 = m.twoLine
  const outline = m.outline
  const vis0 = scrollTop
  const vis1 = scrollTop + m.boxH - m.headH
  const win0 = vis0 - margin
  const win1 = vis1 + margin
  const onPath = new Set<number>()
  for (let p = input.active; p >= 0; p = tree.parent[p]) onPath.add(p)
  const out: Mark[] = []
  const walk = (n: number, depth: number, parentC: number, parentDepth: number) => {
    cullWork.items += 1
    const y0 = m.padTop + slots.first[n] * k
    const y1 = m.padTop + (slots.first[n] + slots.count[n]) * k
    const forced = onPath.has(n)
    if (!forced && (y1 < win0 || y0 > win1)) return
    let c: number
    let two = false
    if (outline) {
      c = y0 + k / 2
      two = m.both && k >= L2 - 0.5 && input.hasAlt(n)
    } else {
      const lo = Math.max(y0, vis0 + 2)
      const hi = Math.min(y1, vis1 - 2)
      c = hi - lo >= L ? (lo + hi) / 2 : clamp((lo + hi) / 2, y0 + L / 2, y1 - L / 2)
      if (m.both && y1 - y0 >= L2 - 0.5 && input.hasAlt(n)) { two = true; c = clamp(c, y0 + L2 / 2, y1 - L2 / 2) }
    }
    const mark: Mark = { node: n, depth, c, two, parentC, parentDepth, onPath: forced }
    out.push(tree.off[n] === 1 ? { ...mark, off: true } : mark)
    if (isOpen(tree, exp, n)) for (let j = n + 1; j < tree.end[n]; j = tree.end[j]) walk(j, depth + 1, c, depth)
  }
  for (const o of tree.orderNodes) walk(o, 0, NaN, -1)
  return out
}

/** What to mount for the window, under the cap (NFR-04). The clamp narrows the
 *  window's margin, which removes only rows outside the box; it never folds a
 *  row, and it cuts the list only when the rows inside the box alone are over
 *  the cap (`truncated`). */
export function cullTree(input: CullInput, options: CullOptions = {}): Culled {
  const cap = options.cap ?? DIAGRAM_MOUNTED_MAX
  const steps = options.trim === false ? 1 : WINDOW_MARGINS.length
  const { m, scrollTop } = input
  cullWork.items = 0
  let trimmed = 0
  let margin = m.boxH * WINDOW_MARGINS[0]
  let marks = runPass(input, margin)
  while (marks.length > cap && trimmed < steps - 1) {
    trimmed += 1
    margin = m.boxH * WINDOW_MARGINS[trimmed]
    marks = runPass(input, margin)
  }
  let truncated = false
  if (marks.length > cap && options.trim !== false) {
    truncated = true
    let room = Math.max(0, cap - marks.reduce((t, mk) => t + (mk.onPath ? 1 : 0), 0))
    marks = marks.filter(mk => mk.onPath || room-- > 0)
  }
  return { marks, trimmed, truncated, win0: scrollTop - margin, win1: scrollTop + m.boxH - m.headH + margin }
}

/** The underlay's paths (design-spec 9.2, 9.3): edges and the active lineage;
 *  and, beside them, the same two for set-back marks (family-tree-unseen-
 *  branches design-spec 2: dashed lines and a dashed lineage), empty with the
 *  option off. Plane coordinates. */
export function edgePaths(culled: Culled, m: Metrics): { line: string; path: string; lineOff: string; pathOff: string } {
  const f = (v: number) => v.toFixed(1)
  let line = '', path = '', lineOff = '', pathOff = ''
  const L = m.line
  for (const mk of culled.marks) {
    if (Number.isNaN(mk.parentC)) continue
    const x1 = xOf(m, mk.depth)
    let seg: string
    if (m.outline) {
      const px = xOf(m, mk.parentDepth) + 0.5 * m.rem
      seg = `M${f(px)},${f(mk.parentC + L / 2 - 3)}V${f(mk.c)}H${f(x1)}`
    } else {
      const xe = x1 - 3, x0 = x1 - m.linkW, mx = (x0 + xe) / 2
      seg = `M${f(x0)},${f(mk.parentC)}C${f(mx)},${f(mk.parentC)} ${f(mx)},${f(mk.c)} ${f(xe)},${f(mk.c)}`
    }
    if (mk.onPath) { if (mk.off === true) pathOff += seg; else path += seg }
    else if (mk.off === true) lineOff += seg
    else line += seg
  }
  return { line, path, lineOff, pathOff }
}

// -- Keeping place across the option's change (FR-18; schema 7; D-45, D-58) ----

interface KeepPlaceInput {
  before: DrawnTree
  after: DrawnTree
  index: FamilyIndex
  /** The expansion in force (the same three sets apply to both trees). */
  exp: Expansion
  view: TreeView
  /** The active node's key, or null. */
  active: number | null
  m: Metrics
  hasAltFor: (tree: DrawnTree) => (i: number) => boolean
}

/**
 * The view and active node after the option's change, computed from the old
 * layout derived again here (never read from the box). Zoom is kept as the
 * fraction of full zoom the view held, under the floor. Case 1: an active
 * node whose mark was inside the box, still in the tree, holds its distance
 * from the box's top. Case 2: the node at the top of the box holds its offset,
 * a concrete node even at offset zero, so what precedes it in sequence arrives
 * above the box. Turned off with a set-back node active, its nearest ancestor
 * still in the tree becomes active, or none, and the least scroll shows it.
 */
export function keepPlace({ before, after, index, exp, view, active, m, hasAltFor }: KeepPlaceInput): { view: TreeView; active: number | null } {
  const s0 = assignSlots(before, exp, m.form)
  const k0 = kOf(view, m)
  const top0 = anchorScrollTop(before, s0, index, view.anchor, k0, m)
  const s1 = assignSlots(after, exp, m.form)
  const k1 = k0
  const visH = m.boxH - m.headH
  const a0 = active === null ? -1 : before.byKey.get(active) ?? -1
  // The active node in the new tree, or its nearest ancestor that is there.
  let a1 = -1
  let nextActive: number | null = null
  for (let p = a0; p >= 0; p = before.parent[p]) {
    const key = nodeKey(before.level[p] as TreeLevel, before.ref[p])
    const j = after.byKey.get(key)
    if (j !== undefined) { a1 = j; nextActive = key; break }
  }
  const markAt = (tree: DrawnTree, slots: Slots, k: number, top: number, i: number): number | null => {
    if (i < 0 || slots.first[i] < 0) return null
    const c = cullTree({ tree, slots, exp, k, scrollTop: top, m, active: i, hasAlt: m.both ? hasAltFor(tree) : () => false })
    const mk = c.marks.find(x => x.node === i)
    return mk === undefined ? null : mk.c
  }
  let top1: number
  const c0 = a0 >= 0 && a1 >= 0 && after.level[a1] === before.level[a0] && after.ref[a1] === before.ref[a0] ? markAt(before, s0, k0, top0, a0) : null
  if (c0 !== null && c0 >= top0 && c0 <= top0 + visH) {
    // Case 1: the mark's distance from the box's top is kept.
    const d = c0 - top0
    let t = m.padTop + (s1.first[a1] + s1.count[a1] / 2) * k1 - d
    for (let n = 0; n < 2; n++) {
      const c1 = markAt(after, s1, k1, Math.max(0, t), a1)
      if (c1 === null) break
      t = c1 - d
    }
    top1 = t
  } else {
    // Case 2: the node at the top of the box keeps its offset.
    const slot = Math.min(s0.total - 1, Math.max(0, Math.floor((top0 - m.padTop) / k0)))
    const n0 = s0.total > 0 ? s0.slotNode[slot] : -1
    let n1 = -1
    for (let p = n0; p >= 0 && n1 < 0; p = before.parent[p]) n1 = after.byKey.get(nodeKey(before.level[p] as TreeLevel, before.ref[p])) ?? -1
    while (n1 >= 0 && s1.first[n1] < 0) n1 = after.parent[n1]
    top1 = n0 >= 0 && n1 >= 0 ? m.padTop + s1.first[n1] * k1 - (m.padTop + s0.first[n0] * k0 - top0) : 0
    // A newly active ancestor outside the box is shown by the least scroll.
    if (a1 >= 0 && nextActive !== active) top1 = selectionScroll(s1, a1, k1, Math.max(0, top1), m, true)
  }
  const maxTop = Math.max(0, m.headH + planeHeight(m, s1.total, k1) - m.boxH)
  top1 = Math.min(maxTop, Math.max(0, top1))
  return { view: { zoom: k1 / m.kMax, anchor: captureAnchor(after, s1, top1, k1, m) }, active: nextActive }
}

// -- The keyboard (11.6; design-spec 9.8) ------------------------------------------------

export type KeyAction =
  | { readonly kind: 'select'; readonly node: number }
  | { readonly kind: 'toggle'; readonly node: number }
  | { readonly kind: 'zoom'; readonly dir: 1 | -1 }
  | { readonly kind: 'fit' }
  | { readonly kind: 'readout' }
  | null

const MOVE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Home', 'End'])

/** What a key does on the tree, given the active node (-1 for none). The
 *  active node always has a row: the diagram moves a selection whose level has
 *  closed to `drawnAncestor` before any key can reach it (D-114). */
export function keyAction(tree: DrawnTree, slots: Slots, exp: Expansion, active: number, key: string): KeyAction {
  if (key === '+' || key === '=') return { kind: 'zoom', dir: 1 }
  if (key === '-' || key === '_') return { kind: 'zoom', dir: -1 }
  if (key === '0') return { kind: 'fit' }
  if (!MOVE_KEYS.has(key) || tree.orderNodes.length === 0) return null
  if (active < 0) return { kind: 'select', node: tree.orderNodes[0] }
  const hasKids = tree.childCount[active] > 0 && tree.level[active] < 3
  const open = isOpen(tree, exp, active)
  if (key === 'Enter' || key === ' ') return hasKids ? { kind: 'toggle', node: active } : { kind: 'readout' }
  if (key === 'ArrowLeft') {
    if (slots.outline && open) return { kind: 'toggle', node: active }
    const p = tree.parent[active]
    return p >= 0 ? { kind: 'select', node: p } : null
  }
  if (key === 'ArrowRight') {
    if (!hasKids) return null
    if (!open) return { kind: 'toggle', node: active }
    const kids = childrenOf(tree, active)
    return { kind: 'select', node: kids[Math.min(kids.length - 1, Math.floor((kids.length - 1) / 2))] }
  }
  // Up, Down, Home, End: along the drawn nodes at the same level (columns) or in reading order (outline).
  const lv = tree.level[active]
  const list: number[] = []
  for (const n of slots.drawn) if (slots.outline || tree.level[n] === lv) list.push(n)
  if (list.length === 0) return null
  const at = list.indexOf(active)
  const j = key === 'Home' ? 0 : key === 'End' ? list.length - 1 : clamp(at + (key === 'ArrowDown' ? 1 : -1), 0, list.length - 1)
  return { kind: 'select', node: list[j] }
}
