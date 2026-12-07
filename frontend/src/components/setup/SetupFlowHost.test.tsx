// @vitest-environment jsdom
//
// QA-08, QA-11, QA-12 (first-run-setup-flow schema.md sections 9 and 20.1): the
// host's own guarantees. The exit (Skip setup) is present while the body is
// pending, when its import fails and on every step before the closing step;
// Try again asks for the body again; once the mount effect has put focus inside
// the dialog, Escape closes; the marker is written once per close and never by
// an unmount without one.
//
// The body module is wrapped, not replaced: its `default` is a getter that
// counts each read (a vi.mock factory runs once, so counting inside it would
// read 1 however many times the host imports, .claude/rules/testing.md) and
// returns a gate that renders the REAL body, or suspends, or throws, as the row
// sets. A suspended or throwing render reaches the host's Suspense and boundary
// exactly as a pending or rejected lazy import does.
//
// Escape with Documentation open ABOVE the flow is held in
// components/HelpDocs.test.tsx with the real HelpDocs, whose capture-phase
// listener is what consumes the press; here the host's half of that contract
// is pinned: a press already handled (defaultPrevented) does not close it.

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentType } from 'react'

const os = vi.hoisted(() => ({ name: 'macos' as string }))
vi.mock('@tauri-apps/plugin-os', () => ({ platform: () => os.name }))
const native = vi.hoisted(() => ({ invoke: vi.fn(async () => undefined) }))
vi.mock('@tauri-apps/api/core', () => ({ invoke: native.invoke }))

const body = vi.hoisted(() => ({
  mode: 'real' as 'real' | 'pending' | 'reject',
  reads: 0,
  pending: new Promise<never>(() => {}),
}))
vi.mock('./SetupFlowBody', async (importOriginal) => {
  const real = await importOriginal<{ default: ComponentType<Record<string, unknown>> }>()
  const Real = real.default
  function Gate(props: Record<string, unknown>) {
    if (body.mode === 'pending') throw body.pending
    if (body.mode === 'reject') throw new Error('the body chunk failed to load')
    return <Real {...props} />
  }
  return {
    get default() {
      body.reads++
      return Gate
    },
  }
})

import {
  applyConfig, configNamed, currentStepId, FLOW_CONFIGS, headingNode, installStorage, passingControl, press, renderFlow,
  resetFlowWorld, skipControl, spyAlertsActions, spyICloudActions, waitForStep, walkToClosing,
} from '../../test/setupFlowHarness'
import { SetupFlowHost } from './SetupFlowHost'
import { LOAD_FAILED_HEADING, LOADING_SETUP, SETUP_DIALOG_NAME, SKIP_SETUP, TRY_AGAIN } from '../../lib/setup/setupShellCopy'
import { readSetupLaunch } from '../../lib/setup/setupLaunch'
import { stepsFor } from '../../lib/setup/setupSteps'

// The factory awaits importOriginal, which loads the body's whole graph; an
// import() issued while it is still pending was measured to resolve to the
// ORIGINAL module (the first row after a slow load rendered the real body with
// no read of the wrapped default). Finishing the factory once, before any row,
// makes every host's import() return the wrapped namespace.
beforeAll(async () => {
  await import('./SetupFlowBody')
  body.reads = 0
}, 30_000)

afterEach(() => {
  cleanup()
  body.mode = 'real'
  body.reads = 0
  resetFlowWorld()
})

function noOtherDialog() {
  const dialogs = screen.queryAllByRole('dialog')
  expect(dialogs).toHaveLength(0)
  expect(screen.queryByRole('alertdialog')).toBeNull()
}

describe('the exit while the body is not there (section 9)', () => {
  it('pending: the loading line, the band, and Skip setup, which closes and writes the marker once', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    const fake = installStorage()
    body.mode = 'pending'
    const flow = renderFlow()
    expect(await screen.findByText(LOADING_SETUP)).toBeTruthy()
    const skip = skipControl()
    expect(skip).not.toBeNull()
    expect(skip!.hasAttribute('disabled')).toBe(false)
    press(skip!)
    expect(flow.isOpen()).toBe(false)
    await waitFor(() => expect(fake.markerWrites()).toHaveLength(1))
    expect(fake.markerWrites()[0].args).toEqual(['welcomeSeen', true])
    noOtherDialog()
  })

  it('failed: the failure heading, Try again and Skip setup; Try again asks for the body again and the real body shows', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    installStorage()
    body.mode = 'reject'
    const flow = renderFlow()
    expect(await screen.findByRole('heading', { name: LOAD_FAILED_HEADING })).toBeTruthy()
    expect(skipControl()).not.toBeNull()
    const readsBefore = body.reads
    body.mode = 'real'
    press(screen.getByRole('button', { name: TRY_AGAIN }))
    await waitForStep('welcome')
    expect(body.reads).toBeGreaterThan(readsBefore)
    expect(flow.isOpen()).toBe(true)
  })

  it('failed, then Skip setup: closes, one marker write', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    const fake = installStorage()
    body.mode = 'reject'
    const flow = renderFlow()
    await screen.findByRole('heading', { name: LOAD_FAILED_HEADING })
    press(skipControl()!)
    expect(flow.isOpen()).toBe(false)
    await waitFor(() => expect(fake.markerWrites()).toHaveLength(1))
  })
})

