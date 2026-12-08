// Friends and friend chat. Unlike public chat, friend messages are kept (on
// the server, see supabase/006_friends.sql), so a talk with a friend reads
// like a phone messenger: open it later and the conversation is still there.
//
// Two backends with the same interface:
//   SupabaseFriends — the real one, for a signed-in account.
//   LocalFriends    — tabs of this browser only (local play and tests).
//
// Interface (all async unless noted):
//   list()               → { friends, incoming, outgoing } (each [{ uid, name }]) or { error }
//   add(name)            → 'friends' | 'requested' | 'notfound' | 'self' | 'full' | 'signin' | 'missing' | 'network'
//   accept(uid)          → 'friends' | 'none' | 'missing' | 'network'
//   remove(uid)          → 'ok' | 'missing' | 'network'
//   history(key)         → [message] oldest first, or { error }    key = a friend's uid, or ALL
//   send(key, body)      → { message } or { error: 'chat' | 'notfriend' | 'nofriends' | 'empty' | 'rate' | 'missing' | 'network' }
//   watch(onMessage, onChange) → stop()   (sync) live messages and friend-list changes
//   myFace()             → a FACES key, ME, null (not picked) or { error }
//   setFace(key, look)   → 'ok' | 'invalid' | 'signin' | 'missing' | 'network'   (look: for ME only)
//   report(uid)          → 'ok' | 'invalid' | 'rate' | 'signin' | 'missing' | 'network'
//   myStatus()           → my status message, null or { error }
//   setStatus(text)      → 'ok' | 'long' | 'chat' | 'rate' | 'signin' | 'missing' | 'network'   ('' clears it)
// list() rows also carry status (when they wrote one).
// list() rows also carry face (a FACES key, ME or null) and, for ME, look.
// A message is { id, from, to, name, body, at }; to = null means "All friends".

export const ALL = 'all'; // the "All friends" conversation
export const MAX_BODY = 200;
export const STATUS_MAX = 20; // a status message's length (supabase/112_status_messages.sql)
export const cleanStatus = (s) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim()].slice(0, STATUS_MAX).join('');
const statusOf = (s) => (typeof s === 'string' && s.trim() ? { status: cleanStatus(s) } : {});

// Profile faces: each player picks one (free) and friends see it in the
// friend list and beside their messages. The keys are what the server keeps
// (supabase/110_profile_faces.sql allows exactly these).
export const FACES = {
  smile: '😀', cool: '😎', love: '🥰', sleepy: '😴', cat: '😺', dog: '🐶', rabbit: '🐰', bear: '🐻',
  chicken: '🍗', coffee: '☕', berry: '🍓', ade: '🥤', flower: '🌸', star: '⭐', ghost: '👻', robot: '🤖',
};
export const NO_FACE = '🙂';
// ME: my own character's head, drawn by each friend's game from my look
// (game/face-portrait.js); its emoji stands in until it is drawn.
export const ME = 'me';
export const faceOf = (key) => (Object.hasOwn(FACES, key) ? FACES[key] : NO_FACE);
const faceKey = (k) => (k === ME || Object.hasOwn(FACES, k) ? k : null);
const lookOk = (l) => !!l && typeof l === 'object' && !Array.isArray(l) && JSON.stringify(l).length <= 2000;
// A list row's face fields: { face } and, for ME with a look, { look }.
function faceFields(face, look) {
  const f = faceKey(face);
  if (!f) return {};
  return f === ME ? (lookOk(look) ? { face: f, look } : {}) : { face: f };
}

// Which conversation a message belongs to, seen from me.
export function convKey(m, me) {
  if (!m.to) return ALL;
  return m.from === me ? m.to : m.from;
}

export function cleanBody(s) {
  return String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, MAX_BODY);
}

