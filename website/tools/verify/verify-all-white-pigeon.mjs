// Real-engine verification for the all-white pigeon figure (all-white-pigeon-
// stat schema 14.8; QA-21, QA-26, QA-27, QA-28, QA-31, QA-34, QA-36). jsdom has
// no layout, no accessibility tree, no animations and no pixels, and
// `allWhitePigeonCss.test.ts` is declaration-only, so these claims live here:
//
//   1. THE OPEN LIST, on Statistics (the last item of Frivolous Lists) and on
//      the Rock Pigeon view of Species Detail (the Summary card), at 320x640
//      with 200% text and at 393x852 with 100%: the figure reads the fixture's
//      number; with the list open no text ink or box of the figure or the panel
//      is past its card or the viewport and the page does not scroll sideways;
//      the number's, the mark's and the row's boxes are identical before and
//      after the press; the page is the only scroller and the panel clips
//      nothing (QA-21); a real Tab reaches the number with a focus ring drawn;
//      on the phone tier the number is a 44px target; the panel is a region
//      named for the view holding a list of exactly the figure's items; and
//      every id and IDREF is index-keyed, resolving to the panel (QA-34).
//   2. THE PLAY (QA-26), counted by the sun part's `animationstart`, which a
//      restart fires again: none while the mark is below the fold, none and no
//      running animation while the tab is hidden, none with the mark half under
//      the phone's bottom bar, one once it is wholly clear, ended inside five
//      seconds on the still frame, none on scrolling away and back or leaving
//      the tab and returning, one more on a press that opens and none on a
//      press that hides; under `prefers-reduced-motion: reduce` none at all,
//      and every animated part computes `animation: none` even with the play
//      class forced on (QA-27).
//   3. THE PAINT (QA-28), from pixels at device scale 2 in both themes: the
//      bird against its edge (the disc), the disc against the surface, and the
//      matched phrase's underline against the panel, each 3:1 or more.
//   4. THE NETWORK (QA-31): the play, opening the list and hiding it issue no
//      request at all.
//
// THE FACE (testing.md, v1.0.75 and v1.0.77): every text leg names the face it
// measured. Asked for the stack's first face (CI, where `fonts-inter` is
// installed; `SR_VERIFY_FACE_DIR`, which `serveDist.mjs` serves; or
// `--face=first`), a leg drawn in another face fails. On a Mac that has the
// first face, leg 1 runs again in the fallback (the stack without its first
// family, which is SF there), the face a shipped platform draws.
//
// HERMETIC: the dist is served with a stubbed backend that answers the stored-
// file routes from a generated backup and no key, and every other backend path
// with a 404, so nothing is forwarded to eBird; every host but the served one
// is refused in the browser. Both are counted and reported.
//
// `--expect-broken` forces one defect per leg (a comment that cannot wrap, a
// press that grows the number, a panel that scrolls inside the page, no focus
// ring, a small target, a play longer than five seconds, a part that animates
// under reduced motion, a disc as pale as the bird, a request on the press),
// and the run must then see every leg fail.
//
//   node verify-all-white-pigeon.mjs [dist] [--expect-broken] [--face=first]

import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { serveDist } from './serveDist.mjs'
import { requirePlaywright } from './playwright.mjs'
import { dismissWelcome } from './dismissWelcome.mjs'
import { slowPlaywright, slowBanner, slowCheck } from './slowFrames.mjs'
import { selectTab } from '../capture-lib.mjs'

const sharp = createRequire(import.meta.url)('sharp')
// SR_VERIFY_SLOW_MS runs every page with its frame callbacks that much late
// (`slowFrames.mjs`); unset, the run is unchanged.
const { chromium, webkit } = slowPlaywright(requirePlaywright())
const DIST = resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? process.env.SR_VERIFY_DIST
  ?? fileURLToPath(new URL('../../../frontend/dist/', import.meta.url)))
const MODE = process.argv.includes('--expect-broken') ? 'broken' : 'fixed'
const ASK_FIRST = process.env.CI === 'true' || Boolean(process.env.SR_VERIFY_FACE_DIR) || process.argv.includes('--face=first')
const FALLBACK_SHIPPED = process.platform === 'darwin'

// -- The synthetic backup ------------------------------------------------------
// Fresh sentences only (the PRD's own acceptance rows and new ones); synthetic
// submission ids in the S9 range. Ten counted reports: nine short ones, one a
// near-4,000-character comment, one holding markup and quotes; four near misses
// and other species that must not count.

