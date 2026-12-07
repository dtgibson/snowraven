// @vitest-environment jsdom
// What Alerts still needs (first-run-setup-flow schema.md section 11, FR-81;
// QA-88). The place rule is held to native's own, read through the TS replica
// of AlertsEngine's precondition order (lib/alerts/alertRules.ts,
// resolveBlocked, which its own parity suites hold to the Swift): over a
// product of native-shaped snapshots, `place` is not-in-place exactly where
// native's first missing precondition is `no-place` with a key and a backup
// present. The other two needs are compared to the section 3 readings they
// are, never restated.

import { describe, expect, it } from 'vitest'
import { resolveBlocked, type PointInputs } from '../alerts/alertRules'
import type { AlertModel, AlertsSnapshot, LocationPermission } from '../alerts/alertsState'
import { alertsNeeds, allNeedsMet, placeMissing } from './alertsStepNeeds'
import { fileReading, keyReading, type SetupStatus } from './setupSummary'
import { alertsSnapshot, alertsStateFixture, fileMeta, icsState, setupStatus } from '../../test/setupStepHarness'

const NOW = Date.parse('2026-03-04T15:06:00Z')
const HOUR = 3_600_000
const MODELS: AlertModel[] = ['fixed', 'my-location']
const FIXED = [null, { lat: 40.1, lng: -105.2, name: 'Synthetic Pond' }, { lat: 40.1, lng: -105.2, name: null }] as const
const DEFAULTS = [null, { lat: 39.9, lng: -104.9 }] as const
const POSITIONS = [null, { lat: 40.0, lng: -105.0, at: new Date(NOW - HOUR).toISOString(), source: 'foreground' as const }, { lat: 40.0, lng: -105.0, at: new Date(NOW - 48 * HOUR).toISOString(), source: 'seed' as const }] as const
const PERMS: LocationPermission[] = ['not-determined', 'granted', 'denied', 'restricted']

function snapshots(): AlertsSnapshot[] {
  const out: AlertsSnapshot[] = []
  for (const model of MODELS) {
    for (const fixedPlace of FIXED) {
      for (const defaultLocation of DEFAULTS) {
        for (const position of POSITIONS) {
          for (const location of PERMS) {
            const snap = alertsSnapshot({ model, fixedPlace: fixedPlace ? { ...fixedPlace } : null }, {
              defaultLocation: defaultLocation ? { ...defaultLocation } : null,
              permissions: { notifications: 'not-determined', location },
              now: new Date(NOW).toISOString(),
            })
            snap.state = { ...snap.state, position: position ? { ...position } : null }
            out.push(snap)
          }
        }
      }
    }
  }
  return out
}

/** Native's first missing precondition for a snapshot, with a key and a backup present. */
function nativeBlocked(s: AlertsSnapshot): ReturnType<typeof resolveBlocked> {
  const p = s.state.position
  const inputs: PointInputs = {
    model: s.settings.model,
    fixedPlace: s.settings.fixedPlace,
    handover: { hasKey: true, hasBackup: true, defaultLocation: s.defaultLocation },
    position: p ? { lat: p.lat, lng: p.lng, atMs: Date.parse(p.at) } : null,
    widgetCell: null,
    location: s.permissions.location,
    nowMs: NOW,
  }
  return resolveBlocked(inputs)
}

describe('placeMissing against native\'s rule', () => {
  const all = snapshots()

  it('walks every snapshot shape', () => {
    expect(all.length).toBe(MODELS.length * FIXED.length * DEFAULTS.length * POSITIONS.length * PERMS.length)
  })

  it('is true exactly where native reports no-place first, with a key and a backup present', () => {
    let missing = 0
    let otherBlocks = 0
    for (const s of all) {
      const blocked = nativeBlocked(s)
      expect(placeMissing(s), JSON.stringify({ m: s.settings.model, f: s.settings.fixedPlace, d: s.defaultLocation, p: s.state.position, l: s.permissions.location })).toBe(blocked === 'no-place')
      if (blocked === 'no-place') missing++
      else if (blocked !== null) otherBlocks++
    }
    // Non-vacuity: both outcomes, and blocks that are not about a place, occur.
    expect(missing).toBeGreaterThan(0)
    expect(otherBlocks).toBeGreaterThan(0)
  })

  it('My location never reads as a missing place: location-off and no-position are not about a place', () => {
    for (const s of all.filter(x => x.settings.model === 'my-location')) {
      expect(placeMissing(s)).toBe(false)
      expect(nativeBlocked(s)).not.toBe('no-place')
    }
  })
})

describe('alertsNeeds', () => {
  it('the place is not known until the snapshot has loaded', () => {
    for (const alerts of [null, alertsStateFixture(null, false), alertsStateFixture(alertsSnapshot(), false)]) {
      expect(alertsNeeds(setupStatus({ alerts })).place).toBe('not-known')
    }
  })

  it('once loaded, the place reads from placeMissing', () => {
    for (const s of snapshots()) {
      expect(alertsNeeds(setupStatus({ alerts: alertsStateFixture(s) })).place).toBe(placeMissing(s) ? 'not-in-place' : 'in-place')
    }
  })

  it('the key and the backup are the section 3 readings, in every state those readings take', () => {
    const statuses: SetupStatus[] = [
      setupStatus(),
      setupStatus({ files: { ebird: fileMeta('MyEBirdData.csv'), ml: null }, keys: { ebird: true, openweather: false } }),
      setupStatus({ files: null, keys: null }),
      setupStatus({ importing: { ebird: true } }),
      setupStatus({
        icloudShown: true,
        ics: icsState({
          availability: 'available', syncEnabled: true, keySyncEnabled: true,
          slots: { ebird: { state: 'downloading', fromThisDevice: false }, ml: null },
          keySlots: { ebird: { state: 'syncing', fromThisDevice: false }, openweather: null },
        }),
      }),
    ]
    for (const s of statuses) {
      const n = alertsNeeds(s)
      expect(n.ebirdKey).toEqual(keyReading('ebird', s))
      expect(n.ebirdBackup).toEqual(fileReading('ebird', s))
    }
  })
})

describe('allNeedsMet', () => {
  it('is true exactly when all three are in place', () => {
    const keyStates = [{ keys: { ebird: true, openweather: false } }, { keys: { ebird: false, openweather: false } }, { keys: null }]
    const fileStates = [{ files: { ebird: fileMeta('a.csv'), ml: null } }, { files: { ebird: null, ml: null } }, { files: null }]
    const placeStates = [alertsSnapshot({ fixedPlace: { lat: 1, lng: 2, name: null } }), alertsSnapshot(), null]
    let trues = 0
    for (const k of keyStates) {
      for (const f of fileStates) {
        for (const snap of placeStates) {
          const s = setupStatus({ ...k, ...f, alerts: snap ? alertsStateFixture(snap) : null })
          const n = alertsNeeds(s)
          const expected = n.ebirdKey.state === 'in-place' && n.ebirdBackup.state === 'in-place' && n.place === 'in-place'
          expect(allNeedsMet(n)).toBe(expected)
          if (expected) trues++
        }
      }
    }
    expect(trues).toBe(1)
  })
})
