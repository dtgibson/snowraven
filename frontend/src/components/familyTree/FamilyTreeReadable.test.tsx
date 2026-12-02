// @vitest-environment jsdom
//
// THE TREE IS ALWAYS READABLE (family-tree-unseen-branches design-spec 9; D-112).
// The component half of the rule that the tree is never drawn smaller than one
// readable line per row, at EVERY way a person can reach a zoom, not at one
// button. The 1.0.80 fix moved Expand all's landing and left every other way
// into the same state (Zoom out held, the minus key, a pinch, the wheel, Fit,
// Focus, a kept view), which is how the third device report arrived.
//
// ONE ROSTER, `WAYS`, lists the ways the zoom or the open set changes on the
// real component (the real handlers and listeners, the real layout). Every way
// is run on each tree, and after it one function, `holds`, asserts:
//   - the pitch read back from the drawing (the distance between rows) is at
//     least one line per row and at most full zoom, and the readout's figure
//     is never under the floor's share, at EVERY commit the way made, read by
//     a MutationObserver, never only at the last one;
//   - nothing folded: no count, no dot, no element standing for a run; every
//     mark is a tree item with a name;
//   - the box holds named rows: at least the smaller of the tree's rows and
//     the rows the box holds at full zoom.
// A way added to the tree later with no entry in `WAYS` is a gap in this file.
//
// jsdom has no layout, so the box's size is a shim and every reading is of the
// positions the component writes (each mark's `top` and the plane's height),
// which is the layout itself; what an engine then paints is the real-engine
// harness's (`website/tools/verify/verify-family-tree.mjs`, leg 18).

import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState, type Ref } from 'react'
import { render, cleanup, fireEvent, act, within } from '@testing-library/react'
import FamilyTreeDiagram, { type DiagramApi, type TreeSession } from './FamilyTreeDiagram'
import { fullRosterModel, obsRow, readFamilyIndex, speciesNames } from '../../test/familyTreeCorpus'
import { deriveFirstSightings } from '../../lib/lifeLists'
import { deriveRegionIndex } from '../../lib/lifeListsRegion'
import { deriveScope, deriveYearColumns } from '../../lib/familyTreeScope'
import { NO_MEDIA_CONSTRAINTS, buildFamilyModel, worldCounts, type FamilyModel } from '../../lib/familyTreeModel'
import { fullExpansion, buildDrawnTree, metricsFor, usableHeight, type Metrics, type TreeView } from '../../lib/familyTreeLayout'
import type { NamesState } from '../../lib/familyTreeNames'
import { FIT_LABEL, HINT_REST } from '../../lib/familyTreeCopy'

const INDEX = readFamilyIndex()
const ALL = speciesNames(INDEX)

function rosterModel(names: readonly string[], offList: boolean): FamilyModel {
  const obs = names.map((n, i) => obsRow(n, '2024-05-01', `S${9000000000 + i}`))
  const firsts = deriveFirstSightings(obs)
  const base = { observations: obs, mlRows: null, firsts, index: deriveRegionIndex(obs), columns: deriveYearColumns(obs, null) }
  return buildFamilyModel({
    index: INDEX, world: worldCounts(INDEX, firsts), scope: deriveScope(base, null, null, null), firsts,
    escapees: new Set(), includeEscapees: true, media: NO_MEDIA_CONSTRAINTS, mediaReadable: false, scopeFiltered: false, offList,
  })
}
/** Every 40th species: a tree far taller than any box here, in many orders. */
const MANY = rosterModel(ALL.filter((_n, i) => i % 40 === 0), false)
/** Six species, the option off and on (on: the whole classification, grayed). */
const SIX_NAMES = [ALL[30], ALL[2000], ALL[2001], ALL[6500], ALL[9000], ALL[11000]]
const SIX = rosterModel(SIX_NAMES, false)
const SIX_ON = rosterModel(SIX_NAMES, true)
const EVERY = fullRosterModel(INDEX)

// -- The box's size, and the observer that reports it -------------------------------
const dims = { w: 1100, h: 424 }
let observers: (() => void)[] = []
function layoutShims(w = 1100, h = 424) {
  dims.w = w; dims.h = h
  observers = []
  const size = (el: Element, wide: boolean) => (el.classList.contains('sr-ft-box') ? (wide ? dims.w : dims.h) : 0)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return size(this, true) })
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) { return size(this, false) })
  vi.stubGlobal('ResizeObserver', class {
    private cb: () => void
    constructor(cb: () => void) { this.cb = cb; observers.push(cb) }
    observe() { queueMicrotask(() => this.cb()) }
    disconnect() { observers = observers.filter(o => o !== this.cb) }
  })
}
/** The box resized (a rotation, full screen, a window drag): its observer fires. */
async function resize(w: number, h: number) {
  dims.w = w; dims.h = h
  await act(async () => { for (const o of [...observers]) o() })
  await flush()
}
const flush = () => act(async () => { await new Promise(r => setTimeout(r, 0)) })

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

interface HostProps {
  model: FamilyModel
  names?: NamesState
  stillTier?: boolean
  still?: boolean
  showing?: boolean
  initial?: TreeSession
  onSession?: (s: TreeSession) => void
  apiRef?: Ref<DiagramApi>
}
const ARRIVAL: TreeSession = { exp: null, active: null, view: { zoom: 1, anchor: null } }
function Host({ model, names = 'common', stillTier = false, still = false, showing = true, initial = ARRIVAL, onSession, apiRef }: HostProps) {
  const [tools, setTools] = useState<HTMLElement | null>(null)
  return (
    <>
      <div ref={setTools} role="toolbar" aria-label="View tools" />
      <FamilyTreeDiagram
        model={model} index={INDEX} names={names} stillTier={stillTier} initial={initial} onSession={onSession ?? (() => {})}
        showing={showing} still={still} onOpen={() => {}} stillLabel="The still" toolsEl={tools} apiRef={apiRef ?? (() => {})}
        codeFor={() => undefined}
      />
    </>
  )
}

// -- Reading the drawing -----------------------------------------------------------
const box = () => document.querySelector<HTMLElement>('.sr-ft-box')!
const plane = () => document.querySelector<HTMLElement>('.sr-ft-plane')
const tool = (name: string) => within(document.querySelector<HTMLElement>('[role="toolbar"]')!).getByRole('button', { name }) as HTMLButtonElement
const zoomText = () => document.querySelector('.sr-ft-zoomval')?.textContent ?? null
/** The metrics the component is laid out with, from the shimmed box (jsdom's root font size reads as 16). */
const metrics = (names: NamesState = 'common', stillTier = false, still = false): Metrics =>
  metricsFor({ rem: 16, boxW: dims.w, boxH: dims.h, both: names === 'both', stillTier, still })
/** Each row-owning mark's middle on the plane: every item in the outline; a
 *  species or a closed branch in the columns form. Sorted. */
function rowMiddles(): number[] {
  const outline = box().getAttribute('data-form') === 'outline'
  const sel = outline ? '[role="treeitem"]' : '.sr-ft-node--s, [role="treeitem"][aria-expanded="false"]'
  return [...box().querySelectorAll<HTMLElement>(sel)].map(e => parseFloat(e.style.top) + parseFloat(e.style.height) / 2).sort((a, b) => a - b)
}
/** The least distance between two rows' names as drawn, or null with fewer
 *  than two rows mounted. In the columns form a row cut by the box's edge
 *  draws its name in the part still showing, so this can be under the pitch;
 *  it is never under a line. */
function leastGap(): number | null {
  const c = rowMiddles()
  let least: number | null = null
  for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1]; if (least === null || d < least) least = d }
  return least
}
/** The pitch as drawn: the middle of the distances between rows (rows away
 *  from the box's edges are exactly a pitch apart). */
function drawnPitch(): number | null {
  const c = rowMiddles()
  const gaps: number[] = []
  for (let i = 1; i < c.length; i++) gaps.push(c[i] - c[i - 1])
  gaps.sort((a, b) => a - b)
  return gaps.length === 0 ? null : gaps[Math.floor(gaps.length / 2)]
}
/** Elements that would stand for a run of rows, or for anything but a named node. */
const FOLDED = '.sr-ft-bundle, [data-last], .e-dot, .e-dot-off, [title="Zoom in to this part of the tree"]'

interface Frame { readonly pitch: number | null; readonly least: number | null; readonly zoom: string | null; readonly folded: number; readonly unnamed: number }
function frame(): Frame {
  const p = plane()
  if (p === null) return { pitch: null, least: null, zoom: null, folded: 0, unnamed: 0 }
  const marks = [...p.querySelectorAll('[data-n]')]
  return {
    pitch: drawnPitch(), least: leastGap(), zoom: zoomText(), folded: document.querySelectorAll(FOLDED).length,
    unnamed: marks.filter(e => e.getAttribute('role') !== 'treeitem' || (e.querySelector('.sr-ft-nm')?.textContent ?? '') === '').length,
  }
}
/** Every commit's frame, from mount on: a frame drawn under the floor and then corrected is seen here. */
function watch(): { frames: Frame[]; stop: () => void } {
  const frames: Frame[] = []
  const mo = new MutationObserver(() => frames.push(frame()))
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] })
  return { frames, stop: () => mo.disconnect() }
}
/** The one assertion every way ends on. Returns how many frames it read. */
function holds(frames: readonly Frame[], m: Metrics, label: string): number {
  const all = [...frames, frame()]
  const floorShare = Math.round((m.line / m.kMax) * 100)
  let pitched = 0
  for (const f of all) {
    expect(f.folded, `${label}: a count or a dot is drawn`).toBe(0)
    expect(f.unnamed, `${label}: a mark that is not a named tree item`).toBe(0)
    if (f.pitch !== null && f.least !== null) {
      pitched++
      expect(f.least, `${label}: names ${f.least}px apart, under one line (${m.line}px)`).toBeGreaterThanOrEqual(m.line - 0.01)
      expect(f.pitch, `${label}: a pitch of ${f.pitch}px, under one line (${m.line}px)`).toBeGreaterThanOrEqual(m.line - 0.01)
      expect(f.pitch, `${label}: over full zoom`).toBeLessThanOrEqual(m.kMax + 0.01)
    }
    if (f.zoom !== null) {
      expect(parseInt(f.zoom, 10), `${label}: the readout ${f.zoom} is under the floor's share ${floorShare}%`).toBeGreaterThanOrEqual(floorShare)
      expect(parseInt(f.zoom, 10)).toBeLessThanOrEqual(100)
    }
  }
  // The box holds named rows now: the smaller of the tree's rows and what the box holds at full zoom.
  const p = plane()!
  const k = drawnPitch() ?? m.kMax
  const rows = Math.max(1, Math.round((parseFloat(p.style.height) - m.padTop - m.padBot) / k))
  const top = box().scrollTop
  const inBox = rowMiddles().filter(c => c >= top - 0.01 && c <= top + m.boxH - m.headH + 0.01).length
  expect(inBox, `${label}: ${inBox} named rows in the box`).toBeGreaterThanOrEqual(Math.min(rows, Math.floor(usableHeight(m) / m.kMax)))
  expect(document.querySelector('.sr-ft-ro-rest.ro-detail')?.textContent ?? HINT_REST).toBe(HINT_REST)
  return pitched
}

