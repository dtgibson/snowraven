#!/bin/zsh
# Read-only checks on the exported 1.0.88 IPA: version, both privacy manifests, signature, SDK.
#   verify-ipa.sh [<ipa>]
set -eu
REPO=${0:A:h:h:h:h}
IPA=${1:-$REPO/src-tauri/gen/apple/build/ipa-1.0.88.1/SnowRaven.ipa}
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
[ -f "$IPA" ] || { print "no IPA at $IPA"; exit 1; }
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
unzip -q "$IPA" -d "$tmp"
APP=$tmp/Payload/SnowRaven.app; EXT=$APP/PlugIns/snowraven_widgets.appex; bad=0
check() { if [ "$2" = "$3" ]; then print "ok    $1: $2"; else print "FAIL  $1: '$2', expected '$3'"; bad=1; fi }
for pair in "${APP}:snowraven_iOS" "${EXT}:snowraven_widgets"; do
  dir=${pair%%:*}; src=${pair##*:}
  check "$src build" "$(plutil -extract CFBundleVersion raw $dir/Info.plist)" 1.0.88.1
  check "$src SDK is 27.1 or later" "$(plutil -extract DTSDKName raw $dir/Info.plist | grep -cE '^iphoneos(27\.[1-9]|2[89]|[3-9][0-9])' || true)" 1
  if [ -f $dir/PrivacyInfo.xcprivacy ]; then
    a=$(plutil -convert json -o - $dir/PrivacyInfo.xcprivacy | python3 -I -c 'import json,sys; print(json.dumps(json.load(sys.stdin),sort_keys=True))')
    b=$(plutil -convert json -o - $REPO/src-tauri/gen/apple/$src/PrivacyInfo.xcprivacy | python3 -I -c 'import json,sys; print(json.dumps(json.load(sys.stdin),sort_keys=True))')
    [ "$a" = "$b" ] && print "ok    $src privacy manifest equals the committed one" || { print "FAIL  $src privacy manifest differs"; bad=1; }
  else print "FAIL  $src has no PrivacyInfo.xcprivacy"; bad=1; fi
done
check "privacy manifests in the IPA" "$(find $tmp -name PrivacyInfo.xcprivacy | wc -l | tr -d ' ')" 2
codesign --verify --deep --strict $APP && print "ok    signature" || bad=1
codesign -d --entitlements - --xml $EXT 2>/dev/null | grep -q group.com.dtgibson.snowraven && print "ok    widget App Group" || { print "FAIL  widget App Group missing"; bad=1; }
print "sha256 $(shasum -a 256 $IPA | cut -d' ' -f1)"
exit $bad
