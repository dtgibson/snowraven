// @vitest-environment jsdom
/// <reference types="node" />
//
// map-explorer-species-count: every species figure on My Sightings and on a
// visited hotspot counts the way a life list does (a form that does not count is
// dropped, subspecies fold), and the Species tile alone also leaves out the
// escapees Statistics has confirmed (D-01).
//
// The REAL MapExplorer with both REAL marker layers, so the two popups are read
// as drawn; only maplibre, the network and disk are mocked. The popups are opened
// from the in-view rows. No layout is measured here (jsdom has none).

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { ObservationEntry } from '../types'
import type { LocationGroup } from '../lib/mapExplorerTypes'

vi.mock('react-map-gl/maplibre', () => ({
  useMap: () => ({ current: undefined }),
  Marker: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children?: ReactNode }) => <div data-testid="popup">{children}</div>,
  Source: ({ children }: { children?: ReactNode }) => <>{children}</>,
  Layer: () => null,
}))
vi.mock('../lib/mapPins', async (importOriginal) => {
  const fakeImg = { width: 1, height: 1, data: new Uint8ClampedArray(4) }
  return {
    ...(await importOriginal<typeof import('../lib/mapPins')>()),
    teardropImageData: () => fakeImg,
    modeTeardropImageData: () => fakeImg,
  }
})
vi.mock('./SnowMap', () => ({ SnowMap: ({ children }: { children?: ReactNode }) => <div>{children}</div> }))
vi.mock('./AtlasLayer', () => ({ AtlasLayer: () => null }))
vi.mock('./map/CountyLayer', () => ({ CountyLayer: () => null }))
vi.mock('./map/TargetMarkers', () => ({ TargetMarkers: () => null }))
vi.mock('./map/NearbyLiferMarkers', () => ({ NearbyLiferMarkers: () => null }))
vi.mock('./map/BasemapDesaturation', () => ({ BasemapDesaturation: () => null }))
vi.mock('./map/SharePin', () => ({ SharePin: () => null }))
vi.mock('./map/SharePopup', () => ({ SharePopup: () => null }))
vi.mock('./map/SearchedAreaLayer', () => ({ SearchedAreaLayer: () => null }))
vi.mock('./map/MapControls', () => ({
  MapEffects: () => null, BoundsTracker: () => null, DetectedLocationPin: () => null,
  CenterPinDropper: () => null, CenterPin: () => null,
}))
vi.mock('../lib/useHotspotSet', () => ({ useHotspotSet: () => ({ isHotspot: () => true }) }))
vi.mock('../lib/useCountyCompleteness', async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  useCountyCompleteness: () => null,
}))

/** The real sightings layer, with the places handed to it observable. */
const drawn = vi.hoisted(() => ({ locations: [] as LocationGroup[] }))
vi.mock('./map/SightingMarkers', async (importOriginal) => {
  const real = await importOriginal<typeof import('./map/SightingMarkers')>()
  return {
    SightingMarkers: (props: Parameters<typeof real.SightingMarkers>[0]) => {
      drawn.locations = props.locations
      return <real.SightingMarkers {...props} />
    },
  }
})

const state = vi.hoisted(() => ({
  observations: [] as unknown[],
  store: null as unknown,
  hotspots: [] as { locId: string; locName: string; lat: number; lng: number }[],
}))
vi.mock('../lib/transport', () => ({
  transport: {
    get: vi.fn(async (path: string) => (path === '/map/hotspots' ? state.hotspots : [])),
    post: vi.fn(async () => ({ codes: {} })),
  },
  TransportError: class extends Error {},
}))
vi.mock('../lib/storage', () => ({
  storage: {
    getApiKey: vi.fn(async () => 'FAKE0000'),
    getSetting: vi.fn(async (key: string) => (key === 'exotic-provenance-v1' ? state.store : null)),
    setSetting: vi.fn(async () => {}),
    getFilesStatus: vi.fn(async () => ({ ebird: true, ml: false })),
  },
}))
vi.mock('../lib/observationsCache', () => ({
  loadEbirdObservations: vi.fn(async () => ({ observations: state.observations })),
}))
vi.mock('../lib/mlExportCache', () => ({ loadMLExport: vi.fn(async () => ({ rows: [], mediaMap: {} })) }))

