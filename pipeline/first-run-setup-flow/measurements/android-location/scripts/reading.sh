#!/bin/bash
# reading.sh <serial> <label> <1|2|3|4|5> <outdir> <demo-dir>
# One reading of the Android location re-measurement (first-run-setup-flow schema 23.4), in the
# shape of android-release's sb-launch.sh and pcap-launch.sh: from a stopped app with cleared data,
# every TCP and UDP socket on the device with its process, pid and uid, sampled every two seconds
# (at least fifteen samples), under an on-device capture of every packet that is not adb's, plus the
# kernel's own record of each new outbound connection with the uid that opened it (NFLOG group 5).
#   1  idle cold start, nothing touched
#   2  demo data seeded, no key, the Map Explorer's My Sightings view opened
#   3  as 2, the emulator sending a fixed made-up point; the location button pressed; Android's
#      dialog answered Precise and While using the app; sampled until 30 s after the pin
#   4  as 3 with the gps provider replaced by a test provider that reports nothing; through the
#      ten seconds to the app's message, then 20 s more
#   5  as 3 with the made-up point sent every second and Android's dialog answered Approximate
#      and While using the app (added in attempt 2, once an approximate grant gives a position)
# Raw output: <outdir>/<label>-r<n>-ss.log, -cap.pcap, -nflog.pcap, -newconn.log, -events.log,
# -logcat.log, -end.png. Nothing here enters a key or uses any data but the synthetic demo set.
set -u
. "$(dirname "$0")/env.sh"
SER=$1; LABEL=$2; N=$3; OUT=$4; DEMO=$5
HERE="$(cd "$(dirname "$0")" && pwd)"; U="python3 $HERE/ui.py $SER"
B="$OUT/$LABEL-r$N"; mkdir -p "$OUT"
MADE_UP_LNG=-73.8000; MADE_UP_LAT=40.6500     # a made-up point inside the demo data's area
ev() { echo "$(date '+%H:%M:%S') $*" | tee -a "$B-events.log"; }
a root >/dev/null 2>&1; sleep 1; a wait-for-device
: > "$B-events.log"
UID_=$(a shell cmd package list packages -U $PKG | grep -oE 'uid:[0-9]+' | head -1 | cut -d: -f2)
IMG=$(a shell getprop ro.product.name | tr -d '\r')
WV=$(a shell dumpsys webviewupdate | grep -m1 "Current WebView package" | tr -d '\r' | sed 's/^ *//')
ev "reading $N on $IMG, app uid $UID_, $WV"
a shell am force-stop $PKG; a shell pm clear $PKG >/dev/null
a shell cmd location providers remove-test-provider gps >/dev/null 2>&1
if [ "$N" -ge 2 ]; then bash "$HERE/seed.sh" "$SER" "$DEMO" >/dev/null || { echo "seed failed"; exit 1; }; ev "demo data seeded, no key"; fi
if [ "$N" = 3 ]; then a emu geo fix $MADE_UP_LNG $MADE_UP_LAT >/dev/null; ev "emulator sending the made-up point $MADE_UP_LAT,$MADE_UP_LNG"; fi
FIXER=""
if [ "$N" = 5 ]; then rm -f "$B.stopfix"; ( while [ ! -e "$B.stopfix" ]; do a emu geo fix $MADE_UP_LNG $MADE_UP_LAT >/dev/null 2>&1; sleep 1; done ) & FIXER=$!; ev "emulator sending the made-up point $MADE_UP_LAT,$MADE_UP_LNG every second"; fi
if [ "$N" = 4 ]; then
  a shell appops set 2000 android:mock_location allow >/dev/null 2>&1
  a shell cmd location providers add-test-provider gps; a shell cmd location providers set-test-provider-enabled gps true
  ev "gps replaced by a test provider that reports nothing"
fi
# empty the system resolver's cache, so every name the reading connects to is asked for inside it:
# the radios are turned off and on, which gives the networks new ids with empty caches
a shell "cmd connectivity airplane-mode enable"; sleep 3; a shell "cmd connectivity airplane-mode disable; svc wifi enable; svc data enable"
for k in $(seq 1 30); do a shell "dumpsys connectivity" 2>/dev/null | grep -q "VALIDATED" && break; sleep 1; done
sleep 20; ev "resolver cache emptied (radios off and on), network validated, 20 s settle"
# the kernel's record of new outbound connections with the opening uid
a shell "iptables -C OUTPUT -m conntrack --ctstate NEW -j NFLOG --nflog-group 5 2>/dev/null || iptables -I OUTPUT 1 -m conntrack --ctstate NEW -j NFLOG --nflog-group 5; ip6tables -C OUTPUT -m conntrack --ctstate NEW -j NFLOG --nflog-group 5 2>/dev/null || ip6tables -I OUTPUT 1 -m conntrack --ctstate NEW -j NFLOG --nflog-group 5"
a shell "pkill tcpdump; rm -f /data/local/tmp/sr-cap.pcap /data/local/tmp/sr-nflog.pcap
  nohup tcpdump -i any -s 0 -w /data/local/tmp/sr-cap.pcap 'not port 5555' >/dev/null 2>&1 &
  nohup tcpdump -i nflog:5 -s 0 -w /data/local/tmp/sr-nflog.pcap >/dev/null 2>&1 &"
