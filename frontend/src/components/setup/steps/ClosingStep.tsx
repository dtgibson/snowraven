// Step 9, the closing step, which the design names Finish (first-run-setup-
// flow schema.md section 3, FR-21, FR-74, FR-75; design-spec.md). Every row is
// read from the device's state through the same hook every step reads, so a
// file or key that lands while this shows changes it with no remount. The
// verdict holds no control and gates none: the finishing control is always
// operable. The host hides Skip setup only once this step reports mounted.

import { useEffect } from 'react'
import { formatUploadDate } from '../../../lib/formatDate'
import { describeLocationError, refusedLocationError } from '../../../lib/location'
import type { SetupItemId, SetupStepProps } from '../../../lib/setup/setupSteps'
import {
  alertsReading, fileReading, keyReading, readingTone, statusLocationReading, type ItemReading, type SetupStatus,
} from '../../../lib/setup/setupSummary'
import {
  CLOSING_FINE, closingLede, EXTRAS_TITLE, finishLabel, ITEM_NAMES, NEEDS_TITLE, ROW, SLOT_NAME, systemName,
  verdictText, type RowLine, type VerdictBackup, type VerdictKey,
} from '../../../lib/setup/setupFlowCopy'
import type { SetupPlatformKind } from '../../../lib/platformGates'
import { Actions, BlockTitle, SetupButton, StatusBox, SummaryRow } from './parts'

function fileRow(slot: 'ebird' | 'ml', status: SetupStatus): RowLine {
  const r = fileReading(slot, status)
  const info = status.files?.[slot]
  if (r.state === 'in-place' && info) return ROW.fileSaved(info.filename, formatUploadDate(info.uploadedAt))
  if (r.state === 'arriving') return r.importing ? ROW.fileImporting : ROW.arriving(r.words, 'Default Files')
  if (r.state === 'not-known') return r.words ? ROW.unknownWithWords(r.words, 'Default Files') : ROW.fileUnknown
  return ROW.fileNone(SLOT_NAME[slot])
}

function keyRow(slot: 'ebird' | 'openweather', status: SetupStatus): RowLine {
  const r = keyReading(slot, status)
  if (r.state === 'in-place') return ROW.keySaved
  if (r.state === 'arriving') return ROW.arriving(r.words, 'API Keys')
  if (r.state === 'not-known') return r.words ? ROW.unknownWithWords(r.words, 'API Keys') : ROW.keyUnknown
  return ROW.keyNone
}

function locationRow(r: ItemReading, status: SetupStatus, kind: SetupPlatformKind, ipad: boolean): RowLine {
  if (r.state === 'in-place') return ROW.locationAllowed(kind)
  if (r.state === 'not-in-place') return ROW.locationOff(describeLocationError(refusedLocationError()))
  if (r.state === 'not-known') return status.locationPending ? ROW.locationPrompt : ROW.locationFailed(r.words ?? '')
  return kind === 'windows' || kind === 'android' ? ROW.locationNotAskedRun(systemName(kind, ipad)) : ROW.locationNotAsked
}

function verdictBackup(r: ItemReading): VerdictBackup {
  if (r.state === 'in-place') return 'in-place'
  if (r.state === 'not-in-place') return 'missing'
  if (r.state === 'arriving') return r.importing ? 'importing' : 'arriving'
  return 'unknown'
}
function verdictKey(r: ItemReading): VerdictKey {
  if (r.state === 'in-place') return 'in-place'
  if (r.state === 'not-in-place') return 'missing'
  return r.state === 'arriving' ? 'arriving' : 'unknown'
}

export default function ClosingStep(p: SetupStepProps) {
  const { status, here, kind, ipad, mode, steps, onClosingMounted } = p
  useEffect(() => {
    onClosingMounted(true)
    return () => onClosingMounted(false)
  }, [onClosingMounted])

  const present = new Set(steps.flatMap(s => s.covers))
  const v = verdictText(verdictBackup(fileReading('ebird', status)), verdictKey(keyReading('ebird', status)))

  type Row = { id: SetupItemId; tone: 'yes' | 'no' | 'unsettled'; line: RowLine }
  const extras: Row[] = []
  extras.push({ id: 'ml-export', tone: readingTone(fileReading('ml', status)), line: fileRow('ml', status) })
  extras.push({ id: 'openweather-key', tone: readingTone(keyReading('openweather', status)), line: keyRow('openweather', status) })
  if (present.has('location')) {
    const r = statusLocationReading(status)
    extras.push({ id: 'location', tone: readingTone(r), line: locationRow(r, status, kind, ipad) })
  }
  if (present.has('alerts')) {
    const r = alertsReading(status)
    const snap = status.alerts?.snapshot
    extras.push({
      id: 'alerts', tone: readingTone(r),
      line: r.state === 'in-place' ? ROW.alertsOn(snap?.permissions.notifications === 'denied')
        : r.state === 'not-in-place' ? ROW.alertsOff : ROW.alertsChecking,
    })
  }
  if (present.has('icloud-sync')) {
    const ics = status.ics
    extras.push({
      id: 'icloud-sync',
      tone: ics.syncEnabled ? 'yes' : ics.availability === 'unknown' ? 'unsettled' : 'no',
      line: ics.syncEnabled ? ROW.icloudOn(ics.keySyncEnabled) : ics.availability === 'unknown' ? ROW.icloudChecking : ROW.icloudOff,
    })
  }

  return (
    <>
      <p className="sr-setup-lede">{closingLede(here)}</p>
      <StatusBox tone={v.tone} lead={v.lead}>{v.rest}</StatusBox>

      <BlockTitle id="sr-setup-needs-t">{NEEDS_TITLE}</BlockTitle>
      <div className="sr-setup-card sr-setup-block">
        <ul className="sr-setup-sum" aria-labelledby="sr-setup-needs-t">
          <SummaryRow name={ITEM_NAMES['ebird-backup']} tone={readingTone(fileReading('ebird', status))} {...fileRow('ebird', status)} />
          <SummaryRow name={ITEM_NAMES['ebird-key']} tone={readingTone(keyReading('ebird', status))} {...keyRow('ebird', status)} />
        </ul>
      </div>

      <BlockTitle id="sr-setup-extras-t">{EXTRAS_TITLE}</BlockTitle>
      <div className="sr-setup-card sr-setup-block">
        <ul className="sr-setup-sum" aria-labelledby="sr-setup-extras-t">
          {extras.map(row => <SummaryRow key={row.id} name={ITEM_NAMES[row.id]} tone={row.tone} {...row.line} />)}
        </ul>
        <p className="sr-setup-fine">{CLOSING_FINE}</p>
      </div>

      <Actions>
        <SetupButton primary arrow onClick={p.finish}>{finishLabel(mode)}</SetupButton>
      </Actions>
    </>
  )
}
