#!/usr/bin/env python3
"""Point the in-repo F-Droid recipe's three 1.0.86 build entries at the release commit.

Usage, from the repository root, after the release commit exists:

    python3 -I pipeline/spuh-and-slash-reports/held/set_recipe_commit.py <full 40-character release commit>

It refuses unless the recipe's three build entries are 1.0.86 with codes
10000861, 10000862 and 10000864, all three name the same previous commit,
the new value is a 40-character hex id that git knows as a commit whose
src-tauri/tauri.conf.json reads 1.0.86 / 1000086, and the new value differs
from the old one. It rewrites only those three lines. Run again with the same
id, it reports that nothing is left to do. The commit that carries the change
is `fix(fdroid): the recipe names v1.0.86's commit`, as at 1.0.84 and 1.0.85.
"""
import json
import pathlib
import re
import subprocess
import sys

RECIPE = pathlib.Path('pipeline/android-release/fdroid/com.dtgibson.snowraven.yml')
WANT = [('1.0.86', '10000861'), ('1.0.86', '10000862'), ('1.0.86', '10000864')]


def fail(msg):
    print(f'REFUSED: {msg}')
    sys.exit(1)


def main():
    if len(sys.argv) != 2:
        fail('give exactly one argument, the release commit id')
    new = sys.argv[1].strip()
    if not re.fullmatch(r'[0-9a-f]{40}', new):
        fail('the release commit must be a full 40-character lowercase hex id')
    kind = subprocess.run(['git', 'cat-file', '-t', new], capture_output=True, text=True)
    if kind.returncode != 0 or kind.stdout.strip() != 'commit':
        fail('git does not know that id as a commit')
    conf = subprocess.run(['git', 'show', f'{new}:src-tauri/tauri.conf.json'], capture_output=True, text=True)
    if conf.returncode != 0:
        fail('the commit has no src-tauri/tauri.conf.json')
    c = json.loads(conf.stdout)
    if c.get('version') != '1.0.86' or c.get('bundle', {}).get('android', {}).get('versionCode') != 1000086:
        fail('the commit is not the 1.0.86 release commit (tauri.conf.json does not read 1.0.86 / 1000086)')

    text = RECIPE.read_text()
    entries = re.findall(r'- versionName: (\S+)\n\s+versionCode: (\d+)\n\s+commit: ([0-9a-f]{40})\n', text)
    if [(n, v) for n, v, _ in entries] != WANT:
        fail(f'the recipe build entries are {[(n, v) for n, v, _ in entries]}, expected {WANT}')
    olds = {c for _, _, c in entries}
    if len(olds) != 1:
        fail('the three entries name different commits')
    old = olds.pop()
    if old == new:
        print(f'nothing to do: all three entries already name {new}')
        return
    if text.count(f'commit: {old}\n') != 3:
        fail('the previous commit id appears other than exactly three times as a commit line')
    RECIPE.write_text(text.replace(f'commit: {old}\n', f'commit: {new}\n'))
    print(f'the three 1.0.86 entries now name {new} (were {old[:8]})')


if __name__ == '__main__':
    main()
