// The crate round in 3D (Yozi 2026-12-24: "3D로 하고 앞으로 밀어 넣는 걸"): a
// table seen from its near end; the thing in hand slides in towards the far
// wall and two of the same that touch become a bigger one. Rules, points and
// frame are MergeRound's (ui/merge-ui.js, core/merge.js with st.push); this
// file only draws it with three.js and reads where a touch points.
import * as THREE from 'three';
import { BOX_W, BOX_H, GOODS, FULL_MS, lineY, clampX } from '../core/merge.js';
import { MergeRound, COLORS } from './merge-ui.js';

const RAIL = 0.5; // the walls' height

function face(emoji) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.font = '92px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(emoji, 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Merge3dRound extends MergeRound {
  constructor(opts) { super(opts); this.push = true; }

  start() {
    super.start();
    this.boxEl.classList.add('mg-3d');
    const r = this.gl = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const s = this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    s.add(new THREE.HemisphereLight(0xffffff, 0x0a3a44, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-3, 9, 4);
    s.add(sun);
    const flat = (w, d, color, opacity = 1) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }));
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    const table = new THREE.Mesh(new THREE.BoxGeometry(BOX_W, 0.4, BOX_H), new THREE.MeshStandardMaterial({ color: 0x0b5d6b, roughness: 0.6 }));
    table.position.set(0, -0.2, -BOX_H / 2);
    s.add(table);
    for (let i = 1; i < 6; i++) { const lane = flat(0.03, BOX_H, 0xffffff, 0.08); lane.position.set(-BOX_W / 2 + (BOX_W * i) / 6, 0.01, -BOX_H / 2); s.add(lane); }
    const rail = new THREE.MeshStandardMaterial({ color: 0xffb21f, roughness: 0.4 });
    for (const [w, d, x, z] of [[0.3, BOX_H + 0.3, -BOX_W / 2 - 0.15, -BOX_H / 2], [0.3, BOX_H + 0.3, BOX_W / 2 + 0.15, -BOX_H / 2], [BOX_W + 0.6, 0.3, 0, -BOX_H - 0.15]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, RAIL + 0.4, d), rail);
      m.position.set(x, RAIL / 2 - 0.2, z);
      s.add(m);
    }
    this.line = flat(BOX_W, 0.08, 0xffffff, 0.45);
    this.line.position.set(0, 0.02, -lineY(this.stage));
    s.add(this.line);
    this.aim = flat(0.06, BOX_H, 0xffffff, 0.25);
    s.add(this.aim);
    this.ball = new THREE.SphereGeometry(1, 28, 20);
    this.mats = COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.05 }));
    this.faces = GOODS.map((gd) => new THREE.SpriteMaterial({ map: face(gd.emoji), depthTest: false, transparent: true }));
    this.shade = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 });
    this.disc = new THREE.CircleGeometry(1, 24);
    this.things = new Map();
    this.hand = this._thing(0);
  }

  _thing(kind) {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(this.ball, this.mats[kind]);
    const pic = new THREE.Sprite(this.faces[kind]);
    pic.scale.setScalar(1.7);
    pic.renderOrder = 2;
    const sh = new THREE.Mesh(this.disc, this.shade);
    sh.rotation.x = -Math.PI / 2; sh.position.y = -0.97; sh.scale.setScalar(1.08);
    grp.add(sh, body, pic);
    grp.userData = { kind, body, pic };
    this.scene.add(grp);
    return grp;
  }
  _set(grp, kind, x, y, scale = 1) {
    if (grp.userData.kind !== kind) { grp.userData.kind = kind; grp.userData.body.material = this.mats[kind]; grp.userData.pic.material = this.faces[kind]; }
    const r = GOODS[kind].r;
    grp.position.set(x - BOX_W / 2, r, -y);
    grp.scale.setScalar(r * scale);
  }

  // A finger aims by its left-right place alone: the table's near edge under it
  // (the camera looks straight down the table, so the edge is a plain scale).
  _at(e) {
    if (!this.cam) return BOX_W / 2;
    const b = this.cv.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * 2 - 1;
    const unit = new THREE.Vector3(1, 0, 0).project(this.cam).x - new THREE.Vector3(0, 0, 0).project(this.cam).x;
    return px / (unit || 1) + BOX_W / 2;
  }

  stop() {
    super.stop();
    if (!this.gl) return;
    this.ball.dispose(); this.disc.dispose(); this.shade.dispose();
    for (const m of this.mats) m.dispose();
    for (const m of this.faces) { m.map.dispose(); m.dispose(); }
    this.scene.traverse((o) => { if (o.isMesh && o.geometry !== this.ball && o.geometry !== this.disc) { o.geometry.dispose(); o.material.dispose?.(); } });
    this.gl.dispose();
    this.gl = null;
  }

  _paint(now) {
    const cv = this.cv, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h || !this.gl) return;
    if (this.sizeW !== w || this.sizeH !== h) {
      this.sizeW = w; this.sizeH = h;
      this.gl.setSize(w, h, false);
      this.cam.aspect = w / h;
      // the whole table in view whatever the shape: back off until its near corners fit
      const fit = () => {
        this.cam.lookAt(0, 0, -BOX_H * 0.46);
        this.cam.updateMatrixWorld();
        const near = new THREE.Vector3(BOX_W / 2 + 0.45, 0, 0.5).project(this.cam), far = new THREE.Vector3(BOX_W / 2 + 0.45, RAIL + 1.6, -BOX_H - 0.3).project(this.cam);
        return Math.abs(near.x) < 0.97 && near.y > -0.95 && far.y < 0.95 && Math.abs(far.x) < 0.97;
      };
      this.cam.position.set(0, 4.2, 2.2);
      for (let i = 0; i < 60 && !fit(); i++) { this.cam.position.y += 0.3; this.cam.position.z += 0.2; }
    }
    const warn = this.st.over / FULL_MS;
    this.line.material.color.set(warn > 0 ? 0xff4646 : 0xffffff);
    this.line.material.opacity = warn > 0 ? 0.6 + 0.4 * Math.sin(now / 70) : 0.45;
    const seen = new Set();
    for (const it of this.st.items) {
      let grp = this.things.get(it.id);
      if (!grp) { grp = this._thing(it.kind); this.things.set(it.id, grp); }
      const age = (this.st.t - it.born) * 1000;
      this._set(grp, it.kind, it.x, it.y, age < 160 ? 0.7 + 0.3 * (age / 160) : 1);
      seen.add(it.id);
    }
    for (const [id, grp] of this.things) if (!seen.has(id)) { this.scene.remove(grp); this.things.delete(id); }
    const kind = this.st.hand, ready = !this.over && now >= this.holdUntil && this.st.t >= (this.st.wait || 0);
    this.handX = clampX(this.handX, kind);
    this.hand.visible = this.aim.visible = ready;
    this._set(this.hand, kind, this.handX, GOODS[kind].r);
    this.aim.position.set(this.handX - BOX_W / 2, 0.015, -BOX_H / 2);
    this.gl.render(this.scene, this.cam);
    // points floating up from a merge (page elements over the picture)
    for (const f of this.fx) {
      if (f.el) continue;
      const p = new THREE.Vector3(f.x - BOX_W / 2, 1, -f.y).project(this.cam);
      f.el = document.createElement('b');
      f.el.className = 'mg-pop';
      f.el.textContent = '+' + f.pts;
      f.el.style.left = ((p.x + 1) / 2) * 100 + '%';
      f.el.style.top = ((1 - p.y) / 2) * 100 + '%';
      f.el.style.color = f.c;
      this.boxEl.append(f.el);
      setTimeout(() => f.el.remove(), 800);
    }
    this.fx = this.fx.filter((f) => now - f.at < 800);
  }
}
