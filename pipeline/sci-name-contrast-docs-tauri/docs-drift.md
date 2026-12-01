# Documentation drift after the recent releases (Stage 1, The Evaluator)

Read from `main` at `92587810` against `CHANGELOG.md` 1.0.60 to 1.0.79 and `RELEASE_LEDGER.md`. Findings only; no copy is written here. Key findings were re-read at the source before this file was written.

Baseline: the last whole-document audits closed 2026-07-30 and 2026-08-06; the website and README were rewritten on 2026-09-21; Help was refreshed on 2026-10-02; the privacy policy's effective date was last set on 2026-10-05. Since then each feature has added to its own surface.

## The hard rule for this part

`website/`, `README.md`, `appstore/LISTING.md` (and what is written into App Store Connect), the App Store What's New, `PRIVACY_POLICY.md` / `website/privacy.html` and the F-Droid listing (`fastlane/metadata/android/en-US/`, changelogs included) are published copy. **No change to any of them is made, one-word fixes included, until the user has read the exact new wording and said yes.** The Engineer prepares every such change as a HELD patch in `pipeline/sci-name-contrast-docs-tauri/held/`, with the exact before and after, rendered for review (the website and README as pages, store text in full), and applies nothing until an explicit yes. The README and website keep the fixed register: one or two sentences per tab, in `TAB_LABELS` order; a tab's copy is at most one proposed sentence, never an append. `docs/HELP.md`, `ACCESSIBILITY.md` and in-app text are edited without a stop.

Legend: **HOLD** = published, user's yes first. **FREE** = edited without a stop. Severity: wrong (a claim that is now untrue), missing (a shipped thing not mentioned where the register says it should be), low, cosmetic.

## docs/HELP.md (FREE; bundled into the app through `HelpDocs.tsx`, so an edit changes the bundle)

Current through 1.0.79 on every feature: the rest of the tree, the all-white pigeon figure, Splits/Lumps/Renames, the phone map stills, Search places, the Hotspot Reports order, Life Lists by region, Include Exotics on by default.
1. Low. "Remembered on this device" for the Calendar overlays (about line 548), the Targets county (about 562) and the phone landscape tip (about 176, 489). On web/Pi these are saved on the server. The house phrasing since 1.0.70 is "SnowRaven remembers". This is inbox idea `479b925e`; the published-claims tests that pin these lines move with them.
2. Low. Under Default Files, "Clearing the eBird backup also removes..." gives examples and leaves out the stored per-region hotspot lists (1.0.62) that the privacy policy names. It says "for example", so it is not wrong.
3. Cosmetic. Platform lists without the serial comma ("iPhone, iPad and Android") at about lines 3, 5, 91, 825, 831 and in two headings (about 833, 925). A heading change changes its anchor, so `HelpDocs.tsx`'s table of contents and `helpToc.test.ts` change with it; the Engineer may fix the body lines and leave the headings.

## website/index.html (HOLD)

Right today: the version pill, its label and the footer read 1.0.79; the platform sentence; store links in the platform list and the install cards.
1. **Missing, a whole tab: Targets** (shipped 1.0.39). The other tabs are present and in order. Adding a row between Calendar and Multimedia flips the picture side of every later row and needs a new screenshot from the demo data (`websiteFigureDimensions.test.ts`). Inbox idea `85713452` holds README wording the user approved for this row; the website row itself still needs its own yes.
2. Low. The "Updating:" line (about 540) names desktop and self-hosted installs only; the README also names the App Store and F-Droid.
3. Low. The privacy band says data is "stored only on your device unless you turn on iCloud syncing"; the policy also mentions the phone's own backups. README and the App Store description carry the same approved sentence. Record, and ask whether the user wants it touched; do not change it on our own.
4. Cosmetic. "macOS" in the hero and platform list where the house word is "Mac"; the hero lede lacks the serial comma the README has; the footer links the App Store but not F-Droid.

## PRIVACY_POLICY.md and website/privacy.html (HOLD; kept identical)

Right today: the two texts match apart from the page's lead band, which is by design; the list of what Clear removes matches every `purgeDerivedOnClear` row in `lib/clearDerived.ts` and its `cacheInventory.test.ts` pair; no version from 1.0.70 to 1.0.79 added a host or a request, or moved one.
1. **Wrong: the effective date.** Both say "October 5, 2026"; the text changed in 1.0.62, 1.0.66 and 1.0.69, and the policy's own Changes section promises a revised date. No guard pins it.
2. Low. One image host is not named: eBird's site-icon redirect target, an Amazon S3 bucket, allowed in the CSP's `img-src` since 1.0.49. Every other CSP and `http:allow-fetch` host is named.
3. Low. The Statistics paragraph's "What is new here is that a figure ... now depends on a lookup" is v0.5.87 framing; later figures also depend on stored lookups.

