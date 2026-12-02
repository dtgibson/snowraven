/// <reference types="node" />
// THE OPTION-OFF GOLDEN (family-tree-unseen-branches schema 13 step 1, 15.1;
// QA-03, QA-15, QA-19, QA-24, QA-45's option-off halves; testing.md v1.0.22
// and v1.0.38).
//
// Captured at the base commit, BEFORE any source edit, in a commit that touches
// no source, so a reviewer can check the "before" against the pre-feature
// implementation (a golden regenerated in the same commit as the change it
// guards proves nothing). It pins, for a fixed generated fixture and a sampled
// set of control states, exactly what 1.0.77 builds and what each view reads:
//
//   - the model, as JSON, per state;
//   - the table's projection: the family order under every sort key and each
//     open block's genus lines and species rows, in the order the table draws
//     them;
//   - the tree's projection: the drawn tree's arrays, the arrival expansion in
//     both forms, and the marks a cull mounts at sampled pitches from the
//     floor (one line per row) to full zoom, in both forms and both Names
//     states;
//   - Find's results for a table of queries in every Names state.
//
// Regenerate only with `SR_GEN_FT_OFF_GOLDEN=1` and only at a commit whose
// option-off behaviour is meant to move, never in the commit that moves it.
//
// RESAMPLED 2026-12-01, before the always-readable change (family-tree-unseen-
// branches design-spec 9) and in a commit that touches no source: the tree's
// sampled pitches were full zoom, a third of it and the whole-tree fit, and
// that change removes every pitch under one line per row, so two of the three
// would have had nothing left to pin. They are now full zoom, the floor and
// the middle between them, captured from the layout as shipped at 1.0.82,
// where it folds nothing at these pitches (asserted below while the folding
// still exists). The change that follows must leave this file's JSON as it is.
// The option-off tab must equal this file byte for byte for as long as the
// option exists. Every figure is read from the generated corpus and the
// committed asset when the test runs; nothing here is a typed-in total.

import { describe, it, expect } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { deriveFirstSightings } from './lifeLists'
import { deriveRegionIndex, type RegionRef } from './lifeListsRegion'
import { deriveScope, deriveYearColumns, type ScopeBase } from './familyTreeScope'
import {
  NO_MEDIA_CONSTRAINTS, SORT_KEYS, buildFamilyModel, sortFamilies, worldCounts,
  type FamilyModel, type MediaConstraints, type ModelInput,
} from './familyTreeModel'
import { placeSequence } from './familyTreeAsset'
import { buildFindIndex, findMatches } from './familyTreeFind'
import { genusSpecies } from './familyTreeCopy'
import {
  arrivalExpansion, assignSlots, buildDrawnTree, cullTree, edgePaths, fullExpansion, metricsFor,
  type DrawnTree, type Expansion,
} from './familyTreeLayout'
import { familyNames, genusNames, nameOf, orderNames, type NamesState } from './familyTreeNames'
import type { AlphaCodeTable } from './alphaCodes'
import { generateCorpus, readFamilyIndex, speciesNames } from '../test/familyTreeCorpus'
import { createHash } from 'node:crypto'

const GOLDEN = fileURLToPath(new URL('./familyTreeOff.golden.json', import.meta.url))
const GEN = process.env.SR_GEN_FT_OFF_GOLDEN === '1'

const INDEX = readFamilyIndex()
const SPECIES = speciesNames(INDEX)
const CODES = JSON.parse(readFileSync(new URL('../assets/ebird-alpha-codes.json', import.meta.url), 'utf8')) as AlphaCodeTable

// A small fixture, so every state's model is short enough to read.
const { obs: OBS, ml: ML } = generateCorpus(53, SPECIES, 24, 6)
const BASE: ScopeBase = { observations: OBS, mlRows: ML, firsts: deriveFirstSightings(OBS), index: deriveRegionIndex(OBS), columns: deriveYearColumns(OBS, ML) }
const BASE_NO_ML: ScopeBase = { ...BASE, mlRows: null, columns: deriveYearColumns(OBS, null) }
/** The first roster name the asset places, held as a confirmed escapee. */
const ESCAPEE = [...BASE.firsts.keys()].sort().find(n => placeSequence(INDEX, n) >= 0)!

interface State {
  readonly label: string
  readonly base: ScopeBase
  readonly region: RegionRef | null
  readonly year: number | null
  readonly media: MediaConstraints
  readonly includeEscapees: boolean
}
const STATES: State[] = [
  { label: 'default', base: BASE, region: null, year: null, media: NO_MEDIA_CONSTRAINTS, includeEscapees: false },
  { label: 'escapees on', base: BASE, region: null, year: null, media: NO_MEDIA_CONSTRAINTS, includeEscapees: true },
  { label: 'a state', base: BASE, region: BASE.index.choices.states[0].region, year: null, media: NO_MEDIA_CONSTRAINTS, includeEscapees: false },
  { label: 'a year', base: BASE, region: null, year: BASE.columns.years[1], media: NO_MEDIA_CONSTRAINTS, includeEscapees: false },
  { label: 'has photo', base: BASE, region: null, year: null, media: { photo: 'has', audio: 'any', video: 'any' }, includeEscapees: false },
  { label: 'a country, lacks audio', base: BASE, region: BASE.index.choices.countries[0].region, year: null, media: { photo: 'any', audio: 'lacks', video: 'any' }, includeEscapees: true },
  { label: 'no media export', base: BASE_NO_ML, region: null, year: null, media: { photo: 'has', audio: 'any', video: 'any' }, includeEscapees: false },
]

