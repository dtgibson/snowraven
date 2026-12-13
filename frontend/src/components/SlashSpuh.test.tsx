// @vitest-environment jsdom
//
// THE WIRING GUARD FOR SLASHES AND SPUHS ON SPECIES DETAIL (spuh-and-slash-reports,
// schema.md 12.6 and 12.7). The derivation is proven in
// lib/taxonomySlashSpuh.test.ts, the record in lib/taxonomySlashSpuhAsset.test.ts
// and the copy in lib/taxonomySlashSpuhCopy.test.ts; what this file owes is the
// WIRING: placement and gating (FR-11, FR-12), the control's own state (FR-13
// to FR-15), the groups, rows and foot (FR-16 to FR-21), a pick (FR-22 to
// FR-24), Escape (FR-25), the figure's three states and its filter (FR-26 to
// FR-35), the neighbors' panels left alone, the one row pass as WORK DONE
// (NFR-04), ids that never carry file text (QA-48), slash breaks drawn only up
// to the cap (security L-1), and "no number moves" as removal equals absence
// (FR-37).
//
// The record is mocked at its one loader with a small fixture in the record's
// own shape, so this file states the wiring independently of the committed
// asset. Names are public eBird names plus two invented ones that stand for a
// name the record does not hold; ids are made up.

import { describe, it, expect, vi, beforeAll, beforeEach, afterEach, afterAll } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor, within, act } from '@testing-library/react'
import type { ObservationEntry } from '../types'
import type { TaxonomyHistory } from '../lib/taxonomyHistory'
import type { SlashSpuhRecord } from '../lib/taxonomySlashSpuhAsset'

