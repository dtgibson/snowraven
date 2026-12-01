# The newest Tauri release and this app (Stage 1, The Evaluator)

Read 2026-11-30 from primary sources: crates.io (`/api/v1/crates/<name>` and `/versions`, `/dependencies`), the npm registry (`registry.npmjs.org/@tauri-apps/<pkg>`), GitHub releases and security advisories for `tauri-apps/tauri`, `tauri-apps/tao` and `tauri-apps/plugins-workspace`. The headline versions, both advisories and the 2.11.6 dependency chain were re-read directly before this file was written.

## Verdict

The newest Tauri is **2.13.0, published 2026-11-28**, two minor steps past this app's **2.11.2**. One advisory rated High affects the pinned `tauri` and is fixed on our own 2.11 line. **Recommendation: (B), a small security patch bump inside this run; the move to 2.13 is its own build later (C).** (A), no action, is ruled out by the High advisory.

## Pinned against newest

| Crate or package | Pinned (lockfiles) | Newest | Date | Step |
|---|---|---|---|---|
| `tauri` | 2.11.2 | 2.13.0 (newest 2.11.x: 2.11.6, 2026-09-19) | 2026-11-28 | minor x2 |
| `tauri` 3 | none | 3.0.0-alpha.6, pre-release only | 2026-11-06 | major |
| `tauri-runtime-wry` / `tauri-runtime` | 2.11.2 / 2.11.2 | 2.13.0 / 2.13.0 | 2026-11-28 | minor |
| `tauri-build` / `tauri-utils` | 2.6.2 / 2.9.2 | 2.8.0 / 2.11.0 | 2026-11-28 | minor |
| `wry` | 0.55.1 | 0.58.2 (0.58.1 yanked) | 2026-11-26 | 0.x breaking |
| `tao` | 0.35.3, vendored at `src-tauri/vendor/tao` | 0.38.0 | 2026-11-24 | 0.x breaking |
| `urlpattern` | 0.3.0 | 0.6.0 | 2026-02-12 | 0.x breaking |
| `tauri-cli` / `@tauri-apps/cli` | 2.11.2 | 2.13.0 | 2026-11-28 | minor |
| `@tauri-apps/api` | 2.11.0 | 2.13.0 | 2026-11-28 | minor |
| `tauri-plugin-http` | 2.5.9 | 2.9.0 | 2026-11-10 | minor |
| `tauri-plugin-fs` (crate and npm) | 2.5.1 | 2.7.1 (2.5.2 is the advisory fix) | 2026-10-14 | minor |
| `tauri-plugin-updater` | 2.10.1 | 2.14.1 | 2026-10-28 | minor |
| other plugins (opener, process, os, clipboard-manager, window-state, dialog, geolocation) | 2.3 to 2.7 | one or two minors newer each | 2026-09 to 2026-11 | minor |

`Cargo.toml` names every Tauri crate as `"2"`, so a plain `cargo update` today would jump straight to 2.13.0. Every plugin release from 2.6 or 2.8 on requires `tauri ^2.12`, so plugin bumps travel with a Tauri minor bump.

## Security advisories in range

- **GHSA-w28w-mhc8-qvjv, High, published 2026-09-26: "Improper Tauri IPC Access Control for Fetch Command".** `tauri` >= 2.0.0, <= 2.11.5; patched in **2.11.6** (and every 2.12+). A built-in IPC command that hands back queued large responses skips the permission check. This app runs one webview of its own code, so the exposure that remains is a third-party frame that gets the IPC bridge (the Macaulay Library embeds on desktop; Android mounts none). Not measured here; the fix is the patch release either way.
- **GHSA-9g54-6x48-9vpw, Low, published 2026-08-31: "Improper Default FS Permission Hardening".** `tauri-plugin-fs` and `@tauri-apps/plugin-fs` < 2.5.2. This app grants `$APPLOCALDATA/**` (`src-tauri/capabilities/default.json`), the affected shape; the exposed data is the WebView's own data folder on Windows and Linux. The fix lives in `fs:default`, which this app does not use, so the version bump alone does not close it: it also takes `fs:deny-webview-data-windows` and `fs:deny-webview-data-linux` in `default.json`, or narrowing the scope to `$APPLOCALDATA/data/**`.
- GHSA-7gmj-67g7-phm9 (Medium, 2026-05-06) is fixed in 2.11.1; the current pin already has it.
- RustSec "unmaintained" notices on five `unic-*` crates arrive through `urlpattern` 0.3 and clear only on 2.12+. The `zip` advisories held at v1.0.75 (D-08) clear only with updater 2.14.1, which needs `tauri ^2.12`. Neither is closed by (B).

## What the newer releases change for the things this app depends on or works around

