# PRD: Spuh and Slash Reports
**Feature:** spuh-and-slash-reports
**Date:** 2026-12-12
**Stage:** 2, The Planner
**Source:** strategic-brief.md (approved)

Written hands-off (Studio Style auto-advance): nobody was interviewed. The user joins at The Designer (Stage 4). The brief's Key Decisions bind this document. Every call made past them is listed under Open Questions with its default, so it can be redirected at the design review. All in-app wording here is a proposal for The Designer, not final copy.

Examples use names from eBird's public taxonomy (Allen's/Rufous Hummingbird, Greater/Lesser Scaup, gull sp.) and made-up `S9` ids. Nothing in this document was read from a stored backup.

## Feature Overview

Two additions to the Species Detail tab, merged view only. A third control in the taxonomy tools row lists every slash and every spuh in the loaded eBird backup with its report count, and picking one opens it on the page. On a species' own page, a figure states how many slash reports could have been that species, broken down by slash.

## Terms

These terms are used with one meaning throughout.

- **Report.** One row of the eBird backup: one recorded name on one checklist. Not individuals, and not checklists.
- **Recorded name.** A row's Common Name exactly as exported, trailing parenthetical intact.
- **Merged-view name.** The name the species selector shows for a row while Show subspecies is off (the recorded name without its trailing parenthetical).
- **The record.** The new bundled, build-time record of eBird's slash and spuh names (section B).
- **Recognized.** A recorded name the record holds. Any other name is **unrecognized**.
- **Slash report, spuh report.** A report whose recorded name classifies as a slash or as a spuh under section A.
- **Member species.** The species a recognized slash names, taken from the record.
- **Potential report of species S.** A slash report whose slash has S as a member species.
- **In view.** Passing the page's county and date filters, by the same predicate the Sightings card uses.
- **The whole backup.** Every row, with no county or date filter and regardless of the three toolbar switches.

## User Stories

> **US-01** As a birder who enters slashes and spuhs when an identification is uncertain, I want one list of every slash and spuh I have reported with how many reports each has, so that I can see those records exist without turning on Show all forms and hunting through the selector.

> **US-02** As a birder looking at that list, I want to pick an entry and land on its own page, so that I can read its sightings, locations, map and comments in the sections the page already has.

> **US-03** As a birder looking at Allen's Hummingbird, I want to see how many of my slash reports could have been that bird and which slashes they are, so that I can read my confirmed reports against the uncertain ones.

> **US-04** As a birder with a county or date filter set, I want the potential-report figure to follow the filter as the rest of the page does, so that the figure and the species' own counts answer the same question.

> **US-05** As a birder who relies on my life-list numbers, I want a potential report never counted as a report of the species, so that no total anywhere in the app changes.

> **US-06** As a birder with an older export or a name language other than English, I want a slash or spuh the app cannot match still listed under the name I recorded, with the app saying it cannot tell which species it could be, so that nothing is hidden and nothing is guessed.

> **US-07** As a birder using a keyboard or a screen reader, on any device the app runs on, I want the new control, its list and the figure to work as the two neighboring controls do, so that I am not locked out of the feature.

## Functional Requirements

### A. Classification

> **FR-01** The app shall count in reports as defined under Terms. Every count this feature shows is a count of backup rows.

> **FR-02** The app shall classify each recorded name as a slash, a spuh, or neither. For a recognized name the class shall be eBird's own category for that name as the record holds it, never the shape of the name. Example: a recognized spuh-category name that contains "/" is a spuh, and a recognized slash-category name that contains " sp." is a slash.

> **FR-03** The app shall classify a name as a slash or a spuh only where `isNonCountableForm`, passed the recorded name, says it does not count. Where that predicate says a name counts, the name is neither, whatever the record's category for it is. No local countability test shall be added.

