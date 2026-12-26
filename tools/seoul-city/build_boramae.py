"""Boramae Park as it really lies, for the all-1/4 size (?scale=quarter,
src/game/quarter-places-west.js), and the two streets that take you there from
Singil: Yeouidaebang-ro, and Boramae-ro to its east gate.

  python3 tools/seoul-city/build_boramae.py <work dir>

<work dir>/boramae-osm.json: extract_place.py, box 126.90 37.485 126.935 37.52.
Writes public/regions/another-seoul/quarter/places/boramae.json. The park's
ground, woods, water, paths, courts and buildings: build_park.py. Added here:
the running track round the lawn, the reeds, the rose garden's spokes, the
eight old planes of the Air Park (real spots; the way each looks is made up).
Left out until there are photos: its memorials.
"""
import json, math, os, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
import build_park
from build_quarter import ROOT, parts
from build_west import G, WALK, open_up, r1, r2, ring, street, without_secrets

ID = 'boramae'
POND, LAWN, TRACK, REEDS, ROSES, SKATE, FLOOR = 615438263, 286555228, 173925503, 615438264, 616202673, 1302212629, 282907453
build_park.SPEC[ID] = {'box': '126.90 37.485 126.935 37.52', 'park': 286555214, 'name': {'ko': '보라매공원', 'en': 'Boramae Park'}, 'halls': {}, 'own': [TRACK, LAWN, REEDS, ROSES], 'plaza': [], 'stores': {}, 'free': {}}
PLANES = {'UH-1B': ['heli', 3.2], 'F-5B Fighter': ['jet', 3.6], 'F-86F Fighter': ['jet', 2.9], 'F-4D Fighter': ['jet', 4.8], 'O-2A': ['prop', 2.3], 'T-37C': ['prop', 2.2], 'T-33A': ['jet', 2.9], 'C-123K': ['cargo', 5.8]}  # kind, and its length at 1/4 (m, from the types' known lengths)


