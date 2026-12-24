#!/usr/bin/env python3
"""Write the 1.0.88 version set. Default: print the diff and write nothing.

From the repository root, on the merged tree (after 1.0.87 is in this branch):

    python3 -I pipeline/fixes-and-tauri-2-13/held/bump.py 1.0.88 --date YYYY-MM-DD
    python3 -I pipeline/fixes-and-tauri-2-13/held/bump.py 1.0.88 --date YYYY-MM-DD --really

--really writes published copy (the website stamp and the three F-Droid changelogs), so the
orchestrator runs it, after the user's yes to the text in whats-new.txt and changelog-entry.md.
The previous version is read from the tree. Every edit is worked out in memory first; one target
that does not look as expected stops the run before anything is written.
"""
import argparse
import difflib
import json
import pathlib
import re
import sys

HELD = pathlib.Path(__file__).resolve().parent
ROOT = HELD.parents[2]
RECIPE = 'pipeline/android-release/fdroid/com.dtgibson.snowraven.yml'
GUARD = 'frontend/src/lib/tabsOpenAtTopWhatsNew1088PublishedClaims.test.ts'
EM_DASH = '\u2014'
out = {}


def fail(msg):
    print(f'REFUSED: {msg}')
    sys.exit(1)


def read(rel):
    return out.get(rel) or (ROOT / rel).read_text(encoding='utf8')


def sub(rel, pattern, repl, count):
    text, n = re.subn(pattern, repl, read(rel), flags=re.M)
    if n != count:
        fail(f'{rel}: expected {count} match(es) of {pattern!r}, found {n}')
    out[rel] = text


def key(v):
    return tuple(int(x) for x in v.split('.'))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('version')
    p.add_argument('--date', required=True)
    p.add_argument('--really', action='store_true')
    a = p.parse_args()
    if a.version != '1.0.88':
        fail('this kit holds 1.0.88 text only (whats-new.txt, changelog-entry.md, the guard)')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', a.date):
        fail('--date must be YYYY-MM-DD')
    new, old = a.version, json.loads(read('frontend/package.json'))['version']
    if key(old) >= key(new):
        fail(f'the tree already reads {old}')
    if old != '1.0.87':
        fail(f'the tree reads {old}, not 1.0.87: merge origin/main first')
    o = re.escape(old)
    major, minor, patch = key(new)
    code = major * 1000000 + minor * 1000 + patch
    codes = [10 * code + n for n in (1, 2, 4)]

    text = (HELD / 'whats-new.txt').read_text(encoding='utf8')
    line = text[:-1]
    if not text.endswith('\n') or '\n' in line or len(text) > 500 or not line.isascii() or '"' in line:
        fail('whats-new.txt must be one ASCII line of at most 500 characters with one newline')
    entry = (HELD / 'changelog-entry.md').read_text(encoding='utf8').replace('__DATE__', a.date)
    if EM_DASH in entry or not entry.startswith(f'## [{new}] - {a.date}\n'):
        fail('changelog-entry.md has an em dash or the wrong heading')

    sub('frontend/package.json', rf'^  "version": "{o}"', f'  "version": "{new}"', 1)
    lock = read('frontend/package-lock.json')
    head, rest = lock[:600], lock[600:]
    if head.count(f'"version": "{old}"') != 2:
        fail('frontend/package-lock.json: expected the version twice at the top')
    out['frontend/package-lock.json'] = head.replace(f'"version": "{old}"', f'"version": "{new}"') + rest
    sub('src-tauri/tauri.conf.json', rf'^  "version": "{o}"', f'  "version": "{new}"', 1)
    sub('src-tauri/tauri.conf.json', r'"versionCode": \d+', f'"versionCode": {code}', 1)
    sub('website/index.html', rf'aria-label="Version {o}">v{o}<', f'aria-label="Version {new}">v{new}<', 1)
    sub('website/index.html', rf'(class="footer-version">SnowRaven )v{o} ', rf'\g<1>v{new} ', 1)
    log = read('CHANGELOG.md')
    if log.count(f'## [{old}]') != 1 or f'## [{new}]' in log:
        fail('CHANGELOG.md: the previous entry is not there exactly once, or the new one already is')
    out['CHANGELOG.md'] = log.replace(f'## [{old}]', f'{entry.rstrip()}\n\n## [{old}]')

    for c in codes:
        out[f'fastlane/metadata/android/en-US/changelogs/{c}.txt'] = text
    out[GUARD] = (HELD / 'whats-new-guard.test.ts.in').read_text(encoding='utf8').replace('__WHATS_NEW_TEXT__', line)

    pins = dict(re.findall(r'^([A-Z_]+)=(\S+)$', read('scripts/android/toolchain.env'), flags=re.M))
    sub(RECIPE, rf'^(  - versionName: ){o}$', rf'\g<1>{new}', 3)
    for c in codes:
        suffix = str(c)[-1]
        sub(RECIPE, rf'^(    versionCode: )\d+{suffix}$', rf'\g<1>{c}', 1)
    sub(RECIPE, r'^(      - cargo install tauri-cli --version )\S+( --locked)$', rf'\g<1>{pins["TAURI_CLI_VERSION"]}\g<2>', 3)
    sub(RECIPE, rf'^CurrentVersion: {o}$', f'CurrentVersion: {new}', 1)
    sub(RECIPE, r'^CurrentVersionCode: \d+$', f'CurrentVersionCode: {codes[-1]}', 1)

    app, widget = 'src-tauri/gen/apple/snowraven_iOS/Info.plist', 'src-tauri/gen/apple/snowraven_widgets/Info.plist'
    sub(app, r'(<key>CFBundleShortVersionString</key>\s*<string>)\d+\.\d+\.\d+(</string>)', rf'\g<1>{new}\g<2>', 1)
    for f in (app, widget):
        sub(f, r'(<key>CFBundleVersion</key>\s*<string>)\d+\.\d+\.\d+\.\d+(</string>)', rf'\g<1>{new}.1\g<2>', 1)

    for rel, after in out.items():
        path = ROOT / rel
        before = path.read_text(encoding='utf8') if path.exists() else ''
        print(''.join(difflib.unified_diff(before.splitlines(True), after.splitlines(True), f'a/{rel}', f'b/{rel}', n=1)), end='')
    print(f'\n{old} -> {new}, versionCode {code}, F-Droid codes {codes}, {len(out)} files.')
    if not a.really:
        print('DRY RUN: nothing written. Add --really to write.')
        return
    for rel, after in out.items():
        (ROOT / rel).write_text(after, encoding='utf8')
    print('Written. The recipe still names the previous commit: set_recipe_commit.py follows the release commit.')


main()
