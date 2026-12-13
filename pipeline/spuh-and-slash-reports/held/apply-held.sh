#!/bin/bash
# HELD: apply the 1.0.86 release set prepared by the Deployer (spuh-and-slash-reports).
#
# Run by the orchestrator, in its own turn, only after the user has said yes to the published
# copy and pictures (CLAUDE.md, "Published copy needs the user's approval first"). It writes into
# the working tree only. It commits nothing, pushes nothing and touches no other worktree.
#
#   held/apply-held.sh                     apply every group
#   held/apply-held.sh version pictures    apply only the named groups (each all or nothing)
#   DRY_RUN=1 held/apply-held.sh [groups]  run every check, print every file it would write, write nothing
#
# Groups:
#   version        the version set at 1.0.86 (version-1.0.86.patch): frontend/package.json and the
#                  lockfile, src-tauri/tauri.conf.json (1.0.86, versionCode 1000086), CHANGELOG.md,
#                  website/index.html (pill text, pill aria-label, footer), the in-repo F-Droid recipe
#                  (CurrentVersion, CurrentVersionCode, three Builds entries whose commit lines still
#                  name 1.0.85's commit until set_recipe_commit.py re-points them), and the iOS stamp
#                  1.0.86 (1.0.86.1) in both Info.plists.
#   changelogs     PUBLISHED COPY. The three F-Droid changelogs 10000861/2/4.txt, each the one line in
#                  whats-new.txt, and their guard frontend/src/lib/slashSpuhWhatsNew1086PublishedClaims.test.ts
#                  from whats-new-guard.test.ts.in. The same line is the App Store What's New (asc-1086.mjs).
#   pictures       PUBLISHED PICTURES. Every picture under held/pictures/ that differs from the published
#                  one (website shots, App Store raw and composed frames, two F-Droid tablet frames), and
#                  the composed-frame checksum records. held/pictures/review.html shows each pair.
#   demo-csv       PUBLISHED FILE. website/demo/snowraven-demo-ebird-backup.csv gains the six made-up slash
#                  and spuh rows (D-08), by refresh-demo-csv.sh; demo-csv.diff shows them.
#   capture-tools  website/tools/capture-lib.mjs (capture-tools.patch): the committed capture tools fail on
#                  the new demo data without it, so they could not reproduce the pictures above.
#
# It refuses, before writing anything, unless every held input below has the bytes measured on
# 2026-12-13, and every file a selected group writes is either exactly its measured BEFORE (then it is
# written) or exactly its measured AFTER (then it is left alone, so a re-run is safe). A group found
# half applied is refused whole.
#
# The one sanctioned edit: if the user approves different words for the What's New, write them as the
# single line of whats-new.txt and set WHATS_NEW_CHANGED=1. The text's hash is then not checked; instead
# it must be one ASCII sentence ending in a period, under 500 characters with its newline, with no em
# dash, double quote or backslash, and the changelog files and guard are generated from it. asc-1086.mjs
# reads the same file. Re-run the guard afterwards (cd frontend && npx vitest run
# src/lib/slashSpuhWhatsNew1086PublishedClaims.test.ts src/lib/fastlaneMetadata.test.ts).
set -eu

HELD=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HELD/../../.." && pwd)
DRY=${DRY_RUN:-0}
TEXT_CHANGED=${WHATS_NEW_CHANGED:-0}
ALL="version changelogs pictures demo-csv capture-tools"
GROUPS_WANTED=${*:-$ALL}

die() { echo "REFUSED: $*" >&2; exit 1; }
sha() { if [ -f "$1" ]; then shasum -a 256 "$1" | cut -d' ' -f1; else echo -; fi; }
for g in $GROUPS_WANTED; do case " $ALL " in *" $g "*) ;; *) die "unknown group '$g' (groups: $ALL)" ;; esac; done
want() { case " $GROUPS_WANTED " in *" $1 "*) return 0 ;; *) return 1 ;; esac; }

