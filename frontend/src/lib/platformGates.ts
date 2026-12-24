// Platform-conditional visibility gates for the mobile-app feature
// (schema §2.5's conditional-surfaces list). Kept as named predicates in one
// module so the FR they implement is greppable and unit-testable with
// isIOS() mocked both ways — components consume the gate, not raw isIOS().
import { isAndroid, isIOS, isMacOS, isMobileApp, isTauri } from './platform';
import { ANDROID_LOCATION_BRANCH } from './androidLocation';

// FR-14 — the in-app update affordance is ABSENT on iOS/iPadOS and Android:
// updates flow through the platform's store, and the updater/process plugins
// are not even compiled into a mobile binary (the
// cfg(not(any(android, ios))) block in src-tauri/Cargo.toml). This gate hides
// the UI half, so on Android no update control renders and the GitHub-reaching
// modules are never imported (android-release FR-12). Desktop and web/Pi keep
// their existing affordances.
export function showUpdaterFooter(): boolean {
  return !isMobileApp();
}

// iOS cannot programmatically relaunch itself — the process plugin is not
// compiled into the mobile binary (FR-14 posture) and the platform forbids
// self-restart. The Troubleshooting "Rebuild caches" control stays PRESENT on
// iOS (the cache delete is the valuable half) but skips the relaunch step and
// tells the user to close and reopen the app instead (QA round-1 finding:
// the ungated relaunch() rejected on iOS and stranded the button). Android is
// the same case: no process plugin in the binary (android-release FR-13).
export function supportsAppRelaunch(): boolean {
  return !isMobileApp();
}

// Preview-driven composition fix (user-requested at the live simulator
// preview, logged in pipeline/mobile-app/decisions.md): on iOS/iPadOS the
// app's top chrome compacts — the brand header collapses to a slim
// single-line bar (no tagline), and the Map Explorer panel sizes to the
// visible viewport under that compact chrome so the map and its FAB cluster
// are above the fold on tab open. One predicate drives BOTH (the map-panel
// height constant assumes the compact header), via the `sr-header-compact` /
// `sr-map-panel-ios` classes in globals.css. Desktop and web are untouched.
// Android takes the same compact chrome (android-release FR-14, confirmed by
// The Designer: the reason is the phone, not the vendor).
export function compactChrome(): boolean {
  return isMobileApp();
}

// icloud-sync FR-01/FR-02: the iCloud Sync section, its toggle, its notes and
// its actions render ONLY in the macOS and iOS/iPadOS apps, and the sync
// controller boots only there. One predicate, consumed by Settings.tsx and
// App.tsx, so the platform decision is greppable and unit-testable with the
// platform probes mocked both ways. Windows desktop (isTauri true, neither OS
// probe true), web and Pi (isTauri false) are false by construction, so no
// iCloud markup exists on those builds (gated markup, never hidden markup).
export function showICloudSync(): boolean {
  return isTauri() && (isIOS() || isMacOS());
}

// android-release FR-56: under branch B every location control is ABSENT on
// Android (the Map Explorer locate disc and its filters' Use my location, the
// Settings Default Location button, Targets' My location, Weather's Current
// lookup), not disabled and not explained; Plan with no place chosen keeps its
// no-place state without asking. Everywhere else, and on Android under branch
// A, the controls render as they always have (lib/androidLocation.ts).
export function showLocationControls(): boolean {
  return !(isAndroid() && ANDROID_LOCATION_BRANCH === 'B');
}

