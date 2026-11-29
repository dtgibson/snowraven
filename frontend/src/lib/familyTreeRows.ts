// The Family Tree table's row plan (family-tree-unseen-branches schema 6.3).
// Pure: no DOM, no React, no clock. Integers and object identities only.
//
// WHY A PLAN. With every family open the table holds up to the whole
// classification, and a change that touches every mounted row in one commit
// (a Names change, the codes arriving, a filter, a Sort, a view switch,
// Collapse all) blocks the main thread far past the tab's line, whatever the
// stylesheet does (schema 6.1). So the table's species rows are mounted,
// re-rendered and removed only in steps: one step is one commit, and no step
// mounts or re-renders more than `mountMax` species rows (EXPAND_CHUNK_SPECIES
// by default) or removes more than `teardownMax` (TEARDOWN_CHUNK_ROWS). Both
// bounds are ENFORCED HERE, for any file: they hold for a family of 10,000
// names that differ only by case and for a Not placed group of 10,000 names,
// the two shapes by which a file exceeds the asset's sizes (security.md, the
// Family Tree paragraph, L-1). Every control goes through it.
//
// WHAT A BLOCK SHOWS. A key's entry shows the first `shown` rows of its own
// snapshot, then, while it is being refreshed in place, the rows of each older
// snapshot in `behind`, each a range of that snapshot's rows. A row's
// POSITION is its place in the asset's sequence with its count among the rows
// of that one species (names that differ only by case share a sequence), or
// for the Not placed group its index; positions increase through the block,
// so the block always shows one list in taxonomic order with no position
// twice. A refresh sweeps from the top: before a row of the new snapshot is
// mounted, every older row at or before its position is passed (removed), so
// a refresh never empties a block and never takes a row away from under the
// reader except one the new snapshot does not hold.
//
// THE READS (security.md; schema 10, T9). A loop driven by numbers a file can
// raise (case-variant names all place on one species, unplaceable names all
// fall to one group): each step is bounded by its two budgets; a run from any
// plan to done takes at most ceil(rows to mount / mountMax) + ceil(rows to
// remove / teardownMax) + (keys) steps, and a step's work is its budgets plus
// one visit per open key. No file text is read here; row lists are built from
// the model by integer index, once per model and key, and memoized on the
// model by a WeakMap, so they live exactly as long as the model does.

import { EXPAND_CHUNK_SPECIES, type FamilyModel, type FamilyNode, type SpeciesLeaf } from './familyTreeModel'
import type { NamesState } from './familyTreeNames'
import { normalizeSpeciesName } from './speciesUtils'

/** The open-set key of the Not placed group. */
export const NOT_PLACED_KEY = -1

/** The most species rows one step removes (schema 6.3). */
export const TEARDOWN_CHUNK_ROWS = 600

/** What a block's mounted rows were rendered from. Its identity is the generation. */
export interface RowSnapshot {
  readonly model: FamilyModel
  readonly names: NamesState
  /** The roster post's answer, as held. */
  readonly codes: Readonly<Record<string, string>>
  /** The order the table draws its families in, a sort key. A change of it
   *  tears every mounted row down in steps before the new order is drawn: the
   *  regroup rule, which a change between two flat sorts takes too, because
   *  moving every open block costs WebKit as much as remounting it (D-68). */
  readonly order: string
}

/** Rows `[from, to)` of an older snapshot's rows for the key. */
export interface RowSegment {
  readonly snap: RowSnapshot
  readonly from: number
  readonly to: number
}

export interface RowEntry {
  /** The newest snapshot any of this key's mounted rows are rendered from. */
  readonly snap: RowSnapshot
  /** Rows of `snap` mounted: a prefix of the key's rows in taxonomic order. */
  readonly shown: number
  /** Present only while the block is being refreshed in place: the rows of
   *  older snapshots still mounted after the prefix, in increasing position. */
  readonly behind: readonly RowSegment[]
}

