# Android location: the emulator checks and the network re-measurement (first-run-setup-flow, Stage 6)

Taken 2026-12-06 on the developer Mac's local Android emulators only, in two attempts: attempt 1 against commit `b8739062`, and attempt 2 against commit `8446a318` after the fix recorded in decisions.md D-35. Everything down to "Attempt 2 (after the fix, D-35)" is the attempt-1 record, kept as written apart from the labels that mark its QA-99 verdict as attempt 1. No physical device was touched. Every Android result here is emulator evidence, so each device check is Partial by the standing decision.

`<scratch>` below is the session's scratch folder; raw captures, device logs, full-size screenshots, the throwaway key and the APK stay there and are not part of this record.

## Verdict in short (attempt 1)

The attempt-2 verdict is at the top of "Attempt 2 (after the fix, D-35)" below.

- **The stop rule did not fire.** In readings 3 and 4, on both images, every connection the app owned was attributed to a name, the only Google name was `content-autofill.googleapis.com` (which readings 1 and 2 also show), and the other two names are ones SnowRaven's own code asks for (`tiles.openfreemap.org`, `api.ebird.org`). No connection was left without a process.
- **QA-95 passes** (no geolocation module, no Google Play services, Firebase or other Google proprietary coordinate). **QA-97 passes** (exactly the four expected permissions).
- **QA-72 passes** on the emulator (Partial as a device check).
- **QA-99 fails (attempt 1 verdict; re-checked in attempt 2 below).** A refusal, and an approximate-only grant, each end in a second dialog nobody asked for and then in a loop of permission requests that ends with the app's process dying. Details and evidence in "The refusal and approximate-only defect" below. The allow path, the silent second yes, the fix on the map and the timeout sentence all behave as specified.
- **The policy paragraph's fourth sentence is not accurate as written; the tighter form is supported.** See "The policy paragraph's fourth sentence". (The held paragraph was reworded after this; attempt 2 reads the reworded text.)

## What was built

| | |
|---|---|
| Source | commit `b8739062b81075908f0c4272be488d2497856c20` of `first-run-setup-flow`, a plain copy with the held group applied by `held/android-location/apply.sh` (01 flip, 02 policy, 03 help), so `ANDROID_LOCATION_BRANCH` reads `'A'` and the manifest holds the two location permissions |
| Tree hash | `5d2b8f689bbf0f1af0b3cc2501ec97434eb44058a299d1c29c0daf192cd5ece5` (SHA-256 over the list of per-file SHA-256 of the 3,990 files in the copy before the build), identical after the build |
| Build | `npm ci`, `npm run build`, then `scripts/android/build-apk.sh`; release profile; Gradle 8.14.3; 4 min 53 s; unsigned universal APK 80,194,271 bytes |
| Version in the APK | 1.0.83 / 1000083 (no bump applied) |
| Signer | a THROWAWAY key made in the scratch folder for this check, `CN=THROWAWAY emulator verification only, O=not for release`, certificate SHA-256 `6bf5be4b3ab24a63eb2851513bcabc202148a341b293d5d66ed4673ef1360400`. It is not the release signer (`42a3576e...`), and nothing under the release keystore's folder was read. Signed v2 and v3, verifies. |
| Signed APK | SHA-256 `d835b6c4fdeb325cf2c9da2233ece51d9b75683051f7241e6fa2d2eaec81a0ce` |
| Data | the synthetic demo dataset only, generated in the copy by `website/tools/gen-demo-data.mjs`: 7,869 rows, 368 checklists, every submission id in the made-up S9 range (the seed script refuses anything else). No key was entered anywhere. |

## Images

| AVD | Image | Fingerprint | WebView |
|---|---|---|---|
| `sr-api36-phone` | Android 16, API 36, Google APIs, arm64, userdebug, 1080 by 2400 at 420 dpi | `google/sdk_gphone64_arm64/emu64a:16/BE2A.250530.026.F3/13894323:userdebug/dev-keys` | `com.google.android.webview` 133.0.6943.137 |
| `sr-api36-aosp` | Android 16, API 36, AOSP (no Google Play services), arm64, userdebug, 1080 by 2400 at 420 dpi | `Android/sdk_phone64_arm64/emu64a:16/BE2A.250530.026.D1/13818094:userdebug/test-keys` | `com.android.webview` 133.0.6943.137 |
| `sr-api36-tablet` (pictures only) | Android 16, API 36, Google APIs, arm64, 2560 by 1600 at 320 dpi | same as the phone | `com.google.android.webview` 133.0.6943.137 |

The WebView's major version is 133 on all three, unchanged since the last measurement. Every emulator was started cold with `-gpu host -no-snapshot -no-boot-anim -no-audio`, and every `adb` call named its serial. Safe Browsing and the metrics opt-out were left as shipped.

**Only API 36 could run the location step.** Images for API 24, 26 and 30 are installed, but their stock WebViews (Chromium 58 and 91 on the two with AVDs) are below the app's floor of Chromium 111, so the app shows its floor message there and never reaches the flow.

## QA-95: the release runtime dependency tree

`qa-95/universalReleaseRuntimeClasspath.txt` (and the compile classpath beside it), from `gradle -q :app:dependencies --configuration universalReleaseRuntimeClasspath` in `src-tauri/gen/android`.

