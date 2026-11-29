// @vitest-environment jsdom
// The all-white pigeon figure on the two real tabs (all-white-pigeon-stat,
// schema 14.4's last row): Statistics shows the all-time figure as the last item
// of Frivolous Lists, untouched by its two switches (QA-10); a Species Detail view
// follows Show subspecies and the county and date filters, and is silent at zero
// (QA-13, QA-14); the two agree at the defaults and sum across views (QA-15); the
// setup, loading and error states carry nothing of the feature (QA-22); and a file
// change hides the figure at once, closes an open view, and shows the new file's
// figure once the reload lands (QA-23, QA-24). The tabs, the hotspot hook, the
// figure and the rule are REAL; only storage, the parse, the transport and the
// maps are faked. Every fixture sentence is written fresh.

import { useLayoutEffect } from 'react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ObservationEntry } from '../types'

vi.mock('./SnowMap', () => ({ SnowMap: ({ children }: { children?: ReactNode }) => <div>{children}</div> }))
vi.mock('./SightingsMap', () => ({ SightingsMap: () => <div /> }))
vi.mock('./speciesDetail/SightingsGraph', () => ({ SightingsGraph: () => <div /> }))
vi.mock('./speciesDetail/FirstOfYearChart', () => ({ FirstOfYearChart: () => <div /> }))
vi.mock('react-map-gl/maplibre', () => ({
  Marker: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  useMap: () => ({ current: undefined }),
}))
vi.mock('../lib/useProvenanceLookup', () => ({ useProvenanceLookup: () => new Set<string>() }))
vi.mock('../lib/useExportWeather', () => ({ useExportWeather: () => null }))

const H = vi.hoisted(() => ({
  obs: [] as ObservationEntry[],
  stored: true,
  fail: false,
  hold: null as null | Promise<void>,
  settings: new Map<string, unknown>(),
}))

vi.mock('../lib/storage', () => ({
  storage: {
    getFilesStatus: vi.fn(async () => ({
      ebird: H.stored ? { filename: 'backup.csv', uploadedAt: '2026-01-01' } : null, ml: null,
    })),
    readFile: vi.fn(async () => null),
    getSetting: async (k: string) => (H.settings.has(k) ? H.settings.get(k) : null),
    setSetting: async (k: string, v: unknown) => { H.settings.set(k, v) },
    deleteSetting: async (k: string) => { H.settings.delete(k) },
    getApiKey: vi.fn(async () => null),
  },
}))
vi.mock('../lib/observationsCache', () => ({
  loadEbirdObservations: vi.fn(async () => {
    if (H.hold) await H.hold
    return H.fail ? null : { headerLine: '', observations: H.obs }
  }),
}))
vi.mock('../lib/mlExportCache', () => ({ loadMLExport: vi.fn(async () => null) }))
vi.mock('../lib/transport', () => ({
  transport: {
    get: vi.fn(async () => []),
    post: vi.fn(async () => ({ codes: {}, orders: {}, formCodes: {} })),
  },
  TransportError: class extends Error {},
}))
// Count derivations through the REAL rule.
vi.mock('../lib/allWhitePigeon', async importActual => {
  const actual = await importActual<typeof import('../lib/allWhitePigeon')>()
  return { ...actual, allWhitePigeonReports: vi.fn(actual.allWhitePigeonReports) }
})

import { BirdingStats } from './BirdingStats'
import { SpeciesDetail } from './SpeciesDetail'
import { allWhitePigeonReports } from '../lib/allWhitePigeon'
import { storage } from '../lib/storage'
import { notifyFilesChanged } from '../lib/filesChanged'
import { invalidateHotspotSet } from '../lib/hotspotSet'
import { _resetHotspotRegionCacheForTests } from '../lib/hotspotRegionCache'

