/// <reference types="node" />
// first-run-setup-flow QA-105 (P9, FR-93): Help's Android location passages,
// held to the committed branch. This file lands in the flip commit and reads
// ANDROID_LOCATION_BRANCH as committed, never a mock: with 'A' in force, no
// location passage may still say that the Android app has no location
// controls, that a location control is not on Android, or that Plan does not
// ask on Android, and the sentence on restoring location names Android's path.
// Each passage is read from its own heading to the next, so a sentence about
// another surface (inline players are still not on Android) is outside it.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { ANDROID_LOCATION_BRANCH } from './androidLocation'
import { locationAskItem } from './setup/setupFlowCopy'

const help = readFileSync(new URL('../../../docs/HELP.md', import.meta.url), 'utf8')
const lines = help.split('\n')
const EM_DASH = '\u2014'
const ARROW = '\u2192'

/** The text before the first `## ` heading: the platform paragraph lives there. */
function preamble(): string {
  const at = lines.findIndex(l => l.startsWith('## '))
  return lines.slice(0, at).join('\n')
}

/** From the one line equal to `heading` to the next heading of the same or a higher level. */
function section(heading: string): string {
  const at = lines.flatMap((l, i) => (l === heading ? [i] : []))
  if (at.length !== 1) throw new Error(`docs/HELP.md: expected one "${heading}", found ${at.length}`)
  const level = heading.indexOf(' ')
  const rest = lines.slice(at[0]! + 1)
  const end = rest.findIndex(l => /^#{1,6} /.test(l) && l.indexOf(' ') <= level)
  return [heading, ...(end < 0 ? rest : rest.slice(0, end))].join('\n')
}

/** From `heading` to the next heading of any level: the part of a long section before its first subsection. */
function lead(heading: string): string {
  const s = section(heading).split('\n')
  const end = s.slice(1).findIndex(l => /^#{1,6} /.test(l))
  return (end < 0 ? s : s.slice(0, end + 1)).join('\n')
}

const PASSAGES: Array<[string, () => string]> = [
  ['the platform paragraph', preamble],
  ['Getting Started', () => section('## Getting Started')],
  ['Current and Plan', () => section('### Current and Plan')],
  ['Map Explorer, before its first subsection', () => lead('## Map Explorer')],
  ['Nearby Lifers', () => section('### Nearby Lifers')],
  ['Targets, sorting and filtering', () => section('### Sorting and filtering')],
  ['Settings, Default Location', () => section('### Default Location')],
  ['Settings, Setup', () => section('### Setup')],
]

describe('Help\'s Android location passages hold against the committed branch (QA-105)', () => {
  it('the branch in force is A: this file lands with the flip', () => {
    expect(ANDROID_LOCATION_BRANCH).toBe('A')
  })

  it.each(PASSAGES)('%s says nothing of location being absent on Android', (name, read) => {
    const text = read()
    expect(text.length, name).toBeGreaterThan(200)
    for (const phrase of ['no location controls', 'not on Android', 'does not ask']) {
      expect(text.includes(phrase), `${name}: "${phrase}"`).toBe(false)
    }
  })

  it('Getting Started gives the Android app the location step', () => {
    const gs = section('## Getting Started')
    const s = gs.split('\n').find(l => l.includes('have the location step'))
    expect(s).toBeDefined()
    expect(s).toContain('The Mac, Windows, iPhone, iPad, and Android apps have the location step')
    expect(gs).not.toContain('the Android app has none')
  })

  it('the Settings Setup entry says the Android step asks again each time, as the step itself does', () => {
    expect(section('### Setup')).toContain('On Windows and Android the location step asks again each time')
    expect(locationAskItem('android', false).text).toContain('asks each time setup runs')
  })

  it('the sentence on restoring location names Android\'s path', () => {
    const para = lead('## Map Explorer').split('\n').find(l => l.includes('If location is off or denied'))
    expect(para).toBeDefined()
    expect(para).toContain(`Settings ${ARROW} Apps ${ARROW} SnowRaven ${ARROW} Permissions ${ARROW} Location on Android`)
    expect(para).toContain('The Mac, Windows, iPhone, iPad, and Android apps')
  })

  it('the Android prompt sentence promises no choice an older Android lacks', () => {
    expect(help).toContain('On Android, Android asks in its own prompt the first time. On recent versions of Android the prompt also lets you choose approximate location, or allow it only this time.')
  })

  it('the passages hold no em dash', () => {
    for (const [name, read] of PASSAGES) expect(read().includes(EM_DASH), name).toBe(false)
  })

  it('the reader can fail: a passage that says "not on Android" is seen', () => {
    expect('**Use my location** (not on Android)'.includes('not on Android')).toBe(true)
    expect(() => section('## No such heading')).toThrow()
  })
})