> **FR-04** For an unrecognized name that `isNonCountableForm` rejects, the app shall classify by the shape of the merged-view name: a spuh when it contains " sp.", otherwise a slash when it contains "/", otherwise neither. An entry classified this way is marked unrecognized (FR-19). FR-05 governs over this rule: a merged-view name that holds " x " (a hybrid's shape) is neither, and so is a name the record lists as published by eBird in a category other than slash or spuh (amended at Stage 3, decisions D-01).

> **FR-05** The app shall never list or count, under this feature, a hybrid, an intergrade, an undescribed form, a domestic type, or a subspecies-level slash inside a parenthetical that eBird counts as its parent species (`Canada Goose (moffitti/maxima)`), whether or not the name contains "/" or " sp.".

> **FR-06** The member species of a slash shall come from the record only. The app shall never derive members by splitting a recorded name at run time. An unrecognized slash has no member species.

> **FR-07** Membership shall follow these rules, each held by the record: a slash that names three or more species has each of them as a member; a slash that pairs a species with a genus-level spuh has only its named species as a member; a member given at subspecies-group level is its species; and a species is a member of a given slash at most once, so one report never adds more than one to a species' figure.

### B. The taxonomy record

> **FR-08** The build shall produce a bundled record, taken from eBird's taxonomy when the app is built, that holds for every name eBird publishes in its slash and spuh categories that name's category, and for every slash its member species. It shall also hold the published names of other categories that FR-04's shape rule would otherwise classify and the " x " test does not remove, derived by the generator, so FR-05 holds over the whole taxonomy (amended at Stage 3, decisions D-01).

> **FR-09** The record's generator shall fail closed: it writes nothing when a slash's members cannot be resolved to species and no stated treatment covers it, or when its taxonomy revision differs from the bundled taxonomy snapshot's. A committed check shall hold the record to the snapshot's revision and to an independent re-derivation over the whole record.

> **FR-10** The record shall be regenerated with the taxonomy snapshot at each taxonomy refresh, and the annual taxonomy runbook shall name that step in its ordered list.

> **FR-11** The app shall load the record on demand, apart from the app's entry bundle. While the record has not loaded, and if it fails to load, the new control and the figure shall not be drawn, no error or alert shall be raised, and every other part of the tab shall behave exactly as it does today.

### C. The control and its panel

> **FR-12** The app shall draw a third control in the taxonomy tools row on Species Detail, after "Splits/Lumps/Renames", in the ready state and the merged view only (Show subspecies off). With Show subspecies on, the control and any open panel of it are not drawn.

> **FR-13** The control shall start collapsed. Its open state is session-only component state, never persisted: it resets on relaunch and whenever the control leaves the page (Show subspecies turned on, a backup reload). Because a tab stays mounted, leaving the tab and returning does not by itself reset it, exactly as for its two neighbors.

> **FR-14** The control shall show a count on its chip equal to the number of entries its list holds. The count's unit word shall not be "species".

> **FR-15** The open panel shall render in the shared host under the row, at full width, in document order after the row. Opening or closing it shall not open or close either neighbor's panel. While closed, the panel shall not be in the document.

> **FR-16** The list shall hold one entry for each merged-view name that has at least one slash report or spuh report in the whole backup, in two labeled groups, slashes first and spuhs second. A group with no entries, and its label, shall not be drawn. Two bounds apply, each reachable only with an edited file: a recorded name longer than the schema's stated length bound is not classified, and unrecognized entries stop at the schema's stated cap, with the panel saying in words how many reports were left out (amended at Stage 3, decisions D-02).

> **FR-17** Each entry shall show its name through `<BirdName>` in its non-link form (the row is one button) and its report count. Within a group, entries shall be in the same relative order the species selector lists them with Show all forms on.

> **FR-18** An entry's report count shall be the number of slash and spuh reports under that merged-view name in the whole backup. The county and date filters and the three toolbar switches shall not change the list, any count in it, or the chip count, and the panel shall say in words that it covers the whole backup and not the current filter.

> **FR-19** An unrecognized entry shall be listed under its merged-view name, in the group FR-04 assigns, with its count, and marked in words as not held by the app's eBird taxonomy record. When the list holds at least one such entry, the panel shall state that these names add to no species' potential reports because the app does not guess which species they could be. When it holds none, neither the mark nor the statement appears.

> **FR-20** Where one merged-view name holds both slash reports and spuh reports (not reachable with names eBird publishes; reachable with an edited file), the entry shall appear once, in the slash group, with the count of both.

> **FR-21** When the backup holds no slash or spuh report, the control shall still be drawn with a zero count, and its panel shall show one line saying so with no list.

> **FR-22** Picking an entry shall close the panel and select that entry through the page's own selection path, the same one the selector uses. If Show all forms is off it shall be turned on, since every listed entry is one that switch hides. No filter shall change, and no other switch shall change except where the page's own selection path already turns one on to keep the picked entry visible (Show escapees, for a name in the escapee set; amended at Stage 3, decisions D-03). The selector shall then show the entry and the page's existing sections shall show its reports.

> **FR-23** After a pick, keyboard focus shall move to a defined target on the selected entry's page and shall never be left on the document body. Default target: the start of the entry's detail, as the page's own "open this species" path scrolls to.

> **FR-24** The row of the entry that is the page's selected entry shall carry `aria-current`.

> **FR-25** The control shall expose its expanded state and the panel it controls. Escape, pressed while the panel is open and focus is in the control or the panel, shall close the panel and return focus to the control, and shall not reach any outer Escape handler.

### D. The per-species figure

> **FR-26** The app shall show the figure on a selected entry S when all of these hold: the ready state, the merged view, the record loaded, S is a species the record matches (FR-33), and S has at least one potential report in the whole backup.

> **FR-27** The figure shall state the number of potential reports of S in view. That number shall follow the county and date filters by the same predicate as the Sightings card, and shall not be changed by Show all forms or Show escapees.

> **FR-28** The figure shall break the number down by slash: one line for each slash with at least one potential report of S in view, giving the slash's name and its own count in view, ordered by count descending and then by the selector's order. The counts on the lines shall sum to the stated number.

> **FR-29** Each slash name in the breakdown shall render through `<BirdName>` as a link that opens that slash on Species Detail through the page's own selection path, turning on Show all forms if it is off and leaving the filters as they are.

> **FR-30** The figure shall say in words that these are reports that could have been this species, that they were entered as slashes, and that they are not counted as reports of it. It shall not show a sum of the potential reports and the species' own reports, and shall not show a percentage of one against the other.

> **FR-31** When S has at least one potential report in the whole backup and none in view, the figure shall stay and say in one line that no potential slash reports match the current filter, with no number and no breakdown. This state is reachable only while a county or date filter is active.

> **FR-32** When S has no potential report in the whole backup, nothing of the figure shall be drawn: no heading, no zero, no empty line. The same holds when no species is selected, when the selected entry is itself a slash, a spuh or any other name `isNonCountableForm` rejects, and when Show subspecies is on.

> **FR-33** The figure belongs to the species. The app shall match the page's selected species to a slash's member species through the record. A species the backup holds under a name the record cannot match gets no figure and raises no error. No page is created for a member species the backup does not hold.

> **FR-34** The figure shall be drawn whenever FR-26 holds, including when the filters leave none of S's own reports in view (the state in which the Summary and Sightings cards are absent today).

### E. Agreement with existing figures

> **FR-35** With no county or date filter active, each slash's count in a species' figure shall equal that slash's count in the control's list. The one exception, reachable only with an edited file: a merged-view name that holds both recognized and unrecognized recorded names, where the list counts all of them and the figure counts only the recognized ones (amended at Stage 3, decisions D-04).

> **FR-36** Where, on one species' page, the Splits/Lumps/Renames section draws a slash under "Reports eBird could not assign" and the figure lists a slash with the identical recorded name, the two report counts shall be equal while no county or date filter is active. Neither surface is required to show a slash because the other does: the section shows only slashes tied to a covered split and the figure shows only slashes the record resolves to this species. With a filter active the two may differ, since the section covers the whole backup and already says so.

> **FR-37** No existing number shall move. The selector's "N species" figure, the Sightings card, the Subspecies and Forms breakdown and its footnote, every Splits/Lumps/Renames count, and every figure on every other tab shall read exactly as before for the same backup and settings. A potential report is never counted as a report of a species.

### F. Data states

> **FR-38** With no eBird backup loaded, the tab shall show its existing setup-required state and nothing of this feature. In the loading and load-failed states nothing of this feature is drawn.

> **FR-39** When the backup is replaced, removed or reloaded, the list, the chip count and the figure shall be worked out again from the new data, with nothing carried over from the old. The feature shall store nothing.

### G. Help, release and published pictures

> **FR-40** `docs/HELP.md` shall be updated in the same change, in the Species Detail section: a paragraph for the new control after the Splits/Lumps/Renames paragraph, and the figure in the list of what the page shows. It shall state properties and no counts: the list covers the whole backup, picking an entry turns on Show all forms, the figure counts slashes only and follows the county and date filters, a potential report counts toward no species, a three-way slash is a potential report of each of its species, and an unrecognized name is listed but assigned to no species.

> **FR-41** A committed test shall read Help's passage for this feature and fail if any FR-40 claim is deleted or contradicts the code it describes.

> **FR-42** The change shall carry a patch version bump and a `CHANGELOG.md` entry, as the full version set CLAUDE.md names. The parts of that set that are published copy (the Fastlane changelogs, the What's New line) are held for the user's approval and applied by the orchestrator.

> **FR-43** Every published picture that draws the Species Detail taxonomy tools row shall be retaken from the synthetic demo dataset before the release tag, prepared as held files and applied only after the user has seen them. As measured on 2026-12-12 by looking at each committed frame, those pictures are: `website/assets/shots/species.webp`; `05-species-detail.png` in each of the three App Store sets (`appstore/screenshots/iphone-6.9/`, `ipad-13/`, `iphone-duo/`, raw and composed); and `fastlane/metadata/android/en-US/images/tenInchScreenshots/4.png`. `phoneScreenshots/4.png` is Species Detail scrolled past the row, so it is compared against a fresh capture and kept unless it differs by more than capture variance. No other committed frame shows Species Detail. No frame is added and no caption changes.

> **FR-44** The build shall make no change to the prose of `website/`, to `README.md`, to the App Store or F-Droid listing copy, or to `PRIVACY_POLICY.md`.

## Non-Functional Requirements

> **NFR-01 Platform parity:** The feature shall behave the same on Mac, Windows, iPhone, iPad, Android, and the self-hosted web version, with no platform gate, and shall work within the Android WebView floor the app already declares.

> **NFR-02 Network:** No third-party request, no new endpoint or host, and no request moved between components. The feature reads the already-loaded backup and a bundled record, which on the self-hosted web version is a file from the user's own server like every other lazy chunk. It works with no connection and no API key.

> **NFR-03 Storage and privacy:** Nothing is stored. There is no new durable store, no row in the Clear registry, and no privacy policy sentence.

> **NFR-04 Performance:** Classification of the backup shall run once per loaded backup and be linear in its rows, including at the upload cap of about 150,000 rows. A species change shall read a prepared result. A county or date filter change shall do work bounded by the number of slash reports in the backup, not by the backup's total rows. These are held as work counts or structural assertions, not wall-clock limits. The Architect states the measured cost of each at the cap.

> **NFR-05 Bundle:** The record shall stay off the entry chunk, and the existing entry-chunk guard shall pass unchanged. The Architect states the record's shipped size.

> **NFR-06 Security:** Every new read over user-file text (the row pass, each table keyed on a recorded name) shall be declared in the schema with its linearity argument and the key-length bound it relies on, and the rule files' `paths` shall cover every module that holds one. Lookups keyed on a recorded name shall be safe for names such as `__proto__` and `constructor`. The hostile test set shall include those names, a file in which every row is its own name, and equal-length names longer than 16,383 characters. Every element id and ARIA reference shall be built from an index, never from a name. Recorded names reach the page only as escaped text through `<BirdName>`.

> **NFR-07 Accessibility:** WCAG 2.1 AA. The control, each list row and each breakdown link shall be reachable and operable by keyboard on every platform, drawn through the `Button` and `Link` primitives or `<BirdName>`. The two groups shall be told apart by text a screen reader reads, not by color or position alone. Every count shall be real text. A screen reader shall hear each fact once. Touch targets shall meet the app's phone-tier posture.

> **NFR-08 Responsive layout:** The row with three controls, the panel, and the figure shall cause no horizontal page scroll and no clipped text from 320px wide at 200% text scale upward, measured in the built app in Chromium and WebKit, in Inter and in SF. A long slash name shall wrap after its slashes rather than mid-word.

> **NFR-09 Copy:** No em dash in any user-facing string or in Help. American spelling. A count of one takes a singular noun ("1 report"), held by the house corpus sweep, so count-bearing strings live in a copy module. A section title used mid-sentence is lowercase.

> **NFR-10 Bird names:** Every bird name this feature shows renders through `<BirdName>`. Countability is asked only of `isNonCountableForm`.

> **NFR-11 Theming:** Every color is a `--sr-*` token, correct in both themes, with text contrast at AA in both.

> **NFR-12 Repository hygiene:** The repository is public. Fixtures, mockups and records for this build use names from eBird's public taxonomy with made-up `S9` ids, never rows, names-with-places, comments or ids from a stored backup. The synthetic demo dataset holds no slash or spuh today, so a mockup that needs them uses hand-written synthetic rows. (Amended at Stage 4, decision D-08: the build adds made-up slash and spuh rows to the demo dataset, under the same rule: public taxonomy names, made-up counts and `S9` ids, nothing from a stored backup.)

> **NFR-13 Verification:** A change in which names are listed is checked by a sweep over the whole record and snapshot, not by examples, with at least one case that a wrong implementation fails (a recognized spuh containing "/", a recognized slash containing " sp.", a countable parenthetical slash). The built app gets a live look before the deploy gate. Any real-engine check the build adds is rehearsed with delayed frames in both engines before it leaves QA.

## Out of Scope

From the brief, unchanged:

- Spuhs in the per-species figure. A spuh contributes to the list only.
- Counting a slash or spuh toward any species total, life list, milestone, county count or media coverage figure, on any tab.
- Hybrids, intergrades, undescribed forms and domestic types, in the list or the figure.
- Subspecies-level slashes inside a parenthetical, which eBird counts as the parent species.
- A new tab, a Statistics card, a Search entry, or any surface outside Species Detail.
- A table of individual slash and spuh reports inside the panel. The selected entry's own page is where its reports are read.
- On a slash's own page, links to the species it could be.
- Any tool for resolving a slash to a species, or any suggestion of which species it was.
- Any change to `website/` prose, `README.md`, the App Store or F-Droid listing copy, or `PRIVACY_POLICY.md`.

Added while writing this document:

- The control and the figure in the Show subspecies view.
- A page or figure for a member species the backup does not hold. The figure appears only on pages that already exist.
- Matching a renamed or retired slash name through the splits-and-lumps history. An unrecognized name is listed and assigned to no species.
- Showing a slash's member species in the list rows.
- Site marks (eBird, Birds of the World) on slash names in the figure, and any new code lookup to provide them.
- A combined "confirmed plus potential" number anywhere.
- Changing what Show all forms hides, or the existing rule that turning it off while a hidden entry is selected clears the selection.
- (Moved into scope at Stage 4, decision D-08: a small number of made-up slash and spuh rows are added to the synthetic demo dataset. See Open Question 3.)
- Reconciling the figure with Splits/Lumps/Renames beyond FR-36.

## Open Questions

Each has a default that stands if no answer arrives before Stage 5.

1. **A filter that leaves zero potential reports.** The brief left this to this document. Default (FR-31): the figure stays and says in one line that none match the current filter, so a figure that vanishes is never mistaken for "no slash could be this species" and the page does not shift as a date is typed. Alternative: hide it, as the all-white pigeon figure does.
2. **The figure when the species has no reports of its own in view.** Default (FR-34): still drawn, because a date range in which the birder entered only the slash is where the figure matters most. This rules out placing the figure only inside the Summary or Sightings card, which are absent in that state. If The Designer wants it there, FR-34 is relaxed and Help says so.
3. **Demo data in the retaken pictures.** The demo dataset holds no slash or spuh, so the retaken frames show the new control with a zero count and no figure, as "Subspecies and forms" already reads "0 species" in them. Default: leave the dataset alone. Adding rows would change every frame in every set and is its own question to the user. **Resolved at Stage 4 (decision D-08): the user chose to add rows.** A small number of made-up slash and spuh rows join the demo dataset, placed on checklists it already holds so as few other figures as possible move, with at least one slash naming a species the demo species-detail frames show, so the retaken frames draw the control with a count and the figure with a number. The Engineer measures which published frames the new rows change, and every changed frame is retaken as a held file under FR-43.
4. **Wording.** The control's label, its unit word, and the plain-language words for slash and spuh are The Designer's. Proposals: label "Slashes and spuhs" with "N names"; group labels "Slashes" and "Spuhs"; panel head "Every slash and spuh in your loaded data, with how many reports you entered under each. A slash names the species it could be. A spuh names only a group. Counts cover your whole backup, not the current filter."; empty line "Your loaded data contains no slash or spuh reports."; unrecognized mark "Not in the app's eBird taxonomy record"; figure label "Potential slash reports" with "Reports you entered as a slash that names this species. They are not counted as reports of it."; filtered line "No potential slash reports match the current filter."
5. **Order.** Default: list entries in the selector's order within each group (FR-17), the breakdown by count descending (FR-28). The Designer may choose otherwise.
6. **Fallback tie.** For an unrecognized name holding both " sp." and "/", default spuh (FR-04). It decides only which group the entry sits in, since it adds to no figure. The Architect confirms against a sweep of the record.
7. **How a recorded name is matched to the record.** Default: by the recorded common name. The Architect may also match by the export's Scientific Name where measured more reliable (the brief allows it), provided FR-35 and FR-36 still hold.
8. **Reports against the Sightings card's Checklists figure.** This feature counts rows. The Sightings card counts distinct checklists. They agree whenever a checklist holds one row under the name, which is the ordinary case, and can differ where two recorded names share one merged-view name on one checklist. Default: no reconciliation, and the figure's label says reports.
9. **Published mention.** None proposed. If the user wants one, it is one sentence in the Species Detail section, shown and approved first.

## Success Metrics

Fixtures are synthetic. "The fixture" is a small backup holding, at least: Allen's Hummingbird, Rufous Hummingbird, Allen's/Rufous Hummingbird, Greater Scaup, Greater/Lesser Scaup (with Lesser Scaup absent), gull sp., a three-way slash and a species-with-spuh slash both named from the record, a hybrid, a countable parenthetical slash, a species from a split the bundled history covers together with the slash that split left (both named from the history asset), and rows in two counties and across several dates.

| ID | What's Being Verified | Pass Condition |
|---|---|---|
| QA-01 | Report unit (FR-01) | Every count the control and figure show equals an independent row count over the fixture; none equals an individuals sum where the two differ. |
| QA-02 | Category decides (FR-02) | Over the whole record, each name's class equals eBird's category; a recognized spuh containing "/" lists as a spuh and a recognized slash containing " sp." lists as a slash. Reverting to name-shape classification turns the test red. |
| QA-03 | Countability governs (FR-03) | Over the whole record and snapshot, no name `isNonCountableForm` accepts is classified slash or spuh, and every listed entry in the fixture is rejected by it. No second countability predicate exists in source. |
| QA-04 | Fallback (FR-04) | An invented non-countable name with "/" lists as an unrecognized slash; one with " sp." as an unrecognized spuh; one with both as a spuh; one with neither is not listed. |
| QA-05 | Exclusions (FR-05) | The fixture's hybrid and its countable parenthetical slash appear in no group and no figure. A whole-record sweep finds no hybrid, intergrade, domestic or form category name listed. |
| QA-06 | Members from the record (FR-06) | The Greater/Lesser Scaup figure appears on Greater Scaup. An unrecognized slash whose text names two fixture species adds to neither species' figure. Source holds no run-time split of a recorded name on "/". |
| QA-07 | Membership rules (FR-07) | A three-way slash report adds one to each of its three species' figures; a species-with-spuh slash adds to its named species only; no report adds more than one to any species. |
| QA-08 | Record content (FR-08) | An independent re-derivation from the taxonomy source equals the record for every slash and spuh name, category and member list. |
| QA-09 | Fail closed and revision lock (FR-09) | The generator, given an unresolvable member with no stated treatment, writes nothing and exits non-zero. A record whose revision differs from the snapshot's fails CI. |
| QA-10 | Refresh step (FR-10) | The taxonomy runbook's ordered steps name the record's regeneration. |
| QA-11 | Lazy load and absence (FR-11) | The entry-chunk guard passes. With the record's load forced to fail, the control and figure are absent, no alert has text, and the two neighboring controls and every section work. |
| QA-12 | Placement and gating (FR-12) | In the ready merged view the control is the last in the row, after "Splits/Lumps/Renames" when that control is drawn. With Show subspecies on it and its panel are absent; turned back off, it returns collapsed. |
| QA-13 | Open-state lifetime (FR-13) | The control mounts collapsed; nothing is written through the storage seam when it opens; after a backup reload it is collapsed. |
| QA-14 | Chip count (FR-14) | The chip number equals the number of rows the open list renders, at zero, one and many, and its unit word is not "species". |
| QA-15 | Panel host and independence (FR-15) | The open panel is in the shared host after the row; opening it with a neighbor's panel open leaves that panel open; closed, no panel node exists. |
| QA-16 | List membership and groups (FR-16) | The list holds exactly the fixture's slash and spuh merged-view names, slashes in the first labeled group and spuhs in the second. With no spuh rows, no spuh label is drawn. |
| QA-17 | Row content and order (FR-17) | Each row shows its name with no nested link or button and its count; the order within each group equals the selector's relative order with Show all forms on. |
| QA-18 | Whole-backup counts (FR-18) | Setting a county, a date range and each toolbar switch leaves every list count and the chip unchanged; the panel's whole-backup sentence is present. |
| QA-19 | Unrecognized entries (FR-19) | An unrecognized entry is listed with its count and its mark, and the panel statement is present. With none, neither the mark nor the statement renders. |
| QA-20 | Mixed-kind name (FR-20) | A merged-view name holding slash and spuh rows appears once, in the slash group, with both counted. |
| QA-21 | No slash or spuh rows (FR-21) | On a backup with none, the control shows zero, its panel shows the empty line and no list, and no species page shows the figure. |
| QA-22 | Pick (FR-22) | Picking an entry with Show all forms off closes the panel, turns that switch on, selects the entry in the selector, shows its reports in the existing sections, and leaves Show subspecies, Show escapees and the filters as they were. With the switch already on, no switch changes. |
| QA-23 | Focus after pick (FR-23) | After a keyboard pick, `document.activeElement` is the defined target and never the body, in Chromium and WebKit. |
| QA-24 | Current entry (FR-24) | With a listed entry selected, exactly its row carries `aria-current`. |
| QA-25 | Disclosure and Escape (FR-25) | The control's `aria-expanded` follows the panel and `aria-controls` resolves to it. Escape closes the panel, returns focus to the control, and a document-level listener does not receive it. |
| QA-26 | Figure shown (FR-26) | Allen's Hummingbird and Rufous Hummingbird both show the figure for the fixture's Allen's/Rufous Hummingbird reports. |
| QA-27 | Follows filters (FR-27) | With a county or date range set, the number equals an independent count of potential reports passing the same filter, including a report dated exactly on each bound. Toggling Show all forms or Show escapees does not change it. |
| QA-28 | Breakdown (FR-28) | One line per slash with reports in view, in count-descending order, and the lines sum to the stated number, on a species with two slashes. |
| QA-29 | Breakdown link (FR-29) | Activating a slash name selects that slash, turns on Show all forms if off, and leaves the filters set. |
| QA-30 | Words and no combined number (FR-30) | The figure's text says the reports could have been this species and are not counted as reports of it; no element shows the species' own count plus the potential count, or a percentage between them. |
| QA-31 | Filtered to zero (FR-31) | With a filter that excludes every potential report of a species that has some, the one-line filter statement shows with no number and no breakdown. Clearing the filter restores the number. |
| QA-32 | No figure (FR-32) | No part of the figure renders for: a species with no potential report in the backup, no selection, a selected slash, a selected spuh, a selected hybrid, and Show subspecies on. |
| QA-33 | Species matching (FR-33) | A species recorded under a name the record cannot match shows no figure and throws nothing. Lesser Scaup, absent from the fixture, gains no selector entry. |
| QA-34 | Own reports filtered out (FR-34) | With a date range holding slash reports but none of the species' own, the figure shows its number while the Summary and Sightings cards are absent. |
| QA-35 | Figure against list (FR-35) | With filters cleared, each breakdown count equals that slash's count in the control's list, for every species and slash in the fixture. |
| QA-36 | Figure against Splits section (FR-36) | On a species whose covered split left a slash the fixture holds reports under, the "Reports eBird could not assign" count equals the figure's count for the identically named slash with filters cleared. |
| QA-37 | No number moves (FR-37; amended at Stage 4, decision D-08: the demo dataset is compared with its new slash and spuh rows removed, and any demo figure the new rows themselves move is listed by name with its before and after) | For the demo dataset and the fixture, the selector's species figure, the Sightings card, the Subspecies and Forms section and footnote, the Splits/Lumps/Renames counts, and the Statistics headline figures are identical before and after the change. The full existing suite passes with no expected value edited. |
| QA-38 | No backup and pre-ready states (FR-38) | With no backup, the setup-required state shows and no control or figure node exists; likewise while loading and on a load failure. |
| QA-39 | Reload and no storage (FR-39) | After replacing the backup with one holding different slashes, the list, chip and figure match the new file only. No storage-seam write, settings key or cache document is added. |
| QA-40 | Help (FR-40) | Help's Species Detail section holds the control's paragraph after Splits/Lumps/Renames and the figure in its section list, states each FR-40 property, and holds no em dash and no count of names. |
| QA-41 | Help guard (FR-41) | Deleting any FR-40 claim from Help turns the guard red; restoring it byte-identical turns it green. |
| QA-42 | Version set (FR-42) | Every version guard passes at the new patch version, and the published-copy parts were applied only after the user's approval. |
| QA-43 | Pictures (FR-43) | Before the tag, each named frame shows the new control in the row, was captured from the demo dataset (the capture guard passed), and was shown to the user before it was applied. `phoneScreenshots/4.png` was compared and its disposition recorded. |
| QA-44 | Published prose untouched (FR-44) | The diff holds no change to `website/` prose, `README.md`, the listing copy or `PRIVACY_POLICY.md` beyond the version stamp and approved picture files. |
| QA-45 | Platform parity (NFR-01) | The control, a pick, and the figure work in the built app in Chromium and WebKit and on the Android emulator; platforms no agent may touch are user-performed checks or marked Partial. |
| QA-46 | No network (NFR-02, NFR-03) | With eBird-backed paths blocked and counted, opening the panel, picking an entry and viewing a figure add no request to any third-party host and no new endpoint; the only added load is the record's own chunk from the app's origin. |
| QA-47 | Scale (NFR-04) | Doubling legs through the real entry point stay within the house linear margin, including a leg where every row is its own name. A filter change's work count does not grow when non-slash rows are added. The measured costs at about 150,000 rows are recorded. |
| QA-48 | Hostile names (NFR-06) | Rows named `__proto__`, `constructor` and a 20,000-character name render the tab without a throw, list or omit them per section A, and produce no element id or ARIA reference containing file text. |
| QA-49 | Accessibility tree (NFR-07) | In Chromium and WebKit the control reads as a button with its expanded state, the two groups have names, each row is a button with its name and count, and each fact is exposed once. Every control is reached by Tab in WebKit's default tab mode. |
| QA-50 | Layout at the floor (NFR-08) | At 320px and 200% text, and at 393px, 768px and 1280px at 100%, document scroll width equals the viewport and no label or name is clipped, with the panel open and with a species showing a two-slash figure, in both engines and both faces. |
| QA-51 | Copy rules (NFR-09, NFR-10, NFR-11) | The copy sweep finds no em dash and no singular or plural disagreement across the count range; every name in the new surfaces is inside `<BirdName>`; no hex or rgb literal is added; contrast rows pass in both themes. |
| QA-52 | Repository hygiene (NFR-12) | The run folder's records and every new fixture and mockup pass the stored-backup cross-check, with its planted control hitting. |
