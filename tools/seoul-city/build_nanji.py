"""Nanji as it really lies, for the all-1/4 size (?scale=quarter,
src/game/quarter-nanji.js): Nanji Han River Park, Noeul Park on its hill, the
Peace Park and its pond, Nanjicheon Park, the Oil Tank Culture Park and the
World Cup Stadium, from OpenStreetMap; Noeul's hill from scripts/data/nanji-dem.json.

  python3 tools/seoul-city/build_nanji.py <work dir>    (before build_fill.py)

<work dir>/nanji-osm.json: [kind n|w|r, id, tags, [[lon, lat], ...]] of
126.858-126.905 E, 37.553-37.581 N (tools/seoul-city/extract_place.py).
Writes public/regions/another-seoul/quarter/nanji.json, all in the game's metres.
Made up: which trees stand where, where each tent stands beside its lane, the
buildings' heights, and Noeul's level top (the real one rolls by a few metres).
"""
import json, math, sys, random
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
import secure
from build_quarter import ROOT, OLAT, OLON, M_LAT, M_LON, STOREY, load, parts

HERE = ROOT.split('public/')[0]
CELL = 10  # m, region.json "closed"
PARKS = {38170879: 'noeul', 180886: 'peace', 180889: 'stream', 690412540: 'tanks', 474183720: 'river', 474196879: 'haneul'}
STADIUM = 168102974
CAMP = 474325902
TANKS = {665566822, 665566823, 665566824, 665566825, 665566826, 665566827}
FOOT = {'footway', 'path', 'pedestrian', 'steps', 'track'}
DRIVE = {'service', 'unclassified', 'tertiary', 'residential'}
SLOPE = {'노을길', '노을사면길', '노을계단'}
WIDTH = {'foot': .8, 'bike': 1.1, 'drive': 1.7}  # m: a 3-4 m path, a 4-5 m bike road, a 7 m lane

G = lambda q: ((q[0] - OLON) * M_LON / 4, -(q[1] - OLAT) * M_LAT / 4)
r1 = lambda v: round(float(v), 1)
ring = lambda p, t=.25: [[r1(x), r1(z)] for x, z in list(p.simplify(t).exterior.coords)[:-1]]
flat = lambda l: [r1(v) for q in l.coords for v in q]


