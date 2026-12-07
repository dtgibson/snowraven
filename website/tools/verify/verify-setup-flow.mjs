// Real-engine verification for the first-run setup flow (first-run-setup-flow
// schema.md sections 16 and 20.3: QA-27, QA-49, QA-54, QA-55, QA-56, QA-58,
// QA-59, QA-61, QA-62, QA-69). jsdom has no layout, no tab order, no
// accessibility tree and no insets, so these claims live here.
//
// THE CONFIGURATIONS (schema 16). Web in Chromium and WebKit; web over plain
// HTTP in Chromium (a host mapped to the loopback address, so the context is
// not secure); and the four app builds, each as the built page with a scripted
// native layer installed before the first script runs: the Mac (WebKit:
// location and iCloud), the iPhone (WebKit: location, Alerts, iCloud, the iOS
// class and its insets, substituted for `env()` in the served stylesheet),
// Windows (Chromium: location) and Android (Chromium: the Android class and
// its inset variables; a location step only while `ANDROID_LOCATION_BRANCH` in
// `frontend/src/lib/androidLocation.ts` reads 'A', read when the run starts).
//
// THE WALK reads each step's heading and presses its forward control, so an
// absent step leaves the rest in order and no list of steps is typed here;
// the only typed figure is each configuration's total from schema section 3,
// which the walk must reach. Every label the harness presses or waits for is
// read from the app's own copy modules when the run starts.
//
// THE LEGS, each counted against a declared number of checks:
//   1. LAYOUT (QA-54, QA-55): at 320x640 and 640x360 with 200% text, on every
//      step of a walk that answers nothing and, on the web and Windows, of one
//      that answers each step in its longest form: no sideways scroll, every box and text ink inside the
//      content box, the band inside the screen, the heading in view at the
//      start, every control reachable by scrolling and then wholly in view and
//      on top, and the marks on one line clear of their neighbours.
//   2. INSETS (QA-61), iPhone and Android: the inset applied, and no step
//      content under an inset band at the start, the middle and the end.
//   3. FOCUS (QA-56): on the heading on open, after every forward move and a
//      Back, and around the iCloud detour (Mac, iPhone). The iPhone app lifts
//      its launch frame only after its cold widget-link read, so that read is
//      answered once the heading is in the page, the order a slow read gives.
//   4. TAB AND TARGETS (QA-59), web in both engines and the Mac: a real Tab,
//      proved first on the harness's own two controls, reaches every control
//      on every step with a focus ring and never leaves the dialog; every
//      control 44 by 44 px and every field 16 px at 390 px wide.
//   5. LIVE REGIONS (QA-58): both regions in the accessibility tree and empty
//      while idle; a refused file (twice), each import, each key save and the
//      result of a yes (web granted and refused, Windows) as the content, with
//      no waiting line left in the polite region after a refusal (D-43); and
//      every render while an import's saved line is up offers Continue alone,
//      recorded per commit by an observer (design-spec section 3).
//   6. REQUESTS (QA-27, QA-49, QA-62): geolocation not called before the yes
//      and once after it, granted and refused, each context checked against
//      the harness's own call first; the Windows location command likewise;
//      every request same-origin and every write with the app's header; no
//      request carries the made-up position; the flow's key saves call only
//      what Settings' key save calls, with no eBird-backed request; the detour
//      action writes nothing.
//   7. THE LATE iCloud ANSWER (schema 16, QA-80), Mac: the line and the
//      detour action arrive with the heading node unchanged.
//
// THE STATES A COMPONENT TEST ALONE HAD DRAWN (decisions.md D-32) are walked
// here at both sizes and 200% text, in each face, and counted in legs 1 and 2:
// on Windows, on the web in both engines and on the iPhone, the location step
// waiting on a held answer (its line and its announcement naming the system
// and no prompt), the closing step still waiting for that answer, and the
// step once the answer arrives; on the Mac the ask sentence its step shows
// while the read is off, an imported file, a saved key, the location yes, the
// iCloud step at its tallest before the yes and after it, a file step whose
// sync state is the longest label a record can give, and the closing step
// with rows in place, not in place and arriving; on the iPhone the Alerts
// step with all three of its needs open, waiting on a held answer, on, and a
// closing step whose location row was never asked, and the same walk as an
// iPad for the name its waiting state gives the system; on plain HTTP in
// both engines, Settings' Setup sentence, the one place that version's own
// words are drawn outside the flow. Leg 3 also opens Documentation and Search above the flow, on the web
// in both engines and on the Mac, and reads where focus goes and returns.
// Plain HTTP runs in WebKit too, the host answered from the loopback server
// inside the browser's routes.
//
//   8. LAUNCH (QA-02 to QA-07): on the web in both engines, with the marker,
//      a key, a file, a file-status read answered with an error or a key read
//      that rejects, the flow's panel is in the document in no commit from
//      the page's first script until the launch frame releases the page; with
//      nothing saved the same observer sees it open. A keys route answering
//      an error status is recorded, not checked (schema.md S-4).
//
// NOT MEASURED HERE: the Android location step (only while the branch reads
// 'A', where the answered walk and the states walk both take it); the
// iPhone's own location prompt, which is the system's.
//
// THE FACE (testing.md, v1.0.75 and v1.0.77): leg 1 names the face it drew;
// asked for the stack's first face (CI, SR_VERIFY_FACE_DIR, --face=first), a
// pass drawn in another fails. Where the first face is available on a Mac,
// leg 1 runs again in the fallback, the face a shipped platform draws.
//
// HERMETIC: the dist is served as files; every backend path (keys, file
// status, settings, file writes) and every eBird-backed path is answered
// inside the browser, counted, and nothing reaches a server; every other host
// is refused in the browser and counted. Demo data only: the two files are
// generated by the tracked `website/tools/gen-demo-data.mjs`, and the two
// keys are made up of the right length, never printed.
//
// `--expect-broken` forces one defect per leg and the run must see every leg
// fail.
//
//   node verify-setup-flow.mjs [dist] [--expect-broken] [--face=first]

import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serveDist } from './serveDist.mjs'
import { requirePlaywright } from './playwright.mjs'
import { setupDialog, SETUP_DIALOG_NAME } from './dismissWelcome.mjs'
import { slowPlaywright, slowBanner, slowCheck } from './slowFrames.mjs'
import { selectTab } from '../capture-lib.mjs'

const { chromium, webkit } = slowPlaywright(requirePlaywright())
const DIST = resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? process.env.SR_VERIFY_DIST
  ?? fileURLToPath(new URL('../../../frontend/dist/', import.meta.url)))
const MODE = process.argv.includes('--expect-broken') ? 'broken' : 'fixed'
const ASK_FIRST = process.env.CI === 'true' || Boolean(process.env.SR_VERIFY_FACE_DIR) || process.argv.includes('--face=first')
const FALLBACK_SHIPPED = process.platform === 'darwin'
// --configs=web,mac runs those configurations only (a local narrowing; the gate runs all).
const ONLY = process.argv.find(a => a.startsWith('--configs='))?.slice('--configs='.length).split(',') ?? null
const SRC = fileURLToPath(new URL('../../../frontend/src/', import.meta.url))

// -- The app's own words, read from its copy modules ----------------------------

