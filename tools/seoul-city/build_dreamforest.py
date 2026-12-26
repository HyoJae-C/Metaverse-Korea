"""Dream Forest (북서울꿈의숲) as it really lies, for the all-1/4 size
(?scale=quarter, src/game/quarter-places-east.js): the park in its valley, the
three wooded hills round it and the ways up them, from OpenStreetMap; the
hills' heights from AWS Terrain Tiles (SRTM); the big roads that lead there.

  python3 tools/seoul-city/build_dreamforest.py <work dir>    (before build_fill.py)

<work dir>/dreamforest-osm.json: extract_place.py ... 127.000 37.588 127.056 37.632
<work dir>/dem/<x>_<y>.png: terrarium z14, x 13973-13974, y 6340-6342
  (https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/<x>/<y>.png)
<work dir>/overture.parquet: overture.py
Writes public/regions/another-seoul/quarter/places/dreamforest.json, in the game's metres.

On record: every outline, path, pond and road. Made up (`approx` in the file):
the buildings' heights, the observatory's shape and its stair (the real one has
a sloping lift; its 49.7 m is on record), the pavilion, which trees stand where. The
valley floor is level here (the real one falls 29 m from west to east), so a
hill's height is what it has over the ground at its foot. Changnyeongwigung
Jaesa (heritage) is left out, its yard empty: no pictures to build it from yet.
"""
import json, math, sys, random
import numpy as np, shapely
import pyarrow.parquet as pq
from PIL import Image
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from build_quarter import ROOT, OLAT, OLON, M_LAT, M_LON, STOREY, parts
from build_park import WIDTH, G, r1, ring, flat, runs_of

PARK, POND, FALLS, LAWN, SQUARE, HERITAGE, DEER, PLAY, FOUNTAIN = 485047329, 261331647, 485467378, 536406794, 536406773, 485467375, 536406798, 845545961, 845545962
WOODS = {'north': (261331646, 536963589), 'south': (536963590, 536963586), 'west': (536963586,)}
RANGE = 536406783  # the golf range on the west hill's side
ARTS, MEILIN = 261331648, 485469773
RING = (-293, -2151)  # the square boardwalk on the pond: taken for the pavilion's (애월정)
TOWER = (-366, -2111)  # the observatory
STAIR = (-378.7, -2125.4)  # the stair's foot
ROUND = [(-375, -2125.3), (-371.6, -2124.4)]
DECK = 49.7 / 4  # m, over the arts center's square
WAY = 1.4  # m, a path up a hill
ROAD_W = {'primary': 8.4, 'secondary': 6, 'tertiary': 4.5}  # as the base map's (14 and 10 m by BASE_ROAD_K)
START, WEST_GATE, EAST_GATE = (-809.4, -1390.1), (-398, -2168.5), (-224, -2112)  # (START: where the base map's Dongsomun-ro ends)
ROADS = {'동소문로': 'Dongsomun-ro', '월계로': 'Wolgye-ro', '오패산로': 'Opaesan-ro', '오현로': 'Ohyeon-ro'}

big = lambda g: max(parts(g), key=lambda q: q.area)
lines_of = lambda g: [q for q in parts(g) if q.geom_type == 'LineString']


