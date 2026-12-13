/// <reference types="node" />
// The slash-and-spuh generator's pure core (spuh-and-slash-reports, schema.md
// sections 2.3 and 3.3), driven over small in-memory fixtures shaped like
// eBird's taxonomy rows: one stop row per fail-closed condition S1 to S15,
// each a plan with no asset (so "writes nothing" is structural, as in
// `familiesGenerator.test.ts`), the happy path for each treatment kind, and
// the `group-to-species` kind on synthetic input. It also locks the two name
// tests the generator duplicates from app code (the trailing-parenthetical
// strip and the guarded fallback shape) and its countability verdict to the
// app's own functions over every name the bundled snapshot publishes, and
// compares the constants declared on both sides.
//
// The CI guard over the committed record (`taxonomySlashSpuhAsset.test.ts`)
// deliberately does not import this module; this file does.

import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  RECORD_NAME_MAX, SLASHES_PER_SPECIES_MAX as GEN_SLASHES_PER_SPECIES_MAX, SLASH_MEMBERS_MAX,
  SLASH_SPUH_GZIP_MAX_BYTES, SLASH_SPUH_RAW_MAX_BYTES, SLASH_TREATMENTS,
  checkSlashSpuh, countsBySnapshot, deriveSlashSpuh, fallbackShape, liveSlashSpuhViolations,
  mergedViewName, planSlashSpuh, slashSpuhSizeViolations,
  type SlashSpuhAsset, type SlashSpuhFloors, type TreatmentRow,
} from '../../../scripts/lib/ebirdSlashSpuhDerive.mjs'
import { deriveBundle, planTaxonomyRun, type TaxonLike } from '../../../scripts/lib/ebirdTaxonomyDerive.mjs'
import { isNonCountableForm, normalizeSpeciesName } from './speciesUtils'
import {
  RECORDED_NAME_MAX, SLASHES_PER_SPECIES_MAX, SLASH_MEMBERS_MAX as APP_SLASH_MEMBERS_MAX, fallbackKind,
} from './taxonomySlashSpuh'
import snapshot from '../assets/ebird-taxonomy.json'

const VERSION = '2029'
const GENERATED = '2026-12-01'
const FLOORS: SlashSpuhFloors = { slashes: 1, spuhs: 1, neither: 16 }

const sp = (code: string, comName: string, sciName: string): TaxonLike => ({ speciesCode: code, comName, sciName, category: 'species' })
const slash = (code: string, comName: string, sciName: string): TaxonLike => ({ speciesCode: code, comName, sciName, category: 'slash' })
const spuh = (code: string, comName: string, sciName: string): TaxonLike => ({ speciesCode: code, comName, sciName, category: 'spuh' })

/** A small taxonomy: species, three ordinary slashes (two-way, epithet-only,
 *  three-way), a spuh, a hybrid holding "/", and an issf form that reports as
 *  its species. */
function fixture(): TaxonLike[] {
  return [
    sp('mallar3', 'Mallard', 'Anas platyrhynchos'),
    sp('ambduc', 'American Black Duck', 'Anas rubripes'),
    sp('motduc', 'Mottled Duck', 'Anas fulvigula'),
    sp('gresca', 'Greater Scaup', 'Aythya marila'),
    sp('lessca', 'Lesser Scaup', 'Aythya affinis'),
    sp('rufhum', 'Rufous Hummingbird', 'Selasphorus rufus'),
    sp('allhum', "Allen's Hummingbird", 'Selasphorus sasin'),
    slash('y00001', 'Greater/Lesser Scaup', 'Aythya marila/affinis'),
    slash('y00002', "Rufous/Allen's Hummingbird", 'Selasphorus rufus/sasin'),
    slash('y00003', 'Mallard/American Black/Mottled Duck', 'Anas platyrhynchos/rubripes/fulvigula'),
    spuh('duck1', 'duck sp.', 'Anatinae sp.'),
    { speciesCode: 'x00001', comName: 'Mallard x American Black Duck (hybrid)', sciName: 'Anas platyrhynchos x rubripes', category: 'hybrid' },
    { speciesCode: 'mallar4', comName: 'Mallard (Northern)', sciName: 'Anas platyrhynchos platyrhynchos', category: 'issf', reportAs: 'mallar3' },
  ]
}

