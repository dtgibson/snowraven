// @vitest-environment jsdom

// The Sightings golden (spuh-and-slash-reports, schema 12.6 item 3). Written and
// passing on the code BEFORE the county and date predicate moved out of
// SpeciesDetail.tsx into lib/sightingsView.ts, so the extraction is proved by an
// unchanged result rather than by reading the diff. It records, for one fixture
// across every county and date combination the filter row can make, each
// figure the three former inline copies fed: the Sightings card (speciesObs),
// the Frequency denominator (totalFilteredChecklists), the filter strip, and
// the graph's points, which carry both the filtered reports and the date-only
// filter over Macaulay Library rows (speciesMlRows).
//
// The fixture puts a row exactly on each boundary date, a row with no county,
// and media rows on and off the boundaries, so an off-by-one or a county test
// that reached the media rows would move a figure.

import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ObservationEntry } from '../types'
import type { MLExportRow } from '../lib/parseMLExport'

vi.mock('./SnowMap', () => ({
  SnowMap: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}))
vi.mock('./SightingsMap', () => ({
  SightingsMap: () => <div data-testid="sightings-map-stub" />,
}))
vi.mock('./speciesDetail/SightingsGraph', () => ({
  SightingsGraph: ({ data }: { data: unknown }) => <div data-testid="sightings-graph-stub">{JSON.stringify(data)}</div>,
}))
vi.mock('react-map-gl/maplibre', () => ({
  Marker: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  useMap: () => ({ current: undefined }),
}))
vi.mock('../lib/useHotspotSet', () => ({
  useHotspotSet: () => ({ isHotspot: () => false }),
}))
vi.mock('../lib/useProvenanceLookup', () => ({
  useProvenanceLookup: () => new Set<string>(),
}))
vi.mock('../lib/useExportWeather', () => ({
  useExportWeather: () => null,
}))

const source: { observations: ObservationEntry[]; mlRows: MLExportRow[] } = { observations: [], mlRows: [] }

vi.mock('../lib/storage', () => ({
  storage: {
    getFilesStatus: vi.fn(async () => ({
      ebird: { filename: 'ebird.csv', uploadedAt: '2024-04-01' },
      ml: { filename: 'ML__export_FAKEUSER.csv', uploadedAt: '2024-04-01' },
    })),
    readFile: vi.fn(async () => null),
    getSetting: vi.fn(async () => null),
    setSetting: vi.fn(async () => {}),
    getApiKey: vi.fn(async () => null),
  },
}))
vi.mock('../lib/observationsCache', () => ({
  loadEbirdObservations: vi.fn(async () => ({ headerLine: '', observations: source.observations })),
}))
vi.mock('../lib/mlExportCache', () => ({
  loadMLExport: vi.fn(async () => ({ entries: [], mediaMap: {}, rows: source.mlRows })),
}))
vi.mock('../lib/transport', () => ({
  transport: {
    get: vi.fn(async () => ({})),
    post: vi.fn(async () => ({ codes: {}, orders: {}, formCodes: {} })),
  },
  TransportError: class extends Error {},
}))

import { SpeciesDetail } from './SpeciesDetail'

const props = {
  onGoToSettings: () => {},
  onGoToWeather: () => {},
  filesVersion: 0,
  embedAllowed: false,
}

function obs(submissionId: string, commonName: string, date: string, county: string | null, count: number | null): ObservationEntry {
  return {
    submissionId,
    commonName,
    scientificName: 'Turdus migratorius',
    date,
    location: 'Park',
    locationId: 'L1',
    latitude: null,
    longitude: null,
    county,
    count,
    breedingCode: null,
    speciesComments: '',
    catalogIds: [],
    stateProvince: 'US-MN',
  }
}

function ml(catalogId: string, commonName: string, date: string, county: string | null, format: MLExportRow['format']): MLExportRow {
  return {
    catalogId, commonName, scientificName: 'Turdus migratorius', format, date, location: 'Park', county,
    latitude: null, longitude: null, caption: '', mediaNotes: '', observationDetails: '',
  } as MLExportRow
}

