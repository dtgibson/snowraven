# Decisions: fixes-and-tauri-2-13 (items 1, 2, 3 and 5)

Written by The Engineer, 2026-12-23. Item 6 (Tauri 2.13) is a later invocation
and adds its own entries after these.

## D-01. A row with no real calendar date is left off the Species Detail charts (item 2)

Both chart builders in `frontend/src/lib/sightingsGraph.ts` skip a sighting or
media row unless `isWellFormedDate` accepts its date, at every interval, the
media chart's `total` included. The row still counts everywhere else in the tab.

- Evidence: a blank or year-only date made a key with no month, and the monthly
  gap fill never reached its end. With each of the three guards removed in turn
  the suite goes red without hanging (the test runs the builder in a `vm`
  context with a time limit). In the built app, a backup with a blank, a
  year-only and a nonsense date for one species opens that species in both
  engines, every interval switch between 33 and 345 ms.
- The scan is declared at the call site and `security.md` loads on the file.

## D-02. A real date in a very old year stays a known limit; no clamp (item 2)

- Evidence: the builders themselves are quick (0001-01-01 to 2025: 24,290 months
  in 5 ms). The cost is the drawing. Time per interval switch in the built app,
  one extra row of that date, Chromium then WebKit:

  | Earliest date | Monthly (first) | Weekly | Yearly |
  |---|---|---|---|
  | none added | 44 / 84 ms | 278 / 282 ms | 640 / 140 ms |
  | 1900-01-01 | 564 / 462 ms | 1.9 / 1.9 s | 1.8 / 2.0 s |
  | 1800-01-01 | 0.9 / 1.2 s | 2.2 / 3.2 s | 2.7 / 3.2 s |
  | 1000-01-01 | 3.6 / 5.1 s | 11.6 / 16.0 s | 2.1 / 8.6 s |
  | 0001-01-01 | 7.9 / 9.6 s | 4.3 / 4.5 s | 1.6 / 2.4 s |

  The page freezes for that long and then recovers. The 0001 row costs the same
  on the code before this run (7.9 / 9.7 s), so nothing here made it worse. The
  timer covers a switch made while the previous chart may still be settling, so
  read the figures as sizes, not as exact costs per interval.
- Opening a species whose date is in year 0001 takes about 8.4 s in Chromium and
  20.5 s in WebKit, the same as the old build (the Tester's reading, QA attempt
  1; the table above times interval switches only).
- Why no clamp: it needs a year this project has no source for, and it would
  silently drop a date the user really entered.
- The 1900 row is the one that could be met in practice, at about 2 s a switch.
- What would reverse it: a real backup with such a date, or a report of a slow
  chart. The better fix then is drawing fewer points on a very long axis, not
  dropping the row.

## D-03. The scroll reset is one layout effect in App, keyed on the tab (item 1)

`frontend/src/lib/useTabScrollReset.ts`, called once. A layout effect runs after
the new tab is shown and before any arrival scroll, which are all passive
effects, frame callbacks or later commits. It skips the first mount and does not
run when the showing tab is pressed again.

- Evidence: `website/tools/verify/verify-tab-scroll.mjs`, Chromium and WebKit, at
  phone and desktop width: 72 of 72 rows. Run against the build before the change
  it reports all 52 rows the defect touches. With frames delayed 300 ms: 72 of
  72 in both engines.

## D-04. Search's last-resort focus no longer scrolls (item 1)

When Search closes with nothing to return focus to, it focuses `<main>`, and the
browser scrolled to it: a tab just opened from Search landed 118px down at phone
width. It now passes `preventScroll`. The new harness found this.

## D-05. The top-inset margin WAS needed (item 1)

The species-link arrival and the slash or spuh pick were both probed with a 48px
inset, in both engines at two widths. Before: the first text sat at 6 to 8px and
the slash and spuh detail at 0, both under the bar. So `.sr-sd-root` and
`.sr-sd-detail` have a scroll margin of the inset in the iOS and Android apps.
After: 54 to 56px, and 48px. This covers idea `c9da61de`.

- Not measured: the iOS `env()` value itself; `androidInsetsCss.test.ts` holds
  the iOS rule to its Android twin.

## D-06. A tab left while a smooth jump is gliding opens at its top too (item 1)

First recorded as a known limit of 74 to 137px. QA attempt 1 measured up to 391px
and it was fixed in the one round allowed for it.