import { MapExplorer } from './MapExplorer'
import { transport } from '../lib/transport'
import { parseEbirdObservations } from '../lib/parseEbirdObservations'
import { computeLifeList, filterObservations } from '../lib/birdingStats'
import { NO_COUNTED_SIGHTING_NOTE } from '../lib/exoticCopy'
import { _resetProvenanceCacheForTests } from '../lib/exoticProvenanceCache'

function obs(commonName: string, over: Partial<ObservationEntry> = {}): ObservationEntry {
  return {
    submissionId: 'S9000000001', commonName, scientificName: 'Sci name', date: '2026-05-01',
    location: 'Test Marsh', locationId: 'L1', latitude: 37.9, longitude: -122.24, county: 'Alameda',
    count: 1, breedingCode: null, speciesComments: '', catalogIds: [], stateProvince: 'US-CA',
    ...over,
  }
}

const SLASH = 'Greater/Lesser Scaup'
const SPUH = 'gull sp.'
const HYBRID = 'Mallard x American Black Duck (hybrid)'
const ESCAPEE = 'Muscovy Duck'
const POND = { submissionId: 'S9000000002', location: 'Test Pond', locationId: 'L2', latitude: 37.8 }

// Test Marsh: two forms of one species, an escapee, a slash, a spuh and a hybrid.
// Test Pond: a second species, and the fold's parent again.
const MIXED = [
  obs('Dark-eyed Junco (Oregon)'), obs('Dark-eyed Junco (Slate-colored)'),
  obs(ESCAPEE), obs(SLASH), obs(SPUH), obs(HYBRID),
  obs('American Crow', POND), obs('Dark-eyed Junco', POND),
]

// Statistics' stored answer: the one checklist carrying the escapee was consulted.
const ESCAPEE_STORE = {
  version: 1,
  checklists: { S9000000001: 1_750_000_000_000 },
  order: ['S9000000001'],
  species: { musduc: { seen: ['X|DNC'], n: 1, at: 1_750_000_000_000 } },
  speciesOrder: ['musduc'],
  excludedNames: [ESCAPEE],
}

async function renderMap() {
  render(
    <MapExplorer
      onGoToSettings={() => {}} onNavigateToMediaList={() => {}} keysVersion={0}
      isFullscreen={false} onToggleFullscreen={() => {}} onOpenSpecies={() => {}}
    />,
  )
  return await screen.findByRole('combobox', { name: 'Species' }) as HTMLInputElement
}

/** The sidebar stat drawn directly above its label. */
function statValue(label: string): string {
  const labelDiv = screen.getAllByText(label).find(el => el.previousElementSibling !== null)!
  return labelDiv.previousElementSibling!.textContent ?? ''
}

function row(panelId: string, place: string): HTMLButtonElement {
  return [...document.getElementById(panelId)!.querySelectorAll('button')]
    .find(b => b.textContent?.includes(place))!
}

/** Opens a place's popup from its Sightings in view row and returns its text. */
function sightingPopup(place: string): string {
  fireEvent.click(row('sr-inview-sightings', place))
  return screen.getByTestId('popup').textContent ?? ''
}

function pickSpecies(input: HTMLInputElement, name: string) {
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: name } })
  fireEvent.click(within(screen.getByRole('listbox')).getAllByRole('option').find(o => o.textContent?.includes(name))!)
  expect(input.value).toBe(name)
}

beforeEach(() => {
  state.observations = MIXED
  state.store = null
  state.hotspots = []
  drawn.locations = []
  _resetProvenanceCacheForTests()
})
afterEach(() => { cleanup(); vi.clearAllMocks() })