async function mount(props: HostProps, w = 1100, h = 424) {
  layoutShims(w, h)
  const w0 = watch()
  const r = render(<Host {...props} />)
  await flush()
  await flush()
  expect(plane(), 'the tree drew').not.toBeNull()
  return { ...r, w0 }
}
const key = async (k: string, times = 1) => { for (let i = 0; i < times; i++) fireEvent.keyDown(box(), { key: k }); await flush() }
const press = async (name: string, times = 1) => { for (let i = 0; i < times; i++) fireEvent.click(tool(name)); await flush() }
/** A mouse press on a mark: its pointerdown and pointerup on the box. */
async function pressMark(el: Element) {
  fireEvent.pointerDown(el, { pointerType: 'mouse', button: 0, pointerId: 1 })
  fireEvent.pointerUp(el, { pointerType: 'mouse', button: 0, pointerId: 1 })
  await flush()
}
const gesture = (type: string, scale: number) => {
  const e = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(e, { scale, clientY: 100 })
  box().dispatchEvent(e)
}
const touches = (type: string, pts: [number, number][]) => {
  const e = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(e, { touches: pts.map(([clientX, clientY]) => ({ clientX, clientY })) })
  box().dispatchEvent(e)
}
const firstOrder = () => box().querySelector<HTMLElement>('[role="treeitem"][aria-level="1"]')!
const readout = () => document.querySelector<HTMLElement>('.sr-ft-readout')!

interface Ctx { readonly rerender: (ui: React.ReactElement) => void; readonly props: HostProps }
interface Way {
  readonly name: string
  readonly run: (c: Ctx) => Promise<void>
  /** The metrics after the way, where it changes the box, the form or Names. */
  readonly after?: () => Metrics
  /** Other metrics the way passes through before it ends (a Names state or a tier it leaves). */
  readonly through?: () => Metrics[]
}
const WAYS: Way[] = [
  { name: 'the Zoom out tool, pressed to its limit and past it', run: async () => { await press('Zoom out', 6) } },
  { name: 'the minus key, held', run: async () => { await key('-', 25) } },
  { name: 'the underscore key, held', run: async () => { await key('_', 25) } },
  { name: 'the Zoom in tool after the floor', run: async () => { await press('Zoom out', 4); await press('Zoom in', 1) } },
  { name: 'Ctrl with the wheel, out', run: async () => { for (let i = 0; i < 30; i++) fireEvent.wheel(box(), { ctrlKey: true, deltaY: 240, clientY: 120 }); await flush() } },
  { name: 'Command with the wheel, out, in small trackpad steps', run: async () => { for (let i = 0; i < 400; i++) fireEvent.wheel(box(), { metaKey: true, deltaY: 9, clientY: 60 }); await flush() } },
  { name: 'a WebKit trackpad pinch out to nothing', run: async () => { gesture('gesturestart', 1); for (const s of [0.8, 0.4, 0.1, 0.01, 0.0001]) gesture('gesturechange', s); gesture('gestureend', 0.0001); await flush() } },
  { name: 'a two-finger pinch out to nothing', run: async () => { touches('touchstart', [[100, 100], [400, 400]]); for (const d of [300, 200, 80, 10, 1]) touches('touchmove', [[200, 200], [200 + d, 200 + d]]); touches('touchend', []); await flush() } },
  { name: 'the Fit tool', run: async () => { await press(FIT_LABEL) } },
  { name: 'the zero key', run: async () => { await key('0') } },
  { name: 'Fit after Expand all', run: async () => { await press('Expand all'); await press(FIT_LABEL) } },
  { name: 'Fit after Collapse all', run: async () => { await press('Collapse all'); await press(FIT_LABEL) } },
  { name: 'Zoom out held, then Fit, then Zoom out again', run: async () => { await press('Zoom out', 5); await press(FIT_LABEL); await press('Zoom out', 5) } },
  {
    name: 'Focus on the first order, from the floor',
    run: async () => { await press('Zoom out', 4); await pressMark(firstOrder()); fireEvent.click(within(readout()).getByRole('button', { name: 'Focus' })); await flush() },
  },
  {
    name: 'Focus on an order after Expand all',
    run: async () => { await press('Expand all'); await pressMark(firstOrder()); fireEvent.click(within(readout()).getByRole('button', { name: 'Focus' })); await flush() },
  },
  { name: 'a press on a branch\'s arrow at the floor', run: async () => { await press('Zoom out', 4); await pressMark(firstOrder().querySelector('[data-tw]')!) } },
  { name: 'two presses on a branch at the floor: select, then open or close', run: async () => { await press('Zoom out', 4); await pressMark(firstOrder()); await pressMark(firstOrder()) } },
  { name: 'Enter on a branch at the floor', run: async () => { await press('Zoom out', 4); await key('ArrowDown'); await key('Enter') } },
  { name: 'Expand all at the floor', run: async () => { await press('Zoom out', 4); await press('Expand all') } },
  { name: 'Collapse all at the floor', run: async () => { await press('Zoom out', 4); await press('Collapse all') } },
  { name: 'Reset at the floor', run: async () => { await press('Zoom out', 4); await press('Reset the tree') } },
  { name: 'a double-click on empty space', run: async () => { fireEvent.doubleClick(box(), { clientY: 200 }); await flush() } },
  { name: 'rotation at the floor: a short, wide box', run: async () => { await press('Zoom out', 4); await resize(1400, 260) }, after: () => metrics() },
  { name: 'full screen at the floor: a tall box', run: async () => { await press('Zoom out', 4); await resize(1100, 1900) }, after: () => metrics() },
  { name: 'the other form at the floor: the box narrowed under 54rem', run: async () => { await press('Zoom out', 4); await resize(400, 600) }, after: () => metrics() },
  { name: 'the other form and back, at the floor', run: async () => { await press('Zoom out', 4); await resize(400, 600); await resize(1100, 424) } },
  {
    name: 'Names from Both to one name at Both\'s floor (a kept fraction under the new floor\'s share)',
    run: async c => { c.rerender(<Host {...c.props} names="both" />); await flush(); await press('Zoom out', 4); c.rerender(<Host {...c.props} names="common" />); await flush() },
    through: () => [metrics('both')],
  },
  { name: 'Names to Both at the floor', run: async c => { await press('Zoom out', 4); c.rerender(<Host {...c.props} names="both" />); await flush() }, after: () => metrics('both') },
  { name: 'Names to scientific at the floor', run: async c => { await press('Zoom out', 4); c.rerender(<Host {...c.props} names="scientific" />); await flush() } },
  { name: 'the still tier entered at the floor (full zoom grows, the kept fraction with it)', run: async c => { await press('Zoom out', 4); c.rerender(<Host {...c.props} stillTier />); await flush() }, after: () => metrics('common', true) },
  { name: 'the still tier left at its floor', run: async c => { c.rerender(<Host {...c.props} stillTier />); await flush(); await press('Zoom out', 4); c.rerender(<Host {...c.props} />); await flush() }, through: () => [metrics('common', true)] },
  { name: 'a new model at the floor: the option turned on', run: async c => { await press('Zoom out', 4); c.rerender(<Host {...c.props} model={SIX_ON} />); await flush() } },
  { name: 'a new model at the floor: a filter that leaves six species', run: async c => { await press('Zoom out', 4); await key('End'); c.rerender(<Host {...c.props} model={SIX} />); await flush() } },
]

