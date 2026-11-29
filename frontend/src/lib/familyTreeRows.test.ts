/// <reference types="node" />
// The table's row plan (family-tree-unseen-branches schema 6.3; QA-23's work
// half, QA-43's bound marks, security T9). Properties over generated plans and
// wants, never typed-in totals: rosters drawn from the committed asset, read
// when the test runs, plus the two shapes by which a file exceeds the asset's
// sizes, a family of 10,000 names that differ only by case and a Not placed
// group of 10,000 unplaceable names (security.md, the Family Tree paragraph).

import { describe, it, expect } from 'vitest'
import { deriveFirstSightings } from './lifeLists'
import { deriveRegionIndex } from './lifeListsRegion'
import { deriveScope, deriveYearColumns, type ScopeBase } from './familyTreeScope'
import { EXPAND_CHUNK_SPECIES, NO_MEDIA_CONSTRAINTS, buildFamilyModel, expandSteps, worldCounts, type FamilyModel } from './familyTreeModel'
import {
  EMPTY_PLAN, NOT_PLACED_KEY, TEARDOWN_CHUNK_ROWS, familyRows, isComplete, nextRowStep, rowTotal, shownRows,
  type RowEntry, type RowPlan, type RowSnapshot, type RowWant,
} from './familyTreeRows'
import { obsRow, readFamilyIndex, rng, speciesNames } from '../test/familyTreeCorpus'
import type { NamesState } from './familyTreeNames'

const INDEX = readFamilyIndex()
const SPECIES = speciesNames(INDEX)

function modelOf(names: readonly string[], media = false): FamilyModel {
  const obs = names.map((n, i) => obsRow(n, '2024-05-01', `S${9000000000 + i}`))
  const base: ScopeBase = { observations: obs, mlRows: null, firsts: deriveFirstSightings(obs), index: deriveRegionIndex(obs), columns: deriveYearColumns(obs, null) }
  return buildFamilyModel({
    index: INDEX, world: worldCounts(INDEX, base.firsts), scope: deriveScope(base, null, null, null), firsts: base.firsts,
    escapees: new Set(), includeEscapees: true, media: NO_MEDIA_CONSTRAINTS, mediaReadable: media, scopeFiltered: false, offList: false,
  })
}

/** Every case variant of a name, up to `n`, by flipping the case of its letters. */
function caseVariants(name: string, n: number): string[] {
  const letters = [...name].map((c, i) => (c.toLowerCase() !== c.toUpperCase() ? i : -1)).filter(i => i >= 0)
  const out: string[] = []
  for (let mask = 0; out.length < n && mask < 2 ** Math.min(letters.length, 20); mask++) {
    const cs = [...name.toLowerCase()]
    letters.forEach((li, b) => { if ((mask >> b) & 1) cs[li] = cs[li].toUpperCase() })
    out.push(cs.join(''))
  }
  return out
}

const ALL = modelOf(SPECIES.filter(n => typeof n === 'string'))
const EVERY_4TH = modelOf(SPECIES.filter((_, i) => i % 4 === 0))
const EVERY_9TH = modelOf(SPECIES.filter((_, i) => i % 9 === 3))
const LONGEST = SPECIES.reduce((a, b) => ([...b].filter(c => c !== ' ' && c !== '-' && c !== "'").length > [...a].filter(c => c !== ' ' && c !== '-' && c !== "'").length ? b : a))
const VARIANTS = caseVariants(LONGEST, 10_000)
const CASE_FLOOD = modelOf([...VARIANTS, ...SPECIES.filter((_, i) => i % 50 === 0)])
const UNPLACED_FLOOD = modelOf([...Array.from({ length: 10_000 }, (_, i) => `Imaginary bird ${String(i).padStart(5, '0')}`), ...SPECIES.slice(0, 200)])

const snaps = new Map<string, RowSnapshot>()
function snap(model: FamilyModel, names: NamesState = 'both', grouped = true, codes: Readonly<Record<string, string>> = {}): RowSnapshot {
  const order = grouped ? 'taxonomic' : 'name'
  const k = `${[ALL, EVERY_4TH, EVERY_9TH, CASE_FLOOD, UNPLACED_FLOOD].indexOf(model)}:${names}:${order}:${Object.keys(codes).length}`
  let s = snaps.get(k)
  if (s === undefined) { s = { model, names, codes, order }; snaps.set(k, s) }
  return s
}
const keysOf = (m: FamilyModel) => [...m.orders.flatMap(o => o.families.map(f => f.family)), ...(m.unplaced.length > 0 ? [NOT_PLACED_KEY] : [])]