[ -d "$ROOT/.git" ] || [ -f "$ROOT/.git" ] || die "$ROOT is not the repository root"
[ -f "$ROOT/frontend/package.json" ] || die "$ROOT has no frontend/package.json"

# group|path|before|after (sha256; '-' means the file does not exist)
TARGETS=$(cat <<'EOF'
version|CHANGELOG.md|3e36849846609ecb9d66dda4673350565b028b56a8a91806d024052d84beba01|71f6fb503c16e679f063c74b44ec266db1a08cfbda302733f01700108de7f0e5
version|frontend/package-lock.json|698525625ecc225b39d2a7dd647cef0b6da0d37faddd5ce49c4132dd663b3c76|601bbf5ca6c3ce757bfc79139bf28e3229b848b91df08ed5e5182406af9373dd
version|frontend/package.json|1fc74241c138b3d85220642f1abc3eb8bee90e253ae83f60dfcde5d2add05392|069e7a7303acf8d99019f349d307445ca0deee0458827bbf49b32ee31aa2e44c
version|pipeline/android-release/fdroid/com.dtgibson.snowraven.yml|8c8631a6cfff6a89bf7f50cfdd162058fda97a322d32d5384b71e5ec49a6f5ca|195e1fc550715401f14b5e68a80a99e63134c2ea090c3c12854b84514ca863a9
version|src-tauri/gen/apple/snowraven_iOS/Info.plist|c18101068bd30e25a1beae57c99eff0931641a3e8551caa7bffaa8fe76877667|ed7f4923c494419cdcce16934a05afc6ea1cd764778eb59885435c6cd682204a
version|src-tauri/gen/apple/snowraven_widgets/Info.plist|9010f25cd1ad2154fad67aa8acd88a77330c5528d5dbdd8dd11bca76b52a27d1|5c41bf7c9bf3f92429dc0ad2ae697620b2ac96479759fcad7146f9563a532f66
version|src-tauri/tauri.conf.json|9b641401f236d1b2e34e4da35d60c00ccbdc78870a7611bf5900704dc2e6c58f|e9c3c511226943a5ddca7531fa7db534462e2168ec994158ee63b93935577749
version|website/index.html|7badd14a4974ec76e3d7ab6539709b878d319923e16780e6b6d693694b8a14f5|222f72487ce8e1b550d43e4e8d81ef432bd129ff8e185d865f5d81a6a718ab0c
changelogs|fastlane/metadata/android/en-US/changelogs/10000861.txt|-|6dd8970124bb4e9cc252c1cf7abd75d45cfee83f5f9b567580ebefbbd8fc7efc
changelogs|fastlane/metadata/android/en-US/changelogs/10000862.txt|-|6dd8970124bb4e9cc252c1cf7abd75d45cfee83f5f9b567580ebefbbd8fc7efc
changelogs|fastlane/metadata/android/en-US/changelogs/10000864.txt|-|6dd8970124bb4e9cc252c1cf7abd75d45cfee83f5f9b567580ebefbbd8fc7efc
changelogs|frontend/src/lib/slashSpuhWhatsNew1086PublishedClaims.test.ts|-|249fbe094904cfb9b01263c80e7e238c70908625f9060d07e6b713feb817d07d
pictures|appstore/screenshots/ipad-13/01-map-explorer.png|d36645d72c99540c97538d5e1f4d906ef621eefd4235cf74d936ee303e4ea794|97bc4a196f0ad2af4c5d58eaf8c876c9a07b16a29cc7fda7c4f42ff84aafd774
pictures|appstore/screenshots/ipad-13/05-species-detail.png|2de5446c7599074782a9d54a020c226626f69a515aa723683bf4f5d84a79319c|257e1dfc6d11dfff1e9691a2e729907c4008b78ad607d9c9ea947a0109a605f9
pictures|appstore/screenshots/iphone-6.9/05-species-detail.png|5fd9ed014bb8e54dc3556aea5976eecc69723e9549e8b4e92def9d22ee800371|dce655aac080ad91d1caf23303b3a5c3f223958ba2e63daf8da1ea2b7c91f9b5
pictures|appstore/screenshots/iphone-duo/01-map-explorer.png|bb2c3f1830f58c93099fe3111a11e2b7639ac31b5d92b0d6ea906b01220327eb|ad9d37077393e90e6c2a8e5b3b88bc87cbfaeaeb1cd558bb41a9e008a080e8ce
pictures|appstore/screenshots/iphone-duo/05-species-detail.png|a07f8d0b832a00ac3752d450921d42a69c815ec5d18029a2812ef9a8f1eea878|99287fe8ded2be7a31813f0e381eec19bb446a33156d031054eaab63f91e8d10
pictures|appstore/screenshots/raw/ipad-13/01-map-explorer.png|f2aa69c1bea903e6817f9d3cb140646a3034656e71ca09aa573e4c247166ad04|003c865dcb8312a4ba1b77d1521c276c8b749fc411d5df29cb4014e13213efa7
pictures|appstore/screenshots/raw/ipad-13/05-species-detail.png|df9f040f9da32d925043d55f1b5ee2b202ae6e34cf74842f358d7f95dc169ce4|5523053d8d094cc14a2f0064652fb9460ac1239d245f9bc9f9864ddcc46be106
pictures|appstore/screenshots/raw/iphone-6.9/05-species-detail.png|25ab9ce0370c60656c8f08282d33bf17cee39801d0d8330445929ccd98f123a7|6438f2936cb844e28e200e23d27792682dad677760e0a7e772d6ab509ffbe242
pictures|appstore/screenshots/raw/iphone-duo/01-map-explorer.png|3e3500853eabd3c45eac60abb9a53bb48f1b9b9acf54ab79c3b602ae814916ad|d68d4f794946c5afad283dbe02ca086111bebeecc6a4269fd0c668253c961f3e
pictures|appstore/screenshots/raw/iphone-duo/05-species-detail.png|c334ebab46309795af3be6a01e2e784e37bc04d2e1775e33b719897ecefd61b3|39afd93381d5a5e6e6da8c80d482cd973b7c3b327ffeea7db3ef5ad87718b822
pictures|fastlane/metadata/android/en-US/images/tenInchScreenshots/1.png|f86f49730720232971dabc1d2d13047efff49babcc83ee6d51828135cd4f3f22|7813605c66c085295371e7504b3ee667a202ee1e1cc0ca03edee84124135f1c2
pictures|fastlane/metadata/android/en-US/images/tenInchScreenshots/4.png|17d45390ab3751b0a7776d97dfed9ef7d3d0ad31cfe3340f98b07a848547035c|5411733137bcf21001183da9c1155046e7b9313e59a3e8da69fccfbf1b566a16
pictures|pipeline/app-store-listing-polish/asc/composed-frames-checksums.json|158f468f8674fa890e21d594418c95da6fef6e1c3f171df58fdf6199bb5c729f|2a636f99c7fcde1aebf83dd43872d92dc95dab733f5fbe454291ea39ae14398d
pictures|pipeline/app-store-listing-polish/asc/composed-frames-checksums.txt|da534ecf5e37d2bc3fcd20619f06c06df6362c5950e48c985fb39368c5e0315a|8d45d95f0406a7e9c4b8dcccb68e7e5f3071511137152e39329e0a4b47862432
pictures|website/assets/shots/family-tree.webp|b2046db750f6519f9e997a953d32ff98ae44eddc92109a936b2a68b0ae1c17c0|22ef443bb9839a8595308c945f44cec7a9e9e91007cec9710c24ea1611e8cd78
pictures|website/assets/shots/map-dark.webp|43b37d630fd9275a0f5dcc2784936625448d5f1cbb5f403961ffcfe6bd7e99b6|7c32dfbc7e37841e724ef76f83c76ec821d1d0b2fb7aa7d2ab8ea25cafa3f7d2
pictures|website/assets/shots/map.webp|896e8325751138fb8c6af43fd15c5fa24570da5dca979b6428aebae6a457c2da|fa2857f34d015f22d92451212204b78652f0f1244335399bf067ef28a092532e
pictures|website/assets/shots/species.webp|f7a924f48de5fc81135c5778ace50bd987bec72e54b4ac4500b6f387905e20f2|542a0c4a1bf5fcb8977e10a16ab0666c00b64abc3f7c1066a37a41fbfb5e20cf
demo-csv|website/demo/snowraven-demo-ebird-backup.csv|4aee97018e9444688bf497673c44ad2abfcabc2a0d9e94e29a66700df6087299|715798b21c874f6113f760a9ecd8906f66586eb08ce69487dde483e5b8b60582
capture-tools|website/tools/capture-lib.mjs|e323a60d81e4e7d75d4c2377b811579a500662d77f13fd857441069d2af242cf|7706dcd5d71cbaac4fde907bb2d2c653966067adb3f6ed26e8a42efafd9cf3be
EOF
)

