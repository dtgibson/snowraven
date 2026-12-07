/// <reference types="node" />
// QA-60 (first-run-setup-flow NFR-01, NFR-07; schema.md section 10): the
// flow's surface, read from the REAL globals.css and the REAL component sources.
//
// - No literal color: every color in a `.sr-setup*` rule is a `var(--sr-*)`
//   token, and the flow's components and lib modules (comments stripped) write
//   no hex, rgb(), hsl() or named color.
// - Contrast: every text-on-fill pair a `.sr-setup*` rule declares, and every
//   text token a rule sets over an inherited fill (held against each fill the
//   flow paints: the page, a card and the inset fill), reads 4.5:1 or more in
//   BOTH themes, from the parsed tokens. The pairs are DERIVED from the
//   stylesheet, so a new pair joins the check by being written. This row is
//   what found `--sr-text-muted` on `--sr-border` at 4.16:1 in the light theme
//   (the numbered circles), which now take `--sr-text`.
// - The top is always reachable: the scroller and the boxes between it and the
//   step declare none of the four centering declarations along the scroll
//   axis, at any depth, and the mechanism that centers a short step instead
//   (auto block margins on the layout) is present.
// - Motion: every animation in the flow sits inside
//   `@media (prefers-reduced-motion: no-preference)`, so the still frame is the
//   base style; a transition elsewhere moves only color, fill, border, shadow
//   or opacity (never position or size), which the global reduced-motion block
//   collapses.
//
// What this cannot see: whether a rule WINS in a real engine, and text drawn
// over something other than its own rule's fill or the three listed. The
// built-app harness (website/tools/verify/verify-setup-flow.mjs) measures the
// geometry; the tab-order, inline-style and control-register guards cover the
// flow's files through their own scans.

import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseRulesAtAnyDepth, type CssRuleOccurrence } from '../../lib/cssTopLevelRules'
import { readSource, shippedSourceFiles, stripComments } from '../../test/sourceScan'

const css = readFileSync(new URL('../../globals.css', import.meta.url), 'utf8')
const RULES = parseRulesAtAnyDepth(css)
const OWN = (sel: string) => /\.sr-setup(?![\w-])|\.sr-setup-/.test(sel)
const SETUP_RULES = RULES.filter(r => OWN(r.selector))

const decls = (body: string): Array<[string, string]> =>
  body.split(';').map(d => d.trim()).filter(Boolean).map(d => {
    const k = d.indexOf(':')
    return [d.slice(0, k).trim().toLowerCase(), d.slice(k + 1).trim()] as [string, string]
  })

// ── Tokens ───────────────────────────────────────────────────────────────────

function tokenBlock(selectorAtLineStart: string): string {
  const re = new RegExp(`^${selectorAtLineStart.replace(/[[\]"=]/g, m => `\\${m}`)}\\s*\\{`, 'm')
  const m = re.exec(css)
  if (!m) throw new Error(`${selectorAtLineStart} block not found`)
  const open = css.indexOf('{', m.index)
  const close = css.indexOf('\n}', open)
  return css.slice(open, close)
}
const ROOT = tokenBlock(':root')
const DARK = tokenBlock('[data-theme="dark"]')
const THEMES: Array<[string, string]> = [['light', ROOT], ['dark', DARK]]

/** A token's hex value in a theme, following `var(--x)` aliases; the dark
 *  block falls back to :root for a token it does not redeclare. */
