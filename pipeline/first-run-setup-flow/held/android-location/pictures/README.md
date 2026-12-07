# The two F-Droid pictures that draw a location control (schema 23.5), held

Taken 2026-12-06 on the local emulators from the branch-A release build of commit `b8739062b81075908f0c4272be488d2497856c20` with the held android-location group applied (tree hash, signer and build details are in `measurements/android-location/README.md`). Nothing here is published or applied, and nothing under `fastlane/` was written.

| File | Size | What it is |
|---|---|---|
| `phoneScreenshots-1.new.png` | 1080 by 2400 | the retake, AVD `sr-api36-phone` |
| `phoneScreenshots-1.published.png` | 1080 by 2400 | a copy of the committed `phoneScreenshots/1.png` |
| `tenInchScreenshots-1.new.png` | 2560 by 1600 | the retake, AVD `sr-api36-tablet`, landscape |
| `tenInchScreenshots-1.published.png` | 2560 by 1600 | a copy of the committed `tenInchScreenshots/1.png` |

## How they were taken

- The Map Explorer's My Sightings view, as the published frame 1 of each set.
- The synthetic demo dataset only (the three generated files plus `settings.json` = `{"welcomeSeen":true,"map-defaults":{"lat":40.73,"lng":-73.95,"dist":5},"theme":"light"}`), seeded as root into the app's `data/` folder after clearing the app's data. Every submission id is in the made-up S9 range. No key.
- No location permission granted and the location button not pressed: the device log shows 0 permission requests and the permission reads not granted at the moment of each capture.
- Status bar in demo mode: 9:00, full Wi-Fi, full battery, mobile and notifications hidden. Light theme.
- Captured 25 s after opening the view, without touching the map.

## Every difference between each pair

Measured as a pixel diff (any channel more than 24 apart).

**Tablet: 4,414 pixels, all inside one box (x 2272 to 2416, y 1284 to 1356).**

- The location button ("Center the map on my location", a crosshair) now sits in the corner cluster between the pin button and the fullscreen button, in the slot the pin button had. The pin button has moved one slot to the left. The fullscreen button has not moved.
- Nothing else differs: 0 pixels outside that box (status bar, side menu, filters, map tiles, pins, layer switcher, credits and footer).

**Phone: 11,375 pixels in two places.**

- 11,146 pixels in the corner cluster's row (x 382 to 602, y 1779 to 1895): the location button now sits between the pin button and the fullscreen button, in the slot the pin button had, and the pin button has moved one slot to the left. The fullscreen button and Filters have not moved.
- 229 pixels in the map, 221 of them in one patch near the map's left edge (about x 78 to 180, y 807 to 840) and 8 single pixels elsewhere: small land-use shapes in OpenFreeMap's live tile data that differ from the day the published frame was taken. This is capture variance in the tiles, the same kind the 1.0.76 retake recorded, and not a change in the app.
- Nothing else differs: 0 pixels in the status bar, header, view chips, layer switcher, credits, footer or bottom bar.

## The other ten published pictures (QA-104)

All twelve published pictures were looked at. Frames 2 to 6 of both sets (Statistics, Calendar, Species Detail, Breeding Codes, Multimedia) draw no location control, so only frame 1 of each set changes.
