#!/bin/sh
# HELD: refresh the published demo eBird backup (website/demo/) with D-08's
# slash and spuh rows. website/ is published, so this runs only after the user
# has approved it (CLAUDE.md, "Published copy needs the user's approval first";
# website/tools/README.md asks for the copy to follow a generator change).
#
# What it changes: website/demo/snowraven-demo-ebird-backup.csv gains six rows
# (one per entry of SLASH_SPUH_ROWS in website/tools/gen-demo-data.mjs), all at
# Sterling Forest SP on checklists it already holds; nothing else in the file
# moves, and the media export (snowraven-demo-ml-export.csv) is unchanged.
# The file is the App Store reviewer's sample download (appstore/REVIEW_NOTES.md).
#
# It refuses unless the published file is exactly the one this run started
# from and the generator writes exactly the bytes this run measured, so it can
# be re-run safely and never applies half a change.
set -eu
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
DEST="$ROOT/website/demo/snowraven-demo-ebird-backup.csv"
ML="$ROOT/website/demo/snowraven-demo-ml-export.csv"
BEFORE=4aee97018e9444688bf497673c44ad2abfcabc2a0d9e94e29a66700df6087299
AFTER=715798b21c874f6113f760a9ecd8906f66586eb08ce69487dde483e5b8b60582
ML_SHA=f5dd5fce96b1948b60e8328efc5dcbc7004a61f886d7108f17564bc84db17eee

sha() { shasum -a 256 "$1" | cut -d' ' -f1; }

now=$(sha "$DEST")
if [ "$now" = "$AFTER" ]; then echo "already applied"; exit 0; fi
[ "$now" = "$BEFORE" ] || { echo "refusing: $DEST is not the file this run started from ($now)"; exit 1; }
[ "$(sha "$ML")" = "$ML_SHA" ] || { echo "refusing: the media export moved"; exit 1; }

TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT
( cd "$ROOT/website/tools" && node -e '
  import("./gen-demo-data.mjs").then(m => process.stdout.write(m.buildDemoData().ebirdCsv))
' ) > "$TMP"
[ "$(sha "$TMP")" = "$AFTER" ] || { echo "refusing: the generator no longer writes the measured bytes ($(sha "$TMP"))"; exit 1; }
cp "$TMP" "$DEST"
[ "$(sha "$DEST")" = "$AFTER" ] || { echo "copy failed"; exit 1; }
echo "applied: $DEST"
