// @vitest-environment jsdom
//
// The table at the row level (family-rollups-and-tree schema 9.2 as amended,
// D-43; QA-94's work count; family-tree-unseen-branches schema 6.3, 6.7).
// BirdName is counted through a module mock that passes through, so a count is
// a species row that rendered; removals are counted by a mutation observer.
// The roster is every species in the committed asset, read when the test runs.
//
// The harness commits the row plan's steps exactly as the tab does: one
// `nextRowStep` per commit toward what the table should show, Expand all's
// families joining the open set step by step, the entrance set left empty.
// Three guards keep a block the plan has not reached from rendering again:
// SpeciesRow's memo, the runs' memo, and the open block's comparator on its
// entry's identity, which leaves `isNew` out. The first two are held by the
// work counts below; the third by its own row.

import { describe, it, expect, vi, afterEach } from 'vitest'
import { createElement, type ComponentProps } from 'react'
import { render, cleanup, act } from '@testing-library/react'

const H = vi.hoisted(() => ({ renders: 0, blocks: 0 }))
vi.mock('../BirdName', async importOriginal => {
  const m = await importOriginal<typeof import('../BirdName')>()
  return { ...m, BirdName: (p: ComponentProps<typeof m.BirdName>) => { H.renders++; return createElement(m.BirdName, p) } }
})

// The open block reads each genus's names once per render, so counting the
// reads counts the block's renders (the runs' memo would hide them).
vi.mock('../../lib/familyTreeNames', async importOriginal => {
  const m = await importOriginal<typeof import('../../lib/familyTreeNames')>()
  return { ...m, genusNames: (...a: Parameters<typeof m.genusNames>) => { H.blocks++; return m.genusNames(...a) } }
})

import { FamilyTreeRollup } from './FamilyTreeRollup'
import { EXPAND_CHUNK_SPECIES, expandSteps, rowCount, type FamilyModel, type SortKey } from '../../lib/familyTreeModel'
import {
  EMPTY_PLAN, NOT_PLACED_KEY, TEARDOWN_CHUNK_ROWS, nextRowStep, planOrder, type RowPlan, type RowSnapshot,
} from '../../lib/familyTreeRows'
import type { NamesState } from '../../lib/familyTreeNames'
import { fullRosterModel, readFamilyIndex } from '../../test/familyTreeCorpus'

const INDEX = readFamilyIndex()
const MODEL = fullRosterModel(INDEX)
const NONE: ReadonlySet<number> = new Set()
const NO_CODES: Readonly<Record<string, string>> = {}

const snapshots = new Map<string, RowSnapshot>()
/** One snapshot object per (model, names, codes, order), as the tab's memo gives. */
function snap(model: FamilyModel, names: NamesState, order: SortKey, codes = NO_CODES): RowSnapshot {
  const k = `${names}:${order}:${codes === NO_CODES ? 0 : 1}:${model === MODEL ? 0 : 1}`
  let s = snapshots.get(k)
  if (s === undefined || s.model !== model || s.codes !== codes) { s = { model, names, codes, order }; snapshots.set(k, s) }
  return s
}

interface View { model: FamilyModel; names: NamesState; sort: SortKey; open: ReadonlySet<number>; shown: boolean; codes: Readonly<Record<string, string>> }

