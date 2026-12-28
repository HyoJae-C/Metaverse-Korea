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
// centre of mass, and so where the claw has to take it. `mass` evens them out
// (a bot, 90-120 rounds each, 2026-12-29): caught about 18-28% of the time, the
// uncommon ones 13-23%, the rare ones 5-12%. Heavier = slips more. `hold`: core/claw3d.js.
export const CLAW_KINDS = {
  'plush-bear': { balls: sit(...roundEars), stuffing: [2.2, 0.7, 1, 1, 5, 5, 0.6, 0.6], mass: 1, weight: 4 },
  'plush-tiger': { balls: sit(...roundEars), stuffing: [0.6, 3.2, 0.6, 0.6, 0.6, 0.6, 2.5, 2.5], mass: 1, weight: 3 },
  'plush-rabbit': { balls: sit([-0.2, 1.72, 0, 0.14], [0.2, 1.72, 0, 0.14], [-0.24, 2.02, -0.02, 0.13], [0.24, 2.02, -0.02, 0.13]), stuffing: [4, 0.6, 1, 1, 2, 2, 0.4, 0.4, 0.4, 0.4], mass: 1, weight: 3 },
  'plush-simurugi': { balls: sit([-0.45, 1.3, 0, 0.17], [0.45, 1.3, 0, 0.17]), stuffing: [0.7, 1, 1, 1, 8, 8, 1, 1], mass: 1.02, weight: 2 },
  'plush-mongle': { balls: [[0, 0.62, 0, 0.5], [-0.34, 0.6, -0.12, 0.34], [0.34, 0.6, -0.12, 0.34], [0, 0.78, -0.36, 0.32], [0, 0.95, 0.34, 0.33], [-0.26, 0.15, 0.22, 0.15], [0.26, 0.15, 0.22, 0.15], [0, 0.15, -0.34, 0.15]], stuffing: [1, 1, 1, 1, 4, 1, 1, 1], mass: 1, weight: 3 },
  'plush-mandu': { balls: [[0, 0.42, 0, 0.42], [-0.42, 0.36, 0, 0.34], [0.42, 0.36, 0, 0.34], [0, 0.4, 0.22, 0.34], [0, 0.4, -0.2, 0.34], [0, 0.82, -0.02, 0.17]], stuffing: [1, 3.5, 0.5, 1, 1, 0.5], mass: 0.6, weight: 3 },
  'plush-bungeo': { balls: [[0, 0.62, 0.02, 0.4], [-0.42, 0.62, 0, 0.35], [0.36, 0.64, 0, 0.32], [0.68, 0.66, 0, 0.2], [0.95, 0.88, 0, 0.17], [0.95, 0.44, 0, 0.17], [0, 1.02, 0, 0.16], [0, 0.62, 0.2, 0.3]], stuffing: [1.4, 2.4, 0.8, 0.7, 0.7, 0.7, 0.7, 1.2], mass: 0.66, weight: 3 },
  'plush-haechi': { balls: sit(...roundEars, [0, 1.3, -0.34, 0.3]), stuffing: [1, 2, 0.6, 0.6, 0.6, 0.6, 1, 1, 6], mass: 1.1, weight: 0, level: 60 },
  'plush-penguin': { balls: [[0, 0.5, 0, 0.48], [0, 1.14, 0.02, 0.48], [-0.48, 0.6, 0.02, 0.17], [0.48, 0.6, 0.02, 0.17], [-0.21, 0.12, 0.26, 0.15], [0.21, 0.12, 0.26, 0.15], [0, 1.6, 0, 0.18]], stuffing: [1, 0.7, 1, 1, 2, 2, 7], mass: 1, weight: 3 },
  'plush-panda': { balls: sit(...roundEars), stuffing: [5, 0.6, 0.6, 1.5, 1, 1, 0.5, 0.5], mass: 1.25, weight: 0, rare: true },
  'plush-tanghulu': { balls: [[0, 0.36, 0, 0.34], [0, 0.88, 0, 0.38], [0, 1.42, 0, 0.32], [0, 1.85, 0, 0.09]], stuffing: [3, 1, 1.6, 1], mass: 0.8, weight: 0, rare: true },
  'plush-neoguri': { balls: sit(...roundEars, [0, 0.32, -0.62, 0.24], [0, 0.46, -0.95, 0.2]), stuffing: [1.4, 0.8, 0.6, 0.6, 2, 2, 0.5, 0.5, 2, 5], mass: 1.6, weight: 0, rare: true },
  'plush-hamster': { balls: [[0, 0.52, 0, 0.53], [0, 0.98, 0.04, 0.46], [-0.27, 0.86, 0.26, 0.24], [0.27, 0.86, 0.26, 0.24], [-0.25, 0.12, 0.3, 0.13], [0.25, 0.12, 0.3, 0.13]], stuffing: [1, 0.6, 4, 4, 1, 1], mass: 0.95, weight: 3 },
  'plush-tteokkochi': { balls: [[0, 0.33, 0, 0.23], [-0.22, 0.33, 0, 0.22], [0.22, 0.33, 0, 0.22], [0, 0.86, 0, 0.23], [-0.22, 0.86, 0, 0.22], [0.22, 0.86, 0, 0.22], [0, 1.39, 0, 0.23], [-0.22, 1.39, 0, 0.22], [0.22, 1.39, 0, 0.22]], stuffing: [1, 1, 1, 1, 1, 1, 1.6, 1.6, 1.6], mass: 0.4, hold: 2.5, weight: 1 },
  'plush-bori': { balls: sit([-0.52, 1.14, 0, 0.18], [0.52, 1.14, 0, 0.18]), stuffing: [1, 1, 0.6, 0.6, 3, 0.6, 1, 4], mass: 1.85, weight: 0, rare: true },
  'plush-dukkeobi': { balls: [[0, 0.46, 0, 0.45], [-0.42, 0.42, 0, 0.32], [0.42, 0.42, 0, 0.32], [0, 0.84, 0.08, 0.4], [-0.3, 1.13, 0.18, 0.17], [0.3, 1.13, 0.18, 0.17]], stuffing: [2, 1, 1, 1, 0.5, 0.5], mass: 1.15, weight: 3 },
  'plush-dokkaebi': { balls: sit([0, 1.68, 0, 0.24], [0.56, 0.62, 0.34, 0.1], [0.56, 1.1, 0.34, 0.17]), stuffing: [1, 1, 0.6, 0.6, 1, 1, 0.5, 5, 6], mass: 1.15, weight: 3 },
  'plush-samgak': { balls: [[0, 0.5, 0, 0.42], [-0.4, 0.34, 0, 0.32], [0.4, 0.34, 0, 0.32], [0, 1.0, 0, 0.32]], stuffing: [1, 0.6, 3.2, 1], mass: 0.95, weight: 3 },
  'plush-tteok': { balls: [[0, 0.4, 0, 0.4], [0, 0.82, 0, 0.5], [-0.22, 1.16, 0.06, 0.22], [0.22, 1.16, 0.02, 0.22], [0, 1.18, -0.12, 0.2]], stuffing: [0.6, 1, 3, 3, 3], mass: 1, weight: 3 },
  'plush-kkachi': { balls: [[0, 0.5, 0, 0.46], [0, 1.1, 0.05, 0.45], [-0.42, 0.6, -0.04, 0.2], [0.42, 0.6, -0.04, 0.2], [0, 0.46, -0.66, 0.16], [0, 0.32, -0.96, 0.12]], stuffing: [1, 0.8, 1, 1, 4, 6], mass: 0.95, weight: 3 },
  'plush-bidulgi': { balls: [[0, 0.5, 0, 0.5], [0, 1.12, 0.08, 0.4], [-0.44, 0.56, -0.1, 0.2], [0.44, 0.56, -0.1, 0.2], [0, 0.45, 0.3, 0.3], [0, 0.46, -0.66, 0.14]], stuffing: [1, 0.6, 1, 1, 4, 0.5], mass: 1.1, weight: 4 },
  'plush-nyang': { balls: sit([-0.32, 1.62, 0, 0.15], [0.32, 1.62, 0, 0.15]), stuffing: [1, 1, 5, 0.6, 5, 0.6, 1, 1], mass: 1, weight: 3 },
  'plush-daram': { balls: sit(...roundEars, [0, 0.5, -0.62, 0.24], [0, 0.9, -0.72, 0.28], [0, 1.25, -0.6, 0.22]), stuffing: [1, 0.7, 0.6, 0.6, 0.6, 0.6, 0.5, 0.5, 4, 3, 3], mass: 1, weight: 3 },
  'plush-gumiho': { balls: sit([-0.33, 1.68, 0, 0.16], [0.33, 1.68, 0, 0.16], [-0.6, 0.85, -0.5, 0.24], [0, 1.15, -0.52, 0.28], [0.6, 0.85, -0.5, 0.24]), stuffing: [1, 1, 0.6, 0.6, 0.6, 0.6, 0.5, 0.5, 5, 2, 0.5], mass: 1.85, weight: 0, rare: true },
  'plush-yong': { balls: sit([-0.28, 1.74, 0, 0.13], [0.28, 1.74, 0, 0.13], [0, 0.4, -0.6, 0.2]), stuffing: [0.8, 3, 0.6, 0.6, 0.6, 0.6, 5, 0.5, 1], mass: 1.12, weight: 1 },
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
