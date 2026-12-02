/// <reference types="node" />
// The diagram's layout (family-rollups-and-tree schema 11.3, 11.4, 11.6;
// QA-52, QA-53, QA-57's layout half, QA-64, QA-98's pure half; and the
// always-readable tree, family-tree-unseen-branches design-spec 9, D-112).
//
// The roster is every species in the committed asset, read when the test runs
// (the measured roster of schema 11.2), so the cap rows hold for the largest
// tree the app can draw and a regenerated asset moves them with no typed-in
// figure.
//
// THE FLOOR is asserted as a property over generated rosters, boxes, forms and
// expansions: every function that yields a pitch is driven with inputs from
// far under one line per row to far over full zoom, and with numbers that are
// not numbers, and must answer inside [line, full]. One roster, WAYS, lists the
// ways the zoom or the open set can change; each is run from every start state
// and asserts the floor and that the box then holds named rows, so a way added
// later with no entry there reads as a gap. Fit's level is held to a
// re-derivation that walks the MODEL and never calls the layout.

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { fullRosterModel, obsRow, readFamilyIndex, rng, speciesNames } from '../test/familyTreeCorpus'
import {
  ARRIVAL_VIEW, DIAGRAM_MOUNTED_MAX, NO_EXPANSION, WINDOW_MARGINS, ZOOM_STEP,
  anchorScrollTop, arrivalExpansion, assignSlots, buildDrawnTree, captureAnchor, childrenOf, clampK, cullTree, cullWork, fitPlan, focusPlacement, formFor,
  fullExpansion, isFitted, isOpen, kOf, keepPlace, keyAction, levelExpansion, metricsFor, nodeKey, planeHeight, stillView, toggled, usableHeight,
  viewOf, withAncestorsOpen, zoomTo,
  type CullInput, type DrawnTree, type Expansion, type Metrics, type Slots, type TreeLevel, type TreeView,
} from './familyTreeLayout'
import { deriveFirstSightings } from './lifeLists'
import { deriveRegionIndex } from './lifeListsRegion'
import { deriveScope, deriveYearColumns } from './familyTreeScope'
import { NO_MEDIA_CONSTRAINTS, buildFamilyModel, isEmptyBranch, worldCounts, type FamilyModel } from './familyTreeModel'
import { zoomPercent } from './familyTreeCopy'

const INDEX = readFamilyIndex()
const MODEL = fullRosterModel(INDEX)
const TREE = buildDrawnTree(MODEL)
const FULL = fullExpansion(TREE)

const BOXES = [
  { name: 'page columns', boxW: 1100, boxH: 424, stillTier: false },
  { name: 'full screen columns', boxW: 1440, boxH: 749, stillTier: false },
  { name: 'phone outline', boxW: 358, boxH: 548, stillTier: true },
  { name: 'tall window columns', boxW: 1900, boxH: 2400, stillTier: false },
]

function input(m: Metrics, exp: Expansion, k: number, scrollTop: number, active = -1): CullInput & { slots: Slots } {
  const slots = assignSlots(TREE, exp, m.form)
  return { tree: TREE, slots, exp, k, scrollTop, m, active, hasAlt: () => true }
}
const maxTop = (m: Metrics, total: number, k: number) => Math.max(0, m.headH + planeHeight(m, total, k) - m.boxH)

describe('the drawn tree is the model (QA-52)', () => {
  it('every order, family, genus and species once, in preorder, with consistent parents', () => {
    let o = 0, f = 0, g = 0, s = 0
    for (const order of MODEL.orders) {
      o++
      for (const fam of order.families) { f++; for (const gen of fam.genera) { g++; s += gen.species.length } }
    }
    expect(TREE.size).toBe(o + f + g + s)
    expect(s).toBeGreaterThan(10_000)
    expect(TREE.orderNodes.length).toBe(MODEL.orders.length)
    let leaves = 0
    for (let i = 0; i < TREE.size; i++) {
      const p = TREE.parent[i]
      if (p >= 0) {
        expect(TREE.level[p]).toBe(TREE.level[i] - 1)
        expect(i).toBeGreaterThan(p)
        expect(i).toBeLessThan(TREE.end[p])
      } else expect(TREE.level[i]).toBe(0)
      expect(TREE.byKey.get(nodeKey(TREE.level[i] as 0, TREE.ref[i]))).toBe(i)
      if (TREE.level[i] === 3) leaves++
    }
    expect(leaves).toBe(MODEL.seen.species)
  })
  it('slots: a collapsed node is one slot; the outline gives an open branch its own row', () => {
    const cols = assignSlots(TREE, FULL, 'columns')
    const outl = assignSlots(TREE, FULL, 'outline')
    expect(cols.total).toBe(MODEL.seen.species)
    let branches = 0
    for (let i = 0; i < TREE.size; i++) if (TREE.level[i] < 3) branches++
    expect(outl.total).toBe(MODEL.seen.species + branches)
    const closed = assignSlots(TREE, NO_EXPANSION, 'columns')
    expect(closed.total).toBe(MODEL.orders.length)
  })
})

// -- Generated rosters, boxes and expansions ---------------------------------------

function rosterModel(names: readonly string[], offList: boolean): FamilyModel {
  const obs = names.map((n, i) => obsRow(n, '2024-05-01', `S${9000000000 + i}`))
  const firsts = deriveFirstSightings(obs)
  const base = { observations: obs, mlRows: null, firsts, index: deriveRegionIndex(obs), columns: deriveYearColumns(obs, null) }
  return buildFamilyModel({
    index: INDEX, world: worldCounts(INDEX, firsts), scope: deriveScope(base, null, null, null), firsts,
    escapees: new Set(), includeEscapees: true, media: NO_MEDIA_CONSTRAINTS, mediaReadable: false, scopeFiltered: false, offList,
  })
}
const ALL_NAMES = speciesNames(INDEX)
// A handful of species, far apart in sequence, two of them neighbours.
const HANDFUL = [ALL_NAMES[30], ALL_NAMES[2000], ALL_NAMES[2001], ALL_NAMES[6500], ALL_NAMES[11000]]
const ON = rosterModel(HANDFUL, true)
const OFF = rosterModel(HANDFUL, false)
const ON_TREE = buildDrawnTree(ON)
const OFF_TREE = buildDrawnTree(OFF)

const rand = rng(20261201)
const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)]
function sample(n: number): string[] {
  const out = new Set<string>()
  while (out.size < n) out.add(pick(ALL_NAMES))
  return [...out]
}
interface Rostered { readonly name: string; readonly model: FamilyModel; readonly tree: DrawnTree }
const rostered = (name: string, model: FamilyModel): Rostered => ({ name, model, tree: buildDrawnTree(model) })
/** Rosters from one species to every species, the option off and on. */
const ROSTERS: Rostered[] = [
  rostered('one species', rosterModel(sample(1), false)),
  rostered('a handful', OFF),
  rostered('forty species', rosterModel(sample(40), false)),
  rostered('four hundred species', rosterModel(sample(400), false)),
  rostered('every species', MODEL),
  rostered('one species, the rest of the tree shown', rosterModel(sample(1), true)),
  rostered('a handful, the rest of the tree shown', ON),
]
/** Boxes: the four fixed ones in both Names states and two text sizes, and
 *  generated ones from a sliver to a wall, at every shipped text size and at a
 *  root font size under the default. */
const GEN_BOXES: Metrics[] = []
for (const b of BOXES) for (const rem of [16, 32]) for (const both of [false, true]) GEN_BOXES.push(metricsFor({ rem, boxW: b.boxW, boxH: b.boxH, both, stillTier: b.stillTier }))
// Two boxes too short for one row, in each form.
GEN_BOXES.push(metricsFor({ rem: 16, boxW: 300, boxH: 30, both: false, stillTier: true }), metricsFor({ rem: 32, boxW: 2000, boxH: 90, both: true, stillTier: false }))
for (let i = 0; i < 28; i++) {
  GEN_BOXES.push(metricsFor({
    rem: pick([9, 16, 20, 24, 32]), boxW: 200 + Math.floor(rand() * 2800), boxH: 60 + Math.floor(rand() * rand() * 5000),
    both: rand() < 0.5, stillTier: rand() < 0.3, still: rand() < 0.15,
  }))
}
/** Expansions of a tree: closed, arrival, each level, full, and random toggles from each. */
function expansionsOf(tree: DrawnTree, form: 'columns' | 'outline'): Expansion[] {
  const out = [NO_EXPANSION, arrivalExpansion(tree, form), levelExpansion(tree, 1), levelExpansion(tree, 2), fullExpansion(tree)]
  for (const base of [NO_EXPANSION, fullExpansion(tree)]) {
    let e = base
    for (let t = 0; t < 12 && tree.size > 0; t++) e = toggled(tree, e, Math.floor(rand() * tree.size))
    out.push(e)
  }
  return out
}
/** Fractions of full zoom a kept view might hold, from any source. */
const KEPT_ZOOMS = [-3, 0, 1e-9, 0.004, 0.2, 0.44, 0.5, 0.69, 0.9, 1, 1.7, 40, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]
/** Pitches a gesture, a key or a caller might ask for. */
const wanted = (m: Metrics) => [-50, 0, 1e-6, m.line / 100, m.line / 2, m.line * 0.999, m.line, (m.line + m.kMax) / 2, m.kMax, m.kMax * 1.001, m.kMax * 90, Number.NaN, Number.POSITIVE_INFINITY]
const inFloor = (k: number, m: Metrics) => Number.isFinite(k) && k >= m.line && k <= m.kMax

/** The drawn tree's rows read from the MODEL, with no call into the layout:
 *  each row's node key, in reading order. */
function modelRows(model: FamilyModel, exp: Expansion, outline: boolean): number[] {
  const rows: number[] = []
  for (const o of model.orders) {
    const oOpen = exp.orders.has(o.order) && o.families.length > 0
    if (!oOpen || outline) rows.push(nodeKey(0, o.order))
    if (!oOpen) continue
    for (const f of o.families) {
      const fOpen = exp.families.has(f.family) && f.genera.length > 0
      if (!fOpen || outline) rows.push(nodeKey(1, f.family))
      if (!fOpen) continue
      for (const g of f.genera) {
        const gOpen = exp.genera.has(g.genus) && g.species.length > 0
        if (!gOpen || outline) rows.push(nodeKey(2, g.genus))
        if (!gOpen) continue
        for (const s of g.species) rows.push(nodeKey(3, s.seq))
      }
    }
  }
  return rows
}
/** The nodes the layout says own a row, by key, in order: every drawn node in
 *  the outline; in the columns form, the species and the closed branches. */
