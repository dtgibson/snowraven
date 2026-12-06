import { isTauri } from './platform';
import { REGION_CODE_RE } from './regionCode';
import { BARCHART_FILENAME_MAX } from './uploadGuard';
import { APP_REQUEST_HEADERS } from './appRequestHeader';

// Which device uploaded a data file (icloud-sync FR-11/FR-13). `deviceId` is
// a random per-install id (32 lowercase hex), never a hardware or account
// identifier; `label` is the user's device name or the platform word.
export interface FileOrigin {
  deviceId: string;
  label: string;
  platform: 'mac' | 'iphone' | 'ipad';
}

export interface FileMetadata {
  filename: string;
  uploadedAt: string;
  // icloud-sync (v1.0.11). Both optional and backward compatible: an entry
  // written before 1.0.11 has neither and is "local, no origin" (FR-17: equal
  // upload time with a shared record means identical; the first push stamps
  // `origin` = this device without touching `uploadedAt`).
  origin?: FileOrigin;
  // Set only by a synced pull that replaced the local copy (FR-25); a user
  // action on the row replaces the whole entry and so clears it.
  replacedBySyncAt?: string;
}

export interface FilesStatus {
  ebird: FileMetadata | null;
  ml: FileMetadata | null;
}

// ── API key entries (icloud-api-key-sync; schema.md "api-keys.json") ────────
// The values in api-keys.json stay top-level strings (byte-compatible with
// every shipped document); a sibling `meta` object carries, per slot, when
// the key was last changed and which device changed it, or a cleared marker
// left by a Clear made with the key switch on. A key with no meta entry is an
// UNTIMED key (saved before 1.0.12): it reads `changedAt: null`, never "now".

export type KeySlot = 'ebird' | 'openweather';

export type ApiKeyMeta =
  | { state: 'key'; changedAt: string; origin?: FileOrigin; replacedBySyncAt?: string }
  | { state: 'cleared'; clearedAt: string; origin: FileOrigin };

export interface ApiKeysDoc {
  ebird?: string;
  openweather?: string;
  meta?: Partial<Record<KeySlot, ApiKeyMeta>>;
}

export type ApiKeyEntry =
  | { state: 'key'; value: string; changedAt: string | null; origin: FileOrigin | null; replacedBySyncAt: string | null }
  | { state: 'cleared'; clearedAt: string; origin: FileOrigin };
export type ApiKeyEntries = Record<KeySlot, ApiKeyEntry | null>;

// The guard every sync-originated key link takes: the local entry the
// controller decided against (FR-26). Compared in memory inside the seam.
export type ExpectedKeyEntry =
  | { state: 'key'; value: string; changedAt: string | null }
  | { state: 'cleared'; clearedAt: string }
  | null;

// ── Offline-support persisted shapes ──────────────────────────────────────────
// Both stores live in their OWN files on desktop (never settings.json — FR-42)
// and as one-file-per-key generic settings on web/Pi.

// A tuned maplibre StyleSpecification persisted whole for offline map mount (FR-01/02/05/06).
// `savedAt` is provenance only (QA-04) — NOT a TTL gate (FR-05 unbounded).
export interface PersistedStyle {
  variant: string;
  style: unknown; // maplibre StyleSpecification JSON (JSON-serializable)
  savedAt: number; // ms epoch
}

// One replayed network response (weather/tide/checklist) — FR-31..FR-34.
export interface ReplayEntry {
  data: unknown; // response JSON
  loadedAt: number; // ms epoch — the FR-31 staleness timestamp
  bytes: number; // serialized length, for the byte-cap eviction
}

// Whole-document replay store, rewritten atomically per put.
// `order` is an explicit oldest-loaded → newest-loaded list (a put moves/appends
// its key to the tail), so eviction is correct without relying on object key order.
export interface ReplayStore {
  version: number;
  entries: Record<string, ReplayEntry>;
  order: string[];
}

// ── eBird bar-chart files (targets-tab, schema.md section 1) ─────────────────
// A county's bar-chart file is its OWN family, never a third slot beside
// `ebird` / `ml`: `TauriStorage.readMeta` rewrites `metadata.json` as exactly
// `{ ebird, ml }` on every link, so an entry stored there would be erased by
// the next backup upload, clear or iCloud arrival; and widening the slot union
// would reach every iCloud `SLOTS` loop. So the files live in their own
// directory under their own manifest, on their own chain key, behind their own
// methods. Nothing derived is stored (FR-39): year range, month range and
// frequencies are re-derived from the file on load, so deleting the file is
// its whole teardown.
//
// icloud-bar-chart-sync: on macOS and iOS the family is synced as a set of
// per-county items (not a third slot: see lib/icloud/countySync.ts), so an
// entry also carries the device the current file came from and, after a
// check replaced it with another device's, when that happened. Both fields are
// optional and backward compatible: an entry written before 1.0.40 has
// neither and reads as a file from this device.

export interface BarChartFileMeta {
  filename: string;
  /** ISO-8601 UTC, as the two data-file slots record it. */
  uploadedAt: string;
  /** Which device uploaded the current file (icloud-bar-chart-sync FR-07). */
  origin?: FileOrigin;
  /** Set only by a synced pull that REPLACED a local file (FR-17); a user
   *  add, replace or remove writes the entry whole and so clears it. */
  replacedBySyncAt?: string;
}

export interface BarChartFilesStatus {
  version: 1;
  /** Keyed by eBird county region code ("US-CA-001"), validated on read. */
  counties: Record<string, BarChartFileMeta>;
}

// Bounds on a manifest entry. The manifest is a persisted document the app
// writes, but it is read back as untrusted at the file-type level (the v1.0.11
// read-side chokepoint rule): a filename is shown in the status line and a
// time is only ever displayed, so the bounds exist to keep a hand-edited or
// corrupted document from carrying an unbounded string into render. The
// filename bound is the registry's (`BARCHART_FILENAME_MAX` in uploadGuard.ts),
// imported rather than restated, because both writers must refuse exactly the
// names this reader drops.
const BARCHART_UPLOADED_AT_MAX = 40;
// A device label is displayed on the Targets tab's sync line, so it is bounded
// on read like the filename (the record validator's own label bound, UTF-16
// code units).
const BARCHART_ORIGIN_LABEL_MAX = 64;

/**
 * Normalize a persisted bar-chart manifest. Keeps an entry only when its key is
 * a county region code and both fields are bounded strings; a non-object or a
 * `version` other than 1 reads as the EMPTY manifest. Never throws: a document
 * that PARSED is normalized, and a read or parse that FAILED never reaches here
 * (the caller propagates it as UNKNOWN, FR-40).
 *
 * The key regex is also what keeps prototype-chain names out: `__proto__` and
 * `constructor` cannot match `^US-[A-Z]{2}-[0-9]{3}$`, and every read of the
 * raw record goes through `Object.hasOwn` rather than a bare index.
 */
export function normalizeBarChartManifest(raw: unknown): BarChartFilesStatus {
  const out: BarChartFilesStatus = { version: 1, counties: Object.create(null) as Record<string, BarChartFileMeta> };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const doc = raw as { version?: unknown; counties?: unknown };
  if (doc.version !== 1) return out;
  const counties = doc.counties;
  if (!counties || typeof counties !== 'object' || Array.isArray(counties)) return out;
  const rec = counties as Record<string, unknown>;
  for (const key of Object.keys(rec)) {
    if (!REGION_CODE_RE.test(key) || !Object.hasOwn(rec, key)) continue;
    const entry = rec[key];
    if (!entry || typeof entry !== 'object') continue;
    const { filename, uploadedAt, origin, replacedBySyncAt } = entry as {
      filename?: unknown; uploadedAt?: unknown; origin?: unknown; replacedBySyncAt?: unknown;
    };
    if (typeof filename !== 'string' || filename.length > BARCHART_FILENAME_MAX) continue;
    if (typeof uploadedAt !== 'string' || uploadedAt.length > BARCHART_UPLOADED_AT_MAX) continue;
    const kept: BarChartFileMeta = { filename, uploadedAt };
    // icloud-bar-chart-sync (FR-07): the two optional fields are DROPPED when
    // malformed and the entry is kept, never thrown on. The origin passes the
    // same guard `metadata.json`'s does (a 32-hex id, a known platform), plus a
    // label bound, because its id can name a staging file natively.
    const o = normalizeKeyOrigin(origin);
    if (o && o.label.length <= BARCHART_ORIGIN_LABEL_MAX) kept.origin = o;
    if (typeof replacedBySyncAt === 'string' && replacedBySyncAt.length <= BARCHART_UPLOADED_AT_MAX) {
      kept.replacedBySyncAt = replacedBySyncAt;
    }
    out.counties[key] = kept;
  }
  return out;
}