/** The table, driven as the tab drives it, with each commit's renders and removals recorded. */
function harness(start: View) {
  let view = start
  let plan: RowPlan = EMPTY_PLAN
  let shownSort: SortKey = start.sort
  const commits: { renders: number; removed: number }[] = []
  let removedNow = 0
  const el = () => {
    const s = snap(view.model, view.names, view.sort, view.codes)
    const po = planOrder(plan)
    if (po === null || po === s.order) shownSort = view.sort
    return createElement(FamilyTreeRollup, {
      model: view.model, index: INDEX, names: view.names, sort: shownSort, open: view.open, fresh: NONE, plan, snap: s,
      revealKey: null, hidden: !view.shown, onToggle: () => {},
    })
  }
  const r = render(el())
  // A removal is a species row that left the document in the commit; a block
  // React only MOVED (a reorder) is reported removed and re-added, and stays
  // connected, so it is not counted.
  const gone = new Set<Element>()
  const note = (list: MutationRecord[]) => {
    for (const m of list) for (const n of m.removedNodes) if (n instanceof Element) gone.add(n)
  }
  const obs = new MutationObserver(note)
  obs.observe(r.container, { childList: true, subtree: true })
  const commit = () => {
    H.renders = 0
    gone.clear()
    act(() => { r.rerender(el()) })
    note(obs.takeRecords())
    removedNow = 0
    for (const n of gone) {
      if (n.isConnected) continue
      removedNow += (n.matches('.sr-ft-sp') ? 1 : 0) + n.querySelectorAll('.sr-ft-sp').length
    }
    commits.push({ renders: H.renders, removed: removedNow })
  }
  /** One step of the plan toward the view, committed. */
  const step = (first: readonly number[] = []) => {
    const s = snap(view.model, view.names, view.sort, view.codes)
    const st = nextRowStep(plan, { snap: s, open: view.shown ? view.open : NONE, first })
    plan = st.plan
    commit()
    return st
  }
  /** Steps until the plan is done, at most `cap` of them. */
  const settle = (cap = 10_000) => {
    let n = 0
    for (; n < cap; n++) if (step().done) break
    return n + 1
  }
  return {
    set(next: Partial<View>) { view = { ...view, ...next } },
    step, settle, commit,
    get plan() { return plan },
    get view() { return view },
    commits,
    rows: () => r.container.querySelectorAll('.sr-ft-sp').length,
    els: () => [...r.container.querySelectorAll('.sr-ft-sp')],
    visibleRows: () => [...r.container.querySelectorAll('.sr-ft-sp')].filter(e => e.closest('[hidden]') === null).length,
  }
}

afterEach(() => cleanup())

const ALL_KEYS = MODEL.orders.flatMap(o => o.families.map(f => f.family))
const TOTAL = ALL_KEYS.reduce((t, k) => t + rowCount(MODEL.orders.flatMap(o => o.families).find(f => f.family === k)!), 0)

describe('Expand all renders each species row once (QA-94; schema 6.3)', () => {
  it('across a whole run at every species, no commit renders more than EXPAND_CHUNK_SPECIES rows, and the plan\'s grow steps are expandSteps\' own', () => {
    const h = harness({ model: MODEL, names: 'both', sort: 'taxonomic', open: NONE, shown: true, codes: NO_CODES })
    expect(H.renders).toBe(0)
    const steps = expandSteps(MODEL)
    let open = new Set<number>()
    let total = 0
    const mountedSoFar = new Map<number, number>()
    for (const s of steps) {
      open = new Set(open)
      for (const [k] of s) open.add(k)
      h.set({ open })
      const st = h.step()
      // The plan mounts exactly the rows expandSteps' step adds.
      let added = 0
      for (const [k, m] of s) { added += m - (mountedSoFar.get(k) ?? 0); mountedSoFar.set(k, m) }
      expect(st.mounted).toBe(added)
      total += h.commits[h.commits.length - 1].renders
    }
    expect(steps.length).toBeGreaterThan(100)
    expect(Math.max(...h.commits.map(c => c.renders))).toBeLessThanOrEqual(EXPAND_CHUNK_SPECIES)
    expect(total).toBe(MODEL.seen.species)
    expect(h.rows()).toBe(MODEL.seen.species)
    expect(h.commits.every(c => c.removed === 0)).toBe(true)
  }, 120_000)

  it('with nothing open and then every family open, nothing served first, the plan\'s steps equal expandSteps(model)', () => {
    const h = harness({ model: MODEL, names: 'both', sort: 'taxonomic', open: new Set(ALL_KEYS), shown: true, codes: NO_CODES })
    const steps = expandSteps(MODEL)
    const mountedAfter = new Map<number, number>()
    for (const s of steps) {
      h.step()
      for (const [k, m] of s) mountedAfter.set(k, m)
      for (const [k, m] of mountedAfter) expect(h.plan.get(k)?.shown, `key ${k}`).toBe(m)
    }
    expect(h.step().done).toBe(true)
  }, 120_000)
})

