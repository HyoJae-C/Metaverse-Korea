// Cameras (Yozi 2026-11-30): three kinds, sold at the camera corner of
// Teheran Appliance Mart. Hold one and look through its viewfinder.
//
//   disp   a disposable camera: 10 shots inside, no zoom. When it is used up
//          the whole camera goes to the counter to be developed.
//   insta  meMODUry Insta: a pack of instant film is 5 shots and each photo
//          comes out on the spot.
//   pro    meMODUry Pro: a roll is 15 shots, a 5x zoom, filters. The roll
//          is developed at the counter (a day).
//
// In the bag and the hand:
//   { kind: 'camera', c: 'disp' | 'insta' | 'pro', roll: '<id>' | null, left }
//   { kind: 'film', f: 'insta' | 'roll', roll: '<id>', left }  (a new pack)
// roll: the pack's purchase on the server (supabase/080_cameras.sql), which
// counts every shot; left is only what the viewfinder shows. Small on
// purpose: this file is in the first download (the bag reads it). The
// viewfinder, the counter and the album load when first used
// (game/camera.js, core/camera-lab.js).

export const CAMERAS = {
  disp: { icon: '📸', zoom: [1, 1], film: null, w: 320, h: 240 },
  insta: { icon: '📷', zoom: [1, 2], film: 'insta', w: 320, h: 320 },
  pro: { icon: '📷', zoom: [1, 5], film: 'roll', w: 480, h: 360 },
};
export const FILMS = { insta: { icon: '🎞️', item: 'film-insta' }, roll: { icon: '🎞️', item: 'film-roll' } };
// What the counter sells (won, shots), until the server says otherwise.
export const CAMERA_ITEMS = {
  'cam-disp': { price: 8000, shots: 10, cam: 'disp' },
  'cam-insta': { price: 100000, shots: 0, cam: 'insta' },
  'cam-pro': { price: 600000, shots: 0, cam: 'pro' },
  'film-insta': { price: 4000, shots: 5, film: 'insta' },
  'film-roll': { price: 5000, shots: 15, film: 'roll' },
};
export const DEV_PRICE = 2000, DEV_HOURS = 24, ALBUM_MAX = 100;
export const SHOTS_MAX = 40; // (a roll never holds more, whatever a save says)

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isRollId = (id) => typeof id === 'string' && ID_RE.test(id);
const shots = (n) => Math.max(0, Math.min(SHOTS_MAX, n | 0));

// A bag (or hand) entry for a camera, or null.
export function cameraEntry(e) {
  if (!e || !CAMERAS[e.c]) return null;
  const roll = isRollId(e.roll) ? e.roll : null;
  if (e.c === 'disp' && !roll) return null; // (a disposable is its film)
  return { kind: 'camera', c: e.c, roll, left: roll ? shots(e.left) : 0 };
}
// A new pack of film, or null.
export function filmEntry(e) {
  if (!e || !FILMS[e.f] || !isRollId(e.roll) || shots(e.left) < 1) return null;
  return { kind: 'film', f: e.f, roll: e.roll, left: shots(e.left) };
}

// Can this film go into this camera now? null, or why not:
// 'kind' (the wrong film), 'loaded' (a roll with shots left is in it).
export function cantLoad(cam, film) {
  if (!cam || !film || CAMERAS[cam.c]?.film !== film.f) return 'kind';
  if (cam.roll && cam.left > 0) return 'loaded';
  return null;
}
export const loaded = (cam, film) => ({ kind: 'camera', c: cam.c, roll: film.roll, left: film.left });
export const unloaded = (cam) => ({ kind: 'camera', c: cam.c, roll: null, left: 0 });
// What others see in my hand: 'camera:pro'.
export const cameraHeld = (e) => (e?.kind === 'camera' && CAMERAS[e.c] ? 'camera:' + e.c : null);