/** The entry a sync link is about to write, run through the manifest's own
 *  reader first (the write-chokepoint rule, v1.0.5): an entry the reader would
 *  drop is refused before any file is written, so a synced arrival can never
 *  leave a file on disk under an entry that reads back as absent. */
function assertReadableBarChartEntry(regionCode: string, entry: BarChartFileMeta): BarChartFileMeta {
  const probe = normalizeBarChartManifest({ version: 1, counties: { [regionCode]: entry } });
  if (!Object.hasOwn(probe.counties, regionCode)) throw new Error('Bar-chart entry is out of bounds.');
  return probe.counties[regionCode];
}

/** A region code about to become a path segment or a URL segment. Refused
 *  BEFORE it reaches the filesystem or the network, on both transports. */
function assertRegionCode(regionCode: string): void {
  if (!REGION_CODE_RE.test(regionCode)) throw new Error('Invalid county region code.');
}

export interface StorageAdapter {
  getApiKey(service: KeySlot): Promise<string | null>;
  // `origin` (icloud-api-key-sync FR-12): on Tauri builds every save stamps a
  // change time and, when given, this device as the key's origin; never
  // `replacedBySyncAt`. Web ignores it.
  setApiKey(service: KeySlot, value: string, origin?: FileOrigin): Promise<void>;
  // Removes the value AND its meta entry, marker included (FR-31).
  deleteApiKey(service: KeySlot): Promise<void>;

  // ── iCloud API key sync (icloud-api-key-sync; desktop + iOS only) ──
  // Every link below rides the api-keys.json chain with setApiKey and
  // deleteApiKey, so a user save and a synced arrival can never clobber each
  // other. The guarded links take the local entry the controller decided
  // against and return false, touching nothing, when it has changed since.
  getApiKeyEntries(): Promise<ApiKeyEntries>;
  // A Clear made with the key switch on: the value goes, a cleared marker
  // (clear time, this device) stays until the slot changes again (FR-28, OQ-8).
  clearApiKeyWithMarker(slot: KeySlot, marker: { clearedAt: string; origin: FileOrigin }): Promise<void>;
  // A received key lands with the shared entry's time and origin (FR-23);
  // `replaced` stamps replacedBySyncAt when a different local key existed.
  applySyncedKey(
    slot: KeySlot,
    entry: { value: string; changedAt: string; origin: FileOrigin },
    expect: ExpectedKeyEntry,
    replaced: boolean,
  ): Promise<boolean>;
  // A received cleared marker that wins removes the local key and keeps the
  // PEER's marker so the row can say who cleared it (FR-24, FR-42).
  applySyncedKeyClear(slot: KeySlot, marker: { clearedAt: string; origin: FileOrigin }, expect: ExpectedKeyEntry): Promise<boolean>;
  // Sets a key's time and origin without touching its value, only while the
  // value is still the one decided against: the seed stamp (FR-13), the adopt
  // stamp (OQ-3), and the origin stamp after a push of an origin-less key.
  stampApiKeyEntry(slot: KeySlot, stamp: { changedAt: string; origin: FileOrigin }, expectValue: string): Promise<boolean>;
  getSetting<T>(key: string): Promise<T | null>;
  setSetting<T>(key: string, value: T): Promise<void>;
  deleteSetting(key: string): Promise<void>;
  getFilesStatus(): Promise<FilesStatus>;
  readFile(name: 'ebird' | 'ml'): Promise<string | null>;
  // `origin` (icloud-sync): written into the metadata entry when given (a
  // user upload with sync on passes this device), never `replacedBySyncAt`.
  writeFile(name: 'ebird' | 'ml', content: string, filename: string, origin?: FileOrigin): Promise<void>;
  deleteFile(name: 'ebird' | 'ml'): Promise<void>;

  // ── iCloud Sync (icloud-sync FR-15/FR-16/FR-31/FR-39; desktop + iOS only) ──
  // Every sync-originated write to metadata.json is one link on the same
  // per-document chain as writeFile/deleteFile, so a user upload and a synced
  // arrival can never clobber each other. Each takes the local entry's
  // `uploadedAt` the decision was made against and returns false, touching
  // nothing, when the entry has changed since (a user upload landed during
  // the download: the user wins, and the next check pushes it, FR-39).
  //
  // applySyncedFile: `materialize` performs the native pull (the csv bytes
  // never cross IPC); it runs INSIDE the link, and if it throws the link
  // rejects with metadata untouched (FR-29).
  applySyncedFile(
    name: 'ebird' | 'ml',
    entry: FileMetadata,
    expectLocalUploadedAt: string | null,
    materialize: () => Promise<void>,
  ): Promise<boolean>;
  // applySyncedClear: the deleteFile body under the same guard.
  applySyncedClear(name: 'ebird' | 'ml', expectLocalUploadedAt: string | null): Promise<boolean>;
  // stampFileOrigin: after a push, record this device as the origin of an
  // entry that has none (a pre-1.0.11 upload), only while it is still the
  // entry that was pushed. Never touches `uploadedAt`.
  stampFileOrigin(name: 'ebird' | 'ml', origin: FileOrigin, expectUploadedAt: string): Promise<boolean>;

  // ── Offline support — persisted style (FR-01/02/05/06/42) ──
  getStyleBlob(variant: string): Promise<PersistedStyle | null>;
  setStyleBlob(variant: string, blob: PersistedStyle): Promise<void>;

  // ── Offline support — replay store (FR-32/33/34) ──
  getReplayStore(): Promise<ReplayStore | null>;
  setReplayStore(store: ReplayStore): Promise<void>;

  // ── eBird bar-chart files (targets-tab, schema.md section 1.3) ──
  // A REJECTION of getBarChartFiles is UNKNOWN ("Couldn't check for a
  // bar-chart file", FR-40); a resolved `{ counties: {} }` is EMPTY. The two
  // are never collapsed, the v1.0.25 rule for every stored-file status read.
  getBarChartFiles(): Promise<BarChartFilesStatus>;
  // null = absent or unreadable, the readFile contract.
  readBarChartFile(regionCode: string): Promise<string | null>;
  // Add and Replace are the same call: the file and its manifest entry are
  // overwritten together. `origin` (icloud-bar-chart-sync): written into the
  // entry when given (an add with sync on passes this device), never
  // `replacedBySyncAt`; web/Pi ignores it.
  writeBarChartFile(regionCode: string, content: string, filename: string, origin?: FileOrigin): Promise<void>;
  // Idempotent: an absent file is already the state asked for.
  deleteBarChartFile(regionCode: string): Promise<void>;
  // Every saved bar-chart file on this device, in one link (the Settings
  // clear-all, icloud-bar-chart-sync FR-21/FR-22). Never rejects on a
  // per-file failure: the manifest is rewritten to describe exactly the files
  // still present, and both lists come back.
  deleteAllBarChartFiles(): Promise<{ removed: string[]; failed: string[] }>;

  // ── iCloud Sync of the bar-chart files (icloud-bar-chart-sync; desktop + iOS) ──
  // The file-slot links' shape on the bar-chart chain: each takes the county
  // entry's `uploadedAt` the decision was made against and returns false,
  // touching nothing, when the entry has changed since (a user add or remove
  // landed; the user wins and the next check pushes it). Web/Pi rejects them.
  applySyncedBarChartFile(
    regionCode: string,
    entry: BarChartFileMeta,
    expectLocalUploadedAt: string | null,
    materialize: () => Promise<void>,
  ): Promise<boolean>;
  applySyncedBarChartClear(regionCode: string, expectLocalUploadedAt: string): Promise<boolean>;
  // After a push: record the origin when the entry has none, and rewrite
  // `uploadedAt` when the push had to carry a different time (FR-04), so the
  // local entry equals the shared record and the next check is `none`.
  stampBarChartOrigin(regionCode: string, origin: FileOrigin, uploadedAt: string, expectUploadedAt: string): Promise<boolean>;