describe('every way into a zoom leaves the tree readable (design-spec 9.1 to 9.4, 9.11 items 1 to 3)', () => {
  it('the roster names the ways the tree offers: its six tools, its zoom keys, both pinches, the wheel, Focus, a press, each relayout and a new model', async () => {
    const names = WAYS.map(w => w.name).join(' | ')
    for (const word of ['Zoom out tool', 'minus key', 'Zoom in tool', 'wheel', 'trackpad pinch', 'two-finger pinch', 'Fit tool', 'zero key', 'Focus', 'arrow', 'Expand all', 'Collapse all', 'Reset', 'rotation', 'full screen', 'other form', 'Names', 'still tier', 'new model']) {
      expect(names, word).toContain(word)
    }
    // Every tool the toolbar draws is pressed by some way.
    await mount({ model: MANY })
    const drawn = [...document.querySelectorAll('[role="toolbar"] button')].map(b => b.getAttribute('aria-label'))
    expect(drawn).toEqual(['Zoom out', 'Zoom in', FIT_LABEL, 'Expand all', 'Collapse all', 'Reset the tree'])
  })
  for (const way of WAYS) {
    for (const [label, model, w, h] of [['a list far taller than its box, columns', MANY, 1100, 424], ['the same list, the outline', MANY, 390, 560]] as const) {
      it(`${way.name} (${label})`, async () => {
        const props: HostProps = { model }
        const { rerender, w0 } = await mount(props, w, h)
        const before = holds(w0.frames, metrics(), `arrival, ${label}`)
        expect(before).toBeGreaterThan(0)
        w0.frames.length = 0
        await way.run({ rerender, props })
        await flush()
        w0.stop()
        // Frames drawn on the way are held to the widest band of the metrics it
        // passed through (the start's, any it names, the end's); the last frame
        // to the metrics the way ends in.
        const end = way.after?.() ?? metrics()
        const passed = [metricsFor({ rem: 16, boxW: w, boxH: h, both: false, stillTier: false }), ...(way.through?.() ?? []), end]
        const band = { ...end, line: Math.min(...passed.map(x => x.line)), kMax: Math.max(...passed.map(x => x.kMax)) }
        holds(w0.frames.slice(0, -1), band, `${way.name}, on the way`)
        holds([], end, `${way.name}, ${label}`)
      })
    }
  }
  it('the same at every species with the rest of the tree shown: Zoom out held, Fit, Expand all then Fit, Focus on the largest order', async () => {
    const { w0 } = await mount({ model: EVERY }, 1440, 749)
    await press('Expand all')
    await press('Zoom out', 6)
    await key('-', 10)
    holds(w0.frames, metrics(), 'every species, zoomed out')
    await press(FIT_LABEL)
    holds(w0.frames, metrics(), 'every species, Fit')
    await press('Expand all')
    // The largest order, found by Find's own path: the last species' order is selected by the keyboard.
    await key('ArrowDown'); await key('End')
    fireEvent.click(within(readout()).getByRole('button', { name: 'Focus' }))
    await flush()
    w0.stop()
    const n = holds(w0.frames, metrics(), 'every species, Focus')
    expect(n).toBeGreaterThan(5)
    expect(box().querySelectorAll('[role="treeitem"]').length).toBeLessThanOrEqual(600)
  })
  it('non-vacuity: the reading sees a tree drawn under the floor, a count, and a mark with no name', async () => {
    await mount({ model: MANY })
    const m = metrics()
    // The rows as the old fit drew them: a third of a line apart.
    const items = [...box().querySelectorAll<HTMLElement>('.sr-ft-node--s')]
    expect(items.length).toBeGreaterThan(5)
    items.forEach((e, i) => { e.style.top = `${i * (m.line / 3)}px` })
    expect(() => holds([], m, 'forced')).toThrow(/under one line/)
    cleanup()
    await mount({ model: MANY })
    const pill = document.createElement('div')
    pill.className = 'sr-ft-bundle'
    pill.setAttribute('data-n', '0')
    plane()!.appendChild(pill)
    expect(() => holds([], metrics(), 'forced')).toThrow(/a count or a dot is drawn/)
    pill.className = ''
    expect(() => holds([], metrics(), 'forced')).toThrow(/not a named tree item/)
    pill.remove()
    // A box emptied of rows is under what it must hold.
    for (const e of box().querySelectorAll('[role="treeitem"]')) e.remove()
    expect(() => holds([], metrics(), 'forced')).toThrow(/named rows in the box/)
  })
})

// -- The selection always has a row (D-114; the Tester's D-1) -------------------------
//
// Fit, the zero key, Collapse all and a press on a branch above the selection
// each close levels. The first always-readable build kept the selection where
// it was, with no row: the panel went on showing it, its Focus did nothing, its
// Expand flipped a label, and in the columns form no key moved. The state is
// gone: where a level closes over the selection, the selection moves to the
// branch still shown, at the one place the rows are laid out. One roster
// again: after EVERY way in `WAYS`, in both forms, with a species selected,
// the active item is drawn, the panel's Focus (where the panel has one) brings
// its branch into the box, and Up, Down, Home and End each leave a drawn
// active item. Where the way closed a level over the selection, each key is
// pressed on a mount of its own and MOVES, and Focus changes the view.
describe('after every way into a zoom or a closed level, the selection has a row: Focus acts and Up, Down, Home and End move (D-114)', () => {
  const MOVES = ['ArrowDown', 'ArrowUp', 'Home', 'End'] as const
  const FORMS = [['columns', 1100, 424], ['the outline', 390, 560]] as const
  const TREE_MANY = buildDrawnTree(MANY)
  const activeItem = () => { const id = box().getAttribute('aria-activedescendant'); return id ? document.getElementById(id) : null }
  const levelOf = (e: Element) => Number(e.getAttribute('aria-level'))
  const nodeOf = (e: HTMLElement) => Number(e.dataset.n)
  const isAbove = (ancestor: number, node: number) => { for (let p = TREE_MANY.parent[node]; p >= 0; p = TREE_MANY.parent[p]) if (p === ancestor) return true; return false }
  const viewNow = () => `${zoomText()} ${box().scrollTop} ${plane()!.style.height}`
  async function lightMount(props: HostProps, w: number, h: number) {
    layoutShims(w, h)
    const r = render(<Host {...props} />)
    await flush()
    await flush()
    expect(plane(), 'the tree drew').not.toBeNull()
    return r
  }
  /** A species under an order in the middle of the tree, so its branches have rows above and below. */
  async function selectSpecies(): Promise<number> {
    await press('Collapse all')
    await key('ArrowDown', 1 + Math.floor(TREE_MANY.orderNodes.length / 2))
    for (let i = 0; i < 8 && (activeItem() === null || levelOf(activeItem()!) !== 4); i++) await key('ArrowRight')
    expect(activeItem() !== null && levelOf(activeItem()!), 'a species is selected').toBe(4)
    return nodeOf(activeItem()!)
  }
  /** The invariant: the tree names an active item, it is in the box's tree, and it has the active look. */
  function drawnActive(what: string): HTMLElement {
    const el = activeItem()
    expect(el, `${what}: the tree names an active item`).not.toBeNull()
    expect(box().contains(el), `${what}: it is in the box`).toBe(true)
    expect(el!.classList.contains('is-active'), `${what}: it has the active look`).toBe(true)
    expect(el!.getAttribute('aria-selected'), what).toBe('true')
    expect(box().querySelectorAll('.is-active').length, `${what}: one active item`).toBe(1)
    return el!
  }
  const focusButton = () => within(readout()).queryByRole('button', { name: 'Focus' })
  const closedOver = new Set<string>()
  let movedFromClosed = 0
  for (const way of WAYS) {
    for (const [label, w, h] of FORMS) {
      it(`${way.name} (${label})`, async () => {
        for (const move of MOVES) {
          const props: HostProps = { model: MANY }
          const { rerender } = await lightMount(props, w, h)
          const species = await selectSpecies()
          await way.run({ rerender, props })
          await flush()
          const what = `${way.name}, ${label}`
          // A way that drops the selection (Reset, a model without it) leaves none; the first key then makes one.
          if (activeItem() === null) {
            expect(box().querySelector('.is-active'), what).toBeNull()
            // Nothing is selected anywhere: a panel still showing a selection the tree does not draw is the defect itself.
            expect(readout().querySelector('.sr-ft-ro-name, .sr-birdname-text, .sr-birdname-link'), `${what}: the panel shows no selection either`).toBeNull()
            for (const k of MOVES) { await key(k); drawnActive(`${what}, ${k}`) }
            break
          }
          const el = drawnActive(what)
          const closed = isAbove(nodeOf(el), species)
          if (!closed) {
            // The selection kept its own row, or the way moved it: Focus where the panel has one, then the four keys in turn.
            const f = focusButton()
            if (f !== null) { fireEvent.click(f); await flush(); drawnActive(`${what}, Focus`) }
            for (const k of MOVES) { await key(k); drawnActive(`${what}, ${k}`) }
            break
          }
          // A level closed over the selection: it rests on the closed branch that holds it.
          closedOver.add(`${way.name} (${label})`)
          expect(el.getAttribute('aria-expanded'), what).toBe('false')
          expect(readout().textContent, `${what}: the panel shows the branch`).toContain(el.querySelector('.sr-ft-nm')!.textContent!)
          if (move === 'ArrowDown') {
            // Focus acts on it: the view changes and the branch is in the box.
            const before = viewNow()
            const f = focusButton()
            expect(f, `${what}: the panel has Focus for the branch`).not.toBeNull()
            fireEvent.click(f!)
            await flush()
            expect(viewNow(), `${what}: Focus changed the view`).not.toBe(before)
            const at = parseFloat(drawnActive(`${what}, Focus`).style.top)
            expect(at).toBeGreaterThanOrEqual(box().scrollTop - 1)
            expect(at).toBeLessThanOrEqual(box().scrollTop + h)
          }
          const from = nodeOf(drawnActive(what))
          await key(move)
          const to = drawnActive(`${what}, ${move} after a level closed over the selection`)
          expect(nodeOf(to), `${what}: ${move} moves`).not.toBe(from)
          if (label === 'columns') expect(levelOf(to), `${what}: ${move} stays at the branch's level`).toBe(levelOf(el))
          movedFromClosed++
          cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks()
        }
      })
    }
  }
  it('non-vacuity: Fit, the zero key and Collapse all each closed a level over the selection in both forms, zoom alone never did, and each key moved from that state', () => {
    for (const name of ['the Fit tool', 'the zero key', 'Fit after Expand all', 'Fit after Collapse all', 'Collapse all at the floor']) {
      for (const [label] of FORMS) expect([...closedOver], `${name} (${label})`).toContain(`${name} (${label})`)
    }
    for (const name of ['the Zoom out tool, pressed to its limit and past it', 'a two-finger pinch out to nothing', 'a WebKit trackpad pinch out to nothing', 'the minus key, held']) {
      for (const [label] of FORMS) expect([...closedOver]).not.toContain(`${name} (${label})`)
    }
    expect(movedFromClosed).toBe(closedOver.size * MOVES.length)
    expect(closedOver.size).toBeGreaterThanOrEqual(10)
  })
  it('a press on the arrow of a branch above the selection moves the selection to that branch, and the panel\'s Expand opens it again', async () => {
    for (const [label, w, h] of FORMS) {
      await lightMount({ model: MANY }, w, h)
      const species = await selectSpecies()
      // The order that holds it, closed by its own arrow.
      let order = species
      while (TREE_MANY.parent[order] >= 0) order = TREE_MANY.parent[order]
      const row = box().querySelector<HTMLElement>(`[data-n="${order}"]`)!
      expect(row.getAttribute('aria-expanded'), label).toBe('true')
      await pressMark(row.querySelector('[data-tw]')!)
      const el = drawnActive(`${label}, the order's arrow`)
      expect(nodeOf(el), label).toBe(order)
      expect(el.getAttribute('aria-expanded'), label).toBe('false')
      // Expand in the panel acts on the drawn branch: its rows come back.
      const rows = box().querySelectorAll('[role="treeitem"]').length
      fireEvent.click(within(readout()).getByRole('button', { name: 'Expand' }))
      await flush()
      expect(drawnActive(`${label}, Expand`).getAttribute('aria-expanded'), label).toBe('true')
      expect(box().querySelectorAll('[role="treeitem"]').length, label).toBeGreaterThan(rows)
      cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks()
    }
  })
  it('the still changes nothing of the selection: entered and left with a species selected, the species is still selected', async () => {
    const props: HostProps = { model: MANY }
    const { rerender } = await lightMount(props, 390, 560)
    const species = await selectSpecies()
    rerender(<Host {...props} still />)
    await flush()
    expect(box().querySelector('.is-active')).toBeNull()
    rerender(<Host {...props} />)
    await flush()
    expect(nodeOf(drawnActive('back from the still'))).toBe(species)
  })
})

