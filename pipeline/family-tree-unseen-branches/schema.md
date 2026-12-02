# Schema: Family Tree Unseen Branches

**Feature:** family-tree-unseen-branches
**Date:** 2026-11-28
**Stage:** 3, The Architect (hands-off: the path is declared here and proceeded on, nobody was asked)
**Source:** `strategic-brief.md`, `prd.md` (45 FRs, 13 NFRs, 44 QA rows; Open Questions 10 and 11 are decided here, 8 and 9 are prepared for The Designer)
**Extends:** `pipeline/family-rollups-and-tree/schema.md`, called **the prior schema** below. Its section numbers are written "prior 9.2". Everything in it that this document does not amend stands as written and is carried forward by reference.
**Decisions:** `decisions.md` D-26 to D-39, and D-57 on for the amendment below, each with its reason and what would reverse it.
**Amended:** 2026-11-28, after the user's design review (`decisions.md` D-52), The Planner's errand (D-53) and the final `design-spec.md` (D-54). The user took every recommendation, so this document now states the one route that is built. The amendments are made in place: sections 3, 4.1, 5, 6.4, 6.5, 6.6, 7, 9, 11, 12, 13, 14 and 15. Nothing was re-measured and nothing outside them was re-opened.

## Path

Incremental (extending the existing data layer: the bundled family asset changes shape, from version 2 to version 3, through its one generator; one new validated key joins the settings document; the model, the find index and the tree's node data gain optional members; the table gains a row plan. No route, host, store, capability or policy entry is added, and nothing derived is stored).

## Architect assessment

> **Architect assessment: Incremental**
>
> Prior `schema.md` files exist and this feature changes two things a schema owns: the shape of the bundled family asset (eBird's own spelling of each species' common name and each species' code join it, FR-10) and the settings document (one new key, FR-02). Everything else is a pure in-memory derivation and the way the table mounts rows. It is not Frontend Only because a bundled build-time asset with a fail-closed generator and a CI equivalence check is regenerated. Proceeding on this assessment per the hands-off run.

## What was settled by reading the code and by measurement

Each is returned as a flag in the hand-back. Figures carry their date and how they were read.

1. **The asset is regenerated, and today the generator's revision check passes.** Read 2026-11-28: one request to the generator's own URL, with no key, saved to the session scratch area and never to the repo, then `planTaxonomyRun` run over it against the committed snapshot with nothing written. It returned `codes-only` (the live taxonomy's five maps equal the committed snapshot's, version 2029), and the family asset it would write today is byte-equal to the committed one. So the Engineer's run is expected to write. Section 2.4 says exactly what the check does and what happens if eBird moves before that run.
2. **Bundling the codes makes the off-list codes resolve unnecessary.** Each species' code rides the regenerated asset, so turning the option on records nothing at the transport seam. This is D-19's own reversal condition, and the PRD now says the same (D-40). Section 3 states "no request" in the PRD's precise form: the option's own setting write and the marks' two favicon images are set apart.
3. **The table cannot hold the line at world size by a stylesheet rule alone.** Measured here in the built app (section 6.1): with every family open, a Names change, a Sort change, a view switch and Collapse all each block far past 150 ms in WebKit, and a Sort change is quadratic in the rows mounted, in both engines. The route is a row plan that bounds every commit in code, with `content-visibility` beneath it for layout.
4. **`content-visibility` is not in WebKit before 18**, which the iPhone and iPad apps run on iOS 16 and 17 and the Mac app runs wherever the system's WebKit is older. The fallback, its cost and the one limit it carries (only the table's Expand all withheld while the option is on, the user's choice, D-52) are in section 6.6.
5. **The real-engine harness under `website/tools/verify/` reads the asset's lowercase keys**, so it must change in the same commit as the asset, and it sits under `website/`. The user's yes for that edit is given (D-52; section 12).

---

## Current schema state (cumulative, after this feature)

SnowRaven has no database. Its data layer is the documents under `AppLocalData/data/` (mirrored by the web/Pi backend), the bundled build-time assets, and the pure `lib/` modules that derive what the UI shows. The prior schema's "Existing data used by this feature" table stands. After this feature:

| Part | State |
|---|---|
| `frontend/src/assets/ebird-families.json` | **Version 3** (section 2): every order, family and genus with each species' place, each species' common name **as eBird spells it**, its epithet, and its **species code**; the authored order names, the derived genus names, the extinct list. One lazy chunk, off the entry chunk, within the budget its core declares |
| Settings document (`data/settings.json`, web/Pi `settingskv`) | The tab's keys are `familyTreeRegion`, `familyTreeView`, `familyTreeNames` and, new, **`familyTreeOffList`** (section 5), plus the `family-tree` flag in `chartTipDismissed` |
| `FamilyIndex` (`lib/familyTreeAsset.ts`) | Gains `names` and `codes`, per species by taxonomic sequence; `bySpecies` is keyed on the lowercase of each name, computed when the index is built |
| `WorldCounts`, `FamilyModel` (`lib/familyTreeModel.ts`) | `WorldCounts` gains `extinctOnRoster`. The model gains optional members, present only where they apply (section 4), so the option-off model is 1.0.77's field for field |
| `FindIndex` (`lib/familyTreeFind.ts`) | Rows gain an optional `off` member; the match keeps its caps and gains an on-list-first order inside each rank (section 8) |
| `DrawnTree` (`lib/familyTreeLayout.ts`) | Gains a set-back flag per node; the mounted clamp is unchanged (section 7) |
| The table's mounted rows | Governed by a row plan (`lib/familyTreeRows.ts`, new, section 6): every commit mounts, re-renders or removes a bounded number of species rows, for any file |
| Stores, `clearDerived.ts`, `cacheInventory.test.ts`, routes, hosts, CSP, `http:allow-fetch`, `ITEM_SUBDIRS` | Unchanged. Nothing derived is stored (NFR-05) |

## Changes in this feature

### Added

1. `frontend/src/lib/familyTreeRows.ts`: the table's row plan, a pure planner (section 6.3).
2. Settings key `familyTreeOffList` (section 5).
3. Two named predicates in `frontend/src/lib/platformGates.ts`: `tableSkipsOffscreenLayout()`, the engine capability the table's route relies on, and `expandAllLimitNamesIos()`, which picks the wording of the withheld control's reason (section 6.6).
4. Optional members on existing shapes: `SpeciesLeaf.off`, `FamilyModel.offList`, `FamilyModel.recordedOffList`, `FindRow.off`, `Mark.off`.

### Modified

1. `scripts/lib/ebirdFamiliesDerive.mjs` and its `.d.mts`: asset version 3 and its checks (section 2). `scripts/build-ebird-taxonomy.mjs`: no logic change (it already writes the family asset in both modes).
2. `frontend/src/assets/ebird-families.json`: regenerated at version 3, by the generator only.
3. `frontend/src/lib/familyTreeAsset.ts`, `familyTreeModel.ts`, `familyTreeFind.ts`, `familyTreeLayout.ts`, `familyTreeSettings.ts`, `familyTreeCopy.ts`, and the components under `frontend/src/components/familyTree/`.
4. `frontend/src/test/familyTreeCorpus.ts` and `website/tools/verify/verify-family-tree.mjs`: both read the asset's species strings and must follow version 3 in the same commit as the asset (section 12 for the second).
5. `globals.css` (the table's containment rules, and the set-back look's rules as the design spec gives them, which add no token), the rule files, the runbook and `docs/HELP.md` (section 11).

### Unchanged (used, not modified)

Every backend file, every `lib/tauri/` service, `transport.ts`, `storage.ts`, `clearDerived.ts`, `lib/lifeLists*.ts`, `lib/exotic*.ts`, `lib/alphaCodes.ts`, `lib/speciesCode.ts`, `components/BirdName.tsx` (`hasEntry` false is its shipped form), `SpeciesLinks.tsx`, `ToggleSwitch.tsx`, `lib/useMapFullscreen.ts`, `frontend/src/assets/ebird-taxonomy.json` and its backend twin, `ebird-countability.json`, `ebird-taxonomy-history.json`, `src-tauri/**`. `ebird-alpha-codes.json` is rewritten by the same generator run with only its `generated` date moved (section 2.4). No dependency is added.

---

## 1. Data flow, as amended

The prior schema's section 1 stands. Three lines change:

```
readSaved(familyTreeRegion, familyTreeView, familyTreeNames, familyTreeOffList) -> validated or default

once per files epoch
  W1   worldCounts(index, firsts)           O(S + asset families)   now also marks the extinct species on the unfiltered roster

per Region, Year, Media, Include Escapees, provenance or OPTION change
  A1   buildFamilyModel(..., offList)       O(S + asset species)    no row visit; one build per change

per model, Names or codes change, in bounded steps
  R1   nextRowStep(plan, want, ...)         at most EXPAND_CHUNK_SPECIES rows mounted or re-rendered and
                                            TEARDOWN_CHUNK_ROWS rows removed per commit (section 6)
```

The option is one more input of A1 (FR-11). Both views still render from the one `FamilyModel`. A change of the option reads no stored file and runs no pass over the observations or the ML rows (NFR-04).

---

## 2. The family asset, version 3 (PRD Open Question 10, FR-10, NFR-06)

### 2.1 Decision: the asset carries eBird's spelling and the species codes

Chosen among the bundled sources:

| Route | What it costs | Verdict |
|---|---|---|
| **The family asset regenerated with the cased name in place of the lowercase key, and one code per species** | The asset's gzipped size goes from 66% to 84% of its budget (figures below). The generator runs under its revision check | **Chosen** |
| The cased names only, codes by a `/taxonomy/codes` post | A request of about 0.85 MB and an answer of about 1.0 MB each time the option is first turned on in a session (849,751 and 1,013,614 bytes, built from the committed assets, 2026-11-28). Neither transport caps that body (`CodesRequest.species` is an unbounded list on the backend, and the desktop service takes any array), so the post would have needed batching and a cap it does not have today. Both transports answer it from a live taxonomy when online, which FR-10 keeps out of the off-list tree | Declined |
| The bundled snapshot loaded when the option turns on | A 1,786,813-byte chunk (473,452 gzipped) the web/Pi frontend does not otherwise download, parsed on the main thread at the moment of the toggle, and a reversal of the prior schema's finding 3 | Declined |
| The alpha-code asset | It holds lowercase names and four-letter codes; it has neither the spelling nor the species code | Not a source |

**Measured on a prototype** built in the scratch area from the committed asset and the committed snapshot (2026-11-28, Node 24; bytes raw, gzipped, brotli). The Engineer's generator output is the figure of record, read by the guard from the file:

| Shape | Raw | Gzipped | Brotli | Share of `FAMILIES_GZIP_MAX_BYTES` |
|---|---|---|---|---|
| Committed (version 2, lowercase keys) | 449,967 | 134,387 | 112,220 | 66% |
| Cased names in place of the keys | 449,967 | 136,146 | 112,993 | 66% |
| Cased names, codes inline as a third element per species | 560,940 | 178,546 | 149,953 | 87% |
| **Cased names, codes as one parallel array (chosen)** | 560,950 | 171,722 | 141,202 | 84% |

On the same read: every species' cased name differs from its key by case alone, and lowercasing it gives the key back for all of them, including the ones that hold a non-ASCII character; the longest name is within the core's `SPECIES_NAME_MAX`; every code passes the species-code shape.

The budget is not raised. What is left of it is the stated cost of this route: a taxonomy growth of the size eBird's annual updates have brought fits many times over, and the guard reads the size from the file, so the day it does not fit is a red generator run and a red CI row, never a silent overrun. **Reversal:** the generator's run, or a later refresh, exceeding the budget. The fix then is the route's own first alternative for the codes only (the codes dropped from the asset and resolved by a capped, batched post), which is a PRD change to FR-37's count.

### 2.2 Shape

```
{
  "v": 3,
  "version": "<the snapshot's version>",
  "orders":  [ [orderName, orderCommonName, [family, ...]], ... ],
  "extinct": [ commonName, ... ],
  "codes":   [ speciesCode, ... ]
}
family = [ familyCode, familyComName, familySciName, living, [genus, ...] ]
genus  = [ genusName, [ commonName, epithet, commonName, epithet, ... ] ]
      or [ genusName, [ ... ], genusCommonName ]
```

- `commonName` is the response's `comName`, byte for byte: eBird's capitals, hyphens, apostrophes and marks (FR-10). No casing rule exists at build time or at run time.
- `codes[i]` is the species code of the i-th species in the flattened taxonomic sequence, so `codes.length` equals the species count. A parallel array compresses better than a third element per species (the table above) and leaves the genus tuples' shape as it is.
- `extinct` lists species by the same spelling the genus lists use.
- Everything else is version 2's, unchanged: arrays in taxonomic sequence, `living`, no `generated` date, the same bytes for the same taxonomy.
- Version 2 never coexists with version 3 in a build: the loader accepts exactly `v === 3`, and the asset and the loader change in one commit (section 13).

### 2.3 The generator's core and its checks

`scripts/lib/ebirdFamiliesDerive.mjs`: `FAMILIES_ASSET_VERSION = 3`; `deriveFamilies` writes `comName` as given and builds `codes` in the same single pass. `genusCommonName` is unchanged (it already reads eBird's own capitals from the response). The prior schema's checks G1 to G7 and F1 to F11 stand with these amendments and additions; each still returns messages, and one message stops the whole run with nothing written (prior FR-03):

| # | Check | Where |
|---|---|---|
| G1 (amended) | Also: every species row has a non-empty string `comName` and `speciesCode` | generator |
| F1 (amended) | `v` is 3 | both |
| F2 (amended) | The flattened species names, each lowercased, equal `Object.keys(snapshot.byCom)` as a set in both directions, with no duplicate among the names as written and none among their lowercase forms | both |
| F3, F7 (amended) | Read the snapshot through the lowercase of each name | both |
| F6 (amended) | Every `extinct` member is, exactly as spelled, a species name of the asset | both |
| F11 (amended) | Compares against `genusCommonName` over the genus's names as the asset holds them; F12 is what holds those to the snapshot | both |
| **F12** | Every species name equals `snapshot.byCode[snapshot.byCom[name.toLowerCase()]]` exactly: the spelling is the snapshot's, character for character | both |
| **F13** | `codes` is an array of strings whose length is the species count, with `codes[i] === snapshot.byCom[names[i].toLowerCase()]` for every i, and no code twice | both |

The species-code SHAPE is held where it is already declared. In a generator run every code of the five maps passes `codeShapeViolations` before the family asset is planned, and F13 holds the asset's codes equal to those. In CI, `familiesAsset.test.ts` asserts that every code in the committed asset passes the runtime `SPECIES_CODE_RE` (`lib/speciesCode.ts`), read from that module and never restated: the house rule that a bundled asset feeding a URL builder is pinned at CI over the whole asset (`security.md`, v1.0.29). At run time `SpeciesLinks` gates on the same expression, as it does for every code.

`familiesAsset.test.ts`'s independent re-derivation (prior 3.3) is extended, without calling the core: its own loop walks the asset, lowercases each name, and compares the spelling with the snapshot's `byCode` name and the code with the snapshot's `byCom` code; fixture rows name a lowercase word after a hyphen, a capital after a hyphen, an apostrophe and a lowercase particle, read from the committed asset by property (a name matching each shape exists and equals the snapshot's), never as typed-in birds. Mutation rows, each restored byte-identical: one name's case changed, one name's hyphen changed, one code swapped with its neighbor, one code removed, one code given a `/`, `codes` shortened by one, `v` set back to 2. `familiesGenerator.test.ts` gains one mutation per amended and added check, each asserting `stop` and an empty write plan.

### 2.4 What the revision check does, and the stop that goes to the user

The asset is written only by `scripts/build-ebird-taxonomy.mjs`, from its one response, under the revision check, which this feature does not touch (prior 3.4, prior FR-01 to FR-07). There is no second entry point, no flag, and no path that writes the asset when the five maps differ.

**As read 2026-11-28** (finding 1 above): the plan returns `codes-only`. In that mode the script writes exactly two files: the family asset, and `ebird-alpha-codes.json`, whose content is unchanged and whose `generated` field takes the run's date. The Engineer commits what the generator wrote, confirms the alpha-code asset differs from HEAD in that one field and nothing else (a JSON comparison with the field removed), and records both in `decisions.md`. The snapshot twins, the countability corrections and the history asset are not written and stay byte-identical. `VERSION` and `CACHE_KEY` do not move. `UNMATCHED_JOIN_VERSION` is not raised: the escapee join reads nothing this run changes.

**If the plan returns `stop`** (eBird changed a map between today and the Engineer's run, as it did between 2026-11-03 and 2026-11-21): nothing is written, and the Engineer stops and raises it. The choice between a snapshot refresh first (the runbook's steps 3 to 9 as a mid-year refresh, a taxonomy data change of its own) and anything else is the user's, as prior Open Question 15 was. It is not worked around: no bootstrap from a saved response, no hand edit of the asset, no edit of the check. Everything in sections 3 to 13 is independent of which way that goes; only the asset's commit waits.

The run needs `EBIRD_API_KEY` in the environment, loaded as the runbook's step 4 says, confirmed by presence or length and never printed.

The genus-name read-through (prior 3.5) is a step of every generator run. With the taxonomy unchanged the report lists no new or changed name; the Engineer records that it was read and what it listed.

---

## 3. Codes for off-list species (FR-36, FR-37): no request

**Decision: the number of `/taxonomy/codes` posts the option adds is zero.** An off-list species' taxon code is `index.codes[seq]`, read by integer index from the bundled asset. Nothing is posted for it, in any session, on either transport.

- **At the transport seam the option adds nothing, in either direction.** With the option off the transport records are exactly 1.0.77's, with the same name set in the one codes post (prior 8.4), because that effect is not touched. With the option on the set is identical: the one post for the world roster's names, once per distinct roster, carrying no off-list species' name. Turning the option on or off records nothing at the seam.
- **"No request" is stated in the PRD's precise form (FR-37, QA-32), because a bare "zero requests in the browser" would fail on a correct build.** Two things are set apart and counted apart:
  - **The option's own setting write** (section 5) goes through the `storage` seam like the tab's other remembered settings. In the native apps that is a local file and no request. In a browser on the self-hosted web version and on a Pi it is one write to the user's own server per change, by the route the Region, view and Names writes already use, plus the read at load with the others. It is the one request a toggle may cause there, it is first-party, and it carries the boolean and nothing else.
  - **The marks' two favicon images.** An off-list species' marks load the same two images every mark loads (`SpeciesLinks.tsx`), from the same two addresses, which carry no name and no code. They are the existing image loads prior FR-51 already sets apart, they follow the rows that are on screen, and no other image address is requested in either option state.
- Beyond those two, turning the option on or off, opening an empty family, making an off-list species active and a Find reveal of one each cause zero requests of any kind.
- An on-list species keeps its code from the roster post (`codeFor(leaf.name)`), so an on-list row is byte-identical to 1.0.77's in every state, including while that post is pending or failed. An off-list row's marks never wait on a request and are present offline.
- The two sources agree by construction where they overlap: F13 holds the asset's code equal to the snapshot's `byCom`, which is what the desktop service and the backend answer from when offline. Online they answer from a live taxonomy; a species eBird has since renamed can then resolve differently for an on-list row, which is today's behavior and is not changed.

**The PRD now says the same** (The Planner's errand, `decisions.md` D-40): FR-36, FR-37, QA-14, QA-31 and QA-32 read the asset's code and the identical transport record. QA-31's hostile-name row keeps its subject on the roster post it already covers.

`familyTreeNetwork.test.ts` keeps "transport is called exactly once" unedited, which is now also the proof that the option added no call at the seam. The browser half (QA-32) is a leg of the real-engine harness: every backend path answered in the browser and counted, the setting write counted as the one allowed request of a toggle, and image loads counted apart and held to the two favicon addresses.

---

## 4. The model (FR-05 to FR-11, NFR-04)

### 4.1 Rule: every new member is optional and present only where it applies

QA-03 compares the option-off model, byte for byte, with a golden captured before this feature. So no member is added that an option-off object would carry. The option-off model has the same keys, in the same order, with the same values as 1.0.77's.

```ts
export interface SpeciesLeaf {
  readonly name: string      // on the list: the roster's own name. Off the list: index.names[seq], eBird's spelling
  readonly sci: string
  readonly seq: number
  readonly kinds: number | null   // off the list: always null (no media state, FR-14)
  /** Present, and true, only on a species that is off the list. */
  readonly off?: true
}
export interface FamilyModel {
  // ... 1.0.77's members, unchanged ...
  /** Present, and true, only when the model was built with the option on (`input.offList`). It is what
   *  the views read to choose the option's wording (the genus line, the tree's counts, the still's name). */
  readonly offList?: true
  /** Present, and true, only when the option is on AND an off-list species can be one the birder has
   *  recorded: Region, Year or a Media constraint is off its default, or Include Escapees is off and
   *  the escapee reader dropped at least one name of the current scope (FR-31). */
  readonly recordedOffList?: true
}
export interface WorldCounts {
  // ... unchanged ...
  /** Per species: 1 where eBird marks it extinct and a name of the unfiltered roster places on it. */
  readonly extinctOnRoster: Uint8Array
}
export interface ModelInput {
  // ... unchanged ...
  /** The option, as it applies: the stored or chosen value AND a non-empty unfiltered roster (FR-35). */
  readonly offList: boolean
}
```

- **On the list or off it** is the leaf's `off` member (FR-11): `leaf.off !== true` is on the list.
- **An empty branch** is read directly from the model's counts, which FR-11 allows: a genus, family or order node with `seen === 0`. One exported predicate, `isEmptyBranch(node)`, is the only place that test is written; neither view compares `seen` with zero for this purpose itself. In the option-off model no node has `seen === 0`, so the predicate is false everywhere there.
- **The world set** of a family is its species `s` with `index.extinct[s] === 0 || world.extinctOnRoster[s] === 1`. This is prior FR-04's count as a set: `worldCounts` already adds one to a family for each such extinct species, and it now records which ones in the same loop.

### 4.2 `buildFamilyModel`, amended

Step 1 (the loop over the scope's names) is unchanged, with one addition: it notes whether it dropped a name for being a confirmed escapee.

Step 2 (the one walk of the index in taxonomic order) emits, for each species `s`:

- its on-list leaves exactly as today, where `nameAt[s]` is set (with any case-variant names after the first, as today);
- otherwise, when `input.offList` is true and `s` is in its family's world set, one leaf `{ name: index.names[s], sci: scientificNameOf(index, s), seq: s, kinds: null, off: true }`;
- otherwise nothing (an extinct species the birder has not recorded is never in the model).

A genus is emitted when it holds at least one leaf; a family when it holds at least one genus; an order when it holds at least one family. With the option on that is exactly "at least one species at or beneath it is in a world set" (FR-05), so a family whose world count is zero and an order with no family above zero are absent, and a wholly extinct family is present in every control state once the unfiltered roster holds a species of it.

Counts are summed as today, over on-list leaves only: `genus.seen`, `family.seen`, `order.seen`, the media figures. Two sums change form and not value: `order.familiesSeen` counts the order's families with `seen > 0`, and the headline's `seen.families` and `seen.orders` count families and orders with `seen > 0`. In the option-off model every emitted family and order has `seen > 0`, so the values are 1.0.77's. `world.*`, `unplaced`, `notSingleSpecies`, `mediaShown` and `filtered` do not read the option.

`offList` and `recordedOffList` are set as their comments say. With the option off both are absent.

**FR-06 holds by construction:** which leaves exist depends on the index, the world counts and `offList`, none of which a filter moves; a filter only decides whether a species' leaf is the on-list one or the off-list one.

**FR-35:** the tab passes `offList: chosen && base.firsts.size > 0`, so a birder with no countable species gets the option-off (empty) model in both option states and the empty sentence replaces the views. **FR-34:** the tab's "nothing to draw" test becomes `model.seen.species === 0 && model.orders.length === 0`, which is 1.0.77's test whenever the option is off, and false when the option is on over a non-empty unfiltered roster; the prior FR-34 sentence then renders as a standing line above the view. The full-screen hook's `active` follows the same test.

### 4.3 Cost, stated (NFR-04)

One model build per option change, and no file pass.

- Per roster name: the loop of step 1 (one `Set.has`, one tally read, one length read, one `toLowerCase` of at most `PLACE_KEY_MAX` code units, one `Map.get`), and for an on-list leaf one more tally read in the walk. **At most 2 units of work per roster name.**
- Per asset species: one visit in the walk (one `nameAt` read, at most two typed-array reads, at most one leaf allocated). **Exactly 1 visit per asset species**, in both option states: the walk already visits every asset species today.

`modelWork` gains two counters, `rosterVisits` and `assetVisits`. The guard (`familyTreeLinearity.test.ts`, a work count, CI) asserts over a generated corpus at N and 10N names, option on and off: `assetVisits` equals the asset's species count read from the index, `rosterVisits` is at most twice the scope's names, `builds` moves by exactly one per option change, and no pass counter of `familyTreeScope.ts` or of Life Lists moves on an option change. A filter change with the option on costs what it costs with the option off plus the off-list leaves' allocation, which is linear in the asset's species.

The unplaced sort (prior T6) is unchanged. The option adds no sort.

### 4.4 Row totals

`rowCount(family)` is the sum of its genera's `species.length`, a pure helper in `familyTreeModel.ts`. In the option-off model it equals `family.seen`. `expandSteps` reads it in place of `f.seen`, so its plan is unchanged with the option off and counts off-list rows with it on; its existing rows stand unedited.

---

## 5. The setting (FR-02, FR-03)

`lib/familyTreeSettings.ts` gains:

```ts
/** Whether the tab draws the rest of eBird's classification around the birder's list. */
export const FAMILY_TREE_OFF_LIST_SETTING = 'familyTreeOffList'
/** Exactly the stored "on" value reads as on; anything else is off. */
export function parseStoredOffList(v: unknown): boolean { return v === true }
```

| Key | Stored value | Read through | Default |
|---|---|---|---|
| `familyTreeOffList` | the boolean `true` (on) or `false` (off) | `parseStoredOffList`: only `true` is on; a missing key, `null`, `"true"`, `1`, an object, an array and every other value read as off | off |

- The value is label-agnostic: it says what is drawn, not what the control is called, so the option's name ("Show the rest of the tree", final, D-52) appears nowhere in it.
- It rides the load's `Promise.all` behind the same never-rejecting, timed `readSaved` as the other three, and lands in the ready phase as `rememberedOffList`, so the first model built after a load already has it and no option-off build precedes a stored "on" (FR-03).
- Session state `sessionOffList` is `undefined` until the user chooses; the remembered value governs until then, and a files-epoch re-derive keeps the session's choice.
- Only the option's own control writes it: one `storage.setSetting(FAMILY_TREE_OFF_LIST_SETTING, next)` per change, `true` or `false`, on its own best-effort promise chain in press order, as the other keys are written. Nothing is written on a read, on opening the tab, or by any other control. No migration: an install coming from 1.0.77 has no value and reads off.
- **The control is drawn on every platform and engine, and a stored `true` reads as on everywhere (FR-45 as amended).** No predicate is consulted when the setting is read or written. Section 6.6's predicate decides one thing only, whether the table's Expand all acts while the option is on. (The first draft of this section described a form in which a stored "on" read as off where the predicate was false. That form was not taken, D-52, and nothing of it is built.)
- **Network, in the PRD's form (section 3):** the read at load and the one write per change are the option's only traffic. In the native apps they are a local file. In a browser on the web version and on a Pi each is one call to the user's own server through the `storage` seam, as for the tab's other three keys.
- **The network scan's allowed-keys list** (`familyTreeNetwork.test.ts`) becomes the four constants `FAMILY_TREE_REGION_SETTING`, `FAMILY_TREE_NAMES_SETTING`, `FAMILY_TREE_VIEW_SETTING` and `FAMILY_TREE_OFF_LIST_SETTING`, and its closing equality becomes the four values `['familyTreeRegion', 'familyTreeNames', 'familyTreeView', 'familyTreeOffList']`, imported and compared, with the existing three unedited.
- `PRIVACY_POLICY.md` needs no change: it lists no remembered preference today, nothing joins `clearDerived.ts`, and no request is added beyond a setting write of the kind the tab already makes.

---

## 6. The table at world size (FR-27, FR-28, NFR-01, NFR-02; the prior run's D-44 and D-45; ideas `c17cb0e2` and `7a1167bd`)

### 6.1 Measured here

The built app of this worktree at 1.0.77 (`npm run build`, served by `website/tools/verify/serveDist.mjs`), Playwright WebKit 26.5 and Chromium, 1440 by 900, 100% text, SF, a generated backup of every species in the asset or every second or fourth one, no media export, every backend path answered inside the probe and none of them eBird-backed (the probe counted zero). Longest frame gap, measured by an animation-frame recorder in the page. 2026-11-28.

**These are upper readings and not gate evidence:** another session was compiling on this Mac throughout (load average 23 to 52 on 8 cores for the full-roster runs, about 6 by the end of the smaller ones), and they were taken in SF only. The comparisons within one run are what they establish. The Engineer's readings, taken with the Mac quiet and in Inter as well, are the record (section 6.7). The probe is at `/private/tmp/claude-502/-Users-developer-devwork-snowraven/cb567825-8d78-459f-baa9-15eb3988b274/scratchpad/arch/probe.mjs`; it is a scratch file and is rebuilt as a harness leg, not kept.

| Control, WebKit, with rows mounted | 2,801 species | 5,601 | 11,201 (every species) | 11,201 with `content-visibility: auto` on each open family block |
|---|---|---|---|---|
| Expand all (75-row commits, as built) | 80 ms, 1.7 s | 99 ms, 4.5 s | 189 ms, 12.1 s, 21 gaps over 150 ms | **68 ms, 4.5 s, no gap over 150 ms** |
| The largest family opened in one press | 45 ms (112 rows) | 71 ms (224) | 134 to 136 ms (448) | 103 ms |
| Names change, every family open | 152 to 200 ms | 271 to 357 ms | 505 to 668 ms | 281 to 353 ms |
| **Sort change, every family open** | **1.1 to 1.2 s** | **4.0 to 4.4 s** | **16 to 21 s** | 18 to 21 s |
| View switch to the tree (the table unmounts) | 70 ms | 136 ms | 258 ms | 163 ms |
| View switch back (every open family remounts in one commit) | 801 ms | 1.4 s | 2.6 s | 2.2 s |
| Collapse all | 88 ms | 166 ms | 285 ms | 175 ms |
| Page height, elements in the tab | 220,838 px, 45,263 | 388,585 px, 81,472 | 705,012 px, 150,903 | 178,765 px (an estimate), 150,903 |

Chromium at every species, same run: Expand all 92 ms and 7.8 s, a Names change 267 to 366 ms, **a Sort change 15.7 s**, after which the page did not answer the next action for 30 s.

What this establishes:

1. **`content-visibility` does what the prior run measured in a scratch page, in the built app too:** it removes the growth of each Expand all commit with what is already mounted, and cuts the run to about a third. That part of saved idea `c17cb0e2` is adopted.
2. **It is not enough.** A Names change, a view switch, Collapse all and a Sort change each do work proportional to every mounted row inside one commit, and that work is React's and the DOM's, which no layout rule skips. With the option on these are states every birder can reach in two presses.
3. **A Sort change with rows mounted is quadratic in the rows, in both engines** (four times the time for twice the rows). It is a shipped 1.0.77 property that an ordinary roster hides (by the same curve, extrapolated and not measured, about 12 ms at a roster of 281 and about 150 ms near 1,000). Its cause was not found here: switching between the grouped and the flat order replaces every open block in one commit, and the time is far beyond a plain remount of the same rows (2.6 s). The route below never performs that commit with rows mounted, so it is bounded whatever the cause; finding the cause is a named task for The Engineer (section 6.7) so the fix is understood and not only avoided.
4. **Opening the largest family in one press is under the line here and close to it**, and its rows had no media cell. It is brought under a per-commit bound in code, which is also the prior security review's L-1 and saved idea `7a1167bd`.

### 6.2 Decision: a row plan that bounds every commit in code, over containment that skips off-screen layout

Two layers, each necessary:

- **The row plan (code, every engine, any file).** The table's species rows are mounted, re-rendered and removed only in steps. One step is one commit. No step mounts or re-renders more than `EXPAND_CHUNK_SPECIES` species rows or removes more than `TEARDOWN_CHUNK_ROWS`. Every control that would otherwise touch all mounted rows at once (Expand all, Collapse all, one family opened or closed, the option's toggle, a filter change, a Names change, the codes arriving, a Sort change, a view switch) goes through it.
- **Containment (stylesheet).** Each open family block carries `content-visibility: auto` with an intrinsic size taken from its own row count, so layout and paint are spent on what is near the viewport, and the rows stay in the DOM, in the tab order and in the accessibility tree.

Declined, each with its reason:

- **Containment alone:** finding 2.
- **Windowing the species rows (mounting only what is near the viewport):** it bounds everything at once and is the simpler mechanism, but an unmounted row is out of the accessibility tree and out of the tab order, so Tab from the last mounted row skips the rest of the family silently, and the table is the tree's accessible equivalent (NFR-07). The prior run declined it for the same reason (prior 9.2). `content-visibility: auto` keeps both.
- **Narrowing what Expand all opens on every engine:** it does not help the states above (a birder can open families by hand), and an ordinary list touches several of the largest families, each of which opens to its world size (D-21 anticipated this; the largest-family row above is that case).
- **Paging inside a family ("Show more"):** a PRD change (prior scope), and a new control on every large family.

### 6.3 The row plan: `lib/familyTreeRows.ts` (new, pure)

No DOM, no React, no clock. Integers and object identities only.

```ts
/** What a block's mounted rows were rendered from. Its identity is the generation. */
export interface RowSnapshot {
  readonly model: FamilyModel
  readonly names: NamesState
  readonly codes: Readonly<Record<string, string>>   // the roster post's answer, as held
  readonly grouped: boolean                           // taxonomic (grouped under orders) or a flat sort
}
export interface RowEntry {
  readonly snap: RowSnapshot      // the newest snapshot any of this key's mounted rows are rendered from
  readonly shown: number          // rows of `snap` mounted, a prefix of the family's rows in taxonomic order
  /** Present only while the block is being refreshed in place: the snapshot its remaining mounted rows
   *  still render from. Rows of `snap` are mounted up to the sweep position, rows of `behind` after it. */
  readonly behind?: { readonly snap: RowSnapshot; readonly shown: number }
}
/** Key: a family's asset index, or NOT_PLACED_KEY. Only keys with rows mounted have an entry. */
export type RowPlan = ReadonlyMap<number, RowEntry>

export const TEARDOWN_CHUNK_ROWS = 600

export interface RowWant {
  readonly snap: RowSnapshot           // the current inputs
  readonly open: ReadonlySet<number>   // the user's open families; empty while the table is not the view shown
  readonly first: readonly number[]    // keys to serve first, nearest the viewport first; may be empty
}
export interface RowStep { readonly plan: RowPlan; readonly mounted: number; readonly removed: number; readonly done: boolean }

export function rowTotal(model: FamilyModel, key: number): number
export function nextRowStep(plan: RowPlan, want: RowWant, mountMax?: number, teardownMax?: number): RowStep
```

`EXPAND_CHUNK_SPECIES` stays where it is declared (`familyTreeModel.ts`, 75) and is the default `mountMax`. Both constants are read by the guards from the code, never restated.

**What one step may do, in this order of precedence:**

1. **Remove.** For keys that are not in `want.open`, lower `shown` toward zero, taking at most `teardownMax` rows across all such keys; a key at zero loses its entry.
2. **Regroup.** If `want.snap.grouped` differs from the grouping of any entry's snapshot, every entry is first lowered to zero the same way (rows of open keys included), over as many steps as that takes. The table renders the OLD grouping until no entry remains, and adopts the new one in the step that removes the last rows. A change of order never commits with more than `teardownMax` rows leaving and `mountMax` arriving.
3. **Refresh, in place.** For an open key whose mounted rows are not all from `want.snap`: the block is swept from its top. The rows of `want.snap` are mounted up to a sweep position and the rows of the older snapshot (`behind`) stay mounted after it, so at every step the block shows one list in taxonomic order with no row twice and none of its mounted span missing. A step advances the sweep until it has rendered `mountMax` rows of the new snapshot or passed `teardownMax` rows of the old one, whichever comes first (turning the option off passes many old rows for each new one; turning it on does the reverse). When the sweep passes the last old row, `behind` is dropped. The sweep position is a place in the asset's sequence (with a count within one species, since names that differ only by case share a sequence), so it means the same place in both snapshots; the Not placed group, which has no sequence, is swept by its index and may be refreshed by lowering it to one step's rows and growing it again. **A refresh never empties a block and never takes a mounted row away from under the reader except a row the new snapshot does not hold.**
4. **Grow.** For an open key at the current snapshot with `shown` under its total, raise `shown` by what is left of the mount budget.

Refresh and grow serve `want.first` first, then the remaining open keys in taxonomic order with the Not placed group last. A step fills its two budgets across as many keys as fit, so many small families move together. `done` is true when every open key is at `want.snap` with `shown` equal to its total and no `behind`, and no other key has an entry.

**Properties, each a CI row over generated plans and wants** (rosters from the asset read when the test runs, plus a family of 10,000 names that differ only by case and a Not placed group of 10,000 unplaceable names, the two shapes by which a file exceeds the asset's sizes):

- every step has `mounted <= mountMax` and `removed <= teardownMax`;
- a run from any plan to `done` takes at most `ceil(rows to mount or re-render / mountMax) + ceil(rows to remove / teardownMax) + (keys)` steps, and its total planner work is linear in that (a step never rescans a key it has finished);
- a key already at the current snapshot and its total is never touched;
- at every step of a refresh, a block's mounted rows are a prefix of the new snapshot's rows followed by a suffix of the old one's, split at one position, in taxonomic order, with no species row twice; over the corpus with the option turned on, turned off and a filter changed, with a family of names that differ only by case;
- the keys of `want.first` are complete before any other key grows;
- for "nothing open, then every family open, nothing served first", the sequence of grow steps equals `expandSteps(model)`: the planner's Expand all is the shipped plan, held as an equality between the two functions and never restated;
- `shown` of an open key at the current snapshot never falls.

### 6.4 The tab and the components

- **State.** `open` keeps its meaning (the user's open families, per session, kept across the option, a filter and a sort). `partial` and its map are replaced by `plan: RowPlan`. One runner, the timer chain that Expand all owns today, applies `nextRowStep` once per macrotask while the plan is not `done`. It is started by an event and by a change of the snapshot, is not an effect that runs per render, installs no page listener, and continues while the tab is hidden, as today.
- **`want.first`.** At the start of a run the tab reads, once, which family blocks intersect the window (one read of the blocks' rectangles inside the table, in the handler or the effect that starts the run, never in a render body), and orders the other open keys outward from there. For a single press the pressed key is first. A Find reveal's family is first.
- **Rendering.** `FamilyTreeRollup` takes `plan` in place of `partial`. An open family renders from **its entry**: the entry's snapshot (its family node, Names state and codes) for its first `shown` rows, and, while a refresh is under way, the older snapshot for the rows after the sweep. `FamilyOpen` is memoized on the entry's identity, so a block the runner has not reached keeps its mounted rows untouched whatever changed. Inside a block the rows of each genus are rendered through memoized runs of at most `EXPAND_CHUNK_SPECIES` rows, each a fragment that adds no element, so a step's React work is the run it adds plus one comparison for each earlier run, and the markup of a fully mounted block is the one 1.0.77 emits. `SpeciesRow` takes its resolved `taxonCode` string in place of the `codeFor` function, so a row's memo does not turn on a function's identity.
- **Family rows and order headings are never stale.** They are not species rows: they re-render in the control's own commit from the current model, so every figure on screen is current in every commit. Their number is bounded by the asset's families and orders.
- **An open block that is not complete** (its entry's snapshot is not the current one, or `shown` is under its total) carries `aria-busy="true"` on the block. A sighted user is shown the rows the block has and nothing in place of the rest: no spinner, no placeholder rows, no line (PRD Open Question 9, D-49, D-52).
- **One family opened by a press** mounts its first `mountMax` rows in the press's own commit, so the rows appear with the press and the entrance plays, and the rest follow in steps. This is the per-commit bound the prior security review asked for (L-1): opening one family no longer mounts a number of rows a file can inflate.
- **Closing.** A key removed from `open` shows closed at once: its row's `aria-expanded` is false and its block takes the `hidden` attribute in that commit, so its contents leave the tab order and the accessibility tree immediately (prior FR-43), and the block's rows are then removed in steps. Collapse all is the same for every key.
- **Expand all** adds families to `open` step by step, as today, in taxonomic order with the Not placed group last, and opens every family in the model, empty ones included (FR-28). It is stopped by Collapse all, a press on a family row, a filter change, a Find reveal, a files epoch and the option's toggle: the queue of families not yet opened is dropped. A family that was part way mounted at that moment is still in `open` and the runner completes it in bounded steps, so no family is left half mounted and none is finished in one unbounded commit (this replaces today's rule of clearing `partial`, which finishes such a family in a single commit). **Where `tableSkipsOffscreenLayout()` reads false and the option is on, the table's Expand all is present and inert** (section 6.6): a press, Enter and Space start no run and leave `open` as it is. Turning the option on there during a running Expand all stops the run like any other change, and the open families complete in bounded steps.
- **The option's toggle (FR-27), a filter change, a Names change and the codes arriving.** The snapshot changes; every open family stays open and is refreshed in place by the sweep of 6.3, nearest the window first, so with the option it gains or loses its off-list rows in sequence and no block is emptied on the way. The sort is untouched, focus stays on the control, and the tab issues no programmatic scroll.
- **A Sort change** between the grouped order and a flat one goes through the regroup rule. With few rows mounted it is one commit, as today. Between two flat orders the grouping does not change and the blocks only reorder.
- **A view switch.** While the tree is the view shown, `want.open` is empty for the planner (the user's `open` is kept), the table is hidden at once, its rows leave in steps, and the table unmounts when the plan is empty. Switching back mounts the table with no species rows and grows the open families, nearest the window first.
- **Find's reveal, and exactly where focus lands (FR-33, QA-26, QA-46; the design spec's section 7 governs).** The reveal opens the family and waits for the target row to be mounted before it scrolls and focuses; the effect re-runs as the plan advances. Then, by the kind of target:
  - **A species on the list:** its row is scrolled to the middle and focus goes to the name's Species Detail link, as in 1.0.77.
  - **A species off the list:** its row has no Species Detail link (`hasEntry` is false), so focus goes to **the row's eBird mark**, which is the first of the row's two link marks in document order and the row's first focusable element. It is always there: every off-list species has a code from the asset, which passes the code shape at CI over the whole asset. The row itself takes no `tabIndex` and is never the focused element, so no tab stop is added and `tabOrderCoverage.test.ts` needs no row. "Focus inside that species' row" (QA-46) and "focus on its eBird mark" (the design spec) are then the same fact, and the test asserts the stronger one: `document.activeElement` is a link inside the row whose `href` is the eBird species address for that row's code.
  - **A family or a genus, empty or not:** the family's row button takes focus, as in 1.0.77. **An order:** its heading scrolls to the top and its first family row takes focus, as in 1.0.77.
  - In the tree the target becomes the active node as any taxon does, and focus stays where the tree's one tab stop puts it.
- **Not covered, by decision (D-38):** a files epoch with rows mounted replaces the whole tab with its loading state in one commit, as 1.0.77 does. NFR-01's list does not include it, the user is in Settings when it happens, and the reading above for a whole-table unmount (163 to 258 ms at every species) is its size. Recorded with its evidence, reversal and fix.

### 6.5 Containment

In `globals.css`, on the open family block (`.sr-ft-open`), beside its existing `contain: layout paint`:

```
content-visibility: auto;
contain-intrinsic-block-size: auto calc(var(--sr-ft-rows) * <one row's pitch>);
```

- `--sr-ft-rows` is the block's mounted row count, written on the block as a custom property (geometry from data, the pattern the tree's plane uses). The key is always present on an open block and is never a shorthand (`ui.md`, v1.0.35).
- The row pitch is a length in rem per form of the row (wide, stacked, narrow, and the two-line Both state), set by the container queries that already choose the form, so the estimate follows the in-app text scale. The Engineer measures the real pitch of each form in both engines and in Inter and SF and writes those values; a guard holds the estimate within a stated tolerance of the measured height over the asset's families (a real-engine leg, section 6.7). That tolerance is one named constant the harness leg exports, and QA-46's sweep reads it from there: the page's scroll height at every step of the sweep stays within it of the height once every block has been laid out.
- `auto` makes the engine remember a block's real height once it has been rendered, so the estimate only ever stands for blocks never yet scrolled near.
- A Find reveal's target block takes a class that sets `content-visibility: visible` for the reveal, so `scrollIntoView` and the focus land on a laid-out row in every engine; the class is removed after the reveal settles.
- **Floor and fallback (NFR-11).** By the compatibility data this document was written from, `content-visibility` is in Chromium since 85 and the `auto` form of `contain-intrinsic-size` since 98, both under `ANDROID_WEBVIEW_FLOOR` (111), so Android, Windows and Chromium on the web need no fallback; WebKit has `content-visibility` from 18. The Engineer confirms both against the floor's own audit and probe before relying on them, since that audit is what CLAUDE.md makes the authority. Where the property is absent the declarations are ignored, the block lays out in full as it does today, and what that costs is section 6.6. Nothing else in the route needs a feature newer than the floor.
- **What it costs, accepted by the user on two conditions (PRD Open Question 8, D-52; FR-27 and QA-46 as amended):** the scrollbar does not jump under the pointer during a drag, and Find's reveal lands on its row. The page's height is an estimate while blocks are off screen. Where the engine anchors scroll (Chromium does), the content under the eye stays put as real heights arrive. Where it does not (WebKit did not when this was written; the Engineer reads it in the WebKit the harness runs), then after a long jump (a Find reveal, the End key, a scrollbar drag), scrolling back UP through blocks that were never rendered shifts the content by each block's estimate error as it comes in. The row-count estimate is what keeps that error small; the Engineer reports the largest single shift measured in each engine. With a constant in place of the row count, the same page read 178,765 px against a real 705,012 px. The same engines behave the same way when the option's toggle adds rows above the reading position inside a visible family: the rows are added in place and the tab makes no programmatic scroll (FR-27), so what holds the place is the engine's anchoring or nothing.

### 6.6 Engines without `content-visibility` (PRD Open Questions 11 and 12, FR-28, FR-45, NFR-11)

The row plan holds on every engine: no commit is larger than its budgets. What the plan cannot remove without containment is the cost that grows with everything already mounted (the as-built Expand all column above: 189 ms at every species in a current WebKit, and the prior run's 242 to 259 ms). An engine that ignores the rule is on that path. A current WebKit with the rule removed is the same engine family, newer and on faster hardware than any device it stands in for, so those readings are a lower bound for iOS 16 and 17: with thousands of rows mounted, the table is over the line there.

**The capability predicate, `tableSkipsOffscreenLayout()` in `lib/platformGates.ts`**, reads `CSS.supports('content-visibility', 'auto')` once and is the only place that question is asked. It is a capability read, not a platform read. It exists in every build of the feature, whether or not a shipped engine reads false (FR-45, QA-37), and `androidReadings.test.ts` stays green because no file of the feature reads `isIOS()` or `isAndroid()`.

**The one limit this build carries (the user's choice, D-52; D-34's recommended form; FR-28 and FR-45 as amended by D-53): where the predicate reads false and the option is on, only the table's Expand all is withheld.**

- The option's control is drawn on every platform and engine and a stored "on" reads as on everywhere (section 5). The tree and its own Expand all, Find, Collapse all and opening any family by a press all act.
- The table's Expand all is **present and inert**, the house pattern for a control that cannot act (`ui.md`, v1.0.12): it keeps its place, glyph, word and focus stop, carries `aria-disabled="true"` and never native `disabled`, ignores a press, Enter and Space, and names its reason through `aria-describedby`. The reason is one line rendered directly under the toolbar, inside the host, with an index-keyed id. Its look and place are the design spec's (Interaction Notes).
- The inert state and the line show only in the table view, only while the option is on and the predicate is false. With the option off, in the tree view, and wherever the predicate is true, Expand all is as today and no reason line is in the DOM.
- The data contract is one boolean the tab derives, `expandAllWithheld = model.offList === true && !tableSkipsOffscreenLayout()`, read by the toolbar and by `expandAll()` itself, so a press that reaches the handler by any route still starts no run.
- Help states the limit as a property, held by the published-claims guard; `ACCESSIBILITY.md` gains its property sentence with a guard row in the same change (QA-37); `decisions.md` holds the measurement, the reversal and where the gate lives (D-34).

**Not taken, and not built:** the form in which the option's control is not drawn where the predicate is false and a stored "on" reads as off (FR-45 as first written). It survives only as the PRD's general rule for some other limit a later measurement might force, and none is expected.

Not capped, and stated as argued: a birder on such an engine can still open families one at a time until thousands of rows are mounted. Each press is bounded by the plan; reaching that state by hand takes hundreds of presses.

**Where the predicate can read false at all, and which words the reason takes (PRD Open Question 12, D-57).** Settled from what the repo and the toolchain state, with no device and no other machine read; the engine versions are from compatibility data and are not a measurement.

| Shipped target | Its engine, and what bounds it | Can the predicate read false? |
|---|---|---|
| iPhone and iPad apps | The system's WebKit, which arrives only with iOS. `bundle.iOS.minimumSystemVersion` is `16.0` in `src-tauri/tauri.conf.json` | **Yes:** on iOS 16 and 17. True from iOS 18 |
| Mac app | The system's WebKit. `bundle.macOS` in `src-tauri/tauri.conf.json` sets no `minimumSystemVersion`, so the bundle takes Tauri's default, `10.13` (`tauri-utils` 2.9.2, the version `Cargo.lock` pins, `src/config.rs`). The app's own stylesheet already needs a WebKit of about 16.4 (the same toolchain floor `lib/webviewFloor.ts` records for Chromium 111), so the Macs it really runs on are those with WebKit 16.4 or later | **Yes:** on any Mac whose system WebKit is older than 18. That is every Mac on a macOS release whose last Safari is 17 or earlier, and a Mac on a later release until its Safari update has brought WebKit 18 |
| Windows app | WebView2. No `webviewInstallMode` is set, so the installer takes Tauri's default, the evergreen runtime, which follows current Chromium | No |
| Android app | The system WebView, held at or above `ANDROID_WEBVIEW_FLOOR` (111) by the launch frame's probe, which stops the app before the bundle loads below it. The capability is far older than the floor | No |
| Self-hosted web version | Whatever browser opens it | **Yes:** in a WebKit browser older than 18 (every browser on an iPhone or iPad before iOS 18 included) and in other browsers that predate the capability |

So the reason line can show in three places, and the design spec's second wording, "a newer browser", is untrue in one of them: the Mac app is not a browser, and what carries the capability there is the system's own software.

- **The predicate that picks the wording is `expandAllLimitNamesIos()` in `lib/platformGates.ts`**: true exactly in the iPhone and iPad apps (it is the one place this feature reads `isIOS()`, which is true only in the Tauri iOS app and false in any browser, an iPhone's included). True takes the design spec's first wording, "Expand all needs iOS 18 or later while Show the rest of the tree is on. Open one family at a time, or use Find.", which is exact there: on those apps the capability arrives with iOS 18 and nothing else.
- **False takes one wording for every other place the line can show**, the Mac app and any browser. The string is The Designer's (flagged). Proposed, because it names no version and is true on each of them: **"Expand all needs newer system or browser software while Show the rest of the tree is on. Open one family at a time, or use Find."** In the Mac app the capability comes with the system's software (a Safari or macOS update); in a browser it comes with the browser, which on an iPhone or iPad is again the system's software. It is also true on Windows and Android, where it never shows.
- A third wording for the Mac app that names a macOS version was the PRD's other default. It is declined: the version that carries the capability on a Mac depends on which Safari update is installed, not on the macOS release alone, so any one version named would be wrong for some Macs, and the line would need a second platform read to choose it.
- Both strings are built in `familyTreeCopy.ts` with the option's name read from the label constant, and QA-37's "each form of the reason is shown only where it is true" is a table over the two predicates stubbed in all four combinations.

**How The Engineer finds out, for every platform:** the built-app readings of section 6.7 in Playwright WebKit and Chromium are the agent checks. The fallback path is read in WebKit with the containment rule removed (a control leg that must read worse than the leg with it). Chromium is also read under a CPU throttle as a stand-in for a phone, recorded as a stand-in and not as a device reading. The JavaScript heap after Expand all at world size is read in Chromium (WebKit does not expose it). A physical iPhone, iPad or Android device is not an agent check: it is one step in the release's device request (open the tab, turn the option on, Expand all, scroll), Partial if the user defers it. No other platform limit is expected (D-34).

### 6.7 The bounds, and the measurement plan

**Each bound, marked as the PRD asks (NFR-02, QA-43):**

| Bound | Kind |
|---|---|
| Species rows mounted or re-rendered in one commit: at most `EXPAND_CHUNK_SPECIES` | **Enforced in code**, for any file (`nextRowStep`'s budget; rendering through runs of that size) |
| Species rows removed in one commit: at most `TEARDOWN_CHUNK_ROWS` | **Enforced in code** |
| A change of grouping never commits with species rows mounted beyond those budgets | **Enforced in code** (the regroup rule) |
| Family rows and order headings mounted: at most the asset's families and orders, plus the Not placed group | A figure of the asset, read from it by the guard. A file cannot add a family or an order |
| Rows mounted in total after Expand all: the model's species rows | Not a bound: with the option on it is the world set plus the roster's extra names. Bounded per commit only |
| Tree marks mounted: at most `DIAGRAM_MOUNTED_MAX` | **Enforced in code** (the clamp in `cullTree`, unchanged) |
| Find results: at most `FIND_OPTIONS_MAX`; query at most `FIND_QUERY_MAX`; a file-derived name at most `PLACE_KEY_MAX` | **Enforced in code**, unchanged |
| The largest family's rows (448 at the 2026 taxonomy, read 2026-11-28 from the asset) | A figure of the asset only. Nothing relies on it any more |

**CI rows (work counts and structural assertions; no wall clock):**

- `familyTreeRows.test.ts`: the properties of 6.3.
- `FamilyTreeRollup.test.tsx` and `FamilyTreeTab.test.tsx`, with `BirdName` counted through a pass-through module mock and removals counted by a mutation observer, over a roster of a handful of species with the option on (the world-size table every birder gets) and over a roster of every species: across Expand all, Collapse all, the option turned on and off with every family open, a Names change, a filter change, a Sort change in both directions, a view switch away and back, and the largest family opened and closed, **no commit renders more than `EXPAND_CHUNK_SPECIES` species rows and none removes more than `TEARDOWN_CHUNK_ROWS`**; each species row is rendered once per snapshot; a block the runner has not reached renders nothing. Mutation legs, each restored and each required to go red: `SpeciesRow`'s memo removed; the block's comparator made to compare the current snapshot; the regroup rule skipped; the teardown budget ignored. The prior run's QA-94 mutation legs stay and still go red.
- One model build per option change and no file pass (section 4.3).
- A source scan, comments stripped and the strip proven: neither view's files compare `seen` with zero outside `isEmptyBranch`, and none computes on-list from anything but `leaf.off`.

**Local-only rows:** none are added. If the Engineer wants a CPU quotient on the planner, it goes behind `SR_SKIP_LOCAL_ONLY_TIMING` with a control, never with a raised limit; `alphaCodes.ts` and the Life Lists passes, whose speed rows are local-only, are not touched by this build.

**Built-app readings (`decisions.md`, dated; QA-38):** Playwright WebKit and Chromium, the Mac quiet (load average checked and recorded; orphaned processes cleared first), 100% and 200% in-app text set inline on the root and proven on a rem-sized descendant, at a roster of ordinary size and at a handful of species, in Inter served through `SR_VERIFY_FACE_DIR` and again in SF with the face named, every eBird-backed path answered in the browser and counted before any loop. One longest frame gap per control of NFR-01's list. The table legs become a leg of `verify-family-tree.mjs` with an `--expect-broken` form (the plan's budgets raised past the line in a scratch build, or the containment rule removed) that must fail before a clean reading is believed.

**If a reading is over the line, in this order:** (1) lower `EXPAND_CHUNK_SPECIES` (the guards read it; not below 25, where the run's length becomes the complaint); (2) move containment from the family block to the genus block; (3) add a frame yield before the timer yield; (4) a further narrowing on that engine, which is FR-45's general rule and goes back to The Planner by errand before it is built. Each step is recorded with its reading.

**The Sort cause.** Before trusting the regroup rule's reading, the Engineer profiles one Sort change at about 2,800 mounted rows on 1.0.77 in Chromium (a performance trace) and records what the time is spent in. If the cause is something the regroup rule does not remove (for instance a cost in reordering blocks between two flat sorts), the rule is extended to cover it and the finding goes in `decisions.md`.

**With the option off** the same plan runs, so the option-off tab's readings are expected at or under 1.0.77's for the same roster; the readings are taken to show it (NFR-01's last sentence). One visible difference with the option off is recorded for The Designer: a family larger than one step's budget now fills in over a few frames where it appeared in one.

---

## 7. The tree at world size (FR-12 to FR-21, NFR-03)

**The windowing constant holds, and it holds by code.** `DIAGRAM_MOUNTED_MAX` is a clamp inside `cullTree`, with its coarsening and truncation, so the mounted count does not depend on the model. With the option on the drawn tree is the whole classification at every roster, which is the shape the prior run measured at a roster of every species (zoom and pan steps under 25 ms, the tree's Expand all under 20 ms, both engines, 2026-11-21).

**What changes in `lib/familyTreeLayout.ts`:**

- `buildDrawnTree(model)` is unchanged in signature and builds from whichever model it is given. `DrawnTree` gains `off: Uint8Array`, one flag per node: 1 for an off-list leaf and for a genus, family or order for which `isEmptyBranch` is true. With the option off it is all zero.
- **The counts' two figures, at no extra pass.** `DrawnTree` gains `distinct` and `listed`, one number per node: the distinct asset species at or under the node, and how many of those are on the list. Both are accumulated in the loop `buildDrawnTree` already runs over each genus's leaves and summed upward exactly as `species` is today: a leaf adds one to `distinct` when its sequence differs from the leaf before it (names that differ only by case sit together on one sequence), and one to `listed` when that species' first leaf has no `off`. Running totals over siblings make a run's two sums one subtraction each. Nothing is read from a file and no second walk of the model is made. Wherever no two roster names differ only by case, which is every export eBird writes, a node's `listed` equals the model's `seen` for it and `distinct` equals its leaves.
- **A count's text (FR-08 as amended, QA-45, the design spec's section 3; D-47).** With `model.offList` absent a count reads as in 1.0.77, from `species`, byte for byte. With it present a count reads "{seen} of {m} species" for a run of species and "{n} {level words} · {seen} of {m} species" for a run of branches, where {m} is the run's `distinct` sum and {seen} its `listed` sum, built in the copy module. A run is set back exactly when its `listed` sum is zero, which a row holds equal to "every node of the run is flagged". No total of off-list species, families or orders is computed or shown anywhere.
- A `Mark` gains optional `off?: true`: set for a named node whose flag is 1, and for a count whose whole run is flagged (FR-13). A run holding any unflagged node is not set back.
- `arrivalExpansion(tree, form)` opens only unflagged branches. So the option-on arrival's three sets equal the option-off arrival's sets for the same inputs, which is FR-16's first limit as an equality the guard asserts, and an empty branch arrives closed. `fullExpansion` (Expand all) opens every branch of the model in both states. Reset restores the arrival.
- Expansion is still three sets of asset indices, so it survives a taxon leaving and returning with the option exactly as under a filter (FR-17).
- **The option's change is a relayout that keeps place by one rule with two cases (FR-18 as amended, QA-16, the design spec's section 3; D-45).** It is never an arrival: no reset, no fit, no scroll to the top. "Place" is a node's position inside the tree's box, because a standing line that appears above the view (FR-31) moves the box itself. Before the model changes, the diagram captures two things from the layout it has on screen, and after the new drawn tree and its slots exist it applies exactly one of them:
  - **Case 1, the active node holds.** It applies when there is an active node, that node is in the new tree, and its drawn mark was inside the box at the capture. Captured: the distance from the top of the box to the middle of the active node's drawn mark, in pixels, as the last cull drew it (for a branch whose span is larger than the box that is the middle of its visible part, the cull's own rule, never the span's middle). Computed after the relayout: the scroll offset at which the layout's own mark position for that node in the new tree, at the unchanged pitch, sits at the captured distance. For a leaf or a closed branch that is `(slot + 0.5) * k - distance`; for an open branch it is the offset that solves the cull's visible-middle rule for that distance, and where the new span admits no exact solution, the nearest. The offset is then clamped to the plane, which is the one way the hold can fall short (the tree has become too short to keep it). QA-16 reads the result within one CSS pixel.
  - **Case 2, the top node holds.** In every other case (no active node, the active node outside the box, or the active node gone from the new tree): the node at the top of the box holds with its offset, by the existing anchor rule, with its nearest drawn ancestor and then the top as fallbacks. **This holds at the very top of the tree too.** A stored anchor of `null` means "the top of the tree" to every other relayout, and applied here it would leave the box at offset zero and push the birder's first bird down under the orders that arrive above it. So for this change the capture is always a concrete node: `captureAnchor` is called on the layout on screen even at scroll offset zero, and the node it returns holds, so what precedes it in eBird's sequence arrives above the box and is reached by scrolling up. An active node that is outside the box is not brought into view.
  - **What the relayout does not touch.** Zoom is kept as the fraction of full zoom the view already holds, and full zoom does not depend on the tree, so the pitch is unchanged; the change clears `atFit` unless the new tree's whole fit is that same pitch, because following the fit of a tree many times taller would change the zoom. The existing clamp still applies: turned off while zoomed out further than the smaller tree's whole fit, the view lands on that fit, which is the one case where the pitch moves (returned as a precision FR-18 does not state). The three expansion sets are not written. The active node is kept when it is in the new tree. After the offset is written the view's stored anchor is captured again from the result, so every later relayout uses the ordinary rule.
  - **Turned off with a set-back node active:** the active node becomes its nearest ancestor present in the new tree, found by walking the OLD tree's parent chain and looking each key up in the new one, or no node. Place is then case 2, and if the node that became active is outside the box, the least scroll that shows it follows (`selectionScroll` in its least form), as the design spec says.
  - `familyTreeLayout.test.ts` holds both cases as properties over generated trees, both forms and both directions of the change: in case 1 the active mark's distance is equal before and after wherever the clamp does not bind; in case 2 the top node's offset is equal, with a row at scroll offset zero; zoom fraction and the expansion sets are identical objects' contents before and after. A guard-the-guard leg with the `null` anchor allowed through at offset zero must go red, and one with case 2 used for an in-box active node must go red.
- With the option on a filter change rebuilds the same set of nodes, so the active node and the anchor always exist and prior FR-64's fit never runs (FR-19).

**Work per option or filter change:** the model (4.3), then `buildDrawnTree`, slot assignment and one cull, each integer work linear in the model's nodes. With the option on that is the asset's size at every roster.

**Re-measured by The Engineer (NFR-03, QA-39):**

- CI, `familyTreeLayout.test.ts`: at a roster of a handful of species and at one of every species in the asset (both read when the test runs), with the option on, the marks never exceed `DIAGRAM_MOUNTED_MAX` (imported) at arrival, after Expand all, over the scripted zoom and pan sweep, and across the toggle in both directions; the non-vacuity leg with level of detail disabled still exceeds it; Find reaches the last species in sequence; the arrival sets' equality above.
- Built app, both engines, 100% and 200%: the longest frame gap for the toggle in both directions at arrival and fully expanded, a filter change with the option on, zoom, pan, Fit, Reset, Expand all, Collapse all, Focus, and full screen in and out.

**Ruled at the design review (D-47, D-48, D-52):** a count reads "{seen} of {m} species" while the option is on, as above. The still on a phone is the same still drawn from the option's model, and its accessible name gains ", shown with the rest of the tree" when `model.offList` is present. The zoom readout's least value is "1%" (the design spec); the Engineer checks what the built readout shows at the whole-classification fit.

---

## 8. Find at world size (FR-29, FR-32, FR-33, NFR-10)

`buildFindIndex(model, index)` is unchanged in signature and builds from whichever model it is given, so with the option off the index holds no off-list row and its results are 1.0.77's (FR-29).

- **A row** gains optional `off?: true`: set for an off-list species and for a genus, family or order for which `isEmptyBranch` is true. Absent otherwise.
- **Names.** An off-list species' common name is `index.names[seq]` and its lowercase form is the index's own key string for that species, so nothing is lowercased per row for it; its scientific name is lowercased once when the index is built. Every asset name is within the generator's bounds (`SPECIES_NAME_MAX`, `GENUS_MAX`, `EPITHET_MAX`), which are at or under `PLACE_KEY_MAX`; a file-derived name over `PLACE_KEY_MAX` is left out as today.
- **Build cost:** one row per node of the model, at most two lowercase calls per row, once per model. With the option on that is the asset's size on every filter change. It is a work count in `familyTreeFind.test.ts`.
- **Match cost per keystroke:** unchanged in form: the query normalized once and cut to `FIND_QUERY_MAX`, at most two bounded haystack reads per row, no `RegExp`, no sort. The row count is now the asset's at every roster (13,875 rows at a roster of every species, where the prior run read 0.35 to 0.80 ms a keystroke in Node, 2026-11-21). The work-count row holds reads at no more than two per row over the full asset.
- **Rank.** The four ranks are kept (a code hit; a word start in the leading name; elsewhere in the leading name; the other name only). Each rank now fills two lists in the same single pass, on-list then off-list, each capped at `FIND_OPTIONS_MAX`, and the output takes rank 1's on-list, rank 1's off-list, rank 2's on-list, and so on, to `FIND_OPTIONS_MAX`. So an on-list match precedes an off-list match of the same rank, a higher-ranked off-list match precedes a lower-ranked on-list one, and with more same-rank matches than the cap every on-list one is listed first. The allocation is eight bounded lists where it was four.
- **QA-25's "exact match"** is read in the existing ranks: a word-start match on an off-list species lists ahead of an elsewhere-in-the-name match on an on-list one. No fifth rank for whole-name equality is added, since FR-32 keeps the existing ranking. QA-25 now reads the same way (The Planner's errand, D-40).
- **The four-letter-code join** (`alphaCodeHits` over the species rows' names) is unchanged and reads off-list names as it reads any other; `lib/alphaCodes.ts` is not edited.
- **A result row** shows its level and, for a row with `off`, the off-list phrase from the copy module as text.

---

## 9. Views, where the data contract changes

- **An off-list species row** (FR-25): `<BirdName commonName={leaf.name} scientificName={leaf.sci} taxonCode={index.codes[leaf.seq]} hasEntry={false}>` with no `onOpenSpecies`, the same `showSci` and `lead` as any row, no `MediaPresenceCell`, and the off-list phrase as text on the row. `hasEntry` is `leaf.off !== true` and nothing else: on this tab it is true exactly for a species on the current list (D-15, written into `bird-names.md`).
- **The genus line** (FR-24 as amended, D-46): one figure, the genus's `seen`, in both option states. Its words follow `model.offList` of the snapshot the block renders from: "{n} species" when it is absent, as in 1.0.77, and "{n} on this list" when it is present; a genus for which `isEmptyBranch` is true reads "Not on this list" in place of a count. No genus denominator exists in the model.
- **The option's wording is read from the model, not from a prop.** `model.offList` travels with the model into the row plan's snapshot, the drawn tree and the still's name, so a block that is still catching up words itself by the snapshot it shows.
- **The readout** (FR-15): the same `BirdName` call for an active off-list leaf; an empty branch shows any branch's figures from the model. The readout's tab stops stay fixed by the kind of node, whether it is on the list, and whether its links exist; an off-list leaf always has its two marks.
- **An empty family** offers the Birds of the World family link through the same builder, flag and guard (FR-26).
- **Ids.** Every id and IDREF stays index-keyed. An off-list row's Find handle is `s` plus its sequence, as any placed row's is.
- **The standing lines.** FR-31's line renders exactly when `model.recordedOffList === true`. The prior FR-34 sentence is a standing line when the option is on and the model has orders but no species seen (4.2).
- **The set-back treatment** is applied from `leaf.off`, `isEmptyBranch` and `Mark.off` only. Its look is the design spec's, as the user chose it (D-42, D-52): `--sr-text-muted` at regular weight with dashed branches, no new token, and the words "Not on this list" on every set-back table row (FR-13 as amended).
- **No run-time casing.** The tab's modules hold no `toUpperCase`, `toLocaleUpperCase` or capitalizing code, and the tab's rules hold no `text-transform` on a species name; `toLowerCase` is used only to form lookup keys and haystacks, never to produce a displayed name. QA-08's scan asserts exactly that (comments stripped, the strip proven), and `familyTreeCss.test.ts` holds the stylesheet half.

---

## 10. Security declaration (NFR-10, `security.md`)

**No scan over raw file text is added.** Off-list taxa come from the bundled asset by integer index. No regex is added. The reads that change or are new:

| # | Read | Module | Input | Bound and linearity argument | Enforcement point |
|---|---|---|---|---|---|
| T5 (amended) | Placement and aggregation with the option | `familyTreeModel.ts` | the roster names; the asset | Section 4.3: at most 2 units of work per roster name, 1 visit per asset species. Off-list leaves are built from asset strings only | the walk's loops over the index's own arrays |
| T7 (amended) | Find match | `familyTreeFind.ts` | names in the model, against the typed query | Section 8: at most two reads per row over haystacks of at most 128 code units, the query cut to 64, eight lists each capped at 50, no sort | inside `findMatches` |
| T8 (amended; corrected after the always-readable build's security review, L-1) | Diagram cull with the set-back flag | `familyTreeLayout.ts` | the drawn tree, whose rows follow the roster's names | Integers only; reads no file text. **A loop driven by a number a file can raise:** a pass tests every row under each open branch it reaches, and case-variant names are rows of one genus, so a pass is one test per such row and up to four passes when the window's margin is trimmed. Linear in the rows the file yields, with no scan nested in the walk. The clamp bounds what is MOUNTED (`DIAGRAM_MOUNTED_MAX`), never the walk; no bound on the walk is enforced, and the row count is the parse's (the upload cap) | the mounted count: the clamp in `cullTree`. The walk's count: `cullWork`, held at N and 2N case variants by `familyTreeLayout.test.ts` |
| **T10** (added with the always-readable build, design-spec 9.2; declared after its security review, L-1) | Fit: the level search and the at-fit test (`fitPlan`, `levelExpansion`, `isFitted`) | `familyTreeLayout.ts` | the drawn tree and its slots, whose rows follow the roster's names | Integers and Set membership on asset indices; reads no file text. **Loops driven by a number a file can raise:** `levelExpansion` is one pass over every node of the drawn tree, `fitPlan` runs it and `assignSlots` once per level tried, at most four levels, and stops at the first level whose rows do not fit; `isFitted` returns at the first difference in pitch, scroll, row total or drawn count and is otherwise one comparison per drawn node. Each is linear in the rows the file yields; none nests a scan | none on the row count, which is the parse's (the upload cap). `fitPlan` is memoized on the tree and the box's metrics, so it runs once per model or box size; `isFitted` runs on every render |
| **T9** | The row plan | `familyTreeRows.ts` | row totals per family, which follow the roster's names | Integers and identities; reads no file text. **A loop driven by a number a file can raise** (case-variant names all place on one species; unplaceable names all fall to one group): each step is bounded by its two budgets, the steps number at most rows over budget plus keys, and planner work is linear in that | inside `nextRowStep`, which takes the budgets as arguments and is the only writer of `shown` |

**Measured cost, per draw and per re-draw (T8, T10), at a flood of a million names that differ only by case, all rows of one genus:** a cull, which a frame that moves the window runs, about 15 ms by the security review's reading and 17 to 18 ms on the dev Mac (1,000,003 tests, 50 to 55 marks mounted); a Fit plan, once per model or box size, about 35 ms by the review's reading (a first, cold call read 100 ms on the dev Mac); `isFitted`, on every render, 0.002 ms where the pitch or the scroll differs and 1.1 to 1.4 ms where it has to compare all million drawn rows. With every species on the list (the bundled taxonomy, no flood) Expand all and Fit each read a longest frame gap of about 10 ms in Chromium and 19 to 27 ms in WebKit in the built app (leg 18 of the real-engine harness). These are dev-Mac and review readings on one machine each, 2026-12-01, and a figure of the file, not a bound.

**The clamp's measured cost, per draw and per re-draw (T9):** one step of `EXPAND_CHUNK_SPECIES` rows read at most 68 ms as a longest frame gap in WebKit and 92 ms in Chromium across a whole Expand all at every species, with containment, in the built app, under load, 2026-11-28 (section 6.1). A re-draw of a mounted block costs one comparison per run of rows. The Engineer's quiet readings replace these.

**Keyed lookups.** `index.codes` and `index.names` are arrays read by an integer the walk produces. `bySpecies` is a `Map`. `codeFor` keeps its `Object.hasOwn` reads for the roster post's answer. No table is keyed on a name from the asset by bare index.

**Hrefs.** An off-list mark's code comes from the asset, is pinned over the whole asset at CI (section 2.3) and passes `SPECIES_CODE_RE` in `SpeciesLinks` before any href is built; the family link is unchanged.

**Allocations sized from the file:** the plan's map has at most one entry per family plus one; run counts follow row totals and are bounded per step. The model's off-list leaves are sized by the asset.

**Globs, checked file by file:**

| File | `security.md` | `bird-names.md` | `ui.md` |
|---|---|---|---|
| `frontend/src/lib/familyTreeRows.ts` (new) | `frontend/src/lib/familyTree*.ts` (T9 sits under it) | the same glob | **add `frontend/src/lib/familyTreeRows.ts` to `paths`** in the same change (it decides what the table mounts) |
| `frontend/src/lib/familyTreeRows.test.ts` (new) | the same glob | the same glob | not needed; `testing.md` matches `frontend/src/**/*.test.ts` |
| Any new component under `frontend/src/components/familyTree/` | `frontend/src/components/familyTree/**` | the same glob | `frontend/src/components/**` |
| `scripts/lib/ebirdFamiliesDerive.mjs`, the asset, `families*.test.ts` | not a runtime scan | already listed | not applicable |
| `frontend/src/lib/platformGates.ts` | no rule file gates it today; the predicate's rule is CLAUDE.md's Android readings bullet, and `androidReadings.test.ts` is its guard | | |

`security.md`'s Family Tree sentence is amended in the same change: it names T9 beside T1 to T8, and its "opening one family in the table is the stated instance" of an unenforced bound is rewritten, because that bound is now enforced in code.

---

## 11. Rule files, the runbook, Help

- **`.claude/rules/bird-names.md`:** the family-asset bullet is rewritten at paragraph scope: the asset holds each species' common name as eBird spells it and its species code (no longer "keyed by lowercase common name"), is still self-sufficient so the tab never loads the snapshot, and `familiesAsset.test.ts` holds spelling and codes to the snapshot. New sentence (FR-43): on the Family Tree tab `hasEntry` is true exactly for a species on the current list, so a bird the backup holds outside the current settings renders unlinked there.
- **`.claude/rules/security.md`:** section 10.
- **`.claude/rules/ui.md`:** `paths` gains `frontend/src/lib/familyTreeRows.ts`; one bullet, that a list which can hold the whole classification mounts, re-renders and removes its rows through a plan with per-commit budgets enforced in code, over `content-visibility: auto` with a row-count intrinsic size, and that windowing was declined because it takes rows out of the tab order.
- **`.claude/rules/testing.md`, `maps.md`, `docs-and-website.md`:** no `paths` change. Full screen is consumed as it is.
- **`scripts/taxonomy-history-input/README.md`:** step 4's description of the family asset names the spelling and the codes among what it holds; step 8's list of figures measured on the old asset gains the asset's gzipped size against its budget as a figure to watch, since the margin is smaller.
- **`docs/HELP.md`:** FR-38's list, not held. From this document: section 6.6's limit, stated as a property that is true on every target where it can show (the iPhone and iPad apps before iOS 18, the Mac app on an older system WebKit, an older browser on the web version), never as a list of versions that would decay; and that a count in the tree reads "{seen} of {m} species" while the option is on. Nothing is said about a family filling in, because nothing new is drawn for it (D-49).
- **`ACCESSIBILITY.md`:** gains one property sentence for the inert Expand all (it stays focusable, says why, and is not operable there), with a published-claims guard row in the same change (QA-37, FR-43). No `tabOrderCoverage.test.ts` roster row is expected: the inert control keeps its ordinary tab stop and the reveal's focus target is an existing link.

---

## 12. The real-engine harness and the held path

`website/tools/verify/verify-family-tree.mjs` builds its rosters by reading the asset's species strings as lowercase keys (`snap.byCom[list[i]]`). At version 3 that lookup misses and the roster comes back empty, so the harness must read the cased name (or lowercase it) in the same commit as the asset. `frontend/src/test/familyTreeCorpus.ts` has the same dependency and changes with it.

Everything under `website/` is published, and the prior run held its harness under `pipeline/.../held/` until the user approved the `website/` change. The harness edit here is tooling, not copy, and it cannot trail the asset without turning the gate red. **The user's yes is given (`decisions.md` D-52, item 6):** the edit to `website/tools/verify/verify-family-tree.mjs` is approved for this run, to land in the same commit as the regenerated asset, and the yes covers the new legs written against that file (the table at world size, the option's toggle, the set-back contrast and grayscale readings, the browser half of QA-32, the withheld Expand all with the predicate forced false, the estimated height's two conditions). It does not cover any published page, copy or picture under `website/`, which wait for their own yes. So step 3 of section 13 is not held. The file is still published content: it carries no local path, host name, credential or real data.

---

## 13. Migration plan, in order

1. **Goldens first, in a commit that touches no source** (`testing.md`, v1.0.22 and v1.0.38): for a fixed fixture, the option-off model as JSON; a named projection of each view's row and node data; Find's results for a table of queries; the tree's arrival expansion; and a markup fixture of the table with a family open and of the controls. Each is seen equal at the base commit. The markup fixture is asserted later on a fresh render and again after an on-then-off round trip, with exactly two named differences normalized (the option's control, and the `--sr-ft-rows` property).
2. **The generator's core and its suites** (`ebirdFamiliesDerive.mjs`, `familiesGenerator.test.ts`): version 3, the amended and new checks, the mutation rows, over in-memory fixtures. No asset is written yet.
3. **The asset, the loader, the corpus helper and the harness in one commit:** run the generator per section 2.4 (a `stop` ends this step and is raised); `familyTreeAsset.ts` accepts `v === 3` and builds `names` and `codes`; `familiesAsset.test.ts` extended; `familyTreeCorpus.ts` and `verify-family-tree.mjs` follow the new strings (section 12). At this commit the option does not exist and the tab is 1.0.77's: the goldens of step 1 pass.
4. **The row plan with the option still absent:** `familyTreeRows.ts`, the tab's runner, the rollup's rendering, containment, and `tableSkipsOffscreenLayout()` (exported and tested, and not yet read by any control, since the limit applies only while the option is on). The goldens pass; the built-app readings are taken at every-species and ordinary rosters; the Sort cause is profiled.
5. **The setting and the model:** `familyTreeSettings.ts`, `worldCounts`, `buildFamilyModel`, `rowCount`, the linearity rows, the structural rows of section 15.
6. **The views:** the control (beside Names in the view bar, the design spec's section 1), the table's rows and headings, the tree's flags, counts and place rule (section 7), the readout, Find and its reveal's focus (section 6.4), the standing lines, the inert Expand all with its reason line and `expandAllLimitNamesIos()` (section 6.6), the copy module. The set-back treatment as the design spec gives it.
7. **Rule files, the runbook, Help, the published-claims rows, the held copy** (FR-38 to FR-44), then the six-file version set and the changelog at ship (FR-41).

Steps 2 to 4 do not read the design spec; steps 5 to 7 do. The design is final (D-54) and the harness edit is approved (D-52), so no step waits on a ruling. The one stop that remains is the generator's: a `stop` at step 3 goes to the user (section 2.4).

---

## 14. What was asked of The Designer and the user, and how each was answered

Every item this section raised is answered (`decisions.md` D-52, the user's review; D-54, the final design spec; D-53, the PRD's amendments). None is open.

| # | What was asked | The answer | Where it is built from |
|---|---|---|---|
| 1 | Is an estimated page height acceptable while rows are off screen (PRD Open Question 8)? | **Yes** (D-52, D-49), on two conditions the Engineer confirms in both engines: the scrollbar does not jump under the pointer during a drag, and Find's reveal lands on its row. The reading position may still shift on an engine without scroll anchoring; that is accepted and its size is recorded, not gated | Section 6.5; FR-27 and QA-46 as amended |
| 2 | What does an open family show while it fills in or catches up (PRD Open Question 9)? | **Nothing new is drawn** (D-49): the rows it has, no spinner, no placeholder rows, no line; `aria-busy` on the block; rows near the window first; the figures on every family row current throughout | Section 6.4 |
| 3 | On an engine without `content-visibility`, which limit, and how does it read? | **The option stays everywhere; only the table's Expand all is withheld while the option is on, present and inert with its reason in place** (D-52, D-50, D-34). The form that withholds the option is not built | Sections 5 and 6.6; FR-28, FR-45 and QA-37 as amended |
| 4 | How does a level-of-detail count in the tree read with the option on? | **"{seen} of {m} species"** (D-47), and as in 1.0.77 with the option off | Section 7; FR-08 as amended, QA-45 |
| 5 | A family larger than one step fills in over a few frames, with the option off too | **Accepted** (D-49); the entrance motion plays on a family's first step only | Sections 6.4 and 6.7 |

The PRD's own questions 1 to 7 are answered in the design spec. One question was added after this section was first written and is answered in section 6.6: which words the withheld control's reason takes where (PRD Open Question 12). Its second string is The Designer's to confirm.

---

## 15. Test plan

Read `.claude/rules/testing.md` in full before writing any of these.

### 15.1 FR-07, FR-08, FR-09 as structural equalities (NFR-13)

All in `familyTreeModel.test.ts` and `familyTreeReconcile.test.ts`, over generated corpora (the shared `familyTreeCorpus.ts`, built through the production ordering, hostile rows included) and control states sampled across the Region tiers, years, every Media state and both Include Escapees states. Every figure about the asset is read from the asset when the test runs. No typed-in total anywhere.

**The independent re-derivation** is one loop in the test file over the committed asset's raw JSON (not the `FamilyIndex`, and never `buildFamilyModel` or `worldCounts`): for each family, its species not in `extinct`, plus its `extinct` species that a name of the unfiltered roster places on (placement re-done in the test by lowercasing). That is each family's world set, derived a second way.

| Claim | Assertion |
|---|---|
| FR-07, removal | `strip(on)` deep-equals `off`, where `strip` (written in the test) drops every leaf with `off`, then every genus, family and order with no leaf left, and the `offList` and `recordedOffList` members, and changes nothing else. So every remaining field of the option-on model equals the option-off model's, field for field |
| FR-07, the golden | The option-off model and the views' projections equal step 1's goldens byte for byte |
| FR-07, nothing set back | With the option off: no leaf has `off`, `isEmptyBranch` is false for every node, `offList` and `recordedOffList` are absent, no Find row and no `Mark` has `off`, every tree count's text equals the golden's 1.0.77 form, and every genus line reads "{n} species"; the rendered tab holds no set-back class, no off-list phrase and no FR-31 line; the markup fixture of step 1 holds on a fresh render and after an on-then-off round trip |
| FR-08 | Every count member of the option-on model equals the option-off model's for the same inputs: implied by the removal row above for every node present in both, and asserted directly for the headline, the Not placed list and the not-single-species count. The on-list name set equals Life Lists' rows at the same settings in both option states (prior QA-21's suite, run twice). An empty node's counts are zeros and its `world` is the re-derivation's size |
| FR-09, per family | The set of distinct `seq` among a family's leaves equals the re-derived world set, in both directions; its size equals `family.world`; the `seq` of its leaves with `off` equal the world set minus the `seq` of its on-list leaves |
| FR-09, totals | The families in the option-on model number `model.world.families`, the orders `model.world.orders`, and the distinct `seq` across all families `model.world.species` |
| FR-09, the count form | Over a corpus with no two names differing only by case: on-list leaves equal `seen` and off-list leaves equal `world - seen` for every family. Over a fixture with such a pair: two on-list leaves share one `seq` and the set identities above still hold |
| FR-06 | The set of `(level, index)` taxa in the option-on model is identical across every sampled control state for one backup |
| FR-05, extinct | Read from the asset by property: an extinct species absent from the corpus has no leaf; one recorded outside the sampled Region has a leaf with `off` under that Region and without it at Everywhere; a family whose species are all extinct has no node until the corpus holds one, and then has one in every control state |
| Guard the guard | Each is seen red against a named wrong builder: off-list leaves emitted for every asset species (extinct ones included); `familiesSeen` left as the number of emitted families; an off-list leaf missing its `off` |

### 15.2 The rest, by suite

| Suite | Rows |
|---|---|
| `familiesGenerator.test.ts`, `familiesAsset.test.ts` | Section 2.3 |
| `familyTreeSettings.test.ts`, `FamilyTreeTab.test.tsx` | Section 5: the parser over malformed, unknown and prototype-member inputs written through `JSON.parse`; nothing written on open; one write per press, under the constant; a stored `true` builds the option-on model first (`modelWork.builds` and the first model's shape), under both values of `tableSkipsOffscreenLayout()` and with nothing written back, and the control renders under both (QA-37); no other control writes the key |
| `FamilyTreeTab.test.tsx`, the withheld Expand all (QA-37) | The two predicates stubbed in all four combinations against the option on and off. Predicate false and option on, table view: Expand all is in the DOM and the tab order with `aria-disabled="true"` and no native `disabled`; a click, Enter and Space leave `open` unchanged and start no run (the run's work counter does not move); `aria-describedby` names exactly one element with an index-keyed id, rendered directly under the toolbar, whose text is the reason built in the copy module, the iOS wording exactly when `expandAllLimitNamesIos()` is true and the other wording otherwise; Collapse all, the tree's Expand all, Find and a family press act. Every other combination: Expand all acts, carries neither attribute, and no reason line is in the DOM. A source scan, comments stripped and the strip proven: `CSS.supports('content-visibility'` appears only in `platformGates.ts`, and no file of the feature reads `isIOS()` or `isAndroid()` |
| `FamilyTreeTab.test.tsx`, Find's reveal (QA-26) | Section 6.4's table of targets: for an off-list species in a closed empty family under a non-taxonomic sort, the sort returns to taxonomic, the family opens, and once the row is mounted `document.activeElement` is a link inside that row whose `href` is the eBird species address for the row's code; the row element itself is not focused and has no `tabindex`; an on-list species still focuses its name link; a family, a genus and an order focus what they focus in 1.0.77 |
| `familyTreeLinearity.test.ts` | Section 4.3 |
| `familyTreeRows.test.ts`, `FamilyTreeRollup.test.tsx` | Sections 6.3 and 6.7 |
| `familyTreeFind.test.ts` | Section 8: option-off results equal the golden; the on-list-first order at every rank and at the cap; the work counts at the full asset; no `RegExp` |
| `familyTreeLayout.test.ts` | Section 7: the clamp; the arrival sets' equality; the place rule's two cases with their guard-the-guard legs (QA-16's unit half); `distinct` and `listed` equal to a loop over the model that does not call the layout, a run's text in both forms, and a run set back exactly when its `listed` sum is zero (QA-45) |
| `familyTreeNetwork.test.ts` | Sections 3 and 5: one `transport.` call, unedited; four allowed keys |
| `familyTreeCopy.test.ts`, `familyTreeCss.test.ts`, `familyTreePublishedClaims.test.ts` | The off-list phrase and every new string through the sweep; no U+2014; the tokens of the set-back treatment in both themes with their contrast pairs; the containment declarations present on the open block; no `text-transform` on a species name; the Help claims with a non-vacuity leg each |
| `entryChunk.test.ts`, `androidReadings.test.ts`, `exoticProvenanceGraph.test.ts`, `cacheInventory.test.ts`, `tabOrderCoverage.test.ts` | `familyTreeRows.ts` absent from App's static closure and present in the tab's; the asset still named once inside `import()`; no raw platform read; the passive roster gains the new module; no diff to the cache inventory; no roster row expected |
| `verify-family-tree.mjs` (its edit approved, D-52) | Section 6.7's legs, the tree's legs of section 7, and the PRD's real-engine rows (QA-11, 12, 16, 17, 26, 38, 39, 41, 44), plus: QA-32's browser half (every backend path answered in the browser and counted; the option's one setting write the only request a toggle causes; image loads counted apart and held to the two favicon addresses); QA-37's real-engine half (the predicate forced false: the reason line fully visible at 320 px and at 200% text in both themes with no sideways page scroll, its text at 4.5:1 or better, and the control's description read from each engine's accessibility tree); QA-46 (the scroll sweep against the containment tolerance the leg exports, the reveal of the last species ending with focus inside its row, on its eBird mark when that species is off the list, and the largest upward shift recorded per engine) |

### 15.3 Prior guards to amend, not drop (FR-44)

Each keeps its option-off assertions unedited and gains option-on rows; any assertion that must be edited is listed in `decisions.md` with its reason and what replaced it. Located by the prior QA id in each suite's titles and comments:

| Prior row | Suite | What is added |
|---|---|---|
| QA-37 (the table lists only recorded orders and families) | `FamilyTreeRollup.test.tsx` | Option on: every order and family of the option-on model, in sequence, and no other |
| QA-52 (the tree's node data equals the model) | `familyTreeLayout.test.ts` | The same equality against the option-on model; the flags |
| QA-62 (Find) | `familyTreeFind.test.ts` | Section 8 |
| QA-32, QA-50 (settings and network) | `familyTreeSettings.test.ts`, `familyTreeNetwork.test.ts`, the tab's seam spy | Section 5; no added transport record with the option on |
| QA-33, QA-39 (counts from the model; the sum identities) | `familyTreeModel.test.ts`, the view scans | The identities in both option states; the `isEmptyBranch` scan |
| QA-21 (reconciliation with Life Lists) | `familyTreeReconcile.test.ts` | Run in both option states |
| QA-77 (the mounted bound) | `familyTreeLayout.test.ts` | Section 7 |
| QA-94 (Expand all's work count) | `FamilyTreeRollup.test.tsx`, `familyTreeModel.test.ts` | Section 6.7; `expandSteps`' rows stand, with the planner's equality to it added |
| QA-65, QA-86, QA-87 | their suites as found | An off-list row and an empty branch in each keyboard, Names and table path they cover |
| The shared `<BirdName>` golden | `familyTreeShared.golden.test.tsx` | Unedited: `BirdName.tsx` is not changed |

**Expected edits to existing assertions, named now:** `familyTreeNetwork.test.ts`'s allowed-keys set and its closing equality (a fourth key); `FamilyTreeRollup.test.tsx`'s rows that pass `partial` (the prop becomes `plan`) and the row that a superseded Expand all leaves no key in `partial` (it becomes: leaves no open family incomplete once the runner settles, and no commit over budget on the way). Each goes in `decisions.md` when made.

---

## Design decisions

`decisions.md`, D-26 to D-39. In one line each: the path (D-26); spelling and codes from the regenerated asset (D-27); no post for off-list codes (D-28); the revision check as read today and the standing stop (D-29); optional members so the option-off model is byte-identical (D-30); the setting's key and value (D-31); the row plan over containment (D-32); the Sort finding and the regroup rule (D-33); engines without `content-visibility` (D-34); Find's order inside a rank (D-35); the tree's flags, arrival and clamp (D-36); the harness under `website/` (D-37); the files-epoch unmount left as it is (D-38); what was installed and fetched to measure (D-39). From the amendment after the design review: where the capability can read false and which words the reason takes (D-57); what the tree's relayout computes to keep place, and the count's two figures (D-58); where Find's reveal puts focus on an off-list row (D-59); the routes not taken, removed from this document (D-60).