const snapFor = (live: TaxonLike[]) => deriveBundle(live, { version: VERSION, generated: GENERATED })
const plan = (live: TaxonLike[], treatments: Readonly<Record<string, TreatmentRow>> = {}, floors = FLOORS) =>
  planSlashSpuh(live, snapFor(live), { treatments, floors })
const messages = (p: { violations: string[] }) => p.violations.join('\n')

describe('the happy path', () => {
  it('derives every slash with its members, every spuh, and the shape-misclassed names', () => {
    const p = plan(fixture())
    expect(p.violations).toEqual([])
    const asset = p.asset as SlashSpuhAsset
    expect(asset.v).toBe(1)
    expect(asset.version).toBe(VERSION)
    expect(asset.generated).toBe(GENERATED)
    expect(asset.slashes).toEqual([
      ['Greater/Lesser Scaup', 'Greater Scaup', 'Lesser Scaup'],
      ['Mallard/American Black/Mottled Duck', 'Mallard', 'American Black Duck', 'Mottled Duck'],
      ["Rufous/Allen's Hummingbird", 'Rufous Hummingbird', "Allen's Hummingbird"],
    ])
    expect(asset.spuhs).toEqual(['duck sp.'])
    // The hybrid holds " x " in its merged-view name, so the guarded fallback
    // already classes it neither; it is not listed.
    expect(asset.neither).toEqual([])
    expect(JSON.parse(p.json as string)).toEqual(asset)
  })

  it('lists a non-countable name of another category that the fallback would class as a slash or spuh', () => {
    const live = [...fixture(), { speciesCode: 'dom1', comName: 'Domestic goose sp. (Domestic type)', sciName: 'Anser sp. (Domestic type)', category: 'domestic' }]
    expect(plan(live).asset?.neither).toEqual(['Domestic goose sp. (Domestic type)'])
  })

  it('a name eBird counts through reportAs is never in neither, whatever its shape', () => {
    const live = [...fixture(), { speciesCode: 'form9', comName: 'Mallard (Mexican/Northern)', sciName: 'Anas platyrhynchos [x]', category: 'intergrade', reportAs: 'mallar3' }]
    expect(plan(live).asset?.neither).toEqual([])
  })

  it('rows are in code-unit order of the name', () => {
    const asset = plan(fixture()).asset as SlashSpuhAsset
    const names = asset.slashes.map(r => r[0])
    expect(names).toEqual([...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)))
  })
})

describe('treatments (FR-09)', () => {
  it('strip-qualifier drops a parenthetical qualifier from the scientific name, then resolves', () => {
    const live = [...fixture(),
      sp('lcspet', "Leach's Storm-Petrel", 'Hydrobates leucorhous'),
      sp('tospet', "Townsend's Storm-Petrel", 'Hydrobates socorroensis'),
      slash('leastp1', "Leach's/Townsend's Storm-Petrel (dark-rumped)", 'Hydrobates leucorhous/socorroensis (dark-rumped)'),
    ]
    const bare = plan(live)
    expect(messages(bare)).toMatch(/S1: leastp1 /)
    const p = plan(live, { leastp1: { treatment: 'strip-qualifier', why: 'test' } })
    expect(p.violations).toEqual([])
    expect(p.asset?.slashes).toContainEqual(["Leach's/Townsend's Storm-Petrel (dark-rumped)", "Leach's Storm-Petrel", "Townsend's Storm-Petrel"])
  })

  it('spuh-part keeps the one named species and drops the genus spuh', () => {
    const live = [...fixture(),
      sp('blupet1', 'Blue Petrel', 'Halobaena caerulea'),
      slash('y01299', 'Blue Petrel/prion sp.', 'Halobaena caerulea/Pachyptila sp.'),
    ]
    expect(messages(plan(live))).toMatch(/S1: y01299 .*genus spuh/)
    const p = plan(live, { y01299: { treatment: 'spuh-part', why: 'test' } })
    expect(p.violations).toEqual([])
    expect(p.asset?.slashes).toContainEqual(['Blue Petrel/prion sp.', 'Blue Petrel'])
  })

  it('group-to-species resolves a subspecies-group part to its species (synthetic: no published slash uses it)', () => {
    const live = [...fixture(),
      sp('mexduc', 'Mexican Duck', 'Anas diazi'),
      slash('y09999', 'Mallard (Northern)/Mexican Duck', 'Anas platyrhynchos platyrhynchos/Anas diazi'),
    ]
    expect(messages(plan(live))).toMatch(/S1: y09999 .*3 words/)
    const p = plan(live, { y09999: { treatment: 'group-to-species', why: 'test' } })
    expect(p.violations).toEqual([])
    expect(p.asset?.slashes).toContainEqual(['Mallard (Northern)/Mexican Duck', 'Mallard', 'Mexican Duck'])
  })

  it('the shipped table has one row per published exception, each with a reason', () => {
    expect(Object.keys(SLASH_TREATMENTS).sort()).toEqual(['leastp1', 'y00675', 'y00679', 'y00938', 'y01299'])
    for (const row of Object.values(SLASH_TREATMENTS)) {
      expect(['strip-qualifier', 'spuh-part', 'group-to-species']).toContain(row.treatment)
      expect(row.why.length).toBeGreaterThan(20)
    }
  })
})

