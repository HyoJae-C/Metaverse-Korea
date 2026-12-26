"""Dongdaemun Design Plaza at 1/4 for the all-1/4 size (?scale=quarter,
src/game/quarter-ddp.js): its real curved outline on its real spot, the
History & Culture Park's lawns and the city wall's remains east of it, and
what belongs to it (the way in, the meeting spot, the stamp, subway exit 1)
moved along. Today's DDP is the game's own shape, 4.7 times the real ground.

  python3 tools/seoul-city/build_ddp.py <work dir> <south-korea .osm.pbf>

Run before build_quarter.py euljiro, which leaves the site alone.
"""
import json, math, sys
import numpy as np, osmium, pyarrow.parquet as pq, shapely
from shapely.geometry import LineString, Point, Polygon
from build_quarter import M_LAT, M_LON, OLAT, OLON, ROOT, load, parts

K = 0.47       # the model's size against today's: 15 m high -> 7 m (29 m at 1/4 is 7.3)
BEVEL = 6      # core/euljiro-models.js ddp
WALL_K = [0.35, 0.25]  # the wall's remains: 1.4 m thick, 1.4 m high (made up: today's 5.5 m as a real height)
WALLS = {1: '한양도성', -1: '서울 한양도성'}  # OSM's two runs, south and north
WALL_BIT = 10  # m: straight pieces along a run
DOOR = (-991.9, -604.6)       # the way in, at the tip of the east wing, facing the park
EXIT = {'at': [-1026.6, -588.5], 'ry': 1.45}  # exit 1: its real spot (6 m north) is under the building; on the pavement in front

to = lambda lon, lat: ((lon - OLON) * M_LON / 4, -(lat - OLAT) * M_LAT / 4)

