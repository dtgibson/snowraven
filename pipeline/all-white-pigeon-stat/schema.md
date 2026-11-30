# Schema: All-White Pigeon Stat

**Feature:** all-white-pigeon-stat
**Date:** 2026-11-28
**Stage:** 3, The Architect
**Sources:** prd.md (FR-01 to FR-30, NFR-01 to NFR-13, QA-01 to QA-38), strategic-brief.md, decisions.md (D-01 to D-28)

Written hands-off under Studio Style auto-advance: no question was put to the user. Every call made here is in `decisions.md` as D-29 to D-41, each with its evidence and its reversal. Code points are written as `U+XXXX` throughout; this file holds no literal non-ASCII character.

## Path

Frontend Only. No data layer changes required.

## Architect assessment

> **Architect assessment: Frontend Only**
>
> The PRD stores nothing (FR-26): the figure, the list and the open state are derived on the device from the parsed backup the app already holds, and no setting, cache, document, route or host is added.

Declared without waiting for a confirmation, per the hands-off run. What would reclassify it: any decision to keep a derived result across launches, which FR-26 and D-10 rule out.

## Confirmation

Checked against every user story and requirement. Nothing creates, updates or deletes a record. No new stored document, no new key in `settings.json`, no row in `lib/clearDerived.ts`, no backend route, no `transport` path, no `http:allow-fetch` entry, no Content Security Policy entry, no Rust command. The one piece of module state the design adds is an in-memory `WeakMap` of booleans keyed on parsed entry objects (section 5.3), which dies with the parse and is outside the clear registry by the standing rule for in-memory derivations.

## Existing data used by this feature

### `ObservationEntry` (`frontend/src/types.ts`), built by `entryFromRow` in `lib/parseEbirdObservations.ts`

| Field | Read for | How it arrives |
|---|---|---|
| `scientificName` | the species key (section 2) | the `Scientific Name` column, trimmed; `''` when the column is absent |
| `speciesComments` | the rule (section 4), and the view's text | the `Observation Details` or `species comments` column, trimmed, exactly as the export wrote it (not entity-decoded) |
| `date` | order, and the entry's link label | `YYYY-MM-DD` as written, unvalidated |
| `time` | order only (not shown by default) | `"7:05 AM"` form, `null` when blank, `undefined` when the column is absent |
| `submissionId` | order tie-break, and `ChecklistLink` | unvalidated; `ChecklistLink` gates it on `SUBMISSION_ID_RE` |
| `location`, `locationId` | the entry's location, if shown (Open Question 6) | unvalidated; `HotspotLink` gates the id |
| `commonName`, `county` | not read by the feature; they decide which Species Detail view a report is in | |

Never read: `count`, `checklistComments`, `catalogIds`, the Macaulay export, the stored file's text (FR-02, FR-03).

### Scopes the two tabs already hold

- **Statistics:** `effectiveObs` in `components/BirdingStats.tsx`, the whole parsed backup once the shell has painted (`EMPTY_OBS` before). It does not depend on **Count all forms** or **Count escapees**; that is the structural reason FR-11 holds. It is the input Frivolous Lists takes.
- **Species Detail:** `speciesObs` in `components/SpeciesDetail.tsx`, the selected species' rows after the **Show subspecies** fold and the county and date filters. It is exactly the set the page's Comments list draws from (FR-14).

### Shared pieces reused, unchanged

`components/ChecklistLink.tsx`, `components/HotspotLink.tsx` with the host tab's existing `useHotspotSet()` result, `components/ui/Button.tsx`, `lib/formatDate.ts` (`formatDate`), `lib/pageList.ts` (`pageList`, `PAGE_SIZE`), `lib/lifeLists.ts` (`dayKey`, `minuteOf12h`), `lib/paletteFocus.ts` (the focus read-back), `lib/useFilesEpoch.ts`.

## Changes in this feature

### Added

| File | What |
|---|---|
| `frontend/src/lib/allWhitePigeon.ts` | The module that HOLDS the scan: the species key, the rule, the derivation, the verdict memo (sections 2 to 5) |
| `frontend/src/lib/allWhitePigeonCopy.ts` | Every string the feature renders, as constants and builders (section 11) |
| `frontend/src/components/AllWhitePigeonFigure.tsx` | The label, the pressable number, the open state (section 8) |
| `frontend/src/components/AllWhitePigeonView.tsx` | The list of counted reports (section 8) |
| `frontend/src/components/AllWhitePigeonMark.tsx` | The decorative pigeon and sunburst, inline SVG (section 10). The Engineer may fold it into the figure file |
| their `*.test.ts(x)` suites, and `lib/allWhitePigeonCss.test.ts` | section 14 |

### Modified

| File | Change |
|---|---|
| `components/BirdingStats.tsx` | a `loadedEpoch` state set beside `setPhase({ tag: 'ready' ...})`; the figure mounted at The Designer's placement over `effectiveObs` |
| `components/SpeciesDetail.tsx` | the same `loadedEpoch`; the figure mounted at The Designer's placement over `speciesObs` |
| `components/FrivolousListsSections.tsx` | the figure mounted as the section's last item, after Rainbow Connection (design review, 2026-11-28) |
| `frontend/src/globals.css` | one `.sr-awp-*` block, its tokens in `:root` and `[data-theme="dark"]`, its phone declarations inside the established 640px tier |
| `lib/entryChunk.test.ts` | the feature's rows (section 12) |
| `.claude/rules/security.md`, `ui.md`, `bird-names.md` | `paths` and one sentence each (section 15) |
| `docs/HELP.md` | section 15 |

### Unchanged (used, not modified)

`lib/statsBundle.ts`, `lib/statsOffThread.ts`, `lib/statsWorker.ts`, `lib/useStatsBundle.ts` (the worker is not involved, section 7.1); `lib/clearDerived.ts` and `lib/cacheInventory.test.ts`; `lib/storage.ts`, `lib/transport.ts`; the parser; `lib/exoticProvenance*.ts` and `lib/useExoticProvenance.ts`; `lib/tabLayout.ts`; `PRIVACY_POLICY.md`; `src-tauri/**`; `backend/**`.

---

## 1. Data flow, stated once

```
stored backup -> observationsCache (one parse, shared by every tab)
   Statistics:      effectiveObs ----\
                                      allWhitePigeonReports(scope) -> readonly ObservationEntry[]  (counted, in FR-19 order)
   Species Detail:  speciesObs ------/        |
                                              +-- entries.length  = the figure
                                              +-- entries         = the view's list
```

One function, two scopes. The figure is the length of the list the view draws, so the view never counts for itself (FR-17). The entries are the parsed entry objects themselves, not copies.

## 2. The species key (FR-01, Open Question 1)

**Decided: the Scientific Name, read as whitespace-separated tokens.** A report is a pigeon report when the first token is `columba`, the second is `livia`, both compared without regard to ASCII letter case, and the third token, if there is one, is not exactly `x`.

"Token" here is a maximal run of characters that are not whitespace. It is **not** the "word" of FR-04. The difference is load-bearing: read with FR-04's letter-run words, `Columba livia/rupestris` gives `columba`, `livia`, `rupestris` and would pass as a pigeon; read as tokens its second token is `livia/rupestris` and it fails, which is what FR-01 asks.

### 2.1 What eBird writes, checked

Cornell's eBird taxonomy files for 2019, 2021, 2022, 2023, 2024, 2025 and 2026 (`scripts/taxonomy-history-input/`, on this Mac only) hold these rows whose scientific name begins `Columba livia`, and the key answers each as FR-01 requires:

| Category | Common name | Scientific name | Pigeon report |
|---|---|---|---|
| species | Rock Pigeon | `Columba livia` | yes |
| form | Rock Pigeon (Wild type) | `Columba livia (Wild type)` | yes |
| domestic | Rock Pigeon (Feral Pigeon) | `Columba livia (Feral Pigeon)` | yes |
| hybrid (2026 file) | Rock x Hill Pigeon (hybrid) | `Columba livia x rupestris` | no, third token `x` |
| hybrid (2026 file) | Rock x Speckled Pigeon (hybrid) | `Columba livia x guinea` | no, third token `x` |
| slash | Rock/Hill Pigeon | `Columba livia/rupestris` | no, second token |
| slash | Rock/Band-tailed Pigeon | `Columba livia/Patagioenas fasciata` | no, second token |

The three counted names are identical in all seven files. eBird publishes no subspecies group of the species in any of them; a trinomial, if one is ever published, has a third token that is not `x` and is a pigeon report, which is what "every form" means. `Columba sp.` and every other *Columba* fail on the second token.

