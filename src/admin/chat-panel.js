// The operator page's Chat tab, newest line on top, grouped by date, with a
// day-of-week filter. It opens on "All chat": public chat (live as it is sent,
// plus the last 90 days from the server's log, supabase/024_chat_log.sql),
// friend chat, love-lock notes and board posts (supabase/043_ops_all_chat.sql)
// and group chats (113). The "Show" menu switches to one kind. The confession
// room is never here: it sends and saves nothing.
//
// Live lines come from the same private realtime channels the games use
// ('chat:<room>', 004_chat.sql and 019_chat_names.sql). The street is one
// room; each shop or café is its own room ('<region>-<store id>'). There are
// too many shops to listen to all at once, so the page listens to the street
// always, and to a shop's room while someone is in it (from ops_where).
// Lines missed that way are still in the log.
//
// Each line has a button to stop that account chatting (ops_set_ban).

export const MAX_ROOMS = 60; // channels open at once (the street plus shops)
export const MAX_LINES = 1000; // lines kept on the page
const PLACES_MS = 10000; // how often to look where people are
const KEEP_MS = 5 * 60000; // keep listening to an emptied shop this long
const PAGE = 200; // log lines per load
const DAY_PAGES = 25; // most pages loaded back when a day of the week is picked
const SETUP = 'Run <code>supabase/024_chat_log.sql</code> once to keep chat for 90 days (only live chat shows until then).';
const ALL_SETUP = 'Run <code>supabase/043_ops_all_chat.sql</code> once in the Supabase dashboard (SQL Editor → New query → paste → Run, then <code>notify pgrst, \'reload schema\';</code>) to see friend chat, love-lock notes and board posts here.';
// The "Show" menu: which text the tab lists. 'room' is public chat (live
// and the log); the rest come from ops_all_chat.
const EMPTY_ROOM = 'No chat yet. Public chat shows up here the moment it is sent. Use "Show" for friend chat, love-lock notes and board posts.';
export const DAYS = ['일', '월', '화', '수', '목', '금', '토']; // by Date.getDay()
export const KINDS = { room: 'Public chat', friend: 'Friend chat', lock: 'Love-lock notes', board: 'Board posts', all: 'All chat', report: 'Reports', status: 'Status messages', group: 'Group chats', tree: 'Tree messages' };
const GROUP_SETUP = 'Run <code>supabase/113_group_rooms.sql</code> once in the Supabase dashboard to see group chats here (MODUTALK\'s group rooms).';
const TREE_SETUP = 'Run <code>supabase/152_square_tree_notes.sql</code> once in the Supabase dashboard to see the messages players write on the Seongsu Square tree here.';
const STATUS_SETUP = 'Run <code>supabase/112_status_messages.sql</code> once in the Supabase dashboard to see status messages here (MODUTALK\'s Friends tab).';
// What a report is about, by its place (player_reports.kind): chat reports
// say nothing more; posts and ornaments (supabase/142_report_posts.sql) say
// which, and their rows get a Hide button.
const REPORTED = { board: '📋 Free board post', tree: '🎄 Tree ornament' };
const REPORT_SETUP = 'Run <code>supabase/111_player_reports.sql</code> once in the Supabase dashboard to see reports here (🚩 Report in a friend chat; run <code>142_report_posts.sql</code> too for free-board posts and tree ornaments).';

// The rooms to listen to: the street, then shops with people in them
// (places from ops_where), most recently needed first, at most MAX_ROOMS.
export function chatRooms(region, places, kept = []) {
  const rooms = [region];
  const add = (place) => {
    if (!place || place === 'street') return;
    const r = `${region}-${place}`;
    if (!rooms.includes(r) && rooms.length < MAX_ROOMS) rooms.push(r);
  };
  for (const p of places || []) add(p);
  for (const p of kept) add(p);
  return rooms;
}

