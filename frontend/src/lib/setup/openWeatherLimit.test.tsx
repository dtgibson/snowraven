// @vitest-environment jsdom
//
// QA-79 (first-run-setup-flow FR-77 and FR-66; schema.md sections 12 and 17):
// the one sentence on OpenWeather's daily call limit, in the OpenWeather API key
// step and in Help, each held to the phrase the copy module exports and to the
// figure as OPENWEATHER_FREE_DAILY_CALLS formats it, never to a number typed
// here. Help states the figure elsewhere in the same passage ("1,000 requests
// per day", "1,000 calls per day"), so the Help half reads the ONE sentence that
// names the daily call limit, and counts the phrase across the whole tracked
// file: at HEAD when this guard was written the phrase occurred nowhere in it,
// so exactly one occurrence, inside the passage, is the only green state, and a
// stray copy elsewhere cannot satisfy the row.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, render } from '@testing-library/react'
import {
  OPENWEATHER_FREE_DAILY_CALLS, openWeatherFreeCallsText, openWeatherLimitPhrase, openWeatherLimitSentence,
} from './apiKeysStepCopy'
import { getICloudState, resetICloudState } from '../icloud/icloudState'
import type { SetupStepProps } from './setupSteps'
import type { SetupStatus } from './setupSummary'
import OpenWeatherKeyStep from '../../components/setup/steps/OpenWeatherKeyStep'

const HELP = readFileSync(resolve(import.meta.dirname, '../../../../docs/HELP.md'), 'utf8')

function helpPassage(heading: string): string {
  const lines = HELP.split('\n')
  const start = lines.indexOf(heading)
  if (start === -1) return ''
  const end = lines.findIndex((l, i) => i > start && /^#{1,3} /.test(l))
  return lines.slice(start + 1, end).join('\n')
}
const sentences = (text: string) => text.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z*])/)
const count = (hay: string, needle: string) => hay.split(needle).length - 1

afterEach(() => {
  cleanup()
  resetICloudState()
})

describe('the figure and the phrase come from one constant', () => {
  it('the figure is formatted from OPENWEATHER_FREE_DAILY_CALLS', () => {
    expect(openWeatherFreeCallsText()).toBe(OPENWEATHER_FREE_DAILY_CALLS.toLocaleString('en-US'))
    expect(openWeatherLimitPhrase()).toContain(openWeatherFreeCallsText())
  })

  // The one content row, written as literals: the place and what to set.
  it('the phrase names the place (Billing plans) and the daily call limit', () => {
    expect(openWeatherLimitPhrase()).toMatch(/^Billing plans, set the daily call limit to /)
  })
})

describe('the OpenWeather API key step', () => {
  function props(): SetupStepProps {
    const status: SetupStatus = {
      ready: true, files: { ebird: null, ml: null }, keys: { ebird: false, openweather: false },
      ics: getICloudState(), icloudShown: false, alerts: null, location: null, locationRun: null,
      locationPending: false, importing: {},
    }
    const noop = () => {}
    return {
      mode: 'first-run', status, here: 'this device', kind: 'windows', ipad: false, mobile: false,
      imports: {}, filesInRun: new Set(), keysInRun: new Set(), steps: [], index: 4,
      labels: { returnTo: null, passOver: false, icloudIndex: null, nextIndex: 5, nextPassesOver: false, laterInSetup: true },
      nextLine: null, goForward: noop, goBack: noop, goToICloud: noop, announce: noop, onClosingMounted: noop,
      finish: noop, importFile: noop, saveKey: vi.fn(async () => ({ kind: 'saved' as const })),
      locationAsked: () => noop,
    } as SetupStepProps
  }

  it('renders the one sentence, once, holding no list, with the phrase and the figure', () => {
    const { container } = render(<OpenWeatherKeyStep {...props()} />)
    const nodes = container.querySelectorAll('[data-openweather-limit]')
    expect(nodes).toHaveLength(1)
    const text = nodes[0].textContent ?? ''
    expect(text).toBe(openWeatherLimitSentence())
    expect(sentences(text)).toHaveLength(1)
    expect(text).toContain(openWeatherLimitPhrase())
    expect(nodes[0].querySelector('ul, ol, li')).toBeNull()
    // The item's title reads "The daily call limit"; the sentence is the one
    // place the step says what to set it to.
    expect(count(container.textContent ?? '', 'set the daily call limit')).toBe(1)
  })
})

describe('Help says the same thing, in its OpenWeather API key passage', () => {
  const passage = helpPassage('### OpenWeather API key')

  it('the passage exists, and exactly one of its sentences names the daily call limit', () => {
    expect(passage.length).toBeGreaterThan(200)
    expect(sentences(passage).filter(s => s.includes('daily call limit'))).toHaveLength(1)
  })

  it('that sentence holds the phrase and the figure, each compared to the constant', () => {
    const s = sentences(passage).find(x => x.includes('daily call limit')) ?? ''
    expect(s).toContain(openWeatherLimitPhrase())
    expect(s).toContain(openWeatherFreeCallsText())
    expect(s).toContain('so you are never charged')
  })

  it('the phrase occurs exactly once in the whole of Help, inside that passage', () => {
    expect(count(HELP, openWeatherLimitPhrase())).toBe(1)
    expect(count(passage, openWeatherLimitPhrase())).toBe(1)
  })
})
