#!/bin/bash
# seed.sh <serial> <demo-dir> : seed the synthetic demo dataset into the app's data folder as root.
# <demo-dir> holds ebird-backup.csv, ml-export.csv and metadata.json from website/tools/gen-demo-data.mjs
# (every submission id in the made-up S9 range; the script refuses anything else). No key is written.
set -eu
. "$(dirname "$0")/env.sh"
SER=$1; DEMO=$2; D=/data/user/0/$PKG
bad=$(awk -F, 'NR>1{print $1}' "$DEMO/ebird-backup.csv" | grep -vc '^S9[0-9]*$' || true)
[ "$bad" = "0" ] || { echo "refused: $bad submission ids outside the synthetic S9 range"; exit 1; }
"$ADB" -s "$SER" root >/dev/null 2>&1; sleep 1; "$ADB" -s "$SER" wait-for-device
"$ADB" -s "$SER" shell am force-stop $PKG
"$ADB" -s "$SER" shell "rm -rf /data/local/tmp/srseed; mkdir -p /data/local/tmp/srseed"
for f in ebird-backup.csv ml-export.csv metadata.json; do "$ADB" -s "$SER" push "$DEMO/$f" /data/local/tmp/srseed/$f >/dev/null; done
printf '%s' '{"welcomeSeen":true,"map-defaults":{"lat":40.73,"lng":-73.95,"dist":5},"theme":"light"}' > "$DEMO/../settings.seed.json"
"$ADB" -s "$SER" push "$DEMO/../settings.seed.json" /data/local/tmp/srseed/settings.json >/dev/null
"$ADB" -s "$SER" shell "
  set -e
  OWN=\$(stat -c '%u:%g' $D); CTX=\$(ls -Zd $D | awk '{print \$1}')
  rm -rf $D/data; mkdir -p $D/data
  cp /data/local/tmp/srseed/* $D/data/
  chown -R \$OWN $D/data; chmod 700 $D/data; chmod 600 $D/data/*; chcon -R \$CTX $D/data
  rm -rf /data/local/tmp/srseed
  ls -laZ $D/data | sed 's/^/  /'
"
