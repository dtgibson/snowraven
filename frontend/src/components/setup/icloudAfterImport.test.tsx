// @vitest-environment jsdom
//
// QA-82 (first-run-setup-flow schema.md sections 6.6 and 20.1, FR-79): a file
// imported by hand in the flow, then the yes on the iCloud Sync step; a key
// saved on the keys step, then the yes to Sync API keys.
//
// Driven through the REAL controller (lib/icloud/icloudSync.ts) with its real
// validator and reconcile modules, a scripted native layer holding one
// in-memory container (the two file records and the key record), and an
// in-memory storage that keeps the seam's guard semantics. Each starting state
// is run twice from identical starts: once by the flow's yes on ICloudStep,
// once by Settings' own switch and "Turn on". The two ends are compared to each
// other AND to section 6.6's row, so two paths agreeing on a wrong answer
// cannot pass.
//
// The flow adds nothing of its own between the press and the call: the step's
// yes calls icloudActions.enable (or enableKeys), the action Settings' Turn on
// calls, once, and opens no dialog.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

// ── Settings' own seams (Settings.icloud.test.tsx's harness) ─────────────────
const settingsStorage = vi.hoisted(() => ({
  getBarChartFiles: vi.fn().mockResolvedValue({ version: 1, counties: {} }),
  getFilesStatus: vi.fn().mockResolvedValue({ ebird: null, ml: null }),
  getApiKey: vi.fn().mockResolvedValue(null),
  getSetting: vi.fn().mockResolvedValue(null),
  setApiKey: vi.fn().mockResolvedValue(undefined),
  deleteApiKey: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
  deleteFile: vi.fn().mockResolvedValue(undefined),
  setSetting: vi.fn().mockResolvedValue(undefined),
  deleteSetting: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('../../lib/storage', () => ({ storage: settingsStorage }))
vi.mock('../../lib/platform', () => ({
  isTauri: vi.fn(() => true),
  isIOS: vi.fn(() => false),
  isWindows: vi.fn(() => false),
  isMacOS: vi.fn(() => true),
  isAndroid: vi.fn(() => false),
  isMobileApp: vi.fn(() => false),
}))
vi.mock('../../lib/observationsCache', () => ({ clearEbirdObservationsCache: vi.fn() }))
vi.mock('../../lib/mlExportCache', () => ({ clearMLExportCache: vi.fn() }))
vi.mock('../../lib/networkCache', () => ({ clearNetworkCache: vi.fn() }))
vi.mock('../../lib/hotspotSet', () => ({ invalidateHotspotSet: vi.fn() }))
vi.mock('../../lib/importMechanism', () => ({ activeImportMechanism: () => 'input', pickCsvViaDialog: vi.fn() }))
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: vi.fn() }))
vi.mock('../../lib/clipboard', () => ({ copyText: vi.fn().mockResolvedValue(true) }))

import { Settings } from '../Settings'
import ICloudStep from './steps/ICloudStep'
import { createICloudController, type ControllerDeps, type ICloudController } from '../../lib/icloud/icloudSync'
import { getICloudState, installICloudActions, resetICloudState, useICloudState } from '../../lib/icloud/icloudState'
import { serializeRecord, validateSharedRecord, type SharedRecord, type Slot } from '../../lib/icloud/icloudRecord'
import { serializeKeyRecord, validateKeyRecord, type SharedKeyEntry } from '../../lib/icloud/keyRecord'
import type { ICloudNativeLayer, NativeKeyRecordStatus, NativeRecordRead } from '../../lib/icloud/icloudNativeTypes'
import { ICloudNativeError } from '../../lib/icloud/icloudNativeTypes'
import * as copy from '../../lib/icloud/icloudCopy'
import type { ApiKeyEntries, ApiKeyEntry, ExpectedKeyEntry, FileMetadata, FileOrigin, FilesStatus, KeySlot } from '../../lib/storage'
import type { SetupStatus } from '../../lib/setup/setupSummary'
import { SETUP_STEPS, type SetupStepProps } from '../../lib/setup/setupSteps'
import { TURN_ON_ICLOUD, TURN_ON_SYNC_KEYS } from '../../lib/setup/setupFlowCopy'
import { DEFAULT_TAB_ORDER, type ConfigurableTab } from '../../lib/tabLayout'

