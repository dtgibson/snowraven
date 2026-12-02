#!/usr/bin/env bash
# bump-1.0.83.sh: the 1.0.83 version set for family-tree-unseen-branches (the
# always-readable tree, D-112 to D-114). On the App Store 1.0.83 carries 1.0.79,
# 1.0.80, 1.0.81 and 1.0.82. Nothing here pushes, tags or uploads.
#
#     bash pipeline/family-tree-unseen-branches/bump-1.0.83.sh check
#     CI_FIX_LINE='<one sentence>|none' INCLUDE_LINES='<keys>|none' RELEASE_DATE=YYYY-MM-DD \
#       bash pipeline/family-tree-unseen-branches/bump-1.0.83.sh apply version whatsnew ios-stamp
#     bash pipeline/family-tree-unseen-branches/bump-1.0.83.sh commit <40-hex release commit>
#     bash pipeline/family-tree-unseen-branches/bump-1.0.83.sh redate YYYY-MM-DD
#
# Groups, each applied all or nothing, from held-1.0.83/:
#   version    frontend/package.json and its lockfile's two version fields,
#              src-tauri/tauri.conf.json (1.0.83, bundle.android.versionCode 1000083),
#              CHANGELOG.md (held-1.0.83/changelog-1.0.83.md under "## [1.0.83] - <date>",
#              the date RELEASE_DATE or today), the website version pill, its aria-label
#              and the footer line (nothing else on the website), and the in-repo F-Droid
#              recipe (three Builds entries, CurrentVersion, CurrentVersionCode 10000834;
#              its three `commit:` lines stay on 1.0.82's commit until `commit` moves them).
#              The held entry has two kinds of line this group resolves, both required:
#                {{CI_FIX_LINE}}   replaced by "- $CI_FIX_LINE", or dropped with CI_FIX_LINE=none.
#                {{IF <key>}}- ... kept (marker removed) when <key> is in INCLUDE_LINES, a
#                                  comma list, else dropped; INCLUDE_LINES=none drops all.
#              The keys are the fixes the pass may or may not land: outline-arrow,
#              outline-find and zoom-readout.
#   whatsnew   PUBLISHED, approved (D-114). fastlane/.../changelogs/10000831.txt,
#              10000832.txt and 10000834.txt, each held-1.0.83/whats-new-fdroid.txt byte
#              for byte (none under the unsplit 1000083), and the guard
#              familyTreeReadableWhatsNew1083PublishedClaims.test.ts. Needs `version`.
#   ios-stamp  src-tauri/gen/apple/snowraven_iOS/Info.plist to 1.0.83 (1.0.83.1) and
#              snowraven_widgets/Info.plist's CFBundleVersion to 1.0.83.1, the values
#              `tauri ios build --build-number 1` writes, so the archive leaves the tree
#              clean. Needs `version` (iosSceneManifest.test.ts refuses a plist that
#              leads the app version).
# Mode `commit <sha>` moves the recipe's three `commit:` lines to the release commit,
# once that commit exists: it refuses a sha that is not a commit of this repository
# whose tauri.conf.json and recipe already name 1.0.83.
# The App Store What's New for 1.0.83 is held-1.0.83/copy.md item 2 and is written into
# App Store Connect at the submission, after the user's iPhone check, never by this script.
#
# Refuses, changing nothing, when: a held text fails its stated facts or disagrees with
# its guard's literal; a requested group is partly applied; a group's starting file is
# not what this script expects; a dependency is missing; or CI_FIX_LINE or
# INCLUDE_LINES is unset or malformed. Every check runs before the first write, the
# result is re-checked in memory (each applied group must then read "applied"), and
# each file is replaced atomically. A run with nothing left to do exits 3.
# BUMP_ROOT=<dir> runs it against a copy of the repository instead.
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=${BUMP_ROOT:-$(cd "$HERE/../.." && pwd)}
MODE=${1:-check}
if [ "$#" -gt 0 ]; then shift; fi
SNAP=$(mktemp -d "${TMPDIR:-/tmp}/bump-1.0.83.XXXXXX")
trap 'rm -rf "$SNAP"' EXIT

echo "bump-1.0.83: root $ROOT, mode $MODE${*:+ $*}"

python3 -I - "$ROOT" "$HERE" "$MODE" "${RELEASE_DATE:-}" "${CI_FIX_LINE-__unset__}" "${INCLUDE_LINES-__unset__}" "$SNAP" "$@" <<'PY'
import datetime
import hashlib
import itertools
import json
import os
import re
import subprocess
import sys

