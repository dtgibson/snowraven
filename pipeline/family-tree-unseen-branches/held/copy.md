# Held copy: Show the rest of the tree

Nothing here is written to a published surface until the user has read the exact text and said yes (FR-40; CLAUDE.md, "Published copy needs the user's approval first"). The published sentences that stand today describe the default, with the option off, and stay true, so none is required to change.

## 1. README and website: one proposed sentence for the tab's section

Today, in `README.md` under `### Family Tree` and in `website/index.html` in the Family Tree article's `<p>`:

> Your life list arranged by eBird's classification, every order and family you have recorded with how much of each you have seen, as a table and as a tree you can zoom.

Proposed, appended as the section's second sentence on both surfaces, same words:

> It can also show the rest of eBird's classification around your birds, grayed, so you can see what each family holds.

If the user prefers to leave the section at one sentence, the answer is "no change proposed" and nothing is written.

## 2. What's New (App Store, and the three per-processor F-Droid changelog files)

> The Family Tree can now show the rest of eBird's classification around your birds, grayed.

The F-Droid files are `fastlane/metadata/android/en-US/changelogs/<10 * versionCode + 1, 2, 4>.txt` for the version this ships in, with the same text in all three. The version is not bumped in this run (another session is shipping 1.0.78 from `main`), so the file names are set at ship.

## 3. Guard rows that go with an approved sentence

They go in a new file that the run does not otherwise edit, `frontend/src/lib/familyTreeRestOfTreePublishedClaims.test.ts`, and land only with the approved text: for each surface that took the sentence, the section's own passage (README `### Family Tree` to the next `###`; the website article's `<p>` with tags stripped) contains it exactly once, the two surfaces carry the same words, and neither contains U+2014. For What's New, the three changelog files are byte-identical and hold the approved sentence. The tab's own Help rows already sit in `familyTreePublishedClaims.test.ts` and do not wait on this.

## 4. Pictures

No published picture is changed by this build. The option's switch now sits in the Family Tree view bar, so a committed picture that shows that bar is out of date by one control. Checked by file name on 2026-11-28: the website's `website/assets/shots/family-tree.webp` is the one published picture of the tab; the App Store sets (`appstore/screenshots/ipad-13`, `iphone-6.9`) hold no Family Tree frame; the F-Droid phone and tablet sets are numbered, so whether one shows the tab is read image by image at ship. FR-42: each is retaken before the tag with the option off, from synthetic demo data only, decided image by image against the committed one, and shown to the user per device. That retake is a ship-stage step and is not done here.
