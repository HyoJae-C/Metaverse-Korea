// A "subway villain" in the train car (Yozi 2026-12-01: "how about a villain
// in the subway now and then?"), downloaded only when one rides your train
// (game/subway.js picks which train with core/subway.js villainFor).
//
// spread: sits with legs and arms spread over two seats.
// phone:  stands shouting into a speakerphone.
// music:  dances to music played out loud, no earphones.
// drunk:  sways down the aisle, hiccupping.
// Walk up and ask them to keep it down (🤫): they say sorry, settle (the
// drunk one falls asleep on a seat) and the other passengers clap. Only on
// your screen: a friend in the same car sees the same villain and quiets
// them on theirs.
import { makeNpc, say, placeLabels } from '../core/npcs.js';

// What they say, in Korean with how it sounds and what it means (core/npcs.js phraseText).
export const VILLAIN_LINES = {
  spread: [['아~ 편하다 😌', 'a~ pyeonhada', 'Ahh, so comfy']],
  phone: [
    ['여보세요?! 어, 나 지하철!', 'yeoboseyo?! eo, na jihacheol!', "Hello?! Yeah, I'm on the subway!"],
    ['뭐라고? 안 들려!!', 'mworago? an deullyeo!!', "What? I can't hear you!!"],
    ['ㅋㅋㅋㅋ 진짜?!', 'kekeke jinjja?!', 'LOL, really?!'],
  ],
  music: [
    ['🔊 쿵짝쿵짝 ♪♫', 'kungjjak kungjjak', 'Boom-chick boom-chick ♪'],
    ['이 노래 좋지 않아요?', 'i norae jochi anayo?', "Isn't this song great?"],
  ],
  drunk: [
    ['딸꾹! 🥴', 'ttalkkuk!', 'Hic!'],
    ['한 잔 더~!', 'han jan deo~!', 'One more round~!'],
    ['노래방 가자~!', 'noraebang gaja~!', "Let's go to karaoke~!"],
  ],
};
export const SORRY = ['앗, 죄송합니다 🙇', 'at, joesonghamnida', "Oh, I'm sorry"];
export const ASLEEP = ['쿨쿨… 💤', 'kulkul…', 'Zzz…'];
const SAY_EVERY = { spread: 9, phone: 3.6, music: 6, drunk: 4.5 };
export const SHUSH_REACH = 2.2; // m

// Legs and arms wide (bone offsets, radians: core/model-pack.js setMoves).
const SPREAD_MOVES = { legL: [0, 0, -0.55], legR: [0, 0, 0.55], armL: [0, 0, 1.0], armR: [0, 0, -1.0] };

/**
 * kind: one of core/subway.js VILLAINS. built: the train car (its scene,
 * seats and colliders, game/subway.js's interior). me: your character.
 * passengers(): the riders already in the car (main.js patronNpcs), to clap.
 * Returns { update(dt, camera, w, h), action(p), shush(), dispose(), kind, quiet }.
 */
export function createSubwayVillain({ kind, built, me, passengers = () => [], layer = document.getElementById('labels'), rand = Math.random }) {
  const o = makeNpc(layer, '');
  o.tag.style.visibility = 'hidden'; // (no name tag; the speech bubbles still show)
  const root = o.ch.root;
  const seats = built.seats;
  const taken = []; // seats the villain takes off the sit list (given back on dispose)
  const takeSeat = (s) => { const k = seats.indexOf(s); if (k >= 0) { seats.splice(k, 1); taken.push(s); } };
  // A bench seat with a free seat beside it (the spreader takes both).
  function benchPair() {
    for (let k = 0; k < seats.length; k++) {
      const s = seats[k], n = seats.find((q) => q !== s && q.z === s.z && q.x - s.x > 0.4 && q.x - s.x < 1.1);
      if (n) return [s, n];
    }
    return null;
  }
  let sitting = false, quiet = false, walkDir = 1, sayT = 1.2 + rand() * 1.5, swayT = 0;
  if (kind === 'spread') {
    const pair = benchPair();
    if (pair) {
      const [a, b] = pair;
      root.position.set((a.x + b.x) / 2, 0, a.z);
      root.rotation.y = a.ry;
      takeSeat(a); takeSeat(b);
      sitting = true;
      o.ch.activity('sit');
      o.ch.setMoves(() => (quiet ? null : SPREAD_MOVES));
    }
  }
  if (!sitting) {
    // Standing in the aisle, away from where you stepped in.
    const x = me.root.position.x > 0 ? -5 : 5;
    root.position.set(kind === 'drunk' ? 0 : x, 0, kind === 'drunk' ? 0 : 0.45 * (rand() < 0.5 ? -1 : 1));
    root.rotation.y = rand() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
    if (kind === 'music') o.ch.activity('dance');
  }
  built.scene.add(root);

  function settleDrunk() {
    // Asleep on the nearest free seat.
    let best = null, bd = Infinity;
    for (const s of seats) { const d = Math.hypot(s.x - root.position.x, s.z - root.position.z); if (d < bd) { bd = d; best = s; } }
    root.rotation.z = 0;
    if (!best) return;
    takeSeat(best);
    root.position.set(best.x, 0, best.z);
    root.rotation.y = best.ry;
    sitting = true;
    o.ch.activity('sit');
  }
  function shush() {
    if (quiet) return false;
    quiet = true;
    o.ch.play('bow');
    say(o, layer, SORRY);
    if (kind === 'music') o.ch.activity(null);
    if (kind === 'drunk') setTimeout(() => { settleDrunk(); say(o, layer, ASLEEP); }, 1800);
    passengers().forEach((q, i) => setTimeout(() => q.ch.play('clap'), 300 + i * 120));
    return true;
  }
  return {
    kind,
    get quiet() { return quiet; },
    get npc() { return o; },
    /** You're close enough to ask them to keep it down. */
    near: (p) => !quiet && Math.hypot(p.x - root.position.x, p.z - root.position.z) < SHUSH_REACH,
    shush,
    update(dt, camera, w, h) {
      let speed = 0;
      if (!quiet && kind === 'drunk' && !sitting) {
        // Wobbling up and down the aisle, a step at a time.
        swayT += dt;
        root.rotation.z = Math.sin(swayT * 2.2) * 0.12;
        // Stops in front of you when you come up (to be asked to keep it down).
        const mp = me.root.position, close = Math.hypot(mp.x - root.position.x, mp.z - root.position.z) < SHUSH_REACH + 0.4;
        if (close) root.rotation.y = Math.atan2(mp.x - root.position.x, mp.z - root.position.z);
        const go = !close && Math.sin(swayT * 0.9) > -0.2;
        if (go) {
          root.position.x += walkDir * dt * 0.55;
          root.position.z = Math.sin(swayT * 1.3) * 0.35;
          if (Math.abs(root.position.x) > 2.8) { walkDir = -walkDir; root.position.x = Math.sign(root.position.x) * 2.8; } // (between the poles)
          root.rotation.y = walkDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          speed = 0.12;
        }
      }
      o.ch.animate(dt, speed);
      if (!quiet && (sayT -= dt) <= 0) {
        const lines = VILLAIN_LINES[kind];
        say(o, layer, lines[Math.floor(rand() * lines.length)]);
        sayT = SAY_EVERY[kind] * (0.8 + rand() * 0.4);
      }
      placeLabels(o, camera, w, h);
    },
    dispose() {
      o.ch.setMoves(null);
      root.parent?.remove(root);
      o.tag.remove();
      o.bubble?.remove();
      o.bubble = null;
      seats.push(...taken.splice(0));
    },
  };
}
