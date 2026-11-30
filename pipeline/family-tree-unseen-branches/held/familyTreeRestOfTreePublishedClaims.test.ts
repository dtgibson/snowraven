// The Show the rest of the tree sentence on README.md and website/index.html
// (family-tree-unseen-branches FR-40; held copy item 1, approved for 1.0.79).
//
// WHY A SEPARATE FILE. Published copy waits for the user's yes, and a held
// patch's guard rows live in a file the run does not otherwise edit
// (`.claude/rules/docs-and-website.md`), so the sentence, its two surfaces and
// these rows land or stay out as one unit (`bump-1.0.79.sh apply sentence`).
//
// WHAT IT HOLDS. Each surface's Family Tree passage (README: the `### Family
// Tree` section up to the next heading; website: the article's first `<p>`
// with tags stripped) is EXACTLY the 1.0.76 sentence followed by this one, so
// the pair is pinned whole: `familyTreeSurfacesPublishedClaims.test.ts` pins
// the first sentence and the App Store bullet, this file pins the passage.
// The two texts are literals here, not read from the held file, because a row
// that imports the text it checks proves delivery and never content
// (`.claude/rules/testing.md`, v1.0.14).
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { TAB_LABELS } from './tabLayout'

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')

const LABEL = TAB_LABELS['family-tree']
const SHIPPED =
  "Your life list arranged by eBird's classification, every order and family you have recorded with how much of each you have seen, as a table and as a tree you can zoom."
const ADDED = "It can also show the rest of eBird's classification around your birds, grayed, so you can see what each family holds."
const EM_DASH = '\u2014'

const collapse = (t: string) => t.replace(/\s+/g, ' ').trim()

function readmePassage(text: string): string {
  const head = `\n### ${LABEL}\n`
  const i = text.indexOf(head)
  expect(i, `README has a "### ${LABEL}" section`).toBeGreaterThan(-1)
  const rest = text.slice(i + head.length)
  const end = rest.search(/\n#{2,3} /)
  return collapse(end === -1 ? rest : rest.slice(0, end))
}

function sitePassage(text: string): string {
  const h = text.indexOf(`<h3>${LABEL}</h3>`)
  expect(h, `the website has an <h3>${LABEL}</h3> row`).toBeGreaterThan(-1)
  const html = text.slice(text.lastIndexOf('<article', h), text.indexOf('</article>', h))
  const p = html.indexOf('<p>')
  expect(p, `the ${LABEL} row opens its body as a bare <p>`).toBeGreaterThan(-1)
  return collapse(html.slice(p + 3, html.indexOf('</p>', p)).replace(/<[^>]*>/g, ' '))
}

const count = (hay: string, needle: string) => hay.split(needle).length - 1

describe('the Show the rest of the tree sentence on README.md and the website', () => {
  const passages = () => ({ readme: readmePassage(read('README.md')), website: sitePassage(read('website/index.html')) })

  it('each surface holds the sentence exactly once (non-vacuity per file)', () => {
    for (const [surface, passage] of Object.entries(passages())) {
      expect(count(passage, ADDED), surface).toBe(1)
    }
  })

  it('each passage is exactly the shipped sentence followed by this one', () => {
    for (const [surface, passage] of Object.entries(passages())) {
      expect(passage, surface).toBe(`${SHIPPED} ${ADDED}`)
    }
  })

  it('the two surfaces carry the same words', () => {
    const { readme, website } = passages()
    expect(website).toBe(readme)
  })

  it('neither passage holds an em dash, and the sentence keeps the register', () => {
    for (const [surface, passage] of Object.entries(passages())) {
      expect(passage.includes(EM_DASH), surface).toBe(false)
    }
    expect(ADDED.includes(EM_DASH)).toBe(false)
    for (let i = 0; i < ADDED.length; i++) expect(ADDED.charCodeAt(i), `character ${i}`).toBeLessThan(0x80)
    expect(/\d/.test(ADDED), 'no number: publish the property, never the count').toBe(false)
    expect(/\b(press|tap|click|button|switch|toggle|picker|dropdown)\b/i.test(ADDED), 'no operating detail').toBe(false)
    expect(/\b(simply|easily|just|seamless|effortless|already have)\b/i.test(ADDED), 'no reassurance').toBe(false)
    expect(/\b(offline|without a connection)\b/i.test(ADDED), 'no offline mention').toBe(false)
    expect(/\b(colour|greyed|grey)\b/i.test(ADDED), 'American spelling').toBe(false)
  })
})
