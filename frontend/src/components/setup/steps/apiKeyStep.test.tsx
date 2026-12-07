// @vitest-environment jsdom
// The two API key steps (first-run-setup-flow schema.md section 12; QA-45 to
// QA-48, QA-78, QA-83, QA-90). One component renders both slots, so each row
// runs over both. The save is the body's `saveKey` prop, a recording double
// here (its own order contract is apiKeySave.test.ts); the storage seam is
// spied with a sentinel so "the key is never shown" is measured against a
// seam that would hand the value to anything that asked.
//
// Content vs delivery: the forward table's literal rows are written once in
// "the forward table (content)"; every other row compares to keyForward.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ApiKeyStep } from './ApiKeyStep'
import EbirdKeyStep from './EbirdKeyStep'
import OpenWeatherKeyStep from './OpenWeatherKeyStep'
import { NeedMark } from '../NeedMark'
import { storage, type KeySlot } from '../../../lib/storage'
import { KEY_NOT_SAVED_MESSAGE, type ApiKeySaveResult } from '../../../lib/apiKeySave'
import { CHECK_FAILED_SUFFIX, KEY_STATE_LABELS } from '../../../lib/icloud/icloudCopy'
import {
  fieldLabel, fieldPlaceholder, keyForward, keySavedLine, keyWhy, LIMIT_LEAD, openWeatherLimitSentence,
} from '../../../lib/setup/apiKeysStepCopy'
import { isEssential, SETUP_STEPS, stepMarkItem, type SetupStepProps } from '../../../lib/setup/setupSteps'
import { detourActionShown, keyLineShown, type SetupStatus } from '../../../lib/setup/setupSummary'
import { cannotCheckKey, GO_TO_ICLOUD, NEEDED, OPTIONAL, TURN_ON_SYNC_KEYS, WAYOUT_LEAD, wayoutKeyText } from '../../../lib/setup/setupFlowCopy'
import { icsState, setupStatus, stepProps } from '../../../test/setupStepHarness'
import { readSource, stripComments } from '../../../test/sourceScan'
import type { ICloudState } from '../../../lib/icloud/icloudState'

const SLOTS: KeySlot[] = ['ebird', 'openweather']
const SENTINEL = 'sentinel-key-S9-7777-not-a-real-key'
const ITEM = { ebird: 'ebird-key', openweather: 'openweather-key' } as const

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function keys(slot: KeySlot, saved: boolean): SetupStatus['keys'] {
  return { ebird: slot === 'ebird' && saved, openweather: slot === 'openweather' && saved }
}
function input(): HTMLInputElement {
  return document.querySelector('input.sr-setup-input') as HTMLInputElement
}
function forwardButton(): HTMLButtonElement {
  return document.querySelector('.sr-setup-btn') as HTMLButtonElement
}
function type(text: string) {
  fireEvent.change(input(), { target: { value: text } })
}
function deferred<T>() {
  let resolve!: (v: T) => void
  const promise = new Promise<T>(r => { resolve = r })
  return { promise, resolve }
}
/** Every text node, attribute value and input value in the document. */
function everythingRendered(): string[] {
  const out: string[] = [document.body.textContent ?? '']
  for (const el of Array.from(document.body.querySelectorAll('*'))) {
    for (const a of Array.from(el.attributes)) out.push(a.value)
    if (el instanceof HTMLInputElement) out.push(el.value)
  }
  return out
}

describe('the forward table (content)', () => {
  it('saved x field gives the schema\'s label and register, whitespace counting as empty', () => {
    const rows: [boolean, string, string, boolean][] = [
      [false, '', 'Not now', false],
      [false, '   ', 'Not now', false],
      [false, 'abc', 'Save and continue', true],
      [true, 'abc', 'Save and continue', true],
      [true, '', 'Continue', true],
      [true, ' \t ', 'Continue', true],
    ]
    for (const [saved, typed, label, primary] of rows) expect(keyForward(saved, typed), `${saved}/${JSON.stringify(typed)}`).toEqual({ label, primary })
  })
})

