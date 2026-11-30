// All-white pigeon reports (all-white-pigeon-stat, schema sections 2 to 5 and
// 4.8): how many of the birder's Rock Pigeon reports carry a species comment
// describing an all-white bird, and where in each comment the phrase lies.
//
// Pure: no React, no I/O, no clock, no network import. It imports the type of a
// parsed report and the two bounded readers Life Lists orders by, and nothing
// from the exotic-provenance modules (NFR-08; entryChunk.test.ts holds both
// directions).
//
// THIS MODULE HOLDS A DECLARED SCAN OVER USER-FILE TEXT (schema section 6,
// reads W1 to W5; `.claude/rules/security.md` gates `lib/allWhitePigeon*.ts`).
// Every read is one forward hand loop over `charCodeAt`, with its bound enforced
// inside the function before the loop runs:
//   W1 the species key over `scientificName`: at most PIGEON_SCI_SCAN_CHARS.
//   W2 the rule over `speciesComments`: at most ALL_WHITE_COMMENT_SCAN_CHARS,
//      one Map.get per word on a key of at most MAX_LIST_WORD characters.
//   W3 the pass over a scope: each row once, W1 per row, W2 at most once per
//      parsed entry (the verdict memo). The row count is the PARSE's bound (the
//      upload cap in lib/uploadGuard.ts), not this module's: clamping rows would
//      make the figure wrong.
//   W4 the order: dayKey (10 units) and minuteOf12h (8 units) once per counted
//      report, then one sort whose comparator reads two numbers and, on a tie,
//      two submission ids by plain code-unit comparison.
//   W5 the mark's ranges: W2's pass continued past the first survivor, still
//      clamped, and stopped at ALL_WHITE_MARK_RANGES_MAX ranges.
// No regex, no native search (indexOf, includes, split and kin), no slice, and
// no case mapping of comment text anywhere in this file: letters fold by ASCII
// arithmetic only (`c | 0x20`), because toLowerCase maps the Kelvin sign
// (U+212A) to `k` and FR-04 says only A to Z are letters. Every non-ASCII code
// point the rule names is written as a number, so this file holds no character
// above 0x7F (a source row in allWhitePigeon.test.ts asserts it).

import type { ObservationEntry } from '../types'
import { dayKey, minuteOf12h } from './lifeLists'

/** The clamp N of FR-10: code units of a comment the rule reads (D-27, D-32). */
export const ALL_WHITE_COMMENT_SCAN_CHARS = 4096
/** W1's bound, the BINOMIAL_SCAN_CHARS precedent in lib/lifeLists.ts. */
export const PIGEON_SCI_SCAN_CHARS = 96
/** The most marked phrases drawn in one comment (schema 4.8). */
export const ALL_WHITE_MARK_RANGES_MAX = 16

export interface AllWhiteScan {
  readonly matched: boolean
  /** Code units the pass consumed before it stopped; never above the clamp. */
  readonly read: number
}

/** `[start, end)` in UTF-16 code units of the comment as stored, inside the clamp. */
export type AllWhiteRange = readonly [start: number, end: number]

// -- Character classes (schema 4.1), by code unit, compared as numbers --------

function isLetter(c: number): boolean {
  return (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a)
}
function isApostrophe(c: number): boolean {
  return c === 0x27 || c === 0x2019
}
function isWhitespace(c: number): boolean {
  return c === 0x20 || c === 0x09 || c === 0x0d || c === 0x0a || c === 0xa0
}
function isHyphen(c: number): boolean {
  return c === 0x2d || c === 0x2010 || c === 0x2011 || c === 0x2013
}
function isSymbol(c: number): boolean {
  return c === 0x26 || c === 0x2f || c === 0x2b
}

// -- Word classes (schema 4.3) -------------------------------------------------

const STRENGTH = 1
const WHITE = 2
const ALBINO = 3
const BIRD = 4
const PART = 5
const DEGREE = 6
const NEG = 7
const CBEFORE = 8

