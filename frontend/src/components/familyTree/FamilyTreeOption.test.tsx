// @vitest-environment jsdom
//
// Show the rest of the tree on the tab (family-tree-unseen-branches FR-01 to
// FR-04, FR-22 to FR-35; QA-01, QA-02, QA-18 to QA-30, QA-37, QA-42; schema
// 15.2). jsdom has no layout, so nothing here claims a geometric fact; those
// are the real-engine harness's. The real family asset is loaded, as in the
// app. The capability predicate and the wording predicate are stubbed both
// ways.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve as resolvePath } from 'node:path'
import { render, screen, cleanup, fireEvent, waitFor, act, within } from '@testing-library/react'
import type { ObservationEntry } from '../../types'

const H = vi.hoisted(() => ({
  files: { ebird: { filename: 'MyEBirdData.csv' }, ml: null } as { ebird: unknown; ml: unknown },
  observations: [] as unknown[],
  mlRows: null as unknown[] | null,
  post: vi.fn(),
  setSetting: vi.fn<(key: string, value: unknown) => Promise<void>>(async () => {}),
  getSetting: vi.fn<(key: string) => Promise<unknown>>(async () => null),
  skips: true,
  namesIos: false,
  builds: [] as boolean[],
}))

vi.mock('../../lib/storage', () => ({
  storage: { getFilesStatus: vi.fn(async () => H.files), getSetting: H.getSetting, setSetting: H.setSetting, deleteSetting: vi.fn(async () => {}) },
}))
vi.mock('../../lib/observationsCache', () => ({
  loadEbirdObservations: vi.fn(async () => ({ headerLine: '', observations: H.observations })),
}))
vi.mock('../../lib/mlExportCache', () => ({ loadMLExport: vi.fn(async () => (H.mlRows ? { entries: [], mediaMap: {}, rows: H.mlRows } : null)) }))
vi.mock('../../lib/transport', () => ({ transport: { post: H.post, get: vi.fn() } }))
vi.mock('../../lib/useIsPhone', () => ({ useIsPhone: () => true }))
const SNAPSHOT = vi.hoisted(() => ({ checklists: new Set(), species: new Map(), excludedNames: [], exoticNames: null }))
vi.mock('../../lib/exoticProvenanceCache', () => ({ getSnapshot: () => SNAPSHOT, subscribe: () => () => {}, loadSnapshot: vi.fn(async () => null) }))
vi.mock('../../lib/platformGates', async importOriginal => {
  const m = await importOriginal<typeof import('../../lib/platformGates')>()
  return { ...m, tableSkipsOffscreenLayout: () => H.skips, expandAllLimitNamesIos: () => H.namesIos }
})
// Each model's option state, in build order: weak in the model, so nothing retains one.
vi.mock('../../lib/familyTreeModel', async importOriginal => {
  const m = await importOriginal<typeof import('../../lib/familyTreeModel')>()
  return { ...m, buildFamilyModel: (input: Parameters<typeof m.buildFamilyModel>[0]) => { H.builds.push(input.offList); return m.buildFamilyModel(input) } }
})

import { FamilyTreeTab } from './FamilyTreeTab'
import { FAMILY_TREE_OFF_LIST_SETTING } from '../../lib/familyTreeSettings'
import {
  EMPTY_FILTERED, EMPTY_UNFILTERED, NOT_ON_LIST, NOT_ON_LIST_LABEL, OFF_LIST_FILTER_NOTE, REST_OF_TREE_LABEL, expandAllLimit,
} from '../../lib/familyTreeCopy'
import { readFamilyIndex } from '../../test/familyTreeCorpus'
import { SPECIES_CODE_RE } from '../../lib/speciesCode'
import { settleRows } from '../../test/familyTreeSettle'
import { EXPAND_CHUNK_SPECIES } from '../../lib/familyTreeModel'

const INDEX = readFamilyIndex()

function obs(commonName: string, date: string, submissionId: string, extra: Partial<ObservationEntry> = {}): ObservationEntry {
  return {
    submissionId, commonName, scientificName: '', date, location: 'Lake Park', locationId: 'L1',
    latitude: null, longitude: null, county: 'Marin', count: 1, breedingCode: null, speciesComments: '',
    catalogIds: [], time: '7:05 AM', stateProvince: 'US-CA', ...extra,
  }
}
const BASE = [
  obs('Snow Goose', '2019-05-02', 'S1'),
  obs("Ross's Goose", '2021-03-09', 'S2', { stateProvince: 'US-NY', county: 'Kings' }),
  obs('American Robin', '2020-01-01', 'S3'),
]

