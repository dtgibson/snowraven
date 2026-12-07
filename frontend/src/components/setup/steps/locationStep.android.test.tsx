// @vitest-environment jsdom
// The flow's location step, on Android and beside it (first-run-setup-flow
// schema.md sections 6.2 to 6.7 and 20.6; QA-98). The branch is mocked through
// a getter and never read from the committed constant, so every row here is
// green on both sides of the flip (section 23.3). The platform is the real
// probe over a mocked `platform()`; the WebView's geolocation, the browser's
// permissions query, the desktop native command and the iOS plugin are each
// a recording double, so "what was asked" is a count. `requestLocationPermission`
// is the real function behind a recording wrapper, so "through the function
// the location controls call" is measured, not assumed.
//
// The same four assertions (nothing asked without a yes; one request per
// yes; a refusal shows that platform's refused sentence with no second yes;
// a failure shows the not-asked layout with its sentence) run in the Android,
// Windows, Mac and web configurations from one roster. The granted answer
// carries sentinel coordinates that are searched for everywhere.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const os = vi.hoisted(() => ({ name: 'android' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const invokeMock = vi.hoisted(() => vi.fn<(cmd: string, args?: unknown) => Promise<unknown>>(async () => null))
vi.mock('@tauri-apps/api/core', () => ({ invoke: invokeMock }))
const geoPlugin = vi.hoisted(() => ({ checkPermissions: vi.fn(), requestPermissions: vi.fn(), getCurrentPosition: vi.fn() }))
vi.mock('@tauri-apps/plugin-geolocation', () => geoPlugin)
const branch = vi.hoisted(() => ({ value: 'A' as 'A' | 'B' }))
vi.mock('../../../lib/androidLocation', () => ({ get ANDROID_LOCATION_BRANCH() { return branch.value } }))
const macRead = vi.hoisted(() => ({ value: true }))
vi.mock('../../../lib/macLocationRead', () => ({ get MAC_LOCATION_READ() { return macRead.value } }))
const req = vi.hoisted(() => ({ spy: null as null | { mock: { calls: unknown[][] } } }))
vi.mock('../../../lib/location', async orig => {
  const real = await orig<typeof import('../../../lib/location')>()
  const spy = vi.fn(real.requestLocationPermission)
  req.spy = spy
  return { ...real, requestLocationPermission: spy }
})

import LocationStep from './LocationStep'
import ClosingStep from './ClosingStep'
import { describeLocationError, refusedLocationError, type LocationError, type LocationPermission, type LocationPermissionOutcome } from '../../../lib/location'
import { stepsFor, type SetupStepProps } from '../../../lib/setup/setupSteps'
import type { SetupPlatformKind } from '../../../lib/platformGates'
import type { SetupStatus } from '../../../lib/setup/setupSummary'
import {
  ALLOW_LOCATION, EXTRAS_TITLE, ITEM_NAMES, LOCATION_NO_POSITION, LOCATION_OFF_LEAD, locationAllowedLead, NOT_NOW, ROW, systemName,
} from '../../../lib/setup/setupFlowCopy'
import { storage } from '../../../lib/storage'
import { transport } from '../../../lib/transport'
import { setupStatus, stepProps } from '../../../test/setupStepHarness'
import { readSource, shippedSourceFiles, stripComments } from '../../../test/sourceScan'

const LAT = 12.3456789
const LNG = -98.7654321
const SENTINELS = [String(LAT), String(LNG)]
const win = window as unknown as Record<string, unknown>
const nav = navigator as unknown as Record<string, unknown>

type GeoCall = { ok: (p: unknown) => void; err: (e: { code: number }) => void }
let geoCalls: GeoCall[] = []
const geo = vi.fn((ok: GeoCall['ok'], err: GeoCall['err']) => { geoCalls.push({ ok, err }) })
const permQuery = vi.fn(async () => ({ state: 'prompt' as PermissionState }))
let consoleCalls: unknown[][] = []

/** How a configuration's request is answered, one case at a time. */
type Answer = 'granted' | 'refused' | 'timeout' | 'other' | 'granted-after-failed-fix'
type Config = {
  name: string
  kind: SetupPlatformKind
  read: LocationPermission
  setup: () => void
  /** The mechanism a yes reaches, counted. */
  mechanism: () => number
  /** Answers the pending request. */
  answer: (a: Answer) => Promise<void>
  /** The failures this platform can produce, with the error each maps to. */
  failures: [Answer, LocationError][]
}

