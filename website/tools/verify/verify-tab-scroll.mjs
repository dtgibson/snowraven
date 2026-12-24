// Real-engine verification that a tab opens at its top (fixes-and-tauri-2-13).
//
// Every tab stays mounted under `display: none`, so they share the window's one
// scroll offset. `useTabScrollReset` puts it back to the top when the showing tab
// changes. jsdom has no layout, so what the user sees is measured here, in
// Chromium AND WebKit, at a phone and a desktop width:
//
//   1. EVERY ROUTE into a switch, from one roster: the nav (the phone's bar and
//      its More sheet, the desktop list), Search's tab, species and location
//      rows (opened with focus in the page and with focus on the nav, because
//      closing Search restores focus with a plain `focus()`), a species link in
//      a tab, Statistics' links to Settings and to Weather, and the Map
//      Explorer's link to Multimedia. Each leaves from a page scrolled at least
//      SCROLLED px and ends at the top, or on the target its arrival names.
//   2. WHAT MUST NOT MOVE: pressing the tab already showing, and a jump inside a
//      tab, which lands on its section; and a switch made while that jump is
//      still gliding, which ends the glide and leaves the new tab at its top.
//   3. FULL SCREEN, on the Family Tree: a normal exit returns the page to its
//      place, and leaving the tab while expanded, through Search, restores
//      nothing.
//   4. THE TOP INSET, with the Android root class and a 48px inset: a species
//      opened from another tab, and a pick from Slashes and spuhs, stop below
//      the status bar instead of under it. The iOS half reads `env()`, which a
//      desktop engine cannot be given; androidInsetsCss.test.ts holds the two
//      halves to each other.
//
// NOT MEASURED HERE: an iOS widget link. It needs the native bridge, and it ends
// in the same `setActiveTab` as every route above.
//
// THE APPARATUS: `<main>` is given a tall floor and the tab being left a blank
// strip above it, so every route leaves from a scrolled page and no page is short
// enough for the browser to clamp the offset to 0 and hide the defect. Neither
// touches the tab arrived at.
//
// HERMETIC: a stubbed backend answers the stored-file routes from the synthetic
// demo dataset, with no keys, and every other backend path with a 404, so nothing
// is forwarded to eBird; every other host is refused in the browser. Both are
// counted and printed.
//
//   node verify-tab-scroll.mjs [dist] [--expect-broken] [--engine=chromium|webkit]
//
// `--expect-broken` is for a build from before the reset and the inset margin:
// every route in leg 1, the gliding switch in leg 2, the departure in leg 3 and
// leg 4 must each be seen to fail there.

import { resolve } from 'node:path'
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
const BROKEN = process.argv.includes('--expect-broken')
const ONLY_ENGINE = (process.argv.find(a => a.startsWith('--engine=')) ?? '').slice('--engine='.length) || null
if (ONLY_ENGINE && !['chromium', 'webkit'].includes(ONLY_ENGINE)) throw new Error(`--engine= takes chromium or webkit, not ${ONLY_ENGINE}`)
const ENGINES = [['chromium', chromium], ['webkit', webkit]].filter(([n]) => !ONLY_ENGINE || n === ONLY_ENGINE)
const VIEWPORTS = [['phone', { width: 393, height: 800 }], ['desktop', { width: 1280, height: 800 }]]

/** How far down the page every departure is, at least. */
const SCROLLED = 300
const INSET = 48

// -- The stubbed backend ------------------------------------------------------

