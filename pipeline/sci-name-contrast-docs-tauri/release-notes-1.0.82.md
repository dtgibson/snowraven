# 1.0.82: notes for the ship

Written by The Deployer in phase A, 2026-12-01, from `release-notes-1.0.81.md`. 1.0.81 was tagged and its ship stopped on a red run of record before anything was released (`decisions.md` D-25), so 1.0.82 is the same release under the next number: it carries everything 1.0.81 held, plus the other session's harness fix and records, none of which the app bundles (D-26, D-28).

## What ships

- **The gray text repair** (D-01 to D-08): `--sr-text-gray` and `--sr-text-footer` at `#676D7B` (light) and `#8F8F97` (dark), reading 4.5:1 or more on every fill they meet; the highlighted option's scientific name in Search and the species pickers at the full text color; the Family Tree table's hovered second name no longer recolored.
- **The Tauri security patch** (D-09, D-10, D-22): Tauri 2.11.2 to 2.11.6 for GHSA-w28w-mhc8-qvjv, and tauri-plugin-fs 2.5.1 to 2.5.2 with the two denies for GHSA-9g54-6x48-9vpw. The vendored tao still applies.
- **The documentation and published copy already on `main`** (D-16, D-17, D-19): Help's wording on what SnowRaven remembers and its serial commas, `ACCESSIBILITY.md`, `VENDORED.md`, and the copy the user approved for the website, the App Store description and escapee note, the F-Droid description, the privacy policy and its page, and the README. The website copy and the privacy page have been live since the 1.0.81 Pages deploy; only the version pill and footer move with 1.0.82.
- **The other session's fix-forward** (D-26): leg 16 case 2 of the Family Tree browser check waits for the tree to take the scroll it sets. Harness only.

## The `CHANGELOG.md` entry

Committed in the release commit on `release-1.0.82`, dated 2026-12-01. It opens as 1.0.77's did after the stopped 1.0.76 (1.0.81 was tagged and never released; 1.0.82 carries all of it; F-Droid may still offer 1.0.81), says 1.0.82 is the App Store release that carries 1.0.79, 1.0.80 and 1.0.81, and lists the harness fix and the three changelog files under Internal. If the push falls on a later Pacific date, only that heading's date moves (D-28).

## What's New (App Store, 1.0.82 record) and the F-Droid changelogs

The two differ, by the user's choice (D-16, D-19, D-20, D-27).

**F-Droid changelogs** (H-13, approved verbatim for 1.0.81, carried to 1.0.82). Held as `held/08-fdroid-changelogs-1.0.82.patch`, which writes `fastlane/metadata/android/en-US/changelogs/10000821.txt`, `10000822.txt` and `10000824.txt` (identical, none under the unsplit code) and their guard `frontend/src/lib/sciNameContrastWhatsNew1082PublishedClaims.test.ts`. New files of published copy: approved by the user at the 1.0.82 sign-off and applied into the release commit (D-29):

> Scientific names and other gray text are easier to read on highlighted and selected rows.

**App Store What's New, on the 1.0.82 record.** App Store users go from 1.0.78 to 1.0.82, because 1.0.79, 1.0.80 and 1.0.81 roll up into it (D-27), so the text names the Family Tree feature and nothing else, as the user chose for the record that carries them (D-20):

> The Family Tree can now show the rest of eBird's classification around your birds, grayed.

## Order at the ship (phase B and after)

1. **Wait for the other session's push.** Its fix and records reach `main` as one fast-forward with no version, and the Pipeline run on that push (the fix-forward run) must read green in every job before anything below is pushed or tagged. Run no build, suite or browser check on this Mac until it says its fresh-clone run is done.
2. **Rebase `release-1.0.82` onto the pushed `main`.** Its commits touch no file the other session's do, so the rebase is expected to apply cleanly; then confirm the pushed range changes nothing the app bundles (`git diff --stat ef396b74 origin/main`, every path under `website/tools/`, `.claude/`, `pipeline/` or a root record file).
3. **Done (D-29): the user's yes on patch 08**, given at the 1.0.82 sign-off; the patch is applied and amended into the release commit, whose message names the approval.
4. **Checks owed before the push**, with nothing else compiling: `npm run typecheck` (or `npm run build`) in `frontend/`; the full vitest suite, because text other guards pin word for word changed (`CHANGELOG.md`, `website/index.html`, the new guard); and at least the version, published-copy and Fastlane guards by name (`icloudKeysPublishedClaims.test.ts`'s pill row, `androidVersionSource.test.ts`, `fastlaneMetadata.test.ts`, `fdroidRecipe.test.ts`, `iosSceneManifest.test.ts`, `iosWidgetManifest.test.ts`, the two `sciNameContrastWhatsNew108*` guards), each seen green.
5. **The iOS archive from the release commit**: the stale 1.0.81 archive moved aside first, the shims recreated, `tauri ios build --export-method app-store-connect --build-number 1`, the widget extension signed, the manual export, `DistributionSummary.plist` read, `altool --validate-app`; no upload. The pre-stamped plists should leave the tree clean.
6. **The recipe's `commit:` lines** set to the release commit's full hash, in a commit of their own after it.
7. **Given (D-29): the production sign-off for 1.0.82**, at 06:53 PST on 2026-12-01, covering every platform once the fix-forward run and 1.0.82's own checks and archive pass, the three F-Droid changelog files, and the roll-up of 1.0.79, 1.0.80 and 1.0.81 into the 1.0.82 App Store record with its What's New. With steps 1 to 6 done, tell the other session, and push `main` and `v1.0.82` together; no further confirmation is asked unless the push would carry an app-behavior change the sign-off did not name.
8. Then the same legs as 1.0.81 would have had: the run of record green in every job, `./release.sh`, the Android APK and its emulator check, the TestFlight upload, the user's iPhone check, the App Store record with every field read back and the submission, `RELEASE_LEDGER.md` from `ledger-draft-1.0.82.md`, then The Chronicler.
