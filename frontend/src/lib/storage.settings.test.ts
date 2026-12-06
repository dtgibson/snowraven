// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { storage } from './storage'
import { APP_REQUEST_HEADER, APP_REQUEST_HEADER_VALUE, APP_REQUEST_HEADERS } from './appRequestHeader'

afterEach(() => vi.unstubAllGlobals())

describe('WebStorage generic settings writes', () => {
  it('persists the raw boolean preference through the existing settings seam', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await storage.setSetting('disableEmbeddedMedia', true)

    expect(fetchMock).toHaveBeenCalledWith('/settings/disableEmbeddedMedia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [APP_REQUEST_HEADER]: APP_REQUEST_HEADER_VALUE },
      body: 'true',
    })
  })

  it('rejects a non-2xx save so Settings can roll back its displayed value', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503 })))
    await expect(storage.setSetting('disableEmbeddedMedia', true)).rejects.toThrow(/503/)
  })

  it('deletes through the same endpoint', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await storage.deleteSetting('exotic-provenance-v1')

    expect(fetchMock).toHaveBeenCalledWith('/settings/exotic-provenance-v1', { method: 'DELETE', headers: APP_REQUEST_HEADERS })
  })

  it('rejects a non-2xx DELETE, so a clear cannot report a document it did not remove', async () => {
    // The same reasoning as the save above, on the path that matters most: a
    // swallowed non-2xx here left a derived document on disk while the clear
    // path reported a completed Clear (clear-means-clear).
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })))
    await expect(storage.deleteSetting('exotic-provenance-v1')).rejects.toThrow(/500/)
  })
})

// first-run-setup-flow S-13. `setApiKey` discarded the response, so a key the
// backend refused (a 403 without the app header, a 413, a 500) was reported as
// saved by Settings, and would have been by the setup flow. It now rejects, and
// the message carries the status alone, never the value.
describe('WebStorage key saves reject a refused save', () => {
  const SENTINEL = 'sentinel-key-value-not-for-output'

  it('posts the value with the app header and resolves on a 2xx', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(storage.setApiKey('openweather', SENTINEL)).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith('/settings/keys/openweather', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [APP_REQUEST_HEADER]: APP_REQUEST_HEADER_VALUE },
      body: JSON.stringify({ value: SENTINEL }),
    })
  })

  it.each([403, 413, 500])('rejects a %i, naming the status and never the value', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status })))
    const err = await storage.setApiKey('ebird', SENTINEL).then(() => null, (e: unknown) => e as Error)
    expect(err).toBeInstanceOf(Error)
    expect(err!.message).toContain(String(status))
    expect(err!.message).not.toContain(SENTINEL)
  })
})

describe('WebStorage file status reads distinguish absence from failure', () => {
  it('returns the backend status when the request succeeds', async () => {
    const files = {
      ebird: { filename: 'MyEBirdData.csv', uploadedAt: '2026-09-08T12:00:00.000Z' },
      ml: null,
    }
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => files,
    })))

    await expect(storage.getFilesStatus()).resolves.toEqual(files)
  })

  it.each([400, 500, 503])('rejects a %i response instead of reporting that no files are stored', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status })))

    await expect(storage.getFilesStatus()).rejects.toThrow(String(status))
  })
})

// ml-export-hardening. `deleteSetting` gained the check above in v1.0.14; its two
// siblings on the FILE endpoints did not, and that is where it was doing the most
// damage. The backend has capped uploads at 50 MB all along and answers 413 over
// it, and 400 on a non-.csv name -- and `writeFile` discarded the response, so on
// web and Pi, THE ONLY PLATFORMS THAT EVER RAN THAT CAP, an over-cap upload
// reported success while the slot still held the old file (or nothing). The cap was
// not enforced end to end anywhere.
describe('WebStorage file writes report what the backend actually did', () => {
  const CSV = 'Submission ID,Common Name,Date\nS1,American Robin,2024-05-01\n'

  it('posts the file as multipart form data', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await storage.writeFile('ebird', CSV, 'MyEBirdData.csv')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/settings/files/ebird')
    expect(init.method).toBe('POST')
    expect(init.body).toBeInstanceOf(FormData)
  })

  it('rejects the 413 the backend answers over its 50 MB cap', async () => {
    // THE ONE THAT WAS SWALLOWED. Settings' catch turns this into a visible upload
    // failure instead of a completed save over an unchanged slot.
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 413 })))
    await expect(storage.writeFile('ml', CSV, 'ML__2024_abc.csv')).rejects.toThrow(/413/)
  })

  it.each([400, 500, 503])('rejects a %i on a file save', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status })))
    await expect(storage.writeFile('ebird', CSV, 'MyEBirdData.csv')).rejects.toThrow(String(status))
  })

  it('deletes through the file endpoint', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await storage.deleteFile('ml')

    expect(fetchMock).toHaveBeenCalledWith('/settings/files/ml', { method: 'DELETE', headers: APP_REQUEST_HEADERS })
  })

  it.each([500, 503])('rejects a %i DELETE, so a clear cannot report a file it did not remove', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status })))
    await expect(storage.deleteFile('ebird')).rejects.toThrow(String(status))
  })

  it('treats 404 on a delete as done, because it IS done', async () => {
    // The backend answers 404 when no file is stored, which is the state the caller
    // asked for. Raising it would put "Delete failed. Please try again." over a row
    // that is already empty and a button the user can no longer press -- the exact
    // message v1.0.14 removed from the clear path one method above this one.
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })))
    await expect(storage.deleteFile('ebird')).resolves.toBeUndefined()
  })
})

// upload-origin-table-wrap-copy (decisions.md 4). The backend refuses a POST or
// DELETE that a browser sends without the app's header, before routing, so a
// WebStorage write that leaves it off fails in EVERY browser. One row per
// write method, every one the class has; the reads need no header.
describe('every WebStorage write carries the app request header', () => {
  const WRITES: Array<[string, () => Promise<unknown>]> = [
    ['setApiKey', () => storage.setApiKey('ebird', 'k')],
    ['deleteApiKey', () => storage.deleteApiKey('ebird')],
    ['setSetting', () => storage.setSetting('theme', 'dark')],
    ['deleteSetting', () => storage.deleteSetting('theme')],
    ['writeFile', () => storage.writeFile('ebird', 'a,b\n', 'MyEBirdData.csv')],
    ['deleteFile', () => storage.deleteFile('ml')],
    ['writeBarChartFile', () => storage.writeBarChartFile('US-CA-001', 'x', 'a.txt')],
    ['deleteBarChartFile', () => storage.deleteBarChartFile('US-CA-001')],
    ['deleteAllBarChartFiles', () => storage.deleteAllBarChartFiles()],
    ['setStyleBlob (through setSetting)', () => storage.setStyleBlob('light', {} as never)],
    ['setReplayStore (through setSetting)', () => storage.setReplayStore({} as never)],
    ['setCountyDayObsStore (through setSetting)', () => storage.setCountyDayObsStore({})],
    ['deleteCountyDayObsStore (through deleteSetting)', () => storage.deleteCountyDayObsStore()],
  ]

  it.each(WRITES)('%s', async (_name, write) => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }))
    vi.stubGlobal('fetch', fetchMock)
    await write()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.method).toMatch(/^(POST|DELETE)$/)
    expect(new Headers(init.headers).get(APP_REQUEST_HEADER)).toBe(APP_REQUEST_HEADER_VALUE)
  })
})