describe('every control is bounded per commit (schema 6.7)', () => {
  it('Collapse all, a Names change, a Sort change both ways, a view switch away and back: no commit over either budget, and each row once per snapshot', () => {
    const h = harness({ model: MODEL, names: 'both', sort: 'taxonomic', open: new Set(ALL_KEYS), shown: true, codes: NO_CODES })
    h.settle()
    expect(h.rows()).toBe(TOTAL)
    const check = (label: string) => {
      const worst = h.commits.reduce((w, c) => ({ renders: Math.max(w.renders, c.renders), removed: Math.max(w.removed, c.removed) }), { renders: 0, removed: 0 })
      expect(worst.renders, `${label}: rows rendered in one commit`).toBeLessThanOrEqual(EXPAND_CHUNK_SPECIES)
      expect(worst.removed, `${label}: rows removed in one commit`).toBeLessThanOrEqual(TEARDOWN_CHUNK_ROWS)
      h.commits.length = 0
    }
    check('Expand all')
    // A Names change: every row refreshed in place, each rendered once.
    h.set({ names: 'scientific' })
    const before = h.commits.length
    h.settle()
    const renders = h.commits.slice(before).reduce((t, c) => t + c.renders, 0)
    expect(renders).toBe(TOTAL)
    expect(h.rows()).toBe(TOTAL)
    check('Names')
    // A Sort change to a flat order and back: torn down and grown in steps.
    h.set({ sort: 'name' })
    h.settle()
    expect(h.rows()).toBe(TOTAL)
    check('Sort to a flat order')
    h.set({ sort: 'seen' })
    h.settle()
    check('Sort between two flat orders')
    h.set({ sort: 'taxonomic' })
    h.settle()
    expect(h.rows()).toBe(TOTAL)
    check('Sort back to taxonomic')
    // A view switch away hides the table at once, and its rows leave in steps.
    h.set({ shown: false })
    h.step()
    expect(h.visibleRows()).toBe(0)
    h.settle()
    expect(h.rows()).toBe(0)
    check('view switch away')
    h.set({ shown: true })
    h.settle()
    expect(h.rows()).toBe(TOTAL)
    check('view switch back')
    // Collapse all: every block hidden at once, then removed in steps.
    h.set({ open: NONE })
    h.step()
    expect(h.visibleRows()).toBe(0)
    h.settle()
    expect(h.rows()).toBe(0)
    check('Collapse all')
  }, 240_000)

  it('a Names change and the codes arriving update every species row in place: no row leaves the document and each keeps its element (D-85)', () => {
    // WebKit froze for a second or more on the second Names change with every
    // family open while each refresh remounted every row; a refresh that keeps
    // the model now moves each row from the older snapshot to the newer one
    // inside the same run, so the row is updated where it stands.
    const h = harness({ model: MODEL, names: 'both', sort: 'taxonomic', open: new Set(ALL_KEYS), shown: true, codes: NO_CODES })
    h.settle()
    const before = h.els()
    expect(before).toHaveLength(TOTAL)
    for (const names of ['scientific', 'both', 'common', 'both'] as const) {
      h.commits.length = 0
      h.set({ names })
      h.settle()
      expect(h.commits.reduce((t, c) => t + c.removed, 0), `${names}: rows removed`).toBe(0)
      expect(h.commits.reduce((t, c) => t + c.renders, 0), `${names}: rows rendered`).toBe(TOTAL)
      const after = h.els()
      expect(after.filter((e, i) => e !== before[i]).length, `${names}: rows with a new element`).toBe(0)
    }
    h.commits.length = 0
    h.set({ codes: { 'Common Ostrich': 'ostric2' } })
    h.settle()
    expect(h.commits.reduce((t, c) => t + c.removed, 0), 'codes: rows removed').toBe(0)
    expect(h.els().filter((e, i) => e !== before[i]).length, 'codes: rows with a new element').toBe(0)
  }, 240_000)

  it('the largest family opened in one press mounts its first EXPAND_CHUNK_SPECIES rows in that commit, then the rest in steps, and closes the same way', () => {
    const fams = MODEL.orders.flatMap(o => o.families)
    const largest = fams.reduce((a, f) => (rowCount(f) > rowCount(a) ? f : a))
    expect(rowCount(largest)).toBeGreaterThan(EXPAND_CHUNK_SPECIES * 2)
    const h = harness({ model: MODEL, names: 'both', sort: 'taxonomic', open: NONE, shown: true, codes: NO_CODES })
    h.set({ open: new Set([largest.family]) })
    h.step([largest.family])
    expect(h.rows()).toBe(EXPAND_CHUNK_SPECIES)
    h.settle()
    expect(h.rows()).toBe(rowCount(largest))
    expect(Math.max(...h.commits.map(c => c.renders))).toBeLessThanOrEqual(EXPAND_CHUNK_SPECIES)
    h.set({ open: NONE })
    h.step()
    expect(h.visibleRows()).toBe(0)
    h.settle()
    expect(h.rows()).toBe(0)
  })

  it('a block the plan has not reached renders nothing, whatever changed', () => {
    const h = harness({ model: MODEL, names: 'both', sort: 'taxonomic', open: new Set(ALL_KEYS.slice(0, 40)), shown: true, codes: NO_CODES })
    h.settle()
    // A change of codes refreshes blocks one step at a time; the first step
    // touches only the first block(s) it serves.
    H.blocks = 0
    h.set({ codes: { 'Common Ostrich': 'ostric2' } })
    h.step()
    const touched = H.blocks
    const generaInFirst = MODEL.orders.flatMap(o => o.families).slice(0, 40).map(f => f.genera.length)
    expect(touched).toBeLessThan(generaInFirst.reduce((a, b) => a + b, 0))
  })
})