describe('My Sightings counts species the way a life list does', () => {
  it('no sightings at all: the tile reads 0 and no note is drawn', async () => {
    state.observations = []
    await renderMap()
    expect([statValue('Locations'), statValue('Species'), statValue('Obs')]).toEqual(['0', '0', '0'])
    expect(screen.queryByText(NO_COUNTED_SIGHTING_NOTE)).toBeNull()
  })

  it('the tile, the in-view rows and the popup drop a slash, a spuh and a hybrid and fold two forms', async () => {
    await renderMap()
    // Junco, crow, and the duck nothing has confirmed as an escapee.
    expect(statValue('Species')).toBe('3')
    // Places and observations still count every row.
    expect([statValue('Locations'), statValue('Obs')]).toEqual(['2', '8'])
    expect(row('sr-inview-sightings', 'Test Marsh').textContent).toContain('6 observations · 2 species')
    expect(row('sr-inview-sightings', 'Test Pond').textContent).toContain('2 observations · 2 species')

    const popup = sightingPopup('Test Marsh')
    expect(popup).toContain('6 observations')
    expect(popup).toMatch(/Species seen hereDark-eyed JuncoMuscovy Duck$/)
    expect(screen.queryByText(NO_COUNTED_SIGHTING_NOTE)).toBeNull()
  })

  it("the popup's \"+N more species\" is the counted species past the five it names", async () => {
    const seven = ['American Crow', 'American Robin', 'Blue Jay', 'Canada Goose', 'Mallard', 'Osprey', 'Killdeer']
    state.observations = [obs(SLASH), obs(SPUH), ...seven.map(n => obs(n)), obs('Canada Goose (moffitti/maxima)')]
    await renderMap()
    const popup = sightingPopup('Test Marsh')
    for (const n of seven.slice(0, 5)) expect(popup).toContain(n)
    expect(popup).toMatch(/\+2 more species$/)
  })

  it('a confirmed escapee leaves the tile and stays in its place figures, with no request', async () => {
    state.store = ESCAPEE_STORE
    await renderMap()
    await waitFor(() => expect(statValue('Species')).toBe('2'))
    expect(row('sr-inview-sightings', 'Test Marsh').textContent).toContain('6 observations · 2 species')
    expect(sightingPopup('Test Marsh')).toContain(ESCAPEE)
    const paths = vi.mocked(transport.get).mock.calls.map(c => String(c[0]))
    expect(paths.filter(p => p.startsWith('/checklists'))).toEqual([])
  })
})

describe('the Species filter on a name that does not count', () => {
  it('the note sits in the scrolling filters, never in the pinned stats footer', async () => {
    pickSpecies(await renderMap(), SLASH)
    const scroller = (el: Element | null): Element | null => {
      while (el && (el as HTMLElement).style.overflowY !== 'auto') el = el.parentElement
      return el
    }
    const scroll = scroller(document.getElementById('sr-map-filter-panel'))!
    expect(scroll).not.toBeNull()
    expect(scroll.contains(screen.getByText(NO_COUNTED_SIGHTING_NOTE))).toBe(true)
    // Outside the scrolling area the panel holds the three figures and no more.
    const pinned = [...scroll.parentElement!.children].filter(el => el !== scroll)
    expect(pinned.map(el => el.textContent)).toEqual(['1Locations0Species1Obs'])
  })

  it.each([SLASH, SPUH, HYBRID])('%s: the sighting stays, the figures read 0 and both places say why', async (name) => {
    pickSpecies(await renderMap(), name)
    expect([statValue('Locations'), statValue('Species'), statValue('Obs')]).toEqual(['1', '0', '1'])
    expect(row('sr-inview-sightings', 'Test Marsh').textContent).toContain('1 observation · 0 species')
    expect(screen.getAllByText(NO_COUNTED_SIGHTING_NOTE)).toHaveLength(1)
    const popup = sightingPopup('Test Marsh')
    expect(popup).toContain('1 observation')
    expect(popup.endsWith(`Species seen here${NO_COUNTED_SIGHTING_NOTE}`), popup).toBe(true)
  })

  it('an escapee: the tile reads 0 and says why, and the popup still names the bird', async () => {
    state.store = ESCAPEE_STORE
    const input = await renderMap()
    await waitFor(() => expect(statValue('Species')).toBe('2'))
    pickSpecies(input, ESCAPEE)
    expect(statValue('Species')).toBe('0')
    expect(row('sr-inview-sightings', 'Test Marsh').textContent).toContain('1 observation · 1 species')
    expect(sightingPopup('Test Marsh')).toMatch(/Species seen hereMuscovy Duck$/)
    expect(screen.getAllByText(NO_COUNTED_SIGHTING_NOTE)).toHaveLength(1)
  })
})

