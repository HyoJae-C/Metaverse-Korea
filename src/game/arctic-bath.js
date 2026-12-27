// The sauna and the ice hole in Rovaniemi (Yozi 2026-12-24: "a랑 b같이"). The
// rules are core/avanto.js, the house, the hole and the room core/arctic-bath.js.
//   The sauna: you wrap a towel round you at the door (your own clothes come
//     back when you leave the shore), sit on the benches with whoever is there,
//     and throw water on the stones: the steam warms everybody in the room.
//     The birch whisk (vihta): beat yourself with it, shoulders, back and legs.
//   The ice hole: run and jump off the deck, breathe calmly to last longer,
//     climb out steaming. Friends see the jump, the splash and the shivering.
// Friends hear of it through st.sa = "<heat>,<ladles thrown>,<in the water>".
import * as THREE from 'three';
import { L, fmt } from '../ui/pocha-ui.js';
import { Dip, heatDown, heatUp, wave, LADLE } from '../core/avanto.js';
import { FLOAT_Y } from '../core/arctic-bath.js';
import { STUDIO_MOVES } from '../core/studio-moves.js';
import { PACK } from '../data/characters/index.js';
import { xpPlay } from '../core/xp-play.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const BATH_TEXT = {
  sauna: N('Sauna by the lake', '호숫가 사우나', '湖畔のサウナ', '湖畔桑拿'),
  into: N('Into the sauna', '사우나 들어가기', 'サウナに入る', '进入桑拿房'),
  how: N('🧖 Sit on a bench (the upper one is hotter) and throw water on the stones. When you are hot, go out and jump into the ice hole!', '🧖 벤치에 앉아요 (위쪽이 더 뜨거워요). 돌에 물을 부으면 김이 확! 달아오르면 나가서 얼음 구멍에 풍덩!', '🧖 ベンチに座って（上の段のほうが熱い）、石に水をかけよう。温まったら外の氷の穴へドボン！', '🧖 坐到长凳上（上层更热），往石头上浇水。热透了就出去跳进冰洞！'),
  throw: N('Throw water', '물 붓기', '水をかける', '浇水'),
  friend: N('💨 Löyly! {name} threw water on the stones.', '💨 뢰윌리! {name}님이 돌에 물을 부었어요.', '💨 ロウリュ！{name}さんが石に水をかけました。', '💨 Löyly！{name}往石头上浇了水。'),
  hot: N('🥵 Hot right through! Now run to the ice hole outside!', '🥵 푹 익었어요! 이제 밖의 얼음 구멍으로 달려요!', '🥵 芯まで熱い！さあ外の氷の穴へ走ろう！', '🥵 热透了！快跑去外面的冰洞！'),
  heat: N('Heat', '열기', '熱さ', '热度'),
  suit: N('Another towel', '수건 색 바꾸기', 'タオルの色を替える', '换条毛巾'),
  whisk: N('Birch whisk', '자작나무 가지', '白樺の枝', '桦树枝'),
  whisked: N('🌿 That smells of summer! Your skin glows.', '🌿 여름 숲 냄새! 온몸이 화끈화끈, 개운해요.', '🌿 夏の森の香り！肌がポカポカします。', '🌿 夏天森林的味道！全身热乎乎的。'),
  jump: N('Jump into the ice hole', '얼음 구멍에 뛰어들기', '氷の穴に飛び込む', '跳进冰洞'),
  coldFirst: N('🥶 You are not warmed up: you will last only a few seconds. The sauna is right there!', '🥶 몸이 안 데워져서 몇 초밖에 못 버텨요. 바로 옆이 사우나예요!', '🥶 体が温まっていないので数秒しかもちません。すぐ隣がサウナです！', '🥶 身体还没热，只能坚持几秒。旁边就是桑拿房！'),
  breathe: N('Breathe', '숨 쉬기', '呼吸', '呼吸'),
  breatheHow: N('Press when the circle fills the ring', '원이 테두리에 꽉 찰 때 눌러요', '円が輪いっぱいになったら押す', '圆圈填满圆环时按下'),
  out: N('Climb out', '나가기', '上がる', '上岸'),
  calm: N('Calm…', '후우…', 'ふぅ…', '呼……'),
  gasp: N('Gasp!', '헉!', 'ひゃっ！', '嘶！'),
  brr: N('🥶 Brrr! Out you come. {s} seconds.', '🥶 으으, 추워! {s}초 버텼어요.', '🥶 ブルルッ！{s}秒でした。', '🥶 好冷！坚持了{s}秒。'),
  good: N('🧊 {s} seconds in the ice hole! Your whole skin tingles.', '🧊 얼음물에서 {s}초! 온몸이 찌릿찌릿해요.', '🧊 氷の穴で{s}秒！全身がピリピリします。', '🧊 冰洞里{s}秒！全身麻酥酥的。'),
  great: N('🏅 {s} seconds! The elves clap: a real avantouinti!', '🏅 {s}초! 엘프들이 박수를 쳐요. 진짜 아반토우인티!', '🏅 {s}秒！エルフたちが拍手。本物のアヴァントウインティ！', '🏅 {s}秒！精灵们鼓掌：真正的avantouinti！'),
  best: N(' New best!', ' 최고 기록!', ' 自己ベスト！', ' 新纪录！'),
  bestWas: N(' (best {s})', ' (최고 {s}초)', '（最高{s}秒）', '（最佳{s}秒）'),
  master: N('Sauna elf', '사우나 엘프', 'サウナのエルフ', '桑拿精灵'),
};
export const MASTER_LINES = [
  N('Finland has about 3 million saunas, for 5.5 million people!', '핀란드엔 사우나가 300만 개쯤 있어요. 사람은 550만 명인데요!', 'フィンランドにはサウナが約300万。人口は550万人なのに！', '芬兰大约有300万间桑拿，而人口才550万！'),
  N('The steam has a name: löyly. Throw a ladle and listen.', '이 김에는 이름이 있어요. 뢰윌리. 한 국자 붓고 들어 봐요.', 'この蒸気には名前がある。ロウリュ。ひとすくいかけて、耳をすまして。', '这蒸汽有名字，叫löyly。浇一勺，听听看。'),
  N('The birch whisk smells of summer. We freeze a few for December.', '자작나무 다발에서는 여름 냄새가 나요. 겨울에 쓰려고 얼려 둬요.', '白樺の束は夏の香り。冬のために凍らせておくの。', '桦树枝有夏天的味道，我们冻起来冬天用。'),
];
export const GUARD_LINES = [
  N('Breathe out slowly as you go in. The cold is only loud at first.', '들어갈 때 천천히 숨을 내쉬어요. 추운 건 처음에만 시끄러워요.', '入るときはゆっくり息を吐いて。冷たさが騒ぐのは最初だけ。', '下水时慢慢呼气，冷只在一开始吵闹。'),
  N('I keep the hole open. Turn your back and it wants to be ice again.', '이 구멍은 제가 지켜요. 한눈팔면 금방 다시 얼거든요.', 'この穴は私が番をしてる。目を離すとすぐ凍りたがるの。', '这个洞由我看着，一转身它就想结冰。'),
];