const OBSERVATIONS: ObservationEntry[] = [
  obs('S900000001', 'American Robin', '2023-03-01', 'Alpha', 2),
  obs('S900000002', 'American Robin', '2023-03-15', 'Alpha', 5),
  obs('S900000002', 'Blue Jay', '2023-03-15', 'Alpha', 1),
  obs('S900000003', 'American Robin', '2023-06-30', 'Beta', null),
  obs('S900000004', 'American Robin (migratorius Group)', '2023-07-01', 'Beta', 3),
  obs('S900000005', 'American Robin', '2024-01-10', null, 4),
  obs('S900000006', 'Blue Jay', '2023-06-30', 'Beta', 2),
  obs('S900000007', 'Blue Jay', '2024-02-02', 'Alpha', 6),
  obs('', 'American Robin', '2023-03-15', 'Alpha', 1),
]

const ML_ROWS: MLExportRow[] = [
  ml('900001', 'American Robin', '2023-03-01', 'Alpha', 'Photo'),
  ml('900002', 'American Robin', '2023-06-30', 'Gamma', 'Audio'),
  ml('900003', 'American Robin (migratorius Group)', '2023-07-01', 'Beta', 'Photo'),
  ml('900004', 'American Robin', '2024-01-10', null, 'Video'),
  ml('900005', 'Blue Jay', '2023-03-15', 'Alpha', 'Photo'),
]

const COUNTIES = ['', 'Alpha', 'Beta'] as const
const RANGES: readonly { from: string; to: string }[] = [
  { from: '', to: '' },
  { from: '2023-03-15', to: '' },
  { from: '', to: '2023-06-30' },
  { from: '2023-03-15', to: '2023-06-30' },
  { from: '2023-07-01', to: '2023-07-01' },
  { from: '2025-01-01', to: '' },
]

function sightingsCard(): HTMLElement | null {
  const heading = screen.queryByText('Sightings')
  return heading ? heading.parentElement!.parentElement! : null
}

function statValue(label: string): string | null {
  const card = sightingsCard()
  if (!card) return null
  const labelNode = within(card).queryByText(label)
  return labelNode ? (labelNode.nextElementSibling?.textContent ?? '') : null
}

function filterStrip(): string | null {
  const node = screen.queryByText(/Showing \d+ of \d+ checklists?/)
  return node ? node.textContent : null
}

function graphData(): string | null {
  return screen.queryByTestId('sightings-graph-stub')?.textContent ?? null
}

async function setFilters(county: string, range: { from: string; to: string }) {
  fireEvent.change(screen.getByRole('combobox', { name: 'County' }), { target: { value: county } })
  fireEvent.change(screen.getByLabelText('From date'), { target: { value: range.from } })
  fireEvent.change(screen.getByLabelText('To date'), { target: { value: range.to } })
  await waitFor(() => {
    expect((screen.getByRole('combobox', { name: 'County' }) as HTMLSelectElement).value).toBe(county)
    expect((screen.getByLabelText('From date') as HTMLInputElement).value).toBe(range.from)
    expect((screen.getByLabelText('To date') as HTMLInputElement).value).toBe(range.to)
  })
}

function chooseSpecies(commonName: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Toggle species list' }))
  const listbox = screen.getByRole('listbox')
  const option = within(listbox).getAllByRole('option')
    .find(row => (row.textContent ?? '').startsWith(commonName))
  expect(option, `option ${commonName}`).toBeTruthy()
  fireEvent.click(option!)
}

beforeEach(() => {
  source.observations = OBSERVATIONS
  source.mlRows = ML_ROWS
})
afterEach(cleanup)

