// The Family Tree tab's tree view (family-rollups-and-tree schema 11; design-
// spec 9). Lazy: its own chunk with `lib/familyTreeLayout.ts`, so the table
// path never loads it.
//
// PLAIN DOM, LAYOUT-DRIVEN (11.1). Labels are absolutely positioned elements on
// a plane inside one native scroll box; zoom is one number, `k`, the pixels a
// leaf slot gets, and a zoom step re-lays the tree out at once. Nothing is
// scaled (no CSS zoom, transform scale or SVG viewBox scaling of text). Pan is
// the box's own scrolling; a mouse drag writes scrollLeft and scrollTop under
// pointer capture with no threshold, easing or motion after release, and no
// scroll-snap anywhere (ui.md v1.0.29). Edges are three paths in one SVG
// underlay covering only the drawn window.
//
// THE VIEW (11.3) is a fraction of full zoom and the node at the top of the
// box with its offset. The scroll offset is DERIVED from it each render and
// written to the box in a layout effect, so a relayout (a resize, a change of
// form, Names, text scale or model) keeps the place with no extra state and
// never scrolls to the active node. The explicit moves that may scroll are the
// handlers below: a keyboard move, find, the readout's lineage, a press on a
// node, Fit, Reset, Expand all, Collapse all, Focus.
//
// THE BOX IS WRITTEN ONLY WHEN THE VIEW MOVES IT (family-tree-unseen-branches
// D-108's reversal, taken with the always-readable build). The box scrolls
// natively and the view takes each scroll a frame later, so between the two
// the box is ahead of the view. The effect used to write the view's place to
// the box on EVERY render, and any render that landed in that gap (the tab's
// session hand-off, the drag state on a mouse release, a selection) threw the
// scroll back: a mouse drag released in the frame of its last move lost half
// its travel, and with frames running late a scroll made after a zoom or a
// view switch was undone. The effect now writes on exactly two occasions:
// a handler placed the view, or the rows were laid out again (the box, its
// size, the form, Names, the text size, the model, the expansion) or the tab
// is shown again. Those are every way the view's place changes except one,
// the view taking the box's own scroll, which must not write. A native scroll
// therefore never writes the box, from its first pixel to the bounce past
// either end.
//
// ALWAYS READABLE (family-tree-unseen-branches design-spec 9, D-112). Every
// frame's pitch is derived in ONE place, `kOf(view, m)` (or the still's own
// view), and both hold it between one line per row and full zoom, so nothing a
// handler writes and nothing a kept view holds is ever drawn smaller and then
// corrected. The handlers that write a pitch (`zoomBy`, `fit`, `setAll`,
// `reset`, `toggle`, `select`, `focusBranch`, `show`) all go through `place`,
// which holds it again before the next handler reads it. No run of rows is
// folded into a count or a dot: every mark is a named tree item. Fit closes
// levels (`fitPlan`), and its disabled state reads the same plan it performs.
//
// ONE TAB STOP (11.6). The box is `role="tree"` with the single literal
// tabIndex, every handler and `aria-activedescendant`; tree items carry no
// tabIndex, anchor or handler, and ids keyed on the drawn-tree index. A press
// is resolved by the box from the element's index attribute. The readout
// after the box renders the active species through <BirdName> (11.7, the
// bird-names.md exception for the tree's own labels).
//
// The tree tools render into the tab's toolbar through a portal, so the tools
// and their disabled states belong to the component that knows the zoom.
//
// SHOW THE REST OF THE TREE (family-tree-unseen-branches schema 7; design-spec
// 2 to 4). A set-back node (an off-list species, or a branch with nothing on
// the list) carries `is-off`, read from the drawn tree's flags only; its edge
// and lineage are dashed paths of their own. Turning the option on or off is a
// RELAYOUT, never an arrival:
// the zoom fraction and the expansion are kept, and place is kept by one rule
// with two cases (FR-18): an active node inside the box holds its place there,
// otherwise the node at the top of the box holds with its offset, at the very
// top of the tree too. Both are computed while rendering from state alone (the
// old layout is derived again from the previous tree), never from a ref.

import { useCallback, useEffect, useEffectEvent, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ChevronRight, ChevronsDownUp, ChevronsUpDown, ExternalLink, Focus, RotateCcw, Scan, ZoomIn, ZoomOut } from 'lucide-react'
import { Button } from '../ui/Button'
import { BirdName } from '../BirdName'
import { MediaPresenceCell } from '../MediaPresenceCell'
import { OutboundLink } from '../OutboundLink'
import type { FamilyIndex } from '../../lib/familyTreeAsset'
import type { FamilyModel, FamilyNode, OrderNode } from '../../lib/familyTreeModel'
import { familyNames, genusNames, nameOf, orderNames, namingWords, type Level, type NamesState, type Naming } from '../../lib/familyTreeNames'
import { bowFamilyHref } from '../../lib/familyTreeLinks'
import {
  NO_EXPANSION, ZOOM_STEP, keepPlace, stillView,
  anchorScrollTop, arrivalExpansion, assignSlots, buildDrawnTree, centeredScroll, childrenOf, clampK, cullTree, edgePaths,
  drawnAncestor, fitPlan, focusPlacement, fullExpansion, isFitted, isOpen, kOf, keyAction, metricsFor, nodeKey, planeHeight, selectionScroll, setSizeOf, toggled,
  viewOf, widthOf, withAncestorsOpen, xOf, zoomFigure, zoomTo,
  type DrawnTree, type Expansion, type Metrics, type Placement, type Slots, type TreeLevel, type TreeView,
} from '../../lib/familyTreeLayout'
import {
  BOW_LINK_TEXT, COLLAPSE, COLLAPSE_ALL, COLUMN_HEADS, EXPAND, EXPAND_ALL, FIT, FIT_LABEL, FOCUS,
  HINT_REST, KIND_COPY, KIND_KEYS, LEVEL_WORDS, NOTHING_SELECTED, NOTHING_SENTENCE, NOT_ON_LIST_LABEL, OFF_LIST_SUFFIX,
  READOUT_LABEL, RESET, RESET_LABEL, SEEN_WORLD, TREE_DESCRIPTION, TREE_LABEL, ZOOM_IN, ZOOM_OUT,
  barWidth, bowLinkLabel, formatCount, kindRowParts, mediaWords, nodeFigures, share, speciesSeenParts,
  worldShareParts, zoomPercent,
} from '../../lib/familyTreeCopy'

const LEVELS: readonly Level[] = ['order', 'family', 'genus', 'species']
/** How long after a touch press begins the focus it gives the box waits for
 *  its click to bring the box into view (FR-47). Past it, a focus brings the
 *  box at once, as a keyboard focus does. */
const TOUCH_PRESS_MS = 2000

/** What the tab keeps while the tree view is not showing. */
export interface TreeSession {
  /** null until the first layout sets the arrival state. */
  readonly exp: Expansion | null
  /** The active node's key (nodeKey), or null. */
  readonly active: number | null
  readonly view: TreeView
}

