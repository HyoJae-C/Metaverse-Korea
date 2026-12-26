"""Jamsil Sports Complex (잠실종합운동장) and Asia Park beside it as they really
lie, for the all-1/4 size (?scale=quarter, src/game/quarter-places-east.js): the
Olympic Stadium you can walk into, the arena, the student gym, the pools, courts,
car parks, roads and paths, from OpenStreetMap. Modu Ballpark (the songpa
district's, on the real baseball stadium's spot) stays as it is.

  python3 tools/seoul-city/build_jamsil.py <work dir>    (before build_fill.py)

<work dir>/jamsil-osm.json: extract_place.py ... 127.058 37.503 127.088 37.525
Writes public/regions/another-seoul/quarter/places/jamsil.json, in the game's metres.

Made up (`approx`/`why`): every height, where the stadium's four gates are, and
where each tree stands. The stadium's own look outside waits for pictures. It is
drawn as the athletics ground on the map: in 2026 it is being rebuilt.
"""
import json, math, random, sys
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
import secure
from build_quarter import ROOT, STOREY, load, parts
from build_park import DRIVE, FOOT, WIDTH, G, flat, polys, r1, ring, runs_of
from build_dreamforest import big

COMPLEX, ASIA, STADIUM, INSIDE, TRACK, FIELD = 408436814, 73581553, 20348235, 16563391, 13284665, 408754531
HALLS = {76296795: ['dome', 3.4, 2.6], 76296786: ['dome', 2.6, 1.8], 76296765: ['box', 3.4, .4]}  # [kind, wall m, roof m]: estimates
BALL = (357, 902, 33)  # Modu Ballpark with room to walk round it
N, GATES = 72, (0, 18, 36, 54)  # the stadium in slices of 5 degrees; the ones you walk in through (from the east, clockwise)


