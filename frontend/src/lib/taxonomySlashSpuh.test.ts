/// <reference types="node" />
// Slash and spuh reports (spuh-and-slash-reports, schema.md 12.2 to 12.6): the
// whole-snapshot classification sweep through the real record, the derivation
// rows, the speed rows as work counts, the hostile set, and the source rows
// that keep the module's scans and lookups in the shape its security
// declaration states (schema 8).
//
// Names in fixtures are public eBird names or invented ones; nothing here is
// from any stored backup.

import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import type { ObservationEntry } from '../types'
import { isNonCountableForm, normalizeSpeciesName } from './speciesUtils'
import type { SlashSpuhRecord } from './taxonomySlashSpuhAsset'
import {
  RECORDED_NAME_MAX, SLASHES_PER_SPECIES_MAX, SLASH_MEMBERS_MAX, UNRECOGNIZED_ENTRIES_MAX,
  buildSlashSpuhIndex, classifyRecordedName, fallbackKind, orderSlashSpuh, potentialFigure, slashBreaksAllowed,
  slashSpuhTableFor,
  type SlashSpuhIndex,
} from './taxonomySlashSpuh'
import type { SightingsView } from './sightingsView'
import { buildTaxonomyHistoryIndex, type TaxonomyHistory } from './taxonomyHistory'
import { readSource, shippedSourceFiles, stripComments } from '../test/sourceScan'

const RECORD = JSON.parse(readFileSync(new URL('../assets/ebird-slash-spuh.json', import.meta.url), 'utf8')) as SlashSpuhRecord
const SNAPSHOT = JSON.parse(readFileSync(new URL('../assets/ebird-taxonomy.json', import.meta.url), 'utf8')) as {
  byCode: Record<string, string>
  byCom: Record<string, string>
}
const HISTORY = JSON.parse(readFileSync(new URL('../assets/ebird-taxonomy-history.json', import.meta.url), 'utf8')) as TaxonomyHistory
const TABLE = slashSpuhTableFor(RECORD)

const NO_FILTER: SightingsView = { county: null, from: '', to: '' }
const SPECIES_CODES = new Set(Object.values(SNAPSHOT.byCom))
const SPECIES_NAMES = Object.entries(SNAPSHOT.byCode).filter(([c]) => SPECIES_CODES.has(c)).map(([, n]) => n)

let nextId = 9_000_000_001
function row(commonName: string, over: Partial<ObservationEntry> = {}): ObservationEntry {
  return {
    submissionId: `S${nextId++}`, commonName, scientificName: '', date: '2024-05-01', location: 'Invented Marsh',
    locationId: 'L9000001', latitude: null, longitude: null, county: 'Alpha', count: 1, breedingCode: null,
    speciesComments: '', catalogIds: [], ...over,
  }
}

const build = (rows: readonly ObservationEntry[]) => buildSlashSpuhIndex(rows, TABLE)
const keysOf = (index: SlashSpuhIndex) => [...index.entries.keys()]
const listOf = (index: SlashSpuhIndex, order?: readonly string[]) => orderSlashSpuh(index, order ?? keysOf(index))

// ── 12.2 The whole-snapshot sweep ───────────────────────────────────────────

