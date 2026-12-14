// Daily check-in (core/daily.js) and the day's missions: today's five
// people (game/today-people.js).
import { Daily, REWARD, checkInPay } from '../core/daily.js';
import { t } from '../core/i18n.js';
import { placeClosed } from './live-stage.js';

export function createDaily(game) {
  const { $, npcs, storefronts, wallet } = game;
  game.daily = new Daily(wallet, {
    npcs: npcs.list.map((o) => o.name), // one person each (data/npc-names.js)
    stores: storefronts.items.map((i) => i.store).filter((st) => st.category !== 'home' && !placeClosed(st)), // (a closed place: game/live-stage.js)
  }, undefined, { quiet: true });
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
    // The day's missions: today's five people (game/today-people.js, which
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
    $('daily-dot').hidden = !game.daily.hasNews();
  }
  const api = { renderDaily, people: null };
  return api;
}
