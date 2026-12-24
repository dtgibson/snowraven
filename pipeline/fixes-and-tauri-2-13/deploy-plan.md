# Deploy plan: SnowRaven 1.0.88

Prepared 2026-12-24 (UTC), against the tree as it will be once 1.0.87 is merged. Nothing has been pushed, uploaded or written to a published file.

1.0.88 is versionCode 1000088. The F-Droid codes are 10000881, 10000882 and 10000884.

**Who runs what.** *Orchestrator*: every public step, beside the user's own answer. *Builder*: local builds and reads. *User*: answers and device checks.

## State on 2026-12-24

- **GitHub:** `origin/main` is `ad281f5e`, the 1.0.86 closeout. There is no `v1.0.87` tag.
- **App Store:** all 44 records are live, 1.0.86 included. There is no 1.0.87 record, TestFlight train or build.
- **F-Droid:** 1.0.84, 1.0.85 and 1.0.86 are published. 1.0.87 is not there yet.
- **This Mac:** the signing identities, keychain, Apple keys, Android keystore, Xcode 27.2, Rust 1.96.1, Gradle 8.14.3, NDK and JDK 17 are in place. **Missing:** Tauri CLI 2.13.1 for the Android scripts (2.11.2 is installed) and the F-Droid tools (`~/.fdroid-venv`).

## What differs from a routine release

1. **Two Tauri CLIs on this Mac.** Only `scripts/android/preflight.sh` and `build-apk.sh` use the installed `cargo-tauri`. `release.sh` and the iOS build use the checkout's own npm copy, already 2.13.1 here.
   - Install 2.13.1 in its own folder: `cargo install tauri-cli --version 2.13.1 --locked --root "$HOME/.tauri/tauri-cli-2.13.1"`.
   - In this ship's Android shell only: `export PATH="$HOME/.tauri/tauri-cli-2.13.1/bin:$PATH"`. `cargo tauri --version` must then print 2.13.1.
   - The 1.0.87 session keeps 2.11.2 untouched. A stub on this Mac confirmed that cargo takes the first one on `PATH`.
2. **Two iOS shims, not three:** `xcodebuild` and `xcrun`. Delete the leftover `swift` from `/tmp/xcshim`, but only after the 1.0.87 session's iOS archive is done, because that build still needs it.
3. **Windows has never been built on this stack.** Windows and Android are built by hand on `main` before the tag (step 8).
4. **The updater changed.** People on 1.0.86 or 1.0.87 update using the old updater already in their app. The new updater first runs in the field at the release after this one. Step 12 checks the first case.
5. **Windows 7 is no longer supported by the framework.** No published text mentions it.
6. **The iPhone app's native layer changed**, and it now carries two privacy manifests. The iPhone check has to cover launch and a widget tap with the app closed.
7. **F-Droid needs a merge request** (last section).
8. **Apple's two new age rating questions.** Apple says they must be answered when submitting an update, and by January 12, 2027 for every app. They can be edited only while a version is in preparation. The last three releases were accepted without them.

## The steps

| # | Step | Who | Waits on |
|---|---|---|---|
| 1 | Merge `origin/main`, re-check | Orchestrator merges, builder checks | 1.0.87's last records commit |
| 2 | Approvals: copy, website stamp, ship | User | 1 |
| 3 | Version bump | Orchestrator | 2 |
| 4 | Records check and release commit | Orchestrator | 3 |
| 5 | iOS archive, export, validate | Builder | 4, no other build running |
| 6 | Recipe commit | Orchestrator | 4 |
| 7 | Push `main`, no tag; `Pipeline` green | Orchestrator | 5, 6 |
| 8 | Windows and Android builds on `main` | Orchestrator starts, builder reads | 7 |
| 9 | Android location check (S-1) | Builder | 8, emulators free |
| 10 | Tag; both tag builds green | Orchestrator | 8, 9 |
| 11 | `./release.sh` | Orchestrator | 10, no other release running |
| 12 | Mac update check | User | 11 |
| 13 | Android APK: sign, check, attach | Builder, then orchestrator attaches | 11 |
| 14 | TestFlight upload | Orchestrator | 11 |
| 15 | iPhone check | User | 14 |
| 16 | App Store record, age rating, submit | Orchestrator | 15, the user's two answers |
| 17 | F-Droid merge request | Orchestrator or user | 10, a new GitLab token |
| 18 | Ledger and records | Orchestrator | 16, 17 |

