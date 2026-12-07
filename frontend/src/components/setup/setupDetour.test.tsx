// @vitest-environment jsdom
//
// QA-89 (first-run-setup-flow FR-82 as corrected and amended at the sign-off;
// schema.md sections 3 and 20.1): the detour to the iCloud Sync step.
//
// Two halves. The pure half walks `passOverICloudStep` over the full product of
// its inputs, and holds `detourLabels` and `navigate` as tables, from the rows
// schema.md section 3 writes out. The rendered half drives the REAL host, body
// and steps through `src/test/setupFlowHarness.tsx`, with only the outermost
// seams faked (every storage method spied, the iCloud and Alerts action slots
// spied, the os plugin and `invoke` mocked). Its ways into the iCloud Sync step
// come from the harness's one roster, `ICLOUD_WAYS`: the four detour rows take
// its action entries, and the rows about arriving at the step (nothing called,
// the list's check follows the device) take every entry, so no way in is
// checked alone.
//
// The location permission request is counted through a wrapped
// `requestLocationPermission` (the module is mocked through importOriginal and
// otherwise real); the enable actions and Alerts' setEnabled through the slot
// spies; the marker and every other write through the storage log.
//
// Not here: the sentences before the yes (icloudRunSentence.test.tsx, QA-91),
// what the yes does to the files and keys (icloudAfterImport.test.tsx, QA-82),
// and each step's own readings (steps/*.test.tsx).

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, waitFor, within } from '@testing-library/react'

