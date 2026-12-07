// The 1.0.84 F-Droid changelog files (first-run-setup-flow held P7, schema
// section 17 and 18). The same sentence is P6, the App Store What's New, which
// is written to App Store Connect and not to the repository, so no row here
// reads it.
//
// WHY A SEPARATE FILE. Published copy waits for the user's yes, and a held
// item's guard rows live in a file the run does not otherwise edit, so the
// text, its three files and these rows land as one unit. The shape of every
// release's changelogs is fastlaneMetadata.test.ts's; this file holds only
// this release's words, pins version code 1000084 and names its release,
// never "the current version". The text is a literal here, not read from the
// held file: a row that imports the text it checks proves delivery, never
// content.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const at = (p: string) => new URL(`../../../${p}`, import.meta.url)

/** 1.0.84: `major * 1e6 + minor * 1e3 + patch`. */
const VERSION_CODE = 1000084
const DIR = 'fastlane/metadata/android/en-US/changelogs'
const CODES = [1, 2, 4].map(n => 10 * VERSION_CODE + n)
const TEXT = 'SnowRaven now opens with a setup guide that walks you through your files, API keys, and location, and the Android app can now use your location.'
const EM_DASH = '\u2014'

describe('the 1.0.84 F-Droid changelog files', () => {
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
