// The website's Targets frame (held item H-01), captured from the demo data.
//
// Reference for the regeneration, kept with the held copy; it is not part of
// website/tools until the user approves the Targets row. It serves the built
// frontend/dist through the gate's own loopback server with a stub backend that
// answers the TRACKED demo export (website/demo/, synthetic, S9 ids) and the
// bundled taxonomy. Nothing reaches eBird or any other host: every request to
// a non-loopback origin is aborted and counted, and the run fails on any
// eBird-backed path it did not answer itself.
//
// The county's eBird answers are stand-ins built from the demo data, the same
// posture as capture-lib.mjs's hotspot and provenance stubs: the county's
// species list is every species the demo export holds plus a short roster of
// real species of the region it does not hold (the lifers in the frame), and
// each of the last 30 days reports a seeded share of that list at the county's
// demo hotspots. The frame therefore shows the tab's real layout and wording
// over synthetic answers, never anyone's real sightings.
//
//   node capture-targets.mjs <dist> <out.png>   (run from a folder whose
//   node_modules resolves Playwright, e.g. a symlink to website/tools/node_modules)
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '../../..')
const VERIFY = join(ROOT, 'website/tools/verify')
const { serveDist } = await import(pathToFileURL(join(VERIFY, 'serveDist.mjs')).href)
const { requirePlaywright } = await import(pathToFileURL(join(VERIFY, 'playwright.mjs')).href)
const { dismissWelcome } = await import(pathToFileURL(join(VERIFY, 'dismissWelcome.mjs')).href)
const { LOCS } = await import(pathToFileURL(join(ROOT, 'website/tools/gen-demo-data.mjs')).href)
const { loadSiteMarks, installSiteMarks } = await import(pathToFileURL(join(ROOT, 'website/tools/capture-lib.mjs')).href)

const DIST = resolve(process.argv[2] ?? join(ROOT, 'frontend/dist'))
const OUT = resolve(process.argv[3] ?? 'targets-light.png')
const CSV = readFileSync(join(ROOT, 'website/demo/snowraven-demo-ebird-backup.csv'), 'utf8')
const ML = readFileSync(join(ROOT, 'website/demo/snowraven-demo-ml-export.csv'), 'utf8')
const TAX = JSON.parse(readFileSync(join(ROOT, 'frontend/src/assets/ebird-taxonomy.json'), 'utf8'))

// Fail closed: the export served must be the synthetic one (every id an S9 id).
const ids = [...CSV.matchAll(/^(S\d+),/gm)].map(m => m[1])
if (ids.length === 0 || ids.some(id => !/^S9\d{9}$/.test(id))) throw new Error('the served export is not the synthetic demo export')

const TOP_COUNTY = (() => {
  const by = new Map()
  for (const l of CSV.split('\n').slice(1)) {
    const c = l.split(',')
    if (c.length > 6) { const k = `${c[5]}|${c[6]}`; if (!by.has(k)) by.set(k, new Set()); by.get(k).add(c[0]) }
  }
  const out = {}
  for (const [k, ids] of by) { const [st, county] = k.split('|'); if (!out[st] || ids.size > by.get(`${st}|${out[st]}`).size) out[st] = county }
  return out
})()
const recorded = new Set(CSV.split('\n').slice(1).map(l => l.split(',')[1]).filter(Boolean))
// Real species of the region the demo export does not hold: the frame's lifers.
const REGION_EXTRAS = ['Tundra Swan', 'Ring-necked Duck', 'Common Goldeneye', 'Hooded Merganser', 'Ruffed Grouse', 'Pied-billed Grebe',
  'Yellow-billed Cuckoo', 'Common Nighthawk', 'Eastern Whip-poor-will', 'Sora', "Wilson's Snipe", 'American Woodcock', 'American Bittern',
  'Least Bittern', 'Northern Harrier', 'Broad-winged Hawk', 'Rough-legged Hawk', 'Eastern Screech-Owl', 'Northern Saw-whet Owl',
  'Red-headed Woodpecker', 'Yellow-bellied Sapsucker', 'Olive-sided Flycatcher', 'Acadian Flycatcher', 'Alder Flycatcher',
  'Yellow-throated Vireo', 'Blue-headed Vireo', 'Common Raven', 'Horned Lark', 'Cliff Swallow', 'Red-breasted Nuthatch', 'Winter Wren',
  'Golden-crowned Kinglet', 'Veery', 'Hermit Thrush', 'Purple Finch', 'Pine Siskin', 'Worm-eating Warbler', 'Louisiana Waterthrush',
  'Blue-winged Warbler', 'Cerulean Warbler', 'Kentucky Warbler', 'Hooded Warbler', 'Canada Warbler', 'Vesper Sparrow', 'Bobolink']
const code = n => (Object.hasOwn(TAX.byCom, n.toLowerCase()) ? TAX.byCom[n.toLowerCase()] : null)
const pool = [...new Set([...recorded, ...REGION_EXTRAS.filter(n => !recorded.has(n))])].filter(n => code(n) !== null)
const SPECIES = pool.map(n => ({ speciesCode: code(n), commonName: n }))

