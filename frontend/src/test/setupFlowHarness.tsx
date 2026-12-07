// The whole setup flow, rendered for the body-level suites (first-run-setup-flow
// schema.md section 20.1: setupFlow, setupDetour, icloudRunSentence and the
// host's own suite). The REAL host, body and steps run; only the outermost
// seams are faked:
//
// - every method of the `storage` instance is spied, reads answer from a small
//   in-memory state and every other call is recorded, so "no storage write but
//   the marker" is a count over one log, not a list of methods someone thought
//   to watch;
// - the iCloud and Alerts action slots get spies (installICloudActions,
//   installAlertsActions), and their stores are driven through their own
//   setters, exactly as the controllers drive them;
// - the platform comes from the os plugin's probe and __TAURI_INTERNALS__,
//   which each suite mocks itself (vi.mock hoists per file), handing its
//   hoisted objects to `applyConfig`.
//
// The shell stands in for App: it renders a <main> that can take focus, the
// host while open, and a Documentation stand-in above it. Closing writes the
// marker through the real markSetupSeen, as App's closeSetup does, so a marker
// count is a count of real seam writes.
//
// Synthetic values only: no real key, file or id appears here.

import { vi, expect } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { storage, type FilesStatus, type FileMetadata, type KeySlot } from '../lib/storage'
import {
  installICloudActions, resetICloudState, setICloudState, type ICloudActions, type ICloudState,
} from '../lib/icloud/icloudState'
import { installAlertsActions, resetAlertsState, type AlertsActions } from '../lib/alerts/alertsState'
import { notifyFilesChanged } from '../lib/filesChanged'
import { notifyKeysChanged } from '../lib/keysChanged'
import { markSetupSeen } from '../lib/setup/setupLaunch'
import { SetupFlowHost } from '../components/setup/SetupFlowHost'
// tabOrderCoverage.test.ts reads every .tsx under src/ that is not a test
// file, this harness included, so its stand-in control renders through the
// shared primitive like any app control.
import { Button } from '../components/ui/Button'
import { SETUP_DIALOG_NAME, SKIP_SETUP } from '../lib/setup/setupShellCopy'
import { BACK, beginLabel, CONTINUE, finishLabel, GO_TO_ICLOUD, NOT_NOW, stepHeading } from '../lib/setup/setupFlowCopy'
import { SETUP_STEPS, stepsFor, type SetupMode, type SetupStepId } from '../lib/setup/setupSteps'

// ── Platform configurations (schema.md section 4) ────────────────────────────

export interface FlowConfig {
  name: string
  tauri: boolean
  /** What the os plugin's platform() reports. */
  os?: 'macos' | 'ios' | 'windows' | 'android'
  /** The iCloud store's own platform word, where iCloud Sync exists. */
  icsPlatform?: 'mac' | 'iphone' | 'ipad'
  secure?: boolean
  geo?: boolean
}

export const FLOW_CONFIGS: readonly FlowConfig[] = [
  { name: 'Mac', tauri: true, os: 'macos', icsPlatform: 'mac' },
  { name: 'iPhone and iPad', tauri: true, os: 'ios', icsPlatform: 'iphone' },
  { name: 'Windows', tauri: true, os: 'windows' },
  { name: 'Android', tauri: true, os: 'android' },
  { name: 'web, secure', tauri: false, secure: true, geo: true },
  { name: 'web, plain HTTP', tauri: false, secure: false, geo: true },
]

export const configNamed = (name: string): FlowConfig => {
  const c = FLOW_CONFIGS.find(x => x.name === name)
  if (!c) throw new Error(`no configuration named ${name}`)
  return c
}

const win = window as unknown as Record<string, unknown>
let secureDescriptor: PropertyDescriptor | undefined
let geoDescriptor: PropertyDescriptor | undefined
let saved = false

/** Points the platform probes at a configuration. `os` is the suite's hoisted
 *  object read by its `@tauri-apps/plugin-os` mock. */
export function applyConfig(c: FlowConfig, os: { name: string }): void {
  if (!saved) {
    secureDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    geoDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation')
    saved = true
  }
  if (c.tauri) win['__TAURI_INTERNALS__'] = {}
  else delete win['__TAURI_INTERNALS__']
  os.name = c.os ?? 'macos'
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: c.secure ?? false })
  if (c.geo || c.os === 'android') {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: vi.fn(), watchPosition: vi.fn(), clearWatch: vi.fn() },
    })
  } else {
    delete (navigator as unknown as Record<string, unknown>).geolocation
  }
}

