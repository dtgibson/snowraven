// Real-engine verification of Statistics' fixed strips of tiles (Life List
// Totals, Effort & Outings' Totals, Key metrics and Notable outings cards,
// Breeding Stats' three tiers, the Highlights & Records cards): that every row
// of tiles fills its box at every window width and text size, that a box too
// narrow for one row wraps into balanced rows, and that every figure and label
// stays inside its own tile (stats-key-metrics-layout).
//
// WHY IT EXISTS. The first three strips were `repeat(auto-fill, minmax(<rem>,
// 1fr))` grids. Auto-fill keeps a track for every minimum's worth of width
// whether or not a tile sits in it, so from about 1100px four Key metrics tiles
// drew in the left 40% of their painted box, Totals in a quarter of it, Life
// List Totals left a blank seventh column from 1200px, and a narrow box wrapped
// Key metrics 3 + 1 beside two empty painted cells. Breeding Stats' fixed
// three-up ran "Confirmed" into "Probable" at 320px with 200% text. Notable
// outings was a `repeat(auto-fit, minmax(190px, 1fr))` grid: its cards filled
// the box, but four of them wrapped as three and then one alone, and five as
// four and one. Highlights & Records was a `repeat(auto-fill, minmax(200px,
// 1fr))` grid: four cards wrapped as three and one from about an 800px window
// to 1160px, and two or three sat beside empty tracks on a wide box. None of
// it is visible to the unit suite: jsdom has no layout,
// and a stylesheet guard can say a class exists but not that a row reaches the
// box's edge. The strips now share `.sr-tile-strip` in
// `frontend/src/globals.css`.
//
// LEG 1, THE STRIPS, swept across the band (320 to 1500px every 20px, the
// named phone and tablet widths, and 1600 and 1920) at the app's four text
// scales, once per dataset: the synthetic demo export (Key metrics 4 tiles,
// Totals 2, Life List Totals 6, Breeding 3, Notable outings 4 cards,
// Highlights & Records 4) and the same export with three Area checklists added
// (Key metrics 5, Totals 3, Notable outings 5, the Largest area card naming a
// made-up place long enough to truncate, Highlights & Records still 4). Three
// more datasets run a shorter sweep (every 40px, the scale set first) over the
// card sets alone: the demo export with every count an "X" (Notable outings 3
// cards with no Most individuals, Highlights & Records 3 with no Shannon
// diversity), and two built only from made-up checklists, one checklist of
// one species on one day (Highlights & Records 2: Biggest single day and
// Longest streak) and one checklist of a single spuh (Highlights & Records 1:
// Longest streak alone, since a spuh is not counted while Include spuh is off,
// its default). Those are the four counts the block can draw: any data at all
// draws the streak. Per strip and configuration:
//   * FILLS: every row runs from the box's left content edge to its right one,
//     neighbouring tiles meet at the strip's own gap, rows meet at it too, the
//     first row starts at the top and the last ends at the bottom, and no tile
//     is shorter than its row. Together that is "no empty cell", painted or
//     not: nothing of the box is left uncovered but the declared gaps.
//   * BALANCED: row sizes differ by at most one, fuller rows first, and the
//     first row holds n, ceil(n/2), ceil(n/3) or 1 tiles (so 2 + 2, never
//     3 + 1).
//   * FULLEST: the row size is the largest in that chain whose tiles keep the
//     strip's own --sr-tile-min (read off the element, so the check follows the
//     declaration rather than restating it), and no tile in a row of more than
//     one is narrower than that minimum. A configuration within 1px of a
//     threshold is skipped for the row size only: either answer is right there.
//   * INK: every text node's painted extent, read through a Range, lies inside
//     its own tile, both axes. This is the Breeding Stats check, applied to
//     every strip. A Range reports a truncated name's whole line, so the
//     extent is first cut to every box inside the tile that clips (the
//     `.sr-truncate` span of a Notable outings place name); the tile's own
//     edge is never a clip, so text the tile itself cuts off still counts.
//   * TRUNCATES (Notable outings, on the dataset with the long place name):
//     the name is seen cut with an ellipsis somewhere in the sweep, so the
//     ink check above has measured a truncated name inside its card.
// Each strip must also be seen in EVERY arrangement its chain allows (one row,
// each wrapped form, one per row; for one tile, that one row) somewhere in the
// sweep, so a run that never reaches a wrapped form cannot read as clean. At
// 320px and 200% text, Breeding Stats' labels and every Highlights & Records
// card's text are also checked on their own. An arrangement no measured box
// is wide enough for is printed with the widest box and what it needs, not
// required: the section never gets wide enough for five Notable outings cards
// on one row, so five go 3 + 2 at the widest.
//
// BOTH STEP ORDERS (testing.md, v1.0.38): the scale is set and every width
// swept, and then, every 40px, each width is laid out and the scale changed
// under it, because WebKit has kept a wrapping row's previous measurement
// after a text-scale change on another surface.
//
// LEG 2, SCOPE: exactly the strips above carry `.sr-tile-strip`, and the grids
// this change must not touch (the milestone badges and the Frivolous Lists
// name columns) are still grids outside every strip. With
// `--baseline=<pre-fix dist>` it also MEASURES them: every other grid on
// Statistics and the Calendar's month grid, by container-relative child boxes
// and resolved tracks, at six widths and two text scales, against the baseline
// build, with the fixed build measured twice as the noise control. The strips
// are found by their labels in both builds and left out of that comparison, so
// a baseline in which one of them is still a grid compares like for like. The
// gate has no pre-fix build, so that half is a local leg.
//
// THE FACE (testing.md, v1.0.75 and v1.0.77): each pass names the face it drew.
// Asked for the stack's first face (CI, SR_VERIFY_FACE_DIR or --face=first), a
// pass drawn in another fails; where the first face is available on a Mac, the
// sweep runs again in the fallback, the face a shipped platform draws.
//
// HERMETIC: the dist is served as files and the backend is answered here. The
// eBird export is the tracked synthetic demo file (`website/demo/`), every
// added or made-up checklist reuses one of its own rows under a made-up S9 id
// at a made-up place whose L9 id sits above eBird's numbering, no key is set,
// every eBird-backed path is answered 404 here and counted, and every other
// host is refused in the browser and counted.
//
// `--expect-broken` runs against a pre-fix dist and must see, for every strip
// that build still draws without `.sr-tile-strip`, that strip's own defect:
// the fill check failing on Key metrics, Totals and Life List Totals, the ink
// check on Breeding Stats at 320px and 200%, the balance check on Notable
// outings (three cards and one, four and one), and on Highlights & Records
// both the balance check (three and one) and the fill check (cards beside
// empty tracks). A build in which every strip already carries the class is
// not a pre-fix build, and fails the mode.
//
//   node verify-stats-tile-strips.mjs [dist] [--expect-broken] [--face=first]
//        [--baseline=<preFixDist>] [--engine=chromium|webkit]