def dem_at():
    d = json.load(open(HERE + 'scripts/data/nanji-dem.json')); m = np.array(d['m'], float)
    m[m < 0] = 8  # (holes over the river)
    for _ in range(3):  # (SRTM's 30 m cells and the trees on it)
        p = np.pad(m, 1, mode='edge'); m = sum(p[1 + a:p.shape[0] - 1 + a, 1 + b:p.shape[1] - 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9

    def at(x, z):
        lon, lat = x * 4 / M_LON + OLON, -z * 4 / M_LAT + OLAT
        r = min(max((d['lat1'] - lat) / d['step'], 0), d['rows'] - 1.001); c = min(max((lon - d['lon0']) / d['step'], 0), d['cols'] - 1.001)
        i, j = int(r), int(c); fr, fc = r - i, c - j
        return ((m[i, j] * (1 - fc) + m[i, j + 1] * fc) * (1 - fr) + (m[i + 1, j] * (1 - fc) + m[i + 1, j + 1] * fc) * fr) / 4
    return at


def noeul(foot, ways, at):
    """The hill as core/skypark-ground.js reads it (Haneul Park's kind)."""
    x0, z0, x1, z1 = foot.bounds; C = 6
    base = np.percentile([at(*q) for q in foot.exterior.coords], 25)
    xs = np.arange(math.floor(x0) - C, x1 + 2 * C, C); zs = np.arange(math.floor(z0) - C, z1 + 2 * C, C)
    H = np.array([[max(0, at(x, z) - base) for x in xs] for z in zs])
    top_h = r1(np.percentile(H, 88))
    # the level top: the ground within 1 m of it or higher, one piece
    cells = [box(x - C / 2, z - C / 2, x + C / 2, z + C / 2) for j, z in enumerate(zs) for i, x in enumerate(xs) if H[j, i] >= top_h - 1]
    top = max(parts(unary_union(cells).buffer(4).buffer(-8).buffer(5)), key=lambda q: q.area)
    top = Polygon(top.exterior).simplify(1.5).intersection(foot.buffer(-12))
    edge = top.exterior
    def y(x, z):  # the ground: 0 at the foot, the top's own height at its edge
        p = Point(x, z)
        if top.contains(p): return top_h
        if not foot.contains(p): return 0
        a, b = foot.exterior.distance(p), edge.distance(p)
        h = min(max(0, at(x, z) - base), top_h)
        h = h + (top_h - h) * max(0, 1 - b / 14)
        return h * min(1, a / 10)
    H = [round(y(x, z) * 10) if foot.contains(Point(x, z)) else 0 for z in zs for x in xs]
    trails = []
    for name, line in ways:
        steps = name == '노을계단'
        for part in parts(line.intersection(foot.buffer(2)).difference(top.buffer(-2))):
            if part.geom_type != 'LineString' or part.length < 4: continue
            n = max(1, round(part.length / 4)); q = [part.interpolate(k / n, normalized=True) for k in range(n + 1)]
            ys = np.array([y(p.x, p.y) for p in q])
            for _ in range(0 if steps else 12):  # an even climb between its two ends
                ys[1:-1] = (ys[:-2] + ys[1:-1] * 2 + ys[2:]) / 4
            trails.append({'w': 1.6 if steps else 2.4, **({'steps': 1} if steps else {}), 'p': [[p.x, p.y, h] for p, h in zip(q, ys)]})
    # where two ways meet, both stand at one height: the first one's
    for i, t in enumerate(trails):
        for u in trails[:i]:
            l = LineString([q[:2] for q in u['p']])
            for q in t['p']:
                d = l.distance(Point(q[:2]))
                if d > 9: continue
                s = l.project(Point(q[:2])); acc = 0
                for a, b in zip(u['p'], u['p'][1:]):
                    w = math.hypot(b[0] - a[0], b[1] - a[1])
                    if acc + w >= s: break
                    acc += w
                h = a[2] + (b[2] - a[2]) * min(1, (s - acc) / (w or 1)); k = min(1, d / 9)
                q[2] = h * (1 - k) + q[2] * k
    steep = max(abs(b[2] - a[2]) / max(.1, math.hypot(b[0] - a[0], b[1] - a[1])) for t in trails if not t.get('steps') for a, b in zip(t['p'], t['p'][1:]))
    cx, cz = r1(top.centroid.x), r1(top.centroid.y)
    L = lambda p: [[r1(x - cx), r1(z - cz)] for x, z in p]
    print(f'Noeul: top {top_h} m, {top.area:.0f} m2; steepest way {steep:.2f}; {len(trails)} ways')
    return top, {'type': 'noeulhill', 'x': cx, 'z': cz, 'topH': top_h, 'top': L(ring(top, 1)), 'foot': L(ring(foot, .5)),
                 'grid': {'x0': r1(xs[0] - cx), 'z0': r1(zs[0] - cz), 'cell': C, 'w': len(xs), 'h': len(zs), 'm': H},
                 'trails': [{**t, 'p': [[r1(x - cx), r1(z - cz), round(float(h), 2)] for x, z, h in t['p']]} for t in trails]}


def main(work):
    shut = secure.sites(work); osm = [e for e in json.load(open(f'{work}/nanji-osm.json')) if e[1] in PARKS or not shut.intersects(LineString([G(q) for q in e[3]]) if len(e[3]) > 1 else Point(G(e[3][0])))]; rnd = random.Random(7)
    poly = lambda e: Polygon([G(q) for q in e[3]]).buffer(0)
    ways = {e[1]: e for e in osm if e[0] != 'n' and len(e[3]) > 1}
    park = {}
    for e in osm:
        if e[1] in PARKS and len(e[3]) > 3:
            g = poly(e); n = PARKS[e[1]]; park[n] = g if n not in park or g.area > park[n].area else park[n]
    stadium = poly(ways[STADIUM]); camp = poly(ways[CAMP])
    ground = unary_union([*park.values(), stadium.buffer(14)])
    lines = lambda f: [(e, LineString([G(q) for q in e[3]])) for e in ways.values() if e[0] == 'w' and f(e[2])]

    hill_ways = [(e[2]['name'], l) for e, l in lines(lambda t: t.get('highway') and t.get('name') in SLOPE and not t.get('bridge'))]
    joined = []  # each named way in as few pieces as it goes, the car road first
    for n in ('노을길', '노을사면길', '노을계단'):
        joined += [(n, q) for q in parts(shapely.line_merge(unary_union([l for m, l in hill_ways if m == n])))]
    top, hill = noeul(park['noeul'], joined, dem_at())
    slope = park['noeul'].difference(top); hill_shut = unary_union([slope, park['haneul']])

    d = next(d for d in load('region.json')['districts'] if d['id'] == 'nanji'); ox, oz = d['offset']
    l = next(l for l in load(d['map'])['landmarks'] if l['type'] == 'skypark'); sky_h = l['topH']
    sky = Polygon([(x + l['x'] + ox, z + l['z'] + oz) for x, z in l['top']])  # Haneul Park's top, as the game has it

    paths = {'foot': [], 'bike': [], 'drive': []}; beds = []
    near = ground.buffer(6)
    for e, l in lines(lambda t: t.get('highway') and t.get('area') != 'yes' and not t.get('tunnel') and not t.get('bridge')):
        h = e[2]['highway']; k = 'bike' if h == 'cycleway' else 'foot' if h in FOOT else 'drive' if h in DRIVE else None
        if not k or not near.intersects(l): continue
        for q in parts(l.intersection(near).difference(hill_shut).difference(stadium).simplify(.2)):
            if q.geom_type == 'LineString' and q.length > 1 and (q.length > 12 or ground.intersects(q)): paths[k].append(q); beds.append(q.buffer(WIDTH[k] / 2 + .3))

    areas = [{'k': 'park', 'p': ring(g), 'n': n} for n, g in (('peace', park['peace']), ('stream', park['stream']), ('tanks', park['tanks']))]
    areas.append({'k': 'plaza', 'p': ring(stadium.buffer(14)), 'n': 'stadium'})
    pitches = []; lawns = []; woods = []; ponds = []; piers = []; houses = []; boats = []; tanks = []; fountains = []
    flatland = ground.difference(hill_shut)
    for e in osm:
        t = e[2]
        if e[0] == 'n':
            if t.get('amenity') == 'fountain' and ground.contains(Point(G(e[3][0]))): fountains.append([r1(v) for v in G(e[3][0])] + [3])
            continue
        if len(e[3]) < 4 or e[3][0] != e[3][-1] or e[1] in PARKS or e[1] in (STADIUM, CAMP, 14696524): continue
        g = poly(e)
        if g.is_empty or g.area < 1: continue
        if g.geom_type != 'Polygon': g = max(parts(g), key=lambda q: q.area)
        if t.get('man_made') == 'pier' and near.buffer(20).intersects(g): piers.append(ring(g, .1)); continue
        if t.get('building') and not ground.contains(g.centroid) and park['river'].exterior.distance(g) < 25 and any(w in t.get('name', '') for w in ('클럽', '마린', '조종')):
            boats.append(ring(g, .1)); continue  # (the yacht clubs, afloat)
        if not near.intersects(g.centroid): continue
        if e[1] in TANKS: c = g.centroid; tanks.append([r1(c.x), r1(c.y), r1(math.sqrt(g.area / math.pi))]); continue
        if t.get('building'):
            if stadium.buffer(1).intersects(g): continue  # (its own stairs and halls)
            hy = hill['topH'] if top.contains(g.centroid) else sky_h if sky.contains(g.centroid) else 0
            if not hy and hill_shut.contains(g.centroid): continue  # (a hut on a slope you can't walk on)
            # an office two floors, a hut one; the Energy Dream Center three
            f = 3 if t.get('name') == '서울에너지드림센터' else int(t.get('building:levels') or 0) or (1 if g.area < 14 else 2)
            houses.append({'h': round(min(f, 6) * STOREY, 2), 'p': ring(g, .15), **({'y': hy} if hy else {})}); continue
        k = t.get('sport', '') if t.get('leisure') in ('pitch', 'track') else t.get('leisure') or ''
        kind = ('baseball' if 'baseball' in k else 'soccer' if 'soccer' in k else 'court' if 'basketball' in k or 'tennis' in k else 'skate' if 'skateboard' in k
                else 'track' if 'cycling' in k else 'play' if k == 'playground' else 'pool' if k == 'swimming_pool' else 'dog' if k == 'dog_park'
                else 'court' if t.get('leisure') == 'pitch' and 'golf' not in k else 'parking' if t.get('amenity') == 'parking'
                else 'dirt' if t.get('landuse') == 'recreation_ground' else 'mirror' if t.get('amenity') == 'fountain' else None)
        if park['noeul'].contains(g.centroid): continue  # (the old golf course's holes: lawn now)
        if kind: pitches.append({'t': kind, 'p': ring(g, .15)})
        elif t.get('natural') == 'water': ponds.append(g)
        elif t.get('natural') == 'wood' or t.get('landuse') == 'forest':
            w = g.intersection(flatland)
            if w.area > 4: woods.append(w)
        elif t.get('highway') == 'pedestrian' and t.get('area') == 'yes' or t.get('name') in ('별자리광장',): areas.append({'k': 'plaza', 'p': ring(g), 'n': 'square'})
        elif t.get('landuse') == 'grass' or t.get('leisure') == 'garden': lawns.append(g)
    ponds = [q for q in ponds if q.area > 4]
    areas += [{'k': 'grass', 'p': ring(g), 'n': 'lawn'} for g in lawns] + [{'k': 'water', 'p': ring(g), 'n': 'pond'} for g in ponds]

    # The campground: a tent every few metres along its lanes, on the lane's outer side.
    lanes = [q for k in ('foot', 'drive') for q in paths[k] if camp.buffer(1).intersects(q)]
    lane_bed = unary_union([q.buffer(.6) for q in lanes]); huts = unary_union([Polygon(h['p']).buffer(1) for h in houses])
    tents = []
    for q in lanes:
        q = q.intersection(camp)
        for l in parts(q):
            if l.geom_type != 'LineString': continue
            for s in np.arange(1.5, l.length, 3.1):
                a, b = l.interpolate(s - .3), l.interpolate(s + .3); d = math.hypot(b.x - a.x, b.y - a.y) or 1; nx, nz = -(b.y - a.y) / d, (b.x - a.x) / d
                for side in (1, -1):
                    x, z = (a.x + b.x) / 2 + nx * 1.9 * side, (a.y + b.y) / 2 + nz * 1.9 * side; p = Point(x, z)
                    if not camp.buffer(-.8).contains(p) or lane_bed.distance(p) < .9 or huts.distance(p) < 1 or any(math.hypot(x - u, z - v) < 2.9 for u, v, _ in tents): continue
                    tents.append((x, z, math.atan2(-nx * side, -nz * side)))  # (its door to the lane)
    # Two fire pits: the roomiest spots in the campground.
    fires = []; tx = [Point(t[:2]) for t in tents]
    x0, z0, x1, z1 = camp.bounds
    room = sorted(((min(lane_bed.distance(p), camp.exterior.distance(p), min(q.distance(p) for q in tx)), p) for p in (Point(x, z) for x in np.arange(x0, x1, .8) for z in np.arange(z0, z1, .8)) if camp.contains(p)), key=lambda q: -q[0])
    for d, p in room:
        if len(fires) < 3 and all(p.distance(f) > 12 for f in fires): fires.append(p)
    tents = [t for t in tents if all(math.hypot(t[0] - f.x, t[1] - f.y) > 2.7 for f in fires)]

    # Trees: in the woods close together, on the lawns here and there, on Noeul's slope.
    shut = unary_union([Polygon(p['p']).buffer(.6) for p in pitches] + [Polygon(h['p']).buffer(.8) for h in houses] + [g.buffer(.5) for g in ponds] + beds
                       + [Polygon(a['p']).buffer(.3) for a in areas if a['k'] in ('plaza',)] + [Point(t[0], t[1]).buffer(t[2] + 1) for t in tanks] + [camp, stadium.buffer(14)] + [g.buffer(-1.5) for g in lawns])
    ways_up = unary_union([LineString([(q[0] + hill['x'], q[1] + hill['z']) for q in t['p']]).buffer(t['w'] / 2 + .8) for t in hill['trails']])
    trees = []
    def plant(g, step, keep=None):
        x0, z0, x1, z1 = g.bounds
        a = np.array([(x + rnd.uniform(-.4, .4) * step, z + rnd.uniform(-.4, .4) * step) for x in np.arange(x0, x1, step) for z in np.arange(z0, z1, step)]).reshape(-1, 2)
        a = a[shapely.contains_xy(g, a[:, 0], a[:, 1])]
        if keep is not None: a = a[~shapely.contains_xy(keep, a[:, 0], a[:, 1])]
        trees.extend([[r1(x), r1(z)] for x, z in a])
    wood = unary_union(woods) if woods else Polygon()
    plant(wood.difference(shut), 3.6)
    for n, step in (('river', 9), ('peace', 6.5), ('stream', 6.5), ('tanks', 6)):
        plant(park[n].difference(hill_shut).difference(shut).difference(wood).buffer(0), step)
    plant(slope.buffer(-3), 7.5, ways_up)
    plant(top.buffer(-3).difference(unary_union(beds)), 15)

    # Land to open: every closed square the parks or a path of theirs touches.
    c = load('region.json')['closed']; reach = unary_union([ground, *[b.buffer(1) for b in beds]]); shapely.prepare(reach)
    x0, z0, x1, z1 = reach.bounds; runs = []
    for j in range(math.floor((z0 - c['z0']) / CELL), math.floor((z1 - c['z0']) / CELL) + 1):
        run = None
        for i in range(math.floor((x0 - c['x0']) / CELL), math.floor((x1 - c['x0']) / CELL) + 2):
            x, z = c['x0'] + i * CELL, c['z0'] + j * CELL
            if reach.intersects(box(x + 1.5, z + 1.5, x + CELL - 1.5, z + CELL - 1.5)): run = run or [x, z, x, z + CELL]; run[2] = x + CELL
            elif run: runs.append(run); run = None
        if run: runs.append(run)

    pitch = next(Polygon([G(q) for q in e[3]]) for e in osm if e[1] == 168102975)
    r = pitch.minimum_rotated_rectangle.exterior.coords; e0 = max(zip(r, r[1:]), key=lambda q: math.dist(*q)); cs = stadium.centroid
    out = {'source': '© OpenStreetMap contributors (ODbL); Noeul Park\'s hill: SRTM (NASA)', 'open': runs, 'areas': areas, 'hill': hill,
           'paths': {k: [flat(q) for q in v] for k, v in paths.items()}, 'widths': WIDTH, 'pitches': pitches, 'houses': houses, 'piers': piers, 'boats': boats, 'tanks': tanks,
           'fountains': fountains, 'trees': [v for t in trees for v in t],
           'camp': {'p': ring(camp), 'tents': [[r1(x), r1(z), round(a, 2)] for x, z, a in tents], 'fires': [[r1(f.x), r1(f.y)] for f in fires]},
           'stadium': {'x': r1(cs.x), 'z': r1(cs.y), 'p': ring(stadium, .4), 'pitch': [r1(math.dist(*e0)), r1(pitch.area / math.dist(*e0)), round(math.atan2(e0[1][1] - e0[0][1], e0[1][0] - e0[0][0]), 3)]},
           'ground': [ring(g, .5) for g in parts(unary_union([ground, camp]))]}
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False)
    open(ROOT + 'quarter/nanji.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; {sum(q.length for v in paths.values() for q in v):.0f} m of paths, {len(pitches)} pitches {sorted(p['t'] for p in pitches)}, {len(houses)} houses, {len(boats)} boats, {len(piers)} piers, {len(tents)} tents, {len(fires)} fires, {len(trees)} trees, {len(runs)} runs opened, {len(ponds)} ponds")


if __name__ == '__main__':
    main(sys.argv[1])
