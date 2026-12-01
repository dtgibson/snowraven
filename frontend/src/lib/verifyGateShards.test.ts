/// <reference types="node" />
// THE REAL-ENGINE GATE RUNS IN SHARDS ON GITHUB, AND NOTHING FALLS BETWEEN THEM
// (family-tree-unseen-branches D-109).
//
// pipeline.yml runs website/tools/verify/run.mjs once per shard, side by side,
// where it used to run every harness one after another in one step. A split
// can lose work in ways one step could not: a harness in no shard, a harness
// in two, a part of a split harness nobody runs, a matrix entry the runner
// does not know, a job bound that outlives the budgets it was derived from.
// Each row here holds one of those, and reads the runner's OWN answer
// (`run.mjs --plan`, which prints the shards and runs nothing) rather than a
// second reading of its source.
//
// What these rows cannot see, stated here so nobody reads them as more:
// that GitHub starts one job per matrix entry is GitHub's to show, on the
// first run after this lands; and a split harness's engines and legs are read
// from its source by pattern, so a harness that selects its work some other
// way cannot be split until this file learns to read it (the row then fails
// rather than passing).
import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { REPO, readRepo } from '../test/androidProject'

const VERIFY = resolve(REPO, 'website/tools/verify')
// Starting a node process is quick, but a loaded runner can hold one back
// past vitest's 5 s default, so the rows that start one say how long they wait.
const SPAWN_MS = 60_000

type Unit = { harness: string; args: string[]; budgetS: number }
type Plan = { harnesses: string[]; shards: Array<{ name: string; units: Unit[] }>; problems: string[] }

/** Run the runner in `dir` and hand back what it printed and how it ended. */
function runner(dir: string, args: string[], env: Record<string, string | undefined> = {}) {
  const base: Record<string, string | undefined> = { ...process.env, ...env }
  // The plan's budgets are the declared ones, never a developer's override,
  // and a temp copy must not find Playwright through a search path.
  delete base.SR_VERIFY_TIMEOUT_MS
  delete base.NODE_PATH
  for (const k of Object.keys(env)) if (env[k] === undefined) delete base[k]
  const r = spawnSync(process.execPath, [join(dir, 'run.mjs'), ...args], { encoding: 'utf8', env: base, timeout: SPAWN_MS })
  return { status: r.status, out: `${r.stdout}${r.stderr}` }
}
function planOf(dir: string): { status: number | null; plan: Plan } {
  const r = runner(dir, ['--plan'])
  return { status: r.status, plan: JSON.parse(r.out) as Plan }
}

/** The harness files as the directory holds them: regular files named verify-*.mjs. */
const onDisk = readdirSync(VERIFY, { withFileTypes: true })
  .filter(d => d.isFile() && d.name.startsWith('verify-') && d.name.endsWith('.mjs'))
  .map(d => d.name)
  .sort()

/**
 * A copy of the runner in a scratch directory, with an empty stand-in for each
 * named harness. `--plan` and the refusals below read names and never run a
 * harness, and the copy cannot resolve Playwright, which is what the
 * missing-dependency rows need.
 */
function scratchGate(harnessNames: string[]) {
  const dir = mkdtempSync(join(tmpdir(), 'sr-gate-'))
  for (const f of ['run.mjs', 'playwright.mjs']) copyFileSync(join(VERIFY, f), join(dir, f))
  for (const h of harnessNames) writeFileSync(join(dir, h), '')
  return { dir, remove: () => rmSync(dir, { recursive: true, force: true }) }
}

// -- What a split harness can be asked for, read from its own source ----------

type Universe = { engines: string[]; legs: number[] }
function universeOf(source: string): Universe | null {
  const engines = /const ENGINES = \[((?:\['[a-z]+', [a-z]+\](?:, )?)+)\]/.exec(source)
  const legs = /\?\? '--legs=([0-9]+(?:,[0-9]+)*)'\)/.exec(source)
  if (!engines || !legs) return null
  return {
    engines: [...engines[1]!.matchAll(/\['([a-z]+)'/g)].map(m => m[1]!),
    legs: legs[1]!.split(',').map(Number),
  }
}

/**
 * What is wrong with where the harnesses run: nothing when every harness is in
 * exactly one shard whole, or in parts whose engines and legs cover what the
 * harness can be asked for exactly once.
 */