async function literal(file, re, what) {
  const m = re.exec(await readFile(join(SRC, file), 'utf8'))
  if (!m) throw new Error(`could not read ${what} from frontend/src/${file}`)
  return m[1]
}
const constant = (file, name) => literal(file, new RegExp(`export const ${name}\\s*=\\s*'([^']+)'`), name)
const FLOW = 'lib/setup/setupFlowCopy.ts'
const COPY = {
  notNow: await constant(FLOW, 'NOT_NOW'),
  cont: await constant(FLOW, 'CONTINUE'),
  back: await constant(FLOW, 'BACK'),
  goToICloud: await constant(FLOW, 'GO_TO_ICLOUD'),
  turnOnICloud: await constant(FLOW, 'TURN_ON_ICLOUD'),
  allowLocation: await constant(FLOW, 'ALLOW_LOCATION'),
  offLead: await constant(FLOW, 'LOCATION_OFF_LEAD'),
  begin: await literal(FLOW, /'rerun' \? 'Begin' : '([^']+)'/, 'the begin label'),
  finish: await literal(FLOW, /'rerun' \? 'Back to Settings' : '([^']+)'/, 'the finish label'),
  closing: await literal(FLOW, /id === 'closing'\) return '([^']+)'/, 'the closing heading'),
  allowedWindows: await literal(FLOW, /kind === 'windows' \? '([^']+)'/, 'the Windows allowed lead'),
  allowed: await literal(FLOW, /kind === 'windows' \? '[^']+' : '([^']+)'/, 'the allowed lead'),
  ebirdSaved: await literal(FLOW, /FILE_SAVED_LEAD = \{ ebird: '([^']+)'/, 'the eBird file saved lead'),
  mlSaved: await literal(FLOW, /FILE_SAVED_LEAD = \{[^}]*ml: '([^']+)'/, 'the ML file saved lead'),
  ebirdKeySaved: await literal('lib/setup/apiKeysStepCopy.ts', /KEY_SAVED_ANNOUNCE[^{]*\{\s*ebird: '([^']+)'/, 'the eBird key saved line'),
  owKeySaved: await literal('lib/setup/apiKeysStepCopy.ts', /KEY_SAVED_ANNOUNCE[^{]*\{[^}]*openweather: '([^']+)'/, 'the OpenWeather key saved line'),
  stepNames: (await literal(FLOW, /STEP_NAMES[^{]*\{([^}]+)\}/, 'STEP_NAMES')),
  saveAndContinue: await literal('lib/setup/apiKeysStepCopy.ts', /typed\.trim\(\) !== ''\) return \{ label: '([^']+)'/, 'the save-and-continue label'),
  documentation: await constant('lib/setup/setupShellCopy.ts', 'DOCUMENTATION'),
  skip: await constant('lib/setup/setupShellCopy.ts', 'SKIP_SETUP'),
  searchName: await literal('lib/paletteCopy.ts', /inputLabel: '([^']+)'/, 'the Search input label'),
  waitingLead: await literal(FLOW, /return `(Waiting for \$\{system\} to answer\.)`/, 'the waiting lead'),
  waitingRest: await constant(FLOW, 'LOCATION_WAITING_REST'),
  stillWaiting: await constant(FLOW, 'LOCATION_STILL_WAITING'),
  systemWindows: await literal(FLOW, /case 'windows': return '([^']+)'/, 'the Windows system name'),
  systemAndroid: await literal(FLOW, /case 'android': return '([^']+)'/, 'the Android system name'),
  systemIos: await literal(FLOW, /case 'ios': return ipad \? '[^']+' : '([^']+)'/, 'the iOS system name'),
  systemIpados: await literal(FLOW, /case 'ios': return ipad \? '([^']+)'/, 'the iPadOS system name'),
  systemMac: await literal(FLOW, /case 'mac': return '([^']+)'/, 'the Mac system name'),
  systemBrowser: await literal(FLOW, /default: return '([^']+)'/, 'the browser system name'),
  macAskReadOff: await literal(FLOW, /: \{ lead: 'The question comes from macOS', text: '([^']+)' \}/, 'the Mac ask sentence with its read off'),
  macReadOn: (await literal('lib/macLocationRead.ts', /export const MAC_LOCATION_READ\s*(?::\s*boolean\s*)?=\s*(true|false)/, 'MAC_LOCATION_READ')) === 'true',
  settingsPlain: await literal('lib/setup/setupShellCopy.ts', /:\s*'(Walk through setup again: [^']+)'/, 'the Settings sentence where no step asks'),
  icloudOn: await constant(FLOW, 'ICLOUD_ON_LEAD'),
  earlierInSetup: await literal(FLOW, /on \$\{here\} (earlier in setup) to them/, 'the earlier-in-setup words'),
  notDownloaded: await literal('lib/icloud/icloudCopy.ts', /'in-icloud-not-downloaded': '([^']+)'/, 'the not-downloaded sync label'),
  turnOnAlerts: await constant('lib/setup/alertsStepCopy.ts', 'TURN_ON_ALERTS'),
  alertsOn: await constant('lib/setup/alertsStepCopy.ts', 'ALERTS_ON_LEAD'),
  needKey: await literal('lib/setup/alertsStepCopy.ts', /keyMissing: \{ lead: '[^']*', rest: '([^']+)'/, 'the missing key need'),
  needBackup: await literal('lib/setup/alertsStepCopy.ts', /backupMissing: \{ lead: '[^']*', rest: '([^']+)'/, 'the missing backup need'),
  needPlace: await literal('lib/setup/alertsStepCopy.ts', /placeNotChosen: \{ lead: '[^']*', rest: '([^']+)'/, 'the place need'),
}
const ANDROID_BRANCH = await literal('lib/androidLocation.ts', /ANDROID_LOCATION_BRANCH\s*:\s*[^=]+=\s*'([AB])'/, 'ANDROID_LOCATION_BRANCH')

// -- The configurations ---------------------------------------------------------
// `total` is schema section 3's count for the configuration; the walk must
// reach it by headings. `os` is the platform the scripted native layer reports.

// The scripted native layer (schema 16): installed before the first script,
// it answers the platform probe and every native command the flow reaches from
// a table of made-up values, counts every call, and holds the answers a test
// must release on its own clock (iCloud's availability, a location request).
// An unknown command is refused and named, so a new native call shows up.
function NATIVE(p) {
  const OS = {
    macos: { family: 'unix', eol: '\n', exe_extension: '' },
    ios: { family: 'unix', eol: '\n', exe_extension: '' },
    android: { family: 'unix', eol: '\n', exe_extension: '' },
    windows: { family: 'windows', eol: '\r\n', exe_extension: 'exe' },
  }[p.os]
  window.__TAURI_OS_PLUGIN_INTERNALS__ = { platform: p.os, version: '1.0', family: OS.family, os_type: p.os, arch: 'aarch64', eol: OS.eol, exe_extension: OS.exe_extension }
  const enc = new TextEncoder()
  const files = new Map()
  const callbacks = new Map()
  let listeners = []
  let nextId = 1
  const calls = {}
  const log = []
  const unknown = []
  const held = {}
  const mode = { icloud: p.icloud ?? 'available', location: p.location ?? 'grant', link: p.link ?? 'now', alertsEnable: p.alertsEnable ?? 'now' }
  const status = () => ({ state: 'available', deviceLabel: 'Harness device', platform: p.icloudPlatform ?? 'mac' })
  const fileStatus = { present: false, downloaded: false, downloading: false, byteLength: null, uploaded: false, uploading: false }
  const keyStatus = { present: false, downloaded: false, downloading: false, uploaded: false, uploading: false }
  const alerts = {
    settings: { enabled: false, cadence: 'hourly', quietHours: { on: false, startMin: 1320, endMin: 420 }, model: p.alertsModel ?? 'my-location', fixedPlace: null, radiusMi: 25 },
    state: { lastCheck: null, backgroundRefresh: 'available' }, inbox: [], blocked: null,
    permissions: { notifications: 'not-determined', location: 'not-determined' }, defaultLocation: null,
  }
  // A file another device put in iCloud just now and this one has not
  // downloaded, for each slot `p.inICloud` names: every field made up, in the
  // shape the record reader accepts, and newer than anything imported here.
  const elsewhere = slot => JSON.stringify({
    version: 1, slot, state: 'file', filename: slot === 'ml' ? 'ML_export.csv' : 'MyEBirdData.csv', uploadedAt: new Date().toISOString(),
    origin: { deviceId: '0123456789abcdef0123456789abcdef', label: 'Harness phone', platform: 'iphone' }, byteLength: 2048, sha256: 'ab'.repeat(32),
  })
  const elsewhereStatus = { present: true, downloaded: false, downloading: false, byteLength: 2048, uploaded: true, uploading: false }
  const snapshot = () => JSON.stringify({ ...alerts, now: new Date().toISOString() })
  const hold = name => new Promise((resolve, reject) => { held[name] = { resolve, reject } })
  const emit = (event, payload) => {
    for (const l of listeners) if (l.event === event) callbacks.get(l.handler)?.({ event, id: l.id, payload })
  }
  function fsPath(args, options) {
    if (args && typeof args.path === 'string') return args.path
    const h = options && options.headers
    return h && h.path ? decodeURIComponent(h.path) : ''
  }
  function answer(cmd, args, options) {
    if (cmd.startsWith('plugin:fs|')) {
      const path = fsPath(args, options)
      switch (cmd) {
        case 'plugin:fs|exists': return files.has(path)
        case 'plugin:fs|mkdir': return null
        case 'plugin:fs|read_text_file':
        case 'plugin:fs|read_file':
          if (!files.has(path)) throw new Error('No such file or directory (os error 2)')
          return files.get(path)
        case 'plugin:fs|write_text_file':
        case 'plugin:fs|write_file':
          files.set(path, args instanceof Uint8Array ? args : enc.encode(String(args)))
          return null
        case 'plugin:fs|remove': files.delete(path); return null
        default: throw new Error('unavailable: ' + cmd)
      }
    }
    switch (cmd) {
      case 'plugin:event|listen': { const id = nextId++; listeners.push({ event: args.event, handler: args.handler, id }); return id }
      case 'plugin:event|unlisten': listeners = listeners.filter(l => l.id !== args.eventId); return null
      case 'plugin:event|emit': case 'plugin:event|emit_to': return null
      case 'plugin:app|version': return '0.0.0'
      case 'plugin:updater|check': return null
      case 'icloud_status': return mode.icloud === 'hold' ? hold('icloud_status').then(status) : status()
      case 'icloud_read_record': return args && (p.inICloud ?? []).includes(args.slot) ? { record: elsewhere(args.slot), file: elsewhereStatus } : { record: null, file: fileStatus }
      case 'icloud_read_keys': return { record: null, status: keyStatus }
      case 'icloud_list_items': return { items: [], truncated: false }
      case 'icloud_watch': case 'icloud_start_download': case 'icloud_pull': case 'icloud_push_cleared': case 'icloud_start_download_item': case 'icloud_pull_item': return null
      case 'icloud_push': return { sha256: '0'.repeat(64), byteLength: 0, uploaded: false }
      case 'icloud_write_keys': return { uploaded: false }
      case 'icloud_remove_all': case 'icloud_remove_keys': case 'icloud_remove_items': return { removed: 0 }
      case 'icloud_push_items_cleared': return { failed: [] }
      case 'icloud_diagnostics': return {}
      case 'alerts_snapshot': return snapshot()
      case 'alerts_set_enabled': {
        const set = () => { alerts.settings.enabled = !!args.enabled; return snapshot() }
        return mode.alertsEnable === 'hold' ? hold('alerts_set_enabled').then(set) : set()
      }
      case 'alerts_update_settings': return snapshot()
      case 'alerts_clear_inbox': return snapshot()
      case 'alerts_purge_inbox': return null
      case 'get_location':
        if (mode.location === 'hold') return hold('get_location')
        if (mode.location === 'refuse') throw 'permission-denied'
        return { lat: 40.0, lng: -75.0 }
      case 'plugin:geolocation|check_permissions': return { location: 'prompt', coarseLocation: 'prompt' }
      case 'plugin:geolocation|request_permissions':
        if (mode.location === 'hold') return hold('plugin:geolocation|request_permissions')
        return { location: 'granted', coarseLocation: 'granted' }
      case 'get_timezone': return 'America/New_York'
      // The cold widget-link read the iPhone app awaits before it lifts the
      // launch frame. 'after-heading' answers it only once the setup flow's
      // heading is in the page: the order a slow native read gives, on any clock.
      case 'widgets_take_pending_link':
        if (mode.link !== 'after-heading') return null
        return new Promise(resolve => {
          let obs = null
          const done = () => {
            if (!document.querySelector('h1#sr-setup-h')) return false
            if (obs) obs.disconnect()
            setTimeout(() => resolve(null), 0)
            return true
          }
          if (!done()) { obs = new MutationObserver(done); obs.observe(document, { subtree: true, childList: true }) }
        })
      case 'widgets_write_handover': case 'widgets_remove_handover': return null
      case 'plugin:opener|open_url': return null
    }
    if (cmd.startsWith('plugin:http|')) throw 'network refused by the harness'
    if (cmd.startsWith('plugin:window|')) return null
    unknown.push(cmd)
    throw 'unknown to the harness: ' + cmd
  }
  function invoke(cmd, args, options) {
    calls[cmd] = (calls[cmd] ?? 0) + 1
    log.push(cmd)
    try { return Promise.resolve(answer(cmd, args, options)) } catch (e) { return Promise.reject(typeof e === 'string' ? e : String(e?.message ?? e)) }
  }
  window.__srNative = {
    calls, log, unknown, mode,
    release(name, how = 'resolve', value) { const h = held[name]; if (!h) return false; delete held[name]; h[how](value); return true },
    isHeld: name => !!held[name],
    writes: () => log.filter(c => /^plugin:fs\|(write|remove)|^icloud_(push|write|remove)|^alerts_(set|update|clear|purge)/.test(c)).length,
  }
  window.__TAURI_INTERNALS__ = {
    invoke,
    transformCallback(cb, once) { const id = nextId++; callbacks.set(id, m => { if (once) callbacks.delete(id); return cb(m) }); return id },
    unregisterCallback(id) { callbacks.delete(id) },
    convertFileSrc: x => x,
    metadata: { currentWindow: { label: 'main' }, currentWebview: { windowLabel: 'main', label: 'main' } },
    plugins: {},
  }
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener() {} }
  window.__srNativeEmit = emit
}

// iPhone insets, substituted for `env()` in the served stylesheet (testing.md:
// a platform value is substituted, never a rule re-authored), and Android's,
// set as the inset variables the Android build reads.
const IOS_INSETS = { 320: { top: 47, right: 0, bottom: 34, left: 0 }, 640: { top: 0, right: 47, bottom: 21, left: 47 } }
const ANDROID_INSETS = { 320: { top: 24, right: 0, bottom: 48, left: 0 }, 640: { top: 24, right: 48, bottom: 0, left: 0 } }
const envRewrite = inset => css => css.replace(/env\(safe-area-inset-(top|right|bottom|left)(?:\s*,[^)]*)?\)/g, (_, side) => `${inset[side]}px`)

const CONFIGS = [
  { id: 'web', engine: 'chromium', total: 7 },
  { id: 'web', engine: 'webkit', total: 7 },
  { id: 'web-http', engine: 'chromium', total: 6, plain: true },
  { id: 'web-http', engine: 'webkit', total: 6, plain: true },
  { id: 'mac', engine: 'webkit', total: 8, native: { os: 'macos', icloudPlatform: 'mac' } },
  { id: 'iphone', engine: 'webkit', total: 9, native: { os: 'ios', icloudPlatform: 'iphone' }, insets: IOS_INSETS },
  { id: 'windows', engine: 'chromium', total: 7, native: { os: 'windows' } },
  { id: 'android', engine: 'chromium', total: ANDROID_BRANCH === 'A' ? 7 : 6, native: { os: 'android' }, insets: ANDROID_INSETS },
]

/** What a configuration adds to a context at one viewport width: the stylesheet rewrite, the inset box, and the step after boot. */
function shapeFor(cfg, width) {
  if (!cfg.insets) return { safe: { top: 0, right: 0, bottom: 0, left: 0 } }
  const inset = cfg.insets[width] ?? cfg.insets[320]
  if (cfg.native.os === 'ios') return { safe: inset, rewriteCss: envRewrite(inset), afterBoot: page => page.evaluate(() => document.documentElement.classList.add('sr-ios-app')) }
  return {
    safe: inset,
    afterBoot: page => page.evaluate(i => { for (const s of ['top', 'right', 'bottom', 'left']) document.documentElement.style.setProperty(`--sr-inset-${s}`, `${i[s]}px`) }, inset),
  }
}
/** In the page: the configuration took: the platform, the class, the inset in the padding, the secure context. */
const APPLIED = ({ os, iosClass, androidClass }) => {
  const html = document.documentElement
  const band = document.querySelector('.sr-setup-band'), layout = document.querySelector('.sr-setup-layout')
  return {
    tauri: '__TAURI_INTERNALS__' in window, os: window.__TAURI_OS_PLUGIN_INTERNALS__?.platform ?? null, secure: window.isSecureContext,
    ios: html.classList.contains('sr-ios-app'), android: html.classList.contains('sr-android-app'),
    bandTop: parseFloat(getComputedStyle(band).paddingTop), bandLeft: parseFloat(getComputedStyle(band).paddingLeft),
    layoutLeft: parseFloat(getComputedStyle(layout).paddingLeft), layoutRight: parseFloat(getComputedStyle(layout).paddingRight),
    layoutBottom: parseFloat(getComputedStyle(layout).paddingBottom), want: { os, iosClass, androidClass },
  }
}

// -- The browser-side backend ------------------------------------------------------

const BACKEND = ['/settings', '/weather', '/tide', '/checklists', '/health', '/version', '/nominatim', '/taxonomy', '/map', '/media', '/stats']
const EBIRD_BACKED = ['/map', '/checklists', '/taxonomy', '/weather', '/tide', '/media', '/nominatim', '/stats', '/version', '/health']
const totals = { backend: 0, ebirdBacked: 0, refused: 0, contexts: 0 }

/** One context's server state, answered in the browser. Key values live here only; nothing prints them. */
function makeBackend() {
  return { keys: { ebird: null, openweather: null }, files: { ebird: null, ml: null }, bodies: {}, settings: {}, log: [], refused: [], ebirdBacked: [] }
}
const normPath = p => p.replace(/\/S9\d+/g, '/S9\u2026').replace(/\?.*$/, '')
function filenameOf(buf) {
  const m = /filename="([^"]*)"/.exec(buf.toString('latin1'))
  return m ? m[1] : null
}
async function answerBackend(route, be, path, method, req) {
  const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
  const missing = () => route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' })
  let m
  if (be.abort === path && method === 'GET') return route.abort()
  if (be.fail === path && method === 'GET') return json({ detail: 'forced by the harness' }, 500)
  if (path === '/settings/keys' && method === 'GET') return json(be.keys)
  if ((m = /^\/settings\/keys\/(ebird|openweather)$/.exec(path))) {
    if (method === 'POST') {
      let value = null
      try { value = JSON.parse(req.postData() ?? '{}').value } catch { /* refused below */ }
      if (typeof value !== 'string') return json({ detail: 'bad' }, 422)
      be.keys[m[1]] = value
      return json({ ok: true })
    }
    if (method === 'DELETE') { be.keys[m[1]] = null; return json({ ok: true }) }
  }
  if (path === '/settings/files' && method === 'GET') return json(be.files)
  if ((m = /^\/settings\/files\/(ebird|ml)$/.exec(path))) {
    if (method === 'GET') return be.bodies[m[1]] ? route.fulfill({ status: 200, contentType: 'text/csv', body: be.bodies[m[1]] }) : missing()
    if (method === 'POST') {
      const buf = req.postDataBuffer() ?? Buffer.alloc(0)
      be.files[m[1]] = { filename: filenameOf(buf) ?? 'upload.csv', uploadedAt: new Date().toISOString() }
      be.bodies[m[1]] = buf.toString('utf8')
      return json({ ok: true })
    }
    if (method === 'DELETE') { be.files[m[1]] = null; delete be.bodies[m[1]]; return json({ ok: true }) }
  }
  if ((m = /^\/settings\/([A-Za-z0-9_-]+)$/.exec(path))) {
    if (method === 'GET') return Object.hasOwn(be.settings, m[1]) ? json(be.settings[m[1]]) : missing()
    if (method === 'POST') { try { be.settings[m[1]] = JSON.parse(req.postData() ?? 'null') } catch { be.settings[m[1]] = null } return json({ ok: true }) }
    if (method === 'DELETE') { delete be.settings[m[1]]; return json({ ok: true }) }
  }
  return missing()
}

/** Installs the routes on a context: the backend in the browser, other hosts refused, same-origin CSS optionally rewritten. */
async function installRoutes(ctx, base, be, { rewriteCss = null, fetchFrom = null } = {}) {
  const origin = new URL(base).origin
  await ctx.route('**/*', async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== origin) { be.refused.push(url.origin); totals.refused++; return route.abort() }
    const path = url.pathname
    if (path.startsWith('/__harness/')) return route.fulfill({ status: 200, contentType: 'text/html', body: HARNESS_PAGES[path] ?? '<!doctype html><title>none</title>' })
    if (BACKEND.some(p => path === p || path.startsWith(p + '/'))) {
      const method = req.method()
      const body = req.postDataBuffer()
      const entry = { method, path: normPath(path), header: req.headers()['x-snowraven-request'] ?? null, at: Date.now(), coords: carriesPoint(req.url()) || (body ? carriesPoint(body.toString('latin1')) : false) }
      be.log.push(entry); totals.backend++
      if (EBIRD_BACKED.some(p => path === p || path.startsWith(p + '/'))) { be.ebirdBacked.push(`${method} ${entry.path}`); totals.ebirdBacked++ }
      return answerBackend(route, be, path, method, req)
    }
    // A host no resolver maps (plain HTTP in WebKit) is answered from the
    // loopback server here, so the page keeps its own origin and nothing asks
    // a resolver for the name.
    const upstream = fetchFrom ? { url: new URL(url.pathname + url.search, fetchFrom).href } : {}
    if (rewriteCss && path.endsWith('.css')) {
      const res = await route.fetch(upstream)
      return route.fulfill({ response: res, body: rewriteCss(await res.text()) })
    }
    if (fetchFrom) return route.fulfill({ response: await route.fetch(upstream) })
    return route.continue()
  })
}