describe.each(SLOTS)('the %s key step', slot => {
  it('renders the forward control from keyForward in every row, primary when it says so, never disabled', () => {
    for (const saved of [false, true]) {
      for (const typed of ['', '   ', 'abc123']) {
        const { unmount } = render(<ApiKeyStep slot={slot} p={stepProps({ status: setupStatus({ keys: keys(slot, saved) }) })} />)
        if (typed) type(typed)
        const f = keyForward(saved, typed)
        const b = forwardButton()
        expect(b.textContent, `${saved}/${typed}`).toBe(f.label)
        expect(b.classList.contains('sr-setup-btn--primary')).toBe(f.primary)
        expect(b.hasAttribute('disabled')).toBe(false)
        expect(b.getAttribute('aria-disabled')).toBeNull()
        unmount()
      }
    }
  })

  it('with nothing typed, a press writes nothing and moves on, saved or not', async () => {
    for (const saved of [false, true]) {
      const saveKey = vi.fn(async (): Promise<ApiKeySaveResult> => ({ kind: 'saved' }))
      const goForward = vi.fn()
      const { unmount } = render(<ApiKeyStep slot={slot} p={stepProps({ saveKey, goForward, status: setupStatus({ keys: keys(slot, saved) }) })} />)
      await act(async () => { fireEvent.click(forwardButton()) })
      expect(saveKey).not.toHaveBeenCalled()
      expect(goForward).toHaveBeenCalledTimes(1)
      unmount()
    }
  })

  it('whitespace alone is empty: no save, and it moves on', async () => {
    const saveKey = vi.fn(async (): Promise<ApiKeySaveResult> => ({ kind: 'saved' }))
    const goForward = vi.fn()
    render(<ApiKeyStep slot={slot} p={stepProps({ saveKey, goForward })} />)
    type('   ')
    await act(async () => { fireEvent.click(forwardButton()) })
    expect(saveKey).not.toHaveBeenCalled()
    expect(goForward).toHaveBeenCalledTimes(1)
  })

  it('with text typed, the press saves that slot\'s text once, clears the field, then moves on', async () => {
    const d = deferred<ApiKeySaveResult>()
    const saveKey = vi.fn(() => d.promise)
    const goForward = vi.fn()
    render(<ApiKeyStep slot={slot} p={stepProps({ saveKey, goForward })} />)
    type('typed-key-value')
    fireEvent.click(forwardButton())
    fireEvent.click(forwardButton())
    expect(saveKey.mock.calls).toEqual([[slot, 'typed-key-value']])
    expect(goForward).not.toHaveBeenCalled()
    await act(async () => { d.resolve({ kind: 'saved' }) })
    expect(goForward).toHaveBeenCalledTimes(1)
    expect(input().value).toBe('')
  })

  it('a failed save keeps the user here with the line and the typed text, and does not move', async () => {
    const saveKey = vi.fn(async (): Promise<ApiKeySaveResult> => ({ kind: 'not-saved', line: KEY_NOT_SAVED_MESSAGE }))
    const goForward = vi.fn()
    render(<ApiKeyStep slot={slot} p={stepProps({ saveKey, goForward })} />)
    type('typed-key-value')
    await act(async () => { fireEvent.click(forwardButton()) })
    expect(goForward).not.toHaveBeenCalled()
    expect(screen.getByText(KEY_NOT_SAVED_MESSAGE)).toBeTruthy()
    expect(input().value).toBe('typed-key-value')
    expect(forwardButton().textContent).toBe(keyForward(false, 'typed-key-value').label)
    type('typed-key-value2')
    expect(screen.queryByText(KEY_NOT_SAVED_MESSAGE)).toBeNull()
  })

  it('a save that settles after the step unmounts moves nowhere', async () => {
    const d = deferred<ApiKeySaveResult>()
    const goForward = vi.fn()
    const { unmount } = render(<ApiKeyStep slot={slot} p={stepProps({ saveKey: vi.fn(() => d.promise), goForward })} />)
    type('typed-key-value')
    fireEvent.click(forwardButton())
    unmount()
    await act(async () => { d.resolve({ kind: 'saved' }) })
    expect(goForward).not.toHaveBeenCalled()
  })

  it('the label moves from Not now to Continue when a key lands, with the same field node', () => {
    const p = stepProps()
    const { rerender } = render(<ApiKeyStep slot={slot} p={p} />)
    const field = input()
    expect(forwardButton().textContent).toBe(keyForward(false, '').label)
    expect(screen.queryByText(keySavedLine('this Mac'))).toBeNull()
    rerender(<ApiKeyStep slot={slot} p={{ ...p, status: setupStatus({ keys: keys(slot, true) }) }} />)
    expect(forwardButton().textContent).toBe(keyForward(true, '').label)
    expect(input()).toBe(field)
    expect(screen.getByText(keySavedLine('this Mac'))).toBeTruthy()
    expect(screen.getByLabelText(fieldLabel(slot, true))).toBe(field)
    expect(field.getAttribute('placeholder')).toBe(fieldPlaceholder(true))
  })

  it('the field is labelled, unprefilled, and takes no autocomplete, capitalization or spellcheck', () => {
    render(<ApiKeyStep slot={slot} p={stepProps()} />)
    const field = screen.getByLabelText(fieldLabel(slot, false)) as HTMLInputElement
    expect(field.value).toBe('')
    expect(field.getAttribute('placeholder')).toBe(fieldPlaceholder(false))
    expect(field.getAttribute('autocomplete')).toBe('off')
    expect(field.getAttribute('autocapitalize')).toBe('off')
    expect(field.getAttribute('spellcheck')).toBe('false')
    expect(field.getAttribute('type')).toBe('text')
  })

  it('the why line names the widgets and Alerts on iPhone and iPad only', () => {
    for (const kind of ['ios', 'mac', 'android'] as const) {
      const { unmount } = render(<ApiKeyStep slot={slot} p={stepProps({ kind })} />)
      expect(screen.getByText(keyWhy(slot, kind === 'ios'))).toBeTruthy()
      unmount()
    }
  })
})