beforeEach(() => {
  H.files = { ebird: { filename: 'MyEBirdData.csv' }, ml: null }
  H.observations = BASE
  H.mlRows = null
  H.skips = true
  H.namesIos = false
  H.builds = []
  H.getSetting.mockImplementation(async () => null)
  H.setSetting.mockImplementation(async () => {})
  H.post.mockImplementation(async () => ({ codes: { 'Snow Goose': 'snogoo', "Ross's Goose": 'rosgoo', 'American Robin': 'amerob' } }))
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => { cleanup(); vi.clearAllMocks() })

async function ready() {
  render(<FamilyTreeTab onGoToSettings={() => {}} onOpenSpecies={() => {}} showing />)
  await waitFor(() => expect(document.querySelector('.sr-ft-glance')).not.toBeNull())
  await act(async () => { await new Promise(r => setTimeout(r, 20)) })
}
const option = () => screen.getByRole('switch', { name: REST_OF_TREE_LABEL })
async function turnOn() {
  fireEvent.click(option())
  await act(async () => { await new Promise(r => setTimeout(r, 30)) })
}
/** Run the row plan's timer chain out. */
async function settle() {
  await settleRows()
}
const familyRow = (name: RegExp) => screen.getByRole('button', { name })
const offWrites = () => H.setSetting.mock.calls.filter(c => c[0] === FAMILY_TREE_OFF_LIST_SETTING)

describe('the control (QA-01, FR-01)', () => {
  it('is one switch, off on a fresh mount, named by the copy module, in the view bar between the view switch and Names, never in the filter strip', async () => {
    await ready()
    const sw = option()
    expect(sw.getAttribute('aria-checked')).toBe('false')
    expect(screen.getAllByRole('switch', { name: REST_OF_TREE_LABEL })).toHaveLength(1)
    const bar = sw.closest('.sr-ft-viewbar')!
    expect(bar).not.toBeNull()
    expect(sw.closest('.sr-ft-controls')).toBeNull()
    const kids = [...bar.children].map(c => c.className)
    expect(kids.findIndex(c => c.includes('sr-ft-viewseg'))).toBeLessThan(kids.findIndex(c => c.includes('sr-ft-resttoggle')))
    expect(kids.findIndex(c => c.includes('sr-ft-resttoggle'))).toBeLessThan(kids.findIndex(c => c.includes('sr-ft-namesseg')))
    expect(sw.classList.contains('sr-toggle')).toBe(true)
  })
  it('a press keeps focus on it, writes exactly one setting under its own key, and changes no other control', async () => {
    await ready()
    const sw = option()
    sw.focus()
    const year = (screen.getByRole('combobox', { name: 'Year' }) as HTMLSelectElement).value
    await turnOn()
    expect(document.activeElement).toBe(sw)
    expect(sw.getAttribute('aria-checked')).toBe('true')
    expect(offWrites()).toEqual([[FAMILY_TREE_OFF_LIST_SETTING, true]])
    expect(H.setSetting.mock.calls.every(c => c[0] === FAMILY_TREE_OFF_LIST_SETTING)).toBe(true)
    expect((screen.getByRole('combobox', { name: 'Year' }) as HTMLSelectElement).value).toBe(year)
    fireEvent.click(sw)
    await act(async () => { await new Promise(r => setTimeout(r, 30)) })
    expect(offWrites()).toEqual([[FAMILY_TREE_OFF_LIST_SETTING, true], [FAMILY_TREE_OFF_LIST_SETTING, false]])
  })
  it('is absent in the setup state', async () => {
    H.files = { ebird: null, ml: null }
    render(<FamilyTreeTab onGoToSettings={() => {}} showing />)
    await waitFor(() => expect(screen.getByText('eBird Backup Required')).toBeTruthy())
    expect(screen.queryByRole('switch', { name: REST_OF_TREE_LABEL })).toBeNull()
  })
})

describe('the stored preference (QA-02, FR-02, FR-03)', () => {
  it('with nothing stored the tab opens with it off and writes nothing', async () => {
    await ready()
    expect(offWrites()).toEqual([])
    expect(H.builds.every(b => b === false)).toBe(true)
  })
  for (const skips of [true, false]) {
    it(`a stored true builds the option-on model first, with nothing written back (capability ${skips})`, async () => {
      H.skips = skips
      H.getSetting.mockImplementation(async (k: string) => (k === FAMILY_TREE_OFF_LIST_SETTING ? true : null))
      await ready()
      expect(H.builds.length).toBeGreaterThan(0)
      expect(H.builds[0]).toBe(true)
      expect(option().getAttribute('aria-checked')).toBe('true')
      expect(offWrites()).toEqual([])
    })
  }
  for (const v of [null, 'true', 1, {}, [true], JSON.parse('{"__proto__": true}')]) {
    it(`a stored ${JSON.stringify(v)} reads as off and writes nothing`, async () => {
      H.getSetting.mockImplementation(async (k: string) => (k === FAMILY_TREE_OFF_LIST_SETTING ? v : null))
      await ready()
      expect(option().getAttribute('aria-checked')).toBe('false')
      expect(H.builds.every(b => b === false)).toBe(true)
      expect(offWrites()).toEqual([])
    })
  }
})

describe('the table with the option on (QA-18 to QA-20, QA-27)', () => {
  it('lists empty families with zero of their world count, set back, the phrase in their names; an opened family interleaves its off-list rows in sequence', async () => {
    await ready()
    const recorded = document.querySelectorAll('.sr-ft-frow').length
    await turnOn()
    await settle()
    const rows = [...document.querySelectorAll<HTMLElement>('.sr-ft-frow')]
    expect(rows.length).toBeGreaterThan(recorded)
    const empty = rows.filter(r => r.classList.contains('is-off'))
    expect(empty.length).toBe(rows.length - recorded - 1 /* the Not placed row is never set back */ + 1)
    for (const r of empty.slice(0, 20)) {
      expect(r.getAttribute('aria-label')!).toContain(`, ${NOT_ON_LIST}`)
      expect(r.querySelector('.sr-ft-seen-figs b')!.textContent).toBe('0')
    }
    // The recorded family opens to its genera and every species of its world set.
    fireEvent.click(familyRow(/^Ducks, Geese, and Waterfowl/))
    await settle()
    const block = document.querySelector('.sr-ft-open')!
    const sp = [...block.querySelectorAll<HTMLElement>('.sr-ft-sp')]
    const seqs = sp.map(e => Number(e.getAttribute('data-ft-sp')!.slice(1)))
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b))
    const off = sp.filter(e => e.classList.contains('is-off'))
    expect(off.length).toBeGreaterThan(100)
    expect(sp.length - off.length).toBe(2)
    for (const e of off.slice(0, 30)) {
      // Plain text: no name button or link, no media cell, the words on the row.
      expect(e.querySelector('.sr-birdname-link')).toBeNull()
      expect(e.querySelector('.sr-birdname-text')).not.toBeNull()
      expect(e.textContent).toContain(NOT_ON_LIST_LABEL)
      // Its two marks from the asset's code at its sequence.
      const seq = Number(e.getAttribute('data-ft-sp')!.slice(1))
      const code = INDEX.codes[seq]
      expect(SPECIES_CODE_RE.test(code)).toBe(true)
      const hrefs = [...e.querySelectorAll('a')].map(a => a.getAttribute('href'))
      expect(hrefs.some(h => h !== null && h.includes(`/species/${code}`))).toBe(true)
      expect(e.querySelector('.sr-lfl-media')).toBeNull()
      // The name is eBird's spelling, from the asset.
      expect(e.querySelector('.sr-birdname-text')!.textContent).toBe(INDEX.names[seq])
    }
    // A genus line with listed species reads "{n} on this list"; an empty genus the phrase.
    const lines = [...block.querySelectorAll('.sr-ft-genus')].map(g => g.lastElementChild!.textContent)
    expect(lines).toContain('2 on this list')
    expect(lines.filter(l => l === NOT_ON_LIST_LABEL).length).toBeGreaterThan(5)
    // Every genus line's figure is its on-list count, so an empty genus reads no number.
    expect(block.querySelectorAll('.sr-ft-genus.is-off').length).toBe(lines.filter(l => l === NOT_ON_LIST_LABEL).length)
  })
  it('an empty order heading says it in words, hidden from sight', async () => {
    await ready()
    await turnOn()
    const heads = [...document.querySelectorAll('.sr-ft-oband.is-off h3')]
    expect(heads.length).toBeGreaterThan(5)
    for (const h of heads) expect(h.querySelector('.sr-only')!.textContent).toBe(`, ${NOT_ON_LIST}`)
  })
  it('turning it on and off keeps open families open, the sort, and focus on the switch', async () => {
    await ready()
    fireEvent.click(familyRow(/^Ducks, Geese, and Waterfowl/))
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort' }), { target: { value: 'seen' } })
    await settle()
    const sw = option()
    sw.focus()
    await turnOn()
    await settle()
    expect(familyRow(/^Ducks, Geese, and Waterfowl/).getAttribute('aria-expanded')).toBe('true')
    expect((screen.getByRole('combobox', { name: 'Sort' }) as HTMLSelectElement).value).toBe('seen')
    expect(document.activeElement).toBe(sw)
    fireEvent.click(sw)
    await settle()
    expect(familyRow(/^Ducks, Geese, and Waterfowl/).getAttribute('aria-expanded')).toBe('true')
    expect(document.querySelectorAll('.sr-ft-sp.is-off').length).toBe(0)
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })
})

