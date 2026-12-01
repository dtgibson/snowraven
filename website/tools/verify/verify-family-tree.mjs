// Real-engine verification for the Family Tree tab (family-rollups-and-tree
// schema 17; QA-79, QA-80, QA-97, QA-98; decisions.md D-38(b), D-55). jsdom has
// no layout and no focus fixup, so the readings the Engineer and the Tester
// took by hand in QA round 1 live here, in Chromium AND WebKit:
//
//   1. FOCUS AT A TOOL'S LIMIT. Zoom in, Zoom out and Fit, each pressed by
//      keyboard (Enter) to its limit and once past it, in the desktop toolbar
//      and in the phone's full screen: focus stays on the tool, the tool reads
//      aria-disabled and is never natively disabled, and the press past the
//      limit leaves the zoom where it was (D-38(b), QA-80).
//   2. THE TOOLS ROW'S CAPTIONS AGAINST THEIR CELLS. In the phone's full screen
//      at 320 and 390px and at the four shipped text scales: a caption shows
//      exactly when the row is at least the BUILT threshold wide (read from the
//      stylesheet, never typed in here), a shown caption is one line with no ink
//      past its cell, and every cell is at least 44px each way (QA-98, D-55(c)).
//   3. THE STILL AND THE FULL-SCREEN ROUND TRIP. On the phone (390px, the four
//      text scales) the still is a named image with an inert box and no
//      scroller of its own; Open the tree by keyboard hides the bar, shows one
//      Exit and puts focus on it, the box is never taller than the window, and
//      a zoom, an expansion and a selection made there survive Escape and a
//      reopen; Escape and Exit each return focus to the opener and the page to
//      its offset. On the desktop (1280px) the toggle opens and closes the
//      same way with focus on Exit, then on the toggle (QA-97, QA-98).
//   4. THE TABLE AT PHONE WIDTHS. Every family opened (Expand all) at 320 and
//      390px and the four text scales: no page scroll sideways, no text ink
//      past its row or the list, and each opened family's Birds of the World
//      line first in its block, one link, at least the touch target tall
//      (QA-79, D-55(a)).
//   5. A FAILED FAMILY ASSET (QA-14, FR-14; schema 8.2 after QA round 2, N1).
//      On the desktop, once with the asset's chunk aborted and once answered
//      500: the alert shows the copy module's message verbatim with one Reload
//      and no Go to Settings, and no table, tree or Not placed group; the chunk
//      was requested once; the tab hidden and shown again leaves the chunk at
//      one request, the files-status reads where they were and the alert as it
//      was; the fault is lifted and Reload pressed, and the chunk is requested
//      again and the tab comes up with its roster. A unit row cannot prove what
//      an engine asks for again; this leg is where that is held.
//   6. THE HEADLINE, TILE AGAINST TILE (QA-79, NFR-07, FR-36; design-spec 5 as
//      amended, D-73(a)). On a roster with a five-digit species count and on
//      the demo roster, at 320 to 640px and the four text scales, in each face:
//      three columns exactly where the wrapper's width over the root font size
//      is 16.5 or more; in three-up each count's text ends at least 6px before
//      the next tile; no text box of one tile crosses another's and none passes
//      the headline's content edge; each label one line; count, label,
//      denominator and share present as text; no page scroll sideways; and
//      three-up at 320 and 390px at 100%. It never asserts that a count stays
//      inside its own tile: at 320px and 100% a five-digit count is 2px past
//      its column by design, in the gap.
//   7. FIND BESIDE EXIT in the phone full screen at 320 and 390px and the four
//      text scales (design-spec 10.3, D-73(c)): Find shares Exit's row, with
//      the longest-named family selected (the readout at its tallest), and at
//      150% and 200% the tree's box holds at least BOX_SHARE_FLOOR of the
//      panel.
//   8. THE STILL'S FIGURES WHOLE at 320 and 390px and the four text scales
//      (design-spec 10.1, D-73(c)): the still's plane is no wider than its box
//      and every drawn figure lies inside the box.
//   9. THE TABLE'S NARROW FORM (design-spec 11, D-78, D-79(a)). The demo export
//      with its media export and the link marks' codes, every family open, at
//      320, 360, 390 and 430px and the four scales, in the three Names states:
//      no name breaks between two letters unless that word, measured alone in
//      its own font, is wider than its row's content width; no part of a
//      species row (name, second name, link marks, media cell) overlaps
//      another or leaves the row; no page scroll sideways; every media cell and
//      both link marks present and named, each mark at least 24px; and the
//      narrow form shows exactly where the list is under 15rem. Then a roster
//      of the long words (a laughingthrush, a scythebill, Green-capped Tanager,
//      Crowned Slaty Flycatcher, a boatbill, a flamingo) at 320px and 200%:
//      nothing breaks inside a word in Common and Both, and in Scientific
//      exactly the words wider than the row do.
//  10. FAMILY NAMES WHOLE AT 100% across the two tablet stretches where the
//      list is over 44em and at most 50em (windows of 815 to 903px and 971 to
//      1066px, measured pixel by pixel in both engines; D-79(b), D-80), with the
//      media export, in the three Names states: no name breaks inside a word
//      that fits its row. A window either side of each stretch is measured too.
//      Then a family row under a real pointer, in the column and the stacked
//      form, collapsed and expanded, light and dark: every piece of text on it
//      reads 4.5:1 or more on what is behind it (D-83, D-85, D-86; since
//      sci-name-contrast-docs-tauri D-03 the second name keeps the gray there).
//  11 to 16. SHOW THE REST OF THE TREE (family-tree-unseen-branches schema 6.7,
//      7 and 15.2), over a roster of six species with the option on, so the
//      whole classification is in the table and the tree: 11 each control's
//      longest frame gap at world size against FRAME_LINE_MS (Names and the
//      switch to the tree on every one of six readings; back to the table and
//      Collapse all on the median of six, and Collapse all on every reading
//      at QA-38's ceiling), and locally each control's completion against
//      the run's own Expand all; 12 the network
//      in the browser (a toggle makes only its one setting write; favicons
//      counted apart); 13 the withheld Expand all with the capability predicate
//      forced false (its reason line, contrast as drawn, the description) and
//      the switch's reflow, 320px and 1024px at 100% and 200% in both themes;
//      14 the set-back look as drawn in both themes, with color taken away;
//      15 the estimated page height against ESTIMATE_TOLERANCE in each form
//      and the Find reveal of the last species; 16 the tree's mounted marks
//      (after Expand all at its landing, then from Fit across a zoom sweep),
//      its place across the toggle, its reveal, the phone path's two reveals
//      and the phone still's name. Legs 16 and 17 read a place or a count
//      only once what the step before it makes is drawn (the tree's plane,
//      the tree drawn at a scroll it has taken, the switch turned) and the
//      reading is steady across 300 ms (900 ms for the place across the
//      toggle): the tree's first box has no plane until its first
//      measurement, and on a slow runner a scroll set on it was lost (run
//      46500028358 read case 2 at the very top of the tree). A scroll set on
//      the drawn tree is written back by any render that commits before the
//      tree's frame callback takes it (run 46603844657, the tab's 250 ms
//      session hand-off), so case 2 and the zoom sweep set it again, at most
//      SCROLL_SETS times, and print the sets it took (with frame callbacks
//      300 ms late, none of the sweep's six held before that, and case 2
//      took its third). Leg 17 sets no scroll on the box, only the page's.
//      Under the slow-frame rehearsal the steady reads in legs 15 to 17 are
//      STEADY_MS apart, 100 ms past the delay, printed at the start.
//      Each has its forced defect under --expect-broken, listed with the legs.
//      GITHUB DOES NOT TIME LEG 11: its 150 ms line and its completion bound
//      gate locally only; with `CI` true or SR_SKIP_LOCAL_ONLY_TIMING set it
//      prints every frame gap and every completion share and asserts only
//      that each control completes and the table settles (testing.md v1.0.75,
//      D-78, D-93).
//      It is the only leg of the file that reads a wall clock, so under CI its
//      forced defect (containment removed) is not seen; CI runs no
//      --expect-broken. Checks a leg's one defect does not reach, and so were
//      not seen red: in leg 12 the moments without a toggle; in leg 13 the
//      no-break check at 320px; in leg 14 the hovered row and the active and
//      lineage state; in leg 15 the option-off sweep and the reveal; in leg 16
//      the mount clamp, the tree's desktop reveal, the tree-against-table set
//      and the still's name (its phone path has a defect of its own). Each
//      printed its readings on its first green run.
//  17. PRESSES ON THE TREE (family-tree-unseen-branches FR-46, FR-47; QA-47,
//      QA-48; D-98, D-99), the device report's case. The tree's Expand all at
//      a phone size in full screen by touch with the option off and on, at a
//      tablet size by touch and at a desktop size with a mouse: it lands at
//      the zoom Reset gives with the first node in the box and the box at its
//      top, the mounted marks under the clamp; two presses on the first
//      order's name (active from a press before Expand all) each add or remove
//      drawn names and each act on the mark pressed; Fit after it holds the
//      whole drawn tree in the box. Then, at a phone in landscape with the
//      tree in the page, the box cut at the window's top or bottom edge, a
//      press on the name nearest the cut reaches that name and selects it.
//      Broken: Fit pressed straight after Expand all (1.0.79's landing) and
//      the page scrolled as a touch press begins on a box partly out of view
//      (1.0.79's press). It was also seen red, unforced, against 1.0.79's
//      own build.
//
// Lines starting `MEASURE` are the readings recorded in the run's evidence. The
// run declares how many configurations each leg measures and fails on a short
// count. `--expect-broken` forces one defect per leg (a tool natively disabled
// at its limit, the captions forced on, the panel's Exit hidden, the table held
// wider than a phone, the asset's fault left in place across the Reload, the
// headline held at three columns, Find given its old 11rem basis, the still's
// names untruncated, the rows' built form forced back, the family name held to
// the 48px column the old threshold left it and the hovered second name to the
// gray's old value, under 4.5:1 on the hover fill; for legs 11 to 17, the
// defects listed with them) and
// must then see a failure in EVERY leg, so the harness is shown able to see
// what it guards.
//
// THE FACE (testing.md, v1.0.75; family-rollups-and-tree D-70). The app
// bundles no font and its stack names Inter first, so a text reading is a
// reading of whatever face the page drew, and every text leg here names it:
// Chromium's own answer through CDP (`CSS.getPlatformFontsForNode`) and, in
// both engines, a width test the engine lays out itself (the measured
// element's own stack against 'Inter' over two different generic fallbacks),
// with `document.fonts.check`. The text legs (2 and 4) run in up to two
// faces: the stack as served ("first"), and the stack without its first
// family ("fallback") wherever that resolves to a face a shipped platform
// draws, which is macOS's (SF, as on Mac, iPhone and iPad) and not the Linux
// runner's (a DejaVu-metric face no platform ships, v1.0.75). When the run is
// ASKED for the first face (on CI, where `fonts-inter` is installed; or with
// `SR_VERIFY_FACE_DIR`, which `serveDist.mjs` serves; or `--face=first`), a
// page that did not draw Inter FAILS its leg rather than passing on another
// face. Asked for nothing and without Inter, a run says it measured the
// fallback only. The 1.0.76 build passed every run on a Mac without Inter
// and failed GitHub's in Inter, 5.45px of ink at 320px and 200%.
//
// SCOPE: schema 17 names more rows than these legs hold (QA-11, 43, 57,
// 59, 60, 66, 67, 81, 83, 94, 96, 99's phone leg, and Fit on a roster of 40 or
// more orders). Their readings were taken by hand-run probes and are in the
// run's decisions log; they are not legs here yet.
//
// HERMETIC: the dist is served with a stubbed backend holding a synthetic
// backup of real taxonomy names and no key. Every path a real backend answers
// by asking a third party (eBird's `/map`, `/checklists` and `/hotspot`, the
// weather and tide lookups, Nominatim, the Macaulay embed check and the
// release check) is answered by the stub with a 404 and COUNTED, and the run
// fails on any, so "no request left the page for a third party" is what it
// asserts. `/taxonomy/codes`, the tab's one designed codes batch, which a real
// server answers from its own taxonomy, is counted and reported apart: legs 1
// to 8 answer it with a 404, and legs 9 and 10, whose rows must carry their
// link marks, answer it from the app's bundled taxonomy as a real server does
// offline. Every other host is refused in the browser and counted. It reads
// tracked files only: the dist, the demo exports under `website/demo/` and the
// bundled taxonomy under `frontend/src/assets/`.
//
// THE SLOW-FRAME REHEARSAL: with SR_VERIFY_SLOW_MS set, every page's frame
// callbacks run that many milliseconds late (`slowFrames.mjs`), the order a
// loaded runner produces. The run prints the delay and checks per engine that
// a frame callback came that late, so a run at full speed cannot pass for one.
// The harness's own frame waits run on the engine's frames, not the delayed
// ones, so it does not slow in step with the app. Leg 11 then prints its frame
// gaps and completion shares and asserts neither, with or without `CI`, saying
// why: the app's held frame callbacks make its timings the rehearsal's.
//
// WHERE IT LIVES (schema 17): held in `pipeline/family-rollups-and-tree/held/`
// until the user approved the `website/` change at the 1.0.76 sign-off, then
// moved here, where `run.mjs` picks it up. It still finds the shared helpers
// from either place:
//
//   node website/tools/verify/verify-family-tree.mjs [dist] [--expect-broken] [--legs=1,2,3,4,5,6,7,8,9,10]

import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadavg } from 'node:os'

const HERE = dirname(fileURLToPath(import.meta.url))
const VERIFY = existsSync(join(HERE, 'serveDist.mjs')) ? HERE : resolve(HERE, '../../../website/tools/verify')
const ROOT = resolve(VERIFY, '../../..')
const { serveDist } = await import(pathToFileURL(join(VERIFY, 'serveDist.mjs')).href)
const { requirePlaywright } = await import(pathToFileURL(join(VERIFY, 'playwright.mjs')).href)
const { dismissWelcome } = await import(pathToFileURL(join(VERIFY, 'dismissWelcome.mjs')).href)
const { slowPlaywright, slowBanner, slowProof, SLOW_MS } = await import(pathToFileURL(join(VERIFY, 'slowFrames.mjs')).href)

// SR_VERIFY_SLOW_MS runs every page with its frame callbacks that much late
// (`slowFrames.mjs`); unset, the run is unchanged.
const { chromium, webkit } = slowPlaywright(requirePlaywright())
const DIST = resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? process.env.SR_VERIFY_DIST ?? join(ROOT, 'frontend/dist'))
const MODE = process.argv.includes('--expect-broken') ? 'broken' : 'fixed'
// `--legs=1,3` runs only those legs (a development aid; the gate runs all seventeen).
const LEGS_RUN = (process.argv.find(a => a.startsWith('--legs=')) ?? '--legs=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17').slice(7).split(',').map(Number)
// A list naming no leg ran nothing and read "0 checks ... all green".
if (LEGS_RUN.some(n => !Number.isInteger(n) || n < 1 || n > 17)) {
  console.error(`--legs names legs 1 to 17, comma-separated; it read ${JSON.stringify(process.argv.find(a => a.startsWith('--legs=')))}`)
  process.exit(2)
}
/** Asked to measure in the stack's first face: a page that draws another fails. */
const ASK_FIRST = process.env.CI === 'true' || Boolean(process.env.SR_VERIFY_FACE_DIR) || process.argv.includes('--face=first')
/** The stack without its first family resolves to a shipped platform's face here (macOS: SF). */
const FALLBACK_SHIPPED = process.platform === 'darwin'

// -- The synthetic backup: every 8th species of the family asset ---------------
// Real names, so each is placed; every order the asset has is reached, so the
// tree is as wide as a real life list's and the table holds every long family
// name the asset carries in its first species.

function roster(every = 8) {
  const A = join(ROOT, 'frontend/src/assets/')
  const fam = JSON.parse(readFileSync(A + 'ebird-families.json', 'utf8'))
  // Version 3 holds each species' common name as eBird spells it
  // (family-tree-unseen-branches schema 2.2; familiesAsset.test.ts holds it to
  // the snapshot), so the roster reads the asset alone.
  if (fam.v !== 3) throw new Error(`the family asset is version ${fam.v}; this harness reads version 3`)
  const out = []
  let n = 0
  for (const [, , families] of fam.orders) {
    for (const [, , , , genera] of families) {
      for (const [genus, list] of genera) {
        for (let i = 0; i < list.length; i += 2) {
          const name = list[i]
          if (typeof name === 'string' && n++ % every === 0) out.push([name, `${genus} ${list[i + 1]}`])
        }
      }
    }
  }
  return out
}
const HEADER = 'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers'
const q = s => (/[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
const SPECIES = roster()
const CSV = [HEADER, ...SPECIES.map(([cn, sci], i) => [
  `S9${String(Math.floor(i / 10)).padStart(9, '0')}`, cn, sci, String(i), '1', 'US-NY', 'Kings', 'L100001', 'Prospect Park', '40.66', '-73.97',
  `20${10 + (i % 15)}-0${1 + (i % 9)}-1${i % 10}`, '07:15 AM', 'Traveling', '60', '1', '1.2', '', '1', '', '', '', '',
].map(q).join(','))].join('\n') + '\n'
const FILES_STATUS = { ebird: { filename: 'MyEBirdData.csv', uploadedAt: '2026-06-01T00:00:00Z' }, ml: null }
/** The demo media export (tracked, synthetic), and the bundled taxonomy that
 *  answers the link marks' codes batch, for legs 9 and 10 only. */
const DEMO_ML = readFileSync(join(ROOT, 'website/demo/snowraven-demo-ml-export.csv'), 'utf8')
const TAXONOMY = JSON.parse(readFileSync(join(ROOT, 'frontend/src/assets/ebird-taxonomy.json'), 'utf8'))
/** A leg that needs media or codes sets these before it opens a page. */
let servedMl = null
let servedCodes = false
/** Every species of the asset (a five-digit count), for the headline leg. */
const FIVE_DIGIT = roster(1)
const FIVE_CSV = [HEADER, ...FIVE_DIGIT.map(([cn, sci], i) => [
  `S9${String(Math.floor(i / 10)).padStart(9, '0')}`, cn, sci, String(i), '1', 'US-NY', 'Kings', 'L100001', 'Prospect Park', '40.66', '-73.97',
  `20${10 + (i % 15)}-0${1 + (i % 9)}-1${i % 10}`, '07:15 AM', 'Traveling', '60', '1', '1.2', '', '1', '', '', '', '',
].map(q).join(','))].join('\n') + '\n'
/** The demo export the website publishes (synthetic, S9 ids): the TRACKED copy
 *  under website/demo/, which the frontend's suites read too. Never
 *  website/tools/demo-data/, which is gitignored, so a clone and GitHub's
 *  runner have none (family-rollups-and-tree D-77, the Auditor's N-1). */
const DEMO_CSV = readFileSync(join(ROOT, 'website/demo/snowraven-demo-ebird-backup.csv'), 'utf8')
/** What the stub serves as the backup; a leg that needs another roster sets it before opening a page. */
let servedCsv = CSV

/** Backend paths a real server answers by asking a third party. */
const THIRD_PARTY = /^\/(map|checklists|hotspot|weather|tide|nominatim|media)(\/|$)|^\/version\/check/
/** Requests to such a path that reached the stub: the run fails on any. */
const thirdParty = []
/** The tab's designed codes batch, answered by a real server from its own taxonomy. */
const taxonomyCalls = []
/** Codes batches legs 9 and 10 answered from the bundled taxonomy. */
let codesAnswered = 0
function stubBackend(p, req, res) {
  if (p === '/settings/files') {
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify(servedMl ? { ...FILES_STATUS, ml: { filename: 'ml.csv', uploadedAt: '2026-06-01T00:00:00Z' } } : FILES_STATUS))
    return true
  }
  if (p === '/settings/files/ml' && servedMl) { res.writeHead(200, { 'content-type': 'text/csv' }); res.end(servedMl); return true }
  // The codes a real server reads from its own taxonomy, answered from the
  // bundled one: no third party involved either way.
  if (p === '/taxonomy/codes' && servedCodes) {
    codesAnswered++
    let body = ''
    req.on('data', c => { body += c })
    req.on('end', () => {
      const codes = {}
      try {
        for (const sp of JSON.parse(body).species) {
          const name = String(sp.commonName).toLowerCase()
          if (Object.hasOwn(TAXONOMY.byCom, name)) codes[sp.commonName] = TAXONOMY.byCom[name]
        }
      } catch { /* a malformed body answers no codes */ }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ codes }))
    })
    return true
  }
  if (p === '/settings/files/ebird') { res.writeHead(200, { 'content-type': 'text/csv' }); res.end(servedCsv); return true }
  if (p === '/settings/keys') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ebird: null, openweather: null })); return true }
  if (THIRD_PARTY.test(p)) { thirdParty.push(p); res.writeHead(404); res.end('not found'); return true }
  if (p.startsWith('/taxonomy')) taxonomyCalls.push(p)
  if (p.startsWith('/settings/') || p.startsWith('/taxonomy') || p.startsWith('/version') || p.startsWith('/stats') || p.startsWith('/health')) {
    res.writeHead(404); res.end('not found'); return true
  }
  return false
}
let refusedHosts = 0

// -- The built threshold, read from the stylesheet the dist ships -------------