const HEADER = 'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers'
const q = s => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
const COUNTED = [
  'One all-white bird with the flock under the bridge.',
  '1 all white, the rest ordinary gray.',
  'ALL WHITE individual on the ledge',
  'A totally white bird on the gutter.',
  'Completely white, pink bill.',
  'Is that one an albino?',
  'Four white pigeons circling the steeple.',
  'Not an albino, dark eyes, but completely white.',
  'He said "all white" and it was: a <b>pure white</b> bird & an <img src=x onerror=alert(1)> tag &amp; "quotes" here.',
  'Solid white, no markings at all. ' + 'The flock wheeled over the roofs and settled again on the ledge by the clock tower. '.repeat(46),
]
const NEAR = ['Mostly-white pigeon again.', 'White with gray speckles.', 'One bird with a white wing patch.', 'Leucistic bird with the flock.']
function backup() {
  const lines = [HEADER]
  let k = 0
  const row = (cn, sci, comment, i, place) => lines.push([`S9${String(700000 + k++).padStart(9, '0')}`, cn, sci, '1', '3', 'US-NY', 'Kings', `L7${i}`, place,
    '40.66', '-73.97', `2025-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 27)).padStart(2, '0')}`, '07:30 AM', 'Traveling', '60', '1', '1', '', '1', '', comment, '', ''].map(q).join(','))
  COUNTED.forEach((c, i) => row(i % 3 ? 'Rock Pigeon (Feral Pigeon)' : 'Rock Pigeon', i % 3 ? 'Columba livia (Feral Pigeon)' : 'Columba livia', c, i,
    i === 9 ? 'A place whose name is long enough to wrap on a phone screen at large text' : `Demo place ${i} by the long river walk`))
  NEAR.forEach((c, i) => row('Rock Pigeon (Feral Pigeon)', 'Columba livia (Feral Pigeon)', c, i, 'Demo park'))
  for (let i = 0; i < 40; i++) row('Rock Pigeon (Feral Pigeon)', 'Columba livia (Feral Pigeon)', '', i, 'Demo park')
  const others = [['Song Sparrow', 'Melospiza melodia'], ['American Robin', 'Turdus migratorius'], ['Great Egret', 'Ardea alba'], ['Mourning Dove', 'Zenaida macroura']]
  for (let i = 0; i < 80; i++) row(others[i % 4][0], others[i % 4][1], i % 9 ? '' : 'All white bird, an egret probably.', i, 'Demo park')
  return lines.join('\n') + '\n'
}
const CSV = backup()
const FIGURE = String(COUNTED.length)

const ebirdBacked = []
const featureRequests = { armed: false, seen: [] }
function stubBackend(p, req, res) {
  if (featureRequests.armed) featureRequests.seen.push(`${req.method} ${p}`)
  const json = body => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
  if (p === '/settings/files' && req.method === 'GET') { json({ ebird: { filename: 'MyEBirdData.csv', uploadedAt: '2026-06-01T00:00:00Z' }, ml: null }); return true }
  if (p === '/settings/files/ebird' && req.method === 'GET') { res.writeHead(200, { 'content-type': 'text/csv' }); res.end(CSV); return true }
  if (p === '/settings/keys') { json({ ebird: null, openweather: null }); return true }
  if (p.startsWith('/map') || p.startsWith('/checklists') || p.startsWith('/taxonomy')) ebirdBacked.push(`${req.method} ${p}`)
  if (p.startsWith('/settings/') || p.startsWith('/weather') || p.startsWith('/tide') || p.startsWith('/map') || p.startsWith('/media')
      || p.startsWith('/taxonomy') || p.startsWith('/checklists') || p.startsWith('/version')) { req.resume(); res.writeHead(404); res.end('not found'); return true }
  return false
}
let refusedHosts = 0

// -- The forced defects of --expect-broken, one or more per leg -------------------

const BREAK_LAYOUT = '.sr-awp-comment { white-space: nowrap !important; } .sr-awp-num[aria-expanded="true"] { padding: 6px 16px !important; }'
  + ' .sr-awp-panel { max-height: 120px !important; overflow: auto !important; } .sr-awp-num:focus-visible { outline: none !important; box-shadow: none !important; }'
  + ' .sr-awp-num { min-height: 0 !important; min-width: 0 !important; }'