describe('the line under a filter (QA-28, FR-31) and the empty lists (QA-29, QA-30)', () => {
  it('shows under a Year and never with the option off', async () => {
    await ready()
    fireEvent.change(screen.getByRole('combobox', { name: 'Year' }), { target: { value: '2021' } })
    await settle()
    expect(screen.queryByText(OFF_LIST_FILTER_NOTE)).toBeNull()
    await turnOn()
    expect(screen.getByText(OFF_LIST_FILTER_NOTE).tagName).toBe('P')
    expect(screen.getByText(OFF_LIST_FILTER_NOTE).querySelector('a, button')).toBeNull()
    fireEvent.change(screen.getByRole('combobox', { name: 'Year' }), { target: { value: '' } })
    await settle()
    expect(screen.queryByText(OFF_LIST_FILTER_NOTE)).toBeNull()
  })
  it('a filter matching nothing with the option on keeps the views, everything set back, and the sentence as a line above them', async () => {
    // No species has a video, so Has video matches nothing.
    H.files = { ebird: { filename: 'MyEBirdData.csv' }, ml: { filename: 'ML__x.csv' } }
    H.mlRows = [{
      catalogId: 'ML1', commonName: 'Snow Goose', scientificName: '', format: 'Photo', date: '2019-05-02', location: '', county: '',
      latitude: null, longitude: null, caption: '', mediaNotes: '', observationDetails: '', ageSex: '', behaviors: '',
      time: '643', year: null, month: null, avgRating: null, numRatings: 0, checklistId: 'S1',
    }]
    await ready()
    fireEvent.click(screen.getByRole('button', { name: 'Video' }))
    await settle()
    // Option off: the sentence replaces the views, as in 1.0.77.
    expect(document.querySelector('.sr-ft-empty')!.textContent).toBe(EMPTY_FILTERED)
    expect(document.querySelector('.sr-ft-frow')).toBeNull()
    await turnOn()
    await settle()
    expect(document.querySelector('.sr-ft-empty')).toBeNull()
    expect(document.querySelector('.sr-ft-emptyline')!.textContent).toBe(EMPTY_FILTERED)
    const rows = [...document.querySelectorAll('.sr-ft-frow:not(.sr-ft-frow--unplaced)')]
    expect(rows.length).toBeGreaterThan(100)
    expect(rows.every(r => r.classList.contains('is-off'))).toBe(true)
    expect(document.querySelectorAll('.sr-ft-tile-value')[0].textContent).toBe('0')
    // The line sits above the view, inside the host.
    expect(document.querySelector('.sr-ft-emptyline')!.closest('.sr-ft-host')).not.toBeNull()
  })
  it('with no countable species the sentence replaces the views in both option states, and the switch still stores a press', async () => {
    H.observations = [obs('gull sp.', '2020-01-01', 'S1')]
    await ready()
    expect(screen.getByText(EMPTY_UNFILTERED)).toBeTruthy()
    await turnOn()
    expect(screen.getByText(EMPTY_UNFILTERED)).toBeTruthy()
    expect(document.querySelector('.sr-ft-frow')).toBeNull()
    expect(offWrites()).toEqual([[FAMILY_TREE_OFF_LIST_SETTING, true]])
    void EMPTY_FILTERED
  })
})

