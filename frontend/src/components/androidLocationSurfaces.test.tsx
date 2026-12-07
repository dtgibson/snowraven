// @vitest-environment jsdom
//
// QA-92 (first-run-setup-flow schema.md sections 20.6 and 23.2): the five
// location controls on Android, read through the REAL platform module and the
// REAL predicate, with only the os plugin's probe ('android') and the branch
// switch mocked. The branch is mocked to each value in turn, so every row but
// the last is green on both sides of the flip and landed with the code it
// tests. The last, "as committed" (the constant is 'A' and the predicate true
// at it), landed with the flip commit and is the one row that reads the
// committed value.
//
// The controls, each rendered through the smallest component that owns it:
//   the Map Explorer's location button and its filters' Use my location
//   (MapExplorer), Use my location on Settings' Default Location card
//   (Settings), My location in the Targets chooser (TargetsAnchorChooser), and
//   the Weather tab's Current (WeatherForecastPanel). Plan with no place chosen
//   and the Weather tab's introductory sentence ride with the last.
//
// "The WebView's geolocation" is navigator.geolocation, the one request the
// Android arm of lib/location.ts makes under 'A'. It is stubbed with spies so
// a call is counted; the geolocation plugin and the native command are mocked
// so a call to either would be counted too, and neither may ever be named.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createRef, type ReactNode } from 'react'
import type { ObservationEntry } from '../types'

// ── The platform: the real platform.ts over a mocked os probe ────────────────
const os = vi.hoisted(() => ({ name: 'android' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: vi.fn(() => os.name) }))
const invokeMock = vi.hoisted(() => vi.fn<(cmd: string, args?: unknown) => Promise<unknown>>(async () => undefined))
vi.mock('@tauri-apps/api/core', () => ({ invoke: invokeMock }))
const geoPlugin = vi.hoisted(() => ({
  checkPermissions: vi.fn(), requestPermissions: vi.fn(), getCurrentPosition: vi.fn(),
}))
vi.mock('@tauri-apps/plugin-geolocation', () => geoPlugin)
const branch = vi.hoisted(() => ({ value: 'B' as 'A' | 'B' }))
vi.mock('../lib/androidLocation', () => ({ get ANDROID_LOCATION_BRANCH() { return branch.value } }))

