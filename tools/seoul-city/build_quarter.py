"""The real streets and buildings of one of the game's districts at 1/4, for the
all-1/4 size (?scale=quarter, src/core/world-scale.js, src/game/quarter-map.js).

Today's plain blocks are made up and 4 to 5 times too wide for a true quarter,
so they are not shrunk but replaced: Overture's footprints (OSM + Shi et al.
2023) and OSM's roads take their place inside the district. Landmarks' own
buildings, plazas, parks and walks stay, and each shop moves to the nearest
real wall on a street.

  python3 tools/seoul-city/build_quarter.py <work dir> <district id> [...]

<work dir> holds overture.parquet and r.json (extract.py, overture.py).
"""
import json, math, sys, os, random
import numpy as np, pyarrow.parquet as pq, shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
import secure

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/regions/another-seoul/')
OLAT, OLON = 37.5446, 127.0557
M_LAT = math.pi / 180 * 6378137
M_LON = M_LAT * math.cos(OLAT * math.pi / 180)
STOREY = 3.3 / 4
LOW = {'e2865576-efe7-4367-a2c8-6b89c1f1f405': 1, 'd5abe481-15aa-48ec-b114-25fa60cfc846': 1,
       'ef7fb18d-940a-4299-94f5-6742aa6127ac': 0}  # the History & Culture Park's museum and hall: no floors on record, one storey (not five by their size); 0: left out, a star-shaped roof between the two digs, not a block of flats
UNIT = 0.05
ROAD = {'A': ('primary', 3.4), 'B': ('secondary', 3), 'C': ('tertiary', 2.6), 'D': ('residential', 1.7), 'E': ('service', 1.2), 'F': ('walk', 1)}
FLOORS = {'house': 2, 'detached': 2, 'apartments': 13, 'residential': 3, 'commercial': 5, 'retail': 2, 'office': 9, 'school': 4,
          'university': 5, 'industrial': 3, 'warehouse': 2, 'church': 3, 'hospital': 7, 'hotel': 12, 'garage': 1, 'roof': 1}
PLAIN = {'p', 'h', 'f', 'it', 'gy', 'nk', 'y', 'y0', 'shop', 'main'}  # a made-up block or street; anything else on it is a place's own (src/game/quarter-map.js: the same rule)
SLOPES = {'itaewon': 'gy', 'dongmyo': 'nk'}  # a sloped street's flag: its own module draws its roads (src/game/gyeongnidan.js, naksan.js)
SITES = {'euljiro': 'ddp', 'gyeongbokgung': 'stream'}  # quarter/<file>.json: a place built for this size, in today's place (src/game/quarter-sites.js)
plain = lambda x: not (set(x) - PLAIN - {'k', 'w', 'n'}) if 'k' in x else not (set(x) - PLAIN)
# Streets that carry a note but are only streets, so they go too; and one that is a place's own though it has none.
REDO = {'songpa': {'Jamsil-ro', 'Ogeum-ro'}, 'seonjeongneung': {'Seolleung-ro 100-gil', 'Bongeunsa-ro 68-gil'}}
STAYS = {'songpa': {'Modu Land Bridge'}}
def street(id, r):
    en = (r.get('n') or {}).get('en')
    return r['k'] != 'walk' and (en in REDO.get(id, ()) or (plain(r) and en not in STAYS.get(id, ())))
# Seongsu's shops close in on its square (Yozi 2026-12-26: "가게들도 조금더 밀집해야될것같아
# 광장근처로"): at this share of their way from it. Not the info centre, the bank by the
# station, the fish market, the hut in the woods, the batting cages and the arcade, which are places of their own.
CLOSER = {'seongsu': ([-25, 33], .5, 165, {'info-center', 'seoul-bank-seongsu', 'seongsu-fishmarket', 'hut-hedgehog', 'homerun-batting', 'punch-arcade', 'seongsu-popup-escape'})}
def closer(id, s, at):
    c, k, reach, stay = CLOSER.get(id, (at, 1, 0, ()))
    return at if s['id'] in stay or s['id'] in ASTREET or not 20 < math.dist(at, c) < reach else [c[0] + (at[0] - c[0]) * k, c[1] + (at[1] - c[1]) * k]
