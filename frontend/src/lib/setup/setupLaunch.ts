// Whether the first-run setup flow opens at launch, and its one marker
// (first-run-setup-flow schema.md sections 1 and 2, S-1, S-2). Entry-safe: it
// imports only the storage seam, which App's entry chunk already holds.
//
// THE MARKER is the existing setting `welcomeSeen`, value `true`. The Welcome
// screen this flow replaces wrote the same value under the same key, so an
// install that dismissed it has the marker with no migration and no version
// skew either way. Nothing else is ever written under the key, and this is the
// one shipped file that spells it (setupLaunch.test.ts).
//
// THE DECISION opens the flow only when both key reads answered with no key,
// the file status answered with no file, and the marker is absent. A rejected
// key read or file-status read is UNKNOWN, never EMPTY, so it keeps the flow
// closed (FR-04). A failed marker read answers null through the seam, which
// reads as absent: FR-04's stated consequence, bounded to an install with no
// key and no file.

import { storage } from '../storage'

export const SETUP_SEEN_KEY = 'welcomeSeen'

/** Only the JSON value `true` is the marker; any other stored value reads as absent. */
export function readSetupSeen(raw: unknown): boolean {
  return raw === true
}

/**
 * Writes the marker. Called once per close (Skip, Escape acting as Skip, the
 * closing step's finish). Never rejects: the flow closes at once whatever the
 * write does, and a failed write shows nowhere (the next launch decides again).
 */
export async function markSetupSeen(): Promise<void> {
  try {
    await storage.setSetting<boolean>(SETUP_SEEN_KEY, true)
  } catch {
    // FR-08's accepted shape: the next launch applies the decision again.
  }
}

export type KeysRead = { ok: true; ebird: boolean; openweather: boolean } | { ok: false }
export type FilesRead = { ok: true; ebird: boolean; ml: boolean } | { ok: false }
export type SetupLaunchDecision = 'open' | 'stay-closed'

/** Pure. `'open'` for exactly one cell of the product of its inputs. */
export function decideSetupLaunch(keys: KeysRead, files: FilesRead, seen: boolean): SetupLaunchDecision {
  if (!keys.ok || keys.ebird || keys.openweather) return 'stay-closed'
  if (!files.ok || files.ebird || files.ml) return 'stay-closed'
  return seen ? 'stay-closed' : 'open'
}

/**
 * The launch check: the same four seam reads App made before this build,
 * started together, each settled on its own so one rejection cannot decide the
 * others. A key's value becomes a boolean here and is held nowhere.
 */
export async function readSetupLaunch(): Promise<SetupLaunchDecision> {
  const [ebird, openweather, files, seen] = await Promise.allSettled([
    storage.getApiKey('ebird'),
    storage.getApiKey('openweather'),
    storage.getFilesStatus(),
    storage.getSetting<unknown>(SETUP_SEEN_KEY),
  ])
  const keys: KeysRead = ebird.status === 'fulfilled' && openweather.status === 'fulfilled'
    ? { ok: true, ebird: !!ebird.value, openweather: !!openweather.value }
    : { ok: false }
  const filesRead: FilesRead = files.status === 'fulfilled' && files.value
    ? { ok: true, ebird: !!files.value.ebird, ml: !!files.value.ml }
    : { ok: false }
  return decideSetupLaunch(keys, filesRead, seen.status === 'fulfilled' && readSetupSeen(seen.value))
}
