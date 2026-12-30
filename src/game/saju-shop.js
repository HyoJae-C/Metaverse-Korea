// The saju shops (Hongdae and Seongsu, one room): your birthday and hour as
// eight letters (core/saju.js), what they say of you, and the year. A part of
// the fortune panel (game/fortune.js, which hands over its tools), downloaded
// with it at the door. Not knowing the hour is fine: six letters then.
import { BRANCHES, BRANCHES_KO, STEMS, STEMS_KO, branchElement, branchOf, fourPillars, readSaju, stemElement, stemOf } from '../core/saju.js';

export const SAJU_COST = 30000; // won
const COLORS = ['#2f8a55', '#d2402f', '#c7922a', '#7d8794', '#2b4a86']; // wood, fire, earth, metal, water
const two = (n) => String(n).padStart(2, '0');
// The hours to pick: [value, text]. 0 (子) is split by midnight: 12 is its first half.
const HOURS = Array.from({ length: 13 }, (_, i) => [i, i === 0 ? '00:00–01:29' : i === 12 ? '23:30–23:59' : `${two(i * 2 - 1)}:30–${two(i * 2 + 1)}:29`]);

// k: { el, button, select, w, at, base(), won, pay, later, render, birth, save(), solar(), birthFields(parts), read, write, game, year(), yearName(y) }
export function createSaju(k) {
  const { el, button, w, at, game } = k;
  const keyOf = (s, year) => `${year}:${s.y}-${s.m}-${s.d}:${k.birth.hour ?? '-'}`;
  const pillarsOf = (s) => { const p = fourPillars(s, k.birth.hour ?? null); return [p.year, p.month, p.day, p.hour]; };
  const reading = (s) => { const list = pillarsOf(s), [year, month, day, hour] = list, y = k.year(); return { at: 'sread', list, y, r: readSaju({ year, month, day, hour }, y) }; };
  const light = (list, n) => game.interior?.sajuPillars?.show(list.map((c, i) => (i < n ? c : null)));

  function cast(view) {
    k.show({ ...view, at: 'scast', step: 0 });
    game.wave?.();
    const list = view.list.filter((c) => c != null);
    list.forEach((_, i) => k.later(900 * (i + 1), () => { light(view.list, i + 1); game.sfx.pop?.(); k.show({ ...view, at: 'scast', step: i + 1 }); }));
    k.later(900 * (list.length + 1) + 300, () => { game.sfx.reveal?.(true); k.show(view, true); });
  }
  function form(parts) {
    parts.push(el('p', 'order-hint', w('how')));
    k.birthFields(parts);
    parts.push(k.select([[-1, w('unknown')], ...HOURS], k.birth.hour ?? -1, (v) => { k.birth.hour = v < 0 ? null : v; k.render(); }, '🕐 ' + w('hour')));
    if (k.birth.hour == null) parts.push(el('p', 'fine', w('six')));
    parts.push(el('p', 'fine', k.fw('local')));
    const s = k.solar(), paid = s && (k.read().saju || []).includes(keyOf(s, k.year()));
    const row = el('div', 'order-actions');
    row.append(button('primary', paid ? '📖 ' + k.fw('mine') : `🔮 ${w('cast')} · ${k.won(SAJU_COST)}`, () => {
      if (!s) { k.render(k.fw('bad')); return; }
      k.save();
      const view = reading(s);
      if (paid) { light(view.list, 4); k.show(view, true); return; }
      k.pay(SAJU_COST, () => { const y = k.year(); k.write({ saju: [...(k.read().saju || []).filter((x) => x.startsWith(y + ':')), keyOf(s, y)].slice(-20) }); cast(view); });
    }));
    return row;
  }
  // The four pillars, hour first as they are written (right to left).
  function pillars(list, step = 4) {
    const box = el('div', 'sj-pillars');
    for (const i of [3, 2, 1, 0]) {
      const c = list[i], on = c != null && i < step, p = el('div', 'sj-pillar' + (i === 2 ? ' me' : '') + (on ? ' on' : ''));
      p.append(el('small', null, at('pillars', i)));
      for (const [ch, ko, e] of c == null ? [['–', '', 3], ['–', '', 3]] : [[STEMS[stemOf(c)], STEMS_KO[stemOf(c)], stemElement(stemOf(c))], [BRANCHES[branchOf(c)], BRANCHES_KO[branchOf(c)], branchElement(branchOf(c))]]) {
        const b = el('b', null, on || c == null ? ch : '?');
        if (on) { b.style.background = COLORS[e]; if (k.lang() === 'ko') b.append(el('i', null, ko)); }
        p.append(b);
      }
      box.append(p);
    }
    return box;
  }
  const card = (title, ...lines) => { const c = el('div', 'ft-card'); if (title) c.append(el('small', null, title)); for (const l of lines) c.append(el('p', null, l)); return c; };
  const grid = (cls, rows) => { const g = el('div', cls); for (const [name, line] of rows) g.append(el('b', null, name), el('span', null, line)); return g; };
  // The three pages of a reading: you, your life, the year.
  const PAGES = {
    me(parts, { r }) {
      parts.push(card(w('me'), at('stems', r.me)), card(w('animalTitle'), at('animals', r.animal)));
      const bars = card(w('balance')), rows = el('div', 'sj-bars');
      r.count.forEach((n, i) => { const bar = el('div'), fill = el('i'); fill.style.width = (n / 5) * 100 + '%'; fill.style.background = COLORS[i]; bar.append(fill); rows.append(el('span', null, at('elements', i)), bar, el('small', null, String(n))); });
      bars.append(rows, el('p', null, at('most', r.most)), el('p', null, at('least', r.least)));
      parts.push(bars, card(w('strengthTitle'), at('strength', r.strength)), card(w('starsTitle'), ...(r.stars.length ? r.stars : [4]).map((i) => at('stars', i))));
    },
    life(parts, { r }) {
      const areas = card(w('areasTitle')), life = card(w('lifeTitle'));
      areas.append(grid('sj-life', r.areas.map((v, i) => [at('areaNames', i), at('areas', i * 3 + v)])));
      life.append(grid('sj-life', r.life.flatMap((v, i) => (v == null ? [] : [[at('stages', i), at('life', i * 5 + v)]]))));
      parts.push(areas, card('💕 ' + w('loveTitle'), at('love', r.love)), life);
    },
    year(parts, { r, y }) {
      const name = (i, month = 'long') => new Date(Date.UTC(y, i + 1, 15)).toLocaleDateString(k.lang() === 'zht' ? 'zh-TW' : k.lang(), { month, timeZone: 'UTC' });
      const luck = r.months.map((m) => m.luck), best = luck.indexOf(Math.max(...luck)), care = luck.indexOf(Math.min(...luck));
      const months = card(w('monthsTitle')), row = el('div', 'sj-months');
      r.months.forEach((m, i) => { const c = el('div', i === best ? 'best' : i === care ? 'care' : ''), bar = el('i'); bar.style.height = m.luck * 13 + 'px'; c.append(bar, el('small', null, name(i, 'numeric'))); row.append(c); });
      months.append(row, grid('sj-tips', [['best', best], ['care', care]].map(([id, i]) => [w(id, { m: name(i) }), at('tips', r.months[i].rel)])), el('p', 'fine', w('monthsNote')));
      parts.push(card('✨ ' + w('yearTitle', { y }), at('years', r.year), at('harmony', r.harmony)), months, card('🍀 ' + w('luckyTitle'), at('lucky', r.least)));
    },
  };
  function read(parts, view) {
    const page = view.page || 'me', tabs = el('div', 'ft-tabs sj-tabs');
    for (const [id, text] of [['me', w('tabMe')], ['life', w('tabLife')], ['year', String(view.y)]]) tabs.append(button(page === id ? 'on' : '', text, () => k.show({ ...view, page: id })));
    parts.push(pillars(view.list), tabs);
    PAGES[page](parts, view);
    parts.push(el('p', 'fine', `${w('note')} ${k.fw('fun')}`));
    const row = el('div', 'order-actions');
    row.append(button('primary', '🎂 ' + k.fw('other'), () => { game.interior?.sajuPillars?.clear(); k.show({ at: 'form' }, true); }));
    return row;
  }
  return {
    title: () => '🏮 ' + w('title'),
    render(parts, view) {
      if (view.at === 'scast') { parts.push(pillars(view.list, view.step)); return null; }
      return view.at === 'sread' ? read(parts, view) : form(parts);
    },
  };
}
