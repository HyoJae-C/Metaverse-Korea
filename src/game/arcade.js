// The batting cage, the shooting gallery in Modu Land and darts at Bar
// Hush (core/arcade.js). Free skill games: no coins in or out, only your own
// best record (and a small teddy bear for a gold at the balloon booth). Their panels are loaded the first time you play one.
// All in rooms: this comes with the room builder (game/room-kit.js), main.js reaches it through game/arcade-door.js.
import { L, fmt } from '../ui/pocha-ui.js';
import { DART_COLORS, dartColorOf, dartPack, dartPinMsg, dartsGoMsg, dartsMsg, parseDartPin, parseDarts, parseDartsGo, pickDartColor } from '../core/arcade.js';
import { WordFx } from '../core/runway-fx.js';
import { createVersusTally } from '../core/brawl-room.js';
import { did } from '../core/did.js';

const INVITE_MS = 28000; // a little under the host's 30 s wait (ui/darts-ui.js)
const ASK_CSS = 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:40;background:rgba(255,255,255,.96);border-radius:16px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.2);font:600 15px system-ui,sans-serif;color:#2b2230;display:flex;flex-direction:column;gap:8px;max-width:calc(100vw - 32px)';
const PLACE_SIZE = [1.1, 0.8, 0.62, 0.5]; // m tall: 1st, 2nd, 3rd, 4th
const DARTS_PLACE = [
  { en: '🥇 1st!', ko: '🥇 1등!', ja: '🥇 1位！', zh: '🥇 第1名！', es: '🥇 ¡1.º!', id: '🥇 Juara 1!', vi: '🥇 Hạng 1!', fr: '🥇 1er !', pt: "🥇 1º!", th: '🥇 ที่ 1!', ar: '🥇 الأول!' },
  { en: '🥈 2nd', ko: '🥈 2등', ja: '🥈 2位', zh: '🥈 第2名', es: '🥈 2.º', id: '🥈 Juara 2', vi: '🥈 Hạng 2', fr: '🥈 2e', pt: "🥈 2º", th: '🥈 ที่ 2', ar: '🥈 الثاني' },
  { en: '🥉 3rd', ko: '🥉 3등', ja: '🥉 3位', zh: '🥉 第3名', es: '🥉 3.º', id: '🥉 Juara 3', vi: '🥉 Hạng 3', fr: '🥉 3e', pt: "🥉 3º", th: '🥉 ที่ 3', ar: '🥉 الثالث' },
  { en: '4th', ko: '4등', ja: '4位', zh: '第4名', es: '4.º', id: 'Juara 4', vi: 'Hạng 4', fr: '4e', pt: "4º", th: 'ที่ 4', ar: 'الرابع' },
];
// Rooftop Rumble is closed for now (server load, Yozi 2026-11-15): the
// cabinets say so instead of opening. false opens them again.
export const FIGHT_PAUSED = false;
const FIGHT_PAUSED_TEXT = { en: '🥊 Rooftop Rumble is paused for a while due to server issues. Back soon!', ko: '🥊 옥상 격투왕은 서버 운영 문제로 당분간 쉬어요. 곧 다시 열게요!', ja: '🥊 格闘ゲームはサーバーの都合でしばらく休止します。まもなく再開！', zh: '🥊 格斗游戏因服务器问题暂停，很快恢复！', es: '🥊 Rooftop Rumble está en pausa por problemas del servidor. ¡Vuelve pronto!', id: '🥊 Rooftop Rumble dihentikan sementara karena masalah server. Segera kembali!', vi: '🥊 Rooftop Rumble tạm dừng do sự cố máy chủ. Sẽ sớm trở lại!', fr: '🥊 Rooftop Rumble est en pause pour un problème de serveur. De retour bientôt !', pt: "🥊 O Rooftop Rumble está pausado por um tempo por problemas no servidor. Volta logo!", th: '🥊 ศึกดาดฟ้าปิดชั่วคราวเพราะปัญหาเซิร์ฟเวอร์ เร็ว ๆ นี้จะกลับมา!', ar: '🥊 نزال السطح متوقف مؤقتًا بسبب مشكلة في الخادم. سيعود قريبًا!' };
const ASK_BTN = 'border:0;border-radius:12px;padding:10px 14px;font:600 15px system-ui,sans-serif;color:#2b2230;cursor:pointer';