// Arms hugged round oneself, shoulders up, shivering (friends see it too).
STUDIO_MOVES.dip = (t) => {
  const q = Math.sin(t * 34) * 0.05, w = Math.sin(t * 2.2) * 0.04;
  return { spine: [0.1 + w, q * 0.6, 0], head: [-0.16, q, 0], armL: [-0.95, 0.25 + q, 0.5], armR: [-0.95, -0.25 + q, -0.5], foreL: [-1.5, 0.3, 0], foreR: [-1.5, -0.3, 0], legL: [-0.2 + w * 3, 0, 0], legR: [-0.2 - w * 3, 0, 0], kneeL: [0.4, 0, 0], kneeR: [0.4, 0, 0] };
};

// Beating oneself with the birch whisk on the bench: the left shoulder, over the
// right one onto the back, then the legs (friends see it too). One beat a BEAT.
export const WHISK = 5.4, BEAT = 0.45;
const SPOTS = [ // [upper arm, forearm] lifted, and as it lands; how the body bends
  [[-1.5, 0.1, -0.9], [-0.9, 0, 0], [-1.35, 0.5, 0.35], [-1.55, 0.5, 0], [0.04, 0.22, 0]],
  [[-2.3, 0, -0.5], [-0.7, 0, 0], [-2.75, 0, -0.1], [-1.9, 0, 0], [0.24, 0, 0]],
  [[-1.5, 0, -0.35], [-0.7, 0, 0], [-0.75, 0.1, 0.05], [-0.35, 0, 0], [0.38, 0, 0]],
];
export const whiskBeat = (t) => { const n = Math.floor(t / BEAT); return { n, k: t / BEAT - n, spot: Math.floor(n / 4) % 3 }; };
STUDIO_MOVES.vihta = (t) => {
  const { k, spot } = whiskBeat(t), [a, b, c, d, spine] = SPOTS[spot], e = k < 0.55 ? 0.5 + 0.5 * Math.cos(k / 0.55 * Math.PI) : ((k - 0.55) / 0.45) ** 2; // up slowly, down quickly; lands as the beat ends
  const mix = (p, q) => p.map((v, i) => v + (q[i] - v) * e);
  return { clip: 'sit', y: 0.12, z: 0.24, spine, head: [0.1, 0, 0], armR: mix(a, c), foreR: mix(b, d) };
};
// The whisk itself: a bound handle and a fan of leafy twigs, held by the handle.
let whiskGeo = null;
function whiskMesh() {
  if (!whiskGeo) {
    const parts = [], add = (g, col) => { const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(col), n = q.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(arr, i * 3); q.setAttribute('color', new THREE.BufferAttribute(arr, 3)); parts.push(q); };
    add(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 7), '#efe6d2'); add(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 8).translate(0, 0.13, 0), '#b98a4e');
    for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.03 + (i % 5) * 0.036, y = 0.24 + (i % 9) * 0.058; add(new THREE.SphereGeometry(0.06, 5, 4).scale(0.75, 1.25, 0.35).rotateY(a).rotateZ(-Math.cos(a) * 0.5).translate(Math.cos(a) * r * (0.7 + y), y, Math.sin(a) * r * (0.5 + y * 0.5)), ['#4f9a3a', '#3b8a2f', '#6fbf4c', '#2f7a30'][i % 4]); }
    const total = parts.reduce((s, q) => s + q.attributes.position.count, 0); whiskGeo = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) { const arr = new Float32Array(total * 3); let at = 0; for (const q of parts) { arr.set(q.attributes[k].array, at); at += q.attributes[k].array.length; } whiskGeo.setAttribute(k, new THREE.BufferAttribute(arr, 3)); }
  }
  const m = new THREE.Mesh(whiskGeo, new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'vihta';
  return m;
}

