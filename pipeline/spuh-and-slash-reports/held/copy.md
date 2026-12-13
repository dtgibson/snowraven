# 1.0.86 held copy (spuh-and-slash-reports)

Prepared by the Deployer on 2026-12-13. Nothing here is written to a published surface until the user has read it and said yes. `apply-held.sh` writes it, group by group.

## App Store What's New (written to App Store Connect, not to the repository)

> Species Detail now lists the slashes and spuhs in your backup, and a species' page shows the slash reports that could have been it.

- 131 characters, one sentence, ASCII, no em dash. The tab name keeps its capitals; nothing else is capitalized mid-sentence.
- The single source is `held/whats-new.txt`. `asc-1086.mjs whats-new` reads it and refuses unless the committed `10000864.txt` is the same line.
- 1.0.85 was approved and is live, so 1.0.86 gets a record of its own and the sentence covers 1.0.86 alone. Nothing rolls up.

## F-Droid changelogs (published copy)

The same line, with a newline, in all three per-processor files. Each file is 132 bytes, well under F-Droid's 500.

- `fastlane/metadata/android/en-US/changelogs/10000861.txt`
- `fastlane/metadata/android/en-US/changelogs/10000862.txt`
- `fastlane/metadata/android/en-US/changelogs/10000864.txt`

No file is written under the unsplit code `1000086`. The guard `frontend/src/lib/slashSpuhWhatsNew1086PublishedClaims.test.ts` is generated from `whats-new-guard.test.ts.in` with the text as a literal. It pins version code 1000086 and names this release. It sits in a file the run does not otherwise edit, like the 1.0.80 to 1.0.85 guards.

If the user picks other words, write them as the one line of `whats-new.txt` and run `WHATS_NEW_CHANGED=1 held/apply-held.sh changelogs`. The script checks the line's shape (one ASCII sentence ending in a period, under 500 characters, no em dash, double quote or backslash) and generates the files and the guard from it. Then run the guard.

## CHANGELOG.md entry (part of `version-1.0.86.patch`)

```
## [1.0.86] - 2026-12-13

### Added
- **Slashes and spuhs on Species Detail.** The row under the species selector gains a third control, "Slashes and spuhs", beside Subspecies and forms and Splits/Lumps/Renames. It lists every slash (such as Greater/Lesser Scaup) and every spuh (such as scaup sp.) in your backup, in two groups, with how many reports you entered under each, always over the whole backup. Picking a name turns on Show all forms and opens that name's page. A name the app's eBird taxonomy does not hold is still listed, marked as not in the app's taxonomy, and is assigned to no species.
- **Potential slash reports.** A species that one of your slashes names gets a card saying how many of those slash reports could have been it, with one line per slash that opens the slash's page. It follows the county and date filters, a slash that names three species counts for each of them, spuhs are left out, and each of these reports still counts toward no species, so no species count or total changes.

### Internal
- Which names are slashes or spuhs, and which species each slash names, comes from a new build-time record of eBird's taxonomy, `frontend/src/assets/ebird-slash-spuh.json`, written by the existing snapshot generator (`scripts/build-ebird-taxonomy.mjs`, through `scripts/lib/ebirdSlashSpuhDerive.mjs`) inside its revision check, failing closed; `taxonomySlashSpuhAsset.test.ts` re-derives it without the generator, and the annual taxonomy runbook carries it. It is loaded lazily, off the entry chunk. No third-party request, endpoint or host is added, and nothing new is stored.
- The Sightings filter predicate moved into `frontend/src/lib/sightingsView.ts`, so the Sightings card and the new figure read one definition; `SpeciesDetailSightingsGolden.test.tsx` pins the card's output across the filter combinations.
- A real-engine check, `website/tools/verify/verify-slash-spuh.mjs`, measures the layout at four sizes in Inter and the fallback face, the accessibility tree and keyboard, the network and a 2,037-row panel, in Chromium and WebKit, in its own `slash-spuh` shard with a 900 s budget and a 25-minute GitHub job.
- The synthetic demo dataset gains six made-up slash and spuh reports at one place, on checklists it already holds (`SLASH_SPUH_ROWS` in `website/tools/gen-demo-data.mjs`); `buildDemoData({ slashSpuh: false })` reproduces the earlier dataset byte for byte.
- The F-Droid changelog for this release is three identical files (`10000861.txt`, `10000862.txt`, `10000864.txt`), pinned word for word by `slashSpuhWhatsNew1086PublishedClaims.test.ts`, and the in-repo F-Droid recipe names 1.0.86.
```

`CHANGELOG.md` is a historical record, outside the published-copy gate. It is shown here so the What's New and the entry can be read together.

## Website version stamp (part of `version-1.0.86.patch`)

`website/index.html` line 48: `<span class="version-pill" aria-label="Version 1.0.86">v1.0.86</span>`. Line 604: `<p class="footer-version">SnowRaven v1.0.86 · Free &amp; open source</p>`. Only the version moves. This is the version-stamp step CLAUDE.md allows; no other word on the page changes.

## Nothing else becomes untrue (swept 2026-12-13)

The brief proposed no published sentence for this feature (strategic brief: "Published copy: none proposed"), so none is held.

- **`README.md`, `website/index.html`:** the Species Detail passages describe the tab in one or two sentences and stay true. The website's floating card "Life list 149 species" counts countable species, which the six slash and spuh rows leave at 149. No other demo figure appears in either file. The alt text of the three retaken website shots that carry one (Species Detail for Wood Thrush; Map Explorer's clusters around New York and New Jersey; Family Tree's totals and tree) names nothing the retakes change, so it stays as it is.
- **`appstore/LISTING.md`:** describes no demo figure and no Species Detail control. Nothing changes.
- **`appstore/REVIEW_NOTES.md`:** names the hosted demo files and walks through the tabs without counts. Step 5 suggests Northern Cardinal, whose page now also shows a potential slash reports card (from the demo's Northern Cardinal/Pyrrhuloxia row). The step stays true. The pasted section is 3,985 of 4,000 characters, unchanged (read back equal on 1.0.85's record).
- **`PRIVACY_POLICY.md`, `website/privacy.html`:** the feature adds no request, store, host or Clear-list member (security report; strategic brief, "No network"). Nothing changes.
- **F-Droid listing text (`fastlane/metadata/android/en-US/` other than this release's changelogs):** no change. The tablet pictures 1 and 4 are retaken (pictures group).
- **The published demo download (`website/demo/snowraven-demo-ebird-backup.csv`):** gains six rows (`demo-csv.diff`), which is D-08's decision carried to the hosted copy. Its countable figures do not move, so nothing in the review notes changes.