// -- The harness's own pages and the geolocation counter ------------------------------
// Each synthesized input goes first to a control of the harness's own, on the
// same origin and in the same context: a Tab between two of its controls, and
// one geolocation call answered as the context is set to answer.

const POINT = { latitude: 7.1357, longitude: -31.2468 }
const carriesPoint = text => text.includes('7.135') || text.includes('31.246')
const HARNESS_PAGES = {
  '/__harness/key': '<!doctype html><title>key control</title><input id="a" aria-label="a"><script>window.__keys = []; addEventListener("keydown", e => window.__keys.push(e.key + (e.ctrlKey ? "+ctrl" : "")))</script>',
  '/__harness/tab': '<!doctype html><title>tab control</title><input id="a" aria-label="a"><button id="b" tabindex="0">b</button>',
  '/__harness/geo': `<!doctype html><title>geolocation control</title><script>
    window.__geo = new Promise(r => {
      if (!navigator.geolocation) return r({ kind: 'none' })
      const t = setTimeout(() => r({ kind: 'silent' }), 5000)
      navigator.geolocation.getCurrentPosition(
        p => { clearTimeout(t); r({ kind: 'position', lat: p.coords.latitude, lng: p.coords.longitude }) },
        e => { clearTimeout(t); r({ kind: 'error', code: e.code }) })
    })</script>`,
}
// Counts every geolocation call, and reads the permission as not yet asked
// until the first call, so a granted context still shows the step's yes (the
// app re-reads the real permission after the call).
const GEO_COUNTER = `(() => {
  window.__srGeo = { get: 0, watch: 0 }
  const g = navigator.geolocation
  if (g) {
    const get = g.getCurrentPosition.bind(g), watch = g.watchPosition.bind(g)
    g.getCurrentPosition = (...a) => { window.__srGeo.get++; return get(...a) }
    g.watchPosition = (...a) => { window.__srGeo.watch++; return watch(...a) }
  }
  const perms = navigator.permissions
  if (perms && perms.query && location.pathname.indexOf('/__harness/') !== 0) {
    const q = perms.query.bind(perms)
    perms.query = d => d && d.name === 'geolocation' && window.__srGeo.get === 0
      ? Promise.resolve({ state: 'prompt', name: 'geolocation', onchange: null, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true } })
      : q(d)
  }
})()`

async function controlPage(ctx, base, path) {
  const page = await ctx.newPage()
  await page.goto(new URL(path, base).href, { waitUntil: 'load' })
  return page
}

// -- The forced defects of --expect-broken -----------------------------------------

// One forced defect per leg: a lede that will not wrap and a mark squeezed
// onto two lines (leg 1); the band's inset padding dropped (leg 2); the
// heading refusing focus (leg 3); a 30px action button (leg 4); the polite
// region hidden while idle (leg 5); an extra and a cross-origin request on
// every flow button (leg 6); the heading node replaced when the iCloud line
// arrives (leg 7, in that leg only, since React cannot reconcile past it).
const BREAK_LAYOUT = [
  '.sr-setup-lede { white-space: nowrap !important; } .sr-setup-tag { white-space: normal !important; width: 1.5rem !important; }',
  '.sr-ios-app .sr-setup-band, .sr-android-app .sr-setup-band { padding-top: 10px !important; padding-left: 20px !important; padding-right: 20px !important; }',
  '.sr-setup-btn { min-height: 0 !important; height: 30px !important; }',
  '.sr-setup-scroller .sr-only[role="status"] { display: none !important; }',
].join('\n')
const BREAK_REMOUNT = `new MutationObserver(() => {
  const w = document.querySelector('.sr-setup-wayout'), h = document.querySelector('#sr-setup-h')
  if (w && h && !h.dataset.qaSwapped) { const c = h.cloneNode(true); c.dataset.qaSwapped = '1'; h.replaceWith(c) }
}).observe(document, { subtree: true, childList: true })`
const BREAK_FOCUS = `(() => { const f = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (o) { if (this.id === 'sr-setup-h') return; return f.call(this, o) } })()`
const BREAK_REQUESTS = `document.addEventListener('click', e => { if (e.target.closest?.('.sr-setup-btn')) { fetch('/settings/qa-forced'); fetch('https://example.invalid/qa-forced').catch(() => {}) } }, true)`

// -- Measurement --------------------------------------------------------------------

const failures = []
const LEG_NAMES = ['layout', 'insets', 'focus', 'tab and targets', 'live regions', 'requests', 'late iCloud answer', 'launch']
const legMeasured = LEG_NAMES.map(() => 0), legFailures = LEG_NAMES.map(() => 0)
const EXPECTED = LEG_NAMES.map(() => 0)
function check(leg, name, ok, detail = '') {
  legMeasured[leg - 1]++
  if (!ok) legFailures[leg - 1]++
  if (MODE === 'broken' && ok) return
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`)
  if (!ok && MODE === 'fixed') failures.push(name)
}
const settle = page => page.evaluate(() => new Promise(r => { const f = window.__srRealFrame || requestAnimationFrame; f(() => f(r)) }))

async function setScale(page, s) {
  await page.evaluate(v => document.documentElement.style.setProperty('--sr-text-scale', String(v)), s)
  await page.waitForFunction(v => Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - 16 * v) < 0.01, s)
  await page.evaluate(() => document.fonts.ready)
  await settle(page)
}
/** The scale reached the measured subtree: the step's position line (0.6875rem) is 11px times the scale. */
const scaleApplied = (page, s) => page.evaluate(v => {
  const n = document.querySelector('.sr-setup-pos')
  return { root: parseFloat(getComputedStyle(document.documentElement).fontSize), pos: n ? parseFloat(getComputedStyle(n).fontSize) : null, want: 11 * v }
}, s)

/** The step showing has arrived: its heading reads something other than `prev`, its content is in, and nothing in the dialog is animating. */
async function arrived(page, prev = null) {
  await page.waitForFunction(p => {
    const h = document.querySelector('#sr-setup-h')
    const step = document.querySelector('.sr-setup-step')
    if (!h || !step || (p !== null && h.textContent === p)) return false
    if (!step.querySelector(':scope > .sr-setup-actions')) return false
    const d = document.querySelector('[role="dialog"].sr-setup-panel')
    return !!d && d.getAnimations({ subtree: true }).every(a => a.playState !== 'running')
  }, prev, { timeout: 20_000 })
  await settle(page)
  return page.evaluate(() => document.querySelector('#sr-setup-h').textContent)
}

/** The forward control on the step showing, preferring the labels in order. */
async function forwardControl(page, prefer) {
  const labels = await page.locator('.sr-setup-step > .sr-setup-actions button').allTextContents()
  const pick = prefer.find(l => labels.some(t => t.trim() === l))
  if (!pick) return null
  return page.locator('.sr-setup-step > .sr-setup-actions button', { hasText: new RegExp(`^\\s*${pick.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first()
}

async function fontStack() {
  const html = await readFile(join(DIST, 'index.html'), 'utf8')
  let css = ''
  for (const m of html.matchAll(/href="\/(assets\/[^"]+\.css)"/g)) css += await readFile(join(DIST, m[1]), 'utf8')
  const m = /--font-sans:\s*(["'])([^"']+)\1\s*,([^;}]+)/.exec(css)
  if (!m) throw new Error('the built stylesheet carries no --font-sans that names a family first')
  return { first: m[2], rest: m[3].trim() }
}
const FACE_TEST = ({ sel, first }) => {
  const el = document.querySelector(sel)
  if (!el) return null
  const cs = getComputedStyle(el)
  const width = family => {
    const s = document.createElement('span')
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px'
    s.style.fontWeight = cs.fontWeight; s.style.fontSize = '32px'; s.style.fontFamily = family
    s.textContent = 'Set up SnowRaven 0123456789'
    document.body.appendChild(s)
    const w = s.getBoundingClientRect().width
    s.remove()
    return w
  }
  const own = width(cs.fontFamily), overSerif = width(`'${first}', serif`), overMono = width(`'${first}', monospace`)
  const available = Math.abs(overSerif - overMono) < 0.01
  return { available, drawn: available && Math.abs(own - overSerif) < 0.01 }
}

// In the page: the layout of the step showing, against the layout's content box
// and the screen less its insets. Visually hidden nodes (a clipped box, the
// hidden file input) are skipped, as their text geometry ignores the clip.
const LAYOUT = ({ safe }) => {
  const vw = innerWidth, vh = innerHeight
  const doc = document.documentElement
  const scroller = document.querySelector('.sr-setup-scroller')
  const layout = document.querySelector('.sr-setup-layout')
  const step = document.querySelector('.sr-setup-step')
  const band = document.querySelector('.sr-setup-band')
  const hiddenNode = el => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.hidden) return true
      const cs = getComputedStyle(n)
      if (cs.display === 'none' || cs.visibility === 'hidden') return true
      if (cs.clip === 'rect(0px, 0px, 0px, 0px)' || cs.clipPath === 'inset(50%)') return true
      if (n.classList.contains('sr-only')) return true
    }
    return false
  }
  const cs = getComputedStyle(layout)
  const lr = layout.getBoundingClientRect()
  const box = { left: lr.left + parseFloat(cs.paddingLeft), right: lr.right - parseFloat(cs.paddingRight) }
  let worst = 0, what = ''
  const over = (r, b) => Math.max(b.left - r.left, r.right - b.right)
  const name = el => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}`
  // A box may pass the content edge only by its own negative inline margin, a
  // declared hang (the Back control's -0.5rem pulls its padding into the
  // layout's padding so its words align with the content); its ink is still
  // held to the content box below.
  for (const el of step.querySelectorAll('*')) {
    if (el.getClientRects().length === 0 || hiddenNode(el)) continue
    const ecs = getComputedStyle(el)
    const hang = { left: Math.max(0, -parseFloat(ecs.marginLeft) || 0), right: Math.max(0, -parseFloat(ecs.marginRight) || 0) }
    const o = over(el.getBoundingClientRect(), { left: box.left - hang.left, right: box.right + hang.right })
    if (o > worst) { worst = o; what = name(el) }
  }
  const walker = document.createTreeWalker(step, NodeFilter.SHOW_TEXT)
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent.trim() || hiddenNode(t.parentElement)) continue
    const range = document.createRange()
    range.selectNodeContents(t)
    for (const r of range.getClientRects()) {
      const o = over(r, box)
      if (o > worst) { worst = o; what = `text "${t.textContent.trim().slice(0, 40)}"` }
    }
  }
  let bandWorst = 0, bandWhat = ''
  const screen = { left: safe.left, right: vw - safe.right }
  for (const el of band.querySelectorAll('*')) {
    if (el.getClientRects().length === 0 || hiddenNode(el)) continue
    const o = over(el.getBoundingClientRect(), screen)
    if (o > bandWorst) { bandWorst = o; bandWhat = name(el) }
  }
  scroller.scrollTop = 0
  const h = document.querySelector('#sr-setup-h').getBoundingClientRect()
  const headingInView = h.top >= safe.top - 0.5 && h.bottom <= vh - safe.bottom + 0.5 && h.left >= safe.left - 0.5 && h.right <= vw - safe.right + 0.5
  return {
    docOver: doc.scrollWidth - vw, scrollerOver: scroller.scrollWidth - scroller.clientWidth,
    worst: +worst.toFixed(2), what, bandWorst: +bandWorst.toFixed(2), bandWhat,
    headingInView, heading: [h.top, h.bottom].map(v => +v.toFixed(1)),
  }
}

// In the page: every control in the dialog, scrolled to by the scroller, is
// then wholly inside the scroller's visible box (a band control, inside the
// screen less its insets) and is what a press at its centre would hit.
const CONTROLS = ({ safe }) => {
  const vw = innerWidth, vh = innerHeight
  const dialog = document.querySelector('[role="dialog"].sr-setup-panel')
  const scroller = document.querySelector('.sr-setup-scroller')
  const sel = 'button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])'
  const list = [...dialog.querySelectorAll(sel)].filter(el => el.getClientRects().length > 0 && !el.hidden && getComputedStyle(el).visibility !== 'hidden')
  const bad = []
  for (const el of list) {
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    const r = el.getBoundingClientRect()
    let lim = { top: safe.top, bottom: vh - safe.bottom, left: safe.left, right: vw - safe.right }
    if (scroller.contains(el)) {
      const s = scroller.getBoundingClientRect()
      lim = { top: Math.max(lim.top, s.top), bottom: Math.min(lim.bottom, s.bottom), left: Math.max(lim.left, s.left), right: Math.min(lim.right, s.right) }
    }
    const inside = r.top >= lim.top - 0.5 && r.bottom <= lim.bottom + 0.5 && r.left >= lim.left - 0.5 && r.right <= lim.right + 0.5
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    const onTop = !!hit && (hit === el || el.contains(hit))
    if (!inside || !onTop) bad.push(`${(el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30)} ${inside ? '' : `outside by ${Math.max(lim.top - r.top, r.bottom - lim.bottom, lim.left - r.left, r.right - lim.right).toFixed(1)}px`}${onTop ? '' : ' covered'}`)
  }
  scroller.scrollTop = 0
  return { count: list.length, bad }
}

// In the page: each mark (the step's Needed or Optional tag, and the welcome
// step's tags) draws on one line, its ink inside its own box, clear of the
// position line, the Back control and the text beside it.
const MARKS = () => {
  const tags = [...document.querySelectorAll('.sr-setup-step .sr-setup-tag')].filter(el => el.getClientRects().length > 0)
  const bad = []
  const lines = el => {
    const range = document.createRange(); range.selectNodeContents(el)
    const tops = new Set([...range.getClientRects()].filter(r => r.width > 0.5).map(r => Math.round(r.top)))
    return { n: tops.size, rects: [...range.getClientRects()] }
  }
  const overlap = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
  for (const tag of tags) {
    const box = tag.getBoundingClientRect()
    const { n, rects } = lines(tag)
    if (n !== 1) bad.push(`"${tag.textContent.trim()}" on ${n} lines`)
    for (const r of rects) if (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5) { bad.push(`"${tag.textContent.trim()}" ink outside its box`); break }
    const neighbours = tag.id === 'sr-setup-need'
      ? [...tag.parentElement.children].filter(c => c !== tag && c.getClientRects().length > 0)
      : [...(tag.closest('.sr-setup-item-lead')?.childNodes ?? [])].filter(c => c !== tag)
    for (const nb of neighbours) {
      const rs = nb.nodeType === 3 ? (() => { const r = document.createRange(); r.selectNodeContents(nb); return [...r.getClientRects()] })() : [nb.getBoundingClientRect()]
      if (rs.some(r => r.width > 0.5 && overlap(r, box))) { bad.push(`"${tag.textContent.trim()}" overlaps ${nb.nodeType === 3 ? 'its text' : nb.className || nb.tagName}`); break }
    }
  }
  return { count: tags.length, bad }
}

// In the page: nothing under an inset band. The band's controls clear the top
// and side insets; the step's boxes and ink clear the side insets and the top
// one at the start, the middle and the end of the scroll; at the end the last
// content clears the bottom inset (mid-scroll, content passing under the home
// indicator is ordinary scrolling, so the bottom is read at the end).
const INSETS = ({ inset }) => {
  const vw = innerWidth, vh = innerHeight
  const scroller = document.querySelector('.sr-setup-scroller')
  const band = document.querySelector('.sr-setup-band')
  const step = document.querySelector('.sr-setup-step')
  const shown = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.sr-only')
  const label = el => (el.textContent || el.tagName).trim().slice(0, 30)
  const bandBad = []
  for (const el of band.querySelectorAll('button, a, span, svg')) {
    if (!shown(el)) continue
    const r = el.getBoundingClientRect()
    if (r.top < inset.top - 0.5 || r.left < inset.left - 0.5 || r.right > vw - inset.right + 0.5) bandBad.push(`${label(el)} at ${r.left.toFixed(1)},${r.top.toFixed(1)}`)
  }
  const range = scroller.scrollHeight - scroller.clientHeight
  const sides = []
  let endBottom = 0
  for (const [at, top] of [['start', 0], ['middle', range / 2], ['end', range]]) {
    scroller.scrollTop = top
    const s = scroller.getBoundingClientRect()
    const items = [...step.querySelectorAll('*')].filter(shown)
    for (const el of items) {
      const r = el.getBoundingClientRect()
      const visTop = Math.max(r.top, s.top), visBottom = Math.min(r.bottom, s.bottom)
      if (visBottom <= visTop) continue
      if (r.left < inset.left - 0.5 || r.right > vw - inset.right + 0.5 || visTop < inset.top - 0.5) { sides.push(`${at}: ${label(el)}`); break }
      if (at === 'end') endBottom = Math.max(endBottom, r.bottom)
    }
  }
  scroller.scrollTop = 0
  return { band: bandBad, sides, endBottom: +endBottom.toFixed(1), vh, insetBottom: inset.bottom, range }
}

// -- Opening a context --------------------------------------------------------------

// A BROWSER PER CONFIGURATION, AND A COUNT OF ITS CONTEXTS. Measured on the dev
// Mac with Playwright's WebKit 2336: one WebKit browser stops navigating at its
// 64th context, closed ones included (a loop of newContext, goto and close
// against this server timed out at context 64 twice, with and without a
// route). The run went past that when the states walks were added, and showed
// it as a 30 s page.goto timeout far from its cause. So each configuration
// launches a browser of its own, and a browser asked for more contexts than
// CONTEXTS_PER_BROWSER fails here by name.
const CONTEXTS_PER_BROWSER = 48
const contextsIn = new WeakMap()
let mostContexts = 0
function countContext(browser) {
  const n = (contextsIn.get(browser) ?? 0) + 1
  contextsIn.set(browser, n)
  mostContexts = Math.max(mostContexts, n)
  if (n > CONTEXTS_PER_BROWSER) throw new Error(`one browser was asked for context ${n}; WebKit stops navigating at its 64th, so split this configuration's legs across browsers (CONTEXTS_PER_BROWSER ${CONTEXTS_PER_BROWSER})`)
}