const DEMO = buildDemoData()
const FILES = {
  ebird: { filename: 'MyEBirdData.csv', uploadedAt: '2026-06-01T00:00:00Z' },
  ml: { filename: 'ML_export.csv', uploadedAt: '2026-06-01T00:00:00Z' },
}
const ebirdBacked = []
let refusedHosts = 0
function stubBackend(p, req, res) {
  const send = (type, body) => { res.writeHead(200, { 'content-type': type }); res.end(body); return true }
  if (p === '/settings/files' && req.method === 'GET') return send('application/json', JSON.stringify(FILES))
  if (p === '/settings/files/ebird' && req.method === 'GET') return send('text/csv', DEMO.ebirdCsv)
  if (p === '/settings/files/ml' && req.method === 'GET') return send('text/csv', DEMO.mlCsv)
  if (p === '/settings/keys') return send('application/json', JSON.stringify({ ebird: null, openweather: null }))
  if (/^\/(map|checklists|taxonomy)\b/.test(p)) ebirdBacked.push(`${req.method} ${p}`)
  if (/^\/(settings|weather|tide|map|media|taxonomy|checklists|version)\b/.test(p)) {
    req.resume(); res.writeHead(404); res.end('not found'); return true
  }
  return false
}

// -- Checks -------------------------------------------------------------------

const failures = []
let measured = 0
let brokenSeen = 0
/** `defect` marks a row a build from before the fix must fail. */
function check(name, ok, detail, { defect = false } = {}) {
  measured++
  if (BROKEN && defect) {
    if (!ok) brokenSeen++
    else failures.push(`${name} (passed on a build that should fail it)`)
    console.log(`${ok ? 'MISSED' : 'SEEN  '}  ${name}  ${detail}`)
    return
  }
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`)
  if (!ok) failures.push(name)
}

// -- The page -----------------------------------------------------------------

const settle = page => page.evaluate(() => new Promise(r => { const f = window.__srRealFrame || requestAnimationFrame; f(() => f(r)) }))
/** One of the page's own frame callbacks, late ones included: what an arrival waits for before it scrolls. */
const appFrame = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => r())))

/** The offset once nothing has moved it for 400 ms, with the app's own frame callback come and gone. */
async function atRest(page) {
  await appFrame(page)
  await appFrame(page)
  await page.evaluate(() => new Promise(done => {
    const frame = window.__srRealFrame || requestAnimationFrame
    let last = window.scrollY, since = performance.now()
    const look = now => {
      if (window.scrollY !== last) { last = window.scrollY; since = now }
      if (now - since > 400) done()
      else frame(look)
    }
    frame(look)
  }))
  return page.evaluate(() => Math.round(window.scrollY))
}

const PANEL = {
  Weather: 'panel-weather', Statistics: 'panel-birding-stats', 'Breeding Codes': 'panel-breeding-codes',
  Checklists: 'panel-checklists', Settings: 'panel-settings', 'Species Detail': 'panel-species-detail',
  'Hotspot Reports': 'panel-hotspot-reports', 'Map Explorer': 'panel-map-explorer', Multimedia: 'panel-life-list',
  'Family Tree': 'panel-family-tree',
}
const shown = (page, tab) => page.waitForFunction(id => (document.getElementById(id)?.getClientRects().length ?? 0) > 0, PANEL[tab], { timeout: 15_000 })

/** What each source tab has drawn when it is ready to be left. */
const READY = {
  Statistics: '#panel-birding-stats .sr-wx-route',
  'Breeding Codes': '#panel-breeding-codes .sr-birdname-link',
  'Map Explorer': '#panel-map-explorer [aria-label="Map view mode"] button',
  'Species Detail': '#panel-species-detail [role="combobox"]',
  'Hotspot Reports': '#panel-hotspot-reports [role="combobox"]',
  'Family Tree': '#panel-family-tree .sr-ft-host',
  Checklists: '#panel-checklists .sr-birdname-link',
  Multimedia: '#panel-life-list .sr-birdname-link',
}

async function goTo(page, tab) {
  await selectTab(page, tab)
  await shown(page, tab)
  if (READY[tab]) await page.locator(READY[tab]).first().waitFor({ state: 'visible', timeout: 60_000 })
  // The More sheet has gone, and with it the scroll it may hold still.
  await page.waitForFunction(() => !document.querySelector('.sr-nav-sheet-root'), null, { timeout: 5000 })
  await settle(page)
}

/** A blank strip above the tab being left, and nowhere else. */
const strip = (page, tab) => page.evaluate(id => {
  let s = document.getElementById('sr-verify-strip')
  if (!s) { s = document.createElement('style'); s.id = 'sr-verify-strip'; document.head.appendChild(s) }
  s.textContent = `#sr-main { min-height: 4000px !important } ${id ? `#${id} { margin-top: 900px !important }` : ''}`
}, tab ? PANEL[tab] : null)