const STYLE = `
.ba-hud { position: fixed; inset: 0; z-index: 58; pointer-events: none; color: #fff; font-weight: 900; text-shadow: 0 2px 0 #3a1408; user-select: none; -webkit-user-select: none; }
.ba-hud[hidden], .ba-hud [hidden] { display: none; }
body.ba-in :is(.tools, .ride-btn, #keys-panel, .emote-wheel, #action-btn, .site-foot) { display: none !important; }
.ba-bar { position: absolute; left: 50%; top: 70px; transform: translateX(-50%); width: min(58vw, 300px); text-align: center; font-size: 16px; }
.ba-bar i { display: block; height: 18px; margin-top: 4px; border: 3px solid #fff; border-radius: 12px; background: rgba(20,20,40,.65); overflow: hidden; box-sizing: border-box; }
.ba-bar u { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #ffc21f, #ff6a1f 60%, #ff2a2a); background-size: min(58vw, 300px) 100%; }
.ba-hud.water .ba-bar u { background: linear-gradient(90deg, #2a7bff, #29d3ff); }
.ba-bar.full i { animation: bafull .4s infinite alternate; } @keyframes bafull { to { box-shadow: 0 0 20px #ff8a2a; } }
.ba-secs { font-size: clamp(34px, 9vw, 60px); line-height: 1; font-variant-numeric: tabular-nums; }
.ba-btns { position: absolute; right: max(16px, env(safe-area-inset-right)); bottom: 118px; display: flex; gap: 12px; align-items: flex-end; }
.ba-hud:not(.water) .ba-btns { right: auto; left: max(16px, env(safe-area-inset-left)); }
.ba-hud.water .ba-btns { bottom: 26px; }
.ba-btns button { pointer-events: auto; touch-action: manipulation; position: relative; border: 4px solid #fff; border-radius: 50%; width: 104px; height: 104px; color: #fff; font: inherit; font-size: 15px; line-height: 1.15; background: #f0541e; box-shadow: 0 6px 0 #9c2d0a; text-shadow: inherit; -webkit-tap-highlight-color: transparent; }
.ba-btns button:active { transform: translateY(5px); box-shadow: none; } .ba-btns button:disabled { filter: saturate(.25) brightness(.8); }
.ba-btns b { display: block; font-size: 30px; line-height: 1.1; }
.ba-btns button.whisk { background: #3b9a3f; box-shadow: 0 6px 0 #1d5a22; }
.ba-btns button.out { width: 78px; height: 78px; font-size: 13px; background: #2c8f4d; box-shadow: 0 6px 0 #165a2c; } .ba-btns button.out b { font-size: 22px; }
.ba-btns button.air { width: 132px; height: 132px; background: rgba(14,60,120,.8); box-shadow: 0 0 0 4px rgba(255,255,255,.25); }
.ba-btns button.air::before { content: ''; position: absolute; inset: 0; margin: auto; width: 100%; height: 100%; border-radius: 50%; background: #29b6ff; transform: scale(var(--air, .2)); }
.ba-btns button.air.now::before { background: #35e08a; }
.ba-btns button.air span, .ba-btns button.air b { position: relative; }
.ba-tip { position: absolute; right: 16px; bottom: 172px; font-size: 14px; max-width: 200px; text-align: right; text-shadow: 0 1px 0 #10264a, 0 0 6px #10264a; }
.ba-say { position: absolute; left: 50%; top: 40%; transform: translate(-50%,-50%); font-size: clamp(28px, 8vw, 52px); opacity: 0; }
.ba-say.pop { animation: basay .8s ease-out; } @keyframes basay { 0% { opacity: 0; scale: .5 } 25% { opacity: 1; scale: 1.1 } 100% { opacity: 0; scale: 1 } }
.ba-cold { position: absolute; inset: 0; opacity: 0; box-shadow: inset 0 0 90px 30px #bfe8ff; }
.ba-sweat { position: absolute; inset: 0; opacity: 0; box-shadow: inset 0 0 110px 26px rgba(255,96,30,.75); }
`;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const BEST_KEY = 'mk.avantobest', JUMP = 0.95; // seconds in the air
const parse = (w) => { const a = typeof w === 'string' && w.length < 24 ? w.split(',').map(Number) : null; return a?.length === 3 && a.every(Number.isFinite) ? { heat: Math.max(0, Math.min(100, a[0])), ladles: a[1], wet: a[2] === 1 } : null; };

