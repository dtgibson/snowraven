// Copy guard for Species Detail's "Slashes and spuhs" control and its Potential
// Slash Reports figure (spuh-and-slash-reports; schema.md 12.8, NFR-09, QA-51).
// Rules over a GENERATED corpus (ui.md v1.0.5), never a ban list of known-bad
// strings: the corpus is built by calling every exported builder at the counts
// each render state can reach (0, 1, 2 and large), plus every exported string,
// so a new string joins the sweep by being added to the module. What this
// cannot see: a count-bearing string built inline in a component, which is why
// SlashSpuh.tsx renders only what this module returns (its wiring test reads
// the rendered words back).
//
// Which rows hold CONTENT rather than delivery: the literal sentences below in
// "the words" describe what the design fixed; every other row is a rule over
// whatever the module returns.

import { describe, it, expect } from 'vitest'
import * as copy from './taxonomySlashSpuhCopy'
import { UNRECOGNIZED_ENTRIES_MAX } from './taxonomySlashSpuh'
import { reportCountLabel as houseReportCountLabel } from './subspeciesExplorer'

const COUNTS = [0, 1, 2, 3, 11, 999, 1000, 1234, 150_000]

/** Every string the module can return, per count where it takes one. */
function corpus(): string[] {
  const out: string[] = []
  for (const value of Object.values(copy)) if (typeof value === 'string') out.push(value)
  for (const n of COUNTS) {
    out.push(
      copy.nameCountLabel(n),
      copy.reportCountLabel(n),
      copy.omittedLine(n),
      copy.figureTotalLabel(n),
    )
  }
  return out
}

describe('the corpus (NFR-09)', () => {
  it('is non-vacuous: every exported builder and string reached it', () => {
    const strings = Object.values(copy).filter(v => typeof v === 'string')
    const builders = Object.entries(copy).filter(([, v]) => typeof v === 'function').map(([k]) => k).sort()
    // A builder added to the module without a line in corpus() fails here.
    expect(builders).toEqual(['figureTotalLabel', 'figureTotalParts', 'nameCountLabel', 'omittedLine', 'reportCountLabel'])
    expect(strings.length).toBeGreaterThanOrEqual(11)
    expect(corpus().length).toBe(strings.length + COUNTS.length * 4)
  })

  it('holds no em dash and no en dash', () => {
    for (const s of corpus()) {
      expect(s.includes('\u2014'), s).toBe(false)
      expect(s.includes('\u2013'), s).toBe(false)
    }
  })

  it('no count of one takes a plural noun, and no other count a singular one', () => {
    for (const s of corpus()) {
      expect(/(^|[^\d,])1 [a-z]+s\b/.test(s), s).toBe(false)
      expect(/(^|[^\d,.])1 (more )?reports? are\b/.test(s), s).toBe(false)
    }
    for (const n of COUNTS.filter(c => c !== 1)) {
      expect(copy.nameCountLabel(n)).toMatch(/ names$/)
      expect(copy.reportCountLabel(n)).toMatch(/ reports$/)
      expect(copy.figureTotalLabel(n)).toMatch(/ reports$/)
      expect(copy.omittedLine(n)).toMatch(/^[\d,]+ more reports are /)
    }
    expect(copy.nameCountLabel(1)).toBe('1 name')
    expect(copy.reportCountLabel(1)).toBe('1 report')
    expect(copy.figureTotalLabel(1)).toBe('1 report')
    expect(copy.omittedLine(1)).toMatch(/^1 more report is /)
  })

  it('groups thousands with the house separator in every count-bearing string', () => {
    expect(copy.nameCountLabel(1234)).toBe('1,234 names')
    expect(copy.reportCountLabel(150_000)).toBe('150,000 reports')
    expect(copy.figureTotalLabel(1234)).toBe('1,234 reports')
    expect(copy.omittedLine(1234)).toMatch(/^1,234 more reports/)
  })

  it('uses American spelling', () => {
    const british = /\b(colour|favourite|organis|recognis|catalogue|behaviour|centre|licence|analys(e|ing))/i
    for (const s of corpus()) expect(british.test(s), s).toBe(false)
  })

  it('no unit of "species" counts names, because a slash or a spuh is not one (FR-14)', () => {
    for (const n of COUNTS) expect(copy.nameCountLabel(n)).not.toMatch(/species/)
  })

  it('names, ranks and proposes no species for a slash report', () => {
    for (const s of corpus()) {
      expect(/\b(most likely|probably|best guess|likely)\b/i.test(s), s).toBe(false)
    }
  })

  it('a section title used mid-sentence is lowercase', () => {
    const titles = [copy.FIGURE_TITLE, copy.CONTROL_LABEL]
    for (const s of corpus()) {
      for (const t of titles) {
        const at = s.indexOf(t)
        if (at > 0) expect(s, `"${t}" mid-sentence`).toBe(t)
      }
    }
    // The mid-sentence spellings the sentences do carry are lowercase.
    expect(copy.UNRECOGNIZED_NOTE).toContain('potential slash reports')
  })
})

