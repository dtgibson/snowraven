// The Alerts step's words (first-run-setup-flow design-spec.md step 7;
// schema.md section 11). Lazy, behind the Alerts entry's own load(), so a
// platform without Alerts never fetches it. The Alerts section's own sentences
// (what a check sends, notifications refused) are imported from
// lib/alerts/alertsCopy.ts and not retyped (QA-32).

import { FINE_NETWORK, NOTIFICATIONS_DENIED } from '../alerts/alertsCopy'
import { locationWaiting } from './setupFlowCopy'

export const ALERTS_LEDE = 'Tells you when eBird reports a species you have never recorded near a place you choose. Turning it on is also what asks for permission to send notifications.'

export const WHAT_A_YES_DOES = 'What a yes does'

// The items under "What a yes does". The Notifications item names the system
// through systemName (iOS or iPadOS) and is true in every notification state
// (amended after QA, 2026-12-06, D-42): iOS asks only if it has not asked
// before, and the item shows whether notifications were never asked, allowed
// or refused.
export function alertsItems(system: string): { lead: string; text: string }[] {
  return [
    { lead: 'Notifications', text: `If ${system} has not asked you before, it asks whether SnowRaven may send notifications when you turn Alerts on. That prompt is the notification permission, and setup never asks for it any other way.` },
    { lead: 'What a check sends', text: FINE_NETWORK },
    { lead: 'Its settings', text: 'The place, radius, cadence, and quiet hours are set in Settings, under Alerts. Setup sets none of them.' },
    { lead: 'Turning it off', text: 'Switch Alerts off there at any time, and every scheduled check and pending notification stops at once.' },
  ]
}

export const NEEDS_TITLE = 'Alerts begins checking once these three exist'

export const NEED_NAMES = {
  key: 'An eBird API key',
  backup: 'Your eBird backup',
  place: 'A place to measure from',
} as const

export type NeedLine = { lead: string; rest: string }
export const NEED_LINES = {
  keySaved: { lead: 'Saved.', rest: '' },
  keyMissing: { lead: 'Not saved yet.', rest: 'Add it in Settings, under API Keys.' },
  keyUnknown: { lead: 'Not known.', rest: 'SnowRaven couldn\'t check whether a key is saved.' },
  backupSaved: { lead: 'Saved.', rest: '' },
  backupImporting: { lead: 'Still importing.', rest: '' },
  backupMissing: { lead: 'No file saved yet.', rest: 'Import it in Settings, under Default Files.' },
  backupUnknown: { lead: 'Not known.', rest: 'SnowRaven couldn\'t check whether a file is saved.' },
  placeChosen: { lead: 'Chosen.', rest: 'It is changed in Settings, under Alerts.' },
  placeNotChosen: { lead: '', rest: 'Chosen in Settings, under Alerts. Setup does not choose one.' },
} as const

export const FINE_NOT_YET = 'Until all three exist, nothing is checked.'
export const FINE_WILL_CHECK = 'All three exist, so Alerts begins checking once it is on.'
export const FINE_CHECKING = 'All three exist, so Alerts is checking.'

export const TURN_ON_ALERTS = 'Turn on Alerts'

// The waiting state while the notification answer is out names the system
// (systemName, iOS or iPadOS) and no prompt, in the location step's own words
// (amended after QA, 2026-12-06, D-41): iOS answers without a prompt once
// notifications have been answered before, so a sentence saying iOS is asking
// would be untrue there for as long as the state lasts.
export function alertsWaiting(system: string): { lead: string; rest: string } {
  return locationWaiting(system)
}
export const ALERTS_CHECKING = {
  lead: 'Checking whether Alerts is on.',
  rest: 'This takes a moment after launch. You can wait, or keep going and turn it on later in Settings, under Alerts.',
}
export const ALERTS_ON_LEAD = 'Alerts is on.'
export function alertsOnRest(placeChosen: boolean): string {
  return placeChosen
    ? 'Its place, radius, cadence, and quiet hours are in Settings, under Alerts.'
    : 'Choose the place to measure from in Settings, under Alerts.'
}
export { NOTIFICATIONS_DENIED }
export function alertsOnAnnounce(notificationsRefused: boolean): string {
  return ALERTS_ON_LEAD + (notificationsRefused ? ' Notifications are off for SnowRaven, so checks fill the inbox but no banner is sent.' : '')
}