async function openFlow(browser, base, cfg, { viewport, css = '', script = '', scale = 1, be = makeBackend(), contextOptions = {}, native = {} } = {}) {
  countContext(browser)
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width <= 640, ...contextOptions })
  totals.contexts++
  const shape = shapeFor(cfg, viewport.width)
  const origin = cfg.plain ? base.replace('127.0.0.1', 'plain.test') : base
  await installRoutes(ctx, origin, be, { rewriteCss: shape.rewriteCss ?? null, fetchFrom: cfg.plain && cfg.engine === 'webkit' ? base : null })
  if (cfg.native) await ctx.addInitScript(NATIVE, { ...cfg.native, ...native })
  const scripts = [MODE === 'broken' ? BREAK_FOCUS + ';' + BREAK_REQUESTS : '', script].filter(Boolean)
  if (scripts.length) await ctx.addInitScript({ content: scripts.join(';\n') })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(String(e).slice(0, 160)))
  await page.goto(origin, { waitUntil: 'domcontentloaded' })
  await setupDialog(page).waitFor({ state: 'visible', timeout: 20_000 })
  await page.waitForFunction(() => !document.getElementById('root')?.hasAttribute('inert'), null, { timeout: 20_000 })
  if (shape.afterBoot) await shape.afterBoot(page)
  const allCss = [css, MODE === 'broken' ? BREAK_LAYOUT : ''].filter(Boolean).join('\n')
  if (allCss) await page.addStyleTag({ content: allCss })
  if (scale !== 1) await setScale(page, scale)
  const first = await arrived(page)
  return { ctx, page, errors, be, first, shape }
}

// -- Leg 1: layout ------------------------------------------------------------------

const SIZES = [{ width: 320, height: 640 }, { width: 640, height: 360 }]
const STEP_CHECKS = 6

// The answered walk measures the states that add text, each in its longest
// form the configuration can reach here: on the web an imported eBird backup,
// a refused Macaulay file, a typed key, the location refusal (the longest web
// refusal sentence) and the closing step with rows in mixed states; on
// Windows the location refusal with its Settings path, and on Android,
// while the location branch reads 'A', the refusal of the WebView's own request.
const answerable = cfg => (cfg.id === 'web' && !cfg.plain) || cfg.id === 'windows' || (cfg.id === 'android' && ANDROID_BRANCH === 'A')
/** Answers the step showing, if the answered walk answers it; returns whether the answered state arrived, or null. */
async function answerStep(cfg, page, h) {
  let reached
  if (cfg.id === 'web' && h === stepName('ebird-backup')) {
    await page.locator('.sr-setup-step input[type="file"]').setInputFiles({ name: 'MyEBirdData.csv', mimeType: 'text/csv', buffer: Buffer.from((await demo()).ebirdCsv) })
    reached = await waitRegion(page, STATUS, COPY.ebirdSaved)
  } else if (cfg.id === 'web' && h === stepName('ml-export')) {
    await page.locator('.sr-setup-step input[type="file"]').setInputFiles({ name: 'not-an-export.csv', mimeType: 'text/csv', buffer: Buffer.from('hello,world\n1,2\n') })
    reached = await page.waitForFunction(q => (document.querySelector(q)?.textContent ?? '') !== '', ALERT, { timeout: 15_000 }).then(() => true, () => false)
  } else if (cfg.id === 'web' && h === stepName('ebird-key')) {
    await page.locator('.sr-setup-step .sr-setup-input').fill(KEYS.ebird)
    reached = (await forwardControl(page, [COPY.saveAndContinue])) !== null
  } else if (h === stepName('location')) {
    await pressNamed(page, COPY.allowLocation)
    reached = await page.waitForFunction(t => document.querySelector('.sr-setup-step')?.textContent.includes(t), COPY.offLead, { timeout: 15_000 }).then(() => true, () => false)
  } else return null
  await page.waitForFunction(() => { const d = document.querySelector('[role="dialog"].sr-setup-panel'); return !!d && d.getAnimations({ subtree: true }).every(a => a.playState !== 'running') })
  await settle(page)
  return reached
}

async function layoutLeg(cfg, browser, base, pass, { answered = false } = {}) {
  for (const viewport of SIZES) {
    const tag = `${cfg.id} ${cfg.engine} ${pass.id}${answered ? ' answered' : ''} ${viewport.width}x${viewport.height} 200%`
    const { ctx, page, errors, shape } = await openFlow(browser, base, cfg, {
      viewport, css: pass.css, scale: 2,
      ...(answered && cfg.id === 'web' ? { script: GEO_COUNTER, contextOptions: { geolocation: POINT, permissions: [] } } : {}),
      ...(answered && cfg.id === 'windows' ? { native: { location: 'refuse' } } : {}),
      ...(answered && cfg.id === 'android' ? { contextOptions: { geolocation: POINT, permissions: [] } } : {}),
    })
    try {
      await appliedCheck(cfg, page, tag, shape)
      const sc = await scaleApplied(page, 2)
      check(1, `${tag}: the 200% text scale applied on the root and on a rem-sized descendant`, Math.abs(sc.root - 32) < 0.01 && sc.pos !== null && Math.abs(sc.pos - sc.want) < 0.05, `root ${sc.root}px, position line ${sc.pos}px of ${sc.want}`)
      if ((pass.id === 'first' && ASK_FIRST) || pass.id === 'fallback') {
        const face = await page.evaluate(FACE_TEST, { sel: '#sr-setup-h', first: STACK.first })
        if (pass.id === 'first') check(1, `${tag}: the heading drew ${STACK.first}, the face the run was asked for`, face?.drawn === true)
        else check(1, `${tag}: the heading drew the fallback, not ${STACK.first}`, face?.drawn === false)
      }
      const fam = await page.evaluate(() => getComputedStyle(document.querySelector('#sr-setup-h')).fontFamily)
      console.log(`MEASURE ${cfg.engine} layout face ${pass.id}: ${STACK.first} ${(await page.evaluate(FACE_TEST, { sel: '#sr-setup-h', first: STACK.first }))?.drawn ? 'drawn' : 'not drawn'} (stack ${fam.slice(0, 60)})`)
      const headings = [], answers = []
      let h = page ? await page.evaluate(() => document.querySelector('#sr-setup-h').textContent) : ''
      for (let guard = 0; guard < 14; guard++) {
        headings.push(h)
        if (answered) { const r = await answerStep(cfg, page, h); if (r !== null) answers.push(`${h} ${r ? 'answered' : 'NOT answered'}`) }
        await measureStep(cfg, page, `${tag} "${h}"`, shape)
        if (h === COPY.closing) break
        const fwd = await forwardControl(page, [COPY.saveAndContinue, COPY.notNow, COPY.cont, COPY.begin])
        if (!fwd) break
        await fwd.click()
        h = await arrived(page, h)
      }
      check(1, `${tag}: the walk reached ${COPY.closing} in ${cfg.total} steps`, headings.length === cfg.total && headings.at(-1) === COPY.closing, headings.join(' > '))
      check(1, `${tag}: no page error`, errors.length === 0, errors.join(' | '))
      if (answered) check(1, `${tag}: every answer reached its state before the step was measured`, answers.length === (cfg.id === 'web' ? 4 : 1) && answers.every(a => a.endsWith(' answered')), answers.join('; '))
    } finally { await ctx.close() }
  }
}

async function measureStep(cfg, page, tag, shape) {
  const safe = shape.safe
  const L = await page.evaluate(LAYOUT, { safe })
  check(1, `${tag}: no sideways scroll`, L.docOver <= 0 && L.scrollerOver <= 0, `page ${L.docOver}px, scroller ${L.scrollerOver}px past`)
  check(1, `${tag}: every box and text ink inside the content box`, L.worst <= 0.5, L.worst > 0.5 ? `${L.worst}px past, ${L.what}` : '')
  check(1, `${tag}: the band inside the screen`, L.bandWorst <= 0.5, L.bandWorst > 0.5 ? `${L.bandWorst}px past, ${L.bandWhat}` : '')
  check(1, `${tag}: the heading in view at the start`, L.headingInView, `heading top ${L.heading[0]}, bottom ${L.heading[1]}`)
  const C = await page.evaluate(CONTROLS, { safe })
  check(1, `${tag}: every control reachable and wholly in view`, C.count > 0 && C.bad.length === 0, `${C.count} controls${C.bad.length ? '; ' + C.bad.join('; ') : ''}`)
  const M = await page.evaluate(MARKS)
  check(1, `${tag}: the marks on one line, clear of their neighbours`, M.bad.length === 0, `${M.count} marks${M.bad.length ? '; ' + M.bad.join('; ') : ''}`)
  if (cfg.insets) {
    const I = await page.evaluate(INSETS, { inset: safe })
    check(2, `${tag}: the band's controls clear of the top and side insets`, I.band.length === 0, I.band.join('; '))
    check(2, `${tag}: no step content under a side or top inset at the start, middle and end`, I.sides.length === 0, I.sides.join('; ') || `scroll range ${I.range}px`)
    check(2, `${tag}: at the end the last content clears the bottom inset`, I.endBottom <= innerBottom(I) + 0.5, `last content bottom ${I.endBottom}, inset band from ${innerBottom(I)}`)
  }
  await settle(page)
}
const innerBottom = I => I.vh - I.insetBottom