def main(work):
    osm = json.load(open(f'{work}/jamsil-osm.json')); rnd = random.Random(12); shut_out = secure.sites(work)
    poly = lambda e: Polygon([G(q) for q in e[3]]).buffer(0); line = lambda e: LineString([G(q) for q in e[3]])
    one = lambda i: big(max((poly(e) for e in osm if e[1] == i and len(e[3]) > 3), key=lambda g: g.area))
    ways = [(e[2], line(e)) for e in osm if e[0] == 'w' and e[2].get('highway') and len(e[3]) > 1 and not e[2].get('tunnel') and int(e[2].get('layer') or 0) >= 0]
    lanes = lambda t: float(t.get('lanes') or 3)
    street = unary_union([l.buffer(lanes(t) * .44 + 1) for t, l in ways if t['highway'] in ('trunk', 'trunk_link', 'primary', 'secondary', 'tertiary')])
    dome = Point(BALL[:2]).buffer(BALL[2])
    whole, asia = [big(one(i).difference(street).difference(shut_out)) for i in (COMPLEX, ASIA)]
    site = unary_union([whole, asia]); near = site.buffer(2)

    # The stadium: how far its wall and its stands' inner edge are from the middle of its field, slice by slice.
    wall, inside, track, field = one(STADIUM), one(INSIDE), one(TRACK), one(FIELD); c = inside.centroid
    def reach(g, i): a = i / N * 2 * math.pi; l = LineString([(c.x, c.y), (c.x + math.cos(a) * 60, c.y + math.sin(a) * 60)]); return round(l.intersection(g).length, 2)
    out_, in_ = [reach(wall, i) for i in range(N)], [reach(inside.buffer(.3), i) for i in range(N)]
    def edge_at(l, i):  # where slice i begins: half way to the slice before it
        r = (l[i % N] + l[(i - 1) % N]) / 2; a = (i - .5) / N * 2 * math.pi
        return [r1(c.x + math.cos(a) * r), r1(c.y + math.sin(a) * r)]
    stands = [[edge_at(out_, j) for j in range(a + 1, b + 1)] + [edge_at(in_, j) for j in range(b, a, -1)] for a, b in zip(GATES, GATES[1:] + (GATES[0] + N,))]
    infield = track.buffer(-2.4)

    solid0 = unary_union([wall, dome]); paths = {'foot': [], 'bike': [], 'drive': []}; beds = []
    houses = []; halls = []; pitches = []; woods = []; lawns = []; fountains = []; ponds = []
    for t, l in ways:
        h = t['highway']; k = 'bike' if h == 'cycleway' else 'foot' if h in FOOT else 'drive' if h in DRIVE else None
        if not k or t.get('bridge') or t.get('indoor') or t.get('area') == 'yes': continue
        for q in parts(l.intersection(near).difference(solid0.buffer(.8)).difference(street).simplify(.2)):
            if q.geom_type == 'LineString' and q.length > 1.5: paths[k].append(q); beds.append(q.buffer(WIDTH[k] / 2 + .3))
    for e in osm:
        t = e[2]
        if e[0] == 'n' or len(e[3]) < 4 or e[3][0] != e[3][-1] or e[1] in (STADIUM, INSIDE, TRACK, FIELD, COMPLEX, ASIA, 6114542): continue
        g = poly(e); k = t.get('sport', '')
        if g.is_empty or g.area < 1 or not near.contains(g.representative_point()) or solid0.buffer(-1).intersects(g) or shut_out.intersects(g): continue
        g = big(g)
        if e[1] in HALLS: halls.append(({'n': e[1], 'k': HALLS[e[1]][0], 'wall': HALLS[e[1]][1], 'roof': HALLS[e[1]][2], 'p': ring(g, .2)}, g))
        elif t.get('building'): houses.append((g, int(t.get('building:levels') or 0) or (1 if g.area < 14 or t['building'] == 'roof' else 2)))
        elif t.get('amenity') == 'fountain': fountains.append([r1(g.centroid.x), r1(g.centroid.y), r1(math.sqrt(g.area / math.pi) * .8)])
        elif t.get('amenity') == 'parking': pitches.append(('parking', g))
        elif t.get('natural') in ('wood', 'scrub') or t.get('landuse') == 'forest': woods.append(g)
        elif t.get('landuse') == 'grass' or t.get('natural') == 'grassland' or t.get('leisure') in ('garden', 'miniature_golf'): lawns.append(g)
        elif t.get('leisure') in ('pitch', 'ice_rink', 'playground') and g.area > 4: pitches.append(('play' if t['leisure'] == 'playground' else 'skate' if k == 'skateboard' else 'soccer' if k in ('soccer', 'futsal') and g.area > 60 else 'court', g))
    solid = unary_union([g for g, _ in houses] + [g for _, g in halls] + [solid0]); bed = unary_union(beds)
    pitches = [(k, big(g.difference(bed) if k == 'parking' else g)) for k, g in pitches if solid.intersection(g).area < g.area * .3]
    for k in paths: paths[k] = [q for l in paths[k] for q in parts(l.difference(solid.buffer(.3))) if q.geom_type == 'LineString' and q.length > 1]

    shut = unary_union([bed.buffer(.4), solid.buffer(1.2), *[g.buffer(.6) for _, g in pitches], *[Point(f[:2]).buffer(f[2] + 1) for f in fountains]]); shapely.prepare(shut)
    def spread(g, step):
        if g.is_empty: return []
        x0, z0, x1, z1 = g.bounds
        a = np.array([(x + rnd.uniform(-.42, .42) * step, z + rnd.uniform(-.42, .42) * step) for x in np.arange(x0, x1, step) for z in np.arange(z0, z1, step)]).reshape(-1, 2)
        return a[shapely.contains_xy(g, a[:, 0], a[:, 1]) & ~shapely.contains_xy(shut, a[:, 0], a[:, 1])].tolist()
    wood, lawn = unary_union(woods).intersection(site), unary_union(lawns).intersection(site)
    edge = whole.difference(whole.buffer(-3.2)).buffer(-.4)  # a row of trees inside the complex's own edge
    trees = spread(wood.buffer(-.4), 3.6) + spread(lawn.difference(wood).buffer(-.5), 6) + spread(edge.difference(wood), 5)

    ground = site.buffer(.5); x0, z0, x1, z1 = ground.bounds
    out = {'source': '© OpenStreetMap contributors (ODbL)', 'why': 'heights, the stadium\'s gates and the trees are made up; the stadium is the athletics ground on the map (it is being rebuilt in 2026)',
           'box': [r1(x0), r1(z0), r1(x1), r1(z1)], 'ground': [ring(g, .4) for g in polys(ground)], 'open': runs_of(site),
           'areas': [{'k': 'paving', 'p': ring(whole, .3), 'n': 'complex'}, {'k': 'park', 'p': ring(asia, .3), 'n': 'asia'}, {'k': 'paving', 'p': ring(wall, .1), 'n': 'stadium'}]
                    + [{'k': 'grass', 'p': ring(g)} for w in [*woods, *lawns] for g in polys(w.intersection(whole)) if g.area > 3],
           'houses': [{'h': round(min(f, 6) * STOREY, 2), 'p': ring(g, .15), 'approx': 1} for g, f in houses], 'halls': [h for h, _ in halls],
           'stadium_': {'x': r1(c.x), 'z': r1(c.y), 'out': out_, 'in': in_, 'gates': list(GATES), 'track': ring(track, .1), 'infield': ring(infield, .1)}, 'stands': stands,
           'paths': {k: [flat(q) for q in v] for k, v in paths.items()}, 'widths': WIDTH, 'fountains': fountains,
           'pitches': [{'t': 'soccer', 'p': [[r1(x), r1(z)] for x, z in list(field.minimum_rotated_rectangle.exterior.coords)[:-1]]}] + [{'t': k, 'p': ring(g, .15)} for k, g in pitches], 'trees': [r1(v) for t in trees for v in t]}
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(ROOT + 'quarter/places/jamsil.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; complex {whole.area:.0f} m2, Asia Park {asia.area:.0f} m2, {({k: round(sum(q.length for q in v)) for k, v in paths.items()})} m, {len(houses)} houses, {len(halls)} halls, {[k for k, _ in pitches]}, {len(trees)} trees, stadium {min(out_)}-{max(out_)} m out, {min(in_)}-{max(in_)} m in")


if __name__ == '__main__':
    main(sys.argv[1])