describe('QA-08: Skip setup from every step before the closing step, in every configuration', () => {
  for (const c of FLOW_CONFIGS) {
    it(`${c.name}: present on every step but the last; pressed on each, it closes and writes the marker once`, async () => {
      applyConfig(c, os)
      installStorage()
      spyICloudActions()
      spyAlertsActions()
      const total = stepsFor().length
      // First the walk, to read each step's presence of the exit.
      const flow = renderFlow()
      await waitForStep('welcome')
      const ids = await walkToClosing()
      expect(ids).toHaveLength(total)
      await waitFor(() => expect(skipControl()).toBeNull())
      flow.unmount()
      cleanup()

      // Then Skip pressed on each step before the closing step, from a fresh run.
      for (let k = 0; k < total - 1; k++) {
        const fake = installStorage()
        const run = renderFlow()
        await waitForStep('welcome')
        for (let j = 0; j < k; j++) {
          const id = currentStepId()!
          press(passingControl())
          await waitFor(() => expect(currentStepId()).not.toBe(id))
          await waitForStep(currentStepId()!)
        }
        expect(currentStepId()).toBe(ids[k])
        const skip = skipControl()
        expect(skip, `Skip on ${ids[k]}`).not.toBeNull()
        expect(skip!.textContent).toBe(SKIP_SETUP)
        press(skip!)
        expect(run.isOpen()).toBe(false)
        await waitFor(() => expect(fake.markerWrites()).toHaveLength(1))
        noOtherDialog()
        run.unmount()
        cleanup()
      }
    }, 60_000)
  }

  it('a launch after Skip does not open the flow', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    const fake = installStorage()
    expect(await readSetupLaunch()).toBe('open')
    const flow = renderFlow()
    await waitForStep('welcome')
    press(skipControl()!)
    await waitFor(() => expect(fake.markerWrites()).toHaveLength(1))
    expect(flow.isOpen()).toBe(false)
    expect(await readSetupLaunch()).toBe('stay-closed')
  })
})

describe('QA-12: Escape', () => {
  it('once focus is inside the dialog, Escape closes it and writes the marker once, with no confirmation', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    const fake = installStorage()
    const flow = renderFlow()
    await waitFor(() => expect(flow.dialog().contains(document.activeElement)).toBe(true))
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(flow.isOpen()).toBe(false)
    await waitFor(() => expect(fake.markerWrites()).toHaveLength(1))
    noOtherDialog()
  })

  it('focus inside implies Escape is armed while the body is still pending', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    installStorage()
    body.mode = 'pending'
    const flow = renderFlow()
    await waitFor(() => expect(flow.dialog().contains(document.activeElement)).toBe(true))
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(flow.isOpen()).toBe(false)
  })

  it('a press a higher layer already handled (defaultPrevented) leaves the flow on the same step, marker unwritten', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    const fake = installStorage()
    const flow = renderFlow()
    await waitForStep('welcome')
    press(passingControl())
    await waitForStep('ebird-backup')
    const consume = (e: KeyboardEvent) => { if (e.key === 'Escape') e.preventDefault() }
    document.addEventListener('keydown', consume, true)
    try {
      fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    } finally {
      document.removeEventListener('keydown', consume, true)
    }
    expect(flow.isOpen()).toBe(true)
    expect(currentStepId()).toBe('ebird-backup')
    expect(fake.markerWrites()).toHaveLength(0)
  })

  it('Escape on a later step does exactly what Skip does there', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    const fake = installStorage()
    const flow = renderFlow()
    await waitForStep('welcome')
    press(passingControl())
    await waitForStep('ebird-backup')
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(flow.isOpen()).toBe(false)
    await waitFor(() => expect(fake.markerWrites()).toHaveLength(1))
    expect(fake.writesButMarker()).toEqual([])
  })
})