// ── Times and devices (made up) ──────────────────────────────────────────────
const ME = 'a'.repeat(32)
const PEER = 'f'.repeat(32)
const SHA = 'b'.repeat(64)
const NOW = Date.parse('2026-09-01T16:00:00.000Z')
/** Earlier than anything done in this run, on another device. */
const T_OLD = '2026-08-20T10:00:00.000Z'
/** The import, or the key typed, minutes ago in this run. */
const T_RUN = '2026-09-01T15:55:00.000Z'
/** After the import, before now: another device acted in those minutes. */
const T_LATER = '2026-09-01T15:58:00.000Z'
const THEIRS: FileOrigin = { deviceId: PEER, label: 'iPhone', platform: 'iphone' }
const FILENAME_HERE = 'MyEBirdData.csv'
const FILENAME_THERE = 'MyEBirdData-other.csv'
// Sentinel key values (never real keys), distinct so a swap is visible.
const K_TYPED = 'SENTINELtyped0x1A2B3C4D'
const K_PEER = 'SENTINELpeer0x5E6F7A8B'

// ── Scripted native layer: one container ─────────────────────────────────────
const EMPTY_FILE: NativeRecordRead['file'] = { present: false, downloaded: false, downloading: false, byteLength: null, uploaded: false, uploading: false }
const NO_KEYS: NativeKeyRecordStatus = { present: false, downloaded: false, downloading: false, uploaded: false, uploading: false }

function fileRec(slot: Slot, uploadedAt: string, origin: FileOrigin = THEIRS, filename = FILENAME_THERE): SharedRecord {
  return { version: 1, slot, state: 'file', filename, uploadedAt, origin, byteLength: 1000, sha256: SHA }
}
function clearedRec(slot: Slot, clearedAt: string): SharedRecord {
  return { version: 1, slot, state: 'cleared', clearedAt, origin: THEIRS }
}