# held input|sha256, relative to held/
HELD_INPUTS=$(cat <<'EOF'
version-1.0.86.patch|4757736ae5195f22e566df10933be1c1a6c48dd15815fd49a953d97ef906bf4b
capture-tools.patch|1aa31a221a58f24a97dd0853eacd818a91ebcc7a1f6be9bb1d77971d3878b6bd
whats-new.txt|6dd8970124bb4e9cc252c1cf7abd75d45cfee83f5f9b567580ebefbbd8fc7efc
whats-new-guard.test.ts.in|e76fdd7f4255fce8b646b14617905d18513b534fba9d551700133ccadae058c1
refresh-demo-csv.sh|645781d9826ba5b5476578bbf4c10d00e777c01bab34b3b418f5c674cc74492c
pictures/pipeline/app-store-listing-polish/asc/composed-frames-checksums.json|2a636f99c7fcde1aebf83dd43872d92dc95dab733f5fbe454291ea39ae14398d
pictures/pipeline/app-store-listing-polish/asc/composed-frames-checksums.txt|8d45d95f0406a7e9c4b8dcccb68e7e5f3071511137152e39329e0a4b47862432
pictures/appstore/screenshots/ipad-13/01-map-explorer.png|97bc4a196f0ad2af4c5d58eaf8c876c9a07b16a29cc7fda7c4f42ff84aafd774
pictures/appstore/screenshots/ipad-13/05-species-detail.png|257e1dfc6d11dfff1e9691a2e729907c4008b78ad607d9c9ea947a0109a605f9
pictures/appstore/screenshots/iphone-6.9/05-species-detail.png|dce655aac080ad91d1caf23303b3a5c3f223958ba2e63daf8da1ea2b7c91f9b5
pictures/appstore/screenshots/raw/ipad-13/01-map-explorer.png|003c865dcb8312a4ba1b77d1521c276c8b749fc411d5df29cb4014e13213efa7
pictures/appstore/screenshots/raw/ipad-13/05-species-detail.png|5523053d8d094cc14a2f0064652fb9460ac1239d245f9bc9f9864ddcc46be106
pictures/appstore/screenshots/raw/iphone-6.9/05-species-detail.png|6438f2936cb844e28e200e23d27792682dad677760e0a7e772d6ab509ffbe242
pictures/appstore/screenshots/raw/iphone-duo/01-map-explorer.png|d68d4f794946c5afad283dbe02ca086111bebeecc6a4269fd0c668253c961f3e
pictures/appstore/screenshots/raw/iphone-duo/05-species-detail.png|39afd93381d5a5e6e6da8c80d482cd973b7c3b327ffeea7db3ef5ad87718b822
pictures/appstore/screenshots/iphone-duo/01-map-explorer.png|ad9d37077393e90e6c2a8e5b3b88bc87cbfaeaeb1cd558bb41a9e008a080e8ce
pictures/appstore/screenshots/iphone-duo/05-species-detail.png|99287fe8ded2be7a31813f0e381eec19bb446a33156d031054eaab63f91e8d10
pictures/website/assets/shots/family-tree.webp|22ef443bb9839a8595308c945f44cec7a9e9e91007cec9710c24ea1611e8cd78
pictures/website/assets/shots/map-dark.webp|7c32dfbc7e37841e724ef76f83c76ec821d1d0b2fb7aa7d2ab8ea25cafa3f7d2
pictures/website/assets/shots/map.webp|fa2857f34d015f22d92451212204b78652f0f1244335399bf067ef28a092532e
pictures/website/assets/shots/species.webp|542a0c4a1bf5fcb8977e10a16ab0666c00b64abc3f7c1066a37a41fbfb5e20cf
pictures/fastlane/metadata/android/en-US/images/tenInchScreenshots/1.png|7813605c66c085295371e7504b3ee667a202ee1e1cc0ca03edee84124135f1c2
pictures/fastlane/metadata/android/en-US/images/tenInchScreenshots/4.png|5411733137bcf21001183da9c1155046e7b9313e59a3e8da69fccfbf1b566a16
EOF
)

