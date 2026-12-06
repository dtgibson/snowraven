// The order contract of the one data-file import (first-run-setup-flow
// schema.md section 5): every seam is mocked into one call log, so a step out
// of order, a step missing, or a step that runs after a refusal is a red row.

import { beforeEach, describe, expect, it, vi } from 'vitest'

const log: string[] = []
const state = vi.hoisted(() => ({
  showSync: false,
  ics: { syncEnabled: false, deviceId: null as string | null, deviceLabel: '', platform: null as null | 'mac' | 'iphone' | 'ipad' },
  writeRejects: false,
  statusRejects: false,
  nameRefusal: null as string | null,
  sizeRefusal: null as string | null,
  contentRefusal: null as string | null,
}))

vi.mock('./storage', () => ({
  storage: {
    writeFile: vi.fn(async (...args: unknown[]) => {
      log.push(`writeFile:${JSON.stringify(args)}`)
      if (state.writeRejects) throw new Error('disk full')
    }),
    getFilesStatus: vi.fn(async () => {
      log.push('getFilesStatus')
      if (state.statusRejects) throw new Error('unreadable')
      return { ebird: { filename: 'a.csv', uploadedAt: '2026-01-01T00:00:00.000Z' }, ml: null }
    }),
  },
}))
vi.mock('./platformGates', () => ({ showICloudSync: () => state.showSync }))
vi.mock('./icloud/icloudState', () => ({
  getICloudState: () => state.ics,
  icloudActions: { fileSaved: (slot: string) => log.push(`fileSaved:${slot}`) },
}))
vi.mock('./uploadGuard', () => ({
  refuseByFilename: (name: string) => { log.push(`refuseByFilename:${name}`); return state.nameRefusal },
  refuseBySize: (n: number, slot: string) => { log.push(`refuseBySize:${n}:${slot}`); return state.sizeRefusal },
  refuseByContent: (slot: string) => { log.push(`refuseByContent:${slot}`); return state.contentRefusal },
  unreadableFileMessage: (f: string) => `unreadable ${f}`,
  fileNotSavedMessage: (f: string) => `not saved ${f}`,
  PICKER_FAILED_MESSAGE: 'picker failed',
}))
vi.mock('./importMechanism', () => ({ pickCsvViaDialog: vi.fn() }))
vi.mock('./observationsCache', () => ({ clearEbirdObservationsCache: () => log.push('clearEbird') }))
vi.mock('./mlExportCache', () => ({ clearMLExportCache: () => log.push('clearML') }))
vi.mock('./hotspotSet', () => ({ invalidateHotspotSet: () => log.push('invalidateHotspotSet') }))
vi.mock('./filesChanged', () => ({ notifyFilesChanged: () => log.push('notifyFilesChanged') }))

import { importDataFile, importPickedFile, importViaNativePicker } from './dataFileImport'
import { pickCsvViaDialog } from './importMechanism'

const content = () => { log.push('getContent'); return Promise.resolve('Submission ID,Common Name\n') }

beforeEach(() => {
  log.length = 0
  state.showSync = false
  state.ics = { syncEnabled: false, deviceId: null, deviceLabel: '', platform: null }
  state.writeRejects = false
  state.statusRejects = false
  state.nameRefusal = null
  state.sizeRefusal = null
  state.contentRefusal = null
})

describe('the order is the contract', () => {
  it('an accepted eBird backup runs every step in order and fires the signal once', async () => {
    const r = await importDataFile('ebird', 'MyEBirdData.csv', content, 120)
    expect(r.kind).toBe('saved')
    expect(log).toEqual([
      'refuseByFilename:MyEBirdData.csv',
      'refuseBySize:120:ebird',
      'getContent',
      'refuseByContent:ebird',
      `writeFile:${JSON.stringify(['ebird', 'Submission ID,Common Name\n', 'MyEBirdData.csv', undefined])}`,
      'clearEbird',
      'invalidateHotspotSet',
      'getFilesStatus',
      'notifyFilesChanged',
    ])
  })

  it('an accepted ML export resets only its own cache, and a path with no size skips the size check', async () => {
    await importDataFile('ml', 'ML.csv', content)
    expect(log.filter(l => l.startsWith('refuseBySize'))).toEqual([])
    expect(log).toContain('clearML')
    expect(log).not.toContain('clearEbird')
    expect(log.filter(l => l === 'notifyFilesChanged')).toHaveLength(1)
  })

  it('with sync on, the origin comes from the store snapshot at call time and the upload notice follows the status read', async () => {
    state.showSync = true
    state.ics = { syncEnabled: true, deviceId: 'a'.repeat(32), deviceLabel: '', platform: 'iphone' }
    await importDataFile('ebird', 'x.csv', content)
    const write = log.find(l => l.startsWith('writeFile:'))!
    expect(JSON.parse(write.slice('writeFile:'.length))[3]).toEqual({ deviceId: 'a'.repeat(32), label: 'iPhone', platform: 'iphone' })
    expect(log.slice(-3)).toEqual(['getFilesStatus', 'fileSaved:ebird', 'notifyFilesChanged'])
  })

  it('no origin where showICloudSync() is false, even with sync on in the store', async () => {
    state.showSync = false
    state.ics = { syncEnabled: true, deviceId: 'b'.repeat(32), deviceLabel: 'Desk', platform: 'mac' }
    await importDataFile('ebird', 'x.csv', content)
    expect(log).not.toContain('fileSaved:ebird')
    // JSON carries an undefined array member as null.
    expect(JSON.parse(log.find(l => l.startsWith('writeFile:'))!.slice(10))[3]).toBeNull()
  })
})