/** Scroll the page so `locator` sits mid-window (or to `y`), and prove the scroll held. */
async function scrollFor(page, locator) {
  if (locator) await locator.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  else await page.evaluate(() => window.scrollTo({ top: 1000, behavior: 'instant' }))
  const y = await atRest(page)
  if (y < SCROLLED) throw new Error(`the page left from ${y}px, under ${SCROLLED}: the route would prove nothing`)
  return y
}

async function searchFor(page, text, group) {
  await page.keyboard.press('Control+k')
  const input = page.locator('.sr-palette-panel .sr-palette-input')
  await input.waitFor({ timeout: 5000 })
  await page.waitForFunction(() => document.activeElement?.classList.contains('sr-palette-input'))
  await input.fill(text)
  const row = page.locator('.sr-palette-panel').getByRole('group', { name: group, exact: true })
    .getByRole('option').filter({ hasText: text }).first()
  await row.waitFor({ timeout: 15_000 })
  await row.click()
  await page.waitForSelector('.sr-palette-panel', { state: 'detached', timeout: 5000 })
}

const topOf = (page, sel) => page.evaluate(s => {
  const el = [...document.querySelectorAll(s)].find(e => e.getClientRects().length > 0)
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), text: (el.textContent ?? '').trim().slice(0, 40) }
}, sel)

// The three shapes an arrival takes.
/** At the top of the page. */
const AT_TOP = async page => { const y = await atRest(page); return { ok: y === 0, detail: `offset ${y}` } }
/** On Species Detail, whose root its own scroll brings to the window's top edge. */
const ON_SPECIES = name => async page => {
  await page.waitForFunction(n => document.querySelector('#panel-species-detail [role="combobox"]')?.value === n, name, { timeout: 15_000 })
  const y = await atRest(page)
  const root = await topOf(page, '#panel-species-detail [role="combobox"]')
  return { ok: y < SCROLLED && root !== null && root.top >= 0 && root.bottom <= 400, detail: `offset ${y}, species picker at ${root?.top}` }
}
/** On Hotspot Reports, with the report's header drawn whole. */
const ON_REPORT = name => async page => {
  await page.waitForFunction(n => [...document.querySelectorAll('.sr-hsr-report .sr-hsr-name')].some(e => e.getClientRects().length && e.textContent.includes(n)), name, { timeout: 15_000 })
  const y = await atRest(page)
  const head = await topOf(page, '#panel-hotspot-reports .sr-hsr-report header')
  const { h, bar } = await page.evaluate(() => ({ h: innerHeight, bar: document.querySelector('.sr-navbar')?.getBoundingClientRect().height ?? 0 }))
  // The browser scrolls no further than it must, so a header taller than what is
  // left of the window shows its start.
  return { ok: y < SCROLLED && head !== null && head.top >= 0 && head.top < h - bar, detail: `offset ${y}, header ${head?.top} to ${head?.bottom}` }
}

const PLACE = 'Jamaica Bay'
const SPECIES = 'Song Sparrow'

// -- Leg 1: the roster ---------------------------------------------------------