  // ── The Targets tab's day cache (targets-tab, schema.md section 3.2) ──
  // Its OWN document, the replay store's shape: `data/county-day-obs.json` on
  // Tauri, the generic `/settings/county-day-obs-v2` key on web/Pi. The seam
  // owns the path and the key; `countyDayObsCache.ts` owns the shape, the
  // validation and the ordered writer. For a derived cache an unreadable
  // document IS an empty one, so the read answers null on absence and on any
  // failure. The delete is NOT swallowed: it is the Clear path's teardown, and
  // `clearDerived.ts` reports a store it could not remove.
  getCountyDayObsStore(): Promise<unknown | null>;
  setCountyDayObsStore(doc: object): Promise<void>;
  // Idempotent: an absent document is already the state asked for.
  deleteCountyDayObsStore(): Promise<void>;
}

// Web/Pi reads are same-origin transfers from SnowRaven's own backend. Thirty
// seconds with no response headers and no body bytes is therefore a failed
// transfer, not a merely large export. This is deliberately an INACTIVITY bound:
// each body chunk rearms it, so a healthy 50 MB response can take longer than
// thirty seconds in total without being cut off.
export const FILE_READ_INACTIVITY_MS = 30_000

/**
 * Read one stored export on web/Pi under a header-and-body inactivity watchdog.
 *
 * `fetch()` only settles when the response headers arrive, and `Response.text()`
 * only settles when the complete body arrives. Either phase can otherwise stay
 * pending forever. That matters beyond this call: the eBird and ML cache owners
 * share their first pending load between every mounted consumer, so one silent
 * socket used to leave all of those consumers waiting until SnowRaven restarted.
 *
 * The timeout promise is raced explicitly as well as aborting the request. Real
 * browser fetch honors AbortSignal, but the race keeps this function's own settle
 * contract even if a test double or WebView transport is late to observe abort.
 */
async function readWebFile(url: string): Promise<string | null> {
  const controller = new AbortController()
  let watchdog: ReturnType<typeof setTimeout> | null = null
  let timedOut = false
  let rejectTimeout!: (reason: Error) => void
  const timeout = new Promise<never>((_resolve, reject) => { rejectTimeout = reject })

  const armWatchdog = () => {
    if (watchdog !== null) clearTimeout(watchdog)
    watchdog = setTimeout(() => {
      timedOut = true
      rejectTimeout(new Error(`File read timed out after ${FILE_READ_INACTIVITY_MS} ms of inactivity`))
      // Reject our explicit race first. AbortSignal dispatch is synchronous and
      // a real fetch can reject immediately; ordering this way keeps the public
      // failure deterministic instead of sometimes exposing AbortError.
      controller.abort()
    }, FILE_READ_INACTIVITY_MS)
  }

  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null
  armWatchdog()
  try {
    const res = await Promise.race([
      fetch(url, { signal: controller.signal }),
      timeout,
    ])
    if (!res.ok) return null

    // Headers are progress. Give the first body byte a fresh full interval.
    armWatchdog()
    if (!res.body) {
      // A real HTTP response has a body stream, but keep the fallback bounded for
      // environments that expose only Response.text().
      return await Promise.race([res.text(), timeout])
    }

    reader = res.body.getReader()
    const decoder = new TextDecoder()
    const chunks: string[] = []
    for (;;) {
      const part = await Promise.race([reader.read(), timeout])
      if (part.done) break
      chunks.push(decoder.decode(part.value, { stream: true }))
      // A zero-byte chunk does not advance the transfer. Rearming here would
      // let a broken/custom stream keep the shared cache promise pending forever
      // by emitting empty chunks just before each inactivity deadline.
      if (part.value.byteLength > 0) armWatchdog()
    }
    chunks.push(decoder.decode())
    return chunks.join('')
  } finally {
    if (watchdog !== null) clearTimeout(watchdog)
    // A custom/non-fetch stream is not necessarily wired to AbortSignal. Cancel
    // its reader too, without awaiting a transport-controlled promise on the
    // timeout path we just made bounded.
    if (timedOut && reader) {
      const timedOutReader = reader
      void timedOutReader.cancel()
        .catch(() => undefined)
        .then(() => {
          // Some custom readers throw while releasing after cancellation. The
          // public read has already settled, so cleanup must not create a second,
          // unhandled rejection.
          try { timedOutReader.releaseLock() } catch { /* best-effort cleanup */ }
        })
    } else {
      reader?.releaseLock()
    }
  }
}

// Every write below (POST or DELETE) carries APP_REQUEST_HEADERS: the backend
// refuses a browser's write without it, before routing (lib/appRequestHeader.ts).
class WebStorage implements StorageAdapter {
  async getApiKey(service: KeySlot): Promise<string | null> {
    const res = await fetch('/settings/keys');
    if (!res.ok) return null;
    const data = await res.json() as Record<string, string | null>;
    return data[service] ?? null;
  }

