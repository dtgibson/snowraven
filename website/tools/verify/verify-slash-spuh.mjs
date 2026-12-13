// Real-engine verification for Species Detail's Slashes and spuhs control and
// its Potential Slash Reports figure (spuh-and-slash-reports schema 12.7; QA-45,
// QA-46, QA-49, QA-50, and the measurements design-spec section 11 left owed).
// jsdom has no layout, no accessibility tree and no tab order, so these claims
// live here:
//
//   1. THE LAYOUT (QA-50), at 320x640 with 200% text and at 393, 768 and 1280px
//      with 100%, with the panel open and a species showing a two-slash figure:
//      no text ink of the control, the panel or the card is past its own box or
//      the viewport, no text runs into its neighbour, a bird name breaks only
//      after a slash, a space or a hyphen (never between two letters), and the
//      page does not scroll sideways; on the
//      phone tier the three controls are one height (D-09); and the four sizes taken from the mockup's container are read
//      against the real one (the panel head and foot at 96ch, the card's
//      sentence at 62ch, its breakdown at 36rem), each printed as a MEASURE line
//      and held to its cap and its container.
//   2. THE WRAP POINT: above the phone tier the window is swept at 100% and 200%
//      text, and the widths where the third control drops to a second line are
//      printed; at every width its label keeps one line inside its control (it
//      never shrinks its label, design-spec section 5).
//   3. THE TREE AND THE KEYBOARD (QA-45, QA-49, D-09), at 1280 and 393px: the
//      control is a button with its expanded state that a real Tab reaches; both
//      groups are named lists; each row is one button whose name holds its bird
//      name, its count and (when unrecognized) the mark's words once each; Tab
//      reaches every row in order; Escape on a row or the control closes the
//      panel and puts focus on the control; a keyboard pick and a breakdown link
//      each put focus on the detail region itself (element identity, never "not
//      body"), with Show all forms on; the picked row reads aria-current on
//      reopening; every id and IDREF is index-keyed; and the figure reads the
//      fixture's numbers in each engine.
//   4. THE NETWORK (QA-46): the record's chunk is fetched once, from the app's
//      own origin, when the tab is ready, and is not preloaded by index.html;
//      opening and closing the panel issue no request at all; a pick, the figure
//      and a breakdown link reach no host and no backend path that the same
//      selections made through the species selector did not.
//   5. THE LONG PANEL: every name the record holds plus 258 unrecognized ones
//      (2,037 rows listed, the extreme schema section 8 names, and the omitted-
//      reports line), counted in the DOM; the open, re-render, close and reopen
//      costs are printed and not asserted, since they are wall-clock readings.
//      Then the same panel with its 256 unrecognized names built of slashes
//      (security L-1): every row with no more slashes than a published slash
//      can hold draws one break per slash and every other row draws none,
//      counted in the DOM; its node count and costs are printed beside the
//      long panel's.
//
// THE FACE (testing.md, v1.0.75 and v1.0.77): legs 1 and 2 name the face they
// measured. Asked for the stack's first face (CI, `SR_VERIFY_FACE_DIR`, which
// `serveDist.mjs` serves, or `--face=first`), a leg drawn in another face fails;
// on a Mac that has the first face, both legs run again in the fallback (the
// stack without its first family, which is SF there).
//
// HERMETIC: the dist is served with a stubbed backend that answers the stored-
// file routes from a generated backup (the synthetic demo dataset, which already
// holds a few slash and spuh rows, plus the made-up rows below) and no key, and
// every other backend path with a 404, so nothing is forwarded to eBird; every
// host but the served one is refused in the browser. Both are counted.
//
// `--expect-broken` forces one defect per leg (a label and a name that cannot
// wrap in a panel wider than a phone, a capped sentence uncapped, a breakdown
// name that breaks between any two letters; a control that
// shrinks its label; a toggle that loses aria-expanded and a detail region that
// sheds focus; a request on opening the panel; most of the long panel's rows
// hidden), and the run must then see every leg fail.
//
//   node verify-slash-spuh.mjs [dist] [--expect-broken] [--face=first] [--engine=chromium|webkit]

import { readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serveDist } from './serveDist.mjs'
import { requirePlaywright } from './playwright.mjs'
import { dismissSetup, setupDialog } from './dismissWelcome.mjs'
import { slowPlaywright, slowBanner, slowCheck } from './slowFrames.mjs'
import { selectTab } from '../capture-lib.mjs'
import { buildDemoData } from '../gen-demo-data.mjs'

const { chromium, webkit } = slowPlaywright(requirePlaywright())
const DIST = resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? process.env.SR_VERIFY_DIST
  ?? fileURLToPath(new URL('../../../frontend/dist/', import.meta.url)))
const MODE = process.argv.includes('--expect-broken') ? 'broken' : 'fixed'
const ASK_FIRST = process.env.CI === 'true' || Boolean(process.env.SR_VERIFY_FACE_DIR) || process.argv.includes('--face=first')
const FALLBACK_SHIPPED = process.platform === 'darwin'
const ONLY_ENGINE = (process.argv.find(a => a.startsWith('--engine=')) ?? '').slice('--engine='.length) || null
// A misspelt engine would run no engine at all and read green over nothing.
if (ONLY_ENGINE && !['chromium', 'webkit'].includes(ONLY_ENGINE)) throw new Error(`--engine= takes chromium or webkit, not ${ONLY_ENGINE}`)
const RECORD = JSON.parse(await readFile(fileURLToPath(new URL('../../../frontend/src/assets/ebird-slash-spuh.json', import.meta.url)), 'utf8'))

// -- The synthetic backups ---------------------------------------------------------
// Public eBird taxonomy names, made-up counts and dates, made-up submission ids in
// the S9 range above the demo generator's own (which counts up from S9000000000),
// at a made-up place. Nothing comes from any stored backup.

const q = s => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
let serial = 0
function row(common, sci, i) {
  return [`S9${String(800000 + serial++).padStart(9, '0')}`, common, sci, '', '1', 'US-NY', 'Kings', 'L7900001', 'Demo marsh by the long river walk',
    '40.66', '-73.97', `2025-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 27)).padStart(2, '0')}`, '07:30 AM', 'Traveling', '60', '1', '1', '', '1', '', '', '', ''].map(q).join(',')
}
// Two slashes on Red-eyed Vireo and two on American Herring Gull (one a five-
// species complex), eBird's longest three-way slash, a spuh with a long word, a
// second spuh, and one made-up slash the app cannot recognize.
const EXTRA = [
  ['Philadelphia/Red-eyed Vireo', 'Vireo philadelphicus/olivaceus', 2],
  ['Red-eyed/Yellow-green Vireo', 'Vireo olivaceus/flavoviridis', 1],
  ['Herring complex/Lesser Black-backed Gull', 'Larus argentatus/fuscus', 1],
  ['American Herring/Iceland Gull', 'Larus smithsonianus/glaucoides', 2],
  ['Shining-green/Sapphire-throated/Sapphire-bellied Hummingbird', 'Chrysuronia sp.', 1],
  ['beardless-tyrannulet sp.', 'Camptostoma sp.', 1],
  ['Empidonax sp.', 'Empidonax sp.', 2],
  ['Example/Sample Warbler', 'Exempla/Specimena sp.', 1],
]
const UNRECOGNIZED = new Set(['Example/Sample Warbler'])
const DEMO = buildDemoData().ebirdCsv
const CSV = DEMO + EXTRA.flatMap(([c, s, n]) => Array.from({ length: n }, (_, i) => row(c, s, i))).join('\n') + '\n'

