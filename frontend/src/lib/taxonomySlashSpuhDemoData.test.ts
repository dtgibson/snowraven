// The demo dataset's slash and spuh reports (spuh-and-slash-reports, decision
// D-08; PRD QA-37 as amended), read through the app's OWN parser, statistics
// and slash-and-spuh pass rather than described. `buildDemoData()` is the
// generator's pure core (website/tools/gen-demo-data.mjs); `slashSpuh: false`
// is the dataset with the new rows removed, which is how QA-37 judges which
// demo figures they move.
//
// What the rows may move, and what holds each half:
//   * Nothing at the app's defaults: every countable figure (Statistics,
//     Calendar, Life Lists, Family Tree, Multimedia, the Species Detail
//     selector) reads through `isNonCountableForm`, so the rows are
//     invisible there; the Statistics and Hotspot Reports figures below are
//     compared whole, before against after.
//   * Only the figures that read raw names: Map Explorer's per-place and
//     footer species counts, the Checklists tab's per-checklist counts, and
//     every figure behind Count all forms or Show all forms. The rows sit at
//     one place, the one Map Explorer lists last, so one place's line moves
//     and no place changes position; the expected moves are asserted here so
//     a placement change that widens them goes red.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import {
  buildDemoData, FRAMED_LOCATION_ID, SLASH_SPUH_LOCATION, SLASH_SPUH_ROWS,
} from '../../../website/tools/gen-demo-data.mjs'
import type { ObservationEntry } from '../types'
import { parseEbirdObservations, streamCsvRows } from './parseEbirdObservations'
import {
  computeChecklists, computeLifeList, computeQuality, computeTopSpecies, computeTotals, filterObservations,
} from './birdingStats'
import { buildLocationIndex, rankLocations, speciesTotals } from './hotspotReports'
import { isNonCountableForm, normalizeSpeciesName } from './speciesUtils'
import { buildSlashSpuhIndex, classifyRecordedName, potentialFigure, slashSpuhTableFor } from './taxonomySlashSpuh'
import { loadSlashSpuh } from './taxonomySlashSpuhAsset'

const AFTER = buildDemoData()
const BEFORE = buildDemoData({ slashSpuh: false })
const OBS_AFTER = parseEbirdObservations(AFTER.ebirdCsv)
const OBS_BEFORE = parseEbirdObservations(BEFORE.ebirdCsv)

const lines = (csv: string) => csv.split('\n')
const BEFORE_LINES = new Set(lines(BEFORE.ebirdCsv))
const ADDED = lines(AFTER.ebirdCsv).filter(l => !BEFORE_LINES.has(l))
const ADDED_NAMES = new Set(SLASH_SPUH_ROWS.map(r => r.name))
const NO_VIEW = { county: null, from: '', to: '' }

function rows(text: string): string[][] {
  const out: string[][] = []
  for (const row of streamCsvRows(text)) out.push([...row])
  return out
}

/** Map Explorer's My Sightings aggregation with no filter (MapExplorer.tsx):
 *  per place, rows and distinct RAW names. */
function mapPlaces(obs: readonly ObservationEntry[]) {
  const g = new Map<string, { observations: number; species: Set<string> }>()
  for (const o of obs) {
    if (o.latitude === null || o.longitude === null) continue
    let e = g.get(o.locationId)
    if (!e) { e = { observations: 0, species: new Set() }; g.set(o.locationId, e) }
    e.observations++
    e.species.add(o.commonName)
  }
  return g
}

describe('the demo slash and spuh rows (D-08)', () => {
  it('removing them gives the dataset as it was, and the media export is untouched', () => {
    expect(ADDED.length).toBe(SLASH_SPUH_ROWS.length)
    expect(ADDED.length).toBeGreaterThan(0)
    expect(lines(AFTER.ebirdCsv).filter(l => BEFORE_LINES.has(l)).join('\n')).toBe(BEFORE.ebirdCsv)
    expect(AFTER.mlCsv).toBe(BEFORE.mlCsv)
    expect(AFTER.summary.checklists).toBe(BEFORE.summary.checklists)
    expect(AFTER.summary.species).toBe(BEFORE.summary.species)
    expect(AFTER.summary.slashSpuhReports).toBe(SLASH_SPUH_ROWS.length)
  })

  it('every row is on a checklist the dataset already holds, after its last row, at the one place, with its fields', () => {
    const before = rows(BEFORE.ebirdCsv)
    const after = rows(AFTER.ebirdCsv)
    const firstBySub = new Map<string, string[]>()
    for (const r of before.slice(1)) if (!firstBySub.has(r[0])) firstBySub.set(r[0], r)
    let seen = 0
    for (let i = 1; i < after.length; i++) {
      const r = after[i]
      if (!ADDED_NAMES.has(r[1])) continue
      seen++
      const first = firstBySub.get(r[0])
      expect(first, `${r[1]} sits on a checklist the dataset held`).toBeDefined()
      expect(after[i - 1][0], 'it is not the first row of its checklist').toBe(r[0])
      expect(after[i + 1]?.[0], 'it is the last row of its checklist').not.toBe(r[0])
      expect(r[7]).toBe(SLASH_SPUH_LOCATION)
      expect(r[7]).not.toBe(FRAMED_LOCATION_ID)
      // place, date, time, effort and checklist comment are the checklist's own
      for (const c of [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21]) expect(r[c]).toBe(first![c])
      expect(r[19]).toBe('') // no breeding code
      expect(r[20]).toBe('') // no species comment
      expect(r[22]).toBe('') // no media
      expect(r[0]).toMatch(/^S9\d{9}$/)
    }
    expect(seen).toBe(SLASH_SPUH_ROWS.length)
    expect(new Set(OBS_AFTER.filter(o => ADDED_NAMES.has(o.commonName)).map(o => o.submissionId)).size).toBe(SLASH_SPUH_ROWS.length)
  })

  it('every name is a slash or spuh in the record, at least one slash names Northern Cardinal, and a spuh is among them', async () => {
    const table = slashSpuhTableFor((await loadSlashSpuh())!)
    const kinds = new Set<string>()
    let namesCardinal = false
    for (const name of ADDED_NAMES) {
      expect(isNonCountableForm(name), name).toBe(true)
      const c = classifyRecordedName(name, table)
      expect(c, name).not.toBeNull()
      expect(c!.recognized, `${name} is in the record`).toBe(true)
      kinds.add(c!.kind)
      if (c!.kind === 'slash' && c!.members.includes('Northern Cardinal')) namesCardinal = true
    }
    expect(namesCardinal).toBe(true)
    expect(kinds.has('spuh')).toBe(true)
    expect(kinds.has('slash')).toBe(true)
  })

  it('the app lists every name and gives Northern Cardinal its figure', async () => {
    const table = slashSpuhTableFor((await loadSlashSpuh())!)
    const index = buildSlashSpuhIndex(OBS_AFTER, table)
    expect(new Set(index.entries.keys())).toEqual(ADDED_NAMES)
    expect(index.omittedReports).toBe(0)
    const cardinal = potentialFigure(index, 'Northern Cardinal', NO_VIEW, new Map())
    expect(cardinal).toEqual({ state: 'reports', total: 1, lines: [{ name: 'Northern Cardinal/Pyrrhuloxia', reports: 1 }] })
    // The species the website and iPad frames show has no figure: no eBird slash names it.
    expect(potentialFigure(index, 'Wood Thrush', NO_VIEW, new Map())).toBeNull()
    // Without the rows the list is empty.
    expect(buildSlashSpuhIndex(OBS_BEFORE, table).entries.size).toBe(0)
  })
})