import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serveDist } from './serveDist.mjs'
import { requirePlaywright } from './playwright.mjs'
import { dismissSetup, setupDialog } from './dismissWelcome.mjs'
import { slowPlaywright, slowBanner, slowCheck } from './slowFrames.mjs'
import { selectTab } from '../capture-lib.mjs'

const { chromium, webkit } = slowPlaywright(requirePlaywright())
const ARGS = process.argv.slice(2)
const DIST = resolve(ARGS.find(a => !a.startsWith('--')) ?? process.env.SR_VERIFY_DIST
  ?? fileURLToPath(new URL('../../../frontend/dist/', import.meta.url)))
const MODE = ARGS.includes('--expect-broken') ? 'broken' : 'fixed'
const BASELINE = ARGS.find(a => a.startsWith('--baseline='))?.slice('--baseline='.length) || null
const ONLY_ENGINE = ARGS.find(a => a.startsWith('--engine='))?.slice('--engine='.length) || null
const ASK_FIRST = process.env.CI === 'true' || Boolean(process.env.SR_VERIFY_FACE_DIR) || ARGS.includes('--face=first')
const FALLBACK_SHIPPED = process.platform === 'darwin'

const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)
const uniq = a => [...new Set(a)].sort((x, y) => x - y)
// The panel is capped at 1280px, so nothing moves past about 1500px; 1600 and
// 1920 confirm it. 375, 390 and 414 are phones; 641 is the first pixel above
// the phone tier; 1024 and 1366 are tablets.
const WIDTHS = uniq([...range(320, 1500, 20), 375, 390, 414, 641, 1024, 1366, 1600, 1920])
const WIDTHS_SCALE_LAST = uniq([...range(320, 1480, 40), 375, 390, 641, 1024])
// The app's four text scales (frontend/src/lib/textScale.ts, TEXT_SCALES).
const SCALES = [1, 1.25, 1.5, 2]

// ── The data ─────────────────────────────────────────────────────────────────

const DEMO = (await readFile(fileURLToPath(new URL('../../demo/snowraven-demo-ebird-backup.csv', import.meta.url)), 'utf8'))
  .split(/\r?\n/).filter(Boolean)

const HEAD = DEMO[0].split(',')
const col = name => {
  const i = HEAD.indexOf(name)
  if (i < 0) throw new Error(`the demo export has no "${name}" column`)
  return i
}

/** A made-up place for the added checklists, long enough that the Largest
 *  area card truncates it, with an id above eBird's location numbering. */
const LONG_PLACE = 'Imaginary Marsh Boardwalk Loop--North Overlook and Tower'
const LONG_PLACE_ID = 'L9000900001'

/** The demo export with three Area checklists, so Key metrics carries an
 *  "Average area" tile (5), Totals an "Area Covered" one (3) and Notable
 *  outings a "Largest area" card (5). Each copies one of the demo's own
 *  unquoted Traveling rows under a made-up S9 id above the demo's range, with
 *  the protocol, distance, area and place changed. */
function withArea(lines) {
  const [ID, LOC_ID, LOC, PROTOCOL, KM, HA] = ['Submission ID', 'Location ID', 'Location', 'Protocol', 'Distance Traveled (km)', 'Area Covered (ha)'].map(col)
  const extra = [0, 1, 2].map(i => {
    const f = sourceRow(lines)
    f[ID] = `S90009${String(i).padStart(5, '0')}`
    f[LOC_ID] = LONG_PLACE_ID
    f[LOC] = LONG_PLACE
    f[PROTOCOL] = 'Area'
    f[KM] = ''
    f[HA] = '2.5'
    return f.join(',')
  })
  return [...lines, ...extra]
}

/** The fields of the demo's first unquoted Traveling row, a fresh array per
 *  call, for a made-up checklist to start from. */
function sourceRow(lines) {
  const src = lines.slice(1).find(l => !l.includes('"') && l.split(',')[col('Protocol')] === 'Traveling')
  if (!src) throw new Error('the demo export has no unquoted Traveling row to copy')
  const f = src.split(',')
  if (f.length !== HEAD.length) throw new Error('the copied demo row does not split into the header\'s columns')
  return f
}

/** An export of one made-up checklist and nothing else, for the Highlights &
 *  Records counts the demo export cannot reach: one species on one day draws
 *  Biggest single day and Longest streak (one species gives no Shannon
 *  diversity, one day no dry spell), and with `spuh` its one row is a spuh,
 *  which draws Longest streak alone (a spuh is not counted while Include spuh
 *  is off, so no day has a biggest count). */
function oneChecklist(lines, { spuh = false } = {}) {
  const [ID, COMMON, SCI, LOC_ID, LOC] = ['Submission ID', 'Common Name', 'Scientific Name', 'Location ID', 'Location'].map(col)
  const f = sourceRow(lines)
  f[ID] = 'S90009100000'
  f[LOC_ID] = LONG_PLACE_ID
  f[LOC] = LONG_PLACE
  if (spuh) { f[COMMON] = 'duck sp.'; f[SCI] = 'Anatidae sp.' }
  return [lines[0], f.join(',')]
}

/** The demo export with every count an "X", so no checklist has a counted
 *  individual: Notable outings drops its Most individuals card (3) and
 *  Highlights & Records its Shannon diversity, which reads counts (3). The
 *  Count column comes before any quoted field in every row (checked), so a
 *  plain split and join rewrites that one field and leaves the rest of each
 *  line byte for byte. */
