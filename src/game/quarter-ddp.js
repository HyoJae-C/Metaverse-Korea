// The all-1/4 size (?scale=quarter, core/world-scale.js): DDP at its real
// size, curves and place, with the History & Culture Park's lawns and the city
// wall's remains where they really are. Today's DDP is the game's own shape on
// 4.7 times the ground. All of it is in public/regions/<region>/quarter/
// ddp.json (tools/seoul-city/build_ddp.py). Pure data; loaded with
// game/quarter-map.js, only with the switch on.

// The district's map (euljiro) as it comes in: today's site out, the real one in.
export function withDdp(map, ddp) {
  const out = { ...map };
  for (const [k, gone] of Object.entries(ddp.drop)) {
    const was = (o) => { const [x, z] = k === 'landmarks' && 'x' in o ? [o.x, o.z] : o.p?.[0] || []; return gone.some((g) => g[0] === x && g[1] === z); };
    out[k] = map[k].filter((o) => !was(o)).concat(ddp[k]);
  }
  out.pois = map.pois.map((p) => { const to = ddp.pois[p.name?.en]; return to ? { ...p, x: to[0], z: to[1] } : p; });
  return out;
}

// What stands by its number elsewhere: the hall's door, the meeting spot, the
// stamp, and the subway exit under today's plaza (moved in place, before the
// stairwells are cut).
export function ddpMoves(region, ddp) {
  for (const st of region.subway?.stations || []) for (const e of st.exits || []) Object.assign(e, ddp.exits[st.id]?.[e.n]);
  return {
    stores: Object.fromEntries(Object.entries(ddp.stores).map(([id, at]) => [id, [at]])),
    zones: (list) => { for (const z of list) if (ddp.zones[z.id]) z.at = ddp.zones[z.id]; return list; },
    stamps: (list) => list.map((s) => (ddp.stamps[s.id] ? { ...s, place: { ...s.place, at: ddp.stamps[s.id] } } : s)),
  };
}
