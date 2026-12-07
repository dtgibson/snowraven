// The setup flow's words (first-run-setup-flow design-spec.md, which wins on
// wording; schema.md sections 3, 6 and 7). Lazy. The host's own words are in
// setupShellCopy.ts, the key steps' in apiKeysStepCopy.ts and the Alerts
// step's in alertsStepCopy.ts. Settings' iCloud notes, the location controls'
// sentences and the obtaining steps are imported where they are drawn, never
// retyped here.

import type { SetupPlatformKind } from '../platformGates'
import { MAC_LOCATION_READ } from '../macLocationRead'
import type { SetupItemId, SetupMode, SetupStepId } from './setupSteps'

// ── The two marks (FR-72, FR-73) ──
export const NEEDED = 'Needed'
export const OPTIONAL = 'Optional'
/** The step list's lowercase form. */
export const NEEDED_LOWER = 'needed'

// ── Names ──
export const STEP_NAMES: Record<SetupStepId, string> = {
  welcome: 'Welcome',
  'ebird-backup': 'eBird backup',
  'ml-export': 'Macaulay Library export',
  'ebird-key': 'eBird API key',
  'openweather-key': 'OpenWeather API key',
  location: 'Location',
  alerts: 'Alerts',
  icloud: 'iCloud Sync',
  closing: 'Finish',
}

/** Each item's name, for the closing step's rows. */
export const ITEM_NAMES: Record<SetupItemId, string> = {
  'ebird-backup': 'eBird backup',
  'ml-export': 'Macaulay Library export',
  'ebird-key': 'eBird API key',
  'openweather-key': 'OpenWeather API key',
  location: 'Location',
  alerts: 'Alerts',
  'icloud-sync': 'iCloud Sync',
  'key-sync': 'Sync API keys',
}

/** Who asks, by name, where a sentence names the system. */
export function systemName(kind: SetupPlatformKind, ipad: boolean): string {
  switch (kind) {
    case 'mac': return 'macOS'
    case 'ios': return ipad ? 'iPadOS' : 'iOS'
    case 'windows': return 'Windows'
    case 'android': return 'Android'
    default: return 'your browser'
  }
}

// ── The frame ──
export function stepHeading(id: SetupStepId, mode: SetupMode): string {
  if (id === 'welcome') return mode === 'rerun' ? 'Set up SnowRaven' : 'Welcome, let\'s get you set up'
  if (id === 'closing') return 'Setup is finished'
  return STEP_NAMES[id]
}

export function positionText(n: number, total: number, openedEarlyFrom: number | null): string {
  return `Step ${n} of ${total}` + (openedEarlyFrom === null ? '' : `, opened early from step ${openedEarlyFrom}`)
}

export const BACK = 'Back'
export const CONTINUE = 'Continue'
export const NOT_NOW = 'Not now'

export function nextLineText(next: string): string {
  return `Next: ${next}`
}
export function nextBackToText(stepNumber: number, name: string): string {
  return `back to step ${stepNumber}, ${name}`
}
export function nextPassOverText(name: string): string {
  return `${name}. iCloud Sync was opened earlier and is not asked again.`
}

export function railTitle(here: string): string {
  return `Setup on ${here}`
}
export const RAIL_FOOT = 'SnowRaven needs two of these to work. The rest add to it. Any step can be passed over, and Skip setup keeps what you have done.'
export const RAIL_IN_PLACE = 'in place'
export const RAIL_RETURN_HERE = 'You return here'
export const RAIL_OPENED_EARLIER = 'Opened earlier, not asked again'