// The lists are FR-05 to FR-08's. Each is an array literal (no `split`), and the
// table is a Map, so a comment word such as `constructor` or `__proto__` is an
// ordinary miss: an object literal would answer an inherited member, which has
// no class bits and so changes no answer today, which is exactly why the source
// row in the suite, not a behavior row, is what pins the Map.
const WORD_LISTS: ReadonlyArray<readonly [number, readonly string[]]> = [
  [STRENGTH, ['all', 'totally', 'completely', 'entirely', 'pure', 'fully', 'wholly', 'solid']],
  [WHITE, ['white']],
  [ALBINO, ['albino', 'albinos']],
  [BIRD, ['pigeon', 'pigeons', 'dove', 'doves']],
  [PART, [
    'wing', 'wings', 'wingtip', 'wingtips', 'tail', 'head', 'neck', 'face', 'crown', 'nape', 'throat',
    'breast', 'chest', 'belly', 'back', 'rump', 'body', 'underparts', 'upperparts', 'underside',
    'primaries', 'secondaries', 'feather', 'feathers', 'flight', 'patch', 'patches', 'spot', 'spots',
    'bar', 'bars', 'band', 'bands', 'stripe', 'stripes', 'streak', 'streaks', 'collar', 'cap', 'bib',
    'tip', 'tips', 'marking', 'markings',
  ]],
  [DEGREE, ['mostly', 'nearly', 'almost', 'partly', 'partially', 'partial', 'mainly', 'largely', 'predominantly']],
  [NEG, ['not', 'no', 'non', 'never']],
  [CBEFORE, ['and', 'off', 'half', 'part']],
]

const WORD_CLASS: ReadonlyMap<string, number> = (() => {
  const m = new Map<string, number>()
  for (const [cls, words] of WORD_LISTS) for (const w of words) m.set(w, cls)
  return m
})()

/** The longest listed word, computed from the table (13 today). A longer word is never looked up. */
const MAX_LIST_WORD = (() => {
  let n = 0
  for (const [, words] of WORD_LISTS) for (const w of words) if (w.length > n) n = w.length
  return n
})()

/** The lists, for the suite to compare as sets (never restated as counts). */
export function __allWhiteWordListsForTests(): ReadonlyArray<readonly [string, readonly string[]]> {
  const names: Record<number, string> = {
    [STRENGTH]: 'strength', [WHITE]: 'white', [ALBINO]: 'albino', [BIRD]: 'bird',
    [PART]: 'part', [DEGREE]: 'degree', [NEG]: 'neg', [CBEFORE]: 'cbefore',
  }
  return WORD_LISTS.map(([cls, words]) => [names[cls], words] as const)
}

// -- W1: the species key (schema 2.2) ----------------------------------------

/** Match the lowercase ASCII `word` at `i`, folding each code unit with `| 0x20`. */
function matchFolded(s: string, i: number, limit: number, word: string): boolean {
  if (i + word.length > limit) return false
  for (let k = 0; k < word.length; k++) {
    // `(c | 0x20) === t` with `t` a lowercase ASCII letter holds for exactly two
    // code units, `t` and its capital, so no separate letter test is needed.
    if ((s.charCodeAt(i + k) | 0x20) !== word.charCodeAt(k)) return false
  }
  return true
}

/**
 * FR-01: a pigeon report's Scientific Name, read as whitespace-separated TOKENS
 * (never FR-04's letter-run words, which would pass `Columba livia/rupestris`):
 * first `columba`, second `livia`, both ASCII case-blind, and a third token, if
 * any, that is not exactly `x` (a hybrid). At most PIGEON_SCI_SCAN_CHARS code
 * units are read; a name of another species fails within its first few.
 */