// The panel this backup must list, read off the backup itself: every distinct
// name holding a slash, and every one ending " sp.", with its row count.
const tally = new Map()
for (const line of CSV.split('\n').slice(1)) {
  const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)
  const name = (cells?.[1] ?? '').replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')
  if (name.includes('/') || name.endsWith(' sp.')) tally.set(name, (tally.get(name) ?? 0) + 1)
}
const GROUPS = {
  Slashes: [...tally].filter(([n]) => n.includes('/')),
  Spuhs: [...tally].filter(([n]) => !n.includes('/')),
}
const NAME_TOTAL = tally.size
const FIGURES = {
  'Red-eyed Vireo': { total: 3, lines: [['Philadelphia/Red-eyed Vireo', 2], ['Red-eyed/Yellow-green Vireo', 1]] },
  'American Herring Gull': { total: 3, lines: [['American Herring/Iceland Gull', 2], ['Herring complex/Lesser Black-backed Gull', 1]] },
}

// The long backup: every name the record holds once, and 258 made-up slashes,
// two past the 256 the list holds, so the omitted line reads "2 more reports".
const merged = n => { const i = n.indexOf('('); return (i >= 0 ? n.slice(0, i) : n).trim() }
const recordNames = [...RECORD.slashes.map(s => s[0]), ...RECORD.spuhs]
const LONG_UNRECOGNIZED = 258
const LONG_CSV = DEMO
  + recordNames.map((n, i) => row(n, '', i)).join('\n') + '\n'
  + Array.from({ length: LONG_UNRECOGNIZED }, (_, i) => row(`Sample${String(i).padStart(3, '0')}/Example${String(i).padStart(3, '0')} Warbler`, '', i)).join('\n') + '\n'
const LONG_ROWS = new Set(recordNames.map(merged)).size + 256
// The slash flood (security L-1): the same record names and 256 unrecognized
// names at the 256-code-unit guard, built of slashes. 256 slashes fit in one
// such name; the other 255 hold 255 slashes and one letter, each at a different
// place, so all 256 are distinct and all are listed.
const FLOOD_NAMES = ['/'.repeat(256), ...Array.from({ length: 255 }, (_, i) => `${'/'.repeat(i)}a${'/'.repeat(255 - i)}`)]
const FLOOD_CSV = DEMO
  + recordNames.map((n, i) => row(n, '', i)).join('\n') + '\n'
  + FLOOD_NAMES.map((n, i) => row(n, '', i)).join('\n') + '\n'
/** The most slashes a name keeps its breaks with: SLASH_MEMBERS_MAX - 1, the
 *  app's `slashBreaksAllowed`, read here as the generator's constant. */
const BREAKS_MAX_SLASHES = (await import('../../../scripts/lib/ebirdSlashSpuhDerive.mjs')).SLASH_MEMBERS_MAX - 1

let servedCsv = CSV
const ebirdBacked = []
const stubSeen = { armed: false, paths: [] }
function stubBackend(p, req, res) {
  if (stubSeen.armed) stubSeen.paths.push(`${req.method} ${p}`)
  const json = body => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
  if (p === '/settings/files' && req.method === 'GET') { json({ ebird: { filename: 'MyEBirdData.csv', uploadedAt: '2026-06-01T00:00:00Z' }, ml: null }); return true }
  if (p === '/settings/files/ebird' && req.method === 'GET') { res.writeHead(200, { 'content-type': 'text/csv' }); res.end(servedCsv); return true }
  if (p === '/settings/keys') { json({ ebird: null, openweather: null }); return true }
  if (p.startsWith('/map') || p.startsWith('/checklists') || p.startsWith('/taxonomy')) ebirdBacked.push(`${req.method} ${p}`)
  if (p.startsWith('/settings/') || p.startsWith('/weather') || p.startsWith('/tide') || p.startsWith('/map') || p.startsWith('/media')
      || p.startsWith('/taxonomy') || p.startsWith('/checklists') || p.startsWith('/version')) { req.resume(); res.writeHead(404); res.end('not found'); return true }
  return false
}
let refusedHosts = 0

// -- The forced defects of --expect-broken, one or more per leg -------------------

const BREAK_LAYOUT = '[data-sls] .sr-ssx-label, .sr-ssp-row .sr-sl-row-name { white-space: nowrap !important; }'
  + ' .sr-ssp-panel { min-width: 700px !important; } .sr-psf-note { max-width: none !important; }'
  + ' .sr-psf-name { word-break: break-all !important; }'
const BREAK_WRAP = '[data-sls] .sr-ssx-toggle { max-width: 96px !important; }'
const BREAK_TREE = `new MutationObserver(() => { for (const t of document.querySelectorAll('[data-sls] .sr-ssx-toggle[aria-expanded]')) t.removeAttribute('aria-expanded') })
  .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-expanded'] });
  document.addEventListener('focusin', e => { if (e.target.matches?.('.sr-sd-detail')) e.target.blur() }, true)`
const BREAK_NETWORK = `document.addEventListener('click', e => { if (e.target.closest?.('[data-sls] .sr-ssx-toggle')) fetch('/settings/qa-forced-request') }, true)`
const BREAK_LONG = '.sr-ssp-panel .sr-ssx-list li:nth-child(n+300) { display: none !important; }'

// -- Measurement --------------------------------------------------------------------