// The place a room stands for: 'street' or the store id.
export function roomPlace(region, room) {
  return room === region ? 'street' : room.startsWith(region + '-') ? room.slice(region.length + 1) : room;
}

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

// A message off the channel, cleaned for showing: { name, text } or null.
export function chatLine(payload) {
  const text = clean(payload?.t, 200);
  if (!text) return null;
  return { name: clean(payload?.n, 32) || '?', text };
}

// A country code ('JP') as its flag and code ('🇯🇵 JP'); '' for none or
// unknown ('XX'). The code is the game's guess from the time zone
// (supabase/010_countries.sql, 044_chat_90_days_country.sql).
export function countryTag(cc) {
  const c = String(cc || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(c) || c === 'XX') return '';
  return String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65)) + ' ' + c;
}

// A row of ops_chat_log as a line.
export function logLine(region, r) {
  return {
    country: countryTag(r.country),
    logId: r.id, at: Date.parse(r.at), place: roomPlace(region, r.room), id: r.net_id, uid: r.uid,
    name: clean(r.name, 32) || '?', text: clean(r.msg, 200), guest: !!r.guest, banned: !!r.banned,
  };
}

// A row of ops_all_chat (any kind) as a line. atRaw
// keeps the server's exact time for "load older".
export function allLine(region, r) {
  const kind = r.kind in KINDS ? r.kind : 'room';
  return {
    kind, ref: r.ref, at: Date.parse(r.at), atRaw: r.at, uid: r.uid, id: '', country: countryTag(r.country),
    place: kind === 'room' ? roomPlace(region, r.place || '') : String(r.place || ''),
    name: clean(r.name, 32) || '?', text: clean(r.msg, 1000), guest: !!r.guest, banned: !!r.banned,
    toUid: r.to_uid || null, toName: r.to_name == null ? null : clean(r.to_name, 32) || '?', state: r.state || '',
  };
}

// Where a line was written, for the second column.
export function placeLabel(l, describePlace = (p) => p) {
  if (l.kind === 'friend') return '👥 → ' + (l.toUid ? l.toName || '?' : 'All friends');
  if (l.kind === 'report') return '🚩 reported by ' + (l.toName || '?') + (REPORTED[l.place] ? ' · ' + REPORTED[l.place] : '');
  if (l.kind === 'status') return '💬 status message';
  if (l.kind === 'group') return '💬 ' + (l.place || '?') + (l.state === 'closed' ? ' (closed)' : '') + (l.toName ? ' · ' + l.toName : '');
  if (l.kind === 'lock') return '🔒 Love lock';
  if (l.kind === 'tree') return '🎄 Tree ornament';
  if (l.kind === 'board') return l.place === 'ask' ? '📮 Inquiry board' : '📋 Free board';
  return l.place === 'street' ? '🚶 Street' : '🏠 ' + describePlace(l.place).replace(/^In /, '');
}

// Is a live line one the log already has (same player id and words, sent
// within a few seconds)?
export function sameLine(a, b) {
  return a.id === b.id && a.text === b.text && Math.abs(a.at - b.at) < 15000;
}

