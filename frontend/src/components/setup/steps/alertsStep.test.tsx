// @vitest-environment jsdom
// The Alerts step (first-run-setup-flow schema.md section 11, FR-40 to FR-43,
// FR-81; QA-31 to QA-34, QA-88). The yes is the Settings switch's action on
// the real actions slot, replaced by a recording set; the native layer is a
// recording `invoke`, so "no notification call without a yes" is a count.
// The closing step's Alerts row is in ClosingStep.test.tsx.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'

const os = vi.hoisted(() => ({ name: 'ios' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const invokeMock = vi.hoisted(() => vi.fn(async () => null))
vi.mock('@tauri-apps/api/core', () => ({ invoke: invokeMock }))

import AlertsStep from './AlertsStep'
import { NeedMark } from '../NeedMark'
import { installAlertsActions, resetAlertsState, setAlertsState, type AlertsActions, type AlertsSnapshot } from '../../../lib/alerts/alertsState'
import { FINE_NETWORK, NOTIFICATIONS_DENIED as SECTION_NOTIFICATIONS_DENIED } from '../../../lib/alerts/alertsCopy'
import { KEY_STATE_LABELS, STATE_LABELS } from '../../../lib/icloud/icloudCopy'
import { isEssential, stepsFor } from '../../../lib/setup/setupSteps'
import {
  ALERTS_CHECKING, ALERTS_LEDE, ALERTS_ON_LEAD, alertsItems, alertsOnAnnounce, FINE_NOT_YET, FINE_WILL_CHECK, NEED_LINES, NEED_NAMES,
  NEEDS_TITLE, TURN_ON_ALERTS,
} from '../../../lib/setup/alertsStepCopy'
import { asLead, CONTINUE, NOT_NOW, OPTIONAL } from '../../../lib/setup/setupFlowCopy'
import type { SetupStatus } from '../../../lib/setup/setupSummary'
import { alertsSnapshot, alertsStateFixture, fileMeta, icsState, setupStatus, stepProps } from '../../../test/setupStepHarness'

const win = window as unknown as Record<string, unknown>
const PLACE = { lat: 40.1, lng: -105.2, name: 'Synthetic Pond' }
const BACKUP = fileMeta('MyEBirdData.csv')

let actions: { [K in keyof AlertsActions]: ReturnType<typeof vi.fn> }
let afterEnable: AlertsSnapshot | null = null
beforeEach(() => {
  win['__TAURI_INTERNALS__'] = {}
  os.name = 'ios'
  resetAlertsState()
  afterEnable = null
  actions = {
    setEnabled: vi.fn(async () => { if (afterEnable) setAlertsState({ loaded: true, snapshot: afterEnable }) }),
    updateSettings: vi.fn(async () => {}),
    chooseMyLocation: vi.fn(async () => {}),
    useMyLocationForFixedPlace: vi.fn(async () => {}),
    clearInbox: vi.fn(async () => {}),
    openRow: vi.fn(),
  }
  installAlertsActions(actions as unknown as AlertsActions)
})
afterEach(() => {
  cleanup()
  installAlertsActions(null)
  resetAlertsState()
  invokeMock.mockClear()
  delete win['__TAURI_INTERNALS__']
})

function alertsStatus(snap: AlertsSnapshot | null, extra: Partial<SetupStatus> = {}): SetupStatus {
  return setupStatus({ alerts: alertsStateFixture(snap), ...extra })
}
function needsRows(): HTMLElement[] {
  return within(screen.getByRole('list', { name: NEEDS_TITLE })).getAllByRole('listitem')
}
function rowFor(name: string): HTMLElement {
  return needsRows().find(r => r.querySelector('.sr-setup-sum-name')?.textContent === name)!
}
function stateText(li: HTMLElement): string {
  return li.querySelector('.sr-setup-sum-state')?.textContent ?? ''
}
function line(l: { lead: string; rest: string }): string {
  return l.lead && l.rest ? `${l.lead} ${l.rest}` : l.lead + l.rest
}
function otherActionCalls(): number {
  return actions.updateSettings.mock.calls.length + actions.chooseMyLocation.mock.calls.length
    + actions.useMyLocationForFixedPlace.mock.calls.length + actions.clearInbox.mock.calls.length + actions.openRow.mock.calls.length
}

describe('presence (QA-31)', () => {
  it('present only in the iPhone and iPad configuration, and marked optional', () => {
    const has = (name: string, tauri: boolean) => {
      if (tauri) win['__TAURI_INTERNALS__'] = {}
      else delete win['__TAURI_INTERNALS__']
      os.name = name
      return stepsFor().some(s => s.id === 'alerts')
    }
    expect(has('ios', true)).toBe(true)
    expect(has('macos', true)).toBe(false)
    expect(has('windows', true)).toBe(false)
    expect(has('android', true)).toBe(false)
    expect(has('ios', false)).toBe(false)
    expect(isEssential('alerts')).toBe(false)
    render(<NeedMark item="alerts" />)
    expect(screen.getByText(OPTIONAL)).toBeTruthy()
  })
})

describe('what the step says (QA-32)', () => {
  it('states each of FR-41\'s points, the "what is sent" sentence being the Alerts section\'s own, naming iOS or iPadOS as the device is', () => {
    for (const [ipad, system] of [[false, 'iOS'], [true, 'iPadOS']] as const) {
      const { unmount } = render(<AlertsStep {...stepProps({ kind: 'ios', ipad, status: alertsStatus(alertsSnapshot()) })} />)
      const text = document.body.textContent ?? ''
      expect(text).toContain(ALERTS_LEDE)
      for (const it of alertsItems(system)) {
        expect(screen.getByText(it.lead)).toBeTruthy()
        expect(screen.getByText(it.text)).toBeTruthy()
      }
      expect(text).toContain(`If ${system} has not asked you before`)
      expect(screen.getByText(FINE_NETWORK)).toBeTruthy()
      expect(screen.getByText(NEEDS_TITLE)).toBeTruthy()
      for (const n of Object.values(NEED_NAMES)) expect(screen.getByText(n)).toBeTruthy()
      unmount()
    }
  })
})

describe('a yes is the Settings switch (QA-33)', () => {
  it('visiting, not now and leaving make zero enable calls and zero native calls', () => {
    const goForward = vi.fn()
    const { unmount } = render(<AlertsStep {...stepProps({ kind: 'ios', status: alertsStatus(alertsSnapshot()), goForward })} />)
    fireEvent.click(screen.getByRole('button', { name: NOT_NOW }))
    unmount()
    expect(goForward).toHaveBeenCalledTimes(1)
    expect(actions.setEnabled).not.toHaveBeenCalled()
    expect(otherActionCalls()).toBe(0)
    expect(invokeMock).not.toHaveBeenCalled()
  })

  it('a yes calls setEnabled(true) once, with no settings change beside it, and while its answer is out the step waits naming the system and no prompt and announces nothing, then announces only the result (amended after QA, D-41, D-43)', async () => {
    for (const ipad of [false, true]) {
      actions.setEnabled.mockClear()
      const after = alertsSnapshot({ enabled: true, fixedPlace: PLACE })
      let answer: () => void = () => {}
      actions.setEnabled.mockImplementationOnce(() => new Promise<void>(resolve => {
        answer = () => { setAlertsState({ loaded: true, snapshot: after }); resolve() }
      }))
      const announce = vi.fn()
      const { unmount } = render(<AlertsStep {...stepProps({ kind: 'ios', ipad, status: alertsStatus(alertsSnapshot()), announce })} />)
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: TURN_ON_ALERTS })) })
      // iOS answers without a prompt once notifications have been answered
      // before, so the waiting words name the system and no prompt.
      const box = document.querySelector('.sr-setup-status')?.textContent ?? ''
      expect(box).toBe(`Waiting for ${ipad ? 'iPadOS' : 'iOS'} to answer. You can keep going; the answer is taken whenever it arrives.`)
      expect(box).not.toMatch(/prompt/i)
      // The waiting state puts nothing in the polite region, so no waiting line
      // can be left there once the answer is in (D-43).
      expect(announce).not.toHaveBeenCalled()
      await act(async () => { answer() })
      expect(actions.setEnabled.mock.calls).toEqual([[true]])
      expect(otherActionCalls()).toBe(0)
      expect(announce.mock.calls).toEqual([[alertsOnAnnounce(false)]])
      unmount()
    }
  })
})

