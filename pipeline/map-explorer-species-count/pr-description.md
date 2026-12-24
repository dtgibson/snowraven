## Map Explorer counts species the way a life list does (map-explorer-species-count)

### What this does

Map Explorer's Species tile, both in-view lists, the visited-hotspot popup and the My Sightings popup counted distinct raw names, so slashes, spuhs and hybrids counted as species and two forms of one species counted twice. Each now drops a name when `isNonCountableForm(rawName)` and folds the rest with `normalizeSpeciesName`. The Species tile also leaves out the escapees Statistics has confirmed; a place's own figures keep them (D-01).

### How to test

1. Load `website/demo/snowraven-demo-ebird-backup.csv` and open Map Explorer, My Sightings. The Species tile reads 149, as Life Lists does (it read 154).
2. In Sightings in view, Sterling Forest SP reads 116 species (it read 121). The other nine places are unchanged.
3. Pick "Downy/Hairy Woodpecker" in the Species filter. The pin and its observation stay, the tile reads 0, and a line under the filter, and in the pin's popup, says that no sighting here counts toward a life list.
4. With an eBird key, open Hotspots, search near a place you have birded, set Color pins by to My species, and open a visited hotspot. "My species" and "species recorded" show one number.
5. Automated: `cd frontend && npx vitest run src/components/MapExplorerSpeciesCount.test.tsx`

### Notes for reviewer

- **One figure per hotspot.** `speciesCount` on a visited pin now reads `buildHotspotPersonalStats`, the source of "My species"; the second, raw-name set in `obsLocationsByLocId` is gone (D-03). As before, a pin holds the number from when its search ran.
- **Escapees are read passively.** The `useProvenanceLookup` call moved above the tile's memo, unchanged. Map Explorer still never starts the check, and no request is added.
- **The filter on a name that does not count** (D-02) is one muted sentence in existing tokens, in the panel's scrolling area so the pinned stats footer does not grow.
- **The change measured in both directions.** The new suite gives every name in the bundled taxonomy its own place and compares the result with eBird's category data, not with the app's predicate: the names dropped are exactly those eBird does not count, nothing is added, and every other name folds to its species. Empty input is the first row. Nine mutants of the fix each turn the suite red.
- **Why a new test file.** The existing Map Explorer suites stub the marker layers out, and this one needs both real popups.
- **One more read over user text, declared in D-04.** The My Sightings pass already visited every row; it now also runs the two existing name helpers on each row's species name. The work is linear, and `.claude/rules/security.md` now loads on the two modules that hold these reads.
- **No real-engine check was added.** The change is to numbers and one line of ordinary wrapping text. The new line's layout has not been looked at in a browser.
- `docs/HELP.md` and the guard that pins its Hotspot Reports passage now say the two popup figures are the same number. `.claude/rules/bird-names.md` names the Species tile in the escapee scope and now loads on the files that hold the rule.
- Version, changelog, published copy and pictures are not touched; proposed text is in `held-copy.md`.

### Seeing it locally

1. `cd backend && uvicorn main:app --reload --port 1620`
2. In a second terminal: `cd frontend && npm run dev`
3. Open http://localhost:5173, load the demo backup in Settings if no backup is loaded, and open Map Explorer.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
