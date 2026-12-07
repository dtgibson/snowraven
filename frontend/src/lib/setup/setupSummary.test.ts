// @vitest-environment jsdom
// The readings as tables (first-run-setup-flow schema.md section 3; QA-75,
// QA-76, QA-80, QA-90, QA-98). Every table is built by walking the full
// product of a function's inputs, never typed cell by cell, and each expected
// answer is derived from section 3's ordered rows written out here, so a
// change to the module's order turns cells red. The words a reading carries
// are compared to the icloudCopy.ts and location.ts constants they come from.

import { describe, expect, it } from 'vitest'
import type { ICloudState, KeySlotState, SlotState, Availability } from '../icloud/icloudState'
import { BUTTONS, CHECK_FAILED_SUFFIX, KEY_STATE_LABELS, STATE_LABELS } from '../icloud/icloudCopy'
import { describeLocationError, type LocationError, type LocationPermission, type LocationPermissionOutcome } from '../location'
import {
  detourActionShown, essentialsStatement, fileLineShown, fileReading, icloudSyncOfferable, itemReading, keyLineShown,
  keyReading, keySyncOfferable, keySyncYesOperable, locationReading, readingTone, STILL_IMPORTING,
  type ItemReading, type SetupStatus,
} from './setupSummary'
import type { SetupItemId } from './setupSteps'
import { LOCATION_STILL_WAITING } from './setupFlowCopy'
import { fileMeta, icsState, setupStatus } from '../../test/setupStepHarness'

const SLOT_STATES: SlotState[] = ['up-to-date', 'uploading', 'downloading', 'in-icloud-not-downloaded', 'waiting-to-upload', 'unavailable', 'off', 'error']
const KEY_SLOT_STATES: KeySlotState[] = ['up-to-date', 'syncing', 'waiting-to-upload', 'unavailable', 'off', 'error']
const AVAILABILITIES: Availability[] = ['unknown', 'available', 'not-signed-in', 'drive-off-or-unauthorized', 'build-cannot-use-icloud']
const BOOLS = [false, true] as const

function product<T extends Record<string, readonly unknown[]>>(axes: T): { [K in keyof T]: T[K][number] }[] {
  let out: Record<string, unknown>[] = [{}]
  for (const [k, values] of Object.entries(axes)) {
    out = out.flatMap(row => values.map(v => ({ ...row, [k]: v })))
  }
  return out as { [K in keyof T]: T[K][number] }[]
}

// -- fileReading --

type Stored = 'stored' | 'absent' | 'unreadable'
const FILE_AXES = {
  stored: ['stored', 'absent', 'unreadable'] as Stored[],
  importing: BOOLS,
  icloudShown: BOOLS,
  syncEnabled: BOOLS,
  view: [null, ...SLOT_STATES] as (SlotState | null)[],
  checking: BOOLS,
  checkFailed: BOOLS,
}
type FileCell = ReturnType<typeof product<typeof FILE_AXES>>[number]

function fileStatus(c: FileCell): SetupStatus {
  return setupStatus({
    files: c.stored === 'unreadable' ? null : { ebird: c.stored === 'stored' ? fileMeta('MyEBirdData.csv') : null, ml: null },
    importing: c.importing ? { ebird: true } : {},
    icloudShown: c.icloudShown,
    ics: icsState({
      availability: 'available',
      syncEnabled: c.syncEnabled,
      checking: c.checking,
      checkFailed: c.checkFailed,
      slots: { ebird: c.view ? { state: c.view, fromThisDevice: false } : null, ml: null },
    }),
  })
}

/** Section 3's rows for a file, in order. */
function expectedFile(c: FileCell): ItemReading {
  if (c.stored === 'stored') return { state: 'in-place' }
  if (c.importing) return { state: 'arriving', words: STILL_IMPORTING, importing: true }
  if (c.stored === 'unreadable') return { state: 'not-known' }
  if (c.icloudShown && c.syncEnabled) {
    if (c.view === 'downloading' || c.view === 'in-icloud-not-downloaded') return { state: 'arriving', words: STATE_LABELS[c.view] }
    if (c.checking) return { state: 'arriving', words: BUTTONS.checking }
    if (c.checkFailed) return { state: 'not-known', words: CHECK_FAILED_SUFFIX }
  }
  return { state: 'not-in-place' }
}

