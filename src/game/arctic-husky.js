// The husky sled race in Rovaniemi (Yozi 12-24: "드리프트라던가 스킬도 써서 크게
// 도는 건 어떤데"): get on at the Husky Park, start on the next shared 20 seconds
// with whoever else got on, and drive four huskies once round the woods. Steer
// freely; hold Drift in a bend and let go for a kick; nine bones fill the Howl.
// Everyone sees every team: a driver's own screen says how it runs (st.hk) and
// each screen carries it on along the trail between two words. The rules are
// core/husky-trail.js, the place core/husky-park.js. The server times the race
// itself (supabase/222_husky_race.sql); without it only this device's best shows.
import * as THREE from 'three';
import { Sled, LAP, HALF, BONES, LEVELS, HOWL, THINGS, trailAt, onTrail, nextGo, laneOf } from '../core/husky-trail.js';
import { sledGeometry, PAIRS, ASIDE, STAND_Y, COATS } from '../core/husky-figure.js';
import { STUDIO_MOVES } from '../core/studio-moves.js';
import { L, fmt } from '../ui/pocha-ui.js';
import { buzz } from '../core/haptics.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const HUSKY_TEXT = {
  ride: N('Husky sled race · next start in {s}s', '허스키 썰매 경주 · {s}초 뒤 출발', 'ハスキーそりレース · {s}秒後にスタート', '哈士奇雪橇赛 · {s}秒后出发'),
  board: N('Best times', '기록판', '記録ボード', '成绩榜'),
  pet: N('Pet the husky', '허스키 쓰다듬기', 'ハスキーをなでる', '摸摸哈士奇'),
  petted: N('{name} wags all over!', '{name}: 꼬리가 떨어질 것 같아요!', '{name}がしっぽをブンブン！', '{name}高兴得直摇尾巴！'),
  how: N('◀ ▶ steer · hold DRIFT in a bend, let go for a kick · {n} bones = HOWL', '◀ ▶ 방향 · 코너에서 드리프트를 꾹, 놓으면 부스터 · 뼈다귀 {n}개면 하울링', '◀ ▶ ハンドル · カーブでドリフト長押し、離すと加速 · 骨{n}本で遠吠え', '◀ ▶ 转向 · 弯道按住漂移，松开加速 · {n}根骨头可嚎叫'),
  with: N('{n} sleds start together', '썰매 {n}대가 같이 출발해요', '{n}台が一緒にスタート', '{n}架雪橇一起出发'),
  alone: N('Friends can still get on!', '친구도 지금 타면 같이 출발해요!', '今なら友だちも一緒に！', '朋友现在上来也能一起出发！'),
  go: N('GO!', '출발!', 'スタート！', '出发！'),
  drift: N('DRIFT', '드리프트', 'ドリフト', '漂移'), howl: N('HOWL', '하울링', '遠吠え', '嚎叫'),
  kick: N('KICK!', '부스터!', 'ブースト！', '加速！'), super: N('SUPER KICK!', '슈퍼 부스터!', 'スーパーブースト！', '超级加速！'), ultra: N('ULTRA KICK!', '울트라 부스터!', 'ウルトラブースト！', '极限加速！'),
  howled: N('AWOOOO!', '아우우우~!', 'アオーーン！', '嗷呜——！'), smash: N('SMASH!', '박살!', 'ドーン！', '撞碎！'), ouch: N('Oof!', '아이쿠!', 'いたっ！', '哎哟！'),
  finish: N('Finish!', '도착!', 'ゴール！', '到达终点！'), time: N('Your time', '내 기록', 'タイム', '我的成绩'), best: N('Best {t}', '최고 기록 {t}', 'ベスト {t}', '最佳 {t}'), fresh: N('New best!', '최고 기록 경신!', '自己ベスト更新！', '刷新纪录！'),
  place: N('No. {n} of {all}', '{all}명 중 {n}등', '{all}人中{n}位', '{all}人中第{n}名'), rank: N('No. {n} in Rovaniemi', '로바니에미 전체 {n}등', 'ロヴァニエミ全体{n}位', '罗瓦涅米总榜第{n}名'),
  again: N('Run again', '한 번 더', 'もう一回', '再来一次'), off: N('Get off', '내리기', '降りる', '下来'), empty: N('No times yet. Be the first!', '아직 기록이 없어요. 첫 기록을 세워 봐요!', 'まだ記録なし。一番乗り！', '还没有成绩，来当第一个！'),
  offline: N('The board opens when you are signed in.', '로그인하면 기록판에 올라가요.', 'ログインすると記録に載ります。', '登录后可上榜。'), mine: N('Me', '나', '自分', '我'),
};
const NAMES = ['Lumi', 'Taika', 'Halla', 'Routa', 'Pyry', 'Usva']; // (Finnish: snow, magic, frost, ground frost, blizzard, mist)
export const MUSHER_LINES = [
  N('My huskies can\'t wait. Hear them? They only know one word: run!', '우리 허스키들이 못 참겠대요. 들려요? 아는 말이 "달려!" 하나뿐이에요.', 'うちのハスキーは待ちきれないよ。知ってる言葉は「走れ！」だけ。', '我的哈士奇等不及啦！它们只懂一个词：跑！'),
  N('In a bend, hold the drift till the snow turns purple. Then let go!', '코너에서는 눈보라가 보라색이 될 때까지 드리프트를 꾹 눌러요. 그리고 놓기!', 'カーブでは雪けむりが紫になるまでドリフト。それから離す！', '过弯时按住漂移，等雪雾变紫再松开！'),
  N('Orange flags are snow humps. Howl, and you go straight through them.', '주황 깃발은 눈더미예요. 하울링 중에는 그냥 뚫고 지나가요.', 'オレンジの旗は雪のこぶ。遠吠え中なら突き抜けるよ。', '橙色旗子是雪堆。嚎叫时可以直接冲过去。'),
  N('The bed in the sled? For a tired dog. They look after each other.', '썰매 안의 자리요? 지친 개를 태우는 곳이에요. 서로 돌봐 주거든요.', 'そりの寝床は疲れた犬のため。みんなで支え合うんだ。', '雪橇里的垫子是给累了的狗坐的，它们互相照顾。'),
];
const COLORS = ['#d42a34', '#2f6fd6', '#1f8a4a', '#e2952c'], SPARK = ['#ffffff', '#45b4ff', '#ff9a2e', '#c45cff'];
const BEST_KEY = 'mk.huskybest';
export const clock = (ms) => `${Math.floor(ms / 60000)}:${(ms % 60000 / 1000).toFixed(2).padStart(5, '0')}`;