// Soft puffs of steam (and drops of water), all in one draw.
function puffs(scene, max = 260) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c), geo = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), look = new Float32Array(max * 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('look', new THREE.BufferAttribute(look, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, k: { value: 500 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec2 look; uniform float k; varying float a; void main() { a = look.y; vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; gl_PointSize = min(300., look.x * k / max(.4, -q.z)); }',
    fragmentShader: 'uniform sampler2D map; varying float a; void main() { gl_FragColor = vec4(1., 1., 1., texture2D(map, gl_PointCoord).a * a); }',
  });
  const pts = new THREE.Points(geo, mat), bits = Array.from({ length: max }, () => ({ life: 0 }));
  pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  let next = 0;
  return {
    scene,
    puff(x, y, z, { size = 0.5, up = 0.5, spread = 0.2, life = 1.6, alpha = 0.4, grow = 1, fall = 0, dx = 0, dz = 0 } = {}) { const r = () => (Math.random() - 0.5) * 2 * spread; Object.assign(bits[next++ % max], { x, y, z, vx: dx + r(), vy: up * (0.7 + Math.random() * 0.6), vz: dz + r(), size, alpha, life, all: life, grow, fall }); },
    tick(dt, height) {
      mat.uniforms.k.value = height || 500;
      let live = 0;
      bits.forEach((q, i) => {
        if (q.life > 0) { q.life -= dt; q.vy -= q.fall * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; live++; }
        const n = q.life > 0 ? 1 - q.life / q.all : 1;
        pos.set([q.x || 0, q.y || 0, q.z || 0], i * 3); look[i * 2] = (q.size || 0) * (1 + n * (q.grow || 0)); look[i * 2 + 1] = q.life > 0 ? q.alpha * Math.min(1, n * 6) * (1 - n) : 0;
      });
      pts.visible = live > 0;
      if (live) { geo.attributes.position.needsUpdate = true; geo.attributes.look.needsUpdate = true; }
    },
    drop() { pts.removeFromParent(); geo.dispose(); mat.dispose(); map.dispose(); },
  };
}

// Birch leaves knocked loose, fluttering down.
function leaves(scene, max = 36) {
  const im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.035, 6).scale(0.7, 1.3, 1), new THREE.MeshLambertMaterial({ color: '#5cb043', side: THREE.DoubleSide }), max), bits = Array.from({ length: max }, () => ({ life: 0 })), o = new THREE.Object3D();
  im.frustumCulled = false; im.visible = false; scene.add(im);
  let next = 0;
  return {
    toss(x, y, z) { const r = () => (Math.random() - 0.5) * 1.8; Object.assign(bits[next++ % max], { x, y, z, vx: r(), vy: 0.5 + Math.random(), vz: r(), a: Math.random() * 6, life: 2.4 }); },
    tick(dt) {
      let live = 0;
      bits.forEach((q, i) => {
        if (q.life > 0) { live++; q.life -= dt; q.vy = Math.max(-0.55, q.vy - 4 * dt); const slow = Math.exp(-dt * 2); q.vx *= slow; q.vz *= slow; q.x += (q.vx + Math.sin(q.life * 6 + q.a) * 0.25) * dt; q.y = Math.max(0.05, q.y + q.vy * dt); q.z += q.vz * dt; }
        o.position.set(q.x || 0, q.y || 0, q.z || 0); o.rotation.set(q.life * 3 + q.a || 0, q.life * 2 || 0, q.a || 0); o.scale.setScalar(q.life > 0 ? Math.min(1, q.life * 2) : 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      });
      im.visible = live > 0; im.instanceMatrix.needsUpdate = true;
    },
    drop() { im.removeFromParent(); im.geometry.dispose(); im.material.dispose(); im.dispose(); },
  };
}
// Skin gone rosy from the heat: a copy of a person's painted atlas with its skin
// cell drawn towards pink, by how flushed they are (0…1); 0 gives the old one back.
const flushed = new WeakMap(); // root → { mat, from, base, meshes, level }
export function flush(root, level) {
  const step = Math.round(Math.max(0, Math.min(1, level)) * 12) / 12;
  let F = flushed.get(root);
  if (F && (!F.meshes[0].parent || F.meshes[0].material !== F.mat)) { F.mat.map.dispose(); F.mat.dispose(); flushed.delete(root); F = null; } // (dressed otherwise since)
  if (!step) { if (F) { for (const m of F.meshes) m.material = F.from; F.mat.map.dispose(); F.mat.dispose(); flushed.delete(root); } return; }
  if (F?.level === step) return;
  if (!F) {
    let from = null; const meshes = [];
    root.traverse((o) => { if (o.isMesh && o.material?.map?.isDataTexture && (!from || o.material === from)) { from = o.material; meshes.push(o); } });
    if (!from) return;
    const mat = from.clone(), { width, height, data } = from.map.image;
    mat.map = from.map.clone(); mat.map.source = new THREE.Source({ width, height, data: new Uint8Array(data) });
    flushed.set(root, F = { mat, from, base: data, meshes }); for (const m of meshes) m.material = mat;
  }
  F.level = step;
  const { width: w, height: h, data } = F.mat.map.image, { cols, rows, skin: [cx, cy] } = PACK.atlas, to = [255, 72, 62], k = step * 0.42;
  for (let y = Math.floor(cy * h / rows); y < (cy + 1) * h / rows; y++) for (let x = Math.floor(cx * w / cols); x < (cx + 1) * w / cols; x++) for (let i = (y * w + x) * 4, c = 0; c < 3; c++) data[i + c] = F.base[i + c] + ((c ? to[c] : Math.max(F.base[i], 235)) - F.base[i + c]) * k;
  F.mat.map.needsUpdate = true;
}
const TOWELS = ['swim-towel', 'swim-towel-blue', 'swim-towel-white'];
// The jump off the deck: a crouch, then up and in (k 0…1).
const arc = (k, from, to) => { const g = Math.max(0, (k - 0.2) / 0.8); return [from.x + (to.x - from.x) * g, k < 0.2 ? 0 : 1.15 * Math.sin(Math.min(1, g * 1.02) * Math.PI) + (g > 0.75 ? (g - 0.75) * 4 * -1.25 : 0), from.z + (to.z - from.z) * g]; };

