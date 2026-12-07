// Step 6, Location (first-run-setup-flow schema.md sections 3 and 6.2;
// design-spec.md). Renders from the permission as read and this run's own
// answer (locationReading). The only call site of requestLocationPermission in
// the flow is this step's yes (FR-24, the consent contract); arriving, Back,
// Not now, Skip and finishing call nothing. The request's answer holds no
// coordinate by its type (FR-33), and the body keeps it for the run.

import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { statusLocationReading } from '../../../lib/setup/setupSummary'
import { describeLocationError, refusedLocationError, requestLocationPermission } from '../../../lib/location'
import {
  ALLOW_LOCATION, CONTINUE, LOCATION_NO_POSITION, LOCATION_OFF_LEAD, locationAllowedLead, locationAskItem, locationLede,
  locationKeptItem, locationLaterItem, locationRefusedParagraph, locationWaiting, NOT_NOW, systemName,
} from '../../../lib/setup/setupFlowCopy'
import { Actions, ItemCard, SetupButton, StatusBox } from './parts'

export default function LocationStep(p: SetupStepProps) {
  const { status, kind, ipad, nextLine } = p
  const reading = statusLocationReading(status)
  const system = systemName(kind, ipad)
  const later = locationLaterItem(kind, ipad)
  const lede = <p className="sr-setup-lede">{locationLede(kind)}</p>

  const ask = () => {
    const answered = p.locationAsked()
    void requestLocationPermission().then(answered, () => answered({ failed: { code: 'unavailable' } }))
  }

  if (reading.state === 'not-known' && status.locationPending) {
    const w = locationWaiting(system)
    return (
      <>
        {lede}
        <StatusBox tone="waiting" lead={w.lead}>{w.rest}</StatusBox>
        <Actions><SetupButton primary arrow onClick={p.goForward}>{CONTINUE}</SetupButton></Actions>
        {nextLine}
      </>
    )
  }

  if (reading.state === 'in-place') {
    const already = status.locationRun === null
    return (
      <>
        {lede}
        <StatusBox tone="ok" lead={locationAllowedLead(kind, already)}>{LOCATION_NO_POSITION}</StatusBox>
        <ItemCard items={[later]} />
        <Actions><SetupButton primary arrow onClick={p.goForward}>{CONTINUE}</SetupButton></Actions>
        {nextLine}
      </>
    )
  }

  if (reading.state === 'not-in-place') {
    return (
      <>
        {lede}
        <StatusBox tone="off" lead={LOCATION_OFF_LEAD}>{describeLocationError(refusedLocationError())}</StatusBox>
        <p className="sr-setup-lede">{locationRefusedParagraph(kind, system)}</p>
        <Actions><SetupButton primary arrow onClick={p.goForward}>{CONTINUE}</SetupButton></Actions>
        {nextLine}
      </>
    )
  }

  // Not asked, or a yes answered by a failure that is not a refusal: the
  // not-asked layout, with that failure's sentence above the card (FR-34).
  return (
    <>
      {lede}
      {reading.state === 'not-known' && reading.words && <StatusBox tone="neutral">{reading.words}</StatusBox>}
      <ItemCard items={[locationAskItem(kind, ipad), locationKeptItem(kind), later]} />
      <Actions>
        <SetupButton primary onClick={ask}>{ALLOW_LOCATION}</SetupButton>
        <SetupButton onClick={p.goForward}>{NOT_NOW}</SetupButton>
      </Actions>
      {nextLine}
    </>
  )
}