describe('the states (QA-34)', () => {
  it('not loaded: a checking box, no yes, forward works', () => {
    const goForward = vi.fn()
    render(<AlertsStep {...stepProps({ kind: 'ios', status: setupStatus({ alerts: alertsStateFixture(null, false) }), goForward })} />)
    expect(screen.getByText(ALERTS_CHECKING.lead)).toBeTruthy()
    expect(screen.queryByRole('button', { name: TURN_ON_ALERTS })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: CONTINUE }))
    expect(goForward).toHaveBeenCalledTimes(1)
  })

  it('already on: says so and renders no yes', () => {
    render(<AlertsStep {...stepProps({ kind: 'ios', status: alertsStatus(alertsSnapshot({ enabled: true, fixedPlace: PLACE })) })} />)
    expect(screen.getByText(ALERTS_ON_LEAD)).toBeTruthy()
    expect(screen.queryByRole('button', { name: TURN_ON_ALERTS })).toBeNull()
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual([CONTINUE])
  })

  it('notifications refused: the Alerts section\'s refused sentence; with Alerts off the yes is still offered', () => {
    const refused = { permissions: { notifications: 'denied' as const, location: 'not-determined' as const } }
    const r1 = render(<AlertsStep {...stepProps({ kind: 'ios', status: alertsStatus(alertsSnapshot({}, refused)) })} />)
    expect(screen.getByText(SECTION_NOTIFICATIONS_DENIED)).toBeTruthy()
    expect(SECTION_NOTIFICATIONS_DENIED).toMatch(/fill the inbox but no banner/)
    expect(screen.getByRole('button', { name: TURN_ON_ALERTS })).toBeTruthy()
    r1.unmount()
    render(<AlertsStep {...stepProps({ kind: 'ios', status: alertsStatus(alertsSnapshot({ enabled: true }, refused)) })} />)
    expect(screen.getByText(SECTION_NOTIFICATIONS_DENIED)).toBeTruthy()
    expect(screen.getByText(ALERTS_ON_LEAD)).toBeTruthy()
  })
})

