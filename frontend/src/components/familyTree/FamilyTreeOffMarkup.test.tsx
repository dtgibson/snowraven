// @vitest-environment jsdom
//
// THE OPTION-OFF MARKUP FIXTURE (family-tree-unseen-branches schema 13 step 1;
// QA-03's rendered half; testing.md v1.0.38, an additive feature's "unchanged
// while off" claim). Captured at the base commit, before any source edit, from
// the tab as 1.0.77 renders it: the filter strip, the headline, the view bar
// and the table, with one family open, in three scenarios. Ids minted by
// `useId` are written as `{{id:N}}` in order of first appearance, in the
// capture and in every later reading alike, so a renumbering is not a
// difference while a moved or a new id still is.
//
// Asserted on a fresh render here. Once the option exists, the same scenarios
// are asserted again after turning it on and off, with exactly two named
// differences normalized: the option's own control, and the `--sr-ft-rows`
// property an open block carries for containment (schema 6.5). Regenerate only
// with `SR_GEN_FT_OFF_MARKUP=1`, never in the commit that changes the markup.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve as resolvePath } from 'node:path'
import { render, screen, cleanup, fireEvent, waitFor, act } from '@testing-library/react'
import type { ObservationEntry } from '../../types'
import type { MLExportRow } from '../../lib/parseMLExport'

const H = vi.hoisted(() => ({
  observations: [] as unknown[],
  mlRows: null as unknown[] | null,
  files: { ebird: { filename: 'MyEBirdData.csv' }, ml: null } as { ebird: unknown; ml: unknown },
  post: vi.fn(),
  setSetting: vi.fn(async () => {}),
}))

vi.mock('../../lib/storage', () => ({
  storage: {
    getFilesStatus: vi.fn(async () => H.files),
    getSetting: vi.fn(async () => null),
    setSetting: H.setSetting,
    deleteSetting: vi.fn(async () => {}),
  },
}))
vi.mock('../../lib/observationsCache', () => ({
  loadEbirdObservations: vi.fn(async () => ({ headerLine: '', observations: H.observations })),
}))
vi.mock('../../lib/mlExportCache', () => ({
  loadMLExport: vi.fn(async () => (H.mlRows ? { entries: [], mediaMap: {}, rows: H.mlRows } : null)),
}))
vi.mock('../../lib/transport', () => ({ transport: { post: H.post, get: vi.fn() } }))
vi.mock('../../lib/useIsPhone', () => ({ useIsPhone: () => true }))
const SNAPSHOT = vi.hoisted(() => ({ checklists: new Set(), species: new Map(), excludedNames: [], exoticNames: null }))
vi.mock('../../lib/exoticProvenanceCache', () => ({
  getSnapshot: () => SNAPSHOT,
  subscribe: () => () => {},
  loadSnapshot: vi.fn(async () => null),
}))

import { FamilyTreeTab } from './FamilyTreeTab'

const FIXTURE = resolvePath('src/components/familyTree/familyTreeOffMarkup.fixture.json')
const GEN = process.env.SR_GEN_FT_OFF_MARKUP === '1'

function obs(commonName: string, date: string, submissionId: string, extra: Partial<ObservationEntry> = {}): ObservationEntry {
  return {
    submissionId, commonName, scientificName: '', date, location: 'Lake Park', locationId: 'L1',
    latitude: null, longitude: null, county: 'Marin', count: 1, breedingCode: null, speciesComments: '',
    catalogIds: [], time: '7:05 AM', stateProvince: 'US-CA', ...extra,
  }
}
function ml(commonName: string, format: MLExportRow['format'], date: string, checklistId: string): MLExportRow {
  return {
    catalogId: `ML-${commonName}-${format}-${date}`, commonName, scientificName: '', format, date, location: '', county: '',
    latitude: null, longitude: null, caption: '', mediaNotes: '', observationDetails: '', ageSex: '', behaviors: '',
    time: '643', year: null, month: null, avgRating: null, numRatings: 0, checklistId,
  }
}

const ROSTER = [
  obs('Snow Goose', '2019-05-02', 'S1'),
  obs("Ross's Goose", '2021-03-09', 'S2', { stateProvince: 'US-NY', county: 'Kings' }),
  obs('Canada Goose', '2021-03-09', 'S2', { stateProvince: 'US-NY', county: 'Kings' }),
  obs('Mallard', '2021-03-09', 'S2', { stateProvince: 'US-NY', county: 'Kings' }),
  obs('American Robin', '2020-01-01', 'S3'),
  obs('Hermit Thrush', '2020-01-01', 'S3'),
  obs('Imaginary Warbler', '2020-01-01', 'S3', { scientificName: 'Fictus imaginarius' }),
  obs('gull sp.', '2020-01-01', 'S3'),
]
const CODES = { 'Snow Goose': 'snogoo', "Ross's Goose": 'rosgoo', 'Canada Goose': 'cangoo', Mallard: 'mallar3', 'American Robin': 'amerob', 'Hermit Thrush': 'herthr' }
const MEDIA = [ml('Snow Goose', 'Photo', '2019-05-02', 'S1'), ml('Snow Goose', 'Audio', '2019-05-02', 'S1'), ml('American Robin', 'Video', '2020-01-01', 'S3')]

