#!/usr/bin/env node
// SnowRaven 1.0.88 App Store Connect steps (run fixes-and-tauri-2-13). Adapted from the 1.0.86 kit.
//
// Every request other than GET is PRINTED, not sent, unless --really is given. GET requests always run.
//
//   status                        GET only: records, builds, 1.0.87's state, and which route is open
//   loc [--quiet]                 GET only: the 1.0.88 record's en-US localization id
// ROUTE A (1.0.87 is live, or never got a record): create-record
// ROUTE C (1.0.87 still waits for review; its record becomes 1.0.88 and 1.0.87 rolls up):
//   withdraw-previous --previous-id <1.0.87 record id>, then reversion --previous-id <same>
// Both routes, then:
//   whats-new                     en-US What's New = whats-new.txt, read back
//   age-rating-set --shared-location yes|no --dating yes|no
//                                 the user's own two answers; there is no default
//   readback                      GET only: every listing field against appstore/LISTING.md
//   age-rating-check              GET only: exits 1 while either new question is unanswered
//   submit [--device-checked]     create the review submission, add the version, submit
//
// loc, readback and age-rating-check take --version X.Y.Z to read another record.
// SR_REPO points the script at another copy of the repository (used in testing).
//
// Credentials: the committed pipeline/app-store-listing-polish/asc/asc-lib.mjs (metadata key
// QJA25M7XHM from ~/.appstoreconnect/private_keys/, issuer from APPLE_API_ISSUER_ID). The token
// lives only inside that module; nothing here prints a key, token or issuer value. Run it from a
// login shell so APPLE_API_ISSUER_ID is set: zsh -lc 'node .../asc-1088.mjs status'.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = (process.env.SR_REPO ?? fileURLToPath(new URL('../../../', import.meta.url))).replace(/\/$/, '');
const ASC_DIR = `${REPO}/pipeline/app-store-listing-polish/asc`;
const { api, get, getAll } = await import(pathToFileURL(`${ASC_DIR}/asc-lib.mjs`).href);

const APP = '6787719977';
const BUNDLE = 'com.dtgibson.snowraven';
const VERSION = '1.0.88';
const BUILD = '1.0.88.1';
// 1.0.87 ships from another session, so its record id is given on the command line, read from
// RELEASE_LEDGER.md; the writing steps of route C refuse without it.
const PREVIOUS = '1.0.87';
// The version that was live when this was written (read 2026-12-24); status prints its record for comparison.
const LIVE = '1.0.86';
// The approved text lives in one file beside this script, the same file bump.py writes the
// three F-Droid changelogs and their guard from; whats-new refuses unless the committed 10000884.txt
// equals it.
const WHATS_NEW = readFileSync(new URL('./whats-new.txt', import.meta.url), 'utf8').replace(/\n$/, '');
const FDROID_CHANGELOG = `${REPO}/fastlane/metadata/android/en-US/changelogs/10000884.txt`;
const NOTES_LIMIT = 4000;
const WHATS_NEW_LIMIT = 4000;
// appStoreState values in which a record's metadata can still be written.
const EDITABLE = new Set(['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY']);
// States of a version that is already somewhere in Apple's pipeline (only one may be open).
const IN_FLIGHT = new Set(['WAITING_FOR_REVIEW', 'IN_REVIEW', 'PENDING_DEVELOPER_RELEASE', 'PENDING_APPLE_RELEASE', 'PROCESSING_FOR_APP_STORE', 'WAITING_FOR_EXPORT_COMPLIANCE']);
// Age-rating fields that read null on a non-Kids app and are not blockers (release skill, v1.0.30),
// plus gracRatingClassificationNumber: a free-text Korean GRAC certificate number that only an app
// rated by GRAC has (null on the approved 1.0.84 declaration, koreaAgeRatingOverride NONE).
const AGE_EXEMPT = new Set(['kidsAgeBand', 'developerAgeRatingInfoUrl', 'gracRatingClassificationNumber']);

const args = process.argv.slice(2);
const step = args[0];
const EXECUTE = args.includes('--really');
const QUIET = args.includes('--quiet');
const opt = (n) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : undefined);
const PREVIOUS_ID = opt('previous-id');
const WANT = opt('version') ?? VERSION;
// Apple's two questions of November 2026. Apple says every app must answer them by January 12, 2027.
const NEW_QUESTIONS = ['sharedLocation', 'datingAndRelationships'];
const log = (...a) => { if (!QUIET) console.log(...a); };

const WRITING = new Set(['create-record', 'withdraw-previous', 'reversion', 'whats-new', 'age-rating-set', 'submit']);
if (WRITING.has(step) && opt('version')) throw new Error(`${step} works only on ${VERSION}; --version is for read-only steps`);
if (EXECUTE && !WRITING.has(step)) throw new Error(`${step} never writes; drop --really`);

