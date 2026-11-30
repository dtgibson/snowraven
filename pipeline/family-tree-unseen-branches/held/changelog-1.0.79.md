### Added
- **Show the rest of the tree, on the Family Tree tab.** A switch beside Names draws the rest of eBird's classification around your birds: every order, family, genus, and species not on your list joins the table and the tree in its place, grayed, with dashed branches in the tree. A grayed species carries its eBird and Birds of the World links and the words "Not on this list", and no Species Detail link, and an extinct species appears only if you have recorded it. None of the tab's figures change: a family with none of your birds reads zero of its world species. With the switch on, Find also finds the grayed birds and branches, listing your own first among equally close matches. Under a Region, a Year, or a Media setting, or with Include Escapees off, a line says that some grayed birds may be ones you have recorded. Where the system or browser software cannot skip laying out rows that are off the screen, the table's Expand all is unavailable while the switch is on, and a line says what it needs. It is off until you turn it on, and SnowRaven remembers whether it is on. Nothing is looked up online for it.

### Changed
- In the Family Tree's table, a family with many species fills in over a few frames as it opens, rather than all at once.

### Fixed
- On a phone, a Find result chosen in the Family Tree while its tree was still loading opened fullscreen with nothing selected; it now opens with the result selected and in view.

### Internal
- The family asset (`frontend/src/assets/ebird-families.json`) is at version 3: each species' common name as eBird spells it and its species code, written by the snapshot run and held to the snapshot by the generator's checks and by `familiesAsset.test.ts`.
- The Family Tree table's rows go through one row plan (`frontend/src/lib/familyTreeRows.ts`) whose per-commit budgets are enforced in code; it is declared as T9 in `.claude/rules/security.md`, and `ui.md` gates the module.
- The Family Tree's browser check gains legs 11 to 16: the world-size table against the 150 ms line (asserted in local runs only), the network in the browser, the withheld Expand all, the set-back look, the estimated height and the reveal, and the tree with the option on.
- The F-Droid changelog for this release is three identical files (`10000791.txt`, `10000792.txt`, `10000794.txt`), and the in-repo F-Droid recipe names 1.0.79.
