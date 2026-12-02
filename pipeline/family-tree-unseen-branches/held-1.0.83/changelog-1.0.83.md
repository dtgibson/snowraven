On the App Store, 1.0.83 is the release that carries 1.0.79, 1.0.80, 1.0.81, and 1.0.82, none of which reached iPhone or iPad on its own (the entries below name an earlier release for that role, before each was overtaken), so iPhone and iPad go from 1.0.78 to this release with everything listed under those four, Show the rest of the tree included.

### Changed
- The Family Tree's tree is always readable: it never draws smaller than one readable line per row, so zooming out stops at compact rows, one line for each name, whichever way you zoom (the toolbar, the scroll wheel, a pinch, or a key). Fit no longer shrinks the whole tree into the box; it closes branches down to the deepest level whose rows fit (species, genera, families, or orders) and shows the orders from the top when even those do not fit, and the 0 key does what Fit does. Focus in the panel brings a branch into the box, zooming out no further than compact rows. Before, the shrunken tree could be a mostly blank box with names too small to read or press.
- The count pills and dots that stood for folded runs of branches in the shrunken tree are gone, with Help's sentence about them.
- When a branch closes over what you have selected, the selection moves to the nearest branch still shown, so the panel, Focus, Expand, the parent links, and the keys always act on what the tree highlights.
- Fit and Zoom out dim at their limits and keep their place in the tab order, as Zoom in already did.

### Fixed
- A scroll in the tree is no longer thrown back to its earlier place when the tree redraws, and a slow pinch on a trackpad now moves the zoom instead of sticking.
{{IF outline-arrow}}- In the tree's outline form, an arrow press on the last row in view opens its rows where you can see them, not below the box's edge.
- On a phone with the tree full screen, a press on a name on the last row keeps the selected row in view when the panel opens under it.
{{IF outline-find}}- In the tree's outline form, Find centers the result's own row, so a result that is an open branch taller than the box no longer lands above the box.
{{IF zoom-readout}}- The zoom readout no longer reads 100% while Zoom in is still offered.

### Internal
- The Family Tree's browser check gains leg 18: the tree is read and pressed after every way into a zoom, in a job of its own on GitHub.
- The real-engine browser checks run on GitHub as five jobs side by side, and every check can run with its frames deliberately delayed to rehearse a slower machine (`SR_VERIFY_SLOW_MS`, read as digits only).
- The named-bird media browser check draws its scenario from the synthetic demo dataset.
{{CI_FIX_LINE}}
- The F-Droid changelog for this release is three identical files (`10000831.txt`, `10000832.txt`, `10000834.txt`), pinned word for word by `familyTreeReadableWhatsNew1083PublishedClaims.test.ts`, and the in-repo F-Droid recipe names 1.0.83.