// ── 1. Welcome ──
export function welcomeLede(mode: SetupMode, here: string, web: boolean): string {
  if (mode === 'rerun') {
    return 'This is the same setup you saw at first launch. Each step shows what is already in place, and nothing here turns anything off or removes anything.'
  }
  return 'SnowRaven turns your own eBird and Macaulay Library exports into a personal birding dashboard. '
    + (web ? 'Everything stays on this server, and nothing is collected.' : `Everything stays on ${here}, and nothing is collected.`)
}
export function coversTitle(here: string): string {
  return `What setup covers on ${here}`
}
export const WELCOME_LINES: Partial<Record<SetupStepId, string>> = {
  'ebird-backup': 'The file SnowRaven reads. How to get it, and importing it.',
  'ml-export': 'Your photos, audio, and video.',
  'ebird-key': 'Lets SnowRaven ask eBird questions for you.',
  'openweather-key': 'Adds weather to the checklists you look up.',
  location: 'Centers the map on you and measures distances.',
  alerts: 'Tells you when a species you have never recorded turns up nearby.',
  icloud: 'Keeps your files the same on your Mac, iPhone, and iPad.',
}
export const WELCOME_FINE = 'You can pass over any step, the two needed ones included, and nothing is turned on unless you say yes. Setup can be opened again from the bottom of Settings.'
export function beginLabel(mode: SetupMode): string {
  return mode === 'rerun' ? 'Begin' : 'Begin setup'
}

// ── 2 and 3. The file steps ──
export const FILE_LEDE = {
  ebird: 'Your eBird backup is the export of every checklist you have submitted. It is one of the two things SnowRaven needs: nearly every tab reads it, from Statistics and Map Explorer to Life Lists.',
  ml: 'Your Macaulay Library export lists the photos, audio, and video you have uploaded. SnowRaven reads it wherever it counts or shows your own media, such as Multimedia and the Media card on Statistics.',
} as const
export const HOW_TO_GET_IT = 'How to get it'
export const FILE_LINK = {
  ebird: { text: 'Open eBird\'s download page', href: 'https://ebird.org/downloadMyData' },
  ml: { text: 'Open the Macaulay Library', href: 'https://www.macaulaylibrary.org/' },
} as const
export const ML_NAME_FINE = 'The download\'s name carries your Macaulay Library ID, which SnowRaven reads to link to your own media pages. That is why it should keep its name.'
/** The extra numbered step on the phone and tablet apps (schema.md section 7). */
export function saveWhereLine(kind: SetupPlatformKind): string | null {
  if (kind === 'ios') return 'Save the download to the Files app, where the file picker can reach it.'
  if (kind === 'android') return 'Save the download where the file picker can reach it: Downloads or your files app.'
  return null
}
export const IMPORT_IT_HERE = 'Import it here'
export function savedOnTitle(here: string): string {
  return `Saved on ${here}`
}
export const SLOT_NAME = { ebird: 'eBird Backup', ml: 'ML Export' } as const
export const SLOT_SUBLINE = {
  ebird: 'Your eBird sightings export, used across most tabs',
  ml: 'Your Macaulay Library export, powers the Multimedia tab',
} as const
export const NO_FILE_SAVED = 'No file saved'
export function savedOnDate(date: string): string {
  return `· Saved ${date}`
}
export function cannotCheckFile(here: string): string {
  return `Couldn't check whether a file is saved on ${here}.`
}
/** The key steps' twin of cannotCheckFile, for a key read that failed: an
 *  unreadable key store is not a missing key (FR-25). */
export function cannotCheckKey(here: string): string {
  return `Couldn't check whether a key is saved on ${here}.`
}
/** Importing, while the import runs. The name is unknown while a native
 *  picker is open, so that form names no file. */
export function importingText(mobile: boolean, filename: string | null): string {
  const verb = mobile ? 'Importing' : 'Uploading'
  return `${verb} ${filename ?? 'your file'}. You can keep going; the import finishes without you.`
}
export function importingAnnounce(mobile: boolean, filename: string | null): string {
  return `${mobile ? 'Importing' : 'Uploading'} ${filename ?? 'your file'}.`
}
export const FILE_SAVED_LEAD = { ebird: 'eBird backup saved.', ml: 'Macaulay Library export saved.' } as const
export const FILE_SAVED_REST = 'The tabs that read it show your data as soon as you open them.'

