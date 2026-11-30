/// <reference types="node" />
// The all-white pigeon rule (all-white-pigeon-stat, schema 14.1 to 14.3): the
// seam's failure return first, then the PRD's acceptance table (M-01 to M-31
// count, N-01 to N-38 do not), every list word generated, the class members one
// by one, the clamp and the hostile shapes as WORK (never a clock on GitHub),
// the mark's ranges, the symmetric difference against the literal request and
// against any mention (NFR-13), the species key, the derivation's order and
// work counts, and the source rows.
//
// Every sentence is written fresh; none is taken from a user's backup, and no
// row here reads the gitignored data folder. Every non-ASCII code point is
// written as an escape, and a source row asserts this file and the module hold
// no character above 0x7F.

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { ObservationEntry } from '../types'
import {
  ALL_WHITE_COMMENT_SCAN_CHARS as N,
  ALL_WHITE_MARK_RANGES_MAX,
  PIGEON_SCI_SCAN_CHARS,
  allWhitePhraseRanges,
  allWhitePigeonReports,
  describesAllWhiteBird,
  isAllWhitePigeonReport,
  isPigeonScientificName,
  scanAllWhiteComment,
  __allWhiteScanCountForTests,
  __allWhiteWordListsForTests,
} from './allWhitePigeon'
import { parseEbirdObservations } from './parseEbirdObservations'
import { bestPerCallCpuMs } from '../test/cpuTiming'
import { SKIP_LOCAL_ONLY_TIMING, LOCAL_ONLY } from '../test/localOnlyTiming'

const yes = (c: unknown) => expect(describesAllWhiteBird(c), JSON.stringify(c)).toBe(true)
const no = (c: unknown) => expect(describesAllWhiteBird(c), JSON.stringify(c)).toBe(false)
const marked = (c: string) => allWhitePhraseRanges(c).map(([s, e]) => c.slice(s, e))

// -- The seam's own failure return: first in the file (NFR-13, N-01, N-02) ----

describe('the seam\'s failure return (N-01, N-02, FR-10)', () => {
  it.each([
    ['missing', undefined], ['null', null], ['a number', 42], ['an object', { toString: () => 'all white' }],
    ['an array', ['all white']], ['empty', ''], ['whitespace only', '   \n\t '],
  ])('%s: no match, no ranges, nothing thrown', (_label, c) => {
    expect(() => scanAllWhiteComment(c)).not.toThrow()
    expect(describesAllWhiteBird(c)).toBe(false)
    expect(allWhitePhraseRanges(c)).toEqual([])
  })

  it('non-text and empty input reads nothing', () => {
    expect(scanAllWhiteComment(undefined)).toEqual({ matched: false, read: 0 })
    expect(scanAllWhiteComment('')).toEqual({ matched: false, read: 0 })
  })
})

// -- The acceptance table (QA-04, QA-05) --------------------------------------

// [id, comment, L (the literal request), the phrases the mark draws]
const M_ROWS: ReadonlyArray<readonly [string, string, boolean, readonly string[]]> = [
  ['M-01', 'One all-white bird with the flock under the bridge.', true, ['all-white']],
  ['M-02', '1 all white, the rest ordinary gray.', false, ['all white']],
  ['M-03', 'ALL WHITE individual on the ledge', false, ['ALL WHITE']],
  ['M-04', 'Flock of forty, one of them all\nwhite.', false, ['all\nwhite']],
  ['M-05', 'Two birds All-White, both banded.', true, ['All-White']],
  ['M-06', 'One all\u00a0 white bird on the roof.', false, ['all\u00a0 white']],
  ['M-07', 'A totally white bird on the gutter.', true, ['totally white']],
  ['M-08', 'Completely white, pink bill.', false, ['Completely white']],
  ['M-09', 'Entirely white bird feeding with the others.', false, ['Entirely white']],
  ['M-10', 'Pure-white bird below the feeder.', false, ['Pure-white']],
  ['M-11', 'One fully white, one checkered.', false, ['fully white']],
  ['M-12', 'A wholly white bird among the usual gray ones.', false, ['wholly white']],
  ['M-13', 'Solid white, no markings at all.', false, ['Solid white']],
  ['M-14', 'Albino on the wire.', true, ['Albino']],
  ['M-15', 'Is that one an albino?', true, ['albino']],
  ['M-16', 'Possible albino? Eye color not seen.', true, ['albino']],
  ['M-17', 'Two albinos on the barn roof.', true, ['albinos']],
  ['M-18', 'A white pigeon was with the flock.', false, ['white pigeon']],
  ['M-19', 'Four white pigeons circling the steeple.', false, ['white pigeons']],
  ['M-20', 'Looked like a white dove from a distance.', false, ['white dove']],
  ['M-21', 'Three gray and 1 white pigeon.', false, ['white pigeon']],
  ['M-22', 'Leucistic bird, all white.', false, ['all white']],
  ['M-23', 'Not an albino, dark eyes, but completely white.', true, ['completely white']],
  ['M-24', 'One mostly white bird and another that was all white.', false, ['all white']],
  ['M-25', 'All white except the tail.', false, ['All white']],
  ['M-26', 'White pigeon with a dark tail.', false, ['White pigeon']],
  ['M-27', 'Almost certainly albino.', true, ['albino']],
  ['M-28', 'Small white pigeon off by itself.', false, ['white pigeon']],
  ['M-29', 'Not sure if albino or just pale.', true, ['albino']],
  ['M-30', 'Could not find the albino today.', true, ['albino']],
  ['M-31', 'A pair of white doves, probably released at a wedding.', false, ['white doves']],
]

