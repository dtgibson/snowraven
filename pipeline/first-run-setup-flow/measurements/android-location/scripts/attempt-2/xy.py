# xy.py <regex> : reads a ui.py dump on stdin, prints the center "x y" of the first node whose text or desc fullmatches
import re,sys
rx=re.compile(sys.argv[1])
for line in sys.stdin:
    m=re.match(r'\((\d+), (\d+), (\d+), (\d+)\).*text=(.*) desc=(.*)$', line.rstrip())
    if not m: continue
    t=m.group(5)[1:-1]; d=m.group(6)[1:-1]
    if rx.fullmatch(t) or rx.fullmatch(d):
        print((int(m.group(1))+int(m.group(3)))//2, (int(m.group(2))+int(m.group(4)))//2); break
