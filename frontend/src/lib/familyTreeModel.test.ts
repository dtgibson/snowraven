/// <reference types="node" />
// The Family Tree model (family-rollups-and-tree schema section 6; QA-04,
// QA-24, QA-25, QA-27, QA-30, QA-33's model half, QA-36 to QA-40). FR-39's sum
// invariants are asserted as IDENTITIES over a generated corpus and a sampled
// control grid, never as typed-in totals (NFR-14); the world totals are read
// from the asset when the test runs.

import { describe, it, expect } from 'vitest'
import v8 from 'node:v8'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { deriveFirstSightings } from './lifeLists'
import { deriveRegionIndex, type RegionRef } from './lifeListsRegion'
import { deriveScope, deriveYearColumns, type ScopeBase } from './familyTreeScope'
import {
  EXPAND_CHUNK_SPECIES, NO_MEDIA_CONSTRAINTS, SORT_KEYS, buildFamilyModel, expandSteps, isEmptyBranch, modelWork, sortFamilies, worldCounts,
  type FamilyModel, type KindState, type MediaConstraints, type ModelInput,
} from './familyTreeModel'
import { placeSequence } from './familyTreeAsset'
import { fullRosterModel, generateCorpus, obsRow, readFamilyIndex, speciesNames, mlRow } from '../test/familyTreeCorpus'
import type { ObservationEntry } from '../types'
import type { MLExportRow } from './parseMLExport'

const INDEX = readFamilyIndex()
const SPECIES = speciesNames(INDEX)

function baseOf(obs: readonly ObservationEntry[], ml: readonly MLExportRow[] | null): ScopeBase {
  return { observations: obs, mlRows: ml, firsts: deriveFirstSightings(obs), index: deriveRegionIndex(obs), columns: deriveYearColumns(obs, ml) }
}
function model(base: ScopeBase, over: Partial<ModelInput> & { region?: RegionRef | null; year?: number | null } = {}): FamilyModel {
  const region = over.region ?? null
  const year = over.year ?? null
  return buildFamilyModel({
    index: INDEX, world: worldCounts(INDEX, base.firsts), scope: deriveScope(base, region, year, null), firsts: base.firsts,
    escapees: new Set(), includeEscapees: false, media: NO_MEDIA_CONSTRAINTS, mediaReadable: base.mlRows !== null,
    scopeFiltered: region !== null || year !== null, offList: false, ...over,
  })
}

const { obs: OBS, ml: ML } = generateCorpus(23, SPECIES)
const BASE = baseOf(OBS, ML)
const REGIONS: (RegionRef | null)[] = [null, ...[...BASE.index.choices.countries, ...BASE.index.choices.states].map(c => c.region)]
const STATES: KindState[] = ['any', 'has', 'lacks']
const MEDIA_GRID: MediaConstraints[] = []
for (const photo of STATES) for (const audio of STATES) for (const video of STATES) MEDIA_GRID.push({ photo, audio, video })

function identities(m: FamilyModel): string[] {
  const bad: string[] = []
  let famSum = 0
  for (const o of m.orders) {
    let oSum = 0
    for (const f of o.families) {
      let gSum = 0
      for (const g of f.genera) {
        if (g.seen !== g.species.length) bad.push(`genus ${g.genus} seen`)
        gSum += g.seen
      }
      if (f.seen !== gSum) bad.push(`family ${f.family} seen`)
      if (m.mediaShown && f.withKind !== null && f.items !== null) {
        for (let k = 0; k < 3; k++) {
          if (f.withKind[k] > f.seen) bad.push(`family ${f.family} withKind > seen`)
          if ((f.withKind[k] > 0) !== (f.items[k] > 0)) bad.push(`family ${f.family} withKind/items`)
        }
      }
      oSum += f.seen
    }
    if (o.seen !== oSum) bad.push(`order ${o.order} seen`)
    if (o.familiesSeen !== o.families.length) bad.push(`order ${o.order} familiesSeen`)
    famSum += oSum
  }
  if (famSum + m.unplaced.length !== m.seen.species) bad.push('families plus unplaced is not the species figure')
  if (m.seen.families !== m.orders.reduce((a, o) => a + o.families.length, 0)) bad.push('families seen')
  if (m.seen.orders !== m.orders.length) bad.push('orders seen')
  return bad
}