// [id, comment, L]
const N_ROWS: ReadonlyArray<readonly [string, string, boolean]> = [
  ['N-01', '', false],
  ['N-02', '   \n  ', false],
  ['N-03', 'Mostly white bird with a gray head.', false],
  ['N-04', 'Mostly-white pigeon again.', false],
  ['N-05', 'Nearly all white.', false],
  ['N-06', 'Almost all-white, a few gray feathers on the nape.', true],
  ['N-07', 'Partly white pigeon near the dumpster.', false],
  ['N-08', 'Not all white, the tail was gray.', false],
  ['N-09', 'This one is not quite all-white.', true],
  ['N-10', 'It wasn\u0027t an albino, the eyes were dark.', true],
  ['N-11', 'Almost pure white.', false],
  ['N-12', 'Not totally white.', true],
  ['N-13', 'Partial albino with a gray tail.', true],
  ['N-14', 'No white pigeons today.', false],
  ['N-15', 'Did not see albino today.', true],
  ['N-16', 'Leucistic bird with the flock.', false],
  ['N-17', 'Leucistic, not albino.', true],
  ['N-18', 'One bird with a white wing patch.', false],
  ['N-19', 'Several had white feathers in the tail.', false],
  ['N-20', 'White with gray speckles.', false],
  ['N-21', 'Pure white wings on an otherwise dark bird.', false],
  ['N-22', 'One with an all-white tail.', true],
  ['N-23', 'All White-winged Doves on the wire, pigeons below.', false],
  ['N-24', 'A White-throated Swift went through the flock.', false],
  ['N-25', 'Off-white pigeon, cream colored.', false],
  ['N-26', 'Black and white pigeon.', false],
  ['N-27', 'Gray & white pigeon on the ledge.', false],
  ['N-28', 'All the birds were on the wire, and one had white on the wings.', false],
  ['N-29', 'All three were white.', false],
  ['N-30', 'Overall white with gray wings.', false],
  ['N-31', 'Whitewashed ledge where they roost.', false],
  ['N-32', 'Shows some albinism in the wings.', false],
  ['N-33', 'Nearly\nall white.', false],
  ['N-34', 'Gray birds all, white droppings everywhere.', false],
  ['N-35', 'Non-albino pale bird.', true],
  ['N-36', 'Whiter than the rest.', false],
  ['N-37', 'One white bird in the flock.', false],
  ['N-38', 'A white Rock Pigeon with the flock.', false],
]

/** Baseline L, the literal request (column L): defined in this test only. */
const L = (c: string) => /all-white|albino|totally white/i.test(c)
/** Baseline W, any mention of white, albino or leucistic. */
const W = (c: string) => /white|albino|leucistic/i.test(c)

describe('the acceptance table: counts (QA-04)', () => {
  it.each(M_ROWS)('%s matches: %j', (_id, comment) => { yes(comment) })
})

describe('the acceptance table: does not count (QA-05)', () => {
  it.each(N_ROWS)('%s does not match: %j', (_id, comment) => { no(comment) })
  it('N-10 with either apostrophe, and N-27 with each symbol, spaced and tight', () => {
    no('It wasn\u2019t an albino, the eyes were dark.')
    for (const sym of ['&', '/', '+']) {
      no(`Gray ${sym} white pigeon on the ledge.`)
      no(`Gray${sym}white pigeon on the ledge.`)
      no(`Gray ${sym}white pigeon on the ledge.`)
    }
  })
  it('the column L the table states is what the baseline answers, row by row', () => {
    for (const [id, c, l] of M_ROWS) expect(L(c), id).toBe(l)
    for (const [id, c, l] of N_ROWS) expect(L(c), id).toBe(l)
  })
})

// -- Every list word (QA-06) ----------------------------------------------------

const LISTS = Object.fromEntries(__allWhiteWordListsForTests()) as Record<string, readonly string[]>
const cases = (w: string) => [w, w.toUpperCase(), w[0].toUpperCase() + w.slice(1)]
const JOINERS = [' ', '\t', '\r', '\n', '\u00a0', '-', '\u2010', '\u2011', '\u2013', ' - ', '\n\u00a0']

