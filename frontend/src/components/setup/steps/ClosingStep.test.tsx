// @vitest-environment jsdom
// The closing step (first-run-setup-flow schema.md section 3, FR-21, FR-74,
// FR-75; QA-10, QA-76, QA-84). Rows are read from the same status every step
// reads; the verdict is compared to verdictText and each row to the ROW
// builder it comes from (delivery), and one content row holds the Settings
// places the step names to the sections Settings really draws.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import ClosingStep from './ClosingStep'
import { formatUploadDate } from '../../../lib/formatDate'
import { STATE_LABELS, CHECK_FAILED_SUFFIX, ICS_HEADER } from '../../../lib/icloud/icloudCopy'
import { ALERTS_HEADER } from '../../../lib/alerts/alertsCopy'
import {
  EXTRAS_TITLE, finishLabel, ITEM_NAMES, NEEDS_TITLE, ROW, SLOT_NAME, systemName, verdictText,
  type VerdictBackup, type VerdictKey,
} from '../../../lib/setup/setupFlowCopy'
import type { SetupItemId, SetupStepId } from '../../../lib/setup/setupSteps'
import type { SetupStatus } from '../../../lib/setup/setupSummary'
import { alertsSnapshot, alertsStateFixture, fileMeta, icsState, setupStatus, stepProps, stepsWith } from '../../../test/setupStepHarness'
import { readSource } from '../../../test/sourceScan'

afterEach(cleanup)

