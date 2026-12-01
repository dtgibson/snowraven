# 1.0.81: the RELEASE_LEDGER.md sentences this ship owes (draft)

Drafted by The Deployer in the local preparation phase, 2026-11-30 (PST), before anything was pushed. Nothing here is written to `RELEASE_LEDGER.md` yet: the ledger is written during the ship, with the real ids, in the same shape as the 1.0.78 and 1.0.79 entries. Every `<...>` is filled from a read made at the ship. The App Store reads below come from the GET-only survey of 2026-12-01 05:51 UTC.

## App Store section

### 1. The roll-up list (the "Rhythm, rollups and the three genuine skips" paragraph)

Append to the list of rollups, after the 1.0.72 into 1.0.73 item:

> and 1.0.79 and 1.0.80 into 1.0.81 (2026-12-<dd> UTC, decided by the user in both sessions before any 1.0.79 or 1.0.80 record existed, so nothing was withdrawn: the new 1.0.81 record `<record id>` carries both, submitted as `<submission id>`; 1.0.79's TestFlight build `269851c5-5323-4dca-81a0-a2e5463d61e2`, 1.0.80's `<1.0.80 build id, from the other session>`)

### 2. The closing line under the 1.0.79 entry (its disposition was left pending)

> **RESOLVED (read at the 1.0.81 ship, <date and UTC time>, GET only): rolled up into 1.0.81.** No 1.0.79 record was created. By the user's choice (family-tree-unseen-branches D-106, sci-name-contrast-docs-tauri D-19) 1.0.79 and 1.0.80 reach the App Store within 1.0.81, on the new record `<record id>` with build 1.0.81.1 (`<build id>`), submitted as `<submission id>`. 1.0.79's VALID build `269851c5-5323-4dca-81a0-a2e5463d61e2` stays in TestFlight with no record of its own.

(1.0.80's own entry is the other session's. If it ends "disposition pending" or "rolls up into 1.0.81", it gets the same closing line naming its build.)

### 3. The new entry

