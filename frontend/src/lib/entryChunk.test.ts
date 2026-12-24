// Build-inspection test (NFR-03 / QA-30) — the County overlay's maplibre-coupled
// code and its geometry asset must stay OFF the entry chunk, reachable only via
// `import()` / React.lazy. This is the same standing check CLAUDE.md applies
// manually to `vendor-maplibre` and `ca-atlas-blocks.json`, encoded as a test.
//
// Primary check (always runs, no build needed): walk App.tsx's STATIC import
// graph — following only value (non-type) relative / "@/" imports, NOT `import()`
// or `lazy(() => import())` — and assert CountyLayer.tsx and us-counties.json are
// absent. As methodology sanity, the known-lazy AtlasLayer / ca-atlas-blocks must
// also be absent, and no statically-reachable file may import maplibre.
//
// Secondary check (only when a production build exists): assert the county
// geometry chunk is not in dist/index.html's modulepreload — the literal
// vendor-maplibre standing check, extended to us-counties.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { builtDistReady } from '../test/builtDist'

const SRC = fileURLToPath(new URL('../', import.meta.url))        // frontend/src/
const APP = resolve(SRC, 'App.tsx')

/**
 * Strip comments before scanning, tracking string and template state so a URL's
 * `//` is never mistaken for a line comment.
 *
 * NOT defensive tidiness. Without it, the word "import" or "export" inside a
 * prose comment starts the lazy specifier match, which then runs forward to the
 * NEXT real `from '...'` and reports an edge that does not exist. Its sibling
 * `exoticProvenanceGraph.test.ts` hit exactly that on its first run, and
 * CLAUDE.md has recorded since v0.5.87 that THIS file still carried the
 * weakness. Closed here because report-as-countability adds a new always-loaded
 * asset, which is precisely what this file exists to police.
 */
function stripComments(code: string): string {
  let out = ''
  let i = 0
  while (i < code.length) {
    const c = code[i]
    if (c === '/' && code[i + 1] === '/') {
      while (i < code.length && code[i] !== '\n') i += 1
      continue
    }
    if (c === '/' && code[i + 1] === '*') {
      i += 2
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i += 1
      i += 2
      continue
    }
    if (c === '"' || c === "'" || c === '`') {
      const quote = c
      out += c
      i += 1
      while (i < code.length && code[i] !== quote) {
        if (code[i] === '\\') { out += code[i]; i += 1 }
        if (i < code.length) { out += code[i]; i += 1 }
      }
      out += quote
      i += 1
      continue
    }
    out += c
    i += 1
  }
  return out
}

// Static import / re-export specifiers in a TS/TSX source, EXCLUDING:
//  - dynamic `import(` (needs whitespace after `import`, so `import(` never matches)
//  - type-only `import type` / `export type` (erased at build — no runtime edge)
function staticSpecifiers(source: string): string[] {
  const code = stripComments(source)
  const specs: string[] = []
  const fromRe = /(?:import|export)\s+[\s\S]*?\sfrom\s*['"]([^'"]+)['"]/g
  let m: RegExpExecArray | null
  while ((m = fromRe.exec(code)) !== null) {
    if (/^(?:import|export)\s+type\b/.test(m[0].trim())) continue // type-only, erased
    specs.push(m[1])
  }
  const sideRe = /import\s*['"]([^'"]+)['"]/g                      // side-effect: import './x.css'
  while ((m = sideRe.exec(code)) !== null) specs.push(m[1])
  return specs
}