const failures = []
const LEG_NAMES = ['the layout', 'the wrap point', 'the tree and the keyboard', 'the network', 'the long panel']
const legMeasured = [0, 0, 0, 0, 0], legFailures = [0, 0, 0, 0, 0]
function check(leg, name, ok, detail = '') {
  legMeasured[leg - 1]++
  if (!ok) legFailures[leg - 1]++
  if (MODE === 'broken' && ok) return
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`)
  if (!ok && MODE === 'fixed') failures.push(name)
}
// The page has drawn: two of the engine's own frames, which the slow-frame
// rehearsal leaves at full pace (`slowFrames.mjs`).
const settle = page => page.evaluate(() => new Promise(r => { const f = window.__srRealFrame || requestAnimationFrame; f(() => f(r)) }))
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const SD = '#panel-species-detail'
const TOGGLE = `${SD} [data-sls] .sr-ssx-toggle`
const PANEL = `${SD} .sr-ssp-panel`
/** The panel is in the page and its 200 ms entrance (a translate and a 0.985
 *  scale, which would shrink every box read during it) is no longer running. */
const panelArrived = page => page.waitForFunction(s => {
  const p = document.querySelector(s)
  return !!p && p.getAnimations({ subtree: true }).every(a => a.playState !== 'running')
}, PANEL)

async function setScale(page, s) {
  await page.evaluate(v => document.documentElement.style.setProperty('--sr-text-scale', String(v)), s)
  await page.waitForFunction(v => Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - 16 * v) < 0.01, s)
  // A rem-sized descendant inside the measured subtree has caught up too
  // (testing.md, v1.0.56): a bare probe with no box, removed before any reading.
  await page.evaluate(sd => { const p = document.createElement('div'); p.id = 'sr-verify-scale-probe'; p.style.cssText = 'font-size:1rem;position:absolute;width:0;height:0;overflow:hidden'; document.querySelector(sd).appendChild(p) }, SD)
  await page.waitForFunction(v => Math.abs(parseFloat(getComputedStyle(document.getElementById('sr-verify-scale-probe')).fontSize) - 16 * v) < 0.05, s)
  await page.evaluate(() => document.getElementById('sr-verify-scale-probe').remove())
  await page.evaluate(() => document.fonts.ready)
  await settle(page)
}

async function open(browser, base, viewport, { css = '', script = '' } = {}) {
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width <= 640 })
  const log = []
  await ctx.route('**/*', route => {
    const u = new URL(route.request().url())
    if (u.origin === base) return route.continue()
    refusedHosts++
    log.push({ host: u.host, path: null })
    return route.abort()
  })
  if (script) await ctx.addInitScript({ content: script })
  const page = await ctx.newPage()
  page.on('request', r => { const u = new URL(r.url()); if (u.origin === base) log.push({ host: null, path: `${r.method()} ${u.pathname}` }) })
  const errors = []
  // WebKit's "ResizeObserver loop completed with undelivered notifications" is
  // reported on Species Detail at HEAD as well (verify-all-white-pigeon.mjs), so
  // it is printed, not counted.
  page.on('pageerror', e => {
    const msg = String(e).slice(0, 120)
    if (/ResizeObserver loop/.test(msg)) console.log(`MEASURE pre-existing page notice: ${msg}`)
    else errors.push(msg)
  })
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  const setupLayer = setupDialog(page)
  if (await setupLayer.waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false)) await dismissSetup(setupLayer)
  if (css) await page.addStyleTag({ content: css })
  return { ctx, page, errors, log }
}

async function openSpecies(page) {
  await selectTab(page, 'Species Detail')
  await page.getByRole('combobox', { name: 'Select species' }).waitFor({ timeout: 60_000 })
  // The control is drawn once the record's chunk has arrived.
  await page.locator(TOGGLE).waitFor({ timeout: 30_000 })
}
async function selectSpecies(page, name) {
  const combo = page.getByRole('combobox', { name: 'Select species' })
  await combo.click()
  await combo.fill(name)
  await page.getByRole('option', { name: new RegExp(`^${esc(name)}\\b`) }).first().click()
  await page.waitForFunction(([s, n]) => document.querySelector(`${s} [role="combobox"]`)?.value === n, [SD, name])
}
const comboValue = page => page.evaluate(s => document.querySelector(`${s} [role="combobox"]`)?.value ?? null, SD)

async function fontStack() {
  const html = await readFile(join(DIST, 'index.html'), 'utf8')
  let css = ''
  for (const m of html.matchAll(/href="\/(assets\/[^"]+\.css)"/g)) css += await readFile(join(DIST, m[1]), 'utf8')
  const m = /--font-sans:\s*(["'])([^"']+)\1\s*,([^;}]+)/.exec(css)
  if (!m) throw new Error('the built stylesheet carries no --font-sans that names a family first')
  return { first: m[2], rest: m[3].trim() }
}
/** Both engines: the first family is drawn only when the element's own stack lays out as it does over two different generics. */
const FACE_TEST = ({ sel, first }) => {
  const el = document.querySelector(sel)
  if (!el) return null
  const cs = getComputedStyle(el)
  const width = family => {
    const s = document.createElement('span')
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px'
    s.style.fontWeight = cs.fontWeight; s.style.fontSize = '32px'; s.style.fontFamily = family
    s.textContent = 'Slashes and spuhs 0123456789'
    document.body.appendChild(s)
    const w = s.getBoundingClientRect().width
    s.remove()
    return w
  }
  const own = width(cs.fontFamily), overSerif = width(`'${first}', serif`), overMono = width(`'${first}', monospace`)
  const available = Math.abs(overSerif - overMono) < 0.01
  return { available, drawn: available && Math.abs(own - overSerif) < 0.01 }
}

/** Worst text ink of the control, the panel and the card past its own box
 *  (each one's border edges), past the viewport sideways, the worst overlap of
 *  two neighbouring texts, and the page's sideways scroll. */
const OVER = sd => {
  const root = document.querySelector(sd)
  const toggle = root.querySelector('[data-sls] .sr-ssx-toggle')
  const panel = root.querySelector('.sr-ssp-panel')
  const card = root.querySelector('.sr-psf-total')?.closest('[data-sls] > div') ?? null
  const vw = document.documentElement.clientWidth
  const hidden = el => {
    for (let e = el; e && e !== root; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.position === 'absolute' && (cs.clip !== 'auto' || cs.clipPath !== 'none')) return true
    }
    return false
  }
  const range = document.createRange()
  const ink = el => {
    const out = []
    if (!el) return out
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent.trim() || hidden(n.parentElement)) continue
      range.selectNodeContents(n)
      for (const r of range.getClientRects()) if (r.width > 0) out.push({ r, who: String(n.parentElement.className || n.parentElement.tagName).split(' ')[0], text: n.textContent.slice(0, 24) })
    }
    for (const s of el.querySelectorAll('svg')) { const r = s.getBoundingClientRect(); if (r.width > 0) out.push({ r, who: 'svg', text: '' }) }
    return out
  }
  const past = (items, c) => {
    if (!c) return { by: 0, who: 'absent' }
    const cs = getComputedStyle(c), b = c.getBoundingClientRect()
    const k = { l: b.left + parseFloat(cs.borderLeftWidth), r: b.right - parseFloat(cs.borderRightWidth), t: b.top + parseFloat(cs.borderTopWidth), b: b.bottom - parseFloat(cs.borderBottomWidth) }
    let by = 0, who = ''
    for (const { r, who: w, text } of items) {
      const o = Math.max(k.l - r.left, r.right - k.r, k.t - r.top, r.bottom - k.b)
      if (o > by) { by = o; who = `${w} "${text}"` }
    }
    return { by: +by.toFixed(2), who }
  }
  const all = [...ink(toggle), ...ink(panel), ...ink(card)]
  let viewport = 0
  for (const { r } of all) viewport = Math.max(viewport, -r.left, r.right - vw)
  // Neighbours: the parts of one row, one group label, one breakdown line, the
  // control's label and count, the figure's number and noun.
  const pairs = []
  const parts = (scope, sels) => sels.map(s => ink(scope.querySelector(s)))
  if (toggle) pairs.push(parts(toggle, ['.sr-ssx-label', '.sr-ssx-count']))
  if (panel) {
    for (const r of panel.querySelectorAll('.sr-ssp-row')) pairs.push(parts(r, ['.sr-sl-row-name', '.sr-ssp-row-count', '.sr-ssp-mark']))
    for (const g of panel.querySelectorAll('.sr-ssp-group-label')) pairs.push(parts(g, ['.sr-ssp-group-name', '.sr-ssp-group-n']))
  }
  if (card) {
    for (const l of card.querySelectorAll('.sr-psf-line')) pairs.push(parts(l, ['.sr-psf-name', '.sr-psf-count']))
    pairs.push(parts(card, ['.sr-psf-num', '.sr-psf-unit']))
  }
  let overlap = 0, overlapWho = ''
  for (const set of pairs) {
    for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) {
      for (const a of set[i]) for (const b of set[j]) {
        const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
        const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
        const o = Math.min(ox, oy)
        if (ox > 0 && oy > 0 && o > overlap) { overlap = o; overlapWho = `"${a.text}" over "${b.text}"` }
      }
    }
  }
  // Where each bird name breaks: a line may start only after a slash (the
  // breakAfterSlash opportunity), a space, or the hyphen of a hyphenated word
  // (the engine's own opportunity, which nothing in the name can remove without
  // changing its text), never between two letters (NFR-08). Hyphen breaks are
  // counted apart, because the design's three-line drawing of the longest slash
  // assumed slash breaks alone.
  let breaks = 0, hyphenBreaks = 0
  const midword = []
  for (const el of root.querySelectorAll('.sr-ssp-row .sr-sl-row-name, .sr-psf-name')) {
    let prevTop = null, prevChar = '', spaceSince = false, seen = ''
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      for (let i = 0; i < n.length; i++) {
        const c = n.data[i]
        seen += c
        if (c === ' ') { spaceSince = true; continue }
        range.setStart(n, i); range.setEnd(n, i + 1)
        const r = [...range.getClientRects()].find(x => x.width > 0)
        if (!r) continue
        if (prevTop !== null && r.top > prevTop + 2) {
          breaks++
          if (prevChar === '-' && !spaceSince) hyphenBreaks++
          else if (prevChar !== '/' && !spaceSince) midword.push(`${seen.slice(-12, -1)}|${c}`)
        }
        prevTop = r.top; prevChar = c; spaceSince = false
      }
    }
  }
  return {
    breaks, hyphenBreaks, midword,
    toggle: past(ink(toggle), toggle), panel: past(ink(panel), panel), card: past(ink(card), card),
    viewport: +viewport.toFixed(2), overlap: +overlap.toFixed(2), overlapWho,
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    rows: panel ? panel.querySelectorAll('.sr-ssp-row').length : 0, lines: card ? card.querySelectorAll('.sr-psf-line').length : 0,
  }
}
/** The sizes carried over from the mockup's container, read against the real one:
 *  each element's width, its cap resolved in its own font, and its parent's
 *  content width. Read after the page-scroll reading: the probe is a box. */
const CAPS = sd => {
  const root = document.querySelector(sd)
  const probe = (el, len) => {
    const s = document.createElement('span')
    s.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${len}`
    el.appendChild(s)
    const w = s.getBoundingClientRect().width
    s.remove()
    return w
  }
  const contentW = el => { const p = el.parentElement, cs = getComputedStyle(p); return p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) }
  const read = (sel, len) => [...root.querySelectorAll(sel)].map(el => ({
    sel, len, w: +el.getBoundingClientRect().width.toFixed(2), cap: +probe(el, len).toFixed(2), container: +contentW(el).toFixed(2), ch: +probe(el, '1ch').toFixed(3),
  }))
  return [...read('.sr-ssp-head', '96ch'), ...read('.sr-ssp-foot-line', '96ch'), ...read('.sr-psf-note', '62ch'), ...read('.sr-psf-list', '36rem')]
}

