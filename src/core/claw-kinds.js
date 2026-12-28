// The plushies in the 3D claw machine: their balls for core/claw3d.js
// ([x, y, z, r], sitting on y = 0 and looking towards +z) and how often each
// is put in. `rare` ones come one at a time. Looks: ui/claw3d-models.js.
const sit = (...ears) => [
  [0, 0.46, 0, 0.45], [0, 1.16, 0.04, 0.5],
  [-0.46, 0.62, 0.14, 0.17], [0.46, 0.62, 0.14, 0.17],
  [-0.28, 0.2, 0.36, 0.2], [0.28, 0.2, 0.36, 0.2], ...ears,
];
const roundEars = [[-0.38, 1.56, 0, 0.17], [0.38, 1.56, 0, 0.17]];
// Each has its own balance: `stuffing` says which balls hold beans instead of
// cotton (sitting ones: body, head, two arms, two legs, ears…), which moves its
// centre of mass, and so where the claw has to take it.
export const CLAW_KINDS = {
  'plush-bear': { balls: sit(...roundEars), stuffing: [2.2, 0.7, 1, 1, 5, 5, 0.6, 0.6], mass: 1, weight: 4 },
  'plush-tiger': { balls: sit(...roundEars), stuffing: [0.6, 3.2, 0.6, 0.6, 0.6, 0.6, 2.5, 2.5], mass: 1, weight: 3 },
  'plush-rabbit': { balls: sit([-0.2, 1.72, 0, 0.14], [0.2, 1.72, 0, 0.14], [-0.24, 2.02, -0.02, 0.13], [0.24, 2.02, -0.02, 0.13]), stuffing: [4, 0.6, 1, 1, 2, 2, 0.4, 0.4, 0.4, 0.4], mass: 1, weight: 3 },
  'plush-simurugi': { balls: sit([-0.45, 1.3, 0, 0.17], [0.45, 1.3, 0, 0.17]), stuffing: [0.7, 1, 1, 1, 8, 8, 1, 1], mass: 0.95, weight: 2 },
  'plush-mongle': { balls: [[0, 0.62, 0, 0.5], [-0.34, 0.6, -0.12, 0.34], [0.34, 0.6, -0.12, 0.34], [0, 0.78, -0.36, 0.32], [0, 0.95, 0.34, 0.33], [-0.26, 0.15, 0.22, 0.15], [0.26, 0.15, 0.22, 0.15], [0, 0.15, -0.34, 0.15]], stuffing: [1, 1, 1, 1, 4, 1, 1, 1], mass: 1, weight: 3 },
  'plush-mandu': { balls: [[0, 0.42, 0, 0.42], [-0.42, 0.36, 0, 0.34], [0.42, 0.36, 0, 0.34], [0, 0.4, 0.22, 0.34], [0, 0.4, -0.2, 0.34], [0, 0.82, -0.02, 0.17]], stuffing: [1, 3.5, 0.5, 1, 1, 0.5], mass: 0.95, weight: 3 },
  'plush-bungeo': { balls: [[0, 0.62, 0.02, 0.4], [-0.42, 0.62, 0, 0.35], [0.36, 0.64, 0, 0.32], [0.68, 0.66, 0, 0.2], [0.95, 0.88, 0, 0.17], [0.95, 0.44, 0, 0.17], [0, 1.02, 0, 0.16], [0, 0.62, 0.2, 0.3]], stuffing: [1.4, 2.4, 0.8, 0.7, 0.7, 0.7, 0.7, 1.2], mass: 1, weight: 3 },
  'plush-haechi': { balls: sit(...roundEars, [0, 1.3, -0.34, 0.3]), stuffing: [1, 2, 0.6, 0.6, 0.6, 0.6, 1, 1, 6], mass: 1.1, weight: 0, rare: true },
};
export const RARE = 'plush-haechi';
export const FULL = 24; // plushies in a full machine

// What goes in: `n` picked by weight, never many of one kind.
export function fill(n, rand = Math.random, have = {}) {
  const count = { ...have }, ids = Object.keys(CLAW_KINDS), out = [];
  for (let i = 0; i < n; i++) {
    const w = ids.map((id) => CLAW_KINDS[id].weight / (1 + (count[id] || 0)));
    let r = rand() * w.reduce((a, b) => a + b, 0), k = 0;
    while (k < ids.length - 1 && (r -= w[k]) >= 0) k++;
    out.push(ids[k]);
    count[ids[k]] = (count[ids[k]] || 0) + 1;
  }
  return out;
}