// ── The iCloud line and the detour ──
export const WAYOUT_LEAD = 'Already use SnowRaven on another Mac, iPhone, or iPad?'
export function wayoutFileText(laterInSetup: boolean): string {
  return laterInSetup
    ? 'iCloud Sync, later in setup, brings this file from it, so you can pass this step.'
    : 'iCloud Sync brings this file from it, so you can pass this step.'
}
export function wayoutKeyText(laterInSetup: boolean): string {
  return laterInSetup
    ? 'Sync API keys, offered with iCloud Sync later in setup, brings your keys from it if it shares them, so you can pass this step.'
    : 'Sync API keys, offered with iCloud Sync, brings your keys from it if it shares them, so you can pass this step.'
}
export const GO_TO_ICLOUD = 'Go to iCloud Sync'

// ── 6. Location ──
export function locationLede(kind: SetupPlatformKind): string {
  return kind === 'ios'
    ? 'SnowRaven uses your location to center the map on you, to measure distances, and for its home-screen widgets, which cannot ask for themselves. The app itself reads your location only while you are using it.'
    : 'SnowRaven uses your location to center the map on you and to measure distances. It reads your location only while you are using the app.'
}
/** The first item, per platform. The Android text is version neutral: the app
 *  installs from Android 8.0, whose choices differ from today's, so it says
 *  Android asks and that the choices depend on the version, and promises no
 *  particular choice (the one recorded departure from the spec's words). */
export function locationAskItem(kind: SetupPlatformKind, ipad: boolean): { lead: string; text: string } {
  switch (kind) {
    case 'mac':
      // With the read on, the yes is offered only while macOS has not asked, so
      // it raises the prompt. With it off (decision D-07), the step cannot tell,
      // and on a Mac that already answered the yes raises none.
      return MAC_LOCATION_READ
        ? { lead: 'The question comes from macOS', text: 'macOS shows its own prompt, and you answer there. Saying yes here only raises that prompt.' }
        : { lead: 'The question comes from macOS', text: 'If macOS has not asked you before, it shows its own prompt, and you answer there. Saying yes here asks macOS whether SnowRaven may use location.' }
    case 'ios': {
      const os = ipad ? 'iPadOS' : 'iOS'
      return { lead: `The question comes from ${os}`, text: `${os} shows its own prompt, and you answer there. SnowRaven asks for While Using the App only, never Always.` }
    }
    case 'windows':
      return { lead: 'Windows decides', text: 'Saying yes here asks Windows whether SnowRaven may use location. Windows answers from its own location setting, and depending on your version of Windows it may ask you first. SnowRaven cannot see that setting without asking, so this step asks each time setup runs.' }
    case 'android':
      return { lead: 'Android decides', text: 'Saying yes here asks Android for location. If Android has not asked you before, it asks in its own prompt, and the choices it offers depend on your version of Android. SnowRaven cannot see your answer without asking, so this step asks each time setup runs.' }
    default:
      return { lead: 'The question comes from your browser', text: 'Your browser shows its own prompt, and you answer there. Saying yes here only raises that prompt.' }
  }
}
export function locationKeptItem(kind: SetupPlatformKind): { lead: string; text: string } {
  const noRead = kind === 'windows' || kind === 'android'
  return {
    lead: 'No position is kept',
    text: 'Setup does not keep, show, or send where you are.' + (noRead ? '' : ' It only asks for the permission.'),
  }
}
export function locationLaterItem(kind: SetupPlatformKind, ipad: boolean): { lead: string; text: string } {
  return {
    lead: 'Where coordinates go later',
    text: 'When you use a location control, your coordinates stay on your device. They are sent outward only if you then run a search or a lookup with them.'
      + (kind === 'ios'
        ? ` A home-screen widget, if you add one, reads your location each time ${ipad ? 'iPadOS' : 'iOS'} refreshes it and sends it to eBird with your own key to find nearby reports.`
        : ''),
  }
}
export const ALLOW_LOCATION = 'Allow location'
// The waiting state names the platform and no prompt (amended after QA,
// 2026-12-06): Windows, and a platform that answers from its own setting, may
// show none, so a sentence saying the system is asking would be untrue there
// for as long as the state lasts. The lead is also the announcement.
export const LOCATION_WAITING_REST = 'You can keep going; the answer is taken whenever it arrives.'
export function locationWaitingLead(system: string): string {
  return `Waiting for ${system} to answer.`
}
export function locationWaiting(system: string): { lead: string; rest: string } {
  return { lead: locationWaitingLead(system), rest: LOCATION_WAITING_REST }
}
export function locationAllowedLead(kind: SetupPlatformKind, already: boolean): string {
  if (already) return 'Location is already allowed for SnowRaven.'
  return kind === 'windows' ? 'Location is on.' : 'Location is allowed.'
}
export const LOCATION_NO_POSITION = 'No position was kept.'
export const LOCATION_OFF_LEAD = 'Location is off for SnowRaven.'
export function locationRefusedParagraph(kind: SetupPlatformKind, system: string): string {
  const rest = 'Everything else in SnowRaven works without it: you can type coordinates or search for a place by name.'
  if (kind === 'windows') return `Every location control in SnowRaven checks with Windows again when you press it, so nothing more is needed here once the setting is on. ${rest}`
  if (kind === 'android') return `Every location control in SnowRaven asks Android again when you press it, so nothing more is needed here once location is allowed. ${rest}`
  const who = kind === 'web' ? 'the browser' : system
  return `Setup cannot ask again, because ${who} has already been told no. ${rest}`
}

