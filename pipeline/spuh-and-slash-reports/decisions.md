# Decisions: spuh-and-slash-reports

Run decisions, numbered in the order they were made. Stages 1 to 3 ran hands-off (Studio Style); the user joins at The Designer. A call made by a builder's default is marked as such and stays redirectable until the user has seen it.

## D-01: FR-05 governs over FR-04's shape rule (2026-12-12, Stage 3, the Guide)

The Architect measured that FR-04 as first written would list 18 published hybrid and domestic names that FR-05 forbids (schema 4.2). FR-04 now returns neither for a merged-view name holding " x " and for a name the record lists as published in another category, and FR-08 has the record carry that derived exclusion list. A small correction inside the PRD's own intent, applied directly; no builder re-run.

## D-02: Two bounds on the list (2026-12-12, Stage 3, the Guide)

FR-16 said "each" name. The schema leaves a recorded name over its length bound unclassified and stops unrecognized entries at its cap, with the omitted report count said in words (schema 8.2, flag 2). Both bite only on an edited or hostile file; the alternative is a panel a file can make arbitrarily long. FR-16 states the two bounds by reference to the schema's figures.

## D-03: A pick keeps the page's own selection path (2026-12-12, Stage 3, the Guide)

FR-22 said no other switch changes. The page's selection path already turns on Show escapees when the picked name is in the escapee set; without it the picked entry would be selected and hidden (schema flag 4). FR-22 now allows exactly that.

## D-04: FR-35's one exception (2026-12-12, Stage 3, the Guide)

List and figure counts for a slash can differ where one merged-view name holds both recognized and unrecognized recorded names, an edited-file shape (schema 15, item 1). FR-35 states the exception.

## D-05: Two figures in the brief corrected by measurement (2026-12-12, Stage 3)

eBird publishes `Rufous/Allen's Hummingbird` in that order, and 45 spuh-category names hold "/" (43 in the merged-view name). The schema's measured values stand; the brief is left as written, with this entry as the correction.

## D-06: The record's one keyed taxonomy fetch (2026-12-12, Stage 3, open until Stage 5)

Generating the record takes one keyed eBird taxonomy fetch by The Engineer, and the generator stops if eBird's live taxonomy has moved off the bundled snapshot's revision (schema flag 5). Default: run it once at Stage 5. If it stops, a taxonomy refresh would join this build, and that comes back to the user as a decision before anything else is built on it.

## D-07: The design direction as first drawn (2026-12-12, Stage 4, the user)

The user looked at the first mockup and took it as drawn, with every recommended choice: the figure as its own card directly under the species' own cards, its number the size of one Sightings stat; the panel in the selector's order and the breakdown by count; the card staying as one line when a filter leaves none; `Button` rows; one mark for an unrecognized or partly unrecognized row; and the recommended wording throughout. The list covers the whole backup and the card follows the filters, as shown to the user in those words. Spuhs stay out of the per-species figure.

## D-08: Slash and spuh rows join the demo dataset (2026-12-12, Stage 4, the user)

The user chose to add a few made-up slash and spuh reports to the synthetic demo dataset so the published pictures show the feature working, reversing the PRD's default in Open Question 3. The rows sit on checklists the dataset already holds, use public taxonomy names with made-up counts, and include a slash naming a species the species-detail frames show. The cost, stated here so it is not a surprise at the ship: any published frame whose figures the new rows move is retaken too, and every retaken frame is held for the user's yes. PRD Open Question 3, NFR-12 and QA-37 carry the amendment.

## D-09: The Designer's open points, settled (2026-12-12, Stage 4, the Guide)

A breakdown link sends focus to the same detail region as a panel pick. The empty panel is the one line alone, as FR-21 says. "Not in the app's taxonomy" with the eBird sentence at the foot of the panel meets FR-19's "marked in words". The copy module carries the figure title in both title case and lowercase. The card carries no scope sentence. The three controls keep the shipped 35px height on phones; raising it would change two shipped controls and is not part of this build. An unrecognized name's position comes from the selector.

## D-10: Where the design spec and the schema differ, the spec governs (2026-12-12, Stage 4, the Guide)

The design spec's section 10 lists four places it departs from the schema's copy and panel description: a `FIGURE_TITLE` export beside `FIGURE_LABEL`; the figure total's number and noun drawn at two sizes, so the component takes the noun separately while the visible text still reads as one phrase; the empty panel as the one line alone; and a name count beside each group label through the existing `nameCountLabel`. All four are presentation and follow from D-07 and D-09. The Engineer builds to the spec on these and to the schema on everything else; the schema is left as written, with this entry as the correction.

## D-11: What testing and the security review left open, settled (2026-12-12, Stages 6 and 7, the Guide)

The user has delegated the accept-or-defer call on Low findings to the Guide; each is recorded here with its reason.

- **Security L-1 (Low), fixed in this build.** A name made of slashes drew one break element per slash, so a hostile file could multiply the panel's nodes about ninefold inside the row cap. The row now asks for slash breaks only when the name holds no more slashes than a published slash can, with a test row over the flood. What would reverse it: nothing; the alternative (accept and measure) was the weaker choice for a few lines of code.
- **Security L-2 (Low, predates this build; GitHub labels one advisory Critical).** Two advisories in packages that reach the repository only through the lint tooling; the shipped dependency set audits clean and this build did not touch the lockfile. Left to the ROADMAP's existing lockfile-only fix, a commit to `main` with no version. Shown to the user with its label.
- **The shipped phone control height is 34px.** D-09 and the design spec say 35px; the measurement in the built app, at HEAD and after, is 34px. The records were wrong, the build did not change it.
- **Six demo rows under five names**, not the five rows D-08's summary to the user said.
- **A long name can break at a hyphen inside a hyphenated word at 320px with 200% text.** Accepted: it never breaks between two letters, and the fix (non-breaking hyphens in every bird name) would change a shared component for one extreme size.
- **No entrance animation on the detail region after a pick.** The region does not remount on a selection, so the animation would play once only; the scroll to the region is the motion. Open to the user's live look.
- **Five behaviours proven only by the Tester's own probes** (no backup, loading and failed load; a replaced backup; a pick with Show all forms already on; a species whose own reports are filtered out; no storage write on open). Deferred as a follow-up to add component tests; the behaviours pass today.

## D-12: The deploy sign-off (2026-12-13, Stage 8, the user)

The user looked at the built app on their own data and said it is right to ship as built. They approved the What's New sentence as written, for the App Store and the three F-Droid changelog files, with the website's version stamp. They chose to publish all sixteen retaken pictures and the demo download with its six made-up rows, knowing that Map Explorer's Species tile counts every name in view, slashes and spuhs included, so the retaken map pictures read 154 where the life list reads 149. That count is shipped behavior this build did not change; it is logged as a follow-up (the tile should leave out names that are not countable species), and the map pictures are retaken again when it ships. They confirmed the ship of 1.0.86 to every platform, with the App Store leg on a record of its own after their iPhone check, because 1.0.85 was approved and is live.

What would reverse the picture choice: nothing before the ship; the alternatives offered were holding the three map frames and F-Droid tablet frame 1 back, or fixing the count first at the cost of a few hours.
