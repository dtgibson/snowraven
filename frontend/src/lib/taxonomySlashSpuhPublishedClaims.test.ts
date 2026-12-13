// The published claims about Slashes and spuhs and Potential slash reports
// (spuh-and-slash-reports, FR-40, FR-41, QA-40, QA-41; schema.md 12.8), pinned
// to the code that makes them true. Scoped to the feature's OWN passages in
// `docs/HELP.md` (the paragraph led by CONTROL_LABEL and the bullet led by
// FIGURE_LABEL), each with a non-vacuity leg, so deleting a sentence goes red
// (.claude/rules/docs-and-website.md). README.md and website/ carry nothing for
// this feature: the strategy proposes no published sentence.
//
// Each FR-40 claim and what holds it:
//   * "the counts cover your whole backup": the row pass takes the rows and the
//     record and nothing else (its signature, below), and its memo in the page
//     is keyed on those two alone (SlashSpuh.test.tsx counts the passes).
//   * "picking a name turns on Show all forms": the one pick handler sets it
//     unconditionally before the page's own selection path (source, below;
//     SlashSpuh.test.tsx drives it).
//   * "only slashes count here, never spuhs, and the figure follows the county
//     and date filters": the pass retains rows for recognized slashes only, and
//     the figure takes the Sightings view (a run over the real record, below).
//   * "it counts toward no species": the index reaches the page only through
//     the list and the figure (source, below); SlashSpuh.test.tsx's "removal
//     equals absence" rows hold every other number on the page unchanged.
//   * "a slash that names more than two species is a potential report of each
//     of them": a three-member slash from the real record, below.
//   * "a name not in the taxonomy is listed and assigned to no species": an
//     invented slash name, below.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import type { ObservationEntry } from '../types'
import { CONTROL_LABEL, FIGURE_LABEL, MARK_UNRECOGNIZED } from './taxonomySlashSpuhCopy'
import { buildSlashSpuhIndex, orderSlashSpuh, potentialFigure, slashSpuhTableFor } from './taxonomySlashSpuh'
import { loadSlashSpuh } from './taxonomySlashSpuhAsset'

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')
const HELP = read('docs/HELP.md')

function paragraph(start: string): string {
  const at = HELP.indexOf(start)
  expect(at, `docs/HELP.md carries "${start}"`).toBeGreaterThan(-1)
  const end = HELP.indexOf('\n', at)
  return HELP.slice(at, end === -1 ? undefined : end)
}

/** Strip comments so a guard never passes on a commented-out line. */
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => !l.trim().startsWith('//')).join('\n')

// Built from the copy module's own constants, never re-spelled.
const CONTROL = paragraph(`**${CONTROL_LABEL}.**`)
const FIGURE = paragraph(`- ${FIGURE_LABEL}:`)

let seq = 0
function row(commonName: string, o: Partial<ObservationEntry> = {}): ObservationEntry {
  seq += 1
  return {
    submissionId: `S92000000${String(seq).padStart(3, '0')}`, commonName, scientificName: 'Genus species',
    date: '2025-05-01', location: 'Park', locationId: 'L9200001', latitude: null, longitude: null,
    county: 'Hennepin', count: 1, breedingCode: null, speciesComments: '', catalogIds: [],
    stateProvince: 'US-MN', duration: 30, distance: 1, protocol: 'Traveling', numObservers: 1,
    ...o,
  }
}

const NO_VIEW = { county: null, from: '', to: '' }

