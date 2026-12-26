"""Cheonggyecheon at 1/4 for the all-1/4 size (?scale=quarter,
src/game/quarter-sites.js): the channel 24 m wide today becomes 5.5 m (Yozi
2026-12-26), on the same centre line, every bridge and stair at its spot along
it. What people use down there (stairs, rails, lanterns, headroom under the
bridges) goes by the people, 57%. The road each side comes in beside it, and
today's made-up rows give way to real blocks.

  python3 tools/seoul-city/build_stream.py

Run before build_quarter.py, which leaves the stream and its roads alone.
"""
import json, math, sys
from shapely.geometry import LineString, Point, Polygon
from build_quarter import ROOT, load, parts

P25 = '--people25' in sys.argv  # for ?people=25 (people at 25% of real, to compare): quarter/stream-25.json
K = round(.25 / .7, 4) if P25 else 0.57  # what people use, against today's size (src/core/world-scale.js PEOPLE_Q)
WIDE, WATER, DEEP = 5.5, 1.9, 1.07 if P25 else 1.7  # m: the channel, its water (the real one is 1.4 to 4.9 at 1/4) and its depth (about 1.1 at 1/4: deeper, to walk under the bridges)
ROAD = {'w': 2.6, 'off': 5.5}  # Cheonggyecheon-ro each side: its middle from the stream's (the real one: 4 to 5 m), clear of the stairs
BRIDGE_WALK = 0.9            # m of balustrade each side of a bridge's walk, stream metres

# Bosingak, the bell pavilion by the stream, on its real spot at its real size (src/data/bosingak.js: the same numbers)
BOSINGAK = {'at': [151.8, 170], 'sc': [0.3, 0.26], 'go': [0, 3.6], 'plaza': [145, 165, 157.5, 176], 'sign': [156, 174.6]}