describe('the sum invariants (QA-39, FR-39)', () => {
  it('hold in every control state sampled across regions, years, every media state and both switch states', () => {
    let states = 0
    for (const region of REGIONS) for (const year of [null, BASE.columns.years[0], BASE.columns.years[2]]) {
      for (const media of MEDIA_GRID) for (const includeEscapees of [false, true]) {
        const m = model(BASE, { region, year, media, includeEscapees, escapees: new Set([SPECIES[0], SPECIES[5]]) })
        expect(identities(m), `${JSON.stringify(region)} ${year} ${JSON.stringify(media)}`).toEqual([])
        states += 1
      }
    }
    expect(states).toBe(REGIONS.length * 3 * 27 * 2)
  })
  it('with a single "has" constraint, each family\'s species seen equals its species with that kind', () => {
    for (const [k, key] of (['photo', 'audio', 'video'] as const).entries()) {
      const m = model(BASE, { media: { ...NO_MEDIA_CONSTRAINTS, [key]: 'has' } })
      for (const o of m.orders) for (const f of o.families) expect(f.withKind![k], `${key} ${f.family}`).toBe(f.seen)
      expect(m.unplaced.every(u => (u.kinds! >> k) & 1)).toBe(true)
    }
  })
})

describe('world counts (QA-04)', () => {
  it('are identical under every control state', () => {
    const ref = model(BASE)
    const worlds = (m: FamilyModel) => JSON.stringify([m.world, m.orders.map(o => [o.order, o.world, o.familiesWorld, o.families.map(f => [f.family, f.world])])])
    for (const region of REGIONS.slice(0, 4)) for (const media of MEDIA_GRID.slice(0, 9)) {
      const m = model(BASE, { region, media, includeEscapees: true })
      expect(m.world).toEqual(ref.world)
      for (const o of m.orders) for (const f of o.families) {
        const r = ref.orders.find(x => x.order === o.order)!.families.find(x => x.family === f.family)
        if (r) expect(f.world).toBe(r.world)
      }
    }
    expect(worlds(ref).length).toBeGreaterThan(100)
  })
  it('a family\'s world count is its living species plus its extinct species on the unfiltered roster', () => {
    const extinctSeq = INDEX.extinct.findIndex(x => x === 1)
    const name = SPECIES[extinctSeq]
    const fam = INDEX.speciesFamily[extinctSeq]
    const without = worldCounts(INDEX, baseOf([obsRow('Snow Goose', '2020-01-01', 'S1')], null).firsts)
    const withIt = worldCounts(INDEX, baseOf([obsRow(name, '2020-01-01', 'S1')], null).firsts)
    expect(without.perFamily[fam]).toBe(INDEX.families[fam].living)
    expect(withIt.perFamily[fam]).toBe(INDEX.families[fam].living + 1)
  })
  it('an extinct species under two spellings that differ only by case counts once, and with the option on its family draws exactly its world set (D-69, QA-03, QA-07)', () => {
    // 1.0.77 counted each roster name; FR-04 counts the species. Every file
    // eBird writes spells a species one way, so only a hand-edited backup holds
    // such a pair; this row is what fails if the once-per-species count goes.
    const extinctSeq = INDEX.extinct.findIndex(x => x === 1)
    const name = SPECIES[extinctSeq]
    const fam = INDEX.speciesFamily[extinctSeq]
    const base = baseOf([obsRow(name, '2020-01-01', 'S1'), obsRow(name.toUpperCase(), '2020-01-02', 'S2')], null)
    expect(base.firsts.size).toBe(2)
    expect(placeSequence(INDEX, name.toUpperCase())).toBe(extinctSeq)
    const w = worldCounts(INDEX, base.firsts)
    expect(w.perFamily[fam]).toBe(INDEX.families[fam].living + 1)
    const f = model(base, { offList: true }).orders.flatMap(o => o.families).find(x => x.family === fam)!
    expect(new Set(f.genera.flatMap(g => g.species.map(s => s.seq))).size).toBe(f.world)
    expect(f.world).toBe(INDEX.families[fam].living + 1)
  })
  it('species seen never exceeds the world count, counting distinct asset species', () => {
    for (const region of REGIONS) {
      const m = model(BASE, { region, includeEscapees: true })
      for (const o of m.orders) for (const f of o.families) {
        const distinct = new Set(f.genera.flatMap(g => g.species.map(s => s.seq))).size
        expect(distinct, String(f.family)).toBeLessThanOrEqual(f.world)
      }
    }
  })
  it('an order\'s world count is the sum over its families', () => {
    const w = worldCounts(INDEX, BASE.firsts)
    for (let o = 0; o < INDEX.orders.length; o++) {
      let sum = 0
      for (let f = INDEX.orders[o].firstFamily; f < INDEX.orders[o].firstFamily + INDEX.orders[o].familyCount; f++) sum += w.perFamily[f]
      expect(w.perOrder[o]).toBe(sum)
    }
  })
})