describe('classifyRecordedName over every published name, through the real record', () => {
  const slashMembers = new Map(RECORD.slashes.map(r => [r[0], r.slice(1)]))
  const spuhs = new Set(RECORD.spuhs)
  const names = Object.values(SNAPSHOT.byCode)

  it('every record slash is a recognized slash with its members; every record spuh a recognized spuh', () => {
    for (const [name, members] of slashMembers) {
      expect(classifyRecordedName(name, TABLE), name).toEqual({ kind: 'slash', recognized: true, members })
    }
    for (const name of spuhs) {
      expect(classifyRecordedName(name, TABLE), name).toEqual({ kind: 'spuh', recognized: true, members: [] })
    }
  })

  it('every other published name classifies as nothing, and no name eBird counts classifies at all', () => {
    expect(names.length).toBeGreaterThan(15_000)
    const stray = names.filter(n => !slashMembers.has(n) && !spuhs.has(n) && classifyRecordedName(n, TABLE) !== null)
    expect(stray).toEqual([])
    const counting = names.filter(n => !isNonCountableForm(n))
    expect(counting.length).toBeGreaterThan(10_000)
    expect(counting.filter(n => classifyRecordedName(n, TABLE) !== null)).toEqual([])
  })

  it('rows a name-shape implementation fails, each named', () => {
    expect(classifyRecordedName('ground dove/Inca Dove', TABLE)?.kind).toBe('spuh')
    expect(classifyRecordedName('Blue Petrel/prion sp.', TABLE)).toEqual({ kind: 'slash', recognized: true, members: ['Blue Petrel'] })
    expect(classifyRecordedName('Canada Goose (moffitti/maxima)', TABLE)).toBeNull()
    expect(classifyRecordedName('lorikeet sp. (Musk/Rainbow/Scaly-breasted Lorikeet hybrid)', TABLE)).toBeNull()
    // One published hybrid holding "/" in its merged-view name, chosen here.
    const hybrid = names.find(n => {
      const m = normalizeSpeciesName(n)
      return m.includes(' x ') && m.includes('/')
    })
    expect(hybrid).toBeDefined()
    expect(isNonCountableForm(hybrid as string)).toBe(true)
    expect(classifyRecordedName(hybrid as string, TABLE)).toBeNull()
  })

  it('the predicate\'s symmetric difference against the unguarded name-shape rule, both directions (schema 4.3)', () => {
    const unguarded = (n: string) => {
      const m = normalizeSpeciesName(n)
      return m.includes(' sp.') ? 'spuh' : m.includes('/') ? 'slash' : null
    }
    const recordSlashShapeSpuh: string[] = []
    const recordSpuhShapeSlash: string[] = []
    const shapeOnly: string[] = []
    const recordOnly: string[] = []
    for (const n of names) {
      if (!isNonCountableForm(n)) continue
      const shape = unguarded(n)
      const got = classifyRecordedName(n, TABLE)?.kind ?? null
      if (got === shape) continue
      if (got === 'slash' && shape === 'spuh') recordSlashShapeSpuh.push(n)
      else if (got === 'spuh' && shape === 'slash') recordSpuhShapeSlash.push(n)
      else if (got === null) shapeOnly.push(n)
      else recordOnly.push(n)
    }
    expect(recordSlashShapeSpuh.sort()).toEqual([
      'Blue Petrel/prion sp.', 'Campephilus sp./Lineated Woodpecker', 'Greater Short-toed Lark/Alaudala sp.',
    ])
    expect(recordSpuhShapeSlash).toEqual(['ground dove/Inca Dove'])
    expect(recordOnly).toEqual([])
    // Every name the bare shape rule would list and the classifier does not is
    // a hybrid by its merged-view name or on the record's `neither` list, and
    // the list is not empty in either half.
    const byGuard = shapeOnly.filter(n => normalizeSpeciesName(n).includes(' x '))
    const byList = shapeOnly.filter(n => RECORD.neither.includes(n))
    expect(byGuard.length + byList.length).toBe(shapeOnly.length)
    expect(byGuard.length).toBeGreaterThan(0)
    expect(byList.sort()).toEqual([...RECORD.neither].sort())
  })

  it('the fallback on names the record does not hold (QA-04)', () => {
    expect(classifyRecordedName('Zed/Quux Warbler', TABLE)).toEqual({ kind: 'slash', recognized: false, members: [] })
    expect(classifyRecordedName('zedbird sp.', TABLE)).toEqual({ kind: 'spuh', recognized: false, members: [] })
    expect(classifyRecordedName('Zed/Quux sp.', TABLE)).toEqual({ kind: 'spuh', recognized: false, members: [] })
    expect(classifyRecordedName('Zed Quux Warbler', TABLE)).toBeNull()
    expect(classifyRecordedName('Zed Warbler x Quux/Plover Warbler', TABLE)).toBeNull()
    expect(fallbackKind('a x b/c')).toBeNull()
  })
})

// ── 12.3 Derivation rows ────────────────────────────────────────────────────