describe('Zoom out, Zoom in and the readout (design-spec 9.3, 9.5; 9.11 item 7)', () => {
  for (const [label, names, stillTier, w, h] of [
    ['columns, one name', 'common', false, 1100, 424], ['columns, Both', 'both', false, 1100, 424], ['columns on the still tier, Both', 'both', true, 1100, 424],
    ['the outline, one name', 'common', false, 390, 560], ['the outline, Both', 'both', false, 390, 560], ['the outline on the still tier', 'scientific', true, 390, 560],
  ] as const) {
    it(`${label}: Zoom out is disabled exactly at one line per row and Zoom in exactly at full zoom; no two enabled presses in a row show one figure`, async () => {
      await mount({ model: MANY, names, stillTier }, w, h)
      const m = metrics(names, stillTier)
      const floorText = `${Math.round((m.line / m.kMax) * 100)}%`
      const off = (name: string) => tool(name).getAttribute('aria-disabled') === 'true'
      expect([zoomText(), off('Zoom in'), off('Zoom out')]).toEqual(['100%', true, false])
      const seen = [zoomText()]
      let presses = 0
      while (!off('Zoom out') && presses < 10) {
        await press('Zoom out')
        presses++
        expect(zoomText(), `press ${presses} out`).not.toBe(seen[seen.length - 1])
        seen.push(zoomText())
        expect(off('Zoom out')).toBe(zoomText() === floorText)
      }
      expect(presses).toBeGreaterThan(0)
      expect(presses).toBeLessThanOrEqual(2)
      expect(zoomText()).toBe(floorText)
      expect(drawnPitch()).toBeCloseTo(m.line, 6)
      expect([off('Zoom out'), off('Zoom in')]).toEqual([true, false])
      // A press past the limit, and the minus key there, change nothing; the control keeps its tab stop.
      await press('Zoom out', 3)
      await key('-', 3)
      expect(zoomText()).toBe(floorText)
      expect(tool('Zoom out').disabled).toBe(false)
      expect(tool('Zoom out').getAttribute('tabindex')).toBe('0')
      while (!off('Zoom in') && presses < 20) {
        const was = zoomText()
        await press('Zoom in')
        presses++
        expect(zoomText()).not.toBe(was)
        expect(off('Zoom in')).toBe(zoomText() === '100%')
      }
      expect(zoomText()).toBe('100%')
      expect(drawnPitch()).toBeCloseTo(m.kMax, 6)
    })
  }
})

describe('Fit closes levels (design-spec 9.2; 9.11 items 5 and 6)', () => {
  const fitOff = () => tool(FIT_LABEL).getAttribute('aria-disabled') === 'true'
  const levels = () => new Set([...box().querySelectorAll('[role="treeitem"]')].map(e => Number(e.getAttribute('aria-level'))))
  const openStates = () => [...box().querySelectorAll('[role="treeitem"][aria-expanded]')].map(e => `${e.getAttribute('aria-level')}:${e.getAttribute('aria-expanded')}`)
  const fitsBox = (m: Metrics) => m.headH + parseFloat(plane()!.style.height) <= m.boxH + 0.01
  it('a list too tall for its box: only orders are open, one line each, from the top; the selection moved to the order that holds it; Fit then disabled; a second press and zero change nothing', async () => {
    await mount({ model: MANY })
    const m = metrics()
    // A selection made deep in the tree, the box scrolled to it and sideways.
    await key('ArrowDown'); await key('End'); await key('ArrowRight'); await key('ArrowRight')
    const selected = readout().querySelector('.sr-ft-ro-name')?.textContent
    expect(selected).toBeTruthy()
    expect(box().scrollTop).toBeGreaterThan(0)
    box().scrollLeft = 37
    expect(fitOff()).toBe(false)
    const fit = tool(FIT_LABEL)
    fit.focus()
    await press(FIT_LABEL)
    // Orders only, each closed, at one line, from the top.
    expect([...levels()]).toEqual([1])
    expect(openStates().every(s => s === '1:false')).toBe(true)
    expect(drawnPitch()).toBeCloseTo(m.line, 6)
    expect(fitsBox(m)).toBe(false)
    expect(box().scrollTop).toBe(0)
    expect(box().scrollLeft).toBe(37)
    // The selection moved to the order still shown that holds it (D-114): the
    // tree names it, it has the active look, and the panel shows it.
    const moved = box().querySelector<HTMLElement>('.is-active')
    expect(moved?.getAttribute('aria-level')).toBe('1')
    expect(box().getAttribute('aria-activedescendant')).toBe(moved!.id)
    expect(readout().querySelector('.sr-ft-ro-name')?.textContent).not.toBe(selected)
    expect(readout().querySelector('.sr-ft-ro-name')?.textContent).toBe(moved!.querySelector('.sr-ft-nm')!.textContent)
    // Disabled, still a tab stop, focus kept; a second press and zero change nothing.
    expect(fitOff()).toBe(true)
    expect(fit.disabled).toBe(false)
    expect(document.activeElement).toBe(fit)
    const html = plane()!.innerHTML
    await press(FIT_LABEL, 2)
    await key('0', 2)
    expect(plane()!.innerHTML).toBe(html)
    expect(zoomText()).toBe(`${Math.round((m.line / m.kMax) * 100)}%`)
  })
  it('a list that fits a taller box opens to the deepest level that fits, every row inside the box, the pitch spread to fill it', async () => {
    await mount({ model: SIX }, 1440, 900)
    const m = metrics()
    await press('Collapse all')
    expect(fitOff()).toBe(false)
    await press(FIT_LABEL)
    // Six species fit a 900 px box with every branch open.
    expect([...levels()].sort()).toEqual([1, 2, 3, 4])
    expect(openStates().every(s => s.endsWith(':true'))).toBe(true)
    expect(fitsBox(m)).toBe(true)
    expect(drawnPitch()).toBeCloseTo(m.kMax, 6)
    expect(fitOff()).toBe(true)
  })
  it('between the two: a box that holds the genera and not the species opens to genera', async () => {
    // The first sixty species of the classification: a few orders, many genera. Rows per level, read from the model.
    const model = rosterModel(ALL.slice(0, 60), false)
    const gens = model.orders.reduce((t, o) => t + o.families.reduce((u, f) => u + f.genera.length, 0), 0)
    const species = model.orders.reduce((t, o) => t + o.families.reduce((u, f) => u + f.genera.reduce((v, g) => v + g.species.length, 0), 0), 0)
    expect(species).toBeGreaterThan(gens + 3)
    const probe = metricsFor({ rem: 16, boxW: 1100, boxH: 424, both: false, stillTier: false })
    const boxH = Math.ceil(probe.headH + probe.padTop + probe.padBot + gens * probe.line + 1)
    await mount({ model }, 1100, boxH)
    await press(FIT_LABEL)
    expect([...levels()].sort()).toEqual([1, 2, 3])
    expect(openStates().filter(s => s.startsWith('3:')).every(s => s === '3:false')).toBe(true)
    expect(openStates().filter(s => !s.startsWith('3:')).every(s => s.endsWith(':true'))).toBe(true)
    expect(fitsBox(metrics())).toBe(true)
    // The pitch fills the box: its usable height over the genera's rows, a hair over one line.
    expect(drawnPitch()).toBeCloseTo((boxH - probe.headH - probe.padTop - probe.padBot) / gens, 6)
    expect(fitOff()).toBe(true)
  })
  it('Fit is enabled again after each change that would make its press visible: a branch opened, a zoom step, a scroll from the top', async () => {
    await mount({ model: MANY })
    await press(FIT_LABEL)
    expect(fitOff()).toBe(true)
    await pressMark(firstOrder().querySelector('[data-tw]')!)
    expect(fitOff()).toBe(false)
    await press(FIT_LABEL)
    expect(fitOff()).toBe(true)
    await press('Zoom in')
    expect(fitOff()).toBe(false)
    await press(FIT_LABEL)
    expect(fitOff()).toBe(true)
    // A scroll away from the top, taken by the tree in its frame callback.
    box().scrollTop = 60
    fireEvent.scroll(box())
    await act(async () => { await new Promise(r => setTimeout(r, 40)) })
    expect(fitOff()).toBe(false)
    await key('0')
    expect(box().scrollTop).toBe(0)
    expect(fitOff()).toBe(true)
  })
  it('it is computed at the press: a later resize keeps the expansion and the zoom, and does not fit again', async () => {
    await mount({ model: MANY })
    await press(FIT_LABEL)
    const zoom = zoomText()
    await resize(1100, 3000)
    expect([...levels()]).toEqual([1])
    expect(zoomText()).toBe(zoom)
    // The taller box could hold more levels, so Fit is offered again.
    expect(fitOff()).toBe(false)
  })
})