vi.mock('./SnowMap', () => ({
  SnowMap: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('./SightingsMap', () => ({
  SightingsMap: () => <div data-testid="sightings-map-stub" />,
}))
vi.mock('react-map-gl/maplibre', () => ({
  Marker: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  useMap: () => ({ current: undefined }),
}))
vi.mock('./speciesDetail/SightingsGraph', () => ({
  SightingsGraph: () => <div data-testid="sightings-graph-stub" />,
}))
vi.mock('./ChartViewTip', () => ({ ChartViewTip: () => null }))

// NFR-04's instrumentation: the REAL row pass wrapped with a call counter.
vi.mock('../lib/taxonomySlashSpuh', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../lib/taxonomySlashSpuh')>()
  return { ...mod, buildSlashSpuhIndex: vi.fn(mod.buildSlashSpuhIndex) }
})

const RECORD: SlashSpuhRecord = {
  v: 1, version: 'T', generated: '2026-12-01',
  slashes: [
    ["Rufous/Allen's Hummingbird", 'Rufous Hummingbird', "Allen's Hummingbird"],
    ['Eastern/Western Warbling Vireo', 'Eastern Warbling Vireo', 'Western Warbling Vireo'],
    ['Greater/Lesser Scaup', 'Greater Scaup', 'Lesser Scaup'],
  ],
  spuhs: ['hummingbird sp.', 'scaup sp.'],
  neither: [],
}

const U2025 = { year: 2025, published: '2025-10-31' }
const HISTORY: TaxonomyHistory = {
  v: 2, snapshot: 'T', generated: '2026-09-30', inputs: [],
  updates: [U2025],
  coverage: { earliest: U2025, latest: U2025 },
  events: [{
    kind: 'split', ...U2025,
    before: [{ code: 'warvir', sci: 'Vireo gilvus', com: 'Warbling Vireo', retired: true }],
    after: [
      { code: 'eawvir1', sci: 'Vireo gilvus', com: 'Eastern Warbling Vireo' },
      { code: 'wewvir2', sci: 'Vireo swainsoni', com: 'Western Warbling Vireo' },
    ],
    slashes: [{ code: 'warvir', sci: 'Vireo gilvus/swainsoni', com: 'Eastern/Western Warbling Vireo' }],
  }],
  renames: [],
}

let seq = 0
function entry(o: Partial<ObservationEntry> & { commonName: string; date: string }): ObservationEntry {
  seq += 1
  return {
    submissionId: `S91000000${String(seq).padStart(2, '0')}`, scientificName: 'Genus species',
    location: 'Park', locationId: 'L9100001', latitude: null, longitude: null, county: 'Hennepin',
    count: 1, breedingCode: null, speciesComments: '', catalogIds: [],
    stateProvince: 'US-MN', duration: 30, distance: 1, protocol: 'Traveling', numObservers: 1,
    ...o,
  }
}

const FULL: ObservationEntry[] = [
  entry({ commonName: 'Rufous Hummingbird', date: '2025-05-01' }),
  entry({ commonName: 'Rufous Hummingbird', date: '2025-06-01', county: 'Ramsey' }),
  entry({ commonName: "Allen's Hummingbird", date: '2025-06-02' }),
  entry({ commonName: "Rufous/Allen's Hummingbird", date: '2025-07-01' }),
  entry({ commonName: "Rufous/Allen's Hummingbird", date: '2025-08-01', county: 'Ramsey' }),
  entry({ commonName: "Rufous/Allen's Hummingbird", date: '2026-01-10', county: 'Ramsey' }),
  entry({ commonName: 'hummingbird sp.', date: '2025-07-02' }),
  entry({ commonName: 'Eastern Warbling Vireo', date: '2025-05-03' }),
  entry({ commonName: 'Eastern/Western Warbling Vireo', date: '2025-05-04' }),
  entry({ commonName: 'Lesser Scaup', date: '2025-03-01' }),
  entry({ commonName: 'Greater/Lesser Scaup', date: '2025-03-02' }),
  entry({ commonName: 'scaup sp.', date: '2025-03-03' }),
  entry({ commonName: 'Odd/Strange Thrush', date: '2025-04-01' }),
  entry({ commonName: 'Odd/Strange Thrush', date: '2025-04-01' }),
  entry({ commonName: 'thrush-like sp.', date: '2025-04-02' }),
  entry({ commonName: 'American Robin', date: '2025-04-03' }),
]
const NONE: ObservationEntry[] = [
  entry({ commonName: 'Rufous Hummingbird', date: '2025-05-01' }),
  entry({ commonName: 'American Robin', date: '2025-04-03' }),
]

let currentObs: ObservationEntry[] = FULL
let recordResult: SlashSpuhRecord | null = RECORD
let historyResult: TaxonomyHistory | null = null

vi.mock('../lib/taxonomySlashSpuhAsset', () => ({
  loadSlashSpuh: vi.fn(async () => recordResult),
}))
vi.mock('../lib/taxonomyHistoryAsset', () => ({
  loadTaxonomyHistory: vi.fn(async () => historyResult),
}))
// One stable snapshot: `useSyncExternalStore` reads a fresh object on every
// call as a change and re-renders without end.
const SNAPSHOT = vi.hoisted(() => ({ checklists: new Set(), species: new Map(), excludedNames: [], exoticNames: null }))
vi.mock('../lib/exoticProvenanceCache', () => ({
  getSnapshot: () => SNAPSHOT,
  loadSnapshot: async () => SNAPSHOT,
  subscribe: () => () => {},
}))
vi.mock('../lib/storage', () => ({
  storage: {
    getFilesStatus: vi.fn(async () => ({ ebird: { filename: 'ebird.csv', uploadedAt: '2026-08-01' }, ml: null })),
    readFile: vi.fn(async () => null),
    getSetting: vi.fn(async () => null),
    setSetting: vi.fn(async () => {}),
    getApiKey: vi.fn(async () => null),
  },
}))
vi.mock('../lib/observationsCache', () => ({
  loadEbirdObservations: vi.fn(async () => ({ headerLine: '', observations: currentObs })),
}))
vi.mock('../lib/mlExportCache', () => ({ loadMLExport: vi.fn(async () => null) }))
// Taxonomic order differs from alphabetical order in both groups, so the
// selector-order claim (FR-17) is discriminating. The two invented names have
// no order and sort last, alphabetically, as the selector puts them.
vi.mock('../lib/transport', () => ({
  transport: {
    get: vi.fn(async () => []),
    post: vi.fn(async (path: string) =>
      path === '/taxonomy/codes'
        ? {
            codes: {
              'Rufous Hummingbird': 'rufhum', "Allen's Hummingbird": 'allhum', 'Eastern Warbling Vireo': 'eawvir1',
              'Lesser Scaup': 'lessca', 'American Robin': 'amerob',
            },
            orders: {
              'greater/lesser scaup': 4, 'lesser scaup': 5, 'scaup sp.': 6,
              'rufous hummingbird': 10, "allen's hummingbird": 11, "rufous/allen's hummingbird": 12, 'hummingbird sp.': 13,
              'eastern warbling vireo': 21, 'eastern/western warbling vireo': 22, 'american robin': 30,
            },
            formCodes: {},
          }
        : {}),
  },
  TransportError: class extends Error {},
}))

import { SpeciesDetail } from './SpeciesDetail'
import { RECORDED_NAME_MAX, buildSlashSpuhIndex } from '../lib/taxonomySlashSpuh'
import { loadSlashSpuh } from '../lib/taxonomySlashSpuhAsset'
import { transport } from '../lib/transport'
import { SHOW_FORMS_TOGGLE_LABEL } from '../lib/countabilityCopy'
import { SHOW_ESCAPEES_TOGGLE_LABEL } from '../lib/exoticCopy'
import {
  CONTROL_LABEL, EMPTY_LINE, FIGURE_NOTE, FIGURE_TITLE, FILTERED_LINE, MARK_UNRECOGNIZED, PANEL_HEAD,
  UNRECOGNIZED_NOTE,
} from '../lib/taxonomySlashSpuhCopy'

beforeAll(() => { Element.prototype.scrollIntoView = vi.fn() })
beforeEach(() => {
  currentObs = FULL
  recordResult = RECORD
  historyResult = null
  vi.clearAllMocks()
})
afterEach(cleanup)
afterAll(() => new Promise((r) => setTimeout(r, 120)))

const props = { onGoToSettings: () => {}, onGoToWeather: () => {}, filesVersion: 0, embedAllowed: false }

const ctlName = new RegExp(`^${CONTROL_LABEL}`)
const toggle = () => screen.getByRole('button', { name: ctlName })
const queryToggle = () => screen.queryByRole('button', { name: ctlName })
const panel = () => document.querySelector('.sr-ssp-panel') as HTMLElement | null
const rows = () => [...document.querySelectorAll<HTMLElement>('.sr-ssp-row')]
const rowName = (r: Element) => r.querySelector('.sr-sl-row-name')?.textContent ?? ''
const figure = () => {
  const title = [...document.querySelectorAll('span')].find(s => s.textContent === FIGURE_TITLE)
  return (title?.closest('[data-sls]') ?? null) as HTMLElement | null
}
const heading = () => document.querySelector('[style*="1.5rem"]')?.textContent
const detail = () => document.querySelector('.sr-sd-detail') as HTMLElement | null
const switchOf = (name: string) => screen.getByRole('switch', { name })

/** Waits for the control AND for the codes batch to have landed, which is
 *  what puts the selector, and so the list, in taxonomic order. */
async function renderReady() {
  const view = render(<SpeciesDetail {...props} />)
  await waitFor(() => expect(queryToggle()).toBeTruthy())
  await waitFor(() => expect(vi.mocked(transport.post)).toHaveBeenCalled())
  await act(async () => {})
  return view
}

function openPanel() {
  fireEvent.click(toggle())
  return panel()!
}

async function selectViaCombobox(name: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Toggle species list' }))
  const option = await screen.findByRole('option', { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}`) })
  fireEvent.mouseDown(option)
  fireEvent.click(option)
  await waitFor(() => expect(heading()).toBe(name))
}

function setCounty(county: string) {
  fireEvent.change(screen.getByRole('combobox', { name: 'County' }), { target: { value: county } })
}

describe('placement and gating (FR-11, FR-12)', () => {
  it('is third in the taxonomy tools row, after the two shipped controls, above the county filter', async () => {
    historyResult = HISTORY
    await renderReady()
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Splits\/Lumps\/Renames/ })).toBeTruthy())
    const row = toggle().closest('.sr-taxtools-row')!
    const buttons = [...row.querySelectorAll('.sr-ssx-toggle')].map(b => b.textContent ?? '')
    expect(buttons).toHaveLength(3)
    expect(buttons[0]).toMatch(/^Subspecies and forms/)
    expect(buttons[1]).toMatch(/^Splits\/Lumps\/Renames/)
    expect(buttons[2]).toMatch(ctlName)
    const county = screen.getByRole('combobox', { name: 'County' })
    expect(toggle().compareDocumentPosition(county) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('is absent with Show subspecies on, and its open panel goes with it', async () => {
    await renderReady()
    openPanel()
    fireEvent.click(switchOf('Show subspecies'))
    await waitFor(() => expect(queryToggle()).toBeNull())
    expect(panel()).toBeNull()
    fireEvent.click(switchOf('Show subspecies'))
    await waitFor(() => expect(queryToggle()).toBeTruthy())
    // Remounted, so collapsed again (FR-13).
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
  })

  it('a record that fails to load draws neither the control nor the figure, and raises no alert (FR-11)', async () => {
    recordResult = null
    render(<SpeciesDetail {...props} />)
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Subspecies and forms/ })).toBeTruthy())
    await waitFor(() => expect(vi.mocked(loadSlashSpuh)).toHaveBeenCalled())
    await act(async () => {})
    expect(queryToggle()).toBeNull()
    await selectViaCombobox('Rufous Hummingbird')
    expect(figure()).toBeNull()
    expect([...document.querySelectorAll('[role="alert"]')].every(a => (a.textContent ?? '') === '')).toBe(true)
  })
})

describe('the control and its panel (FR-13 to FR-21)', () => {
  it('starts collapsed, counts its names, and is not in the document while closed (FR-13 to FR-15)', async () => {
    await renderReady()
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(toggle().textContent).toBe(`${CONTROL_LABEL}7 names`)
    expect(panel()).toBeNull()
    const p = openPanel()
    expect(toggle().getAttribute('aria-expanded')).toBe('true')
    expect(document.getElementById(toggle().getAttribute('aria-controls')!)).toBe(p)
    // The chip is the length of the arrays the panel renders.
    expect(rows()).toHaveLength(7)
    fireEvent.click(toggle())
    expect(panel()).toBeNull()
  })

  it('opens below all three toggles, in the shared host, and leaves the neighbor panel alone', async () => {
    await renderReady()
    const ssx = screen.getByRole('button', { name: /^Subspecies and forms/ })
    fireEvent.click(ssx)
    const neighbor = document.querySelector('.sr-ssx-panel:not(.sr-ssp-panel)')!
    expect(neighbor).toBeTruthy()
    const p = openPanel()
    expect(toggle().closest('.sr-taxtools-row')!.contains(p)).toBe(false)
    expect(toggle().compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // Opened second, so it sits after the neighbor's panel in the host.
    expect(neighbor.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    fireEvent.click(toggle())
    expect(panel()).toBeNull()
    expect(document.contains(neighbor)).toBe(true)
    expect(ssx.getAttribute('aria-expanded')).toBe('true')
  })

  it('the head, then Slashes and Spuhs in selector order, each a labeled list with its own count (FR-16 to FR-18)', async () => {
    await renderReady()
    const p = openPanel()
    expect(p.querySelector('.sr-ssp-head')!.textContent).toBe(PANEL_HEAD)
    const lists = [...p.querySelectorAll('ul.sr-ssx-list')]
    expect(lists).toHaveLength(2)
    const labels = lists.map(ul => document.getElementById(ul.getAttribute('aria-labelledby')!)!.textContent)
    expect(labels).toEqual(['Slashes', 'Spuhs'])
    expect([...p.querySelectorAll('.sr-ssp-group-n')].map(n => n.textContent)).toEqual(['4 names', '3 names'])
    expect([...lists[0].querySelectorAll('.sr-ssp-row')].map(rowName))
      .toEqual(['Greater/Lesser Scaup', "Rufous/Allen's Hummingbird", 'Eastern/Western Warbling Vireo', 'Odd/Strange Thrush'])
    expect([...lists[1].querySelectorAll('.sr-ssp-row')].map(rowName))
      .toEqual(['scaup sp.', 'hummingbird sp.', 'thrush-like sp.'])
    // Counts cover the whole backup.
    const rufous = rows().find(r => rowName(r) === "Rufous/Allen's Hummingbird")!
    expect(rufous.querySelector('.sr-ssp-row-count')!.textContent).toBe('3 reports')
    const hum = rows().find(r => rowName(r) === 'hummingbird sp.')!
    expect(hum.querySelector('.sr-ssp-row-count')!.textContent).toBe('1 report')
  })

  it('a group with no entries is not rendered, label included (FR-16)', async () => {
    currentObs = [...NONE, entry({ commonName: 'scaup sp.', date: '2025-03-03' })]
    await renderReady()
    const p = openPanel()
    expect(p.querySelectorAll('ul.sr-ssx-list')).toHaveLength(1)
    expect(p.textContent).not.toContain('Slashes')
    expect(p.querySelector('.sr-ssp-group-name')!.textContent).toBe('Spuhs')
    expect(p.querySelector('.sr-ssp-foot')).toBeNull()
  })

  it('marks a name the record does not hold, and the foot says why (FR-19, FR-20)', async () => {
    await renderReady()
    const p = openPanel()
    const marked = rows().filter(r => r.querySelector('.sr-ssp-mark'))
    expect(marked.map(rowName)).toEqual(['Odd/Strange Thrush', 'thrush-like sp.'])
    expect(marked[0].querySelector('.sr-ssp-mark')!.textContent).toBe(MARK_UNRECOGNIZED)
    expect(marked[0].querySelector('.sr-ssp-mark svg')!.getAttribute('aria-hidden')).toBe('true')
    const foot = p.querySelector('.sr-ssp-foot')!
    expect(foot.textContent).toBe(UNRECOGNIZED_NOTE)
    // The accessible name reads name, count, then the mark, once.
    expect(marked[0].textContent).toBe(`Odd/Strange Thrush2 reports${MARK_UNRECOGNIZED}`)
  })

  it('with no slash or spuh the chip is zero and the panel is the one line alone (FR-21)', async () => {
    currentObs = NONE
    await renderReady()
    expect(toggle().textContent).toBe(`${CONTROL_LABEL}0 names`)
    const p = openPanel()
    expect(p.textContent).toBe(EMPTY_LINE)
    expect(p.querySelector('ul')).toBeNull()
    expect(p.querySelector('.sr-ssp-foot')).toBeNull()
  })

  it('Escape inside the panel closes it, returns focus to the toggle, and goes no further (FR-25)', async () => {
    await renderReady()
    const outer = vi.fn()
    document.addEventListener('keydown', outer)
    try {
      const p = openPanel()
      fireEvent.keyDown(p.querySelector('.sr-ssp-row')!, { key: 'Escape' })
      expect(panel()).toBeNull()
      expect(document.activeElement).toBe(toggle())
      expect(outer).not.toHaveBeenCalled()
      // Closed, the key travels on as before.
      fireEvent.keyDown(toggle(), { key: 'Escape' })
      expect(outer).toHaveBeenCalledTimes(1)
    } finally {
      document.removeEventListener('keydown', outer)
    }
  })
})

describe('a pick (FR-22 to FR-24)', () => {
  it('from no selection: closes the panel, turns on Show all forms, selects, and focuses the detail region', async () => {
    await renderReady()
    expect(switchOf(SHOW_FORMS_TOGGLE_LABEL).getAttribute('aria-checked')).toBe('false')
    openPanel()
    fireEvent.click(rows().find(r => rowName(r) === "Rufous/Allen's Hummingbird")!)
    expect(panel()).toBeNull()
    await waitFor(() => expect(heading()).toBe("Rufous/Allen's Hummingbird"))
    expect(switchOf(SHOW_FORMS_TOGGLE_LABEL).getAttribute('aria-checked')).toBe('true')
    await waitFor(() => expect(document.activeElement).toBe(detail()))
    expect(detail()!.getAttribute('tabindex')).toBe('-1')
    // A slash's own page has no figure (state C).
    expect(figure()).toBeNull()
    openPanel()
    const current = rows().filter(r => r.getAttribute('aria-current') === 'true')
    expect(current.map(rowName)).toEqual(["Rufous/Allen's Hummingbird"])
  })

  it('leaves the filters, Show subspecies and Show escapees as they were', async () => {
    await renderReady()
    await selectViaCombobox('Rufous Hummingbird')
    setCounty('Ramsey')
    const escapees = switchOf(SHOW_ESCAPEES_TOGGLE_LABEL).getAttribute('aria-checked')
    openPanel()
    fireEvent.click(rows().find(r => rowName(r) === 'hummingbird sp.')!)
    // The spuh has no report in Ramsey, so the cards (and the heading in the
    // Summary card) are not drawn; the selection is read from the panel.
    await waitFor(() => expect(document.activeElement).toBe(detail()))
    openPanel()
    expect(rows().filter(r => r.getAttribute('aria-current') === 'true').map(rowName)).toEqual(['hummingbird sp.'])
    fireEvent.click(toggle())
    expect((screen.getByRole('combobox', { name: 'County' }) as HTMLSelectElement).value).toBe('Ramsey')
    expect(switchOf('Show subspecies').getAttribute('aria-checked')).toBe('false')
    expect(switchOf(SHOW_ESCAPEES_TOGGLE_LABEL).getAttribute('aria-checked')).toBe(escapees)
    expect(switchOf(SHOW_FORMS_TOGGLE_LABEL).getAttribute('aria-checked')).toBe('true')
  })

  it('a breakdown link opens the slash and focuses the same detail region (D-09)', async () => {
    await renderReady()
    await selectViaCombobox('Rufous Hummingbird')
    const card = figure()!
    const link = within(card).getByRole('button', { name: /Rufous\/Allen's Hummingbird/ })
    link.focus()
    fireEvent.click(link)
    await waitFor(() => expect(heading()).toBe("Rufous/Allen's Hummingbird"))
    await waitFor(() => expect(document.activeElement).toBe(detail()))
    expect(switchOf(SHOW_FORMS_TOGGLE_LABEL).getAttribute('aria-checked')).toBe('true')
  })
})

describe('the figure (FR-26 to FR-35)', () => {
  it('a species named by a slash: its card after the cards, before Subspecies and Forms', async () => {
    await renderReady()
    await selectViaCombobox('Rufous Hummingbird')
    const card = figure()!
    expect(card).toBeTruthy()
    expect(card.querySelector('.sr-psf-total')!.textContent).toBe('3 reports')
    expect(card.querySelector('.sr-psf-num')!.textContent).toBe('3')
    expect(card.querySelector('.sr-psf-unit')!.textContent).toBe('reports')
    expect(card.querySelector('.sr-psf-note')!.textContent).toBe(FIGURE_NOTE)
    const lines = [...card.querySelectorAll('.sr-psf-line')].map(l => [
      l.querySelector('.sr-psf-name')!.textContent, l.querySelector('.sr-psf-count')!.textContent,
    ])
    expect(lines).toEqual([["Rufous/Allen's Hummingbird", '3 reports']])
    const breakdown = screen.getByText('Subspecies and Forms')
    expect(card.compareDocumentPosition(breakdown) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // Inside the detail region.
    expect(detail()!.contains(card)).toBe(true)
  })

  it('follows the county and date filters through the Sightings predicate (FR-27, FR-31)', async () => {
    await renderReady()
    await selectViaCombobox('Rufous Hummingbird')
    setCounty('Ramsey')
    await waitFor(() => expect(figure()!.querySelector('.sr-psf-total')!.textContent).toBe('2 reports'))
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-01-01' } })
    await waitFor(() => expect(figure()!.querySelector('.sr-psf-total')!.textContent).toBe('1 report'))
    setCounty('Hennepin')
    // The species has no reports of its own in this view, so the cards above
    // are gone; the figure still says what the filter left (state B).
    await waitFor(() => expect(figure()!.textContent).toBe(`${FIGURE_TITLE}${FILTERED_LINE}`))
    expect(figure()!.querySelector('.sr-psf-total')).toBeNull()
    // The panel and chip do not move with the filter (FR-18).
    expect(toggle().textContent).toBe(`${CONTROL_LABEL}7 names`)
  })

  it('is not drawn for a species no slash names, nor for a slash or spuh page (FR-32)', async () => {
    await renderReady()
    await selectViaCombobox('American Robin')
    expect(figure()).toBeNull()
    fireEvent.click(switchOf(SHOW_FORMS_TOGGLE_LABEL))
    await selectViaCombobox('Greater/Lesser Scaup')
    expect(figure()).toBeNull()
    await selectViaCombobox('Lesser Scaup')
    expect(figure()!.querySelector('.sr-psf-total')!.textContent).toBe('1 report')
  })

  it('a potential report enters no count but the figure: the selector count does not move', async () => {
    await renderReady()
    const count = () => screen.getAllByText(/^\d+ species$/).find(el => el.getAttribute('aria-live') === 'polite')!.textContent
    expect(count()).toBe('5 species')
    fireEvent.click(switchOf(SHOW_FORMS_TOGGLE_LABEL))
    expect(count()).toBe('12 species')
  })
})

describe('the one row pass, as work done (NFR-04)', () => {
  it('no toggle, filter, selection or panel action runs the pass again', async () => {
    await renderReady()
    const calls = () => vi.mocked(buildSlashSpuhIndex).mock.calls.length
    const after = calls()
    expect(after).toBeGreaterThan(0)
    await selectViaCombobox('Rufous Hummingbird')
    setCounty('Ramsey')
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2025-01-01' } })
    fireEvent.click(switchOf(SHOW_FORMS_TOGGLE_LABEL))
    fireEvent.click(switchOf(SHOW_ESCAPEES_TOGGLE_LABEL))
    openPanel()
    fireEvent.click(toggle())
    fireEvent.click(switchOf('Show subspecies'))
    fireEvent.click(switchOf('Show subspecies'))
    await waitFor(() => expect(queryToggle()).toBeTruthy())
    expect(calls()).toBe(after)
  })
})

describe('ids never carry file text (QA-48)', () => {
  it('every id and IDREF in the open panel is useId-shaped, never a name out of the file', async () => {
    const hostile = ['__proto__/constructor', 'toString sp.', 'A "quoted"/B <tag>', 'x y/z w']
    currentObs = [...FULL, ...hostile.map(n => entry({ commonName: n, date: '2025-09-09' }))]
    await renderReady()
    const p = openPanel()
    expect(rows().map(rowName)).toEqual(expect.arrayContaining(hostile))
    const values: string[] = []
    for (const el of [toggle(), ...p.querySelectorAll('*'), p]) {
      for (const attr of ['id', 'aria-controls', 'aria-labelledby']) {
        const v = el.getAttribute(attr)
        if (v) values.push(v)
      }
    }
    expect(values.length).toBeGreaterThanOrEqual(4)
    for (const v of values) {
      expect(/\s/.test(v)).toBe(false)
      for (const name of [...hostile, 'Rufous', 'Scaup', 'Thrush', 'sp.']) expect(v.includes(name)).toBe(false)
    }
  })
})

// ── Slash breaks, capped (security L-1) ─────────────────────────────────────
//
// BirdName draws one <wbr> per "/" when asked for slash breaks, so this
// feature asks only for a name holding at most SLASH_MEMBERS_MAX - 1 slashes
// (`slashBreaksAllowed`; the record keeps every published name inside that,
// `taxonomySlashSpuhAsset.test.ts` R8). Both rows count <wbr> elements drawn:
// a work count, never a timing.

describe('slash breaks, capped (security L-1)', () => {
  it('256 unrecognized names built of slashes draw no break; the panel draws only the published slash\'s one', async () => {
    // A name is at most RECORDED_NAME_MAX code units, so 256 slashes fit in
    // exactly one name; the other 255 hold 255 slashes and one letter, each at
    // a different place, so all 256 are distinct names and all are listed.
    const flood = [
      '/'.repeat(RECORDED_NAME_MAX),
      ...Array.from({ length: 255 }, (_, i) => `${'/'.repeat(i)}a${'/'.repeat(RECORDED_NAME_MAX - 1 - i)}`),
    ]
    expect(new Set(flood).size).toBe(256)
    expect(flood.every(n => n.length === RECORDED_NAME_MAX)).toBe(true)
    currentObs = [
      entry({ commonName: 'Greater/Lesser Scaup', date: '2025-03-02' }),
      ...flood.map(n => entry({ commonName: n, date: '2025-09-09' })),
    ]
    await renderReady()
    const p = openPanel()
    const floodRows = rows().filter(r => rowName(r).length === RECORDED_NAME_MAX)
    expect(floodRows).toHaveLength(256)
    expect(new Set(floodRows.map(rowName))).toEqual(new Set(flood))
    expect(floodRows.filter(r => r.querySelector('wbr'))).toEqual([])
    expect(p.querySelectorAll('wbr')).toHaveLength(1)
    expect(rows().find(r => rowName(r) === 'Greater/Lesser Scaup')!.querySelectorAll('wbr')).toHaveLength(1)
  })

  it('a published slash keeps its break in a panel row and in a breakdown link, as does a short unrecognized one', async () => {
    await renderReady()
    openPanel()
    const breaksIn = (name: string) => rows().find(r => rowName(r) === name)!.querySelectorAll('wbr').length
    expect(breaksIn('Greater/Lesser Scaup')).toBe(1)
    expect(breaksIn("Rufous/Allen's Hummingbird")).toBe(1)
    // The cap counts slashes; it does not ask whether the record holds the name.
    expect(breaksIn('Odd/Strange Thrush')).toBe(1)
    expect(breaksIn('scaup sp.')).toBe(0)
    fireEvent.click(toggle())
    await selectViaCombobox('Rufous Hummingbird')
    const link = within(figure()!).getByRole('button', { name: /Rufous\/Allen's Hummingbird/ })
    expect(link.querySelectorAll('wbr')).toHaveLength(1)
  })
})

// ── "No number moves" as removal equals absence (FR-37; schema 12.6, item 2) ──
//
// Species Detail on one fixture, rendered once with the record and once with
// the loader resolving null. With the feature's own nodes (each carrying
// `data-sls`) taken out of the first, the page's whole text equals the second,
// for every combination of the three switches and a county filter. The text
// covers the selector's count, the Sightings card, Subspecies and Forms and its
// footnote, and every Splits/Lumps/Renames count, because it is all of them.

async function pageTextAfter(record: SlashSpuhRecord | null, forms: boolean, escapees: boolean, subspecies: boolean, county: string | null) {
  recordResult = record
  historyResult = HISTORY
  const view = render(<SpeciesDetail {...props} />)
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Splits\/Lumps\/Renames/ })).toBeTruthy())
  await waitFor(() => expect(vi.mocked(loadSlashSpuh)).toHaveBeenCalled())
  await waitFor(() => expect(vi.mocked(transport.post)).toHaveBeenCalled())
  await act(async () => {})
  if (record) await waitFor(() => expect(queryToggle()).toBeTruthy())
  await selectViaCombobox('Rufous Hummingbird')
  if (forms) fireEvent.click(switchOf(SHOW_FORMS_TOGGLE_LABEL))
  if (escapees) fireEvent.click(switchOf(SHOW_ESCAPEES_TOGGLE_LABEL))
  if (county) setCounty(county)
  if (subspecies) fireEvent.click(switchOf('Show subspecies'))
  await act(async () => {})
  const clone = view.container.cloneNode(true) as HTMLElement
  const marked = clone.querySelectorAll('[data-sls]')
  for (const el of marked) el.remove()
  const text = clone.textContent ?? ''
  const markedCount = marked.length
  cleanup()
  vi.clearAllMocks()
  return { text, markedCount }
}

describe('removal equals absence (FR-37)', () => {
  const combos: [boolean, boolean, boolean, string | null][] = []
  for (const forms of [false, true]) for (const escapees of [false, true]) for (const subspecies of [false, true])
    for (const county of [null, 'Ramsey']) combos.push([forms, escapees, subspecies, county])

  it.each(combos)('forms %s, escapees %s, subspecies %s, county %s', async (forms, escapees, subspecies, county) => {
    const withFeature = await pageTextAfter(RECORD, forms, escapees, subspecies, county)
    const without = await pageTextAfter(null, forms, escapees, subspecies, county)
    // Non-vacuity: in the merged view the feature drew something to remove.
    if (!subspecies) expect(withFeature.markedCount).toBeGreaterThan(0)
    expect(without.markedCount).toBe(0)
    expect(withFeature.text).toBe(without.text)
  }, 20_000)

  it('the comparison can fail: leaving the figure in makes the texts differ', async () => {
    recordResult = RECORD
    historyResult = HISTORY
    const view = render(<SpeciesDetail {...props} />)
    await waitFor(() => expect(queryToggle()).toBeTruthy())
    await act(async () => {})
    await selectViaCombobox('Rufous Hummingbird')
    const clone = view.container.cloneNode(true) as HTMLElement
    for (const el of clone.querySelectorAll('.sr-ctl-row[data-sls]')) el.remove()
    const leftIn = clone.textContent ?? ''
    cleanup()
    vi.clearAllMocks()
    const without = await pageTextAfter(null, false, false, false, null)
    expect(leftIn).not.toBe(without.text)
    expect(leftIn).toContain(FIGURE_TITLE)
  })
})