describe('a refusal or failure stores nothing, resets nothing and fires nothing', () => {
  const quiet = () => {
    expect(log.some(l => l.startsWith('writeFile'))).toBe(false)
    expect(log).not.toContain('notifyFilesChanged')
    expect(log).not.toContain('clearEbird')
    expect(log).not.toContain('invalidateHotspotSet')
  }

  it('a name refusal reads no byte', async () => {
    state.nameRefusal = 'Only .csv files are accepted.'
    expect(await importDataFile('ebird', 'x.zip', content, 10)).toEqual({ kind: 'refused', line: 'Only .csv files are accepted.' })
    expect(log).toEqual(['refuseByFilename:x.zip'])
  })

  it('a size refusal reads no byte', async () => {
    state.sizeRefusal = 'too big'
    expect(await importDataFile('ml', 'x.csv', content, 10)).toEqual({ kind: 'refused', line: 'too big' })
    expect(log).not.toContain('getContent')
    quiet()
  })

  it('an unreadable file is unreadable, naming the file', async () => {
    expect(await importDataFile('ebird', 'gone.csv', () => Promise.reject(new Error('io')))).toEqual({ kind: 'unreadable', line: 'unreadable gone.csv' })
    quiet()
  })

  it('a content refusal writes nothing', async () => {
    state.contentRefusal = 'wrong export'
    expect(await importDataFile('ml', 'x.csv', content)).toEqual({ kind: 'refused', line: 'wrong export' })
    quiet()
  })

  it('a failed write is not-saved, naming the file', async () => {
    state.writeRejects = true
    expect(await importDataFile('ebird', 'x.csv', content)).toEqual({ kind: 'not-saved', line: 'not saved x.csv' })
    expect(log).not.toContain('notifyFilesChanged')
    expect(log).not.toContain('clearEbird')
  })

  it('a status re-read that fails after a good write is still saved, with files null, and still signals', async () => {
    state.statusRejects = true
    expect(await importDataFile('ebird', 'x.csv', content)).toEqual({ kind: 'saved', files: null })
    expect(log.filter(l => l === 'notifyFilesChanged')).toHaveLength(1)
  })
})

describe('the two ways of choosing a file', () => {
  it('importPickedFile passes the File size and reads its text', async () => {
    const file = new File(['Submission ID\n'], 'a.csv')
    await importPickedFile('ebird', file)
    expect(log[1]).toBe(`refuseBySize:${file.size}:ebird`)
  })

  it('the native picker: cancelled, picker failed, a failed read naming the file, and a pick that imports', async () => {
    vi.mocked(pickCsvViaDialog).mockResolvedValueOnce(null)
    expect(await importViaNativePicker('ebird')).toEqual({ kind: 'cancelled' })
    vi.mocked(pickCsvViaDialog).mockRejectedValueOnce(new Error('no'))
    expect(await importViaNativePicker('ebird')).toEqual({ kind: 'picker-failed', line: 'picker failed' })
    vi.mocked(pickCsvViaDialog).mockRejectedValueOnce(Object.assign(new Error('read'), { filename: 'p.csv' }))
    expect(await importViaNativePicker('ebird')).toEqual({ kind: 'unreadable', line: 'unreadable p.csv' })
    expect(log).toEqual([])
    vi.mocked(pickCsvViaDialog).mockResolvedValueOnce({ filename: 'p.csv', content: 'Submission ID\n' })
    expect((await importViaNativePicker('ebird')).kind).toBe('saved')
    expect(log.filter(l => l.startsWith('refuseBySize'))).toEqual([])
  })
})
