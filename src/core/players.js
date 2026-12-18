// Other players: spawns their characters, interpolates movement and shows
// name tags and emote bubbles.
import { parseRide } from './bike-garage.js';
import { dalRiderY, dalClock } from './seoul-dal.js';
import { t, getLanguage } from './i18n.js';
import * as THREE from 'three';
import { HELD_KINDS, heldBase } from './held.js';
// Looping poses others can show (see Character.activity).
const ACTIVITIES = new Set(['dance', 'pushup', 'situp', 'fish', 'reel', 'run', 'clap', 'lie', 'mat', 'matsit', 'trip', 'pullup', 'curl', 'snip', 'read', 'swim', 'tube', 'dive', 'listen', 'bumper', 'hug', 'hugg', ...SNOW_POSES, ...Object.keys(STUDIO_MOVES)]); // (yoga poses, the reformer, the bench press)
import { seatPosition } from './bikes.js';
import { trickPose, TRICK_BY_ID } from './skatepark.js';
import { createCharacter } from './character.js';
import { SNOW_POSES } from './snowballs.js';
import { STUDIO_MOVES } from './studio-moves.js';
import { Companion } from './companion.js';
import { ITEMS, isPet } from './inventory.js';
import { styleNameTag } from './emblems.js';
import { titleLine } from './titles.js';
import { sanitizeLook } from '../data/appearance.js';
import { umbrellaByNet } from '../data/umbrellas.js';

// Z.z.z: someone whose game went to the background (phone app switch, tab
// behind) says so once (st.zz). When their signal then drops, they stay
// where they were on this screen, asleep, for this long, then go. Nothing
// more is sent or tracked for it (Yozi 2026-12-06).
export const SLEEP_KEEP_MS = 5 * 60 * 1000;
const GROUND_SNAP = 1.5; // m: someone this near a hill's ground is walking on it (not flying over, not on a seat far above)
export class RemotePlayers {
  // isOperator(name) → Promise<boolean>: asks the server whether that name
  // belongs to an operator (only asked when a player shows the badge).
  // coasterSeat(ch, cs, p): put a rider on the roller coaster (cs = their
  // train and seat, sent once; the train itself runs on the shared clock).
  // tick(p, players, dt): more to draw on each player every frame (the
  // flying costumes, game/sky-flight.js).
  // boardGame() → the id of the board game I am playing, or null: people in
  // another game (or none) get a 🎲 bubble over their heads (game/board-games.js).
  // blocked(x, z, r): the street's walls (core/collision.js), so someone
  // drawn ahead of their last update stops at a wall instead of in it.
  constructor(scene, labelLayer, { isOperator, titleOf, coasterSeat, tick, boardGame, groundAt, blocked, onTap } = {}) {
    this.onTap = onTap || null; // (id, name): their name tag or body was tapped (the profile card)
    this.groundAt = groundAt || null; // (x, z) → the ground's height on a steep hill (0: none)
    this.blocked = blocked || null;
    this.coasterSeat = coasterSeat || null;
    this.boardGame = boardGame || (() => null);
    this.scene = scene;
    this.layer = labelLayer;
    this.players = new Map();
    this.isOperator = isOperator || (async () => false);
    this.titleOf = titleOf || (async () => 0); // (name, title id) → 0, or their place: may they wear it (core/titles.js)
    this.tick = tick || null;
  }

  // Name tag with the operator badge and a weekly title, each only once the
  // server has said yes (core/titles.js).
  _tag(p, look) {
    const clean = sanitizeLook(look);
    styleNameTag(p.tag, p.name, clean);
    if (!clean.op && !clean.ttl) return;
    const name = p.name;
    Promise.all([
      clean.op ? this.isOperator(name).catch(() => false) : false,
      clean.ttl ? this.titleOf(name, clean.ttl).catch(() => false) : false,
    ]).then(([operator, ttl]) => {
      if (!operator && !ttl) return;
      if (this.players.get(p.id) !== p || p.name !== name || sanitizeLook(p.look).ttl !== clean.ttl) return;
      styleNameTag(p.tag, p.name, clean, { operator, lang: getLanguage(), title: ttl ? titleLine(clean.ttl, Number(ttl) || 1, t('title.' + clean.ttl)) : null });
    });
  }