// ── Below the components: maps, network, disk (the owning suites' mocks) ─────
vi.mock('react-map-gl/maplibre', () => ({
  useMap: () => ({ current: null }),
  Marker: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Source: ({ children }: { children?: ReactNode }) => <>{children}</>,
  Layer: () => null,
}))
vi.mock('./SnowMap', () => ({ SnowMap: ({ children }: { children?: ReactNode }) => <div data-testid="snowmap">{children}</div> }))
vi.mock('./PredictMap', () => ({ PredictMap: () => <div data-testid="predict-map" /> }))
vi.mock('./AtlasLayer', () => ({ AtlasLayer: () => null }))
vi.mock('./map/CountyLayer', () => ({ CountyLayer: () => null }))
vi.mock('./map/SightingMarkers', () => ({ SightingMarkers: () => null }))
vi.mock('./map/HotspotMarkers', () => ({ HotspotMarkers: () => null }))
vi.mock('./map/TargetMarkers', () => ({ TargetMarkers: () => null }))
vi.mock('./map/NearbyLiferMarkers', () => ({ NearbyLiferMarkers: () => null }))
vi.mock('./map/BasemapDesaturation', () => ({ BasemapDesaturation: () => null }))
vi.mock('./map/SharePopup', () => ({ SharePopup: () => null }))
vi.mock('./map/MapControls', () => ({
  MapEffects: () => null, BoundsTracker: () => null, DetectedLocationPin: () => null,
  CenterPinDropper: () => null, CenterPin: () => null,
}))
vi.mock('../lib/useHotspotSet', () => ({ useHotspotSet: () => ({ isPublicHotspot: () => false }) }))
vi.mock('../lib/useCountyCompleteness', () => ({
  useCountyCompleteness: () => ({
    summaryFor: () => null, resultFor: () => null,
    onViewportCounties: () => {}, requestCounty: () => {},
  }),
  EBIRD_NO_KEY_MESSAGE: 'no key',
}))
vi.mock('../lib/transport', () => ({
  transport: {
    get: vi.fn().mockResolvedValue([]),
    post: vi.fn().mockResolvedValue({ codes: {} }),
    getReplayable: vi.fn().mockResolvedValue({ data: [], replayedAt: null }),
  },
  TransportError: class extends Error {},
}))
vi.mock('../lib/clipboard', () => ({ copyText: vi.fn().mockResolvedValue(true) }))
vi.mock('../lib/storage', () => ({
  storage: {
    getFilesStatus: vi.fn(async () => ({ ebird: true, ml: true })),
    getApiKey: vi.fn().mockResolvedValue('k'),
    getSetting: vi.fn().mockResolvedValue(null),
    setSetting: vi.fn().mockResolvedValue(undefined),
    deleteSetting: vi.fn().mockResolvedValue(undefined),
    setApiKey: vi.fn().mockResolvedValue(undefined),
    deleteApiKey: vi.fn().mockResolvedValue(undefined),
    writeFile: vi.fn().mockResolvedValue(undefined),
    deleteFile: vi.fn().mockResolvedValue(undefined),
  },
}))
const OBS: ObservationEntry[] = [{
  submissionId: 'S900000001', commonName: "Steller's Jay", scientificName: 'Cyanocitta stelleri',
  date: '2026-05-01', location: 'Demo Park', locationId: 'L900000001',
  latitude: 37.9, longitude: -122.24,
  county: 'Alameda',
  count: 2, breedingCode: null, speciesComments: '', catalogIds: [],
  stateProvince: 'US-CA',
}]
vi.mock('../lib/observationsCache', () => ({
  loadEbirdObservations: vi.fn(async () => ({ observations: OBS })),
  clearEbirdObservationsCache: vi.fn(),
}))
vi.mock('../lib/mlExportCache', () => ({
  loadMLExport: vi.fn(async () => ({ rows: [{ format: 'Photo' }], mediaMap: {} })),
  clearMLExportCache: vi.fn(),
}))
vi.mock('../lib/networkCache', () => ({ clearNetworkCache: vi.fn() }))
vi.mock('../lib/importMechanism', () => ({ activeImportMechanism: () => 'input', pickCsvViaDialog: vi.fn() }))
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: vi.fn() }))

import { MapExplorer } from './MapExplorer'
import { Settings } from './Settings'
import { TargetsAnchorChooser } from './targets/TargetsAnchorChooser'
import { WeatherForecastPanel } from './WeatherForecastPanel'
import { PLAN_COPY } from '../lib/planCopy'
import { DEFAULT_TAB_ORDER, type ConfigurableTab } from '../lib/tabLayout'
import type { AnchorState } from '../lib/targets/useDistanceAnchor'
import { CHOOSER_MY_LOCATION } from '../lib/targets/targetsCopy'
import { isAndroid } from '../lib/platform'
import { showLocationControls } from '../lib/platformGates'
import { widgetsSupported } from '../lib/widgets/widgetHandover'
import { alertsSupported } from '../lib/alerts/alertsState'
import { readSource, stripComments } from '../test/sourceScan'

const win = window as unknown as Record<string, unknown>

// ── The WebView's geolocation, counted ───────────────────────────────────────
const webGeo = {
  getCurrentPosition: vi.fn<(ok: PositionCallback, fail?: PositionErrorCallback | null, o?: PositionOptions) => void>(),
  watchPosition: vi.fn(() => 1),
  clearWatch: vi.fn(),
}
function webGeoCalls(): number {
  return webGeo.getCurrentPosition.mock.calls.length + webGeo.watchPosition.mock.calls.length
}
function expectNoOtherLocationRoute() {
  for (const f of Object.values(geoPlugin)) expect(f).not.toHaveBeenCalled()
  expect(invokeMock.mock.calls.filter(c => c[0] === 'get_location' || c[0] === 'location_authorization')).toEqual([])
}

beforeEach(() => {
  os.name = 'android'
  win['__TAURI_INTERNALS__'] = {}
  // A position request that never answers: a counted call is all a row needs.
  webGeo.getCurrentPosition.mockImplementation(() => {})
  Object.defineProperty(navigator, 'geolocation', { value: webGeo, configurable: true })
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  delete win['__TAURI_INTERNALS__']
  delete (navigator as unknown as Record<string, unknown>).geolocation
  branch.value = 'B'
  os.name = 'android'
})

