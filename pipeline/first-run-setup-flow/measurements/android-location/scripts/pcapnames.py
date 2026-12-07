#!/usr/bin/env python3
"""pcapnames.py <reading.pcap> <reading-ss.log> [<reading-newconn.log>]

Joins one reading's on-device packet capture with its socket samples, by address.
From the capture: every DNS answer (name -> addresses), every TLS server name
(ClientHello SNI, by destination), every outbound TCP SYN and every UDP flow
that is not DNS. From the samples (`ss -tanpe` and `ss -uanpe`, with process,
pid and uid): who owned a socket to each remote address. A name is attributed
to the app only when a socket owned by the app's uid, or by an isolated uid
(99000 to 99999, the WebView's sandboxed processes), connected to an address
that name resolved to, or that carried that server name, in the same reading.
The optional third file is the kernel's log of new outbound connections with
the uid that opened each (iptables LOG --log-uid), a supplement for flows too
short to be seen by a two-second sample. Prints markdown."""
import re, struct, sys, socket, os
from collections import defaultdict

def ip_s(b): return socket.inet_ntop(socket.AF_INET if len(b) == 4 else socket.AF_INET6, b)

def read_pcap(path):
    f = open(path, 'rb'); gh = f.read(24)
    magic = struct.unpack('<I', gh[:4])[0]
    en = '<' if magic in (0xa1b2c3d4, 0xa1b23c4d) else '>'
    link = struct.unpack(en + 'I', gh[20:24])[0]
    while True:
        ph = f.read(16)
        if len(ph) < 16: break
        ts, tsf, incl, orig = struct.unpack(en + 'IIII', ph)
        data = f.read(incl)
        yield link, ts + tsf / 1e6, data

def l3(link, d):
    if link == 113:   proto, p = struct.unpack('>H', d[14:16])[0], d[16:]
    elif link == 276: proto, p = struct.unpack('>H', d[0:2])[0], d[20:]
    elif link == 1:   proto, p = struct.unpack('>H', d[12:14])[0], d[14:]
    elif link in (101, 12, 228, 229): proto, p = (0x0800 if d[0] >> 4 == 4 else 0x86dd), d
    else: return None
    if proto == 0x0800 and len(p) >= 20:
        ihl = (p[0] & 15) * 4
        return ip_s(p[12:16]), ip_s(p[16:20]), p[9], p[ihl:]
    if proto == 0x86dd and len(p) >= 40:
        return ip_s(p[8:24]), ip_s(p[24:40]), p[6], p[40:]
    return None

def dns_name(msg, off):
    out = []; jumped = False; end = off; hops = 0
    while off < len(msg) and hops < 50:
        n = msg[off]
        if n == 0:
            if not jumped: end = off + 1
            break
        if n & 0xc0 == 0xc0:
            if not jumped: end = off + 2
            off = ((n & 0x3f) << 8) | msg[off + 1]; jumped = True; hops += 1; continue
        out.append(msg[off + 1:off + 1 + n].decode('ascii', 'replace')); off += 1 + n
    return '.'.join(out), end

def parse_dns(msg, answers, queries):
    if len(msg) < 12: return
    flags, qd, an = struct.unpack('>HHH', msg[2:8])
    off = 12; qname = None
    try:
        for _ in range(qd):
            qname, off = dns_name(msg, off); off += 4
        if qname: queries.add(qname)
        if not flags & 0x8000: return
        for _ in range(an):
            _, off = dns_name(msg, off)
            typ, cls, ttl, rdl = struct.unpack('>HHIH', msg[off:off + 10]); off += 10
            rd = msg[off:off + rdl]; off += rdl
            if typ == 1 and rdl == 4: answers[qname].add(ip_s(rd))
            elif typ == 28 and rdl == 16: answers[qname].add(ip_s(rd))
    except Exception:
        return

def sni_of(tls):
    try:
        if len(tls) < 43 or tls[0] != 0x16 or tls[5] != 1: return None
        p = 9 + 2 + 32
        p += 1 + tls[p]
        p += 2 + struct.unpack('>H', tls[p:p + 2])[0]
        p += 1 + tls[p]
        elen = struct.unpack('>H', tls[p:p + 2])[0]; p += 2; end = min(len(tls), p + elen)
        while p + 4 <= end:
            et, el = struct.unpack('>HH', tls[p:p + 4]); p += 4
            if et == 0:
                nl = struct.unpack('>H', tls[p + 3:p + 5])[0]
                return tls[p + 5:p + 5 + nl].decode('ascii', 'replace')
            p += el
    except Exception:
        return None
    return None

def local(ip):
    return ip.startswith('127.') or ip == '::1' or ip.startswith('fe80') or ip.startswith('ff0') or ip.startswith('224.') or ip.startswith('239.') or ip == '255.255.255.255'

