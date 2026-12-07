# QA Report: First-run setup flow

**Date:** 2026-12-06
**Test Runner:** vitest (frontend), with pytest (backend) and the real-engine verify gate (`website/tools/verify/`)
**Verification tier:** 2, Full weave
**Result:** PASSED after attempt 2. No new failure, and every acceptance row that applies is met. Attempt 1 handed back NEEDS FIX for the held Android location group (QA-99 failed on the emulator); the fix (decision D-35) was verified again on both API 36 images and QA-99 now holds, Partial on emulator evidence like every Android device check. The attempt-1 record is kept below with each outcome marked; attempt 2 is its own section at the end

Branch `first-run-setup-flow`, sixteen commits on `5c97bc74`: the eleven the Engineer made first (`3cb2651f` to `b8739062`), the two copy fixes made after attempt 1 (`43ef83bc`, `8446a318`), and three of mine (`df4cfc6c`, `73472dbc`, `a2787110`), which touch only the verify tooling and the CI job bound. Nothing pushed, tagged or bumped. `ANDROID_LOCATION_BRANCH` is `'B'` on the branch; every Android location result below was taken in a scratch copy with the held group applied, never on the branch.

## Verification scope

`weft-scope classify` set the floor: TIER 2, classes copy, style, logic, interface and security-surface, triggers deletion-rename, ci-deploy and runtime-data, 120 files against base `5c97bc74`. No escalation was needed and nothing was de-escalated. The baseline check printed `new=0 known=0 resolved=0`.

What ran, all on the developer Mac:

| Check | Where | Result |
|---|---|---|
| Full vitest suite | branch, at `b8739062` and again at `73472dbc` | 596 files passed, 5 skipped; 13,732 tests passed, 10 skipped; both runs |
| `npm run typecheck`, `npm run build`, `npm run lint` | branch | each exit 0 |
| Backend pytest | branch | 2,085 passed |
| `cargo check --locked` | branch | exit 0 |
| `website/tools` unit tests | branch | 19 passed |
| Setup-flow harness as the Engineer committed it, gate runner, Inter and SF | branch | 2,343 checks green at full speed (244 s) and at `SR_VERIFY_SLOW_MS=300` (252 s) |
| Setup-flow harness with QA's legs, gate runner, Inter and SF | branch | 2,966 checks green at full speed (368 s) and at 300 ms (376 s); `--expect-broken` ends HARNESS DISCRIMINATES with every one of the eight legs failing |
| `rest` shard (eight harnesses) | branch | all eight green |
| `hotspot-reports-pigeon` shard | branch | both harnesses green (386 s and 111 s) |
| Family Tree harness, leg 1, each engine | branch | 8 checks green in Chromium and 8 in WebKit |
| Full vitest suite and `npm run build` with the held Android group applied | scratch copy of `df4cfc6c` | 598 files and 13,751 tests passed, 11 skipped; build exit 0 |
| Setup-flow harness under branch A at 300 ms, Inter and SF | scratch copy | 3,407 checks green (405 s) |
| Held items P1 to P5 applied on top, every published-claims guard | scratch copy | 41 files, 568 tests passed, 4 skipped |
| Release APK under branch A, emulator checks, network record | scratch copy | see "Location on Android" |

Skipped, each on purpose:

- **The Family Tree harness's legs 2 to 18** were not run locally. They are the four longest shards (50 to 70 minutes each as bounded in CI), the build changes one line in that harness (how it clears the first-run screen), and leg 1 exercises that line in both engines. GitHub runs all of them on the first push.
- **`weatherStatsLinearity` under full-suite load** was not chased. Alone it passes (12 rows, 548 ms). The build changes no weather-statistics file, and both of my full-suite runs passed with it. The Engineer's one timeout is a timing flake under load, not this build's.
- **Timing suites** were judged from full-suite runs with no other compile running. The Android emulator was running beside two of the harness rehearsals; nothing failed, and the harness budget was set from those readings.
- **Held item P7** (the three F-Droid changelog files) refuses to apply until the version code is 1000084, by design. Its guard was not run.
- **No physical device, no other machine, no connected browser.** Rows marked [D] are Partial with the steps the user would take.

## Test Results

- **NEW failures: none.** KNOWN pre-existing failures: none. RESOLVED baseline entries: none.
- Full vitest at `b8739062`: 596 files passed, 5 skipped; 13,732 tests passed, 10 skipped. The skips are the suites' own conditional rows, unchanged by this build.
- The first scratch-copy vitest run showed one failure (`BirdingStatsTaxonomyBatch.test.tsx`, "Denied ID" on a maplibre worker file). It was mine: the scratch copy's `node_modules` was a link to the checkout's, which Vite's file-serving guard refuses. With the scratch copy given its own dependency folder the suite passed in full. Not a defect.
- The first branch-A harness run ended "FAILED: 1" with every check green: the answered walk measured 360 inset checks against 272 declared, a count my leg had not declared for a configuration that gains insets only under A. Fixed in `73472dbc`; the re-run is the 3,407-check result above.

## Acceptance Criteria Verification

Evidence keys: **V** is the full vitest suite on the branch with the suite named; **E** is the setup-flow harness (both engines, Inter and SF, 320 by 640 and 640 by 360 at 200% text, full speed and 300 ms); **A** is the scratch copy with the held Android group applied; **R** is a read of the diff or the run's records.

### A. When the flow opens by itself

| QA | Result | Evidence and notes |
|---|---|---|
| QA-01 | Pass | V `lib/setup/setupLaunch.test.ts` (the full product of the three inputs opens in exactly one cell). E leg 8, the control: with nothing saved the flow opens, both engines |
| QA-02 | Pass | V. E leg 8 with an eBird key only. The OpenWeather-only case is vitest alone |
| QA-03 | Pass | V. E leg 8 with an eBird backup only. The Macaulay-only case is vitest alone |
| QA-04 | Pass | V. E leg 8 with the marker |
| QA-05 | Pass | V: the marker is the earlier version's `welcomeSeen` key, spelled in one shipped file, and only the value `true` counts |
| QA-06 | Pass | V: a rejected file-status read and a rejected key read each keep it closed. E leg 8: the file-status read answered with an error, and the key read rejecting, both engines. The Welcome screen's component is deleted. See finding 5 for the keys route answering an error status, which the schema records as non-action S-4 |
| QA-07 | Pass, on real-engine evidence | No vitest row mounts `App` (finding 4). E leg 8 watches every DOM commit from the first script until the launch frame releases the page, in five closed cases and both engines: the flow's panel is in the document in none of them, and the same observer sees it in the control |

### B. The shape of the flow

| QA | Result | Evidence and notes |
|---|---|---|
| QA-08 | Pass | V `SetupFlowHost.test.tsx` |
| QA-09 | Pass | V `setupFlow.test.tsx` |
| QA-10 | Pass | V `ClosingStep.test.tsx`. E: the closing step drawn with rows in place, not in place, arriving, never asked and with the prompt open |
| QA-11 | Pass | V `SetupFlowHost.test.tsx` |
| QA-12 | Pass | V. E leg 3: with Documentation open above the flow one Escape closes Documentation only; the same for Search |
| QA-13 | Pass | V `setupFlow.test.tsx`, against an App-shaped shell rather than `App` (decisions D-27) |
| QA-14 | Pass | V `setupLaunch.test.ts` (`markSetupSeen` writes exactly `true`) |
| QA-15 | Pass on the branch for every configuration but Android; Pass for Android in A | V `setupSteps.test.ts`, `platformGates.test.ts`. E: web on plain HTTP walks six steps with no location step, in Chromium and now in WebKit. On the branch (B) the Android step is absent by decision D-01 |
| QA-16 | Pass | V `setupSteps.test.ts`. E: the Mac and iPhone walks |
| QA-17 | Pass | V. E: the plain-HTTP walk ends at the closing step after the OpenWeather step |
| QA-18 | Pass | V `setupSteps.test.ts`, `androidReadings.test.ts` |
| QA-19 | Pass | V `WelcomeStep.test.tsx` |
| QA-20 | Pass | V `setupFlow.test.tsx`. E leg 3: focus on the heading after Back |
| QA-74 | Pass | V `setupSteps.test.ts`. E: each walk's step list and total is printed and checked (web 7, plain HTTP 6, Mac 8, Windows 7, iPhone 9, Android 6 under B and 7 under A) |
| QA-75 | Pass | V `needMark.test.tsx`, `fileSteps.test.tsx`. E: the marks on one line at both sizes |
| QA-76 | Pass | V `setupSummary.test.ts`, `ClosingStep.test.tsx` |
| QA-77 | Pass | V `setupFlow.test.tsx`. E: the unanswered walk reaches the closing step in every configuration |

