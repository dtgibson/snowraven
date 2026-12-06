// @vitest-environment jsdom
// The setup flow's location read and request (first-run-setup-flow schema
// 6.2 to 6.7; QA-24 to QA-26, QA-84, QA-93). Every platform probe is mocked
// per row; the native command, the geolocation plugin and the browser's
// geolocation are each a recording double, so "which mechanism was asked" is
// the assertion, and sentinel coordinates are searched for in every answer and
// every console call.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./platform', () => {
  const isIOS = vi.fn(() => false)
  const isAndroid = vi.fn(() => false)
  return {
    isTauri: vi.fn(() => false),
    isWindows: vi.fn(() => false),
    isMacOS: vi.fn(() => false),
    isIOS,
    isAndroid,
    isMobileApp: vi.fn(() => isIOS() || isAndroid()),
  }
})
const invokeMock = vi.hoisted(() => vi.fn())
vi.mock('@tauri-apps/api/core', () => ({ invoke: invokeMock }))
const geoPlugin = vi.hoisted(() => ({ checkPermissions: vi.fn(), requestPermissions: vi.fn(), getCurrentPosition: vi.fn() }))
vi.mock('@tauri-apps/plugin-geolocation', () => geoPlugin)
const branch = vi.hoisted(() => ({ value: 'B' as 'A' | 'B' }))
vi.mock('./androidLocation', () => ({ get ANDROID_LOCATION_BRANCH() { return branch.value } }))
const macRead = vi.hoisted(() => ({ value: true }))
vi.mock('./macLocationRead', () => ({ get MAC_LOCATION_READ() { return macRead.value } }))

import { isAndroid, isIOS, isMacOS, isTauri, isWindows } from './platform'
import {
  describeLocationError, getCurrentLocation, readLocationPermission, refusedLocationError,
  requestLocationPermission, type LocationPermissionOutcome,
} from './location'

const LAT = 12.3456789
const LNG = -98.7654321
type Config = 'mac' | 'windows' | 'ios' | 'android' | 'web'

function configure(c: Config) {
  vi.mocked(isTauri).mockReturnValue(c !== 'web')
  vi.mocked(isMacOS).mockReturnValue(c === 'mac')
  vi.mocked(isWindows).mockReturnValue(c === 'windows')
  vi.mocked(isIOS).mockReturnValue(c === 'ios')
  vi.mocked(isAndroid).mockReturnValue(c === 'android')
}

let getCurrentPosition: ReturnType<typeof vi.fn>
let permissionsQuery: ReturnType<typeof vi.fn>
function stubBrowser(answer: { ok: true } | { code: number }, state: PermissionState | 'throws' | 'absent' = 'prompt') {
  getCurrentPosition = vi.fn((ok: PositionCallback, fail: PositionErrorCallback) => {
    if ('ok' in answer) ok({ coords: { latitude: LAT, longitude: LNG } } as GeolocationPosition)
    else fail({ code: answer.code } as GeolocationPositionError)
  })
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true })
  permissionsQuery = vi.fn(async () => {
    if (state === 'throws') throw new Error('not supported')
    return { state }
  })
  Object.defineProperty(navigator, 'permissions', {
    value: state === 'absent' ? undefined : { query: permissionsQuery },
    configurable: true,
  })
}

const consoleSpies: ReturnType<typeof vi.spyOn>[] = []
beforeEach(() => {
  branch.value = 'B'
  // Rows below run the measured read (the schema's chosen design); the
  // committed value, the PRD default until the measurement, has its own rows.
  macRead.value = true
  vi.stubEnv('DEV', false)
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
  for (const m of ['log', 'info', 'warn', 'error', 'debug'] as const) consoleSpies.push(vi.spyOn(console, m).mockImplementation(() => {}))
})
afterEach(() => {
  vi.unstubAllEnvs()
  invokeMock.mockReset()
  Object.values(geoPlugin).forEach(f => f.mockReset())
  delete (navigator as unknown as Record<string, unknown>).geolocation
  delete (navigator as unknown as Record<string, unknown>).permissions
  for (const s of consoleSpies.splice(0)) s.mockRestore()
  configure('web')
})

