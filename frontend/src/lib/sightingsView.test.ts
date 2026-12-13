/// <reference types="node" />
// The county and date predicate, extracted from SpeciesDetail.tsx into
// lib/sightingsView.ts (spuh-and-slash-reports, schema 6.5 and 12.6 item 3).
//
// THE SYMMETRIC DIFFERENCE, BOTH DIRECTIONS (.claude/rules/testing.md, v1.0.20,
// v1.0.32). The replaced predicate is the inline form below, copied from the
// commit before the move with only its variable names changed. Over a
// generated corpus of every county shape and every date shape against every
// view shape, the rows the new predicate admits and the old one refuses must be
// none, AND the rows the old one admits and the new one refuses must be none.
// The corpus is generated, never hand-picked, and both outcomes must occur in it
// (non-vacuity), so a predicate that admits everything or nothing fails here.
// The page-level proof is the Sightings golden, written and passing on the code
// before the move (SpeciesDetailSightingsGolden.test.tsx).
//
// THE SOURCE ROW: SpeciesDetail.tsx, comments stripped, compares no row's
// county or date against the filter state inline again; the call sites go
// through this module (a positive leg counts them, and a control shows the scan
// catches the old inline shape).

import { describe, expect, it } from 'vitest'
import { inSightingsView, inViewDates, isViewFiltered, type SightingsView } from './sightingsView'
import { readSource, stripComments } from '../test/sourceScan'

/** The inline test as it stood in SpeciesDetail.tsx before the move. */
function oldInline(o: { county: string | null; date: string }, countyFilter: string | null, dateRange: { from: string; to: string }): boolean {
  if (countyFilter !== null && o.county !== countyFilter) return false
  if (dateRange.from && o.date < dateRange.from) return false
  if (dateRange.to && o.date > dateRange.to) return false
  return true
}

/** The media-row test as it stood (dates only). */
function oldInlineDates(date: string, dateRange: { from: string; to: string }): boolean {
  if (dateRange.from && date < dateRange.from) return false
  if (dateRange.to && date > dateRange.to) return false
  return true
}

const COUNTIES: readonly (string | null)[] = [null, '', 'Alpha', 'alpha', 'Beta', 'Alpha ']
const DATES: readonly string[] = ['', '2023-03-14', '2023-03-15', '2023-03-16', '2023-06-30', '2023-07-01', '2024-01-10', '2023-3-15']
const BOUNDS: readonly string[] = ['', '2023-03-15', '2023-06-30', '2023-07-01']

function* views(): Generator<SightingsView> {
  for (const county of COUNTIES) for (const from of BOUNDS) for (const to of BOUNDS) yield { county, from, to }
}

describe('sightingsView: the extracted predicate equals the inline one it replaced', () => {
  it('admits exactly the rows the old inline test admitted, in both directions', () => {
    const newOnly: string[] = []
    const oldOnly: string[] = []
    let admitted = 0
    let refused = 0
    for (const view of views()) {
      for (const county of COUNTIES) {
        for (const date of DATES) {
          const row = { county, date }
          const now = inSightingsView(row, view)
          const before = oldInline(row, view.county, { from: view.from, to: view.to })
          if (now && !before) newOnly.push(JSON.stringify({ row, view }))
          if (before && !now) oldOnly.push(JSON.stringify({ row, view }))
          if (now) admitted += 1
          else refused += 1
        }
      }
    }
    expect(newOnly).toEqual([])
    expect(oldOnly).toEqual([])
    expect(admitted).toBeGreaterThan(0)
    expect(refused).toBeGreaterThan(0)
  })

  it('the dates-only test equals the old media-row test, in both directions, and never reads a county', () => {
    const differ: string[] = []
    let admitted = 0
    let refused = 0
    for (const view of views()) {
      for (const date of DATES) {
        const now = inViewDates(date, view)
        if (now !== oldInlineDates(date, view)) differ.push(JSON.stringify({ date, view }))
        if (now) admitted += 1
        else refused += 1
      }
    }
    expect(differ).toEqual([])
    expect(admitted).toBeGreaterThan(0)
    expect(refused).toBeGreaterThan(0)
  })

  it('isViewFiltered is the old hasLocationFilter expression', () => {
    for (const view of views()) {
      expect(isViewFiltered(view)).toBe(view.county !== null || !!view.from || !!view.to)
    }
  })

  it('a named wrong implementation fails the sweep (non-vacuity)', () => {
    // An exclusive upper bound: the shape an off-by-one rewrite takes.
    const wrong = (o: { county: string | null; date: string }, v: SightingsView) =>
      (v.county === null || o.county === v.county) && (!v.from || o.date >= v.from) && (!v.to || o.date < v.to)
    let differ = 0
    for (const view of views()) for (const county of COUNTIES) for (const date of DATES) {
      if (wrong({ county, date }, view) !== oldInline({ county, date }, view.county, view)) differ += 1
    }
    expect(differ).toBeGreaterThan(0)
  })
})

// An inline comparison of a row's county or date against the filter state:
// `x.county !== countyFilter`, `x.date < dateRange.from`, and the mirrored forms.
const INLINE_FILTER_RE = /\.\s*(county|date)\s*(?:[<>]=?|[!=]==?)\s*(?:countyFilter|dateRange\s*\.)|(?:countyFilter|dateRange\s*\.\s*(?:from|to))\s*(?:[<>]=?|[!=]==?)\s*\w+\s*\.\s*(?:county|date)\b/g

describe('sightingsView: SpeciesDetail.tsx writes the filter test inline nowhere', () => {
  const source = stripComments(readSource('components/SpeciesDetail.tsx'))

  it('holds no comparison of a row field against the filter state', () => {
    expect(source.match(INLINE_FILTER_RE) ?? []).toEqual([])
  })

  it('calls the extracted predicate at the Sightings memo, the Frequency denominator and the media rows (positive leg)', () => {
    expect((source.match(/\binSightingsView\(/g) ?? []).length).toBeGreaterThanOrEqual(2)
    expect((source.match(/\binViewDates\(/g) ?? []).length).toBeGreaterThanOrEqual(1)
    expect(source).toMatch(/\bisViewFiltered\(/)
  })

  it('the scan catches the old inline shape (control)', () => {
    const old = [
      'if (countyFilter !== null && o.county !== countyFilter) return false',
      'if (dateRange.from && o.date < dateRange.from) return false',
      'if (dateRange.to && r.date > dateRange.to) return false',
    ].join('\n')
    expect((old.match(INLINE_FILTER_RE) ?? []).length).toBe(3)
  })
})
