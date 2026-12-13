# Deployment: spuh-and-slash-reports, SnowRaven 1.0.86

Stage 8, release preparation only, by The Deployer on 2026-12-13. Nothing public or irreversible was done. No commit, push, tag, stash or checkout. Nothing was written over a published file. Everything the orchestrator applies is held in `held/`, and `held/README.md` lists it.

1.0.86 is versionCode 1000086. The F-Droid codes are 10000861, 10000862 and 10000864.

## Where things stand

- **QA passed:** 49 Pass, 0 Fail. QA-42 (version set) and QA-43 (pictures) are release steps, prepared here. QA-45 (platform parity) is Partial and deferred, under the standing device rule.
- **Security passed:** nothing Critical, High or Medium. Two Lows: one bounded and measured in the report, one predating this build and already on the roadmap. The user-data cross-check over the build's files was clean.
- **The build is uncommitted** on branch `spuh-and-slash-reports`, at `38a15d1e`, which is `origin/main`. `git status --short` reads 37 lines: 18 modified files, 18 new files, and the run folder.
- **The feature drew on Android:** the F-Droid retakes ran the build's own code on the API 36 phone and tablet images (WebView 133). They used a throwaway-signed APK built from this tree, which reads 1.0.85 because the tree is not yet bumped. The control drew in its row on both. This is not the release check of the signed APK; that is step 11 below.

## Pre-deploy reads (GET only, 2026-12-13)

### Parallel ships (read at 17:10 UTC)

- `origin/main` is `38a15d1e`, the 1.0.85 closeout. Tags end at `v1.0.85` (on `70e869aa`). The latest GitHub release is `v1.0.85`.
- No workflow run is in progress. The latest runs are all `success`:
  - `Pipeline` 49067361907 on `main`.
  - Windows Build 49044408510 and Android Build 49044408368 on `v1.0.85`.
