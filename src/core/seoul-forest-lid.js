// Seoul Forest is a room you go into (core/seoul-forest-room.js, Yozi
// 2026-12-28), so on the street the real park's ground is a wood with no way
// in but its six gates. Here are the gates and where things are inside, for
// the street, the room, the map's builder and the tests. World metres.
//   at: on the park's edge, (nx, nz) the way out of it (the street ring is OUT
//   metres that way); in: where you stand inside, by the way out.
export const FOREST_ID = 'seoul-forest-park'; // (stores.json; its "at" and "doors" are the rings, in this order)
export const OUT = 1.5;
const gate = (id, x, z, nx, nz, ix, iz, name) => ({ id, at: [x, z], n: [nx, nz], ring: [x + nx * OUT, z + nz * OUT], face: Math.atan2(nx, nz), x: ix, z: iz, ry: Math.atan2(-nx, -nz), name });
const N = (ko, en, ja, zh) => ({ ko, en, ja, zh });
export const GATES = [
  gate('main', -289.43, 19.14, 0.943, 0.334, -290.93, 18.61, N('정문', 'Main Gate', '正門', '正门')),
  gate('north', -313.71, -53.89, 0.313, -0.95, -314.21, -52.37, N('북문', 'North Gate', '北門', '北门')),
  gate('south', -303.8, 59.72, 0.886, 0.463, -304.42, 59.26, N('남문', 'South Gate', '南門', '南门')),
  gate('wetland', -356.52, -109.08, -0.226, 0.974, -356.16, -110.64, N('습지생태원 문', 'Wetland Gate', '湿地生態園の門', '湿地生态园门')),
  gate('hangang', -519.98, 66.14, -0.418, 0.908, -519.31, 64.68, N('한강 다리 문', 'Hangang Bridge Gate', '漢江の橋の門', '汉江桥门')),
  gate('flower', -278.34, -12.17, 0.943, 0.334, -279.85, -12.7, N('꽃밭 옆문', 'Flower Garden Gate', '花畑の門', '花田侧门')),
];
export const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const segDist = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const edgeDist = (x, z, p) => p.reduce((d, a, i) => { const b = p[(i + 1) % p.length]; return Math.min(d, segDist(x, z, ...a, ...b)); }, Infinity);
