# Design Spec: First-run setup flow

The approved mockup is `pipeline/first-run-setup-flow/design.html`. This spec describes it for the build. **Where the wording of in-app copy in this spec and in the mockup differ, the mockup is the reference**, except for the states marked "not drawn", whose wording is set here.

The design sits inside the established system in `pipeline/design-system.md`. It adds a small number of new elements (section "Component Usage") and changes no token.

Decisions that were open at the reviews and are now settled, so nothing below is a toggle:

- The keys are **two steps**: eBird API key, then OpenWeather API key.
- **Run setup again** is the last thing on the Settings page, below Acknowledgments.
- The two words are **Needed** and **Optional**.
- The iCloud line and its **Go to iCloud Sync** button stay as drawn, including that both are hidden once that file or key is on this device.
- Sync API keys is offered inside the iCloud Sync step; the full iCloud disclosure is on the page; the exit is labeled **Skip setup**; Skip from the could-not-load state marks setup as seen (schema S-16).
- The detour's "nothing left unanswered" rule, its third in-memory member, and the three labels the detour state feeds are accepted.
- **Android gains location in this build**, so the Android flow has a real Location step.

## Visual Direction

Calm, plain, and unhurried. Setup is one full-window surface that shows one step at a time on the app's own background, in the app's own type and tokens, with the green accent used only for the one thing to do next and for what is already in place. It reads as the same product the user is about to open, and it never alarms: a missing essential is a neutral statement with where to add it, never an error, and nothing is disabled because something is missing.

The user should feel they are being walked through by something that tells them the truth about each step: what it is for, what a yes does, what leaves the device, and that every step can be passed over.

## Screens / Views

### The setup surface

A full-window panel in the place the Welcome screen held, at the Welcome screen's stacking level, a sibling of the app shell. `role="dialog"`, `aria-modal="true"`, accessible name `SETUP_DIALOG_NAME` = **Set up SnowRaven**.

Three parts, top to bottom:

1. **The band.** Drawn by the host, outside everything lazy, and it never scrolls. Left: the raven glyph and the SnowRaven wordmark. Right: **Documentation** (book-open icon, accent text, no border) and **Skip setup** (quiet bordered button). The brand gives way before the two controls do: the wordmark goes first, then the glyph, by content and not by a width threshold. On the closing step, once setup has loaded, Skip setup is not drawn; the step's own button is the exit.
2. **The scroller.** The only scrolling region. A short step is centered by auto block margins on the layout box, never by `justify-content: center` on the scroller.
3. **The step.** One column, at most 36rem wide. In a container at least 56em wide a step list (the rail) sits to its left.

**The step's parts, in order:**

- A head row: **Back** (arrow-left icon, absent on step 1), the position line `Step n of m`, and the tag **Needed** or **Optional** (absent on the welcome and closing steps).
- The heading, an `h1`. It takes focus on every step change.
- The body.
- The actions: one forward control, and beside it the passing control where the step asks something.
- The Next line, `Next: <name of the next step>`, in the one-column layout only (the rail replaces it), except on a detour, where it shows at every width.
- On the file and key steps, the iCloud line (below a hairline), where its conditions hold.

**The step list (rail), 56em and wider.** Title `Setup on this Mac` (the device word, see Content Notes). An ordered list of every step in this run with a numbered circle, the step name, the word `needed` in accent after the two essentials, and a check with the hidden text "in place" where that step's thing is in place. The current step is `aria-current="step"` on a raised white row with an accent number. Foot: `SnowRaven needs two of these to work. The rest add to it. Any step can be passed over, and Skip setup keeps what you have done.` The list is not interactive.

### Step order per platform

The order is fixed. A step that does not apply is not in the list and is not counted.

| Platform | Steps | Order |
|---|---|---|
| Mac | 8 | Welcome, eBird backup, Macaulay Library export, eBird API key, OpenWeather API key, Location, iCloud Sync, Finish |
| iPhone, iPad | 9 | Welcome, eBird backup, Macaulay Library export, eBird API key, OpenWeather API key, Location, Alerts, iCloud Sync, Finish |
| Windows | 7 | Welcome, eBird backup, Macaulay Library export, eBird API key, OpenWeather API key, Location, Finish |
| Android | 7 | Welcome, eBird backup, Macaulay Library export, eBird API key, OpenWeather API key, Location, Finish |
| Self-hosted web, secure context | 7 | Welcome, eBird backup, Macaulay Library export, eBird API key, OpenWeather API key, Location, Finish |
| Self-hosted web, plain HTTP | 6 | Welcome, eBird backup, Macaulay Library export, eBird API key, OpenWeather API key, Finish |

Step names as they appear in the list and the Next line: `Welcome`, `eBird backup`, `Macaulay Library export`, `eBird API key`, `OpenWeather API key`, `Location`, `Alerts`, `iCloud Sync`, `Finish`. Needed: eBird backup and eBird API key. Optional: every other step between Welcome and Finish.

### Host states

- **Loading.** The band (with Documentation and Skip setup) and, centered, a dashed circle and `Loading setup…`.
- **Could not load.** Heading `Setup could not load`. Text: `Nothing was changed. You can try again, or skip setup and open it later from the bottom of Settings.` Button: `Try again` (primary). Skip setup in the band closes and marks setup as seen, as in every other state (S-16).
- **Loaded.** The steps below.

### 1. Welcome

- Heading, first run: `Welcome, let's get you set up`. Re-run: `Set up SnowRaven`.
- Lede, first run: `SnowRaven turns your own eBird and Macaulay Library exports into a personal birding dashboard. Everything stays on this iPhone, and nothing is collected.` (device word per platform; on the web: `Everything stays on this server, and nothing is collected.`)
- Lede, re-run: `This is the same setup you saw at first launch. Each step shows what is already in place, and nothing here turns anything off or removes anything.`
- Second paragraph, both runs: `Two things make SnowRaven work: your **eBird backup** and an **eBird API key**. Everything else here adds to it.`
- Block title: `What setup covers on this iPhone`.
- A card with an ordered list of this run's steps (not Welcome or Finish). Each row: an icon tile (accent for a needed step, neutral for an optional one), the step name, its tag, and one line:
  - eBird backup, Needed: `The file SnowRaven reads. How to get it, and importing it.`
  - Macaulay Library export, Optional: `Your photos, audio, and video.`
  - eBird API key, Needed: `Lets SnowRaven ask eBird questions for you.`
  - OpenWeather API key, Optional: `Adds weather to the checklists you look up.`
  - Location, Optional: `Centers the map on you and measures distances.`
  - Alerts, Optional: `Tells you when a species you have never recorded turns up nearby.`
  - iCloud Sync, Optional: `Keeps your files the same on your Mac, iPhone, and iPad.`
- Fine line in the card: `You can pass over any step, the two needed ones included, and nothing is turned on unless you say yes. Setup can be opened again from the bottom of Settings.`
- Action: `Begin setup` (re-run: `Begin`), primary, with an arrow-right icon.

