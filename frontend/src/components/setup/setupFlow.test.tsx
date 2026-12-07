// @vitest-environment jsdom
//
// QA-09, QA-13, QA-20 to QA-23, QA-51, QA-52, QA-57 and QA-77
// (first-run-setup-flow schema.md section 20.1, the setupFlow row): the whole
// flow, real host, body and steps, walked by the controls a user has. Only the
// outermost seams are faked (src/test/setupFlowHarness.tsx): every storage
// method is a spy over a small state, the iCloud and Alerts action slots are
// spies, the os plugin and `invoke` are mocks, and the geolocation plugin is a
// mock whose request is counted.
//
// The consent contract has two halves. setupActionsSingleSite.test.ts holds the
// code shape (each ask has one call site, in its own step); this file holds the
// behavior: a walk by forward, Not now, Back and Skip makes ZERO calls to the
// native location command, the plugin's request, the browser's geolocation,
// either iCloud enable or the Alerts enable, and no storage write but the
// marker. `import.meta.env.DEV` is stubbed false so the Mac and Windows request
// reaches `invoke('get_location')`, as it does in a shipped app (in vitest DEV
// is true and the request would stop at its dev-mode answer, which no
// assertion here could tell from no request at all).
//
// Where focus goes on close: App itself is not rendered (it mounts every tab
// and their data seams). The App-shaped shell below copies App's close wiring
// line for line, and a source row here holds App.tsx to those lines; the
// two focus lines are also pinned by statementsPublishedClaims.test.ts, and
// the built-app harness (website/tools/verify/) reads the real thing. What the
// rows below prove is the host's half: one onClose per exit, and nothing in
// the host's teardown or any late async moves focus after App has placed it.
//
// Not duplicated here: Skip on every step and Escape (SetupFlowHost.test.tsx,
// QA-08 and QA-12), each step's own layouts (the step suites), the detour
// (setupDetour.test.tsx).
//
// Synthetic values only: made-up file names, an S9-style id, test keys.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useCallback, useEffect, useRef, useState } from 'react'

const os = vi.hoisted(() => ({ name: 'macos' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const native = vi.hoisted(() => ({ invoke: vi.fn() }))
vi.mock('@tauri-apps/api/core', () => ({ invoke: native.invoke }))
const geo = vi.hoisted(() => ({
  checkPermissions: vi.fn(),
  requestPermissions: vi.fn(),
  getCurrentPosition: vi.fn(),
  watchPosition: vi.fn(),
}))
vi.mock('@tauri-apps/plugin-geolocation', () => ({
  checkPermissions: geo.checkPermissions,
  requestPermissions: geo.requestPermissions,
  getCurrentPosition: geo.getCurrentPosition,
  watchPosition: geo.watchPosition,
}))

import {
  applyConfig, backOne, configNamed, FLOW_CONFIGS, forwardOne, headingNode, icloudAvailable, installStorage,
  moveTo, passingControl, press, queryStepButton, renderFlow, resetFlowWorld, skipControl, spyAlertsActions,
  spyICloudActions, stepButton, storedFile, waitForStep, currentStepId,
  type AlertsSpies, type FakeStorage, type FlowConfig, type FlowHandle, type ICloudSpies, type StorageSeed,
} from '../../test/setupFlowHarness'
import { alertsSnapshot, alertsStateFixture } from '../../test/setupStepHarness'
import { readSource, stripComments } from '../../test/sourceScan'
import { SetupFlowHost, type SetupFlowHostProps } from './SetupFlowHost'
import { HelpDocs } from '../HelpDocs'
import { SETUP_STEPS, stepsFor, type SetupMode, type SetupStepId } from '../../lib/setup/setupSteps'
import {
  ALLOW_LOCATION, BACK, CONTINUE, GO_TO_ICLOUD, ICLOUD_ON_LEAD, locationAllowedLead, NOT_NOW, positionText,
  STEP_NAMES, stepHeading, TURN_ON_ICLOUD, TURN_ON_SYNC_KEYS, beginLabel, finishLabel,
} from '../../lib/setup/setupFlowCopy'
import { ALERTS_ON_LEAD, TURN_ON_ALERTS } from '../../lib/setup/alertsStepCopy'
import { keySavedLine } from '../../lib/setup/apiKeysStepCopy'
import { DOCUMENTATION, RUN_SETUP_AGAIN, RUN_SETUP_AGAIN_ID } from '../../lib/setup/setupShellCopy'
import { markSetupSeen, readSetupLaunch } from '../../lib/setup/setupLaunch'
import { getICloudState, setICloudState, type ICloudState } from '../../lib/icloud/icloudState'
import { getAlertsState, setAlertsState, type AlertsSnapshot } from '../../lib/alerts/alertsState'
import { hereWord, SERVER_HERE } from '../../lib/icloud/icloudCopy'
import { ANDROID_LOCATION_BRANCH } from '../../lib/androidLocation'
import type { SetupPlatformKind } from '../../lib/platformGates'

// The step modules, the body and Documentation are lazy or heavy; loading them
// once before any row keeps the first walk inside its own timeout.
beforeAll(async () => {
  await Promise.all([...SETUP_STEPS.map(s => s.load()), import('./SetupFlowBody'), import('../HelpDocs')])
}, 30_000)

let permissionsDescriptor: PropertyDescriptor | undefined
let permissionsSaved = false

beforeEach(() => {
  vi.stubEnv('DEV', false)
  native.invoke.mockReset()
  native.invoke.mockImplementation(async (cmd: string) => (cmd === 'get_location' ? { lat: 1, lng: 1 } : undefined))
  geo.checkPermissions.mockReset()
  geo.checkPermissions.mockImplementation(async () => ({ location: 'prompt', coarseLocation: 'prompt' }))
  geo.requestPermissions.mockReset()
  geo.requestPermissions.mockImplementation(async () => ({ location: 'granted', coarseLocation: 'granted' }))
  geo.getCurrentPosition.mockReset()
  geo.watchPosition.mockReset()
})

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  if (permissionsSaved) {
    if (permissionsDescriptor) Object.defineProperty(navigator, 'permissions', permissionsDescriptor)
    else delete (navigator as unknown as Record<string, unknown>).permissions
    permissionsSaved = false
  }
  resetFlowWorld()
})

// ── The world, and what counts as an ask ─────────────────────────────────────

const MAC = configNamed('Mac')
const IPHONE = configNamed('iPhone and iPad')
const WEB = configNamed('web, secure')

interface World { c: FlowConfig; fake: FakeStorage; ics: ICloudSpies; alerts: AlertsSpies }
interface WorldOptions {
  seed?: StorageSeed
  icloud?: Partial<ICloudState>
  icloudImpl?: Parameters<typeof spyICloudActions>[0]
  alerts?: AlertsSnapshot
}

/** One configuration, every seam faked; iCloud available (sync off) where it
 *  exists and Alerts loaded (off) on iPhone and iPad, so every yes the flow can
 *  offer is on screen to be NOT pressed. */
function world(c: FlowConfig, o: WorldOptions = {}): World {
  applyConfig(c, os)
  const fake = installStorage(o.seed)
  const ics = spyICloudActions(o.icloudImpl)
  const alerts = spyAlertsActions()
  if (c.icsPlatform) icloudAvailable(c, o.icloud)
  if (c.os === 'ios') act(() => { setAlertsState(alertsStateFixture(o.alerts ?? alertsSnapshot())) })
  return { c, fake, ics, alerts }
}

/** The browser's permission read answers `state` (a read, never a request). */
function browserPermissionReads(state: 'granted' | 'prompt') {
  if (!permissionsSaved) {
    permissionsDescriptor = Object.getOwnPropertyDescriptor(navigator, 'permissions')
    permissionsSaved = true
  }
  Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: vi.fn(async () => ({ state })) } })
}