function withoutCounts(lines) {
  const COUNT = col('Count')
  return [lines[0], ...lines.slice(1).map(l => {
    const f = l.split(',')
    if (f.slice(0, COUNT + 1).some(v => v.includes('"'))) throw new Error('a demo row quotes a field at or before Count')
    f[COUNT] = 'X'
    return f.join(',')
  })]
}

// The last Highlights & Records card on the demo export, its prime escaped.
const SHANNON = 'Shannon diversity (H\u2032)'
// The first card when Biggest single day is not drawn.
const STREAK = 'Longest streak'

const DATASETS = [
  { id: 'demo', csv: DEMO.join('\n') + '\n', n: { 'life-list-totals': 6, totals: 2, 'key-metrics': 4, breeding: 3, 'notable-outings': 4, 'highlights-records': 4 }, lastTotals: 'Distance', lastNotable: 'Most individuals', lastHighlights: SHANNON },
  { id: 'demo+area', csv: withArea(DEMO).join('\n') + '\n', n: { 'life-list-totals': 6, totals: 3, 'key-metrics': 5, breeding: 3, 'notable-outings': 5, 'highlights-records': 4 }, lastTotals: 'Area Covered', lastNotable: 'Most individuals', lastHighlights: SHANNON, truncates: true },
  { id: 'demo-x', csv: withoutCounts(DEMO).join('\n') + '\n', n: { 'notable-outings': 3, 'highlights-records': 3 }, lastTotals: 'Distance', lastNotable: 'Most species', lastHighlights: 'Longest dry spell', short: true },
  // Exports of one made-up checklist draw too little for the default waits
  // (Breeding Stats, Key metrics), so they wait for the card they measure.
  { id: 'one-species', csv: oneChecklist(DEMO).join('\n') + '\n', n: { 'highlights-records': 2 }, lastHighlights: STREAK, short: true, ready: STREAK },
  { id: 'one-spuh', csv: oneChecklist(DEMO, { spuh: true }).join('\n') + '\n', n: { 'highlights-records': 1 }, firstHighlights: STREAK, lastHighlights: STREAK, short: true, ready: STREAK },
]

/** Each strip by the section it sits in and the labels of its first and last
 *  tiles: the strip is the smallest element holding both, which finds it in a
 *  pre-fix build (a grid with no class) exactly as in a fixed one; a strip of
 *  one tile, whose two labels are one, is that label's card's parent. `probe` is
 *  the rem-sized figure the text-scale wait reads: a child of the first tile
 *  and its declared size. A dataset measures the strips its `n` names. */
const stripSpecs = ds => [
  { key: 'life-list-totals', name: 'Life List Totals', section: 'life-list-totals', first: 'Species', last: 'Countries' },
  { key: 'totals', name: 'Totals', section: 'effort-outings', first: 'Time Afield', last: ds.lastTotals },
  { key: 'key-metrics', name: 'Key metrics', section: 'effort-outings', first: 'Average duration', last: 'Species per mile', probe: { child: 0, rem: 1.375 } },
  { key: 'breeding', name: 'Breeding Stats tiers', section: 'breeding-stats', first: 'Confirmed species', last: 'Possible species' },
  { key: 'notable-outings', name: 'Notable outings', section: 'effort-outings', first: 'Longest', last: ds.lastNotable, probe: { child: 1, rem: 1.25 } },
  { key: 'highlights-records', name: 'Highlights & Records', section: 'highlights-records', first: ds.firstHighlights ?? 'Biggest single day', last: ds.lastHighlights, probe: { child: 1, rem: 1.125 } },
].filter(s => s.key in ds.n)

let ebirdBacked = 0
let refusedHosts = 0
let current = DATASETS[0]
function stubBackend(p, req, res) {
  const json = body => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
  if (p === '/settings/files' && req.method === 'GET') {
    json({ ebird: { filename: 'MyEBirdData.csv', uploadedAt: '2026-06-01T00:00:00Z' }, ml: null })
    return true
  }
  if (p === '/settings/files/ebird' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/csv' })
    res.end(current.csv)
    return true
  }
  if (p === '/settings/keys') { json({ ebird: null, openweather: null }); return true }
  if (/^\/(checklists|map|taxonomy|weather|tide|media|barcharts|alerts)(\/|$)/.test(p)) {
    ebirdBacked++
    req.resume(); res.writeHead(404); res.end('not found')
    return true
  }
  if (/^\/(settings|version)(\/|$)/.test(p)) { req.resume(); res.writeHead(404); res.end('not found'); return true }
  return false
}

// ── Checks ───────────────────────────────────────────────────────────────────

