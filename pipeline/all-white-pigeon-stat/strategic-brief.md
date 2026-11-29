# Strategic Brief: All-White Pigeon Stat

Written 2026-11-28 by The Strategist, hands-off under Studio Style auto-advance: no question was put to the user, and every call below is a builder's default with its reversal in `decisions.md` (D-01 to D-12). The user joins at the design review.

## What We're Building
A small, playful figure: how many of the birder's Rock Pigeon reports carry a species comment describing an all-white bird. It shows on the Statistics tab and, as a special figure, on the Rock Pigeon view in Species Detail. Pressing the number opens a view of the matching reports, each with its comment and a link to its checklist, and a small animation of a white pigeon in a sunburst goes with it.

## Why Now
The user asked for it, and it is cheap: the species comments are already parsed, the app already has a place for figures that exist for the fun of it (Frivolous Lists, at the foot of Statistics, since v0.5.36), and Named Birds already treats species comments as data. There is no strategic urgency and the brief does not pretend to one. The case is that a birder's comments hold small stories eBird cannot count back to them, and this one costs no new tab, no new request and no stored data.

## The User Problem
A birder who notes the odd all-white pigeon in a flock has no way to ask "how many times have I written that down, and where?" eBird does not search your own species comments, and the app's two comment lists (Species Detail's, and Species Comments on the Checklists tab) filter by one typed phrase, while people describe the same bird several ways. The user's own backup shows it: the three phrases the request names, taken literally, find half of the reports a reader would count.

## What the backup establishes
Measured read-only on 2026-11-28 over the user's stored eBird backup (repo-root `data/ebird-backup.csv`, gitignored): 21,856 rows on 3,300 checklists, dated 2024-02-22 to 2026-07-11.

- **The species.** 917 rows are *Columba livia*, one per checklist: 915 named `Rock Pigeon (Feral Pigeon)` (scientific name `Columba livia (Feral Pigeon)`) and 2 named `Rock Pigeon` (`Columba livia`). No row is the wild-type form.
- **The column.** eBird's export calls the species comment `Observation Details`. The app's parser reads that header, or `species comments`, into one field, and the app calls it a species comment everywhere a user sees it.
- **How many have a comment.** 57 of the 917 pigeon rows have a species comment (2,036 of all 21,856 rows do). The longest pigeon comment is 365 characters; the longest on any species is 670.
- **How many mention white.** 14 of the 917 mention "white", "albino" or "leucistic" at all. Read by eye, **10 describe an all-white bird and 4 do not.** The ten run from April 2025 to June 2026.

| Phrasing in the species comment | Pigeon rows (of 917) | Counts? |
|---|---|---|
| "all-white", hyphenated | 5 | yes |
| "all white", with a space | 3 | yes |
| "completely white" | 1 | yes |
| "white pigeons" with nothing before it | 1 | yes (D-04) |
| "albino" | 2, both already counted above, both written "albino?" | yes |
| "totally white", "pure white", "entirely white", "fully white", "solid white", "white dove" | 0 each | yes, for other birders |
| "leucistic" | 0 | not by itself (D-05) |
| "mostly-white" | 2 | no |
| white named with a dark pattern (paraphrased, not quoted) | 1 | no |
| a mostly brown bird with scattered white feathers (paraphrased, not quoted) | 1 | no |

- **What the literal request would find.** "all-white", "albino" and "totally white" as exact phrases match 5 of the 10. Allowing a space for the hyphen brings it to 8, "completely white" to 9, and the bare "white pigeons" to 10.
- **What a loose match would wrongly catch.** Any "white" catches all 14, so 4 wrong of 14. "All" followed later by "white" catches the mostly brown bird with scattered white feathers. "White" plus a bird word, without looking at what comes before, would still catch a "mostly white pigeon".
- **What the number is a count of.** The Count column is the flock, not the white bird: the matching rows carry flock counts, and a comment that numbers its white birds sits on a row counted well above that number. One comment wonders whether it is the same bird as an earlier report. So the figure can honestly be a number of reports and nothing else.
- **Checklist comments add nothing here.** None of the 917 pigeon checklists has a checklist comment about a white pigeon; one mentions a swift with "White" in its name, which is the kind of row a wider scan would have to argue away.
- **Other species.** 10 rows on 7 other species use the same phrasing, several of them birds that are white anyway (an egret, a pelican, domestic geese and ducks). The phrase means something different per species, which is why this stays one species.