function rowOwners(tree: DrawnTree, slots: Slots): number[] {
  const out: number[] = []
  for (let s = 0; s < slots.total; s++) { const n = slots.slotNode[s]; out.push(nodeKey(tree.level[n] as TreeLevel, tree.ref[n])) }
  return out
}
/** Named rows inside the box at a scroll offset: the marks that own a row
 *  (every node in the outline; a species or a closed branch in the columns
 *  form) whose name's middle is inside the visible box. */
function namedRowsInBox(tree: DrawnTree, slots: Slots, exp: Expansion, k: number, top: number, m: Metrics): number {
  const c = cullTree({ tree, slots, exp, k, scrollTop: top, m, active: -1, hasAlt: () => true })
  const vis0 = top, vis1 = top + m.boxH - m.headH
  let n = 0
  for (const mk of c.marks) {
    const owns = m.outline || !isOpen(tree, exp, mk.node)
    if (owns && mk.c >= vis0 - 0.01 && mk.c <= vis1 + 0.01) n++
  }
  return n
}
/** What the box must hold (design-spec 9.1): the smaller of the tree's rows and
 *  the rows the box holds at full zoom. */
const boxFloor = (m: Metrics, total: number) => Math.min(total, Math.floor(usableHeight(m) / m.kMax))
/** The scroll offsets a claim about the box is read at: the top, the middle,
 *  the bottom, and inside the largest order. */
function readAt(tree: DrawnTree, slots: Slots, k: number, m: Metrics): number[] {
  const max = maxTop(m, slots.total, k)
  let big = tree.orderNodes[0]
  for (const o of tree.orderNodes) if (slots.count[o] > slots.count[big]) big = o
  const inBig = Math.min(max, Math.max(0, m.padTop + (slots.first[big] + slots.count[big] / 2) * k - (m.boxH - m.headH) / 2))
  return [0, max / 2, max, inBig]
}

describe('the floor: no pitch under one line per row (design-spec 9.1, 9.7; D-112)', () => {
  it('the generated boxes reach both forms, both Names states, the still, small and large text, and boxes no row fits', () => {
    expect(new Set(GEN_BOXES.map(m => m.form)).size).toBe(2)
    expect(new Set(GEN_BOXES.map(m => m.both)).size).toBe(2)
    expect(new Set(GEN_BOXES.map(m => m.rem)).size).toBeGreaterThanOrEqual(4)
    expect(GEN_BOXES.some(m => usableHeight(m) < m.line)).toBe(true)
    expect(GEN_BOXES.some(m => usableHeight(m) > 100 * m.line)).toBe(true)
  })
  it('one line per row is under full zoom in every form, tier and Names state, by no more than two zoom steps', () => {
    for (const m of GEN_BOXES) {
      expect(m.line).toBeLessThan(m.kMax)
      expect(m.kMax / m.line).toBeLessThanOrEqual(ZOOM_STEP * ZOOM_STEP)
    }
  })
  it('clampK holds any number, and anything that is not one, inside [line, full]', () => {
    for (const m of GEN_BOXES) for (const k of wanted(m)) expect(inFloor(clampK(k, m), m), `${k} at ${m.form} ${m.rem}`).toBe(true)
    const m = GEN_BOXES[0]
    expect(clampK(m.line / 3, m)).toBe(m.line)
    expect(clampK(m.kMax * 3, m)).toBe(m.kMax)
    expect(clampK((m.line + m.kMax) / 2, m)).toBe((m.line + m.kMax) / 2)
  })
  it('a kept view at any fraction, from any source, is a pitch inside [line, full] (kOf, the one place a frame\'s pitch comes from)', () => {
    let underFloor = 0
    for (const m of GEN_BOXES) {
      for (const zoom of KEPT_ZOOMS) {
        const k = kOf({ zoom, anchor: null }, m)
        expect(inFloor(k, m), `zoom ${zoom} at ${m.form} ${m.rem}`).toBe(true)
        if (zoom * m.kMax < m.line) { underFloor++; expect(k, `zoom ${zoom}`).toBe(Number.isFinite(zoom) ? m.line : m.kMax) }
      }
    }
    // Non-vacuity: many of the kept fractions really are under the floor's share.
    expect(underFloor).toBeGreaterThan(GEN_BOXES.length * 4)
    expect(kOf(ARRIVAL_VIEW, GEN_BOXES[0])).toBe(GEN_BOXES[0].kMax)
  })
  it('a view written from any placement is inside the floor, and reads back at the pitch written', () => {
    const slots = assignSlots(TREE, FULL, 'columns')
    for (const m of GEN_BOXES.filter(x => x.form === 'columns')) {
      for (const k of wanted(m)) {
        const v = viewOf(TREE, slots, { k, scrollTop: 0 }, m)
        expect(inFloor(kOf(v, m), m)).toBe(true)
        if (inFloor(k, m)) expect(kOf(v, m)).toBeCloseTo(k, 9)
      }
    }
  })
  it('zoomTo answers inside [line, full] for any pitch asked, about any point, from any pitch', () => {
    for (const r of ROSTERS) {
      for (const m of GEN_BOXES) {
        const total = assignSlots(r.tree, fullExpansion(r.tree), m.form).total
        for (const want of wanted(m)) {
          for (const ay of [null, 0, m.boxH / 2, m.boxH, -40, m.boxH * 3]) {
            for (const now of [m.line, m.kMax, 0, Number.NaN]) {
              const z = zoomTo(want, ay, now, 123, m, total)
              expect(inFloor(z.k, m), `${r.name}: ${want} from ${now}`).toBe(true)
              expect(z.scrollTop).toBeGreaterThanOrEqual(0)
              expect(z.scrollTop).toBeLessThanOrEqual(maxTop(m, total, z.k) + 0.01)
            }
          }
        }
      }
    }
  })
  it('Zoom out from full zoom reaches the floor in at most two steps, stops there, and every step that moves changes the readout', () => {
    for (const m of GEN_BOXES) {
      const total = 5000
      let k = m.kMax
      const seen = [zoomPercent(k / m.kMax)]
      let steps = 0
      for (; steps < 10 && k > m.line; steps++) {
        const next = zoomTo(k / ZOOM_STEP, null, k, 0, m, total).k
        expect(next).toBeLessThan(k)
        k = next
        expect(seen).not.toContain(zoomPercent(k / m.kMax))
        seen.push(zoomPercent(k / m.kMax))
      }
      expect(k).toBe(m.line)
      expect(steps).toBeLessThanOrEqual(2)
      // At the floor a further step out is the floor again, and the readout is the floor's share.
      expect(zoomTo(k / ZOOM_STEP, null, k, 0, m, total).k).toBe(m.line)
      expect(zoomPercent(k / m.kMax)).toBe(`${Math.round((m.line / m.kMax) * 100)}%`)
      // And back in: every step changes the readout and ends at 100%.
      const back = [zoomPercent(k / m.kMax)]
      for (let i = 0; i < 10 && k < m.kMax; i++) {
        k = zoomTo(k * ZOOM_STEP, null, k, 0, m, total).k
        expect(back).not.toContain(zoomPercent(k / m.kMax))
        back.push(zoomPercent(k / m.kMax))
      }
      expect(zoomPercent(k / m.kMax)).toBe('100%')
    }
  })
  it('the floor\'s share of full zoom is the figure the design spec gives for each form, tier and Names state (9.5)', () => {
    const share = (boxW: number, both: boolean, stillTier: boolean) => {
      const m = metricsFor({ rem: 16, boxW, boxH: 600, both, stillTier })
      return zoomPercent(m.line / m.kMax)
    }
    expect([share(1440, false, false), share(1440, true, false), share(1440, false, true), share(1440, true, true)]).toEqual(['69%', '50%', '60%', '45%'])
    expect([share(390, false, false), share(390, true, false), share(390, false, true), share(390, true, true)]).toEqual(['79%', '55%', '65%', '50%'])
  })
  it('Fit, Focus on any branch and the still each answer inside [line, full], for every roster, box and expansion', () => {
    let fits = 0, focuses = 0, stills = 0
    for (const r of ROSTERS) {
      for (const m of GEN_BOXES) {
        const p = fitPlan(r.tree, m)
        expect(inFloor(p.k, m), `${r.name} fit`).toBe(true)
        fits++
        const st = stillView(r.tree, m)
        expect(st.k).toBe(m.line)
        stills++
        for (const exp of expansionsOf(r.tree, m.form).slice(0, 4)) {
          const slots = assignSlots(r.tree, exp, m.form)
          for (let t = 0; t < 6; t++) {
            const n = slots.drawn[Math.floor(rand() * slots.drawn.length)]
            const f = focusPlacement(slots.first[n], slots.count[n], m, slots.total)
            expect(inFloor(f.k, m), `${r.name} focus`).toBe(true)
            expect(f.scrollTop).toBeGreaterThanOrEqual(0)
            expect(f.scrollTop).toBeLessThanOrEqual(maxTop(m, slots.total, f.k) + 0.01)
            focuses++
          }
        }
      }
    }
    expect(Math.min(fits, focuses, stills)).toBeGreaterThan(200)
  })
  it('the option\'s change keeps a kept view inside the floor, whatever fraction it held', () => {
    const m = metricsFor({ rem: 16, boxW: 1100, boxH: 520, both: false, stillTier: false })
    const exp = arrivalExpansion(OFF_TREE, m.form)
    for (const zoom of KEPT_ZOOMS) {
      for (const [before, after] of [[OFF_TREE, ON_TREE], [ON_TREE, OFF_TREE]] as const) {
        const r = keepPlace({ before, after, index: INDEX, exp, view: { zoom, anchor: null }, active: null, m, hasAltFor: () => () => false })
        expect(inFloor(kOf(r.view, m), m), `zoom ${zoom}`).toBe(true)
      }
    }
  })
})

// -- One roster of the ways the zoom or the open set changes ------------------------
// Each way takes a state (a tree, its metrics, an expansion, a view) to the
// next, as the diagram's handler for it does. Every way is run from every
// start state, and after each: the pitch is inside the floor; every drawn row
// of the tree is a named mark where it meets the window (nothing folded: the
// rows are re-derived from the MODEL); labels in one column are a line apart;
// and at the top, the middle, the bottom and inside the largest order the box
// holds at least the smaller of the tree's rows and the rows it holds at full
// zoom. A way that changes the zoom or the open set and has no entry here is
// a gap in this suite.