// Where someone is from me, as the screen sees it: { m, dir } with m in whole
// metres and dir 'near' (a few steps), 'ahead', 'right', 'behind' or 'left'.
// forward: the camera's facing on the ground (x, z), need not be unit length.
export function whereIs(from, to, forward) {
  const vx = to.x - from.x, vz = to.z - from.z;
  const m = Math.round(Math.hypot(vx, vz));
  if (m < 4) return { m, dir: 'near' };
  const fl = Math.hypot(forward.x, forward.z) || 1;
  const fx = forward.x / fl, fz = forward.z / fl;
  const a = vx * fx + vz * fz; // along the view
  const b = vx * -fz + vz * fx; // to the right (three.js: looking down -z, right is +x)
  if (a >= Math.abs(b)) return { m, dir: 'ahead' };
  if (a <= -Math.abs(b)) return { m, dir: 'behind' };
  return { m, dir: b > 0 ? 'right' : 'left' };
}

// Which friend request the on-screen card asks about: the oldest one I
// haven't put off ("Later"), and how many more are waiting behind it.
// incoming: [{ uid, name }] as list() gives it; skipped: a Set of uids.
export function nextAsk(incoming, skipped = new Set()) {
  const open = (incoming || []).filter((f) => f && !skipped.has(f.uid));
  return open.length ? { ask: open[0], more: open.length - 1 } : null;
}

// Conversations held in memory: merges history and live messages without
// doubles, and counts what I haven't read. readMarks: { key: last read id }
// (kept by the caller so it survives a reload).
export class Inbox {
  constructor(me, readMarks = {}) {
    this.me = me;
    this.read = { ...readMarks };
    this.convs = new Map(); // key → [message] oldest first
  }
  _conv(key) {
    if (!this.convs.has(key)) this.convs.set(key, []);
    return this.convs.get(key);
  }
  // Adds messages; returns the ones that were new.
  add(msgs) {
    const fresh = [];
    for (const m of [].concat(msgs)) {
      if (!m || m.id == null) continue;
      const c = this._conv(convKey(m, this.me));
      if (c.some((x) => String(x.id) === String(m.id))) continue;
      c.push(m);
      fresh.push(m);
    }
    for (const c of this.convs.values()) c.sort((a, b) => cmpId(a.id, b.id) || Date.parse(a.at) - Date.parse(b.at));
    return fresh;
  }
  messages(key) { return this.convs.get(key) || []; }
  last(key) { const c = this.messages(key); return c[c.length - 1] || null; }
  unread(key) {
    const mark = this.read[key];
    return this.messages(key).filter((m) => m.from !== this.me && (mark == null || cmpId(m.id, mark) > 0)).length;
  }
  totalUnread() {
    let n = 0;
    for (const k of this.convs.keys()) n += this.unread(k);
    return n;
  }
  markRead(key) {
    const l = this.last(key);
    if (l) this.read[key] = l.id;
    return this.read;
  }
}

// Server ids are numbers; local ones are "l<n>". Compare either.
export function cmpId(a, b) {
  const na = Number(String(a).replace(/^l/, '')), nb = Number(String(b).replace(/^l/, ''));
  return na - nb;
}

// ---------- Supabase ----------

function errCode(error) {
  if (!error) return null;
  if (error.code === '42883' || error.code === 'PGRST202' || /does not exist|schema cache|Could not find the function/i.test(error.message || '')) return 'missing';
  return 'network';
}