// -- Leg 1: the layout --------------------------------------------------------------

const CONFIGS = [[320, 640, 2], [393, 852, 1], [768, 1024, 1], [1280, 900, 1]]
const CAP_ROWS = 4 // the head, the one foot line this backup draws, the note, the list
async function layoutLeg(engine, browser, base, pass) {
  const { ctx, page, errors } = await open(browser, base, { width: 1280, height: 900 }, { css: (MODE === 'broken' ? BREAK_LAYOUT : '') + pass.css })
  try {
    await openSpecies(page)
    await selectSpecies(page, 'American Herring Gull')
    await page.locator(`${SD} .sr-psf-list`).waitFor()
    for (const [w, h, scale] of CONFIGS) {
      await page.setViewportSize({ width: w, height: h })
      await setScale(page, scale)
      const label = `${engine} [${pass.id}] ${w}x${h}@${scale * 100}%`
      const face = await page.evaluate(FACE_TEST, { sel: `${TOGGLE} .sr-ssx-label`, first: STACK.first })
      console.log(`MEASURE ${label} face: ${STACK.first} ${face?.drawn ? 'drawn' : 'not drawn'} (${face?.available ? 'available' : 'not available'})`)
      if (pass.id === 'first' && ASK_FIRST) check(1, `${label} drew ${STACK.first}, the face the run was asked for`, face?.drawn === true)
      else if (pass.id === 'fallback') check(1, `${label} drew the fallback, not ${STACK.first}`, face?.drawn === false)
      // Opened for measurement only; the keyboard and pointer paths are leg 3's.
      await page.evaluate(s => document.querySelector(s).click(), TOGGLE)
      await panelArrived(page)
      await settle(page)
      const o = await page.evaluate(OVER, SD)
      check(1, `${label} panel open: no text of the control or the panel past its own box or the viewport`,
        o.toggle.by <= 0.5 && o.panel.by <= 0.5 && o.viewport <= 0.5 && o.rows === NAME_TOTAL, JSON.stringify({ toggle: o.toggle, panel: o.panel, viewport: o.viewport, rows: o.rows }))
      check(1, `${label} figure showing: no text of the card past it`, o.card.by <= 0.5 && o.lines === 2, JSON.stringify({ card: o.card, lines: o.lines }))
      check(1, `${label} no text runs into its neighbour`, o.overlap <= 0.5, o.overlapWho || '0')
      check(1, `${label} the page does not scroll sideways`, o.page === 0, `scrollWidth - clientWidth = ${o.page}`)
      check(1, `${label} a name breaks only after a slash, a space or a hyphen, never between two letters${w === 320 ? ' (and some name does break here)' : ''}`,
        o.midword.length === 0 && (w !== 320 || o.breaks > 0), `${o.breaks} breaks, ${o.hyphenBreaks} of them at a hyphen${o.midword.length ? `; between letters: ${JSON.stringify(o.midword)}` : ''}`)
      if (w === 393) {
        const hs = await page.evaluate(s => [...document.querySelectorAll(`${s} .sr-taxtools-row .sr-ssx-toggle`)].map(t => +t.getBoundingClientRect().height.toFixed(2)), SD)
        console.log(`MEASURE ${label} the row's control heights: ${hs.join(', ')} px`)
        check(1, `${label} the three controls are one height on the phone tier (D-09)`, hs.length === 3 && hs.every(v => Math.abs(v - hs[0]) <= 0.5), JSON.stringify(hs))
      }
      const caps = await page.evaluate(CAPS, SD)
      for (const c of caps) {
        console.log(`MEASURE ${label} ${c.sel}: ${c.w}px wide, cap ${c.len} = ${c.cap}px, container ${c.container}px, ${(c.w / c.ch).toFixed(1)} ch per line${Math.abs(c.w - c.cap) <= 0.5 ? ' (the cap binds)' : ''}`)
      }
      check(1, `${label} the head and foot stop at 96ch, the note at 62ch and the breakdown at 36rem, and none passes its container`,
        caps.length === CAP_ROWS && caps.every(c => c.w <= c.cap + 0.5 && c.w <= c.container + 0.5), JSON.stringify(caps.map(c => [c.sel, c.w, c.cap, c.container])))
      await page.evaluate(s => document.querySelector(s).click(), TOGGLE)
      await page.locator(PANEL).waitFor({ state: 'detached' })
    }
    check(1, `${engine} [${pass.id}] no page error in the layout leg`, errors.length === 0, errors.join(' | '))
  } finally { await ctx.close() }
}

