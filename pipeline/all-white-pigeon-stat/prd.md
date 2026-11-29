# PRD: All-White Pigeon Stat
**Feature:** all-white-pigeon-stat
**Date:** 2026-11-28
**Stage:** 2, The Planner
**Source:** strategic-brief.md (approved)

Written hands-off under Studio Style auto-advance: no question was put to the user. Every call made here that the brief left open is in `decisions.md` as D-13 to D-28, each with its reversal. The user joins at the design review.

## Feature Overview

A small, playful figure: the number of the birder's Rock Pigeon reports whose species comment describes an all-white bird. It shows on the Statistics tab (all-time) and on the pigeon's view in Species Detail (following that page's filters); pressing the number opens a view of the counted reports, each with its date, its full comment and its checklist link, and a small decorative animation of a white pigeon in a sunburst goes with it.

It is one matching rule for one species, computed on the device from the stored eBird backup each time it is read. Nothing is requested and nothing is stored.

## User Stories

> **US-01**: As a birder who notes the odd all-white pigeon in a flock, I want to see how many of my reports say so, so that a habit of mine that eBird cannot count back to me becomes a number I can enjoy.

> **US-02**: As a birder who doubts a number until I can read what is behind it, I want to press the figure and read every counted comment with a link to its checklist, so that I can see exactly what was counted and catch anything the rule got wrong.

> **US-03**: As a birder looking at the pigeon in Species Detail, I want the same figure there, following the county and date filters I have set, so that it sits honestly beside the other figures on that page.

> **US-04**: As a birder who has never written such a comment, I want to be told nothing about it, so that my Statistics tab does not state a zero as if it were a finding about my birding.

> **US-05**: As a keyboard or screen-reader user, or someone who has asked their device for reduced motion, I want the figure and the list as text and the animation out of my way, so that the playful part costs me nothing.

## Functional Requirements

Terms used below.

- A **report** is one row of the stored eBird backup as the app's existing parser reads it. Two rows on one checklist are two reports.
- A **pigeon report** is a report that meets FR-01.
- The **species comment** is the one field the parser already fills from the backup's `Observation Details` column (or `species comments`), which the app calls a species comment everywhere a user sees it.
- A **counted report** is a pigeon report whose species comment matches the rule in section B.
- The **figure** for a set of reports is the number of counted reports in that set.
- The **view** is the surface opened from the number (section E). Its type is The Designer's.

Default strings are given so two engineers produce the same text. The Designer may reword any of them at Stage 4 inside FR-27; the meaning and the conditions are fixed here. Placement, surface type, label wording and the animation's form are The Designer's throughout (the brief's "Open for the Designer"); this document fixes behavior.

### A. What is counted

> **FR-01**: A report shall be a pigeon report when the first two words of its Scientific Name, compared without regard to letter case and after trimming, are `Columba livia`, and the name is not a hybrid (no third word `x`). That takes in the species-level row and every form (`Columba livia (Feral Pigeon)`, the wild type and any other parenthetical form) and leaves out hybrids, slashes and `Columba sp.`. The test shall not read the common name in any language. A report with an empty or missing Scientific Name is not a pigeon report; there is no fallback to an English name (D-20; Open Question 1).

> **FR-02**: The rule shall read only the species comment of a pigeon report. It shall not read the checklist comment, the Count column, media captions, the Macaulay export, or any other report's fields, and it shall not read the stored file's raw text a second time: it works on the parsed reports the app already holds.

> **FR-03**: The figure shall be a count of counted reports and nothing else. It is never a sum of the Count column, never a number of distinct checklists, days, places or individuals, and never a number read out of the comment's prose (D-01).

### B. The matching rule

The rule is stated once here and pinned by the table at the end of this section. The table's rows are requirements: where the prose and a row disagree, the row governs and the disagreement is raised, not resolved quietly.

> **FR-04**: The rule shall work on words. A **word** is a maximal run of the letters A to Z in either case; an apostrophe (U+0027 or U+2019) between two letters is part of the word. Every other character, digits and non-English letters included, is not part of a word. Two neighboring words are **joined** when at least one character lies between them and every character between them is whitespace (space, tab, carriage return, line feed, U+00A0) or a hyphen (U+002D, U+2010, U+2011, U+2013). They are **spaced** when every character between them is whitespace. "The word directly before X" means the previous word, and only if it is joined to X. All comparisons ignore letter case.

> **FR-05**: A comment shall hold a **candidate** at each of these three shapes:
> - **Family A, strengthened white:** one of `all`, `totally`, `completely`, `entirely`, `pure`, `fully`, `wholly`, `solid` as a whole word, joined to the whole word `white`. The candidate starts at the strengthener.
> - **Family B, albino:** the whole word `albino` or `albinos`. A following question mark changes nothing. `albinism` and `albinistic` are not candidates.
> - **Family C, white naming the bird:** the whole word `white`, not directly preceded by a strengthener, spaced before one of `pigeon`, `pigeons`, `dove`, `doves` as a whole word. The candidate starts at `white`.

> **FR-06**: A Family A candidate shall be dropped when `white` there names a part or forms a compound: when `white` is immediately followed by a hyphen and a letter (`white-winged`, `White-throated`), or when the word after `white`, spaced from it, is one of the part words `wing`, `wings`, `wingtip`, `wingtips`, `tail`, `head`, `neck`, `face`, `crown`, `nape`, `throat`, `breast`, `chest`, `belly`, `back`, `rump`, `body`, `underparts`, `upperparts`, `underside`, `primaries`, `secondaries`, `feather`, `feathers`, `flight`, `patch`, `patches`, `spot`, `spots`, `bar`, `bars`, `band`, `bands`, `stripe`, `stripes`, `streak`, `streaks`, `collar`, `cap`, `bib`, `tip`, `tips`, `marking`, `markings` (D-15). The same hyphen test applies to `white` in Family C by construction, since a bird word must be spaced from it.

> **FR-07**: A Family C candidate shall be dropped when it reads as one color of several or as a weakened white: when the word directly before `white` is `and`, `off`, `half` or `part`, or when the nearest character before `white` that is not whitespace is `&`, `/` or `+` (D-17).

> **FR-08**: Any candidate, in any family, shall be dropped when it is weakened or negated just before it starts (D-14):
> - the word directly before the candidate is a degree word: `mostly`, `nearly`, `almost`, `partly`, `partially`, `partial`, `mainly`, `largely`, `predominantly`; or
> - the word directly before the candidate, or the word directly before that one, is a negation: `not`, `no`, `non`, `never`, or any word ending in `n't` (with either apostrophe).
> A degree word two words back does not drop a candidate. A negation three or more words back does not. Punctuation or a digit between a weakener and the candidate breaks the chain, because the words are then no longer joined.

> **FR-09**: A species comment shall match when at least one candidate survives FR-06 to FR-08. Nothing else in the comment changes the answer: not a dropped candidate elsewhere in the same comment, not `leucistic` (which is never a candidate, D-05), not any other use of `white`, and not what follows a surviving candidate (D-16). A comment with no surviving candidate does not match.

> **FR-10**: The rule shall be a pure function with a yes or no answer for every input: an empty comment, a comment of only whitespace and a missing comment do not match; no input throws; the same comment gives the same answer on every platform and every call. It reads at most the first N characters of a comment, where N is the clamp The Architect declares (NFR-03) and is no smaller than 4,096; a candidate that lies wholly inside the first N characters is always found. For the view's mark (FR-18, amended at the design review, 2026-11-28): the rule also reports where each surviving candidate lies, as ranges of positions inside the first N characters, in order and never overlapping. Ranges are reported for a comment that counts and none for one that does not; the number reported for one comment is bounded by a constant The Architect declares; a candidate past N or past that bound is not marked, and the yes or no answer is unchanged by it.

**The acceptance table.** Each sentence is fresh; none is taken from the user's backup. `[LF]` stands for one line-feed character and `[NBSP]` for one U+00A0. Column L is what the literal request would answer (the three phrases `all-white`, `albino` and `totally white` as case-blind exact phrases), which is the first baseline for the symmetric difference in NFR-13.

Counts (the comment matches):

| ID | Species comment | L | Why |
|---|---|---|---|
| M-01 | One all-white bird with the flock under the bridge. | yes | Family A, hyphen. |
| M-02 | 1 all white, the rest ordinary gray. | no | Family A, space. A digit before the phrase is not a word. |
| M-03 | ALL WHITE individual on the ledge | no | Letter case is ignored. |
| M-04 | Flock of forty, one of them all[LF]white. | no | A line break joins. |
| M-05 | Two birds All-White, both banded. | yes | Mixed case, hyphen. |
| M-06 | One all[NBSP] white bird on the roof. | no | Mixed whitespace joins. |
| M-07 | A totally white bird on the gutter. | yes | Strengthener. |
| M-08 | Completely white, pink bill. | no | Strengthener. |
| M-09 | Entirely white bird feeding with the others. | no | Strengthener. |
| M-10 | Pure-white bird below the feeder. | no | Strengthener joined by a hyphen. |
| M-11 | One fully white, one checkered. | no | Strengthener. |
| M-12 | A wholly white bird among the usual gray ones. | no | Strengthener. |
| M-13 | Solid white, no markings at all. | no | Strengthener. The later "no" follows the phrase and is not read. |
| M-14 | Albino on the wire. | yes | Family B. |
| M-15 | Is that one an albino? | yes | A question mark changes nothing. |
| M-16 | Possible albino? Eye color not seen. | yes | Doubt is not a weakener (D-18). |
| M-17 | Two albinos on the barn roof. | yes | The plural is a candidate. |
| M-18 | A white pigeon was with the flock. | no | Family C (D-04). |
| M-19 | Four white pigeons circling the steeple. | no | Family C, plural. |
| M-20 | Looked like a white dove from a distance. | no | Family C. |
| M-21 | Three gray and 1 white pigeon. | no | The digit separates "and" from "white", so FR-07 does not apply. |
| M-22 | Leucistic bird, all white. | no | "Leucistic" neither adds nor removes; the all-white phrase counts. |
| M-23 | Not an albino, dark eyes, but completely white. | yes | The albino candidate is negated; the second candidate survives. |
| M-24 | One mostly white bird and another that was all white. | no | A weakened phrase and an accepted one: one survivor is enough. |
| M-25 | All white except the tail. | no | What follows a surviving candidate is not read (D-16). Known cost. |
| M-26 | White pigeon with a dark tail. | no | The same, for Family C (D-04). Known cost. |
| M-27 | Almost certainly albino. | yes | A degree word two words back does not drop the candidate. |
| M-28 | Small white pigeon off by itself. | no | "Small" is not the word "all"; counts through Family C. |
| M-29 | Not sure if albino or just pale. | yes | The negation is three words back. |
| M-30 | Could not find the albino today. | yes | The same boundary from the other side. Known cost (D-14). |
| M-31 | A pair of white doves, probably released at a wedding. | no | Family C, "doves". |

Does not count (the comment does not match):

| ID | Species comment | L | Why |
|---|---|---|---|
| N-01 | (empty) | no | The seam's own failure return: no comment, no match. |
| N-02 | (spaces and a line break only) | no | The same. |
| N-03 | Mostly white bird with a gray head. | no | No candidate: "white" is neither strengthened nor naming the bird. |
| N-04 | Mostly-white pigeon again. | no | Family C candidate, dropped by the degree word. |
| N-05 | Nearly all white. | no | Degree word directly before. |
| N-06 | Almost all-white, a few gray feathers on the nape. | yes | Degree word directly before. |
| N-07 | Partly white pigeon near the dumpster. | no | Degree word before Family C. |
| N-08 | Not all white, the tail was gray. | no | Negation directly before. |
| N-09 | This one is not quite all-white. | yes | Negation two words back. |
| N-10 | It wasn't an albino, the eyes were dark. | yes | A word ending in n't, two words back. Tested with U+0027 and with U+2019. |
| N-11 | Almost pure white. | no | Degree word before a strengthener. |
| N-12 | Not totally white. | yes | Negation. |
| N-13 | Partial albino with a gray tail. | yes | Degree word before Family B. |
| N-14 | No white pigeons today. | no | Negation before Family C. |
| N-15 | Did not see albino today. | yes | Negation two words back. Pairs with M-30. |
| N-16 | Leucistic bird with the flock. | no | Leucistic alone is never a candidate (D-05). |
| N-17 | Leucistic, not albino. | yes | The only candidate is negated. |
| N-18 | One bird with a white wing patch. | no | White as a part; no candidate. |
| N-19 | Several had white feathers in the tail. | no | The same. |
| N-20 | White with gray speckles. | no | White as a pattern; no candidate. |
| N-21 | Pure white wings on an otherwise dark bird. | no | Family A dropped by a part word (FR-06). |
| N-22 | One with an all-white tail. | yes | The same. |
| N-23 | All White-winged Doves on the wire, pigeons below. | no | "White" joined by a hyphen to a following letter. |
| N-24 | A White-throated Swift went through the flock. | no | A bird name holding "White"; no candidate. |
| N-25 | Off-white pigeon, cream colored. | no | FR-07, "off". |
| N-26 | Black and white pigeon. | no | FR-07, "and": a pied bird. |
| N-27 | Gray & white pigeon on the ledge. | no | FR-07, the symbol. Also tested with `/` and `+`. |
| N-28 | All the birds were on the wire, and one had white on the wings. | no | "All" far from "white". |
| N-29 | All three were white. | no | The same: "all" must be joined to "white" (D-19). Known cost. |
| N-30 | Overall white with gray wings. | no | "Overall" is not the word "all". |
| N-31 | Whitewashed ledge where they roost. | no | "White" must be a whole word. |
| N-32 | Shows some albinism in the wings. | no | Not the word "albino". |
| N-33 | Nearly[LF]all white. | no | A weakener joined across a line break. |
| N-34 | Gray birds all, white droppings everywhere. | no | A comma between "all" and "white": not joined. |
| N-35 | Non-albino pale bird. | yes | Negation joined by a hyphen. |
| N-36 | Whiter than the rest. | no | Whole word. |
| N-37 | One white bird in the flock. | no | "Bird" is not a Family C word (Open Question 2). |
| N-38 | A white Rock Pigeon with the flock. | no | A word stands between "white" and the bird word (Open Question 2). |

### C. The figure on Statistics

> **FR-11**: The Statistics tab shall show the figure for every report in the stored backup: all-time, with no date or place scope. It shall be the same number whichever way **Count all forms** and **Count escapees** are set, and showing it shall neither start nor read the escapee check (D-09).

> **FR-12**: Where the figure is shown, on either surface, the number shall be pressable and shall open the view (section E). The pressable control renders through the native `Button` primitive and its accessible name carries the number shown and says what pressing it does. Default name: "{n} all-white pigeon reports, show them", and for one, "1 all-white pigeon report, show it".

> **FR-13**: When the Statistics figure is zero (no pigeon report, or none that is counted), Statistics shall state no number for it, show no pressable control, and play no animation. Whether Statistics is then silent or carries one quiet line saying how the figure is earned is The Designer's (D-07); the default is silent. If a line is chosen, its default text is: "Describe an all-white pigeon in a species comment and that report is counted here."

### D. The figure on Species Detail

> **FR-14**: A Species Detail view shall show the figure for the reports that view is currently showing: the selected species or form under **Show subspecies**, narrowed by the county and date filters, exactly the set the page's own comment list draws from. The figure follows those controls as every other figure on the page does, and the page's other switches, which change only the species list, do not move it.

> **FR-15**: A Species Detail view shall show the figure, its pressable number and the animation only when its figure is above zero. At zero, whether because the view is another species, because no pigeon comment matches, or because the filters leave no counted report, the view shall show nothing about the feature: no label, no number, no animation and no empty space held for them (D-21).

> **FR-16**: With **Show subspecies** off and no county or date filter, the Species Detail figures summed over every view that holds a pigeon report shall equal the Statistics figure. Where every pigeon report falls in one view, as with eBird's English (United States) names, where each form folds into Rock Pigeon, the two surfaces show the same number.

### E. The view opened from the number

> **FR-17**: Pressing the number shall open a view listing every counted report in the scope of the figure that was pressed: all of them from Statistics, the page's currently shown ones from Species Detail. The view states its number of entries, and that number equals the figure on the surface it was opened from at every moment both are visible. Both come from one derivation; the view never counts for itself.

> **FR-18**: Each entry shall show the report's date, the report's whole species comment, and the link to its eBird checklist. The comment is drawn as plain text, never as markup, and is never shortened, clamped or cut with an ellipsis. Each phrase that made the comment count is marked inside it (amended at the design review, 2026-11-28; Open Question 7): the mark is an underline, never carried by color alone, built from the index ranges the rule reports (FR-10) by splitting the plain text into text and marked runs, never by inserting markup into the comment, and it changes no character of what is drawn. The checklist link is the app's existing `ChecklistLink`, with the date as its visible label as the existing species-comment entries have it. Showing the location name is The Designer's (default: shown, as those entries show it); if shown it follows the app's existing rule, a link only for a public eBird hotspot.

> **FR-19**: Entries shall be ordered newest first by date, then by time where the report has one, then by submission id, so the order is identical on every draw. A report whose date cannot be read is still counted and listed, after the dated entries. The view offers no sort, filter or search of its own. Every entry shall be reachable; if entries are paged, the stated number is still the whole figure.

> **FR-20**: A counted report whose submission id fails the app's id-shape guard shall still be counted and listed, with its date as plain text and no link, exactly as `ChecklistLink` already renders a junk id. No URL is built from an id that fails the guard.

> **FR-21**: When opened from a Species Detail view with a county or date filter set, the view shall say that its list follows that page's filters. Default text: "Following this page's county and date filters." Opened from Statistics, or from an unfiltered Species Detail view, it says nothing about scope.

> **FR-22**: The view is not a tab and adds nothing to the tab roster. Its surface (a dialog, a sheet, an in-page expansion, or the page's existing comment list narrowed to the counted reports) is The Designer's, inside these fixed behaviors: opening moves focus to the view or exposes its expanded state on the control, whichever the surface type calls for; closing returns focus to the number that opened it; a dialog or sheet closes on Escape and uses the app's existing modal behavior; and on the phone tier nothing scrolls inside a page that also scrolls.

### F. States and data changes

> **FR-23**: With no backup stored, while the backup is loading, and when its load has failed, Statistics and Species Detail shall show exactly their existing setup, loading and load-error states. The feature adds no message, number or animation to any of them.

> **FR-24**: The figure shall follow the files epoch like everything else derived from the backup. After any save, replacement or removal of the backup, each surface shows the figure for the file now stored, or its zero state.

> **FR-25**: If the backup changes while the view is open, the view shall never show an entry that is not in the file now stored. The view closes at the change and does not reopen by itself, with focus moved to a place that still exists and never dropped to the document body (D-22, amended by D-37 and D-42). Nothing from a derivation begun before the change is drawn after it. Once the tab's own reload has landed, the surface shows the figure for the file now stored, or its zero state, and the view can be opened again.

> **FR-26**: The feature shall store nothing: no setting, no cache, no document, no row in `clearDerived.ts`. The figure, the list and whether the view is open do not survive a relaunch (D-10).

### G. The animation

> **FR-27**: A small animation of a white pigeon with a sunburst around it shall accompany the figure. Its form, where it sits (beside the figure, at the head of the view, or both) and what starts it are The Designer's, inside these fixed behaviors: it appears only where a figure above zero is shown; it never starts while its tab is hidden (tabs stay mounted); motion that starts by itself ends within five seconds in a still frame and does not start again by itself while the surface stays showing, unless The Designer adds a visible control that stops it (default: one finite play, no control; D-24); and it carries no information the text does not.

### H. Wording and Help

> **FR-28**: Every label, sentence and accessible name for the figure shall say that reports are counted and that the comment describes the bird. None shall say or imply a number of birds, of individuals, or of all-white pigeons seen. Count-bearing strings agree in number at one and at many. Defaults: the label "All-white pigeon reports"; the explanatory line "Reports where your species comment describes an all-white pigeon."; the view's heading "All-white pigeon reports" with "{n} reports" or "1 report"; the view's note "Counted from your species comments. A report counts once, however many birds it describes." Where the species is named on screen it renders through `<BirdName>`.

> **FR-29**: `docs/HELP.md` shall be updated in the same change, in the Statistics section and the Species Detail section, saying: what the figure counts (reports, not birds); in plain words what phrasing counts and what does not (all white and its strengthened forms, albino, a white pigeon or white dove; not mostly or nearly white, not white as a part or pattern, not leucistic by itself); that it reads English phrasing in species comments only; that pressing the number lists every counted report so the reader can check it; that Statistics shows the all-time number while Species Detail follows that page's filters; and that nothing is shown when no comment matches.

### I. Ship set

> **FR-30**: The change shall ship as a patch version to every platform by the release skill, with the six-file version set and a `CHANGELOG.md` entry. In the same change: the module holding the scan joins a `security.md` glob (NFR-03), and `entryChunk.test.ts` gains the feature's rows (NFR-08). README, website, App Store listing and What's New text are published copy: the build writes none of it. At the deploy stage at most one proposed sentence for the Statistics section is prepared as a HELD item in this pipeline folder and applied only on the user's explicit yes. If the figure lands on a surface a published screenshot draws, that picture is retaken before the tag. The built app gets a live look before the deploy gate, and what it finds goes back to The Designer.

## Non-Functional Requirements

> **NFR-01, Network:** The feature makes no third-party request, adds no endpoint or host, and moves no request between components. Computing or showing the figure, opening the view and playing the animation cause no request beyond the lazy chunks the app already serves itself. The checklist links open eBird in the browser on the user's own press, as everywhere else. `PRIVACY_POLICY.md`, the Content Security Policy and the HTTP capability scope are unchanged.

> **NFR-02, Storage and privacy:** Nothing is stored (FR-26). `clearDerived.ts` and `cacheInventory.test.ts` have no diff. No comment text leaves the page it is drawn on: none is logged, copied to the clipboard by the feature, or placed in a URL.

> **NFR-03, Security (the scan):** This is a new scan over user-file text. The Architect's schema shall declare it up front with its linearity argument (work linear in the characters read, no backtracking over an unbounded run, no pattern built from comment content), the per-comment clamp N of FR-10 with the measured cost per draw and per re-draw, the bound on rows scanned, and the `security.md` glob the holding module joins in the same change. A hostile file sets its own sizes: the rule shall return within its declared bound on a comment of one million characters, on a comment that repeats a strengthener or a weakener without end, and on a comment that is one unbroken run of letters, hyphens or whitespace. Non-ASCII characters the rule names (U+00A0, the three non-ASCII hyphens, U+2019) are written in source as escapes, with the source row that asserts the module holds no literal one.

> **NFR-04, Performance:** The scan never runs in a render body and never re-reads or re-parses the stored file. It visits each report a constant number of times and applies the rule only to pigeon reports with a non-empty comment. A Species Detail filter change re-derives over that view's reports only. Opening Statistics or Species Detail on a backup at the largest per-platform upload cap shall not freeze the app: the work rides the tab's existing off-thread or deferred derivation, or runs on the main thread inside a bound the schema states from a measurement at that cap. CI gates this as a work count, not a wall-clock time. The view stays operable at 1,000 entries; The Architect states how many entries are mounted at once.

> **NFR-05, Accessibility:** WCAG 2.1 AA at 320 px wide and at 200% in-app text scale on both surfaces and in the view: no horizontal page scroll, no clipped or overlapping text, no information carried by color alone. The pressable number is reachable and operable by keyboard with a visible focus indicator, meets the app's touch-target posture, and has the accessible name of FR-12. The figure and its label are text a screen reader reads in order. In the view, the entries are a list a screen reader can count, each entry's date link has the app's existing checklist-link name, and the stated number of entries is text. Any DOM id or ARIA reference is keyed on an index, never on comment content.

> **NFR-06, Accessibility (the animation):** The animation is decorative: hidden from assistive technology, not focusable, and it takes no pointer event from the control it sits beside. Under `prefers-reduced-motion: reduce` it does not move at all and shows its still frame. It never flashes: no part of it alternates between light and dark states. It honors the five-second bound of FR-27. Space for it is reserved, so its appearance and its play shift no layout.

> **NFR-07, Theming:** Every color is a `var(--sr-*)` token defined in both themes. The white bird reads as a bird in both: in each theme the bird's shape has an edge (its outline, or the sunburst behind it) with a contrast of at least 3:1 against what it borders. The animation is drawn in the app (markup and styles the app ships), with no image, font or script fetched from anywhere and no animation library added.

> **NFR-08, Bundle:** Nothing is added to the entry chunk. The rule, the figure, the view and the animation load with the Statistics and Species Detail chunks or later, and `entryChunk.test.ts` holds each. The rule's module does not import the exotic-provenance controller or its cache, and neither imports it.

> **NFR-09, Rendering safety:** Comment text reaches the screen only as an escaped text child. Every app-owned button and link renders through the `Button` and `Link` primitives (or `ChecklistLink`, `HotspotLink`, `BirdName`), with no raw `<button>` or `<a href>`. A checklist URL is built only from an id that passes the id-shape guard, with `encodeURIComponent`.

> **NFR-10, Tab lifecycle:** Tabs stay mounted while hidden. Any page-level side effect the view or the animation installs (a scroll lock, a focus trap, a document listener, a running animation) is active only while its tab is showing and is released when it is not, including when a Search result takes the reader to another tab. "Showing" is the app's own definition, the active tab (the value each tab panel's `MapTabShowingProvider` carries in `App.tsx`); Search open above the active tab does not make that tab hidden. The view and the animation install no scroll lock, focus trap or document listener; the one thing that can be in progress under Search is a finite decorative play of at most five seconds, which is left to end (amended 2026-11-28, D-84).

> **NFR-11, Compatibility:** The feature works on Mac, Windows, iPhone, iPad, Android, and the self-hosted web version, with the same figure on each for the same file. It uses nothing newer than Chromium 111 without a fallback, and any layout or motion claim is confirmed in both WebKit and Chromium against the built app.

> **NFR-12, Copy:** No em dash (U+2014) in any string the feature renders or in its Help text; American spelling; the serial comma; tab names taken from `TAB_LABELS` in `frontend/src/lib/tabLayout.ts` (Statistics, Species Detail), never from a component name.

> **NFR-13, Verification method:** The rule is a new predicate and owes its symmetric difference in both directions against two baselines, filled from a measurement over a generated corpus, with the seam's own failure return (N-01, N-02) as the first row. Baseline L is the literal request (column L above): what the rule accepts and L rejects is every M row marked "no", and what L accepts and the rule rejects is every N row marked "yes"; each class is argued in the test's own rows. Baseline W is "any mention of white, albino or leucistic": the rule accepts nothing W rejects (asserted structurally over the corpus, as a subset relation, not a typed-in total), and what W accepts and the rule rejects is the N table. The corpus is generated (every strengthener, joiner, letter case, weakener and its distance, part word and bird word, crossed), never typed in as totals. Fixture sentences are fresh. No committed test, guard or fixture reads the gitignored `data/ebird-backup.csv` or holds a sentence copied from it. Help, the changelog and pipeline records state properties, not this backup's counts.

## Out of Scope

From the strategic brief, unchanged:

- A fifteenth tab. The view is not a tab.
- A general comment-stats framework, or a slot for special figures on other species' pages (D-11).
- All-white, albino or leucistic birds of other species; pied, mostly white or leucistic pigeons as their own counts.
- Counting birds or individuals; reading a number out of a comment's prose.
- Checklist comments, media captions and the Macaulay export as sources.
- Phrasing in languages other than English; a user-editable phrase list; adding or removing a report from the count by hand.
- Any eBird request, new host, endpoint, stored document or cache; any reading or starting of the escapee check.
- Sharing or exporting the list; a map of the reports; a streak, badge or milestone built on the figure.
- Writing README, website or App Store copy. The build prepares at most one held sentence (FR-30).

Added while writing this PRD:

- Reading past a surviving phrase: "all white except the tail" and "white pigeon with a dark tail" count, and the list is the remedy (D-16).
- "White bird", "white individual", "white one" and "white Rock Pigeon" as Family C phrases; strengtheners beyond the eight in FR-05 (Open Questions 2 and 3).
- Reading "all" and "white" apart ("all three were white") (D-19).
- Rock Pigeon hybrids, and any fallback to a common name when the Scientific Name is missing (D-20).
- Sort, filter, search or paging controls of the view's own beyond what FR-19 needs; remembering that the view was open.
- A "filtered to zero" message on Species Detail. At zero the page shows nothing about the feature (D-21).
- A Search result, a jump-nav entry or a Settings switch for the figure, unless The Designer places it as its own Statistics section, in which case it joins that tab's jump-nav as its neighbors do.
- A backend twin of the rule or any backend route.
- A sound, a haptic, or an animation that responds to the size of the figure.

## Open Questions

Each has a default the build proceeds on unless it is answered before Stage 5. Questions 4 to 8 are The Designer's, with the user at Stage 4; the requirements hold whichever way they go.

1. **For The Architect: is the Scientific Name the key that does not move?** eBird is believed to write the export's common names in the account's chosen name language, and scientific names the same for everyone; neither is verified in this repo. Default: FR-01 as written, keyed on the Scientific Name, using whichever existing mechanism reads it (the binomial helper Life Lists uses, or the bundled taxonomy's scientific-name map). If The Architect finds a case where the Scientific Name is absent or differs, the question returns here; an English-name match is not the fallback.
2. **Should "white" naming the bird take more words than pigeon and dove?** "One white bird", "a white individual", "the white one" and "a white Rock Pigeon" are all natural in a pigeon's species comment, and none is in the brief's list. Default: no, the four words in FR-05 only (N-37, N-38). The user's own figure is 10 either way. Reversal: a word list change and its rows.
3. **Should more strengtheners count?** "Snow white", "bright white", "100% white". Default: no, the eight in FR-05, which are the brief's.
4. **Where each figure sits, and the view's surface.** The Designer's. The cheapest candidate for the view is the Species Detail comment list narrowed to the counted reports. Default if undecided: the figure joins the Frivolous Lists section on Statistics and sits with the summary figures on the pigeon's view, and the view is a dialog.
5. **The Statistics zero state.** Silent, or one quiet line (FR-13). Default: silent.
6. **Is the location name shown in each entry?** Default: yes, as the existing species-comment entries show it (FR-18).
7. **Is the matched phrase marked inside each comment?** **Answered at the design review (2026-11-28): yes, underlined; FR-10 and FR-18 are amended.** The default was no. If The Designer wants it, the rule reports where each surviving candidate lies, the mark is not carried by color alone, and it is built from index ranges over plain text, never by inserting markup into the comment; that is a scoped amendment to FR-10 and FR-18.
8. **What starts the animation, and whether it may repeat.** **Answered at the design review (2026-11-28) by the default: both plays are of the one pigeon beside the figure, "comes into view" is once per mount of the figure, and each press that opens the view starts one more finite play.** Default: one finite play when the figure comes into view while its tab is showing, and one when the view opens; no loop and no control (FR-27).
9. **Does the figure land on a surface a published screenshot draws?** Known only after the design. Default: checked at the deploy stage against the App Store, website and F-Droid picture sets, and any picture that draws the surface is retaken before the tag (FR-30).

## Success Metrics

Rows are automated checks (unit and component suites, stylesheet guards, and probes of the built app in Chromium and WebKit) unless a row says otherwise. A check that would need a physical device is not an agent check; if the user defers it, the row is Partial.

| ID | What's Being Verified | Pass Condition |
|---|---|---|
| QA-01 | The species key (FR-01) | Over a fixture, reports with Scientific Name `Columba livia`, `Columba livia (Feral Pigeon)`, a wild-type form and a lower-case `columba livia` are pigeon reports; a hybrid (`Columba livia x ...`), `Columba sp.`, another *Columba* species, an empty Scientific Name, and a row whose common name is "Rock Pigeon" with a different Scientific Name are not. A fixture whose pigeon rows carry non-English common names gives the same figure as the same rows with English names. |
| QA-02 | Only the species comment is read (FR-02) | A pigeon report with an all-white phrase only in its checklist comment is not counted; an all-white species comment on another species' report on the same checklist is not counted; the rule's module takes the parsed reports and never the file text (asserted by its signature and imports). |
| QA-03 | Reports are counted (FR-03) | Three counted reports with Count values 1, 20 and X give a figure of 3; two counted rows sharing one submission id give 2. |
| QA-04 | The acceptance table, counts (FR-04 to FR-09) | Every row M-01 to M-31 matches, each asserted by its ID. |
| QA-05 | The acceptance table, does not count (FR-04 to FR-09) | Every row N-01 to N-38 does not match, each asserted by its ID; N-10 passes with both apostrophes and N-27 with all three symbols. |
| QA-06 | Each word list is closed and whole (FR-05 to FR-08) | Generated rows show every strengthener, every bird word, every part word, every degree word and every negation doing what its requirement says, in lower, upper and mixed case and with each joiner of FR-04; a word that contains a list word without being it ("tall" for "all", "albinoid" for "albino", "pigeonhole" for "pigeon", "nearlyish" for "nearly") does not behave as the list word. |
| QA-07 | One survivor is enough; nothing after it is read (FR-09) | For each family, a comment holding one dropped candidate and one surviving candidate matches in either order; appending any of the N-table sentences after a matching sentence leaves it matching. |
| QA-08 | The rule is total and bounded (FR-10, NFR-03) | A missing, empty, whitespace-only and non-string comment return no match without throwing; a phrase ending at character N is found and one starting past N is not, with N read from the module's constant and at least 4,096; the three hostile comments of NFR-03 return within a work count the test derives from N, checked on a capped replica first; every reported range lies inside the first N characters, ranges are in order and do not overlap, a comment that counts reports at least one and a comment that does not reports none, and a comment of N characters of repeated phrases reports no more than the declared bound. |
| QA-09 | Symmetric difference (NFR-13) | The predicate's suite compares the shipped rule with baselines L and W over the generated corpus: the rule-yes and L-no class and the L-yes and rule-no class are each non-empty and each represented by named rows; no generated comment is rule-yes and W-no; the first row of the suite is the empty-comment return. The test holds no typed-in total. |
| QA-10 | Statistics figure, all-time and switch-proof (FR-11) | With a fixture backup the Statistics figure equals the number of counted reports in the whole file; toggling Count all forms and Count escapees leaves it unchanged; rendering it calls nothing in the escapee controller (import graph and spy). |
| QA-11 | The pressable number (FR-12) | On both surfaces the number is a `Button` primitive whose accessible name contains the number shown and the default or designed action words; at a figure of 1 the name is singular; Enter and Space open the view. |
| QA-12 | Statistics zero state (FR-13) | With a backup holding no pigeon report, and with one holding pigeon reports and no match, Statistics renders no number for the feature, no pressable control and no animation element; if The Designer chose the quiet line, it renders with no digit in it. |
| QA-13 | Species Detail follows the page (FR-14) | On a fixture: the pigeon view's figure equals the counted reports among the reports the page's comment list draws from; setting a county, a date range, and Show subspecies each changes it to the count over the narrowed set; the page's other switches do not change it. |
| QA-14 | Species Detail silence at zero (FR-15) | A non-pigeon species view, a pigeon view with no matching comment, and a pigeon view filtered to a county with no counted report each render no element of the feature and reserve no space for one; clearing the filter brings the figure back. |
| QA-15 | The two surfaces agree (FR-16) | On a fixture with species-level and form rows under English names, the Rock Pigeon view at default controls shows the Statistics number; on a fixture where pigeon reports fall in two views, the two views' figures sum to it. |
| QA-16 | The view lists what was pressed (FR-17) | Opened from Statistics the view lists every counted report in the file; opened from a filtered Species Detail view it lists exactly that view's counted reports; in each case the stated number of entries, the number of entries reachable and the figure pressed are equal, and the component computes no count of its own (it reads the one derived list). |
| QA-17 | Entry content (FR-18, NFR-09) | Each entry shows the formatted date as a `ChecklistLink`, and the whole species comment; a 4,000-character comment is present in full in the DOM with no truncating style; a comment holding `<b>`, `<img onerror>` and an entity renders those characters as text and creates no element other than the marks; each counted comment whose phrase lies inside the clamp carries at least one marked run whose text is that phrase, the entry's text content with the marks in place equals the stored comment exactly, the mark's style does not rely on color alone, and a comment holding markup around its phrase still creates only text and marks; the location follows the hotspot rule when shown. |
| QA-18 | Order and reach (FR-19) | Entries are newest first, ties broken by time then submission id, identically across two renders of a shuffled fixture; a counted report with an unreadable date is listed after the dated ones and is in the count; the view has no sort, filter or search control. |
| QA-19 | Junk checklist id (FR-20) | A counted report whose submission id fails the guard is listed and counted, its date is plain text, and no anchor or URL is built for it; a runtime row clicks a valid entry's link through the opener test seam and sees that entry's own URL. |
| QA-20 | Scope sentence (FR-21) | Opened from a Species Detail view with a county or a date filter, the view shows the scope sentence; opened from Statistics or an unfiltered view, it does not. |
| QA-21 | The view's surface behaviors (FR-22) | `TAB_LABELS` and the tab order have no diff; opening moves focus into the view or sets the control's expanded state; closing returns focus to the number that opened it; a dialog or sheet closes on Escape; in the built app at 393 by 852 in WebKit, with the view open, at most one of the page and the view scrolls. |
| QA-22 | Host states untouched (FR-23) | With no backup, during load, and on a failed load, Statistics and Species Detail render their existing states and no element of the feature. |
| QA-23 | Files epoch (FR-24) | Saving a different backup changes each surface's figure to the new file's; removing the backup, and Settings' delete-all path, return the setup state with nothing of the feature shown. |
| QA-24 | Backup changes under an open view (FR-25) | With the view open, bumping the files epoch (to a file with a different non-zero figure, to a file with no counted report, or by removing the backup) closes the view with focus on an element still in the document, and the view does not reopen by itself; once the reload lands the surface shows the new figure or its zero state and none of the old file's entries is drawn; a derivation started before the bump writes no state after it. |
| QA-25 | Nothing stored (FR-26, NFR-02) | A storage-seam spy and a `localStorage` spy record no write across showing the figure, opening and closing the view and playing the animation; `clearDerived.ts` and `cacheInventory.test.ts` have no diff; a fresh mount starts with the view closed. |
| QA-26 | Animation conditions (FR-27, NFR-10) | The animation element exists only beside a figure above zero; it does not start while its tab is hidden and no animation is running on a hidden tab; one play ends in a still frame within five seconds and does not start again by itself while the surface stays showing; each press of the number that opens the view starts one more finite play, and a press that hides it, a filter change and paging start none; when a Search result (or any route) takes the reader to another tab, no animation is running on the tab left behind and no side effect of the view or the animation remains active; the view and the animation install no scroll lock, focus trap or document listener at any time (amended 2026-11-28, D-84: Search open above the active tab is not a hidden tab). |
| QA-27 | Animation accessibility (NFR-06) | The element is hidden from the accessibility tree, is not focusable and takes no pointer events; under `prefers-reduced-motion: reduce`, in WebKit and Chromium, the computed animation and transition on every part are none or zero-length and the still frame shows; no keyframe alternates a part between two luminance states; the layout box of the surface is the same before, during and after a play. |
| QA-28 | Theming (NFR-07) | A stylesheet scan finds no color in the feature's styles that is not a `var(--sr-*)` token; in built-app screenshots of both themes the bird's edge measures at least 3:1 against what it borders; the feature adds no network-loaded asset and no new dependency in `package.json`. |
| QA-29 | Wording (FR-28, NFR-12) | Every string the feature renders is a module constant; a sweep over those constants through their builders at 1 and at many finds "report" or "reports" agreeing in number, finds none of "seen", "birds seen", "individuals" or a bare "all-white pigeons" as the counted noun, and finds no U+2014; any on-screen species name is a `<BirdName>`. |
| QA-30 | Help (FR-29) | `docs/HELP.md` mentions the figure under Statistics and under Species Detail, and those passages say each of the six things FR-29 lists, name the tabs as Statistics and Species Detail, and hold no U+2014. |
| QA-31 | Network (NFR-01) | In the built web preview, with every eBird-backed path answered inside the browser and counted, loading Statistics and the pigeon's view, opening the view and playing the animation issue no request to any host but the app's own and no eBird-backed request the same steps did not issue before the feature; `PRIVACY_POLICY.md`, the CSP and the HTTP capability file have no diff. |
| QA-32 | Scan declared and gated (NFR-03) | The schema declares the scan, its clamp, its cost per draw and re-draw and its glob; the module holding the rule matches a `security.md` glob; the module's source holds no non-ASCII character and its suite asserts that. |
| QA-33 | Performance (NFR-04) | A work-count guard over generated backups of N and 10N reports shows the rule applied only to pigeon reports with a non-empty comment and each report visited a constant number of times; a Species Detail filter change applies the rule to that view's reports only; no call to the rule occurs inside a render (spy across a re-render with unchanged inputs); with 1,000 counted reports the view opens and scrolls in the built app and the mounted entries stay within the bound the schema states. |
| QA-34 | Accessibility (NFR-05) | In the built app, WebKit and Chromium, both themes, at 320 px and at 200% text scale: both surfaces and the view have no horizontal page scroll and no clipped text; the number is reachable by Tab with a visible focus ring and meets the touch-target size; the view's entries are exposed as a list with the right item count; ids in the view are index-keyed (a comment holding quotes and spaces produces no id containing its text). |
| QA-35 | Bundle and import graph (NFR-08) | `entryChunk.test.ts` passes with rows for the rule, the view and the animation; the entry chunk's module list gains none of them; the rule's module neither imports nor is imported by the escapee controller or its cache. |
| QA-36 | Compatibility (NFR-11) | The rule's suite passes under the test runner and the built app shows the same figure for one fixture file in WebKit and in Chromium; a scan of the feature's styles and code finds no feature above the Chromium 111 floor without a fallback. |
| QA-37 | The user's own backup reads 10 (brief success criterion; FR-11, FR-16, FR-17) | A measurement run locally on this Mac, not a committed test and not a guard: with the user's stored backup loaded in the built app, Statistics shows 10, the Rock Pigeon view at default controls shows 10, the view lists ten reports dated April 2025 to June 2026, and none of the four reports the brief's table marks "no" is among them. The Tester records the reading and the build it was taken on in the test report. Separately, a search of every file the feature adds or changes finds no read of `data/ebird-backup.csv` and no sentence copied from it. |
| QA-38 | Ship set (FR-30) | The six version files agree and their guards pass; `CHANGELOG.md` has the entry; no published-copy file (`website/`, `README.md`, `appstore/LISTING.md`, `PRIVACY_POLICY.md`, `fastlane/metadata/android/en-US/`) carries language the user has not read and approved, the website's version pill and footer moving only with the version; a held proposal of at most one sentence exists in this folder or the decision not to propose one is recorded; the live look happened and its findings are recorded; any published picture that draws the changed surface was retaken before the tag. |