  join(peer) {
    const had = this.players.get(peer.id);
    if (had) {
      // Back after their signal dropped: still asleep until they move.
      if (had.ghost) { clearTimeout(had.ghostTimer); had.ghost = false; }
      return;
    }
    // Same name, new id (the page was reloaded): the old sleeper goes.
    const name0 = String(peer.name || '');
    if (name0 && name0 !== '?') for (const [id, q] of this.players) if (q.ghost && q.name === name0.slice(0, 16)) this.leave(id);
    const ch = createCharacter(peer.look); // sanitized inside
    // Hidden until their first position arrives. A phone on its lock screen
    // stays in the room (presence) but its game is paused and sends nothing,
    // so without this they stood at the map's origin, inside the shop there.
    ch.root.visible = false;
    this.scene.add(ch.root);
    const tag = document.createElement('div');
    tag.className = 'nametag other';
    tag.style.display = 'none';
    tag.onclick = () => { const q = this.players.get(peer.id); if (q) this.onTap?.(q.id, q.name); };
    const name = String(peer.name || 'Traveler').slice(0, 16);
    this.layer.appendChild(tag);
    const p = {
      id: peer.id, ch, tag, bubble: null, name,
      target: null, ry: 0, s: 0,
      model: peer.look?.model ?? null, // (debug: what they wear)
      look: peer.look,
    };
    this.players.set(peer.id, p);
    this._tag(p, peer.look);
  }

  // The name the server knows them by (019_chat_names.sql), when the one
  // they announced isn't theirs.
  setName(id, name) {
    const p = this.players.get(id);
    if (!p || !name || p.name === name) return;
    p.name = String(name).slice(0, 16);
    this._tag(p, p.look);
  }

  // Their signal dropped. Asleep (st.zz): keep them standing there, Z.z.z
  // over their head, for SLEEP_KEEP_MS; true if kept. Otherwise they leave.
  keepAsleep(id) {
    const p = this.players.get(id);
    if (!p || !p.asleep || p.hidden || !p.target) return false;
    p.ghost = true;
    clearTimeout(p.ghostTimer);
    p.ghostTimer = setTimeout(() => { if (this.players.get(id) === p && p.ghost) this.leave(id); }, SLEEP_KEEP_MS);
    return true;
  }
  // People really here (not the ones left asleep after their signal dropped).
  get connected() { let n = 0; for (const p of this.players.values()) if (!p.ghost) n++; return n; }
  isGhost(id) { return !!this.players.get(id)?.ghost; }

  leave(id) {
    const p = this.players.get(id);
    if (!p) return;
    clearTimeout(p.ghostTimer);
    p.zz?.remove();
    this.scene.remove(p.ch.root);
    p.pet?.dispose();
    p.tag.remove();
    p.bubble?.remove();
    this.players.delete(id);
  }

  setLook(id, look) {
    const p = this.players.get(id);
    if (!p) return;
    const old = p.ch.root;
    p.ch = createCharacter(look);
    p.model = look?.model ?? null;
    p.look = look;
    this._tag(p, look);
    p.bk = false; // re-applied on the next update
    p.hd = null;
    p.ch.root.position.copy(old.position);
    p.ch.root.rotation.copy(old.rotation);
    p.ch.root.visible = old.visible;
    this.scene.remove(old);
    this.scene.add(p.ch.root);
  }

  // Positions for the map.
  // Where everyone is (the map's dots). A flying operator (game/sky-flight.js,
  // "fl") is left off, like their name tag.
  list() {
    return [...this.players.values()].filter((p) => p.target && !p.target.fl).map((p) => ({ x: p.ch.root.position.x, z: p.ch.root.position.z, name: p.name }));
  }

