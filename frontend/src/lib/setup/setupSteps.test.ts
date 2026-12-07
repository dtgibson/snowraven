// @vitest-environment jsdom
// QA-15 to QA-18, QA-74 (first-run-setup-flow schema.md section 20.1): the
// step order, walked by NEIGHBOR, never by position, so an absent step leaves
// the rest in order; the totals computed from the array and compared to
// section 3's table; the essentials and the covers.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const os = vi.hoisted(() => ({ name: 'macos' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const branch = vi.hoisted(() => ({ value: 'B' as 'A' | 'B' }))
vi.mock('../androidLocation', () => ({
  get ANDROID_LOCATION_BRANCH() { return branch.value },
}))

import { isEssential, SETUP_ESSENTIALS, SETUP_STEPS, stepMarkItem, stepsFor, type SetupStepId } from './setupSteps'

const win = window as unknown as Record<string, unknown>
const ORDER: SetupStepId[] = [
  'welcome', 'ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'alerts', 'icloud', 'closing',
]

type Config = { name: string; tauri: boolean; os?: string; secure?: boolean; geo?: boolean; branch?: 'A' | 'B'; total: number }
const CONFIGS: Config[] = [
  { name: 'Mac', tauri: true, os: 'macos', total: 8 },
  { name: 'iPhone and iPad', tauri: true, os: 'ios', total: 9 },
  { name: 'Windows', tauri: true, os: 'windows', total: 7 },
  { name: 'Android under A', tauri: true, os: 'android', branch: 'A', total: 7 },
  { name: 'Android under B', tauri: true, os: 'android', branch: 'B', total: 6 },
  { name: 'web, secure', tauri: false, secure: true, geo: true, total: 7 },
  { name: 'web, plain HTTP', tauri: false, secure: false, geo: true, total: 6 },
]

let secureDescriptor: PropertyDescriptor | undefined
let geoDescriptor: PropertyDescriptor | undefined
beforeEach(() => {
  secureDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
  geoDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation')
})
afterEach(() => {
  delete win['__TAURI_INTERNALS__']
  if (secureDescriptor) Object.defineProperty(window, 'isSecureContext', secureDescriptor)
  else delete (window as unknown as Record<string, unknown>).isSecureContext
  if (geoDescriptor) Object.defineProperty(navigator, 'geolocation', geoDescriptor)
  else delete (navigator as unknown as Record<string, unknown>).geolocation
  branch.value = 'B'
})

function configure(c: Config) {
  if (c.tauri) win['__TAURI_INTERNALS__'] = {}
  else delete win['__TAURI_INTERNALS__']
  os.name = c.os ?? 'macos'
  branch.value = c.branch ?? 'B'
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: c.secure ?? false })
  if (c.geo) Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: () => {} } })
  else delete (navigator as unknown as Record<string, unknown>).geolocation
}

describe.each(CONFIGS)('the step order in the $name configuration', c => {
  it('every adjacent pair is an allowed neighbor under the one order', () => {
    configure(c)
    const ids = stepsFor().map(s => s.id)
    for (let i = 1; i < ids.length; i++) {
      expect(ORDER.indexOf(ids[i]), `${ids[i - 1]} -> ${ids[i]}`).toBeGreaterThan(ORDER.indexOf(ids[i - 1]))
    }
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids[0]).toBe('welcome')
    expect(ids[ids.length - 1]).toBe('closing')
    expect(ids[1]).toBe('ebird-backup')
    expect(ids[ids.indexOf('ebird-key') + 1]).toBe('openweather-key')
    if (ids.includes('icloud')) expect(ids[ids.length - 2]).toBe('icloud')
    if (ids.includes('alerts')) {
      expect(ids[ids.indexOf('alerts') - 1]).toBe('location')
      expect(ids[ids.indexOf('alerts') + 1]).toBe('icloud')
    }
  })

  it('the total is computed from the array and equals section 3', () => {
    configure(c)
    expect(stepsFor().length).toBe(c.total)
  })
})

describe('the neighbors section 20.1 names', () => {
  it('the OpenWeather step leads to closing on plain HTTP and on Android under B, and to location on Android under A', () => {
    const after = (c: Config) => { configure(c); const ids = stepsFor().map(s => s.id); return ids[ids.indexOf('openweather-key') + 1] }
    expect(after(CONFIGS.find(c => c.name === 'web, plain HTTP')!)).toBe('closing')
    expect(after(CONFIGS.find(c => c.name === 'Android under B')!)).toBe('closing')
    expect(after(CONFIGS.find(c => c.name === 'Android under A')!)).toBe('location')
  })

  it('a secure context without the geolocation API has no location step', () => {
    configure({ name: 'x', tauri: false, secure: true, geo: false, total: 6 })
    expect(stepsFor().map(s => s.id)).not.toContain('location')
  })

  it('a re-run walks the same array (stepsFor takes no mode)', () => {
    configure(CONFIGS[0])
    expect(stepsFor.length).toBe(0)
    expect(stepsFor().map(s => s.id)).toEqual(stepsFor().map(s => s.id))
  })
})

describe('essentials and covers', () => {
  it('SETUP_ESSENTIALS is exactly the eBird backup and the eBird key', () => {
    expect([...SETUP_ESSENTIALS].sort()).toEqual(['ebird-backup', 'ebird-key'])
  })

  it('every covered item appears in exactly one step, and the mark item is the first covered', () => {
    const seen = new Map<string, number>()
    for (const s of SETUP_STEPS) for (const item of s.covers) seen.set(item, (seen.get(item) ?? 0) + 1)
    for (const [item, n] of seen) expect(n, item).toBe(1)
    for (const s of SETUP_STEPS) expect(stepMarkItem(s)).toBe(s.covers[0] ?? null)
    expect(stepMarkItem(SETUP_STEPS.find(s => s.id === 'welcome')!)).toBeNull()
    expect(stepMarkItem(SETUP_STEPS.find(s => s.id === 'closing')!)).toBeNull()
  })

  it('nothing but the two essentials is essential', () => {
    const all = SETUP_STEPS.flatMap(s => s.covers)
    expect(all.filter(isEssential).sort()).toEqual(['ebird-backup', 'ebird-key'])
  })

  it('the descriptor order is the one order', () => {
    expect(SETUP_STEPS.map(s => s.id)).toEqual(ORDER)
  })
})
