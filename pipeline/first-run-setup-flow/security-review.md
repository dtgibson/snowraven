# Security Review: First-run setup flow

**Date:** 2026-12-06
**Feature:** first-run-setup-flow
**Stack:** frontend `react-vite-tailwind`, backend `python-fastapi`, native shell Tauri 2.11 (wry 0.55.1)
**Checklists:** `checklist-react-vite` (the closest match for `react-vite-tailwind`), `checklist-fastapi`, and the project's own `.claude/rules/security.md`, read whole
**Verification tier:** 2, Full weave (classify: copy, style, logic, interface, security-surface; triggers deletion-rename, ci-deploy, runtime-data; 120 files against base `5c97bc74`)
**Reviewed:** the branch at `a2787110`, the six uncommitted files in the working tree at 23:12, and the held Android location group as if it were landing
**Outcome:** PASSED WITH NOTES. No Blocking and no High finding. First-pass verdict: clear with named conditions. **Updated verdict after the second look (2026-12-07, the last section): the held Android group is clear to land on the user's yes, and the run folder is clear to commit.** F1, F2, F3, F6 and F7 are closed there; the statuses written in the first-pass sections below are as they stood on 2026-12-06.

---

## Deterministic scan floor

`weft-scope scan`, run twice (at the start and again at 23:12 with the uncommitted files present): `SCAN-RESULT findings=1 tool=grep+gitleaks`.

| Scan note | Disposition |
|---|---|
| `trust-boundary-touch frontend/src/lib/location.permission.test.ts` | Triaged, not a finding. It is the test file for the two new permission functions in `lib/location.ts`. Read with its subject: its rows hold "a read never asks", "a request resolves with the permission and nothing else", and that each arm of the request equals the matching arm of `getCurrentLocation`. No secret, no real coordinate. |

No secret and no dangerous pattern in the added lines. `gitleaks` over the run folder: no leaks.

---

## Summary

The branch adds a seven-step setup flow, moves the data-file import and the key save into two shared modules, adds a launch decision, and adds one read-only Mac command. Read line by line against the project's standing security rules, it keeps every existing control and adds no host, route, capability, policy entry, dependency or scan over file content. The one item that needs work before it lands is in the held Android group, not on the branch: the native location prompt answers any origin, and the copy of the patch in the run folder is still the version without the own-origin check. The run folder holds none of the user's own data and can be committed as it stands.

---

## Findings

### F1. The Android location prompt answers any origin (held group; still the pre-check version)

**Severity:** Medium
**Status:** Open. A condition on landing the held group. Not on the branch.
**Location:** `held/android-location/01-flip.patch` lines 718 to 720 (`LocationPromptClient.onGeolocationPermissionsShowPrompt`), lines 646 to 660 (`LocationPrompt.show`), lines 662 to 666 (`answered`).

**State of the patch.** The patch on disk was last written at 20:14 and has no origin comparison anywhere in it (no occurrence of `tauri.localhost` in the added Kotlin, no own-origin helper). It is the pre-check version. The Engineer's own-origin check has not reached the run folder, so the second look is still owed.

**What the code does.** `show(origin, callback)` decides from the app's permission state alone. Once Android has granted either location permission, the first branch runs `callback.invoke(origin, true, false)` for whatever origin Chromium names. wry's own handler, which this client sits in front of, makes no origin check either, so the patch does not weaken anything wry did; it carries the gap forward onto a permission the app did not hold before.

**Can another origin reach it today?** Not in the app as built, on these grounds, each read in the source:

- The app's only `<iframe>` (`components/MediaEmbed.tsx:171`) is not mounted on Android (`allowInlineMediaFrame()` is `!isAndroid()`), carries no `allow` attribute, and the policy's `frame-src` admits one host.
- Every external link the app draws is `target="_blank"` and is dispatched through `openNewTabLink` or the opener plugin's listener (`newTabLinkDispatch.test.ts` passes at HEAD). The setup flow's four links go through `SetupLink` and `OutboundLink` and are constants.
- `window.location` is used only for `reload()`.
- The script policy admits no remote script.

**The failure scenario.** The property above rests on frontend conventions, not on the native side. `src-tauri/src/lib.rs` installs no navigation handler, and wry's `shouldOverrideUrlLoading` defers to Tauri, which allows a top-level navigation by default. So one future anchor to an external page without `target="_blank"` (a library-drawn link in a map popup or an attribution is the likely shape) turns a remote page into the top document of the app's webview. If that page calls `navigator.geolocation`, the prompt client answers yes with no dialog, because the app already holds the permission. The remote page then reads the user's position. Before this group lands the same mistake costs nothing on Android, because the app holds no location permission.

