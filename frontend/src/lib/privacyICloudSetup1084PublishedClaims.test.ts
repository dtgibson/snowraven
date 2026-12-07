/// <reference types="node" />
// first-run-setup-flow held P4 (schema section 17), the 1.0.84 privacy copy.
// "iCloud Sync": the setup flow can turn it on in its last step before closing,
// so "off until you turn it on in Settings" gains "or in setup".
// Held as its own item with this file, applied only on the user's yes, together
// with the policy's date line (held item "date"). The text is a literal here,
// never read from the held files: a row that imports the text it checks proves
// delivery, never content. Names release 1.0.84, never "the current version".
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { readSource, stripComments } from '../test/sourceScan'

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')
const policy = read('PRIVACY_POLICY.md')
const page = read('website/privacy.html')

/** Plain text of an HTML fragment: tags dropped, the page's entities decoded, whitespace collapsed. */
function plain(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/&rarr;/g, '\u2192').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
}

/** The one paragraph opening with `opener` in each file, as plain text; throws unless each file has exactly one. */
function paragraph(opener: string, md = policy, html = page): { md: string; html: string } {
  const m = md.split('\n').filter(l => l.startsWith(opener))
  const h = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(x => plain(x[1]!)).filter(t => t.startsWith(opener))
  if (m.length !== 1 || h.length !== 1) {
    throw new Error(`"${opener}": ${m.length} paragraph(s) in PRIVACY_POLICY.md, ${h.length} in website/privacy.html`)
  }
  return { md: m[0]!.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim(), html: h[0]! }
}

const OPENER = 'On the Mac, iPhone, and iPad apps, SnowRaven can keep your data files'

describe('P4 (1.0.84): iCloud Sync is off until turned on in Settings or in setup', () => {
  it('says so, word for word the same in both files', () => {
    const p = paragraph(OPENER)
    expect(p.md).toContain('This is off until you turn it on in Settings or in setup, and it is a different thing from the iOS device backup')
    expect(p.html).toBe(p.md)
  })

  it('is true of the build: setup has an iCloud Sync step behind the same gate as Settings\' section', () => {
    expect(stripComments(readSource('lib/setup/setupSteps.ts'), false)).toMatch(/\{\s*id: 'icloud', applies: showICloudSync\b/)
  })
})