// -- Leg 2: the wrap point ---------------------------------------------------------

const WRAP = sd => {
  const ts = [...document.querySelectorAll(`${sd} .sr-taxtools-row .sr-ssx-toggle`)]
  const first = ts[0].getBoundingClientRect(), last = ts[ts.length - 1].getBoundingClientRect()
  const lab = ts[ts.length - 1].querySelector('.sr-ssx-label')
  const r = document.createRange(); r.selectNodeContents(lab)
  const rects = [...r.getClientRects()].filter(x => x.width > 0)
  const tops = new Set(rects.map(x => Math.round(x.top)))
  const cs = getComputedStyle(ts[ts.length - 1])
  const inner = { l: last.left + parseFloat(cs.borderLeftWidth), r: last.right - parseFloat(cs.borderRightWidth) }
  const inside = rects.every(x => x.left >= inner.l - 0.5 && x.right <= inner.r + 0.5)
  return { wrapped: last.top > first.top + 1, lines: tops.size, inside, row: +document.querySelector(`${sd} .sr-taxtools-row`).getBoundingClientRect().width.toFixed(1), controls: ts.length }
}
async function wrapLeg(engine, browser, base, pass) {
  const { ctx, page } = await open(browser, base, { width: 1920, height: 900 }, { css: (MODE === 'broken' ? BREAK_WRAP : '') + pass.css })
  try {
    await openSpecies(page)
    for (const scale of [1, 2]) {
      await setScale(page, scale)
      const label = `${engine} [${pass.id}] wrap @${scale * 100}%`
      const read = async w => { await page.setViewportSize({ width: w, height: 900 }); await settle(page); return { w, ...(await page.evaluate(WRAP, SD)) } }
      const planned = []
      for (let w = 1920; w >= 648; w -= 16) planned.push(w)
      const seen = []
      for (const w of planned) seen.push(await read(w))
      // Each change of state between two swept widths, refined to the pixel.
      const edges = []
      for (let i = 1; i < planned.length; i++) {
        if (seen[i].wrapped === seen[i - 1].wrapped) continue
        let edge = null
        for (let w = planned[i - 1] - 1; w > planned[i]; w--) {
          const s = await read(w)
          seen.push(s)
          if (s.wrapped !== seen[i - 1].wrapped) { edge = s; break }
        }
        edge ??= seen[i]
        edges.push(edge)
        console.log(`MEASURE ${label}: the third control ${edge.wrapped ? 'drops to a second line' : 'returns to the first line'} at a ${edge.w}px window (the row ${edge.row}px wide)`)
      }
      if (!edges.length) console.log(`MEASURE ${label}: the third control ${seen[0].wrapped ? 'is on a second line' : 'shares the first line'} at every window from ${planned[0]} to ${planned[planned.length - 1]}px`)
      const bad = seen.filter(s => s.lines !== 1 || !s.inside || s.controls !== 3)
      check(2, `${label}: at every width the third control's label keeps one line inside its control`, bad.length === 0, bad.length ? JSON.stringify(bad.slice(0, 3)) : `${seen.length} widths`)
      check(2, `${label}: the sweep measured every width it planned`, seen.length >= planned.length && planned.every((w, i) => seen[i].w === w), `${seen.length} readings over ${planned.length} planned widths`)
      if (scale === 2) check(2, `${label}: some width in the sweep wraps the third control (the label check above is not vacuous)`, seen.some(s => s.wrapped))
    }
  } finally { await ctx.close() }
}

// -- Leg 3: the tree and the keyboard ------------------------------------------------

const focusablesBefore = (sel, i = 0) => {
  const vis = e => e.getClientRects().length > 0
  const els = [...document.querySelectorAll('#panel-species-detail a[href], #panel-species-detail button, #panel-species-detail input, #panel-species-detail select, #panel-species-detail [tabindex="0"]')].filter(vis)
  const target = document.querySelectorAll(sel)[i]
  els[els.indexOf(target) - 1].focus()
}
const isActive = (page, sel) => page.evaluate(s => document.activeElement === document.querySelector(s), sel)
const activeRow = page => page.evaluate(p => {
  const rows = [...document.querySelectorAll(`${p} .sr-ssp-row`)]
  return rows.indexOf(document.activeElement)
}, PANEL)
const toggleName = `Slashes and spuhs ${NAME_TOTAL} names`
const BIRD_WORD = /vireo|gull|warbler|hawk|woodpecker|hummingbird|tyrannulet|empidonax|cardinal|\bsp\b/i

