# lib.sh: helpers for the attempt-2 permission runs. Source after setting SER.
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; . "$HERE/env.sh"
U0() { python3 "$HERE/ui.py" "$SER" "$@"; }
# a tap on a node that sits in the bottom strip of the screen scrolls it up first: on the AOSP image
# the three-button bar covers that strip, and a tap there lands on Home
U() { if [ "$1" = tap ] && [ "$2" != "--search" ]; then local p; p=$(U0 dump | python3 "$HERE/xy.py" "$2"); local y=${p#* }; if [ -n "$p" ] && [ "$y" -gt 2180 ]; then a shell input swipe 540 1700 540 $(( 1700 - (y - 1700) )) 250; sleep 0.8; fi; fi; U0 "$@"; }
REQ_RX='START u0 .*REQUEST_PERMISSIONS'
reqs() { a logcat -d 2>/dev/null | grep -cE "$REQ_RX"; }
badlines() { a logcat -d 2>/dev/null | grep -E 'rapidActivityLaunch|has died|FATAL EXCEPTION|ANR in |FORTIFY|Background activity launch blocked|Force finishing activity' | grep -iE "snowraven|permissioncontroller|rapidActivityLaunch|FORTIFY" | cut -c1-200; }
pid() { a shell pidof $PKG 2>/dev/null | tr -d '\r'; }
perm() { a shell dumpsys package $PKG | grep -E 'android.permission.ACCESS_(FINE|COARSE)_LOCATION: granted' | sed -E 's/^ +android.permission.//; s/, flags=.*//' | tr '\n' ' '; }
top() { a shell dumpsys activity activities | grep -m1 topResumedActivity | grep -oE 'u0 [^ ]+' ; }
waitfor() { for k in $(seq 1 "${2:-10}"); do U has "$1" >/dev/null 2>&1 && return 0; sleep 0.7; done; return 1; }
# the app's visible text about location, one line
loctext() { U dump | grep -E "pkg=$PKG" | sed -E "s/.*text='([^']*)'.*desc='([^']*)'.*/\1\2/; s/.*text=\"([^\"]*)\".*/\1/" | grep -iE "location|timed out|try again|allowed|asks|waiting|Android" | grep -vE "^(Center the map on my location|Use my location)$" | tr '\n' '|' | cut -c1-${1:-700}; }
state() { echo "  [$1] reqs=$(reqs) pid=$(pid) perm: $(perm) top: $(top)"; b=$(badlines); [ -n "$b" ] && echo "  BAD: $b"; return 0; }
DLG='com\.(google\.)?android\.permissioncontroller'
dialog() { U dump | grep -E "pkg=$DLG" | sed -E "s/.*text='([^']*)'.*desc='([^']*)'.*/\1\2/" | grep -v '^$' | tr '\n' '|'; }
dialog_open() { top | grep -q GrantPermissionsActivity; }
press() { R0=$(reqs); P0=$(pid); U tap "$@" >/dev/null || echo "  (no control matched $1)"; }
answer() { for rx in "$@"; do waitfor "$rx" 10 || { echo "  no dialog button matched $rx; dialog: $(dialog)"; return 1; }; U tap "$rx" >/dev/null; sleep 0.5; done; }
after() { sleep "${1:-2.5}"; echo "  requests this press: $(( $(reqs) - R0 )); pid $P0 -> $(pid); $(perm); top $(top)"; b=$(badlines); [ -n "$b" ] && echo "  BAD: $b"; echo "  text: $(loctext 900)"; return 0; }
savelog() { a logcat -d -v threadtime > "$HERE/../raw/$1.logcat.txt" 2>/dev/null; }
relaunch() { a shell am force-stop $PKG; sleep 1; a shell am start -W -n $PKG/.MainActivity | grep -E "LaunchState" | tr -d '\r' | tr '\n' ' '; }
openmap() { waitfor "Map Explorer" 20; U tap "Map Explorer" >/dev/null; sleep "${1:-6}"; }
# a first-run launch that keeps Android's permission state: the app's own data folder is emptied as root, no pm clear
firstrun_keep_perm() { a root >/dev/null 2>&1; sleep 1; a wait-for-device; a shell am force-stop $PKG; a shell "rm -rf /data/user/0/$PKG/data"; a shell am start -W -n $PKG/.MainActivity | grep -E "LaunchState" | tr -d '\r' | tr '\n' ' '; waitfor "Begin setup" 15 || { echo "no flow"; return 1; }; U tap "Begin setup" >/dev/null; sleep 1.5; for i in 2 3 4 5; do U tap "Not now" >/dev/null || { echo "no Not now at step $i"; return 1; }; sleep 1.5; done; U dump | grep -oE "STEP [0-9] OF [0-9]" | head -1; }
seed() { bash "$HERE/seed.sh" "$SER" "$HERE/../tree/website/tools/demo-data" >/dev/null 2>&1 && echo "  seeded"; }
MADE_UP_LNG=-73.8000; MADE_UP_LAT=40.6500
fixes_on() { ( while [ ! -e "$HERE/../raw/.stopfix" ]; do a emu geo fix $MADE_UP_LNG $MADE_UP_LAT >/dev/null 2>&1; sleep 1; done ) & FIXPID=$!; }
fixes_off() { touch "$HERE/../raw/.stopfix"; wait $FIXPID 2>/dev/null; rm -f "$HERE/../raw/.stopfix"; }
fresh_flow() { a shell am force-stop $PKG; a shell pm clear $PKG >/dev/null; a logcat -c; a shell am start -W -n $PKG/.MainActivity | grep -E "LaunchState" | tr -d '\r' | tr '\n' ' '; waitfor "Begin setup" 15 || { echo "no flow"; return 1; }; U tap "Begin setup" >/dev/null; sleep 1.5; for i in 2 3 4 5; do U tap "Not now" >/dev/null || { echo "no Not now at step $i"; return 1; }; sleep 1.5; done; echo "$(U0 dump | grep -oE "STEP [0-9] OF [0-9]" | head -1); top $(top); requests so far $(reqs)"; }
fresh_map() { a shell am force-stop $PKG; a shell pm clear $PKG >/dev/null; seed; a logcat -c; a shell am start -W -n $PKG/.MainActivity | grep -E "LaunchState" | tr -d '\r' | tr '\n' ' '; openmap; }
# center of the first node whose text or desc fullmatches the regex, as "x y"
xy() { U0 dump | python3 "$HERE/xy.py" "$1"; }
reqtimes() { a logcat -d -v threadtime 2>/dev/null | grep -E "$REQ_RX" | awk '{print $2}' | tail -n "${1:-10}" | tr '\n' ' '; }
# Android's own Settings, the app's Location permission page; then pick an option by regex
settings_location() { a shell am force-stop com.android.settings; a shell am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:$PKG >/dev/null 2>&1; sleep 2; if ! U has "Location access for this app" >/dev/null 2>&1; then waitfor "Permissions" 10 || { echo "  no Permissions row"; return 1; }; U tap "Permissions" >/dev/null; waitfor "Location" 10 || { echo "  no Location row"; return 1; }; U tap "Location" >/dev/null; sleep 1.2; fi; waitfor "$1" 8 || { echo "  no option $1: $(U dump | sed -E "s/.*text='([^']*)'.*/\1/" | grep -v '^$' | tr '\n' '|' | cut -c1-300)"; return 1; }; U tap "$1" >/dev/null; sleep 1; }
back_to_app() { a shell am start -n $PKG/.MainActivity >/dev/null 2>&1; sleep "${1:-2.5}"; }
