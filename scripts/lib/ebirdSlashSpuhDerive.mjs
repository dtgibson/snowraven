// The pure core of the slash-and-spuh record, `frontend/src/assets/ebird-slash-spuh.json`
// (spuh-and-slash-reports, schema.md sections 1 and 2). No `process`, no `fs`,
// no network, no app imports: `scripts/build-ebird-taxonomy.mjs` derives the
// record from the SAME single eBird response it already fetches, in BOTH of its
// write modes and only behind its revision check, and
// `frontend/src/lib/taxonomySlashSpuhGenerator.test.ts` drives this module over
// small in-memory fixtures. The CI guard (`taxonomySlashSpuhAsset.test.ts`) does
// NOT import this module: it re-derives the record's facts independently, from
// the snapshot's common names, the app's own functions and, on this Mac, the
// Cornell file (schema 3.2).
//
// WHAT THE RECORD HOLDS (schema 1.1). One line of JSON:
//
//   { v: 1, version, generated, slashes: [[name, member, ...], ...], spuhs: [name, ...], neither: [name, ...] }
//
//   slashes  every name in eBird's `slash` category, exactly as published, each
//            followed by its member species' common names in the slash's own order
//   spuhs    every name in eBird's `spuh` category, exactly as published
//   neither  every published name of any OTHER category that eBird does not
//            count and whose merged-view name the app's guarded fallback would
//            otherwise class as a slash or a spuh (derived, never typed in)
//
// Rows are in code-unit order of the name, so a regeneration diff reads cleanly.
//
// MEMBERS come from the slash's SCIENTIFIC name, never its common name (schema
// 2.2): split at "/", a two-word part is `Genus epithet`, a one-word part is an
// epithet inheriting the previous part's genus, and each binomial must equal the
// sciName of exactly one species. The five slashes that do not resolve that way
// carry a stated treatment in `SLASH_TREATMENTS`, a table keyed by species code
// whose rows each say why; a row applies only to the taxon it names, and a row
// that names no slash, or a slash that resolves without it, stops the run.
//
// COUNTABILITY is eBird's own verdict read from the snapshot this run derives:
// a published name counts when its code is a species or has a `reportAs`
// parent. That is the rule `build-countability.mjs` ships as the naming
// convention plus its corrections, and `countableForms.test.ts` holds the pair
// equal to it name by name, so reading it here from the same snapshot is reading
// the derived countability without a third input.
//
// TWO NAME TESTS ARE DUPLICATED from app code, because a build script cannot
// import app TypeScript: the trailing-parenthetical strip (`normalizeSpeciesName`
// in `frontend/src/lib/speciesUtils.ts`) and the classifier's fallback shape
// (`classifyRecordedName`'s step 4 in `frontend/src/lib/taxonomySlashSpuh.ts`).
// The asset test locks both to the app's functions over every published name,
// as `countableForms.test.ts` locks `build-countability.mjs`.
//
// FAIL CLOSED (schema 2.3). Every check returns violation messages; one message
// stops the whole run with nothing written.

import { gzipSync } from 'node:zlib'

/** Record shape version. Any other value is a load failure in the app. */
export const SLASH_SPUH_ASSET_VERSION = 1

/** Most members one slash may name (most today: 5). */
export const SLASH_MEMBERS_MAX = 8

/** Most slashes one species may be a member of (most today: 7). The figure's
 *  breakdown has at most this many lines, a bound the record sets. */
export const SLASHES_PER_SPECIES_MAX = 16

/** Longest record name, in UTF-16 code units (longest today: 60). Half the
 *  app's runtime guard, RECORDED_NAME_MAX = 256. */
export const RECORD_NAME_MAX = 128

/** Byte budgets on the exact JSON text (schema 1.4: measured 95,334 raw and
 *  21,906 gzipped at level 9). */
export const SLASH_SPUH_RAW_MAX_BYTES = 131_072
export const SLASH_SPUH_GZIP_MAX_BYTES = 32_768

/** Plausibility floors and the `neither` ceiling (S14): 1,066 slashes, 727
 *  spuhs and 3 `neither` names today. */
export const MIN_SLASHES = 900
export const MIN_SPUHS = 600
export const NEITHER_MAX = 16
export const SLASH_SPUH_FLOORS = Object.freeze({ slashes: MIN_SLASHES, spuhs: MIN_SPUHS, neither: NEITHER_MAX })

