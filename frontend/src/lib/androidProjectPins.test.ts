/// <reference types="node" />
// THE COMMITTED ANDROID PROJECT KEEPS ITS DELIBERATE EDITS (android-release
// FR-03, QA-03, QA-04, QA-07, QA-23, QA-24, QA-56).
//
// src-tauri/gen/android was generated once by `tauri android init` and then
// edited by hand. A regeneration rewrites every template file, so this guard
// pins each deliberate edit by CONTENT (the release skill's Android section
// names the keep-aside-and-restore procedure; CLAUDE.md's xcodegen rule is its
// iOS twin). It reads the committed files in pure JS with comments stripped
// first, so a commented-out permission or pin can neither satisfy nor fail it,
// and it runs on the Linux CI runner with no Android tooling.
//
// The manifest's permission set is pinned to ANDROID_LOCATION_BRANCH. Branch A
// is in force since first-run-setup-flow (the user's decision of 2026-12-06):
// INTERNET and the two foreground location permissions, never background
// location (QA-96).
//
// What it cannot see: the MERGED manifest of a real build, which adds library
// entries (androidx.core's signature-level DYNAMIC_RECEIVER_NOT_EXPORTED
// permission, and the activity and receiver the linked libraries declare).
// That is read with `aapt2 dump permissions` on the built APK and recorded in
// pipeline/android-release/decisions.md.
import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  REPO, readRepo, stripKotlinComments, kotlinBlock, kotlinStatements, stripXmlComments, xmlTags,
} from '../test/androidProject'
import { ANDROID_LOCATION_BRANCH } from './androidLocation'

const APP = 'src-tauri/gen/android/app'
const RES = `${APP}/src/main/res`
const ID = 'com.dtgibson.snowraven'

const androidConf = JSON.parse(readRepo('src-tauri/tauri.android.conf.json')) as {
  identifier: string
  bundle?: { android?: Record<string, unknown> }
}
const tauriConf = JSON.parse(readRepo('src-tauri/tauri.conf.json')) as { identifier: string }
const gradle = stripKotlinComments(readRepo(`${APP}/build.gradle.kts`))
const manifest = readRepo(`${APP}/src/main/AndroidManifest.xml`)
const mainActivity = stripKotlinComments(readRepo(`${APP}/src/main/java/com/dtgibson/snowraven/MainActivity.kt`))

// ── The pins, as functions over file text, so the guard-the-guard rows below
// drive the SAME code against scratch strings. ─────────────────────────────

function gradlePins(src: string) {
  const android = kotlinBlock(src, 'android')
  const defaultConfig = kotlinBlock(android, 'defaultConfig')
  const debug = kotlinBlock(android, 'getByName("debug")')
  const release = kotlinBlock(android, 'getByName("release")')
  const num = (key: string, scope: string) => {
    const ms = [...scope.matchAll(new RegExp(`\\b${key}\\s*=\\s*(\\d+)`, 'g'))]
    if (ms.length !== 1) throw new Error(`${key}: expected exactly one assignment, found ${ms.length}`)
    return Number(ms[0]![1])
  }
  const str = (key: string, scope: string) => {
    const ms = [...scope.matchAll(new RegExp(`\\b${key}\\s*=\\s*"([^"]*)"`, 'g'))]
    if (ms.length !== 1) throw new Error(`${key}: expected exactly one assignment, found ${ms.length}`)
    return ms[0]![1]
  }
  const cleartext = (scope: string) =>
    [...scope.matchAll(/manifestPlaceholders\["usesCleartextTraffic"\]\s*=\s*"(\w+)"/g)].map(m => m[1])
  return {
    compileSdk: num('compileSdk', android),
    namespace: str('namespace', android),
    applicationId: str('applicationId', defaultConfig),
    minSdk: num('minSdk', defaultConfig),
    targetSdk: num('targetSdk', defaultConfig),
    cleartextDefault: cleartext(defaultConfig),
    cleartextDebug: cleartext(debug),
    cleartextRelease: cleartext(release),
    cleartextAll: cleartext(src),
  }
}

function permissions(xml: string): string[] {
  return xmlTags(xml, 'uses-permission').map(a => a['android:name']!).sort()
}

describe('the application id and the desktop identifier (FR-04, QA-04)', () => {
  it('tauri.android.conf.json sets com.dtgibson.snowraven; tauri.conf.json stays com.snowraven', () => {
    expect(androidConf.identifier).toBe(ID)
    expect(tauriConf.identifier).toBe('com.snowraven')
  })

  it('the Gradle namespace, the applicationId and the MainActivity package all carry it', () => {
    const g = gradlePins(gradle)
    expect(g.namespace).toBe(ID)
    expect(g.applicationId).toBe(ID)
    expect(mainActivity).toMatch(/^\s*package com\.dtgibson\.snowraven\s*$/m)
  })
})

describe('API levels (FR-07, QA-07)', () => {
  // minSdk 26 (Android 8.0), the user's decision of 2026-10-03: the locked Tauri
  // runtime's Jackson crashes at launch on API 24 and 25 (decisions.md, BLOCKER).
  it('minSdk 26 in both the overlay and Gradle; targetSdk and compileSdk 36', () => {
    expect(androidConf.bundle?.android?.minSdkVersion).toBe(26)
    const g = gradlePins(gradle)
    expect(g.minSdk).toBe(26)
    expect(g.targetSdk).toBe(36)
    expect(g.compileSdk).toBe(36)
  })

  it('the target level carries the date it was read, in the one place it is recorded', () => {
    const raw = readRepo(`${APP}/build.gradle.kts`)
    expect(raw).toMatch(/targetSdk 36 \(Android 16\), read 2026-10-03/)
    // revised FR-07: the comment names no store
    const comment = raw.slice(raw.indexOf('// targetSdk 36'), raw.indexOf('targetSdk = 36'))
    expect(comment).not.toMatch(/Google|Play/)
  })

  it('the overlay sets no versionCode and no auto-increment (FR-05)', () => {
    const a = androidConf.bundle?.android ?? {}
    expect(a.versionCode).toBeUndefined()
    expect(a.autoIncrementVersionCode).not.toBe(true)
  })
})