> ### 1.0.81 SHIP (2026-12-<dd>)
>
> **ENTRY FROM THE 1.0.81 SHIP (<UTC and PST dates>): ON ITS OWN RECORD, SUBMITTED; IT CARRIES 1.0.79 AND 1.0.80.** The read immediately before the record was created (<UTC time>) showed <n> version records, all `READY_FOR_SALE`, and <n> review submissions, all `COMPLETE`. (At the prep read, 2026-12-01 05:51 UTC: 40 records, all `READY_FOR_SALE`, the newest 1.0.78; 10 review submissions, all `COMPLETE`; 103 trains and 111 builds, all `VALID`; trains 1.0.79 `1377470e` with build 1.0.79.1 `269851c5` VALID, no 1.0.80 or 1.0.81 train yet.)
> - **The build:** exactly one build on the new 1.0.81 train: **1.0.81 (1.0.81.1), delivery and build id `<id>`**, `VALID` (read at <time>), min OS 16.0, `usesNonExemptEncryption` false. `altool` uploaded it from <start> to <end> UTC, with `--validate-app` clean before it, from the archive built on the release commit `<sha>` (tag `v1.0.81`) before any push, with Xcode 27.2 against the iOS 27.2 SDK; the uploaded IPA's SHA-256 is `<sha256>`.
> - **The user's iPhone check of that build**, recorded as the user reported it, after the build read `VALID` and before the record was created: <their words, paraphrased>. Asked for: open the app; this release's own steps (the Family Tree, a family row and a tree node hovered or tapped, the second name stays readable; Search, the highlighted row's scientific name reads clearly); the Family Tree steps 1.0.79 and 1.0.80 owe, since this is their first App Store build (Show the rest of the tree, Expand all, a press on a name in the tree near its cut edge). <Widget steps: none, or routine, and why: this release changes no widget, vendored tao or native iOS code; the Tauri crates moved, so the open-the-app step covers the release-only launch path.>
> - **1.0.81 is on its own new record `<record id>`, created <time> on build 1.0.81.1 (`<build id>`), `AFTER_APPROVAL`, no phased release, submitted as `<submission id>` (`POST /v1/reviewSubmissions` <status>, `POST /v1/reviewSubmissionItems` <status>, `PATCH` `submitted: true` <status>): `WAITING_FOR_REVIEW`, submitted <time>.** It carries 1.0.79, 1.0.80 and 1.0.81.
>   - **What's New:** "The Family Tree can now show the rest of eBird's classification around your birds, grayed." (the user's choice for this record, sci-name-contrast-docs-tauri D-20; <n> characters), written to en-US `<localization id>` and read back equal.
>   - **Description:** `appstore/LISTING.md` as committed at the tag, with this run's approved changes (H-02, H-10) and the corrected escapee record note (D-19).
>   - **Listing read-back:** `READBACK 1.0.81: <result>` after the write, again before submitting, and again after; every field against `appstore/LISTING.md`, the promotional text included (it has arrived empty on new records before).
>   - **Age rating, screenshots, privacy label:** <as read>. No published picture was retaken for this release (D-21), so the carried-over sets are expected to read back `ALL MATCH`.

**Reconciliation** (<time>): <n> version records (1.0.81 `WAITING_FOR_REVIEW`, the rest `READY_FOR_SALE`); <n> review submissions; <n> trains and <n> builds, every build `VALID`; from 1.0.13 on, <n> trains with no record of their own: the 28 read at the prep (the 27 the 1.0.77 entry accounts for, plus 1.0.79), 1.0.80 if its build is uploaded, each now accounted for (1.0.79 and 1.0.80 rolled up into 1.0.81).

## Android section

> ### 1.0.81 SHIP (2026-12-<dd>)
>
> **ENTRY FROM THE 1.0.81 SHIP (<dates>): APK attached; F-Droid <state>.**
> - **The APK:** `SnowRaven_1.0.81_android_universal.apk` is on the v1.0.81 GitHub release (`<release id>`, asset `<asset id>`, <bytes> bytes; SHA-256 `<sha256>`). `attach.sh` downloaded it back byte-identical.
>   - It was signed from the CI artifact of the tag's run `<run id>` (the unsigned APK's SHA-256 is `<sha256>`).
>   - Its signer certificate SHA-256 is `42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a`, the same as 1.0.53 to 1.0.80; `sign.sh` checked it against the recorded digest.
> - **Its device check is Partial on API 36 emulator evidence, under the standing decision (the user owns no Android device).** <the emulator steps and readings: versionName 1.0.81, versionCode 1000081; a cold start; this release's surface (a highlighted species picker option's scientific name, a Family Tree row); the crash buffer and main log judged by process name.>
> - **F-Droid: <one of the seven states>**, read at <time>: fdroiddata `master` <entries>; the logs for 10000811, 10000812 and 10000814 <404 or result>; f-droid.org publishes <versions>. (At the prep read, 2026-12-01 05:54 UTC: `master` had `CurrentVersion` 1.0.78 and no 1.0.79 or 1.0.80 entry, newest recipe commit `9d61285b` of 2026-11-29; the logs for the 1.0.78, 1.0.79 and 1.0.80 codes all answered 404; f-droid.org published 1.0.77, 1.0.76 and 1.0.74, `suggestedVersionCode` 10000774.)
> - **Nothing was sent to fdroiddata:** this tag changes no toolchain pin (`scripts/android/toolchain.env` is unchanged; the Tauri crates moved, the `tauri-cli` pin did not) and no recipe build step. The in-repo recipe names 1.0.81 (codes 10000811, 10000812 and 10000814) and the tag's full commit `<sha>` (recipe commit `<sha>`), and the three per-processor changelogs are in the tag.
> - **WebView:** <version>, <unchanged since the last measurement, or re-measured>.

## Desktop section

> ### 1.0.81 SHIP (2026-12-<dd>)
>
> **ENTRY FROM THE 1.0.81 SHIP (<dates>): Mac and Windows released.**
> - **1.0.81:** release `<id>` (https://github.com/dtgibson/snowraven/releases/tag/v1.0.81), published <time> by `release.sh` from the tag `v1.0.81` on `<sha>`, after the run of record (`<run id>` on `<sha>`) read green in every job. **Mac:** `SnowRaven_1.0.81_universal.dmg`, notarization Accepted and stapled; the published file, downloaded independently (SHA-256 `<sha256>`), passes `codesign --verify`, `stapler validate` and `spctl` ("accepted", "Notarized Developer ID"). **Windows:** `SnowRaven_1.0.81_x64-setup.exe` (SHA-256 `<sha256>`), byte-identical to the artifact of `<run id>`, the only Windows run on the tag's commit, signed for the updater with the local key. **Update feed:** `latest.json` at 1.0.81 with `darwin-aarch64`, `darwin-x86_64` and `windows-x86_64`, and `releases/latest/download/latest.json` serves it.