describe('buildSlashSpuhIndex and orderSlashSpuh', () => {
  it('QA-01: every count is a count of rows, never of individuals', () => {
    const rows = [
      row('Greater/Lesser Scaup', { count: 40 }), row('Greater/Lesser Scaup', { count: null }), row('Greater/Lesser Scaup', { count: 3 }),
      row('duck sp.', { count: 12 }), row('Mallard', { count: 7 }),
    ]
    const index = build(rows)
    expect(index.entries.get('Greater/Lesser Scaup')).toEqual({ slashReports: 3, spuhReports: 0, unrecognizedReports: 0 })
    expect(index.entries.get('duck sp.')).toEqual({ slashReports: 0, spuhReports: 1, unrecognizedReports: 0 })
    expect(index.entries.has('Mallard')).toBe(false)
    const list = listOf(index)
    expect(list.slashes.map(e => [e.name, e.reports])).toEqual([['Greater/Lesser Scaup', 3]])
    expect(list.spuhs.map(e => [e.name, e.reports])).toEqual([['duck sp.', 1]])
    expect(list.count).toBe(2)
    expect(potentialFigure(index, 'Greater Scaup', NO_FILTER, list.rank)).toEqual({ state: 'reports', total: 3, lines: [{ name: 'Greater/Lesser Scaup', reports: 3 }] })
  })

  it('FR-07: a three-way slash adds one to each of its three species; a spuh-part slash only to its named species', () => {
    const three = "Leach's/Townsend's/Ainley's Storm-Petrel"
    const index = build([row(three), row('Blue Petrel/prion sp.')])
    const list = listOf(index)
    for (const s of ["Leach's Storm-Petrel", "Townsend's Storm-Petrel", "Ainley's Storm-Petrel"]) {
      expect(potentialFigure(index, s, NO_FILTER, list.rank), s).toEqual({ state: 'reports', total: 1, lines: [{ name: three, reports: 1 }] })
    }
    expect(potentialFigure(index, 'Blue Petrel', NO_FILTER, list.rank)?.state).toBe('reports')
    // One reference per row, shared by every member; the genus spuh adds to no one.
    expect(index.slashRows.get(three)).toHaveLength(1)
    expect([...index.slashesOf.keys()].sort()).toEqual(["Ainley's Storm-Petrel", 'Blue Petrel', "Leach's Storm-Petrel", "Townsend's Storm-Petrel"])
  })

  it('FR-07: the storm-petrel recorded names that fold land under one entry and one line', () => {
    const index = build([
      row("Leach's/Townsend's Storm-Petrel (dark-rumped)"), row("Leach's/Townsend's Storm-Petrel (white-rumped)"),
      row("Leach's/Townsend's Storm-Petrel"),
    ])
    expect(keysOf(index)).toEqual(["Leach's/Townsend's Storm-Petrel"])
    const list = listOf(index)
    expect(potentialFigure(index, "Leach's Storm-Petrel", NO_FILTER, list.rank)).toEqual({
      state: 'reports', total: 3, lines: [{ name: "Leach's/Townsend's Storm-Petrel", reports: 3 }],
    })
  })

  it('FR-16, FR-20: grouping, and a mixed-kind merged-view name appears once, in the slash group, with both counts', () => {
    // A recognized spuh and an invented name folding onto it that the fallback
    // classes as a slash (an edited file).
    const index = build([row('ground dove/Inca Dove'), row('ground dove/Inca Dove (odd)'), row('gull sp.')])
    const list = listOf(index)
    expect(list.slashes).toEqual([{ name: 'ground dove/Inca Dove', kind: 'slash', reports: 2, unrecognizedReports: 1 }])
    expect(list.spuhs.map(e => e.name)).toEqual(['gull sp.'])
    expect(list.hasUnrecognized).toBe(true)
    // The unrecognized slash names no member, so it adds to no figure.
    expect(index.slashRows.size).toBe(0)
  })

  it('FR-17: the list follows the order it is walked in, not the alphabet', () => {
    const index = build([row('Greater/Lesser Scaup'), row('Black/Markham\'s Storm-Petrel'), row('duck sp.'), row('gull sp.')])
    const order = ['Mallard', 'Greater/Lesser Scaup', 'gull sp.', 'Zed Warbler', "Black/Markham's Storm-Petrel", 'duck sp.']
    const list = listOf(index, order)
    expect(list.slashes.map(e => e.name)).toEqual(['Greater/Lesser Scaup', "Black/Markham's Storm-Petrel"])
    expect(list.spuhs.map(e => e.name)).toEqual(['gull sp.', 'duck sp.'])
    expect([...list.rank]).toEqual([['Greater/Lesser Scaup', 0], ['gull sp.', 1], ["Black/Markham's Storm-Petrel", 2], ['duck sp.', 3]])
  })

  it('FR-28: lines by count descending, then the selector\'s order, with a tie', () => {
    const rows = [
      ...Array.from({ length: 2 }, () => row("Leach's/Townsend's/Ainley's Storm-Petrel")),
      ...Array.from({ length: 2 }, () => row("Leach's/Townsend's Storm-Petrel")),
      ...Array.from({ length: 5 }, () => row("Swinhoe's/Matsudaira's Storm-Petrel")),
    ]
    const index = build(rows)
    const order = ["Leach's/Townsend's Storm-Petrel", "Leach's/Townsend's/Ainley's Storm-Petrel"]
    const fig = potentialFigure(index, "Leach's Storm-Petrel", NO_FILTER, listOf(index, order).rank)
    expect(fig).toEqual({ state: 'reports', total: 4, lines: [
      { name: "Leach's/Townsend's Storm-Petrel", reports: 2 }, { name: "Leach's/Townsend's/Ainley's Storm-Petrel", reports: 2 },
    ] })
    const reversed = potentialFigure(index, "Leach's Storm-Petrel", NO_FILTER, listOf(index, [...order].reverse()).rank)
    expect(reversed?.state === 'reports' && reversed.lines.map(l => l.name)).toEqual([...order].reverse())
  })

  it('FR-31, FR-32: none-in-view only under a filter; null for a species no slash names', () => {
    const index = build([row('Greater/Lesser Scaup', { county: 'Alpha', date: '2023-04-01' })])
    const rank = listOf(index).rank
    expect(potentialFigure(index, 'Mallard', NO_FILTER, rank)).toBeNull()
    expect(potentialFigure(index, 'Mallard', { county: 'Beta', from: '', to: '' }, rank)).toBeNull()
    expect(potentialFigure(index, 'Greater Scaup', { county: 'Beta', from: '', to: '' }, rank)).toEqual({ state: 'none-in-view' })
    expect(potentialFigure(index, 'Greater Scaup', { county: null, from: '2024-01-01', to: '' }, rank)).toEqual({ state: 'none-in-view' })
    expect(potentialFigure(index, 'Greater Scaup', { county: 'Alpha', from: '2023-04-01', to: '2023-04-01' }, rank)?.state).toBe('reports')
  })

  it('FR-35: over every record slash, each member\'s unfiltered line equals the list entry\'s count', () => {
    const rows: ObservationEntry[] = []
    RECORD.slashes.forEach((r, i) => { for (let k = 0; k <= i % 3; k += 1) rows.push(row(r[0])) })
    const index = build(rows)
    const list = listOf(index)
    expect(list.slashes.length).toBeGreaterThan(1_000)
    const figures = new Map<string, Map<string, number>>()
    const figureFor = (s: string) => {
      let f = figures.get(s)
      if (!f) {
        const fig = potentialFigure(index, s, NO_FILTER, list.rank)
        f = new Map(fig?.state === 'reports' ? fig.lines.map(l => [l.name, l.reports]) : [])
        figures.set(s, f)
      }
      return f
    }
    let checked = 0
    for (const entry of list.slashes) {
      const members = TABLE.get(RECORD.slashes.find(r => normalizeSpeciesName(r[0]) === entry.name)?.[0] ?? '')?.members ?? []
      expect(members.length, entry.name).toBeGreaterThan(0)
      for (const m of members) {
        expect(figureFor(m).get(entry.name), `${m}: ${entry.name}`).toBe(entry.reports)
        checked += 1
      }
    }
    expect(checked).toBeGreaterThan(2_000)
  })

  it('FR-36: over every slash the history asset and the record share, the history count equals the figure\'s line', () => {
    const recordSlashes = new Set(RECORD.slashes.map(r => r[0]))
    const shared = new Set<string>()
    for (const ev of HISTORY.events) for (const s of ev.slashes) if (recordSlashes.has(s.com)) shared.add(s.com)
    expect(shared.size).toBeGreaterThan(150)
    // The measured premise: none of them folds with another record name.
    const allRecord = [...recordSlashes, ...RECORD.spuhs]
    for (const name of shared) {
      const m = normalizeSpeciesName(name)
      expect(allRecord.filter(n => normalizeSpeciesName(n) === m), name).toEqual([name])
    }
    const rows: ObservationEntry[] = []
    let k = 0
    for (const name of shared) { k += 1; for (let i = 0; i < 1 + (k % 4); i += 1) rows.push(row(name, { date: '2025-06-01' })) }
    const index = build(rows)
    const list = listOf(index)
    const history = buildTaxonomyHistoryIndex(rows, HISTORY, { codes: {} })
    let compared = 0
    for (const ev of history.events) {
      for (const s of ev.slashes) {
        const members = TABLE.get(s.com)?.members ?? []
        for (const member of members) {
          const fig = potentialFigure(index, member, NO_FILTER, list.rank)
          const line = fig?.state === 'reports' ? fig.lines.find(l => l.name === normalizeSpeciesName(s.com)) : undefined
          expect(line?.reports, `${member}: ${s.com}`).toBe(s.count)
          compared += 1
        }
      }
    }
    expect(compared).toBeGreaterThan(300)
  })

  it('the figure draws at most SLASHES_PER_SPECIES_MAX lines', () => {
    // Twenty invented record slashes all naming one species (no shipped record
    // reaches the bound; the generator's S13 holds it there).
    const record: SlashSpuhRecord = {
      v: 1, version: 'x', generated: 'x', spuhs: [], neither: [],
      slashes: Array.from({ length: 20 }, (_, i) => [`Mallard/Zed ${String(i).padStart(2, '0')} Duck`, 'Mallard', `Zed ${i} Duck`]),
    }
    const index = buildSlashSpuhIndex(record.slashes.map(r => row(r[0])), slashSpuhTableFor(record))
    const fig = potentialFigure(index, 'Mallard', NO_FILTER, orderSlashSpuh(index, [...index.entries.keys()]).rank)
    expect(fig?.state === 'reports' && fig.lines.length).toBe(SLASHES_PER_SPECIES_MAX)
  })
})