type NavGeo = { getCurrentPosition: Mock; watchPosition: Mock }

/** Every ask the flow can make, counted where it leaves the app. */
function asks(w: World) {
  const nav = (navigator as unknown as { geolocation?: NavGeo }).geolocation
  return {
    'native get_location': native.invoke.mock.calls.filter(a => a[0] === 'get_location').length,
    'plugin request': geo.requestPermissions.mock.calls.length,
    'browser geolocation': nav ? nav.getCurrentPosition.mock.calls.length + nav.watchPosition.mock.calls.length : 0,
    'iCloud Sync enable': w.ics.enable.mock.calls.length,
    'Sync API keys enable': w.ics.enableKeys.mock.calls.length,
    'Alerts enable': w.alerts.setEnabled.mock.calls.length,
  }
}
const NO_ASKS = {
  'native get_location': 0, 'plugin request': 0, 'browser geolocation': 0,
  'iCloud Sync enable': 0, 'Sync API keys enable': 0, 'Alerts enable': 0,
}

/** Every call into either action slot, whatever the action. */
function slotCalls(w: World): number {
  const n = (spies: Record<string, Mock>) => Object.keys(spies).reduce((sum, k) => sum + spies[k].mock.calls.length, 0)
  return n(w.ics as unknown as Record<string, Mock>) + n(w.alerts as unknown as Record<string, Mock>)
}

/** A name that takes something away. Derived over method names, so a new
 *  destructive storage method or slot action joins the check by being written. */
const DESTRUCTIVE = /delete|remove|clear|purge|reset|wipe|disable/i

function destroyed(w: World): string[] {
  const out: string[] = []
  for (const c of w.fake.calls) if (DESTRUCTIVE.test(c.method)) out.push(`storage.${c.method}`)
  for (const c of w.fake.markerWrites()) if (c.args[1] !== true) out.push(`marker set to ${String(c.args[1])}`)
  for (const [k, fn] of Object.entries(w.ics as unknown as Record<string, Mock>)) {
    if (DESTRUCTIVE.test(k) && fn.mock.calls.length) out.push(`icloudActions.${k}`)
  }
  for (const [k, fn] of Object.entries(w.alerts as unknown as Record<string, Mock>)) {
    if (DESTRUCTIVE.test(k) && fn.mock.calls.length) out.push(`alertsActions.${k}`)
  }
  for (const a of w.alerts.setEnabled.mock.calls) if (a[0] !== true) out.push('alertsActions.setEnabled(false)')
  return out
}

