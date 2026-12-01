// Built-app contrast probe for sci-name-contrast-docs-tauri (scratch, never committed).
// Serves frontend/dist with a stub backend that answers the demo export and the
// bundled taxonomy; nothing is forwarded to a real backend, and every request
// to a non-loopback origin is aborted and counted. So no eBird request can be
// made by construction; the probe still counts the eBird-backed paths the app
// asked the stub for, and fails if any non-loopback request was attempted and
// not aborted.
//
//   node contrast.mjs <dist> <face: inter|sf> [engines=chromium,webkit]
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const VERIFY = join(ROOT, 'website/tools/verify')
const { serveDist } = await import(pathToFileURL(join(VERIFY, 'serveDist.mjs')).href)
const { requirePlaywright } = await import(pathToFileURL(join(VERIFY, 'playwright.mjs')).href)
const { dismissWelcome } = await import(pathToFileURL(join(VERIFY, 'dismissWelcome.mjs')).href)
const { demoHotspotIdsByRegion } = await import(pathToFileURL(join(ROOT, 'website/tools/gen-demo-data.mjs')).href)
const pw = requirePlaywright()

const DIST = process.argv[2]
const FACE = process.argv[3]
const ENGINES = (process.argv[4] ?? 'chromium,webkit').split(',')
const ONLY_TARGETS = process.env.ONLY_TARGETS === '1'
if (FACE === 'inter') process.env.SR_VERIFY_FACE_DIR = process.env.SR_VERIFY_FACE_DIR || ''
else delete process.env.SR_VERIFY_FACE_DIR

const CSV = readFileSync(join(ROOT, 'website/demo/snowraven-demo-ebird-backup.csv'), 'utf8')
const ML = readFileSync(join(ROOT, 'website/demo/snowraven-demo-ml-export.csv'), 'utf8')
const TAXONOMY = JSON.parse(readFileSync(join(ROOT, 'frontend/src/assets/ebird-taxonomy.json'), 'utf8'))
const HOTSPOTS = demoHotspotIdsByRegion()
const EBIRD_BACKED = /^\/(map|checklists|hotspot|weather|tide|nominatim|media)(\/|$)|^\/version\/check/