ROOT, HERE, MODE, RELEASE_DATE, CI_FIX_LINE, INCLUDE_LINES, SNAP, *ARGS = sys.argv[1:]
NEW, PREV = '1.0.83', '1.0.82'
NEW_CODE, PREV_CODE = 1000083, 1000082
ABI = (1, 2, 4)
GROUPS = ('version', 'whatsnew', 'ios-stamp')
COND_KEYS = ('outline-arrow', 'outline-find', 'zoom-readout')
HELD = 'held-1.0.83'

PKG, LOCK, CONF = 'frontend/package.json', 'frontend/package-lock.json', 'src-tauri/tauri.conf.json'
LOG, SITE = 'CHANGELOG.md', 'website/index.html'
RECIPE = 'pipeline/android-release/fdroid/com.dtgibson.snowraven.yml'
LANE = 'fastlane/metadata/android/en-US/changelogs'
LIB = 'frontend/src/lib'
WN_GUARD = 'familyTreeReadableWhatsNew1083PublishedClaims.test.ts'
APP_PLIST = 'src-tauri/gen/apple/snowraven_iOS/Info.plist'
WIDGET_PLIST = 'src-tauri/gen/apple/snowraven_widgets/Info.plist'
EM_DASH = '\u2014'
MID_DOT = '\u00b7'
PLACEHOLDER = '{{CI_FIX_LINE}}\n'
COND_RE = re.compile(r'^\{\{IF ([a-z-]+)\}\}(- [^\n]+\n)$')


def refuse(msg, code=2):
    print(f'REFUSED: {msg}')
    print('Nothing was changed.')
    sys.exit(code)


def disk(p, base=None):
    full = os.path.join(base or ROOT, p)
    if not os.path.lexists(full):
        return None
    if os.path.islink(full) or not os.path.isfile(full):
        refuse(f'{p} is not a regular file')
    with open(full, 'rb') as f:
        return f.read()


def held_bytes(name):
    b = disk(f'{HELD}/{name}', HERE)
    if b is None:
        refuse(f'held file {HELD}/{name} is missing')
    return b


def held_text(name):
    return held_bytes(name).decode('utf-8')


OVERLAY = {}


def get(p):
    return OVERLAY[p] if p in OVERLAY else disk(p)


def gett(p):
    b = get(p)
    return None if b is None else b.decode('utf-8')


# --- The held texts and their stated facts ------------------------------------
copy = held_text('copy.md').split('\n')


def quoted_after(prefix):
    i = next((k for k, l in enumerate(copy) if l.startswith(prefix)), None)
    if i is None:
        refuse(f'{HELD}/copy.md has no line starting {prefix!r}')
    for l in copy[i + 1:]:
        if l.startswith('## '):
            break
        if l.startswith('> '):
            return l[2:]
    refuse(f'{HELD}/copy.md has no quoted line after {prefix!r}')


WN = quoted_after('Text:')
WN_STORE = quoted_after('Text for the App Store:')
for name, t in (("the F-Droid text", WN), ("the App Store What's New", WN_STORE)):
    if not t or t != t.strip() or EM_DASH in t or '\r' in t or any(ord(c) > 0x7f for c in t):
        refuse(f'{name} is empty, has edge spaces, an em dash, a carriage return or a non-ASCII character')
wn_bytes = (WN + '\n').encode('utf-8')
wn_sha = hashlib.sha256(wn_bytes).hexdigest()
joined = '\n'.join(copy)
stated_sha = re.search(r"SHA-256 of each file's exact bytes: `([0-9a-f]{64})`", joined)
stated_chars = re.search(r'^- (\d+) characters, under the 500', joined, flags=re.M)
if not stated_sha or stated_sha.group(1) != wn_sha:
    refuse(f'the F-Droid file bytes hash to {wn_sha}, not the SHA-256 {HELD}/copy.md states')
if not stated_chars or int(stated_chars.group(1)) != len(WN):
    refuse(f'the F-Droid text is {len(WN)} characters, not the count {HELD}/copy.md states')
if held_bytes('whats-new-fdroid.txt') != wn_bytes:
    refuse(f"{HELD}/whats-new-fdroid.txt is not {HELD}/copy.md's F-Droid text plus one newline")
wn_guard = held_text(WN_GUARD)
if f'const TEXT = "{WN}"' not in wn_guard or f'const VERSION_CODE = {NEW_CODE}' not in wn_guard:
    refuse(f'{HELD}/{WN_GUARD} does not carry the held F-Droid text and version code {NEW_CODE} as its literals')