/** The app's stack, read from the built stylesheet: the `--font-sans` that names a quoted family first. */
async function fontStack() {
  const html = await readFile(join(DIST, 'index.html'), 'utf8')
  let css = ''
  for (const m of html.matchAll(/href="\/(assets\/[^"]+\.css)"/g)) css += await readFile(join(DIST, m[1]), 'utf8')
  const m = /--font-sans:\s*(["'])([^"']+)\1\s*,([^;}]+)/.exec(css)
  if (!m) throw new Error('the built stylesheet carries no --font-sans that names a family first')
  return { first: m[2], rest: m[3].trim() }
}

async function captionThreshold() {
  const html = await readFile(join(DIST, 'index.html'), 'utf8')
  let css = ''
  for (const m of html.matchAll(/href="\/(assets\/[^"]+\.css)"/g)) css += await readFile(join(DIST, m[1]), 'utf8')
  // The minifier writes `(width < Nrem)` as `not (width>=Nrem)`.
  const t = /@container sr-ft-tools (?:\(width\s*<\s*|not \(width\s*>=\s*)([\d.]+)rem\)/.exec(css)
  if (!t) throw new Error('the built stylesheet carries no Family Tree tools-row threshold')
  return Number(t[1])
}

// -- The forced defects of --expect-broken, one per leg ------------------------

// Leg 1: the round-1 shape, a tool natively disabled once it reads aria-disabled.
// It observes `document`, which an init script always has (`documentElement` may not exist yet).
const BREAK_FOCUS = `new MutationObserver(() => {
  for (const b of document.querySelectorAll('.sr-ft-tool[aria-disabled="true"]')) b.disabled = true
}).observe(document, { subtree: true, attributes: true, attributeFilter: ['aria-disabled'] })`
const BREAK_CAPTIONS = '.sr-ft-host.sr-map-fs-panel .sr-ft-tools .sr-ft-tool .cap { display: block !important; }'
const BREAK_EXIT = '.sr-ft-host.sr-map-fs-panel .sr-map-fullscreen-btn { display: none !important; }'
const BREAK_TABLE = '.sr-ft-list { min-width: 27rem !important; }'
// Leg 6: the headline held at three columns whatever its width (the 1.0.76 shape).
const BREAK_HEADLINE = '.sr-ft-glance { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } .sr-ft-tile { flex-direction: column !important; flex-wrap: nowrap !important; }'
// Leg 7: Find's old basis, which dropped it under Exit at large text.
const BREAK_FIND = '.sr-ft-host.sr-map-fs-panel .sr-ft-find { flex: 1 1 11rem !important; min-width: min(11rem, 100%) !important; }'
// Leg 8: the still's rows at their natural width (their inline width is the
// plane's), so a long name pushes its figure past the box, as the 17rem plane did.
const BREAK_STILL = '.sr-ft-boxwrap.is-still .sr-ft-node { width: max-content !important; max-width: none !important; }'
// Leg 9: the rows' built form forced back (design-spec 11's own mutation).
const BREAK_NARROW = '.sr-ft-sp { grid-template-columns: minmax(0, 1fr) max(46px, 2.5rem) !important; } .sr-ft-sp .sr-birdname { display: inline-flex !important; } .sr-ft-open { padding-left: calc(12px + 1rem + 12px) !important; }'
// Leg 10: the family name held to the 48px column the 44em threshold left it.
const BREAK_FAMILY = '.sr-ft-fname { max-width: 48px !important; } .sr-ft-fname .n { overflow-wrap: anywhere !important; }'
  // ...and the hovered second name held to a color under the line by
  // construction: the gray's value before sci-name-contrast-docs-tauri (D-01),
  // which read 4.40:1 (light) and 4.35:1 (dark) on the hover fill. The token
  // itself now passes there, so naming it would no longer break anything.
  + ' .sr-ft-frow:hover .sr-ft-fname .s { color: #6B7280 !important; }'
  + ' [data-theme="dark"] .sr-ft-frow:hover .sr-ft-fname .s { color: #8A8A92 !important; }'

// -- Measurement ---------------------------------------------------------------

const failures = []
const legFailures = Array(17).fill(0)
const legMeasured = Array(17).fill(0)
function check(leg, name, ok, detail = '') {
  legMeasured[leg - 1]++
  if (!ok) legFailures[leg - 1]++
  if (MODE === 'broken' && ok) return
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`)
  if (!ok && MODE === 'fixed') failures.push(name)
}

const SCALES = [1, 1.25, 1.5, 2]
// `--engine=webkit` runs one engine only (a development aid; the gate runs both).
const ENGINE_ONLY = (process.argv.find(a => a.startsWith('--engine=')) ?? '').slice(9)
const ENGINES = [['chromium', chromium], ['webkit', webkit]].filter(([n]) => ENGINE_ONLY === '' || n === ENGINE_ONLY)

async function open(browser, base, viewport, { scale = 1, css = '', script = '', routes = null, tab = true, touch = viewport.width <= 640 } = {}) {
  const ctx = await browser.newContext({ viewport, hasTouch: touch })
  await ctx.route('**/*', route => {
    if (new URL(route.request().url()).origin === base) return route.continue()
    refusedHosts++
    return route.abort()
  })
  // Registered after the catch-all, so it wins for what it matches.
  if (routes) await routes(ctx)
  if (script) await ctx.addInitScript({ content: script })
  const page = await ctx.newPage()
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  const welcome = page.getByRole('dialog', { name: 'Welcome to SnowRaven' })
  if (await welcome.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)) await dismissWelcome(welcome)
  if (css) await page.addStyleTag({ content: css })
  await setScale(page, scale)
  if (tab) await openTab(page)
  return { ctx, page }
}

async function setScale(page, s) {
  await page.evaluate(v => document.documentElement.style.setProperty('--sr-text-scale', String(v)), s)
  await page.waitForFunction(v => Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - 16 * v) < 0.01, s)
  await page.evaluate(() => document.fonts.ready)
  await settle(page)
}

async function openTab(page, { wait = true } = {}) {
  const tab = page.locator('[role="tab"]', { hasText: 'Family Tree' })
  if (await tab.count()) await tab.first().click()
  else {
    await page.locator('.sr-navbar button[aria-haspopup="dialog"]').click()
    await page.locator('[role="dialog"] .sr-nav-item', { hasText: 'Family Tree' }).first().click()
  }
  if (wait) await page.waitForSelector('.sr-ft-glance', { timeout: 60_000 })
}

async function showView(page, name) {
  const b = page.locator('.sr-ft-viewseg').getByRole('button', { name, exact: true })
  if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click()
  if (name === 'Tree') await page.waitForSelector('.sr-ft-box', { timeout: 30_000 })
  else await page.waitForSelector('.sr-ft-list .sr-ft-frow', { timeout: 30_000 })
  await settle(page)
}

// The page has drawn: two of the engine's own frames, which the slow-frame
// rehearsal leaves at full pace (`slowFrames.mjs`), so the harness does not
// slow in step with the app it waits on.
const settle = page => page.evaluate(() => new Promise(r => { const f = window.__srRealFrame || requestAnimationFrame; f(() => f(r)) }))

// -- The face a text leg measured ---------------------------------------------

/** Both engines: lay the same string out in the element's own stack, and in
 *  the first family over two different generic fallbacks. The two agree only
 *  when the first family is there; the element drew it only when its own
 *  stack lays out as they do. */
const FACE_TEST = ({ sel, first }) => {
  const el = document.querySelector(sel)
  if (!el) return null
  const cs = getComputedStyle(el)
  const width = family => {
    const s = document.createElement('span')
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px'
    s.style.fontStyle = cs.fontStyle
    s.style.fontWeight = cs.fontWeight
    s.style.fontSize = '32px'
    s.style.fontFamily = family
    s.textContent = 'Campylorhamphus Laughingthrush 0123456789'
    document.body.appendChild(s)
    const w = s.getBoundingClientRect().width
    s.remove()
    return w
  }
  const own = width(cs.fontFamily)
  const overSerif = width(`'${first}', serif`)
  const overMono = width(`'${first}', monospace`)
  const available = Math.abs(overSerif - overMono) < 0.01
  return {
    available, drawn: available && Math.abs(own - overSerif) < 0.01, stack: cs.fontFamily,
    fontsCheck: document.fonts.check(`${cs.fontStyle} ${cs.fontWeight} 16px '${first}'`),
  }
}

/** Chromium's own name for the face it drew (CDP). WebKit has no such call here. */
async function platformFace(page, sel) {
  let cdp
  try { cdp = await page.context().newCDPSession(page) } catch { return null }
  try {
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable')
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 })
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel })
    if (!nodeId) return null
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
    return fonts.map(f => `${f.familyName}${f.isCustomFont ? ' (served)' : ''}`).join(', ')
  } finally { await cdp.detach() }
}

/** Name the face this leg measured, and hold it to the pass it ran in. */
async function assertFace(leg, page, engine, label, pass, sel) {
  await page.evaluate(() => document.fonts.ready)
  const t = await page.evaluate(FACE_TEST, { sel, first: STACK.first })
  const named = await platformFace(page, sel)
  const said = t === null ? 'no element to read' : `${named ?? (t.drawn ? STACK.first : 'not ' + STACK.first)} by ${named ? 'CDP' : 'width'}; ${STACK.first} ${t.drawn ? 'drawn' : 'not drawn'} by width, ${t.available ? 'available' : 'not available'}, fonts.check ${t.fontsCheck}`
  console.log(`MEASURE ${engine} ${label} face [${pass.id}] ${said}`)
  if (pass.id === 'first' && ASK_FIRST) {
    faceCheck(`${engine} ${label} drew ${STACK.first}, the face the run was asked for`, t !== null && t.drawn, said)
  } else if (pass.id === 'fallback') {
    faceCheck(`${engine} ${label} drew the fallback, not ${STACK.first}`, t !== null && !t.drawn, said)
  }
}
let facesChecked = 0
function faceCheck(name, ok, detail) {
  facesChecked++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`)
  if (!ok) failures.push(name)
}

/** Open the phone's full screen from the still, by keyboard. */
async function openFullScreen(page) {
  const opener = page.getByRole('button', { name: 'Open the tree' })
  await opener.scrollIntoViewIfNeeded()
  await opener.focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('.sr-ft-host.sr-map-fs-panel')
  await page.waitForSelector('[role="tree"] [role="treeitem"]')
  await page.waitForTimeout(300)
}

const STATE = () => {
  const a = document.activeElement
  const t = document.querySelector('[role="tree"]')
  const act = t?.getAttribute('aria-activedescendant')
  const box = document.querySelector('.sr-ft-box')
  return {
    expanded: !!document.querySelector('.sr-ft-host.sr-map-fs-panel'),
    attr: document.documentElement.hasAttribute('data-sr-fs-open'),
    navbar: (() => { const n = document.querySelector('.sr-navbar'); return n ? getComputedStyle(n).visibility : 'none' })(),
    focus: a && a !== document.body ? (a.getAttribute('aria-label') ?? a.textContent?.trim().slice(0, 30)) : 'body',
    exits: [...document.querySelectorAll('button')].filter(b => b.getAttribute('aria-label') === 'Exit fullscreen' && b.getClientRects().length > 0).length,
    zoom: document.querySelector('.sr-ft-zoomval')?.textContent ?? null,
    active: act ? document.getElementById(act)?.getAttribute('aria-label') : null,
    openBranches: document.querySelectorAll('[role="treeitem"][aria-expanded="true"]').length,
    scrollY: Math.round(window.scrollY),
    boxTop: Math.round(box?.scrollTop ?? -1),
    boxH: Math.round(box?.getBoundingClientRect().height ?? 0),
    winH: innerHeight,
    pageOver: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    docH: document.documentElement.scrollHeight,
    stillH: Math.round(document.querySelector('.sr-ft-boxwrap')?.getBoundingClientRect().height ?? 0),
  }
}

// Leg 1 ------------------------------------------------------------------------

/** Press `name` by keyboard until it reads aria-disabled, then once more. */
async function pressToLimit(page, toolbar, name) {
  const tool = toolbar.getByRole('button', { name, exact: true })
  await tool.focus()
  for (let i = 0; i < 80 && (await tool.getAttribute('aria-disabled')) !== 'true'; i++) {
    await page.keyboard.press('Enter')
    await settle(page)
  }
  const reached = (await tool.getAttribute('aria-disabled')) === 'true'
  const zoom = await page.evaluate(() => document.querySelector('.sr-ft-zoomval')?.textContent)
  await page.keyboard.press('Enter')
  await settle(page)
  const after = await page.evaluate(n => {
    const a = document.activeElement
    return {
      focusOn: a?.getAttribute('aria-label') === n && a.classList.contains('sr-ft-tool'),
      focus: a && a !== document.body ? a.getAttribute('aria-label') ?? a.tagName : 'body',
      native: [...document.querySelectorAll('.sr-ft-tool')].some(b => b.disabled && b.getAttribute('aria-label') === n),
      zoom: document.querySelector('.sr-ft-zoomval')?.textContent,
    }
  }, name)
  return { reached, ...after, zoomSame: after.zoom === zoom }
}

async function focusLeg(name, browser, base) {
  const script = MODE === 'broken' ? BREAK_FOCUS : ''
  // Desktop: the tools sit in the tab's toolbar.
  {
    const { ctx, page } = await open(browser, base, { width: 1280, height: 800 }, { script })
    await showView(page, 'Tree')
    await page.waitForSelector('[role="tree"] [role="treeitem"]')
    const bar = page.getByRole('toolbar', { name: 'View tools' })
    for (const tool of ['Zoom in', 'Zoom out', 'Fit the whole tree', 'Zoom in']) {
      const r = await pressToLimit(page, bar, tool)
      check(1, `${name} desktop ${tool} keeps focus at its limit`, r.reached && r.focusOn && !r.native && r.zoomSame,
        `reached ${r.reached}, focus ${r.focus}, native disabled ${r.native}, zoom ${r.zoom}`)
    }
    await ctx.close()
  }
  // Phone: the tools sit in the full screen's row.
  {
    const { ctx, page } = await open(browser, base, { width: 390, height: 844 }, { script })
    await showView(page, 'Tree')
    await openFullScreen(page)
    const bar = page.locator('.sr-ft-host.sr-map-fs-panel').getByRole('toolbar', { name: 'View tools' })
    for (const tool of ['Zoom in', 'Zoom out', 'Fit the whole tree', 'Zoom in']) {
      const r = await pressToLimit(page, bar, tool)
      check(1, `${name} phone full screen ${tool} keeps focus at its limit`, r.reached && r.focusOn && !r.native && r.zoomSame,
        `reached ${r.reached}, focus ${r.focus}, native disabled ${r.native}, zoom ${r.zoom}`)
    }
    await ctx.close()
  }
}

// Leg 2 ------------------------------------------------------------------------

const CAPTIONS = () => {
  const row = document.querySelector('.sr-ft-host.sr-map-fs-panel .sr-ft-tools')
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const cells = [...row.querySelectorAll('.sr-ft-tool')].filter(c => c.getClientRects().length > 0)
  const out = { rowRem: +(row.getBoundingClientRect().width / rem).toFixed(3), cells: cells.length, shown: 0, worstInk: 0, maxLines: 0, minW: 1e9, minH: 1e9 }
  const range = document.createRange()
  for (const c of cells) {
    const b = c.getBoundingClientRect()
    out.minW = Math.min(out.minW, +b.width.toFixed(2))
    out.minH = Math.min(out.minH, +b.height.toFixed(2))
    const cap = c.querySelector('.cap')
    if (!cap || getComputedStyle(cap).display === 'none') continue
    out.shown++
    range.selectNodeContents(cap)
    const rects = [...range.getClientRects()].filter(r => r.width > 0)
    out.maxLines = Math.max(out.maxLines, new Set(rects.map(r => Math.round(r.top))).size)
    for (const r of rects) out.worstInk = Math.max(out.worstInk, +(b.left - r.left).toFixed(2), +(r.right - b.right).toFixed(2))
  }
  return out
}

async function captionsLeg(name, browser, base, threshold, pass) {
  const { ctx, page } = await open(browser, base, { width: 390, height: 844 }, { css: (MODE === 'broken' ? BREAK_CAPTIONS : '') + pass.css })
  await showView(page, 'Tree')
  await openFullScreen(page)
  await assertFace(2, page, name, 'tools row', pass, '.sr-ft-host.sr-map-fs-panel .sr-ft-tools .sr-ft-tool')
  const rows = []
  for (const w of [320, 390]) {
    await page.setViewportSize({ width: w, height: 844 })
    for (const s of SCALES) {
      await setScale(page, s)
      await page.waitForTimeout(100)
      const c = await page.evaluate(CAPTIONS)
      const wantShown = c.rowRem >= threshold
      const ok = c.cells >= 6 && (wantShown ? c.shown === c.cells : c.shown === 0) && c.worstInk <= 0.5 && c.maxLines <= 1 && c.minW >= 44 && c.minH >= 44
      rows.push(`${w}px/${s * 100}%: row ${c.rowRem}rem, ${c.shown}/${c.cells} captions, ink ${c.worstInk}px, ${c.maxLines} line, cell ${c.minW}x${c.minH}`)
      check(2, `${name} [${pass.id}] tools row ${w}px ${s * 100}%`, ok,
        `row ${c.rowRem}rem (threshold ${threshold}rem), captions ${c.shown} of ${c.cells}, ink ${c.worstInk}px, lines ${c.maxLines}, smallest cell ${c.minW}x${c.minH}px`)
    }
  }
  console.log(`MEASURE ${name} [${pass.id}] tools row ${rows.join('; ')}`)
  await ctx.close()
}

// Leg 3 ------------------------------------------------------------------------

async function roundTripLeg(name, browser, base) {
  const css = MODE === 'broken' ? BREAK_EXIT : ''
  for (const s of SCALES) {
    const { ctx, page } = await open(browser, base, { width: 390, height: 844 }, { scale: s, css })
    await showView(page, 'Tree')
    await page.waitForSelector('.sr-ft-boxwrap[role="img"]')
    await settle(page)
    if (s === 1) await assertFace(3, page, name, 'still', FIRST, '#panel-family-tree .sr-ft-plane .sr-ft-nm')
    const s0 = await page.evaluate(STATE)
    const still = await page.evaluate(() => {
      const w = document.querySelector('.sr-ft-boxwrap[role="img"]')
      const box = document.querySelector('.sr-ft-box')
      return { named: !!w?.getAttribute('aria-label'), inert: !!box?.hasAttribute('inert'), tabStop: w?.hasAttribute('tabindex') ?? true,
        scroll: box ? box.scrollHeight > box.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(box).overflowY) : true }
    })
    check(3, `${name} phone ${s * 100}% the still is a named image, inert, no tab stop, no scroller`, still.named && still.inert && !still.tabStop && !still.scroll, JSON.stringify(still))
    // The page placed with the opener in view and room both ways, so a
    // restoration to the top or to the end is not mistaken for the offset.
    const place = await page.evaluate(() => {
      const o = [...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Open the tree' || b.textContent.trim() === 'Open the tree')
      const max = document.documentElement.scrollHeight - innerHeight
      const top = o.getBoundingClientRect().top + scrollY
      window.scrollTo(0, Math.max(41, Math.min(max - 41, top - innerHeight / 2)))
      return { max, top: Math.round(top) }
    })
    await settle(page)
    const y0 = await page.evaluate(() => Math.round(window.scrollY))
    check(3, `${name} phone ${s * 100}% the page is placed off both ends`, y0 > 40 && y0 < place.max - 40, `page at ${y0}px of ${place.max}px`)
    await openFullScreen(page)
    const s1 = await page.evaluate(STATE)
    check(3, `${name} phone ${s * 100}% open: bar hidden, one Exit, focus on it, box within the window`,
      s1.attr && s1.navbar === 'hidden' && s1.exits === 1 && s1.focus === 'Exit fullscreen' && s1.boxH <= s1.winH,
      `attr ${s1.attr}, bar ${s1.navbar}, exits ${s1.exits}, focus ${s1.focus}, box ${s1.boxH}px of ${s1.winH}px`)
    const bar = page.locator('.sr-ft-host.sr-map-fs-panel').getByRole('toolbar', { name: 'View tools' })
    await bar.getByRole('button', { name: 'Zoom out', exact: true }).click()
    await page.locator('[role="tree"]').focus()
    for (const k of ['ArrowDown', 'ArrowRight', 'ArrowDown']) await page.keyboard.press(k)
    await page.waitForTimeout(300)
    const before = await page.evaluate(STATE)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.sr-ft-host.sr-map-fs-panel', { state: 'detached' })
    await page.waitForTimeout(300)
    const s2 = await page.evaluate(STATE)
    check(3, `${name} phone ${s * 100}% Escape: focus on the opener, the page where it was`,
      s2.focus === 'Open the tree' && !s2.attr && Math.abs(s2.scrollY - y0) <= 1, `focus ${s2.focus}, attr ${s2.attr}, page ${s2.scrollY}px against ${y0}px`)
    await page.getByRole('button', { name: 'Open the tree' }).click()
    await page.waitForSelector('.sr-ft-host.sr-map-fs-panel')
    await page.waitForTimeout(500)
    const s3 = await page.evaluate(STATE)
    const same = before.zoom === s3.zoom && before.active === s3.active && before.openBranches === s3.openBranches && Math.abs(before.boxTop - s3.boxTop) <= 2
    check(3, `${name} phone ${s * 100}% reopen: zoom, selection, expansion and offset kept`, same,
      `zoom ${before.zoom} > ${s3.zoom}, active ${before.active} > ${s3.active}, open ${before.openBranches} > ${s3.openBranches}, top ${before.boxTop} > ${s3.boxTop}`)
    await page.getByRole('button', { name: 'Exit fullscreen' }).click({ timeout: 3000 }).catch(() => {})
    await page.waitForSelector('.sr-ft-host.sr-map-fs-panel', { state: 'detached', timeout: 3000 }).catch(() => {})
    await page.waitForTimeout(300)
    const s4 = await page.evaluate(STATE)
    check(3, `${name} phone ${s * 100}% Exit: focus on the opener, attribute gone, no page scroll sideways`,
      s4.focus === 'Open the tree' && !s4.attr && s4.pageOver <= 0, `focus ${s4.focus}, attr ${s4.attr}, page over ${s4.pageOver}px`)
    console.log(`MEASURE ${name} phone ${s * 100}% round trip page ${y0} > ${s2.scrollY}px (document ${s0.docH} > ${s2.docH}px, still ${s0.stillH} > ${s2.stillH}px), box ${s1.boxH}/${s1.winH}px, view ${before.zoom} ${before.openBranches} open`)
    await ctx.close()
  }
  const { ctx, page } = await open(browser, base, { width: 1280, height: 800 }, { css })
  await showView(page, 'Tree')
  await page.waitForSelector('[role="tree"] [role="treeitem"]')
  const toggle = page.getByRole('button', { name: 'Enter fullscreen' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('.sr-ft-host.sr-map-fs-panel')
  await page.waitForTimeout(300)
  const d1 = await page.evaluate(STATE)
  check(3, `${name} desktop toggle opens with focus on Exit`, d1.exits === 1 && d1.focus === 'Exit fullscreen', `exits ${d1.exits}, focus ${d1.focus}`)
  await page.keyboard.press('Escape')
  await page.waitForSelector('.sr-ft-host.sr-map-fs-panel', { state: 'detached' })
  await page.waitForTimeout(300)
  const d2 = await page.evaluate(STATE)
  check(3, `${name} desktop Escape returns focus to the toggle`, d2.focus === 'Enter fullscreen' && !d2.attr, `focus ${d2.focus}, attr ${d2.attr}`)
  await ctx.close()
}

// Leg 4 ------------------------------------------------------------------------

const TABLE = () => {
  const list = document.querySelector('.sr-ft-list')
  const lb = list.getBoundingClientRect()
  const ROWS = '.sr-ft-frow, .sr-ft-genus, .sr-ft-sp, .sr-ft-oband, .sr-ft-open-links, .sr-ft-reason'
  let worst = 0
  const range = document.createRange()
  const walker = document.createTreeWalker(list, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement
    if (!n.textContent.trim() || el.closest('.sr-only')) continue
    let clipped = false
    for (let e = el; e && e !== list; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.overflowX === 'hidden' && cs.textOverflow === 'ellipsis') { clipped = true; break }
    }
    if (clipped) continue
    const row = el.closest(ROWS)
    const boxes = [lb, ...(row ? [row.getBoundingClientRect()] : [])]
    range.selectNodeContents(n)
    for (const r of range.getClientRects()) {
      if (r.width === 0) continue
      for (const b of boxes) worst = Math.max(worst, b.left - r.left, r.right - b.right)
    }
  }
  const blocks = [...list.querySelectorAll('.sr-ft-fblock .sr-ft-open')].filter(b => !b.closest('.sr-ft-unplaced'))
  const linkFirst = blocks.every(b => b.firstElementChild?.classList.contains('sr-ft-open-links') && b.querySelectorAll('.sr-ft-open-links a').length === 1)
  const links = [...list.querySelectorAll('.sr-ft-open-links a')]
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const minLinkH = links.length ? Math.min(...links.map(a => a.getBoundingClientRect().height)) : 0
  return {
    worst: +worst.toFixed(2), pageOver: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    blocks: blocks.length, families: list.querySelectorAll('.sr-ft-frow:not(.sr-ft-frow--unplaced)').length, linkFirst,
    links: links.length, minLinkH: +minLinkH.toFixed(2), wantLinkH: Math.max(44, 2.75 * rem) - 0.5,
    unplacedLinks: list.querySelectorAll('.sr-ft-unplaced .sr-ft-open-links').length,
  }
}

async function tableLeg(name, browser, base, pass) {
  const { ctx, page } = await open(browser, base, { width: 390, height: 844 }, { css: (MODE === 'broken' ? BREAK_TABLE : '') + pass.css })
  await showView(page, 'Table')
  await page.locator('.sr-ft-toolbar').getByRole('button', { name: 'Expand all', exact: true }).click()
  await page.waitForFunction(() => {
    const fams = document.querySelectorAll('.sr-ft-list .sr-ft-frow').length
    return fams > 0 && document.querySelectorAll('.sr-ft-list .sr-ft-fblock .sr-ft-open').length >= fams
  }, null, { timeout: 60_000 })
  await assertFace(4, page, name, 'table', pass, '#panel-family-tree .sr-ft-list .sr-ft-genus b')
  const rows = []
  for (const w of [320, 390]) {
    await page.setViewportSize({ width: w, height: 844 })
    for (const s of SCALES) {
      await setScale(page, s)
      await page.waitForTimeout(100)
      const t = await page.evaluate(TABLE)
      rows.push(`${w}px/${s * 100}%: ink ${t.worst}px, page ${t.pageOver}px, link ${t.minLinkH}px`)
      check(4, `${name} [${pass.id}] table ${w}px ${s * 100}%`,
        t.worst <= 0.5 && t.pageOver <= 0 && t.linkFirst && t.links === t.blocks && t.blocks === t.families && t.unplacedLinks === 0 && t.minLinkH >= t.wantLinkH,
        `ink ${t.worst}px, page over ${t.pageOver}px, ${t.blocks} blocks of ${t.families} families, ${t.links} links first ${t.linkFirst}, Not placed ${t.unplacedLinks}, shortest link ${t.minLinkH}px against ${t.wantLinkH + 0.5}px`)
    }
  }
  console.log(`MEASURE ${name} [${pass.id}] table ${rows.join('; ')}`)
  await ctx.close()
}

// Leg 5 ------------------------------------------------------------------------

// The message, read from the copy module rather than typed here.
const FAMILY_DATA_ERROR = /export const FAMILY_DATA_ERROR = "([^"]+)"/.exec(readFileSync(join(ROOT, 'frontend/src/lib/familyTreeCopy.ts'), 'utf8'))?.[1]
if (!FAMILY_DATA_ERROR) throw new Error('the copy module carries no FAMILY_DATA_ERROR')
const ASSET_CHUNK = /\/assets\/ebird-families-[^/]+\.js$/

const FAILED = msg => {
  // The tab's own panel: other mounted tabs carry their own (empty) regions.
  const panel = document.getElementById('panel-family-tree')
  const region = panel?.querySelector('[role="alert"].sr-tab-load-alert') ?? null
  const frame = region?.closest('.sr-tab-load-alert-frame')
  const buttons = frame ? [...frame.querySelectorAll('button')].filter(b => b.getClientRects().length > 0).map(b => b.textContent.trim()) : []
  return {
    text: region?.textContent ?? null,
    verbatim: region?.textContent === msg,
    buttons,
    insideRegion: region ? region.querySelectorAll('button').length : -1,
    listed: panel ? panel.querySelectorAll('.sr-ft-list, .sr-ft-box, .sr-ft-unplaced, .sr-ft-glance').length : -1,
  }
}

async function assetLeg(name, browser, base) {
  for (const fault of ['abort', '500']) {
    let faulty = true
    let chunk = 0
    const routes = async ctx => {
      await ctx.route(url => ASSET_CHUNK.test(new URL(url).pathname), route => {
        chunk++
        if (!faulty) return route.continue()
        return fault === 'abort' ? route.abort() : route.fulfill({ status: 500, contentType: 'text/plain', body: 'server error' })
      })
    }
    const { ctx, page } = await open(browser, base, { width: 1280, height: 800 }, { routes, tab: false })
    let statusReads = 0
    page.on('request', r => { if (new URL(r.url()).pathname === '/settings/files') statusReads++ })
    const landing = await page.locator('[role="tab"][aria-selected="true"]').first().textContent()
    await openTab(page, { wait: false })
    await page.waitForFunction(m => document.getElementById('panel-family-tree')?.querySelector('[role="alert"].sr-tab-load-alert')?.textContent === m,
      FAMILY_DATA_ERROR, { timeout: 30_000 }).catch(() => {})
    await page.waitForTimeout(300)
    const f1 = await page.evaluate(FAILED, FAMILY_DATA_ERROR)
    check(5, `${name} chunk ${fault}: the message verbatim, one Reload, nothing listed`,
      f1.verbatim && f1.buttons.length === 1 && f1.buttons[0] === 'Reload' && f1.insideRegion === 0 && f1.listed === 0,
      `text "${f1.text}", actions [${f1.buttons.join(', ')}], ${f1.insideRegion} inside the region, ${f1.listed} listed`)
    check(5, `${name} chunk ${fault}: the chunk was requested once`, chunk === 1, `${chunk} requests`)
    const reads0 = statusReads
    // Hidden behind the tab the app opened on (already mounted), then shown again.
    await page.locator('[role="tab"]', { hasText: landing.trim() }).first().click()
    await page.waitForTimeout(300)
    await openTab(page, { wait: false })
    await page.waitForTimeout(800)
    const f2 = await page.evaluate(FAILED, FAMILY_DATA_ERROR)
    check(5, `${name} chunk ${fault}: hidden and shown, still one request, no files-status read, the alert unchanged`,
      chunk === 1 && statusReads === reads0 && f2.verbatim && f2.buttons.join() === 'Reload' && f2.listed === 0,
      `${chunk} chunk requests, files-status reads ${reads0} > ${statusReads}, text "${f2.text}"`)
    // The fault lifted (left in place under --expect-broken), and Reload pressed.
    if (MODE === 'fixed') faulty = false
    const before = chunk
    const reload = page.locator('#panel-family-tree .sr-tab-load-alert-frame').getByRole('button', { name: 'Reload', exact: true })
    if ((await reload.count()) === 0) {
      check(5, `${name} chunk ${fault}: after Reload the chunk is requested and the roster comes up`, false, 'no Reload control to press')
      await ctx.close()
      continue
    }
    await Promise.all([page.waitForEvent('load', { timeout: 30_000 }), reload.click()])
    const welcome = page.getByRole('dialog', { name: 'Welcome to SnowRaven' })
    if (await welcome.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)) await dismissWelcome(welcome)
    await openTab(page, { wait: false })
    const up = await page.waitForSelector('.sr-ft-glance', { timeout: 20_000 }).then(() => true, () => false)
    const tile = up ? await page.evaluate(() => document.querySelector('.sr-ft-tile-value')?.textContent) : null
    const f3 = await page.evaluate(FAILED, FAMILY_DATA_ERROR)
    check(5, `${name} chunk ${fault}: after Reload the chunk is requested and the roster comes up`,
      chunk > before && up && Number(tile?.replace(/,/g, '')) === SPECIES.length && f3.text === '',
      `${chunk - before} new chunk requests, tab up ${up}, species tile ${tile} of ${SPECIES.length}, alert "${f3.text}"`)
    console.log(`MEASURE ${name} chunk ${fault}: ${before} request before Reload, ${chunk - before} after; files-status reads ${reads0} at the alert, ${statusReads} at the end`)
    await ctx.close()
  }
}