**Recommended fix (the checklist for the second look).**

1. In `LocationPromptClient`, or at the top of `show`, compare the origin to the app's own before any branch. Parse it and compare scheme, host and port exactly (`http`, `tauri.localhost`, default port). Never `startsWith` or `contains`: `http://tauri.localhost.example.org` begins with the app's origin. Allow for the trailing slash Chromium can pass.
2. Answer a foreign origin with `callback.invoke(origin, false, false)`. Do not drop the callback and do not forward it to wry, which would grant it.
3. The comparison runs before the `asking` branch too, so a foreign origin never joins `waiting` and is never answered by `answered()`'s loop.
4. Guard rows in `androidProjectPins.test.ts` for the comparison's exact expression and for the refusal statement, with a guard-the-guard that a `startsWith` form goes red.
5. Read the origin constant from the same place the `srAndroid` listener's allowlist uses, or pin the two equal, so the app has one statement of its own origin.

### F2. Three bodies of the prompt are not pinned, and one of them holds the `retain` flag (held group)

**Severity:** Low
**Status:** Open. Rides with F1.
**Location:** `held/android-location/01-flip.patch` lines 647 to 654 (the granted branch and the waiting-refusal branch of `show`), 671 onward (`resumed`); the rows at lines 236 to 290 pin the four conditions and `answered()` whole, not these bodies. This is test-report finding 7, read here for its security content.

**Failure scenario.** `tauri android init` overwrites `MainActivity.kt`, and the release skill restores the prompt by hand. A restore that writes `callback.invoke(origin, true, true)` in the granted branch passes every row. `true` in the third place tells the WebView to keep the answer for that origin in its own table, beyond the page's lifetime. An origin stored there is answered from the table, so the app's client stops being where the decision is made: a check added later, F1's included, does not apply to an origin already stored, and with the pre-check version that can be any origin that was once answered yes.

**Recommended fix.** Pin the granted branch and the waiting-refusal branch as whole statements, as `answered()` is pinned, and add a row that no `callback.invoke(` in `MainActivity.kt` ends in `, true)`. Pin `resumed()` whole.

### F3. The install fails open, silently (held group)

**Severity:** Low
**Status:** Open. A follow-up; does not gate the group.
**Location:** `held/android-location/01-flip.patch` lines 602 to 605.

**What happens.** `onWebViewCreate` posts a block that wraps `webView.webChromeClient` when it is non-null. Read against wry 0.55.1's source (`main_pipe.rs`: `setWebView`, then `setWebChromeClient`, in one main-thread task), the posted block runs after wry has set its client, so the wrap takes. If a wry upgrade moves the order, or sets its client later, the `?.let` finds nothing, no error is raised, and wry's own handler answers every request: the refusal loop returns and any origin check from F1 is absent, with every guard row green, because the rows pin the Kotlin's shape and not wry's behavior.

**Recommended fix.** One guard row that reads wry's version from `src-tauri/Cargo.lock` and fails on a change, with a message naming the re-check (the install order in `main_pipe.rs`, and one emulator refusal). A sentence in the release skill's Android section beside the existing WebView re-measure. The existing rule that a Tauri bump on the 2.11 line pins every `tauri-*` crate is where it belongs.

### F4. `location_authorization` is registered and callable while its frontend switch is off, and its no-prompt property is unmeasured

**Severity:** Low
**Status:** Accepted as built, with a condition on a later change.
**Location:** `src-tauri/src/location.rs:169`, `src-tauri/src/lib.rs:240`, `frontend/src/lib/macLocationRead.ts`.

**What it is.** A macOS-only command with no argument that returns one of four fixed words. It writes no file and keeps no session. `MAC_LOCATION_READ` is `false`, so no shipped code path calls it, but an app command sits outside Tauri's permission system, so any script running in the main window can. That needs script injection first, which the policy and the absence of any HTML sink in this diff make unlikely, and the answer is one word about a permission.

**The open part.** That creating a `CLLocationManager` and reading `authorizationStatus()` shows no prompt is Apple's documented behavior and was not measured on this Mac. The frontend constant exists for that reason.

**Recommended.** Keep it. Before `MAC_LOCATION_READ` becomes `true`, the user-performed check that arriving on the Location step shows no macOS prompt is recorded first. `androidReachableCalls.test.ts` already holds the command to macOS and to one call site.