if any(ord(c) > 0x7f for c in wn_guard):
    refuse(f'{HELD}/{WN_GUARD} holds a literal non-ASCII character (an escape turned into its character?)')
entry = held_text('changelog-1.0.83.md')
if (entry.count(PLACEHOLDER) != 1 or not entry.endswith('\n') or entry.endswith('\n\n')
        or EM_DASH in entry or any(ord(c) > 0x7f for c in entry)):
    refuse(f'{HELD}/changelog-1.0.83.md must hold one {{{{CI_FIX_LINE}}}} line, end in one newline and be ASCII with no em dash')
ENTRY_LINES = entry.splitlines(keepends=True)
cond_found = []
for line in ENTRY_LINES:
    if line.startswith('{{IF '):
        m = COND_RE.match(line)
        if not m or m.group(1) not in COND_KEYS or m.group(1) in cond_found:
            refuse(f'{HELD}/changelog-1.0.83.md: a conditional line is malformed, unknown or repeated: {line!r}')
        cond_found.append(m.group(1))
if sorted(cond_found) != sorted(COND_KEYS):
    refuse(f'{HELD}/changelog-1.0.83.md: conditional keys {cond_found} are not {list(COND_KEYS)}')


def resolved(keep):
    """The held entry with each conditional line kept (marker removed) or dropped."""
    out = []
    for line in ENTRY_LINES:
        m = COND_RE.match(line)
        if m:
            if m.group(1) in keep:
                out.append(m.group(2))
        else:
            out.append(line)
    return ''.join(out)


def entry_with(keep, ci_line):
    pre, post = resolved(keep).split(PLACEHOLDER)
    return pre + (f'- {ci_line}\n' if ci_line else '') + post


# --- Where each group stands ----------------------------------------------------
def json_of(p):
    t = gett(p)
    try:
        return None if t is None else json.loads(t)
    except ValueError:
        return None


def recipe_at(text, ver, code):
    if text is None or len(re.findall(rf'^  - versionName: {re.escape(ver)}$', text, flags=re.M)) != 3:
        return False
    if any(len(re.findall(rf'^    versionCode: {code * 10 + a}$', text, flags=re.M)) != 1 for a in ABI):
        return False
    return bool(re.search(rf'^CurrentVersion: {re.escape(ver)}$', text, flags=re.M)
                and re.search(rf'^CurrentVersionCode: {code * 10 + 4}$', text, flags=re.M))


def recipe_commits(text):
    return re.findall(r'^    commit: ([0-9a-f]{40})$', text or '', flags=re.M)


def top_version(log):
    m = re.search(r'^## \[([^\]]+)\] - (\d{4}-\d{2}-\d{2})$', log or '', flags=re.M)
    return (m.group(1), m.group(2), m) if m else (None, None, None)


def version_entry(log):
    v, _, m = top_version(log)
    if v != NEW:
        return None
    rest = log[m.end() + 1:]
    nxt = re.search(r'^## \[', rest, flags=re.M)
    return rest[:nxt.start()] if nxt else rest


def entry_matches(body):
    """The 1.0.83 entry as applied: any choice of conditional lines, with the
    placeholder line dropped or replaced by any one '- ...' line."""
    if body is None or not body.startswith('\n') or not body.endswith('\n\n'):
        return False
    inner = body[1:-1]
    for n in range(len(COND_KEYS) + 1):
        for keep in itertools.combinations(COND_KEYS, n):
            pre, post = resolved(keep).split(PLACEHOLDER)
            if inner == pre + post:
                return True
            if inner.startswith(pre) and inner.endswith(post) and len(inner) >= len(pre) + len(post):
                mid = inner[len(pre):len(inner) - len(post)]
                if re.fullmatch(r'- [^\n]+\n', mid):
                    return True
    return False


def group_of(parts):
    vals = set(parts.values())
    if vals == {'todo'}:
        return 'todo'
    if vals == {'done'}:
        return 'done'
    return 'partial: ' + ', '.join(f'{p} {s or "unexpected"}' for p, s in parts.items())


def plist_value(text, key):
    m = re.search(rf'<key>{key}</key>\s*<string>([^<]*)</string>', text or '')
    return m.group(1) if m else None