async function treeLeg(engine, browser, base, viewport) {
  const { ctx, page, errors } = await open(browser, base, viewport, { script: MODE === 'broken' ? BREAK_TREE : '' })
  const label = `${engine} ${viewport.width}x${viewport.height}`
  try {
    await openSpecies(page)
    await selectSpecies(page, 'Red-eyed Vireo')
    await page.locator(`${SD} .sr-psf-list`).waitFor()
    // The figure, in this engine (QA-45).
    const fig = await page.evaluate(sd => ({
      total: document.querySelector(`${sd} .sr-psf-total`)?.textContent.replace(/\s+/g, ' ').trim(),
      lines: [...document.querySelectorAll(`${sd} .sr-psf-line`)].map(l => [l.querySelector('.sr-psf-name').textContent.trim(), l.querySelector('.sr-psf-count').textContent.trim()]),
    }), SD)
    const want = FIGURES['Red-eyed Vireo']
    const linesOk = fig.lines.length === want.lines.length && want.lines.every(([n, c]) => fig.lines.some(([fn, fc]) => fn === n && fc === `${c} report${c === 1 ? '' : 's'}`))
    check(3, `${label} the figure reads ${want.total} reports over its two slashes (QA-45)`, fig.total === `${want.total} reports` && linesOk, JSON.stringify(fig))
    const toggle = page.locator(TOGGLE)
    check(3, `${label} the control is a button named "${toggleName}" whose state reads collapsed`,
      (await page.getByRole('button', { name: toggleName, exact: true, expanded: false }).count()) === 1)
    await page.evaluate(focusablesBefore, TOGGLE)
    await page.keyboard.press('Tab')
    check(3, `${label} a real Tab reaches the control`, await isActive(page, TOGGLE))
    await page.keyboard.press('Enter')
    await panelArrived(page)
    check(3, `${label} Enter opens the panel, focus stays on the control and its state reads expanded`,
      (await isActive(page, TOGGLE)) && (await page.getByRole('button', { name: toggleName, exact: true, expanded: true }).count()) === 1)
    // The groups and the rows, from the accessibility tree.
    const panel = page.locator(PANEL)
    let rowsOk = 0, rowsWant = 0
    for (const [group, entries] of Object.entries(GROUPS)) {
      const list = panel.getByRole('list', { name: group, exact: true })
      const items = await list.getByRole('button').count()
      check(3, `${label} "${group}" is a named list of ${entries.length} row buttons`, (await list.count()) === 1 && items === entries.length, `${items} buttons`)
      for (const [name, n] of entries) {
        rowsWant++
        const mark = UNRECOGNIZED.has(name) ? `\\s*not in the app's taxonomy` : ''
        const re = new RegExp(`^${esc(name)}\\s*${n} reports?${mark}$`, 'i')
        if ((await list.getByRole('button', { name: re }).count()) === 1) rowsOk++
        else console.log(`  row not found once in "${group}": ${name}, ${n}`)
      }
    }
    check(3, `${label} each row is one button whose name holds its bird name, its count and any mark once each`, rowsOk === rowsWant && rowsWant === NAME_TOTAL, `${rowsOk} of ${rowsWant}`)
    const ids = await page.evaluate(([t, p]) => {
      const out = []
      for (const el of [document.querySelector(t), ...document.querySelector(p).querySelectorAll('*'), document.querySelector(p)]) {
        for (const a of ['id', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'for']) { const v = el.getAttribute(a); if (v) out.push(v) }
      }
      const lists = [...document.querySelectorAll(`${p} .sr-ssx-list`)].map(ul => document.getElementById(ul.getAttribute('aria-labelledby'))?.textContent ?? null)
      return { ids: [...new Set(out)], controls: document.getElementById(document.querySelector(t).getAttribute('aria-controls')) === document.querySelector(p), lists }
    }, [TOGGLE, PANEL])
    check(3, `${label} every id and IDREF is index-keyed, aria-controls names the panel and each list's label resolves`,
      ids.controls && JSON.stringify(ids.lists) === '["Slashes","Spuhs"]' && ids.ids.every(v => !/[\s"'<>&]/.test(v) && !BIRD_WORD.test(v)), JSON.stringify(ids))
    // Tab reaches every row, in order, in this engine's default tab mode.
    const order = []
    for (let i = 0; i < NAME_TOTAL; i++) { await page.keyboard.press('Tab'); order.push(await activeRow(page)) }
    check(3, `${label} Tab reaches every row in order`, order.every((v, i) => v === i), JSON.stringify(order))
    await page.keyboard.press('Escape')
    await panel.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {})
    check(3, `${label} Escape on a row closes the panel and puts focus on the control`, (await panel.count()) === 0 && (await isActive(page, TOGGLE)))
    await page.keyboard.press('Enter')
    await panelArrived(page)
    await page.keyboard.press('Escape')
    await panel.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {})
    check(3, `${label} Escape on the control closes the panel and focus stays on it`, (await panel.count()) === 0 && (await isActive(page, TOGGLE)))
    // A keyboard pick.
    const pick = 'Herring complex/Lesser Black-backed Gull'
    await page.keyboard.press('Enter')
    await panelArrived(page)
    for (let i = 0; i < NAME_TOTAL; i++) {
      await page.keyboard.press('Tab')
      if (await page.evaluate(n => document.activeElement?.querySelector?.('.sr-sl-row-name')?.textContent === n, pick)) break
    }
    await page.keyboard.press('Enter')
    const picked = await page.waitForFunction(([sd, p, n]) => !document.querySelector(p) && document.querySelector(`${sd} [role="combobox"]`)?.value === n
      && document.activeElement === document.querySelector(`${sd} .sr-sd-detail`), [SD, PANEL, pick], { timeout: 5000 }).then(() => true, () => false)
    const formsOn = (await page.getByRole('switch', { name: 'Show all forms' }).getAttribute('aria-checked')) === 'true'
    check(3, `${label} a keyboard pick opens the name and puts focus on the detail region itself, with Show all forms on (D-09)`, picked && formsOn,
      JSON.stringify({ value: await comboValue(page), active: await page.evaluate(() => String(document.activeElement?.className || document.activeElement?.tagName).slice(0, 40)), formsOn }))
    // The region is brought into view: the app scrolls it and focuses it in a
    // frame callback it asks for at the pick. Wait for a frame callback asked
    // for after that one, through the page's own requestAnimationFrame (the
    // delayed one under SR_VERIFY_SLOW_MS), which runs only once the app's has:
    // callbacks run in the order they were asked for. Then wait for the top to
    // reach the upper half and come to rest, and read it there. Without the
    // frame wait the read, and the next step's focus on the control, came
    // before the app's callback under the slow-frame rehearsal, which then took
    // focus back to the region.
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r())))
    const reached = await page.waitForFunction(([s, h]) => {
      const t = document.querySelector(`${s} .sr-sd-detail`).getBoundingClientRect().top
      return t >= -1 && t < h / 2
    }, [SD, viewport.height], { timeout: 5000 }).then(() => true, () => false)
    const top = await page.evaluate(async s => {
      const el = document.querySelector(`${s} .sr-sd-detail`), f = window.__srRealFrame || requestAnimationFrame
      let last = NaN, same = 0
      for (let i = 0; i < 240; i++) {
        await new Promise(r => f(r))
        const t = el.getBoundingClientRect().top
        same = t === last ? same + 1 : 0
        if (same >= 6) return t
        last = t
      }
      return last
    }, SD)
    check(3, `${label} the detail region is brought into view`, reached && top >= -1 && top < viewport.height / 2, `top ${top.toFixed(1)}px at rest`)
    await page.evaluate(s => document.querySelector(s).focus(), TOGGLE)
    await page.keyboard.press('Enter')
    await panelArrived(page)
    const current = await page.evaluate(p => [...document.querySelectorAll(`${p} [aria-current]`)].map(r => [r.getAttribute('aria-current'), r.querySelector('.sr-sl-row-name')?.textContent]), PANEL)
    check(3, `${label} reopened, only the picked row reads aria-current`, JSON.stringify(current) === JSON.stringify([['true', pick]]), JSON.stringify(current))
    await page.keyboard.press('Escape')
    await panel.waitFor({ state: 'detached' })
    // A breakdown link.
    await selectSpecies(page, 'American Herring Gull')
    await page.locator(`${SD} .sr-psf-list`).waitFor()
    const LINK = `${SD} .sr-psf-name .sr-birdname-link`
    await page.evaluate(focusablesBefore, LINK)
    await page.keyboard.press('Tab')
    const linkName = await page.evaluate(s => document.querySelector(s)?.textContent.trim(), LINK)
    check(3, `${label} a real Tab reaches the first breakdown link`, await isActive(page, LINK))
    await page.keyboard.press('Enter')
    const linked = await page.waitForFunction(([sd, n]) => document.querySelector(`${sd} [role="combobox"]`)?.value === n
      && document.activeElement === document.querySelector(`${sd} .sr-sd-detail`), [SD, linkName], { timeout: 5000 }).then(() => true, () => false)
    check(3, `${label} a breakdown link opens its slash and puts focus on the same detail region (D-09)`, linked,
      JSON.stringify({ link: linkName, value: await comboValue(page) }))
    check(3, `${label} no page error in the tree leg`, errors.length === 0, errors.join(' | '))
  } finally { await ctx.close() }
}

// -- Leg 4: the network ----------------------------------------------------------------