const BREAK_MOTION = '.sr-awp-mark--play .sr-awp-rays { animation-duration: 6000ms !important; }'
const BREAK_REDUCED = '.sr-awp-mark.sr-awp-mark--play .sr-awp-sun { animation: sr-awp-sun 520ms 1 !important; }'
const BREAK_PAINT = ':root, :root[data-theme="dark"], [data-theme="dark"] { --sr-awp-sun: #F4F4F4 !important; --sr-awp-ray: #F0F0F0 !important; }'
const BREAK_NETWORK = `document.addEventListener('click', e => { if (e.target.closest?.('.sr-awp-num')) fetch('/settings/qa-forced-request') }, true)`

// -- Measurement --------------------------------------------------------------------

const failures = []
const LEG_NAMES = ['the open list', 'the play', 'the paint', 'the network']
const legMeasured = [0, 0, 0, 0], legFailures = [0, 0, 0, 0]
function check(leg, name, ok, detail = '') {
  legMeasured[leg - 1]++
  if (!ok) legFailures[leg - 1]++
  if (MODE === 'broken' && ok) return
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`)
  if (!ok && MODE === 'fixed') failures.push(name)
}
// The page has drawn: two of the engine's own frames, which the slow-frame
// rehearsal leaves at full pace (`slowFrames.mjs`), so the harness does not
// slow in step with the app it waits on.
const settle = page => page.evaluate(() => new Promise(r => { const f = window.__srRealFrame || requestAnimationFrame; f(() => f(r)) }))
/** The open list has finished arriving: its panel is in the page and its 200 ms
 *  entrance (a translate and a 0.985 scale, which would shrink every box read
 *  during it) is no longer running. Under reduced motion it has none. */
const panelArrived = (page, sel) => page.waitForFunction(s => {
  const p = document.querySelector(s + ' .sr-awp-panel')
  return !!p && p.getAnimations().every(a => a.playState !== 'running')
}, sel)
async function setScale(page, s) {
  await page.evaluate(v => document.documentElement.style.setProperty('--sr-text-scale', String(v)), s)
  await page.waitForFunction(v => Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - 16 * v) < 0.01, s)
  // A rem-sized descendant in the measured subtree has caught up too (testing.md, v1.0.56).
  await page.waitForFunction(v => { const n = document.querySelector('.sr-awp-label'); return !n || Math.abs(parseFloat(getComputedStyle(n).fontSize) - 11 * v) < 0.05 }, s)
  await page.evaluate(() => document.fonts.ready)
  await settle(page)
}

async function open(browser, base, viewport, { css = '', script = '', reducedMotion = 'no-preference', deviceScaleFactor = 1 } = {}) {
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width <= 640, reducedMotion, deviceScaleFactor })
  await ctx.route('**/*', route => {
    if (new URL(route.request().url()).origin === base) return route.continue()
    refusedHosts++
    return route.abort()
  })
  const PLAYS = `window.__awpStarts = []; document.addEventListener('animationstart', e => { if (e.animationName === 'sr-awp-sun') window.__awpStarts.push(performance.now()) }, true)`
  await ctx.addInitScript({ content: PLAYS + ';' + script })
  const page = await ctx.newPage()
  const errors = []
  // WebKit's "ResizeObserver loop completed with undelivered notifications" is
  // reported on Species Detail by the start ref as well (measured on a6e77ac4,
  // the Rock Pigeon view at 390px, every run), so it is printed, not counted.
  page.on('pageerror', e => {
    const msg = String(e).slice(0, 120)
    if (/ResizeObserver loop/.test(msg)) console.log(`MEASURE pre-existing page notice: ${msg}`)
    else errors.push(msg)
  })
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  const welcome = page.getByRole('dialog', { name: 'Welcome to SnowRaven' })
  if (await welcome.waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false)) await dismissWelcome(welcome)
  if (css) await page.addStyleTag({ content: css })
  return { ctx, page, errors }
}

const ST = '#panel-birding-stats', SD = '#panel-species-detail'
async function openStatistics(page) {
  await selectTab(page, 'Statistics')
  await page.locator(`${ST} .sr-awp-num`).waitFor({ timeout: 60_000 })
}
async function openSpecies(page) {
  await selectTab(page, 'Species Detail')
  const combo = page.getByRole('combobox', { name: 'Select species' })
  await combo.waitFor({ timeout: 60_000 })
  await combo.click()
  await combo.fill('Rock Pigeon')
  await page.getByRole('option', { name: /^Rock Pigeon\b/ }).first().click()
  await page.locator(`${SD} .sr-awp-num`).waitFor({ timeout: 30_000 })
}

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
    s.textContent = 'All-white pigeon reports 0123456789'
    document.body.appendChild(s)
    const w = s.getBoundingClientRect().width
    s.remove()
    return w
  }
  const own = width(cs.fontFamily), overSerif = width(`'${first}', serif`), overMono = width(`'${first}', monospace`)
  const available = Math.abs(overSerif - overMono) < 0.01
  return { available, drawn: available && Math.abs(own - overSerif) < 0.01 }
}

/** Boxes in document coordinates: the number, the mark, the label and the row. */
const BOXES = sel => {
  const root = document.querySelector(sel)
  const d = el => { if (!el) return null; const r = el.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height].map(v => +v.toFixed(2)) }
  const fig = root.querySelector('.sr-awp-fig')
  return { num: d(root.querySelector('.sr-awp-num')), mark: d(root.querySelector('.sr-awp-mark')), label: d(root.querySelector('.sr-awp-label')), row: d(fig?.closest('.sr-sd-summary') ?? fig) }
}
/** Worst ink or box of the figure and the panel past its card's content edges or the viewport, and the page's sideways scroll. */
const OVER = sel => {
  const root = document.querySelector(sel)
  const scope = [...root.querySelectorAll('.sr-awp, .sr-sd-summary, .sr-awp-panel')]
  const card = el => {
    for (let e = el.parentElement; e; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopLeftRadius !== '0px' && !e.matches('.sr-awp-panel, .sr-awp-num, a, button')) return e
    }
    return document.body
  }
  let worst = 0, who = '', vworst = 0
  const range = document.createRange()
  const test = (el, r, label) => {
    // Held to its card's content edges, and inside the panel to the panel's own
    // padding box too, which clips (overflow: hidden) where a card would not.
    for (const c of [card(el), el.closest('.sr-awp-panel')]) {
      if (!c || c === el) continue
      const cs = getComputedStyle(c), b = c.getBoundingClientRect()
      const o = Math.max(b.left + parseFloat(cs.borderLeftWidth) - r.left, r.right - (b.right - parseFloat(cs.borderRightWidth)))
      if (o > worst) { worst = o; who = label }
    }
    vworst = Math.max(vworst, -r.left, r.right - document.documentElement.clientWidth)
  }
  for (const s of scope) {
    const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent.trim()) continue
      range.selectNodeContents(n)
      for (const r of range.getClientRects()) if (r.width > 0) test(n.parentElement, r, `text in .${String(n.parentElement.className).split(' ')[0]}`)
    }
    for (const el of s.querySelectorAll('a, button, svg, li, p, mark')) { const r = el.getBoundingClientRect(); if (r.width > 0) test(el, r, el.tagName.toLowerCase()) }
  }
  return { card: +worst.toFixed(2), who, viewport: +vworst.toFixed(2), page: document.documentElement.scrollWidth - document.documentElement.clientWidth }
}
const SCROLLERS = sel => {
  const p = document.querySelector(sel + ' .sr-awp-panel')
  const out = []
  for (let e = p; e && e !== document.documentElement; e = e.parentElement) {
    const cs = getComputedStyle(e)
    if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1) out.push(String(e.className || e.tagName).split(' ')[0])
  }
  return { scrollers: out, panelClipped: p.scrollHeight > p.clientHeight + 1 }
}

// -- Leg 1: the open list ---------------------------------------------------------

async function layoutLeg(engine, browser, base, pass) {
  const { ctx, page, errors } = await open(browser, base, { width: 393, height: 852 }, { css: (MODE === 'broken' ? BREAK_LAYOUT : '') + pass.css })
  try {
    for (const [tab, sel, reach] of [['Statistics', ST, openStatistics], ['Species Detail', SD, openSpecies]]) {
      await reach(page)
      for (const [w, h, scale] of [[320, 640, 2], [393, 852, 1]]) {
        await page.setViewportSize({ width: w, height: h })
        await setScale(page, scale)
        const label = `${engine} [${pass.id}] ${tab} ${w}x${h}@${scale * 100}%`
        const face = await page.evaluate(FACE_TEST, { sel: `${sel} .sr-awp-label`, first: STACK.first })
        console.log(`MEASURE ${label} face: ${STACK.first} ${face?.drawn ? 'drawn' : 'not drawn'} (${face?.available ? 'available' : 'not available'})`)
        if (pass.id === 'first' && ASK_FIRST) check(1, `${label} drew ${STACK.first}, the face the run was asked for`, face?.drawn === true)
        else if (pass.id === 'fallback') check(1, `${label} drew the fallback, not ${STACK.first}`, face?.drawn === false)
        const num = page.locator(`${sel} .sr-awp-num`)
        check(1, `${label} the figure reads ${FIGURE} (QA-36: the same in each engine)`, (await num.textContent()).trim() === FIGURE)
        await num.scrollIntoViewIfNeeded(); await settle(page)
        // A real Tab from the control before it.
        await page.evaluate(s => {
          const vis = e => e.getClientRects().length > 0
          const els = [...document.querySelectorAll(`${s} a[href], ${s} button, ${s} input, ${s} [tabindex="0"]`)].filter(vis)
          els[els.indexOf(document.querySelector(s + ' .sr-awp-num')) - 1].focus()
        }, sel)
        await page.keyboard.press('Tab')
        const f = await page.evaluate(s => {
          const n = document.querySelector(s + ' .sr-awp-num'), cs = getComputedStyle(n), r = n.getBoundingClientRect()
          return { on: document.activeElement === n, fv: n.matches(':focus-visible'), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== 'none', w: +r.width.toFixed(1), h: +r.height.toFixed(1) }
        }, sel)
        check(1, `${label} a real Tab reaches the number and draws its focus ring`, f.on && f.fv && f.ring, JSON.stringify(f))
        check(1, `${label} the number is a 44px target on the phone tier`, f.w >= 44 && f.h >= 44, `${f.w}x${f.h}`)
        const before = await page.evaluate(BOXES, sel)
        const scrollBefore = await page.evaluate(() => scrollY)
        await page.keyboard.press('Enter')
        await page.locator(`${sel} .sr-awp-panel`).waitFor()
        // The entrance has ended (this was a 260 ms pause against a 200 ms entrance).
        await panelArrived(page, sel)
        const after = await page.evaluate(BOXES, sel)
        const scrollAfter = await page.evaluate(() => scrollY)
        check(1, `${label} the number, mark, label and row keep their boxes on the press, and nothing scrolls`, JSON.stringify(before) === JSON.stringify(after) && scrollBefore === scrollAfter,
          JSON.stringify(before) === JSON.stringify(after) ? `scrollY ${scrollBefore} -> ${scrollAfter}` : `before ${JSON.stringify(before)} after ${JSON.stringify(after)}`)
        const o = await page.evaluate(OVER, sel)
        check(1, `${label} list open: no ink or box past its card or the viewport, no sideways page scroll`, o.card <= 0.5 && o.viewport <= 0.5 && o.page === 0, JSON.stringify(o))
        const s = await page.evaluate(SCROLLERS, sel)
        check(1, `${label} list open: the page is the only scroller and the panel clips nothing (QA-21)`, s.scrollers.length === 0 && !s.panelClipped, JSON.stringify(s))
        const snap = await page.locator(`${sel} .sr-awp-panel`).ariaSnapshot()
        const items = (snap.match(/^\s*- listitem/gm) ?? []).length
        check(1, `${label} the panel is the region "All-white pigeon reports" with a list of ${FIGURE} items`, /- region "All-white pigeon reports"/.test(snap) && /- list\b/.test(snap) && String(items) === FIGURE, `${items} items`)
        const ids = await page.evaluate(s => {
          const out = []
          for (const scope of document.querySelectorAll(`${s} .sr-awp, ${s} .sr-awp-panel`)) {
            for (const el of [scope, ...scope.querySelectorAll('*')]) for (const a of ['id', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'for']) { const v = el.getAttribute(a); if (v) out.push(v) }
          }
          const n = document.querySelector(s + ' .sr-awp-num')
          return { ids: [...new Set(out)], resolves: document.getElementById(n.getAttribute('aria-controls')) === document.querySelector(s + ' .sr-awp-panel') }
        }, sel)
        check(1, `${label} every id and IDREF is index-keyed (no space, quote or comment word) and aria-controls names the panel`, ids.resolves && ids.ids.every(v => !/[\s"'<>&]/.test(v) && !/white|albino|pigeon|bird|flock/i.test(v)), JSON.stringify(ids.ids))
        await page.keyboard.press('Enter')
        await page.locator(`${sel} .sr-awp-panel`).waitFor({ state: 'detached' })
      }
    }
    check(1, `${engine} [${pass.id}] no page error in the open-list leg`, errors.length === 0, errors.join(' | '))
  } finally { await ctx.close() }
}

// -- Leg 2: the play, and leg 4: the network ------------------------------------------

const starts = page => page.evaluate(() => window.__awpStarts.length)
const running = page => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect?.target?.closest?.('.sr-awp-mark')).length)
const STILL = sel => {
  const m = document.querySelector(sel + ' .sr-awp-mark')
  return { cls: m.getAttribute('class'), parts: [...m.querySelectorAll('.sr-awp-sun, .sr-awp-rays, .sr-awp-bird, .sr-awp-head')].map(p => { const cs = getComputedStyle(p); return `${cs.animationName}|${cs.opacity}|${cs.transform}` }) }
}

async function motionLeg(engine, browser, base) {
  const { ctx, page } = await open(browser, base, { width: 390, height: 844 }, { css: MODE === 'broken' ? BREAK_MOTION : '', script: MODE === 'broken' ? BREAK_NETWORK : '' })
  try {
    await openStatistics(page)
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500)
    check(2, `${engine} the mark below the fold has not played`, (await starts(page)) === 0, `plays ${await starts(page)}`)
    await selectTab(page, 'Weather')
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(500)
    check(2, `${engine} Statistics hidden: no play and nothing of the mark running`, (await starts(page)) === 0 && (await running(page)) === 0, `plays ${await starts(page)}, running ${await running(page)}`)
    await selectTab(page, 'Statistics'); await settle(page)
    const g = await page.evaluate(s => {
      const m = document.querySelector(s + ' .sr-awp-mark').getBoundingClientRect(), bar = document.querySelector('.sr-navbar').getBoundingClientRect()
      return { top: m.top + scrollY, h: m.height, barTop: bar.top, barH: bar.height }
    }, ST)
    console.log(`MEASURE ${engine} 390x844: bottom bar ${g.barH.toFixed(1)}px, mark ${g.h.toFixed(1)}px`)
    await page.evaluate(y => window.scrollTo(0, y), g.top + g.h / 2 - g.barTop); await page.waitForTimeout(600)
    check(2, `${engine} the mark half under the bottom bar has not played`, (await starts(page)) === 0, `plays ${await starts(page)}`)
    await page.evaluate(y => window.scrollTo(0, y), g.top + g.h + 3 - g.barTop)
    await page.waitForFunction(() => window.__awpStarts.length > 0, null, { timeout: 3000 }).catch(() => {})
    const t0 = await page.evaluate(() => window.__awpStarts[0] ?? null)
    check(2, `${engine} the mark wholly clear of the bar plays once`, (await starts(page)) === 1, `plays ${await starts(page)}`)
    await page.waitForFunction(s => !document.querySelector(s + ' .sr-awp-mark').classList.contains('sr-awp-mark--play'), ST, { timeout: 7000, polling: 50 }).catch(() => {})
    const ended = await page.evaluate(() => performance.now())
    const still = await page.evaluate(STILL, ST)
    const ms = t0 === null ? null : ended - t0
    check(2, `${engine} the play ends inside five seconds on the still frame`, ms !== null && ms <= 5000 && !still.cls.includes('--play') && (await running(page)) === 0 && still.parts.every(p => p.startsWith('none|1|none')),
      `${ms === null ? 'no play' : Math.round(ms) + ' ms'}; ${JSON.stringify(still)}`)
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300)
    await page.evaluate(y => window.scrollTo(0, y), g.top + g.h + 3 - g.barTop); await page.waitForTimeout(500)
    await selectTab(page, 'Weather'); await page.waitForTimeout(200); await selectTab(page, 'Statistics'); await page.waitForTimeout(500)
    check(2, `${engine} scrolled away and back, and the tab left and shown again: no new play`, (await starts(page)) === 1, `plays ${await starts(page)}`)
    const num = page.locator(`${ST} .sr-awp-num`)
    featureRequests.seen = []; featureRequests.armed = true
    // The play the press starts is waited for itself, bounded, as the first one
    // is above (this was a 300 ms pause); a play that never comes is read and
    // failed below.
    await num.click(); await page.locator(`${ST} .sr-awp-panel`).waitFor()
    await page.waitForFunction(() => window.__awpStarts.length > 1, null, { timeout: 3000 }).catch(() => {})
    check(2, `${engine} a press that opens plays once more`, (await starts(page)) === 2, `plays ${await starts(page)}`)
    // The list leaving is waited for, bounded; the pause after it is the
    // window in which no play may start, which nothing in the page can report.
    await num.click(); await page.locator(`${ST} .sr-awp-panel`).waitFor({ state: 'detached', timeout: 5000 }).catch(() => {})
    await page.waitForTimeout(300)
    check(2, `${engine} a press that hides plays nothing`, (await starts(page)) === 2 && (await page.locator(`${ST} .sr-awp-panel`).count()) === 0, `plays ${await starts(page)}`)
    await page.waitForTimeout(500)
    featureRequests.armed = false
    check(4, `${engine} the play, opening the list and hiding it issue no request`, featureRequests.seen.length === 0, JSON.stringify(featureRequests.seen))
  } finally { await ctx.close() }
  // Reduced motion.
  const r = await open(browser, base, { width: 1280, height: 900 }, { reducedMotion: 'reduce', css: MODE === 'broken' ? BREAK_REDUCED : '' })
  try {
    await openStatistics(r.page)
    await r.page.locator(`${ST} .sr-awp-num`).scrollIntoViewIfNeeded(); await r.page.waitForTimeout(500)
    await r.page.locator(`${ST} .sr-awp-num`).click(); await r.page.locator(`${ST} .sr-awp-panel`).waitFor(); await r.page.waitForTimeout(300)
    check(2, `${engine} reduced motion: no play in view or on the press`, (await starts(r.page)) === 0, `plays ${await starts(r.page)}`)
    const forced = await r.page.evaluate(s => {
      const m = document.querySelector(s + ' .sr-awp-mark'); m.classList.add('sr-awp-mark--play')
      const parts = [...m.querySelectorAll('.sr-awp-sun, .sr-awp-rays, .sr-awp-bird, .sr-awp-head'), document.querySelector(s + ' .sr-awp-panel')]
      const names = parts.map(p => getComputedStyle(p).animationName)
      const anims = document.getAnimations().filter(a => a.effect?.target?.closest?.('.sr-awp-mark, .sr-awp-panel')).length
      m.classList.remove('sr-awp-mark--play')
      return { names, anims }
    }, ST)
    check(2, `${engine} reduced motion: every animated part computes animation none, even with the play class forced`, forced.names.every(n => n === 'none') && forced.anims === 0, JSON.stringify(forced))
  } finally { await r.ctx.close() }
}

// -- Leg 3: the paint ---------------------------------------------------------------

const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase()
async function pixels(buf) {
  const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return { w: info.width, h: info.height, at: (x, y) => { const i = (Math.round(y) * info.width + Math.round(x)) * 3; return [data[i], data[i + 1], data[i + 2]] } }
}

async function paintLeg(engine, browser, base) {
  const { ctx, page } = await open(browser, base, { width: 1280, height: 900 }, { reducedMotion: 'reduce', deviceScaleFactor: 2, css: MODE === 'broken' ? BREAK_PAINT : '' })
  try {
    await openStatistics(page)
    for (const theme of ['light', 'dark']) {
      await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme)
      const mark = page.locator(`${ST} .sr-awp-mark`)
      await mark.evaluate(el => el.scrollIntoView({ block: 'center' })); await settle(page)
      const box = await mark.boundingBox()
      const px = await pixels(await page.screenshot({ clip: { x: box.x - 6, y: box.y - 6, width: box.width + 12, height: box.height + 12 } }))
      const s = px.w / (box.width + 12), u = box.width / 64
      // viewBox points: inside the bird's body; inside the disc and clear of the bird; the surface beside the mark.
      const P = (vx, vy) => px.at((6 + vx * u) * s, (6 + vy * u) * s)
      const bird = P(41, 28), disc = P(24, 46), surface = P(-4, 2)
      check(3, `${engine} ${theme}: the bird against its edge, the disc, from pixels`, ratio(bird, disc) >= 3, `${ratio(bird, disc).toFixed(2)}:1 (${hex(bird)} on ${hex(disc)})`)
      check(3, `${engine} ${theme}: the disc against the surface, from pixels`, ratio(disc, surface) >= 3, `${ratio(disc, surface).toFixed(2)}:1 (${hex(disc)} on ${hex(surface)})`)
      const num = page.locator(`${ST} .sr-awp-num`)
      await num.click()
      const m = page.locator(`${ST} .sr-awp-panel mark`).first()
      // Centred, so the line under the phrase is inside the viewport the shot is taken from.
      await m.waitFor(); await m.evaluate(el => el.scrollIntoView({ block: 'center' }))
      // The phrase's text made transparent for this shot only, so the one line left is the underline.
      const veil = await page.addStyleTag({ content: '.sr-awp-hit { color: transparent !important; }' })
      await settle(page)
      const mb = await m.boundingBox()
      const up = await pixels(await page.screenshot({ clip: { x: mb.x, y: mb.y, width: mb.width, height: mb.height + 10 } }))
      await veil.evaluate(n => n.remove())
      const panel = up.at(1, 1)
      let best = { r: 0, c: panel }
      for (let y = 0; y < up.h; y++) {
        const row = []
        for (let x = Math.round(up.w * 0.1); x < up.w * 0.9; x++) row.push(up.at(x, y))
        row.sort((a, b) => lum(a) - lum(b))
        const c = row[row.length >> 1]
        if (ratio(c, panel) > best.r) best = { r: ratio(c, panel), c }
      }
      check(3, `${engine} ${theme}: the matched phrase's underline against the panel, from pixels`, best.r >= 3, `${best.r.toFixed(2)}:1 (${hex(best.c)} on ${hex(panel)})`)
      await num.click()
    }
  } finally { await ctx.close() }
}