def capture(path):
    answers = defaultdict(set); queries = set(); flows = {}
    for link, ts, d in read_pcap(path):
        r = l3(link, d)
        if not r: continue
        src, dst, proto, p = r
        if proto == 17 and len(p) >= 8:
            sp, dp = struct.unpack('>HH', p[:4])
            if sp == 53 or dp == 53: parse_dns(p[8:], answers, queries)
            elif sp == 5353 or dp == 5353 or local(dst) or local(src) or dst.startswith('10.0.2.') and src.startswith('10.0.2.'): pass
            elif src.startswith('10.0.2.') or src.startswith('fec0') or src.startswith('fd'):
                f = flows.setdefault(('udp', sp, dst, dp), {'pk': 0, 'sni': set()}); f['pk'] += 1
        elif proto == 6 and len(p) >= 20:
            sp, dp, seq, ack, offf = struct.unpack('>HHIIH', p[:14])
            flags = offf & 0x1ff; hl = (offf >> 12) * 4
            if dp == 53 or sp == 53 or local(dst) or local(src): continue
            if flags & 0x02 and not flags & 0x10:
                f = flows.setdefault(('tcp', sp, dst, dp), {'pk': 0, 'sni': set(), 'isn': seq, 'seg': {}}); f['pk'] += 1; f['isn'] = seq
            pay = p[hl:]
            f = flows.get(('tcp', sp, dst, dp))
            if pay and f is not None and len(f['seg']) < 12:
                f['seg'].setdefault((seq - f['isn'] - 1) & 0xffffffff, pay)
    for k, f in flows.items():
        if k[0] != 'tcp': continue
        buf = b''
        for off in sorted(f['seg']):
            if off == len(buf): buf += f['seg'][off]
            elif off > len(buf): break
        if buf[:1] == b'\x16':
            s = sni_of(buf)
            if s: f['sni'].add(s)
    return answers, queries, flows

LINE = re.compile(r'^(?:(tcp|udp)\s+)?(\S+)\s+\d+\s+\d+\s+(\S+)\s+(\S+)(.*)$')
def addr(s):
    ip, port = s.rsplit(':', 1)
    return re.sub(r'^\[(?:::ffff:)?([0-9a-f:.]+)\]$', r'\1', ip), port
def samples(path):
    socks = defaultdict(lambda: {'samples': set(), 'procs': set(), 'states': set()})
    app_uid = None; n = 0; header = ''; kind = 'tcp'; procnames = {}
    for raw in open(path, errors='replace'):
        line = raw.rstrip('\n')
        if line.startswith('# image'):
            header = line[2:]; m = re.search(r'app uid (\d+)', line); app_uid = m.group(1) if m else None
        elif line.startswith('== sample'): n += 1; kind = 'tcp'
        elif line.startswith('-- udp'): kind = 'udp'
        elif line.startswith('-- ps'): kind = 'ps'
        elif line.startswith('#') or not line.strip(): continue
        elif kind == 'ps':
            f = line.split(None, 3)
            if len(f) == 4 and f[0].isdigit(): procnames[f[1]] = f[3]
        else:
            m = LINE.match(line)
            if not m: continue
            _, state, loc, peer, rest = m.groups()
            if ':' not in peer or ':' not in loc: continue
            ip, port = addr(peer); lip, lport = addr(loc)
            if port == '*' or ip in ('*', '0.0.0.0', '::') or local(ip): continue
            uid = re.search(r'uid:(\d+)', rest); uid = uid.group(1) if uid else '0'
            procs = re.findall(r'\("([^"]*)",pid=(\d+)', rest)
            names = [f'{procnames.get(pid, nm)}[{pid}]' for nm, pid in procs]
            k = (kind, lport, ip, port, uid)
            socks[k]['samples'].add(n); socks[k]['procs'].update(names or ['-']); socks[k]['states'].add(state)
    return header, app_uid, n, socks

def newconn(path):
    if not path or not os.path.exists(path): return None
    out = {}
    for line in open(path, errors='replace'):
        m = re.search(r'DST=(\S+).*?PROTO=(\S+)\s+SPT=(\d+)\s+DPT=(\d+)(?:.*?UID=(\d+))?', line)
        if m and not local(m.group(1)):
            out[(m.group(2).lower(), m.group(3), m.group(1), m.group(4))] = m.group(5) or '?'
    return out

def owner_kind(uid, app_uid):
    if not uid.isdigit(): return 'unknown'
    u = int(uid) % 100000
    if uid == app_uid: return 'app'
    if 90000 <= u <= 99999: return 'isolated'
    return 'other'

def show(ip, port): return f'[{ip}]:{port}' if ':' in ip else f'{ip}:{port}'

