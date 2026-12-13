// Slash and spuh reports on Species Detail (spuh-and-slash-reports, schema.md
// sections 4 and 6). Pure functions: no React, no I/O, no module-level cache
// keyed on user content. Every table keyed on a name is a `Map`; no object is
// indexed by a recorded name anywhere in this module (a source row in
// `taxonomySlashSpuh.test.ts` holds that with comments stripped).
//
// WHAT DECIDES A NAME. eBird's category, read from the bundled record
// (`ebird-slash-spuh.json`, loaded through `taxonomySlashSpuhAsset.ts`), for
// every name eBird publishes; the name's shape only for a name it does not
// (an older revision's, or an invented one), and then only behind a hybrid
// guard. Countability is asked of `isNonCountableForm` alone (FR-03), with the
// raw recorded name. Members are never derived from a recorded name at run
// time: they come from the record, so an unrecognized name has none (FR-06).
//
// SCAN DECLARATION (schema 8.1). Three reads over user-file text live here:
//   - the row pass (`buildSlashSpuhIndex`), over `o.commonName`: one loop; per
//     row a length test first, then `isNonCountableForm` (two `Set.has`, an
//     `endsWith`, an `includes` and one normalize), one `Map.get`, one
//     normalize, at most two `includes`, at most two `Map` operations on the
//     merged-view name and, for a recognized slash, one `Map.get` and one push;
//   - the list walk (`orderSlashSpuh`), over the page's keys: a length test,
//     then one `Map.get` per key;
//   - the figure pass (`potentialFigure`), over one species' retained rows: per
//     row `inSightingsView` (one string equality, two string comparisons);
//   - the slash-break test (`slashBreaksAllowed`), over one listed or breakdown
//     name at render: a length test, then one forward `charCodeAt` loop that
//     stops at the first slash past its cap (added at the security review's
//     L-1; declared in schema 8.1).
// Each step is linear in the name's length, and no name longer than
// RECORDED_NAME_MAX reaches any of them: the length test runs before any other
// read of the name, so every `Map` here holds keys of at most 256 characters,
// far inside the 16,383-character limit below which V8 hashes a string by its
// content (`.claude/rules/security.md`, v1.0.74). No regular expression is
// applied to user text, no loop is driven by a number read from the file, and
// no date arithmetic is done.
//
// ALLOCATIONS SIZED FROM THE FILE, AND THEIR SECOND BOUND (schema 8.2).
// `entries` grows with distinct merged-view names: a RECOGNIZED entry needs a
// key of the bundled record, so at most its merged-view names (a figure of the
// bundled data, a bound here only because admission is a lookup in the record;
// do not loosen that lookup into a shape test), and UNRECOGNIZED entries stop
// at UNRECOGNIZED_ENTRIES_MAX, past which only an integer grows. `slashRows`
// holds one reference per recognized slash row with no multiplier, shared by
// every member. `slashesOf` holds record strings only.

import type { ObservationEntry } from '../types'
import type { SlashSpuhRecord } from './taxonomySlashSpuhAsset'
import { isNonCountableForm, normalizeSpeciesName } from './speciesUtils'
import { inSightingsView, isViewFiltered, type SightingsView } from './sightingsView'

/** The runtime guard on a recorded name's length, in UTF-16 code units. The
 *  record's own names are at most half of it (the generator's S12). */
export const RECORDED_NAME_MAX = 256

/** Most unrecognized entries the list holds; past it, reports are counted in
 *  `omittedReports` and not listed. */
export const UNRECOGNIZED_ENTRIES_MAX = 256

/** Most breakdown lines the figure draws: the generator's S13 bound on how many
 *  slashes one species belongs to, declared again here because app code cannot
 *  import a build script; `taxonomySlashSpuhGenerator.test.ts` compares the two
 *  declarations. */
export const SLASHES_PER_SPECIES_MAX = 16

/** Most members one slash may name: the generator's S4 bound, declared again
 *  here for the same reason; `taxonomySlashSpuhGenerator.test.ts` compares the
 *  two declarations. */
export const SLASH_MEMBERS_MAX = 8

const SLASH = 0x2f

/**
 * Whether a name is drawn with a line-break opportunity after each "/"
 * (`<BirdName breakAfterSlash>`). PER-NODE COST: BirdName draws one `<wbr>`
 * element per slash, so the break is given only to a name holding at most
 * SLASH_MEMBERS_MAX - 1 slashes, the most a slash of SLASH_MEMBERS_MAX members
 * can hold (the record's names hold at most 3; `taxonomySlashSpuhAsset.test.ts`
 * reads that from the record and holds it under this cap). Every name the
 * record holds therefore keeps its breaks, while an unrecognized name built of
 * slashes draws none. Measured in the built app, both engines, on the 2,037-row
 * panel whose 256 unrecognized names are 255 or 256 slashes each: 81,739
 * elements (66,441 of them <wbr>) without the cap, 16,458 (1,160) with it
 * (security L-1; `website/tools/verify/verify-slash-spuh.mjs`, leg 5).
 * Such a name still wraps, through its row's `overflow-wrap: anywhere`.
 *
 * Bounded at its own enforcement point: a name longer than RECORDED_NAME_MAX
 * (which never reaches a panel row) gets no breaks without being read, and the
 * loop stops at the first slash past the cap, so it reads at most
 * RECORDED_NAME_MAX code units.
 */
