# Held copy: 1.0.87 (map-explorer-species-count)

Proposals only. Nothing here has been written to a published surface; each waits for the user's yes.

## App Store What's New

> Map Explorer now counts species the way your life list does.

## F-Droid changelog

The same line, in `fastlane/metadata/android/en-US/changelogs/10000871.txt`, `10000872.txt` and `10000874.txt`.

> Map Explorer now counts species the way your life list does.

## CHANGELOG.md entry

```
## [1.0.87] - <release date>

### Fixed
- **Map Explorer counts species the way your life list does.** The Species total on My Sightings, the species counts in the Sightings in view and Hotspots in view lists, and the species in a location's or a visited hotspot's popup counted every name in the backup, so slashes, spuhs, and hybrids counted as species and two subspecies of one species counted twice. They now leave out forms that do not count and fold subspecies into their species, so a hotspot's "species recorded" is the same number as its "My species". The Species total also leaves out the escapees Statistics has found, as Life Lists does; a single place's figures keep them. Pins, locations, observation counts, and the Species filter's choices are unchanged.
- Filtering My Sightings to a name that does not count, such as a slash, now says that no sighting there counts toward a life list, instead of showing an empty species list.

### Internal
- `frontend/src/components/MapExplorerSpeciesCount.test.tsx` reads the total, both lists and both popups through the real component, over every name in the bundled eBird taxonomy and over the demo backup. No request, endpoint, host or stored value is added.
```

## Does any published sentence become false?

No, so no edit is proposed. Read for this: the Map Explorer and Hotspot Reports passages in `README.md` (lines 23 and 51), `website/index.html` (220 and 352) and `appstore/LISTING.md` (62 and 69), `appstore/REVIEW_NOTES.md`, `PRIVACY_POLICY.md`, and the F-Droid `full_description.txt`. None states a Map Explorer species figure or how it is counted.

The published pictures that draw the old total do become out of date; the bug brief lists them, and they are retaken after testing.
