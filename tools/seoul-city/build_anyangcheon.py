"""The Anyangcheon riverside park as it really lies, from Mokdong's edge down
to Gocheok Bridge, for the all-1/4 size (?scale=quarter,
src/game/quarter-places-west.js), and Anyangcheon-ro beside it.

  python3 tools/seoul-city/build_anyangcheon.py <work dir>

<work dir>/anyangcheon-osm.json: extract_place.py, box 126.862 37.485 126.905 37.525.
Writes public/regions/another-seoul/quarter/places/anyangcheon.json. The banks'
ground, paths, pitches and buildings: build_park.py. Added here: the two low
footbridges you cross by, the three road bridges overhead (you walk under
them; made up: how high, their piers), the park golf course's flags.
The banks lie flat: the real ones step down some 5 m to the river.
"""
import json, os, sys
import shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
import build_park
from build_quarter import OLAT, OLON, M_LAT, M_LON, ROOT, load, parts
from build_west import G, WALK, decks_of, open_up, paths_of, r1, r2, ring, road, rows, street, without_secrets

ID = 'anyangcheon'
PARK, INLINE = 748894928, 313527498
NORTH, SOUTH = 640, 1346  # m: Mokdong's district ends; the park's end by the railway
SKATE, GOLF, PUTT = 591840225, 922330293, 924827162
OVER = {1432508675: 'Sinjeong Bridge', 1432557559: 'Ogeum Bridge', 1432557561: 'Gocheok Bridge'}
LOW = [363541195, 566310660]  # the footbridges
build_park.SPEC[ID] = {'box': '126.862 37.485 126.905 37.525', 'park': PARK, 'name': {'ko': '안양천 체육공원', 'en': 'Anyangcheon Sports Park'}, 'halls': {}, 'own': [INLINE], 'plaza': [], 'stores': {}, 'free': {}}
back = lambda x, z: [x * 4 / M_LON + OLON, OLAT - z * 4 / M_LAT]


