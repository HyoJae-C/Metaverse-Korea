// First-person view, like a shooter: the camera at your eyes, your own body
// hidden, the mouse turning your head (pointer lock on a computer: click the
// world to grab the mouse, Esc to let go) and WASD walking and strafing
// where you look. Only your own screen changes: other players see you as
// always, just facing where you look.
//
// On only with V or the Settings switch: never by itself (zooming in used to
// step in, and a touchpad scroll or a phone pinch flipped the view without
// the player asking). Zooming out steps back out. Rides, the cable car,
// flying and the close-up cameras (mirror, hat workshop, fishing, runway)
// keep their own views and pause it.
import * as THREE from 'three';

const KEY = 'mk.firstPerson2'; // (new key: drops the 'on' that zooming in saved by accident)
const EYE = 1.35, EYE_SEATED = 0.95; // above the chibi head (1.2 m), so the world isn't seen from the knees
const SELFIE_SIDE = 0.32, SELFIE_UP = 0.26; // a selfie's camera: this far round to my right (rad) and above my face (m)
const SELFIE_POSE = { armR: [-1.35, 0.35, 0], foreR: [-0.15, 0, 0], head: [-0.08, 0, 0] }; // the right arm out to it (bone offsets, core/model-pack.js)
const FACE = 0.45; // the middle of the face is this far below that eye height
const PITCH = 1.35; // up and down as far as this (radians)
const SENS = 0.0028; // per pixel of mouse or finger

export function createFirstPerson(game) {
  const { camera, canvas, cam } = game;
  let on = false;
  try { on = localStorage.getItem(KEY) === '1'; } catch { /* ignore */ }
  let pitch = 0, wasActive = false, hid = false;
  let posed = false; // my arm is out for a selfie
  let inHand = null; // the held camera, hidden while a selfie is framed
  let lens = null; // a camera's viewfinder is up (game/camera.js): { scale(), zoom(dz), selfie(), offset(), reach() }
  const dir = new THREE.Vector3();
  const btn = document.getElementById('fp-btn');

  const dot = document.createElement('div');
  dot.id = 'fp-dot';
  dot.setAttribute('aria-hidden', 'true');
  dot.style.cssText = 'position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px rgba(0,0,0,.55);pointer-events:none;z-index:5;display:none';
  document.body.appendChild(dot);

  const locked = () => document.pointerLockElement === canvas;
  const unlock = () => { if (locked()) document.exitPointerLock?.(); };
  const active = () => (on || !!lens) && game.canUse();

  function set(v, quiet) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* ignore */ }
    btn?.setAttribute('aria-pressed', String(on));
    if (!on) unlock();
    if (!quiet) game.toast(game.t(on ? 'fp.on' : 'fp.off'));
  }
  btn?.setAttribute('aria-pressed', String(on));
  if (btn) btn.onclick = () => set(!on);

  // Click the world to grab the mouse (a computer only; on a phone you drag).
  canvas.addEventListener('pointerdown', (e) => {
    if (active() && !lens && e.pointerType === 'mouse' && !locked()) canvas.requestPointerLock?.()?.catch?.(() => {}); // (a viewfinder has buttons to click: drag to look)
  });
  const typing = (e) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target?.isContentEditable;
  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    if (e.code === 'KeyV' && !e.repeat && !lens) { set(!on); return; }
    // Keys that open a panel or a chat: give the mouse back to click in it.
    if (['KeyE', 'Enter', 'Space', 'KeyB', 'KeyM', 'KeyT', 'Slash', 'Tab'].includes(e.code)) unlock();
  });

  return {
    get on() { return on; },
    // A camera's viewfinder: first person while it is up, whatever the switch says.
    hold(l) { lens = l || null; if (lens) unlock(); },
    canHold: () => game.canUse(),
    active,
    set,
    // The mouse and the zoom, instead of the orbiting camera. Returns false
    // when not in first person (the normal camera takes them).
    look(look) {
      if (!active()) return false;
      const k = SENS * (lens ? lens.scale() : 1); // (zoomed in: a steadier hand)
      cam.yaw -= look.dx * k;
      pitch = THREE.MathUtils.clamp(pitch + look.dy * k, -PITCH, PITCH);
      if (lens) { if (look.zoom) lens.zoom(look.zoom); } // (the wheel and the pinch are the lens)
      else if (look.zoom > 0) { set(false); cam.dist = 4; } // zooming out: back behind your shoulder
      return true;
    },
    // Walk where you look, and face it (others see you turn your head).
    steer(moveRef) { if (active()) moveRef.yaw = cam.yaw; },
    face(root) { if (active()) root.rotation.y = cam.yaw + Math.PI; },
    // After the normal follow camera: put the camera in your eyes.
    update(p, seated) {
      const a = active();
      if (a !== wasActive) {
        wasActive = a;
        if (a) pitch = 0;
        else unlock();
      }
      dot.style.display = a && !lens ? 'block' : 'none';
      if (inHand) { inHand.visible = true; inHand = null; } // (hidden for a selfie, below)
      if (posed && !(a && lens?.selfie())) { posed = false; game.me.setMoves?.(null); }
      if (!a) {
        if (hid) { game.me.root.visible = true; hid = false; }
        return;
      }
      const eye = p.y + (seated ? EYE_SEATED : EYE);
      camera.position.set(p.x, eye, p.z);
      const c = Math.cos(pitch);
      dir.set(-Math.sin(cam.yaw) * c, -Math.sin(pitch), -Math.cos(cam.yaw) * c);
      camera.up.set(0, 1, 0);
      camera.lookAt(p.x + dir.x, eye + dir.y, p.z + dir.z);
      game.me.root.visible = false;
      hid = true;
      if (lens?.selfie()) { // the camera held out in my right hand, turned round
        // Where a hand holds it (Yozi 2026-12-24): out to my right and a
        // little above my face, looking back down at it, and my right arm
        // reaches for it. The hand itself is past the photo's edge.
        const far = lens.reach?.() || 1.15, h = Math.hypot(dir.x, dir.z) || 1, fx = dir.x / h, fz = dir.z / h;
        const cs = Math.cos(SELFIE_SIDE), sn = Math.sin(SELFIE_SIDE);
        camera.position.set(p.x + (fx * cs - fz * sn) * far, eye - FACE + SELFIE_UP + dir.y * far, p.z + (fz * cs + fx * sn) * far);
        camera.lookAt(p.x, eye - FACE, p.z);
        // The photo's frame is above the middle of the screen: tip the camera
        // down so the face is in the middle of the frame, not below it.
        const up = lens.offset?.() || 0;
        if (up) camera.rotateX(-Math.atan(2 * up * Math.tan((camera.fov * Math.PI) / 360)));
        if (!posed) { posed = true; game.me.setMoves?.(() => SELFIE_POSE); }
        game.me.root.visible = true;
        // The camera in my hand is the one taking the photo: not in it (Yozi 2026-12-24).
        game.me.root.traverse((o) => { if (!inHand && o.name.startsWith('held:camera')) inHand = o; });
        if (inHand) inHand.visible = false;
      }
    },
  };
}
