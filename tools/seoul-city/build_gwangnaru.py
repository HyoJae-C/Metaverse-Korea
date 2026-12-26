"""Gwangnaru Hangang Park (광나루한강공원) with Amsa Ecological Park and the
bicycle park as they really lie, for the all-1/4 size (?scale=quarter,
src/game/quarter-places-east.js): the river bank from Jamsil Railway Bridge to
Amsa, its bike road, paths, pitches and pool, the Han's bridges over it and
Olympic-daero behind it, from OpenStreetMap.

  python3 tools/seoul-city/build_gwangnaru.py <work dir>    (before build_fill.py)

<work dir>/gwangnaru-osm.json: extract_place.py ... 127.092 37.532 127.140 37.572
Writes public/regions/another-seoul/quarter/places/gwangnaru.json, in the game's metres.

Made up (`approx`/`why`): where each tree and tuft of reeds stands, how high the
bridges are and where their piers stand, and the heights of the houses. The
bridges' own marks (Olympic Bridge's tower) wait for pictures.
"""
import json, math, random, sys
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
import secure
from build_quarter import ROOT, STOREY, load, parts
from build_park import DRIVE, FOOT, WIDTH, G, flat, polys, r1, ring, runs_of
from build_dreamforest import big

HAN, BANK, AMSA, BIKES, POOL, RUNWAY, BMX = 3769500, 954120866, 614205743, 1187795609, 1150660202, 1150660606, 1150654344
# way: [name, the metres its north and south ends take to come down, where a road of the base map meets it]
BRIDGES = {872068122: ['천호대교', 24, 30, None], 1081790248: ['광진교', 18, 18, None], 1025707747: ['잠실철교', 24, 24, None], 1050460798: ['올림픽대교', 24, 34, (1150, 402.8)]}
UP, THICK, STEP = 3.3, .5, 6  # m: a deck's top over the bank (13 m really: an estimate), its depth, a slice


def span(g, name, north, south, meet):
    """A bridge's outline as slices across it: [left x, z, right x, z, its top's height]."""
    r = list(g.minimum_rotated_rectangle.exterior.coords); a, b = max(zip(r, r[1:]), key=lambda q: math.dist(*q)); L = math.dist(a, b)
    if a[1] > b[1]: a, b = b, a
    c = g.minimum_rotated_rectangle.centroid; ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; at = lambda s: (c.x + ux * (s - L / 2), c.y + uz * (s - L / 2))
    end = L if meet is None else (meet[0] - c.x) * ux + (meet[1] - c.y) * uz + L / 2 - 4  # (the bank's bike road goes across the road's end)
    n = round(end / STEP); wide = []; last = None
    for i in range(n + 1):
        s = min(max(end * i / n, .6), end - .6); x, z = at(s)
        cut = [q for q in parts(LineString([(x + uz * 30, z - ux * 30), (x - uz * 30, z + ux * 30)]).intersection(g)) if q.geom_type == 'LineString']
        q = max(cut, key=lambda q: q.length if last is None else -abs(q.length - last)) if cut else None
        if q is None: continue
        (x1, z1), (x2, z2) = q.coords[0], q.coords[-1]
        if last and q.length > last * 1.6: k = last / q.length; x1, z1, x2, z2 = [m + (v - m) * k for v, m in ((x1, (x1 + x2) / 2), (z1, (z1 + z2) / 2), (x2, (x1 + x2) / 2), (z2, (z1 + z2) / 2))]
        last = math.dist((x1, z1), (x2, z2)); ease = lambda t: t * t * (3 - 2 * t) if t < 1 else 1
        wide.append([r1(x1), r1(z1), r1(x2), r1(z2), round(UP * min(ease(s / north), ease((end - s) / south)) + .05, 2)])
    return {'n': name, 'p': wide, 'rail': 1 if name == '잠실철교' else 0}


