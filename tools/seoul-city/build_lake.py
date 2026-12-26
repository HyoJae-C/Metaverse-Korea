"""Seokchon Lake's real shore at 1/4 and Modu Land's island at 57% on it, for
the all-1/4 size (?scale=quarter): public/regions/another-seoul/quarter/lake.json (lake-25.json with --people25),
put into the map by src/game/quarter-lake.js.

    python3 tools/seoul-city/build_lake.py <data dir>      # a.json: extract.py

The shore is OpenStreetMap's (c OpenStreetMap contributors, ODbL). The island is
the game's own (Yozi 2026-12-26: as small as the people on it, 57%), on the real
one's place; the walk, rails, lamps, benches and cherry trees are laid out along
the shore, not surveyed.
"""
import json, math, os, sys
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union, split

R = os.path.join(os.path.dirname(__file__), '../../public/regions/another-seoul/')
P25 = '--people25' in sys.argv  # for ?people=25 (people at 25% of real, to compare): quarter/lake-25.json
K = round(.25 / .7, 4) if P25 else 0.57  # src/core/world-scale.js PEOPLE_Q
LANDING_Z = 984   # where the bridge from the north shore meets the island (x stays)
BRIDGE_W = round(10 * K, 2)  # today's 10 m at K
MID = (1035, 960) # the landmark's own middle
r1 = lambda v: round(v + 0.0, 1)
pts = lambda ring: [[r1(x), r1(z)] for x, z in ring]
open_ = lambda ring: pts(list(ring.coords)[:-1])
rel = lambda ps: [[r1(x - MID[0]), r1(z - MID[1])] for x, z in ps]
parts = lambda g: list(getattr(g, 'geoms', [g]))

