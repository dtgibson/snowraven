// @vitest-environment jsdom
// The Alerts step's words (first-run-setup-flow schema.md section 11, FR-41;
// QA-32, QA-34). Delivery rows hold the two sentences the step borrows to the
// Alerts section's own constants by identity; ONE content row holds the step's
// own items to the facts FR-41 requires, written as literals here. The copy
// register: no em dash in any exported string.

import { describe, expect, it } from 'vitest'
import * as copy from './alertsStepCopy'
import { alertsItems, alertsOnAnnounce, alertsOnRest, NEED_LINES, NEED_NAMES, NOTIFICATIONS_DENIED } from './alertsStepCopy'
import { FINE_NETWORK, NOTIFICATIONS_DENIED as SECTION_NOTIFICATIONS_DENIED } from '../alerts/alertsCopy'

function lead(l: string, system = 'iOS') {
  const item = alertsItems(system).find(i => i.lead === l)
  if (!item) throw new Error(`no item led "${l}"`)
  return item.text
}

/** Every string the module exports, functions called with each boolean. */
function allStrings(): string[] {
  const out: string[] = []
  const walk = (v: unknown) => {
    if (typeof v === 'string') out.push(v)
    else if (typeof v === 'function') { walk(v(false)); walk(v(true)) }
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  Object.values(copy).forEach(walk)
  return out
}

describe('what the step borrows (delivery)', () => {
  it('"what a check sends" is the Alerts section\'s own sentence', () => {
    expect(lead('What a check sends')).toBe(FINE_NETWORK)
  })

  it('the refused-notifications sentence is the Alerts section\'s own', () => {
    expect(NOTIFICATIONS_DENIED).toBe(SECTION_NOTIFICATIONS_DENIED)
  })

  it('the on-announcement with notifications refused says checks fill the inbox and no banner is sent', () => {
    expect(alertsOnAnnounce(true)).toContain('no banner')
    expect(alertsOnAnnounce(false)).not.toContain('banner')
  })
})

describe('FR-41\'s points (content)', () => {
  it('the items carry each fact the requirement names', () => {
    // True whether notifications were never asked, allowed or refused, and it
    // names the system the step runs on (amended after QA, 2026-12-06, D-42).
    expect(lead('Notifications')).toBe('If iOS has not asked you before, it asks whether SnowRaven may send notifications when you turn Alerts on. That prompt is the notification permission, and setup never asks for it any other way.')
    expect(lead('Notifications', 'iPadOS')).toBe('If iPadOS has not asked you before, it asks whether SnowRaven may send notifications when you turn Alerts on. That prompt is the notification permission, and setup never asks for it any other way.')
    expect(lead('Its settings')).toMatch(/place, radius, cadence, and quiet hours .*Settings, under Alerts/)
    expect(lead('Turning it off')).toMatch(/at any time/)
    expect(Object.values(NEED_NAMES)).toEqual(['An eBird API key', 'Your eBird backup', 'A place to measure from'])
    expect(copy.NEEDS_TITLE).toMatch(/three/)
  })

  it('the place line says the place is set in Settings, whether it is chosen or not', () => {
    for (const l of [NEED_LINES.placeChosen, NEED_LINES.placeNotChosen]) expect(`${l.lead} ${l.rest}`).toContain('Settings, under Alerts')
    expect(alertsOnRest(true)).toContain('Settings, under Alerts')
    expect(alertsOnRest(false)).toContain('Settings, under Alerts')
  })

  it('the not-known lines say SnowRaven could not check, never that the thing is missing', () => {
    expect(`${NEED_LINES.keyUnknown.lead} ${NEED_LINES.keyUnknown.rest}`).toMatch(/couldn't check/)
    expect(`${NEED_LINES.backupUnknown.lead} ${NEED_LINES.backupUnknown.rest}`).toMatch(/couldn't check/)
  })
})

describe('the register', () => {
  it('no exported string holds an em dash', () => {
    const strings = allStrings()
    expect(strings.length).toBeGreaterThan(20)
    for (const s of strings) expect(s.includes('\u2014'), s).toBe(false)
  })
})