/**
 * The stated treatments (FR-09, schema 2.2), keyed by species code. A row is
 * applied only to the taxon it names.
 *
 *   strip-qualifier   the scientific name ends in a parenthetical qualifier;
 *                     drop it, then resolve
 *   spuh-part         one part is exactly `Genus sp.`; it contributes no member
 *                     (FR-07), and the slash keeps the one species it names
 *   group-to-species  a part of three or more words is a subspecies group; its
 *                     member is the species named by its first two words. No
 *                     row uses it today; it is held by synthetic rows in the
 *                     generator suite for the day eBird publishes such a slash,
 *                     which until a row names it stops the run.
 */
export const SLASH_TREATMENTS = Object.freeze({
  leastp1: Object.freeze({
    treatment: 'strip-qualifier',
    why: "Leach's/Townsend's Storm-Petrel (dark-rumped): the scientific name ends in the rump-color qualifier, which names no species.",
  }),
  y00938: Object.freeze({
    treatment: 'strip-qualifier',
    why: "Leach's/Townsend's Storm-Petrel (white-rumped): the scientific name ends in the rump-color qualifier, which names no species.",
  }),
  y01299: Object.freeze({
    treatment: 'spuh-part',
    why: 'Blue Petrel/prion sp.: one side is the genus Pachyptila as a spuh, so only Blue Petrel is a named species.',
  }),
  y00679: Object.freeze({
    treatment: 'spuh-part',
    why: 'Campephilus sp./Lineated Woodpecker: one side is the genus Campephilus as a spuh, so only Lineated Woodpecker is a named species.',
  }),
  y00675: Object.freeze({
    treatment: 'spuh-part',
    why: 'Greater Short-toed Lark/Alaudala sp.: one side is the genus Alaudala as a spuh, so only Greater Short-toed Lark is a named species.',
  }),
})

// ── The two duplicated name tests (locked to app code by the asset test) ──────

/** `normalizeSpeciesName`'s strip, byte-identical to `stripTrailingParenthetical`
 *  in `frontend/src/lib/speciesUtils.ts` (and in `build-countability.mjs`). */
export function mergedViewName(name) {
  const trimmed = name.trim()
  if (!trimmed.endsWith(')')) return trimmed
  const closeIdx = trimmed.length - 1
  const prevClose = trimmed.lastIndexOf(')', closeIdx - 1)
  const openIdx = trimmed.indexOf('(', prevClose + 1)
  if (openIdx === -1) return trimmed
  return trimmed.slice(0, openIdx).trim()
}

/** The guarded fallback shape on a merged-view name: " x " is neither (a
 *  hybrid), then " sp." is a spuh, then "/" is a slash, else neither. Spuh
 *  first, measured against eBird's categories (schema 4.1). */
export function fallbackShape(merged) {
  if (merged.includes(' x ')) return null
  if (merged.includes(' sp.')) return 'spuh'
  if (merged.includes('/')) return 'slash'
  return null
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/** A C0 or C1 control character, or DEL (S12). */
function hasControlChar(s) {
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i)
    if (c < 0x20 || (c >= 0x7f && c <= 0x9f)) return true
  }
  return false
}

const words = (s) => s.trim().split(/\s+/).filter((w) => w !== '')

/** eBird's countability verdict over the snapshot maps (see the header):
 *  a predicate over species codes. Exported for the lock row in
 *  `taxonomySlashSpuhGenerator.test.ts`, which holds it equal to the app's
 *  `isNonCountableForm` over every published name. */
export function countsBySnapshot(snapshot) {
  const speciesCodes = new Set(Object.values(snapshot.byCom))
  return (code) => speciesCodes.has(code) || Object.hasOwn(snapshot.reportAs, code)
}

/** The category's taxa, keyed by code, in response order. */
function taxaOf(taxonomy, category) {
  return taxonomy.filter((t) => t && t.category === category && typeof t.speciesCode === 'string' && t.speciesCode !== '')
}

/** sciName -> species taxa carrying it (an array, so a duplicate is visible). */
function speciesBySci(taxonomy) {
  const out = new Map()
  for (const t of taxaOf(taxonomy, 'species')) {
    const sci = typeof t.sciName === 'string' ? t.sciName.trim() : ''
    if (!sci) continue
    const list = out.get(sci)
    if (list) list.push(t)
    else out.set(sci, [t])
  }
  return out
}

/**
 * Resolve one slash's members from its scientific name.
 * Returns `{ members: string[], problems: string[] }`; a problem is an S1, S3,
 * S4 or S5 violation for this taxon.
 */