### 1. Merge and re-check

Afterwards confirm:

- `src-tauri/vendor/tao` is still absent, and `Cargo.lock` still has tauri 2.13.1, tao 0.38.0 and wry 0.58.2.
- `scripts/android/toolchain.env` and `package-lock.json` still say CLI 2.13.1.
- The recipe names 1.0.87 with CLI 2.11.2. `LAST_RELEASE_ON_CLI_2_11` is already `1.0.87`, so it needs no edit.
- If 1.0.87 added a real-engine shard, the job count of 12 in step 7 goes up.

Then `npm run build`, `npx eslint .`, the full vitest suite, the backend tests, the native tests and `website/tools` tests. If 1.0.87 changed a real-engine check, rehearse the merged tree at `SR_VERIFY_SLOW_MS=300` in both engines.

### 3. Bump

```
python3 -I pipeline/fixes-and-tauri-2-13/held/bump.py 1.0.88 --date <UTC date>            # prints the diff
python3 -I pipeline/fixes-and-tauri-2-13/held/bump.py 1.0.88 --date <UTC date> --really
pipeline/fixes-and-tauri-2-13/held/verify-bump.sh
```

It writes 12 files: the six-file set, the lockfile, the changelog guard and both iOS plists. Then run the guards that `verify-bump.sh` prints.

### 4. Release commit

Before committing any record, run `backup-crosscheck.pl` (in `pipeline/stats-key-metrics-layout/`) over this run folder. It needs the path to the stored backup, which is not in this worktree. Exit 0 is clean, 1 is a hit, 2 means the control failed.

Commit the 12 files as `chore(release): 1.0.88`. The run folder is committed separately and locally before step 11, because `release.sh` refuses untracked files.

### 5. iOS archive, before the push

Use the release skill's iOS recipe with these points:

- Recreate `/tmp/xcshim` with the two shims. Export `DEVELOPER_DIR` and map the three signing variables without printing them.
- `tauri ios build --export-method app-store-connect --build-number 1`. Tauri's own export is refused, as expected.
- Every `out/swift-rs/**/lib*.a` must read platform 2, and the app and widget must read platform IOS. This matters more than usual, because the `swift` shim is gone.
- Sign the archived widget with its entitlements, then export by hand to `src-tauri/gen/apple/build/ipa-1.0.88.1/`.
- Run `held/verify-ipa.sh`. It checks the version, SDK, signature, App Group and that **both privacy manifests are in the IPA and equal the committed ones**, then prints the SHA-256.
- `held/testflight-upload-1088.sh --sha256 <hex> --validate-only` must print VERIFY SUCCEEDED.

Any later fix to a shipped file means a new release commit and a new archive.

### 6. Recipe commit

```
python3 -I pipeline/fixes-and-tauri-2-13/held/set_recipe_commit.py <release commit>
pipeline/fixes-and-tauri-2-13/held/verify-bump.sh <release commit>
```

Run `fdroidRecipe.test.ts`, then commit as `fix(fdroid): the recipe names v1.0.88's commit`. This commit must sit above the release commit when `main` is pushed. `release.sh` finds the tag's builds by commit, so the manual builds in step 8 must run on a different one.

### 7. Push

Confirm that `origin/main` has not moved and nothing is running on it. Then `git push origin weft/fixes-and-tauri-2-13:main`, with no tag.

`Pipeline` must be green in all 12 jobs: Frontend, Backend, Native and nine real-engine shards, including the new `tab-scroll`. A red job stops the ship and is not re-run. Push nothing else until it finishes.

### 8. Windows and Android before the tag

