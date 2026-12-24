# SnowRaven App Store Listing Record

This file is the committed source of truth for SnowRaven's App Store Connect
listing. Every field below is entered into App Store Connect from this record,
so the listing is reviewable, diffable, and re-enterable. It carries the same
standing weight as `PRIVACY_POLICY.md`: any future feature that changes a
claim recorded here (most of all the privacy nutrition label) updates this
file in the same release.

Copy conventions: informative, not promotional; SnowRaven works alongside
eBird and the Macaulay Library with gratitude intact; no implied affiliation
with or endorsement by the Cornell Lab of Ornithology. "eBird" and "Macaulay"
appear only in the description and keywords, as compatibility statements,
never in the name or subtitle. No em dashes anywhere in this file (standing
sweep rule; this file is a published-prose surface).

---

## App name (9 / 30)

```
SnowRaven
```

Availability is verified in App Store Connect before any other metadata work.
Only if the bare name is taken is a qualified fallback used ("SnowRaven
Birding Tools"), and that decision is logged in
`pipeline/ios-app-store-release/decisions.md`. As of this record's writing the
name check is an App Store Connect action awaiting the account holder; the
record assumes the bare name per the PRD default.

## Subtitle (27 / 30)

```
Your birding data, explored
```

Alternates considered and available if this one does not sit right:
"Explore your own birding data" (29 / 30), "Your birding records, explored"
(30 / 30). Neither the name nor the subtitle mentions eBird or Macaulay.

## Promotional text (137 / 170)

```
Free and open source. Read your eBird and Macaulay Library exports and see years of your own birding from new angles, on your own device.
```

Editable without review. Since 1.0.33 the promotional text and the description
follow the website and README register (one or two sentences per tab, in tab
order, no operating detail, no reassurance, no offline claim), so a copy change
to those surfaces is a copy change here in the same release.

## Description (3,940 / 4,000)

```
SnowRaven is a birding data explorer for the records you already keep. It reads your eBird and Macaulay Library exports and gives you weather and tides for your checklists, your history with every species, life-list statistics and an interactive map, on your own device.

WHAT'S INSIDE

• Weather: paste an eBird checklist ID and get a weather and tide summary ready to drop into the checklist comment, or look up the conditions where you are now, or the forecast for any place and time ahead. The Weather/tide Planner lays out the coming sunrises and sunsets, each with its tide and forecast weather.
• Statistics: a dashboard built from your eBird backup: life-list totals and growth, milestones, and when and where you bird.
• Map Explorer: your sightings on an interactive map, with nearby eBird hotspots and where species new to you were reported recently. Counties shade by your counts or by how complete your county list is.
• Species Detail: your whole history with one bird: sightings, field notes, breeding codes, a map of every observation, and any splits, lumps, or renames along the way, with a weather card showing the skies and temperatures you have found this bird in.
• Calendar: a year of your birding as twelve month grids, each day shaded by how many species you saw.
• Targets: a county's targets over your own record: the lifers there, the birds you have yet to photograph, record, or film, and the ones you have never given a breeding code.
• Multimedia: your life list as a media checklist: which species you have photographed, recorded and filmed, and which you still need.
• Breeding Codes: every species you have recorded breeding evidence for, as a matrix against eBird's breeding codes, colored by evidence tier.
• Family Tree: your life list arranged by eBird's classification, every order and family you have recorded with how much of each you have seen, as a table and as a tree you can zoom.
• Hotspot Reports: your own record at any one place you have birded, an eBird hotspot or one of your personal locations: your life list there, a map, your checklists by protocol, and the weather on your visits from the weather blocks in your checklist comments.
• Checklists: your checklists as whole outings: search every comment you have written, and filter by what an outing has.
• Life Lists: lists every species you have recorded along with its first checklist and place, everywhere or in one country, state, or county you have birded, and turns into a photo, audio, or video life list, or any combination of them.
• List Comparer: two life lists side by side, or any two public checklists: what they share and what only one has.
• Named Birds: tag an individual bird by name in a species comment and SnowRaven gathers everything you have on it: sightings, places, a timeline, its own media.

PRIVACY

Private by default, and in your control: no account, no analytics, no telemetry, no server we run. Your eBird backup, Macaulay Library export, and API keys are stored only on your device unless you turn on iCloud syncing between your devices, and anything you sync goes to your own iCloud account and nowhere else. When you ask for live data, the app talks directly to the service that has it, using your own free API keys where one is needed. The full privacy policy is at snowraven.dtgibson.com/privacy.html.

WHAT YOU'LL NEED

Two free API keys, entered once in Settings: an eBird key, and an OpenWeather key for weather. Most tabs also read your eBird backup and, for the media features, an optional Macaulay Library export. Tides and maps work without any key.

SnowRaven is an independent, free, open source project. It works alongside eBird and the Macaulay Library, building on the exports they let you download. It is not affiliated with, or endorsed by, the Cornell Lab of Ornithology. Also available free for Mac, Windows, and Android, and self-hosted on a Raspberry Pi, at snowraven.dtgibson.com.
```

Every eBird and Macaulay Library mention above is a compatibility statement
about the user's own data, and the closing paragraph carries the explicit
non-affiliation sentence.

## Keywords (97 / 100)

```
bird,life list,ebird,checklist,tide,weather,hotspot,species,birdwatching,lifer,bird list,macaulay
```

Comma-separated, no spaces after commas. Skips words already indexed from the
name and subtitle (birding, data). "ebird" and "macaulay" ride as
compatibility terms, which the voice rules allow in keywords.

## Screenshots

Three sets, one per App Store Connect slot, each in this order. All three use
the same seven frames and captions:

| # | Raw capture | Display line | Second line |
|---|---|---|---|
| 1 | `01-map-explorer.png` | Map Explorer | Your sightings and nearby hotspots on a map |
| 2 | `02-statistics.png` | Statistics | Life list totals, growth, and milestones |
| 3 | `04-calendar.png` | Calendar | Each day shaded by species, checklists, media, etc. |
| 4 | `05-species-detail.png` | Species Detail | Your whole history with one bird |
| 5 | `03-weather-tide.png` | Weather | A weather and tide summary for a checklist |
| 6 | `06-breeding-codes.png` | Breeding Codes | Breeding evidence by species and code |
| 7 | `07-hotspot-reports.png` | Hotspot Reports | Your own record at any one place |

Each frame is the committed capture on SnowRaven's dark green band with the
raven mark, the tab's name and one line saying what it shows; composed by
`website/tools/compose-appstore.mjs` from `appstore/screenshots/raw/`. The
display line is the tab's name exactly as the app spells it. The order leads
with three different shapes (a map, a dashboard, a year grid), the frames a
search result shows first.

| Set | Slot | Size | Folder |
|---|---|---|---|
| iPhone | iPhone 6.9-inch | 1320 x 2868 | `appstore/screenshots/iphone-6.9/` |
| iPad | iPad 13-inch | 2064 x 2752 | `appstore/screenshots/ipad-13/` |
| iPhone Duo | iPhone Duo, inner display, portrait | 2007 x 2853 | `appstore/screenshots/iphone-duo/` |

The iPhone Duo set shows the inner display, where the app draws its icon rail,
so each frame shows more of its tab than the 6.9-inch set does.

The Statistics frames standardize on the keyed, checked state (an eBird key
saved and the escapee check complete): the iPad and iPhone Duo frames show its
"Exotic status checked" line, and the iPhone frame ends above it.

Store facts, verified 2026-10-30: one set per slot, 1 to 10 images, PNG with
no transparency. Apple scales the 6.9-inch set for smaller iPhones. Nothing is
scaled into the iPhone Duo slot, which takes either the inner display (2007 x
2853) or the outer (1398 x 2034); a submitted Duo set shows the "Made for
iPhone Duo" badge for an app built with the iOS 27.1 SDK or later, and the set
is required from April 2027. A set is replaced whole and in order, because a
re-upload appends, and read back against the committed files.

## Categories

- **Primary: Reference.** The app is a reference companion over the user's
  own birding records: life list, species history, breeding codes, taxonomy.
- **Secondary: Weather.** The founding feature is the weather and tide lookup.

Alternatives considered: Lifestyle (too broad, says nothing) and Navigation
(the map serves the data, not routing).

## URLs

| Field | Value |
|---|---|
| Marketing URL | `https://snowraven.dtgibson.com` |
| Support URL | `https://github.com/dtgibson/snowraven` |
| Privacy policy URL | `https://snowraven.dtgibson.com/privacy.html` |

GitHub issues are the real support channel. The privacy policy URL must be
live before submission; the page ships in the same release as this record and
deploys with the website on push to `main`.

## Copyright

```
2026 Dave Gibson
```

## Price and monetization

**Free**, with no monetization of any kind: no in-app purchase, no ads, no
donations, no Paid Applications agreement.

## Version

**1.0.0, build 1**, in lockstep across every platform (`frontend/package.json`
and `src-tauri/tauri.conf.json` bumped together): the App Store debut ships as
a deliberate one-time jump from 0.5.x (user decision, 2026-08-25). The
standing incremental rhythm resumes upward from 1.0.0 afterward (1.0.1,
1.0.2, patch by default). No release ever carries a version lower than one
already shipped: App Store Connect requires each submitted version to
increase, and the desktop updater's latest.json comparison would strand
1.0.0 installs behind any lower number.

---

## Compliance record

### Privacy nutrition label: "Data Not Collected"

Every question in the App Store Connect App Privacy questionnaire ("Do you or
your third-party partners collect data from this app?") is answered **No**,
yielding the top-level label **Data Not Collected**.

Why the claim is true, re-verified against the shipped 1.0.0 behavior (the
original reasoning was prepared 2026-07-05 in
`pipeline/mobile-app/privacy-labels.md`; everything below was re-checked
against the current codebase, including the features shipped since):

Apple's definition of "collect" is transmitting data off the device in a way
that is accessible to the developer or the developer's partners. SnowRaven
transmits nothing to the developer: there is no developer server, no
analytics, no crash reporting, no accounts, no telemetry, and no third-party
SDK with a network presence. All network calls go device-to-provider (eBird,
OpenWeather, Nominatim/OSM, NOAA, the map tile providers, and the Cornell Lab
sites that serve link icons and, while enabled, embedded Macaulay media),
initiated by the user's own actions with the user's own API keys. Under
Apple's taxonomy those third-party calls are the app functioning as the
user's client, not developer collection, the same posture as a browser.

| Claim | Ground truth (verified at 1.0.0) |
|---|---|
| No developer server | No backend ships in the iOS app; TauriTransport routes to on-device TS services only |
| No analytics / telemetry / crash SDK | No such dependency exists in `frontend/package.json` or `src-tauri/Cargo.toml` |
| No accounts | No sign-in surface exists anywhere in the app |
| Keys local-only, per-provider | eBird key sent only to eBird per call; OpenWeather key only to OpenWeather (per-call auth at each call site, no shared headers) |
| Location never retained off-device | "Use my location" fills coordinates locally; they leave the device only as the user's own weather/tide/hotspot query parameters, identical to hand-typed coordinates |
| All CSV/data processing on device | Storage seam writes to the app sandbox (`AppLocalData/data/`); nothing is uploaded |

Features shipped since the original reasoning, each re-checked against the
definition of "collect" and none changing the answer:

- **Exotic escapee provenance (v0.5.87):** the Statistics tab's Count
  escapees rule sends a small covering subset of the user's own checklist IDs
  to eBird, with the user's own key; it starts on its own when the Statistics
  tab opens with a key set and the stored answers do not cover every species.
  The answer is cached on the device. Device-to-provider, nothing reaches the
  developer.
- **Hotspot Recent activity coloring (v0.5.92):** per-hotspot recent species
  counts fetched from eBird with the user's own key, opt-in, bounded, cached
  on the device for six hours. Same posture.
- **eBird pacing gate (v0.5.92/93):** request spacing and rate-limit
  cooldowns are purely client-side manners; no new destination, no new data.
- **Macaulay embed-status probe (v0.5.76):** one small request per session to
  macaulaylibrary.org to learn whether embedded players will work; it carries
  nothing about the user beyond what any request carries (IP address), goes
  device-to-Cornell in the apps, and is disabled entirely by the Disable
  embedded media setting.
- **iCloud Sync (v1.0.11; bar-chart files and the Targets day lists from
  v1.0.40):** an opt-in, off-by-default toggle on Mac, iPhone and iPad that
  copies the user's data files (the eBird backup, the Macaulay Library export
  and any eBird bar-chart files added on the Targets tab, each with a small
  record naming the file, its upload time, and a random per-device id with the
  device's name) into an iCloud container tied to the user's own Apple ID, so
  the user's other devices can pick them up. It is device-to-Apple, under the
  user's account, initiated by the user, and the developer has no server and
  no access to the container: nothing reaches the developer, so "Data Not
  Collected" holds. It is sync between the user's own devices, distinct from
  the iOS device backup, and the privacy policy describes it on its own terms
  (what is stored, whose account, that the developer never sees it, how to
  remove it). Settings are never written to it. The one cache that is: the
  Targets tab's per-day lists of species eBird reported in a county, one copy
  per device, so the user's other devices do not repeat those eBird requests;
  they hold nothing from the user's files.
- **iCloud API key sync (v1.0.12):** a second opt-in, off-by-default switch
  inside the same iCloud Sync section, available only while file sync is on,
  that writes the user's two API keys (each with its change time and the
  device that changed it) as one small record into the same private container
  tied to the user's own Apple ID, so the user's other devices that also turn
  it on pick them up. The posture is unchanged: device-to-Apple, under the
  user's own account, initiated by the user's own explicit act after a note
  that says exactly what leaves the device and how Apple protects it
  (encrypted in transit and at rest; end-to-end encrypted only with Advanced
  Data Protection). The developer has no server and no access to the
  container, so nothing reaches the developer and "Data Not Collected"
  holds. Turning the switch off removes the key copy from iCloud, and a
  separate Remove synced keys from iCloud control deletes it at any time; the
  privacy policy describes the key path on its own terms (what is stored, how
  it is protected, how to remove it) and never claims more protection than
  iCloud provides.
- **Home-screen widgets (v1.0.36):** two optional iPhone and iPad widgets,
  Nearby Lifers and Media Targets, that the user places on their own Home
  Screen. Each refresh, about every 30 minutes and as often as iOS allows,
  sends the device's coordinates (or the saved Default Location, when location
  is off or the widget is set to measure from it) to eBird with the user's own
  key. This is the same nearby-sightings request the app's Nearby Lifers view
  makes, under the app's When In Use permission; the widget never prompts and
  never asks for Always access. The request runs on a schedule rather than on a
  tap, but placing the widget is the user's act and removing it stops it. The
  widgets keep a small document and their latest results in an App Group
  container on the device that only the app and its extension can read, never
  synced. Device-to-provider, and nothing reaches the developer, so "Data Not
  Collected" holds.
