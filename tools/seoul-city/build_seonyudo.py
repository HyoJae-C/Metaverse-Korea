"""Seonyudo Park, the old waterworks on its island in the Han, for the all-1/4
size (?scale=quarter, src/game/quarter-places-west.js): the island, Yanghwa Han
River Park across the narrow channel, and the two ways over to it that you walk:
Yanghwa Bridge (양화대교) and the arched footbridge Seonyugyo (선유교).

  python3 tools/seoul-city/extract_place.py <south-korea.osm.pbf> <work dir>/seonyudo-osm.json 126.888 37.532 126.909 37.5505
  python3 tools/seoul-city/build_seonyudo.py <work dir>

Writes public/regions/another-seoul/quarter/places/seonyudo.json, in the game's
metres. The shapes and places are OpenStreetMap's. Made up, and listed in the
file's `approx` with why: the four gardens' insides, where the greenhouse, the
Garden of Green Columns and the Garden of Time lie between the real paths, every
height, and each bench, lamp and tree. Seonyugyo comes down at the water's edge: the real one
goes on over the riverside road (the street has one height at each spot).
"""
import json, math, random, sys, base64
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union, split
from build_quarter import ROOT, STOREY, load, parts
from build_nanji import G, r1, ring, flat, FOOT, WIDTH, CELL

ISLAND, SOUTH_PARK = 270316591, 299177417
PURIFY, AQUATIC, THEATRE, PLAY, DECK, STAIR_HUT, PAVILION, STORY = 304321885, 304321893, 304321896, 304321898, 304321897, 468231891, 338579979, 304321894
SKIP_HOUSES = {DECK, STAIR_HUT, PAVILION}
EAST = -3335          # m: the south park ends here for now, at Line 2's bridge
ROAD_W = 10           # m: Yanghwa Bridge's deck (its two carriageways and walks: 43 m)
DECK_H, CROWN = 2, 3  # m: the lookout deck over the park, the footbridge's crown
U = (.8445, .5355)    # the old waterworks' long side; every basin lies along it
r2 = lambda v: round(float(v), 2)