function makeNative() {
  const container = {
    record: { ebird: null, ml: null } as Record<Slot, string | null>,
    file: { ebird: { ...EMPTY_FILE }, ml: { ...EMPTY_FILE } } as Record<Slot, NativeRecordRead['file']>,
    keys: null as string | null,
    keyStatus: { ...NO_KEYS },
  }
  const calls: Array<{ cmd: string; args: unknown[] }> = []
  const rec = (cmd: string, ...args: unknown[]) => { calls.push({ cmd, args }) }
  const native: ICloudNativeLayer = {
    async status() { rec('status'); return { state: 'available', deviceLabel: 'Test Mac', platform: 'mac' } },
    async readRecord(slot) { rec('readRecord', slot); return { record: container.record[slot], file: { ...container.file[slot] } } },
    async push(slot, filename, uploadedAt, origin) {
      rec('push', slot, filename, uploadedAt, origin)
      container.record[slot] = serializeRecord(fileRec(slot, uploadedAt, { ...origin }, filename))
      container.file[slot] = { present: true, downloaded: true, downloading: false, byteLength: 1000, uploaded: true, uploading: false }
      return { sha256: SHA, byteLength: 1000, uploaded: true }
    },
    async pushCleared(slot, clearedAt, origin) {
      rec('pushCleared', slot, clearedAt, origin)
      container.record[slot] = serializeRecord({ version: 1, slot, state: 'cleared', clearedAt, origin: { ...origin } })
      container.file[slot] = { ...EMPTY_FILE }
    },
    async pull(slot, sha, len) { rec('pull', slot, sha, len) },
    async startDownload(slot) { rec('startDownload', slot) },
    async removeAll() { rec('removeAll'); return { removed: 0 } },
    async readKeys(mode) {
      rec('readKeys', mode)
      return { record: mode === 'record' ? container.keys : null, status: { ...container.keyStatus, present: container.keys !== null } }
    },
    async writeKeys(deviceId, slots) {
      rec('writeKeys', deviceId, slots)
      container.keys = serializeKeyRecord(slots)
      container.keyStatus = { present: true, downloaded: true, downloading: false, uploaded: true, uploading: false }
      return { uploaded: true }
    },
    async removeKeys() { rec('removeKeys'); return { removed: 0 } },
    async watch(enabled) { rec('watch', enabled) },
    async listItems(kind) { rec('listItems', kind); return { items: [], truncated: false } },
    async pushItem(item) { rec('pushItem', item); throw new ICloudNativeError('local-missing') },
    async pushItemsCleared(counties) { rec('pushItemsCleared', counties); return { failed: [] } },
    async pullItem(item) { rec('pullItem', item); return {} },
    async startDownloadItem(item) { rec('startDownloadItem', item) },
    async removeItem(item) { rec('removeItem', item); return { removed: 0 } },
    async removeItems(kind) { rec('removeItems', kind); return { removed: 0 } },
    async onChanged() { return () => {} },
    async onIdentityChanged() { return () => {} },
  }
  return {
    native, container, calls,
    setSharedFile(slot: Slot, r: SharedRecord | null, downloaded = true) {
      container.record[slot] = r ? serializeRecord(r) : null
      container.file[slot] = r?.state === 'file'
        ? { present: true, downloaded, downloading: false, byteLength: downloaded ? 1000 : null, uploaded: true, uploading: false }
        : { ...EMPTY_FILE }
    },
    setSharedKeys(slots: Partial<Record<KeySlot, SharedKeyEntry | null>> | null) {
      container.keys = slots ? serializeKeyRecord(slots) : null
      container.keyStatus = slots ? { present: true, downloaded: true, downloading: false, uploaded: true, uploading: false } : { ...NO_KEYS }
    },
    sharedFile(slot: Slot): SharedRecord | null {
      const raw = container.record[slot]
      if (raw === null) return null
      const v = validateSharedRecord(raw, slot, NOW)
      return v.ok ? v.record : null
    },
    sharedKeys() {
      const v = validateKeyRecord(container.keys, NOW)
      return v.ok ? v.slots : null
    },
  }
}

// ── In-memory storage with the seam's guard semantics ────────────────────────
function sameLocalEntry(current: ApiKeyEntry | null, expect: ExpectedKeyEntry): boolean {
  if (current === null || expect === null) return current === null && expect === null
  if (current.state !== expect.state) return false
  if (current.state === 'key' && expect.state === 'key') return current.value === expect.value && current.changedAt === expect.changedAt
  if (current.state === 'cleared' && expect.state === 'cleared') return current.clearedAt === expect.clearedAt
  return false
}