describe('Focus (design-spec 9.4; 9.11 item 8)', () => {
  it('on a branch taller than the box: one line per row, its first row at the top of the box; on one that fits: centered', async () => {
    await mount({ model: EVERY }, 1440, 749)
    const m = metrics()
    await press('Expand all')
    // The largest order of the classification, by its figure.
    await key('ArrowDown')
    const tree = buildDrawnTree(EVERY)
    const orders = [...tree.orderNodes]
    const rowsOf = (o: number) => { let n = 0; for (let j = o; j < tree.end[o]; j++) if (tree.level[j] === 3) n++; return n }
    const big = orders.reduce((a, b) => (rowsOf(b) > rowsOf(a) ? b : a))
    for (let i = 0; i < orders.indexOf(big); i++) fireEvent.keyDown(box(), { key: 'ArrowDown' })
    await flush()
    fireEvent.click(within(readout()).getByRole('button', { name: 'Focus' }))
    await flush()
    expect(drawnPitch()).toBeCloseTo(m.line, 6)
    let before = 0
    for (const o of orders) { if (o === big) break; before += rowsOf(o) }
    expect(box().scrollTop).toBeCloseTo(m.padTop + before * m.line, 0)
    expect(fullExpansion(tree).orders.size).toBe(orders.length)
    // The smallest order fits the box: full zoom, its middle at the middle of the visible box.
    const small = orders.reduce((a, b) => (rowsOf(b) < rowsOf(a) ? b : a))
    await key('Home')
    for (let i = 0; i < orders.indexOf(small); i++) fireEvent.keyDown(box(), { key: 'ArrowDown' })
    await flush()
    fireEvent.click(within(readout()).getByRole('button', { name: 'Focus' }))
    await flush()
    let above = 0
    for (const o of orders) { if (o === small) break; above += rowsOf(o) }
    const k = Math.min(m.kMax, Math.max(m.line, usableHeight(m) / rowsOf(small)))
    expect(drawnPitch()).toBeCloseTo(k, 4)
    expect(box().scrollTop).toBeCloseTo(m.padTop + (above + rowsOf(small) / 2) * k - (m.boxH - m.headH) / 2, 0)
  })
})

describe('a view kept from before (design-spec 9.7; 9.11 item 10)', () => {
  const under: TreeView[] = [
    { zoom: 0.004, anchor: null },
    { zoom: 0, anchor: null },
    { zoom: -1, anchor: null },
    { zoom: Number.NaN, anchor: null },
    // The shape a session held before this change: its at-fit flag, at the old fit's fraction.
    { zoom: 0.012, atFit: true, anchor: null } as TreeView,
  ]
  for (const view of under) {
    for (const [label, w, h] of [['columns', 1100, 424], ['the outline', 390, 560]] as const) {
      it(`a kept fraction of ${String(view.zoom)}${'atFit' in view ? ' with the old at-fit flag' : ''} draws its first frame at one line per row, and no frame under it (${label})`, async () => {
        const { w0 } = await mount({ model: MANY, initial: { exp: null, active: null, view } }, w, h)
        w0.stop()
        const m = metrics()
        const pitched = holds(w0.frames, m, `kept ${String(view.zoom)}`)
        expect(pitched).toBeGreaterThan(0)
        const want = Number.isFinite(view.zoom) ? m.line : m.kMax
        const first = w0.frames.find(f => f.pitch !== null)!
        expect(first.pitch).toBeCloseTo(want, 6)
        expect(drawnPitch()).toBeCloseTo(want, 6)
      })
    }
  }
  it('the session handed back to the tab holds a zoom and an anchor, and no at-fit flag', async () => {
    const sessions: TreeSession[] = []
    await mount({ model: MANY, onSession: s => sessions.push(s) })
    await press('Zoom out', 4)
    await act(async () => { await new Promise(r => setTimeout(r, 300)) })
    const last = sessions[sessions.length - 1]
    expect(Object.keys(last.view).sort()).toEqual(['anchor', 'zoom'])
    const m = metrics()
    expect(last.view.zoom).toBeCloseTo(m.line / m.kMax, 9)
  })
})

describe('the still (design-spec 9.6; 9.11 item 9)', () => {
  const stillHtml = () => document.querySelector('.sr-ft-boxwrap.is-still')!.innerHTML.replace(/id="[^"]*"/g, '').replace(/aria-describedby="[^"]*"/g, '')
  it('is orders only, one line each from the top, with no active look, the same picture after arrival, Expand all, Collapse all, Fit, a zoom and a selection', async () => {
    const tree = buildDrawnTree(MANY)
    const sessions: [string, TreeSession][] = [
      ['arrival', ARRIVAL],
      ['Expand all', { exp: fullExpansion(tree), active: null, view: { zoom: 1, anchor: null } }],
      ['Collapse all', { exp: { orders: new Set(), families: new Set(), genera: new Set() }, active: null, view: { zoom: 1, anchor: null } }],
      ['Fit, zoomed out', { exp: { orders: new Set(), families: new Set(), genera: new Set() }, active: null, view: { zoom: 0.5, anchor: null } }],
      ['a selection made in full screen, scrolled away', { exp: fullExpansion(tree), active: 4 * tree.ref[tree.size - 1] + 3, view: { zoom: 0.8, anchor: { level: 3, ref: tree.ref[tree.size - 1], offset: 0 } } }],
      ['an order selected', { exp: null, active: 4 * tree.ref[tree.orderNodes[2]], view: { zoom: 1, anchor: null } }],
    ]
    const pictures: string[] = []
    for (const [label, initial] of sessions) {
      await mount({ model: MANY, stillTier: true, still: true, initial }, 358, 272)
      const m = metrics('common', true, true)
      const items = [...box().querySelectorAll<HTMLElement>('[role="treeitem"]')]
      expect(items.length, label).toBeGreaterThan(3)
      expect(items.every(e => e.getAttribute('aria-level') === '1'), `${label}: orders only`).toBe(true)
      expect(items.every(e => e.getAttribute('aria-expanded') === 'false'), label).toBe(true)
      expect(box().querySelector('.is-active, .is-path'), `${label}: no active look and no lineage`).toBeNull()
      expect(box().getAttribute('aria-activedescendant')).toBeNull()
      expect(drawnPitch(), label).toBeCloseTo(m.line, 6)
      expect(parseFloat(items[0].style.top), label).toBeCloseTo(m.padTop, 6)
      expect(parseFloat(plane()!.style.height), label).toBeCloseTo(m.padTop + MANY.orders.length * m.line + m.padBot, 6)
      expect(document.querySelectorAll(FOLDED).length).toBe(0)
      expect(box().hasAttribute('inert')).toBe(true)
      // Cut by its box: the orders are taller than it.
      expect(document.querySelector('.sr-ft-boxwrap.is-still.is-cut'), label).not.toBeNull()
      pictures.push(stillHtml())
      cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks()
    }
    for (let i = 1; i < pictures.length; i++) expect(pictures[i], sessions[i][0]).toBe(pictures[0])
  })
  it('with the option on its first lines are the classification\'s first orders, set back, and a short list is not cut', async () => {
    await mount({ model: SIX_ON, stillTier: true, still: true }, 358, 272)
    const items = [...box().querySelectorAll<HTMLElement>('[role="treeitem"]')]
    expect(items.every(e => e.getAttribute('aria-level') === '1')).toBe(true)
    expect(items[0].classList.contains('is-off')).toBe(true)
    cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks()
    await mount({ model: SIX, stillTier: true, still: true }, 358, 272)
    expect(box().querySelectorAll('[role="treeitem"]').length).toBe(SIX.orders.length)
    expect(document.querySelector('.sr-ft-boxwrap.is-still.is-cut')).toBeNull()
  })
})

describe('a filter that removes the selected node (design-spec 9.4)', () => {
  // At full zoom, a step out and the floor (Both has all three): the old rule
  // went to the fit here, and a rule that moved the zoom at all is seen at
  // each. Checked at the floor alone, a change that dropped the zoom to the
  // floor passed.
  for (const steps of [0, 1, 2]) {
    it(`keeps the zoom, clears the selection and never fits, ${steps} Zoom out ${steps === 1 ? 'press' : 'presses'} from full zoom`, async () => {
      const { rerender } = await mount({ model: MANY, names: 'both' })
      await press('Zoom out', steps)
      const m = metrics('both')
      await key('ArrowDown'); await key('End'); await key('ArrowRight'); await key('ArrowRight'); await key('ArrowRight')
      expect(box().getAttribute('aria-activedescendant')).not.toBeNull()
      const zoom = zoomText()
      expect(zoom).toBe(['100%', '67%', '50%'][steps])
      rerender(<Host model={SIX} names="both" />)
      await flush()
      expect(zoomText()).toBe(zoom)
      expect(box().getAttribute('aria-activedescendant')).toBeNull()
      expect(readout().textContent).toContain(HINT_REST)
      // Every branch the arrival opened is still open: nothing was closed to fit.
      expect([...new Set([...box().querySelectorAll('[role="treeitem"]')].map(e => e.getAttribute('aria-level')))].sort()).toEqual(['1', '2', '3', '4'])
      holds([], m, 'after the filter')
    })
  }
})

