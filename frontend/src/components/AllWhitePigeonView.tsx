// The view opened from the all-white pigeon number (all-white-pigeon-stat,
// design-spec "The view: a panel in the page"; schema 8.2, 8.3): the counted
// reports, newest first, each with its date as a checklist link, its place, and
// its whole species comment with the matched phrase underlined.
//
// A panel IN THE PAGE, rendered only while open (so no `inert` is owed): no
// focus trap, no scroll lock, no document listener, no tab-showing read; the
// page is the only thing that scrolls. It never counts for itself: the stated
// number is `entries.length`, the figure's one derivation (FR-17).
//
// Mounted entries are bounded (schema 8.3, D-38): `pageList` mounts the first
// 100 and 100 more per press of Show next, with no Show all, so what is mounted
// is never a function of the file alone. `shown` starts at 100 each time the
// view opens, because the view mounts on open.
//
// The comment is drawn as plain text, whole, never clamped (FR-18). The mark is
// built from the index ranges the rule reports (schema 4.8), by splitting the
// plain string into text and `<mark>` runs at those indices: nothing is parsed,
// decoded or set as HTML, and the runs joined in order are the stored comment.
// Every React key and DOM id here is an index under one useId() prefix, never a
// date, an id or comment text (security.md, v1.0.21).

import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { ObservationEntry } from '../types'
import { Button } from './ui/Button'
import { ChecklistLink } from './ChecklistLink'
import { HotspotLink } from './HotspotLink'
import { formatDate } from '../lib/formatDate'
import { pageList, PAGE_SIZE } from '../lib/pageList'
import { allWhitePhraseRanges } from '../lib/allWhitePigeon'
import type { AllWhiteRange } from '../lib/allWhitePigeon'
import {
  VIEW_HEADING, VIEW_NOTE, SCOPE_SENTENCE, HIDE_LABEL, UNDATED_LABEL,
  entryCountText, shownStatus, showNextLabel,
} from '../lib/allWhitePigeonCopy'

const DATE_STYLE = { fontSize: '0.75rem', fontWeight: 600 } as const
const PLACE_STYLE = { fontSize: '0.75rem', color: 'var(--sr-text-muted)' } as const

/**
 * The comment as alternating text and marked runs. Ranges are taken in order,
 * clamped to the string's length, and one that starts before the previous one
 * ended is skipped: the rule's ranges are disjoint by construction, so that is a
 * guard, not an expected case (a test hands it overlapping ranges directly). The
 * end clamp changes nothing `slice` would not already do, so no test can tell it
 * is there; it keeps `pos` inside the text. At most 2 * ALL_WHITE_MARK_RANGES_MAX + 1 runs.
 */
function commentRuns(text: string, ranges: readonly AllWhiteRange[]): ReactNode[] {
  const runs: ReactNode[] = []
  let pos = 0
  for (const [rawStart, rawEnd] of ranges) {
    const start = Math.min(rawStart, text.length)
    const end = Math.min(rawEnd, text.length)
    if (start < pos || end <= start) continue
    if (start > pos) runs.push(text.slice(pos, start))
    runs.push(<mark key={runs.length} className="sr-awp-hit">{text.slice(start, end)}</mark>)
    pos = end
  }
  if (pos < text.length) runs.push(text.slice(pos))
  return runs
}

const AllWhitePigeonEntry = memo(function AllWhitePigeonEntry({ entry, isHotspot }: {
  entry: ObservationEntry
  isHotspot: (locId: string | null | undefined) => boolean
}) {
  const comment = entry.speciesComments
  // Once per entry per mount, memoized on the comment string: a re-render of the
  // list runs the mark's pass again for no mounted entry (schema 4.8).
  const runs = useMemo(() => commentRuns(comment, allWhitePhraseRanges(comment)), [comment])
  return (
    <li className="sr-awp-entry">
      <div className="sr-awp-meta">
        <ChecklistLink
          submissionId={entry.submissionId}
          label={formatDate(entry.date) || UNDATED_LABEL}
          style={DATE_STYLE}
        />
        <span className="sr-awp-dot" aria-hidden="true">{'\u00b7'}</span>
        <HotspotLink
          locId={entry.locationId}
          name={entry.location}
          isHotspot={isHotspot(entry.locationId)}
          className="sr-wrap-anywhere"
          style={PLACE_STYLE}
        />
      </div>
      <div className="sr-awp-comment sr-wrap-anywhere">{runs}</div>
    </li>
  )
})

export interface AllWhitePigeonViewProps {
  /** The figure's derivation: counted, ordered. The ONLY source of the stated number. */
  entries: readonly ObservationEntry[]
  /** Opened from a Species Detail view with a county or date filter set (FR-21). */
  filtered: boolean
  isHotspot: (locId: string | null | undefined) => boolean
  /** Species Detail draws the panel full-bleed at the foot of the Summary card. */
  bleed: boolean
  /** The id the number's `aria-controls` names. */
  id: string
  /** Hide the list from its foot; the figure returns focus to the number. */
  onHide: () => void
}

export function AllWhitePigeonView({ entries, filtered, isHotspot, bleed, id, onHide }: AllWhitePigeonViewProps) {
  const [shown, setShown] = useState(PAGE_SIZE)
  const page = pageList(entries, shown)
  const listRef = useRef<HTMLUListElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const hideRef = useRef<HTMLButtonElement>(null)
  // The index of the first entry a Show next press revealed, until its focus
  // move has run.
  const revealedFrom = useRef<number | null>(null)

  // After Show next: focus stays on that button while it still exists; when the
  // last page has landed and it is gone, focus moves to the first newly shown
  // entry's first link (its date link, or its place where the id was junk), and
  // to Hide the list if that entry has no link, so focus is never dropped.
  useLayoutEffect(() => {
    const from = revealedFrom.current
    if (from === null) return
    revealedFrom.current = null
    if (nextRef.current) return
    const item = listRef.current?.children.item(from) ?? null
    const link = item?.querySelector<HTMLElement>('a[href]') ?? null
    ;(link ?? hideRef.current)?.focus()
  })

  const remainder = page.nextCount - page.visible.length
  return (
    <div className={`sr-awp-panel${bleed ? ' sr-awp-panel--bleed' : ''}`} id={id} role="region" aria-label={VIEW_HEADING}>
      <div className="sr-awp-panel-head">
        <p className="sr-awp-count">{entryCountText(entries.length)}</p>
        <p className="sr-awp-note">{VIEW_NOTE}</p>
        {filtered && <p className="sr-awp-scope">{SCOPE_SENTENCE}</p>}
      </div>
      <ul role="list" className="sr-awp-list" ref={listRef}>
        {page.visible.map((o, i) => <AllWhitePigeonEntry key={i} entry={o} isHotspot={isHotspot} />)}
      </ul>
      <div className="sr-awp-foot">
        <span className="sr-awp-foot-status">{page.hasMore ? shownStatus(page.visible.length, page.total) : ''}</span>
        {page.hasMore && (
          <Button
            ref={nextRef}
            type="button"
            className="sr-btn-quiet sr-touch-target"
            onClick={() => { revealedFrom.current = page.visible.length; setShown(s => s + PAGE_SIZE) }}
          >
            {showNextLabel(remainder)}
          </Button>
        )}
        <Button ref={hideRef} type="button" className="sr-btn-quiet sr-touch-target" onClick={onHide}>
          {HIDE_LABEL}
        </Button>
      </div>
    </div>
  )
}