// ── 8. iCloud Sync ──
export function icloudFileSentence(here: string): { before: string; strong: string; after: string } {
  return {
    before: 'If your other devices already sync a copy, ',
    strong: `turning iCloud Sync on sends what you imported on ${here} earlier in setup to them and replaces theirs`,
    after: ', because the copy imported most recently is the one kept.',
  }
}
export function icloudKeySentence(here: string): { before: string; strong: string; after: string } {
  return {
    before: 'If your other devices already share a key, ',
    strong: `turning Sync API keys on sends what you saved on ${here} earlier in setup to them and replaces theirs`,
    after: ', because the key changed most recently is the one kept.',
  }
}
export const BEFORE_YOU_TURN_IT_ON = 'Before you turn it on'
export const SYNC_KEYS_TITLE = 'Sync API keys'
export const SYNC_KEYS_TEXT = 'Keeps your eBird and OpenWeather keys the same on every Mac, iPhone and iPad that also turns this on.'
export const SYNC_KEYS_TOO = 'Sync API keys too?'
export const TURN_ON_ICLOUD = 'Turn on iCloud Sync'
export const TURN_ON_SYNC_KEYS = 'Turn on Sync API keys'
export const ICLOUD_ON_LEAD = 'iCloud Sync is on.'
export const ICLOUD_TURNING_ON = { lead: 'Turning on iCloud Sync.', rest: 'You can keep going; it finishes without you.' }
export const SYNC_KEYS_ON_LEAD = 'Sync API keys is on.'
export function syncKeysOnRest(arrivedFrom: string | null): string {
  return arrivedFrom ? `A key arrived from ${arrivedFrom}.` : 'The keys you save go up to iCloud.'
}
export const ICLOUD_UNAVAILABLE_LEAD = 'iCloud Sync cannot be turned on yet.'
export const ICLOUD_UNAVAILABLE_AFTER = 'Once you are signed in, turn it on in Settings, under iCloud Sync.'
export const ICLOUD_UNAVAILABLE_AFTER_OTHER = 'You can turn it on later in Settings, under iCloud Sync.'
export function icloudChecking(here: string): { lead: string; rest: string } {
  return {
    lead: `Checking whether iCloud can be used on ${here}.`,
    rest: 'This takes a moment after launch. You can wait, or keep going and turn it on later in Settings, under iCloud Sync.',
  }
}
/** What happened, after iCloud Sync is on (the green box's second sentence). */
export function icloudOnWhat(p: {
  wentUp: ('ebird' | 'ml')[]
  arrived: ('ebird' | 'ml')[]
  arrivedFrom: string | null
  here: string
  anyFileHere: boolean
}): string {
  const names = (slots: ('ebird' | 'ml')[]) =>
    slots.length === 2 ? 'Your eBird backup and Macaulay Library export'
      : slots[0] === 'ebird' ? 'Your eBird backup' : 'Your Macaulay Library export'
  const parts: string[] = []
  if (p.wentUp.length > 0) {
    parts.push(`${names(p.wentUp)} from ${p.here} went up to iCloud, and your other devices take ${p.wentUp.length === 2 ? 'them' : 'it'} at their next check.`)
  }
  if (p.arrived.length > 0) {
    const plural = p.arrived.length === 2
    parts.push(`${names(p.arrived)} arrived from ${p.arrivedFrom ?? 'another device'}. ${plural ? 'They show' : 'It shows'} as in place on the closing step, and on the earlier steps if you go back.`)
  }
  if (parts.length > 0) return parts.join(' ')
  return p.anyFileHere
    ? `The files on ${p.here} go up to iCloud.`
    : 'A file you import on any of your devices goes up to iCloud and arrives on the others.'
}
export function icloudOnAnnounce(anyArrived: boolean): string {
  return ICLOUD_ON_LEAD + (anyArrived ? ' Your files arrived from another device.' : '')
}