function tauri(name: string) {
  win['__TAURI_INTERNALS__'] = {}
  os.name = name
}
function getLocationCalls(): number {
  return invokeMock.mock.calls.filter(c => c[0] === 'get_location').length
}
/** The desktop command answers per case; the Mac's re-read answers with `auth`. */
function desktopAnswer(a: Answer) {
  const get = a === 'granted' ? Promise.resolve({ lat: LAT, lng: LNG })
    : a === 'refused' ? Promise.reject('permission-denied')
    : Promise.reject('position-unavailable')
  const auth = a === 'granted' || a === 'granted-after-failed-fix' ? 'authorized' : a === 'refused' ? 'denied' : 'not-determined'
  get.catch(() => {})
  invokeMock.mockImplementation(async (cmd: string) => {
    if (cmd === 'get_location') return get
    if (cmd === 'location_authorization') return auth
    return null
  })
}
async function geoAnswer(a: Answer) {
  const call = geoCalls[geoCalls.length - 1]
  if (!call) throw new Error('no geolocation request is pending')
  permQuery.mockResolvedValue({ state: a === 'granted' ? 'granted' : a === 'refused' ? 'denied' : 'prompt' })
  if (a === 'granted') call.ok({ coords: { latitude: LAT, longitude: LNG, accuracy: 5 }, timestamp: 1 })
  else call.err({ code: a === 'refused' ? 1 : a === 'timeout' ? 3 : 2 })
}

const CONFIGS: Config[] = [
  {
    name: 'Android',
    kind: 'android',
    read: 'unknown',
    setup: () => tauri('android'),
    mechanism: () => geo.mock.calls.length,
    answer: async a => geoAnswer(a),
    failures: [['timeout', { code: 'timeout' }], ['other', { code: 'unavailable', platform: 'tauri' }]],
  },
  {
    name: 'Windows',
    kind: 'windows',
    read: 'unknown',
    setup: () => { tauri('windows'); vi.stubEnv('DEV', false) },
    mechanism: getLocationCalls,
    answer: async () => {},
    failures: [['other', { code: 'unavailable', platform: 'tauri' }]],
  },
  {
    name: 'Mac',
    kind: 'mac',
    read: 'ask',
    setup: () => { tauri('macos'); vi.stubEnv('DEV', false) },
    mechanism: getLocationCalls,
    answer: async () => {},
    failures: [['other', { code: 'unavailable', platform: 'tauri' }]],
  },
  {
    name: 'web',
    kind: 'web',
    read: 'ask',
    setup: () => { delete win['__TAURI_INTERNALS__']; os.name = 'macos' },
    mechanism: () => geo.mock.calls.length,
    answer: async a => geoAnswer(a),
    failures: [['timeout', { code: 'timeout' }], ['other', { code: 'unavailable' }]],
  },
]
const isDesktop = (c: Config) => c.kind === 'windows' || c.kind === 'mac'

beforeEach(() => {
  branch.value = 'A'
  macRead.value = true
  geoCalls = []
  geo.mockClear()
  permQuery.mockReset()
  permQuery.mockResolvedValue({ state: 'prompt' })
  invokeMock.mockReset()
  invokeMock.mockResolvedValue(null)
  for (const f of Object.values(geoPlugin)) f.mockReset()
  ;(req.spy as unknown as ReturnType<typeof vi.fn>).mockClear()
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: geo } })
  Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: permQuery } })
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
  consoleCalls = []
  for (const m of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, m).mockImplementation((...args: unknown[]) => { consoleCalls.push(args) })
  }
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  delete win['__TAURI_INTERNALS__']
  delete nav['geolocation']
  delete nav['permissions']
  delete win['isSecureContext']
})