function expectNoSentinel(values: unknown[]) {
  const text = JSON.stringify(values) + JSON.stringify(consoleSpies.map(s => s.mock.calls))
  expect(text).not.toContain(String(LAT))
  expect(text).not.toContain(String(LNG))
}

describe('readLocationPermission never asks', () => {
  it('Windows reads nothing: unknown, no native call (S-21)', async () => {
    configure('windows')
    stubBrowser({ ok: true })
    expect(await readLocationPermission()).toBe('unknown')
    expect(invokeMock).not.toHaveBeenCalled()
    expect(getCurrentPosition).not.toHaveBeenCalled()
    expect(permissionsQuery).not.toHaveBeenCalled()
  })

  it('Android reads nothing: unknown, no call of any kind (S-29), under either branch', async () => {
    configure('android')
    for (const b of ['A', 'B'] as const) {
      branch.value = b
      stubBrowser({ ok: true }, 'granted')
      expect(await readLocationPermission()).toBe('unknown')
      expect(getCurrentPosition).not.toHaveBeenCalled()
      expect(permissionsQuery).not.toHaveBeenCalled()
    }
    expect(invokeMock).not.toHaveBeenCalled()
    Object.values(geoPlugin).forEach(f => expect(f).not.toHaveBeenCalled())
  })

  it.each([
    ['authorized', 'granted'], ['denied', 'refused'], ['restricted', 'refused'],
    ['not-determined', 'ask'], ['something-new', 'unknown'],
  ])('the Mac: location_authorization %s reads as %s, and nothing else is called', async (word, expected) => {
    configure('mac')
    invokeMock.mockResolvedValue(word)
    expect(await readLocationPermission()).toBe(expected)
    expect(invokeMock.mock.calls).toEqual([['location_authorization']])
  })

  it('the Mac: a rejected read is unknown', async () => {
    configure('mac')
    invokeMock.mockRejectedValue('no')
    expect(await readLocationPermission()).toBe('unknown')
  })

  it.each([
    ['granted', 'granted'], ['denied', 'refused'], ['prompt', 'ask'], ['prompt-with-rationale', 'ask'],
  ])('iPhone and iPad: checkPermissions %s reads as %s, with no request and no position', async (state, expected) => {
    configure('ios')
    geoPlugin.checkPermissions.mockResolvedValue({ location: state })
    expect(await readLocationPermission()).toBe(expected)
    expect(geoPlugin.requestPermissions).not.toHaveBeenCalled()
    expect(geoPlugin.getCurrentPosition).not.toHaveBeenCalled()
  })

  it('iPhone and iPad: the master switch off reads as refused; another failure as unknown', async () => {
    configure('ios')
    geoPlugin.checkPermissions.mockRejectedValueOnce('Location services are not enabled.')
    expect(await readLocationPermission()).toBe('refused')
    geoPlugin.checkPermissions.mockRejectedValueOnce('something else')
    expect(await readLocationPermission()).toBe('unknown')
  })

  it.each([
    ['granted', 'granted'], ['denied', 'refused'], ['prompt', 'ask'], ['throws', 'unknown'], ['absent', 'unknown'],
  ] as const)('the browser: a %s query reads as %s, and no position is asked for', async (state, expected) => {
    configure('web')
    stubBrowser({ ok: true }, state)
    expect(await readLocationPermission()).toBe(expected)
    expect(getCurrentPosition).not.toHaveBeenCalled()
  })

  it('the browser on plain HTTP reads nothing', async () => {
    configure('web')
    stubBrowser({ ok: true }, 'granted')
    Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true })
    expect(await readLocationPermission()).toBe('unknown')
    expect(permissionsQuery).not.toHaveBeenCalled()
  })
})

describe('the Mac before its read is measured: the PRD default (lib/macLocationRead.ts)', () => {
  it('reads nothing on arrival and nothing after a yes: the request\'s own answer stands, as on Windows', async () => {
    macRead.value = false
    configure('mac')
    expect(await readLocationPermission()).toBe('unknown')
    expect(invokeMock).not.toHaveBeenCalled()
    invokeMock.mockRejectedValueOnce('unavailable')
    expect(await requestLocationPermission()).toEqual({ failed: { code: 'unavailable', platform: 'tauri' } })
    invokeMock.mockResolvedValueOnce({ lat: LAT, lng: LNG })
    expect(await requestLocationPermission()).toBe('granted')
    expect(invokeMock.mock.calls).toEqual([['get_location'], ['get_location']])
  })
})

