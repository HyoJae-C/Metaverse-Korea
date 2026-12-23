// The way out of Seoul, kept short (Yozi 12-23 "출입국 절차도 있는 거 어때
// 간단하게"): at MODU AIR's desk (core/arctic-site.js buildAirDesk) after
// check-in, ② security (your bag rides the belt through the X-ray, which
// shows what is really in it) and ③ passport control (the officer looks at your
// passport) each open a sliding door on the way to gate N1. It is a Seoul
// passport, so only the country you visit stamps it (Yozi 12-24; Korea does not
// stamp its own people's). Stamps stay (localStorage), as a keepsake. A made-up
// passport and stamps, nothing like the real ones on purpose.
import { L } from '../ui/pocha-ui.js';
import { showBubble } from '../core/players.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const BORDER_TEXT = {
  security: N('Go through security', '보안검색 받기', '保安検査を受ける', '接受安检'),
  passport: N('Passport control', '출국심사 받기', '出国審査を受ける', '接受出境审查'),
  see: N('My passport', '내 여권 보기', 'パスポートを見る', '查看我的护照'),
  officer1: N('Security officer', '보안검색 요원', '保安検査員', '安检员'),
  officer2: N('Passport officer', '출입국 심사관', '入国審査官', '边检员'),
  needTicket: N('Check in at the counter first, please.', '먼저 카운터에서 체크인해 주세요.', '先にカウンターでチェックインを。', '请先在柜台办理登机。'),
  bag: N('Please put your bag on the belt.', '가방을 벨트 위에 올려 주세요.', 'お荷物をベルトに載せてください。', '请把包放到传送带上。'),
  clear: N('All clear! Have a good trip.', '이상 없어요! 좋은 여행 되세요.', '問題ありません！よい旅を。', '没有问题！祝您旅途愉快。'),
  empty: N('Your bag is empty? You travel light!', '가방이 비었네요? 짐이 정말 가볍군요!', 'バッグが空っぽ？ 身軽ですね！', '包是空的？真是轻装出行！'),
  why: N('What brings you to Rovaniemi? Ah, to see Santa! Off you go.', '로바니에미엔 무슨 일로 가세요? 아, 산타 만나러요! 잘 다녀오세요.', 'ロヴァニエミへのご用件は？ ああ、サンタに会いに！いってらっしゃい。', '去罗瓦涅米做什么？啊，见圣诞老人！一路顺风。'),
  home: N('Welcome home to Seoul!', '서울에 돌아온 걸 환영해요!', 'ソウルへおかえりなさい！', '欢迎回到首尔！'),
  toSecurity: N('② Security first: follow the blue line.', '② 보안검색부터 받아 주세요. 파란 선을 따라가요.', '②まず保安検査へ。青い線に沿ってどうぞ。', '②请先安检，沿着蓝线走。'),
  toPassport: N('③ Passport control next: follow the blue line.', '③ 이제 출국심사예요. 파란 선을 따라가요.', '③次は出国審査。青い線に沿ってどうぞ。', '③接下来是出境审查，沿着蓝线走。'),
  toGate: N('④ All done! Gate N1 is straight ahead.', '④ 끝! 바로 앞이 N1 탑승구예요.', '④完了！まっすぐ先がN1ゲートです。', '④全部完成！前方就是N1登机口。'),
  book: N('Modu Seoul Passport', '모두서울 여권', 'モドゥソウル パスポート', '首尔大家护照'),
  name: N('Name', '이름', '氏名', '姓名'),
  from: N('Lives in', '사는 곳', '住んでいる所', '居住地'),
  seoul: N('Seoul', '서울', 'ソウル', '首尔'),
  none: N('No stamps yet. Fly to Rovaniemi from Gimpo Airport to get your first!', '아직 도장이 없어요. 김포공항에서 로바니에미로 떠나면 첫 도장을 받아요!', 'まだスタンプがありません。金浦空港からロヴァニエミへ旅立つと最初のスタンプがもらえます！', '还没有印章。从金浦机场飞往罗瓦涅米，就能盖上第一枚！'),
  trips: N('Stamps', '도장', 'スタンプ', '印章'),
};