describe('the headline (QA-36)', () => {
  it('the world totals are derived from the asset: species, and families and orders with a world count above zero', () => {
    const w = worldCounts(INDEX, new Map())
    let species = 0
    let families = 0
    const orders = new Set<number>()
    for (let f = 0; f < INDEX.families.length; f++) {
      species += INDEX.families[f].living
      if (INDEX.families[f].living > 0) { families += 1; orders.add(INDEX.families[f].order) }
    }
    expect(w.species).toBe(species)
    expect(w.families).toBe(families)
    expect(w.orders).toBe(orders.size)
    expect(families).toBeLessThan(INDEX.families.length)   // the asset has a wholly extinct family
  })
  it('a wholly extinct family counts in neither figure until the roster has a species of it, then in both', () => {
    const wholly = INDEX.families.findIndex(f => f.living === 0)
    const seq = INDEX.genera[INDEX.families[wholly].firstGenus].firstSpecies
    const none = model(baseOf([obsRow('Snow Goose', '2020-01-01', 'S1')], null))
    const one = model(baseOf([obsRow('Snow Goose', '2020-01-01', 'S1'), obsRow(SPECIES[seq], '2020-01-01', 'S1')], null))
    expect(one.world.families).toBe(none.world.families + 1)
    expect(one.seen.families).toBe(none.seen.families + 1)
  })
  it('the species figure is the full roster, unplaced species included', () => {
    const m = model(BASE, { includeEscapees: true })
    expect(m.seen.species).toBe(BASE.firsts.size)
    expect(m.unplaced.length).toBeGreaterThan(0)
  })
})

describe('placement (QA-24, QA-25, QA-27)', () => {
  it('prototype-member names are ordinary unplaced names and nothing throws', () => {
    const obs = ['constructor', '__proto__', 'toString', 'hasOwnProperty'].map((n, i) => obsRow(n, '2020-01-01', `S${i}`))
    const m = model(baseOf(obs, null))
    expect(m.orders).toEqual([])
    expect(m.unplaced.map(u => u.name).sort()).toEqual(['__proto__', 'constructor', 'hasOwnProperty', 'toString'])
  })
  it('a countable name the asset does not list is Not placed, counted in the species figure, in no family', () => {
    const m = model(baseOf([obsRow('Imaginary Warbler', '2020-01-01', 'S1'), obsRow('Snow Goose', '2020-01-01', 'S1')], null))
    expect(m.unplaced.map(u => u.name)).toEqual(['Imaginary Warbler'])
    expect(m.seen.species).toBe(2)
    expect(m.seen.families).toBe(1)
  })
  it('a name similar to a species is not attached to its family', () => {
    const m = model(baseOf([obsRow('Snow Goosee', '2020-01-01', 'S1')], null))
    expect(m.orders).toEqual([])
    expect(m.unplaced).toHaveLength(1)
  })
  it('a name over the placement key bound is unplaced with one length read', () => {
    expect(placeSequence(INDEX, 'Snow Goose' + ' '.repeat(200))).toBe(-1)
    expect(placeSequence(INDEX, 'snow goose')).toBeGreaterThanOrEqual(0)
  })
  it('genus and scientific name come from the taxonomy, never the backup; an unplaced species shows the backup binomial', () => {
    const obs = [
      obsRow('Snow Goose', '2020-01-01', 'S1', { scientificName: 'Chen caerulescens' }),
      obsRow('Imaginary Warbler', '2020-01-01', 'S1', { scientificName: 'Fictus imaginarius alpha' }),
    ]
    const m = model(baseOf(obs, null))
    const leaf = m.orders[0].families[0].genera[0].species[0]
    expect(INDEX.genera[m.orders[0].families[0].genera[0].genus].name).toBe('Anser')
    expect(leaf.sci).toBe('Anser caerulescens')
    expect(m.unplaced[0].sci).toBe('Fictus imaginarius')
  })
  it('two roster names differing only by case are two species on one asset species, as Life Lists lists them', () => {
    const m = model(baseOf([obsRow('Snow Goose', '2020-01-01', 'S1'), obsRow('SNOW GOOSE', '2020-01-01', 'S1')], null))
    expect(m.seen.species).toBe(2)
    expect(m.orders[0].families[0].genera[0].species.map(s => s.name)).toEqual(['Snow Goose', 'SNOW GOOSE'])
  })
})

