/// <reference types="node" />
// The all-white pigeon figure's stylesheet (all-white-pigeon-stat, schema 14.5),
// read from the REAL globals.css: every color a --sr-* token defined in both
// themes; every animated part stilled by the feature's own reduced-motion rule
// with `animation: none`; one finite play inside five seconds; keyframes that
// move only transform and opacity, with opacity going one way; hover inside
// `@media (hover: hover)`; the phone declarations inside the established 640px
// tier; no rule that sizes the mark through a bare `svg`; and the bird's edge,
// the sun disc, at 3:1 or more in both themes (the milestoneContrast pattern).
// These are declaration and token checks; that the rules WIN in a real engine,
// and the play's timing on screen, are the built-app probe's.

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseRulesAtAnyDepth } from './cssTopLevelRules'
import type { CssRuleOccurrence } from './cssTopLevelRules'

const css = readFileSync(new URL('../globals.css', import.meta.url), 'utf8')
const RULES = parseRulesAtAnyDepth(css)

const OWN = (sel: string) => /\.sr-awp\b|\.sr-awp-|\.sr-sd-summary\b|\.sr-sd-ident\b/.test(sel)
const ownRules = RULES.filter(r => OWN(r.selector))
const inMedia = (r: CssRuleOccurrence, re: RegExp) => r.atRules.some(a => re.test(a))
const decls = (body: string): Array<[string, string]> =>
  body.split(';').map(d => d.trim()).filter(Boolean).map(d => {
    const k = d.indexOf(':')
    return [d.slice(0, k).trim(), d.slice(k + 1).trim()] as [string, string]
  })

