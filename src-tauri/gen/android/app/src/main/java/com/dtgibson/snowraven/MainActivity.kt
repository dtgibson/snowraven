package com.dtgibson.snowraven

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.os.Message
import android.os.SystemClock
import android.view.View
import android.webkit.ConsoleMessage
import android.webkit.GeolocationPermissions
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebStorage
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.util.Locale

// SnowRaven's one hand-edited Kotlin file (android-release, design-spec
// sections 2 and 4). Everything here is plumbing for the shipped frontend, not
// a feature: it tells the page where the system bars are and keeps the
// keyboard off a focused field, it lets the page say which theme it has
// painted so the bar glyphs contrast with it, and it answers the page's
// location question once per press (first-run-setup-flow QA-99; the classes
// at the end of this file). A regeneration of the Android project overwrites
// this file; restore it by content (the release skill's Android section,
// "Regenerating the Android project").
class MainActivity : TauriActivity() {
  // The last inset script, re-sent when the page announces it is live (its
  // first theme report), because a script evaluated before the document exists
  // is lost.
  private var lastInsetsScript: String? = null

  // Android's location permission request, registered in onCreate because an
  // activity result launcher must be registered before the activity starts.
  private lateinit var locationAsk: ActivityResultLauncher<Array<String>>
  private val locationPrompt = LocationPrompt(this) { locationAsk.launch(LOCATION_PERMISSIONS) }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    locationAsk = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { locationPrompt.answered() }
  }

  override fun onResume() {
    super.onResume()
    locationPrompt.resumed()
  }

  // wry calls this from setWebView, before the first page load, so all three
  // registrations exist when the document starts.
  override fun onWebViewCreate(webView: WebView) {
    installInsets(webView)
    installThemeChannel(webView)
    installLocationPrompt(webView)
  }

  // wry 0.58.2 sets its own WebChromeClient after this hook returns, in the same
  // main thread task (main_pipe.rs: setWebView, then setWebChromeClient), so the
  // posted step runs once wry's client is in place. It puts LocationPromptClient
  // in front of that client: the page's location question goes to
  // locationPrompt, and every other call goes to wry's client. If a wry upgrade
  // moved that order, the step would find no client and wry's own handler would
  // answer, with no error; androidProjectPins.test.ts holds the version named
  // here to Cargo.lock's, and a change owes the re-check it names.
  private fun installLocationPrompt(webView: WebView) {
    webView.post {
      webView.webChromeClient?.let { wry ->
        if (wry !is LocationPromptClient) webView.webChromeClient = LocationPromptClient(wry, locationPrompt)
      }
    }
  }

  // System bars and display cutout reach the page as four CSS custom
  // properties in CSS px (--sr-inset-top/right/bottom/left), read only by the
  // `.sr-android-app` rules in globals.css; the Android WebView reports 0 for
  // env(safe-area-inset-*) below Chromium 140. The keyboard is different: it
  // is an occluder, so it pads the webview's host natively, the viewport
  // shrinks, and Chromium scrolls the focused field into view on its own.
  // `sr-ime-open` on <html> lets the phone bar slide out while it is up.
  // Returning CONSUMED keeps the WebView from applying the insets itself.
  private fun installInsets(webView: WebView) {
    ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
      val bars = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
      )
      val imeBottom = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
      val imeOpen = insets.isVisible(WindowInsetsCompat.Type.ime()) && imeBottom > 0

      (view.parent as? View)?.let { host ->
        val pad = if (imeOpen) imeBottom else 0
        if (host.paddingBottom != pad) {
          host.setPadding(host.paddingLeft, host.paddingTop, host.paddingRight, pad)
        }
      }

      // With the keyboard up the webview ends at the keyboard's top edge, so
      // nothing of the navigation bar lies under it.
      val bottom = if (imeOpen) 0 else bars.bottom
      val density = resources.displayMetrics.density
      fun px(v: Int) = String.format(Locale.US, "%.2fpx", v / density)
      val script = "(function(){var r=document.documentElement;if(!r)return;var s=r.style;" +
        "s.setProperty('--sr-inset-top','${px(bars.top)}');" +
        "s.setProperty('--sr-inset-right','${px(bars.right)}');" +
        "s.setProperty('--sr-inset-bottom','${px(bottom)}');" +
        "s.setProperty('--sr-inset-left','${px(bars.left)}');" +
        "r.classList.toggle('sr-ime-open',$imeOpen);})();"
      lastInsetsScript = script
      webView.evaluateJavascript(script, null)
      WindowInsetsCompat.CONSUMED
    }
  }

  // The status and navigation bar glyphs follow the theme the page PAINTED
  // (decisions.md, decided at the Stage 4 review): dark glyphs over the light
  // in-app theme, light over dark. The page sends exactly "light" or "dark"
  // from applyTheme() (lib/theme.ts, reportPaintedTheme). The origin allowlist
  // (APP_ORIGIN) is the whole trust argument: only the app's own document can
  // post here, and anything but those two strings from the main frame is ignored.
  // Both setters take effect on every supported version (the floor is API 26,
  // where navigation bar glyph appearance arrived).
  private fun installThemeChannel(webView: WebView) {
    if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
    WebViewCompat.addWebMessageListener(
      webView,
      "srAndroid",
      setOf(APP_ORIGIN),
      object : WebViewCompat.WebMessageListener {
        override fun onPostMessage(
          view: WebView,
          message: WebMessageCompat,
          sourceOrigin: Uri,
          isMainFrame: Boolean,
          replyProxy: JavaScriptReplyProxy,
        ) {
          if (!isMainFrame) return
          val theme = message.data
          if (theme != "light" && theme != "dark") return
          val controller = WindowCompat.getInsetsController(window, window.decorView)
          controller.isAppearanceLightStatusBars = theme == "light"
          controller.isAppearanceLightNavigationBars = theme == "light"
          lastInsetsScript?.let { view.evaluateJavascript(it, null) }
        }
      },
    )
  }
}