/** Key: a family's asset index, or NOT_PLACED_KEY. Only keys with rows mounted have an entry. */
export type RowPlan = ReadonlyMap<number, RowEntry>
export const EMPTY_PLAN: RowPlan = new Map()

export interface RowWant {
  /** The current inputs. */
  readonly snap: RowSnapshot
  /** The user's open families; empty while the table is not the view shown. */
  readonly open: ReadonlySet<number>
  /** Keys to serve first, nearest the viewport first; may be empty. */
  readonly first: readonly number[]
}

export interface RowStep {
  readonly plan: RowPlan
  readonly mounted: number
  readonly removed: number
  readonly done: boolean
}

// -- Row lists, once per model and key ------------------------------------------

/** One key's rows in a model, in drawing order. */
export interface FamilyRows {
  /** The family node, or null for the Not placed group. */
  readonly family: FamilyNode | null
  readonly leaves: readonly SpeciesLeaf[]
  /** Each row's position: sequence * 2^24 + its count within that species;
   *  the index for the Not placed group. Strictly increasing. */
  readonly pos: Float64Array
  /** Each genus's first row, and the row count after the last (genera + 1 entries). */
  readonly genusStart: Int32Array
}

const SPAN = 16_777_216   // 2^24: more rows than a file inside any upload cap can place on one species
const NO_ROWS: FamilyRows = { family: null, leaves: [], pos: new Float64Array(0), genusStart: new Int32Array(1) }

const familiesOf = new WeakMap<FamilyModel, Map<number, FamilyNode>>()
const rowsOf = new WeakMap<FamilyModel, Map<number, FamilyRows>>()

function familyNode(model: FamilyModel, key: number): FamilyNode | undefined {
  let m = familiesOf.get(model)
  if (m === undefined) {
    m = new Map()
    for (const o of model.orders) for (const f of o.families) m.set(f.family, f)
    familiesOf.set(model, m)
  }
  return m.get(key)
}

/** A key's rows in a model (memoized on the model). */
export function familyRows(model: FamilyModel, key: number): FamilyRows {
  let cache = rowsOf.get(model)
  if (cache === undefined) { cache = new Map(); rowsOf.set(model, cache) }
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  let out: FamilyRows
  if (key === NOT_PLACED_KEY) {
    const pos = new Float64Array(model.unplaced.length)
    for (let i = 0; i < pos.length; i++) pos[i] = i
    out = { family: null, leaves: model.unplaced, pos, genusStart: Int32Array.from([0, model.unplaced.length]) }
  } else {
    const f = familyNode(model, key)
    if (f === undefined) out = NO_ROWS
    else {
      const leaves: SpeciesLeaf[] = []
      const genusStart = new Int32Array(f.genera.length + 1)
      for (let g = 0; g < f.genera.length; g++) {
        genusStart[g] = leaves.length
        for (const s of f.genera[g].species) leaves.push(s)
      }
      genusStart[f.genera.length] = leaves.length
      const pos = new Float64Array(leaves.length)
      let ord = 0
      for (let i = 0; i < leaves.length; i++) {
        ord = i > 0 && leaves[i].seq === leaves[i - 1].seq ? ord + 1 : 0
        pos[i] = leaves[i].seq * SPAN + ord
      }
      out = { family: f, leaves, pos, genusStart }
    }
  }
  cache.set(key, out)
  return out
}

/** A key's species rows in a model: a family's rows, or the Not placed group's. */
export function rowTotal(model: FamilyModel, key: number): number {
  return familyRows(model, key).leaves.length
}

/** Every row the entry shows. */
export function shownRows(e: RowEntry): number {
  let n = e.shown
  for (const s of e.behind) n += s.to - s.from
  return n
}

/** The key's rows are all mounted from the snapshot, with nothing older left. */
export function isComplete(e: RowEntry | undefined, snap: RowSnapshot, key: number): boolean {
  return e !== undefined && e.snap === snap && e.behind.length === 0 && e.shown === rowTotal(snap.model, key)
}