## Success Criteria
- A birder whose backup holds Rock Pigeon reports with an all-white bird described in the species comment sees the figure on the Statistics tab and on the Rock Pigeon view in Species Detail, and with that page's filters at their defaults the two agree.
- On the user's own backup as measured above, the figure is 10, the view lists those ten reports, and none of the four near-misses is among them.
- Pressing the number opens a view listing every counted report with its date, its full species comment and a working link to its eBird checklist. The number of entries always equals the figure that was pressed.
- The wording says what is counted: reports whose comment describes an all-white pigeon. It never claims a number of birds, of individuals, or of all-white pigeons seen.
- A birder with no matching comment is never told "0 all-white pigeons" as a finding, and never sees the animation celebrate nothing.
- The animation is small and brief, reads as a white pigeon in both themes, holds still for anyone who has asked their device for reduced motion, and takes nothing away from a keyboard or screen-reader user, who gets the figure and the list as text.
- No request leaves the device for any of it, and nothing new is stored.
- A comment a birder writes tomorrow in a phrasing the brief lists ("pure white", "totally white", "entirely white") counts after their next backup upload, with no setting to touch.

## Scope
- **One matching rule, for one species,** as a pure function over the parsed backup: a Rock Pigeon report counts when its species comment describes the bird as wholly white. The rule's product definition is under Key Decisions; the exact pattern is the Planner's and the Architect's.
- **The figure on the Statistics tab.** All-time, over the whole backup.
- **The figure on the Rock Pigeon view in Species Detail,** shown only for that species, counting the reports that page is currently showing.
- **A view opened from the number,** from either surface, listing the counted reports: date, the species comment in full, and the checklist link, in the shape the app's existing species-comment entries use. It is not a tab.
- **The animation:** a white pigeon with a sunburst around it, small, in-app drawn.
- `docs/HELP.md` updated in the same change, in the Statistics and Species Detail sections, saying what counts and that it reads English phrasing.

## Out of Scope
- **A fifteenth tab.** The ROADMAP records that one more tab would take about 83% of the reference phone's height in the More sheet (77% at fourteen), a design question to answer before any tab is added. This feature does not raise it.
- **A general "comment stats" framework, or a slot for special figures on every species page.** One rule, one species. If a second such figure is ever asked for, the shared part is extracted then, from two real cases (D-11).
- All-white, albino or leucistic birds of other species; other plumage oddities (pied, mostly white, leucistic) as their own counts.
- Counting birds or individuals; reading a number out of the comment's prose.
- Checklist comments, media captions and the Macaulay export as sources.
- Phrasing in languages other than English; a user-editable phrase list; a way to add or remove a report from the count by hand.
- Any eBird request, new host, endpoint, stored document or cache; any reading or starting of the exotic-provenance check.
- Sharing or exporting the list; a map of the reports; a streak, badge or milestone built on the figure.
- README, website and App Store copy. Nothing is proposed in this brief (see the constraints below).

## Key Decisions
- **The figure counts reports** (D-01). One checklist row is one report, whatever its flock count and whether or not it is the same bird as last month.
- **The species is every form of *Columba livia*, identified the way the app already identifies a species, not by matching an English name** (D-02). Species Detail folds `Rock Pigeon (Feral Pigeon)` into Rock Pigeon by default, so that is the page the user means by "the feral pigeon species page"; with Show subspecies on, the form's own view carries the figure for its own reports. eBird is believed to write common names in the account's chosen name language, so a rule keyed on the US English name would silently find nothing for some birders; the Architect confirms and keys on something that does not move.
- **What counts** (D-03, D-04): the comment says the bird is wholly white. That is "all white" however it is joined (hyphen, space, line break, any letter case); "white" strengthened by a word meaning all of it (totally, completely, entirely, pure, fully, wholly, solid); "albino", with or without a question mark; and "white" directly naming the bird ("white pigeon", "white pigeons", "white dove").
- **What does not count** (D-03, D-05): the same words weakened just before them (mostly, nearly, almost, partly, not); "white" as a part or a pattern (white wing patch, white feathers, white with gray speckles); "leucistic" with no all-white phrase beside it, because birders use it for partly white birds too; and "white" anywhere else in the comment.
- **The rule has to behave for other birders' phrasing, not only this backup's.** Six of the phrasings it accepts occur zero times here. The four near-misses and the ten matches are the shapes the Planner's acceptance rows should be built on, written as fresh sentences: fixtures are not copied out of the user's backup, and no guard reads the gitignored file.
- **The list is the audit.** The rule will sometimes be wrong for someone ("white pigeon with a dark tail" counts). Every counted comment is one press away in full, which is the remedy; no hand-correction mechanism is built.
- **Species comments only** (D-06), as the user asked.
- **Zero is not a finding** (D-07). With nothing matching, the Rock Pigeon view shows nothing about it. Whether Statistics stays silent or carries a quiet line saying how the figure is earned is the Designer's; either way no "0" is stated as a result and the animation does not play.
- **Statistics shows the all-time figure, untouched by that tab's switches; the species page's figure follows that page's filters** (D-09). Every other figure on the Rock Pigeon view follows Show subspecies and the county and date filters, so one that ignored them would mislead by sitting beside them.
- **Computed when read, from the stored backup, and never stored** (D-10). Nothing joins `clearDerived.ts`, and the figure follows the files epoch like everything else derived from the backup.
- **The network requirement, in its durable form:** no third-party request, no new endpoint or host, no request moved between components. The checklist links open eBird in the browser on the user's own press, as they do everywhere else. `PRIVACY_POLICY.md` should not need to change.

