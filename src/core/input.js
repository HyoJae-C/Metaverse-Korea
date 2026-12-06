// Keyboard, mouse and touch input. Produces a move vector (screen-relative)
// and camera orbit/zoom deltas.

export class Input {
  constructor(canvas, joystickEl) {
    this.keys = new Set();
    this.move = { x: 0, y: 0 }; // x: right, y: forward, length ≤ 1
    this.run = false;
    this.lookDX = 0;
    this.lookDY = 0;
    this.zoom = 0;
    this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.enabled = true;

    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      this.keys.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());

    this._setupLook(canvas);
    this._setupJoystick(joystickEl);
  }

  _setupLook(canvas) {
    const pointers = new Map();
    let pinchDist = 0;
    canvas.addEventListener('pointerdown', (e) => {
      // (Not while the mouse is grabbed for first person: capturing then
      // throws InvalidStateError, and the lock already sends every move here.)
      if (document.pointerLockElement !== canvas) try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) pinchDist = this._pinch(pointers);
    });
    canvas.addEventListener('pointermove', (e) => {
      // Mouse grabbed (first person): the pointer stays put, so turn by how
      // far the mouse moved.
      if (document.pointerLockElement === canvas) {
        this.lookDX += e.movementX || 0;
        this.lookDY += e.movementY || 0;
        return;
      }
      const p = pointers.get(e.pointerId);
      if (!p) return;
      if (pointers.size === 1) {
        this.lookDX += e.clientX - p.x;
        this.lookDY += e.clientY - p.y;
      }
      p.x = e.clientX;
      p.y = e.clientY;
      if (pointers.size === 2) {
        const d = this._pinch(pointers);
        this.zoom -= (d - pinchDist) * 0.03;
        pinchDist = d;
      }
    });
    const up = (e) => pointers.delete(e.pointerId);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom += Math.sign(e.deltaY) * 1.2;
    }, { passive: false });
  }

  _pinch(pointers) {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  _setupJoystick(el) {
    if (!el) return;
    const knob = el.querySelector('.knob');
    let id = null, cx = 0, cy = 0, heldAt = 0;
    const R = 46;
    // "Under your thumb" (game/screen-layout.js): the stick is a wide
    // invisible area and its ring (the knob's parent) jumps to the touch.
    const ring = () => (el.classList.contains('float') && knob.parentElement !== el ? knob.parentElement : null);
    const reset = () => {
      id = null;
      this.stick = null;
      knob.style.transform = 'translate(-50%, -50%)';
      el.classList.remove('held');
      const g = ring();
      if (g) g.style.left = g.style.top = '';
    };
    el.addEventListener('pointerdown', (e) => {
      if (el.classList.contains('placing') || id !== null) return; // (being moved; or a second finger)
      id = e.pointerId;
      heldAt = performance.now();
      shownAt = 0; // (look again: it may have been hidden at the last look)
      try { el.setPointerCapture(id); } catch { /* pointer already gone */ }
      const r = el.getBoundingClientRect(), g = ring();
      if (g) {
        cx = e.clientX;
        cy = e.clientY;
        g.style.left = cx - r.left + 'px';
        g.style.top = cy - r.top + 'px';
        el.classList.add('held');
      } else {
        cx = r.left + r.width / 2;
        cy = r.top + r.height / 2;
      }
      handle(e);
    });
    const handle = (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > R) { dx *= R / len; dy *= R / len; }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.stick = { x: dx / R, y: -dy / R };
    };
    el.addEventListener('pointermove', handle);
    const end = (e) => { if (e.pointerId === id) reset(); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    // iPhones sometimes never send the lift (a thumb sliding off the bottom
    // edge into the home bar, a system swipe, a banner): the stick stayed
    // "held" and the character kept running. Back-ups, any of which lets go:
    // the lift reaching the window instead of the stick; the touch events'
    // own end; a new touch while no other finger is down (so the old one is
    // gone); the page losing focus or hiding; the stick itself hidden.
    addEventListener('pointerup', end, true);
    addEventListener('pointercancel', end, true);
    const touchEnd = (e) => {
      if (id !== null && ![...e.touches].some((t) => el.contains(t.target))) reset();
    };
    addEventListener('touchend', touchEnd, true);
    addEventListener('touchcancel', touchEnd, true);
    addEventListener('touchstart', (e) => {
      if (id === null || e.touches.length > e.changedTouches.length) return; // (another finger is still down)
      if (performance.now() - heldAt < 150) return; // (this very touch just took the stick)
      reset();
    }, true);
    const letGo = () => { if (id !== null) reset(); };
    addEventListener('blur', letGo);
    addEventListener('pagehide', letGo);
    document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
    // (Looked at a few times a second, not every frame: it asks the page for
    // its style, which costs when other things on screen just changed.)
    let shownAt = 0, shown = true;
    this._stickShown = () => {
      const now = performance.now();
      if (now - shownAt > 250) {
        shownAt = now;
        shown = el.isConnected && (el.checkVisibility ? el.checkVisibility() : el.getClientRects().length > 0);
      }
      return shown;
    };
    this._stickLetGo = letGo;
    reset();
  }

  update() {
    let x = 0, y = 0;
    const k = this.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    this.run = k.has('ShiftLeft') || k.has('ShiftRight');
    if (this.stick && !this._stickShown()) this._stickLetGo(); // (hidden while held: no lift will come)
    if (this.stick) {
      x = this.stick.x;
      y = this.stick.y;
      this.run = Math.hypot(x, y) > 0.92;
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    this.move.x = this.enabled ? x : 0;
    this.move.y = this.enabled ? y : 0;
  }

  consumeLook() {
    const r = { dx: this.lookDX, dy: this.lookDY, zoom: this.zoom };
    this.lookDX = this.lookDY = this.zoom = 0;
    return r;
  }
}
