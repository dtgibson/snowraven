#!/usr/bin/env python3
"""ui.py <serial> dump            : print every node with text or content-desc and its bounds
   ui.py <serial> tap <regex>     : tap the center of the first node whose text or desc matches (fullmatch unless --search)
   ui.py <serial> has <regex>     : exit 0 if a node matches
Uses uiautomator dump through adb, addressed by serial."""
import os, re, subprocess, sys, xml.etree.ElementTree as ET
ADB = os.path.join(os.environ.get('ANDROID_HOME', os.path.expanduser('~/Library/Android/sdk')), 'platform-tools', 'adb')
def sh(ser, *a):
    return subprocess.run([ADB, '-s', ser, *a], capture_output=True, text=True).stdout
def dump(ser):
    for _ in range(4):
        sh(ser, 'shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
        x = sh(ser, 'exec-out', 'cat', '/sdcard/ui.xml')
        if x.strip().startswith('<?xml'):
            try: return ET.fromstring(x)
            except ET.ParseError: pass
    sys.exit('uiautomator dump failed')
def nodes(root):
    for n in root.iter('node'):
        t = n.get('text') or ''; d = n.get('content-desc') or ''
        m = re.match(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', n.get('bounds') or '')
        if not m: continue
        x1, y1, x2, y2 = map(int, m.groups())
        yield n, t, d, (x1, y1, x2, y2)
def main():
    ser, cmd = sys.argv[1], sys.argv[2]
    args = [a for a in sys.argv[3:] if not a.startswith('--')]
    search = '--search' in sys.argv; nth = 0
    for a in sys.argv:
        if a.startswith('--nth='): nth = int(a[6:])
    root = dump(ser)
    if cmd == 'dump':
        for n, t, d, b in nodes(root):
            if t or d:
                print(f"{b} cls={n.get('class','').split('.')[-1]} click={n.get('clickable')} pkg={n.get('package')} text={t!r} desc={d!r}")
        return
    rx = re.compile(args[0], re.S)
    hits = []
    for n, t, d, b in nodes(root):
        for s in (t, d):
            if s and (rx.search(s) if search else rx.fullmatch(s)):
                hits.append((n, s, b)); break
    if cmd == 'has':
        print(len(hits)); sys.exit(0 if hits else 1)
    if cmd == 'tap':
        if len(hits) <= nth: sys.exit(f'no node matches {args[0]!r}')
        n, s, (x1, y1, x2, y2) = hits[nth]
        x, y = (x1 + x2) // 2, (y1 + y2) // 2
        sh(ser, 'shell', 'input', 'tap', str(x), str(y))
        print(f'tapped {s!r} at {x},{y}')
main()
