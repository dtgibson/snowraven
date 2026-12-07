// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'

// Settings reaches into the storage and theme seams on mount; stub them so the
// component renders synchronously in jsdom without a real backend/localStorage.
vi.mock('../lib/storage', () => ({
  storage: {
    getFilesStatus: vi.fn().mockResolvedValue({ ebird: null, ml: null }),
    getApiKey: vi.fn().mockResolvedValue(null),
    getSetting: vi.fn().mockResolvedValue(null),
    setApiKey: vi.fn().mockResolvedValue(undefined),
    deleteApiKey: vi.fn().mockResolvedValue(undefined),
    writeFile: vi.fn().mockResolvedValue(undefined),
    deleteFile: vi.fn().mockResolvedValue(undefined),
    setSetting: vi.fn().mockResolvedValue(undefined),
    deleteSetting: vi.fn().mockResolvedValue(undefined),
  },
}))
// vi.fn-based so the iOS suite below can flip the platform per test (QA
// finding F8: a hardwired `() => false` left the iOS wirings in Settings.tsx —
// fileRowButtonLabel and the IOS_IMPORT_MECHANISM branch — with zero wiring
// coverage).
vi.mock('../lib/platform', () => {
  // isMobileApp is derived from the two mocked OS probes, so a row that sets
  // isIOS (or isAndroid) true sees the mobile gates follow, as in the app.
  const isIOS = vi.fn(() => false)
  const isAndroid = vi.fn(() => false)
  return {
    isTauri: vi.fn(() => false),
    isIOS,
    isWindows: vi.fn(() => false),
    isMacOS: vi.fn(() => false),
    isAndroid,
    isMobileApp: vi.fn(() => isIOS() || isAndroid()),
  }
})
vi.mock('../lib/observationsCache', () => ({ clearEbirdObservationsCache: vi.fn() }))
vi.mock('../lib/mlExportCache', () => ({ clearMLExportCache: vi.fn() }))
vi.mock('../lib/networkCache', () => ({ clearNetworkCache: vi.fn() }))
// Mechanism switch made flippable per test (the shipped constant is 'input');
// vi.hoisted so the factory can read it when the mocked module first loads.
const iosImportState = vi.hoisted(() => ({
  mechanism: 'input' as 'input' | 'dialog',
  pickCsvViaDialog: vi.fn<() => Promise<{ filename: string; content: string } | null>>(),
}))
vi.mock('../lib/importMechanism', () => ({
  activeImportMechanism: () => iosImportState.mechanism,
  pickCsvViaDialog: iosImportState.pickCsvViaDialog,
}))
// Spy on the desktop-only process plugin so the iOS RebuildCaches test can
// prove relaunch() is never reached (supportsAppRelaunch() gating, QA F1).
const relaunchMock = vi.hoisted(() => vi.fn<() => Promise<void>>())
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: relaunchMock }))

import { Settings } from './Settings'
import { isTauri, isIOS } from '../lib/platform'
import { unreadableFileMessage, PICKER_FAILED_MESSAGE } from '../lib/uploadGuard'
import { DEFAULT_TAB_ORDER, TAB_LABELS } from '../lib/tabLayout'
import type { ConfigurableTab } from '../lib/tabLayout'

afterEach(() => {
  cleanup()
  vi.mocked(isTauri).mockReturnValue(false)
  vi.mocked(isIOS).mockReturnValue(false)
  iosImportState.mechanism = 'input'
  iosImportState.pickCsvViaDialog.mockReset()
  relaunchMock.mockReset()
})

