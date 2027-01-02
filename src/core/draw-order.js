// The order solid things are drawn in: three.js's own (by material, then
// nearest first), with the meshes that need the same kind of shader kept
// together. One material drawn on meshes with and without their own colours
// (the trees, the walls near and far) made three.js work its shader out again
// at every change from one to the other: 40 times a frame in Seongsu, a fifth
// of the memory the game threw away while you stood still (2027-01-03).
const kind = (o) => (o.instanceColor ? 1 : 0) + (o.geometry?.attributes.color?.itemSize === 4 ? 2 : 0);
export function drawOrder(a, b) {
  return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id
    || a.materialVariant - b.materialVariant || kind(a.object) - kind(b.object) || a.z - b.z || a.id - b.id;
}