// Leg 6 ------------------------------------------------------------------------

const HEADLINE = () => {
  const panel = document.getElementById('panel-family-tree')
  const glance = panel.querySelector('.sr-ft-glance')
  // The wrapper the rule queries; a build without it (1.0.76) is read by the
  // headline's own box, the same width (the card's inner width).
  const wrap = panel.querySelector('.sr-ft-glance-wrap') ?? glance
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const g = glance.getBoundingClientRect(), gcs = getComputedStyle(glance)
  const contentL = g.left + parseFloat(gcs.paddingLeft), contentR = g.right - parseFloat(gcs.paddingRight)
  const range = document.createRange()
  const textBoxes = el => {
    const out = []
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      if (!t.textContent.trim()) continue
      range.selectNodeContents(t)
      for (const r of range.getClientRects()) if (r.width > 0) out.push({ l: r.left, r: r.right, t: r.top, b: r.bottom })
    }
    return out
  }
  const tiles = [...glance.querySelectorAll('.sr-ft-tile')].map(tile => {
    const value = tile.querySelector('.sr-ft-tile-value'), label = tile.querySelector('dt'), den = tile.querySelector('.sr-ft-tile-den')
    const tb = tile.getBoundingClientRect()
    range.selectNodeContents(value)
    const vr = [...range.getClientRects()].filter(r => r.width > 0)
    const lcs = getComputedStyle(label)
    const lh = lcs.lineHeight === 'normal' ? parseFloat(lcs.fontSize) * 1.25 : parseFloat(lcs.lineHeight)
    range.selectNodeContents(label)
    const labelLines = new Set([...range.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top))).size
    return {
      l: tb.left, t: tb.top, valueRight: vr.length ? Math.max(...vr.map(r => r.right)) : null,
      texts: textBoxes(tile), labelLines, labelTall: label.getBoundingClientRect().height <= lh + 0.5,
      parts: [value?.textContent.trim(), label?.textContent.trim(), den?.children[0]?.textContent.trim(), den?.children[1]?.textContent.trim()],
    }
  })
  const threeUp = tiles.length === 3 && tiles.every(t => Math.abs(t.t - tiles[0].t) < 1) && tiles[1].l > tiles[0].l
  let gap = Infinity, cross = 0, past = 0
  if (threeUp) for (let i = 0; i < 2; i++) gap = Math.min(gap, tiles[i + 1].l - tiles[i].valueRight)
  for (let i = 0; i < tiles.length; i++) {
    for (const a of tiles[i].texts) {
      past = Math.max(past, contentL - a.l, a.r - contentR)
      for (let j = i + 1; j < tiles.length; j++) {
        for (const b of tiles[j].texts) {
          const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t, b.t)
          if (ox > 0.5 && oy > 0.5) cross = Math.max(cross, Math.min(ox, oy))
        }
      }
    }
  }
  return {
    wrapRem: +(wrap.getBoundingClientRect().width / rem).toFixed(3), threeUp, tiles: tiles.length,
    gap: gap === Infinity ? null : +gap.toFixed(2), cross: +cross.toFixed(2), past: +past.toFixed(2),
    labelsOneLine: tiles.every(t => t.labelLines === 1 && t.labelTall),
    partsPresent: tiles.every(t => t.parts.every(x => typeof x === 'string' && x.length > 0)),
    count: tiles[0]?.parts[0], pageOver: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }
}

const HEADLINE_WIDTHS = [320, 360, 390, 430, 640]
async function headlineLeg(name, browser, base, pass) {
  for (const [rosterName, csv] of [['five-digit', FIVE_CSV], ['demo', DEMO_CSV]]) {
    servedCsv = csv
    const { ctx, page } = await open(browser, base, { width: 390, height: 844 }, { css: (MODE === 'broken' ? BREAK_HEADLINE : '') + pass.css })
    servedCsv = CSV
    await assertFace(6, page, name, `headline (${rosterName})`, pass, '#panel-family-tree .sr-ft-tile-value')
    const rows = []
    for (const w of HEADLINE_WIDTHS) {
      await page.setViewportSize({ width: w, height: 844 })
      for (const s of SCALES) {
        await setScale(page, s)
        await page.waitForTimeout(80)
        const h = await page.evaluate(HEADLINE)
        const wantThree = h.wrapRem >= 16.5
        const approved = (w === 320 || w === 390) && s === 1
        const ok = h.tiles === 3 && h.threeUp === wantThree && (!h.threeUp || h.gap >= 6) && h.cross === 0 && h.past <= 0.5
          && h.labelsOneLine && h.partsPresent && h.pageOver <= 0 && (!approved || h.threeUp)
        rows.push(`${w}px/${s * 100}%: ${h.wrapRem}rem ${h.threeUp ? 'three-up' : 'one column'}${h.threeUp ? `, gap ${h.gap}px` : ''}${h.cross ? `, CROSS ${h.cross}px` : ''}`)
        check(6, `${name} [${pass.id}] headline ${rosterName} ${w}px ${s * 100}%`, ok,
          `count ${h.count}, wrapper ${h.wrapRem}rem, ${h.threeUp ? 'three-up' : 'one column'} (want ${wantThree ? 'three-up' : 'one column'}), count-to-next-tile ${h.gap}px, tile text crossing ${h.cross}px, past the content edge ${h.past}px, labels one line ${h.labelsOneLine}, parts present ${h.partsPresent}, page over ${h.pageOver}px`)
      }
    }
    console.log(`MEASURE ${name} [${pass.id}] headline ${rosterName} ${rows.join('; ')}`)
    await ctx.close()
  }
}

// Leg 7 ------------------------------------------------------------------------

/** The tree's box as a share of the full-screen panel (%), with a family
 *  selected, at 150% and 200% text. The floor comes from the Tester's round 5
 *  readings (family-rollups-and-tree D-75): the least was 28.9% at 320px and
 *  200% in Inter, against 19.9% on the build before Find's 4rem basis
 *  (be2c667a), when Find dropped under Exit and the toolbar grew. With the
 *  longest-named family selected here the least reads 28.5% (320px, 200%,
 *  Inter and SF alike), so 27% keeps 1.5 points of margin under it (D-77). */
const BOX_SHARE_FLOOR = 27
/** The roster's family whose readout is tallest: the longest common and
 *  scientific names together (Timaliidae, 54 characters, on every 8th
 *  species of the asset). */
const TALLEST_FAMILY = 'Tree-Babblers, Scimitar-Babblers, and Allies'

async function findLeg(name, browser, base, pass) {
  const { ctx, page } = await open(browser, base, { width: 390, height: 844 }, { css: (MODE === 'broken' ? BREAK_FIND : '') + pass.css })
  await showView(page, 'Tree')
  await openFullScreen(page)
  await assertFace(7, page, name, 'full-screen toolbar', pass, '#panel-family-tree .sr-ft-host.sr-map-fs-panel .sr-ft-fsbtn')
  // The family with the longest names on this roster selected through Find, so
  // the readout takes its tallest form (its height follows the name's lines).
  const find = page.locator('#panel-family-tree .sr-ft-host.sr-map-fs-panel .sr-ft-find [role="combobox"]')
  await find.fill(TALLEST_FAMILY)
  await page.waitForSelector('#panel-family-tree .sr-ft-host.sr-map-fs-panel [role="option"]', { timeout: 10_000 })
  await find.press('Enter')
  await page.waitForTimeout(400)
  const selected = await page.evaluate(() => {
    const t = document.querySelector('#panel-family-tree .sr-ft-host.sr-map-fs-panel [role="tree"]')
    const a = t.getAttribute('aria-activedescendant')
    return a ? document.getElementById(a)?.getAttribute('aria-label') ?? null : null
  })
  const rows = []
  for (const w of [320, 390]) {
    await page.setViewportSize({ width: w, height: 844 })
    for (const s of SCALES) {
      await setScale(page, s)
      await page.waitForTimeout(100)
      const f = await page.evaluate(() => {
        const host = document.querySelector('#panel-family-tree .sr-ft-host.sr-map-fs-panel')
        const exit = host.querySelector('.sr-ft-fsbtn').getBoundingClientRect()
        const find = host.querySelector('.sr-ft-find').getBoundingClientRect()
        const box = host.querySelector('.sr-ft-box').getBoundingClientRect()
        const mid = find.top + find.height / 2
        return {
          sameRow: mid > exit.top && mid < exit.bottom, beside: find.left >= exit.right - 0.5,
          findW: +find.width.toFixed(1), boxShare: +(box.height / host.getBoundingClientRect().height * 100).toFixed(1),
        }
      })
      rows.push(`${w}px/${s * 100}%: Find ${f.sameRow && f.beside ? 'beside' : 'BELOW'} Exit, ${f.findW}px, box ${f.boxShare}% of the panel`)
      check(7, `${name} [${pass.id}] Find beside Exit ${w}px ${s * 100}%`, f.sameRow && f.beside,
        `same row ${f.sameRow}, right of Exit ${f.beside}, Find ${f.findW}px wide, the tree's box ${f.boxShare}% of the panel`)
      if (s >= 1.5) {
        check(7, `${name} [${pass.id}] the tree's box holds ${BOX_SHARE_FLOOR}% of the panel, a family selected, ${w}px ${s * 100}%`,
          selected !== null && selected.startsWith(`Family, ${TALLEST_FAMILY}`) && f.boxShare >= BOX_SHARE_FLOOR,
          `selected ${selected ?? 'nothing'}, the tree's box ${f.boxShare}% of the panel (floor ${BOX_SHARE_FLOOR}%)`)
      }
    }
  }
  console.log(`MEASURE ${name} [${pass.id}] full-screen toolbar, ${selected ?? 'nothing'} selected: ${rows.join('; ')}`)
  await ctx.close()
}

// Leg 8 ------------------------------------------------------------------------

async function stillLeg(name, browser, base, pass) {
  const rows = []
  for (const w of [320, 390]) {
    const { ctx, page } = await open(browser, base, { width: w, height: 844 }, { css: (MODE === 'broken' ? BREAK_STILL : '') + pass.css })
    await showView(page, 'Tree')
    await page.waitForSelector('#panel-family-tree .sr-ft-boxwrap.is-still')
    if (w === 320) await assertFace(8, page, name, 'still', pass, '#panel-family-tree .sr-ft-plane .sr-ft-nm')
    for (const s of SCALES) {
      await setScale(page, s)
      await page.waitForTimeout(250)
      const r = await page.evaluate(() => {
        const wrap = document.querySelector('#panel-family-tree .sr-ft-boxwrap.is-still')
        const box = wrap.querySelector('.sr-ft-box'), plane = wrap.querySelector('.sr-ft-plane')
        const b = box.getBoundingClientRect()
        const range = document.createRange()
        let cut = 0, worst = 0, figures = 0
        for (const ct of wrap.querySelectorAll('.sr-ft-ct')) {
          const er = ct.getBoundingClientRect()
          if (er.width === 0 || er.bottom <= b.top || er.top >= b.bottom) continue
          figures++
          range.selectNodeContents(ct)
          for (const t of range.getClientRects()) {
            if (t.width === 0) continue
            const o = Math.max(b.left - t.left, t.right - b.right)
            if (o > 0.5) { cut++; worst = Math.max(worst, o) }
          }
        }
        return { planeW: +plane.getBoundingClientRect().width.toFixed(2), boxW: +b.width.toFixed(2), figures, cut, worst: +worst.toFixed(2) }
      })
      rows.push(`${w}px/${s * 100}%: plane ${r.planeW} of ${r.boxW}px, ${r.figures} figures, ${r.cut} cut`)
      check(8, `${name} [${pass.id}] still figures whole ${w}px ${s * 100}%`, r.planeW <= r.boxW + 0.5 && r.figures > 0 && r.cut === 0,
        `plane ${r.planeW}px in a ${r.boxW}px box, ${r.figures} figures drawn, ${r.cut} past the box (worst ${r.worst}px)`)
    }
    await ctx.close()
  }
  console.log(`MEASURE ${name} [${pass.id}] still ${rows.join('; ')}`)
}

// Legs 9 and 10 ------------------------------------------------------------------

/** Names broken between two letters, each with its word measured alone in the
 *  element's own font against the content width of its row. */
const BREAKS = () => {
  const list = document.querySelector('#panel-family-tree .sr-ft-list')
  const sels = '.sr-ft-sp .sr-birdname-link, .sr-ft-sp .sr-birdname-text, .sr-ft-sp .sr-birdname-sci, .sr-ft-fname .n, .sr-ft-fname .s, .sr-ft-genus b, .sr-ft-genus .alt, .sr-ft-oband h3'
  const range = document.createRange()
  const probe = document.createElement('span')
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0'
  document.body.appendChild(probe)
  const measure = (el, word) => {
    const cs = getComputedStyle(el)
    probe.style.font = cs.font
    probe.style.letterSpacing = cs.letterSpacing
    probe.style.textTransform = cs.textTransform
    probe.textContent = word
    return probe.getBoundingClientRect().width
  }
  const breaks = [], wideWords = new Set()
  for (const el of list.querySelectorAll(sels)) {
    if (el.getClientRects().length === 0) continue
    const row = el.closest('.sr-ft-sp, .sr-ft-frow, .sr-ft-genus, .sr-ft-oband')
    const rcs = getComputedStyle(row), rr = row.getBoundingClientRect()
    const rowW = rr.width - parseFloat(rcs.paddingLeft) - parseFloat(rcs.paddingRight)
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let t = tw.nextNode(); t; t = tw.nextNode()) {
      const s = t.textContent
      // A node drawn on one line, no wider than its row, holds no break and no
      // word wider than the row, so only the others are read letter by letter.
      range.selectNodeContents(t)
      const lines = [...range.getClientRects()].filter(x => x.height > 0)
      if (lines.length === 0) continue
      const oneLine = lines.every(x => Math.abs(x.top - lines[0].top) < x.height * 0.5)
      if (oneLine && Math.max(...lines.map(x => x.right)) - Math.min(...lines.map(x => x.left)) <= rowW + 0.01) continue
      // Measured in the text node's own font (a second name sits in a smaller
      // child), and wider by any amount: a word 0.4px wider than its row is
      // broken by the engine, as it must be (Inter's Catamblyrhynchus at 320px
      // and 200%).
      const own = t.parentElement
      for (const word of s.split(/[\s\-/]+/)) if (word && measure(own, word) > rowW + 0.01) wideWords.add(word)
      let prevTop = null
      for (let i = 0; i < s.length; i++) {
        range.setStart(t, i)
        range.setEnd(t, i + 1)
        const r = [...range.getClientRects()].find(x => x.height > 0)
        if (!r) continue
        if (prevTop !== null && r.top > prevTop + r.height * 0.5 && !/[\s\-/]/.test(s[i - 1]) && !/\s/.test(s[i])) {
          const word = (s.slice(0, i).match(/[^\s\-/]+$/)?.[0] ?? '') + (s.slice(i).match(/^[^\s\-/]+/)?.[0] ?? '')
          breaks.push({ word, wider: measure(own, word) > rowW + 0.01 })
        }
        prevTop = r.top
      }
    }
  }
  probe.remove()
  return { breaks, wideWords: [...wideWords] }
}