// A seeded share of the list each day, at the county's demo hotspots.
let seed = 1009
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const dayCache = new Map()
function dayOf(regionCode, date) {
  const key = `${regionCode} ${date}`
  if (!dayCache.has(key)) {
    // The county's own demo hotspots: the export's busiest county in the state
    // the region code names (the one the tab opens on).
    const state = regionCode.split('-').slice(0, 2).join('-')
    const spots = LOCS.filter(l => l.state === state && l.county === TOP_COUNTY[state])
    const species = SPECIES.filter(() => rnd() < 0.22).map((s, i) => {
      const l = spots.length ? spots[i % spots.length] : null
      return { speciesCode: s.speciesCode, obsDt: `${date} 0${6 + (i % 4)}:${String((i * 7) % 60).padStart(2, '0')}`, locId: l?.locId ?? null, locName: l?.name ?? 'Demo location', lat: l?.lat ?? null, lng: l?.lng ?? null }
    })
    dayCache.set(key, { regionCode, date, species })
  }
  return dayCache.get(key)
}

const answered = new Map()
const strays = []
function routes(p, req, res) {
  const json = (o) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)) }
  const q = new URL(req.url, 'http://x').searchParams
  if (p === '/settings/files') return json({ ebird: { filename: 'MyEBirdData.csv', uploadedAt: '2026-06-01T00:00:00Z' }, ml: { filename: 'ml.csv', uploadedAt: '2026-06-01T00:00:00Z' } }), true
  if (p === '/settings/files/ebird') { res.writeHead(200, { 'content-type': 'text/csv' }); res.end(CSV); return true }
  if (p === '/settings/files/ml') { res.writeHead(200, { 'content-type': 'text/csv' }); res.end(ML); return true }
  // A stand-in key, so the tab draws its keyed state; nothing sends it anywhere.
  if (p === '/settings/keys') return json({ ebird: 'demo-capture-not-a-key', openweather: null }), true
  if (p === '/taxonomy/codes') {
    let body = ''
    req.on('data', c => { body += c })
    req.on('end', () => {
      const codes = {}
      try { for (const sp of JSON.parse(body).species) { const c = code(String(sp.commonName)); if (c) codes[sp.commonName] = c } } catch { /* none */ }
      json({ codes })
    })
    return true
  }
  if (p === '/map/county-species') { answered.set(p, (answered.get(p) ?? 0) + 1); return json({ regionCode: q.get('regionCode'), speciesCount: SPECIES.length, species: SPECIES }), true }
  if (p === '/map/county-day-obs') { answered.set(p, (answered.get(p) ?? 0) + 1); return json(dayOf(q.get('regionCode') ?? '', q.get('date') ?? '')), true }
  if (p === '/map/hotspot-region') {
    answered.set(p, (answered.get(p) ?? 0) + 1)
    const region = q.get('regionCode') ?? ''
    return json(LOCS.filter(l => l.state === region).map(l => l.locId).sort()), true
  }
  if (/^\/(map|checklists|hotspot|weather|tide|nominatim|media)(\/|$)|^\/version\/check/.test(p)) { strays.push(p); res.writeHead(404); res.end('not found'); return true }
  // No bar-chart file stored: the backend's empty manifest (barcharts.py).
  if (p === '/settings/barcharts' && req.method === 'GET') return json({ version: 1, counties: {} }), true
  if (p.startsWith('/settings/') || p.startsWith('/taxonomy') || p.startsWith('/version') || p.startsWith('/stats') || p.startsWith('/health')) {
    if (req.method !== 'GET') return json({ ok: true }), true
    res.writeHead(404); res.end('not found'); return true
  }
  return false
}

const { base, close } = await serveDist(DIST, { routes })
const { chromium } = requirePlaywright()
const browser = await chromium.launch()
// The website shots' size and scale (capture-lib.mjs's makePage): 1600x900 at 2x,
// resized to 1600 wide at quality 84 as process-img.mjs does.
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 })
await ctx.addInitScript(() => { try { localStorage.setItem('sr-theme', 'light') } catch { /* private mode */ } })
let external = 0
await installSiteMarks(ctx, loadSiteMarks())
// The marks are swapped for the committed copies in the page (data: URLs), so
// nothing at all needs the network: every non-loopback request is aborted.
await ctx.route(url => !url.href.startsWith(base), route => { external++; return route.abort() })
const p = await ctx.newPage()
await p.goto(base + '/')
const welcome = p.getByRole('dialog').first()
if (await welcome.isVisible().catch(() => false)) await dismissWelcome(p, welcome)
await p.locator('[role="tab"]').filter({ hasText: /^Targets$/ }).first().click()
// The 30-day sweep fills in day by day: wait until the stub has answered all
// thirty days and the tab has stopped saying it is checking.
const deadline = Date.now() + 90000
while ((answered.get('/map/county-day-obs') ?? 0) < 30 && Date.now() < deadline) await p.waitForTimeout(200)
if ((answered.get('/map/county-day-obs') ?? 0) < 30) throw new Error('the sweep did not reach thirty days')
await p.waitForFunction(() => !/Checking eBird/i.test(document.querySelector('#panel-targets')?.textContent ?? ''), undefined, { timeout: 30000 })
await p.waitForTimeout(1500)
await p.mouse.move(0, 0)
await p.screenshot({ path: OUT })
await browser.close()
await close()
const report = { out: OUT, answered: Object.fromEntries(answered), strays, external, species: SPECIES.length, lifersOffered: SPECIES.length - [...recorded].filter(n => code(n)).length }
writeFileSync(OUT.replace(/\.png$/, '.json'), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report))
// Paths the stub answered 404 (none reach a network; the app asks some at start).
if (strays.length) console.error(`answered 404 locally: ${[...new Set(strays)].join(', ')}`)
if (!answered.get('/map/county-species') || !answered.get('/map/county-day-obs')) { console.error('the tab never asked for the county'); process.exitCode = 1 }