describe('requestLocationPermission resolves with the permission and nothing else (FR-33)', () => {
  it('the Mac: get_location settled and never bound; the state read again after it', async () => {
    configure('mac')
    invokeMock.mockImplementation(async (cmd: string) => (cmd === 'get_location' ? { lat: LAT, lng: LNG } : 'authorized'))
    const out = await requestLocationPermission()
    expect(out).toBe('granted')
    expect(invokeMock.mock.calls).toEqual([['get_location'], ['location_authorization']])
    expectNoSentinel([out])
  })

  it('the Mac: a fix that fails with the permission granted reads as granted (S-11)', async () => {
    configure('mac')
    invokeMock.mockImplementation(async (cmd: string) => {
      if (cmd === 'get_location') throw 'unavailable'
      return 'authorized'
    })
    expect(await requestLocationPermission()).toBe('granted')
  })

  it('the Mac: a refusal is refused, and a failure with the state unreadable is the failure', async () => {
    configure('mac')
    invokeMock.mockImplementation(async (cmd: string) => {
      if (cmd === 'get_location') throw 'permission-denied'
      return 'denied'
    })
    expect(await requestLocationPermission()).toBe('refused')
    invokeMock.mockImplementation(async (cmd: string) => {
      if (cmd === 'get_location') throw 'unavailable'
      throw 'no read'
    })
    expect(await requestLocationPermission()).toEqual({ failed: { code: 'unavailable', platform: 'tauri' } })
  })

  it('Windows: one get_location, its own answer, nothing read after it (S-21, QA-84)', async () => {
    configure('windows')
    invokeMock.mockResolvedValueOnce({ lat: LAT, lng: LNG })
    const ok = await requestLocationPermission()
    expect(ok).toBe('granted')
    expect(invokeMock.mock.calls).toEqual([['get_location']])
    expectNoSentinel([ok])
    invokeMock.mockRejectedValueOnce('permission-denied')
    expect(await requestLocationPermission()).toBe('refused')
    invokeMock.mockRejectedValueOnce('timed out finding a position')
    const failed = await requestLocationPermission()
    expect(failed).toEqual({ failed: { code: 'unavailable', platform: 'tauri' } })
    expect(invokeMock).toHaveBeenCalledTimes(3)
  })

  it('a desktop dev build makes no request and answers dev-mode, on the Mac and on Windows', async () => {
    vi.stubEnv('DEV', true)
    for (const c of ['mac', 'windows'] as const) {
      configure(c)
      expect(await requestLocationPermission()).toEqual({ failed: { code: 'dev-mode' } })
    }
    expect(invokeMock).not.toHaveBeenCalled()
  })

  it('iPhone and iPad: the permission request alone, While Using, no position', async () => {
    configure('ios')
    geoPlugin.requestPermissions.mockResolvedValueOnce({ location: 'granted' })
    expect(await requestLocationPermission()).toBe('granted')
    expect(geoPlugin.requestPermissions.mock.calls).toEqual([[['location']]])
    expect(geoPlugin.getCurrentPosition).not.toHaveBeenCalled()
    geoPlugin.requestPermissions.mockResolvedValueOnce({ location: 'denied' })
    expect(await requestLocationPermission()).toBe('refused')
    geoPlugin.requestPermissions.mockRejectedValueOnce('Location services are not enabled.')
    expect(await requestLocationPermission()).toBe('refused')
    geoPlugin.requestPermissions.mockRejectedValueOnce('Location service returned an empty Location array.')
    expect(await requestLocationPermission()).toEqual({ failed: { code: 'unavailable', platform: 'tauri' } })
  })

  it('the browser: a success callback that binds nothing, then the state read again', async () => {
    configure('web')
    stubBrowser({ ok: true }, 'granted')
    const out = await requestLocationPermission()
    expect(out).toBe('granted')
    expect(getCurrentPosition).toHaveBeenCalledTimes(1)
    expectNoSentinel([out])
  })

  it('the browser: code 1 refused; code 3 a timeout unless the state reads granted; others unavailable', async () => {
    configure('web')
    stubBrowser({ code: 1 }, 'denied')
    expect(await requestLocationPermission()).toBe('refused')
    stubBrowser({ code: 3 }, 'prompt')
    expect(await requestLocationPermission()).toEqual({ failed: { code: 'timeout' } })
    stubBrowser({ code: 3 }, 'granted')
    expect(await requestLocationPermission()).toBe('granted')
    stubBrowser({ code: 2 }, 'absent')
    expect(await requestLocationPermission()).toEqual({ failed: { code: 'unavailable' } })
  })

  it('the browser on plain HTTP asks nothing', async () => {
    configure('web')
    stubBrowser({ ok: true })
    Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true })
    expect(await requestLocationPermission()).toEqual({ failed: { code: 'insecure-context' } })
    expect(getCurrentPosition).not.toHaveBeenCalled()
  })
})

