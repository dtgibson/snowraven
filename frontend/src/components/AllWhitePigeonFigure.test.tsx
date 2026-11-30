// @vitest-environment jsdom
// The all-white pigeon figure, its panel and its mark under jsdom
// (all-white-pigeon-stat, schema 14.4): the pressable number and its names
// (QA-11), silence at zero and while not fresh (QA-12, QA-14), the panel's
// stated number, entries, marks and junk ids (QA-16 to QA-20), the mounted bound
// and paging focus (schema 8.3, D-51), the close on a data change with focus
// never on <body> (QA-24), nothing stored (QA-25), and what starts the pigeon's
// play (QA-26, QA-27). Geometry, real keyboard activation, contrast in pixels
// and the observer's real-viewport reading are the built-app probe's, not this
// file's. The copy sweep (QA-29) closes the file.
//
// Every comment sentence here is written fresh. Non-ASCII is written as escapes.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ObservationEntry } from '../types'

vi.mock('../lib/storage', () => ({
  storage: {
    setSetting: vi.fn(async () => {}),
    getSetting: vi.fn(async () => null),
    deleteSetting: vi.fn(async () => {}),
    writeFile: vi.fn(async () => {}),
  },
}))

// The mark's ranges pass through the REAL rule; one row hands the view ranges
// the rule cannot produce, to test the view's own guard directly.
vi.mock('../lib/allWhitePigeon', async importActual => {
  const actual = await importActual<typeof import('../lib/allWhitePigeon')>()
  return { ...actual, allWhitePhraseRanges: vi.fn(actual.allWhitePhraseRanges) }
})

import { AllWhitePigeonFigure } from './AllWhitePigeonFigure'
import { allWhitePigeonReports, allWhitePhraseRanges, ALL_WHITE_COMMENT_SCAN_CHARS, __allWhiteScanCountForTests } from '../lib/allWhitePigeon'
import { storage } from '../lib/storage'
import { formatDate } from '../lib/formatDate'
import { checklistLinkAriaLabel } from './ChecklistLink'
import * as copy from '../lib/allWhitePigeonCopy'

// -- An IntersectionObserver double -------------------------------------------

class FakeIO {
  static instances: FakeIO[] = []
  readonly observed: Element[] = []
  disconnected = false
  readonly cb: IntersectionObserverCallback
  readonly options: IntersectionObserverInit
  constructor(cb: IntersectionObserverCallback, options: IntersectionObserverInit = {}) {
    this.cb = cb
    this.options = options
    FakeIO.instances.push(this)
  }
  observe(el: Element) { this.observed.push(el) }
  unobserve() {}
  disconnect() { this.disconnected = true }
  takeRecords(): IntersectionObserverEntry[] { return [] }
  /** Report the mark at `ratio` of its area inside the root. */
  report(ratio: number) {
    act(() => {
      this.cb([{ isIntersecting: ratio > 0, intersectionRatio: ratio, target: this.observed[0] } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver)
    })
  }
}

let reduced = false
beforeEach(() => {
  FakeIO.instances = []
  reduced = false
  vi.stubGlobal('IntersectionObserver', FakeIO)
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: reduced && q.includes('prefers-reduced-motion'), media: q,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  }))
  document.documentElement.style.removeProperty('--sr-navbar-h')
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

// -- Fixtures -----------------------------------------------------------------

let serial = 0
function rep(comment: string, fields: Partial<ObservationEntry> = {}): ObservationEntry {
  serial += 1
  return {
    submissionId: `S${700000 + serial}`, commonName: 'Rock Pigeon', scientificName: 'Columba livia',
    date: `2025-0${(serial % 9) + 1}-1${serial % 10}`, location: 'Harbor wall', locationId: 'L42',
    latitude: null, longitude: null, county: 'Alpha', count: 3, breedingCode: null,
    speciesComments: comment, catalogIds: [], time: null, ...fields,
  }
}
const counted = (n: number, comment = 'One all white bird with the flock.') =>
  allWhitePigeonReports(Array.from({ length: n }, () => rep(comment)))

