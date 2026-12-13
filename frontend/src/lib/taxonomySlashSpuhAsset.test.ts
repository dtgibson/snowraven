// THE CI GUARD FOR THE COMMITTED SLASH-AND-SPUH RECORD (spuh-and-slash-reports,
// schema.md section 3; FR-09, QA-08, QA-09).
//
// The record is a bundled BUILD-TIME artifact, so it is defended at build time
// (the fail-closed generator, `scripts/lib/ebirdSlashSpuhDerive.mjs`) and here,
// at CI time, by re-deriving what it says from sources the generator did not
// use the same way. This file deliberately does NOT import the generator core:
// a checker weakened in the script cannot pass this file by itself. Its legs:
//
//   R1  the record's revision equals the snapshot's;
//   R2  the SET of names in the three lists equals the snapshot's non-counting
//       names that the app's own fallback classes, both directions;
//   R3  members rebuilt from COMMON names (the generator reads scientific
//       names) agree wherever the rebuild resolves; the unresolved set is a
//       named residue whose members each row states;
//   R4  the spuh-first shape rule agrees with the record's kind except a named
//       list in each direction;
//   R5  every history-asset slash still published under its code and name, and
//       still not counted, is a record slash;
//   R6  the real `isNonCountableForm` is true for every name;
//   R7  fold groups under the real `normalizeSpeciesName` are one kind and, for
//       slashes, one member set; no member carries a parenthetical;
//   R8  members are species names, never repeated, within the bounds;
//   R9  the committed bytes are inside the shipped budgets;
//   R10 the Cornell file, where it is on disk: category and members re-derived
//       from `sci_name` by a second implementation written here.
//
// Every figure is read from the committed assets when the test runs; only the
// named residues are typed, and the counts beside them are floors so a reader
// that matched nothing fails.

/// <reference types="node" />
import { describe, expect, it, vi } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { isNonCountableForm, normalizeSpeciesName } from './speciesUtils'
import {
  RECORDED_NAME_MAX, SLASHES_PER_SPECIES_MAX, SLASH_MEMBERS_MAX, fallbackKind, slashBreaksAllowed,
} from './taxonomySlashSpuh'
import { loadSlashSpuh, _resetSlashSpuhForTests, type SlashSpuhRecord } from './taxonomySlashSpuhAsset'

// The loader's one structural check, driven through its real dynamic import.
// This file reads the committed record with readFileSync, never through the
// import, so the mock reaches only the loader rows at the bottom.
const loaded = vi.hoisted(() => ({ current: null as unknown, reads: 0 }))
vi.mock('../assets/ebird-slash-spuh.json', () => ({
  get default() { loaded.reads += 1; return loaded.current },
}))

interface Snapshot {
  version: string
  byCode: Record<string, string>
  byCom: Record<string, string>
  reportAs: Record<string, string>
}
interface HistoryAsset {
  inputs: string[]
  events: { slashes?: { code: string; com: string }[] }[]
}

const RAW = readFileSync(new URL('../assets/ebird-slash-spuh.json', import.meta.url), 'utf8')
const RECORD = JSON.parse(RAW) as SlashSpuhRecord
const SNAPSHOT = JSON.parse(readFileSync(new URL('../assets/ebird-taxonomy.json', import.meta.url), 'utf8')) as Snapshot
const HISTORY = JSON.parse(readFileSync(new URL('../assets/ebird-taxonomy-history.json', import.meta.url), 'utf8')) as HistoryAsset

/** The budgets of NFR-05 (schema 1.4), stated as the generator's S15 states
 *  them; they are limits, not figures of the asset. */
const RAW_MAX_BYTES = 131_072
const GZIP_MAX_BYTES = 32_768
/** The generator's S4 ceiling on a slash's members, as the app declares it
 *  (the generator test compares the two declarations). */
const MEMBERS_MAX = SLASH_MEMBERS_MAX