/** Leg 1's configuration check, and for the inset configurations leg 2's: the platform, class and insets took. */
async function appliedCheck(cfg, page, tag, shape) {
  const a = await page.evaluate(APPLIED, { os: cfg.native?.os ?? null })
  const s = shape.safe
  let ok, detail
  if (!cfg.native) { ok = !a.tauri && a.secure === !cfg.plain; detail = `secure context ${a.secure}, no native layer ${!a.tauri}` }
  else { ok = a.tauri && a.os === cfg.native.os; detail = `platform ${a.os}` }
  check(1, `${tag}: the configuration applied`, ok, detail)
  if (cfg.insets) {
    const cls = cfg.native.os === 'ios' ? a.ios : a.android
    const insetOk = cls && Math.abs(a.bandTop - (10 + s.top)) < 0.5 && Math.abs(a.bandLeft - (20 + s.left)) < 0.5 && Math.abs(a.layoutLeft - (20 + s.left)) < 0.5 && Math.abs(a.layoutRight - (20 + s.right)) < 0.5 && Math.abs(a.layoutBottom - (32 + s.bottom)) < 0.5
    check(2, `${tag}: the ${cfg.native.os === 'ios' ? 'iOS' : 'Android'} class is on and the insets reach the band and the layout`, insetOk, `class ${cls}; band top ${a.bandTop} of ${10 + s.top}, left ${a.bandLeft} of ${20 + s.left}; layout left ${a.layoutLeft} of ${20 + s.left}, right ${a.layoutRight} of ${20 + s.right}, bottom ${a.layoutBottom} of ${32 + s.bottom}`)
  }
}

// -- Leg 3: focus ---------------------------------------------------------------------

/** In the page: where focus is, named. */
const FOCUSED = () => {
  const a = document.activeElement
  const what = !a ? 'nothing' : a === document.body ? 'the body' : `${a.tagName.toLowerCase()}${a.id ? '#' + a.id : ''}${typeof a.className === 'string' && a.className ? '.' + a.className.trim().split(/\s+/).join('.') : ''} "${(a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 30)}"`
  return { onHeading: a?.id === 'sr-setup-h', inDialog: !!a?.closest?.('[role="dialog"].sr-setup-panel'), what }
}

async function focusLeg(cfg, browser, base) {
  // The iPhone app lifts its launch frame only after its cold widget-link read
  // settles; answering that read after the heading is in the page is the
  // order a slow read gives, so the open check does not depend on a race.
  const late = cfg.native?.os === 'ios'
  const tag = `${cfg.id} ${cfg.engine} 1280x800${late ? ' (widget link read answered after the heading drew)' : ''}`
  const { ctx, page, errors } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 }, native: late ? { link: 'after-heading' } : {} })
  const onHeading = () => page.evaluate(() => document.activeElement?.id === 'sr-setup-h')
  try {
    const at = await page.evaluate(FOCUSED)
    check(3, `${tag}: focus on the heading on open`, at.onHeading, at.onHeading ? '' : `focus on ${at.what}`)
    let h = await page.evaluate(() => document.querySelector('#sr-setup-h').textContent)
    let moves = 0
    for (let guard = 0; guard < 14 && h !== COPY.closing; guard++) {
      const fwd = await forwardControl(page, [COPY.notNow, COPY.cont, COPY.begin])
      if (!fwd) break
      await fwd.click()
      const next = await arrived(page, h)
      check(3, `${tag}: focus on the heading after forward to "${next}"`, await onHeading())
      h = next; moves++
    }
    await page.locator('.sr-setup-back').click()
    const back = await arrived(page, h)
    check(3, `${tag}: focus on the heading after Back to "${back}"`, await onHeading())
    check(3, `${tag}: the forward walk took ${cfg.total - 1} moves`, moves === cfg.total - 1, `${moves}`)
    check(3, `${tag}: no page error`, errors.length === 0, errors.join(' | '))
  } finally { await ctx.close() }
}

// -- Leg 6: requests (same origin) --------------------------------------------------

async function sameOriginLeg(cfg, browser, base) {
  const tag = `${cfg.id} ${cfg.engine}`
  const be = makeBackend()
  const { ctx, page } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 }, be })
  try {
    let h = await page.evaluate(() => document.querySelector('#sr-setup-h').textContent)
    for (let guard = 0; guard < 14 && h !== COPY.closing; guard++) {
      const fwd = await forwardControl(page, [COPY.notNow, COPY.cont, COPY.begin])
      if (!fwd) break
      await fwd.click()
      h = await arrived(page, h)
    }
    await page.locator('.sr-setup-step > .sr-setup-actions button', { hasText: COPY.finish }).click()
    await setupDialog(page).waitFor({ state: 'detached', timeout: 10_000 })
    await page.waitForTimeout(1500)
    check(6, `${tag}: every request of a walk answering nothing was same-origin`, be.refused.length === 0, be.refused.length ? `${be.refused.length} to ${[...new Set(be.refused)].join(', ')}` : `${be.log.length} backend requests, all answered in the browser`)
    const writes = be.log.filter(e => e.method !== 'GET')
    check(6, `${tag}: every write carried the app's request header`, writes.every(e => e.header === '1'), writes.map(e => `${e.method} ${e.path}`).join(', '))
    console.log(`MEASURE ${tag} requests: ${[...new Set(be.log.map(e => `${e.method} ${e.path}`))].join(', ') || 'none'}`)
    if (cfg.native) {
      const n = await page.evaluate(() => ({ calls: window.__srNative.calls, unknown: [...new Set(window.__srNative.unknown)] }))
      console.log(`MEASURE ${tag} native calls: ${Object.entries(n.calls).map(([k, v]) => `${k} ${v}`).join(', ')}; refused as unknown: ${n.unknown.join(', ') || 'none'}`)
    }
  } finally { await ctx.close() }
}

// -- Shared walking helpers --------------------------------------------------------------

const STATUS = '.sr-setup-scroller .sr-only[role="status"]'
const ALERT = '.sr-setup-scroller .sr-only[role="alert"]'
const stepName = id => {
  const m = new RegExp(`'?${id}'?: '([^']+)'`).exec(COPY.stepNames)
  if (!m) throw new Error(`no step name for ${id} in STEP_NAMES`)
  return m[1]
}
const heading = page => page.evaluate(() => document.querySelector('#sr-setup-h')?.textContent ?? '')
const regionText = (page, sel) => page.evaluate(q => document.querySelector(q)?.textContent ?? null, sel)
const waitRegion = (page, sel, text, timeout = 30_000) =>
  page.waitForFunction(([q, t]) => document.querySelector(q)?.textContent === t, [sel, text], { timeout }).then(() => true, () => false)
/** Records the step's action labels at every DOM commit in which the polite region reads `text`. */
const watchSavedRow = (page, text) => page.evaluate(([q, t]) => {
  window.__savedObs?.disconnect()
  window.__savedRows = []
  window.__savedObs = new MutationObserver(() => {
    if (document.querySelector(q)?.textContent !== t) return
    window.__savedRows.push([...document.querySelectorAll('.sr-setup-step > .sr-setup-actions button')].map(b => b.textContent.trim()).join(' | '))
  })
  window.__savedObs.observe(document.querySelector('.sr-setup-scroller'), { subtree: true, childList: true, characterData: true })
}, [STATUS, text])
const savedRows = page => page.evaluate(() => { window.__savedObs?.disconnect(); return window.__savedRows ?? [] })
const KEYS = { ebird: 'hx7k2m9q4w1z', openweather: 'FAKE0000FAKE0000FAKE0000FAKE0000' } // made up and plainly fake (security F6), never printed; a save takes any non-empty value