const failures = []
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`)
  if (!ok) failures.push(name)
}

// ── In the page ──────────────────────────────────────────────────────────────

/** The page has drawn: two of the engine's own frames, which the slow-frame
 *  rehearsal leaves at full pace (`slowFrames.mjs`). */
const settle = page => page.evaluate(() => new Promise(done => {
  const frame = window.__srRealFrame || requestAnimationFrame
  frame(() => frame(() => done()))
}))

/** Sets the text scale as an inline style on the root (testing.md, v1.0.6) and
 *  waits until a rem-sized figure inside the measured strips tracks it (v1.0.56:
 *  WebKit can update the root before a descendant's rem lengths). */
async function setScale(page, scale) {
  return page.evaluate(s => new Promise(done => {
    document.documentElement.style.setProperty('--sr-text-scale', String(s))
    const frame = window.__srRealFrame || requestAnimationFrame
    let n = 0
    const tick = () => {
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const el = window.__srRemProbe
      const fig = el && el.isConnected ? parseFloat(getComputedStyle(el).fontSize) : NaN
      // The probe is a strip's figure (a Key metrics value, declared 1.375rem,
      // a Notable outings metric, 1.25rem, or a Highlights & Records figure,
      // 1.125rem), set by MEASURE with its size.
      if (Math.abs(root - 16 * s) < 0.6 && Math.abs(fig - 16 * window.__srRemProbeRem * s) < 0.6) return done(true)
      if (++n > 240) return done(false)
      frame(tick)
    }
    frame(tick)
  }), scale)
}

/** Every strip's box, tiles and ink, in the strip's own content-box coordinates. */
const MEASURE = ({ specs }) => {
  const root = document.documentElement
  const rootPx = parseFloat(getComputedStyle(root).fontSize)
  const leafs = (sec, text) => [...sec.querySelectorAll('*')]
    .filter(e => e.childElementCount === 0 && e.textContent.trim() === text && e.getClientRects().length)
  const depth = e => { let d = 0; for (let x = e; x; x = x.parentElement) d++; return d }
  const lca = (a, b) => { let x = a; while (x && !x.contains(b)) x = x.parentElement; return x }
  const length = v => {
    const t = v.trim()
    if (!t) return null
    const m = /^(-?[\d.]+)(px|rem)$/.exec(t)
    return m ? (m[2] === 'rem' ? +m[1] * rootPx : +m[1]) : NaN
  }
  // A text node's extent cut to every box between it and its tile that clips
  // it (a truncated name's span), never to the tile itself.
  const clipFor = (node, tile) => {
    let L = -Infinity, R = Infinity, T = -Infinity, B = Infinity
    for (let e = node.parentElement; e && e !== tile; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      const b = e.getBoundingClientRect()
      if (s.overflowX !== 'visible') { L = Math.max(L, b.left); R = Math.min(R, b.right) }
      if (s.overflowY !== 'visible') { T = Math.max(T, b.top); B = Math.min(B, b.bottom) }
    }
    return { L, R, T, B }
  }
  window.__srStripEls = window.__srStripEls || {}
  let probed = false
  const strips = {}
  for (const s of specs) {
    let box = window.__srStripEls[s.key]
    if (!box || !box.isConnected) {
      box = null
      const sec = document.getElementById(s.section)
      if (!sec) { strips[s.key] = { why: `no #${s.section} on the page` }; continue }
      for (const a of leafs(sec, s.first)) for (const b of leafs(sec, s.last)) {
        // One tile: its label is both leaves, its card the label's parent.
        const c = a === b ? a.parentElement?.parentElement : lca(a, b)
        if (c && (!box || depth(c) > depth(box))) box = c
      }
      if (!box) { strips[s.key] = { why: `"${s.first}" and "${s.last}" are not both on screen` }; continue }
      window.__srStripEls[s.key] = box
    }
    const cs = getComputedStyle(box)
    const r = box.getBoundingClientRect()
    const L = r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)
    const R = r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight)
    const T = r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop)
    const B = r.bottom - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom)
    const kids = [...box.children].filter(t => !t.classList.contains('sr-only') && t.getClientRects().length)
    if (s.probe && kids[0] && !probed) {
      window.__srRemProbe = kids[0].children[s.probe.child]
      window.__srRemProbeRem = s.probe.rem
      probed = true
    }
    let inkOver = 0, inkWho = '', cut = 0
    const tiles = kids.map(t => {
      const q = t.getBoundingClientRect()
      const walk = document.createTreeWalker(t, NodeFilter.SHOW_TEXT)
      let n
      while ((n = walk.nextNode())) {
        if (!n.nodeValue.trim()) continue
        const c = clipFor(n, t)
        const rg = document.createRange()
        rg.selectNodeContents(n)
        for (const k of rg.getClientRects()) {
          if (!k.width) continue
          const l = Math.max(k.left, c.L), r = Math.min(k.right, c.R)
          const top = Math.max(k.top, c.T), bottom = Math.min(k.bottom, c.B)
          if (r <= l || bottom <= top) continue
          const o = Math.max(0, r - q.right, q.left - l, bottom - q.bottom, q.top - top)
          if (o > inkOver) { inkOver = o; inkWho = n.nodeValue.trim().slice(0, 24) }
        }
      }
      // A name cut with an ellipsis: its span is narrower than its text.
      cut += [...t.querySelectorAll('.sr-truncate')].filter(e => e.scrollWidth > e.clientWidth).length
      return { x: q.left - L, y: q.top - T, w: q.width, h: q.height }
    })
    strips[s.key] = {
      W: R - L, H: B - T, tiles, inkOver, inkWho, cut,
      classed: box.classList.contains('sr-tile-strip'),
      minPx: length(cs.getPropertyValue('--sr-tile-min')),
      colGap: parseFloat(cs.columnGap) || 0,
      rowGap: parseFloat(cs.rowGap) || 0,
    }
  }
  return { rootPx, strips }
}

/** Leg 2's structural half: what carries the class, and the grids that must not. */
const SCOPE = () => {
  const strips = Object.values(window.__srStripEls || {})
  const classed = [...document.querySelectorAll('.sr-tile-strip')]
  const inStrip = el => classed.some(s => s.contains(el)) || strips.some(s => s.contains(el))
  const isGrid = el => getComputedStyle(el).display === 'grid'
  const gridsIn = (id, pick = () => true) => {
    const sec = document.getElementById(id)
    return sec ? [...sec.querySelectorAll('*')].filter(e => isGrid(e) && e.getClientRects().length && pick(e)) : []
  }
  const ms = document.querySelector('.sr-ms-grid')
  const named = {
    'milestone badges': ms ? [ms] : [],
    'Frivolous Lists name columns': gridsIn('frivolous-lists', e => e.tagName === 'UL'),
  }
  return {
    classedIsTheStrips: classed.length === strips.length && classed.every(c => strips.includes(c)),
    classed: classed.length,
    strips: strips.length,
    named: Object.fromEntries(Object.entries(named).map(([k, els]) => [k, {
      count: els.length,
      ok: els.length > 0 && els.every(e => isGrid(e) && !e.classList.contains('sr-tile-strip') && !inStrip(e)),
    }])),
  }
}

/** Leg 2's measured half: every visible grid outside the strips (or the
 *  Calendar's month grids), as resolved tracks and child boxes relative to the
 *  grid, so a page that only moved up or down reads the same. */