// Keyed Targets (ONLY_TARGETS=1): the capture's county stand-ins, built from the demo data.
const recorded = new Set(CSV.split('\n').slice(1).map(l => l.split(',')[1]).filter(Boolean))
const EXTRAS = ['Tundra Swan', 'Ring-necked Duck', 'Hooded Merganser', 'Ruffed Grouse', 'Pied-billed Grebe', 'Yellow-billed Cuckoo', 'Common Nighthawk', 'Sora', 'American Woodcock', 'American Bittern', 'Broad-winged Hawk', 'Red-headed Woodpecker', 'Yellow-bellied Sapsucker', 'Acadian Flycatcher', 'Blue-headed Vireo', 'Common Raven', 'Winter Wren', 'Golden-crowned Kinglet', 'Hermit Thrush', 'Worm-eating Warbler', 'Louisiana Waterthrush', 'Hooded Warbler', 'Canada Warbler', 'Bobolink']
const tcode = n => (Object.hasOwn(TAXONOMY.byCom, n.toLowerCase()) ? TAXONOMY.byCom[n.toLowerCase()] : null)
const TSPECIES = [...new Set([...recorded, ...EXTRAS])].filter(n => tcode(n)).map(n => ({ speciesCode: tcode(n), commonName: n }))
let tseed = 1009
const trnd = () => { tseed = (tseed * 16807) % 2147483647; return tseed / 2147483647 }
const tday = (regionCode, date) => ({ regionCode, date, species: TSPECIES.filter(() => trnd() < 0.22).map((x, i) => ({ speciesCode: x.speciesCode, obsDt: `${date} 07:${String(i % 60).padStart(2, '0')}`, locId: null, locName: 'Demo location', lat: null, lng: null })) })
const asked = new Map()
function routes(p, req, res) {
  const json = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)) }
  if (p === '/settings/files') return json({ ebird: { filename: 'MyEBirdData.csv', uploadedAt: '2026-06-01T00:00:00Z' }, ml: { filename: 'ml.csv', uploadedAt: '2026-06-01T00:00:00Z' } }), true
  if (p === '/settings/files/ebird') { res.writeHead(200, { 'content-type': 'text/csv' }); res.end(CSV); return true }
  if (p === '/settings/files/ml') { res.writeHead(200, { 'content-type': 'text/csv' }); res.end(ML); return true }
  if (p === '/settings/keys') return json({ ebird: ONLY_TARGETS ? 'demo-probe-not-a-key' : null, openweather: null }), true
  if (ONLY_TARGETS && p === '/map/county-species') { asked.set(p, (asked.get(p) ?? 0) + 1); const q = new URL(req.url, 'http://x').searchParams; return json({ regionCode: q.get('regionCode'), speciesCount: TSPECIES.length, species: TSPECIES }), true }
  if (ONLY_TARGETS && p === '/map/county-day-obs') { asked.set(p, (asked.get(p) ?? 0) + 1); const q = new URL(req.url, 'http://x').searchParams; return json(tday(q.get('regionCode') ?? '', q.get('date') ?? '')), true }
  if (p === '/taxonomy/codes') {
    let body = ''
    req.on('data', c => { body += c })
    req.on('end', () => {
      const codes = {}
      try { for (const sp of JSON.parse(body).species) { const n = String(sp.commonName).toLowerCase(); if (Object.hasOwn(TAXONOMY.byCom, n)) codes[sp.commonName] = TAXONOMY.byCom[n] } } catch { /* none */ }
      json({ codes })
    })
    return true
  }
  if (p === '/map/hotspot-region') {
    asked.set(p, (asked.get(p) ?? 0) + 1)
    const region = new URL(req.url, 'http://x').searchParams.get('regionCode') ?? ''
    return json(Object.hasOwn(HOTSPOTS, region) ? HOTSPOTS[region] : []), true
  }
  if (EBIRD_BACKED.test(p)) { asked.set(p.split('/').slice(0, 3).join('/'), (asked.get(p.split('/').slice(0, 3).join('/')) ?? 0) + 1); res.writeHead(404); res.end('not found'); return true }
  if (p.startsWith('/settings/') || p.startsWith('/taxonomy') || p.startsWith('/version') || p.startsWith('/stats') || p.startsWith('/health')) {
    if (req.method !== 'GET') return json({ ok: true }), true
    res.writeHead(404); res.end('not found'); return true
  }
  return false
}

const { base, close } = await serveDist(DIST, { routes })
let external = 0

