// The 1.0.80 F-Droid changelog files (family-tree-unseen-branches D-101 as
// corrected the same day; held copy 1.0.80 item 1, approved for 1.0.80).
//
// WHY A SEPARATE FILE. Published copy waits for the user's yes, and a held
// patch's guard rows live in a file the run does not otherwise edit, so the
// text, its three files and these rows land as one unit (`bump-1.0.80.sh
// apply whatsnew`). The shape of every release's changelogs is
// `fastlaneMetadata.test.ts`'s; this file holds only this release's words.
//
// THE SAME WORDS AS 1.0.79, A DIFFERENT RELEASE. The user chose 1.0.79's
// sentence again for 1.0.80, because F-Droid has not built 1.0.79 and will
// most likely skip it, so its users meet 1.0.80's text alone. This file pins
// 1.0.80's three files (version code 1000080); 1.0.79's
// `familyTreeRestOfTreeWhatsNewPublishedClaims.test.ts` pins 1.0.79's
// (1000079). Neither reads the other's files, and each names its release, never
// "the current version" (docs-and-website.md, v1.0.64). The text is a literal
// here, not read from the held file: a row that imports the text it checks
// proves delivery, never content.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const at = (p: string) => new URL(`../../../${p}`, import.meta.url)

/** 1.0.80: `major * 1e6 + minor * 1e3 + patch`. */
const VERSION_CODE = 1000080
const DIR = 'fastlane/metadata/android/en-US/changelogs'
const CODES = [1, 2, 4].map(n => 10 * VERSION_CODE + n)
const TEXT = "The Family Tree can now show the rest of eBird's classification around your birds, grayed."
const EM_DASH = '\u2014'

describe('the 1.0.80 F-Droid changelog files', () => {
  it('each per-processor file holds the text and one newline, byte for byte', () => {
    for (const code of CODES) {
      expect(readFileSync(at(`${DIR}/${code}.txt`), 'utf8'), `${code}.txt`).toBe(`${TEXT}\n`)
    }
  })

  it('there is no file under the unsplit version code', () => {
    expect(existsSync(at(`${DIR}/${VERSION_CODE}.txt`))).toBe(false)
  })

  it('is the gist: one sentence, the tab named first, ASCII, no em dash, within F-Droid\'s limit', () => {
    expect(TEXT.length + 1).toBeLessThanOrEqual(500)
    expect(TEXT.split(/(?<=\.)\s+/).filter(s => s.length > 0)).toHaveLength(1)
    expect(TEXT.startsWith('The Family Tree ')).toBe(true)
    expect(TEXT.includes(EM_DASH)).toBe(false)
    for (let i = 0; i < TEXT.length; i++) expect(TEXT.charCodeAt(i), `character ${i}`).toBeLessThan(0x80)
  })
})