const FINGERPRINT = ({ selector }) => {
  const strips = Object.values(window.__srStripEls || {})
  const els = selector
    ? [...document.querySelectorAll(selector)]
    : [...document.querySelectorAll('[id]')].filter(s => s.tabIndex === -1)
      .flatMap(s => [...s.querySelectorAll('*')].filter(e => getComputedStyle(e).display === 'grid'))
  const out = []
  for (const g of els) {
    if (!g.getClientRects().length || strips.some(s => s === g || s.contains(g))) continue
    const r = g.getBoundingClientRect()
    const kids = [...g.children].filter(k => k.getClientRects().length).map(k => {
      const q = k.getBoundingClientRect()
      return [q.left - r.left, q.top - r.top, q.width, q.height].map(v => v.toFixed(2)).join(',')
    })
    out.push({ where: g.closest('[id]')?.id ?? '', tracks: getComputedStyle(g).gridTemplateColumns, w: r.width.toFixed(2), kids: kids.join(' ') })
  }
  return out
}

/** Whether a selector's text draws the stack's first face (testing.md, v1.0.77). */
const FACE_TEST = ({ sel, first }) => {
  const el = document.querySelector(sel)
  if (!el) return null
  const cs = getComputedStyle(el)
  const width = family => {
    const s = document.createElement('span')
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px'
    s.style.fontWeight = cs.fontWeight; s.style.fontSize = '32px'; s.style.fontFamily = family
    s.textContent = 'Average duration 0123456789'
    document.body.appendChild(s)
    const w = s.getBoundingClientRect().width
    s.remove()
    return w
  }
  const own = width(cs.fontFamily), overSerif = width(`'${first}', serif`), overMono = width(`'${first}', monospace`)
  const available = Math.abs(overSerif - overMono) < 0.01
  return { available, drawn: available && Math.abs(own - overSerif) < 0.01 }
}