describe('the media filter (QA-30)', () => {
  const obs = ['Snow Goose', "Ross's Goose", 'Canada Goose', 'Brant'].map((n, i) => obsRow(n, '2020-01-01', `S${i}`))
  const ml = [
    mlRow('Snow Goose', 'Photo', '2020-01-01', 'S0', 'M1'),
    mlRow('Snow Goose', 'Audio', '2020-01-01', 'S0', 'M2'),
    mlRow("Ross's Goose", 'Photo', '2020-01-01', 'S1', 'M3'),
    mlRow('Canada Goose', 'Audio', '2020-01-01', 'S2', 'M4'),
  ]
  const b = baseOf(obs, ml)
  const names = (m: FamilyModel) => m.orders.flatMap(o => o.families.flatMap(f => f.genera.flatMap(g => g.species.map(s => s.name)))).sort()
  it('has photo, lacks photo, has photo and lacks audio, and clearing every constraint', () => {
    expect(names(model(b, { media: { photo: 'has', audio: 'any', video: 'any' } }))).toEqual(["Ross's Goose", 'Snow Goose'])
    expect(names(model(b, { media: { photo: 'lacks', audio: 'any', video: 'any' } }))).toEqual(['Brant', 'Canada Goose'])
    expect(names(model(b, { media: { photo: 'has', audio: 'lacks', video: 'any' } }))).toEqual(["Ross's Goose"])
    expect(names(model(b))).toEqual(['Brant', 'Canada Goose', "Ross's Goose", 'Snow Goose'])
  })
  it('without a readable export the constraints do not apply and media figures are absent, not zero', () => {
    const m = model(baseOf(obs, null), { media: { photo: 'has', audio: 'any', video: 'any' } })
    expect(m.mediaShown).toBe(false)
    expect(names(m)).toHaveLength(4)
    expect(m.orders[0].families[0].withKind).toBeNull()
    expect(m.orders[0].families[0].genera[0].species[0].kinds).toBeNull()
  })
  it('species figures are identical with no export, an unreadable one and a readable one (QA-16)', () => {
    const a = model(baseOf(obs, null))
    const c = model(b)
    expect(a.seen).toEqual(c.seen)
    expect(a.orders.map(o => o.families.map(f => f.seen))).toEqual(c.orders.map(o => o.families.map(f => f.seen)))
  })
})

describe('the filtered flag (QA-38)', () => {
  it('is set exactly when Region, Year or a Media constraint is off its default', () => {
    expect(model(BASE).filtered).toBe(false)
    expect(model(BASE, { region: REGIONS[1] }).filtered).toBe(true)
    expect(model(BASE, { year: BASE.columns.years[0] }).filtered).toBe(true)
    expect(model(BASE, { media: { photo: 'lacks', audio: 'any', video: 'any' } }).filtered).toBe(true)
  })
})

describe('sorting (QA-40)', () => {
  const m = model(BASE)
  it('the default order is the asset\'s taxonomic sequence', () => {
    const fams = sortFamilies(m, INDEX, 'taxonomic').map(x => x.family.family)
    expect(fams).toEqual([...fams].sort((a, b) => a - b))
  })
  it('each key orders the families as specified, ties in taxonomic sequence', () => {
    for (const key of SORT_KEYS) {
      const list = sortFamilies(m, INDEX, key)
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1].family
        const b = list[i].family
        let c = 0
        if (key === 'name') c = INDEX.families[a.family].name.localeCompare(INDEX.families[b.family].name)
        else if (key === 'seen') c = b.seen - a.seen
        else if (key === 'share') c = b.seen * a.world - a.seen * b.world
        else if (key !== 'taxonomic') { const k = key === 'photo' ? 0 : key === 'audio' ? 1 : 2; c = b.withKind![k] - a.withKind![k] }
        expect(c < 0 || (c === 0 && a.family < b.family), `${key} at ${i}`).toBe(true)
      }
    }
  })
  it('shuffling the input rows yields the identical order', () => {
    const shuffled = [...OBS].reverse()
    const m2 = model(baseOf(shuffled, [...ML].reverse()))
    for (const key of SORT_KEYS) expect(sortFamilies(m2, INDEX, key).map(x => x.family.family), key).toEqual(sortFamilies(m, INDEX, key).map(x => x.family.family))
  })
})

describe('one build per change (QA-33, the model half)', () => {
  it('buildFamilyModel is counted once per call', () => {
    const before = modelWork.builds
    model(BASE)
    expect(modelWork.builds - before).toBe(1)
  })
})