describe('the key is never shown (FR-60, QA-46)', () => {
  let getKey: ReturnType<typeof vi.spyOn>
  let getEntries: ReturnType<typeof vi.spyOn>
  let consoleCalls: unknown[][]
  beforeEach(() => {
    getKey = vi.spyOn(storage, 'getApiKey').mockResolvedValue(SENTINEL)
    getEntries = vi.spyOn(storage, 'getApiKeyEntries')
    consoleCalls = []
    for (const m of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, m).mockImplementation((...args: unknown[]) => { consoleCalls.push(args) })
    }
  })

  it.each(SLOTS)('with a key saved (%s), the sentinel reaches no text, attribute, field, announcement or console call, and the seam is never asked', async slot => {
    const announce = vi.fn()
    render(<ApiKeyStep slot={slot} p={stepProps({ announce, status: setupStatus({ keys: { ebird: true, openweather: true } }) })} />)
    await act(async () => { fireEvent.click(forwardButton()) })
    for (const s of everythingRendered()) expect(s).not.toContain(SENTINEL)
    expect(JSON.stringify(announce.mock.calls)).not.toContain(SENTINEL)
    expect(JSON.stringify(consoleCalls)).not.toContain(SENTINEL)
    expect(getKey).not.toHaveBeenCalled()
    expect(getEntries).not.toHaveBeenCalled()
  })

  it.each(SLOTS)('a typed sentinel (%s) lives only in the field\'s own value until the save, and nowhere after it', async slot => {
    const announce = vi.fn()
    const saveKey = vi.fn(async (): Promise<ApiKeySaveResult> => ({ kind: 'saved' }))
    const { rerender } = render(<ApiKeyStep slot={slot} p={stepProps({ announce, saveKey })} />)
    type(SENTINEL)
    const field = input()
    expect(field.value).toBe(SENTINEL)
    // A controlled input mirrors its value into the value attribute; every other
    // attribute and every text node must be clean.
    for (const el of Array.from(document.body.querySelectorAll('*'))) {
      for (const a of Array.from(el.attributes)) {
        if (el === field && a.name === 'value') expect(a.value).toBe(SENTINEL)
        else expect(a.value).not.toContain(SENTINEL)
      }
    }
    expect(document.body.textContent).not.toContain(SENTINEL)
    await act(async () => { fireEvent.click(forwardButton()) })
    rerender(<ApiKeyStep slot={slot} p={stepProps({ announce, saveKey, status: setupStatus({ keys: keys(slot, true) }) })} />)
    expect(saveKey).toHaveBeenCalledWith(slot, SENTINEL)
    for (const s of everythingRendered()) expect(s).not.toContain(SENTINEL)
    expect(JSON.stringify(announce.mock.calls)).not.toContain(SENTINEL)
    expect(JSON.stringify(consoleCalls)).not.toContain(SENTINEL)
  })

  it('a failed save of a typed sentinel puts it in no line, announcement or console call', async () => {
    const announce = vi.fn()
    render(<ApiKeyStep slot="ebird" p={stepProps({ announce, saveKey: vi.fn(async (): Promise<ApiKeySaveResult> => ({ kind: 'not-saved', line: KEY_NOT_SAVED_MESSAGE })) })} />)
    type(SENTINEL)
    await act(async () => { fireEvent.click(forwardButton()) })
    expect(document.body.textContent).not.toContain(SENTINEL)
    expect(JSON.stringify(announce.mock.calls)).not.toContain(SENTINEL)
    expect(JSON.stringify(consoleCalls)).not.toContain(SENTINEL)
  })
})