async function fontStack() {
  const html = await readFile(join(DIST, 'index.html'), 'utf8')
  let css = ''
  for (const m of html.matchAll(/href="\/(assets\/[^"]+\.css)"/g)) css += await readFile(join(DIST, m[1]), 'utf8')
  const m = /--font-sans:\s*(["'])([^"']+)\1\s*,([^;}]+)/.exec(css)
  if (!m) throw new Error('the built stylesheet carries no --font-sans that names a family first')
  return { first: m[2], rest: m[3].trim() }
}

// ── The arithmetic the checks hold the page to ───────────────────────────────

/** The row sizes a strip of n tiles may take: n, ceil(n/2), ceil(n/3), 1. */
const chainOf = n => [...new Set([n, Math.ceil(n / 2), Math.ceil(n / 3), 1])]
const rowsFor = (n, k) => { const rows = []; for (let left = n; left > 0; left -= k) rows.push(Math.min(k, left)); return rows }

/** The fullest row the tile minimum allows, and whether the box sits within 1px
 *  of a threshold (where either answer is right). */
function expected(n, W, minPx, gap) {
  const chain = chainOf(n)
  const T = k => k * (minPx + gap) - gap
  const k = chain.find(c => T(c) <= W) ?? 1
  return { k, rows: rowsFor(n, k), near: chain.some(c => c > 1 && Math.abs(W - T(c)) < 1) }
}

/** Groups the tiles into rows and finds the largest way the rows fail to cover
 *  the box: a row short of either edge, a gap other than the strip's own, a
 *  tile shorter than its row, or a first or last row off the box's edge. */
function analyse(st) {
  const rows = []
  for (const t of [...st.tiles].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const row = rows.find(r => Math.abs(r.y - t.y) < 1)
    if (row) row.tiles.push(t)
    else rows.push({ y: t.y, tiles: [t] })
  }
  rows.sort((a, b) => a.y - b.y)
  for (const r of rows) r.tiles.sort((a, b) => a.x - b.x)
  let worst = 0, why = ''
  const note = (v, w) => { if (v > worst) { worst = v; why = w } }
  rows.forEach((row, i) => {
    const first = row.tiles[0], last = row.tiles[row.tiles.length - 1]
    note(Math.abs(first.x), `row ${i + 1} starts ${first.x.toFixed(2)}px from the left edge`)
    note(Math.abs(st.W - (last.x + last.w)), `row ${i + 1} ends ${(st.W - (last.x + last.w)).toFixed(2)}px from the right edge`)
    for (let j = 1; j < row.tiles.length; j++) {
      const a = row.tiles[j - 1], b = row.tiles[j]
      const g = b.x - (a.x + a.w)
      note(Math.abs(g - st.colGap), `row ${i + 1} has a ${g.toFixed(2)}px gap against ${st.colGap}px`)
    }
    const top = Math.min(...row.tiles.map(t => t.y)), bottom = Math.max(...row.tiles.map(t => t.y + t.h))
    for (const t of row.tiles) note(bottom - (t.y + t.h) + (t.y - top), `a tile in row ${i + 1} is ${(bottom - top - t.h).toFixed(2)}px shorter than its row`)
    if (i === 0) note(Math.abs(top), `the first row starts ${top.toFixed(2)}px down`)
    else {
      const prev = Math.max(...rows[i - 1].tiles.map(t => t.y + t.h))
      note(Math.abs(top - prev - st.rowGap), `rows ${i} and ${i + 1} are ${(top - prev).toFixed(2)}px apart against ${st.rowGap}px`)
    }
    if (i === rows.length - 1) note(Math.abs(st.H - bottom), `the last row ends ${(st.H - bottom).toFixed(2)}px above the bottom`)
  })
  return { sizes: rows.map(r => r.tiles.length), rows, fillOver: worst, fillWhy: why }
}

// ── Leg 1 ────────────────────────────────────────────────────────────────────

async function openStatistics(page, base, ds) {
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  const layer = setupDialog(page)
  if (await layer.waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false)) await dismissSetup(layer)
  await selectTab(page, 'Statistics')
  if (ds.ready) {
    await page.locator('#highlights-records').getByText(ds.ready, { exact: true }).waitFor({ timeout: 90_000 })
    return
  }
  await page.locator('#breeding-stats').getByText('Confirmed species', { exact: true }).waitFor({ timeout: 90_000 })
  await page.locator('#effort-outings').getByText('Species per mile', { exact: true }).waitFor({ timeout: 30_000 })
}

/** One engine, one face, one dataset: both step orders (the scale set first
 *  only, on a short sweep), every strip the dataset names. */
async function sweep(page, tag, ds, totals) {
  const specs = stripSpecs(ds)
  const per = Object.fromEntries(specs.map(s => [s.key, {
    measured: 0, wrongCount: 0, scaleMiss: 0,
    fill: { fail: 0, worst: 0, first: '' },
    balance: { fail: 0, first: '' },
    fullest: { fail: 0, skipped: 0, first: '' },
    ink: { fail: 0, worst: 0, first: '' },
    seen: new Set(),
    lltOneRow: { measured: 0, fail: 0 },
    ink320x2: null,
    cut: 0,
    classed: false,
    // The widest box seen, against the narrowest row of k tiles: an
    // arrangement no measured box could hold is stated, not required.
    roomiest: { W: 0, need: {} },
  }]))
  const configs = []
  // The short sweep (one strip, one more arrangement chain) keeps the run
  // inside its budget: every 40px with the scale set first.
  for (const scale of SCALES) for (const width of ds.short ? WIDTHS_SCALE_LAST : WIDTHS) configs.push({ width, scale, order: 'scale-first' })
  if (!ds.short) for (const width of WIDTHS_SCALE_LAST) for (const scale of SCALES) configs.push({ width, scale, order: 'scale-last' })

  let lastScale = null, lastWidth = null, tracked = true
  // Locate the strips (and the rem probe) at the current layout first.
  await page.evaluate(MEASURE, { specs })
  for (const c of configs) {
    if (c.order === 'scale-first') {
      if (c.scale !== lastScale) { tracked = await setScale(page, c.scale); lastScale = c.scale }
      await page.setViewportSize({ width: c.width, height: 900 })
      lastWidth = c.width
    } else {
      if (c.width !== lastWidth) { await page.setViewportSize({ width: c.width, height: 900 }); lastWidth = c.width; await settle(page) }
      tracked = await setScale(page, c.scale); lastScale = c.scale
    }
    await settle(page)
    const m = await page.evaluate(MEASURE, { specs })
    // The scale applied: the root reads it and a rem-sized figure tracked it.
    const scaleOk = tracked && Math.abs(m.rootPx - 16 * c.scale) < 0.6
    for (const s of specs) {
      const p = per[s.key], st = m.strips[s.key]
      const at = `${c.width}px @${c.scale}x (${c.order})`
      if (!st || st.why) { p.wrongCount++; if (!p.fill.first) p.fill.first = `${at}: ${st?.why}`; continue }
      if (!scaleOk) { p.scaleMiss++; continue }
      const n = ds.n[s.key]
      if (st.tiles.length !== n) { p.wrongCount++; continue }
      p.measured++
      if (st.classed) p.classed = true
      if (st.cut > 0) p.cut++
      const a = analyse(st)
      p.seen.add(a.sizes.join('+'))
      if (a.fillOver > 0.5) { p.fill.fail++; if (!p.fill.first) p.fill.first = `${at}: ${a.fillWhy} [rows ${a.sizes.join('+')}]` }
      p.fill.worst = Math.max(p.fill.worst, a.fillOver)
      const chain = chainOf(n)
      const balanced = chain.includes(a.sizes[0])
        && a.sizes.every((v, i) => i === 0 || v <= a.sizes[i - 1])
        && Math.max(...a.sizes) - Math.min(...a.sizes) <= 1
      if (!balanced) { p.balance.fail++; if (!p.balance.first) p.balance.first = `${at}: rows ${a.sizes.join('+')}` }
      if (st.W > p.roomiest.W) p.roomiest.W = st.W
      if (st.minPx === null || !Number.isFinite(st.minPx)) {
        p.fullest.fail++
        if (!p.fullest.first) p.fullest.first = `${at}: the strip declares no readable --sr-tile-min`
      } else {
        const e = expected(n, st.W, st.minPx, st.colGap)
        for (const k of chainOf(n)) {
          const need = k * (st.minPx + st.colGap) - st.colGap
          p.roomiest.need[k] = Math.min(p.roomiest.need[k] ?? Infinity, need)
        }
        const narrow = a.rows.some(r => r.tiles.length > 1 && r.tiles.some(t => t.w < st.minPx - 0.5))
        if (e.near) p.fullest.skipped++
        else if (a.sizes.join('+') !== e.rows.join('+') || narrow) {
          p.fullest.fail++
          if (!p.fullest.first) p.fullest.first = `${at}: rows ${a.sizes.join('+')} where the ${st.W.toFixed(1)}px box and a ${st.minPx}px minimum give ${e.rows.join('+')}${narrow ? ', a tile under the minimum' : ''}`
        }
      }
      p.ink.worst = Math.max(p.ink.worst, st.inkOver)
      if (st.inkOver > 0.5) { p.ink.fail++; if (!p.ink.first) p.ink.first = `${at}: "${st.inkWho}" ${st.inkOver.toFixed(2)}px outside its tile` }
      if (s.key === 'life-list-totals' && c.width >= 1200 && c.scale === 1) {
        p.lltOneRow.measured++
        if (a.sizes.join('+') !== String(n)) p.lltOneRow.fail++
      }
      if (c.width === 320 && c.scale === 2 && c.order === 'scale-first') p.ink320x2 = st.inkOver
    }
  }

  for (const s of specs) {
    const p = per[s.key], n = ds.n[s.key]
    const name = `${tag} ${ds.id} ${s.name} (${n} tile${n === 1 ? '' : 's'})`
    check(`${name}: every configuration was measured`,
      p.measured === configs.length,
      `${p.measured}/${configs.length}${p.wrongCount ? `, ${p.wrongCount} without ${n} tiles` : ''}${p.scaleMiss ? `, ${p.scaleMiss} where the scale did not apply` : ''}`)
    check(`${name}: every row fills the box, no empty cell`, p.fill.fail === 0 && p.measured > 0,
      p.fill.fail === 0 ? `worst ${p.fill.worst.toFixed(2)}px` : `${p.fill.fail}/${p.measured} over; first ${p.fill.first}`)
    check(`${name}: rows are balanced`, p.balance.fail === 0 && p.measured > 0,
      p.balance.fail === 0 ? `arrangements ${[...p.seen].join(', ')}` : `${p.balance.fail}/${p.measured} unbalanced; first ${p.balance.first}`)
    check(`${name}: each row is the fullest the tile minimum allows`, p.fullest.fail === 0 && p.measured > p.fullest.skipped,
      p.fullest.fail === 0 ? `${p.measured - p.fullest.skipped} held, ${p.fullest.skipped} within 1px of a threshold` : `${p.fullest.fail}/${p.measured}; first ${p.fullest.first}`)
    check(`${name}: every figure and label stays inside its tile`, p.ink.fail === 0 && p.measured > 0,
      p.ink.fail === 0 ? `worst ${p.ink.worst.toFixed(2)}px` : `${p.ink.fail}/${p.measured} over; first ${p.ink.first}`)
    // One per row is always required; a fuller row only where some measured
    // box was at least 1px wider than that row's tiles need at their minimum
    // (the smallest, at 100% text). Five Notable outings cards never fit one
    // row: the section's box stays narrower than five minimums at every width.
    // A strip of one tile has the one arrangement, which is enough.
    const room = k => k === 1 || p.roomiest.W >= (p.roomiest.need[k] ?? Infinity) + 1
    const want = chainOf(n).filter(room).map(k => rowsFor(n, k).join('+'))
    const never = chainOf(n).filter(k => !room(k)).map(k => `${rowsFor(n, k).join('+')} (the box reaches ${p.roomiest.W.toFixed(1)}px, ${Number.isFinite(p.roomiest.need[k]) ? `${k} tiles need ${p.roomiest.need[k].toFixed(1)}px` : 'and the strip declares no readable --sr-tile-min'})`)
    const missing = want.filter(w => !p.seen.has(w))
    check(`${name}: the sweep reached every arrangement the box allows`, missing.length === 0 && (want.length > 1 || n === 1),
      `${missing.length === 0 ? want.join(', ') : `never saw ${missing.join(', ')}`}${never.length ? `; no box could hold ${never.join(', ')}` : ''}`)
    if (s.key === 'life-list-totals') {
      check(`${name}: all six on one row from 1200px at 100%`, p.lltOneRow.measured > 0 && p.lltOneRow.fail === 0,
        `${p.lltOneRow.measured - p.lltOneRow.fail}/${p.lltOneRow.measured} widths`)
    }
    if (s.key === 'breeding' || s.key === 'highlights-records') {
      const v = p.ink320x2
      check(`${name}: ${s.key === 'breeding' ? 'the tier labels stay inside their tiles' : 'every card\'s text stays inside its card'} at 320px and 200%`, v !== null && v <= 0.5,
        v === null ? 'not measured' : `ink ${v.toFixed(2)}px outside`)
    }
    if (s.key === 'notable-outings' && ds.truncates) {
      check(`${name}: the long place name truncates inside its card`, p.cut > 0,
        `cut with an ellipsis in ${p.cut}/${p.measured} configurations, its visible text inside the card in every one (the ink check)`)
    }
    // What --expect-broken asks of a strip still drawn without the class.
    const t = totals.strip[s.key] ??= { unclassed: false, fill: 0, balance: 0, breedingInk: [] }
    if (p.measured > 0 && !p.classed) t.unclassed = true
    t.fill += p.fill.fail
    t.balance += p.balance.fail
    if (s.key === 'breeding') t.breedingInk.push(p.ink320x2)
    totals.configs += p.measured
  }
}

// ── Leg 2, measured: the grids this change must not move ─────────────────────

const AB_WIDTHS = [320, 390, 641, 800, 1100, 1440]
const AB_SCALES = [1, 2]

async function fingerprints(type, base, specs) {
  const browser = await type.launch()
  try {
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } })
    await ctx.route('**/*', r => (new URL(r.request().url()).origin === base ? r.continue() : (refusedHosts++, r.abort())))
    const page = await ctx.newPage()
    current = DATASETS[0]
    await openStatistics(page, base, current)
    await page.evaluate(MEASURE, { specs })
    const out = {}
    const take = async (tab, selector) => {
      for (const scale of AB_SCALES) {
        await setScale(page, scale)
        for (const width of AB_WIDTHS) {
          await page.setViewportSize({ width, height: 900 })
          await settle(page)
          await page.waitForTimeout(150)
          await settle(page)
          out[`${tab} ${width}px @${scale}x`] = await page.evaluate(FINGERPRINT, { selector })
        }
      }
    }
    await take('Statistics', null)
    await setScale(page, 1)
    await selectTab(page, 'Calendar')
    await page.locator('.sr-cal-months').first().waitFor({ timeout: 60_000 })
    await take('Calendar', '.sr-cal-months')
    return out
  } finally {
    await browser.close()
  }
}