const MAC: SetupStepId[] = ['welcome', 'ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'icloud', 'closing']
const IOS: SetupStepId[] = ['welcome', 'ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'alerts', 'icloud', 'closing']
const WINDOWS: SetupStepId[] = ['welcome', 'ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'closing']
const ANDROID_B: SetupStepId[] = ['welcome', 'ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'closing']

const EBIRD = fileMeta('MyEBirdData.csv', '2026-03-04T15:06:00.000Z')
const ML = fileMeta('ML_2026-03-04_S912345678.csv', '2026-03-05T09:30:00.000Z')

function rowsOf(title: string): HTMLElement[] {
  return within(screen.getByRole('list', { name: title })).getAllByRole('listitem')
}
function rowName(li: HTMLElement): string {
  return li.querySelector('.sr-setup-sum-name')?.textContent ?? ''
}
function rowLine(li: HTMLElement): string {
  return li.querySelector('.sr-setup-sum-state')?.textContent ?? ''
}
function lineText(l: { lead: string; rest: string }): string {
  return l.lead && l.rest ? `${l.lead} ${l.rest}` : l.lead + l.rest
}
function verdictBox(): HTMLElement {
  return document.querySelector('.sr-setup-status') as HTMLElement
}

describe('the rows (QA-10)', () => {
  it('both files, both keys and each permission and opt-in present, the essentials first and in the flow\'s order', () => {
    const cases: [string, SetupStepId[], SetupItemId[]][] = [
      ['Mac', MAC, ['ml-export', 'openweather-key', 'location', 'icloud-sync']],
      ['iPhone', IOS, ['ml-export', 'openweather-key', 'location', 'alerts', 'icloud-sync']],
      ['Windows', WINDOWS, ['ml-export', 'openweather-key', 'location']],
      ['Android under B', ANDROID_B, ['ml-export', 'openweather-key']],
    ]
    for (const [name, ids, extras] of cases) {
      const { unmount } = render(<ClosingStep {...stepProps({ steps: stepsWith(ids), status: setupStatus({ icloudShown: ids.includes('icloud') }) })} />)
      expect(rowsOf(NEEDS_TITLE).map(rowName), name).toEqual([ITEM_NAMES['ebird-backup'], ITEM_NAMES['ebird-key']])
      expect(rowsOf(EXTRAS_TITLE).map(rowName), name).toEqual(extras.map(id => ITEM_NAMES[id]))
      unmount()
    }
  })

  it('a stored file shows its name and date; a missing one says where in Settings, by its row\'s name', () => {
    render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: setupStatus({ files: { ebird: EBIRD, ml: null } }) })} />)
    const [backup] = rowsOf(NEEDS_TITLE)
    expect(rowLine(backup)).toBe(lineText(ROW.fileSaved(EBIRD.filename, formatUploadDate(EBIRD.uploadedAt))))
    const ml = rowsOf(EXTRAS_TITLE)[0]
    expect(rowLine(ml)).toBe(lineText(ROW.fileNone(SLOT_NAME.ml)))
  })

  it('keys read as saved or not, and never show a value', () => {
    const SENTINEL = 'sentinel-key-value-0000'
    render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: setupStatus({ keys: { ebird: true, openweather: false } }) })} />)
    expect(rowLine(rowsOf(NEEDS_TITLE)[1])).toBe(lineText(ROW.keySaved))
    expect(rowLine(rowsOf(EXTRAS_TITLE)[1])).toBe(lineText(ROW.keyNone))
    expect(document.body.innerHTML).not.toContain(SENTINEL)
  })

  it('a backup that could not be read shows as could not check, one still arriving shows its sync words, neither as missing', () => {
    const unknown = setupStatus({ files: null })
    const { unmount } = render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: unknown })} />)
    expect(rowLine(rowsOf(NEEDS_TITLE)[0])).toBe(lineText(ROW.fileUnknown))
    expect(verdictBox().textContent).not.toContain('No file saved')
    unmount()

    const arriving = setupStatus({
      icloudShown: true,
      ics: icsState({ availability: 'available', syncEnabled: true, slots: { ebird: { state: 'downloading', fromThisDevice: false }, ml: null } }),
    })
    render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: arriving })} />)
    const line = rowLine(rowsOf(NEEDS_TITLE)[0])
    expect(line).toBe(lineText(ROW.arriving(STATE_LABELS.downloading, 'Default Files')))
    expect(line).not.toBe(lineText(ROW.fileNone(SLOT_NAME.ebird)))
    expect(rowsOf(NEEDS_TITLE)[0].getAttribute('data-state')).toBe('unsettled')
  })

  it('a check that could not reach iCloud shows its words as not known', () => {
    const s = setupStatus({ icloudShown: true, ics: icsState({ availability: 'available', syncEnabled: true, checkFailed: true }) })
    render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: s })} />)
    expect(rowLine(rowsOf(NEEDS_TITLE)[0])).toBe(lineText(ROW.unknownWithWords(CHECK_FAILED_SUFFIX, 'Default Files')))
  })

  it('an import still running in this run reads as still importing', () => {
    render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: setupStatus({ importing: { ebird: true } }) })} />)
    expect(rowLine(rowsOf(NEEDS_TITLE)[0])).toBe(lineText(ROW.fileImporting))
    expect(verdictBox().textContent).toBe(lineText(verdictText('importing', 'missing')))
  })
})

describe('the location row (QA-84)', () => {
  it('on Windows with no yes in this run it reads as not asked in this run, naming Windows', () => {
    render(<ClosingStep {...stepProps({ steps: stepsWith(WINDOWS), kind: 'windows', here: 'this device' })} />)
    const row = rowsOf(EXTRAS_TITLE).find(r => rowName(r) === ITEM_NAMES.location)!
    expect(rowLine(row)).toBe(lineText(ROW.locationNotAskedRun(systemName('windows', false))))
    expect(rowLine(row)).toContain('Windows')
    expect(row.getAttribute('data-state')).toBe('no')
  })

  it('on the Mac, where the permission reads as not yet asked, it reads as not asked', () => {
    render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: setupStatus({ location: 'ask' }) })} />)
    const row = rowsOf(EXTRAS_TITLE).find(r => rowName(r) === ITEM_NAMES.location)!
    expect(rowLine(row)).toBe(lineText(ROW.locationNotAsked))
  })

  it('an answer still pending reads as still waiting, never off, and names no prompt (amended after QA, D-36)', () => {
    render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: setupStatus({ locationPending: true }) })} />)
    const row = rowsOf(EXTRAS_TITLE).find(r => rowName(r) === ITEM_NAMES.location)!
    expect(rowLine(row)).toBe(lineText(ROW.locationPrompt))
    expect(rowLine(row)).toBe('Still waiting for an answer.')
    expect(row.getAttribute('data-state')).toBe('unsettled')
  })
})