/** `act(page, control)`: `control` is what `from` named, already mid-window. */
const ROUTES = [
  { name: 'nav, to a tab in the bar', from: 'Breeding Codes', to: 'Statistics', act: page => selectTab(page, 'Statistics') },
  { name: 'nav, to a tab in the More sheet', from: 'Statistics', to: 'Breeding Codes', act: page => selectTab(page, 'Breeding Codes') },
  { name: 'nav, to Settings', from: 'Statistics', to: 'Settings', act: page => selectTab(page, 'Settings') },
  { name: 'Search, a tab, focus in the page', from: 'Breeding Codes', to: 'Checklists', focus: '#panel-breeding-codes .sr-birdname-link', act: page => searchFor(page, 'Checklists', 'Destinations') },
  { name: 'Search, a tab, focus on the nav', from: 'Breeding Codes', to: 'Checklists', focus: 'nav', act: page => searchFor(page, 'Checklists', 'Destinations') },
  { name: 'Search, a species', from: 'Breeding Codes', to: 'Species Detail', land: ON_SPECIES(SPECIES), act: page => searchFor(page, SPECIES, 'Species') },
  { name: 'Search, a location', from: 'Breeding Codes', to: 'Hotspot Reports', land: ON_REPORT(PLACE), act: page => searchFor(page, PLACE, 'Locations') },
  { name: 'a species link in a tab', from: 'Breeding Codes', to: 'Species Detail', control: page => page.locator('#panel-breeding-codes .sr-birdname-link:visible').nth(6), land: 'the link' },
  { name: 'Statistics to Settings', from: 'Statistics', to: 'Settings', control: page => page.locator('#panel-birding-stats').getByRole('button', { name: 'Add a key in Settings' }).first() },
  { name: 'Statistics to Weather', from: 'Statistics', to: 'Weather', control: page => page.locator('#panel-birding-stats .sr-wx-route').first() },
  { name: 'Map Explorer to Multimedia', from: 'Map Explorer', to: 'Multimedia', control: page => page.locator('#panel-map-explorer').getByRole('button', { name: /target species$/ }) },
]

async function legRoutes(page, label, viewport) {
  for (const r of ROUTES) {
    const name = `${label} ${r.name}`
    await strip(page, r.from)
    // The destination has been open before, so it draws at its full height at
    // once: a first opening is short for a moment, and the browser clamps it.
    await goTo(page, r.to)
    await goTo(page, r.from)
    if (r.from === 'Map Explorer') {
      await page.locator('#panel-map-explorer [aria-label="Map view mode"]').getByRole('button', { name: /Media Targets/ }).click()
      const filters = page.locator('#panel-map-explorer').getByRole('button', { name: 'Open map filters' })
      if (viewport.width <= 640) await filters.click()
      await r.control(page).waitFor({ timeout: 30_000 })
    }
    const control = r.control?.(page)
    const from = await scrollFor(page, control)
    if (r.focus) {
      const sel = r.focus === 'nav' ? '.sr-navbar-cell--active, .sr-nav-item--active, .sr-navbar-cell' : r.focus
      const took = await page.evaluate(s => {
        const el = [...document.querySelectorAll(s)].find(e => e.getClientRects().length > 0)
        el?.focus({ preventScroll: true })
        return !!el && document.activeElement === el
      }, sel)
      if (!took) throw new Error(`${name}: focus did not reach ${sel}`)
    }
    let land = r.land ?? AT_TOP
    if (land === 'the link') land = ON_SPECIES((await control.textContent()).trim())
    if (control) await control.click()
    else await r.act(page)
    await shown(page, r.to)
    const { ok, detail } = await land(page)
    // Species Detail's own scroll already brought it to its root before the
    // reset existed, so only the other arrivals are broken there.
    check(name, ok, `left from ${from}; ${detail}`, { defect: r.to !== 'Species Detail' })
  }
}

// -- Leg 2: what must not move ---------------------------------------------------

/**
 * How far the glide has gone when the tab is left. A long way down and still a
 * long way from its end is where it moves fastest, and what it carries onto the
 * new tab when nothing takes it out grows with its speed: leaving just past
 * 300px measured about a third of the most.
 */
const LEAVE_PAST = { phone: 4000, desktop: 2000 }

/**
 * Leave the tab at the glide's fastest, for a tab in the phone's bar (the More
 * sheet would hold the glide still first), and end at the top. The PAGE presses
 * the control, from a timer after the frame that passed the mark, because a
 * press the driver sends can arrive after a short glide has ended.
 */
