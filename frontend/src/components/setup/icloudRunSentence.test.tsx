// @vitest-environment jsdom
//
// QA-91 (first-run-setup-flow FR-79 as changed at the sign-off; schema.md
// sections 3, 6.4, 6.6 and 20.1): the two sentences before the yes on the
// iCloud Sync step.
//
// A file imported earlier in the run puts one sentence before the iCloud Sync
// yes; a key saved earlier in the run puts one with the Sync API keys offer,
// before that yes. Neither is shown for a file or key that was in place before
// the run, where the step offers no yes, or after an import or save that did
// not happen (a refusal, a cancelled picker, a failed save). Every row walks
// the harness's one roster of ways into the step (ICLOUD_WAYS), within one run,
// leaving each arrival by Back so nothing is answered; a way whose action is
// absent in the row's state is asserted absent, never skipped.
//
// The REAL host, body and steps render through src/test/setupFlowHarness.tsx;
// only the outermost seams are faked (storage spied, the iCloud and Alerts
// action slots spied, the os plugin and `invoke` mocked). The iCloud Sync step
// module is wrapped, not replaced: its default renders the real step and
// records the two run sets it was handed, from an effect, so a row can read
// what the body passed (slot names) beside what the step drew.
//
// Not here: the detour's navigation (setupDetour.test.tsx, QA-89), what the
// yes does to the files and keys (icloudAfterImport.test.tsx, QA-82), and each
// step's own readings (steps/*.test.tsx).

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import type { ComponentType } from 'react'