  state(id, st) {
    const p = this.players.get(id);
    if (!p) return;
    if (!p.target) {
      p.ch.root.position.set(st.x, 0, st.z);
      p.ch.root.rotation.y = Number.isFinite(st.ry) ? st.ry : 0;
      if (!p.hidden) p.ch.root.visible = true;
    }
    // Estimate their velocity from the last two updates, so we can draw them
    // where they are now rather than where they were when they sent it.
    const now = performance.now();
    p.vx = p.vz = 0;
    if (p.target && p.lastAt && st.s > 0.01) {
      const dt = (now - p.lastAt) / 1000;
      const vx = (st.x - p.target.x) / dt, vz = (st.z - p.target.z) / dt;
      if (dt > 0.03 && dt < 1 && Math.hypot(vx, vz) < 40) { p.vx = vx; p.vz = vz; } // not a teleport
    }
    // A jump (taxi, map, warp: st.tp counts them): put them there at once,
    // rather than sliding them across the map.
    if (p.target && st.tp !== p.target.tp) {
      p.ch.root.position.set(st.x, Number.isFinite(st.y) ? Math.max(-6, Math.min(140, st.y)) : 0, st.z);
      if (Number.isFinite(st.ry)) p.ch.root.rotation.y = st.ry;
      p.vx = p.vz = 0;
      if (p.pet) { const r = p.ch.root; p.pet.place(r.position.x, r.position.z, r.rotation.y, r.position.y); }
    }
    p.lastAt = now;
    p.target = st;
    this._sleep(p, st.zz === 1);
  }

  _sleep(p, on) {
    if (on === !!p.asleep) return;
    p.asleep = on;
    if (on && !p.zz) {
      p.zz = document.createElement('div');
      p.zz.className = 'zz';
      // A big Z, then smaller ones rising up to the right, one after another (style.css .zz).
      for (const [k, c] of [['b', 'Z'], ['m', 'z'], ['s', 'z']]) { const z = document.createElement('span'); z.className = 'zz-' + k; z.textContent = c; p.zz.appendChild(z); }
      p.zz.style.display = 'none';
      this.layer.appendChild(p.zz);
    } else if (!on && p.zz) { p.zz.remove(); p.zz = null; }
  }

  // Is someone already sitting on the chair at (x, z)?
  // Who sits on the seat at (x, z), if anyone.
  sitterAt(x, z) {
    for (const [id, p] of this.players) if (p.target?.sit && Math.hypot(p.target.x - x, p.target.z - z) < 0.3) return id;
    return null;
  }

  // Everyone holding a tarot café queue number (see core/tarot-queue.js).
  tickets() {
    const out = [];
    for (const [id, p] of this.players) if (!p.hidden && !p.ghost && p.target?.tq) out.push({ id, tq: p.target.tq });
    return out;
  }

  seatTaken(x, z) {
    for (const p of this.players.values()) {
      if (p.target?.sit && Math.hypot(p.target.x - x, p.target.z - z) < 0.3) return true;
    }
    return false;
  }