/** Presses forward (not now first, else continue, else begin) until the heading reads `target`. */
async function walkTo(page, target) {
  let h = await heading(page)
  for (let guard = 0; guard < 14 && h !== target; guard++) {
    const fwd = await forwardControl(page, [COPY.notNow, COPY.cont, COPY.begin])
    if (!fwd) break
    await fwd.click()
    h = await arrived(page, h)
  }
  return h === target
}
async function pressNamed(page, label) {
  await page.locator('.sr-setup-step button', { hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first().click()
}
const demo = (() => { let d = null; return async () => (d ??= (await import('../gen-demo-data.mjs')).buildDemoData()) })()

// -- Leg 4: Tab and targets (QA-59) ------------------------------------------------------

// In the page: every visible control in the dialog, with its size, and each
// text field's computed font size.
const TARGETS = () => {
  const dialog = document.querySelector('[role="dialog"].sr-setup-panel')
  const sel = 'button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])'
  const list = [...dialog.querySelectorAll(sel)].filter(el => el.getClientRects().length > 0 && !el.hidden && getComputedStyle(el).visibility !== 'hidden')
  const label = el => (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30)
  return {
    names: list.map(label),
    small: list.map(el => { const r = el.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5 ? `${label(el)} ${r.width.toFixed(1)}x${r.height.toFixed(1)}` : null }).filter(Boolean),
    fields: list.filter(el => el.matches('input, select, textarea')).map(el => ({ name: label(el), px: parseFloat(getComputedStyle(el).fontSize) })),
  }
}
const ACTIVE = () => {
  const a = document.activeElement
  const label = (a?.textContent || a?.getAttribute?.('aria-label') || a?.tagName || '').trim().slice(0, 30)
  const cs = a ? getComputedStyle(a) : null
  const ring = !!cs && ((cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none'))
  return { label, inDialog: !!a?.closest?.('[role="dialog"].sr-setup-panel'), heading: a?.id === 'sr-setup-h', ring }
}

async function tabLeg(cfg, browser, base) {
  const tag = `${cfg.id} ${cfg.engine} 390x844 Tab`
  const viewport = { width: 390, height: 844 }
  const { ctx, page, errors } = await openFlow(browser, base, cfg, { viewport })
  try {
    const ctl = await controlPage(ctx, base, '/__harness/tab')
    await ctl.focus('#a')
    await ctl.keyboard.press('Tab')
    check(4, `${tag}: a real Tab moved focus between the harness's own two controls`, await ctl.evaluate(() => document.activeElement?.id === 'b'))
    await ctl.close()
    await page.bringToFront()
    const headings = []
    let h = await heading(page)
    for (let guard = 0; guard < 14; guard++) {
      headings.push(h)
      const T = await page.evaluate(TARGETS)
      await page.focus('#sr-setup-h')
      const reached = new Set(), noRing = [], left = []
      for (let i = 0; i < T.names.length + 3; i++) {
        await page.keyboard.press('Tab')
        const a = await page.evaluate(ACTIVE)
        if (!a.inDialog) left.push(a.label || 'the body')
        else if (!a.heading) { reached.add(a.label); if (!a.ring) noRing.push(a.label) }
      }
      const missed = T.names.filter(n => !reached.has(n))
      check(4, `${tag} "${h}": Tab reaches every control and stays in the dialog`, missed.length === 0 && left.length === 0, `${T.names.length} controls${missed.length ? `; not reached: ${missed.join(', ')}` : ''}${left.length ? `; left the dialog to ${[...new Set(left)].join(', ')}` : ''}`)
      check(4, `${tag} "${h}": each control Tab reaches shows a focus ring`, noRing.length === 0, noRing.join(', '))
      check(4, `${tag} "${h}": every control at least 44 by 44 px`, T.small.length === 0, T.small.join('; '))
      check(4, `${tag} "${h}": every text field at least 16 px`, T.fields.every(f => f.px >= 16), T.fields.map(f => `${f.name} ${f.px}px`).join(', '))
      if (h === COPY.closing) break
      const fwd = await forwardControl(page, [COPY.notNow, COPY.cont, COPY.begin])
      if (!fwd) break
      await fwd.click()
      h = await arrived(page, h)
    }
    check(4, `${tag}: the walk reached ${COPY.closing} in ${cfg.total} steps`, headings.length === cfg.total && headings.at(-1) === COPY.closing, headings.join(' > '))
    if (errors.length) console.log(`MEASURE ${tag} page errors: ${errors.join(' | ')}`)
  } finally { await ctx.close() }
}
const TAB_CHECKS = cfg => 1 + cfg.total * 4 + 1

// -- Legs 5 and 6: a full walk on the web, and Settings' key save as its control ---------

/** Settings' own key save for both keys, from a context that skipped setup: the requests it makes. */
async function settingsKeySave(cfg, browser, base) {
  const be = makeBackend()
  const { ctx, page } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 }, be })
  try {
    await page.locator('.sr-setup-skip').click()
    await setupDialog(page).waitFor({ state: 'detached', timeout: 10_000 })
    await selectTab(page, 'Settings')
    const from = be.log.length, ebirdFrom = be.ebirdBacked.length
    for (const [slot, value] of [['ebird', KEYS.ebird], ['openweather', KEYS.openweather]]) {
      await page.getByRole('button', { name: 'Add key', exact: true }).first().click()
      const input = page.locator('input[aria-label$="API Key value"]:visible').first()
      await input.fill(value)
      await page.getByRole('button', { name: 'Save', exact: true }).first().click()
      await page.waitForFunction(([s, v]) => true, [slot, null])
      await page.waitForTimeout(800)
    }
    const saved = be.keys.ebird === KEYS.ebird && be.keys.openweather === KEYS.openweather
    return { saved, requests: new Set(be.log.slice(from).map(e => `${e.method} ${e.path}`)), ebirdBacked: be.ebirdBacked.length - ebirdFrom }
  } finally { await ctx.close() }
}

async function fullWalkLeg(cfg, browser, base) {
  const tag = `${cfg.id} ${cfg.engine} full walk`
  const control = await settingsKeySave(cfg, browser, base)
  console.log(`MEASURE ${cfg.engine} Settings key save requests: ${[...control.requests].join(', ') || 'none'} (both keys stored: ${control.saved})`)
  const be = makeBackend()
  const { ctx, page, errors } = await openFlow(browser, base, cfg, {
    viewport: { width: 1280, height: 800 }, be, script: GEO_COUNTER,
    contextOptions: { geolocation: POINT, permissions: ['geolocation'] },
  })
  try {
    const ctl = await controlPage(ctx, base, '/__harness/geo')
    const g = await ctl.evaluate(() => window.__geo)
    check(6, `${tag}: the granted context answers the harness's own geolocation call with the made-up point`, g.kind === 'position' && Math.abs(g.lat - POINT.latitude) < 1e-6, JSON.stringify(g))
    await ctl.close()
    await page.bringToFront()
    const idle = { status: await page.locator(STATUS).ariaSnapshot(), alert: await page.locator(ALERT).ariaSnapshot() }
    check(5, `${tag}: the polite region is in the accessibility tree and empty while idle`, idle.status.trim() === '- status', idle.status.trim())
    check(5, `${tag}: the assertive region is in the accessibility tree and empty while idle`, idle.alert.trim() === '- alert', idle.alert.trim())
    await page.evaluate(q => { window.__alertMut = 0; new MutationObserver(ms => { window.__alertMut += ms.length }).observe(document.querySelector(q), { subtree: true, childList: true, characterData: true }) }, ALERT)
    const { ebirdCsv, mlCsv } = await demo()
    await walkTo(page, stepName('ebird-backup'))
    const input = page.locator('.sr-setup-step input[type="file"]')
    const junk = { name: 'not-a-backup.csv', mimeType: 'text/csv', buffer: Buffer.from('hello,world\n1,2\n') }
    await input.setInputFiles(junk)
    await page.waitForFunction(q => (document.querySelector(q)?.textContent ?? '') !== '', ALERT, { timeout: 15_000 }).catch(() => {})
    const first = { text: await regionText(page, ALERT), mut: await page.evaluate(() => window.__alertMut), polite: await regionText(page, STATUS) }
    await input.setInputFiles(junk)
    const changed = await page.waitForFunction(m => window.__alertMut > m, first.mut, { timeout: 15_000 }).then(() => true, () => false)
    // The import's progress line is withdrawn from the polite region once the
    // refusal is spoken, so no waiting line is left there (D-43).
    check(5, `${tag}: a refused file's line is the assertive region's content, and the polite region keeps no progress line`,
      !!first.text && first.mut > 0 && first.polite === '', `"${(first.text ?? '').slice(0, 80)}"; polite "${first.polite}"`)
    check(5, `${tag}: refusing the same file again changes the assertive region again`, changed && (await regionText(page, ALERT)) === first.text)
    await watchSavedRow(page, COPY.ebirdSaved)
    await input.setInputFiles({ name: 'MyEBirdData.csv', mimeType: 'text/csv', buffer: Buffer.from(ebirdCsv) })
    check(5, `${tag}: a successful eBird import is the polite region's content`, await waitRegion(page, STATUS, COPY.ebirdSaved), `"${await regionText(page, STATUS)}"`)
    const ebirdRows = await savedRows(page)
    check(5, `${tag}: every render while the eBird saved line is up offers ${COPY.cont} alone`, ebirdRows.length > 0 && ebirdRows.every(r => r === COPY.cont), JSON.stringify(ebirdRows.slice(0, 3)))
    await walkTo(page, stepName('ml-export'))
    await watchSavedRow(page, COPY.mlSaved)
    await page.locator('.sr-setup-step input[type="file"]').setInputFiles({ name: 'ML_export.csv', mimeType: 'text/csv', buffer: Buffer.from(mlCsv) })
    check(5, `${tag}: a successful Macaulay import is the polite region's content`, await waitRegion(page, STATUS, COPY.mlSaved), `"${await regionText(page, STATUS)}"`)
    const mlRows = await savedRows(page)
    check(5, `${tag}: every render while the Macaulay saved line is up offers ${COPY.cont} alone`, mlRows.length > 0 && mlRows.every(r => r === COPY.cont), JSON.stringify(mlRows.slice(0, 3)))
    const saveFrom = be.log.length, ebirdFrom = be.ebirdBacked.length
    for (const [id, slot, line] of [['ebird-key', 'ebird', COPY.ebirdKeySaved], ['openweather-key', 'openweather', COPY.owKeySaved]]) {
      await walkTo(page, stepName(id))
      await page.locator('.sr-setup-step .sr-setup-input').fill(KEYS[slot])
      const before = await heading(page)
      await pressNamed(page, COPY.saveAndContinue)
      await arrived(page, before)
      check(5, `${tag}: the ${slot} key save is the polite region's content`, await waitRegion(page, STATUS, line, 5_000), `"${await regionText(page, STATUS)}"`)
    }
    const saveRequests = be.log.slice(saveFrom).map(e => `${e.method} ${e.path}`)
    const outside = [...new Set(saveRequests)].filter(r => !control.requests.has(r))
    check(6, `${tag}: the flow's two key saves call only endpoints Settings' key save calls`, control.saved && be.keys.ebird === KEYS.ebird && be.keys.openweather === KEYS.openweather && outside.length === 0, `${[...new Set(saveRequests)].join(', ')}${outside.length ? `; not in Settings' set: ${outside.join(', ')}` : ''}`)
    check(6, `${tag}: no eBird-backed request from the key saves, in the flow or in Settings`, be.ebirdBacked.length - ebirdFrom === 0 && control.ebirdBacked === 0, `flow ${be.ebirdBacked.length - ebirdFrom}, Settings ${control.ebirdBacked}`)
    await walkTo(page, stepName('location'))
    const geoBefore = await page.evaluate(() => window.__srGeo)
    await pressNamed(page, COPY.allowLocation)
    const allowed = await waitRegion(page, STATUS, COPY.allowed, 15_000)
    const geoAfter = await page.evaluate(() => window.__srGeo)
    check(6, `${tag}: geolocation not called before the yes`, geoBefore.get === 0 && geoBefore.watch === 0, JSON.stringify(geoBefore))
    check(6, `${tag}: geolocation called once after the yes`, geoAfter.get === 1 && geoAfter.watch === 0, JSON.stringify(geoAfter))
    check(5, `${tag}: the result of the yes is the polite region's content`, allowed, `"${await regionText(page, STATUS)}"`)
    await walkTo(page, COPY.closing)
    await pressNamed(page, COPY.finish)
    await setupDialog(page).waitFor({ state: 'detached', timeout: 10_000 })
    await page.waitForTimeout(1000)
    check(6, `${tag}: every request was same-origin`, be.refused.length === 0, be.refused.length ? [...new Set(be.refused)].join(', ') : `${be.log.length} backend requests`)
    const writes = be.log.filter(e => e.method !== 'GET')
    check(6, `${tag}: every write carried the app's request header`, writes.length > 0 && writes.every(e => e.header === '1'), `${writes.length} writes`)
    const withPoint = be.log.filter(e => e.coords)
    check(6, `${tag}: no request carried the made-up position`, withPoint.length === 0, withPoint.map(e => `${e.method} ${e.path}`).join(', '))
    console.log(`MEASURE ${tag} requests: ${[...new Set(be.log.map(e => `${e.method} ${e.path}`))].join(', ')}; eBird-backed ${be.ebirdBacked.length}`)
    if (errors.length) console.log(`MEASURE ${tag} page errors: ${errors.join(' | ')}`)
  } finally { await ctx.close() }
}
const FULL_WALK = { 5: 11, 6: 8 }

async function refusedGeoLeg(cfg, browser, base) {
  const tag = `${cfg.id} ${cfg.engine} refused location`
  const { ctx, page } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 }, script: GEO_COUNTER, contextOptions: { geolocation: POINT, permissions: [] } })
  try {
    const ctl = await controlPage(ctx, base, '/__harness/geo')
    const g = await ctl.evaluate(() => window.__geo)
    check(6, `${tag}: the context refuses the harness's own geolocation call`, g.kind === 'error' && g.code === 1, JSON.stringify(g))
    await ctl.close()
    await page.bringToFront()
    await walkTo(page, stepName('location'))
    const before = await page.evaluate(() => window.__srGeo)
    await pressNamed(page, COPY.allowLocation)
    const shown = await page.waitForFunction(t => document.querySelector('.sr-setup-step')?.textContent.includes(t), COPY.offLead, { timeout: 15_000 }).then(() => true, () => false)
    const after = await page.evaluate(() => window.__srGeo)
    const alert = await regionText(page, ALERT)
    const polite = await regionText(page, STATUS)
    check(6, `${tag}: geolocation not called before the yes`, before.get === 0 && before.watch === 0, JSON.stringify(before))
    check(6, `${tag}: geolocation called once after the yes`, after.get === 1 && after.watch === 0, JSON.stringify(after))
    check(6, `${tag}: the step shows the refused sentence`, shown)
    // The waiting line is withdrawn from the polite region once the refusal is
    // spoken; nothing polite came before it in this walk, so it is empty (D-43).
    check(5, `${tag}: the refusal is the assertive region's content, and the polite region keeps no waiting line`,
      (alert ?? '').startsWith(COPY.offLead) && polite === '', `"${(alert ?? '').slice(0, 80)}"; polite "${polite}"`)
  } finally { await ctx.close() }
}
const REFUSED = { 5: 1, 6: 4 }

/** Windows: the location command is called zero times before the yes and once after it. */
async function windowsLocationLeg(cfg, browser, base) {
  const tag = `${cfg.id} ${cfg.engine} location`
  const { ctx, page } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 } })
  try {
    await walkTo(page, stepName('location'))
    const before = await page.evaluate(() => window.__srNative.calls.get_location ?? 0)
    await pressNamed(page, COPY.allowLocation)
    const on = await waitRegion(page, STATUS, COPY.allowedWindows, 15_000)
    const after = await page.evaluate(() => window.__srNative.calls.get_location ?? 0)
    check(6, `${tag}: the location command not called before the yes`, before === 0, `${before}`)
    check(6, `${tag}: the location command called once after the yes`, after === 1, `${after}`)
    check(5, `${tag}: the result of the yes is the polite region's content`, on, `"${await regionText(page, STATUS)}"`)
  } finally { await ctx.close() }
}
const WIN_LOCATION = { 5: 1, 6: 2 }

// -- Leg 3: the iCloud detour (QA-56), and leg 7: the late iCloud answer ---------------

async function detourLeg(cfg, browser, base) {
  const tag = `${cfg.id} ${cfg.engine} detour`
  const { ctx, page } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 } })
  try {
    const from = stepName('ebird-backup')
    await walkTo(page, from)
    const before = await page.evaluate(() => ({ n: window.__srNative.writes(), all: window.__srNative.log.length }))
    await page.locator('.sr-setup-wayout button', { hasText: COPY.goToICloud }).click()
    const there = await arrived(page, from)
    const after = await page.evaluate(() => ({ n: window.__srNative.writes(), log: window.__srNative.log }))
    check(3, `${tag}: after the action, focus is on the iCloud Sync step's heading`, there === stepName('icloud') && (await page.evaluate(FOCUSED)).onHeading, `"${there}", focus on ${(await page.evaluate(FOCUSED)).what}`)
    check(6, `${tag}: the action itself wrote nothing`, after.n === before.n, after.log.slice(before.all).join(', ') || 'no native call')
    await pressNamed(page, COPY.notNow)
    const back = await arrived(page, there)
    check(3, `${tag}: after not now there, focus is on the heading of the step the action was pressed on`, back === from && (await page.evaluate(FOCUSED)).onHeading, `"${back}"`)
  } finally { await ctx.close() }
}
const DETOUR = { 3: 2, 6: 1 }

async function lateICloudLeg(cfg, browser, base) {
  const tag = `${cfg.id} ${cfg.engine} late iCloud answer`
  const { ctx, page } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 }, native: { icloud: 'hold' }, script: MODE === 'broken' ? BREAK_REMOUNT : '' })
  try {
    await walkTo(page, stepName('ebird-backup'))
    const held = await page.evaluate(() => { window.__srHeading = document.querySelector('#sr-setup-h'); return { held: window.__srNative.isHeld('icloud_status'), action: !!document.querySelector('.sr-setup-wayout') } })
    check(7, `${tag}: availability unknown and no iCloud line while the answer is held`, held.held && !held.action, JSON.stringify(held))
    await page.evaluate(() => window.__srNative.release('icloud_status'))
    const appeared = await page.locator('.sr-setup-wayout button', { hasText: COPY.goToICloud }).waitFor({ state: 'visible', timeout: 10_000 }).then(() => true, () => false)
    check(7, `${tag}: the line and the action appear once it settles as available`, appeared)
    check(7, `${tag}: the heading node is unchanged`, await page.evaluate(() => window.__srHeading === document.querySelector('#sr-setup-h') && window.__srHeading.isConnected))
  } finally { await ctx.close() }
}
const LATE = { 7: 3 }

// -- Legs 1 and 2 again: the states a component test alone had drawn (D-32) -----------
// Each walk answers what its state needs through the scripted native layer,
// waits for the state's own words, and hands the step to leg 1's measurement
// (and leg 2's, where the configuration has insets) at 200% text.

/** Holds the WebView's own position request until the harness answers it (Android, branch 'A'). */
const HOLD_GEO = `(() => {
  const g = navigator.geolocation
  if (!g) return
  let held = null
  g.getCurrentPosition = ok => { held = ok }
  window.__srGeoHeld = () => held !== null
  window.__srGeoAnswer = () => {
    if (!held) return false
    const ok = held; held = null
    ok({ coords: { latitude: 7.1357, longitude: -31.2468, accuracy: 10, altitude: null, altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now() })
    return true
  }
})()`
/** The same for the web version: the permission reads as not yet asked until the held request is answered. */
const HOLD_GEO_WEB = `(() => {
  const g = navigator.geolocation
  if (!g) return
  let held = null, answered = false
  g.getCurrentPosition = ok => { held = ok }
  const perms = navigator.permissions
  if (perms && perms.query) {
    const real = perms.query.bind(perms)
    perms.query = d => d && d.name === 'geolocation'
      ? Promise.resolve({ state: answered ? 'granted' : 'prompt', name: 'geolocation', onchange: null, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true } })
      : real(d)
  }
  window.__srGeoHeld = () => held !== null
  window.__srGeoAnswer = () => {
    if (!held) return false
    const ok = held; held = null; answered = true
    ok({ coords: { latitude: 7.1357, longitude: -31.2468, accuracy: 10, altitude: null, altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now() })
    return true
  }
})()`
const stepShows = (page, text, timeout = 20_000) =>
  page.waitForFunction(t => (document.querySelector('.sr-setup-step')?.textContent ?? '').includes(t), text, { timeout }).then(() => true, () => false)
async function quiet(page) {
  await page.waitForFunction(() => { const d = document.querySelector('[role="dialog"].sr-setup-panel'); return !!d && d.getAnimations({ subtree: true }).every(a => a.playState !== 'running') })
  await settle(page)
}
/** Presses Back until the heading reads `target`. */
async function backTo(page, target) {
  let h = await heading(page)
  for (let guard = 0; guard < 14 && h !== target; guard++) {
    await page.locator('.sr-setup-back').click()
    h = await arrived(page, h)
  }
  return h === target
}
const stepText = page => page.evaluate(() => document.querySelector('.sr-setup-step')?.textContent ?? '')

