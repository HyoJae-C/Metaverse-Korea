// The graphics chip gets a thing ready the first time it is drawn, and until
// then it waits behind you: turning round in Seongsu for the first time
// stopped the picture for most of a second (slow phone, measured 2027-01-02).
// So the street is drawn once in every direction as you arrive, a slice at a
// time, two pixels wide, under the real picture; and once more when the places
// near you have come (they load after you).
import { PerspectiveCamera } from 'three';

const SLICES = 12, EVERY = 350, AGAIN = 12000; // ms between two slices; until the second round
export function createLookRound({ renderer, scene, now = () => performance.now() }) {
  const eye = new PerspectiveCamera();
  eye.rotation.order = 'YXZ';
  let left = SLICES, rounds = 2, next = 0;
  // Before the street is drawn. camera: the one it will be drawn with.
  return function lookRound(camera) {
    const t = now();
    if (!rounds || t < next) return;
    next = t + EVERY;
    eye.layers.mask = camera.layers.mask; eye.near = camera.near; eye.far = camera.far; eye.fov = 70; eye.aspect = Math.tan(Math.PI / SLICES) * 1.05 / Math.tan(35 * Math.PI / 180);
    eye.position.copy(camera.position);
    eye.rotation.set(0, (--left / SLICES) * Math.PI * 2, 0);
    eye.updateProjectionMatrix(); eye.updateMatrixWorld(true);
    const shadows = renderer.shadowMap.autoUpdate, k = renderer.getPixelRatio(), el = renderer.domElement;
    renderer.shadowMap.autoUpdate = false; // (the sun's shadows are the real picture's)
    renderer.setViewport(0, 0, 2 / k, 2 / k); renderer.setScissor(0, 0, 2 / k, 2 / k); renderer.setScissorTest(true);
    renderer.render(scene, eye);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, el.width / k, el.height / k);
    renderer.shadowMap.autoUpdate = shadows;
    if (!left) { left = SLICES; rounds--; next = t + AGAIN; }
  };
}