interface HostProps {
  entries: readonly ObservationEntry[]
  fresh?: boolean
  filtered?: boolean
  surface?: 'statistics' | 'species-detail'
}
function Host({ entries, fresh = true, filtered = false, surface = 'statistics' }: HostProps) {
  return (
    <main id="sr-main" tabIndex={-1}>
      <AllWhitePigeonFigure entries={entries} fresh={fresh} filtered={filtered} isHotspot={() => false} surface={surface}>
        {surface === 'species-detail' ? <div data-testid="ident">Rock Pigeon</div> : null}
      </AllWhitePigeonFigure>
    </main>
  )
}

const numberButton = () => document.querySelector<HTMLButtonElement>('.sr-awp-num')
const panel = () => document.querySelector<HTMLElement>('.sr-awp-panel')
const mark = () => document.querySelector<SVGSVGElement>('.sr-awp-mark')
const playing = () => mark()?.classList.contains('sr-awp-mark--play') ?? false
function endPlay() {
  // React listens for whichever animationend name this engine supports; send both.
  for (const type of ['animationend', 'webkitAnimationEnd']) {
    const ev = new Event(type, { bubbles: true })
    Object.defineProperty(ev, 'animationName', { value: 'sr-awp-rays' })
    act(() => { mark()!.querySelector('.sr-awp-rays')!.dispatchEvent(ev) })
  }
}

// -- The pressable number (QA-11) ---------------------------------------------

describe('the pressable number (QA-11, FR-12)', () => {
  it('is a native button through the Button primitive, its name leading with the number shown', () => {
    render(<Host entries={counted(3)} />)
    const n = numberButton()!
    expect(n.tagName).toBe('BUTTON')
    expect(n.getAttribute('type')).toBe('button')
    expect(n.getAttribute('tabindex')).toBe('0')
    expect(n.textContent).toBe('3')
    expect(screen.getByRole('button', { name: '3 all-white pigeon reports, show them' })).toBe(n)
    expect(n.getAttribute('aria-expanded')).toBe('false')
  })
  it('is singular at one, and its name flips with the state', () => {
    render(<Host entries={counted(1)} />)
    const n = screen.getByRole('button', { name: '1 all-white pigeon report, show it' })
    fireEvent.click(n)
    expect(n.getAttribute('aria-expanded')).toBe('true')
    expect(n.getAttribute('aria-label')).toBe('1 all-white pigeon report, hide it')
  })
  it('names the panel it controls by an index-keyed id, and focus stays on the number when it opens', () => {
    render(<Host entries={counted(2)} />)
    const n = numberButton()!
    n.focus()
    fireEvent.click(n)
    const p = panel()!
    expect(n.getAttribute('aria-controls')).toBe(p.id)
    expect(p.id).toMatch(/-panel-0$/)
    expect(p.getAttribute('role')).toBe('region')
    expect(p.getAttribute('aria-label')).toBe(copy.VIEW_HEADING)
    expect(document.activeElement).toBe(n)
  })
  it('a second press hides the list, and Hide the list returns focus to the number', () => {
    render(<Host entries={counted(2)} />)
    const n = numberButton()!
    fireEvent.click(n)
    fireEvent.click(n)
    expect(panel()).toBeNull()
    fireEvent.click(n)
    const hide = within(panel()!).getByRole('button', { name: copy.HIDE_LABEL })
    hide.focus()
    fireEvent.click(hide)
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(n)
  })
})

// -- Silence at zero and while not fresh (QA-12, QA-14, FR-13, FR-15, FR-23) ----

