// The 1.0.82 F-Droid changelog files (sci-name-contrast-docs-tauri, held item
// H-13 as approved for 1.0.81, carried to 1.0.82; decisions.md D-25 to D-28).
//
// WHY A SEPARATE FILE. Published copy waits for the user's yes, and a held
// patch's guard rows live in a file the run does not otherwise edit, so the
// text, its three files and these rows land as one unit (held patch 08). The
// shape of every release's changelogs is `fastlaneMetadata.test.ts`'s; this
// file holds only this release's words.
//
// THE SAME WORDS AS 1.0.81, A DIFFERENT RELEASE. 1.0.81 was tagged and its
// ship stopped on a red run of record before anything was released, so 1.0.82
// carries exactly what 1.0.81 held and keeps its sentence. F-Droid reads each
// release's text by that release's own codes, so this file pins 1.0.82's three
// files (version code 1000082), and 1.0.81's
// `sciNameContrastWhatsNew1081PublishedClaims.test.ts` keeps pinning 1.0.81's
// (1000081), which stay in the tree because the v1.0.81 tag carries them.
// Neither reads the other's files, and each names its release, never "the
// current version" (docs-and-website.md, v1.0.64).
//
// THE APP STORE TEXT IS A DIFFERENT SENTENCE. The 1.0.82 App Store record
// carries 1.0.79, 1.0.80 and 1.0.81, and its What's New is the Family Tree
// sentence the user chose for the record that carries them (D-20). It is
// written to App Store Connect, not to the repository, so no row here reads it.
//
// The text is a literal here, not read from a held file: a row that imports the
// text it checks proves delivery, never content.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const at = (p: string) => new URL(`../../../${p}`, import.meta.url)

/** 1.0.82: `major * 1e6 + minor * 1e3 + patch`. */
const VERSION_CODE = 1000082
const DIR = 'fastlane/metadata/android/en-US/changelogs'
const CODES = [1, 2, 4].map(n => 10 * VERSION_CODE + n)
const TEXT = 'Scientific names and other gray text are easier to read on highlighted and selected rows.'
const EM_DASH = '\u2014'

describe('the 1.0.82 F-Droid changelog files', () => {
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
