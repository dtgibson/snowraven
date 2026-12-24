# Release preparation: map-explorer-species-count, SnowRaven 1.0.87

By The Deployer, 2026-12-24. Preparation only: nothing was pushed, tagged, uploaded, committed or written to App Store Connect, GitHub or F-Droid, and no published file was changed. The prepared files are in the run's scratch folder, under `release-1.0.87/`.

1.0.87 is Android versionCode 1000087. The F-Droid codes are 10000871, 10000872 and 10000874.

## What could delay the ship

1. **F-Droid tablet frame 1 needs a retake before the tag.** `fastlane/metadata/android/en-US/images/tenInchScreenshots/1.png` reads 154 species. F-Droid reads the picture from the tagged commit. It needs an Android emulator and the user's yes, so it was left for a later errand.
2. **Another session's branch, `weft/fixes-and-tauri-2-13`, is open and unreleased.** It still reads 1.0.86, so no version number collides today. It shares the iOS shim folder, the `release.sh` build folder and pushes to `main`, so the two ships must be ordered.
3. **Published copy waits for the user:** four pairs of pictures (six files), the What's New line, the three F-Droid changelogs and the changelog entry.

Nothing in the store states blocks a ship. 1.0.86 is out of review and live.

## Reconcile

- `origin/main` is `ad281f5e`. The latest tag and release are `v1.0.86`. No `v1.0.87` tag or release exists.
- The latest `Pipeline` run on `main`, 49173952461 on `ad281f5e`, is green.
- This branch is three commits ahead, at `6ff3ec51`. Local `main` is stale (40 behind) and was not touched, so the release is pushed as `map-explorer-species-count:main`.

## Store states (GET only)

### App Store Connect

- **44 iOS version records, all `READY_FOR_SALE`.**
  - 1.0.86: record `6ac7f809-0337-450d-899f-eb4b835d5281`, review submission `bb26fe8c-03fa-435c-82d0-5b24c8e89ca2` `COMPLETE`.
  - 1.0.85: record `73bb1799-f8fc-4bc1-b9e3-19b4117a05e5`, review submission `78024f96-855e-40d3-9bba-c481d0deec39` `COMPLETE`.
- **109 TestFlight trains, 117 builds, all `VALID`.** The newest is 1.0.86.1, build `84bef597-1e5d-4113-9228-d9545656cf1b` on train `f0f0106e-4837-424b-a9d1-3e21bfffa545`. The full list is in the scratch folder, `logs/asc-trains.txt`. There is no 1.0.87 train.
- **A 1.0.87 record can be created as soon as its build is `VALID`.** No other record is open, so it need not wait and nothing rolls up.
- 1.0.86's listing reads back ALL MATCH against `appstore/LISTING.md` (14 fields, review notes 3,985 of 4,000), and its pictures ALL MATCH (21 of 21).
- Age rating: `datingAndRelationships` and `sharedLocation` are still unanswered on the approved declaration, as at 1.0.84 to 1.0.86.
- The privacy label cannot be read by API and was not looked at. That look is still owed.

### F-Droid

| Version | State | Evidence |
|---|---|---|
| 1.0.86 | included and this tag picked up | Recipe commit `33a771e6` (2026-12-14), three "Successfully built" logs from `04b45dc8`, published (suggested code 10000864) |
| 1.0.85 | included and this tag picked up | Recipe commit `e2e4c8e2`, three "Successfully built" logs from `70e869aa`, published |

1.0.84 is published too. The in-repo recipe equals fdroiddata's with versions, codes and commits masked, so nothing needs sending there.

### GitHub release `v1.0.86`

Seven assets, `SnowRaven_1.0.86_android_universal.apk` and `latest.json` included. The served `latest.json` reads 1.0.86 with the two Mac keys and the Windows key.

## Published pictures

The app was built from `6ff3ec51` and served from a scratch copy of the backend with no keys, on the regenerated demo data, which equals the published demo backup byte for byte. The committed capture tools ran from a scratch copy, so nothing was written to the repository.

| Picture | Differs | What differs |
|---|---|---|
| `website/assets/shots/map.webp` | yes | Species total 154 to 149 |
| `website/assets/shots/map-dark.webp` | yes | Species total 154 to 149 |
| App Store `ipad-13` 01 (raw and composed) | yes | Species total 154 to 149. One small green park area on the map also draws slightly differently, which is map drawing and not this fix |
| App Store `iphone-duo` 01 (raw and composed) | yes | Species total 154 to 149; Sterling Forest SP 121 to 116 species |
| App Store `iphone-6.9` 01 (raw and composed) | no figure | The popup reads the same ("+138 more species"). The map sits a few pixels off, which is capture variance, so the published frame is kept |
| F-Droid phone frame 1 | no figure | Read from the committed image: no species figure in it. Not captured again |
| F-Droid tablet frame 1 | **yes, not retaken** | Read from the committed image: it shows 154. The in-view list is out of frame |

