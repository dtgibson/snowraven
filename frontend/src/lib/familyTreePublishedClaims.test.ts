// The published claims about the Family Tree tab (family-rollups-and-tree
// FR-72, FR-73; QA-69), held to the code.
//
// THE SHAPE IS `lifeListsPublishedClaims.test.ts`'s. It scopes to Help's own
// passage (the `## Family Tree` heading to the next `##`), never the whole
// document. It asserts each claim EXISTS before checking it is right, because
// deleting a sentence is the move a "must contain" guard rewards. It builds
// every name it checks FROM the code (`TAB_LABELS`, `DEFAULT_TAB_ORDER`, the
// copy module's labels, the settings keys) rather than re-spelling it.
//
// WHAT IT DOES NOT COVER. The README and website sentences are held for the
// user's yes (FR-74) and their rows arrive with that copy, in a separate file,
// so this file stays green whether or not that copy has landed.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { DEFAULT_TAB_ORDER, TAB_LABELS } from './tabLayout'
import { SWITCH_LABELS, EVERYWHERE_LABEL, REGION_CONTROL_LABEL } from './lifeListsCopy'
import { OPEN_TREE_LABEL, COLLAPSE, COLLAPSE_ALL, EXPAND, EXPAND_ALL, FIT, FOCUS, KIND_COPY, MEDIA_LABEL, NOT_PLACED_HEADING, RESET, SORT_LABEL, VIEW_LABELS, YEAR_LABEL } from './familyTreeCopy'
import { EMPTY_FILTERED, NOT_ON_LIST_LABEL, OFF_LIST_FILTER_NOTE, READOUT_LABEL, REST_OF_TREE_LABEL, expandAllLimit, genusOnList } from './familyTreeCopy'
import { fullRosterModel, readFamilyIndex } from '../test/familyTreeCorpus'
import { assignSlots, buildDrawnTree, fitPlan, focusPlacement, fullExpansion, kOf, metricsFor, usableHeight, zoomTo } from './familyTreeLayout'
import { BOW_FAMILY_LINK_VERIFIED, ML_FAMILY_LINK_VERIFIED } from './familyTreeLinks'
import { DEFAULT_NAMES, FAMILY_TREE_NAMES_SETTING, FAMILY_TREE_OFF_LIST_SETTING, FAMILY_TREE_REGION_SETTING, FAMILY_TREE_VIEW_SETTING, defaultViewFor } from './familyTreeSettings'

const HELP = readFileSync(new URL('../../../docs/HELP.md', import.meta.url), 'utf8')
const TAB = 'family-tree' as const
const LABEL = TAB_LABELS[TAB]
const AT = DEFAULT_TAB_ORDER.indexOf(TAB)

function helpPassage(label: string): string {
  const head = `\n## ${label}\n`
  const i = HELP.indexOf(head)
  expect(i, `docs/HELP.md has a "## ${label}" section`).toBeGreaterThan(-1)
  expect(HELP.indexOf(head, i + 1), `exactly one "## ${label}"`).toBe(-1)
  const end = HELP.indexOf('\n## ', i + head.length)
  return HELP.slice(i, end === -1 ? undefined : end)
}
const PASSAGE = helpPassage(LABEL)
/** The passage's sentences, so a claim is read as what a sentence states. */
const SENTENCES = PASSAGE.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z*])/)
function sentenceWith(...needles: string[]): string {
  const s = SENTENCES.find(x => needles.every(n => x.includes(n)))
  expect(s, `a Family Tree Help sentence naming ${needles.join(' + ')}`).toBeTruthy()
  return s!
}