// `byCom` is keyed on the lowercased name, so a species' spelling is read
// from `byCode` under a code `byCom` names.
const SPECIES_CODES = new Set(Object.values(SNAPSHOT.byCom))
const SPECIES_NAMES = new Set(Object.entries(SNAPSHOT.byCode).filter(([code]) => SPECIES_CODES.has(code)).map(([, name]) => name))
const counts = (code: string) => SPECIES_CODES.has(code) || Object.prototype.hasOwnProperty.call(SNAPSHOT.reportAs, code)

const slashNames = RECORD.slashes.map(r => r[0])
const membersOf = new Map(RECORD.slashes.map(r => [r[0], r.slice(1)]))
const allNames = [...slashNames, ...RECORD.spuhs, ...RECORD.neither]
const kindOf = new Map<string, 'slash' | 'spuh' | 'neither'>([
  ...slashNames.map(n => [n, 'slash'] as const),
  ...RECORD.spuhs.map(n => [n, 'spuh'] as const),
  ...RECORD.neither.map(n => [n, 'neither'] as const),
])

const sorted = (xs: Iterable<string>) => [...xs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))

describe('the committed record', () => {
  it('R1: carries the snapshot\'s revision', () => {
    expect(RECORD.v).toBe(1)
    expect(RECORD.version).toBe(SNAPSHOT.version)
    expect(RECORD.generated).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('R2: its names are exactly the snapshot\'s non-counting names the app\'s fallback classes', () => {
    const expected = new Set<string>()
    for (const [code, name] of Object.entries(SNAPSHOT.byCode)) {
      if (counts(code)) continue
      if (fallbackKind(normalizeSpeciesName(name)) !== null) expected.add(name)
    }
    const actual = new Set(allNames)
    expect(actual.size).toBe(allNames.length)
    expect(sorted([...expected].filter(n => !actual.has(n)))).toEqual([])
    expect(sorted([...actual].filter(n => !expected.has(n)))).toEqual([])
    expect(expected.size).toBeGreaterThan(1_500)
  })

  it('R3: members rebuilt from common names agree wherever the rebuild resolves', () => {
    const resolved: string[] = []
    const unresolved: string[] = []
    for (const name of slashNames) {
      const rebuilt = rebuildFromCommonName(name)
      if (rebuilt === null) { unresolved.push(name); continue }
      expect(rebuilt, name).toEqual(membersOf.get(name))
      resolved.push(name)
    }
    expect(resolved.length).toBeGreaterThan(1_000)
    // The residue, each with the members the record gives it, so a change to
    // any of them is a red row and not a silent pass.
    expect(Object.fromEntries(sorted(unresolved).map(n => [n, membersOf.get(n)]))).toEqual({
      'Blue Petrel/prion sp.': ['Blue Petrel'],
      'Campephilus sp./Lineated Woodpecker': ['Lineated Woodpecker'],
      'Greater Short-toed Lark/Alaudala sp.': ['Greater Short-toed Lark'],
      'Herring complex/Lesser Black-backed Gull': [
        'American Herring Gull', 'Vega Gull', 'Mongolian Gull', 'European Herring Gull', 'Lesser Black-backed Gull',
      ],
      'Pale-legged/Sakhalin Leaf Warbler': ['Pale-legged Leaf Warbler', 'Sakhalin Leaf Warbler'],
      'Sunda/Sahul Brush Cuckoo': ['Sunda Brush Cuckoo', 'Sahul Brush Cuckoo'],
    })
  })

  it('R3: two slashes whose first part prefixes the second still rebuild to the record\'s members', () => {
    // The schema's measurement left these two in its residue; this rebuild
    // resolves them, and it agrees with the record on both.
    expect(rebuildFromCommonName('Gray/Gray-lined Hawk')).toEqual(['Gray Hawk', 'Gray-lined Hawk'])
    expect(membersOf.get('Gray/Gray-lined Hawk')).toEqual(['Gray Hawk', 'Gray-lined Hawk'])
    expect(rebuildFromCommonName('Red/Red-necked Phalarope')).toEqual(['Red Phalarope', 'Red-necked Phalarope'])
    expect(membersOf.get('Red/Red-necked Phalarope')).toEqual(['Red Phalarope', 'Red-necked Phalarope'])
  })

  it('R4: the spuh-first shape rule agrees with the record\'s kind except a named list each way', () => {
    const slashButShapeSpuh: string[] = []
    const spuhButShapeSlash: string[] = []
    let agree = 0
    for (const name of [...slashNames, ...RECORD.spuhs]) {
      const shape = fallbackKind(normalizeSpeciesName(name))
      const kind = kindOf.get(name)
      expect(shape, name).not.toBeNull()
      if (shape === kind) agree += 1
      else if (kind === 'slash') slashButShapeSpuh.push(name)
      else spuhButShapeSlash.push(name)
    }
    expect(sorted(slashButShapeSpuh)).toEqual([
      'Blue Petrel/prion sp.', 'Campephilus sp./Lineated Woodpecker', 'Greater Short-toed Lark/Alaudala sp.',
    ])
    expect(spuhButShapeSlash).toEqual(['ground dove/Inca Dove'])
    expect(agree).toBe(slashNames.length + RECORD.spuhs.length - 4)
  })

  it('R5: every history slash still published under its code and name, and not counted, is a record slash', () => {
    const recordSlashes = new Set(slashNames)
    const checked = new Set<string>()
    for (const ev of HISTORY.events) {
      for (const s of ev.slashes ?? []) {
        if (SNAPSHOT.byCode[s.code] !== s.com || counts(s.code)) continue
        checked.add(s.com)
        expect(recordSlashes.has(s.com), s.com).toBe(true)
      }
    }
    expect(checked.size).toBeGreaterThan(150)
  })

  it('R6: the real isNonCountableForm is true for every name', () => {
    expect(allNames.filter(n => !isNonCountableForm(n))).toEqual([])
  })

  it('R7: fold groups are one kind, slash groups one member set; no member carries a parenthetical', () => {
    // Over slashes and spuhs: a `neither` name is answered by the table before
    // any fold, so `lorikeet sp.` may share its merged-view name with the
    // published hybrid on that list (schema 15, item 2).
    const groups = new Map<string, string[]>()
    for (const name of [...slashNames, ...RECORD.spuhs]) {
      const m = normalizeSpeciesName(name)
      const g = groups.get(m)
      if (g) g.push(name)
      else groups.set(m, [name])
    }
    const folds = [...groups.values()].filter(g => g.length > 1)
    expect(folds.length).toBeGreaterThan(0)
    for (const g of folds) {
      expect(new Set(g.map(n => kindOf.get(n))).size, g.join(' | ')).toBe(1)
      if (kindOf.get(g[0]) === 'slash') {
        expect(new Set(g.map(n => JSON.stringify(membersOf.get(n)))).size, g.join(' | ')).toBe(1)
      }
    }
    for (const row of RECORD.slashes) for (const member of row.slice(1)) {
      expect(member.trimEnd().endsWith(')'), member).toBe(false)
    }
  })

  it('R8: members are species names, never repeated, within the bounds', () => {
    const perSpecies = new Map<string, number>()
    const oneMember: string[] = []
    for (const row of RECORD.slashes) {
      const members = row.slice(1)
      expect(members.length, row[0]).toBeGreaterThanOrEqual(1)
      expect(members.length, row[0]).toBeLessThanOrEqual(MEMBERS_MAX)
      if (members.length === 1) oneMember.push(row[0])
      expect(new Set(members).size, row[0]).toBe(members.length)
      for (const m of members) {
        expect(SPECIES_NAMES.has(m), `${row[0]}: ${m}`).toBe(true)
        expect(SNAPSHOT.byCode[SNAPSHOT.byCom[m.toLowerCase()]], m).toBe(m)
        perSpecies.set(m, (perSpecies.get(m) ?? 0) + 1)
      }
    }
    // Only the three spuh-part slashes have one member.
    expect(sorted(oneMember)).toEqual([
      'Blue Petrel/prion sp.', 'Campephilus sp./Lineated Woodpecker', 'Greater Short-toed Lark/Alaudala sp.',
    ])
    expect(Math.max(...perSpecies.values())).toBeLessThanOrEqual(SLASHES_PER_SPECIES_MAX)
    // Names: no repeat across lists, each at most half the runtime guard.
    expect(new Set(allNames).size).toBe(allNames.length)
    expect(Math.max(...allNames.map(n => n.length)) * 2).toBeLessThanOrEqual(RECORDED_NAME_MAX)
    // Every record name keeps its slash breaks: the most slashes any holds
    // (3 today) is inside the cap `slashBreaksAllowed` applies (security L-1).
    const slashCount = (n: string) => n.length - n.replaceAll('/', '').length
    expect(Math.max(...allNames.map(slashCount))).toBeLessThanOrEqual(SLASH_MEMBERS_MAX - 1)
    expect(allNames.filter(n => !slashBreaksAllowed(n))).toEqual([])
  })

  it('R8: the lists are in code-unit order', () => {
    expect(slashNames).toEqual(sorted(slashNames))
    expect(RECORD.spuhs).toEqual(sorted(RECORD.spuhs))
    expect(RECORD.neither).toEqual(sorted(RECORD.neither))
  })

  it('R9: the committed bytes are inside the shipped budgets', () => {
    const raw = Buffer.byteLength(RAW, 'utf8')
    const gz = gzipSync(Buffer.from(RAW, 'utf8'), { level: 9 }).length
    expect(raw).toBeLessThanOrEqual(RAW_MAX_BYTES)
    expect(gz).toBeLessThanOrEqual(GZIP_MAX_BYTES)
    expect(raw).toBeGreaterThan(gz)
  })
})

/**
 * R3's rebuild, from common names only. Split the merged-view name on "/"; a
 * part that is a species name stands; a bare part borrows the last part's
 * trailing words, or the first part's leading words, and is accepted only when
 * exactly one species name results across every way of borrowing.
 */
function rebuildFromCommonName(name: string): string[] | null {
  const parts = normalizeSpeciesName(name).split('/').map(p => p.trim())
  const firstWords = parts[0].split(' ')
  const lastWords = parts[parts.length - 1].split(' ')
  const out: string[] = []
  for (const part of parts) {
    if (SPECIES_NAMES.has(part)) { out.push(part); continue }
    const found = new Set<string>()
    for (let k = 1; k < lastWords.length; k += 1) {
      const c = `${part} ${lastWords.slice(lastWords.length - k).join(' ')}`
      if (SPECIES_NAMES.has(c)) found.add(c)
    }
    for (let k = 1; k < firstWords.length; k += 1) {
      const c = `${firstWords.slice(0, k).join(' ')} ${part}`
      if (SPECIES_NAMES.has(c)) found.add(c)
    }
    if (found.size !== 1) return null
    out.push([...found][0])
  }
  return out
}

// ── R10: the Cornell file, on this Mac only ─────────────────────────────────

const CORNELL_NAME = [...HISTORY.inputs].filter(n => /^ebird-taxonomy-v\d{4}\.csv$/.test(n)).sort().pop() ?? ''
const CORNELL_URL = new URL(`../../../scripts/taxonomy-history-input/${CORNELL_NAME}`, import.meta.url)
const HAVE_CORNELL = CORNELL_NAME !== '' && existsSync(CORNELL_URL)

/** A minimal RFC 4180 reader, written here so R10 shares no parser with any
 *  generator. */
function readCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 1 } else quoted = false
      } else field += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(field); field = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1
      row.push(field); field = ''
      if (row.length > 1 || row[0] !== '') rows.push(row)
      row = []
    } else field += ch
  }
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row) }
  return rows
}

