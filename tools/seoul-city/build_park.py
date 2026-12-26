"""A park as it really lies, for the all-1/4 size (?scale=quarter,
src/game/quarter-places.js): its woods, water, paths, pitches, car parks and
buildings from OpenStreetMap, and the closed land it opens.

  python3 tools/seoul-city/build_park.py <work dir> <id> [...]    (before build_fill.py)

<work dir>/<id>-osm.json comes from extract_place.py (its box: SPEC). Writes
public/regions/another-seoul/quarter/places/<id>.json, in the game's metres.
Made up: which trees stand where, heights with no floors on record, and how the
sculptures look. A bridge is drawn as a low causeway: the water stops beside it.
"""
import json, math, os, random, sys
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
import secure
from build_quarter import ROOT, OLAT, OLON, M_LAT, M_LON, STOREY, load, parts

CELL = 10  # m, region.json "closed"
FOOT = {'footway', 'path', 'pedestrian', 'steps', 'track'}
DRIVE = {'service', 'unclassified', 'tertiary', 'residential'}
WIDTH = {'foot': .8, 'bike': 1.1, 'drive': 1.7}  # m: a 3-4 m path, a 4-5 m bike road, a 7 m lane

# park: its outline. halls: big buildings with a shape of their own { id: [kind, wall m, roof m] }
# (their heights are estimates). own: drawn by the game's landmarks, so left out. paved: a
# walking area that covers most of the park in OSM: paved only round its buildings and along `ways` (made up).
# stores: { store: its real building }. free: { name: [w, d, near x, near z] } room for a thing of the game.
SPEC = {
    'olympic': {
        'box': '127.108 37.512 127.131 37.527', 'park': 6185423, 'name': {'ko': '올림픽공원', 'en': 'Olympic Park'},
        'halls': {75956855: ['dome', 4.6, 3], 75956853: ['dome', 3.6, 1.6], 75956846: ['dome', 3.2, 1.2], 75956856: ['pool', 0, 0],
                  75956859: ['bowl', 2.6, 0], 8679966: ['bowl', 3, 0], 75956852: ['box', 4, .4], 75956848: ['box', 2.6, .4], 415026027: ['box', 2.6, .3]},
        'own': [16563734], 'plaza': [473971980], 'garden': [1587, 882, 13], 'tree': [1427, 608],
        'stores': {'info-olympic-park': 75542641},
        'free': {'skate': [52, 36, 1532, 715], 'court': [9, 12, 1330, 700]},
    },
    'cgp': {
        'box': '127.071 37.543 127.092 37.556', 'park': 202365904, 'name': {'ko': '서울어른도대공원', 'en': "Grown-ups' Grand Park"},
        'halls': {}, 'own': [416764452], 'plaza': [], 'paved': True, 'rides': 417133466,
        'ways': [[[438, -141], [455, -133.4], [472, -126], [505, -118], [530, -128], [562, -140], [600, -137], [640, -152], [700, -186]], [[530, -128], [545, -106], [575, -98], [606, -92]], [[600, -137], [617, -160], [619, -190]]],
        'stores': {'info-grand-park': 629007087},
        'free': {'zoo': [5, 13, 566, -104]},
    },
}

G = lambda q: ((q[0] - OLON) * M_LON / 4, -(q[1] - OLAT) * M_LAT / 4)
r1 = lambda v: round(float(v), 1)
ring = lambda p, t=.25: [[r1(x), r1(z)] for x, z in list(p.simplify(t).exterior.coords)[:-1]]
flat = lambda l: [r1(v) for q in l.coords for v in q]
polys = lambda g: [q for q in parts(g) if q.geom_type == 'Polygon']


