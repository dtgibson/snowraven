#!/usr/bin/env bash
# bump-1.0.79.sh: the 1.0.79 version set for family-tree-unseen-branches (Show the
# rest of the tree), and each piece of held published copy as its own group, split
# the way CLAUDE.md's copy rule requires. Nothing published is written until the
# user has said yes to that group; nothing here pushes, tags or uploads.
#
#     bash pipeline/family-tree-unseen-branches/bump-1.0.79.sh check
#     bash pipeline/family-tree-unseen-branches/bump-1.0.79.sh apply version whatsnew [sentence] [picture] [budget]
#     bash pipeline/family-tree-unseen-branches/bump-1.0.79.sh redate YYYY-MM-DD
#
# Groups, each applied all or nothing, from held/ (pipeline/family-tree-unseen-branches/):
#   version   frontend/package.json and its lockfile's two version fields,
#             src-tauri/tauri.conf.json (1.0.79, bundle.android.versionCode 1000079),
#             CHANGELOG.md (held/changelog-1.0.79.md under "## [1.0.79] - <date>",
#             the date RELEASE_DATE=YYYY-MM-DD or today), the website version pill,
#             its aria-label and the footer line (nothing else on the website), and
#             the in-repo F-Droid recipe (three Builds entries, CurrentVersion,
#             CurrentVersionCode 10000794; its three `commit:` lines stay on 1.0.78's
#             commit, because a commit cannot carry its own hash: they move after
#             the release commit exists, as at 1.0.77 and 1.0.78).
#   whatsnew  PUBLISHED. fastlane/.../changelogs/10000791.txt, 10000792.txt and
#             10000794.txt, each held/whats-new.txt byte for byte (none under the
#             unsplit 1000079), and the guard familyTreeRestOfTreeWhatsNewPublishedClaims.test.ts.
#             The same text, without its newline, is the App Store What's New.
#             Needs `version` (applied before or in the same run).
#   sentence  PUBLISHED, offered. README.md and website/index.html: the Family Tree
#             passage gains held/copy.md's second sentence, applied as the exact
#             blocks of held/published-copy.md; the new guard
#             familyTreeRestOfTreePublishedClaims.test.ts; and the held revisions of
#             familyTreeSurfacesPublishedClaims.test.ts and
#             hotspotReportsSurfacesPublishedClaims.test.ts, which read the pair as a
#             later edit on top of their own releases' AFTER blocks (each refused
#             unless the live file is HEAD's blob).
#   picture   PUBLISHED, offered. held/family-tree.webp over
#             website/assets/shots/family-tree.webp (refused unless the live file is
#             HEAD's blob).
#   budget    Needs the user's yes (not published copy, but it changes CI).
#             website/tools/verify/run.mjs's budget for verify-family-tree.mjs and
#             .github/workflows/pipeline.yml's Frontend bound, each block exactly as
#             held/budget.md states, and one Internal line in the 1.0.79 CHANGELOG
#             entry. Needs `version`.
#
# `version` and `whatsnew` are the release: `fastlaneMetadata.test.ts` is red on a
# version code with no changelogs, so the version set is never applied without the
# What's New. Refuses, changing nothing, when: a held text fails its stated facts or
# disagrees with its guard's literal; a requested group is partly applied; a group's
# starting file is not what this script expects; or a group's dependency is missing.
# Every check runs before the first write, the result is re-checked in memory (each
# applied group must then read "applied"), and each file is replaced atomically. A
# run with nothing left to do exits 3. BUMP_ROOT=<dir> runs it against a copy of
# the repository instead (how it was proved before the yes).
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=${BUMP_ROOT:-$(cd "$HERE/../.." && pwd)}
MODE=${1:-check}
if [ "$#" -gt 0 ]; then shift; fi
SNAP=$(mktemp -d "${TMPDIR:-/tmp}/bump-1.0.79.XXXXXX")
trap 'rm -rf "$SNAP"' EXIT