describe('the refused sentence is the location controls\' sentence for the platform (FR-29)', () => {
  it.each(['mac', 'windows', 'ios', 'android', 'web'] as const)('%s', (c) => {
    configure(c)
    const expected = describeLocationError({ code: 'permission-denied', platform: c === 'web' ? 'web' : 'tauri' })
    expect(describeLocationError(refusedLocationError())).toBe(expected)
  })
})

// S-25: the request takes getCurrentLocation's arms in the same order, and
// differs only in keeping nothing and, on iPhone and iPad, in stopping after
// the permission request. Both are driven through every configuration and the
// mechanisms each asked are compared.
describe('the request\'s arms equal getCurrentLocation\'s, arm for arm', () => {
  type Asked = string[]
  async function asked(run: () => Promise<unknown>): Promise<Asked> {
    invokeMock.mockReset()
    invokeMock.mockImplementation(async (cmd: string) => (cmd === 'get_location' ? { lat: LAT, lng: LNG } : 'authorized'))
    Object.values(geoPlugin).forEach(f => f.mockReset())
    geoPlugin.checkPermissions.mockResolvedValue({ location: 'granted' })
    geoPlugin.requestPermissions.mockResolvedValue({ location: 'granted' })
    geoPlugin.getCurrentPosition.mockResolvedValue({ coords: { latitude: LAT, longitude: LNG } })
    stubBrowser({ ok: true }, 'granted')
    await run().catch(() => undefined)
    return [
      ...invokeMock.mock.calls.map(c => `invoke:${String(c[0])}`).filter(c => c !== 'invoke:location_authorization'),
      ...(getCurrentPosition.mock.calls.length ? ['navigator.geolocation'] : []),
      ...(geoPlugin.getCurrentPosition.mock.calls.length ? ['plugin.getCurrentPosition'] : []),
      ...(geoPlugin.checkPermissions.mock.calls.length || geoPlugin.requestPermissions.mock.calls.length ? ['plugin.permission'] : []),
    ]
  }

  const rows: Array<[Config, 'A' | 'B', Asked]> = [
    ['mac', 'B', ['invoke:get_location']],
    ['windows', 'B', ['invoke:get_location']],
    ['ios', 'B', ['plugin.permission']],
    ['android', 'A', ['navigator.geolocation']],
    ['android', 'B', []],
    ['web', 'B', ['navigator.geolocation']],
  ]

  it.each(rows)('%s (branch %s)', async (c, b, expected) => {
    configure(c)
    branch.value = b
    const viaControls = await asked(() => getCurrentLocation())
    const viaStep = await asked(() => requestLocationPermission())
    expect(viaStep).toEqual(expected)
    // The one permitted difference: iPhone and iPad stop after the permission.
    expect(viaControls.filter(m => m !== 'plugin.getCurrentPosition')).toEqual(viaStep)
  })

  it('the Android arm comes first: under branch B it asks nothing, as getCurrentLocation does', async () => {
    configure('android')
    branch.value = 'B'
    const out: LocationPermissionOutcome = await requestLocationPermission()
    expect(out).toEqual({ failed: { code: 'unavailable', platform: 'tauri' } })
    expect(invokeMock).not.toHaveBeenCalled()
    Object.values(geoPlugin).forEach(f => expect(f).not.toHaveBeenCalled())
  })
})