export function isPigeonScientificName(scientificName: unknown): boolean {
  if (typeof scientificName !== 'string') return false
  const s = scientificName
  const limit = Math.min(s.length, PIGEON_SCI_SCAN_CHARS)
  let i = 0
  while (i < limit && isWhitespace(s.charCodeAt(i))) i++
  if (!matchFolded(s, i, limit, 'columba')) return false
  i += 7
  if (i >= limit || !isWhitespace(s.charCodeAt(i))) return false
  while (i < limit && isWhitespace(s.charCodeAt(i))) i++
  if (!matchFolded(s, i, limit, 'livia')) return false
  i += 5
  if (i >= limit) return true
  if (!isWhitespace(s.charCodeAt(i))) return false          // `liviana`, `livia/rupestris`
  while (i < limit && isWhitespace(s.charCodeAt(i))) i++
  if (i >= limit) return true
  const x = s.charCodeAt(i)
  if ((x | 0x20) === 0x78 && (i + 1 >= limit || isWhitespace(s.charCodeAt(i + 1)))) return false
  return true
}

// -- W2 and W5: the rule (schema 4.4, 4.5, 4.8) --------------------------------

const PENDING_NONE = 0
const PENDING_A = 1
const PENDING_C = 2

/** Comment passes run so far (the count's and the mark's); tests difference it. */
let scanCount = 0
export function __allWhiteScanCountForTests(): number {
  return scanCount
}

/**
 * The one pass. With `ranges` null it returns at the first surviving candidate
 * (the count); with an array it records each survivor's range and carries on to
 * the clamp or to ALL_WHITE_MARK_RANGES_MAX (the mark). One implementation with a
 * collect flag, so `allWhitePhraseRanges(c).length > 0` exactly when
 * `describesAllWhiteBird(c)`.
 */