echo "bump-1.0.79: root $ROOT, mode $MODE${*:+ $*}"

python3 -I - "$ROOT" "$HERE" "$MODE" "${RELEASE_DATE:-}" "$SNAP" "$@" <<'PY'
import datetime
import hashlib
import json
import os
import re
import sys

ROOT, HERE, MODE, RELEASE_DATE, SNAP, *ARGS = sys.argv[1:]
NEW, PREV = '1.0.79', '1.0.78'
NEW_CODE, PREV_CODE = 1000079, 1000078
ABI = (1, 2, 4)
GROUPS = ('version', 'whatsnew', 'sentence', 'picture', 'budget')

PKG, LOCK, CONF = 'frontend/package.json', 'frontend/package-lock.json', 'src-tauri/tauri.conf.json'
LOG, SITE, README = 'CHANGELOG.md', 'website/index.html', 'README.md'
RECIPE = 'pipeline/android-release/fdroid/com.dtgibson.snowraven.yml'
LANE = 'fastlane/metadata/android/en-US/changelogs'
LIB = 'frontend/src/lib'
WN_GUARD = 'familyTreeRestOfTreeWhatsNewPublishedClaims.test.ts'
SENT_GUARD = 'familyTreeRestOfTreePublishedClaims.test.ts'
SURF_GUARD = 'familyTreeSurfacesPublishedClaims.test.ts'
SURF_GUARD_HEAD_BLOB = '706e134617a0a7eda8bcd5d351e076a0ef76a4b5'
HOT_GUARD = 'hotspotReportsSurfacesPublishedClaims.test.ts'
HOT_GUARD_HEAD_BLOB = '96572b6b2f40493558d7e3ca2c57648e9b3f1004'
SHOT = 'website/assets/shots/family-tree.webp'
SHOT_HEAD_BLOB = '62b955b03c84d1327f792f5052a767a0cda988c9'
RUNMJS, PIPEYML = 'website/tools/verify/run.mjs', '.github/workflows/pipeline.yml'
EM_DASH = '\u2014'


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
    b = disk(name, HERE)
    if b is None:
        refuse(f'held file {name} is missing')
    return b


def held_text(name):
    return held_bytes(name).decode('utf-8')


def blob(b):
    return hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest()


# Every read goes through an overlay, so the post-conditions can run the same state
# checks over the texts about to be written.
OVERLAY = {}


def get(p):
    if p in OVERLAY:
        return OVERLAY[p]
    return disk(p)


def gett(p):
    b = get(p)
    return None if b is None else b.decode('utf-8')


# --- The held texts and their stated facts ------------------------------------
copy = held_text('held/copy.md').split('\n')


def quoted_after(prefix):
    i = next((k for k, l in enumerate(copy) if l.startswith(prefix)), None)
    if i is None:
        refuse(f'held/copy.md has no line starting {prefix!r}')
    for l in copy[i + 1:]:
        if l.startswith('## '):
            break
        if l.startswith('> '):
            return l[2:]
    refuse(f'held/copy.md has no quoted line after {prefix!r}')


FIRST = quoted_after('Before, in `README.md`')
ADDED = quoted_after('After: that sentence unchanged')
WN = quoted_after('Text:')
for name, t in (('the shipped sentence', FIRST), ('the added sentence', ADDED), ("the What's New", WN)):
    if not t or t != t.strip() or EM_DASH in t or '\r' in t or any(ord(c) > 0x7f for c in t):
        refuse(f'{name} is empty, has edge spaces, an em dash, a carriage return or a non-ASCII character')
wn_bytes = (WN + '\n').encode('utf-8')
wn_sha = hashlib.sha256(wn_bytes).hexdigest()
joined = '\n'.join(copy)
stated_sha = re.search(r"SHA-256 of each file's exact bytes: `([0-9a-f]{64})`", joined)
stated_chars = re.search(r'^- (\d+) characters, under the 500', joined, flags=re.M)
if not stated_sha or stated_sha.group(1) != wn_sha:
    refuse(f"the What's New file bytes hash to {wn_sha}, not the SHA-256 held/copy.md states; "
           'if the wording changed at the gate, update the stated facts first')