def main():
    pcap, sslog = sys.argv[1], sys.argv[2]
    nc = newconn(sys.argv[3]) if len(sys.argv) > 3 else None
    answers, queries, flows = capture(pcap)
    header, app_uid, n, socks = samples(sslog)
    by_ip = defaultdict(set)
    for name, ips in answers.items():
        for ip in ips: by_ip[ip].add(name)
    sock_by = {}
    for (kind, lport, ip, port, uid), d in socks.items(): sock_by[(kind, lport, ip, port)] = (uid, d)
    print(f'## {os.path.basename(sslog)}  ({n} samples)  {header}\n')
    print(f'DNS names asked in the reading: {", ".join(sorted(queries)) or "none"}\n')
    # one row per (owner, process, destination, name): every outbound flow in the capture
    agg = defaultdict(lambda: {'flows': 0, 'how': set(), 'samples': set(), 'states': set()})
    for (kind, sp, dst, dp), f in flows.items():
        key4 = (kind, str(sp), dst, str(dp))
        uid = None; proc = '-'; how = None; d = None
        if key4 in sock_by:
            uid, d = sock_by[key4]; proc = '; '.join(sorted(re.sub(r'\[\d+\]$', '', p) for p in d['procs'])); how = 'socket sample'
        elif len({u for (k2, lp, ip2, p2, u) in socks if (k2, ip2, p2) == (kind, dst, str(dp))}) == 1:
            u1 = next(u for (k2, lp, ip2, p2, u) in socks if (k2, ip2, p2) == (kind, dst, str(dp)))
            uid = u1; how = 'socket sample, by address'
            pr = set()
            for (k2, lp, ip2, p2, u2), dd in socks.items():
                if (k2, ip2, p2, u2) == (kind, dst, str(dp), u1): pr |= {re.sub(r'\[\d+\]$', '', p) for p in dd['procs']}; d = dd
            proc = '; '.join(sorted(pr))
        elif nc is not None and key4 in nc and nc[key4] != '?':
            uid = nc[key4]; how = 'kernel log'
            pr = {'; '.join(sorted(re.sub(r'\[\d+\]$', '', p) for p in dd['procs'])) for (k2, lp, ip2, p2, u2), dd in socks.items() if u2 == uid}
            proc = '; '.join(sorted(pr)) if pr else '-'
        name = ', '.join(sorted(f['sni'])) if f['sni'] else ''
        nhow = 'TLS server name' if name else ''
        if not name and by_ip.get(dst): name = ', '.join(sorted(by_ip[dst])); nhow = 'DNS answer'
        a = agg[(owner_kind(uid, app_uid) if uid else 'unattributed', uid or '-', proc, kind, show(dst, dp), name, nhow)]
        a['flows'] += 1; a['how'].add(how or 'none')
        if d: a['samples'] |= d['samples']; a['states'] |= d['states']
    order = {'app': 0, 'isolated': 1, 'unattributed': 2, 'unknown': 2, 'other': 3}
    def table(title, pick):
        print(f'### {title}\n')
        print('| owner | uid | process | proto | destination | name | name from | flows | attributed by | samples |')
        print('|---|---|---|---|---|---|---|---|---|---|')
        k = 0
        for key, a in sorted(agg.items(), key=lambda kv: (order[kv[0][0]], kv[0])):
            if not pick(key[0]): continue
            k += 1; ok, uid, proc, kind, dest, name, nhow = key
            print(f'| {ok} | {uid} | {proc} | {kind} | {dest} | {name or "**no name**"} | {nhow or "-"} | {a["flows"]} | {", ".join(sorted(a["how"]))} | {len(a["samples"])}/{n} |')
        if not k: print('| none | | | | | | | | | |')
        print()
    table('Outbound connections owned by the app (its uid, or an isolated uid)', lambda o: o in ('app', 'isolated'))
    table('Outbound connections not attributed to a process', lambda o: o in ('unattributed', 'unknown'))
    appn = sorted({key[5] for key in agg if key[0] in ('app', 'isolated') and key[5]})
    app_noname = sum(a['flows'] for key, a in agg.items() if key[0] in ('app', 'isolated') and not key[5])
    unattr = sum(a['flows'] for key, a in agg.items() if key[0] in ('unattributed', 'unknown'))
    print(f'**Reading result.** App-owned names: {"; ".join(appn) or "none"}. App-owned connections with no name: {app_noname}. Connections not attributed to a process: {unattr}.\n')
    # app-owned sockets a sample saw that the capture holds no opening for (opened before the capture began)
    pre = [(k, d) for k, d in socks.items() if owner_kind(k[4], app_uid) in ('app', 'isolated') and (k[0], k[1], k[2], k[3]) not in {(a, str(b), c, str(e)) for (a, b, c, e) in flows}]
    print('### App-owned sockets seen by a sample with no opening in the capture\n')
    if not pre: print('None.\n')
    else:
        for (kind, lport, ip, port, uid), d in sorted(pre):
            print(f'- {kind} {show(ip, port)} uid {uid} {"; ".join(sorted(d["procs"]))} states {",".join(sorted(d["states"]))} names by address: {", ".join(sorted(by_ip.get(ip, []))) or "none"}')
        print()
    print('### Other processes (not the app): names by process\n')
    other = defaultdict(set)
    for key, a in agg.items():
        if key[0] == 'other': other[(key[1], key[2])].add(key[5] or key[4])
    if not other: print('None.\n')
    for (uid, p), ns in sorted(other.items()):
        print(f'- uid {uid} `{p}`: {"; ".join(sorted(ns))}')
    print()
main()