function resolveSlash(taxon, bySci, row) {
  const treatment = row ? row.treatment : null
  const label = `${taxon.speciesCode} ${JSON.stringify(taxon.comName ?? '')}`
  const problems = []
  let sci = typeof taxon.sciName === 'string' ? taxon.sciName.trim() : ''
  if (treatment === 'strip-qualifier') {
    const stripped = mergedViewName(sci)
    if (stripped === sci) problems.push(`S2: treatment row ${taxon.speciesCode} (strip-qualifier) names a slash whose scientific name carries no qualifier`)
    sci = stripped
  }
  const parts = sci.split('/').map((p) => p.trim())
  const members = []
  let genus = null
  let spuhParts = 0
  let unresolved = 0
  for (const part of parts) {
    const w = words(part)
    let binomial = null
    if (w.length === 2 && w[1] === 'sp.') {
      if (treatment === 'spuh-part') {
        spuhParts += 1
        genus = w[0]
        continue
      }
      unresolved += 1
      problems.push(`S1: ${label}: part ${JSON.stringify(part)} is a genus spuh and no spuh-part treatment row covers the taxon`)
      continue
    }
    if (w.length === 2) {
      genus = w[0]
      binomial = `${w[0]} ${w[1]}`
    } else if (w.length === 1) {
      if (genus === null) {
        unresolved += 1
        problems.push(`S1: ${label}: part ${JSON.stringify(part)} is a bare epithet with no genus before it`)
        continue
      }
      binomial = `${genus} ${w[0]}`
    } else if (w.length >= 3 && treatment === 'group-to-species') {
      genus = w[0]
      binomial = `${w[0]} ${w[1]}`
    } else {
      unresolved += 1
      problems.push(`S1: ${label}: part ${JSON.stringify(part)} does not resolve to a species (${w.length} words) and no treatment row covers the taxon`)
      continue
    }
    const hits = bySci.get(binomial) ?? []
    if (hits.length !== 1) {
      unresolved += 1
      problems.push(`S1: ${label}: ${JSON.stringify(binomial)} matches ${hits.length} species, not exactly one`)
      continue
    }
    const member = hits[0].comName ?? ''
    if (members.includes(member)) problems.push(`S5: ${label}: member ${JSON.stringify(member)} repeats`)
    else members.push(member)
  }
  if (treatment === 'spuh-part' && spuhParts !== 1) {
    problems.push(`S3: ${label}: a spuh-part slash must hold exactly one part of the form "Genus sp." (it holds ${spuhParts})`)
  }
  if (unresolved === 0) {
    const min = treatment === 'spuh-part' ? 1 : 2
    if (members.length < min || members.length > SLASH_MEMBERS_MAX) {
      problems.push(`S4: ${label}: ${members.length} members, outside ${min} to ${SLASH_MEMBERS_MAX}`)
    }
  }
  return { members, problems }
}

/** Whether a slash resolves with no treatment at all (for the stale-row check). */
function resolvesBare(taxon, bySci) {
  return resolveSlash(taxon, bySci, null).problems.length === 0
}

// ── Live checks, derivation, record checks ───────────────────────────────────

/**
 * Violations visible only in the live response: S1 to S5 (member resolution
 * and the treatment table), S7 (a slash or spuh name that differs from the
 * snapshot's name for its code) and S11 (a slash or spuh name eBird counts).
 */
export function liveSlashSpuhViolations(taxonomy, snapshot, options = {}) {
  const treatments = options.treatments ?? SLASH_TREATMENTS
  const out = []
  const slashes = taxaOf(taxonomy, 'slash')
  const spuhs = taxaOf(taxonomy, 'spuh')
  const slashCodes = new Map(slashes.map((t) => [t.speciesCode, t]))
  const bySci = speciesBySci(taxonomy)
  const counts = countsBySnapshot(snapshot)

  for (const code of Object.keys(treatments)) {
    const taxon = slashCodes.get(code)
    if (!taxon) {
      out.push(`S2: treatment row ${code} names no slash in the response (a stale table)`)
      continue
    }
    if (resolvesBare(taxon, bySci)) {
      out.push(`S2: treatment row ${code} names ${JSON.stringify(taxon.comName ?? '')}, which resolves without it (a stale table)`)
    }
  }
  for (const taxon of slashes) {
    const row = Object.hasOwn(treatments, taxon.speciesCode) ? treatments[taxon.speciesCode] : null
    out.push(...resolveSlash(taxon, bySci, row).problems)
  }
  for (const taxon of [...slashes, ...spuhs]) {
    const name = taxon.comName ?? ''
    const kept = Object.hasOwn(snapshot.byCode, taxon.speciesCode) ? snapshot.byCode[taxon.speciesCode] : undefined
    if (kept !== name) {
      out.push(`S7: ${taxon.speciesCode} is ${JSON.stringify(name)} in the response and ${JSON.stringify(kept ?? null)} in the snapshot`)
    }
    if (counts(taxon.speciesCode)) out.push(`S11: ${JSON.stringify(name)} (${taxon.category}) is a name eBird counts, so FR-03 would hide it`)
  }
  return out
}