describe('cleartext and signing (FR-24, NFR-05, NFR-07)', () => {
  it('cleartext is "false" in defaultConfig, "true" only for debug, and the manifest reads the placeholder', () => {
    const g = gradlePins(gradle)
    expect(g.cleartextDefault).toEqual(['false'])
    expect(g.cleartextDebug).toEqual(['true'])
    expect(g.cleartextRelease).toEqual([])
    expect(g.cleartextAll).toEqual(['false', 'true'])
    const app = xmlTags(manifest, 'application')
    expect(app).toHaveLength(1)
    expect(app[0]!['android:usesCleartextTraffic']).toBe('${usesCleartextTraffic}')
  })

  it('the release signing block reads a properties file outside the repo and writes no password', () => {
    expect(gradle).toContain('System.getenv("SNOWRAVEN_ANDROID_KEYSTORE_PROPERTIES")')
    expect(gradle).toContain('rootProject.file("keystore.properties")')
    expect(gradle).toMatch(/storePassword\s*=\s*keystoreProperties\.getProperty\("storePassword"\)/)
    expect(gradle).toMatch(/keyPassword\s*=\s*keystoreProperties\.getProperty\("keyPassword"\)/)
    expect(gradle).not.toMatch(/(store|key)Password\s*=\s*"/)
    // The block exists only when the file does, so CI builds unsigned.
    expect(gradle).toMatch(/if \(keystoreProperties\.getProperty\("storeFile"\) != null\)/)
    expect(gradle).toContain('signingConfigs.findByName("release")?.let { signingConfig = it }')
    const ignore = readRepo('src-tauri/gen/android/.gitignore').split('\n').map(l => l.trim())
    expect(ignore).toContain('keystore.properties')
    expect(ignore).toContain('key.properties')
  })

  it('the per-build tauri.properties (the version source) is gitignored, never committed', () => {
    const ignore = readRepo(`${APP}/.gitignore`).split('\n').map(l => l.trim())
    expect(ignore).toContain('/tauri.properties')
  })
})

/** The permission set each location branch requires (schema 3.4). */
function expectedPermissions(branch: 'A' | 'B'): string[] {
  return branch === 'A'
    ? ['android.permission.ACCESS_COARSE_LOCATION', 'android.permission.ACCESS_FINE_LOCATION', 'android.permission.INTERNET']
    : ['android.permission.INTERNET']
}

describe('the manifest (FR-24, NFR-05, QA-24, QA-56)', () => {
  it('declares exactly the permission set of the location branch in force (branch A: INTERNET and the two foreground location permissions)', () => {
    expect(permissions(manifest)).toEqual(expectedPermissions(ANDROID_LOCATION_BRANCH))
  })

  it('one Activity, MainActivity, single-task, the launcher entry; no Android TV leanback', () => {
    const acts = xmlTags(manifest, 'activity')
    expect(acts).toHaveLength(1)
    expect(acts[0]!['android:name']).toBe('.MainActivity')
    expect(acts[0]!['android:launchMode']).toBe('singleTask')
    const cats = xmlTags(manifest, 'category').map(a => a['android:name'])
    expect(cats).toEqual(['android.intent.category.LAUNCHER'])
    expect(stripXmlComments(manifest)).not.toMatch(/leanback/i)
  })

  it('keeps the platform-default backup behavior (OQ-09): no backup attributes', () => {
    const app = xmlTags(manifest, 'application')[0]!
    for (const attr of ['android:allowBackup', 'android:fullBackupContent', 'android:dataExtractionRules']) {
      expect(app[attr], attr).toBeUndefined()
    }
  })

  it('the launcher icon is the committed adaptive icon', () => {
    expect(xmlTags(manifest, 'application')[0]!['android:icon']).toBe('@mipmap/ic_launcher')
  })

  // QA-52, NFR-01: Android System WebView's Safe Browsing is on by default and
  // checks the page's URLs with Google. The opt-out is application-level
  // meta-data, so it must sit directly in <application>: inside the activity or
  // the provider the WebView never reads it.
  it('turns off the WebView\'s Safe Browsing with application-level meta-data', () => {
    expect(appLevelMetaData(manifest)).toContainEqual({
      'android:name': 'android.webkit.WebView.EnableSafeBrowsing',
      'android:value': 'false',
    })
  })

  // Security M3: the documented application-level opt-out from the WebView's
  // per-app usage statistics upload, beside the Safe Browsing one and read by
  // the WebView from the same place.
  it('opts the app out of the WebView\'s usage statistics with application-level meta-data', () => {
    expect(appLevelMetaData(manifest)).toContainEqual({
      'android:name': 'android.webkit.WebView.MetricsOptOut',
      'android:value': 'true',
    })
  })

  // Security M2: appcompat merges AndroidX's startup provider in, and its emoji2
  // initializer asks Play services' font provider for a font at every launch
  // (measured in pipeline/android-release/measurements/emoji-initializer/).
  // The committed manifest removes that one initializer from the merged
  // manifest through the manifest merger's tools:node="remove", which needs the
  // tools namespace and the provider declared with tools:node="merge" under the
  // same authority; the lifecycle and profile-installer initializers stay.
  it('removes the emoji2 initializer from the merged startup provider (FR-02 keep list)', () => {
    expect(startupProviderRemovals(manifest)).toEqual(['androidx.emoji2.text.EmojiCompatInitializer'])
    expect(xmlTags(manifest, 'manifest')[0]!['xmlns:tools']).toBe('http://schemas.android.com/tools')
  })
})

/** The tools:node="remove" meta-data names inside the androidx.startup provider
 *  element, which must itself be declared tools:node="merge" with the
 *  ${applicationId}.androidx-startup authority (else the merger adds a second
 *  provider rather than editing the library's). Throws when the provider is
 *  absent or mis-declared, so a regeneration that drops it goes red. */
function startupProviderRemovals(xml: string): string[] {
  const src = stripXmlComments(xml)
  const blocks = [...src.matchAll(/<provider\b([^>]*)>([\s\S]*?)<\/provider>/g)]
    .filter(m => /android:name="androidx\.startup\.InitializationProvider"/.test(m[1]!))
  if (blocks.length !== 1) throw new Error(`manifest: expected one androidx.startup provider, found ${blocks.length}`)
  const attrs = xmlTags(`<provider${blocks[0]![1]}>`, 'provider')[0]!
  if (attrs['tools:node'] !== 'merge') throw new Error('manifest: the startup provider must carry tools:node="merge"')
  if (attrs['android:authorities'] !== '${applicationId}.androidx-startup') throw new Error('manifest: the startup provider authority is not ${applicationId}.androidx-startup')
  return xmlTags(blocks[0]![2]!, 'meta-data')
    .filter(a => a['tools:node'] === 'remove')
    .map(a => a['android:name']!)
    .sort()
}

function appLevelMetaData(xml: string): Array<Record<string, string>> {
  const body = stripXmlComments(xml).match(/<application\b[^>]*>([\s\S]*)<\/application>/)?.[1]
  if (body === undefined) throw new Error('manifest: no <application> element')
  return xmlTags(body.replace(/<(activity|provider)\b[\s\S]*?<\/\1>/g, ''), 'meta-data')
}

describe('the launch state (FR-31, FR-32, design-spec section 1)', () => {
  const style = (rel: string) => {
    const items: Record<string, string> = {}
    for (const m of stripXmlComments(readRepo(rel)).matchAll(/<item name="([^"]+)">([^<]*)<\/item>/g)) items[m[1]!] = m[2]!.trim()
    return items
  }

  // Both bars are named explicitly (QA-31): left to the MaterialComponents
  // parent, the API 26 launch frames drew its purple status bar and a black
  // navigation bar before edge-to-edge applied.
  it('API 26 to 30, light and dark alike: the green layer-list, green bars, windowLightStatusBar off', () => {
    for (const dir of ['values', 'values-night']) {
      expect(style(`${RES}/${dir}/themes.xml`), dir).toEqual({
        'android:windowBackground': '@drawable/sr_launch_background',
        'android:windowLightStatusBar': 'false',
        'android:statusBarColor': '@color/ic_launcher_background',
        'android:navigationBarColor': '@color/ic_launcher_background',
      })
    }
  })

  it('API 31 and later, light and dark alike: the platform splash on the green, green bars', () => {
    for (const dir of ['values-v31', 'values-night-v31']) {
      expect(style(`${RES}/${dir}/themes.xml`), dir).toEqual({
        'android:windowBackground': '@color/ic_launcher_background',
        'android:windowLightStatusBar': 'false',
        'android:statusBarColor': '@color/ic_launcher_background',
        'android:navigationBarColor': '@color/ic_launcher_background',
        'android:windowSplashScreenBackground': '@color/ic_launcher_background',
        'android:windowSplashScreenAnimatedIcon': '@mipmap/ic_launcher_foreground',
      })
    }
  })

  it('no template color survives in the launch resources: colors.xml defines none, the launcher green is #2D8653', () => {
    expect(xmlTags(readRepo(`${RES}/values/colors.xml`), 'color')).toEqual([])
    expect(stripXmlComments(readRepo(`${RES}/values/ic_launcher_background.xml`)))
      .toMatch(/<color name="ic_launcher_background">#2D8653<\/color>/)
  })

  it('the layer-list centers the 108dp foreground on the launcher green', () => {
    const items = xmlTags(readRepo(`${RES}/drawable/sr_launch_background.xml`), 'item')
    expect(items).toEqual([
      { 'android:drawable': '@color/ic_launcher_background' },
      { 'android:width': '108dp', 'android:height': '108dp', 'android:gravity': 'center', 'android:drawable': '@mipmap/ic_launcher_foreground' },
    ])
  })
})

describe('MainActivity.kt: the native half of the inset and theme contracts (design-spec 2 and 4)', () => {
  const css = readRepo('frontend/src/globals.css')
  const theme = readRepo('frontend/src/lib/theme.ts')

  it('installs the three hooks in onWebViewCreate, after edge-to-edge', () => {
    expect(mainActivity).toMatch(/enableEdgeToEdge\(\)\s*\n\s*super\.onCreate/)
    const hook = kotlinBlock(mainActivity, 'override fun onWebViewCreate(webView: WebView)')
    expect(kotlinStatements(hook)).toEqual(['installInsets(webView)', 'installThemeChannel(webView)', 'installLocationPrompt(webView)'])
  })

  // The token rows below cannot see a registration that is present but never
  // reached: an early `return` at the top of installInsets compiles and leaves
  // the listener dead (QA-03 residual). So each install method's statements are
  // pinned: installInsets is the registration and nothing else, and
  // installThemeChannel returns early only on the feature check.
  it('both registrations are reached: no statement runs before the inset listener, only the feature check before the theme listener', () => {
    const insets = kotlinStatements(kotlinBlock(mainActivity, 'private fun installInsets(webView: WebView)'))
    expect(insets).toHaveLength(1)
    expect(insets[0]).toMatch(/^ViewCompat\.setOnApplyWindowInsetsListener\(webView\) \{/)
    const channel = kotlinStatements(kotlinBlock(mainActivity, 'private fun installThemeChannel(webView: WebView)'))
    expect(channel).toHaveLength(2)
    expect(channel[0]).toBe('if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return')
    expect(channel[1]).toMatch(/^WebViewCompat\.addWebMessageListener\(/)
  })

  // The direct form of the row above (QA retry 1, part C): between each
  // method's opening brace and the registration call it exists to reach, no
  // `return` token at all, whatever the statement shape. onWebViewCreate's
  // registration calls are the two install calls; installThemeChannel's one
  // permitted return is the feature check, so its scan starts after that line.
  it('no return stands between an opening brace and the registration it reaches', () => {
    const before = (block: string, call: RegExp) => {
      const at = block.search(call)
      expect(at, `${call} is in the block`).toBeGreaterThanOrEqual(0)
      return block.slice(0, at)
    }
    const hook = kotlinBlock(mainActivity, 'override fun onWebViewCreate(webView: WebView)')
    expect(before(hook, /installInsets\(webView\)/)).not.toMatch(/\breturn\b/)
    expect(before(hook, /installThemeChannel\(webView\)/)).not.toMatch(/\breturn\b/)
    expect(before(hook, /installLocationPrompt\(webView\)/)).not.toMatch(/\breturn\b/)
    const prompt = kotlinBlock(mainActivity, 'private fun installLocationPrompt(webView: WebView)')
    expect(before(prompt, /webView\.webChromeClient = LocationPromptClient\(wry, locationPrompt\)/)).not.toMatch(/\breturn\b/)
    const insets = kotlinBlock(mainActivity, 'private fun installInsets(webView: WebView)')
    expect(before(insets, /ViewCompat\.setOnApplyWindowInsetsListener\(webView\)/)).not.toMatch(/\breturn\b/)
    const channel = kotlinBlock(mainActivity, 'private fun installThemeChannel(webView: WebView)')
    const featureCheck = 'if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return'
    expect(channel).toContain(featureCheck)
    const afterCheck = channel.slice(channel.indexOf(featureCheck) + featureCheck.length)
    expect(before(afterCheck, /WebViewCompat\.addWebMessageListener\(/)).not.toMatch(/\breturn\b/)
  })

  it('sets exactly the four inset properties the stylesheet reads, and the keyboard class it reads', () => {
    const set = [...mainActivity.matchAll(/setProperty\('(--sr-inset-[a-z]+)'/g)].map(m => m[1]).sort()
    const read = [...new Set([...css.matchAll(/var\((--sr-inset-[a-z]+)/g)].map(m => m[1]))].sort()
    expect(set).toEqual(['--sr-inset-bottom', '--sr-inset-left', '--sr-inset-right', '--sr-inset-top'])
    expect(read).toEqual(set)
    expect(mainActivity).toContain("r.classList.toggle('sr-ime-open',")
    expect(css).toContain('.sr-android-app.sr-ime-open .sr-navbar')
    // insets from system bars and the cutout; the keyboard handled natively
    expect(mainActivity).toMatch(/WindowInsetsCompat\.Type\.systemBars\(\) or WindowInsetsCompat\.Type\.displayCutout\(\)/)
    expect(mainActivity).toContain('WindowInsetsCompat.Type.ime()')
  })

  it('the theme channel: the name theme.ts posts to, the app origin only, light or dark only, main frame only', () => {
    // APP_ORIGIN's value is held to the config in the location rows below.
    expect(mainActivity).toMatch(/addWebMessageListener\(\s*webView,\s*"srAndroid",\s*setOf\(APP_ORIGIN\)/)
    expect(theme).toContain('window.srAndroid?.postMessage(effective)')
    expect(mainActivity).toContain('if (!isMainFrame) return')
    expect(mainActivity).toContain('if (theme != "light" && theme != "dark") return')
    expect(mainActivity).toContain('WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)')
  })
})

// ── The location question, answered once per press (first-run-setup-flow QA-99) ──
// Android's permission prompt is an activity, so asking pauses MainActivity,
// and WryActivity pauses the WebView with it; Chromium drops the page's pending
// location request while the page is hidden and asks again when it is visible.
// wry 0.55.1's handler answered each repeat by asking Android again, and one
// refusal looped until Android killed the app. MainActivity puts a client in
// front of wry's that hands every WebChromeClient call to wry's client except
// the location question, which LocationPrompt answers. These rows pin that
// shape; the behavior itself was measured on the emulator (decisions.md,
// QA-99), and a change to these classes owes that measurement again.

// Every public method of android.webkit.WebChromeClient at compileSdk 36, as
// name and parameter count, read with `javap` from the SDK's android.jar. A
// compileSdk that adds a method owes it here and in ForwardingChromeClient.
const WEB_CHROME_CLIENT_METHODS = [
  'getDefaultVideoPoster/0', 'getVideoLoadingProgressView/0', 'getVisitedHistory/1', 'onCloseWindow/1',
  'onConsoleMessage/1', 'onConsoleMessage/3', 'onCreateWindow/4', 'onExceededDatabaseQuota/6',
  'onGeolocationPermissionsHidePrompt/0', 'onGeolocationPermissionsShowPrompt/2', 'onHideCustomView/0',
  'onJsAlert/4', 'onJsBeforeUnload/4', 'onJsConfirm/4', 'onJsPrompt/5', 'onJsTimeout/0',
  'onPermissionRequest/1', 'onPermissionRequestCanceled/1', 'onProgressChanged/2', 'onReceivedIcon/2',
  'onReceivedTitle/2', 'onReceivedTouchIconUrl/3', 'onRequestFocus/1', 'onShowCustomView/2', 'onShowCustomView/3',
  'onShowFileChooser/3',
].sort()

const FORWARDING_HEADER = 'private open class ForwardingChromeClient(protected val inner: WebChromeClient) : WebChromeClient()'

/** Each override of a class body as name/arity, its parameter names and its expression body. */
function overrides(body: string): Array<{ key: string; name: string; params: string[]; expr: string }> {
  const out: Array<{ key: string; name: string; params: string[]; expr: string }> = []
  const re = /override fun (\w+)\(([^)]*)\)[^={]*(=|\{)/g
  const starts = [...body.matchAll(re)]
  starts.forEach((m, i) => {
    const params = m[2]!.trim() === '' ? [] : m[2]!.split(',').map(p => p.trim().split(':')[0]!.trim())
    const end = i + 1 < starts.length ? starts[i + 1]!.index : body.length
    out.push({ key: `${m[1]}/${params.length}`, name: m[1]!, params, expr: body.slice(m.index + m[0].length, end).trim().replace(/\s+/g, ' ') })
  })
  return out
}

/** Every way ForwardingChromeClient fails to hand each WebChromeClient method to `inner` unchanged. */
function forwardingProblems(src: string): string[] {
  const out: string[] = []
  const body = kotlinBlock(src, FORWARDING_HEADER)
  const found = overrides(body)
  const keys = found.map(o => o.key).sort()
  for (const k of WEB_CHROME_CLIENT_METHODS) if (!keys.includes(k)) out.push(`${k} is not overridden`)
  for (const k of keys) if (!WEB_CHROME_CLIENT_METHODS.includes(k)) out.push(`${k} is not a WebChromeClient method`)
  for (const o of found) {
    const getter = /^get(DefaultVideoPoster|VideoLoadingProgressView)$/.exec(o.name)
    const want = getter ? `inner.${getter[1]![0]!.toLowerCase()}${getter[1]!.slice(1)}` : `inner.${o.name}(${o.params.join(', ')})`
    if (o.expr !== want) out.push(`${o.key} does "${o.expr}", not "${want}"`)
  }
  return out
}

/** The branches of LocationPrompt.show, in order, as their conditions. */
function showBranches(src: string): string[] {
  const prompt = kotlinBlock(src, 'private class LocationPrompt(private val activity: Activity, private val ask: () -> Unit)')
  const show = kotlinBlock(prompt, 'fun show(origin: String, callback: GeolocationPermissions.Callback)').replace(/\s+/g, ' ').trim()
  return [...show.matchAll(/(?:^|\} )(if|else if|else) ?(\((?:[^()]|\([^()]*\)|\((?:[^()]|\([^()]*\))*\))*\))? ?\{/g)].map(m => `${m[1]}${m[2] ? ' ' + m[2] : ''}`)
}

/** The app-origin test the location client applies, whitespace-normalized. */
function originCheck(src: string): string {
  return kotlinBlock(src, 'private fun isAppOrigin(origin: String): Boolean').replace(/\s+/g, ' ').trim()
}

/** The bodies of LocationPrompt.show's branches, in order, each as its statements. */
function showBodies(src: string): string[][] {
  const prompt = kotlinBlock(src, 'private class LocationPrompt(private val activity: Activity, private val ask: () -> Unit)')
  const show = kotlinBlock(prompt, 'fun show(origin: String, callback: GeolocationPermissions.Callback)')
  const out: string[][] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < show.length; i += 1) {
    if (show[i] === '{' && depth++ === 0) start = i + 1
    else if (show[i] === '}' && --depth === 0) out.push(kotlinStatements(show.slice(start, i)))
  }
  return out
}

describe('MainActivity.kt: the location question answered once per press (first-run-setup-flow QA-99)', () => {
  it('ForwardingChromeClient hands every WebChromeClient method of compileSdk 36 to wry\'s client unchanged', () => {
    expect(forwardingProblems(mainActivity)).toEqual([])
    expect(gradlePins(gradle).compileSdk).toBe(36)
  })

  it('LocationPromptClient takes only the location question, and gives it to LocationPrompt', () => {
    const client = kotlinBlock(mainActivity, 'private class LocationPromptClient(wry: WebChromeClient, private val prompt: LocationPrompt) : ForwardingChromeClient(wry)')
    const found = overrides(client)
    expect(found.map(o => o.key)).toEqual(['onGeolocationPermissionsShowPrompt/2'])
    expect(found[0]!.expr).toBe('if (origin == null || callback == null) return if (isAppOrigin(origin)) prompt.show(origin, callback) else callback.invoke(origin, false, false) }')
  })

  it('only the app\'s own origin reaches LocationPrompt, and that origin follows the config (D-44)', () => {
    // Tauri serves the Android app at http://tauri.localhost, or https with
    // useHttpsScheme on the window lib.rs builds; the Android overlay sets nothing.
    const conf = JSON.parse(readRepo('src-tauri/tauri.conf.json')) as { app: { windows: Array<{ useHttpsScheme?: boolean }> } }
    const scheme = conf.app.windows[0]!.useHttpsScheme === true ? 'https' : 'http'
    expect(JSON.stringify(androidConf)).not.toMatch(/useHttpsScheme|use-https-scheme/)
    expect(mainActivity).toContain(`private const val APP_ORIGIN = "${scheme}://tauri.localhost"`)
    // parsed, and scheme, host and port compared exactly (security F1): never a
    // prefix or a substring, and nothing beyond an origin admitted
    expect(mainActivity).toContain('private val APP_ORIGIN_URI: Uri = Uri.parse(APP_ORIGIN)')
    expect(originCheck(mainActivity)).toBe(
      'val asked = Uri.parse(origin) return asked.scheme == APP_ORIGIN_URI.scheme && asked.host == APP_ORIGIN_URI.host && asked.port == APP_ORIGIN_URI.port && ' +
      'asked.userInfo == null && (asked.path.isNullOrEmpty() || asked.path == "/") && asked.query == null && asked.fragment == null',
    )
  })

  it('no answer given to the WebView is retained, so every decision stays in this file (security F2)', () => {
    const answers = [...mainActivity.matchAll(/callback\.invoke\(([^)]*)\)/g)].map(m => m[1]!.replace(/\s+/g, ' '))
    expect(answers).toHaveLength(4)
    expect(answers.filter(a => !a.endsWith(', false'))).toEqual([])
  })

  it('the install was read against the wry that Cargo.lock resolves (security F3)', () => {
    const wry = [...readRepo('src-tauri/Cargo.lock').matchAll(/\[\[package\]\]\nname = "wry"\nversion = "([^"]+)"/g)].map(m => m[1])
    const raw = readRepo(`${APP}/src/main/java/com/dtgibson/snowraven/MainActivity.kt`)
    const named = /\/\/ wry (\d+\.\d+\.\d+) sets its own WebChromeClient after this hook returns/.exec(raw)?.[1]
    expect(wry).toHaveLength(1)
    expect(wry[0], `wry is ${wry[0]} in Cargo.lock and ${named} in MainActivity.kt's install comment. The location client goes in front of wry's only while wry sets its WebChromeClient before the posted install runs, and if it does not, wry's own handler answers with no error. Re-read the install order in the new wry's main_pipe.rs, re-run the emulator refusal and approximate paths from the setup flow's location step and the Map Explorer's button (release skill, Android section), then move the version in that comment.`).toBe(named)
  })

  it('the client goes in front of wry\'s after wry sets it, once, and Android is asked through a launcher registered in onCreate', () => {
    const install = kotlinStatements(kotlinBlock(mainActivity, 'private fun installLocationPrompt(webView: WebView)'))
    expect(install).toEqual(['webView.post { webView.webChromeClient?.let { wry -> if (wry !is LocationPromptClient) webView.webChromeClient = LocationPromptClient(wry, locationPrompt) } }'])
    const create = kotlinStatements(kotlinBlock(mainActivity, 'override fun onCreate(savedInstanceState: Bundle?)'))
    expect(create).toEqual([
      'enableEdgeToEdge()',
      'super.onCreate(savedInstanceState)',
      'locationAsk = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { locationPrompt.answered() }',
    ])
    expect(mainActivity).toContain('private val locationPrompt = LocationPrompt(this) { locationAsk.launch(LOCATION_PERMISSIONS) }')
    expect(mainActivity).toContain('private val LOCATION_PERMISSIONS = arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION)')
    expect(kotlinStatements(kotlinBlock(mainActivity, 'override fun onResume()'))).toEqual(['super.onResume()', 'locationPrompt.resumed()'])
  })

  it('LocationPrompt: granted first (the approximate permission is enough), then a request in flight, then a refusal waiting, and Android asked only last', () => {
    expect(showBranches(mainActivity)).toEqual([
      'if (granted())',
      'else if (asking)',
      'else if (refusalWaiting && (resumedAfterAnswer < 0 || SystemClock.uptimeMillis() - resumedAfterAnswer <= REASK_WINDOW_MS))',
      'else',
    ])
    const prompt = kotlinBlock(mainActivity, 'private class LocationPrompt(private val activity: Activity, private val ask: () -> Unit)')
    expect([...prompt.matchAll(/\bask\(\)/g)]).toHaveLength(1)
    // What each branch tells the page (test-report attempt 2, finding 7): a grant
    // is never retained by the WebView, a waiting refusal is a no, and only the
    // last branch asks Android.
    expect(showBodies(mainActivity)).toEqual([
      ['callback.invoke(origin, true, false)'],
      ['waiting.add(origin to callback)'],
      ['refusalWaiting = false', 'callback.invoke(origin, false, false)'],
      ['refusalWaiting = false', 'asking = true', 'waiting.add(origin to callback)', 'ask()'],
    ])
    expect(prompt.replace(/\s+/g, ' ')).toContain('ContextCompat.checkSelfPermission(activity, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED')
    expect(kotlinStatements(kotlinBlock(prompt, 'fun answered()'))).toEqual([
      'asking = false',
      'val allow = granted()',
      'for ((origin, callback) in waiting) callback.invoke(origin, allow, false)',
      'waiting.clear()',
      'refusalWaiting = !allow',
      'resumedAfterAnswer = -1L',
    ])
    // The window starts at the first resume after a refusal, and a later resume does not restart it.
    expect(kotlinStatements(kotlinBlock(prompt, 'fun resumed()'))).toEqual(['if (refusalWaiting && resumedAfterAnswer < 0) resumedAfterAnswer = SystemClock.uptimeMillis()'])
    const windowMs = Number(/private const val REASK_WINDOW_MS = ([\d_]+)L/.exec(mainActivity)?.[1]?.replace(/_/g, ''))
    expect(windowMs).toBeGreaterThanOrEqual(100)
    expect(windowMs).toBeLessThanOrEqual(5_000)
  })

  it('guard-the-guard: a dropped, an added or a changed forward is caught, and so is Android asked before the in-flight check', () => {
    const dropped = mainActivity.replace(/\n\s*override fun onShowFileChooser\([^)]*\): Boolean =\s*\n\s*inner\.onShowFileChooser\([^)]*\)/, '')
    expect(dropped).not.toBe(mainActivity)
    expect(forwardingProblems(dropped)).toEqual(['onShowFileChooser/3 is not overridden'])
    const changed = mainActivity.replace('= inner.onConsoleMessage(consoleMessage)', '= true')
    expect(changed).not.toBe(mainActivity)
    expect(forwardingProblems(changed)).toEqual(['onConsoleMessage/1 does "true", not "inner.onConsoleMessage(consoleMessage)"'])
    const added = mainActivity.replace('  override fun onHideCustomView() = inner.onHideCustomView()', '  override fun onHideCustomView() = inner.onHideCustomView()\n  override fun onSomethingNew(view: WebView?) = inner.onHideCustomView()')
    expect(forwardingProblems(added)).toEqual(['onSomethingNew/1 is not a WebChromeClient method', 'onSomethingNew/1 does "inner.onHideCustomView()", not "inner.onSomethingNew(view)"'])
    const swapped = mainActivity.replace('    } else if (asking) {', '    } else if (true) {\n      ask()\n    } else if (asking) {')
    expect(swapped).not.toBe(mainActivity)
    expect(showBranches(swapped)).not.toEqual(showBranches(mainActivity))
    // a prefix test in place of the parsed comparison (security F1)
    const prefix = mainActivity.replace(/(private fun isAppOrigin\(origin: String\): Boolean \{)[\s\S]*?\n\}/, '$1\n  return origin.startsWith(APP_ORIGIN)\n}')
    expect(prefix).not.toBe(mainActivity)
    expect(originCheck(prefix)).toBe('return origin.startsWith(APP_ORIGIN)')
  })
})

describe('capabilities (FR-23, NFR-05, QA-23)', () => {
  const cap = (name: string) => JSON.parse(readRepo(`src-tauri/capabilities/${name}.json`)) as {
    platforms?: string[]; windows: string[]; permissions: unknown[]
  }

  it('mobile.json applies to iOS and Android and grants only the dialog; desktop.json names no mobile platform', () => {
    expect(cap('mobile').platforms).toEqual(['iOS', 'android'])
    expect(cap('mobile').permissions).toEqual(['dialog:allow-open'])
    expect(cap('desktop').platforms).not.toContain('android')
    expect(cap('desktop').platforms).not.toContain('iOS')
  })

  it('ios.json alone carries the three geolocation grants, for iOS only (schema 4.3), plus the four monitor denies', () => {
    expect(cap('ios').platforms).toEqual(['iOS'])
    // The denies are duo-welcome-and-audit-fixes' (iosMonitorLookups.test.ts says why).
    expect(cap('ios').permissions).toEqual([
      'geolocation:allow-check-permissions', 'geolocation:allow-request-permissions', 'geolocation:allow-get-current-position',
      'core:window:deny-current-monitor', 'core:window:deny-available-monitors',
      'core:window:deny-primary-monitor', 'core:window:deny-monitor-from-point',
    ])
    expect(geolocationGrantsOffIos(cap('mobile'))).toEqual([])
  })

  it('all four stay scoped to the one main window', () => {
    for (const c of ['default', 'desktop', 'mobile', 'ios']) expect(cap(c).windows, c).toEqual(['main'])
  })

  it('the default file scope is unchanged: the five fs grants on $APPLOCALDATA/** only', () => {
    const fs = cap('default').permissions.filter(
      (p): p is { identifier: string; allow: unknown } => typeof p === 'object' && p !== null && String((p as { identifier: string }).identifier).startsWith('fs:'),
    )
    expect(fs).toEqual(
      ['fs:allow-read-text-file', 'fs:allow-write-text-file', 'fs:allow-mkdir', 'fs:allow-exists', 'fs:allow-remove'].map(identifier => ({
        identifier, allow: [{ path: '$APPLOCALDATA/**' }],
      })),
    )
  })

  it('the WebView\'s own data folders stay denied under that scope (GHSA-9g54-6x48-9vpw), the two denies fs:default carries', () => {
    // The app grants $APPLOCALDATA/** without fs:default, so these two are its
    // only hold on Windows' EBWebView folder and Linux's webview stores. Before
    // tauri-plugin-fs 2.5.2 the two denies carried no scope (the plugin's file
    // put their paths outside each permission), so they denied nothing: a
    // downgrade fails silently, every write still working, which is why the
    // floor is held here (the plugin's 2.5.2 changelog; security review I-2).
    const named = cap('default').permissions.filter((p): p is string => typeof p === 'string' && p.startsWith('fs:'))
    expect(named).toEqual(['fs:deny-webview-data-windows', 'fs:deny-webview-data-linux'])
    const lock = readRepo('src-tauri/Cargo.lock')
    const fsVersion = /\nname = "tauri-plugin-fs"\nversion = "(\d+)\.(\d+)\.(\d+)"/.exec(lock)
    expect(fsVersion, 'tauri-plugin-fs in Cargo.lock').not.toBeNull()
    const [maj, min, pat] = fsVersion!.slice(1).map(Number)
    expect(maj > 2 || (maj === 2 && (min > 5 || (min === 5 && pat >= 2))), `tauri-plugin-fs ${maj}.${min}.${pat}`).toBe(true)
  })
})

/** Geolocation grants in a capability that is not iOS-only (must be none). */
function geolocationGrantsOffIos(c: { platforms?: string[]; permissions: unknown[] }): unknown[] {
  if (c.platforms && c.platforms.length === 1 && c.platforms[0] === 'iOS') return []
  return c.permissions.filter(p => String(typeof p === 'string' ? p : (p as { identifier: string }).identifier).startsWith('geolocation:'))
}

describe('nothing from Google in the Android build: the geolocation plugin is iOS-only (FR-54, schema 4.1)', () => {
  const cargo = readRepo('src-tauri/Cargo.toml').split('\n').filter(l => !/^\s*#/.test(l)).join('\n')
  const libRs = readRepo('src-tauri/src/lib.rs').replace(/\/\/[^\n]*/g, '')

  it('Cargo.toml names tauri-plugin-geolocation only inside the cfg(target_os = "ios") block', () => {
    const blocks = cargo.split(/^(?=\[)/m)
    const holders = blocks.filter(b => /^tauri-plugin-geolocation\s*=/m.test(b)).map(b => b.split('\n')[0])
    expect(holders).toEqual([`[target.'cfg(target_os = "ios")'.dependencies]`])
  })

  it('lib.rs registers the geolocation plugin only under #[cfg(target_os = "ios")]', () => {
    const inits = [...libRs.matchAll(/tauri_plugin_geolocation::init\(\)/g)]
    expect(inits).toHaveLength(1)
    const before = libRs.slice(0, inits[0]!.index)
    const lastCfg = before.lastIndexOf('#[cfg(')
    expect(before.slice(lastCfg, before.indexOf(']', lastCfg) + 1)).toBe('#[cfg(target_os = "ios")]')
    // and the cfg(mobile) chain carries the dialog alone
    expect(libRs).toMatch(/#\[cfg\(mobile\)\]\s*let builder = builder\.plugin\(tauri_plugin_dialog::init\(\)\);/)
  })
})

describe('the Gradle build has no wrapper jar and runs cargo tauri (schema 3.8, 6.0, FR-61)', () => {
  const env = Object.fromEntries(
    readRepo('scripts/android/toolchain.env').split('\n').filter(l => /^[A-Z_]+=/.test(l)).map(l => {
      const i = l.indexOf('=')
      return [l.slice(0, i), l.slice(i + 1).replace(/\s+#.*$/, '').replace(/^"|"$/g, '').trim()]
    }),
  )

  it('BuildTask.kt calls `cargo tauri android android-studio-script`, never npm', () => {
    const task = stripKotlinComments(readRepo('src-tauri/gen/android/buildSrc/src/main/java/com/dtgibson/snowraven/kotlin/BuildTask.kt'))
    expect(task).toContain('val executable = """cargo""";')
    expect(task).toContain('val args = listOf("tauri", "android", "android-studio-script");')
    expect(task).not.toContain('"""npm"""')
  })

  it('gradlew is the four-line shim; the wrapper jar and gradlew.bat are absent and ignored', () => {
    expect(readRepo('src-tauri/gen/android/gradlew')).toBe(
      '#!/bin/sh\n'
      + "# Not Gradle's wrapper. SnowRaven commits no wrapper jar (android-release schema 3.8, FR-61):\n"
      + '# Gradle 8.14.3 is pinned in gradle/wrapper/gradle-wrapper.properties, and CI, the release\n'
      + "# machine and F-Droid's build server each put that Gradle on PATH as `gradle`.\n"
      + 'cd "$(dirname "$0")" && exec gradle "$@"\n',
    )
    expect(existsSync(resolve(REPO, 'src-tauri/gen/android/gradle/wrapper/gradle-wrapper.jar'))).toBe(false)
    expect(existsSync(resolve(REPO, 'src-tauri/gen/android/gradlew.bat'))).toBe(false)
    const ignore = readRepo('src-tauri/gen/android/.gitignore').split('\n').map(l => l.trim())
    expect(ignore).toEqual(expect.arrayContaining(['gradle/wrapper/gradle-wrapper.jar', 'gradlew.bat']))
  })

  it('gradle-wrapper.properties pins the same Gradle as toolchain.env', () => {
    const props = readRepo('src-tauri/gen/android/gradle/wrapper/gradle-wrapper.properties')
    expect(props).toContain(`distributionUrl=https\\://services.gradle.org/distributions/gradle-${env.GRADLE_VERSION}-bin.zip`)
    expect(env.GRADLE_VERSION).toBe('8.14.3')
  })

  it('toolchain.env names the tauri-cli version the npm lockfile carries', () => {
    const lock = JSON.parse(readRepo('package-lock.json')) as { packages: Record<string, { version?: string }> }
    expect(lock.packages['node_modules/@tauri-apps/cli']?.version).toBe(env.TAURI_CLI_VERSION)
  })
})

describe('the CI build (FR-34, QA-34, NFR-07)', () => {
  // YAML comments stripped line by line before scanning, so the workflow's own
  // explanation of what it does not hold cannot satisfy or fail a row.
  const wf = readRepo('.github/workflows/android-build.yml')
    .split('\n')
    .filter(l => !/^\s*#/.test(l))
    .join('\n')

  // The v1.0.53 tag run failed here: under the runner's bash -e -o pipefail, `yes | sdkmanager --licenses`
  // exits 141 once sdkmanager stops reading, because `yes` dies of SIGPIPE. Its status must be dropped.
  it('accepts the SDK licenses with a pipeline that survives pipefail (yes dies of SIGPIPE)', () => {
    expect(wf).toContain('{ yes || true; } | "$SDKMANAGER" --licenses > /dev/null')
    expect(wf).not.toMatch(/^\s*yes \|/m)
  })

  it('runs on the version tag and by hand, read-only, referencing no secret', () => {
    expect(wf).toMatch(/on:\s*\n\s+push:\s*\n\s+tags: \['v\*'\]\s*\n\s+workflow_dispatch:/)
    expect(wf).toMatch(/^permissions:\s*\n\s+contents: read\s*$/m)
    expect(wf).not.toMatch(/secrets\./)
  })

  it('builds the frontend, then runs the one build script, unsigned, and fails if a keystore is present', () => {
    expect(wf).toContain('run: npm --prefix frontend ci && npm --prefix frontend run build')
    expect(wf).toContain('sh scripts/android/build-apk.sh')
    expect(wf).toContain('test -z "${SNOWRAVEN_ANDROID_KEYSTORE_PROPERTIES:-}"')
    expect(wf).toContain('test ! -e src-tauri/gen/android/keystore.properties')
    expect(wf).not.toMatch(/--aab|\.aab/)
  })

  it('takes its pins from toolchain.env, builds tauri-cli from crates.io and puts the pinned Gradle on PATH', () => {
    expect(wf).toContain('. scripts/android/toolchain.env')
    expect(wf).toContain('toolchain: ${{ env.RUST_TOOLCHAIN }}')
    expect(wf).toContain('tool: tauri-cli@${{ env.TAURI_CLI_VERSION }}')
    expect(wf).toContain('gradle-version: ${{ env.GRADLE_VERSION }}')
    expect(wf).toContain('"ndk;$NDK_VERSION"')
  })

  it('build-apk.sh is the cargo tauri universal APK build for the three targets, with no AAB', () => {
    const sh = readRepo('scripts/android/build-apk.sh').split('\n').filter(l => !/^\s*#/.test(l)).join('\n')
    expect(sh).toContain("cargo tauri android build --ci --apk --target aarch64 armv7 x86_64 \\\n  --config '{\"build\":{\"beforeBuildCommand\":null}}'")
    expect(sh).not.toMatch(/--aab/)
    expect(sh).toContain('test "$(ls "$OUT"/*.apk | wc -l)" -eq 1')
  })

  it('collects exactly one universal APK under the name the release skill states', () => {
    expect(wf).toContain('[ "${#APKS[@]}" -eq 1 ]')
    expect(wf).toContain('dist-android/SnowRaven_${VERSION}_android_universal_unsigned.apk')
    expect(wf).toMatch(/name: android-build\s*\n\s+path: dist-android\/\*\s*\n\s+if-no-files-found: error/)
  })

  // Security L3, every action pinned to a full commit SHA: held for this file
  // and every other workflow by workflowActionPins.test.ts.

  it('pins the NDK the local toolchain uses', () => {
    expect(readRepo('scripts/android/toolchain.env')).toContain('NDK_VERSION=27.2.12479018')
    expect(readRepo('pipeline/android-release/toolchain.md')).toContain('ndk;27.2.12479018')
  })
})

// THE RELEASE MAC'S SCRIPTS (schema 6.2, FR-35, FR-36, FR-38, QA-35, QA-36).
// What is pinned is what no dry run on a key-less CI runner can show: no code
// path creates a keystore (the keytool command exists only inside the printed
// user step), no password is passed on a command line, nothing creates or
// overwrites a GitHub release, and the attach waits on the device check. Shell
// comments and the user-step heredoc are stripped before the code is scanned.
const USER_STEP = /<<'USER_STEP'\n([\s\S]*?)\nUSER_STEP\n/
function shellCode(text: string): string {
  return text.replace(new RegExp(USER_STEP.source, 'g'), '\n').split('\n').filter(l => !/^\s*#/.test(l)).join('\n')
}
function createsKeystore(text: string): boolean { return /genkeypair|genkey\b/.test(shellCode(text)) }

describe('the release Mac\'s preflight, sign and attach scripts (schema 6.2)', () => {
  const NAMES = ['preflight.sh', 'sign.sh', 'attach.sh']
  const lib = readRepo('scripts/android/release-lib.sh')
  const scripts = Object.fromEntries(NAMES.map(n => [n, readRepo(`scripts/android/${n}`)]))
  const allCode = [lib, ...Object.values(scripts)].map(shellCode).join('\n')

  it('are bash scripts that source the one helper file', () => {
    for (const n of NAMES) {
      expect(scripts[n].split('\n')[0], n).toBe('#!/usr/bin/env bash')
      expect(shellCode(scripts[n]), n).toContain('. "$(dirname "$0")/release-lib.sh"')
    }
  })

  it('never create a keystore: the keytool command is the printed user step, the skill\'s command exactly', () => {
    expect(allCode.length).toBeGreaterThan(2000)
    for (const t of [lib, ...Object.values(scripts)]) expect(createsKeystore(t)).toBe(false)
    const step = lib.match(USER_STEP)?.[1] ?? ''
    const cmd = 'keytool -genkeypair -v -storetype PKCS12 -keystore ~/.tauri/snowraven-android.p12 -alias snowraven -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=SnowRaven, O=Dave Gibson"'
    expect(step).toContain(cmd)
    expect(readRepo('.claude/skills/snowraven-release/SKILL.md')).toContain(cmd)
  })

  it('hand passwords over by file, never on a command line', () => {
    expect(shellCode(scripts['sign.sh'])).toContain('--ks-pass "file:$KS_PASS_FILE" --key-pass "file:$KEY_PASS_FILE"')
    expect(shellCode(scripts['preflight.sh'])).toContain('-storepass:file "$KS_PASS_FILE"')
    expect(allCode).not.toMatch(/pass:\$|pass:"|-storepass "|-storepass \$|--ks-pass pass/)
  })

  it('attach uploads to an existing release only after the device check, and never creates or overwrites one', () => {
    const attach = shellCode(scripts['attach.sh'])
    expect(attach).toContain('case "${ANDROID_DEVICE_CHECK:-}" in')
    expect(attach.indexOf('case "${ANDROID_DEVICE_CHECK:-}" in')).toBeLessThan(attach.indexOf('gh release upload'))
    expect(attach).toContain('gh release upload "$TAG" "$APK" --repo "$SR_REPO"')
    expect(allCode).not.toMatch(/gh release create|--clobber/)
  })

  it('pin the CI run to the tag\'s commit and use the asset names the workflow and the skill state', () => {
    expect(shellCode(scripts['preflight.sh'])).toContain('--workflow android-build.yml --status success --commit "$TAG_SHA"')
    expect(lib).toContain('SR_UNSIGNED_NAME="SnowRaven_${VERSION}_android_universal_unsigned.apk"')
    expect(lib).toContain('SR_SIGNED_NAME="SnowRaven_${VERSION}_android_universal.apk"')
  })

  // Security L2: the first published signer becomes the permanent install-over
  // identity, so the APK's signer is bound to the configured keystore's OWN
  // certificate on every run (keytool reads it), not only to a value recorded at
  // the previous release; the checked-file digest is required, not a warning;
  // and no script writes an APK under a fixed shared /tmp path.
  it('bind the signer to the keystore certificate in sign and attach, on every run', () => {
    const lib = shellCode(readRepo('scripts/android/release-lib.sh'))
    expect(lib).toMatch(/^sr_keystore_cert_sha256\(\) \{/m)
    expect(lib).toContain('keytool -list -v -storetype PKCS12 -keystore "$KS_FILE" -storepass:file "$KS_PASS_FILE" -alias "$KS_ALIAS"')
    for (const n of ['sign.sh', 'attach.sh']) {
      const code = shellCode(scripts[n])
      expect(code, n).toContain('sr_keystore_cert_sha256 || sr_die')
      expect(code, n).toMatch(/\[ "\$SIGNER_SHA256" = "\$KS_CERT_SHA256" \] \\\n\s+\|\| sr_die/)
    }
    // attach reads the keystore BEFORE the DN deny-list and the upload
    const attach = shellCode(scripts['attach.sh'])
    expect(attach.indexOf('"$KS_CERT_SHA256"')).toBeLessThan(attach.indexOf('case "$SIGNER_DN" in'))
    expect(attach.indexOf('"$KS_CERT_SHA256"')).toBeLessThan(attach.indexOf('gh release upload'))
  })

  it('attach requires the checked file\'s digest and an explicit input path; nothing uses a fixed /tmp work directory', () => {
    const attach = shellCode(scripts['attach.sh'])
    expect(attach).toContain('[ -n "${ANDROID_CHECKED_SHA256:-}" ] \\\n  || sr_die')
    expect(attach).not.toMatch(/warning: ANDROID_CHECKED_SHA256 not set/)
    expect(attach).toContain('[ -n "$APK" ] || sr_die "usage:')
    expect(allCode).not.toMatch(/SR_WORK_DIR|\/tmp\/snowraven/)
    expect(allCode).toMatch(/^sr_work_dir\(\) \{/m)
    expect(allCode).toContain('mktemp -d "${TMPDIR:-/tmp}/sr-android-$1.XXXXXX"')
    expect(shellCode(scripts['preflight.sh'])).toContain('DL="$(sr_work_dir ci)"')
    expect(shellCode(scripts['sign.sh'])).toContain('OUT="$(sr_work_dir signed)/$SR_SIGNED_NAME"')
  })

  it('guard the guard: a keytool call outside the user step is caught, the same text inside it is not', () => {
    const inStep = 'cat <<\'USER_STEP\'\n  keytool -genkeypair -alias x\nUSER_STEP\n'
    expect(createsKeystore(inStep)).toBe(false)
    expect(createsKeystore(`${inStep}keytool -genkeypair -alias x\n`)).toBe(true)
    expect(createsKeystore('# keytool -genkeypair in a comment\n')).toBe(false)
  })
})

// GUARD THE GUARD: the same pin functions, driven against scratch strings in
// the shapes the defect would return in.
describe('the pins reject the shapes a regeneration or a slip would produce', () => {
  it('a minSdk of 24 is read as 24 (and so fails the pin above)', () => {
    expect(gradlePins(gradle.replace(/minSdk = 26/, 'minSdk = 24')).minSdk).toBe(24)
  })

  it('a second minSdk assignment fails closed rather than picking one', () => {
    expect(() => gradlePins(gradle.replace(/minSdk = 26/, 'minSdk = 26\n        minSdk = 28'))).toThrow(/exactly one/)
  })

  it('a missing defaultConfig block fails closed', () => {
    expect(() => gradlePins(gradle.replace('defaultConfig {', 'defaultConfigX {'))).toThrow()
  })

  it('a commented-out permission is not counted; an extra real one is', () => {
    const commented = manifest.replace('<application', '<!-- <uses-permission android:name="android.permission.CAMERA" /> -->\n    <application')
    expect(permissions(commented)).toEqual(permissions(manifest))
    const extra = manifest.replace('<application', '<uses-permission android:name="android.permission.CAMERA" />\n    <application')
    expect(permissions(extra)).toContain('android.permission.CAMERA')
  })

  it('a // comment holding a pin cannot satisfy it (the stripper removes it, strings survive)', () => {
    expect(stripKotlinComments('// targetSdk = 36\nval u = "https://x"')).toBe('\nval u = "https://x"')
    expect(stripKotlinComments('/* a /* nested */ b */c')).toBe('c')
    expect(() => stripKotlinComments('val s = "open')).toThrow()
  })

  it('a mobile.json carrying a geolocation grant is seen; the iOS-only file is exempt', () => {
    expect(geolocationGrantsOffIos({ platforms: ['iOS', 'android'], permissions: ['dialog:allow-open', 'geolocation:allow-get-current-position'] })).toHaveLength(1)
    expect(geolocationGrantsOffIos({ platforms: ['iOS'], permissions: ['geolocation:allow-get-current-position'] })).toEqual([])
  })

  it('the branch-A permission set differs from branch B, so a manifest left on the wrong set goes red', () => {
    expect(expectedPermissions('A')).not.toEqual(expectedPermissions('B'))
  })

  it('QA-96: on fixtures, A without the two, B with them, and a background permission are each not the set', () => {
    const LOCATION_TAG = /\s*<uses-permission android:name="android\.permission\.ACCESS_(?:COARSE|FINE)_LOCATION" \/>/g
    const bShape = manifest.replace(LOCATION_TAG, '')
    const aShape = bShape.replace('<application', '<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n    <application')
    // The two shapes are built from the committed manifest, whichever it holds.
    expect(permissions(aShape)).toEqual(expectedPermissions('A'))
    expect(permissions(bShape)).toEqual(expectedPermissions('B'))
    // Branch A with the two absent, and branch B with them present, are each red.
    expect(permissions(bShape)).not.toEqual(expectedPermissions('A'))
    expect(permissions(aShape)).not.toEqual(expectedPermissions('B'))
    // A background location permission is in neither set.
    const background = aShape.replace('<application', '<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />\n    <application')
    expect(permissions(background)).toContain('android.permission.ACCESS_BACKGROUND_LOCATION')
    expect(permissions(background)).not.toEqual(expectedPermissions('A'))
    expect(permissions(background)).not.toEqual(expectedPermissions('B'))
  })

  it('the startup-provider pin fails closed on a manifest without the removal (the HEAD shape before M2)', () => {
    const without = manifest.replace(/\n\s*<!-- AndroidX's startup provider[\s\S]*?<\/provider>\n/, '\n')
    expect(without).not.toContain('androidx.startup.InitializationProvider')
    expect(() => startupProviderRemovals(without)).toThrow(/expected one androidx\.startup provider/)
    // the removal attribute dropped: the provider is there, nothing is removed
    const kept = manifest.replace('tools:node="remove"', '')
    expect(startupProviderRemovals(kept)).toEqual([])
    // the provider declared without merge would ADD a second provider, not edit the library's
    const added = manifest.replace('tools:node="merge"', '')
    expect(() => startupProviderRemovals(added)).toThrow(/tools:node="merge"/)
    // a meta-data inside a provider is not application-level meta-data
    expect(appLevelMetaData(manifest).map(a => a['android:name'])).not.toContain('androidx.emoji2.text.EmojiCompatInitializer')
  })

  it('a manifest with two activities is seen as two', () => {
    const two = manifest.replace('</application>', '<activity android:name=".Second" android:exported="false" />\n    </application>')
    expect(xmlTags(two, 'activity')).toHaveLength(2)
  })
})
