/// <reference types="node" />
// Held with the F-Droid description's 1.0.81 copy (sci-name-contrast-docs-tauri,
// held item H-03): every tab has its own heading line, in the default order.
// The 4,000-character limit is fastlaneMetadata.test.ts's.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { DEFAULT_TAB_ORDER, TAB_LABELS } from './tabLayout'

const TEXT = readFileSync(new URL('../../../fastlane/metadata/android/en-US/full_description.txt', import.meta.url), 'utf8')

describe('H-03: the F-Droid description names every tab', () => {
  it('has a heading line for every tab in DEFAULT_TAB_ORDER, in that order', () => {
    const lines = TEXT.split('\n')
    const at = DEFAULT_TAB_ORDER.map(t => lines.indexOf(TAB_LABELS[t]))
    expect(at.every(i => i > -1), DEFAULT_TAB_ORDER.filter((_, i) => at[i] === -1).join(', ')).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    // each heading is followed by its one-line body
    for (const i of at) expect(lines[i + 1].length, lines[i]).toBeGreaterThan(40)
  })
})