- **Alerts (v1.0.42):** an optional iPhone and iPad feature, off until the
  user turns it on in Settings, that checks about hourly or about daily (a
  `BGAppRefreshTask`, the `fetch` background mode, as iOS allows) and when the
  app is opened after the interval, for species the user has never recorded
  near a place they choose. Each check is the same eBird nearby-sightings
  request the app's Nearby Lifers view makes, with the user's own key, from a
  fixed place or, under My location, from the most recent position the app
  recorded while in use or a placed widget read from the device on its own
  refresh, within 24 hours (the check itself never reads location in the
  background and never asks for Always). The one summary notification per
  check is a local notification made on the device; there is no push and no
  `aps-environment` entitlement. The settings, the last check and the inbox
  stay in the App Group container on the device, never synced.
  Device-to-provider, and nothing reaches the developer, so "Data Not
  Collected" holds.

Nuance to hold onto if App Review pushes back on the label because
location/coordinates reach OpenWeather or NOAA: the app is a client for
third-party services the user configures with the user's own keys; the
developer receives nothing and has no infrastructure capable of receiving
anything. Do not defensively declare Location collection: a
declared-but-uncollected label is as wrong as the reverse.

Standing rule: any future feature that would change this label is a listing
change in the same release, exactly as the privacy-policy rule already works.