/** Undoes applyConfig and the stores; call from afterEach. */
export function resetFlowWorld(): void {
  delete win['__TAURI_INTERNALS__']
  if (saved) {
    if (secureDescriptor) Object.defineProperty(window, 'isSecureContext', secureDescriptor)
    else delete (window as unknown as Record<string, unknown>).isSecureContext
    if (geoDescriptor) Object.defineProperty(navigator, 'geolocation', geoDescriptor)
    else delete (navigator as unknown as Record<string, unknown>).geolocation
    saved = false
  }
  installICloudActions(null)
  installAlertsActions(null)
  resetICloudState()
  resetAlertsState()
  vi.restoreAllMocks()
}

// ── Storage ──────────────────────────────────────────────────────────────────

export interface StorageCall { method: string; args: unknown[] }

export interface FakeStorage {
  calls: StorageCall[]
  /** Every call that is not a read (get*, read*). */
  writes(): StorageCall[]
  /** Writes other than the setup marker. */
  writesButMarker(): StorageCall[]
  /** setSetting('welcomeSeen', true) calls. */
  markerWrites(): StorageCall[]
  state: {
    files: FilesStatus
    keys: Partial<Record<KeySlot, string>>
    settings: Record<string, unknown>
  }
  /** Make the next getFilesStatus reject (an unreadable status). */
  failFilesStatus: boolean
  /** Make every setApiKey reject (a key save that fails). The call is still
   *  recorded in `calls`, as a write the seam was asked for. */
  failSetApiKey: boolean
}

const READ = /^(get|read)/

export interface StorageSeed {
  files?: Partial<FilesStatus>
  keys?: Partial<Record<KeySlot, string>>
  settings?: Record<string, unknown>
}

/** A stored file's metadata, with a made-up name and a fixed time. */
export function storedFile(filename: string, uploadedAt = '2026-03-04T15:06:00.000Z'): FileMetadata {
  return { filename, uploadedAt }
}

/** Spies every method of the storage instance (own and prototype). */
export function installStorage(seed: StorageSeed = {}): FakeStorage {
  const fake: FakeStorage = {
    calls: [],
    writes: () => fake.calls.filter(c => !READ.test(c.method)),
    writesButMarker: () => fake.writes().filter(c => !(c.method === 'setSetting' && c.args[0] === 'welcomeSeen')),
    markerWrites: () => fake.calls.filter(c => c.method === 'setSetting' && c.args[0] === 'welcomeSeen'),
    state: {
      files: { ebird: null, ml: null, ...seed.files },
      keys: { ...seed.keys },
      settings: { ...seed.settings },
    },
    failFilesStatus: false,
    failSetApiKey: false,
  }
  const target = storage as unknown as Record<string, (...args: unknown[]) => unknown>
  const names = new Set<string>()
  for (let o: object | null = storage; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
    for (const n of Object.getOwnPropertyNames(o)) if (n !== 'constructor' && typeof target[n] === 'function') names.add(n)
  }
  const answer = (method: string, args: unknown[]): unknown => {
    const s = fake.state
    switch (method) {
      case 'getFilesStatus':
        if (fake.failFilesStatus) return Promise.reject(new Error('unreadable'))
        return Promise.resolve({ ...s.files })
      case 'getApiKey': return Promise.resolve(s.keys[args[0] as KeySlot] ?? null)
      case 'getApiKeyEntries': return Promise.resolve({})
      case 'getSetting': return Promise.resolve(args[0] as string in s.settings ? s.settings[args[0] as string] : null)
      case 'setSetting': s.settings[args[0] as string] = args[1]; return Promise.resolve()
      case 'setApiKey':
        if (fake.failSetApiKey) return Promise.reject(new Error('not saved'))
        s.keys[args[0] as KeySlot] = args[1] as string
        return Promise.resolve()
      case 'deleteApiKey': delete s.keys[args[0] as KeySlot]; return Promise.resolve()
      case 'writeFile': {
        const name = args[0] as 'ebird' | 'ml'
        s.files = { ...s.files, [name]: storedFile(args[2] as string, new Date().toISOString()) }
        return Promise.resolve()
      }
      case 'deleteFile': s.files = { ...s.files, [args[0] as 'ebird' | 'ml']: null }; return Promise.resolve()
      default:
        if (READ.test(method)) return Promise.resolve(null)
        return Promise.resolve(method.startsWith('apply') || method.startsWith('stamp') ? false : undefined)
    }
  }
  for (const n of names) {
    vi.spyOn(target, n).mockImplementation((...args: unknown[]) => {
      fake.calls.push({ method: n, args })
      return answer(n, args)
    })
  }
  return fake
}