describe('the withheld Expand all (QA-37, FR-28)', () => {
  const expand = () => screen.getByRole('button', { name: 'Expand all' })
  for (const [skips, namesIos] of [[false, false], [false, true], [true, false], [true, true]] as const) {
    it(`capability ${skips}, iOS wording ${namesIos}: withheld exactly while the option is on and the engine cannot skip layout`, async () => {
      H.skips = skips
      H.namesIos = namesIos
      await ready()
      // Option off: acts, no reason line.
      expect(expand().getAttribute('aria-disabled')).toBeNull()
      expect(expand().getAttribute('aria-describedby')).toBeNull()
      expect(document.querySelector('.sr-ft-limit')).toBeNull()
      await turnOn()
      if (skips) {
        expect(expand().getAttribute('aria-disabled')).toBeNull()
        expect(document.querySelector('.sr-ft-limit')).toBeNull()
        return
      }
      const b = expand()
      expect(b.getAttribute('aria-disabled')).toBe('true')
      expect((b as HTMLButtonElement).disabled).toBe(false)
      expect(b.getAttribute('tabindex')).toBe('0')
      const id = b.getAttribute('aria-describedby')!
      const line = document.getElementById(id)!
      expect(line.textContent).toBe(expandAllLimit(namesIos))
      expect(line.textContent).toContain(namesIos ? 'iOS 18 or later' : 'newer system or browser software')
      // Directly under the toolbar.
      expect(line.previousElementSibling!.classList.contains('sr-ft-toolbar')).toBe(true)
      b.focus()
      const open = () => [...document.querySelectorAll('.sr-ft-frow')].filter(r => r.getAttribute('aria-expanded') === 'true').length
      fireEvent.click(b)
      fireEvent.keyDown(b, { key: 'Enter' })
      fireEvent.keyDown(b, { key: ' ' })
      await settle()
      expect(open()).toBe(0)
      expect(document.activeElement).toBe(b)
      // Nothing else is withheld: Collapse all and a family press act.
      fireEvent.click(familyRow(/^Ducks, Geese, and Waterfowl/))
      await settle()
      expect(open()).toBe(1)
      // Turning the option off restores it.
      fireEvent.click(option())
      await settle()
      expect(expand().getAttribute('aria-disabled')).toBeNull()
      expect(document.querySelector('.sr-ft-limit')).toBeNull()
    })
  }
})