On Android the list is eBird backup, Macaulay Library export, eBird API key, OpenWeather API key, Location, and the position line reads `Step 1 of 7`.

### 2 and 3. eBird backup, Macaulay Library export

Same layout for both.

- Lede, eBird backup: `Your eBird backup is the export of every checklist you have submitted. It is one of the two things SnowRaven needs: nearly every tab reads it, from Statistics and Map Explorer to Life Lists.`
- Lede, Macaulay Library export: `Your Macaulay Library export lists the photos, audio, and video you have uploaded. SnowRaven reads it wherever it counts or shows your own media, such as Multimedia and the Media card on Statistics.`
- Block title `How to get it`, then a card with numbered steps and one outbound link.
  - eBird backup: 1 `Go to **ebird.org** → My eBird → **Download My Data**`; 2 `Save the download, and if it's a .zip unzip it to get MyEBirdData.csv` (file names in code style). Link: `Open eBird's download page`.
  - Macaulay Library export: 1 `Go to **macaulaylibrary.org** → **My Media**`; 2 `Set the media-type filter to **All** (not just Birds) so every item is included`; 3 `Click **Save Spreadsheet**; don't rename the downloaded file`. Link: `Open the Macaulay Library`. Fine line: `The download's name carries your Macaulay Library ID, which SnowRaven reads to link to your own media pages. That is why it should keep its name.`
  - One more numbered step on the phone and tablet apps. iPhone and iPad: `Save the download to the Files app, where the file picker can reach it.` Android: `Save the download where the file picker can reach it: Downloads or your files app.`
- Block title `Import it here`, or `Saved on this iPhone` once a file is saved. A card with the slot row as Settings draws it: an icon tile, the slot name (`eBird Backup` or `ML Export`), and a line.
  - No file: `Your eBird sightings export, used across most tabs` or `Your Macaulay Library export, powers the Multimedia tab`, with the pill `No file saved`.
  - A file: its name in medium weight, `· Saved <date>`, and where it came by iCloud the line `Up to date · From <device> (<kind>), uploaded <date>` with a small accent check. A quiet button to replace it: `Import new…` (apps on a phone or tablet) or `Upload new` (desktop apps and the web).
  - Status not readable: `Couldn't check whether a file is saved on this iPhone.` with the neutral tile.
- Status boxes, below the card, as they apply:
  - Importing: neutral box, `Importing <file name>. You can keep going; the import finishes without you.` (desktop and web: `Uploading`).
  - Refused: red box with the refusal sentence the import already produces (the mockup shows the eBird slot's "does not look like an eBird backup" sentence).
  - Just saved: green box, `**eBird backup saved.** The tabs that read it show your data as soon as you open them.` or `**Macaulay Library export saved.** …`.
- Actions:
  - No file: `Import file…` (phone and tablet apps) or `Upload file` (desktop and web), primary; beside it `Not now`.
  - While importing: the import button reads `Importing…` or `Uploading…`, is disabled with `aria-busy="true"`, and the second button reads `Continue`. Skip setup and Back stay operable.
  - A file is saved: `Continue`, primary, alone.
- The iCloud line, where its conditions hold (see "The iCloud line and the detour").

### 4. eBird API key

- Lede: `An API key is a private code SnowRaven uses to ask a service questions on your behalf. The eBird key is one of the two things SnowRaven needs. It is saved on this iPhone and sent only to eBird.`
- One card:
  - `What it is for`: `Anything that asks eBird a question needs it: a checklist for a weather lookup, a county species list for Targets, recent sightings for the Map Explorer, and the home-screen widgets and Alerts. It is free.` The clause `, and the home-screen widgets and Alerts` is on iPhone and iPad only.
  - Numbered steps: 1 `Sign in to your eBird account at **ebird.org**`; 2 `Go to ebird.org/api/keygen` (outbound link); 3 `Copy the key shown on that page and paste it below`.
  - Once a key is saved: a line with a small accent check, `A key is saved on this iPhone. Setup never shows it.`
  - The field. Label `eBird API Key`, placeholder `Paste your API key`. With a key saved: label `eBird API Key, replacement`, placeholder `Enter new key to replace`. Text input, `autocomplete="off"`, `autocapitalize="off"`, `spellcheck="false"`. The saved key is never rendered.
- Forward control, one button whose label follows the field and the saved state:
  - Nothing saved, field empty: `Not now` (secondary).
  - Text in the field: `Save and continue` with an arrow (primary). It saves, then moves on.
  - A key is saved, field empty: `Continue` with an arrow (primary).
- The iCloud line for keys, where its conditions hold.

### 5. OpenWeather API key

- Lede: `Adds the weather to any checklist you look up. The key is saved on this iPhone and sent only to OpenWeather.`
- One card:
  - `Before you get one`: `Used for weather only. The key must be subscribed to the “One Call by Call” plan, and subscribing needs a payment card on file with OpenWeather even though the first 1,000 calls a day are free.`
  - `The daily call limit`: `In your OpenWeather account’s Billing plans, set the daily call limit to 1,000, the free allowance, so you are never charged.` This is the one sentence FR-77 asks for, and Help is brought to the same words (see "Help sentences the build owes").
  - Numbered steps: 1 `Create a free account at openweathermap.org` (outbound link); 2 `Under API keys, copy the default key`; 3 `Under Billing plans, subscribe to **One Call by Call**`; 4 `Paste the key below`.
  - Saved line and field as on the eBird key step, with the label `OpenWeather API Key`.
- Forward control and iCloud line as on the eBird key step.

### 6. Location

Present in every app, and on the web version in a secure context only.

- Lede, iPhone and iPad: `SnowRaven uses your location to center the map on you, to measure distances, and for its home-screen widgets, which cannot ask for themselves. The app itself reads your location only while you are using it.`
- Lede, everywhere else: `SnowRaven uses your location to center the map on you and to measure distances. It reads your location only while you are using the app.`

**State: not asked.** One card with three items, then `Allow location` (primary) and `Not now`.

| Platform | First item's title | First item's text |
|---|---|---|
| Mac | `The question comes from macOS` | `macOS shows its own prompt, and you answer there. Saying yes here only raises that prompt.` Amended after QA, 2026-12-06: while the Mac's read is off (decision D-07) the step cannot tell whether macOS has asked, so it says `If macOS has not asked you before, it shows its own prompt, and you answer there. Saying yes here asks macOS whether SnowRaven may use location.` |
| iPhone | `The question comes from iOS` | `iOS shows its own prompt, and you answer there. SnowRaven asks for While Using the App only, never Always.` |
| iPad | `The question comes from iPadOS` | `iPadOS shows its own prompt, and you answer there. SnowRaven asks for While Using the App only, never Always.` |
| Web | `The question comes from your browser` | `Your browser shows its own prompt, and you answer there. Saying yes here only raises that prompt.` |
| Windows | `Windows decides` | `Saying yes here asks Windows whether SnowRaven may use location. Windows answers from its own location setting, and depending on your version of Windows it may ask you first. SnowRaven cannot see that setting without asking, so this step asks each time setup runs.` |
| Android | `Android decides` | `Saying yes here asks Android for location. If Android has not asked you before, it shows its own prompt, where you choose precise or approximate location, and while using the app or only this time. SnowRaven cannot see your answer without asking, so this step asks each time setup runs.` |

The Windows and Android sentences are true whether or not a prompt appears: they say the app will ask, never that a prompt will be shown and never that none will. The Android sentence says what Android's prompt offers and promises none of its words.

- Second item, `No position is kept`: `Setup does not keep, show, or send where you are. It only asks for the permission.` On Windows and Android the second sentence is left off, because there a yes is a real location request whose result is discarded.
- Third item, `Where coordinates go later`: `When you use a location control, your coordinates stay on your device. They are sent outward only if you then run a search or a lookup with them.` On iPhone and iPad it continues: ` A home-screen widget, if you add one, reads your location each time iOS refreshes it and sends it to eBird with your own key to find nearby reports.` (iPadOS on iPad).

**State: waiting for the system's answer.** Neutral box: `**Waiting for iOS to answer.** You can keep going; the answer is taken whenever it arrives.` (the platform's name; on the web `your browser`). The yes is hidden. Action: `Continue`. Back and Skip setup stay operable. *Amended after QA, 2026-12-06: names no prompt.* It read `**Waiting for your answer.** iOS is asking in its own prompt. You can keep going; the answer is taken whenever you give it.`, which was untrue for as long as the state lasted on a Windows that answers from its setting, and on any platform that answers without a prompt (test-report finding 2). The announcement and the closing step's row below were amended with it.