- Cause: Chromium runs the glide off the main thread and adds the distance since
  the last frame to whatever offset the page has when the next frame starts. The
  reset had already run, so that distance landed on the new tab. It came in one
  step at that frame, and nothing followed it.
- Fix, in `useTabScrollReset.ts`: when the page was moving as the tab changed (a
  scroll event in the last 150 ms), the reset runs once more on the next scroll
  event, which opens that frame before anything is drawn and before any frame
  callback. On a still page nothing changes, so an arrival's own scroll is safe.
- New tab's offset after leaving Statistics mid-glide for Weather, on a page tall
  enough not to cut the figure short, 8 tries a cell:

  | Left once past | Chromium 393px, before | Chromium 1280px, before | After, both widths |
  |---|---|---|---|
  | 1,000px | 142 to 176px, 8 of 8 | 162 to 214px, 8 of 8 | 0, 16 of 16 |
  | 2,000px | 296 to 420px, 8 of 8 | 220 to 285px, 8 of 8 | 0, 16 of 16 |
  | 4,000px | 365 to 553px, 8 of 8 | 256 to 356px, 8 of 8 | 0, 16 of 16 |

  WebKit read 0 in every try, before (48 of 48) and after (48 of 48). The Tester's
  own figures before the fix: up to 391px at 1280px, 47 to 151px at 393px.
- The harness left just past 300px, where the leftover is small. It now leaves
  past 4,000px at phone width and 2,000px at desktop width, and asserts 0. Against
  the build without the fix exactly that row fails in Chromium at both widths (403
  and 230px; 398 and 212px with frames 300 ms late). With the fix, 72 of 72 rows
  over both engines, at normal speed and twice with frames 300 ms late, and 36 of
  36 in Chromium with its main thread six times slower.
- Tried and not kept: hiding the root's overflow around the reset, and scrolling
  to the current offset first (instant or smooth). None stopped it. A second reset
  from a frame callback did, but with frames 300 ms late it came late enough to
  undo a scroll made since, which the harness caught.
- A species link pressed mid-glide lands where it does from a still page, 16 of 16
  tries over both engines and widths.