export function createArcade(game) {
  const { $, myId, safety, sfx, shop } = game;
  const arcade = {}; // kind → its UI, once loaded
  const arcadePanel = (kind) => ({ get ui() { return arcade[kind]; }, get open() { return !!arcade[kind]?.open; }, close() { arcade[kind]?.close(); } });
  const bowlingUi = arcadePanel('bowling'), climbUi = arcadePanel('climbing'), aimUi = arcadePanel('aim');
  const battingUi = arcadePanel('batting'), galleryUi = arcadePanel('gallery'), hauntUi = arcadePanel('hauntGallery'), dartsUi = arcadePanel('darts');
  const arcadeLoading = {}; // kind → its panel's import, while it loads
  let dartsInvite = null; // { from, name, at }: someone in the bar challenged you
  let dartsBoard = 0; // which of the bar's wall boards you play at
  let dartsView = null; // the camera on the wall board while you play (game/darts-view.js)
  let bowlView = null, bowlLane = null; // the same on the bowling lane you stand at (game/bowling-view.js)
  let climbView = null, climbWall = null; // and on the climbing wall panel you stand at (game/climb-view.js)
  let bowlLanes = null; // the others' games on the lanes and the lane screens (game/bowling-lanes.js)
  let bowlInvite = null; // { from, name, at }: someone asked you to bowl with them
  let brawl = null, brawlLoading = null; // the fighting game cabinet (game/brawl.js), once played
  const fightUi = { get open() { return !!brawl?.open || !!watch; }, close() { brawl?.close(); stopWatch(); } };
  // Watching the arcade's wall screens: the game's camera turns to them (both
  // on a wide screen; on a phone held upright, the one with a match on).
  let watch = null; // { room, fov, x }
  function stopWatch() {
    if (!watch) return;
    game.camera.fov = watch.fov; game.camera.updateProjectionMatrix();
    watch.bar.remove();
    document.documentElement.classList.remove('tv-on');
    watch = null;
  }
  function startWatch() {
    const screens = game.interior?.stations?.fightTv;
    if (watch || !screens) return;
    if (!document.getElementById('tv-css')) {
      const st = document.createElement('style');
      st.id = 'tv-css';
      st.textContent = 'html.tv-on #hud > *, html.tv-on #labels, html.tv-on .credit { visibility: hidden !important; } #tv-bar { position: fixed; z-index: 60; left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); transform: translateX(-50%); display: flex; gap: 8px; } #tv-bar button { border: 0; border-radius: 999px; padding: 12px 18px; font: 800 16px system-ui, sans-serif; color: #2b2230; background: #fff4c9; box-shadow: 0 6px 24px rgba(0,0,0,.35); cursor: pointer; white-space: nowrap; } #tv-bar button.on, #tv-bar #tv-x { background: #ffd23c; }';
      document.head.append(st);
    }
    // Screen 1, screen 2 (one at a time, close up), and stop.
    const bar = document.createElement('div');
    bar.id = 'tv-bar';
    const live = tv?.state.findIndex((q) => q?.live) ?? -1;
    const picks = screens.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.id = 'tv-' + (i + 1); b.textContent = '📺 ' + fmt(L(ARCADE_OPEN.watchN), { n: i + 1 });
      b.onclick = () => pick(i);
      return b;
    });
    const x = document.createElement('button');
    x.id = 'tv-x'; x.type = 'button'; x.textContent = '✕ ' + L(ARCADE_OPEN.unwatch);
    x.onclick = stopWatch;
    bar.append(...picks, x);
    document.body.append(bar);
    document.documentElement.classList.add('tv-on');
    watch = { room: game.interior, fov: game.camera.fov, bar, picks, screen: 0 };
    pick(Math.max(0, live)); // (the one with a match on, if any)
  }
  function pick(i) {
    if (!watch) return;
    watch.screen = i;
    watch.picks.forEach((b, j) => b.classList.toggle('on', j === i));
  }
  function watchCamera() {
    const screens = game.interior === watch.room && game.interior.stations.fightTv;
    if (!screens) { stopWatch(); return; }
    const cam = game.camera, aspect = innerWidth / innerHeight, sp = screens.map((q) => q.screen.position);
    const one = sp[Math.min(watch.screen, sp.length - 1)];
    const half = 3.45, x = one.x, back = 10; // (the screen picked, close up)
    // As close as shows the screens whole: across, and top to bottom.
    const fov = Math.min(80, 2 * Math.atan(Math.max(half / (back * aspect), 2.3 / back)) * 180 / Math.PI);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.position.set(x, one.y, one.z + back);
    cam.lookAt(x, one.y, one.z);
  }
  // NEON STRIKE, the PC방's team shooter (game/strike.js), once played. Its
  // menu keeps the old aim practice (ui/activity-ui.js AimUI) a tap away.
  let strike = null, strikeLoading = null;
  const loadStrike = () => (strikeLoading ||= import('./strike.js').then((m) => (strike = m.createStrike(game, { practice: () => openArcade('aim') }))).catch((e) => { strikeLoading = null; throw e; }));
  let bowlQueue = Promise.resolve(); // bowling messages, in order (the code loads on the first)
  // Flight colours (DART_COLORS), one per player: with friends, in line-up
  // order each takes the colour from their id or the next one still free (the
  // same on every screen); alone, a colour nobody on the boards throws now.
  function dartColors(ids) {
    if (ids.length === 1) return [pickDartColor(dartColorOf(myId), game.interior?.dartPins?.colorsInUse(myId) || [])];
    const out = [];
    for (const id of ids) out.push(pickDartColor(dartColorOf(id), out));
    return out;
  }
  const freshBowlInvite = () => (bowlInvite && performance.now() - bowlInvite.at < 60000 && game.others.nameOf(bowlInvite.from) ? bowlInvite : null);
  // The host gives up on an invite after 30 s (ui/darts-ui.js WAIT_ACCEPT),
  // so accepting later would only wait for a game that never starts.
  const freshInvite = () => (dartsInvite && performance.now() - dartsInvite.at < INVITE_MS && game.others.nameOf(dartsInvite.from) ? dartsInvite : null);
  // The invite card: it stays up (with Play / No thanks) until the invite
  // runs out, so a friend who is just standing in the bar still sees it and
  // can join from where they are; the game is played on the wall board's own
  // camera (game/darts-view.js), so they need not walk to the throw line.
  let ask = null, askTimer = 0;
  function closeAsk() { clearTimeout(askTimer); ask?.remove(); ask = null; }
  function showAsk(inv, text = fmt(L(DARTS_INVITE), { name: inv.name }), yes = acceptInvite, no = () => declineInvite(inv)) {
    closeAsk();
    ask = document.createElement('div');
    ask.id = 'darts-ask';
    ask.style.cssText = ASK_CSS;
    const h = document.createElement('div');
    h.textContent = text;
    ask.append(h);
    for (const [label, run, bg] of [[L(DARTS_ASK.yes), yes, '#ffd36b'], [L(DARTS_ASK.no), no, '#eee']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = ASK_BTN + ';background:' + bg;
      b.onclick = () => { closeAsk(); run(); };
      ask.append(b);
    }
    document.body.append(ask);
    askTimer = setTimeout(closeAsk, Math.max(0, INVITE_MS - (performance.now() - inv.at)));
  }
  function declineInvite(inv) {
    if (dartsInvite === inv) dartsInvite = null;
    game.net.sendEmote(dartsMsg(inv.from, 'n'));
  }
  async function acceptInvite() {
    const inv = freshInvite(), at = game.interior;
    const boards = at?.stations?.darts || [];
    if (!inv || !boards.length) return;
    const p = game.me.root.position;
    dartsBoard = [...boards].sort((a, b) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(p.x - b.x, p.z - b.z))[0].board ?? 0;
    const ui = await (arcadeLoading.darts ||= makeArcade('darts'));
    arcade.darts ||= ui;
    if (game.interior !== at || freshInvite() !== inv) return; // walked out, or it ran out while loading
    if (!ui.open) ui.show();
    ui.accept(inv);
  }
  // The fighting game with someone in the room (game/brawl.js): messages
  // brawl:<to>:<kind>:<nonce>:<style>. An invite shows the card (anywhere in
  // the claw-machine room; the match is played on the game's own camera);
  // the rest goes to the game. True when it was one of these.
  // Two matches between people at a time, one a wall screen (core/brawl-room.js).
  const versus = createVersusTally();
  let versusRoom = null;
  const versusFull = () => game.interior === versusRoom && versus.full(performance.now(), myId);
  const loadBrawl = () => (brawlLoading ||= import('./brawl.js').then((m) => (brawl = m.createBrawl(game, { versusFull }))).catch((e) => { brawlLoading = null; throw e; }));
  // A match somebody plays, for the arcade's wall screens (game/brawl-tv.js,
  // loaded on the first one heard in the arcade).
  let tv = null, tvLoading = null, tvQueue = Promise.resolve();
  function onTvMsg(from, e) {
    if (!game.interior?.stations?.fightTv || safety.isBlocked(from, game.others.nameOf(from))) return;
    tvQueue = tvQueue.then(async () => {
      tv ||= await (tvLoading ||= import('./brawl-tv.js').then((m) => m.createBrawlTv(game)).catch((err) => { tvLoading = null; throw err; }));
      tv.heard(from, e);
    }).catch(() => {});
  }
  function onBrawlMsg(from, e) {
    if (typeof e === 'string' && e.startsWith('brawltv:')) {
      if (game.interior !== versusRoom) { versus.clear(); versusRoom = game.interior; }
      versus.heard(from, e, performance.now());
      onTvMsg(from, e);
      return true;
    }
    if (typeof e !== 'string' || !e.startsWith('brawl:')) return false;
    const [, to, kind, nonce, style] = e.split(':');
    const name = game.others.nameOf(from);
    if (to !== myId || !nonce || name == null || safety.isBlocked(from, name)) return true;
    if (kind !== 'i') { brawl?.heard(from, kind, nonce, +style || 0); return true; }
    const inv = { from, name, nonce, style: +style || 0, at: performance.now() };
    const no = (k) => game.net.sendEmote(`brawl:${from}:${k}:${nonce}:0`);
    if (!game.interior?.stations?.fight) return true; // (not in a room with the game)
    if (FIGHT_PAUSED) { no('b'); return true; } // (closed for now: an older page's invite gets "busy")
    const cross = brawl?.crossed(from); // we asked them at the same moment
    if (cross === 'keep') return true;
    if (brawl?.busy || versusFull()) { no('b'); return true; } // (busy, or two matches are on already)
    if (brawl?.open) { brawl.invited(inv); sfx.tock(0.6, 900); return true; } // (at the game's menu: asked there)
    const at = game.interior;
    const join = async () => {
      if (performance.now() - inv.at > INVITE_MS || game.others.nameOf(from) == null) return;
      await loadBrawl();
      if (game.interior !== at) return;
      stopWatch();
      if (!brawl.open) brawl.show();
      brawl.invited(inv);
    };
    if (cross === 'yield') join();
    else showAsk(inv, fmt(L(BRAWL_INVITE), { name }), join, () => no('n'));
    sfx.tock(0.6, 900);
    return true;
  }
  const BRAWL_INVITE = {
    en: '🥊 {name} challenges you to Rooftop Rumble!',
    ko: '🥊 {name}님이 옥상 격투왕 대결을 신청했어요!',
    ja: '🥊 {name}さんが屋上ランブルで勝負を挑んできました！',
    zh: '🥊 {name}向你发起天台格斗王挑战！',
    es: '🥊 ¡{name} te reta a Rooftop Rumble!',
    id: '🥊 {name} menantangmu di Rooftop Rumble!',
    vi: '🥊 {name} thách bạn đấu Rooftop Rumble!',
    fr: '🥊 {name} te défie à Rooftop Rumble !', pt: "🥊 {name} desafia você no Rooftop Rumble!",
    th: '🥊 {name} ท้าคุณสู้ศึกดาดฟ้า!',
    ar: '🥊 {name} يتحداك في نزال السطح!',
  };
  async function openArcade(kind) {
    // Turn to face the cage, the targets or the board (the camera stays as the player has it).
    const p = game.me.root.position, near = (q) => Math.hypot(p.x - q.x, p.z - q.z);
    const st = (game.interior?.stations?.[kind] || []).filter((q) => near(q) < 2.5).sort((a, b) => near(a) - near(b))[0];
    if (kind === 'darts') dartsBoard = st?.board ?? 0; // the bar has two boards: the one you stand at
    if (kind === 'bowling') bowlLane = st || null;
    if (kind === 'climbing') climbWall = st || null;
    if (st?.ry != null) game.me.root.rotation.y = st.ry;
    if (kind === 'watch') { startWatch(); return; }
    if (kind === 'strike') {
      const at = game.interior;
      await loadStrike();
      if (game.interior === at) strike.show();
      return;
    }
    if (kind === 'fight') {
      if (FIGHT_PAUSED) { shop.toast(L(FIGHT_PAUSED_TEXT), 4000); return; }
      stopWatch();
      const at = game.interior;
      await loadBrawl();
      closeAsk();
      if (game.interior === at) brawl.show();
      return;
    }
    if (!arcade[kind]) {
      // The first time, the panel loads: by then you may have walked off or
      // left; open it only if you are still in the same place.
      const at = game.interior;
      const ui = await (arcadeLoading[kind] ||= makeArcade(kind));
      arcade[kind] ||= ui;
      if (game.interior !== at || !game.interior?.stations?.[kind]?.some((q) => Math.hypot(game.me.root.position.x - q.x, game.me.root.position.z - q.z) < 3)) return;
    }
    if (kind === 'darts') closeAsk(); // the panel has its own Join button
    if (!arcade[kind].open) arcade[kind].show();
  }
  async function makeArcade(kind) {
    {
      let ui;
      if (kind === 'batting') {
        const { BattingUI } = await import('../ui/batting-ui.js');
        ui = new BattingUI({
          root: document.body.appendChild(document.createElement('div')), store: localStorage, look: () => game.look, sfx, lowSpec: game.lowSpec,
          onResult: (r) => {
            if (r === 'homerun' || r === 'hit') did('bat', null, { hr: r === 'homerun' });
            if (r === 'homerun') game.me.play('cheer');
          },
        });
      } else if (kind === 'bowling' || kind === 'climbing' || kind === 'aim') { // the modern activities (ui/activity-ui.js)
        const { BowlingUI, ClimbUI, AimUI } = await import('../ui/activity-ui.js');
        if (kind === 'bowling') {
          const { createBowlingView } = await import('./bowling-view.js');
          bowlView = createBowlingView(game, () => bowlLane);
          const lanes = await loadBowlLanes();
          ui = new BowlingUI({
            root: $('bowling-panel'), store: localStorage, view: bowlView,
            onDone: (score) => did('bowl', null, { score }), onHit: () => sfx.tock(1, 260), onRoll: (n, k) => { sfx.tock(0.8, 500 + n * 60); if (k === 'strike') game.me.play('cheer'); },
            // With the others in the room (core/activities.js, bowling messages).
            net: {
              myId, myName: () => game.nickname, nameOf: (id) => game.others.nameOf(id),
              friends: () => game.others.nearbyFree(game.me.root.position.x, game.me.root.position.z, 6).filter((f) => !safety.isBlocked(f.id, f.name)),
              send: (msg) => game.net?.sendEmote(msg),
              invite: freshBowlInvite, clearInvite: () => { bowlInvite = null; },
              lane: (i) => { bowlLane = game.interior?.stations?.bowling?.[i] || bowlLane; },
              screen: (lane, rows, turn) => lanes.setLocal(lane, rows, turn),
            },
          });
        } else if (kind === 'climbing') {
          const { createClimbView } = await import('./climb-view.js');
          climbView = createClimbView(game, () => climbWall);
          ui = new ClimbUI({ root: $('climb-panel'), store: localStorage, view: climbView, onTop: () => game.me.play('cheer'), onFall: () => sfx.tock(0.6, 300) });
        }
        else ui = new AimUI({ root: $('aim-panel'), store: localStorage, onDone: () => did('aim'), onHit: () => sfx.tock(0.5, 1400) });
      } else if (kind === 'gallery') {
        const { GalleryUI } = await import('../ui/gallery-ui.js');
        ui = new GalleryUI({
          root: $('gallery-panel'), store: localStorage, onPop: () => sfx.tock(0.6, 1500),
          give: game.give, onGold: () => game.me.play('cheer'),
        });
      } else if (kind === 'hauntGallery') { // the haunted house's ghost lantern (same rules, its own look and record)
        const { GalleryUI, HAUNT_THEME } = await import('../ui/gallery-ui.js');
        ui = new GalleryUI({ root: $('haunt-panel'), store: localStorage, theme: HAUNT_THEME, onPop: () => sfx.tock(0.5, 700) });
      } else if (kind === 'darts') {
        const [{ DartsUI }, { createDartsView }] = await Promise.all([import('../ui/darts-ui.js'), import('./darts-view.js')]);
        dartsView = createDartsView(game, () => dartsBoard);
        ui = new DartsUI({
          view: dartsView,
          root: $('darts-panel'), store: localStorage,
          myId, nameOf: (id) => game.others.nameOf(id),
          friends: () => game.others.nearbyFree(game.me.root.position.x, game.me.root.position.z, 6),
          sendGo: (to, mode, ids) => game.net.sendEmote(dartsGoMsg(to, mode, ids)),
          invite: freshInvite,
          clearInvite: () => { dartsInvite = null; },
          send: (to, k, thrown, total, extra) => game.net.sendEmote(dartsMsg(to, k, thrown, total, extra)),
          onEnd: showPlaces,
          onThrow: (pts) => { sfx.tock(0.7, 600); if (pts >= 50) game.me.play('cheer'); },
          colors: dartColors,
          // Our dart sticks in the wall board, and everyone in the bar sees it.
          onDart: (at, color) => {
            game.interior?.dartPins?.add(myId, dartsBoard, color, at.x, at.y);
            game.net.sendEmote(dartPinMsg(dartsBoard, color, dartPack(at.x), dartPack(at.y)));
          },
        });
      }
      return ui;
    }
  }
  // The end of a game with friends: over each player's head their place, in
  // their dart colour, the bigger the better (like the runway's photo words
  // at DDP); the winner cheers. Every screen works it out the same.
  let placeFx = null;
  function showPlaces(places) {
    const scene = game.activeScene;
    if (!scene) return;
    placeFx ||= new WordFx(4);
    placeFx.attach(scene);
    for (const p of places) {
      const ch = p.me ? game.me : game.others.charOf(p.id);
      if (!ch?.root) continue;
      const { x, y, z } = ch.root.position, k = Math.min(p.place, 4) - 1;
      placeFx.pop(x, y + 2.3 + PLACE_SIZE[k] * 0.3, z, L(DARTS_PLACE[k]), DART_COLORS[p.color] || '#ffd166', false, PLACE_SIZE[k], 3.5);
      if (p.place === 1) ch.play?.('cheer');
    }
  }
  // Darts messages for me: a challenge waits up to a minute for you to walk to
  // the board; the rest goes to the darts panel.
  function onDartsMsg(from, m) {
    if (safety.isBlocked(from, game.others.nameOf(from))) return;
    if (m.kind === 'i') {
      dartsInvite = { from, name: game.others.nameOf(from) || '?', at: performance.now() };
      if (arcade.darts?.open) shop.toast(fmt(L(DARTS_INVITE), { name: dartsInvite.name }), 4000);
      else showAsk(dartsInvite);
      sfx.tock(0.6, 900);
    } else if (m.kind === 'n' && dartsInvite?.from === from) { dartsInvite = null; closeAsk(); }
    arcade.darts?.heard(from, m);
  }
  // Everything the games send each other (game/arcade-door.js picks them out).
  function onMsg(from, e) {
    if (onBrawlMsg(from, e) || onBowlMsg(from, e)) return;
    const m = parseDarts(e), go = parseDartsGo(e), pin = parseDartPin(e);
    if (m) { if (m.to === myId) onDartsMsg(from, m); return; }
    if (safety.isBlocked(from, game.others.nameOf(from))) return;
    if (go) { if (go.to === myId) arcade.darts?.go(from, go); } else if (pin) game.interior?.dartPins?.add(from, pin.board, pin.color, pin.x, pin.y);
  }
  // Bowling messages (core/activities.js parseBowl): true when it was one.
  // Invites wait a minute for you to walk to a lane; the rest goes to the
  // lanes (the others' balls, the screens) and to your game.
  async function loadBowlLanes() {
    if (!bowlLanes) { const { createBowlingLanes } = await import('./bowling-lanes.js'); bowlLanes ||= createBowlingLanes(game); }
    return bowlLanes;
  }
  function onBowlMsg(from, e) {
    if (typeof e !== 'string' || !e.startsWith('bowl:')) return false;
    if (safety.isBlocked(from, game.others.nameOf(from))) return true;
    bowlQueue = bowlQueue.then(async () => {
      const { parseBowl } = await import('../core/activities.js');
      const m = parseBowl(e);
      if (!m) return;
      if (m.to != null) {
        if (m.to !== myId) return;
        if (m.kind === 'i') {
          bowlInvite = { from, name: game.others.nameOf(from) || '?', at: performance.now() };
          shop.toast(fmt(L(BOWL_INVITE), { name: bowlInvite.name }));
        } else if (m.kind === 'n' && bowlInvite?.from === from) bowlInvite = null;
        arcade.bowling?.heardTo(from, m);
        return;
      }
      if (!game.interior?.stations?.bowling) return; // (not in the bowling alley)
      (await loadBowlLanes()).heard(from, m);
      arcade.bowling?.heard(from, m);
    }).catch(() => {});
    return true;
  }
  const BOWL_INVITE = {
    en: '🎳 {name} wants to bowl with you! Walk up to a lane to join.',
    ko: '🎳 {name}님이 같이 볼링 치자고 해요! 레인으로 가서 참가하세요.',
    ja: '🎳 {name}さんがボウリングに誘っています！レーンへ行って参加しよう。',
    zh: '🎳 {name}邀请你一起打保龄球！走到球道前加入吧。',
    es: '🎳 ¡{name} quiere jugar a los bolos contigo! Ve a una pista para unirte.',
    id: '🎳 {name} mengajakmu main bowling! Pergi ke lintasan untuk ikut.',
    vi: '🎳 {name} rủ bạn chơi bowling! Đến một làn để tham gia.',
    fr: '🎳 {name} veut jouer au bowling avec toi ! Va à une piste pour le rejoindre.', pt: "🎳 {name} quer jogar boliche com você! Chegue perto de uma pista para entrar.",
    th: '🎳 {name} ชวนคุณเล่นโบว์ลิ่ง! เดินไปที่เลนเพื่อเข้าร่วม',
    ar: '🎳 {name} يريد أن يلعب البولينغ معك! اذهب إلى مسار لتنضم.',
  };
  const DARTS_INVITE = {
    en: '🎯 {name} challenges you to darts!',
    ko: '🎯 {name}님이 다트 대결을 신청했어요!',
    ja: '🎯 {name}さんがダーツで勝負を挑んできました！',
    zh: '🎯 {name}向你发起飞镖挑战！',
    es: '🎯 ¡{name} te reta a los dardos!',
    id: '🎯 {name} menantangmu main dart!',
    vi: '🎯 {name} thách bạn chơi phi tiêu!',
    fr: '🎯 {name} te défie aux fléchettes !', pt: "🎯 {name} desafia você nos dardos!",
    th: '🎯 {name} ท้าคุณปาเป้า!',
    ar: '🎯 {name} يتحداك في رمي السهام!',
  };
  const DARTS_ASK = {
    yes: { en: '🤝 Play', ko: '🤝 같이 하기', ja: '🤝 一緒にやる', zh: '🤝 一起玩', es: '🤝 Jugar', id: '🤝 Main', vi: '🤝 Chơi', fr: '🤝 Jouer', pt: "🤝 Jogar", th: '🤝 เล่นด้วย', ar: '🤝 العب' },
    no: { en: 'No thanks', ko: '괜찮아요', ja: 'やめておく', zh: '不了', es: 'No, gracias', id: 'Tidak, terima kasih', vi: 'Không, cảm ơn', fr: 'Non merci', pt: "Não, obrigado", th: 'ไม่เป็นไร', ar: 'لا، شكرًا' },
  };
  const ARCADE_OPEN = {
    batting: { en: 'Batting cage', ko: '야구 연습장', ja: 'バッティング', zh: '棒球击球', es: 'Jaula de bateo', id: 'Latihan memukul', vi: 'Tập đánh bóng', fr: 'Cage de batting', pt: "Gaiola de rebatidas", th: 'ตู้ตีเบสบอล', ar: 'قفص الضرب' },
    gallery: { en: 'Balloon shooting', ko: '풍선 사격', ja: '風船射的', zh: '气球射击', es: 'Tiro al globo', id: 'Tembak balon', vi: 'Bắn bóng bay', fr: 'Tir aux ballons', pt: "Tiro aos balões", th: 'ยิงลูกโป่ง', ar: 'رماية البالونات' },
    hauntGallery: { en: 'Ghost lantern', ko: '유령 랜턴', ja: 'おばけランタン', zh: '幽灵灯笼', es: 'Farol de fantasmas', id: 'Lentera hantu', vi: 'Đèn lồng ma', fr: 'Lanterne à fantômes', pt: "Lanterna fantasma", th: 'โคมไฟล่าผี', ar: 'فانوس الأشباح' },
    bowling: { en: 'Bowl', ko: '볼링 치기', ja: 'ボウリングする', zh: '打保龄球', es: 'Jugar a los bolos', id: 'Main bowling', vi: 'Chơi bowling', fr: 'Jouer au bowling', pt: "Jogar boliche", th: 'เล่นโบว์ลิ่ง', ar: 'العب البولينغ' },
    climbing: { en: 'Climb', ko: '클라이밍', ja: 'ボルダリング', zh: '攀岩', es: 'Escalar', id: 'Memanjat', vi: 'Leo tường', fr: 'Grimper', pt: "Escalar", th: 'ปีนผา', ar: 'تسلّق' },
    aim: { en: 'Play NEON STRIKE', ko: '네온 스트라이크 하기', ja: 'NEON STRIKEをプレイ', zh: '玩 NEON STRIKE', es: 'Jugar NEON STRIKE', id: 'Main NEON STRIKE', vi: 'Chơi NEON STRIKE', fr: 'Jouer à NEON STRIKE', pt: "Jogar NEON STRIKE", th: 'เล่น NEON STRIKE', ar: 'العب NEON STRIKE' },
    watch: { en: 'Watch the screens', ko: '스크린 보기', ja: 'スクリーンを見る', zh: '看大屏幕', es: 'Ver las pantallas', id: 'Tonton layar', vi: 'Xem màn hình', fr: 'Regarder les écrans', pt: "Ver as telas", th: 'ดูจอ', ar: 'شاهد الشاشات' },
    watchN: { en: 'Screen {n}', ko: '{n}번 보기', ja: '{n}番を見る', zh: '看{n}号', es: 'Pantalla {n}', id: 'Layar {n}', vi: 'Màn {n}', fr: 'Écran {n}', pt: "Tela {n}", th: 'จอ {n}', ar: 'الشاشة {n}' },
    unwatch: { en: 'Stop watching', ko: '그만 보기', ja: '見るのをやめる', zh: '不看了', es: 'Dejar de ver', id: 'Berhenti menonton', vi: 'Thôi xem', fr: 'Arrêter', pt: "Parar de assistir", th: 'เลิกดู', ar: 'توقف عن المشاهدة' },
    fight: { en: 'Play Rooftop Rumble', ko: '옥상 격투왕 하기', ja: '屋上ランブルで遊ぶ', zh: '玩天台格斗王', es: 'Jugar Rooftop Rumble', id: 'Main Rooftop Rumble', vi: 'Chơi Rooftop Rumble', fr: 'Jouer à Rooftop Rumble', pt: "Jogar Rooftop Rumble", th: 'เล่นศึกดาดฟ้า', ar: 'العب نزال السطح' },
    darts: { en: 'Play darts', ko: '다트 하기', ja: 'ダーツをする', zh: '玩飞镖', es: 'Jugar a los dardos', id: 'Main dart', vi: 'Chơi phi tiêu', fr: 'Jouer aux fléchettes', pt: "Jogar dardos", th: 'เล่นปาเป้า', ar: 'العب السهام' },
  };
  // A bowling group (invited, or waiting to start) lasts while you are in
  // the alley: walking round with the panel put away keeps it; leaving the
  // alley or walking this far from your lane ends it (ui/activity-ui.js).
  const BOWL_GROUP_AWAY = 12; // m
  let bowlCheckAt = 0;
  function checkBowlGroup() {
    const ui = arcade.bowling;
    if (!ui?.lobby || performance.now() - bowlCheckAt < 500) return;
    bowlCheckAt = performance.now();
    const p = game.me.root.position;
    const away = !game.interior?.stations?.bowling || (bowlLane && Math.hypot(p.x - bowlLane.x, p.z - bowlLane.z) > BOWL_GROUP_AWAY);
    ui.checkLobby(!!away);
  }
  // Darts or bowling played in the world: the camera is theirs (main.js).
  return { camOn: () => !!(dartsView?.active || bowlView?.active || climbView?.active || brawl?.active || strike?.active || watch), watching: () => !!watch, fightUi, brawl: () => brawl, strike: () => strike, brawlTv: () => tv, camera: (dt) => { brawl?.update(dt); strike?.update(dt); tv?.update(dt, !!brawl?.active); if (watch) { if (brawl?.active) stopWatch(); else watchCamera(); } dartsView?.update(); bowlView?.update(dt); checkBowlGroup(); bowlLanes?.update(); climbView?.update(dt); placeFx?.update(dt); }, onMsg, bowlInvite: freshBowlInvite, arcade, galleryUi, hauntUi, battingUi, dartsUi, bowlingUi, climbUi, aimUi, ARCADE_OPEN, openArcade,
    freshInvite };
}