// ── Renderers ────────────────────────────────────────────────────────────────
function renderMap() {
  return render(
    <MapExplorer
      onGoToSettings={() => {}}
      onNavigateToMediaList={() => {}}
      keysVersion={0}
      isFullscreen={false}
      onToggleFullscreen={() => {}}
      onOpenSpecies={() => {}}
    />,
  )
}
/** Past the saved export's load, on a centre view, where both map controls can render. */
async function mapOnHotspots() {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Hotspots' })).toBeTruthy())
  fireEvent.click(screen.getByRole('button', { name: 'Hotspots' }))
  // The fullscreen toggle is in the same corner row as the location button and
  // renders on every platform, so it marks that the row has drawn.
  await waitFor(() => expect(screen.getByRole('button', { name: 'Enter fullscreen' })).toBeTruthy())
  await waitFor(() => expect(screen.getByTestId('snowmap')).toBeTruthy())
}
const mapLocateBtn = () => screen.queryByRole('button', { name: 'Center the map on my location' })
const filtersLocateBtn = () => screen.queryByRole('button', { name: 'Use my location' })

function renderSettings() {
  return render(
    <Settings
      onOpenHelp={vi.fn()}
      onRunSetup={vi.fn()}
      textScale={1}
      onTextScaleChange={vi.fn()}
      tabOrder={[...DEFAULT_TAB_ORDER]}
      tabHidden={new Set<ConfigurableTab>()}
      onReorder={vi.fn()}
      onToggleVisibility={vi.fn()}
      onRestoreDefaults={vi.fn()}
      disableEmbeddedMedia={false}
      embeddedMediaPreferenceSaving={false}
      embeddedMediaPreferenceError={null}
      onDisableEmbeddedMediaChange={vi.fn()}
    />,
  )
}
/** The Default Location card's body: the description, the location control and the number fields. */
async function defaultLocationCard(): Promise<HTMLElement> {
  const desc = await screen.findByText(/Set a home location for the Map Explorer\./)
  return desc.parentElement as HTMLElement
}

function anchorState(): AnchorState {
  return {
    anchor: null, kind: null, name: null, hasDefault: true, locating: false, error: null, errorSeq: 0,
    chooseDevice: vi.fn(async () => false), chooseDefault: vi.fn(), choosePlace: vi.fn(),
  }
}
function renderChooser() {
  return render(
    <TargetsAnchorChooser
      id="sr-test-anchor"
      anchor={anchorState()}
      places={[]}
      triggerRef={createRef<HTMLButtonElement>()}
      onClose={vi.fn()}
    />,
  )
}
const myLocationOption = () => within(screen.getByRole('dialog')).queryByRole('button', { name: new RegExp('^' + CHOOSER_MY_LOCATION) })

const currentBtn = () => screen.queryByRole('button', { name: 'Get current weather and tide for my location' })
/** The Weather tab's introductory sentence: the paragraph under "Now, or any time ahead". */
function weatherIntro(): string {
  const heading = screen.getByText('Now, or any time ahead')
  const p = heading.nextElementSibling
  expect(p?.tagName).toBe('P')
  return (p as HTMLElement).textContent ?? ''
}

// ── The configuration itself ─────────────────────────────────────────────────
describe('the Android configuration this file runs in', () => {
  it('is Android through the real platform module, with the predicate following the mocked branch', () => {
    expect(isAndroid()).toBe(true)
    branch.value = 'A'
    expect(showLocationControls()).toBe(true)
    branch.value = 'B'
    expect(showLocationControls()).toBe(false)
  })
})