// The app's own origin in the Android WebView. Tauri serves the app on Android
// at http://tauri.localhost, and at https://tauri.localhost only when the
// window sets useHttpsScheme, which tauri.conf.json does not (tauri 2.13,
// manager/mod.rs, tauri_protocol_url). A `tauri android dev` build loads the
// dev server instead, so there the theme channel is ignored and every location
// question is refused.
private const val APP_ORIGIN = "http://tauri.localhost"

// The app's origin, parsed once. A location question's origin is the app's own
// exactly when its scheme, host and port equal these (the default port is -1
// on both), and nothing beyond an origin is present: no user, no path but "/",
// no query and no fragment. Chromium names the origin with a trailing slash
// (seen in the device log on the API 36 emulator, WebView 133). Never a prefix
// or substring test: http://tauri.localhost.example.org begins with the app's.
private val APP_ORIGIN_URI: Uri = Uri.parse(APP_ORIGIN)

private fun isAppOrigin(origin: String): Boolean {
  val asked = Uri.parse(origin)
  return asked.scheme == APP_ORIGIN_URI.scheme && asked.host == APP_ORIGIN_URI.host && asked.port == APP_ORIGIN_URI.port &&
    asked.userInfo == null && (asked.path.isNullOrEmpty() || asked.path == "/") && asked.query == null && asked.fragment == null
}

// Both location permissions, asked together: Android 12 and later then offer
// precise or approximate in one prompt, and earlier versions grant both or neither.
private val LOCATION_PERMISSIONS = arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION)

// How long after the activity resumes Chromium's repeat question can be taken
// for the one that follows an answer. Measured on the API 36 emulator with
// WebView 133: the question came 2 to 10 ms after the resume, 46 times in 46
// (pipeline/first-run-setup-flow/decisions.md, QA-99). Past this, a refusal is
// no longer waiting, and the next question asks Android again.
private const val REASK_WINDOW_MS = 1_000L

// The page's location question, answered once per press (first-run-setup-flow
// QA-99). Android's permission prompt is an activity, so asking pauses this
// one, and WryActivity pauses the WebView with it, which the page sees as
// hidden. Chromium drops the page's pending location request while the page is
// hidden and asks again the moment it is visible, so an answer given to the
// first question reaches no one. wry's own handler, measured at 0.55.1,
// answered each repeat by asking Android again, which paused the page again:
// one refusal, or an approximate grant, looped until Android killed the app.
// Here a repeat that
// follows an answer gets that answer, Android is asked only when no request is
// in flight and no refusal is waiting, and an approximate grant is a grant.
private class LocationPrompt(private val activity: Activity, private val ask: () -> Unit) {
  private val waiting = mutableListOf<Pair<String, GeolocationPermissions.Callback>>()
  private var asking = false
  private var refusalWaiting = false
  private var resumedAfterAnswer = -1L