```
pipeline/fixes-and-tauri-2-13/held/pretag.sh dispatch            # prints the commands
pipeline/fixes-and-tauri-2-13/held/pretag.sh dispatch --really
pipeline/fixes-and-tauri-2-13/held/pretag.sh read
```

The commands it sends:

```
gh workflow run windows-build.yml --repo dtgibson/snowraven --ref main
gh workflow run android-build.yml --repo dtgibson/snowraven --ref main
```

They can start as soon as step 7 is pushed, alongside the `Pipeline`. **Green means** each run succeeded on `main`'s tip and holds its file: `SnowRaven_1.0.88_x64-setup.exe` and `SnowRaven_1.0.88_android_universal_unsigned.apk`. A green Windows run shows that it compiles and packages, not that the app opens.

### 9. Android location check, required before the tag

Security finding S-1. Use the APK from step 8, signed with a throwaway key, on the API 36 phone emulator.

- Places: the location step in setup, and the Map Explorer location button.
- Answers: allow, refuse, approximate location.
- Pass: one prompt per press, and a refusal does not repeat.

Record the result in this folder. A failure stops the tag.

### 10. Tag

```
git tag -a v1.0.88 <release commit> -m "SnowRaven 1.0.88"
git push origin v1.0.88
```

The tag goes on the release commit, not the recipe commit. For the F-Droid timing, see the last section.

### 11. release.sh

Run `zsh -lc ./release.sh` from a clean tree. Then check the downloaded DMG with `codesign`, `stapler` and `spctl`. `latest.json` must read 1.0.88 with `darwin-aarch64`, `darwin-x86_64` and `windows-x86_64`. Its signatures must equal the `.sig` files, and the updater bundle must hold a notarized 1.0.88 app.

### 12. Mac update check (user)

> On your Mac, with SnowRaven 1.0.86 or 1.0.87 installed: open Settings and choose Check For Updates, then install. Does it reopen by itself, does its window come to the front, and does Settings now say 1.0.88? Are your files and keys still there?

If the update fails, stop before TestFlight and tell the user. The rehearsal used a throwaway key, so this is the first notarized run. No agent can check an update on Windows.

### 13. Android APK

1. In the Android shell with CLI 2.13.1 first: `scripts/android/preflight.sh`, then `sign.sh` on the **tag's** build, not the step 8 build.
2. The signer must be `42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a`.
3. On the emulator, with those exact bytes: a cold start, a tab opened from Search landing at its top, Species Detail, and the crash log. Record the WebView version (last measured: 133).
4. `DRY_RUN=1 scripts/android/attach.sh`, then the orchestrator attaches with `ANDROID_DEVICE_CHECK=partial`, by the standing decision that no Android device is available.

### 14 and 15. TestFlight and the iPhone check

`held/testflight-upload-1088.sh --sha256 <hex> --really`, then `asc-1088.mjs status` until 1.0.88.1 reads VALID. An email from Apple about a missing privacy manifest would go to the user.

> Please install 1.0.88 (build 1.0.88.1) from TestFlight.
>
> **What this release changes**
> 1. Close SnowRaven fully and open it. It should start normally with your files in place.
> 2. Close it fully again and tap a SnowRaven home-screen widget. It should open on Map Explorer.
> 3. Scroll partway down a tab, then go to another tab, once from Search and once from a species link. Each should open at its top.
> 4. Turn the phone sideways and back.
>
> **Routine**
> 5. Tap the location button on the map, and open one link to eBird.

### 16. App Store

All with `held/asc-1088.mjs`. Each writing step prints first and sends only with `--really`.

1. `status` names the open route:
   - **1.0.87 is live, or has no record:** `create-record`.
   - **1.0.87 is waiting for review:** wait for approval, or withdraw it and reuse its record (`withdraw-previous`, `reversion`), which rolls 1.0.87 up. This is the user's choice.
2. `whats-new`.
3. `age-rating-set --shared-location <yes|no> --dating <yes|no>`, with the user's answers. If 1.0.87's record already carries them, check that they arrived.
4. `readback` must say ALL MATCH, and the screenshots must read back 21 of 21.
5. `submit --device-checked`. It refuses while either new question is unanswered.

