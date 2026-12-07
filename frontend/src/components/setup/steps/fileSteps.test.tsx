// @vitest-environment jsdom
// The two file steps (first-run-setup-flow schema.md sections 3, 5 and 7;
// QA-36 to QA-43, QA-75, QA-80). The step components are rendered directly
// with a status built per configuration; whether iCloud Sync is shown comes
// from showICloudSync() under the mocked platform, as the body reads it once.
// The shared import path is a recording double (its own order contract is
// dataFileImport.test.ts), and the native layer is a recording `invoke`, so
// "the step reads nothing in the iCloud container" is a count of its calls.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

const os = vi.hoisted(() => ({ name: 'macos' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const invokeMock = vi.hoisted(() => vi.fn(async () => null))
vi.mock('@tauri-apps/api/core', () => ({ invoke: invokeMock }))
const mechanism = vi.hoisted(() => ({ value: 'input' as 'input' | 'dialog' }))
vi.mock('../../../lib/importMechanism', async orig => ({
  ...(await orig<typeof import('../../../lib/importMechanism')>()),
  activeImportMechanism: () => mechanism.value,
}))
const imp = vi.hoisted(() => ({ picked: vi.fn(async () => ({ kind: 'saved' })), native: vi.fn(async () => ({ kind: 'saved' })) }))
vi.mock('../../../lib/dataFileImport', async orig => ({
  ...(await orig<typeof import('../../../lib/dataFileImport')>()),
  importPickedFile: imp.picked,
  importViaNativePicker: imp.native,
}))

import { FileStep } from './FileStep'
import EbirdBackupStep from './EbirdBackupStep'
import MlExportStep from './MlExportStep'
import { NeedMark } from '../NeedMark'
import { showICloudSync, type SetupPlatformKind } from '../../../lib/platformGates'
import { resetICloudState, setICloudState, useICloudState, type Availability, type ICloudState } from '../../../lib/icloud/icloudState'
import { STATE_LABELS } from '../../../lib/icloud/icloudCopy'
import { formatUploadDate } from '../../../lib/formatDate'
import { fileRowButtonLabel } from '../../../lib/fileRowCopy'
import { csvInputAccept } from '../../../lib/uploadGuard'
import { isEssential, SETUP_STEPS, stepMarkItem, type SetupStepProps } from '../../../lib/setup/setupSteps'
import { fileLineShown, type SetupStatus } from '../../../lib/setup/setupSummary'
import {
  cannotCheckFile, CONTINUE, FILE_SAVED_LEAD, GO_TO_ICLOUD, importingText, NEEDED, NO_FILE_SAVED, NOT_NOW, OPTIONAL,
  savedOnDate, saveWhereLine, WAYOUT_LEAD, wayoutFileText,
} from '../../../lib/setup/setupFlowCopy'
import { EBIRD_BACKUP_OBTAIN_LINES, EBIRD_BACKUP_STEPS, ML_EXPORT_OBTAIN_LINES, ML_EXPORT_STEPS } from '../../setupCopy'
import { fileMeta, icsState, setupStatus, stepProps } from '../../../test/setupStepHarness'

const win = window as unknown as Record<string, unknown>
const EBIRD = fileMeta('MyEBirdData.csv', '2026-03-04T15:06:00.000Z')
const ML = fileMeta('ML_2026-03-04_S912345678.csv', '2026-03-05T09:30:00.000Z')

type Config = { name: string; kind: SetupPlatformKind; os?: string; mobile: boolean }
const CONFIGS: Config[] = [
  { name: 'Mac', kind: 'mac', os: 'macos', mobile: false },
  { name: 'iPhone', kind: 'ios', os: 'ios', mobile: true },
  { name: 'Windows', kind: 'windows', os: 'windows', mobile: false },
  { name: 'Android', kind: 'android', os: 'android', mobile: true },
  { name: 'web', kind: 'web', mobile: false },
]
function configure(c: Config): boolean {
  if (c.kind === 'web') delete win['__TAURI_INTERNALS__']
  else win['__TAURI_INTERNALS__'] = {}
  os.name = c.os ?? 'macos'
  return showICloudSync()
}

beforeEach(() => {
  resetICloudState()
  mechanism.value = 'input'
})
afterEach(() => {
  cleanup()
  delete win['__TAURI_INTERNALS__']
  invokeMock.mockClear()
  imp.picked.mockClear()
  imp.native.mockClear()
  resetICloudState()
})

/** The step as the body renders it, its iCloud half the live store. */
function Live({ slot, base, props }: { slot: 'ebird' | 'ml'; base?: Partial<SetupStatus>; props?: Partial<SetupStepProps> }) {
  const ics = useICloudState()
  return <FileStep slot={slot} p={stepProps({ ...props, status: setupStatus({ ...base, ics }) })} />
}
function line(): HTMLElement | null {
  return document.querySelector('.sr-setup-wayout')
}

describe('the iCloud line (QA-80)', () => {
  it.each(CONFIGS)('in the $name configuration, with iCloud available and sync off, it shows exactly where iCloud Sync is shown', c => {
    const shown = configure(c)
    setICloudState({ availability: 'available' })
    for (const slot of ['ebird', 'ml'] as const) {
      const { unmount } = render(<Live slot={slot} base={{ icloudShown: shown }} props={{ kind: c.kind, mobile: c.mobile }} />)
      expect(!!line(), `${c.name}/${slot}`).toBe(c.kind === 'mac' || c.kind === 'ios')
      unmount()
    }
  })

  it('the line itself holds no control and no link; the detour\'s action beside it is the only control in its block', () => {
    configure(CONFIGS[0])
    setICloudState({ availability: 'available' })
    render(<Live slot="ebird" base={{ icloudShown: true }} />)
    const block = line()!
    const p = block.querySelector('p')!
    expect(p.textContent).toBe(`${WAYOUT_LEAD} ${wayoutFileText(true)}`)
    expect(p.querySelectorAll('button, a, input').length).toBe(0)
    const controls = block.querySelectorAll('button, a')
    expect(Array.from(controls).map(c => c.textContent)).toEqual([GO_TO_ICLOUD])
  })

  it('absent in each unavailable state and while availability is unknown', () => {
    configure(CONFIGS[0])
    const states: Availability[] = ['unknown', 'not-signed-in', 'drive-off-or-unauthorized', 'build-cannot-use-icloud']
    for (const a of states) {
      setICloudState({ availability: a })
      const { unmount } = render(<Live slot="ebird" base={{ icloudShown: true }} />)
      expect(line(), a).toBeNull()
      unmount()
    }
  })

  it('appears with no remount when availability moves from unknown to available', () => {
    configure(CONFIGS[0])
    render(<Live slot="ebird" base={{ icloudShown: true }} />)
    const lede = document.querySelector('.sr-setup-lede')
    expect(line()).toBeNull()
    act(() => setICloudState({ availability: 'available' }))
    expect(line()).not.toBeNull()
    expect(document.querySelector('.sr-setup-lede')).toBe(lede)
  })

  it('rendering the step makes no native call at all: no icloud_read_record, no icloud_read_keys', () => {
    for (const c of CONFIGS) {
      const shown = configure(c)
      setICloudState({ availability: 'available' })
      for (const slot of ['ebird', 'ml'] as const) {
        const { unmount } = render(<Live slot={slot} base={{ icloudShown: shown }} props={{ kind: c.kind }} />)
        unmount()
      }
    }
    const names = invokeMock.mock.calls.map(call => (call as unknown[])[0])
    expect(names).not.toContain('icloud_read_record')
    expect(names).not.toContain('icloud_read_keys')
    expect(invokeMock).not.toHaveBeenCalled()
  })

  it('with sync on the line is absent and the slot\'s reading shows', () => {
    configure(CONFIGS[0])
    setICloudState({ availability: 'available', syncEnabled: true, slots: { ebird: { state: 'downloading', fromThisDevice: false }, ml: null } })
    render(<Live slot="ebird" base={{ icloudShown: true }} />)
    expect(line()).toBeNull()
    expect(screen.getByText(STATE_LABELS.downloading)).toBeTruthy()
    expect(screen.queryByText(NO_FILE_SAVED)).toBeNull()
  })

  it('with the line showing and nothing imported, the passing control moves on', () => {
    configure(CONFIGS[0])
    setICloudState({ availability: 'available' })
    const goForward = vi.fn()
    render(<Live slot="ebird" base={{ icloudShown: true }} props={{ goForward }} />)
    expect(line()).not.toBeNull()
    const pass = screen.getByRole('button', { name: NOT_NOW })
    expect(pass.hasAttribute('disabled')).toBe(false)
    fireEvent.click(pass)
    expect(goForward).toHaveBeenCalledTimes(1)
    expect(imp.picked).not.toHaveBeenCalled()
  })

  it('the line drops "later in setup" when the iCloud Sync step will be passed over', () => {
    configure(CONFIGS[0])
    setICloudState({ availability: 'available' })
    render(<Live slot="ebird" base={{ icloudShown: true }} props={{ labels: { returnTo: null, passOver: true, icloudIndex: 6, nextIndex: 2, nextPassesOver: false, laterInSetup: false } }} />)
    expect(line()!.querySelector('p')!.textContent).toBe(`${WAYOUT_LEAD} ${wayoutFileText(false)}`)
  })
})

describe('hidden once the file is here (QA-80, sign-off)', () => {
  const avail: Partial<ICloudState> = { availability: 'available' }
  const ways: [string, Partial<SetupStatus>][] = [
    ['in place before the run', { files: { ebird: EBIRD, ml: null } }],
    ['imported in this run', { files: { ebird: EBIRD, ml: null } }],
    ['arrived', { files: { ebird: { ...EBIRD, origin: { deviceId: 'dev-S9', label: 'Studio', platform: 'mac' } } as typeof EBIRD, ml: null } }],
  ]

  it.each(ways)('with the eBird backup %s, its step renders neither the line nor the action, and the other file step renders both', (_name, base) => {
    configure(CONFIGS[0])
    setICloudState(avail)
    const s = setupStatus({ ...base, icloudShown: true, ics: icsState(avail) })
    expect(fileLineShown('ebird', s)).toBe(false)
    const r1 = render(<Live slot="ebird" base={{ ...base, icloudShown: true }} />)
    expect(line()).toBeNull()
    expect(screen.queryByRole('button', { name: GO_TO_ICLOUD })).toBeNull()
    r1.unmount()
    render(<Live slot="ml" base={{ ...base, icloudShown: true }} />)
    expect(line()).not.toBeNull()
    expect(screen.getByRole('button', { name: GO_TO_ICLOUD })).toBeTruthy()
  })

  it('with the file status unreadable, the line still shows', () => {
    configure(CONFIGS[0])
    setICloudState(avail)
    render(<Live slot="ebird" base={{ files: null, icloudShown: true }} />)
    expect(line()).not.toBeNull()
    expect(screen.getByText(cannotCheckFile('this Mac'))).toBeTruthy()
  })

  it('the detour\'s action moves to iCloud Sync and calls nothing else', () => {
    configure(CONFIGS[0])
    setICloudState(avail)
    const goToICloud = vi.fn()
    render(<Live slot="ebird" base={{ icloudShown: true }} props={{ goToICloud }} />)
    fireEvent.click(screen.getByRole('button', { name: GO_TO_ICLOUD }))
    expect(goToICloud).toHaveBeenCalledTimes(1)
    expect(imp.picked).not.toHaveBeenCalled()
    expect(invokeMock).not.toHaveBeenCalled()
  })
})

describe('the marks (QA-75)', () => {
  it('the eBird backup step is marked needed and the Macaulay Library step optional', () => {
    const backup = SETUP_STEPS.find(s => s.id === 'ebird-backup')!
    const ml = SETUP_STEPS.find(s => s.id === 'ml-export')!
    expect(isEssential(stepMarkItem(backup)!)).toBe(true)
    expect(isEssential(stepMarkItem(ml)!)).toBe(false)
    render(<><NeedMark item={stepMarkItem(backup)!} /><NeedMark item={stepMarkItem(ml)!} /></>)
    expect(Array.from(document.querySelectorAll('.sr-setup-tag')).map(e => e.textContent)).toEqual([NEEDED, OPTIONAL])
  })
})

describe('the obtaining steps (QA-36, QA-37)', () => {
  function textOf(nodes: React.ReactNode[]): string[] {
    return nodes.map(n => {
      const { container, unmount } = render(<div>{n}</div>)
      const t = container.textContent ?? ''
      unmount()
      return t
    })
  }

  it.each([
    ['ebird', EBIRD_BACKUP_STEPS, EBIRD_BACKUP_OBTAIN_LINES],
    ['ml', ML_EXPORT_STEPS, ML_EXPORT_OBTAIN_LINES],
  ] as const)('the %s step renders the panel\'s obtaining lines and none after them', (slot, all, n) => {
    const expected = textOf(all.slice(0, n))
    const after = textOf(all.slice(n))
    for (const c of CONFIGS) {
      const where = saveWhereLine(c.kind)
      const { unmount } = render(<FileStep slot={slot} p={stepProps({ kind: c.kind })} />)
      const items = Array.from(document.querySelectorAll('ol.sr-setup-how li .sr-setup-min0')).map(li => li.textContent)
      expect(items, c.name).toEqual(where ? [...expected, where] : expected)
      const body = document.body.textContent ?? ''
      for (const a of after) expect(body, c.name).not.toContain(a)
      unmount()
    }
  })

  it('the lines left out are the ones that send the reader to Settings or speak of this tab', () => {
    const after = textOf([...EBIRD_BACKUP_STEPS.slice(EBIRD_BACKUP_OBTAIN_LINES), ...ML_EXPORT_STEPS.slice(ML_EXPORT_OBTAIN_LINES)])
    for (const a of after) expect(a).toMatch(/Settings|This tab/)
    const kept = textOf([...EBIRD_BACKUP_STEPS.slice(0, EBIRD_BACKUP_OBTAIN_LINES), ...ML_EXPORT_STEPS.slice(0, ML_EXPORT_OBTAIN_LINES)])
    for (const k of kept) expect(k).not.toMatch(/Settings|This tab/)
  })
})

describe('the file row (QA-38 to QA-42)', () => {
  it('a stored file shows its name and date, offers the replace and no Clear, and forward reads Continue', () => {
    render(<EbirdBackupStep {...stepProps({ status: setupStatus({ files: { ebird: EBIRD, ml: null } }) })} />)
    expect(document.querySelector('.sr-setup-file-line b')?.textContent).toBe(EBIRD.filename)
    expect(document.querySelector('.sr-setup-file-line')?.textContent).toBe(`${EBIRD.filename} ${savedOnDate(formatUploadDate(EBIRD.uploadedAt))}`)
    expect(screen.getByRole('button', { name: fileRowButtonLabel(false, true, false) })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /clear/i })).toBeNull()
    expect(screen.getByRole('button', { name: CONTINUE })).toBeTruthy()
  })

  it('an unreadable file status says it could not check, offers the import, and is never "no file saved"', () => {
    render(<MlExportStep {...stepProps({ status: setupStatus({ files: null }) })} />)
    expect(screen.getByText(cannotCheckFile('this Mac'))).toBeTruthy()
    expect(screen.queryByText(NO_FILE_SAVED)).toBeNull()
    expect(screen.getByRole('button', { name: fileRowButtonLabel(false, false, false) })).toBeTruthy()
  })

  it('with no file, the import control opens the picker and the import goes through the shared path with the file\'s name', async () => {
    const importFile = vi.fn()
    render(<FileStep slot="ebird" p={stepProps({ importFile })} />)
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    expect(input.getAttribute('accept')).toBe(csvInputAccept(false))
    const click = vi.spyOn(input, 'click')
    fireEvent.click(screen.getByRole('button', { name: fileRowButtonLabel(false, false, false) }))
    expect(click).toHaveBeenCalledTimes(1)
    const file = new File(['a,b\n'], 'MyEBirdData.csv', { type: 'text/csv' })
    fireEvent.change(input, { target: { files: [file] } })
    expect(importFile).toHaveBeenCalledTimes(1)
    const [slot, start, name] = importFile.mock.calls[0]
    expect([slot, name]).toEqual(['ebird', 'MyEBirdData.csv'])
    await start()
    expect(imp.picked).toHaveBeenCalledWith('ebird', file)
    expect(imp.native).not.toHaveBeenCalled()
  })

  it('a cancelled picker starts no import and shows no message (QA-41, the step\'s half)', () => {
    const importFile = vi.fn()
    render(<FileStep slot="ml" p={stepProps({ importFile })} />)
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const before = document.body.textContent
    fireEvent.change(input, { target: { files: [] } })
    expect(importFile).not.toHaveBeenCalled()
    expect(imp.picked).not.toHaveBeenCalled()
    expect(document.body.textContent).toBe(before)
  })

  it('where the platform\'s mechanism is the native picker, the import starts with no file name', async () => {
    mechanism.value = 'dialog'
    const importFile = vi.fn()
    render(<FileStep slot="ml" p={stepProps({ importFile, kind: 'ios', mobile: true })} />)
    fireEvent.click(screen.getByRole('button', { name: fileRowButtonLabel(false, false, true) }))
    const [slot, start, name] = importFile.mock.calls[0]
    expect([slot, name]).toEqual(['ml', null])
    await start()
    expect(imp.native).toHaveBeenCalledWith('ml')
  })

  it('Android\'s input takes Android\'s accept list', () => {
    render(<FileStep slot="ebird" p={stepProps({ kind: 'android', mobile: true })} />)
    expect(document.querySelector('input[type="file"]')?.getAttribute('accept')).toBe(csvInputAccept(true))
  })

  it('while the import runs, the import control is busy and disabled, the step says it can be left, and forward reads Continue', () => {
    const importFile = vi.fn()
    render(<FileStep slot="ebird" p={stepProps({ importFile, imports: { ebird: { kind: 'running', filename: 'MyEBirdData.csv' } } })} />)
    const busy = screen.getByRole('button', { name: fileRowButtonLabel(true, false, false) })
    expect(busy.hasAttribute('disabled')).toBe(true)
    expect(busy.getAttribute('aria-busy')).toBe('true')
    expect(screen.getByText(importingText(false, 'MyEBirdData.csv'))).toBeTruthy()
    const forward = screen.getByRole('button', { name: CONTINUE })
    expect(forward.hasAttribute('disabled')).toBe(false)
    fireEvent.click(busy)
    expect(importFile).not.toHaveBeenCalled()
  })

  it('a refused import shows its line; a saved one says so', () => {
    const r1 = render(<FileStep slot="ebird" p={stepProps({ imports: { ebird: { kind: 'refused', line: 'That file is not an eBird backup.' } } })} />)
    expect(screen.getByText('That file is not an eBird backup.')).toBeTruthy()
    r1.unmount()
    render(<FileStep slot="ml" p={stepProps({ status: setupStatus({ files: { ebird: null, ml: ML } }), imports: { ml: { kind: 'saved' } } })} />)
    expect(screen.getByText(FILE_SAVED_LEAD.ml)).toBeTruthy()
  })

  // The round trip between the import saying "saved" and the files-epoch
  // re-read: the step is already "a file is saved" (design-spec section 3).
  // Found by verify-setup-flow.mjs at SR_VERIFY_SLOW_MS=300, where the row read
  // Continue, then Not now beside the green box, then Continue again.
  it('a saved import offers Continue alone at once, before the status re-read lands, and no "No file saved" pill', () => {
    for (const slot of ['ebird', 'ml'] as const) {
      const goForward = vi.fn()
      const r = render(<FileStep slot={slot} p={stepProps({ goForward, status: setupStatus({ files: { ebird: null, ml: null } }), imports: { [slot]: { kind: 'saved' } } })} />)
      expect(screen.getByText(FILE_SAVED_LEAD[slot])).toBeTruthy()
      const actions = [...document.querySelectorAll('.sr-setup-actions button')].map(b => b.textContent?.trim())
      expect(actions, slot).toEqual([CONTINUE])
      expect(screen.queryByRole('button', { name: NOT_NOW })).toBeNull()
      expect(screen.queryByText(NO_FILE_SAVED)).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: CONTINUE }))
      expect(goForward).toHaveBeenCalledTimes(1)
      // The re-read landing changes nothing in the action row.
      r.rerender(<FileStep slot={slot} p={stepProps({ goForward, status: setupStatus({ files: { ebird: slot === 'ebird' ? EBIRD : null, ml: slot === 'ml' ? ML : null } }), imports: { [slot]: { kind: 'saved' } } })} />)
      expect([...document.querySelectorAll('.sr-setup-actions button')].map(b => b.textContent?.trim()), slot).toEqual([CONTINUE])
      r.unmount()
    }
    // The control: nothing saved in this run and no file still offers the import and Not now.
    render(<FileStep slot="ebird" p={stepProps({ status: setupStatus({ files: { ebird: null, ml: null } }) })} />)
    expect(screen.getByRole('button', { name: NOT_NOW })).toBeTruthy()
    expect(screen.getByText(NO_FILE_SAVED)).toBeTruthy()
  })

  it('no control on the step is disabled for want of an essential (FR-75)', () => {
    for (const files of [{ ebird: null, ml: null }, { ebird: EBIRD, ml: ML }]) {
      for (const keys of [{ ebird: false, openweather: false }, { ebird: true, openweather: true }]) {
        for (const slot of ['ebird', 'ml'] as const) {
          const { unmount } = render(<FileStep slot={slot} p={stepProps({ status: setupStatus({ files, keys }) })} />)
          for (const b of screen.getAllByRole('button')) expect(b.hasAttribute('disabled'), b.textContent ?? '').toBe(false)
          unmount()
        }
      }
    }
  })
})