// --- In-page helpers --------------------------------------------------------
const COLLECT = ({ root, want }) => {
  const toRgb = (c) => { const d = document.createElement('div'); d.style.color = c; document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v }
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 } }
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
  const over = (t, u) => ({ r: t.r * t.a + u.r * (1 - t.a), g: t.g * t.a + u.g * (1 - t.a), b: t.b * t.a + u.b * (1 - t.a), a: 1 })
  const hex = (c) => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()
  const behind = (el) => {
    const layers = []
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break } }
    return layers.reverse().reduce((acc, l) => over(l, acc), { r: 255, g: 255, b: 255, a: 1 })
  }
  const opacityOf = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o }
  const targets = Object.fromEntries(Object.entries(want).map(([k, v]) => [toRgb(`var(${v})`) , k]))
  const fills = {}
  for (const t of ['--sr-surface', '--sr-bg', '--sr-surface-faint', '--sr-surface-subtle', '--sr-accent-bg', '--sr-accent-bg-hover', '--sr-quote-bg', '--sr-error-bg', '--sr-warning-bg', '--sr-accent-surface']) {
    const v = cssVar(t); if (v) fills[hex(parse(toRgb(v)))] = t
  }
  const out = []
  const r = typeof root === 'string' ? document.querySelector(root) : document.body
  if (!r) return { out, missing: true }
  const tw = document.createTreeWalker(r, NodeFilter.SHOW_TEXT)
  for (let t = tw.nextNode(); t; t = tw.nextNode()) {
    const el = t.parentElement
    if (!t.textContent.trim() || !el || el.closest('.sr-only,[aria-hidden="true"] .sr-only') || el.getClientRects().length === 0) continue
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden') continue
    const token = targets[cs.color]
    if (!token) continue
    const op = opacityOf(el)
    if (op < 0.05) continue
    const bg = behind(el)
    const fg0 = parse(cs.color)
    const fg = over({ ...fg0, a: fg0.a * op }, bg)
    const a = lum(fg), b = lum(bg)
    out.push({ token, fill: fills[hex(bg)] ?? hex(bg), ratio: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(3), text: t.textContent.trim().slice(0, 28), cls: String(el.className).slice(0, 60), op: +op.toFixed(2) })
  }
  return { out, theme: document.documentElement.getAttribute('data-theme'), gray: cssVar('--sr-text-gray') }
}
const FACE_TEST = () => {
  const m = (fam) => { const s = document.createElement('span'); s.textContent = 'Hamburgefonstiv 0123456789'; s.style.cssText = `position:absolute;visibility:hidden;font-size:40px;font-family:${fam}`; document.body.appendChild(s); const w = s.getBoundingClientRect().width; s.remove(); return w }
  const interResolves = Math.abs(m("'Inter', serif") - m("'Inter', monospace")) < 0.5
  const sfLike = Math.abs(m('system-ui') - m(getComputedStyle(document.body).fontFamily)) < 0.5
  return { interResolves, bodyStackIsSystemUi: sfLike, bodyFamily: getComputedStyle(document.body).fontFamily.slice(0, 60) }
}

// --- Driving the app ---------------------------------------------------------
const settle = async (p, ms = 450) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms) }
async function openTab(p, name) {
  const tab = p.locator('[role="tab"]').filter({ hasText: new RegExp(`^${name}$`) }).first()
  await tab.click()
  await settle(p, 700)
}
const results = []
function record(engine, theme, surface, state, got) {
  for (const o of got.out) results.push({ engine, theme, surface, state, ...o })
  return got.out.length
}

