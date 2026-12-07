// @vitest-environment jsdom
// The needed and optional marks (first-run-setup-flow schema.md section 3,
// FR-72, FR-73; QA-75). Delivery rows compare what renders to the two copy
// constants; ONE content row holds the constants to the words the design
// chose, written as literals here. A source row holds that the two words are
// rendered by NeedMark alone, so nothing else in the flow can mark an item
// needed, and that the rail's lowercase word sits behind isEssential.

import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { NeedMark } from './NeedMark'
import WelcomeStep from './steps/WelcomeStep'
import { isEssential, SETUP_STEPS, type SetupItemId } from '../../lib/setup/setupSteps'
import { NEEDED, NEEDED_LOWER, OPTIONAL } from '../../lib/setup/setupFlowCopy'
import { readSource, shippedSourceFiles, stripComments } from '../../test/sourceScan'
import { stepProps } from '../../test/setupStepHarness'

afterEach(cleanup)

const ITEMS: SetupItemId[] = ['ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'alerts', 'icloud-sync', 'key-sync']

describe('the mark (delivery)', () => {
  it('each item\'s mark equals isEssential for it', () => {
    for (const item of ITEMS) {
      const { container, unmount } = render(<NeedMark item={item} />)
      expect(container.textContent, item).toBe(isEssential(item) ? NEEDED : OPTIONAL)
      unmount()
    }
  })

  it('is text in the accessibility tree, never color alone, and not interactive', () => {
    render(<><NeedMark item="ebird-backup" /><NeedMark item="ml-export" /></>)
    const needed = screen.getByText(NEEDED)
    const optional = screen.getByText(OPTIONAL)
    for (const el of [needed, optional]) {
      expect(el.closest('[aria-hidden="true"]')).toBeNull()
      expect(el.tagName).toBe('SPAN')
      expect(el.getAttribute('role')).toBeNull()
      expect(el.hasAttribute('tabindex')).toBe(false)
    }
  })

  it('the welcome list shows the same two words, and only the two essentials as needed', () => {
    render(<WelcomeStep {...stepProps({ steps: SETUP_STEPS })} />)
    const marks = Array.from(document.querySelectorAll('.sr-setup-tag')).map(el => el.textContent)
    expect(marks.length).toBe(SETUP_STEPS.filter(s => s.covers.length > 0).length)
    expect(new Set(marks)).toEqual(new Set([NEEDED, OPTIONAL]))
    expect(marks.filter(m => m === NEEDED).length).toBe(2)
  })

  it('the rail\'s lowercase word is the needed word, lowercased', () => {
    expect(NEEDED_LOWER).toBe(NEEDED.toLowerCase())
  })
})

describe('the mark (content)', () => {
  it('the two words are the design\'s', () => {
    expect([NEEDED, OPTIONAL]).toEqual(['Needed', 'Optional'])
  })
})

describe('nothing but NeedMark renders the two words (source row)', () => {
  const setupFiles = shippedSourceFiles().filter(f => f.startsWith('components/setup/') || f.startsWith('lib/setup/'))
  const strip = (rel: string) => stripComments(readSource(rel), rel.endsWith('.tsx'))

  it('the strip is proven: a word named only in a comment is not counted', () => {
    const fixture = '// uses NEEDED here\n/* and OPTIONAL */\nconst x = 1\n'
    expect(/\bNEEDED\b|\bOPTIONAL\b/.test(stripComments(fixture, false))).toBe(false)
    expect(/\bNEEDED\b/.test(fixture)).toBe(true)
  })

  it('NEEDED and OPTIONAL are read only by NeedMark (and defined in the copy module)', () => {
    expect(setupFiles.length).toBeGreaterThan(5)
    const readers = setupFiles.filter(f => /\b(NEEDED|OPTIONAL)\b(?!_)/.test(strip(f)))
    expect(readers.sort()).toEqual(['components/setup/NeedMark.tsx', 'lib/setup/setupFlowCopy.ts'])
  })

  it('the mark class is drawn only by NeedMark', () => {
    const drawers = setupFiles.filter(f => /sr-setup-tag/.test(strip(f)))
    expect(drawers).toEqual(['components/setup/NeedMark.tsx'])
  })

  it('the rail\'s lowercase word is rendered only behind isEssential', () => {
    const body = strip('components/setup/SetupFlowBody.tsx')
    const uses = body.split('\n').filter(l => /\bNEEDED_LOWER\b/.test(l) && !/^\s*(import|[A-Za-z_, ]+,\s*$)/.test(l) && /</.test(l))
    expect(uses.length).toBe(1)
    expect(uses[0]).toMatch(/isEssential\(item\)\s*&&/)
  })
})
