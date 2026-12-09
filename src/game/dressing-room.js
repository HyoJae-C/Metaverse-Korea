// The dressing room (Yozi 2026-12-06): open 🪞 Style (the button next to the
// bag; Yozi 2026-12-09: clothes have a window of their own, with the space
// round it showing you) and the camera comes close in front of your
// character, which stands big above the panel. Tap clothes to put them on or
// take them off and see them on you at once; drag the view to turn round to
// your side and back. Closing it puts the camera back where it was.
//
// No second 3D canvas: it is your own character in the world, so lipstick,
// glow, a held item and timed clothes all show as others see them. The main
// loop reads `on`, `lookY` and the zoom range (src/main.js).
import { t } from '../core/i18n.js';
import '../ui/dressing.css';

const HEIGHT = 1.9; // the character with hair and a hat (1.2 m), and room around it
const DIST = [2.2, 6]; // how close the camera may come, and how far
const TOP = 0.09; // the buttons along the top of the screen

export function createDressingRoom(game) {
  const { $, cam, camera } = game;
  const panel = $('style-panel');
  let saved = null, turned = null, lookY = 0, hint = null, hintShown = false;

  // The free part of the screen above the panel, as a share of its height
  // (all of it when the panel stands at the side: ui/dressing.css).
  const free = () => {
    const r = panel.getBoundingClientRect();
    if (r.left > innerWidth * 0.55) return 1;
    return Math.min(0.75, Math.max(0.3, (r.top || innerHeight * 0.5) / innerHeight));
  };
  // Distance and aim so the character fills the free part, centred in it,
  // under the buttons along the top (TOP of the height). For a level camera
  // half the screen's height at distance d is d·tan(fov/2), and the middle of
  // the free part is 1 - TOP - f on the screen (1 at the top, -1 at the bottom).
  const aim = (f, d, tan) => 0.6 - (1 - TOP - f) * tan * d; // (0.6: the character's middle)
  function frame() {
    const f = free(), tan = Math.tan((camera.fov * Math.PI) / 360);
    const d = Math.min(DIST[1], Math.max(DIST[0], HEIGHT / (2 * (f - TOP) * tan)));
    return { d, y: aim(f, d, tan) };
  }
  function enter() {
    saved = { ...cam };
    turned = game.me.root.rotation.y;
    panel.classList.add('dressing');
    document.body.classList.add('dressing');
    const { d, y } = frame();
    // You turn round to face the camera where it is (at a wardrobe you stood
    // facing it: the camera stays on the room's side, not inside the wardrobe).
    game.me.root.rotation.y = cam.yaw;
    Object.assign(cam, { dist: d, pitch: 0 });
    lookY = y;
    if (!hintShown) { hintShown = true; showHint(); }
  }
  function exit() {
    panel.classList.remove('dressing');
    document.body.classList.remove('dressing');
    if (saved) Object.assign(cam, saved);
    if (turned != null) game.me.root.rotation.y = turned; // (back the way you stood)
    turned = null;
    saved = null;
    hint?.remove();
    hint = null;
  }
  function showHint() {
    hint = document.createElement('div');
    hint.className = 'dress-hint';
    hint.textContent = '↔ ' + t('closet.drag');
    panel.parentElement.append(hint);
    setTimeout(() => { hint?.classList.add('gone'); }, 2600);
    setTimeout(() => { hint?.remove(); hint = null; }, 3200);
  }

  return {
    get on() { return !!saved; },
    // Where the camera looks: below the character, so it stands in the free part.
    get lookY() { return lookY; },
    dist: DIST,
    // Every frame while it may matter: `want` is the Wardrobe tab showing,
    // and the camera free for a close-up.
    tick(want) {
      if (want && !saved) enter();
      else if (!want && saved) exit();
      else if (saved) lookY = aim(free(), cam.dist * Math.cos(cam.pitch), Math.tan((camera.fov * Math.PI) / 360)); // (zoomed, or the panel grew: keep it centred)
    },
  };
}