const os = vi.hoisted(() => ({ name: 'macos' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const native = vi.hoisted(() => ({ invoke: vi.fn(async () => undefined) }))
vi.mock('@tauri-apps/api/core', () => ({ invoke: native.invoke }))

/** What the body last handed the iCloud Sync step, sorted. */
const probe = vi.hoisted(() => ({ last: null as null | { files: string[]; keys: string[] } }))
vi.mock('./steps/ICloudStep', async (importOriginal) => {
  const { useEffect } = await import('react')
  const real = await importOriginal<{ default: ComponentType<SetupStepProps> }>()
  const Real = real.default
  function ProbedICloudStep(p: SetupStepProps) {
    useEffect(() => {
      probe.last = { files: [...p.filesInRun].sort(), keys: [...p.keysInRun].sort() }
    })
    return <Real {...p} />
  }
  return { default: ProbedICloudStep }
})

import {
  applyConfig, arriveAtICloud, backOne, configNamed, currentStepId, detourAction, headingNode, ICLOUD_WAYS,
  icloudAvailable, installStorage, moveTo, press, queryStepButton, renderFlow, resetFlowWorld, spyAlertsActions,
  spyICloudActions, stepButton, waitForStep,
  type DetourFrom, type FakeStorage, type FlowConfig, type FlowHandle, type ICloudSpies, type StorageSeed,
} from '../../test/setupFlowHarness'
import { getICloudState, setICloudState, type ICloudState } from '../../lib/icloud/icloudState'
import { hereWord } from '../../lib/icloud/icloudCopy'
import { icloudNative } from '../../lib/icloud/icloudNative'
import { refuseByContent, refuseByFilename } from '../../lib/uploadGuard'
import { KEY_NOT_SAVED_MESSAGE } from '../../lib/apiKeySave'
import { fieldLabel, keyForward } from '../../lib/setup/apiKeysStepCopy'
import type { SetupStepProps } from '../../lib/setup/setupSteps'
import { SETUP_DIALOG_NAME } from '../../lib/setup/setupShellCopy'
import {
  BEFORE_YOU_TURN_IT_ON, ICLOUD_ON_LEAD, icloudFileSentence, icloudKeySentence, SYNC_KEYS_TITLE, TURN_ON_ICLOUD,
  TURN_ON_SYNC_KEYS,
} from '../../lib/setup/setupFlowCopy'

// The step module is mocked through importOriginal: finish its factory before
// any row, so the body's lazy import cannot resolve to the original while the
// factory is still pending (SetupFlowHost.test.tsx measured that race).
beforeAll(async () => {
  await import('./steps/ICloudStep')
}, 30_000)

afterEach(() => {
  cleanup()
  resetFlowWorld()
  probe.last = null
})

/** Each row walks every way in, on lazy steps; vitest's 5 s default is short. */
const WALK = 60_000

const APPLE = [configNamed('Mac'), configNamed('iPhone and iPad')] as const
const UNAVAILABLE = ['not-signed-in', 'drive-off-or-unauthorized', 'build-cannot-use-icloud'] as const
const NOT_OFFERING: Array<[string, Partial<ICloudState>]> = [
  ...UNAVAILABLE.map((a): [string, Partial<ICloudState>] => [a, { availability: a }]),
  ['still checking', { availability: 'unknown' }],
]

/** Made-up values that must never reach the run sets or the sentences. */
const SENTINEL_FILE = 'SentinelRunExport.csv'
const SENTINEL_KEY = 'sentinel-run-key-value-0001'

const EBIRD_CSV = 'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers\n'
  + 'S900000000001,Synthetic Sparrow,Passer syntheticus,1,1,US-ZZ,,L900000001,Test place,0,0,2026-01-01,08:00 AM,Stationary,10,1,,,1,,,,\n'
const ML_CSV = 'ML Catalog Number,Format,Common Name,Scientific Name,eBird Checklist ID\n900000001,Photo,Synthetic Sparrow,Passer syntheticus,S900000000001\n'

interface Run { c: FlowConfig; fake: FakeStorage; icloud: ICloudSpies; flow: FlowHandle; here: string }

async function start(c: FlowConfig, o: { seed?: StorageSeed; ics?: Partial<ICloudState> } = {}): Promise<Run> {
  applyConfig(c, os)
  native.invoke.mockClear()
  const fake = installStorage(o.seed)
  const icloud = spyICloudActions({
    enable: async () => { setICloudState({ syncEnabled: true }) },
    enableKeys: async () => { setICloudState({ keySyncEnabled: true }) },
  })
  spyAlertsActions()
  icloudAvailable(c, o.ics ?? {})
  const flow = renderFlow()
  await waitForStep('welcome')
  return { c, fake, icloud, flow, here: hereWord(c.icsPlatform ?? null) }
}

const stepEl = () => headingNode()!.closest('.sr-setup-step') as HTMLElement
type Sentence = { before: string; strong: string; after: string }
const whole = (s: Sentence) => s.before + s.strong + s.after

/** The status box holding `s`, or null; throws if it is drawn twice. */
function sentenceBox(s: Sentence): HTMLElement | null {
  const hits = [...stepEl().querySelectorAll<HTMLElement>('.sr-setup-status')].filter(n => n.textContent === whole(s))
  if (hits.length > 1) throw new Error(`"${s.strong}" drawn ${hits.length} times`)
  return hits[0] ?? null
}
/** Absent anywhere in the step, in any wrapper. */
function expectAbsent(s: Sentence, where: string): void {
  expect(stepEl().textContent, where).not.toContain(s.strong)
}
const precedes = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
const textNode = (text: string) => within(stepEl()).getByText(text)

/** A sentence's own content: no control, no device name, no date, no file name. */
function expectBare(box: HTMLElement, s: Sentence): void {
  expect(box.querySelector('strong')?.textContent).toBe(s.strong)
  expect(box.querySelector('button, a, input, select, textarea, [tabindex]')).toBeNull()
  const t = box.textContent ?? ''
  expect(t).not.toContain('Test device')
  expect(t).not.toContain(SENTINEL_FILE)
  expect(t).not.toContain(SENTINEL_KEY)
  expect(/\d/.test(t)).toBe(false)
}

/** Imports `content` into `slot` through the step's picker; waits for it to land. */
async function importOnStep(slot: 'ebird' | 'ml', name: string, content: string): Promise<void> {
  await moveTo(slot === 'ebird' ? 'ebird-backup' : 'ml-export')
  fireEvent.change(stepEl().querySelector('input[type="file"]')!, { target: { files: [new File([content], name, { type: 'text/csv' })] } })
  await waitFor(() => expect(stepEl().querySelector('.sr-setup-file-line b')?.textContent).toBe(name))
}

function keyField(slot: 'ebird' | 'openweather'): HTMLInputElement {
  return within(stepEl()).getByLabelText(fieldLabel(slot, false)) as HTMLInputElement
}

/** Types a key and saves it with the step's forward control. */
async function saveKeyForward(slot: 'ebird' | 'openweather', value: string): Promise<void> {
  const id = slot === 'ebird' ? 'ebird-key' : 'openweather-key'
  await moveTo(id)
  fireEvent.change(keyField(slot), { target: { value } })
  press(stepButton(keyForward(false, value).label))
  await waitFor(() => expect(currentStepId()).not.toBe(id))
  await waitForStep(currentStepId()!)
}

/**
 * Reaches the iCloud Sync step by every way in the roster, within this run,
 * runs `check` on each arrival and leaves by Back (Back records nothing). The
 * action ways listed in `actionOn` must be offered and are taken; every other
 * action way must be absent on its step. Returns the arrivals made.
 */
async function overEveryWay(actionOn: readonly DetourFrom[], check: (way: string) => void): Promise<number> {
  let arrived = 0
  for (const way of ICLOUD_WAYS) {
    if (way.kind === 'action') {
      await moveTo(way.from)
      if (!actionOn.includes(way.from)) {
        expect(detourAction(), `${way.name}: no action expected`).toBeNull()
        continue
      }
      expect(detourAction(), `${way.name}: the action expected`).not.toBeNull()
    }
    expect(await arriveAtICloud(way), way.name).toBe('icloud')
    check(way.name)
    arrived++
    await backOne()
  }
  return arrived
}

const ALL_FOUR: readonly DetourFrom[] = ['ebird-backup', 'ml-export', 'ebird-key', 'openweather-key']
/** Arrivals made when the roster's action ways in `actionOn` are offered. */
const arrivals = (actionOn: readonly DetourFrom[]) => 2 + actionOn.length

function noOtherDialog(): void {
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  expect(screen.getByRole('dialog', { name: SETUP_DIALOG_NAME })).toBeTruthy()
  expect(screen.queryByRole('alertdialog')).toBeNull()
}

describe('shown: a file imported earlier in the run', () => {
  it.each(APPLE)('$name: the file sentence before the yes on every way in; the sets hold the slot name only; the yes calls enable once', async c => {
    const r = await start(c)
    await importOnStep('ebird', SENTINEL_FILE, EBIRD_CSV)
    const F = icloudFileSentence(r.here)
    const K = icloudKeySentence(r.here)
    const actionOn = ['ml-export', 'ebird-key', 'openweather-key'] as const
    const n = await overEveryWay(actionOn, way => {
      const box = sentenceBox(F)
      expect(box, way).not.toBeNull()
      expect(precedes(box!, textNode(BEFORE_YOU_TURN_IT_ON)), way).toBe(true)
      expect(precedes(box!, stepButton(TURN_ON_ICLOUD)), way).toBe(true)
      expectBare(box!, F)
      expectAbsent(K, way)
      expect(probe.last, way).toEqual({ files: ['ebird'], keys: [] })
    })
    expect(n).toBe(arrivals(actionOn))

    // The yes with the sentence showing: one enable call and no dialog.
    await arriveAtICloud(ICLOUD_WAYS[0])
    const before = r.icloud.enable.mock.calls.length
    press(stepButton(TURN_ON_ICLOUD))
    await waitFor(() => expect(stepEl().textContent).toContain(ICLOUD_ON_LEAD))
    expect(r.icloud.enable.mock.calls.length).toBe(before + 1)
    noOtherDialog()
    // Sync on: the file's yes is gone, and its sentence with it.
    expectAbsent(F, 'after the yes')
  }, WALK)
})

describe('shown: a key saved earlier in the run', () => {
  it.each(APPLE)('$name: saved by the forward control: with the Sync API keys offer before its yes, sync off and again once it is on', async c => {
    const r = await start(c)
    await saveKeyForward('ebird', SENTINEL_KEY)
    const F = icloudFileSentence(r.here)
    const K = icloudKeySentence(r.here)
    const offActions = ['ebird-backup', 'ml-export', 'openweather-key'] as const
    const off = await overEveryWay(offActions, way => {
      const box = sentenceBox(K)
      expect(box, way).not.toBeNull()
      expect(precedes(textNode(BEFORE_YOU_TURN_IT_ON), box!), way).toBe(true)
      expect(precedes(box!, textNode(SYNC_KEYS_TITLE)), way).toBe(true)
      expect(precedes(box!, stepButton(TURN_ON_SYNC_KEYS)), way).toBe(true)
      expect(precedes(box!, stepButton(TURN_ON_ICLOUD)), way).toBe(true)
      expectBare(box!, K)
      expectAbsent(F, way)
      expect(probe.last, way).toEqual({ files: [], keys: ['ebird'] })
    })
    expect(off).toBe(arrivals(offActions))

    await arriveAtICloud(ICLOUD_WAYS[0])
    const before = r.icloud.enable.mock.calls.length
    press(stepButton(TURN_ON_ICLOUD))
    await waitFor(() => expect(stepEl().textContent).toContain(ICLOUD_ON_LEAD))
    expect(r.icloud.enable.mock.calls.length).toBe(before + 1)
    noOtherDialog()

    // On: the action is offered nowhere, and the key sentence stays with the
    // Sync API keys offer, after the on box and before its yes.
    const on = await overEveryWay([], way => {
      const box = sentenceBox(K)
      expect(box, way).not.toBeNull()
      expect(precedes(textNode(ICLOUD_ON_LEAD), box!), way).toBe(true)
      expect(precedes(box!, stepButton(TURN_ON_SYNC_KEYS)), way).toBe(true)
      expect(queryStepButton(TURN_ON_ICLOUD), way).toBeNull()
      expectAbsent(F, way)
    })
    expect(on).toBe(arrivals([]))
    expect(r.icloud.enableKeys).not.toHaveBeenCalled()
  }, WALK)

  it.each(APPLE)('$name: saved by the detour\'s action: shown on arrival and on every way after', async c => {
    const r = await start(c)
    await moveTo('openweather-key')
    fireEvent.change(keyField('openweather'), { target: { value: SENTINEL_KEY } })
    press(detourAction()!)
    await waitForStep('icloud')
    const K = icloudKeySentence(r.here)
    await waitFor(() => expect(sentenceBox(K)).not.toBeNull())
    expect(r.fake.state.keys.openweather).toBe(SENTINEL_KEY)
    await backOne()
    const actionOn = ['ebird-backup', 'ml-export', 'ebird-key'] as const
    const n = await overEveryWay(actionOn, way => {
      const box = sentenceBox(K)
      expect(box, way).not.toBeNull()
      expect(precedes(box!, stepButton(TURN_ON_SYNC_KEYS)), way).toBe(true)
      expectAbsent(icloudFileSentence(r.here), way)
      expect(probe.last, way).toEqual({ files: [], keys: ['openweather'] })
    })
    expect(n).toBe(arrivals(actionOn))
  }, WALK)
})

describe('shown: both, each in its place', () => {
  it.each(APPLE)('$name: the file sentence before the list, the key sentence after it; no iCloud read; only the two writes', async c => {
    const r = await start(c)
    await importOnStep('ml', SENTINEL_FILE, ML_CSV)
    await saveKeyForward('ebird', SENTINEL_KEY)
    const F = icloudFileSentence(r.here)
    const K = icloudKeySentence(r.here)
    const actionOn = ['ebird-backup', 'openweather-key'] as const
    const n = await overEveryWay(actionOn, way => {
      const f = sentenceBox(F)
      const k = sentenceBox(K)
      expect(f, way).not.toBeNull()
      expect(k, way).not.toBeNull()
      const title = textNode(BEFORE_YOU_TURN_IT_ON)
      expect(precedes(f!, title), way).toBe(true)
      expect(precedes(title, k!), way).toBe(true)
      expect(precedes(k!, textNode(SYNC_KEYS_TITLE)), way).toBe(true)
      expect(precedes(k!, stepButton(TURN_ON_ICLOUD)), way).toBe(true)
      expect(probe.last, way).toEqual({ files: ['ml'], keys: ['ebird'] })
    })
    expect(n).toBe(arrivals(actionOn))

    // Rendering either sentence reads nothing from the iCloud container.
    const reads = () => native.invoke.mock.calls
      .map(a => (a as unknown[])[0])
      .filter(cmd => cmd === 'icloud_read_record' || cmd === 'icloud_read_keys')
    expect(reads()).toEqual([])
    // The count can move: the app's own native layer, asked once, lands on the spy.
    await icloudNative.readRecord('ebird').catch(() => undefined)
    expect(reads()).toEqual(['icloud_read_record'])

    // Nothing is written for the sets; the sentinels are in neither.
    expect(r.fake.writes().map(w => w.method).sort()).toEqual(['setApiKey', 'writeFile'])
    const held = [...probe.last!.files, ...probe.last!.keys]
    expect(held).not.toContain(SENTINEL_FILE)
    expect(held).not.toContain(SENTINEL_KEY)
    expect(held.every(v => v === 'ebird' || v === 'ml' || v === 'openweather')).toBe(true)
  }, WALK)
})

describe('shown, then gone: an import still pending when the step is reached', () => {
  it.each(APPLE)('$name: the file sentence renders while the import runs, and goes when it ends in a refusal', async c => {
    const r = await start(c)
    expect(refuseByContent('ebird', ML_CSV)).not.toBeNull()
    await moveTo('ebird-backup')
    let release!: () => void
    const gate = new Promise<void>(res => { release = res })
    const file = new File([ML_CSV], SENTINEL_FILE, { type: 'text/csv' })
    Object.defineProperty(file, 'text', { value: () => gate.then(() => ML_CSV) })
    fireEvent.change(stepEl().querySelector('input[type="file"]')!, { target: { files: [file] } })
    await waitFor(() => expect(stepEl().querySelector('[aria-busy="true"]')).not.toBeNull())
    const F = icloudFileSentence(r.here)
    const pending = await overEveryWay(ALL_FOUR, way => {
      expect(sentenceBox(F), way).not.toBeNull()
      expect(probe.last, way).toEqual({ files: ['ebird'], keys: [] })
    })
    expect(pending).toBe(arrivals(ALL_FOUR))

    await arriveAtICloud(ICLOUD_WAYS[0])
    expect(sentenceBox(F)).not.toBeNull()
    release()
    await waitFor(() => expect(sentenceBox(F)).toBeNull())
    expect(probe.last).toEqual({ files: [], keys: [] })
    expect(r.fake.writes()).toEqual([])
    await backOne()

    const after = await overEveryWay(ALL_FOUR, way => { expectAbsent(F, way) })
    expect(after).toBe(arrivals(ALL_FOUR))
  }, WALK)
})

describe('not shown: nothing done by hand in the run', () => {
  it.each(APPLE)('$name: a file and a key in place before the run began put neither sentence on any way in', async c => {
    const r = await start(c, { seed: { files: { ebird: { filename: SENTINEL_FILE, uploadedAt: '2026-03-04T15:06:00.000Z' } }, keys: { ebird: SENTINEL_KEY } } })
    const actionOn = ['ml-export', 'openweather-key'] as const
    const n = await overEveryWay(actionOn, way => {
      expectAbsent(icloudFileSentence(r.here), way)
      expectAbsent(icloudKeySentence(r.here), way)
      expect(stepButton(TURN_ON_ICLOUD), way).toBeTruthy()
      expect(probe.last, way).toEqual({ files: [], keys: [] })
    })
    expect(n).toBe(arrivals(actionOn))
  }, WALK)
})

describe('not shown: the step offers no yes', () => {
  /** A file imported and a key saved in this run, in the state `ics`. */
  async function doneByHand(c: FlowConfig, ics: Partial<ICloudState>): Promise<Run> {
    const r = await start(c, { ics })
    await importOnStep('ebird', SENTINEL_FILE, EBIRD_CSV)
    await saveKeyForward('openweather', SENTINEL_KEY)
    return r
  }

  it.each(APPLE)('$name: iCloud Sync already on: no file sentence; the key sentence stays with the Sync API keys offer', async c => {
    const r = await doneByHand(c, { syncEnabled: true })
    const n = await overEveryWay([], way => {
      expectAbsent(icloudFileSentence(r.here), way)
      expect(queryStepButton(TURN_ON_ICLOUD), way).toBeNull()
      const k = sentenceBox(icloudKeySentence(r.here))
      expect(k, way).not.toBeNull()
      expect(precedes(k!, stepButton(TURN_ON_SYNC_KEYS)), way).toBe(true)
      expect(probe.last, way).toEqual({ files: ['ebird'], keys: ['openweather'] })
    })
    expect(n).toBe(arrivals([]))
  }, WALK)

  it.each(APPLE)('$name: iCloud Sync and Sync API keys both on: neither sentence', async c => {
    const r = await doneByHand(c, { syncEnabled: true, keySyncEnabled: true })
    const n = await overEveryWay([], way => {
      expectAbsent(icloudFileSentence(r.here), way)
      expectAbsent(icloudKeySentence(r.here), way)
      expect(queryStepButton(TURN_ON_SYNC_KEYS), way).toBeNull()
      expect(probe.last, way).toEqual({ files: ['ebird'], keys: ['openweather'] })
    })
    expect(n).toBe(arrivals([]))
  }, WALK)

  it.each(APPLE.flatMap(c => NOT_OFFERING.map(([name, ics]) => [c.name, name, ics] as const)))(
    '%s, %s: neither sentence on any way in', async (name, _state, ics) => {
      const r = await doneByHand(configNamed(name), ics)
      const n = await overEveryWay([], way => {
        expectAbsent(icloudFileSentence(r.here), way)
        expectAbsent(icloudKeySentence(r.here), way)
        expect(queryStepButton(TURN_ON_ICLOUD), way).toBeNull()
        expect(probe.last, way).toEqual({ files: ['ebird'], keys: ['openweather'] })
      })
      expect(n).toBe(arrivals([]))
    }, WALK)

  it.each(APPLE)('$name: reached by the action while available, each state that takes the yes away takes both sentences with it', async c => {
    const r = await doneByHand(c, {})
    await moveTo('ml-export')
    press(detourAction()!)
    await waitForStep('icloud')
    const F = icloudFileSentence(r.here)
    const K = icloudKeySentence(r.here)
    expect(sentenceBox(F)).not.toBeNull()
    expect(sentenceBox(K)).not.toBeNull()
    for (const [state, ics] of NOT_OFFERING) {
      act(() => { setICloudState(ics) })
      await waitFor(() => expect(queryStepButton(TURN_ON_ICLOUD), state).toBeNull())
      expectAbsent(F, state)
      expectAbsent(K, state)
      act(() => { setICloudState({ availability: 'available' }) })
      await waitFor(() => expect(sentenceBox(F), `${state}, then available`).not.toBeNull())
      expect(sentenceBox(K)).not.toBeNull()
    }
    expect(getICloudState().syncEnabled).toBe(false)
  }, WALK)
})

describe('not shown: an import or save that did not happen', () => {
  it.each(APPLE)('$name: a refused file, a cancelled picker and a failed key save put neither sentence on any way in', async c => {
    const r = await start(c)
    // A refused file (the name), on the backup step.
    expect(refuseByFilename('Refused.txt')).not.toBeNull()
    await moveTo('ebird-backup')
    fireEvent.change(stepEl().querySelector('input[type="file"]')!, { target: { files: [new File([EBIRD_CSV], 'Refused.txt', { type: 'text/plain' })] } })
    await waitFor(() => expect(within(stepEl()).getByText(refuseByFilename('Refused.txt')!)).toBeTruthy())
    // A cancelled picker: a change with no file, on the media step.
    await moveTo('ml-export')
    fireEvent.change(stepEl().querySelector('input[type="file"]')!, { target: { files: [] } })
    // A failed key save.
    await moveTo('ebird-key')
    r.fake.failSetApiKey = true
    fireEvent.change(keyField('ebird'), { target: { value: SENTINEL_KEY } })
    press(stepButton(keyForward(false, SENTINEL_KEY).label))
    await waitFor(() => expect(within(stepEl()).getByText(KEY_NOT_SAVED_MESSAGE)).toBeTruthy())
    expect(currentStepId()).toBe('ebird-key')
    fireEvent.change(keyField('ebird'), { target: { value: '' } })

    const n = await overEveryWay(ALL_FOUR, way => {
      expectAbsent(icloudFileSentence(r.here), way)
      expectAbsent(icloudKeySentence(r.here), way)
      expect(stepButton(TURN_ON_ICLOUD), way).toBeTruthy()
      expect(probe.last, way).toEqual({ files: [], keys: [] })
    })
    expect(n).toBe(arrivals(ALL_FOUR))
    expect(r.fake.writes().map(w => w.method)).toEqual(['setApiKey'])
  }, WALK)
})

describe('the sets belong to the run', () => {
  it.each(APPLE)('$name: a fresh mount of the flow starts with both sets empty and neither sentence, the file and key now in place', async c => {
    const r = await start(c)
    await importOnStep('ebird', SENTINEL_FILE, EBIRD_CSV)
    await saveKeyForward('ebird', SENTINEL_KEY)
    await arriveAtICloud(ICLOUD_WAYS[0])
    expect(probe.last).toEqual({ files: ['ebird'], keys: ['ebird'] })
    r.flow.unmount()
    cleanup()
    probe.last = null

    // The same device: storage, the store and the action slots stay as they are.
    renderFlow()
    await waitForStep('welcome')
    const n = await overEveryWay(['ml-export', 'openweather-key'], way => {
      expectAbsent(icloudFileSentence(r.here), way)
      expectAbsent(icloudKeySentence(r.here), way)
      expect(probe.last, way).toEqual({ files: [], keys: [] })
    })
    expect(n).toBe(arrivals(['ml-export', 'openweather-key']))
  }, WALK)
})