const os = vi.hoisted(() => ({ name: 'macos' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const native = vi.hoisted(() => ({ invoke: vi.fn(async () => undefined) }))
vi.mock('@tauri-apps/api/core', () => ({ invoke: native.invoke }))
const loc = vi.hoisted(() => ({ request: vi.fn() }))
vi.mock('../../lib/location', async (importOriginal) => {
  const real = await importOriginal<Record<string, unknown> & { requestLocationPermission: (...a: unknown[]) => unknown }>()
  loc.request.mockImplementation(real.requestLocationPermission)
  return { ...real, requestLocationPermission: loc.request }
})

import {
  applyConfig, arriveAtICloud, arriveFile, arriveKey, backOne, configNamed, currentStepId, DETOUR_FROM,
  detourAction, FLOW_CONFIGS, forwardOne, headingNode, ICLOUD_WAYS, icloudAvailable, installStorage, moveTo,
  press, queryStepButton, railItems, renderFlow, resetFlowWorld, spyAlertsActions, spyICloudActions, stepButton,
  storedFile, waitForStep,
  type AlertsSpies, type DetourFrom, type FakeStorage, type FlowConfig, type FlowHandle, type ICloudSpies,
  type ICloudWay, type StorageSeed,
} from '../../test/setupFlowHarness'
import { icsState, setupStatus, stepsWith } from '../../test/setupStepHarness'
import { setICloudState, type ICloudState } from '../../lib/icloud/icloudState'
import { hereWord, KEY_STATE_LABELS, STATE_LABELS } from '../../lib/icloud/icloudCopy'
import { subscribeFilesChanged } from '../../lib/filesChanged'
import { subscribeKeysChanged } from '../../lib/keysChanged'
import { KEY_NOT_SAVED_MESSAGE } from '../../lib/apiKeySave'
import { fieldLabel, keyForward, keySavedLine } from '../../lib/setup/apiKeysStepCopy'
import {
  detourLabels, navigate, NO_DETOUR, passOverICloudStep, type DetourLabels, type DetourState,
} from '../../lib/setup/setupDetour'
import { stepsFor, type SetupItemId, type SetupStepDescriptor, type SetupStepId } from '../../lib/setup/setupSteps'
import { detourActionShown, type SetupStatus } from '../../lib/setup/setupSummary'
import {
  ICLOUD_ON_LEAD, ITEM_NAMES, nextBackToText, nextLineText, nextPassOverText, NOT_NOW, positionText,
  RAIL_OPENED_EARLIER, RAIL_RETURN_HERE, ROW, STEP_NAMES, TURN_ON_ICLOUD, TURN_ON_SYNC_KEYS, WAYOUT_LEAD,
  wayoutFileText, wayoutKeyText, CONTINUE,
} from '../../lib/setup/setupFlowCopy'
import { readSource, shippedSourceFiles, stripComments } from '../../test/sourceScan'

// The location module is mocked through importOriginal: finish its factory
// before any row, so no dynamic import of it can resolve to the original while
// the factory is still pending (SetupFlowHost.test.tsx measured that race).
beforeAll(async () => {
  await import('../../lib/location')
}, 30_000)

afterEach(() => {
  cleanup()
  resetFlowWorld()
})

/** A walk through several lazy steps can pass vitest's 5 s default under load. */
const WALK = 60_000

// ── The pure half ────────────────────────────────────────────────────────────

const MAC_IDS = ['welcome', 'ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'icloud', 'closing'] as const
const MAC_STEPS = stepsWith(MAC_IDS)
const NO_ICLOUD_STEPS = stepsWith(['welcome', 'ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'closing'])
const IC = MAC_IDS.indexOf('icloud')
const CLOSING = MAC_IDS.indexOf('closing')
const BEFORE_IC = IC - 1
const AVAILABILITIES = ['available', 'unknown', 'not-signed-in', 'drive-off-or-unauthorized', 'build-cannot-use-icloud'] as const
const UNAVAILABLE = ['not-signed-in', 'drive-off-or-unauthorized', 'build-cannot-use-icloud'] as const

const st = (ics: Partial<ICloudState> = {}): SetupStatus =>
  setupStatus({ icloudShown: true, ics: icsState({ availability: 'available', ...ics }) })
const nv = (p: Partial<DetourState> = {}): DetourState => ({ ...NO_DETOUR, ...p })

describe('passOverICloudStep (the pass-over rule as amended at the sign-off)', () => {
  // schema.md section 3, in its own words, one row per sentence.
  const NAMED: Array<[string, DetourState, Partial<ICloudState>, boolean]> = [
    ['nothing was answered on a detour, sync off', nv(), {}, false],
    ['nothing was answered on a detour, sync on with Sync API keys still offered', nv(), { syncEnabled: true }, false],
    ['nothing was answered on a detour, both on', nv(), { syncEnabled: true, keySyncEnabled: true }, false],
    ['a not now on a detour passes the step over', nv({ icloudAnsweredOnDetour: true }), {}, true],
    ['a yes followed by a yes to Sync API keys passes it over', nv({ icloudAnsweredOnDetour: true }), { syncEnabled: true, keySyncEnabled: true }, true],
    ['a yes followed by a not now to Sync API keys passes it over', nv({ icloudAnsweredOnDetour: true, keySyncDeclined: true }), { syncEnabled: true }, true],
    ['a yes followed by Back, Sync API keys neither on nor declined, does not', nv({ icloudAnsweredOnDetour: true }), { syncEnabled: true }, false],
  ]
  it.each(NAMED)('%s', (_name, nav, ics, expected) => {
    expect(passOverICloudStep(nav, st(ics))).toBe(expected)
  })

  it('over the full product of its inputs, it passes over exactly when answered on a detour and nothing is left on the step', () => {
    let rows = 0
    const seen = new Set<boolean>()
    for (const answered of [false, true]) for (const declined of [false, true]) for (const from of [null, 1, 3]) {
      for (const syncEnabled of [false, true]) for (const keySyncEnabled of [false, true]) for (const availability of AVAILABILITIES) {
        const got = passOverICloudStep(
          { detourFrom: from, icloudAnsweredOnDetour: answered, keySyncDeclined: declined },
          st({ syncEnabled, keySyncEnabled, availability }),
        )
        // schema.md section 3: answered && (iCloud Sync is off || Sync API keys is on || declined).
        const nothingLeft = !syncEnabled || keySyncEnabled || declined
        expect(got, JSON.stringify({ answered, declined, from, syncEnabled, keySyncEnabled, availability })).toBe(answered && nothingLeft)
        seen.add(got)
        rows++
      }
    }
    expect(rows).toBe(2 * 2 * 3 * 2 * 2 * AVAILABILITIES.length)
    expect([...seen].sort()).toEqual([false, true])
  })
})

describe('detourLabels, as a table (added at the sign-off)', () => {
  const answeredOff = nv({ icloudAnsweredOnDetour: true })
  const answeredOn = st({ syncEnabled: true })
  const ROWS: Array<[string, DetourState, SetupStatus, readonly SetupStepDescriptor[], number, DetourLabels]> = [
    ['no detour, on the eBird backup step', nv(), st(), MAC_STEPS, 1,
      { returnTo: null, passOver: false, icloudIndex: IC, nextIndex: 2, nextPassesOver: false, laterInSetup: true }],
    ['on the iCloud Sync step by a detour from step 2, nothing answered', nv({ detourFrom: 1 }), st(), MAC_STEPS, IC,
      { returnTo: 1, passOver: false, icloudIndex: IC, nextIndex: 1, nextPassesOver: false, laterInSetup: true }],
    ['on the detoured step after a yes, Sync API keys still offered', nv({ detourFrom: 3, icloudAnsweredOnDetour: true }), answeredOn, MAC_STEPS, IC,
      { returnTo: 3, passOver: false, icloudIndex: IC, nextIndex: 3, nextPassesOver: false, laterInSetup: true }],
    ['on the iCloud Sync step in its place in the order', nv(), st(), MAC_STEPS, IC,
      { returnTo: null, passOver: false, icloudIndex: IC, nextIndex: CLOSING, nextPassesOver: false, laterInSetup: true }],
    ['the step before it, after a not now on a detour', answeredOff, st(), MAC_STEPS, BEFORE_IC,
      { returnTo: null, passOver: true, icloudIndex: IC, nextIndex: CLOSING, nextPassesOver: true, laterInSetup: false }],
    ['the step before it, after a yes and Back with Sync API keys left', answeredOff, answeredOn, MAC_STEPS, BEFORE_IC,
      { returnTo: null, passOver: false, icloudIndex: IC, nextIndex: IC, nextPassesOver: false, laterInSetup: true }],
    ['the step before it, after a yes and Sync API keys declined', nv({ icloudAnsweredOnDetour: true, keySyncDeclined: true }), answeredOn, MAC_STEPS, BEFORE_IC,
      { returnTo: null, passOver: true, icloudIndex: IC, nextIndex: CLOSING, nextPassesOver: true, laterInSetup: false }],
    ['the eBird backup step, after a not now on a detour', answeredOff, st(), MAC_STEPS, 1,
      { returnTo: null, passOver: true, icloudIndex: IC, nextIndex: 2, nextPassesOver: false, laterInSetup: false }],
    ['the closing step, after a not now on a detour', answeredOff, st(), MAC_STEPS, CLOSING,
      { returnTo: null, passOver: true, icloudIndex: IC, nextIndex: null, nextPassesOver: false, laterInSetup: false }],
    ['a second detour after a not now, from step 5', nv({ detourFrom: 4, icloudAnsweredOnDetour: true }), st(), MAC_STEPS, IC,
      { returnTo: 4, passOver: true, icloudIndex: IC, nextIndex: 4, nextPassesOver: false, laterInSetup: false }],
    ['a detourFrom left over on another step names no return', nv({ detourFrom: 1 }), st(), MAC_STEPS, 2,
      { returnTo: null, passOver: false, icloudIndex: IC, nextIndex: 3, nextPassesOver: false, laterInSetup: true }],
    ['no iCloud Sync step in the list (Windows, Android, web)', answeredOff, st(), NO_ICLOUD_STEPS, 5,
      { returnTo: null, passOver: false, icloudIndex: null, nextIndex: 6, nextPassesOver: false, laterInSetup: true }],
  ]

  it.each(ROWS)('%s', (_name, nav, status, steps, index, expected) => {
    expect(detourLabels(nav, status, steps, index)).toEqual(expected)
  })

  it('returns which label applies and the step numbers, never a sentence', () => {
    for (const [name, nav, status, steps, index] of ROWS) {
      const out = detourLabels(nav, status, steps, index)
      for (const [k, v] of Object.entries(out)) {
        expect(v === null || typeof v === 'number' || typeof v === 'boolean', `${name}: ${k}`).toBe(true)
      }
    }
  })
})

describe('navigate: where forward and Back lead around the detour (schema.md section 3)', () => {
  type Row = [string, Parameters<typeof navigate>[0], DetourState, SetupStatus, readonly SetupStepDescriptor[], number, { index: number; nav: DetourState }]
  const off = st()
  const keysOffer = st({ syncEnabled: true })
  const bothOn = st({ syncEnabled: true, keySyncEnabled: true })
  const ROWS: Row[] = [
    ['the action sets detourFrom and shows the iCloud Sync step', 'detour', nv(), off, MAC_STEPS, 2,
      { index: IC, nav: nv({ detourFrom: 2 }) }],
    ['a second action after a not now sets detourFrom afresh', 'detour', nv({ icloudAnsweredOnDetour: true }), off, MAC_STEPS, 4,
      { index: IC, nav: nv({ detourFrom: 4, icloudAnsweredOnDetour: true }) }],
    ['Back on the detoured step, no answer: returns, records nothing', 'back', nv({ detourFrom: 2 }), off, MAC_STEPS, IC,
      { index: 2, nav: nv() }],
    ['Back on the detoured step after a yes: returns, records no more', 'back', nv({ detourFrom: 2, icloudAnsweredOnDetour: true }), keysOffer, MAC_STEPS, IC,
      { index: 2, nav: nv({ icloudAnsweredOnDetour: true }) }],
    ['not now on the detoured step: returns, answered', 'forward', nv({ detourFrom: 2 }), off, MAC_STEPS, IC,
      { index: 2, nav: nv({ icloudAnsweredOnDetour: true }) }],
    ['forward after a yes with the Sync API keys offer showing: returns, declined', 'forward', nv({ detourFrom: 3, icloudAnsweredOnDetour: true }), keysOffer, MAC_STEPS, IC,
      { index: 3, nav: nv({ icloudAnsweredOnDetour: true, keySyncDeclined: true }) }],
    ['forward after a yes and Sync API keys on: returns, not declined', 'forward', nv({ detourFrom: 3, icloudAnsweredOnDetour: true }), bothOn, MAC_STEPS, IC,
      { index: 3, nav: nv({ icloudAnsweredOnDetour: true }) }],
    ...UNAVAILABLE.map((a): Row => [`availability lost on the detoured step (${a}): returns, records nothing`, 'forward', nv({ detourFrom: 1 }), st({ availability: a }), MAC_STEPS, IC,
      { index: 1, nav: nv() }]),
    ['availability unknown on the detoured step: returns, records nothing', 'forward', nv({ detourFrom: 1 }), st({ availability: 'unknown' }), MAC_STEPS, IC,
      { index: 1, nav: nv() }],
    ['forward on the step in its place, sync on and the offer showing: declined', 'forward', nv({ icloudAnsweredOnDetour: true }), keysOffer, MAC_STEPS, IC,
      { index: CLOSING, nav: nv({ icloudAnsweredOnDetour: true, keySyncDeclined: true }) }],
    ['forward on the step in its place, sync off: the next step, nothing recorded', 'forward', nv(), off, MAC_STEPS, IC,
      { index: CLOSING, nav: nv() }],
    ['forward on the step before it, passed over: the closing step', 'forward', nv({ icloudAnsweredOnDetour: true }), off, MAC_STEPS, BEFORE_IC,
      { index: CLOSING, nav: nv({ icloudAnsweredOnDetour: true }) }],
    ['forward on the step before it, not passed over: the iCloud Sync step', 'forward', nv({ icloudAnsweredOnDetour: true }), keysOffer, MAC_STEPS, BEFORE_IC,
      { index: IC, nav: nv({ icloudAnsweredOnDetour: true }) }],
    ['Back from the closing step: the iCloud Sync step, passed over or not', 'back', nv({ icloudAnsweredOnDetour: true }), off, MAC_STEPS, CLOSING,
      { index: IC, nav: nv({ icloudAnsweredOnDetour: true }) }],
    ['no iCloud Sync step: the action does not move', 'detour', nv(), off, NO_ICLOUD_STEPS, 2,
      { index: 2, nav: nv() }],
  ]
  it.each(ROWS)('%s', (_name, action, nav, status, steps, index, expected) => {
    expect(navigate(action, nav, status, steps, index)).toEqual(expected)
  })
})

// ── The rendered half ────────────────────────────────────────────────────────

const APPLE = [configNamed('Mac'), configNamed('iPhone and iPad')] as const
const ACTION_WAYS = ICLOUD_WAYS.filter((w): w is Extract<ICloudWay, { kind: 'action' }> => w.kind === 'action')
const ITEM: Record<DetourFrom, SetupItemId> = {
  'ebird-backup': 'ebird-backup', 'ml-export': 'ml-export', 'ebird-key': 'ebird-key', 'openweather-key': 'openweather-key',
}
const FILE_SLOT = { 'ebird-backup': 'ebird', 'ml-export': 'ml' } as const
const KEY_SLOT = { 'ebird-key': 'ebird', 'openweather-key': 'openweather' } as const
const isFileStep = (id: DetourFrom): id is 'ebird-backup' | 'ml-export' => id === 'ebird-backup' || id === 'ml-export'

/** What each item looks like when it is already on this device (made up). */
const ALREADY_HERE: Record<DetourFrom, StorageSeed> = {
  'ebird-backup': { files: { ebird: storedFile('SyntheticBackup.csv') } },
  'ml-export': { files: { ml: storedFile('SyntheticMedia.csv') } },
  'ebird-key': { keys: { ebird: 'synthetic-ebird-key-0001' } },
  'openweather-key': { keys: { openweather: 'synthetic-weather-key-0001' } },
}

const EBIRD_CSV = 'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers\n'
  + 'S900000000001,Synthetic Sparrow,Passer syntheticus,1,1,US-ZZ,,L900000001,Test place,0,0,2026-01-01,08:00 AM,Stationary,10,1,,,1,,,,\n'
const ML_CSV = 'ML Catalog Number,Format,Common Name,Scientific Name,eBird Checklist ID\n900000001,Photo,Synthetic Sparrow,Passer syntheticus,S900000000001\n'

interface Run { c: FlowConfig; fake: FakeStorage; icloud: ICloudSpies; alerts: AlertsSpies; flow: FlowHandle; ids: SetupStepId[] }

/** A run in configuration `c`, iCloud reading available (sync off unless `ics`
 *  says otherwise), the yes and the Sync API keys yes acting as the controller
 *  does (the store says on) unless a row passes its own. */
async function start(c: FlowConfig, o: {
  seed?: StorageSeed
  ics?: Partial<ICloudState>
  enable?: () => Promise<void>
} = {}): Promise<Run> {
  applyConfig(c, os)
  const fake = installStorage(o.seed)
  const icloud = spyICloudActions({
    enable: o.enable ?? (async () => { setICloudState({ syncEnabled: true }) }),
    enableKeys: async () => { setICloudState({ keySyncEnabled: true }) },
  })
  const alerts = spyAlertsActions()
  icloudAvailable(c, o.ics ?? {})
  const flow = renderFlow()
  await waitForStep('welcome')
  return { c, fake, icloud, alerts, flow, ids: stepsFor().map(s => s.id) }
}

/** Every call that asks the account or the system for something, counted. */
function consent(r: Run) {
  return {
    enable: r.icloud.enable.mock.calls.length,
    enableKeys: r.icloud.enableKeys.mock.calls.length,
    location: loc.request.mock.calls.length,
    alerts: r.alerts.setEnabled.mock.calls.length,
  }
}

const stepEl = () => headingNode()!.closest('.sr-setup-step') as HTMLElement
const posText = () => document.getElementById('sr-setup-pos')?.textContent ?? ''
const nextText = () => stepEl().querySelector('.sr-setup-next')?.textContent ?? null
const wayoutText = () => stepEl().querySelector('.sr-setup-wayout .sr-setup-item-text')?.textContent ?? null
const railName = (li: HTMLElement) => li.children[1]?.textContent ?? ''
const railNotes = () => railItems().map(li => li.querySelector('.note')?.textContent ?? null)
const railOk = (i: number) => railItems()[i].querySelector('.ok') !== null

function headingDescription(): string {
  const ids = (headingNode()!.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
  return ids.map(id => document.getElementById(id)?.textContent ?? '').join(' ')
}

function closingICloudRow(): HTMLElement {
  const row = [...stepEl().querySelectorAll<HTMLElement>('li[data-state]')]
    .find(li => li.querySelector('.sr-setup-sum-name')?.textContent === ITEM_NAMES['icloud-sync'])
  if (!row) throw new Error('no iCloud Sync row on the closing step')
  return row
}

async function pressAndLand(el: HTMLElement, expected: SetupStepId): Promise<void> {
  press(el)
  await waitForStep(expected)
}

/** The step's yes for iCloud Sync, then the store reading on. */
async function yesOnICloud(r: Run): Promise<void> {
  const before = r.icloud.enable.mock.calls.length
  press(stepButton(TURN_ON_ICLOUD))
  await waitFor(() => expect(stepEl().textContent).toContain(ICLOUD_ON_LEAD))
  expect(r.icloud.enable.mock.calls.length).toBe(before + 1)
}

/** Walks forward from the step showing until the closing step, by passing
 *  controls, returning every step seen after the first. Never presses the
 *  iCloud Sync step's passing control: a row that meets it stops there. */
async function walkOn(): Promise<SetupStepId[]> {
  const seen: SetupStepId[] = []
  for (let i = 0; i < 12; i++) {
    const now = await forwardOne()
    seen.push(now)
    if (now === 'closing' || now === 'icloud') return seen
  }
  throw new Error(`no end to the walk: ${seen.join(', ')}`)
}

function field(slot: 'ebird' | 'openweather'): HTMLInputElement {
  return within(stepEl()).getByLabelText(fieldLabel(slot, false)) as HTMLInputElement
}

describe('presence: the action exactly where detourActionShown holds (changed at the sign-off)', () => {
  async function onTheFour(): Promise<Record<DetourFrom, { action: boolean; line: boolean }>> {
    const out = {} as Record<DetourFrom, { action: boolean; line: boolean }>
    for (const id of DETOUR_FROM) {
      await moveTo(id)
      out[id] = { action: detourAction() !== null, line: stepEl().querySelector('.sr-setup-wayout') !== null }
    }
    return out
  }
  /** The predicate over the same device state the row renders. */
  function predicted(c: FlowConfig, seed: StorageSeed, ics: Partial<ICloudState>): Record<DetourFrom, boolean> {
    const status = setupStatus({
      icloudShown: c.icsPlatform !== undefined,
      files: { ebird: null, ml: null, ...seed.files },
      keys: { ebird: !!seed.keys?.ebird, openweather: !!seed.keys?.openweather },
      ics: icsState({ availability: 'available', ...ics }),
    })
    return Object.fromEntries(DETOUR_FROM.map(id => [id, detourActionShown(ITEM[id], status)])) as Record<DetourFrom, boolean>
  }

  it.each(APPLE)('$name: iCloud available, sync off, nothing stored: the action and its line on all four steps', async c => {
    await start(c)
    const got = await onTheFour()
    for (const id of DETOUR_FROM) {
      expect(got[id], id).toEqual({ action: true, line: true })
      expect(predicted(c, {}, {})[id], id).toBe(true)
    }
  }, WALK)

  it.each(APPLE.flatMap(c => DETOUR_FROM.map(id => [c.name, id] as const)))(
    '%s, with the %s item already on this device: absent from that step, present on the other three',
    async (name, here) => {
      const c = configNamed(name)
      await start(c, { seed: ALREADY_HERE[here] })
      const got = await onTheFour()
      const want = predicted(c, ALREADY_HERE[here], {})
      for (const id of DETOUR_FROM) {
        expect(got[id], id).toEqual({ action: id !== here, line: id !== here })
        expect(want[id], `detourActionShown on ${id}`).toBe(id !== here)
      }
    }, WALK)

  it.each(FLOW_CONFIGS.filter(c => c.icsPlatform === undefined))(
    '$name: absent on all four, with the iCloud store reading available', async c => {
      await start(c)
      expect(stepsFor().some(s => s.id === 'icloud')).toBe(false)
      const got = await onTheFour()
      for (const id of DETOUR_FROM) expect(got[id], id).toEqual({ action: false, line: false })
    }, WALK)

  const STATES: Array<[string, Partial<ICloudState>]> = [
    ...UNAVAILABLE.map((a): [string, Partial<ICloudState>] => [a, { availability: a }]),
    ['availability unknown', { availability: 'unknown' }],
    ['iCloud Sync already on', { syncEnabled: true }],
  ]
  it.each(STATES)('Mac, %s: absent on all four', async (_n, ics) => {
    const c = configNamed('Mac')
    await start(c, { ics })
    const got = await onTheFour()
    const want = predicted(c, {}, ics)
    for (const id of DETOUR_FROM) {
      expect(got[id].action, id).toBe(false)
      expect(want[id], id).toBe(false)
    }
  }, WALK)
})

describe('the press: it moves, and asks for nothing', () => {
  it.each(APPLE.flatMap(c => ACTION_WAYS.map(w => [c.name, w.name, w] as const)))(
    '%s, %s: the iCloud Sync step with focus on its heading, its own place, the list unchanged, nothing called or written',
    async (name, _way, w) => {
      const r = await start(configNamed(name))
      await moveTo(w.from)
      const total = r.ids.length
      const from = r.ids.indexOf(w.from)
      const ic = r.ids.indexOf('icloud')
      const idsBefore = stepsFor().map(s => s.id)
      const railBefore = railItems().map(railName)
      const before = consent(r)
      expect(posText()).toBe(positionText(from + 1, total, null))

      await pressAndLand(detourAction()!, 'icloud')

      expect(document.activeElement).toBe(headingNode())
      expect(posText()).toBe(positionText(ic + 1, total, from + 1))
      expect(posText()).toContain(`Step ${ic + 1} of ${total}`)
      expect(headingDescription()).toContain(`opened early from step ${from + 1}`)
      expect(stepsFor().map(s => s.id)).toEqual(idsBefore)
      expect(railItems().map(railName)).toEqual(railBefore)
      expect(railBefore).toEqual(r.ids.map(id => STEP_NAMES[id]))
      expect(consent(r)).toEqual(before)
      expect(r.fake.markerWrites()).toEqual([])
      expect(r.fake.writes()).toEqual([])
    }, WALK)

  const KEY_CASES = APPLE.flatMap(c => (['ebird-key', 'openweather-key'] as const).map(id => [c.name, id] as const))

  it.each(KEY_CASES)('%s, %s with text typed: the action makes the writes the forward control makes, call for call', async (name, id) => {
    const slot = KEY_SLOT[id]
    const typed = `  synthetic-${slot}-typed-0001 `
    async function record(how: 'forward' | 'detour') {
      const r = await start(configNamed(name))
      await moveTo(id)
      let signals = 0
      const unsubscribe = subscribeKeysChanged(() => { signals++ })
      fireEvent.change(field(slot), { target: { value: typed } })
      if (how === 'detour') await pressAndLand(detourAction()!, 'icloud')
      else {
        press(stepButton(keyForward(false, typed).label))
        await waitFor(() => expect(currentStepId()).not.toBe(id))
      }
      unsubscribe()
      const writes = r.fake.writes().map(c => ({ method: c.method, args: c.args }))
      const keySaved = r.icloud.keySaved.mock.calls.length
      r.flow.unmount()
      cleanup()
      resetFlowWorld()
      return { writes, signals, keySaved }
    }
    const forward = await record('forward')
    const detour = await record('detour')
    expect(forward.writes.some(w => w.method === 'setApiKey' && w.args[0] === slot)).toBe(true)
    expect(detour).toEqual(forward)
  }, WALK)

  it.each(APPLE)('$name: with the save rejecting, the step stays with the failure line and the typed text, and no detour begins', async c => {
    const r = await start(c)
    await moveTo('ebird-key')
    r.fake.failSetApiKey = true
    const typed = 'synthetic-ebird-typed-0002'
    fireEvent.change(field('ebird'), { target: { value: typed } })
    press(detourAction()!)
    await waitFor(() => expect(within(stepEl()).getByText(KEY_NOT_SAVED_MESSAGE)).toBeTruthy())
    await act(async () => { await new Promise(res => setTimeout(res, 0)) })
    expect(currentStepId()).toBe('ebird-key')
    expect(field('ebird').value).toBe(typed)
    expect(r.fake.writes().map(w => w.method)).toEqual(['setApiKey'])
  }, WALK)

  it.each(APPLE.flatMap(c => (['ebird-backup', 'ml-export'] as const).map(id => [c.name, id] as const)))(
    '%s, %s: during a pending import the action is operable, and the import settles with one write and one change signal',
    async (name, id) => {
      const r = await start(configNamed(name))
      await moveTo(id)
      const content = id === 'ebird-backup' ? EBIRD_CSV : ML_CSV
      let release!: () => void
      const gate = new Promise<void>(res => { release = res })
      const file = new File([content], id === 'ebird-backup' ? 'MyEBirdData.csv' : 'SyntheticMedia.csv', { type: 'text/csv' })
      Object.defineProperty(file, 'text', { value: () => gate.then(() => content) })
      fireEvent.change(stepEl().querySelector('input[type="file"]')!, { target: { files: [file] } })
      await waitFor(() => expect(stepEl().querySelector('[aria-busy="true"]')).not.toBeNull())

      const go = detourAction()
      expect(go).not.toBeNull()
      expect(go!.hasAttribute('disabled')).toBe(false)
      expect(go!.getAttribute('aria-disabled')).toBeNull()
      let signals = 0
      const unsubscribe = subscribeFilesChanged(() => { signals++ })
      await pressAndLand(go!, 'icloud')
      expect(r.fake.writes()).toEqual([])

      release()
      await waitFor(() => expect(signals).toBe(1))
      await act(async () => { await new Promise(res => setTimeout(res, 0)) })
      unsubscribe()
      expect(signals).toBe(1)
      expect(r.fake.writes().map(w => [w.method, w.args[0]])).toEqual([['writeFile', FILE_SLOT[id]]])
      expect(currentStepId()).toBe('icloud')
    }, WALK)
})

describe('the return: to the step the action was pressed on', () => {
  const CASES = APPLE.flatMap(c => ACTION_WAYS.flatMap(w => (['yes', 'not now'] as const).map(a => [c.name, w.name, w, a] as const)))

  it.each(CASES)('%s, %s, after a %s: forward shows that step, focus on its heading', async (name, _way, w, answer) => {
    const r = await start(configNamed(name))
    await arriveAtICloud(w)
    if (answer === 'not now') {
      await pressAndLand(stepButton(NOT_NOW), w.from)
    } else {
      await yesOnICloud(r)
      // What the yes brought, arriving while the step shows.
      if (isFileStep(w.from)) arriveFile(r.fake, FILE_SLOT[w.from], 'SyntheticArrival.csv')
      else arriveKey(r.fake, KEY_SLOT[w.from], 'synthetic-arrived-key-0001')
      // The Sync API keys offer is showing: its not now is the step's forward.
      expect(queryStepButton(TURN_ON_SYNC_KEYS)).not.toBeNull()
      await pressAndLand(stepButton(NOT_NOW), w.from)
    }
    expect(document.activeElement).toBe(headingNode())
    if (answer === 'yes') {
      const here = hereWord(r.c.icsPlatform ?? null)
      if (isFileStep(w.from)) {
        await waitFor(() => expect(stepEl().querySelector('.sr-setup-file-line b')?.textContent).toBe('SyntheticArrival.csv'))
      } else {
        await waitFor(() => expect(stepEl().textContent).toContain(keySavedLine(here)))
      }
    }
  }, WALK)

  it.each(APPLE.flatMap(c => ACTION_WAYS.map(w => [c.name, w.name, w] as const)))(
    '%s, %s: Back on the detoured step shows that step, before an answer and after a yes', async (name, _way, w) => {
      const r = await start(configNamed(name))
      await arriveAtICloud(w)
      expect(await backOne()).toBe(w.from)
      expect(document.activeElement).toBe(headingNode())
      await arriveAtICloud(w)
      await yesOnICloud(r)
      expect(await backOne()).toBe(w.from)
    }, WALK)

  it.each(APPLE)('$name: after a yes, a file on its way shows its sync words on the step returned to', async c => {
    const r = await start(c)
    await arriveAtICloud(ACTION_WAYS.find(w => w.from === 'ml-export')!)
    await yesOnICloud(r)
    act(() => { setICloudState({ slots: { ebird: null, ml: { state: 'downloading', fromThisDevice: false } } }) })
    await pressAndLand(stepButton(NOT_NOW), 'ml-export')
    expect(stepEl().querySelector('.sr-setup-file-line')?.textContent).toBe(STATE_LABELS.downloading)
  }, WALK)

  it.each(APPLE)('$name: after a yes and Sync API keys on, a key on its way shows its sync words on the step returned to', async c => {
    const r = await start(c)
    await arriveAtICloud(ACTION_WAYS.find(w => w.from === 'openweather-key')!)
    await yesOnICloud(r)
    press(stepButton(TURN_ON_SYNC_KEYS))
    await waitFor(() => expect(queryStepButton(TURN_ON_SYNC_KEYS)).toBeNull())
    act(() => { setICloudState({ keySlots: { ebird: null, openweather: { state: 'syncing', fromThisDevice: false } } }) })
    await pressAndLand(stepButton(CONTINUE), 'openweather-key')
    expect(stepEl().querySelector('.sr-setup-sync')?.textContent).toBe(KEY_STATE_LABELS.syncing)
  }, WALK)
})

describe('the rest of the order, and the pass-over rule (changed at the sign-off)', () => {
  it.each(APPLE.flatMap(c => ACTION_WAYS.map(w => [c.name, w.name, w] as const)))(
    '%s, %s, after a not now: each step between, in order and asking, then the closing step',
    async (name, _way, w) => {
      const r = await start(configNamed(name))
      await arriveAtICloud(w)
      await pressAndLand(stepButton(NOT_NOW), w.from)
      const from = r.ids.indexOf(w.from)
      const ic = r.ids.indexOf('icloud')
      const seen: SetupStepId[] = []
      for (let i = 0; i < 12; i++) {
        const id = currentStepId()!
        const at = r.ids.indexOf(id)
        if (id !== w.from) seen.push(id)
        if (id === 'closing') break
        // None reads as answered: no check in the list, and the asking steps
        // still offer their not now beside their yes.
        expect(railOk(at), `${id} reads as in place`).toBe(false)
        if (id !== 'alerts') expect(queryStepButton(NOT_NOW), `${id} asks`).not.toBeNull()
        if (at === ic - 1) {
          expect(nextText()).toBe(nextLineText(nextPassOverText(STEP_NAMES.closing)))
        }
        expect(railNotes()[ic], `the list on ${id}`).toBe(RAIL_OPENED_EARLIER)
        await forwardOne()
      }
      expect(seen).toEqual([...r.ids.slice(from + 1, ic), 'closing'])
      expect(railNotes()[ic]).toBeNull()
      expect(closingICloudRow().getAttribute('data-state')).toBe('no')
      expect(closingICloudRow().textContent).toContain(ROW.icloudOff.lead)
    }, WALK)

  it.each(APPLE)('$name: a yes, then a yes to Sync API keys: the step is passed over, and the closing row says both are on', async c => {
    const r = await start(c)
    await arriveAtICloud(ACTION_WAYS[0])
    await yesOnICloud(r)
    press(stepButton(TURN_ON_SYNC_KEYS))
    await waitFor(() => expect(queryStepButton(TURN_ON_SYNC_KEYS)).toBeNull())
    await pressAndLand(stepButton(CONTINUE), 'ebird-backup')
    expect((await walkOn()).at(-1)).toBe('closing')
    expect(closingICloudRow().getAttribute('data-state')).toBe('yes')
    expect(closingICloudRow().textContent).toContain(ROW.icloudOn(true).rest)
  }, WALK)

  it.each(APPLE)('$name: a yes, then a not now to Sync API keys: the step is passed over', async c => {
    const r = await start(c)
    await arriveAtICloud(ACTION_WAYS[1])
    await yesOnICloud(r)
    await pressAndLand(stepButton(NOT_NOW), 'ml-export')
    const walked = await walkOn()
    expect(walked).not.toContain('icloud')
    expect(walked.at(-1)).toBe('closing')
    expect(closingICloudRow().textContent).toContain(ROW.icloudOn(false).rest)
  }, WALK)

  it.each(APPLE)('$name: a yes, then Back: the step in its place reads on, has no second yes, still offers Sync API keys; its forward declines', async c => {
    const r = await start(c)
    await arriveAtICloud(ACTION_WAYS[2])
    await yesOnICloud(r)
    expect(await backOne()).toBe('ebird-key')
    const walked = await walkOn()
    expect(walked.at(-1)).toBe('icloud')
    const ic = r.ids.indexOf('icloud')
    expect(posText()).toBe(positionText(ic + 1, r.ids.length, null))
    expect(stepEl().textContent).toContain(ICLOUD_ON_LEAD)
    expect(queryStepButton(TURN_ON_ICLOUD)).toBeNull()
    const keysYes = queryStepButton(TURN_ON_SYNC_KEYS)
    expect(keysYes).not.toBeNull()
    expect(keysYes!.getAttribute('aria-disabled')).toBeNull()
    const enableBefore = r.icloud.enable.mock.calls.length
    // Its forward is the offer's not now: the closing step, and declined recorded.
    await pressAndLand(stepButton(NOT_NOW), 'closing')
    expect(closingICloudRow().textContent).toContain(ROW.icloudOn(false).rest)
    expect(await backOne()).toBe('icloud')
    expect(await backOne()).toBe(r.ids[ic - 1])
    expect(await forwardOne()).toBe('closing')
    expect(r.icloud.enable.mock.calls.length).toBe(enableBefore)
  }, WALK)

  it.each(APPLE)('$name: a yes that did not turn sync on records nothing: after Back the step is met in its place with its yes', async c => {
    const r = await start(c, { enable: async () => {} })
    await arriveAtICloud(ACTION_WAYS[3])
    press(stepButton(TURN_ON_ICLOUD))
    await waitFor(() => expect(queryStepButton(TURN_ON_ICLOUD)).not.toBeNull())
    expect(r.icloud.enable).toHaveBeenCalledTimes(1)
    expect(await backOne()).toBe('openweather-key')
    expect((await walkOn()).at(-1)).toBe('icloud')
    expect(queryStepButton(TURN_ON_ICLOUD)).not.toBeNull()
    expect(railNotes().every(n => n === null)).toBe(true)
  }, WALK)

  it.each(APPLE.flatMap(c => ACTION_WAYS.map(w => [c.name, w.name, w] as const)))(
    '%s, %s: a detour left by Back with no answer: the step is shown in its place', async (name, _way, w) => {
      await start(configNamed(name))
      await arriveAtICloud(w)
      expect(await backOne()).toBe(w.from)
      expect((await walkOn()).at(-1)).toBe('icloud')
      expect(queryStepButton(TURN_ON_ICLOUD)).not.toBeNull()
    }, WALK)

  it.each(APPLE)('$name: Back from the closing step after a not now shows the step in its current state, calls nothing, and leads on as the list has it', async c => {
    const r = await start(c)
    await arriveAtICloud(ACTION_WAYS[0])
    await pressAndLand(stepButton(NOT_NOW), 'ebird-backup')
    await moveTo('closing')
    const before = consent(r)
    expect(await backOne()).toBe('icloud')
    // Read here (schema.md section 3): the device's state, sync off with its
    // yes, and the flow raising nothing of its own on arrival.
    expect(queryStepButton(TURN_ON_ICLOUD)).not.toBeNull()
    expect(consent(r)).toEqual(before)
    expect(r.fake.writes()).toEqual([])
    expect(await forwardOne()).toBe('closing')
    expect(await backOne()).toBe('icloud')
    expect(await backOne()).toBe(r.ids[r.ids.indexOf('icloud') - 1])
  }, WALK)

  it.each(APPLE.flatMap(c => UNAVAILABLE.map(a => [c.name, a] as const)))(
    '%s, availability lost on the detoured step (%s): forward returns and records no answer', async (name, a) => {
      const r = await start(configNamed(name))
      await arriveAtICloud(ACTION_WAYS[1])
      act(() => { setICloudState({ availability: a }) })
      await waitFor(() => expect(queryStepButton(TURN_ON_ICLOUD)).toBeNull())
      await pressAndLand(stepButton(CONTINUE), 'ml-export')
      const walked = await walkOn()
      expect(walked.at(-1)).toBe('icloud')
      expect(posText()).toBe(positionText(r.ids.indexOf('icloud') + 1, r.ids.length, null))
    }, WALK)

  it.each(APPLE)('$name: a second detour after a not now, from a later step, returns to that later step', async c => {
    await start(c)
    await arriveAtICloud(ACTION_WAYS[0])
    await pressAndLand(stepButton(NOT_NOW), 'ebird-backup')
    await moveTo('ebird-key')
    expect(detourAction()).not.toBeNull()
    await pressAndLand(detourAction()!, 'icloud')
    expect(queryStepButton(TURN_ON_ICLOUD)).not.toBeNull()
    await pressAndLand(stepButton(NOT_NOW), 'ebird-key')
  }, WALK)
})

describe('the labels at render (added at the sign-off)', () => {
  it.each(APPLE.flatMap(c => ACTION_WAYS.map(w => [c.name, w.name, w] as const)))(
    '%s, %s: "You return here" on the step left, only while the detoured step shows; the Next line in its detour form',
    async (name, _way, w) => {
      const r = await start(configNamed(name))
      const from = r.ids.indexOf(w.from)
      await arriveAtICloud(w)
      const notes = railNotes()
      expect(notes[from]).toBe(RAIL_RETURN_HERE)
      expect(notes.filter(n => n === RAIL_RETURN_HERE)).toHaveLength(1)
      expect(nextText()).toBe(nextLineText(nextBackToText(from + 1, STEP_NAMES[w.from])))
      expect(stepEl().querySelector('.sr-setup-next')!.classList.contains('is-detour')).toBe(true)
      await backOne()
      expect(railNotes().every(n => n === null)).toBe(true)
      // In its place in the order, no return is named.
      await arriveAtICloud(ICLOUD_WAYS[0])
      expect(railNotes().every(n => n === null)).toBe(true)
      expect(posText()).toBe(positionText(r.ids.indexOf('icloud') + 1, r.ids.length, null))
      expect(headingDescription()).not.toContain('opened early')
    }, WALK)

  it.each(APPLE)('$name: "later in setup" is in the file and key lines exactly while the step will be met again', async c => {
    await start(c)
    await moveTo('ebird-backup')
    expect(wayoutText()).toBe(`${WAYOUT_LEAD} ${wayoutFileText(true)}`)
    await moveTo('ebird-key')
    expect(wayoutText()).toBe(`${WAYOUT_LEAD} ${wayoutKeyText(true)}`)
    await pressAndLand(detourAction()!, 'icloud')
    await pressAndLand(stepButton(NOT_NOW), 'ebird-key')
    expect(wayoutText()).toBe(`${WAYOUT_LEAD} ${wayoutKeyText(false)}`)
    await moveTo('ml-export')
    expect(wayoutText()).toBe(`${WAYOUT_LEAD} ${wayoutFileText(false)}`)
    // The action is still offered after the not now, for as long as sync is off.
    expect(detourAction()).not.toBeNull()
  }, WALK)

  it.each(APPLE)('$name: after a yes and Back, the key line keeps "later in setup", and drops it once Sync API keys is declined', async c => {
    const r = await start(c)
    await arriveAtICloud(ACTION_WAYS[2])
    await yesOnICloud(r)
    await backOne()
    expect(detourAction()).toBeNull()
    expect(wayoutText()).toBe(`${WAYOUT_LEAD} ${wayoutKeyText(true)}`)
    expect(railNotes()[r.ids.indexOf('icloud')]).toBeNull()
    await moveTo('icloud')
    await pressAndLand(stepButton(NOT_NOW), 'closing')
    await moveTo('openweather-key')
    expect(wayoutText()).toBe(`${WAYOUT_LEAD} ${wayoutKeyText(false)}`)
    expect(railNotes()[r.ids.indexOf('icloud')]).toBe(RAIL_OPENED_EARLIER)
  }, WALK)

  it.each(APPLE)('$name: the list\'s check on the iCloud Sync entry follows the device, never the detour', async c => {
    // Sync on from outside the flow, no detour at all: in place.
    const on = await start(c, { ics: { syncEnabled: true } })
    const ic = on.ids.indexOf('icloud')
    await moveTo('ebird-backup')
    expect(railOk(ic)).toBe(true)
    expect(railNotes()[ic]).toBeNull()
    on.flow.unmount()
    cleanup()
    resetFlowWorld()
    // A not now on a detour: passed over, and still not in place.
    await start(c)
    await arriveAtICloud(ACTION_WAYS[0])
    await pressAndLand(stepButton(NOT_NOW), 'ebird-backup')
    expect(railNotes()[ic]).toBe(RAIL_OPENED_EARLIER)
    expect(railOk(ic)).toBe(false)
  }, WALK)

  it.each(APPLE.flatMap(c => ICLOUD_WAYS.map(w => [c.name, w.name, w] as const)))(
    '%s, arriving %s: nothing is called and nothing is written on arrival', async (name, _way, w) => {
      const r = await start(configNamed(name))
      await moveTo('ebird-backup')
      const before = consent(r)
      expect(await arriveAtICloud(w)).toBe('icloud')
      expect(consent(r)).toEqual(before)
      expect(r.fake.writes()).toEqual([])
      expect(railOk(r.ids.indexOf('icloud'))).toBe(false)
    }, WALK)
})

describe('source row: the three members are read only by the body\'s navigation and setupDetour.ts', () => {
  const MEMBERS = ['detourFrom', 'icloudAnsweredOnDetour', 'keySyncDeclined'] as const
  const ALLOWED = new Set(['lib/setup/setupDetour.ts', 'components/setup/SetupFlowBody.tsx'])
  const FILES = shippedSourceFiles()

  it('the strip is proven: members named only in comments are not counted', () => {
    const fixture = [
      '// nav.detourFrom nav.icloudAnsweredOnDetour nav.keySyncDeclined',
      '/* if (nav.detourFrom !== null) keySyncDeclined = true */',
      'export const x = 1',
    ].join('\n')
    for (const m of MEMBERS) {
      expect(new RegExp(`\\b${m}\\b`).test(fixture), m).toBe(true)
      expect(new RegExp(`\\b${m}\\b`).test(stripComments(fixture, true)), m).toBe(false)
    }
  })

  it.each(MEMBERS)('%s appears in no shipped file but the two, and setupDetour.ts reads it', m => {
    expect(FILES.length).toBeGreaterThan(100)
    const re = new RegExp(`\\b${m}\\b`)
    const holders = FILES.filter(f => re.test(stripComments(readSource(f), f.endsWith('.tsx'))))
    expect(holders.filter(f => !ALLOWED.has(f))).toEqual([])
    expect(holders).toContain('lib/setup/setupDetour.ts')
  })
})