describe('fileReading over the full product of its inputs', () => {
  const cells = product(FILE_AXES)

  it('walks every cell (3 x 2 x 2 x 2 x 9 x 2 x 2)', () => {
    expect(cells.length).toBe(3 * 2 * 2 * 2 * 9 * 2 * 2)
  })

  it('every cell equals section 3\'s ordered rows', () => {
    for (const c of cells) expect(fileReading('ebird', fileStatus(c)), JSON.stringify(c)).toEqual(expectedFile(c))
  })

  it('not-in-place never where the file may be arriving or its status is unknown', () => {
    let notInPlace = 0
    for (const c of cells) {
      const mayArriveOrUnknown = c.importing || c.stored === 'unreadable'
        || (c.icloudShown && c.syncEnabled && (c.view === 'downloading' || c.view === 'in-icloud-not-downloaded' || c.checking || c.checkFailed))
      const r = fileReading('ebird', fileStatus(c))
      if (c.stored !== 'stored' && mayArriveOrUnknown) expect(r.state, JSON.stringify(c)).not.toBe('not-in-place')
      if (r.state === 'not-in-place') notInPlace++
    }
    expect(notInPlace).toBeGreaterThan(0)
  })

  it('every way into the arriving state reads as arriving or not known, never missing', () => {
    const syncOn = (ics: Partial<ICloudState>) => setupStatus({ icloudShown: true, ics: icsState({ availability: 'available', syncEnabled: true, ...ics }) })
    const ways: Record<string, SetupStatus> = {
      'the yes just pressed (the check it started is in flight)': syncOn({ checking: true }),
      'a download in progress': syncOn({ slots: { ebird: { state: 'downloading', fromThisDevice: false }, ml: null } }),
      'a copy in iCloud not yet downloaded': syncOn({ slots: { ebird: { state: 'in-icloud-not-downloaded', fromThisDevice: false }, ml: null } }),
      'a re-run on a device with sync already on, mid-check': syncOn({ checking: true, slots: { ebird: { state: 'up-to-date', fromThisDevice: true }, ml: null } }),
      'a check that could not reach iCloud': syncOn({ checkFailed: true }),
      'an import begun in this run': setupStatus({ importing: { ebird: true } }),
    }
    for (const [name, s] of Object.entries(ways)) {
      expect(['arriving', 'not-known'], name).toContain(fileReading('ebird', s).state)
    }
  })

  it('reads its own slot only: the other slot\'s view and import leave it alone', () => {
    const s = setupStatus({
      importing: { ml: true },
      icloudShown: true,
      ics: icsState({ availability: 'available', syncEnabled: true, slots: { ebird: null, ml: { state: 'downloading', fromThisDevice: false } } }),
    })
    expect(fileReading('ebird', s)).toEqual({ state: 'not-in-place' })
    expect(fileReading('ml', s).state).toBe('arriving')
  })
})

// -- keyReading --

const KEY_AXES = {
  stored: ['stored', 'absent', 'unreadable'] as Stored[],
  icloudShown: BOOLS,
  syncEnabled: BOOLS,
  keySyncEnabled: BOOLS,
  view: [null, ...KEY_SLOT_STATES] as (KeySlotState | null)[],
  checking: BOOLS,
  checkFailed: BOOLS,
}
type KeyCell = ReturnType<typeof product<typeof KEY_AXES>>[number]

function keyStatus(c: KeyCell): SetupStatus {
  return setupStatus({
    keys: c.stored === 'unreadable' ? null : { ebird: c.stored === 'stored', openweather: false },
    icloudShown: c.icloudShown,
    ics: icsState({
      availability: 'available',
      syncEnabled: c.syncEnabled,
      keySyncEnabled: c.keySyncEnabled,
      checking: c.checking,
      checkFailed: c.checkFailed,
      keySlots: { ebird: c.view ? { state: c.view, fromThisDevice: false } : null, openweather: null },
    }),
  })
}

function expectedKey(c: KeyCell): ItemReading {
  if (c.stored === 'stored') return { state: 'in-place' }
  if (c.stored === 'unreadable') return { state: 'not-known' }
  if (c.icloudShown && c.syncEnabled && c.keySyncEnabled) {
    if (c.view === 'syncing') return { state: 'arriving', words: KEY_STATE_LABELS.syncing }
    if (c.checking) return { state: 'arriving', words: BUTTONS.checking }
    if (c.checkFailed) return { state: 'not-known', words: CHECK_FAILED_SUFFIX }
  }
  return { state: 'not-in-place' }
}

describe('keyReading over the full product of its inputs', () => {
  const cells = product(KEY_AXES)

  it('walks every cell', () => {
    expect(cells.length).toBe(3 * 2 * 2 * 2 * 7 * 2 * 2)
  })

  it('every cell equals section 3\'s ordered rows', () => {
    for (const c of cells) expect(keyReading('ebird', keyStatus(c)), JSON.stringify(c)).toEqual(expectedKey(c))
  })

  it('is only ever arriving where Sync API keys is on', () => {
    let arriving = 0
    for (const c of cells) {
      const r = keyReading('ebird', keyStatus(c))
      if (r.state === 'arriving') {
        arriving++
        expect(c.icloudShown && c.syncEnabled && c.keySyncEnabled, JSON.stringify(c)).toBe(true)
      }
    }
    expect(arriving).toBeGreaterThan(0)
  })

  it('never carries a key value: a reading has no field beyond its state and words', () => {
    for (const c of cells) {
      const r = keyReading('ebird', keyStatus(c)) as Record<string, unknown>
      for (const k of Object.keys(r)) expect(['state', 'words']).toContain(k)
    }
  })
})