## Open for the Designer
The user reviews the design; these are the Designer's to settle and the user's to approve.
- **Where the figure sits on Statistics.** The Frivolous Lists section is the natural home (it exists "just for the fun of it" and already uses bird names and checklist links), but it is a collection of check-off lists and this is a single number. The Designer decides whether it joins that section, sits beside it, or goes elsewhere.
- **Where and how it sits on the Rock Pigeon view,** given no species page has carried a one-species figure before.
- **The view's surface** (a dialog, a sheet, an in-page expansion). Worth weighing first: Species Detail already lists a species' comments with dates and checklist links, so the cheapest honest version may be that list narrowed to the counted reports, not a new surface. Whatever it is, the phone lesson from 1.0.77 holds: nothing scrolls inside a page that also scrolls.
- **The label,** inside the constraint that it says reports and describes, not birds and seen.
- **The animation's form, where it lives (beside the figure, at the head of the view, or both), when it plays, and how a white bird reads on the light theme,** where the sunburst is what gives it an edge.
- **The zero state on Statistics** (D-07), and whether the matched phrase is marked inside each comment.

## Constraints for the stages downstream
Named briefly; each is a standing rule with its own file.
- **This is a new scan over user-file text.** The Architect's schema declares it up front with its linearity argument, names the `security.md` glob the build adds for the module that holds the scan, and states the clamp's measured cost per draw and per re-draw. The sizes above (57 commented pigeon rows, a 670 character longest comment) are this backup's, not a bound: a hostile file sets its own.
- **The comment is drawn as text, never as markup;** any DOM id or ARIA reference in the list is keyed on an index, never on comment content.
- **Bird names render through `<BirdName>`, checklist links through `ChecklistLink`** (which gates on the submission id's shape), location names by the app's existing hotspot-link rule if they are shown, and the pressable number through the native `Button` primitive with a name that says what it opens.
- **Accessibility is WCAG 2.1 AA at 320 px and 200% text.** The animation is decorative and hidden from assistive technology, stops for `prefers-reduced-motion`, does not loop past five seconds without a way to stop it, and never flashes. Colors come from `var(--sr-*)` tokens in both themes. Tabs stay mounted while hidden, so "plays when it appears" needs a definition tied to the tab showing.
- **Off the entry chunk,** with no animation library fetched from anywhere and no asset from another host.
- **If the figure rides the Statistics worker bundle,** absence is expressed inside its object, never as a `null` member.
- **The figure does not consult exotic provenance** and its module stays off both sides of that import graph.
- **A visible surface gets a live look at the built app before the deploy gate,** and what that finds goes back to the Designer.
- **Shipping:** a patch version to every platform, by the release skill. In-app text and `docs/HELP.md` need no stop. README, website, App Store listing and What's New are published copy: this feature may propose at most one sentence for its tab's section, held for the user's explicit yes, and nothing is proposed now. If the figure lands on a surface a published screenshot draws, that picture is retaken before the tag.

## Alignment with the product brief
Aligned. It is the same birder, their own backup, a question eBird does not answer, computed on the device, with nothing sent anywhere and nothing new kept. One thing to keep in view, not a tension: the figure is shaped by one birder's habit of noting white pigeons, and most other birders will have none. That is acceptable for a personal project shared as a public good only because the figure is silent at zero and honest about counting comments. Those two properties are what keep a private joke from becoming a wrong number on someone else's Statistics tab.