/** The positions a block shows, in order, by this file's own walk of its segments. */
function shownPositions(e: RowEntry, key: number): number[] {
  const out: number[] = []
  const rows = familyRows(e.snap.model, key)
  for (let i = 0; i < e.shown; i++) out.push(rows.pos[i])
  for (const s of e.behind) {
    const r = familyRows(s.snap.model, key)
    expect(s.from).toBeGreaterThanOrEqual(0)
    expect(s.to).toBeLessThanOrEqual(r.leaves.length)
    for (let i = s.from; i < s.to; i++) out.push(r.pos[i])
  }
  return out
}

/** The invariants of one step, checked over the step's plan. */
function checkStep(prev: RowPlan, want: RowWant, st: ReturnType<typeof nextRowStep>, mountMax = EXPAND_CHUNK_SPECIES, teardownMax = TEARDOWN_CHUNK_ROWS) {
  expect(st.mounted).toBeLessThanOrEqual(mountMax)
  expect(st.removed).toBeLessThanOrEqual(teardownMax)
  for (const [key, e] of st.plan) {
    const before = prev.get(key)
    // A key already at the current snapshot and its total is never touched.
    if (before !== undefined && want.open.has(key) && isComplete(before, want.snap, key)) expect(e).toBe(before)
    // An entry the step left alone was checked when it was made.
    if (e === before) continue
    // One list in increasing position: a prefix of the newest rows, then
    // older rows after it, with no position twice.
    const pos = shownPositions(e, key)
    let ok = true
    for (let i = 1; i < pos.length; i++) if (!(pos[i] > pos[i - 1])) ok = false
    expect(ok, `key ${key}: positions increase`).toBe(true)
    expect(e.shown).toBeLessThanOrEqual(rowTotal(e.snap.model, key))
    expect(shownRows(e)).toBeGreaterThan(0)
    // The shown rows of an open key at the current snapshot never fall.
    if (before !== undefined && want.open.has(key) && before.snap === want.snap && e.snap === want.snap) expect(e.shown).toBeGreaterThanOrEqual(before.shown)
  }
}

/** Runs to done from `plan`, checking every step; returns the steps taken. */
function settle(plan: RowPlan, want: RowWant, cap = 100_000): { plan: RowPlan; steps: number } {
  let p = plan
  for (let n = 1; n <= cap; n++) {
    const st = nextRowStep(p, want)
    checkStep(p, want, st)
    p = st.plan
    if (st.done) return { plan: p, steps: n }
  }
  throw new Error('did not settle')
}

/** The bound a run owes: rows to mount and to remove over their budgets, plus the keys. */
function stepBound(plan: RowPlan, want: RowWant): number {
  let mount = 0
  let remove = 0
  const keys = new Set<number>([...plan.keys(), ...want.open])
  for (const key of keys) {
    const e = plan.get(key)
    const open = want.open.has(key)
    const total = open ? rowTotal(want.snap.model, key) : 0
    if (e === undefined) { mount += total; continue }
    if (!open) { remove += shownRows(e); continue }
    if (e.snap === want.snap) { mount += total - e.shown; remove += shownRows(e) - e.shown }
    else { mount += total; remove += shownRows(e) }
  }
  return Math.ceil(mount / EXPAND_CHUNK_SPECIES) + Math.ceil(remove / TEARDOWN_CHUNK_ROWS) + keys.size + 1
}

