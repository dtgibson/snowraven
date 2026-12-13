// Slashes and spuhs UI (spuh-and-slash-reports): the third control in Species
// Detail's taxonomy tools row, with its full-backup list panel, and the
// per-species "Potential Slash Reports" figure. Both render only in the merged
// view, in the ready state, with the slash-and-spuh record loaded; the parent
// gates them (schema.md section 11.2).
//
// Every value derives in lib/taxonomySlashSpuh.ts and every string comes from
// lib/taxonomySlashSpuhCopy.ts; these components only place them. Colors are
// --sr-* tokens only; layout, hover, open states and motion live in
// globals.css (.sr-ssx-* shared with the two neighbor controls, .sr-ssp-* for
// the panel's own parts, .sr-psf-* for the figure), where the global
// prefers-reduced-motion block collapses every animation.
//
// IDS. Only `useId()` is used, with fixed suffixes for the two group labels, so
// no id or IDREF is built from a name out of the backup (security.md, v1.0.21).
// React keys are indexes. Species Detail is under no byte-for-byte markup
// fixture, so the added `useId()` renumbers nothing a test pins (schema 12.6).
//
// MARKER. Each node this feature adds to the page carries `data-sls`, so the
// removal-equals-absence test can take the feature away from a render and
// compare what is left with a render that never had it (schema 12.6, item 2).

import { Button } from '../ui/Button'
import { useId, useRef, useState } from 'react'
import { ChevronDown, CircleSlash, Slash } from 'lucide-react'
import { BirdName } from '../BirdName'
import { PanelSlot, SectionCard, SectionHead } from './ui'
import { slashBreaksAllowed, type ListEntry, type PotentialFigure, type SlashSpuhList } from '../../lib/taxonomySlashSpuh'
import {
  CONTROL_LABEL, EMPTY_LINE, FIGURE_NOTE, FIGURE_TITLE, FILTERED_LINE, GROUP_SLASHES, GROUP_SPUHS,
  MARK_UNRECOGNIZED, PANEL_HEAD, UNRECOGNIZED_NOTE,
  figureTotalParts, nameCountLabel, omittedLine, reportCountLabel,
} from '../../lib/taxonomySlashSpuhCopy'

// ── The control + list panel ────────────────────────────────────────────────

function Group({ labelId, label, entries, selectedSpecies, onPick }: {
  labelId: string
  label: string
  entries: readonly ListEntry[]
  selectedSpecies: string | null
  onPick: (name: string) => void
}) {
  // A group with no entries is not rendered, label included (FR-16).
  if (entries.length === 0) return null
  return (
    <>
      <div className="sr-ssp-group-label">
        <span className="sr-ssp-group-name" id={labelId}>{label}</span>
        {/* Outside the id element, so the list's name is the group's word. */}
        <span className="sr-ssp-group-n">{nameCountLabel(entries.length)}</span>
      </div>
      <ul className="sr-ssx-list" aria-labelledby={labelId}>
        {entries.map((entry, i) => (
          <li key={i}>
            <Button
              type="button"
              className="sr-sl-row sr-ssp-row"
              aria-current={entry.name === selectedSpecies ? 'true' : undefined}
              onClick={() => onPick(entry.name)}
            >
              {/* BirdName's non-link form: the whole row is one button, so a
                  nested link would be interactive-inside-interactive. The
                  slash breaks are capped (one <wbr> per slash; security L-1):
                  a name of more slashes than a published slash can hold wraps
                  through the row's overflow-wrap instead. */}
              <span className="sr-sl-row-name">
                <BirdName commonName={entry.name} breakAfterSlash={slashBreaksAllowed(entry.name)} />
              </span>
              <span className="sr-ssx-row-count sr-ssp-row-count">{reportCountLabel(entry.reports)}</span>
              {entry.unrecognizedReports > 0 && (
                <span className="sr-lin-mark sr-lin-mark--cannot sr-ssp-mark">
                  <CircleSlash className="sr-lin-cannot-glyph" strokeWidth={2.4} aria-hidden="true" />
                  {MARK_UNRECOGNIZED}
                </span>
              )}
            </Button>
          </li>
        ))}
      </ul>
    </>
  )
}