- **Worktrees:** the only other one is `weft/stats-key-metrics-layout`, the closed 1.0.85 run, also at `38a15d1e`. It was not touched.
- **Local `main` is stale** at `5c97bc74`. The release commits go on this branch and are pushed as `spuh-and-slash-reports:main`. No pull request exists for the branch.
- **Other sessions' processes on this Mac:**
  - No `release.sh`, iOS build, Gradle build or emulator is running.
  - Two processes left from earlier sessions were found and left alone: a `log stream` filtering on `altool`, started about 16 hours earlier (the 1.0.85 upload's time), and an `adb` server started on 2026-12-12 before this session.
  - `/tmp/xcshim` exists, but the release-day iOS build recreates its three shims anyway.
- **No second ship is in flight.** If one starts before release day, the two-ships rules at the end apply.

### App Store Connect (`held/asc-1086.mjs status`, 17:01 UTC)

- **1.0.85 is approved and live.** It is `READY_FOR_SALE` on record `73bb1799-f8fc-4bc1-b9e3-19b4117a05e5`, `AFTER_APPROVAL`. Its review submission `78024f96-855e-40d3-9bba-c481d0deec39` is `COMPLETE`. At 08:07 UTC the same record had read `WAITING_FOR_REVIEW`.
- All 43 iOS records are `READY_FOR_SALE`. There is no 1.0.86 record and no 1.0.86 TestFlight train. All 116 builds are `VALID`.
- **1.0.85's listing read back ALL MATCH** against `appstore/LISTING.md` (`readback --version 1.0.85`): 14 fields, the review notes section at 3,985 of 4,000 characters, and the promotional text at 137 characters.
- **The age-rating declaration** (read only) still has `datingAndRelationships` and `sharedLocation` unanswered, as on the declarations Apple approved for 1.0.84 and 1.0.85. No editable app info exists until a 1.0.86 record does.
- **1.0.85's screenshot sets, read back against the held set** (`asc-screens.mjs readback --dir` on a scratch copy with the held pictures applied): exactly the five frames retaken here differ, and the other 16 are OK. Those five are iPhone 6.9 05, iPad 13 01 and 05, and iPhone Duo 01 and 05.

### The routes for 1.0.86, and the recommendation (the choice is the user's)

| Route | Open now? | What it costs |
|---|---|---|
| **A: a 1.0.86 record of its own** | **Yes, the only open route** | One new record on build 1.0.86.1 (`AFTER_APPROVAL`, no phased release, as 1.0.85), one review, and all three screenshot sets replaced whole (each family has a changed frame). Nothing rolls up. |
| C: withdraw 1.0.85 and re-version its record | **No** | 1.0.85 is live, and a live record cannot be withdrawn. `withdraw-previous --execute` refuses. |
| Defer: 1.0.86 on TestFlight only, rolled up into a later version | Yes | App Store users do not get the feature until that later version. It needs a written rollup sentence in `RELEASE_LEDGER.md` in this ship, or the version reads as a skip. |

**Recommendation: route A.** It is the standing all-platforms rhythm, nothing in the store state blocks it, and 1.0.85's record shows the listing and review notes carry over cleanly. Before the record is created, the user's iPhone check of the uploaded build comes first, as at every ship.

### F-Droid (three public reads, 17:09 UTC)

- **1.0.84: included and built, not yet published.**
  - fdroiddata's recipe carries 1.0.84's three entries.
  - The build logs for 10000841 and 10000844 read "Successfully built", from `bb1f7283`. At 08:07 UTC all three codes read built.
  - The package API publishes 1.0.83 (suggested 10000834), 1.0.82 and 1.0.78.
- **1.0.85: included and this tag not yet built.**
  - The bot's commit "Update SnowRaven to 10000854" landed at 09:26 UTC today. The recipe reads `CurrentVersion` 1.0.85, `CurrentVersionCode` 10000854.
  - The build logs for 10000851, 10000852 and 10000854 return 404, and the version is not published.
- **The in-repo recipe equals fdroiddata's**, with version names, codes and commit ids masked: the header, the last three `Builds` entries, and the tail. No build step or toolchain pin changes, so nothing goes to fdroiddata. The update bot picks up `v1.0.86` on its own.
- **WebView** on the local API 36 images (phone and tablet): 133.0.6943.137, unchanged.

### This Mac

- **Keychain:** the login keychain is unlocked (`no-timeout`).
- **Xcode:** `xcodebuild -checkFirstLaunchStatus` exits 0. Xcode 27.2.
- **GitHub CLI:** logged in, with the `repo` and `workflow` scopes.
- **Node:** v24.18.0 in the login shell, against `.nvmrc` 24.
- **Profiles:**

  | Profile | Expires |
  |---|---|
  | "SnowRaven iOS App Store iCloud AppGroup 20260924" | 2027-07-05 |
  | "SnowRaven Widgets App Store" | 2027-07-05 |
  | Mac "SnowRaven Mac Developer ID 20260901" | 2044-08-27 |

- **App Store Connect keys:** both key files are present. The issuer is set (presence and length only).
- **iOS archive:** the checkout's `src-tauri/gen/apple/build/snowraven_iOS.xcarchive` is a 1.0.84.1 archive. It is stale, and moving it aside is the first iOS step.
- **Not run:** `CHECK_ONLY=1 release.sh`, as briefed.

### The Android build made for the retakes

`scripts/android/build-apk.sh` ran under JDK 17, Gradle 8.14.3 and NDK 27.2, and exited 0. It is used only for the F-Droid frames.

The tree was hashed before and after over its 4,207 tracked and untracked files, and the hash was equal. `git status` was unchanged too. The output is gitignored under `src-tauri/gen/android/app/build/`. The throwaway key and its password file were deleted after signing. The throwaway signer was `CN=THROWAWAY`, used for emulator verification only and never the release signer.

## The published pictures (FR-43, D-08)

Every published picture was compared with a fresh capture of the same screen. Captures came from a backend on the regenerated demo data:
- No key was set.
- `SR_DATA_DIR` pointed into scratch.
- The capture guard passed (every submission id in the S9 range).
- Every eBird-backed request was answered inside the browser.

The committed capture tools stop on the new demo data, because the escapee stub cannot code the slash and spuh names. `held/capture-tools.patch` fixes that, and the captures ran with it.

**Sixteen pictures differ.** The Engineer's list (schema §14) named `species.webp`, the three 05 App Store frames and F-Droid tablet frame 4. It did not name the six marked "no" below.

| Picture | In the list | What differs |
|---|---|---|
| `website/assets/shots/species.webp` | yes | The new "Slashes and spuhs" control in the Species Detail row |
| `website/assets/shots/family-tree.webp` | **no** | A new footnote under the tree ("5 other entries in your backup are not a single species, ..."), which pushes the footer out of frame |
| `website/assets/shots/map.webp`, `map-dark.webp` | **no** | The footer reads 154 species, not 149 (see the observation below) |
| App Store 05 Species Detail, iPhone 6.9, iPad 13, iPhone Duo (raw and composed) | yes | The control wraps onto a new row, so the content below moves down |
| App Store 01 Map Explorer, iPad 13 (raw and composed) | **no** | 149 to 154 in the footer |
| App Store 01 Map Explorer, iPhone Duo (raw and composed) | **no** | 149 to 154, and the Sterling Forest popup reads 462 observations and 121 species, not 456 and 116 |
| F-Droid `tenInchScreenshots/1.png` | **no** | Only 149 to 154; pixel-exact elsewhere |
| F-Droid `tenInchScreenshots/4.png` | yes | Only the new control, in the same row |

**Unchanged, kept:**
- Website: statistics, statistics-dark, statistics-mobile, breeding, hotspot-reports, multimedia, calendar, named-birds and life-lists, each identical to a fresh capture.
- App Store: 02, 04, 06 and 07 in all three families are identical to a fresh capture. The fresh iPhone 6.9 01 differed only by a 3-pixel map shift, which is capture variance (the popup is identical once shifted), so the committed frame was kept. Composed from the mixed raw set, exactly five frames differ and the other 16 are bit-identical.
- F-Droid tablet frames 2, 3 (with the year stepped back to 2025, as published), 5 and 6 are identical.
- F-Droid phone frame 1 is identical, and frame 4 (Scarlet Tanager at the published scroll offset) differs by one pixel.

**Not retaken, with the reason:**
- Website `weather.webp` and App Store 03 Weather & Tide need a weather key, and the six new rows ride checklists the demo already has.
- Website `targets.webp` has no committed tool, and draws countable data the new rows leave alone.
- F-Droid phone frames 2, 3, 5 and 6 are scrolled views of countable figures, and frames 1 and 4 matched.

**How the frames that no committed tool reproduces were made:**
- **The iPad App Store 05 frame:** the committed `capture-appstore.mjs` now reproduces it (Wood Thrush).
- **The F-Droid frames:** made with the by-hand recipe from the 1.0.74 and 1.0.85 records, on the local `sr-api36-tablet` and `sr-api36-phone` emulators only, each addressed by serial.
  - The demo files and the published `settings.json` were seeded as root.
  - The status bar was in demo mode at 9:00 with Wi-Fi full.
  - A throwaway key was made in scratch and deleted afterwards. Both emulators were shut down with the app uninstalled.

**The held files:**
- The new frames are in `held/pictures/` at their published paths, each with the published one's dimensions and color mode.
- The App Store frames were recomposed with `compose-appstore.mjs`, captions unchanged, and `compose-appstore.test.mjs` passes.
- The five changed rows of `composed-frames-checksums.txt` and `.json` are held beside them.
- `held/pictures/review.html` shows each pair with magnified crops. It is one self-contained page: relative paths, no script, no external request.

**Observation for the user, not a defect of this build:**
- Map Explorer's footer and its hotspot popups count every distinct name in view, slashes, spuhs and hybrids included. Its county figures leave them out. This is shipped behavior, unchanged since at least May.
- With the six demo rows, the retaken map pictures read 154 species, while the website's life-list card reads 149.
- Recommendation: publish the retakes, because they show what the app draws, and log the footer's definition as a follow-up idea. The alternative is to hold the three map frames and F-Droid tablet frame 1 back, with that decision written down.

## The demo download (`held/demo-csv.diff`)

`website/demo/snowraven-demo-ebird-backup.csv` gains six rows and loses none. All six are at the public hotspot Sterling Forest SP (L207471, Orange County, New York), on made-up checklists the demo already holds:

| Checklist | Name | Date |
|---|---|---|
| S9000000013 | Downy/Hairy Woodpecker | 2024-02-07 |
| S9000000116 | Sharp-shinned/Cooper's Hawk | 2024-10-18 |
| S9000000128 | Downy/Hairy Woodpecker | 2024-11-15 |
| S9000000188 | Northern Cardinal/Pyrrhuloxia | 2025-03-28 |
| S9000000205 | woodpecker sp. | 2025-04-29 |
| S9000000232 | gull sp. (count 4) | 2025-07-16 |

Countable figures do not move, so `appstore/REVIEW_NOTES.md` stays true. `held/refresh-demo-csv.sh` writes the file and refuses unless it starts from the measured bytes. It was not run against the repository.

## What `held/apply-held.sh` writes

The script runs five groups, each all or nothing:

| Group | Files | What it writes |
|---|---|---|
| `version` | 8 | The version patch: package and lockfile, `tauri.conf.json`, `CHANGELOG.md`, the website pill, its label and the footer, the recipe, and both plists |
| `changelogs` | 4 | The three F-Droid changelogs and their guard, from `whats-new.txt` |
| `pictures` | 18 | The sixteen pictures and two checksum records |
| `demo-csv` | 1 | The demo download |
| `capture-tools` | 1 | `website/tools/capture-lib.mjs` |

**What it refuses:**
- Any held input whose bytes differ from those measured on 2026-12-13.
- Any target that is neither its measured before nor its measured after.
- A group found half applied.

`DRY_RUN=1` prints every file and writes nothing. A re-run reports "already applied". If the user picks other words for the What's New, they go in `whats-new.txt` and the run uses `WHATS_NEW_CHANGED=1`: the line is shape-checked, and the files and guard are generated from it.

**Tested in fresh scratch copies of this tree, never in the checkout:**
- The dry run listed all 32 files.
- The full apply read back equal, and a re-run wrote nothing.
- A changed held picture was refused, and so was a changed target.
- A half-applied pictures group was refused.
- One group applied alone.
- A changed sentence was accepted and its guard passed. A two-sentence line was refused.

**On the applied copy:**
- The full vitest suite: 615 files passed and 5 skipped; 13,914 tests passed and 56 skipped. It ran without a production build, so the emitted-bundle rows skipped.
- `tsc -b` passed.
- The six version and changelog guards plus `websiteFigureDimensions`: 127 passed.
- `website/tools` `npm test`: 19 passed, `compose-appstore.test.mjs` included.
- `asc-screens.mjs plan` against 1.0.85's localization printed every request and sent none.

## Copy needing the user's yes (text in `held/copy.md`)

1. **The What's New and the three F-Droid changelogs**, one line (131 characters):
   > Species Detail now lists the slashes and spuhs in your backup, and a species' page shows the slash reports that could have been it.
2. **The pictures, the demo download and the capture-tool fix**, as one group. The four frames outside the Engineer's list come with the observation above.
3. **The version stamp** (pill, label, footer) moves with the version. The sweep found nothing in `README.md`, `website/`, `appstore/LISTING.md`, `appstore/REVIEW_NOTES.md` (3,985 of 4,000, unchanged) or the privacy policy that becomes untrue.

## Release day, in order

Every public step is the orchestrator's, in its own turn, beside the user's own answer. A builder may do the local steps marked "builder".

1. **The user-data cross-check, before the first commit.** Run `perl pipeline/stats-key-metrics-layout/backup-crosscheck.pl <stored backup>` over the run folder's text files and the build's files. Do not include the pictures, which are synthetic frames.
   - Exit 0 is clean. Exit 1 is a hit: stop. Exit 2 means the planted control failed: stop.
   - This preparation's own files were run through it: see the last section.
2. **Apply the approved groups:** `zsh -lc 'pipeline/spuh-and-slash-reports/held/apply-held.sh'`, or only the approved groups by name. `version` and `changelogs` are needed to ship at all.
3. **The gates on that tree (builder):** `npm run build`, the full vitest suite, `npx eslint .`, and `npm test` in `website/tools`.
4. **The commit set, local only:**
   1. The feature: the 36 build paths (18 modified, 18 new), outside the run folder.
   2. If approved, the pictures group with the demo download and `capture-lib.mjs`. This goes before the release commit, so the tag's tree carries what F-Droid reads.
   3. The release commit: the `version` and `changelogs` groups (12 files), as `chore(release): 1.0.86, ...`, with the approved sentence in the body.

   The run folder's records go later, behind the run of record (step 8). Leave `held/pictures/` out of every commit.
5. **The iOS archive, from the release commit, before any push (builder, outside the sandbox):**
   1. Move `src-tauri/gen/apple/build/snowraven_iOS.xcarchive` (1.0.84.1) aside, as `snowraven_iOS-1.0.84.1-stale-before-1.0.86.xcarchive`.
   2. Recreate the three `/tmp/xcshim` shims: `xcodebuild`, `xcrun`, and `swift` with `--build-system native`.
   3. Confirm three things in the build shell: `xcrun --sdk iphoneos --show-sdk-version` reads 27.1 or later, the first-launch status reads 0, and the keychain is unlocked.
   4. Map `APPLE_API_KEY`, `APPLE_API_ISSUER` and `APPLE_API_KEY_PATH` from the login shell's variables. Never print them.
   5. Run `tauri ios build --export-method app-store-connect --build-number 1`. Tauri's own export is refused, which is expected.
   6. **Checks on the archive:**
      - It reads 1.0.86 (1.0.86.1), app and widget.
      - Every `out/swift-rs/**/lib*.a` reports `platform 2`, and the archived app and widget report `platform IOS`.
      - If the widget appex is unsigned, sign it ad hoc with `snowraven_widgets.entitlements`.
   7. **The manual export** to `src-tauri/gen/apple/build/ipa-1.0.86.1/`, with `~/.tauri/snowraven-ios-export-options.plist`. Then check `DistributionSummary.plist` for the App Group, the iCloud keys and Production.
   8. Redact the issuer from the build log, because `xcodebuild` echoes `-authenticationKeyIssuerID`.
   9. **No stamp commit is owed**, because the release commit already stamps both plists. If `tauri ios build` rewrites `PRODUCT_NAME = SnowRaven;` as `"SnowRaven"` in `project.pbxproj`, the two forms are the same value. Restore the committed form before `release.sh`, whose clean-tree check needs it.
   10. Record the IPA's SHA-256, then run `held/testflight-upload-1086.sh --sha256 <hex> --validate-only`. It must print "VERIFY SUCCEEDED".
6. **The recipe's commit lines:**
   1. Run `python3 -I pipeline/spuh-and-slash-reports/held/set_recipe_commit.py <release commit id>`. It refuses any commit whose `tauri.conf.json` is not 1.0.86 / 1000086, and rewrites only the three `commit:` lines.
   2. Run `fdroidRecipe.test.ts`.
   3. Commit as `fix(fdroid): the recipe names v1.0.86's commit`.
7. **Read again for a parallel ship:**
   - `origin/main` must still be `38a15d1e`.
   - No run may be in progress on `main`.
   - No other session may be running `release.sh` or an iOS build.
   - If `main` moved, stop and coordinate first. Never force anything.
8. **The push, with no tag:** `git push origin spuh-and-slash-reports:main`, a fast-forward from `38a15d1e`. If push protection refuses it, fix the commits and never bypass. **The run of record:**
   - The `Pipeline` run on the pushed tip must be green in every job: Backend, Frontend, Native, and each real-engine shard, the new `slash-spuh` shard (25-minute limit) included.
   - A job that ran and failed stops the ship. Fix it on top and never re-run it. A job GitHub cancelled before its first step is re-run alone.
   - Push nothing else to `main` while this run is in progress, records included, because the next push cancels it.
   - The Pages deploy must be green, and the live site must read v1.0.86 in the pill, its label and the footer, with the retaken pictures if they were approved.
9. **The tag, on the release commit** (not the recipe commit):
   ```
   git tag -a v1.0.86 <release commit> -m "SnowRaven 1.0.86: slashes and spuhs on Species Detail"
   git push origin v1.0.86
   ```
   Windows Build and Android Build must both go green. Read them pinned: `gh run list --workflow <file> --commit <tag sha>`.
10. **Desktop:** `zsh -lc ./release.sh`. Quit any dev watcher first.
    - Download the published DMG and check it: `codesign --verify --verbose=2`, `xcrun stapler validate`, and `spctl -a -t open --context context:primary-signature -vv`, which must read accepted, Notarized Developer ID.
    - `latest.json` must read 1.0.86, with `darwin-aarch64`, `darwin-x86_64` and `windows-x86_64`.
11. **Android:**
    1. The builder runs `scripts/android/preflight.sh`.
    2. The builder downloads the tag's Android Build artifact by run id.
    3. The builder runs `scripts/android/sign.sh <unsigned APK>` with `SNOWRAVEN_ANDROID_SIGNER_SHA256=42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a`.
    4. **The emulator opening check of those exact bytes,** on `sr-api36-phone` (serial `emulator-5554`, `-gpu host`, `-no-snapshot`, DNS 127.0.0.1):
       - A cold start.
       - Seed the regenerated demo set as root.
       - Species Detail, then Slashes and spuhs, then a pick (its page opens).
       - Downy Woodpecker's potential slash reports card.
       - The crash buffer names no SnowRaven exception.
    5. The builder runs `DRY_RUN=1 scripts/android/attach.sh <signed APK>`.
    6. The orchestrator runs `ANDROID_DEVICE_CHECK=partial ANDROID_CHECKED_SHA256=<sha> SNOWRAVEN_ANDROID_SIGNER_SHA256=<the signer above> scripts/android/attach.sh <signed APK>`. Partial is by the standing no-device decision.
12. **TestFlight:** `held/testflight-upload-1086.sh --sha256 <hex> --execute`. It validates, then uploads. `asc-1086.mjs status` must then show 1.0.86.1 `VALID` on the 1.0.86 train.
13. **The user's iPhone check** of that build (below).
14. **App Store, route A, after that answer.** The `held/asc-1086.mjs` steps (each a dry run first):
    1. `create-record --execute`.
    2. `whats-new --execute`.
    3. `age-rating-check`.
    4. `readback`, which must end ALL MATCH, promotional text included.

    Then screenshots, from `pipeline/app-store-listing-polish/asc/`:
    1. `plan --loc <new en-US id>`.
    2. `replace --family iphone-6.9 --execute`, then `ipad-13` and `iphone-duo`.
    3. `readback`, which must end ALL MATCH, 21 of 21.

    Then `submit --device-checked --execute`.

    If the pictures were not approved, read the carried-over sets back unchanged instead.
15. **Records:**
    - `RELEASE_LEDGER.md`:
      - App Store: 1.0.86 on its own record, nothing rolled up, 1.0.85 approved and live.
      - Android: the APK and its signer, plus the F-Droid word for 1.0.86, 1.0.85 and 1.0.84 from the three reads.
      - Desktop.
    - The run's decisions file. Pushed only after the run of record has finished.

## The iPhone check to request

**This release's change** (Species Detail), on the exact uploaded build:
1. Open SnowRaven and go to Species Detail.
2. Beside Subspecies and forms and Splits/Lumps/Renames there is a third control, Slashes and spuhs. Open it: your slashes and spuhs are listed in two groups, each with a count.
3. Pick one. Its page opens.
4. Open a species that one of your slashes names (for a Downy/Hairy Woodpecker report, Downy Woodpecker). A potential slash reports card shows how many, and its line opens the slash's page.
5. Check once in portrait and once in landscape.

**Routine:** the app opens to its usual tab, with files and keys in place. Optional: a home-screen widget still shows. This release changes no widget, vendored tao or Swift code.

## If another session ships at the same time

- Order every push to `main`, records included. A push cancels the run in progress on `main`, so wait for the other session's run of record to read green, then rebase onto its `main`.
- One `release.sh` and one iOS archive at a time on this Mac. Both share `~/.snowraven-build`, `/tmp/xcshim` and the CPU.
- A version number two builds planned goes to the build the user directs to ship first. The other renumbers and says so.
- One iPhone check can cover two versions only while the earlier one has no App Store record, and only by the user's own choice.

## This preparation's own files

- **Text files** are ASCII, with no em dash, no home-folder path and no host name.
- **`review.html`** loads nothing from outside its folder.
- **The ids** in this record are the demo's made-up S9 checklist ids and one public hotspot.
- **The user-data cross-check** (`backup-crosscheck.pl`, the stored backup read in place) ran over `deployment.md`, `held/README.md`, `copy.md`, the four scripts, both patches, `demo-csv.diff`, `whats-new.txt`, the guard template and `review.html`. The planted control hit every detector (id, place, comment, species with year and region, region set). The targets had **0 hits**, exit 0. The script prints only file, line, detector and a length.
- **Scratch:** everything lives in the session scratchpad and none of it is tracked. That includes the capture rig, the scratch copies, the emulator captures, the throwaway-signed APK and the Android build wrapper. The scratch backend on loopback was stopped.
