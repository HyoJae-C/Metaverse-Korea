"""How many floors a tall building really has, where OpenStreetMap has both its
height and its floors: its rows of windows go by that (src/core/world.js), not
by a 3.3 m storey. Round Seongsu Square the offices' floors are 3.5 to 6 m, so
they were drawn with up to five rows too many (Yozi 2026-12-29).

  python3 tools/seoul-city/add_floors.py

Writes `floors` ({"x,z" of the building's first point, as in the file: floors})
into quarter/seongsu.json; run it after build_quarter.py.
(c) OpenStreetMap contributors, ODbL.
"""
import json, os
from shapely.geometry import Point, Polygon

FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/regions/another-seoul/quarter/seongsu.json')
# [a point in it (game metres), floors, height (m, the file has it already), OSM way]
KNOWN = [
    [-27.6, 22.4, 12, 55, 750396400],   # Yeonmujang 7-gil 11
    [-2.2, 30.7, 17, 72, 801821735],    # Yeonmujang 5ga-gil 25
    [-32.6, -4.0, 14, 64, 475986014],
    [-29.2, 11.2, 10, 45, 564869565],
    [30.6, 32.4, 11, 39, 699838717],
    [-44.1, 14.8, 15, 60, 750396399],
    [33.0, 23.8, 11, 47, 801290233],
    [2.2, -12.0, 12, 46, 801290242],
    [3.5, 10.0, 11, 47, 1117310720],
    [-20.5, 64.7, 11, 44, 1480589867],
    [-5.3, 4.0, 9, 46, 1480607896],
    [13.9, 44.8, 10, 36, 1480608257],
]

q = json.load(open(FILE)); u = q['unit']; out = {}
for f in q['buildings']:
    x, z = f[1], f[2]; p = [(x * u, z * u)]
    for i in range(3, len(f), 2): x += f[i]; z += f[i + 1]; p.append((x * u, z * u))
    g = Polygon(p).buffer(0)
    for kx, kz, floors, height, way in KNOWN:
        if g.contains(Point(kx, kz)):
            assert abs(f[0] * 3.3 - height) < 2.5, (way, f[0])
            out[f'{f[1]},{f[2]}'] = floors
assert len(out) == len(KNOWN), out
q['floors'] = out
json.dump(q, open(FILE, 'w'), ensure_ascii=False, separators=(',', ':'))
print(out)