- No geolocation module: no line holds "geolocation" or "location". The projects are `tauri-android`, `tauri-plugin-clipboard-manager`, `tauri-plugin-dialog`, `tauri-plugin-fs` and `tauri-plugin-opener`.
- No Google Play services, Firebase or other Google proprietary coordinate: zero lines for `gms`, `play-services`, `firebase`, `play`, `billing`, `ads`, `mlkit` or `android.libraries`. The only `com.google` coordinates are `com.google.android.material:material`, `com.google.errorprone:error_prone_annotations` and `com.google.guava:listenablefuture`, all open source.
- The coordinate set is the same as the android-release tree of 2026-10-03.

## QA-97: the permissions in the built APK

`qa-97/aapt2-permissions.txt`, from `aapt2 dump permissions` on the signed APK: `INTERNET`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, and the app's own signature-level `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` (declared and used). Nothing else, and no background location permission.

## QA-72: the flow on a fresh install (Google APIs image)

Pass on the emulator.

- A fresh install opens the flow at step 1 of 7. Its list names eBird backup, Macaulay Library export, eBird API key, OpenWeather API key and Location. There is no Alerts step and no iCloud step, on the list or on the closing step.
- Begin setup leads to the eBird backup step. "Import file…" opens Android's own picker; the synthetic `MyEBirdData.csv` (its on-device SHA-256 equal to the generated file's) imports and the step reads as saved at once.
- The steps then run Macaulay Library export, eBird API key, OpenWeather API key, Location, and the closing step ("Setup is finished"). The OpenWeather step's next line names Location and the location step's names Finish.
- At the largest system font (`font_scale` 2.0, restored to 1.0 afterward) every step arrives at its top: on arrival the band's Skip setup sits at y 304 to 422 and the step label at y 532 to 622 of 2400 on steps 2 to 6, the first step's label at y 514, and the closing step's label at y 401. Each step's last button is reached by scrolling.

Screens: `screens/flow-step1-fresh-install.png`, `screens/flow-closing-step.png`, `screens/flow-ebird-step-font-200.png`, `screens/flow-location-step-font-200.png`, `screens/flow-closing-step-font-200.png` (all reduced to 540 by 1200).

## QA-99: location on the emulator (attempt 1)

| Check | Result |
|---|---|
| No location dialog at launch | Pass: permission not granted, no permission request in the device log |
| No dialog on arriving at the location step | Pass: same reading on arrival (`screens/flow-location-step-on-arrival.png`) |
| No dialog on opening any Map Explorer view with no saved default location and no press | Pass: all four views opened, 0 requests |
| The flow's yes raises Android's own dialog and no sheet of SnowRaven's | Pass (`screens/android-dialog-api36-google-apis.png`, `screens/android-dialog-api36-aosp.png`) |
| Allowing (Precise, While using the app) makes the step read as allowed and shows no position | Pass: "Location is allowed. No position was kept."; no coordinate anywhere in the screen's text (`screens/flow-location-step-allowed.png`) |
| A second yes in a re-run with the permission granted is silent | Pass: the step arrives as not asked, the yes raises no dialog (six polls, 0 requests) and the step reads allowed |
| The Map Explorer's location button centers on the emulator's made-up point | Pass: no dialog with the permission granted; the blue dot at 40.65, -73.80 (`screens/map-explorer-made-up-point.png`) |
| Granted, and no position sent: the timeout or general sentence, never the refused one | Pass on both images (reading 4): "Location request timed out. Try again or enter coordinates manually." (`screens/map-explorer-timeout-sentence.png`) |
| Refusing shows the Android sentence | **Fail (attempt 1)**: see below. The sentence could not be read because the app does not survive the refusal. |
| What an approximate-only grant gives, and a second press after it | **Fail (attempt 1)**: see below |

The five location controls of FR-84 in the installed app: the Map Explorer's button ("Center the map on my location", between the pin button and the fullscreen button), "Use my location" in the Map Explorer's filters on the center views, "Use my location" on Settings' Default Location card (it filled 40.65000 and -73.80000 from the made-up point), and the Weather tab's current-conditions button ("Get current weather and tide for my location") were all seen. The Targets chooser's "My location" could not be reached without an eBird key (Targets shows its add-a-key sentence), so it was read in source only: it sits behind the same `showLocationControls()` gate as the others.

### The refusal and approximate-only defect (attempt 1)

Seen six times in six tries, on both images, from the flow and from the Map Explorer's button. Reduced device-log evidence for each run is in `refusal-loop/`.

1. **One refusal brings a second dialog nobody asked for.** After "Don't allow" on Android's dialog, Android's dialog opens again within about 15 ms, with no press in SnowRaven (`screens/second-dialog-after-one-refusal.png`).
2. **A second refusal starts a loop.** Android now treats the permission as refused for good and answers each request at once without showing anything. Requests then repeat about ten times a second (202 to 205 starts in about 20 seconds in every run). Android's permission screen holds the foreground the whole time, so the app cannot be used; the step underneath still shows its not-asked layout (`screens/flow-during-the-request-loop.png`).
3. **The loop ends with the app's process dying.** Android kills its permission controller for `rapidActivityLaunch`, blocks the app's next request as a background activity start, the app logs `FORTIFY: pthread_mutex_lock called on a destroyed mutex` and its process dies ("has died: fg TOP"). The user is left on the launcher.
4. **The next launch repeats it on one press.** With the permission refused for good, a single "Allow location" in the flow goes straight to the loop and the same death (`refusal-loop/flow-yes-after-fixed-refusal.txt`).
5. **Approximate-only does the same.** Choosing Approximate and "While using the app" grants the coarse permission only, and at once a second dialog asks "Change SnowRaven's location access from approximate to precise?" (`screens/second-dialog-after-approximate.png`). "Keep approximate location" starts the same loop and the same death. On the next launch one "Allow location" loops again (202 requests in about 8 seconds). So an approximate-only grant never gives a position, and neither the refused sentence nor the allowed state is ever shown.