  // The approximate permission is held whenever the precise one is, so it alone says granted.
  private fun granted(): Boolean =
    ContextCompat.checkSelfPermission(activity, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

  fun show(origin: String, callback: GeolocationPermissions.Callback) {
    if (granted()) {
      callback.invoke(origin, true, false)
    } else if (asking) {
      waiting.add(origin to callback)
    } else if (refusalWaiting && (resumedAfterAnswer < 0 || SystemClock.uptimeMillis() - resumedAfterAnswer <= REASK_WINDOW_MS)) {
      refusalWaiting = false
      callback.invoke(origin, false, false)
    } else {
      refusalWaiting = false
      asking = true
      waiting.add(origin to callback)
      ask()
    }
  }

  fun answered() {
    asking = false
    val allow = granted()
    for ((origin, callback) in waiting) callback.invoke(origin, allow, false)
    waiting.clear()
    refusalWaiting = !allow
    resumedAfterAnswer = -1L
  }

  fun resumed() {
    if (refusalWaiting && resumedAfterAnswer < 0) resumedAfterAnswer = SystemClock.uptimeMillis()
  }
}

// Every WebChromeClient method of API 36, passed to wry's client unchanged, so
// wry keeps its file chooser, its full-screen and JavaScript dialog handling,
// its console log, its page title and its camera and microphone requests.
@Suppress("DEPRECATION", "OVERRIDE_DEPRECATION")
private open class ForwardingChromeClient(protected val inner: WebChromeClient) : WebChromeClient() {
  override fun getDefaultVideoPoster(): Bitmap? = inner.defaultVideoPoster
  override fun getVideoLoadingProgressView(): View? = inner.videoLoadingProgressView
  override fun getVisitedHistory(callback: ValueCallback<Array<String>>?) = inner.getVisitedHistory(callback)
  override fun onCloseWindow(window: WebView?) = inner.onCloseWindow(window)
  override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean = inner.onConsoleMessage(consoleMessage)
  override fun onConsoleMessage(message: String?, lineNumber: Int, sourceID: String?) = inner.onConsoleMessage(message, lineNumber, sourceID)
  override fun onCreateWindow(view: WebView?, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message?): Boolean =
    inner.onCreateWindow(view, isDialog, isUserGesture, resultMsg)
  override fun onExceededDatabaseQuota(url: String?, databaseIdentifier: String?, quota: Long, estimatedDatabaseSize: Long, totalQuota: Long, quotaUpdater: WebStorage.QuotaUpdater?) =
    inner.onExceededDatabaseQuota(url, databaseIdentifier, quota, estimatedDatabaseSize, totalQuota, quotaUpdater)
  override fun onGeolocationPermissionsHidePrompt() = inner.onGeolocationPermissionsHidePrompt()
  override fun onGeolocationPermissionsShowPrompt(origin: String?, callback: GeolocationPermissions.Callback?) =
    inner.onGeolocationPermissionsShowPrompt(origin, callback)
  override fun onHideCustomView() = inner.onHideCustomView()
  override fun onJsAlert(view: WebView?, url: String?, message: String?, result: JsResult?): Boolean = inner.onJsAlert(view, url, message, result)
  override fun onJsBeforeUnload(view: WebView?, url: String?, message: String?, result: JsResult?): Boolean = inner.onJsBeforeUnload(view, url, message, result)
  override fun onJsConfirm(view: WebView?, url: String?, message: String?, result: JsResult?): Boolean = inner.onJsConfirm(view, url, message, result)
  override fun onJsPrompt(view: WebView?, url: String?, message: String?, defaultValue: String?, result: JsPromptResult?): Boolean =
    inner.onJsPrompt(view, url, message, defaultValue, result)
  override fun onJsTimeout(): Boolean = inner.onJsTimeout()
  override fun onPermissionRequest(request: PermissionRequest?) = inner.onPermissionRequest(request)
  override fun onPermissionRequestCanceled(request: PermissionRequest?) = inner.onPermissionRequestCanceled(request)
  override fun onProgressChanged(view: WebView?, newProgress: Int) = inner.onProgressChanged(view, newProgress)
  override fun onReceivedIcon(view: WebView?, icon: Bitmap?) = inner.onReceivedIcon(view, icon)
  override fun onReceivedTitle(view: WebView?, title: String?) = inner.onReceivedTitle(view, title)
  override fun onReceivedTouchIconUrl(view: WebView?, url: String?, precomposed: Boolean) = inner.onReceivedTouchIconUrl(view, url, precomposed)
  override fun onRequestFocus(view: WebView?) = inner.onRequestFocus(view)
  override fun onShowCustomView(view: View?, callback: CustomViewCallback?) = inner.onShowCustomView(view, callback)
  override fun onShowCustomView(view: View?, requestedOrientation: Int, callback: CustomViewCallback?) =
    inner.onShowCustomView(view, requestedOrientation, callback)
  override fun onShowFileChooser(webView: WebView?, filePathCallback: ValueCallback<Array<Uri>>?, fileChooserParams: FileChooserParams?): Boolean =
    inner.onShowFileChooser(webView, filePathCallback, fileChooserParams)
}

// wry's client with the location question taken by LocationPrompt; the
// Hide call and everything else still reach wry's client. Only the app's own
// document is answered by LocationPrompt: a question from any other origin is
// refused here, and Android is never asked for it (first-run-setup-flow D-44).
private class LocationPromptClient(wry: WebChromeClient, private val prompt: LocationPrompt) : ForwardingChromeClient(wry) {
  override fun onGeolocationPermissionsShowPrompt(origin: String?, callback: GeolocationPermissions.Callback?) {
    if (origin == null || callback == null) return
    if (isAppOrigin(origin)) prompt.show(origin, callback) else callback.invoke(origin, false, false)
  }
}