/** The yes control on each step that asks. */
const YES: Partial<Record<SetupStepId, string>> = { location: ALLOW_LOCATION, alerts: TURN_ON_ALERTS, icloud: TURN_ON_ICLOUD }

const KIND: Record<string, SetupPlatformKind> = {
  Mac: 'mac', 'iPhone and iPad': 'ios', Windows: 'windows', Android: 'android', 'web, secure': 'web', 'web, plain HTTP': 'web',
}

function stepEl(): HTMLElement {
  return headingNode()!.closest('.sr-setup-step') as HTMLElement
}

/** The stored file's name as the file step's saved line prints it (the how-to
 *  steps name the export's usual file name too). */
function savedName(): string | null {
  return stepEl().querySelector('.sr-setup-file-line b')?.textContent ?? null
}

const operable = (el: HTMLElement) => !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true'

async function flush() {
  await act(async () => { await Promise.resolve(); await Promise.resolve() })
}

const CSV = 'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers\n'
  + 'S900000000001,Synthetic Sparrow,Passer syntheticus,1,1,US-ZZ,,L900000001,Test place,0,0,2026-01-01,08:00 AM,Stationary,10,1,,,1,,,,\n'

/** Imports a synthetic backup through the eBird backup step's own file input. */
async function importBackup(flow: FlowHandle, w: World) {
  const input = flow.dialog().querySelector('input[type="file"]') as HTMLInputElement
  fireEvent.change(input, { target: { files: [new File([CSV], 'MyEBirdData.csv', { type: 'text/csv' })] } })
  await waitFor(() => expect(w.fake.state.files.ebird?.filename).toBe('MyEBirdData.csv'))
  await waitFor(() => expect(queryStepButton(CONTINUE)).not.toBeNull())
}

// ── QA-21: nothing happens without a yes ─────────────────────────────────────

describe('QA-21 and QA-20: a walk by forward, Not now, Back and Skip asks nothing and writes nothing but the marker', () => {
  for (const c of FLOW_CONFIGS) {
    it(`${c.name}: forward to the closing step, Back to the welcome step, forward again, then Skip`, async () => {
      const w = world(c)
      const flow = renderFlow()
      await waitForStep('welcome')
      const ids = stepsFor().map(s => s.id)
      const yesSeen: SetupStepId[] = []

      for (let i = 0; i < ids.length; i++) {
        expect(currentStepId()).toBe(ids[i])
        expect(document.activeElement, `focus on arriving at ${ids[i]}`).toBe(headingNode())
        const yes = YES[ids[i]]
        if (yes) {
          // The yes is there to be pressed (non-vacuity), and Enter on the
          // focused heading activates neither answer.
          await waitFor(() => expect(queryStepButton(yes), `${yes} on ${ids[i]}`).not.toBeNull())
          yesSeen.push(ids[i])
          fireEvent.keyDown(headingNode()!, { key: 'Enter' })
          fireEvent.keyUp(headingNode()!, { key: 'Enter' })
          await flush()
          expect(currentStepId()).toBe(ids[i])
          expect(asks(w), `after Enter on ${ids[i]}`).toEqual(NO_ASKS)
        }
        if (i < ids.length - 1) await forwardOne()
      }

      // Back from the closing step to the welcome step: each press shows the
      // step before, and the welcome step has no Back.
      for (let i = ids.length - 1; i > 0; i--) {
        expect(await backOne()).toBe(ids[i - 1])
        expect(document.activeElement, `focus on Back to ${ids[i - 1]}`).toBe(headingNode())
      }
      expect(queryStepButton(BACK)).toBeNull()
      expect(w.fake.writes()).toEqual([])

      for (let i = 0; i < ids.length - 2; i++) await forwardOne()
      expect(currentStepId()).toBe(ids[ids.length - 2])
      press(skipControl()!)
      expect(flow.isOpen()).toBe(false)
      await waitFor(() => expect(w.fake.markerWrites()).toHaveLength(1))

      expect(asks(w)).toEqual(NO_ASKS)
      expect(w.fake.writesButMarker()).toEqual([])
      expect(yesSeen).toEqual(ids.filter(id => id in YES))
    }, 60_000)
  }
})

// ── QA-22: Not now ───────────────────────────────────────────────────────────

