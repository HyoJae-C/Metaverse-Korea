"""Eungbongsan (응봉산) as it really lies, for the all-1/4 size (?scale=quarter,
src/game/quarter-places-east.js): the hill over the Jungnangcheon's mouth with
its road, paths, stairs, woods and bare rock, from OpenStreetMap; its slopes from
AWS Terrain Tiles (SRTM), its top at the 95 m on record.

  python3 tools/seoul-city/build_eungbong.py <work dir>    (before build_fill.py)

<work dir>/eungbong-osm.json: extract_place.py ... 127.018 37.540 127.042 37.560
<work dir>/dem/<x>_<y>.png: terrarium z14, x 13972-13973, y 6345-6346
<work dir>/overture.parquet: overture.py
Writes public/regions/another-seoul/quarter/places/eungbong.json, in the game's metres.

Made up: where trees and forsythias stand (they are on its open slopes; each
bush is not on record), and the looks of the pavilion on the top (팔각정) and of the
climbing walls at its foot, which stand on their real outlines.
"""
import json, sys, random
import numpy as np, shapely
import pyarrow.parquet as pq
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from build_quarter import ROOT, OLAT, OLON, M_LAT, M_LON, STOREY, load, parts
from build_fill import ROAD_K
from build_park import WIDTH, G, r1, ring, runs_of
from build_dreamforest import WAY, big, ground_of, hill_of, no_army

PARK, PAVILION, ELE = 14528902, 158187069, 95
CLIMB, WALLS = 158624121, {158623815: 15 / 4, 158623817: 3 / 4}  # the climbing park, its walls' heights (15 and 3 m, from a wiki)
WAYS = {'footway', 'path', 'steps', 'service'}