describe('a press that opens or closes a branch (design-spec 9.1, 9.4)', () => {
  // In the outline an order's row is its own, so where it sits is the place the press holds.
  for (const steps of [0, 1, 2]) {
    it(`keeps the pitch and the pressed row where it is, the rows it adds or removes drawn from it, ${steps} Zoom out ${steps === 1 ? 'press' : 'presses'} from full zoom`, async () => {
      await mount({ model: MANY, names: 'both' }, 390, 560)
      await press('Zoom out', steps)
      await press('Collapse all')
      await press('Zoom out', steps)
      // Scrolled into the tree, so the pressed row has rows above it; never past
      // the tree's end, where no engine lets a box rest (jsdom would).
      const end = parseFloat(plane()!.style.height) - 560
      expect(end).toBeGreaterThan(60)
      box().scrollTop = Math.min(150, Math.floor(end) - 20)
      fireEvent.scroll(box())
      await act(async () => { await new Promise(r => setTimeout(r, 40)) })
      const zoom = zoomText()
      const pitch = drawnPitch()
      const order = [...box().querySelectorAll<HTMLElement>('[role="treeitem"][aria-level="1"]')].find(e => parseFloat(e.style.top) > box().scrollTop + 40)!
      const label = order.getAttribute('aria-label')
      const offset = () => parseFloat(box().querySelector<HTMLElement>(`[aria-label="${label}"]`)!.style.top) - box().scrollTop
      const at = offset()
      // The rows a press adds: families, which Collapse all left none of (the mounted count is a window's, so it is no measure).
      const families = () => box().querySelectorAll('[role="treeitem"][aria-level="2"]').length
      expect(families()).toBe(0)
      await pressMark(order.querySelector('[data-tw]')!)
      // Opened: its families are drawn under it, the row has not moved, the zoom is what it was.
      expect(box().querySelector(`[aria-label="${label}"]`)!.getAttribute('aria-expanded')).toBe('true')
      expect(families()).toBeGreaterThan(0)
      expect(offset()).toBeCloseTo(at, 3)
      expect(zoomText()).toBe(zoom)
      expect(drawnPitch()).toBeCloseTo(pitch!, 6)
      const firstChild = [...box().querySelectorAll<HTMLElement>('[role="treeitem"][aria-level="2"]')].map(e => parseFloat(e.style.top)).sort((x, y) => x - y)[0]
      expect(firstChild - parseFloat(box().querySelector<HTMLElement>(`[aria-label="${label}"]`)!.style.top)).toBeCloseTo(pitch!, 3)
      await pressMark(box().querySelector(`[aria-label="${label}"] [data-tw]`)!)
      expect(families()).toBe(0)
      expect(offset()).toBeCloseTo(at, 3)
      expect(zoomText()).toBe(zoom)
    })
  }
})

// -- The box's scroll is written only when the view moves it (D-108's reversal) ----
// The box scrolls natively and the view takes each scroll in a frame callback,
// so between the two the box is ahead of the view. Every render used to write
// the view's place back to the box, which undid a scroll the view had not taken
// yet whenever any render landed in that gap. These rows HOLD the frame
// callback (a queue in place of requestAnimationFrame), make a render that
// changes nothing the place derives from, and read the box.
// -- The outline's two placements (the Tester's D-2 and D-3) --------------------------
describe('in the outline, a branch opened on the last row and a Find result that is a tall open branch each end inside the box', () => {
  const tops = (level: number) => [...box().querySelectorAll<HTMLElement>(`[role="treeitem"][aria-level="${level}"]`)].sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top))
  const settle = () => act(async () => { await new Promise(r => setTimeout(r, 40)) })
  for (const [label, w, h, outline] of [['the outline', 390, 560, true], ['columns', 1100, 424, false]] as const) {
    it(`a press on the arrow of the last row in the box ${outline ? 'scrolls by the least that shows the row and its first child whole' : 'moves nothing: its first child is beside it'} (${label})`, async () => {
      await mount({ model: MANY }, w, h)
      await press('Collapse all')
      const m = metrics()
      const visH = m.boxH - m.headH
      // An order whose row is the last in the box, its bottom edge on the box's.
      const order = tops(1).find(e => parseFloat(e.style.top) + parseFloat(e.style.height) - visH > 20)!
      expect(order, 'an order below the box is mounted in the window\'s margin').toBeTruthy()
      const y = parseFloat(order.style.top)
      const rowH = parseFloat(order.style.height)
      box().scrollTop = Math.round(y + rowH - visH)
      fireEvent.scroll(box())
      await settle()
      const at = box().scrollTop
      expect(at).toBeGreaterThan(0)
      const n = order.dataset.n
      await pressMark(box().querySelector(`[data-n="${n}"] [data-tw]`)!)
      const row = box().querySelector<HTMLElement>(`[data-n="${n}"]`)!
      expect(row.getAttribute('aria-expanded')).toBe('true')
      const rowTop = parseFloat(row.style.top)
      const child = tops(2).find(e => parseFloat(e.style.top) >= rowTop - (outline ? 0 : 1e9))!
      if (outline) {
        // The first family is the next row down: after the press both are whole inside the box.
        const childTop = parseFloat(child.style.top)
        expect(childTop).toBeGreaterThan(rowTop)
        expect(box().scrollTop).toBeGreaterThan(at)
        expect(childTop + parseFloat(child.style.height)).toBeLessThanOrEqual(box().scrollTop + visH + 0.5)
        expect(rowTop).toBeGreaterThanOrEqual(box().scrollTop - 0.5)
        // The least scroll: not a row more than the child needed.
        expect(box().scrollTop - at).toBeLessThanOrEqual(2 * m.kMax)
        // The press selected the branch, and in full screen the panel that
        // shows it takes height from the box: at the size the box settles at,
        // the pressed row and its first child are whole inside it again.
        const settled = box().scrollTop
        await resize(w, h - 96)
        const short = metrics()
        const shortH = short.boxH - short.headH
        const row2 = box().querySelector<HTMLElement>(`[data-n="${n}"]`)!
        const child2 = tops(2).find(e => parseFloat(e.style.top) > parseFloat(row2.style.top))!
        expect(box().scrollTop).toBeGreaterThan(settled)
        expect(parseFloat(child2.style.top) + parseFloat(child2.style.height)).toBeLessThanOrEqual(box().scrollTop + shortH + 0.5)
        expect(parseFloat(row2.style.top)).toBeGreaterThanOrEqual(box().scrollTop - 0.5)
        // Once only: a later resize of the box moves nothing for it.
        const once = box().scrollTop
        await resize(w, h - 97)
        expect(Math.abs(box().scrollTop - once)).toBeLessThanOrEqual(1)
        // Closing it again scrolls nothing further.
        const open = box().scrollTop
        await pressMark(box().querySelector(`[data-n="${n}"] [data-tw]`)!)
        expect(box().scrollTop).toBeLessThanOrEqual(open)
      } else {
        // Columns: the pressed row keeps its place, as it always did.
        expect(box().scrollTop).toBe(at)
      }
    })
  }
  it('an open branch pressed in the middle of the box opens with no scroll at all, in the outline too', async () => {
    await mount({ model: MANY }, 390, 560)
    await press('Collapse all')
    const order = tops(1)[3]
    const at = box().scrollTop
    await pressMark(order.querySelector('[data-tw]')!)
    expect(box().scrollTop).toBe(at)
  })
  for (const [label, w, h, outline] of [['the outline', 390, 560, true], ['columns', 1100, 424, false]] as const) {
    it(`a Find reveal of an open order taller than the box ${outline ? 'puts the order\'s own row in the box' : 'centers its rows, as before'} (${label})`, async () => {
      const api: { current: DiagramApi | null } = { current: null }
      await mount({ model: MANY, apiRef: r => { api.current = r } }, w, h)
      await press('Expand all')
      const m = metrics()
      const visH = m.boxH - m.headH
      const tree = buildDrawnTree(MANY)
      // The order with the most rows under it, far taller than the box when open.
      const under = (n: number) => tree.end[n] - n
      const big = [...tree.orderNodes].sort((a, b) => under(b) - under(a))[0]
      expect((under(big) / 4) * m.kMax).toBeGreaterThan(2 * visH)
      await act(async () => { api.current!.reveal(0, tree.ref[big], MANY) })
      await flush()
      const el = box().querySelector<HTMLElement>('.is-active')!
      expect(Number(el.dataset.n)).toBe(big)
      const y = parseFloat(el.style.top)
      const rowH = parseFloat(el.style.height)
      // The highlighted row is whole inside the box in both forms (in columns the label sits beside the visible part of its rows).
      expect(y).toBeGreaterThanOrEqual(box().scrollTop - 0.5)
      expect(y + rowH).toBeLessThanOrEqual(box().scrollTop + visH + 0.5)
      if (outline) {
        // Its own row centered: the box's middle is on the row, not on the middle of its rows.
        expect(Math.abs(y + rowH / 2 - (box().scrollTop + visH / 2))).toBeLessThanOrEqual(m.kMax)
      }
    })
  }
})

