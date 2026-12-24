# Change Brief: Fixes and Tauri 2.13

Improve lane, Stage 1. Checked against `ad281f5e` (app version 1.0.86). Package and release readings are from 2026-12-24 UTC.

## What is changing

Two user-visible defects are fixed: a tab opening part-way down the page, and Species Detail freezing on a species with a blank or partial date. Six npm advisories are cleared, the iOS app and its widget extension each gain a privacy manifest, and the Tauri layer moves from 2.11.6 to the 2.13 line with redirect checking switched on. The release also stops for the user's answers to two App Store age rating questions. All six items are still open at HEAD.

## Why now

The user asked for these to ship with or after the Map Explorer species count fix. The condition the roadmap set for Tauri is met: 2.13.1 shipped 2026-12-12 and no current crate is yanked.

## User-facing impact

- A tab opens at its top. Species Detail no longer freezes, and its charts leave out rows without a real date.
- Tauri 2.13 should look the same, with two platform differences to check: after an update on the Mac the relaunched app may not come to the front, and on Android the system now handles back at the first page.
- Feature check: passed. No new surface, flow, schema or stored data.

## Design pass

Not needed. The scroll reset is behavior, not a look, and nothing else changes how a surface is drawn.

## Decisions touched

- v1.0.31 and v1.0.36 (vendored tao): REVERSED by removal, under their own written condition.
- v1.0.82 (held 2.11 line, `tauri-*` pins): ENDED by item 6.
- v1.0.51 (http permit covers only the first hop; upgrade re-runs the probe): MODIFIED, every hop is checked.
- v1.0.75 (`zip` advisories held; updater path re-read at each upgrade): expected to CLOSE, after that re-read.
- v1.0.52 (First of Year found the hang and left it): CLOSED. Its date check is reused.
- v1.0.73, v1.0.78 and map-scroll-on-phones (tab showing, page place restored on exit): HELD.
- v1.0.53 (Android, F-Droid toolchain pins), v1.0.49 (CSP) and v1.0.84 (location on every platform): HELD; the pins change value.
- Release steps after v1.0.82, and "published copy needs approval": HELD.

## What done looks like

Each item's checks below pass, the full vitest suite, `npm run build`, `cargo test` and CI are green, and the user's iPhone check passes on the exact uploaded build. No published copy changes without the user's yes.

## Ship shape and order

- **Order.** This branch does not contain the Map Explorer species count fix. It ships with or after that fix, so it merges the published `main` once the fix is there. The version is settled at deploy.
- **Decided by the user, 2026-12-23: one release carrying all six items, no interim release.** The Evaluator had recommended two (the small fixes first, Tauri 2.13 second) so a Tauri fault could not hold the fixes; the user chose one release and the time it takes to get it right.
- **Testing runs once, at the end (same direction).** The Engineer builds all six items first, items 1, 2, 3 and 5 and then item 6, each in its own commits. The Tester then verifies the whole build in one pass, with one bounded fix round after it, rather than a test-and-fix loop per item.
- **What one release owes.** One all-platform ship, one iPhone check that covers the launch, the changed surfaces and a widget tap with the app closed, the age rating stop, and the fdroiddata merge request (the GitLab token has expired, so the user supplies a new one before that step).
- Item 6 stays in separate commits after the others, so a regression can still be traced to its cause.

---

## Item 1: Tab switch scroll

**HEAD: open.** Tabs switch through `setActiveTab` in `frontend/src/App.tsx` (state at 195) and stay mounted under `display: none`. No code resets the window on a switch: the only `window.scrollTo` in shipped source is the fullscreen restore, `lib/useMapFullscreen.ts:348`.

**In scope.** One reset to the top, keyed on `activeTab` changing, so every route gets it: the nav, Search, the species, hotspot and media links, Go to Settings, and widget links.