describe('fail closed: each condition is a stop plan with no asset (schema 2.3)', () => {
  const expectStop = (p: { violations: string[]; asset?: unknown; json?: unknown }, re: RegExp) => {
    expect(p.violations.some(v => re.test(v)), messages(p)).toBe(true)
    expect(p.asset).toBeUndefined()
    expect(p.json).toBeUndefined()
  }

  it('S1: a part that resolves to no species, with no treatment row', () => {
    expectStop(plan([...fixture(), slash('y00010', 'Greater/Ghost Scaup', 'Aythya marila/fantasma')]), /^S1: y00010 .*matches 0 species/)
  })

  it('S1: a bare epithet with no genus before it', () => {
    expectStop(plan([...fixture(), slash('y00011', 'Odd/Scaup', 'marila/Aythya affinis')]), /^S1: y00011 .*bare epithet/)
  })

  it('S2: a treatment row naming a code that is not a slash', () => {
    expectStop(plan(fixture(), { mallar3: { treatment: 'strip-qualifier', why: 'test' } }), /^S2: treatment row mallar3 names no slash/)
  })

  it('S2: a treatment row naming a slash that resolves without it', () => {
    expectStop(plan(fixture(), { y00001: { treatment: 'spuh-part', why: 'test' } }), /^S2: treatment row y00001 .*resolves without it/)
  })

  it('S3: a spuh-part row on a slash holding no "Genus sp." part', () => {
    const live = [...fixture(), slash('y00012', 'Greater Scaup/Anatinae', 'Aythya marila/Anatinae')]
    expectStop(plan(live, { y00012: { treatment: 'spuh-part', why: 'test' } }), /^S3: y00012 /)
  })

  it('S4: a slash with fewer than two members (one part)', () => {
    expectStop(plan([...fixture(), slash('y00013', 'Greater Scaup/', 'Aythya marila')]), /^S4: y00013 .*1 members/)
  })

  it('S4: a slash with more members than SLASH_MEMBERS_MAX', () => {
    const species = Array.from({ length: SLASH_MEMBERS_MAX + 1 }, (_, i) => sp(`zz${i}`, `Zed ${i} Duck`, `Zedus e${String.fromCharCode(97 + i)}`))
    const sci = 'Zedus ' + species.map(s => (s.sciName as string).split(' ')[1]).join('/')
    expectStop(plan([...fixture(), ...species, slash('y00014', 'Many Zed Duck', sci)]), /^S4: y00014 .*9 members/)
  })

  it('S5: a repeated member', () => {
    expectStop(plan([...fixture(), slash('y00015', 'Mallard/Mallard', 'Anas platyrhynchos/platyrhynchos')]), /^S5: y00015 /)
  })

  it('S6: a member that is not a species name of the snapshot, and one ending in a parenthetical', () => {
    const live = fixture()
    const asset = plan(live).asset as SlashSpuhAsset
    const bad = structuredClone(asset)
    bad.slashes[0] = [bad.slashes[0][0], 'Greater Scaup', 'Ghost Scaup']
    expect(checkSlashSpuh(bad, snapFor(live), { floors: FLOORS }).some(v => /^S6: "Ghost Scaup"/.test(v))).toBe(true)
    const paren = structuredClone(asset)
    paren.slashes[0] = [paren.slashes[0][0], 'Greater Scaup', 'Mallard (Northern)']
    expect(checkSlashSpuh(paren, snapFor(live), { floors: FLOORS }).some(v => /^S6: .*ends in a parenthetical/.test(v))).toBe(true)
  })

  it('S7: a slash or spuh name the snapshot spells differently for its code', () => {
    const live = fixture()
    const snap = snapFor(live)
    const drifted = { ...snap, byCode: { ...snap.byCode, duck1: 'Duck sp.' } }
    const p = planSlashSpuh(live, drifted, { treatments: {}, floors: FLOORS })
    expectStop(p, /^S7: duck1 /)
  })

  it('S8: a name that appears twice in the record', () => {
    const live = fixture()
    const bad = structuredClone(plan(live).asset as SlashSpuhAsset)
    bad.neither.push('duck sp.')
    expect(checkSlashSpuh(bad, snapFor(live), { floors: FLOORS }).some(v => /^S8: "duck sp\."/.test(v))).toBe(true)
  })

  it('S9: a fold group holding both kinds, and one holding two member sets', () => {
    const live = fixture()
    const kinds = structuredClone(plan(live).asset as SlashSpuhAsset)
    kinds.spuhs.push('Greater/Lesser Scaup (odd)')
    expect(checkSlashSpuh(kinds, snapFor(live), { floors: FLOORS }).some(v => /^S9: .*holds both kinds/.test(v))).toBe(true)
    const sets = structuredClone(plan(live).asset as SlashSpuhAsset)
    sets.slashes.push(['Greater/Lesser Scaup (odd)', 'Greater Scaup', 'Mallard'])
    expect(checkSlashSpuh(sets, snapFor(live), { floors: FLOORS }).some(v => /^S9: .*different member sets/.test(v))).toBe(true)
  })

  it('S10: a slash or spuh whose merged-view name holds " x "', () => {
    const live = fixture()
    const bad = structuredClone(plan(live).asset as SlashSpuhAsset)
    bad.spuhs.push('Mallard x duck sp.')
    expect(checkSlashSpuh(bad, snapFor(live), { floors: FLOORS }).some(v => /^S10: "Mallard x duck sp\."/.test(v))).toBe(true)
  })

  it('S11: a slash or spuh name eBird counts', () => {
    const live = fixture().map(t => (t.speciesCode === 'duck1' ? { ...t, reportAs: 'mallar3' } : t))
    expectStop(plan(live), /^S11: "duck sp\." \(spuh\)/)
    expect(liveSlashSpuhViolations(live, snapFor(live), { treatments: {} }).some(v => /^S11:/.test(v))).toBe(true)
  })

  it('S12: a name over RECORD_NAME_MAX code units, and one holding a control character', () => {
    const live = fixture()
    const long = structuredClone(plan(live).asset as SlashSpuhAsset)
    long.spuhs.push('a'.repeat(RECORD_NAME_MAX - 3) + 'sp.x')
    expect(checkSlashSpuh(long, snapFor(live), { floors: FLOORS }).some(v => /^S12: .* code units, over 128/.test(v))).toBe(true)
    const ctrl = structuredClone(plan(live).asset as SlashSpuhAsset)
    ctrl.spuhs.push('gull\u0007 sp.')
    expect(checkSlashSpuh(ctrl, snapFor(live), { floors: FLOORS }).some(v => /^S12: .*control character/.test(v))).toBe(true)
  })

  it('S13: a species that is a member of more slashes than SLASHES_PER_SPECIES_MAX', () => {
    const live = fixture()
    const bad = structuredClone(plan(live).asset as SlashSpuhAsset)
    for (let i = 0; i < GEN_SLASHES_PER_SPECIES_MAX; i += 1) bad.slashes.push([`Mallard/Zed ${i} Duck`, 'Mallard', 'Mottled Duck'])
    expect(checkSlashSpuh(bad, snapFor(live), { floors: FLOORS }).some(v => /^S13: "Mallard" is a member of 17 slashes/.test(v))).toBe(true)
  })

  it('S14: the plausibility floors at their shipped values, and the neither ceiling', () => {
    const p = planSlashSpuh(fixture(), snapFor(fixture()), { treatments: {} })
    expectStop(p, /^S14: 3 slashes, under the floor of 900/)
    expect(messages(p)).toMatch(/^S14: 1 spuhs, under the floor of 600/m)
    const live = [...fixture(), ...Array.from({ length: 17 }, (_, i) => ({ speciesCode: `dom${i}`, comName: `Domestic thing ${i} sp. (Domestic type)`, sciName: 'Anser sp.', category: 'domestic' }))]
    expectStop(plan(live), /^S14: 17 neither names, over the ceiling of 16/)
  })

  it('S15: the raw and gzip budgets on the exact JSON text', () => {
    expect(slashSpuhSizeViolations('{}')).toEqual([])
    expect(slashSpuhSizeViolations(' '.repeat(SLASH_SPUH_RAW_MAX_BYTES + 1)).some(v => /^S15: .* raw/.test(v))).toBe(true)
    // Incompressible text under the raw budget but over the gzip budget.
    let x = 0x2545f491
    const noisy = Array.from({ length: 60_000 }, () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return String.fromCharCode(33 + ((x >>> 0) % 90)) }).join('')
    const v = slashSpuhSizeViolations(noisy)
    expect(v.some(m => /^S15: .* gzipped/.test(m))).toBe(true)
    expect(v.some(m => /raw/.test(m))).toBe(false)
    expect(SLASH_SPUH_GZIP_MAX_BYTES).toBeLessThan(SLASH_SPUH_RAW_MAX_BYTES)
  })

  it('deriveSlashSpuh alone leaves a non-resolving part out (the plan is what refuses it)', () => {
    const live = [...fixture(), slash('y00010', 'Greater/Ghost Scaup', 'Aythya marila/fantasma')]
    const asset = deriveSlashSpuh(live, snapFor(live), { version: VERSION, generated: GENERATED, treatments: {} })
    expect(asset.slashes).toContainEqual(['Greater/Ghost Scaup', 'Greater Scaup'])
  })
})