describe('where the section sits', () => {
  it('between its neighbours in the default tab order', () => {
    const prev = TAB_LABELS[DEFAULT_TAB_ORDER[AT - 1]]
    const next = TAB_LABELS[DEFAULT_TAB_ORDER[AT + 1]]
    const iPrev = HELP.indexOf(`\n## ${prev}\n`)
    const iThis = HELP.indexOf(`\n## ${LABEL}\n`)
    const iNext = HELP.indexOf(`\n## ${next}\n`)
    expect(iPrev).toBeGreaterThan(-1)
    expect(iThis).toBeGreaterThan(iPrev)
    expect(iNext).toBeGreaterThan(iThis)
  })
  it('the Getting Started and Default Files lists of what the files power name the tab', () => {
    const gs = HELP.slice(HELP.indexOf('\n## Getting Started\n'), HELP.indexOf('\n## Search\n'))
    expect(gs).toMatch(new RegExp(`This powers the [^.]*\\b${LABEL}\\b`))
    const df = HELP.slice(HELP.indexOf('\n## Default Files\n'), HELP.indexOf('\n## Weather\n'))
    expect(df).toMatch(new RegExp(`The eBird backup is used by every tab: [^.]*\\b${LABEL}\\b`))
    expect(df).toMatch(new RegExp(`the ${LABEL} tab's photo, audio and video figures`))
  })
})