// ---------- helpers ----------
let dryN = 0;
async function send(method, path, body) {
  if (!EXECUTE) {
    console.log(`  DRY-RUN ${method} ${path}`);
    if (body) console.log(JSON.stringify(body, null, 2).replace(/^/gm, '    '));
    return { dry: true, json: { data: { id: `<id from this ${method} #${++dryN}>`, attributes: {} } } };
  }
  const r = await api(method, path, body);
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(r.json?.errors ?? r.json).slice(0, 1500)}`);
  console.log(`  SENT ${method} ${path} -> ${r.status}`);
  return r;
}

async function versions() {
  return getAll(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=200&fields[appStoreVersions]=versionString,appStoreState,appVersionState,releaseType,copyright,createdDate`);
}
async function record(v) {
  const j = await get(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&filter[versionString]=${v}&fields[appStoreVersions]=versionString,appStoreState,appVersionState,releaseType,copyright,earliestReleaseDate`);
  return j.data[0] ?? null;
}
async function enLoc(versionId) {
  const j = await get(`/v1/appStoreVersions/${versionId}/appStoreVersionLocalizations?limit=50`);
  return j.data.find((l) => l.attributes.locale === 'en-US') ?? null;
}
async function buildOf(versionId) {
  const r = await api('GET', `/v1/appStoreVersions/${versionId}/build?fields[builds]=version,processingState,expired,uploadedDate`);
  return r.ok ? r.json?.data ?? null : null;
}
async function findBuild() {
  const j = await get(`/v1/builds?filter[app]=${APP}&filter[version]=${BUILD}&filter[preReleaseVersion.version]=${VERSION}&fields[builds]=version,processingState,expired,uploadedDate&limit=10`);
  return j.data;
}
async function phased(versionId) {
  const r = await api('GET', `/v1/appStoreVersions/${versionId}/appStoreVersionPhasedRelease`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`phased release read -> ${r.status}`);
  return r.json?.data ?? null;
}
function firstDiff(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}

// ---------- LISTING.md and REVIEW_NOTES.md ----------
function listing() {
  const md = readFileSync(`${REPO}/appstore/LISTING.md`, 'utf8');
  const section = (title) => {
    const m = new RegExp(`^## ${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b.*$`, 'm').exec(md);
    if (!m) throw new Error(`LISTING.md: no "## ${title}" section`);
    const rest = md.slice(m.index + m[0].length);
    const next = rest.search(/^## /m);
    return next < 0 ? rest : rest.slice(0, next);
  };
  const fenced = (title) => {
    const m = /```[^\n]*\n([\s\S]*?)\n```/.exec(section(title));
    if (!m) throw new Error(`LISTING.md: no fenced block under "${title}"`);
    return m[1];
  };
  const urls = section('URLs');
  const url = (label) => {
    const m = new RegExp(`^\\| ${label} \\| \`([^\`]+)\` \\|`, 'm').exec(urls);
    if (!m) throw new Error(`LISTING.md: no "${label}" row under URLs`);
    return m[1];
  };
  const cats = section('Categories');
  const cat = (which) => {
    const m = new RegExp(`\\*\\*${which}: ([A-Za-z ]+)\\.\\*\\*`).exec(cats);
    if (!m) throw new Error(`LISTING.md: no "${which}" category`);
    return m[1].trim().toUpperCase().replace(/ /g, '_');
  };
  return {
    name: fenced('App name'),
    subtitle: fenced('Subtitle'),
    promotionalText: fenced('Promotional text'),
    description: fenced('Description'),
    keywords: fenced('Keywords'),
    copyright: fenced('Copyright'),
    marketingUrl: url('Marketing URL'),
    supportUrl: url('Support URL'),
    privacyPolicyUrl: url('Privacy policy URL'),
    primaryCategory: cat('Primary'),
    secondaryCategory: cat('Secondary'),
  };
}
// The pasted section, extracted exactly as reviewNotesSetup1084PublishedClaims.test.ts does.
function reviewNotes() {
  const text = readFileSync(`${REPO}/appstore/REVIEW_NOTES.md`, 'utf8');
  const at = text.indexOf('## Notes for the reviewer');
  if (at < 0) throw new Error('REVIEW_NOTES.md: no "Notes for the reviewer" section');
  const body = text.slice(text.indexOf('\n', at) + 1);
  const end = body.indexOf('\n---\n');
  if (end < 0) throw new Error('REVIEW_NOTES.md: the notes section has no closing rule');
  return body.slice(0, end).trim();
}

function checkWhatsNewText() {
  const problems = [];
  if (WHATS_NEW.includes('\u2014')) problems.push('contains an em dash');
  if (/[\r\n]/.test(WHATS_NEW)) problems.push('is not one line');
  if (WHATS_NEW.length > WHATS_NEW_LIMIT) problems.push(`is ${WHATS_NEW.length} > ${WHATS_NEW_LIMIT} characters`);
  let fd = null;
  try { fd = readFileSync(FDROID_CHANGELOG, 'utf8').replace(/\n$/, ''); } catch { fd = null; }
  if (fd === null) {
    console.log(`What's New text: ${WHATS_NEW.length} characters; the F-Droid changelog 10000884.txt is not in the tree yet (bump.py --really writes it)`);
    problems.push('the approved F-Droid changelog 10000884.txt is not committed yet');
    return problems;
  }
  const same = fd === WHATS_NEW;
  console.log(`What's New text: ${WHATS_NEW.length} characters; equals the committed F-Droid changelog 10000884.txt: ${same ? 'yes' : 'NO'}`);
  if (!same) problems.push('differs from the committed (approved) F-Droid changelog');
  return problems;
}

// ---------- steps ----------
async function status() {
  const app = (await get(`/v1/apps/${APP}?fields[apps]=bundleId,name`)).data;
  console.log(`app ${app.id} bundleId=${app.attributes.bundleId}${app.attributes.bundleId === BUNDLE ? '' : '  UNEXPECTED BUNDLE'}`);
  const vs = await versions();
  const states = {};
  for (const v of vs) states[v.attributes.appStoreState] = (states[v.attributes.appStoreState] ?? 0) + 1;
  console.log(`iOS version records: ${vs.length}; by appStoreState: ${JSON.stringify(states)}`);
  for (const v of vs.slice(0, 3)) console.log(`  ${v.attributes.versionString.padEnd(7)} ${v.id} ${v.attributes.appStoreState} releaseType=${v.attributes.releaseType} created=${v.attributes.createdDate}`);
  const mine = vs.find((v) => v.attributes.versionString === VERSION);
  const prev = vs.find((v) => v.attributes.versionString === PREVIOUS);
  const live = vs.find((v) => v.attributes.versionString === LIVE);
  console.log(`${VERSION} record: ${mine ? `${mine.id} ${mine.attributes.appStoreState}` : 'none'}`);
  console.log(`${PREVIOUS} record: ${prev ? `${prev.id} ${prev.attributes.appStoreState}` : 'none'}${prev && PREVIOUS_ID && prev.id !== PREVIOUS_ID ? `  (EXPECTED ${PREVIOUS_ID})` : ''}`);
  console.log(`${LIVE} record: ${live ? `${live.id} ${live.attributes.appStoreState}` : 'none'}`);
  console.log(`route open now: ${routeAdvice(prev, mine)}`);
  const open = vs.filter((v) => v.attributes.appStoreState !== 'READY_FOR_SALE' && v.attributes.appStoreState !== 'REPLACED_WITH_NEW_VERSION');
  console.log(`records not READY_FOR_SALE: ${open.map((v) => `${v.attributes.versionString}=${v.attributes.appStoreState}`).join(', ') || 'none'}`);
  const trains = await get(`/v1/preReleaseVersions?filter[app]=${APP}&filter[platform]=IOS&filter[version]=${VERSION}&limit=5`);
  console.log(`TestFlight train ${VERSION}: ${trains.data.length ? trains.data.map((t) => t.id).join(', ') : 'none'}`);
  const builds = await get(`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=${VERSION}&fields[builds]=version,processingState,expired,uploadedDate&limit=10`);
  console.log(`builds on train ${VERSION}: ${builds.data.length ? builds.data.map((b) => `${b.attributes.version} ${b.attributes.processingState} expired=${b.attributes.expired} ${b.id}`).join('; ') : 'none'}`);
  const all = await getAll(`/v1/builds?filter[app]=${APP}&limit=200&fields[builds]=processingState`);
  const bs = {};
  for (const b of all) bs[b.attributes.processingState] = (bs[b.attributes.processingState] ?? 0) + 1;
  console.log(`all builds: ${all.length}; by processingState: ${JSON.stringify(bs)}`);
  const rs = await get(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=3&fields[reviewSubmissions]=state,submittedDate`);
  console.log(`latest review submissions: ${rs.data.map((r) => `${r.id} ${r.attributes.state} ${r.attributes.submittedDate ?? ''}`).join('; ')}`);
}

function routeAdvice(prev, mine) {
  if (mine) return `${VERSION} already has a record (${mine.attributes.appStoreState}): continue with whats-new, screenshots, readback, submit`;
  if (!prev) return `no ${PREVIOUS} record: ROUTE A (create-record)`;
  const st = prev.attributes.appStoreState;
  if (st === 'READY_FOR_SALE' || st === 'REPLACED_WITH_NEW_VERSION') return `${PREVIOUS} is ${st}: ROUTE A (create-record); no rollup`;
  if (st === 'WAITING_FOR_REVIEW') return `${PREVIOUS} is WAITING_FOR_REVIEW: ROUTE A waits for its approval (a deferral), or ROUTE C withdraws it now (withdraw-previous, reversion; ${PREVIOUS} rolls up)`;
  if (st === 'IN_REVIEW') return `${PREVIOUS} is IN_REVIEW: wait for its result (ROUTE A as a deferral); withdrawing now would give up a review in progress`;
  if (EDITABLE.has(st)) return `${PREVIOUS} is ${st} (editable): ROUTE C without a withdrawal (reversion)`;
  return `${PREVIOUS} is ${st}: no route is open until it settles`;
}

// ROUTE C, step 1. Withdrawing is DELETE /v1/appStoreVersionSubmissions/{versionId} (release skill:
// unchanged since v1.0.4, while creating a submission moved to reviewSubmissions); it moves the
// version from WAITING_FOR_REVIEW to DEVELOPER_REJECTED, where every field is editable again.
async function withdrawPrevious() {
  const p = await record(PREVIOUS);
  if (!p) throw new Error(`no ${PREVIOUS} record`);
  if (p.id !== PREVIOUS_ID && (EXECUTE || PREVIOUS_ID)) throw new Error(`${PREVIOUS} record is ${p.id}, not --previous-id ${PREVIOUS_ID ?? '(not given)'}; refusing`);
  const mine = await record(VERSION);
  if (mine) throw new Error(`${VERSION} already has a record (${mine.id} ${mine.attributes.appStoreState}); refusing`);
  const st = p.attributes.appStoreState;
  console.log(`${PREVIOUS} record ${p.id} ${st}`);
  if (st === 'DEVELOPER_REJECTED') { console.log('  already withdrawn: nothing to do; next is reversion'); return; }
  if (st !== 'WAITING_FOR_REVIEW') {
    const why = `${PREVIOUS} is ${st}, not WAITING_FOR_REVIEW; route C is not open (${routeAdvice(p, null)})`;
    if (EXECUTE) throw new Error(`${why}; refusing`);
    console.log(`  ${why}; --really would refuse. The request it would send:`);
  }
  await send('DELETE', `/v1/appStoreVersionSubmissions/${p.id}`);
  if (!EXECUTE) return;
  const after = await record(PREVIOUS);
  console.log(`${PREVIOUS} now ${after.attributes.appStoreState}${after.attributes.appStoreState === 'DEVELOPER_REJECTED' ? '' : '  EXPECTED DEVELOPER_REJECTED'}`);
  if (after.attributes.appStoreState !== 'DEVELOPER_REJECTED') process.exitCode = 1;
}

// ROUTE C, step 2. The withdrawn record keeps every listing field, its screenshots and review
// notes; only its version string and build change (release skill, "To replace an in-review version").
async function reversion() {
  const p = await record(PREVIOUS);
  const mine = await record(VERSION);
  if (mine) throw new Error(`${VERSION} already has a record (${mine.id} ${mine.attributes.appStoreState}); refusing`);
  if (!p) throw new Error(`no ${PREVIOUS} record`);
  if (p.id !== PREVIOUS_ID && (EXECUTE || PREVIOUS_ID)) throw new Error(`${PREVIOUS} record is ${p.id}, not --previous-id ${PREVIOUS_ID ?? '(not given)'}; refusing`);
  const st = p.attributes.appStoreState;
  console.log(`${PREVIOUS} record ${p.id} ${st}`);
  if (!EDITABLE.has(st)) {
    if (EXECUTE) throw new Error(`${PREVIOUS} is ${st}, not editable; run withdraw-previous first`);
    console.log(`  ${PREVIOUS} is ${st}, not editable yet: --really would refuse until withdraw-previous has run. The requests it would send:`);
  }
  const builds = await findBuild();
  let buildId;
  if (builds.length === 1 && builds[0].attributes.processingState === 'VALID' && !builds[0].attributes.expired) {
    buildId = builds[0].id;
    console.log(`build ${BUILD}: ${buildId} VALID uploaded ${builds[0].attributes.uploadedDate}`);
  } else if (!EXECUTE) {
    buildId = `<id of build ${BUILD}>`;
    console.log(`build ${BUILD}: ${builds.length ? builds.map((b) => `${b.id} ${b.attributes.processingState}`).join(', ') : 'not found'} (not VALID yet; the dry run uses a placeholder)`);
  } else {
    throw new Error(`build ${BUILD} is not exactly one VALID build: ${JSON.stringify(builds.map((b) => b.attributes))}`);
  }
  await send('PATCH', `/v1/appStoreVersions/${p.id}`, {
    data: { type: 'appStoreVersions', id: p.id, attributes: { versionString: VERSION } },
  });
  await send('PATCH', `/v1/appStoreVersions/${p.id}/relationships/build`, { data: { type: 'builds', id: buildId } });
  if (!EXECUTE) return;
  return verifyRecord(p.id);
}

async function loc() {
  const v = await record(WANT);
  if (!v) throw new Error(`no ${WANT} record`);
  const l = await enLoc(v.id);
  if (!l) throw new Error(`${WANT} has no en-US localization`);
  if (QUIET) console.log(l.id);
  else console.log(`${WANT} record ${v.id} ${v.attributes.appStoreState}; en-US localization ${l.id}`);
}

async function createRecord() {
  const vs = await versions();
  const existing = vs.find((v) => v.attributes.versionString === VERSION);
  const open = vs.filter((v) => v.attributes.versionString !== VERSION && (EDITABLE.has(v.attributes.appStoreState) || IN_FLIGHT.has(v.attributes.appStoreState)));
  if (open.length) throw new Error(`another record is open: ${open.map((v) => `${v.attributes.versionString}=${v.attributes.appStoreState}`).join(', ')}; refusing`);
  const builds = await findBuild();
  let buildId;
  if (builds.length === 1 && builds[0].attributes.processingState === 'VALID' && !builds[0].attributes.expired) {
    buildId = builds[0].id;
    console.log(`build ${BUILD}: ${buildId} VALID uploaded ${builds[0].attributes.uploadedDate}`);
  } else if (!EXECUTE) {
    buildId = `<id of build ${BUILD}>`;
    console.log(`build ${BUILD}: ${builds.length ? builds.map((b) => `${b.id} ${b.attributes.processingState}`).join(', ') : 'not found'} (not VALID yet; the dry run uses a placeholder)`);
  } else {
    throw new Error(`build ${BUILD} is not exactly one VALID build: ${JSON.stringify(builds.map((b) => b.attributes))}`);
  }
  if (existing) {
    console.log(`${VERSION} record already exists: ${existing.id} ${existing.attributes.appStoreState}; not creating another`);
    const b = await buildOf(existing.id);
    if (b?.attributes.version === BUILD) console.log(`  build ${BUILD} already attached`);
    else await send('PATCH', `/v1/appStoreVersions/${existing.id}/relationships/build`, { data: { type: 'builds', id: buildId } });
    return verifyRecord(existing.id);
  }
  console.log(`${VERSION} record: none yet; creating`);
  const r = await send('POST', '/v1/appStoreVersions', {
    data: {
      type: 'appStoreVersions',
      attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' },
      relationships: { app: { data: { type: 'apps', id: APP } }, build: { data: { type: 'builds', id: buildId } } },
    },
  });
  console.log('  (no appStoreVersionPhasedRelease is created: release to everyone on approval, no phased rollout)');
  if (r.dry) return;
  return verifyRecord(r.json.data.id);
}
async function verifyRecord(id) {
  const v = (await get(`/v1/appStoreVersions/${id}?fields[appStoreVersions]=versionString,appStoreState,releaseType,copyright`)).data;
  const b = await buildOf(id);
  const p = await phased(id);
  const l = await enLoc(id);
  console.log(`record ${id}: ${v.attributes.versionString} ${v.attributes.appStoreState} releaseType=${v.attributes.releaseType}${v.attributes.releaseType === 'AFTER_APPROVAL' ? '' : '  EXPECTED AFTER_APPROVAL'}`);
  console.log(`  build: ${b ? `${b.attributes.version} ${b.attributes.processingState}` : 'NONE'}${b?.attributes.version === BUILD ? '' : `  EXPECTED ${BUILD}`}`);
  console.log(`  phased release: ${p ? `PRESENT ${p.id} ${JSON.stringify(p.attributes)}  EXPECTED NONE` : 'none'}`);
  console.log(`  en-US localization: ${l ? l.id : 'NONE'}`);
  if (p && EXECUTE) await send('DELETE', `/v1/appStoreVersionPhasedReleases/${p.id}`);
}

async function whatsNew() {
  const problems = checkWhatsNewText();
  if (problems.length) throw new Error(`What's New text ${problems.join('; ')}; refusing`);
  const v = await record(VERSION);
  let locId;
  if (!v) {
    if (EXECUTE) throw new Error(`no ${VERSION} record; run create-record first`);
    locId = `<en-US localization id of ${VERSION}>`;
    console.log(`${VERSION} record: none yet (the dry run uses a placeholder)`);
  } else {
    if (!EDITABLE.has(v.attributes.appStoreState)) throw new Error(`${VERSION} is ${v.attributes.appStoreState}, not editable`);
    const l = await enLoc(v.id);
    if (!l) throw new Error(`${VERSION} has no en-US localization`);
    locId = l.id;
    const cur = l.attributes.whatsNew ?? '';
    console.log(`${VERSION} record ${v.id} ${v.attributes.appStoreState}; en-US ${locId}; current What's New ${cur.length} characters, ${cur === WHATS_NEW ? 'already equal' : 'different'}`);
  }
  await send('PATCH', `/v1/appStoreVersionLocalizations/${locId}`, {
    data: { type: 'appStoreVersionLocalizations', id: locId, attributes: { whatsNew: WHATS_NEW } },
  });
  if (!EXECUTE) return;
  const back = (await get(`/v1/appStoreVersionLocalizations/${locId}`)).data.attributes.whatsNew ?? '';
  console.log(`read back: ${back === WHATS_NEW ? 'MATCH' : `DIFFER (ASC ${back.length} vs expected ${WHATS_NEW.length}, first difference at ${firstDiff(back, WHATS_NEW)})`}`);
  if (back !== WHATS_NEW) process.exitCode = 1;
}

async function readback({ quietPass = false } = {}) {
  const L = listing();
  const notes = reviewNotes();
  let bad = 0;
  let n = 0;
  const say = (...a) => { if (!quietPass) console.log(...a); };
  const cmp = (label, remote, expected, { ws = false } = {}) => {
    n++;
    const r = remote ?? '';
    if (r === expected) return say(`  MATCH   ${label} (${expected.length})`);
    if (ws && r.replace(/\s+/g, ' ').trim() === expected.replace(/\s+/g, ' ').trim()) {
      return say(`  MATCH   ${label} (${expected.length}; line breaks differ only, words identical)`);
    }
    bad++;
    console.log(`  DIFFER  ${label}: ASC ${remote == null ? 'empty' : r.length} vs expected ${expected.length}, first difference at offset ${firstDiff(r, expected)}`);
  };
  const v = await record(WANT);
  if (!v) throw new Error(`no ${WANT} record`);
  say(`${WANT} record ${v.id} ${v.attributes.appStoreState}`);
  const l = await enLoc(v.id);
  if (!l) throw new Error(`${WANT} has no en-US localization`);
  const a = l.attributes;
  say(`version localization en-US ${l.id}:`);
  cmp('promotionalText', a.promotionalText, L.promotionalText);
  cmp('description', a.description, L.description);
  cmp('keywords', a.keywords, L.keywords);
  cmp('marketingUrl', a.marketingUrl, L.marketingUrl);
  cmp('supportUrl', a.supportUrl, L.supportUrl);
  if (WANT === VERSION) cmp('whatsNew', a.whatsNew, WHATS_NEW);
  else say(`  (whatsNew ${String(a.whatsNew ?? '').length} characters, not compared: ${WANT} is not ${VERSION})`);
  say('version record:');
  cmp('copyright', v.attributes.copyright, L.copyright);
  n++;
  if (v.attributes.releaseType === 'AFTER_APPROVAL') say('  MATCH   releaseType AFTER_APPROVAL');
  else { bad++; console.log(`  DIFFER  releaseType: ${v.attributes.releaseType}, expected AFTER_APPROVAL`); }
  n++;
  const p = await phased(v.id);
  if (!p) say('  MATCH   phased release none');
  else { bad++; console.log(`  DIFFER  phased release present (${p.id}), expected none`); }
  if (WANT === VERSION) {
    n++;
    const b = await buildOf(v.id);
    if (b?.attributes.version === BUILD && b.attributes.processingState === 'VALID') say(`  MATCH   build ${BUILD} VALID`);
    else { bad++; console.log(`  DIFFER  build: ${b ? `${b.attributes.version} ${b.attributes.processingState}` : 'none attached'}, expected ${BUILD} VALID`); }
  }
  const rd = await api('GET', `/v1/appStoreVersions/${v.id}/appStoreReviewDetail`);
  const remoteNotes = rd.ok ? rd.json?.data?.attributes?.notes ?? null : null;
  say(`review notes (REVIEW_NOTES.md "Notes for the reviewer", ${notes.length} of ${NOTES_LIMIT}):`);
  if (notes.length > NOTES_LIMIT) { bad++; console.log(`  DIFFER  review notes file section is ${notes.length} > ${NOTES_LIMIT}`); }
  cmp('appStoreReviewDetail.notes', remoteNotes, notes, { ws: true });
  const infos = await getAll(`/v1/apps/${APP}/appInfos?limit=10`);
  for (const info of infos) {
    const full = await get(`/v1/appInfos/${info.id}?include=primaryCategory,secondaryCategory`);
    const st = full.data.attributes.state ?? full.data.attributes.appStoreState;
    say(`app info ${info.id} (${st}):`);
    const ils = await get(`/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`);
    const en = ils.data.find((x) => x.attributes.locale === 'en-US');
    if (!en) { bad++; n++; console.log(`  DIFFER  app info ${info.id} has no en-US localization`); continue; }
    cmp(`name [${st}]`, en.attributes.name, L.name);
    cmp(`subtitle [${st}]`, en.attributes.subtitle, L.subtitle);
    cmp(`privacyPolicyUrl [${st}]`, en.attributes.privacyPolicyUrl, L.privacyPolicyUrl);
    cmp(`primaryCategory [${st}]`, full.data.relationships?.primaryCategory?.data?.id ?? null, L.primaryCategory);
    cmp(`secondaryCategory [${st}]`, full.data.relationships?.secondaryCategory?.data?.id ?? null, L.secondaryCategory);
  }
  console.log(`readback ${WANT}: ${bad === 0 ? `ALL MATCH (${n} fields)` : `${bad} PROBLEM(S) of ${n} fields`}`);
  console.log('  (not readable by API, so not compared: the privacy nutrition label; the account holder confirms it in the UI)');
  return bad;
}

// Returns the number of blocking questions on the editable app info: any answered on the approved
// declaration and empty now, plus either of the two November 2026 questions while unanswered.
async function ageRating({ quiet = false } = {}) {
  const infos = await getAll(`/v1/apps/${APP}/appInfos?limit=10`);
  const LOCKED = ['READY_FOR_DISTRIBUTION', 'READY_FOR_SALE', 'ACCEPTED', 'IN_REVIEW', 'WAITING_FOR_REVIEW', 'PENDING_RELEASE'];
  const rows = [];
  for (const info of infos) {
    const st = info.attributes.state ?? info.attributes.appStoreState;
    const r = await api('GET', `/v1/appInfos/${info.id}/ageRatingDeclaration`);
    const at = r.ok ? r.json?.data?.attributes ?? null : null;
    rows.push({ id: info.id, st, editable: !LOCKED.includes(st), decl: r.json?.data?.id, status: r.status, at });
  }
  const approved = rows.find((x) => !x.editable && x.at);
  const approvedNull = new Set(approved ? Object.keys(approved.at).filter((k) => approved.at[k] == null) : []);
  let regressed = 0;
  for (const x of rows) {
    if (!x.at) {
      console.log(`app info ${x.id} (${x.st}): no age-rating declaration readable (${x.status})`);
      if (x.editable) regressed++;
      continue;
    }
    const nulls = Object.keys(x.at).filter((k) => x.at[k] == null);
    const open = nulls.filter((k) => !AGE_EXEMPT.has(k));
    const carried = x.editable ? open.filter((k) => approvedNull.has(k)) : open;
    const newGap = x.editable ? open.filter((k) => !approvedNull.has(k)) : [];
    if (x.editable) regressed += newGap.length + carried.filter((k) => NEW_QUESTIONS.includes(k)).length;
    if (quiet && !open.length) continue;
    console.log(`app info ${x.id} (${x.st}${x.editable ? ', editable' : ', read-only'}): declaration ${x.decl}, ${Object.keys(x.at).length} fields`);
    if (!open.length) console.log('  COMPLETE: every question answered');
    else {
      console.log(`  INCOMPLETE: unanswered ${open.join(', ')}`);
      if (x.editable && carried.length) console.log(`    also unanswered on the approved declaration : ${carried.join(', ')}`);
      if (newGap.length) console.log(`    ANSWERED BEFORE AND EMPTY NOW: ${newGap.join(', ')}`);
    }
    const ex = nulls.filter((k) => AGE_EXEMPT.has(k));
    if (ex.length && !quiet) console.log(`  null and exempt: ${ex.join(', ')}`);
  }
  if (!rows.some((x) => x.editable)) console.log('no editable app info yet: one appears only once a version is in preparation (release skill, v1.0.30)');
  return regressed;
}

// The account holder's own answers, passed in as yes or no. Only these two fields are sent.
async function ageRatingSet() {
  const yn = (n) => { const v = opt(n); if (v !== 'yes' && v !== 'no') throw new Error(`give --${n} yes or no: the user's own answer`); return v === 'yes'; };
  const want = { sharedLocation: yn('shared-location'), datingAndRelationships: yn('dating') };
  // --on-previous: the app info is one per app, so it is editable while the PREVIOUS version's record is
  // in preparation too (used on 2026-12-24, when 1.0.87's record opened the window before 1.0.88 had one).
  const mine = (await record(VERSION)) ?? (args.includes('--on-previous') ? await record(PREVIOUS) : null);
  const infos = await getAll(`/v1/apps/${APP}/appInfos?limit=10`);
  const open = infos.filter((i) => i.attributes.state === 'PREPARE_FOR_SUBMISSION' || EDITABLE.has(i.attributes.appStoreState));
  let id = '<id of the editable declaration>';
  let before = null;
  if (mine && open.length === 1) {
    const d = await get(`/v1/appInfos/${open[0].id}/ageRatingDeclaration`);
    id = d.data.id;
    before = d.data.attributes;
    console.log(`declaration ${id}: sharedLocation=${before.sharedLocation}, datingAndRelationships=${before.datingAndRelationships}`);
  } else {
    const why = mine ? `${open.length} editable app infos, expected 1` : `no ${VERSION} record yet; the declaration is editable only while a version is in preparation`;
    if (EXECUTE) throw new Error(why);
    console.log(`  ${why}: --really would refuse. The request it would send:`);
  }
  await send('PATCH', `/v1/ageRatingDeclarations/${id}`, { data: { type: 'ageRatingDeclarations', id, attributes: want } });
  if (!EXECUTE) return;
  const after = (await get(`/v1/appInfos/${open[0].id}/ageRatingDeclaration`)).data.attributes;
  const moved = Object.keys(after).filter((k) => !(k in want) && JSON.stringify(after[k]) !== JSON.stringify(before[k]));
  const ok = Object.keys(want).every((k) => after[k] === want[k]) && !moved.length;
  console.log(`read back: ${ok ? 'MATCH' : 'DIFFER'} sharedLocation=${after.sharedLocation}, datingAndRelationships=${after.datingAndRelationships}${moved.length ? `; also changed: ${moved.join(', ')}` : ''}`);
  if (!ok) process.exitCode = 1;
}

async function submit() {
  if (EXECUTE && !args.includes('--device-checked')) {
    throw new Error("refusing: pass --device-checked only once the user's own iPhone check of build 1.0.88.1 is recorded (v1.0.31)");
  }
  const v = await record(VERSION);
  let versionId;
  if (!v) {
    if (EXECUTE) throw new Error(`no ${VERSION} record`);
    versionId = `<id of the ${VERSION} record>`;
    console.log(`${VERSION} record: none yet (the dry run skips the precondition reads and uses placeholders)`);
  } else {
    versionId = v.id;
    console.log(`${VERSION} record ${v.id} ${v.attributes.appStoreState}`);
    if (!EDITABLE.has(v.attributes.appStoreState)) throw new Error(`${VERSION} is ${v.attributes.appStoreState}; nothing to submit`);
    console.log('preconditions:');
    const bad = await readback({ quietPass: true });
    const age = await ageRating({ quiet: true });
    if (age) console.log(`  age rating: ${age} question(s) to answer first (refuse)`);
    else console.log('  age rating: complete, both new questions included');
    const l = await enLoc(v.id);
    const shots = spawnSync(process.execPath, [`${ASC_DIR}/asc-screens.mjs`, 'readback', '--loc', l.id], { cwd: ASC_DIR, encoding: 'utf8', env: process.env });
    const last = (shots.stdout ?? '').trim().split('\n').pop();
    console.log(`  screenshots (asc-screens.mjs readback): exit ${shots.status}, "${last}"`);
    if (bad || age || shots.status !== 0) {
      if (EXECUTE) throw new Error('a precondition failed; refusing to submit');
      console.log('  a precondition failed: --really would refuse here');
    }
  }
  const open = await get(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW,WAITING_FOR_REVIEW,IN_REVIEW,UNRESOLVED_ISSUES&include=items&limit=10`);
  const inReview = open.data.filter((r) => r.attributes.state !== 'READY_FOR_REVIEW');
  if (inReview.length) throw new Error(`a review submission is already open: ${inReview.map((r) => `${r.id} ${r.attributes.state}`).join(', ')}`);
  let rsId;
  const draft = open.data.find((r) => r.attributes.state === 'READY_FOR_REVIEW');
  if (draft) {
    rsId = draft.id;
    console.log(`reusing the unsubmitted draft review submission ${rsId}`);
  } else {
    const r = await send('POST', '/v1/reviewSubmissions', {
      data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } },
    });
    rsId = r.json.data.id;
  }
  let hasItem = false;
  if (draft) {
    const items = await get(`/v1/reviewSubmissions/${rsId}/items?include=appStoreVersion&limit=20`);
    hasItem = items.data.some((it) => it.relationships?.appStoreVersion?.data?.id === versionId);
  }
  if (hasItem) console.log(`  the ${VERSION} version is already an item of ${rsId}`);
  else {
    await send('POST', '/v1/reviewSubmissionItems', {
      data: {
        type: 'reviewSubmissionItems',
        relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: rsId } }, appStoreVersion: { data: { type: 'appStoreVersions', id: versionId } } },
      },
    });
  }
  await send('PATCH', `/v1/reviewSubmissions/${rsId}`, { data: { type: 'reviewSubmissions', id: rsId, attributes: { submitted: true } } });
  if (!EXECUTE) return;
  const rs = (await get(`/v1/reviewSubmissions/${rsId}?fields[reviewSubmissions]=state,submittedDate`)).data;
  const after = await record(VERSION);
  console.log(`review submission ${rsId}: ${rs.attributes.state} submitted ${rs.attributes.submittedDate}; ${VERSION} appStoreState=${after.attributes.appStoreState}`);
}

// ---------- main ----------
log(`asc-1088 ${step ?? '(no step)'}${WRITING.has(step) ? (EXECUTE ? '  --really: requests will be sent' : '  (dry run: nothing but GET is sent)') : '  (read-only)'}`);
switch (step) {
  case 'status': await status(); break;
  case 'loc': await loc(); break;
  case 'create-record': await createRecord(); break;
  case 'withdraw-previous': await withdrawPrevious(); break;
  case 'reversion': await reversion(); break;
  case 'whats-new': await whatsNew(); break;
  case 'readback': process.exitCode = (await readback()) ? 1 : 0; break;
  case 'age-rating-check': process.exitCode = (await ageRating()) ? 1 : 0; break;
  case 'age-rating-set': await ageRatingSet(); break;
  case 'submit': await submit(); break;
  default: throw new Error('step: status | loc | create-record | withdraw-previous | reversion | whats-new | readback | age-rating-check | age-rating-set | submit');
}