On the stored backup (read-only, 2026-11-28): 917 of 21,856 rows pass the key (915 `Columba livia (Feral Pigeon)`, 2 `Columba livia`), 0 rows have an empty Scientific Name, 0 rows are named Rock or Feral Pigeon with another scientific name, and the one other *Columba* (`Columba palumbus`, 1 row) fails. These are D-20's figures.

Whether eBird writes the export's common names in the account's name language is still not verified from this repo. The key does not depend on the answer.

### 2.2 The read, bounded

`isPigeonScientificName(scientificName: unknown): boolean`. Not a string: false. Reads at most the first `PIGEON_SCI_SCAN_CHARS` (96, the `BINOMIAL_SCAN_CHARS` precedent in `lib/lifeLists.ts`) UTF-16 code units, in one forward pass with no regex and no native search: skip leading whitespace; match `columba` letter by letter (an ASCII letter folded with `| 32`); require at least one whitespace code unit; match `livia`; then end of the text read is a pass, a non-whitespace code unit is a fail (`liviana`, `livia/rupestris`); skip whitespace; a third token that is the single ASCII letter `x` or `X` followed by whitespace or the end is a fail; anything else is a pass. Whitespace is the five code units of FR-04. A name of another species fails within its first few code units.

### 2.3 How Show subspecies maps onto FR-14 to FR-16

Species Detail groups by common name, never by scientific name: with **Show subspecies** off a report's view is `normalizeSpeciesName(commonName)`, with it on, the raw `commonName`. The feature does not ask which view it is in. Each view's figure is `allWhitePigeonReports(speciesObs).length`, so:

- A view with no pigeon report has a figure of zero and shows nothing (FR-15, D-21). No "is this the pigeon page" test exists anywhere.
- With **Show subspecies** off and English names, `Rock Pigeon`, `Rock Pigeon (Feral Pigeon)` and `Rock Pigeon (Wild type)` fold into the Rock Pigeon view, which then holds every pigeon report and shows the Statistics figure (FR-16). With it on, each form's view shows its own share.
- Every report is in exactly one view in each state of the switch, so with no filter the views' figures sum to the Statistics figure whatever the names are (FR-16's general form). That is a property of one function over a partition and is tested as one (section 14).
- The hybrid and slash views hold no pigeon report and stay silent.
- **Show all forms** and **Show escapees** change which views the selector lists, never a view's figure (FR-14). A birder whose Rock Pigeon is classified escapee-only reaches that view only with **Show escapees** on, while Statistics shows the figure regardless (FR-11). On the local development store Rock Pigeon reads Naturalized, so the view is listed at the defaults.

## 3. The module: `frontend/src/lib/allWhitePigeon.ts`

Pure: no React, no I/O, no clock, no network import. Imports `type ObservationEntry` and, from `./lifeLists`, `dayKey` and `minuteOf12h`. It imports nothing from the exotic-provenance modules, and they do not import it (NFR-08).

```ts
export const ALL_WHITE_COMMENT_SCAN_CHARS = 4096   // the clamp N of FR-10
export const PIGEON_SCI_SCAN_CHARS = 96

export function isPigeonScientificName(scientificName: unknown): boolean          // FR-01, section 2.2

export interface AllWhiteScan {
  readonly matched: boolean
  readonly read: number   // code units the scan consumed before it stopped; never above the clamp
}
export function scanAllWhiteComment(comment: unknown): AllWhiteScan               // FR-04 to FR-10, section 4
export function describesAllWhiteBird(comment: unknown): boolean                  // scanAllWhiteComment(c).matched

export const ALL_WHITE_MARK_RANGES_MAX = 16          // marks drawn in one comment; section 4.8
export type AllWhiteRange = readonly [start: number, end: number]   // [start, end) in code units, inside the clamp
export function allWhitePhraseRanges(comment: unknown): readonly AllWhiteRange[]  // FR-10 as amended, section 4.8

export function isAllWhitePigeonReport(o: ObservationEntry): boolean              // counted report; memoized, section 5.3
export function allWhitePigeonReports(scope: readonly ObservationEntry[]): readonly ObservationEntry[]   // section 5

export function __allWhiteScanCountForTests(): number   // comment scans run so far; tests difference it
```

`read` exists so a test can assert the clamp as work done, with no clock (QA-08). The two exported constants are the only place the two numbers are written; tests read them and never restate them.

## 4. The rule, as an algorithm (FR-04 to FR-10)

A hand-written scanner, one forward pass, no regex anywhere in the module. It is specified as a small state machine so that the answer does not depend on who writes it. Verified on 2026-11-28 with a scratch implementation of exactly this section: all 69 rows of the PRD's acceptance table answer as the table says, and it agrees with the Planner's independent prototype (D-25) on every one of 242,880 generated comments.

### 4.1 Character classes

By UTF-16 code unit `c`, compared as numbers. No class is spelled as a regex class, and no part of the comment is ever passed to `toLowerCase`, `toUpperCase`, `normalize` or `localeCompare`.

| Class | Members |
|---|---|
| LETTER | `0x41` to `0x5A`, `0x61` to `0x7A`. Folded by `c \| 0x20` |
| APOSTROPHE | `0x27`, `0x2019` |
| WHITESPACE | `0x20`, `0x09`, `0x0D`, `0x0A`, `0xA0` |
| HYPHEN | `0x2D`, `0x2010`, `0x2011`, `0x2013` |
| SYMBOL (FR-07) | `0x26`, `0x2F`, `0x2B` |
| OTHER | every other code unit: digits, punctuation, every non-English letter, each half of a surrogate pair, form feed, vertical tab, `U+2014`, `U+2018`, `U+2028`, `U+3000`, the Kelvin sign `U+212A` |

ASCII-only folding is a requirement, not a style. `toLowerCase` maps the Kelvin sign `U+212A` to `k`, so a scanner that lower-cased the comment would read `bac` followed by `U+212A` as the part word `back`. Section 14 has the row that separates the two.

### 4.2 Words and gaps

- A **word** starts at a LETTER and continues while the next code unit is a LETTER, or is an APOSTROPHE whose following code unit is a LETTER. Every lookahead is inside the clamp: a code unit at or past the limit does not exist.
- A word's **text** is its code units folded, with either apostrophe written as `0x27`.
- The **gap** before a word is the run of code units between the previous word's end and its start. Two neighboring words are **joined** when the gap has at least one code unit and every one is WHITESPACE or HYPHEN, and **spaced** when every one is WHITESPACE. The first word of a comment has no previous word.

### 4.3 Word classes

One closed table, built once at module scope as a `Map<string, number>` (a `Map`, so a comment's `constructor` or `toString` is an ordinary miss), from eight lists. The lists are FR-05 to FR-08's and are copied here so the module has one source; in the module each is an array literal (the source row in section 14.1 allows no `split`):

| Class | Words |
|---|---|
| STRENGTH | all, totally, completely, entirely, pure, fully, wholly, solid |
| WHITE | white |
| ALBINO | albino, albinos |
| BIRD | pigeon, pigeons, dove, doves |
| PART | wing, wings, wingtip, wingtips, tail, head, neck, face, crown, nape, throat, breast, chest, belly, back, rump, body, underparts, upperparts, underside, primaries, secondaries, feather, feathers, flight, patch, patches, spot, spots, bar, bars, band, bands, stripe, stripes, streak, streaks, collar, cap, bib, tip, tips, marking, markings |
| DEGREE | mostly, nearly, almost, partly, partially, partial, mainly, largely, predominantly |
| NEG | not, no, non, never |
| CBEFORE | and, off, half, part |

A word's class is found without slicing the comment: while reading the word, its folded code units are copied into a key of at most `MAX_LIST_WORD` characters, where `MAX_LIST_WORD` is the length of the longest listed word, computed from the table (13 today). A word longer than that, or one holding an apostrophe, is never looked up and has class 0. Separately, a word whose last three folded units are `n`, `0x27`, `t` has class NEG (FR-08's "any word ending in n't", either apostrophe).

### 4.4 State

- `limit = min(comment.length, ALL_WHITE_COMMENT_SCAN_CHARS)`, computed before the loop. Nothing at or past `limit` is read.
- The classes of the last three completed words, `c1` (most recent), `c2`, `c3`; `j2` = "w2 joined to w1"; `j3` = "w3 joined to w2".
- The gap since the last completed word: its length, whether it holds an OTHER, whether it holds a HYPHEN.
- `prevNonWs`: the most recent code unit that is not WHITESPACE (0 at the start). Updated as the pass moves, so FR-07's "nearest character before white that is not whitespace" is a read of one variable and never a backward search.
- `pending`: `NONE`, `A` or `C`. A `white` that needs to see what follows it leaves this set.

### 4.5 The pass

For each code unit from 0 to `limit`:

**A gap code unit (not a LETTER).** If it is not WHITESPACE: record it in `prevNonWs` and in the gap flags; then, if `pending` is `A`, the comment matches (nothing spaced can follow `white` now, so no part word can drop it); otherwise clear `pending`. Advance.

**A word.** Remember `prevNonWs` as it stood before the word. Read the word to its end (4.2), classifying it (4.3). Let `prevJoined` and `prevSpaced` describe the gap before it. Then, in this order:

1. **Settle the lookahead.** If `pending` is set: for `A`, the comment matches unless this word is PART; for `C`, the comment matches if this word is BIRD. Clear `pending`. (The gap here is always spaced: a gap is never empty, and a non-whitespace code unit in it already settled or cleared `pending` above. The Engineer may assert `prevSpaced` rather than branch on it.)
2. **Is this word a candidate?**
   - **ALBINO (Family B).** Let `p1` be `c1` if `prevJoined`, and `p2` be `c2` if `prevJoined` and `j2`. The candidate is dropped when `p1` is DEGREE or NEG, or `p2` is NEG. Otherwise the comment matches.
   - **WHITE, and `prevJoined`, and `c1` is STRENGTH (Family A; the candidate starts at w1).** Let `p1` be `c2` if `j2`, and `p2` be `c3` if `j2` and `j3`. Dropped when `p1` is DEGREE or NEG, or `p2` is NEG (FR-08), or when the code unit right after `white` is a HYPHEN and the one after that is a LETTER (FR-06). Otherwise set `pending = A`.
   - **WHITE otherwise (Family C; the candidate starts at this word).** Let `p1` be `c1` if `prevJoined`, and `p2` be `c2` if `prevJoined` and `j2`. Dropped when `p1` is CBEFORE, DEGREE or NEG, or `p2` is NEG, or the remembered `prevNonWs` is a SYMBOL (FR-07, FR-08). Otherwise set `pending = C`.
3. **Shift.** `c3 = c2`, `j3 = j2`, `c2 = c1`, `j2 = prevJoined`, `c1 = this word's class`; reset the gap.

**At the end of the text read.** The comment matches when `pending` is `A` (a strengthened `white` needs nothing after it); otherwise it does not.

The pass returns at the first match. `read` is the index it stopped at.

### 4.8 Where the surviving phrases lie (FR-10 and FR-18 as amended at the design review, 2026-11-28)

`allWhitePhraseRanges(comment)` is the same pass with one difference: where 4.5 says "the comment matches" it records the surviving candidate's range and carries on, to the clamp. It shares 4.5's code (one implementation with a collect flag, not a second scanner), so the two cannot disagree: `allWhitePhraseRanges(c).length > 0` exactly when `describesAllWhiteBird(c)`.

