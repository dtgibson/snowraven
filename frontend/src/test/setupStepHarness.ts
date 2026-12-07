// Shared fixtures for the setup flow's step suites (first-run-setup-flow
// schema.md section 20): a full iCloud snapshot, a full SetupStatus and a full
// SetupStepProps, each built from defaults with a patch, so a suite states only
// what its row is about. Synthetic values only; nothing here is a real key.

import { vi } from 'vitest'
import type { ICloudState } from '../lib/icloud/icloudState'
import type { AlertsSnapshot, AlertsState } from '../lib/alerts/alertsState'
import type { SetupStatus } from '../lib/setup/setupSummary'
import type { DetourLabels } from '../lib/setup/setupDetour'
import { SETUP_STEPS, type SetupStepId, type SetupStepProps } from '../lib/setup/setupSteps'
import type { FileMetadata } from '../lib/storage'

export function icsState(patch: Partial<ICloudState> = {}): ICloudState {
  return {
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
    keySlots: { ebird: null, openweather: null },
    ...patch,
  }
}

export function setupStatus(patch: Partial<SetupStatus> = {}): SetupStatus {
  return {
    ready: true,
    files: { ebird: null, ml: null },
    keys: { ebird: false, openweather: false },
    ics: icsState(),
    icloudShown: false,
    alerts: null,
    location: null,
    locationRun: null,
    locationPending: false,
    importing: {},
    ...patch,
  }
}

/** A stored file's metadata: a made-up name and a fixed upload time. */
export function fileMeta(filename: string, uploadedAt = '2026-03-04T15:06:00.000Z'): FileMetadata {
  return { filename, uploadedAt }
}

export function detourLabelsFixture(patch: Partial<DetourLabels> = {}): DetourLabels {
  return { returnTo: null, passOver: false, icloudIndex: null, nextIndex: null, nextPassesOver: false, laterInSetup: true, ...patch }
}

/** The steps of a configuration, by id, in the array's own order. */
export function stepsWith(ids: readonly SetupStepId[]) {
  return SETUP_STEPS.filter(s => ids.includes(s.id))
}

export function stepProps(patch: Partial<SetupStepProps> = {}): SetupStepProps {
  return {
    mode: 'first-run',
    status: setupStatus(),
    here: 'this Mac',
    kind: 'mac',
    ipad: false,
    mobile: false,
    imports: {},
    filesInRun: new Set(),
    keysInRun: new Set(),
    steps: SETUP_STEPS,
    index: 0,
    labels: detourLabelsFixture(),
    nextLine: null,
    goForward: vi.fn(),
    goBack: vi.fn(),
    goToICloud: vi.fn(),
    announce: vi.fn(),
    onClosingMounted: vi.fn(),
    finish: vi.fn(),
    importFile: vi.fn(),
    saveKey: vi.fn(async () => ({ kind: 'saved' as const })),
    locationAsked: vi.fn(() => vi.fn()),
    ...patch,
  }
}

/** An Alerts snapshot in native's shape, with a patch over its settings. */
export function alertsSnapshot(
  settings: Partial<AlertsSnapshot['settings']> = {},
  rest: Partial<Omit<AlertsSnapshot, 'settings'>> = {},
): AlertsSnapshot {
  return {
    settings: {
      version: 1,
      enabled: false,
      cadence: 'hourly',
      quietHours: { on: true, startMin: 1320, endMin: 420 },
      model: 'fixed',
      fixedPlace: null,
      radiusMi: 25,
      updatedAt: '2026-03-04T15:06:00Z',
      ...settings,
    },
    state: {
      version: 1, lastCheck: null, holdUntil: null, position: null, pending: null, scheduledEarliest: null, backgroundRefresh: 'available',
    },
    inbox: [],
    blocked: null,
    permissions: { notifications: 'not-determined', location: 'not-determined' },
    defaultLocation: null,
    now: '2026-03-04T15:06:00Z',
    ...rest,
  }
}

export function alertsStateFixture(snapshot: AlertsSnapshot | null, loaded = snapshot !== null): AlertsState {
  return { loaded, snapshot, busy: false, error: null, inboxViewedAt: null }
}
