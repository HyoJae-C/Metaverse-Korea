"""The real buildings between the game's districts at 1/4, for the all-1/4 size
(?scale=quarter, src/game/quarter-fill.js): everything build_quarter.py does
not redo. Without them a district ends in bare ground.

  python3 tools/seoul-city/build_fill.py <work dir>

A tile is { b: buildings, r: lanes, g: lawns and woods, t: trees }. Each building is one box or a simple outline (it is seen from the streets, most
of it across land that is still closed). Kept out: the districts' own ground,
landmarks, parks, water, and the big roads between them. Writes 500 m tiles to
public/regions/another-seoul/quarter/fill/<tx>_<tz>.json and a list of them.
"""
import json, math, os, random, sys, glob, base64
import numpy as np, pyarrow.parquet as pq, shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from build_quarter import ROOT, OLAT, OLON, M_LAT, M_LON, STOREY, FLOORS, load, parts, plain

QUARTER = [os.path.basename(f)[:-5] for f in glob.glob(ROOT + 'quarter/*.json')]
TILE = 500
REACH = 1e4  # m from a street you can walk on: all of Seoul (you see it from the helicopter; on foot 320 would do)
ROAD_K = 0.6  # the big roads between districts, against today's width (src/game/quarter-fill.js)
UNIT = 0.05
CELL = 125  # (src/game/quarter-fill.js CELL: a lawn is cut along it)
TALL = 9  # storeys: from here up it is most likely a block of flats, with lawn and trees round its foot (made up: not on record)

def closed_grid(c):
    bits = np.unpackbits(np.frombuffer(base64.b64decode(c['bits']), np.uint8), bitorder='little')
    return bits[:c['w'] * c['h']].reshape(c['h'], c['w'])

def shapes(m, ox, oz):
    """Everything a district puts on the ground."""
    poly = lambda p: Polygon([(x + ox, z + oz) for x, z in p]).buffer(0)
    out = [poly(a['p']) for a in m.get('areas', [])] + [poly(b['p']) for b in m.get('buildings', [])]
    out += [poly(b['p']) for b in m.get('blockers', []) if len(b['p']) > 2]
    out += [LineString([(x + ox, z + oz) for x, z in r['p']]).buffer(r['w'] / 2) for r in m.get('roads', []) if len(r['p']) > 1]
    for l in m.get('landmarks', []):
        if l.get('site'): out.append(poly(l['site']))
        x, z = (l.get('x') or 0), (l.get('z') or 0)
        if isinstance(l.get('x'), (int, float)): out.append(Point(x + ox, z + oz).buffer(max(l.get('clear') or 0, l.get('r') if isinstance(l.get('r'), (int, float)) else 0, 5)))
    return [g for g in out if not g.is_empty]

def real_lake(m, ox, oz, lake):
    """Songpa without today's enlarged Seokchon Lake, and the ground the real
    one takes (build_lake.py; src/game/quarter-lake.js makes the same change)."""
    mx, mz = lake['shore']['x'], lake['shore']['z']
    here = lambda o: any(math.hypot(x + ox - mx, z + oz - mz) < 160 for x, z in o['p'])
    m = {**m, 'areas': [a for a in m['areas'] if not here(a) or not (a['k'] == 'water' or (a['k'] == 'park' and not a.get('src')))],
         'blockers': [b for b in m['blockers'] if not here(b)],
         'landmarks': [l for l in m['landmarks'] if l['type'] != 'lakeshore' and not (l['type'] == 'blossoms' and here(l))],
         'roads': [r for r in m['roads'] if (r.get('n') or {}).get('en') != 'Seokchon Lake walk']}
    shore = Polygon([(x + mx, z + mz) for x, z in lake['shore']['lakes'][0]['shore']])
    return m, [Polygon(p).buffer(1) for p in lake['parks']] + [shore.buffer(1)]