function compare(a, b) {
  let grids = 0, differ = 0, first = ''
  for (const key of Object.keys(a)) {
    const x = a[key], y = b[key] ?? []
    if (x.length !== y.length) { differ++; if (!first) first = `${key}: ${x.length} grids against ${y.length}`; continue }
    x.forEach((g, i) => {
      grids++
      const h = y[i]
      if (g.where !== h.where || g.tracks !== h.tracks || g.w !== h.w || g.kids !== h.kids) {
        differ++
        if (!first) first = `${key} #${g.where}: ${g.tracks === h.tracks ? 'child boxes' : `tracks ${g.tracks} against ${h.tracks}`}`
      }
    })
  }
  return { grids, differ, first }
}

// ── Run ──────────────────────────────────────────────────────────────────────

const STACK = await fontStack()
console.log(`stat tile strips (mode: expect-${MODE}); font stack ${STACK.first}, ${STACK.rest}; asked for ${ASK_FIRST ? STACK.first : 'no face'}${process.env.SR_VERIFY_FACE_DIR ? ' (served from SR_VERIFY_FACE_DIR)' : ''}`)
console.log(`${WIDTHS.length} widths ${WIDTHS[0]} to ${WIDTHS[WIDTHS.length - 1]}px scale first, ${WIDTHS_SCALE_LAST.length} scale last, at ${SCALES.map(s => `${s * 100}%`).join(' / ')}`)
if (slowBanner()) console.log(slowBanner())
const { base, close } = await serveDist(DIST, { routes: stubBackend, fallback: 'index' })
const baseline = BASELINE ? await serveDist(resolve(BASELINE), { routes: stubBackend, fallback: 'index' }) : null
const totals = { configs: 0, strip: {} }
const started = Date.now()
const FALLBACK_CSS = `:root { --font-sans: ${STACK.rest} !important; }`
try {
  for (const [engine, type] of [['chromium', chromium], ['webkit', webkit]]) {
    if (ONLY_ENGINE && ONLY_ENGINE !== engine) continue
    const browser = await type.launch()
    try {
      await slowCheck(engine, { browser, url: base })
      for (const ds of DATASETS) {
        current = ds
        const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } })
        await ctx.route('**/*', r => (new URL(r.request().url()).origin === base ? r.continue() : (refusedHosts++, r.abort())))
        const page = await ctx.newPage()
        await openStatistics(page, base, ds)
        const face = await page.evaluate(FACE_TEST, { sel: '#highlights-records', first: STACK.first })
        const has = face?.available === true
        if (!has) console.log(`MEASURE ${engine} face: ${STACK.first} is not available here${ASK_FIRST ? ', though the run was asked for it' : ', and the run was not asked for it'}, so the sweep measured the fallback only`)
        const passes = has && FALLBACK_SHIPPED ? ['first', 'fallback'] : ['first']
        for (const pass of passes) {
          const style = pass === 'fallback' ? await page.addStyleTag({ content: FALLBACK_CSS }) : null
          await settle(page)
          const f = await page.evaluate(FACE_TEST, { sel: '#highlights-records', first: STACK.first })
          const drew = f?.drawn ? STACK.first : 'the fallback'
          console.log(`MEASURE ${engine} face ${pass}: ${drew} (${pass === 'first' ? `stack ${STACK.first}, ${STACK.rest}` : `stack ${STACK.rest}`})`)
          if (pass === 'first' && ASK_FIRST) check(`${engine} ${ds.id}: the sweep drew ${STACK.first}, the face the run was asked for`, f?.drawn === true)
          if (pass === 'fallback') check(`${engine} ${ds.id}: the fallback sweep drew the fallback, not ${STACK.first}`, f?.drawn === false)
          await sweep(page, `${engine} ${pass === 'first' && f?.drawn ? STACK.first : 'fallback'}`, ds, totals)
          if (style) { await style.evaluate(e => e.remove()); await settle(page) }
        }
        if (ds === DATASETS[0]) {
          await setScale(page, 1)
          await page.setViewportSize({ width: 1100, height: 900 })
          await settle(page)
          const sc = await page.evaluate(SCOPE)
          const want = stripSpecs(ds).length
          check(`${engine}: exactly the ${want} strips carry .sr-tile-strip`, sc.classedIsTheStrips && sc.strips === want,
            `${sc.classed} carry it, ${sc.strips} strips found`)
          for (const [name, v] of Object.entries(sc.named)) {
            check(`${engine}: the ${name} are still a grid outside every strip`, v.ok, `${v.count} found`)
          }
        }
        await ctx.close()
      }
    } finally {
      await browser.close()
    }
    if (baseline) {
      const specs = stripSpecs(DATASETS[0])
      const fixed1 = await fingerprints(type, base, specs)
      const fixed2 = await fingerprints(type, base, specs)
      const before = await fingerprints(type, baseline.base, specs)
      const control = compare(fixed1, fixed2)
      check(`${engine}: noise control, the fixed build measured twice reads the same`, control.differ === 0,
        `${control.grids} grid readings, ${control.differ} differ${control.first ? `; first ${control.first}` : ''}`)
      const ab = compare(fixed1, before)
      check(`${engine}: every other grid on Statistics and the Calendar's months measure as in the baseline build`,
        ab.differ === 0 && ab.grids > 0,
        `${ab.grids} grid readings at ${AB_WIDTHS.length} widths x ${AB_SCALES.length} scales, ${ab.differ} differ${ab.first ? `; first ${ab.first}` : ''}`)
    }
  }
} finally {
  await close()
  if (baseline) await baseline.close()
}

