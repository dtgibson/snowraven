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

## D-04: the per-row read of species names is declared, and its modules join the security rule (The Engineer, 2026-12-24)

Security finding L-1. This lane has no schema, so the read is declared here, as `.claude/rules/security.md` asks. No source changed for it.

**Where it runs.**

- `frontend/src/components/MapExplorer.tsx`, the `filteredLocations` memo (near line 889). This is the read the fix added. The loop already visited every filtered row and put the raw name in a `Set`; it now calls `isNonCountableForm` on the raw name and, when the name counts, `normalizeSpeciesName`, and adds the result to the place's `Set`.
- `buildHotspotPersonalStats` in `frontend/src/lib/hotspotColorModes.ts`. This pass made the same two calls per row before the fix, which changed only its comments; its result now also feeds "species recorded" and the in-view row. It is declared here because its module was outside the rule too.

In the same change the raw-name `Set` per place was removed from `obsLocationsByLocId`, and the Species tile gained one `Set.has` per place and species against the escapee names.

**Why it is linear.** Each is one pass over the observations with no nested scan. The row count is bounded by the upload cap, not by these modules. Per name, both helpers live in `frontend/src/lib/speciesUtils.ts`, unchanged:

- `isNonCountableForm` does two `Set` lookups against the bundled eBird exception lists, then, for a name in neither, one `endsWith`, one `includes('/')` and one `includes(' x ')` on the normalized name. It has no memo of its own and reaches the one below through `normalizeSpeciesName`.
- `normalizeSpeciesName` strips a trailing parenthetical with single native passes (`trim`, `endsWith`, `lastIndexOf`, `indexOf`, `slice`) and no regex, so it is linear in the name's length. Its memo admits at most 32,768 names of up to 128 characters; longer names go to a second cache with a budget of 1,048,576 characters, or one name when a single name is larger than that. Both stop admitting when full and never evict, so a name past the limits is recomputed, which is still linear.

**What is not bounded.** Nothing limits a name's length, here or at the parse. A `Set` or `Map` keyed on names is linear in V8 only while its keys are at most 16,383 characters (`security.md`, v1.0.74). That limit applied to the raw-name `Set` before this fix and still applies to the place `Set`s and to both memo caches.

**Measured cost.** The Auditor's figures, CPU milliseconds for one pass at each row count. They are single readings taken in Node on a copy of the loop's name handling that calls the real helpers, not in the component and not in WebKit.

| Name shape | Rows | Before | After |
|---|---|---|---|
| Distinct short names | 20k / 40k / 80k | 8.2 / 5.4 / 11.4 | 19.4 / 20.8 / 23.3 |
| 200 opening parentheses | 20k / 40k / 80k | 15.1 / 20.6 / 46.1 | 15.6 / 34.3 / 63.5 |
| Unclosed parenthesis, 2,000 characters | 4k / 8k / 16k | 14.8 / 30.6 / 58.0 | 17.0 / 35.3 / 63.1 |
| 2,000 spaces, near miss | 4k / 8k / 16k | 14.1 / 29.2 / 58.7 | 26.0 / 45.8 / 102.9 |
| Distinct equal-length names, 20,005 characters | 300 / 600 / 1,200 | 0.3 / 3.9 / 4.3 | 3.6 / 2.0 / 6.1 |

The last row is too small to show the 16,383-character limit.

- **Per draw:** one My Sightings pass, the "After" column. `buildHotspotPersonalStats` is a second pass, which was not timed separately.
- **Per re-draw:** no separate figure was measured. Both passes are memoized, so an ordinary re-render runs neither. A change of the loaded data runs both again; a change of a My Sightings filter runs only the first, over the rows that pass the filter. A change in the escapee names re-runs only the tile's lookups.

**The gate.** `.claude/rules/security.md` gains `frontend/src/components/MapExplorer*.tsx` and `frontend/src/lib/hotspotColorModes*.ts` in its `paths`. The gap predates this fix: both modules already read species names from the user's file and neither was listed.