describe('each word list is closed and whole (QA-06)', () => {
  it('the module\'s lists are the PRD\'s, compared as sets', () => {
    const asSet = (k: string) => new Set(LISTS[k])
    expect(asSet('strength')).toEqual(new Set(['all', 'totally', 'completely', 'entirely', 'pure', 'fully', 'wholly', 'solid']))
    expect(asSet('white')).toEqual(new Set(['white']))
    expect(asSet('albino')).toEqual(new Set(['albino', 'albinos']))
    expect(asSet('bird')).toEqual(new Set(['pigeon', 'pigeons', 'dove', 'doves']))
    expect(asSet('degree')).toEqual(new Set(['mostly', 'nearly', 'almost', 'partly', 'partially', 'partial', 'mainly', 'largely', 'predominantly']))
    expect(asSet('neg')).toEqual(new Set(['not', 'no', 'non', 'never']))
    expect(asSet('cbefore')).toEqual(new Set(['and', 'off', 'half', 'part']))
    expect(asSet('part')).toEqual(new Set([
      'wing', 'wings', 'wingtip', 'wingtips', 'tail', 'head', 'neck', 'face', 'crown', 'nape', 'throat',
      'breast', 'chest', 'belly', 'back', 'rump', 'body', 'underparts', 'upperparts', 'underside',
      'primaries', 'secondaries', 'feather', 'feathers', 'flight', 'patch', 'patches', 'spot', 'spots',
      'bar', 'bars', 'band', 'bands', 'stripe', 'stripes', 'streak', 'streaks', 'collar', 'cap', 'bib',
      'tip', 'tips', 'marking', 'markings',
    ]))
  })

  it('every strengthener, in every case, joined to white by every joiner, counts (Family A)', () => {
    for (const s of LISTS.strength) for (const v of cases(s)) for (const j of JOINERS) {
      yes(`One ${v}${j}white.`)
      yes(`One ${v}${j}WHITE`)
    }
  })

  it('every bird word, spaced after white, counts; joined by a hyphen it does not (Family C)', () => {
    for (const b of LISTS.bird) for (const v of cases(b)) {
      yes(`A white ${v} on the roof.`)
      yes(`A white\u00a0${v} on the roof.`)
      no(`A white-${v} on the roof.`)
    }
  })

  it('every part word drops a strengthened white after a space, and only then', () => {
    for (const p of LISTS.part) for (const v of cases(p)) {
      no(`Pure white ${v} only.`)
      no(`Pure white-${v} only.`)
      yes(`Pure white, ${v} gray.`)
    }
  })

  it('every degree word drops a candidate directly after it, and not from two words back', () => {
    for (const d of LISTS.degree) for (const v of cases(d)) {
      no(`${v} all white.`)
      no(`${v} albino.`)
      no(`${v} white pigeon.`)
      yes(`${v} quite albino.`)
      yes(`${v}, albino.`)
    }
  })

  it('every negation drops a candidate one or two words after it, and not three', () => {
    for (const n of [...LISTS.neg, 'isn\u0027t', 'don\u2019t']) for (const v of cases(n)) {
      no(`${v} albino.`)
      no(`${v} quite albino.`)
      no(`${v} quite all white.`)
      no(`${v} a white pigeon.`)
      yes(`${v} really quite albino.`)
    }
  })

  it('every one-color-of-several word drops a bare white pigeon, and nothing else', () => {
    for (const c of LISTS.cbefore) for (const v of cases(c)) {
      no(`Gray ${v} white pigeon.`)
      yes(`Gray ${v}, white pigeon.`)
      yes(`Gray ${v} albino.`)
    }
  })

  it('a word that contains a list word without being it does not behave as the list word', () => {
    no('A tall white one.')
    no('A small white one.')
    no('Overall white.')
    no('Albinoid look.')
    no('Some albinism.')
    no('A white pigeonhole.')
    yes('Nearlyish all white.')
    yes('Mostlyish white pigeon.')
    no('Whitewashed pigeon.')
    no('Whiter pigeon.')
    no('Whites pigeon.')
    no('All white\u0027s gone.')
    no('All whites.')
  })
})

// -- Class members, one by one (schema 4.1) -------------------------------------

describe('character classes, member by member, and the neighbors that are not members', () => {
  it('each whitespace unit joins, and each hyphen joins', () => {
    for (const ws of [' ', '\t', '\r', '\n', '\u00a0']) yes(`all${ws}white`)
    for (const h of ['-', '\u2010', '\u2011', '\u2013']) yes(`all${h}white`)
    expect([' ', '\u0009', '\u000d', '\u000a', '\u00a0'].map(c => c.charCodeAt(0))).toEqual([0x20, 0x09, 0x0d, 0x0a, 0xa0])
    expect(['-', '\u2010', '\u2011', '\u2013'].map(c => c.charCodeAt(0))).toEqual([0x2d, 0x2010, 0x2011, 0x2013])
  })
  it('only the five whitespace units are spaced before a bird word', () => {
    for (const ws of [' ', '\t', '\r', '\n', '\u00a0']) yes(`white${ws}pigeon`)
  })
  it('each apostrophe makes an n\u0027t word, and each symbol drops Family C', () => {
    for (const a of ['\u0027', '\u2019']) { no(`isn${a}t albino`); no(`Wasn${a}t a white pigeon`) }
    for (const s of ['&', '/', '+']) { no(`gray ${s} white pigeon`); no(`gray${s}white pigeon`) }
  })
  it('the neighbors are NOT whitespace: no join, no spacing', () => {
    for (const x of ['\u000c', '\u000b', '\u2009', '\u202f', '\u2028', '\u3000', '\u200b']) {
      no(`all${x}white`)
      no(`white${x}pigeon`)
    }
  })
  it('the neighbors are NOT hyphens: no join', () => {
    for (const x of ['\u2014', '\u2012', '\u2212', '\u00ad']) no(`all${x}white`)
  })
  it('the neighbors are NOT apostrophes: the word breaks, so no n\u0027t negation', () => {
    for (const x of ['\u2018', '\u02bc', '`']) yes(`isn${x}t albino`)
  })
  it('the escapes are the code points they claim', () => {
    expect(['\u000c', '\u000b', '\u2009', '\u202f', '\u2028', '\u3000', '\u200b'].map(c => c.charCodeAt(0)))
      .toEqual([0x0c, 0x0b, 0x2009, 0x202f, 0x2028, 0x3000, 0x200b])
    expect(['\u2014', '\u2012', '\u2212', '\u00ad', '\u2018', '\u02bc', '\u2019', '\u212a'].map(c => c.charCodeAt(0)))
      .toEqual([0x2014, 0x2012, 0x2212, 0xad, 0x2018, 0x2bc, 0x2019, 0x212a])
  })
})

