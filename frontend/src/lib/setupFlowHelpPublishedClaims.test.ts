/// <reference types="node" />
// HELP'S SETUP PASSAGES, HELD TO THE CODE (first-run-setup-flow FR-66, QA-65;
// schema.md section 17). The house pattern (palettePublishedClaims.test.ts,
// .claude/rules/docs-and-website.md): each row reads Help's OWN passage, first
// asserts the claim EXISTS (deleting the sentence must go red), then holds it
// to the source that makes it true. Names are derived from the step array and
// the essentials list, never typed in as an order.
//
// The Android clause of Getting Started is deliberately not pinned here: the
// held Android location group rewrites it (P9) and carries its own guard
// (helpAndroidLocation.test.ts, in that group). The OpenWeather limit sentence
// is held by lib/setup/openWeatherLimit.test.ts.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { SETUP_ESSENTIALS, SETUP_STEPS, stepMarkItem, type SetupItemId } from './setup/setupSteps'
import { RUN_SETUP_AGAIN, SETUP_SECTION_HEADER } from './setup/setupShellCopy'
import { locationAskItem } from './setup/setupFlowCopy'

const HELP = readFileSync(new URL('../../../docs/HELP.md', import.meta.url), 'utf8')

/** A `##` or `###` section: from its heading line to the next heading of the
 *  same or a higher level. */
