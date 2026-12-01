# 1.0.81: notes for The Deployer

Drafted by The Engineer. Nothing here is written to `CHANGELOG.md` or the manifests: the six-file bump happens at the ship. This build was drafted as 1.0.80 and became 1.0.81 when the Family Tree fix shipped first as 1.0.80 (`decisions.md` D-18); it sits on top of that release, so the bump follows 1.0.80's own bump commit and tag.

## The `CHANGELOG.md` entry (draft)

Fill in the date.

```markdown
## [1.0.81] - YYYY-MM-DD

### Fixed
- **Scientific names and other gray text are easier to read.** The quietest text color, used for scientific names under bird names and for secondary lines on most tabs, is a little darker in the light theme and a little lighter in the dark, so it reads at 4.5:1 or more against every background it sits on, hovered and selected rows included. The highlighted option's scientific name in Search and in the species pickers (Species Detail, Map Explorer and the weather statistics) now takes the full text color. In the Family Tree's table, a family's second name no longer changes color under the pointer.
- Help says that SnowRaven remembers the Calendar overlays, the Targets county and the dismissed chart tip, rather than that they are kept "on this device", which was not true of a self-hosted install; platform lists in Help take the serial comma.

### Security
- Tauri moves from 2.11.2 to 2.11.6 on the same line, for a High advisory (GHSA-w28w-mhc8-qvjv: a built-in command that hands back queued large responses skipped its permission check), and tauri-plugin-fs from 2.5.1 to 2.5.2 with the two denies that keep the WebView's own data folders on Windows and Linux out of the app's file access (GHSA-9g54-6x48-9vpw). No other dependency moves, and the vendored tao still applies.

### Internal
- `--sr-text-gray` and `--sr-text-footer` are `#676D7B` (light) and `#8F8F97` (dark); `lib/familyTreeCss.test.ts` holds the gray at 4.5:1 or more on the five fills it meets in both themes, a tier under `--sr-text-muted`, and the footer equal to it. Leg 10 of the Family Tree browser check forces the old gray for its broken-build control.
- `ACCESSIBILITY.md` describes the Family Tree's keyboard model and names the newer pickers, each held by a published-claims row; its contrast statement is true of the gray again.
- `src-tauri/vendor/tao/VENDORED.md` names Tauri 2.13 (tao 0.38) as the first line that carries both of its changes, and the 2.12 trap.
- Published copy the user approved: the website's Targets row and frame, its Updating line, "Mac" and the F-Droid footer link; the App Store description; the F-Droid description; the privacy policy and its page; the README's attribution.
- The F-Droid changelog for this release is three identical files (`10000811.txt`, `10000812.txt`, `10000814.txt`), and the in-repo F-Droid recipe names 1.0.81.
```

## What's New (App Store, 1.0.81 record) and the F-Droid changelogs

The two differ, by the user's choice (`decisions.md` D-16, D-19, D-20).

**F-Droid changelogs** (H-13, approved verbatim). At the bump, write this into `fastlane/metadata/android/en-US/changelogs/10000811.txt`, `10000812.txt` and `10000814.txt` (identical, none under the unsplit code). The 1.0.80 files belong to the Family Tree release and are not this build's.

> Scientific names and other gray text are easier to read on highlighted and selected rows.

**App Store What's New, on the 1.0.81 record.** App Store users go from 1.0.78 to 1.0.81, because 1.0.79 and 1.0.80 roll up into it, so the text names the Family Tree feature and nothing else. It is the sentence the user approved for that feature at 1.0.79 and 1.0.80, chosen again for 1.0.81 over a two-sentence form that added the gray text sentence:

> The Family Tree can now show the rest of eBird's classification around your birds, grayed.

## Order at the ship

1. The approved held copy is already in the tree (D-16). Two items are not: H-05 was declined (D-16), and the App Store escapee note in `appstore/LISTING.md` keeps its earlier wording until the user approves the corrected sentence (D-17). Neither is applied at the ship without the user's yes.
2. The F-Droid description change and the three changelog files are read by F-Droid from the tagged commit: they land before the tag.
3. The privacy policy's effective date (both `PRIVACY_POLICY.md` and `website/privacy.html`) is set to the ship date, the one token to change.
4. The six-file bump to 1.0.81 on top of 1.0.80's, the full vitest suite (text other guards pin word for word changed), then the all-platform rhythm. The App Store description and What's New go on the 1.0.81 record, never 1.0.79's or 1.0.80's.
5. The iOS compile is first proven by the Xcode build at the ship (`decisions.md` D-14), and the user's launch check of the exact uploaded build comes before submission, as for every release; the vendored tao is unchanged, so no widget step is owed by this change. Security I-3 is owed before the tag: a release-built Mac app under a scratch identifier reads its served policy header from inside the page and makes one IPC round trip.
