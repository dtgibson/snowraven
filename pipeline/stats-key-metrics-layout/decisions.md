# Decisions: stats-key-metrics-layout (Fix lane, SnowRaven 1.0.85)

The builders recorded their own calls in their own artifacts: the bug brief, the QA and security reports (kept local by `pipeline/.gitignore`), and `deployment.md`, whose Phase D is the ship as run. This file records what was decided at the deploy sign-off and during the ship, then the closing record. D-1 and D-2 amend the bug brief's blast radius, and the brief carries a short note pointing here.

## The deploy sign-off and the ship (2026-12-12)

- **D-1. The user's sign-off answers.** Ship 1.0.85 on every platform. What's New sentence A, the same sentence in the App Store field and the three F-Droid changelogs: "The stat tiles on Statistics now fill their boxes at every window size." Replace all five pictures that draw the changed strips: App Store iPad 13-inch frame 2, App Store iPhone Duo frame 2, the website's `statistics.webp` and `statistics-dark.webp`, and F-Droid tablet picture 2 (`c7187d39`). And even out the Notable outings cards before shipping (`0dbadb9d`).
  - **This supersedes the bug brief's line 24,** which listed Notable outings among the auto-fit grids that measured clean. QA's re-check measured them going 3 + 1 at 768 to 1100px, and 4 + 1 with five cards, on the build before (`c7187d39`).
  - Reversal: none; a user direction.

- **D-2. Highlights & Records joined on the orchestrator's own judgment, not at the user's request** (`7d2cccdd`).
  - The orchestrator moved those cards onto the same strip as the same class of defect. On `c7187d39`, four cards wrapped 3 + 1 from about an 800px window to 1160px, and one to three cards sat beside empty tracks on a wide box (at 200% text a single card left 457 to 650px of empty track beside it).
  - **This supersedes the bug brief's line 23,** which listed Highlights & Records as rendering as intended and not to change.
  - **`7d2cccdd`'s commit message is wrong about who decided.** It says the change reverses the brief's line "by the user's direction at the sign-off". The user's direction covered Notable outings only (D-1); this record is the correction, since the commit is already on public `main`.
  - QA's re-check flagged it as beyond what the user asked for and against the brief's text, and as a visible change the user had not seen.
  - The user was told in chat, and it shipped in the build the user checked on their iPhone (TestFlight 1.0.85.1). They were not asked beforehand.
  - Reversal: the user asking for the old grid. The Highlights & Records strip in `BirdingStats.tsx` (`--sr-tile-min: 12.5rem`, gap 16px) goes back to `repeat(auto-fill, minmax(200px, 1fr))`, and the harness's Highlights & Records leg comes out with it.

- **D-3. Accepted: the card strips stack one per row sooner at large text.** The two card minimums are rem (11.875rem and 12.5rem), where the old grids were px.
  - At 200% text, both card sets stack one card per row at 900 and 1200px, because the box is 670 to 682px wide and two cards need 770 or 816px. Three Highlights & Records cards go 2 + 1 at 1440px.
  - Nothing is clipped and no ink falls outside a card. The old four-across at 1440px had squeezed a place name to an ellipsis and broken a label over two lines.
  - The Tester judged it acceptable.
  - Reversal: a report that the stack reads worse. The levers are the two minimums, or a px term beside the rem, re-measured in the harness at 200%.

- **D-4. Known limit, deferred to the next release: Key metrics on a narrow phone in portrait.**
  - **Evidence:** the Deployer's emulator check of the signed APK (`sr-api36-phone`, about 411 dp wide in portrait). Key metrics fits four tiles in one row, and a value with a unit (the demo data's average duration) breaks over two lines inside its tile. Before the fix, Key metrics wrapped 3 + 1 at 390px (bug brief, step 5).
  - Landscape and wider windows are unaffected: in landscape the four tiles sit across the box with the value on one line.
  - The brief's criteria hold (balanced rows, no empty cell, the last tile at the right edge). The defect is inside a tile, which no check of where tiles sit can see.
  - **The user was told before their device check,** with the recommendation to follow up in the next release, and then reported that the TestFlight build looks good.
  - **The fix and its place:** raise Key metrics' `--sr-tile-min` in `frontend/src/components/BirdingStats.tsx` (the strip near line 1734) from 5rem to about 6rem, so narrow phones go 2 + 2, and re-measure in `website/tools/verify/verify-stats-tile-strips.mjs` and on the emulator. Tracked in ROADMAP.

