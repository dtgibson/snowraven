#!/bin/zsh
# Read-only: every place 1.0.88 must read, after bump.py --really. Run from anywhere.
#   verify-bump.sh [<recipe commit expected, once the release commit exists>]
set -u
cd ${0:A:h:h:h:h} || exit 2
V=1.0.88; CODE=1000088; W=$(cat pipeline/fixes-and-tauri-2-13/held/whats-new.txt); bad=0
want() { # label, expected count, file, fixed string
  local n; n=$(grep -cF -- "$4" "$3" 2>/dev/null); n=${n:-0}
  if [ "$n" = "$2" ]; then print "ok    $1"; else print "FAIL  $1: $n of $2 in $3"; bad=1; fi
}
want "package.json" 1 frontend/package.json "\"version\": \"$V\""
want "tauri.conf version" 1 src-tauri/tauri.conf.json "\"version\": \"$V\""
want "tauri.conf versionCode" 1 src-tauri/tauri.conf.json "\"versionCode\": $CODE"
want "changelog heading" 1 CHANGELOG.md "## [$V] - "
want "changelog has no placeholder" 0 CHANGELOG.md "__DATE__"
want "website pill and its label" 1 website/index.html "aria-label=\"Version $V\">v$V<"
want "website footer" 1 website/index.html "SnowRaven v$V "
R=pipeline/android-release/fdroid/com.dtgibson.snowraven.yml
want "recipe entries" 3 $R "- versionName: $V"
want "recipe CLI" 3 $R "cargo install tauri-cli --version 2.13.1 --locked"
want "recipe old CLI gone" 0 $R "tauri-cli --version 2.11.2"
want "recipe CurrentVersion" 1 $R "CurrentVersion: $V"
want "recipe CurrentVersionCode" 1 $R "CurrentVersionCode: ${CODE}4"
want "app plist version" 1 src-tauri/gen/apple/snowraven_iOS/Info.plist "<string>$V</string>"
want "app plist build" 1 src-tauri/gen/apple/snowraven_iOS/Info.plist "<string>$V.1</string>"
want "widget plist build" 1 src-tauri/gen/apple/snowraven_widgets/Info.plist "<string>$V.1</string>"
want "CLI pin" 1 scripts/android/toolchain.env "TAURI_CLI_VERSION=2.13.1"
for n in 1 2 4; do
  want "recipe code ${CODE}$n" 1 $R "    versionCode: ${CODE}$n"
  want "F-Droid changelog ${CODE}$n" 1 fastlane/metadata/android/en-US/changelogs/${CODE}$n.txt "$W"
done
[ "$(head -12 frontend/package-lock.json | grep -cF "\"version\": \"$V\"")" = 2 ] && print "ok    package-lock" || { print "FAIL  package-lock"; bad=1; }
[ -e fastlane/metadata/android/en-US/changelogs/$CODE.txt ] && { print "FAIL  a changelog exists under the unsplit code"; bad=1; }
[ -e src-tauri/vendor/tao ] && { print "FAIL  src-tauri/vendor/tao came back in the merge"; bad=1; }
[ $# -gt 0 ] && want "recipe commit lines" 3 $R "    commit: $1"
[ $bad = 0 ] && print "ALL OK" || print "NOT OK"
print "Then the guards: cd frontend && npx vitest run src/lib/androidVersionSource.test.ts src/lib/icloudKeysPublishedClaims.test.ts src/lib/fastlaneMetadata.test.ts src/lib/fdroidRecipe.test.ts src/lib/iosSceneManifest.test.ts src/lib/tabsOpenAtTopWhatsNew1088PublishedClaims.test.ts"
exit $bad
