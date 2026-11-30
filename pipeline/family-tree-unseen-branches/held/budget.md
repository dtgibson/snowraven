# Held: the Family Tree harness's budget and the Frontend job's bound (group `budget`)

Not published copy, but it changes CI, so it waits for the user's explicit yes (the 1.0.79 deploy sign-off). `bump-1.0.79.sh apply budget` (with `version`, applied before or in the same run) replaces each block below exactly once and adds the `changelog` line to the 1.0.79 entry; `held/budget.diff` is the same change as a diff, for reading.

**Why.** `.claude/rules/testing.md` (v1.0.30 bullet): a harness's budget in `run.mjs` is about four times its measured time on the dev Mac, rebudgeted in the same edit as the job's recount. The file measured 1,836 s locally with both faces at the 1.0.79 prep (1,833 s at D-92, 1,863 s at D-83), so four times is about 7,300 to 7,450 s; `run.mjs` allows 4,200 s, 2.3x.

**Shipping without it**, the estimate is that the run of record stays green: GitHub's runner ran the ten-leg file in one face in 627 s (1.0.78's run of record) and 664 s (main's latest), against 989 s locally in two faces; the sixteen-leg file is estimated at 1,550 to 2,100 s there (one face, about 1,400 s locally in SF alone, times the 1.10 to 1.46 the all-white pigeon and Hotspot Reports harnesses show between this Mac and the runner), under 4,200 s by 2.0 to 2.7 times, and the Frontend job at about 56 to 70 minutes against its 170. The edit restores the rule's margin; it is not needed to pass.

````before run.mjs
  // Family Tree (family-rollups-and-tree schema 17): ten legs in both
  // engines, focus at each tool's limit, the phone full screen's caption
  // threshold, the still and its round trip, every family opened at phone
  // widths, a failed family asset across a Reload, the headline tile against
  // tile on two rosters, Find beside Exit, the still's figures whole, the
  // table's narrow form, and family names whole at 100% across the tablet
  // stretches. The text legs run once per face the machine has (Inter only on
  // the Linux runner; Inter and SF on a Mac with SR_VERIFY_FACE_DIR).
  // MEASURED 989 s on the dev Mac with both faces at a one-minute load near
  // 2.5 (570 s for the first eight legs, family-rollups-and-tree D-74), so
  // 4,200 s is 4.2x, the 4x-or-more the other budgeted harnesses carry for a
  // shared runner; at 2,400 s it would have been 2.4x (D-80).
  'verify-family-tree.mjs': 4_200_000,
````

````after run.mjs
  // Family Tree (family-rollups-and-tree schema 17; family-tree-unseen-branches
  // schema 15.2): sixteen legs in both engines, focus at each tool's limit,
  // the phone full screen's caption threshold, the still and its round trip,
  // every family opened at phone widths, a failed family asset across a
  // Reload, the headline tile against tile on two rosters, Find beside Exit,
  // the still's figures whole, the table's narrow form, family names whole at
  // 100% across the tablet stretches, and, with Show the rest of the tree on,
  // the world-size table against the frame line (asserted locally only), the
  // network in the browser, the withheld Expand all, the set-back look, the
  // estimated height and the reveal, and the tree. The text legs run once per
  // face the machine has (Inter only on the Linux runner; Inter and SF on a
  // Mac with SR_VERIFY_FACE_DIR). MEASURED 1,836 s on the dev Mac with
  // both faces at the 1.0.79 prep (989 s at ten legs, family-rollups-and-tree
  // D-80, which GitHub's runner ran in one face in 627 to 674 s), so 7,500 s
  // is 4.1x, the 4x-or-more the other budgeted harnesses carry for a
  // shared runner; at 4,200 s it would have been 2.3x.
  'verify-family-tree.mjs': 7_500_000,
````

````before pipeline.yml
    # `verify-hotspot-reports.mjs` at 1,800 s, and `verify-family-tree.mjs` at
    # 4,200 s (added at 1.0.76 at 1,200 s; raised to 2,400 s when it grew to
    # eight legs, measured 570 s on the dev Mac with both faces,
    # family-rollups-and-tree D-74; raised again at ten legs, measured 989 s,
    # D-80), and `verify-all-white-pigeon.mjs` at 480 s (added with
    # all-white-pigeon-stat, measured 113 s on the dev Mac with both faces):
    # 8,760 s, 146 min. The measured
    # rest of this job is 944 s, about 16 min: 888 s from setup to the end of
    # the vitest step on 2026-11-11 (the run at 2253d047), plus 56 s for the
    # build, the tooling install and the browser download on the last green run
    # (1.0.67), the newest that reached them. 146 + 16 is 162 min; 170 keeps
    # headroom over that sum (it was 138 + 16 = 154 against 160 before the
    # all-white pigeon harness joined, 108 + 16 = 124 against 130 at eight legs,
````

````after pipeline.yml
    # `verify-hotspot-reports.mjs` at 1,800 s, and `verify-family-tree.mjs` at
    # 7,500 s (added at 1.0.76 at 1,200 s; raised to 2,400 s when it grew to
    # eight legs, measured 570 s on the dev Mac with both faces,
    # family-rollups-and-tree D-74; raised again at ten legs, measured 989 s,
    # D-80, and at sixteen legs, measured 1,836 s, family-tree-unseen-
    # branches), and `verify-all-white-pigeon.mjs` at 480 s (added with
    # all-white-pigeon-stat, measured 113 s on the dev Mac with both faces):
    # 12,060 s, 201 min. The measured
    # rest of this job is 944 s, about 16 min: 888 s from setup to the end of
    # the vitest step on 2026-11-11 (the run at 2253d047), plus 56 s for the
    # build, the tooling install and the browser download on the last green run
    # (1.0.67), the newest that reached them. 201 + 16 is 217 min; 225 keeps
    # headroom over that sum (it was 146 + 16 = 162 against 170 before the
    # Family Tree harness grew to sixteen legs, 138 + 16 = 154 against 160
    # before the all-white pigeon harness joined, 108 + 16 = 124 against 130 at
    # eight legs,
````

The bound itself:

````before pipeline.yml-bound
    timeout-minutes: 170
    defaults:
````

````after pipeline.yml-bound
    timeout-minutes: 225
    defaults:
````

The CHANGELOG line, added after the browser-check line of the 1.0.79 entry:

````changelog
- The Family Tree browser check's budget in `website/tools/verify/run.mjs` rises from 4,200 s to 7,500 s, about four times its measured time, and the Frontend job's bound from 170 to 225 minutes.
````