def main(work):
    osm = json.load(open(f'{work}/gwangnaru-osm.json')); rnd = random.Random(11); shut_out = secure.sites(work)
    poly = lambda e: Polygon([G(q) for q in e[3]]).buffer(0); line = lambda e: LineString([G(q) for q in e[3]])
    one = lambda i: max((poly(e) for e in osm if e[1] == i and len(e[3]) > 3), key=lambda g: g.area)
    base = load('base.json'); wet = unary_union([Polygon(a['p']).buffer(0) for a in base['areas'] if a['k'] == 'water'] + [Polygon(w['p']).buffer(0) for w in load('region.json')['water']])
    river = one(HAN); amsa = one(AMSA)
    ways = [(e[2], line(e)) for e in osm if e[0] == 'w' and e[2].get('highway') and len(e[3]) > 1 and not e[2].get('tunnel')]
    park = big(unary_union([one(i) for i in (BANK, AMSA, BIKES)]).buffer(.6).buffer(-.6).difference(river.union(wet).buffer(.2)).difference(shut_out)); near = park.buffer(3)

    # Olympic-daero with its ramps, 3.5 m a lane, and the green strip between it and the bank.
    lanes = lambda t: int(t.get('lanes') or (4 if t['highway'] == 'trunk' else 1))
    express = [(lanes(t) * .88 + .5, q) for t, l in ways if t['highway'] in ('trunk', 'trunk_link') and not t.get('bridge') for q in parts(l.intersection(park.buffer(45)).simplify(.3)) if q.geom_type == 'LineString' and q.length > 6 and q.distance(river) > 4]
    main_ = [l.intersection(park.buffer(45)) for t, l in ways if t['highway'] == 'trunk' and not t.get('bridge')]
    main_ = shapely.line_merge(shapely.MultiLineString([q for l in main_ for q in parts(l) if q.geom_type == 'LineString' and q.distance(river) > 4]), directed=True)
    traffic = [q.simplify(.3) for q in parts(main_) if q.length > 60]  # each its own way round, as cars drive
    road = unary_union([l.buffer(w / 2 + .4) for w, l in express]); park = big(park.difference(road))
    verge = unary_union([road, park]).buffer(9).buffer(-9).difference(river.union(wet)).difference(shut_out)

    # The bridges, their piers in the river and on the bank, and what of them is too low to walk under.
    bridges = [span(one(i), *v) for i, v in BRIDGES.items()]; piers = []; low = []
    paths = {'foot': [], 'bike': [], 'drive': []}; beds = []
    for t, l in ways:
        h = t['highway']; k = 'bike' if h == 'cycleway' else 'foot' if h in FOOT else 'drive' if h in DRIVE else None
        if not k or t.get('bridge'): continue
        for q in parts(l.intersection(near).difference(road).simplify(.2)):
            if q.geom_type == 'LineString' and q.length > 1: paths[k].append(q); beds.append(q.buffer(WIDTH[k] / 2 + .3))
    bed = unary_union(beds)
    for b in bridges:
        p = b['p']; b['piers'] = []
        for i, (x1, z1, x2, z2, y) in enumerate(p):
            if i % 3 == 1 and y > 1.6:
                for f in (.2, .8):
                    x, z = x1 + (x2 - x1) * f, z1 + (z2 - z1) * f
                    if bed.distance(Point(x, z)) < .5 or road.distance(Point(x, z)) < .5: continue
                    b['piers'].append([r1(x), r1(z), y]); piers.append(Point(x, z).buffer(.5, quad_segs=1))
            if i and min(y, p[i - 1][4]) - THICK < 1.1:
                q = Polygon([p[i - 1][:2], p[i - 1][2:4], (x2, z2), (x1, z1)]).buffer(0)
                if q.intersects(near): low.append(q)

    houses = []; pitches = []; lawns = []
    for e in osm:
        t = e[2]
        if e[0] == 'n' or len(e[3]) < 4 or e[3][0] != e[3][-1]: continue
        g = poly(e); k = t.get('sport', '')
        if g.is_empty or not near.contains(g.representative_point()) or shut_out.intersects(g): continue
        g = big(g)
        if t.get('building') or t.get('amenity') in ('toilets', 'shelter'):
            if g.area > .8: houses.append((g, int(t.get('building:levels') or 1)))
        elif t.get('amenity') == 'parking': pitches.append(('parking', g))
        elif t.get('leisure') == 'swimming_pool': pitches.append(('pool', g))
        elif e[1] == BMX: pitches.append(('dirt', g))
        elif e[1] == RUNWAY: pitches.append(('track', g))
        elif t.get('leisure') in ('pitch', 'playground', 'track') and g.area > 4:
            if any(o[1] != e[1] and o[2].get('leisure') == 'pitch' and o[2].get('sport') == k and len(o[3]) > 3 and poly(o).area < g.area * .7 and g.buffer(.5).contains(poly(o)) for o in osm if o[0] == 'w'): continue  # (a court round its own courts)
            pitches.append(('play' if t['leisure'] == 'playground' else 'skate' if k == 'skateboard' else 'soccer' if k == 'soccer' and g.area > 60 else 'baseball' if k == 'baseball' else 'court', g))
        elif t.get('landuse') == 'grass' or t.get('leisure') == 'garden': lawns.append(g)
    for e in osm:  # a playground on record as a spot only
        if e[0] == 'n' and e[2].get('leisure') == 'playground' and park.contains(Point(G(e[3][0]))): x, z = G(e[3][0]); pitches.append(('play', box(x - 3, z - 2.4, x + 3, z + 2.4)))
    seen = []; keep_p = []
    for k, g in pitches:  # (the skate park is there twice)
        if any(k == j and g.intersection(o).area > .5 * min(g.area, o.area) for j, o in seen): continue
        seen.append((k, g)); keep_p.append({'t': k, 'p': ring(g, .15)})
    solid = unary_union([g for g, _ in houses]); under = unary_union([Polygon([q[:2] for q in b['p']] + [q[2:4] for q in b['p'][::-1]]).buffer(0) for b in bridges])

    shut = unary_union([bed.buffer(.4), solid.buffer(1), under.buffer(1.2), *[g.buffer(.6) for _, g in seen], *[g.buffer(-1) for g in lawns]]); shapely.prepare(shut)
    def spread(g, step):
        x0, z0, x1, z1 = g.bounds
        a = np.array([(x + rnd.uniform(-.42, .42) * step, z + rnd.uniform(-.42, .42) * step) for x in np.arange(x0, x1, step) for z in np.arange(z0, z1, step)])
        return a[shapely.contains_xy(g, a[:, 0], a[:, 1]) & ~shapely.contains_xy(shut, a[:, 0], a[:, 1])].tolist()
    shore = river.union(wet).buffer(9)
    trees = spread(amsa.intersection(park).difference(shore).buffer(-1), 8) + spread(park.difference(amsa).difference(shore).buffer(-1.5), 7.5)
    reeds = spread(amsa.intersection(park).buffer(-.6), 2.6) + spread(park.difference(amsa).intersection(river.union(wet).buffer(3.5)).buffer(-.4), 1.3)

    # The motorway is shut where the park's 10 m squares reach over it, but for the base map's road across it.
    streets = unary_union([LineString(r['p']).buffer(r['w'] / 2) for r in base['roads'] if len(r['p']) > 1])
    low += [g for g in polys(road.intersection(park.buffer(16)).difference(streets).difference(bed)) if g.area > 1]
    ground = unary_union([verge, park]).buffer(.5).difference(river); x0, z0, x1, z1 = ground.bounds
    han = [q for q in polys(river.intersection(box(900, -1080, 1950, 600)).difference(wet.buffer(-.3)).difference(park)) if q.area > 60]  # the river the base map stops short of
    out = {'source': '© OpenStreetMap contributors (ODbL)', 'why': 'the bridges\' heights and piers, the houses\' heights, trees and reeds are made up',
           'box': [r1(x0), r1(z0), r1(x1), r1(z1)], 'ground': [ring(g, .5) for g in polys(ground) if g.area > 20], 'open': runs_of(unary_union([park, bed.intersection(near)])),
           'areas': [{'k': 'park', 'p': ring(g, .4)} for g in polys(verge) if g.area > 8] + [{'k': 'park', 'p': ring(park, .4), 'n': 'park'}, {'k': 'park', 'p': ring(big(amsa.intersection(park)), .4), 'n': 'amsa'}]
                    + [{'k': 'grass', 'p': ring(g)} for g in lawns] + [{'k': 'water', 'p': ring(g, .4), 'n': 'han'} for g in han],
           'houses': [{'h': round(f * STOREY, 2), 'p': ring(g, .15), 'approx': 1} for g, f in houses], 'shut': [ring(g, .1) for g in polys(unary_union(low + piers))], 'bridges': bridges,
           'express': [[round(w, 1), *flat(l)] for w, l in express], 'traffic': [flat(q) for q in traffic], 'paths': {k: [flat(q) for q in v] for k, v in paths.items()}, 'widths': WIDTH, 'pitches': keep_p, 'fountains': [],
           'trees': [r1(v) for t in trees for v in t], 'reeds': [r1(v) for t in reeds for v in t]}
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(ROOT + 'quarter/places/gwangnaru.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; {park.area:.0f} m2, {({k: round(sum(q.length for q in v)) for k, v in paths.items()})} m of paths, express {sum(l.length for _, l in express):.0f} m, {len(houses)} houses, {[p['t'] for p in keep_p]}, {len(trees)} trees, {len(reeds)} reeds, {len(han)} pieces of river {[(round(g.area), [round(v) for v in g.bounds]) for g in han]}, traffic {[round(q.length) for q in traffic]}, bridges {[(b['n'], len(b['p']), len(b['piers'])) for b in bridges]}")


if __name__ == '__main__':
    main(sys.argv[1])