function makeStorage(meta: FilesStatus, keys: Partial<Record<KeySlot, ApiKeyEntry | null>>) {
  const settings: Record<string, unknown> = {}
  const files: FilesStatus = { ebird: meta.ebird, ml: meta.ml }
  const csv: Record<Slot, string | null> = { ebird: meta.ebird ? 'local-ebird' : null, ml: meta.ml ? 'local-ml' : null }
  const entries: ApiKeyEntries = { ebird: keys.ebird ?? null, openweather: keys.openweather ?? null }
  const clone = (e: ApiKeyEntry | null): ApiKeyEntry | null => (e ? JSON.parse(JSON.stringify(e)) : null)
  const storage: ControllerDeps['storage'] = {
    async getSetting<T>(key: string) { return (settings[key] as T) ?? null },
    async setSetting<T>(key: string, value: T) { settings[key] = JSON.parse(JSON.stringify(value)) },
    async getFilesStatus() { return { ebird: files.ebird, ml: files.ml } },
    async deleteFile(name) { files[name] = null; csv[name] = null },
    async applySyncedFile(name, entry: FileMetadata, expect, materialize) {
      if ((files[name]?.uploadedAt ?? null) !== expect) return false
      await materialize()
      csv[name] = 'pulled'
      files[name] = entry
      return true
    },
    async applySyncedClear(name, expect) {
      if ((files[name]?.uploadedAt ?? null) !== expect) return false
      files[name] = null
      csv[name] = null
      return true
    },
    async stampFileOrigin(name, origin: FileOrigin, expectUploadedAt) {
      const cur = files[name]
      if (!cur || cur.uploadedAt !== expectUploadedAt || cur.origin) return false
      files[name] = { ...cur, origin }
      return true
    },
    async getApiKeyEntries() { return { ebird: clone(entries.ebird), openweather: clone(entries.openweather) } },
    async clearApiKeyWithMarker(slot, m) { entries[slot] = { state: 'cleared', clearedAt: m.clearedAt, origin: m.origin } },
    async applySyncedKey(slot, e, expect, replaced) {
      if (!sameLocalEntry(entries[slot], expect)) return false
      entries[slot] = { state: 'key', value: e.value, changedAt: e.changedAt, origin: e.origin, replacedBySyncAt: replaced ? new Date(NOW).toISOString() : null }
      return true
    },
    async applySyncedKeyClear(slot, m, expect) {
      if (!sameLocalEntry(entries[slot], expect)) return false
      entries[slot] = { state: 'cleared', clearedAt: m.clearedAt, origin: m.origin }
      return true
    },
    async stampApiKeyEntry(slot, stamp, expectValue) {
      const c = entries[slot]
      if (!c || c.state !== 'key' || c.value !== expectValue) return false
      entries[slot] = { ...c, changedAt: stamp.changedAt, origin: stamp.origin }
      return true
    },
    async getBarChartFiles() { return { version: 1 as const, counties: {} } },
    async applySyncedBarChartFile() { return false },
    async applySyncedBarChartClear() { return false },
    async stampBarChartOrigin() { return false },
  }
  return { storage, files, csv, keys: entries }
}

function makeDeps(native: ICloudNativeLayer, storage: ControllerDeps['storage']): ControllerDeps {
  return {
    native,
    storage,
    invalidate: () => {},
    purgeDerived: async () => [],
    notifyFilesChanged: () => {},
    subscribeFilesChanged: () => () => {},
    invalidateKey: () => {},
    notifyKeysChanged: () => {},
    subscribeKeysChanged: () => () => {},
    notifyBarChartFilesChanged: () => {},
    subscribeBarChartFilesChanged: () => () => {},
    mergeDayObsSnapshot: async () => ({ admitted: 0, changed: false }),
    dayObsPurgeGeneration: () => 0,
    awaitDayObsWrites: async () => {},
    now: () => NOW,
    mintDeviceId: () => ME,
    view: null,
    log: () => {},
    pollIntervalMs: 60_000_000,
    eventDebounceMs: 1,
    checkDownloadWaitMs: 5,
    downloadNowWaitMs: 5,
    downloadPollMs: 1,
  }
}
const settle = () => new Promise(r => setTimeout(r, 10))

// ── The two paths ────────────────────────────────────────────────────────────
type Path = 'flow' | 'settings'

/** The step as the body renders it: its status follows the store, as useSetupStatus's does. */
function FlowICloudStep({ filesInRun, keysInRun }: { filesInRun: ReadonlySet<Slot>; keysInRun: ReadonlySet<KeySlot> }) {
  const ics = useICloudState()
  const status: SetupStatus = {
    ready: true, files: { ebird: null, ml: null }, keys: { ebird: false, openweather: false }, ics, icloudShown: true,
    alerts: null, location: null, locationRun: null, locationPending: false, importing: {},
  }
  const steps = SETUP_STEPS.filter(s => s.id !== 'alerts')
  const icloudIndex = steps.findIndex(s => s.id === 'icloud')
  const props: SetupStepProps = {
    mode: 'first-run', status, here: 'this Mac', kind: 'mac', ipad: false, mobile: false, imports: {},
    filesInRun, keysInRun, steps, index: icloudIndex,
    labels: { returnTo: null, passOver: false, icloudIndex, nextIndex: icloudIndex + 1, nextPassesOver: false, laterInSetup: true },
    nextLine: null, goForward: () => {}, goBack: () => {}, goToICloud: () => {}, announce: () => {},
    onClosingMounted: () => {}, finish: () => {}, importFile: () => {},
    saveKey: async () => ({ kind: 'saved' }), locationAsked: () => () => {},
  }
  return <ICloudStep {...props} />
}