export class SupabaseFriends {
  constructor(client, uid) {
    this.client = client;
    this.uid = uid;
    this.shared = true;
    this.missing = false;
  }
  async _rpc(fn, args) {
    try {
      const { data, error } = await this.client.rpc(fn, args);
      const e = errCode(error);
      // Not sticky: once the SQL has been run, the next call clears it.
      this.missing = e === 'missing' || (this.missing && !!e);
      if (error) {
        this.lastError = `${fn}: ${error.code || ''} ${error.message || ''}`.trim();
        console.info('[friends]', this.lastError);
      }
      return e ? { error: e } : { data };
    } catch { return { error: 'network' }; }
  }
  async list() {
    const r = await this._rpc('friend_list');
    if (r.error) return { error: r.error };
    const out = { friends: [], incoming: [], outgoing: [] };
    for (const row of r.data || []) {
      const k = row.state === 'friend' ? 'friends' : row.state;
      out[k]?.push({ uid: row.user_id, name: row.name, ...faceFields(row.face, row.look), ...statusOf(row.status) });
    }
    return out;
  }
  // (my_face and set_my_face come with supabase/110_profile_faces.sql.)
  async myFace() {
    const r = await this._rpc('my_face');
    return r.error ? { error: r.error } : faceKey(r.data);
  }
  async setFace(key, look = null) {
    if (!faceKey(key) || (key === ME && !lookOk(look))) return 'invalid';
    const r = await this._rpc('set_my_face', { p_face: key, p_look: key === ME ? look : null });
    return r.error || r.data || 'network';
  }
  // (my_status and set_my_status come with supabase/112_status_messages.sql.)
  async myStatus() {
    const r = await this._rpc('my_status');
    return r.error ? { error: r.error } : (typeof r.data === 'string' && r.data) || null;
  }
  async setStatus(text) {
    const s = cleanStatus(text);
    const r = await this._rpc('set_my_status', { p_status: s });
    return r.error || r.data || 'network';
  }
  // (report_player comes with supabase/111_player_reports.sql.)
  async report(uid) {
    const r = await this._rpc('report_player', { p_who: uid, p_kind: 'friend' });
    return r.error || r.data || 'network';
  }
  async add(name) {
    const r = await this._rpc('friend_add', { player_name: String(name).slice(0, 16) });
    return r.error || r.data || 'network';
  }
  async accept(uid) {
    const r = await this._rpc('friend_accept', { other: uid });
    return r.error || r.data || 'network';
  }
  async remove(uid) {
    const r = await this._rpc('friend_remove', { other: uid });
    return r.error || r.data || 'network';
  }
  async history(key) {
    const r = await this._rpc('friend_history', { other: key === ALL ? null : key, before_id: null });
    if (r.error) return { error: r.error };
    return (r.data || []).map((m) => ({ id: m.id, from: m.sender, to: m.recipient, name: m.name, body: m.body, at: m.created_at })).reverse();
  }
  async send(key, body) {
    const b = cleanBody(body);
    if (!b) return { error: 'empty' };
    const to = key === ALL ? null : key;
    const r = await this._rpc('friend_send', { to_user: to, msg: b });
    if (r.error) return { error: r.error };
    if (!r.data?.ok) return { error: r.data?.error || 'network' };
    return { message: { id: r.data.id, from: this.uid, to, name: '', body: b, at: r.data.at } };
  }
  // Which friends are in the game now (supabase/068_friends_online.sql):
  // { online: Set of uids, shown: is mine shown to them } or { error }.
  // 'missing' until that SQL is run: the game then shows no dots or switch.
  async online() {
    const r = await this._rpc('friends_online');
    if (r.error) return { error: r.error };
    return { online: new Set((r.data?.online || []).map(String)), away: new Set((r.data?.away || []).map(String)), shown: r.data?.shown !== false };
  }
  async setShown(show) {
    const r = await this._rpc('set_online_shown', { p_show: !!show });
    return r.error ? { error: r.error } : { shown: r.data !== false };
  }
  // My private channel: the server pushes new messages ('m') and friend-list
  // changes ('f'). If it can't be joined, we look for news once a minute.
  watch(onMessage, onChange) {
    let stopped = false, ch = null, poll = null;
    const startPoll = () => {
      if (poll || stopped) return;
      poll = setInterval(() => onChange({ poll: true }), 60000);
    };
    try {
      ch = this.client.channel('friend:' + this.uid, { config: { private: true } });
      ch.on('broadcast', { event: 'm' }, ({ payload: p }) => p && onMessage({ id: p.id, from: p.from, to: p.to, name: p.name, body: p.body, at: p.at }))
        .on('broadcast', { event: 'f' }, () => onChange({}))
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') startPoll();
        });
    } catch { startPoll(); }
    return () => {
      stopped = true;
      clearInterval(poll);
      if (ch) this.client.removeChannel(ch);
    };
  }
}

