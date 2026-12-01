# 1.0.82: the RELEASE_LEDGER.md text this ship wrote

Drafted by The Deployer in phase A, 2026-12-01 (PST), filled at the ship from reads made then (`decisions.md` D-32 to D-36), and reworked after the user's iPhone check of build 1.0.82 (1.0.82.1) found a Family Tree defect (D-37): **1.0.82 has a `VALID` TestFlight build, no App Store record and no submission, and rolls up into the next version that reaches the App Store, planned as 1.0.83, with 1.0.79, 1.0.80 and 1.0.81.** There are no record or submission slots left here: the version that carries these four writes its own ids.

**Written to `RELEASE_LEDGER.md`** in the same errand and commit as this rework (2026-12-01), by this session as the one writer of the ledger until its records push, by agreement with the other open session, which asked for the Android-line corrections to its 1.0.79 and 1.0.80 entries. Each block below is the exact text written; the line above it names where it went. This file replaces `ledger-draft-1.0.81.md`, whose 1.0.81 entries never happened; 1.0.81's sentences ride inside the 1.0.82 entries, as 1.0.76's rode inside 1.0.77's.

Times: the 1.0.81 push was 2026-12-01 08:05 UTC (00:05 PST) and its run of record went red at about 09:22 UTC; the 1.0.82 push was 2026-12-01 20:51 UTC (12:51 PST).

## App Store section

**1. The rollup list,** in "Rhythm, rollups and the three genuine skips": this replaced the open item that began "and 1.0.79 and 1.0.80 into the next version that reaches the App Store", so the list runs 1.0.72 into 1.0.73, then 1.0.76 into 1.0.77 (the item the list lacked, decided at D-29), then the reopened item.