/** The species rows' parts: overlaps, parts outside the row, missing or
 *  unnamed marks, and the narrow form's state against the list's width. */
const ROWS = () => {
  const list = document.querySelector('#panel-family-tree .sr-ft-list')
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const range = document.createRange()
  let overlaps = 0, outside = 0, unnamed = 0, small = 0, rows = 0
  const boxesOf = el => {
    if (!el) return []
    range.selectNodeContents(el)
    return [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0)
  }
  for (const row of list.querySelectorAll('.sr-ft-sp')) {
    if (row.getClientRects().length === 0) continue
    rows++
    const rr = row.getBoundingClientRect()
    const media = row.querySelector('.sr-lfl-media')
    const marks = [...row.querySelectorAll('a')]
    if (!media || !media.getAttribute('aria-label') || marks.length !== 2 || marks.some(a => !a.getAttribute('aria-label'))) unnamed++
    // A mark's target is its anchor (5px of padding round a 14px slot, so two
    // targets meet by design); what is drawn, and must not overlap, is the slot.
    for (const a of marks) { const b = a.getBoundingClientRect(); if (b.width < 24 - 0.5 || b.height < 24 - 0.5) small++ }
    const slots = marks.map(a => (a.querySelector('.sr-favicon-slot') ?? a).getBoundingClientRect())
    const groups = [
      boxesOf(row.querySelector('.sr-birdname-link, .sr-birdname-text')),
      boxesOf(row.querySelector('.sr-birdname-sci')),
      ...slots.map(r => [r]),
      media ? [media.getBoundingClientRect()] : [],
    ]
    const parts = groups.flat()
    for (const p of parts) if (p.left < rr.left - 0.5 || p.right > rr.right + 0.5 || p.top < rr.top - 0.5 || p.bottom > rr.bottom + 0.5) outside++
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
      for (const a of groups[i]) for (const b of groups[j]) {
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) overlaps++
      }
    }
  }
  const first = list.querySelector('.sr-ft-sp .sr-birdname')
  const frow = list.querySelector('.sr-ft-frow')
  return {
    rows, overlaps, outside, unnamed, small,
    listRem: +(list.getBoundingClientRect().width / rem).toFixed(3),
    narrowSpecies: first ? getComputedStyle(first).display === 'contents' : null,
    narrowFamily: frow ? getComputedStyle(frow).display === 'flex' : null,
    pageOver: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }
}

/** Open the table in a Names state with media and codes served: every family
 *  open, or (leg 10, which reads family rows only) every family closed. */
async function openTable(browser, base, css, names, viewport, { expand = true } = {}) {
  const { ctx, page } = await open(browser, base, viewport, { css })
  await showView(page, 'Table')
  await page.locator('#panel-family-tree .sr-ft-namesseg').getByRole('button', { name: names, exact: true }).click()
  if (!expand) {
    await page.waitForSelector('#panel-family-tree .sr-ft-tab[data-media="on"] .sr-ft-list .sr-ft-frow', { timeout: 60_000 })
    return { ctx, page }
  }
  await page.locator('#panel-family-tree .sr-ft-toolbar').getByRole('button', { name: 'Expand all', exact: true }).click()
  await page.waitForFunction(() => {
    const l = document.querySelector('#panel-family-tree .sr-ft-list')
    const f = l.querySelectorAll('.sr-ft-frow').length
    return f > 0 && l.querySelectorAll('.sr-ft-fblock .sr-ft-open').length >= f
  }, null, { timeout: 60_000 })
  await page.waitForSelector('#panel-family-tree .sr-ft-list .sr-lfl-media', { timeout: 30_000 })
  await page.waitForFunction(() => document.querySelectorAll('#panel-family-tree .sr-ft-sp a').length > 0, null, { timeout: 30_000 })
  return { ctx, page }
}

/** The long words' roster: a laughingthrush, a scythebill, Green-capped
 *  Tanager, Crowned Slaty Flycatcher, a boatbill and a flamingo, with a media
 *  export built on the demo export's own row form. */
const LONG_NAMES = ['Chestnut-crowned Laughingthrush', 'Red-billed Scythebill', 'Green-capped Tanager', 'Crowned Slaty Flycatcher', 'Yellow-breasted Boatbill', 'Greater Flamingo']
const LONG = FIVE_DIGIT.filter(([cn]) => LONG_NAMES.includes(cn))
const LONG_CSV = [HEADER, ...LONG.map(([cn, sci], i) => [
  `S9${String(900000000 + i).padStart(9, '0')}`, cn, sci, String(i), '1', 'US-NY', 'Kings', 'L100001', 'Prospect Park', '40.66', '-73.97',
  '2024-01-03', '07:15 AM', 'Traveling', '60', '1', '1.2', '', '1', '', '', '', '',
].map(q).join(','))].join('\n') + '\n'
const ML_LINES = DEMO_ML.split('\n')
const ML_TEMPLATE_REST = ML_LINES[1].split(',').slice(4).join(',')
const LONG_ML = [ML_LINES[0], ...LONG.map(([cn, sci], i) =>
  [String(613000000 + i), 'Photo', q(cn), q(sci), ML_TEMPLATE_REST.replace('S9000000000', `S9${String(900000000 + i).padStart(9, '0')}`)].join(','))].join('\n') + '\n'

const NAMES_STATES = ['Common', 'Both', 'Scientific']
const NARROW_WIDTHS = [320, 360, 390, 430]
async function narrowLeg(name, browser, base, pass) {
  servedCodes = true
  try {
    servedMl = DEMO_ML
    servedCsv = DEMO_CSV
    for (const names of NAMES_STATES) {
      const { ctx, page } = await openTable(browser, base, (MODE === 'broken' ? BREAK_NARROW : '') + pass.css, names, { width: 390, height: 844 })
      if (names === 'Both') await assertFace(9, page, name, 'narrow rows', pass, '#panel-family-tree .sr-ft-sp .sr-birdname-link')
      const rows = []
      for (const w of NARROW_WIDTHS) {
        await page.setViewportSize({ width: w, height: 844 })
        for (const s of SCALES) {
          await setScale(page, s)
          await page.waitForTimeout(80)
          const b = await page.evaluate(BREAKS)
          const r = await page.evaluate(ROWS)
          const inside = b.breaks.filter(x => !x.wider)
          const wantNarrow = r.listRem < 15
          const ok = inside.length === 0 && r.rows > 0 && r.overlaps === 0 && r.outside === 0 && r.unnamed === 0 && r.small === 0 && r.pageOver <= 0
            && r.narrowSpecies === wantNarrow && r.narrowFamily === wantNarrow
          rows.push(`${w}px/${s * 100}%: list ${r.listRem}rem ${r.narrowSpecies ? 'narrow' : 'wide'}, ${b.breaks.length} breaks (${inside.length} inside a word that fits)`)
          check(9, `${name} [${pass.id}] narrow rows ${names} ${w}px ${s * 100}%`, ok,
            `list ${r.listRem}rem, narrow form ${r.narrowSpecies}/${r.narrowFamily} (want ${wantNarrow}), ${inside.length} names broken inside a word that fits the row (${inside.slice(0, 3).map(x => x.word).join(', ')}), ${r.rows} rows, ${r.overlaps} overlaps, ${r.outside} parts outside their row, ${r.unnamed} rows missing a named mark, ${r.small} marks under 24px, page over ${r.pageOver}px`)
        }
      }
      console.log(`MEASURE ${name} [${pass.id}] narrow rows ${names}: ${rows.join('; ')}`)
      await ctx.close()
    }
    // The long words, at 320px and 200%.
    servedMl = LONG_ML
    servedCsv = LONG_CSV
    for (const names of NAMES_STATES) {
      const { ctx, page } = await openTable(browser, base, (MODE === 'broken' ? BREAK_NARROW : '') + pass.css, names, { width: 320, height: 844 })
      await setScale(page, 2)
      await page.waitForTimeout(150)
      const b = await page.evaluate(BREAKS)
      const broken = [...new Set(b.breaks.map(x => x.word))].sort()
      const wide = [...b.wideWords].sort()
      const ok = names === 'Scientific'
        ? broken.length === wide.length && broken.every((w, i) => w === wide[i]) && b.breaks.every(x => x.wider)
        : b.breaks.length === 0
      check(9, `${name} [${pass.id}] long words ${names} 320px 200%`, ok,
        `broken inside a word: [${broken.join(', ')}]; words wider than their row: [${wide.join(', ')}]`)
      console.log(`MEASURE ${name} [${pass.id}] long words ${names} 320px 200%: broken [${broken.join(', ')}], wider than the row [${wide.join(', ')}]`)
      await ctx.close()
    }
  } finally {
    servedMl = null
    servedCodes = false
    servedCsv = CSV
  }
}

// The two stretches measured pixel by pixel (D-80): the list is over 44em and
// at most 50em in windows of 815 to 903px (at 904 the side menu widens) and
// 971 to 1066px; each edge is read on both sides.
/** Leg 10's hovered-row checks per pass: two forms, collapsed and expanded,
 *  light and dark. */
const HOVER_CHECKS = 2 * 2 * 2
const TABLET_WIDTHS = [812, 814, 815, 820, 834, 860, 880, 903, 904, 940, 970, 971, 980, 1000, 1024, 1032, 1050, 1066, 1067, 1100]
async function familyNamesLeg(name, browser, base, pass) {
  servedCodes = true
  servedMl = DEMO_ML
  servedCsv = DEMO_CSV
  try {
    for (const names of NAMES_STATES) {
      const { ctx, page } = await openTable(browser, base, (MODE === 'broken' ? BREAK_FAMILY : '') + pass.css, names, { width: 1024, height: 800 }, { expand: false })
      if (names === 'Both') await assertFace(10, page, name, 'family names', pass, '#panel-family-tree .sr-ft-fname .n')
      const rows = []
      for (const w of TABLET_WIDTHS) {
        await page.setViewportSize({ width: w, height: 800 })
        await settle(page)
        await page.waitForTimeout(60)
        const b = await page.evaluate(BREAKS)
        const fam = b.breaks.filter(x => !x.wider)
        const r = await page.evaluate(() => {
          const l = document.querySelector('#panel-family-tree .sr-ft-list')
          const cols = document.querySelector('#panel-family-tree .sr-ft-cols')
          const media = document.querySelector('#panel-family-tree .sr-ft-tab')?.getAttribute('data-media')
          const names = [...l.querySelectorAll('.sr-ft-fname .n')].filter(n => n.getClientRects().length > 0).length
          return { em: +(l.getBoundingClientRect().width / 16).toFixed(2), form: cols && getComputedStyle(cols).display !== 'none' ? 'columns' : 'stacked', media, names }
        })
        rows.push(`${w}px: ${r.em}em ${r.form}, ${fam.length} breaks`)
        // Non-vacuity: the media export is loaded and the family names are drawn.
        check(10, `${name} [${pass.id}] family names whole ${names} ${w}px 100%`, fam.length === 0 && r.media === 'on' && r.names > 0,
          `list ${r.em}em (${r.form}), media ${r.media}, ${r.names} family names drawn, ${fam.length} broken inside a word that fits (${fam.slice(0, 3).map(x => x.word).join(', ')})`)
      }
      console.log(`MEASURE ${name} [${pass.id}] family names ${names} at 100%: ${rows.join('; ')}`)
      if (names === 'Both') await hoverContrast(name, page, pass)
      await ctx.close()
    }
  } finally {
    servedMl = null
    servedCodes = false
    servedCsv = CSV
  }
}

/** Every piece of text on a family row under a real pointer, against what is
 *  behind it (D-83, D-85, D-86): WCAG's contrast, 4.5:1 or more. */
const ROW_CONTRAST = (idx) => {
  const row = [...document.querySelectorAll('#panel-family-tree .sr-ft-list .sr-ft-frow')].filter(r => r.getClientRects().length > 0)[idx]
  const parse = c => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 } }
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const lum = c => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 })
  const behind = el => {
    const layers = []
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break } }
    return layers.reverse().reduce((acc, l) => over(l, acc), { r: 255, g: 255, b: 255, a: 1 })
  }
  const texts = []
  const tw = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
  for (let t = tw.nextNode(); t; t = tw.nextNode()) {
    const el = t.parentElement
    if (!t.textContent.trim() || el.closest('.sr-only') || el.getClientRects().length === 0) continue
    const bg = behind(el)
    const fg0 = parse(getComputedStyle(el).color)
    const fg = fg0.a < 1 ? over(fg0, bg) : fg0
    const a = lum(fg), b = lum(bg)
    texts.push({ text: t.textContent.trim().slice(0, 20), ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) })
  }
  return { hovered: row.matches(':hover'), expanded: row.getAttribute('aria-expanded') === 'true', second: !!row.querySelector('.sr-ft-fname .s'), texts }
}
async function hoverContrast(name, page, pass) {
  const theme0 = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  for (const [w, form] of [[1100, 'columns'], [1024, 'stacked']]) {
    await page.setViewportSize({ width: w, height: 800 })
    await settle(page)
    // The first row with a second name and, where one is drawn, a zero figure.
    const idx = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#panel-family-tree .sr-ft-list .sr-ft-frow')].filter(r => r.getClientRects().length > 0)
      const i = rows.findIndex(r => r.querySelector('.sr-ft-fname .s') && (r.querySelector('.sr-ft-mc.is-zero') || [...r.querySelectorAll('.sr-ft-mline b')].some(b => b.textContent.trim() === '0')))
      return i >= 0 ? i : Math.max(0, rows.findIndex(r => r.querySelector('.sr-ft-fname .s')))
    })
    const row = page.locator('#panel-family-tree .sr-ft-list .sr-ft-frow:visible').nth(idx)
    for (const state of ['collapsed', 'expanded']) {
      if (state === 'expanded') { await row.click(); await page.waitForTimeout(200) }
      await row.scrollIntoViewIfNeeded()
      for (const theme of ['light', 'dark']) {
        await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme)
        const box = await row.boundingBox()
        await page.mouse.move(box.x + Math.min(box.width - 4, 60), box.y + box.height / 2)
        await page.waitForTimeout(200)
        const r = await page.evaluate(ROW_CONTRAST, idx)
        const low = r.texts.filter(x => x.ratio < 4.5)
        const least = Math.min(...r.texts.map(x => x.ratio))
        check(10, `${name} [${pass.id}] hovered family row ${form} ${state} ${theme}`, r.hovered && r.second && r.expanded === (state === 'expanded') && r.texts.length > 2 && low.length === 0,
          `hovered ${r.hovered}, expanded ${r.expanded}, second name ${r.second}, ${r.texts.length} pieces of text, least ${least.toFixed(2)}:1, under 4.5:1: ${low.map(x => `${x.text} ${x.ratio.toFixed(2)}`).join(', ') || 'none'}`)
        await page.mouse.move(1, 1)
      }
    }
    await row.click()
  }
  await page.evaluate(t => (t === null ? document.documentElement.removeAttribute('data-theme') : document.documentElement.setAttribute('data-theme', t)), theme0)
}

// == Show the rest of the tree (family-tree-unseen-branches schema 6.7, 7 and
// 15.2's last row) ==============================================================
// Legs 11 to 16 run over a roster of a handful of species with the option on,
// which puts the whole classification in the table and the tree: the world-size
// table every birder who turns the option on gets. Each reads its strings and
// bounds from the source it checks, never retyped.

/** NFR-01's line: a control's longest frame gap, in ms (leg 11, QA-38). */
const FRAME_LINE_MS = 150
/** QA-46 (schema 6.5): at every step of a scroll sweep, the page's scroll height
 *  stays within this fraction of its height once every block has been laid out. */
const ESTIMATE_TOLERANCE = 0.05
const csvOf = list => [HEADER, ...list.map(([cn, sci], i) => [
  `S9${String(800000000 + i).padStart(9, '0')}`, cn, sci, String(i), '1', 'US-NY', 'Kings', 'L100001', 'Prospect Park', '40.66', '-73.97',
  '2024-01-03', '07:15 AM', 'Traveling', '60', '1', '1.2', '', '1', '', '', '', '',
].map(q).join(','))].join('\n') + '\n'
/** Six species, far apart in sequence: most of the classification is off the list. */
const HANDFUL = roster(2000)
const HANDFUL_CSV = csvOf(HANDFUL)
const HANDFUL_ML = [ML_LINES[0], ...HANDFUL.map(([cn, sci], i) =>
  [String(614000000 + i), 'Photo', q(cn), q(sci), ML_TEMPLATE_REST.replace('S9000000000', `S9${String(800000000 + i).padStart(9, '0')}`)].join(','))].join('\n') + '\n'
const COPY_SRC = readFileSync(join(ROOT, 'frontend/src/lib/familyTreeCopy.ts'), 'utf8')
const REST_LABEL = /export const REST_OF_TREE_LABEL = '([^']+)'/.exec(COPY_SRC)[1]
const OPEN_TREE = /export const OPEN_TREE_LABEL = '([^']+)'/.exec(COPY_SRC)[1]
const OFF_WORD = `N${/const PHRASE_TAIL = '([^']+)'/.exec(COPY_SRC)[1]}`
const STILL_SUFFIX = /\$\{offList \? '([^']+)' : ''\}/.exec(COPY_SRC)[1]
const LIMIT_TEXT = `Expand all needs ${/const needs = namesIos \? '[^']+' : '([^']+)'/.exec(COPY_SRC)[1]} while ${REST_LABEL} is on. Open one family at a time, or use Find.`
const MOUNTED_MAX = Number(/export const DIAGRAM_MOUNTED_MAX = (\d+)/.exec(readFileSync(join(ROOT, 'frontend/src/lib/familyTreeLayout.ts'), 'utf8'))[1])
/** The two favicon images the link marks load, read from the component. */
const FAVICONS = [...readFileSync(join(ROOT, 'frontend/src/components/SpeciesLinks.tsx'), 'utf8').matchAll(/faviconSrc="([^"]+)"/g)].map(m => m[1])
const FAVICONS_IN_PAGE = FAVICONS
/** The last species in taxonomic sequence, off the handful's list. */
const LAST_SPECIES = FIVE_DIGIT[FIVE_DIGIT.length - 1][0]
if (!REST_LABEL || !OFF_WORD || !STILL_SUFFIX || !(MOUNTED_MAX > 0) || FAVICONS.length !== 2 || HANDFUL.length < 4) throw new Error('a string or bound the option legs read from the source was not found')
const loadNow = () => loadavg().map(x => x.toFixed(2)).join(' ')

// The forced defects of --expect-broken, one per leg.
const BREAK_WORLD = '.sr-ft-open { content-visibility: visible !important; contain-intrinsic-block-size: none !important; }'
/** Leg 11's second defect, for its completion bound: the first removal of
 *  species rows after a two-second quiet holds the page for 5 s, a teardown
 *  that stalls as one run of D-85 did. Mounting is untouched. */
const BREAK_TEARDOWN = `new MutationObserver(l => {
  let gone = false
  for (const m of l) for (const n of m.removedNodes) if (n.nodeType === 1 && (n.matches('.sr-ft-sp') || n.querySelector('.sr-ft-sp'))) gone = true
  if (!gone || performance.now() - (window.__ftStall ?? -1e9) < 2000) return
  const t = performance.now(); while (performance.now() - t < 5000) { /* held */ }
  window.__ftStall = performance.now()
}).observe(document, { subtree: true, childList: true })`
const BREAK_NETWORK = `document.addEventListener('click', e => { if (e.target instanceof Element && e.target.closest('[role="switch"]')) fetch('/taxonomy/codes', { method: 'POST', headers: { 'content-type': 'application/json', 'X-SnowRaven-Request': '1' }, body: '{"species":[]}' }) }, true)`
const BREAK_LIMIT_CSS = '.sr-ft-limit { white-space: nowrap !important; color: var(--sr-border-subtle) !important; } .sr-ft-resttoggle { min-width: 26rem !important; }'
const BREAK_LIMIT_SCRIPT = `new MutationObserver(() => { for (const b of document.querySelectorAll('[aria-describedby]')) if (b.textContent === 'Expand all') b.removeAttribute('aria-describedby') }).observe(document.documentElement, { subtree: true, childList: true, attributes: true })`
const BREAK_LOOK = '.sr-ft-sp.is-off .sr-birdname-text, .sr-ft-node.is-off .sr-ft-nm { color: var(--sr-text) !important; } .sr-ft-edges .e-line-off, .sr-ft-edges .e-path-off { stroke-dasharray: none !important; } .sr-ft-offword { display: none !important; } .sr-ft-bundle.is-off { border-style: solid !important; }'
const BREAK_ESTIMATE = '.sr-ft-open { contain-intrinsic-block-size: auto 40px !important; }'
const BREAK_PLACE = `document.addEventListener('click', e => { if (e.target instanceof Element && e.target.closest('[role="switch"]')) setTimeout(() => { const b = document.querySelector('.sr-ft-box'); if (b) b.scrollTop += 240 }, 400) }, true)`
/** Leg 16's phone path, its own defect: a Find choice on the still is swallowed
 *  and full screen opened in its place, which is how 1.0.77 lost it (D-81). */
