import { invoke } from '@tauri-apps/api/core'
import { isTauri, isWindows, isIOS, isAndroid, isMacOS } from './platform'
import { ANDROID_LOCATION_BRANCH } from './androidLocation'
import { MAC_LOCATION_READ } from './macLocationRead'

export interface Location {
  lat: number
  lng: number
}

export interface LocationError {
  code: 'permission-denied' | 'unavailable' | 'timeout' | 'dev-mode' | 'insecure-context'
  platform?: 'tauri' | 'web'
}

// Turn a LocationError into a user-facing message. Shared by every "use my
// location" caller (Map Explorer, Settings) so the wording stays consistent and
// the platform branches live in one place.
export function describeLocationError(err: LocationError): string {
  switch (err.code) {
    case 'permission-denied':
      return err.platform === 'tauri'
        ? (isIOS()
            ? 'Allow location for SnowRaven in Settings → Privacy & Security → Location Services, then try again.'
            : isAndroid()
            ? 'Allow location for SnowRaven in Settings → Apps → SnowRaven → Permissions → Location, and make sure Location is turned on, then try again.'
            : isWindows()
            ? 'Turn on location in Windows Settings → Privacy & security → Location, then try again.'
            : 'Location access was denied. Grant permission in System Settings → Privacy & Security → Location Services.')
        : 'Location access was denied. Allow location access in your browser settings.'
    case 'timeout':
      return 'Location request timed out. Try again or enter coordinates manually.'
    case 'dev-mode':
      return "Location requires a production build. Run 'npm run desktop:build' to test."
    case 'insecure-context':
      return 'Location requires HTTPS. Enter coordinates manually or access the app via localhost.'
    default:
      return 'Unable to determine your location. Try again or enter coordinates manually.'
  }
}

// The mappings every location request shares, so getCurrentLocation and the
// setup flow's requestLocationPermission cannot read one answer two ways.

/** A W3C geolocation error code, from the browser or the Android WebView, as a LocationError. */
function geolocationError(code: number, app: boolean): LocationError {
  if (code === 1) return { code: 'permission-denied', platform: app ? 'tauri' : 'web' }
  if (code === 3) return { code: 'timeout' }
  return app ? { code: 'unavailable', platform: 'tauri' } : { code: 'unavailable' }
}

/** A rejection of the desktop `get_location` command (macOS and Windows), as a LocationError. */
function desktopLocationError(raw: unknown): LocationError {
  const msg = typeof raw === 'string' ? raw : String(raw)
  return msg.includes('permission-denied')
    ? { code: 'permission-denied', platform: 'tauri' }
    : { code: 'unavailable', platform: 'tauri' }
}

/**
 * A failure string from tauri-plugin-geolocation on iOS, as a LocationError.
 * The installed plugin (2.3.2) iOS Swift side rejects with exactly these
 * (verified in its source):
 *   "Location services are not enabled."  — the GLOBAL Location Services
 *     switch is off; route to permission-denied so the iOS wording fires
 *     (it points at Settings → Privacy & Security → Location Services,
 *     the exact screen holding that master switch);
 *   CLError localizedDescription — locale-dependent, unparseable;
 *   "Location service returned an empty Location array."
 * The latter two honestly map to the generic 'unavailable'. Keep /denied/
 * for future plugin versions; there is no reachable timeout string on iOS
 * (the plugin ignores the timeout option there), so no timeout arm.
 */
function iosPluginError(raw: unknown): LocationError {
  const msg = typeof raw === 'string' ? raw : String(raw)
  return /denied|not enabled/i.test(msg)
    ? { code: 'permission-denied', platform: 'tauri' }
    : { code: 'unavailable', platform: 'tauri' }
}

// See getCurrentLocationAndroid for why high accuracy is asked for.
const ANDROID_POSITION_OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
const WEB_POSITION_OPTIONS: PositionOptions = { timeout: 10000 }