### 18. Records

In `RELEASE_LEDGER.md`:

- **App Store:** the 1.0.88 record and submission ids, what became of 1.0.87, that 1.0.86 is approved and live, and the two age rating answers.
- **Android:** the APK, its signer, the WebView version, and the F-Droid state of 1.0.88 and 1.0.87.

Push the records only after every run has finished.

## The two age rating questions

Both are unanswered (`null`) today and cannot be edited until a 1.0.87 or 1.0.88 record is in preparation. App Store Connect's API takes true or false for each. The definitions are Apple's.

**1. Shared Location.** "Sharing of real-world location with another person or group." Does SnowRaven include this? **Yes / No**

- **What SnowRaven does:** it uses your location on the device and sends coordinates to services such as eBird and OpenWeather to answer your requests. No feature sends your location to another person.
- **The nearest feature:** Share location, on the map, copies a point's coordinates and links to your clipboard. Sending them to someone is up to you, in another app.
- **Effect of Yes:** no change to the worldwide rating by itself, and A16 in Brazil.

**2. Dating and Relationships.** "Features that enable dating or relationship connections between real people and/or a virtual companion that engages a user in sexual or romantic content." Does SnowRaven include this? **Yes / No**

- **What SnowRaven does:** it has no profiles, messaging, matching or companion, and does not connect users with each other.
- **Effect of Yes:** a minimum rating of 18+.

## Sharing this Mac and main with the 1.0.87 session

- 1.0.87 goes first. Nothing here is pushed until its last records commit is on `main` and its runs have finished, because each push to `main` cancels the run in progress.
- One `release.sh` and one iOS archive at a time. They share `~/.snowraven-build`, `/tmp/xcshim` and fixed file names in `/tmp`.
- The emulators belong to that session until it says otherwise.
- **iPhone checks:** 1.0.87's check cannot stand in for 1.0.88's, because the native layer differs. A 1.0.88 check can cover both only if 1.0.87 has no App Store record and the user chooses to roll it up.

## F-Droid

**Why it needs a hand.** F-Droid's update bot copies the previous entries word for word. For `v1.0.88` it would write entries that install Tauri CLI 2.11.2 against a 2.13.1 tree. Whether that fails or builds something untested has not been measured. Either way it is not the build that was checked.

**What the merge request contains.** One file, `metadata/com.dtgibson.snowraven.yml`:

- Three entries for 1.0.88 (10000881, 10000882, 10000884), each with the full release commit and `cargo install tauri-cli --version 2.13.1 --locked`.
- `CurrentVersion: 1.0.88` and `CurrentVersionCode: 10000884`.
- Nothing else. Older entries keep 2.11.2.

If the bot gets there first, the request changes only the CLI line in its three entries. `held/fdroiddata_mr.py` makes the file in either case.

**Order.** The entries need the release commit's hash, so the request opens right after the tag. The bot has been running daily at about 08:20 to 09:30 UTC, so tagging just after a run leaves the most time.

**Before the tag (builder).** Install `fdroidserver` in `~/.fdroid-venv`, then in a scratch copy run `fdroid lint`, `rewritemeta -l`, `scanner` and a local build. The local build compiles Tauri, so it waits for the other session.

**From the user.** A new GitLab token, because the old one expired on 2026-10-13, or the user pushes the prepared file. The fork's checks also need a maintainer to start them, so the request should say so.

**In this repository.** `held/fdroid-recipe-1.0.88.patch.in` shows the recipe change, with placeholders for the two commits. `bump.py` and `set_recipe_commit.py` make the same change. `fdroidRecipe.test.ts` requires:

- three entries that differ only in code and target, all naming one full commit;
- a version matching `tauri.conf.json`;
- CLI 2.13.1 in each entry for any release after 1.0.87.

**Later idea:** have the recipe read the CLI version from `toolchain.env`, so the bot's copies stay right. It needs a guard change and F-Droid's agreement.

## Runbook points to correct

