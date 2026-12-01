# Held copy: 1.0.80 (the tree's readable Expand all), approved by the user (D-101)

`pipeline/family-tree-unseen-branches/bump-1.0.80.sh` reads the quoted line after each `Text:` marker below and refuses to write when it disagrees with the held guard's literal or with the facts stated here. Both texts are the user's own picks (decisions.md D-101, as corrected the same day); nothing else published changes in 1.0.80 beyond the version pill, its aria-label and the footer.

## 1. The F-Droid changelog (group `whatsnew`)

Text:

> The Family Tree can now show the rest of eBird's classification around your birds, grayed.

- 90 characters, under the 500 F-Droid allows; ASCII only; no em dash.
- Each F-Droid file holds the text and one newline (91 bytes); SHA-256 of each file's exact bytes: `9efde4d7f6d5da98cbe706eb0ce600ec9df83da7ca28df584353e455f09dc567`.
- The files are `fastlane/metadata/android/en-US/changelogs/10000801.txt`, `10000802.txt` and `10000804.txt` (1.0.80, version code 1000080), with none under the unsplit `1000080.txt`. `held-1.0.80/whats-new-fdroid.txt` holds the same bytes, and the guard `held-1.0.80/familyTreeRestOfTreeWhatsNew1080PublishedClaims.test.ts` installs with them.
- The sentence is 1.0.79's, chosen again by the user ("Feature sentence", D-101 corrected): F-Droid publishes 1.0.77 and has built neither 1.0.78 nor 1.0.79, and its bot takes only the newest tag, so 1.0.79 is most likely superseded there and F-Droid users meet 1.0.80's text alone. The fix sentence approved first ("Expand all in the Family Tree's tree now opens at a readable size.") is not used anywhere published.

## 2. The App Store What's New approved for 1.0.80 (never written by the script)

Not written to App Store Connect for 1.0.80: by the user's direction (decisions.md D-106), 1.0.80 gets no App Store record and rolls up, with 1.0.79, into 1.0.81; the sentence stays here as the record of what the user approved for this feature.

Text for the App Store:

> The Family Tree can now show the rest of eBird's classification around your birds, grayed.

- 90 characters, the sentence approved for 1.0.79 unchanged ("Feature only", D-101), because App Store users were to go from 1.0.78 straight to 1.0.80 with 1.0.79 rolled up into it (D-101; D-106 moved both into 1.0.81). It is the same sentence the three F-Droid files carry.