export function slashBreaksAllowed(name: string): boolean {
  if (name.length > RECORDED_NAME_MAX) return false
  let slashes = 0
  for (let i = 0; i < name.length; i += 1) {
    if (name.charCodeAt(i) === SLASH) {
      slashes += 1
      if (slashes > SLASH_MEMBERS_MAX - 1) return false
    }
  }
  return true
}

export type FormKind = 'slash' | 'spuh'

export interface Classified {
  kind: FormKind
  recognized: boolean
  members: readonly string[]
}

export interface RecordEntry {
  kind: FormKind | 'neither'
  members: readonly string[]
}

export type SlashSpuhTable = ReadonlyMap<string, RecordEntry>

const NO_MEMBERS: readonly string[] = Object.freeze([])

const tables = new WeakMap<SlashSpuhRecord, SlashSpuhTable>()

/** The record as one lookup table, built once per record object. The WeakMap
 *  is keyed on bundled data, so it holds nothing of the user's. */
export function slashSpuhTableFor(record: SlashSpuhRecord): SlashSpuhTable {
  const hit = tables.get(record)
  if (hit) return hit
  const table = new Map<string, RecordEntry>()
  for (const row of record.slashes) {
    if (row.length < 1) continue
    table.set(row[0], { kind: 'slash', members: Object.freeze(row.slice(1)) })
  }
  for (const name of record.spuhs) table.set(name, { kind: 'spuh', members: NO_MEMBERS })
  for (const name of record.neither) table.set(name, { kind: 'neither', members: NO_MEMBERS })
  tables.set(record, table)
  return table
}

/**
 * The guarded name-shape fallback, on a MERGED-VIEW name: " x " is neither (a
 * hybrid), then " sp." is a spuh, then "/" is a slash, else neither. Spuh
 * first, because 45 published names hold both and eBird's category agrees with
 * spuh-first on 1,789 of 1,793 (schema 4.1). The generator carries a twin of
 * this function, locked to it over every published name.
 */
export function fallbackKind(merged: string): FormKind | null {
  if (merged.includes(' x ')) return null
  if (merged.includes(' sp.')) return 'spuh'
  if (merged.includes('/')) return 'slash'
  return null
}

/** One recorded name's classification (schema 4.1), or `null` for a name that
 *  is not a slash or spuh report. */
export function classifyRecordedName(name: string, table: SlashSpuhTable): Classified | null {
  if (name.length > RECORDED_NAME_MAX) return null
  if (!isNonCountableForm(name)) return null
  const entry = table.get(name)
  if (entry !== undefined) {
    if (entry.kind === 'neither') return null
    return { kind: entry.kind, recognized: true, members: entry.members }
  }
  const kind = fallbackKind(normalizeSpeciesName(name))
  return kind === null ? null : { kind, recognized: false, members: NO_MEMBERS }
}

// ── The one row pass ─────────────────────────────────────────────────────────

export interface EntryTally {
  slashReports: number
  spuhReports: number
  unrecognizedReports: number
}

export interface SlashSpuhIndex {
  /** merged-view name -> tallies over the whole backup */
  readonly entries: ReadonlyMap<string, EntryTally>
  /** merged-view slash name -> its RECOGNIZED rows, by reference, in file order */
  readonly slashRows: ReadonlyMap<string, readonly ObservationEntry[]>
  /** member species common name -> the merged-view slash names it is a member of, first-seen order */
  readonly slashesOf: ReadonlyMap<string, readonly string[]>
  /** reports under unrecognized names past the entry cap, or 0 */
  readonly omittedReports: number
}

/**
 * One pass over the whole backup (FR-18: it takes no filter, toggle or
 * selection). Spuh rows are never retained, which is what "the figure counts
 * slashes only" means structurally.
 */
