# Held copy for 1.0.88

Nothing here is in a published file yet. The orchestrator applies it after the user's yes, with `held/bump.py --really`. The scripts read `held/whats-new.txt` and `held/changelog-entry.md`, so a change of words goes in those two files.

## 1. App Store What's New and the three F-Droid changelogs (needs a yes)

One text for all four places, as in the last three releases.

**Recommended** (118 characters):

> Every tab now opens at its top, and Species Detail no longer freezes when a sighting has a missing or incomplete date.

**Shorter** (31 characters):

> Every tab now opens at its top.

- F-Droid allows 500 characters. The last three releases used 145, 72 and 132, counting the final newline.
- The files are `10000881.txt`, `10000882.txt` and `10000884.txt` in `fastlane/metadata/android/en-US/changelogs/`. They must be in the tagged commit.
- `bump.py` accepts one line of plain ASCII, and the guard it writes requires one sentence.

## 2. CHANGELOG.md, 1.0.88 (the text of `held/changelog-entry.md`)

## [1.0.88] - __DATE__

### Fixed
- **Every tab opens at its top.** Going to another tab, including from Search or from a species link, could land partway down the page. A link to a particular place on a tab still lands on that place.
- **Species Detail no longer freezes when a sighting has a missing or incomplete date.** Its charts leave those sightings out. The tab's other figures still count them.

### Changed
- The framework the Mac, Windows, iPhone, iPad, and Android apps are built on is updated to its current release. With it, a request the apps make for data is no longer followed to an address the apps are not allowed to use.
- The iPhone and iPad app and its widgets include Apple's privacy manifests. They declare no tracking and no collected data.

### Internal
- Tauri moves from 2.11 to 2.13 with its plugins and command-line tool (2.13.1, pinned in `scripts/android/toolchain.env`). `plugins.http.scopeRedirects` is on, so a redirect is checked against the same permit as the request. The patched copy of `tao` is gone, because tao 0.38.0 carries both of its fixes, and the iOS build no longer needs the `swift` shim.
- The build tools and one library inside the charts are updated to clear security advisories. The charts draw the same.
- A real-engine check, `website/tools/verify/verify-tab-scroll.mjs`, runs in its own `tab-scroll` shard, and `iosPrivacyManifest.test.ts` pins both privacy manifests.
- The F-Droid changelog for this release is three identical files (`10000881.txt`, `10000882.txt`, `10000884.txt`), pinned word for word by `tabsOpenAtTopWhatsNew1088PublishedClaims.test.ts`, and the in-repo F-Droid recipe names 1.0.88 and installs Tauri CLI 2.13.1.

Two of the drafted sentences were narrowed because they said more than the change does:

- **The charting library.** The part that changed is `es-toolkit`, a library inside the charts. The charting library itself did not move.
- **Redirects.** The check covers the requests the apps make for data. The updater's download and links opened in a browser do not go through it.

## 3. Website version stamp (needs a yes, routine)

In `website/index.html`, 1.0.87 becomes 1.0.88 in the version pill, its label and the footer. No sentence changes.

## 4. appstore/LISTING.md, age rating table (needs the user's answers first)

Two proposed rows for the table's record of what was answered:

| Question | Answer |
|---|---|
| Shared location | the user's answer |
| Dating and relationships | the user's answer |

## Published sentences this release makes false

None found in `README.md`, `website/`, `PRIVACY_POLICY.md`, `ACCESSIBILITY.md`, `appstore/` or the F-Droid listing. This was a search for operating system versions, scrolling, redirects and the framework, not a full read.

- **Windows:** no published sentence names a Windows version, so the framework dropping Windows 7 contradicts nothing.
- **Other minimums:** iOS 16 and Android 8.0 are stated, and this release changes neither.
- **Pictures:** none need retaking for this build. QA found the charts identical before and after. 1.0.87 changes a Map Explorer count, so any map pictures it retakes come from that session.