echo "repository: $ROOT"
echo "groups: $GROUPS_WANTED"
[ "$DRY" = 1 ] && echo "DRY RUN: checks only, nothing is written"

# 1. Every held input has the measured bytes.
bad=0
while IFS='|' read -r rel want_sha; do
  [ -n "$rel" ] || continue
  if [ "$rel" = whats-new.txt ] && [ "$TEXT_CHANGED" = 1 ]; then continue; fi
  got=$(sha "$HELD/$rel")
  if [ "$got" != "$want_sha" ]; then echo "  held input differs from the measured bytes: $rel" >&2; bad=1; fi
done <<EOF2
$HELD_INPUTS
EOF2
[ "$bad" = 0 ] || die "a held input changed since it was measured"
echo "held inputs: all match the measured bytes"

# 2. The What's New line (and, if changed, its shape).
TEXT_FILE=$HELD/whats-new.txt
if [ "$TEXT_CHANGED" = 1 ]; then
  python3 -I - "$TEXT_FILE" <<'PY' || die "whats-new.txt is not one plain sentence (see the header)"
import sys
raw = open(sys.argv[1], 'rb').read()
t = raw.decode('ascii')
assert t.endswith('\n') and t.count('\n') == 1, 'one line ending in a newline'
s = t[:-1]
assert s and s.endswith('.') and len(t) <= 500, 'ends in a period, under 500 with the newline'
assert '"' not in s and '\\' not in s and '\u2014' not in s
import re
assert len([x for x in re.split(r'(?<=\.)\s+', s) if x]) == 1, 'one sentence'
PY
  TEXT_SHA=$(sha "$TEXT_FILE")
  GUARD_SHA=$(python3 -I -c 'import sys,hashlib;t=open(sys.argv[1]).read().rstrip("\n");g=open(sys.argv[2]).read().replace("__WHATS_NEW_TEXT__",t);print(hashlib.sha256(g.encode()).hexdigest())' "$TEXT_FILE" "$HELD/whats-new-guard.test.ts.in")
  echo "What's New: changed text accepted by its shape checks"
