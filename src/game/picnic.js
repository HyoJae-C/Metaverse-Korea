// Picnic mats (core/picnic-mat.js) in the Han River park and on the street's
// park lawns (Seoul Forest): spread the mat from your bag on the grass, lie
// down or sit on it, fold it up again. Everyone there sees the mats (the
// owner's "mt" state) and can take a free spot. The owner can set out dishes
// from the cooking classes on it (core/picnic-food.js, "mf") to show off.
//
// The game's live state comes in through `game` (getters), as in dining.js.
import { MAT_COLORS, makeMat, matSpots, encodeMat, parseMat, canSpread, matInFront, matsOverlap, keepsMat, matLost, MAT_NEAR, matDir, matAngle, lawnAngle } from '../core/picnic-mat.js';
import { L } from '../ui/pocha-ui.js';
import { t } from '../core/i18n.js';
import { makeFood, encodeFood, parseFood, nextDish, foodInBag, needsTier, MEDAL_ICON } from '../core/picnic-food.js';
import { did } from '../core/did.js';

export const MAT_TEXT = {
  spread: { en: 'Spread picnic mat', ko: '돗자리 펴기', ja: 'レジャーシートを広げる', zh: '铺野餐垫', es: 'Extender la manta', id: 'Gelar tikar piknik', vi: 'Trải thảm picnic', fr: 'Étendre la nappe de pique-nique', pt: "Estender a toalha de piquenique", th: 'ปูเสื่อปิกนิก', ar: 'افرش حصيرة النزهة' },
  fold: { en: 'Fold up picnic mat', ko: '돗자리 접기', ja: 'レジャーシートをたたむ', zh: '收起野餐垫', es: 'Recoger la manta', id: 'Lipat tikar piknik', vi: 'Gấp thảm picnic', fr: 'Plier la nappe de pique-nique', pt: "Dobrar a toalha de piquenique", th: 'พับเสื่อปิกนิก', ar: 'اطوِ حصيرة النزهة' },
  lie: { en: 'Lie down', ko: '눕기', ja: '寝転ぶ', zh: '躺下', es: 'Tumbarse', id: 'Berbaring', vi: 'Nằm xuống', fr: 'S\'allonger', pt: "Deitar", th: 'นอนลง', ar: 'استلقِ' },
  sit: { en: 'Sit on the mat', ko: '돗자리에 앉기', ja: 'シートに座る', zh: '坐在垫子上', es: 'Sentarse en la manta', id: 'Duduk di tikar', vi: 'Ngồi trên thảm', fr: 'S\'asseoir sur la nappe', pt: "Sentar na toalha", th: 'นั่งบนเสื่อ', ar: 'اجلس على الحصيرة' },
  spreadDone: { en: 'Mat spread! Up to four people can lie or sit on it. 🧺', ko: '돗자리를 폈어요! 네 명까지 눕거나 앉을 수 있어요. 🧺', ja: 'シートを広げました！4人まで寝転んだり座ったりできます。🧺', zh: '野餐垫铺好了！最多可以躺或坐四个人。🧺' },
  lawn: { en: 'Spread it on an open patch of green grass.', ko: '초록 잔디의 빈 곳에 펴 주세요.', ja: '緑の芝生の空いている所に広げてね。', zh: '请铺在空着的绿色草地上。' },
  taken: { en: 'Someone\'s mat is already there. Try a free spot.', ko: '이미 다른 사람의 돗자리가 있어요. 빈 곳을 찾아 보세요.', ja: 'そこには誰かのシートがあります。空いている所を探してね。', zh: '那里已经有别人的野餐垫了，换个空地吧。' },
  folded: { en: 'Mat folded back into your bag.', ko: '돗자리를 접어서 가방에 넣었어요.', ja: 'シートをたたんでバッグに入れました。', zh: '野餐垫已收回包里。' },
  bumped: { en: 'Someone spread a mat there just before you, so yours went back in the bag.', ko: '방금 다른 사람이 먼저 그 자리에 돗자리를 폈어요. 내 돗자리는 가방에 다시 넣었어요.', ja: '直前に誰かがそこに広げたので、シートはバッグに戻しました。', zh: '有人刚刚先在那里铺了垫子，你的已放回包里。' },
  // A mat left alone too long, or far behind (matLost): folded back into the bag.
  lost: [
    { en: 'You left your picnic mat alone too long, so it was folded back into your bag. 🧺', ko: '돗자리를 너무 오래 비워 둬서 접어서 가방에 넣었어요. 🧺', ja: 'シートを長く放っておいたので、たたんでバッグに戻しました。🧺', zh: '野餐垫放太久没人管，已经叠好放回包里了。🧺' },
    { en: 'The park keeper folded up your empty picnic mat and put it back in your bag. 🧹', ko: '공원 관리인이 빈 돗자리를 접어서 가방에 돌려줬어요. 🧹', ja: '公園の管理人さんが空いたシートをたたんで、バッグに戻してくれました。🧹', zh: '公园管理员把你空着的野餐垫叠好，放回你的包里了。🧹' },
  ],
  have: { en: 'You already have a picnic mat in your bag.', ko: '가방에 이미 돗자리가 있어요.', ja: 'もうバッグにレジャーシートがあります。', zh: '包里已经有野餐垫了。' },
};

