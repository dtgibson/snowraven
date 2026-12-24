# The 1.0.87 ship, as run

By The Chronicler, 2026-12-24, from the orchestrator's account and GET-only reads at the closeout (17:48 to 17:50 UTC). Times are UTC. The orchestrator ran every public step. `RELEASE_LEDGER.md` holds the full ids; `release-prep.md` holds the preparation.

## Commits

| Commit | What |
|---|---|
| `a2671224` | The fix |
| `1746d95b` | The uncounted-sighting line moves out of the pinned footer (D-02) |
| `6ff3ec51` | The security rule's `paths`, and D-04 |
| `3aaef2bf` | The retaken pictures |
| `13bab0d2` | The release preparation record |
| `bf3233c2` | The release commit, tag `v1.0.87` |
| `532ccdca` | The F-Droid recipe names the release commit |

## Checks

- **Tester:** PASS on every acceptance criterion, in two rounds. **Auditor:** PASSED WITH NOTES; its one Low finding is resolved (D-04), and one informational scanner false positive is accepted.
- **Local gates on the bumped tree:** build, eslint and the website tools' tests passed. The full vitest suite, local timing rows on, read 617 files passed and 5 skipped, 13,976 tests passed and 10 skipped, 0 failed. The backend suite read 2,085 passed.

## What the user approved

Before anything was written to a published surface:
- **Pictures:** `map.webp` and `map-dark.webp` on the website; App Store frame 1 for iPad 13-inch and iPhone Duo; F-Droid tablet frame 1. The iPhone 6.9-inch frame and the F-Droid phone frames show no changed figure and were kept.
- **One line,** for the App Store's What's New and the three F-Droid changelogs: "Map Explorer now counts species the way your life list does."
- The website changed only its version pill and footer besides the two pictures.

## The legs, in order

1. **Push and run of record.** `main` was pushed to `532ccdca` with no tag. `Pipeline` `51623621353` ran 16:20:46 to 16:42:10, green in every job on its first attempt.
2. **iOS archive.** Built 16:21:30 to 16:23:16 by the scratch files' times, just after the push. The runbook builds it before any push, so this is a deviation. It passed `--validate-app`.
3. **Tag.** `v1.0.87` on `bf3233c2`, tagged 16:42:38, after the green run. Windows Build `51627223902` and Android Build `51627223848` were both green.
4. **TestFlight.** Build 1.0.87.1 (`79b7cecc`) uploaded 16:47:37, `VALID`.
5. **Desktop.** `./release.sh` published release `496387794` at 17:01:46. Re-checked at the closeout: the DMG passes `codesign`, `stapler` and `spctl`; the Windows installer equals its CI artifact; `latest.json` reads 1.0.87 for all three platforms, with signatures equal to the `.sig` assets.
6. **Android.** The APK was signed with the unchanged signer, checked on the `sr-api36-phone` emulator and attached at 17:06:20. The check is Partial by the standing decision: it read Species 149 and Sterling Forest SP 116, and with no network it drew no map tiles, pins or popups.
7. **iPhone check, by the user.** The app launches. The Map Explorer steps were requested and no result for them was reported. The user was offered a rollup into 1.0.88 and passed the build for submission instead.
8. **App Store.** Record `7079f1f5` created 17:30:20; listing 21 of 21 fields and screenshots 21 of 21 frames read back ALL MATCH; submitted 17:46:15 as `e9f6ccb5`, `WAITING_FOR_REVIEW`.
9. **Website.** Deployed by run `51623621363`; the live pill, label and footer read 1.0.87, and both retaken pictures match the committed files.
10. **F-Droid,** read 17:48: 1.0.87 is included and this tag not yet built. Nothing was sent to fdroiddata.

## Beside another session

The 1.0.88 run worked in its own worktree throughout. The two sessions exchanged notices before each emulator, compile, archive and `release.sh`, and that session held its pushes to `main` until this run's last records push. It also wrote the two age-rating answers (`sharedLocation` and `datingAndRelationships`, both No, answered by the user there) on the editable app info at about 17:45, before this submission, which carries them. This run wrote neither.

## Still open

App Review of 1.0.87, the privacy label (no API reads it, and nobody looked), and F-Droid's pickup. These and the run's follow-ups are in `ROADMAP.md`.
