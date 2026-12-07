#!/bin/bash
# demo.sh <serial> on|off : the status bar's demo mode (9:00, full Wi-Fi, full battery, mobile and
# notifications hidden) and the light system theme, as the published F-Droid pictures were taken.
. "$(dirname "$0")/env.sh"; SER=$1
b() { a shell am broadcast -a com.android.systemui.demo "$@" >/dev/null; }
if [ "$2" = on ]; then
  a shell settings put global sysui_demo_allowed 1; a shell cmd uimode night no >/dev/null
  b -e command enter; b -e command clock -e hhmm 0900
  b -e command network -e wifi show -e level 4 -e fully true; b -e command network -e mobile hide
  b -e command battery -e level 100 -e plugged false; b -e command notifications -e visible false
else b -e command exit; fi