def rect(cx, cz, u, v):  # half length u along the waterworks, half width v
    a, b = U
    return [(cx + a * s * u - b * t * v, cz + b * s * u + a * t * v) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def no_holes(g):
    """Pieces without holes (a blocker can't have any)."""
    out = []
    for q in parts(g):
        if q.geom_type != 'Polygon' or q.area < .05: continue
        if not q.interiors: out.append(q); continue
        c = Polygon(q.interiors[0]).centroid; x0, z0, x1, z1 = q.bounds
        out += no_holes(q.intersection(box(x0, z0, c.x, z1))) + no_holes(q.intersection(box(c.x, z0, x1, z1)))
    return out


def deck_of(pts, w):
    """Each stretch of a way over the water as a deck (core/collision.js addDeck)."""
    out = []
    for a, b in zip(pts, pts[1:]):
        l = math.dist(a, b); dx, dz = (b[0] - a[0]) / l, (b[1] - a[1]) / l; e, h = .6, w / 2
        out.append([[r2(x + s * dx * e - dz * t * h), r2(z + s * dz * e + dx * t * h)] for (x, z), s, t in ((a, -1, 1), (b, 1, 1), (b, 1, -1), (a, -1, -1))])
    return out


def shut_cells(c):
    bits = np.unpackbits(np.frombuffer(base64.b64decode(c['bits']), np.uint8), bitorder='little')
    return lambda i, j: 0 <= i < c['w'] and 0 <= j < c['h'] and bits[j * c['w'] + i]


def main(work):
    osm = json.load(open(f'{work}/seonyudo-osm.json')); rnd = random.Random(11)
    by = {e[1]: e for e in osm if e[0] != 'n' and len(e[3]) > 1}
    poly = lambda e: Polygon([G(q) for q in e[3]]).buffer(0)
    line = lambda i: LineString([G(q) for q in by[i][3]])
    isle = poly(by[ISLAND])
    m = load('districts/mangwon.json'); ox, oz = next(d for d in load('region.json')['districts'] if d['id'] == 'mangwon')['offset']
    W = lambda p: Polygon([(x + ox, z + oz) for x, z in p])
    river = W(next(a for a in m['areas'] if a['k'] == 'water' and a.get('holes'))['p'])
    old = [W(b['p']) for b in m['blockers'] if W(b['p']).buffer(0).contains(isle.centroid)]; assert len(old) == 1
    bank = max(parts(poly(by[SOUTH_PARK]).intersection(box(-3700, -100, EAST, 320)).difference(river.buffer(.1))), key=lambda q: q.area)

    # Yanghwa Bridge's middle line: half way between its two carriageways, north to south.
    road = [LineString([G(q) for q in e[3]]) for e in by.values() if e[2].get('highway') == 'primary' and e[2].get('name') in ('양화로', '선유로') and e[0] == 'w']
    mid = [(-3249, -65.2)]  # (where Yanghwa-ro ends on the north bank: base.json)
    for z in range(-46, 247, 8):
        xs = [g.x for l in road for g in getattr(l.intersection(LineString([(-3560, z), (-3200, z)])), 'geoms', [l.intersection(LineString([(-3560, z), (-3200, z)]))]) if g.geom_type == 'Point']
        if len(xs) > 1 and max(xs) - min(xs) < 16: mid.append((sum((min(xs), max(xs))) / 2, z))
    way = LineString(mid).simplify(.3); water = river.difference(isle)
    wet = [way.project(Point(q)) for g in parts(way.intersection(water)) for q in (g.coords[0], g.coords[-1])]
    n0, n1, s0, s1 = sorted(wet)
    cut = lambda a, b: [(r1(x), r1(z)) for x, z in shapely.segmentize(shapely.ops.substring(way, a, b), 9).coords]  # (short pieces: bridgeY steps a little where two meet)
    P = cut(0, n0 - 2), cut(n0 - 2, n1 + 2), cut(n1 + 2, s0 - 2), cut(s0 - 2, s1 + 2), cut(s1 + 2, way.length)
    length = lambda p: LineString(p).length
    name = {'ko': '양화대교', 'en': 'Yanghwa Bridge', 'ja': '楊花大橋', 'zh': '杨花大桥'}
    bridges = [{'name': name['ko'], 'en': name['en'], 'w': ROAD_W, 'pts': P[1], 'len': r1(length(P[1])), 'top': 5.5, 'ramp': [44, 44], 'low': 0, 'arches': [[r1(length(P[1]) * .36), r1(length(P[1]) * .64)]], 'archColor': '#e6eaee'},
               {'name': name['ko'], 'en': name['en'], 'w': ROAD_W, 'pts': P[3], 'len': r1(length(P[3])), 'top': 1.6, 'ramp': [16, 16], 'low': 0}]
    roads = [{'k': 'primary', 'w': ROAD_W - 1.6, 'p': p, 'n': {'ko': '선유로', 'en': 'Seonyu-ro'} if i > 3 else name, **({'bridge': 1} if i in (1, 3) else {})} for i, p in enumerate(P)]

    # Seonyugyo: up from the water's edge over its arch to the lookout deck, along
    # the deck, and down the covered stairs into the park.
    arch = line(270322121)
    at_bank = arch.project(min((Point(q) for g in parts(arch.intersection(water)) for q in (g.coords[0], g.coords[-1])), key=lambda p: -arch.project(p)))
    foot = arch.interpolate(at_bank + 1.6); stair = line(270320115)
    down = stair.coords[0]; k = math.dist(stair.coords[-1], down); d = [(down[i] - stair.coords[-1][i]) / k for i in (0, 1)]
    lookout = poly(by[DECK]); q = list(lookout.minimum_rotated_rectangle.exterior.coords)
    ends = sorted((((q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2) for i in range(4) if math.dist(q[i], q[i + 1]) < 6), key=lambda p: -p[1])  # the deck's middle line, south to north
    lead = shapely.ops.nearest_points(LineString(ends), Point(down))[0]; land = (down[0] + d[0] * 1.4, down[1] + d[1] * 1.4)
    smooth = lambda t: t * t * (3 - 2 * t); r = lambda *l: [(r2(x), r2(z)) for x, z in l]; HALF = 1.95  # (a way's height reaches w / 2 + 1.5 to each side: core/han-bridges.js bridgeY)
    on = LineString(ends).interpolate(1.2); span, deck, stair = r((foot.x, foot.y), (on.x, on.y)), r(*ends), r((lead.x, lead.y), land); la, lb, lc = (math.dist(*l) for l in (span, deck, stair))
    own = lambda ko, en, pts, w, ys: {'name': ko, 'en': en, 'own': 1, 'w': w, 'pts': pts, 'len': r2(math.dist(*pts)), 'top': CROWN, 'ramp': [1, 1], 'low': 0, 'ys': ys}
    foots = [own('선유도전망대', 'Seonyudo Observatory', deck, HALF * 2 - 3, [[0, DECK_H], [r2(lb), DECK_H]]),
             own('선유교', 'Seonyugyo', span, 1.6, [[r2(la * i / 24), r2(CROWN * smooth(i / 14) if i <= 14 else CROWN - (CROWN - DECK_H) * smooth((i - 14) / 10))] for i in range(25)]),
             own('선유도전망대', 'Seonyudo Observatory', stair, 1.4, [[0, DECK_H], [HALF, DECK_H], [r2(lc - .4), 0], [r2(lc), 0]])]
    decks = [q for b in bridges for q in deck_of(b['pts'], b['w'] - .6)] + deck_of(span, 1.6) + deck_of(stair, 1.3) + [[[r2(x), r2(z)] for x, z in lookout.buffer(-.12).exterior.coords[:-1]]]
    # Under what is raised over land nobody walks: you would stand on it.
    under = unary_union([lookout.buffer(1.4), LineString(stair).buffer(2.25, cap_style=2)]).difference(Point(land).buffer(1.1))

    corridor = LineString(P[4]).buffer(ROAD_W / 2, cap_style=2).union(LineString(P[4][-2:]).buffer(ROAD_W / 2))
    ground = unary_union([isle, bank]); reach = unary_union([ground, corridor])
    c = load('region.json')['closed']; is_shut = shut_cells(c); shapely.prepare(reach); x0, z0, x1, z1 = reach.bounds; runs, cells = [], []
    for j in range(math.floor((z0 - c['z0']) / CELL), math.floor((z1 - c['z0']) / CELL) + 1):
        run = None
        for i in range(math.floor((x0 - c['x0']) / CELL), math.floor((x1 - c['x0']) / CELL) + 2):
            x, z = c['x0'] + i * CELL, c['z0'] + j * CELL
            if is_shut(i, j) and reach.intersects(box(x, z, x + CELL, z + CELL)): cells.append(box(x, z, x + CELL, z + CELL)); run = run or [x, z, x, z + CELL]; run[2] = x + CELL
            elif run: runs.append(run); run = None
        if run: runs.append(run)
    # What stays shut of the opened squares, and the river round it all.
    walls = [ring(g, .1) for g in no_holes(unary_union(cells).difference(reach.buffer(.05)))]
    blocks = [ring(g, .1) for g in no_holes(unary_union([old[0], box(EAST - 25, 150, -3295, 240)]).difference(reach.buffer(.05)))]  # (and the water east of it, by Line 2's bridge)

    paths = {'foot': [], 'bike': [], 'drive': []}; beds = []
    clear = unary_union([under, corridor])
    for e in by.values():
        t = e[2]; h = t.get('highway')
        k = 'bike' if h == 'cycleway' else 'foot' if h in FOOT else 'drive' if h == 'service' else None
        if e[0] != 'w' or not k or t.get('bridge') or t.get('tunnel') or '폐쇄' in t.get('name', ''): continue
        for q in parts(LineString([G(p) for p in e[3]]).intersection(ground.buffer(-.4)).difference(under).simplify(.12)):
            if q.geom_type == 'LineString' and q.length > .8: paths[k].append(q); beds.append(q.buffer(WIDTH[k] / 2 + .25))
    bed = unary_union(beds)

    woods, houses, cars, piers, pitches = [], [], [], [], []
    for e in by.values():
        t = e[2]
        if len(e[3]) < 4 or e[3][0] != e[3][-1]: continue
        g = poly(e); c0 = g.centroid
        if t.get('man_made') == 'pier' and ground.buffer(8).intersects(g): piers.append(ring(g, .05)); continue
        if not ground.contains(c0): continue
        if t.get('building'):
            if e[1] not in SKIP_HOUSES: houses.append({'h': STOREY, 'p': ring(g, .1), 'n': t.get('name', '')})  # (one storey each: no floors on record)
        elif t.get('natural') == 'wood': woods.append(g)
        elif t.get('amenity') == 'parking': cars.append(ring(g, .1))
        elif t.get('leisure') == 'pitch': pitches.append(ring(g, .1))

    # The gardens in the old basins.
    def basin(i): g = poly(by[i]); q = g.minimum_rotated_rectangle.centroid; return q.x, q.y
    px, pz = basin(PURIFY); ax, az = basin(AQUATIC); a, b = U; at = lambda x, z, u, v: (x + a * u - b * v, z + b * u + a * v)
    solid = []
    # the greenhouse on the purifying garden's west third, then four basins stepping down
    glass = rect(*at(px, pz, -3.4, 0), 1.4, 4.6)
    steps = [{'p': rect(*at(px, pz, -.7 + i * 1.72, 0), .72, 4.6), 'h': r2(.62 - i * .14)} for i in range(4)]
    ponds = [{'p': rect(*at(ax, az, -3.9 + i * 2.6, v), 1.05, w), 'h': .2} for i in range(4) for v, w in ((-3.3, 1.3), (2.05, 2.4))]  # (the path goes through between them)
    # the Garden of Green Columns: the clear water tank's columns, between the Story Hall and the Aquatic Garden
    gx, gz = -3421.2, 38.2
    columns = [at(gx, gz, -3 + i * 1.5, -3 + j * 1.5) for i in range(5) for j in range(6)]
    columns = [q for q in columns if bed.distance(Point(q)) > .35 and all(Polygon(h['p']).distance(Point(q)) > .5 for h in houses)]
    # the Garden of Time: the settling tank's walls, open where you walk through
    tx, tz = -3446.7, 23.4; walls_t = []
    for u in (-7.2, -3.6, 0, 3.6, 7.2):
        for v0, v1 in ((-2.8, -1), (1, 2.8)):
            walls_t.append([*at(tx, tz, u, v0), *at(tx, tz, u, v1)])
    for v in (-2.8, 2.8):
        for u in (-7.2, -3.6, 0, 3.6): walls_t.append([*at(tx, tz, u, v), *at(tx, tz, u + 2.6, v)])
    walls_t = [w for w in walls_t if bed.distance(LineString([w[:2], w[2:]])) > .15]
    beds_t = [{'p': rect(*at(tx, tz, u, v), 1.2, .5), 'h': .12} for u in (-5.4, -1.8, 1.8, 5.4) for v in (-1.95, 1.95)]
    beds_t = [q for q in beds_t if not bed.intersects(Polygon(q['p']))]
    solid += [glass] + [q['p'] for q in steps + ponds + beds_t] + [LineString([w[:2], w[2:]]).buffer(.1, cap_style=2).exterior.coords[:-1] for w in walls_t]
    solid += [Point(q).buffer(.16, 2).exterior.coords[:-1] for q in columns]
    rounds = []
    for i, k in ((THEATRE, 'theatre'), (PLAY, 'play')):
        g = poly(by[i]); q = g.centroid; rounds.append({'k': k, 'x': r2(q.x), 'z': r2(q.y), 'r': r2(math.sqrt(g.area / math.pi)),
            'gates': [r2(math.atan2(y - q.y, x - q.x)) for l in paths['foot'] for x, y in (l.coords[0], l.coords[-1]) if abs(math.hypot(x - q.x, y - q.y) - math.sqrt(g.area / math.pi)) < 1.6]})
    solid.append(rect(rounds[1]['x'], rounds[1]['z'], .7, .45))  # (the playground's slide)
    pav = poly(by[PAVILION]); pc = pav.centroid
    solid.append(list(pav.buffer(-.1).exterior.coords)[:-1])
    for q in rounds:  # its wall, open at its gates (on the side of the nearest path if it has none)
        p = Point(q['x'], q['z'])
        if not q['gates']: n = shapely.ops.nearest_points(unary_union(paths['foot']), p)[0]; q['gates'] = [r2(math.atan2(n.y - q['z'], n.x - q['x']))]
        for i in range(20):
            w = (i + .5) / 20 * math.tau
            if min(abs((w - v + math.pi) % math.tau - math.pi) for v in q['gates']) * q['r'] < .75: continue
            solid.append([(q['x'] + math.cos(w + s) * (q['r'] + t), q['z'] + math.sin(w + s) * (q['r'] + t)) for s, t in ((-.157, 0), (.157, 0), (.157, -.14), (-.157, -.14))])

    # Benches and lamps beside the paths (made up): on a side that is clear.
    benches, lamps = [], []; busy = unary_union([bed, under, corridor] + [Polygon(p).buffer(.25) for p in solid] + [Polygon(h['p']).buffer(.4) for h in houses] + [Point(q['x'], q['z']).buffer(q['r'] + .4) for q in rounds])
    for l in paths['foot']:
        for i, s in enumerate(np.arange(3, l.length - 1, 9)):
            a, b = l.interpolate(s - .2), l.interpolate(s + .2); k = a.distance(b); nx, nz = -(b.y - a.y) / k, (b.x - a.x) / k
            for side in (1, -1):
                x, z = (a.x + b.x) / 2 + nx * .95 * side, (a.y + b.y) / 2 + nz * .95 * side
                if busy.distance(Point(x, z)) < .2 or not ground.buffer(-.6).contains(Point(x, z)) or any(math.dist((x, z), q[:2]) < 4 for q in benches + lamps): continue
                (lamps if i % 2 else benches).append([r2(x), r2(z), r2(math.atan2(-nx * side, -nz * side))]); break

    # Trees: close together in the woods on record, here and there on the lawns.
    keep = unary_union([bed, clear.buffer(.6), LineString(P[2]).buffer(ROAD_W / 2 + .8), LineString(span).buffer(1.6)] + [Polygon(p).buffer(.6) for p in solid + cars + pitches] + [Polygon(h['p']).buffer(.8) for h in houses]
                       + [Point(q['x'], q['z']).buffer(q['r'] + .6) for q in rounds] + [Point(q[:2]).buffer(.7) for q in benches + lamps] + [Polygon(rect(tx, tz, 9, 4)), Polygon(rect(gx, gz, 4.4, 5.2)), Point(land).buffer(2.2)])
    trees = []
    def plant(g, step):
        g = g.buffer(-.5).difference(keep)
        if g.is_empty: return
        x0, z0, x1, z1 = g.bounds
        for x in np.arange(x0, x1, step):
            for z in np.arange(z0, z1, step):
                q = Point(x + rnd.uniform(-.4, .4) * step, z + rnd.uniform(-.4, .4) * step)
                if g.contains(q): trees.append((q.x, q.y))
    wood = unary_union(woods)
    plant(wood.intersection(ground), 2.7); plant(isle.difference(wood), 6.5); plant(bank.difference(wood), 9)

    L = lambda p: [[r2(x), r2(z)] for x, z in p]
    xs, zs = zip(*[q for g in parts(ground) for q in g.exterior.coords])
    out = {'source': '© OpenStreetMap contributors (ODbL)',
           'approx': {'columns': 'The Garden of Green Columns: in front of the Story Hall (Seoul city), its outline and how many columns are not on OpenStreetMap',
                      'time': 'The Garden of Time: between the real paths west of the Aquatic Garden; its walls are made up', 'glass': 'The greenhouse: beside the purifying garden, its own outline not on record',
                      'benches': 'Benches and lamps', 'ponds': 'The basins inside the two water gardens: their outlines are real', 'heights': 'Every height; the bridges start at the water\'s edge',
                      'seonyugyo': 'The real footbridge goes on 48 m (at 1/4) over the riverside road'},
           'box': [r1(min(xs)), r1(min(zs)), r1(max(xs)), r1(max(zs))], 'ground': [ring(g, .3) for g in parts(ground)] + [ring(corridor, .1)], 'open': runs,
           'areas': [{'k': 'park', 'p': ring(isle, .1), 'n': 'park'}, {'k': 'park', 'p': ring(bank, .1), 'n': 'bank'}, {'k': 'plaza', 'p': ring(LineString([P[2][0], P[2][-1]]).buffer(ROAD_W / 2 + 1.6, cap_style=2).intersection(isle), .1), 'n': 'gate'}],
           'houses': houses, 'river': blocks, 'walls': walls, 'under': [ring(g, .05) for g in no_holes(under)], 'solid': [L(p) for p in solid],
           'bridges': bridges + foots, 'decks': decks, 'roads': roads, 'paths': {k: [flat(q) for q in v] for k, v in paths.items()}, 'widths': WIDTH,
           'lookout': L(lookout.simplify(.05).exterior.coords[:-1]), 'span': foots[1]['ys'], 'stair': foots[2]['ys'], 'glass': L(glass), 'steps': [{**q, 'p': L(q['p'])} for q in steps], 'ponds': [{**q, 'p': L(q['p'])} for q in ponds],
           'columns': L(columns), 'time': {'walls': [[r2(v) for v in w] for w in walls_t], 'beds': [{**q, 'p': L(q['p'])} for q in beds_t]}, 'rounds': rounds,
           'pavilion': {'x': r2(pc.x), 'z': r2(pc.y), 'p': L(pav.exterior.coords[:-1])}, 'benches': benches, 'lamps': lamps, 'pads': [L(rect(gx, gz, 4, 4.7)), L(rect(tx, tz, 7.6, 3.1))], 'cars': cars, 'pitches': pitches, 'piers': piers, 'trees': [r1(v) for t in trees for v in t]}
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False)
    open(ROOT + 'quarter/places/seonyudo.json', 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; island {isle.area:.0f} m2, south bank {bank.area:.0f} m2; bridges {[b['len'] for b in bridges + foots]}; {sum(q.length for v in paths.values() for q in v):.0f} m of paths; "
          f"{len(houses)} houses, {len(columns)} columns, {len(walls_t)} walls, {len(trees)} trees, {len(benches)} benches, {len(lamps)} lamps, {len(runs)} runs, {len(walls)} walls round, {len(blocks)} river pieces; foot {span[0]}, stairs down to {stair[1]}, island road {P[2]}, south road {P[4]}")


if __name__ == '__main__':
    main(sys.argv[1])
