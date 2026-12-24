// The real-engine verification gate.
//
// Runs every `verify-*.mjs` harness in this directory against a built
// `frontend/dist` in Chromium AND WebKit, and reports one exit code. Wired into
// `.github/workflows/pipeline.yml`'s real-engine job, which runs it once per
// shard, side by side (SHARDS, below), each after its own `npm run build`.
//
//   npm run verify --prefix website/tools                 # this repo's dist, every harness
//   npm run verify --prefix website/tools -- <distDir>    # some other dist
//   npm run verify --prefix website/tools -- --shard=<name> [distDir]
//                                                         # one shard, as CI runs it
//   npm run verify --prefix website/tools -- --plan       # print the shards as JSON, run nothing
//
// WHY A GATE THAT CAN SKIP MUST FAIL WHEN `CI` IS SET. `.claude/rules/
// testing.md`, from the v1.0.16 `npm audit --offline` post-mortem: a harness
// that skips when its dependency is missing is worse than no harness at all,
// because a green line then means "not run" and reads as "verified". That is
// the shape that rots. So:
//
//   * Playwright available            -> run every harness; exit 1 if any is red.
//   * unavailable and `CI` is unset   -> a loud, unmissable skip, exit 0. A
//                                        developer without the browsers
//                                        installed is not a broken build.
//   * unavailable and `CI` is set     -> exit 1, naming the missing piece. On a
//                                        machine that claims to verify, being
//                                        unable to is a failure.
//
// EACH HARNESS RUNS AS ITS OWN PROCESS. They are top-level-await scripts that
// own their servers, their browsers and their `process.exit`, so one that dies
// badly cannot take the others with it or leave a listening socket behind in
// this one.

import { spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { playwrightStatus } from './playwright.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const REPO_DIST = fileURLToPath(new URL('../../../frontend/dist/', import.meta.url))

// MEMBERSHIP COMES FROM THE DIRECTORY; THE LIST BELOW ONLY SETS ORDER.
//
// A hand-written roster wearing a "runs everything" claim is the same false
// assurance this gate exists to kill, moved one level up: drop a fourth harness
// in here, forget the roster, and the summary prints `3/3 green` over a
// denominator that silently shrank. So `verify-*.mjs` in this directory IS the
// roster, and an unlisted one RUNS rather than being skipped -- a file named
// like a harness, sitting in the gate's own directory, is a harness. The
// `verify-` prefix is what keeps the apparatus (`serveDist.mjs`,
// `playwright.mjs`, this file) and any scratch file out of the set.
//
// ORDER is still worth stating: fastest first, so a machine whose browsers are
// broken says so in seconds rather than after two full app loads, and the
// tab-premise harness first because it drives its own inline fixture rather
// than the app, so it is the one that still means something when the build
// itself is the problem. A name here that is NOT on disk is a failure, because
// it means a rename left this list stale.
const ORDER = [
  'verify-webkit-tab-premise.mjs',
  'verify-palette.mjs',
  'verify-tab-scroll.mjs',
  'verify-backlog-alert.mjs',
  'verify-named-birds-header.mjs',
  'verify-named-bird-media-links.mjs',
  'verify-weather-species-rows.mjs',
  'verify-stats-tile-strips.mjs',
  'verify-plan-daylabels.mjs',
  'verify-plan-readout.mjs',
  'verify-family-tree.mjs',
  'verify-hotspot-reports.mjs',
  'verify-all-white-pigeon.mjs',
  'verify-slash-spuh.mjs',
  'verify-setup-flow.mjs',
]

// EVERY HARNESS GETS THE DIST, including the one that ignores it. A second
// roster saying which of them takes an argument is a list that drifts out of
// step with the directory, and an ignored argv entry costs nothing.
function discoverHarnesses() {
  // `isFile()` is load-bearing, not tidiness. A NAME-only filter admits a
  // directory called `verify-x.mjs/` (Node's CJS resolution then runs the
  // `index.js` inside it) and a symlink pointing anywhere at all -- both
  // measured executing and reporting PASS, which puts a non-harness in the
  // denominator and prints `N/N green` over it. That is the same false
  // assurance as an unlisted harness, one layer further down. A `Dirent` for a
  // symlink reports false here, so one predicate closes both.
  const found = readdirSync(HERE, { withFileTypes: true })
    .filter(e => e.isFile() && e.name.startsWith('verify-') && e.name.endsWith('.mjs'))
    .map(e => e.name)
    .sort()
  return {
    ordered: ORDER.filter(f => found.includes(f)),
    unlisted: found.filter(f => !ORDER.includes(f)),
    stale: ORDER.filter(f => !found.includes(f)),
  }
}

// A hung harness is neither green nor red, which is the one outcome a gate may
// never have. The 180 s default is ~29x the slowest harness this bound was
// calibrated against (6.2 s), so it cannot fire on contention, and several of
// them still finish inside the job's own `timeout-minutes`. Override for a slow
// machine with SR_VERIFY_TIMEOUT_MS; a non-positive or non-finite value falls
// back rather than disabling the bound.
//
// A LEGITIMATELY HEAVY HARNESS DECLARES ITS OWN BUDGET, because the default is
// calibrated against whichever harness set it and nothing keeps the two in step
// as the gate grows. `verify-plan-readout.mjs` sweeps 55 widths at three text
// scales across two tide scenarios in both engines, plus 20 cold loads for the
// chunk-landing leg: 113 s measured on the dev Mac, which is only 1.6x inside
// the default, and a shared CI runner is slower than that. It was killed at
// exactly 180 s on the 1.0.30 tag commit with roughly half its work done, which
// is the failure this table exists to stop -- a gate that reports a slow
// harness as a hung one teaches its readers to ignore it. Headroom is what a
// hang bound needs, so it gets 5.3x its measured time and the default stays
// tight for everything else. Add a row rather than raising the default: being
// slow is a fact about one harness, not about the gate. A name here that is not
// on disk is caught by ORDER's own staleness check, which every budgeted
// harness is also listed in.
const DEFAULT_TIMEOUT_MS = 180_000
const BUDGET_MS = {
  'verify-plan-readout.mjs': 600_000,
  // Sweeps 14 first-day widths x 6 phone widths x 2 text scales, a 27-step
  // band sweep across the ladder's thresholds at 2 widths, the wide tier, and
  // four mutation legs -- in both engines. It reloads the app once per
  // first-day width (the plan document itself changes, so the reading cannot
  // be taken by resizing alone), which is what makes it heavy rather than the
  // readings: 51 cold loads per engine.
  //
  // MEASURED 130 s on the dev Mac, so this is 4.6x rather than a bound sized
  // just above the observation -- which is the shape that bit `verify-plan-
  // readout.mjs`, killed at exactly 180 s on the 1.0.30 tag commit when its
  // 113 s was only 1.6x inside the default. That harness now carries 5.3x, and
  // a shared CI runner is materially slower than this machine, so a sibling of
  // comparable weight takes the same 600 s rather than a tighter number
  // justified by a single quiet-machine reading.
  'verify-plan-daylabels.mjs': 600_000,
  // Hotspot Reports (hotspot-reports, schema 10.3 and 13.4; hotspot-report-
  // order-and-stats D-08 and D-09): the phone More sheet's legs, the two
  // container thresholds read from the built stylesheet, the At a glance
  // grids swept across every track change, 608 window configurations at the
  // four shipped text scales and 176 phone configurations, in both engines.
  // MEASURED 570 s on the dev Mac with its one-minute load near 470 from other
  // work (181 s on a quiet machine before the At a glance and phone legs were
  // added, pipeline/hotspot-reports/decisions.md D-18) and 386 s on a quiet
  // machine (load near 2, hotspot-report-order-and-stats D-11), so 1,800 s is
  // about 3x the loaded reading and 4.7x the quiet one, the 4x-or-more the plan
  // harnesses carry for a shared runner. CI's job bound counts it (D-12).
  'verify-hotspot-reports.mjs': 1_800_000,
  // Family Tree (family-rollups-and-tree schema 17; family-tree-unseen-branches
  // schema 15.2 and design-spec 9.11): eighteen legs in both engines, focus at
  // each tool's limit, the phone full screen's caption threshold, the still
  // and its round trip, every family opened at phone widths, a failed family
  // asset across a Reload, the headline tile against tile on two rosters,
  // Find beside Exit,
  // the still's figures whole, the table's narrow form, family names whole at
  // 100% across the tablet stretches, and, with Show the rest of the tree on,
  // the world-size table against the frame line (asserted locally only), the
  // network in the browser, the withheld Expand all, the set-back look, the
  // estimated height and the reveal, the tree, presses on the tree
  // (family-tree-unseen-branches QA-47, QA-48), and the always-readable tree
  // after every way into a zoom (leg 18, D-112). The text legs run once per
  // face the machine has (Inter only on the Linux runner; Inter and SF on a
  // Mac with SR_VERIFY_FACE_DIR). MEASURED 2,536 s on the dev Mac with both
  // faces at the always-readable build, the sum of its four parts run as CI
  // runs them, the eighteenth leg 593 s of it (1,969 s at seventeen legs
  // at the 1.0.80 prep; 1,836 s at sixteen; 989 s at ten,
  // family-rollups-and-tree D-80, which GitHub's runner ran in one face in
  // 627 to 674 s), so 10,200 s is four times it, rounded up to 300 s, the
  // margin the other budgeted harnesses carry for a shared runner.
  'verify-family-tree.mjs': 10_200_000,
  // All-white pigeon (all-white-pigeon-stat schema 14.8): the open list on two
  // tabs at two phone sizes once per face the machine has, the play's
  // conditions with their real waits (a 2.6 s play is watched to its end), and
  // the paint read from pixels in both themes, in both engines. MEASURED 113 s
  // on the dev Mac with both faces at a one-minute load near 4 (92 s with one
  // face), so 480 s is 4.2x, the 4x-or-more the other budgeted harnesses carry
  // for a shared runner.
  'verify-all-white-pigeon.mjs': 480_000,
  // The first-run setup flow (first-run-setup-flow schema 16 and 20.3): web,
  // plain HTTP, Mac, iPhone, Windows and Android configurations, each walked by
  // its headings at two phone sizes with 200% text once per face (and the web
  // and Windows walks again with each step answered), plus focus, Tab,
  // live-region, request and late-iCloud legs, in both engines. QA added the
  // states walks (Windows, Mac, iPhone, once per face), plain HTTP in WebKit,
  // the Documentation and Search layers and the launch leg, and then the
  // waiting states on the web, the iPhone and the iPad and Settings' sentence
  // on plain HTTP, with a browser per configuration. MEASURED on the dev Mac
  // through this runner at SR_VERIFY_SLOW_MS=300 with Inter served and SF
  // both drawn: 452 s (447 s at full speed; 376 s and 368 s before the last
  // additions), with an Android emulator running beside it, so 2,100 s is
  // four times the larger reading rounded up to 300 s, the margin the other
  // budgeted harnesses carry for a shared runner.
  'verify-setup-flow.mjs': 2_100_000,
  // Statistics' stat tile strips (stats-key-metrics-layout): every strip on
  // .sr-tile-strip at 68 widths and the four text scales, both step orders, two
  // datasets, plus shorter sweeps of the card sets on three more (Notable
  // outings at three cards, Highlights & Records at three, two and one), in
  // both engines, once per face the machine has. MEASURED on the dev Mac with
  // Inter served and SF both drawn: 303 s at SR_VERIFY_SLOW_MS=300 and 297 s
  // at full speed (235 s before the Highlights & Records cards joined), so
  // 1,500 s is four times the larger reading rounded up to 300 s, the margin
  // the other budgeted harnesses carry for a shared runner.
  'verify-stats-tile-strips.mjs': 1_500_000,
  // Slashes and spuhs (spuh-and-slash-reports schema 12.7): the panel and the
  // Potential Slash Reports figure at four sizes once per face the machine has,
  // a wrap sweep of the taxonomy row at two text scales, the tree and the
  // keyboard at two widths, the network, and a 2,037-row panel with its
  // slash-flood twin (security L-1), in both engines. MEASURED on the dev Mac
  // through this runner with `CI=true`, Inter served and SF both drawn: 189 s
  // at full speed and 192 s at SR_VERIFY_SLOW_MS=300, at a one-minute load
  // near 5, so 900 s is four times the reading rounded up to 300 s, the margin
  // the other budgeted harnesses carry for a shared runner.
  'verify-slash-spuh.mjs': 900_000,
  // Eleven routes, the stays, full screen and the inset at two widths in both
  // engines. MEASURED on the dev Mac: 152 s at full speed and 232 s at
  // SR_VERIFY_SLOW_MS=300, so 900 s is four times the slower, near enough.
  'verify-tab-scroll.mjs': 900_000,
}
const rawTimeout = Number(process.env.SR_VERIFY_TIMEOUT_MS)
const OVERRIDE_MS = Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : null
// A unit is one harness process: the harness whole, or one part of a harness a
// shard splits (below), which carries a budget of its own.
const budgetFor = unit => OVERRIDE_MS ?? unit.budgetMs ?? BUDGET_MS[unit.harness] ?? DEFAULT_TIMEOUT_MS

// THE SHARDS: WHAT GITHUB RUNS SIDE BY SIDE (family-tree-unseen-branches D-109).
//
// One after another, the gate took 52 of the Frontend job's 65 minutes on the
// run of record 46584516381 (this file's harnesses 3,134 s, the Family Tree
// harness 1,936 s of it), so a red check cost over an hour an attempt.
// `pipeline.yml` now runs one job per shard named here, each with
// `--shard=<name>`, and a run takes as long as its slowest job.
//
// MEMBERSHIP STILL COMES FROM THE DIRECTORY. A shard names the harnesses it
// was sized around; the one shard marked `rest` takes every discovered harness
// no other shard names, so a harness nobody lists runs there rather than
// nowhere, exactly as an unlisted harness runs last in ORDER. Within a shard
// the order is ORDER's.
//
// A HARNESS TOO LONG FOR ONE JOB IS SPLIT BY ITS OWN SELECTION FLAGS, never by
// editing it: the Family Tree harness takes `--engine=` and `--legs=`, runs
// each engine from a fresh browser and a reset backend stub, compares nothing
// across engines, and declares its check count from the engines and legs it
// was asked for. Summed, the three parts measured the unsplit run's count leg
// for leg on the dev Mac when the split was made (1,116 checks with both
// faces, `CI=true`).
//
// A PART CARRIES A BUDGET OF ITS OWN; the whole-file budget above still bounds
// an unsplit local run. It is four times the larger of two readings, rounded
// up to 300 s: the part's time on the dev Mac (both faces, `CI=true`, the
// other shards running beside it: Chromium 880 s, WebKit legs 1 to 11 689 s,
// WebKit legs 12 to 17 386 s) and its time on GitHub's runner on that run
// (one face: Chromium 733 s; WebKit 1,203 s, of which legs 1 to 11 about
// 680 s and legs 12 to 17 about 520 s, read from the log's timestamps). The
// second reading is there because WebKit's later legs run slower on the
// runner in one face than here in two: the Mac's time alone would give that
// part 1,800 s, about 3.5 times its runner time, where the rule means four.
// So 3,600 s (4 x 880 is 3,520), 3,000 s (4 x 689 is 2,756) and 2,400 s
// (4 x 520 is 2,080).
//
// RE-READ AT THE ALWAYS-READABLE BUILD (D-112), which rewrote legs 16 and 17
// for the new Fit and added leg 18. The dev Mac, as above: Chromium legs 1 to
// 17 879 s, WebKit legs 1 to 11 674 s, WebKit legs 12 to 17 387 s, and
// leg 18 in both engines 519 s (Chromium 254 s, WebKit 265 s). GitHub's
// runner has not run leg 18, so its second reading is an estimate from that
// run's ratios to this Mac (Chromium 733 for 880, WebKit's later legs 520 for
// 386): about 569 s. The three budgets above still hold at four times the
// larger reading of each part or more, and are left as they are; leg 18's is
// four times its larger reading, up to 300 s: 2,400 s. The first run on GitHub
// gives leg 18's real figure; rebudget it then if four times that is more.
//
// RE-READ AGAIN AFTER D-114, which added three checks to leg 18 (the
// selection's row at every case, and the phone outline's two placements): the
// four parts read 880 s, 673 s, 390 s and 593 s, leg 18 about 288 s of it in
// Chromium and 305 s in WebKit. By the same ratios GitHub's runner should
// take about 651 s for it, so its budget is 2,700 s (4 x 651 is 2,604); the
// other three are unmoved.
//
// WHAT HOLDS THIS TOGETHER. This file refuses to run (in every mode) when a
// shard names a harness that is not on disk, when a harness is named whole
// twice or both whole and in parts, when two parts are the same, when a shard
// holds nothing, or when there is not exactly one `rest`. That a split
// harness's parts cover every engine and every leg exactly once, that
// `pipeline.yml`'s matrix names exactly these shards, and that each job's
// `timeout-minutes` is derived from the budgets `--plan` prints, are held by
// `frontend/src/lib/verifyGateShards.test.ts`, which reads the engines and the
// legs from the harness's own source: a leg added to the harness and not to a
// part here turns that file red, because no machine would otherwise run it.
//
// LEG 18 HAS A SHARD OF ITS OWN, IN BOTH ENGINES (family-tree-unseen-branches
// D-112). The always-readable leg added about four minutes an engine. Put
// with Chromium's other legs it would have made that shard, already the
// longest, the run's length; so Chromium's shard names legs 1 to 17 where it
// named none, and one more job runs leg 18 in Chromium and then WebKit.
//
// THE SETUP FLOW HAS A SHARD OF ITS OWN (first-run-setup-flow schema 16), so
// its rehearsal (`--shard=setup-flow`, SR_VERIFY_SLOW_MS=300, both faces) runs
// it alone, and so `rest`'s bound does not move with it.
//
// THE SLASHES AND SPUHS HARNESS HAS A SHARD OF ITS OWN (spuh-and-slash-reports
// schema 12.7), so adding it moves no existing job's bound, `rest`'s included,
// and its rehearsal (`--shard=slash-spuh`) runs it alone. The tab scroll harness
// (fixes-and-tauri-2-13) has one of its own for the same reason.
const FT = 'verify-family-tree.mjs'
const SHARDS = [
  { name: 'family-tree-chromium-legs-1-17', units: [{ harness: FT, args: ['--engine=chromium', '--legs=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17'], budgetMs: 3_600_000 }] },
  { name: 'family-tree-webkit-legs-1-11', units: [{ harness: FT, args: ['--engine=webkit', '--legs=1,2,3,4,5,6,7,8,9,10,11'], budgetMs: 3_000_000 }] },
  { name: 'family-tree-webkit-legs-12-17', units: [{ harness: FT, args: ['--engine=webkit', '--legs=12,13,14,15,16,17'], budgetMs: 2_400_000 }] },
  { name: 'family-tree-leg-18', units: [{ harness: FT, args: ['--legs=18'], budgetMs: 2_700_000 }] },
  { name: 'hotspot-reports-pigeon', units: [{ harness: 'verify-hotspot-reports.mjs' }, { harness: 'verify-all-white-pigeon.mjs' }] },
  { name: 'setup-flow', units: [{ harness: 'verify-setup-flow.mjs' }] },
  { name: 'slash-spuh', units: [{ harness: 'verify-slash-spuh.mjs' }] },
  { name: 'tab-scroll', units: [{ harness: 'verify-tab-scroll.mjs' }] },
  { name: 'rest', rest: true },
]

/** The shards with their units resolved against the directory, and what is wrong with the table. */
function planShards(harnesses) {
  const problems = []
  const names = SHARDS.map(s => s.name)
  if (new Set(names).size !== names.length) problems.push(`two shards share a name: ${names.join(', ')}`)
  if (SHARDS.filter(s => s.rest).length !== 1) problems.push('exactly one shard must be the rest')
  const named = SHARDS.flatMap(s => (s.units ?? []).map(u => ({ ...u, args: u.args ?? [], shard: s.name })))
  for (const u of named) {
    if (!harnesses.includes(u.harness)) problems.push(`shard ${u.shard} names ${u.harness}, which is not here`)
  }
  for (const h of new Set(named.map(u => u.harness))) {
    const uses = named.filter(u => u.harness === h)
    const whole = uses.filter(u => u.args.length === 0)
    const where = uses.map(u => u.shard).join(', ')
    if (whole.length > 1) problems.push(`${h} is named whole more than once (${where})`)
    if (whole.length && whole.length < uses.length) problems.push(`${h} is named both whole and in parts (${where})`)
    const keys = uses.map(u => u.args.join(' '))
    if (!whole.length && new Set(keys).size !== keys.length) problems.push(`${h} has the same part twice (${where})`)
  }
  const taken = new Set(named.map(u => u.harness))
  const shards = SHARDS.map(s => {
    const units = s.rest
      ? harnesses.filter(h => !taken.has(h)).map(h => ({ harness: h, args: [] }))
      // ORDER's order within a shard; a split harness's parts keep the order written.
      : harnesses.flatMap(h => named.filter(u => u.shard === s.name && u.harness === h))
        .map(({ harness, args, budgetMs }) => ({ harness, args, budgetMs }))
    return { name: s.name, units }
  })
  for (const s of shards) if (!s.units.length) problems.push(`shard ${s.name} holds no harness`)
  return { shards, problems }
}
const unitLabel = unit => [unit.harness, ...unit.args].join(' ')

// The first argument that is not a flag is the dist, wherever the flags sit
// (testing.md: a path read from argv[2] takes a leading flag for the path).
const argv = process.argv.slice(2)
const flags = argv.filter(a => a.startsWith('--'))
const SHARD = flags.find(a => a.startsWith('--shard='))?.slice('--shard='.length) ?? null
const PLAN_ONLY = flags.includes('--plan')
const dist = resolve(argv.find(a => !a.startsWith('--')) ?? process.env.SR_VERIFY_DIST ?? REPO_DIST)
const inCI = Boolean(process.env.CI)

function announce(lines) {
  console.log('')
  for (const l of lines) console.log(l)
  console.log('')
}

// A flag this file does not know is refused rather than ignored: `--shards=x`
// read as no flag would run the whole gate where one shard was meant, and a
// misspelt `--plan` would start browsers. A shard name nobody declared is
// refused with it, for the same reason a list naming no harness is: it runs
// nothing, and nothing must not read as green. Both are refused before the
// Playwright check below, so a wrong argument is a failure on every machine
// and never a skip.
const unknown = flags.filter(a => a !== '--plan' && !a.startsWith('--shard='))
if (unknown.length || flags.filter(a => a.startsWith('--shard=')).length > 1) {
  announce([
    'VERIFICATION GATE FAILED: an argument this runner does not take.',
    `  read: ${flags.join(' ')}`,
    '  takes: [distDir] [--shard=<name>] [--plan]',
  ])
  process.exit(1)
}
if (SHARD !== null && !SHARDS.some(s => s.name === SHARD)) {
  announce([
    `VERIFICATION GATE FAILED: no shard is named ${JSON.stringify(SHARD)}.`,
    `  shards: ${SHARDS.map(s => s.name).join(', ')}`,
  ])
  process.exit(1)
}

// `--plan` prints what each shard would run and the budget of each unit, and
// runs nothing, so the guard that holds pipeline.yml to this table reads this
// file's own answer rather than a second reading of its source. It needs no
// browser and no build; a table this file would refuse to run is exit 1 here
// too.
if (PLAN_ONLY) {
  const d = discoverHarnesses()
  const found = [...d.ordered, ...d.unlisted]
  const plan = planShards(found)
  if (d.stale.length) plan.problems.push(`ORDER names a harness that is not here: ${d.stale.join(', ')}`)
  console.log(JSON.stringify({
    harnesses: found,
    shards: plan.shards.map(s => ({
      name: s.name,
      units: s.units.map(u => ({ harness: u.harness, args: u.args, budgetS: budgetFor(u) / 1000 })),
    })),
    problems: plan.problems,
  }, null, 2))
  process.exit(plan.problems.length ? 1 : 0)
}

const status = playwrightStatus()
if (!status.ok) {
  const banner = '='.repeat(72)
  if (inCI) {
    announce([
      banner,
      'VERIFICATION GATE FAILED: the real-engine harnesses could not run.',
      banner,
      `  ${status.reason}`,
      `  fix: ${status.fix}`,
      '',
      '  CI is set, so this is a failure rather than a skip. A gate that skips',
      '  silently reports "not run" as "verified" -- see .claude/rules/testing.md.',
      banner,
    ])
    process.exit(1)
  }
  announce([
    banner,
    'VERIFICATION GATE SKIPPED -- NOTHING WAS MEASURED.',
    banner,
    `  ${status.reason}`,
    `  fix: ${status.fix}`,
    '',
    '  Nothing below this line was verified in a real engine. Set CI=1 to make',
    '  this a failure instead of a skip.',
    banner,
  ])
  process.exit(0)
}

if (!existsSync(resolve(dist, 'index.html'))) {
  announce([
    'VERIFICATION GATE FAILED: no build to verify.',
    `  ${resolve(dist, 'index.html')} does not exist.`,
    '  fix: npm run build --prefix frontend',
  ])
  process.exit(1)
}

const { ordered, unlisted, stale } = discoverHarnesses()
if (stale.length) {
  announce([
    'VERIFICATION GATE FAILED: the run order names a harness that is not here.',
    `  missing: ${stale.join(', ')}`,
    '  fix: restore the file, or drop its name from ORDER in run.mjs.',
  ])
  process.exit(1)
}
const harnesses = [...ordered, ...unlisted]
if (!harnesses.length) {
  announce(['VERIFICATION GATE FAILED: no verify-*.mjs harness found in this directory.'])
  process.exit(1)
}
if (unlisted.length) {
  console.log(`note: ${unlisted.join(', ')} found on disk but not in ORDER -- running last.`)
  console.log('      add it to ORDER in run.mjs if where it runs matters.')
}

// The shard table is checked in every mode, the unsplit one included, so a
// table CI would refuse is refused on the machine that wrote it.
const { shards, problems } = planShards(harnesses)
if (problems.length) {
  announce([
    'VERIFICATION GATE FAILED: the shard table in run.mjs does not hold together.',
    ...problems.map(p => `  ${p}`),
  ])
  process.exit(1)
}
const shard = SHARD === null ? null : shards.find(s => s.name === SHARD)
const units = shard ? shard.units : harnesses.map(h => ({ harness: h, args: [] }))

console.log(shard
  ? `verification gate: shard ${shard.name}, ${units.length} of ${harnesses.length} harnesses against ${dist}`
  : `verification gate: ${harnesses.length} harnesses against ${dist}`)

// A detached child is its own process group, so a timeout kills the harness AND
// the browsers it spawned. Without that, a killed harness leaves WebKit and
// Chromium processes behind to tax every later run on the machine.
let live = null
function killTree(child, signal) {
  try {
    process.kill(-child.pid, signal)
  } catch {
    try { child.kill(signal) } catch { /* already gone */ }
  }
}
// SIGHUP IS NOT OPTIONAL HERE. Detaching bought the ability to kill a hung
// harness's browsers with it; the price is that the child no longer dies with
// the parent's foreground process group, so every signal that can end this
// process has to be handled or the detach leaks through the gap. SIGHUP is a
// closed terminal window, and it was measured orphaning the harness and both
// browsers before it was on this list.
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(sig, () => {
    if (live) killTree(live, 'SIGKILL')
    process.exit(130)
  })
}

