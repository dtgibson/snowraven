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
