// Every step's current state, read from where it already lives
// (first-run-setup-flow schema.md section 3, FR-25, FR-39, FR-60). One hook in
// the lazy body. It writes nothing.
//
// - The file status is re-read on the files epoch (every save, replace,
//   remove and sync arrival bumps it); a rejection is unknown, never empty.
// - Key presence is two booleans, re-read on the keys epoch. The key strings
//   are turned into booleans at the read and never enter React state.
// - The iCloud and Alerts stores are subscribed to, so an arrival or an
//   answer shows on the step already showing, with no remount.
// - The location permission is read when `locationReadKey` changes: the body
//   bumps it on arrival at the location and closing steps and after a yes.

import { useEffect, useState } from 'react'
import { storage, type FilesStatus } from '../storage'
import { useFilesEpoch } from '../useFilesEpoch'
import { useKeysEpoch } from '../useKeysEpoch'
import { useICloudState } from '../icloud/icloudState'
import { useAlertsState, type AlertsState } from '../alerts/alertsState'
import { readLocationPermission, type LocationPermission } from '../location'

export interface SetupStatusReads {
  ready: boolean
  files: FilesStatus | null
  keys: { ebird: boolean; openweather: boolean } | null
  ics: ReturnType<typeof useICloudState>
  alerts: AlertsState | null
  location: LocationPermission | null
}

export function useSetupStatus(opts: {
  alertsShown: boolean
  locationShown: boolean
  /** A new value asks for a fresh location read; null reads nothing. */
  locationReadKey: string | null
}): SetupStatusReads {
  const filesEpoch = useFilesEpoch()
  const keysEpoch = useKeysEpoch()
  const ics = useICloudState()
  const alertsState = useAlertsState()

  const [files, setFiles] = useState<{ value: FilesStatus | null } | undefined>(undefined)
  const [keys, setKeys] = useState<{ value: { ebird: boolean; openweather: boolean } | null } | undefined>(undefined)
  const [location, setLocation] = useState<LocationPermission | null>(null)

  useEffect(() => {
    let live = true
    storage.getFilesStatus().then(
      value => { if (live) setFiles({ value }) },
      () => { if (live) setFiles({ value: null }) },
    )
    return () => { live = false }
  }, [filesEpoch])

  useEffect(() => {
    let live = true
    const present = async (slot: 'ebird' | 'openweather') => {
      const value = await storage.getApiKey(slot)
      return typeof value === 'string' && value !== ''
    }
    Promise.all([present('ebird'), present('openweather')]).then(
      ([ebird, openweather]) => { if (live) setKeys({ value: { ebird, openweather } }) },
      () => { if (live) setKeys({ value: null }) },
    )
    return () => { live = false }
  }, [keysEpoch])

  const { locationShown, locationReadKey } = opts
  useEffect(() => {
    if (!locationShown || locationReadKey === null) return
    let live = true
    readLocationPermission().then(
      value => { if (live) setLocation(value) },
      () => { if (live) setLocation('unknown') },
    )
    return () => { live = false }
  }, [locationShown, locationReadKey])

  return {
    ready: files !== undefined && keys !== undefined,
    files: files?.value ?? null,
    keys: keys?.value ?? null,
    ics,
    alerts: opts.alertsShown ? alertsState : null,
    location,
  }
}
