#!/bin/bash
# apply-held.sh: the held first-run-setup-flow items outside the Android group.
#
#   bash pipeline/first-run-setup-flow/held/apply-held.sh <repo-root> <item> [<item> ...]
#   bash pipeline/first-run-setup-flow/held/apply-held.sh --check <repo-root> <item> ...
#
# Items: P1 P2 P3 P4 (privacy policy passages), P5 (App Review notes), P7 (the
# three F-Droid changelog files). Naming any of P1 to P4 adds the policy's
# date line. Every named item is checked first and nothing is written unless
# all of them apply or are already in place; an item already in the tree is
# reported and left alone, so a second run changes nothing and says so. P1
# names the Android app and is refused unless the Android location group is in
# the tree. Run each item only on the user's explicit yes to its text.
set -euo pipefail

HELD="$(cd "$(dirname "$0")" && pwd)"
CHECK=()
if [ "${1:-}" = "--check" ]; then CHECK=(--check); shift; fi
REPO="${1:?usage: apply-held.sh [--check] <repo-root> <item> [<item> ...]}"
shift
[ "$#" -gt 0 ] || { echo "name at least one item: P1 P2 P3 P4 P5 P7"; exit 2; }

ITEMS=()
need_date=0
for i in "$@"; do
  case "$i" in
    P1|P2|P3|P4) need_date=1 ;;
    P5|P7) ;;
    *) echo "unknown item $i (P1 P2 P3 P4 P5 P7; P6 is written in App Store Connect; P8 and P9 are the Android group)"; exit 2 ;;
  esac
  ITEMS+=("$i")
done
[ "$need_date" -eq 1 ] && ITEMS+=(date)

python3 "$HELD/tools/apply_edits.py" "${CHECK[@]+"${CHECK[@]}"}" "$REPO" "$HELD/tools/edits.json" "${ITEMS[@]}"
