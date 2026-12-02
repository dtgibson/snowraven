/// <reference types="node" />
// THE SLOW-FRAME REHEARSAL'S SWITCH READS DIGITS ONLY (security review I-5 of
// the always-readable build).
//
// website/tools/verify/slowFrames.mjs reads SR_VERIFY_SLOW_MS once, when it is
// imported, and every real-engine harness imports it. Parsed with `Number()`,
// a value of spaces read as 0, so a rehearsal asked for with a mistyped value
// ran at full speed and said nothing. These rows start a node process per
// value and read what the module itself decided, never a second copy of its
// parser: the accepted set by the delay it exports, the refused set by the
// process ending in an error that names the variable.
//
// What they cannot see: that a harness prints its banner and proves the delay
// in a page; each harness's own `slowCheck` does that when it runs.
import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { REPO } from '../test/androidProject'

const MODULE = pathToFileURL(resolve(REPO, 'website/tools/verify/slowFrames.mjs')).href
// Starting a node process is quick, but a loaded runner can hold one back
// past vitest's 5 s default, so each row says how long it waits.
const SPAWN_MS = 60_000

function readVar(name: 'SR_VERIFY_SLOW_MS' | 'SR_VERIFY_CPU_THROTTLE', exported: 'SLOW_MS' | 'CPU_RATE', value: string | undefined) {
  const env: Record<string, string | undefined> = { ...process.env }
  delete env.SR_VERIFY_SLOW_MS
  delete env.SR_VERIFY_CPU_THROTTLE
  if (value !== undefined) env[name] = value
  const r = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', `const m = await import(${JSON.stringify(MODULE)}); process.stdout.write('${exported === 'SLOW_MS' ? 'delay' : 'rate'}=' + String(m.${exported}))`],
    { encoding: 'utf8', env, timeout: SPAWN_MS },
  )
  return { status: r.status, out: r.stdout, err: r.stderr }
}
const read = (value: string | undefined) => readVar('SR_VERIFY_SLOW_MS', 'SLOW_MS', value)

/** Off, and every whole number in range written in digits. */
const ACCEPTED: Array<[string | undefined, number]> = [
  [undefined, 0],
  ['', 0],
  ['0', 0],
  ['1', 1],
  ['300', 300],
  ['0300', 300],
  ['5000', 5000],
]

/** Everything else, the forms `Number()` took for a number among them. */
const REFUSED: string[] = [
  ' ',
  '   ',
  '\t',
  ' 300',
  '300 ',
  '300\n',
  '3e2',
  '0x10',
  '1.0',
  '300.5',
  '-1',
  '+5',
  '5001',
  '99999',
  'on',
  'true',
  'NaN',
  'Infinity',
  '\u0663\u0660\u0660',
]

describe('SR_VERIFY_SLOW_MS is read as digits only, from 0 to 5000', () => {
  it.each(ACCEPTED)('accepts %j as a delay of %i ms', (value, want) => {
    const r = read(value)
    expect(r.err).toBe('')
    expect(r.status).toBe(0)
    expect(r.out).toBe(`delay=${want}`)
  }, SPAWN_MS)

  it.each(REFUSED)('refuses %j and says which variable', value => {
    const r = read(value)
    expect(r.status).not.toBe(0)
    expect(r.out).toBe('')
    expect(r.err).toContain('SR_VERIFY_SLOW_MS must be a whole number of milliseconds from 0 to 5000')
    // The message quotes what it read, so a value of spaces is visible in it.
    expect(r.err).toContain(JSON.stringify(value))
  }, SPAWN_MS)

  it('holds a value of spaces among the refused, the one that used to read as off', () => {
    expect(REFUSED.filter(v => v.trim() === '').length).toBeGreaterThanOrEqual(3)
    expect(ACCEPTED.map(([v]) => v)).not.toContain(' ')
  })
})

// The second switch (Chromium's main thread slowed by a whole factor) is read
// the same way: digits only, and nothing else runs a harness at full speed
// under a name that says it was slowed.
describe('SR_VERIFY_CPU_THROTTLE is read as digits only, from 0 to 20, and 0 or 1 is off', () => {
  const ON: Array<[string | undefined, number]> = [[undefined, 1], ['', 1], ['0', 1], ['1', 1], ['2', 2], ['6', 6], ['06', 6], ['20', 20]]
  const NO = [' ', ' 4', '4 ', '4\n', '2.5', '4x', '0x4', '1e1', '-1', '+4', '21', '100', 'on', 'NaN']
  it.each(ON)('accepts %j as a factor of %i', (value, want) => {
    const r = readVar('SR_VERIFY_CPU_THROTTLE', 'CPU_RATE', value)
    expect(r.err).toBe('')
    expect(r.status).toBe(0)
    expect(r.out).toBe(`rate=${want}`)
  }, SPAWN_MS)
  it.each(NO)('refuses %j and says which variable', value => {
    const r = readVar('SR_VERIFY_CPU_THROTTLE', 'CPU_RATE', value)
    expect(r.status).not.toBe(0)
    expect(r.out).toBe('')
    expect(r.err).toContain('SR_VERIFY_CPU_THROTTLE must be a whole number from 0 to 20')
    expect(r.err).toContain(JSON.stringify(value))
  }, SPAWN_MS)
  it('the two switches are read apart: one set does not set the other', () => {
    expect(readVar('SR_VERIFY_CPU_THROTTLE', 'SLOW_MS', '6').out).toBe('delay=0')
    expect(readVar('SR_VERIFY_SLOW_MS', 'CPU_RATE', '300').out).toBe('rate=1')
  }, SPAWN_MS)
})
