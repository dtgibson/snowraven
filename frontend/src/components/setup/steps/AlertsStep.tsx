// Step 7, Alerts, on iPhone and iPad (first-run-setup-flow schema.md section
// 11; design-spec.md). The yes is the Settings switch's own action, and native
// asks for the notification permission on the first on, so that is the only
// route by which the flow can raise the prompt (FR-42). The flow sets no
// place, radius, cadence or quiet hours.

import { useEffect, useRef, useState } from 'react'
import { alertsActions, getAlertsState } from '../../../lib/alerts/alertsState'
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { alertsNeeds, allNeedsMet } from '../../../lib/setup/alertsStepNeeds'
import {
  ALERTS_CHECKING, ALERTS_LEDE, ALERTS_ON_LEAD, alertsItems, alertsOnAnnounce, alertsOnRest, alertsWaiting,
  FINE_CHECKING, FINE_NOT_YET, FINE_WILL_CHECK, NEED_LINES, NEED_NAMES, NEEDS_TITLE, NOTIFICATIONS_DENIED,
  TURN_ON_ALERTS, WHAT_A_YES_DOES, type NeedLine,
} from '../../../lib/setup/alertsStepCopy'
import { asLead, CONTINUE, NOT_NOW, systemName } from '../../../lib/setup/setupFlowCopy'
import { readingTone, type ItemReading } from '../../../lib/setup/setupSummary'
import { Actions, BlockTitle, ItemCard, SetupButton, StatusBox, SummaryRow } from './parts'

function keyLine(r: ItemReading): NeedLine {
  if (r.state === 'in-place') return NEED_LINES.keySaved
  if (r.state === 'not-in-place') return NEED_LINES.keyMissing
  // A key on its way from iCloud reads as its sync words, as the backup does (FR-81).
  if (r.state === 'arriving') return { lead: asLead(r.words), rest: '' }
  return NEED_LINES.keyUnknown
}
function backupLine(r: ItemReading): NeedLine {
  if (r.state === 'in-place') return NEED_LINES.backupSaved
  if (r.state === 'not-in-place') return NEED_LINES.backupMissing
  if (r.state === 'arriving') return r.importing ? NEED_LINES.backupImporting : { lead: asLead(r.words), rest: '' }
  return NEED_LINES.backupUnknown
}

export default function AlertsStep(p: SetupStepProps) {
  const { status, nextLine } = p
  const [asking, setAsking] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const a = status.alerts
  const snap = a?.loaded ? a.snapshot : null
  const needs = alertsNeeds(status)
  const met = allNeedsMet(needs)
  const on = snap?.settings.enabled === true
  const notificationsOff = snap?.permissions.notifications === 'denied'
  const system = systemName(p.kind, p.ipad)

  const yes = () => {
    setAsking(true)
    void alertsActions.setEnabled(true).finally(() => {
      if (!mounted.current) return
      setAsking(false)
      const now = getAlertsState().snapshot
      if (now?.settings.enabled) p.announce(alertsOnAnnounce(now.permissions.notifications === 'denied'))
    })
  }

  const needsList = (
    <>
      <BlockTitle id="sr-setup-needs-t">{NEEDS_TITLE}</BlockTitle>
      <div className="sr-setup-card sr-setup-block">
        <ul className="sr-setup-sum" aria-labelledby="sr-setup-needs-t">
          <SummaryRow name={NEED_NAMES.key} tone={readingTone(needs.ebirdKey)} {...keyLine(needs.ebirdKey)} />
          <SummaryRow name={NEED_NAMES.backup} tone={readingTone(needs.ebirdBackup)} {...backupLine(needs.ebirdBackup)} />
          <SummaryRow
            name={NEED_NAMES.place}
            tone={needs.place === 'in-place' ? 'yes' : needs.place === 'not-in-place' ? 'no' : 'unsettled'}
            {...(needs.place === 'in-place' ? NEED_LINES.placeChosen : NEED_LINES.placeNotChosen)}
          />
        </ul>
        <p className="sr-setup-fine">{met ? (on ? FINE_CHECKING : FINE_WILL_CHECK) : FINE_NOT_YET}</p>
      </div>
    </>
  )

  let body
  if (!snap) {
    body = (
      <>
        <StatusBox tone="waiting" lead={ALERTS_CHECKING.lead}>{ALERTS_CHECKING.rest}</StatusBox>
        <Actions><SetupButton primary arrow onClick={p.goForward}>{CONTINUE}</SetupButton></Actions>
      </>
    )
  } else if (asking && !on) {
    const w = alertsWaiting(system)
    body = (
      <>
        <StatusBox tone="waiting" lead={w.lead}>{w.rest}</StatusBox>
        <Actions><SetupButton primary arrow onClick={p.goForward}>{CONTINUE}</SetupButton></Actions>
      </>
    )
  } else if (on) {
    body = (
      <>
        <StatusBox tone="ok" lead={ALERTS_ON_LEAD}>{alertsOnRest(needs.place === 'in-place')}</StatusBox>
        {notificationsOff && <StatusBox tone="off">{NOTIFICATIONS_DENIED}</StatusBox>}
        {needsList}
        <Actions><SetupButton primary arrow onClick={p.goForward}>{CONTINUE}</SetupButton></Actions>
      </>
    )
  } else {
    body = (
      <>
        {notificationsOff && <StatusBox tone="off">{NOTIFICATIONS_DENIED}</StatusBox>}
        <BlockTitle>{WHAT_A_YES_DOES}</BlockTitle>
        <ItemCard items={alertsItems(system)} />
        {needsList}
        <Actions>
          <SetupButton primary onClick={yes}>{TURN_ON_ALERTS}</SetupButton>
          <SetupButton onClick={p.goForward}>{NOT_NOW}</SetupButton>
        </Actions>
      </>
    )
  }

  return (
    <>
      <p className="sr-setup-lede">{ALERTS_LEDE}</p>
      {body}
      {nextLine}
    </>
  )
}