def main(work):
    osm = without_secrets(json.load(open(f'{work}/{ID}-osm.json')))
    # no memorial made up; the skate park is one of the game's kinds
    osm = [e for e in osm if not (e[2].get('tourism') == 'artwork' or e[2].get('historic') == 'memorial')]
    os.makedirs(f'{work}/clean', exist_ok=True); json.dump(osm, open(f'{work}/clean/{ID}-osm.json', 'w'), ensure_ascii=False)
    by = {e[1]: e for e in osm if e[0] != 'n'}; poly = lambda i: Polygon([G(q) for q in by[i][3]]).buffer(0)
    build_park.build(f'{work}/clean', ID)
    f = f'{ROOT}quarter/places/{ID}.json'; out = json.load(open(f))

    lawn, track, roses, floor = poly(LAWN), poly(TRACK).union(poly(LAWN)), poly(ROSES), poly(FLOOR); skate = poly(SKATE)
    for q in out['pitches']:
        if Polygon(q['p']).centroid.distance(skate.centroid) < .5: q['t'] = 'skate'
    planes = []; pads = [Polygon([G(q) for q in e[3]]) for e in osm if e[2].get('highway') == 'pedestrian' and e[2].get('area') == 'yes' and len(e[3]) > 3]
    for e in osm:
        if e[2].get('historic') != 'aircraft': continue
        k, l = PLANES[e[2]['name']]; x, z = G(e[3][0]); pad = min(pads, key=lambda g: g.distance(Point(x, z)) + g.area / 1e3)
        a = list(pad.minimum_rotated_rectangle.exterior.coords); (ax, az), (bx, bz) = max(zip(a, a[1:]), key=lambda q: Point(q[0]).distance(Point(q[1]))); c = pad.centroid
        n = Point(ax, az).distance(Point(bx, bz)); ux, uz = (bx - ax) / n, (bz - az) / n
        planes.append({'n': e[2]['name'], 'k': k, 'l': l, 'x': r2(c.x), 'z': r2(c.y), 'u': [r2(ux), r2(uz)], 'pad': ring(pad)})
    solid = [ring(LineString([(q['x'] - q['u'][0] * q['l'] * .42, q['z'] - q['u'][1] * q['l'] * .42), (q['x'] + q['u'][0] * q['l'] * .42, q['z'] + q['u'][1] * q['l'] * .42)]).buffer(q['l'] * .07 + .1, cap_style=2)) for q in planes]

    # the streets there: from where the game's Yeouidaebang-ro ends to the west gate, and round by Boramae-ro to the east one
    names = [('Yeouidaebang-ro', '여의대방로', 'primary', 8.4, street(osm, [(-2899, 969.6), (-2984, 1243)], ['여의대방로'])),
             ('Yeouidaebang-ro 20-gil', '여의대방로20길', 'residential', 3.4, street(osm, [(-2984, 1243), (-3047, 1324), (-3024, 1400)], ['여의대방로20길'])),
             ('Sangdo-ro', '상도로', 'primary', 8.4, street(osm, [(-2984, 1243), (-2813, 1248)], ['상도로'])),
             ('Boramae-ro', '보라매로', 'secondary', 6, street(osm, [(-2813, 1248), (-2844, 1450)], ['보라매로']))]
    roads = [{'k': k, 'w': w, 'p': [[r2(x), r2(z)] for x, z in l.coords], 'n': {'ko': ko, 'en': en}} for en, ko, k, w, l in names]
    beds = unary_union([LineString(r['p']).buffer(r['w'] / 2) for r in roads]); park = unary_union([Polygon(p) for p in out['ground']])
    walk = unary_union([beds.buffer(WALK), park, *[LineString(list(zip(l[::2], l[1::2]))).buffer(1) for v in out['paths'].values() for l in v]])
    out['houses'] = [h for h in out['houses'] if not beds.intersects(Polygon(h['p']))]

    no = unary_union([track.buffer(1), roses.buffer(1), floor.buffer(1), poly(REEDS), beds.buffer(.4)] + [Polygon(q['pad']).buffer(1.2) for q in planes] + [Polygon(p) for p in solid])
    t = out['trees']; out['trees'] = [v for x, z in zip(t[::2], t[1::2]) if not no.contains(Point(x, z)) for v in (x, z)]
    out['fountains'].append([r1(floor.centroid.x), r1(floor.centroid.y), 2])
    c = roses.centroid; ends = [q for v in out['paths'].values() for l in v for q in (l[:2], l[-2:]) if 1 < math.dist(q, (c.x, c.y)) < 4]
    spokes = sorted({round(math.atan2(z - c.y, x - c.x) / math.pi * 4) % 8 for x, z in ends})
    # (the pond is in the game's base map, under the park's lawn: build_park.py leaves it out)
    out['areas'].append({'k': 'water', 'p': ring(poly(POND).difference(unary_union([Polygon(h['p']) for h in out['houses']])), .2)})
    # a row of trees along the paths, and benches between them looking at the path (both made up)
    lines = [LineString(list(zip(l[::2], l[1::2]))) for v in out['paths'].values() for l in v]; beds2 = unary_union([l.buffer(.75) for l in lines])
    stop = unary_union([no, beds2] + [Polygon(h['p']).buffer(.8) for h in out['houses']] + [Polygon(q['p']).buffer(.6) for q in out['pitches']] + [Polygon(a['p']).buffer(.6) for a in out['areas'] if a['k'] in ('water', 'plaza')])
    benches = []; stood = [Point(x, z) for x, z in zip(out['trees'][::2], out['trees'][1::2])]; i = 0
    for l in lines:
        for s in [2 + 5.5 * k for k in range(int((l.length - 2) // 5.5) + 1)]:
            p, q = l.interpolate(s), l.interpolate(s + .2); d = p.distance(q) or 1; nx, nz = -(q.y - p.y) / d, (q.x - p.x) / d
            for side in (1, -1):
                i += 1; bench = i % 9 == 0; o = 1.05 if bench else 1.7; at = Point(p.x + nx * side * o, p.y + nz * side * o)
                if not park.buffer(-1).contains(at) or stop.contains(at) or any(at.distance(t) < 2.6 for t in stood[-60:]): continue
                if bench: benches.append([r2(at.x), r2(at.y), r2(math.atan2(-nx * side, -nz * side))])
                else: stood.append(at); out['trees'] += [r1(at.x), r1(at.y)]
    disc = lambda g: [r2(g.centroid.x), r2(g.centroid.y), r2((g.area / 3.1416) ** .5)]
    out['approx'] = {'planes': 'How each old plane looks and which way it points; its spot, pad and length are real', 'trees': 'Which trees and benches stand where', 'heights': 'Heights with no floors on record; the hills are flat',
                     'memorials': 'Two memorials are left out until there are photos', 'track': "The track's lanes and colour"}
    out.update(id=ID, open=open_up(walk), roads=roads, solid=solid, planes=planes, benches=benches, track=ring(track, .15), lawn=ring(lawn, .15), reeds=ring(poly(REEDS)), roses=disc(roses) + [spokes], floor=disc(floor))
    x0, z0, x1, z1 = out['box']; s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(f, 'w').write(s)
    print(f"spokes {spokes}; {len(s) / 1024:.0f} KB; streets {[(r['n']['en'], round(LineString(r['p']).length)) for r in roads]}; {len(planes)} planes, {len(benches)} benches, {len(out['trees']) // 2} trees, {len(out['open'])} rows opened; art {out['art']}, fountains {out['fountains']}")


if __name__ == '__main__':
    main(sys.argv[1])