describe('QA-22: Not now writes nothing, calls nothing, and the passed step does not come back', () => {
  for (const c of FLOW_CONFIGS) {
    it(`${c.name}: Not now on every step that has it`, async () => {
      const w = world(c)
      renderFlow()
      await waitForStep('welcome')
      await forwardOne()
      const ids = stepsFor().map(s => s.id)
      const shown: SetupStepId[] = ['welcome']
      const passed: SetupStepId[] = []
      while (currentStepId() !== 'closing') {
        const id = currentStepId()!
        shown.push(id)
        const notNow = queryStepButton(NOT_NOW)
        expect(notNow, `Not now on ${id} with nothing in place`).not.toBeNull()
        const before = { calls: w.fake.calls.length, invoke: native.invoke.mock.calls.length, slots: slotCalls(w) }
        press(notNow!)
        await waitFor(() => expect(currentStepId()).not.toBe(id))
        await waitForStep(currentStepId()!)
        expect(currentStepId(), `Not now on ${id} shows the next step`).toBe(ids[ids.indexOf(id) + 1])
        expect(w.fake.calls.slice(before.calls), `storage calls after Not now on ${id}`).toEqual([])
        expect(native.invoke.mock.calls.length - before.invoke, `native calls after Not now on ${id}`).toBe(0)
        expect(slotCalls(w) - before.slots, `action calls after Not now on ${id}`).toBe(0)
        expect(asks(w)).toEqual(NO_ASKS)
        passed.push(id)
      }
      shown.push('closing')
      // Every step between the first and the last was passed by Not now, and
      // no step showed twice in the run.
      expect(passed).toEqual(ids.slice(1, -1))
      expect(new Set(shown).size).toBe(shown.length)
      expect(shown).toEqual(ids)
    }, 60_000)
  }
})

// ── QA-23: the current state, and "already on" ───────────────────────────────

describe('QA-23: a step whose answer is already in place says so and offers no yes', () => {
  // The Mac reads nothing until its read is measured (MAC_LOCATION_READ),
  // Windows and Android read nothing at all, so "already allowed" is known
  // only where the permission can be read: iPhone and iPad (the plugin) and a
  // secure browser (the Permissions API).
  it.each([
    { c: IPHONE, setup: () => { geo.checkPermissions.mockImplementation(async () => ({ location: 'granted', coarseLocation: 'granted' })) } },
    { c: WEB, setup: () => browserPermissionReads('granted') },
  ])('location already allowed, $c.name: the step says so and has no Allow location', async ({ c, setup }) => {
    const w = world(c)
    setup()
    renderFlow()
    await waitForStep('welcome')
    await moveTo('location')
    const step = stepEl()
    await waitFor(() => expect(within(step).getByText(locationAllowedLead(KIND[c.name], true))).toBeTruthy())
    expect(queryStepButton(ALLOW_LOCATION)).toBeNull()
    expect(queryStepButton(NOT_NOW)).toBeNull()
    expect(passingControl().textContent).toContain(CONTINUE)
    expect(asks(w)).toEqual(NO_ASKS)
  }, 60_000)

  it.each([MAC, IPHONE])('iCloud Sync already on, $name: the step says so and has no yes for either switch', async c => {
    const w = world(c, { icloud: { syncEnabled: true, keySyncEnabled: true } })
    renderFlow()
    await waitForStep('welcome')
    await moveTo('icloud')
    const step = stepEl()
    await waitFor(() => expect(within(step).getByText(ICLOUD_ON_LEAD)).toBeTruthy())
    expect(queryStepButton(TURN_ON_ICLOUD)).toBeNull()
    expect(queryStepButton(TURN_ON_SYNC_KEYS)).toBeNull()
    expect(queryStepButton(NOT_NOW)).toBeNull()
    expect(asks(w)).toEqual(NO_ASKS)
  }, 60_000)

  it.each([MAC, IPHONE])('iCloud Sync on with Sync API keys still off, $name: no iCloud Sync yes', async c => {
    world(c, { icloud: { syncEnabled: true, keySyncEnabled: false } })
    renderFlow()
    await waitForStep('welcome')
    await moveTo('icloud')
    await waitFor(() => expect(within(stepEl()).getByText(ICLOUD_ON_LEAD)).toBeTruthy())
    expect(queryStepButton(TURN_ON_ICLOUD)).toBeNull()
  }, 60_000)
})

// ── QA-09: Skip keeps what was done ──────────────────────────────────────────

