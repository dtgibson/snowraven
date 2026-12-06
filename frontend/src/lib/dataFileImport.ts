// The one import of a stored data file (first-run-setup-flow schema.md
// section 5, S-8). Moved out of Settings.tsx whole, so Settings' Default Files
// rows and the setup flow's two file steps run exactly the same code.
//
// THE ORDER IS THE CONTRACT:
//   1. refuseByFilename, before any byte is read;
//   2. refuseBySize, when the picker reported a size, before any byte is read;
//   3. getContent(); a rejection is `unreadable`;
//   4. refuseByContent, before anything is written;
//   5. the sync origin, from the iCloud store's snapshot at call time: present
//      only where showICloudSync() holds, sync is on and a device id exists;
//   6. storage.writeFile; a rejection is `not-saved`;
//   7. the cache resets for the slot;
//   8. storage.getFilesStatus(), a rejection kept as null;
//   9. icloudActions.fileSaved(slot) when there is an origin;
//  10. notifyFilesChanged(), exactly once.
// A refusal therefore stores nothing, resets nothing and fires nothing. Steps 5,
// 9 and 10 are inside on purpose: a caller cannot forget the upload or the
// signal, and two callers cannot compute the origin differently.
// lib/barChart/barChartImport.ts is the precedent for the shape.
//
// THIS IS THE ONE PLACE A DATA-FILE UPLOAD IS REFUSED, on every platform. The
// file input serves desktop, web, Pi, iPhone, iPad and Android alike, and the
// native picker path calls straight into here, so the guards are not one
// platform's opinion of a file (lib/uploadGuard.ts owns them; CLAUDE.md's
// refusal-registry rule). importSingleSource.test.ts holds that no other
// module calls refuseByContent or storage.writeFile.
//
// Relocated from Settings.importFileContent. The three intended differences
// from the HEAD copy: the origin is read from the store's snapshot when the
// call runs (not a render-time copy), a result is returned in place of the
// row's setState calls, and the files-epoch signal fires here.

import { storage, type FileOrigin, type FilesStatus } from './storage'
import { showICloudSync } from './platformGates'
import { getICloudState, icloudActions } from './icloud/icloudState'
import { PLATFORM_WORD } from './icloud/icloudCopy'
import {
  refuseByFilename, refuseBySize, refuseByContent,
  unreadableFileMessage, fileNotSavedMessage, PICKER_FAILED_MESSAGE,
} from './uploadGuard'
import { pickCsvViaDialog } from './importMechanism'
import { clearEbirdObservationsCache } from './observationsCache'
import { clearMLExportCache } from './mlExportCache'
import { invalidateHotspotSet } from './hotspotSet'
import { notifyFilesChanged } from './filesChanged'

export type DataFileSlot = 'ebird' | 'ml'

export type DataFileImportResult =
  /** Stored. `files` is the status re-read after the write, or null if that re-read failed. */
  | { kind: 'saved'; files: FilesStatus | null }
  /** A line from lib/uploadGuard.ts; nothing was read or written past it. */
  | { kind: 'refused'; line: string }
  /** The picked file could not be read (unreadableFileMessage). */
  | { kind: 'unreadable'; line: string }
  /** The file was read and the save failed (fileNotSavedMessage). */
  | { kind: 'not-saved'; line: string }

export type NativePickResult =
  | DataFileImportResult
  | { kind: 'cancelled' }
  | { kind: 'picker-failed'; line: string }

/** This device as a file's origin while iCloud Sync is on; undefined otherwise. */
function currentSyncOrigin(): FileOrigin | undefined {
  if (!showICloudSync()) return undefined
  const ics = getICloudState()
  if (!ics.syncEnabled || !ics.deviceId) return undefined
  return {
    deviceId: ics.deviceId,
    label: ics.deviceLabel || PLATFORM_WORD[ics.platform ?? 'mac'],
    platform: ics.platform ?? 'mac',
  }
}

/**
 * The one import. Never rejects for a failure it knows: every outcome is a
 * result, so a caller that has gone away (the setup flow closed mid-import)
 * leaves no unhandled rejection behind, and the write, resets, upload notice
 * and change signal still happen together or not at all.
 */
export async function importDataFile(
  slot: DataFileSlot,
  filename: string,
  getContent: () => Promise<string>,
  /** The size the picker reports (`File.size`), when the path has one before reading. */
  byteSize?: number,
): Promise<DataFileImportResult> {
  const nameRefusal = refuseByFilename(filename)
  if (nameRefusal) return { kind: 'refused', line: nameRefusal }
  const sizeRefusal = byteSize === undefined ? null : refuseBySize(byteSize, slot)
  if (sizeRefusal) return { kind: 'refused', line: sizeRefusal }

  let content: string
  try {
    content = await getContent()
  } catch {
    return { kind: 'unreadable', line: unreadableFileMessage(filename) }
  }

  // Size, then content: the backstop for a path with no size before the read,
  // and the check that an eBird backup was not dropped into the ML slot.
  const contentRefusal = refuseByContent(slot, content)
  if (contentRefusal) return { kind: 'refused', line: contentRefusal }

  const origin = currentSyncOrigin()
  try {
    await storage.writeFile(slot, content, filename, origin)
  } catch {
    return { kind: 'not-saved', line: fileNotSavedMessage(filename) }
  }

  if (slot === 'ebird') { clearEbirdObservationsCache(); invalidateHotspotSet() }
  if (slot === 'ml') clearMLExportCache()
  let files: FilesStatus | null
  try {
    files = await storage.getFilesStatus()
  } catch {
    // An unreadable status after a good write is still a saved file; the
    // caller keeps its last known status (unknown is never empty).
    files = null
  }
  // The iCloud upload never delays the local result (icloud-sync FR-36).
  if (origin) icloudActions.fileSaved(slot)
  // Every path that saves a stored data file bumps the files epoch: tabs are
  // hidden with display:none and stay mounted, and their loaders key on it.
  notifyFilesChanged()
  return { kind: 'saved', files }
}

/** The file input's path: a File's text, with its size checked before the read. */
export function importPickedFile(slot: DataFileSlot, file: File): Promise<DataFileImportResult> {
  return importDataFile(slot, file.name, () => file.text(), file.size)
}

/**
 * The native document picker's path (activeImportMechanism() === 'dialog'),
 * then the same import. A cancelled picker is a clean no-op.
 */
export async function importViaNativePicker(slot: DataFileSlot): Promise<NativePickResult> {
  let picked: Awaited<ReturnType<typeof pickCsvViaDialog>>
  try {
    picked = await pickCsvViaDialog()
  } catch (err) {
    // A read that failed after the pick carries the file's name
    // (pickCsvViaDialog); a picker that failed to open has none.
    const name = (err as { filename?: unknown } | null)?.filename
    return typeof name === 'string' && name
      ? { kind: 'unreadable', line: unreadableFileMessage(name) }
      : { kind: 'picker-failed', line: PICKER_FAILED_MESSAGE }
  }
  if (!picked) return { kind: 'cancelled' }
  const { filename, content } = picked
  return importDataFile(slot, filename, () => Promise.resolve(content))
}