const BREAK_PHONE_REVEAL = `document.addEventListener('mousedown', e => {
  if (!(e.target instanceof Element) || !e.target.closest('#panel-family-tree [role="option"]')) return
  const open = [...document.querySelectorAll('#panel-family-tree button')].find(b => b.textContent.trim() === ${JSON.stringify(OPEN_TREE)})
  if (!open) return
  e.stopImmediatePropagation(); e.preventDefault(); open.click()
}, true)`
/** The capability predicate forced false (QA-37): the engine says it has no `content-visibility`. */
const NO_CONTAINMENT = `(() => { const s = CSS.supports.bind(CSS); CSS.supports = (a, b) => (String(a).trim().startsWith('content-visibility') ? false : (b === undefined ? s(a) : s(a, b))) })()`

/** A frame-gap recorder and a mutation count, installed once per page. */
const RECORDER = () => {
  if (window.__ftRec) return
  const s = window.__ftRec = { on: false, max: 0, last: 0, muts: 0, t0: 0, lastMut: 0 }
  // On the engine's own frames, so a gap reads how long the page was held
  // even with the slow-frame rehearsal on.
  const f = window.__srRealFrame || requestAnimationFrame
  const loop = t => { if (s.on && s.last > 0) s.max = Math.max(s.max, t - s.last); s.last = t; f(loop) }
  f(loop)
  // Only a count of mutation records, for the settle wait, and the time of the
  // last one, for the control's completion: counting the rows in each batch
  // ran inside the frames being timed and added to them (about 17 ms on the
  // median switch back to the table in WebKit, D-82).
  new MutationObserver(l => { s.muts += l.length; if (s.on) s.lastMut = performance.now() }).observe(document.body, { subtree: true, childList: true, attributes: true })
}
/** Settled: nothing in the table busy and no DOM change for 400 ms. */
async function quietTable(page) {
  await page.waitForFunction(() => !document.querySelector('.sr-ft-list [aria-busy="true"]'), null, { polling: 100, timeout: 600_000 })
  let last = -1
  for (;;) {
    const m = await page.evaluate(() => window.__ftRec.muts)
    if (m === last) return
    last = m
    await page.waitForTimeout(400)
  }
}
/** The longest frame gap from an action until the table has settled. */
async function gapOf(page, action) {
  return (await stepOf(page, action)).gap
}
/** The longest frame gap from an action until the table has settled, and the
 *  time from the action to the last DOM change it made (its completion). */
async function stepOf(page, action) {
  await quietTable(page)
  await page.evaluate(() => { const s = window.__ftRec; s.on = true; s.max = 0; s.last = 0; s.t0 = performance.now(); s.lastMut = s.t0 })
  await action()
  await quietTable(page)
  return page.evaluate(() => { const s = window.__ftRec; s.on = false; return { gap: Math.round(s.max * 10) / 10, done: Math.round(s.lastMut - s.t0) } })
}
/** The option leg's page: the handful roster, the table, the recorder, and the option on unless asked not to. */
async function openRest(browser, base, viewport, { scale = 1, css = '', script = '', ml = null, on = true, view = 'Table', theme = null, csv = HANDFUL_CSV, touch } = {}) {
  servedCsv = csv
  servedMl = ml
  servedCodes = true
  const opened = await open(browser, base, viewport, { scale, css, script, touch })
  const { page } = opened
  if (theme !== null) await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme)
  await showView(page, view === 'Tree' ? 'Table' : view)
  await page.evaluate(RECORDER)
  if (on) {
    await page.getByRole('switch', { name: REST_LABEL }).click()
    await quietTable(page)
  }
  if (view === 'Tree') await showView(page, 'Tree')
  return opened
}
const toolbarButton = (page, name) => page.locator('.sr-ft-toolbar').getByRole('button', { name, exact: true })
async function expandAllRows(page) {
  await toolbarButton(page, 'Expand all').click()
  await quietTable(page)
}

/** Contrast and color as drawn: each element's resolved text color against the
 *  first opaque background behind it. */
const DRAWN = ({ sel }) => {
  const rgb = c => (c.match(/[\d.]+/g) ?? []).map(Number)
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) return c } return [255, 255, 255] }
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  const probe = document.createElement('span'); probe.style.color = 'var(--sr-text-muted)'; document.querySelector('.sr-ft-tab').appendChild(probe)
  const muted = getComputedStyle(probe).color; probe.style.color = 'var(--sr-text)'; const text = getComputedStyle(probe).color; probe.remove()
  const els = [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length > 0)
  let worst = Infinity
  const colors = new Set(), weights = new Set()
  for (const e of els) {
    const cs = getComputedStyle(e)
    colors.add(cs.color); weights.add(cs.fontWeight)
    worst = Math.min(worst, ratio(rgb(cs.color), bgOf(e)))
  }
  return { n: els.length, worst: Math.round(worst * 100) / 100, colors: [...colors], weights: [...weights], muted, text, textVsMuted: Math.round(ratio(rgb(text), rgb(muted)) * 100) / 100 }
}

// Leg 11 -------------------------------------------------------------------------
// THE TABLE AT WORLD SIZE (schema 6.7, QA-38's real-engine half), at 1440 by
// 900 and 100% text, every face loaded first. Three kinds of check:
//  - STRUCTURAL, gated everywhere: each control completes and the table
//    settles (nothing busy, no DOM change for 400 ms) within its timeout. The
//    row plan's per-commit budgets are held by `familyTreeRows.test.ts` and
//    `FamilyTreeRollup.test.tsx`: a mutation batch is not a commit (D-78), and
//    counting the rows in each batch ran inside the frames being timed and
//    lengthened them (D-82), so the leg counts none.
//  - THE COMPLETION BOUND, gated locally only, like the line: each control's
//    completion (from the press to its last DOM change) at or under a share of
//    the same run's first Expand all (COMPLETION_SHARE). A teardown that
//    stalls for seconds (one run of D-85 read 5 to 22 s from the second sort
//    on) fails it here (D-91). It is a quotient of two wall-clock times whose
//    shares were read on this Mac only, so under CI or
//    SR_SKIP_LOCAL_ONLY_TIMING the shares are printed and not asserted
//    (D-93); there the settle wait's own timeout (600 s) is all that bounds a
//    control, and a 5 to 22 s teardown passes it. Its own defect:
//    BREAK_TEARDOWN.
//  - THE LINE, gated locally only: each control's longest frame gap at or under
//    FRAME_LINE_MS. GitHub's shared two-core runner does not read a frame gap
//    steadily, and a wall-clock row blocks GitHub only in a form that reads
//    steady there (testing.md, v1.0.75), so with `CI` true or
//    SR_SKIP_LOCAL_ONLY_TIMING set the gaps are printed and not asserted.
//    GitHub therefore does not time this leg; it is the only leg of the file
//    that reads a wall clock.
// The Names control is read NAMES_READINGS times, alternating, and gates
// locally on EVERY reading at or under the line (QA-38): WebKit's freeze of a
// second or more fell on one reading at a fixed place in the sequence, which a
// median cannot see (D-85, D-86). The switch to the tree, back to the table
// and Collapse all are read CYCLE_READINGS times each (a cycle of the three
// with an untimed Expand all between): the switch to the tree gates on every
// reading, since the PRD's limit does not cover it (QA-38 as amended); back
// to the table and Collapse all gate on the median of their readings at the
// line (D-82), and Collapse all on every reading at or under CEILING_MS, the
// ceiling QA-38 ratifies. Back to the table's readings past that ceiling are
// printed and not gated: a WebKit collection that can fall on its remount of
// every row is a known limit (D-90). Every reading, the count over the line
// and the count past the ceiling are printed, and nothing is read again.
// Broken: containment removed (QA-38's control leg) and the slowed teardown.
// Under the slow-frame rehearsal the app's own frame callbacks are held by
// the delay, so the time its work takes and the frames it holds measure the
// rehearsal, not the app: the line and the shares are printed with that
// reason and not asserted.
const LINE_GATES = process.env.CI !== 'true' && !process.env.SR_SKIP_LOCAL_ONLY_TIMING && SLOW_MS === 0
const LINE_WHY = SLOW_MS > 0 ? `the slow-frame rehearsal: the app's frame callbacks run ${SLOW_MS} ms late, so its timings measure the rehearsal` : 'CI or SR_SKIP_LOCAL_ONLY_TIMING'
const SRC_MODEL = readFileSync(join(ROOT, 'frontend/src/lib/familyTreeModel.ts'), 'utf8')
const SRC_ROWS = readFileSync(join(ROOT, 'frontend/src/lib/familyTreeRows.ts'), 'utf8')
const MOUNT_BUDGET = Number(/export const EXPAND_CHUNK_SPECIES = (\d+)/.exec(SRC_MODEL)[1])
const TEARDOWN_BUDGET = Number(/export const TEARDOWN_CHUNK_ROWS = (\d+)/.exec(SRC_ROWS)[1])
const WORLD_CONTROLS = ['option on', 'Expand all', 'Sort: Family name', 'Sort: Taxonomic', 'option off']
const NAMES_CYCLE = ['Scientific', 'Both', 'Common', 'Both', 'Scientific', 'Both']
const NAMES_READINGS = NAMES_CYCLE.length
const CYCLE = ['view: the tree', 'view: the table', 'Collapse all']
const CYCLE_READINGS = 6
/** QA-38's ceiling for the two controls its limit covers: three times the line. */
const CEILING_MS = 3 * FRAME_LINE_MS
const MEDIAN_GATED = ['view: the table', 'Collapse all']
/** The median-gated controls whose every reading also gates at CEILING_MS;
 *  back to the table's are printed (D-90's known limit). */
const CEILING_GATED = ['Collapse all']
/** A control's completion against the same run's first Expand all, at most,
 *  gated locally only (D-91, D-93). Read in WebKit over six runs: the switch back to the table mounts
 *  every row again (0.96 to 2.07 of it), a sort tears down and mounts them
 *  all (1.19 to 1.36), a Names change updates them all (0.73 to 0.87), and
 *  every other control does far less (the switch to the tree and Collapse all
 *  0.10 to 0.25, the option 0.01 to 0.04). A teardown held for 5 s exceeds
 *  its share at that Expand all's length of 4 to 6 s. */
const COMPLETION_SHARE = { mount: 3, sort: 2, names: 1.5, other: 0.5 }
const shareOf = label => (label === 'view: the table' ? COMPLETION_SHARE.mount : label.startsWith('Sort') ? COMPLETION_SHARE.sort : label.startsWith('Names') ? COMPLETION_SHARE.names : COMPLETION_SHARE.other)
const medianOf = gaps => { const s = [...gaps].sort((a, b) => a - b); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 }
async function worldLeg(name, browser, base) {
  const { ctx, page } = await openRest(browser, base, { width: 1440, height: 900 }, { css: MODE === 'broken' ? BREAK_WORLD : '', script: MODE === 'broken' ? BREAK_TEARDOWN : '', on: false })
  try {
    // Every face the page can draw is loaded before the first reading, so no
    // reading includes a face's first use (D-75).
    await page.evaluate(async () => {
      await Promise.all([100, 200, 300, 400, 500, 600, 700, 800, 900].flatMap(w => ['normal', 'italic'].map(st => document.fonts.load(`${st} ${w} 16px ${getComputedStyle(document.body).fontFamily}`))))
      await document.fonts.ready
    })
    const sw = page.getByRole('switch', { name: REST_LABEL })
    const act = {
      'option on': () => sw.click(), 'option off': () => sw.click(),
      'Expand all': () => toolbarButton(page, 'Expand all').click(),
      'Collapse all': () => toolbarButton(page, 'Collapse all').click(),
      'Sort: Family name': () => page.locator('select[id$="-sort"]').selectOption('name'),
      'Sort: Taxonomic': () => page.locator('select[id$="-sort"]').selectOption('taxonomic'),
      'view: the tree': () => page.locator('.sr-ft-viewseg').getByRole('button', { name: 'Tree', exact: true }).click(),
      'view: the table': () => page.locator('.sr-ft-viewseg').getByRole('button', { name: 'Table', exact: true }).click(),
    }
    const load0 = loadNow()
    const rows = []
    const done = []
    const one = async (label, action) => {
      const r = await stepOf(page, action).then(x => ({ ...x, settled: true }), e => ({ gap: NaN, done: NaN, settled: false, error: String(e).slice(0, 120) }))
      check(11, `${name} world table: ${label} completes and the table settles`, r.settled,
        r.settled ? `longest frame gap ${r.gap} ms, done in ${r.done} ms (the plan's per-commit budgets, ${MOUNT_BUDGET} rows mounted and ${TEARDOWN_BUDGET} removed, are held by the unit suites)` : r.error)
      done.push({ label, ms: r.done })
      return r
    }
    /** A control read several times: every reading gated (Names, D-86), every reading and the count over printed. */
    const gateEvery = (label, gaps, why) => {
      const over = gaps.filter(g => g > FRAME_LINE_MS).length
      rows.push(`${label} ${gaps.join(', ')} (longest ${Math.max(...gaps)}, ${over} of ${gaps.length} over)`)
      if (LINE_GATES) check(11, `${name} world table: ${label}, every one of ${gaps.length} readings under the line (${why}: ${over} of ${gaps.length} over)`, over === 0 && gaps.every(Number.isFinite), `longest ${Math.max(...gaps)} ms against ${FRAME_LINE_MS}; readings ${gaps.join(', ')}`)
    }
    /** A control read several times: its median gated at the line and every
     *  reading at the ceiling, every reading and the count over printed. */
    const gateMedian = (label, gaps, why) => {
      const median = Math.round(medianOf(gaps) * 100) / 100
      const over = gaps.filter(g => g > FRAME_LINE_MS).length
      const past = gaps.filter(g => !(g <= CEILING_MS)).length
      rows.push(`${label} ${gaps.join(', ')} (median ${median}, ${over} of ${gaps.length} over, ${past} past ${CEILING_MS})`)
      if (LINE_GATES) {
        check(11, `${name} world table: ${label}, the median of ${gaps.length} under the line (${why}: ${over} of ${gaps.length} over)`, median <= FRAME_LINE_MS, `median ${median} ms against ${FRAME_LINE_MS}; readings ${gaps.join(', ')}`)
        if (CEILING_GATED.includes(label)) check(11, `${name} world table: ${label}, every one of ${gaps.length} readings at or under ${CEILING_MS} ms (QA-38's ceiling: ${past} past it)`, past === 0, `longest ${Math.max(...gaps)} ms against ${CEILING_MS}; readings ${gaps.join(', ')}`)
      }
    }
    for (const c of WORLD_CONTROLS) {
      if (c === 'option off') {
        // The switch to the tree, back to the table and Collapse all, each read
        // CYCLE_READINGS times, every family open again between cycles.
        const gaps = Object.fromEntries(CYCLE.map(k => [k, []]))
        for (let i = 0; i < CYCLE_READINGS; i++) {
          for (const k of CYCLE) gaps[k].push((await one(k, act[k])).gap)
          if (i < CYCLE_READINGS - 1) { await act['Expand all'](); await quietTable(page) }
        }
        for (const k of CYCLE) {
          if (MEDIAN_GATED.includes(k)) gateMedian(k, gaps[k], 'D-82')
          else gateEvery(k, gaps[k], 'QA-38')
        }
      }
      const r = await one(c, act[c])
      rows.push(`${c} ${r.gap}`)
      if (LINE_GATES) check(11, `${name} world table: ${c} under the line`, r.gap <= FRAME_LINE_MS, `${r.gap} ms against ${FRAME_LINE_MS}`)
      if (c === 'Expand all') {
        // The Names readings, with every family open.
        const gaps = []
        for (const to of NAMES_CYCLE) gaps.push((await one(`Names: ${to}`, () => page.locator('.sr-ft-namesseg').getByRole('button', { name: to, exact: true }).click())).gap)
        gateEvery(`Names (${NAMES_CYCLE.join(', ')})`, gaps, 'D-86')
      }
    }
    // The completion bound, gated locally only (D-91, D-93), on every reading
    // but the first Expand all, the reference.
    const ref = done.find(d => d.label === 'Expand all')?.ms ?? NaN
    if (LINE_GATES) for (const d of done.filter(x => x !== done.find(y => y.label === 'Expand all'))) {
      const limit = shareOf(d.label) * ref
      check(11, `${name} world table: ${d.label} done within ${shareOf(d.label)} of the run's Expand all`, Number.isFinite(ref) && ref > 0 && d.ms <= limit,
        `${d.ms} ms against ${Math.round(limit)} (${shareOf(d.label)} of ${ref})`)
    }
    console.log(`MEASURE ${name} world table, longest frame gap (ms), load ${load0} to ${loadNow()}${LINE_GATES ? '' : `, the line printed and not asserted (${SLOW_MS > 0 ? LINE_WHY : `${LINE_WHY}: a frame gap does not read steady on a shared runner`})`}: ${rows.join('; ')}`)
    const share = d => (Number.isFinite(ref) && ref > 0 ? Math.round((d.ms / ref) * 100) / 100 : NaN)
    console.log(`MEASURE ${name} world table, done (ms from the press to the last DOM change, and its share of Expand all's ${ref})${LINE_GATES ? '' : `, the bound printed and not asserted (${SLOW_MS > 0 ? LINE_WHY : `${LINE_WHY}: its shares were read on this Mac only, D-93`})`}: ${done.map(d => `${d.label} ${d.ms} (${share(d)})`).join('; ')}`)
  } finally { await ctx.close() }
}

// Leg 12 -------------------------------------------------------------------------
// THE NETWORK, IN THE BROWSER (QA-32's browser half): every request the page
// makes is recorded; turning the option on or off, from arrival and with
// families open, makes exactly the option's one setting write and nothing else,
// opening an empty family and a Find reveal of an off-list species make none,
// and no `/taxonomy` request follows arrival. The images: every image the tab
// draws points at one of the two favicon addresses, and each moment with rows
// open draws some, so the check fails on a stray image and on none at all. It
// is held at the DOM, not the network, because the marks' favicons never
// reach the network layer in either engine here (each `img` reads complete
// with a natural width of 0 and no request event fires), so a count of image
// requests would hold nothing. Broken: a toggle also posts a codes batch (the
// image half is not reached by it).
async function networkLeg(name, browser, base) {
  const { ctx, page } = await openRest(browser, base, { width: 1440, height: 900 }, { script: MODE === 'broken' ? BREAK_NETWORK : '', on: false })
  try {
    const seen = []
    page.on('request', r => seen.push({ url: r.url(), method: r.method(), type: r.resourceType() }))
    await quietTable(page)
    const sw = page.getByRole('switch', { name: REST_LABEL })
    const rows = []
    const during = async (label, action, wantWrites, wantMarks) => {
      await quietTable(page)
      seen.length = 0
      await action()
      await quietTable(page)
      await page.waitForTimeout(300)
      const own = seen.filter(r => new URL(r.url).origin === base)
      const writes = own.filter(r => r.method !== 'GET' && new URL(r.url).pathname === '/settings/familyTreeOffList')
      const codes = own.filter(r => new URL(r.url).pathname.startsWith('/taxonomy'))
      const other = own.filter(r => !writes.includes(r) && r.type !== 'image')
      const requested = seen.filter(r => r.type === 'image').length
      const drawn = await page.evaluate(() => [...document.querySelectorAll('#panel-family-tree img')].map(i => i.getAttribute('src')))
      const stray = drawn.filter(u => !FAVICONS_IN_PAGE.includes(u))
      rows.push(`${label}: ${writes.length} write, ${other.length} other, ${drawn.length} images drawn, ${requested} image requests`)
      check(12, `${name} network: ${label}`, writes.length === wantWrites && codes.length === 0 && other.length === 0 && stray.length === 0 && (!wantMarks || drawn.length > 0),
        `${writes.length} option writes (want ${wantWrites}), ${codes.length} /taxonomy, ${other.length} other (${other.slice(0, 3).map(r => `${r.method} ${new URL(r.url).pathname}`).join(', ')}), ${drawn.length} images drawn (${wantMarks ? 'some wanted' : 'none needed'}), ${stray.length} not a favicon`)
    }
    await during('option on from arrival', () => sw.click(), 1, false)
    await during('option off from arrival', () => sw.click(), 1, false)
    await during('open a family', () => page.locator('.sr-ft-frow[data-ft-family]:not(.is-off)').first().click(), 0, true)
    await during('option on with a family open', () => sw.click(), 1, true)
    await during('open an empty family', () => page.locator('.sr-ft-frow.is-off').first().click(), 0, true)
    await during('a Find reveal of an off-list species', async () => {
      await page.getByRole('combobox', { name: 'Find a species, genus, family, or order' }).fill(LAST_SPECIES)
      await page.getByRole('listbox').getByRole('option').first().click()
    }, 0, true)
    await during('option off with families open', () => sw.click(), 1, true)
    console.log(`MEASURE ${name} network: ${rows.join('; ')}`)
  } finally { await ctx.close() }
}

