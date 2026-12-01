# Decisions: sci-name-contrast-docs-tauri

Numbered from D-01. Stage 2 (The Designer) wrote D-01 to D-05. Later stages append.

**Approval.** The user reviewed the first design direction (`design.html`: today beside the proposal on the real surfaces, both themes, with measured ratios) and approved it as presented, with no changes requested. All five recommendations below were accepted together. The approval is paraphrased here, not quoted.

**Evidence base for every entry.** Ratios were read from the rendered mockup in Chromium and WebKit, both themes; both engines returned identical colors and ratios for every sample. A control that forced today's gray into the proposed column failed five samples per theme and engine, so the check can fail. The fills the gray meets were traced from all 24 non-test uses of the token to the first solid fill. Built-app readings (Inter and SF) are still owed by the Engineer and Tester.

## D-01: `--sr-text-gray` moves to light `#676D7B`, dark `#8F8F97`, and stays its own token

**Decision.** Light `#6B7280` to `#676D7B`; dark `#8A8A92` to `#8F8F97`. The token keeps its name, its 24 uses and its role as the quietest text tier.

**Evidence.** Worst case after the move: 4.624 light (`--sr-accent-bg`), 4.641 dark (`--sr-surface-subtle`); today 4.311 and 4.349. Full table in `design-refinement.md`. In light, a gray darker than about `#666C7A` would be darker than `--sr-text-muted` and invert the tiers, so the passing window is three hex steps wide and `#676D7B` is its middle. In dark the gray stays a step under muted (5.52 against 6.91 on a card). In light the two were already close in lightness (4.83 against 5.28 today, 5.18 against 5.28 after), so the tier there is the cooler hue and, on scientific names, italics.

**Alternatives rejected.**
- The smallest passing value (`#686F7D`, `#8D8D95`): 4.503 on the light accent tint, with nothing to spare.
- Folding the gray into `--sr-text-muted`: in dark it visibly brightens every scientific name and removes the only tier under secondary text.
- Leaving the token and swapping to muted at each failing site: the token would stay unsafe on two standard fills, which is how two Family Tree sites were missed after the first local patch.

**What would reverse it.** A built-app reading under 4.5:1 on any of the five fills; a new surface that puts gray text on `--sr-quote-bg` or `--sr-accent-bg-hover` (the values are not sized for those; such a surface takes muted or ink, it does not move the token); or a change to `--sr-surface-subtle`, `--sr-accent-bg` or `--sr-text-muted` in either theme, which re-opens the window.

## D-02: `--sr-text-footer` follows with the same two values

**Decision.** The footer token takes `#676D7B` and `#8F8F97`. Alias or literal is the Engineer's call.

**Evidence.** All four uses sit on `--sr-bg`, where the token passes today (4.626, 5.809) and reads 4.962 and 6.200 after. The change only adds contrast and is not visible.

**Alternative rejected.** Leaving it: two grays a few RGB units apart that nobody can tell apart on screen and that would need to be audited separately from here on.

**What would reverse it.** A guard that parses the token blocks for hex values and cannot take an alias decides the form, not the value. The value itself reverses only if the footer is ever given a fill of its own on which a different color is needed.

## D-03: the Family Tree hover swap is retired

**Decision.** `.sr-ft-frow:hover .sr-ft-fname .s { color: var(--sr-text-muted); }` is removed. The second name is gray at rest and on hover. This is the token-level fix family-rollups-and-tree D-85 deferred; `pipeline/design-system.md`'s rule that a hovered row's quieter text moves to muted is retired with it.

**Evidence.** The gray reads 4.717 light and 4.641 dark on the hover fill, so the swap repairs nothing. In dark it made the second name jump brighter under the pointer, which no other row in the app does. The swap also covered one site of four: Find's hovered and keyboard-active option and the hovered tree node fail today without it, and the token fixes all of them.

**Alternative rejected.** Keeping the swap for its extra contrast on hover (4.80, 5.81): one row behaving unlike every other, and a second rule to keep in step with the token.

**What would reverse it.** A built-app reading under 4.5:1 for gray on `--sr-surface-subtle` in either theme or engine. The swap, or a stronger token, would then be needed again. `lib/familyTreeCss.test.ts` and leg 10 of `verify-family-tree.mjs` follow this decision (see `design-refinement.md`).

## D-04: the 1.0.79 set-back rows are unchanged

**Decision.** No rule for a set-back ("rest of the tree") row, node or option changes. family-tree-unseen-branches's "no token is added" stands.

**Evidence.** The set-back reading is carried by the name going from ink at weight 600 (18.87, 16.12) to muted at weight 400 (5.28, 6.91), by the figures doing the same, by the dashed lines in the tree, and by the words in Find. None of those move. In dark the set-back second name was already the brighter of the pair; lightening the on-list gray narrows that inverted step from 1.34 to 1.25, which is in the helpful direction. In light the two second names are nearly the same before and after.

**Alternative rejected.** Giving the set-back rows a quieter color of their own to restore a step below the moved gray: it would need a new token or a color under 4.5:1, and the look does not depend on that step.

**What would reverse it.** A live look at the built app, dark theme, in which set-back rows no longer read as set back beside on-list rows. That goes back to The Designer as a finding on the set-back look, not as a reason to darken the gray.

## D-05: the highlighted option's scientific name takes `--sr-text`, on the highlighted row only

**Decision.** `.sr-palette-row--active .sr-palette-row-sci` and the shared species picker's active option set the scientific name in `--sr-text`. Every other state keeps `--sr-text-muted`.

**Evidence.** On `--sr-accent-bg-hover` muted reads 4.946 light and 3.792 dark; `--sr-text` reads 17.689 and 8.842. No gray can pass there (the approved gray reads 3.03 in dark). It is the rule the location row already follows (visited-hotspots-in-search DD-4), so the design system's sentence "on the highlighted row, secondary text takes `--sr-text`" becomes true for every row kind. Size, italics, the 40% cap and right alignment keep the scientific name secondary.

**Alternatives rejected.**
- Fixing dark only: a rule that differs by theme.
- The accent color: it passes (5.35, 5.06) but means actionable, and the row's outline already spends it.
- Darkening the highlight fill until muted passes: it changes the vocabulary four pickers and Search share and collides with the chosen option's `--sr-accent-bg`.

**What would reverse it.** A change to `--sr-accent-bg-hover` in dark that lets `--sr-text-muted` clear 4.5:1 with margin would make muted possible again; the location row's rule would be revisited in the same change so the two stay one rule.

## D-06: `--sr-text-footer` is the gray's literal, held equal to it by a guard (Stage 3, The Engineer)