**State: allowed.** Green box. After a yes in this run: `**Location is allowed.** No position was kept.` (Windows: `**Location is on.** …`). On arrival, where the state can be read and is already allowed: `**Location is already allowed for SnowRaven.** No position was kept.` Then a card holding only the `Where coordinates go later` item. Action: `Continue`.

**State: refused.** Amber box: `**Location is off for SnowRaven.**` followed by the sentence the location controls themselves show for a refusal on that platform, from `describeLocationError`:

- iPhone, iPad: `Allow location for SnowRaven in Settings → Privacy & Security → Location Services, then try again.`
- Mac: `Location access was denied. Grant permission in System Settings → Privacy & Security → Location Services.`
- Windows: `Turn on location in Windows Settings → Privacy & security → Location, then try again.`
- Android: `Allow location for SnowRaven in Settings → Apps → SnowRaven → Permissions → Location, and make sure Location is turned on, then try again.`
- Web: `Location access was denied. Allow location access in your browser settings.`

Then a paragraph, and `Continue`. No second yes is offered in this state.

- Mac, iPhone, iPad, web: `Setup cannot ask again, because iOS has already been told no. Everything else in SnowRaven works without it: you can type coordinates or search for a place by name.` (the platform's name; on the web `the browser`).
- Windows: `Every location control in SnowRaven checks with Windows again when you press it, so nothing more is needed here once the setting is on. Everything else in SnowRaven works without it: you can type coordinates or search for a place by name.`
- Android: `Every location control in SnowRaven asks Android again when you press it, so nothing more is needed here once location is allowed. Everything else in SnowRaven works without it: you can type coordinates or search for a place by name.`

**Arrival states.** On the Mac, iPhone, iPad and the web the step arrives in whichever of not asked, already allowed or already refused the platform reports. **On Windows and Android the app cannot read the permission without asking, so the step always arrives as not asked, on the first run and on every re-run, and shows only this run's own answer afterward.**

**State: the request failed without being refused (not drawn).** A yes answered by "unavailable" or a timeout is not a refusal. The step returns to its not-asked layout with a neutral box above the card carrying the location controls' own sentence for that failure (`Location request timed out. Try again or enter coordinates manually.` or `Unable to determine your location. Try again or enter coordinates manually.`). `Allow location` and `Not now` are both offered, and the forward control works. On Android this state is reachable with the permission granted, because the request there is a real position fix with a ten second limit. The closing step's Location row then reads as not known (dashed circle): `**Not known.**` followed by the same sentence.

### 7. Alerts (iPhone and iPad)

- Lede: `Tells you when eBird reports a species you have never recorded near a place you choose. Turning it on is also what asks for permission to send notifications.`

**State: off.** Block title `What a yes does`, a card with four items:

- `Notifications`: `If iOS has not asked you before, it asks whether SnowRaven may send notifications when you turn Alerts on. That prompt is the notification permission, and setup never asks for it any other way.` (iPadOS on iPad). *Amended after QA, 2026-12-06: true in every notification state, and names the device's system.* It read `iOS asks whether SnowRaven may send notifications at the moment you turn Alerts on. ...`, which was untrue where notifications were already allowed or refused (the item shows in all three states while Alerts is off) and said iOS on an iPad (test-report, attempt 2, finding 6; decision D-42).
- `What a check sends`: `A check sends the chosen coordinates to eBird with your own key, the same nearby-sightings request Nearby Lifers makes. Nothing is sent to the developer.`
- `Its settings`: `The place, radius, cadence, and quiet hours are set in Settings, under Alerts. Setup sets none of them.`
- `Turning it off`: `Switch Alerts off there at any time, and every scheduled check and pending notification stops at once.`

Then the needs list (below), then `Turn on Alerts` (primary) and `Not now`.

**The needs list.** Block title `Alerts begins checking once these three exist`. A card with three rows, each with a state icon (accent circle-check for in place, neutral circle for not yet, dashed circle for not known or arriving):

- `An eBird API key`: `**Saved.**` or `**Not saved yet.** Add it in Settings, under API Keys.`
- `Your eBird backup`: `**Saved.**`, `**Still importing.**`, `**No file saved yet.** Import it in Settings, under Default Files.`, or `**Not known.** SnowRaven couldn't check whether a file is saved.`
- `A place to measure from`: `**Chosen.** It is changed in Settings, under Alerts.` or `Chosen in Settings, under Alerts. Setup does not choose one.`

Fine line under the rows, one of:

- `Until all three exist, nothing is checked.`
- `All three exist, so Alerts begins checking once it is on.` **(Not drawn: all three in place while Alerts is still off.** The step is the off state above with all three rows in place and this fine line. `Turn on Alerts` and `Not now` are offered as usual.)
- `All three exist, so Alerts is checking.`

**State: waiting for the notification answer.** Neutral box: `**Waiting for iOS to answer.** You can keep going; the answer is taken whenever it arrives.` (iPadOS on iPad). Action: `Continue`. *Amended after QA, 2026-12-06: names no prompt.* It read `**Waiting for your answer.** iOS is asking about notifications in its own prompt.`, which was untrue for as long as the state lasted once notifications had been answered before, when iOS answers without a prompt; it now takes the location step's waiting words and platform name (decision D-41). This state has no announcement and the closing step's Alerts row has no waiting line, so neither changed.

**State: on.** Green box: `**Alerts is on.** Its place, radius, cadence, and quiet hours are in Settings, under Alerts.` when a place is chosen, else `**Alerts is on.** Choose the place to measure from in Settings, under Alerts.` If notifications were refused, an amber box below it: `Notifications are off for SnowRaven, so checks fill the inbox but no banner is sent. Turn them on in Settings, Notifications, SnowRaven.` Then the needs list and `Continue`.

**State: still checking** (every first launch meets it for a moment). Neutral box: `**Checking whether Alerts is on.** This takes a moment after launch. You can wait, or keep going and turn it on later in Settings, under Alerts.` Action: `Continue`.

### 8. iCloud Sync (Mac, iPhone, iPad)

- Lede: `Keeps your eBird backup, ML export and eBird bar-chart files the same on every Mac, iPhone and iPad signed in to your iCloud account.`

**State: available, off.** In this order:

1. The file's conditional sentence (neutral note box, cloud icon), only when a file was imported, or is importing, earlier in this run: `If your other devices already sync a copy, **turning iCloud Sync on sends what you imported on this Mac earlier in setup to them and replaces theirs**, because the copy imported most recently is the one kept.`
2. Block title `Before you turn it on`, and a card with Settings' own turn-on note in full (`enableNoteItems`), unchanged: `What goes to iCloud`, `Whose account`, `What happens now`, `Turning it off`.
3. The key's conditional sentence (neutral note box), only when a key was saved earlier in this run: `If your other devices already share a key, **turning Sync API keys on sends what you saved on this Mac earlier in setup to them and replaces theirs**, because the key changed most recently is the one kept.`
4. A card: `Sync API keys`, `Keeps your eBird and OpenWeather keys the same on every Mac, iPhone and iPad that also turns this on.`, the reason line `Turn on iCloud Sync first.`, and a quiet button `Turn on Sync API keys` that is `aria-disabled="true"` and described by the reason line. It stays focusable and does nothing.
5. Actions: `Turn on iCloud Sync` (primary) and `Not now`.

Neither sentence claims anything about what iCloud holds, and neither names a device or a date. Each sits before the yes it bears on. Neither shows when nothing was added in this run.

**State: iCloud Sync on, Sync API keys not yet answered.**

1. Green box: `**iCloud Sync is on.**` followed by what happened, one of:
   - `Your eBird backup from this Mac went up to iCloud, and your other devices take it at their next check.` (both files: `Your eBird backup and Macaulay Library export … take them …`)
   - `Your eBird backup arrived from <device name>. It shows as in place on the closing step, and on the earlier steps if you go back.` (both: `… They show …`)
   - both of the above, in that order, when one file went up and the other arrived
   - `The files on this Mac go up to iCloud.` (files here that were not imported in this run)
   - `A file you import on any of your devices goes up to iCloud and arrives on the others.` (no file anywhere yet)
2. The key's conditional sentence, when a key was saved in this run.
3. Block title `Sync API keys too?`, and a card with `Keeps your eBird and OpenWeather keys the same on every Mac, iPhone and iPad that also turns this on.`, Settings' own key note in full (`enableKeysNoteItems`): `What goes to iCloud`, `Whose account`, `How Apple protects it`, `Which devices`, `What happens next`, `How to stop`, and the fine line `Nothing is written to iCloud until you choose Turn on.`
4. Actions: `Turn on Sync API keys` (primary) and `Not now`. Here `Not now` is the decline for Sync API keys.

**State: both on.** The first green box, then a second: `**Sync API keys is on.** A key arrived from <device name>.` or `**Sync API keys is on.** The keys you save go up to iCloud.` Action: `Continue`.

**State: not available.** Amber box with Settings' own reason for that case (`AVAILABILITY_NOTES`). Drawn for signed out: `**iCloud Sync cannot be turned on yet.** Sign in to iCloud in System Settings (or Settings on iPhone and iPad) to use sync.` Then `Once you are signed in, turn it on in Settings, under iCloud Sync.` Action: `Continue`. The other unavailable reasons use the same box with their own sentence.

**State: still checking.** Neutral box: `**Checking whether iCloud can be used on this Mac.** This takes a moment after launch. You can wait, or keep going and turn it on later in Settings, under iCloud Sync.` Action: `Continue`. No yes is drawn.

### The iCloud line and the detour

**The line.** Under the actions of the eBird backup, Macaulay Library export, eBird API key and OpenWeather API key steps, below a hairline:

- Lead, in the text color: `Already use SnowRaven on another Mac, iPhone, or iPad?`
- On a file step: `iCloud Sync, later in setup, brings this file from it, so you can pass this step.`
- On a key step: `Sync API keys, offered with iCloud Sync later in setup, brings your keys from it if it shares them, so you can pass this step.`
- Beside it, a quiet button: `Go to iCloud Sync`.

The line does not state the replace consequence. That is said only on the iCloud Sync step, by the two conditional sentences.

**When it shows.**

| Element | Shows when |
|---|---|
| The line on a file step | Mac, iPhone or iPad; iCloud is known to be available; iCloud Sync is off; and that file is not on this device |
| The line on a key step | Mac, iPhone or iPad; iCloud is known to be available; Sync API keys is off; and that key is not on this device |
| `Go to iCloud Sync` | The line shows, and iCloud Sync is off |

So the key steps can show the line with no button (iCloud Sync on, Sync API keys off), and its words stand alone. The line and the button are absent while iCloud's availability is still being found out, appear with no relaunch once it settles as available, and are absent where iCloud is known to be unavailable and on Windows, Android and the web. Hiding the line once that file or key is on this device is a departure from the schema, accepted at sign-off: the line's whole point is "you can pass this step", which is no longer advice once the thing is there.

The words `later in setup` are dropped once the iCloud Sync step will not be met again in the order (see the pass-over rule): `iCloud Sync brings this file from it, so you can pass this step.` and `Sync API keys, offered with iCloud Sync, brings your keys from it if it shares them, so you can pass this step.`

**The detour.** `Go to iCloud Sync` only moves: no prompt, no opt-in, no marker. On a key step it first saves text typed in the field, as the forward control does. It shows the iCloud Sync step early and remembers the step it was pressed on.

While on the iCloud Sync step reached this way:

- The position line reads `Step 7 of 8, opened early from step 2` (the real numbers).
- The Next line shows at every width and says where both controls lead: `Next: back to step 2, eBird backup`.
- In the step list, the step that was left carries a second line, `You return here`.
- The step's own controls keep their labels (`Turn on iCloud Sync`, `Not now`, `Continue`, `Turn on Sync API keys`).
- The forward control (`Not now` or `Continue`) and Back both return to the step that was left. That step shows whatever has arrived or is arriving, and the flow continues in order from there, so Location and Alerts are still met.

**The pass-over rule.** When the order next reaches the iCloud Sync step going forward, it is passed over only when nothing on it is left unanswered:

- iCloud Sync was answered on a detour (a yes, or the forward control pressed there while iCloud was available), and
- iCloud Sync is off, or Sync API keys is on, or Sync API keys was declined (its `Not now`, pressed while iCloud Sync was on).

The third bullet's "declined" is the third in-memory member the detour state holds, beside "where the detour returns to" and "answered on a detour". All three live in memory for the run only.

If iCloud Sync was turned on during a detour and Sync API keys was neither accepted nor declined (the user went Back), the step is shown again in its place in the order, already on, offering Sync API keys. The key steps' `later in setup` therefore never points at a step the user will not meet.

When the step will be passed over:

- The step before it says so in its Next line: `Next: Finish. iCloud Sync was opened earlier and is not asked again.`
- In the step list, the iCloud Sync item ahead carries a second line: `Opened earlier, not asked again`.
- Nothing about a passed-over step reads as answered or done beyond what is true: it gets the "in place" check only if iCloud Sync is on.
- Passing over happens going forward only. Back from the closing step still shows the iCloud Sync step.
- The closing step reports iCloud Sync as it is.

**Detour states not drawn, and how each behaves.**

- **iCloud becomes unavailable while on the detour.** The step shows its not-available state. The forward control and Back both return to the step that was left, and **no answer is recorded**: the step is met again in its place in the order, and is not passed over.
- **A key save fails on the jump.** No detour begins. The user stays on the key step, and the save error shows there as it does for the forward control: `Could not save key. Please try again.` in the red box, announced assertively, with the typed text kept in the field.

### 9. Finish (the closing step)

- Heading: `Setup is finished`.
- Lede: `Here is what is in place on this iPhone, and where to find the rest. Nothing will ask you about any of it again.`
- **The verdict**, one status box holding no control, in one of these forms:
  - Both in place (green): `**SnowRaven has the two things it needs.** Your eBird backup and your eBird API key are both saved.`
  - One or both missing (neutral, circle icon; never amber or red): `**SnowRaven still needs your eBird backup and an eBird API key.** Add the backup in Settings, under Default Files, and the key in Settings, under API Keys. Until then, the tabs that need them show how to add them.` With one missing, only that one is named (`… still needs an eBird API key.** Add the key in Settings, under API Keys. Until then, the tabs that need it show how to add it.`).
  - The backup is still importing (neutral, dashed circle): `**Your eBird backup is still importing.** It finishes without you.` then ` Your eBird API key is saved.` or ` SnowRaven still needs an eBird API key: add it in Settings, under API Keys.`
  - The backup could not be checked (neutral, dashed circle): `**SnowRaven couldn't check your eBird backup.** Settings, under Default Files, shows whether it is saved.` then ` Your eBird API key is saved.` or ` It still needs an eBird API key too: add it in Settings, under API Keys.`
- Block title `What SnowRaven needs`, a card with two rows: `eBird backup`, `eBird API key`.
- Block title `Extras`, a card with the rows that apply, in setup's order: `Macaulay Library export`, `OpenWeather API key`, `Location`, `Alerts`, `iCloud Sync`. Fine line: `Setup can be opened again from the bottom of Settings.`
- Action: `Start using SnowRaven` (re-run: `Back to Settings`), primary. No Skip setup in the band.

**Row wording.** Each row is a state icon (accent circle-check: in place; neutral circle: not in place; dashed circle: not known or arriving), the name, and a line.

| Row | State | Line |
|---|---|---|
| A file | Saved | `**Saved.** <file name>, <date>.` |
| A file | Importing | `**Still importing.** It finishes without you. Settings, under Default Files, shows the result.` |
| A file | None | `**No file saved.** Import it in Settings, under Default Files, in the eBird Backup row.` (or `the ML Export row`) |
| A file | Not checkable | `**Not known.** SnowRaven couldn't check whether a file is saved. Settings, under Default Files, shows it.` |
| A key | Saved | `**Saved.**` |
| A key | None | `**No key saved.** Add it in Settings, under API Keys.` |
| Location | Allowed | `**Allowed.**` (Windows: `**On.**`) |
| Location | Refused | `**Off for SnowRaven.**` and the platform's refusal sentence |
| Location | Still waiting (amended after QA, 2026-12-06: names no prompt) | `**Still waiting for an answer.**` |
| Location | Not asked (Mac, iPhone, iPad, web) | `**Not asked.** Any location control asks when you press it, such as Use my location in Settings, under Default Location.` |
| Location | Not asked (Windows, Android) | `**Not asked in this run.** Setup did not ask Windows about location this time, and SnowRaven cannot see the Windows setting without asking. Any location control asks when you press it, such as Use my location in Settings, under Default Location.` (Android: `Android` in both places) |
| Alerts | On | `**On.** Its place, radius, cadence, and quiet hours are in Settings, under Alerts.` With notifications refused, `Notifications are off for SnowRaven, so no banner is sent.` comes first. |
| Alerts | Off | `**Off.** Turn it on in Settings, under Alerts.` |
| Alerts | Still checking | `**Not known yet.** SnowRaven is still checking. Settings, under Alerts, shows it.` |
| iCloud Sync | On | `**On.** Sync API keys is on too.` or `**On.** Sync API keys is off; it is in Settings, under iCloud Sync.` |
| iCloud Sync | Off | `**Off.** Turn it on in Settings, under iCloud Sync.` |
| iCloud Sync | Still checking | `**Not known yet.** SnowRaven is still checking. Settings, under iCloud Sync, shows it.` |

On Windows and Android a re-run that passes the Location step with `Not now` shows `Not asked in this run`, never `Off`, because the app does not know.

### Settings: the way back in

A new section, **Setup**, is the very last thing on the Settings page, below Acknowledgments. It follows the page's existing section pattern (uppercase section head, one card).

- Text: `Walk through setup again: your two data files, your API keys, and the permissions and opt-ins on this iPhone. It shows what is already in place and removes nothing.` On the web version over plain HTTP, where no step asks: `Walk through setup again: your two data files, your API keys. It shows what is already in place and removes nothing.`
- Button: `Run setup again` (the quiet button register).

A re-run opens at step 1 with the re-run heading and lede. Every step shows what is already in place. Closing it by any exit returns to Settings with focus on `Run setup again`.

### Documentation above setup

`Documentation` in the band opens the app's Help overlay above the flow. Close or Escape returns to the same step with focus on `Documentation`. The mockup draws a stand-in for the overlay showing the Getting Started words proposed below.

### What the mockup's review bar is

The dark bar above the device frame in `design.html` is review tooling, not part of the app. So are the "Simulated system prompt" cards, which stand in for prompts the operating system or browser draws in its own words, and the dashed "Mockup note" boxes.

## Component Usage

Everything interactive renders through the app's `Button` and `Link` primitives, and outbound links through `OutboundLink` (each owns its dispatch through `openNewTabLink`). The brand mark is `RavenGlyph`. File import goes through the existing import path and its refusal registry; key saves through the storage seam.

**Existing patterns reused as they are**

- The card (`.sr-card`: 1px `--sr-border`, radius 10, `--sr-surface`).
- The quiet button (`.sr-btn-quiet`): `Skip setup`, `Go to iCloud Sync`, `Import new…`, `Run setup again`.
- The Settings file-slot row, with its tile, name, line, `No file saved` pill and the "Up to date" sync line.
- Settings' section head and card for the new Setup section.
- Settings' iCloud turn-on notes (`enableNoteItems`, `enableKeysNoteItems`, `ENABLE_KEYS_FINE`, `AVAILABILITY_NOTES`), rendered from the same source, not retyped.
- `describeLocationError` for every refusal and failure sentence on the Location step.
- Lucide icons: arrow-left, arrow-right, book-open, external-link, file-up, file-check, file-question, key-round, map-pin, bell, cloud, circle-check, circle, check, triangle-alert.

**New elements**

| Element | What it is | Where |
|---|---|---|
| Setup panel and band | The full-window surface and its fixed top band | Host |
| Step list (rail) | Non-interactive ordered list with `aria-current="step"` | 56em and wider |
| Step head | Back, position line, tag | Every step |
| Setup button (`.sr-setup-btn`) | A larger button register for the step's own actions, primary and secondary | Every step |
| Tag (`.sr-setup-tag`) | The words Needed and Optional, as text in a small non-interactive capsule | Welcome list, step head |
| Status box (`.sr-setup-status`) | One line of state with an icon: neutral, note, in place, off, error | Every step that has a state |
| Note box | The status box's neutral form with a cloud icon, for the two conditional sentences | iCloud Sync step |
| Item list (`.sr-setup-item`) | A title and a paragraph, stacked in a card | Disclosures |
| Numbered how-to (`.sr-setup-how`) | Small numbered circles and a line each | File and key steps |
| Summary list (`.sr-setup-sum`) | Rows with a state icon, name and line | Alerts needs list, closing step |
| iCloud line (`.sr-setup-wayout`) | A hairline, a sentence and an optional quiet button below the actions | File and key steps |
| Dashed circle (`.sr-setup-dash`) | The glyph for not known, arriving, or waiting | Status boxes, summary rows, loading |

**Departures from the app's patterns, each deliberate**

1. **Not a `ModalDialog`.** Setup is a full-window dialog of its own, as the Welcome screen it replaces was, because it holds a scrolling multi-step surface and a fixed band rather than a centered sheet.
2. **Focus goes to the heading on each step change**, not to the first control, so a screen reader hears where it is before what it can press. The heading is `tabindex="-1"`.
3. **A larger button register** for the step's own actions (2.5rem tall, radius 9, 0.875rem semibold). The app's standard buttons read as too slight for the one decision on a full-window step. Quiet buttons keep the app's existing register.
4. **The tag is not the filter pill.** It is text, has no pressed state and no hover, and is never the only carrier of meaning: the same word is in the accessible description of the heading.
5. **A missing essential is neutral, never amber or red.** Amber is kept for a permission that is off or iCloud being unavailable; red for a refused import or a failed save.
6. **A calm note for the replace consequence.** The two conditional sentences use the neutral box with a cloud icon rather than a warning, by direction: the line shows on every Apple device, first or second, because the app cannot tell them apart.
7. **A secondary action below the step's actions**, under a hairline (the iCloud line). Nowhere else in the app does a navigation shortcut sit beneath the primary controls.
8. **The exit lives in the band**, away from the step's controls, and disappears on the closing step.

**Departures from the schema, accepted at sign-off** (the schema is being brought to match)

- The iCloud line and its button are hidden once that file or key is on this device.
- The detour state feeds three labels: the step list's second lines, the Next line, and the dropping of `later in setup`.
- The position line adds `, opened early from step N` on a detour.
- A third in-memory member records that Sync API keys was declined, for the "nothing left unanswered" rule. "Declined" is the step's own `Not now` pressed while iCloud Sync is on.

## Design Tokens Applied

All color is through `var(--sr-*)` in both themes. No new token.

**Surface and type**

| Element | Values |
|---|---|
| Panel | `--sr-bg`, text `--sr-text`, the app's sans stack; container `sr-setup` (inline-size) |
| Band | padding 10px 20px plus the safe-area insets (`.sr-ios-app` and `.sr-android-app` twins); bottom border 1px `--sr-border`; brand box 2rem tall; wordmark 1.0625rem; glyph 1.375rem, clamped 22px to 32px |
| Step column | max-width 36rem; padding 26px 20px 32px plus insets |
| Two-column layout | at container width 56em and up: grid `14.5rem minmax(0, 36rem)`, column gap 4rem, max-width 60rem, padding-top 44px, rail sticky at 44px |
| Heading | 1.5rem, 700, letter-spacing -0.02em, line-height 1.2 (could-not-load heading 1.25rem) |
| Lede | 0.875rem, line-height 1.6, `--sr-text-muted`; bold spans `--sr-text` 600 |
| Position line, block titles, rail title | 0.6875rem, 600, uppercase, letter-spacing 0.07em, `--sr-text-muted` |
| Item title / item text | 0.8125rem 600 `--sr-text` / 0.8125rem line-height 1.55 `--sr-text-muted`; item padding 12px 16px |
| Fine line | 0.75rem, `--sr-text-muted`, top border 1px `--sr-border-subtle`, padding 10px 16px 12px |
| Next line | 0.75rem, `--sr-text-muted`, margin-top 14px |

**Controls**

| Element | Values |
|---|---|
| Setup button | min-height 2.5rem, padding 0.5rem 1.25rem, radius 9, 0.875rem 600, border 1.5px `--sr-border-input`, `--sr-surface`, `--sr-text` |
| Setup button, primary | `--sr-accent` fill and border, `--sr-on-accent` text; hover `--sr-accent-strong`; dark theme hover adds a 3px `--sr-accent-border` ring |
| Busy / inoperable | `disabled` at opacity 0.65 (import running); `aria-disabled="true"` at opacity 0.72 (Sync API keys before iCloud Sync) |
| Documentation, Back | accent or text color, no border; hover fill `--sr-accent-bg` |
| Skip setup | quiet button, 0.8125rem, border `--sr-border-medium` |
| Key field | border `--sr-border-input`; focus: 2px `--sr-accent` outline, `--sr-focus-halo` 4px ring; 16px minimum font size on the phone tier |
| Actions row | gap 10px, margin-top 20px; stacked and full width at 480px and under |
| Phone tier, 640px and under | every button, link and field at least 44px tall |

**New elements**

| Element | Values |
|---|---|
| Tag | inline-flex, min-height 1.25rem, padding 0.05rem 0.5rem, radius 0.75rem, 0.6875rem 600, letter-spacing 0.01em, line-height 1.3; Optional: border `--sr-border`, fill `--sr-surface-subtle`, text `--sr-text-muted`; Needed: border `--sr-accent-border`, fill `--sr-accent-bg`, text `--sr-accent`; 4px left margin after a title |
| Status box | flex, gap 10px, padding 11px 14px, radius 8, border 1px, 0.8125rem, line-height 1.5, margin-bottom 14px; icon 1rem |
| Status: neutral and note | border `--sr-border`, fill `--sr-surface-subtle`, text `--sr-text`, icon `--sr-text-muted` (note: the cloud icon) |
| Status: in place | fill `--sr-accent-bg`, border `--sr-accent-border`, icon `--sr-accent`, text `--sr-text` |
| Status: off | fill `--sr-warning-bg`, border `--sr-warning-subtle`, text and icon `--sr-warning` |
| Status: error | fill `--sr-error-bg`, border `--sr-error-border`, text and icon `--sr-error` |
| iCloud line | margin-top 22px, padding-top 16px, top border 1px `--sr-border`; flex wrap, gap 10px 16px; the sentence `flex: 1 1 16rem` at 0.8125rem `--sr-text-muted`, its lead `--sr-text` 600; the button is the quiet button |
| Step list item | padding 7px 12px, radius 8, 0.8125rem `--sr-text-muted`; number circle 1.375rem, `--sr-border` fill, 0.6875rem 700; current: `--sr-surface`, `--sr-text` 600, `--sr-card-shadow`, number in `--sr-accent` / `--sr-on-accent` |
| Step list `needed` | 0.6875rem 600 `--sr-accent` |
| Step list second line | its own line under the name, indented by the number circle and gap (`calc(1.375rem + 10px)`), 0.6875rem 500 `--sr-text-muted` |
| Icon tile | 2.125rem square, radius 9; needed: `--sr-accent-bg` / `--sr-accent`; optional: `--sr-surface-subtle` / `--sr-text-muted` |
| Summary row | padding 12px 16px, gap 12px, rows divided by 1px `--sr-border-subtle`; icon `--sr-accent` when in place, else `--sr-text-muted` |
| Dashed circle | 1rem, 1.5px dashed, current color |

**Contrast, measured on the final mockup** (text against the background actually behind it, composited; the same figures in Chromium and in WebKit). Text needs 4.5:1, icons 3:1.

| Element | Light | Dark |
|---|---|---|
| Needed tag (11px, 600) | 5.09:1 | 7.75:1 |
| Optional tag (11px, 600) | 4.80:1 | 5.81:1 |
| Note box, text and bold clause | 17.17:1 | 13.55:1 |
| Note box, cloud icon | 4.80:1 | 5.81:1 |
| Closing verdict, still needed | 17.17:1 | 13.55:1 |
| iCloud line, sentence | 5.05:1 | 7.76:1 |
| iCloud line, lead | 18.06:1 | 18.10:1 |
| `Go to iCloud Sync` | 18.87:1 | 16.12:1 |
| Position line, Next line | 5.05:1 | 7.76:1 |
| Step list `needed` | 5.46:1 | 10.35:1 |
| Step list name and second line | 5.05:1 | 7.76:1 |

The Optional tag in the light theme, at 4.80:1, is the tightest. Any change to `--sr-text-muted` or `--sr-surface-subtle` re-measures it.

**Thresholds to re-measure in the built app.** The 56em container width for the step list, the 640px and 480px phone tiers, and the band's behavior were set against the mockup's container. Each is re-measured against the real container in the built app, in Inter as well as the system face.

**Measured on the mockup.** With the largest text (200%) the band takes 85 px of a 640 by 360 px window, and 165 px of a 320 by 568 px window, with Documentation and Skip setup both in view and the brand hidden. Skip setup therefore stays in the band at every size; it does not scroll with the step.

## Interaction Notes

**Moving through the flow**

- One forward control per step. `Not now` is the passing control on every step that asks something, including the two needed steps, and it is never disabled. Nothing in the flow is disabled because an essential is missing.
- Arriving at a step, going Back, `Not now`, Skip setup, finishing and re-running call no permission request and no opt-in. Only a step's yes does.
- Back shows the earlier step in its current state and undoes nothing.
- **Skip setup** closes the flow from any step and from the loading and could-not-load states, keeps everything done so far, and marks setup as seen. Escape does the same when nothing is open above the flow.
- An import that is running keeps running when the user moves on, Skips or finishes.
- Text typed in a key field and not saved is discarded by Back and Skip setup. The forward control and `Go to iCloud Sync` save it first; if the save fails the user stays on the step with `Could not save key. Please try again.`
- After the flow closes on a first run the app shows the tab it launched on. Nothing in the app mentions setup again; the tabs' own "setup required" panels are unchanged.

**The one disabled control and the one inoperable offer**

- A slot's import button while that slot's import is running: `disabled`, `aria-busy="true"`.
- `Turn on Sync API keys` before iCloud Sync is on: `aria-disabled="true"`, focusable, described by `Turn on iCloud Sync first.`

**Layering and Escape.** Escape acts on the innermost layer only: Documentation if it is open, otherwise the flow. A system prompt keeps the key to itself.

**Focus**

- Opening the flow, and every step change, moves focus to the step's heading. The heading is described by the position line and the tag (`aria-describedby`), so it reads as "eBird backup, Step 2 of 9, Needed".
- A state change inside a step (a yes answered, an import finished) does not move focus.
- Tab is held inside the flow, or inside Documentation while it is open.
- Closing Documentation returns focus to `Documentation`. Closing a re-run returns focus to `Run setup again`. Closing a first run moves focus to the app's main region, never to the body.

**Announcements.** One polite live region, and an assertive one for refusals and failures. *Amended after QA, 2026-12-06:* when an import or a location yes ends in a refusal, a failure or a cancel, its waiting line (`Uploading <file name>.`, `Waiting for <platform> to answer.`) is withdrawn from the polite region if it is still the region's content, so the region holds a result or nothing, never a waiting line (test-report, attempt 2, finding 10; decision D-43). The Alerts waiting state announces nothing.

| Event | Announcement | Assertive |
|---|---|---|
| Import started | `Importing <file name>.` (desktop and web: `Uploading`) | no |
| Import finished | `eBird backup saved.` / `Macaulay Library export saved.` | no |
| Import refused | the refusal sentence | yes |
| Key saved | `eBird key saved.` / `OpenWeather key saved.` | no |
| Key save failed | `Could not save key. Please try again.` | yes |
| Location yes pressed, answer pending (amended after QA, 2026-12-06: names no prompt) | `Waiting for iOS to answer.` (the platform's name; on the web `your browser`) | no |
| Location allowed | `Location is allowed.` (Windows: `Location is on.`) | no |
| Location refused | `Location is off for SnowRaven.` and the platform's sentence | yes |
| Alerts on | `Alerts is on.` | no |
| Alerts on, notifications refused | `Alerts is on. Notifications are off for SnowRaven, so checks fill the inbox but no banner is sent.` | no |
| iCloud Sync on | `iCloud Sync is on.` (adds ` Your files arrived from another device.` when any did) | no |
| Sync API keys on | `Sync API keys is on.` | no |

**Accessibility notes**

- The dialog's accessible name is `Set up SnowRaven`. The existing harnesses find the surface by that name and dismiss it with Escape once focus is inside.
- The step list is an `ol` labeled by its title; the current step is `aria-current="step"`; the check carries the hidden text "in place". The welcome list, the how-to lists and the summary lists are real lists, each labeled by its block title.
- Needed and Optional are text, in the step head, the welcome list and (as `needed`) the step list. Color never carries the difference alone: an optional step's tile is also neutral, but the word is always there.
- State is never color alone: every status box and summary row has an icon and a bold first clause.
- Every outbound link ends with the hidden text "(opens in a new tab)".
- Icons are `aria-hidden`.
- Targets are at least 44 by 44 px at phone width; fields are 16px there so iOS does not zoom on focus.
- Hover looks sit inside `@media (hover: hover)` with their not-when-inert guards inside `:where()`.
- Focus rings: the app's own on controls; 3px `--sr-accent` with a 4px offset on the heading.
- Verified on the mockup at 320px and at 200% text, in both themes, in Chromium and WebKit, in Inter and in the system face: no horizontal scroll, no clipped text, no control out of view.
- Not verified by this stage: a real screen reader, a real device, and the built app.

**Android: the surface that changes outside setup**

With location arriving on Android, the five existing location controls appear there exactly as they are drawn on every other platform. They need no new design. They are named here so the build and its tests know the surface changed:

1. The Map Explorer's round location button.
2. `Use my location` in the Map Explorer's filters sidebar.
3. `Use my location` in Settings, under Default Location.
4. `My location` on Targets.
5. The Weather tab's `Current` lookup.

Each shows the Android sentences from `describeLocationError` when a request is refused, times out or cannot find a position. Any F-Droid picture in the phone or tablet set that draws a surface where one of these controls now appears is retaken before the tag; those pictures are a published surface and wait for the user's yes.

## Motion Spec

All motion is CSS. No library.

- Step change, forward: `cubic-bezier(0.2, 0, 0, 1)`, 180ms, opacity 0 to 1 with a 10px slide in from the right; origin n/a (translate); reduced motion: none, the step simply appears; CSS.
- Step change, back: same easing and duration, 10px slide in from the left; reduced motion: none; CSS.
- A status box that has just appeared (a yes answered, a file saved, a refusal): ease-out, 160ms, opacity only; reduced motion: none; CSS.
- Button, link and field hover and focus: ease-out, 120ms, on background-color, border-color, box-shadow and opacity only; reduced motion: no transition; CSS.
- Documentation opening above the flow: the Help overlay's existing motion, unchanged.
- Nothing else moves. No progress animation, no spinner beyond the app's existing busy state on the import button. All animation is declared inside `prefers-reduced-motion: no-preference`.

## Content Notes

**Tone.** Plain statements in the second person. Each step says what the thing is for, what a yes does, and what leaves the device. No reassurance, no exclamation, no urgency. A missing thing is stated with where to add it. No em dashes. American spelling. Serial comma in the flow's own sentences; Settings' own iCloud notes are rendered as Settings words them.

**The device word.** `this Mac`, `this iPhone`, `this iPad`, `this server` (web), `this device` (Windows, Android), as Settings computes it. The system's name where a sentence names who is asking: `macOS`, `iOS`, `iPadOS`, `Windows`, `Android`, and `your browser` on the web.

**Import words.** Phone and tablet apps: `Import file…`, `Import new…`, `Importing…`. Desktop apps and the web: `Upload file`, `Upload new`, `Uploading…`.

**The two words.** `Needed` and `Optional`, two constants. Lowercase `needed` in the step list. Nothing else is typed for them.

**Passing and exit labels.** `Not now` passes a step. `Skip setup` leaves the flow. `Continue` moves on from a step with nothing to decide.

**Mockup data.** File names, dates and device names in the mockup are made up (`snowraven-demo-ebird-backup.csv`, `snowraven-demo-ml-export.csv`). No key is ever shown.

### Help sentences the build owes (`docs/HELP.md`)

Help is in-app text and is updated in the same change. Proposed wording:

1. **Getting Started, first paragraph.** Replace the Welcome screen paragraph with:
   - `When you first open SnowRaven, with no keys or files saved yet, setup opens. It walks through your eBird backup, your Macaulay Library export, an eBird API key, and an OpenWeather API key, marking the two SnowRaven needs (the eBird backup and the eBird key), and then offers what exists on your device: location, Alerts, and iCloud Sync.`
   - `Every step can be passed over with **Not now**, and **Skip setup** closes it from any step and keeps whatever you have already done. Nothing asks again afterward.`
   - `To open setup again, go to Settings and choose **Run setup again** at the bottom of the page. It shows what is already in place and removes nothing.`
   - Keep the sentence that once keys and files are in place every other tab works on each visit with nothing to re-upload.
2. **Getting Started, the recommended setup sequence.** Reorder to the flow's order (eBird backup, Macaulay Library export, eBird API key, OpenWeather API key), keeping each item's existing detail, and say which two are needed.
3. **The OpenWeather limit (the "Important" paragraph in the OpenWeather key section).** Replace `you can set a usage cap in your OpenWeather account to avoid any charges` with the flow's words: `in your OpenWeather account's Billing plans, set the daily call limit to 1,000, the free allowance, so you are never charged`.
4. **iCloud Sync, "What happens next".** After `the most recently uploaded copy wins, whole`, add what uploaded means: `Uploaded means imported into SnowRaven by hand on one of your devices: the time of that import is what is compared, not when the copy reached iCloud and not when eBird or the Macaulay Library produced the export.`
5. **Settings.** A new last entry after Acknowledgments: `### Setup` with `**Run setup again** opens the setup you saw at first launch. Each step shows what is already in place, and nothing there turns anything off or removes anything. On Windows and Android the location step asks again each time, because SnowRaven cannot see that permission without asking.`
6. **Android's location.** Remove every "not on Android" statement about location, since the controls are now there:
   - The platform paragraph near the top: drop the clause that says there are no location controls on Android; the list of what Android lacks becomes inline Macaulay Library players, iCloud Sync, the home-screen widget and Alerts.
   - Weather, `Current`: drop `Not on Android: the button is not there, so use Plan with a place you choose.`
   - Map Explorer, "Centering on where you are": drop the parenthesis about Android having no location button and no Use my location.
   - Map Explorer, the paragraph on restoring location: name Android among the apps, add `Settings → Apps → SnowRaven → Permissions → Location on Android`, and drop the closing sentence about moving the map on Android by search or Default Location.
   - Nearby Lifers and Targets: drop `(not on Android)` after `Use my location` and `My location`.
   - Add one sentence where location permission is described: `On Android, Android asks in its own prompt the first time, where you choose precise or approximate location, and while using the app or only this time.`

### Published surfaces

Nothing in this stage writes to `website/`, `README.md`, `PRIVACY_POLICY.md`, `appstore/`, or `fastlane/`. The build prepares any change to them as a held proposal for the user to read and approve first. The ones this design makes likely: the privacy policy's passages on location (Android now asks for the two location permissions) and on what the app stores (the setup-seen marker), the F-Droid pictures named above, any store or website picture that draws the old Welcome screen, and at most one proposed sentence for the website and README.
