// Weekly titles and the weekly ranking board (Yozi 2026-12-06,
// supabase/103_weekly_titles.sql, core/titles.js).
// - Name tags: others' titles show once the server confirms them; mine shows
//   while I hold it, and comes off by itself when the week is over.
// - 🏆 the ranking board on the square (with the notice boards) and the
//   🏅 titles tab in the bag: their windows (ui/titles-ui.js) load on first use.
import { TitleCheck, TITLE_ICON, weekEnd, isTitle } from '../core/titles.js';
import { t } from '../core/i18n.js';

// game: { cloud, nickname (getter), myLook (getter), wear(patch), restyleMe(),
//   rerenderBag() }
export function createWeeklyTitles(game) {
  const call = async (fn) => {
    const client = game.cloud.client;
    if (!client) return null;
    const { data, error } = await Promise.race([client.rpc(fn), new Promise((r) => setTimeout(() => r({ error: 'timeout' }), 6000))]);
    if (error) return error?.code === 'PGRST202' || /does not exist|Could not find/i.test(error?.message || '') ? { status: 'missing' } : null;
    return data;
  };
  const check = new TitleCheck(() => call('title_wearers'));
  let mine = new Set(); // the titles my name holds this week
  let mineFor = null; // the name that was asked about
  let timer = 0;
  let walking = false; // walked on foot since the last location report
  let fishOff = false; // the server has no fishing count yet

  // Ask what my name holds; take a title off my look that I no longer hold.
  async function refreshMine() {
    const name = game.nickname;
    const sets = await check.load();
    if (!sets || name !== game.nickname) return;
    mine = new Set(await check.of(name));
    mineFor = name;
    const worn = game.myLook?.ttl;
    if (worn && !mine.has(worn)) game.wear({ ttl: null });
    else game.restyleMe();
    game.rerenderBag?.();
    clearTimeout(timer);
    timer = setTimeout(() => { check.forget(); refreshMine(); }, Math.min(2 ** 31 - 1, weekEnd(Date.now()) - Date.now() + 5000));
  }

  let kit = null;
  const loadKit = () => (kit ||= import('../ui/titles-ui.js').then((m) => new m.TitlesUI({
    board: () => call('title_board'),
    mine: () => mine,
    worn: () => game.myLook?.ttl || null,
    name: () => game.nickname,
    wear: (id) => { game.wear({ ttl: id && mine.has(id) ? id : null }); },
    rerenderBag: () => game.rerenderBag?.(),
    titleText,
  }), (e) => { kit = null; throw e; }));
  let ui = null;

  function titleText(id) { return isTitle(id) ? TITLE_ICON[id] + ' ' + t('title.' + id) : null; }

  return {
    // (name, id) → Promise<boolean>, for others' name tags (core/players.js)
    titleOf: (name, id) => check.has(name, id),
    // My tag's title line now, or null.
    myTitle: (look) => (look?.ttl && mine.has(look.ttl) && mineFor === game.nickname ? titleText(look.ttl) : null),
    titleText,
    // Once the game is up, and after a rename.
    start: () => { refreshMine().catch(() => {}); },
    // 🏆 at the ranking board.
    openBoard: () => loadKit().then((k) => { ui = k; k.showBoard(); refreshMine().catch(() => {}); }, () => {}),
    // The bag's 🏅 tab: { nodes, count }.
    bagTab: () => {
      if (ui) return ui.bagTab();
      loadKit().then((k) => { ui = k; game.rerenderBag?.(); }, () => {});
      const p = document.createElement('p');
      p.className = 'fine';
      p.textContent = '…';
      return { nodes: [p], count: mine.size };
    },
    get count() { return mine.size; },
    walk: () => { walking = true; },
    walked: () => walking,
    reported: () => { walking = false; }, // (a location report went with it)
    // A fish I kept: counts toward 취미는 낚시 and (★3+) 낚시꾼. The server
    // only checks the time since the last one (104_weekly_titles_more.sql).
    landed: (rarity, auto = false) => {
      const client = game.cloud.client;
      if (!client || fishOff) return;
      Promise.resolve(client.rpc('title_fish_landed', { p_rarity: rarity, p_auto: !!auto })).then(({ error } = {}) => {
        if (error && (error.code === 'PGRST202' || /does not exist|Could not find/i.test(error.message || ''))) fishOff = true; // (SQL 104 not run yet)
      }, () => {});
    },
    ui: { get open() { return !!ui?.open; }, close() { ui?.close(); } },
  };
}