### C. Consent, and D. Location step

| QA | Result | Evidence and notes |
|---|---|---|
| QA-21 | Pass | V `setupFlow.test.tsx`, `setupActionsSingleSite.test.ts` |
| QA-22 | Pass | V |
| QA-23 | Pass, with a recorded limit on the Mac | V. On the Mac the step cannot read the permission while `MAC_LOCATION_READ` is `false`, so "already allowed" is never shown there (finding 3, decision D-07) |
| QA-24 | Pass | V `location.permission.test.ts` |
| QA-25 | Pass | V. E: a refusal in the web walk shows the refused sentence in the assertive region |
| QA-26 | Pass | V |
| QA-27 | Pass | E leg 6, both engines: geolocation is not called before the yes and is called once after it, with a granted and a refusing context, and no request carried the made-up position |
| QA-84 | Pass | V `location.permission.test.ts`, `ClosingStep.test.tsx`. E: the Windows step waiting on a held answer, the closing step with it open, and the step once it arrives |
| QA-85 | Pass | R. Before the yes: "Windows decides. Saying yes here asks Windows whether SnowRaven may use location. Windows answers from its own location setting, and depending on your version of Windows it may ask you first. SnowRaven cannot see that setting without asking, so this step asks each time setup runs." After an allowed answer: "Location is on." and "Every location control in SnowRaven checks with Windows again when you press it, so nothing more is needed here once the setting is on." Each sentence is true on a Windows that shows a prompt and on one that does not; none says Windows will ask and none says it will not. The state between the two said Windows was asking in attempt 1 (finding 2); it now names no prompt (D-36) and is drawn in the built app (see "Attempt 2") |
| QA-86 | Partial (device) | Not run, by the device rule. Steps for the user, if they choose to look: on a Windows machine with a fresh install, walk setup to the location step, press the yes, note what Windows showed and what the step then said |
| QA-87 | Pass | V `androidReadings.test.ts`, `platformGates.test.ts` |

### E. iCloud Sync step

| QA | Result | Evidence and notes |
|---|---|---|
| QA-28 | Pass | V `ICloudStep.test.tsx` |
| QA-29 | Pass | V |
| QA-30 | Pass | V |
| QA-44 | Partial (device) | The developer Mac is not signed in to iCloud. Steps for the user: on a second Mac, iPhone or iPad with nothing saved and iCloud Sync already on elsewhere, open the app; confirm setup opens, each file step shows the iCloud line, the iCloud step's yes brings both files, and the closing step reads them as in place without a relaunch |
| QA-80 | Pass | V `fileSteps.test.tsx`. E: both file steps drawn with a sync reading, the longest label a record can give, inside the content box at 320 px and 200% |
| QA-81 | Pass | V `ICloudStep.test.tsx`. E leg 7 (a late iCloud answer) |
| QA-82 | Pass | V `icloudAfterImport.test.tsx` |
| QA-83 | Pass | V `apiKeyStep.test.tsx`, `setupActionsSingleSite.test.ts` |
| QA-89 | Pass | V `setupDetour.test.tsx` |
| QA-90 | Pass | V `apiKeyStep.test.tsx` |
| QA-91 | Pass | V `icloudRunSentence.test.tsx`. E: the iCloud step drawn with both "earlier in setup" sentences before its yes |

### F. Alerts step

| QA | Result | Evidence and notes |
|---|---|---|
| QA-31 | Pass | V `alertsStep.test.tsx`, `setupSteps.test.ts` |
| QA-32 | Pass | V `alertsStep.test.tsx`, `alertsStepCopy.test.ts` |
| QA-33 | Pass | V |
| QA-34 | Pass | V |
| QA-35 | Partial (device) | Steps for the user, on the TestFlight build freshly installed: walk setup to the Alerts step; confirm no notification prompt appeared before the yes; press the yes and confirm the prompt appears; decline it and confirm the step and Settings both show Alerts off |
| QA-88 | Pass | V `alertsStep.test.tsx`, `alertsStepNeeds.test.ts`. E: the step drawn with all three needs open, then on, at both sizes with insets |

### G. File steps

| QA | Result | Evidence and notes |
|---|---|---|
| QA-36 | Pass | V `fileSteps.test.tsx` |
| QA-37 | Pass | V `setupPanelsGolden.test.tsx`. R: the diff to `components/setupCopy.tsx` is two added constants and no changed line |
| QA-38 | Pass | V `importSingleSource.test.ts`, `fileSteps.test.tsx` |
| QA-39 | Pass | V `dataFileImport.test.ts`, `fileSteps.test.tsx`. E leg 5: a refused file's line is the assertive region's content, and refusing the same file again changes it again |
| QA-40 | Pass | V |
| QA-41 | Pass | V |
| QA-42 | Pass | V |
| QA-43 | Pass | V |

### H. API keys

| QA | Result | Evidence and notes |
|---|---|---|
| QA-45 | Pass | V `apiKeyStep.test.tsx`, `setupSteps.test.ts` |
| QA-46 | Pass | V `importSingleSource.test.ts`, `apiKeyStep.test.tsx` |
| QA-47 | Pass | V `apiKeyStep.test.tsx` |
| QA-48 | Pass | V |
| QA-49 | Pass | E leg 6, both engines: the two key saves call only endpoints Settings' key save calls, same-origin, with 0 eBird-backed requests from the flow and from Settings |
| QA-78 | Pass | V |
| QA-79 | Pass | V `openWeatherLimit.test.tsx`, `setupFlowHelpPublishedClaims.test.ts` |

### I. Settings

| QA | Result | Evidence and notes |
|---|---|---|
| QA-50 | Pass | V `settingsSectionOrder.test.tsx`, `SettingsAcknowledgments.test.tsx` |
| QA-51 | Pass | V `setupFlow.test.tsx` |
| QA-52 | Pass | V, against the App-shaped shell (D-27) |
| QA-53 | Pass | V: the existing Settings suites pass. R: the three assertions the build changed in them replace "the callback was called" with "the files signal moved once and the callback was not called", which is the same property read at the shared import path, not a weakened one |

### Non-functional rows