if not stated_chars or int(stated_chars.group(1)) != len(WN):
    refuse(f"the What's New is {len(WN)} characters, not the count held/copy.md states")
if len(wn_bytes) > 500:
    refuse("the What's New file would be over F-Droid's 500 characters")
if held_bytes('held/whats-new.txt') != wn_bytes:
    refuse("held/whats-new.txt is not held/copy.md's What's New plus one newline")
wn_guard = held_text(f'held/{WN_GUARD}')
if f'const TEXT = "{WN}"' not in wn_guard or f'const VERSION_CODE = {NEW_CODE}' not in wn_guard:
    refuse(f"held/{WN_GUARD} does not carry the held What's New and version code {NEW_CODE} as its literals")
sent_guard = held_text(f'held/{SENT_GUARD}')
if f'const ADDED = "{ADDED}"' not in sent_guard or f'"{FIRST}"' not in sent_guard:
    refuse(f'held/{SENT_GUARD} does not carry the held sentences as its literals')
surf_guard_held = held_bytes(f'held/{SURF_GUARD}')
hot_guard_held = held_bytes(f'held/{HOT_GUARD}')
for name, b in ((SURF_GUARD, surf_guard_held), (HOT_GUARD, hot_guard_held)):
    if b'pipeline/family-tree-unseen-branches/held/published-copy.md' not in b:
        refuse(f'held/{name} does not read held/published-copy.md as a later edit')
entry = held_text('held/changelog-1.0.79.md')
if not entry.startswith('### ') or not entry.endswith('\n') or entry.endswith('\n\n') or EM_DASH in entry:
    refuse('held/changelog-1.0.79.md must start at a ### heading, end in one newline and hold no em dash')

# held/budget.md: four-backtick blocks, info strings `before <file>`, `after <file>`, `changelog`.
BUDGET = {}
for m in re.finditer(r'^````([a-z]+)(?: ([\w.-]+))?\n([\s\S]*?)\n````$', held_text('held/budget.md'), flags=re.M):
    BUDGET[(m.group(1), m.group(2) or '')] = m.group(3) + '\n'
BUDGET_PAIRS = (('run.mjs', RUNMJS), ('pipeline.yml', PIPEYML), ('pipeline.yml-bound', PIPEYML))
for key in [(k, n) for n, _ in BUDGET_PAIRS for k in ('before', 'after')] + [('changelog', '')]:
    if key not in BUDGET:
        refuse(f'held/budget.md has no block {" ".join(key).strip()!r}')
BUDGET_LINE = BUDGET[('changelog', '')]
BUDGET_ANCHOR = next((l + '\n' for l in entry.split('\n') if l.startswith("- The Family Tree's browser check gains legs")), None)
if BUDGET_ANCHOR is None:
    refuse('held/changelog-1.0.79.md has no line for the budget line to follow')

# The sentence's exact before and after text on each surface: held/published-copy.md,
# in family-rollups-and-tree's fenced-block format, which the two guards that read
# earlier releases' AFTER blocks also read (each block's body plus one newline).
PAIRS = {}
for m in re.finditer(r'^````([a-z-]+)(?: ([a-z-]+))?(?: (\d+))?\n([\s\S]*?)\n````$', held_text('held/published-copy.md'), flags=re.M):
    PAIRS[(m.group(1), m.group(2) or '', int(m.group(3) or 0))] = m.group(4) + '\n'
for key in (('before', 'readme', 1), ('after', 'readme', 1), ('before', 'website', 1), ('after', 'website', 1)):
    if key not in PAIRS:
        refuse(f'held/published-copy.md has no block {" ".join(map(str, key))!r}')
if len(PAIRS) != 4:
    refuse(f'held/published-copy.md holds {len(PAIRS)} blocks, not the four this script applies')