/** A file or key arriving from outside the flow (a sync download, Settings),
 *  with the change signal the real writer fires. */
export function arriveFile(fake: FakeStorage, slot: 'ebird' | 'ml', filename: string): void {
  fake.state.files = { ...fake.state.files, [slot]: storedFile(filename) }
  act(() => { notifyFilesChanged() })
}
export function arriveKey(fake: FakeStorage, slot: KeySlot, value: string): void {
  fake.state.keys[slot] = value
  act(() => { notifyKeysChanged() })
}

// ── Action slots ─────────────────────────────────────────────────────────────

export type ICloudSpies = { [K in keyof ICloudActions]: ReturnType<typeof vi.fn> }

/** Every iCloud action a spy. `enable` and `enableKeys` resolve without
 *  touching the store unless a suite passes its own implementation. */
export function spyICloudActions(impl: Partial<Record<keyof ICloudActions, (...a: unknown[]) => unknown>> = {}): ICloudSpies {
  const names: (keyof ICloudActions)[] = [
    'enable', 'disable', 'checkNow', 'downloadNow', 'retry', 'removeFromICloud', 'clearWithSync', 'fileSaved',
    'downloadBarChartNow', 'retryBarChart', 'barChartSaved', 'barChartsCleared', 'enableKeys', 'disableKeys',
    'removeKeysFromICloud', 'clearKeyWithSync', 'retryKey', 'keySaved', 'detailsReport',
  ]
  const spies = {} as ICloudSpies
  for (const n of names) {
    const fallback = n === 'checkNow' ? async () => ({ ok: false, transferred: false, at: null })
      : n === 'clearWithSync' ? async () => []
      : n === 'detailsReport' ? async () => null
      : n === 'fileSaved' || n === 'barChartSaved' || n === 'keySaved' ? () => {}
      : async () => {}
    spies[n] = vi.fn(impl[n] ?? fallback)
  }
  installICloudActions(spies as unknown as ICloudActions)
  return spies
}

export type AlertsSpies = { [K in keyof AlertsActions]: ReturnType<typeof vi.fn> }

export function spyAlertsActions(): AlertsSpies {
  const spies = new Proxy({} as AlertsSpies, {
    get(t, k: string) {
      if (!(k in t)) (t as Record<string, unknown>)[k] = vi.fn(async () => undefined)
      return (t as Record<string, unknown>)[k]
    },
  })
  installAlertsActions(spies as unknown as AlertsActions)
  return spies
}

/** iCloud available with sync off, on a platform that has it. */
export function icloudAvailable(c: FlowConfig, patch: Partial<ICloudState> = {}): void {
  act(() => {
    setICloudState({ availability: 'available', platform: c.icsPlatform ?? null, deviceId: 'device-test-1', deviceLabel: 'Test device', ...patch })
  })
}

// ── Rendering ────────────────────────────────────────────────────────────────

export interface FlowHandle {
  onClose: ReturnType<typeof vi.fn>
  dialog(): HTMLElement
  isOpen(): boolean
  main(): HTMLElement
  openHelp(): void
  helpOpen(): boolean
  closeHelp(): void
  unmount(): void
}

export interface RenderFlowOptions {
  /** Draws Documentation in place of the stand-in (setupFlow.test.tsx passes
   *  the real HelpDocs, whose focus return is what QA-20 measures). */
  help?: (close: () => void) => ReactNode
}