What is known about the cause, without changing any code: the app's own code asks once per press (the three `getCurrentPosition` call sites in `lib/location.ts`, each inside a promise made once per call), and every request in the log is made by the app's uid. The WebView's prompt handler in wry 0.55.1 (`RustWebChromeClient.onGeolocationPermissionsShowPrompt`) launches Android's request whenever the app does not hold both the coarse and the fine permission, with nothing to stop a repeat after a refusal Android has fixed, and its entry check can never be satisfied by a coarse-only grant. What calls that handler again after each answer was not established: a release build logs nothing from it. The precise-and-while-using path never loops (exactly one request in readings 3 and 4 on both images).

This is reported as a defect and nothing was changed on its strength.

### The wording by Android version

Read against schema 6.7's table (Android 8 to 11: no precise or approximate choice, and no "only this time" below 11; Android 12 and later: both). Only API 36's dialog could be seen (Precise or Approximate; While using the app, Only this time, Don't allow), so the lower versions are a reading of the text, not an observation.

- **The step** ("Saying yes here asks Android for location. If Android has not asked you before, it asks in its own prompt, and the choices it offers depend on your version of Android. SnowRaven cannot see your answer without asking, so this step asks each time setup runs."): names no choice as certain, so it is true on 8 to 11 and on 12 and later.
- **Help, held patch 03** ("On Android, Android asks in its own prompt the first time. On recent versions of Android the prompt also lets you choose approximate location, or allow it only this time."): "on recent versions" keeps it true on 8 to 11; on Android 11 "only this time" exists and "approximate" does not, which the sentence allows.
- **The policy paragraph, P8**: its version sentence is the same as Help's and reads true the same way.
- Two phrases depend on the defect above being repaired: "it asks in its own prompt" and "you answer there" are true today only for a user who allows precise location. A user who refuses, or who picks approximate, gets a second prompt and then loses the app.

## The network re-measurement (schema 23.4)

### Method, as run

Scripts in `scripts/`: `reading.sh` takes one reading; `pcapnames.py` and `nflog2log.py` reduce it; `seed.sh` seeds the demo data as root; `ui.py` reads the screen through `uiautomator` and taps by text. They follow the shape of android-release's `sb-launch.sh` and `pcap-launch.sh`.

Each reading starts from a stopped app with cleared data and:

1. empties the system resolver's cache by turning the radios off and on (so every name the app connects to is asked for inside the reading), waits for the network to validate, then 20 s more;
2. starts an on-device capture of every packet that is not adb's (`tcpdump -i any`), and a second capture of the kernel's own record of each new outbound connection with the uid that opened it (`iptables ... -m conntrack --ctstate NEW -j NFLOG --nflog-group 5`, read with `tcpdump -i nflog:5`);
3. samples every TCP and UDP socket on the device with its process, pid and uid (`ss -tanpe`, `ss -uanpe`, plus the process list) every two seconds: 16 samples in reading 1, 19 in reading 2, 30 to 32 in readings 3 and 4;
4. reduces to names by process: a connection is joined to a socket sample by its exact port pair, else by address when one uid owns that peer, else from the kernel's record; a name comes from the TLS server name the connection itself sent, else from a DNS answer in the same reading that resolved to the address. A name is attributed to the app only when a socket owned by the app's uid, or by an isolated uid, made the connection.

The four readings: (1) idle cold start, nothing touched, 34 s; (2) demo data seeded, no key, the Map Explorer's My Sightings view, 32 s; (3) as 2 with the emulator sending the made-up point 40.65, -73.80, the location button pressed, Android's dialog answered Precise and While using the app, sampled until 30 s after the pin; (4) as 3 with the `gps` provider replaced by a test provider that reports nothing, through the ten seconds to the timeout sentence and 20 s more.

### Names by process, Google APIs image (`sr-api36-phone`, app uid 10266)

| Reading | App (`com.dtgibson.snowraven`, its own uid) | Isolated uids of the app | Other processes | App-owned with no name | Not attributed to a process |
|---|---|---|---|---|---|
| 1 idle | `content-autofill.googleapis.com` | none | `netd`: the emulator's resolver on port 853 | 0 | 0 |
| 2 map, no request | `content-autofill.googleapis.com`, `tiles.openfreemap.org`, `api.ebird.org` | none | `netd` as above | 0 | 0 |
| 3 fix | the same three | none | `netd` as above | 0 | 0 |
| 4 granted, nothing sent | the same three | none | `netd` as above | 0 | 0 |

### Names by process, AOSP image (`sr-api36-aosp`, app uid 10152), recorded and not deciding

| Reading | App (`com.dtgibson.snowraven`, its own uid) | Isolated uids of the app | Other processes | App-owned with no name | Not attributed to a process |
|---|---|---|---|---|---|
| 1 idle | `content-autofill.googleapis.com` | none | `com.android.webview:webview_apk` (the WebView's own package, uid 10103): `update.googleapis.com`; `netd` | 0 | 0 |
| 2 map, no request | `content-autofill.googleapis.com`, `tiles.openfreemap.org`, `api.ebird.org` | none | `netd` | 0 | 0 |
| 3 fix | the same three | none | `netd` | 0 | 0 |
| 4 granted, nothing sent | the same three | none | `netd` | 0 | 0 |

Per-reading tables with addresses, how each row was attributed and how many samples saw it: `readings/<image>-r<n>-names.md`. What each reading did and when: `readings/<image>-r<n>-events.log`. The "location registrations" line in an events log counts lines of the location service's event log since boot, not registrations open at once.

### Reading the result

- **Asking for a position added no name.** Readings 3 and 4 show exactly the names of reading 2 on both images. The request went to Android's location service inside the device and not to any host.
- **The one Google name is the WebView's autofill query**, `content-autofill.googleapis.com`, from the app's uid in all eight readings, as the earlier measurement found. It is there with or without a location request.
- **`tiles.openfreemap.org`** is the map's tile host.
- **`api.ebird.org`** is a host SnowRaven's own code asks for. One connection per reading, from reading 2 on, so it is there before any location request. The path is inside TLS and was not seen; the one eBird request the app's code sends with no key stored is its taxonomy lookup (`lib/tauri/taxonomyService.ts`, `ref/taxonomy/ebird`), which fits. No key was entered, so nothing was sent on a key.
- **Nothing was left unattributed**: no app-owned connection without a name and no connection without a process, in any reading.
- **Every app-owned row is the app's own uid.** No isolated uid (the WebView's sandboxed processes) opened a connection.
- **Who finds the position** (`readings/gapis-r4-location-service.txt`, `readings/aosp-r4-location-service.txt`, from `dumpsys location`): the app's process registers with Android's `fused` provider at high accuracy when the WebView is asked for a position. On the Google APIs image that provider is served by Google Play services in its own process (`com.google.android.gms/...FusedLocationService`, uid 10144); on the AOSP image by the system's own `com.android.location.fused` (uid 1000), which in turn asks `gps`. Google Play services opened no connection in readings 3 and 4.

### Limits

- One run of each reading per image, on emulators, at API 36 only.
- TLS content is not visible. A name is the server name the connection sent, or a DNS answer inside the reading; the app-owned IPv4 connections are all named from their own TLS server name, and the IPv6 rows are attempts the kernel logged that no sample ever saw open (the emulator gives IPv6 addresses no route), named from the reading's DNS answers.
- Sockets are sampled every two seconds, so a connection shorter than that is seen only by the capture and the kernel's record; that record carries the opening uid, which is why none went unattributed.
- A first pair of readings 1 and 2 on the Google APIs image was taken before the resolver-cache step was added. Reading 2 of that pair left eight IPv6 attempts to the autofill host's addresses without a name in the same reading (the name had been resolved minutes earlier and was still cached). Both were retaken with the cache emptied, and the retakes are the ones recorded here; the first pair stays in the scratch folder.
- On the AOSP image readings 3 and 4 were first taken with Android's dialog left unanswered (its buttons are in capitals there and the script matched case); they were set aside and retaken with the dialog answered. The retakes are the ones recorded.
- Reading 4 silences `gps` only. On the Google APIs image the fused provider could in principle have answered from its network provider or from a cached fix; it did not, and the app showed the timeout sentence on both images.
- The emulator stands in for a device: a real phone with Google Play services may let that service contact Google to find a position (Wi-Fi and cell lookup). That would be the device's own service in its own process, not SnowRaven or the WebView; this measurement cannot show it either way because the emulator's position comes from the made-up point.

### Changes made to the emulators

- `sr-api36-phone` was found in airplane mode with Wi-Fi off from an earlier session; the network was turned on for the checks and airplane mode was turned back on at the end.
- Earlier test installs of the app (1.0.83 on the phone AVD, 1.0.48 on the AOSP AVD, 1.0.75 on the tablet AVD) were uninstalled to install this build, and this build was uninstalled at the end.
- The NFLOG rules, the test provider, the pushed demo files, the capture files, demo mode and the font scale were all removed or restored. The crash buffer held 0 lines on each emulator after its last reading or capture (the aborts of the refusal runs are in `refusal-loop/`).

## The policy paragraph's fourth sentence (attempt 1)

> Your position is found by the Android System WebView, the system component that draws the app's screens; SnowRaven adds no location library of its own and no Google Play services.

- **Second half: true.** QA-95 shows no location library and no Google Play services in the app.
- **First half: not accurate as written.** The WebView does not find the position. It asks Android's location service from inside the app's process, and the position is found by whatever serves that service on the device: Google Play services' fused provider on the Google APIs image, the system's own fused provider over GPS on the AOSP image. The WebView contacted no host to find a position in any reading.

The tighter form offered in `held/android-location/02-policy-android.before-after.txt` is supported by this record:

> Your position comes from Android's own location service, asked through the Android System WebView, the system component that draws the app's screens; SnowRaven adds no location library of its own and no Google Play services.

One thing for whoever approves it to weigh: on a device that has Google Play services, "Android's own location service" is served by Google Play services (the device's copy, not anything SnowRaven adds). The sentence stays true, but a reader could take "no Google Play services" to mean that service plays no part. That is a wording choice for the user, and no text was changed here.

## Attempt 2 (after the fix, D-35)

Taken 2026-12-06, after the Engineer's fix for the attempt-1 QA-99 failure (decisions.md D-35: `MainActivity.kt` in the held android-location group now answers the WebView's location question itself, in front of wry's client). Same rules as attempt 1: local emulators only, every `adb` call named its serial, demo data only, no key, a throwaway signing key, nothing published or applied to the branch. The Engineer's results were treated as claims and every count below was taken again.

### Verdict in short (attempt 2)

- **QA-99 passes on the emulator, on both API 36 images** (Partial as a device check, by the standing decision). Every press of a location control started Android's permission activity at most once. No run looped. The app's process id was the same before and after every press, and no reduced log holds a `rapidActivityLaunch`, "has died" (for the app or the permission controller), `FATAL EXCEPTION`, ANR, `FORTIFY` or blocked background start line. The refused sentence read on screen equals the Android sentence in `lib/location.ts` word for word in every run.
- **No probe broke the heuristic.** Each ended in a true state with no loop (table below).
- **The stop rule did not fire in reading 5** (an approximate fix) on either image: the app-owned names are the three of readings 2 to 4, nothing unnamed, nothing unattributed.
- **Three observations that are not QA-99 failures**, each detailed below: on the Google APIs image an approximate-only grant gave the timeout sentence in three of ten presses, when Play services' location provider had no position to give; the front client answers a location question from any origin by the app's permission state alone, as wry's did (for the security review); and three mutations of the Kotlin that change behavior left the new guard rows green.

### What was built (attempt 2)

| | |
|---|---|
| Source | commit `8446a318e35c2abb525682c1bf5a9c2b2e88de9d` of `first-run-setup-flow`, a fresh `git archive` copy in the scratch folder (not a worktree, not the attempt-1 copy) with the held group applied by `held/android-location/apply.sh` |
| Tree hash | `27670373f524986d14e0e3541bf8cd5fba640050b5c9af92d2a1e21851b44bae` (SHA-256 over the list of per-file SHA-256 of the 3,990 files in the copy before the build); all 3,990 lines still matched after the build |
| Build | `npm ci`, `npm run build`, then `scripts/android/build-apk.sh`; release profile; unsigned universal APK 80,194,343 bytes |
| Version in the APK | 1.0.83 / 1000083 (no bump applied) |
| Signer | a new THROWAWAY key made in the scratch folder, `CN=THROWAWAY emulator verification only attempt 2, O=not for release`, certificate SHA-256 `6e1a17b88935855621aee2f6f8b3392d23e7c2e3ad5fac0dec273a56b0d92fee`. Not the release signer, and nothing under the release keystore's folder was read. |
| Signed APK | SHA-256 `ad2c4d06edb6dd07f3a382020cfba3ea9ea531051733191adb09bb1aac3b7061` |
| Permissions in the APK | `aapt2 dump permissions`: `INTERNET`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` and the app's own `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. Unchanged from QA-97. |
| Images | `sr-api36-phone` (Google APIs) and `sr-api36-aosp` (AOSP), fingerprints and WebView 133.0.6943.137 as in the Images table above, each started cold with the same flags |

### How a press was counted

A request is one line of the device log matching `START u0 .*REQUEST_PERMISSIONS` (a start of Android's permission activity; every one was from the app's uid). "Requests per press" is the count after the press and Android's answer minus the count before the press. The process id is `pidof` before the press and after the answer. The text is read from the screen through `uiautomator`, never from the app's state. The rig is in `scripts/attempt-2/` (`suite.sh` runs every path and probe on one image; `lib.sh` holds the helpers; `reduce.py` made the reduced logs). Reduced device logs, one per run, are in `attempt-2/logs/`: each keeps every request start with its time and uid, every start or end of the app's process, and every bad line about the app or the permission controller. The logs of the first four paths on each image are cumulative (the device log was not emptied between them), so their request counts read 1, 5, 6 and 7; the per-press differences are the ones in the table. The whole AOSP run as the rig printed it is `attempt-2/aosp-suite-output.txt`.

### Requests per press, per path and per image

Android's dialog on API 36 offers Precise or Approximate, then While using the app, Only this time, and Don't allow (the same choices on both images; the AOSP image prints the three buttons in capitals).

| Path | Google APIs: requests per press | AOSP: requests per press | What followed, on both images |
|---|---|---|---|
| Flow, location step, yes, then Don't allow (fresh install) | 1 | 1 | One dialog. Then "Location is off for SnowRaven." with the Android sentence, the paragraph that begins "Every location control in SnowRaven asks Android again", and Continue. No second dialog, no second yes offered. (`attempt-2/screens/gapis-flow-refused-once.png`) |
| Map Explorer button, then Don't allow (the second refusal) | 1 | 1 | One dialog. The Android sentence in the red note above the map's buttons. |
| Map Explorer button, three more presses (Android has now fixed the refusal) | 1, 1, 1 | 1, 1, 1 | No dialog: Android answers at once. The Android sentence each time. (`attempt-2/screens/gapis-map-refusal-fixed.png`) |
| Map Explorer button, one press after a relaunch, refusal still fixed | 1 | 1 | No dialog. The Android sentence. |
| Flow, location step on a first-run launch with the refusal still fixed, one yes | 1 | 1 | No dialog. "Location is off for SnowRaven." and the Android sentence. (`attempt-2/screens/gapis-flow-refusal-fixed-first-run.png`) |
| Flow, yes, then Approximate and While using the app | 1 | 1 | The coarse permission only. "Location is allowed." No dialog asking to change to precise. (`attempt-2/screens/gapis-flow-approximate.png`) |
| Map Explorer button, then Approximate and While using the app; a second press | 1; then 0 | 1; then 0 | The coarse permission only. The blue dot drawn and the map centered; no message. (`attempt-2/screens/gapis-map-approximate.png`, `attempt-2/screens/aosp-map-approximate.png`) |
| Flow, yes, then Precise and While using the app | 1 | 1 | Both permissions. "Location is allowed." |
| Map Explorer button, then Precise and While using the app; a second press | 1; then 0 | 1; then 0 | Both permissions. No message. |
| Flow, yes, then Precise and Only this time | 1 | 1 | Both permissions. "Location is allowed." |
| Map Explorer button, then Approximate and Only this time; a second press | 1; then 0 | 1; then 0 | The coarse permission only. No message. |

In every row the process id was the same before and after, and the reduced log holds none of the bad lines. The first-run launch with the refusal kept was made by emptying the app's own data folder as root, so that Android's permission state survived (a data clear resets it).

### The probes

| Probe | Google APIs | AOSP | True state, no loop? |
|---|---|---|---|
| 1. Press the button again right after Don't allow | about 0.07 s after: 0 new requests, the refused sentence stays. About 0.44 s after: 1 new request, Android's dialog again; refusing it gives the sentence. About 1.25 s after: the same as 0.44 s. | about 0.02 s: 0 new requests, the sentence stays. About 0.42 s and about 1.23 s: 1 new request each, the dialog again, refused, the sentence. | Yes. A press a person can make always asks Android once. |
| 2. Several presses at once | Three within 0.2 s: 1 request, one dialog; answered Precise and While using the app, both permissions granted, 1 request in all. In a second run the third press landed on the dialog itself, on Don't allow (the dialog covers the button): 1 request, the refused sentence. Two within 0.1 s, then a deliberate Don't allow: 1 request, the sentence. | Three within 0.2 s: 1 request, one dialog; Precise and While using the app, both granted, 1 request in all. | Yes |
| 3. Rotate with the dialog open | The dialog stays through the rotation; 1 request; the same process id. Refused in landscape: the sentence, in landscape and again after rotating back (`attempt-2/screens/gapis-refused-in-landscape.png`). Approximate and While using the app in landscape: the coarse permission, a position, no message. | Refused in landscape: 1 request, the same process id, the sentence in both orientations. | Yes |
| 4. Home with the dialog open, then back to the app | Android drops its dialog; nothing is granted; the app shows the refused sentence; 1 request, the same process id. The next press: 1 request and Android's dialog again (the dropped dialog did not count toward fixing the refusal); allowed there, both permissions granted. | The same; the next press raised the dialog again and was refused: the sentence. | Yes |
| 5. Refuse twice, allow in Android's Settings, return, press | 2 requests for the two refusals. Allowed in Settings (App info, Permissions, Location, "Allow only while using the app"): both permissions, the same process id. The press: 0 requests, no dialog, no message, a position. | The same. | Yes |
| 6. Refuse in Android's Settings with the app open, return, press | Android ended the app's process on the revoke (`Killing ... permissions revoked`, Android's own behavior); the app came back as a new process. The press: 1 request and Android's dialog; refused: the sentence. One more press: 1 request, no dialog, the sentence. | The same, with the same Android line. | Yes |
| 7. The Back key on the dialog | The dialog closes, nothing granted, the refused sentence, 1 request, the same process id. The next press: 1 request, the dialog again; refused: the sentence. | The dialog closes, the sentence, 1 request, the same process id. | Yes |

Probe 5 does not depend on the one-second window: the granted check is the first branch of `LocationPrompt.show`, so a grant made in Settings wins however soon the press comes.

Not exercised: an activity that Android destroys while its dialog is open (the "Don't keep activities" developer setting), and a device slow enough that the WebView's repeat of its question arrives more than `REASK_WINDOW_MS` (1,000 ms) after the resume. A release build logs nothing from the handler, so the repeat's delay (2 to 10 ms in D-35) was not measured here; what was measured is that no second request followed any answer.

A first run of the suite on the AOSP image was set aside: the rig tapped a button that sat under the AOSP image's three-button bar and landed on Home. The rig now scrolls such a button up before tapping (`lib.sh`), and the run recorded here is the second.

### Reading the Kotlin (`MainActivity.kt` as the held patch leaves it)

- **Does the front client hand every public `WebChromeClient` method to wry's client? Yes.** `javap` on compileSdk 36's `android.jar` lists 26 public methods; `ForwardingChromeClient` overrides 26, with the same names and parameter counts, and each passes its arguments unchanged to the wrapped client. `LocationPromptClient` then overrides one, `onGeolocationPermissionsShowPrompt`. `onGeolocationPermissionsHidePrompt` still reaches wry's client.
- **The install order holds.** In wry 0.55.1 `main_pipe.rs` calls `setWebView` (which runs `onWebViewCreate`) before it calls `setWebChromeClient`, in the same handler; the front client is installed from `webView.post { ... }`, so it wraps the client wry has set by then. Nothing else in wry's Kotlin, Tauri's Android code or the four plugins reads the WebView's chrome client back.
- **Three methods, traced or exercised:**
  - `onShowFileChooser`, exercised on both images. The flow's "Import file…" on the eBird step started `GET_CONTENT` for `text/csv` from the app and Android's picker opened, which is wry's handler doing its work behind the forward. On the Google APIs image the import was finished through the picker with the synthetic `MyEBirdData.csv`: the step read "eBird backup saved." and the stored file's SHA-256 equals the generated file's (`attempt-2/screens/gapis-import-through-picker.png`). So the result callback survives the forward too.
  - `onConsoleMessage`, by trace. Both overloads forward. wry's handler formats "File: %s - Line %d - Msg: %s" and logs through its `Logger`, whose `shouldLog()` is `BuildConfig.DEBUG`, so a release build logs nothing either way; the device logs hold no line under wry's console tag, as before the fix.
  - `onReceivedTitle`, by trace. Forwards `(view, title)`; wry's handler calls `Rust.handleReceivedTitle((view as RustWebView).id, title)`, and the view passed is still wry's own `RustWebView`.
- **A location question from an origin other than the app's own (a finding for the security review, not a fix).** The front client makes no origin check. `onGeolocationPermissionsShowPrompt(origin, callback)` hands any origin to `LocationPrompt.show`, which answers by the app's permission state alone: `callback.invoke(origin, true, false)` when the app holds the approximate permission; a place in the queue when a request is in flight, answered with that request; the waiting refusal; or a fresh request to Android. A null origin or callback is dropped with no answer. **wry's handler before made no origin check either**: it invoked `(origin, true, false)` for any origin when the app held both permissions, and otherwise asked Android and answered any origin from the result (yes when granted, and on Android 12 and later yes when the approximate permission alone was granted). So who can get a yes is unchanged. What changed is when Android is asked: the front client treats the approximate permission alone as granted at the door (wry asked Android again each time, which was the second dialog of attempt 1), and it answers one refusal without asking. In both, `retain` is false. Whether another origin can ask at all is outside this handler: it rests on the page's content security policy, on no third-party frame being mounted on Android, and on a frame needing the geolocation permission delegated to it.

### The new guard rows, mutated

`frontend/src/lib/androidProjectPins.test.ts`, run alone in the scratch copy with its own `node_modules`. Baseline 65 passed. Each mutation was restored and the file compared byte for byte with the applied original; 65 passed again at the end.

| Mutation of `MainActivity.kt` (none of them the four in D-35) | Result |
|---|---|
| `REASK_WINDOW_MS = 30_000L` | Red: 1 failed ("expected 30000 to be less than or equal to 5000") |
| `onShowCustomView(view, callback)` forwards to the three-argument overload with a made-up orientation | Red: 2 failed |
| The waiting-refusal branch of `show` answers `callback.invoke(origin, true, false)` (a yes where the refusal should be) | **Green: not caught** |
| `resumed()` restarts the window on every resume (`if (refusalWaiting) resumedAfterAnswer = ...`) | **Green: not caught** |
| The granted branch of `show` answers with `retain` true (`callback.invoke(origin, true, true)`) | **Green: not caught** |

The two chosen mutations go red. The three that stay green show what the rows do not pin: the body of the granted branch and of the waiting-refusal branch of `show`, and the body of `resumed()`. The rows pin the four branch conditions in order, the else branch's body, `answered()` whole and the constant's range.

### Reading 5: an approximate fix (schema 23.4, same method)

As reading 3, with the made-up point 40.65, -73.80 sent every second and Android's dialog answered Approximate and While using the app. `scripts/reading.sh` gained case 5 for it.

| Image | App (`com.dtgibson.snowraven`, its own uid) | Isolated uids of the app | Other processes | App-owned with no name | Not attributed to a process | What the app showed |
|---|---|---|---|---|---|---|
| Google APIs, reading 5 (app uid 10213) | `content-autofill.googleapis.com`, `tiles.openfreemap.org`, `api.ebird.org` | none | `netd`: the emulator's resolver on port 853 | 0 | 0 | a position, no message; 1 permission dialog; the coarse permission only |
| Google APIs, the first take, where the request timed out | the same three | none | `netd` as above | 0 | 0 | "Location request timed out. Try again or enter coordinates manually."; 1 permission dialog; the coarse permission only (`attempt-2/screens/gapis-map-approximate-timed-out.png`) |
| AOSP, reading 5 (app uid 10150) | the same three | none | `netd` | 0 | 0 | a position, no message; 1 permission dialog; the coarse permission only |

- **The stop rule did not fire.** The only Google name is the WebView's autofill query, which readings 1 to 4 also show; the other two names are the ones of readings 2 to 4; no app-owned connection lacks a name and none lacks a process. Asking for an approximate position added no name.
- Files: `readings/gapis-r5-names.md`, `readings/gapis-r5-events.log`, `readings/aosp-r5-names.md`, `readings/aosp-r5-events.log`; the first take as `readings/gapis-r5-timeout-names.md` and `readings/gapis-r5-timeout-events.log`; the location service's own record of each as `readings/<image>-r5-location-service.txt` and `readings/gapis-r5-timeout-location-service.txt`.
- **Who answers an approximate request.** With only the approximate permission the app's process registers with Android's `fused` provider as before, and Android passes the request on at low power. On the AOSP image the system's own fused provider turns `gps` on at low power and the made-up point comes back. On the Google APIs image Play services' provider did not turn `gps` on: it delivered at once when it held a position and delivered nothing when it did not.
- **The timeouts on the Google APIs image.** Of ten presses of the Map Explorer's button with only the approximate permission on that image, seven drew a position and three ended after ten seconds in the timeout sentence (the first take of reading 5 and the two presses made next to look into it). The press after those, made once the radios had been turned off and on, drew a position; it is one of the seven. Why Play services' provider had nothing to give in those three was not established. The emulator has no Wi-Fi or cell positioning to answer a low-power request, so this may not carry to a phone; it is recorded because "an approximate grant gives a position" was true on the AOSP image every time (five presses) and on the Google APIs image seven times in ten. The state shown was true each time (granted, no position, the timeout sentence, never the refused one) and nothing looped.

### The two retaken pictures

**The fix changes nothing they draw; they were not retaken.**

- Source: between the tree the pictures were built from and this one, the differences are the Kotlin and a comment in the manifest, a comment in `lib/location.ts`, the setup flow's copy and components, `macLocationRead.ts`, and tests. No stylesheet and no Map Explorer or map component differs, and the Kotlin acts only when the page asks for a position, which the pictures' view never does.
- Measured on the phone image: the My Sightings view was captured from this build by the pictures' own method (demo data and the seeded settings, demo-mode status bar, light theme, 25 s after opening, 0 permission requests, permission not granted) and compared with `held/android-location/pictures/phoneScreenshots-1.new.png`: 0 pixels differ by more than 24 in any channel.
- The tablet picture was compared by source only.

### The held sentences against what was observed

For a refusal and for an approximate grant, on API 36 (the only version that can run the step).

**The policy paragraph (`held/android-location/02-policy-android.before-after.txt`, AFTER):**

| Sentence | True? |
|---|---|
| 1. "On Android, the first time you use a location control, press "Plan" with no place chosen, or say yes to location in setup, Android shows its own location permission prompt, and you answer there." | **True** as observed for setup's yes and for the Map Explorer's button: one prompt, and the answer given there is the state the app then shows, for a refusal and for approximate as well as precise. "Plan" with no place and the other controls were not pressed in attempt 2; every one of them reaches the WebView through the same calls in `lib/location.ts`. |
| 2. "On recent versions of Android that prompt also lets you choose approximate location, or allow it only this time." | **True** on both API 36 images. |
| 3. "SnowRaven asks for your location only while you are using the app, and requests no background location permission." | **True**: the APK declares no background location permission; the dialog offers While using the app and Only this time; no request was made at launch or on opening the map (0 requests in the picture capture). |
| 4. "Your position comes from Android's own location service, asked through the Android System WebView, the system component that draws the app's screens." (new) | **True**, for an approximate request as for a precise one: the app's process registers with Android's `fused` provider (`readings/<image>-r5-location-service.txt`), and reading 5 shows no host contacted for it. As attempt 1 noted, on a device with Google Play services that provider is served by Play services in its own process. |
| 5. "The app itself contains no location library and no Google Play services code." | **True**: QA-95's dependency tree, and the dex files of this signed APK hold no `com.google.android.gms`, Firebase or fused-location client string. |
| 6. "You can change your answer at any time in Settings → Apps → SnowRaven → Permissions → Location." | **True**: probes 5 and 6 on both images, from the app's page in Settings through Permissions and Location. Allowing there made the next press work with no prompt. Refusing there with the app open made Android end the app's process, which is Android's behavior. |

**"you answer there": true.** A refusal brings one prompt and then the refused sentence; an approximate grant brings one prompt and no second one. The second prompt nobody asked for is gone on both images.

One note on the file's NOTES (not held copy): "an approximate grant one prompt and then a position" held on the AOSP image every time and on the Google APIs image seven times in ten; see the timeouts above.

**Help's held Android sentences (`held/android-location/03-help-android.before-after.txt`):**

| Sentence | True? |
|---|---|
| "The Mac, Windows, iPhone, iPad, and Android apps use the device's own location service." | **True** for Android (sentence 4 above). |
| "On Android, Android asks in its own prompt the first time." | **True**: one prompt on the first press, for a refusal and for approximate. (After a first refusal Android asks once more on the next press, then answers without a prompt; the sentence does not say otherwise.) |
| "On recent versions of Android the prompt also lets you choose approximate location, or allow it only this time." | **True** on API 36. |
| "If location is off or denied, restore it in ... or Settings → Apps → SnowRaven → Permissions → Location on Android" | **True** (probe 5). |
| "When a location request fails, the exact reason and the fix appear in a red note just above the map's buttons" | **True** on Android for a refusal (the Android sentence) and for a timeout. |
| The passages that now drop "not on Android" (the location button, Use my location, Current, Plan's "asks your device for your location") | **True** for the two controls pressed in attempt 2 (the Map Explorer's button and setup's yes); the others were seen in the installed app in attempt 1 and were not pressed again. |

**The location step's own Android sentences:**

| Sentence | True? |
|---|---|
| "Saying yes here asks Android for location." | **True**: one request per yes whenever the permission is not held. |
| "If Android has not asked you before, it asks in its own prompt, and the choices it offers depend on your version of Android." | **True**: one prompt on a fresh install. |
| "SnowRaven cannot see your answer without asking, so this step asks each time setup runs." | **True**: on a first-run launch with the refusal fixed the step arrives unanswered, and one yes shows the refused state after one request that raises no dialog. |
| "Location is off for SnowRaven." with the Android sentence | **True** after a refusal, word for word with source, on both images. |
| "Every location control in SnowRaven asks Android again when you press it, so nothing more is needed here once location is allowed." | **True**: every press after a refusal made one request, and after allowing in Settings the next press drew a position with nothing more to do. |
| "Location is allowed." | **True** after Approximate, Precise and Only this time. |

One thing seen and not judged here: after the answer, a zero-size hidden node in the flow still holds "Waiting for Android to answer." beside the hidden copy of the result line (the polite live region keeping its last message). It is not drawn.

### Limits (attempt 2)

- Emulators, API 36 only, one or two runs of each path per image.
- Reading 5 was taken once per image, plus the timed-out first take on the Google APIs image; its limits are those of readings 1 to 4.
- The dex check for sentence 5 is a string search of the signed APK, beside QA-95's dependency tree; QA-95 itself was not re-run.

### Changes made to the emulators (attempt 2)

- Both AVDs were found with no SnowRaven install, airplane mode off and auto-rotate on, and were left that way; the font scale was not changed. This build was installed and uninstalled on each.
- Rotation was forced for probe 3 and put back (auto-rotate on, rotation 0). Demo mode was entered and left for the picture comparison. The NFLOG rules, the captures and the pushed demo files (the seeded app data, and `MyEBirdData.csv` in the phone image's Downloads) were removed. The crash buffer held 0 lines on each emulator at the end.
- Both emulators were shut down, the adb server was stopped, and the Gradle daemon the build started was stopped.