- **D-5. Process deviation, decided by the orchestrator: `main` was pushed while the iOS archive was still building.**
  - The release skill builds and validates the archive from the release commit before any push.
  - Here the archive was built from `85513f16`, the recipe commit already on `main`, whose tree differs from the release commit `70e869aa` only in the F-Droid recipe's three `commit:` lines.
  - It was safe because the release commit already stamped both plists 1.0.85 (1.0.85.1), so no stamp commit had to follow the push. The archive validated clean before the upload.
  - It would not have been safe if the archive had needed a plist stamp the release commit lacked. That commit would then have come after the push and before the tag, and the tag would have named a commit the archive was not built from.
  - The runbook's order stands. This is a recorded deviation, not a new rule.

- **D-6. The composed-frame checksum record is right for the two retaken frames and stale for most of the rest.** `pipeline/app-store-listing-polish/asc/composed-frames-checksums.txt` (and its `.json` twin) says it holds the md5, sha256 and size of the 21 composed frames as committed.
  - `c7187d39` rewrote the iPad 13-inch and iPhone Duo frame 2 rows for the retaken frames, and both now match their committed files.
  - The Chronicler compared every row with its committed file by md5 and size. **Before this run, 15 of the 21 rows did not match. After it, 13 of 21 still do not:** iPhone 6.9-inch frame 6, and frames 1 and 3 to 7 of both the iPad 13-inch and iPhone Duo sets. Each of those 13 frames was last changed by the Family Tree retake (`c558fa1f`, 2026-11-22), which did not update the record.
  - The record was described during the ship as matching the committed files. That holds for the two rows this run rewrote and for no others.
  - No script reads the record. `asc-screens.mjs readback` compares Apple's copies with the committed frames themselves, and it read ALL MATCH, so the store holds the committed pictures. The stale rows are a documentation fault, not a store fault.
  - Regenerating the record from the committed frames is a ROADMAP follow-up.

- **D-7. Apple processed each screenshot set in under a minute.** The iPad 13-inch set (legacy route) and the iPhone Duo set (new library images), seven frames each, were each replaced whole between 20:12 and 20:13 PST. At 1.0.61 Apple took three to six minutes a frame. One sentence went into the release skill's timing line.

- **D-8. Age rating.** `datingAndRelationships` and `sharedLocation` are unanswered on the new editable declaration, as on the declaration Apple approved for 1.0.84. Nothing was written, and Apple accepted the submission without them.

- **D-9. The privacy nutrition label was not looked at.** No API reads it, and nobody looked at it in the App Store Connect UI during this ship. The expectation is unchanged: this release changes layout only and adds no request and no stored data.

## Stage 6, The Chronicler: the closing record (2026-12-12)

- **D-10. What was recorded, and where.**
  - `DECISIONS.md`: a v1.0.85 entry at the top covering the bug, its cause, the fix, D-1 to D-9, three lessons, the flags weighed and the decisions touched.
  - `RELEASE_LEDGER.md`: the three 1.0.85 entries (App Store, Android, desktop). The F-Droid states were read again at 2026-12-13 04:18 UTC (2026-12-12 20:18 PST).
  - `ROADMAP.md`: the Shipped section; the open-after-ship item rewritten for 1.0.85; a new item for this run's follow-ups; the age-rating clause brought up to 1.0.85.
  - `PRODUCT_CONTEXT.md`: the Statistics mobile-layout line, which still named the Key metrics auto-fill grid.
  - `pipeline/design-system.md`: one pattern, the fixed handful of tiles or cards that fills its box.
  - `.claude/rules/security.md`: one sentence on the committed backup cross-check.
  - `.claude/skills/snowraven-release/SKILL.md`: one sentence on this ship's screenshot processing time.
  - `bug-brief.md`: an amendment note pointing at D-1 and D-2.
  - **No CLAUDE.md change.** `.claude/rules/ui.md` already carries the `.sr-tile-strip` rule from `810dfba0`, and it already names the card strips and their real gap, so nothing was added there either.

- **D-11. Convention flags weighed.**
  - **Promoted:** the security review's flag to keep the backup cross-check as a committed script that takes the backup path as an argument. It is committed at `pipeline/stats-key-metrics-layout/backup-crosscheck.pl` (`35627cc6`), and `security.md` now says a review reuses it rather than writing the detectors again. Moving it under `scripts/` with a test is a ROADMAP follow-up.
  - **Not promoted:** QA's flag that an audit row in a source comment states a property, not a count. `.claude/rules/docs-and-website.md`'s publish-the-property rule already says it applies to comments and test-file prose, so the flag adds no rule. Its one instance, the `:has()` row in `frontend/src/lib/webviewFloor.ts`, is a ROADMAP follow-up.

- **D-12. Follow-ups.** ROADMAP's "Open from stats-key-metrics-layout" item holds them all. The age-rating pair was already tracked under recorded-names-in-splits-and-lumps and is only brought up to date there. A line in one of the earliest CHANGELOG.md entries (May 2026) matches a detector of the backup cross-check. It predates this run, the record does not repeat what matched, and whether it is the user's data is open.