function requests(): number {
  return req.spy!.mock.calls.length
}
/** Spies every storage-seam method and both transport verbs; returns their calls. */
function spyOutbound(): () => unknown[][] {
  const spies: { mock: { calls: unknown[][] } }[] = []
  const proto = Object.getPrototypeOf(storage) as Record<string, unknown>
  for (const name of Object.getOwnPropertyNames(proto)) {
    if (name === 'constructor' || typeof proto[name] !== 'function') continue
    spies.push(vi.spyOn(storage as unknown as Record<string, () => unknown>, name))
  }
  spies.push(vi.spyOn(transport, 'get'), vi.spyOn(transport, 'post'))
  return () => spies.flatMap(s => s.mock.calls)
}
function everythingRendered(): string[] {
  const out: string[] = [document.body.textContent ?? '']
  for (const el of Array.from(document.body.querySelectorAll('*'))) for (const a of Array.from(el.attributes)) out.push(a.value)
  return out
}
function statusText(): string {
  return document.querySelector('.sr-setup-status p')?.textContent ?? ''
}

/** The step as the body drives it: a yes takes the run's callback, and each answer re-renders the step from status. */
function harness(c: Config, extra: Partial<SetupStatus> = {}) {
  const outcomes: LocationPermissionOutcome[] = []
  const answered = vi.fn((o: LocationPermissionOutcome) => { outcomes.push(o) })
  const locationAsked = vi.fn(() => answered)
  const goForward = vi.fn()
  const base: Partial<SetupStepProps> = { kind: c.kind, here: 'this device', locationAsked, goForward }
  const statusOf = (run: LocationPermissionOutcome | null) => setupStatus({ location: c.read, locationRun: run, ...extra })
  const view = render(<LocationStep {...stepProps({ ...base, status: statusOf(null) })} />)
  const show = (run: LocationPermissionOutcome | null) => view.rerender(<LocationStep {...stepProps({ ...base, status: statusOf(run) })} />)
  return { outcomes, answered, locationAsked, goForward, show, view }
}
async function yes(c: Config, a: Answer, h: ReturnType<typeof harness>) {
  const before = h.answered.mock.calls.length
  if (isDesktop(c)) desktopAnswer(a)
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: ALLOW_LOCATION })) })
  await act(async () => { await c.answer(a) })
  await waitFor(() => expect(h.answered.mock.calls.length).toBe(before + 1))
  return h.outcomes[h.outcomes.length - 1]
}

describe('presence and order (QA-98)', () => {
  it('with the branch at A, the Android flow has location directly after the OpenWeather key and before the closing step', () => {
    tauri('android')
    branch.value = 'A'
    const ids = stepsFor().map(s => s.id)
    const at = ids.indexOf('location')
    expect(at).toBeGreaterThan(0)
    expect(ids[at - 1]).toBe('openweather-key')
    expect(ids[at + 1]).toBe('closing')
  })

  it('with the branch at B, the Android flow has no location step', () => {
    tauri('android')
    branch.value = 'B'
    expect(stepsFor().map(s => s.id)).not.toContain('location')
  })

  it('in each other configuration the step is present, on the web only in a secure context', () => {
    for (const c of CONFIGS) {
      c.setup()
      expect(stepsFor().map(s => s.id), c.name).toContain('location')
    }
    delete win['__TAURI_INTERNALS__']
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false })
    expect(stepsFor().map(s => s.id)).not.toContain('location')
  })
})

