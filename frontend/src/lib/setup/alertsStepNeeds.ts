// What Alerts still needs (first-run-setup-flow schema.md section 11, FR-81).
// Three readings over values useSetupStatus already holds. It scans no file
// text and makes no request. Lazy, behind the Alerts entry's own load().
//
// The place rule is native's own, read from AlertsEngine's ResolvePoint.swift
// and lib/alerts/alertRules.ts's resolvePoint before this was written: native
// reports `no-place` only when the model is a fixed place and there is neither
// a fixed place nor a saved Default Location. "My location" never reports
// `no-place`: with no recent position it falls back to the fixed place, and
// without one it reports location-off or no-position, which are not about a
// place being chosen. alertsStepNeeds.test.ts holds this to native's rule over
// snapshot fixtures.

import type { AlertsSnapshot } from '../alerts/alertsState'
import { fileReading, keyReading, type ItemReading, type SetupStatus } from './setupSummary'

export interface AlertsNeeds {
  ebirdKey: ItemReading
  ebirdBackup: ItemReading
  place: 'in-place' | 'not-in-place' | 'not-known'
}

/** True exactly where native would report `no-place` as a missing place. */
export function placeMissing(snapshot: AlertsSnapshot): boolean {
  return snapshot.settings.model === 'fixed'
    && snapshot.settings.fixedPlace === null
    && snapshot.defaultLocation === null
}

export function alertsNeeds(status: SetupStatus): AlertsNeeds {
  const snap = status.alerts?.loaded ? status.alerts.snapshot : null
  return {
    ebirdKey: keyReading('ebird', status),
    ebirdBackup: fileReading('ebird', status),
    place: snap === null ? 'not-known' : placeMissing(snap) ? 'not-in-place' : 'in-place',
  }
}

/** All three exist: Alerts begins checking once it is on. */
export function allNeedsMet(n: AlertsNeeds): boolean {
  return n.ebirdKey.state === 'in-place' && n.ebirdBackup.state === 'in-place' && n.place === 'in-place'
}
