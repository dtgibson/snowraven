// The all-white pigeon figure (all-white-pigeon-stat; design-spec "Screens /
// Views", schema 8.1 and 8.4): the mark, the label and the pressable number,
// and the in-page panel the number opens. Statistics mounts it as the last item
// of Frivolous Lists; Species Detail mounts it in the Summary card, where it also
// draws the card's padded block so the block keeps one owner across the figure
// coming and going (see `children` below).
//
// Shown only while `fresh && entries.length > 0` (schema 7.4, 8.1). At zero,
// and while the host tab is reloading, it draws nothing of the feature and holds
// no space for it. The stated number, the accessible name's number and the
// panel's count line are all `entries.length`; nothing here counts another way.
//
// Open and close (schema 8.4): `pressed` is one piece of state, `open` is
// `pressed && visible`, and a `pressed` that outlives `visible` is cleared during
// render, so a view that closed for a reason of the data's never springs open
// again by itself (D-37, D-42). Focus stays on the number when the panel opens
// and returns to it from Hide the list. When the figure disappears under the
// user's focus (a file change, a filter that leaves no counted report) focus
// goes to `<main id="sr-main">`, read back, and is never left on <body> (FR-25).

import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { FocusEvent, ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import type { ObservationEntry } from '../types'
import { Button } from './ui/Button'
import { AllWhitePigeonMark } from './AllWhitePigeonMark'
import type { AllWhitePigeonMarkHandle } from './AllWhitePigeonMark'
import { AllWhitePigeonView } from './AllWhitePigeonView'
import { LABEL, ABOUT, numberAccessibleName, numberText } from '../lib/allWhitePigeonCopy'

export interface AllWhitePigeonFigureProps {
  /** `allWhitePigeonReports(scope)`: counted, ordered. The ONLY source of the number. */
  entries: readonly ObservationEntry[]
  /** The host tab's reload has landed for the file now stored (schema 7.4). */
  fresh: boolean
  /** Species Detail: a county or date filter is set (FR-21). Statistics: false. */
  filtered: boolean
  /** The host tab's existing `useHotspotSet()` result. */
  isHotspot: (locId: string | null | undefined) => boolean
  /** Placement and class hooks only; never a branch in what is counted. */
  surface: 'statistics' | 'species-detail'
  /**
   * Species Detail only: the Summary card's identity block (name, scientific
   * name, media and breeding pills). With no figure it is drawn in the card's
   * padded block exactly as it always was (FR-15: the card is unchanged at
   * zero); with a figure, the block becomes the wrapping row of the identity and
   * the figure, and the panel follows the row inside the same card.
   */
  children?: ReactNode
}

/** The Summary card's padded block, as Species Detail has always drawn it. */
const SUMMARY_PAD = { padding: '20px 22px 18px' } as const

export function AllWhitePigeonFigure({ entries, fresh, filtered, isHotspot, surface, children }: AllWhitePigeonFigureProps) {
  const visible = fresh && entries.length > 0
  const [pressed, setPressed] = useState(false)
  const open = pressed && visible
  // React's documented adjustment during render (the useMapFullscreen shape).
  if (pressed && !open) setPressed(false)

  const panelId = `${useId()}-panel-0`
  const numberRef = useRef<HTMLButtonElement>(null)
  const markRef = useRef<AllWhitePigeonMarkHandle>(null)
  // Whether focus was inside what this component draws when it last moved.
  // React fires no blur when a focused element is removed, so this still reads
  // true after the figure has gone.
  const focusInside = useRef(false)
  const wasVisible = useRef(visible)

  // When the figure appears or disappears under the user's focus (a file change,
  // a filter that leaves no counted report), the focused element can be gone,
  // and on Species Detail the identity block is re-parented with it. Focus then
  // goes to <main id="sr-main"> (always present, never inert, the house final
  // fallback); it is never left on <body> (FR-25). Focus that survived the
  // change is left where it is. The component tests read activeElement back.
  useLayoutEffect(() => {
    const had = wasVisible.current
    wasVisible.current = visible
    if (had === visible || !focusInside.current) return
    const active = document.activeElement
    if (active && active !== document.body && active !== document.documentElement) return
    focusInside.current = false
    const main = document.getElementById('sr-main')
    if (!main) return
    main.focus({ preventScroll: true })
  }, [visible])

  const onFocus = () => { focusInside.current = true }
  const onBlur = (e: FocusEvent<HTMLElement>) => {
    const next = e.relatedTarget as Node | null
    if (!next || !e.currentTarget.contains(next)) focusInside.current = false
  }

  const toggle = () => {
    if (open) { setPressed(false); return }
    setPressed(true)
    markRef.current?.play()
  }
  const hide = () => {
    setPressed(false)
    numberRef.current?.focus()
  }

  if (!visible) {
    // Event handlers add nothing to the markup, so this block is byte-identical
    // to the one Species Detail drew before the feature (FR-15).
    if (surface === 'species-detail') {
      return <div className="sr-pad-x-trim" style={SUMMARY_PAD} onFocus={onFocus} onBlur={onBlur}>{children}</div>
    }
    return null
  }

  const n = entries.length
  const number = (
    <Button
      ref={numberRef}
      type="button"
      className="sr-awp-num sr-touch-target"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={numberAccessibleName(n, open)}
      onClick={toggle}
    >
      {numberText(n)}
      <ChevronDown size={16} strokeWidth={2.6} aria-hidden="true" className="sr-awp-num-glyph" />
    </Button>
  )
  const panel = open
    ? <AllWhitePigeonView entries={entries} filtered={filtered} isHotspot={isHotspot} bleed={surface === 'species-detail'} id={panelId} onHide={hide} />
    : null

  if (surface === 'species-detail') {
    // One plain wrapper so focus is tracked across the row and the panel; it
    // carries no class and no style, so it is layout-neutral inside the card.
    return (
      <div onFocus={onFocus} onBlur={onBlur}>
        <div className="sr-sd-summary sr-pad-x-trim">
          <div className="sr-sd-ident">{children}</div>
          <div className="sr-awp sr-awp--species">
            <div className="sr-awp-fig">
              <AllWhitePigeonMark ref={markRef} size="md" />
              <div className="sr-awp-fig-text">
                <p className="sr-awp-label">{LABEL}</p>
                {number}
              </div>
            </div>
          </div>
        </div>
        {panel}
      </div>
    )
  }

  return (
    <div className="sr-awp" onFocus={onFocus} onBlur={onBlur}>
      <div className="sr-awp-fig">
        <AllWhitePigeonMark ref={markRef} size="lg" />
        <div className="sr-awp-fig-text">
          <p className="sr-awp-label">{LABEL}</p>
          <div className="sr-awp-fig-line">
            {number}
            <p className="sr-awp-about">{ABOUT}</p>
          </div>
        </div>
      </div>
      {panel}
    </div>
  )
}