// The date heading over a day's lines: '12월 25일 (금)' (the viewer's own day).
export function dayLabel(ms) {
  const d = new Date(ms);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAYS[d.getDay()]})`;
}

// The lines to list: newest first, only one day of the week if given
// (day: '0' Sunday … '6' Saturday, '' every day).
export function newestFirst(list, day = '') {
  const kept = day === '' ? [...list] : list.filter((l) => new Date(l.at).getDay() === +day);
  return kept.sort((a, b) => b.at - a.at);
}

// One page of "All chat": ops_all_chat's rows and ops_group_chat's (each
// newest first, at most `page`) as one list, oldest first. A full list may
// have more behind it, so nothing older than its oldest row is kept (the next
// page asks again from there). Returns { rows, done }.
export function mergePages(lists, page) {
  const full = lists.filter((l) => l.length >= page);
  const floor = Math.max(-Infinity, ...full.map((l) => Date.parse(l[l.length - 1].at)));
  const rows = lists.flat().filter((r) => Date.parse(r.at) >= floor).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return { rows, done: !full.length };
}

// The log's size line: { text, level } with level 'ok', 'warn' (tell Yozi
// early: the 90 days would fill more than expected) or 'alert' (the
// database is close to the free plan's 500 MB). s: ops_chat_log_size().
export const FREE_DB = 500 * 1024 * 1024;
export function sizeReport(s, now = Date.now()) {
  const mb = (b) => (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB';
  const rows = +s?.rows || 0, bytes = +s?.bytes || 0, db = +s?.db_bytes || 0;
  const days = s?.oldest ? Math.min(7, Math.max(1, (now - Date.parse(s.oldest)) / 86400000)) : 7;
  const perDay = (+s?.week || 0) / days;
  const perRow = rows ? bytes / rows : 300;
  const full = perDay * 90 * perRow; // the log once it holds 90 days at this pace
  const level = db > FREE_DB * 0.85 ? 'alert' : full > FREE_DB * 0.3 || db > FREE_DB * 0.7 ? 'warn' : 'ok';
  const text = `Chat log: ${rows.toLocaleString()} lines, ${mb(bytes)} · about ${Math.round(perDay).toLocaleString()} lines a day → about ${mb(full)} at 90 days · whole database ${mb(db)} of 500 MB (free plan)`;
  return { text, level };
}

export function createChatPanel({ client, region, $, describePlace, badge, setStatus, watch = null }) {
  const listEl = $('chatList'), filterEl = $('chatQ'), pauseEl = $('chatPause'), noteEl = $('chatNote'), kindEl = $('chatKind'), dayEl = $('chatDay');
  const channels = new Map(); // room → channel
  const lastSeen = new Map(); // place → ms it last had someone in it
  let lines = []; // public chat, oldest first: { at, place, name, text, id, uid?, logId?, banned? }
  let found = []; // the list shown instead of `lines` (oldest first): other kinds, or a public chat search
  let hasLog = false, logDone = false, open = false, unread = 0, placesTimer = 0;
  let roomDone = false; // no older public chat in the log (kept apart from logDone)
  let kind = 'all'; // the "Show" menu (KINDS)
  let searched = false; // `found` is a server search: already filtered
  let day = ''; // the day-of-week menu: '' or Date.getDay()

  const shownLines = () => (kind === 'room' && !searched ? lines : found);
  const describe = (place) => describePlace(place);
  const matches = (l) => {
    if (searched) return true; // the server already searched
    const q = filterEl.value.trim().toLowerCase();
    return !q || l.text.toLowerCase().includes(q) || l.name.toLowerCase().includes(q) || placeLabel(l, describe).toLowerCase().includes(q);
  };
  const when = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); // the date is the heading above

  async function ban(l, btn) {
    const why = prompt(`Stop ${l.name} chatting?\n\n"${l.text}"\n\nReason (optional):`, l.text.slice(0, 120));
    if (why === null) return;
    btn.disabled = true;
    let uid = l.uid;
    if (!uid) {
      const { data, error } = await client.rpc('ops_chat_owner', { net_id: l.id });
      if (error) { setStatus('Could not find the account: ' + error.message + (hasLog ? '' : ' (run supabase/024_chat_log.sql)')); btn.disabled = false; return; }
      uid = data;
    }
    if (!uid) { setStatus('This player id has no account any more.'); btn.disabled = false; return; }
    const { error } = await client.rpc('ops_set_ban', { target: uid, on_off: true, why: why || null });
    if (error) { setStatus('Could not ban: ' + error.message); btn.disabled = false; return; }
    for (const x of [...lines, ...found]) if (x.uid === uid || (l.id && x.id === l.id)) { x.uid = uid; x.banned = true; }
    setStatus(`${l.name} can't chat any more (Players tab → Unban to undo).`);
    render();
  }

  async function hideReported(l, btn) {
    btn.disabled = true;
    const on = l.state !== 'hidden';
    const { error } = await client.rpc('ops_set_reported_hidden', { report_id: l.ref, on_off: on });
    if (error) { setStatus('Could not change it: ' + error.message + (error.code === 'PGRST202' ? ' (run supabase/142_report_posts.sql)' : '')); btn.disabled = false; return; }
    l.state = on ? 'hidden' : ''; // (other reports of the same one update on the next load)
    setStatus(on ? 'Hidden from everyone.' : 'Shown again.');
    render();
  }

  async function hideTree(l, btn) {
    btn.disabled = true;
    const on = l.state !== 'hidden';
    const { error } = await client.rpc('ops_set_tree_hidden', { ornament_id: l.ref, on_off: on });
    if (error) { setStatus('Could not change the ornament: ' + error.message); btn.disabled = false; return; }
    l.state = on ? 'hidden' : '';
    setStatus(on ? 'Ornament taken off the tree.' : 'Ornament back on the tree.');
    render();
  }

  async function hideLock(l, btn) {
    btn.disabled = true;
    const on = l.state !== 'hidden';
    const { error } = await client.rpc('ops_set_lock_hidden', { lock_id: l.ref, on_off: on });
    if (error) { setStatus('Could not change the note: ' + error.message); btn.disabled = false; return; }
    l.state = on ? 'hidden' : '';
    setStatus(on ? 'Love-lock note hidden from the wall.' : 'Love-lock note shown again.');
    render();
  }

  function row(l) {
    const tr = document.createElement('tr');
    const cell = (text, cls) => { const td = document.createElement('td'); if (cls) td.className = cls; td.textContent = text; tr.append(td); return td; };
    cell(when(l.at), 'muted');
    cell(placeLabel(l, describe));
    const who = cell(l.name, 'who');
    if (l.country) who.append(' ', Object.assign(document.createElement('span'), { className: 'muted', textContent: l.country, title: 'Country the player last played from (guessed from the time zone)' }));
    if (l.guest) who.append(' ', Object.assign(document.createElement('span'), { className: 'tag', textContent: 'guest' }));
    const said = cell(l.text);
    if (l.state) said.prepend(Object.assign(document.createElement('span'), { className: 'tag', textContent: l.state }), ' ');
    const act = cell('', 'act');
    if (l.kind === 'status' && l.state === 'now') {
      const c = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Clear', title: 'Take this status message down' });
      c.onclick = async () => {
        c.disabled = true;
        const { error } = await client.rpc('ops_clear_status', { target: l.uid });
        if (error) { setStatus('Clear: ' + error.message); c.disabled = false; return; }
        c.textContent = 'Cleared';
      };
      act.append(c, ' ');
    }
    if (l.kind === 'report' && REPORTED[l.place]) {
      const h = Object.assign(document.createElement('button'), { type: 'button', textContent: l.state === 'hidden' ? 'Show' : 'Hide', title: 'Hide this post or ornament from everyone' });
      h.onclick = () => hideReported(l, h);
      act.append(h, ' ');
    }
    if (l.kind === 'report' && l.uid && watch) {
      const w = Object.assign(document.createElement('button'), { type: 'button', textContent: '👁 Watch', title: 'Watch the reported player (지켜보기). They are not told.' });
      w.onclick = () => watch(l.uid, l.name);
      act.append(w, ' ');
    }
    if (l.kind === 'tree') {
      const h = Object.assign(document.createElement('button'), { type: 'button', textContent: l.state === 'hidden' ? 'Show' : 'Hide', title: 'Take this ornament off the tree' });
      h.onclick = () => hideTree(l, h);
      act.append(h, ' ');
    }
    if (l.kind === 'lock') {
      const h = Object.assign(document.createElement('button'), { type: 'button', textContent: l.state === 'hidden' ? 'Show' : 'Hide', title: 'Hide this note from the wall' });
      h.onclick = () => hideLock(l, h);
      act.append(h, ' ');
    }
    if (l.banned) act.append(Object.assign(document.createElement('span'), { className: 'tag red', textContent: 'banned' }));
    else {
      const b = Object.assign(document.createElement('button'), { className: 'danger', type: 'button', textContent: 'Ban chat', title: 'Stop this account chatting' });
      b.onclick = () => ban(l, b);
      act.append(b);
    }
    return tr;
  }
  function count(n = newestFirst(shownLines().filter(matches), day).length) {
    const s = n === 1 ? '' : 's';
    $('chatCount').textContent = searched || day !== ''
      ? `${n} line${s} found`
      : kind === 'room'
      ? `${n} line${s}${hasLog ? '' : ' since this page opened'} · listening to ${channels.size} room${channels.size === 1 ? '' : 's'}`
      : `${n} ${kind === 'all' ? '' : KINDS[kind].toLowerCase() + ' '}line${s}`;
  }
  function dayRow(label) {
    const tr = document.createElement('tr');
    tr.className = 'chatday';
    tr.append(Object.assign(document.createElement('th'), { colSpan: 5, textContent: label }));
    return tr;
  }
  function render() {
    const shown = newestFirst(shownLines().filter(matches), day);
    const rows = [];
    let last = '';
    for (const l of shown) {
      const label = dayLabel(l.at);
      if (label !== last) rows.push(dayRow(label));
      last = label;
      rows.push(row(l));
    }
    listEl.replaceChildren(...rows);
    $('chatEmpty').hidden = shown.length > 0;
    $('chatEmpty').textContent = day !== '' ? `No ${DAYS[+day]}요일 chat loaded.` : kind === 'room' ? EMPTY_ROOM : `No ${KINDS[kind].toLowerCase()} found.`;
    $('chatOlder').hidden = (kind === 'room' && !hasLog) || logDone;
    $('chatBack').hidden = !searched;
    $('chatSearch').textContent = kind === 'room' || kind === 'all' ? 'Search 90 days' : 'Search';
    count(shown.length);
  }
  const box = () => listEl.closest('.chatbox');
  // New lines go in on top: follow them, or keep the same lines in view
  // while "Stop scrolling" is ticked (or the reader has scrolled down).
  function refresh() {
    const el = box(), top = el.scrollTop, height = el.scrollHeight;
    render();
    el.scrollTop = !pauseEl.checked && top < 40 ? 0 : top + el.scrollHeight - height;
  }

  function heard(room, payload) {
    const l = chatLine(payload);
    if (!l) return;
    const at = Date.now();
    const line = { kind: 'room', at, atRaw: new Date(at).toISOString(), live: true, place: roomPlace(region, room), id: String(payload?.id ?? ''), ...l };
    if (lines.some((x) => sameLine(x, line))) return;
    lines.push(line);
    if (lines.length > MAX_LINES) lines.shift();
    if (kind === 'all' && !searched) found.push(line);
    if (open && (kind === 'room' || kind === 'all') && !searched) refresh();
    else if (!open) badge('chatBadge', ++unread);
  }

  // Loads log lines older than the oldest shown (or the newest, first time).
  // q: a server search instead of everything.
  async function loadLog({ older = false, q = '' } = {}) {
    const list = q ? found : lines;
    const before = older ? list.find((l) => l.logId)?.logId ?? null : null;
    const { data, error } = await client.rpc('ops_chat_log', { q, before_id: before, lim: PAGE });
    if (error) {
      if (error.code === 'PGRST202' || error.code === '42883') { hasLog = false; noteEl.innerHTML = SETUP; noteEl.hidden = false; }
      else setStatus('Chat log: ' + error.message);
      return false;
    }
    hasLog = true;
    noteEl.hidden = true;
    const got = (data || []).map((r) => logLine(region, r)).reverse();
    const done = got.length < PAGE;
    if (!q) roomDone = done;
    if (kind === 'room') logDone = done;
    if (!older && !q) size();
    if (q) found = older ? [...got, ...found] : got;
    else if (older) lines = [...got, ...lines];
    else lines = [...got, ...lines.filter((l) => !got.some((g) => sameLine(g, l)))];
    return true;
  }

  // The other kinds: always a list of their own (found). "All chat" is
  // ops_all_chat plus the group chats (113).
  async function loadAll({ older = false, q = '', fresh = false } = {}) {
    const asked = kind;
    const before = older ? found[0]?.atRaw ?? null : null;
    // (111 reports, 112 status messages, 113 groups and 152 tree messages: newest first; the search box filters them on the page)
    const ask = () => asked === 'report' ? client.rpc('ops_reports', { before_at: before, lim: PAGE })
      : asked === 'status' ? client.rpc('ops_statuses', { before_at: before, lim: PAGE })
      : asked === 'group' ? client.rpc('ops_group_chat', { before_at: before, lim: PAGE })
      : asked === 'tree' ? client.rpc('ops_tree_notes', { before_at: before, lim: PAGE })
      : client.rpc('ops_all_chat', { which: asked, q, before_at: before, lim: PAGE });
    // (group chats have no server search, so a search leaves them out)
    const [{ data, error }, groups] = await Promise.all([ask(), asked === 'all' && !q ? client.rpc('ops_group_chat', { before_at: before, lim: PAGE }) : null]);
    if (asked !== kind) return false; // the menu changed meanwhile
    if (error) {
      if (error.code === 'PGRST202' || error.code === '42883') { noteEl.innerHTML = asked === 'report' ? REPORT_SETUP : asked === 'status' ? STATUS_SETUP : asked === 'group' ? GROUP_SETUP : asked === 'tree' ? TREE_SETUP : ALL_SETUP; noteEl.hidden = false; if (asked !== 'all') found = []; logDone = true; return true; }
      setStatus('Chat: ' + error.message);
      return false;
    }
    noteEl.hidden = true;
    if (groups?.error && groups.error.code !== 'PGRST202' && groups.error.code !== '42883') setStatus('Group chats: ' + groups.error.message);
    const page = mergePages([data || [], groups?.data || []], PAGE);
    const got = page.rows.map((r) => allLine(region, r));
    if (fresh) {
      // Coming back to the tab: add what is new on top. A whole page of new
      // lines would leave a gap, so then the list starts over from it.
      const key = (l) => l.kind + ':' + l.ref;
      const have = new Set(found.filter((l) => !l.live).map(key));
      if (!page.done && !got.some((l) => have.has(key(l)))) { found = got; logDone = false; return true; }
      const added = got.filter((l) => !have.has(key(l)));
      found = [...found.filter((l) => !(l.live && added.some((g) => g.text === l.text && g.name === l.name && Math.abs(g.at - l.at) < 15000))), ...added].sort((a, b) => a.at - b.at);
      return true;
    }
    logDone = page.done;
    found = older ? [...got, ...found] : got;
    return true;
  }

  const loadOlder = () => {
    const q = searched ? filterEl.value.trim() : '';
    return kind === 'room' ? loadLog({ older: true, q }) : loadAll({ older: true, q });
  };

  // A day of the week is picked: load back until every such day is in.
  let filling = 0;
  async function fillDay() {
    const run = ++filling, forKind = kind;
    for (let i = 0; i < DAY_PAGES && day !== '' && !logDone && (kind !== 'room' || hasLog); i++) {
      if (!(await loadOlder()) || run !== filling || kind !== forKind) return;
      refresh();
    }
  }

  async function size() {
    const { data, error } = await client.rpc('ops_chat_log_size');
    const el = $('chatSize');
    el.hidden = !!error || !data;
    if (error || !data) return;
    const r = sizeReport(data);
    el.textContent = (r.level === 'ok' ? '' : '⚠️ ') + r.text + (r.level === 'alert' ? ' — almost full: shorten the 90 days or move to a paid plan' : r.level === 'warn' ? ' — filling faster than planned' : '');
    el.className = 'chatsize ' + r.level;
  }

  function listen(room) {
    const ch = client.channel('chat:' + room, { config: { private: true } });
    ch.on('broadcast', { event: 'c' }, ({ payload }) => heard(room, payload));
    ch.subscribe((status, err) => {
      if (status === 'CHANNEL_ERROR' && room === region) setStatus('Chat: could not listen (' + (err?.message || status) + ')');
    });
    channels.set(room, ch);
  }

  async function follow() {
    clearTimeout(placesTimer);
    placesTimer = setTimeout(follow, PLACES_MS);
    if (document.hidden) return;
    const { data } = await client.rpc('ops_where', { within_seconds: 120 });
    const now = Date.now();
    const places = [...new Set((data || []).map((p) => p.place))];
    for (const p of places) lastSeen.set(p, now);
    const kept = [...lastSeen].filter(([p, t]) => now - t < KEEP_MS && !places.includes(p)).sort((a, b) => b[1] - a[1]).map(([p]) => p);
    for (const [p, t] of lastSeen) if (now - t >= KEEP_MS) lastSeen.delete(p);
    const want = new Set(chatRooms(region, places, kept));
    for (const [room, ch] of channels) if (!want.has(room)) { client.removeChannel(ch); channels.delete(room); }
    for (const room of want) if (!channels.has(room)) listen(room);
    if (open) count();
  }

  // Show the chosen kind from the start (no search).
  async function start() {
    searched = false;
    found = [];
    logDone = kind === 'room' && roomDone;
    noteEl.hidden = true;
    render();
    box().scrollTop = 0;
    if (kind !== 'room') { if (!(await loadAll())) return; render(); }
    fillDay();
  }

  filterEl.oninput = () => { if (!searched) render(); };
  filterEl.onkeydown = (e) => { if (e.key === 'Enter') $('chatSearch').click(); };
  dayEl.onchange = () => { day = dayEl.value; render(); box().scrollTop = 0; fillDay(); };
  kindEl.onchange = () => {
    kind = kindEl.value in KINDS ? kindEl.value : 'all';
    $('chatSize').hidden = (kind !== 'room' && kind !== 'all') || !$('chatSize').textContent;
    filterEl.value = '';
    start();
  };
  $('chatSearch').onclick = async () => {
    const q = filterEl.value.trim();
    if (!q) { if (searched) start(); else render(); return; }
    if (kind === 'room' && !hasLog) { render(); return; } // no log yet: the filter is all there is
    if (kind !== 'room' && kind !== 'all' && kind !== 'friend' && kind !== 'lock' && kind !== 'board') { render(); return; } // filtered on the page
    searched = true;
    found = [];
    if (kind === 'room' ? await loadLog({ q }) : await loadAll({ q })) { render(); box().scrollTop = 0; fillDay(); }
  };
  $('chatBack').onclick = () => { filterEl.value = ''; start(); };
  $('chatOlder').onclick = async () => { if (await loadOlder()) render(); }; // older lines go in at the bottom: the view stays put
  follow();
  dayEl.value = day;
  kindEl.value = kind;
  Promise.all([loadLog(), loadAll()]).then(() => { if (open) render(); });

  return {
    show(on) {
      open = on;
      if (!on) return;
      unread = 0;
      badge('chatBadge', 0);
      render();
      if (kind === 'all' && !searched && found.length) loadAll({ fresh: true }).then((ok) => { if (ok) refresh(); });
    },
  };
}
