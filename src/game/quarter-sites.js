// The all-1/4 size (?scale=quarter, core/world-scale.js): two places drawn at
// the game's own size today, built again for the smaller people:
//   quarter/ddp.json     DDP at its real size, curves and place, with the History
//                        & Culture Park's lawns and the city wall's remains where
//                        they really are (tools/seoul-city/build_ddp.py)
//   quarter/stream.json  Cheonggyecheon at 1/4, its bridges and stairs where they
//                        were along it (tools/seoul-city/build_stream.py)
// Pure data; loaded with game/quarter-map.js, only with the switch on.
export const SITES = { euljiro: 'ddp', gyeongbokgung: 'stream' }; // (tools/seoul-city/build_quarter.py: the same)

// A district's map as it comes in: today's site out, the new one in.
export function withSite(map, site) {
  const out = { ...map };
  for (const [k, gone] of Object.entries(site.drop)) {
    const was = (o) => { const [x, z] = k === 'streams' ? o.at : k === 'landmarks' && 'x' in o ? [o.x, o.z] : o.p?.[0] || []; return gone.some((g) => g[0] === x && g[1] === z); };
    out[k] = map[k].filter((o) => !was(o)).concat(site[k]);
  }
  if (site.pois) out.pois = map.pois.map((p) => { const to = site.pois[p.name?.en]; return to ? { ...p, x: to[0], z: to[1] } : p; });
  return out;
}

// Seongsu Square is its southern row here (quarter/seongsu.json "squares"). From
// where new players start, looking down it: the tree in the middle of the next
// block, two notice boards each side on the way to it, turned to whoever comes
// (Yozi 2026-12-27). The size vote stands by the start.
const SQUARES = { 'A-1': {
  tree: [-20.26, 35.8],
  boardsAt: [['news', -12.32, 36.45, 0.79], ['rank', -14.65, 36.42, 0.79], ['free', -13.69, 40.31, 1.67], ['ask', -15.52, 38.87, 1.67]],
  voteAt: [-9.37, 41.9, 1.67],
} };

// What stands by DDP by its number elsewhere: the hall's door, the meeting spot, the
// stamp, and the subway exit under today's plaza (moved in place, before the
// stairwells are cut).
export function ddpMoves(region, ddp) {
  for (const st of region.subway?.stations || []) for (const e of st.exits || []) Object.assign(e, ddp.exits[st.id]?.[e.n]);
  return {
    stores: Object.fromEntries(Object.entries(ddp.stores).map(([id, at]) => [id, [at]])),
    zones: (list) => { for (const z of list) { if (ddp.zones[z.id]) z.at = ddp.zones[z.id]; Object.assign(z, SQUARES[z.id]); } return list; },
    stamps: (list) => list.map((s) => (ddp.stamps[s.id] ? { ...s, place: { ...s.place, at: ddp.stamps[s.id] } } : s)),
  };
}
