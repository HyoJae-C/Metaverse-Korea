// The wild giant elk of Rovaniemi and the elves' hospital (Yozi 12-24: "보면 도망가야
// 해, 안 도망가면 엘크가 들이받고 엘프병원으로 이송돼서 30초간 치료").
// Heavy steps in the woods first, then it trots through the village with a ring
// on the snow round it. Stay in the ring and it gets cross, lowers its head and
// charges. Each screen judges only its own player and tells the others (st.ek in
// main.js), so a charge at a friend is seen by everyone (Yozi 12-24).
// Fishing, on a shift, sitting, reading a window or typing: it leaves you alone,
// and for GRACE seconds after. Being hit costs no money and no fish.
// When and where: core/arctic-elk.js (the shared clock, the same for everyone).
import * as THREE from 'three';
import { L, fmt } from '../ui/pocha-ui.js';
import { showBubble } from '../core/players.js';
import { buzz, shake } from '../core/haptics.js';
import { buildElk } from '../core/arctic-elk-figure.js';
import { elkAt, crossness, lungeAt, RING, AIM, HIT, GRACE, HEAL } from '../core/arctic-elk.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const ELK_TEXT = {
  omen: N('The ground is shaking… something huge is coming out of the woods.', '땅이 울려요… 숲에서 뭔가 거대한 게 오고 있어요.', '地面が揺れている…森から何か大きなものが来る。', '地面在震动……森林里有什么巨大的东西过来了。'),
  here: N('A wild giant elk! Stay out of the ring round it.', '길들지 않은 거대 엘크다! 엘크 둘레의 원 밖으로 도망가요.', '野生の巨大ヘラジカだ！足元の輪の外へ逃げて。', '野生巨型驼鹿！快跑到它周围的圈外。'),
  run: N('Run!', '도망가!', '逃げて！', '快跑！'),
  dodged: N('Phew, it missed you!', '휴, 간신히 피했어요!', 'ふう、ぎりぎりでかわした！', '呼，好险，躲开了！'),
  gone: N('The elk went back into the woods.', '엘크가 숲으로 돌아갔어요.', 'ヘラジカは森へ帰っていった。', '驼鹿回森林里去了。'),
  hit: N('The elk ran you down. The elves are taking you to their hospital.', '엘크에 받혔어요. 엘프들이 병원으로 옮기고 있어요.', 'ヘラジカにはねられた。エルフたちが病院へ運んでいる。', '你被驼鹿撞倒了，精灵们正送你去医院。'),
  hospital: N('Elf Hospital', '엘프 병원', 'エルフ病院', '精灵医院'),
  healing: N('Being treated · {n}s', '치료 중 · {n}초', '治療中 · {n}秒', '治疗中 · {n}秒'),
  free: N('The treatment is free. Your money and fish are safe.', '치료비는 없어요. 돈도 물고기도 그대로예요.', '治療は無料。お金も魚もそのままだよ。', '治疗免费，钱和鱼都还在。'),
  healed: N('All better! Watch out for the elk.', '다 나았어요! 엘크 조심하세요.', 'すっかり治ったよ！ヘラジカに気をつけて。', '全好了！小心驼鹿哦。'),
  still: N('You are still being treated. {n} seconds more.', '아직 치료 중이에요. {n}초만 더 누워 있어요.', 'まだ治療中だよ。あと{n}秒。', '还在治疗中，再躺{n}秒。'),
  nurse: N('Elf nurse', '엘프 간호사', 'エルフの看護師', '精灵护士'),
  doctor: N('Elf doctor', '엘프 의사', 'エルフの医者', '精灵医生'),
};
export const NURSE_LINES = [
  N('Hold still. The plaster has reindeer on it.', '가만히 있어요. 반창고에 순록 그림 있어요.', 'じっとしてて。トナカイ柄のばんそうこうだよ。', '别动，创可贴上有驯鹿图案哦。'),
  N('The drip is hot chocolate. It works on nearly everything.', '이 수액은 핫초코예요. 웬만한 건 다 나아요.', 'この点滴はホットチョコ。たいてい治るよ。', '这点滴是热可可，几乎什么都能治。'),
  N('Third one today. That elk never says sorry.', '오늘 벌써 세 번째예요. 그 엘크는 사과를 안 해요.', '今日はもう3人目。あのヘラジカは謝らないの。', '今天第三个了，那头驼鹿从不道歉。'),
];
export const DOCTOR_LINES = [
  N('Follow my finger. Good. Now follow the elk… from far away.', '손가락 따라 보세요. 좋아요. 이제 엘크도… 멀리서만 보세요.', '指を目で追って。よし。次はヘラジカを…遠くからね。', '看我的手指。很好。看驼鹿嘛……请离远点看。'),
  N('Nothing broken. Only your pride, and that heals too.', '뼈는 멀쩡해요. 자존심만 다쳤는데 그것도 나아요.', '骨は無事。傷ついたのはプライドだけ、それも治るよ。', '骨头没事，伤的只是面子，也会好的。'),
  N('When its head goes down, run sideways.', '엘크가 고개를 숙이면 옆으로 뛰어요.', 'ヘラジカが頭を下げたら、横へ走って。', '它一低头，你就往旁边跑。'),
];

