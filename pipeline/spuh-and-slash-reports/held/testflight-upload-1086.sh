#!/bin/zsh -l
# SnowRaven 1.0.86 build 1 (1.0.86.1): TestFlight upload of the validated IPA.
# Adapted from 1.0.85's testflight-upload.sh. The IPA does not exist until the release commit's
# iOS archive is exported, so its SHA-256 is given on the command line from that export's record.
#
#   testflight-upload-1086.sh [--sha256 <hex>]                   dry run: local checks, prints the
#                                                                altool commands, sends nothing
#   testflight-upload-1086.sh --sha256 <hex> --validate-only     local checks, then altool --validate-app
#                                                                (consumes nothing, uploads nothing)
#   testflight-upload-1086.sh --sha256 <hex> --execute           local checks, altool --validate-app, and
#                                                                only on "VERIFY SUCCEEDED" --upload-app
#
# The IPA is <repo>/src-tauri/gen/apple/build/ipa-1.0.86.1/SnowRaven.ipa (gitignored), the repository
# found from this file's place (pipeline/spuh-and-slash-reports/held/). Logs go beside it in
# src-tauri/gen/apple/build/altool-logs-1.0.86.1/ (gitignored too).
#
# Runs as a login shell (#!/bin/zsh -l) so APPLE_API_KEY_ID and APPLE_API_ISSUER_ID come from the
# login profile. Their values are never printed: the commands are echoed with the variable NAMES,
# and only presence and length are reported. DEVELOPER_DIR is exported in this shell, or bare xcrun
# cannot find altool (release skill, 0.5.93). Run it outside the Bash sandbox: altool needs the network.
set -eu
setopt pipefail

REPO=${0:A:h:h:h:h}
IPA=$REPO/src-tauri/gen/apple/build/ipa-1.0.86.1/SnowRaven.ipa
LOGDIR=$REPO/src-tauri/gen/apple/build/altool-logs-1.0.86.1
EXPECTED_SHORT=1.0.86
EXPECTED_BUILD=1.0.86.1

mode=dry
EXPECTED_SHA256=
while [ $# -gt 0 ]; do
  case "$1" in
    --sha256) EXPECTED_SHA256=${2:-}; shift 2 ;;
    --validate-only) mode=validate; shift ;;
    --execute) mode=execute; shift ;;
    *) echo "usage: $0 [--sha256 <hex>] [--validate-only | --execute]" >&2; exit 2 ;;
  esac
done

export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fail() { echo "REFUSED: $*" >&2; exit 1; }

VALIDATE_SHOWN='xcrun altool --validate-app -f "'$IPA'" -t ios --apiKey "$APPLE_API_KEY_ID" --apiIssuer "$APPLE_API_ISSUER_ID"'
UPLOAD_SHOWN='xcrun altool --upload-app -f "'$IPA'" -t ios --apiKey "$APPLE_API_KEY_ID" --apiIssuer "$APPLE_API_ISSUER_ID"'

echo "mode: $mode"
echo "IPA: $IPA"
if [ ! -f "$IPA" ]; then
  [ "$mode" = dry ] || fail "the IPA is missing (export the release commit's archive first)"
  echo "the IPA is not built yet: the local checks below are skipped in this dry run"