/** How each configuration's location answer is held, what it is released with, and the name its waiting state gives the system. */
function waitingShape(cfg) {
  if (cfg.id === 'android') return { page: true, system: COPY.systemAndroid, open: { script: HOLD_GEO, contextOptions: { geolocation: POINT, permissions: ['geolocation'] } } }
  if (cfg.id === 'web') return { page: true, system: COPY.systemBrowser, open: { script: HOLD_GEO_WEB, contextOptions: { geolocation: POINT, permissions: ['geolocation'] } } }
  if (cfg.id === 'iphone') return { cmd: 'plugin:geolocation|request_permissions', answer: { location: 'granted', coarseLocation: 'granted' }, system: COPY.systemIos, open: { native: { location: 'hold' } } }
  return { cmd: 'get_location', answer: { lat: 40.0, lng: -75.0 }, system: cfg.id === 'mac' ? COPY.systemMac : COPY.systemWindows, open: { native: { location: 'hold' } } }
}

/** The web version in both engines, Windows, the iPhone, and Android while its branch reads 'A': the step waiting, the closing step still waiting, the step answered. */
async function locationStatesLeg(cfg, browser, base, pass) {
  const android = cfg.id === 'android'
  const w = waitingShape(cfg)
  const loc = stepName('location')
  for (const viewport of SIZES) {
    const tag = `${cfg.id} ${cfg.engine} ${pass.id} states ${viewport.width}x${viewport.height} 200%`
    const { ctx, page, errors, shape } = await openFlow(browser, base, cfg, {
      viewport, css: pass.css, scale: 2,
      ...w.open,
    })
    try {
      await walkTo(page, loc)
      await pressNamed(page, COPY.allowLocation)
      // The waiting state names the platform and no prompt (amended after QA,
      // 2026-12-06), and its lead is the polite announcement.
      const lead = COPY.waitingLead.replace('${system}', w.system)
      const waiting = await stepShows(page, `${lead} ${COPY.waitingRest}`)
      const announced = await waitRegion(page, STATUS, lead)
      const box = await page.evaluate(() => document.querySelector('.sr-setup-step .sr-setup-status')?.textContent ?? '')
      const held = await page.evaluate(c => c ? window.__srNative.isHeld(c) : window.__srGeoHeld(), w.cmd ?? null)
      check(1, `${tag}: the location step waits while its answer is held, names ${w.system} and no prompt, and announces its lead`,
        waiting && announced && held && box.includes(lead) && !/prompt/i.test(box),
        `waiting words ${waiting}, announced ${announced}, answer held ${held}, box "${box}"`)
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${loc}" waiting`, shape)
      await walkTo(page, COPY.closing)
      const rows = await page.evaluate(t => [...document.querySelectorAll('.sr-setup-step .sr-setup-sum li')].map(li => li.textContent ?? '').filter(x => x.includes(t)), COPY.stillWaiting)
      check(1, `${tag}: the closing step's location row says it is still waiting for an answer, and names no prompt`,
        rows.length === 1 && !/prompt/i.test(rows[0]), JSON.stringify(rows))
      await measureStep(cfg, page, `${tag} "${COPY.closing}" still waiting`, shape)
      await backTo(page, loc)
      await page.evaluate(([c, v]) => c ? window.__srNative.release(c, 'resolve', v) : window.__srGeoAnswer(), [w.cmd ?? null, w.answer ?? null])
      const on = await stepShows(page, cfg.id === 'windows' ? COPY.allowedWindows : COPY.allowed)
      check(1, `${tag}: the allowed state arrives once the held answer is given`, on)
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${loc}" allowed`, shape)
      check(1, `${tag}: no page error`, errors.length === 0, errors.join(' | '))
    } finally { await ctx.close() }
  }
}
const LOC_STATES = cfg => ({ 1: SIZES.length * (4 + 3 * STEP_CHECKS), ...(cfg.insets ? { 2: SIZES.length * 3 * 3 } : {}) })

/** The Mac: a file, a key and the location yes, the iCloud step before and after its yes, the file steps' sync lines, and the closing step. */
async function macStatesLeg(cfg, browser, base, pass) {
  const names = { ebird: stepName('ebird-backup'), ml: stepName('ml-export'), key: stepName('ebird-key'), loc: stepName('location'), ic: stepName('icloud') }
  for (const viewport of SIZES) {
    const tag = `${cfg.id} ${cfg.engine} ${pass.id} states ${viewport.width}x${viewport.height} 200%`
    const { ctx, page, errors, shape } = await openFlow(browser, base, cfg, { viewport, css: pass.css, scale: 2, native: { inICloud: ['ebird', 'ml'] } })
    try {
      await walkTo(page, names.ebird)
      await page.locator('.sr-setup-step input[type="file"]').setInputFiles({ name: 'MyEBirdData.csv', mimeType: 'text/csv', buffer: Buffer.from((await demo()).ebirdCsv) })
      check(1, `${tag}: the imported eBird backup reads as saved`, await waitRegion(page, STATUS, COPY.ebirdSaved))
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${names.ebird}" saved`, shape)
      await walkTo(page, names.key)
      await page.locator('.sr-setup-step .sr-setup-input').fill(KEYS.ebird)
      await (await forwardControl(page, [COPY.saveAndContinue])).click()
      const afterKey = await arrived(page, names.key)
      check(1, `${tag}: saving the key moves to the next step`, afterKey === stepName('openweather-key'), `"${afterKey}"`)
      await walkTo(page, names.loc)
      // With the Mac's read off (decisions.md D-07, D-37) the step cannot tell
      // a Mac that was never asked from one that was, so its ask sentence
      // promises no prompt. With the read on this row has nothing to hold.
      const ask = await page.evaluate(() => [...document.querySelectorAll('.sr-setup-step .sr-setup-item-text')].map(n => n.textContent ?? ''))
      check(1, `${tag}: with the Mac's read off the ask sentence promises no prompt`,
        COPY.macReadOn || (ask.includes(COPY.macAskReadOff) && /^If macOS has not asked you before/.test(COPY.macAskReadOff)), JSON.stringify(ask[0] ?? ''))
      await pressNamed(page, COPY.allowLocation)
      check(1, `${tag}: the Mac's location yes reads as allowed`, await stepShows(page, COPY.allowed))
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${names.loc}" allowed`, shape)
      await walkTo(page, names.ic)
      const before = await stepText(page)
      check(1, `${tag}: the iCloud step names the file and the key this run put here`, before.split(COPY.earlierInSetup).length - 1 === 2, `${before.split(COPY.earlierInSetup).length - 1} sentences`)
      await measureStep(cfg, page, `${tag} "${names.ic}" before the yes`, shape)
      await pressNamed(page, COPY.turnOnICloud)
      check(1, `${tag}: iCloud Sync reads as on after the yes`, await stepShows(page, COPY.icloudOn))
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${names.ic}" on`, shape)
      await backTo(page, names.ml)
      const lineShows = sel => page.waitForFunction(([q, t]) => (document.querySelector(q)?.textContent ?? '').includes(t), [sel, COPY.notDownloaded], { timeout: 60_000 }).then(() => true, () => false)
      const label = await lineShows('.sr-setup-step .sr-setup-file-line')
      check(1, `${tag}: with no file here, the Macaulay step shows the longest sync label in place of the iCloud line`, label && await page.locator('.sr-setup-wayout').count() === 0, `"${await page.locator('.sr-setup-step .sr-setup-file-line').allTextContents()}"`)
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${names.ml}" with its sync state`, shape)
      await backTo(page, names.ebird)
      const line = await lineShows('.sr-setup-step .sr-setup-sync')
      check(1, `${tag}: beside its saved file, the eBird step shows the longest sync label and where the newer copy came from`, line, `"${await page.locator('.sr-setup-step .sr-setup-sync').allTextContents()}"`)
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${names.ebird}" with its sync state`, shape)
      await walkTo(page, COPY.closing)
      const rows = await stepText(page)
      check(1, `${tag}: the closing step carries the arriving file's sync label`, rows.includes(COPY.notDownloaded))
      await measureStep(cfg, page, `${tag} "${COPY.closing}" with rows in place, not in place and arriving`, shape)
      check(1, `${tag}: no page error`, errors.length === 0, errors.join(' | '))
    } finally { await ctx.close() }
  }
}
const MAC_STATES = { 1: SIZES.length * (10 + 7 * STEP_CHECKS) }

/** The iPhone, and the iPad for its system name: the Alerts step with all three needs open, waiting, on, and the closing step. */
async function alertsStatesLeg(cfg, browser, base, pass) {
  const alerts = stepName('alerts')
  const system = cfg.id === 'ipad' ? COPY.systemIpados : COPY.systemIos
  for (const viewport of SIZES) {
    const tag = `${cfg.id} ${cfg.engine} ${pass.id} states ${viewport.width}x${viewport.height} 200%`
    const { ctx, page, errors, shape } = await openFlow(browser, base, cfg, { viewport, css: pass.css, scale: 2, native: { alertsModel: 'fixed', alertsEnable: 'hold' } })
    try {
      await walkTo(page, alerts)
      const needs = await stepText(page)
      const missing = [COPY.needKey, COPY.needBackup, COPY.needPlace].filter(t => !needs.includes(t))
      check(1, `${tag}: the Alerts step lists all three needs as open`, missing.length === 0, missing.length ? `missing: ${missing.join(' | ')}` : '')
      await measureStep(cfg, page, `${tag} "${alerts}" with three needs`, shape)
      await pressNamed(page, COPY.turnOnAlerts)
      // While the notification answer is held, the step waits in the location
      // step's words, naming iOS and no prompt (amended after QA, 2026-12-06):
      // iOS answers without a prompt once notifications have been answered.
      const lead = COPY.waitingLead.replace('${system}', system)
      const waiting = await stepShows(page, `${lead} ${COPY.waitingRest}`)
      const box = await page.evaluate(() => document.querySelector('.sr-setup-step .sr-setup-status')?.textContent ?? '')
      const held = await page.evaluate(() => window.__srNative.isHeld('alerts_set_enabled'))
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${alerts}" waiting`, shape)
      await page.evaluate(() => window.__srNative.release('alerts_set_enabled'))
      const on = await stepShows(page, COPY.alertsOn)
      check(1, `${tag}: while its answer is held the Alerts step waits naming ${system} and no prompt, and reads as on after it`,
        waiting && held && box.includes(lead) && !/prompt/i.test(box) && on,
        `waiting words ${waiting}, answer held ${held}, box "${box}", on ${on}`)
      await quiet(page)
      await measureStep(cfg, page, `${tag} "${alerts}" on`, shape)
      await walkTo(page, COPY.closing)
      await measureStep(cfg, page, `${tag} "${COPY.closing}" with location never asked`, shape)
      check(1, `${tag}: no page error`, errors.length === 0, errors.join(' | '))
    } finally { await ctx.close() }
  }
}
const ALERTS_STATES = { 1: SIZES.length * (3 + 4 * STEP_CHECKS), 2: SIZES.length * 4 * 3 }

/** Settings' Setup sentence where no step asks (the web version on plain HTTP), at each size with 200% text. */
async function settingsSentenceLeg(cfg, browser, base, pass) {
  const { ctx, page, errors } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 }, css: pass.css })
  try {
    await page.locator('.sr-setup-skip').click()
    await setupDialog(page).waitFor({ state: 'detached', timeout: 10_000 })
    await selectTab(page, 'Settings')
    await page.locator('#sr-run-setup-again').waitFor({ state: 'attached', timeout: 20_000 })
    await setScale(page, 2)
    for (const viewport of SIZES) {
      const tag = `${cfg.id} ${cfg.engine} ${pass.id} Settings ${viewport.width}x${viewport.height} 200%`
      await page.setViewportSize(viewport)
      await settle(page)
      const m = await page.evaluate(() => {
        const btn = document.getElementById('sr-run-setup-again')
        const card = btn?.closest('.sr-setup-settings-card')
        const p = card?.querySelector('.sr-setup-settings-text')
        if (!btn || !card || !p) return null
        btn.scrollIntoView({ block: 'center' })
        const vw = document.documentElement.clientWidth
        const box = n => { const r = n.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }
        const range = document.createRange(); range.selectNodeContents(p)
        const ink = [...range.getClientRects()].filter(r => r.width > 0)
        const c = box(card)
        return {
          text: p.textContent ?? '', vw, font: parseFloat(getComputedStyle(p).fontSize), lines: new Set(ink.map(r => Math.round(r.top))).size,
          inkOut: ink.filter(r => r.left < c.left - 0.5 || r.right > c.right + 0.5 || r.left < -0.5 || r.right > vw + 0.5).length,
          clipped: p.scrollWidth > p.clientWidth + 1 || p.scrollHeight > p.clientHeight + 1 || card.scrollWidth > card.clientWidth + 1,
          card: c, button: box(btn), buttonClipped: btn.scrollWidth > btn.clientWidth + 1,
          pageSideways: document.documentElement.scrollWidth - vw,
        }
      })
      check(1, `${tag}: the Setup section's sentence is the one for a version where no step asks`, !!m && m.text === COPY.settingsPlain, m ? `"${m.text}"` : 'no Setup section')
      check(1, `${tag}: the sentence's ink inside its card and the screen, nothing clipped`,
        !!m && m.inkOut === 0 && !m.clipped && m.card.left >= -0.5 && m.card.right <= m.vw + 0.5,
        m ? `${m.lines} lines at ${m.font}px, card ${Math.round(m.card.left)} to ${Math.round(m.card.right)} of ${m.vw}, ${m.inkOut} ink boxes outside, clipped ${m.clipped}, page sideways ${m.pageSideways}` : '')
      check(1, `${tag}: the control that opens setup again is inside the screen with its label whole`,
        !!m && m.button.left >= -0.5 && m.button.right <= m.vw + 0.5 && !m.buttonClipped, m ? `button ${Math.round(m.button.left)} to ${Math.round(m.button.right)} of ${m.vw}` : '')
    }
    check(1, `${cfg.id} ${cfg.engine} ${pass.id} Settings: no page error`, errors.length === 0, errors.join(' | '))
  } finally { await ctx.close() }
}
const SETTINGS_SENTENCE = { 1: SIZES.length * 3 + 1 }

// -- Leg 3 again: Documentation and Search above the flow (FR-18, FR-20, NFR-03) -------