describe('which demo figures the rows move (QA-37 as amended)', () => {
  it('at the defaults, no Statistics figure moves', () => {
    const b = filterObservations(OBS_BEFORE, false)
    const a = filterObservations(OBS_AFTER, false)
    expect(a.length).toBe(b.length)
    const cb = computeChecklists(b)
    const ca = computeChecklists(a)
    expect(ca).toEqual(cb)
    expect(computeLifeList(a)).toEqual(computeLifeList(b))
    expect(computeTotals(ca, computeLifeList(a))).toEqual(computeTotals(cb, computeLifeList(b)))
    expect(computeTopSpecies(a)).toEqual(computeTopSpecies(b))
    expect(computeQuality(a, ca)).toEqual(computeQuality(b, cb))
  })

  it('no Hotspot Reports figure or ranking moves', () => {
    const rank = (obs: readonly ObservationEntry[]) => {
      const idx = buildLocationIndex(obs)
      return rankLocations(idx, speciesTotals(idx, new Set()))
    }
    expect(rank(OBS_AFTER)).toEqual(rank(OBS_BEFORE))
  })

  it('the Species Detail selector at its default is unchanged; Show all forms gains each name', () => {
    const merged = (obs: readonly ObservationEntry[], forms: boolean) =>
      new Set(obs.filter(o => forms || !isNonCountableForm(o.commonName)).map(o => normalizeSpeciesName(o.commonName)))
    expect(merged(OBS_AFTER, false)).toEqual(merged(OBS_BEFORE, false))
    expect(merged(OBS_AFTER, true).size).toBe(merged(OBS_BEFORE, true).size + ADDED_NAMES.size)
  })

  it('Map Explorer: one place line and the footer species count move, and no place changes position', () => {
    const b = mapPlaces(OBS_BEFORE)
    const a = mapPlaces(OBS_AFTER)
    expect([...a.keys()].sort()).toEqual([...b.keys()].sort())
    for (const [id, e] of a) {
      const was = b.get(id)!
      if (id === SLASH_SPUH_LOCATION) {
        expect(e.observations).toBe(was.observations + SLASH_SPUH_ROWS.length)
        expect(e.species.size).toBe(was.species.size + ADDED_NAMES.size)
      } else {
        expect(e.observations, id).toBe(was.observations)
        expect(e.species.size, id).toBe(was.species.size)
      }
    }
    const order = (g: ReturnType<typeof mapPlaces>) => [...g].sort((x, y) => y[1].observations - x[1].observations).map(([id]) => id)
    expect(order(a)).toEqual(order(b))
    expect(order(a).at(-1)).toBe(SLASH_SPUH_LOCATION)
    const footer = (g: ReturnType<typeof mapPlaces>) => new Set([...g.values()].flatMap(e => [...e.species])).size
    expect(footer(a)).toBe(footer(b) + ADDED_NAMES.size)
  })

  it('the Checklists tab: each of the rows\' checklists gains one name and its count', () => {
    const cb = new Map(computeChecklists(OBS_BEFORE).map(c => [c.submissionId, c]))
    const ca = computeChecklists(OBS_AFTER)
    const touched = new Set(OBS_AFTER.filter(o => ADDED_NAMES.has(o.commonName)).map(o => o.submissionId))
    for (const c of ca) {
      const was = cb.get(c.submissionId)!
      if (touched.has(c.submissionId)) expect(c.speciesCount).toBe(was.speciesCount + 1)
      else expect(c).toEqual(was)
    }
  })
})