describe('silence at zero and while the tab reloads', () => {
  it('Statistics at zero and while not fresh renders no element of the feature', () => {
    const { container, rerender } = render(<Host entries={[]} />)
    expect(container.querySelector('main')!.innerHTML).toBe('')
    rerender(<Host entries={counted(4)} fresh={false} />)
    expect(container.querySelector('main')!.innerHTML).toBe('')
  })
  it('Species Detail at zero draws the Summary block byte-identical to the one before the feature', () => {
    const { container } = render(<Host entries={[]} surface="species-detail" />)
    const before = render(
      <div className="sr-pad-x-trim" style={{ padding: '20px 22px 18px' }}><div data-testid="ident">Rock Pigeon</div></div>,
    ).container
    expect(container.querySelector('main')!.innerHTML).toBe(before.innerHTML)
    expect(container.querySelector('.sr-awp, .sr-awp-mark, .sr-awp-num, .sr-sd-summary')).toBeNull()
  })
  it('Species Detail with a figure is the row of the identity block and the figure', () => {
    render(<Host entries={counted(2)} surface="species-detail" />)
    const row = document.querySelector('.sr-sd-summary')!
    expect(row.querySelector('.sr-sd-ident [data-testid="ident"]')).toBeTruthy()
    expect(row.querySelector('.sr-awp.sr-awp--species .sr-awp-mark.sr-awp-mark--md')).toBeTruthy()
    expect(row.querySelector('.sr-awp-about')).toBeNull()
    fireEvent.click(numberButton()!)
    // The panel is a sibling after the row, full-bleed.
    expect(row.nextElementSibling).toBe(panel())
    expect(panel()!.classList.contains('sr-awp-panel--bleed')).toBe(true)
  })
})

// -- The view (QA-16 to QA-20, FR-17 to FR-21) ------------------------------------