README_BEFORE, README_AFTER = PAIRS[('before', 'readme', 1)], PAIRS[('after', 'readme', 1)]
SITE_BEFORE, SITE_AFTER = PAIRS[('before', 'website', 1)], PAIRS[('after', 'website', 1)]


def strip_p(block):
    inner = block.split('<p>', 1)[1].split('</p>', 1)[0]
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', ' ', inner)).strip()


if README_BEFORE != f'{FIRST}\n' or README_AFTER != f'{FIRST} {ADDED}\n':
    refuse("held/published-copy.md's README blocks are not held/copy.md's sentences")
if strip_p(SITE_BEFORE) != FIRST or strip_p(SITE_AFTER) != f'{FIRST} {ADDED}':
    refuse("held/published-copy.md's website blocks do not read as held/copy.md's sentences")


# --- Where each group stands: 'todo', 'done', or a reason it is neither -------
def json_of(p):
    t = gett(p)
    if t is None:
        return None
    try:
        return json.loads(t)
    except ValueError:
        return None


def recipe_state(text, ver, code):
    if text is None:
        return False
    if len(re.findall(rf'^  - versionName: {re.escape(ver)}$', text, flags=re.M)) != 3:
        return False
    for a in ABI:
        if len(re.findall(rf'^    versionCode: {code * 10 + a}$', text, flags=re.M)) != 1:
            return False
    return bool(re.search(rf'^CurrentVersion: {re.escape(ver)}$', text, flags=re.M)
                and re.search(rf'^CurrentVersionCode: {code * 10 + 4}$', text, flags=re.M))


def top_version(log):
    m = re.search(r'^## \[([^\]]+)\] - (\d{4}-\d{2}-\d{2})$', log or '', flags=re.M)
    return (m.group(1), m.group(2), m) if m else (None, None, None)


def version_entry(log):
    """The 1.0.79 entry's body (from its first ### to the next ## heading)."""
    v, _, m = top_version(log)
    if v != NEW:
        return None
    rest = log[m.end() + 1:]
    nxt = re.search(r'^## \[', rest, flags=re.M)
    return rest[:nxt.start()] if nxt else rest


def state_version():
    parts = {}
    pkg = json_of(PKG)
    parts[PKG] = pkg and pkg.get('version')
    lock = json_of(LOCK)
    lv = (lock or {}).get('version'), ((lock or {}).get('packages') or {}).get('', {}).get('version')
    parts[LOCK] = lv[0] if lv[0] == lv[1] else None
    conf = json_of(CONF)
    cv = conf and (conf.get('version'), conf.get('bundle', {}).get('android', {}).get('versionCode'))
    parts[CONF] = PREV if cv == (PREV, PREV_CODE) else NEW if cv == (NEW, NEW_CODE) else None
    log = gett(LOG)
    v, _, _ = top_version(log)
    if v == PREV and f'## [{NEW}]' not in log:
        parts[LOG] = PREV
    elif v == NEW and version_entry(log) in (f'\n{entry}\n', f'\n{entry.replace(BUDGET_ANCHOR, BUDGET_ANCHOR + BUDGET_LINE)}\n'):
        parts[LOG] = NEW
    else:
        parts[LOG] = None
    site = gett(SITE) or ''

    def site_at(ver):
        return (site.count(f'aria-label="Version {ver}">v{ver}</span>') == 1
                and site.count(f'SnowRaven v{ver} \u00b7 Free') == 1)
    parts[SITE] = PREV if site_at(PREV) and NEW not in site else NEW if site_at(NEW) and PREV not in site else None
    rec = gett(RECIPE)
    parts[RECIPE] = PREV if recipe_state(rec, PREV, PREV_CODE) else NEW if recipe_state(rec, NEW, NEW_CODE) else None
    return parts


def group_of(parts):
    vals = set(parts.values())
    if vals == {'todo'}:
        return 'todo'
    if vals == {'done'}:
        return 'done'
    return 'partial: ' + ', '.join(f'{p} {s or "unexpected"}' for p, s in parts.items())