  async setApiKey(service: KeySlot, value: string): Promise<void> {
    const res = await fetch(`/settings/keys/${service}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...APP_REQUEST_HEADERS },
      body: JSON.stringify({ value }),
    });
    // A refused save rejects, so neither caller (Settings, the setup flow)
    // reports a key it did not store (first-run-setup-flow S-13). The status
    // is the only thing the message carries; never the value.
    if (!res.ok) throw new Error(`Saving the ${service} key failed (${res.status})`);
  }

  async deleteApiKey(service: KeySlot): Promise<void> {
    await fetch(`/settings/keys/${service}`, { method: 'DELETE', headers: APP_REQUEST_HEADERS });
  }

  // iCloud API key sync never runs on web/Pi (the platform gate is false
  // there); unreachable, and they reject rather than no-op, as the file-sync
  // links below do.
  getApiKeyEntries(): Promise<ApiKeyEntries> {
    return Promise.reject(new Error('not supported'));
  }

  clearApiKeyWithMarker(): Promise<void> {
    return Promise.reject(new Error('not supported'));
  }

  applySyncedKey(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }

  applySyncedKeyClear(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }

  stampApiKeyEntry(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }

  async getSetting<T>(key: string): Promise<T | null> {
    const res = await fetch(`/settings/${key}`);
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  }

  async setSetting<T>(key: string, value: T): Promise<void> {
    const res = await fetch(`/settings/${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...APP_REQUEST_HEADERS },
      body: JSON.stringify(value),
    });
    // A resolved fetch is not necessarily a saved setting. Propagate non-2xx
    // responses so controlled Settings rows can restore the last durable value.
    if (!res.ok) throw new Error(`Setting save failed (${res.status})`);
  }

  async deleteSetting(key: string): Promise<void> {
    const res = await fetch(`/settings/${key}`, { method: 'DELETE', headers: APP_REQUEST_HEADERS });
    // Same reasoning as setSetting above: a resolved fetch is not a deleted
    // setting. It matters most on the clear path, where a swallowed non-2xx
    // left a derived document on disk while the UI reported a completed Clear.
    if (!res.ok) throw new Error(`Setting delete failed (${res.status})`);
  }

  async getFilesStatus(): Promise<FilesStatus> {
    const res = await fetch('/settings/files');
    // A non-OK response means the app could not ask which files are stored. It
    // is not evidence that both slots are empty; callers keep that distinction
    // so they do not send a configured user back through setup.
    if (!res.ok) throw new Error(`File status read failed (${res.status})`);
    return res.json() as Promise<FilesStatus>;
  }

  async readFile(name: 'ebird' | 'ml'): Promise<string | null> {
    return readWebFile(`/settings/files/${name}`);
  }

  async writeFile(name: 'ebird' | 'ml', content: string, filename: string): Promise<void> {
    const form = new FormData();
    form.append('file', new Blob([content], { type: 'text/csv' }), filename);
    const res = await fetch(`/settings/files/${name}`, { method: 'POST', headers: APP_REQUEST_HEADERS, body: form });
    // The same reasoning as setSetting and deleteSetting above, on the path where
    // it was doing the most damage. A resolved fetch is not a saved file: the
    // backend answers 413 over its cap (per slot) and 400 on a non-.csv name, and with
    // the response discarded BOTH landed in Settings as a completed upload, over a
    // slot whose stored file was still the old one (or still nothing). Web and Pi
    // were the only platforms the cap ever ran on, and the only ones that could not
    // report it.
    if (!res.ok) throw new Error(`File save failed (${res.status})`);
  }

  async deleteFile(name: 'ebird' | 'ml'): Promise<void> {
    const res = await fetch(`/settings/files/${name}`, { method: 'DELETE', headers: APP_REQUEST_HEADERS });
    // 404 is NOT a failure here. The backend answers it when no file is stored,
    // which is the state the caller asked for, and reporting it would put "Delete
    // failed. Please try again." over a row that is already empty and a button the
    // user can no longer press — the exact message v1.0.14 removed from the clear
    // path one method at a time. Every other non-2xx is a real failure and is
    // raised, so a clear can no longer report a file it did not remove.
    if (!res.ok && res.status !== 404) throw new Error(`File delete failed (${res.status})`);
  }

  // iCloud Sync never runs on web/Pi (the platform gate is false there), so
  // these are unreachable; they reject rather than silently no-op so a
  // mis-wired caller fails loudly.
  applySyncedFile(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }

  applySyncedClear(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }

  stampFileOrigin(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }

  // ── Offline support ──
  // Persisted style + replay round-trip through the generic /settings/{key} route
  // (one file per key on the backend → FR-42 satisfied structurally). getSetting/
  // setSetting already send/receive the RAW JSON value (FR-41 contract).
  async getStyleBlob(variant: string): Promise<PersistedStyle | null> {
    return this.getSetting<PersistedStyle>(`map-style-${variant}`);
  }

  async setStyleBlob(variant: string, blob: PersistedStyle): Promise<void> {
    await this.setSetting(`map-style-${variant}`, blob);
  }

  async getReplayStore(): Promise<ReplayStore | null> {
    return this.getSetting<ReplayStore>('replay-store-v1');
  }

  async setReplayStore(store: ReplayStore): Promise<void> {
    await this.setSetting('replay-store-v1', store);
  }

  // The Targets day cache: its own file on the backend already
  // (`data/settings/county-day-obs-v2.json`, one file per key), so no new route.
  // A non-OK read is null through getSetting; a non-OK save or delete throws,
  // the deleteSetting failure shape the clear path relies on.
  async getCountyDayObsStore(): Promise<unknown | null> {
    return this.getSetting<unknown>('county-day-obs-v2');
  }

  async setCountyDayObsStore(doc: object): Promise<void> {
    await this.setSetting('county-day-obs-v2', doc);
  }

  async deleteCountyDayObsStore(): Promise<void> {
    await this.deleteSetting('county-day-obs-v2');
  }

  // ── eBird bar-chart files: backend/routers/barcharts.py ──
  // Same failure shapes as the slot methods above. The region code is checked
  // here as well as by the route's `pattern=`: it is a URL segment, and a code
  // that fails the shape never leaves the page.
  async getBarChartFiles(): Promise<BarChartFilesStatus> {
    const res = await fetch('/settings/barcharts');
    // UNKNOWN, not EMPTY: a non-OK answer says nothing about which files exist.
    if (!res.ok) throw new Error(`Bar-chart status read failed (${res.status})`);
    return normalizeBarChartManifest(await res.json());
  }

  async readBarChartFile(regionCode: string): Promise<string | null> {
    if (!REGION_CODE_RE.test(regionCode)) return null;
    // The same header-and-body inactivity watchdog as the two data files, so a
    // silent socket cannot park the Targets tab's file read forever.
    return readWebFile(`/settings/barcharts/${encodeURIComponent(regionCode)}`);
  }

  async writeBarChartFile(regionCode: string, content: string, filename: string): Promise<void> {
    assertRegionCode(regionCode);
    const form = new FormData();
    form.append('file', new Blob([content], { type: 'text/plain' }), filename);
    const res = await fetch(`/settings/barcharts/${encodeURIComponent(regionCode)}`, { method: 'POST', headers: APP_REQUEST_HEADERS, body: form });
    // A resolved fetch is not a saved file (the writeFile reasoning above): the
    // route answers 413 over the cap and 400 on a name it does not accept.
    if (!res.ok) throw new Error(`File save failed (${res.status})`);
  }

  async deleteBarChartFile(regionCode: string): Promise<void> {
    assertRegionCode(regionCode);
    const res = await fetch(`/settings/barcharts/${encodeURIComponent(regionCode)}`, { method: 'DELETE', headers: APP_REQUEST_HEADERS });
    // The route answers 200 whether or not a file was stored, so every non-OK
    // answer here is a real failure and is raised.
    if (!res.ok) throw new Error(`File delete failed (${res.status})`);
  }

  // The bulk route (icloud-bar-chart-sync): `DELETE /settings/barcharts`
  // answers the codes it removed and the ones it could not. A non-OK answer is
  // a real failure and is raised; the answer is read through the region-code
  // shape, so a code that is not a county never reaches the caller's copy.
  async deleteAllBarChartFiles(): Promise<{ removed: string[]; failed: string[] }> {
    const res = await fetch('/settings/barcharts', { method: 'DELETE', headers: APP_REQUEST_HEADERS });
    if (!res.ok) throw new Error(`File delete failed (${res.status})`);
    const body = await res.json() as { removed?: unknown; failed?: unknown };
    const codes = (v: unknown): string[] => (Array.isArray(v) ? v.filter((c): c is string => typeof c === 'string' && REGION_CODE_RE.test(c)) : []);
    return { removed: codes(body.removed), failed: codes(body.failed) };
  }

  // iCloud Sync never runs on web/Pi (the platform gate is false there), so
  // these are unreachable; they reject rather than silently no-op.
  applySyncedBarChartFile(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }

  applySyncedBarChartClear(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }

  stampBarChartOrigin(): Promise<boolean> {
    return Promise.reject(new Error('not supported'));
  }
}

// All persistent Tauri data lives in AppLocalData/data/:
//   api-keys.json   — API keys (ebird, openweather)
//   settings.json   — app settings (map center, zoom, etc.)
//   metadata.json   — uploaded file metadata
//   ebird-backup.csv
//   ml-export.csv
//   barcharts.json  — the eBird bar-chart file manifest (targets-tab)
//   barcharts/<regionCode>.txt — one eBird bar-chart file per county
//   county-day-obs.json — the Targets tab's per-(county, day) eBird cache
//
// tauri-plugin-fs + AppLocalData is the single mechanism for all of it.
// localStorage is NOT used — it is ephemeral in Tauri's WKWebView (cleared on every relaunch).
// The system Keychain is NOT used — it requires entitlements not configured in this app.
const DATA_DIR = 'data';
const API_KEYS_PATH = `${DATA_DIR}/api-keys.json`;
const SETTINGS_PATH = `${DATA_DIR}/settings.json`;
const META_PATH = `${DATA_DIR}/metadata.json`;
const FILE_PATHS: Record<'ebird' | 'ml', string> = {
  ebird: `${DATA_DIR}/ebird-backup.csv`,
  ml: `${DATA_DIR}/ml-export.csv`,
};

// eBird bar-chart files (targets-tab, schema.md section 1.2): one text file
// per county, named by its validated region code, plus the manifest that lists
// them. Exported for the iCloud parity guard (icloudPaths.parity.test.ts),
// which pins the local directory to the one the native item commands use.
export const BARCHARTS_META_PATH = `${DATA_DIR}/barcharts.json`;
export const BARCHARTS_DIR = `${DATA_DIR}/barcharts`;
const barChartFilePath = (regionCode: string) => `${BARCHARTS_DIR}/${regionCode}.txt`;

// Offline-support own-file locations (never settings.json — FR-42).
const STYLE_DIR = `${DATA_DIR}/map-style`;
const REPLAY_PATH = `${DATA_DIR}/replay.json`;

// The Targets tab's day cache (targets-tab, schema.md section 3.2): its OWN
// file, as replay.json is, so a 10 MB document is never rewritten by a
// preference save. A non-dotted name under data/, deliberately INSIDE the
// webview's `$APPLOCALDATA/**` fs grant (security.md's leading-dot rule is for
// native-side documents). Exported for the iCloud parity guard, which pins it
// to the file the native day-obs push reads (icloud-bar-chart-sync).
export const COUNTY_DAY_OBS_PATH = `${DATA_DIR}/county-day-obs.json`;
const styleFilePath = (variant: string) => `${STYLE_DIR}/${variant}.json`;