describe('the view lists what was pressed (QA-16 to QA-20)', () => {
  it('states the whole figure, newest first, and mounts min(total, 100) items in a list', () => {
    const entries = counted(137)
    render(<Host entries={entries} />)
    fireEvent.click(numberButton()!)
    expect(within(panel()!).getByText('137 reports, newest first')).toBeTruthy()
    const list = within(panel()!).getByRole('list')
    expect(within(list).getAllByRole('listitem')).toHaveLength(100)
    expect(within(panel()!).getByText('100 of 137 shown')).toBeTruthy()
  })
  it('one report reads "1 report"', () => {
    render(<Host entries={counted(1)} />)
    fireEvent.click(numberButton()!)
    expect(within(panel()!).getByText('1 report')).toBeTruthy()
  })
  it('each entry is the date as a checklist link, the place, and the whole comment with the phrase marked', () => {
    const o = rep('Late in the day one all-white bird came down to the gutter.', { date: '2025-04-03', submissionId: 'S123456' })
    render(<Host entries={allWhitePigeonReports([o])} />)
    fireEvent.click(numberButton()!)
    const item = within(panel()!).getByRole('listitem')
    const link = within(item).getByRole('link', { name: checklistLinkAriaLabel('S123456', formatDate('2025-04-03')) })
    expect(link.getAttribute('href')).toBe('https://ebird.org/checklist/S123456')
    expect(within(item).getByText('Harbor wall')).toBeTruthy()
    const comment = item.querySelector('.sr-awp-comment')!
    expect(comment.textContent).toBe(o.speciesComments)
    expect([...comment.querySelectorAll('mark')].map(m => m.textContent)).toEqual(['all-white'])
    expect(comment.querySelector('mark')!.className).toBe('sr-awp-hit')
  })
  it('a 4,000-character comment is whole in the DOM, with no truncating class', () => {
    const long = 'All white. ' + 'gray birds on the ledge '.repeat(170)
    expect(long.length).toBeGreaterThan(4000)
    render(<Host entries={allWhitePigeonReports([rep(long)])} />)
    fireEvent.click(numberButton()!)
    const comment = panel()!.querySelector('.sr-awp-comment')!
    expect(comment.textContent).toBe(long)
    expect(comment.className).not.toMatch(/truncate|clamp/)
  })
  it('markup in a comment renders as characters and creates no element but the marks', () => {
    const hostile = 'He said <b>all white</b> &amp; <img src=x onerror="alert(1)"> "an albino" here'
    render(<Host entries={allWhitePigeonReports([rep(hostile)])} />)
    fireEvent.click(numberButton()!)
    const comment = panel()!.querySelector('.sr-awp-comment')!
    expect(comment.textContent).toBe(hostile)
    expect([...comment.querySelectorAll('*')].map(e => e.tagName)).toEqual(['MARK', 'MARK'])
    expect([...comment.querySelectorAll('mark')].map(m => m.textContent)).toEqual(['all white', 'albino'])
    for (const m of comment.querySelectorAll('mark')) expect(m.childNodes.length).toBe(1)
  })
  it('a phrase past the clamp is drawn whole and unmarked when an earlier one counts', () => {
    const c = 'Albino. ' + ' '.repeat(ALL_WHITE_COMMENT_SCAN_CHARS) + 'all white'
    render(<Host entries={allWhitePigeonReports([rep(c)])} />)
    fireEvent.click(numberButton()!)
    const comment = panel()!.querySelector('.sr-awp-comment')!
    expect(comment.textContent).toBe(c)
    expect([...comment.querySelectorAll('mark')].map(m => m.textContent)).toEqual(['Albino'])
  })
  it('the view skips a range that starts before the previous one ended, and clamps one past the text', () => {
    // The rule's ranges are disjoint by construction, so no comment can reach this
    // guard: the ranges are handed in. The text is still drawn whole and exact.
    const c = 'All white and white pigeon.'
    vi.mocked(allWhitePhraseRanges).mockReturnValueOnce([[0, 9], [4, 13], [14, 9999]])
    render(<Host entries={allWhitePigeonReports([rep(c)])} />)
    fireEvent.click(numberButton()!)
    const comment = panel()!.querySelector('.sr-awp-comment')!
    expect(comment.textContent).toBe(c)
    expect([...comment.querySelectorAll('mark')].map(m => m.textContent)).toEqual(['All white', 'white pigeon.'])
  })
  it('a junk submission id is listed and counted, its date plain text, and no URL is built', () => {
    const o = rep('A white pigeon.', { submissionId: 'javascript:alert(1)', date: 'garbled' })
    render(<Host entries={allWhitePigeonReports([o])} />)
    expect(numberButton()!.textContent).toBe('1')
    fireEvent.click(numberButton()!)
    const item = within(panel()!).getByRole('listitem')
    expect(item.querySelector('a')).toBeNull()
    expect(item.textContent).toContain(copy.UNDATED_LABEL)
    expect(item.innerHTML).not.toContain('javascript:')
  })
  it('the scope sentence shows only when opened from a filtered Species Detail view', () => {
    const { rerender } = render(<Host entries={counted(2)} surface="species-detail" filtered />)
    fireEvent.click(numberButton()!)
    expect(within(panel()!).getByText(copy.SCOPE_SENTENCE)).toBeTruthy()
    rerender(<Host entries={counted(2)} surface="species-detail" />)
    expect(within(panel()!).queryByText(copy.SCOPE_SENTENCE)).toBeNull()
  })
  it('ids are the index under one prefix, never comment text', () => {
    const o = rep('All white "bird" with\nquotes and spaces id=x')
    render(<Host entries={allWhitePigeonReports([o])} />)
    fireEvent.click(numberButton()!)
    const ids = [...document.querySelectorAll('[id]')].map(e => e.id).filter(id => id !== 'sr-main')
    expect(ids).toHaveLength(1)
    expect(ids[0]).toMatch(/-panel-0$/)
    expect(ids[0]).not.toMatch(/\s|quotes|bird/)
  })
  it('the view has no sort, filter or search control', () => {
    render(<Host entries={counted(3)} />)
    fireEvent.click(numberButton()!)
    expect(panel()!.querySelector('input, select, [role="searchbox"], [role="combobox"]')).toBeNull()
    expect(within(panel()!).getAllByRole('button').map(b => b.textContent)).toEqual([copy.HIDE_LABEL])
  })
})