async function leaveMidGlide(page, label, jump) {
  const end = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  await jump.click()
  const left = await page.evaluate(({ past, tab }) => new Promise((done, fail) => {
    const frame = window.__srRealFrame || requestAnimationFrame
    const button = [...document.querySelectorAll('.sr-navbar-cell, [role="tab"]')]
      .find(b => b.getClientRects().length > 0 && (b.textContent.trim() || b.getAttribute('aria-label')) === tab)
    if (!button) { fail(new Error(`no ${tab} control on the nav`)); return }
    const until = performance.now() + 5000
    const look = () => {
      if (window.scrollY > past) setTimeout(() => { const y = Math.round(window.scrollY); button.click(); done(y) }, 0)
      else if (performance.now() > until) fail(new Error(`the glide stopped at ${window.scrollY}, short of ${past}`))
      else frame(look)
    }
    frame(look)
  }), { past: LEAVE_PAST[label.split(' ')[1]], tab: 'Weather' })
  await shown(page, 'Weather')
  const y = await atRest(page)
  check(`${label} a switch while that jump is gliding`, y === 0, `left at ${left} of ${end}; offset ${y}`, { defect: true })
}

async function legStays(page, label) {
  await strip(page, null)
  await goTo(page, 'Breeding Codes')
  await goTo(page, 'Statistics')
  const before = await scrollFor(page)
  await selectTab(page, 'Statistics')
  const after = await atRest(page)
  check(`${label} pressing the tab already showing`, after === before, `${before} then ${after}`)

  const jump = () => page.locator('#panel-birding-stats nav a').last()
  const target = await jump().getAttribute('href')
  await jump().click()
  await atRest(page)
  const sec = await topOf(page, target)
  check(`${label} a jump inside Statistics`, sec !== null && sec.top >= -1 && sec.top < 200, `${target} at ${sec?.top}`)

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await atRest(page)
  await leaveMidGlide(page, label, jump())
}

// -- Leg 3: full screen ------------------------------------------------------------

async function legFullscreen(page, label, phone) {
  const opener = () => page.locator('#panel-family-tree').getByRole('button', { name: phone ? 'Open the tree' : 'Enter fullscreen' })
  const open = async () => {
    await opener().click()
    await page.waitForSelector('.sr-ft-host.sr-map-fs-panel')
    await settle(page)
  }
  await strip(page, 'Family Tree')
  await goTo(page, 'Checklists')
  await goTo(page, 'Family Tree')
  // The phone opens on the table; the tree is the view with a full screen.
  await page.locator('#panel-family-tree').getByRole('button', { name: 'Tree', exact: true }).click()
  await opener().waitFor({ timeout: 30_000 })
  const before = await scrollFor(page, opener())
  await open()
  await page.getByRole('button', { name: 'Exit fullscreen' }).click()
  await page.waitForSelector('.sr-ft-host.sr-map-fs-panel', { state: 'detached' })
  const after = await atRest(page)
  check(`${label} full screen, a normal exit keeps the place`, after === before, `${before} then ${after}`)

  await open()
  await searchFor(page, 'Checklists', 'Destinations')
  await shown(page, 'Checklists')
  const y = await atRest(page)
  const lock = await page.evaluate(() => ({ overflow: document.body.style.overflow, attr: document.documentElement.hasAttribute('data-sr-fs-open') }))
  check(`${label} leaving the tab while expanded restores nothing`, y === 0 && lock.overflow !== 'hidden' && !lock.attr, `offset ${y}, body overflow "${lock.overflow}"`, { defect: true })
}

// -- Leg 4: the top inset -------------------------------------------------------------