describe('ASCII-only folding (schema 4.1)', () => {
  it('the Kelvin sign is not k, so "bac" plus it is not the part word back', () => {
    // A scanner that lower-cased the comment would read `back` here and drop it.
    expect('bac\u212a'.toLowerCase()).toBe('back')
    yes('all white bac\u212a')
  })
  it('a Cyrillic or fullwidth letter is not a letter', () => {
    no('\u0430ll white')
    no('\uff41ll white')
  })
})

// -- One survivor is enough; nothing after it is read (QA-07, D-16) ------------

describe('one survivor is enough (QA-07, FR-09)', () => {
  it.each([
    ['A', 'Nearly all white once, and later one all white.'],
    ['A reversed', 'One all white, and another nearly all white.'],
    ['B', 'Not albino, then an albino later.'],
    ['B reversed', 'An albino, and a bird that was not albino.'],
    ['C', 'A mostly white pigeon, then a white pigeon.'],
    ['C reversed', 'A white pigeon, then a mostly white pigeon.'],
  ])('family %s, a dropped candidate and a survivor in either order', (_f, c) => { yes(c) })

  it('any does-not-count sentence appended after a matching one leaves it matching', () => {
    for (const [id, n] of N_ROWS) expect(describesAllWhiteBird(`One all white bird. ${n}`), id).toBe(true)
  })
})

describe('what schema 4.6 states so nobody has to derive it', () => {
  it.each([
    ['Almost all white pigeons.', false], ['Not all white pigeons', false], ['all, white pigeon', true],
    ['no, albino', true], ['not really albino', false], ['not really quite albino', true],
  ] as const)('%j: %s', (c, expected) => { expect(describesAllWhiteBird(c)).toBe(expected) })
})

describe('prototype names and non-text fields', () => {
  it('a comment of Object member names is an ordinary miss, never a throw', () => {
    yes('constructor white pigeon')
    yes('__proto__ albino')
    no('toString valueOf hasOwnProperty')
    no('constructor __proto__ prototype')
  })
})

// -- The ranges (schema 4.8, QA-08 as amended) ---------------------------------

describe('where the phrases lie (schema 4.8)', () => {
  it.each(M_ROWS)('%s marks exactly the phrase it names', (_id, comment, _l, phrases) => {
    expect(marked(comment)).toEqual(phrases)
  })
  it.each(N_ROWS)('%s marks nothing', (_id, comment) => {
    expect(allWhitePhraseRanges(comment)).toEqual([])
  })
  it('"all white pigeon" is the one range "all white"', () => {
    expect(marked('An all white pigeon.')).toEqual(['all white'])
  })
  it('several phrases ascend, never overlap or touch, and end inside the clamp', () => {
    const c = 'All white. Albino too, and a white dove; totally white albinos.'
    const r = allWhitePhraseRanges(c)
    expect(marked(c)).toEqual(['All white', 'Albino', 'white dove', 'totally white', 'albinos'])
    for (let k = 0; k < r.length; k++) {
      expect(r[k][0]).toBeLessThan(r[k][1])
      expect(r[k][1]).toBeLessThanOrEqual(N)
      if (k > 0) expect(r[k][0]).toBeGreaterThan(r[k - 1][1])
    }
  })
  it('a clamp-length comment of repeated phrases returns exactly the bound, the first ones', () => {
    const c = 'albino '.repeat(Math.ceil(N / 7)).slice(0, N)
    const r = allWhitePhraseRanges(c)
    expect(r).toHaveLength(ALL_WHITE_MARK_RANGES_MAX)
    expect(r[ALL_WHITE_MARK_RANGES_MAX - 1]).toEqual([(ALL_WHITE_MARK_RANGES_MAX - 1) * 7, (ALL_WHITE_MARK_RANGES_MAX - 1) * 7 + 6])
    expect(ALL_WHITE_MARK_RANGES_MAX).toBeGreaterThanOrEqual(1)
  })
  it('a phrase past the clamp is not marked, and the report still counts on an earlier one', () => {
    const c = 'Albino. ' + ' '.repeat(N) + 'all white'
    expect(marked(c)).toEqual(['Albino'])
  })
})

// -- The clamp (QA-08, schema 4.7) -----------------------------------------------