describe('the table\'s Expand all plan (schema 9.2 as amended, D-43)', () => {
  const FULL = fullRosterModel(INDEX)
  const leaves = Array.from({ length: 160 }, (_, i) => ({ name: `Unplaced bird ${i}`, sci: '', seq: -1, kinds: null }))
  const WITH_UNPLACED: FamilyModel = { ...FULL, unplaced: leaves }
  it('over every species: exactly EXPAND_CHUNK_SPECIES rows a step but the last, counts never falling, taxonomic order, Not placed last', () => {
    const steps = expandSteps(WITH_UNPLACED)
    const total = WITH_UNPLACED.seen.species + leaves.length
    expect(EXPAND_CHUNK_SPECIES).toBe(75)
    expect(steps.length).toBe(Math.ceil(total / EXPAND_CHUNK_SPECIES))
    const famOrder = WITH_UNPLACED.orders.flatMap(o => o.families.map(f => f.family))
    const seen = new Map<number, number>()
    const order: number[] = []
    let rows = 0
    steps.forEach((step, si) => {
      let added = 0
      for (const [k, mounted, all] of step) {
        const before = seen.get(k) ?? 0
        expect(mounted).toBeGreaterThan(before)
        expect(mounted).toBeLessThanOrEqual(all)
        added += mounted - before
        seen.set(k, mounted)
        if (order.at(-1) !== k) order.push(k)
      }
      if (si < steps.length - 1) expect(added).toBe(EXPAND_CHUNK_SPECIES)
      else expect(added).toBeLessThanOrEqual(EXPAND_CHUNK_SPECIES)
      rows += added
    })
    expect(rows).toBe(total)
    expect(order).toEqual([...famOrder, -1])
    for (const o of WITH_UNPLACED.orders) for (const f of o.families) {
      expect(f.genera.reduce((t, g) => t + g.species.length, 0)).toBe(f.seen)
      expect(seen.get(f.family)).toBe(f.seen)
    }
    expect(seen.get(-1)).toBe(leaves.length)
    // A family larger than a step is split across steps.
    expect(steps.some(st => st.some(([, m, a]) => m < a))).toBe(true)
  })
  it('a key already open in full when the run starts is left out', () => {
    const first = FULL.orders[0].families[0].family
    const steps = expandSteps(FULL, EXPAND_CHUNK_SPECIES, -1, new Set([first]))
    expect(steps.flat().some(([k]) => k === first)).toBe(false)
  })
})

// -- QA-78's model leg: the model holds none of its inputs (NFR-05) ---------------
// The model is the one long-lived derivation a view holds. Built inside a
// closure and kept alone, it must let the observation and ML arrays, the
// scope base and the roster go: the model holds no copy of the arrays, and no
// family tree module keeps a reference of its own (the tab's leg is in
// FamilyTreeTab.test.tsx).
v8.setFlagsFromString('--expose-gc')
const gc = vm.runInNewContext('gc') as (() => void) | undefined
async function collect(): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await new Promise<void>(r => setTimeout(r, 0))
    gc!()
  }
}
function buildAlone(seed: number, keepInput: boolean) {
  const { obs, ml } = generateCorpus(seed, SPECIES)
  const base = baseOf(obs, ml)
  const held = model(base)
  return {
    held: keepInput ? { held, base } : { held },
    refs: { obs: new WeakRef(obs), ml: new WeakRef(ml), base: new WeakRef(base), firsts: new WeakRef(base.firsts) },
  }
}

describe('the model holds none of its inputs (QA-78, NFR-05)', () => {
  it('this process can force a collection (the suite fails rather than skips without it)', () => {
    expect(typeof gc).toBe('function')
  })
  it('with the model held alone, the observation and ML arrays, the scope base and the roster are collected', async () => {
    const { held, refs } = buildAlone(31, false)
    await collect()
    expect(held.held.seen.species).toBeGreaterThan(0)
    expect(refs.obs.deref(), 'the observation array').toBeUndefined()
    expect(refs.ml.deref(), 'the ML array').toBeUndefined()
    expect(refs.base.deref(), 'the scope base').toBeUndefined()
    expect(refs.firsts.deref(), 'the roster').toBeUndefined()
  })
  it('CONTROL: a holder that kept the input retains every one of them', async () => {
    const { held, refs } = buildAlone(37, true)
    await collect()
    expect(held.held.seen.species).toBeGreaterThan(0)
    for (const r of Object.values(refs)) expect(r.deref()).toBeDefined()
  })
})

// -- Show the rest of the tree (family-tree-unseen-branches schema 15.1;
// FR-05 to FR-09, QA-03 to QA-07, NFR-13) ---------------------------------------
// Asserted as equalities between models and against an independent
// re-derivation over the committed asset's RAW JSON (never the FamilyIndex,
// never buildFamilyModel or worldCounts), over the generated corpus and the
// sampled control states. Every figure is read when the test runs.

const RAW = JSON.parse(readFileSync(new URL('../assets/ebird-families.json', import.meta.url), 'utf8')) as {
  orders: [string, string, [string, string, string, number, ([string, string[]] | [string, string[], string])[]][]][]
  extinct: string[]
}

/** Each family's world set, derived a second way: its species eBird does not
 *  mark extinct, plus its extinct species a name of the unfiltered roster
 *  places on (placement re-done here by lowercasing). Keyed by family index. */
function worldSets(roster: Iterable<string>): Map<number, Set<number>> {
  const bySeq: { family: number; lc: string }[] = []
  let f = 0
  for (const [, , fams] of RAW.orders) for (const fam of fams) {
    for (const g of fam[4]) for (let i = 0; i < g[1].length; i += 2) bySeq.push({ family: f, lc: g[1][i].toLowerCase() })
    f += 1
  }
  const seqOf = new Map(bySeq.map((s, i) => [s.lc, i]))
  const extinct = new Set(RAW.extinct.map(e => e.toLowerCase()))
  const placed = new Set<number>()
  for (const n of roster) {
    if (n.length > 128) continue
    const s = seqOf.get(n.toLowerCase())
    if (s !== undefined) placed.add(s)
  }
  const out = new Map<number, Set<number>>()
  bySeq.forEach((s, i) => {
    if (extinct.has(s.lc) && !placed.has(i)) return
    let set = out.get(s.family)
    if (set === undefined) { set = new Set(); out.set(s.family, set) }
    set.add(i)
  })
  return out
}