function tokenBlock(selectorAtLineStart: string): string {
  const start = css.indexOf(`\n${selectorAtLineStart} {`)
  const open = css.indexOf('{', start)
  const close = css.indexOf('\n}', open)
  if (start < 0 || open < 0 || close < 0) throw new Error(`${selectorAtLineStart} block not found`)
  return css.slice(open, close)
}
const BLOCKS = { light: tokenBlock(':root'), dark: tokenBlock('[data-theme="dark"]') } as const
const hex = (block: string, name: string): string => {
  const m = block.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`))
  if (!m) throw new Error(`--${name} not found`)
  return m[1]
}
const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe('the feature\'s rules exist (non-vacuity)', () => {
  it('the base block, the hover rule, the phone rules and the reduced-motion rule are all present', () => {
    expect(ownRules.filter(r => r.atRules.length === 0).length).toBeGreaterThan(30)
    expect(ownRules.some(r => inMedia(r, /hover:\s*hover/))).toBe(true)
    expect(ownRules.some(r => inMedia(r, /max-width:\s*640px/))).toBe(true)
    expect(ownRules.some(r => inMedia(r, /prefers-reduced-motion:\s*reduce/))).toBe(true)
  })
})

describe('colors (NFR-07, QA-28)', () => {
  it('every color in the feature\'s rules is a var(--sr-*) token, never a literal', () => {
    for (const r of ownRules) {
      expect(r.body, r.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|\b(white|black)\b(?!-)/i)
      const used = [...r.body.matchAll(/var\((--[a-z0-9-]+)/g)].map(m => m[1])
      for (const v of used) expect(v, `${r.selector} uses ${v}`).toMatch(/^--sr-/)
    }
  })
  it('every token the feature reads is defined in both themes', () => {
    const used = new Set(ownRules.flatMap(r => [...r.body.matchAll(/var\((--sr-[a-z0-9-]+)/g)].map(m => m[1])))
    expect(used.size).toBeGreaterThan(10)
    for (const v of used) {
      for (const [theme, block] of Object.entries(BLOCKS)) {
        expect(new RegExp(`${v}:`).test(block), `${v} in ${theme}`).toBe(true)
      }
    }
  })
  it('the bird\'s edge, the disc, is at least 3:1 against the bird in both themes', () => {
    for (const block of Object.values(BLOCKS)) {
      expect(ratio(hex(block, 'sr-awp-bird'), hex(block, 'sr-awp-sun'))).toBeGreaterThanOrEqual(3)
    }
  })
  it('the disc stands at 3:1 or more on the surface the mark sits on, in both themes', () => {
    for (const block of Object.values(BLOCKS)) {
      expect(ratio(hex(block, 'sr-awp-sun'), hex(block, 'sr-surface'))).toBeGreaterThanOrEqual(3)
    }
  })
  it('the matched phrase\'s underline is 3:1 or more on the panel in both themes, and never the only cue', () => {
    for (const block of Object.values(BLOCKS)) {
      expect(ratio(hex(block, 'sr-awp-ray'), hex(block, 'sr-surface-faint'))).toBeGreaterThanOrEqual(3)
    }
    const hit = ownRules.find(r => r.selector === '.sr-awp-hit' && r.atRules.length === 0)!
    expect(hit.body).toMatch(/font-weight:\s*650/)
    expect(hit.body).toMatch(/text-decoration:\s*underline/)
    expect(hit.body).toMatch(/color:\s*inherit/)
  })
})

describe('motion (FR-27, NFR-06, QA-26, QA-27)', () => {
  const animated = ownRules.filter(r => r.atRules.every(a => !/prefers-reduced-motion/.test(a)) && /(^|;)\s*animation\s*:/.test(r.body))
  const reduce = ownRules.filter(r => inMedia(r, /prefers-reduced-motion:\s*reduce/))

  it('the animated parts are the four of the mark and the panel', () => {
    expect(animated.map(r => r.selector).sort()).toEqual([
      '.sr-awp-mark--play .sr-awp-bird', '.sr-awp-mark--play .sr-awp-head', '.sr-awp-mark--play .sr-awp-rays',
      '.sr-awp-mark--play .sr-awp-sun', '.sr-awp-panel',
    ])
  })
  it('every animated part is under the feature\'s own reduced-motion rule, as animation: none', () => {
    const stilling = reduce.filter(r => /animation:\s*none/.test(r.body))
    const covered = stilling.flatMap(r => r.selector.split(',').map(s => s.trim()))
    expect(covered).toEqual(expect.arrayContaining(['.sr-awp-mark *', '.sr-awp-panel']))
    for (const r of animated) {
      const isMarkPart = r.selector.startsWith('.sr-awp-mark--play ')
      expect(isMarkPart ? covered.includes('.sr-awp-mark *') : covered.includes(r.selector), r.selector).toBe(true)
    }
    expect(reduce.some(r => r.selector === '.sr-awp-num-glyph' && /transition:\s*none/.test(r.body))).toBe(true)
  })
  it('each play is one iteration, and its longest delay plus duration is at most five seconds', () => {
    const ms = (t: string) => (t.endsWith('ms') ? parseFloat(t) : parseFloat(t) * 1000)
    let longest = 0
    for (const r of animated) {
      const [, value] = decls(r.body).find(([k]) => k === 'animation')!
      const parts = value.split(/\s+/)
      const times = parts.filter(p => /^[0-9.]+m?s$/.test(p)).map(ms)
      const iterations = parts.filter(p => /^[0-9]+$/.test(p) || p === 'infinite')
      expect(iterations, r.selector).toEqual(r.selector === '.sr-awp-panel' ? [] : ['1'])
      const end = times.reduce((a, b) => a + b, 0)
      longest = Math.max(longest, end)
      expect(end, r.selector).toBeLessThanOrEqual(5000)
    }
    expect(longest).toBe(2600)
  })
  it('the keyframes move only transform and opacity, and opacity rises one way to the base', () => {
    // The any-depth parser does not descend into @keyframes, so the feature's
    // keyframe blocks are read by a brace walk of their own.
    const frames: Array<{ name: string; selector: string; body: string }> = []
    for (const m of css.matchAll(/@keyframes (sr-awp-[a-z]+)\s*\{/g)) {
      let depth = 1, i = m.index! + m[0].length, sel = '', body = ''
      for (; i < css.length && depth > 0; i++) {
        const c = css[i]
        if (c === '{') { depth++; continue }
        if (c === '}') { depth--; if (depth === 1) { frames.push({ name: m[1], selector: sel.trim(), body }); sel = ''; body = '' } continue }
        if (depth === 1) sel += c
        else body += c
      }
    }
    expect(new Set(frames.map(f => f.name))).toEqual(new Set(['sr-awp-sun', 'sr-awp-rays', 'sr-awp-land', 'sr-awp-bob', 'sr-awp-open']))
    for (const f of frames) {
      for (const [prop, value] of decls(f.body)) {
        expect(['transform', 'opacity'], `${f.selector} ${prop}`).toContain(prop)
        // An opacity frame is either the start (0) or the rise to solid (1): never a dip.
        if (prop === 'opacity') expect(['0', '1']).toContain(value)
      }
    }
  })
  it('the still frame is the base: no base rule of the mark sets opacity or a transform', () => {
    for (const r of ownRules.filter(x => x.atRules.length === 0 && /\.sr-awp-(rays|sun|bird|head|body|eye|wing|feet)\b/.test(x.selector) && !x.selector.includes('--play'))) {
      expect(r.body, r.selector).not.toMatch(/(^|;)\s*(opacity|transform)\s*:/)
    }
  })
})

describe('layout guards (schema 9, ui.md)', () => {
  it('every hover rule sits inside @media (hover: hover), its guard inside :where()', () => {
    const hovers = ownRules.filter(r => r.selector.includes(':hover'))
    expect(hovers.length).toBeGreaterThan(0)
    for (const r of hovers) {
      expect(r.atRules, r.selector).toContain('@media (hover: hover)')
      expect(r.selector).toMatch(/:where\(:not\(:disabled\):not\(\[aria-disabled="true"\]\)\):hover/)
    }
  })
  it('no rule sizes the mark through a bare svg selector', () => {
    for (const r of ownRules) {
      for (const s of r.selector.split(',')) expect(s.trim(), s).not.toMatch(/(^|[\s>])svg\s*$/)
    }
  })
  it('the text column keeps 11rem beside the mark on Statistics, and its own width on Species Detail (D-70)', () => {
    const base = ownRules.find(r => r.selector === '.sr-awp-fig-text' && r.atRules.length === 0)!
    expect(base.body).toMatch(/flex:\s*1 1 11rem/)
    const species = ownRules.find(r => r.selector === '.sr-awp--species .sr-awp-fig-text' && r.atRules.length === 0)!
    expect(species.body).toMatch(/flex-basis:\s*auto/)
    expect(css.indexOf('\n.sr-awp--species .sr-awp-fig-text {')).toBeGreaterThan(css.indexOf('\n.sr-awp-fig-text {'))
  })
  it('the mark has a fixed box and takes no pointer events', () => {
    const m = ownRules.find(r => r.selector === '.sr-awp-mark' && r.atRules.length === 0)!
    expect(m.body).toMatch(/display:\s*inline-block/)
    expect(m.body).toMatch(/pointer-events:\s*none/)
    expect(m.body).toMatch(/width:\s*min\(3\.25rem, 72px\)/)
    expect(m.body).toMatch(/height:\s*min\(3\.25rem, 72px\)/)
  })
  it('every phone declaration sits inside the established 640px tier, the file\'s first multi-line 640 block', () => {
    const open = css.indexOf('\n@media (max-width: 640px) {\n')
    expect(open).toBeGreaterThan(0)
    let depth = 0, close = -1
    for (let i = css.indexOf('{', open); i < css.length; i++) {
      if (css.startsWith('/*', i)) { i = css.indexOf('*/', i) + 1; continue }
      if (css[i] === '{') depth++
      else if (css[i] === '}' && --depth === 0) { close = i; break }
    }
    const tier = css.slice(open, close)
    const phone = ownRules.filter(r => inMedia(r, /max-width:\s*640px/))
    expect(phone.map(r => r.selector).sort()).toEqual([
      '.sr-awp--species', '.sr-awp-entry', '.sr-awp-foot', '.sr-awp-num', '.sr-awp-panel-head',
    ])
    for (const r of phone) expect(tier.includes(r.selector), r.selector).toBe(true)
    // No feature rule sits in any OTHER 640px block.
    const rest = css.slice(0, open) + css.slice(close + 1)
    expect(parseRulesAtAnyDepth(rest).filter(r => OWN(r.selector) && inMedia(r, /max-width:\s*640px/))).toEqual([])
    // The base block comes before the tier, so each phone rule refines its base on source order.
    expect(css.indexOf('\n.sr-awp-num {')).toBeLessThan(open)
  })
  it('nothing above the Chromium 111 floor: no nesting, @starting-style, animation-timeline, linear() or light-dark()', () => {
    const start = css.indexOf('/* ---- All-white pigeon reports')
    const end = css.indexOf('@media (max-width: 640px) {', start)
    const block = css.slice(start, end)
    expect(block).not.toMatch(/@starting-style|animation-timeline|linear\(|light-dark\(|&\s*[.:[]/)
  })
})
