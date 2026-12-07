# Schema: First-Run Setup Flow

**Feature:** first-run-setup-flow
**Date:** 2026-12-05
**Stage:** 3, The Architect (hands-off: the path is declared here and proceeded on, nobody was asked)
**Amended:** 2026-12-06, at the design review and again at the design sign-off the same day (the notes below)
**Source:** `strategic-brief.md`, `prd.md`, both as amended 2026-12-06 (FR-01 to FR-93, NFR-01 to NFR-14, QA-01 to QA-105; no Open Question is open: 5 and 6 were decided here, as S-10 and S-9, and 1, 2, 3, 4, 7 and 8 are closed by the user, the last three at the sign-off); and `design-spec.md` with `design.html`, final
**Extends:** the cumulative data layer as the last shipped schema left it (`pipeline/family-tree-unseen-branches/schema.md`). Everything this document does not amend stands as written.
**Decisions:** section 22, S-1 to S-32, each with its reason and what would reverse it. S-6 and half of S-7 are reversed and S-17 is withdrawn, each marked where it stands; no decision was renumbered.

**Amended at the design review (2026-12-06).** The user reviewed the first design and changed direction; the brief and the PRD were amended first and this schema follows them. It is amended for that direction only, and everything not named here stands as written on 2026-12-05. No section and no decision was renumbered; two subsections are new (6.5 and 6.6).

What changed, in one place:

1. *The order is the user's and is fixed* (FR-09): welcome, eBird backup, Macaulay Library export, API keys, location, Alerts (iPhone and iPad only), iCloud Sync, closing. The rule "iCloud Sync before the file steps" is gone, and with it the `order` numbers and their gaps.
2. *Alerts and API keys are steps, not removable blocks.* With nothing left to remove, discovery by `import.meta.glob` no longer earns its place: the step list is one plain array, and its order is the order (S-6 reversed, S-20).
3. *Two essentials, everything else optional, nothing blocks* (FR-72 to FR-75). One constant names the two; every mark and the closing step's statement derive from it (S-23).
4. *Windows has a location step* (FR-70). No native code is added for it: a yes makes the request the Windows location buttons make. The step reads no state on arrival, because the one property such a read would need (it raises no prompt) cannot be measured by anyone in this build (section 6.5, S-21).
5. *The location step follows `showLocationControls()` and the ability to make the request, never a platform name* (FR-71). Section 4's predicate and its Android sentence are both reversed (S-7). Nothing here turns Android location on: that is the user's pending decision (PRD Open Question 8). It was decided at the sign-off, and the third note below says what followed.
6. *A file or key already on the device when sync is turned on* (FR-79, FR-80). The two questions the brief and the PRD handed to this stage are answered from the code in section 6.6, with what the app can and cannot learn before the yes and what each way of learning it costs. The flow adds no rule and no read of its own (S-22).
7. *The held privacy proposals P1 to P4* are brought in line with the platform set and the order. They stay held.

| Sections | What changed |
|---|---|
| Header, "What was settled by reading the code" (findings 4 and 11 to 15), "Current schema state", "Changes in this feature" | Brought in line with everything below |
| 3 | The step list is an array; the descriptor loses `order` and gains `covers`; the essentials; the closing step's five row states and its first statement; the run's own location answer |
| 4 | `showSetupLocationStep()` redefined; the table; the Android sentence reversed |
| 6.1, 6.2, 6.4 | The Windows row; the request mirrors the location controls arm for arm; arrivals shown on the closing step and on Back; Sync API keys stays in the iCloud step |
| 6.5, 6.6 | New |
| 7 | The needed mark; the file steps' iCloud line; the sync state in its place |
| 9 | The table and the guard rows, without the glob |
| 11, 12 | Rewritten as fixed steps: the Alerts step after location with its reading of what Alerts still needs (FR-81); the keys step third, with two weights and the OpenWeather sentence (FR-76, FR-77) |
| 14 | The declaration re-argued for the additions; Windows; no read of iCloud before the yes |
| 16 | The harness walks the new order and measures the new lines |
| 17 | Help's order, essentials and OpenWeather sentence; P1 to P4 |
| 19, 20, 21 | The migration steps, the test plan and the asks, for the above |
| 22 | S-6 and S-7 reversed, S-13 no longer conditional, S-17 withdrawn, S-20 to S-25 added |

Not changed: sections 1, 2, 5, 6.3, 8, 10, 13, 15 apart from two labels, 18, and decisions S-1 to S-5, S-8 to S-12, S-14 to S-16, S-18 and S-19. The new order changes neither S-4 nor S-16.

**Follow-up the same day (2026-12-06), on section 6.6.** The coordinator returned a decision on the options that section set out, and the PRD was amended a second time for the ids below. This follow-up was first written from the decision as it was given and then read against the PRD's amended text and corrected to it in three places: the jump is a detour (FR-82 as corrected), the sentence of FR-79 is one for a file and one for a key, each before its own yes, and the keys step's line has its own condition (FR-83).

The decision: **option A, copy only.** The app reads nothing from iCloud before sync is turned on. Options B and C are declined, so no reading guard returns to this stage.

| Id | What it is | Where in this schema |
|---|---|---|
| FR-78 (changed), QA-80 (changed) | The file steps' iCloud line shows only where iCloud Sync can be offered on this device right now. It is absent where iCloud is known unavailable and while the app is still finding out, and appears with no relaunch once the answer is that iCloud is available | 3 (`icloudSyncOfferable`), 7, 20.1 |
| FR-79 (changed), QA-91 (new) | "No extra warning" is withdrawn. A file imported earlier in the same run puts one sentence before the iCloud Sync yes; a key saved earlier in the same run puts one before the Sync API keys yes. Neither claims anything about what iCloud holds | 3 (run state), 6.4, 6.6, 14, 16, 20.1, 20.3 |
| FR-82 (new, corrected the same day), QA-89 (new) | On the Mac, iPhone, and iPad, where iCloud Sync can be offered, the eBird backup, Macaulay Library export and API keys steps each offer a secondary action that goes to the iCloud Sync step as a detour: once that step is answered, forward and Back return to the step the action was pressed on, the flow continues in order from there, and the iCloud Sync step is passed over when the order reaches it | 3 (the detour), 7, 12, 16, 20.1, 20.3 |
| FR-83 (new), QA-90 (new) | The API keys step carries the same kind of line, while Sync API keys is off, iCloud Sync on or not | 3 (`keySyncOfferable`), 6.6, 12, 20.2 |
| FR-77 (changed), QA-79 (changed) | The OpenWeather sentence names the figure and the place: the daily call limit set to 1,000, the free allowance, in Billing plans. Help's line takes the same figure and place | 12, 17, 20.2 |
| The Help sentence on what "uploaded" means | Accepted as part of the build's Help edits, with no hold | 17 |

Decisions: S-22 is amended, and S-26 (how the step knows "earlier in this run") and S-27 (what the detour does to navigation) are added. Nothing else changes.

**Amended at the design sign-off, the same day (2026-12-06).** The user signed off the design and decided that location on Android is in this build. The brief (its sign-off note and Decision 14) and the PRD (its third amendment: section K, FR-84 to FR-93, QA-92 to QA-105, and the step totals under FR-09) were amended first; the design spec was then written (`design-spec.md`, with `design.html` final); this schema follows all three. It is amended for that direction only. No section and no decision was renumbered. One section is new (23) and two subsections (6.7 and 20.6).

What changed, in one place:

1. *Location on Android is in this build.* One constant and two manifest permissions turn it on. Nothing native is written, no plugin joins the Android build, and no capability, CSP or `http:allow-fetch` entry is touched (section 23.1, S-28). Section 23 holds the flip file by file, every surface that changes on Android, the order it lands in, the re-measurement and the pictures.
2. *The flip is held, and lands as one commit.* The constant, the two permissions, the policy's Android paragraph and Help's Android passages land together, after the user's yes to the paragraph. Everything committed before that is true with the branch at `'B'` (section 23.3, S-30).
3. *On Android the location step reads no permission state,* as on Windows, and the closing step says so (section 6.7, S-29). The Android arm of S-25 is no longer dormant.
4. *The re-measurement is planned:* the method, what counts as owing no decision, the two results the user is told before the tag, what it cannot tell, and the AOSP image as a second reading that is recorded and decides nothing (section 23.4, S-31).
5. *The keys are two steps* (section 12, S-32). The array has nine entries and the totals are the PRD's (section 3).
6. *The detour's accepted details.* The line and the action are hidden once that file or key is on this device; the iCloud Sync step is passed over only when nothing on it is left unanswered, which takes a third in-memory member; and the detour state feeds labels as well as navigation, which corrects a sentence of section 3 (S-27 amended).
7. *Settled by the user:* the re-run control is the last thing in Settings, below Acknowledgments (section 13), and the two words are "Needed" and "Optional".
8. *From the design spec:* a location yes answered by a timeout or by "unavailable" has a state of its own, with the yes still offered and a closing row that reads as not known (sections 3 and 6.2); a key step whose key is already saved, with nothing typed, goes forward with Continue (section 12); and the Android step's sentence about what Android's prompt offers was read against the Android versions the app installs on and does not hold on all of them (section 6.7, flagged for The Designer).
9. *Held proposals.* P1 and P2 are amended. P8 (the policy's Android paragraph), P9 (Help's Android passages), P10 (two F-Droid pictures) and P11 (conditional, and not drafted) are added (section 17).

| Sections | What changed |
|---|---|
| Header, "Path", finding 15, "Current schema state", "Changes in this feature" | Brought in line with everything below |
| 3 | Nine entries and the totals; the conditions of the iCloud line and the detour's action; the third member and the pass-over rule; the labels the detour state feeds; the location row's readings and the failed-request state |
| 4 | The Android row |
| 6.2, 6.7 (new) | The Android row; the arm is no longer dormant; the outcome of a yes on Android; no read of the permission on Android, with the cost of being wrong and the Android versions the step's sentence must hold on |
| 6.6, 7 | One clause each: the iCloud line is hidden once that file or key is on this device |
| 12 | Two key steps; the forward control's three labels |
| 13 | Below Acknowledgments, as a section of its own |
| 14, 15 | The one exception to "no permission added"; the declaration for location on Android; the globs |
| 16 | The Android configuration of the harness |
| 17 | Help; P1 and P2 amended; P8 to P11; the pictures |
| 18, 19 | What the Android leg owes that an ordinary release does not; the migration steps |
| 20 (20.1 to 20.5 amended, 20.6 new) | The test plan for all of the above |
| 21 | Rewritten for what is still asked |
| 22 | S-25 and S-27 amended; S-28 to S-32 added |
| 23 | New |

Two words, so that nothing stands corrected by omission. Where a sentence written before the sign-off says "the keys step" or "the API keys step" and is not amended below, it now means each of the two key steps, as the PRD's Terms have it. And "the closing step" is the step the design names Finish.

Not changed: sections 1, 2, 5, 6.1, 6.3 to 6.5, 8 to 11, and every decision not named above.

## Path

Incremental (extending the existing data layer: one existing settings key is given a second reader and a role name; the launch check becomes a pure function with a changed answer for an unreadable status; two handlers move out of the Settings component into shared `lib/` modules; one read-only native command joins the Mac app. No store, route, host, capability, entitlement or policy entry is added, and nothing derived is stored). Added at the sign-off: the Android app's location branch is turned on by one constant and two manifest permissions, with nothing stored and no native code (section 23).

## Architect assessment

> **Architect assessment: Incremental**
>
> Prior `schema.md` files exist, and this feature touches three things a schema owns: a saved value read at launch (the marker), the launch decision's treatment of an unreadable status (which changes today's behavior), and a native command. It is not Frontend Only because of the saved marker and the native read. Proceeding on this assessment per the hands-off run.

## What was settled by reading the code

Each is returned as a flag in the hand-back.

1. **The marker already exists.** The Welcome screen writes the setting `welcomeSeen` with the value `true` through the `storage` seam and the launch check reads it. The flow keeps that key and that value, so FR-03 holds by identity and nothing migrates (section 1). A consequence for QA: QA-04 and QA-05 describe one stored state, not two.
2. **Today's launch check treats a failed file-status read as "no files"** (`getFilesStatus().catch(() => null)` feeding `!files`). FR-04 reverses that, and section 2 states the new decision as a pure function.
3. **On the web version a failed key read is not always a rejection.** `WebStorage.getApiKey` answers `null` for a non-OK response, so only a thrown read is "unknown" at the seam. FR-04's words ("the key read rejects") are met; the wider reading is a written decision not to act, with its fix (S-4).
4. **On the web version a refused key save does not reject.** `WebStorage.setApiKey` does not look at the response status, so Settings shows no failure line for a 403, 413 or 500 today. FR-59 ("stay on the step with the failure line if a save fails") cannot be true there without a one-line seam fix. It is made in this build (section 12, S-13).
5. **No code reads the Mac's location authorization without asking.** Open Question 6 is decided for a small read-only native command (section 6.3, S-9).
6. **No surface reads location without a press.** Every `getCurrentLocation()` call site sits behind a button or a widget link. So the app launching beneath the flow raises no prompt, and FR-24 is a property the flow can keep alone.
7. **The iCloud and Alerts controllers boot after first paint**, and before they do their actions are no-ops (`availability` is `'unknown'`, `loaded` is `false`). A step that offered a yes in that window would take a press that does nothing. Sections 6.4 and 11 forbid it.
8. **Every existing real-engine harness that meets a cold start dismisses the Welcome dialog by its accessible name and by Escape**, through `website/tools/verify/dismissWelcome.mjs`, whose readiness signal is "focus is inside the dialog". The flow's host keeps that contract (section 16). The harness files sit under `website/`, so their edit needs the user's yes as tooling.
9. **The privacy policy's iCloud Sync section says sync "is off until you turn it on in Settings."** FR-64 does not list it. With the flow able to turn it on, a held sentence is owed there too (section 17).
10. **No committed picture draws the Welcome screen or the bottom of Settings.** Looked at on 2026-12-05: every frame of the F-Droid phone and ten-inch sets, the App Store sets for each device and their raw captures, and the website's shot files (section 17).

Added 2026-12-06, for the amended direction:

11. **A file imported on this device is "newer" than anything already in iCloud, by construction.** `storage.writeFile` stamps the file's `uploadedAt` with the time of the import on the device, and `reconcileSlot` compares only that time against the shared record's. So a file imported in the flow and followed by a yes to iCloud Sync goes up and replaces the copy in iCloud, and then the copy on every other synced device, whatever the two exports contain. The PRD's reading in FR-79 is confirmed, with two sharpenings (section 6.6).
12. **A key typed in the flow is a timed key.** `TauriStorage.setApiKey` stamps `changedAt` with the time of the save whether or not sync is on, so by `reconcileKeySlot` a key typed minutes before a yes to Sync API keys is the most recently changed one and goes up (section 6.6).
13. **With sync off the app reads nothing inside the iCloud container, and it could.** The availability probe already resolves the container at every launch. The commands that read a file's record and the key record's presence exist, are not tied to the sync switch on the native side, and are simply never called while sync is off. What a read before the yes would cost, and what it could not promise, is in section 6.6.
14. **The Windows app's location command has the Mac's name.** `get_location` is registered once per desktop target, from `location.rs` on the Mac and `location_windows.rs` on Windows, so the request the flow makes on the Mac is, unchanged, the request the Windows location buttons make. Nothing reads Windows' location setting without asking, and this build adds no such read (section 6.5).
15. **`showLocationControls()` is false only on Android under branch B**, and a yes in an app always has a request to make wherever that predicate is true. So the location step's presence needs no platform name at all (section 4). Since the sign-off the branch this build commits is `'A'`, so the predicate is true on every platform and the step follows it onto Android with no change to the flow (section 23).

---

## Current schema state (cumulative, after this feature)

SnowRaven has no database. Its data layer is the documents under `AppLocalData/data/` (mirrored by the web/Pi backend), the bundled build-time assets, and the pure `lib/` modules that derive what the UI shows. After this feature:

| Part | State |
|---|---|
| Settings document (`data/settings.json`; web/Pi one file per key through `settingskv`) | Unchanged in shape. The existing key `welcomeSeen` is now read under the role name `SETUP_SEEN_KEY` and means "setup has been seen" (section 1). No key is added |
| The launch decision | A pure function, `decideSetupLaunch` in `lib/setup/setupLaunch.ts`, over three settled reads (section 2). An unreadable file status or a rejected key read never opens the flow |
| The import of the two data files | One exported function, `importDataFile` in `lib/dataFileImport.ts`, called by Settings and by the flow (section 5) |
| The save of an API key | One exported function, `saveApiKey` in `lib/apiKeySave.ts`, called by Settings and by the flow (section 12) |
| The flow's steps | One array in `lib/setup/setupSteps.ts`, in the user's order; a step is present by one named predicate (sections 3 and 4). Nothing about the order or a run is stored |
| Native commands | The Mac app gains `location_authorization`, a read that returns one of four fixed words and no coordinates (section 6.3). The Windows app gains none: its existing `get_location` gets a second caller (section 6.5) |
| Stores, `clearDerived.ts`, `cacheInventory.test.ts`, routes, hosts, CSP, `http:allow-fetch`, capability files, entitlements, `ITEM_SUBDIRS`, bundled assets | Unchanged. Nothing derived is stored |
| Location on Android (added at the sign-off) | `ANDROID_LOCATION_BRANCH` is `'A'`, and the Android manifest declares `ACCESS_COARSE_LOCATION` and `ACCESS_FINE_LOCATION` beside `INTERNET`. Both arrive in one held commit (section 23.3). No Kotlin, Gradle, Cargo, capability, CSP or `http:allow-fetch` change, and no stored state |

## Changes in this feature

### Added

1. `frontend/src/lib/setup/setupLaunch.ts` (entry-safe): `SETUP_SEEN_KEY`, `readSetupSeen`, `decideSetupLaunch`, `markSetupSeen`.
2. `frontend/src/lib/setup/setupShellCopy.ts` (entry-safe): the dialog's accessible name and the host's own strings.
3. `frontend/src/components/setup/SetupFlowHost.tsx` (entry-safe): the full-window layer, its exit control, its fallback and its failed-to-load state.
4. The lazy flow body: `components/setup/SetupFlowBody.tsx`, `lib/setup/setupSteps.ts` (the step array and the essentials), `lib/setup/setupFlowCopy.ts`, `lib/setup/useSetupStatus.ts`, `lib/setup/setupSummary.ts`, and one component per step under `components/setup/steps/` (section 3). There is no `lib/setup/steps/` folder: the descriptors are the array's entries.
5. `frontend/src/lib/dataFileImport.ts`: the shared import (section 5).
6. Two named predicates in `lib/platformGates.ts`: `showSetupLocationStep()` and `browserCanAskForLocation()` (section 4).
7. Two functions in `lib/location.ts`: `readLocationPermission()` and `requestLocationPermission()` (section 6.2).
8. The native command `location_authorization` in `src-tauri/src/location.rs`, registered for the Mac target only (section 6.3).
9. The Alerts step: its component, its copy module, its reading of what Alerts still needs, and tests (section 11).
10. The two key steps: one shared component, two entries, the copy module, `lib/apiKeySave.ts` and tests (section 12, as amended at the sign-off).
11. `website/tools/verify/verify-setup-flow.mjs`, the flow's own real-engine harness (section 16).
12. `.sr-setup-*` rules in `globals.css`, with their `.sr-ios-app` and `.sr-android-app` twins (section 10).

13. `frontend/src/lib/setup/setupDetour.ts` (lazy, pure): the pass-over rule and the labels the detour state feeds (section 3, added at the sign-off).
14. Under `pipeline/first-run-setup-flow/`: the held group `held/android-location/` and the measurement record `measurements/android-location/` (sections 23.3 and 23.4).

### Modified

1. `frontend/src/App.tsx`: the launch reads settle one by one and feed `decideSetupLaunch`; the host replaces `WelcomeScreen` in the same place in the tree; a mode state (`'first-run'` or `'rerun'`) replaces the Welcome state; Settings receives `onRunSetup`.
2. `frontend/src/components/Settings.tsx`: its import handlers call `importDataFile`; its key save calls `saveApiKey`; a last control opens the flow (section 13). Its rows, their state and every other handler stay.
3. `frontend/src/lib/storage.ts`: `WebStorage.setApiKey` throws on a non-OK answer (S-13).
4. `src-tauri/src/lib.rs`: the one new command joins `generate_handler!` behind the Mac cfg.
5. `website/tools/verify/dismissWelcome.mjs`, each harness that calls it, and `run.mjs` (section 16).
6. `globals.css`, the rule files (section 15), `docs/HELP.md`, `ACCESSIBILITY.md` (section 17).
7. The tests that name the Welcome screen or pin Acknowledgments last (section 20.4).

8. In the held flip commit (section 23): `frontend/src/lib/androidLocation.ts` (the constant and its comment), `src-tauri/gen/android/app/src/main/AndroidManifest.xml` (two permissions and its comment), the four guards whose expected values move with them, the code-adjacent comments section 23.1 lists, and `docs/HELP.md`'s Android passages. With the user's yes and never before it: `PRIVACY_POLICY.md`, `website/privacy.html`, and two F-Droid pictures.

### Retired

`frontend/src/components/WelcomeScreen.tsx`, `WelcomeScreen.test.tsx`, and the `.sr-welcome-panel` rules with both platform twins. The setting key `welcomeSeen` is **not** retired: it is the marker.

### Unchanged (used, not modified)

Every backend file (`settingskv.py` already stores the key and its test already posts it), every `lib/tauri/` service, `transport.ts`, `clearDerived.ts`, `lib/uploadGuard.ts`, `lib/detectExportType.ts`, `lib/firstLine.ts`, `lib/importMechanism.ts`, `lib/filesChanged.ts`, `lib/keysChanged.ts`, `lib/icloud/**` apart from the one exported predicate of section 6.4, `lib/alerts/**`, `components/SetupRequired.tsx`, `lib/useFocusTrap.ts`, `frontend/index.html`, `src-tauri/capabilities/**`, `src-tauri/tauri.conf.json` apart from the version stamp, `src-tauri/src/location_windows.rs`, `src-tauri/src/icloud.rs`, `src-tauri/Cargo.toml`, the plugin registrations. `components/setupCopy.tsx` gains the two markers of section 7 and changes no text. No dependency and no crate feature is added.

---

## 1. The marker

**Decision (S-1): the marker is the existing setting `welcomeSeen`, value `true`, named by its role in code.**

| Question | Answer |
|---|---|
| Where | The settings document through the `storage` seam: `storage.getSetting` and `storage.setSetting`. In the apps it is one member of `data/settings.json`, written as one link on that document's `docChains` chain. On the web version it is `data/settings/welcomeSeen.json` on the user's own server, through the existing `/settings/{key}` route |
| Key | `welcomeSeen`, exported once as `SETUP_SEEN_KEY` from `lib/setup/setupLaunch.ts`. No other file spells the string (a source row in section 20.1) |
| Shape | The JSON value `true`. Nothing else is ever written under the key: no step, answer, time or count (FR-07, NFR-10) |
| Validation on read | `readSetupSeen(raw)` returns `raw === true`. Any other stored value (`false`, a string, a number, an object, `null`) reads as absent. The seam answers `null` for an absent setting and for a failed settings read alike, which FR-04 accepts |
| The old Welcome marker | It is the same value under the same key, so an install that dismissed the Welcome screen has the marker (FR-03) with no migration, no second read and no version skew in either direction: an older build reading a marker this build wrote sees its own Welcome screen as dismissed |
| A version field | None. The CLAUDE.md read-time rule covers a shipped default a user may hold a saved copy of. The marker is a fact, not a default, and its meaning does not change. If the key is ever renamed, that rule applies then, with the old key kept as a named constant |
| Per device | Yes. Settings are per install and iCloud Sync carries no setting: the marker is not an item kind in `ITEM_SUBDIRS` and does not become one. A second Apple device is a real first run (brief, Decision 4) |
| Who writes it | `markSetupSeen()`, called once per close by Skip, by Escape acting as Skip, and by the closing step's finish, in a first run and in a re-run alike. Nothing else writes it. On a re-run the write is idempotent; on an install that never had the marker (one that has always had keys) it records that setup was seen, which is what FR-07 says |
| A failed write | The flow closes regardless (FR-19 says at once). The rejection is caught and shown nowhere. The next launch applies section 2 again, which is FR-08's accepted shape |
| Who clears it | Nothing. Settings' file and key deletes do not touch settings; both iCloud clear paths go through `purgeDerivedOnClear`, which does not touch settings; Rebuild caches drops one IndexedDB database and no setting |
| `clearDerived.ts` | The marker stays out. That registry is for durable stores keyed on user-file content; the marker is one boolean about the install. `cacheInventory.test.ts` is not extended and stays green untouched |
| The web version's request, in the durable form | Reading and writing the marker is a request to the user's own server through the `storage` seam: `GET /settings/welcomeSeen` at launch, which the launch check already makes today, and `POST /settings/welcomeSeen` with `APP_REQUEST_HEADERS` on close, which the Welcome screen's dismissal already makes today. No third-party request, no new endpoint or host, no request moved between components |

**Declined:** a new key `setupSeen` honoring the old one. It costs a second launch read on every platform (NFR-12 allows it but nothing needs it), a migration rule, and a skew case where an older build reopens its Welcome screen on an install the flow already closed.

## 2. The launch decision

**Decision (S-2): one pure, entry-safe function decides, and "unknown" is a value of its inputs.**

```ts
// lib/setup/setupLaunch.ts
export type KeysRead  = { ok: true; ebird: boolean; openweather: boolean } | { ok: false }
export type FilesRead = { ok: true; ebird: boolean; ml: boolean } | { ok: false }
export function decideSetupLaunch(keys: KeysRead, files: FilesRead, seen: boolean): 'open' | 'stay-closed'
```

It returns `'open'` only when `keys.ok` with both members false, `files.ok` with both members false, and `seen` false. Every other input returns `'stay-closed'`.

| Keys read | Files read | Marker | Result | Requirement |
|---|---|---|---|---|
| ok, neither saved | ok, neither stored | absent | **open** | FR-01 |
| ok, either saved | any | any | stay closed | FR-02 |
| any | ok, either stored | any | stay closed | FR-02 |
| any | any | present | stay closed | FR-02, FR-03 |
| **rejected** | any | any | stay closed | FR-04 |
| any | **rejected** (status UNKNOWN) | any | stay closed | FR-04: unknown is never empty |
| ok, neither saved | ok, neither stored | read failed (the seam answers `null`) | open | FR-04's stated consequence, bounded to an install with no key and no file |

The function has no other input, so the table is complete: the test in section 20.1 walks the full product of the three inputs and asserts `'open'` for exactly one cell.

**What launch awaits.** The same four seam reads as today, started together: the two key reads, the file status and the marker. The change is how they settle: each read is caught on its own and turned into its tagged value, so one rejection can no longer decide the others. A key's value is turned into a boolean at the read and is not held in launch state. The count and kind of requests on the web version are unchanged (NFR-12: the marker read is already among them).

**Cost to first paint.** None added. `releaseLaunch()` still waits on "the decision has settled, the layout has settled, the first link has settled", and the decision settles on the same reads. The lazy flow body is not awaited before the launch frame is released: App starts its `import()` the moment the decision is `'open'`, and the host's own fallback covers the gap (section 9).

**FR-05.** The host renders only when the settled decision is `'open'` or the user opened a re-run. Until the decision settles it is `null`, and `null` renders nothing.

**The launch frame.** `frontend/index.html` is not edited. The inline launch frame, its Chromium 58 floor and `launchSplash.test.ts` are untouched.

**A written non-action (S-4).** On the web version a non-OK answer from the keys route reads as "no key" inside the seam, so an install with keys, no file and no marker could see the flow open once if that route fails while the file-status route answers. Evidence: `WebStorage.getApiKey` returns `null` when the response is not OK. Why not acted on: the fix changes what every caller of `getApiKey` sees on failure, the flow that opens is skippable and deletes nothing, and FR-04 is met as worded. What would reverse it: a report of the flow opening on a configured server. The fix and its place: a seam read `getKeysStatus()` on both transports that throws on a non-OK answer, used by the launch check only, in `lib/storage.ts`.

## 3. The flow's structure and state

**Decision (S-5): an entry-safe host, a lazy body, and steps as data.**

```
App.tsx
  SetupFlowHost            entry chunk: the layer, the exit, focus, Escape, fallback, failed state
    Suspense + error boundary
      SetupFlowBody        lazy chunk: step order, step position, live regions, status reads
        one step component per entry of the step array, each a lazy import of its own
```

**The step list is data, and it is one array (amended 2026-12-06).** `lib/setup/setupSteps.ts` holds the steps as one literal array, in the user's order. The array's order is the flow's order: there is no `order` field and no sort.