function coverProblems(plan: Plan, universe: (harness: string) => Universe | null): string[] {
  const problems: string[] = []
  for (const h of plan.harnesses) {
    const uses = plan.shards.flatMap(s => s.units.filter(u => u.harness === h).map(u => ({ shard: s.name, args: u.args })))
    const where = uses.map(u => u.shard).join(', ')
    if (uses.length === 0) { problems.push(`${h} runs in no shard`); continue }
    const wholeUses = uses.filter(u => u.args.length === 0)
    if (wholeUses.length === uses.length) {
      if (uses.length > 1) problems.push(`${h} runs whole in ${uses.length} shards (${where})`)
      continue
    }
    if (wholeUses.length) { problems.push(`${h} runs both whole and in parts (${where})`); continue }
    const u = universe(h)
    if (!u) { problems.push(`${h} is split, and its engines and legs could not be read from its source`); continue }
    const seen = new Map<string, number>()
    for (const use of uses) {
      const strange = use.args.filter(a => !/^--engine=[a-z]+$/.test(a) && !/^--legs=[0-9]+(,[0-9]+)*$/.test(a))
      if (strange.length) problems.push(`${h} in ${use.shard} takes ${strange.join(' ')}, which this guard cannot account for`)
      const engineArg = use.args.find(a => a.startsWith('--engine='))?.slice(9)
      const legsArg = use.args.find(a => a.startsWith('--legs='))?.slice(7)
      const engines = engineArg === undefined ? u.engines : [engineArg]
      const legs = legsArg === undefined ? u.legs : legsArg.split(',').map(Number)
      for (const e of engines) for (const l of legs) seen.set(`${e} leg ${l}`, (seen.get(`${e} leg ${l}`) ?? 0) + 1)
    }
    const all = u.engines.flatMap(e => u.legs.map(l => `${e} leg ${l}`))
    for (const cell of all) {
      const n = seen.get(cell) ?? 0
      if (n === 0) problems.push(`${h}: ${cell} runs in no shard`)
      if (n > 1) problems.push(`${h}: ${cell} runs in ${n} shards`)
    }
    for (const cell of seen.keys()) if (!all.includes(cell)) problems.push(`${h}: a shard asks for ${cell}, which the harness does not have`)
  }
  return problems
}
const realUniverse = (h: string) => universeOf(readRepo(`website/tools/verify/${h}`))

// -- pipeline.yml's real-engine job, comments aside ----------------------------

const SETUP_ALLOWANCE_S = 600
/** The job bound a shard's budgets give: budgets plus the allowance, in minutes, up to a multiple of five. */
const boundFor = (units: Unit[]) => Math.ceil((units.reduce((a, u) => a + u.budgetS, 0) + SETUP_ALLOWANCE_S) / 300) * 5