describe.each(CONFIGS)('the $name configuration', c => {
  beforeEach(() => c.setup())

  it('arriving, choosing not now and leaving ask nothing of anything', () => {
    const h = harness(c)
    fireEvent.click(screen.getByRole('button', { name: NOT_NOW }))
    h.view.unmount()
    expect(h.goForward).toHaveBeenCalledTimes(1)
    expect(h.locationAsked).not.toHaveBeenCalled()
    expect(requests()).toBe(0)
    expect(geo).not.toHaveBeenCalled()
    expect(permQuery).not.toHaveBeenCalled()
    expect(invokeMock).not.toHaveBeenCalled()
    for (const f of Object.values(geoPlugin)) expect(f).not.toHaveBeenCalled()
  })

  it('a yes makes one request through requestLocationPermission, reaching the platform once; granted with sentinel coordinates, the step says so and the coordinates go nowhere', async () => {
    const outbound = spyOutbound()
    const h = harness(c)
    const outcome = await yes(c, 'granted', h)
    expect(requests()).toBe(1)
    expect(c.mechanism()).toBe(1)
    expect(h.locationAsked).toHaveBeenCalledTimes(1)
    expect(outcome).toBe('granted')
    h.show(outcome)
    expect(statusText()).toBe(`${locationAllowedLead(c.kind, false)} ${LOCATION_NO_POSITION}`)
    expect(screen.queryByRole('button', { name: ALLOW_LOCATION })).toBeNull()
    for (const s of SENTINELS) {
      for (const r of everythingRendered()) expect(r).not.toContain(s)
      expect(JSON.stringify(h.outcomes)).not.toContain(s)
      expect(JSON.stringify(consoleCalls)).not.toContain(s)
      expect(JSON.stringify(outbound())).not.toContain(s)
    }
    // No Default Location is saved: the step writes nothing through any seam.
    expect(outbound()).toEqual([])
  })

  it('a refusal shows this platform\'s refused sentence and no second yes', async () => {
    const h = harness(c)
    const outcome = await yes(c, 'refused', h)
    expect(outcome).toBe('refused')
    h.show(outcome)
    expect(statusText()).toBe(`${LOCATION_OFF_LEAD} ${describeLocationError(refusedLocationError())}`)
    expect(screen.queryByRole('button', { name: ALLOW_LOCATION })).toBeNull()
    expect(requests()).toBe(1)
  })

  it.each(c.failures)('a failure (%s) shows the not-asked layout with its sentence; both choices are offered; the closing row is not known, never off; a second yes asks once more', async (a, err) => {
    const h = harness(c)
    const outcome = await yes(c, a, h)
    expect(outcome).toEqual({ failed: err })
    h.show(outcome)
    const sentence = describeLocationError(err)
    expect(statusText()).toBe(sentence)
    expect(document.querySelector('.sr-setup-status')!.className).not.toContain('off')
    expect(screen.getByRole('button', { name: ALLOW_LOCATION })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: NOT_NOW }))
    expect(h.goForward).toHaveBeenCalledTimes(1)

    const second = await yes(c, a, h)
    expect(second).toEqual({ failed: err })
    expect(requests()).toBe(2)
    expect(c.mechanism()).toBe(2)
    h.view.unmount()

    render(<ClosingStep {...stepProps({ kind: c.kind, steps: stepsFor(), status: setupStatus({ location: c.read, locationRun: outcome }) })} />)
    const list = screen.getByRole('list', { name: EXTRAS_TITLE })
    const row = Array.from(list.querySelectorAll('li')).find(li => li.querySelector('.sr-setup-sum-name')?.textContent === ITEM_NAMES.location)!
    expect(row.getAttribute('data-state')).toBe('unsettled')
    const l = ROW.locationFailed(sentence)
    expect(row.querySelector('.sr-setup-sum-state')?.textContent).toBe(`${l.lead} ${l.rest}`)
    expect(row.textContent).not.toContain(ROW.locationOff('').lead)
  })
})

describe('the platform specifics', () => {
  it('Android\'s refused sentence is the Android one, not the Mac\'s, Windows\' or a browser\'s (content)', () => {
    tauri('android')
    const s = describeLocationError(refusedLocationError())
    expect(s).toMatch(/^Allow location for SnowRaven in Settings .* Apps .* SnowRaven .* Permissions .* Location, and make sure Location is turned on/)
    expect(s).not.toMatch(/System Settings|Windows Settings|browser/)
  })

  it('on the Mac, a fix that fails with the permission granted reads as allowed (S-11)', async () => {
    const c = CONFIGS.find(x => x.kind === 'mac')!
    c.setup()
    const h = harness(c)
    const outcome = await yes(c, 'granted-after-failed-fix', h)
    expect(outcome).toBe('granted')
    h.show(outcome)
    expect(statusText()).toBe(`${locationAllowedLead('mac', false)} ${LOCATION_NO_POSITION}`)
  })

  it('on the Mac with its read not yet measured, the step does not promise a prompt and the request\'s own answer stands', async () => {
    const c = CONFIGS.find(x => x.kind === 'mac')!
    c.setup()
    macRead.value = false
    const h = harness(c)
    // It cannot tell whether macOS has asked, so the ask sentence is true either
    // way (first-run-setup-flow D-37); with the read on it keeps its first form.
    const card = () => h.view.container.textContent ?? ''
    expect(card()).toContain('If macOS has not asked you before, it shows its own prompt, and you answer there. Saying yes here asks macOS whether SnowRaven may use location.')
    expect(card()).not.toContain('only raises that prompt')
    macRead.value = true
    h.show(null)
    expect(card()).toContain('macOS shows its own prompt, and you answer there. Saying yes here only raises that prompt.')
    macRead.value = false
    h.show(null)
    const outcome = await yes(c, 'granted-after-failed-fix', h)
    expect(outcome).toEqual({ failed: { code: 'unavailable', platform: 'tauri' } })
    expect(invokeMock.mock.calls.map(x => x[0])).toEqual(['get_location'])
  })

  it('with the branch at B, a yes on Android reaches no geolocation and answers unavailable', async () => {
    tauri('android')
    branch.value = 'B'
    const h = harness(CONFIGS[0])
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: ALLOW_LOCATION })) })
    await waitFor(() => expect(h.answered).toHaveBeenCalledTimes(1))
    expect(h.outcomes).toEqual([{ failed: { code: 'unavailable', platform: 'tauri' } }])
    expect(geo).not.toHaveBeenCalled()
  })
})