describe('no Sync API keys here (FR-80, QA-83)', () => {
  const STATES: Partial<ICloudState>[] = [
    {},
    { availability: 'available' },
    { availability: 'available', syncEnabled: true },
    { availability: 'available', syncEnabled: true, keySyncEnabled: true },
    { availability: 'not-signed-in' },
  ]

  it('the step renders no key-sync control in any iCloud state', () => {
    for (const slot of SLOTS) {
      for (const ics of STATES) {
        const { unmount } = render(<ApiKeyStep slot={slot} p={stepProps({ status: setupStatus({ icloudShown: true, ics: icsState(ics) }) })} />)
        expect(screen.queryByRole('button', { name: TURN_ON_SYNC_KEYS })).toBeNull()
        expect(screen.queryByRole('switch')).toBeNull()
        expect(screen.queryByRole('checkbox')).toBeNull()
        unmount()
      }
    }
  })

  it('no enable action is named anywhere in the setup flow but the iCloud Sync step (comments stripped, strip proven)', () => {
    const files = [
      'components/setup/steps/ApiKeyStep.tsx',
      'components/setup/steps/EbirdKeyStep.tsx',
      'components/setup/steps/OpenWeatherKeyStep.tsx',
      'components/setup/steps/FileStep.tsx',
      'components/setup/steps/ClosingStep.tsx',
      'components/setup/steps/AlertsStep.tsx',
      'components/setup/steps/LocationStep.tsx',
      'components/setup/SetupFlowBody.tsx',
      'components/setup/SetupFlowHost.tsx',
    ]
    const ENABLE = /icloudActions\s*\.\s*enable(Keys)?\b/
    for (const f of files) expect(ENABLE.test(stripComments(readSource(f), true)), f).toBe(false)
    const icloud = stripComments(readSource('components/setup/steps/ICloudStep.tsx'), true)
    expect(/icloudActions\s*\.\s*enableKeys\b/.test(icloud)).toBe(true)
    expect(/icloudActions\s*\.\s*enable\b/.test(icloud)).toBe(true)
    // The strip is proven: a commented-out call is not counted.
    expect(ENABLE.test(stripComments('// icloudActions.enableKeys()\n/* icloudActions.enable() */\nconst a = 1', true))).toBe(false)
    expect(ENABLE.test(stripComments('const a = icloudActions.enableKeys()', true))).toBe(true)
  })
})