function renderSettings() {
  return render(
    <Settings
      onOpenHelp={vi.fn()} onRunSetup={vi.fn()}
      textScale={1} onTextScaleChange={vi.fn()}
      tabOrder={[...DEFAULT_TAB_ORDER]} tabHidden={new Set<ConfigurableTab>()}
      onReorder={vi.fn()} onToggleVisibility={vi.fn()} onRestoreDefaults={vi.fn()}
      disableEmbeddedMedia={false} embeddedMediaPreferenceSaving={false}
      embeddedMediaPreferenceError={null} onDisableEmbeddedMediaChange={vi.fn()}
    />,
  )
}

/** Awaits the call's own promise (the spy calls through), then the check's download wait. */
async function awaitCall(spy: { mock: { results: Array<{ value: unknown }> } }) {
  await waitFor(() => expect(spy.mock.results.length).toBe(1))
  await spy.mock.results[0]!.value
  await settle()
}

/** Turn iCloud Sync on by one path. Returns the spies on both enable actions. */
async function turnOnFiles(c: ICloudController, path: Path, filesInRun: ReadonlySet<Slot>, keysInRun: ReadonlySet<KeySlot>) {
  const enable = vi.spyOn(c, 'enable')
  const enableKeys = vi.spyOn(c, 'enableKeys')
  if (path === 'flow') {
    render(<FlowICloudStep filesInRun={filesInRun} keysInRun={keysInRun} />)
    fireEvent.click(screen.getByRole('button', { name: TURN_ON_ICLOUD }))
    // The flow's yes opens no dialog and calls the action straight away.
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(enable).toHaveBeenCalledTimes(1)
  } else {
    renderSettings()
    fireEvent.click(await screen.findByRole('switch', { name: copy.ICS_HEADER }))
    const dialog = await screen.findByRole('dialog', { name: copy.ENABLE_TITLE })
    fireEvent.click(within(dialog).getByRole('button', { name: copy.BUTTONS.turnOn }))
    expect(enable).toHaveBeenCalledTimes(1)
  }
  expect(enable.mock.calls[0]).toEqual([])
  await awaitCall(enable)
  expect(getICloudState().syncEnabled).toBe(true)
  return { enable, enableKeys }
}

async function turnOnKeys(path: Path, enableKeys: ReturnType<typeof vi.spyOn>) {
  if (path === 'flow') {
    // The same step, now on: its Sync API keys offer.
    const yes = await screen.findByRole('button', { name: TURN_ON_SYNC_KEYS })
    fireEvent.click(yes)
    expect(screen.queryByRole('dialog')).toBeNull()
  } else {
    fireEvent.click(await screen.findByRole('switch', { name: copy.KEY_SWITCH_LABEL }))
    const dialog = await screen.findByRole('dialog', { name: copy.ENABLE_KEYS_TITLE })
    fireEvent.click(within(dialog).getByRole('button', { name: copy.BUTTONS.turnOn }))
  }
  expect(enableKeys).toHaveBeenCalledTimes(1)
  expect(enableKeys.mock.calls[0]).toEqual([])
  await awaitCall(enableKeys)
  expect(getICloudState().keySyncEnabled).toBe(true)
}

beforeEach(() => {
  resetICloudState()
})
afterEach(() => {
  cleanup()
  installICloudActions(null)
  vi.restoreAllMocks()
})