// -- The row a handler showed, when the panel then takes height from the box ----------
//
// A press, a key, a parent link or Focus puts a row in view and selects it; the
// panel under the tree then shows the selection, and in full screen its height
// comes out of the box, from the bottom. One roster of the ways a selection is
// made: each ends with its row on or near the last row of the box, the box then
// settles shorter, and the active row is whole inside it. One path does it for
// all of them (the diagram's `asked`), once, and nothing moves without such an
// action before the resize.
describe('whatever way a row was shown, it is asked into view once when the box settles shorter (the panel taking height in full screen)', () => {
  const settle = () => act(async () => { await new Promise(r => setTimeout(r, 40)) })
  const orders = () => [...box().querySelectorAll<HTMLElement>('[role="treeitem"][aria-level="1"]')].sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top))
  const byN = (n: string) => box().querySelector<HTMLElement>(`[data-n="${n}"]`)!
  const activeRow = () => box().querySelector<HTMLElement>('.is-active')!
  const bounds = (e: HTMLElement) => ({ top: parseFloat(e.style.top), bottom: parseFloat(e.style.top) + parseFloat(e.style.height) })
  /** Orders only, and the box scrolled so one order's row is the last in it, its bottom on the box's; that order's mark number. */
  async function lastRow(): Promise<string> {
    await press('Collapse all')
    const m = metrics()
    const visH = m.boxH - m.headH
    const order = orders().find(e => bounds(e).bottom - visH > 20)!
    box().scrollTop = Math.round(bounds(order).bottom - visH)
    fireEvent.scroll(box())
    await settle()
    return order.dataset.n!
  }
  interface Shown { readonly name: string; readonly run: (n: string) => Promise<void>; readonly shrink?: number; readonly outlineOnly?: boolean }
  const SHOWN: Shown[] = [
    { name: 'a press on a name on the last row', run: async n => { await pressMark(byN(n).querySelector('.sr-ft-nm')!) } },
    { name: 'a press on the arrow of the last row, opening it', run: async n => { await pressMark(byN(n).querySelector('[data-tw]')!) } },
    { name: 'a second press on that arrow, closing it', run: async n => { await pressMark(byN(n).querySelector('[data-tw]')!); await pressMark(byN(n).querySelector('[data-tw]')!) } },
    { name: 'the Down key onto the last row', run: async n => { const all = orders(); const above = all[all.findIndex(e => e.dataset.n === n) - 1]; await pressMark(above.querySelector('.sr-ft-nm')!); await key('ArrowDown') } },
    { name: 'the End key', run: async () => { await key('ArrowDown'); await key('End') } },
    // The panel's link to a parent: the last row opened, its first child selected, then its parent chosen in the panel.
    { name: 'a parent link in the panel', outlineOnly: true, run: async n => {
      await pressMark(byN(n).querySelector('[data-tw]')!)
      const child = [...box().querySelectorAll<HTMLElement>('[role="treeitem"][aria-level="2"]')].sort((a, b) => bounds(a).top - bounds(b).top).find(e => bounds(e).top > bounds(byN(n)).top)!
      await pressMark(child.querySelector('.sr-ft-nm')!)
      const name = byN(n).querySelector('.sr-ft-nm')!.textContent!
      fireEvent.click(within(readout()).getAllByRole('button').find(b => b.textContent === name)!)
      await flush()
    } },
    // Focus centers a row, so only a box that loses more than half its height cuts it.
    { name: 'Focus in the panel', shrink: 0.62, run: async n => { await pressMark(byN(n).querySelector('.sr-ft-nm')!); fireEvent.click(within(readout()).getByRole('button', { name: 'Focus' })); await flush() } },
  ]
  for (const way of SHOWN) {
    for (const [label, w, h, outline] of [['the outline', 390, 560, true], ['columns', 1100, 424, false]] as const) {
      if (way.outlineOnly && !outline) continue
      it(`${way.name} (${label})`, async () => {
        await mount({ model: MANY }, w, h)
        const n = await lastRow()
        await way.run(n)
        const before = bounds(activeRow())
        const at = box().scrollTop
        const h2 = way.shrink ? Math.round(h * (1 - way.shrink)) : h - 96
        // Non-vacuity: at the shorter size, with the box where it is, the active row would be cut.
        const m0 = metrics()
        expect(before.bottom, 'the active row would be under the shorter box\'s edge').toBeGreaterThan(at + (h2 - m0.headH) + 0.5)
        await resize(w, h2)
        const m2 = metrics()
        const vis2 = m2.boxH - m2.headH
        const row = bounds(activeRow())
        expect(row.bottom).toBeLessThanOrEqual(box().scrollTop + vis2 + 0.5)
        expect(row.top).toBeGreaterThanOrEqual(box().scrollTop - 0.5)
        // Once: a second, shorter box is a plain resize with no action before
        // it, so the row is not asked for again and the box stays where it is,
        // though that leaves the row under the new edge.
        if (way.shrink === undefined) {
          const once = box().scrollTop
          await resize(w, h2 - 120)
          const m3 = metrics()
          expect(Math.abs(box().scrollTop - once)).toBeLessThanOrEqual(1)
          expect(bounds(activeRow()).bottom).toBeGreaterThan(box().scrollTop + (m3.boxH - m3.headH) + 0.5)
        }
      })
    }
  }
  for (const [label, w, h] of [['the outline', 390, 560], ['columns', 1100, 424]] as const) {
    it(`a scroll by hand after the action, or a resize with no action before it, moves nothing (${label})`, async () => {
      await mount({ model: MANY }, w, h)
      // No action at all: a place scrolled to by hand, then a shorter box.
      await press('Collapse all')
      box().scrollTop = 300
      fireEvent.scroll(box())
      await settle()
      const free = box().scrollTop
      await resize(w, h - 96)
      expect(Math.abs(box().scrollTop - free)).toBeLessThanOrEqual(1)
      await resize(w, h)
      // An action, then a scroll by hand away from its row, then a shorter box: the hand's place is kept.
      const n = await lastRow()
      await pressMark(byN(n).querySelector('.sr-ft-nm')!)
      box().scrollTop = Math.max(0, box().scrollTop - 150)
      fireEvent.scroll(box())
      await settle()
      const hand = box().scrollTop
      await resize(w, h - 96)
      expect(Math.abs(box().scrollTop - hand)).toBeLessThanOrEqual(1)
      // A row the first settle had no need to move is done with too: a name
      // pressed in the middle of the box, the box a little shorter (the row
      // still in view), then far shorter with no action between. The second
      // resize is a plain one, and the row is left under the edge.
      await resize(w, h)
      await press('Collapse all')
      await pressMark(orders()[4].querySelector('.sr-ft-nm')!)
      const mid = bounds(activeRow())
      await resize(w, h - 10)
      const kept = box().scrollTop
      const m1 = metrics()
      const h3 = Math.max(80, Math.floor(m1.headH + (mid.top - kept) - 10))
      await resize(w, h3)
      const m3 = metrics()
      expect(Math.abs(box().scrollTop - kept)).toBeLessThanOrEqual(1)
      expect(bounds(activeRow()).bottom).toBeGreaterThan(box().scrollTop + (m3.boxH - m3.headH) + 0.5)
    })
  }
})