describe('the mounted bound and paging (schema 8.3, D-38, D-51)', () => {
  it('with 1,000 entries 100 mount, each Show next adds 100, and nothing mounts them all', () => {
    render(<Host entries={counted(1000)} />)
    fireEvent.click(numberButton()!)
    const items = () => within(panel()!).getAllByRole('listitem').length
    expect(items()).toBe(100)
    const next = within(panel()!).getByRole('button', { name: 'Show next 100' })
    next.focus()
    fireEvent.click(next)
    expect(items()).toBe(200)
    // Focus stays on Show next while it still exists.
    expect(document.activeElement).toBe(next)
    expect(within(panel()!).queryByRole('button', { name: /all/i })).toBeNull()
  })
  it('Show next names the remainder, and when the last page lands focus moves to its first new date link', () => {
    render(<Host entries={counted(137)} />)
    fireEvent.click(numberButton()!)
    const next = within(panel()!).getByRole('button', { name: 'Show next 37' })
    next.focus()
    fireEvent.click(next)
    expect(within(panel()!).queryByRole('button', { name: /Show next/ })).toBeNull()
    const items = within(panel()!).getAllByRole('listitem')
    expect(items).toHaveLength(137)
    expect(document.activeElement).toBe(items[100].querySelector('a'))
    expect(within(panel()!).getByText('137 reports, newest first')).toBeTruthy()
  })
  it('the paging state resets each time the view opens', () => {
    render(<Host entries={counted(150)} />)
    fireEvent.click(numberButton()!)
    fireEvent.click(within(panel()!).getByRole('button', { name: 'Show next 50' }))
    fireEvent.click(numberButton()!)
    fireEvent.click(numberButton()!)
    expect(within(panel()!).getAllByRole('listitem')).toHaveLength(100)
  })
  it('a re-render of the open list runs the mark\u0027s pass for no mounted entry', () => {
    const entries = counted(30)
    const { rerender } = render(<Host entries={entries} />)
    fireEvent.click(numberButton()!)
    const before = __allWhiteScanCountForTests()
    rerender(<Host entries={entries} />)
    rerender(<Host entries={entries} filtered />)
    expect(__allWhiteScanCountForTests() - before).toBe(0)
  })
})

// -- Open and close on data changes (schema 8.4, FR-25, QA-24) ---------------------

describe('a data change under an open view (QA-24, FR-25, D-37)', () => {
  it('the files epoch moving removes every entry in that render, and the view does not reopen', () => {
    const entries = counted(3)
    const { rerender } = render(<Host entries={entries} />)
    const n = numberButton()!
    n.focus()
    fireEvent.click(n)
    expect(panel()).toBeTruthy()
    rerender(<Host entries={entries} fresh={false} />)
    expect(document.querySelector('.sr-awp-entry, .sr-awp-num')).toBeNull()
    // Focus is on an element still in the document, never <body>.
    expect(document.activeElement).not.toBe(document.body)
    expect(document.activeElement?.id).toBe('sr-main')
    // The reload lands with a different figure: the number is back, the view closed.
    rerender(<Host entries={counted(5)} />)
    expect(numberButton()!.textContent).toBe('5')
    expect(numberButton()!.getAttribute('aria-expanded')).toBe('false')
    expect(panel()).toBeNull()
  })
  it('a filter change that leaves the figure above zero keeps the panel open on the new entries', () => {
    const { rerender } = render(<Host entries={counted(4)} surface="species-detail" />)
    fireEvent.click(numberButton()!)
    rerender(<Host entries={counted(2)} surface="species-detail" filtered />)
    expect(within(panel()!).getByText('2 reports, newest first')).toBeTruthy()
    expect(numberButton()!.textContent).toBe('2')
  })
  it('a filter change to zero unmounts figure and panel, focus to <main> when it was inside', () => {
    const { rerender } = render(<Host entries={counted(4)} surface="species-detail" />)
    const n = numberButton()!
    n.focus()
    fireEvent.click(n)
    rerender(<Host entries={[]} surface="species-detail" filtered />)
    expect(panel()).toBeNull()
    expect(numberButton()).toBeNull()
    expect(document.activeElement?.id).toBe('sr-main')
    rerender(<Host entries={counted(4)} surface="species-detail" />)
    expect(panel()).toBeNull()
  })
  it('focus that was elsewhere is left where it was', () => {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    const { rerender } = render(<Host entries={counted(2)} />)
    outside.focus()
    rerender(<Host entries={counted(2)} fresh={false} />)
    expect(document.activeElement).toBe(outside)
    outside.remove()
  })
})

