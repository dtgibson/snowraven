// Step 8, iCloud Sync, on the Mac, iPhone and iPad (first-run-setup-flow
// schema.md sections 6.4 and 6.6; design-spec.md). The yes is the Settings
// action ("Turn on" in Settings' note calls icloudActions.enable), and the
// Sync API keys yes is icloudActions.enableKeys, offered only once iCloud Sync
// is on (FR-37). This step holds the only call site of each in the flow.
// Everything renders from the store, never from a promise settling: a yes that
// lands while another check runs is handed that check's outcome.

import { useEffect, useRef, useState } from 'react'
import { getICloudState, icloudActions } from '../../../lib/icloud/icloudState'
import {
  AVAILABILITY_NOTES, devName, ENABLE_KEYS_FINE, enableKeysNoteItems, enableNoteItems, ICS_DESCRIPTION,
  KEY_SWITCH_REASON_FILE_SYNC_OFF,
} from '../../../lib/icloud/icloudCopy'
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { icloudSyncOfferable, keySyncYesOperable } from '../../../lib/setup/setupSummary'
import {
  BEFORE_YOU_TURN_IT_ON, CONTINUE, ICLOUD_ON_LEAD, ICLOUD_TURNING_ON, ICLOUD_UNAVAILABLE_AFTER,
  ICLOUD_UNAVAILABLE_AFTER_OTHER, ICLOUD_UNAVAILABLE_LEAD, icloudChecking, icloudFileSentence, icloudKeySentence,
  icloudOnAnnounce, icloudOnWhat, NOT_NOW, SYNC_KEYS_ON_LEAD, SYNC_KEYS_TEXT, SYNC_KEYS_TITLE, SYNC_KEYS_TOO,
  syncKeysOnRest, TURN_ON_ICLOUD, TURN_ON_SYNC_KEYS,
} from '../../../lib/setup/setupFlowCopy'
import { Actions, BlockTitle, ItemCard, SetupButton, StatusBox } from './parts'

function Conditional({ s }: { s: { before: string; strong: string; after: string } }) {
  return <StatusBox tone="note">{s.before}<strong>{s.strong}</strong>{s.after}</StatusBox>
}

