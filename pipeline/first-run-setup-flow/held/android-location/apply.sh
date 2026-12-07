#!/bin/bash
# apply.sh: the Android location group (first-run-setup-flow, schema 23.3).
#
#   bash pipeline/first-run-setup-flow/held/android-location/apply.sh <repo-root>
#
# Applies 01-flip.patch, 02-policy-android.patch and 03-help-android.patch,
# and the policy's date line (held item "date", which goes with any policy
# passage, P8 included), all or none. Every patch is checked first; if any
# one cannot apply, nothing is written. On a tree that already has the whole
# group it changes nothing and says so. Run only on the user's explicit yes
# to P8 and P9: the policy and Help text in this group are published copy.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
HELD="$(dirname "$HERE")"
REPO="${1:?usage: apply.sh <repo-root>}"
cd "$REPO"

PATCHES=(01-flip 02-policy-android 03-help-android)
fwd=() ; rev=() ; bad=()
for p in "${PATCHES[@]}"; do
  if git apply --unidiff-zero --check "$HERE/$p.patch" 2>/dev/null; then
    fwd+=("$p")
  elif git apply --unidiff-zero --check -R "$HERE/$p.patch" 2>/dev/null; then
    rev+=("$p")
  else
    bad+=("$p")
  fi
done

if ! python3 "$HELD/tools/apply_edits.py" --check "$REPO" "$HELD/tools/edits.json" date >/dev/null; then
  echo "refused; nothing changed: the policy date line neither applies nor is already in place:"
  python3 "$HELD/tools/apply_edits.py" --check "$REPO" "$HELD/tools/edits.json" date || true
  exit 1
fi

if [ "${#rev[@]}" -eq "${#PATCHES[@]}" ]; then
  echo "the Android location group is already in this tree; the group changed nothing"
  # The date line goes with the group: put it in place if it is missing, else this says so.
  python3 "$HELD/tools/apply_edits.py" "$REPO" "$HELD/tools/edits.json" date
  exit 0
fi

if [ "${#fwd[@]}" -ne "${#PATCHES[@]}" ]; then
  echo "refused; nothing changed. The group applies whole or not at all:"
  for p in "${fwd[@]+"${fwd[@]}"}"; do echo "  $p: applies"; done
  for p in "${rev[@]+"${rev[@]}"}"; do echo "  $p: already in the tree"; done
  for p in "${bad[@]+"${bad[@]}"}"; do echo "  $p: does not apply (regenerate it against this tree)"; done
  exit 1
fi

done_list=()
for p in "${PATCHES[@]}"; do
  if git apply --unidiff-zero "$HERE/$p.patch"; then
    done_list+=("$p")
  else
    echo "failed on $p after a clean check; undoing the group"
    for q in "${done_list[@]+"${done_list[@]}"}"; do git apply --unidiff-zero -R "$HERE/$q.patch"; done
    exit 1
  fi
done
python3 "$HELD/tools/apply_edits.py" "$REPO" "$HELD/tools/edits.json" date
echo "applied: ${PATCHES[*]} and the date line"
