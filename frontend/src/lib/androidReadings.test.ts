// @vitest-environment jsdom
/// <reference types="node" />
// android-release FR-11 / QA-11: every isIOS() call site was classified as
// Apple-specific, mobile, or no-updater, and takes a deliberate Android reading.
// One row per line of the FR-11 table, run against the REAL platform module
// with only the os plugin's synchronous platform() probe reporting 'android'
// (plus __TAURI_INTERNALS__, as in the app), so a reading cannot pass by a
// mock's arrangement. Where the reading lives in a component, the row pins the
// pure reading here and the call site's wiring by a comment-stripped source
// check, so reverting the call site to its isIOS() form turns that row red.
//
// What this file cannot see: whether the composed Settings tree renders the
// wording (Settings.test.tsx's mobile suite), and anything on a real device.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

vi.mock('@tauri-apps/plugin-os', () => ({ platform: vi.fn(() => 'android') }))
const invokeMock = vi.hoisted(() => vi.fn())
vi.mock('@tauri-apps/api/core', () => ({ invoke: invokeMock }))
const geo = vi.hoisted(() => ({
  checkPermissions: vi.fn(),
  requestPermissions: vi.fn(),
  getCurrentPosition: vi.fn(),
}))
vi.mock('@tauri-apps/plugin-geolocation', () => geo)

import { isAndroid, isIOS, isMobileApp } from './platform'
import { showUpdaterFooter, supportsAppRelaunch, compactChrome, showICloudSync, showSetupLocationStep, browserCanAskForLocation, setupPlatformKind } from './platformGates'
import { stripComments } from '../test/sourceScan'
import { alertsSupported } from './alerts/alertsState'
import { widgetsSupported } from './widgets/widgetHandover'
import { fileRowButtonLabel } from './fileRowCopy'
import { activeImportMechanism, ANDROID_IMPORT_MECHANISM } from './importMechanism'
import { maxUploadBytes, EBIRD_MAX_UPLOAD_BYTES_BY_PLATFORM, MAX_UPLOAD_BYTES, uploadPlatform } from './uploadGuard'
import { getCurrentLocation } from './location'
import { mobileMapFullscreen, mapContentClass } from './mapFullscreen'
import { applyPlatformRootMarkers } from './rootMarkers'
import { resolveChordHint, chordHintText } from './paletteHint'

const win = window as unknown as Record<string, unknown>

