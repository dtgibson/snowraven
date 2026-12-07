// The iCloud Sync state store (icloud-sync; schema.md "Frontend modules and
// seams"). Pure and ENTRY-SAFE: no Tauri import, no native import, nothing
// async. Settings.tsx reads it through useICloudState() and calls
// `icloudActions.*`; the controller (icloudSync.ts, dynamic-imported after
// first paint, and only on macOS/iOS) fills the state and installs the real
// actions. Before the controller loads, `availability` is 'unknown' and every
// action is a no-op, so the rows render today's copy. entryChunk.test.ts
// asserts this file IS on the entry graph and the controller is NOT.

import { useSyncExternalStore } from 'react'
import type { OriginPlatform, Slot } from './icloudRecord'
import { KEY_SLOTS, type KeySlot } from './keyRecord'

export type Availability =
  | 'unknown'
  | 'available'
  | 'not-signed-in'
  | 'drive-off-or-unauthorized'
  | 'build-cannot-use-icloud'

/** The eight FR-24 row states, plus nothing else. */
export type SlotState =
  | 'up-to-date'
  | 'uploading'
  | 'downloading'
  | 'in-icloud-not-downloaded'
  | 'waiting-to-upload'
  | 'unavailable'
  | 'off'
  | 'error'

export interface SlotView {
  state: SlotState
  fromThisDevice: boolean
  origin?: { label: string; platform: OriginPlatform }
  /** the SHARED file's upload time (downloading / not-downloaded states) */
  uploadedAt?: string
  /** FR-25: set while the row should say "Replaced by the file from ..." */
  replacedAt?: string
  /** one-sentence reason for the 'error' state */
  reason?: string
}

/** The five key-row states (icloud-api-key-sync FR-39) plus Sync off (FR-40); nothing else. */
export type KeySlotState = 'up-to-date' | 'syncing' | 'waiting-to-upload' | 'unavailable' | 'off' | 'error'

export interface KeySlotView {
  state: KeySlotState
  fromThisDevice: boolean
  origin?: { label: string; platform: OriginPlatform }
  /** FR-38 provenance time, from the local meta */
  changedAt?: string
  /** FR-41: "Replaced by the key from <origin>, changed <replacedAt>" while set */
  replacedAt?: string
  /** FR-42: the row holds no key; "Cleared from <origin>, <clearedAt>" while set */
  clearedAt?: string
  /** FR-30: "This clear has not reached iCloud yet." */
  clearPending?: boolean
  /** one sentence for 'error'; from the closed reason table, never a value */
  reason?: string
}

export interface ICloudState {
  availability: Availability
  syncEnabled: boolean
  deviceId: string | null
  deviceLabel: string
  platform: OriginPlatform | null
  lastCheckAt: string | null
  /** a check is in flight (any trigger) */
  checking: boolean
  /** the last check could not reach iCloud (FR-05: the visible suffix) */
  checkFailed: boolean
  slots: Record<Slot, SlotView | null>
  /** at least one shared FILE record exists in iCloud (FR-33): a data file, a
   *  county's bar-chart file or a day-obs snapshot (icloud-bar-chart-sync) */
  sharedExists: boolean
  /** the filenames of the shared files present, for the Remove confirmation */
  sharedFilenames: string[]

  // ── icloud-bar-chart-sync ──
  /** Per county (region code) with a sync view: the Targets section's line.
   *  A county absent here has no sync state (sync off, or not an Apple build). */
  barCharts: Record<string, SlotView>
  /** Sorted county codes whose shared record is a FILE (the Remove confirmation counts them). */
  sharedCountyCodes: readonly string[]
  /** iCloud holds at least one device's day-by-day answers snapshot. */
  sharedDayObsExists: boolean

  // ── icloud-api-key-sync ──
  /** the effective key switch (persisted keysEnabled && enabled) */
  keySyncEnabled: boolean
  /** the key switch has been on on this device at least once (FR-40) */
  keySyncEverOn: boolean
  /** iCloud is known to hold keys.record.json (FR-34: show "Remove synced keys from iCloud") */
  keyRecordExists: boolean
  /** a switch-off or Remove that could not reach iCloud; the retry is armed (FR-33) */
  keyRemovalPending: boolean
  /** per key row; null = no sync line on that row */
  keySlots: Record<KeySlot, KeySlotView | null>
}

