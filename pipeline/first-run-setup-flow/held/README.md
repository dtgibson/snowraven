# first-run-setup-flow: held items

Nothing in this folder is applied to the branch. Every item here is published copy, or code that
must land with published copy, and each one waits for the user's explicit yes to its text. Each item
carries its own guard file, which names release 1.0.84, and a before-after file showing the exact
text. Paths are relative to the repository root.

## The Android location group (schema 23.3): applied whole or not at all

| Item | What | Files it changes | Held files |
|---|---|---|---|
| 01, the flip | `ANDROID_LOCATION_BRANCH` from 'B' to 'A', with its comment rewritten; ACCESS_COARSE_LOCATION and ACCESS_FINE_LOCATION in the manifest, with its comment rewritten; the as-committed guard rows; one sentence each in two rule files (schema 14 item 3); and, after QA, the location prompt in `MainActivity.kt` that keeps a refusal or an approximate grant from looping (QA-99, decisions D-35), with its guard rows, the location.ts comment that describes it and the release skill's regeneration step | `frontend/src/lib/androidLocation.ts`, `src-tauri/gen/android/app/src/main/AndroidManifest.xml`, `src-tauri/gen/android/app/src/main/java/com/dtgibson/snowraven/MainActivity.kt`, `frontend/src/lib/androidProjectPins.test.ts` (title, header, QA-96 fixture row, the three-hook and no-return rows, the QA-99 rows), `frontend/src/lib/location.ts` (the branch A comment), `.claude/skills/snowraven-release/SKILL.md` (Android regeneration, step 3), `frontend/src/lib/androidReadings.test.ts` (location rows for 'A'), `frontend/src/lib/platformGates.test.ts` (committed-branch rows), `frontend/src/lib/location.android.test.ts` (header, describe title, an "as committed" row), `frontend/src/components/androidLocationSurfaces.test.tsx` (header, QA-92's "as committed" row), comment rewordings in `frontend/src/lib/statementsPublishedClaims.test.ts` and `frontend/src/components/WeatherForecastPanel.test.tsx`, `.claude/rules/media-embeds.md` (its paths gain `frontend/src/lib/platformGates.ts`), `.claude/rules/security.md` | `android-location/01-flip.patch` |
| 02, P8 | The privacy policy's Android paragraph of "Your Location", replaced; the guard row it falsifies, replaced (QA-103) | `PRIVACY_POLICY.md`, `website/privacy.html`, `frontend/src/lib/androidPolicyPublishedClaims.test.ts` | `android-location/02-policy-android.patch`, `android-location/02-policy-android.before-after.txt` |
| 03, P9 | Help's Android location passages, the Getting Started setup sentence and the Settings Setup entry among them, and a guard that holds them to the committed branch and to the location step's own Android sentence (QA-105) | `docs/HELP.md`, new `frontend/src/lib/helpAndroidLocation.test.ts` | `android-location/03-help-android.patch`, `android-location/03-help-android.before-after.txt` |
| date | The policy's effective date (goes with any policy passage, P8 included) | `PRIVACY_POLICY.md`, `website/privacy.html`, new `frontend/src/lib/privacyDate1084PublishedClaims.test.ts` | `policy/date-line.patch`, `policy/date-line.before-after.txt` |

Apply, on the user's yes to P8 and P9:

    bash pipeline/first-run-setup-flow/held/android-location/apply.sh <repo-root>

It checks all three patches and the date line first and writes nothing unless every one applies. On a
tree that already has the group it changes nothing and says so (it puts the date line in place if
that alone is missing, since the date goes with the group). Each patch alone turns the suite red,
which is what holds the group together:

- 01 without 02: `androidPolicyPublishedClaims.test.ts` ("requests no location permission" against a manifest with the two permissions, and its guard-the-guard row's counts).
- 02 without 01: `androidPolicyPublishedClaims.test.ts` (the new paragraph against a manifest without them).
- 03 without 01: `helpAndroidLocation.test.ts` (it reads the committed constant and requires 'A').

QA-92's as-committed row (the constant is 'A', and `showLocationControls()` read through the real
platform module at that value is true on Android) is the last row of
`frontend/src/components/androidLocationSurfaces.test.tsx`, added by 01. With the constant set back
to 'B' it goes red together with the other as-committed rows of 01 (seven in all).

Comments that describe branch B conditionally stay as written (schema 23.1), because none says B is
in force, shipped or the default: `frontend/src/components/Settings.tsx` (the Default Location
button), `frontend/src/components/WeatherForecastPanel.tsx` (three), `frontend/src/components/MapExplorer.tsx`,
`frontend/src/components/TargetsAnchorChooser.tsx`, `frontend/src/lib/location.ts` (three),
`frontend/src/lib/platformGates.ts` (the FR-56 note), `frontend/src/lib/androidReachableCalls.test.ts`,
`frontend/src/lib/location.permission.test.ts`, and `src-tauri/src/lib.rs`.