/** Source with block and whole-line comments removed (testing.md, v1.0.14). */
function code(rel: string): string {
  const src = readFileSync(resolve(import.meta.dirname, rel), 'utf8')
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter(line => !/^\s*\/\//.test(line))
    .join('\n')
}

beforeEach(() => {
  win['__TAURI_INTERNALS__'] = {}
})
afterEach(() => {
  delete win['__TAURI_INTERNALS__']
  invokeMock.mockReset()
  geo.checkPermissions.mockReset()
  geo.requestPermissions.mockReset()
  geo.getCurrentPosition.mockReset()
  vi.unstubAllGlobals()
})

describe('the probe itself reads Android', () => {
  it('isAndroid and isMobileApp are true, isIOS false (the precondition every row rests on)', () => {
    expect(isAndroid()).toBe(true)
    expect(isMobileApp()).toBe(true)
    expect(isIOS()).toBe(false)
  })
})

describe('FR-11, one row per call site, on Android', () => {
  it('platformGates.showUpdaterFooter: false (no-updater)', () => {
    expect(showUpdaterFooter()).toBe(false)
  })

  it('platformGates.supportsAppRelaunch: false (no process plugin on mobile)', () => {
    expect(supportsAppRelaunch()).toBe(false)
  })

  it('platformGates.compactChrome: true (mobile, Designer-confirmed)', () => {
    expect(compactChrome()).toBe(true)
  })

  it('platformGates.showICloudSync: false by construction (Apple-specific)', () => {
    expect(showICloudSync()).toBe(false)
  })

  it('alertsState.alertsSupported: false (Apple-specific)', () => {
    expect(alertsSupported()).toBe(false)
  })

  it('widgetHandover.widgetsSupported: false (Apple-specific)', () => {
    expect(widgetsSupported()).toBe(false)
  })

  it('Settings file-row label: the Import wording, wired through isMobileApp()', () => {
    expect(fileRowButtonLabel(false, false, isMobileApp())).toBe('Import file…')
    expect(fileRowButtonLabel(false, true, isMobileApp())).toBe('Import new…')
    expect(fileRowButtonLabel(true, false, isMobileApp())).toBe('Importing…')
    expect(code('../components/Settings.tsx')).toContain('fileRowButtonLabel(uploading, !!info, isMobileApp())')
  })

  it('Settings pick handler: the measured Android mechanism, through activeImportMechanism()', () => {
    expect(activeImportMechanism()).toBe(ANDROID_IMPORT_MECHANISM)
    expect(ANDROID_IMPORT_MECHANISM).toBe('input')
    const settings = code('../components/Settings.tsx')
    expect(settings).toContain("if (activeImportMechanism() === 'dialog' && onNativePick)")
    expect(settings).not.toMatch(/isIOS\(\)/)
  })

  it('uploadGuard.maxUploadBytes: the Android cap, measured on its own engine (big-old-life-lists)', () => {
    expect(uploadPlatform()).toBe('android')
    expect(maxUploadBytes('ebird')).toBe(EBIRD_MAX_UPLOAD_BYTES_BY_PLATFORM.android)
    // Never the Apple apps' WebKit figure or web/Pi's backend twin by accident.
    expect(EBIRD_MAX_UPLOAD_BYTES_BY_PLATFORM.android).not.toBe(EBIRD_MAX_UPLOAD_BYTES_BY_PLATFORM.ios)
    expect(EBIRD_MAX_UPLOAD_BYTES_BY_PLATFORM.android).not.toBe(EBIRD_MAX_UPLOAD_BYTES_BY_PLATFORM.web)
    // The ML export keeps the shared 50 MB.
    expect(maxUploadBytes('ml')).toBe(MAX_UPLOAD_BYTES)
  })

  // Branch A, the shipped switch since first-run-setup-flow
  // (lib/androidLocation.ts): the Android System WebView's own geolocation,
  // asked once, WITHOUT invoking the desktop-only get_location command and
  // without the geolocation plugin, which is iOS-only. Branch B's reading is
  // pinned in location.android.test.ts with the switch mocked.
  it('location.getCurrentLocation: asks the WebView once and invokes nothing (branch A)', async () => {
    const getCurrentPosition = vi.fn((ok: PositionCallback) => ok({ coords: { latitude: 12.5, longitude: -45.25 } } as GeolocationPosition))
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true })
    try {
      await expect(getCurrentLocation()).resolves.toEqual({ lat: 12.5, lng: -45.25 })
      expect(getCurrentPosition).toHaveBeenCalledTimes(1)
      expect(invokeMock).not.toHaveBeenCalled()
      expect(geo.checkPermissions).not.toHaveBeenCalled()
      expect(geo.requestPermissions).not.toHaveBeenCalled()
      expect(geo.getCurrentPosition).not.toHaveBeenCalled()
    } finally {
      delete (navigator as unknown as Record<string, unknown>).geolocation
    }
  })

  // first-run-setup-flow S-7: the location step follows showLocationControls,
  // so on Android under the committed branch A the step is there; the
  // capability read is the same answer it gives any WebView.
  it('platformGates.showSetupLocationStep: true under branch A; browserCanAskForLocation a capability read', () => {
    expect(showSetupLocationStep()).toBe(true)
    expect(browserCanAskForLocation()).toBe(window.isSecureContext === true && 'geolocation' in navigator)
  })

  // QA-87: the step's predicate names no platform. Read with comments
  // stripped by the TypeScript scanner, the strip proven on a fixture that
  // names a platform probe only inside a comment.
  it('platformGates.showSetupLocationStep: its body names no platform probe (comments stripped, strip proven)', () => {
    const fixture = 'export function f(): boolean {\n  // isAndroid() isWindows() isMacOS() isIOS()\n  return g()\n}'
    expect(stripComments(fixture, false)).not.toMatch(/is(Android|Windows|MacOS|IOS)\b/)
    const src = stripComments(readFileSync(resolve(import.meta.dirname, 'platformGates.ts'), 'utf8'), false)
    for (const name of ['showSetupLocationStep', 'browserCanAskForLocation']) {
      const start = src.indexOf(`export function ${name}(`)
      expect(start).toBeGreaterThanOrEqual(0)
      const body = src.slice(start, src.indexOf('\n}', start) + 2)
      expect(body.length).toBeGreaterThan(40)
      expect(body).not.toMatch(/\bis(Android|Windows|MacOS|IOS)\b/)
    }
  })

  // first-run-setup-flow: the flow's one platform reading. On Android it says
  // 'android', and no file of the flow reads isAndroid() (QA-98's last
  // assertion): every flow component reads this answer instead.
  it('platformGates.setupPlatformKind: android, and no flow file reads a raw platform probe', () => {
    expect(setupPlatformKind()).toBe('android')
    const fixture = 'const a = 1\n// isAndroid() isIOS()\n/* isMacOS() */\nconst b = 2'
    expect(stripComments(fixture, false)).not.toMatch(/\bis(Android|IOS|MacOS|Windows)\(/)
    const roots = ['../components/setup', './setup']
    let files = 0
    for (const rel of roots) {
      for (const entry of readdirSync(resolve(import.meta.dirname, rel), { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || !/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) continue
        files++
        const src = stripComments(readFileSync(resolve(entry.parentPath, entry.name), 'utf8'), entry.name.endsWith('.tsx'))
        expect(src, entry.name).not.toMatch(/\bis(Android|IOS|MacOS|Windows)\(/)
      }
    }
    expect(files).toBeGreaterThan(15)
  })

  it('MapExplorer fullscreen tier: the mobile reading, through mobileMapFullscreen()', () => {
    expect(mobileMapFullscreen(true)).toBe(true)
    expect(mobileMapFullscreen(false)).toBe(false)
    expect(mobileMapFullscreen(undefined)).toBe(false)
    expect(mapContentClass(mobileMapFullscreen(true))).toBe('sr-map-content sr-map-ios-fullscreen')
  })

  it('main.tsx root marker: sr-android-app, never sr-ios-app', () => {
    const root = document.createElement('html')
    applyPlatformRootMarkers(root)
    expect(root.classList.contains('sr-android-app')).toBe(true)
    expect(root.classList.contains('sr-ios-app')).toBe(false)
    expect(code('../main.tsx')).toContain('applyPlatformRootMarkers(document.documentElement)')
  })

  it('paletteHint.resolveChordHint: none on a touchscreen, Ctrl K with a fine pointer (unchanged module)', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(pointer: coarse)' }))
    expect(resolveChordHint()).toBe('none')
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    expect(chordHintText(resolveChordHint())).toBe('Ctrl K')
  })
})