// ── Files: section 6.6's first table ─────────────────────────────────────────
const imported: FileMetadata = { filename: FILENAME_HERE, uploadedAt: T_RUN }
const MINE_AFTER: FileOrigin = { deviceId: ME, label: 'Test Mac', platform: 'mac' }

interface FileCase {
  row: string
  local: FileMetadata | null
  shared: SharedRecord | null
  downloaded?: boolean
  /** The row of the table, as an outcome. */
  expect: {
    file: Pick<FileMetadata, 'filename' | 'uploadedAt'> | null
    /** The record iCloud holds afterwards: whose and from when, or cleared, or nothing. */
    shared: { state: 'file'; uploadedAt: string; deviceId: string } | { state: 'cleared' } | null
    pulled: boolean
    slotState: string | null
  }
}

const FILE_CASES: FileCase[] = [
  {
    row: 'the file just imported, nothing in iCloud: the file goes up',
    local: imported, shared: null,
    expect: { file: { filename: FILENAME_HERE, uploadedAt: T_RUN }, shared: { state: 'file', uploadedAt: T_RUN, deviceId: ME }, pulled: false, slotState: 'up-to-date' },
  },
  {
    row: 'the file just imported, a copy uploaded earlier: the file goes up and replaces it',
    local: imported, shared: fileRec('ebird', T_OLD),
    expect: { file: { filename: FILENAME_HERE, uploadedAt: T_RUN }, shared: { state: 'file', uploadedAt: T_RUN, deviceId: ME }, pulled: false, slotState: 'up-to-date' },
  },
  {
    row: 'the file just imported, a copy uploaded later and downloaded: that copy replaces the file here',
    local: imported, shared: fileRec('ebird', T_LATER),
    expect: { file: { filename: FILENAME_THERE, uploadedAt: T_LATER }, shared: { state: 'file', uploadedAt: T_LATER, deviceId: PEER }, pulled: true, slotState: 'up-to-date' },
  },
  {
    row: 'the file just imported, a copy uploaded later and not downloaded: the file here stays meanwhile, the row reads not downloaded',
    local: imported, shared: fileRec('ebird', T_LATER), downloaded: false,
    expect: { file: { filename: FILENAME_HERE, uploadedAt: T_RUN }, shared: { state: 'file', uploadedAt: T_LATER, deviceId: PEER }, pulled: false, slotState: 'in-icloud-not-downloaded' },
  },
  {
    row: 'the file just imported, a clear recorded before the import: the file goes up',
    local: imported, shared: clearedRec('ebird', T_OLD),
    expect: { file: { filename: FILENAME_HERE, uploadedAt: T_RUN }, shared: { state: 'file', uploadedAt: T_RUN, deviceId: ME }, pulled: false, slotState: 'up-to-date' },
  },
  {
    row: 'the file just imported, a clear recorded after the import: the file here is removed',
    local: imported, shared: clearedRec('ebird', T_LATER),
    expect: { file: null, shared: { state: 'cleared' }, pulled: false, slotState: null },
  },
  {
    row: 'nothing here, a copy in iCloud: it comes down',
    local: null, shared: fileRec('ebird', T_OLD),
    expect: { file: { filename: FILENAME_THERE, uploadedAt: T_OLD }, shared: { state: 'file', uploadedAt: T_OLD, deviceId: PEER }, pulled: true, slotState: 'up-to-date' },
  },
]