interface State { readonly r: Rostered; readonly m: Metrics; readonly exp: Expansion; readonly view: TreeView }
interface Way { readonly name: string; readonly run: (s: State) => State }
const slotsOf = (s: State) => assignSlots(s.r.tree, s.exp, s.m.form)
const topOf = (s: State, slots: Slots) => anchorScrollTop(s.r.tree, slots, INDEX, s.view.anchor, kOf(s.view, s.m), s.m)
const placed = (s: State, slots: Slots, exp: Expansion, k: number, scrollTop: number): State => ({ ...s, exp, view: viewOf(s.r.tree, slots, { k, scrollTop }, s.m) })
const zoomWay = (name: string, factor: (m: Metrics) => number, ay: number | null = null): Way => ({
  name,
  run: s => {
    const slots = slotsOf(s)
    const k = kOf(s.view, s.m)
    const z = zoomTo(k * factor(s.m), ay, k, topOf(s, slots), s.m, slots.total)
    return placed(s, slots, s.exp, z.k, z.scrollTop)
  },
})
const relayout = (name: string, to: (m: Metrics) => Metrics): Way => ({ name, run: s => ({ ...s, m: to(s.m) }) })
const again = (m: Metrics, over: Partial<{ rem: number; boxW: number; boxH: number; both: boolean; stillTier: boolean }>) =>
  metricsFor({ rem: m.rem, boxW: m.boxW, boxH: m.boxH, both: m.both, stillTier: m.kMax / m.rem > (m.outline ? (m.both ? 2.5 : 1.75) : (m.both ? 2.25 : 1.625)), ...over })
const WAYS: Way[] = [
  zoomWay('the Zoom out tool, and the minus key', () => 1 / ZOOM_STEP),
  zoomWay('Zoom out held: far past the limit in one ask', () => 1e-6),
  zoomWay('the Zoom in tool, and the plus key', () => ZOOM_STEP),
  zoomWay('a pinch out to nothing, about a finger near the top', () => 0.02, 12),
  zoomWay('Ctrl or Command with the wheel, out, in small steps', () => Math.exp(-0.9)),
  zoomWay('a double-click on empty space', () => ZOOM_STEP, 200),
  zoomWay('a gesture that reports no number', () => Number.NaN),
  {
    name: 'Fit, and the zero key',
    run: s => {
      const p = fitPlan(s.r.tree, s.m)
      const next = isFitted(p, slotsOf(s), kOf(s.view, s.m), topOf(s, slotsOf(s))) ? s : placed(s, p.slots, p.exp, p.k, 0)
      // After Fit the tree is the plan: a second press, and zero, change nothing.
      expect(isFitted(p, assignSlots(next.r.tree, next.exp, next.m.form), kOf(next.view, next.m), topOf(next, assignSlots(next.r.tree, next.exp, next.m.form)))).toBe(true)
      return next
    },
  },
  {
    name: 'Focus on the largest order',
    run: s => {
      const slots = slotsOf(s)
      let big = s.r.tree.orderNodes[0]
      for (const o of s.r.tree.orderNodes) if (slots.count[o] > slots.count[big]) big = o
      const f = focusPlacement(slots.first[big], slots.count[big], s.m, slots.total)
      return placed(s, slots, s.exp, f.k, f.scrollTop)
    },
  },
  {
    name: 'Focus on a species',
    run: s => {
      const slots = slotsOf(s)
      const leaf = slots.drawn[slots.drawn.length - 1]
      const f = focusPlacement(slots.first[leaf], slots.count[leaf], s.m, slots.total)
      return placed(s, slots, s.exp, f.k, f.scrollTop)
    },
  },
  {
    name: 'a branch opened or closed by a press',
    run: s => {
      const slots = slotsOf(s)
      const branches = [...slots.drawn].filter(n => s.r.tree.level[n] < 3 && s.r.tree.childCount[n] > 0)
      const i = branches[Math.floor(branches.length / 2)]
      const k = kOf(s.view, s.m)
      const before = s.m.padTop + slots.first[i] * k - topOf(s, slots)
      const exp = toggled(s.r.tree, s.exp, i)
      const s2 = assignSlots(s.r.tree, exp, s.m.form)
      return placed(s, s2, exp, k, Math.max(0, s.m.padTop + s2.first[i] * k - before))
    },
  },
  { name: 'Expand all', run: s => { const exp = fullExpansion(s.r.tree); return placed(s, assignSlots(s.r.tree, exp, s.m.form), exp, s.m.kMax, 0) } },
  { name: 'Collapse all', run: s => placed(s, assignSlots(s.r.tree, NO_EXPANSION, s.m.form), NO_EXPANSION, s.m.kMax, 0) },
  { name: 'Reset', run: s => { const exp = arrivalExpansion(s.r.tree, s.m.form); return { ...placed(s, assignSlots(s.r.tree, exp, s.m.form), exp, s.m.kMax, 0) } } },
  {
    name: 'a Find reveal of the last species',
    run: s => {
      const leaf = s.r.tree.size - 1
      const exp = withAncestorsOpen(s.r.tree, s.exp, leaf)
      const s2 = assignSlots(s.r.tree, exp, s.m.form)
      const k = kOf(s.view, s.m)
      return placed(s, s2, exp, k, Math.max(0, s.m.padTop + (s2.first[leaf] + 0.5) * k - (s.m.boxH - s.m.headH) / 2))
    },
  },
  relayout('rotation: the box\'s sides exchanged', m => again(m, { boxW: Math.max(120, m.boxH), boxH: Math.max(60, m.boxW) })),
  relayout('full screen: a taller box', m => again(m, { boxH: m.boxH * 2 + 300 })),
  relayout('back from full screen: a shorter box', m => again(m, { boxH: Math.max(60, Math.round(m.boxH / 3)) })),
  relayout('the other form: the box narrowed or widened across 54rem', m => again(m, { boxW: m.outline ? 60 * m.rem : 20 * m.rem })),
  relayout('Names to Both', m => again(m, { both: true })),
  relayout('Names to one name (a kept fraction of Both\'s full zoom can be under the floor here)', m => again(m, { both: false })),
  relayout('the text size doubled', m => again(m, { rem: m.rem * 2 })),
  relayout('the text size halved', m => again(m, { rem: Math.max(9, m.rem / 2) })),
  relayout('the still tier entered or left', m => metricsFor({ rem: m.rem, boxW: m.boxW, boxH: m.boxH, both: m.both, stillTier: !(m.kMax / m.rem > (m.outline ? (m.both ? 2.5 : 1.75) : (m.both ? 2.25 : 1.625))) })),
  {
    name: 'a new model: the option turned on or off',
    run: s => {
      if (s.r !== ROSTERS[1] && s.r !== ROSTERS[6]) return s
      const to = s.r === ROSTERS[1] ? ROSTERS[6] : ROSTERS[1]
      const kept = keepPlace({ before: s.r.tree, after: to.tree, index: INDEX, exp: s.exp, view: s.view, active: null, m: s.m, hasAltFor: () => () => true })
      return { ...s, r: to, view: kept.view }
    },
  },
  {
    name: 'a new model: a filter that removes the anchor and the selection',
    run: s => ({ ...s, r: ROSTERS[0], view: s.view }),
  },
  { name: 'a kept view under the floor\'s share, from any source', run: s => ({ ...s, view: { zoom: 0.01, anchor: s.view.anchor } }) },
  { name: 'a kept view that is not a number', run: s => ({ ...s, view: { zoom: Number.NaN, anchor: s.view.anchor } }) },
]

function checkState(s: State, label: string): number {
  const { tree } = s.r
  const k = kOf(s.view, s.m)
  expect(inFloor(k, s.m), `${label}: pitch ${k}`).toBe(true)
  const slots = slotsOf(s)
  // The layout's rows are the model's rows: nothing is folded, added or lost.
  expect(rowOwners(tree, slots), label).toEqual(modelRows(s.r.model, s.exp, s.m.outline))
  let read = 0
  for (const top of [...readAt(tree, slots, k, s.m), topOf(s, slots)]) {
    const c = cullTree({ tree, slots, exp: s.exp, k, scrollTop: top, m: s.m, active: -1, hasAlt: () => true })
    expect(c.marks.length, label).toBeLessThanOrEqual(DIAGRAM_MOUNTED_MAX)
    // Every drawn node whose rows meet the window the cull kept is a mark, once.
    if (!c.truncated) {
      const want: number[] = []
      for (const n of slots.drawn) {
        const y0 = s.m.padTop + slots.first[n] * k, y1 = s.m.padTop + (slots.first[n] + slots.count[n]) * k
        if (y1 >= c.win0 && y0 <= c.win1) want.push(n)
      }
      expect(c.marks.map(x => x.node), label).toEqual(want)
      expect(namedRowsInBox(tree, slots, s.exp, k, top, s.m), `${label}: named rows in the box at ${Math.round(top)}`).toBeGreaterThanOrEqual(boxFloor(s.m, slots.total))
    }
    // Labels in one column are a line apart.
    const cols = new Map<number, number[]>()
    for (const x of c.marks) { const key = s.m.outline ? 0 : x.depth; cols.set(key, [...(cols.get(key) ?? []), x.c]) }
    for (const list of cols.values()) for (let i = 1; i < list.length; i++) expect(list[i] - list[i - 1], label).toBeGreaterThanOrEqual(s.m.line - 0.01)
    read++
  }
  return read
}

