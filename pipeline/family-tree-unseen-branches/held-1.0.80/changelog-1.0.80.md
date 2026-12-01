On the App Store, 1.0.79 and 1.0.80 have no release of their own: both are to reach iPhone and iPad within 1.0.81, the next App Store release after 1.0.78, so that release carries everything listed here and under 1.0.79 below, Show the rest of the tree included.

### Changed
- In the Family Tree's tree, Expand all opens every branch at full size from the top, as Collapse all and Reset already do, so every name is readable and the next press acts on what it shows; Fit stays the one-press overview of the whole tree. It kept the whole tree in view before, which left no room to draw a branch's children, so a press after it seemed to do nothing.

### Fixed
- On a touch screen, with the Family Tree's tree partly off the screen, a press on a name could act on a different mark, because the page moved under the finger as the press began; the tree now comes into view only once the press has acted.
- Help now says that a first press on a branch in the tree selects it, and a second press, or its arrow, opens or closes it.

### Internal
- The Family Tree's browser check gains leg 17: presses on the tree by touch at a phone size with the option off and on, by touch on a tablet, by mouse on a desktop, and at a cut edge in landscape, in both engines.
{{CI_FIX_LINE}}
- The F-Droid changelog for this release is three identical files (`10000801.txt`, `10000802.txt`, `10000804.txt`), and the in-repo F-Droid recipe names 1.0.80.
