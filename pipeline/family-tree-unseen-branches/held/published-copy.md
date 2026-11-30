# Held: the 1.0.79 sentence as exact before and after blocks (group `sentence`)

The second sentence of `held/copy.md` item 1, as the exact text each surface holds before and after. `bump-1.0.79.sh apply sentence` replaces each BEFORE with its AFTER (each block's body plus one newline, exactly once in its file), and the two guards that read earlier releases' AFTER blocks (`familyTreeSurfacesPublishedClaims.test.ts`, `hotspotReportsSurfacesPublishedClaims.test.ts`) read these blocks as a later approved edit on top of theirs, so the record of what 1.0.76 wrote stays as it was. The format is family-rollups-and-tree's (`pipeline/family-rollups-and-tree/held/release/copy/published-copy.md`): four backticks, an info string `before|after <surface> <n>`, the body without its last newline.

README.md, the `### Family Tree` section's one line:

````before readme 1
Your life list arranged by eBird's classification, every order and family you have recorded with how much of each you have seen, as a table and as a tree you can zoom.
````

````after readme 1
Your life list arranged by eBird's classification, every order and family you have recorded with how much of each you have seen, as a table and as a tree you can zoom. It can also show the rest of eBird's classification around your birds, grayed, so you can see what each family holds.
````

website/index.html, the Family Tree article's paragraph (the shipped lines kept, the sentence wrapped on at the same width and indent):

````before website 1
            <p>
              Your life list arranged by eBird's classification, every order and family you
              have recorded with how much of each you have seen, as a table and as a tree you
              can zoom.
            </p>
````

````after website 1
            <p>
              Your life list arranged by eBird's classification, every order and family you
              have recorded with how much of each you have seen, as a table and as a tree you
              can zoom. It can also show the rest of eBird's classification around your
              birds, grayed, so you can see what each family holds.
            </p>
````