export interface DiagramApi {
  /** A find reveal (FR-66): open the ancestors, make it active, center it at the zoom the view holds, focus the tree.
   *  `madeFor` is the model the result was found in; a request for another model is dropped. */
  reveal(level: TreeLevel, ref: number, madeFor: FamilyModel): void
}

export interface FamilyTreeDiagramProps {
  model: FamilyModel
  index: FamilyIndex
  names: NamesState
  stillTier: boolean
  initial: TreeSession
  onSession: (s: TreeSession) => void
  /** The tab is the active tab; the session is handed over at once when it stops being. */
  showing: boolean
  /** The still tier's still (`fs.still`, schema 11.10): the tree drawn once from
   *  its top at the still's own view, inert, a named image that opens on a press. */
  still: boolean
  /** `fs.open`. */
  onOpen: () => void
  /** The still's accessible name, from the copy module. */
  stillLabel: string
  /** The tab toolbar's tools group, where the tree tools render. */
  toolsEl: HTMLElement | null
  apiRef: Ref<DiagramApi>
  codeFor: (name: string) => string | undefined
  onOpenSpecies?: (commonName: string) => void
}

interface Size { readonly w: number; readonly h: number; readonly rem: number }

function readRem(): number {
  const v = parseFloat(getComputedStyle(document.documentElement).fontSize)
  return Number.isFinite(v) && v > 0 ? v : 16
}

function presence(kinds: number | null) {
  const k = kinds ?? 0
  return { photo: (k & 1) !== 0, audio: (k & 2) !== 0, video: (k & 4) !== 0 }
}

/** The two names of a drawn node, read from the asset or the roster. */
/** Whether a drawn node has a second name to show in Both. */
function hasAltIn(tree: DrawnTree, index: FamilyIndex, i: number): boolean {
  const n = namesOfNode(tree, index, i)
  return nameOf(LEVELS[tree.level[i]], n.common, n.scientific, 'both').alt !== null
}

function namesOfNode(tree: DrawnTree, index: FamilyIndex, i: number): { common: string | null; scientific: string | null } {
  const lv = tree.level[i]
  if (lv === 0) return orderNames(index, tree.ref[i])
  if (lv === 1) return familyNames(index, tree.ref[i])
  if (lv === 2) return genusNames(index, tree.ref[i])
  const leaf = tree.leaves[i]!
  return { common: leaf.name, scientific: leaf.sci }
}

interface Live {
  tree: DrawnTree
  slots: Slots
  exp: Expansion
  m: Metrics
  k: number
  top: number
  view: TreeView
  active: number
  /** A handler wrote a placement the box has not taken yet. */
  dirty: boolean
  both: boolean
  stillTier: boolean
  still: boolean
}

