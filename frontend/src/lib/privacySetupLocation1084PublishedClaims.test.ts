/// <reference types="node" />
// first-run-setup-flow held P1 (schema section 17), the 1.0.84 privacy copy.
// "Your Location", first paragraph: setup can ask for location too, and what a yes there does.
// The sentence names the Android app, so it is applied in the Android location
// flip commit or after it, never before (schema 23.3), and the apply script
// refuses it on a tree where branch A is not in force.
// Held as its own item with this file, applied only on the user's yes, together
// with the policy's date line (held item "date"). The text is a literal here,
// never read from the held files: a row that imports the text it checks proves
// delivery, never content. Names release 1.0.84, never "the current version".
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { ANDROID_LOCATION_BRANCH } from './androidLocation'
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

const OPENER = 'When you use a location control'
const SENTENCE = 'Setup, which opens when you first start SnowRaven and can be run again from Settings, can ask as well: saying yes to its location step asks for the permission only, and on the Mac, Windows, and Android apps and in a browser it makes the same request as those controls, so your device finds your position once, and SnowRaven does not save, show, or send it.'

describe('P1 (1.0.84): the location paragraph says setup can ask, and what its yes does', () => {
  it('the paragraph holds the sentence, word for word the same in both files', () => {
    const p = paragraph(OPENER)
    expect(p.md).toContain(` with your permission. ${SENTENCE} Pressing the Weather tab's`)
    expect(p.html).toBe(p.md)
  })

  it('is true of the build: the Android app asks (branch A), and setup has a location step behind the same gate as the controls', () => {
    expect(ANDROID_LOCATION_BRANCH).toBe('A')
    const steps = stripComments(readSource('lib/setup/setupSteps.ts'), false)
    expect(steps).toMatch(/\{\s*id: 'location', applies: showSetupLocationStep\b/)
  })

  it('is true of the build: the step asks through requestLocationPermission, which keeps no position', () => {
    expect(stripComments(readSource('lib/location.ts'), false)).toContain('export async function requestLocationPermission(): Promise<LocationPermissionOutcome>')
    const step = stripComments(readSource('components/setup/steps/LocationStep.tsx'))
    expect(step).toContain('requestLocationPermission')
    expect(step).not.toContain('getCurrentLocation')
  })

  it('the reader can fail: a paragraph missing from one file is refused', () => {
    expect(() => paragraph(OPENER, policy, '<p>Something else.</p>')).toThrow()
  })
})