### F5. A failed keys read on the web version reads as "no key" (schema S-4, a recorded non-action)

**Severity:** Low
**Status:** Accepted as recorded. My ruling: acceptable.
**Location:** `frontend/src/lib/storage.ts:420` to `425` (`WebStorage.getApiKey` returns `null` for a non-OK answer), `frontend/src/lib/setup/setupLaunch.ts:46` to `48` and `57` to `59`.

**Failure scenario.** On a web or Pi install with keys saved, no files and no marker, a 500 from the keys route while the file-status route answers lets the flow open once. FR-04 as worded (a read that rejects keeps the flow closed) holds: a rejected key read or file-status read gives `stay-closed`.

**Why it is acceptable.** Nothing secret is shown, nothing is removed, nothing is asked without a press, and the flow is skippable. The cost is a false "no key saved" line during a server fault, and a user who retypes a key they already have. The decision is written with its evidence, its reversal condition and its fix (`getKeysStatus()` on both transports that throws on a non-OK answer), which is the form the project's rule asks for. The fix belongs in the idea inbox as a follow-up, because it changes what every caller of `getApiKey` sees.

### F6. A key-shaped made-up value in a published harness

**Severity:** Informational
**Status:** Open, optional.
**Location:** `website/tools/verify/verify-setup-flow.mjs`, the `KEYS` constant (line 986 at HEAD) and the device id (line 214 at HEAD).

Both values are made up. Compared by presence against the two stored keys: no match, and neither stored value occurs anywhere in the branch diff or the run folder. `gitleaks` does not flag them. A 32-character hex value in a published file can still draw a report from an outside scanner, so an obviously fake value (a repeated pattern that still passes the app's own shape check) would be quieter. Not required.

### F7. Two held rule sentences state more than was measured

**Severity:** Informational
**Status:** Open, wording.
**Location:** `held/android-location/01-flip.patch` lines 17 and 26 (the sentences added to `media-embeds.md` and `security.md`).

Both say a third-party frame on Android "would inherit the app's location grant". By specification a cross-origin frame cannot ask for location unless its `<iframe>` carries `allow="geolocation"`, and nothing here measured the Android WebView either way. The rule's conclusion (mount no third-party frame on Android) is right and already holds. Recommended wording: the native prompt answers from the app's permission state, so a frame that was allowed to ask would be answered yes; and once F1 lands, name the origin check as the control.

### F8. The widget link beneath the flow (the one read schema section 14 asked for)

**Severity:** Informational
**Status:** No action. Existing behavior, unchanged by this build.
**Location:** `frontend/src/App.tsx:475` to `483`, `frontend/src/components/MapExplorer.tsx:1696`.

On iPhone and iPad a cold widget link is taken alongside the launch decision and applied to the tab beneath the flow. A view link without the Default Location marker lands by calling `getCurrentLocation()`, so a user who adds the widget before first launch and taps it can see the system location prompt while the flow's first step is showing. It is the user's own tap, it is what happened beneath the Welcome screen, and the flow's own code asks nothing without a press (QA-21, and `requestLocationPermission` has one caller, the Location step's handler). The flow's sentence "nothing is turned on unless you say yes" stays true, since the prompt is itself the question. Recorded so the with-link case is no longer "not established".

### F9. The key field shows what is typed

**Severity:** Informational
**Status:** No action. Parity with Settings.
**Location:** `frontend/src/components/setup/steps/ApiKeyStep.tsx`; `frontend/src/components/Settings.tsx:1002`.

Both fields are `type="text"`. The flow's field is cleared after a save, the value lives only in the field's state, becomes a boolean in `useSetupStatus`, and appears in no message, announcement, attribute or log (`apiKeySave.test.ts`, "the key goes nowhere but the write"). No measurement picture in the run folder shows a typed key.

---

## The run-folder scan

**Why.** The repository is public, and a tracked file carries none of the user's own data. The scan ran before the folder's first commit, and again at 23:12 on the folder as it then stood.

**Method.** A scanner written for this review, kept in a scratch folder outside the repository, walks every file under `pipeline/first-run-setup-flow/` (166 files: text read as UTF-8, PNG metadata chunks parsed) and compares it with `data/ebird-backup.csv` (21,856 rows). Detectors, with the size of each set drawn from the backup:

| Detector | Set |
|---|---|
| Submission ids | 3,300 |
| Location ids | 530 |
| Place names of ten or more characters | 512 |
| Macaulay catalog numbers | 2,173 |
| Comment text, 24-character windows | 143,732 windows from 7,909 comments |
| Species with a date; species with a year and a region | 291 species |
| Coordinate pairs at two decimals | 405 cells |
| Region-set overlap (counties and states) | 39 and 8 |

**The control.** Planted in a scratch copy of the folder, never in the folder itself, in formats read from the target files with the digits masked (the logs' coordinate form, their ISO date form, the prose's month-day-year form): nine lines in a log, one line in `decisions.md`, one `tEXt` chunk in a PNG. Every detector kind hit: submission id 2, location id 2, place name 6, coordinate pair 2, comment run 2, species with date 2, species with year and region 1, catalog number 1, PNG metadata 1. The copy was then deleted.

**Result on the real folder.** One hit: `prd.md:334`, kind comment-run, length 24, a run of common English words in the PRD's own sentence that also occurs in 49 comment cells of the backup. It is the minimum window and ordinary prose. Disposition: coincidence, not the user's data. No submission id outside the made-up `S9` range, no PNG metadata chunk, no region-set overlap. The branch diff's added lines (14,808) and the `website/` diff went through the same scanner: no hit.

**Separate searches.**

| Looked for | Result |
|---|---|
| Tailnet host suffix | None |
| Home-folder path | None |
| The user's email | None |
| The user's name | Only inside the public app id |
| Device names | None (one substring match inside an ordinary word in an already tracked rule line) |
| Emulator or adb serials | Only the emulator's generic default serial, as a script default |
| Keystore paths | Only a toolchain folder written with `$HOME`, context lines of the already public release skill, and statements that the release keystore was not read |
| Anything key-shaped | `gitleaks`: none. The two stored keys, compared by presence without printing: 0 occurrences in the folder and 0 in the branch diff |

**Measurement logs.** Read for identifiers. They hold the emulator's NAT addresses, public provider addresses and host names (the map tiles, eBird, Google's autofill and update hosts), app uid numbers, virtual-device names and emulator image fingerprints. No account identifier, advertising id, hardware address, serial or network name. The one coordinate is the made-up point the emulator was set to. No raw capture file is in the folder.

**Pictures.** The two `*.published.png` files under `held/android-location/pictures/` are byte-identical (SHA-256) to the committed F-Droid images. My own pixel difference between each new picture and its published one matches the group's account: on the phone the button row and a small patch of map, on the tablet the button row. The pictures and all 23 measurement screenshots were viewed: the synthetic demo dataset around New York, the flow's steps, Android's own dialogs, the generic file name the demo import uses. No row of the backup lies within one degree of the pictures' map center. They were captured from the demo dataset.

**Files to trim or keep out:** none.

**Limit of the scan's reach.** It covers the folder as it stood at 23:12. A file added or changed after that (the Engineer's final patch, a new log or picture) is not covered and needs the same pass before it is committed.

---

## What could not be reviewed, and why

| Item | Why | What stands in for it |
|---|---|---|
| The Engineer's own-origin check | Not in the run folder at review time | F1's checklist; the second look on the final diff |
| The Engineer's last commit | Not landed: HEAD is still `a2787110` | I read the six uncommitted files as they stood at 23:12: the Alerts step's Notifications sentence, a polite live-region line withdrawn once its answer is in, their tests and two harness checks. No security content. A commit that differs from that working tree is unreviewed |
| The held group, built and run | I read the patch and wry's source and did not apply it; no emulator was used, by the brief | The Tester's emulator evidence (QA-95 to QA-99, the readings) |
| A cross-origin frame asking for location in the Android WebView | Not measurable without a device or emulator run | The specification, and the fact that the app mounts no frame on Android |
| That the Mac command prompts nothing | Needs a look at a real macOS prompt state | `MAC_LOCATION_READ` is off; F4's condition |
| The Macaulay export as a scan target | No `ml-export.csv` exists in the repository's `data/` folder | The backup's catalog-number column (2,173 ids) and the name and email searches |
| The backend, line by line | No backend file is in the diff | The fastapi rows below record the unchanged surface and what this build's callers still send |

---

## Checks Performed

### The brief's seven areas

