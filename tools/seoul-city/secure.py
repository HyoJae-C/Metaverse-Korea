"""Military and security sites stay out of the map (Yozi 2026-12-26): their
buildings, the lanes inside and what else lies on their ground. The place is
left as plain wood.

The list of sites is NOT in this repository, which is public, and must not be:
no names, spots or outlines in code, comments, commits or pull requests. It is
the project's own file, secure.json: [[[lon, lat], ...], ...]. It is read from
the work dir, $SECURE_SITES, or the project's shared folder; without it nothing
is built.

  python3 tools/seoul-city/secure.py <south-korea.osm.pbf> <secure.json> [<more ids.json>]

makes it (needs pyosmium; about 2 minutes): everything OpenStreetMap marks as
military or a prison, and the way and relation ids in the private second file,
for sites with no such mark.
"""
import json, os, sys
import shapely
from shapely.geometry import Point, Polygon

SHARED = '/mnt/project-files/seoul-city/private/secure.json'
MARGIN = 2.5  # m (10 m real): the outlines are drawn by hand


def sites(work=None):
    """All of them as one shape, in the game's metres."""
    from build_quarter import OLAT, OLON, M_LAT, M_LON  # (it reads this file too)
    game = lambda q: ((q[0] - OLON) * M_LON / 4, -(q[1] - OLAT) * M_LAT / 4)
    for f in (os.environ.get('SECURE_SITES'), work and f'{work}/secure.json', SHARED):
        if f and os.path.exists(f): break
    else: raise SystemExit('secure.json is missing: the military and security sites cannot be left out (see secure.py)')
    out = shapely.union_all([(Polygon([game(q) for q in p]).buffer(0) if len(p) > 3 else Point(game(p[0]))).buffer(MARGIN) for p in json.load(open(f))])
    shapely.prepare(out); return out


def extract(pbf, out, more=None):
    import osmium
    ids = {tuple(q) for q in json.load(open(more))} if more else set(); found = []
    def marked(t):
        slip = t.get('tourism') or t.get('operator')  # (a museum piece, a mistake on a station)
        return ('military' in t and not slip) or t.get('landuse') == 'military' or t.get('building') in ('military', 'barracks', 'bunker') or t.get('amenity') == 'prison'
    class Take(osmium.SimpleHandler):
        def node(self, n):
            if n.tags and n.location.valid() and marked(n.tags): found.append([[n.location.lon, n.location.lat]])
        def way(self, w):
            if not (w.tags and marked(w.tags)) and ('w', w.id) not in ids: return
            try: p = [[q.lon, q.lat] for q in w.nodes]
            except osmium.InvalidLocationError: return
            found.extend([p] if p[0] == p[-1] and len(p) > 3 else [[q] for q in p])
        def area(self, a):  # (relations only: a closed way is in already)
            if a.from_way() or not (marked(a.tags) or ('r', a.orig_id()) in ids): return
            found.extend([[q.lon, q.lat] for q in ring] for ring in a.outer_rings())
    Take().apply_file(pbf, locations=True)
    near = [p for p in found if 126.7 < p[0][0] < 127.25 and 37.38 < p[0][1] < 37.75]
    json.dump(near, open(out, 'w')); print(len(near), 'outlines and spots')


if __name__ == '__main__': extract(*sys.argv[1:])
