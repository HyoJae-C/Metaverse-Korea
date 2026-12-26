"""Gocheok Sky Dome at the all-1/4 size (?scale=quarter,
src/game/quarter-places-west.js): the real outline and height of the dome, the
square round it, and Gyeongin-ro that takes you there from the Anyangcheon.

  python3 tools/seoul-city/build_gocheok.py <work dir>

<work dir>/gocheok-osm.json: extract_place.py, box 126.860 37.490 126.874 37.504.
Writes public/regions/another-seoul/quarter/places/gocheok.json. Only the
outside: made up are the stairs' look, the lamps and the trees.
"""
import json, math, sys

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from build_quarter import ROOT, parts
from build_west import G, WALK, open_up, r1, r2, ring, road, street, without_secrets

ID = 'gocheok'
DOME, SKIN, SQUARE = 258637347, 842076947, 842076953  # the walls, the white roof, the raised square by the river
HEIGHT = 62 / 4  # m (from the street, as OpenStreetMap has it; 67.59 m is from the field, dug in below)


def main(work):
    osm = without_secrets(json.load(open(f'{work}/{ID}-osm.json'))); by = {e[1]: e for e in osm if e[0] != 'n'}
    poly = lambda i: Polygon([G(q) for q in by[i][3]]).buffer(0)
    dome, skin, square = poly(DOME), poly(SKIN), poly(SQUARE)
    roads = [road('Gyeongin-ro', '경인로', 'primary', 8.4, street(osm, [(-4114, 1257), (-4190, 1291)], ['경인로']))]
    beds = unary_union([LineString(r['p']).buffer(r['w'] / 2) for r in roads])
    main_road = unary_union([LineString([G(q) for q in e[3]]).buffer(1.6) for e in osm if e[2].get('name') == '안양천로' and len(e[3]) > 1]).intersection(box(*dome.buffer(40).bounds))
    # the ground: the dome, its square and what lies between, clear of the neighbours' plots and the streets
    others = unary_union([poly(e[1]).buffer(.6) for e in osm if e[0] == 'w' and len(e[3]) > 3 and e[3][0] == e[3][-1] and e[1] not in (DOME, SKIN, SQUARE) and (e[2].get('building') or e[2].get('amenity') in ('school', 'university'))])
    ground = unary_union([dome.buffer(9), square, unary_union([dome, square]).convex_hull]).difference(others).difference(beds).difference(main_road)
    ground = max(parts(ground.buffer(-.4).buffer(.4)), key=lambda g: g.area)
    paths = {'foot': [], 'bike': [], 'drive': []}
    for e in osm:
        if e[0] == 'w' and e[2].get('highway') in ('footway', 'steps') and len(e[3]) > 1 and not e[2].get('tunnel'):
            for q in parts(LineString([G(p) for p in e[3]]).intersection(ground.difference(dome.buffer(1)))):
                if q.geom_type == 'LineString' and q.length > 2: paths['foot'].append([r1(v) for c in q.coords for v in c])
    c = dome.centroid; ring_way = dome.buffer(3.2).exterior
    out = {'id': ID, 'source': '© OpenStreetMap contributors (ODbL)', 'approx': {'dome': "The curve between the real outline and the real top, the panels' lines and the glass", 'square': 'Lamps, trees and benches; the raised square by the river lies flat'},
           'box': [r1(v) for v in ground.union(dome).buffer(2).bounds], 'ground': [ring(ground.union(dome), .2)], 'areas': [{'k': 'plaza', 'p': ring(g, .15), 'n': ID} for g in parts(ground)], 'houses': [], 'paths': paths,
           'widths': {'foot': .8, 'bike': 1.1, 'drive': 1.7}, 'pitches': [], 'fountains': [], 'art': [], 'trees': [], 'roads': roads,
           'dome': ring(dome, .1), 'skin': ring(skin, .1), 'h': r2(HEIGHT)}
    lamps = []; n = int(ring_way.length // 9)
    for k in range(n):
        p = ring_way.interpolate(k * ring_way.length / n); a = math.atan2(p.y - c.y, p.x - c.x)
        for far, to in ((1.4, 'tree'), (0, 'lamp')):
            q = Point(p.x + math.cos(a) * far * 2, p.y + math.sin(a) * far * 2)
            if not ground.buffer(-.8).contains(q) or (to == 'tree') == bool(k % 2): continue
            if to == 'tree': out['trees'] += [r1(q.x), r1(q.y)]
            else: lamps.append([r2(q.x), r2(q.y)])
    solid = [ring(dome, .1)]
    walk = unary_union([beds.buffer(WALK), ground, dome])
    out.update(lamps=lamps, solid=solid, open=open_up(walk))
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(f'{ROOT}quarter/places/{ID}.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; ground {ground.area:.0f} m2, dome {dome.area:.0f} m2 {[round(v) for v in dome.bounds]}, road {[LineString(r['p']).length for r in roads]}, {len(lamps)} lamps, {len(out['trees']) // 2} trees, {len(out['open'])} rows")


if __name__ == '__main__':
    main(sys.argv[1])