function workflow() {
  const lines = readRepo('.github/workflows/pipeline.yml').split('\n').filter(l => !/^\s*#/.test(l))
  const text = lines.join('\n')
  const start = lines.findIndex(l => l === '  real-engines:')
  const after = lines.findIndex((l, i) => i > start && /^ {2}[\w-]+:\s*$/.test(l))
  const job = start < 0 ? '' : lines.slice(start, after < 0 ? undefined : after).join('\n')
  const entries = [...job.matchAll(/^ {10}- shard: (\S+)\n {12}timeout: (\d+)$/gm)].map(m => ({ shard: m[1]!, timeout: Number(m[2]) }))
  return { text, job, entries }
}

describe('the real-engine gate in shards (family-tree-unseen-branches D-109)', () => {
  it('the plan is read from the directory: every harness file is in it, and the runner accepts its own shards', () => {
    const { status, plan } = planOf(VERIFY)
    expect(plan.problems).toEqual([])
    expect(status).toBe(0)
    expect(onDisk.length, 'no harness on disk, so every row below would check nothing').toBeGreaterThan(0)
    expect([...plan.harnesses].sort()).toEqual(onDisk)
  }, SPAWN_MS)

  it('every harness runs in exactly one shard, whole, or in parts that cover its engines and legs exactly once', () => {
    const { plan } = planOf(VERIFY)
    expect(coverProblems(plan, realUniverse)).toEqual([])
    // Each unit is a harness the directory holds: a shard cannot run a name from nowhere.
    for (const s of plan.shards) for (const u of s.units) expect(onDisk, `${s.name} runs ${u.harness}`).toContain(u.harness)
    // A split harness's universe was really read (two engines, and more than one leg).
    for (const h of new Set(plan.shards.flatMap(s => s.units.filter(u => u.args.length).map(u => u.harness)))) {
      const u = realUniverse(h)
      expect(u?.engines, h).toEqual(['chromium', 'webkit'])
      expect(u?.legs.length, h).toBeGreaterThan(1)
      expect(u?.legs, h).toEqual(u?.legs.map((_, i) => i + 1))
    }
  }, SPAWN_MS)

  it('the cover check refuses the ways a split can lose or repeat work, and admits a sound one', () => {
    const u: Universe = { engines: ['chromium', 'webkit'], legs: [1, 2, 3] }
    const uni = (h: string) => (h === 'verify-a.mjs' ? u : null)
    const unit = (harness: string, ...args: string[]): Unit => ({ harness, args, budgetS: 1 })
    const plan = (...shards: Unit[][]): Plan => ({ harnesses: ['verify-a.mjs', 'verify-b.mjs'], shards: shards.map((units, i) => ({ name: `s${i}`, units })), problems: [] })
    const b = unit('verify-b.mjs')
    const sound = plan([unit('verify-a.mjs', '--engine=chromium')], [unit('verify-a.mjs', '--engine=webkit', '--legs=1,2')], [unit('verify-a.mjs', '--engine=webkit', '--legs=3'), b])
    expect(coverProblems(sound, uni)).toEqual([])
    expect(coverProblems(plan([unit('verify-a.mjs')], [b]), uni)).toEqual([])
    const refused: Array<[string, Plan, RegExp]> = [
      ['a harness in no shard', plan([unit('verify-a.mjs')]), /verify-b\.mjs runs in no shard/],
      ['a harness whole in two shards', plan([unit('verify-a.mjs'), b], [b]), /verify-b\.mjs runs whole in 2 shards/],
      ['whole and in parts', plan([unit('verify-a.mjs')], [unit('verify-a.mjs', '--engine=webkit'), b]), /both whole and in parts/],
      ['an engine nobody runs', plan([unit('verify-a.mjs', '--engine=chromium'), b]), /webkit leg 1 runs in no shard/],
      ['a leg nobody runs', plan([unit('verify-a.mjs', '--engine=chromium')], [unit('verify-a.mjs', '--engine=webkit', '--legs=1,2'), b]), /webkit leg 3 runs in no shard/],
      ['a leg run twice', plan([unit('verify-a.mjs', '--engine=chromium')], [unit('verify-a.mjs', '--engine=webkit', '--legs=1,2,3')], [unit('verify-a.mjs', '--engine=webkit', '--legs=3'), b]), /webkit leg 3 runs in 2 shards/],
      ['a leg the harness lacks', plan([unit('verify-a.mjs', '--engine=chromium')], [unit('verify-a.mjs', '--engine=webkit', '--legs=1,2,3,4'), b]), /asks for webkit leg 4/],
      ['an argument it cannot read', plan([unit('verify-a.mjs', '--engine=chromium')], [unit('verify-a.mjs', '--engine=webkit', '--only=x'), b]), /cannot account for/],
      ['a split of a harness it cannot read', plan([unit('verify-a.mjs')], [unit('verify-b.mjs', '--engine=webkit')]), /could not be read from its source/],
    ]
    for (const [label, p, why] of refused) expect(coverProblems(p, uni).join('; '), label).toMatch(why)
    // The reader itself: the two shapes it takes from a harness, and nothing from a file without them.
    expect(universeOf("const ENGINES = [['chromium', chromium], ['webkit', webkit]].filter(x)\nconst L = (find() ?? '--legs=1,2,3').slice(7)")).toEqual(u)
    expect(universeOf('const ENGINES = engines()')).toBeNull()
  })

  it('a harness added later that nobody lists runs in the rest shard, once', () => {
    const added = 'verify-zz-added-later.mjs'
    expect(onDisk).not.toContain(added)
    const gate = scratchGate([...onDisk, added])
    try {
      const { status, plan } = planOf(gate.dir)
      expect(plan.problems).toEqual([])
      expect(status).toBe(0)
      expect(plan.harnesses).toContain(added)
      const holders = plan.shards.filter(s => s.units.some(u => u.harness === added))
      expect(holders.map(s => s.name)).toEqual(['rest'])
      expect(holders[0]!.units.filter(u => u.harness === added)).toHaveLength(1)
      // The stand-ins hold no source to read a split's engines and legs from, so the real files answer.
      expect(coverProblems(plan, h => (h === added ? null : realUniverse(h)))).toEqual([])
    } finally { gate.remove() }
  }, SPAWN_MS)

  it('the runner refuses a shard list that names a harness that is gone', () => {
    // Every harness but one the shards name: the plan must say so, and exit 1.
    const { plan } = planOf(VERIFY)
    const named = plan.shards.filter(s => s.name !== 'rest').flatMap(s => s.units.map(u => u.harness))
    expect(named.length).toBeGreaterThan(0)
    const gone = named[named.length - 1]!
    const gate = scratchGate(onDisk.filter(h => h !== gone))
    try {
      const r = planOf(gate.dir)
      expect(r.status).toBe(1)
      expect(r.plan.problems.join('; ')).toContain(`${gone}, which is not here`)
    } finally { gate.remove() }
  }, SPAWN_MS)

  it('pipeline.yml runs exactly the shards the runner declares, once each, and no gate outside them', () => {
    const { plan } = planOf(VERIFY)
    const { text, job, entries } = workflow()
    expect(job, 'pipeline.yml has no real-engines job').not.toBe('')
    // Every matrix entry the job holds is one the matcher read.
    expect(entries.length).toBe(job.split('\n').filter(l => /\bshard:/.test(l)).length)
    expect(entries.map(e => e.shard).sort()).toEqual(plan.shards.map(s => s.name).sort())
    expect(new Set(entries.map(e => e.shard)).size).toBe(entries.length)
    expect(job).toMatch(/^ {6}fail-fast: false$/m)
    expect(job).toMatch(/^ {4}timeout-minutes: \$\{\{ matrix\.timeout \}\}$/m)
    // One gate command in the whole workflow, and it is the sharded one, in this job.
    const gateLines = text.split('\n').filter(l => /npm run verify|verify\/run\.mjs/.test(l)).map(l => l.trim())
    expect(gateLines).toEqual(['run: npm run verify -- --shard=${{ matrix.shard }} ../../frontend/dist'])
    expect(job).toContain(gateLines[0]!)
  }, SPAWN_MS)

  it("each shard job's bound is its units' budgets plus the setup allowance, in minutes, up to a multiple of five", () => {
    const { plan } = planOf(VERIFY)
    const { entries } = workflow()
    expect(entries.length).toBeGreaterThan(0)
    for (const s of plan.shards) {
      for (const u of s.units) expect(u.budgetS, `${s.name} ${u.harness}`).toBeGreaterThan(0)
      expect(entries.find(e => e.shard === s.name)?.timeout, `${s.name}: ${s.units.map(u => u.budgetS).join(' + ')} s of budgets`).toBe(boundFor(s.units))
    }
    // The rule itself, on figures worked by hand: 2,280 s and 3,000 s of budgets.
    expect(boundFor([{ harness: 'x', args: [], budgetS: 1800 }, { harness: 'y', args: [], budgetS: 480 }])).toBe(50)
    expect(boundFor([{ harness: 'x', args: [], budgetS: 3000 }])).toBe(60)
    expect(boundFor([{ harness: 'x', args: [], budgetS: 3001 }])).toBe(65)
  }, SPAWN_MS)

  it('a missing dependency is a failure under CI and a loud skip without it, in a shard as in the whole gate', () => {
    const gate = scratchGate(onDisk)
    try {
      for (const args of [['--shard=rest'], []]) {
        const ci = runner(gate.dir, args, { CI: 'true' })
        expect(ci.status, `CI ${args.join(' ')}`).toBe(1)
        expect(ci.out).toContain('VERIFICATION GATE FAILED: the real-engine harnesses could not run.')
        const local = runner(gate.dir, args, { CI: undefined })
        expect(local.status, `no CI ${args.join(' ')}`).toBe(0)
        expect(local.out).toContain('VERIFICATION GATE SKIPPED -- NOTHING WAS MEASURED.')
      }
    } finally { gate.remove() }
  }, SPAWN_MS)

  it('a shard nobody declared and an argument the runner does not take are failures everywhere, never a skip', () => {
    const gate = scratchGate(onDisk)
    try {
      for (const CI of ['true', undefined]) {
        const unknownShard = runner(gate.dir, ['--shard=no-such-shard'], { CI })
        expect(unknownShard.status).toBe(1)
        expect(unknownShard.out).toContain('no shard is named "no-such-shard"')
        const misspelt = runner(gate.dir, ['--shards=rest'], { CI })
        expect(misspelt.status).toBe(1)
        expect(misspelt.out).toContain('an argument this runner does not take')
      }
    } finally { gate.remove() }
  }, SPAWN_MS)
})
