#!/usr/bin/env python3
"""Apply held first-run-setup-flow passages by exact text, all or none.

usage: apply_edits.py [--check] <repo-root> <edits.json> <id> [<id> ...]

Each id in edits.json names exact replacements (an old text that must occur
exactly once, and the new text that takes its place) and new files to copy in.
An id is APPLIED when every new text occurs exactly once and every new file is
in place byte for byte; it is PENDING when every old text occurs exactly once,
no new text occurs, and no new file exists. Anything else is a conflict, and
then nothing is written. Already-applied ids are reported and left alone, so a
second run changes nothing and says so.

Replacements are by text, not by line, because two held passages (P2 and P3)
sit in the same paragraph of the same line in both policy files, where line
patches cannot be applied in any order. An id marked requires_flip is refused
unless the tree's Android location switch is branch A, and one marked
requires_version_code unless tauri.conf.json carries that Android version code.
"""
import json
import os
import sys

FLIP_LINE = "export const ANDROID_LOCATION_BRANCH: 'A' | 'B' = 'A'"
FLIP_FILE = 'frontend/src/lib/androidLocation.ts'
CONF_FILE = 'src-tauri/tauri.conf.json'


def main(argv):
    check = False
    if argv and argv[0] == '--check':
        check = True
        argv = argv[1:]
    if len(argv) < 3:
        print(__doc__.strip().splitlines()[2])
        return 2
    repo, spec_path, ids = argv[0], argv[1], argv[2:]
    held = os.path.dirname(os.path.dirname(os.path.abspath(spec_path)))
    with open(spec_path, encoding='utf-8') as f:
        spec = json.load(f)
    unknown = [i for i in ids if i not in spec]
    if unknown:
        print('refused: unknown id ' + ', '.join(unknown) + '; nothing changed')
        return 1

    def read(rel):
        p = os.path.join(repo, rel)
        if not os.path.isfile(p):
            return None
        with open(p, encoding='utf-8', newline='') as f:
            return f.read()

    problems = []
    states = {}
    for i in ids:
        entry = spec[i]
        edits_state = []
        for e in entry.get('edits', []):
            text = read(e['file'])
            if text is None:
                problems.append(f'{i}: {e["file"]} is missing')
                continue
            n_old, n_new = text.count(e['old']), text.count(e['new'])
            if n_new == 1:
                edits_state.append('applied')
            elif n_new == 0 and n_old == 1:
                edits_state.append('pending')
            else:
                problems.append(f'{i}: {e["file"]}: old text found {n_old} times, new text {n_new} times')
        for nf in entry.get('files', []):
            have = read(nf['path'])
            with open(os.path.join(held, nf['src']), encoding='utf-8', newline='') as f:
                want = f.read()
            if have is None:
                edits_state.append('pending')
            elif have == want:
                edits_state.append('applied')
            else:
                problems.append(f'{i}: {nf["path"]} exists with other content')
        if set(edits_state) == {'applied'}:
            states[i] = 'applied'
        elif set(edits_state) == {'pending'}:
            states[i] = 'pending'
        elif edits_state:
            problems.append(f'{i}: partly applied')
        if entry.get('requires_flip') and states.get(i) == 'pending':
            flip = read(FLIP_FILE) or ''
            if FLIP_LINE not in flip:
                problems.append(f'{i}: names the Android app, so it waits for the Android location group (branch A not in force in this tree)')
        want_code = entry.get('requires_version_code')
        if want_code is not None and states.get(i) == 'pending':
            try:
                code = json.loads(read(CONF_FILE) or '{}')['bundle']['android']['versionCode']
            except (KeyError, TypeError, ValueError):
                code = None
            if code != want_code:
                problems.append(f'{i}: lands with the version bump, in the commit that sets versionCode {want_code} '
                                f'(this tree has {code}); before it, fastlaneMetadata.test.ts finds changelogs for the next code')

    if problems:
        print('refused; nothing changed:')
        for p in problems:
            print('  ' + p)
        return 1

    for i in ids:
        print(f'{states[i].upper():8} {i}')
    pending = [i for i in ids if states[i] == 'pending']
    if check:
        return 0
    if not pending:
        print('every passage named is already in this tree; nothing changed')
        return 0

    # Build every new file in memory first; write only once all succeed.
    out = {}
    for i in pending:
        for e in spec[i].get('edits', []):
            text = out.get(e['file'], read(e['file']))
            if text.count(e['old']) != 1:
                print(f'refused; nothing changed: {i}: {e["file"]}: old text not found once after the earlier edits')
                return 1
            out[e['file']] = text.replace(e['old'], e['new'])
        for nf in spec[i].get('files', []):
            with open(os.path.join(held, nf['src']), encoding='utf-8', newline='') as f:
                out[nf['path']] = f.read()
    for rel, text in out.items():
        p = os.path.join(repo, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8', newline='') as f:
            f.write(text)
    print('applied: ' + ', '.join(pending))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