describe('a scroll the view has not taken yet is never undone by an unrelated render (D-108, D-110)', () => {
  let frames: FrameRequestCallback[] = []
  const holdFrames = () => {
    frames = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.push(cb); return frames.length })
    vi.stubGlobal('cancelAnimationFrame', () => {})
  }
  const runFrames = async (during?: () => void) => { await act(async () => { for (const f of frames.splice(0)) f(0); during?.() }) }
  /** The box scrolled by itself, as a wheel or a finger scrolls it: its offset set and its event sent. */
  const scrollBox = (to: number) => { box().scrollTop = to; fireEvent.scroll(box()) }
  const taken = () => act(async () => { await new Promise(r => setTimeout(r, 40)) })
  /** The topmost drawn row's middle, as a place the view has taken shows it. */
  const firstRow = () => rowMiddles()[0]

  it('a parent re-render with the frame callback held leaves the box where it scrolled; the view then takes that place', async () => {
    const { rerender } = await mount({ model: MANY })
    holdFrames()
    scrollBox(600)
    expect(frames.length).toBe(1)
    // Renders that change nothing the place derives from: the tab's session hand-off is one.
    rerender(<Host model={MANY} />)
    rerender(<Host model={MANY} onSession={() => {}} />)
    await flush()
    expect(box().scrollTop).toBe(600)
    // The view had not taken it: the rows drawn are still those of the top.
    expect(firstRow()).toBeLessThan(200)
    await runFrames()
    expect(box().scrollTop).toBe(600)
    expect(firstRow()).toBeGreaterThan(300)
  })
  it('a mouse drag released in the frame of its last move keeps all of its travel', async () => {
    await mount({ model: MANY })
    scrollBox(400)
    await taken()
    holdFrames()
    const b = box()
    fireEvent.pointerDown(b, { pointerType: 'mouse', button: 0, pointerId: 7, clientX: 50, clientY: 300 })
    fireEvent.pointerMove(b, { pointerType: 'mouse', pointerId: 7, clientX: 50, clientY: 240 })
    fireEvent.scroll(b)
    fireEvent.pointerMove(b, { pointerType: 'mouse', pointerId: 7, clientX: 50, clientY: 180 })
    fireEvent.scroll(b)
    expect(b.scrollTop).toBe(520)
    // The release makes a render (the drag state ends) before any frame runs.
    fireEvent.pointerUp(b, { pointerType: 'mouse', button: 0, pointerId: 7, clientX: 50, clientY: 180 })
    await flush()
    expect(b.scrollTop).toBe(520)
    await runFrames()
    expect(b.scrollTop).toBe(520)
  })
  it('the view catching up with the box does not pull back a box that has scrolled on since', async () => {
    await mount({ model: MANY })
    holdFrames()
    scrollBox(500)
    // The frame callback takes 500; before its render commits the box has moved on to 560.
    await runFrames(() => { box().scrollTop = 560 })
    expect(box().scrollTop).toBe(560)
  })
  // Each move the view makes still lands, from the state that used to hide the
  // difference: the view at the top, the box scrolled away and not yet taken,
  // so the place the move computes is the place the view already held.
  for (const [what, go] of [
    ['Reset', () => press('Reset the tree')],
    ['Expand all', () => press('Expand all')],
    ['Collapse all', () => press('Collapse all')],
    ['Fit', () => press(FIT_LABEL)],
    ['the zero key', () => key('0')],
  ] as const) {
    it(`${what} lands at the top though the box holds a scroll the view never took`, async () => {
      await mount({ model: MANY })
      holdFrames()
      scrollBox(700)
      await go()
      expect(box().scrollTop).toBe(0)
      // The held callback, run late, finds the box where the move put it and takes nothing.
      await runFrames()
      expect(box().scrollTop).toBe(0)
    })
  }
  it('a zoom, Focus, a Find reveal and a keyboard move each put the box where the view goes', async () => {
    const api: { current: DiagramApi | null } = { current: null }
    await mount({ model: MANY, apiRef: r => { api.current = r } })
    const m = metrics()
    // A zoom about the box's middle from a place the view has taken.
    scrollBox(900)
    await taken()
    await press('Zoom out')
    const mid = m.headH + (m.boxH - m.headH) / 2
    expect(box().scrollTop).toBeCloseTo(m.padTop + ((900 + mid - m.headH - m.padTop) / m.kMax) * m.line + m.headH - mid, 3)
    // Focus on the first order: its first row at the top of the box, or the order centered where it fits.
    await key('Home')
    fireEvent.click(within(readout()).getByRole('button', { name: 'Focus' }))
    await flush()
    expect(box().scrollTop).toBeLessThan(200)
    // A Find reveal of the last species: centered, far from the top.
    const tree = buildDrawnTree(MANY)
    await act(async () => { api.current!.reveal(3, tree.ref[tree.size - 1], MANY) })
    await flush()
    const revealed = box().scrollTop
    expect(revealed).toBeGreaterThan(1000)
    expect(box().querySelector('.is-active')).not.toBeNull()
    // A keyboard move back to the first order: the box follows it up.
    for (let i = 0; i < 3; i++) await key('ArrowLeft')
    await key('Home')
    expect(box().scrollTop).toBeLessThan(revealed / 2)
  })
  it('Focus pressed again from a scroll the view never took brings the branch back, though it computes the place the view already held', async () => {
    await mount({ model: MANY })
    await press('Zoom out', 3)
    await key('Home'); await key('ArrowDown'); await key('ArrowDown')
    const focus = () => { fireEvent.click(within(readout()).getByRole('button', { name: 'Focus' })) }
    focus()
    await flush()
    const at = box().scrollTop
    const zoom = zoomText()
    // The same press again changes nothing the place derives from: the same rows, pitch and place.
    holdFrames()
    scrollBox(at + 900)
    focus()
    await flush()
    expect(zoomText()).toBe(zoom)
    expect(box().scrollTop).toBe(at)
  })
  it('a branch press keeps the pressed row where it is though the box holds a scroll the view never took', async () => {
    await mount({ model: MANY }, 390, 560)
    await press('Collapse all')
    holdFrames()
    scrollBox(150)
    const order = [...box().querySelectorAll<HTMLElement>('[role="treeitem"][aria-level="1"]')].find(e => parseFloat(e.style.top) > 200)!
    const label = order.getAttribute('aria-label')
    const at = parseFloat(order.style.top) - 150
    await pressMark(order.querySelector('[data-tw]')!)
    expect(parseFloat(box().querySelector<HTMLElement>(`[aria-label="${label}"]`)!.style.top) - box().scrollTop).toBeCloseTo(at, 3)
    expect(box().scrollTop).toBeCloseTo(150, 0)
  })
  it('a relayout puts the box at the view\'s place: a resize, and the tab shown again after its box lost its scroll', async () => {
    const { rerender } = await mount({ model: MANY })
    scrollBox(800)
    await taken()
    expect(box().scrollTop).toBe(800)
    // A resize: the box is brought to the view's place, whatever it holds.
    box().scrollTop = 30
    await resize(1100, 500)
    expect(box().scrollTop).toBeCloseTo(800, 0)
    // The tab hidden, the engine dropping the hidden box's scroll, and the tab shown again.
    rerender(<Host model={MANY} showing={false} />)
    await flush()
    box().scrollTop = 0
    rerender(<Host model={MANY} showing />)
    await flush()
    expect(box().scrollTop).toBeCloseTo(800, 0)
  })
  it('a scroll never writes the box, from within the plane\'s top padding to a pull past either end', async () => {
    await mount({ model: MANY })
    scrollBox(300)
    await taken()
    // Within the top padding the view reads the top of the tree, and the box is left where it is.
    scrollBox(6)
    await taken()
    expect(box().scrollTop).toBe(6)
    expect(firstRow()).toBeLessThan(60)
    // Pulled past the top and past the end, as a bounce does: the box is not pushed back while it is there.
    scrollBox(-40)
    await taken()
    expect(box().scrollTop).toBe(-40)
    const end = parseFloat(plane()!.style.height) + metrics().headH - metrics().boxH
    scrollBox(end + 55)
    await taken()
    expect(box().scrollTop).toBe(end + 55)
    // And a move the view makes from there still lands.
    await press('Reset the tree')
    expect(box().scrollTop).toBe(0)
  })
})

// -- A slow pinch moves (the wheel's small steps; D-112's second addition) ----------
// A trackpad pinch in Chromium is a train of Ctrl-wheel steps of a few percent.
// A zoom within 6% of either end snaps to it, so each step taken from the
// drawn pitch snapped straight back and the pinch never left the end: measured
// on the build before this one at 120 steps of 3, the readout stayed at 100%
// from full zoom and at the floor from the floor, in both engines.
describe('a slow pinch moves the tree: small wheel steps accumulate across the gesture', () => {
  const wheel = async (deltaY: number, times: number, mod: 'ctrlKey' | 'metaKey' = 'ctrlKey') => {
    for (let i = 0; i < times; i++) fireEvent.wheel(box(), { [mod]: true, deltaY, clientY: 150 })
    await flush()
  }
  for (const [label, names, w, h] of [['columns, one name', 'common', 1100, 424], ['the outline, Both', 'both', 390, 560]] as const) {
    it(`${label}: steps of 2% from full zoom reach one line per row, and from there reach full zoom, the readout moving on the way`, async () => {
      await mount({ model: MANY, names }, w, h)
      const m = metrics(names)
      const floorText = `${Math.round((m.line / m.kMax) * 100)}%`
      // Each step is under the snap's 6%: taken from the drawn pitch it would snap back to 100%.
      await wheel(2, 2)
      expect(zoomText()).toBe('100%')
      await wheel(2, 8)
      // Ten steps: 0.98 to the tenth of full zoom, drawn at that pitch.
      expect(zoomText()).toBe(`${Math.round(Math.exp(-0.2) * 100)}%`)
      expect(drawnPitch()).toBeCloseTo(m.kMax * Math.exp(-0.2), 4)
      await wheel(2, 60)
      expect(zoomText()).toBe(floorText)
      expect(drawnPitch()).toBeCloseTo(m.line, 6)
      // Far past the floor, the gesture has not wound up below it: the way back starts at once.
      await wheel(2, 200)
      await wheel(-2, 5)
      expect(zoomText()).toBe(`${Math.round(((m.line * Math.exp(0.1)) / m.kMax) * 100)}%`)
      await wheel(-2, 80, 'metaKey')
      expect(zoomText()).toBe('100%')
      expect(drawnPitch()).toBeCloseTo(m.kMax, 6)
    })
  }
  it('a few steps out and the same steps back end where they began', async () => {
    await mount({ model: MANY })
    await wheel(2, 7)
    expect(zoomText()).toBe('87%')
    await wheel(-2, 7)
    expect(zoomText()).toBe('100%')
  })
  it('a zoom made another way between two wheel steps starts the wheel again from the pitch drawn', async () => {
    await mount({ model: MANY })
    const m = metrics()
    // Two steps asked for 96% and drew 100%; Zoom out then draws the floor.
    await wheel(2, 2)
    await press('Zoom out')
    expect(drawnPitch()).toBeCloseTo(m.line, 6)
    // One step in from the floor is inside the snap: still the floor, not the 98% the old gesture would carry.
    await wheel(-2, 1)
    expect(zoomText()).toBe(`${Math.round((m.line / m.kMax) * 100)}%`)
    expect(drawnPitch()).toBeCloseTo(m.line, 6)
  })
  it('WebKit\'s gesture and a two-finger pinch in steps of 1% move the same way, each from the pitch the gesture began at', async () => {
    await mount({ model: MANY })
    const m = metrics()
    gesture('gesturestart', 1)
    for (let i = 1; i <= 20; i++) gesture('gesturechange', Math.pow(0.99, i))
    await flush()
    expect(zoomText()).toBe(`${Math.round(Math.pow(0.99, 20) * 100)}%`)
    for (let i = 21; i <= 60; i++) gesture('gesturechange', Math.pow(0.99, i))
    gesture('gestureend', Math.pow(0.99, 60))
    await flush()
    expect(drawnPitch()).toBeCloseTo(m.line, 6)
    touches('touchstart', [[100, 300], [300, 300]])
    for (let i = 1; i <= 20; i++) touches('touchmove', [[100, 300], [100 + 200 * Math.pow(1.01, i), 300]])
    await flush()
    expect(zoomText()).toBe(`${Math.round(((m.line * Math.pow(1.01, 20)) / m.kMax) * 100)}%`)
    for (let i = 21; i <= 60; i++) touches('touchmove', [[100, 300], [100 + 200 * Math.pow(1.01, i), 300]])
    touches('touchend', [])
    await flush()
    expect(zoomText()).toBe('100%')
  })
})
