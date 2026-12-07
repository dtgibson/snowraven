/// <reference types="node" />
// first-run-setup-flow held P2 (schema section 17), the 1.0.84 privacy copy.
// "Your Location", the iPhone and iPad paragraph: setup's location step joins the examples
// of the first request, because on a fresh install it can be the first. The
// older row in statementsPublishedClaims.test.ts is updated in the same item.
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

const OPENER = 'On iPhone and iPad, the first time SnowRaven asks for your location'

describe('P2 (1.0.84): the iPhone and iPad prompt can first come from setup', () => {
  it('the examples name setup\'s location step, word for word the same in both files', () => {
    const p = paragraph(OPENER)
    expect(p.md).toContain('(for example when you tap "Use my location", use the "Current" lookup, press "Plan" with no place chosen, or say yes to location in setup) iOS shows the system location permission prompt')
    expect(p.html).toBe(p.md)
  })

  it('is true of the build: the iPhone and iPad request is the plugin\'s permission request, and setup has the step', () => {
    expect(stripComments(readSource('lib/location.ts'), false)).toContain("geo.requestPermissions(['location'])")
    expect(stripComments(readSource('lib/setup/setupSteps.ts'), false)).toMatch(/\{\s*id: 'location', applies: showSetupLocationStep\b/)
  })
})