else
  TEXT_SHA=
  GUARD_SHA=
fi

# 3. Every target of a selected group is exactly BEFORE or exactly AFTER, and no group is half applied.
plan=""
for g in $ALL; do
  want "$g" || continue
  n=0; nb=0; na=0
  while IFS='|' read -r grp rel before after; do
    [ "$grp" = "$g" ] || continue
    if [ "$g" = changelogs ] && [ -n "$TEXT_SHA" ]; then
      case "$rel" in *.txt) after=$TEXT_SHA ;; *.test.ts) after=$GUARD_SHA ;; esac
    fi
    n=$((n + 1))
    now=$(sha "$ROOT/$rel")
    if [ "$now" = "$after" ]; then na=$((na + 1))
    elif [ "$now" = "$before" ]; then nb=$((nb + 1)); plan="$plan$g|$rel
"
    else echo "  $rel is neither the measured before nor after (now $now)" >&2; bad=1
    fi
  done <<EOF3
$TARGETS
EOF3
  [ "$bad" = 0 ] || die "group $g: a file it writes has changed since it was measured"
  if [ "$na" -eq "$n" ]; then echo "group $g: already applied ($n files)"
  elif [ "$nb" -eq "$n" ]; then echo "group $g: to apply ($n files)"
  else die "group $g is half applied ($na of $n files already written); restore those files and re-run"
  fi