describe('QA-09: Skip after a yes on location, Alerts and iCloud Sync and an import takes nothing back', () => {
  it.each([MAC, IPHONE])('$name', async c => {
    const w = world(c, { icloudImpl: { enable: async () => { setICloudState({ syncEnabled: true }) } } })
    if (c.os === 'ios') {
      w.alerts.setEnabled.mockImplementation(async (on: unknown) => {
        setAlertsState({ snapshot: alertsSnapshot({ enabled: on === true }) })
      })
    }
    const flow = renderFlow()
    await waitForStep('welcome')
    await forwardOne()
    await importBackup(flow, w)

    await moveTo('location')
    await act(async () => { press(stepButton(ALLOW_LOCATION)) })
    await waitFor(() => expect(within(stepEl()).getByText(locationAllowedLead(KIND[c.name], false))).toBeTruthy())

    if (c.os === 'ios') {
      await moveTo('alerts')
      await act(async () => { press(stepButton(TURN_ON_ALERTS)) })
      await waitFor(() => expect(within(stepEl()).getByText(ALERTS_ON_LEAD)).toBeTruthy())
    }

    await moveTo('icloud')
    await act(async () => { press(stepButton(TURN_ON_ICLOUD)) })
    await waitFor(() => expect(within(stepEl()).getByText(ICLOUD_ON_LEAD)).toBeTruthy())

    const before = { calls: w.fake.calls.length, invoke: native.invoke.mock.calls.length, slots: slotCalls(w) }
    press(skipControl()!)
    expect(flow.isOpen()).toBe(false)
    await waitFor(() => expect(w.fake.markerWrites()).toHaveLength(1))
    await flush()

    // After Skip: the marker and nothing else.
    expect(w.fake.calls.slice(before.calls).map(x => [x.method, ...x.args])).toEqual([['setSetting', 'welcomeSeen', true]])
    expect(native.invoke.mock.calls.length - before.invoke).toBe(0)
    expect(slotCalls(w) - before.slots).toBe(0)
    // Over the whole run: nothing disabled, deleted, cleared or reset.
    expect(destroyed(w)).toEqual([])
    expect(w.fake.state.files.ebird?.filename).toBe('MyEBirdData.csv')
    expect(getICloudState().syncEnabled).toBe(true)
    if (c.os === 'ios') expect(getAlertsState().snapshot?.settings.enabled).toBe(true)
    // The yeses were made (non-vacuity).
    expect(w.ics.enable).toHaveBeenCalledTimes(1)
    expect(asks(w)['native get_location'] + asks(w)['plugin request']).toBe(1)
  }, 60_000)

  it('the destructive-name scan sees every taking-away action the slots hold (non-vacuity)', () => {
    applyConfig(MAC, os)
    const ics = spyICloudActions()
    const names = Object.keys(ics).filter(k => DESTRUCTIVE.test(k)).sort()
    expect(names).toEqual(['barChartsCleared', 'clearKeyWithSync', 'clearWithSync', 'disable', 'disableKeys', 'removeFromICloud', 'removeKeysFromICloud'])
  })
})

// ── QA-20: Back and Documentation ────────────────────────────────────────────

describe('QA-20: Back shows the step before in its current state and undoes nothing', () => {
  it('web, secure: an imported backup and a saved key are still shown, and still stored, after Back', async () => {
    const w = world(WEB)
    const flow = renderFlow()
    await waitForStep('welcome')
    await forwardOne()
    await importBackup(flow, w)
    expect(await forwardOne()).toBe('ml-export')

    let writes = w.fake.writes().length
    expect(await backOne()).toBe('ebird-backup')
    expect(savedName()).toBe('MyEBirdData.csv')
    expect(queryStepButton(NOT_NOW)).toBeNull()
    expect(passingControl().textContent).toContain(CONTINUE)
    expect(w.fake.writes().length).toBe(writes)

    await moveTo('ebird-key')
    const field = document.getElementById('sr-setup-key-ebird') as HTMLInputElement
    fireEvent.change(field, { target: { value: 'test-key-ebird-0001' } })
    press(stepButton('Save and continue'))
    await waitForStep('openweather-key')
    expect(w.fake.state.keys.ebird).toBe('test-key-ebird-0001')

    writes = w.fake.writes().length
    expect(await backOne()).toBe('ebird-key')
    await waitFor(() => expect(within(stepEl()).getByText(keySavedLine(SERVER_HERE))).toBeTruthy())
    expect((document.getElementById('sr-setup-key-ebird') as HTMLInputElement).value).toBe('')
    expect(passingControl().textContent).toContain(CONTINUE)
    expect(w.fake.writes().length).toBe(writes)

    expect(w.fake.state.files.ebird?.filename).toBe('MyEBirdData.csv')
    expect(w.fake.state.keys.ebird).toBe('test-key-ebird-0001')
    expect(destroyed(w)).toEqual([])
    expect(asks(w)).toEqual(NO_ASKS)
  }, 60_000)

  it('iPhone and iPad (every step): Documentation opens above each step, and closing it leaves that step with focus on Documentation', async () => {
    const w = world(IPHONE)
    const flow = renderFlow('first-run', { help: close => <HelpDocs onClose={close} /> })
    await waitForStep('welcome')
    const visited: SetupStepId[] = []
    for (;;) {
      const id = currentStepId()!
      visited.push(id)
      const doc = within(flow.dialog()).getByRole('button', { name: DOCUMENTATION })
      doc.focus()
      press(doc)
      const close = await screen.findByRole('button', { name: 'Close documentation' })
      expect(screen.getByRole('dialog', { name: 'SnowRaven Documentation' })).toBeTruthy()
      expect(flow.isOpen()).toBe(true)
      press(close)
      expect(screen.queryByRole('dialog', { name: 'SnowRaven Documentation' })).toBeNull()
      expect(currentStepId(), `the step under Documentation on ${id}`).toBe(id)
      expect(document.activeElement, `focus after Documentation on ${id}`).toBe(doc)
      if (id === 'closing') break
      await forwardOne()
    }
    expect(visited).toEqual(stepsFor().map(s => s.id))
    expect(w.fake.writes()).toEqual([])
    expect(asks(w)).toEqual(NO_ASKS)
  }, 60_000)
})

// ── QA-57: step position ─────────────────────────────────────────────────────

// The step lists the PRD gives each configuration, counted by hand: welcome,
// the two files, the two keys and closing everywhere; location where a yes has
// a request (the Tauri apps but Android under branch B, and a secure browser);
// Alerts on iPhone and iPad; iCloud Sync on the Mac, iPhone and iPad. An
// oracle outside stepsFor(), which the rows also read.
const PRD_TOTALS: Record<string, number> = {
  Mac: 8,
  'iPhone and iPad': 9,
  Windows: 7,
  Android: ANDROID_LOCATION_BRANCH === 'A' ? 7 : 6,
  'web, secure': 7,
  'web, plain HTTP': 6,
}