async function runFileCase(fc: FileCase, path: Path) {
  resetICloudState()
  const n = makeNative()
  n.setSharedFile('ebird', fc.shared, fc.downloaded ?? true)
  const st = makeStorage({ ebird: fc.local ? { ...fc.local } : null, ml: null }, {})
  const c = createICloudController(makeDeps(n.native, st.storage))
  await c.boot()
  expect(n.calls.map(x => x.cmd)).toEqual(['status'])
  const filesInRun = new Set<Slot>(fc.local ? ['ebird'] : [])
  await turnOnFiles(c, path, filesInRun, new Set())
  const view = getICloudState().slots.ebird
  const shared = n.sharedFile('ebird')
  const end = {
    file: st.files.ebird ? { ...st.files.ebird } : null,
    csv: st.csv.ebird,
    shared: shared === null ? null
      : shared.state === 'file' ? { state: 'file' as const, uploadedAt: shared.uploadedAt, deviceId: shared.origin.deviceId, filename: shared.filename }
      : { state: 'cleared' as const },
    pulled: n.calls.some(x => x.cmd === 'pull'),
    slot: view ? { state: view.state, fromThisDevice: view.fromThisDevice, replacedAt: view.replacedAt ?? null } : null,
    pushes: n.calls.filter(x => x.cmd === 'push').length,
  }
  cleanup()
  c.dispose()
  return end
}

describe('a file imported by hand, then the yes on the iCloud Sync step (section 6.6, files)', () => {
  it.each(FILE_CASES)('$row: the flow leaves what Settings leaves, and what the table says', async fc => {
    const flow = await runFileCase(fc, 'flow')
    const settings = await runFileCase(fc, 'settings')
    // The two paths, compared to each other.
    expect(flow).toEqual(settings)
    // ...and to the table's row.
    if (fc.expect.file === null) expect(flow.file).toBeNull()
    else expect(flow.file).toMatchObject(fc.expect.file)
    if (fc.expect.shared === null) expect(flow.shared).toBeNull()
    else expect(flow.shared).toMatchObject(fc.expect.shared)
    expect(flow.pulled).toBe(fc.expect.pulled)
    expect(flow.slot?.state ?? null).toBe(fc.expect.slotState)
    // A file that went up carries this device as its origin afterwards.
    if (fc.expect.shared && fc.expect.shared.state === 'file' && fc.expect.shared.deviceId === ME) {
      expect(flow.file?.origin).toEqual(MINE_AFTER)
      expect(flow.slot?.fromThisDevice).toBe(true)
    }
  })
})

// ── Keys: section 6.6's second table ─────────────────────────────────────────
const typed: ApiKeyEntry = { state: 'key', value: K_TYPED, changedAt: T_RUN, origin: null, replacedBySyncAt: null }
const sharedKey = (value: string, changedAt: string): SharedKeyEntry => ({ state: 'key', value, changedAt, origin: THEIRS })

interface KeyCase {
  row: string
  local: ApiKeyEntry | null
  shared: SharedKeyEntry | null
  expect: {
    /** The value on this device afterwards, and whether the row reports a replacement. */
    local: { value: string; replaced: boolean } | null
    /** The shared entry afterwards: its value, time and device. */
    shared: { value: string; changedAt: string; deviceId: string } | null
  }
}

const KEY_CASES: KeyCase[] = [
  {
    row: 'a key typed, nothing in iCloud: the key goes up',
    local: typed, shared: null,
    expect: { local: { value: K_TYPED, replaced: false }, shared: { value: K_TYPED, changedAt: T_RUN, deviceId: ME } },
  },
  {
    row: 'a key typed, the same key changed earlier on another device: it goes up with this device\'s time and name',
    local: typed, shared: sharedKey(K_TYPED, T_OLD),
    expect: { local: { value: K_TYPED, replaced: false }, shared: { value: K_TYPED, changedAt: T_RUN, deviceId: ME } },
  },
  {
    row: 'a key typed, a different key changed earlier: the typed key goes up and replaces it',
    local: typed, shared: sharedKey(K_PEER, T_OLD),
    expect: { local: { value: K_TYPED, replaced: false }, shared: { value: K_TYPED, changedAt: T_RUN, deviceId: ME } },
  },
  {
    row: 'a key typed, a clear recorded earlier: the typed key goes up',
    local: typed, shared: { state: 'cleared', clearedAt: T_OLD, origin: THEIRS },
    expect: { local: { value: K_TYPED, replaced: false }, shared: { value: K_TYPED, changedAt: T_RUN, deviceId: ME } },
  },
  {
    row: 'a key typed, a different key changed later: the shared key replaces the typed one, and the row says so',
    local: typed, shared: sharedKey(K_PEER, T_LATER),
    expect: { local: { value: K_PEER, replaced: true }, shared: { value: K_PEER, changedAt: T_LATER, deviceId: PEER } },
  },
  {
    row: 'nothing typed, a key in iCloud: the device takes the shared key',
    local: null, shared: sharedKey(K_PEER, T_OLD),
    expect: { local: { value: K_PEER, replaced: false }, shared: { value: K_PEER, changedAt: T_OLD, deviceId: PEER } },
  },
]