describe('Find (QA-24 to QA-26)', () => {
  const find = () => screen.getByRole('combobox', { name: 'Find a species, genus, family, or order' })
  it('with the option off a query matching only an off-list species finds nothing; on, it lists it with the phrase, the birder\'s own first at equal rank', async () => {
    await ready()
    fireEvent.change(find(), { target: { value: 'emperor goose' } })
    expect(screen.getByText('Nothing matches this search.')).toBeTruthy()
    fireEvent.change(find(), { target: { value: '' } })
    await turnOn()
    fireEvent.change(find(), { target: { value: 'emperor goose' } })
    const opts = within(screen.getByRole('listbox')).getAllByRole('option')
    expect(opts.length).toBeGreaterThan(0)
    expect(opts[0].textContent).toContain(NOT_ON_LIST_LABEL)
    fireEvent.change(find(), { target: { value: 'goose' } })
    const goose = within(screen.getByRole('listbox')).getAllByRole('option').map(o => o.textContent!.includes(NOT_ON_LIST_LABEL))
    // Within the first rank the two recorded geese list first.
    expect(goose.slice(0, 2)).toEqual([false, false])
    expect(goose.includes(true)).toBe(true)
  })
  it('a reveal of an off-list species opens its family and lands focus on its row\'s eBird mark', async () => {
    await ready()
    await turnOn()
    fireEvent.change(find(), { target: { value: 'emperor goose' } })
    fireEvent.mouseDown(within(screen.getByRole('listbox')).getAllByRole('option')[0])
    await settle()
    await act(async () => { await new Promise(r => setTimeout(r, 60)) })
    const active = document.activeElement as HTMLElement
    const row = active.closest('.sr-ft-sp')!
    expect(row.classList.contains('is-off')).toBe(true)
    expect(active.tagName).toBe('A')
    const seq = Number(row.getAttribute('data-ft-sp')!.slice(1))
    expect(active.getAttribute('href')).toContain(`/species/${INDEX.codes[seq]}`)
    expect(row.hasAttribute('tabindex')).toBe(false)
  })
  it('under a non-taxonomic sort, a reveal into a closed empty family returns the sort to taxonomic, opens it and lands on the eBird mark', async () => {
    await ready()
    await turnOn()
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort' }), { target: { value: 'seen' } })
    await settle()
    fireEvent.change(find(), { target: { value: 'great tinamou' } })
    const opt = within(screen.getByRole('listbox')).getAllByRole('option')[0]
    expect(opt.textContent).toContain(NOT_ON_LIST_LABEL)
    fireEvent.mouseDown(opt)
    await settle()
    await act(async () => { await new Promise(r => setTimeout(r, 60)) })
    expect((screen.getByRole('combobox', { name: 'Sort' }) as HTMLSelectElement).value).toBe('taxonomic')
    const active = document.activeElement as HTMLElement
    const row = active.closest('.sr-ft-sp')!
    expect(row.classList.contains('is-off')).toBe(true)
    expect(row.querySelector('.sr-birdname-text')!.textContent).toBe('Great Tinamou')
    expect(active.tagName).toBe('A')
    expect(active.getAttribute('href')).toContain(`/species/${INDEX.codes[Number(row.getAttribute('data-ft-sp')!.slice(1))]}`)
    // Its family was empty and is now open.
    const fam = familyRow(/^Tinamous/)
    expect(fam.classList.contains('is-off')).toBe(true)
    expect(fam.getAttribute('aria-expanded')).toBe('true')
  })
  it('an on-list species still focuses its name link', async () => {
    await ready()
    await turnOn()
    fireEvent.change(find(), { target: { value: 'snow goose' } })
    fireEvent.mouseDown(within(screen.getByRole('listbox')).getAllByRole('option')[0])
    await settle()
    await act(async () => { await new Promise(r => setTimeout(r, 60)) })
    const active = document.activeElement as HTMLElement
    expect(active.classList.contains('sr-birdname-link')).toBe(true)
    expect(active.textContent).toBe('Snow Goose')
  })
})