const STYLE = `
.elk-run { position: fixed; left: 50%; top: 22%; transform: translateX(-50%); z-index: 60; pointer-events: none; padding: 6px 22px; border-radius: 999px; border: 3px solid #fff; background: #d8203a; color: #fff; font-size: clamp(22px, 6vw, 34px); font-weight: 900; box-shadow: 0 4px 18px rgba(0,0,0,.35); }
.elk-run[hidden], .elk-heal[hidden] { display: none; }
.elk-heal { position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%); z-index: 60; pointer-events: none; width: min(86vw, 340px); box-sizing: border-box; padding: 12px 16px; border-radius: 18px; border: 3px solid #2f9a62; background: #fffdf6; color: #174a33; text-align: center; font-weight: 800; box-shadow: 0 6px 20px rgba(0,0,0,.3); }
.elk-heal small { display: block; margin-top: 6px; opacity: .85; font-weight: 700; }
.elk-heal .bar { margin-top: 8px; height: 10px; border-radius: 999px; background: #d9eee2; overflow: hidden; }
.elk-heal .bar i { display: block; height: 100%; background: #2f9a62; }
.elk-white { position: fixed; inset: 0; z-index: 3300; pointer-events: none; background: #fff; opacity: 0; transition: opacity .5s; }
.elk-white.on { opacity: 1; }
`;
const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };

// game: game/arctic.js's; busy(): I'm at something; toClinic(): into the hospital; toast(text, ms).
export function createElk(game, { busy, toClinic, toast }) {
  const S = { elk: null, scene: null, cross: 0, lunge: null, back: null, phase: 0, safe: 0, said: 0, near: 0, fall: null, heal: null, cool: 0, room: null, told: { n: 0, till: 0 }, heard: new Map(), now: () => Date.now() };
  let hud = null;
  const ui = () => {
    if (hud) return hud;
    const st = document.createElement('style'); st.textContent = STYLE; document.head.append(st);
    hud = { run: el('elk-run'), heal: el('elk-heal', '<b></b><div class="bar"><i></i></div><small></small>'), white: el('elk-white') };
    hud.run.hidden = hud.heal.hidden = true;
    document.body.append(hud.run, hud.heal, hud.white);
    return hud;
  };
  // A hoof on frozen ground (a low thump), and its snort.
  function thump(loud) {
    const sfx = game.sfx, c = sfx?.on !== false && sfx?._ctx?.();
    if (!c || loud < 0.03) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.16);
    g.gain.setValueAtTime(0.5 * loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    o.connect(g).connect(c.destination); o.start(); o.stop(t + 0.26);
  }
  function snort(loud) {
    const sfx = game.sfx, c = sfx?.on !== false && sfx?._ctx?.();
    if (!c || loud < 0.03) return;
    const len = 0.42, n = Math.floor(c.sampleRate * len), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const k = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(k * Math.PI) * (0.6 + 0.4 * Math.sin(i / c.sampleRate * 190)); }
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.8; g.gain.value = 0.55 * loud;
    src.connect(f).connect(g).connect(c.destination); src.start();
  }
  const quake = (big) => shake([game.$?.('scene')], big);

  function make(scene) {
    S.elk = buildElk(); S.scene = scene;
    const ringMat = new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.8, depthWrite: false }); // (only an outline: Yozi 12-24)
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.RingGeometry(RING - 0.18, RING, 64).rotateX(-Math.PI / 2), ringMat));
    g.position.y = 0.045;
    S.ring = { g, ringMat };
    scene.add(S.elk.root, g);
  }
  function unmake() {
    if (!S.elk) return;
    S.scene?.remove(S.elk.root, S.ring.g);
    S.elk.dispose(); for (const m of S.ring.g.children) { m.geometry.dispose(); m.material.dispose(); }
    S.elk = S.scene = S.lunge = S.back = null; S.cross = 0;
    if (hud) hud.run.hidden = true;
  }

  function struck(p, ry) {
    S.fall = { t: 0, x: p.x, z: p.z, dx: Math.sin(ry), dz: Math.cos(ry), ry: ry + Math.PI };
    S.cross = 0;
    thump(1); quake(true); buzz([200, 60, 120]);
    toast(L(ELK_TEXT.hit), 5000);
    ui().run.hidden = true;
  }
  // Thrown back in an arc, down on the snow, then white, and the hospital.
  function falling(dt, p) {
    const F = S.fall, root = game.me.root;
    F.t += dt;
    const k = Math.min(1, F.t / 0.5), far = 2.2 * k;
    root.position.set(F.x + F.dx * far, Math.sin(k * Math.PI) * 1.1, F.z + F.dz * far); root.rotation.y = F.ry;
    if (F.t > 1.5) ui().white.classList.add('on');
    if (F.t > 2.1) { S.fall = null; root.position.y = 0; S.heal = { until: S.now() + HEAL * 1000 + 800, bed: null, line: 0, next: 0 }; toClinic(); }
  }

  // ---- in the hospital: lie still for HEAL seconds, then back to the village ----
  const left = () => Math.max(0, Math.ceil((S.heal.until - S.now()) / 1000));
  function treat(room, npcs) {
    const V = room.villageRoom, h = ui();
    if (V.kind !== 'clinic') S.heal = null;
    const H = S.heal;
    h.white.classList.remove('on');
    if (!H) { h.heal.hidden = true; return; }
    if (!H.bed) { // a bed no friend is lying in
      const taken = (b) => (game.peopleHere?.() || []).some((o) => Math.hypot(o.x - b.x, o.z - b.z) < 0.9);
      H.bed = { ...(V.beds.find((b) => !taken(b)) || V.beds[0]), surgery: true }; // (surgery: no getting up, as on the operating table)
    }
    if (!game.seated) game.sitDown(H.bed);
    const n = Math.min(HEAL, left());
    h.heal.hidden = false;
    h.heal.children[0].textContent = '🩹 ' + L(ELK_TEXT.hospital) + ' · ' + fmt(L(ELK_TEXT.healing), { n });
    h.heal.querySelector('i').style.width = (1 - n / HEAL) * 100 + '%';
    h.heal.children[2].textContent = L(ELK_TEXT.free);
    if (S.now() > H.next && npcs?.length) { // the nurse and the doctor talk to you in turn
      const o = npcs[H.line % npcs.length];
      showBubble(o.n, game.labels, L(o.lines[(H.line >> 1) % o.lines.length]), 5500, 'chat npc-say');
      H.line++; H.next = S.now() + 6500;
    }
    if (left() <= 0) {
      S.heal = null; h.heal.hidden = true;
      game.standUp(); game.sfx?.pop?.(); toast(L(ELK_TEXT.healed), 5000);
      game.backToPark();
    }
  }

  return {
    get fallen() { return !!S.fall; },
    get charge() { return performance.now() < S.told.till ? S.told.n : 0; },
    // Asked to leave while being treated: how long is left. True: stay.
    held() { if (!S.heal || !game.interior?.villageRoom) return false; toast(fmt(L(ELK_TEXT.still), { n: left() }), 3000); return true; },
    room: (room, npcs) => { S.room = room; if (S.elk) unmake(); treat(room, npcs); },
    // Each frame in the village.
    tick(dt, p, room) {
      const now = S.now(), t = performance.now();
      if (S.room !== room) { S.room = room; S.safe = t + GRACE * 1000; if (hud) { hud.heal.hidden = true; if (!S.fall) hud.white.classList.remove('on'); } S.heal = null; }
      if (S.fall) falling(dt, p);
      if (S.heal && left() < HEAL - 3) { S.heal = null; ui().white.classList.remove('on'); } // (the hospital's door did not open)
      const e = elkAt(now);
      if (!e) { if (S.elk) { unmake(); toast(L(ELK_TEXT.gone), 4000); } return; }
      if (!S.elk || S.scene !== room.scene) { unmake(); make(room.scene); }
      const { root } = S.elk, omen = e.phase === 'omen';
      if (S.said !== e.k + e.phase[0] && (omen || S.said !== e.k + 'h')) { // once for the steps, once when it is out
        S.said = omen ? e.k + 'o' : e.k + 'h';
        toast(L(omen ? ELK_TEXT.omen : ELK_TEXT.here), 6000);
        if (!omen) { snort(1); quake(false); }
      }
      root.visible = !omen;
      if (omen) { // steps in the woods, nearer and nearer
        S.ring.g.visible = false;
        if ((S.near -= dt) <= 0) { S.near = 0.62 - e.t * 0.035; thump(0.2 + e.t * 0.1); if (e.t > 3) quake(false); }
        return;
      }
      // Where it is on this screen: on its way, or off it for a charge at me.
      let x = e.x, z = e.z, ry = e.ry, pace = e.phase === 'paw' ? 0 : 1, low = e.phase === 'paw' ? 0.5 : 0.1;
      if (S.lunge) {
        const C = S.lunge;
        C.t += dt;
        const to = C.at ? C.at.position : p; // a friend, or me
        if (C.t < AIM) { const d = Math.hypot(to.x - C.x, to.z - C.z) || 1; C.tx = to.x + (to.x - C.x) / d * 0.6; C.tz = to.z + (to.z - C.z) / d * 0.6; }
        const q = lungeAt(C.x, C.z, C.tx, C.tz, C.t);
        x = q.x; z = q.z; ry = Math.atan2(C.tx - C.x, C.tz - C.z); pace = 2; low = 1;
        if (!C.at && !S.fall && !free(t) && C.t > AIM && Math.hypot(p.x - x, p.z - z) < HIT) { C.hit = true; struck(p, ry); }
        if (q.done) { if (!C.hit && !C.at) { toast(L(ELK_TEXT.dodged), 3000); game.sfx?.pop?.(); } S.lunge = null; S.back = { t: 0, x, z, ry }; S.cool = Math.max(S.cool, t + (C.at ? 1500 : 4000)); }
      } else if (S.back) { // and back onto its way
        const B = S.back, k = Math.min(1, (B.t += dt) / 1.6), s = k * k * (3 - 2 * k);
        x = B.x + (e.x - B.x) * s; z = B.z + (e.z - B.z) * s; pace = 1; low = 0.2;
        ry = B.ry + Math.atan2(Math.sin(e.ry - B.ry), Math.cos(e.ry - B.ry)) * s;
        if (k >= 1) S.back = null;
      }
      const dist = Math.hypot(p.x - x, p.z - z), safe = free(t);
      if (!S.lunge && !S.back) {
        S.cross = crossness(S.cross, dist, dt, safe || t < S.cool || !!S.fall || x < -44);
        if (S.cross >= 1) { S.cross = 0; S.lunge = { t: 0, x, z, tx: p.x, tz: p.z }; S.told = { n: S.told.n % 9 + 1, till: t + 1500 }; snort(1); quake(false); buzz(60); }
        else friendsCharge(x, z);
      }
      root.position.set(x, 0, z); root.rotation.y = ry;
      S.phase += dt * (pace > 1.5 ? 15 : 6.2 * pace);
      const steps = S.elk.pose(dt, S.phase, { pace, low: Math.max(low, S.cross * 0.8), paw: e.phase === 'paw' && !S.lunge && !S.back ? 1 : 0, t: e.t });
      if (steps) thump(Math.max(0, 1 - dist / 28) * (pace > 1.5 ? 0.9 : 0.5));
      const R = S.ring;
      R.g.visible = !S.lunge && x > -44; R.g.position.x = x; R.g.position.z = z;
      R.ringMat.color.set(S.cross > 0.02 ? '#ff3a2e' : '#ffb52e'); R.ringMat.opacity = safe ? 0.3 : 0.85;
      const h = ui();
      h.run.hidden = !(S.cross > 0.05 || (S.lunge && !S.lunge.at)) || !!S.fall;
      if (!h.run.hidden) h.run.textContent = '🫎 ' + L(ELK_TEXT.run);
    },
    // Out of Rovaniemi: nothing of it stays.
    leave() { unmake(); S.fall = S.heal = S.room = null; if (hud) { hud.run.hidden = hud.heal.hidden = true; hud.white.classList.remove('on'); } },
    _S: S,
  };
  // A friend's screen says it is charging at them: here it does too.
  function friendsCharge(x, z) {
    for (const o of game.peopleHere?.() || []) {
      const was = S.heard.get(o.id) || 0, n = o.ek | 0;
      S.heard.set(o.id, n);
      if (n && n !== was && !S.lunge && Math.hypot(o.x - x, o.z - z) < RING * 2) { S.lunge = { t: 0, x, z, tx: o.x, tz: o.z, at: o.root }; snort(0.7); }
    }
  }
  // Is it leaving me alone just now? While I'm at something, and GRACE seconds after.
  function free(t) { if (busy()) S.safe = t + GRACE * 1000; return t < S.safe; }
}
