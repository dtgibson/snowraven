# Decisions: map-explorer-species-count

Fix lane, started 2026-12-23 from idea `c70e156c` (ROADMAP, "Open from spuh-and-slash-reports", item 1). Run mode: Studio Style (the saved profile checks in on The Designer only, and this lane has no design step), so every stage runs without a gate up to the published-copy approvals and the deploy sign-off.

## D-01: escapees leave the Species tile and stay in each place's figure (user, 2026-12-23)

The user's report was that the Species tile and the hotspot popups count every bird name where the life list counts only full species, and the direction was to make them match the life list. The Evaluator found one question the report did not settle: Life Lists and Statistics also leave out escapees at their defaults, so a tile that drops only slashes, spuhs, hybrids and doubled forms still reads higher than the life list for anyone with an escapee.

Asked with three choices (tile only; tile and places; keep escapees everywhere), the user chose **tile only**:

- The Species tile leaves out escapees, reading the set the tab already holds from `useProvenanceLookup` (passively; Map Explorer starts no provenance request and sends nothing new to eBird).
- A place's own species figure (the visited-hotspot popup, both in-view lists, the My Sightings popup) keeps escapees, so it equals the "My species" line in the same popup, which `buildHotspotPersonalStats` already computes without the escapee rule.

This adds the tile to the surfaces the escapee half of the countable rule covers, by user direction, so `.claude/rules/bird-names.md`'s scope statement gains it as a named surface in the same change.

What would reverse it: the user asking for the place figures to leave escapees out too, which is the "tile and places" choice and also changes the My species line and the hotspot coloring.

## D-02: what a filter on a name that does not count shows (The Engineer, 2026-12-23)

Picking a slash, spuh, hybrid or (once Statistics has confirmed it) an escapee in My Sightings' Species filter keeps its pins and observations while the Species tile correctly reads 0. A bare 0 beside pins, and a popup heading with nothing under it, both read as faults. So:

- The tile keeps its honest **0**, and one muted line directly under the Species filter says "No sighting here counts toward a life list." It is drawn only when there are sightings and none of them counts; with no sightings at all, the 0 needs no explanation.
- The line sits in the panel's scrolling area, not in the pinned footer with the figures, where it was first built. QA measured that first placement taking its height out of the scrolling filters: 60px down to 3px at 320x640 with 125% text, 25px to 0 at 375x667 with 150%, and 15px to 0 at 390x844 with 200%, which put the filter that clears the state out of easy reach. Under the filter it is beside the choice that causes the 0, and the pinned part of the panel is what it was before this build. With the Filters section collapsed the line is hidden along with the filter.
- A place's popup shows the same sentence under "Species seen here" when its list is empty.
- The in-view row keeps "0 species", and a visited hotspot's popup keeps "0 species recorded". Both are true, and with "My species" on, the hotspot popup already says "Only spuh and slash entries so far."
- For an escapee the tile reads 0 with the sentence, and the popup still names the bird, because D-01 keeps escapees in place figures.

One sentence serves both surfaces (`NO_COUNTED_SIGHTING_NOTE` in `frontend/src/lib/exoticCopy.ts`). It names no kind of form, so it stays true for an escapee beside the tile. Not chosen: listing the uncounted names in the popup (it would put a slash back under "Species seen here"), and counting the picked name as 1 (the tile would disagree with the life list again).

## D-03: the hotspot popup reads the figure "My species" already uses (The Engineer, 2026-12-23)

"Species recorded" and the Hotspots in view row now take their number from `buildHotspotPersonalStats` rather than from a second set with the same rule applied. The two lines in one popup therefore cannot drift apart. One consequence: a record with no coordinates now counts in "species recorded", as it always has in "My species".
