// The order contract of the one key save (first-run-setup-flow schema.md
// section 12, FR-58, FR-60): every seam mocked into one call log, and a
// sentinel value searched for in every result and every logged argument but
// the write's own.

import { beforeEach, describe, expect, it, vi } from 'vitest'

const SENTINEL = 'sentinel-key-value-not-for-output'
const log: string[] = []
const state = vi.hoisted(() => ({
  showSync: false,
  ics: { deviceId: null as string | null, deviceLabel: '', platform: null as null | 'mac' | 'iphone' | 'ipad', keySyncEnabled: false },
  writeRejects: false,
  writes: [] as unknown[][],
}))

vi.mock('./storage', () => ({
  storage: {
    setApiKey: vi.fn(async (...args: unknown[]) => {
      state.writes.push(args)
      log.push(`setApiKey:${String(args[0])}`)
      if (state.writeRejects) throw new Error('refused (403)')
    }),
  },
}))
vi.mock('./platformGates', () => ({ showICloudSync: () => state.showSync }))
vi.mock('./icloud/icloudState', () => ({
  getICloudState: () => state.ics,
  icloudActions: { keySaved: (slot: string) => log.push(`keySaved:${slot}`) },
}))
vi.mock('./networkCache', () => ({ clearNetworkCache: () => log.push('clearNetworkCache') }))
vi.mock('./hotspotSet', () => ({ invalidateHotspotSet: () => log.push('invalidateHotspotSet') }))
vi.mock('./keysChanged', () => ({ notifyKeysChanged: () => log.push('notifyKeysChanged') }))

import { KEY_NOT_SAVED_MESSAGE, saveApiKey } from './apiKeySave'

beforeEach(() => {
  log.length = 0
  state.showSync = false
  state.ics = { deviceId: null, deviceLabel: '', platform: null, keySyncEnabled: false }
  state.writeRejects = false
  state.writes = []
})

describe('the order is the contract', () => {
  it('an eBird key: trimmed write, both cache resets, one signal, in that order', async () => {
    expect(await saveApiKey('ebird', `  ${SENTINEL}\n`)).toEqual({ kind: 'saved' })
    expect(log).toEqual(['setApiKey:ebird', 'clearNetworkCache', 'invalidateHotspotSet', 'notifyKeysChanged'])
    expect(state.writes).toEqual([['ebird', SENTINEL, undefined]])
  })

  it('an OpenWeather key resets no eBird cache', async () => {
    await saveApiKey('openweather', SENTINEL)
    expect(log).toEqual(['setApiKey:openweather', 'notifyKeysChanged'])
  })

  it('whitespace alone is empty: nothing written, nothing cleared, no signal', async () => {
    for (const raw of ['', '   ', '\n\t ']) {
      expect(await saveApiKey('ebird', raw)).toEqual({ kind: 'empty' })
    }
    expect(log).toEqual([])
  })

  it('a refused write is not-saved with the fixed line, and nothing after it runs', async () => {
    state.writeRejects = true
    expect(await saveApiKey('ebird', SENTINEL)).toEqual({ kind: 'not-saved', line: KEY_NOT_SAVED_MESSAGE })
    expect(log).toEqual(['setApiKey:ebird'])
  })
})

describe('the origin and the iCloud notice (icloud-api-key-sync FR-12, FR-27)', () => {
  it('stamps this device wherever showICloudSync() holds and a device id exists, switch on or off', async () => {
    state.showSync = true
    state.ics = { deviceId: 'c'.repeat(32), deviceLabel: '', platform: 'ipad', keySyncEnabled: false }
    await saveApiKey('ebird', SENTINEL)
    expect(state.writes[0][2]).toEqual({ deviceId: 'c'.repeat(32), label: 'iPad', platform: 'ipad' })
    expect(log).not.toContain('keySaved:ebird')
  })

  it('tells the controller after the write and the resets, before the signal, only with Sync API keys on', async () => {
    state.showSync = true
    state.ics = { deviceId: 'd'.repeat(32), deviceLabel: 'Desk', platform: 'mac', keySyncEnabled: true }
    await saveApiKey('ebird', SENTINEL)
    expect(log).toEqual(['setApiKey:ebird', 'clearNetworkCache', 'invalidateHotspotSet', 'keySaved:ebird', 'notifyKeysChanged'])
    expect(state.writes[0][2]).toEqual({ deviceId: 'd'.repeat(32), label: 'Desk', platform: 'mac' })
  })

  it('no origin and no notice where showICloudSync() is false, whatever the store holds', async () => {
    state.showSync = false
    state.ics = { deviceId: 'e'.repeat(32), deviceLabel: 'Desk', platform: 'mac', keySyncEnabled: true }
    await saveApiKey('openweather', SENTINEL)
    expect(state.writes[0][2]).toBeUndefined()
    expect(log).not.toContain('keySaved:openweather')
  })

  it('no origin without a device id', async () => {
    state.showSync = true
    state.ics = { deviceId: null, deviceLabel: '', platform: 'mac', keySyncEnabled: false }
    await saveApiKey('ebird', SENTINEL)
    expect(state.writes[0][2]).toBeUndefined()
  })
})

describe('the key goes nowhere but the write (FR-60)', () => {
  it('no result, and no logged step but the write, carries the value', async () => {
    const results = [await saveApiKey('ebird', SENTINEL)]
    state.writeRejects = true
    results.push(await saveApiKey('openweather', SENTINEL))
    expect(JSON.stringify(results)).not.toContain(SENTINEL)
    expect(log.join('\n')).not.toContain(SENTINEL)
  })
})
