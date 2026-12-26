"""Kyung Hee University (경희대) with its Peace Hall (평화의전당) and the wooded
hill behind it, for the all-1/4 size (?scale=quarter,
src/game/quarter-places-east.js): the campus, its roads, paths, buildings and
pond from OpenStreetMap and Overture, the hill from AWS Terrain Tiles (SRTM), and
the real roads there from the base map's end of Wangsan-ro.

  python3 tools/seoul-city/build_peacehall.py <work dir>    (before build_fill.py)

<work dir>/peacehall-osm.json: extract_place.py ... 127.024 37.571 127.068 37.606
<work dir>/dem/<x>_<y>.png: terrarium z14, x 13973-13974, y 6342-6343
<work dir>/overture.parquet: overture.py
Writes public/regions/another-seoul/quarter/places/peacehall.json, in the game's metres.

Made up (`approx`/`why`; Yozi 2026-12-26: a university may differ a little): how
the Peace Hall and the main hall look above their real outlines (drawn by
src/game/peacehall-grounds.js), heights with no floors on record, trees. The
campus is level here; really it climbs about 30 m to the Peace Hall.
"""
import json, math, random, sys
import numpy as np, shapely
import pyarrow.parquet as pq
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
import secure
from build_quarter import ROOT, OLAT, OLON, M_LAT, M_LON, STOREY, parts
from build_park import DRIVE, FOOT, WIDTH, G, flat, polys, r1, ring, runs_of
from build_dreamforest import ROAD_W, big, ground_of, hill_of, way_there

CAMPUS, PEACE, MAIN = 326871536, 261207462, 286601680
ROADS = {'왕산로': 'Wangsan-ro', '망우로': 'Mangu-ro', '이문로': 'Imun-ro', '회기로': 'Hoegi-ro', '경희대로': 'Kyungheedae-ro'}
START, GATE = (-486, -932.1), (-67, -1370)  # where the base map's Wangsan-ro ends; the campus's main gate
SLOPE = box(-215, -1640, -18, -1440)  # how much of the hill's woods is made
STYLE = {PEACE: ('peace', (.5, 13)), MAIN: ('main', (8.2, 21.8))}  # [its drawing, the way its front looks]