P8's fourth sentence was reworded after QA: the position comes from Android's own location service,
asked through the Android System WebView, and the app itself contains no location library and no
Google Play services code. It holds against the build (02's guard row asserts the dependency half)
and against the re-measurement (`pipeline/first-run-setup-flow/measurements/android-location/`,
schema 23.4: the stop rule did not fire in any of the four readings); the before-after file gives the
details, the Tester's Play-services point, and the re-check of "you answer there" after the QA-99
fix. P8 has no entry in `tools/edits.json` (that file carries P1 to P5, P7 and the date line); its
text lives only in 02's patch and before-after file.

01 is a departure from schema S-28 ("no native code"): the QA-99 fix is a Kotlin change in the app's
own `MainActivity.kt`. It adds no dependency, plugin, permission, capability or policy entry. A build
regenerates only wry's `generated/` folder, which the fix does not touch; `tauri android init`
rewrites `MainActivity.kt`, and the release skill's restore step and `androidProjectPins.test.ts`
cover that. Since the security review the prompt answers only the app's own origin, compared parsed
by scheme, host and port, and refuses any other without asking Android (decisions.md, D-44); every
answer is unretained, the bodies of its branches and its window are pinned, and the wry version the
install was read against is held to `Cargo.lock` (D-45).

## The other policy passages, the review notes and the changelogs: each with its own yes

| Item | What | Files it changes | Held files | Guard (new file) |
|---|---|---|---|---|
| P1 | "Your Location", first paragraph: setup can ask too, and what its yes does. Names the Android app, so it is applied only with the group or after it, never before | `PRIVACY_POLICY.md`, `website/privacy.html` | `policy/P1-setup-location.patch`, `policy/P1-setup-location.before-after.txt` | `frontend/src/lib/privacySetupLocation1084PublishedClaims.test.ts` |
| P2 | "Your Location", the iPhone and iPad paragraph: setup's location step joins the examples of the first request | `PRIVACY_POLICY.md`, `website/privacy.html`, and the older row in `frontend/src/lib/statementsPublishedClaims.test.ts` | `policy/P2-ios-first-ask.patch`, `policy/P2-ios-first-ask.before-after.txt` | `frontend/src/lib/privacyIosFirstAsk1084PublishedClaims.test.ts` |
| P3 | The same paragraph: Alerts "in Settings or in setup" | `PRIVACY_POLICY.md`, `website/privacy.html` | `policy/P3-alerts-in-setup.patch`, `policy/P3-alerts-in-setup.before-after.txt` | `frontend/src/lib/privacyAlertsSetup1084PublishedClaims.test.ts` |
| P4 | "iCloud Sync": off until turned on "in Settings or in setup" | `PRIVACY_POLICY.md`, `website/privacy.html` | `policy/P4-icloud-in-setup.patch`, `policy/P4-icloud-in-setup.before-after.txt` | `frontend/src/lib/privacyICloudSetup1084PublishedClaims.test.ts` |
| date | Added automatically with any of P1 to P4 | as above | `policy/date-line.patch`, `policy/date-line.before-after.txt` | `frontend/src/lib/privacyDate1084PublishedClaims.test.ts` |
| P5 | `appstore/REVIEW_NOTES.md`, STEP 1 item 2: a fresh install opens on setup | `appstore/REVIEW_NOTES.md` | `review-notes/P5-review-notes.patch`, `review-notes/P5-review-notes.before-after.txt` | `frontend/src/lib/reviewNotesSetup1084PublishedClaims.test.ts` |
| P6 | The App Store What's New for 1.0.84, one sentence (written into App Store Connect, no repository file) | none | `whats-new/P6-app-store-whats-new.before-after.txt` (sentence A, chosen for the App Store, and sentence B, which names location on Android, FR-90; the choice was relayed by the coordinator on December 7, 2026) | none (no repository text) |
| P7 | The three F-Droid changelog files, holding sentence B (P6's alternative, chosen for F-Droid). Applied in the version-bump commit, not before | new `fastlane/metadata/android/en-US/changelogs/10000841.txt`, `10000842.txt`, `10000844.txt` | `whats-new/P7-fdroid-changelogs.patch`, `whats-new/P7-fdroid-changelogs.before-after.txt` | `frontend/src/lib/setupGuideWhatsNew1084PublishedClaims.test.ts` |

Apply the approved ones together or one at a time:

    bash pipeline/first-run-setup-flow/held/apply-held.sh <repo-root> P2 P3 P4
    bash pipeline/first-run-setup-flow/held/apply-held.sh --check <repo-root> P1

`apply-held.sh` checks every named item first and writes nothing unless all of them apply or are
already in place; an item already in the tree is reported and left alone. It refuses P1 on a tree
where branch A is not in force, and P7 until `src-tauri/tauri.conf.json` carries version code
1000084, because `fastlaneMetadata.test.ts` has a row that expects the next version code to have no
changelogs. It works by exact text rather than by line, because P2 and P3 sit in the same paragraph
of the same line in both policy files, where line patches cannot be applied in either order. The
machine form is `tools/edits.json`, applied by `tools/apply_edits.py`; the guard files and the three
changelog files it copies in are under `tools/`. The `.patch` files are made from the same
`edits.json` against the base, one item alone each, for reading and for `git apply` of a single item.

## Not here

- The setup-seen marker sentence for the policy, and any README or website sentence: not on the P list (FR-65).
- P10, the two F-Droid pictures: taken on the emulator by QA.
- P11: conditional, and not drafted.
- QA-102, read again: `fastlane/metadata/android/en-US/full_description.txt` and `short_description.txt` say nothing of permissions or of a location control (the word appears once, as "personal locations", in the Hotspot Reports sentence), and `README.md` and the website's feature sections say nothing about location on Android; each uses the word only in that same "personal locations" phrase. None owes a sentence.

## Against which tree

Every patch and `tools/edits.json` was regenerated against the branch with step 5 committed
(4f61d323), and each applies cleanly there. Each held guard (P1 to P5, P7, and the date line) fails
against that branch as it is, and passes with its own item applied: P1 after the group, P7 with the
version code at 1000084.

Checked again at f75b710c (the iPhone focus fix, the file step's saved state and the setup-flow
harness, committed after the patches were made), in a fresh `git archive HEAD` copy: `apply.sh`
applied the group and the date line, then `npm ci`, `npm run build` and `eslint .` passed, the full
vitest suite passed (598 files, 13,751 tests, 11 skipped), and `verify-setup-flow.mjs` under branch
A, where Android gains its location step, passed all 1,290 of its checks. None of the three commits
touches a file the group changes.
