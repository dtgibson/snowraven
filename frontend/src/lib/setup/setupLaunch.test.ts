// The launch decision and its marker (first-run-setup-flow schema.md sections
// 1 and 2; QA-01 to QA-06, QA-14).

import { beforeEach, describe, expect, it, vi } from 'vitest'

const storageMock = vi.hoisted(() => ({
  getApiKey: vi.fn(),
  getFilesStatus: vi.fn(),
  getSetting: vi.fn(),
  setSetting: vi.fn(),
}))
vi.mock('../storage', () => ({ storage: storageMock }))

import {
  SETUP_SEEN_KEY, decideSetupLaunch, markSetupSeen, readSetupLaunch, readSetupSeen,
  type FilesRead, type KeysRead,
} from './setupLaunch'
import { stripComments, strippedShippedSources } from '../../test/sourceScan'

beforeEach(() => {
  vi.resetAllMocks()
  storageMock.getApiKey.mockResolvedValue(null)
  storageMock.getFilesStatus.mockResolvedValue({ ebird: null, ml: null })
  storageMock.getSetting.mockResolvedValue(null)
  storageMock.setSetting.mockResolvedValue(undefined)
})

describe('decideSetupLaunch: the full product of its three inputs', () => {
  const keysReads: KeysRead[] = [
    { ok: false },
    ...[false, true].flatMap(ebird => [false, true].map(openweather => ({ ok: true as const, ebird, openweather }))),
  ]
  const filesReads: FilesRead[] = [
    { ok: false },
    ...[false, true].flatMap(ebird => [false, true].map(ml => ({ ok: true as const, ebird, ml }))),
  ]

  it('opens for exactly one cell: both reads answered with nothing, and no marker', () => {
    const open: string[] = []
    let cells = 0
    for (const k of keysReads) for (const f of filesReads) for (const seen of [false, true]) {
      cells++
      if (decideSetupLaunch(k, f, seen) === 'open') open.push(JSON.stringify([k, f, seen]))
    }
    expect(cells).toBe(5 * 5 * 2)
    expect(open).toEqual([JSON.stringify([
      { ok: true, ebird: false, openweather: false },
      { ok: true, ebird: false, ml: false },
      false,
    ])])
  })
})

describe('readSetupSeen: only the value true is the marker', () => {
  it.each([
    [true, true],
    [false, false], [null, false], [undefined, false],
    ['true', false], ['yes', false], [1, false], [0, false],
    [{}, false], [{ seen: true }, false], [[true], false],
  ])('%j reads as %s', (raw, expected) => {
    expect(readSetupSeen(raw)).toBe(expected)
  })
})

describe('the marker', () => {
  it('markSetupSeen writes exactly true under the one key', async () => {
    await markSetupSeen()
    expect(storageMock.setSetting).toHaveBeenCalledTimes(1)
    expect(storageMock.setSetting).toHaveBeenCalledWith('welcomeSeen', true)
    expect(SETUP_SEEN_KEY).toBe('welcomeSeen')
  })

  it('a failed write resolves and shows nothing', async () => {
    storageMock.setSetting.mockRejectedValue(new Error('500'))
    await expect(markSetupSeen()).resolves.toBeUndefined()
  })

  it('the key is spelled in one shipped file, comments aside (the strip proven)', () => {
    expect(stripComments("// 'welcomeSeen' only here\nconst a = 1", false)).not.toContain('welcomeSeen')
    const spelled = [...strippedShippedSources()].filter(([, src]) => src.includes("'welcomeSeen'")).map(([rel]) => rel)
    expect(spelled).toEqual(['lib/setup/setupLaunch.ts'])
  })
})

describe('readSetupLaunch: the four reads, each settled on its own', () => {
  it('a fresh install opens, and the reads are exactly the four the launch made before', async () => {
    expect(await readSetupLaunch()).toBe('open')
    expect(storageMock.getApiKey.mock.calls).toEqual([['ebird'], ['openweather']])
    expect(storageMock.getFilesStatus).toHaveBeenCalledTimes(1)
    expect(storageMock.getSetting.mock.calls).toEqual([['welcomeSeen']])
  })

  it('a rejected file-status read is unknown, never empty: closed (FR-04)', async () => {
    storageMock.getFilesStatus.mockRejectedValue(new Error('unreadable'))
    expect(await readSetupLaunch()).toBe('stay-closed')
  })

  it('a rejected key read is unknown: closed, even with the other key read answering no key', async () => {
    storageMock.getApiKey.mockImplementation(async (slot: string) => {
      if (slot === 'openweather') throw new Error('unreadable')
      return null
    })
    expect(await readSetupLaunch()).toBe('stay-closed')
  })

  it('a failed marker read reads as absent (the seam answers null for both)', async () => {
    storageMock.getSetting.mockRejectedValue(new Error('500'))
    expect(await readSetupLaunch()).toBe('open')
  })

  it('a key, a file, or the marker keeps it closed', async () => {
    storageMock.getApiKey.mockImplementation(async (slot: string) => (slot === 'openweather' ? 'k' : null))
    expect(await readSetupLaunch()).toBe('stay-closed')
    storageMock.getApiKey.mockResolvedValue(null)
    storageMock.getFilesStatus.mockResolvedValue({ ebird: null, ml: { filename: 'ML.csv', uploadedAt: '2026-01-01T00:00:00.000Z' } })
    expect(await readSetupLaunch()).toBe('stay-closed')
    storageMock.getFilesStatus.mockResolvedValue({ ebird: null, ml: null })
    storageMock.getSetting.mockResolvedValue(true)
    expect(await readSetupLaunch()).toBe('stay-closed')
    storageMock.getSetting.mockResolvedValue('true')
    expect(await readSetupLaunch()).toBe('open')
  })
})
