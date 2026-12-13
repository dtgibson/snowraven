// Copy for Species Detail's "Slashes and spuhs" control and its Potential Slash
// Reports figure (spuh-and-slash-reports; design-spec.md section 8, schema.md
// section 10). Every string the two components show lives here, so
// `taxonomySlashSpuhCopy.test.ts` can sweep a generated corpus over it and the
// Help guard can import the same words (ui.md v1.0.5: a count-bearing string
// built outside the copy module is invisible to the sweep).
//
// Rules this module keeps, and the test enforces:
//   * no U+2014 anywhere;
//   * no count of one takes a plural noun;
//   * numbers are grouped with the house thousands separator (the en-US
//     grouping the other copy modules use), so a backup with 1,200 reports
//     under one spuh reads the same in the row, the figure and the foot;
//   * the mark's words hold no brand name (it is drawn uppercase), and the
//     eBird sentence is the foot's (decisions.md D-09);
//   * nothing names, ranks or proposes which species a slash report was.

const COUNT_FORMAT = new Intl.NumberFormat('en-US')

function grouped(n: number): string {
  return COUNT_FORMAT.format(n)
}

/** The control's label and the Help paragraph's lead. */
export const CONTROL_LABEL = 'Slashes and spuhs'

/** The chip and each group's count: "{n} names", "1 name", "0 names". The
 *  unit word is not "species", because a slash or a spuh is not one (FR-14). */
export function nameCountLabel(n: number): string {
  return n === 1 ? '1 name' : `${grouped(n)} names`
}

/** A row's and a breakdown line's count: the house wording ("{n} reports",
 *  "1 report"), the same words the two neighbor panels print, with the house
 *  thousands separator, so it reads identically to the shared function below
 *  1,000 (a row in the copy test holds that). */
export function reportCountLabel(n: number): string {
  return n === 1 ? '1 report' : `${grouped(n)} reports`
}

export const GROUP_SLASHES = 'Slashes'
export const GROUP_SPUHS = 'Spuhs'

/** The panel head, carrying the whole-backup sentence (FR-18). */
export const PANEL_HEAD =
  'Every slash and spuh in your loaded data, with how many reports you entered under each. ' +
  'A slash names the species a bird could be; a spuh names only a group. ' +
  'Counts cover your whole backup, not the current filter. Pick a name to open its page.'

/** The empty panel's one line, drawn alone (FR-21, decisions.md D-10). */
export const EMPTY_LINE = 'Your loaded data contains no slash or spuh reports.'

/** The mark on a row with reports under a name the record does not hold. */
export const MARK_UNRECOGNIZED = "Not in the app's taxonomy"

/** The foot's statement, present whenever a row carries the mark (FR-19). */
export const UNRECOGNIZED_NOTE =
  'A marked name is not in the eBird taxonomy this version of the app carries. ' +
  "It adds to no species' potential slash reports, because the app does not guess which species it could be."

/** The number the omitted line quotes. It is a second declaration of
 *  `UNRECOGNIZED_ENTRIES_MAX` (lib/taxonomySlashSpuh.ts), kept here so this
 *  module stays free of imports; `taxonomySlashSpuhCopy.test.ts` compares the
 *  two, so the sentence cannot drift from the bound it describes. */
export const OMITTED_CAP_QUOTED = 256

/** The foot's line for reports left out by the unrecognized-entry cap. */
export function omittedLine(n: number): string {
  const tail = ` The list holds up to ${grouped(OMITTED_CAP_QUOTED)} such names.`
  return n === 1
    ? `1 more report is under unrecognized names not listed here.${tail}`
    : `${grouped(n)} more reports are under unrecognized names not listed here.${tail}`
}

/** The card's title (title case, like its neighbors' section titles). */
export const FIGURE_TITLE = 'Potential Slash Reports'
/** The Help bullet's lead (sentence case). */
export const FIGURE_LABEL = 'Potential slash reports'

export const FIGURE_NOTE =
  'Reports you entered as a slash that names this species. Each could have been this species. ' +
  'None is counted as a report of it.'

/** The figure's total as its two drawn parts: the number and its noun, which
 *  the card sets at two sizes (design-spec section 10, point 2). */
export function figureTotalParts(n: number): { num: string; unit: string } {
  return { num: grouped(n), unit: n === 1 ? 'report' : 'reports' }
}

/** The figure's total as one string: "{n} reports", "1 report". The card's
 *  visible text reads exactly this, once. */
export function figureTotalLabel(n: number): string {
  const { num, unit } = figureTotalParts(n)
  return `${num} ${unit}`
}

/** The figure's line when a county or date filter leaves none (FR-31). */
export const FILTERED_LINE = 'No potential slash reports match the current filter.'