// first-run-setup-flow S-7 (FR-71): a browser that can raise a location
// prompt, a secure context that has the API. A CAPABILITY read, not a
// platform read: on plain HTTP the browser refuses without asking (FR-15).
export function browserCanAskForLocation(): boolean {
  return typeof window !== 'undefined' && window.isSecureContext === true
    && typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

// first-run-setup-flow S-7 (FR-71, QA-87): the setup flow's location step
// exists exactly where the location controls exist and a yes has a request to
// make. In an app the request is the one those controls make (isTauri() says
// "an app, not the web version", which is no platform's name); in the web
// version it is the capability read above. The body names no platform:
// androidReadings.test.ts reads it with comments stripped.
export function showSetupLocationStep(): boolean {
  return showLocationControls() && (isTauri() || browserCanAskForLocation());
}

// first-run-setup-flow (design-spec.md "Content Notes"): the setup flow names
// who is asking, macOS, iOS, Windows, Android or "your browser", and words a
// few sentences per platform (the location step's first item and its refused
// paragraph). One reading, in this module, so the flow's components read a
// named answer and never a raw platform probe. iPhone and iPad share 'ios';
// which of the two is known only from the iCloud store, as Settings knows it.
export type SetupPlatformKind = 'mac' | 'ios' | 'windows' | 'android' | 'web'
export function setupPlatformKind(): SetupPlatformKind {
  if (!isTauri()) return 'web';
  if (isIOS()) return 'ios';
  if (isAndroid()) return 'android';
  if (isMacOS()) return 'mac';
  return 'windows';
}

// android-release security M1: on Android, wry (read again at 0.58.2) injects
// every Tauri initialization script into EVERY frame
// (`addDocumentStartJavaScript(..., setOf("*"))`, ignoring
// `for_main_frame_only`) and hands the `ipc` bridge to every frame. Since 0.58
// a WebView with WEB_MESSAGE_LISTENER stamps each message with the sending
// frame's own origin; any other still goes through `addJavascriptInterface`,
// which stamps it with the MAIN frame's URL, so there a cross-origin iframe's
// calls pass `is_local_url` and run with the main window's capabilities (the
// fs grants under $APPLOCALDATA, clipboard write, opener, http fetch). The
// Macaulay Library embed is the app's only third-party frame, so on Android no
// inline player is mounted and each item renders as its local metadata plus
// the View on Macaulay Library link, opened in the browser. iOS and macOS honor
// main-frame-only scripts and attribute IPC by the frame's real origin, and
// web/Pi has no IPC at all, so every other target keeps the player. Consumed by
// lib/mlEmbedGate.ts, the one gate every inline-media surface already passes
// through, never by a component directly. Reversal condition: a locked wry
// that restricts main-frame-only scripts to the app origin on Android and
// attributes IPC by frame, then a re-review (pipeline/android-release/decisions.md).
export function allowInlineMediaFrame(): boolean {
  return !isAndroid();
}

// family-tree-unseen-branches schema 6.6 (FR-28, FR-45, NFR-11): the Family
// Tree table holds the tab's line at world size by a row plan over
// `content-visibility: auto`, which lets the engine skip the layout of open
// families that are off screen. This is a CAPABILITY read, not a platform
// read: it asks the engine, once, whether it supports the property, and it is
// the one place that question is asked. WebKit has it from 18, so it reads
// false in the iPhone and iPad apps before iOS 18, in the Mac app where the
// system's WebKit is older than 18, and in an older browser on the self-hosted
// web version; Chromium has had it since 85, under ANDROID_WEBVIEW_FLOOR, so it
// reads true in the Windows and Android apps. Where it reads false and Show the
// rest of the tree is on, only the table's Expand all is withheld (present and
// inert, its reason beside it); nothing else is. Reversal: a reading on such an
// engine under the line with thousands of rows mounted, or the deployment floor
// rising past WebKit 18 (pipeline/family-tree-unseen-branches/decisions.md D-34).
// family-tree-unseen-branches schema 6.6 (PRD Open Question 12, D-57): which
// words the withheld Expand all's reason takes. True exactly in the iPhone and
// iPad apps, where the capability arrives with iOS 18 and nothing else, so the
// reason may name iOS 18; false in the Mac app and in every browser (an
// iPhone's included, since isIOS() is false outside the Tauri iOS app), where
// it names no version. The one place this feature reads isIOS().
export function expandAllLimitNamesIos(): boolean {
  return isIOS();
}

let skipsOffscreenLayout: boolean | null = null;
export function tableSkipsOffscreenLayout(): boolean {
  if (skipsOffscreenLayout === null) {
    skipsOffscreenLayout = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('content-visibility', 'auto');
  }
  return skipsOffscreenLayout;
}