SHOP_WALL, SHOP_GAP = 1.8, 2.3  # a shop's wall, and the room between two shops' doors

VILLAGE = 'bukchon'
FRONT_K = 3.3 / 4 / 3.2  # a hanok's parts against today's (core/world-scale.js FRONT_K)

load = lambda f: json.load(open(ROOT + f))

# Today's Seongsu Square, 75 m long and 36 m deep, is six real blocks at 1/4. It
# keeps the southern row, from the lane by Ongi Cafe down to the alleys; the four
# blocks to the north are the real ones again (Yozi 2026-12-26: small people fill
# less of it). By the first point of the area it replaces.
SQUARES = {'seongsu': [[[-55.9, -7.6], [[-64.4, 15.2], [-40.2, 24], [-24.3, 29.8], [5.6, 41.5], [6.3, 41.7], [2, 53.1], [-68.7, 26.6]]]]}

def parts(g):
    return [q for q in getattr(g, 'geoms', [g]) if q.geom_type in ('Polygon', 'LineString')]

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

# Seoul Arts Center, 50% today, back at 1/4 round the crossing in front of it (src/core/shrunk-places.js).
HALF = {'arts-center'}
def half(m):
    small = lambda o: {**o, **({'p': [[x / 2, z / 2] for x, z in o['p']]} if 'p' in o else {}), **({'w': o['w'] / 2} if 'w' in o else {})}
    return {**m, **{k: [small(o) for o in m.get(k, [])] for k in ('areas', 'buildings', 'blockers', 'roads')}}

def shop_bays(L):  # (core/hanok.js shopBays)
    n = 3 if L > 16 else 2
    return [-L / 2 + .3 + (i + .5) * (L - .6) / n for i in range(n)]

# A shop whose nearest wall is in a yard nobody can walk into: looked for from the street outside it.
ASTREET = {'banjjak-earrings': [-1119.5, -717.4],
           'golmok-chicken': [-17.3, 28.1], 'chorok-plants': [-27.5, 24.2],  # (back on the square: they left it when #1305 opened it up)
           'maison-seoulsup': [1.1, 57.4],  # (its nearest wall is in a gap between two houses: the game hung it over Clear Lab's door)
           # (from farther out to the row that faces it)
           'tracer': [-53, 18.5], 'kiwami-sushi': [-48, 20.3], 'monoroom': [-43, 22.2], 'lip-blue': [-37.5, 24.1], 'basic-mood': [-13, 32.8], 'name-studio': [-5, 36]}