// Leg 13 -------------------------------------------------------------------------
// THE WITHHELD EXPAND ALL AND THE SWITCH'S REFLOW (QA-37's real-engine half,
// QA-41's page half): the capability predicate forced false, the option on. At
// 320px and 1024px, 100% and 200% text, light and dark: the reason line is
// fully visible, its text at 4.5:1 or better as drawn, the page has no sideways
// scroll, and the switch sits inside the window, its label inside its own box,
// overlapping neither neighbour. Once: Expand all is focusable, aria-disabled,
// and a click, Enter and Space open nothing; its description is the reason line,
// read from Chromium's accessibility tree, and in WebKit (whose tree Playwright
// cannot reach) from the DOM it names. Once at 320px and 200% with the largest
// family open: no page scroll sideways, and every figure of an empty family row
// visible. Broken: the line held to one line and faint, the switch held wide,
// the description removed.
const LIMIT_CONFIGS = [[320, 1], [320, 2], [1024, 1], [1024, 2]]
const REFLOW = () => {
  const vw = document.documentElement.clientWidth
  const box = e => e.getBoundingClientRect()
  const ink = e => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()] }
  const lim = document.querySelector('.sr-ft-limit')
  const sw = document.querySelector('.sr-ft-resttoggle')
  const out = { pageOver: Math.round(document.documentElement.scrollWidth - vw), limit: null, switch: null }
  if (lim) {
    const b = box(lim)
    const over = Math.max(0, ...ink(lim).map(r => Math.max(b.left - r.left, r.right - b.right)), -b.left, b.right - vw)
    out.limit = { over: Math.round(over * 100) / 100, underToolbar: lim.previousElementSibling?.classList.contains('sr-ft-toolbar') === true }
  }
  if (sw) {
    const b = box(sw)
    const hit = n => { const o = document.querySelector(n); if (!o) return 0; const r = box(o); return Math.max(0, Math.min(b.right, r.right) - Math.max(b.left, r.left)) * Math.max(0, Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top)) }
    const over = Math.max(0, ...ink(sw).map(r => Math.max(b.left - r.left, r.right - b.right)), -b.left, b.right - vw)
    out.switch = { over: Math.round(over * 100) / 100, overlap: Math.round(hit('.sr-ft-namesseg') + hit('.sr-ft-viewseg')) }
  }
  return out
}
async function limitLeg(name, browser, base, pass) {
  const script = NO_CONTAINMENT + (MODE === 'broken' ? `;${BREAK_LIMIT_SCRIPT}` : '')
  const css = (MODE === 'broken' ? BREAK_LIMIT_CSS : '') + pass.css
  const rows = []
  for (const theme of ['light', 'dark']) {
    const { ctx, page } = await openRest(browser, base, { width: 320, height: 844 }, { script, css, theme })
    try {
      await assertFace(13, page, name, 'withheld Expand all', pass, '#panel-family-tree .sr-ft-limit')
      for (const [w, s] of LIMIT_CONFIGS) {
        await page.setViewportSize({ width: w, height: 844 })
        await setScale(page, s)
        await page.waitForTimeout(150)
        const r = await page.evaluate(REFLOW)
        const c = await page.evaluate(DRAWN, { sel: '#panel-family-tree .sr-ft-limit' })
        rows.push(`${theme} ${w}px/${s * 100}%: line ${r.limit?.over}px, switch ${r.switch?.over}px, overlap ${r.switch?.overlap}, page ${r.pageOver}px, contrast ${c.worst}`)
        check(13, `${name} [${pass.id}] withheld Expand all ${theme} ${w}px ${s * 100}%: the reason line`, r.limit !== null && r.limit.over <= 0.5 && r.limit.underToolbar && r.pageOver <= 0 && c.n === 1 && c.worst >= 4.5,
          `line ${r.limit === null ? 'absent' : `${r.limit.over}px out, under the toolbar ${r.limit.underToolbar}`}, page ${r.pageOver}px over, contrast ${c.worst}`)
        check(13, `${name} [${pass.id}] the switch ${theme} ${w}px ${s * 100}%`, r.switch !== null && r.switch.over <= 0.5 && r.switch.overlap === 0 && r.pageOver <= 0,
          `switch ${r.switch === null ? 'absent' : `${r.switch.over}px out, ${r.switch.overlap}px2 over a neighbour`}, page ${r.pageOver}px over`)
      }
      if (theme === 'light') {
        // The control itself, and its description.
        const btn = toolbarButton(page, 'Expand all')
        await btn.focus()
        // Playwright counts aria-disabled as not enabled, so the press is forced:
        // what is measured is that the tab does nothing with it.
        await btn.click({ force: true })
        await page.keyboard.press('Enter')
        await page.keyboard.press(' ')
        await page.waitForTimeout(300)
        const st = await page.evaluate(() => {
          const b = [...document.querySelectorAll('.sr-ft-toolbar button')].find(x => x.textContent === 'Expand all')
          const id = b?.getAttribute('aria-describedby')
          const d = id ? document.getElementById(id) : null
          return { disabled: b?.getAttribute('aria-disabled'), native: b?.disabled, focused: document.activeElement === b, open: document.querySelectorAll('.sr-ft-frow[aria-expanded="true"]').length, dom: d && d.getClientRects().length > 0 && !d.closest('[aria-hidden="true"]') ? d.textContent : null }
        })
        let ax = null
        if (name === 'chromium') {
          const cdp = await ctx.newCDPSession(page)
          const { nodes } = await cdp.send('Accessibility.getFullAXTree')
          const n = nodes.find(x => x.role?.value === 'button' && x.name?.value === 'Expand all' && !x.ignored)
          ax = n?.description?.value ?? null
        }
        const desc = name === 'chromium' ? ax : st.dom
        check(13, `${name} [${pass.id}] withheld Expand all: inert, focusable, described by its reason${name === 'chromium' ? ' (accessibility tree)' : ' (DOM; WebKit\'s tree is not reachable from Playwright)'}`,
          st.disabled === 'true' && st.native === false && st.focused && st.open === 0 && desc === LIMIT_TEXT,
          `aria-disabled ${st.disabled}, native disabled ${st.native}, focus kept ${st.focused}, ${st.open} families opened, description ${JSON.stringify(desc)}`)
        // QA-41's page half: the largest family open at 320px and 200%.
        await page.setViewportSize({ width: 320, height: 844 })
        await setScale(page, 2)
        const key = await page.evaluate(() => {
          let best = null, most = -1
          for (const b of document.querySelectorAll('.sr-ft-frow[data-ft-family]')) {
            const w = Number((/of ([\d,]+)/.exec(b.querySelector('.sr-ft-seen-figs')?.textContent ?? '') ?? [0, '0'])[1].replace(/,/g, ''))
            if (w > most) { most = w; best = b.getAttribute('data-ft-family') }
          }
          return best
        })
        await page.locator(`.sr-ft-frow[data-ft-family="${key}"]`).click()
        await quietTable(page)
        const t = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth
          const empty = document.querySelector('.sr-ft-frow.is-off')
          const figs = empty ? [...empty.querySelectorAll('.sr-ft-seen-figs, .sr-ft-seen-figs *')].filter(e => e.getClientRects().length > 0) : []
          const eb = empty?.getBoundingClientRect()
          const outside = figs.filter(f => { const r = f.getBoundingClientRect(); return r.left < eb.left - 0.5 || r.right > eb.right + 0.5 }).length
          return { pageOver: Math.round(document.documentElement.scrollWidth - vw), figs: figs.length, outside, label: empty?.getAttribute('aria-label') ?? '' }
        })
        check(13, `${name} [${pass.id}] 320px 200%, the largest family open: no sideways scroll, an empty family's figures visible and labeled`,
          t.pageOver <= 0 && t.figs > 0 && t.outside === 0 && t.label.includes(OFF_WORD.toLowerCase()),
          `page ${t.pageOver}px over, ${t.figs} figures, ${t.outside} outside their row, label ${JSON.stringify(t.label.slice(0, 90))}`)
        // QA-41: no name breaks inside a word that fits its row, with the option on.
        const br = await page.evaluate(BREAKS)
        const inside = br.breaks.filter(x => !x.wider)
        check(13, `${name} [${pass.id}] 320px 200%, the option on: no name breaks inside a word that fits`, inside.length === 0,
          `${inside.length} breaks inside a word that fits${inside.length ? `: ${JSON.stringify(inside.slice(0, 2)).slice(0, 160)}` : ''}`)
      }
    } finally { await ctx.close() }
  }
  console.log(`MEASURE ${name} [${pass.id}] withheld Expand all and the switch: ${rows.join('; ')}`)
}

// Leg 14 -------------------------------------------------------------------------
// THE SET-BACK LOOK AS DRAWN (QA-11's look and grayscale halves, QA-12), light
// and dark, in the table (a recorded family and an empty one open, a set-back
// name at rest and under a real pointer) and in the tree at arrival: a set-back
// name's color is the resolved `--sr-text-muted` and its weight regular; every
// set-back text reads 4.5:1 or better on what is behind it; with color taken
// away a set-back species is still told apart from an on-list one (its row says
// so in words, and the two names' luminance differs), and the tree's set-back
// branches are dashed where on-list ones are not. Broken: set-back names in the
// on-list color, the dashes and the words removed.
async function lookLeg(name, browser, base) {
  const css = MODE === 'broken' ? BREAK_LOOK : ''
  for (const theme of ['light', 'dark']) {
    const { ctx, page } = await openRest(browser, base, { width: 1440, height: 900 }, { css, theme })
    try {
      await page.locator('.sr-ft-frow[data-ft-family]:not(.is-off)').first().click()
      await page.locator('.sr-ft-frow.is-off').first().click()
      await quietTable(page)
      const names = await page.evaluate(DRAWN, { sel: '#panel-family-tree .sr-ft-sp.is-off .sr-birdname-text' })
      const texts = await page.evaluate(DRAWN, { sel: '#panel-family-tree :is(.sr-ft-sp.is-off .sr-birdname-text, .sr-ft-offword, .sr-ft-frow.is-off .sr-ft-fname .n, .sr-ft-genus.is-off b, .sr-ft-oband.is-off h3)' })
      const words = await page.evaluate(w => {
        const off = [...document.querySelectorAll('#panel-family-tree .sr-ft-sp.is-off')]
        const on = [...document.querySelectorAll('#panel-family-tree .sr-ft-sp:not(.is-off)')]
        return { off: off.length, offWith: off.filter(r => r.textContent.includes(w)).length, on: on.length, onWith: on.filter(r => r.textContent.includes(w)).length }
      }, OFF_WORD)
      check(14, `${name} set-back look, table, ${theme}`,
        names.n > 0 && names.colors.length === 1 && names.colors[0] === names.muted && names.weights.every(x => Number(x) <= 400) && texts.worst >= 4.5
          && words.off > 0 && words.offWith === words.off && words.on > 0 && words.onWith === 0 && names.textVsMuted >= 1.3,
        `${names.n} set-back names in ${names.colors.join(', ')} (muted ${names.muted}), weight ${names.weights.join('/')}, worst text ${texts.worst} over ${texts.n}, words on ${words.offWith} of ${words.off} set-back rows and ${words.onWith} of ${words.on} on-list, luminance on-list against set-back ${names.textVsMuted}`)
      // Under a real pointer.
      const target = page.locator('#panel-family-tree .sr-ft-frow.is-off').nth(1)
      await target.hover()
      await page.waitForTimeout(200)
      const hov = await page.evaluate(DRAWN, { sel: '#panel-family-tree .sr-ft-frow.is-off:hover :is(.sr-ft-fname .n, .sr-ft-fname .s, .sr-ft-seen-figs)' })
      await page.mouse.move(1, 1)
      check(14, `${name} set-back look, hovered family row, ${theme}`, hov.n > 0 && hov.worst >= 4.5, `${hov.n} texts, worst ${hov.worst}`)
      // The tree at arrival.
      await showView(page, 'Tree')
      await page.waitForTimeout(300)
      const tree = await page.evaluate(DRAWN, { sel: '#panel-family-tree .sr-ft-node.is-off .sr-ft-nm' })
      const dash = await page.evaluate(() => {
        const of = sel => [...document.querySelectorAll(sel)].filter(p => (p.getAttribute('d') ?? '') !== '').map(p => getComputedStyle(p).strokeDasharray)
        return { off: of('#panel-family-tree .sr-ft-edges .e-line-off, #panel-family-tree .sr-ft-edges .e-path-off'), on: of('#panel-family-tree .sr-ft-edges .e-line, #panel-family-tree .sr-ft-edges .e-path') }
      })
      check(14, `${name} set-back look, tree at arrival, ${theme}`,
        tree.n > 0 && tree.colors.every(c => c === tree.muted) && tree.worst >= 4.5 && dash.off.length > 0 && dash.off.every(d => d !== 'none' && d !== '') && dash.on.length > 0 && dash.on.every(d => d === 'none' || d === ''),
        `${tree.n} set-back labels in ${tree.colors.join(', ')}, worst ${tree.worst}; set-back edges ${[...new Set(dash.off)].join('/')}, on-list ${[...new Set(dash.on)].join('/')}`)
      // QA-12: an active set-back node and its lineage, against an active on-list node.
      const find = page.getByRole('combobox', { name: 'Find a species, genus, family, or order' })
      const activeLook = async n => {
        await find.fill(n)
        await page.getByRole('listbox').getByRole('option').first().click()
        await steadyActive(page)
        return page.evaluate(() => {
          const a = document.querySelector('#panel-family-tree .sr-ft-node.is-active')
          const chip = a?.matches('.sr-ft-node--s') ? a : a?.querySelector('.sr-ft-chip')
          const cs = chip ? getComputedStyle(chip) : null
          return { off: a?.classList.contains('is-off') ?? null, ring: cs?.boxShadow ?? null, fill: cs?.backgroundColor ?? null }
        })
      }
      const onActive = await activeLook(HANDFUL[2][0])
      const offActive = await activeLook(LAST_SPECIES)
      const act = await page.evaluate(DRAWN, { sel: '#panel-family-tree :is(.sr-ft-node.is-active .sr-ft-nm, .sr-ft-node.is-path .sr-ft-nm)' })
      check(14, `${name} set-back look, an active set-back node and its lineage, ${theme}`,
        offActive.off === true && onActive.off === false && offActive.ring !== null && offActive.ring !== 'none' && offActive.ring === onActive.ring && offActive.fill === onActive.fill && act.n > 1 && act.worst >= 4.5,
        `active set-back ring ${offActive.ring} fill ${offActive.fill}, on-list ${onActive.ring} ${onActive.fill}; ${act.n} active and lineage labels, worst ${act.worst}`)
      // QA-11's grayscale half in the tree's other states: at Fit, at full zoom, in the outline form, in the still.
      const states = [
        ['at Fit', async () => { await page.locator('.sr-ft-tools').getByRole('button', { name: 'Fit the whole tree', exact: true }).click({ force: true }) }],
        ['at full zoom', async () => { const z = page.locator('.sr-ft-tools').getByRole('button', { name: 'Zoom in', exact: true }); for (let i = 0; i < 14 && await z.isEnabled() && (await z.getAttribute('aria-disabled')) !== 'true'; i++) await z.click() }],
        ['in the outline form', async () => { await page.setViewportSize({ width: 700, height: 900 }) }],
        ['in the still', async () => { await page.setViewportSize({ width: 390, height: 844 }) }],
      ]
      for (const [label, go] of states) {
        await go()
        await page.waitForTimeout(500)
        const t = await page.evaluate(TOLD_APART)
        check(14, `${name} set-back look ${label}, ${theme}: told apart with color taken away`, t.ok,
          `labels ${t.onN} on-list and ${t.offN} set-back, luminance between them ${t.ratio}; counts ${t.onB} on-list and ${t.offB} set-back, ${t.dashedB} of those dashed; ${t.dashed} dashed set-back branches`)
      }
      await page.setViewportSize({ width: 1440, height: 900 })
    } finally { await ctx.close() }
  }
}
/** With color taken away: a set-back taxon of the tree is still told apart.
 *  A node label by its luminance against an on-list label (1.3:1 or more); a
 *  count the level of detail merged by its dashed edge, which on-list counts
 *  lack; and the dashed branches. */
const TOLD_APART = () => {
  const lum = c => { const [r, g, b] = (c.match(/[\d.]+/g) ?? []).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const vis = e => e.getClientRects().length > 0
  const q = sel => [...document.querySelectorAll(`#panel-family-tree ${sel}`)].filter(vis)
  const onN = q('.sr-ft-node:not(.is-off):not(.is-active):not(.is-path) .sr-ft-nm'), offN = q('.sr-ft-node.is-off:not(.is-active):not(.is-path) .sr-ft-nm')
  const onB = q('.sr-ft-bundle:not(.is-off)'), offB = q('.sr-ft-bundle.is-off')
  let ratio = null
  if (onN.length && offN.length) {
    const [x, y] = [lum(getComputedStyle(onN[0]).color), lum(getComputedStyle(offN[0]).color)].sort((p, r) => r - p)
    ratio = Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100
  }
  const dashedB = offB.filter(b => getComputedStyle(b).borderTopStyle === 'dashed').length
  const solidOnB = onB.filter(b => getComputedStyle(b).borderTopStyle !== 'dashed').length
  const dashed = [...document.querySelectorAll('#panel-family-tree .sr-ft-edges :is(.e-line-off, .e-path-off)')].filter(p => (p.getAttribute('d') ?? '') !== '' && getComputedStyle(p).strokeDasharray !== 'none').length
  const nodesOk = offN.length === 0 || (ratio !== null && ratio >= 1.3)
  const bundlesOk = dashedB === offB.length && solidOnB === onB.length
  return { ok: (offN.length + offB.length) > 0 && nodesOk && bundlesOk, onN: onN.length, offN: offN.length, onB: onB.length, offB: offB.length, ratio, dashedB, dashed }
}

// Leg 15 -------------------------------------------------------------------------
// THE ESTIMATED HEIGHT AND THE REVEAL (QA-46, schema 6.5): with every family
// open, a sweep from the top of the page to the bottom in steps (standing in
// for a scrollbar drag) sees the tab issue no scroll of its own, and the page's
// scroll height at every step within ESTIMATE_TOLERANCE of its height once
// every block is laid out, in each form the estimate serves: Names on Both
// (the fitted form), Common and Scientific, with media marks, and the narrow
// form at 320px and 200%. Then, on a fresh page with the lower blocks never
// drawn, a Find reveal of the last species in sequence ends with focus inside
// its row and the row in the window; the largest single shift while scrolling
// back up is recorded per engine. The same sweep with the option off issues no
// scroll. Broken: the estimate held to a constant.
const SPY = `(() => {
  window.__ftSpy = 0
  const wrap = (o, k) => { const f = o[k]; if (typeof f !== 'function') return; o[k] = function (...a) { if (!window.__ftSweeping) window.__ftSpy++; return f.apply(this, a) } }
  for (const k of ['scrollIntoView', 'scrollTo', 'scrollBy']) wrap(Element.prototype, k)
  for (const k of ['scrollTo', 'scrollBy', 'scroll']) wrap(window, k)
})()`
const SWEEP = async () => {
  const frame = () => new Promise(r => { const f = window.__srRealFrame || requestAnimationFrame; f(() => f(r)) })
  const se = document.scrollingElement
  window.__ftSweeping = true
  window.scrollTo(0, 0)
  window.__ftSweeping = false
  await frame()
  window.__ftSpy = 0
  const heights = []
  for (let i = 0; i <= 40; i++) {
    window.__ftSweeping = true
    window.scrollTo(0, (se.scrollHeight - innerHeight) * i / 40)
    window.__ftSweeping = false
    await frame()
    heights.push(se.scrollHeight)
  }
  const spy = window.__ftSpy
  const style = document.createElement('style')
  style.textContent = '.sr-ft-open { content-visibility: visible !important; }'
  document.head.appendChild(style)
  await frame()
  const full = se.scrollHeight
  style.remove()
  await frame()
  const dev = Math.max(...heights.map(h => Math.abs(h - full) / full))
  return { spy, full, dev: Math.round(dev * 10000) / 10000, first: heights[0] }
}
const ESTIMATE_FORMS = [
  { id: 'Both, wide', names: 'Both', ml: false, w: 1440, s: 1 },
  { id: 'Common, wide', names: 'Common', ml: false, w: 1440, s: 1 },
  { id: 'Scientific, wide', names: 'Scientific', ml: false, w: 1440, s: 1 },
  { id: 'Both, media marks', names: 'Both', ml: true, w: 1440, s: 1 },
  { id: 'Both, narrow (320px, 200%)', names: 'Both', ml: false, w: 320, s: 2 },
]
async function estimateLeg(name, browser, base) {
  const css = MODE === 'broken' ? BREAK_ESTIMATE : ''
  const rows = []
  for (const f of ESTIMATE_FORMS) {
    const { ctx, page } = await openRest(browser, base, { width: f.w, height: 900 }, { css, script: SPY, ml: f.ml ? HANDFUL_ML : null, scale: f.s })
    try {
      if (f.names !== 'Both') { await page.locator('.sr-ft-namesseg').getByRole('button', { name: f.names, exact: true }).click(); await quietTable(page) }
      await expandAllRows(page)
      const r = await page.evaluate(SWEEP)
      rows.push(`${f.id}: ${(r.dev * 100).toFixed(2)}% (${r.first} at the top against ${r.full} laid out), ${r.spy} tab scrolls`)
      check(15, `${name} estimated height, ${f.id}`, r.dev <= ESTIMATE_TOLERANCE && r.spy === 0, `${(r.dev * 100).toFixed(2)}% against ${ESTIMATE_TOLERANCE * 100}%, ${r.spy} scrolls the tab issued`)
    } finally { await ctx.close() }
  }
  // The option off: the same sweep, no scroll of the tab's own.
  {
    const { ctx, page } = await openRest(browser, base, { width: 1440, height: 900 }, { css, script: SPY, on: false })
    try {
      await expandAllRows(page)
      const r = await page.evaluate(SWEEP)
      check(15, `${name} option off: the sweep issues no scroll`, r.spy === 0, `${r.spy} scrolls`)
    } finally { await ctx.close() }
  }
  // The reveal of the last species from the top, then back up.
  {
    const { ctx, page } = await openRest(browser, base, { width: 1440, height: 900 }, { css, script: SPY })
    try {
      await expandAllRows(page)
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(200)
      await page.getByRole('combobox', { name: 'Find a species, genus, family, or order' }).fill(LAST_SPECIES)
      await page.getByRole('listbox').getByRole('option').first().click()
      await page.waitForFunction(n => {
        const row = document.activeElement?.closest('.sr-ft-sp')
        return row?.querySelector('.sr-birdname-text')?.textContent === n
      }, LAST_SPECIES, { timeout: 30_000 }).catch(() => null)
      await page.waitForTimeout(300)
      const at = await page.evaluate(n => {
        const row = document.activeElement?.closest('.sr-ft-sp')
        const r = row?.getBoundingClientRect()
        return { inRow: row?.querySelector('.sr-birdname-text')?.textContent === n, inView: r ? r.top >= 0 && r.bottom <= innerHeight : false, tag: document.activeElement?.tagName, rowTab: row?.hasAttribute('tabindex') ?? null }
      }, LAST_SPECIES)
      const shift = await page.evaluate(async () => {
        const frame = () => new Promise(r => { const f = window.__srRealFrame || requestAnimationFrame; f(() => f(r)) })
        let most = 0
        for (let i = 0; i < 20; i++) {
          const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2)
          if (!el) break
          const before = el.getBoundingClientRect().top
          window.__ftSweeping = true
          window.scrollBy(0, -600)
          window.__ftSweeping = false
          await frame()
          if (!el.isConnected) continue
          most = Math.max(most, Math.abs(el.getBoundingClientRect().top - (before + 600)))
        }
        return Math.round(most)
      })
      rows.push(`reveal of ${LAST_SPECIES}: focus in its row ${at.inRow}, in the window ${at.inView}; largest shift scrolling back up ${shift}px`)
      check(15, `${name} a Find reveal of the last species from the top`, at.inRow && at.inView && at.tag === 'A' && at.rowTab === false,
        `focus in its row ${at.inRow} on ${at.tag}, in the window ${at.inView}, row tabindex ${at.rowTab}`)
    } finally { await ctx.close() }
  }
  console.log(`MEASURE ${name} estimate (tolerance ${ESTIMATE_TOLERANCE * 100}%): ${rows.join('; ')}`)
}

