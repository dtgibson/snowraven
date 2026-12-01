/// <reference types="node" />
// Held with appstore/LISTING.md's 1.0.81 description (sci-name-contrast-docs-
// tauri, held items H-02 and H-10): every tab has its bullet, in the default
// order, and the closing line names every platform the app ships on.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { DEFAULT_TAB_ORDER, TAB_LABELS } from './tabLayout'

const LISTING = readFileSync(new URL('../../../appstore/LISTING.md', import.meta.url), 'utf8')
const head = /\n## Description \(([\d,]+) \/ 4,000\)\n/.exec(LISTING)
const from = head ? LISTING.indexOf('```\n', head.index) + 4 : -1
const BLOCK = from > 3 ? LISTING.slice(from, LISTING.indexOf('\n```', from)) : ''

describe('H-02: the App Store description', () => {
  it('is found, and its recorded length is its length, within Apple\'s 4,000', () => {
    expect(BLOCK.length).toBeGreaterThan(1000)
    expect(Number(head![1].replace(/,/g, ''))).toBe(BLOCK.length)
    expect(BLOCK.length).toBeLessThanOrEqual(4000)
  })
  it('has a bullet for every tab in DEFAULT_TAB_ORDER, in that order', () => {
    const at = DEFAULT_TAB_ORDER.map(t => BLOCK.indexOf(`\n• ${TAB_LABELS[t]}: `))
    expect(at.every(i => i > -1), DEFAULT_TAB_ORDER.filter((_, i) => at[i] === -1).join(', ')).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
  })
  it('the closing line names Android beside Mac and Windows', () => {
    expect(BLOCK).toContain('Also available free for Mac, Windows, and Android, and self-hosted on a Raspberry Pi')
  })
  it('the Species Detail bullet names splits, lumps, and renames, as the README does (H-10)', () => {
    expect(BLOCK).toContain('and any splits, lumps, or renames along the way')
  })
})