async function pass(browser, engine, theme) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
  await ctx.addInitScript((t) => { try { localStorage.setItem('sr-theme', t) } catch {} }, theme)
  await ctx.route(url => !url.href.startsWith(base), route => { external++; return route.abort() })
  const p = await ctx.newPage()
  p.setDefaultTimeout(30000)
  await p.goto(base + '/')
  const welcome = p.getByRole('dialog').first()
  if (await welcome.isVisible().catch(() => false)) await dismissWelcome(p, welcome)
  await p.waitForSelector('[role="tab"]')
  await settle(p, 800)
  const face = await p.evaluate(FACE_TEST)
  const want = { footer: '--sr-text-footer', muted: '--sr-text-muted', ink: '--sr-text', gray: '--sr-text-gray' }
  const C = (root) => p.evaluate(COLLECT, { root, want })
  const panel = (id) => `#panel-${id}`
  const log = []
  if (ONLY_TARGETS) {
    await openTab(p, 'Targets')
    await p.waitForFunction(() => !/of 30 days/i.test(document.querySelector('#panel-targets')?.textContent ?? ''), undefined, { timeout: 60000 }).catch(() => {})
    await settle(p, 900)
    log.push(`Targets keyed: ${record(engine, theme, 'Targets (keyed)', 'rest', await C(panel('targets')))}`)
    const row = p.locator('#panel-targets .sr-tg-table tbody tr').filter({ visible: true }).nth(2)
    if (await row.count()) { await row.hover(); await p.waitForTimeout(350); log.push(`Targets row hovered: ${record(engine, theme, 'Targets (keyed)', 'row hovered', await C('#panel-targets .sr-tg-table tbody tr:hover'))}`) }
    for (const kind of ['Media', 'Breeding']) {
      const pills = p.locator('#panel-targets button[aria-pressed]')
      for (const name of ['Lifer', 'Media', 'Breeding']) {
        const b = pills.filter({ hasText: new RegExp(`^${name}$`) }).first()
        if (!(await b.count())) continue
        const on = (await b.getAttribute('aria-pressed')) === 'true'
        if (on !== (name === kind)) { await b.click(); await p.waitForTimeout(300) }
      }
      await p.mouse.move(0, 0); await settle(p, 600)
      log.push(`Targets ${kind}: ${record(engine, theme, `Targets (keyed, ${kind})`, 'rest', await C(panel('targets')))}`)
      const r2 = p.locator('#panel-targets .sr-tg-table tbody tr').filter({ visible: true }).nth(2)
      if (await r2.count()) { await r2.hover(); await p.waitForTimeout(350); record(engine, theme, `Targets (keyed, ${kind})`, 'row hovered', await C('#panel-targets .sr-tg-table tbody tr:hover')) }
    }
    await ctx.close()
    return { face, log }
  }
  // At rest, every tab.
  const TABS = [['Weather', 'weather'], ['Statistics', 'birding-stats'], ['Species Detail', 'species-detail'], ['Calendar', 'calendar'], ['Targets', 'targets'], ['Multimedia', 'life-list'], ['Breeding Codes', 'breeding-codes'], ['Family Tree', 'family-tree'], ['Hotspot Reports', 'hotspot-reports'], ['Checklists', 'checklists'], ['Life Lists', 'life-lists'], ['List Comparer', 'list-comparer'], ['Named Birds', 'named-birds']]
  for (const [label, id] of TABS) {
    await openTab(p, label)
    log.push(`${label}: ${record(engine, theme, label, 'rest', await C(panel(id)))}`)
  }
  // The footer (on the page ground).
  record(engine, theme, 'App footer', 'rest', await C('.sr-app-footer'))

  // Rows under the pointer on the tabs that hover: a sample row each.
  for (const [label, id, rowSel] of [['Multimedia', 'life-list', `#panel-life-list tbody tr`], ['Breeding Codes', 'breeding-codes', '#panel-breeding-codes tbody tr'], ['Targets', 'targets', '#panel-targets .sr-tg-table tbody tr'], ['Life Lists', 'life-lists', '#panel-life-lists tbody tr'], ['Checklists', 'checklists', '#panel-checklists [role="listitem"], #panel-checklists li']]) {
    await openTab(p, label)
    const row = p.locator(rowSel).filter({ visible: true }).nth(2)
    if (await row.count()) { await row.hover().catch(() => {}); await p.waitForTimeout(350); record(engine, theme, label, 'row hovered', await C(rowSel.split(',')[0].trim().replace(/ [^ ]+$/, '') )) }
  }

  // Family Tree: table rows hovered, collapsed and expanded; Find hovered and keyboard-active; tree nodes hovered and selected.
  await openTab(p, 'Family Tree')
  const tableBtn = p.locator('#panel-family-tree button', { hasText: /^Table$/ }).first()
  if (await tableBtn.count()) { await tableBtn.click(); await settle(p) }
  const frow = p.locator('#panel-family-tree .sr-ft-frow').filter({ has: p.locator('.sr-ft-fname .s') }).filter({ visible: true }).first()
  await frow.hover(); await p.waitForTimeout(400)
  log.push(`FT row hover: ${record(engine, theme, 'Family Tree table', 'family row hovered', await p.evaluate(COLLECT, { root: '#panel-family-tree .sr-ft-frow:hover', want }))}`)
  await frow.click(); await settle(p, 500); await frow.hover(); await p.waitForTimeout(400)
  record(engine, theme, 'Family Tree table', 'family row hovered, open', await p.evaluate(COLLECT, { root: '#panel-family-tree .sr-ft-frow:hover', want }))
  record(engine, theme, 'Family Tree table', 'open family (rest)', await C('#panel-family-tree .sr-ft-list'))
  const find = p.locator('#panel-family-tree .sr-ft-find input[role="combobox"]').first()
  if (await find.count()) {
    await find.click(); await find.fill('war'); await p.waitForTimeout(300); await find.press('ArrowDown'); await p.waitForTimeout(300)
    await p.mouse.move(0, 0); await p.waitForTimeout(250)
    log.push(`FT find active: ${record(engine, theme, 'Family Tree Find', 'option keyboard-active', await p.evaluate(COLLECT, { root: '#panel-family-tree .sr-lfl-region-opt.is-active', want }))}`)
    const opt = p.locator('#panel-family-tree [role="option"]').filter({ visible: true }).nth(3)
    if (await opt.count()) { await opt.hover(); await p.waitForTimeout(350); record(engine, theme, 'Family Tree Find', 'option hovered', await p.evaluate(COLLECT, { root: '#panel-family-tree [role="option"]:hover', want })) }
    await find.press('Escape'); await find.fill(''); await p.mouse.move(0, 0)
  }
  const treeBtn = p.locator('#panel-family-tree button', { hasText: /^Tree$/ }).first()
  if (await treeBtn.count()) {
    await treeBtn.click(); await settle(p, 900)
    record(engine, theme, 'Family Tree tree', 'rest', await C('#panel-family-tree .sr-ft-treeview'))
    const node = p.locator('#panel-family-tree .sr-ft-node').filter({ has: p.locator('.sr-ft-alt') }).filter({ visible: true }).nth(1)
    if (await node.count()) {
      await node.hover(); await p.waitForTimeout(400)
      log.push(`FT node hover: ${record(engine, theme, 'Family Tree tree', 'node hovered', await p.evaluate(COLLECT, { root: '#panel-family-tree .sr-ft-node:hover', want }))}`)
      await node.click(); await p.mouse.move(0, 0); await p.waitForTimeout(450)
      log.push(`FT node selected: ${record(engine, theme, 'Family Tree tree', 'node selected', await p.evaluate(COLLECT, { root: '#panel-family-tree .sr-ft-node.is-active', want }))}`)
      record(engine, theme, 'Family Tree readout', 'selected', await C('#panel-family-tree .sr-ft-readout'))
    }
    if (await tableBtn.count()) { await tableBtn.click(); await settle(p) }
  }

  // Species Detail: a species with a split, its Splits/Lumps/Renames panel, and the picker's highlighted option.
  await openTab(p, 'Species Detail')
  const pick = p.locator('#panel-species-detail input[role="combobox"]').first()
  await pick.click(); await pick.fill('American Herring'); await p.waitForTimeout(300); await pick.press('Enter'); await settle(p, 900)
  const lin = p.locator('#panel-species-detail button', { hasText: /Splits|Lumps|Renames/ }).first()
  if (await lin.count()) { await lin.click(); await settle(p, 600) }
  log.push(`SD lineage: ${record(engine, theme, 'Species Detail Splits/Lumps', 'panel open', await C('#panel-species-detail'))}`)
  await pick.click(); await pick.fill('gull'); await p.waitForTimeout(300); await pick.press('ArrowDown'); await pick.press('ArrowDown'); await p.mouse.move(0, 0); await p.waitForTimeout(250)
  log.push(`SD picker active: ${record(engine, theme, 'Species picker', 'highlighted option', await C('#panel-species-detail [role="option"][id="' + (await pick.getAttribute('aria-activedescendant')) + '"]'))}`)
  record(engine, theme, 'Species picker', 'list', await C('#panel-species-detail [role="listbox"]'))
  await pick.press('Escape')

  // Life Lists Region and Hotspot Reports Location: options keyboard-active and hovered.
  for (const [label, id] of [['Life Lists', 'life-lists'], ['Hotspot Reports', 'hotspot-reports']]) {
    await openTab(p, label)
    const box = p.locator(`#panel-${id} input[role="combobox"]`).first()
    if (!(await box.count())) continue
    await box.click(); await p.waitForTimeout(300); await box.press('ArrowDown'); await box.press('ArrowDown'); await p.mouse.move(0, 0); await p.waitForTimeout(300)
    const act = await box.getAttribute('aria-activedescendant')
    log.push(`${label} picker active: ${record(engine, theme, label + ' picker', 'option keyboard-active', act ? await C(`[id="${act}"]`) : { out: [] })}`)
    const opt = p.locator(`#panel-${id} [role="option"]`).filter({ visible: true }).nth(3)
    if (await opt.count()) { await opt.hover(); await p.waitForTimeout(350); record(engine, theme, label + ' picker', 'option hovered', await C(`#panel-${id} [role="option"]:hover`)) }
    record(engine, theme, label + ' picker', 'list open', await C(`#panel-${id} [role="listbox"]`))
    await box.press('Escape'); await p.mouse.move(0, 0)
  }

  // Search: a highlighted species row, and a hovered one.
  await p.keyboard.press(engine === 'webkit' ? 'Meta+k' : 'Control+k'); await p.waitForTimeout(400)
  const q = p.locator('.sr-palette-input').first()
  if (await q.count()) {
    await q.fill('warbler'); await p.waitForTimeout(400)
    const n = await p.locator('.sr-palette-row').count()
    for (let i = 0; i < 25 && !(await p.locator('.sr-palette-row--active .sr-palette-row-sci').count()); i++) await q.press('ArrowDown')
    await p.mouse.move(0, 0); await p.waitForTimeout(250)
    log.push(`Search active (${n} rows): ${record(engine, theme, 'Search', 'highlighted species row', await C('.sr-palette-row--active'))}`)
    const other = p.locator('.sr-palette-row:not(.sr-palette-row--active)').filter({ has: p.locator('.sr-palette-row-sci') }).nth(1)
    if (await other.count()) { await other.hover(); await p.waitForTimeout(350); record(engine, theme, 'Search', 'hovered species row', await C('.sr-palette-row:hover')) }
    await p.keyboard.press('Escape')
  }
  await ctx.close()
  // A phone: the chart tip (its kicker is gray) above Statistics' first chart.
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: engine === 'chromium' })
  await ph.addInitScript((t) => { try { localStorage.setItem('sr-theme', t) } catch {} }, theme)
  await ph.route(url => !url.href.startsWith(base), route => { external++; return route.abort() })
  const q2 = await ph.newPage()
  await q2.goto(base + '/')
  const w2 = q2.getByRole('dialog').first()
  if (await w2.isVisible().catch(() => false)) await dismissWelcome(q2, w2)
  await q2.waitForTimeout(800)
  const statsBtn = q2.locator('.sr-navbar-cell', { hasText: 'Statistics' }).first()
  if (await statsBtn.count()) await statsBtn.click()
  await settle(q2, 900)
  log.push(`phone chart tip: ${record(engine, theme, 'Chart tip (phone)', 'rest', await q2.evaluate(COLLECT, { root: '.sr-chart-tip', want }))}`)
  await ph.close()
  return { face, log }
}

const browsers = { chromium: pw.chromium, webkit: pw.webkit }
const meta = []
for (const e of ENGINES) {
  const browser = await browsers[e].launch()
  for (const theme of ['light', 'dark']) {
    const { face, log } = await pass(browser, e, theme)
    meta.push({ engine: e, theme, face, log })
    console.error(`MEASURE ${e} ${theme} face ${face.interResolves ? 'Inter' : 'not-Inter'} (${face.bodyFamily}) | ${log.join(' | ')}`)
  }
  await browser.close()
}
await close()
const askedObj = Object.fromEntries(asked)
console.log(JSON.stringify({ face: FACE, external, asked: askedObj, meta, results }))