// In the bag, or taken out and held in the hand (holding takes it out of the bag).
const isMat = (e) => e?.kind === 'gift' && e.g === 'mat';
export const hasMat = (bag, held = null) => isMat(held) || bag.list().some(isMat);

/**
 * game: { interior, mode, seated, me, others, bag, held, shop, myId } as
 * getters, plus standUp(), dropHeld(), resendState() and clearAction(). street: the street's park
 * lawns as a place like the park interior ({ scene, lawns, colliders, seats,
 * blocked }), or null.
 */
export function createPicnic(game, street = null) {
  let mine = null; // { x, z, c } while my mat is spread
  let food = []; // dishes on my mat: [{ g, m }] (they stay in the bag)
  let lastUsed = 0; // when I was last by my mat (it goes if left alone, see matLost)
  let room = null; // the park interior the mats belong to
  let baseSeats = null; // the park's own seats (benches, tables)
  const drawn = new Map(); // owner id -> { key, mesh, mat }

  function reset() {
    // (the street's seats stay around: put back the ones that aren't mats)
    if (room && baseSeats) { room.seats.length = 0; room.seats.push(...baseSeats); }
    for (const d of drawn.values()) d.mesh.removeFromParent();
    drawn.clear();
    mine = null;
    food = [];
    room = null;
    baseSeats = null;
  }

  // Mats in the park right now: mine and everyone else's.
  function mats() {
    const out = [];
    if (mine) out.push({ id: game.myId, m: mine, f: food, me: true });
    // (an open-air park's people are on the street's network: only the mats in this park, st.mp)
    const here = game.mode === 'store' && game.interior?.store?.open ? game.interior.store.id : null;
    for (const [id, p] of game.others.players) {
      const m = !p.hidden && (p.target?.mp || null) === here && parseMat(p.target?.mt, room?.lawns);
      if (m) out.push({ id, m, f: parseFood(p.target?.mf), name: p.name });
    }
    return out;
  }

  // How upgraded dishes look (+5 and up): downloaded the first time one is on a mat.
  let tier = null, tierLoading = false;
  function loadTier() {
    if (tierLoading) return;
    tierLoading = true;
    import('../core/dish-tier.js').then((m) => { tier = m; tick(); }).catch(() => { tierLoading = false; });
  }

  function tick() {
    tier?.tickDishes(performance.now() / 1000); // (an upgraded dish's effects)
    const it = game.mode === 'store' ? (game.interior?.lawns ? game.interior : null) : game.mode === 'street' ? street : null;
    if (it !== room) { reset(); room = it; baseSeats = it ? it.seats.slice() : null; if (!it) return; }
    if (!room) return;
    if (mine) {
      const p = game.me.root.position, now = Date.now();
      if (Math.hypot(p.x - mine.x, p.z - mine.z) < MAT_NEAR) lastUsed = now;
      if (matLost(mine, p.x, p.z, lastUsed, now)) { lose(); return tick(); }
    }
    const all = mats();
    // Two mats spread on the same spot at once: the lower id keeps it.
    if (mine && all.some((o) => o.id !== game.myId && matsOverlap(mine, o.m) && !keepsMat(game.myId, o.id))) {
      fold(true);
      return tick();
    }
    let changed = false;
    const seen = new Set();
    for (const { id, m, f, name } of all) {
      seen.add(id);
      if (!tier && needsTier(f)) loadTier();
      const key = encodeMat(m) + '|' + encodeFood(f) + (tier && needsTier(f) ? '|t' : '');
      const d = drawn.get(id);
      if (d) { d.food = f; d.name = name; }
      if (d?.key === key) continue;
      d?.mesh.removeFromParent();
      const mesh = makeMat(m.c);
      if (f.length) mesh.add(makeFood(f, tier)); // (in the mat's own space: it turns with it)
      mesh.position.set(m.x, room === street ? 0.012 : 0, m.z); // (on the street a little up, over Seoul Plaza's drawn lawn)
      mesh.rotation.y = matAngle(m); // the way its owner faced (square with a lawn laid at an angle)
      room.scene.add(mesh);
      drawn.set(id, { key, mesh, mat: m, food: f, name, me: id === game.myId });
      changed = true;
    }
    for (const [id, d] of drawn) if (!seen.has(id)) { d.mesh.removeFromParent(); drawn.delete(id); changed = true; }
    if (changed) {
      room.seats.length = 0;
      room.seats.push(...baseSeats);
      for (const d of drawn.values()) room.seats.push(...matSpots(d.mat).map((q) => (room === street ? { ...q, street: true } : q)));
      // Lying on a mat that's just been folded away: get up.
      const s = game.seated;
      if (s?.mat && !room.seats.some((q) => q.mat && Math.hypot(q.x - s.x, q.z - s.z) < 0.05)) game.standUp();
    }
  }

  // The mat just in front of me, lying the way I face (sit facing where you
  // looked), square with the lawn under it.
  function matAhead(p) {
    const ry = game.me.root.rotation.y, at = matInFront(p.x, p.z, ry);
    const a = lawnAngle(at.x, at.z, room.lawns), d = matDir(ry, a);
    return { ...at, ...(d ? { d } : {}), ...(a ? { a } : {}) };
  }

  function spread() {
    const p = game.me.root.position;
    const prize = [game.held, ...game.bag.list()].find((e) => isMat(e) && e.c >= MAT_COLORS.length); // (a fireworks mat: the Lv 50 reward, game/level-prize.js)
    const m = { ...matAhead(p), c: prize ? prize.c : Math.floor(Math.random() * MAT_COLORS.length) };
    const why = canSpread(m, { lawns: room.lawns, colliders: room.colliders, mats: mats().map((o) => o.m), blocked: room.blocked });
    if (why !== 'ok') { game.shop.toast(L(MAT_TEXT[why])); return; }
    mine = m;
    lastUsed = Date.now();
    game.me.play?.('cheer');
    game.shop.toast(L(MAT_TEXT.spreadDone));
    did('picnic');
    game.resendState();
    game.clearAction();
    tick();
  }

  function fold(bumped = false) {
    if (!mine) return;
    mine = null;
    food = [];
    game.shop.toast(L(bumped ? MAT_TEXT.bumped : MAT_TEXT.folded));
    game.resendState();
    game.clearAction();
  }

  // Left alone too long or far behind: folded up, back in the bag (it never left it).
  function lose() {
    mine = null;
    food = [];
    const lines = MAT_TEXT.lost;
    game.shop.toast(L(lines[Math.floor(Math.random() * lines.length)]));
    game.resendState();
    game.clearAction();
  }

  // The action-button choice for the mat, or null: spread it (on the lawn,
  // with one in the bag) or fold it up (standing by your own mat).
  function action(p) {
    if (!room || game.seated) return null;
    if (mine) {
      const near = Math.abs(p.x - mine.x) < 2.2 && Math.abs(p.z - mine.z) < 1.9;
      return near ? { key: 'mat-fold', label: '🧺 ' + L(MAT_TEXT.fold), run: () => fold() } : null;
    }
    if (!hasMat(game.bag, game.held)) return null;
    // Only where it fits: open grass, clear of trees, benches and other mats
    // (standing on someone's mat you get "Lie down" instead).
    const ahead = { ...matAhead(p), c: 0 };
    if (canSpread(ahead, { lawns: room.lawns, colliders: room.colliders, mats: mats().map((o) => o.m), blocked: room.blocked }) !== 'ok') return null;
    return { key: 'mat-spread', label: '🧺 ' + L(MAT_TEXT.spread), run: () => spread() };
  }

  // Set the next dish from the bag out on my mat, or take them all back.
  function putFood() {
    const d = mine && nextDish(game.bag.list(), food);
    if (!d) return;
    food = [...food, d];
    game.me.play?.('cheer');
    game.shop.toast(t('matFood.putDone', { dish: dishName(d) }));
    game.resendState();
    game.clearAction();
    tick();
  }
  function takeFood() {
    if (!food.length) return;
    food = [];
    game.shop.toast(t('matFood.offDone'));
    game.resendState();
    game.clearAction();
    tick();
  }
  const dishName = (d) => t('matFood.d.' + d.g) + (d.lv ? ' +' + d.lv : '') + (MEDAL_ICON[d.m] ? ' ' + MEDAL_ICON[d.m] : '');
  const onMat = (p, m) => Math.hypot(p.x - m.x, p.z - m.z) < 2.4;

  // The extra choices by a mat with food: set out / take back dishes (my
  // mat), or look at what's on someone else's.
  function foodActions(p) {
    if (!room) return [];
    const out = [];
    if (mine && onMat(p, mine)) {
      if (nextDish(game.bag.list(), food)) out.push({ key: 'mat-food', label: '🍱 ' + t('matFood.put'), run: putFood });
      if (food.length) out.push({ key: 'mat-food-off', label: '🧺 ' + t('matFood.off'), run: takeFood });
    }
    let best = null, bestD = 2.4;
    for (const d of drawn.values()) {
      if (d.me || !d.food?.length) continue;
      const dd = Math.hypot(p.x - d.mat.x, p.z - d.mat.z);
      if (dd < bestD) { best = d; bestD = dd; }
    }
    if (best) {
      const list = best.food.map(dishName).join(', ');
      out.push({ key: 'mat-food-look', label: '👀 ' + t('matFood.look'), run: () => game.shop.toast(best.name ? t('matFood.picnic', { name: best.name, list }) : list) });
    }
    return out;
  }

  return {
    tick, action, fold, foodActions,
    // For our state: "x,z,c" while our mat is spread.
    get sync() { return mine && room ? encodeMat(mine) : null; },
    // For our state: the dishes on our spread mat ("kimbap.g,kimchi.s").
    get foodSync() { return mine && room && food.length ? encodeFood(food) : null; },
    get mine() { return mine; },
    // The picnic lawn we're on (Han River park, Seoul Forest), or null.
    get room() { return room; },
    // If the mat leaves the bag (sold, given away), it can't stay spread.
    // (and a dish eaten, sold or given away leaves the mat)
    checkBag() {
      if (mine && !hasMat(game.bag, game.held)) { fold(); return; }
      const keep = foodInBag(food, game.bag.list());
      if (keep.length !== food.length) { food = keep; game.resendState(); }
    },
  };
}