export default function FamilyTreeDiagram(props: FamilyTreeDiagramProps) {
  const { model, index, names, stillTier, initial, onSession, showing, still, onOpen, stillLabel, toolsEl, apiRef, codeFor, onOpenSpecies } = props
  const uid = useId()
  const descId = `${uid}-desc`
  // The box as state, for the effects that attach to it, and as a ref, for the
  // handlers that write its scroll offsets.
  const [box, setBox] = useState<HTMLDivElement | null>(null)
  const boxRef = useRef<HTMLDivElement | null>(null)
  const attachBox = useCallback((el: HTMLDivElement | null) => { boxRef.current = el; setBox(el) }, [])
  const [probe, setProbe] = useState<HTMLSpanElement | null>(null)
  const readoutRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState<Size | null>(null)
  const [exp, setExp] = useState<Expansion | null>(initial.exp)
  const [active, setActive] = useState<number | null>(initial.active)
  const [view, setView] = useState<TreeView>(initial.view)
  const [fresh, setFresh] = useState<ReadonlySet<number>>(() => new Set())
  const [dragging, setDragging] = useState(false)
  const live = useRef<Live | null>(null)
  // The rows the box was last brought in step with, and whether the tab was
  // showing then: what the layout effect needs to tell a relayout from a
  // render that changed nothing the place derives from.
  const synced = useRef<{ slots: Slots; showing: boolean } | null>(null)
  // A Find reveal asked for before the tree has a layout that can show it
  // (D-81): before its first measurement, while it is the still, or before the
  // box is re-measured at its full-screen size. It is shown at the first layout
  // that can, and shown again, once, if the box then settles at another size
  // (the readout that a selection adds takes height from the box in full
  // screen), so the result is still in view. A newer request replaces it, and
  // a close of full screen, a change of model or an unmount drops it. `at` is
  // the box size it was last shown at, null before it has been.
  const held = useRef<{ level: TreeLevel; ref: number; model: FamilyModel; at: Size | null } | null>(null)
  // THE ROW A HANDLER LAST SHOWED, and the box size it was shown at. A handler
  // puts a row in view; the selection it made then changes the panel under the
  // tree, and in full screen the panel takes its height from the box, which
  // can push that row back under the edge (the Tester's D-2 for an opened
  // branch; the same for a name pressed on the last row, a key, a parent link
  // and Focus). So every such handler leaves its row here, and if the box
  // settles at another size the row is asked into view once, by the least
  // scroll a press on a name takes (the row, and for an open branch its first
  // child). One path for all of them. Any later placement, a scroll by hand, a
  // new model or the still drops it, so a resize or a scroll with no such
  // action before it moves nothing. A Find reveal keeps its own request
  // (`held`), which also waits for a layout that can show it and centers.
  const asked = useRef<{ node: number; tree: DrawnTree; at: Size } | null>(null)
  const ask = (L: Live, i: number) => { asked.current = size !== null ? { node: i, tree: L.tree, at: size } : null }

  const tree = useMemo(() => buildDrawnTree(model), [model])
  const famOf = useMemo(() => {
    const fam = new Map<number, FamilyNode>()
    const ord = new Map<number, OrderNode>()
    for (const o of model.orders) { ord.set(o.order, o); for (const f of o.families) fam.set(f.family, f) }
    return { fam, ord }
  }, [model])

  const both = names === 'both'
  const m = useMemo(() => (size === null ? null : metricsFor({ rem: size.rem, boxW: size.w, boxH: size.h, both, stillTier, still })), [size, both, stillTier, still])

  // A change that removes the active node from the model clears it and keeps
  // the zoom; the place falls back by the anchor rule (the nearest drawn
  // ancestor, then the top) and it never fits (design-spec 9.4). The option's
  // own change is a relayout that keeps place (FR-18). State adjusted while
  // rendering, never in an effect.
  const [prevTree, setPrevTree] = useState(tree)
  if (prevTree !== tree) {
    setPrevTree(tree)
    if (prevTree.offList !== tree.offList && m !== null && !still) {
      const next = keepPlace({ before: prevTree, after: tree, index, exp: exp ?? arrivalExpansion(prevTree, m.form), view, active, m, hasAltFor: t => i => hasAltIn(t, index, i) })
      setActive(next.active)
      setView(next.view)
    } else if (active !== null && !tree.byKey.has(active)) setActive(null)
  }
  const form = m !== null ? m.form : null
  const effExp = useMemo(() => exp ?? (form !== null ? arrivalExpansion(tree, form) : NO_EXPANSION), [exp, form, tree])
  // The still (schema 11.10; design-spec 9.6) is the model's orders alone, one
  // line each from the top. It reads nothing of the tab's expansion, view or
  // selection, and it is never written to the view.
  const stillV = useMemo(() => (still && m !== null ? stillView(tree, m) : null), [still, tree, m])
  const drawnExp = stillV !== null ? stillV.exp : effExp
  const slots = useMemo(() => (m === null ? null : stillV !== null ? stillV.slots : assignSlots(tree, effExp, m.form)), [tree, effExp, m, stillV])
  // THE ONE PLACE THE SELECTION IS SETTLED (D-114). Every change to what is
  // open reaches the screen through `slots` (Fit, the zero key, Collapse all,
  // Reset, a press on a branch, a new model, the form), so a selection whose
  // level has closed is moved here, once, to the branch still shown; no handler
  // does it for itself and none can forget to. State adjusted while rendering,
  // as the model change above is. The still is skipped: it is a picture of the
  // orders that reads nothing of the selection, which is kept for full screen.
  const storedNode = active !== null ? tree.byKey.get(active) ?? -1 : -1
  const activeNode = storedNode >= 0 && slots !== null && stillV === null ? drawnAncestor(tree, slots, storedNode) : storedNode
  if (activeNode !== storedNode) setActive(activeNode >= 0 ? nodeKey(tree.level[activeNode] as TreeLevel, tree.ref[activeNode]) : null)
  /** The node drawn as active: none in the still, which is an inert picture. */
  const shownActive = stillV !== null ? -1 : activeNode
  // THE ONE PLACE A FRAME'S PITCH COMES FROM. `kOf` holds a kept view between
  // one line per row and full zoom, and the still is at one line, so no frame
  // is drawn under the floor whatever the view holds (design-spec 9.7).
  const k = stillV !== null ? stillV.k : m !== null ? kOf(view, m) : 0
  const top = stillV !== null ? 0 : m !== null && slots !== null ? anchorScrollTop(tree, slots, index, view.anchor, k, m) : 0
  // What Fit would do now (design-spec 9.2): the control performs this plan and
  // is disabled exactly when the tree already is this plan, at its top.
  const plan = useMemo(() => (m === null || still ? null : fitPlan(tree, m)), [tree, m, still])
  const fitDone = plan !== null && slots !== null && isFitted(plan, slots, k, top)

  const hasAlt = useCallback((i: number) => {
    const n = namesOfNode(tree, index, i)
    return nameOf(LEVELS[tree.level[i]], n.common, n.scientific, 'both').alt !== null
  }, [tree, index])
  const culled = useMemo(
    () => (m !== null && slots !== null ? cullTree({ tree, slots, exp: drawnExp, k, scrollTop: top, m, active: shownActive, hasAlt: both ? hasAlt : () => false }) : null),
    [tree, slots, drawnExp, k, top, m, shownActive, hasAlt, both])

  // -- Measurement: the box and a 1rem probe, observed (no setState in an effect body).
  useEffect(() => {
    if (box === null) return
    const measure = () => {
      const w = box.clientWidth, h = box.clientHeight
      if (w <= 0 || h <= 0) return
      const rem = readRem()
      setSize(s => (s !== null && s.w === w && s.h === h && s.rem === rem ? s : { w, h, rem }))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    if (probe !== null) ro.observe(probe)
    return () => ro.disconnect()
  }, [box, probe])

  // The arrival state is set once, at the first layout (design-spec 9.6).
  const arrivalSet = exp !== null
  useEffect(() => {
    if (arrivalSet || m === null) return
    const t = setTimeout(() => setExp(e => e ?? arrivalExpansion(tree, m.form)), 0)
    return () => clearTimeout(t)
  }, [arrivalSet, m, tree])

  // -- The box takes the derived scroll offset WHEN THE VIEW MOVED IT; handlers
  // read the latest values. Never on a render that changed nothing the place
  // derives from: the box may hold a scroll the view has not taken yet, and
  // writing the view's older place then undoes it (the header's note).
  useLayoutEffect(() => {
    const el = boxRef.current
    if (el === null || m === null || slots === null) return
    const was = synced.current
    // A handler wrote a placement (Fit, Reset, a zoom, Focus, Find, a toggle,
    // Expand all, Collapse all, a selection that scrolls): the box takes it,
    // whatever it holds, even where the place computes to the one it had.
    const placed = live.current !== null && live.current.dirty
    // The rows were laid out again (a new box size or form, Names, the text
    // size, a new model or expansion: each makes new slots), or the tab is
    // shown again: an engine may have dropped a hidden box's scroll.
    const relaid = was === null || was.slots !== slots || (showing && !was.showing)
    // Anything else that reaches here is the view taking the box's own scroll
    // (the scroll listener below) or a render that moved nothing: the box is
    // where the hand put it, or further, and is left there. That includes a
    // scroll pulled past either end (the bounce on iOS, which a write would
    // cut short) and one that stops within the plane's top padding, where the
    // view reads the top of the tree and the box keeps its few pixels.
    if ((placed || relaid) && Math.abs(el.scrollTop - top) > 0.5) el.scrollTop = top
    synced.current = { slots, showing }
    live.current = { tree, slots, exp: effExp, m, k, top, view, active: activeNode, dirty: false, both, stillTier, still }
  })

  // The session reaches the tab a moment after it settles (it outlives the
  // view), and at once when the view switches away from the tree (the diagram
  // unmounts) or the tab stops showing, so no change inside the pause is lost.
  useEffect(() => {
    const t = setTimeout(() => onSession({ exp, active, view }), 250)
    return () => clearTimeout(t)
  }, [exp, active, view, onSession])
  const flushSession = useEffectEvent(() => onSession({ exp, active, view }))
  useEffect(() => () => flushSession(), [])
  useEffect(() => { if (!showing) flushSession() }, [showing])

  // -- Moves ---------------------------------------------------------------------------
  const curTop = () => {
    const L = live.current!
    const el = boxRef.current
    return L.dirty || el === null ? L.top : el.scrollTop
  }
  /** The one writer of the view from a handler. The pitch is held to the floor
   *  here too, so the next handler reads what the next frame will draw. */
  const place = (slotsNext: Slots, p: Placement) => {
    const L = live.current!
    asked.current = null
    const k2 = clampK(p.k, L.m)
    const v = viewOf(L.tree, slotsNext, { k: k2, scrollTop: p.scrollTop }, L.m)
    L.view = v; L.k = k2; L.top = p.scrollTop; L.slots = slotsNext; L.dirty = true
    setView(v)
  }
  /** A zoom to a pitch about a point of the box (its middle by default). */
  const zoomToK = (kWanted: number, anchorY: number | null) => {
    const L = live.current
    if (L === null) return
    place(L.slots, zoomTo(kWanted, anchorY, L.k, curTop(), L.m, L.slots.total))
  }
  /** One zoom step from the pitch drawn: the tools, the keys, a double-click. */
  const zoomBy = (factor: number, anchorY: number | null) => {
    const L = live.current
    if (L !== null) zoomToK(L.k * factor, anchorY)
  }
  /** Fit (design-spec 9.2): the tree opened to the deepest level whose rows fit
   *  the box at a line each, from the top. A selection the closed levels hide
   *  moves to the branch still drawn where the rows are laid out (D-114), as
   *  after Collapse all; the sideways scroll is left where it is.
   *  A no-op while the tree already is the plan: the control's disabled state
   *  and this guard read the one predicate, here over the latest placement. */
  const fit = () => {
    const L = live.current
    if (L === null || plan === null || isFitted(plan, L.slots, L.k, curTop())) return
    L.exp = plan.exp
    setExp(plan.exp)
    setFresh(new Set())
    place(plan.slots, { k: plan.k, scrollTop: 0 })
  }
  /** Expand all and Collapse all: at full zoom, from the top (FR-46, D-99). */
  const setAll = (next: Expansion) => {
    const L = live.current
    if (L === null) return
    const s2 = assignSlots(L.tree, next, L.m.form)
    L.exp = next
    setExp(next)
    setFresh(new Set())
    place(s2, { k: L.m.kMax, scrollTop: 0 })
  }
  const reset = () => {
    const L = live.current
    if (L === null) return
    const next = arrivalExpansion(L.tree, L.m.form)
    const s2 = assignSlots(L.tree, next, L.m.form)
    L.exp = next
    setExp(next)
    setActive(null)
    setFresh(new Set())
    if (boxRef.current !== null) boxRef.current.scrollLeft = 0
    place(s2, { k: L.m.kMax, scrollTop: 0 })
  }
  /** A branch opened or closed: the pitch is kept and the pressed row stays
   *  where it is, so the rows it adds or removes are drawn from it (9.1). In
   *  the outline a branch opened on the last row of the box would put every
   *  row it adds below the edge, so an opening there takes the least scroll a
   *  press on a name takes: enough to show the pressed row and its first child
   *  whole (the Tester's D-2). In the columns form the first child is beside
   *  the pressed row, so nothing moves. */
  const toggle = (i: number) => {
    const L = live.current
    if (L === null || L.tree.level[i] === 3) return
    const before = L.m.padTop + L.slots.first[i] * L.k - curTop()
    const opening = !isOpen(L.tree, L.exp, i)
    const next = toggled(L.tree, L.exp, i)
    const s2 = assignSlots(L.tree, next, L.m.form)
    L.exp = next
    setExp(next)
    setFresh(opening ? new Set(childrenOf(L.tree, i)) : new Set())
    const kept = Math.max(0, L.m.padTop + s2.first[i] * L.k - before)
    place(s2, { k: L.k, scrollTop: opening && L.m.outline ? selectionScroll(s2, i, L.k, kept, L.m, true) : kept })
    ask(L, i)
  }
  const nudgeX = (i: number) => {
    const L = live.current
    const el = boxRef.current
    if (L === null || el === null || L.m.outline || L.m.planeW <= L.m.boxW + 1) return
    const x = xOf(L.m, L.tree.level[i])
    if (x < el.scrollLeft + 8 || x > el.scrollLeft + L.m.boxW * 0.6) el.scrollLeft = Math.max(0, x - L.m.boxW * 0.25)
  }
  const select = (i: number, least: boolean) => {
    const L = live.current
    if (L === null) return
    setActive(nodeKey(L.tree.level[i] as TreeLevel, L.tree.ref[i]))
    L.active = i
    const t = selectionScroll(L.slots, i, L.k, curTop(), L.m, least)
    if (Math.abs(t - curTop()) > 0.5) place(L.slots, { k: L.k, scrollTop: t })
    if (!least) nudgeX(i)
    ask(L, i)
  }
  /** Focus (design-spec 9.4): the branch's rows at the pitch that fills the box,
   *  never under a line; centered when they fit, from its first row when not. */
  const focusBranch = (i: number) => {
    const L = live.current
    if (L === null || L.slots.first[i] < 0) return
    place(L.slots, focusPlacement(L.slots.first[i], L.slots.count[i], L.m, L.slots.total))
    ask(L, i)
  }
  /** The box is laid out at the size the metrics were measured at. */
  const measured = (el: HTMLElement) => size !== null && el.clientWidth === size.w && el.clientHeight === size.h
  const show = (L: Live, level: TreeLevel, ref: number) => {
    const i = L.tree.byKey.get(nodeKey(level, ref))
    if (i === undefined) return
    const next = withAncestorsOpen(L.tree, L.exp, i)
    L.exp = next
    setExp(next)
    setActive(nodeKey(level, ref))
    const s2 = assignSlots(L.tree, next, L.m.form)
    // In the outline a branch's own row is the first of its rows, so centering
    // the whole of an open branch taller than the box put the result's row
    // above it (the Tester's D-3): there the result's own row is centered.
    place(s2, { k: L.k, scrollTop: centeredScroll(s2.first[i], L.m.outline ? 1 : s2.count[i], L.k, L.m, s2.total) })
    nudgeX(i)
    boxRef.current?.focus({ preventScroll: true })
  }
  const reveal = (level: TreeLevel, ref: number, madeFor: FamilyModel) => {
    held.current = null
    if (madeFor !== model) return
    const L = live.current
    const el = boxRef.current
    if (L === null || L.still || el === null || size === null || !measured(el)) { held.current = { level, ref, model, at: null }; return }
    show(L, level, ref)
    held.current = { level, ref, model, at: size }
  }
  const revealRef = useRef(reveal)
  useLayoutEffect(() => { revealRef.current = reveal })
  useImperativeHandle(apiRef, () => ({ reveal: (lv, r, mf) => revealRef.current(lv, r, mf) }), [])
  // A held request is shown at the first layout that can show it: the tree
  // live (not the still) and its box re-measured at the size it now has; then
  // it is done once a layout finds the box at the size it was shown at. A
  // request made for another model never fires into this one (D-81).
  useLayoutEffect(() => {
    const h = held.current
    const L = live.current
    const el = boxRef.current
    if (h === null) return
    if (h.model !== model) { held.current = null; return }
    if (L === null || L.still || el === null || size === null || !measured(el)) return
    if (h.at !== null && h.at.w === size.w && h.at.h === size.h) { held.current = null; return }
    held.current = { ...h, at: size }
    show(L, h.level, h.ref)
  })
  // The row a handler showed, asked into view once at the size the box settles at.
  useLayoutEffect(() => {
    const o = asked.current
    const L = live.current
    const el = boxRef.current
    if (o === null) return
    if (L === null || L.still || el === null || size === null || o.tree !== L.tree || L.slots.first[o.node] < 0) { asked.current = null; return }
    if (!measured(el) || (o.at.w === size.w && o.at.h === size.h)) return
    asked.current = null
    const t = selectionScroll(L.slots, o.node, L.k, curTop(), L.m, true)
    if (Math.abs(t - curTop()) > 0.5) place(L.slots, { k: L.k, scrollTop: t })
  })
  // A close of full screen drops a held request: the result was asked for
  // in full screen, and the still never shows a selection.
  useEffect(() => { if (still) held.current = null }, [still])

  /** A press resolved by the box from the pressed element's index attribute. */
  const act = (target: EventTarget | null) => {
    const L = live.current
    const host = boxRef.current
    if (L === null || !(target instanceof Element) || host === null) return
    const el = target.closest('[data-n]')
    if (el === null || !host.contains(el)) return
    const i = Number(el.getAttribute('data-n'))
    const onTwisty = target.closest('[data-tw]') !== null
    const hasKids = L.tree.level[i] < 3 && L.tree.childCount[i] > 0
    if (hasKids && (onTwisty || L.active === i)) { setActive(nodeKey(L.tree.level[i] as TreeLevel, L.tree.ref[i])); toggle(i) }
    else select(i, true)
  }

  const zoomRef = useRef(zoomToK)
  useLayoutEffect(() => { zoomRef.current = zoomToK })

  // -- Native listeners: scroll, Ctrl wheel, WebKit pinch, touch pinch, and the
  // whole box brought into view on a press or focus (11.5).
  useEffect(() => {
    const el = boxRef.current
    // The still takes no listener (schema 11.10): a swipe on it moves the page.
    if (box === null || el === null || still) return
    let raf = 0
    const onScroll = () => {
      if (raf !== 0) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const L = live.current
        if (L === null || L.dirty) return
        const t = el.scrollTop
        if (Math.abs(t - L.top) <= 0.5) return
        asked.current = null
        L.top = t
        const a = viewOf(L.tree, L.slots, { k: L.k, scrollTop: t }, L.m)
        setView(v => ({ ...v, anchor: a.anchor }))
        setFresh(f => (f.size === 0 ? f : new Set()))
      })
    }
    const rel = (clientY: number) => clientY - el.getBoundingClientRect().top
    // A GESTURE ZOOMS FROM THE PITCH IT HAS ASKED FOR, NEVER FROM THE SNAPPED
    // PITCH DRAWN. A zoom within 6% of either end snaps to it, and a trackpad
    // pinch arrives as a train of wheel steps of a few percent each (Chromium
    // on a Mac or a Windows precision touchpad): taken from the drawn pitch,
    // every step from an end snapped back to it, and a slow pinch never left
    // full zoom or the floor. So the wheel carries the pitch asked for so far
    // (held to the floor and to full zoom, so nothing winds up past an end)
    // while the drawn pitch is still the one its last step drew. WebKit's
    // gesture and a two-finger pinch already ask from the pitch they began at.
    let wheel: { want: number; shown: number } | null = null
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      const L = live.current
      if (L === null) return
      const from = wheel !== null && wheel.shown === L.k ? wheel.want : L.k
      const want = clampK(from * Math.exp(-e.deltaY * 0.01), L.m)
      zoomRef.current(want, rel(e.clientY))
      wheel = { want, shown: L.k }
    }
    let gestureK = 0
    const onGestureStart = (e: Event) => { e.preventDefault(); gestureK = live.current?.k ?? 0 }
    const onGestureChange = (e: Event) => {
      e.preventDefault()
      const g = e as Event & { scale: number; clientY: number }
      if (live.current === null || gestureK <= 0) return
      zoomRef.current(gestureK * g.scale, rel(g.clientY))
    }
    const onGestureEnd = (e: Event) => e.preventDefault()
    let pinch: { d: number; k: number } | null = null
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const onTouchStart = (e: TouchEvent) => { if (e.touches.length === 2) pinch = { d: dist(e.touches), k: live.current?.k ?? 0 } }
    const onTouchMove = (e: TouchEvent) => {
      if (pinch === null || e.touches.length !== 2 || live.current === null || pinch.d <= 0) return
      e.preventDefault()
      zoomRef.current((pinch.k * dist(e.touches)) / pinch.d, rel((e.touches[0].clientY + e.touches[1].clientY) / 2))
    }
    const onTouchEnd = (e: TouchEvent) => { if (e.touches.length < 2) pinch = null }
    const wholeIntoView = () => {
      const r = el.getBoundingClientRect()
      if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: 'nearest' })
    }
    // When the box comes into view (FR-47, D-99). A mouse press brings it as
    // the press begins, and acts on the mark it began on (`drag.target`). A
    // touch or pen press brings it only once the press has acted, on its
    // click: scrolled as the press began (or on the focus the press gives the
    // box, which comes before its click), the page moved under the finger and
    // the click, taken where the finger lifted, landed on another mark. A
    // touch that becomes a pan or a pinch is cancelled, and brings nothing.
    let touchAt = -1
    const onPress = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') { touchAt = -1; wholeIntoView() } else touchAt = performance.now()
    }
    const onPressCancel = () => { touchAt = -1 }
    const onPressClick = () => { if (touchAt >= 0) { touchAt = -1; wholeIntoView() } }
    const onFocus = () => { if (touchAt < 0 || performance.now() - touchAt > TOUCH_PRESS_MS) wholeIntoView() }
    el.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('gesturestart', onGestureStart)
    el.addEventListener('gesturechange', onGestureChange)
    el.addEventListener('gestureend', onGestureEnd)
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
    el.addEventListener('pointerdown', onPress, true)
    el.addEventListener('pointercancel', onPressCancel, true)
    el.addEventListener('click', onPressClick)
    el.addEventListener('focus', onFocus)
    return () => {
      if (raf !== 0) cancelAnimationFrame(raf)
      el.removeEventListener('scroll', onScroll)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', onGestureStart)
      el.removeEventListener('gesturechange', onGestureChange)
      el.removeEventListener('gestureend', onGestureEnd)
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('pointerdown', onPress, true)
      el.removeEventListener('pointercancel', onPressCancel, true)
      el.removeEventListener('click', onPressClick)
      el.removeEventListener('focus', onFocus)
    }
  }, [box, still])
  // -- Pointer: a mouse drag pans one to one; a press that moved under 4px acts.
  const drag = useRef<{ x: number; y: number; sl: number; st: number; moved: number; target: EventTarget | null; id: number } | null>(null)
  const lastPointer = useRef('mouse')

  if (m === null || slots === null || culled === null) {
    // The same skeleton as the measured render, child for child, so the box
    // element React mounts here is the one it keeps (its listeners, focus and
    // scroll survive the first measurement).
    return (
      <div className="sr-ft-treeview">
        {null}
        <div className="sr-ft-boxwrap">
          <span ref={setProbe} className="sr-ft-remprobe" aria-hidden="true" />
          <div ref={attachBox} className="sr-ft-box" role="tree" aria-label={TREE_LABEL} tabIndex={still ? undefined : 0} inert={still} />
        </div>
      </div>
    )
  }

  const planeH = planeHeight(m, slots.total, k)
  const atFloorNow = k <= m.line + 0.01
  const atMaxNow = k >= m.kMax - 0.01
  const paths = edgePaths(culled, m)
  const svgTop = Math.max(0, culled.win0)
  const svgH = Math.max(1, Math.min(planeH, culled.win1) - svgTop)
  const mediaShown = model.mediaShown

  const labelOf = (n: Naming, two: boolean) => {
    const nm = <span className={`sr-ft-nm${n.leadItalic ? ' is-sci' : ''}`}>{n.lead}</span>
    return two && n.alt !== null ? (
      <span className="sr-ft-names">{nm}<span className={`sr-ft-alt${n.altItalic ? ' is-sci' : ''}`}>{n.alt}</span></span>
    ) : nm
  }

  const marks = culled.marks.map(mk => {
    const lv = tree.level[mk.node]
    const x = xOf(m, mk.depth)
    const w = widthOf(m, mk.depth)
    const i = mk.node
    const nm = namesOfNode(tree, index, i)
    const naming = nameOf(LEVELS[lv], nm.common, nm.scientific, names)
    const open = isOpen(tree, drawnExp, i)
    const isActive = i === shownActive
    const H = mk.two ? m.twoLine : m.line
    const leaf = tree.leaves[i]
    const setBack = tree.off[i] === 1
    // A set-back node says so in words (FR-14, FR-30): an off-list species in
    // place of its media words, an empty branch after its figures.
    const figures = lv === 3
      ? (setBack ? OFF_LIST_SUFFIX : mediaShown && leaf !== null ? `, ${mediaWords(leaf.kinds ?? 0).toLowerCase()}` : '')
      : `, ${nodeFigures(LEVELS[lv] as 'order' | 'family' | 'genus', tree.seen[i], tree.world[i])}${setBack ? OFF_LIST_SUFFIX : ''}`
    const style: CSSProperties = { left: x, top: mk.c - H / 2, width: lv === 3 || m.outline ? w : Math.max(4 * m.rem, w), height: H }
    return (
      <div
        key={`n${i}`}
        id={`${uid}-n-${i}`}
        role="treeitem"
        aria-level={lv + 1}
        aria-expanded={lv < 3 ? open : undefined}
        aria-selected={isActive}
        aria-setsize={setSizeOf(tree, i)}
        aria-posinset={tree.posInSet[i]}
        aria-label={`${LEVEL_WORDS[LEVELS[lv]]}, ${namingWords(naming)}${figures}`}
        data-n={i}
        className={`sr-ft-node sr-ft-node--${'ofgs'[lv]}${isActive ? ' is-active' : ''}${!isActive && mk.onPath ? ' is-path' : ''}${fresh.has(i) ? ' is-new' : ''}${setBack ? ' is-off' : ''}`}
        style={style}
      >
        {lv === 3 ? (
          <>
            {labelOf(naming, mk.two)}
            {mediaShown && leaf !== null && !setBack ? <span aria-hidden="true" className="sr-ft-leafmedia"><MediaPresenceCell media={presence(leaf.kinds)} /></span> : null}
          </>
        ) : (
          <>
            <span className="sr-ft-chip">
              <span className="sr-ft-tw" data-tw="">
                <ChevronRight size={12} strokeWidth={2.6} aria-hidden="true" />
              </span>
              {labelOf(naming, mk.two)}
              <span className="sr-ft-ct"><b>{formatCount(tree.seen[i])}</b>{lv < 2 ? `/${formatCount(tree.world[i])}` : null}</span>
            </span>
            {open && !m.outline ? <span className="sr-ft-leader" /> : null}
          </>
        )}
      </div>
    )
  })

  const tools = (
    <>
      <span className="sr-ft-toolgroup">
        {/* At its limit a zoom tool is aria-disabled, never natively disabled:
            it stays focusable and a press is a no-op, so pressing it to its
            limit by keyboard leaves focus on it (D-38(b), QA-80). Zoom out's
            limit is one line per row; Fit's is the tree already fitted. */}
        <Button type="button" className="sr-ft-tool sr-ft-tool--icon sr-touch-target" aria-label={ZOOM_OUT} aria-disabled={atFloorNow} onClick={() => { if (!atFloorNow) zoomBy(1 / ZOOM_STEP, null) }}>
          <ZoomOut size={15} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" />
          <span className="cap">{ZOOM_OUT}</span>
        </Button>
        <span className="sr-ft-zoomval" aria-hidden="true">{zoomPercent(zoomFigure(k, m) / 100)}</span>
        <Button type="button" className="sr-ft-tool sr-ft-tool--icon sr-touch-target" aria-label={ZOOM_IN} aria-disabled={atMaxNow} onClick={() => { if (!atMaxNow) zoomBy(ZOOM_STEP, null) }}>
          <ZoomIn size={15} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" />
          <span className="cap">{ZOOM_IN}</span>
        </Button>
        <Button type="button" className="sr-ft-tool sr-touch-target" aria-label={FIT_LABEL} aria-disabled={fitDone} onClick={fit}>
          <Scan size={14} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" />
          <span className="t">{FIT}</span>
          <span className="cap">{FIT}</span>
        </Button>
      </span>
      {/* Named explicitly: the visible word is the long label or the short
          caption by tier, and the name stays the same at every width. Expand
          all lands where Collapse all does, at full zoom from the top, the
          selection kept (FR-46, D-99). */}
      <Button type="button" className="sr-ft-tool sr-touch-target" aria-label={EXPAND_ALL} onClick={() => setAll(fullExpansion(tree))}>
        <ChevronsUpDown size={14} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" />
        <span className="t">{EXPAND_ALL}</span>
        <span className="cap">{EXPAND}</span>
      </Button>
      <Button type="button" className="sr-ft-tool sr-touch-target" aria-label={COLLAPSE_ALL} onClick={() => setAll(NO_EXPANSION)}>
        <ChevronsDownUp size={14} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" />
        <span className="t">{COLLAPSE_ALL}</span>
        <span className="cap">{COLLAPSE}</span>
      </Button>
      <Button type="button" className="sr-ft-tool sr-touch-target" aria-label={RESET_LABEL} onClick={reset}>
        <RotateCcw size={14} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" />
        <span className="t">{RESET}</span>
        <span className="cap">{RESET}</span>
      </Button>
    </>
  )

  return (
    <div className="sr-ft-treeview" data-form={m.form}>
      {toolsEl !== null && !still ? createPortal(tools, toolsEl) : null}
      {/* The still (schema 11.10): the wrapper is a named image that opens on a
          press anywhere; the box inside is inert, with no tab stop, no
          active-descendant and no listener. The opener row after the host is
          the keyboard and assistive path. */}
      <div
        className={still ? `sr-ft-boxwrap is-still${stillV !== null && stillV.cut ? ' is-cut' : ''}` : 'sr-ft-boxwrap'}
        role={still ? 'img' : undefined}
        aria-label={still ? stillLabel : undefined}
        onClick={still ? onOpen : undefined}
      >
        <span ref={setProbe} className="sr-ft-remprobe" aria-hidden="true" />
        <div
          ref={attachBox}
          className={`sr-ft-box${dragging ? ' is-dragging' : ''}`}
          data-form={m.form}
          role="tree"
          aria-label={TREE_LABEL}
          aria-describedby={still ? undefined : descId}
          inert={still}
          aria-activedescendant={!still && activeNode >= 0 && culled.marks.some(x => x.node === activeNode) ? `${uid}-n-${activeNode}` : undefined}
          tabIndex={still ? undefined : 0}
          onKeyDown={still ? undefined : e => {
            const L = live.current
            if (e.target !== e.currentTarget || L === null) return
            const a = keyAction(L.tree, L.slots, L.exp, L.active, e.key)
            if (a === null) return
            e.preventDefault()
            if (a.kind === 'zoom') zoomBy(a.dir > 0 ? ZOOM_STEP : 1 / ZOOM_STEP, null)
            else if (a.kind === 'fit') fit()
            else if (a.kind === 'toggle') toggle(a.node)
            else if (a.kind === 'select') select(a.node, false)
            else {
              const target = readoutRef.current?.querySelector<HTMLElement>('.sr-birdname-link, a, button')
              target?.focus()
            }
          }}
          onPointerDown={still ? undefined : e => {
            lastPointer.current = e.pointerType
            if (e.pointerType !== 'mouse' || e.button !== 0) return
            const b = e.currentTarget
            const r = b.getBoundingClientRect()
            if (e.clientX - r.left > b.clientWidth || e.clientY - r.top > b.clientHeight) return
            drag.current = { x: e.clientX, y: e.clientY, sl: b.scrollLeft, st: b.scrollTop, moved: 0, target: e.target, id: e.pointerId }
            b.setPointerCapture?.(e.pointerId)
          }}
          onPointerMove={still ? undefined : e => {
            const d = drag.current
            if (d === null || e.pointerId !== d.id) return
            const dx = e.clientX - d.x, dy = e.clientY - d.y
            d.moved = Math.max(d.moved, Math.abs(dx), Math.abs(dy))
            if (d.moved >= 4 && !dragging) setDragging(true)
            e.currentTarget.scrollLeft = d.sl - dx
            e.currentTarget.scrollTop = d.st - dy
          }}
          onPointerUp={still ? undefined : e => {
            const d = drag.current
            drag.current = null
            setDragging(false)
            if (d !== null && d.moved < 4) act(d.target ?? e.target)
          }}
          onPointerCancel={still ? undefined : () => { drag.current = null; setDragging(false) }}
          onLostPointerCapture={still ? undefined : () => { drag.current = null; setDragging(false) }}
          onClick={still ? undefined : e => { if (lastPointer.current !== 'mouse') act(e.target) }}
          onDoubleClick={still ? undefined : e => {
            if ((e.target as Element).closest('[data-n]') !== null) return
            zoomBy(ZOOM_STEP, e.clientY - e.currentTarget.getBoundingClientRect().top)
          }}
        >
          {!m.outline ? (
            <div className="sr-ft-colhead" aria-hidden="true" style={{ width: m.planeW }}>
              {COLUMN_HEADS.map((h, d) => (
                <span key={h.label} style={{ left: m.xs[d] + (d === 3 ? 6 : 4) }}>
                  {h.label}{h.seenWorld ? <em>{SEEN_WORLD}</em> : null}
                </span>
              ))}
            </div>
          ) : null}
          <div className="sr-ft-plane" style={{ width: m.planeW, height: planeH }}>
            {!m.outline ? (
              <>
                <div className="sr-ft-lane" style={{ left: 0, width: m.xs[1] - m.linkW / 2 }} />
                <div className="sr-ft-lane" style={{ left: m.xs[2] - m.linkW / 2, width: m.xs[3] - m.xs[2] }} />
              </>
            ) : null}
            <svg className="sr-ft-edges" aria-hidden="true" width={m.planeW} height={svgH} viewBox={`0 ${svgTop} ${m.planeW} ${svgH}`} style={{ top: svgTop }}>
              <path className="e-line" d={paths.line} />
              <path className="e-path" d={paths.path} />
              {/* Set-back marks' edges and lineage, dashed (design-spec 2). */}
              {tree.offList ? (
                <>
                  <path className="e-line-off" d={paths.lineOff} />
                  <path className="e-path-off" d={paths.pathOff} />
                </>
              ) : null}
            </svg>
            {marks}
          </div>
        </div>
        <span id={descId} className="sr-only">{TREE_DESCRIPTION}</span>
      </div>
      {still ? null : <Readout
        refEl={readoutRef}
        tree={tree}
        index={index}
        node={activeNode}
        famOf={famOf}
        mediaShown={mediaShown}
        open={activeNode >= 0 && isOpen(tree, effExp, activeNode)}
        codeFor={codeFor}
        onOpenSpecies={onOpenSpecies}
        onSelect={i => { select(i, false); boxRef.current?.focus({ preventScroll: true }) }}
        onToggle={toggle}
        onFocusBranch={focusBranch}
      />}
    </div>
  )
}

