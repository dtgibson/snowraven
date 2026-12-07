// @vitest-environment jsdom
// The iCloud Sync step (first-run-setup-flow schema.md sections 6.4 and 6.6;
// QA-28 to QA-30, QA-81). The step is rendered through a wrapper that reads
// the real iCloud store, as the body does, so "renders from the store, never
// from the enable promise" is measured against the store: a row resolves the
// enable promise before the store changes and asserts nothing reads as on.
// The two enable actions are recording doubles on the actions slot.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import ICloudStep from './ICloudStep'
import ClosingStep from './ClosingStep'
import { ApiKeyStep } from './ApiKeyStep'
import { FileStep } from './FileStep'
import { icloudActions, resetICloudState, setICloudState, useICloudState, type Availability } from '../../../lib/icloud/icloudState'
import {
  AVAILABILITY_NOTES, ENABLE_KEYS_FINE, enableKeysNoteItems, enableNoteItems, ICS_DESCRIPTION, KEY_SWITCH_REASON_FILE_SYNC_OFF,
  STATE_LABELS,
} from '../../../lib/icloud/icloudCopy'
import {
  BEFORE_YOU_TURN_IT_ON, CONTINUE, ICLOUD_ON_LEAD, ICLOUD_TURNING_ON, ICLOUD_UNAVAILABLE_AFTER, ICLOUD_UNAVAILABLE_AFTER_OTHER,
  ICLOUD_UNAVAILABLE_LEAD, icloudChecking, icloudOnAnnounce, ITEM_NAMES, NEEDS_TITLE, NOT_NOW, ROW, SYNC_KEYS_ON_LEAD, SYNC_KEYS_TEXT,
  SYNC_KEYS_TOO, TURN_ON_ICLOUD, TURN_ON_SYNC_KEYS,
} from '../../../lib/setup/setupFlowCopy'
import { keySavedLine } from '../../../lib/setup/apiKeysStepCopy'
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { storage } from '../../../lib/storage'
import type { SetupStatus } from '../../../lib/setup/setupSummary'
import { fileMeta, setupStatus, stepProps, stepsWith } from '../../../test/setupStepHarness'

const SENTINEL_KEY = 'sentinel-key-S9-0000-not-a-real-key'
const EBIRD = fileMeta('MyEBirdData.csv')

let enable: ReturnType<typeof vi.fn>
let enableKeys: ReturnType<typeof vi.fn>
let releaseEnable: () => void
beforeEach(() => {
  resetICloudState()
  enable = vi.fn(() => new Promise<void>(r => { releaseEnable = r }))
  enableKeys = vi.fn(async () => {})
  vi.spyOn(icloudActions, 'enable').mockImplementation(enable as () => Promise<void>)
  vi.spyOn(icloudActions, 'enableKeys').mockImplementation(enableKeys as () => Promise<void>)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  resetICloudState()
})

/** The step as the body renders it: the status's iCloud half is the live store. */
function Live({ base, props, which = 'icloud' }: { base?: Partial<SetupStatus>; props?: Partial<SetupStepProps>; which?: 'icloud' | 'closing' | 'file' | 'key' }) {
  const ics = useICloudState()
  const p = { ...props, status: setupStatus({ icloudShown: true, ...base, ics }) } as Partial<SetupStepProps>
  const all = stepProps(p)
  if (which === 'closing') return <ClosingStep {...all} />
  if (which === 'file') return <FileStep slot="ebird" p={all} />
  if (which === 'key') return <ApiKeyStep slot="ebird" p={all} />
  return <ICloudStep {...all} />
}