def main(work):
    osm = json.load(open(f'{work}/eungbong-osm.json')); rnd = random.Random(5); at = ground_of(work, 13972, 6345, 2, 2, 2)
    poly = lambda e: big(Polygon([G(q) for q in e[3]]).buffer(0)); line = lambda e: LineString([G(q) for q in e[3]])
    park = max((poly(e) for e in osm if e[1] == PARK), key=lambda g: g.area)
    street = unary_union([LineString(r['p']).buffer(r['w'] * ROAD_K / 2 + 1) for r in load('base.json')['roads'] if len(r['p']) > 1])
    rails = unary_union([line(e).buffer(1.5) for e in osm if e[2].get('railway') == 'rail' or e[2].get('name') == '경원선' and len(e[3]) > 1])

    t = pq.read_table(f'{work}/overture.parquet', columns=['geometry']); geo = shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
    geo = shapely.transform(geo, lambda a: np.column_stack([(a[:, 0] - OLON) * M_LON / 4, -(a[:, 1] - OLAT) * M_LAT / 4]))
    around = [big(geo[i]) for i in shapely.STRtree(geo).query(park.buffer(20), predicate='intersects')]
    own = [b for b in around if park.buffer(-3).contains(b.centroid)]
    foot = big(park.difference(street).difference(rails).difference(unary_union([b.buffer(.8) for b in around if b not in own])).buffer(-1.5).buffer(1.5))
    climb = poly(next(e for e in osm if e[1] == CLIMB)); foot = big(Polygon(foot.exterior).difference(climb.buffer(.3)).buffer(-.6).buffer(.6)).simplify(.3)  # (its yard is level)
    walls = [(poly(e), WALLS[e[1]]) for e in osm if e[1] in WALLS]

    walks = [(e[2]['highway'], line(e)) for e in osm if e[0] == 'w' and e[2].get('highway') in WAYS and len(e[3]) > 1 and not e[2].get('bridge')]
    walks = [(k, l) for k, l in walks if l.intersects(foot)]; drive = unary_union([l for k, l in walks if k == 'service']).buffer(.2)
    y, hill = hill_of('eungbong', foot, [l for _, l in walks], at, ELE, lambda l: 2.4 if drive.contains(l.interpolate(.5, normalized=True)) else WAY)

    # only houses that say what they are: an unnamed one on a hill stays out
    known = [poly(e) for e in osm if e[2].get('building') and (e[2].get('name') or e[2].get('amenity')) and len(e[3]) > 3]
    office = unary_union([poly(e) for e in osm if e[2].get('name') == '암벽공원관리실'])
    pavilion = poly(next(e for e in osm if e[1] == PAVILION)); houses = []
    for b in own:
        c = b.centroid
        if pavilion.buffer(1).contains(c) or climb.contains(c) and not b.intersects(office) or b.area < 1.5 or not any(k.intersects(b) for k in known): continue
        houses.append({'h': round(STOREY, 2), 'p': ring(b, .15), 'approx': 1, 'y': round(float(y(c.x, c.y)), 2)})
    paths = [q for _, l in walks for q in parts(l.difference(foot).intersection(foot.buffer(6)).difference(street)) if q.geom_type == 'LineString' and q.length > 1]

    ways = unary_union([LineString([(p[0] + hill['x'], p[1] + hill['z']) for p in t['p']]).buffer(t['w'] / 2 + .7) for t in hill['trails']])
    shut = unary_union([ways, pavilion.buffer(2.5)] + [Polygon(h['p']).buffer(1) for h in houses]); shapely.prepare(shut)
    rocks = [poly(e) for e in osm if e[2].get('natural') == 'bare_rock' and len(e[3]) > 3 and poly(e).intersects(foot)]
    wood = unary_union([poly(e) for e in osm if e[2].get('natural') == 'wood' and e[0] == 'w' and len(e[3]) > 3]).intersection(foot)

    def spread(g, step):
        x0, z0, x1, z1 = g.bounds
        a = np.array([(x + rnd.uniform(-.42, .42) * step, z + rnd.uniform(-.42, .42) * step) for x in np.arange(x0, x1, step) for z in np.arange(z0, z1, step)])
        return a[shapely.contains_xy(g, a[:, 0], a[:, 1]) & ~shapely.contains_xy(shut, a[:, 0], a[:, 1])].tolist()
    open_ = foot.buffer(-1).difference(wood)
    trees = spread(wood.buffer(-.5), 4) + spread(open_.difference(unary_union(rocks).buffer(1)), 12)
    bushes = spread(open_, 1.4)

    ground = unary_union([foot, climb]).buffer(.6); no_army(osm, ground)
    x0, z0, x1, z1 = ground.bounds
    out = {'source': '© OpenStreetMap contributors (ODbL); slopes: SRTM (NASA), AWS Terrain Tiles; houses: Overture Maps Foundation (ODbL)',
           'why': 'where trees and forsythias stand and the houses\' heights, the pavilion\'s and the climbing walls\' looks are made up; the hill stands on level ground here',
           'box': [r1(x0), r1(z0), r1(x1), r1(z1)], 'ground': [ring(ground, .5)], 'open': runs_of(unary_union([ground.buffer(2), *[q.buffer(1) for q in paths]])),
           'areas': [{'k': 'park', 'p': ring(foot, .5), 'n': 'park'}, {'k': 'plaza', 'p': ring(climb, .2), 'n': 'climb'}], 'houses': houses, 'hills': [hill], 'pavilion': {'p': ring(pavilion, .05), 'approx': 1}, 'walls': [{'h': h, 'p': ring(q, .1), 'approx': 1} for q, h in walls], 'rocks': [ring(q, .2) for q in rocks], 'decks': [], 'roads': [],
           'paths': {'foot': [[r1(v) for q in l.coords for v in q] for l in paths], 'bike': [], 'drive': []}, 'widths': WIDTH, 'pitches': [], 'fountains': [],
           'trees': [r1(v) for t in trees for v in t], 'bushes': [r1(v) for t in bushes for v in t]}
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(ROOT + 'quarter/places/eungbong.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; {len(houses)} houses, {len(rocks)} rocks, {len(trees)} trees, {len(bushes)} bushes, top at {hill['x']},{hill['z']}")


if __name__ == '__main__':
    main(sys.argv[1])