def states():
    out = {}
    v = state_version()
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
    readme = gett(README) or ''
    s[README] = ('todo' if readme.count(README_BEFORE) == 1 and readme.count(README_AFTER) == 0
                 else 'done' if readme.count(README_AFTER) == 1 else None)
    site = gett(SITE) or ''
    s[SITE] = ('todo' if site.count(SITE_BEFORE) == 1 else 'done' if site.count(SITE_AFTER) == 1 else None)
    for name, head, held in ((SURF_GUARD, SURF_GUARD_HEAD_BLOB, surf_guard_held),
                             (HOT_GUARD, HOT_GUARD_HEAD_BLOB, hot_guard_held)):
        g = get(f'{LIB}/{name}')
        s[f'{LIB}/{name}'] = ('todo' if g is not None and blob(g) == head
                              else 'done' if g == held else None)
    ng = get(f'{LIB}/{SENT_GUARD}')
    s[f'{LIB}/{SENT_GUARD}'] = 'todo' if ng is None else 'done' if ng.decode('utf-8') == sent_guard else None
    out['sentence'] = group_of(s)
    pic = held_bytes('held/family-tree.webp') if disk('held/family-tree.webp', HERE) is not None else None
    live = get(SHOT)
    out['picture'] = ('unavailable: held/family-tree.webp is missing' if pic is None
                      else group_of({SHOT: 'todo' if live is not None and blob(live) == SHOT_HEAD_BLOB
                                     else 'done' if live == pic else None}))
    b = {}
    for key, f in BUDGET_PAIRS:
        t = gett(f) or ''
        b[f'{f} ({key})'] = ('todo' if t.count(BUDGET[('before', key)]) == 1
                             else 'done' if t.count(BUDGET[('after', key)]) == 1 else None)
    # Before the version group the 1.0.79 entry does not exist yet, so its line is
    # still to do; the apply step refuses budget without version.
    body = version_entry(gett(LOG))
    b[f'{LOG} (budget line)'] = 'done' if body is not None and BUDGET_LINE in body else 'todo'
    out['budget'] = group_of(b)
    return out


ST = states()
print('\n  groups:')
for g in GROUPS:
    print(f'    {g:<9} {ST[g]}')

if MODE == 'check':
    v, d, _ = top_version(gett(LOG))
    if v == NEW and d != datetime.date.today().isoformat():
        print(f'\n  NOTE: the CHANGELOG heading for {NEW} is dated {d}, not today; `redate YYYY-MM-DD` moves it.')
    print('\nbump-1.0.79: check only, nothing written.')
    sys.exit(0)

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
    todo = []
elif MODE == 'apply':
    want = list(dict.fromkeys(ARGS))
    if not want or any(g not in GROUPS for g in want):
        refuse(f'usage: apply GROUP... (groups: {", ".join(GROUPS)})')
    for g in want:
        if ST[g] not in ('todo', 'done'):
            refuse(f'the {g} group is {ST[g]}; inspect `git status` and restore those files to HEAD '
                   '(or finish them by hand) before running this again')
    todo = [g for g in GROUPS if g in want and ST[g] == 'todo']
    for g in want:
        if ST[g] == 'done':
            print(f'  ({g} is already applied)')
    if not todo:
        refuse('every requested group is already applied: nothing to do.', code=3)
    for g in ('whatsnew', 'budget'):
        if g in todo and ST['version'] != 'done' and 'version' not in todo:
            refuse(f'{g} needs the version group; apply version with it')
    date = RELEASE_DATE or datetime.date.today().isoformat()
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', date):
        refuse(f'RELEASE_DATE {date!r} is not YYYY-MM-DD')
else:
    refuse(f'unknown mode {MODE!r}: check, apply GROUP..., or redate YYYY-MM-DD')


