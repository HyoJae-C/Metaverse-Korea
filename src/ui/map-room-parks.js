// The town map: the walks and water of a park that is a room of its own
// (Seoul Forest). Its room lies on the map where the park is, but the street
// has only closed woods there, so the map showed a plain green (Yozi
// 2026-12-29). The plan is downloaded the first time the park is on the map.
const BOX = [-560, -190, -270, 160]; // x0, z0, x1, z1: the park
let plan = null, asked = false;

// view: { box: [x0, z0, x1, z1] on screen, scale: px per m, poly(points): begins a path, again(): draws once more }.
export function drawRoomParks(g, { box, scale, poly, again }) {
  if (box[2] < BOX[0] || box[0] > BOX[2] || box[3] < BOX[1] || box[1] > BOX[3]) return;
  if (!plan) {
    if (!asked) { asked = true; import('../data/seoul-forest-plan.js').then((m) => { plan = m; again(); }, () => { asked = false; }); }
    return;
  }
  g.fillStyle = '#a9d8f0';
  for (const p of [plan.LAKE, plan.WETLAND, plan.ECO_POND]) { poly(p); g.closePath(); g.fill(); }
  g.strokeStyle = '#efe6d2';
  for (const [w, ...c] of plan.WALKS) {
    poly(Array.from({ length: c.length / 2 }, (_, i) => [c[i * 2], c[i * 2 + 1]]));
    g.lineWidth = Math.max(1, w * scale);
    g.stroke();
  }
}
