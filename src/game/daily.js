// Daily check-in (core/daily.js) and the day's missions: today's
// people (game/today-people.js).
import { Daily, REWARD, checkInPay } from '../core/daily.js';
import { t } from '../core/i18n.js';
import { placeClosed } from './live-stage.js';

export const REGULAR_LV = 45; // (the server checks too: supabase/166_regular_errands.sql)

export function createDaily(game) {
  const { $, npcs, storefronts, wallet } = game;
  game.daily = new Daily(wallet, {
    npcs: npcs.list.map((o) => o.name), // one person each (data/npc-names.js)
    stores: storefronts.items.filter((i) => !i.alt).map((i) => i.store).filter((st) => st.category !== 'home' && !placeClosed(st)), // (a closed place: game/live-stage.js)
  }, undefined, { quiet: true });
  // Ask the server which of today's check-in and missions it already paid
  // (another device, or this device's save was behind), so the card never
  // offers them again. Resolves true when it could ask. Never throws.
  async function syncFromServer(timeoutMs = 4000) {
    const client = wallet.client, uid = wallet.s?.uid;
    if (!client || !uid) return false;
    const ids = game.daily.paidIds();
    const ask = client.from('coin_ledger').select('op_id').eq('user_id', uid).in('op_id', [ids.checkIn, ...ids.missions]);
    let res;
    try { res = await Promise.race([ask, new Promise((r) => setTimeout(() => r({ error: 'timeout' }), timeoutMs))]); } catch (e) { res = { error: e }; }
    if (res?.error || !Array.isArray(res?.data)) return false;
    game.daily.fromServer(new Set(res.data.map((row) => String(row.op_id))));
    return true;
  }
  function renderDaily() {
    const wd = game.daily.weekDay(), done = game.daily.checkedInToday();
    $('daily-week').replaceChildren(...Array.from({ length: 7 }, (_, i) => {
      const el = document.createElement('span');
      const day = i + 1;
      el.textContent = day === 7 ? '🎁' : String(day);
      if (day === 7) el.classList.add('big');
      if (day < wd || (day === wd && done)) el.classList.add('on');
      if (day === wd) el.classList.add('today');
      return el;
    }));
    const btn = $('checkin-btn');
    btn.disabled = done;
    btn.textContent = done ? t('daily.done') : t('daily.checkIn', { n: checkInPay(wd) });
    $('daily-streak').textContent = t('daily.streak', { n: done ? game.daily.streak : Math.max(0, wd - 1), w: REWARD.week });
    // The day's missions: today's people (game/today-people.js, which
    // arrives a moment after the game starts; `people` is set then).
    const people = api.people;
    if (people) {
      $('daily-missions-title').textContent = people.title();
      people.renderList($('daily-missions'), $('daily-bonus'), $('daily-count'));
    } else {
      $('daily-missions').replaceChildren();
      $('daily-count').textContent = '';
      $('daily-bonus').textContent = '';
    }
    // 단골 부탁 from Lv 45 (game/regular-errands.js, loaded the first time).
    if ((game.level?.() || 0) >= REGULAR_LV) import('./regular-errands.js').then((m) => m.renderRegular($('regular-sub'), $('regular-list'))).catch(() => {});
    else { $('regular-sub').hidden = true; $('regular-list').hidden = true; }
    $('daily-dot').hidden = !game.daily.hasNews();
  }
  const api = { renderDaily, syncFromServer, people: null };
  return api;
}
