"""What the places of west Seoul share (?scale=quarter): the real street that
takes you there. A park in the middle of closed land would be an island, so
its place opens the street from the nearest one the game has, sidewalk to
sidewalk.
"""
import base64, heapq, math
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from build_quarter import OLAT, OLON, M_LAT, M_LON, load, parts

CELL = 10  # m, region.json "closed"
WALK = 2.2  # m of sidewalk each side
G = lambda q: ((q[0] - OLON) * M_LON / 4, -(q[1] - OLAT) * M_LAT / 4)
r1 = lambda v: round(float(v), 1)
r2 = lambda v: round(float(v), 2)
ring = lambda p, t=.1: [[r2(x), r2(z)] for x, z in list(p.simplify(t).exterior.coords)[:-1]]
SLOW = {'primary': 1, 'secondary': 1, 'tertiary': 1.1, 'residential': 1.6, 'unclassified': 1.6}


def secret(t):
    """Military and guarded places stay out of the game (Yozi 2026-12-26)."""
    return 'military' in t or t.get('landuse') == 'military' or t.get('building') == 'military'


def without_secrets(osm):
    """What the map may know: no such place, and nothing that stands inside one."""
    zone = [Polygon([G(q) for q in e[3]]).buffer(0) for e in osm if secret(e[2]) and len(e[3]) > 3 and e[3][0] == e[3][-1]]
    zone = unary_union(zone) if zone else Polygon()
    return [e for e in osm if not secret(e[2]) and not zone.contains(LineString([G(q) for q in e[3]]) if len(e[3]) > 1 else Point(G(e[3][0])))]


def street(osm, stops, names=None):
    """The way along the real streets (these names rather than others) through `stops` ([x, z]...), down the middle of both carriageways."""
    net, lines = {}, {}
    for e in osm:
        t = e[2]; n = t.get('name')
        if e[0] != 'w' or t.get('highway') not in SLOW: continue
        p = [tuple(map(r2, G(q))) for q in e[3]]; lines.setdefault(n, []).append(LineString(p))
        for a, b in zip(p, p[1:]):
            d = math.dist(a, b) * SLOW[t['highway']] * (3 if names and n not in names else 1)
            net.setdefault(a, []).append((b, d, n)); net.setdefault(b, []).append((a, d, n))
    near = lambda q: min(net, key=lambda n: math.dist(n, q)); pts = []
    for a, b in zip(stops, stops[1:]):
        a, b = near(a), near(b); best = {a: 0}; came = {}; heap = [(0, a)]
        while heap:
            d, n = heapq.heappop(heap)
            if n == b: break
            if d > best[n]: continue
            for m, l, name in net[n]:
                if d + l < best.get(m, 1e9): best[m] = d + l; came[m] = (n, name); heapq.heappush(heap, (d + l, m))
        way = []; at = b
        while at != a: way.append((came[at][0], at, came[at][1])); at = came[at][0]
        for p, q, name in way[::-1]:  # the middle: halfway between the outer lines of the same street across from here
            l = math.dist(p, q); ux, uz = (q[0] - p[0]) / l, (q[1] - p[1]) / l
            for s in np.arange(0, l, 3):
                x, z = p[0] + ux * s, p[1] + uz * s; cut = LineString([(x - uz * 7, z + ux * 7), (x + uz * 7, z - ux * 7)]); off = [0]
                for o in lines[name]:
                    for h in parts(o.intersection(cut)):
                        i = o.project(h) if h.geom_type == 'Point' else None
                        if i is None: continue
                        u, v = o.interpolate(max(0, i - .5)), o.interpolate(min(o.length, i + .5)); m = u.distance(v) or 1
                        if abs((v.x - u.x) * ux + (v.y - u.y) * uz) / m > .9: off.append((h.x - x) * -uz + (h.y - z) * ux)
                k = (min(off) + max(off)) / 2; pts.append((x - uz * k, z + ux * k))
    g = np.array(pts); w = np.array([g[max(0, i - 2):i + 3].mean(axis=0) for i in range(len(g))]); w[0], w[-1] = g[0], g[-1]
    return LineString(w).simplify(.3)