export const STAMPS_KEY = 'mk.passport', STAMPS_MAX = 12;
// kind → what the stamp says. (Gimpo's own 'out' and 'in', saved before 12-24, are left out when read.)
export const STAMPS = {
  fin: { top: 'SAAPUNUT ARRIVED', mid: 'ROVANIEMI 🦌', color: '#b3202e' },
};
// One stamp a special, however often you fly (Yozi 12-24): the first one that year (KST).
const event = (s) => s.k + new Date(s.t + 9 * 3600e3).getUTCFullYear();
// The saved stamps, oldest first; anything broken or unknown is left out.
export function loadStamps(storage) {
  let raw = null;
  try { raw = JSON.parse(storage?.getItem(STAMPS_KEY) || 'null'); } catch { /* broken, or storage blocked */ }
  return (Array.isArray(raw) ? raw : []).filter((s) => s && Object.hasOwn(STAMPS, s.k) && Number.isFinite(s.t)).map(({ k, t }) => ({ k, t })).filter((s, i, all) => all.findIndex((o) => event(o) === event(s)) === i).slice(-STAMPS_MAX);
}
export const hasStamp = (storage, k, t = Date.now()) => loadStamps(storage).some((s) => event(s) === event({ k, t }));
export function addStamp(storage, k, t = Date.now()) {
  const had = loadStamps(storage);
  if (hasStamp(storage, k, t)) return had;
  const all = [...had, { k, t }].slice(-STAMPS_MAX);
  try { storage?.setItem(STAMPS_KEY, JSON.stringify(all)); } catch { /* storage blocked */ }
  return all;
}
// Is the sliding door `i` (0 security, 1 passport) open? Once you are through
// that step, and always for anyone already past it (coming home).
export const doorOpen = (i, x, doorX, steps) => steps > i || x > doorX - 0.42;

const SCAN = 3.2; // s: the bag's ride through the X-ray
const kst = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10).replaceAll('-', '.');

const STYLE = `
.arb-xray { position: fixed; left: 50%; top: max(84px, env(safe-area-inset-top)); transform: translateX(-50%); z-index: 6; width: min(86vw, 340px); padding: 8px; border-radius: 14px; border: 3px solid #12304f; background: #1c2733; color: #bfe9ff; font-weight: 800; text-align: center; box-shadow: 0 5px 0 rgba(0,0,0,.3); }
.arb-xray canvas { display: block; width: 100%; border-radius: 8px; margin-bottom: 6px; }
.arb-pass { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 3600; width: min(94vw, 560px); max-height: 88vh; overflow: auto; border-radius: 16px; background: #1f3566; padding: 10px; color: #22303f; filter: drop-shadow(0 10px 18px rgba(0,0,0,.35)); }
.arb-pass h3 { margin: 2px 6px 8px; color: #ffe08a; font-size: 16px; display: flex; justify-content: space-between; align-items: center; }
.arb-pass h3 button { border: 0; background: none; color: #fff; font-size: 20px; font-weight: 900; cursor: pointer; }
.arb-pass .pg { display: grid; grid-template-columns: 38% 1fr; background: #fdf8ea; border-radius: 10px; overflow: hidden; }
.arb-pass .id { padding: 12px; border-right: 2px dashed #d9cba6; }
.arb-pass .id .ph { width: 100%; aspect-ratio: 1; border-radius: 8px; background: #dcebf7 center / cover no-repeat; border: 2px solid #b9c9d8; display: grid; place-items: center; font-size: 44px; }
.arb-pass .id small { display: block; margin-top: 8px; font-size: 10px; font-weight: 800; opacity: .6; }
.arb-pass .id b { display: block; font-size: 15px; overflow-wrap: anywhere; }
.arb-pass .st { position: relative; padding: 12px; min-height: 230px; display: flex; flex-wrap: wrap; gap: 10px; align-content: flex-start; align-items: flex-start; justify-content: center; background: repeating-linear-gradient(135deg, transparent 0 14px, rgba(47,143,224,.06) 14px 16px); }
.arb-stamp { --r: -6deg; width: 128px; padding: 7px 4px; border: 3px solid currentColor; border-radius: 10px; text-align: center; font-weight: 900; font-size: 11px; line-height: 1.35; transform: rotate(var(--r)); opacity: .85; mix-blend-mode: multiply; }
.arb-stamp b { display: block; font-size: 15px; }
.arb-stamp.fin { border-radius: 50%; padding: 16px 4px; }
.arb-stamp.hit { animation: arb-hit .38s .7s cubic-bezier(.3,0,.6,1.5) backwards; }
@keyframes arb-hit { from { transform: rotate(var(--r)) scale(2.6); opacity: 0; } }
.arb-pass .ln { margin: 8px 6px 2px; color: #fff; font-weight: 800; font-size: 14px; display: flex; gap: 10px; align-items: center; justify-content: space-between; }
.arb-pass .ln button { flex: none; font: inherit; font-weight: 900; padding: 8px 20px; border: 2px solid #12304f; border-radius: 999px; background: #ffd84a; color: #12304f; cursor: pointer; }
`;

