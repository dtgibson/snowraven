// The detour to iCloud Sync and where forward and Back lead around it
// (first-run-setup-flow schema.md section 3, FR-82 as corrected, S-27). Pure:
// the body holds the three members in memory for the run and calls these
// functions; whether iCloud Sync and Sync API keys are on is read from the
// device through `status` and never remembered here. Lazy.

import type { SetupStatus } from './setupSummary'
import type { SetupStepDescriptor } from './setupSteps'

export interface DetourState {
  /** The step the detour's action was pressed on, while on a detour. */
  detourFrom: number | null
  /** iCloud Sync was answered on a detour: a yes that turned sync on, or its
   *  forward control pressed while iCloud was available. Never cleared. */
  icloudAnsweredOnDetour: boolean
  /** The Sync API keys offer's not now: the iCloud Sync step's forward
   *  control pressed while sync is on and the offer is still showing. Never cleared. */
  keySyncDeclined: boolean
}

export const NO_DETOUR: DetourState = { detourFrom: null, icloudAnsweredOnDetour: false, keySyncDeclined: false }

/** Passed over going forward only when nothing on the step is left unanswered. */
export function passOverICloudStep(nav: DetourState, status: SetupStatus): boolean {
  return nav.icloudAnsweredOnDetour
    && (!status.ics.syncEnabled || status.ics.keySyncEnabled || nav.keySyncDeclined)
}

function icloudIndex(steps: readonly SetupStepDescriptor[]): number {
  return steps.findIndex(s => s.id === 'icloud')
}

/** The Sync API keys offer still has a yes to give on the iCloud Sync step. */
function keysOfferShowing(status: SetupStatus): boolean {
  return status.ics.syncEnabled && status.ics.availability === 'available' && !status.ics.keySyncEnabled
}

export type NavAction = 'forward' | 'back' | 'detour'

/** One move. Returns the new index and the new detour state. */
export function navigate(
  action: NavAction,
  nav: DetourState,
  status: SetupStatus,
  steps: readonly SetupStepDescriptor[],
  index: number,
): { index: number; nav: DetourState } {
  const last = steps.length - 1
  const ic = icloudIndex(steps)
  const onICloud = ic >= 0 && index === ic

  if (action === 'detour') {
    if (ic < 0) return { index, nav }
    return { index: ic, nav: { ...nav, detourFrom: index } }
  }

  if (action === 'back') {
    if (onICloud && nav.detourFrom !== null) {
      return { index: nav.detourFrom, nav: { ...nav, detourFrom: null } }
    }
    return { index: Math.max(0, index - 1), nav }
  }

  // forward
  if (onICloud && nav.detourFrom !== null) {
    const back = nav.detourFrom
    if (status.ics.availability !== 'available') {
      // iCloud stopped being available on the detour: return, record nothing.
      return { index: back, nav: { ...nav, detourFrom: null } }
    }
    return {
      index: back,
      nav: {
        detourFrom: null,
        icloudAnsweredOnDetour: true,
        keySyncDeclined: nav.keySyncDeclined || keysOfferShowing(status),
      },
    }
  }
  if (onICloud && keysOfferShowing(status)) {
    return { index: Math.min(last, index + 1), nav: { ...nav, keySyncDeclined: true } }
  }
  if (ic >= 0 && index + 1 === ic && passOverICloudStep(nav, status)) {
    return { index: Math.min(last, ic + 1), nav }
  }
  return { index: Math.min(last, index + 1), nav }
}

export interface DetourLabels {
  /** On the iCloud Sync step by a detour: the step it returns to. */
  returnTo: number | null
  /** The iCloud Sync step will be passed over going forward. */
  passOver: boolean
  /** The iCloud Sync step's index, or null where it is absent. */
  icloudIndex: number | null
  /** The step the Next line names, or null on the closing step. */
  nextIndex: number | null
  /** The Next line says the iCloud Sync step is passed over. */
  nextPassesOver: boolean
  /** The iCloud lines keep "later in setup". */
  laterInSetup: boolean
}

/** Which labels apply, and the step numbers. Never a sentence. */
export function detourLabels(
  nav: DetourState,
  status: SetupStatus,
  steps: readonly SetupStepDescriptor[],
  index: number,
): DetourLabels {
  const ic = icloudIndex(steps)
  const passOver = ic >= 0 && passOverICloudStep(nav, status)
  const returnTo = ic >= 0 && index === ic ? nav.detourFrom : null
  const isLast = index >= steps.length - 1
  let nextIndex: number | null = null
  let nextPassesOver = false
  if (!isLast) {
    if (returnTo !== null) nextIndex = returnTo
    else if (index + 1 === ic && passOver) { nextIndex = ic + 1; nextPassesOver = true }
    else nextIndex = index + 1
  }
  return { returnTo, passOver, icloudIndex: ic >= 0 ? ic : null, nextIndex, nextPassesOver, laterInSetup: !passOver }
}
