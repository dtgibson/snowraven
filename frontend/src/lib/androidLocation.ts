// The FR-55 switch (android-release schema 4.6 and 5.3). 'A' (the Android
// System WebView's own navigator.geolocation) is in force by the user's
// decision of 2026-12-06 (first-run-setup-flow, PRD section K). The
// re-measurement of what the app's process asks for during a fix is recorded
// in pipeline/first-run-setup-flow/measurements/android-location/, and the
// first measurement in pipeline/android-release/decisions.md under "FR-55
// measurement". 'B' (every location control absent on Android) stays
// compiled, mocked and tested. Read by platformGates.showLocationControls(),
// by location.ts, and by androidProjectPins.test.ts, which pins the manifest's
// permission set to it, so the frontend and the manifest cannot disagree.
export const ANDROID_LOCATION_BRANCH: 'A' | 'B' = 'A'