def states():
    out = {}
    v = {}
    pkg = json_of(PKG)
    v[PKG] = (pkg or {}).get('version')
    lock = json_of(LOCK) or {}
    lv = lock.get('version'), (lock.get('packages') or {}).get('', {}).get('version')
    v[LOCK] = lv[0] if lv[0] == lv[1] else None
    conf = json_of(CONF) or {}
    cv = conf.get('version'), conf.get('bundle', {}).get('android', {}).get('versionCode')
    v[CONF] = PREV if cv == (PREV, PREV_CODE) else NEW if cv == (NEW, NEW_CODE) else None
    log = gett(LOG) or ''
    tv, _, _ = top_version(log)
    v[LOG] = (PREV if tv == PREV and f'## [{NEW}]' not in log
              else NEW if tv == NEW and entry_matches(version_entry(log)) else None)
    site = gett(SITE) or ''

    def site_at(ver):
        return (site.count(f'aria-label="Version {ver}">v{ver}</span>') == 1
                and site.count(f'SnowRaven v{ver} {MID_DOT} Free') == 1)
    v[SITE] = PREV if site_at(PREV) and NEW not in site else NEW if site_at(NEW) and PREV not in site else None
    rec = gett(RECIPE)
    v[RECIPE] = PREV if recipe_at(rec, PREV, PREV_CODE) else NEW if recipe_at(rec, NEW, NEW_CODE) else None
    out['version'] = group_of({p: 'todo' if s == PREV else 'done' if s == NEW else s for p, s in v.items()})
    w = {}
    for a in ABI:
        p = f'{LANE}/{NEW_CODE * 10 + a}.txt'
        b = get(p)
        w[p] = 'todo' if b is None else 'done' if b == wn_bytes else None
    g = get(f'{LIB}/{WN_GUARD}')
    w[f'{LIB}/{WN_GUARD}'] = 'todo' if g is None else 'done' if g.decode('utf-8') == wn_guard else None
    if get(f'{LANE}/{NEW_CODE}.txt') is not None:
        w[f'{LANE}/{NEW_CODE}.txt'] = None
    out['whatsnew'] = group_of(w)
    s = {}
    app = gett(APP_PLIST)
    pair = plist_value(app, 'CFBundleShortVersionString'), plist_value(app, 'CFBundleVersion')
    s[APP_PLIST] = 'todo' if pair == (PREV, f'{PREV}.1') else 'done' if pair == (NEW, f'{NEW}.1') else None
    wv = plist_value(gett(WIDGET_PLIST), 'CFBundleVersion')
    s[WIDGET_PLIST] = 'todo' if wv == f'{PREV}.1' else 'done' if wv == f'{NEW}.1' else None
    out['ios-stamp'] = group_of(s)
    return out


ST = states()
print('\n  groups:')
for g in GROUPS:
    print(f'    {g:<10} {ST[g]}')
rc = recipe_commits(gett(RECIPE))
print(f'  recipe commit lines: {", ".join(sorted(set(rc))) or "none"} ({len(rc)} of 3)')
print(f"\n  App Store What's New for 1.0.83 (written in App Store Connect at the submission, not by this script): {WN_STORE!r}")

if MODE == 'check':
    v, d, _ = top_version(gett(LOG))
    if v == NEW and d != datetime.date.today().isoformat():
        print(f'\n  NOTE: the CHANGELOG heading for {NEW} is dated {d}, not today; `redate YYYY-MM-DD` moves it.')
    print('\nbump-1.0.83: check only, nothing written.')
    sys.exit(0)

todo = []
if MODE == 'redate':
    if len(ARGS) != 1 or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', ARGS[0]):
        refuse('usage: redate YYYY-MM-DD')
    log = gett(LOG)
    v, d, _ = top_version(log)
    if v != NEW:
        refuse(f'the CHANGELOG has no {NEW} entry to re-date')
    if d == ARGS[0]:
        refuse(f'the {NEW} entry is already dated {d}', code=3)
    OVERLAY[LOG] = log.replace(f'## [{NEW}] - {d}\n', f'## [{NEW}] - {ARGS[0]}\n', 1).encode('utf-8')