// ── 9. The closing step ──
export function closingLede(here: string): string {
  return `Here is what is in place on ${here}, and where to find the rest. Nothing will ask you about any of it again.`
}
export const NEEDS_TITLE = 'What SnowRaven needs'
export const EXTRAS_TITLE = 'Extras'
export const CLOSING_FINE = 'Setup can be opened again from the bottom of Settings.'
export function finishLabel(mode: SetupMode): string {
  return mode === 'rerun' ? 'Back to Settings' : 'Start using SnowRaven'
}

/** The verdict (FR-74). Bold lead, then the rest; `tone` picks the box. An
 *  essential that is arriving or could not be checked is said as that and
 *  never as missing. The forms the design draws are the first five; the
 *  key-unsettled forms are the same sentences turned round (decisions.md). */
export type Verdict = { tone: 'ok' | 'neutral' | 'waiting'; lead: string; rest: string }
export type VerdictBackup = 'in-place' | 'missing' | 'importing' | 'arriving' | 'unknown'
export type VerdictKey = 'in-place' | 'missing' | 'arriving' | 'unknown'
export function verdictText(backup: VerdictBackup, key: VerdictKey): Verdict {
  const keyTail = key === 'missing'
    ? ' SnowRaven still needs an eBird API key: add it in Settings, under API Keys.'
    : key === 'in-place' ? ' Your eBird API key is saved.' : ''
  if (backup === 'in-place') {
    if (key === 'in-place') return { tone: 'ok', lead: 'SnowRaven has the two things it needs.', rest: 'Your eBird backup and your eBird API key are both saved.' }
    if (key === 'arriving') return { tone: 'waiting', lead: 'Your eBird API key is on its way from iCloud.', rest: 'Your eBird backup is saved.' }
    if (key === 'unknown') return { tone: 'waiting', lead: 'SnowRaven couldn\'t check your eBird API key.', rest: 'Settings, under API Keys, shows whether it is saved. Your eBird backup is saved.' }
    return { tone: 'neutral', lead: 'SnowRaven still needs an eBird API key.', rest: 'Add the key in Settings, under API Keys. Until then, the tabs that need it show how to add it.' }
  }
  if (backup === 'importing') return { tone: 'waiting', lead: 'Your eBird backup is still importing.', rest: 'It finishes without you.' + keyTail }
  if (backup === 'arriving') return { tone: 'waiting', lead: 'Your eBird backup is on its way from iCloud.', rest: 'It finishes without you.' + keyTail }
  if (backup === 'unknown') {
    return {
      tone: 'waiting', lead: 'SnowRaven couldn\'t check your eBird backup.',
      rest: 'Settings, under Default Files, shows whether it is saved.'
        + (key === 'missing' ? ' It still needs an eBird API key too: add it in Settings, under API Keys.' : key === 'in-place' ? ' Your eBird API key is saved.' : ''),
    }
  }
  if (key === 'missing') {
    return {
      tone: 'neutral', lead: 'SnowRaven still needs your eBird backup and an eBird API key.',
      rest: 'Add the backup in Settings, under Default Files, and the key in Settings, under API Keys. Until then, the tabs that need them show how to add them.',
    }
  }
  return {
    tone: 'neutral', lead: 'SnowRaven still needs your eBird backup.',
    rest: 'Add the backup in Settings, under Default Files. Until then, the tabs that need it show how to add it.',
  }
}

