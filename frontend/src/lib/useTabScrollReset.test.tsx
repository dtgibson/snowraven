// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { StrictMode, useEffect } from 'react'
import { useTabScrollReset } from './useTabScrollReset'

// WHEN the reset runs, and what it runs before. Where the page then lands is a
// layout question, measured in website/tools/verify/verify-tab-scroll.mjs.
const calls: unknown[] = []
beforeEach(() => {
  calls.length = 0
  vi.stubGlobal('scrollTo', (o: unknown) => { calls.push(o) })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const TOP = { top: 0, left: 0, behavior: 'instant' }

/** A tab whose arrival scrolls to its own target from a passive effect, as Species Detail's does. */
function Arrival({ on }: { on: boolean }) {
  useEffect(() => { if (on) calls.push('arrival') }, [on])
  return null
}
function Shell({ tab }: { tab: string }) {
  useTabScrollReset(tab)
  return <Arrival on={tab === 'species-detail'} />
}

describe('useTabScrollReset', () => {
  it('leaves the page alone on first mount and when the same tab renders again', () => {
    const { rerender } = render(<StrictMode><Shell tab="weather" /></StrictMode>)
    rerender(<StrictMode><Shell tab="weather" /></StrictMode>)
    expect(calls).toEqual([])
  })

  it('goes to the top once, instantly, per change of tab, the way back included', () => {
    const { rerender } = render(<Shell tab="weather" />)
    rerender(<Shell tab="statistics" />)
    rerender(<Shell tab="statistics" />)
    expect(calls).toEqual([TOP])
    rerender(<Shell tab="weather" />)
    expect(calls).toEqual([TOP, TOP])
  })

  it('runs before a scroll the arriving tab makes from a passive effect', () => {
    const { rerender } = render(<Shell tab="weather" />)
    rerender(<Shell tab="species-detail" />)
    expect(calls).toEqual([TOP, 'arrival'])
  })

  // Chromium adds the glide's last frame to the offset AFTER the reset (D-06),
  // and the scroll event that says so opens the next frame.
  describe('while the page is still moving', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      vi.stubGlobal('scrollY', 2000)
    })
    afterEach(() => { vi.useRealTimers() })
    const scrolled = () => window.dispatchEvent(new Event('scroll'))

    it('goes to the top once more when the next frame opens, and leaves later scrolls alone', () => {
      const { rerender } = render(<Shell tab="weather" />)
      scrolled()
      rerender(<Shell tab="statistics" />)
      expect(calls).toEqual([TOP])
      scrolled()
      expect(calls).toEqual([TOP, TOP])
      scrolled()
      expect(calls).toEqual([TOP, TOP])
    })

    it('leaves the next frame alone once the page has been still', () => {
      const { rerender } = render(<Shell tab="weather" />)
      scrolled()
      vi.advanceTimersByTime(150)
      rerender(<Shell tab="species-detail" />)
      scrolled()
      expect(calls).toEqual([TOP, 'arrival'])
    })

    it('waits for no event when the page was already at its top', () => {
      vi.stubGlobal('scrollY', 0)
      const { rerender } = render(<Shell tab="weather" />)
      scrolled()
      rerender(<Shell tab="statistics" />)
      scrolled()
      expect(calls).toEqual([TOP])
    })
  })
})