/** The option-on model with every off-list species and empty branch removed:
 *  written here, changing nothing else (FR-07). */
function strip(m: FamilyModel): FamilyModel {
  const orders = []
  for (const o of m.orders) {
    const families = []
    for (const f of o.families) {
      const genera = []
      for (const g of f.genera) {
        const species = g.species.filter(s => s.off !== true)
        if (species.length > 0) genera.push({ ...g, species })
      }
      if (genera.length > 0) families.push({ ...f, genera })
    }
    if (families.length > 0) orders.push({ ...o, families })
  }
  const { offList: _a, recordedOffList: _b, ...rest } = m
  void _a; void _b
  return { ...rest, orders }
}

/** FR-09's identities for one option-on model, as violations (empty when it reconciles). */
function reconcileViolations(m: FamilyModel, roster: Iterable<string>): string[] {
  const bad: string[] = []
  const sets = worldSets(roster)
  let families = 0
  let distinctAll = 0
  for (const o of m.orders) for (const f of o.families) {
    families += 1
    const drawn = new Set<number>()
    const on = new Set<number>()
    const off = new Set<number>()
    for (const g of f.genera) for (const s of g.species) {
      drawn.add(s.seq)
      if (s.off === true) {
        off.add(s.seq)
        if (s.kinds !== null) bad.push(`off-list leaf ${s.seq} carries a media state`)
      } else on.add(s.seq)
    }
    distinctAll += drawn.size
    const want = sets.get(f.family) ?? new Set<number>()
    for (const s of want) if (!drawn.has(s)) bad.push(`family ${f.family} misses ${s}`)
    for (const s of drawn) if (!want.has(s)) bad.push(`family ${f.family} draws ${s}, outside its world set`)
    if (drawn.size !== f.world) bad.push(`family ${f.family} draws ${drawn.size}, world ${f.world}`)
    for (const s of want) if (!on.has(s) && !off.has(s)) bad.push(`family ${f.family}: ${s} neither on nor off`)
    for (const s of off) if (on.has(s)) bad.push(`family ${f.family}: ${s} both on and off`)
  }
  if (families !== m.world.families) bad.push(`${families} families against ${m.world.families}`)
  if (m.orders.length !== m.world.orders) bad.push(`${m.orders.length} orders against ${m.world.orders}`)
  if (distinctAll !== m.world.species) bad.push(`${distinctAll} species against ${m.world.species}`)
  for (const o of m.orders) {
    if (o.familiesSeen !== o.families.filter(f => f.seen > 0).length) bad.push(`order ${o.order} familiesSeen`)
  }
  return bad
}

/** The sampled control states (schema 15.1): Region tiers, years, every Media state, both Include Escapees states. */
const SAMPLED: { region: RegionRef | null; year: number | null; media: MediaConstraints; includeEscapees: boolean }[] = []
for (const region of [REGIONS[0], REGIONS[1], REGIONS[REGIONS.length - 1]]) for (const year of [null, BASE.columns.years[1]]) {
  for (const media of [MEDIA_GRID[0], MEDIA_GRID[1], MEDIA_GRID[5], MEDIA_GRID[26]]) for (const includeEscapees of [false, true]) {
    SAMPLED.push({ region, year, media, includeEscapees })
  }
}
const ESCAPEES = new Set([SPECIES[0], SPECIES[5]])
const pair = (base: ScopeBase, s: (typeof SAMPLED)[number]) => {
  const over = { ...s, escapees: ESCAPEES }
  return { off: model(base, { ...over, offList: false }), on: model(base, { ...over, offList: true }) }
}