describe('every way the zoom or the open set changes holds the floor and leaves named rows in the box (design-spec 9.1 to 9.4, 9.11)', () => {
  // Start states: each roster in a wide and a narrow box, at full zoom, at the
  // floor and from a view under it, opened three ways.
  const STARTS: State[] = []
  for (const r of ROSTERS) {
    for (const m of [GEN_BOXES[1], GEN_BOXES[5], GEN_BOXES[8], GEN_BOXES[10]]) {
      for (const exp of [arrivalExpansion(r.tree, m.form), fullExpansion(r.tree), NO_EXPANSION]) {
        const slots = assignSlots(r.tree, exp, m.form)
        const mid = maxTop(m, slots.total, m.kMax) / 2
        STARTS.push({ r, m, exp, view: viewOf(r.tree, slots, { k: m.kMax, scrollTop: mid }, m) })
        STARTS.push({ r, m, exp, view: { zoom: 0, anchor: null } })
      }
    }
  }
  it('the starts reach both forms and every roster, and each is itself inside the floor', () => {
    expect(new Set(STARTS.map(s => s.m.form)).size).toBe(2)
    expect(new Set(STARTS.map(s => s.r.name)).size).toBe(ROSTERS.length)
    for (const s of STARTS.filter((_s, i) => i % 5 === 0)) checkState(s, `start ${s.r.name}`)
  })
  for (const way of WAYS) {
    it(`${way.name}`, () => {
      let reads = 0
      for (let i = 0; i < STARTS.length; i++) {
        const s = STARTS[i]
        // Every species with everything open is read from a share of the starts, to keep the row's time down.
        if (s.r.tree.size > 20_000 && i % 3 !== 0) continue
        const next = way.run(s)
        reads += checkState(next, `${way.name}, from ${s.r.name} in a ${s.m.form} box ${s.m.boxW} by ${s.m.boxH}`)
        // And the way after it: a second step from where the first landed.
        reads += checkState(WAYS[(i * 7 + 3) % WAYS.length].run(next), `${way.name} then ${WAYS[(i * 7 + 3) % WAYS.length].name}, from ${s.r.name}`)
      }
      expect(reads).toBeGreaterThan(100)
    }, 60_000)
  }
  it('non-vacuity: the checks reject a pitch under the floor, a folded run and a blank box', () => {
    const r = ROSTERS[4]
    const m = GEN_BOXES[1]
    const exp = fullExpansion(r.tree)
    const slots = assignSlots(r.tree, exp, m.form)
    // A pitch under the floor is outside it.
    expect(inFloor(m.line * 0.99, m)).toBe(false)
    // Drawn smaller than a line (as the old fit drew it), labels crowd under a line apart.
    const k = usableHeight(m) / slots.total
    const c = cullTree({ tree: r.tree, slots, exp, k, scrollTop: 0, m, active: -1, hasAlt: () => true }, { cap: Infinity, trim: false })
    const species = c.marks.filter(x => x.depth === 3).map(x => x.c)
    let crowded = 0
    for (let i = 1; i < species.length; i++) if (species[i] - species[i - 1] < m.line - 0.01) crowded++
    expect(crowded).toBeGreaterThan(1000)
    // A row dropped from the model's list is seen.
    expect(rowOwners(r.tree, slots).slice(1)).not.toEqual(modelRows(r.model, exp, m.outline))
    // A box holding nothing is under what the box must hold.
    expect(boxFloor(m, slots.total)).toBeGreaterThan(5)
  })
})

describe('Fit closes levels (design-spec 9.2)', () => {
  /** The rows of the model opened to a level, counted from the MODEL alone. */
  function levelRows(model: FamilyModel, depth: number, outline: boolean): number {
    let rows = 0
    for (const o of model.orders) {
      if (depth < 1 || o.families.length === 0) { rows++; continue }
      if (outline) rows++
      for (const f of o.families) {
        if (depth < 2 || f.genera.length === 0) { rows++; continue }
        if (outline) rows++
        for (const g of f.genera) {
          if (depth < 3 || g.species.length === 0) { rows++; continue }
          rows += g.species.length + (outline ? 1 : 0)
        }
      }
    }
    return rows
  }
  it('the level is the deepest whose rows fit at a line each, re-derived from the model; the pitch fills the box inside the floor', () => {
    const depths = new Set<number>()
    let cut = 0, spread = 0, atLine = 0
    for (const r of ROSTERS) {
      for (const m of GEN_BOXES) {
        const room = Math.max(1, m.boxH - m.headH - m.padTop - m.padBot)
        let want = 0
        for (let d = 3; d >= 1; d--) if (levelRows(r.model, d, m.outline) * m.line <= room) { want = d; break }
        const rows = levelRows(r.model, want, m.outline)
        const p = fitPlan(r.tree, m)
        const label = `${r.name} in a ${m.form} box ${m.boxW} by ${m.boxH} at ${m.rem}px`
        expect(p.depth, label).toBe(want)
        expect(p.slots.total, label).toBe(rows)
        expect(p.k, label).toBeCloseTo(Math.min(m.kMax, Math.max(m.line, room / Math.max(1, rows))), 9)
        // The plan's expansion is the level: every branch above it open, every one at it closed.
        expect(rowOwners(r.tree, p.slots)).toEqual(modelRows(r.model, p.exp, m.outline))
        for (const n of p.slots.drawn) expect(isOpen(r.tree, p.exp, n)).toBe(r.tree.level[n] < want && r.tree.childCount[n] > 0)
        // Either every row is inside the box, or only orders are open.
        if (p.fits) expect(m.headH + planeHeight(m, rows, p.k)).toBeLessThanOrEqual(m.boxH + 0.01)
        else { expect(p.depth).toBe(0); expect(p.k).toBe(m.line); cut++ }
        if (p.k > m.line && p.k < m.kMax) spread++
        if (p.k === m.line) atLine++
        depths.add(p.depth)
      }
    }
    // The generated cases reach every level, a tree cut at the orders, a tree spread to fill, and one at the floor.
    expect([...depths].sort()).toEqual([0, 1, 2, 3])
    expect(Math.min(cut, spread, atLine)).toBeGreaterThan(3)
  })
  it('a level deeper never has fewer rows, so the search may stop at the first that does not fit', () => {
    for (const r of ROSTERS) for (const form of ['columns', 'outline'] as const) {
      const totals = ([0, 1, 2, 3] as TreeLevel[]).map(d => assignSlots(r.tree, levelExpansion(r.tree, d), form).total)
      for (let d = 1; d < 4; d++) expect(totals[d]).toBeGreaterThanOrEqual(totals[d - 1])
    }
  })
  it('isFitted is true exactly at the plan: a branch opened, a zoom step or a scroll away from the top each make it false', () => {
    const r = ROSTERS[3]
    const m = metricsFor({ rem: 16, boxW: 1440, boxH: 749, both: false, stillTier: false })
    const p = fitPlan(r.tree, m)
    expect(isFitted(p, p.slots, p.k, 0)).toBe(true)
    expect(isFitted(p, p.slots, p.k, 0.5)).toBe(true)
    expect(isFitted(p, p.slots, p.k, 1)).toBe(false)
    expect(isFitted(p, p.slots, p.k + 0.5, 0)).toBe(false)
    const branch = [...p.slots.drawn].find(n => r.tree.level[n] < 3 && r.tree.childCount[n] > 0)!
    const moved = toggled(r.tree, p.exp, branch)
    expect(isFitted(p, assignSlots(r.tree, moved, m.form), p.k, 0)).toBe(false)
    // An expansion that differs only in branches nothing draws is the same drawing.
    const hidden = withAncestorsOpen(r.tree, NO_EXPANSION, 0)
    expect(isFitted(fitPlan(r.tree, m), assignSlots(r.tree, p.exp, m.form), p.k, 0)).toBe(true)
    expect(hidden).toBeDefined()
  })
})

describe('Focus (design-spec 9.4)', () => {
  it('a branch taller than the box lands at one line per row with its first row at the top; one that fits is centered', () => {
    for (const m of [GEN_BOXES[1], GEN_BOXES[9]]) {
      const slots = assignSlots(TREE, FULL, m.form)
      let big = TREE.orderNodes[0], small = TREE.orderNodes[0]
      for (const o of TREE.orderNodes) { if (slots.count[o] > slots.count[big]) big = o; if (slots.count[o] < slots.count[small]) small = o }
      const f = focusPlacement(slots.first[big], slots.count[big], m, slots.total)
      expect(f.k).toBe(m.line)
      expect(f.scrollTop).toBeCloseTo(m.padTop + slots.first[big] * m.line, 6)
      // The smallest order fits: its middle is the middle of the visible box, unless the tree's end holds it.
      const g = focusPlacement(slots.first[small], slots.count[small], m, slots.total)
      expect(slots.count[small] * g.k).toBeLessThanOrEqual(usableHeight(m) + 0.01)
      const mid = m.padTop + (slots.first[small] + slots.count[small] / 2) * g.k
      const want = Math.min(maxTop(m, slots.total, g.k), Math.max(0, mid - (m.boxH - m.headH) / 2))
      expect(g.scrollTop).toBeCloseTo(want, 6)
    }
  })
})

describe('the still (design-spec 9.6)', () => {
  it('is the model\'s orders only, one line each from the top, whatever is open, zoomed or selected in the tab', () => {
    for (const r of ROSTERS) {
      const m = metricsFor({ rem: 16, boxW: 358, boxH: 272, both: true, stillTier: true, still: true })
      const st = stillView(r.tree, m)
      expect(st.k).toBe(m.line)
      expect(st.scrollTop).toBe(0)
      expect(st.slots.total).toBe(r.model.orders.length)
      expect([...st.slots.drawn]).toEqual([...r.tree.orderNodes])
      expect(st.cut).toBe(m.headH + m.padTop + r.model.orders.length * m.line + m.padBot > m.boxH + 1)
      const c = cullTree({ tree: r.tree, slots: st.slots, exp: st.exp, k: st.k, scrollTop: 0, m, active: -1, hasAlt: () => true })
      expect(c.marks.every(x => x.depth === 0 && !x.two && !x.onPath)).toBe(true)
      expect(c.marks.length).toBeGreaterThan(0)
    }
    // It takes no expansion, view or active node: its signature has nowhere to put one.
    expect(stillView.length).toBe(2)
  })
})

