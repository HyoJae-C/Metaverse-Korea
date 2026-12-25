"""The real streets and buildings of one of the game's districts at 1/4, for the
all-1/4 size (?scale=quarter, src/core/world-scale.js, src/game/quarter-map.js).

Today's plain blocks are made up and 4 to 5 times too wide for a true quarter,
so they are not shrunk but replaced: Overture's footprints (OSM + Shi et al.
2023) and OSM's roads take their place inside the district. Landmarks' own
buildings, plazas, parks and walks stay, and each shop moves to the nearest
real wall on a street.

  python3 tools/seoul-city/build_quarter.py <work dir> <district id> [...]

<work dir> holds overture.parquet and r.json (extract.py, overture.py).
"""
import json, math, sys, os, random
import numpy as np, pyarrow.parquet as pq, shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/regions/another-seoul/')
OLAT, OLON = 37.5446, 127.0557
M_LAT = math.pi / 180 * 6378137
M_LON = M_LAT * math.cos(OLAT * math.pi / 180)
STOREY = 3.3 / 4
UNIT = 0.05
ROAD = {'A': ('primary', 3.4), 'B': ('secondary', 3), 'C': ('tertiary', 2.6), 'D': ('residential', 1.7), 'E': ('service', 1.2), 'F': ('walk', 1)}
FLOORS = {'house': 2, 'detached': 2, 'apartments': 13, 'residential': 3, 'commercial': 5, 'retail': 2, 'office': 9, 'school': 4,
          'university': 5, 'industrial': 3, 'warehouse': 2, 'church': 3, 'hospital': 7, 'hotel': 12, 'garage': 1, 'roof': 1}
PLAIN = {'p', 'h', 'f', 'it'}  # a made-up block or street; anything else on it is a place's own (src/game/quarter-map.js: the same rule)
plain = lambda x: not (set(x) - PLAIN - {'k', 'w', 'n'}) if 'k' in x else not (set(x) - PLAIN)
SHOP_WALL, SHOP_GAP = 1.8, 2.3  # a shop's wall, and the room between two shops' doors

load = lambda f: json.load(open(ROOT + f))

def parts(g):
    return [q for q in getattr(g, 'geoms', [g]) if q.geom_type in ('Polygon', 'LineString')]