| QA | Result | Evidence and notes |
|---|---|---|
| QA-54 | Pass | E leg 1 at 320 by 640 and 200%: no sideways scroll, the band inside the screen, the heading in view at the start, every control reachable and wholly in view, every box and text ink inside the content box, in Chromium and WebKit, in Inter and in SF, for every step of every configuration. The states the Engineer's harness left to jsdom are now drawn too (see "Coverage gaps") |
| QA-55 | Pass | E leg 1 at 640 by 360 and 200%, the same checks |
| QA-56 | Pass | E leg 3: focus on the heading on open and after each forward and Back; real Tab presses stay in the dialog; Documentation and Search take focus and return it |
| QA-57 | Pass | V `setupFlow.test.tsx` |
| QA-58 | Pass | E leg 5: both live regions present in the accessibility tree and empty while idle, then carrying each line |
| QA-59 | Pass | E leg 4: Tab reaches every control and each shows a focus ring, in WebKit's default tab mode and in Chromium; at 390 px every control and text field meets the minimum size |
| QA-60 | Pass | V `setupSurface.test.ts` |
| QA-61 | Pass | E leg 2: with the iPhone app class and with the Android app class and its inset variables, nothing sits under an inset band at the start, the middle or the end of the scroll |
| QA-62 | Pass | E leg 6: 884 backend requests answered inside the browser over 102 contexts, every one same-origin, 0 to eBird-backed routes, 0 to another host, every write carrying the app's request header |
| QA-63 | Pass | R: the diff changes no file under `src-tauri/capabilities/`, not `tauri.conf.json`, no entitlement and no file under `src-tauri/gen/`. Its native changes are `src-tauri/src/location.rs` (a read-only macOS command) and its registration in `lib.rs`. The Android manifest changes only inside the held group |
| QA-64 | Not yet applicable | The security review is the next stage |
| QA-65 | Pass | V `setupFlowHelpPublishedClaims.test.ts`, `helpToc.test.ts`, `HelpDocs.test.tsx` |
| QA-66 | Pass | V `statementsPublishedClaims.test.ts` |
| QA-67 | Pass | R: under `website/` the diff touches only `website/tools/verify/`; it touches nothing in `README.md`, `PRIVACY_POLICY.md`, `appstore/` or `fastlane/`. `ACCESSIBILITY.md` and `docs/HELP.md` change, as the PRD asks |
| QA-68 | Pass | R: the table naming each set and what it draws is in `schema.md` (the "Pictures (FR-68)" passage); decision D-40 now names that table as the record. I did not reopen the App Store or website frames. The F-Droid frames were reopened for QA-104 |
| QA-69 | Pass, for what ran | The harness prints a passing slow-frames check in both engines (a frame callback 303 to 312 ms after it was asked for), names the face of each measurement, and reads tracked files only. Of the existing harnesses, the `rest` shard, the `hotspot-reports-pigeon` shard and Family Tree leg 1 ran green; Family Tree legs 2 to 18 were not run locally |
| QA-70 | Partial (device) | Steps for the user, on the TestFlight build freshly installed: confirm setup opens at launch; confirm no location prompt appeared before the location step's yes; press the yes and confirm iOS's prompt appears; allow it and confirm the step reads as allowed |
| QA-71 | Partial (device) | Steps for the user: at your own text size, walk every step; on each, scroll to the top and confirm nothing sits under the status bar or the Dynamic Island |
| QA-73 | Not yet applicable | No version bump in this stage (D-02) |

### K. Location on Android