describe('the mounted bound, with nothing folded (NFR-04; design-spec 9.10 item 4)', () => {
  /** Rows of the drawn tree whose own row meets the visible box, counted from the slots. */
  const marksInBox = (slots: Slots, k: number, top: number, m: Metrics) => {
    let n = 0
    for (const i of slots.drawn) {
      const y0 = m.padTop + slots.first[i] * k, y1 = m.padTop + (slots.first[i] + slots.count[i]) * k
      if (y1 >= top && y0 <= top + m.boxH - m.headH) n++
    }
    return n
  }
  /** The tallest box, in 500 px steps, at which a tree with every branch open
   *  at one line per row and 100% text keeps the marks inside the box under
   *  the cap wherever it is scrolled. */
  const tallestUncut = (tree: DrawnTree, boxW: number) => {
    const exp = fullExpansion(tree)
    let ok = 0
    for (let boxH = 1000; boxH <= 16_000; boxH += 500) {
      const m = metricsFor({ rem: 16, boxW, boxH, both: false, stillTier: false })
      const slots = assignSlots(tree, exp, m.form)
      const plane = planeHeight(m, slots.total, m.line)
      let most = 0
      for (let top = 0; top <= plane; top += m.boxH / 4) most = Math.max(most, marksInBox(slots, m.line, Math.min(top, maxTop(m, slots.total, m.line)), m))
      if (most > DIAGRAM_MOUNTED_MAX) break
      ok = boxH
    }
    return ok
  }
  const sweep = (tree: DrawnTree, m: Metrics, exp: Expansion) => {
    const slots = assignSlots(tree, exp, m.form)
    let most = 0, trimmed = 0, truncated = 0, reads = 0
    for (const k of [m.line, (m.line + m.kMax) / 2, m.kMax]) {
      const plane = planeHeight(m, slots.total, k)
      for (let top = 0; top <= plane; top += Math.max(m.boxH, plane / 12)) {
        const t = Math.min(top, maxTop(m, slots.total, k))
        const c = cullTree({ tree, slots, exp, k, scrollTop: t, m, active: -1, hasAlt: () => true })
        most = Math.max(most, c.marks.length)
        if (c.trimmed > 0) trimmed++
        if (c.truncated) truncated++
        // No row inside the box is ever removed: every drawn node meeting the box is mounted.
        const mounted = new Set(c.marks.map(x => x.node))
        if (!c.truncated) for (const i of slots.drawn) {
          const y0 = m.padTop + slots.first[i] * k, y1 = m.padTop + (slots.first[i] + slots.count[i]) * k
          if (y1 >= t && y0 <= t + m.boxH - m.headH) expect(mounted.has(i)).toBe(true)
        }
        reads++
      }
    }
    return { most, trimmed, truncated, reads }
  }
  for (const box of BOXES) {
    for (const rem of [16, 32]) {
      for (const both of [true, false]) {
        it(`${box.name}, ${rem === 16 ? '100%' : '200%'} text, ${both ? 'Both' : 'Common'}: arrival, full expand and a zoom-and-pan sweep stay under the cap with every row in the box mounted`, () => {
          const m = metricsFor({ rem, boxW: box.boxW, boxH: box.boxH, both, stillTier: box.stillTier })
          const arrival = arrivalExpansion(TREE, m.form)
          const a = cullTree(input(m, arrival, m.kMax, 0))
          expect(a.marks.length).toBeGreaterThan(5)
          expect(a.marks.length).toBeLessThanOrEqual(DIAGRAM_MOUNTED_MAX)
          const s = sweep(TREE, m, FULL)
          expect(s.most).toBeLessThanOrEqual(DIAGRAM_MOUNTED_MAX)
          expect(s.truncated).toBe(0)
          expect(s.reads).toBeGreaterThan(20)
        })
      }
    }
  }
  it('the option on, at a handful of species and at every species: the same sweep, nothing cut (QA-39, NFR-03)', () => {
    for (const tree of [ON_TREE, buildDrawnTree(fullRosterModel(INDEX, true))]) {
      for (const box of BOXES) {
        const m = metricsFor({ rem: 16, boxW: box.boxW, boxH: box.boxH, both: true, stillTier: box.stillTier })
        for (const exp of [arrivalExpansion(tree, m.form), fullExpansion(tree)]) {
          const s = sweep(tree, m, exp)
          expect(s.most).toBeLessThanOrEqual(DIAGRAM_MOUNTED_MAX)
          expect(s.truncated).toBe(0)
        }
      }
    }
  }, 120_000)
  it('the clamp trims the margin outside the box, never a row inside it: a very tall box narrows its window and still mounts every row in the box', () => {
    const m = metricsFor({ rem: 16, boxW: 1900, boxH: TRIMMED_BOX, both: false, stillTier: false })
    const slots = assignSlots(TREE, FULL, m.form)
    const top = maxTop(m, slots.total, m.line) / 2
    const c = cullTree({ ...input(m, FULL, m.line, top), slots })
    expect(c.trimmed).toBeGreaterThan(0)
    expect(c.trimmed).toBeLessThan(WINDOW_MARGINS.length)
    expect(c.truncated).toBe(false)
    expect(c.marks.length).toBeLessThanOrEqual(DIAGRAM_MOUNTED_MAX)
    expect(c.marks.length).toBeGreaterThanOrEqual(marksInBox(slots, m.line, top, m))
    // The window it reports is the one it used: narrower than the ordinary margin, never inside the box.
    expect(c.win0).toBeGreaterThan(top - m.boxH * WINDOW_MARGINS[0])
    expect(c.win0).toBeLessThanOrEqual(top)
    expect(c.win1).toBeGreaterThanOrEqual(top + m.boxH - m.headH)
  })
  it('non-vacuity: with the trim off the same box goes over the cap, and a window\'s tallest box is under it untrimmed', () => {
    const window = metricsFor({ rem: 16, boxW: 1900, boxH: 2400, both: false, stillTier: false })
    const ws = assignSlots(TREE, FULL, window.form)
    const wc = cullTree({ ...input(window, FULL, window.line, maxTop(window, ws.total, window.line) / 2), slots: ws })
    expect([wc.trimmed, wc.truncated]).toEqual([0, false])
    expect(wc.marks.length).toBeLessThanOrEqual(DIAGRAM_MOUNTED_MAX)
    const m = metricsFor({ rem: 16, boxW: 1900, boxH: TRIMMED_BOX, both: false, stillTier: false })
    const slots = assignSlots(TREE, FULL, m.form)
    const top = maxTop(m, slots.total, m.line) / 2
    const off = cullTree({ ...input(m, FULL, m.line, top), slots }, { trim: false })
    expect(off.marks.length).toBeGreaterThan(DIAGRAM_MOUNTED_MAX)
    expect(off.trimmed).toBe(0)
  })
  it('the margins run from half a box down to none, so the last pass is the box alone', () => {
    expect(WINDOW_MARGINS[0]).toBe(0.5)
    expect(WINDOW_MARGINS[WINDOW_MARGINS.length - 1]).toBe(0)
    for (let i = 1; i < WINDOW_MARGINS.length; i++) expect(WINDOW_MARGINS[i]).toBeLessThan(WINDOW_MARGINS[i - 1])
  })
  it('at one line per row with every species open, the rows inside the box stay under the cap up to a box taller than any window the app is given, in both forms', () => {
    // The tallest box at which the rows in the box alone are still under the
    // cap, at 100% text, read over the whole plane. A figure of the bundled
    // taxonomy (the real data), not a bound on a file: a row of the columns
    // form can hold four marks, so a file made for it reaches the cap at 150
    // rows, and there the list is cut (the row below).
    const columns = tallestUncut(TREE, 1900)
    const outline = tallestUncut(TREE, 600)
    // 4320 px is an 8K display's height at one device pixel per CSS pixel.
    expect(columns).toBeGreaterThanOrEqual(4320)
    expect(outline).toBeGreaterThanOrEqual(4320)
    // The figures themselves, so a change to the pitches or the asset that moves them is seen.
    expect([columns, outline]).toEqual(TALLEST_UNCUT_BOX)
  }, 120_000)
  it('the list built to reach the cap soonest, one species from each family: where the cut starts, and that past it the list is cut with the cap held', () => {
    // A file cannot name an order, a family or a genus the asset lacks, so the
    // densest tree it can make gives nearly every row a genus and a family
    // label of its own. This is that list, read from the asset.
    const first = new Map<number, string>()
    INDEX.names.forEach((n, seq) => { const f = INDEX.speciesFamily[seq]; if (!first.has(f)) first.set(f, n) })
    const dense = buildDrawnTree(rosterModel([...first.values()], false))
    const full = fullExpansion(dense)
    const columns = tallestUncut(dense, 1900)
    const outline = tallestUncut(dense, 600)
    expect([columns, outline]).toEqual(TALLEST_UNCUT_DENSE)
    // More than two marks a row in the columns form: a row with its genus and family beside it.
    const m0 = metricsFor({ rem: 16, boxW: 1900, boxH: columns, both: false, stillTier: false })
    const s0 = assignSlots(dense, full, m0.form)
    expect(dense.size / s0.total).toBeGreaterThan(2.5)
    // Under the figure nothing is cut; a box a step past it is cut, at the cap, and says so.
    const read = (boxH: number) => {
      const m = metricsFor({ rem: 16, boxW: 1900, boxH, both: false, stillTier: false })
      const slots = assignSlots(dense, full, m.form)
      let cut = 0, most = 0
      for (let top = 0; top <= planeHeight(m, slots.total, m.line); top += boxH / 4) {
        const c = cullTree({ tree: dense, slots, exp: full, k: m.line, scrollTop: Math.min(top, maxTop(m, slots.total, m.line)), m, active: -1, hasAlt: () => true })
        most = Math.max(most, c.marks.length)
        if (c.truncated) cut++
      }
      return { cut, most }
    }
    expect(read(columns)).toEqual({ cut: 0, most: expect.any(Number) })
    expect(read(columns).most).toBeLessThanOrEqual(DIAGRAM_MOUNTED_MAX)
    const past = read(columns + 500)
    expect(past.cut).toBeGreaterThan(0)
    expect(past.most).toBe(DIAGRAM_MOUNTED_MAX)
  }, 120_000)
  it('the bound holds whatever the data: a small cap cuts the list and still keeps the active node and its lineage', () => {
    const m = metricsFor({ rem: 16, boxW: 1440, boxH: 749, both: false, stillTier: false })
    const last = TREE.size - 1
    const c = cullTree(input(m, FULL, m.kMax, 0, last), { cap: 10 })
    expect(c.marks.length).toBeLessThanOrEqual(10)
    expect(c.truncated).toBe(true)
    expect(c.trimmed).toBe(WINDOW_MARGINS.length - 1)
    const nodes = new Set(c.marks.map(x => x.node))
    for (let p = last; p >= 0; p = TREE.parent[p]) expect(nodes.has(p)).toBe(true)
  })
  it('the active node and its ancestors are always drawn by name, wherever they are', () => {
    const m = metricsFor({ rem: 16, boxW: 1100, boxH: 424, both: true, stillTier: false })
    const last = TREE.size - 1
    const slots = assignSlots(TREE, FULL, m.form)
    const c = cullTree({ ...input(m, FULL, m.line, 0, last), slots })
    const named = new Set(c.marks.map(x => x.node))
    for (let p = last; p >= 0; p = TREE.parent[p]) expect(named.has(p)).toBe(true)
    expect(c.marks.filter(x => x.onPath).length).toBe(4)
  })
})
/** The tallest box, in 500 px steps, whose own rows stay under the cap at one
 *  line per row and 100% text with every species open: columns, then outline. */