// Leg 16 -------------------------------------------------------------------------
// THE TREE WITH THE OPTION (QA-39, QA-16, QA-17, QA-26): the mounted marks never
// exceed the layout's own clamp at arrival, after the tree's Expand all, across
// a zoom-and-scroll sweep and across the toggle both ways, at the handful and
// at every species; an on-list leaf made active keeps its offset in the box
// within one pixel across the toggle on and off; a Find reveal of an off-list
// species in the tree makes it the active node, in view; on the phone tier the
// still's name gains the copy module's suffix with the option on and not off;
// on the phone still a Find choice opens full screen with the result active,
// in view and focused, chosen with the tree's chunk held at the network and
// chosen after the still has drawn (QA-26, D-81). Broken: the box scrolled
// after each toggle; the phone path has its own, a choice on the still
// swallowed while full screen opens.
const MOUNTED = () => document.querySelectorAll('#panel-family-tree .sr-ft-box :is(.sr-ft-node, .sr-ft-bundle)').length
const ACTIVE = () => {
  // The live box: the still's own box is inert and drawn beside it on a phone.
  const box = [...document.querySelectorAll('#panel-family-tree .sr-ft-box')].find(b => !b.inert && b.getClientRects().length > 0)
  if (!box) return null
  const id = box.getAttribute('aria-activedescendant')
  const el = box.querySelector('.sr-ft-node.is-active') ?? (id ? document.getElementById(id) : null)
  if (!el) return null
  const b = box.getBoundingClientRect(), r = el.getBoundingClientRect()
  return { name: el.querySelector('.sr-ft-nm')?.textContent ?? el.textContent, top: Math.round((r.top - b.top) * 100) / 100, inBox: r.bottom > b.top && r.top < b.bottom }
}
async function treeLeg(name, browser, base) {
  const script = MODE === 'broken' ? BREAK_PLACE : ''
  const rows = []
  for (const [label, csv] of [['a handful', HANDFUL_CSV], ['every species', FIVE_CSV]]) {
    const { ctx, page } = await openRest(browser, base, { width: 1440, height: 900 }, { script, view: 'Tree', csv })
    try {
      rows.push(`${label}: ${await mountedSweep(name, label, page)}`)
      if (csv !== HANDFUL_CSV) continue
      const find = page.getByRole('combobox', { name: 'Find a species, genus, family, or order' })
      // QA-41's set comparison: every taxon the tree has mounted, with its
      // set-back state, is in the table with the same state.
      const treeSet = await page.evaluate(() => [...document.querySelectorAll('#panel-family-tree .sr-ft-box .sr-ft-node')].map(n => `${n.querySelector('.sr-ft-nm')?.textContent ?? ''}|${n.classList.contains('is-off')}`))
      await showView(page, 'Table')
      await expandAllRows(page)
      const tableSet = new Set(await page.evaluate(() => {
        const out = []
        for (const h of document.querySelectorAll('#panel-family-tree .sr-ft-oband h3')) out.push(`${h.childNodes[0]?.textContent ?? ''}|${h.closest('.sr-ft-oband').classList.contains('is-off')}`)
        for (const r of document.querySelectorAll('#panel-family-tree .sr-ft-frow[data-ft-family]')) out.push(`${r.querySelector('.sr-ft-fname .n')?.textContent ?? ''}|${r.classList.contains('is-off')}`)
        for (const g of document.querySelectorAll('#panel-family-tree .sr-ft-genus')) out.push(`${g.querySelector('b')?.textContent ?? ''}|${g.classList.contains('is-off')}`)
        for (const sp of document.querySelectorAll('#panel-family-tree .sr-ft-sp')) out.push(`${sp.querySelector('.sr-birdname-link, .sr-birdname-text')?.textContent ?? ''}|${sp.classList.contains('is-off')}`)
        return out
      }))
      const missing = treeSet.filter(k => !tableSet.has(k))
      check(16, `${name} every taxon the tree mounts is in the table with its set-back state`, treeSet.length > 20 && missing.length === 0,
        `${treeSet.length} mounted in the tree, ${missing.length} not in the table${missing.length ? ` (${missing.slice(0, 3).join(', ')})` : ''}`)
      await showView(page, 'Tree')
      // QA-26 in the tree: an off-list species found, made active and in view.
      await find.fill(LAST_SPECIES)
      await page.getByRole('listbox').getByRole('option').first().click()
      const a3 = await steadyActive(page)
      check(16, `${name} a Find reveal of an off-list species in the tree`, a3 !== null && a3.name.includes(LAST_SPECIES) && a3.inBox, `${a3?.name}, in the box ${a3?.inBox}`)
    } finally { await ctx.close() }
  }
  // QA-16: an on-list leaf made active keeps its offset in the box across the
  // toggle. On the default roster of every eighth species, so the tree is
  // taller than its box in both option states and the place is a scroll the
  // tab sets, not where a short tree happens to lie.
  {
    const { ctx, page } = await openRest(browser, base, { width: 1440, height: 900 }, { script, view: 'Tree', csv: CSV })
    try {
      const find = page.getByRole('combobox', { name: 'Find a species, genus, family, or order' })
      await find.fill(SPECIES[Math.floor(SPECIES.length / 2)][0])
      await page.getByRole('listbox').getByRole('option').first().click()
      const sw = page.getByRole('switch', { name: REST_LABEL })
      const a0 = await steadyActive(page)
      await sw.click()
      const a1 = await steadyActive(page)
      await sw.click()
      const a2 = await steadyActive(page)
      check(16, `${name} the tree keeps its place across the toggle, off then on`, a0 !== null && a0.inBox && a1?.name === a0.name && a2?.name === a0.name && Math.abs(a1.top - a0.top) <= 1 && Math.abs(a2.top - a0.top) <= 1,
        `${a0?.name} at ${a0?.top}px, then ${a1?.name} at ${a1?.top}px, then ${a2?.name} at ${a2?.top}px`)
    } finally { await ctx.close() }
  }
  // QA-16 case 2: with no active node, the node at the top of the box keeps
  // its offset across the toggle on and then off (the option off first, so
  // that node is in both trees).
  {
    const { ctx, page } = await openRest(browser, base, { width: 1440, height: 900 }, { script, view: 'Tree', csv: CSV, on: false })
    try {
      // The scroll is set once the tree has drawn its plane, and read once the
      // tree has taken it. Set on the box the tree first mounts, which has no
      // plane until its first measurement, it could not scroll, so on a slow
      // runner this case read the very top of the tree instead (run
      // 46500028358); set but not yet taken, it was written back (run
      // 46603844657; `setTreeScroll`).
      await drawnTree(page)
      const { want, set } = await setTreeScroll(page, 0.5)
      // Held across 900 ms, the pause this case gave the tree before, so a
      // place that moves late is still seen (the forced defect moves it 400 ms
      // after the switch).
      const held = await steadyRead(page, () => Math.round(document.querySelector('#panel-family-tree .sr-ft-box').scrollTop), undefined, 4)
      const top = await page.evaluate(TOP_NODE)
      const sw = page.getByRole('switch', { name: REST_LABEL })
      const placeAfter = async (on, n) => {
        await page.waitForFunction(on => (document.querySelector('#panel-family-tree .sr-ft-box .sr-ft-node.is-off') !== null) === on, on, { timeout: 10_000 }).catch(() => {})
        return steadyRead(page, TOP_OF, n, 4)
      }
      await sw.click()
      const t1 = top === null ? null : await placeAfter(true, top.name)
      await sw.click()
      const t2 = top === null ? null : await placeAfter(false, top.name)
      const noActive = await page.evaluate(() => !document.querySelector('#panel-family-tree .sr-ft-box')?.getAttribute('aria-activedescendant'))
      check(16, `${name} the tree keeps its place across the toggle on and off with no active node (case 2)`, set > 0 && want > 0 && held === want && top !== null && noActive && t1 !== null && t2 !== null && Math.abs(t1 - top.top) <= 1 && Math.abs(t2 - top.top) <= 1,
        `the box scrolled to ${want}px, taken ${set > 0 ? `on set ${set} of ${SCROLL_SETS}` : `on none of ${SCROLL_SETS} sets`}, and held ${held}px; ${top?.name} at ${top?.top}px, then ${t1}px, then ${t2}px; no active node ${noActive}`)
    } finally { await ctx.close() }
  }
  // QA-26's phone path (D-81), both ways a choice reaches a tree that cannot
  // show it yet: with the tree's chunk held at the network until after the
  // choice (the tab holds it until the tree mounts), option on and an
  // off-list species; and after the still has drawn (the tree holds it until
  // its box is re-measured at full-screen size), option off and an on-list
  // species, the case 1.0.77 dropped too.
  for (const [label, on, species, hold] of [
    ['option on, an off-list species, the tree\'s chunk held', true, LAST_SPECIES, true],
    ['option off, an on-list species, the still drawn', false, HANDFUL[2][0], false],
  ]) {
    const { ctx, page } = await openRest(browser, base, { width: 390, height: 844 }, { on, script: MODE === 'broken' ? BREAK_PHONE_REVEAL : '' })
    try {
      let release = () => {}
      let held = false
      if (hold) {
        const gate = new Promise(r => { release = r })
        await ctx.route(/\/assets\/FamilyTreeDiagram-[^/]+\.js$/, async r => { held = true; await gate; await r.continue() })
      }
      await showView(page, 'Tree')
      if (!hold) await page.waitForSelector('#panel-family-tree .sr-ft-boxwrap.is-still .sr-ft-node', { timeout: 30_000 })
      // Where the choice lands: the chunk's fallback (no tree yet) or the drawn still.
      const before = await page.evaluate(() => ({
        tree: document.querySelector('#panel-family-tree [role="tree"] .sr-ft-node') !== null,
        still: document.querySelector('#panel-family-tree .sr-ft-boxwrap.is-still') !== null,
      }))
      await page.getByRole('combobox', { name: 'Find a species, genus, family, or order' }).fill(species)
      await page.getByRole('listbox').getByRole('option').first().click()
      const full = await page.evaluate(() => document.querySelector('#panel-family-tree .sr-ft-host')?.classList.contains('sr-map-fs-panel') === true)
      release()
      const a = await steadyActive(page)
      const focused = await page.evaluate(() => { const e = document.activeElement; return e instanceof HTMLElement && e.classList.contains('sr-ft-box') && !e.inert })
      const where = hold ? held && !before.tree && !before.still : before.still
      check(16, `${name} on the phone still, a Find choice opens full screen with it active, in view and focused (${label})`,
        where && full && a !== null && a.name.includes(species) && a.inBox && focused,
        `chosen ${hold ? `with the chunk held ${held}, a tree drawn ${before.tree}` : `on the drawn still ${before.still}`}; full screen ${full}, active ${a?.name}, in the box ${a?.inBox}, focused ${focused}`)
    } finally { await ctx.close() }
  }
  // QA-17: the phone still's name.
  {
    const { ctx, page } = await openRest(browser, base, { width: 390, height: 844 }, { on: false, view: 'Tree' })
    try {
      const nameOf = () => page.evaluate(() => {
        const s = document.querySelector('#panel-family-tree .sr-ft-boxwrap.is-still')
        return s?.getAttribute('aria-label') ?? s?.querySelector('[role="img"]')?.getAttribute('aria-label') ?? null
      })
      const steady = async want => { for (let i = 0; i < 40; i++) { const n = await nameOf(); if (n !== null && want(n)) return n; await page.waitForTimeout(150) } return nameOf() }
      const off = await steady(() => true)
      await page.getByRole('switch', { name: REST_LABEL }).click()
      const on = await steady(n => n !== off)
      check(16, `${name} the phone still's name with the option off and on`, off !== null && on === off + STILL_SUFFIX, `off ${JSON.stringify(off)}, on ${JSON.stringify(on)}`)
    } finally { await ctx.close() }
  }
  console.log(`MEASURE ${name} tree, most marks mounted against ${MOUNTED_MAX}: ${rows.join('; ')}`)
}
/** The node the anchor rule holds at the top of the box (FR-18 case 2): the
 *  first row inside the box, a species or a closed branch, which own the rows.
 *  An open branch's label in the column form sits at the middle of its
 *  children, so it moves when the option adds a child to it (at the very top
 *  of this roster, Ostriches by half a leaf's pitch) while the row it holds
 *  stays where it was. */
const TOP_NODE = () => {
  const box = document.querySelector('#panel-family-tree .sr-ft-box')
  const b = box.getBoundingClientRect()
  const n = [...box.querySelectorAll('.sr-ft-node--s, .sr-ft-node[aria-expanded="false"]')].map(e => ({ e, r: e.getBoundingClientRect() })).filter(x => x.r.top >= b.top && x.r.bottom <= b.bottom).sort((x, y) => x.r.top - y.r.top)[0]
  return n ? { name: n.e.querySelector('.sr-ft-nm')?.textContent ?? '', top: Math.round((n.r.top - b.top) * 100) / 100 } : null
}
/** The offset in the box of the node whose label is `name`, or null. */
const TOP_OF = name => {
  const box = document.querySelector('#panel-family-tree .sr-ft-box')
  const b = box.getBoundingClientRect()
  const e = [...box.querySelectorAll('.sr-ft-node')].find(x => (x.querySelector('.sr-ft-nm')?.textContent ?? '') === name)
  return e ? Math.round((e.getBoundingClientRect().top - b.top) * 100) / 100 : null
}
/** The tree drawn in its box, not the box it first mounts, which has no plane until its first measurement. */
const drawnTree = page => page.waitForSelector('#panel-family-tree .sr-ft-box .sr-ft-plane .sr-ft-node', { timeout: 60_000 })
/** The most times `setTreeScroll` sets the box's scroll. Case 2 needs one
 *  at full speed and three with frame callbacks 300 or 1000 ms late (the
 *  tab's row-plan step on its 100 ms fallback, then the 250 ms session
 *  hand-off, each writes a set back), so five leaves two to spare. */
const SCROLL_SETS = 5
/** Sets the tree box's scroll to `frac` of its height and waits until the tree
 *  has taken it: the box holds the offset and a row the anchor rule holds is
 *  drawn whole inside the box there. The tree mounts only the marks near the
 *  place its view holds, and its view takes a scroll in the frame callback
 *  after the scroll's event, so that row is drawn only once the view has the
 *  new place. Until then any render that commits writes the place the view
 *  still holds back to the box (its layout effect runs on every render): on a
 *  runner whose frames lagged, the tab's 250 ms session hand-off did (run
 *  46603844657, forced since by delaying the frame callback past it). A set
 *  thrown back is set again, at most SCROLL_SETS times; the set that took is
 *  returned so the check prints it, and 0 when none did.
 *  With `drawn` false (the zoom sweep, where a zoomed-in place can hold no
 *  whole row), taken is the box holding the offset once two frame callbacks
 *  have run after the scroll's own event: the tree's callback, asked for in
 *  the same event, runs in the first, and the render it asks for commits
 *  before the second. A set that does not move the box is taken at once. */
async function setTreeScroll(page, frac, { drawn = true } = {}) {
  let want = 0
  for (let set = 1; set <= SCROLL_SETS; set++) {
    want = await page.evaluate(f => {
      const b = document.querySelector('#panel-family-tree .sr-ft-box')
      const from = Math.round(b.scrollTop)
      window.__ftScrollFramed = false
      // The page's own (delayed, with the rehearsal on) frame callbacks, which
      // run in the order asked, so these come after the tree's.
      b.addEventListener('scroll', () => requestAnimationFrame(() => requestAnimationFrame(() => { window.__ftScrollFramed = true })), { once: true })
      b.scrollTop = Math.round(b.scrollHeight * f)
      if (Math.round(b.scrollTop) === from) window.__ftScrollFramed = true
      return Math.round(b.scrollTop)
    }, frac)
    const got = await page.waitForFunction(([want, drawn]) => {
      const box = document.querySelector('#panel-family-tree .sr-ft-box')
      if (Math.abs(box.scrollTop - want) > 1) return 'back'
      if (!drawn) return window.__ftScrollFramed ? 'taken' : false
      const b = box.getBoundingClientRect()
      return [...box.querySelectorAll('.sr-ft-node--s, .sr-ft-node[aria-expanded="false"]')].some(e => { const r = e.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom }) ? 'taken' : false
    }, [want, drawn], { polling: 20, timeout: 10_000 }).then(h => h.jsonValue(), () => 'not drawn')
    if (got === 'taken') return { want, set }
    if (got !== 'back') return { want, set: 0 }
  }
  return { want, set: 0 }
}
/** How far apart a steady read's reads are: 300 ms, and under the slow-frame
 *  rehearsal 100 ms past its delay, so a change the app draws in a frame
 *  callback it holds back lands between two reads rather than after both. */
const STEADY_MS = Math.max(300, SLOW_MS + 100)
/** A page reading once it has stopped moving: `agree` reads STEADY_MS apart
 *  in a row agree (two by default, a span that covers the tab's own work
 *  after a change, its 250 ms session hand-off). */
async function steadyRead(page, fn, arg, agree = 2) {
  let prev = await page.evaluate(fn, arg)
  let same = 1
  for (let i = 0; i < 20 + agree; i++) {
    await page.waitForTimeout(STEADY_MS)
    const v = await page.evaluate(fn, arg)
    same = JSON.stringify(v) === JSON.stringify(prev) ? same + 1 : 1
    prev = v
    if (same >= agree) return v
  }
  return prev
}
/** The active node once it has stopped moving: two reads STEADY_MS apart agree (a reveal scrolls in steps). */
async function steadyActive(page) {
  let prev = null
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(STEADY_MS)
    const a = await page.evaluate(ACTIVE)
    if (a !== null && prev !== null && a.name === prev.name && Math.abs(a.top - prev.top) < 0.5) return a
    prev = a
  }
  return prev
}
async function mountedSweep(name, label, page) {
  // Each read waits for the state its press makes to be drawn, never a fixed
  // pause: the tree drawn before the first (its first box has no plane), every
  // drawn branch open after Expand all, the fit after Fit, a new pitch after
  // each Zoom in, the box at its new offset, and the option's set-back marks
  // present or gone.
  const tool = n => page.locator('.sr-ft-tools').getByRole('button', { name: n, exact: true })
  const reads = []
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 10_000 }).catch(() => {})
  const read = async () => { await settle(page); reads.push(await page.evaluate(MOUNTED)) }
  const planeH = () => page.evaluate(() => document.querySelector('#panel-family-tree .sr-ft-plane')?.style.height ?? '')
  await drawnTree(page)
  await read()
  await tool('Expand all').click()
  await until(() => [...document.querySelectorAll('#panel-family-tree .sr-ft-box [role="treeitem"][aria-expanded]')].every(e => e.getAttribute('aria-expanded') === 'true'))
  // Expand all lands at full zoom from the top (FR-46); Fit then takes the
  // sweep to the fit, so it still zooms in from there step by step.
  await read()
  await tool('Fit the whole tree').click()
  await until(() => document.querySelector('#panel-family-tree .sr-ft-tools [aria-label="Zoom out"]')?.getAttribute('aria-disabled') === 'true')
  await read()
  // A scroll set here is written back if a render commits before the tree
  // takes it, as case 2's was: with frame callbacks 300 ms late none of the
  // six held, the zoom's own 250 ms session hand-off landing first. So each is
  // set through `setTreeScroll` (taken by frames: a zoomed-in place can hold
  // no whole row) and the sweep prints how many reads held the place set. A
  // read where the tree holds the box still reads the clamp, so the check
  // does not turn on it.
  let held = 0
  let sets = 0
  for (let i = 0; i < 6; i++) {
    const h = await planeH()
    await tool('Zoom in').click()
    await until(h => (document.querySelector('#panel-family-tree .sr-ft-plane')?.style.height ?? '') !== h, h)
    const { want, set } = await setTreeScroll(page, i / 6, { drawn: false })
    sets += set || SCROLL_SETS
    await read()
    if (await page.evaluate(y => Math.abs(document.querySelector('#panel-family-tree .sr-ft-box').scrollTop - y) <= 1, want)) held++
  }
  // The option's change is drawn in the commit that turns the switch (a
  // relayout, FR-18), so the switch's own state is the observable.
  const sw = page.getByRole('switch', { name: REST_LABEL })
  const toggled = async () => {
    const was = await sw.getAttribute('aria-checked')
    await sw.click()
    for (let f = 0; f < 120 && (await sw.getAttribute('aria-checked')) === was; f++) await settle(page)
    await read()
  }
  await toggled()
  await toggled()
  const most = Math.max(...reads)
  check(16, `${name} the tree's mounted marks stay under the clamp, ${label}`, most <= MOUNTED_MAX && Math.min(...reads) > 0, `most ${most} of ${MOUNTED_MAX} across ${reads.length} states`)
  return `${most} (${reads.join(', ')}; ${held} of 6 zoom reads at the scroll set, in ${sets} sets)`
}

// Leg 17 -------------------------------------------------------------------------
// PRESSES ON THE TREE (family-tree-unseen-branches FR-46, FR-47; QA-47, QA-48;
// D-98, D-99). The tree's Expand all, at a phone size in full screen by touch
// with the option off and on, at a tablet size by touch and at a desktop size
// with a mouse: it lands at the zoom Reset gives with the tree's first node in
// the box at its top and the mounted marks under the clamp; two presses on the
// first order's name (made active before Expand all, so each press opens or
// closes it) each add or remove drawn names and each act on the mark pressed;
// Fit after it holds the whole drawn tree inside the box. Then, at a phone in
// landscape with the tree in the page and its box cut at the window's top or
// bottom edge, presses on the name nearest the cut each reach that name and
// select it (FR-47: the page used to scroll under the finger as the press
// began, and the click landed on another mark). Broken: Fit pressed straight
// after Expand all (1.0.79's landing), and the page scrolled as a touch press
// begins on a box partly out of view (1.0.79's press).
const BREAK_PRESS = `document.addEventListener('click', e => {
  if (e.target instanceof Element && e.target.closest('.sr-ft-tools [aria-label="Expand all"]'))
    setTimeout(() => document.querySelector('.sr-ft-tools [aria-label="Fit the whole tree"]')?.click(), 0)
}, true)
document.addEventListener('pointerdown', e => {
  const box = e.target instanceof Element ? e.target.closest('.sr-ft-box') : null
  if (!box || e.pointerType === 'mouse') return
  const r = box.getBoundingClientRect()
  if (r.top < 0 || r.bottom > innerHeight) box.scrollIntoView({ block: 'nearest' })
}, true)`
/** The mark under each pointerdown and each click, read off the event's own target. */
const PRESS_LOG = `window.__ftPress = { down: null, click: null }
{ const mark = t => { const m = t instanceof Element ? t.closest('[data-n]') : null; return m ? (m.classList.contains('sr-ft-bundle') ? 'count ' : '') + m.getAttribute('data-n') : 'none' }
  window.addEventListener('pointerdown', e => { window.__ftPress.down = mark(e.target) }, true)
  window.addEventListener('click', e => { window.__ftPress.click = mark(e.target) }, true) }`