// ── 12.4 Speed, as work counts ──────────────────────────────────────────────

interface Reads { commonName: number; county: number; date: number }

function counted(names: readonly string[], reads: Reads, county = 'Alpha', date = '2024-05-01'): ObservationEntry[] {
  return names.map(name => {
    const base = row(name)
    return Object.defineProperties(base, {
      commonName: { get: () => { reads.commonName += 1; return name } },
      county: { get: () => { reads.county += 1; return county } },
      date: { get: () => { reads.date += 1; return date } },
    })
  })
}

const zeroReads = (): Reads => ({ commonName: 0, county: 0, date: 0 })

function corpus(kind: 'A' | 'D' | 'E' | 'F', n: number): string[] {
  const species = SPECIES_NAMES.slice(0, 600)
  const forms = [...RECORD.slashes.map(r => r[0]), ...RECORD.spuhs]
  return Array.from({ length: n }, (_, i) => {
    switch (kind) {
      case 'A': return i % 50 === 0 ? forms[i % forms.length] : species[i % species.length]
      case 'D': return `Zed${i}/Quux${i} Warbler`
      case 'E': return `Zed${i} Warbler`
      case 'F': return `${String(i).padStart(8, '0')}${'q'.repeat(116)} sp.`
    }
  })
}

describe('speed rows as work counts (NFR-04, QA-47)', () => {
  for (const kind of ['A', 'D', 'E', 'F'] as const) {
    it(`corpus ${kind}: the pass reads each row's name a fixed number of times, at N and 2N, and never its county or date`, () => {
      const n = 4_000
      const r1 = zeroReads()
      build(counted(corpus(kind, n), r1))
      const r2 = zeroReads()
      build(counted(corpus(kind, 2 * n), r2))
      expect(r1.commonName).toBeGreaterThanOrEqual(n)
      expect(r1.commonName).toBeLessThanOrEqual(2 * n)
      expect(r2.commonName).toBe(2 * r1.commonName)
      expect(r1.county + r1.date + r2.county + r2.date).toBe(0)
    })
  }

  it('a filter change reads county and date only on the selected species\' retained rows', () => {
    const readsFor = (others: number) => {
      const reads = zeroReads()
      const names = [...Array.from({ length: 300 }, () => 'Greater/Lesser Scaup'), ...corpus('E', others)]
      const index = build(counted(names, reads))
      const rank = listOf(index).rank
      reads.county = 0
      reads.date = 0
      reads.commonName = 0
      potentialFigure(index, 'Greater Scaup', { county: 'Alpha', from: '2024-01-01', to: '2024-12-31' }, rank)
      return reads
    }
    const a = readsFor(0)
    expect(a.county).toBe(300)
    expect(a.date).toBe(300)
    expect(a.commonName).toBe(0)
    expect(readsFor(75_000)).toEqual(a)
    expect(readsFor(149_700)).toEqual(a)
  })

  it('a species change with no filter reads no row field at all', () => {
    const reads = zeroReads()
    const index = build(counted(Array.from({ length: 500 }, () => 'Greater/Lesser Scaup'), reads))
    const rank = listOf(index).rank
    const before = { ...reads }
    expect(potentialFigure(index, 'Greater Scaup', NO_FILTER, rank)).toEqual({ state: 'reports', total: 500, lines: [{ name: 'Greater/Lesser Scaup', reports: 500 }] })
    expect(potentialFigure(index, 'Lesser Scaup', NO_FILTER, rank)?.state).toBe('reports')
    expect(reads).toEqual(before)
  })
})