def main():
    region = load('region.json'); ox, oz = next(d['offset'] for d in region['districts'] if d['id'] == 'gyeongbokgung')
    m = load('districts/gyeongbokgung.json'); s = m['streams'][0]
    assert s['id'] == 'cheonggyecheon' and len(m['streams']) == 1
    line = LineString([(s['at'][0] + x, s['at'][1] + z) for x, z in s['path']])  # (district metres)
    far = lambda v: round(v / K, 2)
    big = {**s, 'k': K, 'w': far(WIDE), 'water': far(WATER), 'depth': far(DEEP), 'road': ROAD['off'], 'path': [[far(x), far(z)] for x, z in s['path']], 'len': far(s['len']),
           'bridges': [{**b, 'u': far(b['u'])} for b in s['bridges']], 'stairs': [{**q, 'u': far(q['u'])} for q in s['stairs']], 'stones': [{**q, 'u': far(q['u'])} for q in s['stones']]}
    f = s['lanterns']; span = lambda q: {**q, **{e: far(q[e]) for e in ('from', 'to')}}
    big['lanterns'] = {**f, 'figures': [{**q, 'u': far(q['u'])} for q in f['figures']], 'strings': [far(u) for u in f['strings']], 'tunnel': span(f['tunnel']), 'mural': span(f['mural']), 'wish': span(f['wish'])}
    big['note'] = s['note'] + ' At ?scale=quarter (tools/seoul-city/build_stream.py) every length but `at` is in metres of k.'

    def side(d):  # d m to the south (z runs south), from the west
        q = max((line.offset_curve(j, join_style=2) for j in (d, -d)), key=lambda q: sum(c[1] for c in q.coords) / len(q.coords) * (1 if d > 0 else -1))
        return LineString(q.coords if q.coords[0][0] < q.coords[-1][0] else q.coords[::-1])
    pt = lambda p: [round(p[0], 2), round(p[1], 2)]
    def across(u, v):  # u m along, v m to the south
        a, b = line.interpolate(max(0, u - .5)), line.interpolate(min(line.length, u + .5)); L = a.distance(b); c = line.interpolate(u)
        return pt([c.x - (b.y - a.y) / L * v, c.y + (b.x - a.x) / L * v])
    cg = lambda k: [o for o in m[k] if o.get('cg')]
    named = {(r.get('n') or {}).get('en'): r['n'] for r in cg('roads')}
    N = named['Cheonggyecheon-ro']; off = ROAD['off']; edge = off - ROAD['w'] / 2
    roads = []
    for v in (-off, off):
        p = side(v).coords
        ends = across(0, v); p = [pt(q) for q in p]
        assert math.dist(p[0], ends) < .3, (p[0], ends)
        roads.append({'k': 'tertiary', 'w': ROAD['w'], 'p': p, 'n': N, 'cg': 1})
    end = across(line.length, 0); a = line.interpolate(line.length - 1); d = [end[0] - a.x, end[1] - a.y]
    past = lambda v: [round(across(line.length, v)[i] + d[i] * 2.2, 2) for i in (0, 1)]
    for r, v in zip(roads, (-off, off)): r['p'].append(past(v))
    roads.append({'k': 'tertiary', 'w': ROAD['w'], 'p': [past(-off), past(off)], 'n': N, 'cg': 1})
    for b in s['bridges']:
        roads.append({'k': 'walk', 'w': round((b['w'] - 2 * BRIDGE_WALK) * K, 2), 'p': [across(b['u'], -edge), across(b['u'], edge)], 'n': {k: b['name'][k] for k in ('ko', 'en')}, 'squareEnds': 1, 'cg': 1})
    # Cheonggye Plaza: from Sejong-daero to the falls, between the two roads.
    old = next(a for a in cg('areas') if a['k'] == 'plaza'); west = min(p[0] for p in old['p']); x0 = line.coords[0][0]
    at = lambda x, v: [round(x, 2), across(0, v)[1]]
    areas = [{'k': 'plaza', 'p': [at(west, -off), across(0, -off), across(0, off), at(west, off)], 'cg': 1},
             {'k': 'water', 'sunk': True, 'p': [pt(q) for q in Polygon([*side(-WATER / 2).coords, *list(side(WATER / 2).coords)[::-1]]).exterior.coords[:-1]], 'cg': 1}]
    # Bosingak: its base, square and sign with it.
    B = BOSINGAK; bell = next(l for l in m['landmarks'] if l['type'] == 'bosingak'); sign = next(l for l in m['landmarks'] if l['type'] == 'sign' and l['title']['en'].startswith('Bosingak'))
    base = next(b for b in m['blockers'] if b.get('why', '').startswith('Bosingak')); square = next(a for a in m['areas'] if a.get('why', '').startswith('Bosingak'))
    near = lambda p: [round(B['at'][0] + (p[0] - bell['x']) * B['sc'][0], 2), round(B['at'][1] + (p[1] - bell['z']) * B['sc'][0], 2)]
    x0, z0, x1, z1 = B['plaza']; areas.append({**square, 'p': [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]})
    out = {'why': 'Cheonggyecheon at 1/4; its stairs, rails, lanterns and depth by the people (' + ('36' if P25 else '57') + '%)',
           'drop': {'roads': [r['p'][0] for r in cg('roads')], 'buildings': [b['p'][0] for b in cg('buildings')], 'areas': [a['p'][0] for a in [*cg('areas'), square]], 'blockers': [base['p'][0]], 'landmarks': [[l['x'], l['z']] for l in (bell, sign)], 'streams': [s['at']]},
           'roads': roads, 'buildings': [], 'areas': areas, 'streams': [big], 'blockers': [{**base, 'p': [near(p) for p in base['p']]}],
           'landmarks': [{**bell, 'x': B['at'][0], 'z': B['at'][1], 'sc': B['sc'], 'go': B['go']}, {**sign, 'x': B['sign'][0], 'z': B['sign'][1]}],
           'pois': {bell['name']['en']: B['at']}}
    json.dump(out, open(ROOT + f"quarter/stream{'-25' if P25 else ''}.json", 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f"channel {WIDE} m, roads' middles {off} m out, {len(cg('buildings'))} made-up blocks out")

if __name__ == '__main__': main()