// game: { el, toast, sfx, labels, makeNpc, placeLabels, renderer, look(),
// myName(), bagIcons() (the bag's emoji), refresh(), hasTicket(), begun() (a
// trip already under way), show(node) / close() (arctic.js' one open panel) }.
export function createBorder(game) {
  const { el } = game;
  const S = { steps: 0, scan: null, people: null, scene: null, x: 0 };
  const store = () => { try { return globalThis.localStorage; } catch { return null; } };
  const steps = () => (!game.hasTicket() ? 0 : game.begun() ? 2 : S.steps);
  if (!document.getElementById('arctic-border-style')) { const st = el('style'); st.id = 'arctic-border-style'; st.textContent = STYLE; document.head.append(st); }

  // ---- ② security ----
  function security() {
    if (S.scan) return;
    if (!game.hasTicket()) { speak(0, BORDER_TEXT.needTicket); return; }
    game.close(); // (the boarding pass, if it is still up)
    const box = el('div', 'arb-xray'), cv = el('canvas');
    cv.width = 640; cv.height = 220;
    box.append(cv, el('div', null, L(BORDER_TEXT.bag)));
    document.body.append(box);
    const icons = [...new Set(game.bagIcons?.() || [])].filter(Boolean).slice(0, 8);
    S.scan = { t: 0, box, cv, bag: xrayBag(icons), empty: !icons.length };
    speak(0, BORDER_TEXT.bag);
    game.sfx?.tock?.(0.6, 300);
    game.refresh?.();
  }
  // The bag as the X-ray sees it: a suitcase's outline, your things inside as blue shadows.
  function xrayBag(icons) {
    const c = el('canvas'); c.width = 320; c.height = 200;
    const g = c.getContext('2d');
    g.font = '46px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    icons.forEach((e, i) => { g.save(); g.translate(62 + (i % 4) * 65, i < 4 ? 82 : 142); g.rotate(((i * 47) % 50 - 25) / 60); g.fillText(e, 0, 0); g.restore(); });
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,92,150,.78)'; g.fillRect(0, 0, 320, 200);
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgba(242,160,70,.4)'; g.beginPath(); g.roundRect?.(16, 38, 288, 146, 22); g.fill();
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#c4722a'; g.lineWidth = 6; g.beginPath(); g.roundRect?.(16, 38, 288, 146, 22); g.stroke();
    g.beginPath(); g.roundRect?.(118, 12, 84, 28, 10); g.stroke();
    return c;
  }
  function endScan(done) {
    const s = S.scan;
    if (!s) return;
    S.scan = null;
    s.box.remove();
    if (!done) return;
    S.steps = Math.max(S.steps, 1);
    speak(0, s.empty ? BORDER_TEXT.empty : BORDER_TEXT.clear);
    game.sfx?.doorOpen?.();
    game.toast(L(BORDER_TEXT.toPassport), 6000);
    game.refresh?.();
  }

  // ---- ③ passport control ----
  function passport() {
    if (!game.hasTicket()) { speak(1, BORDER_TEXT.needTicket); return; }
    S.steps = 2;
    game.close(); // (the boarding pass, if it is still up)
    speak(1, BORDER_TEXT.why);
    game.sfx?.doorOpen?.();
    game.toast(L(BORDER_TEXT.toGate), 6000);
    game.refresh?.();
  }
  // Your passport: picture, name, the stamps (hit: the newest one lands now).
  function showPassport(hit = false, line = '') {
    const box = el('div', 'arb-pass'), h = el('h3', null, '🛂 ' + L(BORDER_TEXT.book)), x = el('button', null, '✕');
    x.onclick = game.close; h.append(x);
    const pg = el('div', 'pg'), id = el('div', 'id'), st = el('div', 'st'), ph = el('div', 'ph', '🙂');
    const all = loadStamps(store());
    id.append(ph, el('small', null, L(BORDER_TEXT.name)), el('b', null, game.myName?.() || '-'), el('small', null, L(BORDER_TEXT.from)), el('b', null, L(BORDER_TEXT.seoul)), el('small', null, L(BORDER_TEXT.trips)), el('b', null, String(all.length)));
    all.forEach((s, i) => {
      const d = STAMPS[s.k], e = el('div', 'arb-stamp ' + s.k + (hit && i === all.length - 1 ? ' hit' : ''));
      e.style.color = d.color; e.style.setProperty('--r', `${((i * 53) % 19) - 9}deg`);
      e.append(d.top, el('b', null, d.mid), kst(s.t));
      st.append(e);
    });
    pg.append(id, st);
    const ln = el('div', 'ln', line || (all.length ? '' : L(BORDER_TEXT.none))), ok = el('button', null, 'OK'); ok.onclick = game.close; ln.append(ok);
    box.append(h, pg, ln);
    game.show(box);
    if (hit) setTimeout(() => { if (box.isConnected) game.sfx?.bump?.(0.9, 1); }, 850); // (as the stamp lands)
    if (game.renderer && game.look) {
      S.faces ||= import('./face-portrait.js').then((m) => m.createFacePortraits(game.renderer));
      S.faces.then((k) => k.get(game.look())).then((url) => { if (url) { ph.textContent = ''; ph.style.backgroundImage = `url(${url})`; } }).catch(() => {});
    }
  }

  // ---- the two officers ----
  const UNIFORM = { model: 'suit-navy', skirt: null, head: null, hatPatch: null, face: null, ear: null, neck: null, back: null, tee: null, shoes: 'black' };
  function people(room) {
    if (S.scene === room.scene) return;
    S.scene = room.scene;
    S.people = room.airDesk.officers.map((o, i) => {
      const n = game.makeNpc((i ? '🛂 ' : '🛃 ') + L(i ? BORDER_TEXT.officer2 : BORDER_TEXT.officer1), { ...UNIFORM, hair: i ? 'espresso' : 'chestnut' });
      n.ch.root.position.set(o.x, o.y || 0, o.z); n.ch.root.rotation.y = o.ry; n.labelY = 1.75 + (o.y || 0);
      room.scene.add(n.ch.root);
      return n;
    });
    // Other passengers: at a kiosk, in the queue, looking out at the plane (no name tags).
    S.others = [[-11, -2.9, Math.PI], [-8.6, 1.9, 0.7], [-7.7, 2.5, -2.3], [-4.4, -0.6, Math.PI], [11.3, -4.3, Math.PI], [12.7, -4.2, Math.PI - 0.3]].map(([x, z, ry]) => {
      const n = game.makeNpc('', {});
      n.tag.remove();
      n.ch.root.position.set(x, 0, z); n.ch.root.rotation.y = ry;
      room.scene.add(n.ch.root);
      return n;
    });
  }
  function speak(i, text) { const n = S.people?.[i]; if (n) showBubble(n, game.labels, L(text), 5000, 'chat npc-say'); else game.toast(L(text), 4000); }
  function hideLabels() { for (const n of S.people || []) { n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; } endScan(false); S.shown = false; }

  return {
    acts(p, a) {
      const out = [], n = steps(), near = (q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
      if (S.scan) return out;
      if (n < 1 && near(a.security, 2)) out.push({ key: 'arctic-security', label: '🧳 ' + L(BORDER_TEXT.security), run: security });
      if (n === 1 && near(a.passport, 2)) out.push({ key: 'arctic-passport', label: '🛂 ' + L(BORDER_TEXT.passport), run: passport });
      if (near(a.counter, 2.2) && loadStamps(store()).length) out.push({ key: 'arctic-mypassport', label: '🛂 ' + L(BORDER_TEXT.see), run: () => showPassport() });
      return out;
    },
    tick(dt, p, room, camera, w, h) {
      const a = room?.airDesk;
      if (!a) { if (S.shown) hideLabels(); return; }
      S.shown = true;
      people(room);
      for (const n of S.people) { n.ch.animate(dt, 0); game.placeLabels(n, camera, w, h); }
      for (const o of S.others) o.ch.animate(dt, 0);
      const n = steps();
      a.doors.forEach((d, i) => {
        d.open = doorOpen(i, p.x, d.x, n);
        d.k += ((d.open ? 1 : 0) - d.k) * Math.min(1, dt * 6);
        d.leaf.position.z = d.z + d.k * d.wide * 0.96;
        d.lamp.color.set(d.open ? '#3ccf6e' : '#e2483d');
      });
      const s = S.scan, b = a.belt;
      a.tray.visible = !!s;
      if (!s) return;
      s.t += dt;
      const k = Math.min(1, s.t / SCAN);
      a.tray.position.x = b.x0 + 0.5 + (b.x1 - b.x0 - 1) * k;
      const g = s.cv.getContext('2d');
      g.fillStyle = '#e9f4ee'; g.fillRect(0, 0, 640, 220);
      g.drawImage(s.bag, -330 + Math.min(1, k * 1.25) * 490, 10);
      g.fillStyle = 'rgba(60,207,110,.55)'; g.fillRect((s.t * 420) % 640, 0, 5, 220); // the scan line
      if (k >= 1) endScan(true);
    },
    cleared: () => steps() >= 2,
    // Why the gate stays shut: which step is next.
    next: () => game.toast(L(steps() < 1 ? BORDER_TEXT.toSecurity : BORDER_TEXT.toPassport), 5000),
    reset() { S.steps = 0; },
    stamp: (k) => addStamp(store(), k),
    stamped: (k) => hasStamp(store(), k),
    // Home again: a welcome, no stamp.
    arrive() { S.steps = 0; game.toast('🛬 ' + L(BORDER_TEXT.home), 6000); },
    hideLabels, showPassport,
    get scanning() { return !!S.scan; },
  };
}