| Check | Result |
|---|---|
| 1. Android: any origin answered from the app's permission state | Finding F1 |
| 1. Android: a frame or navigation reaching `navigator.geolocation` from another origin | Pass today (no frame on Android, links leave the webview); the native side does not enforce it, see F1 |
| 1. Android: the front client keeps every wry handler | Pass. 26 of 26 `WebChromeClient` methods of compileSdk 36 forwarded; pinned by name, arity and expression; file chooser exercised by QA |
| 1. Android: what survives `tauri android init`, and whether the guard is real | Pass for shape (statement-level pins, release skill's restore step updated in the patch). Findings F2 and F3 for the unpinned bodies and the silent fall-through |
| 2. Two manifest permissions and nothing else | Pass. Coarse and fine only; no background permission; no Gradle, Cargo or package change in the diff or the patch |
| 2. `location_authorization`: exposure, window scope, no prompt, unused while off | Pass with Finding F4. macOS only, reachable from the app's one window, four fixed words |
| 2. The Windows step as a second caller of `get_location` | Pass. `await invoke('get_location')` is settled and never bound; no coordinate enters the outcome type |
| 3. `dataFileImport.ts` keeps every `uploadGuard` refusal | Pass. Name, size, content, in that order; the only caller of `refuseByContent` and `storage.writeFile` (`importSingleSource.test.ts`) |
| 3. The files epoch fires on every save; a refusal stores nothing | Pass. One `notifyFilesChanged()` after the write and resets; every refusal returns before any write or signal |
| 3. No key value in an error, log, attribute, announcement or fixture | Pass. `WebStorage.setApiKey`'s message carries the slot and the status; `apiKeySave` returns a fixed line; fixtures are made up (F6) |
| 3. Every web write spreads `APP_REQUEST_HEADERS` | Pass. `setApiKey` still does; no new write site |
| 4. An unreadable status keeps the screen closed (FR-04) | Pass for a rejected read |
| 4. Schema S-4 as recorded | Finding F5, accepted |
| 5. No new scan over file text | Pass. One regex in the new modules, over the app's own copy; loops run over fixed lists |
| 5. No new host, route, capability or policy entry | Pass. `tauriCsp.test.ts` and `tauriHttpScope.test.ts` pass; no change under `src-tauri/capabilities` or `tauri.conf.json`; no backend file |
| 5. Hrefs and ids | Pass. Four constant https links through `OutboundLink` and `openNewTabLink`; ids are static literals; file names render as escaped text |
| 6. Nothing read from iCloud before opt-in | Pass. `icloudActions.enable` and `enableKeys` run only on a press |
| 6. The iCloud detour keeps run state in memory only | Pass. `DetourState` is module memory; nothing written |
| 7. `website/tools/verify/` carries no host name, home path, key, token or real data | Pass, with F6 |
| 7. `.github/workflows/pipeline.yml` | Pass. One matrix entry and its 45-minute bound; nothing else |

### Project standing checks (`.claude/rules/security.md`)

| Check | Result |
|---|---|
| A DOM id or ARIA reference is keyed on an index, never on file content | Pass |
| Scheme gate on any href from outside | Pass. No href in the diff comes from data |
| A new scan over untrusted text is declared with its linearity argument | Pass. None added; schema section 14 says so and the code agrees |
| Rule `paths` extended for every file a rule governs | Pass. Eleven globs added to `security.md` (the two shared modules, the scan modules they rely on, `lib/setup/**`, the location modules, `platformGates.ts`, `components/setup/**`) |
| Command registry guard | Pass. `androidReachableCalls.test.ts` updated for two `get_location` sites, three geolocation plugin sites and the new command |
| Single-webview invariant | Pass. `singleWebviewInvariant.test.ts` passes; no window or webview constructor added |
| Storage through the seam; no `localStorage` for state | Pass |
| A secret never in an error | Pass |
| Stylesheet: no control removed | Pass. 130 declaration blocks added, every one under a `sr-setup` selector; 3 removed, all the retired Welcome panel's |
| Run-folder scan with a planted control | Pass. One coincidence hit, dispositioned |
| The guard suites named above, run at 23:10 on the working tree | Pass. 13 files, 399 tests |

### React + Vite checklist

| Check | Result |
|---|---|
| No API keys, tokens or secrets in any source file | Pass |
| Only `VITE_` variables used client-side | Pass. The diff adds no environment read |
| `VITE_` variables hold only non-sensitive values | Pass. None added |
| `.env` and `.env.local` are ignored | Pass. `git check-ignore` confirms `backend/.env` |
| No credentials in `vite.config.ts` or committed config | Pass. Unchanged by the diff |
| All API calls go through the configured backend or seam | Pass. The flow calls `storage.*` and the two shared modules only |
| API base URLs are not hardcoded | Pass. No new request URL |
| API errors handled without raw detail shown | Pass. Fixed sentences; the status code only |
| Requests carry the appropriate headers; no bearer token in `localStorage` | Pass. `APP_REQUEST_HEADERS`; the app has no bearer token |
| Auth tokens in httpOnly cookies or memory | Pass. Not applicable: no accounts or sessions exist |
| Logout clears all auth state | Pass. Not applicable |
| Protected routes redirect | Pass. Not applicable |
| Token refresh handles expiry | Pass. Not applicable |
| No `dangerouslySetInnerHTML` with unsanitized input | Pass. None in the diff |
| URLs from input or outside data validated before `href` or `src` | Pass. None used |
| Inputs that affect navigation or state validated first | Pass. The key is trimmed and refused when empty; a file goes through the three refusals |
| No known vulnerable packages | Pass. `npm audit --omit=dev`: 0; no manifest or lockfile change in the diff |
| Direct dependencies current and supported | Pass. Unchanged by the diff |
| No unused dependencies | Pass. None added |
| Source maps not deployed | Pass. `vite.config.ts` sets none; unchanged |
| No console log of sensitive data | Pass. The diff adds no console call outside tests |
| No development-only path in the production build | Pass. The one dev arm (`dev-mode` on a desktop dev build) makes no request and is reached only under the existing dev check |

### FastAPI checklist

No backend file is in the diff. Each row records the unchanged surface as this build's callers meet it.

| Check | Result |
|---|---|
| Protected endpoints verify a credential | Pass. Unchanged; the app has no accounts, and writes are held by the app-request header |
| JWT library, secret, expiry | Pass. Not applicable: no tokens |
| Role checks at the endpoint | Pass. Not applicable |
| API keys hashed before storage | Pass. Not applicable as written: the stored keys are the user's own third-party keys, which must be sent onward, kept in their own install. Unchanged |
| Parameterized queries | Pass. Not applicable: no database |
| No input to `eval`, `exec`, `subprocess`, `os.system` | Pass. Unchanged |
| File paths from input sanitized | Pass. Unchanged; the flow sends a slot, never a path |
| Safe XML parsing | Pass. Not applicable |
| Dependencies pinned | Pass. Unchanged |
| No known vulnerable packages | Pass. Unchanged by this build; not re-audited here |
| No unused dependencies; no dev dependencies in production | Pass. Unchanged |
| Request bodies validated | Pass. Unchanged |
| Query and path parameters typed | Pass. Unchanged |
| Uploads validated by content | Pass. The web caps are twinned with the backend; the flow's import uses the same route and refusals as Settings |
| Request size limits | Pass. Unchanged (`_MAX_BYTES` and the upload caps) |
| Generic 500s; no stack traces | Pass. Unchanged |
| Validation errors without internals | Pass. Unchanged |
| Database errors not returned | Pass. Not applicable |
| Debug mode off in production | Pass. Unchanged |
| Secrets in `.env`, not hardcoded | Pass. Unchanged |
| `DATABASE_URL` in `.env` | Pass. Not applicable |
| No credentials in a committed file | Pass. Scan floor and `gitleaks` |
| `.env` ignored | Pass. Verified |
| Production and development secrets differ | Pass. Not applicable: each install holds its owner's keys |
| CORS origins explicit | Pass. Unchanged |
| Security headers | Pass. Unchanged |
| HTTPS in production | Pass. Unchanged; the flow's plain-HTTP configuration asks for no location, which is the browser's own rule |
| Rate limiting on auth endpoints | Pass. Not applicable |
| Rate limiting on external-call endpoints | Pass. Unchanged; the flow makes no eBird or weather call |

---

## Convention Flags

- A native handler that answers a web permission request checks the requesting origin against the app's own, by exact comparison of the parsed origin, and refuses any other through the callback. wry's own handler does not, so any client placed in front of it owns the check.
- A guard over a native permission callback pins the whole answering statement, the `retain` argument included, never only the condition that leads to it.
- A guard over generated native code that depends on a library's call order also pins that library's version, with the re-check named in its failure message.

---

## Verdict: clear with named conditions

1. **The branch** (HEAD `a2787110` and the working tree as read at 23:12) is clear to proceed to the Deployer.
2. **The held Android location group** lands only with the own-origin check of F1 and the pinned bodies of F2 in the patch, and only after a second look at that final diff. F3 and F7 can ride with it or follow.
3. **The run folder** is clear to commit as scanned. Anything added or changed after 23:12 gets the same scan first.
4. **The held policy paragraph (P8)** was read against the code and the readings and states nothing the build contradicts; it is published copy and still waits for the user's own yes.

A note on naming: the stage's served instructions call this artifact `security-report.md`; the coordinator's brief names `security-review.md`, which is the name used.

---

## Second look (2026-12-07, 00:20)

Asked for by the coordinator after the Engineer's last commit and the final held patch landed. Three parts: the final held Android group, commit `a507e532`, and a re-scan of the run-folder files changed since the first scan.

### 1. The held Android group, final

**What was read.** `held/android-location/01-flip.patch` as rewritten at 23:37 (843 lines, SHA-256 beginning `a109eeb5d98a17fe`), every added line of `MainActivity.kt`, the guard rows, the two rule sentences, the release skill's sentence, and `decisions.md` D-44 and D-45.

**What was run.** The patch applied cleanly to a `git archive` copy of `a507e532` in scratch (never the branch, never a worktree). Its guard file passed there, 68 of 68. I then made nine mutations of my own in that copy, one at a time, each restored and compared by hash, and removed the copy:

| Mutation | Guard file |
|---|---|
| The user-part clause dropped from `isAppOrigin` | 1 failed |
| The path, query and fragment clauses dropped | 1 failed |
| The scheme comparison dropped | 1 failed |
| A foreign origin answered yes | 1 failed |
| A foreign origin dropped with no answer | 2 failed |
| A null origin handed on to wry's handler | 1 failed |
| The granted branch retaining its answer | 2 failed |
| The install comment naming another wry | 1 failed, the message naming the re-check |
| `Cargo.lock` resolving another wry | 1 failed |

These sit beside the Engineer's fourteen in D-45 (the prefix test, the port comparison dropped, the host by substring, the scheme and config rows, the theme channel on its own literal among them), which I read and did not repeat.

**Against the F1 checklist.**

| Item | Result |
|---|---|
| 1. The origin compared before any branch, parsed, scheme and host and port exact, never a prefix; the trailing slash allowed | Met. `isAppOrigin` (patch lines 728 to 732) compares scheme, host and port to the parsed `APP_ORIGIN`, requires no user part, a path of nothing or "/", no query and no fragment. `http://tauri.localhost.example.org` has another host and is refused. A local server at `http://tauri.localhost:8080` has another port and is refused |
| 2. A foreign origin answered `callback.invoke(origin, false, false)`, never dropped, never forwarded to wry | Met (line 841). wry's handler is not reached for the location question on any path, so Android is never asked for a foreign origin |
| 3. A foreign origin never joins `waiting`, never answered by `answered()` | Met. The comparison is in the client, before `LocationPrompt.show` is called, so `waiting` only ever holds the app's own origin |
| 4. Guard rows for the comparison and the refusal, with a guard-the-guard for a prefix form | Met (patch lines 280 to 297 and 374 onward), and proved red above |
| 5. One statement of the app's origin | Met. `APP_ORIGIN` (line 718) is read by the theme channel's allowlist (line 703), and a row holds its scheme to `tauri.conf.json` with the Android overlay setting none |

**The four findings.**

- **F1: Closed.** The native side now holds the property that until now rested on frontend conventions. A remote page that became the top document, or a frame of another origin, is refused without a dialog and without a permission request.
- **F2: Closed.** The four branch bodies of `show`, `answered()` and `resumed()` are pinned as statements, and one row requires every `callback.invoke(` in the file to end in `, false`. There are four, and all four do. No answer is retained, so no origin can be stored in the WebView's own table.
- **F3: Closed.** The install comment names wry 0.55.1 once, a row holds `Cargo.lock` to it in both directions, its failure message names the re-check, and the release skill carries the same sentence. The silent fall-through still exists in principle; what changed is that the upgrade that could cause it now goes red first.
- **F7: Closed.** Both rule sentences now say the answer goes only to the app's own origin, that the app mounts no third-party frame on Android, and that whether the WebView lets a cross-origin frame ask at all was not measured.

**What the final code opens.** Nothing that gates. Four notes, all Informational:

- **S1. The null-origin early return (line 840).** A null origin or callback is dropped with no answer. That fails closed: nothing is granted and Android is not asked. A document with an opaque origin does not arrive as a Java null; Chromium serializes it as the text `null`, which has no scheme and is refused through the callback like any foreign origin. The only cost of the drop is a page call left to its own timeout, on a path Chromium does not take. No change asked.
- **S2. `Uri.parse` on an odd origin string.** `android.net.Uri.parse` does not throw on any non-null string, and an opaque form (no `//`) reads as no host and no path, so it is refused. From my reading of the platform's source, not from a run: its port getter answers -1 both when no port is written and when the port text cannot be read as a number (out of range, or empty after the colon). So `isAppOrigin` would accept `http://tauri.localhost:` followed by nothing or by an over-long number. Neither can arrive: Chromium names a serialized origin, a URL with an out-of-range port never loads, and an empty port is the default port, which is the app's own origin. If the Engineer wants no parser in the trust argument at all, comparing the string to exactly `APP_ORIGIN` and `APP_ORIGIN + "/"` is equivalent for everything Chromium sends and stricter for everything else. Optional; it would owe the emulator paths again, so I do not ask for it before landing.
- **S3. The port comparison when the origin omits the port.** Both sides read -1, which is the equal case the emulator showed (`http://tauri.localhost/` on both images). An origin written with an explicit `:80` would be refused, which fails closed and is a form Chromium does not emit for a default port.
- **S4. What the check cannot see.** It trusts the origin Chromium names. If the app's own document ever handed location to a frame with `allow="geolocation"`, which origin the WebView names for that question was not measured. The app mounts no frame on Android and no frame anywhere carries that attribute, and the reworded rule sentence tells a reviewer of any new frame to read it against both rules. Covered by the rule, not by the code.

A `tauri android dev` build loads the dev server, so every location question is refused there. That is a development inconvenience the comment states, not a security matter.

**Not done here.** No emulator run, by the brief. The one-request-per-press results on the final patch are the Engineer's (D-44), on two API 36 images.

### 2. Commit `a507e532`

Confirmed. It is one commit on top of `a2787110` and touches the same six files I read uncommitted at 23:12, with the same changes line for line: the Alerts step's Notifications sentence as a function of the system name, the polite live region's waiting or progress line withdrawn once its answer is in, their tests, and the two harness checks. The only addition is the harness key fixture, now `FAKE0000FAKE0000FAKE0000FAKE0000` with its comment (two changed lines), which closes **F6**. Nothing else rides in it: no manifest, lockfile, capability, config, native or backend file. Its added lines hold no host, path, serial or token, and neither stored key value occurs in it (compared by presence). The working tree is clean apart from the untracked run folder.

### 3. Re-scan of the run folder

**Files changed since 23:12:** `decisions.md` (00:05), `held/README.md` (23:21), `held/android-location/01-flip.patch` (23:37), `held/android-location/02-policy-android.before-after.txt` (23:13), and this report. `test-report.md` and everything under `measurements/android-location/` are older than the first scan and were covered by it.

**Control.** Planted in scratch copies of the four changed files, in each file's own form: a decision bullet with a prose date in `decisions.md`, a table row with an ISO date and a coordinate pair in the README, two added lines in the patch, a notes bullet in the before-after text. All eight detector kinds hit: submission id 1, place name 2, species with date 2, location id 1, coordinate pair 1, comment run 1, catalog number 1, species with year and region 2. The copies were deleted.

**Result.** The same scanner over the whole folder as it now stands (167 files): one hit, the same one as before, `prd.md:334`, kind comment-run, length 24, already dispositioned as a coincidence. No hit in any changed file. `gitleaks`: no leaks. Separate searches over the changed files and this report: no tailnet suffix, no home or temporary path, no email, no device name (the one match is a substring of an ordinary word in a tracked rule line carried in the patch), the surname only inside the public app id, the emulator's generic default serial only in context lines of the already public release skill, and "keystore" only in a statement that a throwaway key was used and the release keystore was not. Both stored key values, compared by presence: 0 in the folder.

**Files to trim or keep out:** none.

### Updated verdict

1. **The held Android location group is clear to land on the user's yes.** F1, F2, F3 and F7 are closed, nothing the final code opens gates it, and S1 to S4 are recorded as notes. The yes that remains is the user's own, for the group and for the published policy paragraph (P8) that travels with it.
2. **The run folder is clear to commit**, as it stood at 00:20 on 2026-12-07. A file added or changed after that gets the same scan first.
3. **The branch at `a507e532` is clear to proceed to the Deployer.**

**Still open, none gating:** F4 (a user-performed no-prompt check before `MAC_LOCATION_READ` is turned on), F5 (the `getKeysStatus()` follow-up for the idea inbox), and the notes F8, F9 and S1 to S4.
