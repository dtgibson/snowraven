// @vitest-environment jsdom
// The welcome step (first-run-setup-flow schema.md section 3, FR-17; QA-19).
// What SnowRaven is, one line per step of the configuration in the flow's
// order (stepsFor() under each platform, never a typed list), each with its
// mark, the OpenWeather key a line of its own, and Begin. Documentation and
// Skip setup are the host's controls, drawn above every step; they are
// asserted in SetupFlowHost.test.tsx, not here.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'

const os = vi.hoisted(() => ({ name: 'macos' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const branch = vi.hoisted(() => ({ value: 'B' as 'A' | 'B' }))
vi.mock('../../../lib/androidLocation', () => ({ get ANDROID_LOCATION_BRANCH() { return branch.value } }))

import WelcomeStep from './WelcomeStep'
import { isEssential, stepMarkItem, stepsFor } from '../../../lib/setup/setupSteps'
import type { SetupPlatformKind } from '../../../lib/platformGates'
import { beginLabel, coversTitle, NEEDED, OPTIONAL, STEP_NAMES, WELCOME_LINES, welcomeLede } from '../../../lib/setup/setupFlowCopy'
import { stepProps } from '../../../test/setupStepHarness'

const win = window as unknown as Record<string, unknown>
afterEach(() => {
  cleanup()
  delete win['__TAURI_INTERNALS__']
  branch.value = 'B'
})

type Config = { name: string; kind: SetupPlatformKind; os?: string; branch?: 'A' | 'B'; secure?: boolean; here: string }
const CONFIGS: Config[] = [
  { name: 'Mac', kind: 'mac', os: 'macos', here: 'this Mac' },
  { name: 'iPhone', kind: 'ios', os: 'ios', here: 'this iPhone' },
  { name: 'Windows', kind: 'windows', os: 'windows', here: 'this device' },
  { name: 'Android under B', kind: 'android', os: 'android', branch: 'B', here: 'this device' },
  { name: 'Android under A', kind: 'android', os: 'android', branch: 'A', here: 'this device' },
  { name: 'web, secure', kind: 'web', secure: true, here: 'this server' },
  { name: 'web, plain HTTP', kind: 'web', secure: false, here: 'this server' },
]

function configure(c: Config) {
  if (c.kind === 'web') delete win['__TAURI_INTERNALS__']
  else win['__TAURI_INTERNALS__'] = {}
  os.name = c.os ?? 'macos'
  branch.value = c.branch ?? 'B'
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: c.secure ?? false })
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: () => {} } })
}

describe.each(CONFIGS)('the welcome step in the $name configuration', c => {
  it('says what SnowRaven is, then lists one line per step present, in the flow\'s order, each with its mark', () => {
    configure(c)
    const steps = stepsFor()
    render(<WelcomeStep {...stepProps({ steps, kind: c.kind, here: c.here })} />)
    expect(screen.getByText(welcomeLede('first-run', c.here, c.kind === 'web'))).toBeTruthy()
    const list = screen.getByRole('list', { name: coversTitle(c.here) })
    const rows = within(list).getAllByRole('listitem')
    const covered = steps.filter(s => s.covers.length > 0)
    expect(rows.length).toBe(covered.length)
    rows.forEach((row, i) => {
      const step = covered[i]
      const item = stepMarkItem(step)!
      expect(row.textContent).toContain(STEP_NAMES[step.id])
      expect(row.textContent).toContain(WELCOME_LINES[step.id]!)
      expect(row.querySelector('.sr-setup-tag')?.textContent).toBe(isEssential(item) ? NEEDED : OPTIONAL)
    })
  })

  it('marks the eBird backup and the eBird key needed and every other line optional; OpenWeather is a line of its own', () => {
    configure(c)
    render(<WelcomeStep {...stepProps({ steps: stepsFor(), kind: c.kind, here: c.here })} />)
    const list = screen.getByRole('list', { name: coversTitle(c.here) })
    const rows = within(list).getAllByRole('listitem')
    const needed = rows.filter(r => r.querySelector('.sr-setup-tag')?.textContent === NEEDED).map(r => r.querySelector('.sr-setup-item-lead')?.firstChild?.textContent)
    expect(needed).toEqual([STEP_NAMES['ebird-backup'], STEP_NAMES['ebird-key']])
    const ow = rows.filter(r => r.textContent?.includes(STEP_NAMES['openweather-key']))
    expect(ow.length).toBe(1)
    expect(ow[0].textContent).not.toContain(STEP_NAMES['ebird-key'])
  })
})

describe('the welcome step\'s control', () => {
  it('Begin moves forward, and is never disabled', () => {
    configure(CONFIGS[0])
    const goForward = vi.fn()
    render(<WelcomeStep {...stepProps({ steps: stepsFor(), goForward })} />)
    const begin = screen.getByRole('button', { name: beginLabel('first-run') })
    expect(begin.hasAttribute('disabled')).toBe(false)
    fireEvent.click(begin)
    expect(goForward).toHaveBeenCalledTimes(1)
  })

  it('a re-run says it is the same setup and nothing is turned off, and its control reads Begin', () => {
    configure(CONFIGS[0])
    render(<WelcomeStep {...stepProps({ steps: stepsFor(), mode: 'rerun' })} />)
    expect(screen.getByText(welcomeLede('rerun', 'this Mac', false))).toBeTruthy()
    expect(screen.getByRole('button', { name: beginLabel('rerun') })).toBeTruthy()
    expect(beginLabel('rerun')).not.toBe(beginLabel('first-run'))
  })

  it('the only control the step draws is Begin', () => {
    configure(CONFIGS[1])
    render(<WelcomeStep {...stepProps({ steps: stepsFor(), kind: 'ios' })} />)
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual([beginLabel('first-run')])
    expect(screen.queryAllByRole('link')).toEqual([])
  })
})
