// The one place app code names the slash-and-spuh record
// (spuh-and-slash-reports, schema.md section 5). A dynamic `import()`, so the
// record rides its own chunk and stays off the entry graph and off Species
// Detail's static graph (`entryChunk.test.ts`); Species Detail calls it once it
// reaches its ready state.
//
// It resolves NULL rather than rejecting, because the page already has a "do
// not render" branch on a falsy value (FR-11): a bundled asset that fails to
// load is a build defect, not a user condition, so the control and the figure
// simply do not appear and no alert is raised. The promise is memoized for the
// session, so the chunk is fetched at most once, and a failure stays a failure
// for the session (a real engine never re-fetches a failed `import()` either).
//
// The one structural check below exists only so FR-11 has a signal. The record
// is defended at BUILD time (the fail-closed generator,
// `scripts/lib/ebirdSlashSpuhDerive.mjs`) and CI time
// (`taxonomySlashSpuhAsset.test.ts`, an independent re-derivation); no
// per-entry runtime validation is owed, because a user cannot change a
// Vite-inlined asset without changing the code that reads it (CLAUDE.md, the
// bundled-asset trust boundary).
//
// NETWORK POSTURE: no third-party request, no new endpoint or host, no request
// moved between components. On web/Pi the chunk is a static file served by the
// user's own server alongside every other frontend chunk; in the Tauri apps it
// is a bundled same-origin chunk, so it needs no CSP entry and no http permit.
// No backend twin: the Python backend never reads the record.

/** The record's shape (schema 1.1). */
export interface SlashSpuhRecord {
  v: 1
  version: string
  generated: string
  /** [name, member, member, ...] */
  slashes: readonly (readonly string[])[]
  spuhs: readonly string[]
  neither: readonly string[]
}

function isRecordShape(value: unknown): value is SlashSpuhRecord {
  if (typeof value !== 'object' || value === null) return false
  const v = value as { v?: unknown; slashes?: unknown; spuhs?: unknown; neither?: unknown }
  return v.v === 1 && Array.isArray(v.slashes) && Array.isArray(v.spuhs) && Array.isArray(v.neither)
}

let pending: Promise<SlashSpuhRecord | null> | null = null

export function loadSlashSpuh(): Promise<SlashSpuhRecord | null> {
  if (pending === null) {
    pending = import('../assets/ebird-slash-spuh.json')
      .then((m): SlashSpuhRecord | null => {
        const data: unknown = m.default
        return isRecordShape(data) ? data : null
      })
      .catch(() => null)
  }
  return pending
}

export function _resetSlashSpuhForTests(): void {
  pending = null
}