/** The input the tab builds for a state (FamilyTreeTab's model memo). */
function inputOf(s: State): ModelInput {
  return {
    index: INDEX, world: worldCounts(INDEX, s.base.firsts), scope: deriveScope(s.base, s.region, s.year, null), firsts: s.base.firsts,
    escapees: new Set([ESCAPEE]), includeEscapees: s.includeEscapees, media: s.media, mediaReadable: s.base.mlRows !== null,
    scopeFiltered: s.region !== null || s.year !== null, offList: false,
  }
}

/** What the table draws, in its order (FamilyTreeRollup). */
function tableOf(m: FamilyModel) {
  const sorts: Record<string, number[]> = {}
  for (const key of SORT_KEYS) sorts[key] = sortFamilies(m, INDEX, key).map(x => x.family.family)
  const blocks = m.orders.flatMap(o => o.families.map(f => ({
    family: f.family,
    genera: f.genera.map(g => ({ genus: g.genus, line: genusSpecies(g.seen), rows: g.species.map(s => [`s${s.seq}`, s.name, s.sci, s.kinds]) })),
  })))
  const unplaced = m.unplaced.map((s, i) => [`u${i}`, s.name, s.sci, s.kinds])
  return { sorts, blocks, unplaced }
}

const LEVELS = ['order', 'family', 'genus', 'species'] as const
const digest = (s: string) => createHash('sha256').update(s).digest('hex')

function setOf(e: Expansion) {
  return { orders: [...e.orders].sort((a, b) => a - b), families: [...e.families].sort((a, b) => a - b), genera: [...e.genera].sort((a, b) => a - b) }
}

function namesOfNode(tree: DrawnTree, i: number): { common: string | null; scientific: string | null } {
  const lv = tree.level[i]
  if (lv === 0) return orderNames(INDEX, tree.ref[i])
  if (lv === 1) return familyNames(INDEX, tree.ref[i])
  if (lv === 2) return genusNames(INDEX, tree.ref[i])
  const leaf = tree.leaves[i]!
  return { common: leaf.name, scientific: leaf.sci }
}

/** Per sampled cull: its counts, dots and coarsening steps as shipped at
 *  1.0.82. Zero at every sampled pitch, so the marks below are every drawn row
 *  by name and the change that removes folding has nothing here to move. */
const FOLDED: number[] = []
/** What the tree draws (FamilyTreeDiagram), at sampled boxes, zooms and Names states. */
function treeOf(m: FamilyModel) {
  const tree = buildDrawnTree(m)
  const arrays = {
    level: [...tree.level], ref: [...tree.ref], parent: [...tree.parent], end: [...tree.end], childCount: [...tree.childCount],
    posInSet: [...tree.posInSet], species: [...tree.species], seen: [...tree.seen], world: [...tree.world],
    leaves: tree.leaves.map(l => (l === null ? null : [l.name, l.sci, l.seq, l.kinds])),
  }
  const arrival = { columns: setOf(arrivalExpansion(tree, 'columns')), outline: setOf(arrivalExpansion(tree, 'outline')) }
  const culls: unknown[] = []
  const hasAlt = (i: number) => {
    const n = namesOfNode(tree, i)
    return nameOf(LEVELS[tree.level[i]], n.common, n.scientific, 'both').alt !== null
  }
  for (const box of [{ boxW: 1100, boxH: 520 }, { boxW: 560, boxH: 640 }]) {
    for (const names of ['common', 'both'] as NamesState[]) {
      const both = names === 'both'
      const metrics = metricsFor({ rem: 16, boxW: box.boxW, boxH: box.boxH, both, stillTier: false })
      for (const expName of ['arrival', 'full'] as const) {
        const exp = expName === 'arrival' ? arrivalExpansion(tree, metrics.form) : fullExpansion(tree)
        const slots = assignSlots(tree, exp, metrics.form)
        // Full zoom, the floor (one line per row) and the middle between them.
        for (const k of [metrics.kMax, (metrics.kMax + metrics.line) / 2, metrics.line]) {
          const culled = cullTree({ tree, slots, exp, k, scrollTop: 0, m: metrics, active: -1, hasAlt: both ? hasAlt : () => false })
          const paths = edgePaths(culled, metrics)
          FOLDED.push(culled.marks.filter(mk => mk.kind !== 'node').length + culled.dots.length + culled.coarsened)
          culls.push({
            box, names, exp: expName, k: Number(k.toFixed(4)), form: metrics.form, slots: slots.total,
            marks: culled.marks.map(mk => [mk.node, mk.depth, Number(mk.c.toFixed(2)), mk.two, mk.onPath]),
            truncated: culled.truncated,
            edges: { line: digest(paths.line), path: digest(paths.path) },
          })
        }
      }
    }
  }
  return { arrays, arrival, culls }
}

