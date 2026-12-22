// The operators' tunnel (game/tunnel.js): its chat code, finding the place
// that was typed, the timing of the dig, and the short message that lets the
// people near either end see the earth fly. No three.js here
// (tests/tunnel.test.mjs).
//
// "/땅굴 경복궁" (/tunnel …): the operator digs down where they stand, goes
// under the city in one go and digs up out of the ground at that place.

// "땅굴 <place>" after the "/": { query } (empty: just "/땅굴"), else null.
export function tunnelCode(code) {
  const m = /^(땅굴|tunnel|dig)(?:\s+(.*))?$/i.exec(String(code ?? '').trim());
  return m ? { query: (m[2] || '').trim() } : null;
}

export const TUNNEL = {
  dig: 1.9, // s digging down
  rise: 1.9, // s digging up
  depth: 2.3, // m under the ground, out of sight
  minTravel: 2.2, // s under the ground at least
  maxTravel: 5, // … and at most (the far side of Seoul)
  keep: 6, // s a mound stays after the dig
};
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (k) => k * k * (3 - 2 * k);
// Seconds under the ground for a trip of `dist` metres.
export const travelSecs = (dist) => Math.min(TUNNEL.maxTravel, TUNNEL.minTravel + Math.max(0, dist) / 900);
// How far under the ground (m, 0 = standing on it) `t` seconds into the dig
// down: a moment of digging first, then down.
export const sinkAt = (t) => TUNNEL.depth * smooth(clamp01((t - 0.35) / (TUNNEL.dig - 0.35)));
// ... and `t` seconds into the dig up: the earth moves first, then up and out.
export const riseAt = (t) => TUNNEL.depth * (1 - smooth(clamp01((t - 0.3) / (TUNNEL.rise - 0.5))));

const norm = (v) => String(v ?? '').normalize('NFKC').toLocaleLowerCase().replace(/[\s\-_'·.()（）]+/g, '');
// "성수역" → "성수": a station typed with its ending still finds the district
// or the station whose name has none.
const SUFFIX = /(역|동|구|station|駅|站)$/;

// The place a typed name means, from everything the map's search knows:
//   districts [{ name, id, x, z }], landmarks [{ name, also, x, z }],
//   stations [{ name, x, z }], zones [{ id, name, x, z }], stores [{ name, x, z }]
// (name: { en, ko, … }). A whole name beats the start of one, which beats a
// part; then districts before landmarks, stations, zones and shops; then the
// shorter name. "120 -340" is that spot in metres. Null: nothing like it.
export function findPlace(query, src = {}) {
  const xy = /^(-?\d+(?:\.\d+)?)[\s,]+(-?\d+(?:\.\d+)?)$/.exec(String(query ?? '').trim());
  if (xy) return { kind: 'spot', x: +xy[1], z: +xy[2], name: { en: `${xy[1]}, ${xy[2]}` } };
  const search = (q) => {
    if (!q) return null;
    let best = null;
    const KINDS = ['districts', 'landmarks', 'stations', 'zones', 'stores'];
    KINDS.forEach((kind, order) => {
      for (const p of src[kind] || []) {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
        for (const raw of [p.id, ...Object.values(p.name || {}), ...(p.also || [])]) {
          const n = norm(raw);
          if (!n) continue;
          const hit = n === q ? 3 : n.startsWith(q) ? 2 : n.includes(q) ? 1 : 0;
          if (!hit) continue;
          const score = hit * 1e6 - order * 1e4 - n.length;
          if (!best || score > best.score) best = { score, kind: kind.slice(0, -1), x: p.x, z: p.z, name: p.name || { en: String(p.id) } };
        }
      }
    });
    return best && { kind: best.kind, x: best.x, z: best.z, name: best.name };
  };
  const q = norm(query);
  return search(q) || (SUFFIX.test(q) ? search(q.replace(SUFFIX, '')) : null);
}

// On the emote channel: 'tn:<in|out>:<x>:<z>' (metres, one decimal), so the
// people near an end see the mound and the flying earth there.
const r1 = (v) => Math.round(v * 10) / 10;
export const tunnelMsg = (verb, x, z) => `tn:${verb}:${r1(x)}:${r1(z)}`;
export function parseTunnelMsg(e) {
  const m = /^tn:(in|out):(-?\d{1,6}(?:\.\d)?):(-?\d{1,6}(?:\.\d)?)$/.exec(String(e));
  return m ? { verb: m[1], x: +m[2], z: +m[3] } : null;
}