describe('the clamp N (QA-08, schema 4.7)', () => {
  it('N is the PRD\'s floor or above', () => {
    expect(N).toBeGreaterThanOrEqual(4096)
  })
  const CLAMP_CASES: ReadonlyArray<readonly [string, string, boolean]> = [
    ['a phrase whose last unit is at N minus 1', ' '.repeat(N - 9) + 'all white', true],
    ['a phrase that starts at N', ' '.repeat(N) + 'all white', false],
    ['a word cut by the limit', ' '.repeat(N - 7) + 'all whi' + 'te bird', false],
    ['all white ending at N, then a part word past it', ' '.repeat(N - 9) + 'all white' + ' tail', true],
    ['all white ending at N, then a compound past it', ' '.repeat(N - 9) + 'all white' + '-winged', true],
    ['an albino ending at N, a negation past it is not read', ' '.repeat(N - 6) + 'albino' + ' not', true],
  ]
  it.each(CLAMP_CASES)('%s', (_label, c, expected) => {
    expect(describesAllWhiteBird(c)).toBe(expected)
    expect(describesAllWhiteBird(c)).toBe(describesAllWhiteBird(c.slice(0, N)))
  })
  it('a comment of a million code units reads at most N', () => {
    const c = 'x '.repeat(500_000)
    expect(scanAllWhiteComment(c).read).toBeLessThanOrEqual(N)
  })
})

describe('hostile comments, as work done (NFR-03)', () => {
  const SHAPES: ReadonlyArray<readonly [string, string]> = [
    ['a run of letters', 'a'], ['a run of hyphens', '-'], ['a run of whitespace', ' '], ['a run of commas', ','],
    ['white repeated', 'white '], ['a strengthener repeated', 'all '], ['a negation repeated', 'not '],
    ['a dropped phrase repeated', 'nearly all white '], ['a part-word phrase repeated', 'all white tail '],
    ['a short word repeated', 'a '], ['an n\u0027t word repeated', 'isn\u0027t '], ['a 13-letter near miss repeated', 'predominantlx '],
  ]
  const build = (unit: string, len: number) => unit.repeat(Math.ceil(len / unit.length)).slice(0, len)

  it.each(SHAPES)('%s: the capped replica at 2N first, then a million units; read is min(length, N)', (_label, unit) => {
    for (const len of [2 * N, 1_000_000]) {
      const c = build(unit, len)
      const scan = scanAllWhiteComment(c)
      expect(scan.matched).toBe(false)
      expect(scan.read).toBe(Math.min(c.length, N))
      expect(allWhitePhraseRanges(c)).toEqual([])
    }
  })
  it('a matching comment reads at most N, and a short one reads its own length when nothing matches', () => {
    expect(scanAllWhiteComment('albino '.repeat(200_000)).read).toBeLessThanOrEqual(N)
    expect(scanAllWhiteComment('gray birds').read).toBe('gray birds'.length)
  })
})

// -- The symmetric difference (NFR-13, QA-09, D-26) ----------------------------

function corpus(): string[] {
  const weak = ['', 'mostly ', 'nearly ', 'not ', 'not quite ', 'not really quite ', 'never ', 'isn\u0027t ', 'and ', 'off ', 'almost ', 'partial ', 'gray & ', 'saw 1 ']
  const cores = [
    ...LISTS.strength.flatMap(s => [`${s} white`, `${s}-white`, `${s}\nwhite`]),
    'white', 'albino', 'albinos', 'leucistic', 'albinism', 'whiter', 'all, white', 'all three were white',
  ]
  const follow = ['', ' pigeon', ' pigeons', ' dove', ' bird', ' wing', ' tail', '-winged', ' feathers', ' with a dark tail', '?']
  const out: string[] = []
  for (const w of weak) for (const c of cores) for (const f of follow) {
    const s = `${w}${c}${f}`
    out.push(s, s.toUpperCase(), s[0].toUpperCase() + s.slice(1))
  }
  return out
}

describe('the symmetric difference against two baselines (QA-09)', () => {
  const all = corpus()
  const ruleYes = all.filter(c => describesAllWhiteBird(c))

  it('the corpus is generated, not typed, and the rule both accepts and rejects in it', () => {
    expect(all.length).toBeGreaterThan(1000)
    expect(ruleYes.length).toBeGreaterThan(0)
    expect(ruleYes.length).toBeLessThan(all.length)
  })
  it('rule yes and L no is non-empty, and every M row L misses is in that class', () => {
    expect(ruleYes.filter(c => !L(c)).length).toBeGreaterThan(0)
    for (const [id, c, l] of M_ROWS) if (!l) expect(describesAllWhiteBird(c) && !L(c), id).toBe(true)
  })
  it('L yes and rule no is non-empty, and every N row L takes is in that class', () => {
    expect(all.filter(c => L(c) && !describesAllWhiteBird(c)).length).toBeGreaterThan(0)
    for (const [id, c, l] of N_ROWS) if (l) expect(L(c) && !describesAllWhiteBird(c), id).toBe(true)
  })
  it('rule yes and W no is EMPTY: the rule accepts nothing any-mention rejects', () => {
    expect(ruleYes.filter(c => !W(c))).toEqual([])
  })
  it('W yes and rule no is non-empty, and holds the whole N table that mentions white', () => {
    expect(all.filter(c => W(c) && !describesAllWhiteBird(c)).length).toBeGreaterThan(0)
    for (const [id, c] of N_ROWS) if (W(c)) expect(describesAllWhiteBird(c), id).toBe(false)
  })
  it('the ranges agree with the count on every generated comment', () => {
    for (const c of all) expect(allWhitePhraseRanges(c).length > 0, c).toBe(describesAllWhiteBird(c))
  })
})