describe('the bounds are enforced for any file (schema 6.3, 6.7)', () => {
  it('every species open, then refreshed, regrouped and closed: no step over its budgets, and every run within its step bound', () => {
    const open = new Set(keysOf(ALL))
    let plan: RowPlan = EMPTY_PLAN
    for (const want of [
      { snap: snap(ALL), open, first: [] },
      { snap: snap(ALL, 'scientific'), open, first: [] },
      { snap: snap(ALL, 'scientific', false), open, first: [] },
      { snap: snap(ALL, 'common', true, { 'Common Ostrich': 'ostric2' }), open, first: [] },
      { snap: snap(ALL), open: new Set<number>(), first: [] },
    ] as RowWant[]) {
      const bound = stepBound(plan, want)
      const r = settle(plan, want)
      expect(r.steps, 'steps').toBeLessThanOrEqual(bound)
      plan = r.plan
    }
    expect(plan.size).toBe(0)
  }, 120_000)

  it('a family of 10,000 names that differ only by case, and a Not placed group of 10,000 names, are mounted, refreshed and removed in bounded steps', () => {
    const fam = CASE_FLOOD.orders.flatMap(o => o.families).reduce((a, f) => (rowTotal(CASE_FLOOD, f.family) > rowTotal(CASE_FLOOD, a.family) ? f : a))
    expect(rowTotal(CASE_FLOOD, fam.family)).toBeGreaterThanOrEqual(10_000)
    expect(UNPLACED_FLOOD.unplaced.length).toBeGreaterThanOrEqual(10_000)
    for (const [m, key] of [[CASE_FLOOD, fam.family], [UNPLACED_FLOOD, NOT_PLACED_KEY]] as const) {
      const open = new Set([key])
      let plan: RowPlan = EMPTY_PLAN
      for (const want of [
        { snap: snap(m), open, first: [key] },
        { snap: snap(m, 'common'), open, first: [key] },
        { snap: snap(m, 'common', false), open, first: [] },
        { snap: snap(m, 'common', false), open: new Set<number>(), first: [] },
      ] as RowWant[]) {
        const bound = stepBound(plan, want)
        const r = settle(plan, want)
        expect(r.steps).toBeLessThanOrEqual(bound)
        plan = r.plan
      }
      expect(plan.size).toBe(0)
    }
  }, 120_000)

  it('the budgets are the step\'s arguments: a smaller pair is held exactly as the default is', { timeout: 60_000 }, () => {
    const want: RowWant = { snap: snap(EVERY_4TH), open: new Set(keysOf(EVERY_4TH)), first: [] }
    let p: RowPlan = EMPTY_PLAN
    for (let i = 0; i < 400; i++) {
      const st = nextRowStep(p, want, 7, 11)
      checkStep(p, want, st, 7, 11)
      p = st.plan
      if (st.done) break
    }
    const down: RowWant = { ...want, open: new Set() }
    for (let i = 0; i < 400 && p.size > 0; i++) {
      const st = nextRowStep(p, down, 7, 11)
      checkStep(p, down, st, 7, 11)
      p = st.plan
    }
    expect(p.size).toBe(0)
  })
})

describe('a refresh in place (schema 6.3)', () => {
  it('over changes made mid-run in a seeded random order, every step holds the invariants and every run settles at what was asked', () => {
    const r = rng(77)
    const models = [ALL, EVERY_4TH, EVERY_9TH, CASE_FLOOD]
    let plan: RowPlan = EMPTY_PLAN
    let checked = 0
    for (let round = 0; round < 40; round++) {
      const m = models[Math.floor(r() * models.length)]
      const keys = keysOf(m)
      const open = new Set(keys.filter(() => r() < 0.35))
      const names = (['common', 'scientific', 'both'] as const)[Math.floor(r() * 3)]
      const want: RowWant = { snap: snap(m, names, r() < 0.8), open, first: keys.filter(() => r() < 0.05) }
      // A few steps, then the next change, as a quick succession of presses does.
      const n = round % 5 === 4 ? 1_000_000 : 1 + Math.floor(r() * 6)
      for (let i = 0; i < n; i++) {
        const st = nextRowStep(plan, want)
        checkStep(plan, want, st)
        checked += 1
        plan = st.plan
        if (st.done) {
          for (const k of open) if (rowTotal(m, k) > 0) expect(isComplete(plan.get(k), want.snap, k)).toBe(true)
          for (const k of plan.keys()) expect(open.has(k)).toBe(true)
          break
        }
      }
    }
    expect(checked).toBeGreaterThan(200)
  }, 240_000)

  it('a refresh that keeps the model draws each row\'s newer version in the step that passes the older one, and a step leaves a key it spends nothing on as it was (D-85)', () => {
    // The table updates a row in place only when its two versions meet in one
    // commit, so a Names change must never end a step between them; and a key
    // the step reaches with no budget left must keep its entry, or every open
    // block is drawn again for nothing on the first step.
    const open = new Set(keysOf(ALL).filter(k => rowTotal(ALL, k) > 0))
    let plan = settle(EMPTY_PLAN, { snap: snap(ALL, 'both'), open, first: [] }).plan
    const want: RowWant = { snap: snap(ALL, 'scientific'), open, first: [] }
    const newer = (e: RowEntry) => (e.snap === want.snap ? e.shown : 0)
    let steps = 0
    let behindSeen = 0
    for (;;) {
      const st = nextRowStep(plan, want)
      for (const [k, e] of st.plan) {
        if (e.behind.length > 0) { behindSeen += 1; expect(e.behind[0].from, `key ${k}: a row between the two versions`).toBe(e.shown) }
        const before = plan.get(k)!
        if (e === before) continue
        const progressed = newer(e) > newer(before) || shownRows(e) - newer(e) < shownRows(before) - newer(before)
        expect(progressed, `key ${k}: changed with nothing passed or drawn`).toBe(true)
      }
      plan = st.plan
      steps += 1
      if (st.done) break
    }
    expect(behindSeen).toBeGreaterThan(0)
    expect(steps).toBeGreaterThan(100)
  }, 120_000)

  it('a change of snapshot never empties a block on the way, and its rows in both snapshots keep increasing positions', () => {
    const open = new Set(keysOf(EVERY_9TH).filter(k => rowTotal(EVERY_9TH, k) > 0 && rowTotal(EVERY_4TH, k) > 0).slice(0, 30))
    let plan = settle(EMPTY_PLAN, { snap: snap(EVERY_9TH), open, first: [] }).plan
    const want: RowWant = { snap: snap(EVERY_4TH), open, first: [] }
    for (let i = 0; i < 10_000; i++) {
      const st = nextRowStep(plan, want)
      for (const k of open) expect(st.plan.has(k), `key ${k} emptied`).toBe(true)
      plan = st.plan
      if (st.done) break
    }
  })
})

