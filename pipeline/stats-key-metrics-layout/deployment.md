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