/** The order the plan's mounted rows were rendered in, or null when nothing is mounted. */
export function planOrder(plan: RowPlan): string | null {
  for (const e of plan.values()) return e.snap.order
  return null
}

/** A roster name's code in the roster post's answer, read through `Object.hasOwn`
 *  (security.md: a table keyed by an unvalidated string), the normalized name
 *  as the fallback, as the tab has read it since 1.0.77. */
export function codeIn(codes: Readonly<Record<string, string>>, name: string): string | undefined {
  if (Object.hasOwn(codes, name)) return codes[name]
  const norm = normalizeSpeciesName(name)
  return Object.hasOwn(codes, norm) ? codes[norm] : undefined
}

// -- The step ------------------------------------------------------------------------

/** Lowers an entry by up to `budget` rows from its end. */
function lower(e: RowEntry, budget: number): { entry: RowEntry | null; removed: number } {
  let left = budget
  const behind = [...e.behind]
  while (left > 0 && behind.length > 0) {
    const last = behind[behind.length - 1]
    const take = Math.min(left, last.to - last.from)
    left -= take
    if (take === last.to - last.from) behind.pop()
    else behind[behind.length - 1] = { snap: last.snap, from: last.from, to: last.to - take }
  }
  let shown = e.shown
  if (left > 0 && shown > 0) { const take = Math.min(left, shown); shown -= take; left -= take }
  const removed = budget - left
  if (shown === 0 && behind.length === 0) return { entry: null, removed }
  return { entry: { snap: e.snap, shown, behind }, removed }
}

/** Open keys in the order a step serves them: `first`, then taxonomic, Not placed last. */
function serveOrder(want: RowWant): number[] {
  const out: number[] = []
  const seen = new Set<number>()
  for (const k of want.first) if (want.open.has(k) && !seen.has(k)) { seen.add(k); out.push(k) }
  for (const o of want.snap.model.orders) for (const f of o.families) {
    if (want.open.has(f.family) && !seen.has(f.family)) { seen.add(f.family); out.push(f.family) }
  }
  if (want.open.has(NOT_PLACED_KEY) && !seen.has(NOT_PLACED_KEY) && want.snap.model.unplaced.length > 0) out.push(NOT_PLACED_KEY)
  return out
}

interface Budget { readonly max: number; mount: number; remove: number; mounted: number; removed: number }

/** Refreshes and grows one open key within the budget. Returns the entry, or
 *  undefined when there is nothing to mount. */