describe('a visited hotspot has one species figure', () => {
  it('"species recorded" and the in-view row equal "My species", escapee included', async () => {
    state.store = ESCAPEE_STORE
    state.hotspots = [
      { locId: 'L1', locName: 'Test Marsh', lat: 37.9, lng: -122.24 },
      { locId: 'L3', locName: 'Test Slough', lat: 37.85, lng: -122.2 },
    ]
    // Visited, with nothing recorded there that counts.
    state.observations = [...MIXED, obs(SLASH, { submissionId: 'S9000000003', location: 'Test Slough', locationId: 'L3' })]
    await renderMap()
    fireEvent.click(screen.getByRole('button', { name: 'Hotspots' }))
    fireEvent.change(await screen.findByLabelText('Latitude'), { target: { value: '37.88' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-122.3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Find Hotspots' }))
    await waitFor(() => expect(row('sr-inview-hotspots', 'Test Marsh')).toBeTruthy())

    fireEvent.click(screen.getByRole('button', { name: 'My species' }))
    for (const [place, n, between] of [
      ['Test Marsh', 2, ''], ['Test Slough', 0, 'Only spuh and slash entries so far.'],
    ] as const) {
      const r = row('sr-inview-hotspots', place)
      expect(r.textContent).toContain(`Visited · ${n} species`)
      fireEvent.click(r)
      const popup = screen.getByTestId('popup').textContent ?? ''
      // The mode line, then the visited line, in the one popup.
      expect(popup).toContain(`My species: ${n}${between}${n} species recorded`)
    }
  })
})

describe('the change from counting raw names, over every name eBird publishes', () => {
  it('drops exactly the names eBird does not count, adds none, and folds the rest to their species', async () => {
    // The oracle is the taxonomy's own category data, not the app's predicate: a
    // code counts when it is a species or reports as one. (Whether the predicate
    // itself is right is countableForms.test.ts's subject.)
    const tax = JSON.parse(readFileSync(resolve(import.meta.dirname, '../assets/ebird-taxonomy.json'), 'utf8')) as {
      byCode: Record<string, string>; byCom: Record<string, string>; reportAs: Record<string, string>
    }
    const speciesCodes = new Set(Object.values(tax.byCom))
    const expected = new Map(Object.entries(tax.byCode).map(([code, name]) => {
      const species = speciesCodes.has(code) ? code : tax.reportAs[code]
      return [name, species === undefined ? [] : [tax.byCode[species]]]
    }))
    // One place per name, so before the fix every place read exactly 1.
    state.observations = [...expected.keys()].map((name, i) => obs(name, { locationId: `L${i}`, location: name }))
    await renderMap()
    const got = new Map(drawn.locations.map(l => [l.locName, [...l.species]]))
    expect(got.size).toBe(expected.size)
    const differ = [...expected].filter(([name, want]) => got.get(name)!.join('|') !== want.join('|'))
    expect(differ).toEqual([])
    // Non-vacuity: both sides of the rule are present in the corpus.
    const dropped = [...got.values()].filter(s => s.length === 0).length
    expect(dropped).toBeGreaterThan(0)
    expect(dropped).toBeLessThan(got.size)
    expect(statValue('Species')).toBe(speciesCodes.size.toLocaleString())
  }, 60_000)
})

describe('the demo backup', () => {
  it('the tile equals the life list, and only Sterling Forest SP counts fewer than its raw names', async () => {
    const demo = parseEbirdObservations(readFileSync(
      resolve(import.meta.dirname, '../../../website/demo/snowraven-demo-ebird-backup.csv'), 'utf8'))
    state.observations = demo
    await renderMap()
    expect(statValue('Species')).toBe('149')
    expect(computeLifeList(filterObservations(demo, false))).toHaveLength(149)

    const raw = new Map<string, Set<string>>()
    for (const o of demo) raw.set(o.location, (raw.get(o.location) ?? new Set()).add(o.commonName))
    expect(drawn.locations.map(l => l.locName).sort()).toEqual([...raw.keys()].sort())
    const changed = drawn.locations.filter(l => l.species.size !== raw.get(l.locName)!.size)
    expect(changed.map(l => [l.locName, raw.get(l.locName)!.size, l.species.size]))
      .toEqual([['Sterling Forest SP', 121, 116]])
    expect(row('sr-inview-sightings', 'Sterling Forest SP').textContent).toContain('116 species')
    expect(drawn.locations).toHaveLength(10)
  })
})