describe('the runner yields a frame between two steps (schema 6.7 ladder step 3, D-72)', () => {
  const rows = () => document.querySelector('.sr-ft-open:not([hidden])')!.querySelectorAll('.sr-ft-sp').length
  // From the press on, the runner's timers run on a controlled clock: frames
  // are held, and only setTimeout and clearTimeout are faked, so React's own
  // scheduling is as before. On the wall clock the runner's 100 ms fallback,
  // armed inside the press, came due while a slow runner was still rendering
  // the press's own step, so these rows read two steps where they assert one
  // (run 46564857860, "expected 150 to be 75"). Each advance now names the
  // clock time a row asserts over, whatever the wall clock does meanwhile.
  async function heldFrames() {
    await ready()
    await turnOn()
    await settle()
    const held: FrameRequestCallback[] = []
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(cb => { held.push(cb); return held.length })
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const restore = () => { vi.useRealTimers(); raf.mockRestore(); caf.mockRestore() }
    try {
      fireEvent.click(familyRow(/^Ducks, Geese, and Waterfowl/))
      // The press's own step, and nothing more while no frame comes: a
      // zero-delay task gets its turn within these 30 ms of clock time.
      await act(async () => { await vi.advanceTimersByTimeAsync(30) })
      expect(rows()).toBe(EXPAND_CHUNK_SPECIES)
      expect(held.length).toBeGreaterThan(0)
    } catch (e) { restore(); throw e }
    return { held, restore, caf }
  }
  it('the next step waits for a frame, and an unmount mid-run cancels the wait', async () => {
    const { held, restore, caf } = await heldFrames()
    try {
      await act(async () => { for (const cb of held.splice(0)) cb(performance.now()); await vi.advanceTimersByTimeAsync(10) })
      expect(rows()).toBe(2 * EXPAND_CHUNK_SPECIES)
      expect(held.length).toBeGreaterThan(0)
      caf.mockClear()
      cleanup()
      expect(caf).toHaveBeenCalled()
    } finally { restore() }
  })
  it('where no frame comes, the fallback takes the next step', async () => {
    const { restore } = await heldFrames()
    try {
      await act(async () => { await vi.advanceTimersByTimeAsync(140) })
      expect(rows()).toBeGreaterThan(EXPAND_CHUNK_SPECIES)
    } finally { restore() }
  })
})