export interface CheckOutcome {
  /** iCloud was reached and the check completed */
  ok: boolean
  /** something was pushed, pulled, or removed locally */
  transferred: boolean
  /** the lastCheckAt after the check (unchanged on failure) */
  at: string | null
}

export interface ICloudActions {
  enable(): Promise<void>
  disable(): Promise<void>
  checkNow(): Promise<CheckOutcome>
  downloadNow(slot: Slot): Promise<void>
  retry(slot: Slot): Promise<void>
  removeFromICloud(): Promise<void>
  /** Resolves with the derived stores that could not be purged (usually none)
   *  — the caller owns the message (clear-means-clear). */
  clearWithSync(slot: Slot): Promise<readonly string[]>
  /** Settings saved a file locally with sync on: show "Syncing, uploading" and check. */
  fileSaved(slot: Slot): void

  // ── icloud-bar-chart-sync ──
  /** The Targets section's Download now for one county (FR-16). */
  downloadBarChartNow(regionCode: string): Promise<void>
  /** The Targets section's Retry for one county. */
  retryBarChart(regionCode: string): Promise<void>
  /** A county file was saved locally with sync on: "Syncing, uploading" at once;
   *  the bar-chart epoch runs the check. */
  barChartSaved(regionCode: string): void
  /** Counties were removed LOCALLY with sync on (Targets Remove, Settings
   *  clear-all): write their cleared markers; a marker that cannot reach
   *  iCloud is remembered and finished at the next check (FR-11). */
  barChartsCleared(regionCodes: readonly string[], clearedAt: string): Promise<void>

  // ── icloud-api-key-sync ──
  /** after the note's Turn on (FR-04) */
  enableKeys(): Promise<void>
  /** FR-32: no confirmation; local keys stay; the copy in iCloud is removed */
  disableKeys(): Promise<void>
  /** FR-34 */
  removeKeysFromICloud(): Promise<void>
  /** FR-28, after the confirmation */
  clearKeyWithSync(slot: KeySlot): Promise<void>
  /** the key row's Retry */
  retryKey(slot: KeySlot): Promise<void>
  /** Settings saved a key locally with the key switch on: row "Syncing", check. */
  keySaved(slot: KeySlot): void

  // ── icloud-bar-chart-sync diagnostics (decisions.md entry 20) ──
  /** The "Copy iCloud details" report (lib/icloud/icloudDiagnostics.ts), for
   *  Settings to put on the clipboard; null before the controller has loaded. */
  detailsReport(): Promise<string | null>
}

function emptyKeySlots(): Record<KeySlot, KeySlotView | null> {
  const out = {} as Record<KeySlot, KeySlotView | null>
  for (const slot of KEY_SLOTS) out[slot] = null
  return out
}

const INITIAL: ICloudState = {
  availability: 'unknown',
  syncEnabled: false,
  deviceId: null,
  deviceLabel: '',
  platform: null,
  lastCheckAt: null,
  checking: false,
  checkFailed: false,
  slots: { ebird: null, ml: null },
  sharedExists: false,
  sharedFilenames: [],
  barCharts: {},
  sharedCountyCodes: [],
  sharedDayObsExists: false,
  keySyncEnabled: false,
  keySyncEverOn: false,
  keyRecordExists: false,
  keyRemovalPending: false,
  keySlots: emptyKeySlots(),
}

let state: ICloudState = INITIAL
const subscribers = new Set<() => void>()

export function getICloudState(): ICloudState {
  return state
}

export function subscribeICloudState(cb: () => void): () => void {
  subscribers.add(cb)
  return () => { subscribers.delete(cb) }
}

/** Replace part of the state; the object identity changes so subscribers re-render. */
export function setICloudState(patch: Partial<ICloudState>): void {
  state = { ...state, ...patch }
  for (const cb of subscribers) cb()
}

/** Replace one slot's view (null = no sync line on that row). */
export function setSlotView(slot: Slot, view: SlotView | null): void {
  setICloudState({ slots: { ...state.slots, [slot]: view } })
}