### Age rating questionnaire (expected outcome: 4+)

Answers, each honest against shipped behavior:

| Question | Answer |
|---|---|
| Cartoon or fantasy violence | None |
| Realistic violence | None |
| Prolonged graphic or sadistic realistic violence | None |
| Profanity or crude humor | None |
| Mature or suggestive themes | None |
| Horror or fear themes | None |
| Medical or treatment information | None |
| Alcohol, tobacco, or drug use or references | None |
| Simulated gambling | None |
| Sexual content or nudity | None |
| Graphic sexual content or nudity | None |
| Contests | None |
| Gambling (real money) | No |
| Unrestricted web access | No (there is no in-app browser; external links open in the system browser) |
| User-generated content shared between users | No (the app displays only the user's own imported data; nothing is shared between users) |
| Shared location | No (the app shows your position on your own map and shares it with no other user) |
| Dating and relationships | No |
| Made for Kids | No |

### Export compliance

`ITSAppUsesNonExemptEncryption` is `false` (standard HTTPS only) in both
`src-tauri/Info.ios.plist` and the committed
`src-tauri/gen/apple/snowraven_iOS/Info.plist`, so no per-upload compliance
question appears. Verified present in both at 1.0.0.

### Content rights declaration

Answer honestly that the app has the necessary rights to the third-party
content it displays:

- The app displays the **user's own** eBird and Macaulay Library data,
  imported by the user from the exports those services let them download.
- Embedded Macaulay Library media are the **user's own uploads**, served by
  Cornell's own embed endpoint the same way any web page embeds them; a
  Settings toggle disables all embeds.
- Bundled reference datasets are used within their license terms: the eBird
  taxonomy snapshot (regenerated from the eBird API under the user's own
  key, per eBird's API terms), the California Breeding Bird Atlas block
  geometry, and US county boundaries derived from US Census TIGER data (a
  public-domain US government source).
- The app implies no affiliation with or endorsement by the Cornell Lab of
  Ornithology, and the description says so explicitly.

### Review keys

No API key of any kind is committed to this repository or supplied to Apple
for review (user decision, 2026-08-25: eBird keys are personally linked, and
the app's value is fully demonstrable without one; this supersedes the earlier
plan to supply a dedicated review key). The review notes walk the reviewer
through every tab on the hosted demo dataset; the keyless tide and base maps
work immediately, and the optional keyed lookups show the app's first-class
no-key states. See `appstore/REVIEW_NOTES.md`.