export function buildSlashSpuhIndex(observations: readonly ObservationEntry[], table: SlashSpuhTable): SlashSpuhIndex {
  const entries = new Map<string, EntryTally>()
  const slashRows = new Map<string, ObservationEntry[]>()
  const slashesOf = new Map<string, string[]>()
  let unrecognizedEntries = 0
  let omittedReports = 0
  for (const o of observations) {
    const c = classifyRecordedName(o.commonName, table)
    if (c === null) continue
    const m = normalizeSpeciesName(o.commonName)
    let tally = entries.get(m)
    if (tally === undefined) {
      if (!c.recognized) {
        if (unrecognizedEntries >= UNRECOGNIZED_ENTRIES_MAX) {
          omittedReports += 1
          continue
        }
        unrecognizedEntries += 1
      }
      tally = { slashReports: 0, spuhReports: 0, unrecognizedReports: 0 }
      entries.set(m, tally)
    }
    if (c.kind === 'slash') tally.slashReports += 1
    else tally.spuhReports += 1
    if (!c.recognized) tally.unrecognizedReports += 1
    if (c.kind === 'slash' && c.recognized) {
      let rows = slashRows.get(m)
      if (rows === undefined) {
        rows = []
        slashRows.set(m, rows)
        for (const member of c.members) {
          const list = slashesOf.get(member)
          if (list === undefined) slashesOf.set(member, [m])
          else list.push(m)
        }
      }
      rows.push(o)
    }
  }
  return { entries, slashRows, slashesOf, omittedReports }
}

// ── The list ─────────────────────────────────────────────────────────────────

export interface ListEntry {
  name: string
  kind: FormKind
  /** slash plus spuh reports under this merged-view name (FR-18) */
  reports: number
  unrecognizedReports: number
}

export interface SlashSpuhList {
  readonly slashes: readonly ListEntry[]
  readonly spuhs: readonly ListEntry[]
  /** slashes.length + spuhs.length: the chip (FR-14) */
  readonly count: number
  /** FR-19's statement */
  readonly hasUnrecognized: boolean
  readonly omittedReports: number
  /** entry name -> position in the selector's order */
  readonly rank: ReadonlyMap<string, number>
}

/**
 * The panel's list, by walking the page's own selector order once (FR-17 by
 * construction, with no second comparator). An entry sits in the slash group
 * when any of its reports is a slash, else in the spuh group (FR-16, FR-20).
 */
export function orderSlashSpuh(index: SlashSpuhIndex, selectorOrder: readonly string[]): SlashSpuhList {
  const slashes: ListEntry[] = []
  const spuhs: ListEntry[] = []
  const rank = new Map<string, number>()
  let hasUnrecognized = false
  for (const key of selectorOrder) {
    if (key.length > RECORDED_NAME_MAX) continue
    const tally = index.entries.get(key)
    if (tally === undefined || rank.has(key)) continue
    rank.set(key, rank.size)
    const kind: FormKind = tally.slashReports > 0 ? 'slash' : 'spuh'
    const entry: ListEntry = {
      name: key,
      kind,
      reports: tally.slashReports + tally.spuhReports,
      unrecognizedReports: tally.unrecognizedReports,
    }
    if (tally.unrecognizedReports > 0) hasUnrecognized = true
    if (kind === 'slash') slashes.push(entry)
    else spuhs.push(entry)
  }
  return {
    slashes,
    spuhs,
    count: slashes.length + spuhs.length,
    hasUnrecognized,
    omittedReports: index.omittedReports,
    rank,
  }
}

// ── The figure ───────────────────────────────────────────────────────────────

export type PotentialFigure =
  | { state: 'reports'; total: number; lines: readonly { name: string; reports: number }[] }
  | { state: 'none-in-view' }

/**
 * Potential Slash Reports for one species (FR-26 to FR-35): reports entered as
 * a recognized slash naming it, under the page's own county and date filter,
 * through the same predicate as the Sightings card. `null` when no slash in the
 * backup names the species (nothing is drawn, FR-32). With no filter, each
 * line's count is its row list's length and no row is visited.
 */
export function potentialFigure(
  index: SlashSpuhIndex,
  species: string,
  view: SightingsView,
  rank: ReadonlyMap<string, number>,
): PotentialFigure | null {
  const names = index.slashesOf.get(species)
  if (names === undefined) return null
  const filtered = isViewFiltered(view)
  const lines: { name: string; reports: number }[] = []
  for (const name of names) {
    const rows = index.slashRows.get(name)
    if (rows === undefined) continue
    let reports = 0
    if (!filtered) reports = rows.length
    else for (const o of rows) if (inSightingsView(o, view)) reports += 1
    if (reports > 0) lines.push({ name, reports })
  }
  if (lines.length === 0) return { state: 'none-in-view' }
  const rankOf = (name: string): number => rank.get(name) ?? Number.MAX_SAFE_INTEGER
  lines.sort((a, b) => b.reports - a.reports || rankOf(a.name) - rankOf(b.name))
  if (lines.length > SLASHES_PER_SPECIES_MAX) lines.length = SLASHES_PER_SPECIES_MAX
  let total = 0
  for (const line of lines) total += line.reports
  return { state: 'reports', total, lines }
}
