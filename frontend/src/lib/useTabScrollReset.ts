// A tab opens at its top. Every tab stays mounted and is hidden with
// `display: none`, so they all share the window's one scroll offset, and without
// this a tab opened wherever the last one had been left.
//
// Keyed on the active tab CHANGING, in the one place every route into a switch
// ends (the nav, Search, a link from another tab, Go to Settings, a widget link),
// so no route has to remember it, and pressing the tab already showing or jumping
// within a tab moves nothing.
//
// A LAYOUT EFFECT, never a passive one or a timer: some arrivals scroll to a
// target of their own (a species opened from another tab, a hotspot report, a
// Family Tree reveal), all of them from a passive effect, a frame callback or a
// later commit. Running first is what lets those win.
//
// `behavior: 'instant'` because it is a new page to the reader, not a movement
// on the old one. KNOWN LIMIT: a tab changed while a smooth jump is still gliding
// can open up to about 140px down in Chromium, which applies the frame of the
// glide already under way after this has run (decisions.md, D-06).
import { useLayoutEffect, useRef } from 'react'

export function useTabScrollReset(activeTab: string): void {
  const shown = useRef(activeTab)
  useLayoutEffect(() => {
    if (shown.current === activeTab) return
    shown.current = activeTab
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [activeTab])
}
