# Held copy: Show the rest of the tree (ships as 1.0.79)

Nothing here is written to a published surface until the user has read the exact text and said yes (FR-40; CLAUDE.md, "Published copy needs the user's approval first"). The published sentences that stand today describe the default, with the option off, and stay true, so none is required to change.

`pipeline/family-tree-unseen-branches/bump-1.0.79.sh` reads the quoted lines below (a line starting `> ` after each `Before:`, `After:` or `Text:` marker) and refuses to write when they disagree with the held guard files or with the facts stated here. Change a sentence at the gate by editing it here, then the matching literal in the held guard file, then the stated facts; the script's `check` says which disagree.

## 1. README and website: one proposed sentence for the tab's section (group `sentence`, offered)

Before, in `README.md` under `### Family Tree` and in `website/index.html` in the Family Tree article's `<p>` (same words on both):

> Your life list arranged by eBird's classification, every order and family you have recorded with how much of each you have seen, as a table and as a tree you can zoom.

After: that sentence unchanged, then this one appended as the section's second sentence on both surfaces, same words:

> It can also show the rest of eBird's classification around your birds, grayed, so you can see what each family holds.

If the user prefers to leave the section at one sentence, the group is not applied and nothing is written. The App Store listing's Family Tree bullet is not changed either way.

## 2. What's New (group `whatsnew`): the App Store, and the three per-processor F-Droid changelog files

Text:

> The Family Tree can now show the rest of eBird's classification around your birds, grayed.

- 90 characters, under the 500 F-Droid allows; ASCII only; no em dash.
- Each F-Droid file holds the text and one newline (91 bytes); SHA-256 of each file's exact bytes: `9efde4d7f6d5da98cbe706eb0ce600ec9df83da7ca28df584353e455f09dc567`.
- The files are `fastlane/metadata/android/en-US/changelogs/10000791.txt`, `10000792.txt` and `10000794.txt` (1.0.79, version code 1000079), with none under the unsplit `1000079.txt`. `held/whats-new.txt` holds the same bytes.
- The App Store What's New is the same 90 characters, without the newline.

## 3. Guard rows that go with an approved text

Each group's rows are in files the run does not otherwise edit, held under `held/` and installed by the script with their group:

- `sentence`: the exact text each surface holds before and after is `held/published-copy.md` (fenced blocks in the 1.0.76 run's format), which the script applies. `held/familyTreeRestOfTreePublishedClaims.test.ts`, installed in `frontend/src/lib/`: for each surface, the section's own passage (README `### Family Tree` to the next heading; the website article's `<p>` with tags stripped) is exactly the shipped sentence followed by the new one, the two surfaces carry the same words, and neither holds U+2014. Two existing guards are replaced by held revisions (the script refuses unless each live file is HEAD's blob): `familyTreeSurfacesPublishedClaims.test.ts` (blob `706e134617a0a7eda8bcd5d351e076a0ef76a4b5`), whose README and website rows pinned the passage to exactly one sentence and now pin its first sentence, the listing row still pinning the bullet to it, and whose applied-state row reads its 1.0.76 AFTER blocks with the 1.0.79 pair made; and `hotspotReportsSurfacesPublishedClaims.test.ts` (blob `96572b6b2f40493558d7e3ca2c57648e9b3f1004`), whose `SUPERSEDED` list gains the 1.0.79 pair after the 1.0.76 entries and whose check of each entry reads the AFTER blocks with the entries before it made and the published file with the entries after it made. Both read `held/published-copy.md`, so the record of what 1.0.71 and 1.0.76 wrote stays as it was. Without those two revisions the bumped suite has two red rows (found by the scratch proof of this group).
- `whatsnew`: `held/familyTreeRestOfTreeWhatsNewPublishedClaims.test.ts`, installed in `frontend/src/lib/`. The three 1.0.79 files are byte-identical and hold the approved text and one newline; the version code is pinned to 1.0.79's (`.claude/rules/docs-and-website.md`, v1.0.64), so a later bump does not turn it red.

## 4. Pictures (group `picture`, offered)

The option's switch now sits in the Family Tree view bar, so `website/assets/shots/family-tree.webp` (the one published picture of the tab) is out of date by one control. `held/family-tree.webp` is its retake with the option off, from the synthetic demo data, through `website/tools/capture.mjs` at the viewport it states; the script copies it over the published file only on a yes.

Read image by image at the 1.0.79 prep: no F-Droid phone or tablet frame draws the Family Tree tab, so none is retaken (the tablet frames' side menu lists Family Tree as a menu item, which this build does not change), and the App Store sets hold no Family Tree frame.
