/// <reference types="node" />
// first-run-setup-flow held item "date" (schema section 17): the privacy
// policy's effective date moves whenever any 1.0.84 passage is applied (P1 to
// P4, and P8 with the Android location group). The apply scripts add it with
// any of them. The date set is the day the copy was drafted; if the passages
// are applied on a later day, change the date in both files and this file
// still holds, because it pins agreement and movement, not the day.
// privacyDate1081PublishedClaims.test.ts is the shape.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')

describe('1.0.84: the effective date moved with the text', () => {
  it('both files carry the same date, and it is not the December 1, 2026 date the 1.0.81 changes set', () => {
    const md = /^\*\*Effective date:\*\* (.+)$/m.exec(read('PRIVACY_POLICY.md'))?.[1]?.trim() ?? ''
    const html = /<p class="pp-date"><strong>Effective date:<\/strong>\s*([^<]+)<\/p>/.exec(read('website/privacy.html'))?.[1]?.trim() ?? ''
    expect(md).toMatch(/^[A-Z][a-z]+ \d{1,2}, \d{4}$/)
    expect(html).toBe(md)
    expect(md).not.toBe('December 1, 2026')
  })
})
