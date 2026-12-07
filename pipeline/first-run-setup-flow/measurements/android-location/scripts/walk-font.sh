#!/bin/bash
# walk-font.sh <serial> <shot-prefix> : from the first step, record where each step's top lands on
# arrival (the STEP label and the band's Skip setup, from the UI tree), then scroll to the step's
# Not now (or Begin setup) and press it, through to the closing step. Nothing is imported or entered.
. "$(dirname "$0")/env.sh"; SER=$1; P=$2; U="python3 $(dirname "$0")/ui.py $SER"
vis() { $U dump | grep -E "text='($1)'" | grep -v "(0, 0, 0, 0)" | head -1; }
arrive() { $U dump | grep -E "text='(Skip setup|STEP [0-9] OF [0-9])'" | sed -E 's/ cls=[A-Za-z]+ click=[a-z]+ pkg=[a-z.]+//; s/ desc=..$//' | tr '\n' ' '; echo; bash "$(dirname "$0")/shot.sh" $SER "$P-$1" >/dev/null; }
press() { for k in 1 2 3 4 5 6 7 8; do [ -n "$(vis "$1")" ] && break; a shell input swipe 540 1700 540 900 300; sleep 0.8; done; $U tap "$1" | sed 's/^/  /'; sleep 2; }
arrive step1; press 'Begin setup'
for s in 2 3 4 5 6; do arrive step$s; press 'Not now'; done
arrive step7
