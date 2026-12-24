#!/bin/zsh
# The pre-tag gate for 1.0.88: GitHub's Pipeline on main's tip, and a manual Windows and Android
# build of the same tip, because Tauri 2.13 has never been built on Windows.
#   pretag.sh read [<sha>]        GET only: the Pipeline, Windows and Android runs on main's tip
#   pretag.sh dispatch            prints the two commands, sends nothing
#   pretag.sh dispatch --really   starts the two builds (the orchestrator's step)
set -eu
REPO=dtgibson/snowraven; V=1.0.88
cd ${0:A:h:h:h:h}
step=${1:-read}; arg=${2:-}
tip=$(git ls-remote origin refs/heads/main | cut -f1)
[ -n "$tip" ] || { print "could not read origin/main"; exit 2; }
if [ "$step" = dispatch ]; then
  why=
  git cat-file -e $tip 2>/dev/null || why="main's tip ${tip:0:8} is not in this checkout: fetch, and check for the other session's push"
  if [ -z "$why" ]; then
    git show ${tip}:src-tauri/tauri.conf.json | grep -qF "\"version\": \"$V\"" || why="main's tip does not read $V"
    # release.sh and preflight.sh find the tag's builds by commit, so a manual run must not sit on the release commit.
    [ "$(git log -1 --format=%H $tip -- src-tauri/tauri.conf.json)" != "$tip" ] || why="main's tip is the release commit itself; push the recipe commit with it first"
  fi
  [ -z "$(git ls-remote origin refs/tags/v$V)" ] || why="v$V is already tagged"
  for w in windows-build.yml android-build.yml; do print "gh workflow run $w --repo $REPO --ref main"; done
  [ -z "$why" ] || { print "REFUSED: $why"; exit 1; }
  if [ "$arg" != --really ]; then print "DRY RUN: nothing sent. main's tip is ${tip:0:8}."; exit 0; fi
  for w in windows-build.yml android-build.yml; do gh workflow run $w --repo $REPO --ref main; done
  print "Started on ${tip:0:8}. Read with: pretag.sh read $tip"
  exit 0
fi
[ "$step" = read ] || { print "usage: pretag.sh read [<sha>] | dispatch [--really]"; exit 2; }
sha=${arg:-$tip}; bad=0
one() { # workflow file, event, expected successful job count (0: not checked), artifact file prefix
  local id n ok a
  id=$(gh run list --repo $REPO --workflow $1 --event $2 --commit $sha --limit 1 --json databaseId -q '.[0].databaseId // ""')
  if [ -z "$id" ]; then print "MISSING  $1 ($2) on ${sha:0:8}"; bad=1; return; fi
  gh run view $id --repo $REPO --json status,conclusion,jobs -q '"RUN '$1' '$id' \(.status) \(.conclusion)", (.jobs[] | "   \(.conclusion // .status)\t\(.name)")'
  n=$(gh run view $id --repo $REPO --json jobs -q '.jobs | length')
  ok=$(gh run view $id --repo $REPO --json jobs -q '[.jobs[] | select(.conclusion == "success")] | length')
  if [ "$n" != "$ok" ] || { [ $3 != 0 ] && [ "$n" != $3 ]; }; then print "   NOT GREEN: $ok of $n jobs succeeded, expected $3"; bad=1; fi
  [ -n "$4" ] || return 0
  a=$(gh api repos/$REPO/actions/runs/$id/artifacts -q '.artifacts[] | "   artifact \(.name) \(.size_in_bytes) bytes"')
  print -r -- "$a"
  print -r -- "$a" | grep -qF "artifact $4 " || { print "   NO ARTIFACT $4"; bad=1; }
}
one pipeline.yml push ${EXPECT_JOBS:-12} ""  # 12 with tab-scroll; set EXPECT_JOBS if 1.0.87 added a shard
one windows-build.yml workflow_dispatch 1 windows-build
one android-build.yml workflow_dispatch 1 android-build
if [ $bad = 0 ]; then print "ALL GREEN on $sha"; else print "NOT READY: do not tag"; fi
print "File names, after the runs: gh run download <id> --repo $REPO -D <new scratch folder>; expect SnowRaven_${V}_x64-setup.exe and SnowRaven_${V}_android_universal_unsigned.apk"
exit $bad