// -- essentialsStatement --

type Ess = 'in' | 'out' | 'arriving' | 'unreadable'
const ESS: Ess[] = ['in', 'out', 'arriving', 'unreadable']

function essentialsCell(backup: Ess, key: Ess): SetupStatus {
  const anyArriving = backup === 'arriving' || key === 'arriving'
  return setupStatus({
    files: backup === 'unreadable' ? null : { ebird: backup === 'in' ? fileMeta('MyEBirdData.csv') : null, ml: null },
    keys: key === 'unreadable' ? null : { ebird: key === 'in', openweather: false },
    icloudShown: anyArriving,
    ics: icsState({
      availability: 'available',
      syncEnabled: anyArriving,
      keySyncEnabled: key === 'arriving',
      slots: { ebird: backup === 'arriving' ? { state: 'downloading', fromThisDevice: false } : null, ml: null },
      keySlots: { ebird: key === 'arriving' ? { state: 'syncing', fromThisDevice: false } : null, openweather: null },
    }),
  })
}

describe('essentialsStatement', () => {
  it('over every combination of the two essentials in, out, arriving and unreadable', () => {
    const lists = (e: Ess, id: SetupItemId) => ({
      inPlace: e === 'in' ? [id] : [], missing: e === 'out' ? [id] : [], unsettled: e === 'arriving' || e === 'unreadable' ? [id] : [],
    })
    for (const backup of ESS) {
      for (const key of ESS) {
        const b = lists(backup, 'ebird-backup')
        const k = lists(key, 'ebird-key')
        expect(essentialsStatement(essentialsCell(backup, key)), `${backup}/${key}`).toEqual({
          inPlace: [...b.inPlace, ...k.inPlace],
          missing: [...b.missing, ...k.missing],
          unsettled: [...b.unsettled, ...k.unsettled],
        })
      }
    }
  })

  it('an essential is named missing only when its own reading is not-in-place', () => {
    for (const backup of ESS) {
      for (const key of ESS) {
        const s = essentialsCell(backup, key)
        for (const id of essentialsStatement(s).missing) expect(itemReading(id, s).state).toBe('not-in-place')
      }
    }
  })
})

// -- locationReading --

const FAILURES: LocationError[] = [{ code: 'timeout' }, { code: 'unavailable', platform: 'tauri' }, { code: 'unavailable' }, { code: 'insecure-context' }]
const READS: (LocationPermission | null)[] = [null, 'granted', 'refused', 'ask', 'unknown']
const RUNS: (LocationPermissionOutcome | null)[] = [null, 'granted', 'refused', ...FAILURES.map(f => ({ failed: f }))]

describe('locationReading over the full product of its three inputs (QA-98)', () => {
  it('each cell equals section 3\'s rows, tried in order', () => {
    let n = 0
    for (const read of READS) {
      for (const run of RUNS) {
        for (const pending of BOOLS) {
          n++
          let expected: ItemReading
          if (pending) expected = { state: 'not-known', words: LOCATION_STILL_WAITING }
          else if (read === 'granted' || run === 'granted') expected = { state: 'in-place' }
          else if (read === 'refused' || run === 'refused') expected = { state: 'not-in-place' }
          else if (run !== null && typeof run === 'object') expected = { state: 'not-known', words: describeLocationError(run.failed) }
          else expected = { state: 'not-asked' }
          expect(locationReading(read, run, pending), JSON.stringify({ read, run, pending })).toEqual(expected)
        }
      }
    }
    expect(n).toBe(READS.length * RUNS.length * 2)
  })

  it('a fix that failed with the permission read as allowed reads as allowed (S-11)', () => {
    expect(locationReading('granted', { failed: { code: 'timeout' } }, false)).toEqual({ state: 'in-place' })
  })

  it('a failure that is not a refusal is never read as off', () => {
    for (const f of FAILURES) expect(locationReading(null, { failed: f }, false).state).toBe('not-known')
  })
})

// -- readingTone --

describe('readingTone', () => {
  it('a check for in place, an empty circle for not in place or not asked, a dash for anything unsettled', () => {
    const all: ItemReading[] = [
      { state: 'in-place' }, { state: 'not-in-place' }, { state: 'not-asked' },
      { state: 'not-known' }, { state: 'not-known', words: 'x' }, { state: 'arriving', words: 'x' },
    ]
    expect(all.map(readingTone)).toEqual(['yes', 'no', 'no', 'unsettled', 'unsettled', 'unsettled'])
  })
})