**Constraints**
- The reset runs before any arrival scroll. These run later and must still win: Species Detail `openSpeciesInTab` (`SpeciesDetail.tsx:409`), Hotspot Reports' header reveal (`HotspotReportsTab.tsx:287`), Family Tree's reveal (`FamilyTreeTab.tsx:635`, `645`). A layout effect in `App` is the likely shape; a passive effect or timer risks undoing them.
- It is instant, never smooth. It does not fire on first mount, on pressing the tab already showing, or on in-tab jumps (Statistics sections, Media Comments, the breakdown links).
- `useMapFullscreen` restores the page's place on a user exit only (`userExit`, line 348). Leaving the tab while expanded must restore nothing, and a normal exit must still return to the same place.
- Map Explorer's own scroll lock (`App.tsx:716` to `721`) stays as it is.
- Search closes by restoring focus without `preventScroll` (`lib/paletteFocus.ts`), after the switch commits. Confirm that does not move the page again.
- Inner scrollers (Family Tree's box, pickers, tables) keep their position.

**Related idea `c9da61de` (Android, species title under the status bar after a pick): not covered by the reset.** It comes from `jumpTo(detailRef, start)` at `SpeciesDetail.tsx:633`, which aligns to the viewport edge and has no allowance for the top inset. `openSpeciesInTab` has the same form, so a species link from another tab may still land under the status bar after the reset. Probe that. If it does, a top scroll margin reading the existing iOS and Android insets on that target is in scope, and the same rule may close `c9da61de`. Otherwise the idea stays out.

**Out.** Remembering a position per tab. The fullscreen button over the setup card (`a08f14ce`).

**Checks.** In Chromium and WebKit at phone and desktop width: scroll one tab, switch by each route, and read the window offset and the header's position. Each arrival above lands on its target. Fullscreen exit restores its place. Rehearse any new real-engine check with `SR_VERIFY_SLOW_MS=300`.

## Item 2: Species Detail hang

**HEAD: open, and wider than reported.** I ran `lib/sightingsGraph.ts` with its loops capped, pairing each bad date with one good row from 2025:

| Date | Monthly | Weekly | Yearly |
|---|---|---|---|
| blank, sighting row | **never ends** | a "NaN" point | a blank point |
| `2024` (year only), sighting or media row | **never ends** | a "NaN" point | counted in 2024 |
| `garbage`, `05/12/2024` | a bogus point | a "NaN" point | a bogus point; the second also fills about 2,000 years |
| `2024-13-40`, `2024-02-30` | counted in a wrong or impossible month | rolled into another week | counted in 2024 |

- The loop is at the monthly gap fill in `buildGraphData`: the month parses as `NaN`, so the year never advances. Media rows are skipped only when blank (`if (!r.date) continue`).
- **`buildMediaGraphData`, in the same file, has the same loop** and hangs on a year-only date. Statistics calls it (`BirdingStats.tsx:692`).

**In scope.** Skip any row that fails `isWellFormedDate` (`lib/firstOfYear.ts:105`) before a key is built, for sighting and media rows, in both functions and at every interval, including the media graph's `total`.

**Constraints**
- This is a new use of a scan over user-file text. `isWellFormedDate` checks for length 10 first, so it reads at most ten characters a row and the pass stays linear in rows. Declare that at the call site.
- `sightingsGraph.ts` matches no glob in `.claude/rules/security.md` (only `firstOfYear*.ts` does, line 31). Add it in the same change.
- Well-formed extreme years stay bounded but large: `0001-01-01` gave 24,294 monthly points and a wrong 1901 week. Not a hang. Record it as a known limit or clamp it, and say which.
- Rows with a bad date still count in the tab's other figures. Only these charts drop them.

**Checks.** Blank and malformed dates, in different months, at every interval, for sightings and media, in both functions. The output with the bad row equals the output with it removed. The hang guard walks a capped replica first, because a `testTimeout` cannot stop a synchronous loop. Existing rows for good dates stay unchanged.

## Item 3: npm advisories

**HEAD: open.** `npm audit` reports six packages. A dry run of `npm audit fix` on a scratch copy cleared all six with `package.json` unchanged and no `--force`.

| Package | Severity | Now, then after the fix | Where |
|---|---|---|---|
| `es-toolkit` | high | 1.46.1, 1.54.0 | **shipped**, through `recharts` |
| `vite` | critical | 8.1.6, 8.4.6 | build tool |
| `cross-spawn` | critical | 7.0.6, 7.1.2 | dev, through `eslint` |
| `parse5` | high | 8.0.1, 8.1.1 | dev, through `jsdom` |
| `semver` | moderate | 6.3.1, 6.3.2 | dev, through `@babel/core` |
| `minimatch` | low | 11.0.9, 11.0.22 | dev, through `eslint` |

- The `es-toolkit` flaw is in `compat/template`. `recharts` 3.8.1 imports eleven `compat` functions and `template` is not one, so I found no direct route to it. Its transitive imports were not traced.
- **The shipped bundle changes for a second reason:** the fix also moves `rolldown` 1.1.5 to 1.6.0, which builds it. This is not a dev-only change, so it takes a version bump.
- **`vite` 8.4.6 was published about 90 minutes before this reading, and `rolldown` 1.6.0 within a day.** Prefer versions a few days old. `vite` 8.1.7 (2026-11-09) is the smallest fixed release and the fallback if the bundle diff cannot be explained.

**Checks.** Lockfile diff read package by package. Bundle compared before and after (chunk list, sizes, entry chunk; `entryChunk.test.ts` green). Every Recharts chart drawn in both engines and compared with HEAD. The build still runs on Node 20, which Android and F-Droid use.

## Item 4: Age rating questions (release step, no code)

**HEAD: open.** `RELEASE_LEDGER.md:341` records `sharedLocation` and `datingAndRelationships` as unanswered on both declarations at 1.0.86. Apple has accepted submissions without them.

**Obligation on the Deployer.** After the new App Store version record exists and before it is submitted, **stop and ask the user both questions, showing Apple's current wording.** Do not propose the answers as settled and do not submit first. The declaration is editable only in that window; outside it the API answers 409 (`ROADMAP.md:19`, release skill line 82).

- Context for the user, not an answer: the app has had device location on every platform since 1.0.84, it sends coordinates to the services it queries, and it can copy a location to share.
- The orchestrator writes the answers in its own turn, reads them back, and records them in the ledger.
**Checks.** The ledger shows the user's answers, the read-back, and a submission time after both.

## Item 5: iOS privacy manifest

**HEAD: open, nothing exists.** There is no `PrivacyInfo.xcprivacy` in the tree and no mention of one in any tracked file, including `pipeline/apple-platform-readiness/`.

**What Apple requires** (its documentation, read 2026-12-24): each bundle whose executable uses a required-reason API needs a manifest declaring the reason, at the bundle's root on iOS. Apple says uploads without it have not been accepted since 2024-05-01, and invalid keys or values are rejected. The repo records no such rejection, so why past builds passed is unknown.

**What the source shows**
- App: file metadata reads through Rust (`src-tauri/src/icloud.rs`, for example 982, 3905, 3919). These reach `stat` or `lstat`, the File Timestamp category. `C617.1` covers files in the app, app group and CloudKit containers. A read of a file the user picks would need `3B52.1`.
- App: `Instant` timing in the same file may link `mach_absolute_time`, the System Boot Time category (`35F9.1`). Not confirmed.
- App and extension: Swift reads file type and size with `attributesOfItem` (`Handover.swift:174`, `AppGroupStore.swift:24`, `49`). Apple's list does not name that call, but `C617.1` covers size and other metadata.
- No first-party Swift or Rust uses `UserDefaults`, disk space or keyboard APIs. Tauri, tao, wry and the plugins were not checked.

**In scope.** One manifest for the app and one for the widget extension, each in its target's resources. Tracking false, no tracking domains.

**Constraints**
- Declare from a measurement: list the undefined symbols of the release app and extension binaries, dependencies included, and match them to Apple's list. Declare nothing the binaries do not use.
- Never run `xcodegen` against `src-tauri/gen/apple/project.yml`. Follow the skill's keep-aside-and-restore steps, and keep `project.yml` and the `.pbxproj` in agreement.
- A new guard parses both files in plain JavaScript and checks that both targets carry them.
- Collected data should be empty, matching the "Data Not Collected" label (`appstore/LISTING.md:190`). **If the review finds that is not true, stop:** the label, `LISTING.md` and `PRIVACY_POLICY.md` are the user's to approve.

**Checks.** Both files at their bundle roots in the exported IPA, `altool --validate-app` clean, and no privacy email from Apple after upload. Repeat the symbol reading after item 6.

## Item 6: Tauri 2.13

**HEAD: open.** Crates: `tauri` 2.11.6, `tauri-runtime-wry` 2.11.4, `wry` 0.55.1, `tao` 0.35.3 (vendored), `tauri-plugin-http` 2.5.9. CLI 2.11.2.

| Package | Newest stable | Date | Rust floor |
|---|---|---|---|
| `tauri`, `tauri-cli`, `@tauri-apps/cli` | 2.13.1 | 2026-12-12 | 1.92 (crates) |
| `@tauri-apps/api` | 2.13.0 | 2026-11-28 | n/a |
| `tauri-runtime-wry` | 2.14.0 (required by `tauri` 2.13.1) | 2026-12-12 | 1.92 |
| `wry` | 0.58.2 (0.58.1 yanked) | 2026-11-26 | 1.92 |
| `tao` | 0.38.0 | 2026-11-24 | 1.92 |
| `tauri-plugin-http` | 2.10.0 | 2026-11-30 | 1.94 |
| `tauri-plugin-updater` | 2.14.1 | 2026-10-28 | 1.90 |

The pinned Rust 1.96.1 covers all of these. tao 0.38.0's source carries both vendored changes: the crash fix (`view.rs:648`) and the cold-start URL (`connect_scene` in `app_state.rs`).

**The redirect note: confirmed, with one correction**
- `tauri-plugin-http` 2.7.0 added the check, and it does nothing unless `plugins.http.scopeRedirects` is `true` in `src-tauri/tauri.conf.json`, beside `updater`. The default is false, and a misspelled key is an error.
- I found no GHSA or RustSec id for it: none among the plugin repository's advisories or in OSV for the crate or npm package. It is a "Security" entry in the 2.7.0 changelog, so an audit tool will not show it open or closed.
- **It does not depend on 2.13.** In a scratch copy, crate 2.7.0 resolved on the 2.11 line with the vendored tao still in use. It was not compiled, npm 2.7.0 asks for `@tauri-apps/api` 2.12+, and it re-pointed two Windows dependency edges. This is the fallback if item 6 is deferred for long.

**Effect on this app's requests.** With the check on, a redirect outside `http:allow-fetch` fails instead of being followed. The error has no HTTP status, so `isOfflineError` reads it as offline. One plain request to each host on 2026-12-24:

| Host in the permit | Answer |
|---|---|
| eBird API (taxonomy, taxonomy versions) | 200, no redirect |
| OpenWeather (no key) | 401, no redirect |
| NOAA tides | 200, no redirect |
| Nominatim search and reverse | 200, no redirect |
| Macaulay embed page (two ids) | 200, no redirect |
| GitHub latest release | not requested; GitHub redirects if a repository is renamed |

Not affected, because they do not use this plugin: eBird's site icon (302 to its S3 host) and map tiles, which the webview loads under the CSP; the updater's download; and the Swift widget and Alerts requests.

**The Engineer must probe.** Every permitted path the services call, keyed ones included, for redirects, without printing a key. The urlpattern 0.6 permit in dev mode, before `tauriHttpScope.test.ts` is trusted. A redirect outside the permit refused, and one inside it followed.

**What the build owes**
- **Set `plugins.http.scopeRedirects` to `true` in `src-tauri/tauri.conf.json` in the same commit that moves `tauri-plugin-http`** (user direction, restated 2026-12-23: the plugin update alone does not close the redirect hole). A guard reads the config and fails unless the key is exactly `true` while `Cargo.lock`'s `tauri-plugin-http` is 2.7.0 or later, and the runtime probe below shows a redirect outside the permit refused. Item 6 is not done without all three.
- Remove `src-tauri/vendor/tao` and its `[patch]`. Rewrite the tao rows in `iosWidgetManifest.test.ts`. Add a guard holding `Cargo.lock`'s tao at 0.38 or later. Correct the text that names the vendored copy (`CLAUDE.md`, `security.md`, the release skill, `Info.ios.plist`, `project.yml`).
- Move the crates, npm plugins and CLI together, and read `Cargo.lock` edge by edge. Confirm the `unic` and `zip` notices clear, after re-reading the updater's install path. Set `rust-version` to the real floor.
- Change `TAURI_CLI_VERSION` in `scripts/android/toolchain.env`, the npm lockfile and all three F-Droid `Builds` entries together.
- Keep the scene manifest, the iOS monitor denies, the single webview and the Android no-frame rule. Check each against the new versions.
- Check the Mac relaunch after an update, and the comment about it in `updateManager.ts`.

**Checks that need the user.** On the iPhone, with the exact uploaded build: it opens, and a widget tap with the app closed lands on Map Explorer. For F-Droid: a new GitLab token, because the bot copies the old CLI version until the merge request lands. Android stays Partial on emulator evidence.

**Main risk.** Launch and update paths that no automated check covers. A Mac or Windows build that cannot update itself would strand users, so test an update from the shipped version before release.

## Held copy

None is needed now. Each release's What's New and three F-Droid changelogs need the user's yes, as does any privacy wording item 5 turns up.

## Not verified

- Items 1 and 6 were read from source, not run in the app.
- Required-reason API use was read from first-party source, not from a built binary.
- Redirects were tested with one request per path, without keys, on one day.
