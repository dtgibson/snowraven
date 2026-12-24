# Bug Brief — Map Explorer Species Count

## What is broken
Map Explorer's Species tile counts every distinct bird name, so slashes, spuhs and hybrids count as species, and two subspecies forms of one species count twice.
The visited-hotspot popup ("N species recorded"), both in-view lists, and the My Sightings popup's names and "+N more species" do the same.
The tab's county figures and "My species" hotspot coloring already follow the life-list rule, so one popup can show two different numbers.

## Steps to reproduce
1. Load the demo backup (`website/demo/snowraven-demo-ebird-backup.csv`). Open Map Explorer, My Sightings, with no filters: the tile reads 154.
2. Open Life Lists at its defaults, or Statistics with Count all forms off: both count 149.
3. In Sightings in view, Sterling Forest SP reads 121 species; the life-list rule gives 116.
4. The five extra names, all there: Downy/Hairy Woodpecker, Sharp-shinned/Cooper's Hawk, Northern Cardinal/Pyrrhuloxia, woodpecker sp., gull sp.

## Expected behavior
Each figure above counts distinct species by the existing rule: drop a name when `isNonCountableForm(rawName)`, then fold with `normalizeSpeciesName`. Both steps are needed.
The unfiltered tile also leaves out escapees already found by Statistics' check, using the set this tab already holds, with no new request.
Place figures keep escapees, matching "My species" in the same popup. (Both escapee points are the user's decision, D-01.)
Pins, locations, observation counts, last dates and the Species filter's choices do not change.

## Blast radius
Code: `MapExplorer.tsx` and `SightingMarkers.tsx` only. Leave the shared helpers alone; other tabs use them. No native code reads these figures.
Edge case: filtering to a slash or spuh keeps its pins, but the tile reads 0 and the popup's species list is empty, so it needs a sensible empty state.
Help: `docs/HELP.md` lines 390 and 725 say the two popup figures differ; that becomes false. Comments in `MapExplorer.tsx` and `hotspotColorModes.ts` do too.
Tests: no test or verify harness pins 154. `hotspotReportsPublishedClaims.test.ts` pins text in Help line 725.
Pictures (need approval): website `map.webp`, `map-dark.webp`; App Store frame 01 for iPad 13 and iPhone Duo; F-Droid tablet frame 1.

## What done looks like
On the demo data the tile reads 149 and Sterling Forest SP reads 116; the other nine places are unchanged.
Component tests cover a slash, a spuh, a hybrid, two forms of one species, an escapee and a slash-only filter, on the tile, both lists and both popups.
A hotspot popup's "species recorded" equals its "My species"; Help matches; the listed pictures are retaken and approved.

## Evidence
Lines are in `frontend/src/components/MapExplorer.tsx` unless named.
- Tile: names collected at 885, counted at 892-894, drawn at 2492. Sightings in view row: 2478.
- My Sightings popup: `map/SightingMarkers.tsx` 136-140 (first five names, then "+N more species").
- Hotspot figure: names collected at 957, counted at 1416; drawn at `map/HotspotMarkers.tsx` 276 and in the in-view row at 2723.
- Already correct: county Species 1191-1196, Completeness 1211-1216, "My species" 1238 (`lib/hotspotColorModes.ts` 75-90).
- Life-list rule: `lib/lifeLists.ts` 308-317; `computeLifeList(filterObservations(obs, false))` in `lib/birdingStats.ts` 80 and 126.
- Fold check: with two made-up junco form rows added, all names 156, drop only 151, drop and fold 149, life list 149.
- No sort uses a species figure: sightings sort by observations (1077), hotspots by kind and name (1089).