describe('the iCloud line and the detour\'s action (FR-83, FR-82, QA-90)', () => {
  const ICS: Partial<ICloudState>[] = [
    { availability: 'unknown' },
    { availability: 'not-signed-in' },
    { availability: 'drive-off-or-unauthorized' },
    { availability: 'build-cannot-use-icloud' },
    { availability: 'available' },
    { availability: 'available', syncEnabled: true },
    { availability: 'available', syncEnabled: true, keySyncEnabled: true },
    { availability: 'available', keySyncEnabled: true },
  ]

  it('the line shows exactly where keyLineShown holds and the action exactly where detourActionShown holds', () => {
    let lines = 0
    let actions = 0
    let lineWithoutAction = 0
    for (const slot of SLOTS) {
      for (const icloudShown of [false, true]) {
        for (const ics of ICS) {
          for (const saved of [false, true]) {
            const status = setupStatus({ icloudShown, ics: icsState(ics), keys: keys(slot, saved) })
            const { unmount } = render(<ApiKeyStep slot={slot} p={stepProps({ status })} />)
            const label = `${slot}/${icloudShown}/${JSON.stringify(ics)}/${saved}`
            const line = document.querySelector('.sr-setup-wayout')
            const action = screen.queryByRole('button', { name: GO_TO_ICLOUD })
            expect(!!line, label).toBe(keyLineShown(slot, status))
            expect(!!action, label).toBe(keyLineShown(slot, status) && detourActionShown(ITEM[slot], status))
            if (line) {
              lines++
              expect(line.querySelector('p')!.textContent).toBe(`${WAYOUT_LEAD} ${wayoutKeyText(true)}`)
              expect(line.querySelectorAll('a').length).toBe(0)
            }
            if (action) actions++
            if (line && !action) lineWithoutAction++
            unmount()
          }
        }
      }
    }
    // Non-vacuity: each of the three outcomes occurs.
    expect(lines).toBeGreaterThan(0)
    expect(actions).toBeGreaterThan(0)
    expect(lineWithoutAction).toBeGreaterThan(0)
  })

  it('with iCloud Sync on and Sync API keys off, the line shows with no action', () => {
    const status = setupStatus({ icloudShown: true, ics: icsState({ availability: 'available', syncEnabled: true }) })
    render(<ApiKeyStep slot="ebird" p={stepProps({ status })} />)
    expect(document.querySelector('.sr-setup-wayout')).not.toBeNull()
    expect(screen.queryByRole('button', { name: GO_TO_ICLOUD })).toBeNull()
  })

  it('the line drops "later in setup" when the iCloud Sync step will be passed over', () => {
    const status = setupStatus({ icloudShown: true, ics: icsState({ availability: 'available' }) })
    render(<ApiKeyStep slot="ebird" p={stepProps({ status, labels: { returnTo: null, passOver: true, icloudIndex: 6, nextIndex: 4, nextPassesOver: false, laterInSetup: false } })} />)
    expect(document.querySelector('.sr-setup-wayout p')!.textContent).toBe(`${WAYOUT_LEAD} ${wayoutKeyText(false)}`)
  })

  describe('the action makes the save forward would make', () => {
    const status = setupStatus({ icloudShown: true, ics: icsState({ availability: 'available' }) })

    it('empty field: no write, and the detour begins', async () => {
      const saveKey = vi.fn(async (): Promise<ApiKeySaveResult> => ({ kind: 'saved' }))
      const goToICloud = vi.fn()
      const goForward = vi.fn()
      render(<ApiKeyStep slot="openweather" p={stepProps({ status, saveKey, goToICloud, goForward })} />)
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: GO_TO_ICLOUD })) })
      expect(saveKey).not.toHaveBeenCalled()
      expect(goToICloud).toHaveBeenCalledTimes(1)
      expect(goForward).not.toHaveBeenCalled()
    })

    it('typed text: saves it, then the detour begins', async () => {
      const saveKey = vi.fn(async (): Promise<ApiKeySaveResult> => ({ kind: 'saved' }))
      const goToICloud = vi.fn()
      render(<ApiKeyStep slot="ebird" p={stepProps({ status, saveKey, goToICloud })} />)
      type('typed-key-value')
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: GO_TO_ICLOUD })) })
      expect(saveKey.mock.calls).toEqual([['ebird', 'typed-key-value']])
      expect(goToICloud).toHaveBeenCalledTimes(1)
    })

    it('a failed save: no detour, the line shows, the text stays', async () => {
      const goToICloud = vi.fn()
      render(<ApiKeyStep slot="ebird" p={stepProps({ status, goToICloud, saveKey: vi.fn(async (): Promise<ApiKeySaveResult> => ({ kind: 'not-saved', line: KEY_NOT_SAVED_MESSAGE })) })} />)
      type('typed-key-value')
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: GO_TO_ICLOUD })) })
      expect(goToICloud).not.toHaveBeenCalled()
      expect(screen.getByText(KEY_NOT_SAVED_MESSAGE)).toBeTruthy()
      expect(input().value).toBe('typed-key-value')
    })
  })

  it('with Sync API keys on, a key on its way shows its sync words in the saved line\'s place, never nothing', () => {
    const arriving = setupStatus({
      icloudShown: true,
      ics: icsState({ availability: 'available', syncEnabled: true, keySyncEnabled: true, keySlots: { ebird: { state: 'syncing', fromThisDevice: false }, openweather: null } }),
    })
    const r1 = render(<ApiKeyStep slot="ebird" p={stepProps({ status: arriving })} />)
    expect(screen.getByText(KEY_STATE_LABELS.syncing)).toBeTruthy()
    expect(screen.queryByText(keySavedLine('this Mac'))).toBeNull()
    expect(document.querySelector('.sr-setup-wayout')).toBeNull()
    expect(forwardButton().textContent).toBe(keyForward(false, '').label)
    r1.unmount()

    const failed = setupStatus({ icloudShown: true, ics: icsState({ availability: 'available', syncEnabled: true, keySyncEnabled: true, checkFailed: true }) })
    const r2 = render(<ApiKeyStep slot="openweather" p={stepProps({ status: failed })} />)
    expect(screen.getByText(CHECK_FAILED_SUFFIX)).toBeTruthy()
    r2.unmount()

    // Off, the same slot view shows nothing of the kind.
    render(<ApiKeyStep slot="ebird" p={stepProps({ status: setupStatus({ icloudShown: true, ics: icsState({ availability: 'available' }) }) })} />)
    expect(screen.queryByText(KEY_STATE_LABELS.syncing)).toBeNull()
  })

  // FR-25, the file step's FR-54 twin: a key read that failed is not a missing
  // key, so the step says it could not check, and still never disables forward.
  it('a key read that failed says the step could not check, in both slots; a read that worked does not', () => {
    for (const slot of ['ebird', 'openweather'] as const) {
      const r = render(<ApiKeyStep slot={slot} p={stepProps({ status: setupStatus({ keys: null }) })} />)
      expect(screen.getByText(cannotCheckKey('this Mac'))).toBeTruthy()
      expect(screen.queryByText(keySavedLine('this Mac'))).toBeNull()
      expect(forwardButton().hasAttribute('disabled')).toBe(false)
      r.unmount()
    }
    render(<ApiKeyStep slot="ebird" p={stepProps({ status: setupStatus({ keys: { ebird: false, openweather: false } }) })} />)
    expect(screen.queryByText(cannotCheckKey('this Mac'))).toBeNull()
  })

  it('the could-not-check sentence names the key and the place, as the file step\'s does', () => {
    expect(cannotCheckKey('this server')).toBe("Couldn't check whether a key is saved on this server.")
  })
})