elif MODE == 'commit':
    if len(ARGS) != 1 or not re.fullmatch(r'[0-9a-f]{40}', ARGS[0]):
        refuse('usage: commit <the release commit, 40 lowercase hex>')
    sha = ARGS[0]
    rec = gett(RECIPE)
    if not recipe_at(rec, NEW, NEW_CODE):
        refuse(f'the recipe does not name {NEW} yet: apply and commit the version group first')
    if len(rc) != 3 or len(set(rc)) != 1:
        refuse(f'the recipe has {len(rc)} commit lines ({", ".join(sorted(set(rc)))}), not three equal ones')
    if rc[0] == sha:
        refuse(f'the recipe already names {sha}', code=3)

    def git(*a):
        return subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True)
    if git('cat-file', '-e', f'{sha}^{{commit}}').returncode != 0:
        refuse(f'{sha} is not a commit in {ROOT}')
    at_conf = git('show', f'{sha}:{CONF}')
    try:
        c = json.loads(at_conf.stdout) if at_conf.returncode == 0 else {}
    except ValueError:
        c = {}
    if (c.get('version'), c.get('bundle', {}).get('android', {}).get('versionCode')) != (NEW, NEW_CODE):
        refuse(f'{sha}:{CONF} does not name {NEW} ({NEW_CODE}); is it the release commit?')
    at_rec = git('show', f'{sha}:{RECIPE}')
    if at_rec.returncode != 0 or not recipe_at(at_rec.stdout, NEW, NEW_CODE):
        refuse(f'{sha}:{RECIPE} does not name {NEW}; is it the release commit?')
    OVERLAY[RECIPE] = rec.replace(f'    commit: {rc[0]}\n', f'    commit: {sha}\n').encode('utf-8')
    if recipe_commits(gett(RECIPE)) != [sha] * 3:
        refuse('after the edit the recipe does not name the commit three times; this is a fault in the script')
elif MODE == 'apply':
    want = list(dict.fromkeys(ARGS))
    if not want or any(g not in GROUPS for g in want):
        refuse(f'usage: apply GROUP... (groups: {", ".join(GROUPS)})')
    for g in want:
        if ST[g] not in ('todo', 'done'):
            refuse(f'the {g} group is {ST[g]}; restore those files to HEAD (or finish them by hand) first')
        if ST[g] == 'done':
            print(f'  ({g} is already applied)')
    todo = [g for g in GROUPS if g in want and ST[g] == 'todo']
    if not todo:
        refuse('every requested group is already applied: nothing to do.', code=3)
    for g in ('whatsnew', 'ios-stamp'):
        if g in todo and ST['version'] != 'done' and 'version' not in todo:
            refuse(f'{g} needs the version group; apply version with it')
    date = RELEASE_DATE or datetime.date.today().isoformat()
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', date):
        refuse(f'RELEASE_DATE {date!r} is not YYYY-MM-DD')
    ci_line, keep = None, ()
    if 'version' in todo:
        if CI_FIX_LINE == '__unset__' or not CI_FIX_LINE.strip():
            refuse('CI_FIX_LINE is unset: give the Internal line for a CI fix as one sentence, or CI_FIX_LINE=none')
        if CI_FIX_LINE != 'none':
            ci_line = CI_FIX_LINE
            if (ci_line != ci_line.strip() or '\n' in ci_line or EM_DASH in ci_line or ci_line.startswith('-')
                    or not ci_line.endswith('.') or any(ord(c) > 0x7f for c in ci_line)):
                refuse('CI_FIX_LINE must be one plain ASCII sentence ending in a period, with no leading dash or em dash')
        if INCLUDE_LINES == '__unset__' or not INCLUDE_LINES.strip():
            refuse(f'INCLUDE_LINES is unset: name the conditional lines the fix pass landed ({", ".join(COND_KEYS)}), comma-separated, or INCLUDE_LINES=none')
        if INCLUDE_LINES != 'none':
            keys = [k.strip() for k in INCLUDE_LINES.split(',')]
            bad = [k for k in keys if k not in COND_KEYS]
            if bad or len(set(keys)) != len(keys):
                refuse(f'INCLUDE_LINES names {bad or "a key twice"}; the keys are {", ".join(COND_KEYS)}')
            keep = tuple(keys)
else:
    refuse(f'unknown mode {MODE!r}: check, apply GROUP..., commit SHA, or redate YYYY-MM-DD')


def put(p, data):
    OVERLAY[p] = data.encode('utf-8') if isinstance(data, str) else data


def swap(p, old, new, n=1):
    t = gett(p)
    if t.count(old) != n:
        refuse(f'{p}: expected {n} of {old[:60]!r}, found {t.count(old)}')
    put(p, t.replace(old, new))


