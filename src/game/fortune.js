// The fortune shops: 운수대통 토정비결 in Bukchon (the year's reading by
// your lunar birthday: core/tojeong.js) and Star Match in Seongsu (how two star
// signs go together, with a friend beside you or someone on your mind:
// core/star-match.js), and the saju shops (game/saju-shop.js). Rooms: core/fortune-rooms.js; words: i18n/fortune/.
//
// Birthdays never leave the device: they are kept under a key without the
// "mk." that core/cloud-save.js copies to the account, and a friend is sent the
// star sign and a small number (0 to 4) alone. Downloaded when you walk into either shop.
import { getLanguage, localName } from '../core/i18n.js';
import { won } from '../core/money.js';
import { FIRST_YEAR, birthSeed, castTojeong, cycleHangul, cycleHanja, leapMonthOf, luckOf, lunarMonths, monthsOf, readingYear, toLunar, yearCycle } from '../core/tojeong.js';
import { SIGN_ICON, dayMark, figureOf, matchOf, signDates, signOf } from '../core/star-match.js';
import { starMsg } from '../core/star-msg.js';
import { PLACES } from '../data/star-places.js';
import './fortune.css';

export const TOJEONG_COST = 20000, STAR_COST = 10000; // won
const NEAR = 3.3, FRIEND = 2.6, ASK_MS = 90000, STEP_MS = 1300;
const KEY = 'fortune';

const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'vi', 'th', 'ar'];
const words = {}, sajuWords = {};
let createSaju = null; // (game/saju-shop.js, only in a saju shop)
async function loadWords(saju) {
  const now = getLanguage(), l = now === 'zht' ? 'zh' : now;
  await Promise.all(['en', LANGS.includes(l) ? l : 'en'].map(async (x) => { words[x] ||= (await import(`../i18n/fortune/${x}.js`)).default; if (saju) sajuWords[x] ||= (await import(`../i18n/saju/${x}.js`)).default; }));
  if (saju) ({ createSaju } = await import('./saju-shop.js'));
}
const base = () => (getLanguage() === 'zht' ? 'zh' : getLanguage());
const word = (en, mine) => localName({ en, ...(mine && { [base()]: mine }) }, getLanguage()); // (zht: made from zh there)
const from = (W) => (k, v = {}) => word(W.en[k], W[base()]?.[k]).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const list = (W) => (k, i) => word(W.en[k][i], W[base()]?.[k]?.[i]);
const w = from(words), at = list(words);

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const button = (cls, text, run) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = run; return b; };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...o })); } catch { /* storage blocked: asked again next time */ } };

