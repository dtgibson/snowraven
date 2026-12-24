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
// on the old one.
//
// A PAGE STILL MOVING (a smooth jump gliding, a flick coasting) IS PUT BACK A
// SECOND TIME, WHEN THE NEXT FRAME STARTS. Chromium runs such a scroll off the
// main thread and adds the distance it covered since the last frame to whatever
// offset the page has when the next one starts, so the reset alone left the new
// tab up to a few hundred px down (decisions.md, D-06). The frame's scroll event
// comes after that distance is in and before any frame callback, so the second
// reset is never drawn and an arrival that scrolls from a frame callback still
// wins. A frame callback of our own would do the same on a quick machine and, on
// a slow one, come late enough to undo a scroll made since.
//
// ONLY while the page was moving: on a still page the offset one frame later
// belongs to whichever arrival set it. And only when the reset moved the page,
// because that is what makes the event certain to come; a listener left waiting
// would take the reader's own next scroll.
import { useEffect, useLayoutEffect, useRef } from 'react'

/** The page counts as moving until it has gone this long with no scroll event. */
const STILL_AFTER_MS = 150

const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })

export function useTabScrollReset(activeTab: string): void {
  const moving = useRef(false)
  useEffect(() => {
    let still: ReturnType<typeof setTimeout> | undefined
    const onScroll = () => {
      moving.current = true
      clearTimeout(still)
      still = setTimeout(() => { moving.current = false }, STILL_AFTER_MS)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      clearTimeout(still)
    }
  }, [])

  const shown = useRef(activeTab)
  useLayoutEffect(() => {
    if (shown.current === activeTab) return
    shown.current = activeTab
    const again = moving.current && window.scrollY !== 0
    toTop()
    if (!again) return
    window.addEventListener('scroll', toTop, { once: true })
    return () => window.removeEventListener('scroll', toTop)
  }, [activeTab])
}