def village(m, off, region, stores, geo, tree, floors, classes, ways, lines, wtree):
    """Bukchon: the real plots along the real lanes, drawn as hanok
    (core/hanok.js). Which plots hold a hanok is not on record, so every small
    house in the village is one (made up); shops, schools and big buildings are
    plain. The Open House and the three homes open to visitors go by the people:
    you walk into them."""
    ox, oz = off
    poly = lambda p: Polygon([(x + ox, z + oz) for x, z in p]).buffer(0)
    old = [poly(b['p']) for b in m['buildings']]
    zone = unary_union([b.buffer(7) for b in old] + [LineString([(x + ox, z + oz) for x, z in r['p']]).buffer(6) for r in m['roads']]).buffer(3).buffer(-3)
    zone = unary_union([Polygon(q.exterior) for q in parts(zone)])
    stays = [poly(b['p']).buffer(.8) for b in m['buildings'] if b.get('visit')]
    oh = next(l for l in m['landmarks'] if l['type'] == 'openhouse')
    k = oh['sc'][0]
    stays.append(shapely.box(oh['x'] - oh['w'] / 2 * k, oh['z'] - oh['d'] / 2 * k, oh['x'] + oh['w'] / 2 * k, oh['z'] + oh['d'] / 2 * k + 2))
    stays[-1] = shapely.affinity.translate(stays[-1], ox, oz)
    keep = [b['p'][0] for b in m['blockers'] if any(s.contains(poly(b['p']).centroid) for s in stays)]
    # (the three homes are drawn at the people's size round their gates: src/game/quarter-landmarks.js walkIns)
    homes = [b for b in m['buildings'] if b.get('visit')]
    for i, b in enumerate(homes):
        x0, z0, x1, z1 = poly(b['p']).bounds; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; ux, uz = b['fr']
        deep = max((x + ox - cx) * ux + (z + oz - cz) * uz for x, z in b['p'])
        stays[i] = shapely.affinity.scale(poly(b['p']), .47, .47, origin=(cx + ux * deep, cz + uz * deep)).buffer(.8)
    stays += [Point(l['x'] + ox, l['z'] + oz).buffer(.8) for l in m['landmarks'] if l['type'] == 'sign']
    stays += [poly(a['p']) for a in m['areas']] + [Point(e['at']).buffer(5) for st in region['subway']['stations'] for e in st['exits']]
    stay = unary_union(stays); shapely.prepare(zone); shapely.prepare(stay)
    named = [(LineString([(x + ox, z + oz) for x, z in r['p']]), r) for r in m['roads'] if r.get('n')]
    roads = []; beds = []
    for i in wtree.query(zone, predicate='intersects'):
        w = {'A': 3, 'B': 3, 'C': 2.6, 'D': 1.7}.get(ways[i][0], 1.3)
        for q in parts(shapely.intersection(lines[i], zone).difference(unary_union(stays[:4]))):
            if q.geom_type != 'LineString' or q.length < 1: continue
            r = {'k': 'walk', 'w': w, 'p': [[round(x, 1), round(z, 1)] for x, z in q.coords]}
            mid = q.interpolate(q.length / 2)
            near = min(named, key=lambda n: n[0].distance(mid), default=None)
            if near and near[0].distance(mid) < 2.5: r['n'] = near[1]['n']
            roads.append(r); beds.append(q.buffer(w / 2, cap_style=2))
    bed = unary_union(beds); shapely.prepare(bed)
    out = []; hanok = []; rects = []
    for i in sorted(tree.query(zone, predicate='intersects')):
        g = max(parts(geo[i]), key=lambda q: q.area, default=None)
        if g is None or not zone.contains(g.representative_point()) or stay.intersects(g.representative_point()): continue
        small = g.area * 16 < 260 and (floors[i] or 1) <= 2 and (classes[i] or 'house') in ('house', 'detached', 'residential', 'retail')
        g = Polygon(g.exterior).buffer(0).difference(bed).difference(stay)
        g = max(parts(g), key=lambda q: q.area, default=None)
        if g is None or g.area < 1.5: continue
        r = shapely.minimum_rotated_rectangle(g)
        if small and r.geom_type == 'Polygon':
            for _ in range(9):  # (a square house on an uneven plot: drawn in until it is clear of the lane)
                if r.intersection(bed).area + r.intersection(stay).area < .02 and all(r.intersection(rects[j]).area < .04 for j in range(len(rects)) if rects[j].distance(r) < .01): break
                r = shapely.affinity.scale(r, .92, .92)
            c = list(r.exterior.coords)[:4]
            sides = sorted((bed.distance(Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)), j) for j, (a, b) in enumerate(zip(c, c[1:] + c[:1])))
            j = sides[0][1]; a, b = c[j], c[(j + 1) % 4]; mx, mz = r.centroid.x, r.centroid.y
            fx, fz = (a[0] + b[0]) / 2 - mx, (a[1] + b[1]) / 2 - mz; L = math.hypot(fx, fz)
            if L < .45 or math.dist(a, b) < 1.1: continue
            hanok.append({'p': [[round(x, 2), round(z, 2)] for x, z in c], 'fr': [round(fx / L, 4), round(fz / L, 4)], 'gap': sides[0][0], 'L': math.dist(a, b), 'f': ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)}); rects.append(r)
        else:
            g = Polygon(g.exterior).simplify(.15)
            ring = [(round(x / UNIT), round(z / UNIT)) for x, z in g.exterior.coords[:-1]]
            n = max(1, min(4, round(floors[i] or (2 if g.area * 16 < 600 else 3))))
            flat = [n, *ring[0]]
            for a, b in zip(ring, ring[1:]): flat += [b[0] - a[0], b[1] - a[1]]
            out.append(flat); rects.append(g)
    # Shops in hanok: each takes the nearest free house on a lane with room for two bays.
    moved = {}; far = []
    for s in stores:
        if s.get('front') != 'hanok' or not zone.contains(Point(s['at'])): continue
        free = [h for h in hanok if not h.get('shop') and h['L'] >= 2.2 and h['gap'] < 1.2 and math.dist(h['f'], s['at']) < 60]
        for h in sorted(free, key=lambda h: math.dist(h['f'], s['at'])):
            fx, fz = h['fr']; t = shop_bays(h['L'] / FRONT_K)[0] * FRONT_K
            x, z = h['f'][0] - fz * t + fx * .25, h['f'][1] + fx * t + fz * .25  # (along the front: hanok.js lot's own x)
            p = Point(x + fx * .8, z + fz * .8)
            if any(q.distance(p) < .3 for q in rects) or stay.distance(p) < .3: continue
            h['shop'] = 1; moved[s['id']] = [[round(x, 2), round(z, 2)]]; far.append(math.dist((x, z), s['at'])); break
        else: print('  no house for', s['id'])
    houses = [{'p': h['p'], 'fr': h['fr'], **({'shop': 1} if h.get('shop') else {})} for h in hanok]
    return {'unit': UNIT, 'storey': STOREY, 'keepRoads': [], 'keepBlockers': keep, 'drop': ['lanewalls', 'planters'], 'roads': roads, 'buildings': out, 'hanok': houses, 'stores': moved}, far, zone