function runScan(s: string, ranges: Array<readonly [number, number]> | null): AllWhiteScan {
  scanCount++
  const limit = Math.min(s.length, ALL_WHITE_COMMENT_SCAN_CHARS)
  // The last three completed words: classes c1 (most recent), c2, c3; j2 is
  // "w2 joined to w1", j3 "w3 joined to w2"; start1 is where w1 began.
  let c1 = 0, c2 = 0, c3 = 0
  let j2 = false, j3 = false
  let start1 = 0
  let hasWord = false
  // The gap since the last completed word.
  let gapLen = 0
  let gapOther = false   // a unit that is neither whitespace nor a hyphen
  let prevNonWs = 0
  let pending = PENDING_NONE
  let pendingStart = 0
  let pendingEnd = 0
  let found = false

  /** Record a surviving candidate; true when the pass should stop. */
  const hit = (start: number, end: number): boolean => {
    found = true
    if (ranges === null) return true
    ranges.push([start, end])
    return ranges.length >= ALL_WHITE_MARK_RANGES_MAX
  }

  let i = 0
  while (i < limit) {
    const c = s.charCodeAt(i)
    if (!isLetter(c)) {
      // A gap unit. Anything but whitespace settles a strengthened `white`
      // (nothing spaced can follow it now, so no part word can drop it) and
      // ends a bare `white`'s wait for a spaced bird word.
      gapLen++
      if (!isWhitespace(c)) {
        prevNonWs = c
        if (!isHyphen(c)) gapOther = true
        if (pending === PENDING_A) {
          pending = PENDING_NONE
          if (hit(pendingStart, pendingEnd)) return { matched: true, read: i + 1 }
        } else {
          pending = PENDING_NONE
        }
      }
      i++
      continue
    }

    // A word: a LETTER, then letters, or an apostrophe whose next unit (inside
    // the clamp) is a letter.
    const symbolBefore = isSymbol(prevNonWs)
    const wordStart = i
    let hasApostrophe = false
    i++
    while (i < limit) {
      const d = s.charCodeAt(i)
      if (isLetter(d)) { i++; continue }
      if (isApostrophe(d) && i + 1 < limit && isLetter(s.charCodeAt(i + 1))) { hasApostrophe = true; i++; continue }
      break
    }
    const wordEnd = i
    const len = wordEnd - wordStart

    // Classify without slicing: fold the code units into a key of at most
    // MAX_LIST_WORD characters. A word holding an apostrophe is never looked
    // up; it is NEG when it ends in n't (either apostrophe).
    let cls = 0
    if (hasApostrophe) {
      if (len >= 3
        && (s.charCodeAt(wordEnd - 3) | 0x20) === 0x6e
        && isApostrophe(s.charCodeAt(wordEnd - 2))
        && (s.charCodeAt(wordEnd - 1) | 0x20) === 0x74) cls = NEG
    } else if (len <= MAX_LIST_WORD) {
      let key = ''
      for (let k = wordStart; k < wordEnd; k++) key += String.fromCharCode(s.charCodeAt(k) | 0x20)
      cls = WORD_CLASS.get(key) ?? 0
    }

    const prevJoined = hasWord && gapLen > 0 && !gapOther
    // The gap is always spaced when `pending` is still set here: a gap is never
    // empty between two words, and a non-whitespace unit in it already settled
    // or cleared `pending` above.

    // 1. Settle the lookahead.
    if (pending === PENDING_A) {
      pending = PENDING_NONE
      if (cls !== PART && hit(pendingStart, pendingEnd)) return { matched: true, read: wordEnd }
    } else if (pending === PENDING_C) {
      pending = PENDING_NONE
      if (cls === BIRD && hit(pendingStart, wordEnd)) return { matched: true, read: wordEnd }
    }

    // 2. Is this word a candidate?
    if (cls === ALBINO) {
      // Family B: the word. Weakened by a degree word or a negation directly
      // before it, or a negation two words back.
      const p1 = prevJoined ? c1 : 0
      const p2 = prevJoined && j2 ? c2 : 0
      const dropped = p1 === DEGREE || p1 === NEG || p2 === NEG
      if (!dropped && hit(wordStart, wordEnd)) return { matched: true, read: wordEnd }
    } else if (cls === WHITE && prevJoined && c1 === STRENGTH) {
      // Family A: the candidate starts at the strengthener (w1). A `white`
      // directly after a strengthener is only ever this family, so a dropped
      // Family A is never retried as Family C (schema 4.6).
      const p1 = j2 ? c2 : 0
      const p2 = j2 && j3 ? c3 : 0
      const compound = wordEnd < limit && isHyphen(s.charCodeAt(wordEnd))
        && wordEnd + 1 < limit && isLetter(s.charCodeAt(wordEnd + 1))
      const dropped = p1 === DEGREE || p1 === NEG || p2 === NEG || compound
      if (!dropped) { pending = PENDING_A; pendingStart = start1; pendingEnd = wordEnd }
    } else if (cls === WHITE) {
      // Family C: `white` spaced before a bird word, the candidate starting here.
      const p1 = prevJoined ? c1 : 0
      const p2 = prevJoined && j2 ? c2 : 0
      const dropped = p1 === CBEFORE || p1 === DEGREE || p1 === NEG || p2 === NEG || symbolBefore
      if (!dropped) { pending = PENDING_C; pendingStart = wordStart }
    }

    // 3. Shift.
    c3 = c2; j3 = j2
    c2 = c1; j2 = prevJoined
    c1 = cls; start1 = wordStart
    hasWord = true
    gapLen = 0; gapOther = false
    prevNonWs = s.charCodeAt(wordEnd - 1)
  }

  // At the end of the text read, a strengthened `white` needs nothing after it.
  if (pending === PENDING_A) hit(pendingStart, pendingEnd)
  return { matched: found, read: limit }
}

const NO_MATCH: AllWhiteScan = { matched: false, read: 0 }
const NO_RANGES: readonly AllWhiteRange[] = []