- The release skill says to bump "BOTH version files". It is a six-file set.
- The skill's F-Droid section says the merge request comes before the first tag that uses it. The entries need the tagged commit's hash, so it can only follow.
- `RELEASE_LEDGER.md`'s rhythm summary still puts the tag straight after the push. It now waits for a green `Pipeline`.
- The skill assumes `~/.fdroid-venv` exists on this Mac. It does not.
- The skill treats unanswered age rating questions as something Apple has accepted. Apple's stated deadline is January 12, 2027.

## Files in held/

| File | Use |
|---|---|
| `whats-new.txt`, `changelog-entry.md`, `whats-new-guard.test.ts.in` | The held text |
| `bump.py`, `verify-bump.sh`, `set_recipe_commit.py` | Version bump |
| `pretag.sh` | Builds before the tag |
| `verify-ipa.sh`, `testflight-upload-1088.sh`, `asc-1088.mjs` | iOS and App Store |
| `fdroid-recipe-1.0.88.patch.in`, `fdroiddata_mr.py` | F-Droid |

The bump, upload, App Store and pre-tag scripts print what they would do unless given `--really`. `set_recipe_commit.py` writes the local recipe at once.

**Tested** in a scratch copy with a made-up 1.0.87: the bump and its six guard files (122 tests), the recipe commit, the patch, and both F-Droid cases. The App Store and pre-tag scripts ran in print-only mode against the live services. `verify-ipa.sh` ran on a stand-in IPA only.

**Not run:** anything with `--really` outside the scratch copy, the F-Droid tools, any Tauri, iOS or Android build, any emulator, and the user-data check on this folder.

## Deployer, 1.0.88 execution

2026-12-24. Local builds, local checks and reads only. Nothing was uploaded, pushed or committed by the Deployer.

### Phase A: readiness

- **Signing:** keychain unlocked; one Apple Distribution and one Developer ID Application identity; both iOS profiles present, expiring 2027-07-05; Developer ID profile present, expiring 2044-08-27; the App Store Connect key file and both login variables present.
- **Xcode:** first-launch status 0, Xcode 27.2 (27B52), iOS SDK 27.2.
- **Shims:** `/tmp/xcshim` holds `xcodebuild` and `xcrun` only. The leftover `swift` shim was removed.
- **Android tools:** Tauri CLI 2.13.1, Gradle 8.14.3, JDK 17.0.21, one NDK (27.2.12479018), build-tools 36.0.0, keystore and properties at mode 600.
- **App Store Connect, 09:31 PST:** 1.0.87 has a record in PREPARE_FOR_SUBMISSION with build 1.0.87.1 (VALID) attached. 1.0.88 has no record or build. Both new age rating questions are unanswered. Read again before step 16.
- **F-Droid:** 1.0.86 is built and published. 1.0.87 is tagged but not yet in the recipe, and its three build logs return 404.
- **F-Droid tools:** fdroidserver 2.4.6 is installed. With the ruamel.yaml that pip installs (0.17.21), and with 0.18.16, `lint` and `rewritemeta -l` object to the layout of the three `output:` lines, in our recipe and in F-Droid's own live one alike. With 0.18.10 both files pass and a deliberately broken copy fails. The recipe's layout was left alone. Which version F-Droid's checks use is not confirmed. This reading was taken before the recipe commit.

### Phase B: iOS archive