- **A range is `[start, end)` in code units of the comment as stored.** Family A: from the first letter of the strengthener (w1) to the end of `white`. Family B: the word. Family C: from `white` to the end of the bird word. The pass already knows each word's start and end, so nothing is searched for and no slice is taken.
- **Ascending and disjoint by construction, and every `end` is at most the clamp.** A `white` directly after a strengthener is only ever a Family A candidate (4.6), so "all white pigeon" yields the one range "all white"; two ranges always have a gap between them, because two words do. The view still skips a range that starts before the previous one ended, as a guard and not an expected case.
- **At most `ALL_WHITE_MARK_RANGES_MAX` ranges; the pass stops when it has them.** This is the second bound the content cannot inflate: without it a clamp-length comment of repeated phrases would set its own number of marked runs per entry. A phrase past the clamp or past the bound is drawn unmarked; the report still counts.
- **Called only by the view, for mounted entries, once per entry per mount** (memoized on the comment string in the entry's component). The count never calls it: `isAllWhitePigeonReport` keeps the first-match pass and the verdict memo holds one boolean per entry, so section 6.3's figures for the count stand. The mark's cost is at most the clamp per mounted entry, and mounted entries are bounded by section 8.3.
- Non-text, empty and unmatched comments return the one shared empty array; nothing throws.

### 4.6 What follows from it, stated so nobody has to derive it

- A `white` directly preceded by a strengthener is only ever a Family A candidate. When that candidate is dropped, the same `white` is not then tried as Family C: "Almost all white pigeons." does not match, and neither does "Not all white pigeons".
- A strengthener that is not joined to `white` leaves `white` free to be a Family C candidate: "all, white pigeon" matches through Family C.
- The weakener chain is two words deep and each link must be joined: "no, albino" matches; "not really albino" does not; "not really quite albino" matches (the negation is three back, M-29's boundary).
- An apostrophe is part of a word only between two letters, so `white's` is one word that is not `white`, and the `'` of `birds'` is an OTHER that breaks a join.
- Missing, empty, whitespace-only and non-string comments return `{ matched: false, read: 0 }` or the count of whitespace read; nothing throws (FR-10).

### 4.7 The clamp, and a comment longer than it

`ALL_WHITE_COMMENT_SCAN_CHARS` is **4,096** UTF-16 code units, the PRD's floor (D-27). The longest species comment in the stored backup is 670, the longest on a pigeon 365, so the clamp is 6 and 11 times the longest seen. Nothing measured argues for a different number: the cost at the clamp is about 0.05 ms a comment at its worst (section 6.3).

**The rule on a comment longer than N is exactly the rule on its first N code units.** That one sentence fixes every edge, and each is a test row:

| Case | Answer |
|---|---|
| a phrase whose last code unit is at index N minus 1 | found |
| a phrase that starts at index N or later | not found; the report is not counted |
| a word cut by the limit (`...all whi` ends at N, `te` follows) | read as the cut word; no match |
| `all white` ending at N, then ` tail` or `-winged` past it | matches: context past N is not read |
| a matching comment of any length | listed in the view in full (FR-18); only the rule is clamped, never the display |
| a comment of 1,000,000 code units | `read` is at most 4,096 |

The clamp is by code unit, so it can fall between the two halves of a surrogate pair. Both halves are OTHER, so the answer is the same either way.

## 5. The derivation

### 5.1 `isAllWhitePigeonReport(o)`

False unless `o` is a non-null object, `isPigeonScientificName(o.scientificName)` is true, and `o.speciesComments` is a non-empty string. Then the remembered verdict if there is one, else `scanAllWhiteComment(o.speciesComments).matched`, remembered. The species key is checked first, so a report of another species never has its comment read (FR-02, NFR-04).

### 5.2 `allWhitePigeonReports(scope)`, and the order (FR-19)

One pass over `scope` collects the counted reports in scope order, computing one numeric sort key per counted report, once:

- `day = dayKey(o.date)` (`lib/lifeLists.ts`: exactly `YYYY-MM-DD`, month 1 to 12, day 1 to 31, else `null`).
- `minute = day === null ? null : minuteOf12h(o.time)`.
- `key = day === null ? -1 : day * 2048 + (minute === null ? 0 : minute + 1)`. It stays an exact integer (below 2.1e11).

Then one sort of the counted reports: larger `key` first; then `submissionId` ascending by plain code-unit comparison (`<`, never `localeCompare`, whose order depends on the device); then the report's position in `scope`. So: newest date first; within a date, a later time first and reports with no readable time after those with one; undated reports after every dated one (FR-19); and two rows equal in all three (two forms of the pigeon on one checklist) keep file order, since both scopes preserve it. The result for a given stored file is identical on every draw and every platform.

`dayKey` and `minuteOf12h` are the bounded reads Life Lists orders by (its schema's S1 and S2: 10 and 8 characters at most, no regex), so the two tabs order two reports of one day the same way.

The returned array is new on each call; the entries in it are the parsed objects. Fields the view reads from an entry: `date`, `time`, `submissionId`, `speciesComments`, `location`, `locationId`.

### 5.3 The verdict memo

`const verdicts = new WeakMap<ObservationEntry, boolean>()` at module scope. A comment is scanned at most once per parsed entry, whichever tab asks first and however often a filter changes.

- **Lifetime, stated at the definition:** keyed weakly on entry objects, which only `observationsCache` holds; when a save, replace or clear drops the parse, the entries and their verdicts go with it. It holds booleans, never text. It is an in-memory derivation, so it takes no row in `lib/clearDerived.ts` and `cacheInventory.test.ts` needs no change (the `WeakMap` memos in `lib/paletteLocations.ts` and `lib/alphaCodes.ts` are the shipped precedents).
- **Why it exists:** on a file built to be hostile, a re-draw would otherwise repeat the whole scan on every keystroke in the Species Detail date filter (section 6.3: 1,258 ms against 2.3 ms). On a real backup it changes nothing a person can see.
- **What it also gives:** the two surfaces read the same verdict for the same entry object, and CI gets a work count that needs no clock ("a re-draw scans nothing").

## 6. Security declaration: the scans, their bounds, their measured cost

Declared here, before the build, under `.claude/rules/security.md` (v1.0.23, v1.0.30, v1.0.52). The `paths` entries the build adds are in section 15.

### 6.1 Reads over user-file text this feature adds

| Id | Read | Where | Primitive | Bound, and where it is enforced |
|---|---|---|---|---|
| W1 | The species key over `scientificName` | `isPigeonScientificName` | one forward hand loop, `charCodeAt` only | 96 code units, enforced inside the function |
| W2 | The rule over `speciesComments` | `scanAllWhiteComment` | one forward hand loop, `charCodeAt`, one `Map.get` per word of at most 13 characters | 4,096 code units, enforced inside the function before the loop |
| W3 | The pass over the scope | `allWhitePigeonReports` | one `for` over the array, W1 per row, W2 at most once per entry | the scope's length. **Not clamped here:** the bound is the parse's, which is the upload cap in `lib/uploadGuard.ts`; an iCloud pull is not capped by design. Clamping rows would make the figure wrong, so the pass is linear in whatever the app holds |
| W4 | The order | `allWhitePigeonReports` | `dayKey` (10 units), `minuteOf12h` (8 units), one sort | keys computed once per counted report; the sort is n log n in counted reports, and its comparator reads two numbers and, on a tie, two submission ids. The tie-break's cost grows with the ids' length, which the parser does not bound; the security review measured at most 86 ms for it on a 100 MB file made for the purpose (added 2026-11-28) |

| W5 | The mark's ranges over `speciesComments` (added at the design review, section 4.8) | `allWhitePhraseRanges`, called by the view per mounted entry | W2's pass, continued past the first survivor | 4,096 code units and 16 ranges, both enforced inside the function; mounted entries bounded by section 8.3; one slice per run at reported indices, at most 33 runs |

Beyond W5, no read is added in the view beyond what its shared parts already do per mounted entry (`formatDate`'s anchored prefix pattern on `date`, `ChecklistLink`'s and `HotspotLink`'s anchored id gates), and the view mounts a bounded number of entries (section 8.3).

### 6.2 Linearity argument

W2 is the one that matters. Every loop iteration consumes at least one code unit and the index never moves back. A code unit is examined by the main loop once, and at most once more as a one-step lookahead (the apostrophe test, the hyphen-letter test). There is no backward scan: what a candidate needs from before it is the three-word ring and `prevNonWs`, carried forward. There is no native search (`indexOf`, `lastIndexOf`, `includes`, `search`, `split`, `match`, `replace`), so no call whose absence case runs to the end of the string; no slice of the comment; no pattern built from comment text; no quantifier at all. Per word there is one `Map.get` on a key of at most 13 characters, far under the 16,383-character point at which V8 hashes a string by its length alone, and the table's keys are the module's own constants. Work is therefore bounded by a constant per code unit read, and code units read are bounded by the clamp.

The same holds for W1 with a bound of 96. W3 touches each row once. The `WeakMap` is keyed on objects, not strings.

Allocations: per word, one key of at most 13 characters; per call, one result array and one key array no longer than the counted reports, which are no more than the rows. Nothing is sized from a number read out of the file's content.

### 6.3 Measured cost, per draw and per re-draw

**Replaced by the Engineer on 2026-11-28 (section 17, D-81).** The first two blocks below are measured on the SHIPPED module, `frontend/src/lib/allWhitePigeon.ts` bundled unchanged to plain ESM with the repo's rolldown, Node 24.18.0 on the same Apple M1 Pro, one process with nothing else running, wall clock with process CPU time beside it. "First draw" calls on fresh copies of the entries so the verdict memo holds nothing; "re-draw" calls again on the same copies. The two blocks after them (the hostile ceiling and the row-heavy legs) are still the Architect's scratch-implementation figures, method as first written: a scratch implementation of sections 2, 4 and 5, wall clock with CPU time beside it (they agreed within 1% on every leg).

**The stored backup** (21,856 rows; 917 pigeon reports; 57 with a species comment; 3,568 code units read in all; 10 counted; the shipped module reads exactly the Architect's figures). Median of 31, wall clock (CPU time in brackets):

| Scope | First draw | Re-draw |
|---|---|---|
| Statistics, the whole backup | 0.36 ms (0.41) | 0.27 ms (0.29) |
| Species Detail, the pigeon view (917 rows) | 0.087 ms (0.087) | 0.036 ms (0.037) |
| Species Detail, a view of another species (606 rows) | 0.006 ms, 0 comments scanned | the same |

**One comment at the clamp.** 1.9 to 13.0 ns of CPU per code unit depending on content, so 7.7 to 53 microseconds for 4,096 code units; the worst content is still a run of short listed words (`no no no`, 53.1 microseconds), then `all white tail `, `nearly all white ` and `white ` (about 51). A comment of 1,000,000 code units costs what a 4,096 one costs, within 4% on every shape: 7.8 to 53.2 microseconds across thirteen hostile shapes (one unbroken run of letters, of hyphens, of whitespace, of commas; `white `, `all `, `not `, `nearly all white `, `all white tail `, `a `, `isn't `, a 13-letter near-miss word and `no `, each repeated to the full length), `read` equal to 4,096 in every one, none matching. Each figure is the best of 9 batches of 2,000 calls.

The sort's CPU quotient (the local-only row in `lib/allWhitePigeon.test.ts`, 2,000 against 20,000 counted reports on fresh entries, best of 25): 10.79 and 11.03 on two runs against the row's limit of 26.06, with a same-input control reading 1.01 and 1.04.

**A file that spends a whole upload cap on pigeon comments of clamp length, worst content** (the hostile ceiling: code units read equal the cap). Median of 5:

| Cap | Rows | First draw | Re-draw |
|---|---|---|---|
| 64 MB (Mac, iPhone, iPad) | 16,384 | 812 ms | 1.1 ms |
| 100 MB (web and Pi, Windows) | 25,600 | 1,258 ms | 2.3 ms |

Android's 80 MB cap lies between the two and was not measured separately.

**Row-heavy legs.** Median of 5 (first, re-draw) and of 7 (doubling):

| Shape | First draw | Re-draw |
|---|---|---|
| 300,000 rows of another species | 3.5 ms | 3.2 ms |
| 300,000 pigeon rows, a short near-miss comment | 225 ms | 36 ms |
| 300,000 pigeon rows, every one counted (300,000 sorted) | 230 ms | 145 ms |

Doubling from 75,000 to 600,000 rows, without the memo: the near-miss leg read 42.7, 86.6, 176 and 346 ms (2.03, 2.04 and 1.96 a doubling); the all-counted leg, sort included, 40.4, 81.6, 170 and 353 ms (2.02, 2.09, 2.07); rows of another species 0.57, 1.20, 2.39 and 4.60 ms.

**What the figures mean.** On a real backup the feature costs well under a millisecond a draw on either tab. A real export at a cap is about 300,000 rows of which a few percent are pigeons and a few percent of those are commented, so it sits beside the "another species" row: a few milliseconds. The ceiling, a file made to be nothing but clamp-length pigeon comments, costs one pass of about 0.8 to 1.3 seconds on this Mac the first time either tab derives the figure after a load, and milliseconds on every draw after. A phone is slower by a factor this schema did not measure. That ceiling is linear, is paid once per loaded file, and is stated as a residual rather than engineered away (section 7.1, D-33).

## 7. Where it runs

### 7.1 Decision: the main thread, in a memo, on both surfaces

`useMemo(() => allWhitePigeonReports(scope), [scope])`, keyed on the scope array's identity, exactly as every Species Detail derivation and Frivolous Lists already are. NFR-04's "never in a render body" is read as QA-33 tests it: a re-render with unchanged inputs runs the rule zero times, which the memo gives and the verdict memo gives a second time.

**Not the Statistics worker.** `StatsBundle`, `BUNDLE_FIELDS`, `isStatsBundle` and `computeStatsBundle` have no diff, so the "absence inside the object, never a `null` member" rule is not engaged. The reasons: the view needs the entries, and a bundle member would send up to rows-many comment strings through a structured clone that does not keep string sharing; Species Detail has no worker, so the worker could serve one surface of two; and the measured main-thread cost on real data is 0.7 ms.

**No timer, no frame callback, no effect that stores a derived value.** The derivation is synchronous, so nothing begun before a file change can be drawn after it, and the deferred-work generation rule (CLAUDE.md, v1.0.73) is not engaged. If the build adds deferred work that stores something derived from the parse, it owes that capture.

### 7.2 Statistics

- Scope: `effectiveObs`. It is `EMPTY_OBS` until the shell has painted, so the scan rides the tab's existing deferred pass (NFR-04), and it is independent of both header switches (FR-11). The figure never reads the stats bundle, `filteredObs`, `excludedNames` or anything from `useExoticProvenance` (D-09).
- The memo lives in whichever component The Designer's placement puts the figure in: `FrivolousListsSections` (which already receives `effectiveObs`) or `BirdingStats`. Either way the figure sits inside the part of the tab that renders only once the statistics are computed, so it is absent from the shell, the setup state, the loading state and the load-error state with no code of its own (FR-23).
- `isHotspot` comes from the `useHotspotSet()` call `BirdingStats` already makes.

### 7.3 Species Detail

- Scope: `speciesObs`. A filter, species or **Show subspecies** change produces a new array and so a new derivation over that view's rows only, in which no comment already judged is scanned again.
- `isHotspot` comes from the tab's existing `useHotspotSet()` call; `filtered` is the tab's existing `hasLocationFilter` (FR-21).

### 7.4 Freshness: the feature draws nothing while the tab is reloading (FR-23, FR-24, FR-25)

Each tab's load effect records the files epoch it ran under, in a `loadedEpoch` state set in the same batch as `setPhase({ tag: 'ready', ... })`. Then, in render:

```
fresh = phase.tag === 'ready' && loadedEpoch === <the epoch the effect depends on>
```

(`filesEpoch` from `useFilesEpoch()` in `BirdingStats`; the `filesVersion` prop in `SpeciesDetail`, which is the same number.) The feature (label, number, mark, view, and the quiet line if The Designer chooses one) renders only while `fresh`.

Why a tab-level fact and not something the feature works out for itself: Statistics reloads in place, keeping the old figures on screen until the new parse lands, and an upload of the Macaulay export moves the same epoch without replacing the observations array, so "the scope array changed" is not a usable signal. The epoch moves the instant the stored file changes; `loadedEpoch` catches up only when the tab's own reload has finished. Between the two the feature is absent, which is what stops a list from a file no longer stored being on screen (FR-25's first sentence) and stops the feature drawing anything in a loading state (FR-23).

### 7.5 Why the two figures cannot disagree at the defaults

One function; one verdict per entry object, shared through `observationsCache`'s single parse; and scopes that are, at the defaults, the same rows (Statistics: every row; Species Detail with **Show subspecies** off and no filter: a partition of every row by folded common name). FR-16 is then arithmetic, and section 14 tests it as a property over a generated partition as well as on the two tabs.

## 8. The view's data contract

The surface type, placement, label and animation are The Designer's. This section fixes what any surface receives and must do.

### 8.1 What the figure component is given

```ts
interface AllWhitePigeonFigureProps {
  entries: readonly ObservationEntry[]          // allWhitePigeonReports(scope): counted, ordered. The ONLY source of the number
  fresh: boolean                                // section 7.4
  filtered: boolean                             // Species Detail: a county or date filter is set (FR-21). Statistics: false
  isHotspot: (locId: string | null | undefined) => boolean   // the host tab's existing useHotspotSet() result
  surface: 'statistics' | 'species-detail'      // placement and class hooks only; never a branch in what is counted
}
```

The figure is shown when `fresh && entries.length > 0`. Otherwise the component returns `null`: no element, no reserved space (FR-13, FR-15). The one exception is The Designer's to choose: if Statistics carries the quiet line of FR-13, it is drawn when `fresh`, `surface` is `'statistics'` and `entries.length` is 0, and it holds no digit, no button and no mark. The stated number, the accessible name's number and the view's stated number are all `entries.length`; no component computes a count another way (FR-17, QA-16).

### 8.2 An entry, as drawn

| Part | From | Rule |
|---|---|---|
| Date and checklist link | `ChecklistLink submissionId={o.submissionId} label={formatDate(o.date) \|\| UNDATED_LABEL}` | The shared component gates the id: a junk id renders the label as plain text with no anchor and no URL (FR-20). `formatDate` returns `''` for a date it cannot read, so the fallback label keeps the link from being an icon with no words |
| Location, if shown | `HotspotLink locId={o.locationId} name={o.location} isHotspot={isHotspot(o.locationId)}` | The existing rule: a link only for a public hotspot whose id passes the gate (FR-18) |
| Comment | `o.speciesComments` split at `allWhitePhraseRanges(o.speciesComments)` (section 4.8) into text children and `<mark>` elements, inside a block with `.sr-wrap-anywhere` | Plain text, whole, never clamped or ellipsized. No `dangerouslySetInnerHTML`, no markup parsing, no entity decoding: what is drawn is what the rule read (D-35), and the runs joined in order equal the stored comment exactly. A `<mark>` holds one text child and nothing else; its look is an underline with the app's text color and no fill, so it is not carried by color alone (the design spec has the tokens). React keys for the runs are their index. The one place the comment is sliced is here, at indices the rule reported, at most `2 * ALL_WHITE_MARK_RANGES_MAX + 1` runs |
| Time | available as `o.time`; not shown by default | If The Designer shows it: `formatClock12h(minuteOf12h(o.time))` from `lib/lifeLists.ts` |

The list is a `ul` with `role="list"` and one `li` per mounted entry. React keys and any DOM id or ARIA reference are the entry's index under one `useId()` prefix, never a date, an id or any comment text (NFR-05).

### 8.3 How many entries are mounted (NFR-04)

`pageList(entries, shown)` from `lib/pageList.ts`: the first 100 (`PAGE_SIZE`), and one `Button` that reveals the next 100. **There is no "Show all".** Mounted entries are therefore at most `100 * (presses + 1)` and never a function of the file alone; 1,000 entries are reached in nine presses, and the stated number is always the whole figure (FR-19). `shown` resets to 100 whenever the view opens. One entry's text is not bounded: FR-18 forbids shortening it, as on the page's existing list.

If The Designer instead narrows Species Detail's existing Comments list, that list's shipped paging applies (10, then all of that species' comments), and its own newest or oldest sort replaces FR-19's order while the user has changed it (D-23).

### 8.4 Open and close

`pressed` is one piece of component state. In render:

```
visible = fresh && entries.length > 0
open    = pressed && visible && showing      // `showing`: the host tab is the active tab; required for a dialog or sheet (section 9)
```

and when `pressed` is true while `open` is false, `pressed` is cleared during render (React's documented adjustment, the shape `useMapFullscreen` uses), so a view that closed for a reason of the data's never springs open again by itself.

| What happens | Result |
|---|---|
| The user closes it (Escape, a close control, the backdrop) | closed; focus returns to the number that opened it (FR-22) |
| A filter, species or **Show subspecies** change leaves the figure above zero (possible only where the surface leaves those controls reachable) | the list is the new `entries` in the same render; it stays open |
| The same change takes the figure to zero | closed and unmounted in that render |
| The files epoch moves (a save, a replace, a clear, an iCloud arrival) | `fresh` is false in that render: the list is gone at once and the view closes. It does not reopen when the reload lands; the number is there to press again (D-37) |
| The tab stops showing (a Search result, any route) | a dialog or sheet closes, releasing its Escape listener, its focus trap and any scroll lock (NFR-10) |

**Focus after a close the user did not ask for.** The number may itself be unmounting, so focus goes to `<main id="sr-main">` (always present, never inert, the house final fallback in `lib/paletteFocus.ts`) and is read back. With `ModalDialog` that is `fallbackFocus`, which the shell uses because the number is no longer in the document by the time its closing phase ends. For a surface with no trap, a layout effect that sees the view close this way with `document.activeElement` on `<body>` sends focus to `<main>`. Focus is never left on `<body>` (FR-25).

## 9. Constraints each candidate surface carries (for The Designer)

**Any surface.**
- Every button through `Button`, every link through `ChecklistLink`, `HotspotLink` or `Link`; no raw `<button>` or `<a href>` (`lib/tabOrderCoverage.test.ts` fails one). A plain `Button` needs no roster row.
- Every color a `var(--sr-*)` token defined in both themes. A hover look inside `@media (hover: hover)`, with any not-when-inert guard inside `:where()`.
- Layout by class, never inline `display` or `flex` values; phone declarations inside the established 640px block in `globals.css`, never a new block ahead of it.
- WCAG 2.1 AA at 320 px and 200% text. The comment block needs `.sr-wrap-anywhere`: a comment can be one unbroken run.
- The number's `Button` meets the 44 px posture on the phone tier (`.sr-touch-target`).
- Nothing above the Chromium 111 floor without a fallback: no CSS nesting, no `@starting-style`, no `animation-timeline`, no `linear()` easing, no `light-dark()`. The Android WebView needs nothing else; the feature mounts no frame.
- The SVG mark is sized by its own class, never by `.x svg` or `.x > svg` (`mapFabCascade.test.ts` rejects that shape), and needs `display: inline-block` or a flex parent, because preflight makes every `svg` a block.

**A dialog (`components/ui/ModalDialog.tsx`).** What the shell gives: one close path for Escape, the backdrop and its buttons; a focus trap that re-queries per Tab; focus returned to the opener or to `fallbackFocus`. What it does not give, and this view would need:
- It is sized for confirmations: `max-width: 420px`, `max-height: 80vh` with its own `overflow: auto`, and a required `actions` row. A list of comments at 420 px is narrow on a desktop.
- It takes no page scroll lock. On a phone the dialog would scroll inside a page that still scrolls, which FR-22 forbids, so a dialog needs a lock that is held only while the tab is showing and released on every close path.
- Its Escape listener and trap stay armed while its tab is hidden unless `open` includes `showing` (8.4). That needs a read of the tab-showing context, which is the feature's one possible entry-chunk change (section 12).
- It keeps its children mounted for about 130 ms while it fades out, so on a data-change close the entries must already be absent from what it is given (8.4 does this).
- It is drawn inline in the tab, not through a portal, so it hides with its tab.

**A sheet.** The same four points, plus: a surface fixed to the bottom edge pads its bottom and both sides for the safe area, each `.sr-ios-app` rule with an `.sr-android-app` twin, and it joins `bottomSurfaceSideInsets.test.ts`. A capped sheet keeps any must-reach control in a foot outside its scroll area.

**An in-page expansion.** No trap, no scroll lock, no listener on the document, no tab-showing read, nothing on the entry chunk; the page is the only thing that scrolls. The number carries `aria-expanded` and `aria-controls` (an index-keyed id), and a region collapsed by CSS rather than unmounted needs `inert` while closed. On Species Detail the filters stay reachable while it is open, so the list follows them live (8.4, second row). On Statistics the section it sits in unmounts while the tab recomputes, which closes it.

**The existing Comments list, narrowed.** The cheapest: no new surface. It exists on Species Detail only, so Statistics would still need one of the others or would send the reader across tabs. It brings that list's keyword filter, sort and "Show all", which FR-19 says the view does not have (D-23 allows it as that list's own controls).

## 10. The animation (FR-27, NFR-06, NFR-07)

Inline SVG drawn by the app, CSS only: no library, no image, no font, no script fetched.

- **Decorative:** `aria-hidden="true"`, `focusable="false"`, `pointer-events: none`, in a box of fixed size so neither its arrival nor its play moves anything.
- **The still frame is the base style.** Every keyframe set animates from other values to the base (`from` only, or a `backwards` fill on a delayed part), so removing the animation shows the still frame with nothing else to do.
- **Reduced motion is `animation: none` on every animated part, written in the feature's own block.** The global rule in `globals.css` is not enough here: it shortens durations to 0.001 ms, which is not the "none or zero-length" QA-27 reads, and it leaves delays in force, so a staggered part would wait in its pre-animation state.
- **One finite play:** `animation-iteration-count: 1`, and the longest delay plus duration at most 5 s. Only `transform` and `opacity` are animated. Opacity moves in one direction on every part, so no part alternates between light and dark; a transform may leave and return to rest (the head nod), which changes no luminance.
- **Tabs and display.** A CSS animation does not run inside a `display: none` tab and starts from its beginning when the tab is displayed again (CSS Animations Level 1). So with no script at all the mark never moves while its tab is hidden, and it plays once each time the tab is shown. The second half is within FR-27's wording and is a choice The Designer should make knowingly.
- **What starts it, three options and their cost:**
  1. On mount, pure CSS. On Statistics the foot of the page is usually off screen at that moment, so the play would mostly go unseen.
  2. When the figure scrolls into view: one `IntersectionObserver` in the mark's component, disconnected after the first play and on unmount. An element in a hidden tab never intersects, so this is tied to the tab showing by construction. No scroll listener. This is Open Question 8's default.
     **Built (design review, 2026-11-28):** option 2 for the first play, once per mount of the figure, and one more play on each press of the number that opens the view, by adding the same playing class to the one mark in the row. The mark is rendered by the figure, never by the view. A press that hides the view, a filter change and paging add no class. Option 3's head-of-view mark is not built.
  3. When the view opens: pure CSS on a mark at the head of the view.
  To play once and not again on a return to the tab, the playing class is removed on `animationend` (component state; no timer).
- **Theming:** the bird's fill, its edge and the sunburst are new tokens (`--sr-awp-*`) in `:root` and `[data-theme="dark"]`. The bird's shape needs an edge of at least 3:1 against what it borders in each theme; a parse-the-tokens test holds it (section 14), and built-app screenshots confirm it.

## 11. Copy: `frontend/src/lib/allWhitePigeonCopy.ts`

Every string the feature renders is a constant or a builder here, so QA-29's sweep can generate its corpus from the module: the label, the explanatory line, `numberAccessibleName(n)` ("1 all-white pigeon report, show it" / "{n} all-white pigeon reports, show them"), the view heading, `entryCountText(n)`, the view note, the scope sentence, the optional Statistics quiet line, `UNDATED_LABEL` (default "Date not recorded"), and `showNextLabel(nextCount, total)`. The PRD's defaults stand until The Designer rewords them. No em dash, American spelling, the serial comma, tab names from `TAB_LABELS` (NFR-12). It is a separate module from the rule so the scan module holds no copy and the copy sweep holds no scanner.

## 12. Chunking (NFR-08)

`SpeciesDetail` and `BirdingStats` are both `lazy()` in `App.tsx`. Every new module is imported statically by those two tabs (or by `FrivolousListsSections`, which only `BirdingStats` imports) and by nothing else, so the bundler places them in a chunk the two tab chunks share, loaded with whichever tab opens first. Nothing of the feature is reachable from `App.tsx`'s static graph.

`lib/lifeLists.ts` gains two importers. It is already shared by four lazy chunks and already asserted off the entry graph (`LIFE_LISTS_OFF_ENTRY`); it stays off, because both new importers are lazy. The Engineer records a build A/B of the entry file and the modulepreload set.

**`entryChunk.test.ts` rows**, negatives first, then the positive legs that make them live:
- each of `lib/allWhitePigeon.ts`, `lib/allWhitePigeonCopy.ts`, `components/AllWhitePigeonFigure.tsx`, `components/AllWhitePigeonView.tsx`, `components/AllWhitePigeonMark.tsx` is off the App static closure;
- the closure from `components/SpeciesDetail.tsx` and the closure from `components/BirdingStats.tsx` each reach all of them;
- the closure from `lib/allWhitePigeon.ts` reaches no `transport`, `storage`, `lib/tauri/*`, component, `lib/exoticProvenance*.ts` or `lib/useExoticProvenance.ts`; and the closures from `lib/exoticProvenance.ts`, `lib/exoticProvenanceCache.ts` and `lib/useExoticProvenance.ts` do not reach `lib/allWhitePigeon.ts` (QA-35);
- no chart or map library is added to either tab by these files.

**Two honest footnotes to "nothing is added to the entry chunk".** NFR-08 is read as the property those rows hold: no module of the feature on the entry graph.
1. The stylesheet is one file loaded at first paint, and the feature's rules join it as every feature's do. That is CSS, not the JavaScript entry graph the guard walks.
2. If the view is a dialog or a sheet, it must know its tab is showing. Both tab panels are already wrapped in `MapTabShowingProvider`, but the context is module-private in `lib/useMapFullscreen.ts`, which is on the entry graph. Exporting one read of it (`export function useHostTabShowing(): boolean`) adds an export to the entry file, measured by the same A/B. An in-page expansion needs none of this.

## 13. Network posture and seams, confirmed

No third-party request, no new endpoint or host, no request moved between components (NFR-01). The feature calls no `transport` or `storage` method. On the web and Pi build the only requests the steps cause are the lazy chunk the app serves itself. Location links read the `useHotspotSet()` result each tab already built, so the view issues no `/map/hotspot-region` request the same steps did not issue before. `ChecklistLink` opens eBird only on the user's press and owns its click dispatch in the Tauri apps. `PRIVACY_POLICY.md`, the Content Security Policy and `http:allow-fetch` have no diff. Nothing is written through the `storage` seam or to `localStorage`.

## 14. Test and guard plan

Rows are data-driven. No committed test, guard or fixture reads `data/ebird-backup.csv` or holds a sentence from it; every fixture sentence is written fresh or generated. Non-ASCII characters in suites are written as `\uXXXX` escapes, and after writing a suite through an editing tool the Engineer greps it for the literal characters.

### 14.1 `lib/allWhitePigeon.test.ts`: the rule

| Row group | Content |
|---|---|
| The seam's failure return, first in the file | missing, `undefined`, `null`, a number, an object, an array, `''`, whitespace only: no match, nothing thrown (N-01, N-02) |
| The acceptance table | two arrays of `[id, comment]`, M-01 to M-31 and N-01 to N-38, each asserted under its id with `it.each`. N-10 with `\u0027` and with `\u2019`; N-27 with `&`, `/` and `+`, spaced and tight |
| Every list word (QA-06) | generated: each STRENGTH, BIRD, PART, DEGREE, NEG and CBEFORE word doing what its requirement says, in lower, upper and mixed case, with each joiner. The lists are read from the module's table through a test export or restated once and compared for equality as sets, never as counts |
| Near words | `tall`, `small`, `overall`, `albinoid`, `albinism`, `pigeonhole`, `nearlyish`, `whitewashed`, `whiter`, `whites`, `white's` do not behave as the listed word |
| Class members, one by one | each of the 5 whitespace units joins; each of the 4 hyphens joins; each of the 2 apostrophes makes an n't word; each of the 3 symbols drops Family C. And the neighbors that are NOT members do not: `\u000c`, `\u000b`, `\u2009`, `\u202f`, `\u2028`, `\u3000`, `\u200b` are not whitespace; `\u2014`, `\u2012`, `\u2212`, `\u00ad` are not hyphens; `\u2018`, `\u02bc` and the backtick are not apostrophes |
| ASCII-only folding | `all white bac\u212a` matches (the Kelvin sign is not `k`); a Cyrillic `\u0430ll white` and a fullwidth `\uff41ll white` do not match |
| One survivor is enough (QA-07) | for each family, a dropped candidate and a surviving one in either order; any N-table sentence appended after a matching sentence leaves it matching |
| Section 4.6's consequences | "Almost all white pigeons." no; "Not all white pigeons" no; "all, white pigeon" yes; "no, albino" yes; "not really albino" no; "not really quite albino" yes |
| The ranges (section 4.8, QA-08 as amended) | for every M-row, `allWhitePhraseRanges` is non-empty and each range's text is the phrase the row names; for every N-row it is empty; over the generated corpus `ranges.length > 0` equals `describesAllWhiteBird`; ranges ascend, do not overlap or touch, and end at or before the clamp; "all white pigeon" is the one range "all white"; a clamp-length comment of repeated phrases returns exactly `ALL_WHITE_MARK_RANGES_MAX` and stops reading there; the seam's failure inputs return the empty array |
| The clamp (QA-08) | the six cases of section 4.7, built from `ALL_WHITE_COMMENT_SCAN_CHARS`; and for each, `describesAllWhiteBird(s) === describesAllWhiteBird(s.slice(0, N))` |
| Hostile comments (NFR-03), as work | the twelve shapes of section 6.3 at 2N first, then at 1,000,000: `read <= N`, and `read === min(length, N)` when nothing matches. A multi-megabyte comment; a delimiter flood; a whitespace flood; `white ` repeated; a strengthener repeated; a weakener repeated |
| Prototype names and non-text | `constructor white pigeon`, `__proto__ albino`, `toString valueOf hasOwnProperty`; an entry whose `scientificName` or `speciesComments` is a number, `null` or an object |
| Source rows | with comments stripped, and the strip proven on a planted sample: the module holds no character above `0x7F`; no regex literal and no `RegExp`; none of `indexOf`, `lastIndexOf`, `includes`, `search`, `split`, `match`, `replace`, `slice`, `substring`, `toLowerCase`, `toUpperCase`, `normalize`, `localeCompare`; the word table is a `Map`. The suite itself holds none above `0x7F` either |

### 14.2 The symmetric difference (NFR-13, QA-09, D-26)

Over a generated corpus (weakener, filler, strengthener, joiner, core word, follower, crossed; then each in three letter cases), with the two baselines defined in the test only: L is `/all-white|albino|totally white/i`, W is `/white|albino|leucistic/i`.

- **Rule yes, L no** is non-empty and is represented by every M row whose L column is "no".
- **L yes, rule no** is non-empty and is represented by every N row whose L column is "yes".
- **Rule yes, W no** is empty: asserted as a subset relation over the whole corpus.
- **W yes, rule no** is non-empty and is the N table.

No total is typed into the test. For the record, the scratch generator on 2026-11-28 gave, of 80,960 comments: 29,402 rule-yes and L-no; 1,242 L-yes and rule-no; 0 rule-yes and W-no; 49,280 W-yes and rule-no.

### 14.3 The species key, the derivation, the work counts

| Row | Content |
|---|---|
| QA-01 | the seven Cornell names of section 2.1, plus lower case, extra and leading whitespace, `\u00a0` between the tokens, `Columba`, `Columba liviana`, `Columbalivia`, `Columba livia xanthops` (a pigeon report: the third token is not exactly `x`), `''`, a non-string. One fixture parsed through `parseEbirdObservations` whose pigeon rows carry non-English common names gives the same figure as the same rows with English names; a row named Rock Pigeon with another scientific name is not counted |
| The wrong tokenizer | `Columba livia/rupestris` is not a pigeon report. This row names the implementation it rejects: FR-04's letter-run words applied to the name |
| QA-02 | an all-white phrase only in `checklistComments` is not counted; an all-white species comment on another species is not counted and costs zero scans |
| QA-03 | counts of 1, 20 and `null` give 3; two counted rows on one submission id give 2 |
| Order (QA-18) | newest first; a later time first within a day; a report with no readable time after those with one; an undated report last and still counted; ids by code unit; rows equal in all three keep scope order. The shuffled-fixture leg uses rows that differ in at least one key |
| Work counts, which gate CI | through `__allWhiteScanCountForTests()`, differenced: over generated backups of n and 10n reports the scans equal the number of pigeon reports with a non-empty comment, computed from the generator; a second call over the same entries scans 0; a derivation over a subset already judged scans 0; a subset never judged scans exactly its own pigeon-commented rows |
| The partition property (FR-16) | for a generated scope and any partition of it by a key function, the parts' counted lengths sum to the whole's |
| Timing, local only | one CPU quotient through `frontend/src/test/cpuTiming.ts` on the all-counted leg, whose pass sorts, with the limit `2 x (rows ratio) x log2(large) / log2(small)`; behind `SR_SKIP_LOCAL_ONLY_TIMING`, never with a raised limit. Nothing in this feature gates GitHub on a clock |

### 14.4 Components (jsdom) and the two tabs

| Row | Content |
|---|---|
| QA-11, QA-12, QA-14 | the number is a `Button` whose name carries the number; singular at 1; Enter and Space open; at zero, and while not `fresh`, the component renders no element |
| QA-16 to QA-20 | the stated number, the mounted items and `entries.length` agree (mounted items are `min(total, shown)`: the Tester asserts the list's item count against that, and the stated number against the total); a 4,000-character comment is whole in the DOM; a comment holding `<b>`, `<img onerror>` and `&amp;` appears as those characters and creates no element; a junk id gives plain text and no anchor; the scope sentence shows only when `filtered` |
| The mark (QA-17 as amended) | a counted comment's entry holds a `mark` whose text is the phrase; the entry's `textContent` equals the stored comment; a comment with `<b>all white</b>` creates only text nodes and marks; a comment whose phrase lies past the clamp is drawn whole and unmarked; a re-render of the list does not call `allWhitePhraseRanges` again for a mounted entry (work count) |
| Hostile render | a comment holding quotes, spaces and a newline produces no id or key containing its text; ids are the index under one prefix |
| The mounted bound | with 1,000 entries, 100 items mount; each press adds 100; there is no control that mounts them all |
| QA-24 | with the view open, moving the files epoch removes every entry in that render and closes the view; focus ends on an element in the document that is not `<body>`; after the reload lands the figure is the new file's and the view is closed. See the flag in section 18 for how this differs from QA-24 as written |
| QA-25 | storage-seam and `localStorage` spies record no write; a fresh mount starts closed |
| QA-10, QA-13, QA-15, QA-22, QA-23 | on `BirdingStats` and `SpeciesDetail` with fixtures, in per-feature suites beside the existing ones; QA-10's spy shows nothing from the escapee controller is called |

### 14.5 Stylesheet guards: `lib/allWhitePigeonCss.test.ts`

Parsing the real `globals.css`: every color in the `.sr-awp-*` rules is a `var(--sr-*)` token defined in both themes; every selector that sets an animation has `animation: none` under `prefers-reduced-motion: reduce`; iteration count is 1 and delay plus duration is at most 5 s, computed from the declarations; the keyframes animate only `transform` and `opacity`; any hover rule sits inside `@media (hover: hover)`; the phone declarations sit inside the established 640px block; no rule sizes the mark through a bare `svg`; a parse-the-tokens contrast row holds the bird's edge at 3:1 or more in both themes (the `milestoneContrast.test.ts` pattern).

### 14.6 Existing guards

- `lib/cacheInventory.test.ts`: **no change, and that is the expected result.** It inventories durable stores and their clear-path rows; this feature has none. The verdict memo is in-memory, weakly keyed on the parse, and holds no text.
- `lib/tabOrderCoverage.test.ts`, `lib/inlineStyleShorthand.test.ts`, `lib/controlRegisters.test.ts`, `lib/newTabLinkDispatch.test.ts`, `lib/mapFabCascade.test.ts`, `lib/scrollLeakCss.test.ts`: scan the whole tree or stylesheet, so the new files are covered with no new row provided they follow section 9. `ChecklistLink` is the only anchor the view draws, so the view adds no new-tab site of its own.
- `lib/exoticProvenanceGraph.test.ts`: no change; the separation is asserted in the `entryChunk.test.ts` rows.

### 14.7 Mutations the Engineer runs before calling the suite done

Each must turn a named row red: fold with `toLowerCase`; whitespace as `/\s/`; FR-04 words for the scientific name; a negation window of one, and of three; a two-word window for degree words; reading one code unit past the clamp, and stopping one short; "last candidate wins" in place of "one survivor"; trying Family C after a dropped Family A; `localeCompare` for the id tie-break (a source row, since Node cannot show the difference); dropping the species-key check before the comment read (the zero-scans row). One mutation no behavior row can see is stated in the suite as such: an object literal in place of the `Map` leaves every answer unchanged, because an inherited member has no class bits, so the source row is what pins it.

### 14.8 Built-app probes (the Tester's)

One probe under `website/tools/verify/`, in Chromium and WebKit, both themes, at 320 px and at 200% text, on a generated fixture: QA-21, QA-26, QA-27, QA-28, QA-31, QA-34, QA-36. It answers every eBird-backed path inside the browser and counts those requests before it loops (v1.0.62). Text and overflow readings are taken in Inter through `SR_VERIFY_FACE_DIR` as well as in SF, and name their face (v1.0.77). QA-37 is a local reading of the built app on the stored backup, never a committed test.

## 15. Rule files, Help, held copy, version

**`.claude/rules/security.md`**, in the same change: `paths` gain `frontend/src/lib/allWhitePigeon*.ts` (the module that holds W1 to W4, and its suites) and `frontend/src/components/AllWhitePigeon*.tsx` (they render user-file comment text and mint index-keyed ids over rows derived from the backup, which a `ui.md` gate does not discharge). One sentence naming the four reads, the two clamps and where each is enforced, and that the row count is the parse's bound, not this module's. The existing modules the declaration relies on are already gated, checked file by file: `lib/lifeLists.ts` (`frontend/src/lib/lifeLists*.ts`), `components/ChecklistLink.tsx`, `components/HotspotLink.tsx`, `lib/pageList.ts`.

**`.claude/rules/ui.md`**: `paths` gain `frontend/src/lib/allWhitePigeonCopy.ts`, as the other copy modules are listed. The components are already under `frontend/src/components/**`. Text: one sentence that a decorative animation's still frame is its base style and its reduced-motion rule is `animation: none` in its own block, because the global rule leaves delays in force.

**`.claude/rules/bird-names.md`**: one sentence that this figure identifies its species by the Scientific Name's first two whitespace tokens and never by a common name, with the slash example. `paths` gain `frontend/src/components/AllWhitePigeon*.tsx` only if The Designer's wording names the species, in which case it renders through `<BirdName>`.

**`.claude/rules/testing.md`, `docs-and-website.md`, `maps.md`**: no `paths` change. The suites and the probe fall under existing globs.

**`docs/HELP.md`** (the Engineer's, in the same change, no approval stop): under `## Statistics`, in `### Frivolous Lists` or in a subsection of its own if The Designer gives the figure one; and under `## Species Detail`. The six things FR-29 lists, stated as properties and never as this backup's count.

**`ACCESSIBILITY.md`**: its Reduced Motion paragraph stays true (this animation does not move at all under the setting, which is within what it says). No edit.

**Held copy**: none is written by the build. At the deploy stage at most one proposed sentence for the Statistics section, held in this folder for the user's yes (FR-30).

**Version**: the six-file set, the lockfile and the three per-processor changelog files are the Deployer's, prepared at the deploy stage and committed as the release commit after the user's yes, as 1.0.74 to 1.0.77 were. `main` carries 1.0.77, so this is the next patch at ship time. The Engineer bumps nothing and writes no versioned `CHANGELOG.md` entry.

## 16. Open questions closed here

| PRD question | Answer |
|---|---|
| 1. Is the Scientific Name the key that does not move? | Yes, read as whitespace tokens (section 2, D-30). Checked against seven years of Cornell's files and the stored backup. No English-name fallback exists |
| 6. Location in each entry (technical side) | Costs nothing: `HotspotLink` with the host tab's existing hotspot set, no request added. Whether it is shown is The Designer's; the default stands |
| 7. Marking the matched phrase (technical side) | **Built (design review, 2026-11-28), as section 4.8 and section 8.2 state it; where this row and those sections differ, they hold.** As first written: Not built. If asked for: `AllWhiteScan` gains the surviving candidates as `[start, end)` code-unit ranges (A: strengthener to `white`; B: the word; C: `white` to the bird word), the scan stops returning at the first survivor, and the view splits the plain text at those indices into text nodes and `<mark>` elements. A phrase past the clamp is not marked. That is an amendment to FR-10 and FR-18 |
| 8. What starts the animation (technical side) | **Settled at the design review (2026-11-28): in view once per mount, and on each press that opens the view (section 10).** Three options with their costs in section 10. Without script it plays once per showing of the tab |
| 2, 3, 4, 5, 9 | The Designer's, the user's or the deploy stage's. Unchanged |

## 17. Measured here, and owed by the Engineer

Measured here: section 2.1 (the key on Cornell's files and the backup), section 4 (the table and the prototype agreement), section 6.3 (cost), and that 0 of the backup's 2,036 species comments hold an HTML entity while raw `<` and raw apostrophes are present (D-35).

Owed by the Engineer, each recorded in the build's notes:
1. Sections 6.3's first two blocks repeated on the shipped module, same method, with the date; the figures here replaced.
2. The build A/B of the entry file and the modulepreload set (section 12).
3. The mutation table of 14.7, each mutation and the row it turned red.
4. A grep of every new suite for literal non-ASCII characters after writing it.
5. `npm run typecheck` and `npm run build` before any push; the full vitest suite once, since `entryChunk.test.ts` and the rule files' guards pin text other suites read.

## 18. Flags for the run

1. **FR-25 and QA-24 cannot hold as written, and the design takes D-22's own reversal.** FR-25 asks the open view to re-derive in place when the new file's figure is above zero. The new file is parsed asynchronously, and for that time the view could only show the old file's entries (which FR-25's first sentence forbids) or draw something of the feature in a loading state (which FR-23 forbids). So the design closes the view the moment the files epoch moves and does not reopen it (section 7.4, 8.4, D-37). It needs a one-line amendment to FR-25 and to QA-24's first leg; D-22 names this as its reversal. Not a blocker for the design stage.
2. **The hostile ceiling is a main-thread pass of about 1.0 to 1.5 s on this Mac, once per loaded file** (corrected by the security review, 2026-11-28, on the shipped module: about 0.96 s at the 64 MB cap, 1.2 s at 80 MB and 1.5 s at 100 MB; the worst content is a repeated 13-letter listed word at 58 to 61 microseconds a comment, above section 6.3's 53; this flag first read "0.8 to 1.3 s") (section 6.3), for a file that spends a whole upload cap on clamp-length pigeon comments. Linear, declared, and left as a residual for the security review to weigh (D-33).
3. **`&amp;` is unverified.** The rule reads the comment as the export wrote it. If eBird ever writes an ampersand as `&amp;`, FR-07's symbol test would miss it and "gray &amp; white pigeon" would count. The backup holds no ampersand of either form in 8,199 comments across both columns; it does hold raw `<`, so the export does not escape ASCII punctuation. (Corrected by the security review, 2026-11-28: the export does write some characters as numeric entities, the ones outside the Basic Multilingual Plane such as emoji, and leaves ASCII punctuation raw. The rule cannot be affected by such an entity; the view draws it as the entity's text, as Species Detail's existing Comments list does.) The list is the audit (D-35).
4. **NFR-08's "nothing is added to the entry chunk"** is held as "no module of the feature on the entry graph". A dialog or sheet surface adds one exported read of an existing context to a module already on that graph (section 12).