/** Replace one county's view (null = no sync line on that county's section). */
export function setBarChartView(regionCode: string, view: SlotView | null): void {
  const next: Record<string, SlotView> = Object.assign(Object.create(null) as Record<string, SlotView>, state.barCharts)
  if (view) next[regionCode] = view
  else delete next[regionCode]
  setICloudState({ barCharts: next })
}

/**
 * The origin a local save records while sync is on: this device, or null
 * (sync off, the controller not booted, or not an Apple build). The Targets
 * import passes it to the seam exactly as Settings passes its own for a data
 * file (icloud-bar-chart-sync schema.md 5.6).
 */
export function syncOrigin(s: ICloudState): { deviceId: string; label: string; platform: OriginPlatform } | null {
  if (!s.syncEnabled || !s.deviceId) return null
  const platform = s.platform ?? 'mac'
  const word = platform === 'ipad' ? 'iPad' : platform === 'iphone' ? 'iPhone' : 'Mac'
  return { deviceId: s.deviceId, label: s.deviceLabel || word, platform }
}

/**
 * Whether a Settings switch is operable (first-run-setup-flow schema.md 6.4):
 * the file switch while iCloud is available here, the key switch while iCloud
 * is available and the file switch is on. Settings' two switches and the
 * setup flow's two yeses read this one predicate, so the flow can never offer
 * a yes Settings would not.
 */
export function icloudSwitchOperable(s: ICloudState, which: 'files' | 'keys'): boolean {
  const available = s.availability === 'available'
  return which === 'files' ? available : available && s.syncEnabled
}

/** Replace one key row's view (null = no sync line on that row). */
export function setKeySlotView(slot: KeySlot, view: KeySlotView | null): void {
  setICloudState({ keySlots: { ...state.keySlots, [slot]: view } })
}

/** Test helper: back to the pre-controller state. */
export function resetICloudState(): void {
  state = INITIAL
  for (const cb of subscribers) cb()
}

export function useICloudState(): ICloudState {
  return useSyncExternalStore(subscribeICloudState, getICloudState, getICloudState)
}

const NOOP_ACTIONS: ICloudActions = {
  enable: async () => {},
  disable: async () => {},
  checkNow: async () => ({ ok: false, transferred: false, at: null }),
  downloadNow: async () => {},
  retry: async () => {},
  removeFromICloud: async () => {},
  clearWithSync: async () => [],
  fileSaved: () => {},
  downloadBarChartNow: async () => {},
  retryBarChart: async () => {},
  barChartSaved: () => {},
  barChartsCleared: async () => {},
  enableKeys: async () => {},
  disableKeys: async () => {},
  removeKeysFromICloud: async () => {},
  clearKeyWithSync: async () => {},
  retryKey: async () => {},
  keySaved: () => {},
  detailsReport: async () => null,
}

/**
 * The actions slot. A stable object whose methods delegate to whatever the
 * controller installed, so a component can hold a reference to it before the
 * controller has loaded.
 */
let installed: ICloudActions = NOOP_ACTIONS

export const icloudActions: ICloudActions = {
  enable: () => installed.enable(),
  disable: () => installed.disable(),
  checkNow: () => installed.checkNow(),
  downloadNow: (slot) => installed.downloadNow(slot),
  retry: (slot) => installed.retry(slot),
  removeFromICloud: () => installed.removeFromICloud(),
  clearWithSync: (slot) => installed.clearWithSync(slot),
  fileSaved: (slot) => installed.fileSaved(slot),
  downloadBarChartNow: (code) => installed.downloadBarChartNow(code),
  retryBarChart: (code) => installed.retryBarChart(code),
  barChartSaved: (code) => installed.barChartSaved(code),
  barChartsCleared: (codes, clearedAt) => installed.barChartsCleared(codes, clearedAt),
  enableKeys: () => installed.enableKeys(),
  disableKeys: () => installed.disableKeys(),
  removeKeysFromICloud: () => installed.removeKeysFromICloud(),
  clearKeyWithSync: (slot) => installed.clearKeyWithSync(slot),
  retryKey: (slot) => installed.retryKey(slot),
  keySaved: (slot) => installed.keySaved(slot),
  detailsReport: () => installed.detailsReport(),
}

export function installICloudActions(actions: ICloudActions | null): void {
  installed = actions ?? NOOP_ACTIONS
}