function section(heading: string): string {
  const lines = HELP.split('\n')
  const level = heading.match(/^#+/)![0].length
  const start = lines.indexOf(heading)
  if (start === -1) return ''
  const end = lines.findIndex((l, i) => i > start && /^#+ /.test(l) && l.match(/^#+/)![0].length <= level)
  return lines.slice(start + 1, end === -1 ? undefined : end).join('\n')
}
const plain = (s: string) => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim()
/** The sentence of `text` that contains `needle`. */
function sentenceWith(text: string, needle: string): string {
  const at = text.indexOf(needle)
  if (at === -1) return ''
  const before = text.slice(0, at)
  const start = Math.max(before.lastIndexOf('. ') + 2, 0)
  const m = /[.;](?:\s|$)/.exec(text.slice(at))
  return text.slice(start === 1 ? 0 : start, m ? at + m.index + 1 : undefined).trim()
}

/** Each item as Help's Getting Started names it. */
const HELP_NAME: Record<Exclude<SetupItemId, 'key-sync'>, string> = {
  'ebird-backup': 'eBird backup',
  'ml-export': 'Macaulay Library export',
  'ebird-key': 'eBird API key',
  'openweather-key': 'OpenWeather API key',
  location: 'location',
  alerts: 'Alerts',
  'icloud-sync': 'iCloud Sync',
}
/** The order the step array asks for things in, from the steps themselves. */
const FLOW_ORDER = SETUP_STEPS
  .map(stepMarkItem)
  .filter((x): x is Exclude<SetupItemId, 'key-sync'> => x !== null && x !== 'key-sync')

const GETTING_STARTED = plain(section('## Getting Started'))
const OPENING = sentenceWith(GETTING_STARTED, 'It walks through')

describe('Getting Started describes setup in the flow\'s order (FR-66)', () => {
  it('the passage exists and says setup opens at first launch', () => {
    expect(GETTING_STARTED).toContain('setup opens')
    expect(OPENING.length).toBeGreaterThan(100)
  })

  it('names every item the step array asks for, in the array\'s order', () => {
    expect(FLOW_ORDER.length).toBe(7)
    let from = 0
    for (const id of FLOW_ORDER) {
      const at = OPENING.indexOf(HELP_NAME[id], from)
      expect(at, `${HELP_NAME[id]} after position ${from}`).toBeGreaterThanOrEqual(from)
      from = at + HELP_NAME[id].length
    }
  })

  it('names the two essentials, and nothing else, as needed', () => {
    const marked = /marking the two SnowRaven needs \(([^)]*)\)/.exec(OPENING)?.[1] ?? ''
    expect(marked).not.toBe('')
    const named = FLOW_ORDER.filter(id => new RegExp(`\\b${HELP_NAME[id]}\\b`).test(marked))
    expect(named.sort()).toEqual([...SETUP_ESSENTIALS].sort())
  })

  it('the numbered list follows the first four steps that ask, and marks exactly the essentials as needed', () => {
    const list = section('## Getting Started').split('\n').filter(l => /^\d+\. /.test(l)).map(plain)
    expect(list).toHaveLength(4)
    const firstFour = FLOW_ORDER.slice(0, 4)
    const needsWords = /one of the two things SnowRaven needs|the other thing SnowRaven needs/
    list.forEach((item, i) => {
      const id = firstFour[i]
      const word = id === 'ebird-backup' ? 'eBird backup' : id === 'ml-export' ? 'ML export' : HELP_NAME[id]
      expect(item, `item ${i + 1}`).toContain(word)
      expect(needsWords.test(item), `item ${i + 1} needed`).toBe((SETUP_ESSENTIALS as readonly string[]).includes(id))
      expect(/This is optional/.test(item), `item ${i + 1} optional`).toBe(!(SETUP_ESSENTIALS as readonly string[]).includes(id))
    })
  })

  it('says Windows has the location step', () => {
    const s = sentenceWith(GETTING_STARTED, 'have the location step')
    expect(s).toContain('Windows')
  })

  it('names Skip setup and the way back in, by their on-screen labels', () => {
    expect(GETTING_STARTED).toContain('Skip setup')
    expect(sentenceWith(GETTING_STARTED, RUN_SETUP_AGAIN)).toContain('Settings')
  })
})

describe('the Settings walkthrough (FR-61, FR-66)', () => {
  const SETTINGS = section('## Settings')
  it('ends with a Setup entry naming Run setup again', () => {
    const headings = SETTINGS.split('\n').filter(l => l.startsWith('### '))
    expect(headings.at(-1)).toBe(`### ${SETUP_SECTION_HEADER}`)
    const entry = plain(section(`### ${SETUP_SECTION_HEADER}`))
    expect(entry).toContain(RUN_SETUP_AGAIN)
    expect(entry).toContain('The last section of the Settings tab')
  })

  it('its Windows sentence matches the step: on Windows the location step asks each time setup runs', () => {
    const entry = plain(section(`### ${SETUP_SECTION_HEADER}`))
    expect(sentenceWith(entry, 'On Windows')).toContain('asks again each time')
    expect(locationAskItem('windows', false).text).toContain('asks each time setup runs')
  })

  it('Acknowledgments no longer calls itself the last section', () => {
    const ack = plain(section('### Acknowledgments'))
    expect(ack).toContain('just above Setup')
    expect(ack).not.toMatch(/The last section/)
  })
})

describe('iCloud Sync: what "uploaded" means (schema.md section 6.6)', () => {
  it('the sentence exists, beside the rule it explains, and says what is compared', () => {
    const icloud = plain(section('### iCloud Sync (Mac, iPhone and iPad)'))
    const s = sentenceWith(icloud, 'Uploaded means')
    expect(s).toContain('by hand')
    expect(s).toContain('not when the copy reached iCloud')
    expect(icloud.indexOf('Uploaded means')).toBeGreaterThan(icloud.indexOf('most recently uploaded copy wins'))
  })
})

describe('the edited passages hold no em dash', () => {
  it('Getting Started, the Settings Setup entry, Acknowledgments and iCloud Sync', () => {
    for (const h of ['## Getting Started', `### ${SETUP_SECTION_HEADER}`, '### Acknowledgments', '### iCloud Sync (Mac, iPhone and iPad)']) {
      expect(section(h).length, h).toBeGreaterThan(0)
      expect(section(h), h).not.toContain('\u2014')
    }
  })
})
