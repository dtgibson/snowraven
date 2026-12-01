// The 1.0.81 F-Droid changelog files (sci-name-contrast-docs-tauri, held item
// H-13, approved verbatim; decisions.md D-16 and D-20).
//
// This file holds only this release's words. The shape every release's
// changelogs share is `fastlaneMetadata.test.ts`'s. It names its release by
// version code (1000081), never "the current version"
// (docs-and-website.md, v1.0.64), so a later bump leaves it green.
//
// THE APP STORE TEXT IS A DIFFERENT SENTENCE. By the user's choice (D-20) the
// 1.0.81 App Store record carries the Family Tree sentence approved at 1.0.79
// and 1.0.80, because 1.0.79 and 1.0.80 reach the App Store only within 1.0.81
// (D-19). Android users received that feature with 1.0.80, so these three files
// carry this run's own sentence. The App Store text is written to App Store
// Connect, not to the repository, so no row here reads it.
//
// The text is a literal here, not read from a held file: a row that imports the
// text it checks proves delivery, never content.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const at = (p: string) => new URL(`../../../${p}`, import.meta.url)

/** 1.0.81: `major * 1e6 + minor * 1e3 + patch`. */
const VERSION_CODE = 1000081
const DIR = 'fastlane/metadata/android/en-US/changelogs'
const CODES = [1, 2, 4].map(n => 10 * VERSION_CODE + n)
const TEXT = 'Scientific names and other gray text are easier to read on highlighted and selected rows.'
const EM_DASH = '\u2014'

describe('the 1.0.81 F-Droid changelog files', () => {
  it('each per-processor file holds the text and one newline, byte for byte', () => {
    for (const code of CODES) {
      expect(readFileSync(at(`${DIR}/${code}.txt`), 'utf8'), `${code}.txt`).toBe(`${TEXT}\n`)
    }
  })

  it('there is no file under the unsplit version code', () => {
    expect(existsSync(at(`${DIR}/${VERSION_CODE}.txt`))).toBe(false)
  })

  it('is the gist: one sentence, ASCII, no em dash, within the F-Droid limit', () => {
    expect(TEXT.length + 1).toBeLessThanOrEqual(500)
    expect(TEXT.split(/(?<=\.)\s+/).filter(s => s.length > 0)).toHaveLength(1)
    expect(TEXT.includes(EM_DASH)).toBe(false)
    for (let i = 0; i < TEXT.length; i++) expect(TEXT.charCodeAt(i), `character ${i}`).toBeLessThan(0x80)
  })
})