describe('the controls the passage names are the controls the tab draws', () => {
  it('Region and Everywhere', () => {
    const s = sentenceWith(`**${REGION_CONTROL_LABEL}**`)
    expect(s).toContain(`**${EVERYWHERE_LABEL}**`)
  })
  it('Year', () => {
    sentenceWith(`**${YEAR_LABEL}**`, 'calendar year')
  })
  it('Include Escapees, off by default, read and never run', () => {
    sentenceWith(`**${SWITCH_LABELS.escapees}**`, 'off by default')
    sentenceWith('only reads the result of that check and never runs it')
  })
  it('Media, with the two words each pill shows past its rest state', () => {
    const s = PASSAGE.split('\n\n').find(p => p.startsWith(`**${MEDIA_LABEL}**`))
    expect(s, 'the Media paragraph').toBeTruthy()
    const has = KIND_COPY.photo.has.split(' ')[0]
    const no = KIND_COPY.photo.lacks.split(' ')[0]
    expect(s!).toContain(`**${has}**`)
    expect(s!).toContain(`**${no}**`)
    for (const k of Object.values(KIND_COPY)) expect(k.has.startsWith(has) && k.lacks.startsWith(no)).toBe(true)
  })
  it('Names, which opens on Both', () => {
    const s = sentenceWith('**Names**', 'both at once')
    expect(s).toContain('which is where it opens')
    expect(DEFAULT_NAMES).toBe('both')
  })
  it('Expand all, Collapse all and Sort', () => {
    sentenceWith(`**${EXPAND_ALL}**`, `**${COLLAPSE_ALL}**`)
    sentenceWith(`**${SORT_LABEL}**`, 'taxonomic order')
  })
  it('the tree\'s Expand all and Collapse all land at full size from the top, the selection kept (FR-46, D-99)', () => {
    const s = sentenceWith('In the tree', `**${EXPAND_ALL}**`, `**${COLLAPSE_ALL}**`)
    expect(s).toContain('from its top at full size')
  })
  it('which controls keep the selection is said by name, Reset apart, and where it goes when a level closes over it (D-114)', () => {
    // "All three" once followed a sentence that named four controls, Reset among them, which clears the selection.
    const keep = sentenceWith('**Reset** clears your selection', '**Fit**', `**${EXPAND_ALL}**`, `**${COLLAPSE_ALL}**`)
    expect(keep).toContain('keep it')
    expect(HELP).not.toContain('all three keep')
    sentenceWith('When a level closes over your selection', 'the selection moves to the branch still shown')
    // Held to the tree: Reset is the one control of the four that drops the
    // selection, and the selection is settled at one place, where the rows are
    // laid out, by the nearest ancestor that has a row.
    const src = readFileSync(new URL('../components/familyTree/FamilyTreeDiagram.tsx', import.meta.url), 'utf8')
    const body = (name: string) => { const at = src.indexOf(`  const ${name} = (`); return src.slice(at, src.indexOf('\n  }\n', at)) }
    expect(body('reset')).toContain('setActive(null)')
    for (const name of ['fit', 'setAll']) {
      expect(body(name), name).not.toBe('')
      expect(body(name), name).not.toContain('setActive(')
    }
    expect(src.split('drawnAncestor(tree, slots, storedNode)').length - 1).toBe(1)
    const layoutSrc = readFileSync(new URL('./familyTreeLayout.ts', import.meta.url), 'utf8')
    expect(layoutSrc).toContain('while (n >= 0 && slots.first[n] < 0) n = tree.parent[n]')
  })
  // The always-readable tree (family-tree-unseen-branches design-spec 9, D-112).
  // Each sentence is read first, so deleting it is red, and then held to the
  // layout it describes over the whole classification, where every level's
  // rows differ, in a box each claim can be seen in.
  describe('the always-readable tree, held to the layout (design-spec 9)', () => {
    const tree = buildDrawnTree(fullRosterModel(readFamilyIndex(), true))
    const box = (boxH: number) => metricsFor({ rem: 16, boxW: 1440, boxH, both: false, stillTier: false })
    it('zooming out stops at compact rows, one line for each name', () => {
      const s = sentenceWith('Zooming out stops at compact rows')
      expect(s).toContain('one line for each name, so every name stays readable')
      const m = box(749)
      const total = assignSlots(tree, fullExpansion(tree), m.form).total
      expect(zoomTo(0, null, m.kMax, 0, m, total).k).toBe(m.line)
      expect(kOf({ zoom: 0, anchor: null }, m)).toBe(m.line)
    })
    it('Fit closes branches down to the deepest level that fits, and shows the orders when even those do not', () => {
      const s = sentenceWith(`**${FIT}** closes branches until the tree fits in the box`)
      expect(s).toContain('down to the deepest level that fits (species, genera, families, or orders)')
      expect(s).toContain('shows the orders from the top when even those do not fit')
      // A box each level is the deepest that fits in, then one too short for the orders.
      const seen = new Set<number>()
      for (const boxH of [300, 2000, 6000, 60_000, 400_000]) {
        const m = box(boxH)
        const p = fitPlan(tree, m)
        seen.add(p.depth)
        expect(p.k).toBeGreaterThanOrEqual(m.line)
        if (p.fits) expect(p.slots.total * p.k).toBeLessThanOrEqual(usableHeight(m) + 0.01)
        else expect(p.depth).toBe(0)
      }
      expect([...seen].sort()).toEqual([0, 1, 2, 3])
      expect(fitPlan(tree, box(300)).fits).toBe(false)
    })
    it('Focus brings a branch into the box, zooming out as far as compact rows', () => {
      const s = sentenceWith(`**${EXPAND}**`, `**${COLLAPSE}**`, `**${FOCUS}**`)
      expect(s).toContain('which brings that branch into the box, zooming out as far as compact rows if it needs to')
      const m = box(749)
      const slots = assignSlots(tree, fullExpansion(tree), m.form)
      // The largest order: far taller than the box, so compact rows from its first row.
      let big = tree.orderNodes[0]
      for (const o of tree.orderNodes) if (slots.count[o] > slots.count[big]) big = o
      const p = focusPlacement(slots.first[big], slots.count[big], m, slots.total)
      expect(p.k).toBe(m.line)
      expect(p.scrollTop).toBeCloseTo(m.padTop + slots.first[big] * m.line, 6)
    })
    it('the counts, their press and the one-box fit are described nowhere', () => {
      for (const gone of ['shows as one count', 'shown as one count', 'press it, or zoom in', 'the whole tree in the box', 'which fits that branch in the box', 'to fit.']) {
        expect(PASSAGE, gone).not.toContain(gone)
      }
    })
  })
  it('a press on a branch selects it, and a second press or its arrow opens or closes it (design-spec 9.7, D-99)', () => {
    sentenceWith('Press a branch to select it, and press it again, or press its arrow, to open or close it')
    expect(PASSAGE).not.toContain('Press a branch, or its arrow, to open or close it')
  })
  it('Not placed, with the reason that no family is guessed', () => {
    sentenceWith(`**${NOT_PLACED_HEADING}**`, 'never guessed')
  })
})