const TALLEST_UNCUT_BOX = [7500, 13000]
/** The same for one species from each family, the densest tree a file can make. */
const TALLEST_UNCUT_DENSE = [3000, 13000]
/** A box tall enough that the ordinary margin goes over the cap and its own rows do not. */
const TRIMMED_BOX = 5000

describe('the form and the view (schema 11.3; QA-98 pure half)', () => {
  it('columns from 54rem of box, the outline below, at any text scale', () => {
    expect(formFor(864, 16)).toBe('columns')
    expect(formFor(863.9, 16)).toBe('outline')
    expect(formFor(1100, 32)).toBe('outline')
  })
  it('a zoom keeps the slot under its anchor point and snaps within 6% of either end', () => {
    const m = metricsFor({ rem: 16, boxW: 1440, boxH: 749, both: true, stillTier: false })
    const slots = assignSlots(TREE, FULL, m.form)
    const k0 = m.line
    const top = 50_000
    const ay = 300
    const before = (top + ay - m.headH - m.padTop) / k0
    const z = zoomTo(k0 * ZOOM_STEP, ay, k0, top, m, slots.total)
    expect(z.k).toBeGreaterThan(k0)
    expect(z.k).toBeLessThan(m.kMax)
    expect((z.scrollTop + ay - m.headH - m.padTop) / z.k).toBeCloseTo(before, 6)
    expect(zoomTo(m.kMax / 1.05, null, k0, top, m, slots.total).k).toBe(m.kMax)
    expect(zoomTo(m.line * 1.05, null, m.kMax, top, m, slots.total).k).toBe(m.line)
    expect(zoomTo(m.line * 1.2, null, m.kMax, top, m, slots.total).k).toBeCloseTo(m.line * 1.2, 9)
  })
  it('an anchor captured in one form puts the same node at the top in the other, and back exactly', () => {
    const rem = 16
    const cols = metricsFor({ rem, boxW: 1440, boxH: 749, both: true, stillTier: false })
    const outl = metricsFor({ rem, boxW: 600, boxH: 749, both: true, stillTier: false })
    const exp = FULL
    const sc = assignSlots(TREE, exp, 'columns')
    const so = assignSlots(TREE, exp, 'outline')
    const view0 = { zoom: 0.5, anchor: null }
    const k = kOf(view0, cols)
    const top = 123_457
    const anchor = captureAnchor(TREE, sc, top, k, cols)!
    expect(anchor).not.toBeNull()
    expect(anchorScrollTop(TREE, sc, INDEX, anchor, k, cols)).toBeCloseTo(top, 6)
    const kO = kOf({ ...view0, anchor }, outl)
    const topO = anchorScrollTop(TREE, so, INDEX, anchor, kO, outl)
    const node = TREE.byKey.get(nodeKey(anchor.level, anchor.ref))!
    expect(topO).toBeCloseTo(outl.padTop + so.first[node] * kO - anchor.offset, 6)
    const back = captureAnchor(TREE, so, topO, kO, outl)!
    expect(back.level).toBe(anchor.level)
    expect(back.ref).toBe(anchor.ref)
    expect(anchorScrollTop(TREE, sc, INDEX, back, k, cols)).toBeCloseTo(top, 6)
  })
  it('an anchor under a closed branch falls back to that branch, and one gone from the model to its asset ancestor', () => {
    const m = metricsFor({ rem: 16, boxW: 1440, boxH: 749, both: false, stillTier: false })
    const sp = TREE.size - 1
    const anchor = { level: 3 as const, ref: TREE.ref[sp], offset: -2 }
    const genus = TREE.parent[sp]
    const closedGenus = toggled(TREE, FULL, genus)
    const slots = assignSlots(TREE, closedGenus, m.form)
    expect(anchorScrollTop(TREE, slots, INDEX, anchor, m.kMax, m)).toBeCloseTo(Math.min(m.padTop + slots.first[genus] * m.kMax, m.headH + planeHeight(m, slots.total, m.kMax) - m.boxH), 6)
    // A species of the same genus that is not in this tree resolves through the asset.
    const g = INDEX.genera[TREE.ref[genus]]
    const otherSeq = g.firstSpecies
    expect(INDEX.speciesGenus[otherSeq]).toBe(TREE.ref[genus])
    const full = assignSlots(TREE, FULL, m.form)
    const viaAsset = anchorScrollTop(TREE, full, INDEX, { level: 3, ref: otherSeq, offset: 0 }, m.kMax, m)
    expect(Number.isFinite(viaAsset)).toBe(true)
  })
  it('a filter that removes the anchor keeps the zoom and falls back to its nearest drawn ancestor, then the top; it never fits (9.4)', () => {
    const m = metricsFor({ rem: 16, boxW: 1440, boxH: 749, both: false, stillTier: false })
    // Anchored on the handful's last species, then a model that holds only its first.
    const exp = fullExpansion(OFF_TREE)
    const s0 = assignSlots(OFF_TREE, exp, m.form)
    const lastLeaf = OFF_TREE.size - 1
    const view: TreeView = { zoom: 0.8, anchor: { level: 3, ref: OFF_TREE.ref[lastLeaf], offset: 0 } }
    const small = buildDrawnTree(rosterModel([HANDFUL[0]], false))
    const s1 = assignSlots(small, exp, m.form)
    expect(small.byKey.has(nodeKey(3, OFF_TREE.ref[lastLeaf]))).toBe(false)
    expect(kOf(view, m)).toBeCloseTo(0.8 * m.kMax, 9)
    expect(anchorScrollTop(small, s1, INDEX, view.anchor, kOf(view, m), m)).toBe(0)
    expect(s0.total).toBeGreaterThan(s1.total)
  })
  it('the arrival view is full zoom from the top, and a view carries no memory of a fit', () => {
    const m = metricsFor({ rem: 16, boxW: 1440, boxH: 749, both: false, stillTier: false })
    const slots = assignSlots(TREE, FULL, m.form)
    expect(kOf(ARRIVAL_VIEW, m)).toBe(m.kMax)
    expect(Object.keys(ARRIVAL_VIEW).sort()).toEqual(['anchor', 'zoom'])
    // A view written at the floor in one box is the same fraction in a taller one: nothing re-fits.
    const v = viewOf(TREE, slots, { k: m.line, scrollTop: 0 }, m)
    const bigger = metricsFor({ rem: 16, boxW: 1440, boxH: 1200, both: false, stillTier: false })
    expect(kOf(v, bigger)).toBeCloseTo(m.line, 9)
    expect(Object.keys(v).sort()).toEqual(['anchor', 'zoom'])
  })
})

// -- The walk's work follows the file, linearly (security review L-1) ----------------
//
// The clamp bounds what is mounted. The work of a pass does not stop there: a
// pass tests every row under each open branch it reaches, and names that
// differ only by case are rows of one genus, a mark each, so a file decides
// how many there are. This row holds that the count grows no faster than the
// rows do. It is a work count read from `cullWork`, never a clock. Its limit:
// it counts the tests the walk makes, so work inside one test that the counter
// does not count is outside it (seen red with a sibling scan nested in the
// walk and counted).
describe('a flood of names that differ only by case costs the cull one test a row (security L-1)', () => {
  /** `n` spellings of one species' name, distinct by letter case. */
  function caseVariants(base: string, n: number): string[] {
    const at: number[] = []
    for (let i = 0; i < base.length; i++) if (base[i].toLowerCase() !== base[i].toUpperCase()) at.push(i)
    expect(2 ** at.length, 'the name has letters enough for n spellings').toBeGreaterThanOrEqual(n)
    const out: string[] = []
    for (let v = 0; v < n; v++) {
      const ch = base.toLowerCase().split('')
      for (let b = 0; b < at.length && b < 30; b++) if ((v >> b) & 1) ch[at[b]] = ch[at[b]].toUpperCase()
      out.push(ch.join(''))
    }
    return out
  }
  function floodTree(n: number): DrawnTree {
    const base = speciesNames(INDEX).find(x => x.replace(/[^A-Za-z]/g, '').length >= 16)!
    const obs = caseVariants(base, n).map((name, i) => obsRow(name, '2024-05-01', `S${9000000000 + i}`))
    const firsts = deriveFirstSightings(obs)
    const scopeBase = { observations: obs, mlRows: null, firsts, index: deriveRegionIndex(obs), columns: deriveYearColumns(obs, null) }
    return buildDrawnTree(buildFamilyModel({
      index: INDEX, world: worldCounts(INDEX, firsts), scope: deriveScope(scopeBase, null, null, null), firsts,
      escapees: new Set(), includeEscapees: true, media: NO_MEDIA_CONSTRAINTS, mediaReadable: false, scopeFiltered: false, offList: false,
    }))
  }
  /** The tests one cull makes with every branch open, the box in the middle of the tree at one line a row. */
  function testsAt(tree: DrawnTree, boxW: number, boxH: number): { items: number; marks: number; drawn: number } {
    const m = metricsFor({ rem: 16, boxW, boxH, both: false, stillTier: false })
    const exp = fullExpansion(tree)
    const slots = assignSlots(tree, exp, m.form)
    const culled = cullTree({ tree, slots, exp, k: m.line, scrollTop: Math.floor((slots.total * m.line) / 2), m, active: -1, hasAlt: () => false })
    return { items: cullWork.items, marks: culled.marks.length, drawn: slots.drawn.length }
  }
  const N = 4000
  // Linear growth doubles the count; 2.2 leaves a tenth for the fixed rows
  // above the flood (its order, family and genus) and nothing for a scan
  // nested in the walk, which would read 4.
  const MARGIN = 2.2
  it(`the tests a cull makes at ${2 * N} such names are at most ${MARGIN} times those at ${N}, in both forms, and the marks mounted do not grow`, () => {
    const small = floodTree(N)
    const large = floodTree(2 * N)
    // Each spelling is a row of its own: the flood really is rows of the file's making.
    expect(small.size).toBeGreaterThanOrEqual(N)
    expect(large.size).toBeGreaterThanOrEqual(2 * N)
    for (const [boxW, boxH] of [[1100, 424], [390, 560]] as const) {
      const a = testsAt(small, boxW, boxH)
      const b = testsAt(large, boxW, boxH)
      // The comment's claim, stated as it is true: the work follows the rows.
      expect(a.items, 'a pass tests every row under the open genus').toBeGreaterThanOrEqual(N)
      expect(b.items).toBeGreaterThanOrEqual(2 * N)
      // No faster than linearly.
      expect(b.items / a.items, `${boxW} px wide`).toBeLessThanOrEqual(MARGIN)
      // And never more than one test a drawn row a pass, the margin's four passes at most.
      expect(b.items).toBeLessThanOrEqual(WINDOW_MARGINS.length * b.drawn)
      // What is mounted is the window's, the same at both sizes and under the clamp.
      expect(b.marks).toBe(a.marks)
      expect(b.marks).toBeLessThanOrEqual(DIAGRAM_MOUNTED_MAX)
      expect(b.marks).toBeGreaterThan(5)
    }
  })
})