else
  if [ -z "$EXPECTED_SHA256" ]; then
    [ "$mode" = dry ] || fail "give --sha256 <hex>, the IPA's SHA-256 as recorded at the export"
    echo "no --sha256 given: the hash is printed, not checked, in this dry run"
  fi
  [ -z "$EXPECTED_SHA256" ] || print -r -- "$EXPECTED_SHA256" | grep -Eq '^[0-9a-f]{64}$' || fail "--sha256 must be 64 lowercase hex characters"
  actual_bytes=$(stat -f %z "$IPA")
  actual_sha=$(shasum -a 256 "$IPA" | awk '{print $1}')
  echo "size: $actual_bytes bytes"
  echo "sha256: $actual_sha"
  if [ -n "$EXPECTED_SHA256" ]; then
    [ "$actual_sha" = "$EXPECTED_SHA256" ] || fail "SHA-256 differs from the recorded IPA ($EXPECTED_SHA256)"
    echo "sha256 matches the recorded value"
  fi
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  unzip -p "$IPA" Payload/SnowRaven.app/Info.plist > "$tmp/Info.plist"
  short=$(plutil -extract CFBundleShortVersionString raw "$tmp/Info.plist")
  build=$(plutil -extract CFBundleVersion raw "$tmp/Info.plist")
  bid=$(plutil -extract CFBundleIdentifier raw "$tmp/Info.plist")
  echo "inside the IPA: $bid $short ($build)"
  [ "$short" = "$EXPECTED_SHORT" ] && [ "$build" = "$EXPECTED_BUILD" ] && [ "$bid" = "com.dtgibson.snowraven" ] || fail "the IPA's stamped version or bundle id is not $EXPECTED_SHORT ($EXPECTED_BUILD)"
fi

[ -n "${APPLE_API_KEY_ID:-}" ] || fail "APPLE_API_KEY_ID is not set in the login shell"
[ -n "${APPLE_API_ISSUER_ID:-}" ] || fail "APPLE_API_ISSUER_ID is not set in the login shell"
echo "APPLE_API_KEY_ID present (length ${#APPLE_API_KEY_ID}); APPLE_API_ISSUER_ID present (length ${#APPLE_API_ISSUER_ID})"
[ -f "$HOME/.appstoreconnect/private_keys/AuthKey_${APPLE_API_KEY_ID}.p8" ] || fail "the .p8 for APPLE_API_KEY_ID is not in the private_keys folder"
echo "the key file for APPLE_API_KEY_ID is present"
xcrun --find altool > /dev/null || fail "xcrun cannot find altool with DEVELOPER_DIR=$DEVELOPER_DIR"

if [ "$mode" = dry ]; then
  echo "DRY RUN. With --sha256 <hex> --execute this script would run, in this shell (DEVELOPER_DIR exported):"
  echo "  1. $VALIDATE_SHOWN"
  echo "  2. only if step 1 prints \"VERIFY SUCCEEDED\": $UPLOAD_SHOWN"
  echo "Nothing was sent."
  exit 0
fi

mkdir -p "$LOGDIR"
stamp=$(date +%Y%m%d-%H%M%S)
echo "running: $VALIDATE_SHOWN"
xcrun altool --validate-app -f "$IPA" -t ios --apiKey "$APPLE_API_KEY_ID" --apiIssuer "$APPLE_API_ISSUER_ID" 2>&1 | tee "$LOGDIR/validate-$stamp.log"
grep -q 'VERIFY SUCCEEDED' "$LOGDIR/validate-$stamp.log" || fail "--validate-app did not print VERIFY SUCCEEDED; nothing uploaded"
[ "$mode" = validate ] && { echo "validate only: nothing uploaded"; exit 0; }

# Re-check the bytes immediately before the upload, in case the file changed during validation.
[ "$(shasum -a 256 "$IPA" | awk '{print $1}')" = "$EXPECTED_SHA256" ] || fail "SHA-256 changed during validation"
echo "running: $UPLOAD_SHOWN"
xcrun altool --upload-app -f "$IPA" -t ios --apiKey "$APPLE_API_KEY_ID" --apiIssuer "$APPLE_API_ISSUER_ID" 2>&1 | tee "$LOGDIR/upload-$stamp.log"
grep -q 'UPLOAD SUCCEEDED' "$LOGDIR/upload-$stamp.log" || fail "altool did not print UPLOAD SUCCEEDED; read $LOGDIR/upload-$stamp.log"
grep -E 'Delivery UUID' "$LOGDIR/upload-$stamp.log" || true
echo "uploaded. Next: node asc-1086.mjs status until build $EXPECTED_BUILD reads VALID."
