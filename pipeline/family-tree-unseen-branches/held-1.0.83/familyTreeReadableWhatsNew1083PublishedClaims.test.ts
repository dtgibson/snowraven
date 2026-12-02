// The 1.0.83 F-Droid changelog files (family-tree-unseen-branches D-114; held
// copy 1.0.83 item 1, approved by the user at the deploy sign-off).
//
// WHY A SEPARATE FILE. Published copy waits for the user's yes, and a held
// patch's guard rows live in a file the run does not otherwise edit, so the
// text, its three files and these rows land as one unit (`bump-1.0.83.sh
// apply whatsnew`). The shape of every release's changelogs is
// `fastlaneMetadata.test.ts`'s; this file holds only this release's words.
//
// A NEW SENTENCE FOR F-DROID, THE OLD ONE FOR THE APP STORE. F-Droid users
// already met the feature sentence with 1.0.79 or 1.0.80, so 1.0.83's files
// say what changed since: the tree stays readable. The App Store record that
// carries 1.0.79 to 1.0.82 keeps the feature sentence; it is written to App
// Store Connect, not to the repository, so no row here reads it. This file
// pins 1.0.83's three files (version code 1000083) and names its release,
// never "the current version" (docs-and-website.md, v1.0.64). The text is a
// literal here, not read from the held file: a row that imports the text it
// checks proves delivery, never content.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const at = (p: string) => new URL(`../../../${p}`, import.meta.url)

/** 1.0.83: `major * 1e6 + minor * 1e3 + patch`. */
const VERSION_CODE = 1000083
const DIR = 'fastlane/metadata/android/en-US/changelogs'
const CODES = [1, 2, 4].map(n => 10 * VERSION_CODE + n)
const TEXT = "The Family Tree's tree now stays readable at every zoom."
const EM_DASH = '\u2014'

describe('the 1.0.83 F-Droid changelog files', () => {
  it('each per-processor file holds the text and one newline, byte for byte', () => {
    for (const code of CODES) {
      expect(readFileSync(at(`${DIR}/${code}.txt`), 'utf8'), `${code}.txt`).toBe(`${TEXT}\n`)
    }
  })

  it('there is no file under the unsplit version code', () => {
    expect(existsSync(at(`${DIR}/${VERSION_CODE}.txt`))).toBe(false)
  })

  it('is the gist: one sentence, the tab named first, ASCII, no em dash, within the F-Droid limit', () => {
    expect(TEXT.length + 1).toBeLessThanOrEqual(500)
    expect(TEXT.split(/(?<=\.)\s+/).filter(s => s.length > 0)).toHaveLength(1)
    expect(TEXT.startsWith('The Family Tree')).toBe(true)
    expect(TEXT.includes(EM_DASH)).toBe(false)
    for (let i = 0; i < TEXT.length; i++) expect(TEXT.charCodeAt(i), `character ${i}`).toBeLessThan(0x80)
  })
})