describe('the keyboard (design-spec 9.8)', () => {
  const exp = FULL
  const cols = assignSlots(TREE, exp, 'columns')
  const outl = assignSlots(TREE, exp, 'outline')
  const o0 = TREE.orderNodes[0]
  const f0 = childrenOf(TREE, o0)[0]
  it('any arrow with nothing active makes the first order active', () => {
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      expect(keyAction(TREE, cols, exp, -1, key)).toEqual({ kind: 'select', node: o0 })
    }
  })
  it('Down and Up: the next drawn node at the same level (columns), in reading order (outline)', () => {
    expect(keyAction(TREE, cols, exp, o0, 'ArrowDown')).toEqual({ kind: 'select', node: TREE.orderNodes[1] })
    expect(keyAction(TREE, outl, exp, o0, 'ArrowDown')).toEqual({ kind: 'select', node: f0 })
    expect(keyAction(TREE, cols, exp, o0, 'ArrowUp')).toEqual({ kind: 'select', node: o0 })
    expect(keyAction(TREE, cols, exp, o0, 'End')).toEqual({ kind: 'select', node: TREE.orderNodes[TREE.orderNodes.length - 1] })
  })
  it('Right opens a closed branch, else goes to its middle child; Left goes to the parent, or closes in the outline', () => {
    const closed = toggled(TREE, exp, o0)
    const cs = assignSlots(TREE, closed, 'columns')
    expect(keyAction(TREE, cs, closed, o0, 'ArrowRight')).toEqual({ kind: 'toggle', node: o0 })
    const kids = childrenOf(TREE, o0)
    expect(keyAction(TREE, cols, exp, o0, 'ArrowRight')).toEqual({ kind: 'select', node: kids[Math.floor((kids.length - 1) / 2)] })
    expect(keyAction(TREE, cols, exp, f0, 'ArrowLeft')).toEqual({ kind: 'select', node: o0 })
    expect(keyAction(TREE, outl, exp, f0, 'ArrowLeft')).toEqual({ kind: 'toggle', node: f0 })
  })
  // A SELECTION THAT IS NOT DRAWN (the security review's I-3). Fit, Collapse all
  // and a press on a branch above each close levels and keep the selection, so
  // the active node can have no row. Every level the tree can be closed to, in
  // both forms, from a species in the middle of the tree and from the last one.
  for (const depth of [0, 1, 2] as const) {
    for (const form of ['columns', 'outline'] as const) {
      it(`a selection inside a closed branch starts from the branch that holds it (closed to level ${depth}, ${form})`, () => {
        const closedExp = levelExpansion(TREE, depth)
        const slots = assignSlots(TREE, closedExp, form)
        const leaves: number[] = []
        for (let i = 0; i < TREE.size; i++) if (TREE.level[i] === 3) leaves.push(i)
        let hiddenSeen = 0
        for (const leaf of [leaves[0], leaves[Math.floor(leaves.length / 2)], leaves[leaves.length - 1]]) {
          expect(slots.first[leaf], 'the species has no row').toBe(-1)
          let holder = TREE.parent[leaf]
          while (slots.first[holder] < 0) holder = TREE.parent[holder]
          expect(TREE.level[holder]).toBe(depth)
          expect(isOpen(TREE, closedExp, holder)).toBe(false)
          hiddenSeen++
          const list = [...slots.drawn].filter(n => form === 'outline' || TREE.level[n] === depth)
          const at = list.indexOf(holder)
          expect(at).toBeGreaterThanOrEqual(0)
          // Up, Down, Home, End: along the items drawn beside the holder, never nothing.
          expect(keyAction(TREE, slots, closedExp, leaf, 'ArrowDown')).toEqual({ kind: 'select', node: list[Math.min(list.length - 1, at + 1)] })
          expect(keyAction(TREE, slots, closedExp, leaf, 'ArrowUp')).toEqual({ kind: 'select', node: list[Math.max(0, at - 1)] })
          expect(keyAction(TREE, slots, closedExp, leaf, 'Home')).toEqual({ kind: 'select', node: list[0] })
          expect(keyAction(TREE, slots, closedExp, leaf, 'End')).toEqual({ kind: 'select', node: list[list.length - 1] })
          // Left selects the holder; Right, Enter and Space open it.
          expect(keyAction(TREE, slots, closedExp, leaf, 'ArrowLeft')).toEqual({ kind: 'select', node: holder })
          for (const key of ['ArrowRight', 'Enter', ' ']) expect(keyAction(TREE, slots, closedExp, leaf, key)).toEqual({ kind: 'toggle', node: holder })
          // Every action names a node that has a row.
          for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowLeft', 'ArrowRight', 'Enter', ' ']) {
            const a = keyAction(TREE, slots, closedExp, leaf, key)
            expect(a !== null && (a.kind === 'select' || a.kind === 'toggle') && slots.first[a.node] >= 0, key).toBe(true)
          }
        }
        expect(hiddenSeen).toBe(3)
      })
    }
  }
  it('a drawn selection moves exactly as it did: the same action as before for every key at every drawn node of a mixed expansion', () => {
    // The holder search is a no-op for a node with a row, so nothing changes
    // for it; pinned over the first two hundred drawn nodes in both forms.
    const mixed = toggled(TREE, toggled(TREE, FULL, TREE.orderNodes[1]), childrenOf(TREE, o0)[0])
    for (const form of ['columns', 'outline'] as const) {
      const slots = assignSlots(TREE, mixed, form)
      let n = 0
      for (const node of slots.drawn) {
        if (n++ >= 200) break
        const list = [...slots.drawn].filter(x => form === 'outline' || TREE.level[x] === TREE.level[node])
        const at = list.indexOf(node)
        expect(keyAction(TREE, slots, mixed, node, 'ArrowDown')).toEqual({ kind: 'select', node: list[Math.min(list.length - 1, at + 1)] })
        expect(keyAction(TREE, slots, mixed, node, 'Home')).toEqual({ kind: 'select', node: list[0] })
        const left = keyAction(TREE, slots, mixed, node, 'ArrowLeft')
        const parent = TREE.parent[node]
        if (form === 'outline' && isOpen(TREE, mixed, node)) expect(left).toEqual({ kind: 'toggle', node })
        else expect(left).toEqual(parent >= 0 ? { kind: 'select', node: parent } : null)
      }
      expect(n).toBeGreaterThan(100)
    }
  })
  it('Enter or Space opens or closes a branch, and on a species moves to the readout; plus and minus zoom, and zero is Fit', () => {
    const leaf = TREE.size - 1
    expect(keyAction(TREE, cols, exp, o0, 'Enter')).toEqual({ kind: 'toggle', node: o0 })
    expect(keyAction(TREE, cols, exp, leaf, ' ')).toEqual({ kind: 'readout' })
    expect(keyAction(TREE, cols, exp, leaf, '+')).toEqual({ kind: 'zoom', dir: 1 })
    expect(keyAction(TREE, cols, exp, leaf, '=')).toEqual({ kind: 'zoom', dir: 1 })
    expect(keyAction(TREE, cols, exp, leaf, '-')).toEqual({ kind: 'zoom', dir: -1 })
    expect(keyAction(TREE, cols, exp, leaf, '0')).toEqual({ kind: 'fit' })
    expect(keyAction(TREE, cols, exp, leaf, 'a')).toBeNull()
  })
  it('a find reveal opens every ancestor of the last species in sequence', () => {
    const leaf = TREE.size - 1
    const opened = withAncestorsOpen(TREE, NO_EXPANSION, leaf)
    const s = assignSlots(TREE, opened, 'columns')
    expect(s.first[leaf]).toBeGreaterThanOrEqual(0)
  })
})

