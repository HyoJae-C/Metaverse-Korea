// Seoul Forest is a room you go into (core/seoul-forest-room.js, Yozi
// 2026-12-28), so on the street the real park's ground is a wood with no way
// in but its six gates. Here are the gates and where things are inside, for
// the street, the room, the map's builder and the tests. World metres.
//   at: on the park's edge, (nx, nz) the way out of it (the street ring is OUT
//   metres that way); in: where you stand inside, by the way out.
export const FOREST_ID = 'seoul-forest-park'; // (stores.json; its "at" and "doors" are the rings, in this order)
export const OUT = 1.5;
// What is closed on the street: the real park's land, a pavement's width off the
// roads (Gosanja-ro runs through it on to Seongsu Bridge).
export const LIDS = [[[-390.6,-102.4],[-394.3,-104.2],[-400.1,-97.8],[-408.3,-84.4],[-411.8,-69.2],[-410.5,-58.9],[-418.7,12.6],[-401.8,20.0],[-369.9,32.0],[-376.0,48.1],[-408.0,36.1],[-423.4,29.3],[-426.3,36.1],[-435.5,105.0],[-401.2,120.8],[-362.5,142.4],[-320.2,159.7],[-295.1,173.8],[-273.3,179.9],[-268.4,114.8],[-273.6,112.6],[-274.5,110.5],[-273.9,109.1],[-272.5,108.5],[-267.8,110.2],[-266.2,98.1],[-261.9,81.5],[-266.8,81.4],[-271.9,79.8],[-272.9,83.7],[-275.2,84.6],[-286.0,80.9],[-286.7,78.7],[-284.4,75.7],[-300.7,70.5],[-321.2,68.9],[-320.7,62.6],[-323.2,59.8],[-322.5,53.8],[-320.1,54.6],[-319.9,51.8],[-301.5,53.2],[-277.9,-13.4],[-319.3,-27.4],[-311.0,-53.0],[-361.0,-69.5],[-363.4,-64.8],[-398.7,-74.4],[-400.5,-77.9]],[[-510.7,-2.9],[-549.2,36.9],[-548.9,47.2],[-538.1,57.8],[-451.9,97.5],[-446.7,58.5],[-450.5,55.4],[-442.2,28.2],[-444.2,20.8],[-454.1,17.1],[-479.7,3.3],[-495.5,-3.4],[-500.8,-1.8],[-502.1,-6.1],[-505.1,-7.4]],[[-386.8,-117.3],[-360.0,-107.0],[-357.9,-109.4],[-352.3,-108.1],[-295.0,-117.4],[-296.6,-136.2],[-303.9,-179.7],[-329.9,-168.6],[-348.7,-156.7],[-371.8,-136.9],[-382.7,-125.4]]];
const gate = (id, x, z, nx, nz, ix, iz, name) => ({ id, at: [x, z], n: [nx, nz], ring: [x + nx * OUT, z + nz * OUT], face: Math.atan2(nx, nz), x: ix, z: iz, ry: Math.atan2(-nx, -nz), name });
const N = (ko, en, ja, zh) => ({ ko, en, ja, zh });
export const GATES = [
  gate('main', -289.43, 19.14, 0.943, 0.334, -290.93, 18.61, N('정문', 'Main Gate', '正門', '正门')),
  gate('north', -313.71, -53.89, 0.313, -0.95, -314.21, -52.37, N('북문', 'North Gate', '北門', '北门')),
  gate('south', -300, 49, 0.943, 0.334, -301.6, 48.4, N('남문', 'South Gate', '南門', '南门')),
  gate('wetland', -356.52, -109.08, -0.226, 0.974, -356.16, -110.64, N('습지생태원 문', 'Wetland Gate', '湿地生態園の門', '湿地生态园门')),
  gate('hangang', -519.98, 66.14, -0.418, 0.908, -519.31, 64.68, N('한강 다리 문', 'Hangang Bridge Gate', '漢江の橋の門', '汉江桥门')),
  gate('flower', -278.34, -12.17, 0.943, 0.334, -279.85, -12.7, N('꽃밭 옆문', 'Flower Garden Gate', '花畑の門', '花田侧门')),
];
export const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const segDist = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const edgeDist = (x, z, p) => p.reduce((d, a, i) => { const b = p[(i + 1) % p.length]; return Math.min(d, segDist(x, z, ...a, ...b)); }, Infinity);
export const inLids = (x, z) => LIDS.some((p) => inPoly(x, z, p));
export const lidEdge = (x, z) => Math.min(...LIDS.map((p) => edgeDist(x, z, p)));
