# The 1.0.88 ship, as run

By The Chronicler, 2026-12-24, from the run's own records; nothing was read again from GitHub, Apple or F-Droid for this file. Times are UTC. The orchestrator ran every public step. `RELEASE_LEDGER.md` holds the full ids and hashes; `deploy-plan.md` holds the preparation and the step-by-step execution notes.

**The App Store leg is submitted (added by the orchestrator after this file was written).** On the user's direction, 1.0.87's record was withdrawn while it waited for review, renamed to 1.0.88 on build 1.0.88.1 and resubmitted at 2026-12-24 23:52 UTC (submission `017b9b3b`), so 1.0.87 rolls up into 1.0.88. It reads `WAITING_FOR_REVIEW`.

## Commits

| Commit | What |
|---|---|
| `00728da4` | Rows without a real date no longer freeze Species Detail |
| `ca221893` | A tab opens at its top |
| `ffee4664` | Six npm advisories cleared |
| `024c28f6` | Privacy manifests for the app and the widget extension |
| `4e6bdde4` | The Tauri stack moves to 2.13; redirects held to the fetch permit |
| `43ec9964` | The vendored tao is dropped |
| `223e1536` | Rule text that named the vendored tao and the `swift` shim |
| `0c9221ea` | A tab left mid-glide leaves the next one at its top |
| `27e7239f` | Merge of 1.0.87 |
| `2bbc32b0` | The release commit, tag `v1.0.88` |
| `baea6ce9` | The F-Droid recipe names the release commit |

## Checks

- **Tester:** PASSED after one fix round, and again on the tree with 1.0.87 merged in. The Android, Mac app, iOS and updater rows are Partial.
- **Auditor:** PASSED WITH NOTES. S-1, owed before the tag, was discharged on the emulator (D-20). S-2 to S-9 are Low or informational; the ones still open are in `ROADMAP.md`.

## What the user approved or answered

- The ship, the What's New sentence (also the three F-Droid changelogs), and the website's version stamp.
- No to both new age rating questions.

## The legs, in order

1. **iOS archive.** Built at `baea6ce9` before the push, the first with no `swift` shim. It passed `--validate-app`.
2. **Push,** `85ade3ee`, no tag. Windows and Android, dispatched by hand on it, were both green.
3. **First run, `51638811318`: no verdict in two jobs, no check failed.** `Native` got no runner, and one shard's browser install stalled for 47 minutes until the job limit cut its check.
4. **Run of record, `51647634806`** on the records commit `f6671a25`: green in all twelve jobs, `Native` on its third attempt after two refusals for runner capacity.
5. **Tag,** 19:43, on `2bbc32b0`. Both tag builds green.
6. **Desktop.** `./release.sh` published release `496553862` at 19:57. The Mac image, the updater bundle, the Windows installer and `latest.json` were read back.
7. **TestFlight.** Build 1.0.88.1 uploaded 20:02, `VALID`.
8. **Android.** The APK, with the unchanged signer, attached 21:46. Partial, on emulator evidence, by the standing decision.
9. **User checks.** The user reported the in-place Mac update worked and the iPhone check passed, each in one sentence with no result per step.

## Still open

- **App Store:** Apple's review of 1.0.88.
- **F-Droid:** merge request 64032 for the moved Tauri CLI pin is open and waits for a maintainer.
- **Privacy label:** no API reads it, and nobody looked.

These and the run's follow-ups are in `ROADMAP.md`.