class Walls(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.refs = {}
    def way(self, w):
        if w.tags.get('barrier') in ('wall', 'city_wall') and w.tags.get('name') in WALLS.values(): self.refs.setdefault(w.tags['name'], []).append([n.ref for n in w.nodes])
class Nodes(osmium.SimpleHandler):
    def __init__(self, want): super().__init__(); self.want = want; self.at = {}
    def node(self, n):
        if n.id in self.want: self.at[n.id] = to(n.location.lon, n.location.lat)

def main(work, pbf):
    region = load('region.json'); ox, oz = next(d['offset'] for d in region['districts'] if d['id'] == 'euljiro')
    old = load('districts/euljiro.json')
    here = lambda ps: [[round(x - ox, 2), round(z - oz, 2)] for x, z in ps]
    ring = lambda g: here(g.exterior.coords[:-1])
    site = shapely.box(-1050, -668, -964, -584)

    t = pq.read_table(f'{work}/overture.parquet', columns=['geometry'])
    geo = shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
    geo = shapely.transform(geo, lambda a: np.column_stack(to(a[:, 0], a[:, 1])))
    body = max((q for i in shapely.STRtree(geo).query(site, predicate='contains') for q in parts(geo[i])), key=lambda q: q.area)
    assert 1400 < body.area < 1440, body.area
    cx, cz = -1016, -618  # the model's middle: inside, by the neck
    model = lambda g: [[round((x - cx) / K, 2), round((z - cz) / K, 2)] for x, z in shapely.geometry.polygon.orient(g, 1).exterior.coords[:-1]]
    core = body.buffer(-BEVEL * K).simplify(0.08)
    roofs = [q.simplify(0.1) for q in parts(core.buffer(-1.6)) if q.area > 5]
    assert core.geom_type == 'Polygon'
    ddp = {'type': 'ddp', 'x': cx - ox, 'z': cz - oz, 'sc': [K, K], 'outline': model(body.simplify(0.05)), 'core': model(core), 'roofs': [model(q) for q in roofs],
           'go': [28, 15], 'door': [round((DOOR[0] - cx) / K, 2), round((DOOR[1] - cz) / K, 2), round(math.pi / 2, 4)]}

    w = Walls(); w.apply_file(pbf)
    n = Nodes({r for runs in w.refs.values() for q in runs for r in q}); n.apply_file(pbf)
    walls = []; blocks = []
    for side, name in WALLS.items():
        runs = [LineString([n.at[r] for r in q]) for q in w.refs[name] if all(site.buffer(4).contains(Point(n.at[r])) for r in q)]
        run = max(runs, key=lambda q: q.length)
        if run.coords[0][1] < run.coords[-1][1]: run = LineString(run.coords[::-1])  # (from the south)
        k = max(1, round(run.length / WALL_BIT))
        pts = [run.interpolate(j / k, normalized=True) for j in range(k + 1)]
        for j, (a, b) in enumerate(zip(pts, pts[1:])):
            L = a.distance(b); gate = side < 0 and j == k - 1  # Igansumun, the water gate: the north end
            walls.append({'type': 'citywall', 'x': round((a.x + b.x) / 2 - ox, 2), 'z': round((a.y + b.y) / 2 - oz, 2), 'len': round((L + .4) / WALL_K[0], 1),
                          'ry': round(math.atan2(b.x - a.x, b.y - a.y), 4), 'sc': WALL_K, **({} if gate else {'gates': 0})})
            blocks.append(LineString([a, b]).buffer(2 * WALL_K[0], cap_style=3))
        print(name, f'{run.length:.0f} m, {k} pieces')

    green = []
    for a in json.load(open(f'{work}/a.json')):
        g = Polygon(a[1]).buffer(0)
        if a[0] in ('park', 'grass', 'garden', 'wood') and g.area < 1000 and site.contains(g) and g.centroid.y < -600: green.append(g)
    solid = shapely.unary_union([body.buffer(.6), *blocks])
    lawns = [q.simplify(0.1) for q in parts(shapely.unary_union(green).difference(solid)) if q.area > 4]
    ground = max((Polygon(a[1]).buffer(0) for a in json.load(open(f'{work}/a.json')) if len(a[1]) > 40 and site.buffer(3).contains(Polygon(a[1]).buffer(0))), key=lambda g: g.area)

    names = {q['name']['en']: q for q in old['pois']}
    spots = {'Dongdaemun Design Plaza (DDP)': (-1012, -625), 'Dongdaemun History & Culture Park': (-984, -640), 'Seoul City Wall': (-989, -634)}
    assert all(q in names for q in spots)
    building = next(b for b in old['buildings'] if b.get('n', {}).get('en') == 'Dongdaemun Design Plaza')
    was = {q['type']: q for q in old['landmarks'] if q['type'] == 'ddp' or (q['type'] == 'citywall' and q.get('gates') != 0)}
    first = lambda k, inside: [a['p'][0] for a in old[k] if inside(a)]
    way_in = shapely.box(DOOR[0] - 8.5 * K, DOOR[1] - 7 * K, DOOR[0] + 1.5 * K, DOOR[1] + 7 * K)  # (its glass is a flat wall for the hall's door)
    tip = (DOOR[0] + 1.6, DOOR[1])  # just outside the glass
    out = {
        'why': 'DDP at its real size, shape and place (Overture/OSM); wall heights and the way in are made up',
        'drop': {'landmarks': [[q['x'], q['z']] for q in was.values()], 'buildings': [building['p'][0]],
                 'areas': first('areas', lambda a: a['p'][0] in ([57, 8.5], [10.3, -9])), 'blockers': first('blockers', lambda b: b['p'][0] == [22.5, -32])},
        'landmarks': [ddp, *walls],
        'buildings': [{**building, 'h': round(15 * K, 2), 'p': ring(body.simplify(0.12).union(way_in))}],
        'areas': [{'k': 'paving', 'p': ring(ground.simplify(0.1))}, *[{'k': 'park', 'p': ring(q)} for q in lawns]],
        'blockers': [{'p': ring(b)} for b in blocks],
        'pois': {k: here([v])[0] for k, v in spots.items()},
        # (these in the region's own coordinates)
        'stores': {'ddp-hall': [round(tip[0], 2), tip[1]]}, 'zones': {'G-1': [-986.5, -600]}, 'stamps': {'ddp': [-990, -599.8]},
        'exits': {'ddp-station': {'1': EXIT}},
    }
    assert [len(v) for v in out['drop'].values()] == [2, 1, 2, 1], out['drop']
    json.dump(out, open(ROOT + 'quarter/ddp.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'body {body.area:.0f} m2 (today {Polygon(building["p"]).area:.0f}), {len(lawns)} lawns, exit 1 {body.distance(Point(EXIT["at"])):.1f} m off the wall')

# Today's district map with the site as it will be: what quarter-ddp.js does.
def with_ddp(m, d):
    m = dict(m)
    for k, gone in d['drop'].items():
        at = lambda o: [o['x'], o['z']] if k == 'landmarks' and 'x' in o else o.get('p', [None])[0]
        m[k] = [o for o in m[k] if at(o) not in gone] + d[k]
    return m

if __name__ == '__main__': main(*sys.argv[1:])