describe('Species Detail Sightings golden across county and date filters', () => {
  it('holds every figure the county and date predicate feeds, for each filter combination', async () => {
    render(<SpeciesDetail {...props} />)
    await screen.findByRole('combobox', { name: 'Select species' })
    chooseSpecies('American Robin')
    await waitFor(() => expect(sightingsCard()).not.toBeNull())

    const rows: string[] = []
    for (const county of COUNTIES) {
      for (const range of RANGES) {
        await setFilters(county, range)
        rows.push([
          `county=${county || '-'} from=${range.from || '-'} to=${range.to || '-'}`,
          `checklists=${statValue('Checklists')}`,
          `individuals=${statValue('Individuals')}`,
          `frequency=${statValue('Frequency')}`,
          `first=${statValue('First seen')}`,
          `last=${statValue('Last seen')}`,
          `strip=${filterStrip()}`,
          `graph=${graphData()}`,
        ].join(' | '))
      }
    }
    expect(rows).toMatchInlineSnapshot(`
      [
        "county=- from=- to=- | checklists=5 | individuals=15 | frequency=71% | first=Mar 1, 2023 | last=Jan 10, 2024 | strip=null | graph=[{"key":"2023-03","individuals":8,"checklists":3,"photo":1,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":1,"photo":0,"audio":1,"video":0},{"key":"2023-07","individuals":3,"checklists":1,"photo":1,"audio":0,"video":0},{"key":"2023-08","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-09","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-10","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-11","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-12","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2024-01","individuals":4,"checklists":1,"photo":0,"audio":0,"video":1}]",
        "county=- from=2023-03-15 to=- | checklists=4 | individuals=13 | frequency=67% | first=Mar 15, 2023 | last=Jan 10, 2024 | strip=From Mar 15, 2023 · Showing 4 of 5 checklists | graph=[{"key":"2023-03","individuals":6,"checklists":2,"photo":0,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":1,"photo":0,"audio":1,"video":0},{"key":"2023-07","individuals":3,"checklists":1,"photo":1,"audio":0,"video":0},{"key":"2023-08","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-09","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-10","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-11","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-12","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2024-01","individuals":4,"checklists":1,"photo":0,"audio":0,"video":1}]",
        "county=- from=- to=2023-06-30 | checklists=3 | individuals=8 | frequency=75% | first=Mar 1, 2023 | last=Jun 30, 2023 | strip=Through Jun 30, 2023 · Showing 3 of 5 checklists | graph=[{"key":"2023-03","individuals":8,"checklists":3,"photo":1,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":1,"photo":0,"audio":1,"video":0}]",
        "county=- from=2023-03-15 to=2023-06-30 | checklists=2 | individuals=6 | frequency=67% | first=Mar 15, 2023 | last=Jun 30, 2023 | strip=Mar 15, 2023 – Jun 30, 2023 · Showing 2 of 5 checklists | graph=[{"key":"2023-03","individuals":6,"checklists":2,"photo":0,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":1,"photo":0,"audio":1,"video":0}]",
        "county=- from=2023-07-01 to=2023-07-01 | checklists=1 | individuals=3 | frequency=100% | first=Jul 1, 2023 | last=Jul 1, 2023 | strip=Jul 1, 2023 – Jul 1, 2023 · Showing 1 of 5 checklists | graph=[]",
        "county=- from=2025-01-01 to=- | checklists=null | individuals=null | frequency=null | first=null | last=null | strip=From Jan 1, 2025 · Showing 0 of 5 checklists | graph=[]",
        "county=Alpha from=- to=- | checklists=2 | individuals=8 | frequency=67% | first=Mar 1, 2023 | last=Mar 15, 2023 | strip=Alpha · Showing 2 of 5 checklists | graph=[{"key":"2023-03","individuals":8,"checklists":3,"photo":1,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":0,"photo":0,"audio":1,"video":0},{"key":"2023-07","individuals":0,"checklists":0,"photo":1,"audio":0,"video":0},{"key":"2023-08","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-09","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-10","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-11","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-12","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2024-01","individuals":0,"checklists":0,"photo":0,"audio":0,"video":1}]",
        "county=Alpha from=2023-03-15 to=- | checklists=1 | individuals=6 | frequency=50% | first=Mar 15, 2023 | last=Mar 15, 2023 | strip=Alpha · From Mar 15, 2023 · Showing 1 of 5 checklists | graph=[{"key":"2023-03","individuals":6,"checklists":2,"photo":0,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":0,"photo":0,"audio":1,"video":0},{"key":"2023-07","individuals":0,"checklists":0,"photo":1,"audio":0,"video":0},{"key":"2023-08","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-09","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-10","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-11","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-12","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2024-01","individuals":0,"checklists":0,"photo":0,"audio":0,"video":1}]",
        "county=Alpha from=- to=2023-06-30 | checklists=2 | individuals=8 | frequency=100% | first=Mar 1, 2023 | last=Mar 15, 2023 | strip=Alpha · Through Jun 30, 2023 · Showing 2 of 5 checklists | graph=[{"key":"2023-03","individuals":8,"checklists":3,"photo":1,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":0,"photo":0,"audio":1,"video":0}]",
        "county=Alpha from=2023-03-15 to=2023-06-30 | checklists=1 | individuals=6 | frequency=100% | first=Mar 15, 2023 | last=Mar 15, 2023 | strip=Alpha · Mar 15, 2023 – Jun 30, 2023 · Showing 1 of 5 checklists | graph=[{"key":"2023-03","individuals":6,"checklists":2,"photo":0,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":0,"photo":0,"audio":1,"video":0}]",
        "county=Alpha from=2023-07-01 to=2023-07-01 | checklists=null | individuals=null | frequency=null | first=null | last=null | strip=Alpha · Jul 1, 2023 – Jul 1, 2023 · Showing 0 of 5 checklists | graph=[]",
        "county=Alpha from=2025-01-01 to=- | checklists=null | individuals=null | frequency=null | first=null | last=null | strip=Alpha · From Jan 1, 2025 · Showing 0 of 5 checklists | graph=[]",
        "county=Beta from=- to=- | checklists=2 | individuals=3 | frequency=67% | first=Jun 30, 2023 | last=Jul 1, 2023 | strip=Beta · Showing 2 of 5 checklists | graph=[{"key":"2023-03","individuals":0,"checklists":0,"photo":1,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":1,"photo":0,"audio":1,"video":0},{"key":"2023-07","individuals":3,"checklists":1,"photo":1,"audio":0,"video":0},{"key":"2023-08","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-09","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-10","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-11","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-12","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2024-01","individuals":0,"checklists":0,"photo":0,"audio":0,"video":1}]",
        "county=Beta from=2023-03-15 to=- | checklists=2 | individuals=3 | frequency=67% | first=Jun 30, 2023 | last=Jul 1, 2023 | strip=Beta · From Mar 15, 2023 · Showing 2 of 5 checklists | graph=[{"key":"2023-06","individuals":0,"checklists":1,"photo":0,"audio":1,"video":0},{"key":"2023-07","individuals":3,"checklists":1,"photo":1,"audio":0,"video":0},{"key":"2023-08","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-09","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-10","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-11","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-12","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2024-01","individuals":0,"checklists":0,"photo":0,"audio":0,"video":1}]",
        "county=Beta from=- to=2023-06-30 | checklists=1 | individuals=- | frequency=50% | first=Jun 30, 2023 | last=Jun 30, 2023 | strip=Beta · Through Jun 30, 2023 · Showing 1 of 5 checklists | graph=[{"key":"2023-03","individuals":0,"checklists":0,"photo":1,"audio":0,"video":0},{"key":"2023-04","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-05","individuals":0,"checklists":0,"photo":0,"audio":0,"video":0},{"key":"2023-06","individuals":0,"checklists":1,"photo":0,"audio":1,"video":0}]",
        "county=Beta from=2023-03-15 to=2023-06-30 | checklists=1 | individuals=- | frequency=50% | first=Jun 30, 2023 | last=Jun 30, 2023 | strip=Beta · Mar 15, 2023 – Jun 30, 2023 · Showing 1 of 5 checklists | graph=[]",
        "county=Beta from=2023-07-01 to=2023-07-01 | checklists=1 | individuals=3 | frequency=100% | first=Jul 1, 2023 | last=Jul 1, 2023 | strip=Beta · Jul 1, 2023 – Jul 1, 2023 · Showing 1 of 5 checklists | graph=[]",
        "county=Beta from=2025-01-01 to=- | checklists=null | individuals=null | frequency=null | first=null | last=null | strip=Beta · From Jan 1, 2025 · Showing 0 of 5 checklists | graph=[]",
      ]
    `)
  })
})