// -- Where iCloud Sync can be offered (QA-80, QA-90) --

const OFFER_AXES = { icloudShown: BOOLS, availability: AVAILABILITIES, syncEnabled: BOOLS, keySyncEnabled: BOOLS }
type OfferCell = ReturnType<typeof product<typeof OFFER_AXES>>[number]
function offerStatus(c: OfferCell, extra: Partial<SetupStatus> = {}): SetupStatus {
  return setupStatus({
    icloudShown: c.icloudShown,
    ics: icsState({ availability: c.availability, syncEnabled: c.syncEnabled, keySyncEnabled: c.keySyncEnabled }),
    ...extra,
  })
}

describe('icloudSyncOfferable and keySyncOfferable', () => {
  it('icloudSyncOfferable is true in exactly one cell of its three inputs', () => {
    const cells = product({ icloudShown: BOOLS, availability: AVAILABILITIES, syncEnabled: BOOLS })
    const trueCells = cells.filter(c => icloudSyncOfferable(offerStatus({ ...c, keySyncEnabled: false })))
    expect(cells.length).toBe(20)
    expect(trueCells).toEqual([{ icloudShown: true, availability: 'available', syncEnabled: false }])
  })

  it('keySyncOfferable is true exactly where iCloud is shown and available and Sync API keys is off, sync on or not', () => {
    for (const c of product(OFFER_AXES)) {
      expect(keySyncOfferable(offerStatus(c)), JSON.stringify(c)).toBe(c.icloudShown && c.availability === 'available' && !c.keySyncEnabled)
    }
  })

  it('the Sync API keys yes is operable exactly where iCloud Sync is on (Settings\' predicate)', () => {
    for (const c of product(OFFER_AXES)) {
      expect(keySyncYesOperable(offerStatus(c)), JSON.stringify(c)).toBe(c.icloudShown && c.availability === 'available' && c.syncEnabled)
    }
  })
})

describe('fileLineShown, keyLineShown and detourActionShown over their full products', () => {
  const HERE: Stored[] = ['stored', 'absent', 'unreadable']

  it('fileLineShown: offerable, and that file not on this device; an unreadable status still shows the line', () => {
    for (const c of product(OFFER_AXES)) {
      for (const here of HERE) {
        const s = offerStatus(c, { files: here === 'unreadable' ? null : { ebird: here === 'stored' ? fileMeta('a.csv') : null, ml: null } })
        expect(fileLineShown('ebird', s), JSON.stringify({ ...c, here })).toBe(icloudSyncOfferable(s) && here !== 'stored')
      }
    }
  })

  it('keyLineShown: offerable for keys, and that key not on this device', () => {
    for (const c of product(OFFER_AXES)) {
      for (const here of HERE) {
        const s = offerStatus(c, { keys: here === 'unreadable' ? null : { ebird: here === 'stored', openweather: false } })
        expect(keyLineShown('ebird', s), JSON.stringify({ ...c, here })).toBe(keySyncOfferable(s) && here !== 'stored')
      }
    }
  })

  it('detourActionShown: the step\'s own line shows, and iCloud Sync is off; never on the other items', () => {
    const items: SetupItemId[] = ['ebird-backup', 'ml-export', 'ebird-key', 'openweather-key', 'location', 'alerts', 'icloud-sync', 'key-sync']
    const lineFor = (item: SetupItemId, s: SetupStatus) =>
      item === 'ebird-backup' ? fileLineShown('ebird', s) : item === 'ml-export' ? fileLineShown('ml', s)
        : item === 'ebird-key' ? keyLineShown('ebird', s) : item === 'openweather-key' ? keyLineShown('openweather', s) : false
    let shown = 0
    for (const c of product(OFFER_AXES)) {
      for (const fileHere of BOOLS) {
        for (const keyHere of BOOLS) {
          const s = offerStatus(c, {
            files: { ebird: fileHere ? fileMeta('a.csv') : null, ml: null },
            keys: { ebird: keyHere, openweather: false },
          })
          for (const item of items) {
            const v = detourActionShown(item, s)
            if (v) shown++
            expect(v, JSON.stringify({ ...c, fileHere, keyHere, item })).toBe(lineFor(item, s) && icloudSyncOfferable(s))
          }
        }
      }
    }
    expect(shown).toBeGreaterThan(0)
  })

  it('with iCloud Sync on and Sync API keys off, a key step shows the line and not the action', () => {
    const s = offerStatus({ icloudShown: true, availability: 'available', syncEnabled: true, keySyncEnabled: false })
    expect(keyLineShown('ebird', s)).toBe(true)
    expect(detourActionShown('ebird-key', s)).toBe(false)
  })
})