export function createBath(game, { toast }) {
  const S = { heat: 0, ladles: 0, last: -9, suit: 0, mist: 0, whisk: 0, told: false, jumpSaid: 0, best: Number((() => { try { return localStorage.getItem(BEST_KEY); } catch { return 0; } })()) || 0 };
  let D = null; // in the water: { dip, phase: 'jump'|'in', t, from, slot, A }
  let hud = null, steam = null, leaf = null, t = 0;
  const heard = new Map(); // the others: id → { ladles, wet }

  // ---- sounds ----
  const ctx = () => (game.sfx?.on !== false && game.sfx?._ctx?.()) || null;
  function noise(secs, loud, from, to, type = 'bandpass') { // a hiss, a splash
    const c = ctx();
    if (!c) return;
    const n = Math.floor(c.sampleRate * secs), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), at = c.currentTime;
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    src.buffer = buf; f.type = type; f.Q.value = 0.7; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + secs);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, at + secs);
    src.connect(f).connect(g).connect(c.destination); src.start(at);
  }
  const slap = (k = 1) => { noise(0.16, 0.3 * k, 2600, 900); noise(0.34, 0.12 * k, 6500, 3200); }; // (a rustle and a smack)
  const hiss = () => noise(2.4, 0.22, 5200, 2200), splashSound = (k = 1) => { noise(0.9, 0.34 * k, 1500, 260, 'lowpass'); noise(0.5, 0.12 * k, 3800, 1200); };

  // ---- the screen ----
  function ui() {
    if (hud) return hud;
    const st = el('style'); st.textContent = STYLE; document.head.append(st);
    const root = el('div', 'ba-hud'), cold = el('div', 'ba-cold'), sweat = el('div', 'ba-sweat'), bar = el('div', 'ba-bar'), secs = el('div', 'ba-secs'), word = el('span'), fill = el('u'), track = el('i'), say = el('div', 'ba-say'), tip = el('div', 'ba-tip'), btns = el('div', 'ba-btns');
    const mk = (cls, icon, run) => { const b = el('button', cls), w = el('span'); b.type = 'button'; b.append(el('b', null, icon), w); b.onclick = run; btns.append(b); return [b, w]; };
    const [out, outW] = mk('out', '🪜', () => climbOut()), [ladle, ladleW] = mk('ladle', '💧', throwWater), [whisk, whiskW] = mk('whisk', '🌿', startWhisk), [air, airW] = mk('air', '🌬️', breathe);
    track.append(fill); bar.append(secs, word, track); root.append(cold, sweat, bar, say, tip, btns); document.body.append(root);
    return (hud = { root, cold, sweat, bar, secs, word, fill, say, tip, out, outW, ladle, ladleW, whisk, whiskW, air, airW });
  }
  const say = (text, color) => { const { say: e } = ui(); e.className = 'ba-say'; void e.offsetWidth; e.textContent = text; e.style.color = color; e.className = 'ba-say pop'; };
  function draw(room) {
    const seat = room?.villageRoom?.kind === 'sauna' && !!game.seated, water = D?.phase === 'in', on = water || room?.villageRoom?.kind === 'sauna' || S.heat > 1;
    if (!on || game.seated?.own && !D && !S.whisk) { if (hud) hud.root.hidden = true; return; }
    const h = ui();
    h.root.hidden = false; h.root.classList.toggle('water', water);
    const left = water ? D.dip.warm / D.dip.full : S.heat / 100;
    h.fill.style.width = `${(left * 100).toFixed(1)}%`; h.bar.classList.toggle('full', !water && S.heat >= 100);
    h.secs.hidden = !water; if (water) h.secs.textContent = D.dip.t.toFixed(1);
    h.word.hidden = water; h.word.textContent = '🔥 ' + L(BATH_TEXT.heat);
    h.cold.style.opacity = water ? (1 - left) * 0.9 : 0; h.sweat.style.opacity = seat ? Math.max(0, S.heat - 40) / 90 : 0;
    h.out.hidden = h.air.hidden = h.tip.hidden = !water; h.ladle.hidden = h.whisk.hidden = !seat;
    if (water) { const k = D.dip.lungs; h.air.style.setProperty('--air', (0.18 + k * 0.82).toFixed(3)); h.air.classList.toggle('now', k > 0.9); h.airW.textContent = L(BATH_TEXT.breathe); h.outW.textContent = L(BATH_TEXT.out); h.tip.textContent = L(BATH_TEXT.breatheHow); h.tip.hidden = D.dip.good > 1; }
    if (seat) { h.ladleW.textContent = L(BATH_TEXT.throw); h.ladle.disabled = t - S.last < LADLE; h.whiskW.textContent = L(BATH_TEXT.whisk); h.whisk.disabled = S.whisk > 0; }
  }

  // ---- a towel, from the sauna's door until you leave the shore ----
  const wearing = () => S.on && String(game.worn?.()?.model || '').startsWith('swim-');
  function change(id) {
    const m = game.look(), keep = {}; S.on = true;
    for (const k of ['hair', 'skin', 'shirt', 'pants', 'dye', 'hairStyle', 'eyeShape', 'lip', 'blush', 'eyes', 'tone', 'nose', 'jaw', 'emblem', 'nameColor', 'op']) keep[k] = m[k];
    game.setLook({ ...keep, model: id }); // (no hat, glasses or bag in the water, as at the pool)
    game.refresh?.();
  }
  const dress = () => { const was = wearing(); S.on = false; if (was) { game.setLook(game.look()); game.refresh?.(); } };

  // ---- in the sauna ----
  function cloud(V, k = 1) { S.mist = 1; for (let i = 0; i < 46 * k; i++) steam?.puff(V.stove.x + (Math.random() - 0.5) * 0.7, V.stove.y, V.stove.z + (Math.random() - 0.5) * 0.7, { size: 0.9, up: 1.1, spread: 0.9, life: 3.2 + Math.random() * 2.2, alpha: 0.55, grow: 2.6 }); }
  function throwWater() {
    const V = game.interior?.villageRoom;
    if (V?.kind !== 'sauna' || !game.seated || t - S.last < LADLE) return;
    S.last = t; S.ladles = (S.ladles + 1) % 1000; S.heat = wave(S.heat);
    hiss(); cloud(V); say('💨', '#fff');
  }
  // The birch whisk: on the bench, a few seconds of it; no other button meanwhile.
  function startWhisk() { if (S.whisk || !game.seated || game.interior?.villageRoom?.kind !== 'sauna') return; S.whisk = WHISK; game.seated.own = true; game.resend?.(); }
  function endWhisk(done) { if (!S.whisk) return; S.whisk = 0; if (game.seated?.sauna2) game.seated.own = false; if (done) { toast(L(BATH_TEXT.whisked), 3500); game.resend?.(); } }
  // Everybody hot: rosy skin that fades a good while after, steam off head and
  // shoulders, and every few seconds a whistle of it out of both ears.
  const rosy = new WeakMap(), kettle = new WeakMap(); // root → how flushed; when the ears blow next
  function glow(root, heat, dt, out) {
    const was = rosy.get(root) || 0, now = Math.max(was - dt / 80, Math.max(0, heat - 12) / 88);
    if (now > 0 || was > 0) { rosy.set(root, now); flush(root, now); }
    if (heat < 15 || !steam) return;
    const p = root.position, some = (n) => Math.random() < dt * n, k = Math.min(1, heat / 70);
    if (some((out ? 16 : 7) * k)) { const a = Math.random() * Math.PI * 2; steam.puff(p.x + Math.cos(a) * 0.2, p.y + 0.55 + Math.random() * 0.75, p.z + Math.sin(a) * 0.2, { size: out ? 0.42 : 0.3, up: out ? 0.95 : 0.6, spread: 0.12, life: out ? 2.4 : 1.6, alpha: out ? 0.42 : 0.3, grow: out ? 2.4 : 1.6 }); }
    if (!out || heat < 35) return;
    const next = kettle.get(root) ?? t + 0.8;
    if (t < next) { kettle.set(root, next); return; }
    const on = t - next < 0.45, c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y);
    if (on) { if (!kettleOn.has(root)) { kettleOn.add(root); const me = game.me.root.position; if (Math.hypot(p.x - me.x, p.z - me.z) < 9) noise(0.45, 0.09, 3200, 5200); } for (const q of [-1, 1]) steam.puff(p.x + c * q * 0.27, p.y + 1.02, p.z - s * q * 0.27, { size: 0.16, up: 0.25, spread: 0.1, life: 0.8, alpha: 0.75, grow: 2.6, dx: c * q * 1.9, dz: -s * q * 1.9 }); }
    else { kettleOn.delete(root); kettle.set(root, t + 2.4 + Math.random() * 1.6); }
  }
  const kettleOn = new WeakSet();
  const beats = new WeakMap(); // whose root: the beat last heard
  function whisking(root, on, mine) {
    let w = root.getObjectByName('vihta');
    if (on && !w) { const hand = root.getObjectByName('handslotr') || root.getObjectByName('handr'); if (!hand) return; w = whiskMesh(); hand.add(w); }
    if (w) w.visible = !!on;
    if (!on) { beats.delete(root); return; }
    const { n, spot } = whiskBeat(performance.now() / 1000), was = beats.get(root);
    if (was === n) return;
    beats.set(root, n);
    if (was == null) return;
    const p = root.position, y = p.y + [0.95, 1.0, 0.6][spot];
    slap(mine ? 1 : 0.5); for (let i = 0; i < 3; i++) leaf?.toss(p.x, y, p.z + 0.15);
    steam?.puff(p.x, y, p.z + 0.1, { size: 0.5, up: 0.5, spread: 0.4, life: 1.4, alpha: 0.4, grow: 1.6 });
    if (mine) S.heat = Math.min(100, S.heat + 1.2);
  }
  function tickRoom(dt, room) {
    const V = room.villageRoom, seat = game.seated;
    if (!wearing()) change(TOWELS[S.suit]);
    if (!S.told) { S.told = true; toast(L(BATH_TEXT.how), 8000); }
    const was = S.heat;
    S.heat = heatUp(S.heat, dt * (seat ? 1 : 0.35), seat?.sauna2 === 'upper');
    if (was < 100 && S.heat >= 100) { toast(L(BATH_TEXT.hot), 6000); game.sfx?.pop?.(); }
    if (S.whisk) { S.whisk = Math.max(0.001, S.whisk - dt); if (S.whisk <= 0.001) endWhisk(true); else if (!seat) S.whisk = 0; }
    // Steam curling up off the stones all the time, and hanging in the room: thicker after each ladle.
    S.mist = Math.max(0, S.mist - dt / 25);
    const { w, d } = room.room, some = (n) => Math.random() < dt * n;
    if (some(11)) steam.puff(V.stove.x + (Math.random() - 0.5) * 0.6, V.stove.y, V.stove.z + (Math.random() - 0.5) * 0.6, { size: 0.5, up: 0.75, spread: 0.18, life: 3, alpha: 0.34, grow: 2.2 });
    if (some(9 + S.mist * 16)) steam.puff((Math.random() - 0.5) * (w - 1), 0.3 + Math.random() * 1.7, (Math.random() - 0.5) * (d - 1), { size: 1.1, up: 0.16, spread: 0.22, life: 5, alpha: 0.13 + S.mist * 0.12, grow: 1.1 });
    glow(game.me.root, S.heat, dt, false); whisking(game.me.root, S.whisk > 0, true);
    for (const o of game.peopleHere?.() || []) {
      whisking(o.root, o.st?.ac === 'vihta', false);
      const h = parse(o.st?.sa); if (!h) continue;
      glow(o.root, h.heat, dt, false);
      const q = heard.get(o.id);
      if (q && q.ladles !== h.ladles) { hiss(); cloud(V); if (seat) S.heat = wave(S.heat); toast(fmt(L(BATH_TEXT.friend), { name: o.name || 'Guest' }), 3000); }
      heard.set(o.id, h);
    }
  }

  // ---- the ice hole ----
  function splash(A, x, z, k = 1) {
    splashSound(k); A.ripple(x, z); setTimeout(() => A.ripple(x, z), 260);
    for (let i = 0; i < 26 * k; i++) steam?.puff(x + (Math.random() - 0.5) * 0.5, 0.1, z + (Math.random() - 0.5) * 0.5, { size: 0.13 + Math.random() * 0.16, up: 3.4, spread: 1.4, life: 0.9, alpha: 0.95, grow: 0.2, fall: 7 });
  }
  function jump(A) {
    if (D || game.seated) return;
    const taken = (game.peopleHere?.() || []).filter((o) => parse(o.st?.sa)?.wet), p = game.me.root.position;
    const gap = (q) => Math.min(9, ...taken.map((o) => Math.hypot(o.x - q.x, o.z - q.z))), slot = A.slots.map((q) => ({ q, k: Math.min(gap(q), 0.7) * 10 - Math.abs(q.x - p.x) })).sort((a, b) => b.k - a.k)[0].q;
    if (!wearing()) change(TOWELS[S.suit]);
    D = { phase: 'jump', t: 0, from: { x: Math.max(A.deck.x - A.deck.w / 2 + 0.4, Math.min(A.deck.x + A.deck.w / 2 - 0.4, slot.x)), z: A.deck.z }, slot, A, dip: new Dip(S.heat) };
    document.body.classList.add('ba-in');
    game.sitDown({ x: D.from.x, z: D.from.z, y: 0, ry: 0, stand: [A.out.x, A.out.z], own: true });
    if (game.camera) { game.camera.yaw = 0.5; game.camera.pitch = 0.3; }
    if (S.heat < 25 && performance.now() > S.jumpSaid) { S.jumpSaid = performance.now() + 60e3; toast(L(BATH_TEXT.coldFirst), 5000); }
  }
  function breathe() {
    const r = D?.phase === 'in' ? D.dip.breathe() : null;
    if (r) say(L(BATH_TEXT[r === 'good' ? 'calm' : 'gasp']), r === 'good' ? '#7dffc0' : '#ffd0d0');
    if (r === 'good') noise(1.1, 0.07, 900, 400); else if (r) noise(0.25, 0.1, 1800, 2600);
  }
  function climbOut(quiet = false) {
    if (!D) return;
    const { dip, phase, A } = D;
    D = null; document.body.classList.remove('ba-in');
    if (game.seated?.own) game.standUp();
    game.me.root.position.y = 0;
    if (hud) hud.root.hidden = true;
    if (quiet || phase !== 'in') return;
    splashSound(0.35); A.ripple(A.ladder.x, A.ladder.z + 0.5);
    const s = Math.floor(dip.t * 10) / 10, fresh = s > S.best, was = S.best;
    if (fresh) { S.best = s; try { localStorage.setItem(BEST_KEY, String(s)); } catch { /* storage blocked */ } }
    toast(fmt(L(BATH_TEXT[s >= 30 ? 'great' : s >= 10 ? 'good' : 'brr']), { s }) + (fresh && was ? L(BATH_TEXT.best) : was && !fresh ? fmt(L(BATH_TEXT.bestWas), { s: was }) : ''), 6500);
    S.heat = Math.min(45, dip.heat * 0.6); // (out you come, steaming)
    if (dip.proper) xpPlay('avanto');
    game.me.play?.('cheer');
    game.refresh?.();
  }
  function tickDip(dt) {
    const r = game.me.root, q = D.slot;
    if (!game.seated?.own) { climbOut(true); return; } // (taken away some other way)
    D.t += dt;
    if (D.phase === 'jump') {
      const k = Math.min(1, D.t / JUMP);
      r.position.set(...arc(k, D.from, q));
      r.rotation.y = 0;
      if (k >= 1) { D.phase = 'in'; D.t = 0; splash(D.A, q.x, q.z); S.heat = 0; }
      return;
    }
    D.dip.tick(dt);
    const up = Math.min(1, D.t / 0.7); // under for a moment, then up
    r.position.set(q.x, FLOAT_Y - 0.75 * (1 - up) * (1 - up) + Math.sin(D.t * 1.9) * 0.035, q.z);
    r.rotation.y = Math.min(1, D.t) * 0.45; // (turned to the camera's side a little)
    if (Math.random() < dt * 0.9) D.A.ripple(q.x, q.z);
    if (Math.random() < dt * (2 + D.dip.heat / 18)) steam.puff(q.x + (Math.random() - 0.5) * 0.4, 0.75, q.z, { size: 0.35, up: 0.7, life: 1.5, alpha: 0.3, grow: 1.5 });
    const keys = game.input?.keys, tap = !!(keys?.has('Space') || keys?.has('KeyE'));
    if (tap && !D.held) breathe();
    if (!D) return;
    D.held = tap;
    if (D.dip.over) climbOut();
  }
  // Outside: your own steam and the others', their jumps, the chimney's smoke.
  function tickShore(dt, room, p) {
    const A = room.arctic.avanto;
    if (Math.hypot(p.x - A.water.x, p.z - A.water.z) < 60 && Math.random() < dt * 2.6) steam.puff(...A.smoke, { size: 1.0, up: 1.1, spread: 0.25, life: 4.2, alpha: 0.3, grow: 2.4 });
    if (Math.random() < dt * 1.5) steam.puff(A.water.x + (Math.random() - 0.5) * 2.6, 0.1, A.water.z + (Math.random() - 0.5) * 1.6, { size: 0.5, up: 0.25, life: 2.4, alpha: 0.14, grow: 1.4 }); // (the water is warmer than the air)
    if (D) tickDip(dt);
    else {
      S.heat = heatDown(S.heat, dt);
      glow(game.me.root, S.heat, dt, true);
      if (wearing() && !onShore(room, p)) dress();
    }
    for (const o of game.peopleHere?.() || []) {
      const h = parse(o.st?.sa), q = heard.get(o.id);
      glow(o.root, h && !h.wet ? h.heat : 0, dt, true);
      if (!h) { heard.delete(o.id); continue; }
      // A friend's jump lasts less than a second, and only a few words of it come: it is played whole from the first.
      if (o.st.ac === 'dive' && !q?.jump && !h.wet) h.jump = { t: 0, from: { x: Math.max(A.deck.x - A.deck.w / 2 + 0.4, Math.min(A.deck.x + A.deck.w / 2 - 0.4, o.st.x)), z: A.deck.z }, to: A.slots.reduce((a, b) => (Math.abs(b.x - o.st.x) < Math.abs(a.x - o.st.x) ? b : a)) };
      else if (q?.jump) h.jump = q.jump;
      const J = h.jump;
      if (J && J.t < JUMP) { J.t += dt; o.root.position.set(...arc(Math.min(1, J.t / JUMP), J.from, J.to)); if (J.t >= JUMP) splash(A, J.to.x, J.to.z, Math.hypot(J.to.x - p.x, J.to.z - p.z) < 14 ? 1 : 0.3); }
      else if (J && !h.wet && o.st.ac !== 'dive') h.jump = null;
      if (h.wet && !q?.wet && !J) { const far = Math.hypot(o.st.x - p.x, o.st.z - p.z); splash(A, o.st.x, o.st.z, far < 14 ? 1 : 0.3); }
      if (h.wet && Math.random() < dt) A.ripple(o.x, o.z);
      if (h.wet && Math.random() < dt * 3) steam.puff(o.x + (Math.random() - 0.5) * 0.4, 0.9 + Math.random() * 0.6, o.z, { size: 0.35, up: 0.8, life: 1.3, alpha: 0.4, grow: 1.6 });
      heard.set(o.id, h);
    }
  }
  const onShore = (room, p) => { const A = room.arctic.avanto; return Math.hypot(p.x - A.water.x, p.z - A.water.z) < 13 || Math.hypot(p.x - A.door.x, p.z - A.door.z) < 9; };
  function enter(room) { if (steam?.scene === room.scene) return; endWhisk(); steam?.drop(); leaf?.drop(); steam = puffs(room.scene); leaf = room.villageRoom ? leaves(room.scene) : null; heard.clear(); if (room.arctic) for (const q of [game.me.root, ...(game.peopleHere?.() || []).map((o) => o.root)]) whisking(q, false); }
  function leave() { climbOut(true); endWhisk(); whisking(game.me.root, false); steam?.drop(); leaf?.drop(); steam = leaf = null; heard.clear(); S.heat = 0; rosy.delete(game.me.root); flush(game.me.root, 0); if (hud) hud.root.hidden = true; dress(); }

  return {
    get wet() { return !!D; },
    get out() { return !!D || S.heat > 5 || wearing(); }, // (the giant elk leaves bathers alone)
    get pose() { return D ? (D.phase === 'jump' ? 'dive' : 'dip') : S.whisk ? 'vihta' : null; },
    state(st) { const V = game.interior?.villageRoom; if (D || V?.kind === 'sauna' || S.heat > 5) st.sa = `${Math.round((D ? D.dip.heat : S.heat) / 10) * 10},${S.ladles},${D?.phase === 'in' ? 1 : 0}`; },
    exit() { if (!D) return false; climbOut(true); return true; },
    leave,
    // The buttons, outside and in the sauna.
    acts(p) {
      const A = game.interior?.arctic?.avanto, V = game.interior?.villageRoom, out = [];
      if (V?.kind === 'sauna' && Math.hypot(p.x - V.hooks.x, p.z - V.hooks.z) < 1.5) out.push({ key: 'arctic-suit', label: '🧖 ' + L(BATH_TEXT.suit), run: () => { S.suit = (S.suit + 1) % TOWELS.length; change(TOWELS[S.suit]); } });
      if (A && !D && !game.seated && Math.abs(p.x - A.deck.x) < A.deck.w / 2 + 0.3 && p.z > A.deck.z0 - 0.3 && p.z < A.deck.z1 + 0.3) out.push({ key: 'arctic-avanto', label: '🧊 ' + L(BATH_TEXT.jump), run: () => jump(A) });
      return out;
    },
    tick(dt, p, room, height) {
      t += dt;
      const V = room?.villageRoom, sauna = V?.kind === 'sauna';
      if (!room?.arctic && !sauna) { if (steam || hud || wearing()) leave(); return; }
      enter(room);
      if (sauna) tickRoom(dt, room); else tickShore(dt, room, p);
      steam.tick(dt, height); leaf?.tick(dt);
      draw(room);
    },
    _S: S, get _D() { return D; }, _jump: () => jump(game.interior.arctic.avanto), _throw: throwWater, _whisk: startWhisk, _breathe: breathe,
  };
}