async function runKeyCase(kc: KeyCase, path: Path) {
  resetICloudState()
  const n = makeNative()
  n.setSharedKeys(kc.shared ? { ebird: kc.shared } : null)
  const st = makeStorage({ ebird: null, ml: null }, { ebird: kc.local ? { ...kc.local } : null })
  const c = createICloudController(makeDeps(n.native, st.storage))
  await c.boot()
  const keysInRun = new Set<KeySlot>(kc.local ? ['ebird'] : [])
  const { enableKeys } = await turnOnFiles(c, path, new Set(), keysInRun)
  // Before the key yes, with only iCloud Sync on, nothing about keys was written.
  expect(n.calls.some(x => x.cmd === 'writeKeys')).toBe(false)
  expect(n.calls.filter(x => x.cmd === 'readKeys').every(x => x.args[0] !== 'record')).toBe(true)
  await turnOnKeys(path, enableKeys)
  const local = st.keys.ebird
  const shared = n.sharedKeys()?.ebird ?? null
  const view = getICloudState().keySlots.ebird
  const end = {
    local: local && local.state === 'key'
      ? { value: local.value, changedAt: local.changedAt, deviceId: local.origin?.deviceId ?? null, replaced: local.replacedBySyncAt !== null }
      : local,
    shared: shared && shared.state === 'key'
      ? { value: shared.value, changedAt: shared.changedAt, deviceId: shared.origin.deviceId }
      : shared,
    slot: view ? { state: view.state, fromThisDevice: view.fromThisDevice, replaced: view.replacedAt !== undefined } : null,
  }
  cleanup()
  c.dispose()
  return end
}

describe('a key saved on the keys step, then the yes to Sync API keys (section 6.6, keys)', () => {
  it.each(KEY_CASES)('$row: the flow leaves what Settings leaves, and what the table says', async kc => {
    const flow = await runKeyCase(kc, 'flow')
    const settings = await runKeyCase(kc, 'settings')
    expect(flow).toEqual(settings)
    expect(flow.local).toMatchObject(kc.expect.local!)
    expect(flow.shared).toMatchObject(kc.expect.shared!)
  })
})

// ── The action is the same one, and it is called once ────────────────────────
describe('the yes is Settings\' own action, called once, with nothing of its own between', () => {
  it('ICloudStep names icloudActions.enable and icloudActions.enableKeys, each once, and no other iCloud action', async () => {
    const { readSource, stripComments } = await import('../../test/sourceScan')
    const step = stripComments(readSource('components/setup/steps/ICloudStep.tsx'))
    const settings = stripComments(readSource('components/Settings.tsx'))
    const actions = (src: string) => [...src.matchAll(/icloudActions\.(\w+)\(/g)].map(m => m[1]).sort()
    // The strip, proven: a call named only inside a comment is not counted.
    const fixture = '// void icloudActions.disable()\n/* icloudActions.checkNow() */\nconst x = 1'
    expect(actions(fixture)).toEqual(['checkNow', 'disable'])
    expect(actions(stripComments(fixture))).toEqual([])
    expect(actions(step)).toEqual(['enable', 'enableKeys'])
    // Settings' Turn on calls the same two.
    expect(actions(settings)).toEqual(expect.arrayContaining(['enable', 'enableKeys']))
  })
})
