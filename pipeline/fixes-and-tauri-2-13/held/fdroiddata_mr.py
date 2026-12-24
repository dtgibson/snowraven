#!/usr/bin/env python3
"""Make the fdroiddata recipe for the 1.0.88 merge request. Local files only; sends nothing.

    curl -fsS https://gitlab.com/fdroid/fdroiddata/-/raw/master/metadata/com.dtgibson.snowraven.yml -o <scratch>/now.yml
    python3 -I pipeline/fixes-and-tauri-2-13/held/fdroiddata_mr.py <scratch>/now.yml <scratch>/com.dtgibson.snowraven.yml

Run it after set_recipe_commit.py: the three 1.0.88 entries are taken from the in-repo recipe.
It handles both cases: the bot has not added 1.0.88 yet (the entries are appended), or it has,
with the old CLI line (those entries are replaced). Older entries are never changed.
"""
import difflib
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
RECIPE = ROOT / 'pipeline/android-release/fdroid/com.dtgibson.snowraven.yml'
V, CODES = '1.0.88', ['10000881', '10000882', '10000884']


def fail(msg):
    print(f'REFUSED: {msg}')
    sys.exit(1)


def parts(text):
    m = re.search(r'^Builds:\n', text, flags=re.M)
    end = re.search(r'^(?=[A-Za-z])', text[m.end():], flags=re.M)
    body = text[m.end():m.end() + end.start()]
    entries = [e.rstrip('\n') for e in re.split(r'(?=^  - versionName: )', body, flags=re.M) if e.strip()]
    return text[:m.end()], entries, text[m.end() + end.start():]


def main():
    if len(sys.argv) != 3:
        fail('give the downloaded recipe and an output path')
    src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    if src.resolve() == dst.resolve() or ROOT in dst.resolve().parents:
        fail('write the output to a scratch folder outside the repository')
    ours_head, ours, ours_tail = parts(RECIPE.read_text(encoding='utf8'))
    if [re.search(r'versionCode: (\d+)', e).group(1) for e in ours] != CODES or not all(f'versionName: {V}\n' in e for e in ours):
        fail(f'the in-repo recipe does not hold the three {V} entries')
    if not all('tauri-cli --version 2.13.1 --locked' in e for e in ours):
        fail('an in-repo entry does not install Tauri CLI 2.13.1')
    commit = set(re.findall(r'commit: ([0-9a-f]{40})\n', '\n'.join(ours)))
    if len(commit) != 1:
        fail('the in-repo entries do not name one commit')
    conf = subprocess.run(['git', '-C', str(ROOT), 'show', f'{commit.copy().pop()}:src-tauri/tauri.conf.json'], capture_output=True, text=True)
    if f'"version": "{V}"' not in conf.stdout:
        fail(f'the entries name a commit that is not {V}: run set_recipe_commit.py first')
    before = src.read_text(encoding='utf8')
    head, entries, tail = parts(before)
    if head != ours_head:
        fail('fdroiddata changed the header since it was compared: read the difference by hand')
    kept = [e for e in entries if f'versionName: {V}\n' not in e]
    print('the bot has already added 1.0.88: its entries are replaced' if len(kept) != len(entries) else '1.0.88 is not there yet: the entries are appended')
    tail = re.sub(r'^CurrentVersion: .*$', f'CurrentVersion: {V}', tail, flags=re.M)
    tail = re.sub(r'^CurrentVersionCode: .*$', f'CurrentVersionCode: {CODES[-1]}', tail, flags=re.M)
    if tail != ours_tail:
        fail('the lines after Builds differ from the in-repo recipe: read the difference by hand')
    after = head + '\n\n'.join(kept + ours) + '\n\n' + tail
    print(''.join(difflib.unified_diff(before.splitlines(True), after.splitlines(True), 'a/metadata/com.dtgibson.snowraven.yml', 'b/metadata/com.dtgibson.snowraven.yml')))
    dst.write_text(after, encoding='utf8')
    print(f'wrote {dst.name}. Nothing was sent to GitLab.')


main()
