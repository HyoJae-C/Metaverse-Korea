// Weekly titles (주간 칭호, supabase/103_weekly_titles.sql): a line over the
// name tag, earned in one week (Wednesday 06:00 to Wednesday 06:00, Korean
// time) and worn the whole week after. Kings are one player a week (the
// week's number one); goals (모범생, 땀나는 발바닥, 특급 일처리, 취미는 낚시, 낚시꾼) anyone who reaches them.
// This file is the small part every player needs (others' name tags); the
// ranking board and the titles tab are game/weekly-titles.js, loaded on use.
// Kept free of DOM code at import time so it can be unit-tested.

// 'santa' (산타를 믿는 사람) is not weekly: everyone who found Santa at
// Christmas 2026 (game/santa-hunt.js) keeps it for good (supabase/211).
export const TITLE_IDS = ['job', 'delivery', 'saver', 'rich', 'fund', 'bike', 'student', 'walk', 'errand', 'hobby', 'angler', 'santa', 'circle'];
export const TITLE_ICON = { job: '💼', delivery: '🛵', saver: '🐷', rich: '💰', fund: '📈', bike: '🚲', student: '📚', walk: '🦶', errand: '⚡', hobby: '🎣', angler: '🐟', santa: '🎅', circle: '❄️' };
export const FOREVER = ['santa', 'circle']; // 'circle': crossed the Arctic Circle at Rovaniemi (game/arctic.js, supabase/213)
export const isTitle = (id) => TITLE_IDS.includes(id);
// Kings go to the week's top three (title_settings.king_n); their mark is the
// medal for their place instead of the title's own icon (Yozi 2026-12-08).
export const KING_IDS = ['job', 'delivery', 'saver', 'rich', 'fund', 'bike'];
export const MEDALS = ['🥇', '🥈', '🥉'];
export const isKing = (id) => KING_IDS.includes(id);
export const titleIcon = (id, place = 1) => (isKing(id) ? MEDALS[place - 1] || MEDALS[0] : TITLE_ICON[id]);
// The line over a name tag: { text, place } (place 2 or 3: a silver or bronze ribbon).
export const titleLine = (id, place, words) => (isTitle(id) ? { text: titleIcon(id, place) + ' ' + words, place: isKing(id) ? place || 1 : 1 } : null);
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
// rpc() → Promise<{ status, until, job: [names], delivery, …, place: { job: { name: 1–3 } } }>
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
      const places = {};
      for (const id of TITLE_IDS) {
        sets[id] = new Set((Array.isArray(d[id]) ? d[id] : []).map(nameKey));
        places[id] = new Map(Object.entries(d.place?.[id] || {}).map(([n, p]) => [nameKey(n), Number(p) || 1]));
      }
      this.got = { until: Number(d.until) || weekEnd(t), at: t, sets, places };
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
  // → Promise<number>: 0 if this name may not wear title id now, else its
  // place (1–3 for a king; 1 for a goal, or before the server said places).
  async rank(name, id) {
    if (!(await this.has(name, id))) return 0;
    return this.got?.places?.[id]?.get(nameKey(name)) || 1;
  }
  // → Promise<string[]>: the titles this name may wear now.
  async of(name) {
    const sets = await this.load();
    return sets ? TITLE_IDS.filter((id) => sets[id].has(nameKey(name))) : [];
  }
  forget() { this.got = null; }
}