describe('the verdict (QA-10, QA-76)', () => {
  const BACKUPS: { b: VerdictBackup; s: Partial<SetupStatus> }[] = [
    { b: 'in-place', s: { files: { ebird: EBIRD, ml: null } } },
    { b: 'missing', s: {} },
  ]
  const KEYS: { k: VerdictKey; s: Partial<SetupStatus> }[] = [
    { k: 'in-place', s: { keys: { ebird: true, openweather: false } } },
    { k: 'missing', s: {} },
  ]

  it('says first, for each of the four combinations, what verdictText says; the finishing control is operable in all four and finishes once', () => {
    let n = 0
    for (const b of BACKUPS) {
      for (const k of KEYS) {
        n++
        const finish = vi.fn()
        const { unmount } = render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: setupStatus({ ...b.s, ...k.s }), finish })} />)
        const v = verdictText(b.b, k.k)
        expect(verdictBox().textContent, `${b.b}/${k.k}`).toBe(lineText(v))
        const first = document.querySelector('.sr-setup-lede + .sr-setup-status')
        expect(first).toBe(verdictBox())
        const btn = screen.getByRole('button', { name: finishLabel('first-run') })
        expect(btn.hasAttribute('disabled')).toBe(false)
        expect(btn.getAttribute('aria-disabled')).toBeNull()
        fireEvent.click(btn)
        expect(finish).toHaveBeenCalledTimes(1)
        unmount()
      }
    }
    expect(n).toBe(4)
  })

  it('an arriving or unknown essential is never said to be missing', () => {
    const cases: [string, SetupStatus][] = [
      ['backup arriving', setupStatus({ icloudShown: true, ics: icsState({ availability: 'available', syncEnabled: true, slots: { ebird: { state: 'in-icloud-not-downloaded', fromThisDevice: false }, ml: null } }), keys: { ebird: true, openweather: false } })],
      ['backup unknown', setupStatus({ files: null, keys: { ebird: true, openweather: false } })],
      ['key unknown', setupStatus({ files: { ebird: EBIRD, ml: null }, keys: null })],
      ['key arriving', setupStatus({
        files: { ebird: EBIRD, ml: null }, icloudShown: true,
        ics: icsState({ availability: 'available', syncEnabled: true, keySyncEnabled: true, keySlots: { ebird: { state: 'syncing', fromThisDevice: false }, openweather: null } }),
      })],
    ]
    for (const [name, s] of cases) {
      const { unmount } = render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: s })} />)
      expect(verdictBox().textContent, name).not.toMatch(/still needs/)
      expect(verdictBox().textContent, name).not.toBe(lineText(verdictText('in-place', 'in-place')))
      unmount()
    }
  })

  it('a file that lands while the step shows changes the statement with no remount (QA-76)', async () => {
    const onClosingMounted = vi.fn()
    const base = { steps: stepsWith(MAC), onClosingMounted }
    const { rerender } = render(<ClosingStep {...stepProps({ ...base, status: setupStatus({ keys: { ebird: true, openweather: false } }) })} />)
    const listBefore = screen.getByRole('list', { name: NEEDS_TITLE })
    const boxBefore = verdictBox()
    expect(boxBefore.textContent).toBe(lineText(verdictText('missing', 'in-place')))

    rerender(<ClosingStep {...stepProps({ ...base, status: setupStatus({ keys: { ebird: true, openweather: false }, files: { ebird: EBIRD, ml: ML } }) })} />)
    await waitFor(() => expect(verdictBox().textContent).toBe(lineText(verdictText('in-place', 'in-place'))))
    expect(screen.getByRole('list', { name: NEEDS_TITLE })).toBe(listBefore)
    expect(onClosingMounted.mock.calls).toEqual([[true]])
  })

  it('tells the host it is mounted, and unmounted', () => {
    const onClosingMounted = vi.fn()
    const { unmount } = render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), onClosingMounted })} />)
    expect(onClosingMounted.mock.calls).toEqual([[true]])
    unmount()
    expect(onClosingMounted.mock.calls).toEqual([[true], [false]])
  })

  it('a re-run\'s finishing control reads Back to Settings', () => {
    render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), mode: 'rerun' })} />)
    expect(screen.getByRole('button', { name: finishLabel('rerun') })).toBeTruthy()
  })
})

