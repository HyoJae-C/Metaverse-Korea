"""What a place's build script reads, out of OpenStreetMap (needs pyosmium; about
2 minutes): everything with tags in a box of longitudes and latitudes.

  python3 tools/seoul-city/extract_place.py <south-korea.osm.pbf> <work dir>/<id>-osm.json <west> <south> <east> <north>

Nanji: 126.858 37.553 126.905 37.581
"""
import json, sys
import osmium

W, S, E, N = map(float, sys.argv[3:7])
out = []
near = lambda p: any(W < a < E and S < b < N for a, b in p)


class Take(osmium.SimpleHandler):
    def node(self, n):
        if n.tags and n.location.valid() and near([(n.location.lon, n.location.lat)]):
            out.append(['n', n.id, dict(n.tags), [[n.location.lon, n.location.lat]]])

    def way(self, w):
        if not w.tags: return
        try: p = [[q.lon, q.lat] for q in w.nodes]
        except osmium.InvalidLocationError: return
        if near(p): out.append(['w', w.id, dict(w.tags), p])

    def area(self, a):  # (relations only: a closed way is in already)
        if a.from_way(): return
        for ring in a.outer_rings():
            p = [[q.lon, q.lat] for q in ring]
            if near(p): out.append(['r', a.orig_id(), dict(a.tags), p])


Take().apply_file(sys.argv[1], locations=True)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False)