// ── 12.5 The hostile set ────────────────────────────────────────────────────

const LS = '\u2028'
const RLO = '\u202e'

describe('the hostile set (schema 8.5, QA-48)', () => {
  it('prototype-member names: whole names are countable; slash and spuh shapes list as unrecognized; no prototype moves', () => {
    for (const n of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) expect(classifyRecordedName(n, TABLE), n).toBeNull()
    const index = build(['__proto__', 'constructor', '__proto__/constructor', 'hasOwnProperty sp.', 'valueOf/toString sp.'].map(n => row(n)))
    expect(keysOf(index).sort()).toEqual(['__proto__/constructor', 'hasOwnProperty sp.', 'valueOf/toString sp.'])
    const list = listOf(index)
    expect(list.slashes.map(e => e.name)).toEqual(['__proto__/constructor'])
    expect(list.spuhs.map(e => e.name).sort()).toEqual(['hasOwnProperty sp.', 'valueOf/toString sp.'])
    expect(potentialFigure(index, '__proto__', NO_FILTER, list.rank)).toBeNull()
    expect(potentialFigure(index, 'constructor', NO_FILTER, list.rank)).toBeNull()
    expect(Object.getPrototypeOf({})).toBe(Object.prototype)
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })

  it('every row its own slash-shaped or long spuh-shaped name: the cap holds and the rest is counted', () => {
    for (const kind of ['D', 'F'] as const) {
      const index = build(corpus(kind, 3_000).map(n => row(n)))
      expect(index.entries.size, kind).toBe(UNRECOGNIZED_ENTRIES_MAX)
      expect(index.omittedReports, kind).toBe(3_000 - UNRECOGNIZED_ENTRIES_MAX)
      expect(index.slashRows.size).toBe(0)
    }
    expect(build(corpus('E', 3_000).map(n => row(n))).entries.size).toBe(0)
  })

  it('2,400 distinct equal-length names of 20,005 characters holding "/" cost one length test each (capped replica first)', () => {
    const longName = (i: number) => `${String(i).padStart(5, '0')}/${'a'.repeat(19_999)}`
    // The capped replica: 24 names, timed, before the full set is walked.
    const t0 = performance.now()
    const small = build(Array.from({ length: 24 }, (_, i) => row(longName(i))))
    expect(performance.now() - t0).toBeLessThan(1_000)
    expect(small.entries.size).toBe(0)
    const reads = zeroReads()
    const names = Array.from({ length: 2_400 }, (_, i) => longName(i))
    expect(names[0].length).toBe(20_005)
    const index = build(counted(names, reads))
    expect(index.entries.size).toBe(0)
    expect(index.omittedReports).toBe(0)
    expect(reads.commonName).toBe(2_400)
  })

  it('a delimiter flood: names that are almost all "/" are capped at the guard and at the entry cap', () => {
    // Distinct 256-unit names that are nearly all delimiter, then the same at
    // 20,005 units: the first are unrecognized slashes up to the cap, the
    // second never reach a scan.
    const at = Array.from({ length: 3_000 }, (_, i) => { const p = `${i}`; return p + '/'.repeat(RECORDED_NAME_MAX - p.length) })
    const reads = zeroReads()
    const index = build(counted(at, reads))
    expect(at.every(n => n.length === RECORDED_NAME_MAX)).toBe(true)
    expect(index.entries.size).toBe(UNRECOGNIZED_ENTRIES_MAX)
    expect(index.omittedReports).toBe(3_000 - UNRECOGNIZED_ENTRIES_MAX)
    expect(reads.commonName).toBe(2 * 3_000)
    const over = build(Array.from({ length: 200 }, (_, i) => row(`${i}` + '/'.repeat(20_005 - `${i}`.length))))
    expect(over.entries.size + over.omittedReports).toBe(0)
  })

  it('the length guard\'s two sides: 256 is classified, 257 is not', () => {
    const at = 'a'.repeat(RECORDED_NAME_MAX - 6) + '/b sp.'
    expect(at.length).toBe(RECORDED_NAME_MAX)
    expect(classifyRecordedName(at, TABLE)?.kind).toBe('spuh')
    expect(classifyRecordedName('a' + at, TABLE)).toBeNull()
    // And the list walk skips a key over the guard before any lookup.
    const index = build([row(at)])
    expect(listOf(index, ['a' + at, at]).count).toBe(1)
  })

  it('"/" and " sp." alone', () => {
    expect(classifyRecordedName('/', TABLE)).toEqual({ kind: 'slash', recognized: false, members: [] })
    // " sp." trims to "sp.", which holds no " sp.": nothing.
    expect(classifyRecordedName(' sp.', TABLE)).toBeNull()
  })

  it('a recognized name in another case, with a trailing space, or with an invented parenthetical lists as unrecognized and adds to no species', () => {
    const index = build([
      row('Greater/Lesser Scaup'), row('greater/lesser scaup'), row('Greater/Lesser Scaup '), row('Greater/Lesser Scaup (odd)'),
    ])
    const list = listOf(index)
    // Trailing space and parenthetical fold onto the recognized entry (schema
    // 15, item 1); the lowercase name is its own entry.
    expect(list.slashes).toEqual([
      { name: 'Greater/Lesser Scaup', kind: 'slash', reports: 3, unrecognizedReports: 2 },
      { name: 'greater/lesser scaup', kind: 'slash', reports: 1, unrecognizedReports: 1 },
    ])
    expect(potentialFigure(index, 'Greater Scaup', NO_FILTER, list.rank)).toEqual({
      state: 'reports', total: 1, lines: [{ name: 'Greater/Lesser Scaup', reports: 1 }],
    })
  })

  it('a line separator and a right-to-left override do not throw and classify by the rule', () => {
    const index = build([row(`Greater${LS}/Lesser Scaup`), row(`gull${RLO} sp.`), row(`Mallard${LS}`)])
    expect(listOf(index).slashes.map(e => e.name)).toEqual([`Greater${LS}/Lesser Scaup`])
    expect(listOf(index).spuhs.map(e => e.name)).toEqual([`gull${RLO} sp.`])
  })

  it('this file and the module hold no literal line separator or override character', () => {
    const own = readFileSync(new URL(import.meta.url), 'utf8')
    expect(own.includes(String.fromCharCode(0x2028))).toBe(false)
    expect(own.includes(String.fromCharCode(0x202e))).toBe(false)
    const mod = stripComments(readSource('lib/taxonomySlashSpuh.ts'), false)
    // eslint-disable-next-line no-control-regex
    expect(mod.match(/[^\u0000-\u007f]/g) ?? []).toEqual([])
  })

  it('300 unrecognized names: 256 listed, the far side counted, and a later row under a listed name still counts', () => {
    const names = Array.from({ length: 300 }, (_, i) => `Zed${i}/Quux Warbler`)
    const index = build([...names.map(n => row(n)), row(names[0]), row(names[299])])
    expect(index.entries.size).toBe(UNRECOGNIZED_ENTRIES_MAX)
    expect(index.omittedReports).toBe(300 - UNRECOGNIZED_ENTRIES_MAX + 1)
    expect(index.entries.get(names[0])?.slashReports).toBe(2)
    expect(listOf(index).omittedReports).toBe(45)
    // A recognized name is never refused by the cap.
    const after = build([...names.map(n => row(n)), row('Greater/Lesser Scaup')])
    expect(after.entries.get('Greater/Lesser Scaup')?.slashReports).toBe(1)
  })

  it('a hybrid-shaped name holding "/" is nothing', () => {
    expect(build([row('Mallard x Zed/Quux Duck'), row('Zed/Quux x Mallard (hybrid)')]).entries.size).toBe(0)
  })

  it('slash breaks (security L-1): the cap\'s two sides, and the length bound at its own enforcement point', () => {
    const slashes = (n: number) => `Zed${'/Quux'.repeat(n)} Warbler`
    expect(slashBreaksAllowed(slashes(SLASH_MEMBERS_MAX - 1))).toBe(true)
    expect(slashBreaksAllowed(slashes(SLASH_MEMBERS_MAX))).toBe(false)
    expect(slashBreaksAllowed('Mallard')).toBe(true)
    expect(slashBreaksAllowed('a'.repeat(RECORDED_NAME_MAX))).toBe(true)
    expect(slashBreaksAllowed('a'.repeat(RECORDED_NAME_MAX + 1))).toBe(false)
  })
})