- **Tree:** built at `baea6ce9`. It differs from the release commit `2bbc32b0` only in the F-Droid recipe.
- **Widget Swift tests:** 143 run, 0 failures, on a temporary iPhone 17 simulator (iOS 27.2), deleted afterwards. The default device set held no simulators before this; the reason is not known.
- **Cold build, no `swift` shim:** `BUILD SUCCEEDED`, 2 min 11 s from start to Tauri's exit. Tauri's own export then failed as expected ("No Account for Team", "No profiles ... were found"). The earlier target folder was moved aside to `src-tauri/target/aarch64-apple-ios.warm-20261224`.
- **Swift libraries:** five, all platform 2 (iOS) only: tauri, geolocation, clipboard-manager, dialog and opener.
- **Executables:** the app reads platform IOS, minimum 16.0, SDK 27.2. The widget reads platform IOS, minimum 17.0, SDK 27.2.
- **Export:** `EXPORT SUCCEEDED`. The widget carries the App Group; the app carries the App Group and its iCloud entitlements, environment Production.
- **IPA:** `src-tauri/gen/apple/build/ipa-1.0.88.1/SnowRaven.ipa`, 16,869,961 bytes, SHA-256 `490a3c19b4e46a0205358ea6c2d8c885c133c203a2eef27245472a23275d7e43`.
- **`verify-ipa.sh`:** every check ok, including both privacy manifests.
- **`altool --validate-app`:** `VERIFY SUCCEEDED with no errors`.
- **Tree afterwards:** both iOS plists are unchanged. The build rewrote two lines of `src-tauri/gen/apple/snowraven.xcodeproj/project.pbxproj`, `PRODUCT_NAME = SnowRaven;` to `PRODUCT_NAME = "SnowRaven";`. Left in place; it must be reverted or committed before `release.sh`, which refuses a dirty tree.

Not run: `fdroid build`, `fdroid scanner`, any Android build or emulator check, any upload, and a launch of this build on a device.

## Orchestrator, the release push (2026-12-24)

- **Sign-off:** the user approved the ship, the What's New sentence ("Tabs and the freeze") and the website version stamp in the orchestrator's session. The release commit is `2bbc32b0`; the recipe commit above it is `baea6ce9`.
- **Age rating:** the user answered No to both new questions in the orchestrator's session. They were written at 17:45 UTC while 1.0.87's record was in preparation, because the app info is one per app and that record opened the editable window: declaration `5ff78ff1`, `sharedLocation=false`, `datingAndRelationships=false`, PATCH 200, read back equal with no other field moved. The 1.0.87 session held its submission for the write and then submitted, so the answers ride that review. `asc-1088.mjs age-rating-set` gained `--on-previous` for this.
- **1.0.87 on the App Store:** its own record, waiting for review, so nothing rolls up and 1.0.88's record waits for Apple's approval of it.
- **Step 9 (Android location check):** already done on the emulator at `0c9221ea` (QA report, "Android emulator errand"; decisions, D-20). The merge of 1.0.87 changed no Android native file, so it was not repeated.
- **Push:** `438f363f..85ade3ee` to `main`, no tag. The Windows and Android builds started by hand on `85ade3ee` were both green (runs 51638852096 and 51638855277).
- **First `Pipeline` run on the push, 51638811318: not green, and no check failed.** Ten of twelve jobs succeeded. Two had no verdict:
  - `Native`: no step ran; GitHub's annotation says no runner acquired the job.
  - `Real engines (family-tree-leg-18)`: GitHub's "Install Chromium and WebKit" step took 47 minutes (45 seconds in the run before, and in seven of this run's other shards; 21 minutes in one more, which still passed). The check itself started at minute 50 and was cut by the job's 55 minute limit five minutes in. It takes about eleven.
- **Route taken:** no job was re-run. This records commit is pushed on top, and the run GitHub starts on it is the run of record; the tag waits for it to be green in every job. No shipped file differs from the release commit, so the tag still goes on `2bbc32b0` and the archive stands.

### Step 13: Android APK

2026-12-24, tag `v1.0.88` on `2bbc32b0`, checkout at `f6671a25`. The attach was a dry run only.

- **Preflight:** passed with no toggles, on run 51655127119's artifact. One expected warning: HEAD is above the tag's commit.
- **Signed APK:** `SnowRaven_1.0.88_android_universal.apk`, SHA-256 `b067632c0d57f33ae812a530ab8d0af838cf649af518d086f59a8c71b56ae45f`, v2 and v3 signatures.
- **Signer #1 certificate SHA-256:** `42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a`, the recorded one.
- **Emulator:** `sr-api36-phone` (API 36), `-gpu host`, synthetic demo data, no key. The installed file's SHA-256 equaled the signed file's.

