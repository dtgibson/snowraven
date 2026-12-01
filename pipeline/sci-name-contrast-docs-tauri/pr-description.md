## sci-name-contrast-docs-tauri (1.0.81)

### What this does
The quietest text color (`--sr-text-gray`: scientific names and secondary lines on most tabs) moves to `#676D7B` light and `#8F8F97` dark, so it clears 4.5:1 on every fill it meets, hovered rows and the accent tint included; the highlighted option's scientific name in Search and the shared species picker takes `--sr-text`, and the Family Tree's hover swap is retired. Help and `ACCESSIBILITY.md` are brought up to date, and every change to published copy is prepared as a held patch in `held/` for the user's yes. Tauri moves to 2.11.6 and tauri-plugin-fs to 2.5.2 with two `fs` denies, for two advisories.

### How to test
1. `cd frontend && npm run build && npx vitest run` (full suite).
2. `cd src-tauri && cargo test --locked`.
3. `SR_VERIFY_FACE_DIR=<Inter folder> node website/tools/verify/verify-family-tree.mjs frontend/dist --legs=10`, then the same with `--expect-broken`: green, then red on every check.
4. Open the app (`npm run dev` with the backend), Search with Cmd-K, type a species, press Down: the highlighted row's scientific name is in full ink. Do the same in Species Detail's picker. Hover a family row in Family Tree's table: the second name stays gray.
5. The changes in `website/`, `README.md`, `PRIVACY_POLICY.md`, `appstore/` and `fastlane/` are exactly the held copy the user approved (`decisions.md` D-16, D-17); `held/` keeps the patches as they were shown. The F-Droid changelogs for 1.0.81 are written at the bump (D-18).

### Notes for reviewer
- The lockfile moves only the `tauri*` crates, plugin-fs and an uncompiled `tray-icon` that tauri 2.11.6 requires; two Windows-only edges a re-resolve re-pointed were restored by hand and `cargo metadata --locked` accepts the file (D-09). A bare `-p tauri --precise` takes runtime-wry 2.12 and drops the vendored tao.
- The `fs` denies need plugin-fs 2.5.2 or later; a guard row holds both (D-10).
- No bare iOS `cargo check` builds on this Mac, at HEAD or here (D-14).
- Built-app contrast readings, both themes, Chromium and WebKit, Inter and SF: in the Engineer's hand-back.