// metadata.json is a persisted runtime document, so its optional `origin` is
// validated on the read side too (the v1.0.5 "validate at the chokepoint" rule
// applied to a document the app does not solely author): a deviceId that is
// not 32 lowercase hex, a label that is not a string, or an unknown platform
// drops the whole origin, and the entry reads as "local, no origin". The id
// names a staging file natively, so a malformed one never reaches a path.
const ORIGIN_DEVICE_ID_RE = /^[0-9a-f]{32}$/;
function normalizeMetaEntry(entry: FileMetadata | null | undefined): FileMetadata | null {
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.filename !== 'string' || typeof entry.uploadedAt !== 'string') return null;
  const out: FileMetadata = { filename: entry.filename, uploadedAt: entry.uploadedAt };
  if (typeof entry.replacedBySyncAt === 'string') out.replacedBySyncAt = entry.replacedBySyncAt;
  const o = entry.origin;
  if (
    o && typeof o === 'object'
    && typeof o.deviceId === 'string' && ORIGIN_DEVICE_ID_RE.test(o.deviceId)
    && typeof o.label === 'string'
    && (o.platform === 'mac' || o.platform === 'iphone' || o.platform === 'ipad')
  ) {
    out.origin = { deviceId: o.deviceId, label: o.label, platform: o.platform };
  }
  return out;
}

// api-keys.json is a persisted runtime document too, and from 1.0.12 it
// carries a `meta` sibling beside the values. One normalizer, applied by every
// reader: a value survives on its own (a string of length >= 1); a malformed
// `meta` is dropped whole (every key reads untimed); a malformed entry is
// dropped on its own; a change time is NEVER defaulted to now on read
// (FR-12). Both inconsistencies resolve in favour of the value: a key entry
// with no value is dropped, and a cleared marker beside a present value is
// dropped (the value wins and reads untimed). The value itself is not
// bounds-checked here: a local key outside the record bounds keeps working
// locally; only the upload refuses it.
const KEY_SLOTS_LOCAL: readonly KeySlot[] = ['ebird', 'openweather'];

function normalizeKeyOrigin(o: unknown): FileOrigin | null {
  if (!o || typeof o !== 'object') return null;
  const { deviceId, label, platform } = o as { deviceId?: unknown; label?: unknown; platform?: unknown };
  if (typeof deviceId !== 'string' || !ORIGIN_DEVICE_ID_RE.test(deviceId)) return null;
  if (typeof label !== 'string') return null;
  if (platform !== 'mac' && platform !== 'iphone' && platform !== 'ipad') return null;
  return { deviceId, label, platform };
}

function parseableTime(v: unknown): v is string {
  return typeof v === 'string' && Number.isFinite(Date.parse(v));
}

function normalizeKeyMetaEntry(raw: unknown, hasValue: boolean): ApiKeyMeta | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.state === 'key') {
    if (!hasValue) return null;
    if (!parseableTime(r.changedAt)) return null;
    const out: ApiKeyMeta = { state: 'key', changedAt: r.changedAt };
    const origin = normalizeKeyOrigin(r.origin);
    if (origin) out.origin = origin;
    if (typeof r.replacedBySyncAt === 'string') out.replacedBySyncAt = r.replacedBySyncAt;
    return out;
  }
  if (r.state === 'cleared') {
    if (hasValue) return null;
    if (!parseableTime(r.clearedAt)) return null;
    const origin = normalizeKeyOrigin(r.origin);
    if (!origin) return null;
    return { state: 'cleared', clearedAt: r.clearedAt, origin };
  }
  return null;
}

export function normalizeApiKeysDoc(raw: unknown): ApiKeysDoc {
  const out: ApiKeysDoc = {};
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  for (const slot of KEY_SLOTS_LOCAL) {
    const v = r[slot];
    if (typeof v === 'string' && v.length > 0) out[slot] = v;
  }
  const meta = r.meta;
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return out;
  const m = meta as Record<string, unknown>;
  for (const slot of KEY_SLOTS_LOCAL) {
    const entry = normalizeKeyMetaEntry(m[slot], out[slot] !== undefined);
    if (entry) {
      out.meta ??= {};
      out.meta[slot] = entry;
    }
  }
  return out;
}

/** The seam's view of one slot, from a normalized document. */
function keyEntryOf(doc: ApiKeysDoc, slot: KeySlot): ApiKeyEntry | null {
  const value = doc[slot];
  const meta = doc.meta?.[slot];
  if (value !== undefined) {
    if (meta && meta.state === 'key') {
      return {
        state: 'key',
        value,
        changedAt: meta.changedAt,
        origin: meta.origin ?? null,
        replacedBySyncAt: meta.replacedBySyncAt ?? null,
      };
    }
    return { state: 'key', value, changedAt: null, origin: null, replacedBySyncAt: null };
  }
  if (meta && meta.state === 'cleared') return { state: 'cleared', clearedAt: meta.clearedAt, origin: meta.origin };
  return null;
}

/** FR-26: is the current entry the one the controller decided against? */
function sameLocalEntry(current: ApiKeyEntry | null, expect: ExpectedKeyEntry): boolean {
  if (current === null || expect === null) return current === null && expect === null;
  if (current.state !== expect.state) return false;
  if (current.state === 'key' && expect.state === 'key') {
    return current.value === expect.value && current.changedAt === expect.changedAt;
  }
  if (current.state === 'cleared' && expect.state === 'cleared') return current.clearedAt === expect.clearedAt;
  return false;
}

class TauriStorage implements StorageAdapter {
  // The fs plugin is dynamically imported ONCE per adapter and every method
  // awaits the same promise. Besides skipping a resolver round-trip per call,
  // this keeps concurrent operations on one module instance — vitest's
  // per-call dynamic-import interception is not reentrant, so the
  // settings-write-clobber tests need a single import to mock reliably.
  private fsModule: Promise<typeof import('@tauri-apps/plugin-fs')> | null = null;

  private fs(): Promise<typeof import('@tauri-apps/plugin-fs')> {
    this.fsModule ??= import('@tauri-apps/plugin-fs');
    return this.fsModule;
  }

  // ── settings-write-clobber fix (v1.0.9): per-document serialization ──
  // Every save rewrites its whole JSON document from a base read, so two
  // overlapping read-modify-write cycles silently drop each other's keys
  // (last writer wins with a stale base — how the projects ledger was lost
  // in 1.0.8). Every method touching a shared JSON document (api-keys.json,
  // settings.json, metadata.json) therefore runs as one link on that
  // document's promise chain: each cycle starts from the previous write's
  // result. Reads are chained too — these are tiny local files, and it buys
  // read-your-writes ordering for free.
  // Two structural rules keep the chain safe:
  //   1. a link NEVER awaits another chained op (deadlock by construction) —
  //      inside a link, use only the readJson/writeJson/readMeta primitives;
  //   2. a failed link rejects its own caller only — the stored tail
  //      swallows the rejection, so one failed write never poisons the chain.
  // Not a cache (cacheInventory.test.ts): keys are the four internal path
  // constants (the three documents above plus BARCHARTS_META_PATH), values are
  // tail promises — nothing is retained or evicted.
  // SINGLE-WEBVIEW INVARIANT. This chain lives in one JS context (a field on
  // the module's single storage instance), so it orders writers within that
  // context only -- sufficient while the app runs exactly one webview, kept
  // true at the `Builder::run` call in `src-tauri/src/lib.rs`. Same assumption:
  // `replayStore.ts`, `clearDerived.ts`, `exoticProvenanceCache.ts`,
  // `countyDayObsCache.ts`. Reversal
  // condition: CLAUDE.md, Desktop storage (Tauri), the v1.0.9 entry.
  private docChains: Record<string, Promise<void>> = {};

  private chain<T>(path: string, op: () => Promise<T>): Promise<T> {
    const prev = this.docChains[path] ?? Promise.resolve();
    const link = prev.then(op);
    this.docChains[path] = link.then(() => undefined, () => undefined);
    return link;
  }

  // Reads a JSON file from AppLocalData. Returns {} if the file doesn't exist.
  private async readJson<T extends Record<string, unknown>>(path: string): Promise<T> {
    const { readTextFile, exists, BaseDirectory } = await this.fs();
    if (!await exists(path, { baseDir: BaseDirectory.AppLocalData })) return {} as T;
    return JSON.parse(await readTextFile(path, { baseDir: BaseDirectory.AppLocalData })) as T;
  }

