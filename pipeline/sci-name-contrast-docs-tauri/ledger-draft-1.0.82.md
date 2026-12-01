# 1.0.82: the RELEASE_LEDGER.md sentences this ship owes (draft)

Drafted by The Deployer in phase A, 2026-12-01 (PST), on branch `release-1.0.82`, before anything was pushed. Nothing here is written to `RELEASE_LEDGER.md` yet: the ledger is written during the ship, with the real ids, beside what the other session's push adds (its 1.0.80 entries and its rewording of the 1.0.79 entry and the rollup list, which name "the next version that reaches the App Store (planned as 1.0.82)" and leave the closing ids to this ship). Every `<...>` is filled from a read made at the ship. This draft replaces `ledger-draft-1.0.81.md`, whose 1.0.81 entries never happened.

1.0.81's own sentences ride inside the 1.0.82 entries, as 1.0.76's rode inside 1.0.77's, because 1.0.81 shipped nothing of its own on any channel the ledger reads except, possibly, F-Droid.

Times: the 1.0.81 push was 2026-12-01 08:05 UTC (00:05 PST); its run of record went red at about 09:22 UTC (01:22 PST).

## App Store section

### 1. The rollup list (the "Rhythm, rollups and the three genuine skips" paragraph)

The other session's push leaves this item open at the end of the list:

> and 1.0.79 and 1.0.80 into the next version that reaches the App Store (directed by the user on 2026-12-01 UTC, family-tree-unseen-branches D-106 and D-108, before any 1.0.79 or 1.0.80 record existed, so nothing is withdrawn; their TestFlight builds are 1.0.79.1 `269851c5` and 1.0.80.1 `3097f74f`; the version first named to carry them, 1.0.81, was stopped before release by a red run of record and has no build, so the carrier is planned as 1.0.82, and that version's ship writes here its number and the record and submission ids that carry them)

Replace it with the closed form (read the open item from the pushed `main` first; if its wording moved, keep its facts and close it the same way):

> and 1.0.79, 1.0.80 and 1.0.81 into 1.0.82 (2026-12-<dd> UTC, directed by the user on 2026-12-01 UTC, family-tree-unseen-branches D-106 and D-108 and sci-name-contrast-docs-tauri D-19 and D-27, before any 1.0.79, 1.0.80 or 1.0.81 record existed, so nothing was withdrawn: the new 1.0.82 record `<record id>` carries all three, submitted as `<submission id>`; 1.0.79's TestFlight build is 1.0.79.1 `269851c5` and 1.0.80's 1.0.80.1 `3097f74f`; 1.0.81 was tagged and its ship stopped before release by a red run of record, so it has no build and no train)

**A gap found while drafting this (for the Orchestrator to decide; records only, not published copy).** The list has no item for **1.0.76 into 1.0.77**, though 1.0.76 ended with a `VALID` build (1.0.76.1 `45035c16`) and no record, which is exactly the case the list exists for; only the 1.0.77 entry and its reconciliation account for it. If it is added in the same edit, the item reads:

> and 1.0.76 into 1.0.77 (2026-11-23 UTC, decided by the user after 1.0.76's ship stopped on a red run of record, family-rollups-and-tree D-69, before any 1.0.76 record existed, so nothing was withdrawn: the new 1.0.77 record `219335a5` carries it, submitted as `c0d7ce7d`; 1.0.76's TestFlight build is 1.0.76.1 `45035c16`)

It belongs between the 1.0.72 into 1.0.73 item and the 1.0.79 item. It is the third time the list has been found incomplete, which the paragraph's own closing sentences ask to be said where it is fixed.

### 2. The closing line under the 1.0.79 and 1.0.80 entries

Each already says its record and submission ids are written by the carrier's ship. Append to each:

> **CLOSED AT THE 1.0.82 SHIP (<date and UTC time>, GET only):** carried by the new 1.0.82 record `<record id>` on build 1.0.82.1 (`<build id>`), submitted as `<submission id>`. This build stays in TestFlight with no record of its own.

### 3. The new entry

> ### 1.0.82 SHIP (2026-12-<dd>)
>
> **ENTRY FROM THE 1.0.82 SHIP (<UTC and PST dates>): ON ITS OWN RECORD, SUBMITTED; IT CARRIES 1.0.79, 1.0.80 AND 1.0.81.** The read immediately before the record was created (<UTC time>) showed <n> version records, all `READY_FOR_SALE`, and <n> review submissions, all `COMPLETE`.
> - **1.0.81 is a ROLLUP into 1.0.82, with no build of its own, by the user's direction (family-tree-unseen-branches D-108; sci-name-contrast-docs-tauri D-25 and D-27).** It was tagged (`v1.0.81` on `330e92c8`, pushed 2026-12-01 08:05 UTC) and its ship stopped before `./release.sh` on a red run of record (Pipeline `46603844657` on `ef396b74`: one row of the Family Tree browser check, in WebKit, a race in the check rather than in the app). **No TestFlight build of 1.0.81 was ever uploaded**, so there is no 1.0.81 train, no record and no submission; the IPA built and validated before the push (sci-name-contrast-docs-tauri D-24) was never uploaded. 1.0.82 carries everything 1.0.81 held, with no change to the app beyond the version.
> - **The build:** exactly one build on the new 1.0.82 train: **1.0.82 (1.0.82.1), delivery and build id `<id>`**, `VALID` (read at <time>), min OS 16.0, `usesNonExemptEncryption` false. `altool` uploaded it from <start> to <end> UTC, with `--validate-app` clean before it, from the archive built on the release commit `<sha>` (tag `v1.0.82`) before any push, with Xcode 27.2 against the iOS 27.2 SDK; the uploaded IPA's SHA-256 is `<sha256>`.
> - **The user's iPhone check of that build**, recorded as the user reported it (paraphrased), after the build read `VALID` and before the record was created: <the report>. Asked for: open the app; this release's own steps (the Family Tree, a family row and a tree node hovered or tapped, the second name stays readable; Search, the highlighted row's scientific name reads clearly); the Family Tree steps 1.0.79 and 1.0.80 owe, since this is their first App Store build (Show the rest of the tree; Expand all, then presses on the tree that open, close and select, at the size the user has it). <Widget steps: none, because this release changes no widget, vendored tao or native iOS code; the Tauri crates moved, so opening the app covers the release-only launch path.>
> - **1.0.82 is on its own new record `<record id>`, created <time> on build 1.0.82.1 (`<build id>`), `AFTER_APPROVAL`, no phased release, submitted as `<submission id>` (`POST /v1/reviewSubmissions` <status>, `POST /v1/reviewSubmissionItems` <status>, `PATCH` `submitted: true` <status>): `WAITING_FOR_REVIEW`, submitted <time>.** It carries 1.0.79, 1.0.80, 1.0.81 and 1.0.82.
>   - **What's New:** "The Family Tree can now show the rest of eBird's classification around your birds, grayed." (the user's choice for the record that carries these versions, sci-name-contrast-docs-tauri D-20 and D-27; <n> characters), written to en-US `<localization id>` and read back equal.
>   - **Description:** `appstore/LISTING.md` as committed at the tag, with the changes approved at 1.0.81 (H-02, H-10) and the corrected escapee record note (D-19).
>   - **Listing read-back:** `READBACK 1.0.82: <result>` after the write, again before submitting, and again after; every field against `appstore/LISTING.md`, the promotional text included.
>   - **Age rating, screenshots, privacy label:** <as read>. No published picture was retaken (sci-name-contrast-docs-tauri D-21, D-28), so the carried-over sets are expected to read back `ALL MATCH`.
>
> **Reconciliation** (<time>): <n> version records (1.0.82 `WAITING_FOR_REVIEW`, the rest `READY_FOR_SALE`); <n> review submissions; <n> trains and <n> builds, every build `VALID`; from 1.0.13 on, <n> trains with no record of their own (expected 29: the 27 the 1.0.77 entry accounts for, plus 1.0.79 and 1.0.80, both rolled up into 1.0.82). 1.0.81 has no train, so the records jump from 1.0.78 to 1.0.82 and only this entry and the rollup list say why.

(At the 1.0.81 prep read, 2026-12-01 05:51 UTC: 40 records, all `READY_FOR_SALE`, the newest 1.0.78; 10 review submissions, all `COMPLETE`; 103 trains and 111 builds, all `VALID`. The 1.0.80 train and build were added at 06:49 UTC, after that read, per the other session's 1.0.80 entry.)

## Android section

> ### 1.0.82 SHIP (2026-12-<dd>)
>
> **ENTRY FROM THE 1.0.82 SHIP (<dates>): APK attached; F-Droid <state>. 1.0.81 has no GitHub APK and is <its F-Droid state> on F-Droid.**
> - **1.0.81 was never released here:** the tag `v1.0.81` exists (`330e92c8`) and its Android CI run `46603843692` built green, but no GitHub release exists for it, so no APK was signed or attached. The in-repo recipe at that tag names 1.0.81 (codes 10000811, 10000812 and 10000814) and the tag's full commit `330e92c826032757c7e0d22d6888de1d32eaccc0` (recipe commit `5b2cfe76`), and the three per-processor changelogs are in the tag, so F-Droid's bot can build it on its own. 1.0.81 holds the same app changes as 1.0.82, so if F-Droid publishes it, its users receive the same release under the earlier number.
> - **The APK:** `SnowRaven_1.0.82_android_universal.apk` is on the v1.0.82 GitHub release (`<release id>`, asset `<asset id>`, <bytes> bytes; SHA-256 `<sha256>`). `attach.sh` downloaded it back byte-identical, and the release's own asset digest reads the same.
>   - It was signed from the CI artifact of the tag's run `<run id>` (the unsigned APK's SHA-256 is `<sha256>`).
>   - Its signer certificate SHA-256 is `42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a`, the same as 1.0.53 to 1.0.80; `sign.sh` checked it against the recorded digest.
> - **Its device check is Partial on API 36 emulator evidence, under the standing decision (CLAUDE.md, Versioning: the user owns no Android device), as at 1.0.53 to 1.0.80.** <the emulator steps and readings: `versionName` 1.0.82, `versionCode` 1000082; a cold start; this release's surface (a highlighted species picker option's scientific name, a Family Tree family row); the crash buffer and main log judged by process name.>
> - **F-Droid, read at <time>:** fdroiddata `master` <CurrentVersion and entries>; the logs for 10000791/2/4, 10000801/2/4, 10000811/2/4 and 10000821/2/4 <404 or result>; f-droid.org publishes <versions> (`suggestedVersionCode` <code>). So **1.0.82 is <one of the seven states>** and **1.0.81 is <one of the seven states>** (most likely superseded on F-Droid by 1.0.82, if the bot had not run between the two tags). (At the 1.0.80 ship's read, 2026-12-01 06:59 UTC: `master` had `CurrentVersion` 1.0.78 and no 1.0.79 or 1.0.80 entry, newest recipe commit `9d61285b` of 2026-11-29; the logs for the 1.0.79 and 1.0.80 codes answered 404; f-droid.org published 1.0.77, 1.0.76 and 1.0.74, `suggestedVersionCode` 10000774.)
> - **Nothing was sent to fdroiddata:** this tag changes no toolchain pin (`scripts/android/toolchain.env` and the recipe's `tauri-cli` 2.11.2 are unchanged) and no recipe build step. The in-repo recipe names 1.0.82 (codes 10000821, 10000822 and 10000824) and the tag's full commit `<sha>` (recipe commit `<sha>`), and the three per-processor changelogs are in the tag.
> - **WebView:** <version>, <unchanged since the last measurement, or re-measured>.

Also update in place, from the same read, the F-Droid lines of the **1.0.79** and **1.0.80** Android entries (the 1.0.80 entry ends "the next ship's read records which"), as 1.0.77's ship updated 1.0.74's and 1.0.75's.

## Desktop section

> ### 1.0.82 SHIP (2026-12-<dd>)
>
> **ENTRY FROM THE 1.0.82 SHIP (<dates>): Mac and Windows released; 1.0.81 was never released for the desktop.**
> - **1.0.82:** release `<id>` (https://github.com/dtgibson/snowraven/releases/tag/v1.0.82), published <time> by `release.sh` from the tag `v1.0.82` on `<sha>`, after the run of record (`<run id>` on `<sha>`) read green in every job. The fix it ships after was read green first on `main` with no version (`<run id>` on `<sha>`, every job), following 1.0.77's fix-forward rule. **Mac:** `SnowRaven_1.0.82_universal.dmg`, notarization Accepted and stapled; the published file, downloaded independently (SHA-256 `<sha256>`), passes `codesign --verify`, `stapler validate` and `spctl` ("accepted", "Notarized Developer ID"). **Windows:** `SnowRaven_1.0.82_x64-setup.exe` (SHA-256 `<sha256>`), byte-identical to the artifact of `<run id>`, the only Windows run on the tag's commit, signed for the updater with the local key (unsigned for Authenticode, as always). **Update feed:** `latest.json` at 1.0.82 with `darwin-aarch64`, `darwin-x86_64` and `windows-x86_64`, and `releases/latest/download/latest.json` serves it, so the in-app update reaches every desktop install.
> - **1.0.81 has no desktop release:** the tag `v1.0.81` exists (`330e92c8`) and its Windows CI run `46603843815` built green, but no GitHub release, DMG or `latest.json` was published for it, so every desktop install goes from 1.0.80 to 1.0.82.
