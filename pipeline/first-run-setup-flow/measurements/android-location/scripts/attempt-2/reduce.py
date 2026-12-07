#!/usr/bin/env python3
"""reduce.py <raw logcat> <out> <title>: the lines of one run's device log that the attempt-2 table rests on.
Keeps: each start of Android's permission activity, each start or end of the app's own process,
and every line the bad-line pattern matches. Everything else is counted, not kept."""
import re, sys
src, out, title = sys.argv[1], sys.argv[2], sys.argv[3]
BAD = re.compile(r"rapidActivityLaunch|has died|FATAL EXCEPTION|ANR in |FORTIFY|Background activity launch blocked")
REQ = re.compile(r"START u0 .*REQUEST_PERMISSIONS")
PROC = re.compile(r"ActivityManager: (Start proc \d+:com\.dtgibson\.snowraven/|Killing \d+:com\.dtgibson\.snowraven/)")
lines = open(src, errors="replace").read().splitlines()
req, proc, bad, other = [], [], [], []
for l in lines:
    if REQ.search(l):
        m = re.match(r"(\S+ \S+)", l); u = re.search(r"from uid (\d+)", l)
        req.append(f"{m.group(1)}  permission activity started, from uid {u.group(1) if u else '?'}")
    if PROC.search(l):
        note = "  [the rig's own force-stop or data clear]" if re.search(r"Killing .*: stop com\.dtgibson\.snowraven", l) else ""
        proc.append(re.sub(r"\s+", " ", l)[:190] + note)
    if BAD.search(l):
        # a "has died" line counts only for the app or Android's permission controller; Android also
        # reaps unrelated cached processes when the app starts, and those are named, not counted
        if "has died" in l and not re.search(r"snowraven|permissioncontroller", l):
            m = re.search(r"Process (\S+)", l); other.append(m.group(1) if m else "?")
        else: bad.append(re.sub(r"\s+", " ", l)[:220])
with open(out, "w") as f:
    f.write(f"{title}\nreduced from a device log of {len(lines)} lines\n\n")
    f.write(f"starts of Android's permission activity: {len(req)}\n" + "".join(f"  {r}\n" for r in req))
    f.write(f"\nstarts and ends of the app's own process: {len(proc)}\n" + "".join(f"  {p}\n" for p in proc))
    f.write(f"\nlines about the app or Android's permission controller matching rapidActivityLaunch, has died, FATAL EXCEPTION, ANR in, FORTIFY, Background activity launch blocked: {len(bad)}\n" + "".join(f"  {b}\n" for b in bad))
    if other: f.write(f"\nunrelated cached processes Android ended in the same log (named, not counted): {', '.join(sorted(set(other)))}\n")
print(out.split('/')[-1], len(req), len(proc), len(bad))