def main(work):
    songpa = json.load(open(R + 'districts/songpa.json'))
    region = json.load(open(R + 'region.json'))
    ox, oz = next(d['offset'] for d in region['districts'] if d['id'] == 'songpa')
    store = next(s for s in json.load(open(R + 'stores.json'))['stores'] if s['id'] == 'another-land-island')
    o = store['open']; c, s = math.cos(o['ry']), math.sin(o['ry'])
    now = lambda p: (o['at'][0] + p[0] * c + p[1] * s, o['at'][1] - p[0] * s + p[1] * c)
    land = now(o['bridge']); to = (r1(land[0]), LANDING_Z)
    at = lambda p: (to[0] + (p[0] - land[0]) * K, to[1] + (p[1] - land[1]) * K)
    old = [now(p) for p in o['lawn']]; island = Polygon([at(p) for p in old])

    waters = [Polygon(a[1]).buffer(0) for a in json.load(open(work + '/a.json')) if a[0] == 'water' and len(a[1]) > 3]
    lake = Polygon(max((w for w in waters if w.intersects(box(960, 960, 1000, 1010))), key=lambda w: w.area).exterior).simplify(.2)
    assert lake.contains(island.buffer(3)), 'the island does not fit the lake'
    parks = [Polygon(a[1]).buffer(0) for a in json.load(open(work + '/a.json')) if a[0] == 'park' and len(a[1]) > 3]
    park = max((p for p in parks if p.intersects(lake)), key=lambda p: p.intersection(lake).area)

    road = lambda en: next(q for q in songpa['roads'] if (q.get('n') or {}).get('en') == en)
    line = lambda q: LineString([(x + ox, z + oz) for x, z in q['p']])
    big = road('Songpa-daero'); axis = line(big); over = axis.buffer(big['w'] / 2 + .6, cap_style=2)
    north = (land[0], road('Modu Land Bridge')['p'][0][1] + oz); bridge = LineString([north, to])
    deck = LineString([north, (to[0], to[1] + 1.5)]).buffer(BRIDGE_W / 2, cap_style=2)  # (well onto the island: no sliver of water at its edge)

    def crossing(l, bed, w, room):  # the deck over the water, along the road
        along = [l.project(Point(p)) for g in parts(lake.intersection(bed)) for p in g.exterior.coords]
        a, b = max(0, min(along) - room), min(l.length, max(along) + room)
        a, b = l.interpolate(a), l.interpolate(b)
        return {'a': rel([(a.x, a.y)])[0], 'b': rel([(b.x, b.y)])[0], 'w': w}
    bridges = [crossing(bridge, deck, BRIDGE_W, .6), crossing(axis, over, big['w'], .5)]

    streets = unary_union([line(q).buffer(q['w'] / 2 + .3) for q in songpa['roads'] if q['k'] != 'walk'] + [deck.buffer(.3)])
    solid = unary_union([Polygon([(x + ox, z + oz) for x, z in b['p']]).buffer(.6) for b in songpa['buildings']])
    ring = lambda d: lake.buffer(d).exterior.simplify(.25)
    walk = ring(2)
    assert not walk.intersects(solid), 'the walk runs into a building'
    free = lambda p, r: not Point(p).buffer(r).intersects(streets) and not Point(p).buffer(r).intersects(solid)
    rails = [pts(g.coords) for g in parts(lake.buffer(.35).exterior.simplify(.15).difference(streets)) if g.length > 1.5]
    def along(d, step, room, start=0):
        q = lake.buffer(d).exterior; n = int(q.length // step)
        for i in range(n):
            p = q.interpolate((i + start) * q.length / n)
            if free((p.x, p.y), room): yield p.x, p.y
    lamps = list(along(3.6, 11, .6)); benches = []
    for x, z in along(3.5, 11, .7, .5):
        w = lake.exterior.interpolate(lake.exterior.project(Point(x, z)))
        benches.append((x, z, round(math.atan2(w.x - x, w.y - z), 2)))
    trees = [pts(g.coords) for g in parts(ring(5.2).difference(streets.buffer(1.2).union(solid.buffer(.8)))) if g.length > 6]

    # You can't walk on the water: the lake but for the island and the two decks.
    wet = [g for g in parts(lake.buffer(.3).difference(unary_union([island, deck, over]))) if g.area > .5]
    # The park round it, cut so that no piece has a hole.
    green = parts(park.union(lake.buffer(7)).buffer(.01).difference(lake))
    for cut in (axis, LineString([(900, 1000), (island.centroid.x, 1000)]), LineString([(1085, 921), (1200, 880)])):
        green = [q for g in green for q in parts(split(g, cut))]
    green = [g for g in green if g.area > 3]
    assert not any(g.interiors for g in green + wet), 'a piece has a hole'
    water = [g for g in parts(lake.difference(axis.buffer(.05))) if g.area > 1]

    south = lake.buffer(5).exterior; p = south.interpolate(south.project(Point(958, 1071)))
    path = road('Path to Olympic Park')['p'][0]; q = walk.interpolate(walk.project(Point(path[0] + ox, path[1] + oz)))
    mid = lambda g: pts([g.representative_point().coords[0]])[0]
    west, east = sorted(water, key=lambda g: g.centroid.x)[0], max(water, key=lambda g: g.centroid.x)
    out = {
        'k': K, 'from': [round(v, 3) for v in land], 'to': list(to), 'was': pts(old), 'bridgeW': BRIDGE_W,
        'spots': [[[958, 1071], pts([(p.x, p.y)])[0]]],  # the stamp stand on the south shore
        'walk': {'w': 1.3 if P25 else 1.8, 'p': pts(walk.coords)}, 'olympic': pts([(q.x, q.y)])[0],
        'pois': {'Modu Land': mid(island), 'Seokchon Lake (West)': mid(west.difference(island.buffer(4))), 'Seokchon Lake (East)': mid(east)},
        'parks': [open_(g.exterior) for g in green] + [open_(island.exterior)],
        'water': [open_(g.exterior) for g in water], 'blockers': [open_(g.exterior) for g in wet],
        'blossoms': trees,
        'shore': {'type': 'lakeshore', 'x': MID[0], 'z': MID[1], 'name': 'Seokchon Lake', 'k': K, 'depth': .6,
                  'lakes': [{'shore': rel(open_(lake.exterior)), 'islands': [rel(open_(island.exterior))]}], 'bridges': bridges,
                  'rails': [rel(q) for q in rails], 'lamps': rel(lamps), 'benches': [[*rel([b[:2]])[0], b[2]] for b in benches]},
    }
    json.dump(out, open(R + f"quarter/lake{'-25' if P25 else ''}.json", 'w'), separators=(',', ':'))
    print('lake', round(lake.area), 'm2, island', round(island.area), 'm2; walk', round(walk.length), 'm;', len(lamps), 'lamps,', len(benches), 'benches;', len(green), 'park pieces;', len(wet), 'blockers;', os.path.getsize(R + 'quarter/lake.json'), 'bytes')

if __name__ == '__main__':
    main(sys.argv[1])