  // Writes a JSON file to AppLocalData, creating the data/ directory if needed.
  private async writeJson(path: string, data: Record<string, unknown>): Promise<void> {
    const { mkdir, writeTextFile, BaseDirectory } = await this.fs();
    await mkdir(DATA_DIR, { baseDir: BaseDirectory.AppLocalData, recursive: true });
    await writeTextFile(path, JSON.stringify(data), { baseDir: BaseDirectory.AppLocalData });
  }

  // Unchained api-keys read, the primitive every chained key link calls
  // (rule 1: never call a chained method from inside a link). Every reader
  // goes through the one normalizer.
  private async readKeysDoc(): Promise<ApiKeysDoc> {
    try {
      return normalizeApiKeysDoc(await this.readJson<Record<string, unknown>>(API_KEYS_PATH));
    } catch {
      return {};
    }
  }

  private writeKeysDoc(doc: ApiKeysDoc): Promise<void> {
    return this.writeJson(API_KEYS_PATH, doc as Record<string, unknown>);
  }

  async getApiKey(service: KeySlot): Promise<string | null> {
    return this.chain(API_KEYS_PATH, async () => {
      const doc = await this.readKeysDoc();
      return doc[service] ?? null;
    });
  }

  async setApiKey(service: KeySlot, value: string, origin?: FileOrigin): Promise<void> {
    return this.chain(API_KEYS_PATH, async () => {
      const doc = await this.readKeysDoc();
      doc[service] = value;
      // A user save writes a fresh meta entry: the change time, this device
      // when known, and never `replacedBySyncAt` (which clears the FR-41
      // notice), exactly as writeFile does for a file.
      doc.meta ??= {};
      doc.meta[service] = origin
        ? { state: 'key', changedAt: new Date().toISOString(), origin }
        : { state: 'key', changedAt: new Date().toISOString() };
      await this.writeKeysDoc(doc);
    });
  }

  async deleteApiKey(service: KeySlot): Promise<void> {
    return this.chain(API_KEYS_PATH, async () => {
      const doc = await this.readKeysDoc();
      delete doc[service];
      if (doc.meta) delete doc.meta[service];
      await this.writeKeysDoc(doc);
    });
  }

  // ── iCloud API key sync links (icloud-api-key-sync FR-23, FR-26, FR-28) ──

  async getApiKeyEntries(): Promise<ApiKeyEntries> {
    return this.chain(API_KEYS_PATH, async () => {
      const doc = await this.readKeysDoc();
      return { ebird: keyEntryOf(doc, 'ebird'), openweather: keyEntryOf(doc, 'openweather') };
    });
  }

  async clearApiKeyWithMarker(slot: KeySlot, marker: { clearedAt: string; origin: FileOrigin }): Promise<void> {
    return this.chain(API_KEYS_PATH, async () => {
      const doc = await this.readKeysDoc();
      delete doc[slot];
      doc.meta ??= {};
      doc.meta[slot] = { state: 'cleared', clearedAt: marker.clearedAt, origin: marker.origin };
      await this.writeKeysDoc(doc);
    });
  }

  async applySyncedKey(
    slot: KeySlot,
    entry: { value: string; changedAt: string; origin: FileOrigin },
    expect: ExpectedKeyEntry,
    replaced: boolean,
  ): Promise<boolean> {
    return this.chain(API_KEYS_PATH, async () => {
      const doc = await this.readKeysDoc();
      if (!sameLocalEntry(keyEntryOf(doc, slot), expect)) return false;
      doc[slot] = entry.value;
      doc.meta ??= {};
      doc.meta[slot] = replaced
        ? { state: 'key', changedAt: entry.changedAt, origin: entry.origin, replacedBySyncAt: new Date().toISOString() }
        : { state: 'key', changedAt: entry.changedAt, origin: entry.origin };
      await this.writeKeysDoc(doc);
      return true;
    });
  }

  async applySyncedKeyClear(slot: KeySlot, marker: { clearedAt: string; origin: FileOrigin }, expect: ExpectedKeyEntry): Promise<boolean> {
    return this.chain(API_KEYS_PATH, async () => {
      const doc = await this.readKeysDoc();
      if (!sameLocalEntry(keyEntryOf(doc, slot), expect)) return false;
      delete doc[slot];
      doc.meta ??= {};
      doc.meta[slot] = { state: 'cleared', clearedAt: marker.clearedAt, origin: marker.origin };
      await this.writeKeysDoc(doc);
      return true;
    });
  }

  async stampApiKeyEntry(slot: KeySlot, stamp: { changedAt: string; origin: FileOrigin }, expectValue: string): Promise<boolean> {
    return this.chain(API_KEYS_PATH, async () => {
      const doc = await this.readKeysDoc();
      const current = keyEntryOf(doc, slot);
      if (!current || current.state !== 'key' || current.value !== expectValue) return false;
      doc.meta ??= {};
      // The value is never touched; a replacedBySyncAt already set survives.
      doc.meta[slot] = current.replacedBySyncAt
        ? { state: 'key', changedAt: stamp.changedAt, origin: stamp.origin, replacedBySyncAt: current.replacedBySyncAt }
        : { state: 'key', changedAt: stamp.changedAt, origin: stamp.origin };
      await this.writeKeysDoc(doc);
      return true;
    });
  }

  async getSetting<T>(key: string): Promise<T | null> {
    return this.chain(SETTINGS_PATH, async () => {
      try {
        const settings = await this.readJson(SETTINGS_PATH);
        const value = settings[key];
        return value !== undefined ? value as T : null;
      } catch {
        return null;
      }
    });
  }

  async setSetting<T>(key: string, value: T): Promise<void> {
    return this.chain(SETTINGS_PATH, async () => {
      const settings = await this.readJson(SETTINGS_PATH).catch(() => ({} as Record<string, unknown>));
      settings[key] = value as unknown;
      await this.writeJson(SETTINGS_PATH, settings);
    });
  }

  async deleteSetting(key: string): Promise<void> {
    return this.chain(SETTINGS_PATH, async () => {
      const settings = await this.readJson(SETTINGS_PATH).catch(() => ({} as Record<string, unknown>));
      delete settings[key];
      await this.writeJson(SETTINGS_PATH, settings);
    });
  }

  // Unchained metadata read — the primitive that chained metadata links call
  // (getFilesStatus itself is chained; calling IT from inside a link would
  // deadlock on the chain, rule 1 above). `readJson` already represents an
  // absent document as `{}`; every rejection here means the status is unknown
  // and must remain distinguishable from two absent files.
  private async readMeta(): Promise<FilesStatus> {
    const meta = await this.readJson<{ ebird?: FileMetadata | null; ml?: FileMetadata | null }>(META_PATH);
    return { ebird: normalizeMetaEntry(meta.ebird), ml: normalizeMetaEntry(meta.ml) };
  }

  async getFilesStatus(): Promise<FilesStatus> {
    return this.chain(META_PATH, () => this.readMeta());
  }

  // `await this.fs()` stays OUTSIDE the try deliberately (v1.0.16). Containing it
  // would be behaviour-neutral in every case reachable today and harmful in the one
  // case that is not: `fsModule` is memoized with `??=` and never reset, so a
  // rejection here is PERMANENT for the session, and folding a permanent failure
  // into a `null` return is exactly the "report a failure as no data" the 1.0.14
  // honest-load-failure family removed. The 1.0.15 cache fix is not a precedent for
  // moving it: that contained a TRANSIENT per-call failure inside a layer that
  // clears its memo, so the next mount retried. Callers that must distinguish the
  // two do it at their own call site -- LifeList.tsx reports a rejection and a falsy
  // result as the same load failure, which is what makes the throw route safe to
  // leave uncaught here.
  async readFile(name: 'ebird' | 'ml'): Promise<string | null> {
    const { readTextFile, exists, BaseDirectory } = await this.fs();
    const path = FILE_PATHS[name];
    try {
      if (!await exists(path, { baseDir: BaseDirectory.AppLocalData })) return null;
      return await readTextFile(path, { baseDir: BaseDirectory.AppLocalData });
    } catch {
      return null;
    }
  }