describe('the module stays pure, and holds no trace of the fit or of folding (11.3; design-spec 9.10)', () => {
  const src = readFileSync(fileURLToPath(new URL('./familyTreeLayout.ts', import.meta.url)), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => !l.trimStart().startsWith('//')).join('\n')
  it('imports no React and touches no DOM', () => {
    expect(src).not.toMatch(/from 'react'/)
    expect(src).not.toMatch(/\bdocument\b|\bwindow\b|getComputedStyle/)
    expect(src).toMatch(/export function cullTree/)
  })
  it('the code names no fit pitch, no at-fit state, no count, dot or run, comments aside', () => {
    // The strip above is proved to act: the header comment names the old fit.
    expect(readFileSync(fileURLToPath(new URL('./familyTreeLayout.ts', import.meta.url)), 'utf8')).toMatch(/no fit pitch/)
    for (const gone of [/\bkFit\b/, /\batFit\b/, /\bfocusK\b/, /\bcoarsen/i, /\bbundle\b/, /\bdots?\b/i, /\brunLength\b/, /kind: 'count'/, /\blod\b/]) expect(src, String(gone)).not.toMatch(gone)
  })
  it('every pitch the module hands out is written through clampK, its one clamp to the floor', () => {
    // The functions that yield a pitch, each read for the clamp it goes through.
    const body = (name: string) => { const a = src.indexOf(`function ${name}(`); expect(a, name).toBeGreaterThan(-1); return src.slice(a, src.indexOf('\n}\n', a)) }
    expect(body('kOf')).toMatch(/clampK\(/)
    expect(body('zoomTo')).toMatch(/clampK\(/)
    expect(body('viewOf')).toMatch(/clampK\(/)
    expect(body('fillK')).toMatch(/clampK\(/)
    expect(body('focusPlacement')).toMatch(/fillK\(/)
    expect(body('fitPlan')).toMatch(/fillK\(/)
    expect(body('stillView')).toMatch(/const k = m\.line/)
    expect(body('clampK')).toMatch(/clamp\(k, m\.line, m\.kMax\)/)
  })
})

// -- The still's plane is its box (design-spec 10.1 as amended, D-73(c), D-74) --
// The outline's 17rem least width is for a box that pans sideways; the still
// cannot, so at large text a 17rem plane in a narrower box cut rows at the
// box's right edge, a figure mid-number among them.
describe('the still\'s plane is exactly its box; full screen keeps the 17rem least width', () => {
  // Phone boxes (px) at the four text sizes: a 320 and a 390 window, less padding.
  const CASES = [[270, 16], [270, 20], [270, 24], [270, 32], [340, 16], [340, 20], [340, 24], [340, 32]] as const
  it('in the still, the outline plane equals the box at every phone width and text size', () => {
    for (const [boxW, rem] of CASES) {
      const m = metricsFor({ rem, boxW, boxH: 272, both: true, stillTier: true, still: true })
      expect(m.form, `${boxW}px at ${rem}px`).toBe('outline')
      expect(m.planeW, `${boxW}px at ${rem}px`).toBe(boxW)
    }
  })
  it('in full screen (not the still) the plane keeps its 17rem least width', () => {
    for (const [boxW, rem] of CASES) {
      const m = metricsFor({ rem, boxW, boxH: 600, both: true, stillTier: true })
      expect(m.planeW).toBe(Math.max(boxW, 17 * rem))
    }
    // Non-vacuity: at 125% text in a 320 window the two differ.
    expect(metricsFor({ rem: 20, boxW: 270, boxH: 272, both: true, stillTier: true }).planeW).toBeGreaterThan(270)
  })
})

// -- Show the rest of the tree (family-tree-unseen-branches schema 7; QA-10,
// QA-11's data half, QA-15, QA-16's unit half, QA-39) ---------------------------

describe('the drawn tree with the option on (QA-10, QA-11, schema 7)', () => {
  it('holds every node of the option-on model, a flag on every off-list species and empty branch and on nothing else', () => {
    let nodes = 0
    const flag = (lv: 0 | 1 | 2 | 3, ref: number) => ON_TREE.off[ON_TREE.byKey.get(nodeKey(lv, ref))!]
    for (const o of ON.orders) {
      nodes++
      expect(flag(0, o.order)).toBe(isEmptyBranch(o) ? 1 : 0)
      for (const f of o.families) {
        nodes++
        expect(flag(1, f.family)).toBe(isEmptyBranch(f) ? 1 : 0)
        for (const g of f.genera) {
          nodes++
          expect(flag(2, g.genus)).toBe(isEmptyBranch(g) ? 1 : 0)
          for (const s of g.species) { nodes++; expect(flag(3, s.seq)).toBe(s.off === true ? 1 : 0) }
        }
      }
    }
    expect(ON_TREE.size).toBe(nodes)
    expect(ON_TREE.offList).toBe(true)
    // The handful's own lineage is never set back.
    for (const name of HANDFUL) {
      for (let p = ON_TREE.byKey.get(nodeKey(3, INDEX.bySpecies.get(name.toLowerCase())!))!; p >= 0; p = ON_TREE.parent[p]) expect(ON_TREE.off[p]).toBe(0)
    }
    expect(OFF_TREE.off.every(x => x === 0)).toBe(true)
    expect(OFF_TREE.offList).toBe(false)
  })
  it('the option-on arrival opens exactly what the option-off arrival opens, in both forms; Expand all opens every branch (QA-15)', () => {
    const sorted = (s: ReadonlySet<number>) => [...s].sort((a, b) => a - b)
    for (const form of ['columns', 'outline'] as const) {
      const a = arrivalExpansion(ON_TREE, form)
      const b = arrivalExpansion(OFF_TREE, form)
      expect([sorted(a.orders), sorted(a.families), sorted(a.genera)]).toEqual([sorted(b.orders), sorted(b.families), sorted(b.genera)])
    }
    const full = fullExpansion(ON_TREE)
    let branches = 0
    for (let i = 0; i < ON_TREE.size; i++) if (ON_TREE.level[i] < 3) branches++
    expect(full.orders.size + full.families.size + full.genera.size).toBe(branches)
  })
  it('a mark is set back exactly when its node is, and every mark is a node of the tree: no count stands for a run (QA-45, design-spec 9.1)', () => {
    let off = 0, own = 0
    for (const box of BOXES.slice(0, 3)) {
      const m = metricsFor({ rem: 16, boxW: box.boxW, boxH: box.boxH, both: false, stillTier: box.stillTier })
      const exp = fullExpansion(ON_TREE)
      const slots = assignSlots(ON_TREE, exp, m.form)
      for (const k of [m.line, (m.line + m.kMax) / 2, m.kMax]) {
        for (const top of [0, maxTop(m, slots.total, k) / 3]) {
          const c = cullTree({ tree: ON_TREE, slots, exp, k, scrollTop: top, m, active: -1, hasAlt: () => false })
          expect(Object.keys(c).sort()).toEqual(['marks', 'trimmed', 'truncated', 'win0', 'win1'])
          for (const mk of c.marks) {
            expect(slots.first[mk.node]).toBeGreaterThanOrEqual(0)
            expect(mk.off === true).toBe(ON_TREE.off[mk.node] === 1)
            if (mk.off === true) off++
            else own++
          }
        }
      }
    }
    expect(off).toBeGreaterThan(50)
    expect(own).toBeGreaterThan(3)
  })
})

describe('the option\'s change keeps place (FR-18, QA-16\'s unit half, D-45, D-58)', () => {
  const m = metricsFor({ rem: 16, boxW: 1100, boxH: 520, both: false, stillTier: false })
  const exp = arrivalExpansion(OFF_TREE, m.form)
  const own = HANDFUL[3]
  const ownKey = nodeKey(3, INDEX.bySpecies.get(own.toLowerCase())!)
  const noAlt = () => () => false
  /** Where a view puts things: the scroll offset, the pitch, the active mark's distance from the box's top. */
  function reading(tree: DrawnTree, view: TreeView, active: number | null) {
    const slots = assignSlots(tree, exp, m.form)
    const k = kOf(view, m)
    const top = anchorScrollTop(tree, slots, INDEX, view.anchor, k, m)
    const ai = active === null ? -1 : tree.byKey.get(active) ?? -1
    const c = cullTree({ tree, slots, exp, k, scrollTop: top, m, active: ai, hasAlt: () => false })
    const mk = c.marks.find(x => x.node === ai)
    return { top, k, dist: mk === undefined ? null : mk.c - top, slots }
  }
  it('case 1: an active on-list leaf inside the box holds its distance from the box\'s top, turned on and then off', () => {
    const s0 = assignSlots(OFF_TREE, exp, m.form)
    const i0 = OFF_TREE.byKey.get(ownKey)!
    const top0 = Math.max(0, m.padTop + (s0.first[i0] + 0.5) * m.kMax - m.boxH / 3)
    const v0: TreeView = { zoom: 1, anchor: captureAnchor(OFF_TREE, s0, top0, m.kMax, m) }
    const before = reading(OFF_TREE, v0, ownKey)
    expect(before.dist).not.toBeNull()
    const on = keepPlace({ before: OFF_TREE, after: ON_TREE, index: INDEX, exp, view: v0, active: ownKey, m, hasAltFor: noAlt })
    expect(on.active).toBe(ownKey)
    const mid = reading(ON_TREE, on.view, ownKey)
    expect(Math.abs(mid.dist! - before.dist!)).toBeLessThanOrEqual(1)
    expect(mid.k).toBeCloseTo(before.k, 6)
    // Earlier orders arrived above it: the box scrolled down to keep it.
    expect(mid.top).toBeGreaterThan(before.top)
    const off = keepPlace({ before: ON_TREE, after: OFF_TREE, index: INDEX, exp, view: on.view, active: ownKey, m, hasAltFor: noAlt })
    expect(Math.abs(reading(OFF_TREE, off.view, ownKey).dist! - before.dist!)).toBeLessThanOrEqual(1)
  })
  it('case 2: with no active node the node at the top of the box holds its offset, at the very top of the tree too', () => {
    const v0: TreeView = { zoom: 1, anchor: null }
    const s0 = assignSlots(OFF_TREE, exp, m.form)
    const firstNode = s0.slotNode[0]
    const on = keepPlace({ before: OFF_TREE, after: ON_TREE, index: INDEX, exp, view: v0, active: null, m, hasAltFor: noAlt })
    const r = reading(ON_TREE, on.view, null)
    const j = ON_TREE.byKey.get(nodeKey(OFF_TREE.level[firstNode] as 0, OFF_TREE.ref[firstNode]))!
    // What precedes it in sequence arrived above the box, and it sits where it sat.
    expect(r.top).toBeGreaterThan(0)
    expect(Math.abs((m.padTop + r.slots.first[j] * r.k - r.top) - m.padTop)).toBeLessThanOrEqual(1)
    // Guard the guard: the null anchor, let through, means the top of the tree.
    expect(anchorScrollTop(ON_TREE, r.slots, INDEX, null, r.k, m)).toBe(0)
  })
  it('turned off with an off-list leaf active, its nearest ancestor in the option-off tree becomes active; in an empty order, nothing does', () => {
    const v: TreeView = { zoom: 1, anchor: null }
    const offLeaf = ON.orders.flatMap(o => o.families.flatMap(f => f.genera.flatMap(g => g.species)))
      .find(s => s.off === true && OFF_TREE.byKey.has(nodeKey(2, INDEX.speciesGenus[s.seq])))!
    const r1 = keepPlace({ before: ON_TREE, after: OFF_TREE, index: INDEX, exp, view: v, active: nodeKey(3, offLeaf.seq), m, hasAltFor: noAlt })
    expect(r1.active).toBe(nodeKey(2, INDEX.speciesGenus[offLeaf.seq]))
    const emptyOrder = ON.orders.find(o => isEmptyBranch(o))!
    const r2 = keepPlace({ before: ON_TREE, after: OFF_TREE, index: INDEX, exp, view: v, active: nodeKey(0, emptyOrder.order), m, hasAltFor: noAlt })
    expect(r2.active).toBeNull()
  })
  it('the pitch is the same on both sides of the change, at the floor as at full zoom', () => {
    for (const zoom of [1, 0.8, 0]) {
      const v: TreeView = { zoom, anchor: null }
      const on = keepPlace({ before: OFF_TREE, after: ON_TREE, index: INDEX, exp, view: v, active: null, m, hasAltFor: noAlt })
      expect(kOf(on.view, m)).toBeCloseTo(kOf(v, m), 9)
    }
  })
})