```ts
// lib/setup/setupSteps.ts (lazy)
export type SetupItemId =
  | 'ebird-backup' | 'ml-export' | 'ebird-key' | 'openweather-key'
  | 'location' | 'alerts' | 'icloud-sync' | 'key-sync'

/** The two things the app needs in order to work (FR-72). The only place either is named as needed. */
export const SETUP_ESSENTIALS: readonly SetupItemId[] = ['ebird-backup', 'ebird-key']
export function isEssential(id: SetupItemId): boolean

export interface SetupStepDescriptor {
  id: string                          // a fixed literal, never built from content
  applies: () => boolean              // one named predicate (section 4), read once when the flow opens
  covers: readonly SetupItemId[]      // what the step is about; empty for the welcome and closing steps
  load: () => Promise<{ default: ComponentType<SetupStepProps> }>
}

export const SETUP_STEPS: readonly SetupStepDescriptor[]   // the nine entries below, in this order
export function stepsFor(): readonly SetupStepDescriptor[] // SETUP_STEPS filtered by applies()
```

| # | Step | `applies` | `covers` |
|---|---|---|---|
| 1 | Welcome | always | none |
| 2 | eBird backup | always | `ebird-backup` |
| 3 | Macaulay Library export | always | `ml-export` |
| 4 | eBird API key | always | `ebird-key` |
| 5 | OpenWeather API key | always | `openweather-key` |
| 6 | Location | `showSetupLocationStep()` | `location` |
| 7 | Alerts | `alertsSupported()` | `alerts` |
| 8 | iCloud Sync | `showICloudSync()` | `icloud-sync`, `key-sync` |
| 9 | Closing (the design names it Finish) | always | none |

The totals this gives, welcome and closing included, are the PRD's table under FR-09 and the design spec's, and they are what the step position reads out (NFR-04). They are computed from the array and typed nowhere in the code; a test holds them (QA-74):

| Platform | Steps | Absent |
|---|---|---|
| Mac app | 8 | Alerts |
| iPhone and iPad apps | 9 | Nothing |
| Windows app | 7 | Alerts, iCloud Sync |
| Android app | 7 | Alerts, iCloud Sync. The total is 6 until the flip commit of section 23.3 lands, and 6 with the branch mocked to `'B'` (QA-87) |
| Web version, secure context | 7 | Alerts, iCloud Sync |
| Web version, plain HTTP | 6 | Location, Alerts, iCloud Sync |

A step that does not apply is not in `stepsFor()`, so it has no element in the document and is not counted in the step position (FR-10, NFR-04). The list is computed once, when the flow opens, and held for that run. The welcome step's forward control leads to the eBird backup step on every platform; where neither location, Alerts nor iCloud Sync applies (the web version on plain HTTP, and since the sign-off nowhere else) the OpenWeather API key step is followed directly by the closing step, with no rule written for it: it is what the filter leaves (FR-09, QA-17).

**Two key steps (decided at the sign-off; Open Question 7 is closed; S-32).** The sentence that stood here said that if the keys were shown as two steps, entry 4 would become two entries in place. That is what happened: entries 4 and 5 are the eBird API key step and the OpenWeather API key step, adjacent, the eBird key first. Section 12 is rewritten for them.

**Why an array and not discovery by glob (S-6 reversed, S-20).** The first version of this schema discovered descriptor files with `import.meta.glob` for one reason: it made the Alerts step and the keys step removable by deleting files and editing nothing that stayed. Both are now fixed steps by the user's decision, so there is nothing left to remove, and the reason is gone while the costs are not: a pattern new to this codebase, an `order` number per file with gaps to keep, a guard that no entry-graph file contains a glob because the static walker cannot see through one, and an order that can only be read by opening eight files. FR-09 says the order is the user's own and no builder moves a step. One array states that order in one place, a test pins it by neighbor (QA-74), a step that is missing or misspelled fails the type check, and the entry-chunk walker reads the array's imports like any others. The earlier version named this array as its fallback; it is now the choice. What would reverse it: steps becoming optional per build again, which nothing foreseen asks for.

**Needed and optional (FR-72, FR-73, S-23).** `SETUP_ESSENTIALS` holds exactly two ids, and whether an item is needed is `isEssential(id)`, computed, never typed beside an item. The two words the flow shows (The Designer's) are two constants in `lib/setup/setupFlowCopy.ts`, and the welcome list, each step and the closing step render the mark through one small component that takes an item id, so the same two words and the same text-in-the-accessibility-tree mark appear everywhere and nothing else can be marked needed (QA-75). Since the sign-off the two words are "Needed" and "Optional" (FR-72), lowercase "needed" in the step list, and each key step holds one item and carries that item's mark: the eBird API key step Needed, the OpenWeather API key step Optional (FR-73).

**The welcome list (FR-17).** One line per item of `covers`, over `stepsFor()`, in order, each with its name (from `lib/setup/setupFlowCopy.ts`, keyed by item id) and its mark. `openweather-key` is a line of its own, apart from `ebird-key`. `key-sync` is the one item without a line of its own: it is offered inside the iCloud Sync step, and whether the iCloud line mentions it is The Designer's.

**The closing step's rows (FR-21, FR-74).** `lib/setup/setupSummary.ts` gives one row per item covered by a step present on this platform, the two essentials first and the rest in the flow's order. A row's state is one of five, and the first three were the original three:

| State | Meaning | Never shown as |
|---|---|---|
| `in-place` | Stored, saved, allowed or on | |
| `not-in-place` | Definitely absent or off, with where in Settings it is set | |
| `not-known` | The status could not be read (FR-54), or iCloud could not be reached after the yes. For location (added at the sign-off, from the design spec): the system's prompt is still open, or a yes in this run was answered by a timeout or by "unavailable" and the permission does not read as allowed or refused | "not in place", "off" |
| `arriving` | iCloud Sync is on and the thing is on its way or the check is still running; the row carries the sync words Settings shows (FR-39) | "not in place", "no file", "no key" |
| `not-asked` | Location only, when no yes was given in this run and the permission is not known to be allowed or refused. Where the permission cannot be read without asking (Windows, FR-70; Android, section 6.7; FR-27) the row says setup did not ask in this run and that SnowRaven cannot see the setting without asking. Where it can be read and reads as not yet asked, the row says not asked. Both wordings name where the controls are (amended at the sign-off: the state first covered only the platforms that cannot be read) | "off", "refused" |

The readings are pure functions over what `useSetupStatus` holds, so each is a table a test walks:

```ts
// lib/setup/setupSummary.ts
export type ItemReading =
  | { state: 'in-place' }
  | { state: 'not-in-place' }
  | { state: 'not-known'; words?: string }   // words: a fixed string from icloudCopy.ts when iCloud is why;
                                             // for location, describeLocationError's sentence or the prompt-open words
  | { state: 'arriving'; words: string }     // words: the sync label Settings shows
  | { state: 'not-asked' }

/** `status` is what useSetupStatus holds: the file status or "could not read", two key booleans or
 *  "could not read", the iCloud store's state, the Alerts snapshot, the location reading. No key value. */
export function fileReading(slot: DataFileSlot, status: SetupStatus): ItemReading
export function keyReading(slot: KeySlot, status: SetupStatus): ItemReading
export function essentialsStatement(status: SetupStatus):
  { inPlace: SetupItemId[]; missing: SetupItemId[]; unsettled: SetupItemId[] }
```

`fileReading`, with no file stored for the slot: `not-known` when the file status could not be read; with iCloud Sync on, `arriving` while the slot's view is `downloading` or `in-icloud-not-downloaded` (carrying `STATE_LABELS` for it) or while a check is in flight (carrying the section's own "Checking" word), and `not-known` when the last check could not reach iCloud (carrying `CHECK_FAILED_SUFFIX`); otherwise `not-in-place`. `keyReading` is the same shape over the key slot's view, and it is only ever `arriving` where Sync API keys is on. Every word shown comes from `lib/icloud/icloudCopy.ts`; none is retyped.

`essentialsStatement` is what the closing step says before anything else (FR-74). With both essentials `in-place` it says the app has what it needs. An essential that is `not-in-place` is named as missing, with its Settings section by its on-screen name. An essential that is `arriving` or `not-known` is reported as that and never as missing, and it keeps the step from saying the app has what it needs. The words are The Designer's; the three lists are the contract. The statement holds no control and gates none: the finishing control is always operable (FR-75). The closing step reads the same hook as every other step, so a file or key that lands while it is showing changes the statement with no remount (QA-76).

**The location row, and the step's states (added at the sign-off, from the design spec).** One more pure function in the same module, `locationReading(read, runAnswer, pending)`, gives the row and the step's state together. Its inputs are the permission as read (section 6.2), this run's own answer (the table under "Where state lives"), and whether a request is pending. The rows are tried in this order:

| What is known | Reading | The step shows |
|---|---|---|
| A request is pending | `not-known`, with the words for a prompt that is still open | Waiting, with the yes hidden; forward, Back and Skip stay operable (section 6.2) |
| The permission reads as allowed, or this run's answer is `granted` | `in-place` | Allowed |
| The permission reads as refused, or this run's answer is `refused` | `not-in-place`, with the platform's refusal sentence | Refused, with no second yes (FR-29) |
| This run's answer is a failure that is not a refusal (a timeout, "unavailable") | `not-known`, with `describeLocationError`'s sentence for that failure | The not-asked layout again, with that sentence in a neutral box above the card; the yes and not now are both offered and the forward control works (FR-34) |
| None of the above | `not-asked`, in one of its two wordings | Not asked |

Because a read that says allowed is tried before a failure, on the Mac a fix that fails with the permission granted still reads as granted (S-11). The fourth row is the state the design spec specifies and does not draw. It is reachable on every platform that has the step, and on Windows and Android with the permission in fact granted, because there a yes is a real position request and nothing can be read afterwards: the row says not known and never off. A second yes in that state makes the request again, which is the press a location control would make.

**Nothing blocks (FR-75).** No control in the flow takes a disabled state from an essential being absent. The one disabled control in the flow is a slot's import control while that slot's import is running (FR-53), and the one inoperable offer is Sync API keys before iCloud Sync is on (FR-37); neither depends on an essential. A row in section 20.1 walks the whole flow with nothing stored using only each step's passing control.

**Where iCloud Sync can be offered right now (added in the follow-up, 2026-12-06).** Two functions in `lib/setup/setupSummary.ts` share two terms and differ in the third:

```ts
// both: showICloudSync() holds, and the predicate section 6.4 exports from
// icloudState.ts says iCloud is available on this device
export function icloudSyncOfferable(status: SetupStatus): boolean  // ... and iCloud Sync is off
export function keySyncOfferable(status: SetupStatus): boolean     // ... and Sync API keys is off
```

Both are false while the store is still finding out, false where iCloud is known to be unavailable (not signed in, iCloud Drive off or not allowed, a build that cannot use iCloud), and false on Windows, Android and the web version by their first term. Amended at the sign-off: what a step draws takes one more term, read per step, because the line's whole point is that the step can be passed, which stops being advice once the thing is there (FR-78, FR-82 and FR-83 as amended; the Designer's departure from this section, accepted). Three functions beside the two give it:

```ts
// a file or key "is on this device" when its reading above is in-place, however it got there
export function fileLineShown(slot: DataFileSlot, status: SetupStatus): boolean  // icloudSyncOfferable, and that file is not on this device
export function keyLineShown(slot: KeySlot, status: SetupStatus): boolean        // keySyncOfferable, and that key is not on this device
export function detourActionShown(item: SetupItemId, status: SetupStatus): boolean
// the step's own line is shown, and icloudSyncOfferable
```

`fileLineShown` decides the line on each file step (FR-78). `keyLineShown` decides the line on each key step (FR-83), which therefore still shows with iCloud Sync on and Sync API keys off. `detourActionShown` decides the action on all four steps (FR-82): the step's line shows, and iCloud Sync is off. So a key step can show the line with no action beside it, and a step whose file or key is saved shows neither while the other steps still show both (QA-89, QA-90). Only a file or key known to be on this device hides the line: a reading of not known does not. Nothing else decides any of them.

Both of the first two read the store through `useSetupStatus`, which subscribes to it, so a line or the action that was absent while availability was unknown appears on the step already showing, with no remount and no relaunch, when the answer is that iCloud is available (QA-80). Neither reads anything in the iCloud container: availability is what the app already finds out with sync off (section 14).

**The detour to iCloud Sync (FR-82 as corrected, S-27).** On the eBird backup, Macaulay Library export, eBird API key and OpenWeather API key steps, while `detourActionShown` is true for that step, a secondary action takes the user straight to the iCloud Sync step and, once that step is answered, brings them back.

*The step list does not change.* `stepsFor()` is still computed once when the flow opens and held for the run. The detour adds no step, removes none and reorders none, so the step position text (NFR-04) is unaffected: the iCloud Sync step shows its own place in the order however the user arrived, every other step keeps its own, and the total stays the number of steps present. Whatever The Designer draws as the list of steps reads the same array.

*What changes is where forward and back lead, and only around the iCloud Sync step.* The body's navigation state was one index. It gains three members, all in memory and all gone with the run (two in the follow-up; the third at the sign-off, the Designer's addition, accepted):

```ts
// SetupFlowBody
index: number                    // the step showing
detourFrom: number | null        // set by the action: the step it was pressed on
icloudAnsweredOnDetour: boolean  // set on the iCloud Sync step while detourFrom is set: by a yes that
                                 // turns sync on, or by the forward control pressed while iCloud is
                                 // available (its not now); never cleared in the run
keySyncDeclined: boolean         // set by the forward control on the iCloud Sync step, however the step
                                 // was reached, while iCloud Sync is on and Sync API keys is still
                                 // offered: that control is the offer's not now; never cleared in the run
```

| Where the user is | Control | Where it leads, and what is recorded |
|---|---|---|
| A file step or the keys step, with the action offered | The action | The iCloud Sync step. `detourFrom` is this step |
| The iCloud Sync step, on a detour | Yes | Nowhere: the step stays, as it does in the order (section 6.4). `icloudAnsweredOnDetour` becomes true once sync reads as on; a yes that does not turn sync on records nothing |
| The iCloud Sync step, on a detour | Not now | The step the action was pressed on. `icloudAnsweredOnDetour` becomes true; `detourFrom` is cleared |
| The iCloud Sync step, on a detour, after a yes | Forward | The step the action was pressed on. `detourFrom` is cleared. If the Sync API keys offer is still showing, this press is that offer's not now and `keySyncDeclined` becomes true |
| The iCloud Sync step, in its place in the order or reached by Back, with iCloud Sync on and Sync API keys still offered (added at the sign-off) | Forward | The next step as the list has it. `keySyncDeclined` becomes true |
| The iCloud Sync step, on a detour | Back, before or after an answer | The step the action was pressed on. `detourFrom` is cleared. Back records no answer |
| Any step, with no detour pending | Forward and Back | The next and the previous step in the list, as before, with one exception |
| The step directly before the iCloud Sync step in the list, while `passOverICloudStep()` (below) is true | Forward | The closing step. The iCloud Sync step is passed over, and the closing step's iCloud Sync row shows its state (FR-21) |
| The same step, while it is false: no detour was answered; or a detour was left by Back with no answer; or iCloud Sync was turned on during a detour and Sync API keys was neither turned on nor declined | Forward | The iCloud Sync step, in its place in the order as usual. In the last case it reads as already on and offers Sync API keys (FR-25) |
| The closing step | Back | The iCloud Sync step, as the list has it, in its current state; its forward leads to the closing step and its Back to the step before it in the list |

*The pass-over rule: only when nothing on the step is left unanswered (FR-82 as amended at the sign-off).* One pure function decides it, in `lib/setup/setupDetour.ts` (lazy). It is read when the forward control of the step before is pressed, and on every render for the labels below:

```ts
export interface DetourState { detourFrom: number | null; icloudAnsweredOnDetour: boolean; keySyncDeclined: boolean }
export function passOverICloudStep(nav: DetourState, status: SetupStatus): boolean
// nav.icloudAnsweredOnDetour && (iCloud Sync is off || Sync API keys is on || nav.keySyncDeclined)
```

Whether iCloud Sync and Sync API keys are on is read from the device through `status` and never remembered. So a not now on a detour passes the step over; a yes followed by a yes or a not now to Sync API keys passes it over; and a yes followed by Back, with Sync API keys neither turned on nor declined, does not: the step is shown again in its place, already on, with that offer still to answer. The key steps' "later in setup" therefore never points at a step the user will not meet.

One case the table needs and the PRD does not name: iCloud stops being available while the user is on the detoured step (signed out in another window), so the step renders no yes and only its forward. That forward returns to the step the action was pressed on and records no answer, so the step is met in its place later, saying what it then finds.