function exposed(el: HTMLElement): string[] {
  const out: string[] = []
  for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
    if (n.getAttribute('aria-hidden') === 'true') out.push(`aria-hidden on ${n.className || n.tagName}`)
    if (n.hasAttribute('hidden')) out.push(`hidden on ${n.className || n.tagName}`)
    if (n.hasAttribute('inert')) out.push(`inert on ${n.className || n.tagName}`)
  }
  return out
}

describe('QA-57: each heading is described by its position and the total', () => {
  it('the one content row, as literals: the Mac reads Step 1 of 8 on the welcome step', async () => {
    world(MAC)
    renderFlow()
    await waitForStep('welcome')
    expect(document.getElementById('sr-setup-pos')!.textContent).toBe('Step 1 of 8')
  })

  for (const c of FLOW_CONFIGS) {
    it(`${c.name}: the total is the steps present (${PRD_TOTALS[c.name]}), on every step, exposed to assistive technology`, async () => {
      world(c)
      renderFlow()
      await waitForStep('welcome')
      const total = stepsFor().length
      expect(total).toBe(PRD_TOTALS[c.name])
      for (let i = 0; ; i++) {
        const h = headingNode()!
        const pos = document.getElementById('sr-setup-pos')!
        const text = positionText(i + 1, total, null)
        expect(pos.textContent, `position on ${currentStepId()}`).toBe(text)
        expect(h.getAttribute('aria-describedby')!.split(/\s+/)).toContain('sr-setup-pos')
        expect(screen.getByRole('heading', { level: 1, description: d => d.startsWith(text) })).toBe(h)
        expect(exposed(pos)).toEqual([])
        if (currentStepId() === 'closing') break
        await forwardOne()
      }
    }, 60_000)
  }
})

// ── QA-77: nothing blocks ────────────────────────────────────────────────────

/** Every control in the dialog on each step of a walk by passing controls,
 *  keyed by step and name, with whether it is operable. */
