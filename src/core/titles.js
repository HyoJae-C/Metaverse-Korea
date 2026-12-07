// Weekly titles (주간 칭호, supabase/103_weekly_titles.sql): a line over the
// name tag, earned in one week (Wednesday 06:00 to Wednesday 06:00, Korean
// time) and worn the whole week after. Kings are one player a week (the
// week's number one); goals (모범생, 땀나는 발바닥, 특급 일처리, 취미는 낚시, 낚시꾼) anyone who reaches them.
// This file is the small part every player needs (others' name tags); the
// ranking board and the titles tab are game/weekly-titles.js, loaded on use.
// Kept free of DOM code at import time so it can be unit-tested.

export const TITLE_IDS = ['job', 'delivery', 'saver', 'rich', 'fund', 'bike', 'student', 'walk', 'errand', 'hobby', 'angler'];
export const TITLE_ICON = { job: '💼', delivery: '🛵', saver: '🐷', rich: '💰', fund: '📈', bike: '🚲', student: '📚', walk: '🦶', errand: '⚡', hobby: '🎣', angler: '🐟' };
export const isTitle = (id) => TITLE_IDS.includes(id);
// The words: i18n key 'title.<id>' (core/i18n.js t()).

// The same name for comparing, as the server's name_key (003_names.sql).
export const nameKey = (n) => String(n ?? '').replace(/\s+/g, '').toLowerCase();

const KST = 9 * 3600e3, DAY = 86400e3, WEEK = 7 * DAY;
// When the week holding ms began (the last Wednesday 06:00 Korean time).
export function weekStart(ms) {
  const k = ms + KST - 6 * 3600e3; // Korean clock, the day starting at 06:00
  const day = Math.floor(k / DAY);
  const dow = (day + 4) % 7; // 1970-01-01 was a Thursday (4); Sunday = 0
  return (day - ((dow + 4) % 7)) * DAY + 6 * 3600e3 - KST;
}
export const weekEnd = (ms) => weekStart(ms) + WEEK;

// Who may wear which title this week: asked of the server once, again when
// the week turns, and at most every 10 minutes when asked again. A name tag
// shows a title only once the server has said that name has it, so copying
// the look doesn't give anyone a title.
// rpc() → Promise<{ status, until, job: [names], delivery, student }>
export class TitleCheck {
  constructor(rpc, now = () => Date.now()) {
    this.rpc = rpc;
    this.now = now;
    this.got = null; // { until, at, sets: { id: Set(nameKey) } }
    this.asking = null;
  }
  // → Promise<{ id: Set } | null> (null: the server can't say)
  load() {
    const t = this.now();
    if (this.got && t < this.got.until && t - this.got.at < 600e3) return Promise.resolve(this.got.sets);
    this.asking ||= Promise.resolve().then(() => this.rpc()).then((d) => {
      this.asking = null;
      if (d?.status !== 'ok') return this.got?.sets || null;
      const sets = {};
      for (const id of TITLE_IDS) sets[id] = new Set((Array.isArray(d[id]) ? d[id] : []).map(nameKey));
      this.got = { until: Number(d.until) || weekEnd(t), at: t, sets };
      return sets;
    }, () => { this.asking = null; return this.got?.sets || null; });
    return this.asking;
  }
  // → Promise<boolean>: may this name wear title id now?
  async has(name, id) {
    if (!isTitle(id)) return false;
    const sets = await this.load();
    return !!sets?.[id]?.has(nameKey(name));
  }
  // → Promise<string[]>: the titles this name may wear now.
  async of(name) {
    const sets = await this.load();
    return sets ? TITLE_IDS.filter((id) => sets[id].has(nameKey(name))) : [];
  }
  forget() { this.got = null; }
}