def greens(work, near, ground, built, feet, roads):
    """The real parks, lawns and woods (OSM) and the trees on them, and trees
    at the foot of the tall blocks (made up). Trees keep off walls and roads."""
    gtree = shapely.STRtree(ground); lawns = []; rnd = random.Random(1); spots = []
    for kind, p, *_ in json.load(open(f'{work}/a.json')):
        if kind == 'water' or len(p) < 3: continue
        g = Polygon(p).buffer(0)
        if g.area < 12 or not near.intersects(g): continue
        g = g.simplify(.5).buffer(0).intersection(near)
        off = [ground[i] for i in gtree.query(g, predicate='intersects')]
        if off: g = g.difference(unary_union(off))
        for q in parts(g):
            if q.geom_type != 'Polygon' or q.area < 12: continue
            x0, z0, x1, z1 = q.bounds
            for cx in range(math.floor(x0 / CELL), math.floor(x1 / CELL) + 1):
                for cz in range(math.floor(z0 / CELL), math.floor(z1 / CELL) + 1):
                    for c in parts(q.intersection(shapely.box(cx * CELL, cz * CELL, (cx + 1) * CELL, (cz + 1) * CELL))):
                        if c.geom_type != 'Polygon' or c.area < 4: continue
                        lawns.append(((cx * CELL // TILE, cz * CELL // TILE), 1 if kind == 'wood' else 0, list(c.simplify(.3).exterior.coords)[:-1]))
            step = 6 if kind == 'wood' else 9
            xs = np.arange(x0 + step / 2, x1, step); zs = np.arange(z0 + step / 2, z1, step)
            if len(xs) and len(zs):
                a = np.array([(x + rnd.uniform(-.4, .4) * step, z + rnd.uniform(-.4, .4) * step) for x in xs for z in zs])
                spots += a[shapely.contains_xy(q, a[:, 0], a[:, 1])].tolist()
    for g in feet:
        ring = g.buffer(1.3, join_style=2).exterior
        for k in range(int(ring.length // 6)):
            q = ring.interpolate(k * 6 + rnd.uniform(0, 3)); spots.append((q.x, q.y))
    pts = shapely.points(np.array(spots)); bad = set()
    for shapes, room in ((built, .7), (roads, .3), (ground, .5)):
        bad |= set(shapely.STRtree(pts).query(shapes, predicate='dwithin', distance=room)[1].tolist())
    return lawns, [p for i, p in enumerate(spots) if i not in bad]

def main(work):
    region = load('region.json'); base = load('base.json'); green = load('base-green.json')
    c = region['closed']; closed = closed_grid(c).copy(); C = c['cell']
    placed = [json.load(open(f)) for f in [ROOT + 'quarter/nanji.json', *sorted(glob.glob(ROOT + 'quarter/places/*.json'))]]  # the real places brought to life (src/game/quarter-places.js)
    for x0, z0, x1, z1 in [r for m in placed for r in m['open']]: closed[round((z0 - c['z0']) / C):round((z1 - c['z0']) / C), round((x0 - c['x0']) / C):round((x1 - c['x0']) / C)] = 0
    keep = []; streets = [LineString(r['p']) for r in base['roads'] if len(r['p']) > 1]
    for d in region['districts']:
        m = load(d['map']); ox, oz = d.get('offset', [0, 0])
        if d['id'] == 'songpa': m, lake = real_lake(m, ox, oz, load('quarter/lake.json')); keep += lake
        streets += [LineString([(x + ox, z + oz) for x, z in r['p']]) for r in m.get('roads', []) if len(r['p']) > 1 and not r.get('bike')]; g = shapes(m, ox, oz)
        if d['id'] in QUARTER:
            made = [Polygon([(x + ox, z + oz) for x, z in b['p']]).buffer(0) for b in m['buildings'] if plain(b) or d['id'] == 'bukchon']
            grow = 7 if d['id'] == 'bukchon' else 12
            zone = unary_union([b.buffer(grow) for b in made] + [LineString([(x + ox, z + oz) for x, z in r['p']]).buffer(12 if grow == 12 else 6) for r in m['roads'] if d['id'] == 'bukchon' or (r['k'] != 'walk' and plain(r))]).buffer(6).buffer(-6)
            keep += [Polygon(q.exterior) for q in parts(zone)] + [q.buffer(1) for q in g]
        else:  # (laid out by hand: its yards and lawns stay open)
            keep += [q for q in parts(unary_union([q.buffer(14) for q in g]).buffer(-6))]
        for l in m.get('landmarks', []):
            if l['type'] == 'gimpoairport':  # the airfield and the square in front of it (src/game/gimpo-forecourt.js)
                U, V, x, z = l['u'], l['v'], l['x'] + ox, l['z'] + oz
                at = lambda u, v: (x + u * U[0] + v * V[0], z + u * U[1] + v * V[1])
                keep += [Polygon([at(-95, 0), at(200, 0), at(200, 190), at(-95, 190)]).buffer(0)]
        for q in m.get('streams', []):
            keep.append(LineString([(x + q['at'][0] + ox, z + q['at'][1] + oz) for x, z in q.get('path') or [[0, 0], [q['len'], 0]]]).buffer(q['w'] / 2 + 3, cap_style=2))
    keep += [Polygon(w['p']).buffer(1) for w in region.get('water', [])] + [Polygon(a['p']).buffer(1) for a in base['areas'] + green['areas']]
    keep += [Polygon(a['p']).buffer(1) for a in base.get('decks', [])]
    keep += [Polygon(p).buffer(1) for m in placed for p in m['ground']]
    big = [r for r in base['roads'] + region.get('links', []) if len(r['p']) > 1]
    for id in QUARTER:  # (what the districts' own files have already)
        q = load(f'quarter/{id}.json'); u = q.get('unit')
        if not u: continue  # (a site: ddp, lake, stream)
        for f in q['buildings']:
            p = np.cumsum(np.reshape(f[1:], (-1, 2)), axis=0) * u
            if len(p) > 2: keep.append(Polygon(p).buffer(.1))
    keep += [Point(e['at']).buffer(6) for st in region['subway']['stations'] for e in st['exits']]
    ground = parts(unary_union([k.buffer(0) for k in keep])); gtree = shapely.STRtree(ground)  # (no lane runs over these)
    beds = [LineString(r['p']).buffer(r['w'] * ROAD_K / 2 + .4) for r in big]; btree = shapely.STRtree(beds)
    keep = unary_union(ground + [b.buffer(1.2) for b in beds]); pieces = parts(keep)

    t = pq.read_table(f'{work}/overture.parquet', columns=['height', 'num_floors', 'class', 'geometry'])
    geo = shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
    geo = shapely.transform(geo, lambda a: np.column_stack([(a[:, 0] - OLON) * M_LON / 4, -(a[:, 1] - OLAT) * M_LAT / 4]))
    heights, floors, classes = (t.column(k).to_pylist() for k in ('height', 'num_floors', 'class'))
    pts = shapely.get_coordinates(shapely.centroid(geo)); area = shapely.area(geo)
    # near a street you can walk on (the bike paths through closed land don't count)
    reach = shapely.STRtree(streets)
    d = np.full(len(pts), 1e9)
    near = reach.query_nearest(shapely.points(pts), max_distance=REACH, return_distance=True, all_matches=False)
    d[near[0][0]] = near[1]; d[area < 1.6] = 1e9
    # solid where the ground under it is open (or one square away)
    grown = np.pad(closed, 1, constant_values=1) == 0
    grown = np.logical_or.reduce([np.roll(grown, q, (0, 1)) for q in ((a, b) for a in (-1, 0, 1) for b in (-1, 0, 1))])[1:-1, 1:-1]
    ix = np.floor((pts[:, 0] - c['x0']) / C).astype(int); iz = np.floor((pts[:, 1] - c['z0']) / C).astype(int)
    d[(ix < 0) | (iz < 0) | (ix >= c['w']) | (iz >= c['h'])] = 1e9
    cand = np.nonzero(d < REACH)[0]
    hit = set(shapely.STRtree(geo[cand]).query(pieces, predicate='intersects')[1].tolist())  # (asked this way round, each big piece is prepared once)
    tiles = {}; n = 0; solid = 0; lanes = 0; streets_near = shapely.box(c['x0'], c['z0'], c['x0'] + c['w'] * C, c['z0'] + c['h'] * C) if REACH > 5000 else shapely.union_all(streets).buffer(REACH * .8, quad_segs=2); shapely.prepare(streets_near)
    tile_of = lambda x, z: tiles.setdefault((math.floor(x / TILE), math.floor(z / TILE)), {'b': [], 'r': [], 'g': [], 't': []})
    KINDS = ['A', 'B', 'C', 'D']  # (as src/game/quarter-fill.js LANES; no service roads, no footpaths: too many, too thin)
    for w in json.load(open(f'{work}/r.json')):
        if w[0] not in KINDS or w[1] == 2 or len(w[2]) < 2: continue
        l = LineString(w[2])
        if not streets_near.intersects(l): continue
        l = l.simplify(.3).intersection(streets_near)
        off = [ground[i] for i in gtree.query(l, predicate='intersects')] + ([beds[i] for i in btree.query(l, predicate='intersects')] if w[0] in 'AB' else [])
        if off: l = l.difference(unary_union(off))
        for q in parts(l):
            if q.geom_type != 'LineString' or q.length < 2: continue
            m = q.interpolate(.5, normalized=True); tx, tz = math.floor(m.x / TILE), math.floor(m.y / TILE)
            c0 = [(round((x - tx * TILE) / .1), round((z - tz * TILE) / .1)) for x, z in q.coords]
            flat = [KINDS.index(w[0]), *c0[0]]
            for a, b in zip(c0, c0[1:]): flat += [b[0] - a[0], b[1] - a[1]]
            tile_of(m.x, m.y)['r'].append(flat); lanes += 1
    built = []; feet = []; laid = []  # outlines, the tall ones' outlines, the lanes' beds
    for t0 in tiles.items():
        for f in t0[1]['r']:
            x, z = f[1], f[2]; p = [(x, z)]
            for j in range(3, len(f), 2): x += f[j]; z += f[j + 1]; p.append((x, z))
            laid.append(LineString([(t0[0][0] * TILE + a * .1, t0[0][1] * TILE + b * .1) for a, b in p]).buffer(1.9))
    for k, i in enumerate(cand):
        if k in hit: continue
        g = max(parts(geo[i]), key=lambda q: q.area, default=None)
        if g is None: continue
        g = Polygon(g.exterior).simplify(.35)
        if len(g.exterior.coords) > 9 or g.area < 14 or not g.is_valid:
            r = shapely.minimum_rotated_rectangle(g)
            if r.geom_type != 'Polygon' or r.area <= 0: continue
            s = math.sqrt(min(1, g.area / r.area)); g = shapely.affinity.scale(r, s, s)
        ring = [(round(x / UNIT), round(z / UNIT)) for x, z in g.exterior.coords[:-1]]
        ring = [q for j, q in enumerate(ring) if q != ring[j - 1]]
        if len(ring) < 3: continue
        rnd = random.Random(int(i))
        if heights[i] and heights[i] > 1: f = heights[i] / 3.3
        elif floors[i]: f = floors[i]
        else:
            real = area[i] * 16
            f = FLOORS.get(classes[i] or '') or (2 if real < 150 else 3 if real < 600 else 5 if real < 2500 else 6)
            if f > 1: f += rnd.choice((-1, 0, 0, 1, 1) if f > 2 else (0, 0, 1))  # (made up: no height on record)
        x, z = pts[i]; open_ = bool(grown[iz[i], ix[i]])
        flat = [max(1, round(f)) * (1 if open_ else -1), *ring[0]]
        for a, b in zip(ring, ring[1:]): flat += [b[0] - a[0], b[1] - a[1]]
        tx, tz = math.floor(x / TILE), math.floor(z / TILE)
        flat[1] -= tx * TILE / UNIT; flat[2] -= tz * TILE / UNIT
        flat = [int(v) for v in flat]
        tile_of(x, z)['b'].append(flat); n += 1; solid += open_
        built.append(g)
        if f >= TALL: feet.append(g)
    lawns, trees = greens(work, streets_near, ground, built, feet, laid + [b.buffer(.5) for b in beds])
    for (tx, tz), kind, ring in lawns:
        c0 = [(round((x - tx * TILE) / .1), round((z - tz * TILE) / .1)) for x, z in ring]
        flat = [kind, *c0[0]]
        for a, b in zip(c0, c0[1:]): flat += [b[0] - a[0], b[1] - a[1]]
        tile_of(tx * TILE, tz * TILE)['g'].append(flat)
    for x, z in trees:
        tx, tz = math.floor(x / TILE), math.floor(z / TILE)
        if (tx, tz) in tiles: tiles[tx, tz]['t'] += [round((x - tx * TILE) / .1), round((z - tz * TILE) / .1)]
    out = ROOT + 'quarter/fill/'; os.makedirs(out, exist_ok=True)
    for f in glob.glob(out + '*.json'): os.remove(f)
    for (tx, tz), l in tiles.items(): json.dump(l, open(f'{out}{tx}_{tz}.json', 'w'), separators=(',', ':'))
    json.dump({'tile': TILE, 'unit': UNIT, 'storey': STOREY, 'laneUnit': .1, 'tiles': sorted([list(k) for k in tiles])}, open(out + 'index.json', 'w'), separators=(',', ':'))
    print(f'{n} buildings ({solid} on open land) in {len(tiles)} tiles, {lanes} lanes, {len(lawns)} lawns, {len(trees)} trees, {sum(os.path.getsize(f) for f in glob.glob(out + "*.json")) / 1e6:.1f} MB; busiest', max(len(t['b']) for t in tiles.values()))

if __name__ == '__main__':
    main(sys.argv[1])