const QUERIES = ['goose', 'snow', 'anser', 'duck', 'ow', 'tinamou', 'passer', 'warbler', 'gull', 'a', 'canada', 'zzzz', 'REVI', 'amro']
function findOf(m: FamilyModel) {
  const idx = buildFindIndex(m, INDEX)
  const out: Record<string, unknown> = {}
  for (const names of ['common', 'scientific', 'both'] as NamesState[]) {
    for (const q of QUERIES) out[`${names}:${q}`] = findMatches(idx, q, names, CODES).map(r => [r.level, r.ref, r.unplaced, r.common, r.scientific])
  }
  return out
}

function capture() {
  return {
    fixture: { obsRows: OBS.length, mlRows: ML.length, roster: BASE.firsts.size, escapee: ESCAPEE },
    states: STATES.map(s => {
      const m = buildFamilyModel(inputOf(s))
      return {
        label: s.label,
        model: JSON.parse(JSON.stringify(m)) as unknown,
        table: tableOf(m),
        ...(s.label === 'default' ? { tree: treeOf(m), find: findOf(m) } : {}),
      }
    }),
  }
}

/** JSON with one element per line except where an array holds only
 *  primitives, which stays on one line, so the file stays readable in a diff. */
function readable(v: unknown, pad = ''): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  const inner = pad + ' '
  if (Array.isArray(v)) {
    if (v.every(x => x === null || typeof x !== 'object')) return JSON.stringify(v)
    return v.length === 0 ? '[]' : `[\n${v.map(x => inner + readable(x, inner)).join(',\n')}\n${pad}]`
  }
  const entries = Object.entries(v as Record<string, unknown>)
  return entries.length === 0 ? '{}' : `{\n${entries.map(([k, x]) => `${inner}${JSON.stringify(k)}: ${readable(x, inner)}`).join(',\n')}\n${pad}}`
}

const NOW = capture()
if (GEN) writeFileSync(GOLDEN, readable(NOW) + '\n')
const STORED = JSON.parse(readFileSync(GOLDEN, 'utf8')) as ReturnType<typeof capture>

describe('the option-off golden, captured at the base commit (QA-03)', () => {
  it('the model, the table\'s and the tree\'s projections and Find equal the golden, byte for byte', () => {
    expect(NOW.fixture).toEqual(STORED.fixture)
    for (let i = 0; i < STORED.states.length; i++) expect(NOW.states[i], STORED.states[i].label).toEqual(STORED.states[i])
    expect(JSON.stringify(NOW)).toBe(JSON.stringify(STORED))
  })
  it('is not vacuous: every state lists orders, the fixture reaches Not placed, the tree is sampled at three pitches with nothing folded, and Find both hits and misses', () => {
    expect(STORED.states.length).toBe(STATES.length)
    for (const s of STORED.states) expect((s.model as FamilyModel).orders.length, s.label).toBeGreaterThan(0)
    const def = STORED.states[0]
    expect((def.model as FamilyModel).unplaced.length).toBeGreaterThan(0)
    expect((def.model as FamilyModel).notSingleSpecies).toBeGreaterThan(0)
    // The states differ from one another, so each sampled control moved the model.
    expect(new Set(STORED.states.map(s => JSON.stringify(s.model))).size).toBe(STATES.length)
    const culls = (def as { tree: { culls: { marks: unknown[][]; k: number; form: string; exp: string }[] } }).tree.culls
    expect(culls.length).toBe(24)
    expect(new Set(culls.map(c => `${c.form} ${c.exp}`)).size).toBe(4)
    for (const c of culls) expect(c.marks.length).toBeGreaterThan(5)
    // Both forms reach two-line labels and one-line labels, and marks at every depth.
    expect(culls.some(c => c.marks.some(mk => mk[3] === true))).toBe(true)
    expect(culls.some(c => c.marks.some(mk => mk[3] === false))).toBe(true)
    expect(new Set(culls.flatMap(c => c.marks.map(mk => mk[1]))).size).toBe(4)
    // As shipped at 1.0.82 the layout folds nothing at these pitches.
    expect(FOLDED.length).toBe(24)
    expect(FOLDED.every(n => n === 0)).toBe(true)
    const find = (def as { find: Record<string, unknown[]> }).find
    expect(Object.values(find).some(r => r.length > 0)).toBe(true)
    expect(find['both:zzzz']).toEqual([])
  })
})
