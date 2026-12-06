// The one save of an API key (first-run-setup-flow schema.md section 12,
// FR-58). Moved out of Settings' handleSaveKey whole, so Settings' key rows
// and the setup flow's two key steps run exactly the same code.
//
// THE ORDER, as Settings ran it:
//   1. trim; an empty result is `empty`, with no write and no clear;
//   2. the origin, from the iCloud store's snapshot at call time: this device
//      wherever showICloudSync() holds and a device id exists, switch on or off
//      (icloud-api-key-sync FR-12; the label is sanitized at the push
//      chokepoint, not here);
//   3. storage.setApiKey; a rejection is `not-saved`;
//   4. for the eBird key, clearNetworkCache() and invalidateHotspotSet(): live
//      eBird answers cached under the old key must go, and a hotspot Set built
//      empty before a key existed must be rebuilt;
//   5. icloudActions.keySaved(slot) with Sync API keys on (the upload never
//      delays the local result, FR-27);
//   6. notifyKeysChanged(), exactly once.
//
// A KEY'S VALUE GOES NOWHERE BUT THE WRITE: no result, line, error or log
// carries it (FR-60). importSingleSource.test.ts holds that no other shipped
// module calls `.setApiKey(` beyond the storage seam's own definitions.
//
// Relocated from Settings.handleSaveKey. The two intended differences from
// the HEAD copy: the origin and the key-sync switch are read from the store's
// snapshot when the call runs (not a render-time copy), and the keys-epoch
// signal fires here, so Settings no longer calls onKeysSaved after a save.

import { storage, type FileOrigin } from './storage'
import type { KeySlot } from './icloud/keyRecord'
import { showICloudSync } from './platformGates'
import { getICloudState, icloudActions } from './icloud/icloudState'
import { PLATFORM_WORD } from './icloud/icloudCopy'
import { clearNetworkCache } from './networkCache'
import { invalidateHotspotSet } from './hotspotSet'
import { notifyKeysChanged } from './keysChanged'

export const KEY_NOT_SAVED_MESSAGE = 'Could not save key. Please try again.'

export type ApiKeySaveResult =
  | { kind: 'saved' }
  /** Nothing but whitespace was typed: nothing written, nothing cleared. */
  | { kind: 'empty' }
  | { kind: 'not-saved'; line: string }

/** This device as the key's origin wherever a device id exists on an Apple build. */
function keyOrigin(): FileOrigin | undefined {
  if (!showICloudSync()) return undefined
  const ics = getICloudState()
  if (!ics.deviceId) return undefined
  return {
    deviceId: ics.deviceId,
    label: ics.deviceLabel || PLATFORM_WORD[ics.platform ?? 'mac'],
    platform: ics.platform ?? 'mac',
  }
}

/** Never rejects: every outcome is a result, so a caller that has gone away leaves no unhandled rejection. */
export async function saveApiKey(slot: KeySlot, rawInput: string): Promise<ApiKeySaveResult> {
  const value = rawInput.trim()
  if (!value) return { kind: 'empty' }
  const origin = keyOrigin()
  try {
    await storage.setApiKey(slot, value, origin)
  } catch {
    return { kind: 'not-saved', line: KEY_NOT_SAVED_MESSAGE }
  }
  if (slot === 'ebird') { clearNetworkCache(); invalidateHotspotSet() }
  if (showICloudSync() && getICloudState().keySyncEnabled) icloudActions.keySaved(slot)
  notifyKeysChanged()
  return { kind: 'saved' }
}