describe('the Alerts and iCloud rows', () => {
  it('Alerts on with notifications refused says so; off and not loaded read as their own', () => {
    const on = alertsStateFixture(alertsSnapshot({ enabled: true }, { permissions: { notifications: 'denied', location: 'not-determined' } }))
    const r1 = render(<ClosingStep {...stepProps({ steps: stepsWith(IOS), kind: 'ios', status: setupStatus({ alerts: on, icloudShown: true }) })} />)
    const row = () => rowsOf(EXTRAS_TITLE).find(r => rowName(r) === ITEM_NAMES.alerts)!
    expect(rowLine(row())).toBe(lineText(ROW.alertsOn(true)))
    r1.unmount()
    const r2 = render(<ClosingStep {...stepProps({ steps: stepsWith(IOS), kind: 'ios', status: setupStatus({ alerts: alertsStateFixture(alertsSnapshot()), icloudShown: true }) })} />)
    expect(rowLine(row())).toBe(lineText(ROW.alertsOff))
    r2.unmount()
    render(<ClosingStep {...stepProps({ steps: stepsWith(IOS), kind: 'ios', status: setupStatus({ alerts: alertsStateFixture(null, false), icloudShown: true }) })} />)
    expect(rowLine(row())).toBe(lineText(ROW.alertsChecking))
  })

  it('iCloud Sync reads on with the key switch\'s state, off, or still checking', () => {
    const row = () => rowsOf(EXTRAS_TITLE).find(r => rowName(r) === ITEM_NAMES['icloud-sync'])!
    const cases: [Partial<Parameters<typeof icsState>[0]>, { lead: string; rest: string }][] = [
      [{ availability: 'available', syncEnabled: true, keySyncEnabled: true }, ROW.icloudOn(true)],
      [{ availability: 'available', syncEnabled: true }, ROW.icloudOn(false)],
      [{ availability: 'available' }, ROW.icloudOff],
      [{ availability: 'not-signed-in' }, ROW.icloudOff],
      [{ availability: 'unknown' }, ROW.icloudChecking],
    ]
    for (const [ics, expected] of cases) {
      const { unmount } = render(<ClosingStep {...stepProps({ steps: stepsWith(MAC), status: setupStatus({ icloudShown: true, ics: icsState(ics) }) })} />)
      expect(rowLine(row()), JSON.stringify(ics)).toBe(lineText(expected))
      unmount()
    }
  })
})

describe('the Settings places the step names (content)', () => {
  it('every "under X" in the step names a section Settings draws by that on-screen name', () => {
    const settings = readSource('components/Settings.tsx')
    const sections = new Set([ICS_HEADER, ALERTS_HEADER])
    for (const name of ['Default Files', 'API Keys']) {
      expect(settings).toContain(`<SectionHeader label="${name}" />`)
      sections.add(name)
    }
    expect(settings).toMatch(/>\s*Default Location\s*</)
    sections.add('Default Location')

    render(<ClosingStep {...stepProps({
      steps: stepsWith(IOS), kind: 'ios',
      status: setupStatus({ alerts: alertsStateFixture(alertsSnapshot()), icloudShown: true, ics: icsState({ availability: 'available' }) }),
    })} />)
    const text = document.body.textContent ?? ''
    const named = [...text.matchAll(/under ([A-Z][A-Za-z]*(?: [A-Z][A-Za-z]*)*)/g)].map(m => m[1])
    expect(named.length).toBeGreaterThan(3)
    for (const n of named) expect(sections, n).toContain(n)
  })
})