// -- The species key (QA-01, schema 2) -------------------------------------------

describe('the species key (QA-01, FR-01, D-30)', () => {
  it.each([
    ['Columba livia', true], ['Columba livia (Wild type)', true], ['Columba livia (Feral Pigeon)', true],
    ['Columba livia x rupestris', false], ['Columba livia x guinea', false],
    ['Columba livia/rupestris', false], ['Columba livia/Patagioenas fasciata', false],
    ['columba livia', true], ['COLUMBA LIVIA', true], ['  Columba   livia  ', true], ['Columba\u00a0livia', true],
    ['Columba livia\tx rupestris', false], ['COLUMBA LIVIA X RUPESTRIS', false], ['Columba livia xanthops', true],
    ['Columba', false], ['Columba liviana', false], ['Columbalivia', false], ['Columba sp.', false],
    ['Columba palumbus', false], ['Patagioenas fasciata', false], ['', false],
  ] as const)('%j is a pigeon report: %s', (name, expected) => {
    expect(isPigeonScientificName(name)).toBe(expected)
  })
  it('non-text names are not', () => {
    for (const v of [undefined, null, 42, {}, ['Columba livia']]) expect(isPigeonScientificName(v)).toBe(false)
  })
  it('the read is bounded: a name past the bound is not read', () => {
    expect(isPigeonScientificName(' '.repeat(PIGEON_SCI_SCAN_CHARS) + 'Columba livia')).toBe(false)
  })
  it('the wrong tokenizer: FR-04\u0027s letter-run words would pass a slash name, the token key does not', () => {
    // This row names the implementation it rejects: letter-run words read
    // `Columba livia/rupestris` as columba, livia, rupestris.
    const letterWords = (s: string) => s.split(/[^A-Za-z]+/).filter(Boolean).map(w => w.toLowerCase())
    const wrong = (s: string) => { const w = letterWords(s); return w[0] === 'columba' && w[1] === 'livia' && w[2] !== 'x' }
    expect(wrong('Columba livia/rupestris')).toBe(true)
    expect(isPigeonScientificName('Columba livia/rupestris')).toBe(false)
  })
})

// -- The derivation (QA-01 to QA-03, QA-18, QA-33, FR-16) -------------------------

let serial = 0
function rep(fields: Partial<ObservationEntry> = {}): ObservationEntry {
  serial += 1
  return {
    submissionId: `S${100000 + serial}`, commonName: 'Rock Pigeon', scientificName: 'Columba livia',
    date: '2025-06-01', location: 'Harbor wall', locationId: `L${serial}`, latitude: null, longitude: null,
    county: 'Alpha', count: 1, breedingCode: null, speciesComments: '', catalogIds: [], time: null,
    ...fields,
  }
}

describe('only the species comment of a pigeon report is read (QA-02, QA-03)', () => {
  it('an all-white phrase only in the checklist comment is not counted', () => {
    expect(isAllWhitePigeonReport(rep({ checklistComments: 'One all white bird here.' }))).toBe(false)
  })
  it('an all-white comment on another species is not counted and costs no scan', () => {
    const egret = rep({ commonName: 'Great Egret', scientificName: 'Ardea alba', speciesComments: 'All white, as ever.' })
    const before = __allWhiteScanCountForTests()
    expect(allWhitePigeonReports([egret])).toEqual([])
    expect(__allWhiteScanCountForTests() - before).toBe(0)
  })
  it('a non-text scientific name or comment is not counted, and nothing throws', () => {
    const bad = [
      rep({ scientificName: 42 as unknown as string, speciesComments: 'albino' }),
      rep({ scientificName: null as unknown as string, speciesComments: 'albino' }),
      rep({ speciesComments: { length: 6 } as unknown as string }),
      rep({ speciesComments: null as unknown as string }),
    ]
    expect(() => allWhitePigeonReports(bad)).not.toThrow()
    expect(allWhitePigeonReports(bad)).toEqual([])
  })
  it('reports are counted, not birds or checklists: counts of 1, 20 and X give 3; one checklist twice gives 2', () => {
    const three = [1, 20, null].map(count => rep({ count, speciesComments: 'All white.' }))
    expect(allWhitePigeonReports(three)).toHaveLength(3)
    const shared = [rep({ submissionId: 'S5', speciesComments: 'Albino.' }), rep({ submissionId: 'S5', scientificName: 'Columba livia (Feral Pigeon)', speciesComments: 'A white pigeon.' })]
    expect(allWhitePigeonReports(shared)).toHaveLength(2)
  })
  it('the entries are the parsed objects themselves', () => {
    const o = rep({ speciesComments: 'Albino.' })
    expect(allWhitePigeonReports([o])[0]).toBe(o)
  })
})