function renderSettings(overrides: Partial<React.ComponentProps<typeof Settings>> = {}) {
  const onReorder = vi.fn()
  const onToggleVisibility = vi.fn()
  const props: React.ComponentProps<typeof Settings> = {
    onOpenHelp: vi.fn(),
    onRunSetup: vi.fn(),
    textScale: 1,
    onTextScaleChange: vi.fn(),
    tabOrder: [...DEFAULT_TAB_ORDER],
    tabHidden: new Set<ConfigurableTab>(),
    onReorder,
    onToggleVisibility,
    onRestoreDefaults: vi.fn(),
    disableEmbeddedMedia: false,
    embeddedMediaPreferenceSaving: false,
    embeddedMediaPreferenceError: null,
    onDisableEmbeddedMediaChange: vi.fn(),
    ...overrides,
  }
  const utils = render(<Settings {...props} />)
  return { ...utils, onReorder, onToggleVisibility }
}

describe('Settings — Tab Layout keyboard reorder (F013/F054/F093)', () => {
  beforeEach(() => { window.requestAnimationFrame = (cb: FrameRequestCallback) => { cb(0); return 0 } })

  it('renders Move up / Move down buttons for every tab', () => {
    renderSettings()
    for (const tab of DEFAULT_TAB_ORDER) {
      expect(screen.getByRole('button', { name: `Move ${TAB_LABELS[tab]} tab up` })).toBeTruthy()
      expect(screen.getByRole('button', { name: `Move ${TAB_LABELS[tab]} tab down` })).toBeTruthy()
    }
  })

  it('Move down calls onReorder with the row swapped one position later', () => {
    const { onReorder } = renderSettings()
    const firstTab = DEFAULT_TAB_ORDER[0]
    fireEvent.click(screen.getByRole('button', { name: `Move ${TAB_LABELS[firstTab]} tab down` }))
    const expected = [...DEFAULT_TAB_ORDER]
    const [moved] = expected.splice(0, 1)
    expected.splice(1, 0, moved)
    expect(onReorder).toHaveBeenCalledWith(expected)
  })

  it('disables Move up on the first row and Move down on the last row', () => {
    renderSettings()
    const first = DEFAULT_TAB_ORDER[0]
    const last = DEFAULT_TAB_ORDER[DEFAULT_TAB_ORDER.length - 1]
    expect(screen.getByRole('button', { name: `Move ${TAB_LABELS[first]} tab up` })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: `Move ${TAB_LABELS[last]} tab down` })).toHaveProperty('disabled', true)
  })

  it('no longer claims keyboard reordering is unsupported, and the drag handle carries no prohibited aria-label', () => {
    const { container } = renderSettings()
    expect(screen.queryByText(/Keyboard reordering is not supported/i)).toBeNull()
    // The handle is a decorative div; it must not carry an aria-label (axe
    // aria-prohibited-attr) nor a "Drag to reorder" name.
    expect(container.querySelector('[aria-label^="Drag to reorder"]')).toBeNull()
  })
})

describe('Settings — radiogroup arrow keys + roving tabindex (F053/F092)', () => {
  it('Color theme group exposes a single tab stop and moves checked on ArrowRight', () => {
    const { container } = renderSettings()
    const group = container.querySelector('[role="radiogroup"][aria-label="Color theme"]') as HTMLElement
    expect(group).toBeTruthy()
    const radios = Array.from(group.querySelectorAll<HTMLButtonElement>('[role="radio"]'))
    expect(radios).toHaveLength(3)
    // Roving tabindex: exactly one radio is a tab stop.
    expect(radios.filter(r => r.tabIndex === 0)).toHaveLength(1)
    const checked = radios.find(r => r.getAttribute('aria-checked') === 'true')!
    fireEvent.keyDown(group, { key: 'ArrowRight' })
    // The checked state advanced (default is "system" -> "light").
    const newChecked = group.querySelector('[role="radio"][aria-checked="true"]')
    expect(newChecked).not.toBe(checked)
  })

  it('Text size group moves checked with ArrowDown via onTextScaleChange', () => {
    const onTextScaleChange = vi.fn()
    const { container } = renderSettings({ onTextScaleChange })
    const group = container.querySelector('[role="radiogroup"][aria-label="Text size"]') as HTMLElement
    fireEvent.keyDown(group, { key: 'ArrowDown' })
    expect(onTextScaleChange).toHaveBeenCalledWith(1.25)
  })
})