- **The vendored tao.** Its crash fix shipped upstream in tao 0.36.0 (2026-07-29) and the widgets' cold-start URL in tao 0.38.0 (2026-11-24). `tauri-runtime-wry` 2.12 requires tao ^0.37 and 2.13 requires ^0.38, so `VENDORED.md`'s "no Tauri 2.x can pull the fix in" has been stale since 2.12.0. **Trap:** on 2.12.x the resolver would take tao 0.37, which has the crash fix and not the widget URL; the `[patch]` at 0.35.3 would then silently stop applying, with only a Cargo warning, and `iosWidgetManifest.test.ts` would stay green because it reads the vendored file, not `Cargo.lock`. 2.13.0 is the first line where the vendored crate can simply be removed. **On 2.11.6, `tauri-runtime-wry` stays at ^2.11.4, which requires tao ^0.35 (read on crates.io), so the patch keeps applying.**
- **iOS scenes (tao 0.37).** tao now always answers the scene-configuration callback and attaches windows to any connecting scene, and a disconnected scene reports the window destroyed. The single-webview keeper holds: `SceneRequested` is still raised only for scenes after the first and the no-op run callback drops it. tauri #15719 and tao #1373 are both still open, so the scene manifest and the `ios.json` monitor denies stay. This is a launch-path change, so the screenshot rule applies at 2.13.
- **CSP and the http scope.** No CSP change. `urlpattern` moves to 0.6 in plugin-http 2.8.1 and tauri-utils 2.10, which triggers the dev-mode permit probe before `tauriHttpScope.test.ts` is trusted. plugin-http 2.7 adds an opt-in check on every redirect hop, which would close the first-hop-only limit DECISIONS.md records.
- **Updater and relaunch on the Mac.** 2.12.2 relaunches through LaunchServices; from 2.12.6 the relaunched app no longer comes to the front. Updater 2.13.2 swaps the bundle atomically and no longer deletes the app on a failed install. The `relaunch()` rule holds; its comment in `updateManager.ts` would need a word.
- **Android.** wry 0.57.2 still delivers IPC from frames (now tagged with the frame's origin), so the no-frame rule stays. 2.12 raises the Gradle floor to 8.13 (the app is on 8.14.3). jackson-databind stays 2.15.3, so the minSdk 26 decision stands. 2.13.0 adds `RunEvent::ActivityRequested` (the no-op callback ignores it) and changes predictive back at the root page.
- **`Builder::setup` keeping its last closure, the CSP guard, the single window.** No change found in range.
- **Rust.** 2.12 needs 1.90 and 2.13 needs 1.92; the 1.96.1 pinned in `scripts/android/toolchain.env` and the F-Droid recipe covers both. `Cargo.toml`'s `rust-version = "1.77.2"` is stale.

## Recommendation

**(B) in this run, the security patch, nothing else:**
- `cargo update -p tauri --precise 2.11.6` (brings `tauri-runtime-wry` 2.11.4, `tauri-runtime` 2.11.3, `tauri-utils` 2.9.3, `tauri-build`, `tauri-macros` and `tauri-codegen` 2.6.3). wry stays 0.55, tao stays ^0.35 and the vendored patch applies.
- `tauri-plugin-fs` 2.5.1 to 2.5.2 (crate, `requires tauri ^2.10`) and `@tauri-apps/plugin-fs` to 2.5.2, plus `fs:deny-webview-data-windows` and `fs:deny-webview-data-linux` in `default.json` (or the narrowed scope; The Engineer picks after reading every path the app reads and writes).
- Leave `tauri-cli`, `@tauri-apps/api` and every other plugin where they are. Take only `-p` updates; never a plain `cargo update`.
- **Why it is safe:** 2.11.3 to 2.11.6 are fixes only (the advisory, a mobile `RefCell` panic, deadlocks, a Windows handle leak, a `time` pin). It is worth it because the High advisory is on the shipped pin.
- **Re-verify:** read the `Cargo.lock` change at edge level (v1.0.75 D-08); confirm `tao` still resolves to the vendored path; `cargo test`; a dev-mode probe that the app's own reads and writes under `data/` still pass with the new denies; `npm run build` and the full vitest suite; `singleWebviewInvariant`, `tauriCsp`, `tauriHttpScope`, `iosSceneManifest`, `iosWidgetManifest`, `iosMonitorLookups` and `androidProjectPins` read green. At the ship, the user's launch check of the exact uploaded iOS build, as every release.
- **F-Droid:** (B) keeps `tauri-cli` 2.11.2, so the recipe's build steps and toolchain pins do not change and nothing goes to fdroiddata.
- **It changes the shipped bundle** on Mac, Windows, iPhone, iPad and Android (not web/Pi), so it rides the 1.0.80 bump and the all-platform ship.

**(C) later, as its own build:** Tauri 2.13.x with `vendor/tao` and its `[patch]` removed, `iosWidgetManifest.test.ts` rewritten and a guard tying `Cargo.lock`'s tao to 0.38 or later, the urlpattern probe, the Mac relaunch check, the user's device checks (an iOS release launch, a widget tap with the app closed landing on Map Explorer, which is `VENDORED.md`'s own removal condition), and an fdroiddata merge request, because the recipe's `cargo install tauri-cli --version` step changes in all three `Builds` entries (the GitLab token has expired). It also clears the `zip` and `unic` notices. 2.13.0 is two days old and a wry release was yanked the same week, so wait for a 2.13.x patch.

**Tauri 3** has no stable release (3.0.0-alpha.6). DECISIONS.md and ROADMAP.md keep it deferred; it would dissolve the single-webview invariant and likely the `windows: ["main"]` capability backstop. Nothing to act on.

## Small corrections this run may make (repository text, not published)

- `src-tauri/vendor/tao/VENDORED.md`: the removal paragraph names tao 0.38.0 and Tauri 2.13 as the first line carrying both changes, and the 0.37 trap. Check whether a guard reads that file's text before editing it.