**Decision.** Both themes write the hex (`#676D7B`, `#8F8F97`), not `var(--sr-text-gray)`, and `lib/familyTreeCss.test.ts` asserts the two tokens equal in each theme.
**Why.** Every parse-the-tokens guard in the suite reads a token block for a six-digit hex; an alias would read as no value there. Two declarations of one number are then compared to each other rather than restated (CLAUDE.md, v1.0.33).
**Reverses if** the footer is ever given a fill of its own (D-02's condition).

## D-07: the gray's token guard sits in `lib/familyTreeCss.test.ts`, with a tier row

**Decision.** Three rows beside the existing muted-token row: the gray at 4.5:1 or more on `--sr-surface`, `--sr-bg`, `--sr-surface-faint`, `--sr-surface-subtle` and `--sr-accent-bg` in both themes; the gray never out-inks `--sr-text-muted` on those fills (D-01's tier); the footer equal to the gray. The contrast helpers moved to file scope, unchanged.
**Evidence.** Seen red with each old value restored, with a light gray darker than muted, and with the footer left at the old value; the rewritten hover rows red with the swap put back (eleven mutations, all red, files restored by hash).

## D-08: leg 10's broken control names the old gray by its hex, per theme

**Decision.** `--expect-broken` forces the hovered second name to `#6B7280` (light) and `#8A8A92` (dark), the values this run replaced.
**Evidence.** Fixed run 272 of 272 green (worst text on a hovered row 4.72:1 light, 4.64:1 dark, Chromium and WebKit, Inter and the SF fallback); broken run 272 of 272 red, the second name at 4.40 and 4.35. A colour just under the line shows the leg's threshold is sharp; a far-off colour would not.

## D-09: the Tauri patch pins every `tauri-*` crate, and the lockfile carries only intended edges

**Decision.** `cargo update -p <crate> --precise` for `tauri-utils` 2.9.3, `tauri-runtime` 2.11.3, `tauri-runtime-wry` 2.11.4, `tauri-codegen`, `tauri-macros` and `tauri-build` 2.6.3, then `tauri` 2.11.6 and `tauri-plugin-fs` 2.5.2, leaves first.
**Why.** `tauri` 2.11.6 requires `tauri-runtime-wry ^2.11.4`, which admits 2.12; a bare `-p tauri --precise 2.11.6` took runtime-wry 2.12.5, tao 0.37.3, wry 0.57 and urlpattern 0.6 and dropped the vendored tao: the trap `tauri-assessment.md` names, reached by the route it recommended. That attempt was restored from a snapshot before anything else ran.
**The edges.** Nine versions move: the seven `tauri*` crates above, `tauri-plugin-fs`, and `tray-icon` 0.23.1 to 0.24.2, which `tauri` 2.11.6 itself requires (`^0.24`, optional) and which no target compiles (`cargo tree --target all -i tray-icon` prints nothing). The re-resolve also re-pointed two Windows-only edges (`iana-time-zone` to `windows-core` 0.61.2, `rustix` to `windows-sys` 0.61.2) and dropped `windows-core` 0.62.2; those were restored to their HEAD form by hand and `cargo metadata --locked` accepts the file, so no crate outside the intended edges moved. `tao` resolves from `src-tauri/vendor/tao`; `wry` stays 0.55.1 and `urlpattern` 0.3.0.
**Reverses if** a later bump leaves the 2.11 line (the 2.13 build, `tauri-assessment.md` option C).

## D-10: the two `fs` denies, not a narrowed scope

**Decision.** `fs:deny-webview-data-windows` and `fs:deny-webview-data-linux` in `default.json`, the pair `fs:default` carries; the `$APPLOCALDATA/**` grants are unchanged.
**Why.** It is the advisory's own fix and leaves every path the app uses as it was. Narrowing to `$APPLOCALDATA/data/**` would also need the `data` directory itself matched for `mkdir`, a glob question this run did not settle. The denies need plugin-fs 2.5.2: in 2.5.1 the two permissions carried no scope (the deny tables sat at the top of the plugin's permission file, outside any permission, where the framework does not read them), so they denied nothing, and 2.5.2 gives each its scope and its platform gate (the plugin's 2.5.2 changelog says the deny had no effect). A downgrade would therefore fail silently, with every write still working, so a guard row in `androidProjectPins.test.ts` holds both the denies and the lockfile's plugin-fs at 2.5.2 or later. (Corrected at D-18 from the security review's I-2; this entry first said 2.5.1's Linux deny covered all of `$APPLOCALDATA`.)
**Evidence.** A debug build under a scratch identifier ran mkdir, write, read, exists and remove under `data/` (all pass), a write under each denied folder on macOS (both pass, the denies being Windows and Linux only), a write outside the grant (refused) and a read of the dotted `.window-state.json` (refused). The resolved `gen/schemas/capabilities.json` lists both denies. The scratch folders were removed by a before-and-after listing of `~/Library`.

## D-11: Help's serial commas on body lines only

**Decision.** Every three-item platform list in a Help body line takes the serial comma; the two headings (`### iCloud Sync (Mac, iPhone and iPad)`, `### Troubleshooting (Mac, Windows, iPhone, iPad and Android)`) keep theirs, because a heading's text is its anchor and `HelpDocs.tsx`'s contents list and `helpToc.test.ts` read it. In-app strings with the same lists (`lib/icloud/icloudCopy.ts`) are outside this run.

## D-12: Help's "Clearing the eBird backup also removes" sentence left as it is

Its examples are given as examples ("That includes, for example,"), so leaving out the stored per-region hotspot lists makes it incomplete, not wrong, and `targetsPublishedClaims.test.ts` pins its opening. Recorded so the non-action reads as a decision.

## D-13: the held copy's shape

**Decision.** One patch per surface in `held/`, each carrying a new guard file of its own so it applies and tests alone; the privacy policy and its page in one patch, because `privacyPageParity` holds them identical. Patch 07 teaches the two earlier held-copy guards (`familyTreeSurfacesPublishedClaims`, `hotspotReportsSurfacesPublishedClaims`) that 01 renumbers the website's rows and 02 moves the listing's recorded length, each mapping applied only once its new text is in the published file, so 07 is right with 01, with 02, or with both. Patch 06 also teaches `fastlaneMetadata.test.ts`'s guard-the-guard that the next version's changelogs may be held before the bump. The F-Droid description's cut is one rule (each tab keeps its README section's first sentence); the App Store's is three named cuts. Every combination was applied in a scratch copy of the tree: the touched suites green alone and together, typecheck clean, and the full suite green apart from one test that the scratch copy's symlinked `node_modules` cannot load (it passes in the real tree).

## D-14: no bare `cargo check` for iOS on this Mac

The iOS targets fail inside the Tauri Swift package's build (UIKit not resolved against the macOS SDK) with HEAD's lockfile as with this one, so it is this Mac's bare-cargo setup, not the bump. The iOS compile is first proven by the ship's Xcode build; the Android check (`aarch64-linux-android`, NDK 27.2 clang) and the desktop check and tests pass.

## D-15: the website's Targets frame uses stand-in county answers from the demo data

**Decision.** `held/capture-targets.mjs` serves the built app with a stub backend: the demo export, and for the county the demo export's own species plus a short roster of real regional species it lacks (the lifers), and a seeded share of that list reported on each of the last 30 days at the county's own demo hotspot. It spends no key and every non-loopback request is aborted. It stays with the held copy rather than in `website/tools/`, which is published, until the user approves the row.

## D-16: the held-copy review's outcome (the user's review, 2026-11-30)

**Decision.** The user read the review page and the proposed website and approved every held item except H-05. Applied: H-01 (the website's Targets row and its frame), H-02 and H-10 (the App Store description), H-03 (the F-Droid description), H-04 (the privacy policy's effective date) and H-09 (its Statistics paragraph), H-06 (the README's Attribution), H-07 and H-08 (the website's Updating line, "Mac", the hero's serial comma and the F-Droid footer link), H-12 and H-13 (the 1.0.80 sentence), and the earlier guards' later-edit mappings (patch 07). The page's search-result description also read "macOS"; the review page's H-08 did not list that line, but the orchestrator's review message to the user did, as part of the same item ("the platform list, the download card, and the search-result description"), and the user's approval covered the item as put to them, so it changed with H-08.

**H-05 is declined.** The sentence naming the storage host that eBird's site icon redirects to is not added. The user's reasoning, paraphrased: the policy describes what SnowRaven does, and what a provider does with a request it receives is for that provider's own policy. The host stays in the Tauri `img-src` policy, because the app needs it to draw the icon. The held guard row that required every `img-src` host to be named in the policy is dropped with it, and the remaining date row lives in `privacyDate1080PublishedClaims.test.ts`. `held/04-privacy-policy-and-page.patch` is kept as the proposal that was shown; what was applied is that patch without its H-05 lines.

**Reverses if** the app itself begins to request that host directly (a URL in source, not a redirect), which would make it the app's own behavior.

**Q-1 and Q-2** (naming the phone's own backup on the three privacy sentences; refreshing the App Store record's other stale notes) carry no change in this release and go to the idea inbox.

## D-17: H-11's "since 1.0.69" was wrong, and the note is held again in a corrected form

**Decision.** The held H-11 text said the escapee check has started on its own "since 1.0.69". The Tester could not confirm the version, and the source shows the check has started on its own since it first shipped: the Statistics tab has passed `active: computed` to the check's hook from the 0.5.87 commit on, under that build's own auto-start requirement. So the approved sentence would have replaced one untrue clause with another. `appstore/LISTING.md` keeps its HEAD wording for that note until the user approves the corrected sentence, which drops the version: the check starts on its own when the Statistics tab opens with a key set and the stored answers do not cover every species. The rest of patch 02 is applied.

**Evidence.** `git show 33685f29:frontend/src/lib/useExoticProvenance.ts` (the auto-start effect) and the single `useExoticProvenance({ active: computed, … })` call site in `BirdingStats.tsx`, unchanged since.

## D-18: this build is 1.0.81, rebased onto the Family Tree fix (Stage 3 errand, The Engineer)

**Decision.** The Family Tree fix (family-tree-unseen-branches D-98 to D-103) ships first as 1.0.80, so this build becomes 1.0.81 and sits on its commits. The working tree went onto a local branch in five commits and was rebased onto `origin/main` at `f5b0e04e`. Nothing was pushed or tagged, and the six-file bump is the Deployer's once 1.0.80's own bump has landed.

**Renumbered.** The five guards this run added are now `*1081PublishedClaims.test.ts`, headers included; none pins a version code. The two earlier held-copy guards' comment and failure label, `VENDORED.md`'s "since" and `pipeline/design-system.md`'s two version mentions name 1.0.81. `release-notes-1.0.80.md` is `release-notes-1.0.81.md`: its changelog draft no longer lists Calendar among the pickers (Calendar's picker shows no scientific names, QA's note), and its ship order reflects D-16 and D-17. `pr-description.md` is headed 1.0.81, and its step 5 no longer says the published copy is unapplied. The earlier records (the brief, `docs-drift.md`, `tauri-assessment.md`, `design.html`, `held/`) keep "1.0.80" as written at the time, which now means 1.0.81.

**Removed.** This run's three F-Droid changelogs for 1.0.80 (`10000801.txt`, `10000802.txt`, `10000804.txt`), which belong to the Family Tree release and carry its own sentence. Patch 06's change to `fastlaneMetadata.test.ts` is reverted. It taught the guard-the-guard to step past next-version changelogs held in the tree ahead of the bump, and with these files gone no changelog sits ahead of its bump, because the Deployer writes 1.0.81's three in the bump commit; the loop no longer guarded anything. The approved sentence for those files and What's New is unchanged and is in the release notes.

**Overlaps.** `website/tools/verify/verify-family-tree.mjs` was the one conflict. Both builds rewrote the closing parenthesis of the `--expect-broken` list: the other build added legs 11 to 17, and this one named the old gray's value. The resolution keeps both clauses. Leg 10's broken control still forces `#6B7280` and `#8A8A92`, which read under 4.5:1 on the hover fill by construction. Legs 16 and 17, which the other build rewrote or added, read places, zoom, mark counts and press targets but no color, so nothing there depends on the gray. `docs/HELP.md` and `familyTreePublishedClaims.test.ts` merged cleanly: the other build's Family Tree sentences and rows sit in hunks this run does not touch. `globals.css`, `familyTreeCss.test.ts` and `FamilyTreeDiagram.tsx` were each changed by one side only. A range-diff shows four of the five commits byte-identical across the rebase, and the first differs only by that comment. The diff against `origin/main` leaves every file the other build changed as that build left it.

**I-2 corrected.** The reason for the plugin-fs 2.5.2 floor is corrected in `androidProjectPins.test.ts`'s comment, `default.json`'s description and D-10, following the security review's I-2. In 2.5.1 the two denies carried no scope and denied nothing, so a downgrade fails silently. The guard's assertions are unchanged.

**Verified.** Typecheck clean. 59 suites ran at two workers: every published-claims guard, the Family Tree suites, the edited guards, the Fastlane, F-Droid and version-source guards, and the capability and policy guards. Result: 1,144 passed, 4 skipped. The skipped rows are the "while held" rows of two earlier held-copy guards whose copy shipped long ago. `cargo metadata --locked` accepts the lockfile. The full suite and the browser harness are the Tester's, on the combined tree.

## D-19: the corrected escapee note is applied, the check's automatic start stays, and the App Store roll-up (the user, 2026-11-30)

**The note.** The user read the corrected `appstore/LISTING.md` note beside the old one and approved it: the clause saying the check runs only when the user turns it on, and the words calling it user-initiated, are replaced by one clause saying it starts on its own when the Statistics tab opens with a key set and the stored answers do not cover every species. No version is named (D-17). The privacy label's answer is unchanged: the request goes from the device to eBird with the user's own key, and nothing reaches the developer.

**The behavior stays.** Reading the corrected note, the user asked why the check sends anything without a press, given their standing rule that no data leaves the app unless the user starts it or has consented. The facts put to them: the check has started on its own since it first shipped (escapee-count-toggle's open question on automatic start took the automatic default, FR-18); its only gate is the user's own eBird key plus opening the tab; it sends a covering subset of the user's own checklist IDs to eBird and nothing to anyone else; and the policy and Help describe it. The user chose to leave it as it is. Their reasoning, paraphrased: asking eBird is what the app is for. No consent step is added and no review of the other on-open lookups is queued.

**Reverses if** a lookup that starts on its own ever goes to a destination other than the services the app already asks, sends more than the lookup needs, or sends anything to the developer. Each of those is outside what was accepted here.

**One iPhone check.** The parallel Family Tree build ships Mac, Windows and Android as 1.0.80 and uploads its TestFlight build, and by the user's choice in both sessions creates no App Store record: 1.0.79 and 1.0.80 roll up into 1.0.81, which gets the one device check and the one submission. This run's ship therefore owes the ledger's closing half (the 1.0.81 record and submission ids named against both versions), an App Store What's New that also carries the Family Tree feature (wording put to the user), and a device-check request that includes the other build's Expand all and press steps.

## D-20: 1.0.81's App Store What's New is the Family Tree sentence alone (the user, 2026-11-30)

**Decision.** Offered two forms for the 1.0.81 App Store record (the Family Tree feature sentence followed by this run's gray text sentence, or the feature sentence alone), the user chose the feature sentence alone: "The Family Tree can now show the rest of eBird's classification around your birds, grayed." It is the sentence approved for that feature at 1.0.79 and again at 1.0.80, neither of which reaches the App Store on its own (D-19). The three F-Droid changelog files for 1.0.81 keep this run's own sentence (H-13), since Android users receive the feature with 1.0.80.

**Why it is recorded.** H-12 approved the gray text sentence for the App Store too; the roll-up changed what App Store users are receiving, and the user's later choice supersedes H-12 for the store record only.

## D-21: no published picture is retaken for the gray (Stage 6, The Deployer, 2026-11-30)

**Decision.** No website shot, App Store frame or F-Droid picture is retaken or replaced for 1.0.81. CLAUDE.md asks for a retake when a release changes a surface a published picture draws (its examples are a nav item and a control's label). This release changes no nav item, label, control or layout; it moves one text color by a small step, and the two states whose treatment changed by more than that step appear in no published picture.

**Evidence.**
- **The step.** Light `#6B7280` to `#676D7B` is 1.95 in CIEDE2000 (1.96 in CIE76); dark `#8A8A92` to `#8F8F97` is 1.73 (1.93). Both are about the size of a just-noticeable difference for two flat patches side by side, and smaller for thin text.
- **Where the old gray is drawn.** Counted pixel by pixel (exact RGB) in every lossless published image: the App Store raws hold 17,663 (iPhone), 7,637 (iPad) and 15,225 (iPhone Duo) pixels of the old light gray, mostly the Breeding Codes and Map Explorer frames; the composed frames hold fewer exact matches because they are scaled from the raws; the F-Droid sets hold 14,546 (phone) and 11,230 (tablet). The website's WebP shots are lossy, so an exact count reads 0 there and proves nothing; read by eye, `species.webp` and `family-tree.webp` show scientific names in the gray at rest. So the pictures do draw the gray, in the at-rest state, where the change is the step above.
- **The two larger changes are in no picture.** (1) The highlighted option's scientific name (muted to ink, D-05): no lossless image holds a single pixel of the highlighted-option fill (`--sr-accent-bg-hover`, `#F0FAF4` light and `#064E3B` dark), across all 21 App Store raws and 12 F-Droid pictures; `website/tools/capture-appstore.mjs` closes the species picker with Escape before its shot and `capture-lib.mjs`'s Hotspot Reports step blurs so no listbox is open; the two website shots that could show one were read by eye (picker closed, nothing hovered or selected in the tree). (2) The Family Tree's hovered row (D-03): no picture shows a pointer hover, and the F-Droid sets come from a touch emulator.
- **Not a picture of the app.** `website/styles.css` sets its own dark `--text-faint` to `#8a8a92`, the app's old dark gray by coincidence of value. It is the website's own palette, unchanged by this release, and changes only on the user's yes like any website copy.
- The measurement script and its output are in the session scratchpad, not committed; it reads images and writes nothing.

**What would reverse it.** A published picture found to show a highlighted Search or picker option with a scientific name, or a hovered Family Tree row; the user asking for the pictures to carry the exact new color; or a later move of the gray by a visible step (about 3 or more in CIEDE2000). The fix would be a retake per the release skill (App Store: `capture-appstore.mjs` with `FAMILY=` and `SHOT=` naming only the frames replaced, then `compose-appstore.mjs`; F-Droid: by hand per the skill's Android section; website: `capture.mjs`), each shown to the user beside the published picture before the tag, as published copy. Any retake made for another reason captures the new gray on its own.

## D-22: security I-3 closed, the built Mac app under Tauri 2.11.6 (Stage 6, The Deployer, 2026-11-30)

**What ran.** `npx tauri build --debug --no-bundle` from the repo root with a scratch config (`identifier` `com.snowraven.scratch-i3-1081`, `frontendDist` a copy of this tree's `frontend/dist` with a probe script loaded before the app's own module and a probe worker beside it, `beforeBuildCommand` a no-op). The binary carried the scratch identifier and none other, and is a `custom-protocol` build, so the policy and the worker hook are live as in a release build. Run with no data; the probe wrote its report through the fs plugin and the app was stopped. `release.sh` never launches the app it builds, so it could not have covered this.

**Read from inside the page (2026-12-01 05:53 UTC).**
- `fetch('/index.html')`: 200, the configured policy's eleven directives with nothing missing and nothing extra but Tauri's 146 sha256 entries in `script-src`, no nonce anywhere, and the inline boot script's own hash among them (computed independently from `dist/index.html`).
- The four built worker chunks (MapLibre's and the three module workers) and the stylesheet: each carries the configured policy exactly (647 characters, directive sets equal), so the hook still puts it on every non-HTML response under the 2.11.3 change to asynchronous `tauri://` handlers.
- **Negative controls, all refused with `enforce` violations:** indirect `eval`, `new Function`, an injected inline script, a page `fetch` to an unlisted host (`connect-src`); in the probe worker, the same unlisted host refused while a listed tile host was reached, so the refusal is the worker's policy and not the network.
- **IPC:** `mkdir` and two writes under the scratch `AppLocalData/data/`, a read back of the first (29,185 bytes), and Tauri's own lists, exactly `['main']` and one webview `main`. An fs read of `/etc/hosts` was refused as a forbidden path, and `opener.reveal_item_in_dir` was refused as not granted.

**Clean-up.** A `~/Library` listing taken before and after showed exactly two new folders, the scratch identifier's `Application Support` and `Caches` entries; both were removed and nothing named for it remains. The bare debug binary also wrote into WebKit's `snowraven` data and cache folders, which every bare debug run shares and which predate this run (QA's note 7), so they were left. `frontend/dist` hashed the same before and after, the tracked tree stayed clean, `Cargo.lock` hashed the same, and a plain `cargo build` relinked `target/debug/snowraven` with the normal identifier.

## D-23: the 1.0.81 release commit's shape, and what moves if the ship date moves (Stage 6, The Deployer, 2026-11-30)

**Decision.** The release commit (`330e92c8`) carries the six-file set (with the lockfile's two root version fields), the three F-Droid changelogs and a guard of their words (`sciNameContrastWhatsNew1081PublishedClaims.test.ts`, in the shape of 1.0.80's), the privacy policy's effective date on both files, and the iOS app and widget plists stamped 1.0.81 (1.0.81.1), the values `tauri ios build --build-number 1` writes, so the archive leaves the tree clean (1.0.80's shape). The next commit (`5b2cfe76`) points the in-repo recipe's three `commit:` lines at the release commit. The CHANGELOG entry opens with one sentence that 1.0.81 is the App Store release carrying 1.0.79 and 1.0.80, as 1.0.80's entry said it would be, and its Security line states that only Tauri's own crates move, with tray-icon named as recorded and compiled by no target.

**Checked.** The new guard went red three ways (one file's text changed, one file missing, a file under the unsplit code) and was restored by hash; the built stylesheet is byte-identical to this branch's HEAD before the bump, so the test file added no rule.

**If the push is not on December 1, 2026 (Pacific).** The CHANGELOG heading's date and the effective date in `PRIVACY_POLICY.md` and `website/privacy.html` move to the push date in the release commit (an amend, since nothing is pushed), and the recipe's `commit:` lines are rewritten to the amended commit's hash, in place of `5b2cfe76`.

## D-24: the 1.0.81 iOS archive, built and validated before the push, nothing uploaded (Stage 6 phase two, The Deployer, 2026-11-30)

**Decision.** The TestFlight IPA for 1.0.81 (1.0.81.1) is built from this branch, exported and passed by `altool --validate-app`, and is NOT uploaded: the upload waits for the push, the run of record and the Android leg, per the release rhythm and the agreement with the parallel 1.0.80 ship. Nothing went to `origin`, no tag, no `release.sh`, no App Store Connect write, and the shared desktop build folder was not touched.

**Preconditions, read first.** The tree clean on the branch at `36695d46`; after a fetch, `origin/main` at `c7225015` (1.0.80's recipe commit) still an ancestor of HEAD; the login keychain unlocked and the Apple Distribution identity present; Xcode 27.2 (27B52), iOS SDK 27.2, Swift 6.4.2, first launch done; both App Store profiles named in the export options plist installed and valid to 2027-07-05.

**What ran.**
- The three `/tmp/xcshim` shims recreated (`xcodebuild`, `xcrun`, and `swift` with `--build-system native`) at 22:45 PST, before any other session's Xcode work was running; the 1.0.78 (1.0.78.1) archive moved aside in `gen/apple/build/` as `snowraven_iOS-1.0.78.1-stale-before-1.0.81.xcarchive`.
- The widget extension's Swift tests (`snowraven_widgetsTests`, local iPhone 17 simulator, iOS 27.2): 143 tests, 0 failures.
- The parallel session's `release.sh` and an `altool` upload started during those tests. The `altool` was let finish (22:49:40) before any Xcode step here. Its `release.sh` builds in its own worktree into the shared desktop folder; this archive builds into this checkout's own `src-tauri/target`, so they share no output, and this build ran with `CARGO_BUILD_JOBS=4` as a courtesy (speed only).
- `tauri ios build --export-method app-store-connect --build-number 1`, outside the sandbox, the three API-key variables mapped from the login shell inside a script (no value on a command line): **BUILD SUCCEEDED**, 22:50 to 22:52 PST, and Tauri's own export refused as the skill expects ("No Account for Team", "No profiles ... were found"). Sixteen crates compiled: `tauri` 2.11.6, `tauri-runtime` 2.11.3, `tauri-runtime-wry` 2.11.4, `tauri-utils` 2.9.3, Tauri's build, codegen, macros and plugin crates, `tauri-plugin-fs` 2.5.2 with the other six plugins, and the app. The vendored tao 0.35.3 was already built: both of its changes are in place and its source is unchanged by this run (only `VENDORED.md` moved). The CLI is still the npm `@tauri-apps/cli` 2.11.2.
- **Archive checks.** 1.0.81 (1.0.81.1), written 22:52:43 PST. `vtool`: the app platform IOS, minos 16.0, SDK 27.2; the widget extension platform IOS, minos 17.0. swift-rs libraries: 27 of 27 platform 2, including the five rebuilt this run (`tauri` and the clipboard-manager, dialog, geolocation and opener plugins), so the `swift` shim held on a fresh Swift package build. This closes D-14's open point: the iOS compile on Tauri 2.11.6 goes through on the Xcode path, and the failure D-14 saw was bare cargo, as it said.
- The archived widget extension was "not signed at all", as the skill expects; it was signed ad hoc with `snowraven_widgets.entitlements` and listed the App Group after.
- Manual export with the standing options plist the skill names: **EXPORT SUCCEEDED**. `SnowRaven.ipa`, 16,782,527 bytes, SHA-256 `208fbf669e48d3e28d77977ebb9622eda4da2de830d088f623baa7daefa858fb`, in `src-tauri/gen/apple/build/export-1.0.81.1/` (gitignored). `DistributionSummary.plist`: the app under "SnowRaven iOS App Store iCloud AppGroup 20260924" with the App Group and the three iCloud keys (environment Production); the extension under "SnowRaven Widgets App Store" with the App Group alone. The IPA's own plists read 1.0.81 (1.0.81.1) for both.
- **`altool --validate-app`** on that IPA, 22:53:57 to 22:55:03 PST: **VERIFY SUCCEEDED with no errors.** No `--upload-app` was run.

**Simulator launch (evidence, not the device check).** A release-profile simulator build (`--target aarch64-sim --build-number 1`) was made for a screenshot, with the device archive held aside and restored, because the simulator build writes an archive of its own at the canonical path (kept aside as `snowraven_iOS-1.0.81.1-simulator-build.xcarchive`, never for upload). Tauri asks for the three API-key variables even for a simulator target, `--no-sign` notwithstanding, so the first attempt stopped before compiling and the second mapped them. Its binary is platform IOSSIMULATOR, 1.0.81 (1.0.81.1), and names `tauri-2.11.6`, `tauri-runtime-wry-2.11.4` and `tauri-plugin-fs-2.5.2`. Installed with no data on a scratch iPhone 17 simulator (iOS 27.2) made for this and deleted after: the screenshots at 15 and 30 seconds after launch are identical and show the first-run welcome screen drawn in full, and no SnowRaven crash report was written. That covers the release-profile launch path on Tauri 2.11.6 with the scene manifest on a simulator, not the device build, and with no App Group or iCloud (a Tauri simulator build carries no entitlements). The Simulator app is still absent from this Xcode, so nothing was rotated or unfolded. The screenshots are in the session scratchpad, not committed.

**The tree.** Each `tauri ios build` re-quoted `PRODUCT_NAME` in `project.pbxproj` (`SnowRaven` to `"SnowRaven"`, the same value), restored with `git checkout` each time, as at 1.0.78; the pre-stamped plists left no diff. Since the release commit only pipeline records have changed, so the archive's app content is `330e92c8`'s; a D-23 date-move amend touches only the CHANGELOG, the two privacy files and the recipe, none of which the app bundles, so it would not make this IPA stale.

**What stands before the upload.** Nothing on the iOS side. The upload is `altool --upload-app` on the same file, after its SHA-256 is read against the one above, once the push, the run of record and the Android leg are done. A rebuild is owed only if a commit that changes what the app bundles lands before the push.

**Superseded by D-25 and D-28.** The 1.0.81 ship stopped before any upload, so this IPA is never uploaded. 1.0.82 is archived afresh from its own release commit.

## D-25: the 1.0.81 ship is stopped by a red run of record; nothing was released or uploaded (Stage 6, The Deployer, 2026-12-01)

**What happened.** `main` (`ef396b74`) and the annotated tag `v1.0.81` (on the release commit `330e92c8`) were pushed together at 00:05 PST on 2026-12-01, after the user's production sign-off. The run of record, Pipeline `46603844657` on `ef396b74`, came back red at about 01:22 PST: Backend and Native green, and the Windows and Android builds on `330e92c8` green, but the Frontend job failed in its real-engine gate on one row of the Family Tree browser check (`website/tools/verify/verify-family-tree.mjs`, leg 16, case 2, in WebKit only). That row sets the tree box's scroll with no node selected, turns Show the rest of the tree on and off, and checks that the tree kept its place; on GitHub's runner the box read the scroll back and then held zero.

**The cause, as both sessions read it.** A race in the check, not a lost place in the app. The check set the scroll right after the tree's first plane node appeared; the tree takes a scroll into its view in the frame callback after the scroll event, and the diagram's layout effect writes the view's place back to the box on any render that commits first (the arrival timeout, the size observer, the tab's 250 ms session hand-off), so the box was put back to the top before the tree recorded where it had been sent. It is not caused by this run's changes: the same row had been red once before for a different cause, which the other session had already fixed.

**The standing rule applied (v1.0.75, v1.0.77).** A red run of record stops the ship: no re-run, no moved tag, a fix forward with no version, and the next version is 1.0.82. So for 1.0.81 there was no `./release.sh`, no GitHub release, no update feed (`latest.json` stays at 1.0.80), no signed APK attached, and no TestFlight upload; the 1.0.81 IPA built and validated in D-24 stays unuploaded and is superseded. Nothing was written to App Store Connect.

**What did go out, and what corrects it.**
- **The tag stays** on `330e92c8`, with its three F-Droid changelogs (`10000811`, `10000812`, `10000814`) and the in-repo recipe naming that commit. F-Droid's update bot finds tags on its own, so it may add and build 1.0.81 before or beside 1.0.82; 1.0.81 holds the same app changes as 1.0.82, so that costs a user nothing. Its F-Droid state is read and written in `RELEASE_LEDGER.md` at the 1.0.82 ship, in one of the seven words.
- **The website.** The Pages deploy on `ef396b74` succeeded, so the public site has shown the 1.0.81 pill and footer, and the copy the user approved for this run, since about 00:10 PST, while no 1.0.81 release exists. The approved copy and the privacy policy's December 1, 2026 date are correct as published; the pill and footer are corrected by 1.0.82's version stamp when it is pushed.

## D-26: the fix is the other session's, harness only, and 1.0.82 is tagged only after its push reads green (Stage 6, The Deployer, 2026-12-01)

**Ownership.** The failing row belongs to the Family Tree build running in parallel (its branch `weft/family-tree-unseen-branches`), and that session owns the fix. This session stayed read-only on `website/tools/verify/verify-family-tree.mjs` and `frontend/src/components/familyTree/`, and ran no build, suite or browser check on this Mac while that session's verification ran.

**The fix, as committed in that session (not yet on `origin/main` when this was written).** Harness only (its commit `c0f2baac`): case 2 now sets the scroll and waits until the box holds it and a row the place rule keeps is drawn whole inside the box, which the tree draws only from a view that took the scroll; a scroll the tree throws back is set again, at most three times, and the check prints which set took. It reproduced GitHub's failure on this Mac by delaying frame callbacks after the set, and the reworked case passed under the same delay. That session also decided to leave the app's every-render write-back as it is, with its evidence, reversal and fix in its own D-108, so no app file moves and no QA round is owed for the fix. That session pushes the fix with its record commits (1.0.80's ledger entries, its context update and its D-108) as one fast-forward to `main` with no version, after a run of the Frontend job's steps and the native tests on a fresh clone (tracked files only, `CI=true`, Inter served). Its five commits touch no file this run's release changes, and none touches anything the app bundles.

**The gate for 1.0.82.** The Pipeline run on that push is the fix-forward run, and it must read green in every job (Backend, Frontend through the real-engine gate, Native) before `v1.0.82` is tagged. Then the 1.0.82 push, `main` and the tag together, gets its own run of record, which must also read green in every job before `./release.sh`, as for every release. Push order with the other session: this session pushes nothing to `main` until that session's push and run are done, and tells it before the 1.0.82 push (CLAUDE.md, Versioning; the release skill's two-ships section).

## D-27: the App Store waits for 1.0.82, which carries 1.0.79, 1.0.80 and 1.0.81 (the user, 2026-12-01, asked in the other session)

**Decision.** Asked in the other session whether to submit 1.0.80's TestFlight build to the App Store on its own now that 1.0.81 had stopped, the user chose to wait for 1.0.82 (that session's D-108). So the roll-up this run recorded in D-19 moves one version later: 1.0.79, 1.0.80 and 1.0.81 all reach the App Store within 1.0.82, on one new record, after one iPhone check of the exact 1.0.82 build.

**The builds.** 1.0.79 (1.0.79.1) `269851c5-5323-4dca-81a0-a2e5463d61e2` and 1.0.80 (1.0.80.1) `3097f74f-4eb4-4db9-8a46-efcf5c3f0ed7` are `VALID` on TestFlight with no record of their own; 1.0.81 has no build at all. 1.0.80's build stays the fallback if 1.0.82 is delayed, and the other session's record says the user is asked again if 1.0.82 is not on TestFlight by the end of 2026-12-02.

**The text.** 1.0.82's App Store What's New is the D-20 sentence unchanged: "The Family Tree can now show the rest of eBird's classification around your birds, grayed." The three F-Droid changelog files for 1.0.82 carry this run's gray text sentence, approved for 1.0.81 (H-13), because Android users received the Family Tree feature with 1.0.80. The new files still wait for the user's yes, as published copy (D-28).

**For the 1.0.82 sign-off.** The release skill's two-ships section now says a roll-up across two versions is the user's choice asked in the run that ships, and a relay from the other session is not the user's word. This decision was asked in the other session, so the 1.0.82 production sign-off in this run names the roll-up (1.0.79, 1.0.80 and 1.0.81 into 1.0.82) and the What's New, and the user's yes there is this run's record of it.

**The device check.** The one iPhone check covers this run's steps (the app opens; a Family Tree family row and a tree node hovered or tapped keep their second name readable; Search's highlighted row's scientific name reads clearly) and the other session's Expand all and press steps, which carry its Partial forward to this check. It is asked for after the 1.0.82 build reads `VALID`, before the record is created.

## D-28: the 1.0.82 release, prepared as file edits on a branch (Stage 6 phase A, The Deployer, 2026-12-01)

**Where it is.** Branch `release-1.0.82` in the main checkout, cut from `ef396b74` (`origin/main`). Local `main` stays at `origin/main`, because a Weft session start in this folder runs a bare `git push` of `main`. Nothing was pushed, tagged or built in this phase, and no suite, typecheck, build or browser check ran (the other session's fresh-clone run had this Mac).

**What 1.0.82 ships.** Exactly what 1.0.81 held (the gray text repair, Tauri 2.11.2 to 2.11.6 with tauri-plugin-fs 2.5.2, and the approved documentation and published copy already on `main`), plus the other session's harness fix and records, none of which the app bundles. No app source changes in this release.

**The release commit's shape, after 1.0.81's (D-23) and 1.0.77's (the precedent for a stopped version carried forward).**
- The six-file set: `frontend/package.json` and its lockfile's two root version fields, edited by hand; `src-tauri/tauri.conf.json` (`version`, and `bundle.android.versionCode` 1000082); `CHANGELOG.md`; `website/index.html` (the version pill's text, its `aria-label`, and the footer line, nothing else); the in-repo F-Droid recipe (`CurrentVersion` 1.0.82, `CurrentVersionCode` 10000824, and the three `Builds` entries' names and codes 10000821, 10000822, 10000824; their `commit:` lines move in the commit after the release commit, once its hash is final); and the three Fastlane changelogs, which are held (below).
- **The iOS app and widget plists stamped 1.0.82 (1.0.82.1)**, the values `tauri ios build --build-number 1` writes, so the archive leaves the tree clean, as at 1.0.80 and 1.0.81.
- **`CHANGELOG.md`** opens 1.0.82 as 1.0.77 opened after 1.0.76: 1.0.81 was tagged and never released, 1.0.82 carries all of it and changes nothing in the app beyond the version, and F-Droid may still offer 1.0.81. A second paragraph says 1.0.82 is the App Store release that carries 1.0.79, 1.0.80 and 1.0.81. The 1.0.80 and 1.0.81 entries, which name 1.0.81 as that release, are left as written, as 1.0.76's entry was left at 1.0.77; the new entry says they named 1.0.81 before its ship was stopped. Its Internal section names the harness fix and the three changelog files.
- **The three F-Droid changelog files are published copy, so they are held**, as `held/08-fdroid-changelogs-1.0.82.patch`: `10000821.txt`, `10000822.txt` and `10000824.txt`, each byte-identical to 1.0.81's approved `10000811.txt` (the H-13 sentence and a newline), plus their guard, `sciNameContrastWhatsNew1082PublishedClaims.test.ts`, whose code is 1.0.81's guard with the version code and label changed. The guard rides in the patch rather than in the release commit because it fails until the files exist, and 1.0.79's and 1.0.80's guards landed with their text the same way. 1.0.77 added no word-for-word guard for its carried-forward changelogs; the later releases did, so this follows them. `git apply --check` passes on the branch and on the other session's tip. The patch is applied, on the user's yes, into the release commit before any tag.
- **Unchanged on purpose.** The privacy policy's effective date stays December 1, 2026: this release changes no policy text, and that text has been live on the website since the 1.0.81 Pages deploy. No published picture is retaken: D-21's reasoning stands, and this release draws nothing new. The App Store description in `appstore/LISTING.md` is the one approved for 1.0.81 (D-16, D-19).

**If the push is not on December 1, 2026 (Pacific).** Only the 1.0.82 CHANGELOG heading's date moves, in the release commit, before the recipe's `commit:` lines are written.

**The iOS archive.** The 1.0.81 archive at the canonical path in `src-tauri/gen/apple/build/` and the 1.0.81 IPA are stale for 1.0.82 by version. Phase B moves that archive aside before the build (the skill's unconditional first step), builds 1.0.82 (1.0.82.1) from the release commit, signs the widget extension, exports, and runs `altool --validate-app`, uploading nothing until the run of record, `./release.sh` and the Android leg are done.

**Records not written in this phase.** `RELEASE_LEDGER.md` is written at the ship from `ledger-draft-1.0.82.md`, beside what the other session's push adds there. The release notes for The Chronicler are `release-notes-1.0.82.md`.

## D-29: the user's 1.0.82 sign-off, patch 08 applied, and the calls on phase A's open points (the user and the Orchestrator, 2026-12-01)

**The sign-off.** At 06:53 PST on 2026-12-01, at a Destructive Action gate in this run, the user confirmed the release of 1.0.82. The question named three things, and the yes covers each: 1.0.82 goes to every platform once the other session's fix-forward run reads green in every job and 1.0.82's own checks and iOS archive pass; the three F-Droid changelog files for 1.0.82 carry the sentence approved for 1.0.81 (H-13); and on the App Store 1.0.82 stands in for 1.0.79, 1.0.80 and 1.0.81, with the D-20 What's New. So the roll-up was chosen in the run that ships it, as D-27 planned and the release skill's two-ships section asks.

**What the yes does not move.** D-26's gate stands: nothing is pushed or tagged until the other session's push reads green in every job, and 1.0.82's own checks (the build, the full suite, the named guards) and the iOS archive's validation must pass first. A red check or a failed validation stops the push, as it would without the yes. The answer is the authorization for the push, the tag and `./release.sh`; it is asked again only if the push would carry an app-behavior change it did not name.

**Patch 08 applied.** `git apply` wrote the three files and their guard on `release-1.0.82`, and they were amended into the release commit, whose message now states the approval where it held a pending note. Checked after: `10000821.txt`, `10000822.txt` and `10000824.txt` are each byte-identical to `10000811.txt`, no file sits under the unsplit code, and the guard holds no non-ASCII byte, its em-dash escape intact. The release commit stays at the tip of the branch, after this record, so a date move (D-28) or phase B's rebase touches it alone.

**The Orchestrator's calls on phase A's open points.**
- The rollup list in `RELEASE_LEDGER.md` gains the missing 1.0.76 into 1.0.77 item at this ship, beside the closed 1.0.79, 1.0.80 and 1.0.81 item (`ledger-draft-1.0.82.md`, to do).
- The 1.0.80 and 1.0.81 entries in `CHANGELOG.md`, which name 1.0.81 as the App Store carrier, stay as written; 1.0.82's entry says why they no longer hold.
- The commit trailers stay as phase A wrote them.
- `ledger-draft-1.0.81.md` stays as a superseded draft.

**Still waiting for the other session's report.** The rebase onto its pushed `main`, the checks, the iOS archive and the recipe's `commit:` lines (phase B). None is done here, and no build, suite or browser check ran.

## D-30: phase B, the rebase, the checks, the 1.0.82 archive validated, and the recipe's commit lines; ready to push (Stage 6 phase B, The Deployer, 2026-12-01)

**The rebase.** The other session pushed its fix and records as one fast-forward: `origin/main` is `29641713`, six commits on `ef396b74` (`4c604032`, `1173e731`, `0b73d60d`, the harness fix `c0f2baac`, D-108 `f0ba7ef1`, D-109 `29641713`). Every path they change is the Family Tree harness, a rule file, the release skill, `CLAUDE.md`, or a record (`DECISIONS.md`, `RELEASE_LEDGER.md`, `ROADMAP.md`, `PRODUCT_CONTEXT.md`, `pipeline/`); nothing the app bundles. The release skill and `CLAUDE.md` read as they did at `f0ba7ef1` (the two-ships section, and the ordering of pushes to `main`). D-109 records the user's three changes against release delays (a slow-machine rehearsal before a tagged push, the tag only after green, a parallel real-engine gate), all to follow 1.0.82 as one maintenance change, so this ship keeps the agreed steps: `main` and the tag pushed together once the fix-forward run is green. `release-1.0.82` rebased onto `29641713` with no conflict, its three commits replayed in order, and the release commit stayed at the tip: **`a510921566a7f0bc92512756667b104bd9c47711`**, the commit `v1.0.82` goes on. The CHANGELOG heading keeps 2026-12-01.

**The checks, on the rebased release commit, each read on this Mac while the other session ran a browser sweep (load averages from about 3 to 47 during the runs).**
- **Frontend:** `npm run lint` clean; `npm run build` (which runs `tsc -b`, the typecheck) clean, with the long-standing chunk-size notice only.
- **The full vitest suite, run locally with the local-only timing switch unset:** 564 files passed and 5 skipped; 12,670 tests passed and 10 skipped; 123 s. No timing row went red, so no row was re-run or set aside.
- **The named guards, run on their own:** 8 files, 156 tests, all passed: `icloudKeysPublishedClaims` (its pill and footer row among them), `androidVersionSource`, `fastlaneMetadata`, `fdroidRecipe`, `iosSceneManifest`, `iosWidgetManifest`, and both `sciNameContrastWhatsNew108*` guards.
- **Red controls on the 1.0.82 guard,** each mutation restored from a scratch copy and checked by SHA-256 (no git inside the loop): `10000822.txt`'s text changed by one character turned the byte-for-byte row red; `10000824.txt` moved away turned the same row red; a file added under the unsplit code `1000082` turned the unsplit row red. After the restore the three files hashed as before, the guard read 3 of 3 green, and the tree was clean.
- **Em dash and non-ASCII:** no literal em dash in the new guard, the three changelog files, or any line the branch adds over `origin/main`; the guard holds no non-ASCII byte.
- **Backend (the Backend job's steps):** `ruff check .` clean on ruff 0.15.20 (CI's pin); `pytest` 2,085 passed, on this Mac's Python 3.15.2, newer than CI's.
- **Native (the Native job's step):** `cargo test --locked` on Rust 1.96.1, the pin in `scripts/android/toolchain.env`: 140 passed.
- **The widget extension's Swift tests** (the release skill's step before the archive): `snowraven_widgetsTests` on a local iPhone 17 simulator, iOS 27.2, 143 tests, 0 failures. The simulator was shut down afterwards; another session's booted simulator was left alone.
- **Not run, and why.** The fresh-clone rule (v1.0.77; the release skill) governs the fixes pushed unversioned after a red run of record, and the other session's clone of `f0ba7ef1` covered them (its D-109: every step of the three jobs green). The release commit changes version strings, `CHANGELOG.md`, three tracked changelog files and one guard that reads only tracked files, so a clone adds nothing the in-place runs miss. The real-engine gate was not run here: the other session's sweep holds the browsers on this Mac, and no harness under `website/tools/verify/` reads any file the release commit changes or asserts a version string (checked by search). The gate runs in the 1.0.82 run of record.

**The iOS archive, from `a5109215`.**
- **First steps:** no other `xcodebuild`, `tauri ios` or `release.sh` was running; the login keychain unlocked; Xcode 27.2 (27B52), first launch done, iOS SDK 27.2. The three `/tmp/xcshim` shims recreated. The 1.0.81 artifacts moved into `src-tauri/gen/apple/build/stale-1.0.81-never-uploaded/`: the device archive (1.0.81.1), its export with the IPA whose SHA-256 still read `208fbf66...` (D-24), and the simulator-build archive. None was ever uploaded, and none is for upload.
- **`tauri ios build --export-method app-store-connect --build-number 1`**, outside the sandbox from a login shell, the signing variables mapped inside a script with no value printed, `CARGO_BUILD_JOBS=4`: **BUILD SUCCEEDED** in 83 s, and Tauri's own export refused as the skill expects ("No Account for Team", "No profiles"). The archive reads 1.0.82 (1.0.82.1), written 09:41:36 PST. `vtool`: the app platform IOS, min OS 16.0, SDK 27.2; the widget extension platform IOS, min OS 17.0. All 27 swift-rs libraries are platform 2, so the swift shim held. The binary names `tauri-2.11.6`, `tauri-plugin-fs-2.5.2` and `tauri-runtime-wry-2.11.4`.
- **The tree:** the pre-stamped plists left no diff. The build's one tracked change was `project.pbxproj`'s `PRODUCT_NAME` re-quoted (two lines, the same value), restored with `git checkout`, as at 1.0.78 and 1.0.81; the tree then read clean at HEAD.
- **The widget extension** arrived "not signed at all"; signed ad hoc with `snowraven_widgets.entitlements`, it lists the App Group.
- **Manual export** with `~/.tauri/snowraven-ios-export-options.plist`: **EXPORT SUCCEEDED**. `src-tauri/gen/apple/build/export-1.0.82.1/SnowRaven.ipa` (gitignored), 16,782,536 bytes, **SHA-256 `8c2833b5faed7b26ac1f83ca46e5e3db37eef73aa24eef794c39e5eb0f291609`**. `DistributionSummary.plist`: the app under "SnowRaven iOS App Store iCloud AppGroup 20260924" with the App Group and the three iCloud keys (environment Production); the extension under "SnowRaven Widgets App Store" with the App Group alone; both 1.0.82 (1.0.82.1), certificate Apple Distribution to 2027-07-05. The IPA's own plists read 1.0.82 (1.0.82.1) for both.
- **`altool --validate-app`** on that IPA, 17:42:30 to 17:43:36 UTC: **VERIFY SUCCEEDED with no errors.** Nothing was uploaded and nothing was written to App Store Connect.

**The recipe.** Commit `706e8f40` sets the three `commit:` lines to `a510921566a7f0bc92512756667b104bd9c47711`; `fdroidRecipe` and `fastlaneMetadata` re-ran green (44 of 44).

**Ready to push.** Nothing is pushed or tagged. What stands before the push: the fix-forward run (Pipeline `46703871202`) read green in every job, and the other session told. The push is `main` and the annotated tag `v1.0.82` on `a5109215` together, in one atomic push; its own Pipeline run is then the run of record, read green in every job before `./release.sh`. The TestFlight upload of this IPA waits for that run, `./release.sh` and the Android leg, after its SHA-256 is read against the one above.

**If the push slips past 2026-12-01 (Pacific).** Re-dating the CHANGELOG heading amends the release commit, which changes its hash, so the recipe's `commit:` lines are rewritten to the new hash and the tag goes on the new commit. This IPA stays valid for it: the amend touches only `CHANGELOG.md`, which the app does not bundle, as D-24 argued for 1.0.81.

## D-31: the fix-forward run lost its Native job to GitHub's runner capacity; for this ship, a job GitHub never started may be re-run (the user, 2026-12-01)

**The event.** The fix-forward run, Pipeline `46703871202` on `29641713`, ended with Backend green and Frontend green end to end (1 h 6 min, the real-engine gate with the fixed Family Tree row included). The Native job (cargo test on macOS) was cancelled by GitHub before its first step: no runner was assigned, and GitHub's annotation says no hosted runner acquired the job after multiple attempts, with a notice about macOS arm64 capacity. It is the same event as 1.0.79's run of record (family-tree-unseen-branches D-97, in `DECISIONS.md`). So the run was not green in every job, D-26's gate did not open, and nothing was pushed or tagged.

**Why this is a job with no result, not a failure.** No step of the job ran, so it holds no test result either way. The same tests passed on this Mac on the rebased release commit (`cargo test --locked`, 140 passed, D-30) and in the other session's fresh clone of `f0ba7ef1` (its D-109); the run's own commit `29641713` adds only a record to `f0ba7ef1`.

**The question, and the user's choice.** The v1.0.75 rule allows no re-run and was written against re-running a failed timing row; it does not speak to a job that never ran. At 1.0.79 the user answered that once, as a one-time judgment (D-97), and the general question was left open in `ROADMAP.md`. Asked again at a gate in this run (about 12:45 PST), with three options, the user chose, in paraphrase: a job GitHub never started may be re-run, on this fix-forward run and, if the shortage recurs, on 1.0.82's own run of record; a job that actually ran and failed still stops the ship.

**Its exact scope.**
- **This ship only:** the fix-forward run `46703871202` and 1.0.82's run of record.
- **Never-started jobs only:** a job GitHub cancelled before its first step, with no runner assigned and no step run. A job with any step run is not covered: a failed test, a red Frontend or Backend job, or a timing row that fails still stops the ship and fixes forward (v1.0.75, v1.0.77). A re-run job that runs and fails is such a job.
- **The re-run is of that job alone, on the same commit;** the jobs that ran stand as read. A green re-run makes the run green in every job.

**What it does not change.** No standing rule file changes here: `CLAUDE.md`, the release skill and `.claude/rules/` keep the v1.0.75 wording, and `ROADMAP.md`'s open question is not closed by this entry. The other session owns the follow-up maintenance change (its D-109), which may write such a rule; this entry is the record of a choice for one ship.

**Done, and what follows.** The Orchestrator re-ran only the Native job (`gh run rerun 46703871202 --job 142844512034`, attempt 2); its result was pending when this was written. The attempt-2 result, the push of `main` and `v1.0.82`, and 1.0.82's run of record, with any re-run under this decision, are recorded in the deployment record at the ship. The tag target `a5109215` and the recipe's `commit:` lines are unchanged.

## D-32: the 1.0.82 push and both runs read green in every job, each with a never-started Native job re-run under D-31 (Stage 6 deployment record, The Deployer, 2026-12-01)

**The push.** `main` and the annotated tag `v1.0.82` went to `origin` together at 12:51 PST (20:51 UTC) on 2026-12-01: `origin/main` is `0a5e7e3f` (D-31's record commit, after the recipe commit `706e8f40`), and the tag object `88a4761b` points at the release commit `a510921566a7f0bc92512756667b104bd9c47711`. Read again at 22:00 UTC before anything ran: local `main` equal to `origin/main`, the tree clean, no `v1.0.82` release yet, `v1.0.80` the latest.

**The fix-forward run, Pipeline `46703871202` on `29641713`:** attempt 1 ran Backend (17:30:12 to 17:30:45 UTC) and Frontend (17:30:13 to 18:36:41 UTC), both green; its Native job `142844512034` was cancelled at 17:45:12 UTC with no runner assigned and no step run. Attempt 2 ran that job alone (`142981101578`, 20:49:02 to 20:50:07 UTC), green, 9 steps. Green in every job, under D-31.

**The run of record, Pipeline `46742363742` on `0a5e7e3f`:** attempt 1 ran Backend (20:51:22 to 20:51:55 UTC) and Frontend (20:51:24 to 21:57:13 UTC, 65 min 49 s, the real-engine gate included), both green; its Native job `142982668145` was cancelled at 21:06:21 UTC with no runner assigned and no step run, the same capacity event. Attempt 2 ran that job alone (`143027171792`, 21:58:38 to 22:00:10 UTC), green, 9 steps. Green in every job, under D-31's second named case. No job that ran was re-run.

**On the tag's commit `a5109215`:** Windows Build `46742362555` and Android Build `46742362605`, both green on attempt 1 and each the only run of its workflow on that commit. The website deploy `46742363416` on `0a5e7e3f` is green, so the public pill and footer read 1.0.82 again.

**Before `./release.sh`:** the login keychain read unlocked (`security show-keychain-info`, no prompt); no other `release.sh`, `tauri ios`, `xcodebuild`, `altool` or emulator process was running; one-minute load 4.4; Node 24.18.0 against `.nvmrc` 24; `gh` signed in; both macOS Rust targets installed.

## D-33: the desktop leg, released and verified (Stage 6 deployment record, The Deployer, 2026-12-01)

**What ran.** `zsh -lc ./release.sh`, 22:02:15 to 22:07:56 UTC (14:02 to 14:07 PST), exit 0: the universal build with the iCloud overlay, the bundle version check (1.0.82), the iCloud entitlement and embedded-profile check, the DMG styled and signed, notarization submission `b71afbb6-d8e7-4907-b62d-5d3ae0dcbd16` **Accepted** and stapled, the Windows installer fetched from the run pinned to the tag's commit and signed for the updater with the local key, and the release published.

**The release:** `465508843` (https://github.com/dtgibson/snowraven/releases/tag/v1.0.82), published 2026-12-01 22:07:56 UTC, not a draft or prerelease, now `releases/latest`. Its assets:
- `SnowRaven_1.0.82_universal.dmg` (`819444641`, 32,144,730 bytes, SHA-256 `fe88ae8455fbac1765b66d458bbae880be3ff6b8e818b46ba38c58c060d6a765`);
- `SnowRaven-updater.app.tar.gz` (`819444639`, 31,830,024 bytes) and its `.sig` (`819444638`);
- `SnowRaven_1.0.82_x64-setup.exe` (`819444637`, 10,509,638 bytes, SHA-256 `a9bf877a38e91d889f2f52a0e6295e34d9b93e90b1e2575eb66aedc31608bf6f`) and its `.sig` (`819444635`);
- `latest.json` (`819444669`).

**Verified on independent downloads of the published files.**
- **Mac:** the DMG passes `codesign --verify --verbose=2` (valid on disk, satisfies its Designated Requirement), `xcrun stapler validate` (worked) and `spctl -a -t open --context context:primary-signature -vv` ("accepted", source "Notarized Developer ID", the Developer ID Application identity of team `8QKC3L2FKP`).
- **Windows:** the published installer is byte-identical to the artifact of `46742362555` (both `a9bf877a...f6bf`), the only Windows run on the tag's commit; unsigned for Authenticode, as always.
- **Update feed:** `latest.json` reads version 1.0.82 (`pub_date` 22:07:52 UTC) with `darwin-aarch64` and `darwin-x86_64` both on `SnowRaven-updater.app.tar.gz` and `windows-x86_64` on `SnowRaven_1.0.82_x64-setup.exe`; each signature equals the content of its `.sig` asset, and `releases/latest/download/latest.json` serves the identical file. Every desktop install updates from 1.0.80 to 1.0.82; 1.0.81 has no desktop release.

## D-34: the Android leg: signed, checked on the emulator, and the check is Partial by the standing decision (Stage 6 deployment record, The Deployer, 2026-12-01; written before the attach)

**Preflight** (`scripts/android/preflight.sh`, 22:04 UTC, no toggles): passed. JDK 17, build-tools 36.0.0, Gradle 8.14.3, cargo-tauri 2.11.2, the keystore opening with its alias, the version pair 1.0.82 and 1000082 on the formula, the tag pushed at `a510921566a7`, the three per-processor changelogs present at the tag, and the artifact of Android Build `46742362605` (pinned to the tag's commit): exactly one APK, `SnowRaven_1.0.82_android_universal_unsigned.apk`, package `com.dtgibson.snowraven`, `versionName` 1.0.82, `versionCode` 1000082, not debuggable. Its one warning, HEAD differing from the tag's commit, is expected: `main` carries record commits after the release commit. The unsigned APK's SHA-256 is `36eeafcec83b7ec72f673d3450f6c0207e3d6d382a428cd89f5e682b8e994983`.

**Sign** (`scripts/android/sign.sh`, 22:04 UTC, with `SNOWRAVEN_ANDROID_SIGNER_SHA256` set to the recorded digest): v2 and v3 verified, v1 off; the signer equals the keystore's own certificate and the recorded digest, **`42a3576e445bda4a994793f2ffa056663113275c9805eb2f6cffdc252375996a`**. The signed `SnowRaven_1.0.82_android_universal.apk` has SHA-256 **`a936f8baa1ee846ce4423009b8657b587e6cd3427404736d3dfd82951ad00bf4`**, in a private temp directory.

**The emulator check, on those exact bytes** (22:04 to 22:08 UTC). The local `sr-api36-phone` AVD (API 36, Google APIs image) was started by this session on its own console port, `-port 5580 -gpu host`, and every `adb` call went to `emulator-5580` by serial through a wrapper that cannot address anything else. No other emulator or simulator was running. Airplane mode was on before the install, so nothing left the emulator. Its quick-boot state held 1.0.79 with the synthetic demo backup seeded at 1.0.79's check, and its clock read 2026-11-24 (a saved state with no network time); its log times are that clock's.
- **Before the install:** WebView `133.0.6943.137` (major 133, unchanged since the last measurement); the crash buffer empty; all log buffers cleared.
- **Install over 1.0.79:** `Success`, so the same-signer install-over path holds. It reads `versionName` 1.0.82, `versionCode` 1000082, minSdk 26, targetSdk 36. Cold start `Status: ok`, `LaunchState: COLD`, `TotalTime` 350 ms, to Weather drawn in full with both key notices.
- **Search, the highlighted row** (this release's own surface): More, then Search, then "pigeon" drew one species row, Rock Pigeon, with *Columba livia* at the right in the gray on white. An arrow-down key event (as a hardware keyboard sends) highlighted the row: the fill `#F0FAF4` (`--sr-accent-bg-hover`) and a green outline, and the scientific name's ink **`#0F1117` (`--sr-text`), 17.69:1**, the value QA measured (17.689, light). Before the change that name stayed gray on this fill (QA's HEAD reading, 4.946 light).
- **Family Tree** (this release's own surface): 149 species, 45 of 249 families, 19 of 45 orders, as at 1.0.79 and 1.0.80. In the table, a family row's second name (Anatidae) reads **`#676D7B` on white, 5.18:1**, the new light gray exactly (D-01). Tapping the row expanded it, and the species' scientific names on the panel's `#FAFAFA` fill read `#676D7B`, 4.97:1. In the tree, opened full screen, a tap on the Pigeons and Doves family selected it (the panel named the family, Columbidae, with its figures), and the selected node's second name reads **`#676D7B` on the selected fill `#E8F5EE`, 4.62:1**, above 4.5; the old gray read 4.311 to 4.398 on that state (QA, 1c). Hover does not exist on a touch emulator, so the hovered row and node are covered by QA's desktop readings, not here.
- **After the session:** the crash buffer held 0 lines; the main log (2,209 lines) held no `FATAL EXCEPTION`, no SnowRaven `AndroidRuntime` line and no ANR; the app was alive (`pidof` answered) and the resumed activity. The emulator was then stopped by serial (`emu kill`).
- **Readings method:** each value is read from the screenshot's pixels in a box over the text: the most common color as the fill, the darkest as the ink, and the WCAG ratio between them. The thirteen screenshots and the two log captures are in the session scratchpad, not committed.

**The decision, written before the attach.** The user owns no Android device (CLAUDE.md, Versioning: every Android device check is Partial on emulator evidence by standing decision, as at 1.0.53 to 1.0.80). So the check of these bytes is **Partial on the API 36 emulator evidence above**, and the APK is attached with `ANDROID_DEVICE_CHECK=partial` and `ANDROID_CHECKED_SHA256` set to the signed file's SHA-256 above, which is the file installed on the emulator (its SHA-256 read immediately before the install).

**Attached, after this entry was committed (`871b5e9d`).** `scripts/android/attach.sh` with `ANDROID_DEVICE_CHECK=partial`, `ANDROID_CHECKED_SHA256` and `SNOWRAVEN_ANDROID_SIGNER_SHA256` as above: the signer equals the keystore's certificate, the file is byte-identical to the checked one, package and version 1.0.82 (1000082); uploaded to `v1.0.82` and downloaded back with the same SHA-256. The release lists `SnowRaven_1.0.82_android_universal.apk` as asset `819454774`, 80,176,770 bytes, created 2026-12-01 22:10:43 UTC, digest `sha256:a936f8baa1ee846ce4423009b8657b587e6cd3427404736d3dfd82951ad00bf4`. Nothing was sent to fdroiddata: no toolchain pin or recipe build step changed.

## D-35: TestFlight build 1.0.82.1 is uploaded and VALID; App Store Connect read, and no record or submission made (Stage 6 deployment record, The Deployer, 2026-12-01)

**The IPA.** `src-tauri/gen/apple/build/export-1.0.82.1/SnowRaven.ipa` (gitignored), 16,782,536 bytes, SHA-256 `8c2833b5faed7b26ac1f83ca46e5e3db37eef73aa24eef794c39e5eb0f291609`, equal to D-30's, read before the validation and again before the upload. Its own plists read `com.dtgibson.snowraven` and `com.dtgibson.snowraven.widgets`, both 1.0.82 (1.0.82.1). No other `altool`, `xcodebuild` or `tauri ios` process was running.

**What ran,** from a login shell with `DEVELOPER_DIR` exported and the upload key and issuer read from that shell (each present, by length only; no value printed):
- `xcrun altool --validate-app`, 22:11:16 to 22:12:09 UTC: **VERIFY SUCCEEDED with no errors.**
- `xcrun altool --upload-app` on the same file, 22:12:17 to 22:13:17 UTC (14:12 PST): **UPLOAD SUCCEEDED with no errors**, Delivery UUID **`7ebb04cc-e26d-4aac-971e-c7c1f833d4c1`**, 16,782,536 bytes transferred, plus the routine `CDUploaderStateInfoResumeFilePath` line earlier ships record.
- A GET-only poll every 30 s: no build on the 1.0.82 train at 22:13:38 UTC; **build 1.0.82 (1.0.82.1), id `7ebb04cc-e26d-4aac-971e-c7c1f833d4c1`, `VALID`** at 22:15:38 UTC, `uploadedDate` 22:14:03 UTC, min OS 16.0, `usesNonExemptEncryption` false, not expired.

**App Store Connect, read GET only with the metadata key** (the committed client in `pipeline/app-store-listing-polish/asc/`, driven by a read script in the session scratchpad):
- **Before the upload (22:02:40 UTC):** 40 version records, all `READY_FOR_SALE`, the newest 1.0.78 (`9538a0ec`), so 1.0.78 is the live version; no record for 1.0.79, 1.0.80, 1.0.81 or 1.0.82; 10 review submissions, all `COMPLETE`; 104 trains and 112 builds, every build `VALID`. 1.0.79 has a train with one build, 1.0.79.1 `269851c5-5323-4dca-81a0-a2e5463d61e2`, `VALID`, unexpired, and no record; 1.0.80 likewise, 1.0.80.1 `3097f74f-4eb4-4db9-8a46-efcf5c3f0ed7`; **1.0.81 has no train and no build**. From 1.0.13 on, 68 trains, 29 with no record of their own, the 29 the ledger expects (its 27 plus 1.0.79 and 1.0.80).
- **After the upload (22:16:02 UTC):** 40 version records, all `READY_FOR_SALE`; 10 review submissions, all `COMPLETE`; 105 trains and 113 builds, every build `VALID`; the new 1.0.82 train holds exactly one build, 1.0.82.1 `7ebb04cc`, and has no record; still no 1.0.81 train. From 1.0.13 on, 69 trains, 30 with no record, the 29 plus 1.0.82 until its record exists.

**Not done, by the brief.** No App Store version record was created, nothing was written to App Store Connect, and nothing was submitted: the record, its What's New (D-20) and the listing read-back, and the submission all wait for the user's iPhone check of this exact build (the v1.0.31 rule; D-27 lists the steps).

## D-36: F-Droid read for 1.0.79 to 1.0.82; nothing sent to fdroiddata (Stage 6 deployment record, The Deployer, 2026-12-01)

**Read** at 22:02:58 UTC and again at 22:16:10 UTC on 2026-12-01, unchanged between the two, from fdroiddata's recipe on `master`, its commit history for the file, F-Droid's build log for each code, and f-droid.org's published list (all public; nothing was sent anywhere).
- **The recipe:** `CurrentVersion` 1.0.79, `CurrentVersionCode` 10000794. The newest commit to the file is the bot's `523478d7`, "bot: Update SnowRaven to 10000794", 2026-12-01 08:47:53 UTC, which added 1.0.79's three entries on `4bc0391b` (the `v1.0.79` commit). There is no entry for 1.0.80, 1.0.81 or 1.0.82, though `v1.0.80` (2026-12-01 05:39 UTC) and `v1.0.81` (08:05 UTC) were pushed before that commit, so the bot's run took 1.0.79 rather than the newest tag. Before it, `9d61285b` (2026-11-29) added 1.0.78.
- **The build logs:** 10000791/2/4, 10000801/2/4, 10000811/2/4 and 10000821/2/4 all answer 404 (not attempted). 1.0.78's 10000781/2/4 each end "Successfully built" from `80602f19`.
- **Published:** 1.0.77, 1.0.76 and 1.0.74 (three codes each), `suggestedVersionCode` 10000774.

**In the ledger's words:** 1.0.82 is **included and this tag not yet built**, and so are 1.0.80 and 1.0.81, none of them yet in the recipe; 1.0.79 is **included and this tag not yet built**, now with its own entries; 1.0.78 is **included and built, not yet published**. The bot adds the newest tag it finds, so its next run most likely adds 1.0.82, which would leave 1.0.80 and 1.0.81 superseded on F-Droid by 1.0.82; the next read records which. The 1.0.80 entry's expectation (1.0.79 superseded by 1.0.80) did not hold, and the draft corrects the 1.0.78, 1.0.79 and 1.0.80 entries in place from this read.

**Nothing sent:** this tag changes no `scripts/android/toolchain.env` pin and no recipe build step, so the skill owes no merge request.

**The ledger.** `ledger-draft-1.0.82.md` now carries every id above; what stays open is the App Store record step only. The 1.0.76 into 1.0.77 rollup item (D-29) is drafted beside the closed 1.0.79, 1.0.80 and 1.0.81 item, with a sentence saying it is the third time the list was found incomplete. `RELEASE_LEDGER.md` is not edited yet. (Superseded by D-37: the closed item became an open one, and the ledger was written in that errand.)

## D-37: the iPhone check of 1.0.82 found a Family Tree defect; nothing is submitted, and 1.0.82 rolls up on the App Store (the user's report, 2026-12-01; recorded by The Deployer)

**The check.** After TestFlight build 1.0.82 (1.0.82.1), `7ebb04cc-e26d-4aac-971e-c7c1f833d4c1`, read `VALID` (D-35), the user checked it on their iPhone on 2026-12-01 and reported a defect, relayed by the Orchestrator and recorded here in paraphrase: in the Family Tree's tree view, once Fit has been pressed, the tree stops responding to taps and other interaction until Expand all, Collapse all or Reset is pressed.

**What is and is not confirmed.**
- Implied by the report, not stated as passes: the build installed and opened, the Family Tree's tree view drew, and Expand all, Collapse all or Reset brings interaction back.
- Not confirmed: the user has not said whether the other steps passed (this release's own steps, a Family Tree row and tree node keeping their second name readable and Search's highlighted scientific name reading clearly; and the Family Tree steps 1.0.79 and 1.0.80 owe), so none of them is recorded as passed.
- Not reproduced. The defect is read as outside 1.0.82's own changes (the gray tokens and the Tauri patch) and as present since the tree's Fit control first shipped, which the run that shipped it would place at 1.0.79 or 1.0.80; neither reading is confirmed by a reproduction. This session's emulator check of 1.0.82 (D-34) did not press Fit, so it neither shows nor rules out the defect. At 1.0.80's emulator check (`RELEASE_LEDGER.md`, its Android entry) Fit was pressed, and the entry records no tap on a tree node between Fit and the next Expand all, so that check would not have shown it either.

**Nothing submitted.** No App Store version record was created for 1.0.82, nothing was written to App Store Connect, and nothing was submitted (the v1.0.31 rule: a device check that does not pass stops the submission). Build 1.0.82.1 stays on TestFlight with no record of its own.

**The hand-off.** The report goes to the other open session, which owns the Family Tree code (`frontend/src/components/familyTree/` and `website/tools/verify/verify-family-tree.mjs` stay read-only for this session). The fix ships as the next version on every platform, by standing practice for a defect found at the device check.

**1.0.82's App Store disposition: a ROLLUP into the next version that reaches the App Store, planned as 1.0.83,** together with 1.0.79, 1.0.80 and 1.0.81, which roll into that version rather than into 1.0.82 (D-27, D-29). No record exists for any of the four, so nothing is withdrawn. The version that carries them writes their record and submission ids in `RELEASE_LEDGER.md`, and its sign-off names the roll-up, as D-27 asked of this one.

**What stays released.** Mac and Windows 1.0.82 (D-33) and the Android APK (D-34) stay released and are not rolled back: the defect is read as older than 1.0.82, and a desktop or Android leg is never held back by the App Store leg.

**The ledger.** `ledger-draft-1.0.82.md` is reworked to this disposition (the record and submission slots removed, the rollup item reopened with 1.0.82 in it), and `RELEASE_LEDGER.md` is written from it in the same errand, as the one writer until this session's records push, by agreement with the other session, which asked for the Android-line corrections to its 1.0.79 and 1.0.80 entries.