/** The names drawn in the live box's visible part (the phone still's own box is inert), sorted, a count as its text in brackets. */
const DRAWN_NAMES = () => {
  const box = [...document.querySelectorAll('#panel-family-tree .sr-ft-box')].find(x => !x.inert && x.getClientRects().length > 0)
  const b = box.getBoundingClientRect()
  return [...box.querySelectorAll('.sr-ft-node, .sr-ft-bundle')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > b.top && r.top < b.bottom && r.height > 0 })
    .map(e => (e.classList.contains('sr-ft-bundle') ? `[${e.textContent}]` : (e.querySelector('.sr-ft-nm')?.textContent ?? ''))).sort().join('|')
}
/** The tree's first order in the live box: its mark, label, the point of its name, and whether it sits in the box at its top. */
const FIRST_ORDER = () => {
  const box = [...document.querySelectorAll('#panel-family-tree .sr-ft-box')].find(x => !x.inert && x.getClientRects().length > 0)
  const b = box.getBoundingClientRect()
  const e = box.querySelector('[role="treeitem"][aria-level="1"][aria-posinset="1"]')
  if (!e) return null
  const r = (e.querySelector('.sr-ft-nm') ?? e).getBoundingClientRect()
  const head = box.querySelector('.sr-ft-colhead')?.getBoundingClientRect().height ?? 0
  return {
    n: e.getAttribute('data-n'), label: e.getAttribute('aria-label'), active: e.classList.contains('is-active'), x: r.left + Math.min(r.width / 2, 24), y: r.top + r.height / 2,
    inBox: r.top >= b.top + head - 1 && r.bottom <= b.bottom,
  }
}
/** Where the live box sits: the zoom readout, its scroll, its mounted marks, and whether the plane lies inside it. */
const LANDING = () => {
  const box = [...document.querySelectorAll('#panel-family-tree .sr-ft-box')].find(x => !x.inert && x.getClientRects().length > 0)
  const plane = box.querySelector('.sr-ft-plane').getBoundingClientRect(), b = box.getBoundingClientRect()
  return {
    zoom: document.querySelector('#panel-family-tree .sr-ft-zoomval')?.textContent ?? null, top: Math.round(box.scrollTop),
    mounted: box.querySelectorAll('.sr-ft-node, .sr-ft-bundle').length,
    planeInBox: plane.top >= b.top - 1 && plane.bottom <= b.top + box.clientHeight + 1, over: Math.round(plane.bottom - (b.top + box.clientHeight)),
  }
}
const PRESS_CONFIGS = [
  { label: 'phone, full screen, touch, option off', viewport: { width: 390, height: 844 }, touch: true, on: false },
  { label: 'phone, full screen, touch, option on', viewport: { width: 390, height: 844 }, touch: true, on: true },
  { label: 'tablet, touch', viewport: { width: 820, height: 1180 }, touch: true, on: false },
  { label: 'desktop, mouse', viewport: { width: 1440, height: 900 }, touch: false, on: false },
]
const EDGE_PRESSES = [['top', 40], ['top', 90], ['bottom', 40], ['bottom', 90]]
async function pressLeg(name, browser, base) {
  const script = PRESS_LOG + (MODE === 'broken' ? `\n${BREAK_PRESS}` : '')
  const rows = []
  // Every read waits for what the press before it makes, never a fixed pause:
  // a press's click logged, then the state it acts on (the drawn tree, the
  // first order's selection or its open state, Expand all's open branches,
  // Fit's limit, the page's offset), then the reading steady across 300 ms.
  const until = (page, fn, arg, timeout = 5000) => page.waitForFunction(fn, arg, { timeout }).catch(() => {})
  const pressAt = async (page, touch, p) => {
    await page.evaluate(() => { window.__ftPress.down = window.__ftPress.click = null })
    if (touch) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y)
    await until(page, () => window.__ftPress.click !== null, null, 3000)
    await settle(page)
    return page.evaluate(() => ({ ...window.__ftPress }))
  }
  const firstOpen = page => page.evaluate(() => {
    const box = [...document.querySelectorAll('#panel-family-tree .sr-ft-box')].find(x => !x.inert && x.getClientRects().length > 0)
    return box?.querySelector('[role="treeitem"][aria-level="1"][aria-posinset="1"]')?.getAttribute('aria-expanded') ?? null
  })
  for (const cfg of PRESS_CONFIGS) {
    const { ctx, page } = await openRest(browser, base, cfg.viewport, { script, on: cfg.on, view: 'Tree', csv: CSV, touch: cfg.touch })
    try {
      const tool = n => page.locator('#panel-family-tree .sr-ft-tools').getByRole('button', { name: n, exact: true })
      // Forced: a tool at its limit is aria-disabled, which Playwright reads as
      // not enabled, and a press on it is still a press (a no-op by design).
      const use = loc => (cfg.touch ? loc.tap({ force: true }) : loc.click({ force: true }))
      // The tree drawn, not the box it first mounts, before reading which tier it is.
      await drawnTree(page)
      if (await page.evaluate(() => !!document.querySelector('#panel-family-tree .sr-ft-boxwrap.is-still'))) {
        await page.locator('#panel-family-tree .sr-ft-boxwrap.is-still').tap()
        await page.waitForSelector('#panel-family-tree .sr-ft-host.sr-map-fs-panel .sr-ft-box:not([inert]) .sr-ft-plane .sr-ft-node')
      } else await page.evaluate(() => document.querySelector('#panel-family-tree .sr-ft-box').scrollIntoView({ block: 'center' }))
      await steadyRead(page, LANDING)
      await use(tool('Reset the tree'))
      const resetZoom = (await steadyRead(page, LANDING)).zoom
      // The first order made active, so a press on it opens or closes it (design-spec 9.7).
      const f0 = await page.evaluate(FIRST_ORDER)
      if (f0 !== null) {
        await pressAt(page, cfg.touch, f0)
        await until(page, () => document.querySelector('#panel-family-tree .sr-ft-box [role="treeitem"][aria-level="1"][aria-posinset="1"].is-active') !== null)
      }
      await use(tool('Expand all'))
      await until(page, () => [...document.querySelectorAll('#panel-family-tree .sr-ft-box [role="treeitem"][aria-expanded]')].every(e => e.getAttribute('aria-expanded') === 'true'))
      const land = await steadyRead(page, LANDING)
      const f1 = await page.evaluate(FIRST_ORDER)
      check(17, `${name} ${cfg.label}: Expand all lands at the zoom Reset gives with the first node at the top (QA-47)`,
        f0 !== null && land.zoom === resetZoom && land.top <= 1 && f1 !== null && f1.inBox && f1.active && land.mounted <= MOUNTED_MAX,
        `zoom ${land.zoom} against Reset's ${resetZoom}, box scrolled ${land.top}px, first order in the box ${f1?.inBox} and active ${f1?.active}, ${land.mounted} of ${MOUNTED_MAX} marks mounted`)
      const seen = []
      for (const k of [1, 2]) {
        const before = await page.evaluate(DRAWN_NAMES)
        const p = await page.evaluate(FIRST_ORDER)
        const open0 = await firstOpen(page)
        const pr = p === null ? { down: null, click: null } : await pressAt(page, cfg.touch, p)
        // The press acts on the first order's open state; the names are read once that is drawn.
        await until(page, o => [...document.querySelectorAll('#panel-family-tree .sr-ft-box')].find(x => !x.inert && x.getClientRects().length > 0)?.querySelector('[role="treeitem"][aria-level="1"][aria-posinset="1"]')?.getAttribute('aria-expanded') !== o, open0, 3000)
        const after = await steadyRead(page, DRAWN_NAMES)
        const moved = before !== after
        seen.push(`${moved ? 'changed' : 'unchanged'}`)
        // A mouse press acts on the mark its pointerdown met (the box captures
        // the pointer, so its click is the box's); a touch press on its click.
        check(17, `${name} ${cfg.label}: press ${k} on the first order's name adds or removes drawn names, on the mark pressed (QA-47)`,
          p !== null && p.inBox && moved && pr.down === p.n && (!cfg.touch || pr.click === p.n),
          `drawn names ${moved ? 'changed' : 'unchanged'}; pressed ${p?.n}, pointerdown on ${pr.down}, click on ${pr.click}`)
      }
      await use(tool('Fit the whole tree'))
      await until(page, () => document.querySelector('#panel-family-tree .sr-ft-tools [aria-label="Zoom out"]')?.getAttribute('aria-disabled') === 'true')
      const fit = await steadyRead(page, LANDING)
      check(17, `${name} ${cfg.label}: Fit after Expand all holds the whole drawn tree in the box (QA-47)`, fit.planeInBox && fit.top <= 1 && fit.zoom !== resetZoom,
        `zoom ${fit.zoom}, the plane ${fit.over}px past the box's foot, box scrolled ${fit.top}px`)
      rows.push(`${cfg.label}: Expand all at ${land.zoom} (Reset ${resetZoom}), ${land.mounted} marks; presses ${seen.join(', ')}; Fit ${fit.zoom}`)
    } finally { await ctx.close() }
  }
  // FR-47: the box cut at the window's edge, a press on the name nearest the cut.
  {
    const { ctx, page } = await openRest(browser, base, { width: 844, height: 390 }, { script, on: false, view: 'Tree', csv: CSV, touch: true })
    try {
      await drawnTree(page)
      await page.evaluate(() => document.querySelector('#panel-family-tree .sr-ft-box').scrollIntoView({ block: 'center' }))
      await page.locator('#panel-family-tree .sr-ft-tools').getByRole('button', { name: 'Expand all', exact: true }).tap()
      await until(page, () => [...document.querySelectorAll('#panel-family-tree .sr-ft-box [role="treeitem"][aria-expanded]')].every(e => e.getAttribute('aria-expanded') === 'true'))
      await steadyRead(page, LANDING)
      const activeLabel = () => page.evaluate(() => { const b = document.querySelector('#panel-family-tree .sr-ft-box'); const id = b.getAttribute('aria-activedescendant'); return id ? document.getElementById(id)?.getAttribute('aria-label') ?? null : null })
      const out = []
      for (const [edge, cut] of EDGE_PRESSES) {
        await page.evaluate(([top, cut]) => {
          const r = document.querySelector('#panel-family-tree .sr-ft-box').getBoundingClientRect()
          window.scrollBy(0, top ? r.top + cut : r.bottom - innerHeight - cut)
        }, [edge === 'top', cut])
        await steadyRead(page, () => [Math.round(scrollY), Math.round(document.querySelector('#panel-family-tree .sr-ft-box').getBoundingClientRect().top)])
        // The name nearest the cut, wholly in the window and the topmost thing at the point pressed.
        const p = await page.evaluate(top => {
          const box = document.querySelector('#panel-family-tree .sr-ft-box')
          const r = box.getBoundingClientRect()
          const lo = Math.max(r.top, 0), hi = Math.min(r.bottom, innerHeight)
          const c = [...box.querySelectorAll('.sr-ft-node:not(.is-active)')].map(el => ({ el, q: (el.querySelector('.sr-ft-nm') ?? el).getBoundingClientRect() }))
            .filter(({ q }) => q.top >= lo + 2 && q.bottom <= hi - 2 && q.left >= r.left && q.right <= r.right && q.height > 0)
            .filter(({ el, q }) => document.elementFromPoint(q.left + Math.min(q.width / 2, 24), q.top + q.height / 2)?.closest('[data-n]') === el)
            .sort((a, b) => (top ? a.q.top - b.q.top : b.q.bottom - a.q.bottom))[0]
          return c ? { n: c.el.getAttribute('data-n'), label: c.el.getAttribute('aria-label'), x: c.q.left + Math.min(c.q.width / 2, 24), y: c.q.top + c.q.height / 2, cutTop: Math.round(-r.top), cutBottom: Math.round(r.bottom - innerHeight) } : null
        }, edge === 'top')
        const pr = p === null ? { down: null, click: null } : await pressAt(page, true, p)
        if (p !== null) await until(page, label => { const b = document.querySelector('#panel-family-tree .sr-ft-box'); const id = b.getAttribute('aria-activedescendant'); return id !== null && document.getElementById(id)?.getAttribute('aria-label') === label }, p.label, 3000)
        const active = await activeLabel()
        out.push(`${edge} ${cut}px: ${pr.down}/${pr.click}`)
        check(17, `${name} landscape, the box cut ${cut}px at the window's ${edge}: a press on the name nearest the cut acts on that name (QA-48)`,
          p !== null && pr.down === p.n && pr.click === p.n && active === p.label,
          `pressed ${p?.n} (box cut ${edge === 'top' ? p?.cutTop : p?.cutBottom}px); pointerdown on ${pr.down}, click on ${pr.click}; selected ${active === p?.label ? 'it' : JSON.stringify(active)}`)
      }
      rows.push(`landscape cut presses (pointerdown/click): ${out.join(', ')}`)
    } finally { await ctx.close() }
  }
  console.log(`MEASURE ${name} presses on the tree: ${rows.join('; ')}`)
}

// -- The run --------------------------------------------------------------------

const threshold = await captionThreshold()
const STACK = await fontStack()
console.log(`built tools-row threshold ${threshold}rem; ${SPECIES.length} species in the backup (mode: expect-${MODE}); font stack ${STACK.first}, ${STACK.rest}; asked for ${ASK_FIRST ? STACK.first : 'no face'}${process.env.SR_VERIFY_FACE_DIR ? ' (served from SR_VERIFY_FACE_DIR)' : ''}`)
if (slowBanner()) console.log(`${slowBanner()}; legs 15 to 17 read steady across reads ${Math.max(300, SLOW_MS + 100)} ms apart, 300 ms at full speed, so a frame callback held back lands between two reads`)
const { base, close } = await serveDist(DIST, { routes: stubBackend, fallback: 'index' })
const started = Date.now()
/** Whether this machine's page has the first family at all, read once per engine. */
async function firstAvailable(browser) {
  const ctx = await browser.newContext()
  try {
    const page = await ctx.newPage()
    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await page.evaluate(() => document.fonts.ready)
    return (await page.evaluate(FACE_TEST, { sel: 'body', first: STACK.first }))?.available === true
  } finally { await ctx.close() }
}
/** Run one leg in a browser of its own, closed after it. */
async function own(engine, fn) {
  const b = await engine.launch()
  try { await fn(b) } finally { await b.close() }
}
const FIRST = { id: 'first', css: '' }
const FALLBACK = { id: 'fallback', css: `:root { --font-sans: ${STACK.rest} !important; }` }
let passCount = 0
// Per engine: leg 1 eight presses, leg 2 eight settings per face, leg 3 six
// checks at each of four scales plus two on the desktop, leg 4 eight settings
// per face, leg 5 four checks for each of two faults, leg 6 two rosters at five
// widths and four scales per face, leg 7 two widths and four scales plus its
// four box floors per face, leg 8 two widths and four scales per face. The text legs' counts are
// set once the faces each engine offers are known (below).
// Legs 11 to 16 (Show the rest of the tree): one reading per world-table
// control, six of Names and of each control in the tree-and-back cycle, and
// locally their completion bounds, the line gates and Collapse all's
// ceiling; seven network moments; per face, two checks at each of four
// settings in two themes and two once; three looks in two themes; five
// estimate forms, the option off and a reveal; two mounted sweeps, the
// tree-against-table set, the tree's reveal, the place both ways, two phone
// reveals and the still's name. Leg 17: four checks at each of its four
// Expand all configurations (the landing, two presses, Fit) and one per
// press at a cut edge.
const PER_ENGINE = [8, 8, 26, 8, 8, 2 * HEADLINE_WIDTHS.length * 4, 12, 8,
  NAMES_STATES.length * (NARROW_WIDTHS.length * 4 + 1), NAMES_STATES.length * TABLET_WIDTHS.length + HOVER_CHECKS,
  (WORLD_CONTROLS.length + NAMES_READINGS + CYCLE.length * CYCLE_READINGS) + (LINE_GATES ? WORLD_CONTROLS.length + NAMES_READINGS + CYCLE.length * CYCLE_READINGS - 1 + WORLD_CONTROLS.length + 1 + CYCLE.length + CEILING_GATED.length : 0), 7, 2 * LIMIT_CONFIGS.length * 2 + 3, (3 + 1 + 4) * 2, ESTIMATE_FORMS.length + 2, 9,
  PRESS_CONFIGS.length * 4 + EDGE_PRESSES.length]
const EXPECTED = PER_ENGINE.map(() => 0)
try {
  for (const [name, engine] of ENGINES) {
    const browser = await engine.launch()
    try {
      const has = await firstAvailable(browser)
      if (SLOW_MS > 0) {
        // A rehearsal that went at full speed must not read as one.
        const proof = await slowProof(browser, base)
        console.log(`${proof.ok ? 'PASS' : 'FAIL'}  ${name} the slow-frame rehearsal applied  a frame callback came ${proof.late} ms after it was asked for, against SR_VERIFY_SLOW_MS ${SLOW_MS}`)
        if (!proof.ok) failures.push(`${name} the slow-frame rehearsal did not apply`)
      }
      // Two faces where both can be had and the fallback is a shipped one.
      const passes = has && FALLBACK_SHIPPED ? [FIRST, FALLBACK] : [FIRST]
      if (!has) console.log(`MEASURE ${name} face: ${STACK.first} is not available here${ASK_FIRST ? ', though the run was asked for it' : ' and the run was not asked for it'}, so the text legs measured the fallback only`)
      if (has && !FALLBACK_SHIPPED) console.log(`MEASURE ${name} face: the fallback here is not a face a shipped platform draws, so the text legs measured ${STACK.first} only`)
      passCount += passes.length
      PER_ENGINE.forEach((n, i) => {
        if (LEGS_RUN.includes(i + 1)) EXPECTED[i] += n * ([1, 3, 5, 6, 7, 8, 9, 12].includes(i) ? passes.length : 1)
      })
      if (LEGS_RUN.includes(1)) await focusLeg(name, browser, base)
      for (const pass of passes) {
        if (LEGS_RUN.includes(2)) await captionsLeg(name, browser, base, threshold, pass)
      }
      if (LEGS_RUN.includes(3)) await roundTripLeg(name, browser, base)
      for (const pass of passes) {
        if (LEGS_RUN.includes(4)) await tableLeg(name, browser, base, pass)
      }
      if (LEGS_RUN.includes(5)) await assetLeg(name, browser, base)
      for (const pass of passes) {
        if (LEGS_RUN.includes(6)) await headlineLeg(name, browser, base, pass)
        if (LEGS_RUN.includes(7)) await findLeg(name, browser, base, pass)
        if (LEGS_RUN.includes(8)) await stillLeg(name, browser, base, pass)
        if (LEGS_RUN.includes(9)) await narrowLeg(name, browser, base, pass)
        if (LEGS_RUN.includes(10)) await familyNamesLeg(name, browser, base, pass)
        if (LEGS_RUN.includes(13)) await own(engine, b => limitLeg(name, b, base, pass))
      }
      // Legs 11 to 16 each launch a browser of their own: late in one long
      // run the shared WebKit process slowed until a navigation timed out at
      // 30 s, and a frame-gap reading should not depend on what ran before it
      // in the same process (D-77, D-80).
      if (LEGS_RUN.includes(11)) await own(engine, b => worldLeg(name, b, base))
      if (LEGS_RUN.includes(12)) await own(engine, b => networkLeg(name, b, base))
      if (LEGS_RUN.includes(14)) await own(engine, b => lookLeg(name, b, base))
      if (LEGS_RUN.includes(15)) await own(engine, b => estimateLeg(name, b, base))
      if (LEGS_RUN.includes(16)) await own(engine, b => treeLeg(name, b, base))
      if (LEGS_RUN.includes(17)) await own(engine, b => pressLeg(name, b, base))
      // The option legs serve their own rosters; the next engine's legs 1 to 10 read the default.
      servedCsv = CSV
      servedMl = null
      servedCodes = false
    } finally {
      await browser.close()
    }
  }
} finally {
  await close()
}

const seconds = Math.round((Date.now() - started) / 1000)
const LEGS = ['focus at a limit', 'tools row captions', 'still and round trip', 'table at phone widths', 'a failed family asset',
  'headline tile against tile', 'Find beside Exit', 'the still\'s figures whole', 'the table\'s narrow form', 'family names whole at 100%, and the hovered row',
  'the table at world size', 'the network in the browser', 'the withheld Expand all and the switch', 'the set-back look as drawn', 'the estimated height and the reveal', 'the tree with the option', 'presses on the tree']
for (let i = 0; i < LEGS.length; i++) {
  if (!LEGS_RUN.includes(i + 1)) continue
  const full = legMeasured[i] === EXPECTED[i]
  console.log(`MEASURE leg ${i + 1} (${LEGS[i]}): ${legMeasured[i]} of ${EXPECTED[i]} declared checks measured, ${legFailures[i]} failed`)
  if (!full) failures.push(`leg ${i + 1} measured ${legMeasured[i]} of ${EXPECTED[i]}`)
}
console.log(`MEASURE faces: ${passCount} engine-face passes, ${facesChecked} face assertions`)
const hermetic = thirdParty.length === 0
console.log(`${hermetic ? 'PASS' : 'FAIL'}  no request left the page for a third party  ${thirdParty.length} backend-forwarded third-party paths answered by the stub (${[...new Set(thirdParty)].slice(0, 5).join(', ')}); ${refusedHosts} requests to other hosts refused in the browser`)
console.log(`MEASURE the run took ${seconds} s against run.mjs's budget for this file; the line ${FRAME_LINE_MS} ms, the estimate's tolerance ${ESTIMATE_TOLERANCE * 100}%`)
console.log(`MEASURE the tab's codes batch: ${taxonomyCalls.length} /taxonomy requests answered by the stub with a 404 (legs 1 to 8), ${codesAnswered} codes batches answered from the bundled taxonomy (legs 9 and 10)`)
if (!hermetic) failures.push('a backend-forwarded third-party path was asked for')
if (MODE === 'fixed') {
  console.log(`${legMeasured.reduce((a, b) => a + b, 0)} checks in ${seconds} s; ${failures.length ? `FAILED: ${failures.length}` : 'all green'}`)
  process.exit(failures.length ? 1 : 0)
} else {
  const sees = LEGS_RUN.every(l => legFailures[l - 1] > 0)
  console.log(`expect-broken: ${legFailures.map((n, i) => `leg ${i + 1} ${n} of ${legMeasured[i]} failed`).join(', ')}; ${seconds} s`)
  console.log(failures.length ? `HARNESS CANNOT CERTIFY: ${failures.join('; ')}` : sees ? 'HARNESS DISCRIMINATES' : 'HARNESS IS BLIND: a leg saw no failure with its defect forced')
  process.exit(sees && failures.length === 0 ? 0 : 1)
}
