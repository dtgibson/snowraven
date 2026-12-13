# Deployment: stats-key-metrics-layout, SnowRaven 1.0.85

Phase A, preparation, 2026-12-12, by The Deployer. Nothing is public: no push, tag, release, upload, attach or store write has happened, and no published copy has been applied. This file is not committed.

## Where things stand

- **Branch** `weft/stats-key-metrics-layout`, two local commits on `origin/main` at `729c64a8`, not pushed:
  - `810dfba071a31746d9a0d89c611d0d965f6603d7` fix(stats): Statistics' stat tile strips fill their boxes at every width and text size
  - `e97d495809512bad23cf3315b61ae617212c5533` docs(records): the stats-key-metrics-layout bug brief (the QA and security reports are gitignored by `pipeline/.gitignore` and stay local)
- **Uncommitted, the 1.0.85 version set:** `frontend/package.json` and `frontend/package-lock.json`; `src-tauri/tauri.conf.json` (1.0.85, versionCode 1000085); `CHANGELOG.md` (`## [1.0.85] - 2026-12-12`); `website/index.html` (the version pill, its `aria-label`, and the footer line; nothing else on the page); `pipeline/android-release/fdroid/com.dtgibson.snowraven.yml` (versions, codes 10000851, 10000852 and 10000854, `CurrentVersionCode` 10000854; its `commit:` lines still name 1.0.84's commit and move in a follow-up commit); and both iOS plists stamped 1.0.85 (1.0.85.1), the values the archive writes, as 1.0.84's release commit carried.
- **Untracked in this folder:** `held/` (the published copy waiting for the user's yes), `backup-crosscheck.pl` (security I-1), `set_recipe_commit.py` (the recipe follow-up) and this file.
- **Parallel ships, read in this phase:** `origin/main` at `729c64a8`, the tags end at `v1.0.84`, the latest `Pipeline` run (on `729c64a8`) green, and no `release.sh`, `xcodebuild`, `notarytool`, `altool` or Gradle process from another session. Read again before the push (step 7).

## Gates on the release tree

Run with the bump in place and held option A applied, then the held patch reverted:

- `npm run build`: exit 0. It was also run with the bump alone and with option B applied. All three `frontend/dist` trees are byte-identical across 222 files, so the held guard file adds no CSS rule.
- Full vitest: 605 files passed and 5 skipped; 13,780 tests passed and 11 skipped.
- The named version and copy guards: 8 files, 133 tests passed:
  - androidVersionSource
  - fastlaneMetadata
  - fdroidRecipe
  - icloudKeysPublishedClaims
  - iosSceneManifest
  - statsTilesWhatsNew1085PublishedClaims
  - setupGuideWhatsNew1084PublishedClaims
  - verifyGateShards
- `npx eslint .`: exit 0. The `website/tools` tests: 19 of 19 passed.
- With the held patch reverted, `fastlaneMetadata.test.ts` alone goes red, naming exactly the three missing 1.0.85 changelog files. That is the held copy's gate.
- After the plist stamp: `iosSceneManifest.test.ts` and `androidVersionSource.test.ts` passed (37 tests).
- The backend suite is not run: no backend file changed.
- The real-engine rehearsal with frames delayed (`SR_VERIFY_SLOW_MS=300`, both engines) is on record from QA on this code. The harness and the strips are unchanged since.
- `CHECK_ONLY=1 zsh -lc ./release.sh` on the clean tree right after the two commits: exit 0.
  - It listed two npm advisories in the frontend's dev tree (cross-spawn, minimatch), both under eslint.
  - `npm ls --omit=dev` names neither, so nothing shipped is affected. This is a dev-only follow-up, not part of this ship.

## Store and toolchain state (GET-only reads, 2026-12-12)

- **App Store Connect:**
  - 1.0.84 is `READY_FOR_SALE` (approved and live), and its review submission is `COMPLETE`.
  - All 42 records are `READY_FOR_SALE`. There is no 1.0.85 record or TestFlight train. All 115 builds are `VALID`.
  - 1.0.85 therefore goes on a new record of its own. Nothing is in review and nothing rolls up.
- **F-Droid**, from fdroiddata's recipe on `master`, the monitor build logs for each code, and the f-droid.org package API:
  - 1.0.83: included and this tag picked up (published, the suggested version).
  - 1.0.84: included and built, not yet published. All three codes built successfully on 2026-12-12.
  - 1.0.85: not yet tagged.
  - Masking the versions, the in-repo recipe equals fdroiddata's header, newest build entries and trailer, so nothing goes to fdroiddata. The update bot takes the tag.
- **Xcode:** `xcodebuild -checkFirstLaunchStatus` exits 0. This is Xcode 27.2 with the iOS SDK at 27.2, which meets the 27.1 floor.

## Published pictures

Each set was compared with the after-fix build of this tree on the synthetic demo dataset (368 checklists, every id in the `S9` range). The App Store and website frames were captured with the committed tools, run from a copy of `website/tools/` in the session scratchpad so nothing was written into the repository. The tablet frame was captured on the local `sr-api36-tablet` emulator.

| Set | Frame | Verdict | How established |
|---|---|---|---|
| App Store iPhone 6.9-inch | `02-statistics` | unchanged | Recaptured. The only differing pixels are anti-aliasing in a 54 by 22 px box on the Tip card's label; the strip is 2 + 2 + 2 before and after. |
| App Store iPad 13-inch | `02-statistics` | **differs** | Life List Totals goes from 5 + 1 (one tile alone) to 3 + 3. The composed frame differs only in the strip region, and the other 20 composed frames reproduce the committed ones pixel for pixel. |
| App Store iPhone Duo | `02-statistics` | **differs** | Life List Totals goes from 4 + 2 (two empty cells) to 3 + 3. |
| App Store, all three sets | `06-breeding-codes` and the other frames | unchanged | They draw other tabs. Frame 6 is the Breeding Codes tab's matrix, not Statistics' Breeding Stats. |
| Website | `statistics.webp`, `statistics-dark.webp` | **differ** | The strip had an empty seventh column at 1600 px; after the fix the six tiles span it. Only rows 297 to 339 differ. |
| Website | `statistics-mobile.webp` | unchanged | No pixel differs beyond WebP noise. |
| Website | `breeding.webp` and the rest | unchanged | They draw other tabs. |
| F-Droid tablet | `tenInchScreenshots/2.png` | **differs** | The empty seventh column again. Every pixel outside the strip, status bar and side menu included, is identical to the published frame. |
| F-Droid tablet | 1, 3 to 6 | unchanged | They draw other tabs. |
| F-Droid phone | 1 to 6 | unchanged | Frame 2 is scrolled past the strip; the others draw other tabs. |

Five pictures in three sets differ, and each published one shows the defect this release fixes. They are published copy, so each waits for the user's yes, and the F-Droid frame must be in the tagged tree. The pairs are in the session scratchpad's `pictures/pairs/` folder (`*-PUBLISHED.*` beside `*-AFTER.*`, plus crops and side-by-sides).

## What needs the user, at one gate, before anything public

1. **The production sign-off** for 1.0.85 on every platform.
2. **The release sentence.**
   - It is the App Store What's New (held W1, written to App Store Connect at step 16) and the three F-Droid changelogs (held W2).
   - The choices are A, B or the user's own sentence. The text and character counts are in `held/whats-new/proposed.txt`.
3. **The five pictures** above.
   - Recommended: yes. The published ones show the 5 + 1, 4 + 2 and empty-column layouts this release removes.
   - If the answer is no, record it as a decision with its reason, per the v1.0.74 rule.

## Orchestrator runs, in order, each beside the user's own answer

1. **Security I-1, before the push.** The run folder's records are cross-checked against the stored eBird backup.
   - The command, from the repository root, reading the backup in place:
     ```
     perl pipeline/stats-key-metrics-layout/backup-crosscheck.pl <stored backup> pipeline/stats-key-metrics-layout/bug-brief.md pipeline/stats-key-metrics-layout/qa-report.md pipeline/stats-key-metrics-layout/security-report.md pipeline/stats-key-metrics-layout/deployment.md pipeline/stats-key-metrics-layout/held/README.md pipeline/stats-key-metrics-layout/held/whats-new/proposed.txt website/tools/verify/verify-stats-tile-strips.mjs
     ```
   - Exit 0 is clean.
   - Exit 1 is a hit: stop, and re-make the unpushed commits without it.
   - Exit 2 means the planted control failed: stop.
   - The script prints only file, line, detector and a length, never a matched value.
2. **Apply the approved copy.**
   - W2: `python3 -I pipeline/stats-key-metrics-layout/held/write_fdroid_changelogs.py . A`, or `B`, or the user's own sentence in quotes.
     - It writes the three changelogs and their guard.
     - It refuses unless the version code is 1000085, the sentence is one printable-ASCII sentence of at most 499 characters with no em dash, nothing exists under the unsplit code, and no target file holds other text.
   - Pictures, if approved, copy these from the session scratchpad's `pictures/rig/` folder:
     - `website/assets/shots/statistics.webp`
     - `website/assets/shots/statistics-dark.webp`
     - `appstore/screenshots/raw/ipad-13/02-statistics.png`
     - `appstore/screenshots/raw/iphone-duo/02-statistics.png`
     - `appstore/screenshots/ipad-13/02-statistics.png`
     - `appstore/screenshots/iphone-duo/02-statistics.png`
   - From `pictures/pairs/`, copy `fdroid-tenInch-2-AFTER.png` to `fastlane/metadata/android/en-US/images/tenInchScreenshots/2.png`.
   - Then update rows 9 and 16 of `pipeline/app-store-listing-polish/asc/composed-frames-checksums.txt` and their twins in `.json`:
     - ipad-13 02: md5 `9f13c037a1c771af793954e4f53b967c`, sha256 `0fe6dfa5e614656191f43bcf128313aa6e9775eb2a09ef7a8be185187fc7d6cb`, 585,063 bytes
     - iphone-duo 02: md5 `496d654c53e56785197db033f5d8d2ab`, sha256 `78098235f2f7cf034d30868ba103ec19ec4cbe3c18512dff2b298dd6b9e92fdf`, 471,607 bytes
   - The new composed frames pass `compose-appstore.test.mjs`. The tablet frame is 2560 by 1600 RGBA, like the published one.
3. **The builder re-runs the gates** on that tree: `npm run build`, the full vitest suite, `npx eslint .`, and `npm test` in `website/tools`.
4. **Local commits.**
   - If the pictures were approved: one commit for the five pictures and the checksum record, before the release commit, so the tag's tree carries them.
   - Then the release commit: the version set, the three changelogs and their guard, and both plists. Use the message shape of 1.0.84's: `chore(release): 1.0.85, ...`, with the approved sentence quoted in the body.
5. **The builder builds the iOS archive and validates it, before any push.**
   - Archive 1.0.85 (1.0.85.1) from the release commit, following the release skill's iOS section (the shims, `tauri ios build`, and the manual-signing export).
   - `git status` must read clean afterwards, because the plists are already stamped.
   - Run `xcrun altool --validate-app` on the IPA, and record its SHA-256.
6. **The recipe follow-up.**
   - Run `python3 -I pipeline/stats-key-metrics-layout/set_recipe_commit.py <full release commit id>`.
   - It refuses an id that is not the 1.0.85 release commit, and it rewrites only the three `commit:` lines. It was tested in a scratch clone, and `fdroidRecipe.test.ts` passed on its result.
   - Commit as `fix(fdroid): the recipe names v1.0.85's commit`.
7. **Read again for a parallel ship.**
   - `git fetch origin`; `origin/main` must still be `729c64a8`.
   - `gh run list --branch main --limit 3` must show no run in progress from another session.
   - No other session may be running `release.sh` or an iOS build.
   - If `main` moved, stop and coordinate first. Never force anything.
8. **The push:** `git push origin weft/stats-key-metrics-layout:main`. It is a fast-forward from `729c64a8`, with no tag. If push protection refuses it, fix the commits and never bypass.
9. **The run of record.**
   - The `Pipeline` run on the pushed tip must be green in every job: Backend, Frontend, Native and each real-engine shard. The rest shard now carries `verify-stats-tile-strips` under its 65-minute limit.
   - The Pages deploy must be green, and the live site must read v1.0.85 in the pill and footer (plus the new Statistics pictures, if they were approved).
   - If a job is red, stop and fix on top; it is never re-run. A job GitHub cancelled before its first step is re-run alone.
10. **The tag**, on the release commit (not the recipe commit, as at 1.0.84):
    ```
    git tag -a v1.0.85 <release commit> -m "SnowRaven 1.0.85: ..."
    git push origin v1.0.85
    ```
11. **Windows and Android CI** on the tag must both be green.
12. **Desktop:** `zsh -lc ./release.sh`. The login keychain must be unlocked.
13. **Android.**
    - The builder runs `scripts/android/preflight.sh`.
    - The builder runs `scripts/android/sign.sh <UNSIGNED_APK>` with `SNOWRAVEN_ANDROID_SIGNER_SHA256` set to the recorded signer.
    - The builder checks those exact bytes on the local `sr-api36-phone` emulator: a cold start, Statistics with its strips filling their rows, and an empty crash buffer.
    - The builder runs `DRY_RUN=1 scripts/android/attach.sh <SIGNED_APK>`.
    - Then the orchestrator runs `ANDROID_DEVICE_CHECK=partial ANDROID_CHECKED_SHA256=<sha> SNOWRAVEN_ANDROID_SIGNER_SHA256=<recorded signer> scripts/android/attach.sh <SIGNED_APK>`. Partial is by the standing no-device decision.
14. **TestFlight:** `xcrun altool --upload-app`, with the same file and credentials as the validation. The builder then reads the build until it is `VALID`.
15. **The user's iPhone check** of that build (steps below).
16. **App Store.**
    - Create the 1.0.85 record on build 1.0.85.1: `AFTER_APPROVAL`, no phased release, as 1.0.84.
    - Set What's New to the approved sentence.
    - Read every listing field back against `appstore/LISTING.md`, the promotional text included. `appstore/REVIEW_NOTES.md` is unchanged.
    - Screenshots, if the retakes were approved, using the commands in `pipeline/app-store-listing-polish/asc/`:
      1. `node asc-screens.mjs plan --loc <en-US id>`
      2. `replace --family ipad-13 --execute`
      3. `replace --family iphone-duo --execute`
      4. `readback`, which must end ALL MATCH, 21 of 21.
    - If the retakes were not approved, read the sets back unchanged.
    - Submit.
17. **Records.**
    - `RELEASE_LEDGER.md`:
      - App Store: 1.0.85 on its own record, nothing rolled up, and 1.0.84 approved and live.
      - Android: the APK and its signer, and the F-Droid state word for 1.0.85 and for 1.0.84 from the three reads.
      - Desktop.
    - The run's decisions file.

## Builder prepares (no public effect)

The gates; the iOS archive and `--validate-app`; the Android preflight, signing and emulator check, and the attach dry run; a dry-run script for the App Store record writes that prints each request; and every GET read of GitHub, F-Droid and App Store Connect.

## The iPhone check to request

**This release's change** (Statistics):
1. Open SnowRaven and go to Statistics.
2. In Life List Totals, each row of tiles fills the box's width, with no blank cell or blank stretch at the end of a row. Check in portrait, then landscape.
3. Do the same for Effort & Outings, in both its Totals and Key metrics strips, and for the Breeding Stats tiles.
4. Optional: with a larger text size, the tiles still fill their rows, and Breeding Stats' Confirmed and Probable stay apart.

**Routine:** the app opens to its usual tab, with files and keys in place.

No widget steps: this release changes no widget, vendored tao or Swift code.

## Phase B: the iOS archive and the staged store steps (2026-12-12, by The Deployer)

Built from HEAD `85513f16` on `main`'s pushed tip. Its tree differs from the release commit `70e869aa` only in the F-Droid recipe's three `commit:` lines, and nothing public was done.

- **Toolchain:** the three `/tmp/xcshim` shims were recreated first. `xcodebuild -checkFirstLaunchStatus` exited 0 before any simulator or build call. This is Xcode 27.2 (27B52), iOS SDK 27.2, Swift 6.4.2. The login keychain was unlocked, and both App Store Connect variables were present, mapped to Tauri's names without being printed.
- **Archive:** there was no earlier archive to move aside, since this worktree had no `gen/apple/build`. `tauri ios build --export-method app-store-connect --build-number 1` ran outside the sandbox and printed `** BUILD SUCCEEDED **`.
  - 220 iOS crates compiled. Host build scripts were already in `src-tauri/target/release` from the Android build. The whole command took 2 min 59 s.
  - Tauri's own export was refused with "No Account for Team" and "No profiles found", the expected third wording.
  - The archive is stamped 1.0.85 (1.0.85.1), the widget too, created at 16:00:54.
- **Platform checks:**
  - All 9 `out/swift-rs/**/lib*.a` report `platform 2`.
  - The archived `SnowRaven` reports `platform IOS` (minos 16.0, SDK 27.2), and the widget reports `platform IOS` (minos 17.0).
- **Widget signing:** the archived appex was `not signed at all`. It was signed ad hoc with `snowraven_widgets.entitlements`, and then listed the App Group.
- **Export:** the manual-signing export with `~/.tauri/snowraven-ios-export-options.plist` printed `** EXPORT SUCCEEDED **`.
  - In `DistributionSummary.plist`, the app is on "SnowRaven iOS App Store iCloud AppGroup 20260924" with the App Group, the three iCloud keys and `icloud-container-environment` Production. The widget is on "SnowRaven Widgets App Store" with the App Group and no other capability. Both are signed Apple Distribution, team 8QKC3L2FKP.
  - Inside the IPA, both carry those entitlements as signed. `codesign --verify --deep --strict` passes, and the icon has no alpha.
- **The IPA:** `src-tauri/gen/apple/build/ipa-1.0.85.1/SnowRaven.ipa` (gitignored), 16,806,619 bytes, SHA-256 `bd0eb53e60b7366188ea0696848bf79da1826fdd8e883f802851acf910bdb053`.
- **Validation:** `xcrun altool --validate-app`, with the upload's flags, ended `VERIFY SUCCEEDED with no errors`. Not uploaded.
- **Tree after the build:** one tracked file changed, waiting on the orchestrator's decision. `tauri ios build` rewrote `PRODUCT_NAME = SnowRaven;` as `PRODUCT_NAME = "SnowRaven";` twice in `src-tauri/gen/apple/snowraven.xcodeproj/project.pbxproj` (the app target's two configurations). The two forms are the same value in a pbxproj. Not committed, not reverted.
- **Log hygiene:** Tauri passes the issuer to `xcodebuild` as `-authenticationKeyIssuerID`, and `xcodebuild` echoes its command line, so the build log held the issuer once. It was redacted in place, and no other log holds it.
- **App Store Connect, GET only, 16:05:**
  - No 1.0.85 record and no 1.0.85 TestFlight train.
  - 1.0.84 is `READY_FOR_SALE`, as are all 42 records. All 115 builds are `VALID`, and the latest review submission is `COMPLETE`.
- **Age rating:** the approved declaration has `datingAndRelationships` and `sharedLocation` unanswered, as Apple approved them on 2026-12-07. Neither is recorded in `LISTING.md`, so no write is staged. If Apple now requires them, the submission names them, and the answer is the account holder's.
- **Staged scripts:** `testflight-upload.sh`, `asc-1085.mjs` and `README.txt` are in the session scratchpad's `ship/` folder, all dry runs by default. The screenshot steps use the committed `asc-screens.mjs`. Run against 1.0.84's localization, its readback failed exactly on iPad 02 and Duo 02, the approved retakes, and passed the other 19.

## Left behind by this phase (all gitignored)

- `backend/.venv`: the worktree's own environment from the pinned requirements, made for the capture backend.
- The Android build output under `src-tauri/gen/android/app/build/`.
- Phase B: the iOS build under `src-tauri/target/aarch64-apple-ios/` and `src-tauri/gen/apple/Externals/arm64/release/libapp.a`, the archive `src-tauri/gen/apple/build/snowraven_iOS.xcarchive`, and the IPA with its `DistributionSummary.plist` under `src-tauri/gen/apple/build/ipa-1.0.85.1/`.

The tablet emulator is shut down, with the throwaway-signed test install uninstalled; the throwaway key is deleted. Hashed before and after, the tree showed no change from the Android build.

## Phase C: the Android leg, builder half (2026-12-12, 16:25 to 16:40 PST, by The Deployer)

This was run after the tag. The `Pipeline` run 49042864059 was green, `v1.0.85` is on `70e869aa`, and Windows Build 49044408510 and Android Build 49044408368 were green on it. No build ran during this phase, and nothing was attached.

1. **`scripts/android/preflight.sh`: exit 0.**
   - 20 checks passed: the toolchain pins, the keystore opening, the version pair, the tag on origin at `70e869aa` carrying 1.0.85 and 1000085, and the three changelogs at the tag.
   - Pinned to the tag's commit, it selected run 49044408368 itself. Its artifact `SnowRaven_1.0.85_android_universal_unsigned.apk` reads package `com.dtgibson.snowraven`, 1.0.85 (1000085), and is not debuggable.
   - Its one warning, that HEAD is not the tag's commit, is expected.
2. **The artifact:**
   - Run 49044408368 is the Android Build for the `v1.0.85` push, `success`, with head `70e869aa78636b6436105245277a2e2983706b60`.
   - Downloaded by run id into the session scratchpad's `ship/android/unsigned/`, as one artifact holding one APK: 80,176,407 bytes, SHA-256 `bf191bde9f1d231fbabecc7879721a1d9469ee8c878c8280a46d6c8da47e2654`. It is byte-identical to the copy preflight verified.
3. **`scripts/android/sign.sh`, with `SNOWRAVEN_ANDROID_SIGNER_SHA256` at the recorded digest: exit 0.**
   - The schemes are v2 and v3. The signer equals the keystore's certificate and the recorded digest `42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a` (`CN=SnowRaven, O=Dave Gibson`). `apksigner verify --print-certs`, run separately, prints the same digest.
   - **The signed APK** is `SnowRaven_1.0.85_android_universal.apk` in the scratchpad's `ship/android/signed/`: 80,262,786 bytes, SHA-256 `17334a3a6d08095d8c199c6d0ed809edac5e625ea79cda694e0ddd2ff22f3ad5`.
   - It reads versionName 1.0.85, versionCode 1000085, min SDK 26, target SDK 36, and arm64-v8a, armeabi-v7a and x86_64. It passes `zipalign -c -P 16 4`.
   - No password was printed or passed on a command line, and no secrets folder was left.
4. **Emulator check of those exact bytes** (the hash was re-read equal before the install):
   - **Setup:** `sr-api36-phone` only, an API 36 Google APIs arm64 image, 1080x2400 at 420 dpi. It ran headless on port 5554, cold boot, `-gpu host`, `-no-snapshot`, with DNS at 127.0.0.1 so nothing reached the network. Every `adb` call went through a wrapper pinned to `emulator-5554`, and no device list was taken. Nothing was installed before.
   - **WebView:** 133.0.6943.137, unchanged since the last measurement.
   - **First start:** cold start `Status: ok`, `COLD`, 459 ms. The first draw was the setup flow's "Step 1 of 7" screen.
   - **Seeded start:** force-stopped, then seeded as root into `/data/user/0/com.dtgibson.snowraven/data/` with the app's owner, the folder's SELinux context, and modes 0700 and 0600.
     - The files are the synthetic demo set (`ebird-backup.csv` `4aee9701...`, 7,869 rows, 368 checklists, every submission id in the S9 range; `ml-export.csv` `f5dd5fce...`; `metadata.json` `e8f4c808...`) and `settings.json` = `{"welcomeSeen":true,"map-defaults":{"lat":40.73,"lng":-73.95,"dist":5},"theme":"light"}`. No key was entered.
     - The cold start read `Status: ok`, `COLD`, 124 ms, and opened on Weather with the setup flow closed.
   - **Statistics, portrait (about 411 dp wide):**
     - Life List Totals: 2 + 2 + 2.
     - Effort & Outings Totals: 2 in one row. Key metrics: 4 in one row. Notable outings: 4 cards stacked, one per row.
     - Highlights & Records: 4 cards stacked, one per row.
     - Every row reaches the box's right edge, with no empty cell.
     - Observation, not a criterion failure: in portrait the Key metrics value "81 min" breaks over two lines inside its own tile. The brief's criteria (balanced rows, no empty cell, last tile at the right edge) hold.
   - **Statistics, landscape (labelled sidebar):**
     - Life List Totals: 3 + 3.
     - Totals: 2 across the box. Key metrics: 4 across the box, "81 min" on one line. Notable outings: 2 + 2.
     - Highlights & Records: 2 + 2.
   - **Logs:**
     - The crash buffer read 0 lines before and 47 after. All 47 are one `FATAL EXCEPTION` on thread `UiAutomation`, in PID 4184, which is `com.android.commands.uiautomator.Launcher`: the `uiautomator dump` this check ran. None names SnowRaven.
     - The main log has no SnowRaven `AndroidRuntime` line and no ANR. The app, PID 4058, was alive at the end.
   - **Location:** a status-bar location indicator appeared during the landscape captures. SnowRaven holds neither location permission (both `granted=false`, app-ops `ignore`). The location clients were uid 1000 (system) and uid 10144, `com.google.android.gms`.
   - **Teardown:** back to portrait; uninstalled (the data folder is gone); the emulator was stopped with `emu kill`. The dump file `ui.xml` (the synthetic Weather screen) remains in the emulator's `/data/local/tmp`.
   - **Device check: Partial on API 36 emulator evidence, under the standing decision** (the user owns no Android device).
5. **`DRY_RUN=1 scripts/android/attach.sh`: exit 0.**
   - Run with `ANDROID_DEVICE_CHECK=partial`, the checked SHA-256 above, and the recorded signer.
   - Passed: signer equals the keystore's certificate, byte-identical to the checked file, 1.0.85 (1000085), the `v1.0.85` release present, and no APK asset on it yet.
   - It would run `gh release upload v1.0.85 <the signed APK> --repo dtgibson/snowraven`.
6. **F-Droid, three public reads:**
   - **1.0.84: included and built, not yet published.**
     - fdroiddata's recipe on `master` carries 10000841, 10000842 and 10000844, with `CurrentVersion` 1.0.84.
     - Each code's build log ends "1 build succeeded" on 2026-12-12 (06:34, 06:44, 06:55 UTC).
     - The package API publishes 1.0.83 (suggested 10000834), 1.0.82 and 1.0.78, not 1.0.84.
   - **1.0.85: included and this tag not yet built.**
     - The recipe has no 1.0.85 entry yet; the bot's last commit is "Update SnowRaven to 10000844" on 2026-12-08, and the tag was pushed today.
     - All three build logs (10000851, 10000852, 10000854) return 404, and the version is not published.

## Phase D: the public steps, run by the orchestrator beside the user's own answers (2026-12-12)

The user's sign-off answers were: ship 1.0.85, What's New sentence A, replace all five pictures, and even out the Notable outings cards first. The two card fixes (`0dbadb9d`, `7d2cccdd`) and their re-test came before anything below.

1. **Push of `main`, no tag:** `729c64a8..85513f16`, a fast-forward. The Pages deploy was green and the live site reads v1.0.85 in the pill, its label and the footer, with the retaken `statistics.webp`.
   - Deviation, decided by the orchestrator: the push went out while the iOS archive was still building. The plists were stamped in the release commit, so no stamp commit followed and the archive needed no new commit.
2. **Run of record:** `Pipeline` 49042864059 on `85513f16`, success in every job (Backend, Frontend, Native, and each real-engine shard, `rest` included).
3. **Tag:** `v1.0.85`, annotated, on `70e869aa78636b6436105245277a2e2983706b60`. Windows Build 49044408510 and Android Build 49044408368 were green on it.
4. **`zsh -lc ./release.sh`: exit 0.** Notarization accepted and stapled; the GitHub release `v1.0.85` is published with `latest.json`, the updater bundle and its signature, the universal DMG, and the Windows installer and its signature.
   - The downloaded DMG passed `codesign --verify`, `stapler validate` and `spctl` (accepted, Notarized Developer ID). `latest.json` reads 1.0.85 with `darwin-aarch64`, `darwin-x86_64` and `windows-x86_64`.
5. **Android APK attach:** `scripts/android/attach.sh` with `ANDROID_DEVICE_CHECK=partial` attached `SnowRaven_1.0.85_android_universal.apk` to `v1.0.85`. Asset SHA-256 `17334a3a6d08095d8c199c6d0ed809edac5e625ea79cda694e0ddd2ff22f3ad5`; signer SHA-256 `42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a`.
6. **TestFlight:** `altool --validate-app` read "VERIFY SUCCEEDED with no errors", then the upload read "UPLOAD SUCCEEDED with no errors". Build 1.0.85.1 (`6be24050-91b1-4c2a-a7fa-f7b4bafa807d`) was VALID at 16:38 PST on train `e19ba58f-547f-4e5c-a4cc-1bff6344a901`.
7. **The user's iPhone check of that exact build:** the user reported that it looks good on TestFlight. The request listed opening the app and the four Statistics sections this release touches, in portrait and landscape. Before answering, the user had been told that on a narrow phone in portrait a Key metrics value with a unit can break over two lines, with the recommendation to follow up in the next release.
8. **App Store record, created only after that answer:** version 1.0.85, record `73bb1799-f8fc-4bc1-b9e3-19b4117a05e5`, `AFTER_APPROVAL`, no phased release, build 1.0.85.1, en-US localization `afb4efc9-da44-43dd-801f-c62bdfada341`. It is 1.0.85's own record and rolls up no earlier version.
9. **What's New:** sentence A, 71 characters, equal to the committed F-Droid changelog; read back MATCH.
10. **Age rating (read only):** `datingAndRelationships` and `sharedLocation` are unanswered on the new editable declaration, as they were on the declaration Apple approved for 1.0.84. Nothing was written. Apple accepted the submission below without them.
11. **Screenshots:** the iPad 13-inch set (legacy route) and the iPhone Duo set (library route) were each replaced whole, 20:12 to 20:13 PST. `asc-screens.mjs readback` ended "read-back: ALL MATCH" over all three sets, each of its frames OK, the unchanged iPhone 6.9 set included.
12. **Listing read-back:** ALL MATCH against `appstore/LISTING.md` and the review notes section, every compared field, the promotional text included (it carried over). The privacy nutrition label cannot be read by API and nobody looked at it in the App Store Connect UI during this ship.
13. **Submission:** review submission `78024f96-855e-40d3-9bba-c481d0deec39`, submitted 2026-12-13T04:14:28Z; the record read `WAITING_FOR_REVIEW`.
