/// <reference types="node" />
// first-run-setup-flow held P5 (schema section 17), the 1.0.84 App Review notes:
// a fresh install opens on setup, so STEP 1 item 2 sends the reviewer through
// setup's two file steps and its Skip setup exit (the Settings fallback sentence
// was cut at submission to fit the 4,000 character field). Applied on the user's yes. The
// text is a literal here; the labels it names are read from the app's own copy
// modules, so a renamed button turns this file red. Names release 1.0.84.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { SKIP_SETUP } from './setup/setupShellCopy'
import { decideSetupLaunch } from './setup/setupLaunch'
import { fileRowButtonLabel } from './fileRowCopy'

const notes = readFileSync(new URL('../../../appstore/REVIEW_NOTES.md', import.meta.url), 'utf8')
const EM_DASH = '\u2014'

const REVIEW_NOTES_LIMIT = 4000

/** The text pasted into App Store Connect: the section under its heading, up to the closing rule. */
function pastedSection(text: string): string {
  const at = text.indexOf('## Notes for the reviewer')
  if (at < 0) throw new Error('REVIEW_NOTES.md: no "Notes for the reviewer" section')
  const body = text.slice(text.indexOf('\n', at) + 1)
  const end = body.indexOf('\n---\n')
  if (end < 0) throw new Error('REVIEW_NOTES.md: the pasted section has no closing rule')
  return body.slice(0, end).trim()
}

/** STEP 1's item 2, whitespace collapsed; throws if the step or the item is gone. */
function stepOneItemTwo(text: string): string {
  const start = text.indexOf('STEP 1: IMPORT THE DEMO DATA')
  const end = text.indexOf('STEP 2:', start)
  if (start < 0 || end < 0) throw new Error('REVIEW_NOTES.md: STEP 1 not found')
  const block = text.slice(start, end)
  const at = block.indexOf('\n2. ')
  if (at < 0) throw new Error('REVIEW_NOTES.md: STEP 1 has no item 2')
  return block.slice(at + 1).replace(/\s+/g, ' ').trim()
}

describe('P5 (1.0.84): the review notes open the demo import on setup', () => {
  const item = stepOneItemTwo(notes)

  it('sends the reviewer through setup\'s two file steps and its Skip setup exit', () => {
    expect(item.startsWith('2. Open SnowRaven. A fresh install opens on setup.')).toBe(true)
    expect(item).toContain('On its eBird backup step, choose "Import file..." and pick snowraven-demo-ebird-backup.csv;')
    expect(item).toContain('on the Macaulay Library export step, do the same with snowraven-demo-ml-export.csv.')
    expect(item.endsWith(`Then choose "${SKIP_SETUP}", which keeps both files.`)).toBe(true)
  })

  it('the pasted section fits the field: at most 4,000 characters', () => {
    // App Store Connect refuses longer notes. The Settings fallback sentence that
    // closed item 2 was cut at the 1.0.84 submission, with the user's yes, to fit.
    const pasted = pastedSection(notes)
    expect(pasted.length).toBeGreaterThan(1000)
    expect(pasted.length).toBeLessThanOrEqual(REVIEW_NOTES_LIMIT)
    expect(() => pastedSection('# no section here')).toThrow()
  })

  it('is true of the build: a fresh install opens setup, and the phone and tablet file button reads Import file', () => {
    expect(decideSetupLaunch({ ok: true, ebird: false, openweather: false }, { ok: true, ebird: false, ml: false }, false)).toBe('open')
    expect(fileRowButtonLabel(false, false, true).replace('\u2026', '...')).toBe('Import file...')
  })

  it('stays plain text: ASCII only, no em dash', () => {
    expect(item.includes(EM_DASH)).toBe(false)
    for (let i = 0; i < item.length; i++) expect(item.charCodeAt(i), `character ${i}`).toBeLessThan(0x80)
  })

  it('the reader can fail: notes without STEP 1 are refused', () => {
    expect(() => stepOneItemTwo('STEP 2: nothing')).toThrow()
  })
})