describe('two keys, two weights (FR-76, FR-77, QA-78)', () => {
  it('the eBird API key step comes first and is Needed; the OpenWeather step follows directly and is Optional', () => {
    const ids = SETUP_STEPS.map(s => s.id)
    const e = ids.indexOf('ebird-key')
    expect(ids[e - 1]).toBe('ml-export')
    expect(ids[e + 1]).toBe('openweather-key')
    expect(ids[e + 2]).toBe('location')
    const eb = SETUP_STEPS[e]
    const ow = SETUP_STEPS[e + 1]
    expect(isEssential(stepMarkItem(eb)!)).toBe(true)
    expect(isEssential(stepMarkItem(ow)!)).toBe(false)
    render(<><NeedMark item={stepMarkItem(eb)!} /><NeedMark item={stepMarkItem(ow)!} /></>)
    expect(Array.from(document.querySelectorAll('.sr-setup-tag')).map(n => n.textContent)).toEqual([NEEDED, OPTIONAL])
  })

  it('the OpenWeather step carries the limit sentence as one item; the eBird step does not', () => {
    const r1 = render(<OpenWeatherKeyStep {...stepProps()} />)
    const items = document.querySelectorAll('[data-openweather-limit]')
    expect(items.length).toBe(1)
    expect(items[0].textContent).toBe(openWeatherLimitSentence())
    expect(screen.getByText(LIMIT_LEAD)).toBeTruthy()
    r1.unmount()
    render(<EbirdKeyStep {...stepProps()} />)
    expect(document.querySelectorAll('[data-openweather-limit]').length).toBe(0)
    expect(screen.queryByText(LIMIT_LEAD)).toBeNull()
  })

  it('the two lazy targets render the shared component for their own slot', () => {
    const r1 = render(<EbirdKeyStep {...stepProps()} />)
    expect(document.getElementById('sr-setup-key-ebird')).not.toBeNull()
    r1.unmount()
    render(<OpenWeatherKeyStep {...stepProps()} />)
    expect(document.getElementById('sr-setup-key-openweather')).not.toBeNull()
  })
})

describe('the step props are the only way out', () => {
  it('a step built with every navigation callback recording makes no call on mount', () => {
    const p: Partial<SetupStepProps> = { goForward: vi.fn(), goBack: vi.fn(), goToICloud: vi.fn(), saveKey: vi.fn() }
    render(<ApiKeyStep slot="ebird" p={stepProps(p)} />)
    for (const f of Object.values(p)) expect(f).not.toHaveBeenCalled()
  })
})