a logcat -c; sleep 3
echo "# image $IMG  app uid $UID_  $WV" > "$B-ss.log"
rm -f "$B.stop"
( n=0; while [ ! -e "$B.stop" ]; do n=$((n+1))
    PID=$(a shell pidof $PKG | tr -d '\r')
    { echo "== sample $n $(date '+%H:%M:%S') app pid ${PID:-none}"
      a shell "ss -tanpe 2>/dev/null | tail -n +2; echo '-- udp'; ss -uanpe 2>/dev/null | tail -n +2; echo '-- ps'; ps -A -o UID,PID,PPID,NAME" | tr -d '\r'; } >> "$B-ss.log"
    sleep 2; done ) &
SAMPLER=$!
ev "am start"; a shell am start -W -n $PKG/.MainActivity | grep -E "TotalTime|LaunchState" | tr '\n' ' ' >> "$B-events.log"; echo >> "$B-events.log"
waitfor() { for k in $(seq 1 "${2:-15}"); do $U has "$1" >/dev/null 2>&1 && return 0; sleep 1; done; return 1; }
appmsg() { $U dump | grep -iE 'timed out|try again|could not|Settings ' | grep -v '(0, 0, 0, 0)' | sed -E "s/.*text='([^']*)'.*/\\1/" | tr '\n' '|'; }
case "$N" in
  1) ev "touching nothing for 34 s"; sleep 34 ;;
  2|3|4|5)
    waitfor 'Map Explorer' 20 || ev "the navigation did not appear"
    $U tap 'Map Explorer' >/dev/null; ev "Map Explorer opened (My Sightings)"
    if [ "$N" = 2 ]; then sleep 32; fi
    if [ "$N" -ge 3 ]; then
      sleep 12; ev "map settled; pressing the location button"
      $U tap 'Center the map on my location' >/dev/null
      if waitfor '(?i)while using the app' 8; then
        if [ "$N" = 5 ]; then $U tap '(?i)approximate' >/dev/null; sleep 0.5; $U tap '(?i)while using the app' >/dev/null; ev "Android's dialog answered: Approximate, While using the app"
        else $U tap '(?i)precise' >/dev/null; sleep 0.5; $U tap '(?i)while using the app' >/dev/null; ev "Android's dialog answered: Precise, While using the app"; fi
      else ev "no dialog appeared"; fi
      if [ "$N" = 3 ] || [ "$N" = 5 ]; then
        sleep 5; ev "permission: fine $(a shell dumpsys package $PKG | grep -E 'ACCESS_FINE_LOCATION: granted' | grep -oE 'granted=[a-z]+'), coarse $(a shell dumpsys package $PKG | grep -E 'ACCESS_COARSE_LOCATION: granted' | grep -oE 'granted=[a-z]+')"
        ev "the app's message, if any: $(appmsg)"
        ev "location registrations: $(a shell dumpsys location | grep -E "registration .*$PKG" | grep -oE '(gps|fused|network|passive) provider \+registration' | sort | uniq -c | tr '\n' ';')"
        ev "sampling 30 s past the pin"; sleep 30
      else
        sleep 12; a exec-out screencap -p > "$B-at12s.png"; ev "twelve seconds past the grant; the app's message: $($U dump | grep -iE "location|timed out|try again|could not" | grep -vE "Center the map|Use my location|(0, 0, 0, 0)" | sed -E "s/.*text='([^']*)'.*/\1/" | tr '\n' '|')"
        ev "permission: $(a shell dumpsys package $PKG | grep -E 'ACCESS_FINE_LOCATION: granted' | grep -oE 'granted=[a-z]+')"
        ev "location registrations: $(a shell dumpsys location | grep -E "registration .*$PKG" | grep -oE '(gps|fused|network|passive) provider \+registration' | sort | uniq -c | tr '\n' ';')"
        sleep 20
      fi
    fi ;;
esac
[ "$N" -ge 3 ] && a shell dumpsys location | grep -E "^  [a-z]+ provider|registration |last location|target service|service=|ProviderRequest" | cut -c1-260 > "$B-dumpsys-location.txt"
a exec-out screencap -p > "$B-end.png"
ev "permission dialogs raised in the reading: $(a logcat -d | grep -cE 'START u0 .*REQUEST_PERMISSIONS')"
[ -n "$FIXER" ] && { touch "$B.stopfix"; wait $FIXER; rm -f "$B.stopfix"; }
touch "$B.stop"; wait $SAMPLER; rm -f "$B.stop"
a shell "pkill -INT tcpdump"; sleep 2
a pull /data/local/tmp/sr-cap.pcap "$B-cap.pcap" >/dev/null; a pull /data/local/tmp/sr-nflog.pcap "$B-nflog.pcap" >/dev/null
a logcat -d -v threadtime 2>/dev/null | grep -iE "safebrowsing|webview|chromium|cr_|variations|geoloc|LocationManager|REQUEST_PERMISSIONS" > "$B-logcat.log"
[ "$N" = 4 ] && { a shell cmd location providers remove-test-provider gps; ev "test provider removed"; }
python3 "$HERE/nflog2log.py" "$B-nflog.pcap" > "$B-newconn.log"
ev "done: $(grep -c '^== sample' "$B-ss.log") samples, capture $(wc -c < "$B-cap.pcap" | tr -d ' ') bytes, $(wc -l < "$B-newconn.log" | tr -d ' ') new connections logged"
python3 "$HERE/pcapnames.py" "$B-cap.pcap" "$B-ss.log" "$B-newconn.log" > "$B-names.md"