def main(work):
    osm = without_secrets(json.load(open(f'{work}/{ID}-osm.json'))); by = {e[1]: e for e in osm if e[0] != 'n'}
    poly = lambda i: Polygon([G(q) for q in by[i][3]]).buffer(0)
    whole = max(parts(poly(PARK).intersection(box(-5000, NORTH, -3000, SOUTH))), key=lambda g: g.area)
    by[PARK][3] = [back(x, z) for x, z in whole.exterior.coords]
    # (the elevated roads and their sidewalks pass overhead)
    osm = [e for e in osm if e[2].get('tourism') != 'artwork' and not (e[2].get('highway') and e[2].get('bridge') and e[1] not in LOW and any(poly(i).buffer(3).intersects(LineString([G(q) for q in e[3]]).centroid) for i in OVER))]
    os.makedirs(f'{work}/clean', exist_ok=True); json.dump(osm, open(f'{work}/clean/{ID}-osm.json', 'w'), ensure_ascii=False)
    build_park.build(f'{work}/clean', ID)
    f = f'{ROOT}quarter/places/{ID}.json'; out = json.load(open(f))

    river = unary_union([Polygon(a['p']).buffer(0) for a in load('base.json')['areas'] if a['k'] == 'water']).intersection(whole.buffer(60))
    banks = [g for g in parts(whole.difference(river)) if g.geom_type == 'Polygon' and g.area > 30]; land = unary_union(banks)
    out['areas'] = [{'k': 'park', 'p': ring(g, .25), 'n': ID} for g in banks] + [a for a in out['areas'] if a['k'] not in ('park', 'water')]
    out['ground'] = [ring(g, .4) for g in banks]
    out['pitches'] = [q for q in out['pitches'] if Polygon(q['p']).centroid.within(whole) and (q['t'] == 'play' or Polygon(q['p']).centroid.distance(poly(INLINE).centroid) > 12)]
    for q in out['pitches']:
        if SKATE in by and Polygon(q['p']).centroid.distance(poly(SKATE).centroid) < 1: q['t'] = 'skate'

    low = [LineString([G(q) for q in by[i][3]]).intersection(river.buffer(.6)) for i in LOW]
    low = [max(parts(l), key=lambda q: q.length) for l in low]
    bridges = []
    for i, name in OVER.items():
        a = list(poly(i).minimum_rotated_rectangle.exterior.coords); (p, q), (r, s) = sorted(zip(a, a[1:]), key=lambda e: Point(e[0]).distance(Point(e[1])))[:2]
        m = lambda u, v: ((u[0] + v[0]) / 2, (u[1] + v[1]) / 2); A, B = m(p, q), m(r, s); w = Point(p).distance(Point(q)); L = Point(A).distance(Point(B)); ux, uz = (B[0] - A[0]) / L, (B[1] - A[1]) / L
        piers = [r1(s) for s in range(10, int(L) - 8, 9) if not unary_union(paths_of(out)).buffer(1.2).intersects(LineString([(A[0] + ux * s - uz * w / 2, A[1] + uz * s + ux * w / 2), (A[0] + ux * s + uz * w / 2, A[1] + uz * s - ux * w / 2)]))]
        bridges.append({'n': name, 'a': [r2(v) for v in A], 'b': [r2(v) for v in B], 'w': r2(w), 'len': r2(L), 'piers': piers})
    at = lambda b, s, t: (b['a'][0] + (b['b'][0] - b['a'][0]) * s / b['len'] - (b['b'][1] - b['a'][1]) / b['len'] * t, b['a'][1] + (b['b'][1] - b['a'][1]) * s / b['len'] + (b['b'][0] - b['a'][0]) / b['len'] * t)
    slab = lambda b, s0, s1, w: Polygon([at(b, s0, -w), at(b, s1, -w), at(b, s1, w), at(b, s0, w)])
    roads = [road('Anyangcheon-ro', '안양천로', 'primary', 8.4, street(osm, [(-3914.4, 636.7), (-4118, 1254)], ['안양천로']))]
    beds = unary_union([LineString(r['p']).buffer(r['w'] / 2) for r in roads])
    # the ends of the overhead bridges, too low to walk under, and their piers
    solid = [slab(b, s0, s1, b['w'] / 2) for b in bridges for s0, s1 in ((0, 4), (b['len'] - 4, b['len']))] + [slab(b, s - .3, s + .3, b['w'] / 2 * k + .2) for b in bridges for s in b['piers'] for k in (.8,)]
    solid = [q for g in solid for q in parts(g.difference(beds.buffer(.3)).difference(river)) if q.geom_type == 'Polygon' and q.area > .1]
    walk = unary_union([beds.buffer(WALK), land, *[l.buffer(1.4) for l in low], *[l.buffer(1) for l in paths_of(out)]])
    out['houses'] = [h for h in out['houses'] if not beds.intersects(Polygon(h['p']))]

    inline, golf = poly(INLINE), poly(GOLF)
    no = unary_union([inline.buffer(.8), poly(PUTT), beds.buffer(.4), river.buffer(1), *solid] + [slab(b, 0, b['len'], b['w'] / 2 + 1) for b in bridges]); shapely.prepare(no)
    # 18 holes down the course, on alternating sides of its middle (made up)
    x0, z0, x1, z1 = golf.bounds; holes = []
    for k in range(18):
        z = z0 + (k + .7) * (z1 - z0) / 18.4; cut = golf.intersection(LineString([(x0 - 1, z), (x1 + 1, z)]))
        if cut.is_empty: continue
        p = cut.interpolate(.3 if k % 2 else .7, normalized=True); holes.append([r2(p.x), r2(p.y)])
    no = unary_union([no, *[Point(h).buffer(1.6) for h in holes]]); shapely.prepare(no)
    t = out['trees']; out['trees'] = [v for x, z in zip(t[::2], t[1::2]) if not no.contains(Point(x, z)) for v in (x, z)]
    benches = rows(out, no, land)
    out['approx'] = {'banks': 'The banks are flat; the real ones step down to the river', 'bridges': 'How high the road bridges are, and their piers; their outlines are real', 'golf': 'Where the 18 holes are on the real course',
                     'trees': 'Which trees and benches stand where', 'river': "The river is the base map's"}
    out.update(id=ID, open=open_up(walk), roads=roads, decks=[d for l in low for d in decks_of(l, 1.3)], low=[[[r2(x), r2(z)] for x, z in l.coords] for l in low], solid=[ring(g, .02) for g in solid],
               bridges=bridges, golf=ring(golf, .2), holes=holes, inline=ring(inline, .2), benches=benches, art=[])
    x0, z0, x1, z1 = land.buffer(3).bounds; out['box'] = [r1(x0), r1(z0), r1(x1), r1(z1)]
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(f, 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; banks {[round(g.area) for g in banks]}, road {LineString(roads[0]['p']).length:.0f} m, {[(b['n'], b['len'], b['w'], len(b['piers'])) for b in bridges]}, crossings {[round(l.length) for l in low]}, {len(out['decks'])} decks, {len(holes)} holes, {len(benches)} benches, {len(out['trees']) // 2} trees, {len(out['open'])} rows opened, pitches {[q['t'] for q in out['pitches']]}")


if __name__ == '__main__':
    main(sys.argv[1])
