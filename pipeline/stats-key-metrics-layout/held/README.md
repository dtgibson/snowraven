# stats-key-metrics-layout: held copy for 1.0.85

Nothing in this folder is applied to the branch. Its one item is published copy, the 1.0.85 What's
New, and it waits for the user to read the exact sentence and say yes (CLAUDE.md, published copy).
Paths are relative to the repository root.

| Item | What | Where it goes | Held files |
|---|---|---|---|
| W1 | The App Store What's New for 1.0.85, one sentence | App Store Connect only, written at the submission after the user's iPhone check; no repository file | `whats-new/proposed.txt` (A, proposed; B, shorter) |
| W2 | The same sentence as the three F-Droid changelog files, with their guard | new `fastlane/metadata/android/en-US/changelogs/10000851.txt`, `10000852.txt`, `10000854.txt`, and new `frontend/src/lib/statsTilesWhatsNew1085PublishedClaims.test.ts` | `fdroid-changelogs-A.patch` or `fdroid-changelogs-B.patch`, both made by `write_fdroid_changelogs.py` |

W2 is applied in the release commit, beside the bump, and only after the yes. Either:

    git apply pipeline/stats-key-metrics-layout/held/fdroid-changelogs-A.patch    # or -B

or, for A, B or a sentence the user rewrites (taken word for word):

    python3 -I pipeline/stats-key-metrics-layout/held/write_fdroid_changelogs.py . A
    python3 -I pipeline/stats-key-metrics-layout/held/write_fdroid_changelogs.py . "The user's own sentence."

The script checks everything before it writes: version code 1000085 in `src-tauri/tauri.conf.json`
(so the bump goes first), one sentence of printable ASCII ending in a period, no em dash, at most 499
characters, nothing under the unsplit code, and no target file holding other text. A tree that
already has the set is reported and left alone. Its refusals were each tried in a scratch folder: an
unbumped tree, two sentences, an em dash, a missing period, and a second sentence over an applied one.

Why the guard is a new file: a held item's guard rows live in a file the run does not otherwise edit,
so the text, its three files and its rows land as one unit (`.claude/rules/docs-and-website.md`). It
pins version code 1000085 and the sentence as a literal, never "the current version".
`fastlaneMetadata.test.ts` is red on the bumped tree until W2 is applied: that is its job, and it is
why the bump and W2 go in one commit.

## What this fix does not owe

Read from the files on 2026-12-12: `README.md`, `website/index.html` (beyond the version pill, its
`aria-label` and the footer line, which the bump moves), `website/privacy.html`, `PRIVACY_POLICY.md`,
`appstore/LISTING.md`, `appstore/REVIEW_NOTES.md` and the F-Droid `full_description.txt` and
`short_description.txt` say nothing about how Statistics lays out its tiles. The listing and review
notes name "life list totals" as content, which is unchanged. `docs/HELP.md` describes what each
section counts, not its layout, so it needs no change either.

## Against which tree

Made against `e97d4958` with the uncommitted 1.0.85 bump on top. Both patches only add files, so
`git apply --check` passes for each on that tree (checked).