// -- The run --------------------------------------------------------------------------

const STACK = await fontStack()
console.log(`all-white pigeon: ${FIGURE} counted reports in the backup (mode: expect-${MODE}); font stack ${STACK.first}, ${STACK.rest}; asked for ${ASK_FIRST ? STACK.first : 'no face'}${process.env.SR_VERIFY_FACE_DIR ? ' (served from SR_VERIFY_FACE_DIR)' : ''}`)
if (slowBanner()) console.log(slowBanner())
const { base, close } = await serveDist(DIST, { routes: stubBackend, fallback: 'index' })
const started = Date.now()
const FIRST = { id: 'first', css: '' }
const FALLBACK = { id: 'fallback', css: `:root { --font-sans: ${STACK.rest} !important; }` }
let passCount = 0
// Declared counts, accumulated as the passes run. Leg 1, per pass: two tabs at
// two sizes (both on the phone tier, so the 44px target is read at each, and at
// 393px with 100% text it is the min-height, not the text, that makes it), eight
// checks each, and one page-error check; plus a face check at each of those four
// settings where one is owed (the first face when asked for, the fallback always).
// Leg 2 is ten checks per engine, leg 3 six (three in each theme), leg 4 one.
const EXPECTED = [0, 0, 0, 0]
try {
  for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await type.launch()
    try {
      // A rehearsal that went at full speed must not read as one.
      await slowCheck(name, { browser, url: base })
      const probe = await open(browser, base, { width: 800, height: 600 })
      const has = (await probe.page.evaluate(FACE_TEST, { sel: 'body', first: STACK.first }))?.available === true
      await probe.ctx.close()
      const passes = has && FALLBACK_SHIPPED ? [FIRST, FALLBACK] : [FIRST]
      if (!has) console.log(`MEASURE ${name} face: ${STACK.first} is not available here${ASK_FIRST ? ', though the run was asked for it' : ', and the run was not asked for it'}, so leg 1 measured the fallback only`)
      passCount += passes.length
      for (const pass of passes) {
        EXPECTED[0] += 2 * 2 * 8 + 1 + ((pass.id === 'first' && ASK_FIRST) || pass.id === 'fallback' ? 4 : 0)
        await layoutLeg(name, browser, base, pass)
      }
      EXPECTED[1] += 10; EXPECTED[3] += 1
      await motionLeg(name, browser, base)
      EXPECTED[2] += 6
      await paintLeg(name, browser, base)
    } finally { await browser.close() }
  }
} finally { await close() }

const seconds = Math.round((Date.now() - started) / 1000)
for (let i = 0; i < 4; i++) {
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
  const sees = legFailures.every(n => n > 0)
  console.log(`expect-broken: ${legFailures.map((n, i) => `leg ${i + 1} ${n} of ${legMeasured[i]} failed`).join(', ')}; ${seconds} s`)
  console.log(failures.length ? `HARNESS CANNOT CERTIFY: ${failures.join('; ')}` : sees ? 'HARNESS DISCRIMINATES' : 'HARNESS IS BLIND: a leg saw no failure with its defect forced')
  process.exit(sees && failures.length === 0 ? 0 : 1)
}