describe('no read on Android (S-29)', () => {
  beforeEach(() => tauri('android'))

  it('a run with no yes ends with the closing row not asked, naming Android', () => {
    render(<ClosingStep {...stepProps({ kind: 'android', steps: stepsFor(), status: setupStatus({ location: 'unknown' }) })} />)
    const list = screen.getByRole('list', { name: EXTRAS_TITLE })
    const row = Array.from(list.querySelectorAll('li')).find(li => li.querySelector('.sr-setup-sum-name')?.textContent === ITEM_NAMES.location)!
    const l = ROW.locationNotAskedRun(systemName('android', false))
    expect(row.querySelector('.sr-setup-sum-state')?.textContent).toBe(`${l.lead} ${l.rest}`)
    expect(l.rest).toContain('Android')
    expect(row.getAttribute('data-state')).toBe('no')
  })

  it('a second run after a granted answer arrives as not asked, with the yes offered', () => {
    // Android reads nothing, so a new run starts from 'unknown' whatever the last run's answer was.
    harness(CONFIGS[0])
    expect(screen.getByRole('button', { name: ALLOW_LOCATION })).toBeTruthy()
    expect(document.querySelector('.sr-setup-status')).toBeNull()
  })

  it('in every state, the step\'s text names no widget and no Alerts', () => {
    const runs: (LocationPermissionOutcome | null)[] = [null, 'granted', 'refused', { failed: { code: 'timeout' } }, { failed: { code: 'unavailable', platform: 'tauri' } }]
    for (const run of runs) {
      for (const pending of [false, true]) {
        const { unmount } = render(<LocationStep {...stepProps({ kind: 'android', status: setupStatus({ location: 'unknown', locationRun: run, locationPending: pending }) })} />)
        const t = document.body.textContent ?? ''
        expect(t, JSON.stringify(run)).not.toMatch(/widget/i)
        expect(t, JSON.stringify(run)).not.toMatch(/\bAlerts\b/)
        // The waiting state names the platform and no prompt (D-36).
        if (pending && run === null) expect(document.querySelector('.sr-setup-status')?.textContent).toBe('Waiting for Android to answer. You can keep going; the answer is taken whenever it arrives.')
        unmount()
      }
    }
  })
})

describe('no file of the flow reads isAndroid (comments stripped, strip proven)', () => {
  it('holds over every shipped file under components/setup and lib/setup', () => {
    const files = shippedSourceFiles().filter(f => f.startsWith('components/setup/') || f.startsWith('lib/setup/'))
    expect(files.length).toBeGreaterThan(10)
    expect(files).toContain('components/setup/steps/LocationStep.tsx')
    const RE = /\bisAndroid\b/
    const hits = files.filter(f => RE.test(stripComments(readSource(f), f.endsWith('.tsx'))))
    expect(hits).toEqual([])
    expect(RE.test(stripComments('// isAndroid()\n/* isAndroid */\nconst a = 1', false))).toBe(false)
    expect(RE.test(stripComments('const a = isAndroid()', false))).toBe(true)
  })
})
