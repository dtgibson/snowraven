# Held files for 1.0.86 (spuh-and-slash-reports)

Prepared by the Deployer on 2026-12-13. Nothing in this folder has been written over a published file. The orchestrator applies it, in its own turn, after the user's yes. `deployment.md` in the run folder has the release-day order.

| File | What it is |
|---|---|
| `apply-held.sh` | Applies the groups below, each all or nothing. `DRY_RUN=1` prints every file it would write. It refuses unless every held input and every target has the bytes measured on 2026-12-13, and a re-run is safe. Run it from a login shell, since the demo-csv group runs `node`: `zsh -lc 'pipeline/spuh-and-slash-reports/held/apply-held.sh'`. |
| `version-1.0.86.patch` | Group `version`: 1.0.86 in `frontend/package.json` and the lockfile, `src-tauri/tauri.conf.json` (versionCode 1000086), `CHANGELOG.md`, `website/index.html` (pill, its `aria-label`, footer), the F-Droid recipe (`CurrentVersion` 1.0.86, `CurrentVersionCode` 10000864, three `Builds` entries at 10000861/2/4), and the iOS stamp 1.0.86 (1.0.86.1) in both Info.plists. The recipe's `commit:` lines still name 1.0.85's commit; `set_recipe_commit.py` re-points them once the release commit exists. |
| `whats-new.txt`, `whats-new-guard.test.ts.in` | Group `changelogs` (published copy): the one line that is both the App Store What's New and the three F-Droid changelogs, and the template of its guard. |
| `pictures/` | Group `pictures` (published): the sixteen pictures that differ from the published ones and the two composed-frame checksum records, each at the path it replaces. `pictures/review.html` is the before-and-after page (relative paths, no script, no external request); `_before/` and `_crops/` serve only that page. |
| `refresh-demo-csv.sh`, `demo-csv.diff` | Group `demo-csv` (published): the hosted demo backup gains the six made-up slash and spuh rows. The diff shows exactly those rows. |
| `capture-tools.patch` | Group `capture-tools`: `website/tools/capture-lib.mjs` leaves the demo's slash and spuh names out of the escapee stub. Without it every committed capture tool stops with "taxonomy codes missing" on the new demo data, so the retakes could not be reproduced. `website/tools/` is published, so it rides with the pictures. |
| `copy.md` | The What's New, the changelog files, the `CHANGELOG.md` entry, and the sweep of the published files. |
| `set_recipe_commit.py` | Re-points the recipe's three 1.0.86 `commit:` lines at the release commit: `python3 -I pipeline/spuh-and-slash-reports/held/set_recipe_commit.py <40-character id>`. |
| `asc-1086.mjs` | App Store Connect steps, dry run unless `--execute`: `status`, `loc`, `create-record`, `withdraw-previous` and `reversion` (route C, closed now that 1.0.85 is live), `whats-new`, `readback`, `age-rating-check`, `submit --device-checked`. Run through a login shell outside the sandbox. |
| `testflight-upload-1086.sh` | The TestFlight upload of `src-tauri/gen/apple/build/ipa-1.0.86.1/SnowRaven.ipa`: dry run by default, `--sha256 <hex> --validate-only`, `--sha256 <hex> --execute`. |

The groups can be approved separately: `apply-held.sh version changelogs` applies two and leaves the rest. The version set and the changelogs are needed for the release at all. The pictures, the demo download and the capture-tool fix belong together.

`pictures/` holds about 15 MB of review copies. Leave `pictures/`, `_before/` and `_crops/` out of the records commit (`git add` the run folder's other files by name). At 1.0.85 the held pictures were not committed either.