// Tauri desktop: uses a native CLLocationManager command (src-tauri/src/location.rs).
//   navigator.geolocation cannot work in Tauri because wry's WKWebView UIDelegate does not
//   implement webView:requestGeolocationPermissionFor:, so macOS silently denies it.
//
// Web: uses navigator.geolocation. Requires a secure context (HTTPS or localhost).
//   On plain HTTP (e.g. Raspberry Pi served over LAN), the browser blocks geolocation
//   and returns PERMISSION_DENIED immediately without showing a dialog.
export async function getCurrentLocation(): Promise<Location> {
  if (isTauri()) {
    // Android (android-release schema 4.6 and 5.3), placed BEFORE the iOS arm
    // and the desktop branch, so neither the geolocation plugin (iOS-only: its
    // Android module links Google Play services) nor the `get_location`
    // command (registered only on macOS and Windows) is ever named on Android
    // (FR-22). Branch A asks the Android System WebView's own geolocation;
    // branch B, where every location control is absent (showLocationControls),
    // answers the honest 'unavailable' to any caller that still asks.
    if (isAndroid()) {
      if (ANDROID_LOCATION_BRANCH === 'A') return getCurrentLocationAndroid()
      const err: LocationError = { code: 'unavailable', platform: 'tauri' }
      throw err
    }
    // iOS/iPadOS: tauri-plugin-geolocation (mobile-only Cargo dep +
    // cfg(mobile) registration — mobile-app schema §2.7, FR-16). Branches
    // BEFORE the dev-mode guard: the guard is desktop-only (the macOS native
    // command needs a production bundle); iOS dev uses the real plugin.
    if (isIOS()) {
      return getCurrentLocationIOS()
    }
    // Native get_location command: CLLocationManager on macOS, the Windows
    // Geolocation API on Windows (both return { lat, lng }).
    if (import.meta.env.DEV) {
      const err: LocationError = { code: 'dev-mode' }
      throw err
    }
    let coords: { lat: number; lng: number }
    try {
      coords = await invoke<{ lat: number; lng: number }>('get_location')
    } catch (raw) {
      throw desktopLocationError(raw)
    }
    return { lat: coords.lat, lng: coords.lng }
  }

  // Web path
  if (!window.isSecureContext) {
    const err: LocationError = { code: 'insecure-context' }
    throw err
  }

  if (!navigator.geolocation) {
    const err: LocationError = { code: 'unavailable' }
    throw err
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => reject(geolocationError(err.code, false)),
      WEB_POSITION_OPTIONS,
    )
  })
}

// iOS path: check → request (first use raises the system prompt, FR-16) →
// getCurrentPosition, mapped onto the existing LocationError codes so
// describeLocationError and every caller (Map Explorer, Settings default
// location) work unchanged. The dynamic import keeps the plugin JS off the
// entry chunk and out of desktop/web bundles' execution path (NFR-06).
async function getCurrentLocationIOS(): Promise<Location> {
  let geo: typeof import('@tauri-apps/plugin-geolocation')
  try {
    geo = await import('@tauri-apps/plugin-geolocation')
  } catch {
    const err: LocationError = { code: 'unavailable', platform: 'tauri' }
    throw err
  }
  try {
    let status = await geo.checkPermissions()
    if (status.location === 'prompt' || status.location === 'prompt-with-rationale') {
      status = await geo.requestPermissions(['location'])
    }
    if (status.location !== 'granted') {
      const err: LocationError = { code: 'permission-denied', platform: 'tauri' }
      throw err
    }
    const pos = await geo.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: 10000, // ignored on iOS per the plugin docs; harmless
      maximumAge: 60000,
    })
    return { lat: pos.coords.latitude, lng: pos.coords.longitude }
  } catch (raw) {
    // Already one of ours (the denied throw above)? Re-throw as-is.
    if (raw && typeof raw === 'object' && 'code' in raw) throw raw
    // Plugin failures surface as strings (iosPluginError).
    throw iosPluginError(raw)
  }
}

// Android, branch A: the Android System WebView's own geolocation. Its
// permission question goes to MainActivity.kt's LocationPrompt, which requests
// the two manifest permissions once per press and answers the callback (wry's
// own handler looped on a refusal, QA-99), and the position comes from the
// platform LocationManager through Chromium's LocationProviderAndroid (schema 4.6). No
// plugin, no native command, nothing of Google's. enableHighAccuracy is true on
// purpose: a WebView carrying Chromium's approximate-geolocation feature refuses
// a low-accuracy request from an app that holds the precise permission, and with
// only the approximate permission the provider forces low accuracy itself. The
// ten-second timeout is Chromium's own and starts after permission is granted.
// `platform: 'tauri'` on the denied error routes describeLocationError to the
// Android sentence rather than the browser one.
async function getCurrentLocationAndroid(): Promise<Location> {
  if (!('geolocation' in navigator)) {
    const err: LocationError = { code: 'unavailable', platform: 'tauri' }
    throw err
  }
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => reject(geolocationError(err.code, true)),
      ANDROID_POSITION_OPTIONS,
    )
  })
}

// ---------------------------------------------------------------------------
// The setup flow's location step (first-run-setup-flow schema 6.2 to 6.7).
// Two functions beside the mapping they share with getCurrentLocation:
// readLocationPermission never asks and never reads a position;
// requestLocationPermission asks, and resolves with the permission's state and
// nothing else, so its type cannot carry a coordinate (FR-33). Where a
// platform answers a request with a position, the position is never bound:
// each success callback takes no parameter and each native call is awaited
// for its settlement only.
// ---------------------------------------------------------------------------

export type LocationPermission = 'granted' | 'refused' | 'ask' | 'unknown'
export type LocationPermissionOutcome = 'granted' | 'refused' | { failed: LocationError }

/** The error whose describeLocationError sentence is this platform's refused sentence. */
export function refusedLocationError(): LocationError {
  return { code: 'permission-denied', platform: isTauri() ? 'tauri' : 'web' }
}

function permissionFromPluginState(state: string): LocationPermission {
  if (state === 'granted') return 'granted'
  if (state === 'denied') return 'refused'
  if (state === 'prompt' || state === 'prompt-with-rationale') return 'ask'
  return 'unknown'
}

function permissionFromMacWord(word: unknown): LocationPermission {
  if (word === 'authorized') return 'granted'
  if (word === 'denied' || word === 'restricted') return 'refused'
  if (word === 'not-determined') return 'ask'
  return 'unknown'
}