  // Unchained metadata write, the primitive every chained metadata link ends
  // with (same rule as readMeta: never call a chained method from a link).
  private async writeMeta(meta: FilesStatus): Promise<void> {
    const { writeTextFile, BaseDirectory } = await this.fs();
    await writeTextFile(META_PATH, JSON.stringify(meta), { baseDir: BaseDirectory.AppLocalData });
  }

  // Unchained csv removal (best-effort: an already-absent file is not an error).
  private async removeCsv(name: 'ebird' | 'ml'): Promise<void> {
    const { remove, exists, BaseDirectory } = await this.fs();
    const path = FILE_PATHS[name];
    try {
      if (await exists(path, { baseDir: BaseDirectory.AppLocalData })) {
        await remove(path, { baseDir: BaseDirectory.AppLocalData });
      }
    } catch { /* best-effort */ }
  }

  async writeFile(name: 'ebird' | 'ml', content: string, filename: string, origin?: FileOrigin): Promise<void> {
    // The CSV write rides the metadata link so the content and its metadata
    // entry stay consistent with each other under overlapping calls.
    return this.chain(META_PATH, async () => {
      const { mkdir, writeTextFile, BaseDirectory } = await this.fs();
      await mkdir(DATA_DIR, { baseDir: BaseDirectory.AppLocalData, recursive: true });
      await writeTextFile(FILE_PATHS[name], content, { baseDir: BaseDirectory.AppLocalData });
      const meta = await this.readMeta();
      // A user action writes a fresh entry: `origin` when sync supplied one,
      // and never `replacedBySyncAt` (this is what clears the FR-25 notice).
      meta[name] = origin
        ? { filename, uploadedAt: new Date().toISOString(), origin }
        : { filename, uploadedAt: new Date().toISOString() };
      await this.writeMeta(meta);
    });
  }

  async deleteFile(name: 'ebird' | 'ml'): Promise<void> {
    return this.chain(META_PATH, async () => {
      await this.removeCsv(name);
      const meta = await this.readMeta();
      meta[name] = null;
      await this.writeMeta(meta);
    });
  }

  // ── iCloud Sync links (icloud-sync FR-39) ──
  // Each is ONE link on the metadata chain, serialized with writeFile and
  // deleteFile. The guard compares the current entry's uploadedAt with the
  // one the controller decided against; a mismatch means a user action
  // landed in between, and the link returns false having touched nothing.

  async applySyncedFile(
    name: 'ebird' | 'ml',
    entry: FileMetadata,
    expectLocalUploadedAt: string | null,
    materialize: () => Promise<void>,
  ): Promise<boolean> {
    return this.chain(META_PATH, async () => {
      const before = await this.readMeta();
      if ((before[name]?.uploadedAt ?? null) !== expectLocalUploadedAt) return false;
      // The native pull writes the csv; it is not a chained op (rule 1 holds).
      // If it throws, this link rejects and the metadata stays as it was.
      await materialize();
      const meta = await this.readMeta();
      meta[name] = entry;
      await this.writeMeta(meta);
      return true;
    });
  }

  async applySyncedClear(name: 'ebird' | 'ml', expectLocalUploadedAt: string | null): Promise<boolean> {
    return this.chain(META_PATH, async () => {
      const before = await this.readMeta();
      if ((before[name]?.uploadedAt ?? null) !== expectLocalUploadedAt) return false;
      await this.removeCsv(name);
      const meta = await this.readMeta();
      meta[name] = null;
      await this.writeMeta(meta);
      return true;
    });
  }

  async stampFileOrigin(name: 'ebird' | 'ml', origin: FileOrigin, expectUploadedAt: string): Promise<boolean> {
    return this.chain(META_PATH, async () => {
      const meta = await this.readMeta();
      const current = meta[name];
      if (!current || current.uploadedAt !== expectUploadedAt || current.origin) return false;
      meta[name] = { ...current, origin };
      await this.writeMeta(meta);
      return true;
    });
  }

  // ── Offline support — persisted style (FR-01/02/05/06/42) ──
  // OWN file data/map-style/<variant>.json. Never touches settings.json.
  async getStyleBlob(variant: string): Promise<PersistedStyle | null> {
    const { readTextFile, exists, BaseDirectory } = await this.fs();
    const path = styleFilePath(variant);
    try {
      if (!await exists(path, { baseDir: BaseDirectory.AppLocalData })) return null;
      return JSON.parse(await readTextFile(path, { baseDir: BaseDirectory.AppLocalData })) as PersistedStyle;
    } catch {
      return null;
    }
  }

  async setStyleBlob(variant: string, blob: PersistedStyle): Promise<void> {
    const { mkdir, writeTextFile, BaseDirectory } = await this.fs();
    await mkdir(STYLE_DIR, { baseDir: BaseDirectory.AppLocalData, recursive: true });
    await writeTextFile(styleFilePath(variant), JSON.stringify(blob), { baseDir: BaseDirectory.AppLocalData });
  }

  // ── Offline support — replay store (FR-32/33/34) ──
  // OWN file data/replay.json.
  async getReplayStore(): Promise<ReplayStore | null> {
    const { readTextFile, exists, BaseDirectory } = await this.fs();
    try {
      if (!await exists(REPLAY_PATH, { baseDir: BaseDirectory.AppLocalData })) return null;
      return JSON.parse(await readTextFile(REPLAY_PATH, { baseDir: BaseDirectory.AppLocalData })) as ReplayStore;
    } catch {
      return null;
    }
  }

  async setReplayStore(store: ReplayStore): Promise<void> {
    const { mkdir, writeTextFile, BaseDirectory } = await this.fs();
    await mkdir(DATA_DIR, { baseDir: BaseDirectory.AppLocalData, recursive: true });
    await writeTextFile(REPLAY_PATH, JSON.stringify(store), { baseDir: BaseDirectory.AppLocalData });
  }

  // ── The Targets day cache: OWN file data/county-day-obs.json ──
  // Unchained on purpose, as the replay store is: a single writing module whose
  // writes are whole-document snapshots, ordered by that module's own
  // `writeThrough` (countyDayObsCache.ts, schema.md section 3.6). No link here
  // touches settings.json or any docChains key.
  async getCountyDayObsStore(): Promise<unknown | null> {
    const { readTextFile, exists, BaseDirectory } = await this.fs();
    try {
      if (!await exists(COUNTY_DAY_OBS_PATH, { baseDir: BaseDirectory.AppLocalData })) return null;
      return JSON.parse(await readTextFile(COUNTY_DAY_OBS_PATH, { baseDir: BaseDirectory.AppLocalData })) as unknown;
    } catch {
      return null;
    }
  }

  async setCountyDayObsStore(doc: object): Promise<void> {
    const { mkdir, writeTextFile, BaseDirectory } = await this.fs();
    await mkdir(DATA_DIR, { baseDir: BaseDirectory.AppLocalData, recursive: true });
    await writeTextFile(COUNTY_DAY_OBS_PATH, JSON.stringify(doc), { baseDir: BaseDirectory.AppLocalData });
  }

  async deleteCountyDayObsStore(): Promise<void> {
    const { remove, exists, BaseDirectory } = await this.fs();
    if (await exists(COUNTY_DAY_OBS_PATH, { baseDir: BaseDirectory.AppLocalData })) {
      await remove(COUNTY_DAY_OBS_PATH, { baseDir: BaseDirectory.AppLocalData });
    }
  }

  // ── eBird bar-chart files (targets-tab, schema.md section 1.3) ──
  // `data/barcharts.json` is a SHARED document (several counties' entries in
  // one manifest), so every read-modify-write on it is one link on its own
  // chain, exactly as metadata.json's are: two concurrent adds for different
  // counties would otherwise each rewrite the manifest from a stale base and
  // drop the other's entry. Rule 1 holds (no chained call inside a link: only
  // the unchained readJson / writeJson primitives), and rule 2 holds (a failed
  // link rejects its own caller only).

  // Unchained manifest read for use INSIDE a write link. A corrupt manifest is
  // healed by the write rather than wedging every later add and remove: the
  // read side (getBarChartFiles) still reports a corrupt document as UNKNOWN,
  // and the write that follows replaces it with a well-formed one. Stated
  // residual: another county's entry in a corrupt document is lost from the
  // manifest (its file stays on disk and is overwritten by its next add).
  private async readBarChartManifestForWrite(): Promise<BarChartFilesStatus> {
    try {
      return normalizeBarChartManifest(await this.readJson<Record<string, unknown>>(BARCHARTS_META_PATH));
    } catch {
      return normalizeBarChartManifest(null);
    }
  }