// ── The five controls, under each branch ─────────────────────────────────────
describe.each(['A', 'B'] as const)('under branch %s', b => {
  const shown = b === 'A'
  beforeEach(() => { branch.value = b })

  it(`the Map Explorer's location button and its filters' Use my location are ${shown ? 'present' : 'absent'}; mounting asks nothing`, async () => {
    renderMap()
    await mapOnHotspots()
    if (shown) {
      await waitFor(() => expect(mapLocateBtn()).toBeTruthy())
      expect(filtersLocateBtn()).toBeTruthy()
    } else {
      expect(mapLocateBtn()).toBeNull()
      expect(filtersLocateBtn()).toBeNull()
    }
    expect(webGeoCalls()).toBe(0)
    expectNoOtherLocationRoute()
  })

  it(`Use my location on the Default Location card is ${shown ? 'present' : 'absent'}; mounting asks nothing`, async () => {
    renderSettings()
    const card = await defaultLocationCard()
    // The card's own fields render on every platform, so the card is live.
    expect(within(card).getAllByRole('spinbutton').length).toBeGreaterThan(0)
    if (shown) expect(within(card).getByRole('button', { name: 'Use my location' })).toBeTruthy()
    else expect(within(card).queryByRole('button', { name: 'Use my location' })).toBeNull()
    expect(webGeoCalls()).toBe(0)
    expectNoOtherLocationRoute()
  })

  it(`My location in the Targets chooser is ${shown ? 'present, and its first option' : 'absent'}; mounting asks nothing`, async () => {
    renderChooser()
    const dialog = screen.getByRole('dialog')
    if (shown) {
      const mine = myLocationOption()
      expect(mine).toBeTruthy()
      const first = within(dialog).getAllByRole('button')[0]
      expect(first).toBe(mine)
      await waitFor(() => expect(document.activeElement).toBe(mine))
    } else {
      expect(myLocationOption()).toBeNull()
    }
    expect(webGeoCalls()).toBe(0)
    expectNoOtherLocationRoute()
  })

  it(`the Weather tab's Current is ${shown ? 'present' : 'absent'}; mounting asks nothing`, async () => {
    renderWeather()
    expect(screen.getByRole('button', { name: PLAN_COPY.entryAria })).toBeTruthy()
    if (shown) expect(currentBtn()).toBeTruthy()
    else expect(currentBtn()).toBeNull()
    // A turn for any mount effect that could ask.
    await act(async () => { await Promise.resolve() })
    expect(webGeoCalls()).toBe(0)
    expectNoOtherLocationRoute()
  })

  // Under 'B' two mechanisms keep Plan from asking: the predicate in
  // openPredict and the Android arm of getCurrentLocation, which answers
  // 'unavailable' under 'B' without a call. Forcing the predicate true leaves
  // this row green for that reason; the outcome it states is the one QA-92
  // names, and lib/location.android.test.ts pins the second mechanism alone.
  it(`Plan with no place chosen ${shown ? 'calls the location request once' : 'makes no request'}`, async () => {
    renderWeather()
    fireEvent.click(screen.getByRole('button', { name: PLAN_COPY.entryAria }))
    await waitFor(() => expect(screen.getByLabelText('Search for a place')).toBeTruthy())
    if (shown) {
      await waitFor(() => expect(webGeo.getCurrentPosition).toHaveBeenCalledTimes(1))
    } else {
      await act(async () => { await Promise.resolve() })
      expect(webGeo.getCurrentPosition).not.toHaveBeenCalled()
    }
    expect(webGeo.watchPosition).not.toHaveBeenCalled()
    expectNoOtherLocationRoute()
  })
})

function renderWeather() {
  return render(<WeatherForecastPanel />)
}

// ── The Weather tab's introductory sentence ──────────────────────────────────
describe("the Weather tab's introductory sentence", () => {
  function introIn(config: { tauri: boolean; os?: string }, b: 'A' | 'B' = 'B'): string {
    if (config.tauri) win['__TAURI_INTERNALS__'] = {}
    else delete win['__TAURI_INTERNALS__']
    os.name = config.os ?? 'android'
    branch.value = b
    renderWeather()
    const text = weatherIntro()
    cleanup()
    return text
  }

  it("under 'A' equals the sentence every other platform shows; under 'B' it is the Android variant", () => {
    const others = [
      introIn({ tauri: false }),
      introIn({ tauri: true, os: 'macos' }),
      introIn({ tauri: true, os: 'ios' }),
      introIn({ tauri: true, os: 'windows' }),
    ]
    // Every other platform shows one sentence.
    expect(new Set(others).size).toBe(1)
    const androidA = introIn({ tauri: true, os: 'android' }, 'A')
    const androidB = introIn({ tauri: true, os: 'android' }, 'B')
    expect(androidA).toBe(others[0])
    // The control: the 'B' variant differs, so the equality above is not vacuous.
    expect(androidB).not.toBe(others[0])
    expect(androidB.length).toBeGreaterThan(0)
  })
})