interface ReadoutProps {
  refEl: RefObject<HTMLDivElement | null>
  tree: DrawnTree
  index: FamilyIndex
  node: number
  famOf: { fam: Map<number, FamilyNode>; ord: Map<number, OrderNode> }
  mediaShown: boolean
  open: boolean
  codeFor: (name: string) => string | undefined
  onOpenSpecies?: (commonName: string) => void
  onSelect: (i: number) => void
  onToggle: (i: number) => void
  onFocusBranch: (i: number) => void
}

/** The readout (design-spec 9.9): a region named "Selected" after the box,
 *  rendered from first paint, no live semantics. */
function Readout({ refEl, tree, index, node, famOf, mediaShown, open, codeFor, onOpenSpecies, onSelect, onToggle, onFocusBranch }: ReadoutProps) {
  const eyebrow = (t: string) => <p className="sr-ft-eyebrow">{t}</p>
  const anc = (label: string, i: number) => {
    const n = namesOfNode(tree, index, i)
    const a = nameOf(LEVELS[tree.level[i]], n.common, n.scientific, 'common')
    return (
      <div className="sr-ft-ro-row" key={label}>
        <dt>{label}</dt>
        <dd>
          <Button type="button" className={`sr-ft-ro-anc${a.leadItalic ? ' is-sci' : ''}`} onClick={() => onSelect(i)}>{a.lead}</Button>
        </dd>
      </div>
    )
  }
  // The off-list state's one line (design-spec 4), inside the identity part.
  const stateLine = <p className="sr-ft-ro-state">{NOT_ON_LIST_LABEL}</p>
  const ident = (kind: string, i: number) => {
    const n = namesOfNode(tree, index, i)
    const b = nameOf(LEVELS[tree.level[i]], n.common, n.scientific, 'both')
    const setBack = tree.off[i] === 1
    return (
      <div className={setBack ? 'ro-id is-off' : 'ro-id'}>
        {eyebrow(kind)}
        <p className={`sr-ft-ro-name${b.leadItalic ? ' is-sci' : ''}`}>{b.lead}</p>
        {b.alt !== null ? <p className={`sr-ft-ro-sci${b.altItalic ? '' : ' is-upright'}`}>{b.alt}</p> : null}
        {setBack ? stateLine : null}
      </div>
    )
  }
  const actions = (i: number) => (
    <div className="sr-ft-ro-actions ro-actions">
      <Button type="button" className="sr-ft-tool sr-touch-target" onClick={() => onToggle(i)}>
        {open ? <ChevronsDownUp size={14} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" /> : <ChevronsUpDown size={14} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" />}
        <span className="t">{open ? COLLAPSE : EXPAND}</span>
      </Button>
      <Button type="button" className="sr-ft-tool sr-touch-target" onClick={() => onFocusBranch(i)}>
        <Focus size={14} strokeWidth={2.2} className="sr-ft-tool-glyph" aria-hidden="true" />
        <span className="t">{FOCUS}</span>
      </Button>
    </div>
  )
  const shareFig = (seen: number, world: number, unit: 'species' | 'families', part: 'ro-figs' | 'ro-detail') => {
    const p = worldShareParts(seen, world, unit)
    return (
      <div className={`sr-ft-ro-fig ${part}`}>
        <div className="sr-ft-ro-figline">
          <span><b>{p.seen}</b>{p.rest}</span>
          <span className="sr-ft-ro-pct">{share(seen, world)}</span>
        </div>
        <span className={seen > 0 ? 'sr-ft-bar' : 'sr-ft-bar is-zero'} aria-hidden="true"><i style={{ '--w': barWidth(seen, world) } as CSSProperties} /></span>
      </div>
    )
  }

  let body: ReactNode
  let rest = false
  if (node < 0) {
    rest = true
    body = (
      <>
        <div><div className="ro-id">{eyebrow(NOTHING_SELECTED)}<p className="sr-ft-ro-rest">{NOTHING_SENTENCE}</p></div></div>
        <div><p className="sr-ft-ro-rest ro-detail">{HINT_REST}</p></div>
      </>
    )
  } else {
    const lv = tree.level[node]
    if (lv === 3) {
      const leaf = tree.leaves[node]!
      const g = tree.parent[node], f = tree.parent[g], o = tree.parent[f]
      // Off the list (FR-15): hasEntry false and no open-species handler, so
      // the name is plain text; its two marks from the asset's code; no media.
      const offList = leaf.off === true
      body = (
        <>
          <div>
            <div className={offList ? 'ro-id is-off' : 'ro-id'}>
              {eyebrow(LEVEL_WORDS.species)}
              <BirdName
                commonName={leaf.name}
                scientificName={leaf.sci !== '' ? leaf.sci : undefined}
                taxonCode={offList ? index.codes[leaf.seq] : codeFor(leaf.name)}
                hasEntry={!offList}
                onOpenSpecies={offList ? undefined : onOpenSpecies}
                showSci
                size="lg"
              />
              {offList ? stateLine : null}
            </div>
          </div>
          <div><dl className="sr-ft-ro-list ro-lineage">{anc(LEVEL_WORDS.genus, g)}{anc(LEVEL_WORDS.family, f)}{anc(LEVEL_WORDS.order, o)}</dl></div>
          <div>
            {mediaShown && !offList ? (
              <div className="sr-ft-ro-media ro-figs"><MediaPresenceCell media={presence(leaf.kinds)} /><span>{mediaWords(leaf.kinds ?? 0)}</span></div>
            ) : null}
          </div>
        </>
      )
    } else if (lv === 2) {
      const p = speciesSeenParts(tree.seen[node])
      body = (
        <>
          <div>{ident(LEVEL_WORDS.genus, node)}<div className="sr-ft-ro-figline ro-figs"><span><b>{p.n}</b>{p.rest}</span></div></div>
          <div><dl className="sr-ft-ro-list ro-lineage">{anc(LEVEL_WORDS.family, tree.parent[node])}{anc(LEVEL_WORDS.order, tree.parent[tree.parent[node]])}</dl></div>
          <div>{actions(node)}</div>
        </>
      )
    } else if (lv === 1) {
      const fam = famOf.fam.get(tree.ref[node])!
      const famName = index.families[tree.ref[node]].name
      const href = bowFamilyHref(index.families[tree.ref[node]].code)
      body = (
        <>
          <div>{ident(LEVEL_WORDS.family, node)}<dl className="sr-ft-ro-list ro-lineage">{anc(LEVEL_WORDS.order, tree.parent[node])}</dl></div>
          <div>
            {shareFig(fam.seen, fam.world, 'species', 'ro-figs')}
            {mediaShown && fam.withKind !== null && fam.items !== null ? (
              <dl className="sr-ft-ro-list ro-detail">
                {KIND_KEYS.map((kk, ki) => {
                  const r = kindRowParts(kk, fam.withKind![ki], fam.items![ki])
                  return (
                    <div className="sr-ft-ro-row" key={kk}>
                      <dt>{KIND_COPY[kk].column}</dt>
                      <dd><b>{r.n}</b>{r.rest}{r.items !== null ? <span>{r.items}</span> : null}</dd>
                    </div>
                  )
                })}
              </dl>
            ) : null}
          </div>
          <div>
            {actions(node)}
            {href !== null ? (
              <div className="sr-ft-ro-links ro-detail">
                <OutboundLink href={href} className="sr-ft-out" aria-label={bowLinkLabel(famName)}>
                  {BOW_LINK_TEXT}<ExternalLink size={12} strokeWidth={2.2} aria-hidden="true" />
                </OutboundLink>
              </div>
            ) : null}
          </div>
        </>
      )
    } else {
      const ord = famOf.ord.get(tree.ref[node])!
      body = (
        <>
          <div>{ident(LEVEL_WORDS.order, node)}</div>
          <div>{shareFig(ord.seen, ord.world, 'species', 'ro-figs')}{shareFig(ord.familiesSeen, ord.familiesWorld, 'families', 'ro-detail')}</div>
          <div>{actions(node)}</div>
        </>
      )
    }
  }
  return (
    <div ref={refEl} className="sr-ft-readout" role="region" aria-label={READOUT_LABEL}>
      <div key={node} className={`sr-ft-ro-body${rest ? ' is-rest' : ''}${node >= 0 ? ' is-in' : ''}`}>{body}</div>
    </div>
  )
}