describe('Settings — the Appearance save prompt says where the choice is really saved', () => {
  // persistThemePreference writes the storage seam as well as localStorage:
  // the app's settings file on Tauri, the server on web/Pi (POST
  // /settings/theme), which App.tsx then applies in every browser that opens
  // the install. The old sentence ("this browser's local storage, on this
  // device only. Nothing is sent to the server.") was false on every platform.
  beforeEach(() => { try { localStorage.removeItem('sr-theme') } catch { /* private browsing */ } })

  it('web/Pi: on this server, for every browser that opens the install', () => {
    renderSettings()
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(screen.getByText('Your preference will be saved on this server and used by every browser that opens SnowRaven here.')).toBeTruthy()
    expect(screen.queryByText(/local storage|device only|Nothing is sent/)).toBeNull()
  })

  it('Mac, Windows, iPhone and iPad: in the app\'s settings on this device', () => {
    vi.mocked(isTauri).mockReturnValue(true)
    renderSettings()
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }))
    expect(screen.getByText('Your preference will be saved in this app\'s settings on this device.')).toBeTruthy()
    expect(screen.queryByText(/local storage|server/)).toBeNull()
  })
})

describe('Settings — form labels and error roles (F007/F048/F010)', () => {
  it('associates Latitude/Longitude/Radius labels with their inputs', () => {
    renderSettings()
    expect(screen.getByLabelText('Latitude')).toBeTruthy()
    expect(screen.getByLabelText('Longitude')).toBeTruthy()
    expect(screen.getByLabelText('Radius (mi)')).toBeTruthy()
  })

  it('names the offending field with role=alert when map defaults validation fails', async () => {
    renderSettings()
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '999' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => {
      const alert = screen.getAllByRole('alert').find(node => node.textContent)
      expect(alert).toBeTruthy()
      expect(alert!.textContent).toMatch(/Latitude must be a number between -90 and 90/i)
    })
  })
})