| Check | Result |
|---|---|
| Cold start, fresh install (setup screen) and with demo data (Weather) | Pass |
| Life Lists opened from Search after Statistics was scrolled down | Pass, at its top |
| Statistics reopened from Search after Life Lists was scrolled down | Pass, at its top |
| Species Detail from a species name in a scrolled Life Lists | Pass, at its top, three charts drawn |
| Help's GitHub link, then Back | Pass: Chrome's first-run screen, then Help at the same place |
| Crash buffer, before and after | Pass: empty both times; no fatal exception, SnowRaven runtime error or ANR in the main log |

- **WebView 133 (133.0.6943.137), unchanged since the last measurement.**
- **`attach.sh` with `DRY_RUN=1`:** every check ok, exit 0. The release had no Android asset at that point.
- **Cleanup:** app uninstalled, emulator shut down, no emulator process left.

Two existing defects, seen the same on the published 1.0.87 APK, so not from this release:

1. **Help's "Weather" contents entry does nothing once Statistics has been opened.** Statistics stays mounted and its Weather section carries the same element id (`sectionSlug` in `statsPrimitives.tsx`), so `scrollToSection` in `HelpDocs.tsx` finds the hidden one. The code is shared by every platform; only Android was tried. "Projects" is also a name in both lists and was not tried. A fix would look the heading up inside the Help body.
2. **The checklist ID box on Weather is drawn very short on the phone**, with its text touching the border.

App Store Connect, 13:40 PST: 1.0.87 is WAITING_FOR_REVIEW. 1.0.88 has no record; its build 1.0.88.1 was uploaded at 12:02 PST and is VALID.

Not run: any physical Android device, the tablet, API 26 and API 30 emulators, and the location prompts (step 9).

## Orchestrator, the tag to the Android attach (2026-12-24)

- **Run of record:** `51647634806` on `f6671a25`, green in all twelve jobs. `Native` got no runner on attempts 1 and 2 (no step run) and was re-run alone under the standing rule; attempt 3 passed.
- **Tag:** `v1.0.88` on `2bbc32b0`, pushed 19:43 UTC. Tag builds green: Windows `51655127135`, Android `51655127119`.
- **`release.sh`:** exit 0, release published 19:57:22 UTC. The downloaded DMG, the updater bundle, the Windows installer (byte-identical to its CI artifact) and `latest.json` were each read back; the figures are in `RELEASE_LEDGER.md`.
- **TestFlight:** the IPA above uploaded at 20:02 UTC, build 1.0.88.1 `VALID`.
- **Android attach:** run for real by the orchestrator at 21:46 UTC with `ANDROID_DEVICE_CHECK=partial` and the hashes from step 13, exit 0, downloaded back byte-identical.
- **Step 9 was not owed again:** the location prompts were checked at `0c9221ea` (QA report; decisions, D-20), as the release push section above records.
- **The two defects from step 13** are in the idea inbox as fixes; neither is from this release.
- **Open:** the user's Mac update check and iPhone check; the App Store record, which waits for 1.0.87's review; the F-Droid merge request, which waits for a GitLab token.

## Orchestrator, step 16: the App Store, by route C (2026-12-24)

- **The user's direction:** after both device checks had passed (the Mac update worked, the iPhone check passed), the user chose to withdraw 1.0.87 and submit 1.0.88 now, so 1.0.87 rolls up into 1.0.88.
- **Each step was a dry run first, then sent:** `withdraw-previous` (204; the record read `DEVELOPER_REJECTED` within seconds), `reversion` (version string 200, build 204), `whats-new` (200, read back equal), `readback` (ALL MATCH, 21 fields), `age-rating-check` (complete), `submit --device-checked` (201, 201, 200).
- **Result:** record `7079f1f5`, now 1.0.88 on build 1.0.88.1, review submission `017b9b3b`, `WAITING_FOR_REVIEW` since 23:52:23 UTC. The ids and times are in `RELEASE_LEDGER.md`.
- **F-Droid:** merge request 64032 opened at 23:40 UTC with a token the user saved that day.