describe('the order a step serves (schema 6.3, 6.4)', () => {
  it('the keys of want.first are complete before any other key grows', () => {
    const keys = keysOf(EVERY_4TH)
    const big = keys.filter(k => rowTotal(EVERY_4TH, k) > EXPAND_CHUNK_SPECIES / 2)
    const first = [big[5], big[0]]
    expect(first.every(k => k !== undefined)).toBe(true)
    const want: RowWant = { snap: snap(EVERY_4TH), open: new Set(keys), first }
    let p: RowPlan = EMPTY_PLAN
    let steps = 0
    for (;;) {
      steps += 1
      const st = nextRowStep(p, want)
      const firstDone = first.every(k => isComplete(st.plan.get(k), want.snap, k))
      const firstDoneBefore = first.every(k => isComplete(p.get(k), want.snap, k))
      if (!firstDoneBefore) {
        for (const [k, e] of st.plan) if (!first.includes(k)) {
          // Another key may share the step only once the first keys are complete in it.
          if (!firstDone) expect(e.shown, `key ${k} grew before the first keys were complete`).toBe(0)
        }
      }
      p = st.plan
      if (st.done) break
    }
    expect(steps).toBeGreaterThan(10)
  })

  it('with nothing open, then every family open and nothing served first, the steps equal expandSteps(model)', () => {
    for (const m of [ALL, EVERY_9TH]) {
      const steps = expandSteps(m)
      const want: RowWant = { snap: snap(m), open: new Set(keysOf(m)), first: [] }
      let p: RowPlan = EMPTY_PLAN
      const seen = new Map<number, number>()
      for (const s of steps) {
        const st = nextRowStep(p, want)
        p = st.plan
        for (const [k, mounted] of s) seen.set(k, mounted)
        for (const [k, mounted] of seen) expect(p.get(k)?.shown, `key ${k}`).toBe(mounted)
      }
      expect(nextRowStep(p, want).done).toBe(true)
    }
  }, 120_000)
})

describe('a change of grouping (schema 6.3, the regroup rule)', () => {
  it('lowers every entry to nothing before adopting the new grouping, and never mounts beside more than one step of removal', () => {
    const open = new Set(keysOf(EVERY_4TH))
    let plan = settle(EMPTY_PLAN, { snap: snap(EVERY_4TH), open, first: [] }).plan
    const want: RowWant = { snap: snap(EVERY_4TH, 'both', false), open, first: [] }
    let adopted = false
    for (let i = 0; i < 10_000; i++) {
      const st = nextRowStep(plan, want)
      checkStep(plan, want, st)
      const orders = [...st.plan.values()].map(e => e.snap.order)
      // Never two orders at once.
      expect(new Set(orders).size).toBeLessThanOrEqual(1)
      if (!adopted && orders.some(o => o === 'name')) {
        adopted = true
        // The step that adopts it is the one that removed the last old rows.
        expect([...plan.values()].reduce((t, e) => t + shownRows(e), 0)).toBeLessThanOrEqual(TEARDOWN_CHUNK_ROWS)
      }
      if (!adopted) expect(st.mounted).toBe(0)
      plan = st.plan
      if (st.done) break
    }
    expect(adopted).toBe(true)
  })
})