let serial = 0
function row(commonName: string, scientificName: string, date: string, county: string, comment: string): ObservationEntry {
  serial += 1
  return {
    submissionId: `S${880000 + serial}`, commonName, scientificName, date, location: 'Harbor wall',
    locationId: `L${serial}`, latitude: null, longitude: null, county, count: 4, breedingCode: null,
    speciesComments: comment, catalogIds: [], stateProvince: 'US-OR', time: '9:15 AM',
    duration: 30, distance: 1, protocol: 'Traveling', numObservers: 1, checklistComments: '',
  }
}
const ROCK = ['Rock Pigeon', 'Columba livia'] as const
const FERAL = ['Rock Pigeon (Feral Pigeon)', 'Columba livia (Feral Pigeon)'] as const
const DATA = (): ObservationEntry[] => [
  row(...ROCK, '2025-03-01', 'Alpha', 'One all white bird with the flock.'),
  row(...FERAL, '2025-06-10', 'Beta', 'A white pigeon again, under the bridge.'),
  row(...FERAL, '2026-01-05', 'Alpha', 'Albino? Hard to tell at that distance.'),
  row(...FERAL, '2026-02-02', 'Alpha', 'Mostly white bird with a gray head.'),
  row(...ROCK, '2026-02-09', 'Beta', ''),
  row('Great Egret', 'Ardea alba', '2025-05-05', 'Alpha', 'All white, as always.'),
  row('American Robin', 'Turdus migratorius', '2025-05-06', 'Beta', ''),
]

const figure = () => document.querySelector<HTMLButtonElement>('.sr-awp-num')
const figureText = () => figure()?.textContent ?? null