describe('the tree and Find (Slice B)', () => {
  it('the view switch by its two labels, and the first view by the window', () => {
    sentenceWith(`**${VIEW_LABELS.rollup}**`, `**${VIEW_LABELS.diagram}**`)
    const s = sentenceWith('When you first open the tab')
    expect(s).toContain('the tree in a wide window and the table on a phone')
    expect([defaultViewFor(false), defaultViewFor(true)]).toEqual(['diagram', 'rollup'])
  })
  it('the tools and the readout actions by their labels', () => {
    sentenceWith(`**${FIT}**`, `**${RESET}**`)
    sentenceWith(`**${EXPAND}**`, `**${COLLAPSE}**`, `**${FOCUS}**`)
  })
  it('the tree is one Tab stop with its keys', () => {
    const s = sentenceWith('one stop for the Tab key')
    expect(s).toContain('plus and minus zoom in and out, and zero does what **Fit** does')
  })
  it('a family links to Birds of the World, and no family-level Macaulay link is claimed (D-47)', () => {
    sentenceWith('A selected family also links to its account on Birds of the World')
    sentenceWith("Press a family's row to open it", "under a link to the family's account on Birds of the World")
    expect(BOW_FAMILY_LINK_VERIFIED).toBe(true)
    expect(ML_FAMILY_LINK_VERIFIED).toBe(false)
    expect(/family[^.]*Macaulay|Macaulay[^.]*famil/i.test(PASSAGE.replace(/\s+/g, ' '))).toBe(false)
  })
  it('full screen and the phone still, by the opener\'s own label and the shared Exit word (FR-72)', async () => {
    const { EXIT_WORD } = await import('./mapStillCopy')
    const s = sentenceWith(`**${OPEN_TREE_LABEL}**`, 'a swipe on it scrolls the page')
    expect(s).toContain(`**${EXIT_WORD}**`)
    sentenceWith("The toolbar's fullscreen button opens the tree to fill the window")
    sentenceWith('Your zoom, place and selection are kept between visits to fullscreen')
  })
  it('Find searches all four levels by either name, and a species by its code', () => {
    const s = sentenceWith('**Find** searches every species, genus, family, and order')
    expect(s).toContain('by common or scientific name in any Names state')
    expect(s).toContain('four-letter code')
  })
})

describe('the claims about figures and memory', () => {
  it('world totals never change with the filters', () => {
    sentenceWith('never change with the filters')
  })
  it('the remembered choices are the keys the tab writes, and the rest are per-session', () => {
    const s = sentenceWith('SnowRaven remembers the region, the names, the view you choose')
    expect(s).toContain('per-session, resetting on relaunch')
    expect([FAMILY_TREE_REGION_SETTING, FAMILY_TREE_NAMES_SETTING, FAMILY_TREE_VIEW_SETTING]).toEqual(['familyTreeRegion', 'familyTreeNames', 'familyTreeView'])
    expect(PASSAGE).not.toContain('on this device')
  })
  it('nothing is looked up for the tab', () => {
    sentenceWith('nothing is looked up for the tab')
  })
})