describe('the whole snapshot run (planTaxonomyRun)', () => {
  const live = () => fixture().map(r => ({ ...r, bandingCodes: ['ABCD'], comNameCodes: [] }))
  const NO_FAMILIES = () => ({ violations: [] as [], asset: { v: 3, version: VERSION, orders: [], extinct: [], codes: [] }, json: '{}' })

  it('stops on a slash-and-spuh violation, so nothing is written', () => {
    const run = planTaxonomyRun({
      live: [...live(), slash('y00010', 'Greater/Ghost Scaup', 'Aythya marila/fantasma')],
      committed: null, version: VERSION, generated: GENERATED, minEntries: 1, families: NO_FAMILIES,
      slashSpuh: (l, bundle) => planSlashSpuh(l, bundle, { treatments: {}, floors: FLOORS }),
    })
    expect(run.mode).toBe('stop')
  })

  it('runs the shipped step when unseamed (the CLI\'s path), which refuses this fixture', () => {
    // The shipped treatment table names five codes this fixture lacks (S2),
    // which is enough to show the default step ran and refused.
    const run = planTaxonomyRun({ live: live(), committed: null, version: VERSION, generated: GENERATED, minEntries: 1, families: NO_FAMILIES })
    expect(run.mode).toBe('stop')
    if (run.mode === 'stop') expect(run.messages.join('\n')).toMatch(/^S2: treatment row leastp1 names no slash/m)
  })

  it('carries the record JSON in its write plan when sound', () => {
    const run = planTaxonomyRun({
      live: live(), committed: null, version: VERSION, generated: GENERATED, minEntries: 1, families: NO_FAMILIES,
      slashSpuh: (l, bundle) => planSlashSpuh(l, bundle, { treatments: {}, floors: FLOORS }),
    })
    expect(run.mode === 'stop' ? run.messages : []).toEqual([])
    if (run.mode !== 'stop') {
      expect(JSON.parse(run.slashSpuhJson).slashes).toHaveLength(3)
      expect(run.slashSpuhAsset.version).toBe(VERSION)
    }
  })

  it('stops before the record on the revision check, so a moved taxonomy writes no record', () => {
    const committed = JSON.stringify({ ...snapFor(live()), byCode: { ...snapFor(live()).byCode, mallar3: 'Mallard (old)' } })
    let called = 0
    const run = planTaxonomyRun({
      live: live(), committed, version: VERSION, generated: GENERATED, minEntries: 1, families: NO_FAMILIES,
      slashSpuh: (l, bundle) => { called += 1; return planSlashSpuh(l, bundle, { treatments: {}, floors: FLOORS }) },
    })
    expect(run.mode).toBe('stop')
    expect(called).toBe(0)
  })
})

