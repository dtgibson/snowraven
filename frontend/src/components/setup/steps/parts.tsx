// The setup steps' shared pieces (first-run-setup-flow design-spec.md "New
// elements"): the status box, the item card, the numbered how-to, the step
// button, the iCloud line and the summary row. Lazy, with the steps.
// State is never color alone: every box and row has an icon and a bold first
// clause. Icons are aria-hidden.

import type { ReactNode } from 'react'
import { ArrowRight, Circle, CircleCheck, Cloud, ExternalLink, TriangleAlert } from 'lucide-react'
import { Button } from '../../ui/Button'
import { OutboundLink } from '../../OutboundLink'
import { GO_TO_ICLOUD, WAYOUT_LEAD } from '../../../lib/setup/setupFlowCopy'
import type { ReadingTone } from '../../../lib/setup/setupSummary'

export type Tone = 'neutral' | 'note' | 'waiting' | 'ok' | 'off' | 'error'

const TONE_CLASS: Record<Tone, string> = {
  neutral: '', note: '', waiting: '', ok: ' sr-setup-status--ok', off: ' sr-setup-status--off', error: ' sr-setup-status--error',
}

function ToneIcon({ tone }: { tone: Tone }) {
  if (tone === 'waiting') return <span className="sr-setup-dash" aria-hidden="true" />
  const Icon = tone === 'ok' ? CircleCheck : tone === 'note' ? Cloud : tone === 'off' || tone === 'error' ? TriangleAlert : Circle
  return <Icon size={16} strokeWidth={2} aria-hidden="true" className="sr-setup-icon" />
}

/** One line of state with an icon and a bold first clause. */
export function StatusBox({ tone, lead, children }: { tone: Tone; lead?: string; children?: ReactNode }) {
  return (
    <div className={'sr-setup-status is-new' + TONE_CLASS[tone]}>
      <ToneIcon tone={tone} />
      <p className="sr-setup-min0">
        {lead && <strong>{lead}</strong>}
        {lead && children ? ' ' : null}
        {children}
      </p>
    </div>
  )
}

export function BlockTitle({ id, children }: { id?: string; children: ReactNode }) {
  return <h2 className="sr-setup-block-title" id={id}>{children}</h2>
}

/** A card of titled items (the Settings dialog-note register). */
export function ItemCard({ items, intro, fine }: {
  items: { lead: ReactNode; text: ReactNode }[]
  intro?: ReactNode
  fine?: ReactNode
}) {
  return (
    <div className="sr-setup-card sr-setup-block">
      {intro && <p className="sr-setup-item sr-setup-item-text">{intro}</p>}
      {items.map((it, i) => (
        <div className="sr-setup-item" key={i}>
          <p className="sr-setup-item-lead">{it.lead}</p>
          <p className="sr-setup-item-text">{it.text}</p>
        </div>
      ))}
      {fine && <p className="sr-setup-fine">{fine}</p>}
    </div>
  )
}

/** Numbered steps; labelled by the block title when one is given. */
export function HowTo({ lines, labelledBy }: { lines: ReactNode[]; labelledBy?: string }) {
  return (
    <ol className="sr-setup-how" aria-labelledby={labelledBy}>
      {lines.map((line, i) => (
        <li key={i}>
          <span className="n" aria-hidden="true">{i + 1}</span>
          <div className="sr-setup-min0">{line}</div>
        </li>
      ))}
    </ol>
  )
}

export function SetupLink({ href, children }: { href: string; children: string }) {
  return (
    <OutboundLink href={href} className="sr-setup-link">
      {children}
      <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
    </OutboundLink>
  )
}

/** The step's own action, in the larger register. */
export function SetupButton({ primary, arrow, onClick, children, ...rest }: {
  primary?: boolean
  arrow?: boolean
  onClick?: () => void
  children: ReactNode
  disabled?: boolean
  'aria-busy'?: boolean
  'aria-disabled'?: boolean
  'aria-describedby'?: string
  id?: string
}) {
  return (
    <Button
      type="button"
      className={'sr-setup-btn' + (primary ? ' sr-setup-btn--primary' : '')}
      onClick={onClick}
      {...rest}
    >
      {children}
      {arrow && <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />}
    </Button>
  )
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="sr-setup-actions">{children}</div>
}

/** The iCloud line (FR-78, FR-83) and, where offered, the detour's action (FR-82). */
export function Wayout({ text, onGo }: { text: string; onGo: (() => void) | null }) {
  return (
    <div className="sr-setup-wayout">
      <p className="sr-setup-item-text"><strong>{WAYOUT_LEAD}</strong> {text}</p>
      {onGo && (
        <Button type="button" className="sr-btn-quiet" onClick={onGo}>{GO_TO_ICLOUD}</Button>
      )}
    </div>
  )
}

export function SummaryRow({ name, tone, lead, rest }: { name: string; tone: ReadingTone; lead: string; rest: string }) {
  return (
    <li data-state={tone}>
      {tone === 'unsettled'
        ? <span className="sr-setup-dash" aria-hidden="true" />
        : tone === 'yes'
          ? <CircleCheck size={16} strokeWidth={2} aria-hidden="true" className="sr-setup-icon" />
          : <Circle size={16} strokeWidth={2} aria-hidden="true" className="sr-setup-icon" />}
      <div className="sr-setup-min0">
        <p className="sr-setup-sum-name">{name}</p>
        <p className="sr-setup-sum-state">
          {lead && <b>{lead}</b>}
          {lead && rest ? ' ' : null}
          {rest}
        </p>
      </div>
    </li>
  )
}