  async getBarChartFiles(): Promise<BarChartFilesStatus> {
    // readJson answers `{}` for an absent document, which normalizes to the
    // EMPTY manifest; an fs or JSON.parse failure PROPAGATES, which is UNKNOWN.
    return this.chain(BARCHARTS_META_PATH, async () =>
      normalizeBarChartManifest(await this.readJson<Record<string, unknown>>(BARCHARTS_META_PATH)));
  }

  // Unchained, like readFile, with `await this.fs()` outside the try for the
  // same reason (a permanent fs-import failure is not "no file").
  async readBarChartFile(regionCode: string): Promise<string | null> {
    const { readTextFile, exists, BaseDirectory } = await this.fs();
    if (!REGION_CODE_RE.test(regionCode)) return null;
    const path = barChartFilePath(regionCode);
    try {
      if (!await exists(path, { baseDir: BaseDirectory.AppLocalData })) return null;
      return await readTextFile(path, { baseDir: BaseDirectory.AppLocalData });
    } catch {
      return null;
    }
  }

  async writeBarChartFile(regionCode: string, content: string, filename: string, origin?: FileOrigin): Promise<void> {
    assertRegionCode(regionCode);
    // The write chokepoint refuses what the manifest reader would drop, before
    // anything is written: a longer name would store a file under an entry that
    // reads back as absent (security review L2). The web/Pi route answers 400.
    if (filename.length > BARCHART_FILENAME_MAX) throw new Error('Bar-chart filename is too long.');
    return this.chain(BARCHARTS_META_PATH, async () => {
      const { mkdir, writeTextFile, BaseDirectory } = await this.fs();
      await mkdir(BARCHARTS_DIR, { baseDir: BaseDirectory.AppLocalData, recursive: true });
      await writeTextFile(barChartFilePath(regionCode), content, { baseDir: BaseDirectory.AppLocalData });
      const manifest = await this.readBarChartManifestForWrite();
      // A user action writes a fresh entry: `origin` when sync supplied one,
      // and never `replacedBySyncAt` (this is what clears FR-17's line).
      manifest.counties[regionCode] = origin
        ? { filename, uploadedAt: new Date().toISOString(), origin }
        : { filename, uploadedAt: new Date().toISOString() };
      await this.writeJson(BARCHARTS_META_PATH, manifest as unknown as Record<string, unknown>);
    });
  }

  async deleteBarChartFile(regionCode: string): Promise<void> {
    assertRegionCode(regionCode);
    return this.chain(BARCHARTS_META_PATH, async () => {
      const { remove, exists, BaseDirectory } = await this.fs();
      const path = barChartFilePath(regionCode);
      try {
        if (await exists(path, { baseDir: BaseDirectory.AppLocalData })) {
          await remove(path, { baseDir: BaseDirectory.AppLocalData });
        }
      } catch { /* best-effort, as removeCsv: the manifest entry still goes */ }
      const manifest = await this.readBarChartManifestForWrite();
      delete manifest.counties[regionCode];
      await this.writeJson(BARCHARTS_META_PATH, manifest as unknown as Record<string, unknown>);
    });
  }

  // Unchained county-file removal for use INSIDE a link (rule 1). Resolves
  // true when the file is gone afterwards (removed now, or absent already) and
  // false when it could not be removed and is still there.
  private async removeBarChartFileUnchained(regionCode: string): Promise<boolean> {
    const { remove, exists, BaseDirectory } = await this.fs();
    const path = barChartFilePath(regionCode);
    try {
      if (await exists(path, { baseDir: BaseDirectory.AppLocalData })) {
        await remove(path, { baseDir: BaseDirectory.AppLocalData });
      }
      return true;
    } catch {
      try {
        return !await exists(path, { baseDir: BaseDirectory.AppLocalData });
      } catch {
        return false; // cannot prove it is gone: it stays listed
      }
    }
  }

  // One link over the whole family (icloud-bar-chart-sync FR-21, FR-22): every
  // county's file is removed, and the manifest is rewritten to EXACTLY the
  // counties whose file could not be removed and is still present, so no
  // county is listed with its file gone and none is present unlisted after the
  // link settles. A per-file failure never rejects the link.
  async deleteAllBarChartFiles(): Promise<{ removed: string[]; failed: string[] }> {
    return this.chain(BARCHARTS_META_PATH, async () => {
      const manifest = await this.readBarChartManifestForWrite();
      const removed: string[] = [];
      const failed: string[] = [];
      const survivors = normalizeBarChartManifest(null);
      for (const code of Object.keys(manifest.counties)) {
        if (await this.removeBarChartFileUnchained(code)) {
          removed.push(code);
        } else {
          failed.push(code);
          survivors.counties[code] = manifest.counties[code];
        }
      }
      await this.writeJson(BARCHARTS_META_PATH, survivors as unknown as Record<string, unknown>);
      return { removed, failed };
    });
  }

  // ── iCloud Sync links for the bar-chart files (icloud-bar-chart-sync) ──
  // `applySyncedFile` / `applySyncedClear` / `stampFileOrigin` line for line on
  // the BARCHARTS_META_PATH chain. `materialize` is the native pull (the file's
  // bytes never cross IPC), not a chained op, so rule 1 holds; a failed link
  // rejects only its caller (rule 2). The heal-to-empty read inside a write is
  // inherited (see readBarChartManifestForWrite).

  async applySyncedBarChartFile(
    regionCode: string,
    entry: BarChartFileMeta,
    expectLocalUploadedAt: string | null,
    materialize: () => Promise<void>,
  ): Promise<boolean> {
    assertRegionCode(regionCode);
    const kept = assertReadableBarChartEntry(regionCode, entry);
    return this.chain(BARCHARTS_META_PATH, async () => {
      const before = await this.readBarChartManifestForWrite();
      const cur = Object.hasOwn(before.counties, regionCode) ? before.counties[regionCode] : undefined;
      if ((cur?.uploadedAt ?? null) !== expectLocalUploadedAt) return false;
      await materialize();
      const manifest = await this.readBarChartManifestForWrite();
      manifest.counties[regionCode] = kept;
      await this.writeJson(BARCHARTS_META_PATH, manifest as unknown as Record<string, unknown>);
      return true;
    });
  }

  async applySyncedBarChartClear(regionCode: string, expectLocalUploadedAt: string): Promise<boolean> {
    assertRegionCode(regionCode);
    return this.chain(BARCHARTS_META_PATH, async () => {
      const before = await this.readBarChartManifestForWrite();
      const cur = Object.hasOwn(before.counties, regionCode) ? before.counties[regionCode] : undefined;
      if ((cur?.uploadedAt ?? null) !== expectLocalUploadedAt) return false;
      // Best-effort, as deleteBarChartFile: the entry goes either way.
      await this.removeBarChartFileUnchained(regionCode);
      const manifest = await this.readBarChartManifestForWrite();
      delete manifest.counties[regionCode];
      await this.writeJson(BARCHARTS_META_PATH, manifest as unknown as Record<string, unknown>);
      return true;
    });
  }

  async stampBarChartOrigin(regionCode: string, origin: FileOrigin, uploadedAt: string, expectUploadedAt: string): Promise<boolean> {
    assertRegionCode(regionCode);
    return this.chain(BARCHARTS_META_PATH, async () => {
      const manifest = await this.readBarChartManifestForWrite();
      const cur = Object.hasOwn(manifest.counties, regionCode) ? manifest.counties[regionCode] : undefined;
      if (!cur || cur.uploadedAt !== expectUploadedAt) return false;
      const next: BarChartFileMeta = { ...cur, uploadedAt };
      if (!cur.origin) next.origin = origin;
      if (next.uploadedAt === cur.uploadedAt && cur.origin) return false; // nothing to record
      manifest.counties[regionCode] = assertReadableBarChartEntry(regionCode, next);
      await this.writeJson(BARCHARTS_META_PATH, manifest as unknown as Record<string, unknown>);
      return true;
    });
  }
}

export const storage: StorageAdapter = isTauri()
  ? new TauriStorage()
  : new WebStorage();