describe.skipIf(!HAVE_CORNELL)('R10: the Cornell file re-derives the record', () => {
  const rows = HAVE_CORNELL ? readCsv(readFileSync(CORNELL_URL, 'utf8')) : []
  const head = rows[0] ?? []
  const col = (name: string) => head.indexOf(name)
  const taxa = rows.slice(1).map(r => ({
    category: r[col('category')], code: r[col('species_code')], com: r[col('primary_com_name')],
    sci: r[col('sci_name')], reportAs: r[col('report_as')],
  }))
  const categoryOf = new Map(taxa.map(t => [t.code, t.category]))
  const speciesBySci = new Map(taxa.filter(t => t.category === 'species').map(t => [t.sci, t.com]))
  const countsHere = (t: (typeof taxa)[number]) => t.category === 'species' || categoryOf.get(t.reportAs) === 'species'

  it('the file is the snapshot\'s revision: every code and name equal', () => {
    expect(taxa.length).toBeGreaterThan(15_000)
    expect(sorted(taxa.map(t => t.code))).toEqual(sorted(Object.keys(SNAPSHOT.byCode)))
    for (const t of taxa) expect(SNAPSHOT.byCode[t.code], t.code).toBe(t.com)
  })

  it('every name is in the list its category and countability put it in', () => {
    const want = { slash: new Set<string>(), spuh: new Set<string>(), neither: new Set<string>() }
    for (const t of taxa) {
      if (countsHere(t)) continue
      if (t.category === 'slash') want.slash.add(t.com)
      else if (t.category === 'spuh') want.spuh.add(t.com)
      else if (fallbackKind(normalizeSpeciesName(t.com)) !== null) want.neither.add(t.com)
    }
    expect(sorted(want.slash)).toEqual(slashNames)
    expect(sorted(want.spuh)).toEqual(RECORD.spuhs)
    expect(sorted(want.neither)).toEqual(RECORD.neither)
  })

  it('every slash\'s members re-derive from its scientific name', () => {
    // A second reading of `sci_name`: drop a trailing qualifier, drop a
    // "Genus sp." part, carry the genus to a bare epithet, and read a
    // three-word part as its binomial; a member is the species whose
    // scientific name that gives.
    const differ: string[] = []
    for (const t of taxa) {
      if (t.category !== 'slash' || countsHere(t)) continue
      const sci = t.sci.replace(/\s*\([^()]*\)\s*$/, '')
      let genus = ''
      const members: string[] = []
      for (const raw of sci.split('/')) {
        const words = raw.trim().split(/\s+/)
        if (words.length === 2 && words[1] === 'sp.') { genus = words[0]; continue }
        let binomial: string
        if (words.length === 1) binomial = `${genus} ${words[0]}`
        else { genus = words[0]; binomial = `${words[0]} ${words[1]}` }
        const com = speciesBySci.get(binomial)
        if (com !== undefined) members.push(com)
        else { members.push(`?${binomial}`) }
      }
      if (JSON.stringify(members) !== JSON.stringify(membersOf.get(t.com))) differ.push(`${t.com}: ${members.join(', ')}`)
    }
    expect(differ).toEqual([])
  })
})

// ── The loader ──────────────────────────────────────────────────────────────

describe('loadSlashSpuh', () => {
  it('resolves the record, once per session', async () => {
    _resetSlashSpuhForTests()
    loaded.current = { v: 1, version: '2029', generated: '2026-12-01', slashes: [['A/B Duck', 'A Duck', 'B Duck']], spuhs: ['duck sp.'], neither: [] }
    loaded.reads = 0
    const a = await loadSlashSpuh()
    const b = await loadSlashSpuh()
    expect(a).toBe(b)
    expect(a?.spuhs).toEqual(['duck sp.'])
    expect(loaded.reads).toBe(1)
  })

  it('resolves null, and stays null, for a body that is not the v1 shape', async () => {
    for (const body of [null, 'text', { v: 2, slashes: [], spuhs: [], neither: [] }, { v: 1, slashes: [], spuhs: [] }, { v: 1, slashes: {}, spuhs: [], neither: [] }]) {
      _resetSlashSpuhForTests()
      loaded.current = body
      expect(await loadSlashSpuh()).toBeNull()
      loaded.current = { v: 1, version: '2029', generated: '2026-12-01', slashes: [], spuhs: [], neither: [] }
      expect(await loadSlashSpuh()).toBeNull()
    }
  })
})