// ---------- This browser only ----------
// Everyone is a tab of this browser, known by the id and name it plays with.

// A friend counts as online when seen this recently (the server uses 90 s too).
export const ONLINE_MS = 90000;
const LOCAL_KEY = 'mkfriends.local'; // not "mk.": stays out of the cloud save

export class LocalFriends {
  constructor(uid, name, storage = globalThis.localStorage) {
    this.uid = uid;
    this.storage = storage;
    this.shared = false;
    this.missing = false;
    this.bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('mk-friends') : null;
    this.setName(name);
  }
  _read() {
    try {
      const s = JSON.parse(this.storage.getItem(LOCAL_KEY) || '{}');
      return { names: s.names || {}, edges: Array.isArray(s.edges) ? s.edges : [], msgs: Array.isArray(s.msgs) ? s.msgs : [], seq: s.seq || 0, seen: s.seen || {}, hidden: s.hidden || {}, away: s.away || {}, faces: s.faces || {}, looks: s.looks || {}, statuses: s.statuses || {} };
    } catch { return { names: {}, edges: [], msgs: [], seq: 0, seen: {}, hidden: {}, away: {}, faces: {}, looks: {}, statuses: {} }; }
  }
  _write(s) {
    s.msgs = s.msgs.slice(-500);
    try { this.storage.setItem(LOCAL_KEY, JSON.stringify(s)); } catch { /* storage blocked */ }
  }
  _ping(msg) { this.bc?.postMessage(msg); }
  setName(name) {
    const s = this._read();
    s.names[this.uid] = String(name || '?');
    this._write(s);
  }
  _has(s, a, b) { return s.edges.some(([x, y]) => x === a && y === b); }
  _friends(s, a, b) { return this._has(s, a, b) && this._has(s, b, a); }
  async list() {
    const s = this._read();
    const out = { friends: [], incoming: [], outgoing: [] };
    const others = new Set(s.edges.flatMap(([a, b]) => (a === this.uid ? [b] : b === this.uid ? [a] : [])));
    for (const o of others) {
      const mine = this._has(s, this.uid, o), theirs = this._has(s, o, this.uid);
      const k = mine && theirs ? 'friends' : mine ? 'outgoing' : 'incoming';
      out[k].push({ uid: o, name: s.names[o] || '?', ...faceFields(s.faces?.[o], s.looks?.[o]), ...statusOf(s.statuses?.[o]) });
    }
    return out;
  }
  async add(name) {
    const s = this._read();
    const key = (n) => String(n).toLowerCase().replace(/\s+/g, '');
    // The newest tab with that name.
    const them = Object.keys(s.names).reverse().find((u) => key(s.names[u]) === key(name));
    if (!them) return 'notfound';
    if (them === this.uid) return 'self';
    if (!this._has(s, this.uid, them)) s.edges.push([this.uid, them]);
    this._write(s);
    this._ping({ type: 'f', to: them });
    return this._friends(s, this.uid, them) ? 'friends' : 'requested';
  }
  async accept(uid) {
    const s = this._read();
    if (!this._has(s, uid, this.uid)) return 'none';
    if (!this._has(s, this.uid, uid)) s.edges.push([this.uid, uid]);
    this._write(s);
    this._ping({ type: 'f', to: uid });
    return 'friends';
  }
  async remove(uid) {
    const s = this._read();
    s.edges = s.edges.filter(([a, b]) => !((a === this.uid && b === uid) || (a === uid && b === this.uid)));
    this._write(s);
    this._ping({ type: 'f', to: uid });
    return 'ok';
  }
  async myFace() { return faceKey(this._read().faces?.[this.uid]); }
  async report(uid) { return uid && uid !== this.uid ? 'ok' : 'invalid'; } // (no operators in local play)
  async myStatus() { return this._read().statuses?.[this.uid] || null; }
  async setStatus(text) {
    const s = this._read();
    s.statuses = { ...(s.statuses || {}), [this.uid]: cleanStatus(text) || null };
    this._write(s);
    for (const o of Object.keys(s.names)) if (o !== this.uid && this._friends(s, this.uid, o)) this._ping({ type: 'f', to: o });
    return 'ok';
  }
  async setFace(key, look = null) {
    if (!faceKey(key) || (key === ME && !lookOk(look))) return 'invalid';
    const s = this._read();
    s.faces = { ...(s.faces || {}), [this.uid]: key };
    s.looks = { ...(s.looks || {}), [this.uid]: key === ME ? look : null };
    this._write(s);
    for (const o of Object.keys(s.names)) if (o !== this.uid && this._friends(s, this.uid, o)) this._ping({ type: 'f', to: o });
    return 'ok';
  }
  async history(key) {
    const s = this._read();
    return s.msgs.filter((m) => (key === ALL
      ? !m.to && (m.from === this.uid || this._friends(s, m.from, this.uid))
      : this._friends(s, this.uid, key) && ((m.from === this.uid && m.to === key) || (m.from === key && m.to === this.uid)))).slice(-50);
  }
  async send(key, body) {
    const b = cleanBody(body);
    if (!b) return { error: 'empty' };
    const s = this._read();
    const to = key === ALL ? null : key;
    const friends = Object.keys(s.names).filter((u) => this._friends(s, this.uid, u));
    if (to && !friends.includes(to)) return { error: 'notfriend' };
    if (!to && !friends.length) return { error: 'nofriends' };
    s.seq += 1;
    const message = { id: 'l' + s.seq, from: this.uid, to, name: s.names[this.uid] || '?', body: b, at: new Date().toISOString() };
    s.msgs.push(message);
    this._write(s);
    this._ping({ type: 'm', message, targets: to ? [to] : friends });
    return { message };
  }
  // Online here = this tab said so in the last 90 s (see touch()).
  touch(now = Date.now(), away = false) {
    const s = this._read();
    s.seen = { ...(s.seen || {}), [this.uid]: now };
    s.away = { ...(s.away || {}), [this.uid]: !!away };
    this._write(s);
  }
  async online(now = Date.now()) {
    this.touch(now);
    const s = this._read();
    const seen = s.seen || {}, hidden = s.hidden || {}, away = s.away || {};
    const here = Object.keys(s.names).filter((u) => u !== this.uid && this._friends(s, this.uid, u)
      && now - (seen[u] || 0) < ONLINE_MS && !hidden[u]);
    return { online: new Set(here.filter((u) => !away[u])), away: new Set(here.filter((u) => away[u])), shown: !hidden[this.uid] };
  }
  async setShown(show) {
    const s = this._read();
    s.hidden = { ...(s.hidden || {}), [this.uid]: !show };
    this._write(s);
    return { shown: !!show };
  }
  close() { this.bc?.close(); this.bc = null; }
  watch(onMessage, onChange) {
    if (!this.bc) return () => {};
    const h = ({ data: d }) => {
      if (d?.type === 'm' && d.targets?.includes(this.uid)) onMessage(d.message);
      if (d?.type === 'f' && d.to === this.uid) onChange({});
    };
    this.bc.addEventListener('message', h);
    this.touch(); // other tabs see this one as online while it plays
    const beat = setInterval(() => this.touch(), ONLINE_MS / 3);
    return () => { clearInterval(beat); this.bc?.removeEventListener('message', h); };
  }
}
