// What is in place, read from where it already lives (first-run-setup-flow
// schema.md section 3). Pure functions over what useSetupStatus holds, so
// every reading is a table a test walks. Nothing here holds a key value, a
// coordinate or a file's contents: a key is a boolean, a file is its metadata.
//
// Every word a reading carries comes from lib/icloud/icloudCopy.ts or from
// describeLocationError; none is retyped.

import type { AlertsState } from '../alerts/alertsState'
import type { ICloudState } from '../icloud/icloudState'
import type { DataFileSlot } from '../dataFileImport'
import { icloudSwitchOperable } from '../icloud/icloudState'
import { BUTTONS, CHECK_FAILED_SUFFIX, KEY_STATE_LABELS, STATE_LABELS } from '../icloud/icloudCopy'
import type { LocationPermission, LocationPermissionOutcome } from '../location'
import { describeLocationError } from '../location'
import type { FilesStatus, KeySlot } from '../storage'
import { isEssential, type SetupItemId } from './setupSteps'

export type ItemReading =
  | { state: 'in-place' }
  | { state: 'not-in-place' }
  /** words: a fixed string from icloudCopy.ts when iCloud is why; for
   *  location, describeLocationError's sentence or the prompt-open words. */
  | { state: 'not-known'; words?: string }
  /** words: the sync label Settings shows. `importing` marks a file import
   *  begun in this run and still running, which is also on its way and never
   *  missing (design-spec.md, the closing step's "Still importing" row). */
  | { state: 'arriving'; words: string; importing?: true }
  | { state: 'not-asked' }

export interface SetupStatus {
  /** The first file and key reads have settled; until then no step draws. */
  ready: boolean
  /** The file status; null when it could not be read (unknown, never empty). */
  files: FilesStatus | null
  /** Key presence as two booleans; null when it could not be read. Never a value. */
  keys: { ebird: boolean; openweather: boolean } | null
  /** The iCloud store's snapshot. */
  ics: ICloudState
  /** showICloudSync(), read once when the flow opened. */
  icloudShown: boolean
  /** The Alerts store's snapshot where alertsSupported(), else null. */
  alerts: AlertsState | null
  /** The location permission as read without asking; null before any read
   *  or where the platform has no read. */
  location: LocationPermission | null
  /** This run's own answer to a location yes. Holds no coordinate. */
  locationRun: LocationPermissionOutcome | null
  /** A location request is pending (the system's prompt may be open). */
  locationPending: boolean
  /** File imports begun in this run and still running. */
  importing: Readonly<Partial<Record<DataFileSlot, true>>>
}

/** The prompt-open words for the location reading's first row. */
export const LOCATION_PROMPT_OPEN = 'The prompt is still open.'
/** The import words for a file import still running. */
export const STILL_IMPORTING = 'Still importing'

function syncOn(status: SetupStatus): boolean {
  return status.icloudShown && status.ics.syncEnabled
}

export function fileReading(slot: DataFileSlot, status: SetupStatus): ItemReading {
  if (status.files?.[slot]) return { state: 'in-place' }
  if (status.importing[slot]) return { state: 'arriving', words: STILL_IMPORTING, importing: true }
  if (status.files === null) return { state: 'not-known' }
  if (syncOn(status)) {
    const view = status.ics.slots[slot]
    if (view && (view.state === 'downloading' || view.state === 'in-icloud-not-downloaded')) {
      return { state: 'arriving', words: STATE_LABELS[view.state] }
    }
    if (status.ics.checking) return { state: 'arriving', words: BUTTONS.checking }
    if (status.ics.checkFailed) return { state: 'not-known', words: CHECK_FAILED_SUFFIX }
  }
  return { state: 'not-in-place' }
}

export function keyReading(slot: KeySlot, status: SetupStatus): ItemReading {
  if (status.keys?.[slot]) return { state: 'in-place' }
  if (status.keys === null) return { state: 'not-known' }
  if (syncOn(status) && status.ics.keySyncEnabled) {
    const view = status.ics.keySlots[slot]
    if (view && view.state === 'syncing') return { state: 'arriving', words: KEY_STATE_LABELS.syncing }
    if (status.ics.checking) return { state: 'arriving', words: BUTTONS.checking }
    if (status.ics.checkFailed) return { state: 'not-known', words: CHECK_FAILED_SUFFIX }
  }
  return { state: 'not-in-place' }
}

/** The location row and the step's state together, rows tried in order
 *  (schema.md section 3). A read that says allowed comes before a failure, so
 *  on the Mac a fix that fails with the permission granted reads as granted. */