describe('the open block (schema 6.4)', () => {
  const fam = MODEL.orders.flatMap(o => o.families).find(f => f.seen > 40 && f.genera.length > 2)!
  const s = snap(MODEL, 'both', 'taxonomic')
  const el = (plan: RowPlan, fresh: ReadonlySet<number> = NONE) =>
    createElement(FamilyTreeRollup, { model: MODEL, index: INDEX, names: 'both', sort: 'taxonomic', open: new Set([fam.family]), fresh, plan, snap: s, revealKey: null, onToggle: () => {} })
  it('a later change of the entrance set renders nothing again', () => {
    const plan: RowPlan = new Map([[fam.family, { snap: s, shown: rowCount(fam), behind: [] }]])
    const r = render(el(plan, new Set([fam.family])))
    expect(document.querySelector('.sr-ft-open.is-new')).not.toBeNull()
    H.renders = 0
    H.blocks = 0
    act(() => { r.rerender(el(plan, NONE)) })
    expect(H.renders).toBe(0)
    expect(H.blocks, 'the open block itself did not render again').toBe(0)
    // The entrance was latched at mount: it does not drop when the set changes.
    expect(document.querySelector('.sr-ft-open.is-new')).not.toBeNull()
  })
  it('an entry showing k rows mounts exactly the first k rows in genus order, aria-busy while short, and growing it mounts the rest', () => {
    const order = fam.genera.flatMap(g => g.species.map(sp => `s${sp.seq}`))
    expect(order.length).toBe(fam.seen)
    const k = 23
    const r = render(el(new Map([[fam.family, { snap: s, shown: k, behind: [] }]])))
    const names = () => [...document.querySelectorAll('.sr-ft-open .sr-ft-sp')].map(e => e.getAttribute('data-ft-sp'))
    expect(names()).toEqual(order.slice(0, k))
    expect(document.querySelector('.sr-ft-open')!.getAttribute('aria-busy')).toBe('true')
    // The size estimate's two inputs: the rows shown, and two lines a row in Both (D-74).
    expect(document.querySelector('.sr-ft-open')!.getAttribute('style')).toBe(`--sr-ft-rows: ${k}; --sr-ft-lines: ${s.names === 'both' ? 2 : 1};`)
    act(() => { r.rerender(el(new Map([[fam.family, { snap: s, shown: order.length, behind: [] }]]))) })
    expect(names()).toEqual(order)
    expect(document.querySelector('.sr-ft-open')!.hasAttribute('aria-busy')).toBe(false)
  })
  it('the Not placed group renders from its entry the same way', () => {
    const leaves = Array.from({ length: 9 }, (_, i) => ({ name: `Unplaced bird ${i}`, sci: '', seq: -1, kinds: null }))
    const m: FamilyModel = { ...MODEL, unplaced: leaves }
    const su = snap(m, 'both', 'taxonomic')
    const elU = (shown: number) => createElement(FamilyTreeRollup, {
      model: m, index: INDEX, names: 'both', sort: 'taxonomic', open: new Set([NOT_PLACED_KEY]), fresh: NONE,
      plan: new Map([[NOT_PLACED_KEY, { snap: su, shown, behind: [] }]]), snap: su, revealKey: null, onToggle: () => {},
    })
    const r = render(elU(4))
    const rows = () => document.querySelectorAll('.sr-ft-unplaced .sr-ft-sp').length
    expect(rows()).toBe(4)
    act(() => { r.rerender(elU(9)) })
    expect(rows()).toBe(9)
  })
})
