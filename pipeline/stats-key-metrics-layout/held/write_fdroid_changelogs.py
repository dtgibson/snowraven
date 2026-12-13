#!/usr/bin/env python3
"""Write the 1.0.85 F-Droid changelog set into a repository tree (held copy).

Usage, run with -I from anywhere:

    python3 -I write_fdroid_changelogs.py <repo-root> <A|B|"your own sentence">

A and B are the two sentences proposed for the user in
`whats-new/proposed.txt`. Any other argument is taken as the approved
sentence itself, word for word.

It writes four files: the three per-processor changelogs
(fastlane/metadata/android/en-US/changelogs/10000851.txt, 10000852.txt and
10000854.txt, each the sentence and one newline) and their guard,
frontend/src/lib/statsTilesWhatsNew1085PublishedClaims.test.ts, which pins
the sentence as a literal.

It checks everything before it writes anything, and writes nothing unless:
the tree's src-tauri/tauri.conf.json carries version code 1000085 (the
bump), the sentence is one sentence of printable ASCII ending in a period,
at most 499 characters (500 with the newline), with no em dash, and every
target file is absent or already holds exactly what it would write. A tree
that already has the set is reported and left alone, so it is safe to re-run.
"""
import json
import pathlib
import sys

VERSION_CODE = 1000085
CODES = [10 * VERSION_CODE + n for n in (1, 2, 4)]
DIR = 'fastlane/metadata/android/en-US/changelogs'
GUARD = 'frontend/src/lib/statsTilesWhatsNew1085PublishedClaims.test.ts'
PROPOSED = {
    'A': 'The stat tiles on Statistics now fill their boxes at every window size.',
    'B': "Statistics' stat tiles now fill their boxes.",
}

GUARD_TEMPLATE = """// The 1.0.85 F-Droid changelog files (stats-key-metrics-layout, held copy).
// The same sentence is the App Store What's New for 1.0.85, which is written to
// App Store Connect and not to the repository, so no row here reads it.
//
// WHY A SEPARATE FILE. Published copy waits for the user's yes, and a held
// item's guard rows live in a file the run does not otherwise edit, so the
// text, its three files and these rows land as one unit. The shape of every
// release's changelogs is fastlaneMetadata.test.ts's; this file holds only
// this release's words, pins version code 1000085 and names its release,
// never "the current version". The text is a literal here, not read from the
// held file: a row that imports the text it checks proves delivery, never
// content.
/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const at = (p: string) => new URL(`../../../${p}`, import.meta.url)

/** 1.0.85: `major * 1e6 + minor * 1e3 + patch`. */
const VERSION_CODE = 1000085
const DIR = 'fastlane/metadata/android/en-US/changelogs'
const CODES = [1, 2, 4].map(n => 10 * VERSION_CODE + n)
const TEXT = __TEXT__
const EM_DASH = '\\u2014'

describe('the 1.0.85 F-Droid changelog files', () => {
  it('each per-processor file holds the text and one newline, byte for byte', () => {
    for (const code of CODES) {
      expect(readFileSync(at(`${DIR}/${code}.txt`), 'utf8'), `${code}.txt`).toBe(`${TEXT}\\n`)
    }
  })

  it('there is no file under the unsplit version code', () => {
    expect(existsSync(at(`${DIR}/${VERSION_CODE}.txt`))).toBe(false)
  })

  it('is the gist: one sentence, ASCII, no em dash, within the F-Droid limit', () => {
    expect(TEXT.length + 1).toBeLessThanOrEqual(500)
    expect(TEXT.split(/(?<=\\.)\\s+/).filter(s => s.length > 0)).toHaveLength(1)
    expect(TEXT.includes(EM_DASH)).toBe(false)
    for (let i = 0; i < TEXT.length; i++) expect(TEXT.charCodeAt(i), `character ${i}`).toBeLessThan(0x80)
  })
})
"""


def ts_literal(text: str) -> str:
    # A single-quoted TypeScript string; the sentence is printable ASCII.
    return "'" + text.replace('\\', '\\\\').replace("'", "\\'") + "'"


def fail(msg: str) -> None:
    print(f'write_fdroid_changelogs: {msg}; nothing written', file=sys.stderr)
    sys.exit(1)


def main() -> None:
    if len(sys.argv) != 3:
        fail('usage: write_fdroid_changelogs.py <repo-root> <A|B|"sentence">')
    root = pathlib.Path(sys.argv[1]).resolve()
    text = PROPOSED.get(sys.argv[2], sys.argv[2])

    conf = json.loads((root / 'src-tauri/tauri.conf.json').read_text(encoding='utf-8'))
    code = conf.get('bundle', {}).get('android', {}).get('versionCode')
    if code != VERSION_CODE:
        fail(f'tauri.conf.json carries version code {code}, not {VERSION_CODE} (apply the bump first)')
    if not text or any(not (0x20 <= ord(c) < 0x7f) for c in text):
        fail('the sentence is empty or holds a character outside printable ASCII')
    if '\u2014' in text:
        fail('the sentence holds an em dash')
    if len(text) + 1 > 500:
        fail(f'the sentence is {len(text)} characters; the file would pass F-Droid\'s 500')
    if not text.endswith('.') or len([s for s in text.split('. ') if s]) != 1:
        fail('the sentence is not one sentence ending in a period')

    files = {f'{DIR}/{c}.txt': text + '\n' for c in CODES}
    files[GUARD] = GUARD_TEMPLATE.replace('__TEXT__', ts_literal(text))
    if (root / f'{DIR}/{VERSION_CODE}.txt').exists():
        fail(f'{DIR}/{VERSION_CODE}.txt exists under the unsplit code')

    todo = {}
    for rel, body in files.items():
        p = root / rel
        if p.exists():
            if p.read_text(encoding='utf-8') != body:
                fail(f'{rel} exists with other content')
        else:
            todo[rel] = body
    if not todo:
        print(f'already in place: {len(files)} files, {len(text)} characters')
        return
    for rel, body in todo.items():
        (root / rel).parent.mkdir(parents=True, exist_ok=True)
        (root / rel).write_text(body, encoding='utf-8')
    print(f'wrote {len(todo)} of {len(files)} files; sentence {len(text)} characters')


if __name__ == '__main__':
    main()