/** `useId` tokens as `{{id:N}}` by first appearance. */
function canonicalIds(html: string): string {
  const seen = new Map<string, number>()
  return html.replace(/«r[0-9a-z]+»|:r[0-9a-z]+:|_r_[0-9a-z]+_/g, tok => {
    let n = seen.get(tok)
    if (n === undefined) { n = seen.size; seen.set(tok, n) }
    return `{{id:${n}}}`
  })
}

/**
 * The two named differences the feature is allowed to make to this markup,
 * normalized away and nothing else (schema 13 step 1), each removed only in
 * its exact form: the option's own control (its one wrapper, removed from a
 * copy of the card, so nothing else can be), and the `--sr-ft-rows` property
 * an open block carries for its size estimate (schema 6.5).
 */
function cardMarkup(): string {
  const card = document.querySelector('.sr-ft-card')
  if (card === null) throw new Error('no card')
  const copy = card.cloneNode(true) as Element
  const option = copy.querySelectorAll('.sr-ft-viewbar > .sr-ft-resttoggle')
  if (option.length > 1) throw new Error('more than one option control')
  for (const o of option) o.remove()
  return canonicalIds(copy.outerHTML).replace(/ style="--sr-ft-rows: \d+;"/g, '')
}

beforeEach(() => {
  H.observations = ROSTER
  H.mlRows = null
  H.files = { ebird: { filename: 'MyEBirdData.csv' }, ml: null }
  H.post.mockImplementation(async () => ({ codes: CODES }))
})
afterEach(() => { cleanup(); vi.clearAllMocks() })

async function ready() {
  render(<FamilyTreeTab onGoToSettings={() => {}} onOpenSpecies={() => {}} showing />)
  await waitFor(() => expect(document.querySelector('.sr-ft-glance')).not.toBeNull())
  // The codes arrive and the marks draw.
  await waitFor(() => expect(document.querySelector('.sr-ft-tab a[href*="ebird.org/species/"]')).toBeDefined())
  await act(async () => { await new Promise(r => setTimeout(r, 20)) })
}
const familyRow = (name: RegExp) => screen.getByRole('button', { name })

/** Show the rest of the tree turned on and then off, the row plan run out
 *  after each (once the switch exists; at the base commit there is none). */
async function onThenOff(): Promise<void> {
  const sw = screen.queryByRole('switch', { name: 'Show the rest of the tree' })
  if (sw === null) throw new Error('no option to turn on')
  for (let k = 0; k < 2; k++) {
    fireEvent.click(sw)
    for (let i = 0; i < 60; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)) })
  }
}

/** Each scenario's markup, in the order the fixture stores them; with
 *  `roundTrip`, the option is turned on and off before each reading. */
async function scenarios(roundTrip = false): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  const read = async (k: string) => {
    if (roundTrip) await onThenOff()
    await act(async () => { await new Promise(r => setTimeout(r, 20)) })
    out[k] = cardMarkup()
  }
  await ready()
  fireEvent.click(familyRow(/^Ducks, Geese, and Waterfowl/))
  await read('table, a family open')
  fireEvent.change(screen.getByRole('combobox', { name: 'Sort' }), { target: { value: 'seen' } })
  await read('sorted by species seen, the family still open')
  cleanup()
  H.mlRows = MEDIA
  H.files = { ebird: { filename: 'MyEBirdData.csv' }, ml: { filename: 'ML.csv' } }
  await ready()
  fireEvent.click(screen.getByRole('button', { name: 'Scientific' }))
  fireEvent.click(familyRow(/^Anatidae/))
  fireEvent.click(familyRow(/^Turdidae/))
  await read('media figures, scientific names, two families open')
  return out
}

describe('the option-off markup, captured at the base commit (QA-03)', () => {
  it('a fresh render of each scenario equals the fixture', async () => {
    const now = await scenarios()
    if (GEN) writeFileSync(FIXTURE, JSON.stringify(now, null, 1) + '\n')
    const stored = JSON.parse(readFileSync(FIXTURE, 'utf8')) as Record<string, string>
    expect(Object.keys(now)).toEqual(Object.keys(stored))
    for (const k of Object.keys(stored)) expect(now[k], k).toBe(stored[k])
  })
  it('after Show the rest of the tree is turned on and off before each reading, each scenario still equals the fixture', async () => {
    const now = await scenarios(true)
    const stored = JSON.parse(readFileSync(FIXTURE, 'utf8')) as Record<string, string>
    for (const k of Object.keys(stored)) expect(now[k], k).toBe(stored[k])
  })
  it('is not vacuous: each scenario holds an open block with species rows, marks and the view bar', () => {
    const stored = JSON.parse(readFileSync(FIXTURE, 'utf8')) as Record<string, string>
    expect(Object.keys(stored)).toHaveLength(3)
    for (const [k, html] of Object.entries(stored)) {
      expect(html.includes('sr-ft-open'), k).toBe(true)
      expect(html.includes('data-ft-sp="s'), k).toBe(true)
      expect(html.includes('ebird.org/species/'), k).toBe(true)
      expect(html.includes('sr-ft-viewbar'), k).toBe(true)
      expect(html.includes('{{id:'), k).toBe(true)
    }
    expect(stored['media figures, scientific names, two families open'].includes('sr-ft-mc')).toBe(true)
  })
})