describe('nothing is stored (QA-25, FR-26)', () => {
  it('no storage-seam or localStorage write across showing, opening, closing and playing', () => {
    const ls = vi.spyOn(Storage.prototype, 'setItem')
    const { rerender } = render(<Host entries={counted(3)} />)
    fireEvent.click(numberButton()!)
    FakeIO.instances[0].report(1)
    endPlay()
    fireEvent.click(numberButton()!)
    rerender(<Host entries={counted(3)} fresh={false} />)
    expect(ls).not.toHaveBeenCalled()
    for (const fn of Object.values(storage)) expect(fn).not.toHaveBeenCalled()
  })
  it('a fresh mount starts closed', () => {
    render(<Host entries={counted(3)} />)
    expect(panel()).toBeNull()
  })
})

// -- The mark: what starts a play (QA-26, QA-27, design-spec Motion Spec) -----------

describe('the mark (QA-26, QA-27)', () => {
  it('is decorative: hidden, not focusable, in the row, never in the panel', () => {
    render(<Host entries={counted(2)} />)
    const m = mark()!
    expect(m.getAttribute('aria-hidden')).toBe('true')
    expect(m.getAttribute('focusable')).toBe('false')
    expect(m.closest('.sr-awp-fig')).toBeTruthy()
    fireEvent.click(numberButton()!)
    expect(panel()!.querySelector('svg.sr-awp-mark')).toBeNull()
    expect(document.querySelectorAll('.sr-awp-mark')).toHaveLength(1)
  })
  it('one observer per mount, wholly clear of the bottom bar, plays once and disconnects', () => {
    document.documentElement.style.setProperty('--sr-navbar-h', '63.4px')
    render(<Host entries={counted(2)} />)
    expect(FakeIO.instances).toHaveLength(1)
    const io = FakeIO.instances[0]
    expect(io.observed).toEqual([mark()])
    expect(io.options.threshold).toBe(1)
    expect(io.options.rootMargin).toBe('0px 0px -64px 0px')
    io.report(0.6)
    expect(playing()).toBe(false)
    io.report(1)
    expect(playing()).toBe(true)
    expect(io.disconnected).toBe(true)
    endPlay()
    expect(playing()).toBe(false)
  })
  it('each press that opens plays once more; a press that hides, a filter change and paging play nothing', () => {
    const { rerender } = render(<Host entries={counted(150)} surface="species-detail" />)
    expect(playing()).toBe(false)
    fireEvent.click(numberButton()!)
    expect(playing()).toBe(true)
    endPlay()
    fireEvent.click(within(panel()!).getByRole('button', { name: /Show next/ }))
    expect(playing()).toBe(false)
    rerender(<Host entries={counted(120)} surface="species-detail" filtered />)
    expect(playing()).toBe(false)
    fireEvent.click(numberButton()!)
    expect(playing()).toBe(false)
    fireEvent.click(numberButton()!)
    expect(playing()).toBe(true)
    // The figure stayed mounted across the filter change: still one observer.
    expect(FakeIO.instances).toHaveLength(1)
  })
  it('a press during a play restarts it from the beginning (the animated parts are new nodes)', () => {
    render(<Host entries={counted(2)} />)
    fireEvent.click(numberButton()!)
    const rays = mark()!.querySelector('.sr-awp-rays')
    fireEvent.click(numberButton()!)
    fireEvent.click(numberButton()!)
    expect(playing()).toBe(true)
    expect(mark()!.querySelector('.sr-awp-rays')).not.toBe(rays)
  })
  it('a figure that leaves at zero and returns is a new mount with its own observer', () => {
    const { rerender } = render(<Host entries={counted(2)} />)
    rerender(<Host entries={[]} />)
    expect(FakeIO.instances[0].disconnected).toBe(true)
    rerender(<Host entries={counted(2)} />)
    expect(FakeIO.instances).toHaveLength(2)
  })
  it('under reduced motion there is no observer and no play, and the still frame shows', () => {
    reduced = true
    render(<Host entries={counted(2)} />)
    expect(FakeIO.instances).toHaveLength(0)
    fireEvent.click(numberButton()!)
    expect(playing()).toBe(false)
    expect(mark()!.querySelector('.sr-awp-sun')).toBeTruthy()
  })
  it('the drawing is the approved markup: twelve rays, the disc, the bird with its head group', () => {
    render(<Host entries={counted(2)} />)
    const m = mark()!
    expect(m.getAttribute('viewBox')).toBe('0 0 64 64')
    expect(m.querySelectorAll('.sr-awp-rays line')).toHaveLength(12)
    expect(m.querySelector('circle.sr-awp-sun')!.getAttribute('r')).toBe('19')
    expect(m.querySelectorAll('.sr-awp-bird .sr-awp-head .sr-awp-body')).toHaveLength(2)
    expect(m.querySelector('.sr-awp-wing')).toBeTruthy()
  })
})