def runs_of(reach):
    """The closed squares it touches, as [x0, z0, x1, z1] rows."""
    c = load('region.json')['closed']; shapely.prepare(reach); x0, z0, x1, z1 = reach.bounds; runs = []
    for j in range(math.floor((z0 - c['z0']) / CELL), math.floor((z1 - c['z0']) / CELL) + 1):
        run = None
        for i in range(math.floor((x0 - c['x0']) / CELL), math.floor((x1 - c['x0']) / CELL) + 2):
            x, z = c['x0'] + i * CELL, c['z0'] + j * CELL
            if reach.intersects(box(x + 1.5, z + 1.5, x + CELL - 1.5, z + CELL - 1.5)): run = run or [x, z, x, z + CELL]; run[2] = x + CELL
            elif run: runs.append(run); run = None
        if run: runs.append(run)
    return runs


def build(work, id):
    S = {'own': [], 'halls': {}, 'plaza': [], 'free': {}, 'stores': {}, **SPEC[id]}; shut_off = secure.sites(work); osm = [e for e in json.load(open(f'{work}/{id}-osm.json')) if not shut_off.intersects(shapely.LineString([G(q) for q in e[3]]) if len(e[3]) > 1 else Point(G(e[3][0]))) or e[1] == SPEC[id]['park']]
    rnd = random.Random(7)
    poly = lambda e: Polygon([G(q) for q in e[3]]).buffer(0)
    park = max((poly(e) for e in osm if e[1] == S['park'] and len(e[3]) > 3), key=lambda g: g.area)
    park = max(polys(park), key=lambda g: g.area); near = park.buffer(3)
    # The rivers and streams the game's base map has already.
    base = load('base.json'); wet0 = unary_union([Polygon(a['p']).buffer(0) for a in base['areas'] if a['k'] == 'water'] + [Polygon(w['p']).buffer(0) for w in load('region.json').get('water', [])])

    paths = {'foot': [], 'bike': [], 'drive': []}; beds = []; bridges = []
    houses = []; halls = []; pitches = []; ponds = []; woods = []; lawns = []; squares = []; art = []; fountains = []; rides = []; by = {}
    theme = next((poly(e) for e in osm if e[1] == S.get('rides')), None)
    for e in osm:
        t = e[2]; p = [G(q) for q in e[3]]
        if e[0] == 'n':
            if not park.contains(Point(p[0])): continue
            if t.get('amenity') == 'fountain': fountains.append([r1(v) for v in p[0]] + [2])
            if t.get('tourism') == 'artwork': art.append([r1(v) for v in p[0]])
            continue
        closed = len(p) > 3 and e[3][0] == e[3][-1]
        if t.get('highway') and not (closed and t.get('area') == 'yes') and e[0] == 'w' and not t.get('tunnel'):
            h = t['highway']; k = 'bike' if h == 'cycleway' else 'foot' if h in FOOT else 'drive' if h in DRIVE else None
            if k and len(p) > 1:
                for q in parts(LineString(p).intersection(near).simplify(.2)):
                    if q.geom_type != 'LineString' or q.length < 1: continue
                    paths[k].append(q); beds.append(q.buffer(WIDTH[k] / 2 + .3))
                    if t.get('bridge'): bridges.append(q.buffer(WIDTH[k] / 2 + .5, cap_style=3))
            continue
        if not closed or e[1] == S['park'] or e[1] in S['own']: continue
        g = poly(e)
        if t.get('tourism') == 'artwork' and not g.is_empty and park.contains(g.centroid): art.append([r1(g.centroid.x), r1(g.centroid.y), 1] if S['plaza'] else [r1(g.centroid.x), r1(g.centroid.y)]); continue
        if g.is_empty or g.area < 1 or not near.contains(g.representative_point()): continue
        g = max(polys(g), key=lambda q: q.area); by[e[1]] = g; k = t.get('sport', '')
        if e[1] in S['halls']: halls.append({'n': e[1], 'k': S['halls'][e[1]][0], 'wall': S['halls'][e[1]][1], 'roof': S['halls'][e[1]][2], 'p': ring(g, .3)})
        elif e[1] in S['plaza']: squares.append(g)
        elif t.get('building'):
            c = g.centroid; r = math.sqrt(g.area / math.pi)
            if theme and theme.contains(c) and g.area / (math.pi * max(1, shapely.minimum_bounding_radius(g)) ** 2) > .72: rides.append([r1(c.x), r1(c.y), r1(r)]); continue
            f = int(t.get('building:levels') or 0) or (1 if g.area < 14 or t['building'] == 'roof' else 2)
            houses.append((g, round(min(f, 6) * STOREY, 2)))
        elif t.get('natural') == 'water': ponds.append(g)
        elif t.get('natural') in ('wood', 'scrub') or t.get('landuse') == 'forest': woods.append(g)
        elif t.get('leisure') in ('pitch', 'track', 'playground', 'swimming_pool') or t.get('amenity') == 'parking':
            kind = 'parking' if t.get('amenity') == 'parking' else 'play' if t['leisure'] == 'playground' else 'pool' if t['leisure'] == 'swimming_pool' else 'soccer' if 'soccer' in k or 'futsal' in k else 'baseball' if 'baseball' in k else 'court'
            pitches.append({'t': kind, 'p': ring(g, .15)})
        elif t.get('highway') == 'pedestrian' and not S.get('paved'): squares.append(g)
        elif t.get('landuse') == 'grass' or t.get('natural') == 'grassland' or t.get('leisure') == 'garden': lawns.append(g)
        if S.get('paved') and t.get('highway') == 'pedestrian': by['paved'] = by.get('paved', Polygon()).union(g)
    # (a relation's rings come twice when its way has tags too)
    solid = unary_union([g for g, _ in houses] + [Polygon(h['p']) for h in halls])
    if S.get('paved'):
        way = unary_union([LineString(w).buffer(3) for w in S['ways']] + [g.buffer(2.5) for g, _ in houses if g.area > 14] + [Point(a[:2]).buffer(2) for a in art])
        squares += [q for q in polys(way.buffer(2).buffer(-2).intersection(by['paved'].buffer(2)).intersection(near)) if q.area > 20]
    bridge = unary_union(bridges) if bridges else Polygon()
    ponds = [q for g in ponds for q in polys(g.difference(bridge).difference(solid).difference(wet0.buffer(.5))) if q.area > 4]
    water = unary_union(ponds + [wet0.intersection(near)])

    # Room for the game's own things: the nearest place clear of walls and water, off the paths as far as it can.
    shut = unary_union([solid.buffer(1), water.buffer(1)] + [Polygon(p['p']) for p in pitches]); path = unary_union(beds); wood = unary_union(woods) if woods else Polygon(); free = {}
    for n, (w, d, x, z) in S['free'].items():
        best = None
        for dx in np.arange(-120, 121, 3):
            for dz in np.arange(-120, 121, 3):
                far = math.hypot(dx, dz); b = box(x + dx - w / 2, z + dz - d / 2, x + dx + w / 2, z + dz + d / 2)
                if (best and far >= best[0]) or not park.contains(b) or shut.intersects(b): continue
                cost = far + path.intersection(b).area / b.area * 120 + wood.intersection(b).area / b.area * 60
                if best is None or cost < best[0]: best = (cost, x + dx, z + dz, b)
        print(' ', n, 'at', best[1:3], 'cost', round(best[0]), 'paths under it', round(path.intersection(best[3]).area), 'm2')
        free[n] = [r1(best[1]), r1(best[2])]; shut = shut.union(best[3])
        for k in paths: paths[k] = [q for l in paths[k] for q in parts(l.difference(best[3])) if q.geom_type == 'LineString' and q.length > 1]
        best_b = best[3]; woods = [q for g in woods for q in polys(g.difference(best_b))]
    if squares and S['plaza']:  # the roomiest round spot of the main square (the troupe's circle)
        sq = max(squares, key=lambda g: g.area); gate = [poly(e) for e in osm if e[1] in S['own']]
        room = sq.difference(unary_union([solid.buffer(.5)] + [g.buffer(2) for g in gate]))
        c = shapely.maximum_inscribed_circle(max(polys(room), key=lambda g: g.area)); a, b = c.coords; free['ring'] = [r1(a[0]), r1(a[1]), r1(c.length)]
    gate = max((poly(e) for e in osm if e[1] in S['own']), key=lambda g: g.area, default=None); out_gate = None
    if gate: r = list(gate.minimum_rotated_rectangle.exterior.coords); a, b = max(zip(r, r[1:]), key=lambda q: math.dist(*q))
    if gate: out_gate = [r1(gate.centroid.x), r1(gate.centroid.y), round(math.atan2(b[1] - a[1], b[0] - a[0]), 3)]  # its middle, and the way its long side runs

    doors = {}
    for s, w in S['stores'].items():  # on the wall nearest a path or square
        c = list(shapely.geometry.polygon.orient(by[w], 1).exterior.coords); go = unary_union(beds + squares); best = None
        for (x1, z1), (x2, z2) in zip(c, c[1:]):
            L = math.dist((x1, z1), (x2, z2))
            if L < 1.6: continue
            nx, nz = (z2 - z1) / L, -(x2 - x1) / L; x, z = (x1 + x2) / 2, (z1 + z2) / 2; far = go.distance(Point(x + nx, z + nz))
            if solid.distance(Point(x + nx, z + nz)) > .5 and (best is None or far < best[0]): best = (far, [round(x + nx * .3, 2), round(z + nz * .3, 2)])
        doors[s] = best[1]

    areas = [{'k': 'park', 'p': ring(park), 'n': id}] + [{'k': 'grass', 'p': ring(g)} for g in lawns] + [{'k': 'plaza', 'p': ring(g)} for g in squares] + [{'k': 'water', 'p': ring(g, .3)} for g in ponds]
    keep = unary_union([shut, path.buffer(.3)] + [g.buffer(.3) for g in squares] + [Point(a[:2]).buffer(1.2) for a in art] + [Point(q[:2]).buffer(q[2] + 1) for q in rides] + [g.buffer(-1.5) for g in lawns] + ([Point(S['garden'][:2]).buffer(S['garden'][2] + 1)] if 'garden' in S else []) + ([Point(out_gate[:2]).buffer(10)] if gate else []))
    trees = []
    def plant(g, step):
        if g.is_empty: return
        x0, z0, x1, z1 = g.bounds
        a = np.array([(x + rnd.uniform(-.4, .4) * step, z + rnd.uniform(-.4, .4) * step) for x in np.arange(x0, x1, step) for z in np.arange(z0, z1, step)]).reshape(-1, 2)
        trees.extend([[r1(x), r1(z)] for x, z in a[shapely.contains_xy(g, a[:, 0], a[:, 1])]])
    wood = unary_union(woods) if woods else Polygon()
    plant(wood.intersection(park).difference(keep), 3.6); plant(park.buffer(-1).difference(keep).difference(wood), 8)

    x0, z0, x1, z1 = near.bounds
    out = {'source': '© OpenStreetMap contributors (ODbL)', 'box': [r1(v) for v in (x0, z0, x1, z1)], 'ground': [ring(park, .5)], 'open': runs_of(unary_union([park, path])),
           'areas': areas, 'houses': [{'h': h, 'p': ring(g, .15)} for g, h in houses], 'halls': halls, 'paths': {k: [flat(q) for q in v] for k, v in paths.items()}, 'widths': WIDTH,
           'pitches': pitches, 'fountains': fountains, 'art': art, 'rides': rides, 'gate': out_gate, 'doors': doors, 'free': free, **{k: S[k] for k in ('garden', 'tree') if k in S}, 'trees': [v for t in trees for v in t]}
    os.makedirs(ROOT + 'quarter/places', exist_ok=True); s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(f'{ROOT}quarter/places/{id}.json', 'w').write(s)
    print(f"{id}: {len(s) / 1024:.0f} KB, {park.area:.0f} m2, {len(houses)} houses, {len(halls)} halls, {len(pitches)} pitches, {len(ponds)} ponds, {len(art)} sculptures, {len(rides)} rides, {len(trees)} trees, {len(squares)} squares, {sum(q.length for v in paths.values() for q in v):.0f} m of paths; free {free}, gate {out_gate}, doors {doors}")


if __name__ == '__main__':
    for id in sys.argv[2:]: build(sys.argv[1], id)