export function SlashSpuhControl({ list, selectedSpecies, onPick, panelHost }: {
  list: SlashSpuhList
  /** The page's selected species (merged-view key), for aria-current. */
  selectedSpecies: string | null
  /** Selects through the page's own path, Show all forms on, then brings the
   *  detail region into view and focuses it (FR-22, FR-23). */
  onPick: (name: string) => void
  /** The shared panel host after the taxonomy tools row (see PanelSlot). */
  panelHost: HTMLElement | null
}) {
  // Component state only: collapsed on every visit, never stored (FR-13).
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      e.stopPropagation()
      setOpen(false)
      toggleRef.current?.focus()
    }
  }

  // Focus goes to the toggle before the page moves it on, synchronously, so it
  // is never on a removed row while the host's frame callback is pending
  // (schema 9.1). The host then focuses the detail region.
  const pick = (name: string) => {
    setOpen(false)
    toggleRef.current?.focus()
    onPick(name)
  }

  return (
    // .sr-ctl-row: the same phone-tier control sizing as the two neighbors, so
    // the three chips read at one size (globals.css).
    <div className="sr-ctl-row" onKeyDown={handleKeyDown} data-sls="">
      <Button
        ref={toggleRef}
        type="button"
        className="sr-ssx-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
      >
        <span className="sr-ssx-tile" aria-hidden="true">
          <Slash size={12} strokeWidth={2.2} />
        </span>
        <span className="sr-ssx-label">{CONTROL_LABEL}</span>
        {/* The count is the length of the SAME arrays the list renders (FR-14). */}
        <span className="sr-ssx-count">{nameCountLabel(list.count)}</span>
        <ChevronDown size={13} strokeWidth={2.2} className="sr-ssx-caret" aria-hidden="true" />
      </Button>

      {/* Conditionally RENDERED, never CSS-collapsed: no closed subtree, so no
          `inert` is owed (FR-15). */}
      {open && (
        <PanelSlot host={panelHost}>
          <div className="sr-ssx-panel sr-ssp-panel" id={panelId} data-sls="">
            {list.count === 0 ? (
              // The empty panel is the one line alone, in the head's register
              // (FR-21, decisions.md D-10).
              <div className="sr-ssx-panel-head sr-ssp-head">{EMPTY_LINE}</div>
            ) : (
              <>
                <div className="sr-ssx-panel-head sr-ssp-head">{PANEL_HEAD}</div>
                <Group
                  labelId={`${panelId}-slashes`}
                  label={GROUP_SLASHES}
                  entries={list.slashes}
                  selectedSpecies={selectedSpecies}
                  onPick={pick}
                />
                <Group
                  labelId={`${panelId}-spuhs`}
                  label={GROUP_SPUHS}
                  entries={list.spuhs}
                  selectedSpecies={selectedSpecies}
                  onPick={pick}
                />
                {(list.hasUnrecognized || list.omittedReports > 0) && (
                  <div className="sr-ssp-foot">
                    {list.hasUnrecognized && (
                      <p className="sr-ssp-foot-line">
                        <CircleSlash className="sr-ssp-foot-glyph" strokeWidth={2.4} aria-hidden="true" />
                        <span>{UNRECOGNIZED_NOTE}</span>
                      </p>
                    )}
                    {list.omittedReports > 0 && (
                      <p className="sr-ssp-foot-line">
                        <span className="sr-ssp-foot-spacer" aria-hidden="true" />
                        <span>{omittedLine(list.omittedReports)}</span>
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </PanelSlot>
      )}
    </div>
  )
}

// ── The figure ──────────────────────────────────────────────────────────────

export function PotentialSlashFigure({ figure, onOpenSlash }: {
  figure: PotentialFigure
  /** The same handler as a list pick: opens the slash on this page. */
  onOpenSlash: (name: string) => void
}) {
  return (
    <div data-sls="">
      <SectionCard>
        <SectionHead icon={<Slash size={14} strokeWidth={2.2} />} title={FIGURE_TITLE} />
        <div className="sr-pad-x-trim sr-psf-pad">
          {figure.state === 'reports' ? (
            <>
              {/* The number and its noun at two sizes; the space between the
                  spans keeps the text reading "{n} reports" once, while the
                  flex gap sets the visual space (design-spec section 10). */}
              <div className="sr-psf-total">
                <span className="sr-psf-num">{figureTotalParts(figure.total).num}</span>{' '}
                <span className="sr-psf-unit">{figureTotalParts(figure.total).unit}</span>
              </div>
              <p className="sr-psf-note">{FIGURE_NOTE}</p>
              <ul className="sr-psf-list">
                {figure.lines.map((line, i) => (
                  <li key={i} className="sr-psf-line">
                    {/* No taxonCode, so no site marks (PRD, out of scope). A
                        line's name is a record slash, so the cap never removes
                        its breaks; it is applied here too so the rule holds at
                        every site this feature draws a name with them. */}
                    <span className="sr-psf-name">
                      <BirdName
                        commonName={line.name}
                        hasEntry
                        onOpenSpecies={onOpenSlash}
                        breakAfterSlash={slashBreaksAllowed(line.name)}
                      />
                    </span>
                    <span className="sr-psf-count">{reportCountLabel(line.reports)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="sr-lin-empty">{FILTERED_LINE}</div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