- The brief's expectation was confirmed for every frame it named.
- No other published frame draws Map Explorer. The F-Droid sets were checked by eye, and the App Store and website sets by the tools' own shot lists.
- Twelve of the thirteen other website pictures come from the committed tools. Eleven were captured again. Five are byte-identical (statistics, statistics-dark, species, family-tree, hotspot-reports). The other six (statistics-mobile, breeding, calendar, multimedia, named-birds, life-lists) differ only by faint compression-level noise, at most 29 of 255 on any pixel.
- `weather.webp` was not captured, because it needs a weather key. `targets.webp` has no committed tool. Neither shows a Map Explorer figure.
- App Store frames 02 to 07 were not captured again. They do not show Map Explorer.

**Format of the held files,** equal to the published ones: `map.webp` 1600x900 at WebP quality 80; `map-dark.webp` 1500x844 at quality 78; iPad 2064x2752 and iPhone Duo 2007x2853, PNG, RGB, no alpha. Captions are unchanged.

**Requests during the captures.** The map frames install no route, by the tools' design, so their hotspot-region lookups reached the scratch backend, which had no key and answered 401 to all 24. One tide lookup for the tools' public example checklist answered 500. No request could carry the user's key.

**The composed-frame checksum record** (`pipeline/app-store-listing-polish/asc/composed-frames-checksums.*`): the held copies update the two changed rows. Nine other rows already disagreed with the committed frames before this run. The store read-back does not use that file, so they were left alone; it wants a refresh.

## The version bump

`patches/bump-nonheld.patch` passes `git apply --check` on `6ff3ec51`. It changes eight files: `frontend/package.json`, `frontend/package-lock.json`, `src-tauri/tauri.conf.json`, `website/index.html` (pill, its label, footer), `CHANGELOG.md` (date as `RELEASE_DATE`), the F-Droid recipe and the two iOS plists.

- **The recipe's `commit:` lines** still name 1.0.86's commit, as earlier ships did, until the release commit exists. `scripts/set_recipe_commit.py` then rewrites them.
- **The iOS plists** are stamped 1.0.87 (1.0.87.1) in the release commit, as at 1.0.85 and 1.0.86. The iOS build stamps the same values, so no later stamp commit is owed.
- **`Cargo.toml`** holds a fixed `0.0.0`, so it and `Cargo.lock` do not move.

### Guards that read these files

Run in a scratch copy, first with the patch alone, then with the held files added.

| Guard | Patch alone | With the held files |
|---|---|---|
| `fastlaneMetadata.test.ts`: "has the same changelog under each per-processor code of the current version..." | **red** | green |
| `fastlaneMetadata.test.ts`: "removing one per-processor changelog, changing one, or adding the unsplit one..." | **red** | green |
| `androidVersionSource`, `androidProjectPins`, `fdroidRecipe`, `icloudKeysPublishedClaims` (pill and footer), `iosSceneManifest`, `iosWidgetManifest`, `lifeListsPublishedClaims`, `familyTreeSurfacesPublishedClaims` | green | green |
| The per-release What's New suites, 1.0.80 to 1.0.86 | not run | green |
| `mapSpeciesCountWhatsNew1087PublishedClaims.test.ts` (new, held with the changelogs) | absent | green |

With the patch, the changelogs, the guard and the retaken pictures all applied in the scratch copy, `npm run typecheck` passed and the full vitest suite read 617 files passed and 5 skipped, 13,929 tests passed and 56 skipped, 0 failed. Local-only timing rows were switched off, and there was no production build in the copy, so the rows that read one skipped.

## Local preflight

