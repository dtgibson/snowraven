#!/bin/bash
# shot.sh <serial> <name> : a screenshot into the scratch shots folder
. "$(dirname "$0")/env.sh"
"$ADB" -s "$1" exec-out screencap -p > "$(dirname "$0")/../shots/$2.png" && echo "shots/$2.png"
