// The all-white pigeon mark (all-white-pigeon-stat, design-spec "The mark" and
// "Motion Spec"; schema section 10): a white pigeon standing in an amber sun
// with twelve rays, inline SVG drawn by the app. Decorative: aria-hidden, not
// focusable, `pointer-events: none` (from `.sr-awp-mark`), in a box of fixed
// size, so neither its arrival nor its play moves anything.
//
// THE STILL FRAME IS THE BASE STYLE. Every keyframe set in globals.css animates
// from other values to the base, so with no animation the finished drawing is
// what shows. A play is `.sr-awp-mark--play` on the svg; the rays' animation is
// the last to end (200 ms + 2,400 ms), and its `animationend` removes the class
// (component state, no timer).
//
// What starts a play, and nothing else does (design-spec, D-61, D-63):
//  1. The mark coming into view, once per mount: one IntersectionObserver,
//     created when the mark mounts and disconnected the first time it reports
//     the mark wholly clear of the phone's bottom bar, and on unmount. A mark in
//     a hidden tab (`display: none`) never intersects, so this is tied to the tab
//     showing by construction, and it installs no scroll listener.
//  2. `play()` through the ref, which the figure calls on each press that OPENS
//     the view. A play already running restarts from its beginning: the drawing
//     sits under a keyed fragment, so a new play remounts the animated parts.
// Under `prefers-reduced-motion: reduce` neither the observer nor the class is
// ever created, and the stylesheet also sets `animation: none` on every part.

import { Fragment, forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { AnimationEvent } from 'react'
import { prefersReducedMotion } from '../lib/scroll'

export interface AllWhitePigeonMarkHandle {
  /** Start one finite play (a no-op under reduced motion). */
  play: () => void
}

/**
 * The observer's threshold: the whole mark, so a play starts only when the mark
 * is clear of the bottom bar (the root margin below takes the bar off the
 * viewport). The callback accepts a ratio a hair under 1 so a fractional pixel
 * of rounding never leaves a fully visible mark unplayed. Measured in the built
 * app (all-white-pigeon-stat decisions.md, D-66).
 */
const MARK_IN_VIEW_THRESHOLD = 1
const MARK_IN_VIEW_ACCEPT = 0.99

/**
 * The phone bottom bar's height, published on <html> as `--sr-navbar-h` by
 * TabNav (0px on every density but the phone's). Read once, when the observer
 * is created. A non-finite or negative reading is 0, never a negative margin.
 */
function bottomBarPx(): number {
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return 0
  const raw = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue('--sr-navbar-h'))
  return Number.isFinite(raw) && raw > 0 ? Math.ceil(raw) : 0
}

export const AllWhitePigeonMark = forwardRef<AllWhitePigeonMarkHandle, { size: 'lg' | 'md' }>(
  function AllWhitePigeonMark({ size }, ref) {
    const svgRef = useRef<SVGSVGElement>(null)
    // `gen` keys the drawing, so each play is a fresh set of animated parts;
    // `on` is whether the playing class is set.
    const [play, setPlay] = useState({ on: false, gen: 0 })

    const start = useCallback(() => {
      if (prefersReducedMotion()) return
      setPlay(p => ({ on: true, gen: p.gen + 1 }))
    }, [])
    useImperativeHandle(ref, () => ({ play: start }), [start])

    useEffect(() => {
      const el = svgRef.current
      if (!el || typeof IntersectionObserver !== 'function' || prefersReducedMotion()) return
      const io = new IntersectionObserver(
        list => {
          if (list.some(e => e.isIntersecting && e.intersectionRatio >= MARK_IN_VIEW_ACCEPT)) {
            io.disconnect()
            start()
          }
        },
        { threshold: MARK_IN_VIEW_THRESHOLD, rootMargin: `0px 0px -${bottomBarPx()}px 0px` },
      )
      io.observe(el)
      return () => io.disconnect()
    }, [start])

    const onAnimationEnd = (e: AnimationEvent<SVGSVGElement>) => {
      if (e.animationName === 'sr-awp-rays') setPlay(p => (p.on ? { on: false, gen: p.gen } : p))
    }

    const className = `sr-awp-mark${size === 'md' ? ' sr-awp-mark--md' : ''}${play.on ? ' sr-awp-mark--play' : ''}`
    return (
      <svg
        ref={svgRef}
        className={className}
        viewBox="0 0 64 64"
        aria-hidden="true"
        focusable="false"
        onAnimationEnd={onAnimationEnd}
      >
        <Fragment key={play.gen}>
          <g className="sr-awp-rays">
            <line x1="54.02" y1="37.90" x2="60.98" y2="39.76" /><line x1="48.12" y1="48.12" x2="50.95" y2="50.95" />
            <line x1="37.90" y1="54.02" x2="39.76" y2="60.98" /><line x1="26.10" y1="54.02" x2="25.06" y2="57.89" />
            <line x1="15.88" y1="48.12" x2="10.79" y2="53.21" /><line x1="9.98" y1="37.90" x2="6.11" y2="38.94" />
            <line x1="9.98" y1="26.10" x2="3.02" y2="24.24" /><line x1="15.88" y1="15.88" x2="13.05" y2="13.05" />
            <line x1="26.10" y1="9.98" x2="24.24" y2="3.02" /><line x1="37.90" y1="9.98" x2="38.94" y2="6.11" />
            <line x1="48.12" y1="15.88" x2="53.21" y2="10.79" /><line x1="54.02" y1="26.10" x2="57.89" y2="25.06" />
          </g>
          <circle className="sr-awp-sun" cx="32" cy="32" r="19" />
          <g className="sr-awp-bird">
            <path className="sr-awp-feet" d="M32.2 43.4V46.6H34.5M36.7 43V46.6H39" />
            <path className="sr-awp-body" d="M36.6 24.2C34.8 27.4 30.6 28.2 26.8 30.2C23 32.2 20 35.6 16.4 40.4L18.8 43.2C21.6 42 24.4 42 27.2 42.8C31.4 44.4 37 43.8 40.6 40.8C44.6 37.4 46 32 43.8 27.4C43.2 25.8 42.8 24.8 42.6 23.6Z" />
            <path className="sr-awp-wing" d="M19.6 39.8C24.8 35.8 29.4 32.5 33.6 31.4C37.6 30.4 40.4 32.6 39 35.4C37.2 38.9 29.4 40.7 19.6 39.8Z" />
            <g className="sr-awp-head">
              <circle className="sr-awp-body" cx="39.8" cy="22.2" r="4.3" />
              <path className="sr-awp-body" d="M43.5 20.8L47 22.8L43.5 24.1Z" />
              <circle className="sr-awp-eye" cx="41" cy="21.4" r="0.95" />
            </g>
          </g>
        </Fragment>
      </svg>
    )
  },
)