| Check | Result |
|---|---|
| Login keychain | unlocked, no timeout |
| Signing identities | Developer ID Application and Apple Distribution present |
| Developer ID profile | "SnowRaven Mac Developer ID 20260901", expires 2044-08-27 |
| App Store profiles | "SnowRaven iOS App Store iCloud AppGroup 20260924" and "SnowRaven Widgets App Store", installed, both expire 2027-07-05 |
| iOS export options | present, both bundle ids mapped, iCloud environment Production |
| Rust targets | both macOS, iOS, and the three Android targets installed |
| `cargo tauri` and the npm CLI | 2.11.2 each. A bare `tauri` is not on the login PATH; the scripts do not need it there |
| Node | v24.18.0 against `.nvmrc` 24 |
| GitHub CLI | logged in, `repo` and `workflow` scopes |
| App Store Connect keys, updater signing key | files present |
| Android keystore and properties file | present, both mode 0600 |
| Android toolchain | one NDK (27.2.12479018), build-tools 36.0.0, Gradle 8.14.3 and JDK 17 present |
| Xcode | iOS SDK 27.2, first-launch status 0 |
| `CHECK_ONLY=1 zsh -lc ./release.sh` | exit 0, tree clean after it |
| Disk | 534 GiB free |
| Builds in progress | none (`release.sh`, `tauri`, `cargo`, `xcodebuild`) at the last look. The other session's phone emulator, seen at the start, had stopped |
| iOS archive on disk | 1.0.86.1, stale; moving it aside is the first iOS step |

**npm advisories.** The frontend install reports six (two critical, two high, one moderate, one low). One, `es-toolkit` through `recharts`, is a runtime dependency; it concerns a `template` function whose code-building call was not found in the built chart file. The rest are build and test tools; the critical `vite` one concerns a development server exposed to a network. The other session's branch carries a fix for all six. This release does not change them.

## Scripts, each run once without sending anything

| Step | Script | Dry run |
|---|---|---|
| Create the record | `asc-1087.mjs create-record` | exit 0, one POST printed, build shown as a placeholder |
| What's New | `asc-1087.mjs whats-new` (text in `whats-new.txt`) | exit 0, one PATCH printed; says it would refuse until the changelogs are in the tree |
| Listing read-back | `asc-1087.mjs readback --version 1.0.86` | ALL MATCH, 14 fields |
| Age rating | `asc-1087.mjs age-rating-check` | exit 0, no regression |
| Submit | `asc-1087.mjs submit` | exit 0, three requests printed |
| Pictures | the committed `asc-screens.mjs`: `plan`, `replace` for iPad and iPhone Duo, `readback` | exit 0, nothing sent; against the held set exactly two frames differ, the other 19 OK |
| TestFlight | `testflight-upload-1087.sh` | exit 0, prints both `altool` commands |
| Recipe commit | `set_recipe_commit.py` | refuses a commit that is not 1.0.87, as it should |

`scripts/CHECKLIST.md` has the full command sequence, the iOS archive and the Android signing included. The review page for the user is `review/index.html`; it loads nothing from outside its folder.

## Not done

- F-Droid tablet frame 1 retake (needs an emulator).
- Any iOS archive, `release.sh` build, Android build, simulator or emulator run, by instruction.

## F-Droid tablet frame

Added 2026-12-24 by a later errand. This replaces every earlier line here that calls the frame not retaken. The user now has five pairs of pictures (seven files) to approve.

**`tenInchScreenshots/1.png` is retaken and held.** It is in the scratch folder under `held/`, with the published original under `before/`, and the pair is on the review page. Nothing in the repository changed.

- **What differs:** the Species total, 154 to 149. Every other tile, the side menu, the filters, the status bar, the pins and the map position are pixel-identical.
- **Map drawing:** 1,413 of the 4,096,000 pixels, all inside the map, differ faintly (at most 48 of 255 on any channel). That is too faint to notice at normal size.
- **Format:** 2560x1600, RGBA, as published.
- **How it was made:** a release build of `6ff3ec51` (it reads 1.0.86, and no version is in frame), arm64 only, with the pinned toolchain. It was signed with a throwaway key and run on the `sr-api36-tablet` emulator (WebView 133.0.6943.137, `-gpu host`). The seed was the regenerated demo set, which equals the published demo files byte for byte (368 checklists, every id in the `S9` range). No key was entered.
- **Network:** the emulator had normal network access for the map tiles. Requests were not counted.
- **Afterwards:** the app was uninstalled, the emulator shut down, and the throwaway key and APK deleted. The hash of every tracked file was the same before and after the build and capture.

**The other F-Droid frames, read by eye:** none shows a figure this fix changes.

| Frame | Shows 154, or Sterling Forest SP 121 |
|---|---|
| Tablet 2 Statistics, 4 Species Detail, 6 Multimedia | no (already 149 species) |
| Tablet 3 Calendar, 5 Breeding Codes | no |
| Phone 1 Map Explorer | no (no species figure in frame) |
| Phone 2 Statistics, 3 Calendar, 4 Species Detail, 5 Breeding Codes | no |
| Phone 6 Multimedia | no (already 149 species) |