/** A sync word used as a bold first clause: a period unless it ends in an ellipsis. */
export function asLead(words: string): string {
  return /[.…]$/.test(words) ? words : `${words}.`
}

/** The location reading's words while its answer is pending, and the closing row's line then (no prompt named). */
export const LOCATION_STILL_WAITING = 'Still waiting for an answer.'

/** One closing row's line: a bold first clause and the rest. */
export type RowLine = { lead: string; rest: string }
export const ROW = {
  fileSaved: (name: string, date: string): RowLine => ({ lead: 'Saved.', rest: `${name}, ${date}.` }),
  fileImporting: { lead: 'Still importing.', rest: 'It finishes without you. Settings, under Default Files, shows the result.' },
  fileNone: (slotRow: string): RowLine => ({ lead: 'No file saved.', rest: `Import it in Settings, under Default Files, in the ${slotRow} row.` }),
  fileUnknown: { lead: 'Not known.', rest: 'SnowRaven couldn\'t check whether a file is saved. Settings, under Default Files, shows it.' },
  keySaved: { lead: 'Saved.', rest: '' },
  keyNone: { lead: 'No key saved.', rest: 'Add it in Settings, under API Keys.' },
  keyUnknown: { lead: 'Not known.', rest: 'SnowRaven couldn\'t check whether a key is saved. Settings, under API Keys, shows it.' },
  arriving: (words: string, section: string): RowLine => ({ lead: asLead(words), rest: `Settings, under ${section}, shows the result.` }),
  unknownWithWords: (words: string, section: string): RowLine => ({ lead: 'Not known.', rest: `${words} Settings, under ${section}, shows it.` }),
  locationAllowed: (kind: SetupPlatformKind): RowLine => ({ lead: kind === 'windows' ? 'On.' : 'Allowed.', rest: '' }),
  locationOff: (sentence: string): RowLine => ({ lead: 'Off for SnowRaven.', rest: sentence }),
  locationPrompt: { lead: LOCATION_STILL_WAITING, rest: '' },
  locationFailed: (sentence: string): RowLine => ({ lead: 'Not known.', rest: sentence }),
  locationNotAsked: { lead: 'Not asked.', rest: 'Any location control asks when you press it, such as Use my location in Settings, under Default Location.' },
  locationNotAskedRun: (system: string): RowLine => ({
    lead: 'Not asked in this run.',
    rest: `Setup did not ask ${system} about location this time, and SnowRaven cannot see the ${system} setting without asking. Any location control asks when you press it, such as Use my location in Settings, under Default Location.`,
  }),
  alertsOn: (notificationsOff: boolean): RowLine => ({
    lead: 'On.',
    rest: (notificationsOff ? 'Notifications are off for SnowRaven, so no banner is sent. ' : '') + 'Its place, radius, cadence, and quiet hours are in Settings, under Alerts.',
  }),
  alertsOff: { lead: 'Off.', rest: 'Turn it on in Settings, under Alerts.' },
  alertsChecking: { lead: 'Not known yet.', rest: 'SnowRaven is still checking. Settings, under Alerts, shows it.' },
  icloudOn: (keysOn: boolean): RowLine => ({
    lead: 'On.',
    rest: keysOn ? 'Sync API keys is on too.' : 'Sync API keys is off; it is in Settings, under iCloud Sync.',
  }),
  icloudOff: { lead: 'Off.', rest: 'Turn it on in Settings, under iCloud Sync.' },
  icloudChecking: { lead: 'Not known yet.', rest: 'SnowRaven is still checking. Settings, under iCloud Sync, shows it.' },
} as const