beforeEach(() => {
  H.obs = DATA()
  H.stored = true
  H.fail = false
  H.hold = null
  H.settings.clear()
  invalidateHotspotSet()
  _resetHotspotRegionCacheForTests()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

// -- Statistics ---------------------------------------------------------------------

let rafQueue: FrameRequestCallback[] = []
const flushRaf = () => { const b = rafQueue; rafQueue = []; for (const cb of b) cb(performance.now()) }
function stubFrames() {
  rafQueue = []
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { rafQueue.push(cb); return rafQueue.length })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal('requestIdleCallback', () => 0)
  vi.stubGlobal('cancelIdleCallback', () => {})
}
async function computeStats() {
  await waitFor(() => expect(rafQueue.length).toBeGreaterThan(0))
  await act(async () => { flushRaf() })
  await act(async () => { flushRaf() })
}
async function renderStats() {
  stubFrames()
  render(<BirdingStats onGoToSettings={() => {}} onGoToWeather={() => {}} onOpenSpecies={() => {}} />)
  await waitFor(() => expect(screen.getByText('Statistics')).toBeTruthy())
  await computeStats()
  await waitFor(() => expect(screen.getByText('Rainbow Connection')).toBeTruthy())
}

describe('Statistics (QA-10, FR-11, D-55)', () => {
  it('shows the all-time figure as the last item of Frivolous Lists, after Rainbow Connection and a divider', async () => {
    await renderStats()
    await waitFor(() => expect(figureText()).toBe('3'))
    const item = figure()!.closest('.sr-awp')!
    const divider = item.previousElementSibling as HTMLElement
    expect(divider.style.height).toBe('1px')
    expect(divider.previousElementSibling!.textContent).toContain('Rainbow Connection')
    expect(item.nextElementSibling).toBeNull()
    expect(within(item as HTMLElement).getByText('Reports where your species comment describes an all-white pigeon.')).toBeTruthy()
  })
  it('Count all forms and Count escapees leave the figure and its derivation alone', async () => {
    await renderStats()
    await waitFor(() => expect(figureText()).toBe('3'))
    const calls = vi.mocked(allWhitePigeonReports).mock.calls.length
    await act(async () => { fireEvent.click(screen.getByRole('checkbox', { name: /Count all forms/ })) })
    await act(async () => { fireEvent.click(screen.getByRole('checkbox', { name: /Count escapees/ })) })
    await act(async () => { flushRaf() })
    expect(figureText()).toBe('3')
    expect(vi.mocked(allWhitePigeonReports).mock.calls.length).toBe(calls)
  })
  it('a backup with no pigeon report, and one with no counted report, draw nothing and no divider', async () => {
    H.obs = DATA().filter(o => !o.scientificName.startsWith('Columba'))
    await renderStats()
    expect(document.querySelector('.sr-awp, .sr-awp-mark')).toBeNull()
    cleanup()
    H.obs = DATA().map(o => (o.speciesComments.startsWith('Mostly') ? o : { ...o, speciesComments: '' }))
    await renderStats()
    expect(document.querySelector('.sr-awp, .sr-awp-mark')).toBeNull()
    const rainbow = screen.getByText('Rainbow Connection').closest('div')!.parentElement!
    expect(rainbow.nextElementSibling).toBeNull()
  })
  it('setup, loading and a failed load carry nothing of the feature (QA-22)', async () => {
    H.stored = false
    stubFrames()
    render(<BirdingStats onGoToSettings={() => {}} onGoToWeather={() => {}} />)
    await waitFor(() => expect(vi.mocked(storage.getFilesStatus)).toHaveBeenCalled())
    expect(document.querySelector('.sr-awp, .sr-awp-mark')).toBeNull()
    cleanup()
    H.stored = true
    H.fail = true
    stubFrames()
    render(<BirdingStats onGoToSettings={() => {}} onGoToWeather={() => {}} />)
    await waitFor(() => expect(screen.getByRole('alert').textContent).not.toBe(''))
    expect(document.querySelector('.sr-awp, .sr-awp-mark')).toBeNull()
  })
  it('a file change hides the figure at once and closes the view; the reload shows the new file\u0027s figure, closed (QA-23, QA-24)', async () => {
    await renderStats()
    await waitFor(() => expect(figureText()).toBe('3'))
    fireEvent.click(figure()!)
    expect(document.querySelector('.sr-awp-panel')).toBeTruthy()
    let release!: () => void
    H.hold = new Promise<void>(r => { release = r })
    H.obs = [...DATA(), row(...FERAL, '2026-03-03', 'Beta', 'Totally white one on the roof.')]
    await act(async () => { notifyFilesChanged() })
    // Before the new parse lands: nothing of the feature, the old list gone.
    expect(document.querySelector('.sr-awp, .sr-awp-panel, .sr-awp-entry')).toBeNull()
    await act(async () => { release(); H.hold = null })
    await computeStats()
    await waitFor(() => expect(figureText()).toBe('4'))
    expect(figure()!.getAttribute('aria-expanded')).toBe('false')
    expect(document.querySelector('.sr-awp-panel')).toBeNull()
  })
  it('removing the backup returns the setup state with nothing of the feature (QA-23)', async () => {
    await renderStats()
    await waitFor(() => expect(figureText()).toBe('3'))
    H.stored = false
    await act(async () => { notifyFilesChanged() })
    expect(document.querySelector('.sr-awp, .sr-awp-mark')).toBeNull()
  })
})

// -- Species Detail -------------------------------------------------------------------

async function renderSpecies(filesVersion = 0) {
  const utils = render(<SpeciesDetail onGoToSettings={() => {}} onGoToWeather={() => {}} filesVersion={filesVersion} embedAllowed={false} />)
  await screen.findByRole('combobox', { name: 'Select species' })
  return utils
}
function chooseSpecies(commonName: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Toggle species list' }))
  const option = within(screen.getByRole('listbox')).getAllByRole('option')
    .find(o => (o.textContent ?? '').startsWith(commonName) && !(o.textContent ?? '').startsWith(`${commonName} (`))
  expect(option, `option ${commonName}`).toBeTruthy()
  fireEvent.click(option!)
}

describe('Species Detail (QA-13 to QA-15, FR-14 to FR-16, D-45)', () => {
  it('the Rock Pigeon view at the defaults shows the Statistics figure, in the Summary card', async () => {
    await renderSpecies()
    chooseSpecies('Rock Pigeon')
    await waitFor(() => expect(figureText()).toBe('3'))
    const row = figure()!.closest('.sr-sd-summary')!
    expect(row.querySelector('.sr-sd-ident')!.textContent).toContain('Rock Pigeon')
    expect(row.querySelector('.sr-awp-mark--md')).toBeTruthy()
  })
  it('follows the county filter and the date range, and says so in the open view', async () => {
    await renderSpecies()
    chooseSpecies('Rock Pigeon')
    await waitFor(() => expect(figureText()).toBe('3'))
    fireEvent.click(figure()!)
    fireEvent.change(screen.getByRole('combobox', { name: 'County' }), { target: { value: 'Alpha' } })
    expect(figureText()).toBe('2')
    // The open view follows the filter live and says its list follows the page.
    const panel = document.querySelector<HTMLElement>('.sr-awp-panel')!
    expect(within(panel).getByText('2 reports, newest first')).toBeTruthy()
    expect(within(panel).getByText("Following this page's county and date filters.")).toBeTruthy()
    fireEvent.change(screen.getByRole('combobox', { name: 'County' }), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2025-06-01' } })
    expect(figureText()).toBe('2')
  })
  it('a county with no counted report silences the figure and holds no space; clearing it brings it back', async () => {
    await renderSpecies()
    chooseSpecies('Rock Pigeon')
    await waitFor(() => expect(figureText()).toBe('3'))
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-02-01' } })
    expect(figure()).toBeNull()
    expect(document.querySelector('.sr-awp, .sr-sd-summary, .sr-awp-mark')).toBeNull()
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '' } })
    expect(figureText()).toBe('3')
  })
  it('Show subspecies splits the figure between the views, which sum to the Statistics figure', async () => {
    await renderSpecies()
    fireEvent.click(screen.getByRole('switch', { name: /Show subspecies/ }))
    chooseSpecies('Rock Pigeon')
    await waitFor(() => expect(figureText()).toBe('1'))
    chooseSpecies('Rock Pigeon (Feral Pigeon)')
    await waitFor(() => expect(figureText()).toBe('2'))
  })
  it('Show all forms and Show escapees do not move a view\u0027s figure', async () => {
    await renderSpecies()
    chooseSpecies('Rock Pigeon')
    await waitFor(() => expect(figureText()).toBe('3'))
    fireEvent.click(screen.getByRole('switch', { name: /Show all forms/ }))
    fireEvent.click(screen.getByRole('switch', { name: /Show escapees/ }))
    expect(figureText()).toBe('3')
  })
  it('another species\u0027 view, white though its bird is, shows nothing of the feature', async () => {
    await renderSpecies()
    chooseSpecies('Great Egret')
    await waitFor(() => expect(screen.getAllByText('Great Egret').length).toBeGreaterThan(0))
    expect(document.querySelector('.sr-awp, .sr-sd-summary, .sr-awp-mark')).toBeNull()
  })
  it('the commit that carries a new filesVersion already draws no figure (schema 7.4)', async () => {
    // A sibling's layout effect runs in the same commit, before the tab's load
    // effect can reset its phase: only the epoch check hides the old figure there.
    const seen: Array<boolean> = []
    function Probe({ v }: { v: number }) {
      useLayoutEffect(() => { seen.push(!!document.querySelector('.sr-awp-num')) }, [v])
      return null
    }
    const tree = (v: number) => (
      <>
        <SpeciesDetail onGoToSettings={() => {}} onGoToWeather={() => {}} filesVersion={v} embedAllowed={false} />
        <Probe v={v} />
      </>
    )
    const { rerender } = render(tree(0))
    await screen.findByRole('combobox', { name: 'Select species' })
    chooseSpecies('Rock Pigeon')
    await waitFor(() => expect(figureText()).toBe('3'))
    seen.length = 0
    rerender(tree(1))
    expect(seen[0]).toBe(false)
  })
  it('a new filesVersion hides the figure until the reload lands, and a failed load shows none (QA-22, QA-23)', async () => {
    const { rerender } = await renderSpecies(0)
    chooseSpecies('Rock Pigeon')
    await waitFor(() => expect(figureText()).toBe('3'))
    fireEvent.click(figure()!)
    let release!: () => void
    H.hold = new Promise<void>(r => { release = r })
    rerender(<SpeciesDetail onGoToSettings={() => {}} onGoToWeather={() => {}} filesVersion={1} embedAllowed={false} />)
    expect(document.querySelector('.sr-awp, .sr-awp-panel')).toBeNull()
    H.fail = true
    await act(async () => { release(); H.hold = null })
    await waitFor(() => expect(screen.getByRole('alert').textContent).not.toBe(''))
    expect(document.querySelector('.sr-awp, .sr-awp-mark')).toBeNull()
  })
})