// QA-56's open half on iPhone and iPad: the launch frame keeps #root inert
// until App releases it, which there waits for the widget-link read, so the
// flow can mount and focus its heading while focus() does nothing. jsdom does
// not refuse focus inside an inert subtree, so the engine's refusal is put in
// by hand: focus() is a no-op on an element with an inert ancestor. The
// real-engine leg is verify-setup-flow.mjs's iPhone focus check, which answers
// the link read only after the heading is drawn.
describe('focus on open when the launch frame releases the page late', () => {
  function engineRefusesFocusInInert() {
    const realFocus = HTMLElement.prototype.focus
    return vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (this: HTMLElement, opts?: FocusOptions) {
      if (this.closest('[inert]')) return
      realFocus.call(this, opts)
    })
  }
  function heldFrame(): HTMLElement {
    const frame = document.createElement('div')
    frame.setAttribute('inert', '')
    document.body.appendChild(frame)
    return frame
  }

  it('focus does not take while the page is held, and lands on the heading the moment it is released', async () => {
    applyConfig(configNamed('iPhone and iPad'), os)
    installStorage()
    spyICloudActions()
    spyAlertsActions()
    const focus = engineRefusesFocusInInert()
    const frame = heldFrame()
    try {
      render(<SetupFlowHost mode="first-run" onClose={vi.fn()} onOpenHelp={vi.fn()} />, { container: frame })
      await waitForStep('welcome')
      // The control: the emulated refusal is in force, so the body's own
      // heading focus and the host's both left focus on the body.
      expect(focus).toHaveBeenCalled()
      expect(document.activeElement).toBe(document.body)
      act(() => { frame.removeAttribute('inert') })
      await waitFor(() => expect(document.activeElement).toBe(headingNode()))
      expect(headingNode()!.tagName).toBe('H1')
      // Escape is still armed once focus is inside.
      expect(screen.getByRole('dialog', { name: SETUP_DIALOG_NAME })).toBeTruthy()
    } finally {
      cleanup()
      frame.remove()
    }
  })

  it('a release while the body is still loading lands on the loading line', async () => {
    applyConfig(configNamed('iPhone and iPad'), os)
    installStorage()
    body.mode = 'pending'
    engineRefusesFocusInInert()
    const frame = heldFrame()
    try {
      render(<SetupFlowHost mode="first-run" onClose={vi.fn()} onOpenHelp={vi.fn()} />, { container: frame })
      expect(await screen.findByText(LOADING_SETUP)).toBeTruthy()
      expect(document.activeElement).toBe(document.body)
      act(() => { frame.removeAttribute('inert') })
      await waitFor(() => expect(document.activeElement?.id).toBe('sr-setup-h'))
      expect(document.activeElement?.textContent).toContain(LOADING_SETUP)
    } finally {
      cleanup()
      frame.remove()
    }
  })

  it('a flow closed before the release leaves no watcher behind: the release focuses nothing', async () => {
    applyConfig(configNamed('iPhone and iPad'), os)
    installStorage()
    const focus = engineRefusesFocusInInert()
    const frame = heldFrame()
    try {
      const r = render(<SetupFlowHost mode="first-run" onClose={vi.fn()} onOpenHelp={vi.fn()} />, { container: frame })
      await waitForStep('welcome')
      r.unmount()
      focus.mockClear()
      act(() => { frame.removeAttribute('inert') })
      await act(async () => { await Promise.resolve() })
      expect(focus).not.toHaveBeenCalled()
      expect(document.activeElement).toBe(document.body)
    } finally {
      cleanup()
      frame.remove()
    }
  })
})

describe('QA-11: quitting mid-flow', () => {
  it('unmounting on any step without a close leaves the marker unwritten, and the next launch opens the flow again', async () => {
    applyConfig(FLOW_CONFIGS[0], os)
    const fake = installStorage()
    const flow = renderFlow()
    await waitForStep('welcome')
    press(passingControl())
    await waitForStep('ebird-backup')
    press(passingControl())
    await waitForStep('ml-export')
    flow.unmount()
    await act(async () => { await Promise.resolve() })
    expect(fake.markerWrites()).toHaveLength(0)
    expect(fake.writes()).toEqual([])
    expect(await readSetupLaunch()).toBe('open')
  })

  it('after a file was imported in that run, the next launch does not open the flow', async () => {
    applyConfig(FLOW_CONFIGS.find(c => c.name === 'web, secure')!, os)
    const fake = installStorage()
    const flow = renderFlow()
    await waitForStep('welcome')
    press(passingControl())
    await waitForStep('ebird-backup')
    const input = flow.dialog().querySelector('input[type="file"]') as HTMLInputElement
    const csv = 'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers\n'
      + 'S900000000001,Synthetic Sparrow,Passer syntheticus,1,1,US-ZZ,,L900000001,Test place,0,0,2026-01-01,08:00 AM,Stationary,10,1,,,1,,,,\n'
    fireEvent.change(input, { target: { files: [new File([csv], 'MyEBirdData.csv', { type: 'text/csv' })] } })
    await waitFor(() => expect(fake.state.files.ebird).not.toBeNull())
    flow.unmount()
    expect(fake.markerWrites()).toHaveLength(0)
    expect(await readSetupLaunch()).toBe('stay-closed')
  })
})