describe('the words (design-spec section 8)', () => {
  it('the labels', () => {
    expect(copy.CONTROL_LABEL).toBe('Slashes and spuhs')
    expect(copy.GROUP_SLASHES).toBe('Slashes')
    expect(copy.GROUP_SPUHS).toBe('Spuhs')
    expect(copy.FIGURE_TITLE).toBe('Potential Slash Reports')
    expect(copy.FIGURE_LABEL).toBe('Potential slash reports')
    // The mark holds no brand name: it is drawn uppercase (decisions.md D-09).
    expect(copy.MARK_UNRECOGNIZED).toBe("Not in the app's taxonomy")
    expect(copy.MARK_UNRECOGNIZED).not.toMatch(/ebird/i)
  })

  it('the panel head carries the whole-backup sentence (FR-18)', () => {
    expect(copy.PANEL_HEAD).toContain('Counts cover your whole backup, not the current filter.')
  })

  it('the eBird sentence is the foot\'s (D-09)', () => {
    expect(copy.UNRECOGNIZED_NOTE).toMatch(/eBird taxonomy/)
    expect(copy.UNRECOGNIZED_NOTE).toMatch(/does not guess/)
  })

  it('the figure note says a potential report is counted as no report of the species', () => {
    expect(copy.FIGURE_NOTE).toContain('None is counted as a report of it.')
  })
})

describe('declarations that must agree', () => {
  it('the omitted line quotes the unrecognized-entry cap the derivation enforces', () => {
    expect(copy.OMITTED_CAP_QUOTED).toBe(UNRECOGNIZED_ENTRIES_MAX)
    expect(copy.omittedLine(2)).toContain(`up to ${UNRECOGNIZED_ENTRIES_MAX} such names`)
  })

  it('the row count reads exactly as the house function below 1,000, where neither groups', () => {
    for (let n = 0; n < 1000; n += 1) expect(copy.reportCountLabel(n)).toBe(houseReportCountLabel(n))
    // Above it the house function prints no separator; this module groups,
    // so the row, the figure and the foot agree at every size.
    expect(houseReportCountLabel(1234)).toBe('1234 reports')
    expect(copy.reportCountLabel(1234)).toBe('1,234 reports')
  })

  it('the figure total is its two drawn parts joined by one space', () => {
    for (const n of COUNTS) {
      const { num, unit } = copy.figureTotalParts(n)
      expect(copy.figureTotalLabel(n)).toBe(`${num} ${unit}`)
      expect(copy.reportCountLabel(n)).toBe(copy.figureTotalLabel(n))
    }
  })

  it('the module imports nothing, so the Help guard and the components share it at no bundle cost', async () => {
    const { readFileSync } = await import('node:fs')
    const { fileURLToPath } = await import('node:url')
    const src = readFileSync(fileURLToPath(new URL('./taxonomySlashSpuhCopy.ts', import.meta.url)), 'utf8')
    expect(/^\s*import\b/m.test(src)).toBe(false)
  })
})
