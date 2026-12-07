#!/usr/bin/env python3
"""nflog2log.py <nflog.pcap> : the kernel's record of every NEW outbound connection (iptables
`-m conntrack --ctstate NEW -j NFLOG --nflog-group 5`, captured with `tcpdump -i nflog:5`),
one line each with the uid of the socket that sent it: DST= PROTO= SPT= DPT= UID=."""
import struct, socket, sys
f = open(sys.argv[1], 'rb'); gh = f.read(24)
assert struct.unpack('<I', gh[20:24])[0] == 239, 'not an NFLOG capture'
while True:
    ph = f.read(16)
    if len(ph) < 16: break
    ts, tu, incl, orig = struct.unpack('<IIII', ph); d = f.read(incl)
    off = 4; uid = None; pay = None
    while off + 4 <= len(d):
        l, t = struct.unpack('<HH', d[off:off + 4])
        if l < 4: break
        v = d[off + 4:off + l]
        if t == 11: uid = struct.unpack('>I', v)[0]
        if t == 9: pay = v
        off += (l + 3) & ~3
    if not pay: continue
    if pay[0] >> 4 == 4:
        ihl = (pay[0] & 15) * 4; proto = pay[9]; dst = socket.inet_ntop(socket.AF_INET, pay[16:20]); l4 = pay[ihl:]
    elif pay[0] >> 4 == 6:
        proto = pay[6]; dst = socket.inet_ntop(socket.AF_INET6, pay[24:40]); l4 = pay[40:]
    else: continue
    name = {6: 'TCP', 17: 'UDP'}.get(proto)
    if not name or len(l4) < 4: continue
    sp, dp = struct.unpack('>HH', l4[:4])
    print(f'{ts}.{tu:06d} DST={dst} PROTO={name} SPT={sp} DPT={dp} UID={uid if uid is not None else "?"}')