# Today's district map with a site as it will be: what quarter-sites.js does.
def with_site(m, site):
    m = dict(m)
    for k, gone in site['drop'].items():
        at = lambda o: o['at'] if k == 'streams' else [o['x'], o['z']] if k == 'landmarks' and 'x' in o else o.get('p', [None])[0]
        m[k] = [o for o in m[k] if at(o) not in gone] + site[k]
    return m

# A made-up street whose real one runs elsewhere: the real one, through this point, takes its name (Find Santa walks it by name).
MOVED = {'itaewon': [('World Food Street', (-1391.2, 268.8))]}  # Itaewon-ro 27ga-gil
# Shops out in a park, no real wall near: they keep their own building, this much of today's size (made up ones go with the people).
OWN_ROOM = {'seoul-forest-culture': .57, 'forest-gallery-1': .57, 'forest-gallery-2': .57, 'forest-gallery-3': .57, 'botanic-cactus-house': 1}

def main(work, ids):
    region = load('region.json')
    stores = load('stores.json')['stores']
    t = pq.read_table(f'{work}/overture.parquet', columns=['id', 'height', 'num_floors', 'class', 'geometry'])
    geo = shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
    geo = shapely.transform(geo, lambda a: np.column_stack([(a[:, 0] - OLON) * M_LON / 4, -(a[:, 1] - OLAT) * M_LAT / 4]))
    geo[shapely.STRtree(geo).query(secure.sites(work), predicate='intersects')] = shapely.Polygon()  # (secure.py)
    heights, floors, classes = (t.column(c).to_pylist() for c in ('height', 'num_floors', 'class'))
    for i, o in enumerate(t.column('id').to_pylist()): floors[i] = LOW.get(o, floors[i])
    tree = shapely.STRtree(geo)
    ways = [r for r in json.load(open(f'{work}/r.json')) if r[0] in ROAD and r[1] != 2 and len(r[2]) > 1]
    shut = secure.sites(work); ways = [r for r in ways if not shut.contains(LineString(r[2]))]
    lines = [LineString(r[2]) for r in ways]
    wtree = shapely.STRtree(lines)
    maps = {d['id']: (half(load(d['map'])) if d['id'] in HALF else load(d['map']), d.get('offset', [0, 0])) for d in region['districts']}
    for id, list_ in SQUARES.items():
        for a in maps[id][0]['areas']: a['p'] = next((p for at, p in list_ if a['k'] == 'plaza' and a['p'][0] == at), a['p'])
    # (The sites build_ddp.py and build_stream.py made: run those first.)
    ddp = load('quarter/ddp.json'); freed = {}
    for id, file in SITES.items():
        m, o = maps[id]; site = load(f'quarter/{file}.json'); gone = site['drop']
        freed[id] = [b['p'] for b in m['buildings'] if b['p'][0] in gone['buildings']], [r for r in m['roads'] if r['p'][0] in gone.get('roads', []) and r['k'] != 'walk']
        maps[id] = with_site(m, site), o
    for st in region['subway']['stations']:
        for e in st['exits']: e.update(ddp['exits'].get(st['id'], {}).get(str(e['n']), {}))
    paved = [Polygon([(x + maps['euljiro'][1][0], z + maps['euljiro'][1][1]) for x, z in a['p']]) for a in ddp['areas'] if a['k'] == 'paving'][0]  # (no path is drawn over it)
    lake = []
    if 'songpa' in ids:
        m, o = maps['songpa']; m, lake = real_lake(m, *o, load('quarter/lake.json')); maps['songpa'] = m, o
    # What stays everywhere: parks, plazas, water, walls, landmarks and their buildings.
    keep_all = [*lake]; own = []; cut = []  # (cut: no street runs over these)
    for id, (m, (ox, oz)) in maps.items():
        poly = lambda p: Polygon([(x + ox, z + oz) for x, z in p]).buffer(0)
        keep_all += [poly(a['p']) for a in m.get('areas', []) if a['k'] != 'paving']
        own += [poly(b['p']) for b in m.get('buildings', []) if not plain(b) or id not in ids]
        keep_all += [poly(b['p']).buffer(0.5) for b in m.get('blockers', []) if len(b['p']) > 2]
        for l in m.get('landmarks', []):
            if l.get('site'): keep_all.append(poly(l['site']))
            elif isinstance(l.get('x'), (int, float)): keep_all.append(Point(l['x'] + ox, l['z'] + oz).buffer(l.get('clear') or 3))
        keep_all += [LineString([(x + ox, z + oz) for x, z in r['p']]).buffer(r['w'] / 2 + .3) for r in m.get('roads', []) if not plain(r) and not street(id, r)]
        r = m['meta'].get('ridge')
        if r:  # (Naksan: the city wall on the crest, and its gate)
            cut += [LineString([(p[0] + ox, p[1] + oz) for p in r['line']]).buffer(1.6), Point(r['gate']['x'] + ox, r['gate']['z'] + oz).buffer(6)]
        for q in m.get('streams', []):  # (a sunken stream, along its path or straight along x; k: drawn smaller, its own metres)
            k = q.get('k', 1); bank = LineString([(x * k + q['at'][0] + ox, z * k + q['at'][1] + oz) for x, z in q.get('path') or [[0, 0], [q['len'], 0]]])
            cut.append(bank.buffer(q['w'] / 2 * k + (1.5 if k < 1 else 1), cap_style=2))
            # (the real road each side of it, which the wider channel pushes out: the site has its own)
            if k < 1: beside = bank.buffer(q['w'] / 2 * k + 5.5)
    keep_all += [Polygon(w['p']).buffer(0) for w in region.get('water', [])]
    keep_all += [Point(e['at']).buffer(5) for st in region['subway']['stations'] for e in st['exits']]  # (stairs at today's size)
    # (A place's buildings with the yards between them: a palace, a hanok village.)
    cut += parts(unary_union([b.buffer(8) for b in own]).buffer(-7))
    keep_all = unary_union(keep_all + cut); cut = unary_union(cut); done = Polygon()
    for id in ids:
        m, (ox, oz) = maps[id]
        if id == VILLAGE:
            data, far, zone = village(m, (ox, oz), region, stores, geo, tree, floors, classes, ways, lines, wtree)
            done = done.union(zone)
            json.dump(data, open(f'{ROOT}quarter/{id}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
            print(f"{id}: {len(m['buildings'])} -> {len(data['hanok'])} hanok + {len(data['buildings'])} others, {len(data['roads'])} lanes, {len(data['stores'])} shops moved, median {np.median(far or [0]):.1f} m, max {max(far or [0]):.1f} m")
            continue
        old = [r for r in m['roads'] if street(id, r)]
        oldL = [LineString([(x + ox, z + oz) for x, z in r['p']]) for r in old]
        poly = lambda p: Polygon([(x + ox, z + oz) for x, z in p]).buffer(0)
        made = [poly(b['p']) for b in m['buildings'] if plain(b)]
        gone, streets = freed.get(id, ([], []))  # (today's place was bigger: real blocks on the ground it leaves, no farther: build_fill.py has the rest)
        made += [poly(p).buffer(-12 if id == 'euljiro' else 0) for p in gone]
        old += streets; oldL += [LineString([(x + ox, z + oz) for x, z in r['p']]) for r in streets]
        # The ground to redo: round today's blocks and streets, less what stays.
        zone = unary_union([b.buffer(12) for b in made] + [l.buffer(12) for l in oldL]).buffer(6).buffer(-6)
        zone = unary_union([Polygon(q.exterior) for q in parts(zone)])
        zone = zone.difference(done); done = done.union(zone)
        stay = keep_all.intersection(zone.buffer(5))
        land = zone.difference(stay)
        shapely.prepare(zone); shapely.prepare(land)

        slope = SLOPES.get(id); hill = None
        if slope == 'gy':
            h = m['meta']['hill']; f = h['fade']; w = h['win']
            hill = shapely.box(h['at'][0] + ox + w[0], h['at'][1] + oz + w[1] - f, h['at'][0] + ox + w[2] + f, h['at'][1] + oz + h['zs'])
        elif slope: hill = unary_union([poly(b['p']).buffer(14) for b in m['buildings'] if b.get(slope)])
        roads = []; beds = []; named = [(l, r) for l, r in zip(oldL, old) if r.get('n') and not any(o is r for o in streets if o['n']['en'] == 'Cheonggyecheon-ro')]
        for i in wtree.query(zone, predicate='intersects'):
            kind, w = ROAD[ways[i][0]]
            if ways[i][0] in 'BC' and lines[i].intersection(beside).length > .8 * lines[i].length: continue
            for q in parts(shapely.intersection(lines[i], zone).difference(cut)):
                if q.geom_type != 'LineString' or q.length < 1.5 or (kind in ('walk', 'service') and paved.contains(q.centroid)): continue
                p = [[round(x, 1), round(z, 1)] for x, z in q.coords]
                a = q.interpolate(q.length * .4); b = q.interpolate(q.length * .6)
                r = {'k': kind, 'w': w, 'p': p}
                best = None
                for l, o in named:  # (the game's names, for the street they lie along)
                    s, e = l.project(a), l.project(b)
                    if max(l.distance(a), l.distance(b)) < 6 and abs(e - s) > .85 * a.distance(b) and kind not in ('service', 'walk'):
                        c = l.distance(a) + l.distance(b)
                        if best is None or c < best[0]: best = (c, o)
                if best: r['n'] = best[1]['n']
                for en, at in MOVED.get(id, []):
                    if q.distance(Point(at)) < .1: r['n'] = next(o['n'] for o in m['roads'] if (o.get('n') or {}).get('en') == en)
                if hill is not None and hill.intersects(q):
                    r[slope] = 1
                    if best and best[1].get('main'): r['main'] = 1
                roads.append(r); beds.append(q.buffer(max(.4, w / 2 - .1), cap_style=2))
        bed = unary_union(beds); shapely.prepare(bed)

        out = []; walls = []; polys = []; known = 0
        for i in sorted(tree.query(zone, predicate='intersects')):
            g = max(parts(geo[i]), key=lambda q: q.area, default=None)
            if floors[i] == 0: continue
            if g is None or not land.contains(g.representative_point()): continue
            g = Polygon(g.exterior).simplify(0.2).buffer(0).difference(bed).difference(stay)
            g = max(parts(g), key=lambda q: q.area, default=None)
            if g is None or g.area < 1.5: continue
            g = Polygon(g.exterior).simplify(0.12)
            ring = [(round(x / UNIT), round(z / UNIT)) for x, z in g.exterior.coords[:-1]]
            ring = [q for k, q in enumerate(ring) if q != ring[k - 1]]
            if len(ring) < 3: continue
            rnd = random.Random(int(i))
            if heights[i] and heights[i] > 1: n = heights[i] / 3.3; known += 1
            elif floors[i]: n = floors[i]; known += 1
            else:
                real = g.area * 16
                n = FLOORS.get(classes[i] or '') or (2 if real < 150 else 3 if real < 600 else 5 if real < 2500 else 6)
                if n > 1: n += rnd.choice((-1, 0, 0, 1, 1) if n > 2 else (0, 0, 1))  # (made up: no height on record)
            n = max(1, round(n))
            flat = [n, *ring[0]]
            for a, b in zip(ring, ring[1:]): flat += [b[0] - a[0], b[1] - a[1]]
            out.append(flat); polys.append(Polygon([(x * UNIT, z * UNIT) for x, z in ring]))
        ptree = shapely.STRtree(polys)
        blocked = lambda x, z, r: len(ptree.query(Point(x, z).buffer(r), predicate='intersects')) > 0 or not zone.contains(Point(x, z))
        fronts = unary_union([Polygon(p) for _, p in SQUARES.get(id, [])])  # (a square's row may stand back from the lane)
        for g in polys:
            c = list(shapely.geometry.polygon.orient(g, 1).exterior.coords)
            for (x1, z1), (x2, z2) in zip(c, c[1:]):
                L = math.dist((x1, z1), (x2, z2))
                if L < SHOP_WALL: continue
                nx, nz = (z2 - z1) / L, -(x2 - x1) / L
                k = max(1, int(L / SHOP_GAP))
                for j in range(k):
                    f = (j + .5) / k; x, z = x1 + (x2 - x1) * f, z1 + (z2 - z1) * f
                    front = Point(x + nx * .6, z + nz * .6)
                    if bed.distance(front) < 1.6 or (fronts.distance(front) < 4.5 and fronts.distance(front) < fronts.distance(Point(x, z))): walls.append((x, z, nx, nz))
        W = np.array([w[:2] for w in walls])
        moved = {}; taken = []; far = []
        for s in stores:
            if s['id'] in ddp['stores'] or s.get('open') or s.get('hanpark') or s.get('below') or s.get('carts') or s.get('front') == 'landmark' or 'at' not in s: continue
            if not zone.contains(Point(s['at'])): continue
            spots = []
            for at in [ASTREET.get(s['id'], s['at']), *[e['at'] for e in s.get('doors', [])]]:
                D = np.hypot(*(W - closer(id, s, at)).T)
                if D.min() > 12: D = np.hypot(*(W - at).T)  # (closer in, no street there)
                if D.min() > 12: continue  # in a landmark's own building, away from the streets
                for i in np.argsort(D):
                    x, z, nx, nz = walls[i]
                    if any(math.dist((x, z), q) < SHOP_GAP for q in taken): continue
                    if blocked(x + nx * .8, z + nz * .8, .3): continue
                    taken.append((x, z)); far.append(D[i])
                    spots.append([round(x + nx * .3, 2), round(z + nz * .3, 2)]); break
            if spots: moved[s['id']] = spots
        rooms = []  # [the building's first point, storeys, size, the shop's door]
        for s in stores:
            if s['id'] not in OWN_ROOM: continue
            own = [b for b in m['buildings'] if plain(b) and Polygon([(x + ox, z + oz) for x, z in b['p']]).distance(Point(s['at'])) < 5]
            if own: rooms.append([own[0]['p'][0], max(1, round(own[0]['h'] / 3)), OWN_ROOM[s['id']], s['at']])
        keep = [i for i, r in enumerate(m['roads']) if r['k'] == 'walk' and not land.contains(LineString([(x + ox, z + oz) for x, z in r['p']]).centroid)]
        own_roads = {k: v for k, v in {
            'keepStreets': [r['p'][0] for r in m['roads'] if r['k'] != 'walk' and plain(r) and not street(id, r)],
            'dropRoads': [r['p'][0] for r in old if not plain(r) and r not in streets]}.items() if v}
        os.makedirs(ROOT + 'quarter', exist_ok=True)
        f = f'{ROOT}quarter/{id}.json'
        json.dump({'unit': UNIT, 'storey': STOREY, 'keepRoads': [m['roads'][i]['p'][0] for i in keep], **own_roads, 'roads': roads, 'buildings': out, **({'rooms': rooms} if rooms else {}), **({'squares': SQUARES[id]} if id in SQUARES else {}), 'stores': moved}, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
        print(f"{id}: {len(made)} made blocks -> {len(out)} real buildings (height known {known}), {len(roads)} road pieces, {len(moved)} shops moved, median {np.median(far or [0]):.1f} m, max {max(far or [0]):.1f} m; {os.path.getsize(f) // 1024} KB")

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