describe('the capability and wording predicates are read in one place (QA-37, schema 6.6)', () => {
  const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => (l.trimStart().startsWith('//') ? '' : l)).join('\n')
  it("CSS.supports('content-visibility' appears only in platformGates.ts, and no feature file reads isIOS() or isAndroid()", async () => {
    const { readdirSync } = await import('node:fs')
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d =>
      d.isDirectory() ? walk(resolvePath(dir, d.name)) : d.isFile() && /\.(ts|tsx)$/.test(d.name) && !/\.test\.tsx?$/.test(d.name) ? [resolvePath(dir, d.name)] : [])
    const files = walk(resolvePath('src'))
    expect(files.length).toBeGreaterThan(200)
    const hits = files.filter(f => /CSS\.supports\(\s*['"]content-visibility/.test(strip(readFileSync(f, 'utf8'))))
    expect(hits.map(f => f.slice(f.indexOf('src/')))).toEqual(['src/lib/platformGates.ts'])
    const feature = files.filter(f => /\/(familyTree[^/]*\.ts|familyTree\/[^/]+\.tsx)$/.test(f))
    expect(feature.length).toBeGreaterThan(10)
    for (const f of feature) expect(/\bis(IOS|Android)\(\)/.test(strip(readFileSync(f, 'utf8'))), f).toBe(false)
    // The strip is proven.
    expect(/CSS\.supports\(\s*['"]content-visibility/.test(strip("// CSS.supports('content-visibility', 'auto')"))).toBe(false)
    expect(/CSS\.supports\(\s*['"]content-visibility/.test(strip("CSS.supports('content-visibility', 'auto')"))).toBe(true)
  })
})

describe('no announcement on the change (QA-42, NFR-08)', () => {
  it('the headline\'s live region is not mutated by the option', async () => {
    await ready()
    const region = document.querySelector('.sr-ft-tab [role="status"][aria-live="polite"]')!
    let mutations = 0
    const mo = new MutationObserver(l => { mutations += l.length })
    mo.observe(region, { subtree: true, childList: true, characterData: true })
    await turnOn()
    await settle()
    mo.takeRecords()
    expect(mutations).toBe(0)
    fireEvent.change(screen.getByRole('combobox', { name: 'Year' }), { target: { value: '2021' } })
    await settle()
    expect(mutations + mo.takeRecords().length).toBeGreaterThan(0)
    mo.disconnect()
  })
})

describe('the views read the state, never compute it (FR-11, schema 6.7)', () => {
  it('neither view compares seen with zero outside isEmptyBranch, and on-list is read from leaf.off alone', () => {
    for (const f of ['FamilyTreeRollup.tsx', 'FamilyTreeDiagram.tsx']) {
      const code = readFileSync(resolvePath('src/components/familyTree', f), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => (l.trimStart().startsWith('//') ? '' : l)).join('\n')
      expect(code.length, f).toBeGreaterThan(2000)
      expect(/\.seen\s*(===|!==|>|<|<=|>=)\s*0\b/.test(code), `${f} compares seen with zero`).toBe(false)
      expect(/\b0\s*(===|!==|<|>)\s*[a-z.]*\.seen\b/.test(code), f).toBe(false)
    }
    // The strip is proven: a commented comparison is not seen, a coded one is.
    const probe = (t: string) => /\.seen\s*(===|!==|>|<|<=|>=)\s*0\b/.test(t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => (l.trimStart().startsWith('//') ? '' : l)).join('\n'))
    expect(probe('// if (g.seen === 0) x')).toBe(false)
    expect(probe('if (g.seen === 0) x')).toBe(true)
  })
})