describe('the order (QA-18, FR-19, D-36)', () => {
  it('newest day first; a later time first; untimed after timed; ids by code unit; ties keep scope order; undated last', () => {
    const c = 'All white.'
    const a = rep({ date: '2026-03-01', time: '7:05 AM', submissionId: 'S9', speciesComments: c })
    const b = rep({ date: '2026-03-01', time: '4:30 PM', submissionId: 'S1', speciesComments: c })
    const u = rep({ date: '2026-03-01', time: null, submissionId: 'S0', speciesComments: c })
    const d = rep({ date: '2026-03-02', time: null, submissionId: 'S5', speciesComments: c })
    const e1 = rep({ date: '2025-01-01', time: null, submissionId: 'S10', speciesComments: c })
    const e2 = rep({ date: '2025-01-01', time: null, submissionId: 'S2', speciesComments: c })
    const tieA = rep({ date: '2024-05-05', time: null, submissionId: 'S7', speciesComments: c })
    const tieB = rep({ date: '2024-05-05', time: null, submissionId: 'S7', speciesComments: c, scientificName: 'Columba livia (Feral Pigeon)' })
    const undated = rep({ date: 'not a date', submissionId: 'S3', speciesComments: c })
    const expected = [d, b, a, u, e1, e2, tieA, tieB, undated]
    expect(allWhitePigeonReports([undated, tieA, e2, a, tieB, u, e1, b, d])).toEqual(expected)
    // `S10` sorts before `S2` by code unit; localeCompare with numeric collation would not.
    expect(allWhitePigeonReports([e2, e1]).map(o => o.submissionId)).toEqual(['S10', 'S2'])
  })
  it('the order is identical across shuffles of rows that differ in at least one key', () => {
    const rows = Array.from({ length: 60 }, (_, k) => rep({
      date: `2025-0${(k % 9) + 1}-1${k % 10}`, time: k % 3 === 0 ? null : `${(k % 12) + 1}:0${k % 10} ${k % 2 ? 'PM' : 'AM'}`,
      submissionId: `S${k % 7}${k}`, speciesComments: 'Albino.',
    }))
    const first = allWhitePigeonReports(rows)
    let seed = 7
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
    for (let t = 0; t < 5; t++) {
      const shuffled = [...rows].sort(() => rnd() - 0.5)
      expect(allWhitePigeonReports(shuffled)).toEqual(first)
    }
  })
})

/** A generated backup of `n` pigeon reports plus other species, and how many of
 *  its pigeon reports carry a non-empty comment (computed from the generator). */
function generated(n: number): { scope: ObservationEntry[]; commented: number } {
  const comments = ['', 'All white.', 'Mostly white bird.', 'A gray one.', 'Albino?', '']
  const scope: ObservationEntry[] = []
  let commented = 0
  for (let k = 0; k < n; k++) {
    const c = comments[k % comments.length]
    if (c) commented += 1
    scope.push(rep({ speciesComments: c }))
    scope.push(rep({ commonName: 'House Sparrow', scientificName: 'Passer domesticus', speciesComments: 'All white sparrow?' }))
  }
  return { scope, commented }
}

describe('work counts, which gate CI (QA-33, NFR-04)', () => {
  it('over n and 10n reports, the scans equal the pigeon reports with a comment, and a re-draw scans none', () => {
    for (const n of [120, 1200]) {
      const { scope, commented } = generated(n)
      let before = __allWhiteScanCountForTests()
      allWhitePigeonReports(scope)
      expect(__allWhiteScanCountForTests() - before).toBe(commented)
      before = __allWhiteScanCountForTests()
      allWhitePigeonReports(scope)
      expect(__allWhiteScanCountForTests() - before).toBe(0)
    }
  })
  it('a subset already judged scans none; a subset never judged scans exactly its own commented pigeon rows', () => {
    const { scope } = generated(300)
    allWhitePigeonReports(scope)
    let before = __allWhiteScanCountForTests()
    allWhitePigeonReports(scope.slice(40, 200))
    expect(__allWhiteScanCountForTests() - before).toBe(0)
    const fresh = generated(90)
    before = __allWhiteScanCountForTests()
    allWhitePigeonReports(fresh.scope.slice(0, 60))
    const own = fresh.scope.slice(0, 60).filter(o => o.scientificName === 'Columba livia' && o.speciesComments !== '').length
    expect(__allWhiteScanCountForTests() - before).toBe(own)
  })
  it('the partition property (FR-16): any partition\u0027s counted parts sum to the whole', () => {
    const { scope } = generated(500)
    const whole = allWhitePigeonReports(scope).length
    expect(whole).toBeGreaterThan(0)
    for (const keyOf of [(o: ObservationEntry) => o.commonName, (o: ObservationEntry) => Number(o.submissionId.slice(1)) % 3]) {
      const parts = new Map<unknown, ObservationEntry[]>()
      for (const o of scope) { const k = keyOf(o); parts.set(k, [...(parts.get(k) ?? []), o]) }
      let sum = 0
      for (const part of parts.values()) sum += allWhitePigeonReports(part).length
      expect(sum).toBe(whole)
    }
  })
})