export default function ICloudStep(p: SetupStepProps) {
  const { status, here, filesInRun, keysInRun, nextLine } = p
  const ics = status.ics
  const [turningOn, setTurningOn] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const files = status.files
  const slots = (['ebird', 'ml'] as const)
  const wentUp = slots.filter(s => filesInRun.has(s) && ics.slots[s]?.fromThisDevice === true)
  const arrivedViews = slots.filter(s => files?.[s] && ics.slots[s] && ics.slots[s]?.fromThisDevice === false && ics.slots[s]?.origin)
  const arrivedFromOrigin = arrivedViews.length > 0 ? ics.slots[arrivedViews[0]]?.origin : undefined
  const keyArrival = (['ebird', 'openweather'] as const)
    .map(k => ics.keySlots[k])
    .find(v => v && v.fromThisDevice === false && v.origin)

  const turnOn = () => {
    setTurningOn(true)
    void icloudActions.enable().finally(() => {
      if (!mounted.current) return
      setTurningOn(false)
      const now = getICloudState()
      if (now.syncEnabled) {
        const anyArrived = slots.some(s => now.slots[s]?.fromThisDevice === false)
        p.announce(icloudOnAnnounce(anyArrived))
      }
    })
  }
  const turnOnKeys = () => {
    if (!keySyncYesOperable(status)) return
    void icloudActions.enableKeys().finally(() => {
      if (mounted.current && getICloudState().keySyncEnabled) p.announce(SYNC_KEYS_ON_LEAD)
    })
  }

  const lede = <p className="sr-setup-lede">{ICS_DESCRIPTION}</p>
  const forwardOnly = (
    <Actions><SetupButton primary arrow onClick={p.goForward}>{CONTINUE}</SetupButton></Actions>
  )

  // Still finding out whether iCloud can be used: no yes (FR-38).
  if (!ics.syncEnabled && ics.availability === 'unknown') {
    const c = icloudChecking(here)
    return <>{lede}<StatusBox tone="waiting" lead={c.lead}>{c.rest}</StatusBox>{forwardOnly}{nextLine}</>
  }

  // Known to be unavailable: Settings' own reason, and no yes.
  if (!ics.syncEnabled && ics.availability !== 'available' && ics.availability !== 'unknown') {
    const after = ics.availability === 'not-signed-in' ? ICLOUD_UNAVAILABLE_AFTER : ICLOUD_UNAVAILABLE_AFTER_OTHER
    return (
      <>
        {lede}
        <StatusBox tone="off" lead={ICLOUD_UNAVAILABLE_LEAD}>{AVAILABILITY_NOTES[ics.availability]}</StatusBox>
        <p className="sr-setup-lede">{after}</p>
        {forwardOnly}
        {nextLine}
      </>
    )
  }

  if (!ics.syncEnabled && turningOn) {
    return <>{lede}<StatusBox tone="waiting" lead={ICLOUD_TURNING_ON.lead}>{ICLOUD_TURNING_ON.rest}</StatusBox>{forwardOnly}{nextLine}</>
  }

  // Available, off.
  if (!ics.syncEnabled) {
    return (
      <>
        {lede}
        {icloudSyncOfferable(status) && filesInRun.size > 0 && <Conditional s={icloudFileSentence(here)} />}
        <BlockTitle>{BEFORE_YOU_TURN_IT_ON}</BlockTitle>
        <ItemCard items={enableNoteItems(here)} />
        {keysInRun.size > 0 && <Conditional s={icloudKeySentence(here)} />}
        <div className="sr-setup-card sr-setup-block">
          <div className="sr-setup-item">
            <p className="sr-setup-item-lead">{SYNC_KEYS_TITLE}</p>
            <p className="sr-setup-item-text">{SYNC_KEYS_TEXT}</p>
            <p className="sr-setup-reason" id="sr-setup-ks-r">{KEY_SWITCH_REASON_FILE_SYNC_OFF}</p>
            <div className="sr-setup-actions">
              <SetupButton aria-disabled aria-describedby="sr-setup-ks-r">{TURN_ON_SYNC_KEYS}</SetupButton>
            </div>
          </div>
        </div>
        <Actions>
          <SetupButton primary onClick={turnOn}>{TURN_ON_ICLOUD}</SetupButton>
          <SetupButton onClick={p.goForward}>{NOT_NOW}</SetupButton>
        </Actions>
        {nextLine}
      </>
    )
  }

  const what = icloudOnWhat({
    wentUp,
    arrived: arrivedViews,
    arrivedFrom: arrivedFromOrigin ? devName(arrivedFromOrigin) : null,
    here,
    anyFileHere: !!(files?.ebird || files?.ml),
  })
  const onBox = <StatusBox tone="ok" lead={ICLOUD_ON_LEAD}>{what}</StatusBox>

  // On, Sync API keys still to answer (FR-25).
  if (!ics.keySyncEnabled && keySyncYesOperable(status)) {
    return (
      <>
        {lede}
        {onBox}
        {keysInRun.size > 0 && <Conditional s={icloudKeySentence(here)} />}
        <BlockTitle>{SYNC_KEYS_TOO}</BlockTitle>
        <ItemCard intro={SYNC_KEYS_TEXT} items={enableKeysNoteItems(here)} fine={ENABLE_KEYS_FINE} />
        <Actions>
          <SetupButton primary onClick={turnOnKeys}>{TURN_ON_SYNC_KEYS}</SetupButton>
          <SetupButton onClick={p.goForward}>{NOT_NOW}</SetupButton>
        </Actions>
        {nextLine}
      </>
    )
  }

  return (
    <>
      {lede}
      {onBox}
      {ics.keySyncEnabled && (
        <StatusBox tone="ok" lead={SYNC_KEYS_ON_LEAD}>
          {syncKeysOnRest(keyArrival?.origin ? devName(keyArrival.origin) : null)}
        </StatusBox>
      )}
      {forwardOnly}
      {nextLine}
    </>
  )
}