def put(p, text):
    OVERLAY[p] = text.encode('utf-8') if isinstance(text, str) else text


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
        put(LOG, log[:m.start()] + f'## [{NEW}] - {date}\n\n{entry}\n' + log[m.start():])
        swap(SITE, f'aria-label="Version {PREV}">v{PREV}</span>', f'aria-label="Version {NEW}">v{NEW}</span>')
        swap(SITE, f'SnowRaven v{PREV} \u00b7 Free', f'SnowRaven v{NEW} \u00b7 Free')
        for a in ABI:
            swap(RECIPE, f'  - versionName: {PREV}\n    versionCode: {PREV_CODE * 10 + a}\n',
                 f'  - versionName: {NEW}\n    versionCode: {NEW_CODE * 10 + a}\n')
        swap(RECIPE, f'\nCurrentVersion: {PREV}\n', f'\nCurrentVersion: {NEW}\n')
        swap(RECIPE, f'\nCurrentVersionCode: {PREV_CODE * 10 + 4}\n', f'\nCurrentVersionCode: {NEW_CODE * 10 + 4}\n')
    if 'whatsnew' in todo:
        for a in ABI:
            put(f'{LANE}/{NEW_CODE * 10 + a}.txt', wn_bytes)
        put(f'{LIB}/{WN_GUARD}', wn_guard)
    if 'sentence' in todo:
        swap(README, README_BEFORE, README_AFTER)
        swap(SITE, SITE_BEFORE, SITE_AFTER)
        put(f'{LIB}/{SURF_GUARD}', surf_guard_held)
        put(f'{LIB}/{HOT_GUARD}', hot_guard_held)
        put(f'{LIB}/{SENT_GUARD}', sent_guard)
    if 'picture' in todo:
        put(SHOT, held_bytes('held/family-tree.webp'))
    if 'budget' in todo:
        for key, f in BUDGET_PAIRS:
            swap(f, BUDGET[('before', key)], BUDGET[('after', key)])
        swap(LOG, BUDGET_ANCHOR, BUDGET_ANCHOR + BUDGET_LINE)

    # Post-conditions, over the texts about to be written: each applied group reads applied.
    after = states()
    for g in todo:
        if after[g] != 'done':
            refuse(f'after the edits the {g} group would read {after[g]}; this is a fault in the script')
    for p, b in OVERLAY.items():
        if p.endswith(('.md', '.html', '.txt')) and EM_DASH.encode('utf-8') in b and EM_DASH.encode('utf-8') not in (disk(p) or b''):
            refuse(f'{p} would gain an em dash')

# --- Write: snapshot, then replace each file atomically -----------------------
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

print(f'\nbump-1.0.79: written ({", ".join(todo) if MODE == "apply" else "redate"})')
for p, b in OVERLAY.items():
    old = disk_old = None
    snap = os.path.join(SNAP, p)
    if os.path.exists(snap):
        with open(snap, 'rb') as f:
            disk_old = f.read()
    tag = '(new)' if disk_old is None else f'{len(disk_old)} -> {len(b)} bytes'
    print(f'  {p:<78} {tag}')
if MODE == 'apply' and 'whatsnew' in todo:
    print(f"\n  What's New: {len(WN)} characters; each F-Droid file {len(wn_bytes)} bytes, SHA-256 {wn_sha}")
PY

cat <<'NEXT'

Next, from frontend/: the guards this touches, then the whole gate.
  npx vitest run src/lib/fastlaneMetadata.test.ts src/lib/fdroidRecipe.test.ts src/lib/androidVersionSource.test.ts \
    src/lib/icloudKeysPublishedClaims.test.ts src/lib/iosSceneManifest.test.ts src/lib/familyTreeSurfacesPublishedClaims.test.ts \
    src/lib/familyTreeRestOfTreeWhatsNewPublishedClaims.test.ts   (and, with sentence, src/lib/familyTreeRestOfTreePublishedClaims.test.ts)
  npm run build && npx eslint . && npx vitest run
NEXT