function serve(e0: RowEntry | undefined, key: number, snap: RowSnapshot, b: Budget): RowEntry | undefined {
  const total = rowTotal(snap.model, key)
  if (e0 === undefined) {
    if (total === 0 || b.mount <= 0) return undefined
    const take = Math.min(b.mount, total)
    b.mount -= take; b.mounted += take
    return { snap, shown: take, behind: [] }
  }
  if (isComplete(e0, snap, key)) return e0
  const spent = b.mounted + b.removed
  let e = e0
  // A change of snapshot starts a refresh: what the block shows becomes older rows.
  if (e.snap !== snap) e = { snap, shown: 0, behind: e.shown > 0 ? [{ snap: e.snap, from: 0, to: e.shown }, ...e.behind] : e.behind }
  if (e.behind.length > 0) {
    if (key === NOT_PLACED_KEY) {
      // The group has no sequence, so it is lowered to one step's rows and
      // swapped whole, then grown: never empty, never a name twice.
      const old = shownRows({ snap, shown: 0, behind: e.behind })
      const keep = Math.min(b.max, total)
      if (old > keep) {
        const low = lower({ snap, shown: 0, behind: e.behind }, Math.min(b.remove, old - keep))
        b.remove -= low.removed; b.removed += low.removed
        return low.entry === null ? undefined : { snap, shown: 0, behind: low.entry.behind }
      }
      if (b.remove < old || b.mount <= 0) return e
      const take = Math.min(b.mount, total)
      b.remove -= old; b.removed += old; b.mount -= take; b.mounted += take
      return { snap, shown: take, behind: [] }
    }
    const rows = familyRows(snap.model, key)
    let shown = e.shown
    const behind = [...e.behind]
    for (;;) {
      if (behind.length === 0) break
      const seg = behind[0]
      const oldPos = familyRows(seg.snap.model, key).pos[seg.from]
      const passOld = shown >= total || oldPos <= rows.pos[shown]
      if (passOld) {
        if (b.remove <= 0) break
        // Never empty the block: its last older row stays until a newer row
        // can take its place in the same step.
        if (shown === 0 && shown < total && behind.length === 1 && seg.to - seg.from === 1 && b.mount <= 0) break
        // A row whose newer version sits at the same position is passed only in
        // a step that can draw that version, so the two meet in one commit and
        // the table can update the row in place (D-85).
        if (shown < total && oldPos === rows.pos[shown] && b.mount <= 0) break
        b.remove -= 1; b.removed += 1
        if (seg.from + 1 >= seg.to) behind.shift()
        else behind[0] = { snap: seg.snap, from: seg.from + 1, to: seg.to }
      } else {
        if (b.mount <= 0) break
        b.mount -= 1; b.mounted += 1
        shown += 1
      }
    }
    e = { snap, shown, behind }
  }
  // Grow.
  if (e.behind.length === 0 && e.shown < total && b.mount > 0) {
    const take = Math.min(b.mount, total - e.shown)
    b.mount -= take; b.mounted += take
    e = { snap, shown: e.shown + take, behind: [] }
  }
  // A step that could neither pass nor draw a row here leaves the entry as it
  // was, so the block is not drawn again for nothing.
  if (b.mounted + b.removed === spent) return e0
  return e.shown === 0 && e.behind.length === 0 ? undefined : e
}

/**
 * One step from `plan` toward `want`, in this order of precedence: remove
 * rows of keys that are not open; regroup (every entry lowered to zero before
 * a change of grouping is adopted); refresh open keys in place; grow them.
 * Refresh and grow serve `want.first` first, then the remaining open keys in
 * taxonomic order with the Not placed group last, each completed before the
 * next is begun, filling the two budgets across as many keys as fit. A key
 * already at the current snapshot and its total is never touched (its entry
 * keeps its identity).
 */
export function nextRowStep(plan: RowPlan, want: RowWant, mountMax: number = EXPAND_CHUNK_SPECIES, teardownMax: number = TEARDOWN_CHUNK_ROWS): RowStep {
  const b: Budget = { max: mountMax, mount: mountMax, remove: teardownMax, mounted: 0, removed: 0 }
  const next = new Map(plan)
  const order = planOrder(plan)
  const regroup = order !== null && order !== want.snap.order
  // 1 and 2. Remove: keys that are not open, every key while regrouping.
  for (const [key, e] of plan) {
    if (!regroup && want.open.has(key)) continue
    if (b.remove <= 0) break
    const low = lower(e, b.remove)
    b.remove -= low.removed; b.removed += low.removed
    if (low.entry === null) next.delete(key)
    else next.set(key, low.entry)
  }
  // The new order is adopted only in the step that empties the plan.
  if (regroup && next.size > 0) return { plan: next, mounted: b.mounted, removed: b.removed, done: false }
  // 3 and 4. Refresh and grow.
  const served = serveOrder(want)
  for (const key of served) {
    if (b.mount <= 0 && b.remove <= 0) break
    const before = next.get(key)
    const after = serve(before, key, want.snap, b)
    if (after === before) continue
    if (after === undefined) next.delete(key)
    else next.set(key, after)
  }
  let done = true
  for (const [key, e] of next) {
    if (!want.open.has(key) || !isComplete(e, want.snap, key)) { done = false; break }
  }
  if (done) for (const key of served) if (!next.has(key) && rowTotal(want.snap.model, key) > 0) { done = false; break }
  return { plan: next, mounted: b.mounted, removed: b.removed, done }
}