describe('Show the rest of the tree, as structural equalities (schema 15.1)', () => {
  it('FR-07: the option-on model with every off-list species and empty branch removed deep-equals the option-off model, in every sampled state', () => {
    let states = 0
    for (const s of SAMPLED) {
      const { off, on } = pair(BASE, s)
      expect(strip(on), JSON.stringify(s)).toEqual(off)
      // And the option-off model carries none of the new members.
      expect(Object.hasOwn(off, 'offList') || Object.hasOwn(off, 'recordedOffList')).toBe(false)
      expect(off.orders.every(o => o.families.every(f => f.genera.every(g => g.species.every(l => !Object.hasOwn(l, 'off')))))).toBe(true)
      states += 1
    }
    expect(states).toBe(SAMPLED.length)
    expect(states).toBeGreaterThan(40)
  })

  it('FR-08: every figure of the option-on model is the option-off model\'s, the headline, Not placed and the not-single-species count asserted directly', () => {
    for (const s of SAMPLED) {
      const { off, on } = pair(BASE, s)
      expect(on.seen).toEqual(off.seen)
      expect(on.world).toEqual(off.world)
      expect(on.unplaced).toEqual(off.unplaced)
      expect(on.notSingleSpecies).toBe(off.notSingleSpecies)
      expect(on.mediaShown).toBe(off.mediaShown)
      expect(on.filtered).toBe(off.filtered)
    }
  })

  it('FR-09: each family draws exactly its world set, off-list species are the world set less the on-list ones, and the totals are the headline\'s', () => {
    for (const s of SAMPLED) {
      const { on } = pair(BASE, s)
      expect(reconcileViolations(on, BASE.firsts.keys()), JSON.stringify(s)).toEqual([])
    }
  })

  it('FR-09, the count form: with no names differing only by case, on-list leaves are species seen and off-list ones world less seen', () => {
    // Rows whose name is the only spelling of its lowercase form in the corpus.
    const spellings = new Map<string, Set<string>>()
    for (const r of OBS) {
      const k = r.commonName.toLowerCase()
      if (!spellings.has(k)) spellings.set(k, new Set())
      spellings.get(k)!.add(r.commonName)
    }
    const obs = OBS.filter(r => spellings.get(r.commonName.toLowerCase())!.size === 1)
    expect(obs.length).toBeLessThan(OBS.length)
    const base = baseOf(obs, ML)
    let families = 0
    for (const s of SAMPLED.slice(0, 12)) {
      const { on } = pair(base, s)
      for (const o of on.orders) for (const f of o.families) {
        const leaves = f.genera.flatMap(g => g.species)
        expect(leaves.filter(l => l.off !== true).length).toBe(f.seen)
        expect(leaves.filter(l => l.off === true).length).toBe(f.world - f.seen)
        families += 1
      }
    }
    expect(families).toBeGreaterThan(1000)
  })

  it('FR-09 with two names that differ only by case: two on-list leaves on one species, and the set identities still hold', () => {
    const goose = SPECIES.find(n => n === 'Snow Goose')!
    const base = baseOf([obsRow(goose, '2020-01-01', 'S1'), obsRow(goose.toUpperCase(), '2020-01-01', 'S1'), obsRow('Canada Goose', '2020-01-01', 'S1')], null)
    const on = model(base, { offList: true, includeEscapees: true })
    const leaves = on.orders.flatMap(o => o.families.flatMap(f => f.genera.flatMap(g => g.species)))
    const seq = placeSequence(INDEX, goose)
    expect(leaves.filter(l => l.seq === seq).map(l => [l.name, l.off === true])).toEqual([[goose, false], [goose.toUpperCase(), false]])
    expect(reconcileViolations(on, base.firsts.keys())).toEqual([])
  })

  it('FR-06: the set of taxa in the option-on model is the same in every sampled state', () => {
    const taxa = (m: FamilyModel) => JSON.stringify(m.orders.map(o => [o.order, o.families.map(f => [f.family, f.genera.map(g => [g.genus, [...new Set(g.species.map(s => s.seq))]])])]))
    const ref = taxa(pair(BASE, SAMPLED[0]).on)
    for (const s of SAMPLED) expect(taxa(pair(BASE, s).on), JSON.stringify(s)).toBe(ref)
  })

  it('FR-05: an extinct species absent from the backup is never drawn; one recorded outside the Region is drawn off the list there and on it at Everywhere; a wholly extinct family appears once the backup holds a species of it, in every state', () => {
    const extinctSeqs = [...INDEX.extinct.keys()].filter(i => INDEX.extinct[i] === 1)
    const absent = extinctSeqs.find(i => !BASE.firsts.has(SPECIES[i]))!
    const { on } = pair(BASE, SAMPLED[0])
    expect(on.orders.some(o => o.families.some(f => f.genera.some(g => g.species.some(s => s.seq === absent))))).toBe(false)
    // One recorded only in New York, read under a California region.
    const wholly = INDEX.families.findIndex(f => f.living === 0)
    const whollySeq = INDEX.genera[INDEX.families[wholly].firstGenus].firstSpecies
    const extinctName = SPECIES[extinctSeqs.find(i => INDEX.speciesFamily[i] !== wholly)!]
    const obs = [obsRow('Snow Goose', '2020-01-01', 'S1'), obsRow(extinctName, '2020-01-01', 'S2', { stateProvince: 'US-NY', county: 'Kings' })]
    const b = baseOf(obs, null)
    const ca = b.index.choices.states.find(c => c.label.includes('California'))!.region
    const leafOf = (m: FamilyModel, seq: number) => m.orders.flatMap(o => o.families.flatMap(f => f.genera.flatMap(g => g.species))).find(s => s.seq === seq)
    const exSeq = placeSequence(INDEX, extinctName)
    expect(leafOf(model(b, { offList: true, region: ca, scopeFiltered: true }), exSeq)?.off).toBe(true)
    expect(leafOf(model(b, { offList: true }), exSeq)?.off).toBeUndefined()
    expect(leafOf(model(b, { offList: true }), exSeq)).toBeDefined()
    // The wholly extinct family: absent, then present in every state.
    const hasFamily = (m: FamilyModel) => m.orders.some(o => o.families.some(f => f.family === wholly))
    expect(hasFamily(model(b, { offList: true }))).toBe(false)
    const b2 = baseOf([...obs, obsRow(SPECIES[whollySeq], '2020-01-01', 'S3', { stateProvince: 'US-NY', county: 'Kings' })], null)
    expect(hasFamily(model(b2, { offList: true }))).toBe(true)
    expect(hasFamily(model(b2, { offList: true, region: ca, scopeFiltered: true }))).toBe(true)
    expect(isEmptyBranch(model(b2, { offList: true, region: ca, scopeFiltered: true }).orders.flatMap(o => o.families).find(f => f.family === wholly)!)).toBe(true)
  })

  it('the empty-branch predicate: false at every node of the option-off model, true exactly at nodes with nothing on the list', () => {
    for (const s of SAMPLED.slice(0, 8)) {
      const { off, on } = pair(BASE, s)
      for (const o of off.orders) {
        expect(isEmptyBranch(o)).toBe(false)
        for (const f of o.families) { expect(isEmptyBranch(f)).toBe(false); for (const g of f.genera) expect(isEmptyBranch(g)).toBe(false) }
      }
      for (const o of on.orders) for (const f of o.families) for (const g of f.genera) {
        expect(isEmptyBranch(g)).toBe(g.species.every(x => x.off === true))
      }
    }
  })

  it('recordedOffList: present exactly when the option is on and Region, Year or Media is set, or Include Escapees is off and an escapee was left out', () => {
    expect(model(BASE, { offList: true }).recordedOffList).toBeUndefined()
    expect(model(BASE, { offList: true, escapees: new Set([[...BASE.firsts.keys()][0]]) }).recordedOffList).toBe(true)
    expect(model(BASE, { offList: true, escapees: new Set([[...BASE.firsts.keys()][0]]), includeEscapees: true }).recordedOffList).toBeUndefined()
    expect(model(BASE, { offList: true, region: REGIONS[1], scopeFiltered: true }).recordedOffList).toBe(true)
    expect(model(BASE, { offList: true, year: BASE.columns.years[0], scopeFiltered: true }).recordedOffList).toBe(true)
    expect(model(BASE, { offList: true, media: { photo: 'has', audio: 'any', video: 'any' } }).recordedOffList).toBe(true)
    expect(model(BASE, { offList: false, region: REGIONS[1], scopeFiltered: true }).recordedOffList).toBeUndefined()
    expect(model(BASE, { offList: true }).offList).toBe(true)
  })

  it('the checks are seen red against three named wrong builders (guard the guard)', () => {
    const { on } = pair(BASE, SAMPLED[0])
    const roster = [...BASE.firsts.keys()]
    expect(reconcileViolations(on, roster)).toEqual([])
    // (a) Off-list leaves emitted for every asset species, extinct ones included.
    const extinct = [...INDEX.extinct.keys()].filter(i => INDEX.extinct[i] === 1 && !roster.some(n => placeSequence(INDEX, n) === i))
    const fam = INDEX.speciesFamily[extinct[0]]
    const withExtinct: FamilyModel = { ...on, orders: on.orders.map(o => ({ ...o, families: o.families.map(f => (f.family !== fam ? f : { ...f, genera: [...f.genera, { genus: INDEX.speciesGenus[extinct[0]], seen: 0, species: [{ name: SPECIES[extinct[0]], sci: '', seq: extinct[0], kinds: null, off: true as const }] }] })) })) }
    expect(reconcileViolations(withExtinct, roster).length).toBeGreaterThan(0)
    // (b) familiesSeen left as the number of emitted families.
    const famsSeen: FamilyModel = { ...on, orders: on.orders.map(o => ({ ...o, familiesSeen: o.families.length })) }
    expect(reconcileViolations(famsSeen, roster).length).toBeGreaterThan(0)
    // (c) An off-list leaf missing its flag.
    const unflagged: FamilyModel = { ...on, orders: on.orders.map(o => ({ ...o, families: o.families.map(f => ({ ...f, genera: f.genera.map(g => ({ ...g, species: g.species.map(s => (s.off === true ? { name: s.name, sci: s.sci, seq: s.seq, kinds: s.kinds } : s)) })) })) })) }
    expect(strip(unflagged)).not.toEqual(pair(BASE, SAMPLED[0]).off)
  })
})