async function networkLeg(engine, browser, base, chunk) {
  const { ctx, page, log } = await open(browser, base, { width: 1280, height: 900 }, { script: MODE === 'broken' ? BREAK_NETWORK : '' })
  const pause = ms => page.waitForTimeout(ms)
  const since = i => log.slice(i)
  try {
    await openSpecies(page)
    const fetched = log.filter(e => e.path?.endsWith(`/assets/${chunk}`))
    check(4, `${engine} the record's chunk (${chunk}) is fetched once, from the app's own origin`, fetched.length === 1 && log.every(e => e.path === null || !e.path.includes('ebird-slash-spuh') || e.path.endsWith(`/assets/${chunk}`)),
      JSON.stringify(fetched))
    // The selector path: the same names reached through the species selector.
    let mark = log.length
    await page.getByRole('switch', { name: 'Show all forms' }).click()
    await selectSpecies(page, 'Herring complex/Lesser Black-backed Gull'); await pause(800)
    await selectSpecies(page, 'American Herring Gull'); await page.locator(`${SD} .sr-psf-list`).waitFor(); await pause(800)
    await selectSpecies(page, 'American Herring/Iceland Gull'); await pause(800)
    await selectSpecies(page, 'American Herring Gull'); await page.locator(`${SD} .sr-psf-list`).waitFor(); await pause(800)
    const baseline = since(mark)
    const hostsB = new Set(baseline.filter(e => e.host).map(e => e.host)), pathsB = new Set(baseline.filter(e => e.path).map(e => e.path))
    // Opening and closing the panel.
    mark = log.length
    stubSeen.paths = []; stubSeen.armed = true
    await page.locator(TOGGLE).click(); await panelArrived(page); await pause(300)
    await page.locator(TOGGLE).click(); await page.locator(PANEL).waitFor({ state: 'detached' }); await pause(300)
    stubSeen.armed = false
    const openClose = since(mark)
    check(4, `${engine} opening and closing the panel issue no request at all`, openClose.length === 0 && stubSeen.paths.length === 0, JSON.stringify({ browser: openClose, stub: stubSeen.paths }))
    // A pick, the figure and a breakdown link.
    mark = log.length
    await page.locator(TOGGLE).click(); await panelArrived(page)
    await page.locator(PANEL).getByRole('button', { name: /^Herring complex\/Lesser Black-backed Gull/ }).click()
    await page.waitForFunction(([sd, n]) => document.querySelector(`${sd} [role="combobox"]`)?.value === n, [SD, 'Herring complex/Lesser Black-backed Gull']); await pause(800)
    await selectSpecies(page, 'American Herring Gull'); await page.locator(`${SD} .sr-psf-list`).waitFor(); await pause(800)
    await page.locator(`${SD} .sr-psf-name .sr-birdname-link`, { hasText: 'American Herring/Iceland Gull' }).click()
    await page.waitForFunction(([sd, n]) => document.querySelector(`${sd} [role="combobox"]`)?.value === n, [SD, 'American Herring/Iceland Gull']); await pause(800)
    const feature = since(mark)
    const newHosts = [...new Set(feature.filter(e => e.host && !hostsB.has(e.host)).map(e => e.host))]
    const newPaths = [...new Set(feature.filter(e => e.path && !pathsB.has(e.path)).map(e => e.path))]
    console.log(`MEASURE ${engine} requests: selector path ${baseline.filter(e => e.path).length} to the origin and ${baseline.filter(e => e.host).length} refused (${[...hostsB].join(', ') || 'no host'}); pick, figure and link ${feature.filter(e => e.path).length} to the origin (${[...new Set(feature.filter(e => e.path).map(e => e.path))].join(', ') || 'none'}) and ${feature.filter(e => e.host).length} refused`)
    check(4, `${engine} a pick, the figure and a breakdown link reach no host and no backend path the selector path did not`, newHosts.length === 0 && newPaths.length === 0,
      JSON.stringify({ newHosts, newPaths }))
  } finally { await ctx.close() }
}

// -- Leg 5: the long panel ---------------------------------------------------------------

/** Opens and closes the panel three times, timing each from the click to the
 *  second frame, with one re-render while it is open; `first` runs once, on
 *  the first open, after the panel has arrived. */
async function timePanel(page, first) {
  const timed = () => page.evaluate(async ({ t }) => {
    const f = window.__srRealFrame || requestAnimationFrame
    const t0 = performance.now()
    document.querySelector(t).click()
    await new Promise(r => f(() => f(r)))
    return +(performance.now() - t0).toFixed(1)
  }, { t: TOGGLE })
  const reading = { open: [], rerender: [], close: [] }
  for (let i = 0; i < 3; i++) {
    reading.open.push(await timed()); await panelArrived(page)
    const sw = await page.getByRole('switch', { name: 'Show escapees' }).elementHandle()
    reading.rerender.push(await page.evaluate(async sw => {
      const f = window.__srRealFrame || requestAnimationFrame
      const t0 = performance.now()
      sw.click()
      await new Promise(r => f(() => f(r)))
      return +(performance.now() - t0).toFixed(1)
    }, sw))
    await sw.dispose()
    if (i === 0) await first()
    reading.close.push(await timed()); await page.locator(PANEL).waitFor({ state: 'detached' })
  }
  return `open ${reading.open.join(', ')}; re-render with it open ${reading.rerender.join(', ')}; close ${reading.close.join(', ')} (the first open mounts; the later ones remount)`
}

/** The panel's element count and its <wbr> count, read in the page. */
const panelNodes = p => ({
  nodes: document.querySelector(p).querySelectorAll('*').length,
  wbr: document.querySelector(p).querySelectorAll('wbr').length,
})

async function longLeg(engine, browser, base) {
  servedCsv = LONG_CSV
  const { ctx, page, errors } = await open(browser, base, { width: 1280, height: 900 }, { css: MODE === 'broken' ? BREAK_LONG : '' })
  try {
    await openSpecies(page)
    const costs = await timePanel(page, async () => {
      const r = await page.evaluate(p => ({
        rows: [...document.querySelectorAll(`${p} .sr-ssp-row`)].filter(e => e.getClientRects().length > 0).length,
        omitted: [...document.querySelectorAll(`${p} .sr-ssp-foot-line`)].map(e => e.textContent.trim()).find(t => /more report/.test(t)) ?? null,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }), PANEL)
      const n = await page.evaluate(panelNodes, PANEL)
      console.log(`MEASURE ${engine} long panel: ${r.rows} rows drawn (the record's ${LONG_ROWS - 256} names in the merged view and 256 unrecognized); ${n.nodes} elements in the panel, ${n.wbr} of them <wbr>`)
      check(5, `${engine} the long panel lists every name, ${LONG_ROWS} rows, as buttons`, r.rows === LONG_ROWS, `${r.rows} rows`)
      check(5, `${engine} the long panel's foot counts the reports past the 256 it holds, and the page does not scroll sideways`,
        r.omitted?.startsWith(`${LONG_UNRECOGNIZED - 256} more reports`) && r.page === 0, JSON.stringify({ omitted: r.omitted, page: r.page }))
    })
    console.log(`MEASURE ${engine} long panel, click to second frame (ms): ${costs}`)
    check(5, `${engine} no page error in the long-panel leg`, errors.length === 0, errors.join(' | '))
  } finally { await ctx.close(); servedCsv = CSV }
  await floodReading(engine, browser, base)
}

/** The slash flood (security L-1): the structural check is a count of break
 *  elements against each row's own slashes, which reads the same on any
 *  machine; the node count and the costs are printed. */