// Resolve a relative / "@/" specifier to an on-disk file; null for bare (node_modules).
function resolveLocal(spec: string, fromFile: string): string | null {
  const clean = spec.split('?')[0] // strip ?raw / ?worker
  let base: string
  if (clean.startsWith('@/')) base = resolve(SRC, clean.slice(2))
  else if (clean.startsWith('.')) base = resolve(dirname(fromFile), clean)
  else return null // bare specifier (external)
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.json`, `${base}.css`, `${base}/index.ts`, `${base}/index.tsx`]
  return candidates.find(p => existsSync(p) && !p.endsWith('/')) ?? null
}

// Transitive closure of a ROOT's static graph: resolved local file paths + the
// set of bare (external) specifiers reached.
//
// Parameterized on the root (county-shading-and-project-stats, FR-21). It was
// hard-wired to App.tsx, with the Calendar test carrying an ad-hoc copy of the
// same walk; three subtrees now need it (Calendar, Species Detail, Statistics),
// so the copy is replaced rather than multiplied.
function closureFrom(root: string): { files: Set<string>; externals: Set<string> } {
  const files = new Set<string>()
  const externals = new Set<string>()
  const stack = [root]
  while (stack.length) {
    const file = stack.pop()!
    if (files.has(file)) continue
    files.add(file)
    if (!/\.tsx?$/.test(file)) continue // only follow TS/TSX
    const specs = staticSpecifiers(readFileSync(file, 'utf8'))
    for (const spec of specs) {
      const local = resolveLocal(spec, file)
      if (local) { if (!files.has(local)) stack.push(local) }
      else if (!spec.startsWith('.') && !spec.startsWith('@/')) externals.add(spec)
    }
  }
  return { files, externals }
}

const hasIn = (fs: Set<string>, suffix: string) =>
  [...fs].some(f => f.replace(/\\/g, '/').endsWith(suffix))
const maplibreIn = (ext: Set<string>) =>
  [...ext].filter(s => s === 'maplibre-gl' || s.startsWith('maplibre-gl/') || s.startsWith('react-map-gl'))

const { files, externals } = closureFrom(APP)
const has = (suffix: string) => hasIn(files, suffix)

describe('entry-chunk exclusion (NFR-03 / QA-30)', () => {
  it('App.tsx does not statically import CountyLayer (it is lazy via MapExplorer)', () => {
    expect(has('components/map/CountyLayer.tsx')).toBe(false)
  })

  it('App.tsx does not statically import the county geometry asset', () => {
    expect(has('assets/us-counties.json')).toBe(false)
  })

  it('App.tsx does not statically import the shared county-geometry loader (FR-21)', () => {
    // lib/countyGeometry.ts is the ONE load site for the 3.85 MB asset. It is
    // dependency-free at runtime (its only import is a TYPE import, erased at
    // build), so it could ride the entry chunk without dragging anything with
    // it — which is exactly why the negative has to be asserted rather than
    // inferred from the asset's own absence.
    expect(has('lib/countyGeometry.ts')).toBe(false)
  })

  it('the checklist `fields=` flag table stays off the entry chunk (NFR-04, QA-23)', () => {
    // THE ONE MODULE THAT MADE "NO ENTRY-CHUNK GROWTH" FALSE. `transport.ts` is
    // in the first-paint set, and it statically imported `lib/checklistFields.ts`
    // to resolve the flags before handing them to the dynamically-imported
    // desktop service — putting the whole table on the entry chunk for a mapping
    // only that service uses. The transport now passes the raw `fields` string
    // and the service resolves it, so the table rides the lazy chunk with its
    // only consumer.
    expect(has('lib/checklistFields.ts')).toBe(false)
    // Non-vacuity, and the reason this assertion is not trivially true: the
    // module that USED to import it really is on the entry graph, so the walk
    // would find the table if the edge were still there.
    expect(has('lib/transport.ts')).toBe(true)
  })

  it('the desktop checklist service, which owns the table now, is off it too', () => {
    // It is reached only through `await import('./tauri/checklistService')`, so
    // moving the table there costs the entry chunk nothing rather than moving
    // the weight sideways.
    expect(has('lib/tauri/checklistService.ts')).toBe(false)
    const svc = closureFrom(resolve(SRC, 'lib/tauri/checklistService.ts'))
    expect(hasIn(svc.files, 'lib/checklistFields.ts')).toBe(true)
  })

  it('the weather-block reader and its section stay off the entry chunk (weather-stats)', () => {
    // Structural rather than lucky: BirdingStats is lazy()-loaded in App.tsx, so
    // everything reachable only through it is already off first paint. Asserted
    // anyway, because the invariant that keeps it true is one static import
    // away from being false, and nothing else would say so.
    expect(has('lib/weatherBlockParse.ts')).toBe(false)
    expect(has('lib/weatherStats.ts')).toBe(false)
    expect(has('components/WeatherStatsSection.tsx')).toBe(false)
    // The chain they hang off is off it too.
    expect(has('lib/statsBundle.ts')).toBe(false)
    // Non-vacuity: weatherFormatter IS on the entry graph (the Weather tab's own
    // code path reaches it), so the walk would find these three if an edge
    // existed. Without this the assertions above could pass on a broken walk.
    expect(has('components/BirdingStats.tsx')).toBe(false)
    expect(has('App.tsx')).toBe(true)
  })

  it('the Species Detail Weather card and its seam stay off the entry chunk (species-detail-weather)', () => {
    // Structural rather than lucky: `SpeciesDetail` is reached only through
    // `lazy(() => import('./components/SpeciesDetail'))`, so every static import
    // inside it is off first paint by construction, and the CARD is itself
    // reached through a second `lazy` inside that. Asserted anyway, because "it
    // is off today" is not the same claim as "it is guarded", and one static
    // import in App.tsx is all it would take.
    expect(has('lib/weatherStatsShared.ts')).toBe(false)
    expect(has('lib/useExportWeather.ts')).toBe(false)
    expect(has('lib/weatherDisplay.ts')).toBe(false)
    expect(has('components/WeatherSpeciesRow.tsx')).toBe(false)
    expect(has('components/SpeciesWeatherCard.tsx')).toBe(false)
    // The three the shipped guard above already covers, restated here so this
    // feature's own row fails on its own terms rather than by borrowing.
    expect(has('lib/weatherStats.ts')).toBe(false)
    expect(has('lib/weatherBlockParse.ts')).toBe(false)
    expect(has('lib/statsBundle.ts')).toBe(false)
    // Non-vacuity: SpeciesDetail itself is genuinely absent from the walk, which
    // is what makes every negative above mean something, and App.tsx is present.
    expect(has('components/SpeciesDetail.tsx')).toBe(false)
    expect(has('App.tsx')).toBe(true)
  })

  it('and the Species Detail subtree really does reach them, which is what makes that negative live', () => {
    // Without this, the assertions above would pass just as happily on a walk
    // that resolved nothing at all -- the failure mode `.claude/rules/testing.md`
    // calls a green line that means "not run".
    const sd = closureFrom(resolve(SRC, 'components/SpeciesDetail.tsx'))
    expect(hasIn(sd.files, 'lib/useExportWeather.ts')).toBe(true)
    expect(hasIn(sd.files, 'lib/weatherStatsShared.ts')).toBe(true)
    expect(hasIn(sd.files, 'lib/weatherStats.ts')).toBe(true)
    // The CARD is NOT on that static graph either: it is `lazy`-imported inside
    // Species Detail, which is NFR-03's structural half -- a user whose export
    // carries no weather block never fetches the chart code at all.
    expect(hasIn(sd.files, 'components/SpeciesWeatherCard.tsx')).toBe(false)
    expect(hasIn(sd.files, 'components/WeatherSpeciesRow.tsx')).toBe(false)
  })

  // Species Detail reads the asset for its splits-and-lumps section; Statistics
  // and Life Lists read it for the escapee check's taxonomy join
  // (escapee-check-new-taxonomy), all three through the one loader.
  const HISTORY_READERS = ['components/SpeciesDetail.tsx', 'components/BirdingStats.tsx', 'components/lifeLists/LifeListsTab.tsx']

  it('the splits-and-lumps history asset is off the entry graph AND off each reading tab\'s static graph (taxonomic-splits-lumps, escapee-check-new-taxonomy)', () => {
    // Off App.tsx's closure, and off each tab's own static closure too: a tab
    // reaches it only through the loader's `import()`, so a static import
    // anywhere in its graph would put it on the tab chunk and show here.
    expect(has('assets/ebird-taxonomy-history.json')).toBe(false)
    for (const root of HISTORY_READERS) {
      const tab = closureFrom(resolve(SRC, root))
      expect(hasIn(tab.files, 'assets/ebird-taxonomy-history.json'), root).toBe(false)
    }
  })

  it('and each reading tab really does reach the loader, which is what makes that negative live', () => {
    for (const root of HISTORY_READERS) {
      expect(hasIn(closureFrom(resolve(SRC, root)).files, 'lib/taxonomyHistoryAsset.ts'), root).toBe(true)
    }
    // Statistics and Life Lists both reach it through the escapee join's one
    // loader, so the two tabs load it the same way.
    for (const root of HISTORY_READERS.slice(1)) {
      expect(hasIn(closureFrom(resolve(SRC, root)).files, 'lib/exoticTaxonomyJoin.ts'), root).toBe(true)
    }
    const sd = closureFrom(resolve(SRC, 'components/SpeciesDetail.tsx'))
    expect(hasIn(sd.files, 'lib/taxonomyHistory.ts')).toBe(true)
    // The loader names the asset exactly once, and that one reference is a
    // dynamic import.
    const loader = stripComments(readFileSync(resolve(SRC, 'lib/taxonomyHistoryAsset.ts'), 'utf8'))
    const refs = loader.match(/ebird-taxonomy-history\.json/g) ?? []
    expect(refs).toHaveLength(1)
    expect(loader).toMatch(/import\(\s*'\.\.\/assets\/ebird-taxonomy-history\.json'\s*\)/)
  })

  // The rename cutoff and the kept-form rule live in the generator alone
  // (recorded-names-in-splits-and-lumps, NFR-07, schema.md 4.2): the app never
  // re-derives them at runtime, so no shipped module imports the derive core,
  // while the two generator-facing guards do (the positive that keeps this live).
  it('no non-test module imports the history generator\'s core, and the two generator guards do', () => {
    const importsDerive = (file: string) =>
      /from\s+'[^']*scripts\/lib\/taxonomyHistoryDerive(\.mjs)?'/.test(stripComments(readFileSync(resolve(SRC, file), 'utf8')))
    const all = (readdirSync(SRC, { recursive: true, withFileTypes: true }))
      .filter(d => d.isFile() && /\.(ts|tsx)$/.test(d.name))
      .map(d => resolve(d.parentPath, d.name).slice(SRC.length))
    const shipped = all.filter(f => !/\.test\.tsx?$/.test(f) && !f.startsWith('test/'))
    expect(shipped.length).toBeGreaterThan(100)
    expect(shipped.filter(importsDerive)).toEqual([])
    expect(all.filter(importsDerive).sort()).toEqual(['lib/taxonomyHistoryAsset.test.ts', 'lib/taxonomyHistoryGenerator.test.ts'])
  })

  // ── Slashes and spuhs (spuh-and-slash-reports NFR-05, schema.md 5). The
  // record is reached only through its loader's import(), so it is off the
  // entry graph and off Species Detail's static graph; the derivation, copy and
  // components ride Species Detail's own chunk, never the entry chunk.
  const SLASH_SPUH_MODULES = [
    'lib/taxonomySlashSpuh.ts', 'lib/taxonomySlashSpuhAsset.ts', 'lib/taxonomySlashSpuhCopy.ts',
    'lib/sightingsView.ts', 'components/speciesDetail/SlashSpuh.tsx',
  ]

  it('the slash-and-spuh record and its modules are off the entry graph, and the record off Species Detail\'s static graph', () => {
    expect(has('assets/ebird-slash-spuh.json')).toBe(false)
    for (const file of SLASH_SPUH_MODULES) expect(has(file), file).toBe(false)
    const sd = closureFrom(resolve(SRC, 'components/SpeciesDetail.tsx'))
    expect(hasIn(sd.files, 'assets/ebird-slash-spuh.json')).toBe(false)
  })

  it('and Species Detail really does reach every one of those modules, which is what makes those negatives live', () => {
    const sd = closureFrom(resolve(SRC, 'components/SpeciesDetail.tsx'))
    for (const file of SLASH_SPUH_MODULES) expect(hasIn(sd.files, file), file).toBe(true)
  })

  it('the record is named exactly once in source, inside import() in its loader', () => {
    const loader = stripComments(readFileSync(resolve(SRC, 'lib/taxonomySlashSpuhAsset.ts'), 'utf8'))
    expect(loader.match(/ebird-slash-spuh\.json/g) ?? []).toHaveLength(1)
    expect(loader).toMatch(/import\(\s*'\.\.\/assets\/ebird-slash-spuh\.json'\s*\)/)
    const others = readdirSync(SRC, { recursive: true, withFileTypes: true })
      .filter(d => d.isFile() && /\.(ts|tsx)$/.test(d.name) && !/\.test\.tsx?$/.test(d.name))
      .map(d => resolve(d.parentPath, d.name).slice(SRC.length))
      .filter(f => f !== 'lib/taxonomySlashSpuhAsset.ts')
    expect(others.length).toBeGreaterThan(100)
    for (const file of others) {
      expect(stripComments(readFileSync(resolve(SRC, file), 'utf8')).includes('ebird-slash-spuh.json'), file).toBe(false)
    }
  })

  it('no non-test module imports the slash-and-spuh generator\'s core, and only its generator guard does', () => {
    const importsDerive = (file: string) =>
      /from\s+'[^']*scripts\/lib\/ebirdSlashSpuhDerive(\.mjs)?'/.test(stripComments(readFileSync(resolve(SRC, file), 'utf8')))
    const all = (readdirSync(SRC, { recursive: true, withFileTypes: true }))
      .filter(d => d.isFile() && /\.(ts|tsx)$/.test(d.name))
      .map(d => resolve(d.parentPath, d.name).slice(SRC.length))
    expect(all.filter(f => !/\.test\.tsx?$/.test(f) && !f.startsWith('test/')).filter(importsDerive)).toEqual([])
    // The CI guard over the committed record must not import it either.
    expect(all.filter(importsDerive).sort()).toEqual(['lib/taxonomySlashSpuhGenerator.test.ts'])
  })

  // ── Species code search (species-code-search NFR-01 / QA-43). Paired, per
  // this file's convention: each negative has the positive that makes it live.
  it('the alpha-code asset and its modules are off the entry graph', () => {
    expect(has('assets/ebird-alpha-codes.json')).toBe(false)
    expect(has('lib/alphaCodes.ts')).toBe(false)
    expect(has('lib/alphaCodesAsset.ts')).toBe(false)
    expect(has('lib/useAlphaCodes.ts')).toBe(false)
  })

  it('Search and the shared picker reach the three modules but never the asset statically', () => {
    for (const root of ['components/CommandPalette.tsx', 'components/SpeciesCombobox.tsx']) {
      const sub = closureFrom(resolve(SRC, root))
      expect(hasIn(sub.files, 'assets/ebird-alpha-codes.json'), root).toBe(false)
      // Guards the guard: without these the negative passes on a build that
      // never wired codes into either surface.
      expect(hasIn(sub.files, 'lib/alphaCodes.ts'), root).toBe(true)
      expect(hasIn(sub.files, 'lib/alphaCodesAsset.ts'), root).toBe(true)
      expect(hasIn(sub.files, 'lib/useAlphaCodes.ts'), root).toBe(true)
    }
  })

  it('the loader names the alpha-code asset exactly once, inside import()', () => {
    const loader = stripComments(readFileSync(resolve(SRC, 'lib/alphaCodesAsset.ts'), 'utf8'))
    expect(loader.match(/ebird-alpha-codes\.json/g) ?? []).toHaveLength(1)
    expect(loader).toMatch(/import\(\s*'\.\.\/assets\/ebird-alpha-codes\.json'\s*\)/)
  })

  // ── First of Year (species-first-of-year, NFR-07 / QA-25). Paired, per this
  // file's convention. Stated as schema.md section 8 asks: SightingsGraph is a
  // STATIC import of Species Detail and carries recharts, so the chart library
  // is already loaded whenever the tab is mounted. The chart's laziness keeps
  // the SECTION's graph free of recharts (its rows, heading and note render
  // without the chart chunk) and keeps PlanChart's house shape; it does not
  // make recharts load later on this tab.
  it('the First of Year chart is off the entry graph and off Species Detail\'s static graph, reached only through import()', () => {
    expect(has('components/speciesDetail/FirstOfYearChart.tsx')).toBe(false)
    expect(has('components/speciesDetail/FirstOfYearSection.tsx')).toBe(false)
    expect(has('lib/firstOfYear.ts')).toBe(false)
    expect(has('lib/firstOfYearChartGeometry.ts')).toBe(false)
    const sd = closureFrom(resolve(SRC, 'components/SpeciesDetail.tsx'))
    expect(hasIn(sd.files, 'components/speciesDetail/FirstOfYearChart.tsx')).toBe(false)
    // The negative is about a real edge: the section spells the dynamic import
    // in the one form this walker deliberately cannot see.
    const sectionSrc = stripComments(readFileSync(resolve(SRC, 'components/speciesDetail/FirstOfYearSection.tsx'), 'utf8'))
    expect(sectionSrc).toContain("import('./FirstOfYearChart')")
    // And the chart is the module that carries the chart library.
    const chart = closureFrom(resolve(SRC, 'components/speciesDetail/FirstOfYearChart.tsx'))
    expect([...chart.externals]).toContain('recharts')
  })

  it('and the First of Year section, derivation and geometry ARE on Species Detail\'s graph, with no recharts edge of their own', () => {
    // Non-vacuity first: the tab really reaches all three, so the negatives
    // below are about modules that exist under these names.
    const sd = closureFrom(resolve(SRC, 'components/SpeciesDetail.tsx'))
    expect(hasIn(sd.files, 'components/speciesDetail/FirstOfYearSection.tsx')).toBe(true)
    expect(hasIn(sd.files, 'lib/firstOfYear.ts')).toBe(true)
    expect(hasIn(sd.files, 'lib/firstOfYearChartGeometry.ts')).toBe(true)
    const section = closureFrom(resolve(SRC, 'components/speciesDetail/FirstOfYearSection.tsx'))
    expect(hasIn(section.files, 'lib/firstOfYearChartGeometry.ts')).toBe(true)
    expect([...section.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    expect(maplibreIn(section.externals)).toEqual([])
    expect(hasIn(section.files, 'components/speciesDetail/FirstOfYearChart.tsx')).toBe(false)
    for (const forbidden of ['lib/transport.ts', 'lib/storage.ts', 'lib/replayStore.ts', 'lib/clearDerived.ts']) {
      expect(hasIn(section.files, forbidden), forbidden).toBe(false)
    }
    // The derivation is dependency-free (its one import is a type); the
    // geometry reaches only the month abbreviations' module, whose one runtime
    // import is the derivation (its date check).
    const derivation = closureFrom(resolve(SRC, 'lib/firstOfYear.ts'))
    expect(derivation.files.size).toBe(1)
    expect([...derivation.externals]).toEqual([])
    const geom = closureFrom(resolve(SRC, 'lib/firstOfYearChartGeometry.ts'))
    expect(geom.files.size).toBe(3)
    expect(hasIn(geom.files, 'lib/sightingsGraph.ts')).toBe(true)
    expect(hasIn(geom.files, 'lib/firstOfYear.ts')).toBe(true)
    expect([...geom.externals]).toEqual([])
  })

  it('the county-completeness code is only reachable through the lazy Map Explorer (NFR-02)', () => {
    expect(has('lib/countyCompleteness.ts')).toBe(false)
    expect(has('lib/countyCompletenessCache.ts')).toBe(false)
    expect(has('lib/useCountyCompleteness.ts')).toBe(false)
    expect(has('components/map/CountyCompletenessPopup.tsx')).toBe(false)
  })

  it('the clear-path teardown rides the entry chunk without dragging a store onto it', () => {
    // clear-means-clear. Settings.tsx IS on this graph and imports the teardown
    // plainly, so the registry itself is here — it is a slot table with no
    // static imports at all. Every store it tears down is reached through
    // `import()`, which is what keeps countyCompletenessCache (asserted absent
    // above) and the rest off first paint. If a row is ever "simplified" into a
    // static import, that assertion goes red rather than the bundle growing
    // silently.
    expect(has('lib/clearDerived.ts')).toBe(true)
    const registry = closureFrom(resolve(SRC, 'lib/clearDerived.ts'))
    expect(registry.files.size).toBe(1)          // itself, and nothing else
    expect([...registry.externals]).toEqual([])
  })

  it('the persisted hotspot store IS on the entry chunk (through hotspotSet) and reaches only the storage seam (hotspot-share-stat)', () => {
    // A STATIC import from hotspotSet.ts, deliberately (schema.md 9.10): a lazy edge
    // would put a chunk round trip ahead of every build, the warm launch included.
    // Non-vacuity first: hotspotSet itself rides the entry chunk, so the store does.
    expect(has('lib/hotspotSet.ts')).toBe(true)
    expect(has('lib/hotspotRegionCache.ts')).toBe(true)
    const store = closureFrom(resolve(SRC, 'lib/hotspotRegionCache.ts'))
    expect(hasIn(store.files, 'lib/storage.ts')).toBe(true)
    expect([...store.files].filter(f => /lib\/tauri\/[^/]*Service\.ts$/.test(f.replace(/\\/g, '/')))).toEqual([])
    expect(hasIn(store.files, 'lib/transport.ts')).toBe(false)
    expect(maplibreIn(store.externals)).toEqual([])
    expect([...store.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    // The share derivation and its copy ride only the lazy Statistics tab.
    expect(has('lib/hotspotShare.ts')).toBe(false)
    expect(has('lib/hotspotShareCopy.ts')).toBe(false)
    expect(has('components/HotspotShareBlock.tsx')).toBe(false)
    const stats = closureFrom(resolve(SRC, 'components/BirdingStats.tsx'))
    expect(hasIn(stats.files, 'lib/hotspotShare.ts')).toBe(true)
    expect(hasIn(stats.files, 'components/HotspotShareBlock.tsx')).toBe(true)
  })

  it('the Pin Share map-coupled files are only reachable through a lazy map tab (NFR-10)', () => {
    // Settings.tsx IS on App.tsx's static graph and imports lib/shareCopyPreference,
    // which re-exports ShareCopySelection from lib/shareLocation — so BOTH of those
    // lib modules must stay map-free, and these three components must stay off
    // the entry graph. If either lib module ever imports a map type (or an
    // `import type` a later refactor promotes to a value import), the ~1 MB
    // maplibre vendor chunk lands on first paint.
    expect(has('components/map/SharePin.tsx')).toBe(false)
    expect(has('components/map/SharePopup.tsx')).toBe(false)
    expect(has('components/map/useMapLongPressDrop.ts')).toBe(false)
  })

  it('the Pin Share lib modules ARE on the entry graph, which is what makes the check above live', () => {
    // Guards the guard: if Settings ever stopped importing the preference, the
    // map-free assertion would pass vacuously.
    expect(has('lib/shareCopyPreference.ts')).toBe(true)
    expect(has('lib/shareLocation.ts')).toBe(true)
  })

  it('the 1.7 MB taxonomy snapshot stays off the entry graph (report-as-countability)', () => {
    // Live risk since the countability build: the shipped rule is derived FROM
    // that snapshot, so the obvious "simplification" is to import it here and
    // compute the verdict at load. It is dynamic-imported by taxonomyService for
    // a reason, and a static edge would put 1.7 MB on first paint.
    expect(has('assets/ebird-taxonomy.json')).toBe(false)
  })

  it('the countability artifact IS on the entry graph, and is the small one', () => {
    // Guards the guard above: the rule really is statically resolved (no load
    // order, no flicker, no async predicate), and the file carrying it is the
    // 148-name corrections list rather than a full verdict table. If this ever
    // grows past a few tens of KB, the compression has been abandoned.
    expect(has('assets/ebird-countability.json')).toBe(true)
    const artifact = readFileSync(resolve(SRC, 'assets/ebird-countability.json'), 'utf8')
    expect(artifact.length).toBeLessThan(20_000)
  })

  it('methodology sanity: the known-lazy AtlasLayer / ca-atlas-blocks are also absent', () => {
    // If these appeared, the resolver would be wrong (or someone broke the
    // map-lazy rule); the County checks above would then be meaningless.
    expect(has('components/AtlasLayer.tsx')).toBe(false)
    expect(has('assets/ca-atlas-blocks.json')).toBe(false)
  })

  it('no statically-reachable file imports maplibre (vendor-maplibre off first paint)', () => {
    expect(maplibreIn(externals)).toEqual([])
  })

  it('the lazy SnowMap subtree owns both MapLibre and its Vite-emitted worker (guards the guard)', () => {
    const snowMap = closureFrom(resolve(SRC, 'components/SnowMap.tsx'))
    expect([...snowMap.externals]).toContain('maplibre-gl')
    expect([...snowMap.externals]).toContain('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url')
    expect([...snowMap.externals]).toContain('react-map-gl/maplibre')
  })

  it('App.tsx does not statically import the Calendar tab (it is lazy) (OQ-09)', () => {
    // Calendar is React.lazy(() => import('./components/Calendar')); its subtree
    // (and the ChecklistLink etc. it uses) must not join App.tsx's static closure.
    expect(has('components/Calendar.tsx')).toBe(false)
  })

  it('no calendar file statically imports maplibre / SnowMap / SightingsMap (FR-43)', () => {
    // Walk the Calendar subtree independently and assert it is map-free. Uses
    // the shared `closureFrom` rather than the ad-hoc copy of the same walk it
    // carried before (FR-21).
    const cal = closureFrom(resolve(SRC, 'components/Calendar.tsx'))
    const calFiles = [...cal.files].map(p => p.replace(/\\/g, '/'))
    expect(calFiles.some(p => /components\/(SnowMap|SightingsMap)\.tsx$/.test(p))).toBe(false)
    expect(hasIn(cal.files, 'components/map/CountyLayer.tsx')).toBe(false)
    expect(maplibreIn(cal.externals)).toEqual([])
    // Guard the guard: a walk that resolved nothing would satisfy every
    // negative above. The Calendar really does have a graph.
    expect(cal.files.size).toBeGreaterThan(10)
  })

  // ── The two NEW county mount sites (county-shading-and-project-stats, FR-21)
  // Each host is asserted TWICE and the pair is the point:
  //   1. the host is absent from App.tsx's static closure — otherwise its now
  //      STATIC CountyLayer import would drag maplibre onto first paint;
  //   2. the host's OWN subtree walk actually REACHES CountyLayer, and does NOT
  //      reach the geometry asset or the shared loader.
  // Without (2), (1) plus the geometry negatives would pass vacuously on a build
  // that never wired the overlay at all.
  //
  // The static/dynamic split is the inverse of the intuitive reading, and it is
  // forced by this file's own walker: it follows STATIC edges only, so a DYNAMIC
  // CountyLayer import would make the guard-the-guard unsatisfiable and fail a
  // correct implementation. CountyLayer is therefore static at each host and the
  // GEOMETRY LOADER is dynamic at all three call sites, which is what keeps the
  // 3.85 MB asset two dynamic hops from any host.
  const HOSTS: Array<[string, string]> = [
    ['Species Detail', 'components/SpeciesDetail.tsx'],
    ['Statistics', 'components/BirdingStats.tsx'],
  ]

  it.each(HOSTS)('%s is off the App static closure', (_label, host) => {
    expect(has(host)).toBe(false)
  })

  it.each(HOSTS)('%s statically reaches CountyLayer (guards the guard)', (_label, host) => {
    const sub = closureFrom(resolve(SRC, host))
    expect(hasIn(sub.files, 'components/map/CountyLayer.tsx')).toBe(true)
    expect(sub.files.size).toBeGreaterThan(20) // a real graph, not a short-circuited one
  })

  it.each(HOSTS)('%s does NOT statically reach the geometry asset or its loader', (_label, host) => {
    const sub = closureFrom(resolve(SRC, host))
    expect(hasIn(sub.files, 'assets/us-counties.json')).toBe(false)
    expect(hasIn(sub.files, 'lib/countyGeometry.ts')).toBe(false)
  })

  it.each(HOSTS)('%s reaches no completeness CONTROLLER (FR-16, QA-18)', (_label, host) => {
    // NOTE the module named here. `lib/countyCompleteness.ts` is the PURE band
    // table and CANNOT be excluded: CountyLayer statically imports
    // CountyCompletenessPopup, which value-imports `cacheLineText` / `monthDay`
    // from it, so a correct implementation necessarily pulls it in. The thing
    // FR-16 is actually about is the CONTROLLER — the module that fetches
    // /map/county-species — and that is imported only by MapExplorer.
    const sub = closureFrom(resolve(SRC, host))
    expect(hasIn(sub.files, 'lib/useCountyCompleteness.ts')).toBe(false)
    // Guard the guard for THIS assertion specifically: the pure module IS
    // reachable, which is what proves the walk is finding CountyLayer's real
    // subtree rather than stopping short of it.
    expect(hasIn(sub.files, 'lib/countyCompleteness.ts')).toBe(true)
  })

  it('the MapExplorer keeps the completeness controller, so the negative above means something', () => {
    const sub = closureFrom(resolve(SRC, 'components/MapExplorer.tsx'))
    expect(hasIn(sub.files, 'lib/useCountyCompleteness.ts')).toBe(true)
    // ...and it too reaches the geometry only dynamically, through the loader.
    expect(hasIn(sub.files, 'assets/us-counties.json')).toBe(false)
    expect(hasIn(sub.files, 'lib/countyGeometry.ts')).toBe(false)
  })

  it('the mobile-only plugins are dynamic-only — never static on the entry graph (mobile-app NFR-06)', () => {
    // location.ts (geolocation) and importMechanism.ts (dialog) ARE statically
    // reachable from App.tsx, so this assertion is live: their plugin loads
    // must stay `await import(...)` so desktop/web bundles never execute them
    // and the entry chunk never grows. plugin-os is deliberately static (a
    // few-KB sync probe backing isIOS()); it is not in this list.
    const mobilePlugins = [...externals].filter(
      s => s.startsWith('@tauri-apps/plugin-geolocation') || s.startsWith('@tauri-apps/plugin-dialog'),
    )
    expect(mobilePlugins).toEqual([])
  })

  // ── iCloud Sync (icloud-sync, NFR-09 / QA-44): the controller and the
  // native wrapper (which statically import @tauri-apps/api) are reached only
  // through App.tsx's `import('./lib/icloud/icloudSync')` after first paint;
  // the entry-safe state store, copy module and file epoch ARE on the graph,
  // which is what makes the negatives mean something.
  it('the iCloud Sync controller and native wrapper are off the entry graph', () => {
    expect(has('lib/icloud/icloudSync.ts')).toBe(false)
    expect(has('lib/icloud/icloudNative.ts')).toBe(false)
    // The event module is imported only by the native wrapper; core is already
    // on the graph through lib/location.ts, so only event is a usable negative.
    expect([...externals]).not.toContain('@tauri-apps/api/event')
  })

  it('the iCloud Sync state store, copy and the file epoch ARE on the entry graph (guards the guard)', () => {
    expect(has('lib/icloud/icloudState.ts')).toBe(true)
    expect(has('lib/icloud/icloudCopy.ts')).toBe(true)
    expect(has('lib/filesChanged.ts')).toBe(true)
    expect(has('lib/useFilesEpoch.ts')).toBe(true)
    expect(has('lib/platformGates.ts')).toBe(true)
    // And the negative above is asserting about a real edge: the controller
    // reaches the native wrapper through `import()` (a dynamic edge this
    // walker deliberately does not follow), and the wrapper's OWN closure is
    // what carries @tauri-apps/api/event.
    const ctrlSrc = readFileSync(resolve(SRC, 'lib/icloud/icloudSync.ts'), 'utf8')
    expect(ctrlSrc).toContain("import('./icloudNative')")
    const wrapper = closureFrom(resolve(SRC, 'lib/icloud/icloudNative.ts'))
    expect([...wrapper.externals]).toContain('@tauri-apps/api/event')
    expect([...wrapper.externals]).toContain('@tauri-apps/api/core')
  })

  // ── iCloud API key sync (icloud-api-key-sync NFR-08 / QA-47): the entry
  // graph may carry the store, the platform gate, the copy, the record
  // types/bounds and the keys epoch; the pure RECONCILE table is
  // controller-only (proving the logic did not leak into Settings), and the
  // controller and wrapper stay off as before.
  it('the keys epoch and the key record module ARE on the entry graph; the key reconcile table is NOT', () => {
    expect(has('lib/keysChanged.ts')).toBe(true)
    expect(has('lib/useKeysEpoch.ts')).toBe(true)
    expect(has('lib/icloud/keyRecord.ts')).toBe(true)
    expect(has('lib/icloud/keyReconcile.ts')).toBe(false)
    // And the controller (off the graph) really is what reaches the table.
    const ctrl = closureFrom(resolve(SRC, 'lib/icloud/icloudSync.ts'))
    expect(hasIn(ctrl.files, 'lib/icloud/keyReconcile.ts')).toBe(true)
    expect(hasIn(ctrl.files, 'lib/icloud/keyRecord.ts')).toBe(true)
  })

  // ── The command palette (command-palette NFR-01 / QA-57). Every negative is
  // paired with a positive, per this file's own convention: an unpaired negative
  // passes vacuously on a build that never wired the feature at all.
  it('the palette overlay and its lazy half are OFF the entry graph', () => {
    expect(has('components/CommandPalette.tsx')).toBe(false)
    expect(has('lib/speciesIndex.ts')).toBe(false)
    expect(has('lib/speciesMatch.ts')).toBe(false)
    expect(has('lib/paletteRows.ts')).toBe(false)
    expect(has('lib/paletteSpeciesLoad.ts')).toBe(false)
    // SpeciesCombobox really is off it: its four importers (Calendar, Species
    // Detail, Map Explorer, and WeatherStatsSection under Statistics) are all
    // lazy, and the palette must not become a fifth, static one. The count read
    // "three" until the species-picker-options-memo sweep recounted it; the
    // assertion below was correct throughout -- only this comment was stale.
    expect(has('components/SpeciesCombobox.tsx')).toBe(false)
  })

  it('the entry-safe half IS on it, which is what makes those negatives mean something', () => {
    // The chord has to work before any lazy chunk has loaded, and the nav's
    // search control needs its label and its hint at first paint. These four are
    // the whole of what rides the entry chunk for this feature.
    expect(has('lib/usePaletteHotkey.ts')).toBe(true)
    expect(has('lib/paletteCopy.ts')).toBe(true)
    expect(has('lib/paletteHint.ts')).toBe(true)
    expect(has('lib/paletteFocus.ts')).toBe(true)
    // The dynamic edge this walker deliberately cannot see, in the one source
    // form App.tsx spells it -- including the idle prefetch, which is the whole
    // of FR-20's "no wait" on a COLD first chord press and the single easiest
    // line in this feature to lose in a merge.
    const appSrc = readFileSync(APP, 'utf8')
    expect(appSrc).toContain("import('./components/CommandPalette')")
    expect(appSrc).toContain('void importCommandPalette()')
  })

  it('and the palette subtree really does reach what those negatives exclude', () => {
    // Guards the guard: without this, the five negatives above would pass on a
    // build where the palette was never wired to any of them.
    const pal = closureFrom(resolve(SRC, 'components/CommandPalette.tsx'))
    expect(hasIn(pal.files, 'lib/speciesIndex.ts')).toBe(true)
    expect(hasIn(pal.files, 'lib/speciesMatch.ts')).toBe(true)
    expect(hasIn(pal.files, 'lib/paletteRows.ts')).toBe(true)
    expect(hasIn(pal.files, 'lib/paletteSpeciesLoad.ts')).toBe(true)
    expect(pal.files.size).toBeGreaterThan(5)
    expect(maplibreIn(pal.externals)).toEqual([])
  })

  // ── Search's location results (visited-hotspots-in-search NFR-04, NFR-16, QA-44;
  // schema section 7). The two new modules ride the overlay's lazy chunk; each
  // negative is paired with a positive on the overlay's own closure.
  it('the location modules are OFF the entry graph', () => {
    expect(has('lib/paletteLocations.ts')).toBe(false)
    expect(has('lib/paletteLocationsLoad.ts')).toBe(false)
  })

  it('and the overlay really does reach them, and through them the tab\'s pure lib modules', () => {
    const pal = closureFrom(resolve(SRC, 'components/CommandPalette.tsx'))
    expect(hasIn(pal.files, 'lib/paletteLocations.ts')).toBe(true)
    expect(hasIn(pal.files, 'lib/paletteLocationsLoad.ts')).toBe(true)
    expect(hasIn(pal.files, 'lib/hotspotReports.ts')).toBe(true)
    expect(hasIn(pal.files, 'lib/hotspotReportsCopy.ts')).toBe(true)
  })

  it('the overlay reaches no component of the Hotspot Reports tab, no map and no maplibre', () => {
    const pal = closureFrom(resolve(SRC, 'components/CommandPalette.tsx'))
    const tabComponents = [...pal.files].map(f => f.replace(/\\/g, '/')).filter(f => f.includes('/components/hotspotReports/'))
    expect(tabComponents).toEqual([])
    expect(hasIn(pal.files, 'components/SnowMap.tsx')).toBe(false)
    expect(maplibreIn(pal.externals)).toEqual([])
  })

  it('the location modules\' own closure reaches no transport, storage, lib/tauri service or component', () => {
    for (const root of ['lib/paletteLocations.ts', 'lib/paletteLocationsLoad.ts']) {
      const sub = closureFrom(resolve(SRC, root))
      const rel = [...sub.files].map(f => f.replace(/\\/g, '/'))
      expect(rel.filter(f => /\/lib\/(?:transport|storage)\.ts$/.test(f) || f.includes('/lib/tauri/') || f.includes('/components/')), root).toEqual([])
      expect([...sub.externals].filter(e => e.startsWith('@tauri-apps') || e === 'react' || e.startsWith('react-')), root).toEqual([])
      // Non-vacuity: the walk really entered the tab's lib modules.
      expect(hasIn(sub.files, 'lib/paletteLocations.ts'), root).toBe(true)
      expect(hasIn(sub.files, 'lib/hotspotReports.ts'), root).toBe(true)
    }
  })

  it('the palette adds no BirdName edge, which is the honest form of NFR-01', () => {
    // PRD CORRECTION, and it is deliberate rather than an oversight. NFR-01 and
    // QA-57 say `<BirdName>` is off App.tsx's entry graph. That is TRUE of
    // SpeciesCombobox and FALSE of BirdName, which is statically reachable from
    // App.tsx by three independent chains this feature cannot touch:
    //   App.tsx -> NamedBirds.tsx
    //   App.tsx -> LifeList.tsx -> LifeListTable.tsx
    //   App.tsx -> BreedingCodeList.tsx -> BreedingCodeTable.tsx
    // So `expect(has('components/BirdName.tsx')).toBe(false)` would go RED on
    // arrival, and the tempting repair -- editing the assertion -- is what this
    // file's own header names as THE failure mode. The palette's real obligation
    // is not to add a FOURTH edge, and FR-27 already forbids the only way it
    // could, so that is what is asserted, on the palette's own subtree.
    //
    // DO NOT "fix" this later by adding the App-level negative. Moving BirdName
    // off the entry graph means moving NamedBirds, LifeListTable and
    // BreedingCodeTable off it, which is a separate build and belongs on the
    // ROADMAP.
    const pal = closureFrom(resolve(SRC, 'components/CommandPalette.tsx'))
    expect(hasIn(pal.files, 'components/BirdName.tsx')).toBe(false)
    expect(hasIn(pal.files, 'components/SpeciesCombobox.tsx')).toBe(false)
    // Non-vacuity for the correction itself: the three chains really are there,
    // so this is a statement about the world rather than a convenient story.
    expect(has('components/BirdName.tsx')).toBe(true)
  })


  // ── The Named Birds sighting timelines (named-birds-timelines, NFR-01 / NFR-02).
  // `NamedBirds` is a STATIC import in App.tsx while every other heavy tab is
  // lazy, so everything this feature adds is paid for on first paint by every
  // user on every platform. Both assertions are PAIRED, per this file's own
  // convention: an unpaired negative passes vacuously.
  it('no chart library is reachable from App.tsx (NFR-01 / QA-61)', () => {
    // The externals-based maplibre check above had no recharts equivalent, and a
    // `recharts` import inside this feature would put ~112 KB gz of chart library
    // on first paint. Its four importers (BirdingStats, MediaStatsSections,
    // ProjectsSection, speciesDetail/SightingsGraph) are all lazy-only today.
    const charting = [...externals].filter(
      s => s === 'recharts' || s.startsWith('recharts/') || s === 'd3' || s.startsWith('d3-') || s === 'chart.js',
    )
    expect(charting).toEqual([])
    // Guards the guard, twice over: the static tab really IS on this graph, so a
    // chart import added to it would be found...
    expect(has('components/NamedBirds.tsx')).toBe(true)
    expect(has('components/NamedBirdsTable.tsx')).toBe(true)
    // ...and a real recharts edge exists somewhere for the matcher to find, so a
    // broken filter cannot report a clean result for every root.
    const stats = closureFrom(resolve(SRC, 'components/BirdingStats.tsx'))
    expect([...stats.externals]).toContain('recharts')
  })

  it('the timeline modules reach no chart library, no map, no transport and no SegControl', () => {
    // ROOTED AT THE MODULES THIS FEATURE ADDS, deliberately not at
    // NamedBirdsTable: that component imports useHotspotSet, and NamedBirdRow
    // imports NamedBirdMedia / ChecklistLink / HotspotLink, chains that
    // legitimately reach network code this feature neither adds nor uses. A walk
    // rooted at the table would report a transport edge that has nothing to do
    // with these timelines.
    const ROOTS = [
      'lib/namedBirdTimeline.ts',
      'lib/namedBirdTimelineCopy.ts',
      'components/NamedBirdTickList.tsx',
      'components/NamedBirdTimeline.tsx',
      'components/NamedBirdMasterTimeline.tsx',
      'components/NamedBirdRangeControl.tsx',
    ]
    const FORBIDDEN_FILES = [
      'lib/transport.ts',
      'lib/statsFormat.ts',              // the eventual convergence runs the OTHER way
      'components/map/MapSidebarUI.tsx', // SegControl: pulls countyTextures + countyCompleteness
      'components/ProjectsSection.tsx',  // a lazy chunk, and it imports recharts
      'components/SnowMap.tsx',
      'components/SightingsMap.tsx',
    ]
    for (const root of ROOTS) {
      const sub = closureFrom(resolve(SRC, root))
      const files = [...sub.files].map(f => f.replace(/\\/g, '/'))
      for (const forbidden of FORBIDDEN_FILES) {
        expect(files.some(f => f.endsWith(forbidden)), `${root} must not reach ${forbidden}`).toBe(false)
      }
      expect(files.some(f => /lib\/tauri\/.*Service\.ts$/.test(f)), `${root} must reach no Tauri service`).toBe(false)
      expect(maplibreIn(sub.externals), `${root} must not reach maplibre`).toEqual([])
      expect(
        [...sub.externals].filter(s => s === 'recharts' || s.startsWith('recharts/')),
        `${root} must not reach a chart library`,
      ).toEqual([])
    }
  })

  it('the two timeline lib modules are dependency-light, which is what makes them entry-safe', () => {
    // Guards the guard above: a walker that resolved nothing would satisfy every
    // negative. The geometry module's ONLY value import is formatDate (already on
    // the entry graph and itself dependency-free); the copy module's is the same.
    // NamedBird / NamedSighting arrive as `import type` and are erased at build.
    const geom = closureFrom(resolve(SRC, 'lib/namedBirdTimeline.ts'))
    expect([...geom.files].map(f => f.replace(/\\/g, '/')).filter(f => f.endsWith('lib/formatDate.ts'))).toHaveLength(1)
    expect(geom.files.size).toBe(2)                 // itself and formatDate, nothing else
    expect([...geom.externals]).toEqual([])

    const copy = closureFrom(resolve(SRC, 'lib/namedBirdTimelineCopy.ts'))
    expect(copy.files.size).toBe(2)
    expect([...copy.externals]).toEqual([])

    // And they really ARE on the entry graph, which is why all of this matters.
    expect(has('lib/namedBirdTimeline.ts')).toBe(true)
    expect(has('lib/namedBirdTimelineCopy.ts')).toBe(true)
  })

  it('the shared tide-instant predicate is dependency-free, which is what keeps it entry-safe', () => {
    // pipeline/tide-unreadable-timestamp/: `tideInstant.ts` is the twin of
    // backend/services/tide_instant.py and is reached from `tide.ts` and
    // `tidePlan.ts`, both of which sit on paths that touch first paint. Its
    // zero-import property was TRUE when it shipped and pinned NOWHERE, which
    // is the shape this file exists to close -- an unguarded property is one
    // refactor away from being false with nothing going red.
    const inst = closureFrom(resolve(SRC, 'lib/tideInstant.ts'))
    expect(inst.files.size).toBe(1)                 // itself, nothing else
    expect([...inst.externals]).toEqual([])
  })

  it('the strip components pull nothing onto first paint beyond react and lucide', () => {
    for (const root of [
      'components/NamedBirdTickList.tsx',
      'components/NamedBirdMasterTimeline.tsx',
      'components/NamedBirdRangeControl.tsx',
    ]) {
      const sub = closureFrom(resolve(SRC, root))
      // Both are already on App.tsx's entry graph, so neither adds a byte.
      for (const ext of sub.externals) expect(['react', 'lucide-react']).toContain(ext)
    }
  })

  // ── The Weather/tide Planner (tide-weather-planner, NFR-03 / QA-54).
  // WeatherForecastPanel is a STATIC import in App.tsx, so everything it
  // reaches statically is paid for on first paint. Paired, per this file's
  // convention: the chart and the two builders are OFF the graph, the merge and
  // the copy are ON it, and the chart really does reach recharts.
  it('the planner chart is off the entry graph and the panel reaches it only through import()', () => {
    expect(has('components/PlanChart.tsx')).toBe(false)
    expect(has('lib/weatherPlan.ts')).toBe(false)
    expect(has('lib/tidePlan.ts')).toBe(false)
    // The negative above is about a real edge: the panel spells the dynamic
    // import in the one form this walker deliberately cannot see.
    const panelSrc = readFileSync(resolve(SRC, 'components/WeatherForecastPanel.tsx'), 'utf8')
    expect(panelSrc).toContain("import('./PlanChart')")
    // And the chart is the module that carries the chart library.
    const chart = closureFrom(resolve(SRC, 'components/PlanChart.tsx'))
    expect([...chart.externals]).toContain('recharts')
    // ...and the chart reaches the sun and pick modules (plan-sun-moon-readout),
    // which are entry-safe and shared with the static host.
    expect(hasIn(chart.files, 'lib/planSun.ts')).toBe(true)
    expect(hasIn(chart.files, 'lib/planPick.ts')).toBe(true)
    // The builders ride the dynamically imported services, with their only consumer.
    const weatherSvc = closureFrom(resolve(SRC, 'lib/tauri/weatherService.ts'))
    expect(hasIn(weatherSvc.files, 'lib/weatherPlan.ts')).toBe(true)
    const tideSvc = closureFrom(resolve(SRC, 'lib/tauri/tideService.ts'))
    expect(hasIn(tideSvc.files, 'lib/tidePlan.ts')).toBe(true)
  })

  it('the planner\'s entry-safe half IS on the graph and is dependency-light', () => {
    expect(has('components/WeatherForecastPanel.tsx')).toBe(true)
    expect(has('components/PlanResult.tsx')).toBe(true)
    expect(has('lib/plan.ts')).toBe(true)
    expect(has('lib/planCopy.ts')).toBe(true)
    expect(has('lib/planFormat.ts')).toBe(true)
    expect(has('lib/planChartGeometry.ts')).toBe(true)
    expect(has('lib/forecastLabels.ts')).toBe(true)
    // The merge reaches no transport, no storage, no chart library, no map, no
    // builder and no Tauri service: itself and nothing else.
    const merge = closureFrom(resolve(SRC, 'lib/plan.ts'))
    expect(merge.files.size).toBe(1)
    expect([...merge.externals]).toEqual([])
    // The geometry module reaches the Days in view module (its hours rule) and
    // the merge's types (erased), nothing else; the Days in view module is
    // dependency-free.
    const geom = closureFrom(resolve(SRC, 'lib/planChartGeometry.ts'))
    expect(geom.files.size).toBe(2)
    expect(hasIn(geom.files, 'lib/planDaysInView.ts')).toBe(true)
    expect([...geom.externals]).toEqual([])
    const dv = closureFrom(resolve(SRC, 'lib/planDaysInView.ts'))
    expect(dv.files.size).toBe(1)
    expect([...dv.externals]).toEqual([])
    expect(has('lib/planDaysInView.ts')).toBe(true)
    // The copy module reaches only the shared labels.
    const copy = closureFrom(resolve(SRC, 'lib/planCopy.ts'))
    expect([...copy.files].map(f => f.replace(/\\/g, '/')).filter(f => f.endsWith('lib/forecastLabels.ts'))).toHaveLength(1)
    expect(copy.files.size).toBe(2)
    expect([...copy.externals]).toEqual([])
    // plan-sun-moon-readout (schema section 5, D6): the location's clock joins
    // the entry graph (the readout's picked minute has no string in the
    // document, so it is converted through the producers' own twin helper),
    // dependency-free and reaching nothing; and the four derivation modules
    // join beside it, each reaching no transport, no storage, no chart library
    // and no builder.
    expect(has('lib/tzClock.ts')).toBe(true)
    const clock = closureFrom(resolve(SRC, 'lib/tzClock.ts'))
    expect(clock.files.size).toBe(1)
    expect([...clock.externals]).toEqual([])
    // planPick.ts is the one derivation module OFF the entry graph: only the
    // lazy chart steps a pick, so it rides the chart chunk (the schema's table
    // listed it on the entry graph; the code needs it nowhere static, and the
    // chart closure assertion above proves it is reached).
    expect(has('lib/planPick.ts')).toBe(false)
    for (const mod of ['lib/planSun.ts', 'lib/planMoon.ts', 'lib/planReadout.ts', 'lib/planPick.ts']) {
      if (mod !== 'lib/planPick.ts') expect(has(mod), mod).toBe(true)
      const sub = closureFrom(resolve(SRC, mod))
      expect([...sub.externals].filter(s => s === 'recharts' || s.startsWith('recharts/')), mod).toEqual([])
      expect(maplibreIn(sub.externals), mod).toEqual([])
      for (const forbidden of ['lib/transport.ts', 'lib/storage.ts', 'lib/replayStore.ts', 'lib/weatherPlan.ts', 'lib/tidePlan.ts', 'components/PlanChart.tsx']) {
        expect(hasIn(sub.files, forbidden), `${mod} reaches ${forbidden}`).toBe(false)
      }
    }
    const sun = closureFrom(resolve(SRC, 'lib/planSun.ts'))
    expect(sun.files.size).toBe(1)          // Math only: the merge's types are erased
    expect([...sun.externals]).toEqual([])
    const moon = closureFrom(resolve(SRC, 'lib/planMoon.ts'))
    expect(hasIn(moon.files, 'lib/weatherFormatter.ts')).toBe(true)   // the twinned glyph, imported not copied
    const pick = closureFrom(resolve(SRC, 'lib/planPick.ts'))
    expect(hasIn(pick.files, 'lib/tzClock.ts')).toBe(true)
    // The static result region pulls no chart library, no map and no transport.
    const result = closureFrom(resolve(SRC, 'components/PlanResult.tsx'))
    expect([...result.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    expect(maplibreIn(result.externals)).toEqual([])
    expect(hasIn(result.files, 'lib/transport.ts')).toBe(false)
    expect(hasIn(result.files, 'components/PlanChart.tsx')).toBe(false)
  })

  // ── iOS widgets (ios-lifer-widgets NFR-08 / QA-39 / QA-54). The entry graph
  // may carry the platform gate and builder, the link grammar and its store,
  // and the Default Location epoch; the two controllers, the native wrapper
  // and the list twin are reached only through import(). Positive legs first,
  // so the negatives cannot pass vacuously on a rename.
  it('the widget gate, the link store, and the Default Location epoch ARE on the entry graph', () => {
    expect(has('lib/widgets/widgetHandover.ts')).toBe(true)
    expect(has('lib/links/linkRequest.ts')).toBe(true)
    // The link grammar is reached by the lazy controller and the lazy Map
    // Explorer only (the store takes its TYPE, which is erased). Its closure is
    // itself plus the one-line species-code pattern it shares with SpeciesLinks
    // (Stage 8), with no external import, so it would be entry-safe if it ever
    // were reached. The pattern module IS on the entry graph, through
    // SpeciesLinks, and costs nothing there.
    const grammar = closureFrom(resolve(SRC, 'lib/links/deepLink.ts'))
    expect(grammar.files.size).toBe(2)
    expect(hasIn(grammar.files, 'lib/speciesCode.ts')).toBe(true)
    expect([...grammar.externals]).toEqual([])
    expect(has('lib/links/deepLink.ts')).toBe(false)
    expect(has('lib/speciesCode.ts')).toBe(true)
    expect(closureFrom(resolve(SRC, 'lib/speciesCode.ts')).files.size).toBe(1)
    expect(has('lib/mapDefaultsChanged.ts')).toBe(true)
    // widgetHandover.ts imports speciesUtils; that is only free because the
    // module was already on the entry graph through the static tabs.
    expect(has('lib/speciesUtils.ts')).toBe(true)
  })

  it('the widget controllers, the native wrapper and the list twin are OFF the entry graph', () => {
    expect(has('lib/widgets/widgetHandoverController.ts')).toBe(false)
    expect(has('lib/widgets/widgetNative.ts')).toBe(false)
    expect(has('lib/links/linkController.ts')).toBe(false)
    expect(has('lib/widgets/widgetRows.ts')).toBe(false)
    expect([...externals]).not.toContain('@tauri-apps/api/event')
    expect([...externals]).not.toContain('@tauri-apps/api/app')
    // And the negatives are about real edges: App reaches both controllers
    // through import(), and the native wrapper's own closure carries the APIs.
    const appSrc = readFileSync(APP, 'utf8')
    expect(appSrc).toContain("import('./lib/widgets/widgetHandoverController')")
    expect(appSrc).toContain("import('./lib/links/linkController')")
    const native = closureFrom(resolve(SRC, 'lib/widgets/widgetNative.ts'))
    expect([...native.externals]).toContain('@tauri-apps/api/event')
    expect([...native.externals]).toContain('@tauri-apps/api/app')
  })

  it('neither new entry-safe module reaches the Map Explorer', () => {
    for (const m of ['lib/widgets/widgetHandover.ts', 'lib/links/deepLink.ts', 'lib/links/linkRequest.ts']) {
      const c = closureFrom(resolve(SRC, m))
      expect(hasIn(c.files, 'components/MapExplorer.tsx'), m).toBe(false)
      expect(maplibreIn(c.externals), m).toEqual([])
    }
  })

  // ── iOS Alerts (ios-alerts NFR-06 / QA-51; schema.md 6.5). The entry graph
  // carries the store and its platform gate only; the controller, the native
  // wrapper, the purge, the rules twin, the copy and the section are reached
  // through import() alone. Positive legs first, so the negatives cannot pass
  // vacuously on a rename.
  it('the alerts store IS on the entry graph, and is dependency-light', () => {
    expect(has('lib/alerts/alertsState.ts')).toBe(true)
    const store = closureFrom(resolve(SRC, 'lib/alerts/alertsState.ts'))
    expect(store.files.size).toBeLessThanOrEqual(3)
    expect([...store.externals].sort()).toEqual(['@tauri-apps/plugin-os', 'react'])
  })

  // The inbox revision (design-spec 7.2): the header bell and the sidebar item
  // ride the shell, so their gate, count and few words are entry-safe, beside
  // the store, and import nothing else of the feature.
  it('the inbox entry points ARE on the entry graph, and reach only the store', () => {
    for (const f of ['lib/alerts/alertsInboxEntry.ts', 'lib/alerts/alertsInboxHost.ts', 'components/AlertsInboxEntry.tsx']) {
      expect(has(f), f).toBe(true)
    }
    const entry = closureFrom(resolve(SRC, 'lib/alerts/alertsInboxEntry.ts'))
    expect([...entry.files].filter(f => f.includes('/lib/alerts/')).map(f => f.slice(f.indexOf('lib/alerts/'))).sort())
      .toEqual(['lib/alerts/alertsInboxEntry.ts', 'lib/alerts/alertsState.ts'])
  })

  const ALERTS_OFF_ENTRY = [
    'components/AlertsInboxSheet.tsx',
    'lib/alerts/alertsController.ts',
    'lib/alerts/alertsNative.ts',
    'lib/alerts/alertsPurge.ts',
    'lib/alerts/alertRules.ts',
    'lib/alerts/alertsCopy.ts',
    'components/settingsSections/AlertsSection.tsx',
    'components/AddressSearch.tsx',
  ]
  it.each(ALERTS_OFF_ENTRY)('%s is off the App static closure (ios-alerts)', file => {
    expect(has(file)).toBe(false)
  })

  it('and the lazy edges are real: App, Settings and the clear registry reach alerts only through import()', () => {
    const appSrc = readFileSync(APP, 'utf8')
    expect(appSrc).toContain("import('./lib/alerts/alertsController')")
    expect(appSrc).toContain("import('./components/AlertsInboxSheet')")
    const settingsSrc = readFileSync(resolve(SRC, 'components/Settings.tsx'), 'utf8')
    expect(settingsSrc).toContain("import('./settingsSections/AlertsSection')")
    const registrySrc = readFileSync(resolve(SRC, 'lib/clearDerived.ts'), 'utf8')
    expect(registrySrc).toContain("import('./alerts/alertsPurge')")
    // The registry's own closure is still itself alone (the teardown test above).
    expect(closureFrom(resolve(SRC, 'lib/clearDerived.ts')).files.size).toBe(1)
    // And the lazy subtree really does reach what the negatives exclude.
    const section = closureFrom(resolve(SRC, 'components/settingsSections/AlertsSection.tsx'))
    expect(hasIn(section.files, 'lib/alerts/alertsCopy.ts')).toBe(true)
    expect(hasIn(section.files, 'lib/alerts/alertRules.ts')).toBe(true)
    expect(hasIn(section.files, 'components/AddressSearch.tsx')).toBe(true)
    const sheet = closureFrom(resolve(SRC, 'components/AlertsInboxSheet.tsx'))
    expect(hasIn(sheet.files, 'lib/alerts/alertsCopy.ts')).toBe(true)
    const native = closureFrom(resolve(SRC, 'lib/alerts/alertsNative.ts'))
    expect([...native.externals]).toContain('@tauri-apps/api/core')
    expect([...native.externals]).toContain('@tauri-apps/api/event')
  })

  // ── The Targets tab (targets-tab NFR-02, QA-04). Lazy like every heavy tab:
  // its parser, its day cache, its reducer and its county picker ride their own
  // chunk, and the 3.85 MB county geometry is reached only through import().
  // Paired per this file's convention: the negatives below, then the positive
  // legs proving the Targets subtree really does reach what they exclude.
  const TARGETS_OFF_ENTRY = [
    'components/targets/Targets.tsx',
    'components/targets/TargetsList.tsx',
    'components/targets/TargetsControls.tsx',
    'components/targets/TargetsCountyPicker.tsx',
    'components/targets/TargetsBarChartFile.tsx',
    'lib/targets/targetsCounties.ts',
    'lib/targets/targetsRecord.ts',
    'lib/targets/targetsClassify.ts',
    'lib/targets/targetsLive.ts',
    'lib/targets/useCountyDaySweep.ts',
    'lib/barChart/parseBarChart.ts',
    'lib/barChart/barChartFrequency.ts',
    'lib/barChart/barChartJoin.ts',
    'lib/barChart/barChartImport.ts',
    'lib/barChart/barChartFilename.ts',
    'lib/countyDayObsCache.ts',
    'lib/countyDayObsReduce.ts',
    // FR-51a: the measuring-point chooser, its places and the shared place search.
    'components/targets/TargetsAnchorChooser.tsx',
    'lib/targets/targetsAnchor.ts',
    'components/AddressSearch.tsx',
    'lib/placeSearch.ts',
  ]

  it.each(TARGETS_OFF_ENTRY)('%s is off the App static closure (targets-tab)', file => {
    expect(has(file)).toBe(false)
  })

  it('the Targets subtree reaches its parser, day cache and pure modules, and no map or chart library', () => {
    const sub = closureFrom(resolve(SRC, 'components/targets/Targets.tsx'))
    for (const file of TARGETS_OFF_ENTRY) {
      expect(hasIn(sub.files, file), `Targets must reach ${file}`).toBe(true)
    }
    expect(sub.files.size).toBeGreaterThan(20)
    expect(maplibreIn(sub.externals)).toEqual([])
    expect([...sub.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    // The geometry is two dynamic hops away, never static.
    expect(hasIn(sub.files, 'lib/countyGeometry.ts')).toBe(false)
    expect(hasIn(sub.files, 'assets/us-counties.json')).toBe(false)
    const readySrc = readFileSync(resolve(SRC, 'components/targets/Targets.tsx'), 'utf8')
    expect(readySrc).toContain("import('../../lib/countyGeometry')")
    // The place search was LIFTED out of Map Explorer rather than imported from
    // it, so the chooser brings no map with it (design-spec 2a).
    expect(hasIn(sub.files, 'components/MapExplorer.tsx')).toBe(false)
    const mapClosure = closureFrom(resolve(SRC, 'components/MapExplorer.tsx'))
    expect(hasIn(mapClosure.files, 'components/AddressSearch.tsx')).toBe(true)
  })

  it('App reaches the Targets tab only through import(), and warms it at idle', () => {
    const appSrc = readFileSync(APP, 'utf8')
    expect(appSrc).toContain("import('./components/targets/Targets')")
    expect(appSrc).toContain('void importTargets()')
  })

  // ── The Life Lists tab (life-lists-tab NFR-06, QA-50). Lazy like every tab:
  // only its registry entries in lib/tabLayout.ts and lib/tabIcons.tsx ride the
  // entry chunk. The negatives, then the positive leg proving the tab's own
  // subtree really does reach what they exclude (testing.md v1.0.23).
  const LIFE_LISTS_OFF_ENTRY = [
    'components/lifeLists/LifeListsTab.tsx',
    'components/lifeLists/LifeListsControls.tsx',
    'components/lifeLists/LifeListsRows.tsx',
    'components/lifeLists/LifeListsRegionPicker.tsx',
    'lib/lifeLists.ts',
    'lib/lifeListsCopy.ts',
    'lib/lifeListsProvenance.ts',
    // life-list-region-filter: the region passes, their memoized country
    // names and the picker ride the tab's chunk, never first paint.
    'lib/lifeListsRegion.ts',
  ]

  it.each(LIFE_LISTS_OFF_ENTRY)('%s is off the App static closure (life-lists-tab)', file => {
    expect(has(file)).toBe(false)
  })

  it('the Life Lists subtree reaches its derivation, copy and passive reader, and no map or chart library', () => {
    const sub = closureFrom(resolve(SRC, 'components/lifeLists/LifeListsTab.tsx'))
    for (const file of LIFE_LISTS_OFF_ENTRY) {
      expect(hasIn(sub.files, file), `Life Lists must reach ${file}`).toBe(true)
    }
    expect(maplibreIn(sub.externals)).toEqual([])
    expect([...sub.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    // The pager is shared, not new weight: its body was extracted from
    // weatherBacklog.ts, which the Weather tab already puts on the entry graph,
    // so it is reached both ways and the entry chunk carries it as before.
    expect(hasIn(sub.files, 'lib/pageList.ts')).toBe(true)
    expect(has('lib/weatherBacklog.ts')).toBe(true)
    expect(has('lib/pageList.ts')).toBe(true)
    // QA round 1 (QA-50, decisions.md D-27): the tab also imports the shared
    // checklist-link group (ChecklistLink, speciesDetail/ui). Those modules are
    // ALREADY on App's static graph, through the Weather tab's checklist links,
    // so the import adds no first-paint code: measured, first-paint JS (the
    // entry plus every modulepreload) grew 913 B over a1823622, the
    // registration, while the bundler merged that already-preloaded 2,713 B
    // chunk into the entry FILE. This row pins the premise. If either module
    // ever leaves App's static graph, the tab importing it would make it a lazy
    // chunk again, and the build A/B must be re-taken before NFR-06 is re-claimed.
    for (const shared of ['components/ChecklistLink.tsx', 'components/speciesDetail/ui.tsx']) {
      expect(hasIn(sub.files, shared), `Life Lists reaches ${shared}`).toBe(true)
      expect(has(shared), `${shared} is already first-paint (App's static graph)`).toBe(true)
    }
    // The registry entries are the tab's only entry-chunk footprint.
    expect(has('lib/tabLayout.ts')).toBe(true)
    expect(has('lib/tabIcons.tsx')).toBe(true)
    const appSrc = readFileSync(APP, 'utf8')
    expect(appSrc).toContain("import('./components/lifeLists/LifeListsTab')")
  })

  // ── The Hotspot Reports tab (hotspot-reports NFR-09, schema section 9). Lazy
  // like every tab: only its registry entries in lib/tabLayout.ts and
  // lib/tabIcons.tsx ride the entry chunk. Its map is a SECOND lazy chunk
  // inside it, so the map file is off the tab's static graph as well as App's.
  // Negatives first, then the positive legs proving each subtree really does
  // reach what they exclude (testing.md v1.0.23).
  const HOTSPOT_REPORTS_TAB_FILES = [
    'components/hotspotReports/HotspotReportsTab.tsx',
    'components/hotspotReports/HotspotReportsPicker.tsx',
    'components/hotspotReports/HotspotReportsOverview.tsx',
    'components/hotspotReports/HotspotReport.tsx',
    'components/hotspotReports/HotspotReportHeader.tsx',
    'components/hotspotReports/HotspotReportLifeList.tsx',
    'components/hotspotReports/HotspotReportSections.tsx',
    'components/hotspotReports/HotspotReportsParts.tsx',
    // The six lib modules, the copy module among them.
    'lib/hotspotReports.ts',
    'lib/hotspotReportsPicker.ts',
    'lib/hotspotReportsLocation.ts',
    'lib/hotspotReportsKind.ts',
    'lib/hotspotReportsProvenance.ts',
    'lib/hotspotReportsCopy.ts',
  ]
  const HOTSPOT_REPORTS_MAP = 'components/hotspotReports/HotspotReportMap.tsx'

  it.each([...HOTSPOT_REPORTS_TAB_FILES, HOTSPOT_REPORTS_MAP])('%s is off the App static closure (hotspot-reports)', file => {
    expect(has(file)).toBe(false)
  })

  it('the Hotspot Reports subtree reaches every one of its own files, and no map, county geometry or chart library', () => {
    const sub = closureFrom(resolve(SRC, 'components/hotspotReports/HotspotReportsTab.tsx'))
    for (const file of HOTSPOT_REPORTS_TAB_FILES) {
      expect(hasIn(sub.files, file), `Hotspot Reports must reach ${file}`).toBe(true)
    }
    expect(maplibreIn(sub.externals)).toEqual([])
    expect([...sub.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    expect(hasIn(sub.files, 'assets/us-counties.json')).toBe(false)
    expect(hasIn(sub.files, 'lib/countyGeometry.ts')).toBe(false)
    expect(hasIn(sub.files, 'components/SnowMap.tsx')).toBe(false)
    // The registry entries are the tab's only entry-chunk footprint.
    expect(has('lib/tabLayout.ts')).toBe(true)
    expect(has('lib/tabIcons.tsx')).toBe(true)
    const appCode = stripComments(readFileSync(APP, 'utf8'))
    expect(appCode).toContain("import('./components/hotspotReports/HotspotReportsTab')")
    // Not warmed at idle (schema section 9, the Life Lists precedent): the one
    // call of the importer is the lazy() line.
    expect(appCode.split('importHotspotReports()').length - 1).toBe(1)
    expect(appCode).toContain('lazy(() => importHotspotReports()')
  })

  it('the report map is off the tab\'s static graph, reached only through import(), and IS where maplibre lives', () => {
    const sub = closureFrom(resolve(SRC, 'components/hotspotReports/HotspotReportsTab.tsx'))
    expect(hasIn(sub.files, HOTSPOT_REPORTS_MAP)).toBe(false)
    // The lazy edge is real: the report names the map module inside import().
    const report = stripComments(readFileSync(resolve(SRC, 'components/hotspotReports/HotspotReport.tsx'), 'utf8'))
    expect(report).toContain("import('./HotspotReportMap')")
    // Positive leg, so the negative cannot pass by a rename: the closure FROM
    // the map file reaches maplibre and the shared map component.
    const map = closureFrom(resolve(SRC, HOTSPOT_REPORTS_MAP))
    expect(maplibreIn(map.externals).length).toBeGreaterThan(0)
    expect(maplibreIn(map.externals)).toContain('react-map-gl/maplibre')
    expect(hasIn(map.files, 'components/SnowMap.tsx')).toBe(true)
  })

  // -- The Family Tree tab (family-rollups-and-tree NFR-06, schema 13). Lazy
  // like every tab: only its registry entries in lib/tabLayout.ts and
  // lib/tabIcons.tsx ride the entry chunk. The family asset is a chunk of its
  // own, named exactly once, inside the one import() in familyTreeAsset.ts, so
  // it is off the tab's static graph as well as App's. Negatives first, then
  // the positive legs proving the subtree really does reach what it must.
  const FAMILY_TREE_TAB_FILES = [
    'components/familyTree/FamilyTreeTab.tsx',
    'components/familyTree/FamilyTreeControls.tsx',
    'components/familyTree/FamilyTreeRollup.tsx',
    'components/familyTree/FamilyTreeFind.tsx',
    'lib/familyTreeFind.ts',
    'lib/familyTreeAsset.ts',
    'lib/familyTreeScope.ts',
    'lib/familyTreeModel.ts',
    'lib/familyTreeNames.ts',
    'lib/familyTreeSettings.ts',
    'lib/familyTreeCopy.ts',
    // The table's row plan (family-tree-unseen-branches schema 6.3).
    'lib/familyTreeRows.ts',
  ]
  const FAMILY_TREE_ASSET = 'assets/ebird-families.json'

  it.each([...FAMILY_TREE_TAB_FILES, FAMILY_TREE_ASSET])('%s is off the App static closure (family-rollups-and-tree)', file => {
    expect(has(file)).toBe(false)
  })

  it('the Family Tree subtree reaches every one of its own files, and no map, chart library or family asset', () => {
    const sub = closureFrom(resolve(SRC, 'components/familyTree/FamilyTreeTab.tsx'))
    for (const file of FAMILY_TREE_TAB_FILES) {
      expect(hasIn(sub.files, file), `Family Tree must reach ${file}`).toBe(true)
    }
    expect(maplibreIn(sub.externals)).toEqual([])
    expect([...sub.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    expect(hasIn(sub.files, 'components/SnowMap.tsx')).toBe(false)
    // The asset rides its own chunk: off the tab's static graph too.
    expect(hasIn(sub.files, FAMILY_TREE_ASSET)).toBe(false)
    // The shared pieces it reuses are on its graph (positive legs).
    expect(hasIn(sub.files, 'lib/lifeLists.ts')).toBe(true)
    expect(hasIn(sub.files, 'lib/lifeListsRegion.ts')).toBe(true)
    expect(hasIn(sub.files, 'components/MediaPresenceCell.tsx')).toBe(true)
    expect(has('lib/tabLayout.ts')).toBe(true)
    expect(has('lib/tabIcons.tsx')).toBe(true)
    const appCode = stripComments(readFileSync(APP, 'utf8'))
    expect(appCode).toContain("import('./components/familyTree/FamilyTreeTab')")
    // Not warmed at idle (the Life Lists precedent): the one call of the
    // importer is the lazy() line.
    expect(appCode.split('importFamilyTree()').length - 1).toBe(1)
    expect(appCode).toContain('lazy(() => importFamilyTree()')
  })

  // The tree view is a chunk of its own with its layout module (schema 13), so
  // the table path never loads it: off the tab's static graph, and the
  // diagram's own closure reaches the layout (the positive leg).
  const FAMILY_TREE_DIAGRAM_FILES = ['components/familyTree/FamilyTreeDiagram.tsx', 'lib/familyTreeLayout.ts']
  it('the tree view and its layout are off the tab\'s static closure, and the diagram reaches the layout', () => {
    const sub = closureFrom(resolve(SRC, 'components/familyTree/FamilyTreeTab.tsx'))
    for (const file of FAMILY_TREE_DIAGRAM_FILES) {
      expect(hasIn(sub.files, file), `${file} must not ride the tab's chunk`).toBe(false)
      expect(has(file)).toBe(false)
    }
    const diag = closureFrom(resolve(SRC, 'components/familyTree/FamilyTreeDiagram.tsx'))
    expect(hasIn(diag.files, 'lib/familyTreeLayout.ts')).toBe(true)
    expect(hasIn(diag.files, 'components/BirdName.tsx')).toBe(true)
    expect(maplibreIn(diag.externals)).toEqual([])
    expect([...diag.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    const tabCode = stripComments(readFileSync(resolve(SRC, 'components/familyTree/FamilyTreeTab.tsx'), 'utf8'))
    expect(tabCode).toContain("lazy(() => import('./FamilyTreeDiagram'))")
    expect(tabCode.split("import('./FamilyTreeDiagram')").length - 1).toBe(1)
  })

  it('the family asset is named exactly once in source, inside import() in familyTreeAsset.ts', () => {
    const asset = stripComments(readFileSync(resolve(SRC, 'lib/familyTreeAsset.ts'), 'utf8'))
    expect(asset).toContain("import('../assets/ebird-families.json')")
    expect(asset.split('ebird-families.json').length - 1).toBe(1)
    for (const file of FAMILY_TREE_TAB_FILES.filter(f => f !== 'lib/familyTreeAsset.ts')) {
      const code = stripComments(readFileSync(resolve(SRC, file), 'utf8'))
      expect(code.includes('ebird-families.json'), file).toBe(false)
    }
  })

  it('the distribution row is shared with Statistics, and the Statistics weather section is NOT on the tab\'s graph (schema 8.1)', () => {
    const sub = closureFrom(resolve(SRC, 'components/hotspotReports/HotspotReportsTab.tsx'))
    expect(hasIn(sub.files, 'components/WeatherStatsSection.tsx')).toBe(false)
    // Positive legs: the extracted row is on this tab's graph AND on Statistics',
    // and Statistics still reaches the section that used to hold it.
    expect(hasIn(sub.files, 'components/WeatherDistRow.tsx')).toBe(true)
    const stats = closureFrom(resolve(SRC, 'components/BirdingStats.tsx'))
    expect(hasIn(stats.files, 'components/WeatherDistRow.tsx')).toBe(true)
    expect(hasIn(stats.files, 'components/WeatherStatsSection.tsx')).toBe(true)
  })

  // -- The all-white pigeon figure (all-white-pigeon-stat NFR-08, schema 12). It
  // rides the Statistics and Species Detail chunks, both lazy, so none of its
  // files is on first paint. Negatives first, then the positive legs proving
  // each tab really reaches every file, then the separation from the escapee
  // check in both directions (QA-35).
  const ALL_WHITE_FILES = [
    'lib/allWhitePigeon.ts',
    'lib/allWhitePigeonCopy.ts',
    'components/AllWhitePigeonFigure.tsx',
    'components/AllWhitePigeonView.tsx',
    'components/AllWhitePigeonMark.tsx',
  ]

  it.each(ALL_WHITE_FILES)('%s is off the App static closure (all-white-pigeon-stat)', file => {
    expect(has(file)).toBe(false)
  })

  it('Statistics and Species Detail each reach every file of the figure, and it adds no chart or map library', () => {
    for (const tab of ['components/BirdingStats.tsx', 'components/SpeciesDetail.tsx']) {
      const sub = closureFrom(resolve(SRC, tab))
      for (const file of ALL_WHITE_FILES) expect(hasIn(sub.files, file), `${tab} must reach ${file}`).toBe(true)
    }
    const fig = closureFrom(resolve(SRC, 'components/AllWhitePigeonFigure.tsx'))
    expect(maplibreIn(fig.externals)).toEqual([])
    expect([...fig.externals].filter(s => s === 'recharts' || s.startsWith('recharts/'))).toEqual([])
    // It brings no library of its own: every external it reaches (react, lucide,
    // and the opener ChecklistLink uses) is one App already loads at first paint.
    expect([...fig.externals].filter(e => !externals.has(e))).toEqual([])
  })

  it('the rule reaches no transport, storage, native service, component or escapee module, and no escapee module reaches it', () => {
    const rule = closureFrom(resolve(SRC, 'lib/allWhitePigeon.ts'))
    const rel = [...rule.files].map(f => f.replace(/\\/g, '/').slice(f.replace(/\\/g, '/').indexOf('/src/') + 5))
    expect(rel.filter(f => f === 'lib/transport.ts' || f === 'lib/storage.ts' || f.startsWith('lib/tauri/') || f.startsWith('components/'))).toEqual([])
    expect(rel.filter(f => /^lib\/(exoticProvenance[^/]*|useExoticProvenance)\.tsx?$/.test(f))).toEqual([])
    // Positive leg: the walk does follow the rule's own import.
    expect(rel).toContain('lib/lifeLists.ts')
    for (const escapee of ['lib/exoticProvenance.ts', 'lib/exoticProvenanceCache.ts', 'lib/useExoticProvenance.ts']) {
      const sub = closureFrom(resolve(SRC, escapee))
      expect(hasIn(sub.files, 'lib/allWhitePigeon.ts'), `${escapee} must not reach the rule`).toBe(false)
      expect(sub.files.size, `${escapee} has a closure to walk`).toBeGreaterThan(1)
    }
  })

  it('the refusal registry stays on the entry graph without dragging the bar-chart parser onto it', () => {
    // uploadGuard.ts is on App's graph through Settings.tsx, and it now owns the
    // bar-chart filename rules too. It takes the parser's outcome TYPE only
    // (erased at build) and the parse itself as an argument, which is what
    // keeps lib/barChart/** asserted absent above.
    expect(has('lib/uploadGuard.ts')).toBe(true)
    const guard = closureFrom(resolve(SRC, 'lib/uploadGuard.ts'))
    expect([...guard.files].some(f => f.replace(/\\/g, '/').includes('/lib/barChart/'))).toBe(false)
  })

  // ── iCloud bar-chart sync (icloud-bar-chart-sync NFR-05, QA-33): the county
  // and day-by-day passes ride the controller, which stays behind App's
  // `import()`; the day cache and the bar-chart import stay behind the Targets
  // tab and Settings' own `import()`; the one shared sync line that Settings
  // and the Targets card both draw IS on the graph (through Settings) and is
  // dependency-light. Every negative is paired with the positive that proves
  // the edge exists where it should.
  const BAR_CHART_SYNC_OFF_ENTRY = [
    'lib/icloud/countySync.ts',
    'lib/icloud/dayObsSync.ts',
    'lib/icloud/icloudSync.ts',
    'lib/icloud/icloudNative.ts',
    'lib/countyDayObsCache.ts',
    'lib/barChart/barChartImport.ts',
    // The "Copy iCloud details" report builder (decisions.md entry 20).
    'lib/icloud/icloudDiagnostics.ts',
  ]

  it.each(BAR_CHART_SYNC_OFF_ENTRY)('%s is off the App static closure (icloud-bar-chart-sync)', file => {
    expect(has(file)).toBe(false)
  })

  it('the controller really does reach both passes statically, and the day cache only through import()', () => {
    const ctrl = closureFrom(resolve(SRC, 'lib/icloud/icloudSync.ts'))
    expect(hasIn(ctrl.files, 'lib/icloud/countySync.ts')).toBe(true)
    expect(hasIn(ctrl.files, 'lib/icloud/dayObsSync.ts')).toBe(true)
    // The day cache reaches the controller as a DYNAMIC edge (this walker does
    // not follow one), so it is not in the controller's static closure either.
    expect(hasIn(ctrl.files, 'lib/countyDayObsCache.ts')).toBe(false)
    const ctrlSrc = readFileSync(resolve(SRC, 'lib/icloud/icloudSync.ts'), 'utf8')
    expect(ctrlSrc).toContain("import('../countyDayObsCache')")
    expect(ctrlSrc).toContain("import('../barChartFilesChanged')")
    // Neither pass pulls a Tauri module or the storage singleton onto whoever
    // imports it: both take their native layer and storage as arguments.
    for (const m of ['lib/icloud/countySync.ts', 'lib/icloud/dayObsSync.ts']) {
      const c = closureFrom(resolve(SRC, m))
      expect([...c.externals].filter(s => s.startsWith('@tauri-apps/')), m).toEqual([])
      expect(hasIn(c.files, 'lib/storage.ts'), m).toBe(false)
      expect(hasIn(c.files, 'lib/countyDayObsCache.ts'), m).toBe(false)
    }
  })

  it('the report builder rides the controller, and pulls no Tauri module or storage singleton (decisions.md entry 20)', () => {
    const ctrl = closureFrom(resolve(SRC, 'lib/icloud/icloudSync.ts'))
    expect(hasIn(ctrl.files, 'lib/icloud/icloudDiagnostics.ts')).toBe(true)
    const builder = closureFrom(resolve(SRC, 'lib/icloud/icloudDiagnostics.ts'))
    expect([...builder.externals].filter(s => s.startsWith('@tauri-apps/')), 'externals').toEqual([])
    expect(hasIn(builder.files, 'lib/storage.ts')).toBe(false)
    // Settings reaches it only through the installed action, and copies
    // through the entry-safe clipboard seam, whose plugin is itself a
    // dynamic import.
    const settingsSrc = readFileSync(resolve(SRC, 'components/Settings.tsx'), 'utf8')
    expect(settingsSrc).toContain('icloudActions.detailsReport()')
    expect(settingsSrc).not.toContain('icloudDiagnostics')
    expect(has('lib/clipboard.ts')).toBe(true)
  })

  it('Settings reaches the bar-chart removal only through import(), and the shared sync line statically', () => {
    const settingsSrc = readFileSync(resolve(SRC, 'components/Settings.tsx'), 'utf8')
    expect(settingsSrc).toContain("import('../lib/barChart/barChartImport')")
    expect(has('components/Settings.tsx')).toBe(true)
    expect(has('components/ui/SyncLine.tsx')).toBe(true)
    const line = closureFrom(resolve(SRC, 'components/ui/SyncLine.tsx'))
    // Package-shaped specifiers only: this walker scans source text, and the
    // Targets copy module (reached through icloudCopy's `counted`) holds string
    // literals that its lazy matcher mistakes for specifiers.
    const PKG = /^(@[a-z0-9-]+\/)?[a-z0-9.-]+(\/[a-z0-9./-]+)?$/
    expect([...line.externals].filter(s => PKG.test(s)).sort()).toEqual(['lucide-react', 'react'])
    // icloudCopy now borrows the Targets count helper; that module is
    // dependency-free, so it brings nothing else onto the entry graph.
    expect(has('lib/targets/targetsCopy.ts')).toBe(true)
    expect(closureFrom(resolve(SRC, 'lib/targets/targetsCopy.ts')).files.size).toBe(1)
    for (const f of line.files) {
      const rel = f.replace(/\\/g, '/')
      expect(rel.includes('/lib/barChart/') || rel.endsWith('/lib/storage.ts') || rel.endsWith('/lib/icloud/icloudSync.ts'), rel).toBe(false)
    }
    // And the Targets card, which also draws it, reaches the import statically
    // (it is inside the lazy tab already).
    const card = closureFrom(resolve(SRC, 'components/targets/TargetsBarChartFile.tsx'))
    expect(hasIn(card.files, 'components/ui/SyncLine.tsx')).toBe(true)
    expect(hasIn(card.files, 'lib/barChart/barChartImport.ts')).toBe(true)
  })

  it('the bar-chart files epoch and the region-code pattern are dependency-free', () => {
    for (const m of ['lib/barChartFilesChanged.ts', 'lib/regionCode.ts']) {
      const c = closureFrom(resolve(SRC, m))
      expect(c.files.size, m).toBe(1)
      expect([...c.externals], m).toEqual([])
    }
  })

  it('the App entry actually exists (guards against a broken closure root)', () => {
    expect(files.has(APP)).toBe(true)
    expect(files.size).toBeGreaterThan(20) // a real graph, not an empty/short-circuited one
  })
})

// Secondary: against the production build, assert the county chunk is not
// preloaded by the entry HTML — the literal CLAUDE.md vendor-maplibre check.
// CI builds before it tests, and there a missing build fails this file rather
// than skipping it (src/test/builtDist.ts); locally it skips and says so.
const DIST_INDEX = resolve(SRC, '../dist/index.html')
const DIST_ASSETS = resolve(SRC, '../dist/assets')
// ── The first-run setup flow (first-run-setup-flow schema.md section 9) ──
// The launch decision and the host ride the entry chunk, because the exit
// must exist before anything lazy arrives; the body, the step array, every
// step and every word a step draws are lazy. Each negative is paired with a
// positive on the host's or the body's own closure.
describe('the first-run setup flow (first-run-setup-flow section 9)', () => {
  const SETUP_ON_ENTRY = [
    'lib/setup/setupLaunch.ts',
    'lib/setup/setupShellCopy.ts',
    'components/setup/SetupFlowHost.tsx',
    'components/setup/SetupLoadBoundary.tsx',
    'lib/dataFileImport.ts',
    'lib/apiKeySave.ts',
  ]
  it.each(SETUP_ON_ENTRY)('%s IS on the App static closure', file => {
    expect(has(file)).toBe(true)
  })

  const SETUP_OFF_ENTRY = [
    'components/setup/SetupFlowBody.tsx',
    'components/setup/NeedMark.tsx',
    'lib/setup/setupSteps.ts',
    'lib/setup/setupFlowCopy.ts',
    'lib/setup/setupSummary.ts',
    'lib/setup/setupDetour.ts',
    'lib/setup/useSetupStatus.ts',
    'lib/setup/alertsStepCopy.ts',
    'lib/setup/alertsStepNeeds.ts',
    'lib/setup/apiKeysStepCopy.ts',
    'components/setup/steps/parts.tsx',
    'components/setup/steps/WelcomeStep.tsx',
    'components/setup/steps/FileStep.tsx',
    'components/setup/steps/EbirdBackupStep.tsx',
    'components/setup/steps/MlExportStep.tsx',
    'components/setup/steps/ApiKeyStep.tsx',
    'components/setup/steps/EbirdKeyStep.tsx',
    'components/setup/steps/OpenWeatherKeyStep.tsx',
    'components/setup/steps/LocationStep.tsx',
    'components/setup/steps/AlertsStep.tsx',
    'components/setup/steps/ICloudStep.tsx',
    'components/setup/steps/ClosingStep.tsx',
    'lib/alerts/alertsCopy.ts',
  ]
  it.each(SETUP_OFF_ENTRY)('%s is off the App static closure', file => {
    expect(has(file)).toBe(false)
  })

  it('the geolocation plugin is not a static external of the entry graph, and the retired Welcome screen is gone from it', () => {
    expect([...externals]).not.toContain('@tauri-apps/plugin-geolocation')
    expect(has('components/WelcomeScreen.tsx')).toBe(false)
    expect(existsSync(resolve(SRC, 'components/WelcomeScreen.tsx'))).toBe(false)
  })

  it('the host reaches the body only through import(), and the step array each step only through its own load()', () => {
    const hostSrc = readFileSync(resolve(SRC, 'components/setup/SetupFlowHost.tsx'), 'utf8')
    expect(hostSrc).toContain("import('./SetupFlowBody')")
    const host = closureFrom(resolve(SRC, 'components/setup/SetupFlowHost.tsx'))
    expect(hasIn(host.files, 'components/setup/SetupFlowBody.tsx')).toBe(false)
    expect(hasIn(host.files, 'lib/setup/setupSteps.ts')).toBe(false)
    // NFR-12: the host pulls no map, chart or native plugin onto first paint.
    expect([...host.externals].sort()).toEqual(['lucide-react', 'react'])
    const stepsSrc = readFileSync(resolve(SRC, 'lib/setup/setupSteps.ts'), 'utf8')
    for (const step of ['WelcomeStep', 'EbirdBackupStep', 'MlExportStep', 'EbirdKeyStep', 'OpenWeatherKeyStep', 'LocationStep', 'AlertsStep', 'ICloudStep', 'ClosingStep']) {
      expect(stepsSrc).toContain(`import('../../components/setup/steps/${step}')`)
    }
    const steps = closureFrom(resolve(SRC, 'lib/setup/setupSteps.ts'))
    expect([...steps.files].filter(f => f.includes('/components/setup/steps/'))).toEqual([])
  })

  it('and the lazy body really does reach what the negatives exclude (guards the guard)', () => {
    const body = closureFrom(resolve(SRC, 'components/setup/SetupFlowBody.tsx'))
    for (const f of ['lib/setup/setupSteps.ts', 'lib/setup/setupFlowCopy.ts', 'lib/setup/setupSummary.ts', 'lib/setup/setupDetour.ts', 'lib/setup/useSetupStatus.ts']) {
      expect(hasIn(body.files, f), f).toBe(true)
    }
    const alerts = closureFrom(resolve(SRC, 'components/setup/steps/AlertsStep.tsx'))
    expect(hasIn(alerts.files, 'lib/alerts/alertsCopy.ts')).toBe(true)
    expect(maplibreIn(body.externals)).toEqual([])
  })
})

describe.skipIf(!builtDistReady(existsSync(DIST_INDEX), DIST_INDEX, 'entryChunk.test.ts, the post-build rows'))('dist/index.html modulepreload (post-build)', () => {
  const html = existsSync(DIST_INDEX) ? readFileSync(DIST_INDEX, 'utf8') : ''
  it('does not modulepreload the county geometry chunk, completeness code, MapLibre, its worker, or the chart library', () => {
    const preloads = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)].map(m => m[1])
    expect(preloads.some(h => /us-counties|CountyLayer|countyCompleteness|vendor-maplibre|maplibre-gl-worker|vendor-recharts|PlanChart|ebird-taxonomy-history|ebird-alpha-codes/i.test(h))).toBe(false)
  })

  it('emits the alpha-code asset as its own lazy chunk (species-code-search, guards the guard above)', () => {
    const assets = existsSync(DIST_ASSETS) ? readdirSync(DIST_ASSETS) : []
    expect(assets.filter(name => /^ebird-alpha-codes-[^.]+\.js$/.test(name))).toHaveLength(1)
  })

  it('emits the splits-and-lumps history as its own lazy chunk (taxonomic-splits-lumps, guards the guard above)', () => {
    const assets = existsSync(DIST_ASSETS) ? readdirSync(DIST_ASSETS) : []
    expect(assets.filter(name => /^ebird-taxonomy-history-[^.]+\.js$/.test(name))).toHaveLength(1)
  })

  it('emits the planner chart as its own lazy chunk (guards the guard above)', () => {
    const assets = existsSync(DIST_ASSETS) ? readdirSync(DIST_ASSETS) : []
    expect(assets.filter(name => /^PlanChart-[^.]+\.js$/.test(name))).toHaveLength(1)
    expect(assets.filter(name => /^vendor-recharts-[^.]+\.js$/.test(name))).toHaveLength(1)
  })

  it('emits the MapLibre module worker as its own production asset', () => {
    const assets = existsSync(DIST_ASSETS) ? readdirSync(DIST_ASSETS) : []
    expect(assets.filter(name => /^maplibre-gl-worker-[^.]+\.js$/.test(name))).toHaveLength(1)
  })

  it('the built entry chunk does not statically import MapLibre or its worker', () => {
    const entryHref = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)?.[1]
    expect(entryHref, 'the production HTML names its module entry').toBeTruthy()
    const entryFile = resolve(dirname(DIST_INDEX), entryHref!.replace(/^\//, ''))
    const entry = readFileSync(entryFile, 'utf8')
    // Vite may name lazy dependencies in its dynamic preload table. The
    // first-paint invariant is that neither asset is a static ESM import.
    expect(entry).not.toMatch(/(?:from|import)\s*["']\.\/(?:vendor-maplibre|maplibre-gl-worker)-/)
  })
})