/**
 * The record (schema 1.1). Assumes `liveSlashSpuhViolations` returned nothing;
 * a part that does not resolve is simply left out here.
 */
export function deriveSlashSpuh(taxonomy, snapshot, options) {
  const treatments = options.treatments ?? SLASH_TREATMENTS
  const bySci = speciesBySci(taxonomy)
  const counts = countsBySnapshot(snapshot)
  const slashes = taxaOf(taxonomy, 'slash').map((taxon) => {
    const row = Object.hasOwn(treatments, taxon.speciesCode) ? treatments[taxon.speciesCode] : null
    return [taxon.comName ?? '', ...resolveSlash(taxon, bySci, row).members]
  })
  const spuhs = taxaOf(taxonomy, 'spuh').map((t) => t.comName ?? '')
  const neither = []
  for (const t of taxonomy) {
    if (!t || typeof t.speciesCode !== 'string' || t.speciesCode === '') continue
    if (t.category === 'slash' || t.category === 'spuh') continue
    if (counts(t.speciesCode)) continue
    const name = t.comName ?? ''
    if (fallbackShape(mergedViewName(name)) !== null) neither.push(name)
  }
  slashes.sort((a, b) => byCodeUnit(a[0], b[0]))
  spuhs.sort(byCodeUnit)
  neither.sort(byCodeUnit)
  return { v: SLASH_SPUH_ASSET_VERSION, version: options.version, generated: options.generated, slashes, spuhs, neither }
}

/**
 * Checks over the record alone plus the snapshot: S4 (member-count bounds),
 * S5, S6, S8, S9, S10, S12, S13, S14 and S15. Run on the exact JSON text when
 * `options.json` is given.
 */