// ── The link landing cannot be reached on Android (section 23.2) ─────────────
describe("the Map Explorer's link landing is reached only through the link controller, behind widgetsSupported()", () => {
  // Every shipped importer of lib/links/linkController, comments stripped.
  const LINK_IMPORT = /import\(\s*['"][./]*(?:lib\/)?links\/linkController['"]\s*\)|from\s+['"][^'"]*links\/linkController['"]/g

  /** The text between an import and the nearest `useEffect(() => {` before it. */
  function effectBodyBefore(src: string, at: number): string {
    const open = src.lastIndexOf('useEffect(() => {', at)
    expect(open).toBeGreaterThanOrEqual(0)
    return src.slice(open + 'useEffect(() => {'.length, at)
  }

  it('the comment strip is proven: an import named only inside a comment is not counted', () => {
    const fixture = [
      '// void import(\'./lib/links/linkController\')',
      '/* import { bootLinkController } from \'./lib/links/linkController\' */',
      'const x = 1',
    ].join('\n')
    expect(fixture.match(LINK_IMPORT)?.length).toBe(2)
    expect(stripComments(fixture).match(LINK_IMPORT)).toBeNull()
  })

  it('App.tsx imports it only dynamically, inside an effect whose first statement returns unless widgetsSupported()', () => {
    const src = stripComments(readSource('App.tsx'))
    const sites = [...src.matchAll(LINK_IMPORT)]
    expect(sites.length).toBe(1)
    for (const m of sites) {
      expect(m[0].startsWith('import(')).toBe(true)
      const body = effectBodyBefore(src, m.index!)
      expect(body.trimStart().startsWith('if (!widgetsSupported()) return')).toBe(true)
    }
  })

  it("the one other importer, the Alerts controller, is itself imported only behind alertsSupported()", () => {
    const alerts = stripComments(readSource('lib/alerts/alertsController.ts'), false)
    expect([...alerts.matchAll(LINK_IMPORT)].every(m => m[0].startsWith('import('))).toBe(true)
    const app = stripComments(readSource('App.tsx'))
    const ALERTS_IMPORT = /import\(\s*['"]\.\/lib\/alerts\/alertsController['"]\s*\)|from\s+['"][^'"]*alerts\/alertsController['"]/g
    const sites = [...app.matchAll(ALERTS_IMPORT)]
    expect(sites.length).toBe(1)
    for (const m of sites) {
      expect(m[0].startsWith('import(')).toBe(true)
      expect(effectBodyBefore(app, m.index!).trimStart().startsWith('if (!alertsSupported()) return')).toBe(true)
    }
  })

  it('no other shipped file imports the link controller or the Alerts controller', async () => {
    const { strippedShippedSources } = await import('../test/sourceScan')
    const linkImporters: string[] = []
    const alertsImporters: string[] = []
    for (const [rel, src] of strippedShippedSources()) {
      if (rel === 'lib/links/linkController.ts') continue
      if (src.match(LINK_IMPORT)) linkImporters.push(rel)
      if (rel !== 'lib/alerts/alertsController.ts' && /alerts\/alertsController['"]/.test(src)) alertsImporters.push(rel)
    }
    expect(linkImporters.sort()).toEqual(['App.tsx', 'lib/alerts/alertsController.ts'])
    expect(alertsImporters).toEqual(['App.tsx'])
  })

  it.each(['A', 'B'] as const)("both gates are false on Android under branch %s", b => {
    branch.value = b
    expect(widgetsSupported()).toBe(false)
    expect(alertsSupported()).toBe(false)
  })
})

// ── As committed (the Android location flip) ────────────────────────────────
// The one row in this file that reads the real constant rather than the mock:
// the shipped switch is 'A', and the predicate, read through the real platform
// module at that value, shows the location controls on Android.
describe('as committed', () => {
  it("the shipped switch is 'A', and on Android the predicate is true at it", async () => {
    const actual = await vi.importActual<typeof import('../lib/androidLocation')>('../lib/androidLocation')
    expect(actual.ANDROID_LOCATION_BRANCH).toBe('A')
    branch.value = actual.ANDROID_LOCATION_BRANCH
    expect(isAndroid()).toBe(true)
    expect(showLocationControls()).toBe(true)
  })
})
