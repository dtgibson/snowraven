// The words of the two API key steps, keyed by slot (first-run-setup-flow
// schema.md section 12; design-spec.md steps 4 and 5). Lazy.
//
// OpenWeather's free allowance is a third party's figure and can change, so it
// is typed once, here, and formatted into every sentence that states it: the
// step's two sentences and Help's limit sentence (docs/HELP.md, "OpenWeather
// API key"). openWeatherLimit.test.ts holds the step's sentence and Help's to
// the phrase below and to the constant, never to a number typed in the test.

import type { KeySlot } from '../storage'

/** OpenWeather's free One Call by Call allowance, calls a day. */
export const OPENWEATHER_FREE_DAILY_CALLS = 1000

/** The figure as every sentence shows it. */
export function openWeatherFreeCallsText(): string {
  return OPENWEATHER_FREE_DAILY_CALLS.toLocaleString('en-US')
}

/** The phrase the step's limit sentence and Help's both contain: the place
 *  the limit is set and the figure to set it to. */
export function openWeatherLimitPhrase(): string {
  return `Billing plans, set the daily call limit to ${openWeatherFreeCallsText()}`
}

/** FR-77: the one sentence on the daily call limit. One sentence, no steps. */
export function openWeatherLimitSentence(): string {
  return `In your OpenWeather account’s ${openWeatherLimitPhrase()}, the free allowance, so you are never charged.`
}

export const KEY_WHAT = 'An API key is a private code SnowRaven uses to ask a service questions on your behalf.'

export function keyLede(slot: KeySlot, here: string): string {
  return slot === 'ebird'
    ? `${KEY_WHAT} The eBird key is one of the two things SnowRaven needs. It is saved on ${here} and sent only to eBird.`
    : `Adds the weather to any checklist you look up. The key is saved on ${here} and sent only to OpenWeather.`
}

export const KEY_CARD_LEAD: Record<KeySlot, string> = {
  ebird: 'What it is for',
  openweather: 'Before you get one',
}

/** The card's first item. The widgets and Alerts clause is on iPhone and iPad only. */
export function keyWhy(slot: KeySlot, ios: boolean): string {
  if (slot === 'ebird') {
    return 'Anything that asks eBird a question needs it: a checklist for a weather lookup, a county species list for Targets, recent sightings for the Map Explorer'
      + (ios ? ', and the home-screen widgets and Alerts' : '') + '. It is free.'
  }
  return `Used for weather only. The key must be subscribed to the “One Call by Call” plan, and subscribing needs a payment card on file with OpenWeather even though the first ${openWeatherFreeCallsText()} calls a day are free.`
}

export const LIMIT_LEAD = 'The daily call limit'

export const KEYGEN_URL = 'https://ebird.org/api/keygen'
export const KEYGEN_TEXT = 'ebird.org/api/keygen'
export const OPENWEATHER_URL = 'https://openweathermap.org/api'
export const OPENWEATHER_TEXT = 'openweathermap.org'

export const FIELD_LABEL: Record<KeySlot, string> = {
  ebird: 'eBird API Key',
  openweather: 'OpenWeather API Key',
}
export function fieldLabel(slot: KeySlot, saved: boolean): string {
  return saved ? `${FIELD_LABEL[slot]}, replacement` : FIELD_LABEL[slot]
}
export function fieldPlaceholder(saved: boolean): string {
  return saved ? 'Enter new key to replace' : 'Paste your API key'
}

export function keySavedLine(here: string): string {
  return `A key is saved on ${here}. Setup never shows it.`
}

export const KEY_SAVED_ANNOUNCE: Record<KeySlot, string> = {
  ebird: 'eBird key saved.',
  openweather: 'OpenWeather key saved.',
}

export type KeyForward = { label: 'Not now' | 'Save and continue' | 'Continue'; primary: boolean }

/** The forward control's label and register (schema.md section 12's table):
 *  two facts in, one answer out, and the control is never disabled. Whitespace
 *  alone counts as empty, as it does in saveApiKey. */
export function keyForward(saved: boolean, typed: string): KeyForward {
  if (typed.trim() !== '') return { label: 'Save and continue', primary: true }
  if (saved) return { label: 'Continue', primary: true }
  return { label: 'Not now', primary: false }
}