// ── 12.6 and schema 4.1, 8.3: source and import-graph rows ─────────────────

describe('source rows', () => {
  const mod = stripComments(readSource('lib/taxonomySlashSpuh.ts'), false)

  it('the module never splits a name on "/" (positive leg on a control)', () => {
    const SPLIT_SLASH = /\.split\(\s*(['"`])\/\1\s*\)/
    expect(SPLIT_SLASH.test("name.split('/')")).toBe(true)
    expect(SPLIT_SLASH.test(mod)).toBe(false)
  })

  it('the module indexes no object by a name: brackets hold only number literals', () => {
    const INDEXED = /[\w)\]]\s*\[(?!\s*\d|\s*\])/
    expect(INDEXED.test('table[name]')).toBe(true)
    expect(INDEXED.test('row[0]')).toBe(false)
    expect(mod.match(new RegExp(INDEXED.source, 'g')) ?? []).toEqual([])
    expect(mod).not.toMatch(/Record<string/)
  })

  it('FR-37 import graph: only Species Detail and the feature\'s own modules import the feature', () => {
    const importers = (re: RegExp) =>
      shippedSourceFiles().filter(f => re.test(stripComments(readSource(f), f.endsWith('.tsx'))))
    expect(importers(/from\s+'[^']*\/taxonomySlashSpuh(Asset|Copy)?'/)).toEqual([
      'components/SpeciesDetail.tsx', 'components/speciesDetail/SlashSpuh.tsx', 'lib/taxonomySlashSpuh.ts',
    ])
    expect(importers(/from\s+'[^']*\/sightingsView'/)).toEqual(['components/SpeciesDetail.tsx', 'lib/taxonomySlashSpuh.ts'])
  })
})