*Why it returns, and why the step is passed over.* The user left a step to get its file or keys another way, and that step is the one place that shows whether it worked: after a yes it shows the file or key in place or on its way (section 3's readings) and its own forward moves on; after a not now it is where a file can still be imported by hand. Everything between that step and the iCloud Sync step (the rest of the file steps, the keys, location, Alerts) is then met in order, as a step. When the order reaches the iCloud Sync step again it is passed over only when nothing on it is left unanswered (the rule above, amended at the sign-off): a not now is not asked again in the same run (FR-28), and after a yes there is nothing left to ask once Sync API keys has been turned on or declined. Passing over is a rule on going forward into the step and on nothing else, so Back from the closing step still shows it, in its current state. That state is read from the device, as every step's is: after a yes it shows sync on and the Sync API keys offer, and after a not now, which stores nothing (FR-28), it shows sync off with its yes, as Back to any step passed with not now does (FR-18). Arriving there calls nothing and raises nothing. QA-89's words "offers no second ask after a not now" are read here as exactly that, the flow raising nothing of its own; if they mean the yes is withheld after a not now, the body needs a fourth in-memory member and this row changes, and the reading is flagged. The design spec reads it as this section does: Back shows the earlier step in its current state.

*Nothing passed over reads as answered or done.* The flow keeps no per-step "done" value to set: every step's status and every closing row is read from the device's state through `useSetupStatus` (section 3), never from where the user has been. Corrected at the sign-off: the sentence that stood here said the members steer forward and Back "and feed nothing else". They also feed what the flow says about the detour, which the user accepted with the design. `lib/setup/setupDetour.ts` exports one more pure function, `detourLabels(nav, status, steps, index)`, and the body and the step list render these from its result and read the detour state nowhere else:

| Label | Where and when | Fed by |
|---|---|---|
| The step list's second line "You return here" | On the step the detour returns to, while the iCloud Sync step is showing by a detour | `detourFrom` |
| The step list's second line "Opened earlier, not asked again" | On the iCloud Sync entry, while it lies ahead and will be passed over | `passOverICloudStep()` |
| The Next line | On a detour, at every width, where both controls lead (the step's number and name); and on the step before the iCloud Sync step when that step will be passed over, that the closing step is next and that iCloud Sync was opened earlier and is not asked again | `detourFrom`; `passOverICloudStep()` |
| "later in setup", in the iCloud line | Dropped from the line on the file and key steps once the iCloud Sync step will not be met again in the order (FR-83) | `passOverICloudStep()` |
| The position line's "opened early from step N" | On the iCloud Sync step reached by a detour. The step's own place and the total are unchanged (NFR-04), and the heading's accessible description carries the same words | `detourFrom` |

The first four are the three labels the sign-off named, the list's two second lines counted as one; the fifth is in the design spec's list of accepted departures. The words are The Designer's and live in `lib/setup/setupFlowCopy.ts`: the function returns which label applies and the step numbers, never a sentence. None of them marks a step as done or answered. "Opened earlier, not asked again" is true by the rule that produces it, and the list's "in place" check on the iCloud Sync entry comes from the device's state (iCloud Sync is on), never from the detour. A source row holds the three members to the body's navigation and to `setupDetour.ts` (section 20.1).

*What the action does and does not do.* It moves, and calls no sync action, no permission request and no marker write (FR-24). On the two file steps it makes no storage write, and it stays operable while an import is running, as forward does (FR-53); the import runs to its end under the run token (section 8). On a key step it treats typed text exactly as the forward control does (FR-59): it awaits the same save of the step's field if it holds text, and stays on the step with the failure line if the save fails, in which case no detour begins. The step has one function for that, called by both controls, so the two cannot drift (section 12). A key saved this way is a key saved in this run, so it joins the run's key set (section 6.4) and the key's sentence then stands before the Sync API keys yes. Focus moves to the iCloud Sync step's heading, and on the return to the heading of the step returned to (NFR-03): each is a step change like any other. Skip and Escape are unaffected, and a quit forgets all of it.

*More than one detour.* FR-82 offers the action wherever FR-78's condition holds, so after a not now it is offered again on a later step for as long as sync is off and can be offered. Pressing it is the user going to the step themselves, which FR-28 allows; it sets `detourFrom` afresh and the step shows its yes as Back to it would. Once sync is on the action is gone.

**Where state lives.**

| State | Lives in | Survives a quit |
|---|---|---|
| Flow open, and its mode (`'first-run'` or `'rerun'`) | App state | No |
| The step list for this run, the current index | `SetupFlowBody` state | No. A flow reopened after a quit starts at its first step (PRD, Out of Scope) |
| A step's transient result (the outcome of a yes, an import in progress, a line to show) | That step's state | No |
| Typed, unsaved key text | The keys step's state | No. Skip and back discard it; forward, and the detour's action, save it first (FR-59, FR-82) |
| The answer a yes to location got in this run, where the platform gives no way to read the permission afterwards (Windows; Android, section 6.7; a browser without the permissions query) | `SetupFlowBody` state, as one of `granted`, `refused` or a failure code. It holds no coordinate | No. It is why Back to the step, and the closing step, can still say what happened; a new run starts without it (section 6.5) |
| What was done by hand in this run (FR-79): for each file slot, an import begun in this run that has not ended in a refusal or a failure; for each key slot, a save that succeeded in this run | `SetupFlowBody` state: two small sets of slot names. No file name and no key value | No. Nothing is stored. A fresh run, after a relaunch or from Settings, starts with both sets empty (section 6.4, S-26) |
| The detour to the iCloud Sync step (FR-82): the step the action was pressed on, and whether the iCloud Sync step was answered on a detour | `SetupFlowBody` state: one index or null, and two booleans, the second being whether Sync API keys was declined (added at the sign-off) | No (below, S-27) |
| What is in place (files, keys, permissions, opt-ins) | Read from where it already lives, through `useSetupStatus` | Yes: it is the app's own stored state, not the flow's |
| The marker | The settings document | Yes |

Nothing about the flow's progress is persisted, so FR-08 follows from section 2 alone: a quit mid-flow leaves the marker unwritten, and the next launch decides from what is stored. A re-run is opened by App state from the Settings control, never reads the launch decision, and never clears the marker; quitting during one changes nothing about the next launch.

**`useSetupStatus`.** One hook in the lazy body gives every step its current state (FR-25): the file status (re-read on `useFilesEpoch`, with a rejection kept as unknown, never empty), key presence as two booleans (re-read on `useKeysEpoch`; the key strings are never placed in React state, FR-60), the iCloud store's snapshot, the Alerts store's snapshot where `alertsSupported()` holds, and the location permission (read on arrival at the location step and at the closing step, and after a yes; where the platform cannot be read, the run's own answer from the table above). It writes nothing.

Because the file steps and the keys step now come before the iCloud Sync step, the same hook is what makes an arrival show wherever the thing's state is shown (FR-39): the sync controller already bumps the files epoch when a file lands and the keys epoch when a key is applied, and the iCloud store notifies its subscribers on every state change, so the closing step, a file step reached by Back and the keys step reached by Back all re-read without a remount and without the flow moving the user anywhere. A key that arrives is read as a boolean like any other; its value never enters the hook (FR-60).

**Announcements (NFR-05).** The body owns two always-mounted live regions, one polite and one assertive, each with a sequence-keyed child, so a line repeated word for word announces again. Steps call `announce`; no step mounts a region of its own.

**Ids.** Every id and ARIA reference in the flow is built from a fixed literal or the step's position. None is built from a file name, a key or any user content (NFR-11).

## 4. Platform predicates

**Decision (S-7, amended 2026-12-06): two new named predicates in `lib/platformGates.ts`; no flow file reads a raw platform check; and the location step's predicate names no platform.**

```ts
/** A browser that can raise a location prompt: a secure context that has the API. A capability read. */
export function browserCanAskForLocation(): boolean
// typeof window !== 'undefined' && window.isSecureContext === true && 'geolocation' in navigator

/** The setup flow's location step exists here (FR-71): the location controls exist, and a yes has a request to make. */
export function showSetupLocationStep(): boolean
// showLocationControls() && (isTauri() || browserCanAskForLocation())
```

The two halves are FR-71's two conditions. The first is the predicate the location controls themselves read. The second is the ability to make the request: in an app it holds wherever the first does, because a yes makes the request those controls make (section 6.2), and `isTauri()` says only "an app, not the web version", which is not a platform's name; in the web version it is the capability read above. The function's body holds no `isMacOS`, `isIOS`, `isWindows` or `isAndroid`, and a source row says so with comments stripped and the strip proven (QA-87).

| Platform | `showSetupLocationStep()` | Why |
|---|---|---|
| Mac app | true | The location controls are present, and a yes makes their request |
| iPhone and iPad apps | true | The same |
| Windows app | true | The same (FR-70). Whether Windows shows a prompt of its own is not a condition: the step exists because the request does |
| Android app (amended at the sign-off) | true | `showLocationControls()` is true with `ANDROID_LOCATION_BRANCH` at `'A'`, which this build commits in the held flip commit (section 23.3). The step follows the predicate, with no code in the flow that names Android (FR-71, FR-88). Until that commit lands, and with the constant mocked to `'B'` in a test, it is false and the Android total is 6 (QA-87) |
| Web version, secure context | true | The browser can be asked |
| Web version, plain HTTP | false | The browser refuses without asking (FR-15) |

**Reversed here (2026-12-06).** The first version keyed this predicate to the Mac and iPhone by name, gave Windows no step on the ground that Windows shows no per-app prompt, and said the step would stay absent on Android even if the location branch flipped, "a new decision, not a side effect". All three are withdrawn. The user's direction is that Windows has the step and that the step exists exactly where the location controls do; a step that lagged behind its own controls on one platform would be the flow disagreeing with the app. What a yes does on Android under branch `'A'` was stated in section 6.2 so that the step would be whole on that day. The day came at the sign-off: the user decided that Android gains location in this build, the flow changes by nothing, and sections 6.7 and 23 say what does.

The iCloud Sync step reads the existing `showICloudSync()`. The Alerts step reads the existing `alertsSupported()` in `lib/alerts/alertsState.ts`, which is already a named predicate and stays where it is. The file steps' and the keys step's iCloud line and the detour's action read `showICloudSync()` too, as the first term of the two functions in section 3. `androidReadings.test.ts` gains a row for each new predicate, and a new `platformGates` row set covers the seven configurations above plus a secure context without the geolocation API.

## 5. The shared import path

**Decision (S-8): the import moves out of the Settings component whole, into `lib/dataFileImport.ts`, and computes its own sync origin and fires its own change signal.**

```ts
export type DataFileSlot = 'ebird' | 'ml'

export type DataFileImportResult =
  | { kind: 'saved'; files: FilesStatus | null }   // status re-read after the write; null if that re-read failed
  | { kind: 'refused'; line: string }              // a line from lib/uploadGuard.ts; nothing was read or written past it
  | { kind: 'unreadable'; line: string }           // unreadableFileMessage(filename)
  | { kind: 'not-saved'; line: string }            // fileNotSavedMessage(filename)

/** The one import. The order is the contract. */
export async function importDataFile(
  slot: DataFileSlot,
  filename: string,
  getContent: () => Promise<string>,
  byteSize?: number,
): Promise<DataFileImportResult>

/** The two ways of choosing a file, as Settings has them today. */
export function importPickedFile(slot: DataFileSlot, file: File): Promise<DataFileImportResult>
export function importViaNativePicker(slot: DataFileSlot):
  Promise<DataFileImportResult | { kind: 'cancelled' } | { kind: 'picker-failed'; line: string }>
```

**The order inside `importDataFile`, exactly as Settings runs it today:**

1. `refuseByFilename(filename)`, before any byte is read.
2. `refuseBySize(byteSize, slot)` when the picker reported a size, before any byte is read.
3. `getContent()`; a rejection is `unreadable`.
4. `refuseByContent(slot, content)`, before anything is written.
5. The sync origin, from the iCloud store's current snapshot: present only where `showICloudSync()` holds, sync is on and the device id exists.
6. `storage.writeFile(slot, content, filename, origin)`; a rejection is `not-saved`.
7. The cache resets: `clearEbirdObservationsCache()` and `invalidateHotspotSet()` for the backup, `clearMLExportCache()` for the export.
8. `storage.getFilesStatus()`, with a rejection kept as `null`.
9. `icloudActions.fileSaved(slot)` when there is an origin.
10. `notifyFilesChanged()`, exactly once.

A refusal therefore stores nothing, resets nothing and fires nothing (FR-50). Steps 5, 9 and 10 are inside the function on purpose: a caller cannot forget the upload or the signal, and two callers cannot compute the origin differently. `lib/barChart/barChartImport.ts` is the precedent for this shape.

**What Settings keeps.** `FileRow`, its hidden input and its accept list, the row's busy flag, the row's line and its always-mounted alert region, the choice of mechanism (`activeImportMechanism()`), the delete path, and the `onFilesSaved` prop for that delete path. Its `handleUpload` and `handleNativePick` become two-line callers that map a result onto row state. Settings no longer calls `onFilesSaved` after an import, because the function has already fired the signal; a row asserts one bump per import through Settings.

**The guarantee, and how it is held.**

- **Every refusal, for both callers.** `importSingleSource.test.ts` scans non-test source with comments stripped (the strip proven): `refuseByContent(` and `storage.writeFile(` appear in `lib/dataFileImport.ts` and nowhere else; `refuseByFilename(` and `refuseBySize(` appear there and in the bar-chart import only. The roster is measured against HEAD when the guard is written.
- **The same stored result, signal and upload.** A parity table drives one generated file set (accepted, wrong extension, over the cap for the slot and platform, each export offered to the other slot, unreadable, unwritable) through Settings and through the flow's file step with the seam mocked, and asserts the same seam calls with the same arguments in the same order, the same line, one files-epoch bump on success and none otherwise, and `fileSaved` called exactly when sync is on.
- **A relocation, not a rewrite.** The moved body is compared against the HEAD copy in the build's record, per the relocation rule in `.claude/rules/security.md`: the three intended differences are the origin read (from the store's snapshot at call time, not a render-time copy), the result returned in place of `setState` calls, and the signal fired inside.

The file steps reuse the status wording Settings' row shows (name, date through the date-format seam, origin, sync state). Where that wording is inline in `FileRow` today, it moves to exported pure functions in `lib/fileRowCopy.ts` and both render from them. A file name is rendered as escaped text in both places.

## 6. The steps that ask

### 6.1 The consent contract, as code shape

A step that asks renders from a status value and holds one transient result. Arriving, going back, choosing not now, skipping, finishing and re-running call no permission API and no opt-in action (FR-24): the only call sites of `requestLocationPermission`, `icloudActions.enable`, `icloudActions.enableKeys` and `alertsActions.setEnabled` in the flow are the `onClick` of that step's yes. Not now calls `goNext()` and nothing else (FR-28). A step whose thing is already in place, already refused, unavailable or still being checked renders no yes at all (FR-25, FR-26, FR-38). The file steps and the keys step, which now come before the steps that ask, call none of the four: a source row holds each action to the one step that owns it (QA-83).

### 6.2 Location, per platform

Two functions join `lib/location.ts`, beside the mapping they share with `getCurrentLocation`:

```ts
export type LocationPermission = 'granted' | 'refused' | 'ask' | 'unknown'
/** Reads the permission without asking. Never prompts, never reads a position. */
export function readLocationPermission(): Promise<LocationPermission>

export type LocationPermissionOutcome = 'granted' | 'refused' | { failed: LocationError }
/** Asks. Resolves with the permission's state and nothing else: its type holds no coordinate. */
export function requestLocationPermission(): Promise<LocationPermissionOutcome>
```

| Platform | Read on arrival | A yes | "Already refused" (FR-26) |
|---|---|---|---|
| iPhone, iPad | The geolocation plugin's `checkPermissions()`: granted, denied, or prompt | `requestPermissions(['location'])`, which asks for While Using only and reads no position (FR-32). The capability file already grants both commands | `denied`, or the plugin's "location services are not enabled" rejection, which `getCurrentLocation` already routes to the refused sentence |
| Mac | The new `location_authorization` command (section 6.3) | The existing `get_location` command, which requests authorization and then one fix. The resolved value is never bound: the call is awaited for its settlement only (FR-33) | `denied` or `restricted` |
| Windows (added 2026-12-06, FR-70) | Nothing is read: `'unknown'`, with no native call (section 6.5). The step shows this run's own answer if a yes was given in it, and otherwise asks as if not asked (FR-27) | The same `get_location` invocation as the Mac's, which on Windows is `location_windows.rs`: it asks Windows for access and, if allowed, reads one position. The resolved value is never bound (FR-33) | Not readable on arrival. A yes answered by `permission-denied` shows the refused state and no second yes (FR-29) |
| Web version, secure context | `navigator.permissions.query({ name: 'geolocation' })` where the browser has it; `'unknown'` where it does not or where it rejects | `navigator.geolocation.getCurrentPosition` with a success callback that takes no parameter, so the position object is never bound (FR-33) | `denied` from the query. Where the state cannot be read the step asks as if not asked (FR-27), and error code 1 after the yes shows the refused state |
| Android (added at the sign-off, FR-88) | Nothing is read: `'unknown'`, with no call of any kind (section 6.7). The step shows this run's own answer if a yes was given in it, and otherwise asks as if not asked (FR-27) | `navigator.geolocation.getCurrentPosition` in the Android System WebView, with the options the location controls pass and a success callback that takes no parameter (FR-33). Where Android has not yet granted the permission, this is what raises Android's own dialog, through wry's chrome client | Not readable on arrival. A yes answered by error code 1 shows the refused state with the Android sentence and no second yes (FR-29) |
| Web version on plain HTTP | Not called: the step is absent | Not called | Not applicable |

**The request mirrors the location controls, arm for arm (S-25).** FR-71 rests on one sentence: in an app, a yes makes the request the location controls make. So `requestLocationPermission` takes the same platform arms, in the same order, as `getCurrentLocation` in the same file, and differs from it only in what it keeps (nothing) and, on iPhone and iPad, in stopping after the permission request. That includes the Android arm (amended at the sign-off: it is no longer dormant). Under branch `'A'`, which this build commits, it asks the Android System WebView's own geolocation with a success callback that takes no parameter, the read being `'unknown'` (section 6.7). With the branch mocked to `'B'` it resolves `{ failed: unavailable }` as `getCurrentLocation` does, and the step is absent anyway. That arm is what made FR-71's "with no change to the flow" true when the branch changed. It is covered by vitest rows with the branch mocked to each value (QA-93, QA-98), by the emulator check (QA-99), and by the re-measurement of section 23.4, which this build runs. The platform reads in `lib/location.ts` are the ones `getCurrentLocation` already makes; the step's presence reads none of them (section 4).

**After a yes.** Where the platform lets the state be read, the outcome shown is the permission's own state, read again after the request settles: on the Mac a fix that fails with the permission granted reads as granted, because the step asked about the permission and keeps no position. The failure sentence (`describeLocationError` for unavailable or a timeout) shows only where the state is still unanswered or unreadable, which is FR-34 and QA-25's premise. A refusal shows `describeLocationError({ code: 'permission-denied', ... })` for that platform, the same sentence the location controls show, and the step offers no second yes (FR-29).

On Windows there is nothing to read again, so the outcome is the request's own answer and nothing more: the command resolving is `granted`; a rejection carrying `permission-denied` is `refused`, with the Windows sentence that names Windows Settings, Privacy & security, Location; any other rejection is `{ failed: unavailable }`, shown with the location controls' sentence for that failure, not as a refusal, with the forward control working (QA-84). One consequence is accepted and stated: Windows can allow access and then fail to find a position, and the step then shows the failure sentence although access was allowed, because the command gives one answer for both and nothing can be read afterwards. The answer is kept for the run in the body's state (section 3), so Back to the step and the closing step show it.

On Android (added at the sign-off) the shape is the same, with the WebView's error codes in place of the command's rejection: the success callback is `granted`; error code 1 is `refused`, with the Android sentence that names Settings, Apps, SnowRaven, Permissions, Location; code 3 is `{ failed: timeout }` and any other is `{ failed: unavailable }`, each shown with the location controls' sentence for it in the failed-request state of section 3, the yes still offered. The mapping is `getCurrentLocationAndroid`'s own, shared and not copied. The consequence accepted for Windows is accepted here, and it is likelier here: Android can grant the permission and the fix can then run out its ten seconds, indoors or with the device's Location switch off, and the step shows the timeout sentence although the permission was granted. While Android's dialog is open the request is pending and the ten seconds have not begun, so the step waits as it does on the desktops. The answer is kept for the run in the body's state.

**Pending.** Neither desktop command has a timeout of its own. The Mac's stays pending while the system prompt is unanswered, and the Windows one for as long as Windows takes to answer the access request and find a position; a time bound would be wrong for a question a person may be reading. So the request is bounded by ownership, not by a clock: while it is pending the step shows that it is waiting and hides the yes; forward, back and Skip stay operable; and the result handler checks the run token (section 8), so an answer that lands after the step or the flow has gone updates nothing.

**FR-33, held structurally.** The outcome type cannot carry a coordinate. A row resolves the mocked native command, in the Mac configuration and again in the Windows one, and the mocked browser API with sentinel coordinates and asserts the function resolves to exactly `'granted'` and that no seam, transport, store or console call received either sentinel. Nothing in the flow calls `getCurrentLocation`, saves a Default Location, or hands anything to the widgets or to Alerts; a source row over `components/setup/**` and `lib/setup/**` pins the first.

**In development.** Neither desktop app's dev build makes the request, and `requestLocationPermission` returns the same `dev-mode` failure the location controls show there, on the Mac and on Windows alike.

### 6.3 Open Question 6: decided for a native read on the Mac

**Decision (S-9): add `location_authorization`, a read-only command for the Mac target.**

| | The read (chosen) | The default (no read) |
|---|---|---|
| What the Mac step shows on arrival | allowed, refused, or the question, as the iPhone step does (FR-25, FR-26) | Always the question, even when already allowed or refused |
| A re-run on a Mac that already allowed location | "Location is allowed", no yes | Offers a yes whose press shows no prompt and then reports success, which reads as a setting changed |
| The closing step's location row on the Mac | True | Unknown unless a yes was pressed in that run |
| Cost | One command in `location.rs`, one line in `generate_handler!`, a caller, one row in the command-registry guard. No capability entry (an app command sits outside Tauri's permission system), no CSP entry, no http-scope entry, no entitlement, no plist key | None |
| Risk | A command that must be shown to raise no prompt by itself (the measured check below) | FR-25 is false on one platform |

**The command.** `location_authorization` runs on the main thread as `get_location` does, creates a `CLLocationManager`, reads `authorizationStatus()`, drops the manager, and returns one of four fixed words: `not-determined`, `authorized`, `denied`, `restricted`. It assigns no delegate, calls no request method, starts no update, reads no file, takes no argument and returns no coordinate (NFR-11). It does not touch `LOCATION_SESSION`. The wrapper maps `authorized` to granted, `denied` and `restricted` to refused, `not-determined` to ask, and any other string or a rejection to unknown. It is registered under `cfg(target_os = "macos")`, enters `androidReachableCalls.test.ts` with its caller in `lib/location.ts`, and adds nothing to the Windows, iPhone, iPad or Android binaries.

**The measured check owed.** In the built, signed Mac app on the developer Mac: calling the read with the permission never asked raises no prompt and adds no SnowRaven row to the system's Location Services list; and with location allowed, refused, and Location Services off for the whole Mac, it returns the expected word. The result is recorded with the macOS version it was read on.

**Declined:** a second native command that only requests authorization, so that the Mac's yes read no position at all. It needs a delegate kept alive across the prompt, which is the lifetime hazard `get_location` already owns once, and FR-33 already names the Mac command's coordinates as discarded. Reversal: if the user wants the Mac to compute no fix during setup, that command is the fix, in `location.rs`.

### 6.4 iCloud Sync

- **The yes is the Settings action.** It calls `icloudActions.enable()`, the function "Turn on" in the Settings note calls. The Sync API keys yes calls `icloudActions.enableKeys()`. No dialog follows either (FR-36, FR-37).
- **One predicate decides whether the yes is operable.** Whatever expression makes the Settings switch operable (available, and for key sync also sync on) is exported from `lib/icloud/icloudState.ts` as a function and read by both, so the step can never offer a yes Settings would not.
- **The note in full.** `enableNoteItems(here)`, `enableKeysNoteItems(here)` and `ENABLE_KEYS_FINE` from `lib/icloud/icloudCopy.ts`, with `hereWord(platform)` as Settings computes it. `AVAILABILITY_NOTES` gives the unavailable reasons (FR-38).
- **Before the controller boots.** `availability` is `'unknown'` and the actions are no-ops. The step says it is checking and renders no yes; it updates when the store does. This is also the state FR-38 names.
- **Arrivals (FR-39, amended 2026-12-06).** The step now comes after the file steps and the keys step, so an arrival is shown where the thing's state is shown and the user is moved nowhere: on the closing step, and on a file step or the keys step reached by Back or in a later run. All of them render from the readings of section 3 (`fileReading`, `keyReading`), which read the file status on `useFilesEpoch` and key presence on `useKeysEpoch`, both of which the sync controller already bumps on an arrival, and the store's per-slot view for the sync state. While a file or key is on its way, and until the check the yes started has finished, each place shows the sync words Settings shows, never "no file", "no key" or "not in place". A file step whose file has arrived offers what FR-54 offers for a file in place. A key that arrived reads as saved and is never shown back.
- **The yes waits for its check.** `icloudActions.enable()` resolves after the one check it starts, which has a ten-second read budget of its own. The step shows that it is turning on while it waits, and Skip, back and forward stay operable behind the run token (section 8). A file that is in iCloud and already on this device's disk is in place when the yes resolves; one that still has to download reads as `arriving` and lands on a later check, which the controller's own watcher starts. The flow starts no check and no download of its own, and offers no "Download now": Settings has that control and the flow offers only what FR-63 lists. One thing the step must not do: treat either action's promise as "the result is in". A yes that lands while another check is running is handed that check's outcome and a follow-up is queued (the controller's own rule), so `enableKeys()` in particular can resolve before the pass that reads the shared keys has run. The step and every reading therefore render from the store (`syncEnabled`, `keySyncEnabled`, `checking`, the slot views), never from the promise settling.
- **Sync API keys stays here (FR-80).** The keys step, which now comes first, renders no key-sync control in any state and calls neither enable action. The only call site of `icloudActions.enableKeys` in the flow is this step's own yes for it, offered only once iCloud Sync is on (FR-37).
- **A file or key that is already on the device (FR-79, amended in the follow-up of 2026-12-06).** The flow still adds nothing between the yes and `enable()`: no question, no dialog, no check, no upload and no read of its own. What then happens is what Settings does, and it is set out in section 6.6. What is new is one conditional sentence before each yes, shown only when it applies.
- **The two sentences, and how the step knows "earlier in this run" (S-26).** The body keeps two small sets for the run, in memory and nowhere else: the file slots imported by hand in this run, and the key slots saved in this run. The steps do not call `importDataFile` or `saveApiKey` themselves; they call two functions the body hands them, which call the shared functions and do the bookkeeping under the run token, so it is done even when the step that started the operation has already been left. A file slot joins its set when its import begins and leaves it if the import ends in a refusal, an unreadable file, a failed save or a cancelled picker; a key slot joins when its save succeeds, whether the forward control or the detour's action on the keys step made it (section 3). A file import still running counts on purpose: forward stays operable during an import (FR-53), so a user can reach this step and say yes while it runs, and it would then finish with sync on and go up. The sets hold slot names only, never a file name and never a key's value, and nothing writes them anywhere: they are gone when the flow closes or the app quits, so a fresh run, after a relaunch or from Settings, starts with both empty and shows no sentence for something done in an earlier run.
- **Where each sentence shows.** Two constants in `lib/setup/setupFlowCopy.ts`, one for a file and one for a key, because they sit in two places and state two rules: for a file the copy most recently imported is the one kept, and for a key the one most recently changed. Each says that turning its sync on sends this device's copy to the user's other devices and replaces theirs, in conditional words (if the other devices already sync a copy). Each is text with no control, and each comes before the yes it bears on in document order, in the page and not in a dialog after the yes, so QA-82 still holds. The file's sentence shows while the iCloud Sync yes is rendered and the file set is not empty. The key's sentence shows with the Sync API keys offer, before that yes, while that offer still has a yes to give (iCloud available, Sync API keys off) and the key set is not empty, because a key goes to iCloud only when Sync API keys is turned on; it stands with the offer whether the yes is operable yet or still waiting on iCloud Sync (FR-37). Where the step offers no yes there is no sentence: sync already on, each unavailable state, and while the step is still checking. Neither names a device, a date or a file held in iCloud, and neither claims anything about what iCloud holds, because the app has not looked and does not look (section 6.6).

Nothing in `lib/icloud/**` or `src-tauri/src/icloud.rs` is edited apart from that one exported predicate.

### 6.5 Windows: decided against a state read (added 2026-12-06)

**Decision (S-21): the Windows step reads nothing on arrival. The PRD's flag stands: Windows' location setting cannot be read without asking, so the step asks as if it had not been asked (FR-27), and a re-run offers the yes again.**

FR-70 lets this stage add a read for Windows "only if it raises no prompt and returns no position". The Mac's read (section 6.3) was accepted on exactly that property, and it is accepted there because the property can be measured: in the built, signed app, on the developer Mac. For Windows the same property cannot be measured by anyone in this build.

| | No read (chosen) | A native read |
|---|---|---|
| What it would be | Nothing. `readLocationPermission()` answers `'unknown'` on Windows without a native call | A twin of `location_authorization` in `location_windows.rs`, most likely over Windows' app-capability access check, returning the same four fixed words |
| The property it must have | None | It raises no prompt and reads no position when called on arrival at a step, on every supported Windows, for an unpackaged app. FR-24 would rest on it |
| Who can show that property | Not needed | Nobody in this build. No agent may touch a Windows machine, CI compiles Windows code and does not run it against a location setting, and Windows' behavior here differs by version: the existing command's own comment says an unpackaged app gets no per-app prompt, and the PRD writes the step's copy to be true whether or not the installed Windows shows one |
| Cost | A re-run on a Windows machine that already allows location offers the yes again; pressing it makes the request once more and reports that location is on. The closing step says setup did not ask about location in this run when no yes was given (FR-70) | A command, its registration behind the Windows cfg, a caller, a row in the command-registry guard, a feature on the `windows` crate in `Cargo.toml` with the lockfile read that follows, and a release whose central native property rests on reasoning |
| If it is wrong | The flow asks once more than it had to | A prompt on arrival, before any yes, on a platform where no agent would see it |

So nothing native changes on Windows: `src-tauri/src/location_windows.rs`, `Cargo.toml` and `Cargo.lock` are untouched by this feature, and no Windows command joins `generate_handler!`.

**Inside the command-registry guard's rules.** `androidReachableCalls.test.ts` holds every command to a registration and every registration to a caller, and holds every native call site in shipped source to a table with its Android reading, site for site and count for count. This build adds one command (the Mac's `location_authorization`, section 6.3) with its caller, and one call site of an existing command: `requestLocationPermission` in `lib/location.ts` invokes `get_location` for the Mac and for Windows, a second site beside `getCurrentLocation`'s. Both join the guard's table in the same change, each with its Android reading (never reached on Android: the Android arm returns first, as it does in `getCurrentLocation`). The guard's own mutation row, which treats an unlisted `get_location` call as a failure, is what makes this a table edit and not a silent pass.

**What the re-run and the closing step show on Windows.** With a yes given in the run: that answer (section 6.2). With none: the step asks, and the closing step's location row is `not-asked` (section 3). It never reads "off" or "refused" from silence.

**What no agent can verify on a Windows machine.** Stated so that nobody reads the automated rows as more than they are:

1. Whether the installed Windows shows a prompt of its own when the request is made, and what it says. The step's copy is written to be true either way, and QA reads it against both cases (QA-85).
2. That the request the mocked rows drive is answered as the mock answers it: allowed resolving, a refusal arriving as `permission-denied`, and how long Windows takes while the step shows that it is waiting.
3. That the refused sentence's path (Windows Settings, Privacy & security, Location) is where that version of Windows keeps the setting. The sentence is the one the location controls already show, unchanged.
4. The step as WebView2 draws it. The real-engine harness draws the Windows configuration in Chromium, the same engine family, at 320 px and 200% text (section 16); it is not WebView2 on Windows.

What is automated: QA-84, against a mocked `get_location`; QA-87 for presence; the sentinel row for FR-33. What is read: QA-85. What stays Partial by the standing device rule and is not a condition for shipping: QA-86.

**What would reverse S-21:** someone with a Windows machine confirming, on Windows 10 and on a current Windows 11, that a status read exists that raises no prompt and lists nothing for an unpackaged app. Then the fix is the twin command named in the table, in `location_windows.rs`, mapped by the wrapper that already maps the Mac's four words.

### 6.6 A file or key already on the device when sync is turned on (added 2026-12-06)

The brief (Decision 4) and the PRD (FR-79) handed two questions here, to be answered from the code. Read: `reconcileSlot` in `lib/icloud/icloudReconcile.ts`, `reconcileKeySlot` in `lib/icloud/keyReconcile.ts`, `enable`, `enableKeys`, `runCheck`, `runKeyPass`, `pushLocal`, `pullShared` and `boot` in `lib/icloud/icloudSync.ts`, `writeFile` and `setApiKey` in `lib/storage.ts`, the two notes in `lib/icloud/icloudCopy.ts`, and the status, record and key-record commands in `src-tauri/src/icloud.rs`.

**Decision (S-22, as amended in the follow-up of 2026-12-06): the flow adds no rule of its own and no read of iCloud before the yes. It says one conditional sentence before each yes, from what this device did in this run. The options below were put to the coordinator; option A was chosen, with D, and B and C were declined.**

**Question 1. A second-device user imports a file by hand in the flow, then says yes to iCloud Sync.**

The PRD's reading is confirmed. Turning sync on (`enable`) saves the preference and runs one check. For each of the two files the check reads the shared record and calls `reconcileSlot`, which compares one number on each side: the upload time.

| On this device | In iCloud | What the check does |
|---|---|---|
| The file just imported | Nothing | The file goes up |
| The file just imported | A copy uploaded earlier, from any device | The file goes up and replaces it. Every other device with sync on takes it at its next check and shows "Replaced by the file from" this device |
| The file just imported | A copy uploaded later than the import | That copy replaces the file here, and the row says so. If it has not downloaded within the check's wait, this device keeps its own file meanwhile and the row reads "In iCloud, not downloaded here" |
| The file just imported | A record that the file was cleared, made before the import | The file goes up: the import is the newer event |
| The file just imported | A record that the file was cleared, made after the import | The file here is removed, with the saved answers worked out from it |
| Nothing | A copy | It comes down: this is the user who passed the file step |

Two sharpenings of the PRD's words, both from the code:

1. *"Upload time" is the time of the import on a device, not the time anything reached iCloud and not anything about the export.* `writeFile` stamps `uploadedAt` with the clock at the moment the user imports. A file received by sync keeps the time and origin of the device that imported it. So "the most recently uploaded copy wins" means "the copy most recently imported by hand on any device wins". An export downloaded from eBird last year and imported on the second device a minute ago beats an export downloaded yesterday and imported on the first device yesterday. In the flow that is the ordinary case, the second row, not an edge.
2. *Nothing is compared but that time.* Not the number of rows, not the file's date, not its size. Nothing is merged. A tie to the millisecond is broken by device id and is not reachable by a person.

What it costs the user: the older export becomes the copy on every synced device until a newer one is imported on any of them, which wins in its turn. Nothing is deleted from eBird or the Macaulay Library, and no file is lost that cannot be downloaded again. The first device says what happened on its row. Nothing says it beforehand except the note below.

**What the existing turn-on confirmation tells the user about it.** The Settings note, which the iCloud step shows in full (FR-35), has four items. The one that bears on this is "What happens now", and it reads, with the device's own word in place of "here": if iCloud already holds a newer copy of a file, it replaces the copy on this device; if the copy here is newer, it goes up to iCloud. That is true. What it does not say:

- that "newer" means imported more recently on a device, not a more recent or fuller export;
- that a copy which "goes up" replaces the one in iCloud and then the one on every other synced device;
- that nothing is merged.

Help's iCloud Sync section says the first and the third ("the most recently uploaded copy wins, whole", "Nothing is merged") and implies the second. The note itself does not. So a second-device user who imports by hand and reads the note in full is told that their copy "goes up", and is not told that it displaces the copy their other devices hold.

**Whether the app can learn, before sync is turned on, that iCloud already holds a file or keys from another device.** As built, it does not know. With sync off the controller reads nothing inside the container: at launch it probes availability (which resolves the container and reads nothing in it) and stops. What it remembers from an earlier time sync was on, on this same device, is in its saved preference and says nothing on a device that has never had sync on, which is the second-device case. It could know, in part. The options, with what each costs:

| Option | What the step could say | What it costs | What it cannot do |
|---|---|---|---|
| A. No read. Use what this device already knows | That this device holds a file (and that it was imported in this run or when), and what turning sync on does with it: it goes up, and replaces any copy already in iCloud and on the user's other synced devices. Conditional wording, because the step does not know whether there is such a copy | Copy only. The file status and the sync state are already in `useSetupStatus`. No native code, no entitlement, no prompt, nothing on the entry chunk, no edit under `lib/icloud/**`, no policy sentence | Say whether iCloud holds anything, or name the device or the date of what would be replaced. It shows on a first device too, where it is true and unneeded |
| B. Read the two file records before the yes, through the commands that exist | That iCloud holds an eBird backup from a named device, uploaded at a stated time, and that the file imported here will replace it (or be replaced by it, when the times fall the other way: the step could run `reconcileSlot` on what it read and state the outcome). For keys, only that a synced key record exists: its presence can be read without its content | No new native command, so nothing new in the command-registry guard; no Rust change; no new entitlement (it is the container the app is already entitled to and already resolves at launch); no system prompt; no capability, policy-host or http-scope entry; nothing on the entry chunk (the controller and `icloudNative.ts` are already lazy and policed). What it does cost: a new read-only action on the controller and its slot in `ICloudActions`, which is an edit under `lib/icloud/**` beyond the one predicate; a bounded wait and a "checking" state on the step; and a change in what the app does while sync is off. Today the app reads nothing in the user's iCloud container until they turn sync on. The record read fetches each record from iCloud when it is not yet on the device. That is a read and not a write, so the keys note's last line stays true, but the privacy policy's "off until you turn it on" would be read against it, so it owes a security review and very likely a held policy sentence | Promise anything from silence. On a device whose container was created minutes ago, a record another device uploaded is visible only once the system has listed the container; until then the read finds nothing, exactly as an empty iCloud would. How long that takes on a fresh install is not in the code and cannot be measured on the developer Mac, which is not signed in to iCloud: only the user's devices can show it. So this option can affirm ("iCloud holds a copy from") and can never deny. It also cannot say which key is newer without reading the key record's content, which would bring both keys' values into the page before the user has agreed to sync them; that is not on offer |
| C. Read presence only, for files as the key record's status read does for keys | That iCloud already holds a copy of the file, without naming the device or the time | Everything B costs, plus a native change, because no existing command reports a file slot's presence without reading its record: a new command or a new mode on `icloud_read_record`, on the Mac and on iPhone and iPad, a row in the command-registry guard with its caller, the parity tests, and native iPhone code in the release (which widens the device check for it). In exchange no record content is read or fetched before the yes | The same silence problem as B, and it cannot name what would be replaced |
| D. Nothing before the yes; say what happened after it | The file step and the closing step already show, from the slot's view, that the file here went up or was replaced, in Settings' own words | Nothing: it is what sections 3 and 6.4 already do | Warn. By the time it shows, the upload has been decided |

Out of scope by the brief and the PRD, and not costed: changing what sync does once on (asking which copy to keep, comparing contents, declining to upload).

**Decided 2026-12-06, in the follow-up: option A, with D.** Copy only. The app reads nothing from iCloud before sync is turned on, options B and C are declined, and no reading guard returns to this stage. FR-79 no longer says "no extra warning": when a file was imported or a key saved earlier in the same run, the iCloud Sync step carries one conditional sentence before the yes it bears on: before the iCloud Sync yes for a file, and before the Sync API keys yes for a key (section 6.4). Each says what this device will do, and makes no claim about what iCloud holds, because the app does not know. QA-82 is unaffected: it measures what happens between the yes and the enable call, and the sentence is in the page before the yes.

One limit of the sentences, which the PRD states in terms and which is recorded here so it reads as the choice it is: they are keyed to this run, and a file or key already in place before the run began does not count. A device that holds a file from an earlier run, or one imported in Settings last week, and turns sync on from a re-run of setup gets the same replacement when its copy is the more recently imported one, and sees no sentence, only the note. The status that would widen it (this device holds a file) is already read, so widening is a change of condition and no new mechanism (S-26's reversal condition).

The file steps' line (FR-78) and the keys step's (FR-83) say what they were proposed to say and no more: iCloud Sync, later in setup, brings the file (and, with Sync API keys, the keys) from another device that has it, and the step can be passed. The consequence of importing by hand first is said on the iCloud Sync step, where the yes is.

**Question 2. The keys step now comes before iCloud Sync. A second-device user types a key, then turns on Sync API keys.**

By the same reading. `setApiKey` stamps a key's `changedAt` with the clock at the moment it is saved, on the Mac, iPhone and iPad, whether or not sync is on. Turning Sync API keys on (`enableKeys`) runs one check, and `reconcileKeySlot` decides each of the two keys separately, by that time.

| Typed on this device in the flow | In iCloud for that key | What the check does |
|---|---|---|
| A key | Nothing | The key goes up |
| A key | The same key, changed earlier on another device | The key goes up with this device's time and name. The other sharing devices keep their value and only their "changed" line moves to this device. Nothing the user would notice |
| A key | A different key, changed earlier | The typed key goes up and replaces the shared one. Every other device with Sync API keys on takes it at its next check and shows "Replaced by the key from" this device |
| A key | A record that the key was cleared, made earlier | The typed key goes up: it is the newer event |
| A key | A different key, changed later than the typing | The shared key replaces the typed one here, and the row says so. Not reachable in one sitting unless another device changes its key in those minutes |
| Nothing (the field was left empty) | A key | The device takes the shared key, and the keys step and the closing step show it as saved (FR-39) |

So a second-device user who types the eBird key they already use loses nothing: an eBird account normally has one key, so the value is the same and only the provenance line changes. A user who types a different key, which is most plausible for OpenWeather, where an account can hold several, replaces the shared key on every device that shares keys, a few minutes after typing it. A user who leaves the field empty and says yes to Sync API keys gets the shared key with no typing, which is what the file steps' line says of files and what nothing on the keys step says of keys.

The key note, which the step shows in full before that yes (FR-37), states this rule plainly under "What happens next": a device with no key takes the shared one, and when two devices hold different keys the most recently changed key wins. Unlike the files note, it names the winner and the consequence. What it leaves to inference is only that a key typed a few minutes ago on this device is the most recently changed one.

Decided in the follow-up: the keys step carries the same kind of line the file steps carry (FR-83), under its own condition (iCloud available and Sync API keys off, iCloud Sync on or not, and since the sign-off that key not already saved on this device; `keyLineShown` in section 3), and FR-80 still holds, since a line is no control. Before the yes the app learns nothing about a key record in iCloud: it does not look.

One case is outside a first run and is noted so nobody is surprised by it in a re-run: a key saved by a version before 1.0.12 carries no time and reads as older than any shared key, so there the shared key wins. A key typed in the flow is never such a key.

### 6.7 Android: decided against a state read (added at the sign-off, 2026-12-06)

**Decision (S-29): on Android the step reads nothing on arrival, as on Windows (S-21). The design draws it that way, and that is confirmed: the step arrives as not asked on the first run and on every re-run, shows only this run's own answer afterward, and the closing step's row reads "Not asked in this run" when no yes was given.**

FR-88 lets this stage add a read for Android "only if it raises no dialog and returns no position". Three candidates were weighed:

| Candidate | Raises no dialog, returns no position | Why it is not taken |
|---|---|---|
| The Permissions API in the Android System WebView, `navigator.permissions.query({ name: 'geolocation' })` | Yes, where the WebView answers it at all | It answers a different question. There are two grants on Android: Android's to the app, and the WebView's to the page's origin. wry answers the WebView's question afresh on every request and tells it to keep nothing (`callback.invoke(origin, granted, false)`), so the WebView holds no decision to report, and nothing in the query consults Android's grant to the app. At best it says "ask" whatever the truth is, which is what not reading already gives. Whether the Android WebView answers this query for geolocation at the app's floor (Chromium 111) was not measured here and is stated as not known. A wrong "denied" would hide the yes from someone who could have allowed it (FR-29) |
| A native read of Android's grant (`checkSelfPermission`) | Yes | It is accurate, and it needs Kotlin of SnowRaven's own in the Android project and a command to reach it. FR-86 rules that out: no native Android code of SnowRaven's own for location |
| A trial request | No | It is the asking. On arrival it would raise Android's dialog before any yes (FR-24) |

So `readLocationPermission()` answers `'unknown'` on Android with no call of any kind, and `locationReading` (section 3) works from this run's own answer alone.

**The cost of being wrong, case by case.** In none of them does the flow say something false.

| The truth on the device | What the step does | Cost |
|---|---|---|
| Location is already allowed (a re-run, or a location control used earlier) | Offers a yes it did not need to. A press asks Android, which answers granted with no dialog, a position is found and discarded, and the step reads as on. With no press, the closing row says setup did not ask in this run, which is true | One press. The row never says off |
| Refused earlier, and Android has stopped asking | A yes raises no dialog, the WebView reports the refusal, and the step shows the Android sentence naming Settings, Apps, SnowRaven, Permissions, Location | One press, which ends on the remedy |
| Allowed "only this time" earlier | Android has withdrawn it; a yes asks again | None. Asking is right |
| Approximate only | A yes finds a coarse position; the step reads as on | None. FR-88: true whichever choice was made |
| Allowed, and no fix comes in ten seconds | The failed-request state, with the timeout sentence and the yes still offered (sections 3 and 6.2) | The step cannot say that the permission was in fact granted. It says not known, never off |

One difference from the iPhone is stated because the copy depends on it: Android has no way to ask for the permission alone. A yes is a position request, so the WebView finds a position once and the function discards it, as on the Mac, Windows and the web. The design spec's second item on the step ("It only asks for the permission") is correctly left off on Android and Windows.

**What the emulator check measures of this (QA-99).** That no dialog appears at launch or on arriving at the step; that a yes raises Android's own dialog and nothing of SnowRaven's; and that a second yes with the permission granted is silent. If the third proves untrue, the cost above grows by one dialog and nothing false is shown.

**The sentence about Android's prompt, and the versions the app installs on.** The design's Android card says Android "shows its own prompt, where you choose precise or approximate location, and while using the app or only this time". The app installs from Android 8.0 (`minSdk = 26` in `src-tauri/gen/android/app/build.gradle.kts`, the user's decision of 2026-10-03) and targets Android 16 (`targetSdk = 36`). What the system's dialog offers an app that asks for foreground location, by version, as Android's documentation gives it and as this stage recalls it, not measured here:

| Android | API level | What the dialog offers |
|---|---|---|
| 8.0 to 9 | 26 to 28 | Allow, or deny. No approximate choice and no "only this time" |
| 10 | 29 | Allow only while using the app, or deny. No approximate choice and no "only this time" |
| 11 | 30 | While using the app, only this time, or deny. No approximate choice |
| 12 to 16 | 31 to 36 | Precise or approximate; and while using the app, only this time, or don't allow |

So the sentence holds on Android 12 and later and on nothing below it. On Android 11 the dialog has no precise-or-approximate choice, and on Android 8 to 10 it has neither that nor "only this time". FR-88 asks that what the step says be true whichever choice the user makes, and a sentence that lists choices the dialog does not offer is not that. The step cannot tailor its words to the version: reading the Android version is either native code (FR-86) or a parse of the user-agent string, and a platform read inside the flow is what FR-71 and QA-98 keep out. So the words must be true on every version. The constraint handed to The Designer: say that Android shows its own prompt and the user answers there, and either leave the choices out or give them as something recent versions add ("On recent versions of Android the prompt also lets you choose approximate location, or allow it only this time"). The same constraint binds the Help sentence the design spec proposes for Android and the policy paragraph; P8 and P9 are drafted to it in section 17. This is flagged, because the mockup is the reference for in-app copy and its Android sentence is the one that fails. The emulator image this build measures on is API 36 alone, so nobody in this build sees the older dialogs, which is one more reason to promise none of their words.

**One more thing the versions change, read from the source.** wry's chrome client at the pinned version (0.55.1, `RustWebChromeClient.onGeolocationPermissionsShowPrompt`) asks Android for both permissions whenever the app does not hold both, and on Android 12 and later accepts coarse alone as granted. Someone who chooses approximate therefore holds coarse only, and every later location press asks Android for both again, so Android may show a dialog again, as an offer to change to precise, until its own rules stop it. That is Android's behavior and wry's, not something this build can change without native code. QA-99 records what a second press shows after an approximate grant, and Help says it if it is what a user will meet (FR-93).

**What would reverse S-29:** FR-86 being relaxed to allow one read-only native call, in which case Android reads its grant as the Mac does (S-9's shape) and the step can arrive as already allowed or already refused; or a measurement showing that the WebView's permissions query tracks Android's grant to the app at the floor version.

## 7. File steps

Each file step shows the obtaining steps from `components/setupCopy.tsx` (`EBIRD_BACKUP_STEPS`, `ML_EXPORT_STEPS`), which the empty-state panels render (FR-46). Those arrays end in lines that send the reader to Settings or speak of "this tab", and FR-47 forbids those in the flow while FR-48 forbids changing the panels. So `setupCopy.tsx` gains two exports that mark where the obtaining lines stop (the panels keep rendering the whole array, unchanged), and the flow renders only the obtaining part and adds its own closing line from `lib/setup/setupFlowCopy.ts`: where to save the download on iPhone, iPad and Android, behind a named predicate. A golden of each panel, captured from the commit before this feature, proves FR-48 (QA-37).

The step's import controls are the two entry points of section 5, chosen by `activeImportMechanism()` exactly as Settings chooses. While an import runs the slot's control is disabled and the step shows it; forward and Skip stay operable (FR-53). With a file in place the step offers the replace and no Clear (FR-54). An unknown status renders "could not check" (FR-54).

**Amended 2026-12-06: the file steps now come first, directly after the welcome step.**

- **The mark (FR-73).** The eBird backup step renders the needed mark and the Macaulay Library export step the optional mark, through the one mark component of section 3. The optional mark replaces nothing: FR-45's sentence that the export is optional stays.
- **Passing a step that holds an essential (FR-75).** On the eBird backup step with no file imported, the forward control is present, operable, and reads as passing the step, as "not now" does on a step that asks; it opens no confirmation and no warning. Its label is chosen from the step's reading (a file in place, or not), never from a disabled state. Skip is where it is on every step.
- **The iCloud line (FR-78, amended in the follow-up of 2026-12-06).** Each file step renders one line, from `lib/setup/setupFlowCopy.ts`, while `fileLineShown(slot, status)` is true (section 3; amended at the sign-off): on the Mac, iPhone, and iPad apps, with iCloud available on this device, sync off, and that step's file not already on this device. It is text: no control, no link, and it calls nothing (FR-24). It says that iCloud Sync, later in setup, brings this file from another of the user's devices that has it, so the step can be passed. While the store is still finding out whether iCloud can be used, and where it is known that it cannot, the step renders no line; when the answer comes back that iCloud is available the line appears on the step already showing, with no remount and no relaunch. FR-78 as first written showed the line in those states too; the follow-up removed that, so the line never points at a step that will then say iCloud cannot be used, and a device that already has sync on never sees it flash on a re-run. Once sync is on the line is gone and the step shows the slot's reading from section 3 in its place: the file in place with the name, date and origin Settings shows, or the sync words while it is on its way.
- **The detour's action (FR-82).** Under the same condition, and only then, each file step offers one secondary action that goes to the iCloud Sync step. It is a `Button`, it reads as secondary beside the step's import control and its forward control, and where it leads and how it comes back are in section 3. It stays operable while an import is running on the step, as forward does (FR-53), and that import runs to its end (section 8). It makes no storage write.
- **What the line does not say.** The consequence of importing by hand and then turning sync on is said on the iCloud Sync step, before the yes, and only when it applies (section 6.4).

## 8. Open Question 5: leaving while something is running

**Decision (S-10): the default stands. Leaving is never blocked.**

The supersession argument, with every promise owned:

1. **The operation is owned by the shared function, not by the step.** `importDataFile` and `saveApiKey` run to settlement whether or not anything is listening. Their effects are whole or absent by construction: the write, the resets, the upload notice and the change signal happen together after a successful write, and none happens after a refusal or a failed write. No part of that depends on the flow being mounted.
2. **The step owns only what it shows.** Each run of the flow holds a token object; the step captures it before the first await and its continuation returns at once if the token is no longer the live one. Unmount, Skip and finish retire the token. So a late result sets no state on an unmounted component and announces nothing, and a late refusal is dropped (the slot stayed as it was, and the tab's own setup panel says so).
3. **The promise is always handled.** The step attaches its handlers when it starts the operation, and the shared functions resolve with a result for every failure they know and never reject for one, so there is no unhandled rejection after close.
4. **The tabs still learn.** The change signal is fired by the shared function, not by the step, so an import that finishes after the flow closed bumps the files epoch and every mounted tab reloads (FR-22, QA-42).
5. **A re-open during the tail.** If the user re-runs setup while an earlier import is still settling, the file step shows the stored status, and the epoch bump from the settling import refreshes it. Two imports into one slot from two runs settle in the seam's own order; the last write wins, as two quick imports in Settings do today.

The location request follows the same token (section 6.2). The marker write is the one operation Skip itself starts, and it is caught (section 1).

## 9. Entry chunk and lazy loading

| Piece | Chunk | Why |
|---|---|---|
| `lib/setup/setupLaunch.ts`, `lib/setup/setupShellCopy.ts`, `components/setup/SetupFlowHost.tsx` | Entry | The decision runs at launch, and the exit must exist before anything lazy arrives |
| `lib/dataFileImport.ts`, `lib/apiKeySave.ts` | Entry, because Settings is on it today and already pulls everything they import | No module joins the entry graph through them that Settings does not already pull |
| `SetupFlowBody`, `setupSteps.ts` (the array), every step component, `setupFlowCopy.ts`, `useSetupStatus.ts`, `setupSummary.ts` | Lazy | Most launches never show the flow |
| The Alerts step's component and copy, and `lib/alerts/alertsCopy.ts` through them | Lazy, behind the Alerts entry's own `load()`, so fetched only when that step is shown | `alertsCopy.ts` must stay off the entry graph, and a platform without Alerts never fetches it |

`setupSteps.ts` imports statically only the predicates each entry's `applies` reads and nothing a step draws; each step's component, and whatever copy it pulls, arrives through that entry's `load()`.

**How `entryChunk.test.ts` polices it.** New rows: the three entry-safe files are on the App graph; `SetupFlowBody.tsx`, `setupSteps.ts`, each step component, `setupFlowCopy.ts`, `lib/alerts/alertsCopy.ts` and `@tauri-apps/plugin-geolocation` are off it; and `components/WelcomeScreen.tsx` is gone from it. The row the first version added, that no entry-graph file contains `import.meta.glob`, is dropped with the glob (S-6): the array's imports are ordinary ones the walker already follows. The host imports only `Button`, `useFocusTrap`, `RavenGlyph` if the design draws it, and the shell copy, so no map, chart or native-plugin code joins the entry chunk (NFR-12). The existing entry-size guards stay green; the host is expected to weigh no more than the screen it replaces, and the build records the entry chunk's size before and after.

**The fallback.** While the body loads, the host shows its own frame: the brand, one line saying setup is loading, and its exit. Focus is inside the dialog on that line, not on a control.

**Skip exists even if the chunk never arrives (the maps rule).** The exit control is drawn by the host, outside the `Suspense` boundary and outside the error boundary, so it is present while the body is loading, when it has failed, and on every step. In all three it is the same control with the same meaning: close and write the marker. A failed load shows one line saying setup could not load and a **Try again** control that retries the `import()`; the exit sits beside it. Escape acts as the exit in every state. This failed state is a state for The Designer to draw.

**The closing step.** FR-19 asks for Skip on every step before the closing step, whose one control is finish. The host hides its exit only after the closing step has reported itself mounted, from an effect, so there is no frame with neither control. A step component's own lazy load that fails is caught by a boundary inside the body; the host's exit is still present there.

## 10. Full-window surface rules

**Where it sits.** A sibling of `.sr-shell` at the App root, where `WelcomeScreen` is today, `role="dialog"`, `aria-modal="true"`, with the accessible name `SETUP_DIALOG_NAME` from `setupShellCopy.ts`, at the stacking level the Welcome panel holds. It is opaque. The app beneath launches as it does now (FR-01). It is a layer in the one webview: no window and no webview is created, `src-tauri/src/lib.rs` gains one handler line and no constructor, and the SINGLE-WEBVIEW INVARIANT and its guard are untouched.

**Page-level side effects, each tied to the flow showing.** The host is mounted only while the flow shows, and it is not a tab, so mount is the showing.

| Effect | Rule |
|---|---|
| Escape | One `keydown` listener on `document`, bubble phase, added in the host's mount effect and removed in its cleanup. Search's listener runs at `window` capture and Documentation's at `document` capture, so with either open above the flow one Escape closes that layer only (FR-20). The system's own dialogs (the file picker, a permission prompt) take the key before the page sees it |
| Focus trap | `useFocusTrap(true, rootRef, { containOutsideFocus: true })`, as the Welcome screen has. The app beneath is live and not inert, which is the evidence the opt-in asks for; a layer opened later owns focus until it unmounts, and the flow then resumes. The trap's selector matches inputs, and the flow has them (the hidden file input, the key fields), so the hidden file input is kept out of the tab order by the hook's `filter` |
| One effect arms both | The host's mount effect adds the Escape listener and then moves focus inside the dialog, in one synchronous run. "Focus is inside the dialog" therefore still implies "Escape is armed", which the shared harness helper relies on (section 16) |
| Scroll | No document scroll lock, no body class, no listener. The step scrolls inside the flow's own scroller, which carries `overscroll-behavior: contain` so the hidden tab beneath does not scroll at the ends. Where an engine lacks that property the only effect is that hidden scroll |

**Focus (NFR-03).** Each step's heading has `tabIndex={-1}` and is described by the step-position text. The body moves focus to it in a layout effect when the step mounts, on open and on every change by forward or back. On close: a first run focuses the start of the main content (`#sr-main`, which already takes focus); a re-run focuses the Settings control that opened it. Neither relies on the trap's own restore.

**Layout: the top is always reachable (NFR-02, idea `5d386ebd`, fix A5).** A rule for the host and for every step, not for one screen:

- The scroller is the only scrolling box, and its main-axis alignment is the start. Neither it nor any ancestor between it and the step's column declares `justify-content: center`, `align-content: center`, `place-content: center`, or `align-items: center` along the scroll axis.
- A step shorter than the window is centered by `margin-block: auto` on the one column inside the scroller. Auto margins center when the column fits and collapse to zero when it does not, in every engine. `justify-content: safe center` is not used: it needs a Chromium above the app's floor.
- Layout is in classes, not inline styles, so the platform twins can reach it.
- The property measured: with the scroller at its start, the step heading's top edge is at or below the scroller's top edge and the heading is fully in view; and every control can be scrolled fully into view. At 320 px wide and 200% text, and at 640 by 360 px and 200% text, in both engines, in Inter and in SF (QA-54, QA-55).
- A source guard over `components/setup/**` and the `.sr-setup-*` rules rejects the four centering declarations on the scroll axis, with comments stripped.

**The exit's band.** Skip and the Documentation control sit in a band at the top of the host that does not scroll (FR-19 says "should stay in view"). The band holds controls only and may wrap. The harness measures that at 640 by 360 px and 200% text the scroller still shows the whole step heading; if it cannot, the band joins the scrolling content and Skip is reached by scrolling to the top. That choice is The Designer's to show.

**Insets (NFR-08).** The panel's padding is in `.sr-setup-panel`. `.sr-ios-app .sr-setup-panel` adds `env(safe-area-inset-*)` per side and `.sr-android-app .sr-setup-panel` is its twin reading `var(--sr-inset-X, 0px)`. The top inset lands on the band, the bottom inset on the end of the scroller's content, the side insets on both. No `env()` is written outside the `.sr-ios-app` gate, so the web version is unchanged. The Welcome panel's twins had no bottom inset; these do. `androidInsetsCss.test.ts`, `iosChrome.test.ts`, `safeAreaPerSide.test.ts` and `bottomSurfaceSideInsets.test.ts` are re-pointed or extended to the new class wherever their property applies.

**Controls.** Every button and link is the `Button`, `Link` or `OutboundLink` primitive (`tabOrderCoverage.test.ts`). Every outbound address is a fixed `https://` literal. Motion: a step change is a swap with no transition unless the design adds one inside `@media (prefers-reduced-motion: no-preference)` (NFR-07).

---

## 11. The Alerts step

Amended 2026-12-06. This section was written as a removable block. The user decided that Alerts is a step: on iPhone and iPad, optional, directly after location and before iCloud Sync (FR-40). Nothing here is removable any longer, and the removal instructions are withdrawn.

**Files (all new, all lazy):** `components/setup/steps/AlertsStep.tsx`, `lib/setup/alertsStepCopy.ts`, `lib/setup/alertsStepNeeds.ts`, and their tests. The step is the sixth entry of the array in section 3: `applies` is `alertsSupported()` and `covers` is `alerts`. It renders the optional mark (FR-73), and the closing step gets its one Alerts row from `setupSummary.ts` like every other item.

**The yes is the Settings switch.** It calls `alertsActions.setEnabled(true)`, the action the Alerts switch calls. Native code asks for the notification permission on the first on, so that is the only route by which the flow can raise the prompt (FR-42). The flow sets no place, radius, cadence or quiet hours.

**States, from the Alerts store's snapshot:** before the controller has loaded, the step says it is checking and renders no yes (the action is a no-op until then); Alerts already on renders no yes; notifications refused shows the Alerts section's own sentence from `lib/alerts/alertsCopy.ts`, and with Alerts off in that state a yes for Alerts itself is still offered (FR-43). The "what a check sends" sentence is the Alerts section's own constant, imported, not retyped (QA-32).

**What Alerts still needs (FR-81).** The eBird backup step and the keys step now come before this one, so FR-41's third point is no longer a fixed sentence: the step shows which of the three things Alerts needs are already in place.

```ts
// lib/setup/alertsStepNeeds.ts
export interface AlertsNeeds {
  ebirdKey: ItemReading        // keyReading('ebird', ...) from section 3
  ebirdBackup: ItemReading     // fileReading('ebird', ...) from section 3
  place: 'in-place' | 'not-in-place' | 'not-known'
}
export function alertsNeeds(status: SetupStatus): AlertsNeeds
```

- *The key and the backup* are the same two readings the closing step uses for the essentials, from the same hook, so the Alerts step and the closing step cannot disagree. A backup still arriving from iCloud reads as its sync words and a status that could not be read as "could not check", neither as missing (FR-39, FR-54). They are not taken from the Alerts snapshot's own `blocked` value: that names only the first missing precondition, and it cannot say "arriving" or "could not check".
- *The place* is read from the Alerts snapshot (the chosen model, the fixed place, the saved Default Location), and is `not-known` until the snapshot has loaded. The step names it as still needed only when it is definitely absent, and goes on saying that the place is set in Settings, because the flow sets none (Out of Scope). The function's rule for "a place exists" is held to native's own by a row: over snapshot fixtures, `place` is `not-in-place` exactly where native reports `no-place` as the first thing missing with a key and a backup present. The Swift rule behind `no-place` was not read at this stage; The Engineer reads it before writing the function, and it is flagged.
- *With all three in place* the step says Alerts will begin checking once it is on. What the step does is unchanged: FR-42 and FR-43 stand, and QA-32 to QA-34 pass as written.

The reading is three states over values the hook already holds. It scans no file text and makes no request.

**No native change.** No command, capability or plist key. `lib/alerts/**` is not edited.

## 12. The API keys step

Amended 2026-12-06. This section was written as a removable block. The user decided that the keys are a step, the fourth, directly after the Macaulay Library export and before location (FR-55), and that the eBird key is one of the two things the app needs. Nothing here is removable any longer; the seam fix and the shared save ship unconditionally. Amended again at the sign-off: the keys are two steps, the fourth and the fifth (Open Question 7 is closed), and this section is brought in line. Its heading keeps its number and its name.

**Files (new; amended at the sign-off, S-32):** `components/setup/steps/ApiKeyStep.tsx`, one component that takes a key slot; `components/setup/steps/EbirdKeyStep.tsx` and `components/setup/steps/OpenWeatherKeyStep.tsx`, the lazy targets of the two entries, each rendering it for its slot; `lib/setup/apiKeysStepCopy.ts`, keyed by slot; `lib/apiKeySave.ts`; and their tests. The two steps are the fourth and fifth entries of the array in section 3 and cover `ebird-key` and `openweather-key`, one each. One component and not two copies, so the field, the save, the saved line, the forward control's labels, the iCloud line and the detour's action cannot differ between the keys except in the words the copy module gives each.

**Two keys, two weights (FR-76, amended at the sign-off).** The two weights are now two steps. The eBird API key step comes first and carries Needed in its head row. The OpenWeather API key step follows it directly, carries Optional, and is presented as an extra for weather lookups. Each mark comes from `isEssential` over the step's one item, so the weights cannot be swapped by a copy edit. The order and the two marks are the contract (QA-78); the words are the design spec's.

**The OpenWeather sentence (FR-77, amended in the follow-up of 2026-12-06 to name the figure).** It is on the OpenWeather API key step, as the card's item on the daily call limit. One exported constant in `lib/setup/apiKeysStepCopy.ts` holds the one sentence saying that the daily call limit can be set to 1,000, the free allowance, in the OpenWeather account's Billing plans, so that the user is never charged. The sentence earns its place because a new subscription does not start there: by OpenWeather's FAQ, as the PRD records it checked on 2026-12-06, the limit defaults to 2,000 a day, above the free allowance, so a user who sets nothing can be charged. That reading was not repeated at this stage. The sentence carries no steps, and it is true as worded only because it names the figure to set: a limit avoids charges when it is no higher than the free allowance.

The figure is a third party's and can change, so it is typed once: one exported constant, `OPENWEATHER_FREE_DAILY_CALLS`, formatted into the sentence. Help's OpenWeather API key passage already gives the free allowance as 1,000 calls per day and says a usage cap can be set; its clause is rewritten in the same change to name the limit to set, with the same figure and the same place (Billing plans), without a stop, since Help is not held copy. The two are held together by one guard and not by retyping (QA-79): the step renders the sentence; the sentence is one sentence with no list; the sentence and Help's limit sentence each contain the phrase the copy module exports, which names the place, and the figure as the constant formats it, each compared to the constant and never to a number typed in the test; and Help's half is read from the tracked file between the passage's own heading and the next. Removing either sentence, or changing the figure in one place only, turns it red. If the 2,000 default is ever written into the flow or Help, it is a second constant under the same guard.

**The shared save (FR-58):**

```ts
// lib/apiKeySave.ts
export const KEY_NOT_SAVED_MESSAGE = 'Could not save key. Please try again.'
export type ApiKeySaveResult = { kind: 'saved' } | { kind: 'empty' } | { kind: 'not-saved'; line: string }
export async function saveApiKey(slot: KeySlot, rawInput: string): Promise<ApiKeySaveResult>
```

Inside, in Settings' order: trim; an empty result returns `empty` with no write and no clear; the origin from the iCloud store's snapshot where `showICloudSync()` holds and the device id exists; `storage.setApiKey(slot, trimmed, origin)`, a rejection being `not-saved`; for the eBird key `clearNetworkCache()` and `invalidateHotspotSet()`; `icloudActions.keySaved(slot)` when key sync is on; `notifyKeysChanged()` once. Settings' `handleSaveKey` becomes a caller that maps the result onto its row; its delete path stays where it is. `importSingleSource.test.ts` gains the row that `.setApiKey(` has no call site outside this module and the seam, and a parity table drives the same input through both callers.

On a first run of the flow the keys step comes before iCloud Sync, so sync is off when a key is saved there: no origin is passed and `keySaved` is not called, exactly as a save in Settings with sync off. The save still stamps the key's change time, and what that means once Sync API keys is turned on a few steps later is in section 6.6.

**The seam fix (S-13).** `WebStorage.setApiKey` throws on a non-OK answer. Without it a refused save on the web version reports success in both callers. It makes no new request and changes no successful save. Settings on the web version starts showing its existing failure line for a refused save, which is the truth; a row on each transport pins it.

**The key is never shown (FR-60).** `useSetupStatus` turns each key read into a boolean at the read. The step's field is uncontrolled by any stored value, the typed text is cleared from state after a save, and no line, announcement, error or log carries it. A row saves a sentinel and searches the rendered text, every attribute, every live-region message and the console spy for it. The same holds for a key that arrives from iCloud after a yes to Sync API keys: it reaches the step as "saved" and nothing else (QA-81). Checks of a real key confirm presence or length only.

**Forward saves, passes, or continues (FR-59, FR-75; amended at the sign-off and from the design spec).** Each key step has one field and one forward control. With text in the field the control awaits `saveApiKey` for the step's slot, and stays on the step with the failure line if it returns `not-saved`. This and the detour's action on the same step, which makes the same save through the same function (below), are the two places a control that moves on waits on an operation; Skip and Back never do. With the field empty it saves nothing, clears nothing and moves on. Its label and its register follow two facts, the field and whether that key is saved on this device, and one function gives them, so the table is a test's:

| Key saved on this device | Field | Label | Register | What a press does |
|---|---|---|---|---|
| No | Empty | Not now | Secondary | Moves on. Nothing is written |
| Either | Holds text | Save and continue | Primary | Saves, then moves on. Stays with the failure line if the save fails |
| Yes | Empty | Continue | Primary | Moves on. Nothing is written and nothing is cleared |

The third row is the design spec's change: a step whose key is already saved, with nothing typed, has nothing left to decline, so it goes forward with a primary Continue and no longer with "Not now". "Saved" is the boolean `useSetupStatus` holds, which is true for a key in place before the run, saved in it, or arrived from iCloud, so the label changes with no remount when a key lands. Whitespace alone counts as empty, as it does in `saveApiKey`. The control is never disabled in any row, the eBird API key step with no key saved included (FR-75), and it opens no confirmation and no warning.

**The iCloud line and the detour's action (FR-83, FR-82; added in the follow-up of 2026-12-06).** The two have different conditions on each key step. The line shows while `keyLineShown(slot, status)` is true (section 3, amended at the sign-off): iCloud available, Sync API keys off, iCloud Sync on or not, and that step's key not saved on this device. It is the short line the file steps carry, in its own words: Sync API keys, offered with iCloud Sync later in setup, brings the keys from another of the user's devices that shares them, so the step can be passed. It is absent in each unavailable state, while the app is still finding out, and wherever the iCloud Sync step is absent; once Sync API keys is on it is gone and each key shows its reading from section 3 in its place. The action shows while `detourActionShown` is true for the step: its line shows, and iCloud Sync is off. So with iCloud Sync already on and Sync API keys off the step shows the line and no action. The consequence flagged here in the follow-up is settled at the sign-off: the iCloud Sync step is passed over only when nothing on it is left unanswered, and where it will be passed over the line drops "later in setup" (section 3), so the line never points at a step the user will not meet.

Pressed, the action treats typed text as the forward control does (FR-59): one function in the shared component, `saveTypedKey()`, awaits `saveApiKey` for the step's field if it holds text, and both controls call it and move only when it reports no failure. A failed save keeps the user on the step with the failure line, the typed text still in the field, and no detour begins. With the field empty the action writes nothing and moves.

**No Sync API keys here (FR-80).** The step renders no key-sync control in any state, with iCloud Sync off or already on, and imports neither enable action. A source row holds `icloudActions.enableKeys` to the iCloud Sync step alone (QA-83). The line of FR-83 is text and the action of FR-82 is navigation plus the save forward would make; neither is a key-sync control, and neither file names an enable action.

## 13. The Settings re-run control

A new last element of the Settings page, rendered after `AcknowledgmentsSection` on every platform (FR-61; decided at the sign-off: it is the last thing on the page, below Acknowledgments, and Open Question 3 is closed). The design spec draws it as a section of its own, Setup, in the page's existing pattern: a section head, and one card holding one sentence and the control. The sentence names the permissions and opt-ins only where a step that asks exists, read from the same predicates the step list reads, so the web version on plain HTTP names the files and the keys alone. The control is one `Button` with a fixed id, whose accessible name contains its visible label, calling `onRunSetup`. App sets the mode to `'rerun'`, which opens the same host from the first step with the step list `stepsFor()` gives (FR-62). On close App leaves the active tab as Settings and focuses the control (FR-63).

Effects on existing tests: `settingsSectionOrder.test.tsx` and `SettingsAcknowledgments.test.tsx` pin Acknowledgments as the last thing and are amended on purpose; `settingsAlertsOff.test.tsx` compares Settings against captured markup, and `settingsOffIos.fixture.json` is re-captured with `Date` pinned as `.claude/rules/testing.md` requires. If Search lists Settings' sections from a roster, whether the new control joins it is The Designer's call, written down either way.

---

## 14. Security declaration

**Scans and loops.** This build adds **no scan over user-file text and no loop driven by a number read from a user file.** The flow shows a file's name, date and origin as text and reads no file content of its own. The import path it calls relies on these existing modules, whose gate status in `.claude/rules/security.md` was read file by file:

| Module | What it does with user-file text | In `security.md`'s gate today |
|---|---|---|
| `lib/uploadGuard.ts` | The three refusals; a byte-length walk over the content with an early exit | Yes |
| `lib/detectExportType.ts` | Classifies from the header line | **No**: `CLAUDE.md`'s import-registry rule names it, and no glob in `security.md` matches it |
| `lib/firstLine.ts` | The bounded header read | **No**, the same |
| `lib/dataFileImport.ts` (new) | Holds the call chain; scans nothing itself | Added by this build (section 15) |
| `lib/storage.ts` | The write | Yes |

The two "No" rows are a gap that predates this build: the declaration relies on them, so the build adds both globs (the rule that a gate is checked on the module that holds the scan, file by file). No clamp is added, so no clamp cost is owed.

**Re-read for the amendment (2026-12-06): still none.** Each thing the new direction adds was checked against the trigger (any scan over user-file text, any loop driven by a number read from one), not against a list of file names:

| Addition | What it reads | A scan or such a loop |
|---|---|---|
| The step array and `stepsFor()` (section 3) | Nine literal entries and their predicates | No |
| `fileReading`, `keyReading`, `essentialsStatement` (section 3) | Whether a file is stored, two booleans, and the iCloud store's state words. A file's name is passed through to be shown and is never searched, split or compared | No |
| `alertsNeeds` (section 11) | The same readings, and three fields of the Alerts snapshot | No |
| The file steps' iCloud line (section 7) | Two store fields and a predicate | No |
| The OpenWeather sentence and its guard (section 12) | A constant; the guard reads a tracked Help passage at test time, which is the repository's own text | No |
| The Windows location step (sections 6.2, 6.5) | The settlement of a native call; the result is not bound | No |
| `icloudSyncOfferable`, `keySyncOfferable`, the iCloud lines and the detour (sections 3, 7, 12; the follow-up) | Two predicates over three store fields; an index and a boolean | No |
| The sign-off's additions to them: `fileLineShown`, `keyLineShown`, `detourActionShown`, `passOverICloudStep`, `detourLabels`, `locationReading` (section 3) | Readings already held, three in-memory members, and step numbers. No file name and no file text | No |
| Location on Android (section 23) | One constant, and a position object that the setup step never binds and the location controls use as they do on every platform | No. A position is not user-file text, and nothing loops on a number read from one |
| The run's two sets and the two conditional sentences (section 6.4; the follow-up) | Slot names (`ebird`, `ml`; `ebird`, `openweather`), fixed literals. No file name, no file text and no key value enters them | No |
| The OpenWeather figure (section 12; the follow-up) | One numeric constant of the build's own | No |

So the table above and the globs of section 15 stand as they are. If The Designer or a later round adds a read over a file's text (comparing two exports to say which is fuller, for instance, which section 6.6 rules out of scope), it is declared here in the same change, with its linearity argument, before the security review.

**Reach (NFR-11, amended at the sign-off).** No entitlement, CSP host, `http:allow-fetch` entry or capability entry is added, and no operating-system permission but one pair: the Android manifest gains `ACCESS_COARSE_LOCATION` and `ACCESS_FINE_LOCATION`, by the user's decision, NFR-11's one exception (FR-87). Section 23.1 says why nothing else is needed. `capabilities/ios.json` already grants the two geolocation commands the iPhone step uses. The one new native command is section 6.3's: no argument, four fixed return words, no coordinate, no file read, Mac only. The Windows step adds no command, no crate feature and no line of Rust: it is a second caller of `get_location` (section 6.5). `tauriCsp.test.ts`, `tauriHttpScope.test.ts` and `singleWebviewInvariant.test.ts` stay green untouched; `androidProjectPins.test.ts` stays green by moving with the flip commit, its logic unchanged (section 23.1); `androidReachableCalls.test.ts` gains the one command with its caller and the one new call site of `get_location`, each with its Android reading.

**Nothing in iCloud is read before the yes, by decision (the follow-up of 2026-12-06).** With sync off the flow, like the app today, resolves the container for the availability probe and reads nothing inside it. The file steps' and the keys step's line, the detour's action, and the iCloud Sync step's two conditional sentences are all drawn from this device's own state: the store's availability and switch, and what was done by hand in this run. Options B and C of section 6.6, which would have read the container first, are declined, so no policy sentence is owed for a read and none is drafted.

**Requests, in the durable form (NFR-09).** The flow adds no third-party request, no new endpoint or host, and no request moved between components. On the web version the marker read and write, a file import and a key save are requests to the user's own server through the `storage` seam, the same endpoints Settings calls. The lazy chunks are requests to that same server. The browser's own location lookup after a yes is the browser's, exactly as after "Use my location", and on Windows whatever the system does to answer the request is the system's, exactly as after a Windows location button. On the Mac, Windows, iPhone and iPad a yes makes the system calls the matching Settings control or location control makes and no other. Links to eBird, the Macaulay Library and OpenWeather open as links do today; the app requests nothing from them.

**Location on Android, declared (added at the sign-off).** What the flip adds to the app's reach, line by line, so that the security review can check each against the tree:

1. *Permissions.* Exactly two, coarse and fine, both foreground. Fine is declared because the location controls ask with high accuracy, and because wry's client asks Android for both and Android refuses a permission the manifest does not declare. No background location, and no storage, media, camera or notification permission. `androidProjectPins.test.ts` holds the set to the constant in both directions (QA-96), and the release APK's own list is read (QA-97).
2. *Requests, in the durable form.* SnowRaven's own code makes no third-party request to find a position, adds no endpoint or host, and moves no request between components. The position is found by the Android System WebView, a system component that runs inside the app's process. Requests such a component makes from the app's process count as the app's for this declaration, as the rule has said since 1.0.53, so they are not argued away: they are measured (section 23.4), and the policy says who makes them (P8).
3. *Who can ask.* Once Android has granted the app, wry answers the WebView's permission question for whichever origin asks. Only the app's own origin is ever loaded in the one webview: the Android app mounts no third-party frame (`allowInlineMediaFrame()`, the media-embeds rule of 1.0.53) and opens outside links in the browser. That rule now carries a second weight, because a third-party frame on Android would inherit the app's location grant as well as the IPC bridge. The Engineer adds that sentence to `media-embeds.md` and to `security.md` in the flip commit, and the security review reads the frame rule against it.
4. *What is kept.* Nothing, by the setup step (FR-33). The location controls keep what they keep on every platform: a position in memory to center the map or to measure from, and a saved Default Location only when the user saves one, which is then in the settings document and in Android's own backup like coordinates typed by hand. No log line and no error message carries a coordinate.
5. *No path asks without a press.* Section 23.2 traces every caller. The Map Explorer's link landing, the Alerts controller and the widgets are not reachable on Android, before the flip or after it.
6. *Nothing native, nothing linked.* No Kotlin, no command, no plugin, and no Gradle or Cargo dependency (FR-86). `androidReachableCalls.test.ts` shows the Android arm reaching no native call, the Gradle dependency tree is read from the release build (QA-95), and the existing row that plants a Play services coordinate still goes red (QA-94).

**Nothing reported (NFR-10).** The marker is the only thing the flow saves about itself, and it holds one boolean.

**Secrets.** Section 12's rule: a key's value appears in no state beyond the field being typed, and in no output.

**Content in the DOM.** File names and device names render as escaped text through React; no `dangerouslySetInnerHTML`; ids are positional.

**A boundary, unchanged.** FR-24 is a property of the flow. A widget link applied by the app beneath the flow is the user's own tap and behaves as it does beneath the Welcome screen today. Whether an unconfigured install can produce such a link was not established here; the Engineer adds a row that opening and walking the flow with no link pending raises no location call (QA-21), and the security review reads the link path once for the with-link case.

## 15. Rule files: `paths` to extend, file by file

| File added, moved or twinned | Rule file and glob to add | Why |
|---|---|---|
| `frontend/src/lib/dataFileImport.ts` | `security.md`; `testing.md` already covers its tests | It holds the `uploadGuard` call chain and the file write. Canonical implementation moved out of `Settings.tsx`, so the rule that names it must gate its new home |
| `frontend/src/lib/apiKeySave.ts` | `security.md` | It handles a secret and the key write |
| `frontend/src/lib/detectExportType.ts`, `frontend/src/lib/firstLine.ts` | `security.md` | Existing scan modules the declaration relies on, matched by no glob today |
| `frontend/src/lib/location.ts` | `security.md` | It now holds a permission request and the discard rule. It is in no rule's gate today |
| `frontend/src/lib/androidLocation.ts` (added at the sign-off) | `security.md` | It holds the one constant that turns a permission-bearing feature on, and it is in no rule's gate today. The manifest, `androidProjectPins.test.ts` and `androidReachableCalls.test.ts`, which move with it, are inside that gate already |
| `frontend/src/lib/platformGates.ts` | `ui.md`, and `security.md` (the second added at the sign-off) | New step predicates. It is in no rule's gate today. Since the flip, `showLocationControls()` decides whether the Android app ever asks for a permission |
| `frontend/src/lib/setup/**` | `ui.md` (copy modules, the step array) and `security.md` (`setupLaunch.ts`, the status reads and readings) | Copy modules join `ui.md` as the other copy modules do |
| `frontend/src/components/setup/**` | `ui.md` already covers `components/**`; add to `security.md` | The flow renders hrefs and user-file names and calls permission actions; a component's `ui.md` gate does not discharge the security one |
| `src-tauri/src/location.rs` | Already under `security.md`'s `src-tauri/src/*.rs` | No edit |
| `website/tools/verify/verify-setup-flow.mjs`, `dismissWelcome.mjs` | Already under `testing.md` and `docs-and-website.md` | No edit |
| `pipeline/first-run-setup-flow/held/**` | Already under `docs-and-website.md` | No edit |
| `frontend/src/lib/setup/setupDetour.ts` (added at the sign-off) | Covered by the `lib/setup/**` globs above | No edit beyond them |
| `frontend/src/lib/androidPolicyPublishedClaims.test.ts`, `fastlane/metadata/android/en-US/images/**` | Already under `docs-and-website.md` | No edit |
| `pipeline/first-run-setup-flow/measurements/android-location/**` | None | A run record that no rule reads. Its scripts follow android-release's method and run against the emulator only |
| `frontend/src/lib/*PublishedClaims.test.ts` (new claims guard, section 17) | Already under `docs-and-website.md` | No edit |

Each rule file's text that names `WelcomeScreen` as the example of a contained takeover (`ui.md` on the focus trap and Escape order) is rewritten to name the flow's host in the same change. No rule is weakened.

Added at the sign-off: no rule file says today that the Android app has no location (each was read on 2026-12-06), so none has a sentence to correct. Two gain one sentence each in the flip commit, `media-embeds.md` and `security.md`, on what a third-party frame on Android would inherit (section 14).

## 16. The real-engine harness

**The flow's own harness (NFR-14):** `website/tools/verify/verify-setup-flow.mjs`, beside the others, run in Chromium and WebKit against the built app through `serveDist.mjs`. It reads tracked files only, and its two demo files are generated from the synthetic demo dataset. It answers every backend path inside the browser (the keys route, the file-status route, the settings routes, the file write) and every eBird-backed path it is not measuring, and counts the latter before any loop over configurations. It joins `ORDER` and a shard in `run.mjs` with a budget about four times its measured time; `verifyGateShards.test.ts` holds the roster, and `.github/workflows/pipeline.yml` changes only if a shard is added.

**Its legs:** QA-27, QA-49, QA-54, QA-55, QA-56, QA-58, QA-59, QA-61, QA-62, QA-69 (section 20.3). Each leg that synthesizes input (a real Tab, a real Escape, a scroll, a geolocation answer) sends it first to a control of the harness's own, so a leg that passes because the input never arrived is caught. The amended PRD adds no real-engine row (QA-74 to QA-88 are vitest, review and device rows), so the set of legs is the same; what each one walks and measures is not.

**The walk follows the new order (amended 2026-12-06).** Every leg that moves through the flow goes welcome, eBird backup, Macaulay Library export, the eBird API key, the OpenWeather API key, then whichever of location, Alerts and iCloud Sync the configuration has, then closing, and each leg asserts the step it expects by its heading before acting on it, so a harness written for the old order fails loudly instead of acting on the wrong step. The harness does not hold the order as a list of its own to drift: it reads each step's heading from the page and checks neighbors, and the vitest row QA-74 is what pins the order itself.

**Configurations, and how an app-only step is drawn in a browser.** The harness serves the built web bundle, where the location step is present (a secure context) and Alerts and iCloud Sync are not. The PRD's [E] rows draw the app-only steps "by forcing their predicates". In a built bundle there is no test seam to force, and none is added to the shipped code. The harness instead installs, before the page's first script, a scripted stand-in for the app's native layer: it answers the platform probe `lib/platform.ts` reads and each native command the flow's steps call (the iCloud status, the two location commands, the Alerts snapshot) from a fixed table of made-up values, and counts every call. Four scripted configurations are walked besides the plain web one:

| Configuration | Engine | Steps it adds to the walk | Why this engine |
|---|---|---|---|
| Mac app | WebKit | Location, iCloud Sync | The Mac app is WebKit |
| iPhone app, with the iOS app class and insets | WebKit | Location, Alerts, iCloud Sync | The iPhone app is WebKit |
| Windows app | Chromium | Location | WebView2 is Chromium's family |
| Android app, with the Android app class and inset variables (amended at the sign-off) | Chromium | Location, once the flip commit has landed; none before it | The Android WebView is Chromium |

Stated limit: this is the shipped frontend against a scripted native layer. It measures what the page draws, where focus goes and what the page calls. It says nothing about what macOS, iOS, Windows or Android does when really asked, which is what the [D] rows and section 6.5's list are for.

**The Android configuration and the flip (added at the sign-off).** A built bundle carries the branch constant compiled in, and no seam forces it. So the harness does not type the Android configuration's expected steps. It reads `ANDROID_LOCATION_BRANCH` from the tracked `frontend/src/lib/androidLocation.ts`, as `androidProjectPins.test.ts` reads the manifest, and expects the location step exactly when the value is `'A'`. That keeps every harness file out of the flip commit, and the value itself is pinned by vitest (QA-92). In the scripted Android configuration a yes is answered by the browser's own geolocation: under a granted context with a fixed made-up point, under a refused context, and under a context that never answers, each first against a control page under the same context.

The legs that measure the Android location step (QA-54, QA-55, QA-56, QA-58, QA-59, QA-61 and QA-62 in that configuration: before the yes, waiting, allowed, refused with the Android sentence, which is the longest refusal sentence in the flow, and the failed-request state) can run on `main` only from the flip commit on, late in the build. That is the exposure the slow-frames rule was written for. So QA rehearses those legs in the scratch copy with the held group applied (section 23.3), at `SR_VERIFY_SLOW_MS=300`, in Inter and in SF, before the user is asked for the yes. The stated limit holds here too: this is Chromium on the developer Mac against a scripted native layer, not the Android System WebView, which is what QA-99 is for.

**What the changed steps add to the measured legs.**

- QA-54 and QA-55 (320 px and 200% text; 640 by 360 px and 200% text) measure every step in every configuration that has it, in both engines for the steps the web configuration has and at least in the shipping engine for the scripted ones. The tallest step is still the iCloud Sync step with both notes showing. The states added by the amendment are measured in their longest form, because each adds text to a step: the welcome list with every item and its mark; each file step with the iCloud line showing, and again with a sync state in its place; each key step with its mark, the OpenWeather one with its sentence; the Windows location step before the yes, waiting, allowed, and refused with its Settings-path sentence; the Alerts step with all three things still needed; and the closing step with both essentials missing and one row in each of the five states. The needed and optional marks are measured not to wrap over or clip against the text they sit beside.
- QA-56 (focus) follows the new order forward and back, including Back from the iCloud Sync step to a file step whose file has arrived.
- QA-58 (announcements) adds the result of a yes on the Windows configuration's location step.
- QA-59 (keyboard and touch) reaches each key step's field and the passing control on the two steps that hold an essential, with nothing stored.
- QA-27 and QA-62 are unchanged in what they assert; QA-62's walk now imports both demo files and saves two made-up keys before it answers yes on location, which is the order a user meets them in, and the scripted Windows configuration adds the assertion that the location command is called zero times before the yes and once after it.
- QA-49 is no longer conditional on a removable block.

**The follow-up's three new rows (QA-89, QA-90, QA-91) add no leg of their own; they widen four.** Their logic is vitest's (section 20.1). What only a real engine can show about them joins the existing legs, in the scripted Mac and iPhone configurations with iCloud available and sync off, since the plain web configuration has neither the line nor the detour's action:

- QA-54 and QA-55 measure the file steps and the keys step with the iCloud line and the detour's action both showing, and the iCloud Sync step in its tallest form: the note in full, the file's sentence before the iCloud Sync yes and the key's sentence with the Sync API keys offer.
- QA-56 adds the detour as a third kind of step change beside forward and back, from each of the four steps: after the action the focused element is the iCloud Sync step's heading; after not now there, after forward following a yes, and after Back, it is the heading of the step the action was pressed on; and after an answered detour, forward from the step before the iCloud Sync step lands on the closing step's heading.
- QA-59 reaches the detour's action with Tab in both engines and measures it at 44 by 44 px at phone width.
- One row holds the stand-in's availability at unknown until the eBird backup step has drawn, then settles it as available, and asserts the line and the action appear on the step showing with its heading node unchanged (QA-80's "no remount", in an engine).
- QA-62's request log is taken over a walk that uses the detour once: the action itself produces no request.

**All of them are new real-engine checks,** so before the build leaves QA each is rehearsed with `SR_VERIFY_SLOW_MS=300` in both engines, and every text or overflow measurement is taken in Inter (through `SR_VERIFY_FACE_DIR`) and in SF, naming its face. A leg that waits on an arrival (a file landing after the yes) waits for the exact text the next assertion reads, never for a delay, and the scripted native layer answers on a controlled clock where the step under test shows a waiting state.

**The existing harnesses.** Each one that meets a cold start finds the Welcome dialog by its accessible name and calls `dismissWelcome`, which presses Escape once focus is inside the dialog. The host keeps both halves of that contract (section 10), so the helper's logic does not change. What changes: the name. `dismissWelcome.mjs` exports the cold-start dialog's name once and a locator built from it; each caller uses that locator and no longer spells the name; the helper's header is rewritten for the host. A vitest row reads the tracked helper and asserts its name equals `SETUP_DIALOG_NAME`, the two declarations compared to each other.

**The user's yes.** Everything under `website/` is published, tooling included, so the new harness, the helper edit, the callers' locator edits and the `run.mjs` edit need the user's yes as tooling (not copy), as the last run's harness edit did. They cannot trail the retirement of the Welcome screen without turning the gate red, so that yes was to be asked at the design review with the other questions, and the retirement commit does not land before it. This stage has no record of whether it was given on 2026-12-06, so it is carried as still open in section 21 and in this amendment's flags. Until then the files are prepared under `pipeline/first-run-setup-flow/held/verify/`.

## 17. Docs and published surfaces

**Written in the build, without a stop:**

- `docs/HELP.md`: Getting Started describes the flow in place of the welcome screen; the Settings walkthrough gains an entry for the re-run control where Settings draws it; the sentence calling Acknowledgments the last section is made true of the shipped order; any Help sentence that names Settings as the only place to turn on iCloud Sync, Alerts or location is swept at paragraph scope. `helpToc.test.ts` keeps the index in step. Amended 2026-12-06 (FR-66): where Getting Started describes the flow it gives the steps in the flow's order (eBird backup, Macaulay Library export, the eBird API key, the OpenWeather API key, location, Alerts on iPhone and iPad, iCloud Sync) and names the eBird backup and the eBird API key, and nothing else, as needed; it says Windows has the location step and, until the flip commit, in the words Help already uses for Android, that the Android app has none (the flip commit replaces that clause, P9 below); and its OpenWeather sentence about a limit in the account agrees with the flow's, held by the guard of section 12 (QA-79). Help's iCloud Sync section already says that the most recently uploaded copy wins whole and that nothing is merged; with the file steps now ahead of the iCloud step, one sentence is added to that section saying what section 6.6 found: "uploaded" there means imported on a device, so a file imported by hand is the newest copy from then on. It was proposed here beyond FR-66 and accepted in the follow-up of 2026-12-06 as part of the build's Help edits, with no hold. The OpenWeather passage's limit sentence names the same figure and the same place as the flow's: the daily call limit set to 1,000, the free allowance, in Billing plans (FR-77 and FR-66 as amended, section 12). Added at the sign-off: the design spec gives proposed wording for these Help edits, under "Help sentences the build owes", and that wording is the starting text. Two of its sentences name Android's location and are true only after the flip, so they are not written in this step: its Settings entry's sentence that the location step asks again each time names Windows alone until the flip commit adds Android, and its Android passages land with the flip (P9).
- `ACCESSIBILITY.md`: the sentence about Documentation opened from the Welcome screen is replaced by one true of the flow, and the flow's focus behavior is stated (NFR-03). `statementsPublishedClaims.test.ts` gains a row per sentence added or replaced, each failing when the sentence is deleted and when the code it describes changes (FR-67).
- In-app text. No em dash anywhere (NFR-13); "this device" in the apps and "this server" on the web version, from the existing words in `icloudCopy.ts`.

**Held proposals.** One patch per surface under `pipeline/first-run-setup-flow/held/`, each carrying the guard for its own text (a `*PublishedClaims.test.ts` row that names this release, not "the current version"), shown rendered with the exact before and after, applied only on the user's explicit yes. The wording below is a candidate, not copy. Amended at the sign-off: the policy is prepared as one patch per passage (P1, P2, P3, P4, P8), each with its own guard row, and one for the date line that is applied whenever any of them is, so that the user can approve one passage and send another back. P8, P9 and the flip are one group, applied whole or not at all (section 23.3).

| # | File | Passage | Why |
|---|---|---|---|
| P1 | `PRIVACY_POLICY.md` and `website/privacy.html`, kept identical | "Your Location", first paragraph, which lists the controls that ask for location | Setup becomes a moment the app asks, on every platform that has the location step: the Mac, Windows, iPhone, iPad, and Android apps, and the web version in a secure context. Candidate (amended 2026-12-06 to name Windows, and at the sign-off to name Android): one sentence saying setup can ask too, that a yes there asks for the permission only, and that on the Mac, Windows, and Android apps and in a browser the request is the one the location buttons make, so the system finds a position once, which SnowRaven does not save, show or send. The last clause is owed because the paragraph says coordinates "set the map's center" and are used, which is not what setup does. It is not owed for iPhone and iPad, where setup's yes asks for the permission and reads no position (section 6.2). Amended at the sign-off: the sentence names Android beside the Mac and Windows, because on Android too a yes is the location buttons' request, and a position is found once and discarded (section 6.7). For that reason P1 is applied in the flip commit or after it, and never before (section 23.3) |
| P2 | The same two files | "Your Location", the iPhone and iPad paragraph: "the first time SnowRaven asks for your location (for example when you tap ...)" | The first time may now be setup's yes, which comes sixth in the flow, after the two files and the two keys (it read fifth before the keys became two steps). Candidate: add setup's location step to the examples in that parenthesis. Unchanged by the amendment |
| P3 | The same two files | The same paragraph: "If you turn on Alerts in Settings (off until you do)" | Owed, no longer conditional (FR-44, amended 2026-12-06): Alerts is a step on iPhone and iPad, directly after location. Candidate: "in Settings or in setup". "Off until you do" stays true: the step turns nothing on without a yes |
| P4 | The same two files | "iCloud Sync": "This is off until you turn it on in Settings" | **A finding beyond FR-64.** The flow can turn it on, in its last step before closing. Candidate: "in Settings or in setup". The Sync API keys sentence ("A second switch in the same section, off by default and available only while iCloud Sync is on") stays true as written, because the flow offers Sync API keys only inside the iCloud Sync step and only once sync is on (FR-80), and it is the same switch; the turning-off sentence stays true as written. The section's opening already names the Mac, iPhone, and iPad apps and nothing about Windows or Android changes here |
| P5 | `appstore/REVIEW_NOTES.md` | "STEP 1: IMPORT THE DEMO DATA", item 2, which sends the reviewer to Settings | A fresh install opens on the flow. Candidate: say the app opens on setup, and that the two files can be imported on its file steps or, after Skip, in Settings under Default Files as written |
| P6 | The App Store What's New | The release's entry | One short sentence giving the gist |
| P7 | The three F-Droid changelog files for the release (section 18) | Whole files, the same text as P6 | They must exist at the tag |
| P8 (added at the sign-off) | `PRIVACY_POLICY.md` and `website/privacy.html`, kept identical | "Your Location", the Android paragraph, whole. Today it says that on Android SnowRaven never asks for location and requests no location permission, that the Android app has none of the location controls, and that Plan with no place chosen leaves the place empty | It stops being true at the flip and is replaced (FR-90). **Candidate, in the policy's voice and about SnowRaven's own behavior only:** "On Android, the first time you use a location control, press "Plan" with no place chosen, or say yes to location in setup, Android shows its own location permission prompt, and you answer there. On recent versions of Android that prompt also lets you choose approximate location, or allow it only this time. SnowRaven asks for your location only while you are using the app, and requests no background location permission. Your position is found by the Android System WebView, the system component that draws the app's screens; SnowRaven adds no location library of its own and no Google Play services. You can change your answer at any time in Settings → Apps → SnowRaven → Permissions → Location." The second sentence is worded for every Android version the app installs on (section 6.7). The fourth says what the code does and what FR-89's record must bear out; if the record does not bear it out, it is redrafted from the record before the user sees it. Nothing in it names a provider or says what Android or a provider does afterward. **Guard, in the same patch:** the row of `androidPolicyPublishedClaims.test.ts` that holds "requests no location permission" to a manifest with no location permission is replaced by one that holds "requests no background location permission", in both files, to a manifest whose location permissions are exactly the two and include no background one. It fails when the sentence is deleted, when either file's paragraph differs from the other's, and when the manifest loses either permission or gains a background one. The clause about Google Play services is held to the rows that already read the app module's build file |
| P9 (added at the sign-off) | `docs/HELP.md`. Not held copy; it lands in the flip commit, and is shown to the user beside P8 so that the two are approved as one statement (the brief's Decision 14) | The Android location passages, each swept at paragraph scope (FR-93). The design spec proposes the edits; three passages it does not list are added here from the file | (1) The platform paragraph near the top: drop the clause that there are no location controls; what Android lacks becomes inline Macaulay Library players, iCloud Sync, the home-screen widget and Alerts. (2) Weather, Current: drop "Not on Android: the button is not there, so use Plan with a place you choose." (3) Weather, Plan: drop "On Android it does not ask, and the place starts empty." (added here). (4) Map Explorer, the button row: drop "on Android the row has two, with no location button" (added here). (5) "Centering on where you are": drop the parenthesis about Android. (6) The paragraph on restoring location: name Android among the apps, add "Settings → Apps → SnowRaven → Permissions → Location on Android", and drop the closing sentence about moving the map on Android by search or Default Location. (7) Nearby Lifers and Targets: drop "(not on Android)". (8) Settings, Default Location: drop "not on Android, where the button is not there" (added here). (9) The Settings entry for setup: "On Windows and Android the location step asks again each time". (10) One sentence where the permission is described, worded for every Android version: "On Android, Android asks in its own prompt the first time. On recent versions of Android the prompt also lets you choose approximate location, or allow it only this time." The spec's own sentence lists those choices as what the prompt offers, which is true on Android 12 and later only (section 6.7). (11) If QA-99 shows it: one sentence on what approximate location gives, and that Android may offer to change to precise at a later press. **Guard, in the same patch (QA-105):** a row that reads the committed constant and, with it at `'A'`, finds none of "no location controls", "not on Android" and "does not ask" inside the location passages, each passage read between its own heading and the next, and finds Android's path in the restoring sentence |
| P10 (added at the sign-off) | `fastlane/metadata/android/en-US/images/phoneScreenshots/1.png` and `tenInchScreenshots/1.png` | Both are the Map Explorer's My Sightings view. Its row of round buttons at the bottom right is drawn without a location button today (all twelve frames were opened again at this stage; the other ten draw no location control) | Each is retaken from the release build on the emulator, from the synthetic demo dataset (section 23.5), and shown beside the published one with every difference named. A retake replaces a frame and adds none, and both are in the tagged commit (FR-92) |
| P11 (added at the sign-off; conditional, and not drafted) | The policy's Android App sentences about Google, the F-Droid description's, and the F-Droid recipe's `NonFreeNet` sentence | Whole sentences, the user's own words | Touched only if the re-measurement names a service (section 23.4, the second result), and then only by the user's decision. If the record names none, each is byte-identical to the commit before this feature (QA-101) and this row closes as not owed |

Read against the new platform set and order, and stated so the security review can confirm it: P1 to P4 are the only policy passages the flow makes incomplete. Amended at the sign-off: the user decided that Android gains location in this build, so the Android paragraph of "Your Location" is replaced (P8). The policy's Android App section stays untouched and stays true: it says nothing of location, its one mention of a permission is that the app's private storage needs no storage permission, and its sentences about Google are the user's own words, re-opened only by P11's condition. The Windows app has no section of its own in the policy, and P1's sentence is the one place Windows is named. A guard that read iCloud before the yes (section 6.6, options B and C) would have owed the iCloud Sync section a further held sentence; both were declined in the follow-up, the app reads nothing there before the yes, and no such sentence is owed.

The policy patches carry the policy's date line and its guard with them (`privacyDate1081PublishedClaims.test.ts` is the shape; `privacyPageParity.test.ts` holds the two files identical). Nothing is proposed for `README.md`, the website's feature sections, `appstore/LISTING.md` or the F-Droid listing text (FR-65). Read again at the sign-off for Android: `full_description.txt` and `short_description.txt` say nothing of permissions or of a location control (the word appears once, as "personal locations", in the Hotspot Reports sentence), so they owe no sentence, and the README and the website's feature sections say nothing about location on Android. The build reads all four again and records it (QA-102). Whether the one sentence of P6 and P7 names location on Android is the user's choice when that sentence is approved (FR-90).

**Pictures (FR-68).** Looked at on 2026-12-05, each frame opened:

| Set | What its frames draw | Draws the Welcome screen or the bottom of Settings |
|---|---|---|
| F-Droid phone set (`fastlane/metadata/android/en-US/images/phoneScreenshots/`) | Map Explorer, Statistics, Calendar, Species Detail, Breeding Codes, Multimedia | No |
| F-Droid ten-inch set (`tenInchScreenshots/`) | The same tabs, with the side menu | No. The side menu shows Settings as a nav label, which this build does not change |
| App Store sets (`appstore/screenshots/`, each device folder and the raw captures) | Map Explorer, Statistics, the weather and tide lookup, Calendar, Species Detail, Breeding Codes, Hotspot Reports | No |
| Website shots (`website/assets/shots/`) | One file per tab, named for it | No |

No published picture draws the Welcome screen or the bottom of Settings, so none is retaken for the flow, and the build's record repeats this table (QA-68). Amended at the sign-off: two F-Droid pictures draw a surface the Android work changes, the Map Explorer's button row, and are retaken before the tag (P10, section 23.5). The App Store sets and the website shots are of the Mac, iPhone and iPad apps and the web version, where that row already has its location button, so the Android work changes none of them.

## 18. Version and release obligations

The shipped version is 1.0.83, so this feature ships as **the next patch version, 1.0.84** unless another build takes that number first (the release skill's two-ships section decides then). It is a patch release to every platform (FR-69). Nothing below is written by this stage; it is the Engineer's and the Deployer's list.

The six-file bump set, all asserted by guards:

1. `frontend/package.json`: the version.
2. `src-tauri/tauri.conf.json`: the version, and `bundle.android.versionCode` as `major * 1000000 + minor * 1000 + patch`.
3. `CHANGELOG.md`: the entry.
4. `website/index.html`: the `version-pill` text and its `aria-label`, and the `footer-version` line. All three, since the pill guard cannot see a stale footer.
5. The three Fastlane changelogs `fastlane/metadata/android/en-US/changelogs/<10 * versionCode + 1, 2, 4>.txt`, the same text in each and none under the unsplit code. Published copy: held as P7, and present at the tag.
6. The in-repo F-Droid recipe `pipeline/android-release/fdroid/com.dtgibson.snowraven.yml`: `CurrentVersion`, `CurrentVersionCode` as the `+ 4` code, and the three per-ABI `Builds` entries.

Also owed at the ship: the tag waits for a green run on the tip in every job; the App Store leg is verified against App Store Connect and every version's disposition is written in `RELEASE_LEDGER.md`, the Android sentence beside it; the release skill is invoked. The native change is Mac-only code behind a cfg, so no native iPhone or Android code changes; the Rust change still means the F-Droid recipe's `commit:` lines and the iOS archive are made from the release commit as always.

**What the Android leg owes that an ordinary release does not (added at the sign-off).** The Android work writes no native code, and it changes one native project file: the manifest gains two permissions. So, beside the release skill's Android section as written:

1. *The permission list of every APK that ships is read from the APK itself,* with `aapt2 dump permissions`, for each of the three per-processor APKs of the signed GitHub build: `INTERNET`, the two location permissions, and the signature-level receiver permission a linked library already declares, and nothing else (QA-97). The list goes in the ship record beside the signer's SHA-256.
2. *The release runtime dependency tree is read with Gradle* from the committed Android project and kept with the record: no geolocation module, and nothing from Google Play services, Firebase or Google's other proprietary families (QA-95).
3. *The emulator check of the signed build includes one location press,* because this release touches it: the flow's yes or the Map Explorer's location button, Android's dialog, the pin. Partial on emulator evidence, by standing decision.
4. *F-Droid.* The recipe's build steps and toolchain pins do not change, so nothing is sent to fdroiddata and the update bot picks up the tag as usual. F-Droid builds from the tagged commit, so the two pictures (P10) and the three changelog files (P7) must be in it. F-Droid's own listing shows an app's permissions, so the two new ones will appear there with this version, which is one more reason the policy paragraph (P8) is in place before the tag. `NonFreeNet` is untouched unless P11's condition is met.
5. *The re-measurement's record is complete and has been reported to the user before the tag* (section 23.4). The release skill's WebView re-measure sentence is brought up to date by The Chronicler: the major version last measured, and that the measurement now includes a position fix.
6. *`RELEASE_LEDGER.md`'s Android sentence* for this version says the manifest's permission set changed, with the APK's list.
7. *The Android project is not regenerated.* The manifest is a committed, pinned file under `src-tauri/gen/android/`. The two lines are added by hand in the flip commit, and `tauri android init` is not run.
8. *An update asks nothing by itself.* Both are run-time permissions, so an install that updates sees the five controls and is asked at its first press. An install that has already closed setup is not shown it again (section 1).

Nothing here adds work to the Mac, Windows, iPhone or iPad legs: the Android work changes no file their builds read except the frontend bundle, where the constant matters only when the platform is Android.

## 19. Migration plan, in order

No stored data migrates. The order is about keeping `main` green and keeping the retirement behind its yes.

1. **The shared import, alone.** Add `lib/dataFileImport.ts`, repoint Settings, add the single-source guard and the parity table, extend the `security.md` globs. No visible change; the full vitest suite runs, because Settings' text is pinned by other guards.
2. **The shared key save and the seam fix, alone** (unconditional since 2026-12-06: the keys step ships): `lib/apiKeySave.ts`, Settings repointed, `WebStorage.setApiKey` throwing on a non-OK answer, rows on both transports.
3. **The launch decision.** Add `lib/setup/setupLaunch.ts`; App's launch reads settle one by one and feed it. The Welcome screen still renders from its result. This is the commit that changes FR-04's behavior, with the truth table's test.
4. **Predicates and permission functions.** `platformGates.ts` (the location step's predicate with its no-platform-name row), `lib/location.ts` (the read and the request, the request's arms mirroring `getCurrentLocation`'s), the native read in `location.rs` and its registration, the registry-guard rows for the new command and for the second `get_location` call site, the measured check of section 6.3. Nothing under `src-tauri/` changes for Windows. The Android arm of `requestLocationPermission` is written here, with rows that mock the branch to each value; the committed value stays `'B'`.
5. **The flow, behind the retirement.** Host, body, the step array, steps, copy, styles, the Settings control, the amended tests, Help and `ACCESSIBILITY.md` with their guards, and the harness files. `WelcomeScreen` is deleted in this commit and not before. It lands only after the user's yes for the tooling under `website/tools/verify/` (section 16). Everything in it is true with the branch at `'B'`: the Android configuration has no location step and a total of 6, and Help says so.
6. **Rule files** move with the commit that adds each file they gate, never after.
7. **Held patches** are prepared alongside step 5 and applied only on the user's yes, before the tag. Amended at the sign-off: the Android group is prepared as soon as step 4 is in, so that the emulator checks and the re-measurement run alongside step 5 and not after it. It lands as one commit, the flip commit, after step 5 and before step 8 (section 23.3).
8. **The version stamp**, last.

Rollback: steps 1 to 4 are behavior-preserving or strictly safer and stay. Reverting step 5 restores the Welcome screen, which reads the same marker, so an install that closed the flow is not shown the Welcome screen. Reverting the flip commit whole returns Android to branch `'B'` with the policy and the Help that are true of it; neither half can be reverted alone without the published-claims guard going red (QA-103). No builder does that because of what the measurement shows: FR-89 makes it the user's call.

## 20. Test plan, by layer

Marks follow the PRD: [V] vitest, [E] real engine, [D] device, [R] review.

Amended 2026-12-06: the rows below carry the amended PRD's ids (QA-74 to QA-88 added; QA-10, 15, 16, 17, 19, 31, 44, 45, 65 and 72 changed). A row that changed says so; the rest stand.

Amended at the sign-off: QA-92 to QA-105 are added (section 20.6), and QA-15, 16, 17, 45, 47, 63, 72, 74, 75, 77, 78, 79, 80, 83, 87, 89 and 90 changed. A row below that changed for it says so.

### 20.1 Vitest, core

| File (new unless noted) | Rows | QA |
|---|---|---|
| `lib/setup/setupLaunch.test.ts` | The full product of the three inputs, `'open'` in exactly one cell; `readSetupSeen` over `true`, `false`, strings, numbers, objects, `null`; the key string `welcomeSeen` spelled in one non-test file; `markSetupSeen` writes exactly `true` | 01 to 06, 14 |
| `components/setup/setupLaunchApp.test.tsx` | Across every render from mount to the settled decision, the host is never in the document when the decision is not `'open'`; a rejecting file-status read and a rejecting key read each leave it closed and render no Welcome screen; the request set at launch equals today's | 06, 07 |
| `components/setup/SetupFlowHost.test.tsx` | The exit is present while the body is pending, when its import rejects, and on every step before the closing step; Try again retries; after the mount effects, focus inside the dialog implies Escape closes; Escape with Documentation open above closes only Documentation; the marker is written once per close and not on unmount without a close | 08, 11, 12 |
| `lib/setup/setupSteps.test.ts` (changed) | **The order, by neighbor.** For each platform configuration (Mac, Windows, iPhone and iPad, Android with the branch mocked to each value, web secure, web plain HTTP), `stepsFor()` is walked pair by pair and each adjacent pair is asserted to be an allowed neighbor under the one order welcome, eBird backup, Macaulay Library export, eBird API key, OpenWeather API key, location, Alerts, iCloud Sync, closing; no position number is asserted, so an absent step leaves the rest in order. The welcome step is followed by the eBird backup step in every configuration; the eBird API key step is directly followed by the OpenWeather API key step in every configuration; the OpenWeather API key step is followed by the closing step in the plain-HTTP configuration and in the Android configuration under `'B'`, and by the location step in the Android configuration under `'A'` (changed at the sign-off); iCloud Sync, where present, is directly before closing and after every other step present; Alerts, where present, is directly after location and directly before iCloud Sync. Ids unique. `SETUP_ESSENTIALS` has exactly the two ids, and every item id covered by some step appears in exactly one step. Totals for the step position are computed from the array, never typed in, and equal section 3's table: 8, 9, 7, 7, 7 and 6, and 6 for Android under `'B'` (changed at the sign-off). The same walk on a re-run from Settings | 15 to 18, 74 |
| `lib/platformGates` rows, `lib/androidReadings.test.ts` (extended; changed) | `showSetupLocationStep()` across the seven configurations of section 4 plus a secure context without the geolocation API. With `showLocationControls()` forced false in the Android, the Mac and the Windows configuration the step is absent and not counted; with it true, which is every configuration in this build, the step is present and counted wherever the request can be made; with `ANDROID_LOCATION_BRANCH` mocked to `'B'` the Android configuration has no location step and a total of 6 (changed at the sign-off). A source row reads the predicate's body with comments stripped, proves the strip on a fixture that names a platform only inside a comment, and finds no `isAndroid`, `isWindows`, `isMacOS` or `isIOS` in it | 15, 18, 87 |
| `components/setup/setupFlow.test.tsx` (changed) | Walking every step with only forward, not now, back and Skip makes zero calls to the native location command, the plugin's request, the browser API, either iCloud enable, the Alerts enable and any storage write but the marker; not now writes nothing; back undoes nothing; first-run close leaves the launch tab and focuses the main content; re-run close leaves Settings and focuses the opener; the step position text. **Nothing blocks:** with no file and no key, in every configuration, the flow is walked from welcome to closing using only each step's passing control and then finished; on the eBird backup step and on the keys step Skip and the passing control are present and not disabled and open no dialog; a sweep of every control on every step finds no disabled state that changes when an essential is added or removed | 09, 13, 20 to 23, 51, 52, 57, 77 |
| `components/setup/steps/WelcomeStep.test.tsx` (changed scope) | What SnowRaven is; one line per item present in the configuration, in the flow's order; the eBird backup and the eBird key marked needed and every other line optional, the OpenWeather key a line of its own; begin, Documentation and Skip | 19 |
| `lib/setup/setupSummary.test.ts`, `components/setup/needMark.test.tsx` | **The readings, as tables.** `fileReading` and `keyReading` over the full product of their inputs (stored or not or unreadable; sync off or on; each slot view state and none; a check in flight or not; the last check failed or not), asserting `not-in-place` in exactly the cells section 3 names and never where a file or key may be arriving or the status is unknown. This one roster covers every way into the arriving state: the yes just pressed, a download in progress, a copy in iCloud not yet downloaded, a re-run on a device with sync already on, and a check that could not reach iCloud. `essentialsStatement` over the four combinations of the two essentials, and again with each essential arriving and unreadable. **The marks:** each item's mark equals `isEssential` for it; the welcome list, the steps and the closing step show the same two words, read from the two copy constants and compared to each other, never restated; each mark is text in the accessibility tree; nothing but the two essentials is marked needed anywhere | 75, 76 |
| `components/setup/steps/ClosingStep.test.tsx` (changed) | Both files, both keys and each permission and opt-in present in the configuration, the essentials first, each with its true state and, where not in place, its Settings location by on-screen name. The first statement for each of the four essentials combinations; the finishing control operable in all four and writing the marker once; a backup that could not be read shown as could not check and one still arriving shown with its sync words, neither as missing; a file that lands while the step shows changes the statement with no remount (the test waits for the statement's new text, not for a delay). The location row in the Windows configuration with no yes in the run reads as not asked in this run | 10, 76, 84 |
| `lib/location.permission.test.ts` (changed) | Each platform's read and request mapping, Windows included: zero native calls on arrival, on Back and on not now; a yes calls `get_location` exactly once; resolved with sentinel coordinates it is `granted` and the sentinels reach no seam, transport, store, rendered text, attribute or console call, and no Default Location is saved; rejected as `permission-denied` the step's text equals `describeLocationError`'s refused sentence for Windows and no second yes renders; rejected otherwise it shows the failure sentence, is not shown as refused, and forward works. The sentinel row in the Mac configuration and the browser's; the refused sentence per platform; a failure that is not a refusal; the Mac's re-read after a failed fix. The request's arms equal `getCurrentLocation`'s, arm for arm, including the Android arm with the branch mocked to each value | 24 to 26, 84 |
| `components/setup/steps/ICloudStep.test.tsx` (changed) | Every lead and text of both notes and the closing line; one enable call per yes and no dialog; each unavailable note; unknown renders no yes; key sync inoperable with its reason until sync is on. **Arrivals:** after the yes a file entering the store reads as in place on the closing step with no remount; Back to its file step shows name, date and origin and the replace offer, not a first import; while pending, the closing step and the file step both show the sync words and neither an empty slot; after a yes to Sync API keys an arriving key reads as saved on the closing step and the keys step and a sentinel value appears in no text or attribute; no arrival changes which step is showing. The step renders from the store, not from the enable promise: a row resolves the promise before the store changes and asserts nothing is shown as in place yet | 28 to 30, 81 |
| `components/setup/icloudAfterImport.test.tsx` | **A file imported by hand, then the yes (FR-79).** Driven through the real controller with a scripted native layer and storage. The flow calls the same enable action Settings' "Turn on" calls, once, with nothing of its own between the press and the call. For each starting state of section 6.6's files table (nothing in iCloud; an older copy; a newer copy; a clear recorded before the import; a clear recorded after it), the stored file, its metadata and the slot's sync state afterwards equal what the Settings path leaves from the same start, **and** equal the row of that table, so two paths agreeing on a wrong answer cannot pass. The same for a key saved on the keys step and then a yes to Sync API keys, over section 6.6's keys table | 82 |
| `lib/dataFileImport.test.ts`, `lib/importSingleSource.test.ts`, `components/setup/steps/fileSteps.test.tsx` (changed) | The order contract; the parity table through both callers; the single-source scan with its comment strip proven; one epoch bump on success and none on refusal; busy state; Skip during a pending import and the token; a stored file's name and date and no Clear; unknown status; the obtaining steps rendered from `setupCopy.tsx`; the panels' golden. **The iCloud line (changed again in the follow-up, QA-80):** in the Mac and the iPhone and iPad configurations, with iCloud available and sync off, each file step renders the one line, and it holds no control and no link; absent in the Windows, Android and web configurations; absent in each of the three unavailable states and while availability is still unknown, so that `icloudSyncOfferable` is walked over the full product of its three inputs and is true in exactly one cell; with availability moving from unknown to available on a step already rendered, the line appears and the step's heading node is the same node (no remount); rendering the step with sync off makes zero calls to `icloud_read_record` and `icloud_read_keys` in the native stand-in; with sync on the line is absent and the slot's reading shows; with the line showing and nothing imported the passing control moves on. The needed mark on the eBird backup step and the optional mark on the Macaulay Library step. **Hidden once the file is here (added at the sign-off):** `fileLineShown` over the full product of its inputs; with that slot's file on this device (in place before the run, imported in it, or arrived) the step renders neither the line nor the action while the other file step still renders both; with the file status unreadable the line still shows | 36 to 43, 75, 80 |
| `components/setup/setupDetour.test.tsx` (added in the follow-up) | **The detour (FR-82 as corrected).** One roster of ways into the iCloud Sync step (in list order; by the action from each of the four steps; by Back from the closing step) drives every row, so no way in is checked alone. *Presence:* the action is rendered on the eBird backup, Macaulay Library export, eBird API key and OpenWeather API key steps exactly when `detourActionShown` is true for that step, so that with a step's file or key already on this device the action and its line are absent from that step and present on the others (changed at the sign-off), and is absent in the Windows, Android and web configurations, in each unavailable state, while availability is unknown, and with iCloud Sync on. *The press:* it shows the iCloud Sync step with focus on its heading; the position text reads that step's own place and the total is unchanged; `stepsFor()` returns the same array before and after; zero calls to either enable action, to any permission request and to the marker write; zero storage writes from the file steps. From each key step with text typed, the writes equal, call for call, the writes the forward control makes from the same field contents (compared to each other, not to a typed list); with a save rejecting, the step stays with the failure line and the iCloud Sync step is not shown; with the field empty, no write. During a pending import the action is operable and the import settles with one write and one change signal. *The return:* from each of the four steps, after a yes and again after a not now, the iCloud Sync step's forward shows the step the action was pressed on, and after the yes that step shows the file or key in place, or its sync words while arriving; Back on the detoured step shows that same step, before and after an answer. *The rest of the order:* forward from there shows each step between it and iCloud Sync in the list's order, the location and Alerts steps included where present, each rendering its own asking state and none reading as answered; **The pass-over rule (changed at the sign-off):** `passOverICloudStep` is walked over the full product of its inputs. When the order reaches iCloud Sync again: after not now on the detour the step is not rendered and the step before it shows the closing step; after a yes with Sync API keys turned on, and after a yes with Sync API keys declined by the forward control, the same; after a yes followed by Back, with Sync API keys neither turned on nor declined, the step is rendered in its place, reads as already on, offers no second yes for iCloud Sync and still offers Sync API keys; a yes that did not turn sync on records nothing. The forward control on the iCloud Sync step in its place in the order, with sync on and the offer showing, sets the declined member as well. The closing step's iCloud Sync row shows its state in every case. After a detour left by Back with no answer the iCloud Sync step is shown in its place. Back from the closing step shows the iCloud Sync step in its current state, and nothing is called on arrival. With availability lost while on the detoured step, forward returns and records no answer. A second detour after a not now, from a later step, returns to that later step. **The labels (added at the sign-off):** `detourLabels` as a table. "You return here" is on the step that was left, and only while the detoured step is showing; "Opened earlier, not asked again" is on the iCloud Sync entry exactly when the step will be passed over; the Next line takes its detour form and its passes-over form; "later in setup" is in the file and key lines exactly when `passOverICloudStep` is false; the position line carries "opened early from step N" with the step's own place and the total unchanged, and the heading's accessible description carries the same words. The function returns no sentence, and the list's "in place" check on the iCloud Sync entry follows the device's state and not the detour. *Source row:* `detourFrom`, `icloudAnsweredOnDetour` and `keySyncDeclined` are read only by the body's navigation and by `setupDetour.ts`, with comments stripped and the strip proven | 89 |
| `components/setup/icloudRunSentence.test.tsx` (added in the follow-up) | **The two sentences (FR-79).** *Shown:* with a file imported earlier in the run and the iCloud Sync step offering its yes, the file's sentence precedes that yes in document order; with a key saved earlier in the run, by the forward control or by the detour's action, the key's sentence is rendered with the Sync API keys offer and precedes that yes, with iCloud Sync still off and again once it is on. With both, both, each in its place. With an import still pending when the step is reached the file's sentence renders, and it goes if that import ends in a refusal. *Not shown:* with nothing imported or saved in the run, a file and a key in place before the run began included; where the step offers no yes (iCloud Sync on for the file's; Sync API keys on for the key's; each unavailable state; still checking); after a refused file, a cancelled picker or a failed key save. Every row runs over the detour roster's ways into the step. Neither sentence holds a control, a device name, a date or a file name; rendering either makes zero calls to `icloud_read_record` and `icloud_read_keys`; the sets survive forward, Back and the detour within the run and are empty on a fresh mount of the flow; nothing is written through the storage seam for them, and a sentinel file name and a sentinel key value appear in neither set. Pressing yes with a sentence showing opens no dialog and calls the enable action once (QA-82 unchanged) | 91 |
| `components/setup/setupActionsSingleSite.test.ts` | A source row, comments stripped and the strip proven: `icloudActions.enable`, `icloudActions.enableKeys`, `alertsActions.setEnabled` and `requestLocationPermission` each have exactly one call site under `components/setup/**`, in the step that owns it. The keys step and both file steps name none of them | 21, 83 |
| `components/setup/setupSurface.test.ts` | No literal color in the flow's components or rules; a token test for any new text-on-fill pairing in both themes; the centering-declaration guard; no transition outside the reduced-motion gate | 60 |
| Settings: `settingsSectionOrder.test.tsx`, `SettingsAcknowledgments.test.tsx`, `settingsAlertsOff.test.tsx` and its fixture (all amended) | The control is the last interactive element in every configuration and its name contains its label; pressing it opens the flow on its first step | 50 |
| The existing suites for the location controls, the iCloud section, the key-sync switch and the Alerts section | Pass with no assertion weakened | 53 |
| `components/HelpDocs.test.tsx`, `lib/helpToc.test.ts`, `lib/statementsPublishedClaims.test.ts` (amended; changed) | Help's Getting Started describes the flow in the flow's order and names the eBird backup and the eBird API key, and nothing else, as needed; the Settings entry; the last-section sentence; no em dash; the accessibility sentences held to the code | 65, 66 |

### 20.2 Vitest, the Alerts step and the API keys step

Retitled 2026-12-06: these were "removable blocks" and are now fixed steps. Their tests are ordinary members of the suite.

**The Alerts step.** `components/setup/steps/alertsStep.test.tsx`, `lib/setup/alertsStepCopy.test.ts` and `lib/setup/alertsStepNeeds.test.ts`: present only in the iPhone and iPad configuration, directly after the location step and directly before the iCloud Sync step, and marked optional (changed); FR-41's points, with the "what is sent" sentence equal to the Alerts section's constant; zero enable or notification calls without a yes and one `setEnabled(true)` with it; the already-on, refused and not-loaded states; its closing row. **What Alerts still needs (added):** for each combination of an eBird key saved or not and a backup stored or not, the step shows each one in place as in place and names as still needed only those that are not; a backup still arriving reads as its sync words and an unreadable status as could not check, neither as missing; the place is `not-known` until the snapshot loads, and over snapshot fixtures it is `not-in-place` exactly where native's first missing precondition is `no-place` with a key and a backup present; the step still says the place is set in Settings; with all three in place it says Alerts will begin checking once on. QA-31 to QA-34 and QA-88.

**The API keys step.** `lib/apiKeySave.test.ts`, `components/setup/steps/apiKeyStep.test.tsx` (one suite over both slots, renamed at the sign-off), `lib/setup/openWeatherLimit.test.ts`, a `storage` row for the non-OK save on each transport: the eBird API key step directly after the Macaulay Library step, the OpenWeather API key step directly after it, and after that the location step where one is present or the closing step where no step that asks is present (changed at the sign-off: two steps); the first marked Needed and the second Optional, each in its own head row (changed); each key's purpose and steps, and for OpenWeather weather only, the One Call by Call plan and the payment card; the parity table through both callers; forward saves and stays on failure, with the typed text kept; **the forward control's three labels (changed at the sign-off, from the design spec):** the label function over the product of saved-or-not and empty-or-text gives Not now, Save and continue, and Continue as section 12's table has them, with Continue primary; with a key saved and nothing typed a press writes nothing and clears nothing; the label moves from Not now to Continue with no remount when a key arrives; the control is never disabled; the sentinel-key row; no Sync API keys control in any configuration or state, with sync off and with it on. **The OpenWeather sentence (added; the figure in the follow-up):** the step renders the one sentence and it holds no list; the sentence and Help's limit sentence both contain the phrase the copy module exports and the figure as `OPENWEATHER_FREE_DAILY_CALLS` formats it, each compared to the constant, and the phrase names the place (Billing plans); the Help half reads the passage between its own heading and the next, and the phrase's and the figure's occurrences in the rest of the tracked file are counted at HEAD when the guard is written, since Help already states the figure elsewhere in that passage and a stray occurrence must not satisfy the row; deleting either sentence, or changing the figure in one place only, turns the guard red. **The iCloud line (added in the follow-up, FR-83):** `keySyncOfferable` is walked over the full product of its inputs; each key step renders its line, with no control and no link, in the Mac and the iPhone and iPad configurations with iCloud available and Sync API keys off, with iCloud Sync off and with it on; it is absent in each unavailable state, while availability is unknown, in the Windows, Android and web configurations, and once Sync API keys is on, where each key's reading shows in its place; with iCloud Sync on and Sync API keys off the line shows and the detour's action does not; it appears with no remount when availability settles. **Hidden once the key is here (added at the sign-off):** `keyLineShown` over the full product of its inputs; with one key saved on this device that key's step renders neither the line nor the action, and the other key's step still renders both. The detour's rows for these steps, the save it shares with forward included, are in `setupDetour.test.tsx`. QA-45 to QA-48, QA-78, QA-79, QA-83, QA-90.

### 20.3 Real engine, both engines (`verify-setup-flow.mjs`)

Every row is a new real-engine check: rehearsed at `SR_VERIFY_SLOW_MS=300` in both engines, and each text or overflow reading taken in Inter and in SF. Every walk follows the amended order, and the scripted configurations of section 16 draw the steps a browser alone does not have.

| QA | Leg |
|---|---|
| 27 | The browser's geolocation is not called before the yes and once after it, with a granted and a refused context, each against a control page under the same context. The location step is now reached after the two file steps and the two key steps |
| 49 | Saving two made-up keys makes only same-origin requests to endpoints Settings' save calls |
| 54, 55 | 320 px and 200% text, and 640 by 360 px and 200% text: no sideways scroll, the heading fully in view at scroll start, every control reachable and fully in view, for every step in every configuration of section 16, with the follow-up's additions showing (the iCloud line and the detour's action on the file steps and the key steps; both conditional sentences on the iCloud Sync step), including the iCloud step with both notes and the longest form of each state the amendment adds (the marked welcome list; the file steps' iCloud line; each key step, the OpenWeather one with its sentence; the Windows location step in each of its states; the Android location step in each of its states, the failed-request state included, from the flip commit on (section 16); the Alerts step with all three things still needed; the closing step with both essentials missing) |
| 56 | Focus on the heading after open and after each change, forward and back along the new order, and by the detour and its return (QA-89's focus half); real Tab presses stay inside; Documentation and Search take focus and give it back |
| 58 | Each live region present and empty while idle, then carrying the line |
| 59 | Tab reaches every control in WebKit's default tab mode and in Chromium, the passing control on the two steps that hold an essential and the detour's action included; 44 by 44 px and 16 px fields at phone width |
| 61 | With each app class and its insets simulated, no step content under an inset band at any scroll position |
| 62 | The whole run's request log is same-origin and a subset of what Settings' actions call, over a walk in the new order (both demo files, two made-up keys, then a yes on location) |
| 69 | The harness's own slow-frames pass, its named faces, tracked files only; every existing harness still dismisses the cold-start dialog |

### 20.4 Guards extended or amended

| Guard | Change |
|---|---|
| `entryChunk.test.ts` | The on-entry and off-entry rows of section 9. The no-glob-on-entry row of the first version is not added (S-6 reversed) |
| `tabOrderCoverage.test.ts` | The roster follows the flow's controls and the Settings control; the retired screen's rows go |
| `androidReadings.test.ts` | A row per new predicate. In the flip commit its location row is rewritten for the committed branch (section 23.1) |
| `androidProjectPins.test.ts`, `androidPolicyPublishedClaims.test.ts`, `platformGates.test.ts`, `location.android.test.ts` (added at the sign-off) | Each moves in the flip commit and in no other, as section 23.1's table has it |
| `androidInsetsCss.test.ts`, `iosChrome.test.ts`, `safeAreaPerSide.test.ts`, `bottomSurfaceSideInsets.test.ts` | Re-pointed from `.sr-welcome-panel` to `.sr-setup-panel`, every iOS rule with its Android twin |
| `androidReachableCalls.test.ts` | The new Mac command and its caller; and the second call site of `get_location` in `lib/location.ts` (the Mac's and Windows' request), added to the site table with its Android reading. No Windows command is added |
| `useFocusTrap.test.tsx`, `usePaletteHotkey.test.tsx`, `RavenGlyph.test.tsx`, `HelpDocs.test.tsx` | Each names the Welcome screen; each is re-pointed to the host with its property kept |
| `verifyGateShards.test.ts` | The new harness in the roster and a shard |
| `cacheInventory.test.ts` | **Not extended**: no durable store keyed on user-file content is added (section 1) |
| `launchSplash.test.ts`, `singleWebviewInvariant.test.ts`, `tauriCsp.test.ts`, `tauriHttpScope.test.ts`, `settingsRouteBudget.test.ts` | Green untouched; each is named because the build must not need to edit it |
| `controlRegisters.test.ts`, `inlineStyleShorthand.test.ts` | Green; the flow's controls use the shared registers and its layout uses classes |
| The iCloud suites (`icloudReconcile`, `keyReconcile`, the controller's) | Green untouched: the flow changes nothing sync does once on, and `icloudAfterImport.test.tsx` drives the controller without editing it |

After the commit that edits text another guard pins word for word (Settings, Help, the accessibility statement), the full vitest suite runs, then `npm run build`.

### 20.5 Checks only the user can make, and reviews

| QA | Who | If deferred |
|---|---|---|
| 35 The notification prompt on an iPhone | The user, on a fresh install of the TestFlight build | Partial |
| 44 iCloud Sync on a second Apple device (changed) | The user: on a second Mac, iPhone or iPad with nothing saved, the file steps show the iCloud line and are passed with nothing imported; after the yes on the iCloud Sync step the files arrive; the closing step shows them in place; Back to a file step shows the file and asks for no import; the tabs show their data after the flow closes | Partial. The developer Mac is not signed in to iCloud. This check is also the only place the reading of section 6.6 is seen on real devices, and the only place anyone can see how soon a fresh device's container shows another device's files |
| 70 The location prompt on an iPhone | The user, fresh install | Partial |
| 71 Readable on the user's iPhone at their text size | The user | Partial |
| 72 Android (changed) | An emulator on the developer Mac: the flow opens, welcome leads to the eBird backup step, a demo file imports through the system picker, the OpenWeather API key step leads to the location step and the location step to the closing step, with no Alerts or iCloud Sync step and a total of 7, and each step's top is reachable at the largest system font. Changed again at the sign-off: it is taken on a release-profile build with the held group applied | Partial on emulator evidence, by standing decision |
| 99 Location on Android (added at the sign-off) | The same emulator and build, with the emulator sending a fixed made-up point: section 20.6's row | Partial on emulator evidence, by standing decision. The user owns no Android device, nobody is asked for one, and no agent touches one |
| 86 Windows on a real machine (added) | Nobody is asked. If the user chooses to look (a fresh install, a yes on the location step, what Windows showed, what the step then said), only their reported result is recorded | Partial, by the standing device rule. Not a condition for shipping, and not asked for twice |
| The Mac's prompt and the native read (section 6.3) | The live look at the built, signed app on the developer Mac. The system shows the prompt once per install, so a Mac that has already answered shows the "already" state | Recorded as measured or not |
| 85 The Windows step's copy (added) | Review: QA reads the step's text before the yes and after an allowed answer and records that each sentence is true on a Windows that shows its own prompt and on one that does not | n/a |
| 63, 64, 67, 68, 73 | Review: the diff adds no reach but the two Android permissions (QA-63 as amended at the sign-off); nothing is reported; published copy is held; the pictures table; the release set | n/a |

The system shows each prompt once per install. Each device request names only what this release touches: open the app on a fresh install, answer the flow, and nothing about widgets.

### 20.6 Location on Android, and the sign-off's other rows (added 2026-12-06)

One rule runs through these rows. A row that depends on the branch mocks `ANDROID_LOCATION_BRANCH` to each value in turn and never reads the committed one, so it is green on both sides of the flip and lands with the code it tests. The few rows that read the committed value are named as such, and they land in the flip commit and nowhere else (section 23.3).

| QA | Mark | Where | Rows |
|---|---|---|---|
| 92 | [V] | `components/androidLocationSurfaces.test.tsx` (new) | In the Android configuration with the branch at `'A'`, each of the five control sites renders its control: the Map Explorer's location button, Use my location in its filters, Use my location on the Default Location card, My location in the Targets chooser, and the Weather tab's Current. Pressing Plan with no place chosen calls the location request, and the Weather tab's introductory sentence equals the one every other platform shows. With the branch at `'B'` all five are absent and Plan makes no request. Added by this schema: with the branch at `'A'`, mounting the app and showing each tab in the Android configuration calls the WebView's geolocation zero times; and a source row holds that the link controller is imported only behind `widgetsSupported()`, which is why the Map Explorer's link landing cannot be reached on Android (section 23.2). *As committed, in the flip commit:* one row asserts the constant is `'A'` and that `showLocationControls()` is true on Android without a mock |
| 93 | [V] | `lib/location.android.test.ts` (extended), `androidReachableCalls.test.ts` | In the Android configuration a location request calls the WebView's geolocation once and names neither the geolocation plugin nor the native location command. A refusal renders text equal to `describeLocationError`'s Android sentence, a timeout the timeout sentence, any other failure the general one, and none renders the Mac, Windows or browser sentence. No component draws a sheet or dialog of SnowRaven's own before the request |
| 94 | [V] | The existing guards | Green with location on: the geolocation plugin's dependency, registration and grants are iPhone and iPad only; the Android app module's build file names no Google Play services or Firebase coordinate; the control row that plants one still goes red. The diff adds no file under the Android project's source |
| 95 | [R] | The Gradle release runtime dependency tree, read from the scratch copy with the held group applied and again at the ship | No geolocation module and no coordinate from Google Play services, Firebase or Google's other proprietary families. Kept under `measurements/android-location/`. Read from a build on the developer Mac; not Partial |
| 96 | [V] | `androidProjectPins.test.ts` | The manifest declares exactly `INTERNET`, `ACCESS_COARSE_LOCATION` and `ACCESS_FINE_LOCATION`, the set the guard requires for the constant in force. On fixtures, never by editing the tracked manifest, the guard goes red with `'A'` and the two absent, with `'B'` and the two present, and with any added permission, background location included; a commented-out permission is not counted. *As committed, in the flip commit:* the title and the header comment say which branch is in force |
| 97 | [R] | `aapt2 dump permissions` on the release APK built from the scratch copy, and on each signed APK at the ship | Those three and the signature-level receiver permission a linked library already declares; no background location, storage, media, camera or notification permission. Not Partial |
| 98 | [V] | `components/setup/steps/locationStep.android.test.tsx` (new), `lib/setup/setupSummary.test.ts` (extended) | In the Android configuration with the branch at `'A'`: the location step is rendered directly after the OpenWeather API key step and before the closing step. Arriving, going Back and choosing not now make zero calls to the WebView's geolocation and zero to the permissions query; a yes calls the geolocation exactly once, through `requestLocationPermission`. Answered with sentinel coordinates the step says location is on, the sentinels appear in no storage-seam call, no transport call, no rendered text, no attribute and no console output, and no Default Location is saved. Answered with error code 1 the step's text equals the Android sentence and no second yes is rendered. **The failed-request state (the design spec's undrawn state):** answered with a timeout, and again with any other failure, the step shows the not-asked layout with the location controls' sentence for that failure in a neutral box, the yes and not now are both rendered, the forward control moves on, and the closing step's location row is not known with the same sentence and never off; a second yes makes one more request. The same four assertions run in the Windows configuration, and in the Mac and web configurations with the permission reading as not yet asked; in the Mac configuration with the permission reading as allowed after a failed fix, the step reads as allowed (S-11). **No read (S-29):** a run with no yes ends with the closing row not asked, in the wording that names Android and says SnowRaven cannot see the setting without asking; a second run after a granted answer arrives as not asked. `locationReading` is walked over the full product of its three inputs. The step's text names no widget and no Alerts, and no file of the flow reads `isAndroid` |
| 99 | [D] | The emulator on the developer Mac: a release-profile build with the held group applied, freshly installed, the emulator sending a fixed made-up point | Partial, by standing decision. No location dialog appears at launch or on arriving at the flow's location step. The flow's yes raises Android's own dialog and no sheet of SnowRaven's. Allowing it makes the step read as on and shows no position. A second yes in a re-run, with the permission granted, is silent. In the app, the Map Explorer's location button centers the map on the fixed point. Refusing shows the Android sentence. With the permission granted and no position being sent, the timeout or the general sentence shows and never the refused one. Recorded for Help (FR-93): what an approximate grant gives, and what a second press shows after it (section 6.7) |
| 100 | [R] | `measurements/android-location/`, and `DECISIONS.md` | Partial, emulator evidence. The record holds the image, the WebView's package and version, the build's signer, and for each reading the names the app's own process asked for (section 23.4). It shows the message that reported the lists to the user, dated before the tag. The constant is `'A'` in the tagged commit whatever the lists show |
| 101 | [R] | The release record | If the record shows a Google name during a fix other than the WebView's autofill query, or a connection it could not attribute, the user's decision is there, dated before the tag, and the Android sentences about Google changed only by it. Otherwise the record says no decision was owed and those sentences are byte-identical to the commit before this feature |
| 102 | [R] | `pipeline/first-run-setup-flow/held/` | The held patch for the policy's Android paragraph, in both files, with its guard change in the same patch; a note of what each F-Droid description file says of permissions and of location; no proposal against the Android sentences about Google, the README or the website's feature sections. Nothing under those paths changes before the user's yes |
| 103 | [V], [R] | `androidPolicyPublishedClaims.test.ts`; the build's commits on `main` | On fixtures the guard goes red with the two permissions beside the old paragraph, and with the new paragraph beside a manifest without them. At the ship, the history shows the two permissions and the new paragraph entering in one and the same commit, and the guard is green at every commit of the build |
| 104 | [R] | The build's record; the tagged commit | All twelve F-Droid pictures looked at again and named, with which draw a location control. The two retakes show the location button in the Map Explorer's button row, were shown to the user before they were committed, and are in the tagged commit. Each set still holds six |
| 105 | [V] | `lib/helpAndroidLocation.test.ts` (new, in the flip commit; it reads the committed constant) | P9's guard: Help no longer says that the Android app has no location controls, that a location control is not on Android, or that Plan does not ask on Android; its sentence on restoring location names Android's path; the Help contents parity test is green; the edited paragraphs hold no em dash |
| The Android step's words, by Android version | [R] | QA reads the step's first item, Help's Android sentence and P8 against section 6.7's table | Each sentence is true on Android 8 to 11 as well as on 12 and later. Added by this schema, and open until The Designer's words change |

## 21. What is asked of The Designer and the user

Rewritten 2026-12-06 for what is still open after the design review. Open Questions 1, 2 and 4 are closed by the user and ask nothing further. Amended at the sign-off: every Open Question is closed, the design is signed off and its spec is written, so the two lists below are now what the build still asks and no longer what the design owes. An item the sign-off or the spec settled is marked so and kept in place, since nothing is renumbered.

**The user:**

1. Settled at the sign-off: the re-run control is the last thing in Settings, below Acknowledgments (section 13).
2. Settled at the sign-off: location on Android is in this build (section 23). What it still asks of the user is items 6 to 9 below.
3. A yes for the tooling under `website/tools/verify/` (section 16), without which the retirement commit cannot land. This stage does not know whether it was given at the review, and says so in its flags.
4. The four policy passages P1 to P4 as amended, P1 now naming Windows and P3 no longer conditional. P4 is one the PRD did not list. Since the sign-off P1 names Android too, and is applied with the flip commit or after it.
5. Told, not asked: Settings on the web version will show its existing failure line for a refused key save (S-13). It was conditional on the keys step shipping, and the keys step ships.

6. Added at the sign-off: a yes to the policy's Android paragraph (P8), shown rendered with the exact before and after in both files, beside Help's Android sentences (P9) and the result of the re-measurement. That one yes is what lets the flip commit land (section 23.3). Without it Android stays on branch `'B'`, and the release cannot ship as scoped.
7. Told, whatever it shows, and before the tag: the lists of the re-measurement in plain words, with the AOSP reading beside them. A decision is asked only if the record shows a Google name during a fix other than the WebView's autofill query, or a connection it could not attribute (section 23.4).
8. A yes to the two retaken F-Droid pictures (P10), shown beside the published two with every difference named.
9. Whether the one sentence of P6 and P7 names location on Android.

**The Designer:**

1. The dialog's accessible name (`SETUP_DIALOG_NAME`); it also names the surface for every existing harness.
2. The host's three states: loading, could-not-load with Try again, and loaded. The exit is the same control in all three.
3. The band: whether Skip stays in view at 640 by 360 px and 200% text, or scrolls with the step (section 10).
4. The checking state for iCloud Sync and Alerts, which every first launch meets for a moment (finding 7).
5. The location step's waiting state, and its arrival states: ask, already allowed and already refused on the Mac and the iPhone; on Windows and, since the sign-off, on Android only ask, or this run's own answer (sections 6.2, 6.5 and 6.7).
6. The Windows location step's copy, true whether or not Windows shows a prompt of its own: it says the app will ask Windows, never that a prompt will appear, and never that none will (FR-70, QA-85). And the closing row's wording for "setup did not ask about location in this run".
7. The two words for needed and optional, used in the welcome list, on every step and on the closing step, as text (FR-72). They become two constants; nothing else is typed.
8. The closing step: the first statement in each of its forms (both essentials in place; one or both missing; one arriving or not checkable), and a row in each of the five states of section 3. The statement holds no control.
9. The label of the passing control on the two steps that hold an essential, with nothing done there (FR-75). It is never disabled.
10. The keys step's two weights (FR-76), the OpenWeather sentence (FR-77, one sentence, promising no more than a limit at or under the free allowance delivers), and whether the keys are one step or two (Open Question 7; settled at the sign-off: two).
11. The Alerts step's list of what Alerts still needs, with each of the key and the backup shown in place, arriving, not checkable or still needed, and the place (section 11).
12. **The iCloud Sync step's two conditional sentences (FR-79 as amended in the follow-up).** Decided: option A of section 6.6, copy only. The words are The Designer's: one sentence for a file, before the iCloud Sync yes, and one for a key, with the Sync API keys offer before that yes, each saying in conditional words that turning sync on sends this device's copy to the user's other devices and replaces theirs because the most recent one is kept, with no claim about what iCloud holds and no device or date named (section 6.4).
13. The iCloud line on the file steps and on the keys step (FR-78, FR-83), and the secondary action that goes to the iCloud Sync step and comes back (FR-82): its label, that it reads as secondary, and what the iCloud Sync step's forward and not now say when the step was reached that way, since both lead back to the step the user left (section 3). The keys step can show the line with no action beside it (iCloud Sync on, Sync API keys off), so the line's words must stand alone.
14. The OpenWeather sentence now names the figure and the place: the daily call limit set to 1,000, the free allowance, in Billing plans (FR-77 as amended).
15. The order is the user's and is fixed (FR-09): it is no longer The Designer's to adjust, and there is no `order` value to change.
16. No `justify-content: center` on the scroller, in any mockup that will be measured: auto block margins center a short step.
17. Any threshold taken from a mockup's container is re-measured against the real container in the built app.

18. Added at the sign-off, and the one thing this amendment hands back to The Designer: the Android location step's first item says what Android's prompt offers (precise or approximate; while using the app or only this time). That is true on Android 12 and later and not on Android 8 to 11, which the app also installs on (section 6.7). The words need to be true on every version, and the same holds for the Help sentence the spec proposes for Android. The mockup is the reference for in-app copy, so the change is The Designer's to make, or to hand to the Engineer in words.
19. Confirmed from the spec, with nothing asked: Android is drawn like Windows for reading the permission, and the closing row reads "Not asked in this run" (section 6.7); the failed-request state is specified and not drawn, and is in the state table and the test plan (sections 3 and 20.6); and a key step whose key is saved, with nothing typed, goes forward with a primary Continue (section 12).

## 22. Design decisions

| # | Decision | Reason | What would reverse it |
|---|---|---|---|
| S-1 | The marker is the existing `welcomeSeen` setting, value `true`, under a role-named constant | FR-03 holds by identity; no migration, no extra launch read, no version skew | A need to tell "dismissed the old Welcome screen" from "saw setup". Then a new key, with the old one honored at read time |
| S-2 | The launch decision is a pure function over tagged reads; unknown never opens | FR-04, and a table a test can walk whole | Nothing foreseen |
| S-3 | The marker carries no version and is written once per close in both modes | It is a fact, not a default; FR-07 | A second meaning for the value |
| S-4 | The web keys route's non-OK answer reading as "no key" is left as is | The fix changes every caller of a seam read; the consequence is one skippable flow | A report of the flow opening on a configured server. Fix: `getKeysStatus()` in `lib/storage.ts`, used by the launch check |
| S-5 | Entry-safe host, lazy body, exit drawn by the host | NFR-12, and the maps rule about a control that must always exist | Nothing foreseen |
| S-6 | **Reversed 2026-12-06, see S-20.** It read: steps are descriptor files discovered by `import.meta.glob`, off the entry chunk | It made a removable block a deletion that rewrote nothing. No block is removable any longer | n/a |
| S-7 | Two new predicates in `platformGates.ts`. **Its second half is reversed 2026-12-06:** it read "the Android step stays absent even if its location branch flips". The location step's predicate is now `showLocationControls()` and the ability to make the request, and names no platform | FR-10 and FR-71. The user's direction: the step exists exactly where the location controls do, Windows included, and a step that lagged behind its own controls would be the flow disagreeing with the app | The user wanting the step absent somewhere the controls exist |
| S-8 | The import moves whole into `lib/dataFileImport.ts`, computing its origin and firing its signal inside | Two callers cannot differ, and neither can forget the upload or the signal | Nothing foreseen |
| S-9 | Open Question 6: a read-only native command on the Mac | FR-25 true on the Mac, a re-run that does not offer a yes that does nothing, a true closing row; the cost is one command with no new reach | The measured check showing the read prompts or lists the app. Then the PRD's default: ask as if not asked |
| S-10 | Open Question 5: leaving is never blocked | The shared functions own their effects whole; the flow owns only what it shows, behind a run token | A stored result found partial after a close, which the order contract forbids |
| S-11 | After a yes, the permission's own state is shown wherever it can be read; the failure sentence only where it cannot | The step asked about the permission and keeps no position | The user wanting the failure line whenever no fix came |
| S-12 | The Mac's yes uses the existing `get_location` and discards its result; no request-only command | FR-33 already names it; a second delegate-holding command is the costlier native surface | The user wanting no fix computed on the Mac during setup |
| S-13 | `WebStorage.setApiKey` throws on a non-OK answer. Unconditional since 2026-12-06: the keys step ships | FR-59 cannot be true on the web version otherwise; Settings gains a true failure line | The user preferring today's silence, which would leave FR-59 false there |
| S-14 | No document scroll lock; `overscroll-behavior: contain` on the flow's scroller | No page-level side effect to tie to anything | A measured visible effect of the hidden tab scrolling |
| S-15 | The top-reachability rule is a layout rule for every step, held by a source guard and a real-engine leg | Idea `5d386ebd` recurs wherever a centered flex scroller overflows | Nothing foreseen |
| S-16 | The exit means the same thing in the loading and failed states: close and write the marker | One control, one meaning; setup is one press away in Settings | The user wanting a failed load to reopen at the next launch. Then the failed state's exit skips the write |
| S-17 | **Withdrawn 2026-12-06.** It read: the two key rows on the closing step are core, not block H's | There is no block H to separate them from. The key rows come from `setupSummary.ts` like every other item's | n/a |
| S-18 | Existing harnesses keep their dismissal helper; the dialog's name is single-sourced and compared, not restated | The helper's readiness signal still holds for the host | The host arming Escape anywhere but the effect that moves focus in |
| S-19 | The security gate gains the two existing scan modules the import relies on | The declaration is checked on the module that holds the scan, file by file | Nothing foreseen |
| S-20 | The steps are one literal array in `setupSteps.ts`, and its order is the flow's order. No `order` field, no glob, no descriptor files (2026-12-06) | The order is the user's and fixed (FR-09); both formerly removable steps are fixed; one array is read in one place, type-checked, and visible to the entry-chunk walker | Steps becoming removable per build again |
| S-21 | The Windows location step reads no state on arrival and adds no native code; a yes is a second caller of `get_location`, and the run's own answer is what the step and the closing row show (2026-12-06) | A read's one required property, that it raises no prompt, cannot be measured by anyone in this build, and being wrong would prompt before a yes where no agent would see it. Not reading costs one extra offer of a yes on a re-run | Someone with a Windows machine confirming a prompt-free read on Windows 10 and a current Windows 11. Fix: a twin of `location_authorization` in `location_windows.rs` |
| S-22 | The flow adds no rule of its own and no read of iCloud before the yes to iCloud Sync or to Sync API keys. A file or key already on the device gets what Settings gives it. Amended in the follow-up of 2026-12-06: it first also said "no warning mechanism"; option A of section 6.6 was chosen, so the step says one conditional sentence before each yes, the file's and the key's (S-26), and options B and C were declined | FR-79 as amended, and Out of Scope. A sentence from this device's own state costs copy and one piece of run state; a read of iCloud before the yes would change what the app does while sync is off and could affirm but never deny | The user wanting the step to name what iCloud holds, which is option B or C and re-enters this stage and the security review |
| S-23 | The two essentials are one constant, and every needed or optional mark is computed from it and drawn by one component (2026-12-06) | FR-72: exactly two things are needed, the same two words everywhere, and nothing else can be marked needed by a copy edit | A third essential, which would be the user's decision |
| S-24 | A closing row and a step's status have five states, and "arriving" and "not known" are read from the iCloud store's existing fields with its existing words (2026-12-06) | FR-39 and FR-74: with the files and keys ahead of the iCloud step, what has not landed yet must never read as missing. No new sync state and no edit to the controller | A sync state Settings shows that the readings cannot express |
| S-25 | `requestLocationPermission` takes the same platform arms as `getCurrentLocation`, the Android arm included (2026-12-06). **Amended at the sign-off:** it first called that arm dormant and unreachable as shipped. The user decided that Android gains location in this build, so the arm is live once the flip commit lands | FR-71 rests on "a yes makes the request the controls make". Because the arm was already written to that rule, the flow needed no change when Android gained its location controls (FR-88) | A different request than the WebView's own being chosen for Android, which would change both functions together |
| S-26 | "Earlier in this run" is two in-memory sets of slot names held by the flow's body, filled by the body's own wrappers around the shared import and save, and never stored. A pending import counts, and so does a key saved by the detour's action (the follow-up of 2026-12-06) | FR-79 as amended. The body does the bookkeeping because the step that started an import may be gone when it settles; a pending import counts because a yes can be pressed while it runs; nothing is stored because the PRD says the flow remembers nothing about a run (FR-07, NFR-10) | The sentence being wanted for any file this device holds, not only one from this run. Then the condition reads the file status the step already has and the sets go |
| S-27 | The action that goes to iCloud Sync is a detour held in three members of the body's navigation state. The step list is untouched; from the iCloud Sync step reached that way Back and forward both lead to the step the action was pressed on; a detour left by Back with no answer records nothing (the follow-up of 2026-12-06, corrected to FR-82 the same day). **Amended at the sign-off:** when forward reaches the step again it is passed over only when nothing on it is left unanswered, which takes the third member (Sync API keys declined); and the detour state feeds labels as well as navigation, through two pure functions in `setupDetour.ts` | FR-82 as amended. The step left is where the result shows and where a hand import is still possible; the steps between are still met; FR-28 forbids asking again after a not now; and a yes that leaves Sync API keys unanswered still has something to ask, so the key steps' "later in setup" never points at a step that will not be met. Passing over is a rule on forward alone, so Back from the closing step still reaches the step, and no step carries a "done" value, so nothing passed over can read as answered | The user wanting the step always shown again after a detour, or never. One function changes, and QA-89's rows with it |
| S-28 | Location on Android is turned on by the branch constant the app already holds and by two manifest permissions, coarse and fine. No plugin, no native code, no dependency, and no capability, CSP or `http:allow-fetch` entry (the sign-off, 2026-12-06) | The user's decision, and FR-84 to FR-87. The WebView's geolocation is a web API answered inside the WebView by wry's client, so there is no IPC call, page-loaded host or service fetch to grant; and the geolocation plugin's Android module links Google Play services, which the F-Droid build cannot carry | The user's decision after the re-measurement (FR-89): no builder turns it back off. A wry or Tauri upgrade that changes the client's handler re-opens section 23.1's reading |
| S-29 | On Android the location step reads no permission state on arrival, and the closing row says setup did not ask in this run when no yes was given, as on Windows (the sign-off) | The WebView's permissions query cannot see Android's grant to the app, because wry tells the WebView to keep no decision; a native read needs Kotlin that FR-86 forbids; a trial request is the asking. Being wrong costs one press, which Android answers silently when the permission is already granted and which ends on the remedy when it is refused | FR-86 relaxed to allow one read-only native call, or a measurement showing the query tracks Android's grant at the floor version |
| S-30 | The flip lands as one commit from a held group: the constant, the two permissions, the guards' expected values, Help's Android passages and the policy's Android paragraph, after the user's yes to that paragraph. Everything committed before it is true with the branch at `'B'`, and every branch-dependent test mocks the constant to each value. Help rides in the group although Help is not held copy (the sign-off) | FR-91: the published-claims guard holds the policy's sentence to the manifest, so neither half can be on `main` alone, and the paragraph waits for the user. Help's sentences are true only with the flip, and the brief has them approved with the policy's as one statement | The user approving the paragraph before the flow is built. Then the group lands as soon as the flow's location step exists, and never before it, because the paragraph names setup |
| S-31 | The re-measurement takes FR-89's three readings on the Google APIs image, adds a fourth (a request with no position being sent), and repeats them on the AOSP image as a second reading that is recorded and decides nothing (the sign-off) | FR-89 names three. The fourth is the one case where the WebView, given no position by the platform, might look for one itself from the app's process. The AOSP image has no Google process, so a Google-bound connection there can only be the WebView's, and it shows whether the feature works with no Play services on the device, which is common among F-Droid's users. It decides nothing because its WebView is a different package from the Google image's | The AOSP emulator not booting within the day: recorded as not run, and not a blocker. Or the user asking that it decide |
| S-32 | The two key steps are two entries of the array rendering one shared component by slot, with one function for the forward control's label (the sign-off) | The user's decision (Open Question 7). One component, so the field, the save, the line and the detour's action cannot differ between the keys; a label function, so Not now, Save and continue, and Continue are a table a test walks | The keys returning to one step, which is the user's to decide |

## 23. Location on Android (added at the sign-off, 2026-12-06)

The user decided at the sign-off that the Android app gains location in this build (PRD section K, FR-84 to FR-93). The mechanism is not new: it is the one android-release's schema describes in its sections 4.6 and 5.3, written behind one constant at 1.0.53 and left off. This section says what this build changes to turn it on, what then changes on Android, the order it lands in, what is measured, and the pictures. The flow's own part is in sections 4, 6.2 and 6.7; the declaration is in section 14; the held copy is in section 17; the tests are in section 20.6.

### 23.1 The flip, file by file

**Two edits turn it on.**

| File | Edit |
|---|---|
| `frontend/src/lib/androidLocation.ts` | `ANDROID_LOCATION_BRANCH` goes from `'B'` to `'A'`. The type stays `'A' \| 'B'`, so the other arm stays compiled, mocked and tested (QA-92). Its header comment is rewritten: `'A'` is in force by the user's decision of 2026-12-06, and it names where the measurement record is |
| `src-tauri/gen/android/app/src/main/AndroidManifest.xml` | Two `<uses-permission>` lines join `INTERNET`: `android.permission.ACCESS_COARSE_LOCATION` and `android.permission.ACCESS_FINE_LOCATION`, and nothing else (FR-87). The comment block above them is made true: branch A is in force; both are declared because wry's chrome client asks for both at run time and Android refuses a permission the manifest does not declare; never background location, storage, media, camera or notifications |

**What needs no edit, and why.**

| Thing | Edit | Why |
|---|---|---|
| `frontend/src/lib/location.ts` | No code. Comments only | The Android arm exists: `getCurrentLocation()` returns `getCurrentLocationAndroid()` under `'A'`, before the iPhone arm, and `describeLocationError` already holds the Android sentence |
| `frontend/src/lib/platformGates.ts` | No code. One comment | `showLocationControls()` is already `!(isAndroid() && ANDROID_LOCATION_BRANCH === 'B')` |
| The capability files (`src-tauri/capabilities/*.json`) | None | The WebView's `navigator.geolocation` is a web API. The question it raises is answered inside the WebView by wry's chrome client, in Kotlin that ships in the wry crate; no Tauri command is invoked and nothing crosses the IPC bridge, so there is no permission identifier to grant. The geolocation plugin's two grants stay in `capabilities/ios.json` alone, and `mobile.json` still grants only the file dialog. The guards that pin every capability file to the one window stay green untouched |
| The Content Security Policy (`app.security.csp` in `tauri.conf.json`) | None | The policy governs what the page loads and connects to. A geolocation call loads nothing and opens no connection from the page. The app sets no `Permissions-Policy`, the document that asks is the app's own top-level origin, and none is added. `tauriCsp.test.ts` is green untouched |
| `http:allow-fetch` in `capabilities/default.json` | None | That scope lists the hosts the `lib/tauri/` services fetch through the http plugin. Finding a position is not a fetch by any service. `tauriHttpScope.test.ts` is green untouched |
| `MainActivity.kt`, any Kotlin, `build.gradle.kts`, `Cargo.toml`, `Cargo.lock`, `src-tauri/src/lib.rs` | None | FR-86. wry's `RustWebChromeClient` already holds `onGeolocationPermissionsShowPrompt`, and its webview already enables geolocation. Read at the pinned wry (0.55.1): the client asks Android for both permissions when the app does not hold both, and answers the WebView with the result and with "do not keep this decision". The geolocation plugin stays an iPhone and iPad dependency |
| `androidReachableCalls.test.ts` | Nothing beyond section 6.5's rows | On Android both location functions return from the Android arm before any native call |

What the reading of wry's source cannot show is that the built APK behaves as the source reads. That is QA-99's first job, on the emulator.

**The guards that pin it or move with it.** Each was read at this stage.

| Guard | What it does today | What changes in the flip commit |
|---|---|---|
| `androidProjectPins.test.ts` | Reads the real constant and requires the manifest's permission set to equal the set for that branch; goes red on any other permission. Its title says "INTERNET only under B" | No logic. It is what makes the constant and the manifest one edit: either alone is red. The title and the header comment are reworded for the branch in force, and QA-96's fixture rows are added if the existing guard-the-guard rows do not already cover each of them |
| `androidPolicyPublishedClaims.test.ts` | Holds the policy's "requests no location permission", in both files, to a manifest with no location permission | The row is replaced, in the policy's own patch (P8): the new paragraph's claim is held to a manifest whose location permissions are exactly the two, with no background one. Its header comment is rewritten. This guard is why the policy paragraph and the manifest cannot be on `main` apart (FR-91) |
| `androidReadings.test.ts` | Its location row reads the real constant and asserts that on Android `getCurrentLocation` rejects as unavailable and invokes nothing | Rewritten for `'A'`: on Android it calls the WebView's geolocation once and invokes no native command and no plugin. The `'B'` reading stays covered where the constant is mocked |
| `platformGates.test.ts` | "is false on Android under branch B", read from the real constant | Rewritten to assert true on Android as committed; a row that mocks `'B'` keeps the other reading |
| `location.android.test.ts` | Mocks the constant both ways. Its titles call `'B'` the default | Titles only |
| `statementsPublishedClaims.test.ts` | Pins the code line that gates Plan's location request on `showLocationControls()` | The assertion stands, because the line does not change. Its comment names branch B and is reworded |
| `WeatherForecastPanel.test.tsx` | Mocks the predicate | Comments only |
| `fdroidRecipe.test.ts`, `fastlaneMetadata.test.ts`, `tauriCsp.test.ts`, `tauriHttpScope.test.ts`, `singleWebviewInvariant.test.ts` | | Untouched and green. The picture sets still hold six frames each |

The Engineer runs the full vitest suite in the scratch copy with the group applied. Any other row that goes red there read the committed constant without this stage finding it: it joins the group and is named in the build's record.

**Every sentence that says branch B is in force, and whose it is.** Line numbers are as read on 2026-12-06 at commit `5c97bc74` and will drift, so each is found by its words. The rule for all of them: a comment that describes branch B conditionally ("under branch B the control is absent") is still true and stays; one that says B is in force, shipped or the default is rewritten.

*The Engineer's, in the flip commit (code-adjacent):*

1. `frontend/src/lib/androidLocation.ts`: the header comment.
2. `frontend/src/lib/platformGates.ts`: the comment above `showLocationControls()` (lines 55 to 63).
3. `frontend/src/lib/location.ts`: the comments at the Android sentence (lines 50 to 56) and at the Android arm (line 163).
4. The manifest's comment block.
5. `frontend/src/components/Settings.tsx` (line 2466), `WeatherForecastPanel.tsx` (lines 356 to 357, 528, 536), `MapExplorer.tsx` (line 1935), `targets/TargetsAnchorChooser.tsx` (line 60).
6. Tests: the comments and titles named in the table above, and `androidReachableCalls.test.ts` (lines 295 to 297), whose gate does not change.
7. `docs/HELP.md`'s Android passages (P9).
8. `.claude/rules/*.md`: none says the Android app has no location, so none is corrected. `media-embeds.md` and `security.md` each gain the one sentence of section 14, and `security.md`'s `paths` gain the two globs of section 15.

The Engineer ends with a search for "branch B", "in force", "not on Android" and "no location" across `frontend/src`, `src-tauri`, `docs`, `ACCESSIBILITY.md` and `.claude/rules`, and records what each remaining hit says and why it stands.

*The Chronicler's, at the close (records):*

1. `ROADMAP.md`, the Android follow-ups, item (2): the re-measurement it asks for was run and the flip it describes was made. The item is closed with a pointer to the record.
2. `DECISIONS.md`, the 1.0.53 entry "The geolocation plugin is iOS-only, and Android has no location controls (branch B)": its first half stands. Its second half gets a dated line saying its reversal happened at this version, and a new entry holds FR-89's record and what the user decided.
3. `CLAUDE.md` and `AGENTS.md`: neither says branch B is in force, so neither has a sentence to correct. `CLAUDE.md`'s line that the Android sentences about Google are re-opened only by the release skill's WebView re-measure stays true as written. A rule this build earns enters there as one or two sentences with a pointer, as that file requires.
4. The release skill's Android section: its sentence naming "the permission set of the current location branch" stays true as written. Its WebView re-measure sentence takes the major version this build measured and says that the measurement now includes a position fix. Its emulator-check list gains the location press.
5. `RELEASE_LEDGER.md`: this version's Android sentence, with the permission change (section 18).
6. The records under `pipeline/android-release/` are that run's history and are left as written.

### 23.2 What changes on Android, surface by surface

The PRD names five controls and two things that followed their absence. This is every caller of `getCurrentLocation`, every read of `showLocationControls()`, and every read of `ANDROID_LOCATION_BRANCH`, traced at this stage, with what each does on Android before and after the flip.

| Surface | Where | Under `'B'` | Under `'A'` | Can it ask without a press on it |
|---|---|---|---|---|
| The Map Explorer's location button | `MapExplorer.tsx`, the locate handler and the button | Absent | Present. A press asks; on Hotspots, Nearby Lifers and Media Targets it also runs that view's search when no center is set, as on every platform | No |
| Use my location, in the Map Explorer's filters | `MapExplorer.tsx` | Absent | Present, the same handler | No |
| Use my location, on Settings' Default Location card | `Settings.tsx` | Absent | Present | No |
| My location, in the Targets chooser | `targets/TargetsAnchorChooser.tsx`, `lib/targets/useDistanceAnchor.ts` | Absent | Present. It becomes the chooser's first option, so the chooser's first focus target changes | No |
| The Weather tab's Current | `WeatherForecastPanel.tsx` | Absent | Present | No |
| The Weather tab's Plan, pressed with no place chosen | `WeatherForecastPanel.tsx` | The place stays empty | It asks for location to fill the place, as on every platform. On a first use this is what raises Android's dialog. A refusal or a failure leaves the place empty | It asks on a press of Plan, which is not labeled as a location control. This is the one surface where Android's dialog can come as a surprise, and Help and the policy both say today that it does not ask on Android: both sentences are replaced (P8, P9) |
| The Weather tab's introductory sentence | `WeatherForecastPanel.tsx` | The Android variant | The sentence every platform shows | Not applicable |
| The Android refusal sentence | `describeLocationError` in `lib/location.ts` | Unreachable | Shown wherever a request fails: the Map Explorer's note, the Weather tab, the Default Location card, the Targets chooser, and the setup step | Not applicable |
| The setup flow's location step and its closing row | Sections 4, 6.2, 6.7 | Absent; total 6 | Present; total 7 | No |
| The Map Explorer's landing from a widget or alert link | `MapExplorer.tsx`, which asks for a position when a link lands with none saved | Not reachable on Android | Not reachable on Android. A link arrives only through the link controller, which `App.tsx` imports only where `widgetsSupported()` holds, and the Android manifest declares no URL-scheme intent filter. The flip changes neither | No |
| The Alerts controller's location read | `lib/alerts/alertsController.ts` | Never constructed: `alertsSupported()` is false on Android | The same | No |
| Home-screen widgets | Native iPhone and iPad code | Do not exist on Android | The same | No |

`ANDROID_LOCATION_BRANCH` itself is read by `platformGates.ts`, by `location.ts` and by tests, and by nothing else. Every component reads the predicate.

So the flip changes seven things a user can meet on Android beyond the flow's step: the five controls, Plan with no place chosen, and the Weather tab's sentence. It makes one sentence reachable and moves one focus target. Nothing asks at launch, on opening a tab, or from the background, because every request sits behind a press, and nothing that asks on its own elsewhere (a widget refresh, an alert check, a link landing) exists on Android. QA-92 holds the "no request without a press" half in vitest and QA-99 looks for a dialog at launch on the emulator.

What a position then does is what it does on every platform, and the policy's first "Your Location" paragraph already says it: it stays on the device, it is sent to eBird, OpenWeather or NOAA only when the user then runs a search or a lookup with it, and centering the map requests tiles for that area.

### 23.3 The landing order, and the held group

The published-claims guard holds the policy's Android sentence to the manifest, the policy paragraph is published copy that waits for the user's explicit yes, and the suite must be green at every commit. Those three together fix the order.

**1. What the Engineer builds and commits first.** Migration steps 1 to 5 of section 19, whole, with the constant at `'B'` and the manifest untouched. On `main` in that state: the Android flow has six steps and no location step; the policy's Android paragraph is true; Help's Android sentences are true; the four moving guards are green exactly as they stand. The flow already holds the Android arm of `requestLocationPermission` and names no platform, and every branch-dependent row mocks the constant to each value, so those rows prove the `'A'` behavior before `'A'` is committed.

**2. What sits in the held group.** `pipeline/first-run-setup-flow/held/android-location/`, prepared as soon as migration step 4 is in:

| Patch | Holds | Why it is held |
|---|---|---|
| `01-flip.patch` | The constant and its comment; the manifest's two permissions and its comment; the code-adjacent comments of section 23.1; the rows of `androidProjectPins.test.ts`, `androidReadings.test.ts`, `platformGates.test.ts` and `location.android.test.ts` that read or name the committed branch; QA-92's as-committed row; the one sentence each for `media-embeds.md` and `security.md` | It is not copy. It is held because it cannot be true on `main` before the policy paragraph is |
| `02-policy-android.patch` | P8 in `PRIVACY_POLICY.md` and `website/privacy.html`, with its row in `androidPolicyPublishedClaims.test.ts` | Published copy |
| `03-help-android.patch` | P9 in `docs/HELP.md`, with QA-105's row | Help is not held copy. Its Android sentences are true only with the flip, and they are shown beside the policy's so that the two are approved as one statement |
| `apply.sh` | Checks all three patches against the tree first and applies all of them or none; run again on a tree that already has them, it changes nothing and says so | So that no half can land |

Beside the group and outside it, each with its own yes: the policy's other passages (P1 to P4, one patch each, and the date line), the two pictures (P10), and P5 to P7 as before. P1 names Android, so the script refuses to apply it to a tree without the group. No harness file is in the group: the harness reads the constant (section 16).

Any one of the three patches alone leaves the suite red, which is the property that keeps them together: the flip alone, and the policy alone, each turn the published-claims guard red; Help alone turns QA-105's row red, because that row reads the committed constant.

**3. How QA runs against it.** In a plain copy of the tree in the session's scratch folder, made from the commit with `git archive` and not as a second worktree, so that no other worktree and no shared stash is touched. There QA applies the group with `apply.sh` and then:

1. runs the full vitest suite and `npm run build`, and the flow's harness with the Android configuration at slow frames (section 16);
2. builds the release-profile APK (the frontend build, then `scripts/android/build-apk.sh`), signed with a throwaway key kept in the scratch folder, under the release skill's emulator rules;
3. reads the Gradle dependency tree (QA-95) and the APK's permissions (QA-97);
4. runs QA-72 and QA-99 on the emulator;
5. takes the re-measurement (section 23.4);
6. takes the two pictures (section 23.5).

Steps 2 to 5 need the flip and migration step 4, not the whole flow, so they run alongside step 5 of section 19 and not after it; QA-72 and the flow's half of QA-99 wait for the flow. The hash of the copy's tree is recorded with every reading. When the group lands, the same paths are compared with the flip commit: if any file the Android build reads differs, the readings that depend on it are taken again.

**4. The stop.** After the checks and the measurement, and before the version stamp, the coordinator shows the user one page, named by its role and its port:

1. the policy's Android paragraph, before and after, rendered, as both files will have it (P8);
2. Help's Android sentences beside it (P9);
3. the lists of the re-measurement in plain words, and which of the two results applies (section 23.4);
4. the two pictures beside the published two, with every difference named (P10);
5. the other held proposals, as already planned.

On an explicit yes to the paragraph, `apply.sh` is run on `main` and its result is committed as one commit, the flip commit, together with whichever of the policy's other passages were approved and the date line. The pictures go into that commit or the next, on their own yes. If the user sends the paragraph back, it is redrafted, its guard's phrase follows it, the group is rebuilt and re-shown, and nothing lands. If the measurement owes a decision, the release stops here until the user has made it; no builder flips the branch back, removes a control or edits the Google sentences on the strength of the record (FR-89).

**5. Green before and after, and the release rhythm.** Before the flip commit `main` is green at `'B'`. The flip commit's own tree was run in full in the scratch copy before the yes was asked. After it: the version stamp (section 18), then `main` is pushed without the tag; the `Pipeline` run on that push is read green in every job, the real-engine shards included, where the flow's harness now walks an Android configuration with a location step; and only then is the tag pushed. A red run stops the ship and is never re-run: the fix is committed on top, and before the tag it costs no version. QA-103's check that no commit of the build has one half without the other is made on the pushed history before the tag.

One exposure is stated. Pushing `main` publishes `website/privacy.html`, so between that push and the release the published policy describes an Android build that F-Droid and GitHub do not yet carry. The same is true of P1 to P4 in every release, the window is the length of the ship, and the alternative (the code on `main` ahead of the policy) is the one FR-91 forbids.

### 23.4 The re-measurement (FR-89)

**Why it is taken again.** The measurement of 2026-10-03 saw the app's process hold a connection to a Google address during a position fix and could not say what made it. A later reading found the same shape at every cold launch with no location code involved: the WebView's autofill query. So the first reading proved nothing either way. This one is read by the method that told those two apart.

**The method,** which is android-release's (`pipeline/android-release/measurements/safe-browsing/README.md` and that run's decisions), unchanged:

1. *Where.* The emulator on the developer Mac and nothing else: the API 36 Google APIs image (the AVD `sr-api36-phone`), with host graphics, as a userdebug image so that `adb root` works, with `adb` addressed by serial.
2. *What is installed.* The release-profile APK from the scratch copy with the held group applied, signed with the throwaway key. The app ships with the WebView's Safe Browsing off and its metrics opt-out set, and both are left as shipped.
3. *What is recorded first.* The image; the WebView's package and version (the last measured major was 133); the signer of the build measured, named as the throwaway key and not the release signer.
4. *How a reading is taken.* From a stopped app with cleared data, started and waited for: every TCP socket on the device, with its process, pid and uid, sampled fifteen times two seconds apart (`sb-launch.sh`'s shape), while a capture on the device records DNS answers and TLS server names (`pcap-launch.sh`'s shape). The two are joined by address: a name is attributed to the app only when a socket owned by the app's uid, or by one of the isolated uids Android gives the WebView's sandboxed processes for that app, connected to an address that name resolved to in the same reading. `summarize.py` and `pcap-summary.sh` reduce each reading to names by process.
5. *The readings.*

| Reading | What is done | What it is for |
|---|---|---|
| 1. Idle cold start | Launch and touch nothing | The names seen at every launch. The autofill query belongs here |
| 2. The Map Explorer, no location request | The synthetic demo dataset seeded, no key entered, the Map Explorer's My Sightings view showing | The names the map itself asks for: the tile host |
| 3. A fix | As reading 2, with the emulator sending a fixed made-up point; the location button pressed; Android's dialog answered with precise and while using the app; sampled from before the press until thirty seconds after the pin | FR-89's question: what the app's own process asks for during a fix. My Sightings runs no search on a locate and no key is entered, so reading 3 differs from reading 2 by the fix and by tiles for the new center |
| 4. A request with no position (added by this schema, S-31) | As reading 3 with the permission granted and the emulator sending nothing, through the ten seconds to the timeout sentence | Whether the WebView, given no position by the platform, looks for one itself from the app's process. If anything is going to appear only when location is hard to get, it appears here |

**What counts as owing no decision.** In readings 3 and 4, every connection owned by the app is attributed to a name, and the only Google name among them is `content-autofill.googleapis.com`, which readings 1 and 2 also show. Any other name in them is one SnowRaven's own code is already known to ask for, which for these readings is the tile host.

**The two results, and both go to the user before the tag.**

1. *No decision owed.* The user is given the lists, reading by reading, in plain words. P8 stands as drafted, or its fourth sentence is tightened to what the record shows. The Android sentences about Google and `NonFreeNet` are untouched, and P11 closes as not owed (QA-101).
2. *A decision owed.* The record shows, from the app's own process during reading 3 or 4, a Google name other than the autofill query, or a connection it could not attribute to a name. The release stops before the tag. The user is given the same lists and what could not be explained, and decides what ships and what the policy says. P11 is drafted only then, from that decision.

In both, the branch stays `'A'` unless the user says otherwise: the record is evidence for what the policy says, never a switch a builder applies (the brief's Decision 14).

**Where it is written.** `pipeline/first-run-setup-flow/measurements/android-location/`: the scripts as run, the summaries, and one page with the image, the WebView's package and version, the signer, each reading's names by process, and the message that reported them, dated. `DECISIONS.md` takes the same facts at the close. Raw captures stay in the scratch folder and out of the tracked tree; the summaries are what is tracked, and they hold emulator traffic and no data of the user's.

**The AOSP image as a second reading: taken, recorded, and not deciding (S-31).** android-release's schema 4.6 described a run on the `default` image, which has no Google Play services, as "recorded, not a switch condition", and the first measurement never ran it. The PRD leaves it out and flags it. It is taken here, on the AVD `sr-api36-aosp`, readings 1 to 4, for two things the Google APIs image cannot show:

1. *Clean attribution.* With no Google process on the device at all, a Google-bound connection during a fix can only be the WebView's own. That is the sharpest form of the question the first measurement could not answer.
2. *Whether the feature works with no Play services.* A phone without Google's services is common among F-Droid's users, and the route was chosen because it needs none. If a fix does not arrive there, the user needs to know before the release says Android has location.

It decides nothing because that image's WebView is a different package and build from the Google image's, so a clean AOSP reading does not clear the Google WebView, and a name seen on the Google image is not excused by its absence there. If the AVD will not boot within the day, that is recorded as not run and is not a blocker.

**What the measurement cannot tell.**

1. It is an emulator, one image and one WebView version. A phone's vendor WebView, a later version, or a WebView served by a browser package can differ. The release skill's re-measure at each Android ship, when the image's WebView major is newer than the last one measured, now includes the fix.
2. The emulator's position is injected into the platform's GPS provider, so a fix arrives with no network lookup. Indoors on a real phone the platform may consult its network provider, which on phones with Google's services is Play services, in its own process. That is outside the app's process and outside what SnowRaven's own code does; the method lists other processes' connections separately, and the emulator cannot show what a real phone's would be. Reading 4 is the nearest it gets.
3. It says nothing of what Android, or any provider Android consults, does with a position request afterward. The policy describes SnowRaven's own behavior and names who finds the position.
4. An approximate-only grant, and Android versions below 12, are not measured as readings. QA-99 records what approximate gives, on API 36 alone.
5. A name is a name: the method shows that a connection was made and to whom, not what was sent.

### 23.5 The two pictures (FR-92)

**Confirmed by looking.** All twelve frames under `fastlane/metadata/android/en-US/images/` were opened again at this stage. `phoneScreenshots/1.png` (1080 by 2400) and `tenInchScreenshots/1.png` (2560 by 1600) are the Map Explorer's My Sightings view, with a row of round buttons at the bottom right: a share button and a fullscreen button, with Filters beside them on the phone, and no location button. With the flip that row gains the location button between them. Frames 2 to 6 of each set (Statistics, Calendar, Species Detail, Breeding Codes, Multimedia) draw no location control and are not retaken. The build looks at all twelve again when it runs, since another release may have changed one in between, and records what it saw (QA-104).

**The capture steps,** which are the release skill's (the 1.0.74 steps, `pipeline/recorded-names-in-splits-and-lumps/deployment.md`, part two), with what this retake adds:

1. The build is the release build of the tree with the held group applied: the frontend build, then `scripts/android/build-apk.sh`, with the tree hashed before and after to show nothing changed, signed with a throwaway key in the scratch folder.
2. The emulators are on the developer Mac, with host graphics and `adb` by serial: the tablet AVD `sr-api36-tablet` (Pixel Tablet, landscape, 2560 by 1600, light theme) for the ten-inch frame, and the phone AVD for the phone frame at the published size. Any older test install is uninstalled first.
3. **The data is the synthetic demo dataset and nothing else:** `website/tools/demo-data/`'s `ebird-backup.csv`, `ml-export.csv` and `metadata.json`, with a `settings.json`, seeded as root into the app's `data/` folder, every submission id in the made-up `S9` range, and no key entered. The stored backup is never used.
4. With the files seeded the app does not open on setup (section 2), so the frame is the Map Explorer and not the flow. No location permission is granted and the location button is not pressed: the frame shows the button, and no pin and no position.
5. The status bar reads 9:00 with full Wi-Fi and battery. The frame is the same screen at the same place in the published order, with no version number in it.
6. Each retake is set beside the published frame, and what differs is named before the user sees the pair: the location button, and anything else that has changed in the app since the published frame was taken.
7. On the user's yes each file replaces the one of the same name. Each set still holds six, and both are in the tagged commit, because F-Droid reads the folder there.
