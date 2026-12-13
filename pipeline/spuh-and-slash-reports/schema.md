# Schema: spuh-and-slash-reports

Stage 3, The Architect. Written 2026-12-12 against `prd.md` (FR-01 to FR-44, NFR-01 to NFR-13) and `strategic-brief.md` in this folder. The PRD governs; where this document departs from its letter the departure is listed in section 16 as a flag, never applied silently.

## Path

**Incremental.** Reason: `pipeline.config.json` exists and earlier features have already laid down the structures this one extends (the bundled taxonomy assets, their generator, the Species Detail derivations), so this is an extension of an existing data layer, not a first design and not a frontend-only change.

SnowRaven has no database. "Data layer" here means three things, and only these:

1. one new **bundled build-time record** (a JSON asset written by the taxonomy generator),
2. **in-memory derivations** over the already-parsed eBird backup, living for the page's ready phase,
3. the **module boundaries** that keep both off the entry chunk and inside the rule files' gates.

Nothing is persisted. There is no new stored document, no settings key, no `docChains` link, no row in `lib/clearDerived.ts`, no iCloud Sync kind, no backend route, no Vite proxy prefix, no privacy policy sentence (NFR-03).

## Architect assessment (recorded, not asked: hands-off run)

Checked before classifying: `pipeline.config.json` is present (`react-vite-tailwind`, `python-fastapi`, vitest), so the config step does not apply. Prior `schema.md` files exist under `pipeline/`. The repo already holds bundled taxonomy assets with a fail-closed generator. The PRD needs data the existing assets do not hold: the snapshot `frontend/src/assets/ebird-taxonomy.json` carries **no category field** and no scientific names for non-species, so eBird's slash and spuh categories and a slash's member species cannot be read from anything committed today. That rules out frontend-only.

## Current schema state (what exists and is relied on)

| Structure | Where | Relied on for |
|---|---|---|
| Taxonomy snapshot (`version`, `bySci`, `byCom`, `byOrder`, `byCode`, `reportAs`) and its backend twin | `frontend/src/assets/ebird-taxonomy.json` | the revision the new record is pinned to; the CI re-derivation's name universe |
| Countability corrections (`countable`, `nonCountable`) | `frontend/src/assets/ebird-countability.json`, read by `isNonCountableForm` in `lib/speciesUtils.ts` | FR-03: the only countability test |
| Splits/Lumps/Renames history | `frontend/src/assets/ebird-taxonomy-history.json`, lazy through `lib/taxonomyHistoryAsset.ts` | the loader pattern copied here; the FR-36 cross-check |
| Family and alpha-code assets | `frontend/src/assets/ebird-families.json`, `ebird-alpha-codes.json` | the precedent for an asset the snapshot generator writes "in both modes" |
| Snapshot generator and its pure core | `scripts/build-ebird-taxonomy.mjs`, `scripts/lib/ebirdTaxonomyDerive.mjs` (`planTaxonomyRun`) | the one place the new record is written |
| Parsed backup rows (`ObservationEntry`) | `frontend/src/types.ts`, loaded by the page's existing load effect | the only user data read |
| Species Detail host state | `frontend/src/components/SpeciesDetail.tsx`: `phase`, `selectedSpecies`, `mergeSubspecies`, `showSpuh`, `showEscapees`, `countyFilter`, `dateRange`, `sortedSpeciesList`, `countableKeys`, `revealAndSelect`, `taxToolsHost` | selection, ordering, the shared panel host |
| Shared panel host | `PanelSlot` in `frontend/src/components/speciesDetail/ui.tsx` | FR-15 |

Stored documents (`data/*.json`, the two CSV files, the bar-chart files) are unchanged and not read by this feature beyond the already-parsed backup.

## Changes in this feature

### Added

| File | Kind | Purpose |
|---|---|---|
| `frontend/src/assets/ebird-slash-spuh.json` | bundled asset | the record (section 1) |
| `scripts/lib/ebirdSlashSpuhDerive.mjs` and `ebirdSlashSpuhDerive.d.mts` | generator core, pure | derive and check the record (section 2) |
| `frontend/src/lib/taxonomySlashSpuhAsset.ts` | lazy loader | the one `import()` of the asset (section 5) |
| `frontend/src/lib/taxonomySlashSpuh.ts` | pure derivation | classification, the row pass, the list, the figure (section 6) |
| `frontend/src/lib/taxonomySlashSpuhCopy.ts` | copy module | every user-facing string, count-bearing ones as functions (section 10) |
| `frontend/src/lib/sightingsView.ts` | pure predicate | the county and date predicate, single-sourced (section 6.5) |
| `frontend/src/components/speciesDetail/SlashSpuh.tsx` | components | `SlashSpuhControl`, `PotentialSlashFigure` (section 9) |
| Tests named in section 12 | vitest | |
| `website/tools/verify/verify-slash-spuh.mjs` | real-engine harness | section 12.7 |

The `taxonomy` prefix on the three `lib/` modules is deliberate: it puts them inside `bird-names.md`'s existing `frontend/src/lib/taxonomy*` gate without an edit that could be forgotten.

### Modified

| File | Change |
|---|---|
| `scripts/lib/ebirdTaxonomyDerive.mjs` | `planTaxonomyRun` calls the new plan step; a violation is a `stop` plan |
| `scripts/build-ebird-taxonomy.mjs` | writes the record from the plan, in both write modes |
| `frontend/src/components/SpeciesDetail.tsx` | record state and load, two memos, the third control, the figure mount, the pick handler and its focus target, the predicate call sites |
| `frontend/src/globals.css` | new classes prefixed `.sr-sls-`; phone-tier declarations inside the established 640px block |
| `frontend/src/lib/entryChunk.test.ts` | new rows only; no existing row edited (NFR-05) |
| `docs/HELP.md` | FR-40 passage |
| `scripts/taxonomy-history-input/README.md` | runbook steps 4, 8 and 9 name the record (FR-10) |
| `.claude/rules/security.md`, `bird-names.md`, `ui.md` | `paths` and one body entry each (section 8) |
| The version set (section 14) | at release |

### Unchanged (used, not modified)

`isNonCountableForm`, `isNonCountableNameShape`, `normalizeSpeciesName` (`lib/speciesUtils.ts`); `PanelSlot` (`speciesDetail/ui.tsx`); `<BirdName>`; `Button`; `jumpTo` (`lib/scroll.ts`); `revealAndSelect`, `selectSpecies`, `countableKeys`, `displaySpeciesList`, `sortedSpeciesList`; `SubspeciesExplorerControl`, `SplitsLumpsControl` and their sections; the snapshot and its backend twin; every stored document; every other tab.

## Measurements: source, method, and what was read