async function sweep(c: FlowConfig, seed: StorageSeed): Promise<Map<string, string>> {
  // Alerts' place is in place in both runs, so the only difference between
  // the two sweeps is the two essentials.
  world(c, { seed, alerts: alertsSnapshot({ fixedPlace: { lat: 1, lng: 1, name: null } }) })
  const flow = renderFlow()
  await waitForStep('welcome')
  const out = new Map<string, string>()
  for (;;) {
    const id = currentStepId()!
    await flush()
    for (const b of within(flow.dialog()).queryAllByRole('button')) {
      const name = (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()
      out.set(`${id} :: ${name}`, b.hasAttribute('disabled') ? 'disabled' : b.getAttribute('aria-disabled') === 'true' ? 'aria-disabled' : 'operable')
    }
    if (id === 'closing') break
    await forwardOne()
  }
  flow.unmount()
  cleanup()
  resetFlowWorld()
  return out
}

describe('QA-77: with no file and no key, nothing blocks', () => {
  for (const c of FLOW_CONFIGS) {
    it(`${c.name}: each step's passing control moves on, the closing step finishes, and on the eBird backup and key steps Skip and the passing control are operable and open nothing`, async () => {
      const w = world(c)
      const flow = renderFlow()
      await waitForStep('welcome')
      for (;;) {
        const id = currentStepId()!
        const pass = passingControl()
        expect(operable(pass), `the passing control on ${id}`).toBe(true)
        if (id === 'ebird-backup' || id === 'ebird-key') {
          const skip = skipControl()
          expect(skip, `Skip setup on ${id}`).not.toBeNull()
          expect(operable(skip!)).toBe(true)
        }
        if (id === 'closing') break
        await forwardOne()
        expect(screen.getAllByRole('dialog'), `dialogs after passing ${id}`).toHaveLength(1)
        expect(screen.queryByRole('alertdialog')).toBeNull()
      }
      press(passingControl())
      expect(flow.isOpen()).toBe(false)
      expect(screen.queryAllByRole('dialog')).toHaveLength(0)
      await waitFor(() => expect(w.fake.markerWrites()).toHaveLength(1))
      expect(w.fake.state.files.ebird).toBeNull()
      expect(w.fake.state.keys.ebird).toBeUndefined()
    }, 60_000)

    it(`${c.name}: no control's operable state changes when the essentials are put in place`, async () => {
      const without = await sweep(c, {})
      const withEssentials = await sweep(c, {
        files: { ebird: storedFile('MyEBirdData.csv') },
        keys: { ebird: 'test-key-ebird-0001' },
      })
      const differs: string[] = []
      let compared = 0
      for (const [k, v] of without) {
        const u = withEssentials.get(k)
        if (u !== undefined) { compared++; if (u !== v) differs.push(`${k}: ${v} without, ${u} with`) }
        else if (v !== 'operable') differs.push(`${k}: ${v} without, absent with`)
      }
      for (const [k, u] of withEssentials) {
        if (!without.has(k) && u !== 'operable') differs.push(`${k}: absent without, ${u} with`)
      }
      expect(differs).toEqual([])
      // Non-vacuity: the band's two controls and Back on every step compare,
      // and the walks reached every step.
      expect(compared).toBeGreaterThanOrEqual(stepsForConfig(c) * 2)
    }, 60_000)
  }
})

function stepsForConfig(c: FlowConfig): number {
  return PRD_TOTALS[c.name]
}

// ── QA-51: a re-run shows state and destroys nothing ─────────────────────────

describe('QA-51: a re-run shows what is in place, and activating every control takes nothing away', () => {
  for (const c of FLOW_CONFIGS) {
    it(`${c.name}`, async () => {
      const w = world(c, {
        seed: {
          files: { ebird: storedFile('MyEBirdData.csv'), ml: storedFile('ML_export.csv') },
          keys: { ebird: 'test-key-ebird-0001', openweather: 'test-key-ow-0001' },
          settings: { welcomeSeen: true },
        },
        icloud: { syncEnabled: true, keySyncEnabled: true },
        alerts: alertsSnapshot({ enabled: true, fixedPlace: { lat: 1, lng: 1, name: null } }),
      })
      if (c.os === 'ios') geo.checkPermissions.mockImplementation(async () => ({ location: 'granted', coarseLocation: 'granted' }))
      if (c.name === 'web, secure') browserPermissionReads('granted')
      const here = c.tauri ? hereWord(getICloudState().platform) : SERVER_HERE
      const mode: SetupMode = 'rerun'
      const flow = renderFlow(mode)
      await waitForStep('welcome', mode)
      const moving = new Set([BACK, beginLabel(mode), NOT_NOW, CONTINUE, finishLabel(mode), 'Save and continue', GO_TO_ICLOUD])
      const activated: string[] = []
      for (;;) {
        const id = currentStepId(mode)!
        const step = stepEl()
        // Each step shows what is in place.
        if (id === 'ebird-backup') expect(savedName()).toBe('MyEBirdData.csv')
        if (id === 'ml-export') expect(savedName()).toBe('ML_export.csv')
        if (id === 'ebird-key' || id === 'openweather-key') await waitFor(() => expect(within(step).getByText(keySavedLine(here))).toBeTruthy())
        if (id === 'location' && (c.os === 'ios' || c.name === 'web, secure')) {
          await waitFor(() => expect(within(step).getByText(locationAllowedLead(KIND[c.name], true))).toBeTruthy())
        }
        if (id === 'icloud') expect(within(step).getByText(ICLOUD_ON_LEAD)).toBeTruthy()
        if (id === 'alerts') expect(within(step).getByText(ALERTS_ON_LEAD)).toBeTruthy()
        if (id === 'closing') break
        // Every control on the step that does not move the flow, pressed.
        for (const b of within(step).queryAllByRole('button')) {
          const name = (b.textContent ?? '').trim()
          if (moving.has(name) || !b.isConnected) continue
          await act(async () => { press(b) })
          activated.push(`${id} :: ${name}`)
        }
        await flush()
        await forwardOne(mode)
      }
      press(passingControl(mode))
      expect(flow.isOpen()).toBe(false)
      await waitFor(() => expect(w.fake.markerWrites()).toHaveLength(1))

      expect(destroyed(w)).toEqual([])
      expect(w.fake.state.settings.welcomeSeen).toBe(true)
      expect(w.fake.state.files.ebird?.filename).toBe('MyEBirdData.csv')
      expect(w.fake.state.files.ml?.filename).toBe('ML_export.csv')
      expect(w.fake.state.keys).toEqual({ ebird: 'test-key-ebird-0001', openweather: 'test-key-ow-0001' })
      if (c.icsPlatform) expect(getICloudState()).toMatchObject({ syncEnabled: true, keySyncEnabled: true })
      // Non-vacuity: at least each file step's replace control was pressed.
      expect(activated.filter(a => a.startsWith('ebird-backup') || a.startsWith('ml-export')).length).toBeGreaterThanOrEqual(2)
    }, 60_000)
  }
})

// ── QA-13 and QA-52: where the user lands ────────────────────────────────────

/** App's setup wiring, copied: the launch decision's first run, or a re-run
 *  from Settings' Run setup again; one close for every exit; focus placed in an
 *  effect after the close commits. The host gets no navigation callback, so
 *  the tab cannot change; the row below holds App.tsx to these lines. */
function AppShape({ start }: { start: 'launch' | 'settings' }) {
  const [tab] = useState(start)
  const [setupMode, setSetupMode] = useState<SetupMode | null>(start === 'launch' ? 'first-run' : null)
  const setupClosedFrom = useRef<SetupMode | null>(null)
  const mainRef = useRef<HTMLElement>(null)
  const closeSetup = useCallback(() => {
    setSetupMode(m => { setupClosedFrom.current = m; return null })
    void markSetupSeen()
  }, [])
  useEffect(() => {
    if (setupMode !== null || setupClosedFrom.current === null) return
    const from = setupClosedFrom.current
    setupClosedFrom.current = null
    if (from === 'rerun') document.getElementById(RUN_SETUP_AGAIN_ID)?.focus()
    else mainRef.current?.focus()
  }, [setupMode])
  return (
    <>
      <main ref={mainRef} tabIndex={-1} data-testid="app-main" data-tab={tab}>
        {tab === 'settings'
          ? <button type="button" id={RUN_SETUP_AGAIN_ID} onClick={() => setSetupMode('rerun')}>{RUN_SETUP_AGAIN}</button>
          : <p>The launch tab</p>}
      </main>
      {setupMode !== null && <SetupFlowHost mode={setupMode} onClose={closeSetup} onOpenHelp={() => {}} />}
    </>
  )
}

const EXITS = ['Skip setup', 'Escape', 'the closing step'] as const

async function leave(how: typeof EXITS[number], mode: SetupMode) {
  if (how === 'Skip setup') press(skipControl()!)
  else if (how === 'Escape') fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  else {
    await moveTo('closing', mode)
    press(passingControl(mode))
  }
}

async function settleLate() {
  await act(async () => { await new Promise(r => setTimeout(r, 60)) })
}

describe('QA-13 and QA-52: where the user lands after the flow closes', () => {
  it('the shell\'s close wiring is App\'s (comments stripped), and the host takes no navigation callback', () => {
    const app = stripComments(readSource('App.tsx'), true)
    for (const line of [
      'setSetupMode(m => { setupClosedFrom.current = m; return null })',
      'void markSetupSeen()',
      'if (setupMode !== null || setupClosedFrom.current === null) return',
      "if (from === 'rerun') document.getElementById(RUN_SETUP_AGAIN_ID)?.focus()",
      'else mainRef.current?.focus()',
      'onClose={closeSetup}',
      "const openSetupRerun = useCallback(() => setSetupMode('rerun'), [])",
    ]) expect(app, line).toContain(line)
    // A compile-time row as well: a fourth prop fails tsc here.
    const props: Record<keyof SetupFlowHostProps, true> = { mode: true, onClose: true, onOpenHelp: true }
    expect(Object.keys(props).sort()).toEqual(['mode', 'onClose', 'onOpenHelp'])
  })

  it.each(EXITS)('first run, %s: the launch tab stays, focus is on the main content and stays there, and nothing mentions setup', async how => {
    const w = world(MAC)
    render(<AppShape start="launch" />)
    await waitForStep('welcome')
    await forwardOne()
    await leave(how, 'first-run')
    const main = screen.getByTestId('app-main')
    await waitFor(() => expect(document.activeElement).toBe(main))
    await settleLate()
    expect(document.activeElement).toBe(main)
    expect(main.dataset.tab).toBe('launch')
    expect(screen.queryAllByRole('dialog')).toHaveLength(0)
    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(/set ?up/i)
    for (const s of SETUP_STEPS) {
      expect(text).not.toContain(STEP_NAMES[s.id])
      expect(text).not.toContain(stepHeading(s.id, 'first-run'))
    }
    expect(w.fake.markerWrites()).toHaveLength(1)
  }, 60_000)

  it.each(EXITS)('re-run from Settings, %s: Settings stays, and focus returns to Run setup again and stays there', async how => {
    const w = world(MAC, { seed: { settings: { welcomeSeen: true } } })
    render(<AppShape start="settings" />)
    const opener = screen.getByRole('button', { name: RUN_SETUP_AGAIN })
    opener.focus()
    press(opener)
    await waitForStep('welcome', 'rerun')
    await forwardOne('rerun')
    await leave(how, 'rerun')
    await waitFor(() => expect(document.activeElement).toBe(opener))
    await settleLate()
    expect(document.activeElement).toBe(opener)
    const main = screen.getByTestId('app-main')
    expect(main.dataset.tab).toBe('settings')
    expect(screen.queryAllByRole('dialog')).toHaveLength(0)
    // Outside Settings' own control, nothing mentions setup.
    expect(main.textContent).toBe(RUN_SETUP_AGAIN)
    expect((document.body.textContent ?? '').replace(RUN_SETUP_AGAIN, '')).not.toMatch(/set ?up/i)
    expect(w.fake.markerWrites().every(x => x.args[1] === true)).toBe(true)
  }, 60_000)

  it.each([
    { name: 'nothing in place', seed: {}, expected: 'open' as const },
    { name: 'the marker', seed: { settings: { welcomeSeen: true } }, expected: 'stay-closed' as const },
    { name: 'a key', seed: { keys: { ebird: 'test-key-ebird-0001' } }, expected: 'stay-closed' as const },
  ])('unmounting mid re-run leaves the next launch\'s decision as it was: $name', async ({ seed, expected }) => {
    const w = world(MAC, { seed })
    expect(await readSetupLaunch()).toBe(expected)
    const flow = renderFlow('rerun')
    await waitForStep('welcome', 'rerun')
    await forwardOne('rerun')
    await forwardOne('rerun')
    flow.unmount()
    await flush()
    expect(w.fake.writes()).toEqual([])
    expect(await readSetupLaunch()).toBe(expected)
  }, 60_000)
})