export function locationReading(
  read: LocationPermission | null,
  runAnswer: LocationPermissionOutcome | null,
  pending: boolean,
): ItemReading {
  if (pending) return { state: 'not-known', words: LOCATION_PROMPT_OPEN }
  if (read === 'granted' || runAnswer === 'granted') return { state: 'in-place' }
  if (read === 'refused' || runAnswer === 'refused') return { state: 'not-in-place' }
  if (runAnswer && typeof runAnswer === 'object') {
    return { state: 'not-known', words: describeLocationError(runAnswer.failed) }
  }
  return { state: 'not-asked' }
}

export function statusLocationReading(status: SetupStatus): ItemReading {
  return locationReading(status.location, status.locationRun, status.locationPending)
}

/** Alerts: in place when on; not known until the store has loaded. */
export function alertsReading(status: SetupStatus): ItemReading {
  const a = status.alerts
  if (!a || !a.loaded || !a.snapshot) return { state: 'not-known' }
  return a.snapshot.settings.enabled ? { state: 'in-place' } : { state: 'not-in-place' }
}

/** iCloud Sync: in place when on; not known while availability is unknown. */
export function icloudReading(status: SetupStatus): ItemReading {
  if (status.ics.syncEnabled) return { state: 'in-place' }
  if (status.ics.availability === 'unknown') return { state: 'not-known' }
  return { state: 'not-in-place' }
}

export function itemReading(id: SetupItemId, status: SetupStatus): ItemReading {
  switch (id) {
    case 'ebird-backup': return fileReading('ebird', status)
    case 'ml-export': return fileReading('ml', status)
    case 'ebird-key': return keyReading('ebird', status)
    case 'openweather-key': return keyReading('openweather', status)
    case 'location': return statusLocationReading(status)
    case 'alerts': return alertsReading(status)
    case 'icloud-sync': return icloudReading(status)
    case 'key-sync': return status.ics.keySyncEnabled ? { state: 'in-place' } : { state: 'not-in-place' }
  }
}

/** What the closing step says first (FR-74). The three lists are the
 *  contract; an essential arriving or not known is never called missing. */
export function essentialsStatement(status: SetupStatus): {
  inPlace: SetupItemId[]; missing: SetupItemId[]; unsettled: SetupItemId[]
} {
  const out = { inPlace: [] as SetupItemId[], missing: [] as SetupItemId[], unsettled: [] as SetupItemId[] }
  for (const id of ['ebird-backup', 'ebird-key'] as const) {
    if (!isEssential(id)) continue
    const r = itemReading(id, status)
    if (r.state === 'in-place') out.inPlace.push(id)
    else if (r.state === 'not-in-place') out.missing.push(id)
    else out.unsettled.push(id)
  }
  return out
}

// ── Where iCloud Sync can be offered right now (schema.md section 3) ──

/** iCloud is available here, and iCloud Sync is off. */
export function icloudSyncOfferable(status: SetupStatus): boolean {
  return status.icloudShown && icloudSwitchOperable(status.ics, 'files') && !status.ics.syncEnabled
}

/** iCloud is available here, and Sync API keys is off. */
export function keySyncOfferable(status: SetupStatus): boolean {
  return status.icloudShown && icloudSwitchOperable(status.ics, 'files') && !status.ics.keySyncEnabled
}

export function fileLineShown(slot: DataFileSlot, status: SetupStatus): boolean {
  return icloudSyncOfferable(status) && fileReading(slot, status).state !== 'in-place'
}

export function keyLineShown(slot: KeySlot, status: SetupStatus): boolean {
  return keySyncOfferable(status) && keyReading(slot, status).state !== 'in-place'
}

export function detourActionShown(item: SetupItemId, status: SetupStatus): boolean {
  const line = item === 'ebird-backup' ? fileLineShown('ebird', status)
    : item === 'ml-export' ? fileLineShown('ml', status)
    : item === 'ebird-key' ? keyLineShown('ebird', status)
    : item === 'openweather-key' ? keyLineShown('openweather', status)
    : false
  return line && icloudSyncOfferable(status)
}

/** The Sync API keys yes is operable: the same predicate Settings' key switch reads. */
export function keySyncYesOperable(status: SetupStatus): boolean {
  return status.icloudShown && icloudSwitchOperable(status.ics, 'keys')
}

/** A summary row's icon, by reading: a check for in place, an empty circle for
 *  not in place or not asked, a dashed circle for anything still unsettled. */
export type ReadingTone = 'yes' | 'no' | 'unsettled'
export function readingTone(r: ItemReading): ReadingTone {
  return r.state === 'in-place' ? 'yes' : r.state === 'not-in-place' || r.state === 'not-asked' ? 'no' : 'unsettled'
}