async function legInset(page, label) {
  await page.evaluate(px => {
    document.documentElement.classList.add('sr-android-app')
    document.documentElement.style.setProperty('--sr-inset-top', `${px}px`)
  }, INSET)
  const applied = () => page.evaluate(() => ({
    pad: getComputedStyle(document.body).paddingTop, cls: document.documentElement.classList.contains('sr-android-app'),
  }))
  await strip(page, 'Breeding Codes')
  await goTo(page, 'Breeding Codes')
  const link = page.locator('#panel-breeding-codes .sr-birdname-link:visible').nth(6)
  await scrollFor(page, link)
  const name = (await link.textContent()).trim()
  await link.click()
  await ON_SPECIES(name)(page)
  let state = await applied()
  if (!state.cls || state.pad !== `${INSET}px`) throw new Error(`the inset is not applied: ${JSON.stringify(state)}`)
  const text = await page.evaluate(() => {
    // The first text the tab draws: what the bar would cover.
    const walk = document.createTreeWalker(document.getElementById('panel-species-detail'), NodeFilter.SHOW_TEXT)
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.data.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(n)
      const r = range.getBoundingClientRect()
      if (r.width > 1 && r.height > 1) return { top: Math.round(r.top), text: n.data.trim().slice(0, 30) }
    }
    return null
  })
  check(`${label} a species opened from another tab stops below the status bar`, text !== null && text.top >= INSET && text.top < INSET + 60, `"${text?.text}" at ${text?.top}, bar ${INSET}`, { defect: true })

  await page.locator('#panel-species-detail [data-sls] .sr-ssx-toggle').click()
  const row = page.locator('#panel-species-detail .sr-ssp-panel .sr-ssx-list button').first()
  await row.waitFor()
  await row.click()
  await page.waitForFunction(() => document.activeElement?.classList.contains('sr-sd-detail'), null, { timeout: 10_000 })
  await atRest(page)
  state = await applied()
  const detail = await topOf(page, '.sr-sd-detail')
  check(`${label} a pick from Slashes and spuhs stops below the status bar`, state.cls && detail !== null && Math.abs(detail.top - INSET) <= 1, `detail at ${detail?.top}, bar ${INSET}`, { defect: true })
}

// -- The run ---------------------------------------------------------------------------

const banner = slowBanner()
if (banner) console.log(banner)
const PER_CONFIG = ROUTES.length + 3 + 2 + 2
const startedAt = Date.now()
const server = await serveDist(DIST, { routes: stubBackend })
try {
  for (const [engine, type] of ENGINES) {
    const browser = await type.launch()
    try {
      await slowCheck(engine, { browser, url: server.base })
      for (const [size, viewport] of VIEWPORTS) {
        const ctx = await browser.newContext({ viewport, hasTouch: size === 'phone' })
        await ctx.route('**/*', route => {
          if (new URL(route.request().url()).origin === server.base) return route.continue()
          refusedHosts++
          return route.abort()
        })
        const page = await ctx.newPage()
        await page.goto(server.base, { waitUntil: 'domcontentloaded' })
        // Both files are stored, so the setup flow has no reason to open; if a
        // later rule opens it, clear it.
        const setup = setupDialog(page)
        if (await setup.waitFor({ state: 'visible', timeout: 3000 }).then(() => true, () => false)) await dismissSetup(setup)
        const label = `${engine} ${size}`
        await legRoutes(page, label, viewport)
        await legStays(page, label)
        await legFullscreen(page, label, size === 'phone')
        await legInset(page, label)
        await ctx.close()
      }
    } finally { await browser.close() }
  }
} finally { await server.close() }

const expected = ENGINES.length * VIEWPORTS.length * PER_CONFIG
if (measured !== expected) failures.push(`measured ${measured} of ${expected} rows`)
console.log(`MEASURE ${measured} rows, ${refusedHosts} requests to other hosts refused, ${ebirdBacked.length} eBird-backed paths answered here (${[...new Set(ebirdBacked)].join(', ')}), ${Math.round((Date.now() - startedAt) / 1000)} s`)
if (BROKEN) console.log(`MEASURE defects seen: ${brokenSeen}`)
if (failures.length) {
  console.log(`\n${failures.length} FAILED\n${failures.map(f => `  ${f}`).join('\n')}`)
  process.exit(1)
}
console.log(BROKEN ? '\nevery defect was seen' : '\nall green')
