// Species Detail's county and date filter as one predicate (spuh-and-slash-reports,
// schema 6.5). Before this module the test was written inline three times in
// SpeciesDetail.tsx: the Sightings memo (`speciesObs`), the Frequency
// denominator (`totalFilteredChecklists`) and, dates only, the Macaulay Library
// rows behind the graph (`speciesMlRows`). It is EXTRACTED, not copied: those
// three call sites and the Potential Slash Reports figure all call the functions
// below, so "the same predicate as the Sightings card" (FR-27) is one
// definition. `sightingsView.test.ts` fails any comparison of a row's county or
// date against the filter state written inline in SpeciesDetail.tsx again (its
// source row, with a control that catches the old inline shape), and holds
// these functions equal to the inline test they replaced.
//
// The behaviour is byte-for-byte the inline form it replaced, proved by the
// Sightings golden (`SpeciesDetailSightingsGolden.test.tsx`), written and passing
// on the code before the move:
//   - county: an exact string equality, applied only when a county is chosen
//     (`null` means every county; a row with no county matches only "every");
//   - dates: ISO `YYYY-MM-DD` strings compared as strings, both bounds
//     inclusive, an empty bound meaning no bound.
//
// SCAN DECLARATION (schema 8.1, the figure pass). Per row one string equality
// and two string comparisons against the filter's own short values; no regular
// expression, no date arithmetic, no allocation. Linear in the rows a caller
// hands it, and the caller decides which rows those are.

import type { ObservationEntry } from '../types'

/** The page's filter state, as the predicate reads it. */
export interface SightingsView {
  /** The chosen county, or `null` for every county. */
  county: string | null
  /** Inclusive lower bound, `YYYY-MM-DD`, or `''` for none. */
  from: string
  /** Inclusive upper bound, `YYYY-MM-DD`, or `''` for none. */
  to: string
}

/** True when any part of the filter narrows the rows. */
export function isViewFiltered(view: SightingsView): boolean {
  return view.county !== null || !!view.from || !!view.to
}

/** The date half alone, for rows that carry no county the filter applies to
 *  (the Macaulay Library rows behind the graph, which the county filter has
 *  never narrowed). */
export function inViewDates(date: string, view: SightingsView): boolean {
  if (view.from && date < view.from) return false
  if (view.to && date > view.to) return false
  return true
}

/** The whole test for one eBird row: county, then dates. */
export function inSightingsView(o: Pick<ObservationEntry, 'county' | 'date'>, view: SightingsView): boolean {
  if (view.county !== null && o.county !== view.county) return false
  return inViewDates(o.date, view)
}