/** Renders the App-shaped shell with the real host open in `mode`. */
export function renderFlow(mode: SetupMode = 'first-run', opts: RenderFlowOptions = {}): FlowHandle {
  const onClose = vi.fn()
  let setHelpRef: (v: boolean) => void = () => {}
  function Shell() {
    const [open, setOpen] = useState(true)
    const [help, setHelp] = useState(false)
    setHelpRef = setHelp
    return (
      <>
        <main tabIndex={-1} data-testid="sr-main">The launch tab</main>
        {open && (
          <SetupFlowHost
            mode={mode}
            onClose={() => { setOpen(false); onClose(); void markSetupSeen() }}
            onOpenHelp={() => setHelp(true)}
          />
        )}
        {help && (opts.help ? opts.help(() => setHelp(false)) : (
          <div role="dialog" aria-label="Documentation stand-in">
            <Button type="button" onClick={() => setHelp(false)}>Close documentation</Button>
          </div>
        ))}
      </>
    )
  }
  const r = render(<Shell />)
  return {
    onClose,
    dialog: () => screen.getByRole('dialog', { name: SETUP_DIALOG_NAME }),
    isOpen: () => screen.queryByRole('dialog', { name: SETUP_DIALOG_NAME }) !== null,
    main: () => screen.getByTestId('sr-main'),
    openHelp: () => act(() => setHelpRef(true)),
    helpOpen: () => screen.queryByRole('dialog', { name: 'Documentation stand-in' }) !== null,
    closeHelp: () => act(() => setHelpRef(false)),
    unmount: () => r.unmount(),
  }
}

// ── Reading and driving the flow ─────────────────────────────────────────────

export function headingNode(): HTMLElement | null {
  return document.getElementById('sr-setup-h')
}

/** The step showing, read back from the heading text. Null while loading. */
export function currentStepId(mode: SetupMode = 'first-run'): SetupStepId | null {
  const text = headingNode()?.textContent ?? ''
  if (headingNode()?.tagName !== 'H1') return null
  const hit = SETUP_STEPS.find(s => stepHeading(s.id, mode) === text)
  return hit ? hit.id : null
}

/** Waits until `id` is showing AND its lazy content has rendered a control. */
export async function waitForStep(id: SetupStepId, mode: SetupMode = 'first-run'): Promise<void> {
  await waitFor(() => {
    expect(currentStepId(mode)).toBe(id)
    const step = headingNode()!.closest('.sr-setup-step')!
    expect(step.querySelector('.sr-setup-actions button, .sr-setup-actions a')).not.toBeNull()
  })
}

/** The button in the step showing (not the band, not the rail) named `name`. */
export function stepButton(name: string | RegExp): HTMLElement {
  const step = headingNode()!.closest('.sr-setup-step') as HTMLElement
  return within(step).getByRole('button', { name })
}
export function queryStepButton(name: string | RegExp): HTMLElement | null {
  const step = headingNode()?.closest('.sr-setup-step') as HTMLElement | null
  return step ? within(step).queryByRole('button', { name }) : null
}

export function press(el: HTMLElement): void {
  fireEvent.click(el)
}

/** The step's own passing control: begin, Not now, Continue, or finish. */
export function passingControl(mode: SetupMode = 'first-run'): HTMLElement {
  const step = headingNode()!.closest('.sr-setup-step') as HTMLElement
  for (const name of [beginLabel(mode), NOT_NOW, CONTINUE, finishLabel(mode)]) {
    const all = within(step).queryAllByRole('button', { name })
    if (all.length > 1) throw new Error(`more than one "${name}" on ${currentStepId(mode)}`)
    if (all.length === 1) return all[0]
  }
  throw new Error(`no passing control on ${currentStepId(mode)}`)
}

/** The Skip setup control in the band, or null on the closing step. */
export function skipControl(): HTMLElement | null {
  return screen.queryByRole('button', { name: SKIP_SETUP })
}

/** Walks from the step showing to the closing step by passing controls only,
 *  returning the ids seen in order (the first included). */
export async function walkToClosing(mode: SetupMode = 'first-run', limit = 12): Promise<SetupStepId[]> {
  const seen: SetupStepId[] = []
  for (let i = 0; i < limit; i++) {
    const id = currentStepId(mode)
    if (id === null) throw new Error('no step showing')
    await waitForStep(id, mode)
    seen.push(id)
    if (id === 'closing') return seen
    press(passingControl(mode))
    await waitFor(() => expect(currentStepId(mode)).not.toBe(id))
  }
  throw new Error(`no closing step after ${limit} moves: ${seen.join(', ')}`)
}