const announce = vi.fn()
const MAC_STEPS = stepsWith(['welcome', 'ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'icloud', 'closing'])

describe('before iCloud is known to be available (QA-28)', () => {
  it('while availability is unknown it shows the checking box and no yes', () => {
    render(<Live />)
    const c = icloudChecking('this Mac')
    expect(screen.getByText(c.lead)).toBeTruthy()
    expect(screen.queryByRole('button', { name: TURN_ON_ICLOUD })).toBeNull()
    expect(screen.queryByRole('button', { name: TURN_ON_SYNC_KEYS })).toBeNull()
    expect(screen.getByRole('button', { name: CONTINUE })).toBeTruthy()
  })

  it('each unavailable state shows Settings\' own note, the right closing line, and no yes', () => {
    const states = Object.keys(AVAILABILITY_NOTES) as Exclude<Availability, 'available' | 'unknown'>[]
    expect(states.length).toBe(3)
    for (const a of states) {
      setICloudState({ availability: a })
      const { unmount } = render(<Live />)
      expect(screen.getByText(ICLOUD_UNAVAILABLE_LEAD)).toBeTruthy()
      expect(screen.getByText(AVAILABILITY_NOTES[a])).toBeTruthy()
      expect(screen.getByText(a === 'not-signed-in' ? ICLOUD_UNAVAILABLE_AFTER : ICLOUD_UNAVAILABLE_AFTER_OTHER)).toBeTruthy()
      expect(screen.queryByRole('button', { name: TURN_ON_ICLOUD }), a).toBeNull()
      unmount()
    }
  })
})

describe('available, off (QA-28, QA-29)', () => {
  beforeEach(() => setICloudState({ availability: 'available' }))

  it('shows the description and every lead and text of the enable note', () => {
    render(<Live />)
    expect(screen.getByText(ICS_DESCRIPTION)).toBeTruthy()
    expect(screen.getByText(BEFORE_YOU_TURN_IT_ON)).toBeTruthy()
    for (const it of enableNoteItems('this Mac')) {
      expect(screen.getByText(it.lead)).toBeTruthy()
      expect(screen.getByText(it.text)).toBeTruthy()
    }
  })

  it('Sync API keys is inoperable, with its reason, until iCloud Sync is on', () => {
    render(<Live />)
    expect(screen.getByText(SYNC_KEYS_TEXT)).toBeTruthy()
    const keys = screen.getByRole('button', { name: TURN_ON_SYNC_KEYS })
    expect(keys.getAttribute('aria-disabled')).toBe('true')
    const reason = document.getElementById(keys.getAttribute('aria-describedby')!)
    expect(reason?.textContent).toBe(KEY_SWITCH_REASON_FILE_SYNC_OFF)
    fireEvent.click(keys)
    expect(enableKeys).not.toHaveBeenCalled()
  })

  it('one enable call per yes, no dialog, and a waiting state with no second yes while it runs', async () => {
    render(<Live props={{ announce }} />)
    fireEvent.click(screen.getByRole('button', { name: TURN_ON_ICLOUD }))
    expect(enable).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByText(ICLOUD_TURNING_ON.lead)).toBeTruthy()
    expect(screen.queryByRole('button', { name: TURN_ON_ICLOUD })).toBeNull()
    await act(async () => { releaseEnable() })
    expect(enable).toHaveBeenCalledTimes(1)
  })

  it('renders from the store, not from the enable promise: a resolved promise with the store unchanged shows nothing as on', async () => {
    render(<Live props={{ announce }} />)
    fireEvent.click(screen.getByRole('button', { name: TURN_ON_ICLOUD }))
    await act(async () => { releaseEnable() })
    expect(screen.queryByText(ICLOUD_ON_LEAD)).toBeNull()
    expect(screen.getByRole('button', { name: TURN_ON_ICLOUD })).toBeTruthy()
    expect(announce).not.toHaveBeenCalled()

    act(() => setICloudState({ syncEnabled: true }))
    await waitFor(() => expect(screen.getByText(ICLOUD_ON_LEAD)).toBeTruthy())
  })

  it('a yes whose store turns on before the promise settles is announced once it settles', async () => {
    const a = vi.fn()
    render(<Live props={{ announce: a }} />)
    fireEvent.click(screen.getByRole('button', { name: TURN_ON_ICLOUD }))
    act(() => setICloudState({ syncEnabled: true }))
    await act(async () => { releaseEnable() })
    expect(a).toHaveBeenCalledWith(icloudOnAnnounce(false))
  })

  it('not now moves forward and calls nothing', () => {
    const goForward = vi.fn()
    render(<Live props={{ goForward }} />)
    fireEvent.click(screen.getByRole('button', { name: NOT_NOW }))
    expect(goForward).toHaveBeenCalledTimes(1)
    expect(enable).not.toHaveBeenCalled()
    expect(enableKeys).not.toHaveBeenCalled()
  })
})

describe('on, with the Sync API keys offer (QA-29, QA-30)', () => {
  beforeEach(() => setICloudState({ availability: 'available', syncEnabled: true }))

  it('shows the keys note\'s every lead and text and its closing line, with an operable yes', () => {
    render(<Live />)
    expect(screen.getByText(ICLOUD_ON_LEAD)).toBeTruthy()
    expect(screen.getByText(SYNC_KEYS_TOO)).toBeTruthy()
    expect(screen.getByText(SYNC_KEYS_TEXT)).toBeTruthy()
    for (const it of enableKeysNoteItems('this Mac')) {
      expect(screen.getByText(it.lead)).toBeTruthy()
      expect(screen.getByText(it.text)).toBeTruthy()
    }
    expect(screen.getByText(ENABLE_KEYS_FINE)).toBeTruthy()
    const yes = screen.getByRole('button', { name: TURN_ON_SYNC_KEYS })
    expect(yes.getAttribute('aria-disabled')).toBeNull()
    expect(screen.queryByRole('button', { name: TURN_ON_ICLOUD })).toBeNull()
  })

  it('one enableKeys call per yes, no dialog', async () => {
    render(<Live props={{ announce }} />)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: TURN_ON_SYNC_KEYS })) })
    expect(enableKeys).toHaveBeenCalledTimes(1)
    expect(enable).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('with Sync API keys on, both boxes show and no yes is left', () => {
    setICloudState({ keySyncEnabled: true })
    render(<Live />)
    expect(screen.getByText(ICLOUD_ON_LEAD)).toBeTruthy()
    expect(screen.getByText(SYNC_KEYS_ON_LEAD)).toBeTruthy()
    expect(screen.queryByRole('button', { name: TURN_ON_SYNC_KEYS })).toBeNull()
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual([CONTINUE])
  })
})

