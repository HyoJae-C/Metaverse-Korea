"""Hyochang Park as it really lies, for the all-1/4 size (?scale=quarter,
src/game/quarter-places-west.js), and the streets there from Baekbeom-ro.

  python3 tools/seoul-city/build_hyochang.py <work dir>

<work dir>/hyochang-osm.json: extract_place.py, box 126.955 37.538 126.972 37.549.
Writes public/regions/another-seoul/quarter/places/hyochang.json: ground, woods,
paths, the stadium and buildings, by build_park.py. This is a royal burial
ground and the resting place of independence fighters, so nothing of that is
guessed: the graves, the shrine, the statues and the monuments are left out
(plain lawn) until there are photos of each.
"""
import json, os, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
import build_park
from build_quarter import OLAT, OLON, M_LAT, M_LON, ROOT, parts
from build_west import G, WALK, open_up, paths_of, r1, r2, ring, road, rows, street, without_secrets

ID = 'hyochang'
PARK, STADIUM, FIELD = 221980510, 4147859, 310354062
GRAVES = [680917280, 681164285, 310318530, 310318531, 310318525]  # each grave plot, the shrine and its wall
YARDS = [310318528, 310318529, 310314257]  # the paving before them
build_park.SPEC[ID] = {'box': '126.955 37.538 126.972 37.549', 'park': PARK, 'name': {'ko': '효창공원', 'en': 'Hyochang Park'}, 'halls': {STADIUM: ['bowl', 2.4, 0]}, 'own': [FIELD], 'plaza': [], 'stores': {}, 'free': {}}
back = lambda x, z: [x * 4 / M_LON + OLON, OLAT - z * 4 / M_LAT]


def main(work):
    osm = without_secrets(json.load(open(f'{work}/{ID}-osm.json'))); by = {e[1]: e for e in osm if e[0] != 'n' and len(e[3]) > 3}
    poly = lambda i: Polygon([G(q) for q in by[i][3]]).buffer(0)
    graves = unary_union([poly(i).buffer(1) for i in GRAVES if i in by]); field = poly(FIELD)
    whole = unary_union([poly(PARK), poly(STADIUM).buffer(1.2)]).buffer(.6).buffer(-.6)
    by[PARK][3] = [back(x, z) for x, z in max(parts(whole), key=lambda g: g.area).exterior.coords]
    osm = [e for e in osm if e[1] not in GRAVES + YARDS and not (e[0] == 'n' and (e[2].get('tourism') == 'artwork' or 'historic' in e[2])) and e[2].get('landuse') != 'cemetery' and e[2].get('amenity') != 'grave_yard']
    os.makedirs(f'{work}/clean', exist_ok=True); json.dump(osm, open(f'{work}/clean/{ID}-osm.json', 'w'), ensure_ascii=False)
    build_park.build(f'{work}/clean', ID)
    f = f'{ROOT}quarter/places/{ID}.json'; out = json.load(open(f))
    # (no path leads into a grave)
    out['paths'] = {k: [[r1(v) for c in q.coords for v in c] for l in v for q in parts(LineString(list(zip(l[::2], l[1::2]))).difference(graves)) if q.geom_type == 'LineString' and q.length > 1.5] for k, v in out['paths'].items()}
    out['pitches'] = [q for q in out['pitches'] if Polygon(q['p']).centroid.distance(field.centroid) > 3]
    roads = [road('Baekbeom-ro', '백범로', 'secondary', 6, street(osm, [(-2004.1, 174.5), (-2081, 146)], ['백범로'])), road('Hyochangwon-ro', '효창원로', 'tertiary', 4.2, street(osm, [(-2081, 146), (-2033, -11), (-2038, -52)], ['효창원로']))]
    beds = unary_union([LineString(r['p']).buffer(r['w'] / 2) for r in roads]); park = unary_union([Polygon(p) for p in out['ground']])
    out['houses'] = [h for h in out['houses'] if not beds.intersects(Polygon(h['p']))]
    stadium = poly(STADIUM); no = unary_union([beds.buffer(.4), stadium.buffer(.8), graves])
    t = out['trees']; out['trees'] = [v for x, z in zip(t[::2], t[1::2]) if not no.contains(Point(x, z)) for v in (x, z)]
    benches = rows(out, no, park)
    out['approx'] = {'left out': 'The graves, the shrine, the statues and the monuments: plain lawn until there are photos', 'trees': 'Which trees and benches stand where', 'heights': 'Heights with no floors on record, the stands too; the hill is flat'}
    out.update(id=ID, open=open_up(unary_union([beds.buffer(WALK), park, *[l.buffer(1) for l in paths_of(out)]])), roads=roads, solid=[ring(stadium, .2)], benches=benches, art=[], field=ring(field, .1))
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(f, 'w').write(s)
    print(f"{len(s) / 1024:.0f} KB; roads {[round(LineString(r['p']).length) for r in roads]}, {len(out['houses'])} houses, {len(out['halls'])} halls, {len(benches)} benches, {len(out['trees']) // 2} trees, {len(out['open'])} rows; {graves.area:.0f} m2 left plain")


if __name__ == '__main__':
    main(sys.argv[1])