async function readBrowserPermission(): Promise<LocationPermission> {
  try {
    const perms = (navigator as Navigator & { permissions?: Permissions }).permissions
    if (!perms || typeof perms.query !== 'function') return 'unknown'
    const status = await perms.query({ name: 'geolocation' as PermissionName })
    return status.state === 'granted' ? 'granted'
      : status.state === 'denied' ? 'refused'
      : status.state === 'prompt' ? 'ask'
      : 'unknown'
  } catch {
    return 'unknown'
  }
}

/**
 * Reads the permission without asking (schema 6.2's table). Android and
 * Windows read nothing and answer 'unknown' with no call of any kind
 * (S-29, S-21): neither can be read without a native call this build may not
 * add or one nobody can show raises no prompt. The Mac reads only once its
 * read is measured in the signed app (lib/macLocationRead.ts); until then it
 * reads nothing, as Windows does.
 */
export async function readLocationPermission(): Promise<LocationPermission> {
  if (isTauri()) {
    if (isAndroid()) return 'unknown'
    if (isIOS()) {
      try {
        const geo = await import('@tauri-apps/plugin-geolocation')
        return permissionFromPluginState((await geo.checkPermissions()).location)
      } catch (raw) {
        // "Location services are not enabled." is the global switch, which
        // the location controls already route to the refused sentence.
        return iosPluginError(raw).code === 'permission-denied' ? 'refused' : 'unknown'
      }
    }
    if (isMacOS() && MAC_LOCATION_READ) {
      try {
        return permissionFromMacWord(await invoke<string>('location_authorization'))
      } catch {
        return 'unknown'
      }
    }
    return 'unknown'
  }
  if (typeof window === 'undefined' || !window.isSecureContext || !('geolocation' in navigator)) return 'unknown'
  return readBrowserPermission()
}

/**
 * Where the platform lets the state be read again (the Mac, the browser), the
 * outcome is the permission's own state after the request settles: a fix that
 * failed with the permission granted reads as granted, because the step asked
 * about the permission and keeps no position. Where the state is still
 * unanswered or unreadable, the request's own answer stands.
 */
async function settledByReading(answer: LocationPermissionOutcome): Promise<LocationPermissionOutcome> {
  const read = await readLocationPermission()
  if (read === 'granted' || read === 'refused') return read
  return answer
}

/** A refusal is 'refused'; any other failure is shown with its own sentence and is not a refusal. */
function outcomeOf(err: LocationError): LocationPermissionOutcome {
  return err.code === 'permission-denied' ? 'refused' : { failed: err }
}

/** A position request whose success callback takes no parameter: the position is never bound. */
function askGeolocation(app: boolean, options: PositionOptions): Promise<LocationPermissionOutcome> {
  return new Promise(resolve => {
    navigator.geolocation.getCurrentPosition(
      () => resolve('granted'),
      err => resolve(outcomeOf(geolocationError(err.code, app))),
      options,
    )
  })
}

/**
 * Asks, with the same platform arms in the same order as getCurrentLocation
 * (S-25): Android first (branch A the WebView's own geolocation, branch B
 * 'unavailable'), then iPhone and iPad (the plugin's permission request alone,
 * While Using, no position), then the desktop dev-mode guard, then the Mac and
 * Windows `get_location` (settled, never bound), then the browser.
 */
export async function requestLocationPermission(): Promise<LocationPermissionOutcome> {
  if (isTauri()) {
    if (isAndroid()) {
      if (ANDROID_LOCATION_BRANCH !== 'A' || !('geolocation' in navigator)) {
        return { failed: { code: 'unavailable', platform: 'tauri' } }
      }
      return askGeolocation(true, ANDROID_POSITION_OPTIONS)
    }
    if (isIOS()) {
      let geo: typeof import('@tauri-apps/plugin-geolocation')
      try {
        geo = await import('@tauri-apps/plugin-geolocation')
      } catch {
        return { failed: { code: 'unavailable', platform: 'tauri' } }
      }
      try {
        const state = permissionFromPluginState((await geo.requestPermissions(['location'])).location)
        if (state === 'granted' || state === 'refused') return state
        return { failed: { code: 'unavailable', platform: 'tauri' } }
      } catch (raw) {
        return outcomeOf(iosPluginError(raw))
      }
    }
    if (import.meta.env.DEV) return { failed: { code: 'dev-mode' } }
    let answer: LocationPermissionOutcome
    try {
      await invoke('get_location')
      answer = 'granted'
    } catch (raw) {
      answer = outcomeOf(desktopLocationError(raw))
    }
    // The Mac can read its state again once that read is measured; Windows
    // cannot (S-21), so its answer stands.
    return isMacOS() && MAC_LOCATION_READ ? settledByReading(answer) : answer
  }

  if (!window.isSecureContext) return { failed: { code: 'insecure-context' } }
  if (!navigator.geolocation) return { failed: { code: 'unavailable' } }
  return settledByReading(await askGeolocation(false, WEB_POSITION_OPTIONS))
}