def main(work, ids):
    region = load('region.json')
    stores = load('stores.json')['stores']
    t = pq.read_table(f'{work}/overture.parquet', columns=['height', 'num_floors', 'class', 'geometry'])
    geo = shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
    geo = shapely.transform(geo, lambda a: np.column_stack([(a[:, 0] - OLON) * M_LON / 4, -(a[:, 1] - OLAT) * M_LAT / 4]))
    heights, floors, classes = (t.column(c).to_pylist() for c in ('height', 'num_floors', 'class'))
    tree = shapely.STRtree(geo)
    ways = [r for r in json.load(open(f'{work}/r.json')) if r[0] in ROAD and r[1] != 2 and len(r[2]) > 1]
    lines = [LineString(r[2]) for r in ways]
    wtree = shapely.STRtree(lines)
    maps = {d['id']: (load(d['map']), d.get('offset', [0, 0])) for d in region['districts']}
    # What stays everywhere: parks, plazas, water, walls, landmarks and their buildings.
    keep_all = []; own = []; cut = []  # (cut: no street runs over these)
    for id, (m, (ox, oz)) in maps.items():
        poly = lambda p: Polygon([(x + ox, z + oz) for x, z in p]).buffer(0)
        keep_all += [poly(a['p']) for a in m.get('areas', []) if a['k'] != 'paving']
        own += [poly(b['p']) for b in m.get('buildings', []) if not plain(b) or id not in ids]
        keep_all += [poly(b['p']).buffer(0.5) for b in m.get('blockers', []) if len(b['p']) > 2]
        for l in m.get('landmarks', []):
            if l.get('site'): keep_all.append(poly(l['site']))
            elif isinstance(l.get('x'), (int, float)): keep_all.append(Point(l['x'] + ox, l['z'] + oz).buffer(l.get('clear') or 3))
        keep_all += [LineString([(x + ox, z + oz) for x, z in r['p']]).buffer(r['w'] / 2 + .3) for r in m.get('roads', []) if not plain(r)]
        for h in (m['meta'].get('hill'), m['meta'].get('ridge')):  # (a sloped street: the real blocks stand on flat ground)
            if h and h.get('win'): cut.append(shapely.box(*h['win']).buffer(0) if not h.get('at') else shapely.affinity.translate(shapely.box(*h['win']), h['at'][0] + ox, h['at'][1] + oz))
        for q in m.get('streams', []):  # (a sunken stream, along its path or straight along x)
            cut.append(LineString([(x + q['at'][0] + ox, z + q['at'][1] + oz) for x, z in q.get('path') or [[0, 0], [q['len'], 0]]]).buffer(q['w'] / 2 + 1, cap_style=2))
    keep_all += [Polygon(w['p']).buffer(0) for w in region.get('water', [])]
    keep_all += [Point(e['at']).buffer(5) for st in region['subway']['stations'] for e in st['exits']]  # (stairs at today's size)
    # (A place's buildings with the yards between them: a palace, a hanok village.)
    cut += parts(unary_union([b.buffer(8) for b in own]).buffer(-7))
    keep_all = unary_union(keep_all + cut); cut = unary_union(cut); done = Polygon()
    for id in ids:
        m, (ox, oz) = maps[id]
        old = [r for r in m['roads'] if r['k'] != 'walk' and plain(r)]
        oldL = [LineString([(x + ox, z + oz) for x, z in r['p']]) for r in old]
        poly = lambda p: Polygon([(x + ox, z + oz) for x, z in p]).buffer(0)
        made = [poly(b['p']) for b in m['buildings'] if plain(b)]
        # The ground to redo: round today's blocks and streets, less what stays.
        zone = unary_union([b.buffer(12) for b in made] + [l.buffer(12) for l in oldL]).buffer(6).buffer(-6)
        zone = unary_union([Polygon(q.exterior) for q in parts(zone)])
        zone = zone.difference(done); done = done.union(zone)
        stay = keep_all.intersection(zone.buffer(5))
        land = zone.difference(stay)
        shapely.prepare(zone); shapely.prepare(land)

        roads = []; beds = []; named = [(l, r) for l, r in zip(oldL, old) if r.get('n')]
        for i in wtree.query(zone, predicate='intersects'):
            kind, w = ROAD[ways[i][0]]
            for q in parts(shapely.intersection(lines[i], zone).difference(cut)):
                if q.geom_type != 'LineString' or q.length < 1.5: continue
                p = [[round(x, 1), round(z, 1)] for x, z in q.coords]
                a = q.interpolate(q.length * .4); b = q.interpolate(q.length * .6)
                r = {'k': kind, 'w': w, 'p': p}
                best = None
                for l, o in named:  # (the game's names, for the street they lie along)
                    s, e = l.project(a), l.project(b)
                    if max(l.distance(a), l.distance(b)) < 6 and abs(e - s) > .85 * a.distance(b) and kind not in ('service', 'walk'):
                        c = l.distance(a) + l.distance(b)
                        if best is None or c < best[0]: best = (c, o)
                if best: r['n'] = best[1]['n']
                roads.append(r); beds.append(q.buffer(max(.4, w / 2 - .1), cap_style=2))
        bed = unary_union(beds); shapely.prepare(bed)

        out = []; walls = []; polys = []; known = 0
        for i in sorted(tree.query(zone, predicate='intersects')):
            g = max(parts(geo[i]), key=lambda q: q.area, default=None)
            if g is None or not land.contains(g.representative_point()): continue
            g = Polygon(g.exterior).simplify(0.2).buffer(0).difference(bed).difference(stay)
            g = max(parts(g), key=lambda q: q.area, default=None)
            if g is None or g.area < 1.5: continue
            g = Polygon(g.exterior).simplify(0.12)
            ring = [(round(x / UNIT), round(z / UNIT)) for x, z in g.exterior.coords[:-1]]
            ring = [q for k, q in enumerate(ring) if q != ring[k - 1]]
            if len(ring) < 3: continue
            rnd = random.Random(int(i))
            if heights[i] and heights[i] > 1: n = heights[i] / 3.3; known += 1
            elif floors[i]: n = floors[i]; known += 1
            else:
                real = g.area * 16
                n = FLOORS.get(classes[i] or '') or (2 if real < 150 else 3 if real < 600 else 5 if real < 2500 else 6)
                if n > 1: n += rnd.choice((-1, 0, 0, 1, 1) if n > 2 else (0, 0, 1))  # (made up: no height on record)
            n = max(1, round(n))
            flat = [n, *ring[0]]
            for a, b in zip(ring, ring[1:]): flat += [b[0] - a[0], b[1] - a[1]]
            out.append(flat); polys.append(Polygon([(x * UNIT, z * UNIT) for x, z in ring]))
        ptree = shapely.STRtree(polys)
        blocked = lambda x, z, r: len(ptree.query(Point(x, z).buffer(r), predicate='intersects')) > 0 or not zone.contains(Point(x, z))
        for g in polys:
            c = list(shapely.geometry.polygon.orient(g, 1).exterior.coords)
            for (x1, z1), (x2, z2) in zip(c, c[1:]):
                L = math.dist((x1, z1), (x2, z2))
                if L < SHOP_WALL: continue
                nx, nz = (z2 - z1) / L, -(x2 - x1) / L
                k = max(1, int(L / SHOP_GAP))
                for j in range(k):
                    f = (j + .5) / k; x, z = x1 + (x2 - x1) * f, z1 + (z2 - z1) * f
                    if bed.distance(Point(x + nx * .6, z + nz * .6)) < 1.6: walls.append((x, z, nx, nz))
        W = np.array([w[:2] for w in walls])
        moved = {}; taken = []; far = []
        for s in stores:
            if s.get('open') or s.get('hanpark') or s.get('below') or s.get('carts') or s.get('front') == 'landmark' or 'at' not in s: continue
            if not zone.contains(Point(s['at'])): continue
            spots = []
            for at in [s['at'], *[e['at'] for e in s.get('doors', [])]]:
                D = np.hypot(*(W - at).T)
                if D.min() > 12: continue  # in a landmark's own building, away from the streets
                for i in np.argsort(D):
                    x, z, nx, nz = walls[i]
                    if any(math.dist((x, z), q) < SHOP_GAP for q in taken): continue
                    if blocked(x + nx * .8, z + nz * .8, .3): continue
                    taken.append((x, z)); far.append(D[i])
                    spots.append([round(x + nx * .3, 2), round(z + nz * .3, 2)]); break
            if spots: moved[s['id']] = spots
        keep = [i for i, r in enumerate(m['roads']) if r['k'] == 'walk' and not land.contains(LineString([(x + ox, z + oz) for x, z in r['p']]).centroid)]
        os.makedirs(ROOT + 'quarter', exist_ok=True)
        f = f'{ROOT}quarter/{id}.json'
        json.dump({'unit': UNIT, 'storey': STOREY, 'keepRoads': [m['roads'][i]['p'][0] for i in keep], 'roads': roads, 'buildings': out, 'stores': moved}, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
        print(f"{id}: {len(made)} made blocks -> {len(out)} real buildings (height known {known}), {len(roads)} road pieces, {len(moved)} shops moved, median {np.median(far or [0]):.1f} m, max {max(far or [0]):.1f} m; {os.path.getsize(f) // 1024} KB")

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