describe('Settings — embedded media preference', () => {
  it('shows no misleading off-state switch before the durable preference hydrates', () => {
    renderSettings({ disableEmbeddedMedia: null })
    expect(screen.queryByRole('switch', { name: 'Disable embedded media' })).toBeNull()
    expect(screen.getByRole('status', { name: 'Loading embedded media preference' })).toBeTruthy()
  })

  it('renders the exact accessible switch label, off by default, and applies a change immediately', () => {
    const onChange = vi.fn()
    renderSettings({ disableEmbeddedMedia: false, onDisableEmbeddedMediaChange: onChange })
    const toggle = screen.getByRole('switch', { name: 'Disable embedded media' })
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByText(/Direct media links remain available/i)).toBeTruthy()

    fireEvent.click(toggle)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('surfaces a persistence failure next to the restored control', () => {
    renderSettings({
      disableEmbeddedMedia: false,
      embeddedMediaPreferenceError: "Couldn't save this setting. Your previous choice was restored.",
    })
    const alert = screen.getAllByRole('alert').find(node => node.textContent)
    expect(alert?.textContent).toMatch(/previous choice was restored/i)
    expect(screen.getByRole('switch', { name: 'Disable embedded media' }).getAttribute('aria-checked')).toBe('false')
  })
})

describe('Settings — desktop/web side of the mobile-app gates (FR-12)', () => {
  it('file rows keep the Upload wording', () => {
    renderSettings()
    // Two file rows (eBird backup + ML export), both on the Upload copy.
    expect(screen.getAllByRole('button', { name: 'Upload file' })).toHaveLength(2)
    expect(screen.queryByText(/import file/i)).toBeNull()
  })
})

// The iOS side of the Settings platform wirings (mobile-app QA finding F8):
// these exercise the REAL component with isIOS() flipped, not the pure
// helpers — a lost isIOS() argument, an inverted gate, or a re-stranded
// RebuildCaches button fails here.
describe('Settings — iOS wirings (FR-12/FR-13, supportsAppRelaunch)', () => {
  beforeEach(() => {
    vi.mocked(isTauri).mockReturnValue(true)
    vi.mocked(isIOS).mockReturnValue(true)
  })

  it('file-row buttons carry the approved Import copy (fileRowButtonLabel wired through isIOS())', () => {
    renderSettings()
    expect(screen.getAllByRole('button', { name: 'Import file…' })).toHaveLength(2)
    expect(screen.queryByText(/upload file/i)).toBeNull()
  })

  it("Mechanism B ('dialog') routes the Import button to the native picker, and cancel is a clean no-op", async () => {
    iosImportState.mechanism = 'dialog'
    iosImportState.pickCsvViaDialog.mockResolvedValue(null) // user cancels
    renderSettings()
    fireEvent.click(screen.getAllByRole('button', { name: 'Import file…' })[0])
    await waitFor(() => expect(iosImportState.pickCsvViaDialog).toHaveBeenCalledTimes(1))
    // Clean no-op: the two always-mounted FileRow regions stay empty, and the
    // button returns to its idle label.
    expect(screen.queryAllByRole('alert').every(node => node.textContent === '')).toBe(true)
    expect(screen.getAllByRole('button', { name: 'Import file…' })).toHaveLength(2)
  })

  // android-release FR-29: a pick whose read fails names the file it carries; a
  // picker that fails to open has no file to name. Neither says "Upload".
  it.each([
    [Object.assign(new Error('read failed'), { filename: 'MyEBirdData.csv' }), unreadableFileMessage('MyEBirdData.csv')],
    [new Error('picker failed'), PICKER_FAILED_MESSAGE],
  ])("Mechanism B ('dialog'): a failed pick shows its own line (%s)", async (err, line) => {
    iosImportState.mechanism = 'dialog'
    iosImportState.pickCsvViaDialog.mockRejectedValue(err)
    renderSettings()
    fireEvent.click(screen.getAllByRole('button', { name: 'Import file…' })[0])
    await waitFor(() => expect(screen.queryAllByRole('alert').map(n => n.textContent).filter(Boolean)).toEqual([line]))
  })

  it("Mechanism A ('input') never calls the dialog picker", () => {
    renderSettings() // mechanism is 'input' (the shipped constant)
    fireEvent.click(screen.getAllByRole('button', { name: 'Import file…' })[0])
    expect(iosImportState.pickCsvViaDialog).not.toHaveBeenCalled()
  })

  it('Rebuild caches skips relaunch, shows the close-and-reopen copy, and never strands the button', async () => {
    // jsdom has no indexedDB; give the handler a fake that succeeds async.
    const deleteDatabase = vi.fn(() => {
      const req: { onsuccess?: () => void } = {}
      setTimeout(() => req.onsuccess?.(), 0)
      return req
    })
    vi.stubGlobal('indexedDB', { deleteDatabase })
    try {
      renderSettings()
      // iOS copy: no "& restart" promise, and the paragraph tells the user to
      // close and reopen instead.
      expect(screen.queryByRole('button', { name: 'Rebuild caches & restart' })).toBeNull()
      expect(screen.getByText(/close and reopen the app/i)).toBeTruthy()
      const btn = screen.getByRole('button', { name: 'Rebuild caches' })
      fireEvent.click(btn)
      await waitFor(() => {
        // Targets the region carrying the message rather than "the page's one
        // status region": Settings hosts several live regions (the Sharing row
        // added another), so a bare getByRole('status') was only ever
        // unambiguous by accident.
        const status = screen.getByText(/Caches cleared\. Close and reopen/i)
        expect(status.getAttribute('role')).toBe('status')
      })
      // Not stranded: the button is enabled again, and the desktop-only
      // process plugin was never touched.
      expect((screen.getByRole('button', { name: 'Rebuild caches' }) as HTMLButtonElement).disabled).toBe(false)
      expect(deleteDatabase).toHaveBeenCalledWith('snowraven-taxonomy')
      expect(relaunchMock).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
