/// <reference types="node" />
// Held with the 1.0.81 privacy copy (sci-name-contrast-docs-tauri, held item
// H-04), PRIVACY_POLICY.md and website/privacy.html in one patch. H-05, a
// sentence naming the storage host eBird's site icon redirects to, was declined
// at the copy review (decisions.md, D-16): the policy describes what the app
// does, and a provider's own handling of a request is that provider's to
// describe. So this file holds no row requiring every img-src host to be named.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')

describe('H-04: the effective date moved with the text', () => {
  it('both files carry the same date, and it is not the October 5 date the 1.0.62, 1.0.66 and 1.0.69 changes left behind', () => {
    const md = /^\*\*Effective date:\*\* (.+)$/m.exec(read('PRIVACY_POLICY.md'))?.[1]?.trim() ?? ''
    const html = /<p class="pp-date"><strong>Effective date:<\/strong>\s*([^<]+)<\/p>/.exec(read('website/privacy.html'))?.[1]?.trim() ?? ''
    expect(md).not.toBe('')
    expect(html).toBe(md)
    expect(md).not.toBe('October 5, 2026')
  })
})