done
[ "$bad" = 0 ] || exit 1

# 4. Patches apply cleanly where they are still to apply.
if want version && printf '%s' "$plan" | grep -q '^version|'; then
  git -C "$ROOT" apply --check "$HELD/version-1.0.86.patch" || die "version-1.0.86.patch does not apply"
fi
if want capture-tools && printf '%s' "$plan" | grep -q '^capture-tools|'; then
  git -C "$ROOT" apply --check "$HELD/capture-tools.patch" || die "capture-tools.patch does not apply"
fi

if [ -z "$plan" ]; then echo "nothing to write"; exit 0; fi
echo "files to write:"
printf '%s' "$plan" | sed 's/^\([^|]*\)|/  [\1] /'
[ "$DRY" = 1 ] && { echo "DRY RUN: nothing written"; exit 0; }

# 5. Write, group by group.
if printf '%s' "$plan" | grep -q '^version|'; then
  git -C "$ROOT" apply "$HELD/version-1.0.86.patch"
fi
if printf '%s' "$plan" | grep -q '^changelogs|'; then
  python3 -I - "$ROOT" "$TEXT_FILE" "$HELD/whats-new-guard.test.ts.in" <<'PY'
import sys
root, text_file, tmpl = sys.argv[1:4]
text = open(text_file, encoding='ascii').read()
for n in (1, 2, 4):
    with open(f'{root}/fastlane/metadata/android/en-US/changelogs/{10 * 1000086 + n}.txt', 'w', encoding='ascii', newline='\n') as f:
        f.write(text)
guard = open(tmpl, encoding='utf-8').read().replace('__WHATS_NEW_TEXT__', text.rstrip('\n'))
with open(f'{root}/frontend/src/lib/slashSpuhWhatsNew1086PublishedClaims.test.ts', 'w', encoding='utf-8', newline='\n') as f:
    f.write(guard)
PY
fi
if printf '%s' "$plan" | grep -q '^pictures|'; then
  printf '%s' "$plan" | grep '^pictures|' | cut -d'|' -f2 | while read -r rel; do
    mkdir -p "$(dirname "$ROOT/$rel")"
    cp "$HELD/pictures/$rel" "$ROOT/$rel"
  done
fi
if printf '%s' "$plan" | grep -q '^demo-csv|'; then
  sh "$HELD/refresh-demo-csv.sh"
fi
if printf '%s' "$plan" | grep -q '^capture-tools|'; then
  git -C "$ROOT" apply "$HELD/capture-tools.patch"
fi

# 6. Read back every target of the selected groups.
fail=0
while IFS='|' read -r grp rel before after; do
  want "$grp" || continue
  if [ "$grp" = changelogs ] && [ -n "$TEXT_SHA" ]; then
    case "$rel" in *.txt) after=$TEXT_SHA ;; *.test.ts) after=$GUARD_SHA ;; esac
  fi
  [ "$(sha "$ROOT/$rel")" = "$after" ] || { echo "  read-back differs: $rel" >&2; fail=1; }
done <<EOF4
$TARGETS
EOF4
[ "$fail" = 0 ] || die "a written file does not read back as measured"
echo "applied and read back: every file of the selected groups has its measured bytes"
echo "next: the guards (cd frontend && npx vitest run src/lib/androidVersionSource.test.ts src/lib/fastlaneMetadata.test.ts src/lib/fdroidRecipe.test.ts src/lib/icloudKeysPublishedClaims.test.ts src/lib/iosSceneManifest.test.ts src/lib/slashSpuhWhatsNew1086PublishedClaims.test.ts), npm run typecheck, and the website tools tests"
