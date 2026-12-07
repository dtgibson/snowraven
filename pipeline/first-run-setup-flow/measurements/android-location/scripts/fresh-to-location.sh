#!/bin/bash
# fresh-to-location.sh <serial> : stop, clear data (which also resets the permission), launch,
# and walk the first-run flow to the location step, importing nothing and entering no key.
. "$(dirname "$0")/env.sh"; SER=$1; U="python3 $(dirname "$0")/ui.py $SER"
a shell am force-stop $PKG; a shell pm clear $PKG >/dev/null; a logcat -c
a shell am start -W -n $PKG/.MainActivity | grep -E "LaunchState|TotalTime" | tr '\n' ' '; echo
for i in 1 2 3 4 5 6 7 8; do $U has 'Begin setup' >/dev/null 2>&1 && break; sleep 1; done
$U tap 'Begin setup' >/dev/null; sleep 1.5
for i in 2 3 4 5; do
  $U dump | grep -oE "STEP [0-9] OF [0-9]" | head -1
  $U tap 'Not now' >/dev/null || { echo "no Not now at step $i"; exit 1; }; sleep 1.5
done
$U dump | grep -oE "STEP [0-9] OF [0-9]" | head -1
a shell dumpsys activity activities | grep -m1 topResumedActivity | grep -oE 'u0 [^ ]+'
echo "permission dialogs so far: $(a logcat -d | grep -c GrantPermissionsActivity)"