def open_up(reach):
    """The closed squares under `reach`, as rows to open (the filled-in houses there turn solid by themselves)."""
    c = load('region.json')['closed']; bits = np.unpackbits(np.frombuffer(base64.b64decode(c['bits']), np.uint8), bitorder='little')
    shut = lambda i, j: 0 <= i < c['w'] and 0 <= j < c['h'] and bits[j * c['w'] + i]
    shapely.prepare(reach); x0, z0, x1, z1 = reach.bounds; runs = []
    for j in range(math.floor((z0 - c['z0']) / CELL), math.floor((z1 - c['z0']) / CELL) + 1):
        run = None
        for i in range(math.floor((x0 - c['x0']) / CELL), math.floor((x1 - c['x0']) / CELL) + 2):
            x, z = c['x0'] + i * CELL, c['z0'] + j * CELL
            if shut(i, j) and reach.intersects(box(x, z, x + CELL, z + CELL)): run = run or [x, z, x, z + CELL]; run[2] = x + CELL
            elif run: runs.append(run); run = None
        if run: runs.append(run)
    return runs


def rows(out, stop, park):
    """Trees along a park's paths and benches between them, facing it (all made up). Adds to out['trees']; gives the benches."""
    lines = [LineString(list(zip(l[::2], l[1::2]))) for v in out['paths'].values() for l in v]
    stop = unary_union([stop, *[l.buffer(.75) for l in lines]] + [Polygon(h['p']).buffer(.8) for h in out['houses']] + [Polygon(q['p']).buffer(.6) for q in out['pitches']] + [Polygon(a['p']).buffer(.6) for a in out['areas'] if a['k'] in ('water', 'plaza')])
    inside = park.buffer(-1); shapely.prepare(stop); shapely.prepare(inside)
    benches = []; stood = [Point(x, z) for x, z in zip(out['trees'][::2], out['trees'][1::2])]; i = 0
    for l in lines:
        for s in [2 + 5.5 * k for k in range(int((l.length - 2) // 5.5) + 1)]:
            p, q = l.interpolate(s), l.interpolate(s + .2); d = p.distance(q) or 1; nx, nz = -(q.y - p.y) / d, (q.x - p.x) / d
            for side in (1, -1):
                i += 1; bench = i % 9 == 0; o = 1.05 if bench else 1.7; at = Point(p.x + nx * side * o, p.y + nz * side * o)
                if not inside.contains(at) or stop.contains(at) or any(at.distance(t) < 2.6 for t in stood[-60:]): continue
                if bench: benches.append([r2(at.x), r2(at.y), r2(math.atan2(-nx * side, -nz * side))])
                else: stood.append(at); out['trees'] += [r1(at.x), r1(at.y)]
    return benches


def road(en, ko, k, w, line): return {'k': k, 'w': w, 'p': [[r2(x), r2(z)] for x, z in line.coords], 'n': {'ko': ko, 'en': en}}


def paths_of(out): return [LineString(list(zip(l[::2], l[1::2]))) for v in out['paths'].values() for l in v]


def decks_of(line, w):
    """A low way over water, in stretches you can walk on (core/collision.js addDeck)."""
    out = []; p = list(line.simplify(.2).coords)
    for a, b in zip(p, p[1:]):
        l = math.dist(a, b)
        if l < .05: continue
        dx, dz = (b[0] - a[0]) / l, (b[1] - a[1]) / l; e, h = .8, w / 2
        out.append([[r2(x + s * dx * e - dz * t * h), r2(z + s * dz * e + dx * t * h)] for (x, z), s, t in ((a, -1, 1), (b, 1, 1), (b, 1, -1), (a, -1, -1))])
    return out