def ground_of(work, X=13973, Y=6340, w=2, h=3, smooth=4):
    """The real ground in metres of the game, smoothed over the trees on it, from w x h terrain tiles."""
    Z = 2 ** 14
    a = np.vstack([np.hstack([np.array(Image.open(f'{work}/dem/{X + i}_{Y + j}.png').convert('RGB'), float) for i in range(w)]) for j in range(h)])
    m = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    for _ in range(smooth):
        p = np.pad(m, 1, mode='edge'); m = sum(p[1 + a:p.shape[0] - 1 + a, 1 + b:p.shape[1] - 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9

    def at(x, z):
        lon, lat = x * 4 / M_LON + OLON, -z * 4 / M_LAT + OLAT
        u = ((lon + 180) / 360 * Z - X) * 256 - .5; v = ((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * Z - Y) * 256 - .5
        i, j = int(u), int(v); f, h = u - i, v - j
        return ((m[j, i] * (1 - f) + m[j, i + 1] * f) * (1 - h) + (m[j + 1, i] * (1 - f) + m[j + 1, i + 1] * f) * h) / 4
    return at


def hill_of(name, foot, ways, at, ele=None, way=lambda l: WAY):
    """A hill as core/skypark-ground.js reads it: its ground on a grid, a small level top, its ways up.
    ele: its height on record (m over the sea), which the smoothed ground falls short of. way(l): a path's width."""
    C = 6; x0, z0, x1, z1 = foot.bounds
    rim = np.array([(q.x, q.y) for q in (foot.exterior.interpolate(s) for s in np.arange(0, foot.exterior.length, 4))])
    low = np.array([at(*q) for q in rim])

    def over(x, z):  # over the ground at the foot, the nearer the more it counts
        w = 1 / (((rim - (x, z)) ** 2).sum(1) + 1) ** 1.5
        return max(0, at(x, z) - (w * low).sum() / w.sum()) * grow
    grow = 1
    xs = np.arange(math.floor(x0) - C, x1 + 2 * C, C); zs = np.arange(math.floor(z0) - C, z1 + 2 * C, C)
    H = {(x, z): over(x, z) if foot.contains(Point(x, z)) else 0 for z in zs for x in xs}
    peak = max(H, key=H.get)
    if ele: grow = 1 + (ele / 4 - at(*peak)) / H[peak]; H = {q: h * grow for q, h in H.items()}
    top_h = r1(H[peak] - .6)
    cells = unary_union([box(x - C / 2, z - C / 2, x + C / 2, z + C / 2) for (x, z), h in H.items() if h >= top_h - .4]).buffer(.1)
    top = next(q for q in parts(cells) if q.contains(Point(peak)))
    top = Polygon(top.buffer(2).buffer(-1).exterior).simplify(.8)
    edge = top.exterior

    def y(x, z):
        p = Point(x, z)
        if top.contains(p): return top_h
        if not foot.contains(p): return 0
        h = min(over(x, z), top_h); b = edge.distance(p)
        h += (top_h - h) * max(0, 1 - b / 8)
        return h * min(1, foot.exterior.distance(p) / 8)
    trails, widths = [], []
    for part in lines_of(shapely.line_merge(unary_union(ways).intersection(foot.buffer(1)).difference(top.buffer(-.8)))):
        if part.length < 3: continue
        q = [Point(c) for c in part.simplify(.15).segmentize(3).coords]
        ys = np.array([y(p.x, p.y) for p in q])
        for _ in range(8): ys[1:-1] = (ys[:-2] + ys[1:-1] * 2 + ys[2:]) / 4  # (its ends stay: ways meet there)
        trails.append([[p.x, p.y, h] for p, h in zip(q, ys)]); widths.append(way(part))
    slopes = [abs(b[2] - a[2]) / max(.1, math.hypot(b[0] - a[0], b[1] - a[1])) for t in trails for a, b in zip(t, t[1:])]
    cx, cz = r1(top.centroid.x), r1(top.centroid.y); L = lambda p: [[r1(x - cx), r1(z - cz)] for x, z in p]
    print(f'{name}: top {top_h} m, {foot.area:.0f} m2, {len(trails)} ways, {sum(math.dist(a[:2], b[:2]) for t in trails for a, b in zip(t, t[1:])):.0f} m, steepest {max(slopes):.2f}')
    return y, {'type': 'placehill', 'id': name, 'x': cx, 'z': cz, 'topH': top_h, 'top': L(ring(top, .3)), 'foot': L(ring(foot, .5)),
               'grid': {'x0': r1(xs[0] - cx), 'z0': r1(zs[0] - cz), 'cell': C, 'w': len(xs), 'h': len(zs), 'm': [round(y(x, z) * 10) for z in zs for x in xs]},
               'trails': [{'w': w, 'p': [[r1(x - cx), r1(z - cz), round(float(h), 2)] for x, z, h in t]} for w, t in zip(widths, trails)]}


def no_army(osm, ground):
    """Yozi 2026-12-26: no military place in the game. One in the way is to be covered with plain wood first."""
    army = [Polygon([G(q) for q in e[3]]).buffer(0) for e in osm if len(e[3]) > 3 and (e[2].get('landuse') == 'military' or 'military' in e[2])]
    assert not any(m.intersects(ground) for m in army), 'a military place in the way'


def way_there(ways, names=ROADS, start=START, ends=(EAST_GATE, WEST_GATE)):
    """The real roads (of these names) from the base map's end to a place's gates (here the east one, then on round to the west one)."""
    import heapq
    from collections import defaultdict
    g = defaultdict(dict)
    for e in ways:
        t = e[2]
        if t.get('name') not in names or t.get('highway') not in ROAD_W or t.get('tunnel'): continue
        p = [tuple(round(v, 2) for v in G(q)) for q in e[3]]
        for a, b in zip(p, p[1:]): g[a][b] = g[b][a] = (math.dist(a, b), t['name'], t['highway'])
    def path(s, t):
        s, t = (min(g, key=lambda q: math.dist(q, k)) for k in (s, t)); D = {s: 0}; P = {}; todo = [(0, s)]
        while todo:
            d, u = heapq.heappop(todo)
            if u == t: break
            for v, (w, *_) in g[u].items():
                if d + w < D.get(v, 1e9): D[v] = d + w; P[v] = u; heapq.heappush(todo, (D[v], v))
        out = [t]
        while out[-1] != s: out.append(P[out[-1]])
        return out[::-1]
    out = []; seen = set()
    for p in [path(start, q) for q in ends]:
        for a, b in zip(p, p[1:]):
            _, n, k = g[a][b]
            if (a, b) in seen: out.append(None); continue
            seen.add((a, b))
            if out and out[-1] and out[-1]['n'] == n and out[-1]['k'] == k: out[-1]['p'].append(b)
            else: out.append({'k': k, 'n': n, 'p': [a, b]})
    return [{**r, 'p': list(LineString(r['p']).simplify(.4).coords)} for r in out if r]


def main(work):
    osm = json.load(open(f'{work}/dreamforest-osm.json')); rnd = random.Random(11); at = ground_of(work)
    ways = {e[1]: e for e in osm if e[0] == 'w' and len(e[3]) > 1}
    poly = lambda i: big(Polygon([G(q) for q in ways[i][3]]).buffer(0))
    line = lambda e: LineString([G(q) for q in e[3]])
    park, pond, falls = poly(PARK), poly(POND), poly(FALLS)

    roads = way_there(ways.values())
    street = unary_union([LineString(r['p']).buffer(ROAD_W[r['k']] / 2) for r in roads])
    ohyeon = unary_union([line(e) for e in ways.values() if e[2].get('name') == '오현로' and not e[2].get('tunnel')])

    t = pq.read_table(f'{work}/overture.parquet', columns=['height', 'num_floors', 'geometry'])
    geo = shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
    geo = shapely.transform(geo, lambda a: np.column_stack([(a[:, 0] - OLON) * M_LON / 4, -(a[:, 1] - OLAT) * M_LAT / 4]))
    near = shapely.STRtree(geo)
    around = [big(geo[i]) for i in near.query(box(-520, -2320, -190, -1960), predicate='intersects')]
    solid = unary_union([b.buffer(1.2) for b in around if not park.contains(b.centroid)])

    # The hills: the woods as mapped, off the roads and the houses; the south one with the yard its observatory stands in.
    yard = Polygon([(-398, -2130), (-376, -2130), (-372, -2146), (-360, -2140), (-352, -2100), (-398, -2085)])
    keep = unary_union([park.buffer(.4), street.buffer(1.5), ohyeon.buffer(4)])
    part_of = {'north': box(-420, -2320, -190, -2095), 'south': box(-405, -2150, -200, -1985), 'west': box(-520, -2285, -400, -1960)}
    here = [b for b in around if b.intersects(yard) and b.area > 5]
    foot = {}
    for n, ids in WOODS.items():
        g = unary_union([poly(i) for i in ids] + ([yard] if n == 'south' else []))
        off = unary_union([b.buffer(1.2) for b in around if not (n == 'south' and b in here)] + [poly(ARTS).buffer(1.5)])
        if n == 'west': off = off.union(poly(RANGE).buffer(1))
        g = g.intersection(part_of[n]).difference(keep).difference(off).buffer(.6).buffer(-.6)
        if n == 'west': g = big(g.difference(ohyeon.buffer(4)))
        g = big(g.buffer(-3).buffer(3))
        foot[n] = Polygon(g.exterior).simplify(.4)
    foot['west'] = big(foot['west'].difference(foot['south'].buffer(1)))
    slopes = unary_union(list(foot.values()))

    walks = [(e, line(e)) for e in ways.values() if e[2].get('highway') in ('footway', 'path', 'steps', 'pedestrian', 'track', 'service') and not e[2].get('tunnel') and e[2].get('area') != 'yes']
    walks = [(e, l) for e, l in walks if l.intersects(box(-520, -2320, -190, -1960))]
    tower = min(around, key=lambda b: b.centroid.distance(Point(TOWER)))
    # The observatory's stair runs beside the real steps, on their east side; nothing else goes under it
    # (you stand at one height at a point), so the path from the north ends at the tower's foot and a short made-up one leads round to the stair.
    tower = min(around, key=lambda b: b.centroid.distance(Point(TOWER)))
    a, b = STAIR, (tower.centroid.x, tower.centroid.y); d = math.dist(a, b); ux, uz = (b[0] - a[0]) / d, (b[1] - a[1]) / d; s = d - 2.2
    on = lambda k: (a[0] + ux * k, a[1] + uz * k)
    side = lambda k, v: (on(k)[0] - uz * v, on(k)[1] + ux * v); deck = Polygon([side(s, -2.2), side(s + 4.4, -2.2), side(s + 4.4, 2.2), side(s, 2.2)])
    air = unary_union([LineString([on(.6), on(s)]).buffer(1.5, cap_style=2), deck.buffer(1.2)])
    steps = unary_union([l for e, l in walks if e[2]['highway'] == 'steps' and l.distance(Point(a)) < 4])
    hills = {}; ups = []
    for n in foot:
        own = [l.difference(air) if n == 'south' else l for e, l in walks if l.intersects(foot[n])]
        if n == 'south': own.append(LineString([on(0), *ROUND]))
        y, h = hill_of(n, foot[n], own, at)
        hills[n] = h; ups.append((foot[n], y))
    def y_at(x, z): return max([y(x, z) for f, y in ups if f.contains(Point(x, z))], default=0)

    # The stair and the deck: a hill of their own in the air, looked at before the real one below.
    y0 = y_at(*a); cx, cz = r1(b[0]), r1(b[1]); near_by = unary_union([deck, LineString([a, on(s)]).buffer(1)]).bounds
    high = {'type': 'placehill', 'id': 'observatory', 'approx': 1, 'x': cx, 'z': cz, 'topH': round(DECK, 2), 'top': [[round(x - cx, 2), round(z - cz, 2)] for x, z in list(deck.exterior.coords)[:-1]],
            'foot': [[r1(x - cx), r1(z - cz)] for x, z in list(tower.simplify(.2).exterior.coords)[:-1]],
            'grid': {'x0': r1(near_by[0] - cx), 'z0': r1(near_by[1] - cz), 'cell': r1(max(near_by[2] - near_by[0], near_by[3] - near_by[1])), 'w': 2, 'h': 2, 'm': [0] * 4},
            'trails': [{'w': 1.2, 'ease': 0, 'p': [[round(on(s * k / 8)[0] - cx, 2), round(on(s * k / 8)[1] - cz, 2), round(y0 + (DECK - y0) * k / 8, 2)] for k in range(9)]}]}

    # The park's own ground.
    paths, bridges, beds = [], [], []
    in_park = park.buffer(4).difference(slopes)
    for e, l in walks:
        for q in lines_of(l.intersection(in_park).simplify(.12)):
            if q.length < .8: continue
            (bridges if e[2].get('bridge') else paths).append(q); beds.append(q.buffer(.9))
    streams = [q for e in ways.values() if e[2].get('waterway') == 'stream' for q in lines_of(line(e).intersection(park).difference(pond).difference(falls).simplify(.2)) if q.length > 1]
    planks = [q for q in bridges if q.buffer(.3).intersects(pond)]
    areas = [{'k': 'park', 'p': ring(f, .5), 'n': 'hill'} for f in foot.values()] + [{'k': 'park', 'p': ring(g), 'n': 'park'} for g in parts(park.difference(poly(SQUARE).buffer(.05))) if g.area > 4] + [ {'k': 'plaza', 'p': ring(poly(SQUARE).difference(street).buffer(0)), 'n': 'square'},
             {'k': 'grass', 'p': ring(poly(LAWN)), 'n': 'lawn'}, {'k': 'water', 'p': ring(pond, .15), 'n': 'pond'}, {'k': 'water', 'p': ring(falls, .15), 'n': 'falls'}]

    pen = big(poly(DEER).buffer(5).difference(unary_union([slopes, park, street.buffer(1), solid])).buffer(-.5).buffer(.5))  # the clearing round the deer garden
    areas.append({'k': 'park', 'p': ring(pen), 'n': 'park'})

    houses = []; yard_kept = poly(HERITAGE)
    for b in around:
        c = b.centroid; mine = park.contains(c) or slopes.buffer(1).contains(c) or poly(ARTS).buffer(2).contains(c)
        if not mine or yard_kept.contains(c) or b.equals(tower) or b.area < 1.5: continue
        f = 3 if poly(ARTS).contains(c) else 2 if b.area > 30 else 1
        hy = y_at(c.x, c.y)
        if hy > .1: b = big(b.difference(air.buffer(.2)).difference(steps.buffer(1)).buffer(-.3).buffer(.3)); c = b.centroid
        if b.area < 1.5: continue
        houses.append({'h': round(f * STOREY, 2), 'p': ring(b, .15), 'approx': 1, **({'y': round(hy, 2)} if hy > .1 else {})})

    # Trees: on the hills, round the lawns, none on a path, a road or the stair.
    shut = unary_union(beds + [Polygon(h['p']).buffer(1) for h in houses] + [pond.buffer(.6), falls.buffer(.5), poly(LAWN).buffer(-1), poly(SQUARE).buffer(.4), yard_kept.buffer(.3), poly(DEER), tower.buffer(3), street.buffer(.8), poly(PLAY), poly(FOUNTAIN).buffer(1), poly(ARTS).buffer(1.5)]
                       + [q.buffer(.9) for q in streams]
                       + [LineString([(p[0] + h['x'], p[1] + h['z']) for p in t['p']]).buffer(t['w'] / 2 + .8) for h in [high, *hills.values()] for t in h['trails']]); shapely.prepare(shut)
    trees = []
    for g, step in ((slopes.buffer(-1.5), 5.1), (park, 6)):
        x0, z0, x1, z1 = g.bounds
        a_ = np.array([(x + rnd.uniform(-.42, .42) * step, z + rnd.uniform(-.42, .42) * step) for x in np.arange(x0, x1, step) for z in np.arange(z0, z1, step)])
        trees += a_[shapely.contains_xy(g, a_[:, 0], a_[:, 1]) & ~shapely.contains_xy(shut, a_[:, 0], a_[:, 1])].tolist()

    # Land to open: the park, the hills and the roads there.
    ground = unary_union([park, slopes, pen, poly(ARTS).buffer(2)]).buffer(.6).buffer(-.6)
    no_army(osm, ground.union(street))
    runs = runs_of(unary_union([ground, street.buffer(2), *[b.buffer(1) for b in beds]]))
    over = [b for b in (big(geo[i]) for i in near.query(street, predicate='intersects'))]
    print(f'{len(over)} houses stand into the roads, {sum(b.intersection(street).area for b in over):.0f} m2')

    x0, z0, x1, z1 = ground.bounds; named = {k: poly(i) for k, i in (('deer', DEER), ('heritage', HERITAGE))}
    out = {'source': '© OpenStreetMap contributors (ODbL); hills: SRTM (NASA), AWS Terrain Tiles; houses: Overture Maps Foundation (ODbL)',
           'why': 'heights of houses, the observatory\'s shape and stair, the pavilion and the trees are made up; the valley is level here',
           'box': [r1(x0), r1(z0), r1(x1), r1(z1)], 'ground': [ring(g, .5) for g in parts(ground)], 'open': runs, 'areas': areas, 'houses': houses,
           'roads': [{'k': r['k'], 'w': ROAD_W[r['k']], 'n': {'ko': r['n'], 'en': ROADS[r['n']]}, 'p': [[r1(x), r1(z)] for x, z in r['p']]} for r in roads],
           'hills': [high, *hills.values()], 'paths': {'foot': [flat(q) for q in paths], 'bike': [], 'drive': []}, 'widths': WIDTH,
           'pitches': [{'t': 'play', 'p': ring(poly(PLAY), .15)}, {'t': 'mirror', 'p': ring(poly(FOUNTAIN), .15)}], 'fountains': [], 'piers': [], 'boats': [], 'tanks': [], 'bridges': [flat(q) for q in bridges], 'decks': [ring(q.buffer(.6, cap_style=2), .05) for q in planks],
           'streams': [flat(q) for q in streams], 'spots': {k: ring(g, .15) for k, g in named.items()},
           'pavilion': {'x': RING[0], 'z': RING[1], 'approx': 1}, 'trees': [r1(v) for t in trees for v in t]}
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False)
    open(ROOT + 'quarter/places/dreamforest.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; {sum(q.length for q in paths):.0f} m of paths, {len(bridges)} bridges, {len(streams)} streams, {len(houses)} houses, {len(trees)} trees, {len(runs)} runs, roads {[(r['n'], round(LineString(r['p']).length)) for r in roads]}")


if __name__ == '__main__':
    main(sys.argv[1])