Every figure in this document was taken on 2026-12-12 on this Mac, Node 24.18.0 (the repo's `.nvmrc` line), with probe scripts kept outside the repo and not committed. No network call was made and no key was read.

**Taxonomy source read.** `scripts/taxonomy-history-input/ebird-taxonomy-v2026.csv`, Cornell's published eBird taxonomy file (columns used: `category`, `species_code`, `primary_com_name`, `sci_name`), sha256 `dcabf48e85abb2494e80780258a21da0c6ec0425fbe0577a7cbb5e0e61b9c4ab`. That folder is gitignored except its README, so the file exists on this Mac only. It was first compared against the committed snapshot (`version` "2029"): 18,631 codes in each, none missing on either side, **0 name differences**, 0 species scientific-name differences. The Cornell file is therefore the snapshot's revision, read through a different publisher's file.

**How the generator obtains its input in CI and on a fresh clone.** It does not run there. Like the snapshot, the family asset and the alpha codes, the record is a **committed** asset written by `scripts/build-ebird-taxonomy.mjs` from eBird's live taxonomy response at runbook step 4, by a builder holding `EBIRD_API_KEY`. CI and a fresh clone check the committed record against the committed snapshot (section 3); the Cornell file is used only by one local leg that skips when the file is absent.

**Countability in the probes** was a JavaScript replica of `isNonCountableForm` (the two correction sets plus the shape rule). The committed sweep runs the real predicate; a figure that moves under it is a finding.

**Re-running.** Each measurement below names its method in one line. The committed tests in section 12 re-derive the record figures from the assets when they run, so the Tester's re-run is the test suite for the record and the listed generated corpora for cost.

## 1. The record

### 1.1 File and shape

`frontend/src/assets/ebird-slash-spuh.json`, one line of JSON, written only by the snapshot generator.

```json
{
  "v": 1,
  "version": "2029",
  "generated": "2026-12-12",
  "slashes": [
    ["Alpine/Himalayan/Sichuan Thrush", "Alpine Thrush", "Himalayan Thrush", "Sichuan Thrush"],
    ["Blue Petrel/prion sp.", "Blue Petrel"],
    ["Greater/Lesser Scaup", "Greater Scaup", "Lesser Scaup"],
    ["Leach's/Townsend's Storm-Petrel (dark-rumped)", "Leach's Storm-Petrel", "Townsend's Storm-Petrel"],
    ["Rufous/Allen's Hummingbird", "Rufous Hummingbird", "Allen's Hummingbird"]
  ],
  "spuhs": ["ground dove/Inca Dove", "gull sp.", "pitta sp. (genus Erythropitta/Hydrornis/Pitta)"],
  "neither": [
    "Domestic goose sp. (Domestic type)",
    "Domestic lovebird sp. (Domestic type)",
    "lorikeet sp. (Musk/Rainbow/Scaly-breasted Lorikeet hybrid)"
  ]
}
```

(The example shows five of the 1,066 slashes and three of the 727 spuhs; `neither` is shown whole.)

| Field | Meaning |
|---|---|
| `v` | the record's own shape version; the loader accepts only `1` |
| `version` | the snapshot's `version`, copied by the generator (section 3.1) |
| `generated` | ISO date of the run |
| `slashes` | one row per name in eBird's `slash` category: element 0 is the **recorded common name exactly as eBird publishes it**, elements 1 onward are its member species' common names, in the slash's own order |
| `spuhs` | every name in eBird's `spuh` category, exact |
| `neither` | every published name of any **other** category that the runtime fallback (section 4) would otherwise place in a group; derived, never typed in |

Rows are in code-unit order of the name, so a regeneration diff reads cleanly.

Worked readings: `Greater/Lesser Scaup` is a slash whose reports are potential reports of Greater Scaup and of Lesser Scaup. `Alpine/Himalayan/Sichuan Thrush` adds one to each of three species (FR-07). `Blue Petrel/prion sp.` is a slash by category though it holds " sp." (FR-02), and has one member, the named species (FR-07). `ground dove/Inca Dove` is a spuh by category though it holds "/" and no " sp." (FR-02). `gull sp.` is a spuh. eBird publishes the hummingbird pair as `Rufous/Allen's Hummingbird`; the brief wrote it the other way round, and only the published order is recognized.

### 1.2 Key choice

**The key is the recorded common name, matched exactly** (case, spacing and parenthetical included).

- It is the same string `isNonCountableForm` is asked about, so classification and countability can never be asked about two different readings of one row.
- The backup has no species code column.
- Open Question 7 (match by Scientific Name too) is answered **no**. Measured on the stored backup, aggregates only: 62 reports sit under recognized slash or spuh names; the Scientific Name equals the taxonomy's on all 62; a scientific-name match would add 0 rows; 0 rows fall to the fallback. Among the record's 1,793 names no two share a scientific name, so the second key would buy nothing today and would add a second scan and a second way to disagree with FR-36.

**Members are stored as common names**, not codes. The page's merged-view key for a species is its common name, and no member name carries a parenthetical (measured: 0 of 1,763 distinct members), so a member string is the page's key with no join at run time. Codes would cost a lookup table on the page and 8% more gzip (section 1.4). The snapshot join the names would otherwise lack is done in CI (section 3.2).

### 1.3 What the taxonomy holds (measured)

Method: parse the Cornell file, group by `category`, apply the rules of section 2.

| Fact | Value |
|---|---|
| Names in category `slash` / `spuh` | 1,066 / 727 |
| Slashes naming 2 / 3 / 4 / 5 species | 1,015 / 42 / 3 / 1 (46 name three or more) |
| Slashes whose members resolve with no stated treatment | 1,061 of 1,066 |
| Slashes needing a stated treatment | 5 (section 2.2) |
| Members given at subspecies-group level | 0 |
| Distinct member species | 1,763 |
| Most slashes any one species is a member of | 7 |
| Slash names holding " sp." | 3 |
| Spuh names holding "/" in the recorded name | 45 (43 in the merged-view name; two hold it only inside the parenthetical). The brief said 43. |
| Spuh names with no " sp." anywhere | 1 (`ground dove/Inca Dove`) |
| Slash or spuh names `isNonCountableForm` counts | 0 (so FR-03 removes no category name today) |
| Longest slash or spuh name | 60 characters |
| Merged-view names after folding | 1,781 from 1,793 (9 fold groups, 21 names), every group one category, every slash group one member set |
| A merged-view name shared across the two kinds | 0 (FR-20 is not reachable with published names) |
| Other-category published names the bare FR-04 shape rule would list | 18 (hybrid 16, domestic 2). See section 4.2. |
| Characters outside ASCII in record names | U+00F1, U+00F6, U+00FC |

### 1.4 Shipped size (NFR-05)

Method: build the record object from the Cornell file by the section 2 rules, `JSON.stringify`, `zlib.gzipSync` at level 9.

| Shape | Raw bytes | gzip -9 |
|---|---|---|
| **Chosen: names with member common names** | **95,334** | **21,906** |
| names with member species codes | 72,885 | 23,731 |
| with every name's own code added | 91,121 | 30,151 |
| with scientific names added | 125,956 | 43,348 |

The chosen figures exclude the 26-byte `generated` field. The built chunk is the same text wrapped by Vite; the Engineer records the built chunk's two sizes in the build record. For scale, the history asset is 363,148 bytes on disk.

Budget constants, in the generator core and read by the asset test (which gzips the committed file when it runs, never a typed-in number): `SLASH_SPUH_RAW_MAX_BYTES = 131_072`, `SLASH_SPUH_GZIP_MAX_BYTES = 32_768`.

### 1.5 Trust boundary

The record is a **bundled build-time asset**, the `ebird-countability.json` class: defended at build time by a generator that fails closed and at CI time by an equivalence check and an entry-chunk row, **not** by per-entry runtime validation. The loader makes one structural check (`v === 1`, three arrays) and resolves `null` otherwise. If the record ever becomes runtime-loaded from outside the bundle, the durable-cache rule applies in full (per-entry validation, caps, a payload budget).

It holds only names eBird publishes. It holds no user data and is the same for every user.

## 2. The generator

### 2.1 Where it runs

The record is written by `scripts/build-ebird-taxonomy.mjs`, the snapshot generator, at runbook step 4. It needs `category` and `sciName`, which only eBird's taxonomy response carries and which that script already fetches (`https://api.ebird.org/v2/ref/taxonomy/ebird?fmt=json`, one request, key from the environment, never printed). No second fetch, no second script, no new host.

It is written in **both** write modes (`all` and `codes-only`), exactly as the family asset is: behind the revision check, with every write decided before the first write, or nothing. Consequence for this build: the Engineer runs the generator **once**, with the key supplied the way the runbook already states, and with the snapshot unchanged the run is `codes-only` plus the new record.

If eBird's live taxonomy no longer equals snapshot "2029", the run stops and writes nothing (the existing `REVISION_MESSAGE`). That is the standing mid-year refresh, not something to work around; it comes back as a flag (section 16, flag 5).

### 2.2 The pure core

`scripts/lib/ebirdSlashSpuhDerive.mjs`, no I/O, tested over in-memory fixtures as `familiesGenerator.test.ts` tests its sibling.

```ts
export const SLASH_SPUH_ASSET_VERSION = 1
export const SLASH_MEMBERS_MAX = 8            // most today: 5
export const SLASHES_PER_SPECIES_MAX = 16     // most today: 7
export const RECORD_NAME_MAX = 128            // longest today: 60
export type Treatment = 'strip-qualifier' | 'spuh-part' | 'group-to-species'
export const SLASH_TREATMENTS: Readonly<Record<string, { treatment: Treatment; why: string }>>
export function deriveSlashSpuh(taxonomy: readonly TaxonLike[], options: { version: string; generated: string }): SlashSpuhAsset
export function checkSlashSpuh(asset: SlashSpuhAsset, snapshot: SnapshotLike, countability: CountabilityLike, options?: { json?: string }): string[]
export function planSlashSpuh(taxonomy, snapshot, countability, options?): { violations: string[] } | { violations: []; asset: SlashSpuhAsset; json: string }
```

`planTaxonomyRun` calls `planSlashSpuh` beside `families(live, bundle)`; a non-empty violation list is a `stop` plan.

**Member resolution**, from the slash's `sciName` (never from its common name):

1. Split at "/".
2. A part of two words is `Genus epithet`. A part of one word is an epithet that inherits the genus of the part before it (`Aythya marila/affinis`).
3. Each resolved binomial must equal the `sciName` of exactly one taxon of category `species`; that species' `comName` is the member.

**Stated treatments** (FR-09), a table keyed by species code, each row citing why. A row is applied only to the taxon it names.

| Code | Published name | Treatment | Members |
|---|---|---|---|
| `leastp1` | Leach's/Townsend's Storm-Petrel (dark-rumped) | `strip-qualifier`: the scientific name ends in a parenthetical qualifier; drop it, then resolve | Leach's Storm-Petrel, Townsend's Storm-Petrel |
| `y00938` | Leach's/Townsend's Storm-Petrel (white-rumped) | `strip-qualifier` | the same two |
| `y01299` | Blue Petrel/prion sp. | `spuh-part`: one part is exactly `Genus sp.`; it contributes no member (FR-07) | Blue Petrel |
| `y00679` | Campephilus sp./Lineated Woodpecker | `spuh-part` | Lineated Woodpecker |
| `y00675` | Greater Short-toed Lark/Alaudala sp. | `spuh-part` | Greater Short-toed Lark |

A third kind, `group-to-species` (a three-word part is a subspecies group; its member is the species named by its first two words), is defined and tested with synthetic input. It has **zero rows today**; FR-07's subspecies-group rule is held by it the day eBird publishes such a slash, which until then stops the run.

### 2.3 Fail-closed conditions

Each is one violation string and therefore a run that writes nothing and exits non-zero.

| # | Condition |
|---|---|
| S1 | a slash part resolves to no species and no treatment row covers the taxon |
| S2 | a treatment row names a code that is not a slash in the response, or names a slash that resolves without it (a stale table) |
| S3 | a `spuh-part` slash whose dropped part is not exactly `Genus sp.`, or that is left with no member |
| S4 | a slash with fewer than 2 members (1 under `spuh-part`) or more than `SLASH_MEMBERS_MAX` |
| S5 | a member repeated within one slash |
| S6 | a member that is not category `species`, or whose common name ends in a parenthetical |
| S7 | a slash or spuh `comName` that differs from the snapshot's `byCode` entry for its code |
| S8 | two rows of the record with the same name, across all three lists |
| S9 | a fold group (one merged-view name) holding both kinds, or two slashes with different member sets |
| S10 | a slash or spuh whose merged-view name holds " x " |
| S11 | a slash or spuh name the derived countability counts (it would vanish under FR-03 with nothing saying so) |
| S12 | a name longer than `RECORD_NAME_MAX`, or holding a control character |
| S13 | a species that is a member of more than `SLASHES_PER_SPECIES_MAX` slashes |
| S14 | plausibility floors: fewer than 900 slashes or 600 spuhs, more than 16 `neither` names |
| S15 | the JSON over either byte budget (section 1.4) |
| existing | the live taxonomy differs from the snapshot at an unchanged `VERSION` |

`neither` is derived as: every taxon whose category is not `slash` or `spuh` and whose merged-view name the guarded fallback of section 4.1 would class as a slash or a spuh.

The generator duplicates two small name tests (the trailing-parenthetical strip and the fallback shape), because a build script cannot import app TypeScript. The asset test locks both to the app's own functions over every published name, as `countableForms.test.ts` locks `build-countability.mjs`.

## 3. Holding the record in CI

### 3.1 Revision pinning

By construction: `version` is copied from the snapshot inside a plan that exists only past the revision check. By test: `taxonomySlashSpuhAsset.test.ts` fails when the record's `version` differs from the snapshot's (QA-09). A snapshot refresh that forgets the record therefore turns CI red.

### 3.2 The independent re-derivation (FR-09, QA-08)

`frontend/src/lib/taxonomySlashSpuhAsset.test.ts`. None of these legs imports the generator core. Each count below is what the leg measures today; the test reads its figures from the assets and pins only the named residues.

| Leg | Independent source | What it holds | Today |
|---|---|---|---|
| R1 | snapshot `version` | revision equality | equal |
| R2 | snapshot alone: every `byCode` name whose code is neither a species code (`byCom` values) nor a `reportAs` key, and whose merged-view name the app's own fallback classes | the **set of names** in the record's three lists equals it, both directions | 1,796 = 1,796, none on either side only |
| R3 | snapshot species **common** names: rebuild each slash's members from its common name by lending the last part's trailing words, or the first part's leading words, to the bare parts, accepting a part only when exactly one species name results | members equal the record's wherever the rebuild resolves; the unresolved set equals a **named residue**, each of whose rows states its members in the test | resolves 1,058 of 1,066, agrees on all 1,058; residue 8 |
| R4 | the spuh-first shape rule over merged-view names | the kind equals the record's except a **named list in both directions** | agrees on 1,789 of 1,793; record slash and shape spuh: 3; record spuh and shape slash: 1 |
| R5 | the history asset's `slashes` | every history slash still published under its code and name whose name is in the record is in `slashes` | 169 |
| R6 | the real `isNonCountableForm` | true for every name in all three lists | 1,796 |
| R7 | the real `normalizeSpeciesName` | fold groups are one kind, slash groups one member set; no member carries a parenthetical | 9 groups |
| R8 | snapshot `byCom` and `byCode` | every member is a species name; none repeats within a slash; member counts and per-species counts inside their constants | holds |
| R9 | the committed file's bytes | raw and gzip sizes inside the budgets | 95,334 and 21,906 |
| R10 | **the Cornell file**, when present | category for every name and members for every slash, re-derived from `sci_name` by a second implementation written in the test | equal |

R3 is the leg that makes the member check independent in CI: the generator resolves from scientific names, the test from common names, and they meet on 1,058 slashes. Its residue today: the three `spuh-part` slashes, and `Gray/Gray-lined Hawk`, `Herring complex/Lesser Black-backed Gull`, `Pale-legged/Sakhalin Leaf Warbler`, `Red/Red-necked Phalarope`, `Sunda/Sahul Brush Cuckoo`.

R10 never reads the gitignored file unconditionally: it is `describe.skipIf` on the file's absence, takes the file name from the history asset's `inputs` list (the newest `ebird-taxonomy-v*.csv`), and first asserts that file equals the snapshot on every code and name. **It runs on this Mac only.** On GitHub and on a fresh clone the whole-record guarantee is R2 through R8. Runbook step 9 names R10 as a check to run and record at each refresh.

### 3.3 Generator rows

`frontend/src/lib/taxonomySlashSpuhGenerator.test.ts`, in-memory fixture taxa shaped like eBird's rows: one row per condition S1 to S15, each a `stop` plan ("writes nothing" is structural, as in `familiesGenerator.test.ts`), plus the happy path for each treatment kind and the `group-to-species` kind on synthetic input.

## 4. Classification

### 4.1 The rule

```ts
export const RECORDED_NAME_MAX = 256
export type FormKind = 'slash' | 'spuh'
export interface Classified { kind: FormKind; recognized: boolean; members: readonly string[] }
export function classifyRecordedName(name: string, table: SlashSpuhTable): Classified | null
```

In this order, for one recorded name:

1. `name.length > RECORDED_NAME_MAX`: `null`.
2. `!isNonCountableForm(name)`: `null` (FR-03; the only countability test, NFR-10).
3. The name is a key of the record table: `slashes` gives `{ kind: 'slash', recognized: true, members }`; `spuhs` gives `{ kind: 'spuh', recognized: true, members: [] }`; `neither` gives `null`.
4. Otherwise the fallback, on the merged-view name `m = normalizeSpeciesName(name)`: `m` holds " x " gives `null`; else `m` holds " sp." gives an unrecognized spuh; else `m` holds "/" gives an unrecognized slash; else `null`. An unrecognized result has no members (FR-06).

Members are never derived from a recorded name at run time. A source row asserts the module holds no `split('/')` (comments stripped, with a positive leg).

**Open Question 6 is confirmed: spuh first.** Measured over the 1,793 published names: 45 hold both " sp." and "/" in the merged-view name (42 spuhs, 3 slashes); spuh-first agrees with eBird's category on 1,789, slash-first on 1,750.

### 4.2 Why the fallback carries a hybrid guard and the record an exclusion list

FR-04 as written classifies any unrecognized non-countable name by shape. FR-08's record holds only the slash and spuh categories, so every published hybrid and domestic name is "unrecognized". Measured: **18 published names** of other categories are non-countable and have "/" or " sp." in the merged-view name (16 hybrids, 2 domestic types), so FR-04's letter would list them, which FR-05 and QA-05 forbid.

Resolution, with FR-05 taken as governing:

- the " x " test on the merged-view name removes 15 of the 18 by rule, and every hybrid-shaped name a user could invent;
- the record's `neither` list removes the remaining 3 published names (shown in section 1.1), derived by the generator and held by R2.

After both, a whole-snapshot sweep finds no hybrid, intergrade, domestic or form name classified. The " x " test is not a countability test (FR-03 is untouched: it runs only on names the predicate already rejected); it is the same substring `isNonCountableNameShape` uses to recognize a hybrid. This is flag 1.

### 4.3 The predicate's symmetric difference against the name-shape rule

Both directions, from the whole-record measurement (R4 pins the lists):

| Direction | Count | Names |
|---|---|---|
| Record says slash, spuh-first shape says spuh | 3 | `Blue Petrel/prion sp.`, `Campephilus sp./Lineated Woodpecker`, `Greater Short-toed Lark/Alaudala sp.` |
| Record says spuh, shape says slash | 1 | `ground dove/Inca Dove` |
| Shape (unguarded) says slash or spuh, record says neither | 18 | the 16 hybrids and 2 domestic types of section 4.2 |
| Record says slash or spuh, shape says neither | 0 | |

A build that reverts to name shape fails on each of the first four names (QA-02), and a build that drops the guard or the list fails the third row (QA-05).

## 5. The lazy-load seam

`frontend/src/lib/taxonomySlashSpuhAsset.ts`, a copy of `taxonomyHistoryAsset.ts`'s shape:

```ts
export interface SlashSpuhRecord {
  v: 1; version: string; generated: string
  slashes: readonly (readonly string[])[]; spuhs: readonly string[]; neither: readonly string[]
}
export function loadSlashSpuh(): Promise<SlashSpuhRecord | null>
export function _resetSlashSpuhForTests(): void
```

- Exactly one `import('../assets/ebird-slash-spuh.json')`, in this file and nowhere else.
- A memoized promise; any failure, or a body that is not the `v: 1` shape, resolves `null` and stays `null` for the session, as the history loader does. There is no retry, no error surface, no alert (FR-11).
- The module imports no transport, storage or Tauri module.
- On web/Pi the chunk is a file from the user's own server; in the Tauri apps it is a bundled same-origin chunk. No CSP entry, no `http:allow-fetch` entry, no new host (NFR-02).
- No backend twin: the Python backend never reads the record.

`entryChunk.test.ts` gains rows, modeled on the history asset's: the asset is absent from the entry graph and from Species Detail's static graph; the loader names the asset exactly once and only inside `import()`; a positive leg shows the graph walk does reach the loader from the tab. Existing rows are not edited.

## 6. The derivation

All in `frontend/src/lib/taxonomySlashSpuh.ts`. Pure functions, no React, no I/O, no module-level cache keyed on user content. Every table keyed on a name is a `Map`.

### 6.1 Types

```ts
export interface RecordEntry { kind: FormKind | 'neither'; members: readonly string[] }
export type SlashSpuhTable = ReadonlyMap<string, RecordEntry>
/** Built once per record object; memoized in a WeakMap keyed on the record. */
export function slashSpuhTableFor(record: SlashSpuhRecord): SlashSpuhTable

export const UNRECOGNIZED_ENTRIES_MAX = 256

export interface EntryTally { slashReports: number; spuhReports: number; unrecognizedReports: number }

export interface SlashSpuhIndex {
  /** merged-view name -> tallies over the whole backup */
  readonly entries: ReadonlyMap<string, EntryTally>
  /** merged-view slash name -> its RECOGNIZED rows, by reference, in file order */
  readonly slashRows: ReadonlyMap<string, readonly ObservationEntry[]>
  /** member species common name -> the merged-view slash names it is a member of, first-seen order */
  readonly slashesOf: ReadonlyMap<string, readonly string[]>
  /** reports under unrecognized names past the entry cap, or 0 */
  readonly omittedReports: number
}
export function buildSlashSpuhIndex(observations: readonly ObservationEntry[], table: SlashSpuhTable): SlashSpuhIndex

export interface ListEntry { name: string; kind: FormKind; reports: number; unrecognizedReports: number }
export interface SlashSpuhList {
  readonly slashes: readonly ListEntry[]
  readonly spuhs: readonly ListEntry[]
  readonly count: number               // slashes.length + spuhs.length: the chip (FR-14)
  readonly hasUnrecognized: boolean    // FR-19's statement
  readonly omittedReports: number
  readonly rank: ReadonlyMap<string, number>   // entry name -> position in the selector's order
}
export function orderSlashSpuh(index: SlashSpuhIndex, selectorOrder: readonly string[]): SlashSpuhList

export type PotentialFigure =
  | { state: 'reports'; total: number; lines: readonly { name: string; reports: number }[] }
  | { state: 'none-in-view' }
export function potentialFigure(
  index: SlashSpuhIndex, species: string, view: SightingsView, rank: ReadonlyMap<string, number>,
): PotentialFigure | null
```

`buildSlashSpuhIndex` takes no filter, no toggle and no selection: FR-18's "whole backup" is its signature.

### 6.2 The one row pass

One loop over `observations`. Per row, with `name = o.commonName`:

1. `classifyRecordedName(name, table)`; `null` ends the row.
2. `m = normalizeSpeciesName(name)`.
3. Entry admission: if `entries` has no `m` and the row is unrecognized and `UNRECOGNIZED_ENTRIES_MAX` unrecognized-created entries already exist, add one to `omittedReports` and end the row. Otherwise get or create the tally.
4. Add one to `slashReports` or `spuhReports`, and to `unrecognizedReports` when unrecognized.
5. For a **recognized slash** only: get or create `slashRows[m]`; on creation, append `m` to `slashesOf[member]` for each member; push the row reference.

Entry kind (FR-16, FR-20): an entry sits in the slash group when `slashReports > 0`, else in the spuh group; its count is `slashReports + spuhReports` (FR-18).

Spuh rows are never retained, which is what "the figure counts slashes only" means structurally. One reference is held per recognized slash row; a three-way slash costs one reference, not three, and still adds one to each member's figure because each member's `slashesOf` names the same row list (FR-07: at most once per species, since S5 forbids a repeated member and S9 forbids a fold group with two member sets).

### 6.3 Where it runs, its memo key, and release

In `SpeciesDetail.tsx`, mirroring the history index:

```ts
const slashSpuhIndex = useMemo(
  () => (readyObservations && slashSpuhRecord ? buildSlashSpuhIndex(readyObservations, slashSpuhTableFor(slashSpuhRecord)) : null),
  [readyObservations, slashSpuhRecord],
)
```

- **Once per loaded backup**: the key is the observations array's identity and the record object's identity. No toggle, filter or selection is in the key, so none can rerun the pass (NFR-04).
- **Why the page and not a worker or a module memo**: the page is the only reader, the measured worst case is under 30 ms (section 7), and a page `useMemo` has the release behaviour FR-39 needs with no extra mechanism. A `WeakRef` module memo (`lib/speciesIndex.ts`) would be the choice if a second tab ever read it.
- **Release**: a backup replace, remove or reload bumps the files epoch; the page's load effect leaves the ready phase; `readyObservations` is no longer the old array; the memo returns `null` and the old index, with its row references, is unreachable. The index holds references to rows of the array it was built from and nothing else of the user's. Nothing is written anywhere (FR-39).
- The WeakMap behind `slashSpuhTableFor` is keyed on the record object, which is bundled data, so it holds nothing of the user's.

### 6.4 The list (FR-16, FR-17)

`orderSlashSpuh(index, sortedSpeciesList)` walks the page's own `sortedSpeciesList` once and emits each key that is an entry, into its group. In the merged view that list is exactly the order the selector shows with Show all forms on, so FR-17's "same relative order" holds **by construction, with no second sort and no second comparator**. Every entry name is one of the page's keys, because both are `normalizeSpeciesName(o.commonName)`.

Keys longer than `RECORDED_NAME_MAX` are skipped by a length test before the `Map` lookup. The walk also fills `rank` for the entries.

Memo: `[slashSpuhIndex, sortedSpeciesList, mergeSubspecies]`, computed only while `mergeSubspecies` is true (with Show subspecies on the page's keys are raw names and the control is not drawn).

### 6.5 The figure (FR-26 to FR-35)

```ts
// frontend/src/lib/sightingsView.ts
export interface SightingsView { county: string | null; from: string; to: string }
export function isViewFiltered(view: SightingsView): boolean
export function inSightingsView(o: Pick<ObservationEntry, 'county' | 'date'>, view: SightingsView): boolean
```

`inSightingsView` is the three-line test the Sightings memo holds inline today (`county` equality, `date` against `from` and `to`). **It is extracted, not copied**: the `speciesObs` memo, the `totalFilteredChecklists` memo and the figure all call the one function, so FR-27's "same predicate as the Sightings card" is one definition, and a source row fails any comparison of a row's `county` or `date` against the filter state written inline in `SpeciesDetail.tsx` again. The Engineer confirms by search that those two memos are the only inline copies and migrates any other.

`potentialFigure(index, S, view, rank)`:

1. `names = index.slashesOf.get(S)`; absent gives `null` (FR-32: nothing drawn).
2. For each name: with no filter active the count is `slashRows.get(name).length`, **no row visited**; with a filter active it is the number of that list's rows passing `inSightingsView`.
3. Lines with a count above zero, sorted by count descending then `rank` ascending (FR-28). At most `SLASHES_PER_SPECIES_MAX` lines, a bound the record sets and a file cannot raise.
4. No line left gives `{ state: 'none-in-view' }` (FR-31), reachable only with a filter active because every list is non-empty.

The host calls it only when `mergeSubspecies`, a species is selected, **and `countableKeys.has(selectedSpecies)`** (FR-32: the page's own existing set, built from `isNonCountableForm`, so a key whose every recorded name is a non-countable form, such as a domestic type folded under its parent's name, gets no figure). Memo: `[slashSpuhIndex, slashSpuhList, mergeSubspecies, selectedSpecies, countableKeys, countyFilter, dateRange.from, dateRange.to]`. `showSpuh` and `showEscapees` are not inputs (FR-27).

- **Species change**: a `Map.get` and at most 16 array lengths with no filter; with a filter, a pass over that species' potential reports only.
- **Filter change**: a pass over the selected species' potential reports, which is at most the backup's slash reports and never touches another row (NFR-04).
- **FR-35** holds by construction where every report under the slash's merged-view name is recognized: the list's count and the unfiltered line are the same row list's length. The one exception is section 15, item 1.

## 7. Cost at the cap (NFR-04)

Method: a JavaScript prototype of sections 4.1, 6.2 and 6.5 (with the countability replica), run on generated corpora of 37,500, 75,000 and 150,000 rows; CPU time by `process.cpuUsage()`, best of 15 after a warm-up; the record table built from the Cornell file. Corpora use public eBird names and invented names only. These are prototype figures on this Mac; the committed rows (section 12.4) are work counts.

| Corpus at 150,000 rows | Pass, ms | Doubling ratios | Entries | References held |
|---|---|---|---|---|
| A: typical, 2% slash or spuh over 600 species | 12.6 | 2.14, 2.24 | 60 | 1,500 |
| B: every row a recognized slash, all 1,066 names | 14.8 | 1.89, 1.94 | 1,064 | 150,000 |
| C: every row the one five-member slash | 8.6 | 2.06, 2.01 | 1 | 150,000 |
| D: every row its own unrecognized slash-shaped name | 26.7 | 1.98, 2.17 | 256 (cap) | 0 |
| E: every row its own countable name | 16.2 | 2.29, 1.63 | 0 | 0 |
| F: every row its own 128-character spuh-shaped name | 25.0 | 1.87, 1.95 | 256 (cap) | 0 |
| G: 2,400 distinct equal-length names of 20,005 characters | 0.02 | 1.9 (1,200 to 2,400 rows) | 0 | 0 |

| Other step | Measured |
|---|---|
| Record table build (1,796 keys), once per session | 1.27 ms |
| Species change, no filter, worst species (150,000 potential reports) | 0 rows visited; under 0.001 ms |
| Filter change, worst species (150,000 potential reports) | 150,000 rows visited; 0.69 ms |
| Filter change on 300 slash rows with 0, 75,000 and 149,700 other rows added | 300 rows visited in all three |
| Stored backup (aggregates only): pass | 1.3 ms; 15 entries; 0 unrecognized; 0 entries mixing kinds |

**Panel rows.** The list can hold at most 1,781 recognized entries (the record's merged-view names) plus 256 unrecognized: 2,037 rows. A static-DOM proxy (plain elements, no React, 393px wide, headless) built 2,048 two-line button rows in 35 ms in Chromium and 100 ms in WebKit; 16,384 rows took 303 ms and 2,371 ms. That is the measured reason for the unrecognized cap. The Engineer re-measures the real panel at 2,037 rows in both engines and records it; the cost is paid per open and per re-draw of the open panel (a selection change re-renders it), not while it is closed, because a closed panel is not in the document (FR-15).

## 8. Security declarations (NFR-06)

### 8.1 Declared scans over user-file text

| Scan | Module | Reads | Linearity argument | Bound it relies on |
|---|---|---|---|---|
| The row pass | `taxonomySlashSpuh.ts`, `buildSlashSpuhIndex` | `o.commonName` | one loop; per row a length test, `isNonCountableForm` (two `Set.has`, `endsWith`, `includes`, one normalize), one `Map.get`, one normalize, two `includes`, at most two `Map` operations on the merged-view name, and for a recognized slash one `Map.get` and one push. Each is linear in the name's length and the name is at most 256 characters | `RECORDED_NAME_MAX = 256`, tested before any other read of the name |
| The list walk | `taxonomySlashSpuh.ts`, `orderSlashSpuh` | the page's keys | one loop, a length test then one `Map.get` per key | the same |
| The figure pass | `taxonomySlashSpuh.ts`, `potentialFigure`; `sightingsView.ts` | `o.county`, `o.date` | one loop over one species' retained rows; per row one string equality and two string comparisons against the filter's own short values | rows visited are at most the retained slash rows |
| The breakdown sort | `potentialFigure` | none (counts and ranks) | at most `SLASHES_PER_SPECIES_MAX` items | a constant the generator enforces (S13) |
| The slash-break test (added at the security review's L-1) | `taxonomySlashSpuh.ts`, `slashBreaksAllowed`, called by both name sites in `SlashSpuh.tsx` | one listed or breakdown name, at render | a length test, then one forward `charCodeAt` loop counting "/" that returns at the first slash past `SLASH_MEMBERS_MAX - 1` | `RECORDED_NAME_MAX = 256`, tested inside the function before the loop |

No regular expression is applied to user text in any new module. No loop is driven by a number read from the file. No date arithmetic is done (dates are compared as the strings the page already compares).

**Key-length bound.** Every `Map` keyed on a recorded or merged-view name holds keys of at most 256 characters, far inside the 16,383-character limit below which V8's `Map` stays linear. A name over 256 characters is rejected by a length test, so equal-length names of 20,005 characters cost one comparison each (corpus G). The record's own names are at most 128 characters by S12, half the runtime guard; the asset test reads the longest name from the record and fails if it exceeds half of `RECORDED_NAME_MAX`.

**Every-row-its-own-key leg.** Corpora D, E and F: ratios between 1.63 and 2.29 across two doublings.

### 8.2 Allocations sized from file content, and their second bound

| Allocation | Grows with | Second bound the content cannot inflate |
|---|---|---|
| `entries` | distinct merged-view names | recognized entries need a key of the bundled record, so at most its merged-view names (1,781 today); unrecognized entries stop at `UNRECOGNIZED_ENTRIES_MAX = 256`; past it only an integer grows |
| `slashRows` | recognized slash rows | one reference per row, no multiplier (section 6.2); keys are record names |
| `slashesOf` | recognized slash names seen | keys and values are record strings; at most `SLASHES_PER_SPECIES_MAX` per species |
| the panel's rows | `entries` | the same 2,037; and each row draws at most `SLASH_MEMBERS_MAX - 1` `<wbr>` nodes, because BirdName draws one per "/" and the slash breaks are asked for only up to that count (security L-1; measured in the built app, both engines, with 256 unrecognized names of 255 or 256 slashes: 81,739 elements in the panel, 66,441 of them `<wbr>`, without the cap; 16,458 and 1,160 with it) |

The 1,781 is a real-data figure about the bundled record, not a bound on a file; it is a bound here only because admission of a recognized entry is a lookup in that record. That is stated so no later change loosens the lookup into a shape test.

### 8.3 Lookup safety

`Map` throughout; no object is indexed by a recorded name anywhere in the new modules (a source row holds this with comments stripped). `__proto__`, `constructor`, `toString` and `hasOwnProperty` as whole names are countable by shape and never reach a table. Measured through the prototype: `__proto__/constructor` lists as one unrecognized slash; `hasOwnProperty sp.` and `valueOf/toString sp.` as unrecognized spuhs; none throws and none alters a table's prototype.

### 8.4 Ids, ARIA and text

- The panel id and each group label's id come from one `useId()` in the control plus a literal suffix (`-slashes`, `-spuhs`). No id, `aria-controls`, `aria-labelledby` or key is built from a name; list keys are indexes.
- Names reach the page only as text children of `<BirdName>`. No `dangerouslySetInnerHTML`, no name in an `href`, no name in a class or style.
- No URL is built. The breakdown links are in-app selection, not navigation.

### 8.5 The hostile set (section 12.5 turns each into a row)

`__proto__`, `constructor`, `toString`, `hasOwnProperty` as whole names; `__proto__/constructor`; `hasOwnProperty sp.`; a file where every row is its own countable name, its own slash-shaped name, and its own 128-character spuh-shaped name; 2,400 distinct equal-length names of 20,005 characters holding "/"; a 257-character name and a 256-character name (the guard's two sides); the names "/" and " sp." alone; a recognized name in another case, and with a trailing space; a recognized name with an invented parenthetical appended; a name holding a line separator and a right-to-left override (written as escapes in the test source, with a row asserting the source holds no literal); 300 unrecognized names (the cap's far side); a hybrid-shaped name holding "/".

### 8.6 Rule files: `paths`, file by file

| File | Holds | `security.md` | `bird-names.md` | `ui.md` |
|---|---|---|---|---|
| `frontend/src/lib/taxonomySlashSpuh.ts` | the three scans | **add** | covered by `frontend/src/lib/taxonomy*` | |
| `frontend/src/lib/sightingsView.ts` | the row predicate | **add** | | |
| `frontend/src/lib/taxonomySlashSpuhAsset.ts` | the loader | **add** (as its history sibling is listed) | covered | |
| `frontend/src/lib/taxonomySlashSpuhCopy.ts` | copy | | covered | **add** (as the other copy modules are listed) |
| `frontend/src/components/speciesDetail/SlashSpuh.tsx` | renders names, builds ids | **add** `frontend/src/components/speciesDetail/SlashSpuh*.tsx` | covered by `speciesDetail/**` | covered by `components/**` |
| `frontend/src/assets/ebird-slash-spuh.json` | the record | | **add** (assets are listed one by one) | |
| `scripts/lib/ebirdSlashSpuhDerive*` | generator core | | **add** | |
| `scripts/build-ebird-taxonomy.mjs`, `scripts/taxonomy-history-input/README.md` | generator, runbook | | already listed | |
| `website/tools/verify/verify-slash-spuh.mjs` | harness | | | `testing.md` already gates `website/tools/verify/**` |

Existing modules this declaration relies on, checked: `lib/speciesUtils.ts` (the predicate and the normalize) and `speciesDetail/ui.tsx` are already inside `security.md`'s gate. `frontend/src/components/SpeciesDetail.tsx` is **not**, and stays out: after this change it holds none of the new scans (it calls them), and the predicate it held inline moves into `sightingsView.ts`, which is gated.

Body entries the Engineer writes in the same change: in `bird-names.md`, one bullet naming the record as a further build-time taxonomy asset, its rules (category decides, members from the record only, the `neither` list, the treatment table) and its runbook step; in `security.md`, one line under the declared-scan rule naming this pass and `RECORDED_NAME_MAX`.

## 9. Components

### 9.1 New: `frontend/src/components/speciesDetail/SlashSpuh.tsx`

```ts
export function SlashSpuhControl(props: {
  list: SlashSpuhList
  selectedSpecies: string | null
  onPick: (name: string) => void
  panelHost: HTMLElement | null
}): JSX.Element

export function PotentialSlashFigure(props: {
  figure: PotentialFigure
  onOpenSlash: (name: string) => void
}): JSX.Element
```

`SlashSpuhControl` mirrors `SubspeciesExplorerControl` and `SplitsLumpsControl` part for part, so the three behave as one family:

- `const [open, setOpen] = useState(false)` inside the control. **The control owns its open state** (FR-13): session-only, never stored, reset whenever the control unmounts.
- A `.sr-ctl-row` wrapper carrying the Escape handler: when open, `stopPropagation()`, close, focus the toggle (FR-25). Because React events bubble through a portal along the component tree, Escape pressed inside the portaled panel reaches it.
- A `Button` toggle with `aria-expanded` and `aria-controls={panelId}`, the label, the chip (`nameCountLabel(list.count)`), the caret.
- `{open && <PanelSlot host={panelHost}>...}`: closed means not in the document (FR-15).
- The panel: the head line; when `list.count === 0` the one empty line and no list (FR-21); otherwise up to two groups, each a labeled `<ul>` (`aria-labelledby` the group label's id) whose items are `Button` rows holding `<BirdName commonName={entry.name} breakAfterSlash />` in its non-link form and the count as text; a group with no entries and its label are not rendered (FR-16); the unrecognized mark on a row with `unrecognizedReports > 0`; the unrecognized statement when `list.hasUnrecognized`; the omitted line when `list.omittedReports > 0`.
- A row carries `aria-current="true"` when `entry.name === selectedSpecies` (FR-24).
- On a row press: `setOpen(false)`, **focus the toggle**, then `onPick(entry.name)`. The toggle focus is synchronous, so focus is never on a removed node while the host's frame callback is pending.

`PotentialSlashFigure` renders the three states of `PotentialFigure`; `null` is the host not rendering it at all. Each breakdown line is `<BirdName commonName={line.name} hasEntry onOpenSpecies={onOpenSlash} breakAfterSlash />` with the line's count as text; no `taxonCode` is passed, so no site mark is drawn (PRD, out of scope).

### 9.2 Changed: `SpeciesDetail.tsx`

- State `slashSpuhRecord`, loaded by an effect on `phase.tag === 'ready'` beside the history asset's, with the same cancelled-flag shape.
- The memos of sections 6.3, 6.4 and 6.5.
- The third control, after `SplitsLumpsControl` inside `.sr-taxtools-row`, rendered when `slashSpuhList` is not null (which already implies ready, merged view and record loaded), passed `panelHost={taxToolsHost}`.
- The figure, rendered inside the selected-entry detail container when the figure memo is not null.
- `detailRef` and `tabIndex={-1}` on the existing selected-entry detail container (the column that today wraps the filter strip, the cards and the sections).
- `pickSlashSpuh` (section 11).
- The predicate call sites (section 6.5).

### 9.3 Not changed

`speciesDetail/ui.tsx`, the two neighbor controls, `<BirdName>`, `Button`.

### 9.4 The shared panel host: the contract the third control joins

- One host element, `taxToolsHost`, held as state and placed after the row; each control portals its own open panel into it through `PanelSlot`.
- Each control owns its own `open`; none reads or sets another's (FR-15).
- More than one panel can be open. Panels then sit in the host in the order they were opened, which is how the two existing controls already behave; this build does not change it.
- Until the host element exists, `PanelSlot` renders in place; the control must not assume the host on its first render.

## 10. Copy module

`frontend/src/lib/taxonomySlashSpuhCopy.ts` holds every string the two components show. The words are The Designer's (PRD Open Question 4 lists proposals); this section fixes only the exports, so the corpus sweep and the Help guard have names to import.

| Export | Kind | Used for |
|---|---|---|
| `CONTROL_LABEL` | string | the toggle; the Help paragraph's lead |
| `nameCountLabel(n)` | function | the chip; the unit word is not "species" (FR-14) |
| `reportCountLabel(n)` | re-export of the house function | row and line counts |
| `GROUP_SLASHES`, `GROUP_SPUHS` | strings | group labels |
| `PANEL_HEAD` | string | includes the whole-backup sentence (FR-18) |
| `EMPTY_LINE` | string | FR-21 |
| `MARK_UNRECOGNIZED` | string | FR-19's mark |
| `UNRECOGNIZED_NOTE` | string | FR-19's statement |
| `omittedLine(n)` | function | reports left out by the cap |
| `FIGURE_LABEL`, `FIGURE_NOTE` | strings | FR-30 |
| `figureTotalLabel(n)` | function | the figure's number with its noun |
| `FILTERED_LINE` | string | FR-31 |

No string holds an em dash. Count-bearing strings are functions so the sweep can generate them per render state.

## 11. Selection and state

### 11.1 A pick, from the list or from a breakdown link

One handler in the host serves both (`onPick` and `onOpenSlash`):

```ts
const detailRef = useRef<HTMLDivElement>(null)
const pickSlashSpuh = useCallback((name: string) => {
  detailRef.current?.focus({ preventScroll: true })   // a breakdown link is about to unmount under the focus
  setShowSpuh(true)
  revealAndSelect(name)
  requestAnimationFrame(() => jumpTo(detailRef.current, { block: 'start' }))
}, [revealAndSelect])
```

- **The page's own selection path** is `revealAndSelect`, the function every in-page route already uses; it ends in `selectSpecies` (FR-22, FR-29).
- **Show all forms** is `showSpuh`. `revealAndSelect` turns it on only when the key is hidden; FR-22 asks for it on after every pick, so the handler sets it first, unconditionally. With published names the two agree; they differ only for an edited file in which one merged-view name holds both a countable recorded name and a slash or spuh report.
- **Filters** (`countyFilter`, `dateRange`) and `mergeSubspecies` are not touched.
- **Show escapees**: `revealAndSelect` turns it on when the picked name is in the escapee set, which is the page's existing behaviour for every route and the only way such an entry could be shown. Section 16, flag 4.
- **Focus (FR-23)**: the target is the selected entry's detail container, `detailRef`, the start of the detail the page's own "open this species" path scrolls to. It is focused by `jumpTo`, which scrolls with the reduced-motion rule and focuses with `preventScroll`. Two things keep focus off the document body in the frame before that: on a list pick the control has already put focus on its toggle (section 9.1), which covers a pick made with no species selected, when the detail container does not exist yet; on a breakdown link's pick, where there is no toggle, the handler's first line focuses the detail container, which is mounted because a species page is showing. The harness asserts element identity, not "not body".

### 11.2 Data states

| State | Control | Figure |
|---|---|---|
| No backup, loading, load failed (FR-38) | not rendered: the index memo is `null` outside the ready phase | not rendered |
| Ready, record not yet loaded, or failed to load (FR-11) | not rendered | not rendered |
| Ready, Show subspecies on (FR-12, FR-32) | not rendered, and its panel with it | not rendered |
| Ready, merged view, no slash or spuh report (FR-21) | rendered, zero count | not rendered |
| Ready, merged view, selected species has potential reports | rendered | `reports`, or `none-in-view` under a filter |

### 11.3 A files-epoch change (FR-39)

The load effect already keys on the files epoch. On a replace, remove or reload the phase leaves `ready`; both memos return `null`; the control unmounts, so its `open` state and any open panel go with it (FR-13); when the new backup is ready both memos run on the new array. The record state survives, because it is bundled data and not the user's. No deferred work is scheduled by this feature except the one focus frame, which reads a ref and stores nothing, so no generation capture is owed.

Leaving the tab and returning does not unmount the control, so its open state stays, as for its neighbors (FR-13). The panel adds no document listener, scroll lock or focus trap, so nothing is owed to the tab-showing rule.

## 12. Test plan

### 12.1 The record (section 3)

`taxonomySlashSpuhAsset.test.ts` (R1 to R10) and `taxonomySlashSpuhGenerator.test.ts` (S1 to S15, treatments).

### 12.2 Whole-asset classification sweep (NFR-13, QA-02, QA-03, QA-05)

`taxonomySlashSpuh.test.ts`, over every `byCode` name of the snapshot through the real `classifyRecordedName` and the real record:

- every `slashes` name classifies as a recognized slash with the record's members; every `spuhs` name as a recognized spuh;
- every other published name classifies `null`;
- no name `isNonCountableForm` counts classifies as anything;
- rows a wrong implementation fails, each named: `ground dove/Inca Dove` is a spuh; `Blue Petrel/prion sp.` is a slash with one member; `Canada Goose (moffitti/maxima)` is `null`; `lorikeet sp. (Musk/Rainbow/Scaly-breasted Lorikeet hybrid)` is `null`; one published hybrid holding "/" in its merged-view name, chosen by the test from the snapshot, is `null`;
- the section 4.3 table, both directions, as counted sets;
- fallback rows (QA-04): an invented "/" name, an invented " sp." name, one with both (spuh), one with neither, one hybrid-shaped.

### 12.3 Derivation rows

- QA-01: every count equals an independent row count over a hand-written fixture in which `count` (individuals) differs from rows.
- FR-07: a three-way slash report adds one to each of three species; a `spuh-part` slash adds to its named species only; the two storm-petrel recorded names land under one merged-view entry and one line.
- FR-16, FR-20: grouping; a mixed-kind merged-view name appears once, in the slash group, with both counts.
- FR-17: the list's order equals the filtered `sortedSpeciesList` for a fixture whose taxonomic and alphabetical orders differ.
- FR-28: count descending then selector order, with a tie.
- FR-31, FR-32: `none-in-view` only under a filter; `null` for a species with no potential report.
- **FR-35**, over every slash of the record in a generated fixture holding each once: the unfiltered line's count equals the list entry's count.
- **FR-36**, over every slash the history asset and the record share (169 today): on a fixture holding rows under each, the count `taxonomyHistory.ts` gives for the recorded name equals the figure's line. Measured premise: none of those names sits in a fold group, and one carries a parenthetical.

### 12.4 Speed, as work counts (NFR-04, QA-47)

No production counter is added. The fixture rows are objects whose `commonName`, `county` and `date` are getters that count their reads.

- The pass reads `commonName` the same number of times per row at N and at 2N rows, for corpora A, D, E and F of section 7.
- The pass reads no `county` and no `date`.
- A filter change reads `date` and `county` only on the selected species' retained rows: the count is identical with 0, 75,000 and 149,700 non-slash rows added.
- A species change with no filter reads no row field at all.
- Changing `showSpuh`, `showEscapees`, the filter or the selection does not call `buildSlashSpuhIndex` again (a component row counting calls through a module mock).
- A CPU doubling quotient through `frontend/src/test/cpuTiming.ts` is local-only behind `SR_SKIP_LOCAL_ONLY_TIMING`, unless the Tester measures a margin on CI's Node with a control.

### 12.5 Hostile rows (QA-48)

One row per item of section 8.5: no throw; listed or omitted exactly as section 4.1 says; the rendered tab holds no `id`, `aria-controls` or `aria-labelledby` value containing file text; the cap leaves 256 unrecognized entries and the right omitted count; the 20,005-character corpus is walked first on a capped replica so a hang cannot outlive the test's timeout.

### 12.6 "No number moves" (FR-37), shown structurally

1. **Import graph**: no file under `frontend/src` imports `taxonomySlashSpuh*` except `SpeciesDetail.tsx` and `speciesDetail/SlashSpuh.tsx` (comments stripped; a positive leg shows the scan finds those two). No other tab can be reached by the feature.
2. **Removal equals absence**: Species Detail rendered on one fixture twice, once with the loader resolving the record and once resolving `null`. With the feature's own nodes removed from the first (they carry one `data-sls` marker each), the text of the selector's count, the Sightings card, the Subspecies and Forms breakdown and its footnote, and every Splits/Lumps/Renames count equals the second, for each combination of the three switches and a filter.
3. **The predicate extraction lands first**, in its own commit, behind a golden written and passing on the commit before it: the Sightings figures for a fixture across county and date combinations. That keeps a refactor's proof separate from a feature's.
4. `countableKeys`, `displaySpeciesList` and `sortedSpeciesList` are not edited; a potential report enters no count but the figure's.

The Engineer checks that the new `useId()` sits under no byte-for-byte markup fixture; none covers Species Detail today.

### 12.7 Component and real-engine rows

Component (`SlashSpuh.test.tsx`, jsdom): FR-12 to FR-15, FR-19, FR-21, FR-22 (switch on, filters and the other switches as they were), FR-24, FR-25 (Escape does not reach an outer handler; focus returns to the toggle), neighbors' panels unaffected, focus identity after a pick.

Real engine: **one new harness, `website/tools/verify/verify-slash-spuh.mjs`**, in Chromium and WebKit, joined to `ORDER` and a shard. It is under `website/tools/`, which is published, but it is **ordinary tooling, not held copy**: it lands with the build like the harnesses before it, and is reviewed for what a published file may not hold (no local path, host name, credential or user data; any made-up id is plainly fake). It covers QA-45, QA-46, QA-49 and QA-50:

- data: the synthetic demo dataset copied to a temporary data directory by the harness with hand-written rows appended (public eBird names, made-up `S9` ids); the committed demo dataset is not edited (PRD Open Question 3);
- setup dismissed through `dismissSetup`; eBird-backed paths answered in the browser and counted before any loop;
- layout: document scroll width against the viewport and ink rectangles of each label and name, at 320px with 200% text and at 393, 768 and 1280px, panel open and figure showing, in Inter (`SR_VERIFY_FACE_DIR`) and SF, each leg printing its face;
- the accessibility tree; a pick by keyboard with focus identity; Escape;
- rehearsed with `SR_VERIFY_SLOW_MS=300` in both engines before it leaves QA.

### 12.8 Help and copy guards

- `taxonomySlashSpuhPublishedClaims.test.ts`, shaped like the history feature's: it reads only this feature's passages in `docs/HELP.md` (the paragraph led by `CONTROL_LABEL`, the bullet led by `FIGURE_LABEL`), with a non-vacuity leg per claim, and ties each FR-40 property to code: whole backup (the builder takes no filter); a pick turns on Show all forms (the handler); slashes only and follows the filters (spuh rows are never retained; the figure takes the view); a potential report counts toward no species (12.6, row 1); a three-way slash is a potential report of each species (the sweep); an unrecognized name is listed and assigned to no species (the classifier). It also fails on an em dash or a number followed by a unit of names in the passage (FR-41, QA-40, QA-41).
- The copy module joins the house corpus sweep with a corpus generated per render state (counts 0, 1, 2, and large): singular and plural agreement, no em dash, American spelling list, mid-sentence title case.

## 13. Constraints for The Designer (no visual decision is made here)

1. **Placement of the figure (FR-34).** It must be drawn when the filter leaves none of the species' own reports in view, and in that state the Summary and Sightings cards are not rendered. So it cannot live only inside either card. It sits inside the selected-entry detail container, outside the fragment that holds those two cards, in the merged view only: the same region the Subspecies and Forms section and the Splits/Lumps/Renames section already occupy for the same reason. Where among them is yours. If you want it inside a card, FR-34 has to be relaxed first (PRD Open Question 2).
2. **Three controls in one row.** At 640px and below the row is already a column of full-width toggles, so the third control adds one more toggle's height above the selected species' detail on phones. Above 640px the row wraps. At 320px with 200% text the label and chip must fit or wrap inside a full-width toggle; a `nowrap` label owes a measurement there.
3. **The panel's length.** Up to 2,037 rows in the extreme; 15 on the stored backup. The rows are buttons in two lists, as the two neighbors' are (flag 6).
4. **Three figure states**: number with breakdown; the one filtered-to-zero line; not drawn. There is no zero state.
5. **Two marks need words**: the unrecognized mark (a row can be wholly or partly unrecognized; one mark is the default) and the omitted line.
6. **Focus lands on the detail container** after a pick; it needs a visible focus treatment consistent with the two neighbor sections' focus targets.
7. Group labels are real text a screen reader reads; counts are real text; a row's name and count are one accessible name, each fact once.
8. Long slash names break after their slashes (`breakAfterSlash`), never mid-word.

## 14. Release: the version set and the pictures

**Version set this change touches (list only):** `frontend/package.json`; `src-tauri/tauri.conf.json` (version and `bundle.android.versionCode`); `CHANGELOG.md`; `website/index.html` (the version pill, its `aria-label`, the footer line); the three Fastlane changelogs for the new version code (held copy); `pipeline/android-release/fdroid/com.dtgibson.snowraven.yml` (`CurrentVersion`, `CurrentVersionCode`, three `Builds` entries). Also at release, outside the six: the App Store What's New line (held copy). The number is the next free patch at release time.

**The five pictures (FR-43)** and whether a committed tool can retake each:

| Picture | Committed tool | Retake |
|---|---|---|
| `website/assets/shots/species.webp` | `website/tools/capture.mjs` then `process-img.mjs` | yes |
| `05-species-detail.png`, `iphone-6.9` (raw and composed) | `capture-appstore.mjs`, `compose-appstore.mjs` | yes |
| `05-species-detail.png`, `iphone-duo` | the same | yes |
| `05-species-detail.png`, `ipad-13` | the same script's own header says the iPad frame on disk is not reproducible by it | **not as committed**; it follows the procedure the decision record gives for that frame |
| `fastlane/.../tenInchScreenshots/4.png` | none; the release skill's Android section holds the steps | manual, emulator |

`phoneScreenshots/4.png` is compared against a fresh capture by the same manual steps and kept unless it differs. All are held files shown to the user before they are applied. With the demo dataset unchanged, each retaken frame shows the new control with a zero count and no figure, and on the phone-tier frames the content below the row sits one toggle lower.

## 15. Known edges, stated

1. **A merged-view name holding recognized and unrecognized reports** (an edited file: a recognized slash name with an invented parenthetical, a different case, or a trailing space). The list counts all of them (FR-18); the figure counts only the recognized ones (FR-06). FR-35's equality does not hold for that entry. Not reachable with names eBird publishes; 0 such entries on the stored backup.
2. **`lorikeet sp.`** shares its merged-view name with one published hybrid. The entry's count leaves the hybrid's rows out (FR-05) while that entry's own page includes them in Sightings. One published name.
3. **A failed record load is not retried** in the session, as for the history asset.
4. **The Cornell-file leg runs on this Mac only** (section 3.2).
5. **Reports against checklists** (PRD Open Question 8): unreconciled, as the PRD defaults.

## 16. Flags and open items, each with a default

| # | For | Item | Default that stands |
|---|---|---|---|
| 1 | PM, user | FR-04's letter lists 18 published hybrid and domestic names that FR-05 and QA-05 forbid | FR-05 governs: the fallback returns neither on " x ", and the record carries a derived three-name exclusion list. FR-04 and FR-08 want one clause each |
| 2 | PM, user | FR-16 says "each" name; this design omits a name over 256 characters and stops at 256 unrecognized entries, stating the omitted report count | keep both bounds; they bite only on an edited or hostile file, and the alternative is a panel a file can make arbitrarily long |
| 3 | PM | FR-35 has the exception of section 15, item 1 | accept; state it in the PRD |
| 4 | PM | FR-22 says no other switch changes; the page's own selection path turns on Show escapees when the picked name is in the escapee set | keep the page's path; otherwise the picked entry would be selected and hidden |
| 5 | Orchestrator, user | Generating the record takes **one keyed eBird taxonomy fetch** by the Engineer, and stops if eBird's live taxonomy has moved off snapshot "2029" | run it once at Stage 5; if it stops, the refresh procedure becomes part of this build and comes back as a decision |
| 6 | Designer | `ui.md`'s rule for a data-scaled collection points at a listbox; the PRD and both neighbor controls use lists of `Button` rows | `Button` rows, for parity and because FR-17 and NFR-07 name them |
| 7 | Orchestrator, user | The iPad App Store frame and both F-Droid frames have no committed capture tool | retake by the recorded manual steps; held files |
| 8 | Designer | Wording for the control, groups, marks, the omitted line and the figure | the PRD's Open Question 4 proposals, plus an omitted line to be written |
| 9 | Designer | Whether a partly unrecognized row reads differently from a wholly unrecognized one | one mark for both |
| 10 | Engineer | The figure is gated on `countableKeys.has(selectedSpecies)` | as stated in section 6.5 |
| 11 | Engineer | The built chunk's raw and gzip sizes; the real panel's cost at 2,037 rows in both engines | measure and record at Stage 5 |
| 12 | Brief | Two figures differ from the brief: eBird publishes `Rufous/Allen's Hummingbird` in that order, and 45 spuh names hold "/" (43 in the merged-view name) | the measured values above |

## 17. Migration plan

There is no data migration: nothing is stored, no stored shape changes, and no saved default changes. A user's upgrade is a new bundle; a rollback is the previous bundle, with nothing to undo on any device.

Landing order for the build, each step green before the next:

1. The Sightings golden (test only, passing on the current code).
2. `sightingsView.ts` and the two call-site changes; the golden still passes.
3. The generator core, its tests, the generator wiring, the runbook README; then the one generator run and the committed record; the asset test; the `bird-names.md` entries.
4. The loader and the entry-chunk rows.
5. The derivation and its tests; the `security.md` entries.
6. The copy module, the components, the host wiring, the CSS; component tests; the `ui.md` entry.
7. `docs/HELP.md` and the claims guard.
8. The harness, in both engines, then the delayed-frames rehearsal.
9. At release, by the orchestrator: the version set, and the pictures as held files.

## 18. Design decisions

| Decision | Why | Alternative set aside |
|---|---|---|
| A new asset, not a field on the snapshot | the snapshot ships twice with a backend twin and a five-map parity check; the record is frontend-only and lazy | a `category` map on the snapshot (on the entry graph, twinned for nothing) |
| Written by the snapshot generator, in both modes | the only script that already holds the category and scientific name, behind the revision check | a second script and a second fetch; a Cornell-file input (a second source of truth that lags eBird) |
| Members resolved from scientific names, checked from common names | two independent readings that meet on 1,058 of 1,066 | resolving from common names (8 do not resolve) |
| Key is the exact recorded common name | the string `isNonCountableForm` is asked about; measured sufficient | scientific-name matching (adds 0 rows today) |
| Members stored as common names | they are the page's keys; smallest gzip | codes (a join on the page, larger gzip) |
| An exclusion list plus a hybrid guard | FR-05 over FR-04's letter, held over the whole snapshot | the bare shape rule (lists 18 forbidden names) |
| One reference per slash row, shared by its members | no multiplier a file can drive | a row list per member species (up to five references per row) |
| Order by walking the selector's own list | FR-17 by construction | a second comparator that could drift |
| The filter predicate extracted, not copied | FR-27 as one definition | a third inline copy |
| Page `useMemo`, not a worker | under 30 ms at the cap in the worst corpus; one reader | a worker session (a boundary with nothing to buy) |
| A cap on unrecognized entries and a 256-character name guard | a panel and a table a file cannot inflate | listing everything (2.4 s to build 16,384 rows in WebKit by proxy) |
| Pick sets Show all forms unconditionally | FR-22's letter | relying on `revealAndSelect` alone |
