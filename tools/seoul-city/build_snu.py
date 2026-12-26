"""The square before Seoul National University's main gate at the all-1/4 size
(?scale=quarter, src/game/quarter-places-west.js), and Gwanak-ro that takes you
there from Bongcheon.

  python3 tools/seoul-city/build_snu.py <work dir>

<work dir>/snu-osm.json: extract_place.py, box 126.94 37.455 126.97 37.49.
Writes public/regions/another-seoul/quarter/places/snu.json. The gate stands on
its real spot, as wide and deep as it is; its height and strokes are made up
from its well-known shape until there is a photo to go by.
"""
import json, sys
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from build_quarter import ROOT, parts
from build_west import G, WALK, open_up, r1, r2, ring, road, rows, street, without_secrets

ID = 'snu'
GATE, SQUARE, PARK = 419542255, 1154919683, 542202534


def main(work):
    osm = without_secrets(json.load(open(f'{work}/{ID}-osm.json'))); by = {e[1]: e for e in osm if e[0] != 'n'}
    poly = lambda i: Polygon([G(q) for q in by[i][3]]).buffer(0)
    gate, square, park = poly(GATE), poly(SQUARE), poly(PARK)
    roads = [road('Gwanak-ro', '관악로', 'primary', 8.4, street(osm, [(-2190, 1630.8), (-2369, 2159)], ['관악로']))]
    beds = unary_union([LineString(r['p']).buffer(r['w'] / 2) for r in roads])
    others = unary_union([poly(e[1]).buffer(.5) for e in osm if e[0] == 'w' and e[2].get('building') and len(e[3]) > 3 and e[3][0] == e[3][-1]])
    end = roads[0]['p'][-1]
    paving = max(parts(unary_union([square, gate.buffer(4.5), unary_union([square, Point(end).buffer(3)]).convex_hull]).difference(park).difference(others).difference(beds).buffer(-.2).buffer(.2)), key=lambda g: g.area)
    lawn = max(parts(park.difference(others)), key=lambda g: g.area); ground = paving.union(lawn).buffer(.05)
    paths = {'foot': [], 'bike': [], 'drive': []}
    for e in osm:
        if e[0] == 'w' and e[2].get('highway') in ('footway', 'path') and len(e[3]) > 1:
            for q in parts(LineString([G(p) for p in e[3]]).intersection(lawn)):
                if q.geom_type == 'LineString' and q.length > 2: paths['foot'].append([r1(v) for c in q.coords for v in c])
    x0, z0, x1, z1 = gate.bounds; x, z, w = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0
    out = {'id': ID, 'source': '© OpenStreetMap contributors (ODbL)', 'approx': {'gate': "The gate's height and the lines of its strokes; its spot, width and depth are real", 'trees': 'Which trees and benches stand where'},
           'box': [r1(v) for v in ground.buffer(3).bounds], 'ground': [ring(g, .15) for g in parts(ground)],
           'areas': [{'k': 'park', 'p': ring(lawn, .1)}, {'k': 'plaza', 'p': ring(paving, .1), 'n': ID}], 'houses': [], 'paths': paths, 'widths': {'foot': .8, 'bike': 1.1, 'drive': 1.7},
           'pitches': [], 'fountains': [], 'art': [], 'trees': [], 'roads': roads, 'gate': {'x': r2(x), 'z': r2(z), 'w': r2(w), 'd': r2(.55), 'h': 4.4}}
    # its feet: you walk through between them
    solid = [box(x + u * w - .14, z - .28, x + u * w + .14, z + .28) for u in (.48, -.1, -.24)]
    keep = unary_union([beds.buffer(.5), gate.buffer(4), others, paving])
    for i, gx in enumerate(range(int(lawn.bounds[0]), int(lawn.bounds[2]), 4)):
        for gz in range(int(lawn.bounds[1]) + i % 2 * 2, int(lawn.bounds[3]), 4):
            q = Point(gx + (gz * 7 % 5) * .4, gz + (gx * 3 % 5) * .4)
            if lawn.buffer(-.8).contains(q) and not keep.contains(q) and not any(LineString(list(zip(l[::2], l[1::2]))).distance(q) < 1 for l in paths['foot']): out['trees'] += [r1(q.x), r1(q.y)]
    benches = rows(out, keep, lawn)
    out.update(benches=benches, solid=[ring(g, 0) for g in solid], open=open_up(unary_union([beds.buffer(WALK), ground])))
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(f'{ROOT}quarter/places/{ID}.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; square {paving.area:.0f} m2, park {lawn.area:.0f} m2, gate {out['gate']}, road {LineString(roads[0]['p']).length:.0f} m, {len(out['trees']) // 2} trees, {len(benches)} benches, {len(out['open'])} rows")


if __name__ == '__main__':
    main(sys.argv[1])
