// The flow's steps, as one array in the user's order (first-run-setup-flow
// schema.md section 3, S-5 and S-20). The array's order IS the flow's order:
// there is no order field and no sort. A step that does not apply is filtered
// out once, when the flow opens, and is then not in the document and not
// counted in the position line.
//
// Lazy: this module is reached only from SetupFlowBody. It imports statically
// only the predicates each entry's `applies` reads; every step component, and
// whatever copy it pulls, arrives through that entry's own `load()`, so the
// Alerts step's copy is fetched only where that step is shown (section 9).

import type { ComponentType, ReactNode } from 'react'
import { showICloudSync, showSetupLocationStep } from '../platformGates'
import type { SetupPlatformKind } from '../platformGates'
import { alertsSupported } from '../alerts/alertsState'
import type { ApiKeySaveResult } from '../apiKeySave'
import type { DataFileSlot, NativePickResult } from '../dataFileImport'
import type { KeySlot } from '../storage'
import type { LocationPermissionOutcome } from '../location'
import type { SetupStatus } from './setupSummary'
import type { DetourLabels } from './setupDetour'

export type SetupItemId =
  | 'ebird-backup' | 'ml-export' | 'ebird-key' | 'openweather-key'
  | 'location' | 'alerts' | 'icloud-sync' | 'key-sync'

/** The two things the app needs in order to work (FR-72). The only place
 *  either is named as needed: every mark in the flow reads isEssential. */
export const SETUP_ESSENTIALS: readonly SetupItemId[] = ['ebird-backup', 'ebird-key']

export function isEssential(id: SetupItemId): boolean {
  return SETUP_ESSENTIALS.includes(id)
}

export type SetupStepId =
  | 'welcome' | 'ebird-backup' | 'ml-export' | 'ebird-key' | 'openweather-key'
  | 'location' | 'alerts' | 'icloud' | 'closing'

export type SetupMode = 'first-run' | 'rerun'

/** What the body hands every step. Navigation and the run's bookkeeping are
 *  functions the body owns, so a result that lands after the step was left is
 *  still counted (schema.md sections 6.4 and 8), and nothing here carries a
 *  key value or a coordinate. */
/** A file import begun in this run, as the step shows it. */
export type FileImportView =
  | { kind: 'running'; filename: string | null }
  | { kind: 'saved' }
  | { kind: 'refused'; line: string }

export interface SetupStepProps {
  mode: SetupMode
  status: SetupStatus
  /** "this Mac", "this iPhone", "this server", "this device". */
  here: string
  kind: SetupPlatformKind
  ipad: boolean
  /** The phone and tablet apps say Import; the desktops and the web Upload. */
  mobile: boolean
  /** This run's imports, per slot, kept by the body. */
  imports: Readonly<Partial<Record<DataFileSlot, FileImportView>>>
  /** What was done by hand in this run (FR-79): slot names only. */
  filesInRun: ReadonlySet<DataFileSlot>
  keysInRun: ReadonlySet<KeySlot>
  steps: readonly SetupStepDescriptor[]
  index: number
  labels: DetourLabels
  /** The Next line, rendered by the step between its actions and its iCloud
   *  line, so the document order is the design's. Null on the closing step. */
  nextLine: ReactNode
  goForward: () => void
  goBack: () => void
  /** The detour's move to the iCloud Sync step (FR-82). Moves only. */
  goToICloud: () => void
  announce: (text: string, assertive?: boolean) => void
  /** The closing step tells the host it is mounted, so the host hides its exit
   *  only once the step's own finishing control exists (section 9). */
  onClosingMounted: (mounted: boolean) => void
  finish: () => void
  /** Starts an import through the shared path and keeps the run's set
   *  (section 6.4). The step passes the start function; the body owns the
   *  promise, the busy state and the result, so Back to the step shows them. */
  importFile: (slot: DataFileSlot, start: () => Promise<NativePickResult>, filename: string | null) => void
  /** The one key save, with the run's key set kept by the body. */
  saveKey: (slot: KeySlot, raw: string) => Promise<ApiKeySaveResult>
  /** Location: the step calls requestLocationPermission in its own yes and
   *  reports here; the body keeps the run's answer and the pending flag under
   *  the run token. */
  locationAsked: () => (outcome: LocationPermissionOutcome) => void
}

export interface SetupStepDescriptor {
  /** A fixed literal, never built from content. */
  id: SetupStepId
  /** One named predicate (schema.md section 4), read once when the flow opens. */
  applies: () => boolean
  /** What the step is about; empty for the welcome and closing steps. */
  covers: readonly SetupItemId[]
  load: () => Promise<{ default: ComponentType<SetupStepProps> }>
}

const always = () => true

export const SETUP_STEPS: readonly SetupStepDescriptor[] = [
  { id: 'welcome', applies: always, covers: [], load: () => import('../../components/setup/steps/WelcomeStep') },
  { id: 'ebird-backup', applies: always, covers: ['ebird-backup'], load: () => import('../../components/setup/steps/EbirdBackupStep') },
  { id: 'ml-export', applies: always, covers: ['ml-export'], load: () => import('../../components/setup/steps/MlExportStep') },
  { id: 'ebird-key', applies: always, covers: ['ebird-key'], load: () => import('../../components/setup/steps/EbirdKeyStep') },
  { id: 'openweather-key', applies: always, covers: ['openweather-key'], load: () => import('../../components/setup/steps/OpenWeatherKeyStep') },
  { id: 'location', applies: showSetupLocationStep, covers: ['location'], load: () => import('../../components/setup/steps/LocationStep') },
  { id: 'alerts', applies: alertsSupported, covers: ['alerts'], load: () => import('../../components/setup/steps/AlertsStep') },
  { id: 'icloud', applies: showICloudSync, covers: ['icloud-sync', 'key-sync'], load: () => import('../../components/setup/steps/ICloudStep') },
  { id: 'closing', applies: always, covers: [], load: () => import('../../components/setup/steps/ClosingStep') },
]

/** The steps present on this platform, in the array's order. */
export function stepsFor(): readonly SetupStepDescriptor[] {
  return SETUP_STEPS.filter(s => s.applies())
}

/** The step's needed or optional mark, from its first covered item; null on
 *  the welcome and closing steps. */
export function stepMarkItem(step: SetupStepDescriptor): SetupItemId | null {
  return step.covers[0] ?? null
}