if MODE == 'apply':
    if 'version' in todo:
        swap(PKG, f'"version": "{PREV}",', f'"version": "{NEW}",')
        lock_before = json.loads(gett(LOCK))
        swap(LOCK, f'"version": "{PREV}",', f'"version": "{NEW}",', n=2)
        lock_after = json.loads(gett(LOCK))
        lock_after['version'] = lock_after['packages']['']['version'] = PREV
        if lock_after != lock_before:
            refuse(f'{LOCK}: the two replacements were not the root and packages[""] version fields')
        swap(CONF, f'"version": "{PREV}",', f'"version": "{NEW}",')
        swap(CONF, f'"versionCode": {PREV_CODE}', f'"versionCode": {NEW_CODE}')
        log = gett(LOG)
        _, _, m = top_version(log)
        put(LOG, log[:m.start()] + f'## [{NEW}] - {date}\n\n{entry_with(keep, ci_line)}\n' + log[m.start():])
        swap(SITE, f'aria-label="Version {PREV}">v{PREV}</span>', f'aria-label="Version {NEW}">v{NEW}</span>')
        swap(SITE, f'SnowRaven v{PREV} {MID_DOT} Free', f'SnowRaven v{NEW} {MID_DOT} Free')
        for a in ABI:
            swap(RECIPE, f'  - versionName: {PREV}\n    versionCode: {PREV_CODE * 10 + a}\n',
                 f'  - versionName: {NEW}\n    versionCode: {NEW_CODE * 10 + a}\n')
        swap(RECIPE, f'\nCurrentVersion: {PREV}\n', f'\nCurrentVersion: {NEW}\n')
        swap(RECIPE, f'\nCurrentVersionCode: {PREV_CODE * 10 + 4}\n', f'\nCurrentVersionCode: {NEW_CODE * 10 + 4}\n')
    if 'whatsnew' in todo:
        for a in ABI:
            put(f'{LANE}/{NEW_CODE * 10 + a}.txt', wn_bytes)
        put(f'{LIB}/{WN_GUARD}', wn_guard)
    if 'ios-stamp' in todo:
        swap(APP_PLIST, f'<key>CFBundleShortVersionString</key>\n\t<string>{PREV}</string>',
             f'<key>CFBundleShortVersionString</key>\n\t<string>{NEW}</string>')
        swap(APP_PLIST, f'<key>CFBundleVersion</key>\n\t<string>{PREV}.1</string>',
             f'<key>CFBundleVersion</key>\n\t<string>{NEW}.1</string>')
        swap(WIDGET_PLIST, f'<key>CFBundleVersion</key>\n\t<string>{PREV}.1</string>',
             f'<key>CFBundleVersion</key>\n\t<string>{NEW}.1</string>')
    after = states()
    for g in todo:
        if after[g] != 'done':
            refuse(f'after the edits the {g} group would read {after[g]}; this is a fault in the script')

for p in OVERLAY:
    old = disk(p)
    if old is not None:
        snap = os.path.join(SNAP, p)
        os.makedirs(os.path.dirname(snap), exist_ok=True)
        with open(snap, 'wb') as f:
            f.write(old)
for p, b in OVERLAY.items():
    full = os.path.join(ROOT, p)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    tmp = full + '.bump-tmp'
    with open(tmp, 'wb') as f:
        f.write(b)
    os.replace(tmp, full)

print(f'\nbump-1.0.83: written ({", ".join(todo) if MODE == "apply" else MODE})')
for p, b in OVERLAY.items():
    snap = os.path.join(SNAP, p)
    tag = f'{os.path.getsize(snap)} -> {len(b)} bytes' if os.path.exists(snap) else '(new)'
    print(f'  {p:<78} {tag}')
if MODE == 'apply' and 'version' in todo:
    print(f'  conditional lines kept: {", ".join(keep) or "none"}; CI line: {"yes" if ci_line else "none"}')
if 'whatsnew' in todo:
    print(f'\n  F-Droid text: {len(WN)} characters; each file {len(wn_bytes)} bytes, SHA-256 {wn_sha}')
PY

cat <<'NEXT'

Next, from frontend/: the guards this touches, then the whole gate.
  npx vitest run src/lib/fastlaneMetadata.test.ts src/lib/fdroidRecipe.test.ts src/lib/androidVersionSource.test.ts \
    src/lib/icloudKeysPublishedClaims.test.ts src/lib/iosSceneManifest.test.ts src/lib/iosWidgetManifest.test.ts \
    src/lib/familyTreeReadableWhatsNew1083PublishedClaims.test.ts
  npm run build && npx eslint . && npx vitest run
NEXT