| QA | Result | Evidence and notes |
|---|---|---|
| QA-72 | Partial (emulator), nothing failing | A fresh install opens the flow at step 1 of 7 with no Alerts or iCloud step; the demo file imports through Android's picker; the steps run in order to the closing step; at system font scale 2.0 every step arrives at its top. `measurements/android-location/screens/flow-*.png` |
| QA-92 | Pass in A | V in the scratch copy: `androidLocationSurfaces.test.tsx`, with the constant mocked to the other value for the second half. On the branch the same suite pins B |
| QA-93 | Pass in A | V in the scratch copy: `location.android.test.ts`, `location.permission.test.ts`, `androidReachableCalls.test.ts`. Attempt 1: in the built app a refusal never reached its sentence (finding 1). Attempt 2: the refused sentence was read on screen, word for word with source, on both images |
| QA-94 | Pass in A | V in the scratch copy: `androidProjectPins.test.ts`. R: the held flip adds no file under the Android project's source |
| QA-95 | Pass | R: `measurements/android-location/qa-95/universalReleaseRuntimeClasspath.txt`, read with Gradle: no geolocation module, nothing from Google Play services, Firebase or Google's other proprietary families; the same coordinate set as the 2026-10-03 tree |
| QA-96 | Pass in A | V in the scratch copy: `androidProjectPins.test.ts`; on the branch the same guard requires INTERNET alone |
| QA-97 | Pass | R: `measurements/android-location/qa-97/aapt2-permissions.txt`, read from the signed APK: `INTERNET`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` and the signature-level receiver permission; nothing else |
| QA-98 | Pass in A | V in the scratch copy: `locationStep.android.test.tsx`, `setupSummary.test.ts`. E in the scratch copy: the Android walk is 7 steps, its answered walk allows and refuses through the WebView's own geolocation, and the waiting, prompt-open and allowed states were drawn with the Android insets. The harness's Android is Chromium with the app's classes, not the Android WebView's prompt handler, so its refusal says nothing about finding 1 |
| QA-99 | Partial (emulator), nothing failing | **Failed in attempt 1** (finding 1: a refusal or an approximate grant looped until the app's process died). **Attempt 2, after D-35:** on both API 36 images every press started Android's permission screen at most once; a refusal shows the Android refused sentence and no second yes; an approximate grant reads "Location is allowed." with no second dialog; the same process id throughout; no kill, death, crash or ANR line. Counts per path and per image, and seven probes, are in "Attempt 2". The allow path of attempt 1 stands |
| QA-100 | Partial (emulator); the release-stage half is open | R: the run's record holds the images, the WebView package and version, the throwaway signer and the names by process for each reading. `DECISIONS.md` and the dated message to the user belong to the release; the three lists are in this report for the Orchestrator to relay |
| QA-101 | No decision owed by the stop rule | R: no Google name during a fix other than the autofill query, and nothing unattributed. The held patches leave the policy's existing Google sentences byte-identical (checked by diff in the scratch copy). Attempt 2: reading 5 (an approximate fix) did not fire the stop rule either, and the held paragraph's fourth sentence now reads in the form the record supports (see "Attempt 2") |
| QA-102 | Pass | R: `held/android-location/` holds the policy paragraph's patch for both files with its guard in the same patch, and its before-and-after page. `apply.sh` applied cleanly to the scratch copy and its guards passed there. Nothing under the published paths changed on the branch |
| QA-103 | Pass, as far as this stage can read it | V: the guard is green on the branch (B beside the old paragraph) and in the scratch copy (A beside the new one). "At every commit on `main`" is settled only when the group lands as one commit |
| QA-104 | Partial: retaken and held, not yet shown or committed | R: all twelve frames were looked at; frames 2 to 6 of both sets draw no location control. The two retakes are in `held/android-location/pictures/` with the published pair beside them. Showing them to the user and committing them before the tag is the release's part. Attempt 2: the fix changes nothing the two frames draw, so they stand |
| QA-105 | Pass in A | V in the scratch copy: the held Help patch's guard |

**Totals.** 105 rows. 87 pass on the branch (some with a note in their row). 6 pass only in the scratch copy with the held Android group applied (QA-92, 93, 94, 96, 98, 105), as the landing order intends. 9 are Partial: five device rows for the user (QA-35, 44, 70, 71, 86), two on emulator evidence with nothing failing (QA-72, and QA-99 since attempt 2), and two whose release-stage half is open (QA-100, 104). None fails (QA-99 failed in attempt 1). 2 are not yet applicable (QA-64, 73). 1 records that no decision was owed (QA-101).

## Coverage gaps (decisions D-32): what was looked at in a real engine

Every state D-32 left to jsdom was a text-bearing state of a step whose layout the acceptance rows measure, so each owed a real-engine look. I added them to the harness rather than looking once by hand, because a one-time look does not hold the next change. All are measured at 320 by 640 and 640 by 360 with 200% text, in both faces, with the six layout checks per step (and the three inset checks where the configuration has insets):

| State | Configuration | Result |
|---|---|---|
| The location step waiting on an answer, the closing step with the prompt open, the step once the answer arrives | Windows; Android under A | Green |
| The Mac's location yes | Mac | Green |
| A file step with a sync state (the eBird step with "In iCloud, not downloaded here" and its origin line; the Macaulay step with the label in its file line) | Mac | Green. The longest label drew inside the content box at 320 px and 200% |
| The iCloud step at its tallest (both "earlier in setup" sentences, before the yes) and once on | Mac | Green |
| Alerts with all three needs open, and on | iPhone, with insets | Green |
| The closing step's row states: in place, not in place, arriving, never asked, prompt open | Mac, Windows, iPhone | Green |
| Documentation and Search opening above the flow, taking focus, closing on one Escape, returning focus | web in both engines, Mac | Green. Focus returns to the Documentation control |
| Plain HTTP | WebKit, added beside Chromium | Green. Six steps, secure context false |
| The launch (QA-02 to QA-07) | web in both engines | Green. This is leg 8, and it is the only place the mounted app's launch is measured |

Still not measured in a real engine, and why: the iPhone's own location prompt (a device row); the Android step under B (it does not exist there).

The harness went from 2,343 to 2,966 checks and from 252 s to 376 s at 300 ms, so its budget moved from 1,200 s to 1,800 s and the `setup-flow` job bound from 30 to 40 minutes, in the same commit, by the formula `verifyGateShards.test.ts` holds.

## Location on Android

All of this was taken in a scratch copy of `b8739062` (a `git archive`, not a worktree) with `held/android-location/apply.sh` applied, built in the release profile and signed with a throwaway key made in the scratch folder (certificate SHA-256 `6bf5be4b...`; the release keystore was not read). Local emulators only: Android 16 (API 36) on a Google APIs image and on an AOSP image, WebView 133 on both. The full record, with its scripts, reduced device logs, per-reading tables and screens, is `measurements/android-location/README.md`. Every result is emulator evidence.

**The stop rule did not fire.** Names the app's own process asked for, the same on both images:

| Reading | Names from the app's own uid | App-owned with no name | Not attributed to a process |
|---|---|---|---|
| 1. Idle cold start | `content-autofill.googleapis.com` | 0 | 0 |
| 2. Map Explorer open, no location request | `content-autofill.googleapis.com`, `tiles.openfreemap.org`, `api.ebird.org` | 0 | 0 |
| 3. A fix (made-up point, precise, while using the app) | the same three | 0 | 0 |
| 4. Granted, no position sent, through the timeout | the same three | 0 | 0 |

Asking for a position added no name. The one Google name is the WebView's autofill query, present with or without a location request. `api.ebird.org` is one connection per reading from reading 2 on, before any location request and with no key entered; it fits the app's keyless taxonomy lookup, and its path is inside TLS and was not seen. No isolated uid opened a connection. Other processes: the resolver, and on the AOSP image the WebView package's own update check in its own process. Limits: one run per reading per image, API 36 only, on emulators.

**Who finds the position.** The app's process registers with Android's fused location provider when the WebView is asked for a position. On the Google APIs image that provider is served by Google Play services in its own process; on the AOSP image by the system's own provider over GPS. Play services opened no connection in readings 3 and 4.

**Outcome, attempt 2:** the held paragraph now carries the tighter form as its fourth sentence, with "The app itself contains no location library and no Google Play services code." as its fifth; both read true against the record (see "Attempt 2"). What follows is the attempt-1 record.

**The held policy paragraph's fourth sentence** ("Your position is found by the Android System WebView, the system component that draws the app's screens; SnowRaven adds no location library of its own and no Google Play services."):

- Its second half is true: the release dependency tree and the APK hold no location library and nothing from Google Play services (QA-95, QA-97).
- **Its first half is not true as written.** The WebView does not find the position; it asks Android's location service, and whatever serves that service on the device finds it.
- The tighter form already offered in `held/android-location/02-policy-android.before-after.txt` ("Your position comes from Android's own location service, asked through the Android System WebView...") is supported by the record. One thing for the user to weigh: on a device with Google Play services, Android's location service is served by Play services (the device's copy, nothing SnowRaven adds), so a reader could take "no Google Play services" to mean that service plays no part.
- I changed no policy text.

**QA-99 failed in attempt 1: refusing location, or choosing approximate, ended with the app's process dying.** This is finding 1 below, with its reproduction. The allow path worked as specified. **Outcome, attempt 2: fixed by D-35 and verified again on both images; see "Attempt 2".**

**The two pictures.** Retaken from that build with the demo dataset, at the published sizes, with the published pair copied beside them and a note of every pixel difference:

- `held/android-location/pictures/phoneScreenshots-1.new.png` (1080 by 2400) and `phoneScreenshots-1.published.png`
- `held/android-location/pictures/tenInchScreenshots-1.new.png` (2560 by 1600) and `tenInchScreenshots-1.published.png`
- `held/android-location/pictures/README.md`

Each retake differs from its published frame only in the button row (the location button added, the pin button one slot left), plus 229 pixels of live map-tile variance on the phone frame. Nothing was written under `fastlane/`. I opened the phone retake and it shows the location button in the row.

**The step's words by Android version.** Only API 36's dialog could be seen: the API 26 and 30 images carry WebViews below the app's floor of Chromium 111, so the app stops at its floor message there. Read against the schema's table, the step's sentences, Help's held sentence and the policy's version sentence name no choice as certain, so they read true on Android 8 to 11 and on 12 and later. That is a reading of the text below API 36, not an observation.

**Seen in the installed app:** four of the five location controls of FR-84. The Targets chooser's "My location" needs an eBird key to reach and no key was entered, so it was read in source only.

## The Mac's location read (decision D-07)

Not measured. `MAC_LOCATION_READ` stays `false` and the item is deferred, which the brief accepts.

What I found in the bounded attempt, without running a probe:

- The check itself needs no sudo on this macOS (27.2.1): the Location Services client list is readable by the signed-in user.
- This Mac already holds a Location Services row for the installed SnowRaven, so the "never asked" state the measurement needs cannot be produced here without resetting that app's own state, which the brief rules out.
- A build that carries the app's own identity needs the release signing identity.
- A throwaway-identifier probe was not run: it has no control that would show a prompt had it been raised, and it would leave a row I cannot remove.

Procedure for whoever takes it at the deploy stage: on a Mac where SnowRaven has never asked for location, install the signed build, open Settings' setup re-run, arrive at the location step without pressing the yes, and confirm (1) no prompt appeared and (2) System Settings, Privacy and Security, Location Services lists no SnowRaven row. If both hold, the constant flips in the commit that records the macOS version.

## The Settings sentence (work item 5)

**Outcome, attempt 2:** the sentence now reads as the suggested after (decision D-38, commit `43ef83bc`), and is measured in the built app on plain HTTP in both engines (see "Attempt 2"). What follows is the attempt-1 record.

The sentence is the Setup section's, in `frontend/src/lib/setup/setupShellCopy.ts`, the arm shown when no step asks (the web version on plain HTTP):

- **Before (as built):** "Walk through setup again: your two data files, your API keys. It shows what is already in place and removes nothing."
- **Suggested after (the Engineer's):** "Walk through setup again: your two data files and your API keys. It shows what is already in place and removes nothing."

It is still true after this build: on plain HTTP the flow is the two file steps and the two key steps between the welcome and closing steps, and a re-run removes nothing (QA-51). The suggested change is grammar only. I did not edit it.

One neighbor, seen on the way: in a secure context the web version's sentence ends "and the permissions and opt-ins on this server", though the one thing asked there is the browser's own location permission, which belongs to the browser and not the server. Also true enough to ship; flagged for the same look.

## Findings

These are the attempt-1 findings, each with its outcome. Finding 1 failed an acceptance row and blocked the held Android group until D-35. Findings 2 to 5 failed no row. Each was reported, not fixed; no app code was changed by QA. Findings 6 to 11, from attempt 2, are in the "Attempt 2" section.

**1. On Android under branch A, refusing location, or choosing approximate location, ends with the app's process dying (QA-99; FR-85, FR-88). Blocks the held Android location group. Does not touch the branch as committed.**
- **Outcome, attempt 2: closed.** The held group's `MainActivity.kt` now answers the WebView's location question itself, in front of wry's client (decision D-35). Both reproductions below were run again on both images from a fresh build: one request per press, the refused sentence shown, an approximate grant accepted, the same process throughout. See "Attempt 2".
- Where: the release-profile APK built from the scratch copy with the held group applied, on both API 36 emulator images, from the flow's location step and from the Map Explorer's location button. Six tries, six times.
- Reproduction (refusal): fresh install; walk setup to the location step; press "Allow location"; on Android's dialog press "Don't allow".
- Expected: the step shows the Android refused sentence and no second yes (QA-98, QA-99).
- Observed: Android's dialog opens again within about 15 ms with no press in the app. On a second "Don't allow", Android fixes the refusal and answers every request at once; requests then repeat about ten a second (202 to 205 in each run) with Android's permission screen holding the foreground, until Android kills its permission controller for `rapidActivityLaunch` and the app's process dies. On the next launch a single "Allow location" goes straight to the same loop and death.
- Reproduction (approximate): fresh install; location step; "Allow location"; choose Approximate and "While using the app".
- Observed: an unasked "Change SnowRaven's location access from approximate to precise?" dialog; "Keep approximate location" starts the same loop and death. An approximate-only grant never gives a position.
- Evidence: `measurements/android-location/refusal-loop/*.txt` (reduced device logs, one per run) and `measurements/android-location/screens/second-dialog-*.png`, `flow-during-the-request-loop.png`. I read one log (204 request starts in 42 seconds, then the kill and "has died") and one screen.
- What is and is not known about the cause: the app's own code asks once per press (`getCurrentLocationAndroid` in `lib/location.ts`, one `getCurrentPosition` in one promise). The prompt handler in wry 0.55.1 (`RustWebChromeClient.onGeolocationPermissionsShowPrompt`) launches Android's request whenever the app does not hold both the coarse and the fine permission; nothing in it stops a repeat after a fixed refusal, and a coarse-only grant can never satisfy its entry check, which is why approximate behaves as a refusal. What calls that handler again after each answer was not established: a release build logs nothing from it. The precise, while-using-the-app path made exactly one request in every run.
- Consequence for the copy: the step's "it asks in its own prompt", Help's held sentence and the policy paragraph's "you answer there" are true today only for a user who allows precise location.
- Not decided here: whether this is fixed inside the held group before it lands, or the group waits. The second is the user's call, because Android location in this build was their decision.

**2. The waiting state says the system is asking in a prompt, on systems that may show none (FR-70, FR-88). Not blocking.**
- **Outcome, attempt 2: closed.** The state now reads "Waiting for <system> to answer. You can keep going; the answer is taken whenever it arrives.", announces its lead, and the closing row reads "Still waiting for an answer." (decision D-36, commit `43ef83bc`; the Alerts step's waiting box the same way, D-41, `8446a318`). Verified in the built app; see "Attempt 2".
- Reproduction: Windows configuration, location step, press the yes while the answer is pending (the harness rows named "windows ... states"). Android under A is the same.
- Observed: "Waiting for your answer. Windows is asking in its own prompt. You can keep going; the answer is taken whenever you give it." The announcement is "Waiting for your answer in the system prompt." and the closing step's row reads "The prompt is still open."
- Expected: FR-70 has the Windows step say neither that Windows will ask nor that it will not, and QA-85 holds the sentences before the yes and after the answer to that. The state between them says Windows is asking. On a Windows that answers from its setting with no prompt, the state is brief, and for that moment it is untrue.
- The build follows the design spec here (its waiting state takes "the platform's name"), so this is a design question, not a build error. A wording that names no prompt ("Waiting for Windows to answer.") would be true on both.

**3. With the Mac's read off, the Mac step cannot say "already allowed" (FR-25, by decision D-07). Not blocking.**
- **Outcome, attempt 2: the untrue sentence is closed; FR-25 on the Mac stays Partial by D-07.** With the read off the step now says "If macOS has not asked you before, it shows its own prompt, and you answer there. Saying yes here asks macOS whether SnowRaven may use location." (D-37). A Mac that already allowed is still offered the yes until the read is measured.
- Reproduction: Mac configuration with location already allowed, open setup from Settings, go to the location step.
- Observed: the step offers its yes and says "macOS shows its own prompt, and you answer there. Saying yes here only raises that prompt." On a Mac that already answered, the yes raises no prompt and then reports the stored answer.
- Expected by FR-25: the step says location is already allowed and offers no yes. The schema's S-9 table states this cost of the default plainly. It closes when the measurement above is taken.

**4. The schema's app-level launch suite was not written. Not blocking; covered another way.**
- **Outcome, attempt 2: recorded as a decision** (D-39: leg 8 stands in for the suite).
- Schema 20.1 names `components/setup/setupLaunchApp.test.tsx` for QA-06 and QA-07. The file does not exist, no vitest row mounts `App`, and no decision records leaving it out. Before my leg 8, nothing measured that the mounted app keeps the flow out of the document on a returning launch.
- Leg 8 now measures it in both engines on every CI run of the `setup-flow` shard, and its forced defect fails 10 of its 12 checks. A vitest row would run sooner in the loop; whether to add one is the Engineer's call.

**5. A keys route that answers an error status reads as "no key", so the flow can open (FR-04; schema non-action S-4). Reproduced, already recorded.**
- Reproduction: web version, no file, no marker, the keys route answering HTTP 500. Observed in both engines: the flow opened.
- This is the schema's written non-action: `WebStorage.getApiKey` returns `null` for a non-OK answer, so the launch check cannot tell it from no key. FR-04's words ("the key read rejects") are met, and leg 8 checks the rejecting case. The schema names the fix (a keys-status read for the launch check). I record that it reproduces; leg 8 prints it as a measurement and does not gate on it.

## Commits added by QA

| Commit | What |
|---|---|
| `df4cfc6c` | `test(verify)`: the states only jsdom had, plain HTTP in WebKit, the Documentation and Search layers, the launch leg; the harness budget to 1,800 s and the `setup-flow` job bound to 40 minutes |
| `73472dbc` | `test(verify)`: an answered walk with insets declares its inset checks |
| `a2787110` | `test(verify)`, attempt 2: the reworded waiting states on the web, the iPhone and the iPad, the Mac's ask sentence, Settings' sentence on plain HTTP; a browser per configuration; the harness budget to 2,100 s and the `setup-flow` job bound to 45 minutes |

Files: `website/tools/verify/verify-setup-flow.mjs`, `website/tools/verify/run.mjs`, `.github/workflows/pipeline.yml`. Nothing under `pipeline/first-run-setup-flow/` is staged or committed.

## What could not be verified

- Every [D] row: QA-35, QA-44, QA-70, QA-71, QA-86 (steps above), and the Android rows, which are Partial on emulator evidence by standing decision.
- On Android: in attempt 1 the refused sentence and any working approximate state (finding 1 prevented both; both were seen in attempt 2); the dialogs of Android 8 to 11 (no image there can run the app); the Targets chooser's "My location" in the installed app (it needs a key).
- The Mac's location read (above).
- Family Tree harness legs 2 to 18, locally.
- QA-64 and QA-73, which belong to later stages.
- Held item P7's guard, until the version code moves.

## Known Limitations

- The `.sr-setup-sync` line on a file step renders only when the stored file's record carries an upload time; a file this device pushed itself shows no sync line until a reading with a time arrives. Seen while building the Mac states leg (`components/setup/steps/FileStep.tsx`). It reads as intended, so it is an observation.
- Three things the Android check saw through `uiautomator`, none verified as a defect: at first launch its tree listed the covered tab's controls beneath the flow; overlays opened after load (the re-run flow, Help, the More sheet) did not appear in its dump at all, which suggests the dump is stale rather than the app wrong; and a hidden status node kept "eBird backup saved." through later steps (attempt 2 saw the same shape after a location refusal, finding 10). The flow is `aria-modal` with a focus trap, and the browser harness reads its live regions empty while idle. Worth one TalkBack look on the emulator at the next Android pass.
- On the Google APIs emulator image an approximate-only grant gave the timeout sentence in three of ten presses of the Map Explorer's location button (finding 9; `measurements/android-location/README.md`, "The timeouts on the Google APIs image"). The state shown was true each time.
- The Alerts step's "Notifications" item says iOS will ask in two states where it will not (finding 6; `frontend/src/components/setup/steps/AlertsStep.tsx`, the last branch).
- Decision D-14 stands unmeasured: Try again remounts a fresh lazy body, and a real engine may keep a failed chunk failed. No harness leg forces a failed chunk.

## Attempt 2 (re-verification after the fix)

Scoped to what changed: the Engineer's two commits on the branch (`43ef83bc`, `8446a318`: copy only, decisions D-36 to D-41) and the changed held Android group (a location prompt in `MainActivity.kt`, D-35). The attempt-1 sections above stand as written, with each finding's outcome marked in place. QA added one commit, `a2787110`, to the verify tooling. This was the first re-verification after a needs-fix hand-back.

**Result of attempt 2:** PASSED. QA-99 holds on both emulator images; every copy row is green in the built app in both engines, at both sizes and in both faces; the suites are green on the branch and in the scratch copy with the held group applied. Six findings, none failing a row and none blocking.

### Suites at HEAD

| Check | Where | Result |
|---|---|---|
| Full vitest | branch, at `8446a318` and again at HEAD `a2787110` with nothing else running | 596 files passed, 5 skipped; 13,732 tests passed, 10 skipped; both runs |
| `npm run typecheck`, `npm run build` | branch, at `8446a318` and at `a2787110` | each exit 0 |
| The guards that read the gate runner, the CI workflow and the harness | branch, `a2787110` | 20 files, 699 tests passed |
| `website/tools` unit tests | branch | 19 passed |
| Setup-flow harness, gate runner, Inter and SF | branch | 3,490 checks green at full speed (447 s) and at `SR_VERIFY_SLOW_MS=300` (452 s); `--expect-broken` ends HARNESS DISCRIMINATES with all eight legs failing |
| Full vitest with the held Android group applied | scratch copy of HEAD | 598 files passed, 5 skipped; 13,756 tests passed, 11 skipped |
| Setup-flow harness under branch A, gate runner, Inter and SF | scratch copy | 3,931 checks green at 300 ms (480 s) and at full speed (475 s) |

Two things happened on the way and neither is an app defect:

- **A timing row failed once under load and passes alone.** The first scratch-copy vitest run had one failure, `lifeListsLinearity.test.ts` (a CPU-time quotient of 22.2 against a limit of 20), while the harness and an Android release build were both running (load average above 30). Alone it passed (20 rows), and the full scratch suite then passed with nothing else of mine running. The build and the held group change no Life Lists file.
- **The harness stopped at a 30 s `page.goto` timeout, twice, at the same context count.** Measured cause: one WebKit browser from this Playwright stops navigating at its 64th context, closed ones included (a bare loop of new context, navigate and close against the same server timed out at context 64 in two runs, with and without a route). The walks added in this attempt took the WebKit side of the run past 63. The harness now launches a browser per configuration and fails by name if one browser is asked for more than 48 contexts; the most any one opens is 26. This is a limit of the test tooling on this Mac, not of the app; see the convention flag.

### The copy changes, in the built app

Each row was drawn at 320 by 640 and at 640 by 360 with 200% text, in Inter and in SF, and passed the layout checks of leg 1 (no sideways scroll, every box and text ink inside the content box, the heading in view, every control reachable), plus the inset checks on the iPhone, the iPad and Android. Text is asserted against the source, not a typed copy. A platform's own words are measured in the engine that platform ships: WebKit for the Mac, iPhone and iPad, Chromium for Windows and Android, and both for the web version.

| What | Where measured | Drawn | Result |
|---|---|---|---|
| Location waiting state | web in Chromium and in WebKit | "Waiting for your browser to answer. You can keep going; the answer is taken whenever it arrives." | Green, 8 of 8; no "prompt" in the box |
| | Windows (Chromium) | "Waiting for Windows to answer. ..." | Green, 4 of 4 |
| | iPhone (WebKit, insets) | "Waiting for iOS to answer. ..." | Green, 4 of 4 |
| | Android under A (Chromium, insets), scratch copy | "Waiting for Android to answer. ..." | Green, 4 of 4 |
| Its announcement | the same walks | the polite live region carries the lead alone, the same string as the box's lead | Green in every walk above |
| The closing row | the same walks | "Still waiting for an answer.", one row, no "prompt" | Green, 16 of 16 on the branch |
| Alerts waiting box | iPhone | "Waiting for iOS to answer. You can keep going; the answer is taken whenever it arrives." | Green, 4 of 4, measured while the answer is held |
| | iPad (the iPhone walk with the sync platform reading iPad) | "Waiting for iPadOS to answer. ..." | Green, 4 of 4 |
| The Mac step with the read off | Mac (WebKit) | "If macOS has not asked you before, it shows its own prompt, and you answer there. Saying yes here asks macOS whether SnowRaven may use location." | Green, 4 of 4, and the step's layout in the unanswered walk |
| Settings' sentence, plain HTTP | web on plain HTTP in Chromium and in WebKit | "Walk through setup again: your two data files and your API keys. It shows what is already in place and removes nothing." | Green, 8 of 8: 7 lines in Inter and 6 in SF at 320 px, 3 at 640 px, ink inside its card (24 to 296 of 320), nothing clipped, the "Run setup again" control whole and inside the screen |

Not drawn: the Mac's own waiting state ("Waiting for macOS to answer."). It is the same box in the same engine as the web version's WebKit walk, with a shorter name; vitest holds its words.

### The two sentences that still say a prompt appears

Read from the components; nothing was edited.

**1. The Alerts step, "Notifications" item:** "iOS asks whether SnowRaven may send notifications at the moment you turn Alerts on. That prompt is the notification permission, and setup never asks for it any other way."

- It is on screen in one layout: the Alerts state has loaded, Alerts is off, and no answer is pending (`AlertsStep.tsx`, the last branch). It is not shown while checking, while waiting, or once Alerts is on.
- That layout does not depend on the notification permission, so the sentence shows in three states:
  - notifications never asked: true;
  - notifications already allowed and Alerts off (turned on before, then off): **untrue**, iOS does not ask again;
  - notifications already refused: **untrue**, iOS does not ask again, and the sentence sits directly under the step's own box saying "Notifications are off for SnowRaven, so checks fill the inbox but no banner is sent. Turn them on in Settings, Notifications, SnowRaven."
- The step holds the permission's state (`snap.permissions.notifications`), so it could tell the three apart.
- A second point in the same item: it says "iOS" on an iPad. The item list is a constant; the waiting box beside it says "iPadOS" there.

**2. The iPhone and iPad location step, first item:** "iOS shows its own prompt, and you answer there. SnowRaven asks for While Using the App only, never Always." (iPadOS on an iPad; this one does follow the device.)

- It is on screen only in the ask layout (`LocationStep.tsx`, the last branch). When the permission reads allowed the step shows "Location is allowed." with no item card, and when it reads refused it shows the refused sentence with no item card.
- On iPhone and iPad the step reads the permission through the plugin, so the ask layout shows when:
  - the read says not asked (including after an earlier "Allow Once", which iOS forgets): true, iOS will prompt;
  - the read has not settled yet, or failed, or returned a word the app does not know: the step cannot tell, and the sentence may be untrue for a device that already answered. This is the failure case only;
  - a yes was answered by a failure that is not a refusal: the permission is still unanswered or unreadable, with that failure's own sentence above the card.
- So wherever the state is known, the sentence shows only where it is true.

### QA-99 on the emulator, taken again

The Engineer's results were treated as claims; every count below is QA's own. Built from a fresh `git archive` copy of `8446a318` with `held/android-location/apply.sh` applied (not a worktree, not the attempt-1 copy), release profile, signed with a new throwaway key made in the scratch folder (certificate SHA-256 `6e1a17b8...`; the release keystore was not read). Local emulators only, both API 36 images: Google APIs and AOSP, WebView 133 on each. The full record, with the rig, one reduced device log per run and the screens, is the "Attempt 2" section of `measurements/android-location/README.md` and its `attempt-2/` folder. I read four of the reduced logs against the table and they agree.

**QA-99 passes on both images** (Partial as a device check, by the standing decision that every Android device check rests on emulator evidence).

How a press was counted: one request is one start of Android's permission activity in the device log, all from the app's uid. "Requests per press" is the count after the press and Android's answer, less the count before it. The process id was read before the press and after the answer. Text was read from the screen, never from the app's state.

| Path | Google APIs: requests per press | AOSP: requests per press | What followed, on both images |
|---|---|---|---|
| Flow, location step, yes, then Don't allow (fresh install) | 1 | 1 | One dialog, then "Location is off for SnowRaven." with the Android sentence and Continue. No second dialog, no second yes |
| Map Explorer button, then Don't allow (the second refusal) | 1 | 1 | One dialog, then the Android sentence in the red note above the map's buttons |
| Map Explorer button, three more presses (Android has now fixed the refusal) | 1, 1, 1 | 1, 1, 1 | No dialog. The Android sentence each time |
| Map Explorer button, one press after a relaunch, refusal still fixed | 1 | 1 | No dialog. The Android sentence |
| Flow, location step on a first-run launch with the refusal still fixed, one yes | 1 | 1 | No dialog. "Location is off for SnowRaven." and the Android sentence |
| Flow, yes, then Approximate and While using the app | 1 | 1 | The coarse permission only. "Location is allowed." No dialog asking to change to precise |
| Map Explorer button, then Approximate and While using the app; a second press | 1; then 0 | 1; then 0 | The coarse permission only. The blue dot drawn, the map centered, no message |
| Flow, yes, then Precise and While using the app | 1 | 1 | Both permissions. "Location is allowed." |
| Map Explorer button, then Precise and While using the app; a second press | 1; then 0 | 1; then 0 | Both permissions. No message |
| Flow, yes, then Precise and Only this time | 1 | 1 | Both permissions. "Location is allowed." |
| Map Explorer button, then Approximate and Only this time; a second press | 1; then 0 | 1; then 0 | The coarse permission only. No message |

In every row the process id was the same before and after, and the reduced log holds no `rapidActivityLaunch`, no "has died" for the app or the permission controller, no crash, no ANR, no `FORTIFY` line and no blocked background start. The refused sentence on screen equals the Android sentence in `lib/location.ts` word for word. Attempt 1's loop (202 to 205 requests in a run, then the process dying) did not occur in any run.

### Trying to break the one-second rule

| Probe | Google APIs | AOSP | True state, no loop |
|---|---|---|---|
| 1. Press again right after Don't allow | at about 0.07 s: 0 new requests, the refused sentence stays. At about 0.44 s and about 1.25 s: 1 new request each, Android's dialog again; refusing it gives the sentence | at about 0.02 s: 0 new requests. At about 0.42 s and about 1.23 s: 1 new request each, the dialog again, refused, the sentence | Yes |
| 2. Several presses at once | three within 0.2 s: 1 request, one dialog, both permissions granted. Two within 0.1 s, then Don't allow: 1 request, the sentence | three within 0.2 s: 1 request, one dialog, both granted | Yes |
| 3. Rotate with the dialog open | the dialog stays; 1 request; the same process id; refused in landscape gives the sentence in both orientations; approximate in landscape gives a position | refused in landscape: 1 request, the same process id, the sentence in both orientations | Yes |
| 4. Home with the dialog open, then return | Android drops its dialog, nothing is granted, the refused sentence, 1 request, the same process id. The next press asks again with a dialog | the same | Yes |
| 5. Refuse twice, allow in Android's Settings, return, press | 0 requests, no dialog, a position, the same process id | the same | Yes |
| 6. Refuse in Android's Settings with the app open, return, press | Android ended the app's process on the revoke (its own behavior, logged as "permissions revoked"). After reopening: 1 request with a dialog, refused, the sentence; one more press, 1 request, no dialog, the sentence | the same | Yes |
| 7. The Back key on the dialog | the dialog closes, nothing granted, the sentence, 1 request, the same process id | the same | Yes |

No probe broke it. A press within a few hundredths of a second of a refusal is answered from the refusal with no request, which a person cannot do by hand; from about 0.4 s on, every press asks Android exactly once.

Not exercised, each a residual risk and not a failure: an activity Android destroys while its dialog is open (the "Don't keep activities" developer setting); and a device slow enough that the WebView's repeat of its question arrives more than `REASK_WINDOW_MS` (1,000 ms) after the resume. A release build logs nothing from the handler, so the repeat's delay (2 to 10 ms by D-35) was not measured here; what was measured is that no second request followed any answer.

### The Kotlin, read

- **The front client hands every public `WebChromeClient` method to wry's client.** compileSdk 36's `android.jar` lists 26 public methods; `ForwardingChromeClient` overrides 26 with the same names and parameter counts, each passing its arguments unchanged. `LocationPromptClient` then overrides one, `onGeolocationPermissionsShowPrompt`; the hide-prompt call still reaches wry's client. In wry 0.55.1 the WebView's own client is set before the posted block that installs the front client runs, so the front client wraps the client wry set.
- **Three methods.** `onShowFileChooser` was exercised on both images: the flow's file import opened Android's picker, and on the Google APIs image a full import of the synthetic demo file finished with the stored file's SHA-256 equal to the generated file's, so the result callback survives the forward. `onConsoleMessage` (both overloads) and `onReceivedTitle` were traced in source: each forwards unchanged, and the view passed on is still wry's own.
- **A location question from another origin: a finding for the security review (finding 8), not fixed.**

### Two mutations of the new guard rows, and three more

`frontend/src/lib/androidProjectPins.test.ts`, alone, in the scratch copy; baseline 65 passed; each mutation restored and the file compared byte for byte; 65 passed at the end. None is one of the four mutations in D-35.

| Mutation of `MainActivity.kt` | Result |
|---|---|
| `REASK_WINDOW_MS = 30_000L` | Red, 1 failed |
| `onShowCustomView(view, callback)` forwards to the three-argument overload | Red, 2 failed |
| The waiting-refusal branch answers yes | Green: not caught |
| `resumed()` restarts the window on every resume | Green: not caught |
| The granted branch answers with `retain` true | Green: not caught |

The two chosen mutations go red. The three that stay green are finding 7.

### Reading 5: an approximate fix

The same method as readings 1 to 4, with Android's dialog answered Approximate and While using the app. **The stop rule did not fire on either image.**

| Image | Names from the app's own uid | App-owned with no name | Not attributed to a process | What the app showed |
|---|---|---|---|---|
| Google APIs | `content-autofill.googleapis.com`, `tiles.openfreemap.org`, `api.ebird.org` | 0 | 0 | a position, no message; 1 dialog; the coarse permission only |
| Google APIs, the first take, which timed out | the same three | 0 | 0 | the timeout sentence; 1 dialog; the coarse permission only |
| AOSP | the same three | 0 | 0 | a position, no message; 1 dialog; the coarse permission only |

The only Google name is the WebView's autofill query, as in readings 1 to 4. Asking for an approximate position added no name. Files are `measurements/android-location/readings/*-r5-*`.

### The two retaken pictures

**The fix changes nothing they draw, so they were not retaken.** Between the tree the pictures came from and this one, no stylesheet and no Map Explorer or map component differs, and the Kotlin acts only when the page asks for a position, which the pictures' view never does. A new capture of the phone frame from this build, by the pictures' own method, differs from `held/android-location/pictures/phoneScreenshots-1.new.png` by 0 pixels (threshold 24 in any channel). The tablet frame was compared by source only.

### The held sentences, each one

Observed for a refusal and for an approximate grant, on API 36.

| Sentence | True |
|---|---|
| Policy 1: "On Android, the first time you use a location control, press "Plan" with no place chosen, or say yes to location in setup, Android shows its own location permission prompt, and you answer there." | True, as observed for setup's yes and the Map Explorer's button. "Plan" and the other controls were not pressed in this attempt; they reach the WebView through the same calls |
| Policy 2: "On recent versions of Android that prompt also lets you choose approximate location, or allow it only this time." | True on both images |
| Policy 3: "SnowRaven asks for your location only while you are using the app, and requests no background location permission." | True: the APK declares no background permission, and no request was made at launch or on opening the map |
| Policy 4 (new): "Your position comes from Android's own location service, asked through the Android System WebView, the system component that draws the app's screens." | True, for an approximate request as for a precise one. This replaces the sentence attempt 1 found untrue in its first half |
| Policy 5: "The app itself contains no location library and no Google Play services code." | True (QA-95's dependency tree; the signed APK's code holds no Play services, Firebase or fused-location client name). The reader's-inference point attempt 1 raised is answered by "The app itself contains" |
| Policy 6: "You can change your answer at any time in Settings → Apps → SnowRaven → Permissions → Location." | True (probes 5 and 6) |
| "you answer there" | True for a refusal and for approximate: one prompt, and the answer given there is the state the app shows |
| Help: "On Android, Android asks in its own prompt the first time." | True |
| Help: "On recent versions of Android the prompt also lets you choose approximate location, or allow it only this time." | True on API 36 |
| Help: the restore path on Android | True (probe 5) |
| Help: "When a location request fails, the exact reason and the fix appear in a red note just above the map's buttons" | True on Android for a refusal and for a timeout |
| Help: the passages that drop "not on Android" | True at the two controls pressed in this attempt; the others were seen in the installed app in attempt 1 and not pressed again |
| Step: "Saying yes here asks Android for location." and "If Android has not asked you before, it asks in its own prompt, and the choices it offers depend on your version of Android." | True |
| Step: "SnowRaven cannot see your answer without asking, so this step asks each time setup runs." | True: with the refusal fixed the step arrives unanswered, and one yes shows the refused state after one request with no dialog |
| Step: "Location is off for SnowRaven." with the Android sentence; "Every location control in SnowRaven asks Android again when you press it, so nothing more is needed here once location is allowed."; "Location is allowed." | True, each |

One line that is not held copy needs a qualifier: the NOTES in `held/android-location/02-policy-android.before-after.txt` say "an approximate grant one prompt and then a position". See finding 9.

### Findings of attempt 2

None fails an acceptance row and none blocks. Each is reported, not fixed.

**6. The Alerts step's "Notifications" item says iOS will ask, in two states where it will not. Not blocking; for The Designer.**
- The sentence: "iOS asks whether SnowRaven may send notifications at the moment you turn Alerts on. That prompt is the notification permission, and setup never asks for it any other way."
- Reproduction: an iPhone where notifications for SnowRaven were already allowed, or already refused, and Alerts is off; open setup from Settings; go to the Alerts step. Read from `components/setup/steps/AlertsStep.tsx` and `lib/setup/alertsStepCopy.ts`; not drawn in an engine.
- Observed: the item shows whenever Alerts is off and no answer is pending, whatever the notification permission. In the refused state it sits under the step's own box, "Notifications are off for SnowRaven, so checks fill the inbox but no banner is sent."
- Expected: FR-41 asks for the sentence and FR-43 asks that no prompt is raised when notifications are refused; neither acceptance row (QA-32, QA-34) forbids the two together, so no row fails. The step holds the permission's state, so it could tell the three states apart.
- The same item says "iOS" on an iPad, where the waiting box beside it says "iPadOS".

**7. The new guard rows leave three behavior changes green. Not blocking; for the Engineer.**
- Reproduction: in a copy with the held group applied, make any one of the three green mutations in the table above and run `androidProjectPins.test.ts`: 65 pass.
- The rows pin the four branch conditions in order, the else branch's body, `answered()` whole and the constant's range. They do not pin the body of the granted branch, the body of the waiting-refusal branch, or the body of `resumed()`. The first two decide what the page is told; the emulator runs above are what currently holds them.

**8. The location prompt makes no origin check. For the security review; no fix made or proposed here.**
- `onGeolocationPermissionsShowPrompt(origin, callback)` passes any origin to `LocationPrompt.show`, which answers from the app's permission state alone. A null origin or callback is dropped with no answer.
- wry's handler, which this replaces, made no origin check either, so who can get a yes is unchanged. What changed: an approximate-only grant now counts as granted (it did under wry on Android 12 and later only after a fresh request).
- The exposure depends on whether any frame from another origin can be mounted in the Android WebView; `.claude/rules/media-embeds.md` says none is. Not tested here.

**9. On the Google APIs image an approximate-only grant gave the timeout sentence in three of ten presses. Not blocking.**
- Reproduction: Google APIs image, a made-up point sent every second, grant Approximate and While using the app, press the Map Explorer's location button. Seven of ten presses drew a position; three ended after ten seconds in "Location request timed out. Try again or enter coordinates manually." On the AOSP image five of five drew a position.
- The state shown was true each time (granted, no position, the timeout sentence, never the refused one) and nothing looped. Why Play services' provider had nothing to give was not established. An emulator has no Wi-Fi or cell positioning, so this may not carry to a phone.
- Consequence: the held file's NOTES line should read "one prompt and then a position, or the timeout sentence when Android has no position to give". No held sentence a user reads claims a position.

**10. After a refusal the polite live region still holds the waiting line. Seen, not judged a defect.**
- On both images a zero-size hidden node held "Waiting for Android to answer." after the refused sentence was on screen. In `components/setup/SetupFlowBody.tsx` the waiting lead is announced politely, and a refusal or a failure is announced assertively, so the polite region keeps its last line (an allowed answer replaces it). This is the same shape as the kept "eBird backup saved." in Known Limitations, and it holds on every platform. It is not drawn, and a live region speaks only when it changes.

**11. One WebKit browser on this Mac stops navigating at its 64th context. Test tooling, fixed in the harness (`a2787110`).** See "Suites at HEAD" and the convention flag.

### What attempt 2 could not verify

- A physical Android device (none exists for this project; Partial by standing decision).
- The two cases named under the probes: an activity destroyed with the dialog open, and a WebView repeat later than one second.
- The Mac's own waiting state in an engine (vitest holds its words).
- The tablet picture by pixels (compared by source).
- "Plan" with no place, "Use my location", "Current" and the Targets chooser's "My location" pressed on Android in this attempt.

### State left behind

Both emulators shut down, the adb server stopped, the Gradle daemon stopped, the AVDs left as found with no SnowRaven install. No browser, vitest, build or server of mine is running; three waiting loops of mine that could not see their own end were stopped by hand. Local `http.server` and preview processes that predate this stage (two started today at 16:03 and 16:10, the rest on earlier days) and an iOS simulator app from another project were left alone. Nothing pushed, tagged or bumped; nothing under the run folder staged; no held item applied to the branch; nothing written under the published paths.

## Convention Flags

- A launch decision that keeps a first-run surface closed is measured in a real engine by watching every DOM commit from the first script, with a control that sees it open, because a component test of the decision function cannot see what the mounted app draws before the decision settles.
- A harness leg that measures under a per-configuration condition (insets, a platform branch) declares its expected count under the same condition, and is run once in the configuration that flips it before it is committed.
- A scratch copy made with `git archive` gets its own dependency folder; a linked `node_modules` fails Vite's file-serving guard in one suite and reads as an app failure.
- One WebKit browser from this Playwright stops navigating at its 64th context on this Mac, closed ones included. A harness opens a browser per configuration and fails by name above a stated cap, so a new leg cannot walk a run into a timeout that reads as an app failure.
- A background wait written as `until ! pgrep -f <name>` never ends, because the waiting shell's own command line holds the name. Wait on a process id or on a file.