describe('arrivals (QA-81)', () => {
  it('after the yes, a file entering the store reads as in place on the closing step with no remount, and as arriving before', async () => {
    setICloudState({ availability: 'available', syncEnabled: true, checking: true, slots: { ebird: { state: 'downloading', fromThisDevice: false }, ml: null } })
    const files = { ebird: null as ReturnType<typeof fileMeta> | null, ml: null }
    const { rerender } = render(<Live which="closing" base={{ files }} props={{ steps: MAC_STEPS }} />)
    const list = screen.getByRole('list', { name: NEEDS_TITLE })
    const backupRow = () => list.querySelector('li')!
    expect(backupRow().textContent).toContain(STATE_LABELS.downloading)
    expect(backupRow().textContent).not.toContain(ROW.fileNone('eBird Backup').lead)

    act(() => setICloudState({ checking: false, slots: { ebird: { state: 'up-to-date', fromThisDevice: false, origin: { label: 'Studio', platform: 'mac' } }, ml: null } }))
    rerender(<Live which="closing" base={{ files: { ebird: EBIRD, ml: null } }} props={{ steps: MAC_STEPS }} />)
    await waitFor(() => expect(backupRow().getAttribute('data-state')).toBe('yes'))
    expect(screen.getByRole('list', { name: NEEDS_TITLE })).toBe(list)
  })

  it('while the file is on its way, its file step shows the sync words and no empty slot', () => {
    setICloudState({ availability: 'available', syncEnabled: true, slots: { ebird: { state: 'in-icloud-not-downloaded', fromThisDevice: false }, ml: null } })
    render(<Live which="file" />)
    expect(screen.getByText(STATE_LABELS['in-icloud-not-downloaded'])).toBeTruthy()
    expect(screen.queryByText('No file saved')).toBeNull()
  })

  it('after a yes to Sync API keys, an arriving key reads as saved on the closing step and the key step, and no value appears anywhere', async () => {
    // The seam would hand back the sentinel to anything that asked; nothing in the steps may ask.
    const getApiKey = vi.spyOn(storage, 'getApiKey').mockResolvedValue(SENTINEL_KEY)
    const getEntries = vi.spyOn(storage, 'getApiKeyEntries')
    setICloudState({ availability: 'available', syncEnabled: true, keySyncEnabled: true, keySlots: { ebird: { state: 'syncing', fromThisDevice: false }, openweather: null } })
    const r1 = render(<Live which="closing" base={{ keys: { ebird: false, openweather: false } }} props={{ steps: MAC_STEPS }} />)
    const keyRow = () => screen.getByRole('list', { name: NEEDS_TITLE }).querySelectorAll('li')[1]
    expect(keyRow().getAttribute('data-state')).toBe('unsettled')
    r1.rerender(<Live which="closing" base={{ keys: { ebird: true, openweather: false } }} props={{ steps: MAC_STEPS }} />)
    await waitFor(() => expect(keyRow().getAttribute('data-state')).toBe('yes'))
    expect(keyRow().textContent).toContain(ITEM_NAMES['ebird-key'])
    r1.unmount()

    render(<Live which="key" base={{ keys: { ebird: true, openweather: false } }} />)
    expect(screen.getByText(keySavedLine('this Mac'))).toBeTruthy()
    const html = document.body.innerHTML
    expect(html).not.toContain(SENTINEL_KEY)
    for (const input of Array.from(document.querySelectorAll('input'))) expect(input.value).toBe('')
    expect(getApiKey).not.toHaveBeenCalled()
    expect(getEntries).not.toHaveBeenCalled()
  })

  it('no arrival changes which step is showing: the step calls no navigation when the store changes', () => {
    setICloudState({ availability: 'available' })
    const goForward = vi.fn()
    const goBack = vi.fn()
    const goToICloud = vi.fn()
    render(<Live props={{ goForward, goBack, goToICloud }} />)
    act(() => setICloudState({ syncEnabled: true, keySyncEnabled: true, slots: { ebird: { state: 'up-to-date', fromThisDevice: false }, ml: null } }))
    expect(goForward).not.toHaveBeenCalled()
    expect(goBack).not.toHaveBeenCalled()
    expect(goToICloud).not.toHaveBeenCalled()
  })
})