function runHarness(unit) {
  const name = unitLabel(unit)
  const args = [resolve(HERE, unit.harness), dist, ...unit.args]
  const timeoutMs = budgetFor(unit)
  const timeoutS = Math.round(timeoutMs / 1000)
  const startedAt = Date.now()
  return new Promise(done => {
    const child = spawn(process.execPath, args, { stdio: 'inherit', detached: true })
    live = child
    let timedOut = false
    let hardKill
    const timer = setTimeout(() => {
      timedOut = true
      console.log(`\n  ${name}: no result after ${timeoutS}s. Killing it -- a hung`)
      console.log('  harness is a FAILURE, never a skip, for the same reason a')
      console.log('  missing dependency is one under CI.')
      killTree(child, 'SIGTERM')
      hardKill = setTimeout(() => killTree(child, 'SIGKILL'), 5000)
    }, timeoutMs)
    const finish = (code, reason) => {
      clearTimeout(timer)
      clearTimeout(hardKill)
      live = null
      done({ name, code, reason, seconds: Math.round((Date.now() - startedAt) / 1000), timeoutS })
    }
    child.on('error', err => finish(1, err.message))
    child.on('close', code => (timedOut
      ? finish(1, `timed out after ${timeoutS}s`)
      : finish(code ?? 1)))
  })
}

const results = []
for (const unit of units) {
  console.log(`\n${'-'.repeat(72)}\n${unitLabel(unit)}\n${'-'.repeat(72)}`)
  results.push(await runHarness(unit))
}

// Each line carries the time the unit took against its budget, so the next
// recount of a budget or of a job's bound reads it here.
const red = results.filter(r => r.code !== 0)
const where = shard ? ` in shard ${shard.name}` : ''
console.log(`\n${'='.repeat(72)}`)
for (const r of results) {
  console.log(`  ${r.code === 0 ? 'PASS' : 'FAIL'}  ${r.name}  ${r.seconds} s of ${r.timeoutS} s${r.reason ? `  (${r.reason})` : ''}`)
}
console.log(red.length === 0
  ? `verification gate: ${results.length}/${results.length} harnesses green${where}`
  : `verification gate: ${red.length} of ${results.length} harnesses RED${where}`)
console.log('='.repeat(72))
process.exit(red.length === 0 ? 0 : 1)
