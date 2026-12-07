// The real-engine harnesses find the setup flow by its accessible name through
// website/tools/verify/dismissWelcome.mjs, which runs in Node outside the
// module graph and so carries its own copy of the string. This row holds the
// two equal, so renaming the dialog cannot leave every harness waiting for a
// dialog that never appears and reading "not a cold start".

import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { SETUP_DIALOG_NAME } from './setupShellCopy'

const HELPER = resolve(import.meta.dirname, '../../../../website/tools/verify/dismissWelcome.mjs')

describe('the harness helper names the dialog as the app does', () => {
  it('SETUP_DIALOG_NAME in dismissWelcome.mjs equals the shell copy', () => {
    const src = readFileSync(HELPER, 'utf8')
    const m = src.match(/^export const SETUP_DIALOG_NAME = '([^']+)'$/m)
    expect(m, 'dismissWelcome.mjs exports no SETUP_DIALOG_NAME').not.toBeNull()
    expect(m![1]).toBe(SETUP_DIALOG_NAME)
  })

  it('no harness names the dialog by a literal of its own', () => {
    const src = readFileSync(HELPER, 'utf8')
    expect(src).toMatch(/getByRole\('dialog', \{ name: SETUP_DIALOG_NAME \}\)/)
    // The retired Welcome name is gone from the helper and every check.
    const dir = dirname(HELPER)
    const files = readdirSync(dir).filter(f => f.endsWith('.mjs'))
    expect(files.length).toBeGreaterThan(5)
    for (const f of files) expect(readFileSync(join(dir, f), 'utf8'), f).not.toContain('Welcome to SnowRaven')
  })
})