/** FR-04 to FR-10: the rule over one species comment, first-match. Total; never throws. */
export function scanAllWhiteComment(comment: unknown): AllWhiteScan {
  if (typeof comment !== 'string' || comment.length === 0) return NO_MATCH
  return runScan(comment, null)
}

/** True when the comment describes the bird as wholly white (FR-09). */
export function describesAllWhiteBird(comment: unknown): boolean {
  return scanAllWhiteComment(comment).matched
}

/**
 * FR-10 as amended (schema 4.8): where each surviving candidate lies, ascending
 * and disjoint, inside the clamp, at most ALL_WHITE_MARK_RANGES_MAX of them.
 * Called by the view for mounted entries only; the count never calls it.
 * Non-text, empty and unmatched comments return one shared empty array.
 */
export function allWhitePhraseRanges(comment: unknown): readonly AllWhiteRange[] {
  if (typeof comment !== 'string' || comment.length === 0) return NO_RANGES
  const out: Array<readonly [number, number]> = []
  runScan(comment, out)
  return out.length === 0 ? NO_RANGES : out
}

// -- The derivation (schema 5) -------------------------------------------------

// SCHEMA 5.3, THE VERDICT MEMO, AND ITS LIFETIME: one boolean per parsed entry,
// keyed WEAKLY on the entry objects, which only `observationsCache` holds; when a
// save, replace or clear drops the parse, the entries and their verdicts go with
// it. It holds booleans, never text. It is an in-memory derivation, so it takes
// no row in lib/clearDerived.ts (the WeakMap memos in lib/paletteLocations.ts
// and lib/alphaCodes.ts are the precedents). It exists so a re-draw scans
// nothing: on a hostile file a Species Detail date-filter keystroke would
// otherwise repeat the whole scan (schema 6.3).
const verdicts = new WeakMap<ObservationEntry, boolean>()

/**
 * A counted report: a pigeon report (FR-01) whose non-empty species comment
 * matches the rule. The species key is checked first, so another species'
 * comment is never read (FR-02, NFR-04).
 */
export function isAllWhitePigeonReport(o: ObservationEntry): boolean {
  if (o === null || typeof o !== 'object') return false
  if (!isPigeonScientificName(o.scientificName)) return false
  const comment = o.speciesComments
  if (typeof comment !== 'string' || comment.length === 0) return false
  const known = verdicts.get(o)
  if (known !== undefined) return known
  const matched = scanAllWhiteComment(comment).matched
  verdicts.set(o, matched)
  return matched
}

interface Keyed {
  readonly o: ObservationEntry
  readonly key: number
  readonly id: string
  readonly pos: number
}

/**
 * The counted reports of `scope`, in FR-19's order: newest day first; within a
 * day a later time first, untimed after timed; then submission id by plain
 * code-unit comparison (never localeCompare, whose order depends on the device);
 * then position in `scope`. Undated reports come after every dated one and are
 * still counted. The entries are the parsed objects themselves; the array is new
 * on each call. Its length IS the figure (FR-17).
 */
export function allWhitePigeonReports(scope: readonly ObservationEntry[]): readonly ObservationEntry[] {
  const rows: Keyed[] = []
  for (let pos = 0; pos < scope.length; pos++) {
    const o = scope[pos]
    if (!isAllWhitePigeonReport(o)) continue
    const day = dayKey(o.date)
    const minute = day === null ? null : minuteOf12h(o.time)
    // Below 2.1e11, so an exact integer: day * 2048 leaves room for 1,440 minutes + 1.
    const key = day === null ? -1 : day * 2048 + (minute === null ? 0 : minute + 1)
    rows.push({ o, key, id: typeof o.submissionId === 'string' ? o.submissionId : '', pos })
  }
  rows.sort((a, b) => {
    if (a.key !== b.key) return b.key - a.key
    if (a.id !== b.id) return a.id < b.id ? -1 : 1
    return a.pos - b.pos
  })
  return rows.map(r => r.o)
}
