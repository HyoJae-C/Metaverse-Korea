// A bank's front on the street (stores.json "front": "bank", Seoul Bank and
// its branches): it should read as a bank from across the road, not as one
// more shop. Granite pillars either side, a granite canopy over the door
// instead of a striped awning, a wider glass front with three panes, a
// stripe of the bank's colour along the base, and a lit "24h ATM" plate
// beside the door. The pillars, canopy and stripe go into the shop's one
// front mesh (vertex colours), the panes into its glass mesh, so a bank
// costs one draw call more than a shop (the ATM plate).
import * as THREE from 'three';

const GRANITE = '#d9d4cc', GRANITE_DARK = '#a9a39a';

// part(list, sx, sy, sz, x, y, z, color): storefronts.js's box maker.
export function bankFrontParts(part, solid, panes, color) {
  part(solid, 7.2, 3.0, 0.14, 0, 1.5, 0.05, GRANITE); // the stone wall round the glass
  for (const x of [-3.35, 3.35]) {
    part(solid, 0.55, 3.3, 0.55, x, 1.65, 0.3, GRANITE); // pillars
    part(solid, 0.7, 0.2, 0.7, x, 0.1, 0.3, GRANITE_DARK); // their feet
  }
  part(solid, 7.6, 0.24, 1.5, 0, 3.12, 0.75, GRANITE_DARK); // canopy over the door
  part(solid, 7.0, 0.22, 0.04, 0, 0.32, 0.14, color); // the bank's colour along the base
  for (const x of [-2.15, 2.15]) part(panes, 1.7, 2.0, 0.05, x, 1.4, 0.14);
}

let atmTex = null;
function atmTexture(color) {
  if (atmTex) return atmTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#ffffff';
  g.font = 'bold 54px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('24h ATM', 128, 50);
  atmTex = new THREE.CanvasTexture(c);
  atmTex.colorSpace = THREE.SRGBColorSpace;
  return atmTex;
}

// The ATM plate on the pillar's street face, right of the door.
export function addAtmPlate(group, color) {
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.38), new THREE.MeshBasicMaterial({ map: atmTexture(color) }));
  plate.position.set(3.35, 2.2, 0.58);
  plate.name = 'atm';
  group.add(plate);
  return plate;
}