function hexOf(theme: string, name: string, seen = 0): string {
  if (seen > 8) throw new Error(`alias loop at --${name}`)
  const read = (b: string) => new RegExp(`--${name}:\\s*([^;]+);`).exec(b)?.[1].trim()
  const v = read(theme) ?? read(ROOT)
  if (!v) throw new Error(`token --${name} not found`)
  const alias = /^var\(--([\w-]+)\)$/.exec(v)
  if (alias) return hexOf(theme, alias[1], seen + 1)
  if (!/^#[0-9A-Fa-f]{6}$/.test(v)) throw new Error(`token --${name} is not a hex color: ${v}`)
  return v
}
const lum = (h: string) => {
  const ch = (i: number) => {
    const s = parseInt(h.slice(i, i + 2), 16) / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5)
}
const ratio = (a: string, b: string) => {
  const la = lum(a), lb = lum(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}
const TOKEN = /^var\(--(sr-[\w-]+)\)$/

// ── Pairs, derived from the flow's rules ─────────────────────────────────────

/** The fills a rule with a text color and no fill of its own can sit on. */
const FILLS = ['sr-bg', 'sr-surface', 'sr-surface-subtle'] as const
/** Text the WCAG minimum does not cover: a disabled control's label. */
const EXEMPT_TEXT = new Set(['sr-text-disabled'])

interface Pair { selector: string; text: string; fill: string; declared: boolean }

function pairsOf(rules: CssRuleOccurrence[]): Pair[] {
  const out: Pair[] = []
  for (const r of rules) {
    const d = decls(r.body)
    const color = d.find(([k]) => k === 'color')?.[1]
    const bg = d.find(([k]) => k === 'background' || k === 'background-color')?.[1]
    const text = color && TOKEN.exec(color)?.[1]
    if (!text || EXEMPT_TEXT.has(text)) continue
    const fill = bg && TOKEN.exec(bg)?.[1]
    if (fill) out.push({ selector: r.selector, text, fill, declared: true })
    else for (const f of FILLS) out.push({ selector: r.selector, text, fill: f, declared: false })
  }
  return out
}
const PAIRS = pairsOf(SETUP_RULES)

describe('QA-60: contrast of every pair the flow declares, both themes', () => {
  it('the scan reads the flow\'s rules and finds both kinds of pair (non-vacuous)', () => {
    expect(SETUP_RULES.length).toBeGreaterThan(80)
    expect(PAIRS.filter(p => p.declared).length).toBeGreaterThan(10)
    expect(PAIRS.filter(p => !p.declared).length).toBeGreaterThan(10)
    // The pairs the design names explicitly are in the derived set.
    for (const [text, fill] of [['sr-on-accent', 'sr-accent'], ['sr-accent', 'sr-accent-bg'], ['sr-text', 'sr-border']]) {
      expect(PAIRS.some(p => p.declared && p.text === text && p.fill === fill), `${text} on ${fill}`).toBe(true)
    }
  })

  it.each(THEMES)('%s: every pair reads 4.5:1 or more', (theme, block) => {
    const failing = PAIRS
      .map(p => ({ ...p, r: ratio(hexOf(block, p.text), hexOf(block, p.fill)) }))
      .filter(p => p.r < 4.5)
      .map(p => `${p.selector}: --${p.text} on --${p.fill} ${p.r.toFixed(2)}:1 (${theme})`)
    expect(failing).toEqual([])
  })

  it('the check can fail: the pair the circles shipped with reads under 4.5:1 in the light theme', () => {
    expect(ratio(hexOf(ROOT, 'sr-text-muted'), hexOf(ROOT, 'sr-border'))).toBeLessThan(4.5)
    const circles = SETUP_RULES.filter(r => /\.n$/.test(r.selector))
    expect(circles.length).toBeGreaterThanOrEqual(2)
    for (const r of circles) {
      const d = decls(r.body)
      const bg = d.find(([k]) => k === 'background')?.[1]
      if (bg === 'var(--sr-border)') expect(d.find(([k]) => k === 'color')?.[1], r.selector).toBe('var(--sr-text)')
    }
  })
})

// ── No literal color ─────────────────────────────────────────────────────────

const COLOR_PROPS = /^(color|background|background-color|border|border-(top|right|bottom|left)(-color)?|border-color|outline|outline-color|box-shadow|fill|stroke|text-decoration-color|caret-color|accent-color)$/
const NAMED = /\b(white|black|red|green|blue|gray|grey|silver|orange|yellow|purple|pink|navy|teal|maroon|olive|lime|aqua|fuchsia)\b/i

/** A declared value with every var(...) taken out: what is left must hold no color. */
const literalColorIn = (value: string): string | null => {
  const rest = value.replace(/var\(--[\w-]+(?:,[^()]*)?\)/g, 'TOKEN')
  const m = /#[0-9A-Fa-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(/.exec(rest) ?? NAMED.exec(rest)
  return m ? m[0] : null
}

describe('QA-60: no literal color in the flow', () => {
  it('the value scan catches each literal form and admits tokens (proven on fixtures)', () => {
    for (const bad of ['#fff', '#2D8653', 'rgb(0, 0, 0)', 'rgba(0,0,0,.2)', 'hsl(120 50% 50%)', 'white', '1px solid black']) {
      expect(literalColorIn(bad), bad).not.toBeNull()
    }
    for (const ok of ['var(--sr-text)', '1px solid var(--sr-border)', '0 0 0 3px var(--sr-accent-border)', 'none', 'transparent', 'currentColor', 'inherit']) {
      expect(literalColorIn(ok), ok).toBeNull()
    }
  })

  it('every color-bearing declaration in a .sr-setup rule is a token', () => {
    const hits: string[] = []
    for (const r of SETUP_RULES) {
      for (const [k, v] of decls(r.body)) {
        if (!COLOR_PROPS.test(k)) continue
        const lit = literalColorIn(v)
        if (lit) hits.push(`${r.selector} { ${k}: ${v} }`)
      }
    }
    expect(hits).toEqual([])
  })

  const FLOW_FILES = shippedSourceFiles().filter(f => f.startsWith('components/setup/') || f.startsWith('lib/setup/'))

  it('the flow\'s components and modules write no literal color (comments stripped)', () => {
    expect(FLOW_FILES.length).toBeGreaterThan(20)
    const hex = /['"`][^'"`]*#[0-9A-Fa-f]{3,8}\b[^'"`]*['"`]/
    const fn = /['"`][^'"`]*\b(?:rgb|rgba|hsl|hsla)\([^'"`]*['"`]/
    const named = /\b(?:color|background|backgroundColor|borderColor|fill|stroke)\s*:\s*['"`](?:white|black|red|green|blue|gray|grey)['"`]/
    const hits = FLOW_FILES.filter(f => {
      const src = stripComments(readSource(f), f.endsWith('.tsx'))
      return hex.test(src) || fn.test(src) || named.test(src)
    })
    expect(hits).toEqual([])
  })
})

// ── The top is always reachable ──────────────────────────────────────────────

/** The scroller and every box between it and the step's column. */
const SCROLL_CHAIN = ['.sr-setup-scroller', '.sr-setup-layout', '.sr-setup-step'] as const
const CENTERING = /^(justify-content|align-content|place-content|align-items)$/
const isCenter = (v: string) => /\bcenter\b/.test(v)

describe('NFR-02: the scroll axis never centers', () => {
  it('each box in the chain is drawn by the components and styled here (a rename goes red)', () => {
    const host = stripComments(readSource('components/setup/SetupFlowHost.tsx'), true)
    const body = stripComments(readSource('components/setup/SetupFlowBody.tsx'), true)
    expect(host).toContain('"sr-setup-scroller"')
    expect(body).toContain('"sr-setup-layout"')
    expect(body).toContain("'sr-setup-step'")
    for (const sel of SCROLL_CHAIN) expect(RULES.some(r => r.selector === sel), sel).toBe(true)
  })

  it('the mechanism is present: the scroller scrolls, and the layout centers by auto block margins', () => {
    const scroller = RULES.filter(r => r.selector === '.sr-setup-scroller' && r.atRules.length === 0)
    expect(scroller.some(r => decls(r.body).some(([k, v]) => k === 'overflow-y' && v === 'auto'))).toBe(true)
    const layout = RULES.filter(r => r.selector === '.sr-setup-layout' && r.atRules.length === 0)
    expect(layout.some(r => decls(r.body).some(([k, v]) => k === 'margin-block' && v === 'auto'))).toBe(true)
  })

  it('no rule at any depth whose subject is a chain box declares a centering value', () => {
    const subjectIsChain = (sel: string) => sel.split(',').some(part => {
      const last = part.trim().split(/[\s>+~]+/).pop() ?? ''
      return SCROLL_CHAIN.some(c => last === c || last.startsWith(c + '.') || last.startsWith(c + ':') || last.startsWith(c + '['))
    })
    const hits = RULES.filter(r => subjectIsChain(r.selector)).flatMap(r =>
      decls(r.body).filter(([k, v]) => CENTERING.test(k) && isCenter(v)).map(([k, v]) => `${r.atRules.join(' ')} ${r.selector} { ${k}: ${v} }`))
    expect(hits).toEqual([])
  })

  it('the scan sees a centering declaration when one is there (proven on a fixture)', () => {
    const fixture = parseRulesAtAnyDepth('@container sr-setup (min-width: 56em) { .sr-setup-layout { align-items: center; } } .sr-setup-scroller { justify-content: safe center; }')
    const found = fixture.flatMap(r => decls(r.body).filter(([k, v]) => CENTERING.test(k) && isCenter(v)))
    expect(found).toHaveLength(2)
  })

  it('no inline style in the flow centers anything (comments stripped)', () => {
    const files = shippedSourceFiles().filter(f => f.startsWith('components/setup/'))
    const inline = /\b(?:justifyContent|alignContent|placeContent|alignItems)\s*:\s*['"`][^'"`]*center/
    expect(files.filter(f => inline.test(stripComments(readSource(f), true)))).toEqual([])
  })
})

// ── Motion ───────────────────────────────────────────────────────────────────

const NO_PREFERENCE = /prefers-reduced-motion:\s*no-preference/
const TRANSITION_OK = new Set(['background-color', 'background', 'border-color', 'box-shadow', 'opacity', 'color', 'outline-color', 'text-decoration-color'])

describe('NFR-07: motion only where the user has not asked for less', () => {
  it('the flow has animations, and every one sits inside the no-preference gate', () => {
    const animated = SETUP_RULES.filter(r => decls(r.body).some(([k, v]) => (k === 'animation' || k === 'animation-name') && v !== 'none'))
    expect(animated.length).toBeGreaterThanOrEqual(2)
    const ungated = animated.filter(r => !r.atRules.some(a => NO_PREFERENCE.test(a))).map(r => r.selector)
    expect(ungated).toEqual([])
  })

  it('the step change animates only through the class the body adds, so the base style is the still frame', () => {
    const base = SETUP_RULES.filter(r => r.selector === '.sr-setup-step' && r.atRules.length === 0)
    for (const r of base) {
      for (const [k] of decls(r.body)) expect(['animation', 'animation-name', 'opacity', 'transform', 'transition'], k).not.toContain(k)
    }
    const body = stripComments(readSource('components/setup/SetupFlowBody.tsx'), true)
    expect(body).toMatch(/'sr-setup-step' \+ \(dir !== 0 \? ' is-entering' : ''\)/)
  })

  it('every transition in the flow moves only color, fill, border, shadow or opacity', () => {
    const bad: string[] = []
    for (const r of SETUP_RULES) {
      for (const [k, v] of decls(r.body)) {
        if (k !== 'transition' && k !== 'transition-property') continue
        for (const part of v.split(',')) {
          const prop = part.trim().split(/\s+/)[0]
          if (!TRANSITION_OK.has(prop)) bad.push(`${r.selector} { ${k}: ${v} }`)
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('no script in the flow animates (comments stripped)', () => {
    const files = shippedSourceFiles().filter(f => f.startsWith('components/setup/') || f.startsWith('lib/setup/'))
    const scripted = /\brequestAnimationFrame\s*\(|\.animate\s*\(|from ['"](?:motion|framer-motion|motion\/react)['"]/
    expect(files.filter(f => scripted.test(stripComments(readSource(f), f.endsWith('.tsx'))))).toEqual([])
  })
})
