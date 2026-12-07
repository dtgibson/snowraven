#!/bin/bash
# run.sh <serial> '<commands>' : evaluate commands with lib.sh's helpers loaded
SER=$1; shift
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"
eval "$@"