console.log('')
console.log(`MEASURE ${totals.configs} strip readings; eBird-backed requests answered here: ${ebirdBacked}; other hosts refused in the browser: ${refusedHosts}; ${Math.round((Date.now() - started) / 1000)} s`)
if (MODE === 'fixed') {
  console.log(failures.length === 0 ? 'ALL CHECKS PASSED' : `FAILURES (${failures.length}): ${failures.join(' | ')}`)
  process.exit(failures.length === 0 ? 0 : 1)
} else {
  // The pre-fix build must show the defects themselves, not just any failure:
  // each strip it still draws without the class shows that strip's own defect.
  const DEFECT = {
    'life-list-totals': ['an empty cell', t => t.fill > 0],
    totals: ['an empty cell', t => t.fill > 0],
    'key-metrics': ['an empty cell', t => t.fill > 0],
    breeding: ['a label past its tile at 320px and 200%', t => t.breedingInk.some(v => v !== null && v > 0.5)],
    'notable-outings': ['an uneven wrap', t => t.balance > 0],
    'highlights-records': ['an uneven wrap and an empty cell', t => t.balance > 0 && t.fill > 0],
  }
  const verdicts = Object.entries(totals.strip).map(([key, t]) => {
    const [defect, seen] = DEFECT[key]
    const state = !t.unclassed ? 'carries the class, nothing asked' : seen(t) ? `showed ${defect}` : `did NOT show ${defect}`
    console.log(`expect-broken ${key}: ${state} (fill failures ${t.fill}, unbalanced ${t.balance}${key === 'breeding' ? `, ink at 320px @200% ${t.breedingInk.map(v => v?.toFixed(2)).join(', ')}` : ''})`)
    return { key, defect, unclassed: t.unclassed, seen: seen(t) }
  })
  const asked = verdicts.filter(v => v.unclassed)
  const ok = asked.length > 0 && asked.every(v => v.seen)
  console.log(ok
    ? `HARNESS DISCRIMINATES: ${failures.length} check(s) failed on the pre-fix build; ${asked.map(v => `${v.key} showed ${v.defect}`).join('; ')}`
    : asked.length === 0
      ? 'HARNESS IS VACUOUS: every strip in this build already carries the class, so it is not a pre-fix build'
      : `HARNESS IS VACUOUS: ${asked.filter(v => !v.seen).map(v => `${v.key} did not show ${v.defect}`).join('; ')}`)
  process.exit(ok ? 0 : 1)
}