describe('docs/HELP.md, the Slashes and spuhs passages (QA-40)', () => {
  it('both passages exist in the Species Detail section: the paragraph after Splits/Lumps/Renames, the bullet in the section list', () => {
    const species = HELP.indexOf('\n## Species Detail\n')
    const next = HELP.indexOf('\n## ', species + 1)
    for (const p of [CONTROL, FIGURE]) {
      const at = HELP.indexOf(p)
      expect(at).toBeGreaterThan(species)
      expect(at).toBeLessThan(next)
    }
    expect(HELP.indexOf(CONTROL)).toBeGreaterThan(HELP.indexOf('**Splits/Lumps/Renames.**'))
    expect(HELP.indexOf(FIGURE)).toBeLessThan(HELP.indexOf('- Subspecies and Forms:'))
    expect(HELP.indexOf(FIGURE)).toBeGreaterThan(HELP.indexOf('- First of Year:'))
  })

  it('carry no em dash and no count of names (the property, never the count)', () => {
    for (const p of [CONTROL, FIGURE]) {
      expect(p).not.toContain('\u2014')
      expect(p).not.toMatch(/\b\d[\d,]*\s+(names?|slashes|spuhs?|entries|species)\b/i)
    }
  })

  it('names the control exactly, and the mark in the words the app shows', () => {
    expect(CONTROL).toContain(`a "${CONTROL_LABEL}" control`)
    expect(CONTROL.toLowerCase()).toContain(MARK_UNRECOGNIZED.toLowerCase())
  })

  it('"the counts cover your whole backup" holds: the row pass takes no filter or toggle', () => {
    expect(CONTROL).toMatch(/The counts always cover your whole backup, not the current county or date filter/)
    const src = stripComments(read('frontend/src/lib/taxonomySlashSpuh.ts'))
    const sig = src.slice(src.indexOf('export function buildSlashSpuhIndex('), src.indexOf('): SlashSpuhIndex {'))
    expect(sig).toMatch(/observations: readonly ObservationEntry\[\], table: SlashSpuhTable/)
    expect(sig).not.toMatch(/county|date|filter|view|merge|spuh:|escapee/i)
    const page = stripComments(read('frontend/src/components/SpeciesDetail.tsx'))
    expect(page).toMatch(/buildSlashSpuhIndex\(readyObservations, slashSpuhTableFor\(slashSpuhRecord\)\)[\s\S]{0,40}\[readyObservations, slashSpuhRecord\]/)
  })

  it('"picking a name turns on Show all forms" holds: the one pick handler sets it before selecting', () => {
    expect(CONTROL).toMatch(/Picking a name turns on Show all forms/)
    const page = stripComments(read('frontend/src/components/SpeciesDetail.tsx'))
    const start = page.indexOf('const pickSlashSpuh = useCallback(')
    expect(start).toBeGreaterThan(-1)
    const handler = page.slice(start, page.indexOf('}, [revealAndSelect])', start))
    expect(handler).toMatch(/setShowSpuh\(true\)\s*\n\s*revealAndSelect\(name\)/)
    // Both the list and the breakdown links go through it.
    expect(page).toMatch(/<SlashSpuhControl[\s\S]{0,200}onPick=\{pickSlashSpuh\}/)
    expect(page).toMatch(/<PotentialSlashFigure figure=\{potentialSlash\} onOpenSlash=\{pickSlashSpuh\} \/>/)
  })

  it('"default merged view only" holds for both passages: the list and the figure are gated on merged mode', () => {
    expect(CONTROL).toMatch(/default merged view only/)
    expect(FIGURE).toMatch(/default merged view only/)
    const page = stripComments(read('frontend/src/components/SpeciesDetail.tsx'))
    expect(page).toMatch(/slashSpuhIndex && mergeSubspecies \? orderSlashSpuh\(/)
    expect(page).toMatch(/slashSpuhIndex && slashSpuhList && mergeSubspecies && selectedSpecies && countableKeys\.has\(selectedSpecies\)/)
  })

  it('"no network and no API key" holds: the feature\'s modules reach no transport, storage or Tauri seam', () => {
    expect(CONTROL).toMatch(/no network and no API key/)
    for (const f of ['lib/taxonomySlashSpuh.ts', 'lib/taxonomySlashSpuhAsset.ts', 'lib/taxonomySlashSpuhCopy.ts', 'lib/sightingsView.ts', 'components/speciesDetail/SlashSpuh.tsx']) {
      const src = stripComments(read(`frontend/src/${f}`))
      expect(src, f).not.toMatch(/from '[^']*\/(transport|storage)'/)
      expect(src, f).not.toMatch(/from '[^']*\/tauri\//)
      expect(src, f).not.toMatch(/\bfetch\(/)
    }
  })

  it('"only slashes count here, never spuhs, and the figure follows the county and date filters" holds', async () => {
    expect(FIGURE).toMatch(/Only slashes count here, never spuhs, and the figure follows the county and date filters/)
    const record = await loadSlashSpuh()
    expect(record).not.toBeNull()
    const table = slashSpuhTableFor(record!)
    const index = buildSlashSpuhIndex([
      row('Greater/Lesser Scaup', { county: 'Hennepin' }),
      row('Greater/Lesser Scaup', { county: 'Ramsey' }),
      row('scaup sp.'),
      row('Lesser Scaup'),
    ], table)
    const rank = orderSlashSpuh(index, ['Lesser Scaup', 'Greater/Lesser Scaup', 'scaup sp.']).rank
    const whole = potentialFigure(index, 'Lesser Scaup', NO_VIEW, rank)
    // The spuh is listed but never a potential report.
    expect(whole).toEqual({ state: 'reports', total: 2, lines: [{ name: 'Greater/Lesser Scaup', reports: 2 }] })
    expect(index.slashRows.has('scaup sp.')).toBe(false)
    expect(index.entries.get('scaup sp.')?.spuhReports).toBe(1)
    expect(potentialFigure(index, 'Lesser Scaup', { ...NO_VIEW, county: 'Ramsey' }, rank))
      .toEqual({ state: 'reports', total: 1, lines: [{ name: 'Greater/Lesser Scaup', reports: 1 }] })
    expect(potentialFigure(index, 'Lesser Scaup', { ...NO_VIEW, from: '2026-01-01' }, rank)).toEqual({ state: 'none-in-view' })
    expect(FIGURE).toMatch(/when they leave none, it says so in one line/)
  })

  it('"it counts toward no species" holds: the index reaches the page only through the list and the figure', () => {
    expect(FIGURE).toMatch(/so it counts toward no species: not this one, not the others the slash names, and not the species count above/)
    const page = stripComments(read('frontend/src/components/SpeciesDetail.tsx'))
    const uses = page.match(/\bslashSpuhIndex\b/g) ?? []
    // Declared once; then the list memo and the figure memo, three times each
    // (the guard, the call, the dependency). A seventh reader goes red.
    expect(uses.length).toBe(7)
    const reads = page.match(/(orderSlashSpuh|potentialFigure)\(slashSpuhIndex\b/g) ?? []
    expect(reads).toHaveLength(2)
    // The rendered half of the claim: every other number on the page is the
    // same with the feature removed as with it absent.
    expect(read('frontend/src/components/SlashSpuh.test.tsx')).toMatch(/describe\('removal equals absence \(FR-37\)'/)
  })

  it('"a slash that names more than two species is a potential report of each of them" holds over the real record', async () => {
    expect(FIGURE).toMatch(/A slash that names more than two species is a potential report of each of them/)
    const record = await loadSlashSpuh()
    const three = record!.slashes.find(r => r.length === 4)
    expect(three, 'the record holds a slash naming three species').toBeDefined()
    const [name, ...members] = three!
    const index = buildSlashSpuhIndex([row(name)], slashSpuhTableFor(record!))
    const rank = new Map<string, number>()
    for (const m of members) {
      expect(potentialFigure(index, m, NO_VIEW, rank), m)
        .toEqual({ state: 'reports', total: 1, lines: [{ name, reports: 1 }] })
    }
  })

  it('"a name not in the taxonomy is listed and assigned to no species" holds', async () => {
    expect(CONTROL).toMatch(/is still listed, with a mark saying it is not in the app's taxonomy, and it is assigned to no species, because the app does not guess which species it could be/)
    const record = await loadSlashSpuh()
    const invented = 'Lesser/Greater Scaup'
    const index = buildSlashSpuhIndex([row(invented), row('Lesser Scaup')], slashSpuhTableFor(record!))
    const list = orderSlashSpuh(index, ['Lesser Scaup', invented])
    expect(list.slashes).toEqual([{ name: invented, kind: 'slash', reports: 1, unrecognizedReports: 1 }])
    expect(list.hasUnrecognized).toBe(true)
    expect(potentialFigure(index, 'Lesser Scaup', NO_VIEW, list.rank)).toBeNull()
    expect(potentialFigure(index, 'Greater Scaup', NO_VIEW, list.rank)).toBeNull()
  })
})