// -- Show the rest of the tree (family-tree-unseen-branches FR-38, FR-39,
// FR-43). Each row asserts its sentence exists before checking it, builds the
// names it checks from the code, and states properties, never counts.
describe('Show the rest of the tree, in Help', () => {
  it('names the option by its label, off until chosen, and remembered under the key the tab writes', () => {
    const s = sentenceWith(`**${REST_OF_TREE_LABEL}**`, 'beside Names', 'grayed')
    expect(s).toContain('dashed branches in the tree')
    sentenceWith('It is off until you turn it on')
    const mem = sentenceWith('SnowRaven remembers the region, the names, the view you choose')
    expect(mem).toContain(`whether ${REST_OF_TREE_LABEL} is on`)
    expect(FAMILY_TREE_OFF_LIST_SETTING).toBe('familyTreeOffList')
  })
  it('it changes no figure; a genus line says how many are on the list, in the words the code builds', () => {
    sentenceWith("It changes none of the tab's figures", 'zero of its world species')
    sentenceWith('a genus line says how many of its species are on this list')
    expect(genusOnList(3)).toBe('3 on this list')
  })
  it('the set-back species: extinct only if recorded, its two links and words, no Species Detail link', () => {
    sentenceWith('An extinct species appears only if you have recorded it')
    const s = sentenceWith('A grayed species carries its eBird and Birds of the World links')
    expect(s).toContain(`"${NOT_ON_LIST_LABEL}"`)
    expect(s).toContain('no Species Detail link')
  })
  it('the filters, Not placed and the empty list', () => {
    const s = sentenceWith('the grayed birds are the ones not on the list those settings describe')
    for (const w of [`a ${REGION_CONTROL_LABEL}`, `a ${YEAR_LABEL}`, `a ${MEDIA_LABEL} setting`, `${SWITCH_LABELS.escapees} off`]) expect(s).toContain(w)
    expect(s).toContain(`**${NOT_PLACED_HEADING}**`)
    expect(OFF_LIST_FILTER_NOTE).toContain('some may be birds you have recorded')
    sentenceWith('When the settings leave no species on the list', 'stay')
    expect(EMPTY_FILTERED.toLowerCase()).toContain('no species match')
  })
  it('Expand all, and the limit stated as a property, never a list of versions', () => {
    sentenceWith(`**${EXPAND_ALL}** in the table opens every family of the whole classification`)
    const s = sentenceWith('not new enough to skip laying out rows that are off the screen')
    expect(s).toContain('a line under the toolbar says what it needs')
    sentenceWith("The tree's Expand all works on every device")
    expect(PASSAGE).not.toMatch(/iOS \d|macOS \d|Safari \d|Chrom\w+ \d/)
    // The on-screen line is the one that names what is needed.
    expect(expandAllLimit(false)).toContain(REST_OF_TREE_LABEL)
  })
  it('Find reaches set-back birds and branches only while the option is on', () => {
    const s = sentenceWith(`With **${REST_OF_TREE_LABEL}** on it also finds the grayed birds and branches`)
    expect(s).toContain('with it off it finds only what you have recorded')
  })
  it('no sentence calls a bird unseen or never recorded', () => {
    expect(PASSAGE).not.toMatch(/\b(unseen|never recorded|not seen)\b/i)
  })
})

describe('Show the rest of the tree, in ACCESSIBILITY.md (FR-43, QA-37)', () => {
  const A11Y = readFileSync(new URL('../../../ACCESSIBILITY.md', import.meta.url), 'utf8').replace(/\s+/g, ' ')
  const sentence = A11Y.split(/(?<=[.!?])\s+(?=[A-Z*])/).find(x => x.includes('On the Family Tree tab') && x.includes(`**${EXPAND_ALL}**`))
  it('states the withheld Expand all as a property: in the tab order, aria-disabled, inert, its reason read in place', () => {
    expect(sentence, 'ACCESSIBILITY.md has the Family Tree Expand all sentence').toBeTruthy()
    expect(sentence).toContain(`**${REST_OF_TREE_LABEL}**`)
    expect(sentence).toContain('stays in the tab order')
    expect(sentence).toContain('`aria-disabled`')
    expect(sentence).toContain('a click, Enter, or Space does nothing')
    expect(sentence).toContain('the one-line reason under the toolbar')
    expect(sentence).not.toMatch(/iOS \d|macOS \d/)
  })
  it('the tab draws it so: aria-disabled and aria-describedby, never native disabled, on exactly the withheld state', () => {
    const tab = readFileSync(new URL('../components/familyTree/FamilyTreeTab.tsx', import.meta.url), 'utf8')
    expect(tab).toContain('aria-disabled={expandAllWithheld || undefined}')
    expect(tab).toContain('aria-describedby={expandAllWithheld ? limitId : undefined}')
    expect(tab).toContain('onClick={expandAllWithheld ? undefined : expandAll}')
    expect(tab).toMatch(/const expandAllWithheld = model !== null && model\.offList === true && !tableSkipsOffscreenLayout\(\)/)
  })
})

