// Whether the setup flow reads the Mac's location permission without asking
// (first-run-setup-flow schema 6.3, S-9). The read is the native
// `location_authorization` command, which creates a CLLocationManager, reads
// its authorization status and drops it. Its one property, that the read
// raises no prompt and adds no SnowRaven row to Location Services when the
// permission was never asked, is owed a measured check in the built, signed
// Mac app. Until that check is recorded the PRD's default applies: false, so
// the Mac step reads nothing and behaves as Windows' does (it asks as if not
// asked, and the closing row says setup did not ask in this run). Flip to true
// in the same commit that records the measurement in
// pipeline/first-run-setup-flow/decisions.md, with the macOS version it was
// read on. Read by lib/location.ts and by the Mac's ask sentence in
// lib/setup/setupFlowCopy.ts; location.permission.test.ts mocks both values.
export const MAC_LOCATION_READ: boolean = false