export function checkSlashSpuh(asset, snapshot, options = {}) {
  const floors = options.floors ?? SLASH_SPUH_FLOORS
  const out = []
  if (typeof asset !== 'object' || asset === null) return ['the record is not an object']
  if (asset.v !== SLASH_SPUH_ASSET_VERSION) out.push(`v is ${JSON.stringify(asset.v)}, not ${SLASH_SPUH_ASSET_VERSION}`)
  if (asset.version !== snapshot.version) out.push(`version ${JSON.stringify(asset.version)} differs from the snapshot's ${JSON.stringify(snapshot.version)}`)
  if (!Array.isArray(asset.slashes) || !Array.isArray(asset.spuhs) || !Array.isArray(asset.neither)) {
    out.push('slashes, spuhs and neither must all be arrays')
    return out
  }
  const counts = countsBySnapshot(snapshot)
  const codeByName = new Map()
  for (const [code, name] of Object.entries(snapshot.byCode)) codeByName.set(name, code)

  const checkName = (name, where) => {
    if (typeof name !== 'string' || name === '') { out.push(`S12: ${where}: an empty or non-text name`); return false }
    if (name.length > RECORD_NAME_MAX) out.push(`S12: ${where}: ${JSON.stringify(name)} is ${name.length} code units, over ${RECORD_NAME_MAX}`)
    if (hasControlChar(name)) out.push(`S12: ${where}: ${JSON.stringify(name)} holds a control character`)
    return true
  }

  const seen = new Set()
  const perSpecies = new Map()
  const folds = new Map() // merged-view name -> { kinds: Set, memberSets: Set }
  const noteFold = (name, kind, members) => {
    const m = mergedViewName(name)
    let g = folds.get(m)
    if (!g) { g = { kinds: new Set(), memberSets: new Set(), names: [] }; folds.set(m, g) }
    g.kinds.add(kind)
    g.names.push(name)
    if (kind === 'slash') g.memberSets.add([...members].sort(byCodeUnit).join('\u0000'))
  }
  const noteRow = (name, kind) => {
    if (seen.has(name)) out.push(`S8: ${JSON.stringify(name)} appears twice in the record`)
    seen.add(name)
    if (kind === 'neither') return
    const m = mergedViewName(name)
    if (m.includes(' x ')) out.push(`S10: ${JSON.stringify(name)} (${kind}) has a merged-view name holding " x "`)
    else if (fallbackShape(m) === null) out.push(`S10: ${JSON.stringify(name)} (${kind}) has a merged-view name holding neither "/" nor " sp.", so the record and the app's fallback could not agree on the snapshot's names`)
    const code = codeByName.get(name)
    if (code !== undefined && counts(code)) out.push(`S11: ${JSON.stringify(name)} (${kind}) is a name eBird counts`)
  }

  for (const row of asset.slashes) {
    if (!Array.isArray(row) || row.length < 1) { out.push('S4: a slash row that is not a name with members'); continue }
    const [name, ...members] = row
    if (!checkName(name, 'slash')) continue
    noteRow(name, 'slash')
    if (members.length < 1 || members.length > SLASH_MEMBERS_MAX) {
      out.push(`S4: ${JSON.stringify(name)} has ${members.length} members, outside 1 to ${SLASH_MEMBERS_MAX}`)
    }
    const local = new Set()
    for (const member of members) {
      if (!checkName(member, `member of ${JSON.stringify(name)}`)) continue
      if (local.has(member)) out.push(`S5: ${JSON.stringify(name)} repeats member ${JSON.stringify(member)}`)
      local.add(member)
      const code = Object.hasOwn(snapshot.byCom, member.toLowerCase()) ? snapshot.byCom[member.toLowerCase()] : undefined
      if (code === undefined || snapshot.byCode[code] !== member) out.push(`S6: ${JSON.stringify(member)} (in ${JSON.stringify(name)}) is not a species name of the snapshot`)
      if (member.trimEnd().endsWith(')')) out.push(`S6: ${JSON.stringify(member)} (in ${JSON.stringify(name)}) ends in a parenthetical`)
    }
    for (const member of local) perSpecies.set(member, (perSpecies.get(member) ?? 0) + 1)
    noteFold(name, 'slash', members)
  }
  for (const name of asset.spuhs) {
    if (!checkName(name, 'spuh')) continue
    noteRow(name, 'spuh')
    noteFold(name, 'spuh', [])
  }
  for (const name of asset.neither) {
    if (!checkName(name, 'neither')) continue
    noteRow(name, 'neither')
  }
  for (const [m, g] of folds) {
    if (g.kinds.size > 1) out.push(`S9: merged-view name ${JSON.stringify(m)} holds both kinds (${g.names.map((n) => JSON.stringify(n)).join(', ')})`)
    if (g.memberSets.size > 1) out.push(`S9: merged-view name ${JSON.stringify(m)} holds slashes with different member sets`)
  }
  for (const [member, n] of perSpecies) {
    if (n > SLASHES_PER_SPECIES_MAX) out.push(`S13: ${JSON.stringify(member)} is a member of ${n} slashes, over ${SLASHES_PER_SPECIES_MAX}`)
  }
  if (asset.slashes.length < floors.slashes) out.push(`S14: ${asset.slashes.length} slashes, under the floor of ${floors.slashes} (a truncated response?)`)
  if (asset.spuhs.length < floors.spuhs) out.push(`S14: ${asset.spuhs.length} spuhs, under the floor of ${floors.spuhs} (a truncated response?)`)
  if (asset.neither.length > floors.neither) out.push(`S14: ${asset.neither.length} neither names, over the ceiling of ${floors.neither}`)
  if (typeof options.json === 'string') out.push(...slashSpuhSizeViolations(options.json))
  return out
}

/** S15 on the exact JSON text: raw bytes and gzip at level 9. */
export function slashSpuhSizeViolations(json) {
  const out = []
  const buf = Buffer.from(json, 'utf8')
  const gz = gzipSync(buf, { level: 9 }).length
  if (buf.length > SLASH_SPUH_RAW_MAX_BYTES) out.push(`S15: ${buf.length} bytes raw, over the ${SLASH_SPUH_RAW_MAX_BYTES}-byte budget`)
  if (gz > SLASH_SPUH_GZIP_MAX_BYTES) out.push(`S15: ${gz} bytes gzipped, over the ${SLASH_SPUH_GZIP_MAX_BYTES}-byte budget`)
  return out
}

/**
 * Plan the record from one live response and the bundle this run derives
 * (called by `planTaxonomyRun`, in both write modes, behind the revision
 * check). Returns `{ violations }` (non-empty: stop, write nothing) or
 * `{ violations: [], asset, json }`.
 */
export function planSlashSpuh(taxonomy, snapshot, options = {}) {
  const live = liveSlashSpuhViolations(taxonomy, snapshot, options)
  if (live.length > 0) return { violations: live }
  const asset = deriveSlashSpuh(taxonomy, snapshot, {
    version: snapshot.version, generated: snapshot.generated, treatments: options.treatments,
  })
  const json = JSON.stringify(asset)
  const violations = checkSlashSpuh(asset, snapshot, { ...options, json })
  if (violations.length > 0) return { violations }
  return { violations: [], asset, json }
}