<!-- BLOCK rollup-items -->
and 1.0.76 into 1.0.77 (2026-11-24 UTC, decided by the user on 2026-11-22 PST after 1.0.76's ship stopped on a red run of record, family-rollups-and-tree D-69, before any 1.0.76 record existed, so nothing was withdrawn: the new 1.0.77 record `219335a5` carries it, submitted as `c0d7ce7d`; 1.0.76's TestFlight build is 1.0.76.1 `45035c16`), and 1.0.79, 1.0.80, 1.0.81 and 1.0.82 into the next version that reaches the App Store, planned as 1.0.83 (1.0.79 and 1.0.80 directed by the user on 2026-12-01 UTC, family-tree-unseen-branches D-106 and D-108, and confirmed with 1.0.81 at 1.0.82's production sign-off, sci-name-contrast-docs-tauri D-27 and D-29; 1.0.82 joined them on 2026-12-01 when the user's iPhone check of its build found a Family Tree defect, sci-name-contrast-docs-tauri D-37; none of the four had a record when it joined, so nothing is withdrawn; their TestFlight builds are 1.0.79.1 `269851c5`, 1.0.80.1 `3097f74f` and 1.0.82.1 `7ebb04cc`; 1.0.81 was tagged and its ship stopped before release by a red run of record, so it has no build and no train; the carrier's ship writes here its number and the record and submission ids that carry them)
<!-- END -->

**2. The third miss, said where it is fixed,** after the paragraph's sentence ending "only DECISIONS.md separated them.":

<!-- BLOCK third-miss -->
 **1.0.76 was missing from this list until the 1.0.82 ship (2026-12-01), the THIRD time it has been found incomplete:** 1.0.76 ended with a `VALID` build (1.0.76.1 `45035c16`) and no record of its own, the exact case the list exists for, and only the 1.0.77 entry and its reconciliation accounted for it.
<!-- END -->

**3. A last bullet on the 1.0.79 entry:**

<!-- BLOCK as-1079 -->

- **CARRIER MOVED AT THE 1.0.82 SHIP (2026-12-01):** 1.0.82 reached TestFlight (build 1.0.82.1 `7ebb04cc`, `VALID`) but not the App Store: the user's iPhone check of that build found a Family Tree defect, so no 1.0.82 record was created and nothing was submitted (sci-name-contrast-docs-tauri D-37). 1.0.79 rolls up into the next version that reaches the App Store, planned as 1.0.83, together with 1.0.80, 1.0.81 and 1.0.82, and that version's ship writes here the record and submission ids that carry it. Build 1.0.79.1 stays in TestFlight with no record of its own.
<!-- END -->

**4. A last bullet on the 1.0.80 entry:**

<!-- BLOCK as-1080 -->

- **CARRIER MOVED AT THE 1.0.82 SHIP (2026-12-01):** 1.0.82 reached TestFlight inside the end-of-2026-12-02 window D-108 set (build 1.0.82.1 `7ebb04cc`, `VALID` at 22:15:38 UTC on 2026-12-01) but not the App Store: the user's iPhone check of that build found a Family Tree defect, so no 1.0.82 record was created and nothing was submitted (sci-name-contrast-docs-tauri D-37). 1.0.80 rolls up into the next version that reaches the App Store, planned as 1.0.83, together with 1.0.79, 1.0.81 and 1.0.82, and that version's ship writes here the record and submission ids that carry it. Build 1.0.80.1 stays in TestFlight with no record of its own.
<!-- END -->

**5. The new entry,** after the 1.0.80 entry, closing the App Store section:

<!-- BLOCK as-1082 -->

### 1.0.82 SHIP (2026-12-01)

**ENTRY FROM THE 1.0.82 SHIP (2026-12-01 UTC and PST): TestFlight build VALID; the user's iPhone check found a Family Tree defect; ROLLED UP into the next version that reaches the App Store (planned as 1.0.83), with 1.0.79, 1.0.80 and 1.0.81; no version record or submission was made for 1.0.82.** 1.0.78 is `READY_FOR_SALE` and 1.0.79 and 1.0.80 have no record (above), so nothing was in review.
- **1.0.81 is a ROLLUP with no build of its own (family-tree-unseen-branches D-108; sci-name-contrast-docs-tauri D-25, D-27 and D-29), first into 1.0.82 and, since that version's device check (below), into the next version that reaches the App Store.** It was tagged (`v1.0.81` on `330e92c8`, pushed 2026-12-01 08:05 UTC) and its ship stopped before `./release.sh` on a red run of record (Pipeline `46603844657` on `ef396b74`: one row of the Family Tree browser check, in WebKit, a race in the check rather than in the app). **No TestFlight build of 1.0.81 was ever uploaded**, so there is no 1.0.81 train, no record and no submission; the IPA built and validated before the push (sci-name-contrast-docs-tauri D-24) was never uploaded. 1.0.82 carries everything 1.0.81 held, with no change to the app beyond the version.
- **The build:** exactly one build on the new 1.0.82 train: **1.0.82 (1.0.82.1), delivery and build id `7ebb04cc-e26d-4aac-971e-c7c1f833d4c1`**, `VALID` (first read so at 22:15:38 UTC; App Store Connect's `uploadedDate` 22:14:03 UTC), min OS 16.0, `usesNonExemptEncryption` false. `altool` uploaded it from 22:12:17 to 22:13:17 UTC (14:12 PST; plus the routine `CDUploaderStateInfoResumeFilePath` line), with `--validate-app` clean immediately before it (22:11:16 to 22:12:09 UTC, and once before the push, 17:42:30 to 17:43:36 UTC), from the archive built on the release commit `a5109215` (tag `v1.0.82`) before any push, with Xcode 27.2 against the iOS 27.2 SDK. The release commit stamped both plists 1.0.82 (1.0.82.1), so the archive left the tree clean. The uploaded IPA's SHA-256 is `8c2833b5faed7b26ac1f83ca46e5e3db37eef73aa24eef794c39e5eb0f291609` (16,782,536 bytes).
- **The user's iPhone check of that build (2026-12-01, sci-name-contrast-docs-tauri D-37)**, recorded in paraphrase: in the Family Tree's tree view, once Fit has been pressed, the tree stops responding to taps and other interaction until Expand all, Collapse all or Reset is pressed. The user did not say whether the other steps passed, so none is recorded as passed (asked for: open the app; a Family Tree row and tree node keeping their second name readable; Search's highlighted scientific name reading clearly; and the Family Tree steps 1.0.79 and 1.0.80 owe, Show the rest of the tree, then Expand all and presses on the tree). The defect is read as older than 1.0.82's own changes (the gray tokens and the Tauri patch) and was not reproduced at this ship. **No version record was created and nothing was submitted.** The report went to the session that owns the Family Tree code, and the fix ships as the next version on every platform; Mac, Windows and Android 1.0.82 stay released. The What's New approved for the record that carries these versions (sci-name-contrast-docs-tauri D-20 and D-27) was not written to App Store Connect.
- **The reads (GET only):** before the upload (22:02:40 UTC), 40 version records, all `READY_FOR_SALE`, the newest 1.0.78; 10 review submissions, all `COMPLETE`; 104 trains and 112 builds, every build `VALID`. After it (22:16:02 UTC), 105 trains and 113 builds, every build `VALID`, the new 1.0.82 train holding exactly one build and no record, and still no 1.0.81 train. From 1.0.13 on, 69 trains, 30 with no record of their own: the 27 the 1.0.77 entry accounts for plus 1.0.79, 1.0.80 and 1.0.82, which roll up into the next version that reaches the App Store. 1.0.81 has no train, so the records jump from 1.0.78 to that version, and only this entry and the rollup list say why.
<!-- END -->

## Android section

**6. A last bullet on the 1.0.78 entry:**

<!-- BLOCK and-1078 -->

- **Updated at the 1.0.82 ship (read 2026-12-01 22:02 and 22:16 UTC): included and built, not yet published.** The logs for 10000781, 10000782 and 10000784 each end `Successfully built com.dtgibson.snowraven:` with its own code and `from 80602f19d427ba362fe89e7f153842ce91b478ab`; f-droid.org publishes 1.0.77, 1.0.76 and 1.0.74, and fdroiddata `master` carries 1.0.78's entries beside 1.0.79's.
<!-- END -->

**7. A last bullet on the 1.0.79 entry** (the correction the other session asked for):

<!-- BLOCK and-1079 -->

- **Updated at the 1.0.82 ship (read 2026-12-01 22:02 and 22:16 UTC): included and this tag not yet built, with its own entries in the recipe; the expectation above (superseded by 1.0.80) did not hold.** The bot's commit `523478d7` (2026-12-01 08:47:53 UTC) added 1.0.79's three entries on `4bc0391b` and set `CurrentVersion` 1.0.79, not 1.0.80, though the `v1.0.80` (05:39 UTC) and `v1.0.81` (08:05 UTC) tags were pushed before that commit; the logs for 10000791, 10000792 and 10000794 answer 404.
<!-- END -->

**8. A last bullet on the 1.0.80 entry** (the correction the other session asked for):

<!-- BLOCK and-1080 -->

- **Updated at the 1.0.82 ship (read 2026-12-01 22:02 and 22:16 UTC): included and this tag not yet built, with no entry in the recipe; the expectation above (1.0.80 added and 1.0.79 superseded) did not hold.** The bot's 08:47 UTC run added 1.0.79, not 1.0.80, though this tag was pushed at 05:39 UTC; the logs for 10000801, 10000802 and 10000804 answer 404. The bot adds the newest tag it finds, so its next run most likely adds 1.0.82, which would leave 1.0.80 superseded on F-Droid by 1.0.82 (the 1.0.82 entry).
<!-- END -->

**9. The new entry,** after the 1.0.80 entry, closing the Android section:

<!-- BLOCK and-1082 -->

### 1.0.82 SHIP (2026-12-01)

**ENTRY FROM THE 1.0.82 SHIP (2026-12-01 UTC and PST): APK attached; F-Droid included and this tag not yet built. 1.0.81 has no GitHub APK; on F-Droid it is included and this tag not yet built.**
- **1.0.81 was never released here:** the tag `v1.0.81` exists (`330e92c8`) and its Android CI run `46603843692` built green, but no GitHub release exists for it, so no APK was signed or attached. The in-repo recipe at that tag names 1.0.81 (codes 10000811, 10000812 and 10000814) and the tag's full commit `330e92c826032757c7e0d22d6888de1d32eaccc0` (recipe commit `5b2cfe76`), and the three per-processor changelogs are in the tag, so F-Droid's bot can build it on its own. 1.0.81 holds the same app changes as 1.0.82, so if F-Droid publishes it, its users receive the same release under the earlier number.
- **The APK:** `SnowRaven_1.0.82_android_universal.apk` is on the v1.0.82 GitHub release (`465508843`, asset `819454774`, 80,176,770 bytes; SHA-256 `a936f8baa1ee846ce4423009b8657b587e6cd3427404736d3dfd82951ad00bf4`), attached 2026-12-01 22:10:43 UTC. `attach.sh` downloaded it back byte-identical, and the release's own asset digest reads the same.
  - It was signed from the CI artifact of the tag's run `46742362605` (the unsigned APK's SHA-256 is `36eeafcec83b7ec72f673d3450f6c0207e3d6d382a428cd89f5e682b8e994983`).
  - Its signer certificate SHA-256 is `42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a`, the same as 1.0.53 to 1.0.80; `sign.sh` and `attach.sh` checked it against the recorded digest.
- **Its device check is Partial on API 36 emulator evidence, under the standing decision (CLAUDE.md, Versioning: the user owns no Android device), as at 1.0.53 to 1.0.80.** The exact attached bytes were installed over 1.0.79 on the local API 36 emulator (`sr-api36-phone`, `-gpu host`, started on its own port with every `adb` call addressed to `emulator-5580`, airplane mode on so nothing left the emulator):
  - `versionName` 1.0.82, `versionCode` 1000082, minSdk 26, targetSdk 36;
  - a cold start `Status: ok`, `COLD`, in 350 ms, to Weather with both key notices;
  - **the release's own surfaces**, on the synthetic demo backup seeded at 1.0.79 (every submission id in the S9 range): Search's highlighted row (Rock Pigeon, highlighted by an arrow-down key) drew its scientific name in the full text color, `#0F1117` on `#F0FAF4`, 17.69:1; Family Tree drew 149 species, 45 of 249 families and 19 of 45 orders, a family row's second name in the new gray `#676D7B` on white (5.18:1) and on the expanded row's panel (4.97:1), and, in the full-screen tree, a tapped family node selected with its second name `#676D7B` on the selected fill `#E8F5EE` (4.62:1, above 4.5); Fit was not pressed, so this check neither shows nor rules out the defect the iPhone check found (the App Store entry);
  - before the install the crash buffer held 0 lines; after the session the crash buffer held 0 lines, the main log no `FATAL EXCEPTION`, no SnowRaven `AndroidRuntime` line and no ANR, and the app was alive. The emulator was then stopped by serial.
- **F-Droid, read at 2026-12-01 22:02:58 UTC and again at 22:16:10 UTC, unchanged between the two:** fdroiddata `master` has `CurrentVersion` 1.0.79 and `CurrentVersionCode` 10000794, with 1.0.79's three entries on `4bc0391b` added by the bot's commit `523478d7` ("bot: Update SnowRaven to 10000794", 2026-12-01 08:47:53 UTC), and no entry for 1.0.80, 1.0.81 or 1.0.82, although the `v1.0.80` (05:39 UTC) and `v1.0.81` (08:05 UTC) tags were pushed before that commit; the logs for 10000791/2/4, 10000801/2/4, 10000811/2/4 and 10000821/2/4 all answer 404 (not attempted), while 1.0.78's three logs end `Successfully built ... from 80602f19`; f-droid.org publishes 1.0.77, 1.0.76 and 1.0.74 (`suggestedVersionCode` 10000774). So **1.0.82 is included and this tag not yet built**, and so are **1.0.80 and 1.0.81**, none of them yet in the recipe. The bot adds the newest tag it finds, so its next run most likely adds 1.0.82, which would leave 1.0.80 and 1.0.81 superseded on F-Droid by 1.0.82; the next ship's read records which.
- **Nothing was sent to fdroiddata:** this tag changes no toolchain pin (`scripts/android/toolchain.env` and the recipe's `tauri-cli` 2.11.2 are unchanged) and no recipe build step. The in-repo recipe names 1.0.82 (codes 10000821, 10000822 and 10000824) and the tag's full commit `a510921566a7f0bc92512756667b104bd9c47711` (recipe commit `706e8f40`), and the three per-processor changelogs are in the tag.
- **WebView:** 133 (133.0.6943.137), unchanged since the last measurement.
<!-- END -->

## Desktop section

**10. The new entry,** at the end of the file:

<!-- BLOCK desk-1082 -->

### 1.0.82 SHIP (2026-12-01)

**ENTRY FROM THE 1.0.82 SHIP (2026-12-01 UTC and PST): Mac and Windows released; 1.0.81 was never released for the desktop.**
- **1.0.82:** release `465508843` (https://github.com/dtgibson/snowraven/releases/tag/v1.0.82), published 2026-12-01 22:07:56 UTC by `release.sh` (22:02:15 to 22:07:56 UTC, notarization submission `b71afbb6-d8e7-4907-b62d-5d3ae0dcbd16` Accepted) from the tag `v1.0.82` on `a5109215`, after the run of record (`46742363742` on `0a5e7e3f`) read green in every job, the Frontend job taking 65 min 49 s on the runner. **That run's Native job was cancelled by GitHub for runner capacity before it started (no runner, no step), and was re-run alone once under the user's choice for this ship (sci-name-contrast-docs-tauri D-31):** attempt 2 passed it (21:58:38 to 22:00:10 UTC); Backend and Frontend are attempt 1's, green. The fix it ships after was read green first on `main` with no version (`46703871202` on `29641713`, every job, its Native job likewise never started on attempt 1 and green on attempt 2, 20:49:02 to 20:50:07 UTC), following 1.0.77's fix-forward rule. **Mac:** `SnowRaven_1.0.82_universal.dmg`, notarization Accepted and stapled; the published file, downloaded independently (SHA-256 `fe88ae8455fbac1765b66d458bbae880be3ff6b8e818b46ba38c58c060d6a765`), passes `codesign --verify`, `stapler validate` and `spctl` ("accepted", "Notarized Developer ID"). **Windows:** `SnowRaven_1.0.82_x64-setup.exe` (SHA-256 `a9bf877a38e91d889f2f52a0e6295e34d9b93e90b1e2575eb66aedc31608bf6f`), byte-identical to the artifact of `46742362555`, the only Windows run on the tag's commit, signed for the updater with the local key (unsigned for Authenticode, as always). **Update feed:** `latest.json` at 1.0.82 with `darwin-aarch64`, `darwin-x86_64` and `windows-x86_64`, each signature equal to its `.sig` asset, and `releases/latest/download/latest.json` serves it, so the in-app update reaches every desktop install.
- **1.0.81 has no desktop release:** the tag `v1.0.81` exists (`330e92c8`) and its Windows CI run `46603843815` built green, but no GitHub release, DMG or `latest.json` was published for it, so every desktop install goes from 1.0.80 to 1.0.82.
<!-- END -->
