/// <reference types="node" />
// Held with website/index.html's 1.0.81 copy (sci-name-contrast-docs-tauri,
// held items H-01, H-07 and H-08): the Targets row the website lacked since
// 1.0.39, the Updating line, and F-Droid in the footer. It arrives in the same
// patch as the copy, so it is red only if the copy it holds is changed.
//
// Each row reads its own passage, asserts it exists before checking it, and
// builds names from TAB_LABELS and DEFAULT_TAB_ORDER rather than re-spelling
// them (.claude/rules/docs-and-website.md).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { DEFAULT_TAB_ORDER, TAB_LABELS } from './tabLayout'

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')
const SITE = read('website/index.html')
const README = read('README.md')
const collapse = (t: string) => t.replace(/\s+/g, ' ').trim()
const LABEL = TAB_LABELS.targets

function row(label: string): { at: number; html: string } {
  const h = SITE.indexOf(`<h3>${label}</h3>`)
  expect(h, `the website has an <h3>${label}</h3> row`).toBeGreaterThan(-1)
  const start = SITE.lastIndexOf('<article', h)
  return { at: start, html: SITE.slice(start, SITE.indexOf('</article>', h)) }
}

describe('H-01: the Targets row', () => {
  it('sits between the tabs DEFAULT_TAB_ORDER puts either side of it', () => {
    const at = DEFAULT_TAB_ORDER.indexOf('targets')
    expect(row(LABEL).at).toBeGreaterThan(row(TAB_LABELS[DEFAULT_TAB_ORDER[at - 1]]).at)
    expect(row(LABEL).at).toBeLessThan(row(TAB_LABELS[DEFAULT_TAB_ORDER[at + 1]]).at)
  })
  it('says what the README\'s Targets section says, word for word', () => {
    const { html } = row(LABEL)
    const p = html.indexOf('<p>')
    expect(p, 'the row opens its body as a bare <p>').toBeGreaterThan(-1)
    const site = collapse(html.slice(p + 3, html.indexOf('</p>', p)))
    const head = `\n### ${LABEL}\n`
    const i = README.indexOf(head)
    expect(i).toBeGreaterThan(-1)
    const rest = README.slice(i + head.length)
    const readme = collapse(rest.slice(0, rest.search(/\n#{2,3} /)))
    expect(site).toBe(readme)
  })
  it('carries its own figure with a named image, captured as targets.webp', () => {
    const { html } = row(LABEL)
    expect(html).toContain('src="assets/shots/targets.webp"')
    const alt = /\salt="([^"]+)"/.exec(html)?.[1] ?? ''
    expect(alt.length).toBeGreaterThan(40)
    expect(alt).not.toContain('—')
  })
  it('every tab in DEFAULT_TAB_ORDER now has a row, in that order', () => {
    const at = DEFAULT_TAB_ORDER.map(t => SITE.indexOf(`<h3>${TAB_LABELS[t]}</h3>`))
    expect(at.every(i => i > -1), 'every tab has a row').toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
  })
})

describe('H-07 and H-08: how each platform updates, and F-Droid beside the App Store', () => {
  it('the Updating line names the App Store and F-Droid, as the README does', () => {
    const line = SITE.split('\n').find(l => l.includes('<p class="req-note">Updating:')) ?? ''
    expect(line, 'the Updating line').not.toBe('')
    expect(line).toContain('href="https://apps.apple.com/app/id6787719977"')
    expect(line).toContain('href="https://f-droid.org/packages/com.dtgibson.snowraven/"')
    expect(README).toMatch(/\*\*Updating\*\*: [^\n]*App Store[^\n]*F-Droid/)
  })
  it('the footer links F-Droid next to the App Store', () => {
    const footer = SITE.slice(SITE.indexOf('<nav class="footer-links"'), SITE.indexOf('</nav>', SITE.indexOf('<nav class="footer-links"')))
    expect(footer.indexOf('f-droid.org/packages/com.dtgibson.snowraven/')).toBeGreaterThan(footer.indexOf('apps.apple.com'))
  })
  it('the hero and the platform list say Mac, the house word', () => {
    expect(SITE).toContain('<p class="hero-meta">Mac · Windows · iPhone · iPad · Android · Raspberry Pi</p>')
    expect(SITE).not.toMatch(/<span>macOS: /)
  })
})