describe('what Alerts still needs (QA-88)', () => {
  it('for each combination of a key saved or not and a backup stored or not, names as needed only what is not in place', () => {
    for (const keySaved of [false, true]) {
      for (const backupStored of [false, true]) {
        const s = alertsStatus(alertsSnapshot({ fixedPlace: PLACE }), {
          keys: { ebird: keySaved, openweather: false },
          files: { ebird: backupStored ? BACKUP : null, ml: null },
        })
        const { unmount } = render(<AlertsStep {...stepProps({ kind: 'ios', status: s })} />)
        const label = `key ${keySaved} / backup ${backupStored}`
        expect(stateText(rowFor(NEED_NAMES.key)), label).toBe(line(keySaved ? NEED_LINES.keySaved : NEED_LINES.keyMissing))
        expect(stateText(rowFor(NEED_NAMES.backup)), label).toBe(line(backupStored ? NEED_LINES.backupSaved : NEED_LINES.backupMissing))
        expect(rowFor(NEED_NAMES.key).getAttribute('data-state'), label).toBe(keySaved ? 'yes' : 'no')
        expect(rowFor(NEED_NAMES.backup).getAttribute('data-state'), label).toBe(backupStored ? 'yes' : 'no')
        expect(screen.getByText(keySaved && backupStored ? FINE_WILL_CHECK : FINE_NOT_YET), label).toBeTruthy()
        unmount()
      }
    }
  })

  it('a backup still arriving reads as its sync words and an unreadable status as could not check, neither as missing', () => {
    const syncing = setupStatus({
      alerts: alertsStateFixture(alertsSnapshot({ fixedPlace: PLACE })),
      icloudShown: true,
      ics: icsState({ availability: 'available', syncEnabled: true, slots: { ebird: { state: 'downloading', fromThisDevice: false }, ml: null } }),
    })
    const r1 = render(<AlertsStep {...stepProps({ kind: 'ios', status: syncing })} />)
    expect(stateText(rowFor(NEED_NAMES.backup))).toBe(asLead(STATE_LABELS.downloading))
    expect(rowFor(NEED_NAMES.backup).getAttribute('data-state')).toBe('unsettled')
    r1.unmount()

    render(<AlertsStep {...stepProps({ kind: 'ios', status: alertsStatus(alertsSnapshot({ fixedPlace: PLACE }), { files: null, keys: null }) })} />)
    expect(stateText(rowFor(NEED_NAMES.backup))).toBe(line(NEED_LINES.backupUnknown))
    expect(stateText(rowFor(NEED_NAMES.key))).toBe(line(NEED_LINES.keyUnknown))
    for (const r of needsRows()) expect(stateText(r)).not.toBe(line(NEED_LINES.backupMissing))
  })

  it('a key still arriving reads as its sync words, never as missing or could not check', () => {
    const s = setupStatus({
      alerts: alertsStateFixture(alertsSnapshot({ fixedPlace: PLACE })),
      icloudShown: true,
      ics: icsState({ availability: 'available', syncEnabled: true, keySyncEnabled: true, keySlots: { ebird: { state: 'syncing', fromThisDevice: false }, openweather: null } }),
    })
    render(<AlertsStep {...stepProps({ kind: 'ios', status: s })} />)
    const t = stateText(rowFor(NEED_NAMES.key))
    expect(t).toBe(asLead(KEY_STATE_LABELS.syncing))
    expect(t).not.toBe(line(NEED_LINES.keyMissing))
    expect(t).not.toBe(line(NEED_LINES.keyUnknown))
    expect(rowFor(NEED_NAMES.key).getAttribute('data-state')).toBe('unsettled')
  })

  it('the place reads as chosen or not and the step says either way that it is set in Settings', () => {
    for (const fixedPlace of [PLACE, null]) {
      const { unmount } = render(<AlertsStep {...stepProps({ kind: 'ios', status: alertsStatus(alertsSnapshot({ fixedPlace })) })} />)
      const t = stateText(rowFor(NEED_NAMES.place))
      expect(t).toBe(line(fixedPlace ? NEED_LINES.placeChosen : NEED_LINES.placeNotChosen))
      expect(t).toContain('Settings, under Alerts')
      unmount()
    }
  })

  it('with all three in place, it says Alerts begins checking once on', () => {
    const s = alertsStatus(alertsSnapshot({ fixedPlace: PLACE }), { keys: { ebird: true, openweather: false }, files: { ebird: BACKUP, ml: null } })
    render(<AlertsStep {...stepProps({ kind: 'ios', status: s })} />)
    expect(screen.getByText(FINE_WILL_CHECK)).toBeTruthy()
    for (const r of needsRows()) expect(r.getAttribute('data-state')).toBe('yes')
  })

  it('nothing on the step is disabled for want of a need (FR-75)', () => {
    render(<AlertsStep {...stepProps({ kind: 'ios', status: alertsStatus(alertsSnapshot()) })} />)
    for (const b of screen.getAllByRole('button')) expect(b.hasAttribute('disabled')).toBe(false)
  })
})