async function layersLeg(cfg, browser, base) {
  const tag = `${cfg.id} ${cfg.engine} layers`
  const { ctx, page, errors } = await openFlow(browser, base, cfg, { viewport: { width: 1280, height: 800 } })
  try {
    const ctl = await controlPage(ctx, base, '/__harness/key')
    await ctl.locator('#a').focus()
    await ctl.keyboard.press('Control+k')
    await ctl.keyboard.press('Escape')
    const keys = await ctl.evaluate(() => window.__keys)
    check(3, `${tag}: the harness's own page receives the Search shortcut and Escape`, keys.includes('k+ctrl') && keys.includes('Escape'), keys.join(', '))
    await ctl.close()
    await page.bringToFront()
    const step = stepName('ebird-backup')
    await walkTo(page, step)
    const flowStill = async () => (await setupDialog(page).isVisible()) && (await heading(page)) === step
    const help = page.locator('[role="dialog"].sr-help-panel')
    await page.locator('.sr-setup-doc').click()
    const helpOpen = await help.waitFor({ state: 'visible', timeout: 15_000 }).then(() => true, () => false)
    const inHelp = await page.waitForFunction(() => !!document.activeElement?.closest?.('.sr-help-panel'), null, { timeout: 10_000 }).then(() => true, () => false)
    check(3, `${tag}: Documentation opens above the flow and takes focus`, helpOpen && inHelp, `open ${helpOpen}, focus inside ${inHelp}`)
    await page.keyboard.press('Escape')
    const helpGone = await help.waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false)
    check(3, `${tag}: one Escape closes Documentation only, the flow still on "${step}"`, helpGone && await flowStill())
    const onOpener = await page.waitForFunction(() => document.activeElement?.classList?.contains('sr-setup-doc') === true, null, { timeout: 10_000 }).then(() => true, () => false)
    check(3, `${tag}: focus is back on the control that opened Documentation`, onOpener, onOpener ? '' : `focus on ${(await page.evaluate(FOCUSED)).what}`)
    await page.keyboard.press('Control+k')
    const search = page.getByRole('combobox', { name: COPY.searchName })
    const searchOpen = await search.waitFor({ state: 'visible', timeout: 15_000 }).then(() => true, () => false)
    const inSearch = await page.waitForFunction(() => document.activeElement?.getAttribute?.('role') === 'combobox', null, { timeout: 10_000 }).then(() => true, () => false)
    check(3, `${tag}: Search opens above the flow and its input takes focus`, searchOpen && inSearch, `open ${searchOpen}, focus in its input ${inSearch}`)
    await page.keyboard.press('Escape')
    const searchGone = await search.waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false)
    check(3, `${tag}: one Escape closes Search only, the flow still on "${step}"`, searchGone && await flowStill())
    const inFlow = await page.waitForFunction(() => { const a = document.activeElement; return !!a && a !== document.body && !!a.closest('[role="dialog"].sr-setup-panel') }, null, { timeout: 10_000 }).then(() => true, () => false)
    check(3, `${tag}: focus is back inside the flow on a live control`, inFlow, `focus on ${(await page.evaluate(FOCUSED)).what}`)
    check(3, `${tag}: no page error`, errors.length === 0, errors.join(' | '))
  } finally { await ctx.close() }
}
const LAYERS = { 3: 8 }

// -- Leg 8: a launch that should not open the flow never draws it (QA-02 to QA-07) -----
// Read in the page: an observer installed before the app's first script
// counts every commit in which the flow's panel is in the document, from then
// until the launch frame has released the page. The first-run row is the
// control: the same observer sees the flow where it belongs.

const WATCH_SETUP = `(() => {
  window.__setupSeen = 0
  new MutationObserver(() => { if (document.querySelector('.sr-setup-panel')) window.__setupSeen++ }).observe(document, { subtree: true, childList: true })
})()`
const BREAK_LAUNCH = `document.addEventListener('DOMContentLoaded', () => { const d = document.createElement('div'); d.className = 'sr-setup-panel'; document.body.appendChild(d); requestAnimationFrame(() => d.remove()) })`

async function launchLeg(cfg, browser, base) {
  const { ebirdCsv } = await demo()
  const CASES = [
    ['nothing saved (the control)', () => {}, true],
    ['the marker', be => { be.settings.welcomeSeen = true }, false],
    ['an eBird key and nothing else', be => { be.keys.ebird = KEYS.ebird }, false],
    ['an eBird backup and nothing else', be => { be.files.ebird = { filename: 'MyEBirdData.csv', uploadedAt: '2026-01-01T00:00:00.000Z' }; be.bodies.ebird = ebirdCsv }, false],
    ['the file-status read answered with an error', be => { be.fail = '/settings/files' }, false],
    ['the key read rejecting', be => { be.abort = '/settings/keys' }, false],
    // Not a check: schema.md's written non-action S-4. The web seam reads an
    // error status from the keys route as no key, so this launch can open the
    // flow; the line records what it did.
    ['the key read answered with an error status (S-4, recorded only)', be => { be.fail = '/settings/keys' }, null],
  ]
  for (const [name, set, opens] of CASES) {
    const tag = `${cfg.id} ${cfg.engine} launch with ${name}`
    const be = makeBackend()
    set(be)
    countContext(browser)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    totals.contexts++
    await installRoutes(ctx, base, be)
    await ctx.addInitScript({ content: WATCH_SETUP + (MODE === 'broken' ? ';\n' + BREAK_LAUNCH : '') })
    const page = await ctx.newPage()
    try {
      await page.goto(base, { waitUntil: 'domcontentloaded' })
      const released = await page.waitForFunction(() => { const r = document.getElementById('root'); return !!r && r.childElementCount > 0 && !r.hasAttribute('inert') }, null, { timeout: 30_000 }).then(() => true, () => false)
      if (opens) await setupDialog(page).waitFor({ state: 'visible', timeout: 20_000 }).catch(() => {})
      if (opens === null) await setupDialog(page).waitFor({ state: 'visible', timeout: 3_000 }).catch(() => {})
      await settle(page)
      const seen = await page.evaluate(() => window.__setupSeen)
      const now = await page.locator('.sr-setup-panel').count()
      const asked = ['/settings/keys', '/settings/files', '/settings/welcomeSeen'].filter(q => be.log.some(e => e.method === 'GET' && e.path === q))
      const detail = `launch released ${released}; ${seen} commits with the flow in the document, ${now} there now; launch reads asked: ${asked.join(', ')}`
      if (opens === null) console.log(`MEASURE ${tag}: the flow ${now === 1 ? 'opened' : 'stayed closed'}; ${detail}`)
      else if (opens) check(8, `${tag}: the observer sees the flow open`, released && seen > 0 && now === 1, detail)
      else check(8, `${tag}: the flow is never in the document, from the first script until the launch has settled`, released && seen === 0 && now === 0 && asked.length === 3, detail)
    } finally { await ctx.close() }
  }
}
const LAUNCH = { 8: 6 }

/** The legs beyond the walks, by configuration: [function, { leg: checks }]. */
function extraLegs(cfg) {
  if (cfg.plain) return []
  if (cfg.id === 'web') return [[tabLeg, { 4: TAB_CHECKS(cfg) }], [fullWalkLeg, FULL_WALK], [refusedGeoLeg, REFUSED], [layersLeg, LAYERS], [launchLeg, LAUNCH]]
  if (cfg.id === 'windows') return [[windowsLocationLeg, WIN_LOCATION]]
  if (cfg.id === 'mac') return [[tabLeg, { 4: TAB_CHECKS(cfg) }], [detourLeg, DETOUR], [lateICloudLeg, LATE], [layersLeg, LAYERS]]
  if (cfg.id === 'iphone') return [[detourLeg, DETOUR]]
  return []
}
/** The states walks, run once in each face: [function, { leg: checks }]. */
function stateLegs(cfg) {
  if (cfg.plain) return [[settingsSentenceLeg, SETTINGS_SENTENCE]]
  if (cfg.id === 'web' || cfg.id === 'windows' || (cfg.id === 'android' && ANDROID_BRANCH === 'A')) return [[locationStatesLeg, LOC_STATES(cfg)]]
  if (cfg.id === 'mac') return [[macStatesLeg, MAC_STATES]]
  if (cfg.id === 'iphone') {
    // The iPad differs from the iPhone in the name its waiting states give the
    // system, read from the sync state's platform; nothing else here is its own.
    const ipad = { ...cfg, id: 'ipad', native: { ...cfg.native, icloudPlatform: 'ipad' } }
    return [[alertsStatesLeg, ALERTS_STATES], [locationStatesLeg, LOC_STATES(cfg)], [alertsStatesLeg, ALERTS_STATES, ipad]]
  }
  return []
}

// -- The run --------------------------------------------------------------------------

const STACK = await fontStack()
console.log(`setup flow (mode: expect-${MODE}); font stack ${STACK.first}, ${STACK.rest}; asked for ${ASK_FIRST ? STACK.first : 'no face'}${process.env.SR_VERIFY_FACE_DIR ? ' (served from SR_VERIFY_FACE_DIR)' : ''}; dialog "${SETUP_DIALOG_NAME}"; Android location branch ${ANDROID_BRANCH}`)
if (slowBanner()) console.log(slowBanner())
const { base, close } = await serveDist(DIST, { fallback: 'index' })
const started = Date.now()
const FIRST = { id: 'first', css: '' }
const FALLBACK = { id: 'fallback', css: `:root { --font-sans: ${STACK.rest} !important; }` }
let passCount = 0
try {
  for (const [engine, type] of [['chromium', chromium], ['webkit', webkit]]) {
    const configs = CONFIGS.filter(c => c.engine === engine && (!ONLY || ONLY.includes(c.id)))
    if (!configs.length) continue
    const browser = await type.launch()
    try {
      await slowCheck(engine, { browser, url: base })
      const probe = await browser.newContext()
      const pp = await probe.newPage()
      await pp.goto(base, { waitUntil: 'domcontentloaded' })
      const has = (await pp.evaluate(FACE_TEST, { sel: 'body', first: STACK.first }))?.available === true
      await probe.close()
      if (!has) console.log(`MEASURE ${engine} face: ${STACK.first} is not available here${ASK_FIRST ? ', though the run was asked for it' : ', and the run was not asked for it'}, so leg 1 measured the fallback only`)
      for (const cfg of configs) {
        const passes = has && FALLBACK_SHIPPED ? [FIRST, FALLBACK] : [FIRST]
        passCount += passes.length
        // Plain HTTP: a host mapped to the loopback address, which no engine
        // treats as a secure context. WebKit has no such mapping, so there the
        // context's routes answer the host from the loopback server.
        const mapped = cfg.plain && engine === 'chromium'
        const b = await type.launch(mapped ? { args: ['--host-resolver-rules=MAP plain.test 127.0.0.1'] } : {})
        try {
          if (mapped) await slowCheck(`${engine} (plain HTTP)`, { browser: b, url: base.replace('127.0.0.1', 'plain.test') })
          for (const pass of passes) {
            const faceChecks = (pass.id === 'first' && ASK_FIRST) || pass.id === 'fallback' ? 1 : 0
            EXPECTED[0] += SIZES.length * (cfg.total * STEP_CHECKS + 4 + faceChecks)
            if (cfg.insets) EXPECTED[1] += SIZES.length * (cfg.total * 3 + 1)
            await layoutLeg(cfg, b, base, pass)
            if (answerable(cfg)) {
              EXPECTED[0] += SIZES.length * (cfg.total * STEP_CHECKS + 5 + faceChecks)
              if (cfg.insets) EXPECTED[1] += SIZES.length * (cfg.total * 3 + 1)
              await layoutLeg(cfg, b, base, pass, { answered: true })
            }
            for (const [fn, counts, variant] of stateLegs(cfg)) {
              for (const [leg, n] of Object.entries(counts)) EXPECTED[leg - 1] += n
              await fn(variant ?? cfg, b, base, pass)
            }
          }
          EXPECTED[2] += 1 + (cfg.total - 1) + 3
          await focusLeg(cfg, b, base)
          EXPECTED[5] += 2
          await sameOriginLeg(cfg, b, base)
          for (const [fn, counts] of extraLegs(cfg)) {
            for (const [leg, n] of Object.entries(counts)) EXPECTED[leg - 1] += n
            await fn(cfg, b, base)
          }
        } finally { await b.close() }
      }
    } finally { await browser.close() }
  }
} finally { await close() }

const seconds = Math.round((Date.now() - started) / 1000)
const active = LEG_NAMES.map((_, i) => EXPECTED[i] > 0)
for (let i = 0; i < LEG_NAMES.length; i++) {
  if (!active[i]) continue
  console.log(`MEASURE leg ${i + 1} (${LEG_NAMES[i]}): ${legMeasured[i]} of ${EXPECTED[i]} declared checks measured, ${legFailures[i]} failed`)
  if (legMeasured[i] !== EXPECTED[i]) failures.push(`leg ${i + 1} measured ${legMeasured[i]} of ${EXPECTED[i]}`)
}
console.log(`MEASURE faces: ${passCount} configuration-face passes`)
console.log(`MEASURE browsers: one per configuration; the most contexts any one opened was ${mostContexts}, of ${CONTEXTS_PER_BROWSER} allowed`)
console.log(`MEASURE requests: ${totals.backend} backend requests answered in the browser over ${totals.contexts} contexts, ${totals.ebirdBacked} of them to eBird-backed routes (answered 404, nothing forwarded); ${totals.refused} to other hosts refused in the browser`)
if (MODE === 'fixed') {
  console.log(`${legMeasured.reduce((a, b) => a + b, 0)} checks in ${seconds} s; ${failures.length ? `FAILED: ${failures.length}` : 'all green'}`)
  process.exit(failures.length ? 1 : 0)
} else {
  const sees = active.every((on, i) => !on || legFailures[i] > 0)
  console.log(`expect-broken: ${LEG_NAMES.map((n, i) => active[i] ? `leg ${i + 1} ${legFailures[i]} of ${legMeasured[i]} failed` : null).filter(Boolean).join(', ')}; ${seconds} s`)
  console.log(failures.length ? `HARNESS CANNOT CERTIFY: ${failures.join('; ')}` : sees ? 'HARNESS DISCRIMINATES' : 'HARNESS IS BLIND: a leg saw no failure with its defect forced')
  process.exit(sees && failures.length === 0 ? 0 : 1)
}