// -- The copy sweep (QA-29, FR-28, NFR-12) --------------------------------------------

describe('the copy (QA-29)', () => {
  const corpus = (): string[] => {
    const out = [...copy.ALL_WHITE_CONSTANT_COPY]
    for (const n of [0, 1, 2, 9, 100, 1234]) {
      out.push(copy.numberAccessibleName(n, false), copy.numberAccessibleName(n, true), copy.entryCountText(n), copy.showNextLabel(n), copy.numberText(n))
      out.push(copy.shownStatus(Math.min(n, 100), n))
    }
    return out
  }
  it('every string says reports and describes, never birds or individuals seen', () => {
    for (const s of corpus()) {
      expect(s, s).not.toMatch(/\bseen\b|individuals|birds seen/i)
      expect(s, s).not.toMatch(/\ball-white pigeons\b/i)
      expect(s, s).not.toContain('\u2014')
    }
  })
  it('report and reports agree with their count, at one and at many', () => {
    for (const s of corpus()) {
      expect(s, s).not.toMatch(/(^|[^0-9,])1 [a-z-]* ?[a-z-]* ?reports\b/)
      expect(s, s).not.toMatch(/(^|[^0-9,])1 [a-z]+s\b/)
      expect(s, s).not.toMatch(/\b([02-9]|[1-9][0-9,]+) (all-white pigeon )?report\b/)
    }
    expect(copy.numberAccessibleName(1, false)).toBe('1 all-white pigeon report, show it')
    expect(copy.numberAccessibleName(2, false)).toBe('2 all-white pigeon reports, show them')
    expect(copy.entryCountText(1)).toBe('1 report')
    expect(copy.entryCountText(1234)).toBe('1,234 reports, newest first')
  })
  it('the label names the counted thing, and the note says a report counts once', () => {
    expect(copy.LABEL).toBe('All-white pigeon reports')
    expect(copy.VIEW_NOTE).toContain('A report counts once')
  })
})