// ── Moving one step, and the ways into the iCloud Sync step ──────────────────
// (added for setupDetour and icloudRunSentence, schema.md section 20.1)

/** Presses the step's passing control once; returns the step it lands on. */
export async function forwardOne(mode: SetupMode = 'first-run'): Promise<SetupStepId> {
  const was = currentStepId(mode)
  if (was === null) throw new Error('no step showing')
  await waitForStep(was, mode)
  press(passingControl(mode))
  await waitFor(() => expect(currentStepId(mode)).not.toBe(was))
  const now = currentStepId(mode)!
  await waitForStep(now, mode)
  return now
}

/** Presses the step's Back once; returns the step it lands on. */
export async function backOne(mode: SetupMode = 'first-run'): Promise<SetupStepId> {
  const was = currentStepId(mode)
  if (was === null) throw new Error('no step showing')
  await waitForStep(was, mode)
  press(stepButton(BACK))
  await waitFor(() => expect(currentStepId(mode)).not.toBe(was))
  const now = currentStepId(mode)!
  await waitForStep(now, mode)
  return now
}

/** Moves by passing controls and Back until `target` shows. Forward through
 *  the iCloud Sync step presses its passing control, which is an answer when
 *  the Sync API keys offer is showing, so a row that must not answer moves
 *  around it on purpose. Never goes past the closing step. */
export async function moveTo(target: SetupStepId, mode: SetupMode = 'first-run'): Promise<void> {
  const ids = stepsFor().map(s => s.id)
  if (!ids.includes(target)) throw new Error(`${target} is not a step in this configuration`)
  for (let i = 0; i < 24; i++) {
    const now = currentStepId(mode)
    if (now === null) throw new Error('no step showing')
    if (now === target) { await waitForStep(target, mode); return }
    if (ids.indexOf(now) < ids.indexOf(target)) await forwardOne(mode)
    else await backOne(mode)
  }
  throw new Error(`could not reach ${target}`)
}

/** The detour's action on the step showing, or null. */
export function detourAction(): HTMLElement | null {
  return queryStepButton(GO_TO_ICLOUD)
}

/** The four steps that carry the detour's action (FR-82), in list order. */
export const DETOUR_FROM = ['ebird-backup', 'ml-export', 'ebird-key', 'openweather-key'] as const satisfies readonly SetupStepId[]
export type DetourFrom = typeof DETOUR_FROM[number]

export type ICloudWay =
  | { name: string; kind: 'order' }
  | { name: string; kind: 'action'; from: DetourFrom }
  | { name: string; kind: 'back-from-closing' }

/** The one roster of ways into the iCloud Sync step (schema.md section 20.1):
 *  in list order, by the action from each of the four steps, and by Back from
 *  the closing step. Rows iterate it, so no way in is checked alone. */
export const ICLOUD_WAYS: readonly ICloudWay[] = [
  { name: 'in list order', kind: 'order' },
  ...DETOUR_FROM.map(from => ({ name: `the action on ${from}`, kind: 'action' as const, from })),
  { name: 'Back from the closing step', kind: 'back-from-closing' },
]

/** Reaches the iCloud Sync step by `way` from wherever the run is. In list
 *  order it moves to the step before and presses forward, so a pass-over
 *  lands on the closing step instead (the caller reads where it landed). */
export async function arriveAtICloud(way: ICloudWay, mode: SetupMode = 'first-run'): Promise<SetupStepId> {
  const ids = stepsFor().map(s => s.id)
  const ic = ids.indexOf('icloud')
  if (ic < 0) throw new Error('no iCloud Sync step in this configuration')
  if (way.kind === 'order') {
    await moveTo(ids[ic - 1], mode)
    return forwardOne(mode)
  }
  if (way.kind === 'action') {
    await moveTo(way.from, mode)
    const go = detourAction()
    if (go === null) throw new Error(`no ${GO_TO_ICLOUD} on ${way.from}`)
    press(go)
    await waitForStep('icloud', mode)
    return 'icloud'
  }
  await moveTo('closing', mode)
  return backOne(mode)
}

/** The step list's entries, in order. */
export function railItems(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('.sr-setup-rail ol > li')]
}
