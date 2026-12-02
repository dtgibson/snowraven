# Held copy: 1.0.83 (the always-readable tree), approved by the user (D-114)

`pipeline/family-tree-unseen-branches/bump-1.0.83.sh` reads the quoted line after each `Text:` marker below and refuses to write when it disagrees with the held guard's literal or with the facts stated here. Both texts are the user's own picks at the deploy sign-off ("Approve both (Recommended)", decisions.md D-114); nothing else published changes in 1.0.83 beyond the version pill, its aria-label and the footer.

## 1. The F-Droid changelog (group `whatsnew`)

Text:

> The Family Tree's tree now stays readable at every zoom.

- 56 characters, under the 500 F-Droid allows; ASCII only (the apostrophe is U+0027); no em dash.
- Each F-Droid file holds the text and one newline (57 bytes); SHA-256 of each file's exact bytes: `2dbbf4901dc3595a34faa30c4a7ccd781015d934371a75c4846e3068d61abea0`.
- The files are `fastlane/metadata/android/en-US/changelogs/10000831.txt`, `10000832.txt` and `10000834.txt` (1.0.83, version code 1000083), with none under the unsplit `1000083.txt`. `held-1.0.83/whats-new-fdroid.txt` holds the same bytes, and the guard `held-1.0.83/familyTreeReadableWhatsNew1083PublishedClaims.test.ts` installs with them.

## 2. The App Store What's New for 1.0.83 (written into App Store Connect at the submission, after the user's iPhone check; never by the script)

Text for the App Store:

> The Family Tree can now show the rest of eBird's classification around your birds, grayed.

- 90 characters (91 bytes with a newline, SHA-256 `9efde4d7f6d5da98cbe706eb0ce600ec9df83da7ca28df584353e455f09dc567`), the feature sentence approved before (D-101, held for 1.0.80 at D-106), chosen again at D-114. On the App Store 1.0.83 carries 1.0.79, 1.0.80, 1.0.81 (no train) and 1.0.82, so iPhone and iPad users go from 1.0.78 to 1.0.83 and this is the sentence they meet.