## README.md (HOLD)

Current: every tab in order, the platform list, store links, the updating line.
1. Low. The Attribution section omits NOAA, which the website footer credits.
2. Low. The same privacy sentence as website item 3.

## ACCESSIBILITY.md (FREE)

1. **Wrong until Part 1 ships.** It says the app follows WCAG 2.1 AA in both themes (about line 87); the three pairs in `contrast-scope.md` do not. If the contrast fix lands in the same release, nothing is added; otherwise a Known Exceptions entry is owed.
2. Missing. The Family Tree (1.0.77) is not described: the tree's one tab stop with arrow keys moving the selection, Enter and Space, the zoom keys, Find as a combobox, fullscreen with Escape, and the phone's still with its Open the tree button. ROADMAP.md (v1.0.77 item 1) records this, and notes that a new passage owes a published-claims guard in the same change.
3. Low. The newer pickers are not named: Life Lists' Region picker (1.0.70), Hotspot Reports' Location picker (1.0.71), Family Tree Find. Only the species picker and Search are.

## appstore/LISTING.md (HOLD; a description change goes onto 1.0.80's store record, never 1.0.79's, which is still open in the parallel ship)

Right today: the promotional text and keywords.
1. **Missing, a whole tab: Targets.** A line would take the description from about 3,916 to about 4,160 characters against Apple's 4,000, so something else is trimmed. The recorded length is pinned by three surface guards.
2. **Wrong by omission: "Also available free for Mac and Windows, and self-hosted on a Raspberry Pi"** leaves out Android (on F-Droid since 2026-10-14).
3. Low. The Species Detail line lacks the 1.0.74 splits, lumps and renames clause the README, website and F-Droid carry.
4. Low, notes in the file that are not entered into App Store Connect: the name-check note still says "awaiting"; "Version: 1.0.0, build 1"; the privacy-label reasoning says the escapee check runs "only when the user turns it on", which has not been true since Include Exotics started on (1.0.69), though the label's answer (nothing reaches the developer) is unchanged; the "features since" list stops at 1.0.42; the review-keys note says the review notes walk every tab, and `REVIEW_NOTES.md` predates seven of them.

## F-Droid listing (HOLD; F-Droid reads it from the tagged commit, so an approved change lands before the 1.0.80 tag)

Right today: 1.0.79's three changelog files exist and are identical, with none under the unsplit code; title and short description; the phone and tablet pictures (no nav item or drawn label changed since the 1.0.76 retake).
1. **Missing, three tabs: Life Lists (1.0.63), Hotspot Reports (1.0.71), Family Tree (1.0.77).** `full_description.txt` is 3,964 of 4,000 characters, so adding them needs a real cut, not an append.

## This run's own release copy (HOLD)

If this run ships 1.0.80, its What's New sentence and the three F-Droid changelog files (`10000801.txt`, `10000802.txt`, `10000804.txt`) are published copy and wait for the user's yes, as every release's do.

## Guards that pin text on these surfaces

An edit to pinned text updates its guard in the same change, and the FULL vitest suite runs after it (CLAUDE.md, v1.0.53). Main ones, all in `frontend/src/lib/` unless noted:
- Website: `icloudKeysPublishedClaims` (pill and footer), `familyTreeSurfacesPublishedClaims` (row alternation and order), `hotspotReportsSurfacesPublishedClaims`, `lifeListsSurfacesPublishedClaims`, `websiteFigureDimensions`, plus the per-feature `*PublishedClaims` suites.
- README: the same, plus `calendarOverlaysPublishedClaims`, `targetsPublishedClaims`, `widgetsPublishedClaims`.
- LISTING.md: `familyTreeSurfaces`, `hotspotReportsSurfaces`, `lifeListsSurfaces` (each checks the recorded description length), `icloudBarChart`, `icloudKeys`.
- Privacy policy and page: `privacyPageParity`, `statementsPublishedClaims` and the per-feature claims suites, `clearDerived.test`, `tauriHttpScope.test`; `components/Settings.clear.test.tsx`.
- F-Droid: `fastlaneMetadata` (the 4,000-character limit, per-processor changelogs, pictures), `familyTreeRestOfTreeWhatsNewPublishedClaims`.
- HELP.md: `helpToc` with `HelpDocs.tsx`, and the per-feature Help claims suites.
- ACCESSIBILITY.md: `familyTreePublishedClaims`, `mapStillPublishedClaims`, `statementsPublishedClaims`, `tabOrderCoverage`, `palettePublishedClaims`.