// A little list to pick from. items: [[value, text]…]
function select(items, value, onPick, label) {
  const box = el('label', 'ft-select'), s = el('select');
  for (const [v, text] of items) { const o = el('option', null, text); o.value = v; s.append(o); }
  s.value = String(value);
  s.onchange = () => onPick(Number(s.value));
  box.append(el('small', null, label), s);
  return box;
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const field = (k) => { try { return new Intl.DisplayNames([getLanguage() === 'zht' ? 'zh-Hant' : getLanguage()], { type: 'dateTimeField' }).of(k); } catch { return { year: 'Year', month: 'Month', day: 'Day' }[k]; } };
const monthName = (m, lunar) => {
  const l = getLanguage();
  if (l === 'ko') return `${m}월`;
  if (['ja', 'zh', 'zht'].includes(l)) return `${m}月`;
  return lunar ? String(m) : `${m} · ${new Intl.DateTimeFormat(l === 'ar' ? 'ar-u-ca-gregory-nu-latn' : l, { month: 'short', timeZone: 'UTC' }).format(Date.UTC(2024, m - 1, 5))}`;
};
const yearName = (y) => { const c = yearCycle(y), l = getLanguage(); return l === 'ko' ? `${y} ${cycleHangul(c)}년` : ['ja', 'zh', 'zht'].includes(l) ? `${y} ${cycleHanja(c)}年` : `${y} (${cycleHanja(c)})`; };

// game: { $, interior, clerk, me, others, wallet, refreshWallet, sfx, toast,
// send(message), myName(), wave(), placeName(store id), guide(store id), stale() }
export function createFortune(game) {
  const root = el('div', 'sheet order-panel game-panel fortune');
  root.id = 'fortune-panel';
  root.hidden = true;
  game.$('tarot-panel').after(root);
  const kind = () => ({ tojeong: 'tojeong', starmatch: 'star', saju: 'saju' })[game.interior?.store?.workshop] || null;
  let view = null; // what is on the panel: { at: 'form' | 'cast' | 'read' | 'match', … }
  let asking = null; // a friend asked by us: { to, name, sign, op, timer }
  let offer = null; // a friend asking us: { from, name, sign }
  let timers = [];
  const later = (ms, f) => { timers.push(setTimeout(f, ms)); };
  const calm = () => { timers.forEach(clearTimeout); timers = []; };

  const saved = read();
  const birth = { y: 2000, m: 1, d: 1, lunar: false, leap: false, ...saved.birth };
  let star = saved.star || (saved.birth && !saved.birth.lunar ? { m: birth.m, d: birth.d } : null);
  let theirs = null; // the birthday of someone on your mind (not kept)
  const myMark = () => (star ? dayMark(star.d) : 0);
  const mySign = () => (star ? signOf(star.m, star.d) : null);

  // ---- money: ask first, then pay (the panel may change under the question)
  function pay(n, name, then) {
    if (game.wallet.coins < n) { render(w('coins', { n: won(n) })); return; }
    game.wallet.confirm(n, { name }, () => {
      if (root.hidden || !game.wallet.spend(n, { name }, { ask: false })) return; // (left the shop with the question open)
      game.refreshWallet?.();
      then(game.wallet.lastOp);
    });
  }
  const shopName = () => game.interior?.store?.name || { en: 'Fortune' };

  // ---- 토정비결
  const daysIn = () => {
    if (!birth.lunar) return new Date(Date.UTC(birth.y, birth.m, 0)).getUTCDate();
    return lunarMonths(birth.y).find((o) => o.m === birth.m && o.leap === birth.leap)?.days || 30;
  };
  const tidy = () => {
    if (!birth.lunar || leapMonthOf(birth.y) !== birth.m) birth.leap = false;
    birth.d = Math.min(birth.d, daysIn());
  };
  const lunarBirth = () => (birth.lunar ? { y: birth.y, m: birth.m, d: birth.d } : toLunar(birth.y, birth.m, birth.d));
  const thisYear = () => new Date().getFullYear();
  const paidKey = (l, year) => `${year}:${l.y}-${l.m}-${l.d}`;
  const castFor = (l) => ({ ...castTojeong(l, readingYear()), seed: birthSeed(l, readingYear()) });
  function cast(l) {
    const r = castFor(l);
    view = { at: 'cast', r, step: 0 };
    render();
    game.wave?.();
    for (const i of [1, 2, 3]) later(STEP_MS * i, () => { view.step = i; game.sfx.pop?.(); render(); });
    later(STEP_MS * 4, () => { view = { at: 'read', r }; game.sfx.reveal?.(true); render(); root.scrollTop = 0; });
  }
  // The birthday, by our calendar or the lunar one (a leap month too).
  function birthFields(parts) {
    tidy();
    const tabs = el('div', 'ft-tabs');
    for (const lunar of [false, true]) tabs.append(button(birth.lunar === lunar ? 'on' : '', w(lunar ? 'lunar' : 'solar'), () => { birth.lunar = lunar; render(); }));
    const row = el('div', 'ft-date'), set = (k) => (v) => { birth[k] = v; render(); };
    row.append(
      select(range(FIRST_YEAR, thisYear()).reverse().map((y) => [y, String(y)]), birth.y, set('y'), field('year')),
      select(range(1, 12).map((m) => [m, monthName(m, birth.lunar)]), birth.m, set('m'), field('month')),
      select(range(1, daysIn()).map((d) => [d, String(d)]), birth.d, set('d'), field('day')),
    );
    parts.push(el('h4', null, '🎂 ' + w('birthday')), tabs, row);
    if (birth.lunar && leapMonthOf(birth.y) === birth.m) {
      const leap = el('label', 'ft-leap'), box = el('input');
      box.type = 'checkbox'; box.checked = birth.leap; box.onchange = () => { birth.leap = box.checked; render(); };
      leap.append(box, ' ' + w('leap'));
      parts.push(leap);
    }
  }
  function tojeongForm(parts) {
    parts.push(el('p', 'order-hint', w('tjHow')));
    birthFields(parts);
    parts.push(el('p', 'fine', w('local')));
    const l = lunarBirth(), year = readingYear(), ok = l && Date.UTC(birth.y, birth.m - 1, birth.d) <= Date.now();
    const paid = ok && (read().paid || []).includes(paidKey(l, year));
    const row2 = el('div', 'order-actions');
    row2.append(button('primary', paid ? '📖 ' + w('mine') : `🥢 ${w('cast')} · ${won(TOJEONG_COST)}`, () => {
      if (!ok) { render(w('bad')); return; }
      write({ birth: { ...birth } });
      if (paid) { view = { at: 'read', r: castFor(l) }; render(); root.scrollTop = 0; return; }
      pay(TOJEONG_COST, shopName(), () => { write({ paid: [...(read().paid || []).filter((k) => k.startsWith(year + ':')), paidKey(l, year)].slice(-20) }); cast(l); });
    }));
    return row2;
  }
  const PARTS = [['upper', '上', 'sumU'], ['middle', '中', 'sumM'], ['lower', '下', 'sumL']];
  function sticks(r, step) {
    const box = el('div', 'ft-cast');
    PARTS.forEach(([k, ch, sum], i) => {
      const { a, b, n, r: left } = r[k], on = step > i, c = el('div', 'ft-stick' + (on ? ' on' : step === i ? ' now' : ''));
      c.append(el('small', null, ch), el('b', null, on ? String(left) : '?'));
      const how = el('p', null, `${w(sum, { a, b })} = ${a + b}`);
      how.append(el('br'), `${a + b} ÷ ${n} → ${left}`);
      if (!on) how.style.visibility = 'hidden';
      c.append(how);
      box.append(c);
    });
    return box;
  }
  function reading(parts, r) {
    const head = el('div', 'ft-code');
    head.append(el('span', null, '☰☱☲☳☴☵☶☷'[r.upper.r - 1]), el('b', null, w('code', { c: r.code })));
    parts.push(head);
    for (const [title, k, i] of [['big', 'upper', r.upper.r], ['focus', 'middle', r.middle.r], ['when', 'lower', r.lower.r]]) {
      const c = el('div', 'ft-card');
      c.append(el('small', null, w(title)), el('p', null, at(k, i - 1)));
      parts.push(c);
    }
    const months = monthsOf(r, r.seed), luck = luckOf(r.seed), list = el('div', 'ft-months');
    months.levels.forEach((v, i) => {
      const c = el('div', `ft-month l${v}` + (i + 1 === months.best ? ' best' : ''));
      c.append(el('b', null, monthName(i + 1, true)), el('span', null, `${['🌙', '⛅', '☀️'][v]} ${at('levels', v)}`), el('p', null, at('months', months.words[i])));
      list.append(c);
    });
    const lucky = el('div', 'ft-card');
    lucky.append(el('p', null, '🍀 ' + w('lucky', { c: ['🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '🟤', '⚪'][luck.color], n: luck.n, d: luck.d })));
    parts.push(lucky, el('h4', null, w('monthly')), el('p', 'ft-best', '✨ ' + w('best', { m: months.best })), list);
    const more = el('details', 'ft-how');
    more.append(el('summary', null, '🥢 ' + r.code), sticks(r, 3));
    parts.push(more, el('p', 'fine', `${w('note')} ${w('fun')}`));
    const row = el('div', 'order-actions');
    row.append(button('primary', '🎂 ' + w('other'), () => { view = { at: 'form' }; render(); }));
    return row;
  }

  // ---- 별자리 궁합
  const friend = () => { const p = game.me.root.position; return game.others.nearbyFree(p.x, p.z, FRIEND, { seated: true }).find((o) => !game.blocked(o.id, o.name)) || null; };
  function match(a, b, them, markA, markB) {
    calm();
    const m = matchOf(a, b, markA, markB);
    view = { at: 'match', a, b, them, m, lit: false };
    game.interior?.starSky?.show(a, b);
    game.sfx.heartbeat?.(3);
    render();
    root.scrollTop = 0;
    later(1500, () => { view.lit = true; game.sfx.reveal?.(true); render(); });
  }
  function ask(p) {
    const sign = mySign();
    if (sign == null || asking) return;
    pay(STAR_COST, shopName(), (op) => {
      const mark = myMark();
      asking = { to: p.id, name: p.name, sign, mark, op, timer: setTimeout(() => dropAsk(true), ASK_MS) };
      game.send(starMsg('ask', p.id, sign, mark));
      render();
    });
  }
  // Nobody joined: the money comes back.
  function dropAsk(tell) {
    if (!asking) return;
    const { name, op, timer, to } = asking;
    clearTimeout(timer);
    asking = null;
    game.send(starMsg('no', to));
    game.wallet.refund(STAR_COST, op, { name: shopName() });
    game.refreshWallet?.();
    if (tell) { if (root.hidden) game.toast(w('declined', { name })); else render(w('declined', { name })); }
  }
  // A message to us (main.js has checked the address and the block list).
  function heard(id, name, m) {
    if (m.verb === 'yes' && asking?.to === id) {
      clearTimeout(asking.timer);
      const { sign, mark } = asking;
      asking = null;
      if (kind() === 'star') { root.hidden = false; match(sign, m.sign, name, mark, m.mark); }
    } else if (m.verb === 'no') {
      if (asking?.to === id) dropAsk(true);
      if (offer?.from === id) { offer = null; if (!root.hidden) render(); }
    } else if (m.verb === 'ask') {
      if (kind() !== 'star' || offer || asking || (view?.at === 'match' && !view.lit)) { game.send(starMsg('no', id)); return; }
      offer = { from: id, name, sign: m.sign, mark: m.mark };
      game.toast('💞 ' + w('asked', { name }));
      root.hidden = false;
      view = { at: 'form' };
      render();
    }
  }
  function answer(yes) {
    const o = offer;
    offer = null;
    if (!o) return;
    game.send(starMsg(yes ? 'yes' : 'no', o.from, yes ? mySign() : null, myMark()));
    if (yes) match(mySign(), o.sign, o.name, myMark(), o.mark); else render();
  }
  // A month and a day to pick, with the sign they make. v: { m, d } or null.
  function dateRow(v, onPick) {
    const s = v || { m: 1, d: 1 }, last = (m) => new Date(Date.UTC(2024, m, 0)).getUTCDate();
    const set = (k) => (n) => { const o = { ...s, [k]: n }; o.d = Math.min(o.d, last(o.m)); onPick(o); };
    const none = v ? [] : [[0, '–']], row = el('div', 'ft-date');
    row.append(
      select([...none, ...range(1, 12).map((m) => [m, monthName(m)])], v ? s.m : 0, set('m'), field('month')),
      select([...none, ...range(1, last(s.m)).map((d) => [d, String(d)])], v ? s.d : 0, set('d'), field('day')),
    );
    const sign = v ? signOf(v.m, v.d) : null, me = el('div', 'ft-me');
    me.append(el('span', null, sign == null ? '?' : SIGN_ICON[sign] + '\uFE0E'), el('b', null, sign == null ? '' : at('signs', sign)));
    row.append(me);
    return row;
  }
  function myBirthday(parts) {
    parts.push(el('h4', null, '🎂 ' + w('birthday')), dateRow(star, (v) => { star = v; write({ star }); render(); }), el('p', 'fine', w('local')));
  }
  // ---- 사주 (game/saju-shop.js)
  let sajuGame = null;
  const saju = () => (sajuGame ||= createSaju({
    el, button, select, won, later, render, birth, birthFields, read, write, game, w: from(sajuWords), at: list(sajuWords), fw: w, lang: getLanguage, year: () => readingYear(),
    pay: (n, then) => pay(n, shopName(), then), save: () => write({ birth: { ...birth } }), show: (v, top) => { view = v; render(); if (top) root.scrollTop = 0; },
    // The birthday by our calendar (null: no such day, or not yet).
    solar() {
      const m = birth.lunar && lunarMonths(birth.y).find((o) => o.m === birth.m && o.leap === birth.leap);
      const t = birth.lunar ? (m.start + birth.d - 1) * 864e5 : Date.UTC(birth.y, birth.m - 1, birth.d), day = new Date(t);
      return t <= Date.now() ? { y: day.getUTCFullYear(), m: day.getUTCMonth() + 1, d: day.getUTCDate() } : null;
    },
  }));

  function starTabs(parts, on) {
    const tabs = el('div', 'ft-tabs');
    for (const [k, to] of [['tabMatch', 'form'], ['tabTraits', 'traits']]) tabs.append(button(on === to ? 'on' : '', w(k), () => { view = { at: to, sign: mySign() }; render(); }));
    parts.push(tabs);
  }
  // What each sign is like: free to look through, yours first.
  function traits(parts) {
    starTabs(parts, 'traits');
    const s = view.sign;
    if (s != null) {
      const c = el('div', 'ft-card ft-trait');
      c.append(sky(s), el('b', null, `${SIGN_ICON[s]}\uFE0E ${at('signs', s)} · ${signDates(s)}`), el('p', null, at('traits', s)));
      parts.push(c);
    }
    parts.push(signGrid((i) => { view.sign = i; render(); root.scrollTop = 0; }, s), el('p', 'fine', w('fun')));
  }
  function signGrid(run, on) {
    const grid = el('div', 'ft-signs');
    for (let i = 0; i < 12; i++) {
      const b = button(i === on ? 'on' : '', null, () => run(i));
      b.append(el('span', null, SIGN_ICON[i] + '\uFE0E'), el('b', null, at('signs', i)), el('small', null, signDates(i)));
      grid.append(b);
    }
    return grid;
  }
  function starForm(parts) {
    if (!asking && !offer) starTabs(parts, 'form');
    parts.push(el('p', 'order-hint', w('stHow')));
    if (asking) {
      const c = el('div', 'ft-offer');
      c.append(el('p', null, w('asking', { name: asking.name })), button('', w('cancel'), () => { dropAsk(); render(); }));
      parts.push(c);
      return;
    }
    myBirthday(parts);
    const sign = mySign();
    if (offer) {
      const c = el('div', 'ft-offer'), row = el('div', 'ft-row'), go = button('primary', '💞 ' + w('yes'), () => answer(true));
      go.disabled = sign == null;
      c.append(el('p', null, `💞 ${w('asked', { name: offer.name })} (${SIGN_ICON[offer.sign]}\uFE0E ${at('signs', offer.sign)})`));
      row.append(go, button('', w('no'), () => answer(false)));
      c.append(row, el('p', 'fine', w('signOnly')));
      parts.push(c);
      return;
    }
    const p = friend();
    if (p) {
      const b = button('primary ft-friend', `${w('withFriend', { name: p.name })} · ${won(STAR_COST)}`, () => ask(p));
      b.disabled = sign == null;
      parts.push(b, el('p', 'fine', w('signOnly')));
    } else parts.push(el('p', 'fine', '👫 ' + w('friendHint')));
    parts.push(el('h4', null, `${w('pick')} ${won(STAR_COST)}`));
    parts.push(dateRow(theirs, (v) => { theirs = v; render(); }));
    if (theirs) {
      const b = button('primary ft-friend', `✨ ${w('stOpen')} · ${won(STAR_COST)}`, () => { const o = theirs; pay(STAR_COST, shopName(), () => match(mySign(), signOf(o.m, o.d), null, myMark(), dayMark(o.d))); });
      b.disabled = sign == null;
      parts.push(b);
    }
    const grid = signGrid((i) => pay(STAR_COST, shopName(), () => match(mySign(), i, null, myMark(), 0)));
    if (sign == null) for (const b of grid.children) b.disabled = true;
    parts.push(grid);
  }
  // The two figures in the night sky, joined (or one alone).
  function sky(a, b) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 320 130');
    svg.setAttribute('class', view.lit ? 'ft-sky' : 'ft-sky on');
    const add = (tag, o) => { const e = document.createElementNS(NS, tag); for (const k of Object.keys(o)) e.setAttribute(k, o[k]); svg.append(e); };
    for (let i = 0; i < 46; i++) add('circle', { cx: (i * 73) % 320, cy: (i * 47) % 130, r: 0.5 + (i % 3) * 0.3, class: 'dust' });
    if (b != null) add('path', { d: 'M78 65 Q160 5 242 65', class: 'join' });
    (b == null ? [[a, 160]] : [[a, 78], [b, 242]]).forEach(([s, x]) => {
      const { stars, lines } = figureOf(s), px = ([u, v]) => [x + u * 96, 65 + v * 96];
      for (const [p, q] of lines) { const [x1, y1] = px(stars[p]), [x2, y2] = px(stars[q]); add('line', { x1, y1, x2, y2 }); }
      for (const p of stars) { const [cx, cy] = px(p); add('circle', { cx, cy, r: 2.6 }); }
    });
    return svg;
  }
  function matched(parts) {
    const { a, b, m, them, lit } = view;
    const names = el('div', 'ft-names');
    for (const [s, name] of [[a, w('you')], [b, them || w('them')]]) { const c = el('div'); c.append(el('small', null, name), el('b', null, `${SIGN_ICON[s]}\uFE0E ${at('signs', s)}`)); names.append(c); }
    parts.push(sky(a, b), names);
    if (!lit) { parts.push(el('p', 'ft-hush', '✨ … ✨')); return null; }
    const score = el('div', 'ft-score');
    score.append(el('b', null, `${m.total}%`), el('span', null, at('tiers', m.tier)));
    const bars = el('div', 'ft-bars');
    for (const k of ['talk', 'spark', 'trust']) { const i = el('i'), t = el('div'); i.style.width = m[k] + '%'; t.append(i); bars.append(el('span', null, w(k)), t, el('small', null, String(m[k]))); }
    parts.push(score, bars);
    for (const text of [at('apart', m.apart), at('pairs', m.pair), '💌 ' + at('tips', m.tip)]) { const c = el('div', 'ft-card'); c.append(el('p', null, text)); parts.push(c); }
    const id = PLACES[m.place], place = game.placeName(id);
    if (place) { const c = el('div', 'ft-card ft-place'); c.append(el('p', null, '📍 ' + w('place', { place })), button('', w('go'), () => { close(); game.guide(id); })); parts.push(c); }
    parts.push(el('p', 'fine', w('fun')));
    const row = el('div', 'order-actions');
    row.append(button('primary', '⭐ ' + w('again'), () => { game.interior?.starSky?.clear(); view = { at: 'form' }; render(); }));
    return row;
  }

  function render(note) {
    const k = kind();
    if (root.hidden || !k || !words.en || (k === 'saju' && !createSaju)) return;
    root.classList.toggle('star', k === 'star');
    root.classList.toggle('saju', k === 'saju');
    const x = button('sheet-x', '✕', close), parts = [x];
    x.setAttribute('aria-label', w('cancel'));
    parts.push(el('h3', null, k === 'saju' ? saju().title() : k === 'star' ? '✨ ' + w('stTitle') : '📖 ' + w('tjTitle', { y: yearName(view.r?.year || readingYear()) })));
    let actions = null;
    if (k === 'saju') actions = saju().render(parts, view);
    else if (view.at === 'cast') parts.push(sticks(view.r, view.step));
    else if (view.at === 'read') actions = reading(parts, view.r);
    else if (view.at === 'match') actions = matched(parts);
    else if (view.at === 'traits' && !offer && !asking) traits(parts);
    else if (k === 'star') starForm(parts);
    else actions = tojeongForm(parts);
    if (note) parts.push(el('p', 'order-hint claw-note', note));
    if (actions) parts.push(actions);
    const y = root.scrollTop;
    root.replaceChildren(...parts);
    root.scrollTop = y;
  }
  function show() {
    loadWords(kind() === 'saju').then(() => {
      if (!kind()) return;
      root.hidden = false;
      if (!view || view.at === 'form' || view.kind !== kind()) view = { at: 'form' };
      render();
    }, () => {});
  }
  function close() {
    calm();
    if (offer) { game.send(starMsg('no', offer.from)); offer = null; }
    dropAsk(false);
    root.hidden = true;
    view = null;
  }
  return {
    get open() { return !root.hidden; },
    show, close,
    // Walking in: the words, and the sky as it is with nobody matched.
    enter() { view = null; game.interior?.starSky?.clear(); game.interior?.sajuPillars?.clear(); loadWords(kind() === 'saju').then(() => game.stale(), () => {}); },
    heard(id, name, m) { loadWords().then(() => heard(id, name, m), () => {}); },
    // The action button: on the seats before the desk, or beside the master.
    action(p, seated) {
      const k = kind(), c = game.clerk?.ch.root.position;
      if (!k || !words.en || (k === 'saju' && !createSaju) || (seated ? !seated.fortune : !c || Math.hypot(p.x - c.x, p.z - c.z) > NEAR)) return null;
      return { key: 'fortune', label: k === 'saju' ? '🏮 ' + from(sajuWords)('open') : k === 'star' ? '✨ ' + w('stOpen') : '📖 ' + w('tjOpen'), run: () => { game.wave?.(); show(); } };
    },
    state: () => ({ view, asking: !!asking, offer, sign: mySign() }),
  };
}