  // Blocked people: no character, name tag or bubbles on this screen.
  hide(id) {
    const p = this.players.get(id);
    if (!p) return;
    p.hidden = true;
    p.ch.root.visible = false;
    p.pet?.dispose();
    p.pet = null;
    for (const el of [p.tag, p.bubble, p.zz]) if (el) el.style.display = 'none';
  }
  nameOf(id) { return this.players.get(id)?.name ?? null; }
  lookOf(id) { return this.players.get(id)?.look ?? null; } // what they wear (to stand them in a minigame)
  // Where another player is right now (x, z), or null.
  // Where someone is, by their latest update (not where the smoothed
  // character has got to yet: after a jump that can lag by many metres).
  // Who is under a tap at (x, y) on screen, nearest the camera first: their
  // body, from the feet to a little over the head. null: nobody.
  pickAt(x, y, camera, width, height) {
    let best = null, bestD = Infinity;
    const v = this._pickV ||= new THREE.Vector3();
    const screen = (px, py, pz) => { v.set(px, py, pz).project(camera); return v.z < 1 ? [(v.x + 1) / 2 * width, (1 - v.y) / 2 * height] : null; };
    for (const p of this.players.values()) {
      const r = p.ch.root;
      if (!r.visible || p.tag.style.display === 'none') continue;
      const feet = screen(r.position.x, r.position.y, r.position.z), head = screen(r.position.x, r.position.y + 1.9, r.position.z);
      if (!feet || !head) continue;
      const h = feet[1] - head[1], half = Math.max(18, h * 0.28);
      if (Math.abs(x - feet[0]) > half || y > feet[1] + 6 || y < head[1] - 10) continue;
      const d = camera.position.distanceToSquared(r.position);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best ? { id: best.id, name: best.name } : null;
  }

  positionOf(id) {
    const p = this.players.get(id);
    return p ? (p.target || p.ch.root.position) : null;
  }

  chat(id, text, ms = 6000, kind = 'chat') {
    const p = this.players.get(id);
    if (!p || p.hidden) return null;
    showBubble(p, this.layer, text, ms, kind);
    return p.name;
  }

  // The closest visible player within r metres who is not riding: { id, name }.
  nearestFree(x, z, r) {
    let best = null, bd = r;
    for (const [id, p] of this.players) {
      if (p.hidden || p.asleep || !p.target || p.target.bk || p.target.fl || p.target.sit) continue; // (riding, a flying operator: game/sky-flight.js, or sitting or lying down: the seat beside them comes first)
      const d = Math.hypot(p.ch.root.position.x - x, p.ch.root.position.z - z);
      if (d < bd) { bd = d; best = { id, name: p.name }; }
    }
    return best;
  }

  // Everyone visible within r metres who is not riding or seated, closest first.
  // seated: true also counts people sitting down (a board game is played from a chair).
  nearbyFree(x, z, r, { seated = false } = {}) {
    const out = [];
    for (const [id, p] of this.players) {
      if (p.hidden || p.asleep || !p.target || p.target.bk || p.target.fl || (p.target.sit && !seated)) continue; // (riding, a flying operator: game/sky-flight.js, or sitting or lying down: the seat beside them comes first)
      const d = Math.hypot(p.ch.root.position.x - x, p.ch.root.position.z - z);
      if (d < r) out.push({ id, name: p.name, d });
    }
    return out.sort((a, b) => a.d - b.d);
  }

  // Someone in this area by their name (names are unique), or null.
  idByName(name) {
    const key = String(name || '').toLowerCase();
    for (const [id, p] of this.players) if (!p.hidden && !p.ghost && p.target && p.name.toLowerCase() === key) return id;
    return null;
  }

  // Make someone easy to spot for a while: their name tag glows and a bubble
  // pops over their head (only on this screen). Used for friend requests.
  ping(id, text = '👋', ms = 10000) {
    const p = this.players.get(id);
    if (!p || p.hidden) return false;
    p.tag.classList.remove('ping');
    void p.tag.offsetWidth; // restart the animation
    p.tag.classList.add('ping');
    clearTimeout(p.pingTimer);
    p.pingTimer = setTimeout(() => p.tag.classList.remove('ping'), ms);
    showBubble(p, this.layer, text, Math.min(ms, 6000));
    return true;
  }

  kindOf(id) { return this.players.get(id)?.target?.bk || 0; }
  rootOf(id) { return this.players.get(id)?.ch.root ?? null; }
  charOf(id) { const p = this.players.get(id); return p && !p.hidden ? p.ch : null; }
  // Where someone is right now, predicted from their last update and speed
  // (no smoothing delay): used to keep a passenger glued to the driver.
  predicted(id) {
    const p = this.players.get(id);
    if (!p?.target) return null;
    const ahead = Math.min(0.3, (performance.now() - (p.lastAt || 0)) / 1000);
    return { position: { x: p.target.x + (p.vx || 0) * ahead, z: p.target.z + (p.vz || 0) * ahead }, rotation: { y: p.ch.root.rotation.y } };
  }

  // dance: a move from core/dance-moves.js (a dance learned at the academy).
  emote(id, anim, emoji, dance, beats) {
    const p = this.players.get(id);
    if (!p || p.hidden) return;
    if (dance) p.ch.dance(dance, beats);
    else if (anim) p.ch.play(anim);
    showBubble(p, this.layer, emoji);
  }

  // Their pet walking with them (pt: the pet's item id), seen by everyone.
  // Not while they fly (game/sky-flight.js): the pet would give them away.
  _pet(p) {
    const id = !p.hidden && !p.target.fl && isPet(p.target.pt) ? p.target.pt : null;
    if ((p.pet?.id || null) === id) return;
    p.pet?.dispose();
    p.pet = null;
    if (!id) return;
    p.pet = new Companion(id, ITEMS[id].pet);
    this.scene.add(p.pet.root);
    const r = p.ch.root;
    p.pet.place(r.position.x, r.position.z, r.rotation.y, r.position.y);
  }

  update(dt, camera, width, height) {
    const v = new THREE.Vector3();
    for (const p of this.players.values()) {
      const r = p.ch.root;
      if (p.target) {
        const k = 1 - Math.exp(-dt * 10);
        const [nx, nz] = drawnStep(r.position.x, r.position.z, p.target, p.vx || 0, p.vz || 0, (performance.now() - (p.lastAt || 0)) / 1000, k, this.blocked);
        r.position.x = nx; r.position.z = nz;
        const hill = this.groundAt ? this.groundAt(p.target.x, p.target.z) : 0; // (a hill higher than the cap: Baegundae's steps and top are 159-192 m up, and friends there were drawn at 140 m, inside the rock. Yozi 2026-11-27: "my friend disappears")
        r.position.y += ((Number.isFinite(p.target.y) ? Math.max(-6, Math.min(Math.max(p.target.fl || p.target.cr ? 260 : 140, hill + GROUND_SNAP), p.target.y)) : 0) - r.position.y) * k; // subway stairs, the Namsan cable car and summit, Seoul Dal
        // On a steep hill (Bukhansan): where they are drawn runs a little ahead of where they said they were, and their height
        // comes a few times a second, so going up they sank to the knees (Yozi 2026-11-27: "my friend's legs still look sunk").
        // If they are walking on the ground there, they stand on the ground where you see them.
        if (this.groundAt && Number.isFinite(p.target.y) && !p.target.fl && !p.target.cr) {
          const there = hill;
          if (there && Math.abs(p.target.y - there) < GROUND_SNAP) { const here = this.groundAt(r.position.x, r.position.z); if (here) r.position.y = here; }
        }
        const dalY = p.target.dl ? dalRiderY(p.target.dl, dalClock()) : null; // in Seoul Dal's gondola: its height from the clock, not their stepped updates
        if (dalY !== null) r.position.y = dalY;
        let d = p.target.ry - r.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        r.rotation.y += d * k;
        const inCar = p.target.bk === 3 && [4, 6, 7].includes(this.players.get(p.target.on)?.target?.bk);
        const bv = p.target.bk === 1 ? String(p.target.bv || '').slice(0, 40) : '';
        if ((p.target.bk || 0) !== (p.bk || 0) || inCar !== !!p.inCar || bv !== (p.bv || '')) {
          p.bk = p.target.bk || 0; p.inCar = inCar; p.bv = bv;
          p.ch.setBike(p.bk, p.bk === 1 ? parseRide(bv) || undefined : undefined, inCar); // their ride and skin
        }
        // A skate park trick ("id.n"): play it here too.
        const tk = p.target.bk === 1 && typeof p.target.tk === 'string' ? p.target.tk.slice(0, 24) : '';
        if (tk !== (p.tk || '')) { p.tk = tk; const id = tk.split('.')[0]; p.trick = TRICK_BY_ID[id] ? { id, t: 0 } : null; }
        if (p.trick) {
          p.trick.t += dt;
          const pose = trickPose(p.trick.id, p.trick.t);
          p.ch.setTrick(pose, 0);
          if (!pose) p.trick = null;
        }
        if ((p.target.hd || null) !== (p.hd || null)) { p.hd = HELD_KINDS.includes(heldBase(p.target.hd)) ? p.target.hd : null; p.ch.setHeld(p.hd); }
        p.ch.setUmbrella(umbrellaByNet(p.target.um)); // (its pattern: data/umbrellas.js)
        p.ch.activity?.(ACTIVITIES.has(p.target.ac) ? p.target.ac : null); // gym, fishing, dancing
        if (p.target.ac === 'read' && !p.bubble) showBubble(p, this.layer, t('book.reading'), 3000); // 📖 reading…
        else if (playingBoard(p.target.bg) && p.target.bg !== this.boardGame() && !p.bubble) showBubble(p, this.layer, t('boardGame.playing'), 3000); // 🎲 in a board game (not mine)
        p.ch.animate(dt, p.target.sit ? 0 : p.target.s || 0, !!p.target.sit);
        this._pet(p);
      }
      // Riding with someone (tandem or car): sit in our seat of their vehicle.
      if (p.target?.bk === 3 && p.target.on) {
        const d = this.players.get(p.target.on);
        if (d) { [r.position.x, r.position.z] = seatPosition(d.ch.root, d.target?.bk, p.target.seat || 0); r.rotation.y = d.ch.root.rotation.y; }
      }
      // On the roller coaster: their seat in the train, every frame, from
      // the shared clock (no positions sent while they ride).
      if (this.coasterSeat && p.target?.cs > 0) { this.coasterSeat(p.ch, p.target.cs, p); p.onCoaster = true; }
      else if (p.onCoaster) { p.onCoaster = false; r.rotation.set(0, r.rotation.y, 0); p.ch.setMoves?.(null); p.ch.setWind?.(0); }
      if (p.target) this.tick?.(p, this, dt);
      if (p.pet) p.pet.fences = this.fences || null;
      if (p.pet) p.pet.update(dt, { x: r.position.x, z: r.position.z, y: r.position.y, ry: r.rotation.y }, p.bk === 1 && /\.sleigh$/.test(p.bv || '') ? 'sleigh' : !!p.target?.bk || !!p.target?.db, false); // (waits out of sight while they ride, a duck boat too)
      // In a taxi (game/taxi.js sets cabHidden): not drawn, no name tag.
      const cab = !!p.cabHidden;
      if (cab !== !!p.cabWas) { p.cabWas = cab; if (!p.hidden) r.visible = !cab; }
      if (p.hidden || !p.target) continue; // not placed yet (see join)
      v.set(r.position.x, r.position.y + 1.55, r.position.z).project(camera);
      const visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      const dist = camera.position.distanceTo(r.position);
      const show = visible && dist < 60 && !cab;
      const sx = (v.x * 0.5 + 0.5) * width, sy = (-v.y * 0.5 + 0.5) * height;
      // A flying operator (game/sky-flight.js, "fl") goes without a name
      // tag: just the costume up there. Chat bubbles still show.
      const flying = !!p.target.fl;
      for (const el of [p.tag, p.bubble, p.zz]) {
        if (!el) continue;
        el.style.display = show && !(flying && el === p.tag) && !(el === p.zz && p.bubble) ? '' : 'none';
        el.style.transform = `translate(-50%, -100%) translate(${sx}px, ${sy - (el === p.tag ? 0 : 24)}px)`;
      }
    }
  }
}

// "bg": the board game someone is playing (its game id, a few letters).
const playingBoard = (bg) => typeof bg === 'string' && /^[0-9a-z]{1,12}$/.test(bg);

// A new bubble starts where its speaker's name tag already is, so it never
// shows for a moment at the corner of the screen before the next frame
// places it. A speaker without a placed tag keeps it hidden until then.
function placeLikeTag(p, b) {
  const tr = p.tag?.style.transform;
  if (tr) {
    b.style.transform = tr + ' translateY(-24px)';
    b.style.display = p.tag.style.display;
  } else b.style.display = 'none';
}

// A bubble holding built elements (a picture and text), e.g. the big-catch
// trophy over someone's head.
export function showBubbleEl(p, layer, content, ms = 5000, kind = '') {
  p.bubble?.remove();
  const b = document.createElement('div');
  b.className = kind ? 'bubble ' + kind : 'bubble';
  b.append(content);
  placeLikeTag(p, b);
  layer.appendChild(b);
  p.bubble = b;
  setTimeout(() => { if (p.bubble === b) { b.remove(); p.bubble = null; } }, ms);
}

export function showBubble(p, layer, text, ms = 2500, kind = '') {
  p.bubble?.remove();
  const b = document.createElement('div');
  b.className = kind ? 'bubble ' + kind : 'bubble';
  b.textContent = text; // always text, never HTML
  placeLikeTag(p, b);
  layer.appendChild(b);
  p.bubble = b;
  setTimeout(() => {
    if (p.bubble === b) {
      b.remove();
      p.bubble = null;
    }
  }, ms);
}

// Where someone is drawn next frame: eased toward their last update plus a
// little of their speed (so they're drawn where they are now, not where they
// were). Two things used to put people inside buildings (Yozi 2026-12-12:
// "people walk through walls and buildings"):
// - Running into a wall, their position stops changing, so nothing more is
//   sent, and they were drawn up to 0.4 s of their speed ahead (4.8 m at a
//   run, 10 m in a car) inside the wall until they moved again. A sender
//   always sends within about 0.7 s while it moves (net/rate.js), so after
//   STALE_S with nothing new they have stopped: no more running ahead.
// - Turning a corner or stopping at a wall between two updates, the guess
//   ahead and the easing ran straight through the building's corner. With
//   blocked (the street's walls) the guess ahead stops short of a wall, and
//   the easing slides along it like our own walking does, unless where they
//   said they were is itself in a footprint (a roof, the stream's channel,
//   a flying operator): then as before.
export const STALE_S = 1;
export function drawnStep(x, z, target, vx, vz, since, k, blocked = null, r = 0.3) {
  const moving = (vx || vz) && since < STALE_S;
  const ahead = moving ? Math.min(0.3, since) + 0.1 : 0; // + the smoothing delay
  let gx = target.x + vx * ahead, gz = target.z + vz * ahead;
  const walls = blocked && !target.fl && !target.cr && !target.sit && !target.on && !blocked(target.x, target.z, r) ? blocked : null;
  if (walls && ahead && walls(gx, gz, r)) {
    let f = 0.5; // (back toward where they said they were until it's clear)
    for (; f > 0.1 && walls(target.x + vx * ahead * f, target.z + vz * ahead * f, r); f /= 2);
    if (f <= 0.1) f = 0;
    gx = target.x + vx * ahead * f; gz = target.z + vz * ahead * f;
  }
  const dx = (gx - x) * k, dz = (gz - z) * k;
  if (!walls || !walls(x + dx, z + dz, r) || walls(x, z, r)) return [x + dx, z + dz];
  if (!walls(x + dx, z, r)) return [x + dx, z];
  if (!walls(x, z + dz, r)) return [x, z + dz];
  return Math.hypot(gx - x, gz - z) > 3 ? [gx, gz] : [x, z]; // (stuck on a corner far from them: put them there)
}