function cliCode(): string {
  return readFileSync(new URL('../../../scripts/build-ebird-taxonomy.mjs', import.meta.url), 'utf8')
    .split('\n').filter(l => !l.trimStart().startsWith('//')).join('\n')
}

describe('the CLI', () => {
  const cli = cliCode()
  it('never passes the slash-and-spuh test seam to the plan', () => {
    const at = cli.indexOf('planTaxonomyRun(')
    const call = cli.slice(at, cli.indexOf(')', at) + 1)
    expect(call).not.toMatch(/slashSpuh/)
  })
  it('writes the record from the plan, in both modes, after the plan, through the one write', () => {
    expect(cli).toMatch(/writes\.push\(\{ target: SLASH_SPUH_TARGET, json: plan\.slashSpuhJson \}\)/)
    expect(cli).toContain("'frontend/src/assets/ebird-slash-spuh.json'")
    expect(cli.indexOf('SLASH_SPUH_TARGET, json')).toBeGreaterThan(cli.indexOf('planTaxonomyRun('))
    // Not inside the `if (plan.mode === 'all')` block: after its `else` closes.
    expect(cli.indexOf('SLASH_SPUH_TARGET, json')).toBeGreaterThan(cli.indexOf("codes-only: the live taxonomy equals"))
    expect(cli.split('writeFile(').length - 1).toBe(1)
  })
  it('makes exactly one request', () => {
    expect(cli.match(/(?<![A-Za-z])fetch\(/g)).toHaveLength(1)
  })
})

// ── The duplicated name tests and constants, locked to the app ───────────────

describe('the generator\'s copies of app rules equal the app\'s, over every published name', () => {
  const snap = snapshot as unknown as { byCode: Record<string, string>; byCom: Record<string, string>; reportAs: Record<string, string> }
  const names = Object.values(snap.byCode)

  it('the trailing-parenthetical strip equals normalizeSpeciesName', () => {
    expect(names.length).toBeGreaterThan(15_000)
    const differ = names.filter(n => mergedViewName(n) !== normalizeSpeciesName(n))
    expect(differ).toEqual([])
    // Non-vacuity: the strip changes many published names.
    expect(names.filter(n => mergedViewName(n) !== n).length).toBeGreaterThan(1_000)
    // Malformed shapes the two must also agree on.
    for (const n of [' Mallard ', 'Mallard (', 'Mallard )', 'a (b) (c)', 'a (b)) ', '(x)', '']) {
      expect(mergedViewName(n)).toBe(normalizeSpeciesName(n))
    }
  })

  it('the fallback shape equals fallbackKind, on every merged-view name', () => {
    const differ = names.filter(n => fallbackShape(mergedViewName(n)) !== fallbackKind(normalizeSpeciesName(n)))
    expect(differ).toEqual([])
    const kinds = new Set(names.map(n => fallbackShape(mergedViewName(n))))
    expect(kinds).toEqual(new Set(['slash', 'spuh', null]))
  })

  it('the countability verdict equals isNonCountableForm, name by name', () => {
    const counts = countsBySnapshot(snap)
    const differ = Object.entries(snap.byCode).filter(([code, name]) => counts(code) === isNonCountableForm(name))
    expect(differ).toEqual([])
  })

  it('the shared constants agree', () => {
    expect(GEN_SLASHES_PER_SPECIES_MAX).toBe(SLASHES_PER_SPECIES_MAX)
    expect(APP_SLASH_MEMBERS_MAX).toBe(SLASH_MEMBERS_MAX)
    expect(RECORD_NAME_MAX * 2).toBeLessThanOrEqual(RECORDED_NAME_MAX)
  })
})
