// Every string the all-white pigeon figure renders (all-white-pigeon-stat,
// schema section 11; the approved wording is design-spec.md's Content Notes).
// A separate module from the rule, so the scan module holds no copy and the
// copy sweep holds no scanner. Every string says reports and describes, never
// birds seen (FR-28); "pigeon" is a plain lower-case noun, not a species name,
// so no string here renders through <BirdName> (D-28). No em dash, American
// spelling. Counts carry thousands separators through the app's `fmt`.

import { fmt } from './statsFormat'

/** The figure's label, on both tabs. */
export const LABEL = 'All-white pigeon reports'

/** The explanatory line beside the number, on Statistics only. */
export const ABOUT = 'Reports where your species comment describes an all-white pigeon.'

/** The visible text of the number button: the formatted number alone. */
export function numberText(n: number): string {
  return fmt(n)
}

/** The number button's accessible name, leading with the number shown (WCAG 2.5.3). */
export function numberAccessibleName(n: number, open: boolean): string {
  if (n === 1) return `1 all-white pigeon report, ${open ? 'hide' : 'show'} it`
  return `${fmt(n)} all-white pigeon reports, ${open ? 'hide' : 'show'} them`
}

/** The panel's accessible name; not repeated on screen, the label sits above it. */
export const VIEW_HEADING = 'All-white pigeon reports'

/** The panel's count line: always the whole figure. */
export function entryCountText(n: number): string {
  return n === 1 ? '1 report' : `${fmt(n)} reports, newest first`
}

export const VIEW_NOTE = 'Counted from your species comments. A report counts once, however many birds it describes.'

/** Shown only when opened from a Species Detail view with a county or date filter set (FR-21). */
export const SCOPE_SENTENCE = "Following this page's county and date filters."

/** The paging status while more entries remain. */
export function shownStatus(shown: number, total: number): string {
  return `${fmt(shown)} of ${fmt(total)} shown`
}

/** The paging button: `n` is 100 or the remainder. */
export function showNextLabel(n: number): string {
  return `Show next ${fmt(n)}`
}

export const HIDE_LABEL = 'Hide the list'

/** The date link's label for a report whose date cannot be read. */
export const UNDATED_LABEL = 'Date not recorded'

/** Every constant string, for the copy sweep (QA-29). */
export const ALL_WHITE_CONSTANT_COPY: readonly string[] = [
  LABEL, ABOUT, VIEW_HEADING, VIEW_NOTE, SCOPE_SENTENCE, HIDE_LABEL, UNDATED_LABEL,
]