// The driver: hands on the hoop, knees bent, leaning with the sled (lean: my own only).
STUDIO_MOVES.mush = (t) => ({ spine: [0.2 + Math.sin(t * 9) * 0.02, 0, 0], head: [-0.12, 0, 0], armL: [-1.15, 0, 0.1], armR: [-1.15, 0, -0.1], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0], legL: [-0.3, 0, 0], legR: [-0.3, 0, 0], kneeL: [0.5, 0, 0], kneeR: [0.5, 0, 0] });

const STYLE = `
.hk-hud { position: fixed; inset: 0; z-index: 58; pointer-events: none; color: #fff; font-weight: 900; text-shadow: 0 2px 0 #10264a, 0 0 8px rgba(8,20,50,.7); user-select: none; -webkit-user-select: none; }
.hk-hud[hidden] { display: none; }
.hk-hud.wait .hk-time, .hk-hud.wait .hk-way, .hk-hud.wait .hk-place { visibility: hidden; }
.hk-top { position: absolute; left: 50%; top: 66px; transform: translateX(-50%); text-align: center; white-space: nowrap; }
.hk-time { font-size: clamp(26px, 6vw, 40px); font-variant-numeric: tabular-nums; }
.hk-place { font-size: 17px; }
.hk-way { width: min(60vw, 340px); height: 10px; margin: 6px auto 0; border-radius: 9px; background: rgba(10,28,66,.6); border: 2px solid #fff; position: relative; }
.hk-way i { position: absolute; top: -5px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; border: 2px solid #fff; box-sizing: content-box; }
.hk-big { position: absolute; left: 50%; top: 36%; transform: translate(-50%, -50%); font-size: clamp(44px, 13vw, 100px); text-align: center; white-space: nowrap; }
.hk-big small { display: block; font-size: 17px; white-space: normal; width: min(88vw, 560px); line-height: 1.45; }
.hk-big.pop { animation: hkpop .9s ease-out forwards; font-size: clamp(34px, 9vw, 64px); }
@keyframes hkpop { 0% { transform: translate(-50%,-50%) scale(.4); opacity: 0 } 20% { transform: translate(-50%,-50%) scale(1.15); opacity: 1 } 70% { opacity: 1 } 100% { transform: translate(-50%,-90%) scale(1); opacity: 0 } }
.hk-btns { position: absolute; right: max(16px, env(safe-area-inset-right)); bottom: 26px; display: flex; gap: 12px; align-items: flex-end; }
.hk-btns button { pointer-events: auto; touch-action: none; border: 4px solid #fff; border-radius: 50%; color: #fff; font: inherit; font-size: 15px; line-height: 1.15; width: 104px; height: 104px; background: #1f6fe0; box-shadow: 0 6px 0 #123f86; -webkit-tap-highlight-color: transparent; }
.hk-btns button.howl { width: 86px; height: 86px; background: conic-gradient(#ff7a1f var(--k, 0%), #56617a 0); box-shadow: 0 6px 0 #343c4e; }
.hk-btns button.howl.full { animation: hkfull .5s infinite alternate; box-shadow: 0 6px 0 #a8430a, 0 0 22px #ffb02e; }
@keyframes hkfull { to { transform: scale(1.09) } }
.hk-btns button.down { transform: translateY(5px); box-shadow: none; }
.hk-btns b { display: block; font-size: 30px; line-height: 1; }
.hk-btns small { display: block; font-size: 11px; opacity: .85; }
body.hk-on :is(.tools, .ride-btn, #keys-panel, .emote-wheel, #action-btn, .site-foot) { display: none !important; }
.hk-lines { position: absolute; inset: 0; opacity: 0; transition: opacity .25s; background: repeating-conic-gradient(from 0deg at 50% 46%, rgba(255,255,255,.5) 0 .7deg, transparent .7deg 9deg); -webkit-mask: radial-gradient(circle at 50% 46%, transparent 38%, #000 80%); mask: radial-gradient(circle at 50% 46%, transparent 38%, #000 80%); }
.hk-table { width: 100%; border-collapse: collapse; margin: 8px 0; font-weight: 800; }
.hk-table td { padding: 4px 8px; text-align: left; } .hk-table td:last-child { text-align: right; font-variant-numeric: tabular-nums; } .hk-table tr.me { background: #ffe9b0; }
`;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// tools: { toast, panel, closePanel, row, btn } of game/arctic.js.
export function createHusky(game, { toast, panel, closePanel, row, btn }) {
  let R = null; // my race: { sled, go, lane, phase: 'wait'|'run'|'over', run (the server's id), told }
  let hud = null, view = null; // view: { scene, park, sleds, snow }
  const heard = new Map(); // the others' teams: id → { word, at, s, off, x, z, ry, v, slide, phase }
  const now = () => S.now();
  const S = { now: () => Date.now(), best: Number((() => { try { return localStorage.getItem(BEST_KEY); } catch { return 0; } })()) || 0 };

  // ---- sounds: the runners on the snow, a howl, small blips ----
  let hiss = null;
  const ctx = () => (game.sfx?.on !== false && game.sfx?._ctx?.()) || null;
  function runners(v, slide) {
    const c = ctx();
    if (!v || !c) { if (hiss) { hiss.g.gain.value = 0; } return; }
    if (!hiss) {
      const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; src.loop = true; f.type = 'bandpass'; f.Q.value = 0.6; g.gain.value = 0;
      src.connect(f).connect(g).connect(c.destination); src.start(); hiss = { f, g };
    }
    hiss.f.frequency.value = 500 + v * 70 + (slide ? 900 : 0); hiss.g.gain.value = Math.min(0.09, v * 0.0035 + (slide ? 0.035 : 0));
  }
  function howlSound(loud = 1, pitch = 1) {
    const c = ctx();
    if (!c || loud < 0.04) return;
    for (const [d, k] of [[0, 1], [0.16, 1.26], [0.3, 0.84]]) {
      const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), t = c.currentTime + d, hz = 360 * k * pitch;
      o.type = 'triangle'; o2.type = 'sine'; f.type = 'lowpass'; f.frequency.value = 1500;
      for (const [q, m] of [[o, 1], [o2, 2]]) { q.frequency.setValueAtTime(hz * m, t); q.frequency.exponentialRampToValueAtTime(hz * 1.75 * m, t + 0.35); q.frequency.setValueAtTime(hz * 1.75 * m, t + 0.85); q.frequency.exponentialRampToValueAtTime(hz * 1.15 * m, t + 1.5); q.connect(f); q.start(t); q.stop(t + 1.6); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * loud, t + 0.15); g.gain.setValueAtTime(0.09 * loud, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);
      f.connect(g).connect(c.destination);
    }
  }
  function blip(hz, to = hz, secs = 0.14, loud = 0.12, type = 'square') {
    const c = ctx();
    if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(to, t + secs);
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs); o.connect(g).connect(c.destination); o.start(t); o.stop(t + secs + 0.02);
  }

  // ---- the screen: time, place, the way, two buttons ----
  const held = { drift: false, howl: false };
  function ui() {
    if (hud) return hud;
    const st = document.createElement('style'); st.textContent = STYLE; document.head.append(st);
    const root = el('div', 'hk-hud'), top = el('div', 'hk-top'), time = el('div', 'hk-time'), place = el('div', 'hk-place'), way = el('div', 'hk-way'), big = el('div', 'hk-big'), pop = el('div', 'hk-big'), lines = el('div', 'hk-lines'), btns = el('div', 'hk-btns');
    const mk = (cls, icon, word, key, name) => {
      const b = el('button', cls), w = el('span'); b.type = 'button'; b.append(el('b', null, icon), w, el('small', null, key));
      const on = (e) => { e.preventDefault(); held[name] = true; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch { /* gone already */ } }, off = () => { held[name] = false; b.classList.remove('down'); };
      b.addEventListener('pointerdown', on); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      return [b, w];
    };
    const coarse = matchMedia('(pointer: coarse)').matches, [howl, howlW] = mk('howl', '🐺', HUSKY_TEXT.howl, coarse ? '' : 'E', 'howl'), [drift, driftW] = mk('drift', '🌀', HUSKY_TEXT.drift, coarse ? '' : 'SPACE', 'drift');
    top.append(time, place, way); btns.append(howl, drift); root.append(lines, top, big, pop, btns); document.body.append(root);
    hud = { root, time, place, way, big, pop, lines, howl, howlW, drift, driftW, dots: new Map() };
    return hud;
  }
  const shout = (text, color = '#fff') => { const { pop } = ui(); pop.className = 'hk-big'; void pop.offsetWidth; pop.textContent = text; pop.style.color = color; pop.className = 'hk-big pop'; };
  const keys = () => game.input?.keys;
  const keyDrift = () => !!(keys()?.has('Space') || keys()?.has('ShiftLeft') || keys()?.has('ShiftRight'));
  const keyHowl = () => !!(keys()?.has('KeyE') || keys()?.has('KeyF'));

  // ---- the others: { go, v, slide, level, howl, done } from st.hk, a short row of numbers ----
  const parse = (w) => { const a = typeof w === 'string' && w.length < 60 ? w.split(',').map(Number) : null; return a?.length === 7 && a.every(Number.isFinite) ? { go: a[0] * 1000, v: Math.min(20, Math.max(0, a[1])), slide: Math.sign(a[2]), level: Math.min(3, Math.max(0, a[3])), howl: !!a[4], done: a[5], s: Math.min(LAP + 40, Math.max(-20, a[6])) } : null; };
  const word = () => { const Q = R.sled; return [R.go / 1000, Q.v.toFixed(1), Q.drift?.side || 0, Q.level, Q.howl ? 1 : 0, Q.done ? Math.round(Q.done * 1000) : 0, Q.s.toFixed(1)].join(','); };
  function listen(dt, room) {
    const t = performance.now(), seen = new Set();
    for (const o of game.peopleHere?.() || []) {
      const st = o.st || {}, h = parse(st.hk);
      if (!h || !Number.isFinite(st.x) || !Number.isFinite(st.z)) continue;
      seen.add(o.id);
      let q = heard.get(o.id);
      const key = st.hk + st.x + st.z;
      if (!q) { heard.set(o.id, q = { x: st.x, z: st.z, ry: st.ry, phase: 0, slip: 0, gait: 0, v: 0 }); }
      if (q.key !== key) { const at = onTrail(st.x, st.z, h.s); Object.assign(q, { key, at: t, s0: at.s, off0: at.off, tilt: wrap((st.ry || 0) - at.ry) }); if (h.howl && !q.h?.howl) howlSound(1 - Math.hypot(st.x - game.me.root.position.x, st.z - game.me.root.position.z) / 45, 0.92); }
      q.h = h; q.name = o.name; q.root = o.root; q.id = o.id;
      // Where it must be by now: on along the trail at its speed (no more than two seconds unheard of).
      const go = Math.min(2, (t - q.at) / 1000 + 0.12), p = trailAt(q.s0 + h.v * go, q.off0), k = Math.min(1, dt * 7), far = Math.hypot(p.x - q.x, p.z - q.z) > 12;
      q.x += (p.x - q.x) * (far ? 1 : k); q.z += (p.z - q.z) * (far ? 1 : k); q.ry += wrap(p.ry + q.tilt * Math.max(0, 1 - go) - q.ry) * (far ? 1 : k);
      q.v += (h.v - q.v) * Math.min(1, dt * 4); q.s = q.s0 + h.v * go;
      o.root.position.set(q.x, STAND_Y, q.z); o.root.rotation.y = q.ry;
      team(q, dt, q.id, h.slide, h.level, h.howl);
    }
    for (const id of heard.keys()) if (!seen.has(id)) heard.delete(id);
    return room;
  }

  // ---- drawing a team: its sled, four dogs, the snow it throws up ----
  function enter(room) {
    if (view?.scene === room.scene) return;
    leave();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), geos = COLORS.map((c) => sledGeometry(c));
    const snow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 }), 150);
    snow.frustumCulled = false; const off = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 150; i++) { snow.setMatrixAt(i, off); snow.setColorAt(i, new THREE.Color('#fff')); }
    room.scene.add(snow);
    view = { scene: room.scene, park: room.arctic.husky, mat, geos, snow, bits: Array.from({ length: 150 }, () => ({ life: 0 })), next: 0, sleds: [], used: 0, t: 0, asked: 0 };
  }
  function leave() {
    if (!view) return;
    for (const m of view.sleds) m.removeFromParent();
    for (const g of view.geos) g.dispose();
    view.mat.dispose(); view.snow.geometry.dispose(); view.snow.material.dispose(); view.snow.removeFromParent();
    view = null; heard.clear(); runners(0); if (hud) hud.root.hidden = true;
  }
  const hash = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const tint = new THREE.Color();
  function puff(x, y, z, vx, vy, vz, size, color) {
    const i = view.next = (view.next + 1) % view.bits.length;
    view.bits[i] = { x, y, z, vx, vy, vz, size, life: 0.55 }; view.snow.setColorAt(i, tint.set(color)); view.snow.instanceColor.needsUpdate = true;
  }
  function team(q, dt, id, slide, level, howl) {
    const h = hash(id), n = view.used++;
    if (!view.sleds[n]) { view.sleds[n] = new THREE.Mesh(view.geos[0], view.mat); view.scene.add(view.sleds[n]); }
    const m = view.sleds[n], fast = Math.min(1, q.v / 9);
    q.slip += ((slide || 0) * 0.34 - q.slip) * Math.min(1, dt * 7); // its tail swings out in a drift
    const turn = wrap(q.ry - (q.was ?? q.ry)) / Math.max(dt, 0.001); q.was = q.ry; q.bend = (q.bend || 0) + (Math.max(-2, Math.min(2, turn)) - (q.bend || 0)) * Math.min(1, dt * 6);
    m.visible = true; m.geometry = view.geos[h % 4]; m.position.set(q.x, Math.abs(Math.sin(q.phase)) * 0.015 * fast, q.z); m.rotation.set(0, q.ry + q.slip * 0.5, (slide || 0) * 0.07 + q.bend * 0.03);
    q.phase += dt * (3 + q.v * 1.05) * (q.v > 0.3 ? 1 : 0); q.gait += (Math.min(1, q.v / 7) - q.gait) * Math.min(1, dt * 6);
    const ry = q.ry + q.slip * 0.5;
    PAIRS.forEach((d, i) => { for (const s of [-1, 1]) {
      const a = ry + q.bend * 0.045 * (i + 1), x = q.x + Math.sin(a) * d + Math.cos(a) * s * ASIDE, z = q.z + Math.cos(a) * d - Math.sin(a) * s * ASIDE;
      const wait = q.v < 0.3;
      view.park.pack.put({ coat: (h >>> (i * 2 + (s > 0))) % COATS.length, x, z, ry: a + q.bend * 0.06 * (i + 1), phase: q.phase + i * 1.9 + (s > 0 ? 0.8 : 0), gait: q.gait, y: wait ? Math.max(0, Math.sin(view.t * 9 + i * 2 + s)) * 0.07 : 0, lean: -q.bend * 0.05, nod: howl ? -0.28 : 0 });
    } });
    if (q.v > 4 && Math.random() < (slide ? 1.6 : 0.5) * dt * 60) for (const s of slide ? [-1, 1] : [Math.random() < 0.5 ? -1 : 1]) {
      const bx = q.x + Math.cos(ry) * s * 0.3 - Math.sin(ry) * 0.5, bz = q.z - Math.sin(ry) * s * 0.3 - Math.cos(ry) * 0.5, side = -(slide || 0) * 3.5;
      puff(bx, 0.12, bz, Math.cos(ry) * side + (Math.random() - 0.5) * 1.5, 1.4 + Math.random() * (slide ? 2.2 : 0.8), -Math.sin(ry) * side + (Math.random() - 0.5) * 1.5, slide ? 1.1 : 0.6, SPARK[slide ? level : 0]);
    }
    if (howl && Math.random() < dt * 40) puff(q.x + (Math.random() - 0.5) * 1.6, 0.3 + Math.random(), q.z + (Math.random() - 0.5) * 1.6, 0, 0.6, 0, 1, '#ffd23f');
  }
  const o3 = new THREE.Object3D();
  function drawBits(dt) {
    view.bits.forEach((b, i) => {
      if (b.life <= -1) return;
      b.life -= dt;
      if (b.life <= 0) { b.life = -1; o3.scale.setScalar(0); } else { b.x += b.vx * dt; b.y = Math.max(0.05, b.y + b.vy * dt); b.z += b.vz * dt; b.vy -= 6 * dt; o3.position.set(b.x, b.y, b.z); o3.scale.setScalar(b.size * (0.5 + b.life)); }
      o3.updateMatrix(); view.snow.setMatrixAt(i, o3.matrix);
    });
    view.snow.instanceMatrix.needsUpdate = true;
  }

  // ---- the race ----
  function getOn() {
    if (R || game.seated) return;
    closePanel();
    const go = nextGo(now());
    R = { sled: new Sled(0), go, phase: 'wait', said: 99, got: 0, wasHowl: false, view: { phase: 0, slip: 0, gait: 0, v: 0 } };
    const p = R.sled;
    game.sitDown({ x: p.x, z: p.z, y: STAND_Y, ry: p.ry, stand: [70, 4], own: true });
    view.park.racing = true;
    document.body.classList.add('hk-on');
    ui().root.hidden = false; for (const d of hud.dots.values()) d.remove(); hud.dots.clear();
    hud.howlW.textContent = L(HUSKY_TEXT.howl); hud.driftW.textContent = L(HUSKY_TEXT.drift);
    held.drift = held.howl = false;
    camera(1);
  }
  function getOff() {
    if (!R) return;
    R = null;
    document.body.classList.remove('hk-on');
    closePanel();
    if (view) { view.park.racing = false; view.park.showThings(null); }
    runners(0);
    if (hud) { hud.root.hidden = true; hud.lines.style.opacity = 0; }
    if (game.seated?.own) game.standUp();
    if (game.camera) { game.camera.yaw = Math.PI / 2; game.camera.pitch = 0.3; }
  }
  function camera(k) { // behind the sled, looking a little into the bend
    const c = game.camera, Q = R.sled;
    if (!c) return;
    const want = Q.ry + Math.PI + (Q.drift ? Q.drift.side * 0.16 : 0);
    c.yaw += wrap(want - c.yaw) * k; c.pitch += (0.37 - c.pitch) * k;
    if (Number.isFinite(c.dist)) c.dist += ((Q.howl ? 9.2 : Q.kick ? 8.4 : 7.4) - c.dist) * k;
  }
  // Those who start with me: [{ id, name, s, done }].
  const mates = () => [...heard.values()].filter((q) => q.h.go === R.go);
  function race(dt) {
    const Q = R.sled, t = now(), left = (R.go - t) / 1000, H = ui();
    if (R.phase === 'wait') {
      const lane = laneOf(game.myId, mates().map((q) => q.id));
      if (lane !== R.lane) { R.lane = lane; const p = trailAt(LAP - 6, lane); Q.x = p.x; Q.z = p.z; Q.off = lane; }
      const n = Math.ceil(left), all = mates().length + 1;
      H.big.replaceChildren(n > 0 ? String(n) : '', el('small', null, (all > 1 ? '🐺 ' + fmt(L(HUSKY_TEXT.with), { n: all }) : L(HUSKY_TEXT.alone)) + '\n' + fmt(L(HUSKY_TEXT.how), { n: BONES })));
      H.big.lastChild.style.whiteSpace = 'pre-line';
      if (n !== R.said) { R.said = n; if (n <= 3 && n > 0) { blip(440); buzz(20); } }
      if (left <= 0) {
        R.phase = 'run'; H.big.replaceChildren(); shout(L(HUSKY_TEXT.go), '#ffe14a'); blip(880, 880, 0.4); howlSound(0.6, 1.1); buzz(60); Q.v = 3;
        R.start = Promise.resolve(game.rpc('husky_start')).then((r) => (r?.error ? null : r?.data)).catch(() => null);
      }
    } else {
      const steer = -(game.input?.move?.x || 0), howl = held.howl || keyHowl();
      // In steps of at most a 40th of a second: a slow phone runs the same race.
      for (let rest = Math.min(dt, 0.25), first = true; rest > 0; rest -= 1 / 40, first = false)
        for (const e of Q.tick(Math.min(rest, 1 / 40), { steer, drift: held.drift || keyDrift(), howl: first && howl && !R.wasHowl })) happened(e);
      R.wasHowl = howl;
      if (R.phase === 'over' && (R.after -= dt) <= 0 && !R.shown) { R.shown = true; result(); }
    }
    if (!R) return;
    // Me on the sled, and my team drawn like anyone's.
    const V = R.view; V.x = Q.x; V.z = Q.z; V.ry = Q.ry; V.v = R.phase === 'wait' ? 0 : Q.v;
    team(V, dt, game.myId, Q.drift?.side || 0, Q.level, Q.howl > 0);
    const root = game.me.root; root.position.set(Q.x, STAND_Y + (Q.tip ? Math.abs(Math.sin(Q.tip * 7)) * 0.25 : 0), Q.z); root.rotation.y = Q.ry + V.slip * 0.5;
    camera(1 - Math.exp(-dt * 5));
    runners(R.phase === 'wait' ? 0 : Q.v, !!Q.drift);
    // The screen.
    const all = mates(), ahead = all.filter((q) => (Q.done ? q.h.done && q.h.done < Q.done * 1000 : q.h.done || q.s > Q.s)).length;
    H.time.textContent = clock((Q.done ?? (R.phase === 'wait' ? 0 : Q.t)) * 1000);
    H.place.textContent = all.length ? '🏁 ' + fmt(L(HUSKY_TEXT.place), { n: ahead + 1, all: all.length + 1 }) : S.best ? fmt(L(HUSKY_TEXT.best), { t: clock(S.best) }) : '';
    for (const [id, s, c] of [...all.map((q) => [q.id, q.s, COLORS[hash(q.id) % 4]]), ['me', Q.s, '#ffd23f']]) { let d = H.dots.get(id); if (!d) { H.dots.set(id, d = el('i')); d.style.background = c; H.way.append(d); } d.style.left = Math.max(0, Math.min(1, s / LAP)) * 100 + '%'; }
    H.howl.style.setProperty('--k', Q.bones / BONES * 100 + '%'); H.howl.classList.toggle('full', Q.bones >= BONES);
    H.drift.style.background = Q.drift ? ['#1f6fe0', '#22b4ff', '#ff7a1f', '#a33cff'][Q.level] : '#1f6fe0';
    H.drift.classList.toggle('down', held.drift || keyDrift());
    H.root.classList.toggle('wait', R.phase === 'wait');
    H.lines.style.opacity = Q.howl ? 0.8 : Q.kick ? 0.45 : 0;
    if (Q.level !== R.level) { if (Q.level > (R.level || 0)) blip(500 + Q.level * 220, 700 + Q.level * 260, 0.09, 0.07); R.level = Q.level; }
  }
  function happened(e) {
    const Q = R.sled;
    if (e === 'bone') { blip(900 + Q.bones * 90, 1500 + Q.bones * 90, 0.09, 0.08, 'triangle'); if (Q.bones === BONES) blip(1200, 2100, 0.3, 0.08, 'triangle'); }
    else if (e === 'hit') { shout(L(HUSKY_TEXT.ouch), '#ffb0a8'); blip(170, 60, 0.3, 0.25, 'sawtooth'); buzz([80, 40, 80]); for (let i = 0; i < 26; i++) puff(Q.x, 0.4, Q.z, (Math.random() - 0.5) * 8, 2 + Math.random() * 4, (Math.random() - 0.5) * 8, 1.6, '#ffffff'); }
    else if (e === 'smash') { shout(L(HUSKY_TEXT.smash), '#ffe14a'); blip(260, 90, 0.2, 0.2, 'sawtooth'); buzz(40); for (let i = 0; i < 30; i++) puff(Q.x, 0.5, Q.z, (Math.random() - 0.5) * 12, 3 + Math.random() * 5, (Math.random() - 0.5) * 12, 1.8, i % 3 ? '#ffffff' : '#ffd23f'); }
    else if (e === 'howl') { shout(L(HUSKY_TEXT.howled), '#ffb02e'); howlSound(); buzz([40, 30, 120]); }
    else if (e === 'kick1' || e === 'kick2' || e === 'kick3') { const n = +e[4]; shout(L(HUSKY_TEXT[['kick', 'super', 'ultra'][n - 1]]), SPARK[n]); blip(300, 700 + n * 300, 0.28, 0.12, 'sawtooth'); buzz(25 * n); }
    else if (e === 'finish') {
      R.phase = 'over'; R.after = 2; shout('🏁 ' + L(HUSKY_TEXT.finish), '#ffe14a'); game.sfx?.arrivalChime?.(); buzz([60, 40, 60, 40, 160]);
      const ms = Math.round(Q.done * 1000);
      R.fresh = !S.best || ms < S.best;
      if (R.fresh) { S.best = ms; try { localStorage.setItem(BEST_KEY, String(ms)); } catch { /* storage blocked */ } }
      R.sent = Promise.resolve(R.start).then((run) => (run ? game.rpc('husky_finish', { p_run: run, p_ms: ms }) : null)).then((r) => (r && !r.error ? r.data : null)).catch(() => null);
      import('../core/xp-play.js').then((m) => m.xpPlay('husky')).catch(() => {});
    }
  }
  function table(d) {
    if (!d) return el('p', null, L(HUSKY_TEXT.offline));
    if (!d.top?.length) return el('p', null, L(HUSKY_TEXT.empty));
    const T = el('table', 'hk-table');
    d.top.forEach((q, i) => { const r = el('tr', q.me ? 'me' : null); r.append(el('td', null, ['🥇', '🥈', '🥉'][i] || String(i + 1)), el('td', null, q.name || '?'), el('td', null, clock(q.ms))); T.append(r); });
    return T;
  }
  async function result() {
    const mine = R, ms = Math.round(R.sled.done * 1000), all = mates(), place = all.filter((q) => q.h.done && q.h.done < ms).length + 1;
    const slot = el('div', null, '…'), said = [`${L(HUSKY_TEXT.time)} ${clock(ms)}`, R.fresh ? '🎉 ' + L(HUSKY_TEXT.fresh) : fmt(L(HUSKY_TEXT.best), { t: clock(S.best) })];
    if (all.length) said.push('🏁 ' + fmt(L(HUSKY_TEXT.place), { n: place, all: all.length + 1 }));
    const p = el('p', null, said.join('\n')); p.style.whiteSpace = 'pre-line';
    panel('🐺 ' + L(HUSKY_TEXT.finish), p, slot, row(btn('🛷 ' + L(HUSKY_TEXT.again), () => { getOff(); getOn(); }), btn(L(HUSKY_TEXT.off), getOff, true)));
    const d = await R.sent;
    if (R !== mine) return;
    slot.replaceChildren(table(d));
    if (d?.top) view?.park.records.show(d.top);
    if (d?.rank) slot.prepend(el('p', null, '🏆 ' + fmt(L(HUSKY_TEXT.rank), { n: d.rank })));
  }
  // The board by the start shows the five fastest: asked for when you come near, and again after a race.
  function showRecords() {
    if (view.asked > Date.now() - 60000) return;
    view.asked = Date.now(); const { records } = view.park;
    Promise.resolve(game.rpc('husky_top')).then((r) => { if (r && !r.error && r.data?.top) records.show(r.data.top); }).catch(() => {});
  }
  async function showBoard() {
    const slot = el('div', null, '…');
    panel('🏆 ' + L(HUSKY_TEXT.board), ...(S.best ? [el('p', null, fmt(L(HUSKY_TEXT.best), { t: clock(S.best) }))] : []), slot);
    const r = await Promise.resolve(game.rpc('husky_top')).catch(() => null);
    slot.replaceChildren(table(r && !r.error ? r.data : null));
  }

  return {
    get racing() { return !!R; },
    get pose() { return R ? 'mush' : null; },
    state(st) { if (R) st.hk = word(); },
    enter, leave() { getOff(); leave(); },
    exit() { if (!R) return false; getOff(); return true; },
    acts(p) {
      if (!view || R || game.seated) return [];
      const out = [], K = view.park, near = (q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
      if (near(K.startSpot, 3.4)) { const s = Math.ceil((nextGo(now()) - now()) / 1000); out.push({ key: 'arctic-husky:' + s, label: '🐺 ' + fmt(L(HUSKY_TEXT.ride), { s }), run: getOn }); }
      if (near(K.board, 2.4)) out.push({ key: 'arctic-huskytop', label: '🏆 ' + L(HUSKY_TEXT.board), run: showBoard });
      const d = K.home.find((q) => near(q, 1.7));
      if (d) out.push({ key: 'arctic-huskypet:' + d.i, label: '🐕 ' + L(HUSKY_TEXT.pet), run: () => { d.love = 2.2; game.sfx?.pop?.(); toast('❤️ ' + fmt(L(HUSKY_TEXT.petted), { name: NAMES[d.i] })); if (Math.random() < 0.35) howlSound(0.5, 1.15); } });
      return out;
    },
    tick(dt, p, room) {
      enter(room);
      view.t += dt; view.used = 0;
      if (!R && Math.hypot(p.x - view.park.board.x, p.z - view.park.board.z) < 26) showRecords();
      view.park.pack.begin();
      view.park.restingDogs(view.t, p);
      listen(dt, room);
      if (R && !game.seated?.own) getOff(); // (moved off it some other way)
      if (R) race(dt);
      for (let i = view.used; i < view.sleds.length; i++) view.sleds[i].visible = false;
      view.park.pack.end();
      view.park.showThings(R?.sled.got, view.t, (R?.sled.got.size || 0) !== view.gone);
      view.gone = R?.sled.got.size || 0;
      drawBits(dt);
    },
    _S: S, get _R() { return R; }, _heard: heard, _getOn: getOn, _held: held, _at: trailAt, HALF, LEVELS, HOWL, THINGS,
  };
}