async function floodReading(engine, browser, base) {
  servedCsv = FLOOD_CSV
  const { ctx, page, errors } = await open(browser, base, { width: 1280, height: 900 })
  try {
    await openSpecies(page)
    let r = null
    const costs = await timePanel(page, async () => {
      r = await page.evaluate(({ p, max }) => {
        const rows = [...document.querySelectorAll(`${p} .sr-ssp-row`)]
        let flood = 0, wrong = 0, kept = 0
        for (const row of rows) {
          const name = row.querySelector('.sr-sl-row-name')?.textContent ?? ''
          const slashes = name.length - name.replaceAll('/', '').length
          const breaks = row.querySelectorAll('wbr').length
          if (name.length === 256 && slashes >= 255) flood++
          if (breaks !== (slashes <= max ? slashes : 0)) wrong++
          else if (slashes > 0 && slashes <= max) kept++
        }
        return { rows: rows.length, flood, wrong, kept }
      }, { p: PANEL, max: BREAKS_MAX_SLASHES })
      const n = await page.evaluate(panelNodes, PANEL)
      console.log(`MEASURE ${engine} slash-flood panel: ${r.rows} rows drawn (${r.flood} of them names built of slashes); ${n.nodes} elements in the panel, ${n.wbr} of them <wbr>`)
    })
    console.log(`MEASURE ${engine} slash-flood panel, click to second frame (ms): ${costs}`)
    check(5, `${engine} the slash-flood panel draws one break per slash on a name of at most ${BREAKS_MAX_SLASHES} slashes and none on a longer run (security L-1), with no page error`,
      r.rows === LONG_ROWS && r.flood === FLOOD_NAMES.length && r.kept > 0 && r.wrong === 0 && errors.length === 0, JSON.stringify({ ...r, errors }))
  } finally { await ctx.close(); servedCsv = CSV }
}

// -- The run --------------------------------------------------------------------------

const STACK = await fontStack()
const chunk = (await readdir(join(DIST, 'assets'))).find(f => /^ebird-slash-spuh-[\w-]+\.js$/.test(f))
if (!chunk) throw new Error(`no ebird-slash-spuh chunk in ${join(DIST, 'assets')}`)
const preloaded = (await readFile(join(DIST, 'index.html'), 'utf8')).includes(chunk)
console.log(`slashes and spuhs: ${NAME_TOTAL} names in the backup (${GROUPS.Slashes.length} slashes, ${GROUPS.Spuhs.length} spuhs); long backup ${LONG_ROWS} rows (mode: expect-${MODE}); font stack ${STACK.first}, ${STACK.rest}; asked for ${ASK_FIRST ? STACK.first : 'no face'}${process.env.SR_VERIFY_FACE_DIR ? ' (served from SR_VERIFY_FACE_DIR)' : ''}`)
if (slowBanner()) console.log(slowBanner())
const { base, close } = await serveDist(DIST, { routes: stubBackend, fallback: 'index' })
const started = Date.now()
const FIRST = { id: 'first', css: '' }
const FALLBACK = { id: 'fallback', css: `:root { --font-sans: ${STACK.rest} !important; }` }
let passCount = 0
// Declared counts, accumulated as the passes run. Leg 1, per pass: four sizes of
// six checks each, the one-height check at 393px, a face check at each size
// where one is owed (the first face when asked for, the fallback always), and a
// page-error check. Leg 2, per pass: two scales of two checks and the 200% non-
// vacuity check. Leg 3, per width: 15 checks plus one per group. Leg 4: three
// per engine, and the preload check once. Leg 5: four per engine (three on
// the long panel, one on the slash flood).
const EXPECTED = [0, 0, 0, 0, 0]
const TREE_VIEWPORTS = [{ width: 1280, height: 900 }, { width: 393, height: 852 }]
try {
  EXPECTED[3] += 1
  check(4, `the record's chunk is not named in index.html (not preloaded at first paint)`, !preloaded, chunk)
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    if (ONLY_ENGINE && ONLY_ENGINE !== name) continue
    const browser = await type.launch()
    try {
      // A rehearsal that went at full speed must not read as one.
      await slowCheck(name, { browser, url: base })
      const probe = await open(browser, base, { width: 800, height: 600 })
      const has = (await probe.page.evaluate(FACE_TEST, { sel: 'body', first: STACK.first }))?.available === true
      await probe.ctx.close()
      const passes = has && FALLBACK_SHIPPED ? [FIRST, FALLBACK] : [FIRST]
      if (!has) console.log(`MEASURE ${name} face: ${STACK.first} is not available here${ASK_FIRST ? ', though the run was asked for it' : ', and the run was not asked for it'}, so legs 1 and 2 measured the fallback only`)
      passCount += passes.length
      for (const pass of passes) {
        const faceChecks = (pass.id === 'first' && ASK_FIRST) || pass.id === 'fallback' ? CONFIGS.length : 0
        EXPECTED[0] += CONFIGS.length * 6 + 1 + faceChecks + 1
        await layoutLeg(name, browser, base, pass)
        EXPECTED[1] += 2 * 2 + 1
        await wrapLeg(name, browser, base, pass)
      }
      for (const vp of TREE_VIEWPORTS) {
        EXPECTED[2] += 15 + Object.keys(GROUPS).length
        await treeLeg(name, browser, base, vp)
      }
      EXPECTED[3] += 3
      await networkLeg(name, browser, base, chunk)
      EXPECTED[4] += 4
      await longLeg(name, browser, base)
    } finally { await browser.close() }
  }
} finally { await close() }

const seconds = Math.round((Date.now() - started) / 1000)
for (let i = 0; i < LEG_NAMES.length; i++) {
  console.log(`MEASURE leg ${i + 1} (${LEG_NAMES[i]}): ${legMeasured[i]} of ${EXPECTED[i]} declared checks measured, ${legFailures[i]} failed`)
  if (legMeasured[i] !== EXPECTED[i]) failures.push(`leg ${i + 1} measured ${legMeasured[i]} of ${EXPECTED[i]}`)
}
console.log(`MEASURE faces: ${passCount} engine-face passes`)
console.log(`MEASURE requests: ${ebirdBacked.length} to eBird-backed app routes, each answered 404 by the stub (no key; nothing forwarded): ${[...new Set(ebirdBacked)].join(', ') || 'none'}; ${refusedHosts} to other hosts refused in the browser`)
if (ebirdBacked.some(p => p.includes('/checklists'))) failures.push('a checklist request reached the stub with no key saved')
if (MODE === 'fixed') {
  console.log(`${legMeasured.reduce((a, b) => a + b, 0)} checks in ${seconds} s; ${failures.length ? `FAILED: ${failures.length}` : 'all green'}`)
  process.exit(failures.length ? 1 : 0)
} else {
  // The preload check is structural over the dist and has no forced defect; the
  // network leg's own defect is the request on opening the panel.
  const sees = legFailures.every(n => n > 0)
  console.log(`expect-broken: ${legFailures.map((n, i) => `leg ${i + 1} ${n} of ${legMeasured[i]} failed`).join(', ')}; ${seconds} s`)
  console.log(failures.length ? `HARNESS CANNOT CERTIFY: ${failures.join('; ')}` : sees ? 'HARNESS DISCRIMINATES' : 'HARNESS IS BLIND: a leg saw no failure with its defect forced')
  process.exit(sees && failures.length === 0 ? 0 : 1)
}