- Known limit: an arrival that scrolls at once rather than from a frame callback
  (Hotspot Reports' header), made mid-glide, is put back to the top. Before the fix
  it was off by the leftover. The header is on screen at the top at both widths.
- Not measured: a finger flick on a touch screen, which the same rule covers, and
  Android itself.

## D-07. The tab-scroll check has its own CI shard (item 1)

It takes about 150 s here (232 s with frames delayed), too long to add to an
existing shard's budget. Budget 900 s, job limit 25 minutes.

## D-08. vite 8.1.7, not the newest (item 3)

`npm audit fix` settled on vite 8.4.4. Its build rewrites the launch frame's
inline styles in `index.html` to `inset:0`, which needs Chromium 87, and that
frame has to draw in Chromium 58 to tell an old Android WebView why the app will
not start. 8.3.7 does the same. 8.1.7, the smallest fixed version, leaves
`index.html` as it was.

- With 8.1.7: `npm audit` 0, `package.json` unchanged, the same 219 files, and
  the only chunk that differs beyond file-name hashes is `vendor-recharts.js`
  (406,416 to 399,676 bytes), from es-toolkit 1.46.1 to 1.54.0, the one moved
  package that ships.
- Charts against the build before: 212 of 212 SVGs and 4 of 4 tooltips
  identical in both engines; 211 of 212 pictures identical, the other off by
  1/255 on one row of pixels.
- Nothing in the suite would catch the launch-frame change at the next vite
  upgrade: `launchSplash.test.ts` reads the source, not the build.

## D-09. What the privacy manifests declare, and from which measurement (item 5)

Two bundles ship: the app and the widget extension (Alerts is compiled into the
app). Each has its own `PrivacyInfo.xcprivacy`: no tracking, no tracking domains,
no collected data.

Measured on the two binaries of an unsigned local release archive (arm64, iOS):

| Bundle | Names on Apple's list found by `nm -u` | Declared |
|---|---|---|
| `SnowRaven` | `_stat`, `_fstat`, `_fstatat`, `_lstat`, `_NSFileModificationDate` | File timestamp, `C617.1` |
| `snowraven_widgets` | none | nothing |

- `C617.1` covers metadata of files in the app's container, App Group and iCloud
  container, which is what the `stat` family is used for here.
- `_NSFileModificationDate` is the dialog plugin's file picker, which reads a
  picked file's date. iOS uses the web file input instead, so it is never
  reached and `3B52.1` is not declared. A guard row fails if iOS is moved to the
  plugin's picker.
- `35F9.1` (system boot time), expected by the brief, is not declared: neither
  binary refers to `mach_absolute_time` or `systemUptime`. Rust's clock calls
  `clock_gettime`, which is not on the list.
- Swift's `attributesOfItem` reads only a file's type and size. The listed
  names are the creation and modification date keys.
- No user defaults, disk space or keyboard names in either binary.
- Collected data stays empty: the app sends nothing to the developer, in line
  with the "Data Not Collected" reasoning in `appstore/LISTING.md`.
- Not covered: this is the Tauri 2.11 build. Item 6 changes these binaries, so
  they have to be measured again after it. Apple's own check runs at upload.

## D-10. The Xcode project got the eight manifest lines only (item 5)

xcodegen ran on scratch copies, once with the committed spec and once with the
new one, and only the difference between the two was applied. Regenerating the
committed spec also adds a reference to `src/worker_csp.rs`, a file the committed
project does not list. That drift is older than this run and changes no build
(cargo compiles the Rust), so it was left alone.

## D-11. The Tauri versions taken (item 6)

Read from crates.io and npm on 2026-12-24 (UTC). The newest is 11 days old and
none is yanked: tauri 2.13.1, tauri-build 2.8.1, tauri-runtime 2.13.1,
tauri-runtime-wry 2.14.0, tauri-utils 2.11.1 (all 2026-12-12), wry 0.58.2
(11-26, because 0.58.1 is yanked), tao 0.38.0 (11-24), urlpattern 0.6.0 (02-12);
plugins http 2.10.0, fs 2.8.0, dialog 2.9.0, window-state 2.5.1 (11-30), opener
2.7.3 (11-10), updater 2.14.1 (10-28), clipboard-manager 2.5.0 and geolocation
2.5.0 (10-14), os 2.4.0 and process 2.4.0 (09-26). The npm halves are on the same
lines, with api 2.13.0 and cli 2.13.1.

- `rust-version` is 1.94, the floor four of the plugins state. The pinned
  toolchain is 1.96.1.
- Lockfile: 625 packages to 599, all from crates.io. One edge the move did not
  need, `rustix 1.1.6` to `windows-sys`, was set back to 0.59.0.

## D-12. The F-Droid recipe guard reads each entry against its own release (item 6)

`toolchain.env` moved to Tauri CLI 2.13.1 with the npm lockfile. The recipe still
holds the 1.0.86 entries, which build the 1.0.86 commit with 2.11.2, and this run
may not edit them. The guard now expects 2.11.2 for releases through 1.0.87 (cut
on the old line in the main folder) and `toolchain.env`'s version for any later
one. The next version bump therefore goes red until its three entries install the
new CLI.

- If 1.0.87 ships with this work, or another release goes out on the old line,
  change `LAST_RELEASE_ON_CLI_2_11` in `frontend/src/lib/fdroidRecipe.test.ts`.

## D-13. Redirects are checked, and nothing the app calls redirects today (item 6)

`plugins.http.scopeRedirects` is `true`, in the commit that moved the plugin.

Measured in a locally built release app with one extra scratch permit entry for a
loopback redirector:

| Redirect target | Key true | Same build, key false |
|---|---|---|
| Another host | refused | followed, 200 |
| Same host, path outside the permit | refused, the server never saw the request | followed, 200 |
| Two hops, the second outside | refused at the second hop | followed, 200 |
| A path inside the permit | followed, 200 | followed, 200 |
| The GitHub entry of the shipped permit | followed, 200 | followed, 200 |

All 17 permitted request shapes were asked once with redirects off, with the
stored keys where one is needed: every one answered 200 with no redirect.

- A refused redirect reaches the page as a plain string with no status, so
  `isOfflineError` reads it as offline, as it already does for any refusal by the
  permit. Not changed: no service redirects today, and telling the two apart is a
  wording decision. Reversal: a permitted service starts redirecting outside the
  permit. Fix then: in `frontend/src/lib/tauri/http.ts`, turn the plugin's "url not
  allowed on the configured scope" text into an error that carries a status.

## D-14. The permit still matches the same requests under urlpattern 0.6 (item 6)

Checked in the same built app: 10 of 10 call shapes were sent (answers 200, or
401 and 403 without a key), and 8 of 8 controls were refused before sending:
another host, two other paths on listed hosts, a root path, plain http, a path
outside the Macaulay entry, a look-alike host and another port. No permit entry
or guard model changed.

- This was a release build under a scratch identifier. Tauri compiles the
  capability files the same way for a dev build.

## D-15. The vendored tao is gone (item 6)

Both changes are in the published 0.38.0 source:
`src/platform_impl/ios/view.rs:648` returns
`Retained::autorelease_ptr(config) as _`, and `connect_scene` in
`src/platform_impl/ios/app_state.rs` reads `URLContexts` as an `Option` at line
574 and emits `Event::Opened { urls }` at line 587.

- A guard holds tao at 0.38 or later, from crates.io, with no patch table in
  `src-tauri/Cargo.toml`. It cannot see tao's code, so an upgrade re-reads both.
- Known limit, not tested: on an iPad, when the system disconnects the app's
  scene and later reconnects it, the window stays blank until the app is
  relaunched. The old tao did not handle a reconnect either; the new one also
  closes the window at the disconnect. Fixing it means handling
  `RunEvent::SceneRequested`, which re-opens the single-webview invariant.
  Reversal: a report of a blank iPad window.

## D-16. Updating works in both directions that matter (item 6)

Rehearsed on this Mac with a throwaway key, a loopback endpoint and scratch
identifiers. Each case downloaded, verified and swapped a real 11.7 MB bundle.

| Installed app | Offered | Result |
|---|---|---|
| New updater (2.14.1) | newer, signed | installed in place, relaunched as the new version, seal valid |
| 1.0.86's stack (updater 2.10.1) | newer, built by the new CLI | the same |
| New updater | bundle signed for a different version than announced | refused, app unchanged |
| New updater | one byte added to the bundle | refused, app unchanged |

- The new CLI signs the version into the signature. `release.sh` announces the
  version it built, so the two agree, and the file names are unchanged.
- The Windows installer is still signed without a version, which the updater
  accepts because `requireSignedVersion` is off. Left off: turning it on would
  refuse that file.
- Not shown: a notarized Developer ID bundle, Windows, and whether the relaunched
  app comes to the front, because this Mac's screen was locked. Tauri 2.12.6
  relaunches with `open -g`, which does not ask for focus, while tao still
  activates the app as it starts. 1.0.86 users updating to this release relaunch
  the old way.
- The four facts about the updater's install path were read again in 2.14.1 and
  hold. `install` now verifies the bytes a second time.

## D-17. Advisories after the move (item 6)

`cargo audit` (installed in scratch): 21 vulnerabilities to 15, 14 warnings to 6.
All six `zip` advisories and the five `unic-*` notices are gone. The 15 left were
all there before: `quinn-proto`, `quinn-udp` and `quick-xml` are not compiled into
any shipped target, while `cookie`, `url` and `serde_json` (five advisories) are.
Not acted on: they are outside this item.

## D-18. Android was compiled, not run (item 6)

The unsigned universal APK built for all three processors with CLI 2.13.1, with
the same three permissions as before. `MainActivity.kt` now names wry 0.58.2 after
its install order was read again: wry sets its web view client, then its chrome
client, in one main-thread task, so the location client still lands in front.

- Owed: the guard on that comment also asks for the emulator's refusal and
  approximate-location paths. No emulator was allowed in this run.
- The no-third-party-frame rule stays. wry now labels a message with the sending
  frame's own origin on recent WebViews, but it still injects its scripts into
  every frame, and older WebViews keep the old behavior.

## D-19. The iOS build needs no swift shim, and the privacy list is unchanged (item 6)

Two unsigned release archives were made, each from an empty
`src-tauri/target/aarch64-apple-ios`: one with only the `xcodebuild` and `xcrun`
shims, one with the `swift` shim as well. Both built, and in both every swift-rs
library reports platform 2 and the app reports platform IOS. swift-rs 1.0.9
handles Xcode 27 itself, so the `swift` shim's removal condition is met. The other
two are still used.

The two binaries were measured again with `nm -u`: the app has the same five
names as D-09, the widget none. The manifests and their test did not change. The
built app's `Info.plist` holds the scene manifest, the URL scheme and the
background mode as before.

- Not shown: a signed archive, or a launch. A release-only crash like 1.0.31's
  can only be ruled out on the user's iPhone.

## D-20. Android still misses the mid-glide reset now and then, and it ships as a known limit (item 1)

Decided by the orchestrator at the deploy stage, on the Tester's Android emulator
errand (QA finding A-1, Low). The user delegates accept-or-defer calls on Low
findings and asked for one fix round, not a loop; that round was spent on D-06.

- Measured on `sr-api36-phone` (API 36, WebView 133), a release-profile APK of
  `0c9221ea`: a tab left while a smooth jump is still gliding opened at its top
  in 107 of 110 tries and 185px down in 3 of 110 (once with real taps, twice
  scripted). 185px is as far as that page scrolls, so a taller page could open
  further down. The published 1.0.86 opened off its top in 6 of 6 tries on the
  same emulator.
- Every other way into a tab (the nav, Search, a species link) opened at its top
  on Android, and desktop Chromium and WebKit read 0 in every try (D-06).
- Cause, from one recorded miss: the reset's own scroll event used up the single
  second reset, and the glide's leftover movement landed about 0.4 s later.
- Not fixed in this release, because the fix that follows from the cause keeps
  the listener armed for longer, and an armed listener is what undoes an
  arrival's own scroll (D-06, "tried and not kept"). Proving a wider window safe
  needs another Android build and emulator round, for a state reached only by
  changing tabs inside a glide.
- The exact fix and its place: in `frontend/src/lib/useTabScrollReset.ts`, the
  one-time scroll listener should not count a scroll event that reads offset 0
  (the reset's own), and should stay armed until it has seen a non-zero offset
  or a short bound passes (the miss arrived at about 0.4 s), standing down on a
  touch, wheel or key press and on any arrival's landing. The check owes an
  Android row, since desktop Chromium does not reproduce it even with its main
  thread six times slower.
- What would reverse this: a user report of a tab opening partway down on
  Android, or the same miss measured on an iPhone, iPad, Mac or Windows build.
- S-1 (security report) is discharged by the same errand: with precise location
  granted, the app's own page got a position and pages from five other origins
  in the same web view were refused with no permission request, under wry 0.58.2.

## D-21. The user's own data is replaced in every tracked record, mockup and test (user direction, 2026-12-24)

- What happened: the closeout's scan of this run's records against the stored
  backup found a real checklist id in an old `DECISIONS.md` entry. A scan of
  every tracked text file then found the same kind of value in older run
  folders, mockups and tests, all written before the made-up-id rule
  (CLAUDE.md, Environment, v1.0.78 and v1.0.80): real checklist and location
  ids, the names of places the user reports from, six quoted checklist
  comments, two of the user's own named-bird tags, and a list of the regions in
  the backup. The user asked for all of it to be cleared.
- What was done: each value was replaced with a made-up one, the same value by
  the same replacement everywhere (ids above eBird's live numbering, place
  names of the same length where a test depends on it). 85 files changed and no
  shipped file is among them. After it: the frontend suite, lint, typecheck and
  the backend suite pass, apart from the local-only Life Lists timing row,
  which failed with this Mac at a load above 400 from another session's
  simulator and reads no file this change touched.
- How it was checked: the scan was run again over every tracked file. What
  still matches is one of four kinds, each left on purpose:
  - public reference data (NOAA station names, atlas block names, a county
    outline coordinate);
  - the app's own weather and tide block wording, which the user's comments
    hold because the app wrote it;
  - made-up test rows whose common species, year and state happen to match;
  - three shipped files and one generated pair, listed next.
- Left for the next release, because each is a shipped file or is generated
  beside one: the place search placeholder in `WeatherForecastPanel.tsx`, the
  widget sample rows in `SampleData.swift`, the widget fixture and its inputs
  (`widgetRows.fixture.json`, `widgetRows.fixtureInputs.ts`), and an example
  list in a comment in `regionNames.ts`. They hold three public hotspot names
  and four region codes, no id and no private place. Changing them changes the
  shipped app, so it takes a version.
- Not changed: mockups are still set in the same part of the world at the
  level of city and county names, and tests still use real county names where
  the county lookup needs them.
- Not done, and the user's decision: git history still holds every replaced
  value, and the repository is public. Removing them means rewriting the
  public history, which changes every commit id, the release tags and the
  commits F-Droid's recipe names for each version.
- The mapping from real to made-up values is not in the repository.