def main(work):
    osm = json.load(open(f'{work}/peacehall-osm.json')); rnd = random.Random(13); at = ground_of(work, 13973, 6342, 2, 2, 2); shut_out = secure.sites(work)
    poly = lambda e: Polygon([G(q) for q in e[3]]).buffer(0); line = lambda e: LineString([G(q) for q in e[3]])
    ways = [e for e in osm if e[0] == 'w' and len(e[3]) > 1]; one = lambda i: big(max((poly(e) for e in osm if e[1] == i and len(e[3]) > 3), key=lambda g: g.area))
    roads = way_there(ways, ROADS, START, [GATE]); street = unary_union([LineString(r['p']).buffer(ROAD_W[r['k']] / 2) for r in roads])
    # Bridges: where a road crosses the base map's water (Jeongneungcheon) you walk over it.
    water = unary_union([Polygon(a['p']).buffer(0) for a in json.load(open(f'{ROOT}base.json'))['areas'] if a['k'] == 'water'])
    decks = [ring(q, .1) for r in roads for g in [LineString(r['p']).intersection(water.buffer(3))] for part in getattr(g, 'geoms', [g]) if part.length > 1 for q in parts(part.buffer(ROAD_W[r['k']] / 2, cap_style=2))]

    t = pq.read_table(f'{work}/overture.parquet', columns=['height', 'num_floors', 'geometry']); floors = t.column('num_floors').to_pylist(); tall = t.column('height').to_pylist()
    geo = shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
    geo = shapely.transform(geo, lambda a: np.column_stack([(a[:, 0] - OLON) * M_LON / 4, -(a[:, 1] - OLAT) * M_LAT / 4])); tree = shapely.STRtree(geo)

    campus = big(one(CAMPUS).difference(street.buffer(.3)).difference(shut_out.buffer(2)))
    woods = unary_union([poly(e) for e in osm if e[2].get('natural') == 'wood' and len(e[3]) > 3])
    walks = [(e[2], line(e)) for e in ways if e[2].get('highway') in FOOT | DRIVE | {'cycleway'} and not e[2].get('tunnel') and e[2].get('area') != 'yes' and e[2].get('indoor') != 'yes']
    near_b = [(i, big(geo[i])) for i in tree.query(unary_union([campus, SLOPE]), predicate='intersects')]
    drive = unary_union([l for t_, l in walks if t_['highway'] in DRIVE])
    foot = woods.intersection(SLOPE).difference(shut_out.buffer(6)).difference(drive.buffer(1.6)).difference(unary_union([b.buffer(1.2) for _, b in near_b if b.area > 14]))
    foot = Polygon(big(foot.buffer(-4).buffer(4)).exterior).simplify(.5)
    trails = [l for t_, l in walks if t_['highway'] in ('path', 'footway', 'steps', 'track') and l.intersects(foot)]
    y, hill = hill_of('cheonjang', foot, trails, at)

    special = {k: one(k) for k in STYLE}; solid = []; houses = []
    site = unary_union([campus.difference(foot), foot]); level = big(campus.difference(foot)); near = level.buffer(2)
    named = {e[1]: (poly(e), e[2]) for e in osm if e[2].get('building') and len(e[3]) > 3}
    for i, b in near_b:
        if b.area < 1.5 or not level.contains(b.centroid) or any(b.intersection(s).area > b.area * .3 for s in special.values()) or shut_out.intersects(b): continue
        lv = floors[i] or max([int(float(q.get('building:levels', '0').split(',')[-1] or 0)) for g, q in named.values() if g.intersection(b).area > b.area * .5], default=0)
        f = lv or (tall[i] and max(1, round(tall[i] / 3.6))) or (1 if b.area < 14 else 2 if b.area < 40 else 4)
        houses.append((b, f, bool(lv or tall[i])))
    solid = unary_union([b for b, *_ in houses] + list(special.values()))

    paths = {'foot': [], 'bike': [], 'drive': []}; beds = []
    for t_, l in walks:
        k = 'bike' if t_['highway'] == 'cycleway' else 'drive' if t_['highway'] in DRIVE else 'foot'
        for q in parts(l.intersection(near).difference(foot).difference(solid.buffer(.2)).difference(street).simplify(.2)):
            if q.geom_type == 'LineString' and q.length > 1.5: paths[k].append(q); beds.append(q.buffer(WIDTH[k] / 2 + .3))
    bed = unary_union(beds); pitches = []; lawns = []; ponds = []; fountains = []
    for e in osm:
        t_ = e[2]
        if e[0] == 'n':
            if t_.get('amenity') == 'fountain' and level.contains(Point(G(e[3][0]))): fountains.append([*map(r1, G(e[3][0])), 1.6])
            continue
        if len(e[3]) < 4 or e[3][0] != e[3][-1] or t_.get('building') or e[1] == CAMPUS: continue
        g = poly(e); k = t_.get('sport', '')
        if g.is_empty or g.area < 3 or not level.contains(g.representative_point()) or solid.intersection(g).area > g.area * .3: continue
        g = big(g)
        if t_.get('natural') == 'water': ponds.append(big(g.difference(bed).difference(solid.buffer(.3))))
        elif t_.get('leisure') in ('pitch', 'track', 'playground'): pitches.append(('play' if t_['leisure'] == 'playground' else 'soccer' if k == 'soccer' or g.area > 250 else 'court', g))
        elif t_.get('amenity') == 'parking': pitches.append(('parking', big(g.difference(bed))))
        elif t_.get('landuse') == 'grass' or t_.get('leisure') in ('garden', 'park') or t_.get('natural') == 'scrub': lawns.append(g)
    wood = woods.intersection(level); green = [q for q in [*polys(wood), *[p for g in lawns for p in polys(g.intersection(level))]] if q.area > 3]

    ways_up = unary_union([LineString([(p[0] + hill['x'], p[1] + hill['z']) for p in q['p']]).buffer(q['w'] / 2 + .7) for q in hill['trails']])
    front = unary_union([Point(-60, -1488).buffer(9)])  # (the Peace Hall's forecourt stays clear)
    shut = unary_union([bed.buffer(.5), solid.buffer(1.3), ways_up, front, *[g.buffer(.6) for _, g in pitches], *[g.buffer(.5) for g in ponds], *[Point(f[:2]).buffer(3) for f in fountains]]); shapely.prepare(shut)
    def spread(g, step):
        if g.is_empty: return []
        x0, z0, x1, z1 = g.bounds
        a = np.array([(x + rnd.uniform(-.42, .42) * step, z + rnd.uniform(-.42, .42) * step) for x in np.arange(x0, x1, step) for z in np.arange(z0, z1, step)]).reshape(-1, 2)
        return a[shapely.contains_xy(g, a[:, 0], a[:, 1]) & ~shapely.contains_xy(shut, a[:, 0], a[:, 1])].tolist()
    along = drive.intersection(level).buffer(2.6).difference(drive.buffer(1.8))  # rows of trees by the campus's roads
    trees = spread(foot.buffer(-1.5), 5.2) + spread(wood.buffer(-.5), 4) + spread(unary_union(lawns).intersection(level).difference(wood).buffer(-.5), 6) + spread(along.difference(wood), 2.6)

    ground = unary_union([level, foot]).buffer(.6); ground = Polygon(big(ground).exterior); assert not shut_out.intersects(unary_union([ground, street])), 'over a site that stays out'
    x0, z0, x1, z1 = ground.bounds; at_road = [b for b in (big(geo[i]) for i in tree.query(street, predicate='intersects'))]
    print(f'{len(at_road)} houses stand into the roads, {sum(b.intersection(street).area for b in at_road):.0f} m2')
    halls = []
    for i, (kind, (fx, fz)) in STYLE.items():
        g = special[i]; ry = math.atan2(fx, fz) if kind == 'main' else math.atan2(1.5, 12.8); c, s = math.cos(ry), math.sin(ry)
        uv = [(x * c - z * s, x * s + z * c) for x, z in g.exterior.coords]; u0, u1 = min(q[0] for q in uv), max(q[0] for q in uv); v0, v1 = min(q[1] for q in uv), max(q[1] for q in uv); mu, mv = (u0 + u1) / 2, (v0 + v1) / 2
        halls.append({'kind': kind, 'x': round(mu * c + mv * s, 2), 'z': round(-mu * s + mv * c, 2), 'ry': round(ry, 3), 'w': r1(u1 - u0), 'd': r1(v1 - v0), 'p': ring(g, .1)})
    out = {'source': '© OpenStreetMap contributors (ODbL); hill: SRTM (NASA), AWS Terrain Tiles; houses: Overture Maps Foundation (ODbL)',
           'why': 'the looks of the Peace Hall and the main hall, heights with no floors on record and trees are made up; the campus is level here',
           'box': [r1(x0), r1(z0), r1(x1), r1(z1)], 'ground': [ring(ground, .4)], 'open': runs_of(unary_union([level, foot, street.buffer(2)])),
           'areas': [{'k': 'paving', 'p': ring(level, .3), 'n': 'campus'}, {'k': 'park', 'p': ring(foot, .5), 'n': 'hill'}] + [{'k': 'grass', 'p': ring(g)} for g in green] + [{'k': 'water', 'p': ring(g, .2), 'n': 'pond'} for g in ponds],
           'houses': [{'h': round(min(f, 14) * STOREY, 2), 'p': ring(b, .15), **({} if known else {'approx': 1})} for b, f, known in houses], 'landmarks': halls, 'hills': [hill], 'decks': decks,
           'roads': [{'k': r['k'], 'w': ROAD_W[r['k']], 'n': {'ko': r['n'], 'en': ROADS[r['n']]}, 'p': [[r1(x), r1(z)] for x, z in r['p']]} for r in roads],
           'paths': {k: [flat(q) for q in v] for k, v in paths.items()}, 'widths': WIDTH, 'pitches': [{'t': k, 'p': ring(g, .15)} for k, g in pitches], 'fountains': fountains, 'trees': [r1(v) for q in trees for v in q]}
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(ROOT + 'quarter/places/peacehall.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; campus {level.area:.0f} m2, {({k: round(sum(q.length for q in v)) for k, v in paths.items()})} m, {len(houses)} houses ({sum(not k for *_, k in houses)} guessed), {[k for k, _ in pitches]}, {len(ponds)} ponds, {len(fountains)} fountains, {len(green)} greens, {len(trees)} trees, halls {[(h['kind'], h['x'], h['z'], h['ry'], h['w'], h['d']) for h in halls]}, roads {[(r['n'], round(LineString(r['p']).length)) for r in roads]}")


if __name__ == '__main__':
    main(sys.argv[1])