describe('the parsed backup (QA-01: the key reads no common name)', () => {
  const HEADER = 'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers'
  const line = (id: string, com: string, sci: string, comment: string) =>
    `${id},${com},${sci},1,3,US-OR,Alpha,L1,Harbor wall,45.5,-122.6,2025-05-0${id.length % 9},8:00 AM,Traveling,30,1,1,,1,,"${comment}",,`
  const csv = (names: readonly [string, string]) => [
    HEADER,
    line('S1', names[0], 'Columba livia', 'All white, with the flock.'),
    line('S2', names[1], 'Columba livia (Feral Pigeon)', 'A white pigeon again.'),
    line('S3', names[1], 'Columba livia (Feral Pigeon)', 'Mostly white bird.'),
    line('S4', 'Rock Pigeon', 'Columba palumbus', 'Albino, surely.'),
    line('S5', 'Great Egret', 'Ardea alba', 'All white, of course.'),
  ].join('\n')

  it('pigeon rows under non-English names give the same figure as under English names', () => {
    const english = parseEbirdObservations(csv(['Rock Pigeon', 'Rock Pigeon (Feral Pigeon)']))
    const french = parseEbirdObservations(csv(['Pigeon biset', 'Pigeon biset (forme domestique)']))
    expect(english).toHaveLength(5)
    expect(allWhitePigeonReports(english)).toHaveLength(2)
    expect(allWhitePigeonReports(french)).toHaveLength(2)
  })
})

// -- Timing, local only (schema 14.3) ----------------------------------------------

describe.skipIf(SKIP_LOCAL_ONLY_TIMING)(`the all-counted pass sorts in n log n ${LOCAL_ONLY}`, () => {
  it('a CPU quotient over 2,000 and 20,000 counted reports stays under 2 x ratio x log2(large) / log2(small)', () => {
    const SMALL = 2_000, LARGE = 20_000, ROUNDS = 7
    // A distinct set of fresh entries per call, so the verdict memo never answers.
    const pool = (n: number) => Array.from({ length: ROUNDS + 1 }, () =>
      Array.from({ length: n }, (_, k) => rep({ date: `2025-0${(k % 9) + 1}-1${k % 10}`, speciesComments: 'One all white bird.' })))
    const small = pool(SMALL), large = pool(LARGE)
    let si = 0, li = 0
    const t = bestPerCallCpuMs([
      () => allWhitePigeonReports(small[si++]),
      () => allWhitePigeonReports(large[li++]),
    ], { rounds: ROUNDS, minSampleMs: 0 })
    const limit = 2 * (LARGE / SMALL) * Math.log2(LARGE) / Math.log2(SMALL)
    const quotient = t.perCall[1] / Math.max(t.perCall[0], 0.05)
    expect(quotient, `raw ${t.perCall[1] / t.perCall[0]}`).toBeLessThan(limit)
  }, 60_000)
})

// -- Source rows (schema 14.1) -------------------------------------------------------

const MODULE = readFileSync(fileURLToPath(new URL('./allWhitePigeon.ts', import.meta.url)), 'utf8')
const SUITE = readFileSync(fileURLToPath(new URL('./allWhitePigeon.test.ts', import.meta.url)), 'utf8')

/** Remove comments and the contents of string literals, tracking quote state. */
function codeOnly(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const c = src[i], d = src[i + 1]
    if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (c === '/' && d === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue }
    if (c === '\'' || c === '"' || c === '`') {
      out += c; i++
      while (i < src.length && src[i] !== c) { if (src[i] === '\\') i++; i++ }
      out += c; i++
      continue
    }
    out += c; i++
  }
  return out
}

describe('source rows', () => {
  it('the strip is proven on a planted sample', () => {
    const planted = "const a = 'x // indexOf'\n// split here\n/* toLowerCase */ const b = a.length"
    const code = codeOnly(planted)
    expect(code).not.toMatch(/indexOf|split|toLowerCase/)
    expect(code).toContain('const b = a.length')
    expect(code).toContain("''")
  })
  it('the module holds no character above 0x7F, and neither does this suite', () => {
    const above = (s: string) => [...s].filter(ch => ch.charCodeAt(0) > 0x7f).length
    expect(above(MODULE)).toBe(0)
    expect(above(SUITE)).toBe(0)
  })
  it('the module holds no regex (no slash at all in its code) and no RegExp', () => {
    const code = codeOnly(MODULE)
    expect(code).not.toContain('/')
    expect(code).not.toMatch(/\bRegExp\b/)
  })
  it('the module calls no native search, slice or case mapping', () => {
    const code = codeOnly(MODULE)
    for (const name of ['indexOf', 'lastIndexOf', 'includes', 'search', 'split', 'match', 'replace', 'slice',
      'substring', 'substr', 'toLowerCase', 'toUpperCase', 'normalize', 'localeCompare']) {
      expect(code, name).not.toMatch(new RegExp(`\\b${name}\\b`))
    }
  })
  it('the word table is a Map read with get, never an object lookup', () => {
    // An object literal would answer every inherited member name with no class
    // bits, which changes no answer today, so no behavior row can see that
    // mutation: this row is what pins it.
    const code = codeOnly(MODULE)
    expect(code).toContain('new Map<string, number>()')
    expect(code).toContain('WORD_CLASS.get(key)')
  })
  it('the module imports no React, I/O, transport, storage or exotic-provenance module', () => {
    const imports = [...MODULE.matchAll(/^import .* from '([^']+)'/gm)].map(m => m[1])
    expect(imports).toEqual(['../types', './lifeLists'])
  })
})