// sci-name-contrast-docs-tauri (ROADMAP, family-rollups-and-tree item 1): the
// statement's Family Tree paragraph, held to the code that draws the tree. It
// reads the paragraph by its opener and asserts it exists before checking it.
describe('the Family Tree\'s keyboard model, in ACCESSIBILITY.md', () => {
  const A11Y_RAW = readFileSync(new URL('../../../ACCESSIBILITY.md', import.meta.url), 'utf8')
  const para = (A11Y_RAW.split('\n\n').find(b => b.startsWith('**The Family Tree.**')) ?? '').replace(/\s+/g, ' ')
  const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
  const diagram = strip(readFileSync(new URL('../components/familyTree/FamilyTreeDiagram.tsx', import.meta.url), 'utf8'))
  const layout = strip(readFileSync(new URL('./familyTreeLayout.ts', import.meta.url), 'utf8'))
  it('the paragraph exists and states the one-stop tree, its keys, the readout and the phone still', () => {
    expect(para, 'ACCESSIBILITY.md has a "**The Family Tree.**" paragraph').not.toBe('')
    expect(para).toContain('the tree itself is the one thing Tab reaches')
    expect(para).toContain('`aria-activedescendant`')
    for (const keys of ['Up and Down', 'Home and End', 'Right opens a closed branch', 'Left moves to the branch above', 'Enter or Space', 'plus and minus zoom in and out, and zero does what **Fit** does']) {
      expect(para, keys).toContain(keys)
    }
    // A selection whose branch has closed (D-114): the statement says where it goes.
    expect(para).toContain('the selection moves to that branch, so the selected item is always one the tree draws')
    expect(para).toContain(`a region named "${READOUT_LABEL}"`)
    expect(para).toContain('it is not a live region')
    expect(para).toContain(`**${OPEN_TREE_LABEL}**`)
    expect(para).not.toMatch(/\b\d+ (tab stops|keys|items)\b/)
  })
  it('the tree draws it so: one role="tree" with the only tab stop and aria-activedescendant, items with no tab stop of their own', () => {
    expect(diagram).toMatch(/role="tree"\s+aria-label=\{TREE_LABEL\}[\s\S]{0,400}aria-activedescendant=[\s\S]{0,300}tabIndex=\{still \? undefined : 0\}/)
    const item = diagram.slice(diagram.indexOf('role="treeitem"'), diagram.indexOf('role="treeitem"') + 900)
    for (const attr of ['aria-level=', 'aria-expanded=', 'aria-selected=', 'aria-setsize=', 'aria-posinset=', 'aria-label=']) expect(item, attr).toContain(attr)
    expect(item).not.toContain('tabIndex')
  })
  it('the keys are the ones the tree acts on, and the readout is a named region with no live semantics', () => {
    expect(layout).toMatch(/const MOVE_KEYS = new Set\(\['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Home', 'End'\]\)/)
    expect(layout).toContain("if (key === '+' || key === '=') return { kind: 'zoom', dir: 1 }")
    expect(layout).toContain("if (key === '-' || key === '_') return { kind: 'zoom', dir: -1 }")
    expect(layout).toContain("if (key === '0') return { kind: 'fit' }")
    const ro = diagram.slice(diagram.indexOf('function Readout('))
    expect(ro).toContain('role="region" aria-label={READOUT_LABEL}')
    expect(ro.slice(0, ro.indexOf('\nfunction ', 10))).not.toMatch(/aria-live|role="status"|role="alert"/)
  })
})
