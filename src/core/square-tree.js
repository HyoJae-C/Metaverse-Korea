// The big tree on Seongsu Square that everyone decorates together (같이
// 꾸미는 트리, Yozi 2026-12-07): in December it stands almost bare, with only
// its lights and star, and each player can hang one ornament a day (Korean
// day), free. Pick a shape, a colour and a wish; it goes up on the tree with
// your name, and everyone on the square sees it. When the tree is full the
// newest ornaments take the oldest ones' places.
//
// The wishes come from a fixed list (sent as a number, shown in each
// viewer's language), or the player writes a short message of their own
// (up to TREE.maxNote characters, Yozi 2026-12-17, now that ornaments can
// be reported): the game masks rude words, links and numbers when it shows
// one (core/safety.js filterText), players can 🚩 report someone's ornament
// (supabase/142_report_posts.sql), and operators see every written message
// (supabase/152_square_tree_notes.sql). Nothing is paid and nothing is won:
// it is decoration only.
//
// On the server (supabase/107_square_tree.sql) one function checks the
// day's limit and hangs the ornament; a request id per ornament makes a
// double tap hang one. Without the server (local play, tests) the ornaments
// stay in this browser.

import { reportContent } from './board.js';

// The weeks the tree stands: 1 to 31 December, Korean time.
export const TREE_SEASON = { from: '12-01', until: '12-31' };
export function treeSeason(ms = Date.now()) {
  const d = new Date(ms + 9 * 3600e3).toISOString().slice(5, 10); // (MM-DD in Korea)
  return d >= TREE_SEASON.from && d <= TREE_SEASON.until;
}
// This season's first day (UTC ms): ornaments from earlier Decembers are not shown.
export function seasonStart(ms = Date.now()) {
  const y = new Date(ms + 9 * 3600e3).getUTCFullYear();
  return Date.UTC(y, 11, 1) - 9 * 3600e3;
}

export const TREE = {
  h: 8, // m (a landmark on the square, like the market trees)
  slots: 240, // ornaments on the tree at once
  dailyLimit: 1, // a day per player (Korean day); also on the server
  maxName: 16,
  maxNote: 30, // characters in a message of your own (also on the server)
};

// Shapes, by index (the server keeps the number).
export const SHAPES = ['ball', 'star', 'heart', 'bell', 'cane', 'gift'];
export const SHAPE_EMOJI = ['🔴', '⭐', '❤️', '🔔', '🍬', '🎁'];
export const COLORS = ['#d6262e', '#e8b830', '#f4f4f4', '#2f6fd8', '#2f9e55', '#ef7fb0'];

const W = (en, ko, ja, zh, es, id, ar, vi, fr, pt, th) => ({ en, ko, ja, zh, es, id, ar, vi, fr, pt, th });
export const WISHES = [
  W('Merry Christmas!', '메리 크리스마스!', 'メリークリスマス！', '圣诞快乐！', '¡Feliz Navidad!', 'Selamat Natal!', 'عيد ميلاد مجيد!', 'Giáng sinh vui vẻ!', 'Joyeux Noël !', 'Feliz Natal!', 'สุขสันต์วันคริสต์มาส!'),
  W('Happy New Year!', '새해 복 많이 받으세요!', 'あけましておめでとう！', '新年快乐！', '¡Feliz Año Nuevo!', 'Selamat Tahun Baru!', 'سنة جديدة سعيدة!', 'Chúc mừng năm mới!', 'Bonne année !', 'Feliz Ano Novo!', 'สวัสดีปีใหม่!'),
  W('See you in Seoul for real!', '진짜 서울에서 만나요!', '本物のソウルで会おうね！', '真实的首尔见！', '¡Nos vemos en el Seúl de verdad!', 'Sampai jumpa di Seoul sungguhan!', 'نلتقي في سيول الحقيقية!', 'Hẹn gặp ở Seoul thật nhé!', 'Rendez-vous dans le vrai Séoul !', 'Até logo na Seul de verdade!', 'เจอกันที่โซลของจริงนะ!'),
  W('Warm and healthy winter', '따뜻하고 건강한 겨울 되기를', 'あたたかく元気な冬になりますように', '愿冬天温暖又健康', 'Un invierno cálido y con salud', 'Musim dingin yang hangat dan sehat', 'شتاء دافئ وصحة جيدة', 'Mùa đông ấm áp và khỏe mạnh', 'Un hiver chaud et en bonne santé', 'Um inverno quentinho e com saúde', 'ขอให้หน้าหนาวอบอุ่นและแข็งแรง'),
  W('Friends forever', '친구들과 영원히', 'ずっと友だち', '友谊天长地久', 'Amigos para siempre', 'Teman selamanya', 'أصدقاء للأبد', 'Bạn bè mãi mãi', 'Amis pour toujours', 'Amigos para sempre', 'เพื่อนกันตลอดไป'),
  W('A white Christmas, please', '화이트 크리스마스가 오기를', 'ホワイトクリスマスになりますように', '希望是个白色圣诞', 'Que sea una Navidad blanca', 'Semoga Natal bersalju', 'أتمنى عيد ميلاد أبيض', 'Mong có Giáng sinh trắng', 'Pourvu qu\'il neige à Noël', 'Que seja um Natal com neve', 'ขอให้เป็นคริสต์มาสที่มีหิมะ'),
];

const TABLE = 'square_tree_ornaments';
const LOCAL_KEY = 'mksqtree.local'; // not "mk.": stays out of the cloud save

export const newRequestId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
const okIndex = (n, list) => Number.isInteger(n) && n >= 0 && n < list.length;
export const validShape = (s) => okIndex(s, SHAPES);
export const validColor = (c) => okIndex(c, COLORS);
export const validWish = (w) => okIndex(w, WISHES);
// A message of your own as it will be sent: no control characters, trimmed,
// at most TREE.maxNote characters ('' = none: the picked wish shows).
export const cleanNote = (s) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim()].slice(0, TREE.maxNote).join('').trim();
const kstDay = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);

// Where an ornament hangs: its id, round the tree's spots (the newest take
// the oldest ones' places once the tree is full).
export const slotOf = (id, slots = TREE.slots) => (((Number(id) - 1) % slots) + slots) % slots;

// The spots on the tree, in the order they fill: [x, y, z] from the trunk's
// foot, on the green's outline. Each next spot is a step round
// the tree and through its height (the R2 sequence: two unrelated steps, so
// the spots don't line up in one spiral), and the first few are already
// spread over the whole tree (never a clump at the bottom).
export function treeSlots(surface, h = TREE.h, n = TREE.slots) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = (i * 0.7548776662 + 0.31) % 1; // height, 0..1
    const y = h * (0.13 + 0.75 * (1 - Math.sqrt(1 - u))); // (more spots low down, where the tree is wider)
    const a = ((i * 0.5698402910) % 1) * Math.PI * 2;
    const r = surface(y) + 0.06;
    out.push([Math.sin(a) * r, y, Math.cos(a) * r]);
  }
  return out;
}

// Every backend: hang({ requestId, shape, color, wish, name, note }) → { ornament }
// or { error }, list() → { rows } or { error }, hungToday() → bool.
//   error: 'shape' | 'color' | 'wish' | 'limit' | 'chat' (can't write: banned
//   from chat) | 'long' | 'signin' | 'missing' | 'network'
// An ornament (row): { id, shape, color, wish, name, note?, created_at, mine? }.
// notes: messages of one's own can be sent (the server has 152).

// In this browser only.
export class LocalSquareTree {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.shared = false;
    this.notes = true;
  }
  _all() {
    try { const a = JSON.parse(this.storage.getItem(LOCAL_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  _save(a) { try { this.storage.setItem(LOCAL_KEY, JSON.stringify(a.slice(-TREE.slots))); } catch { /* storage blocked */ } }
  async hang({ requestId, shape, color, wish, name, note }, now = Date.now()) {
    if (!validShape(shape)) return { error: 'shape' };
    if (!validColor(color)) return { error: 'color' };
    if (!validWish(wish)) return { error: 'wish' };
    const text = cleanNote(note);
    const all = this._all();
    const dup = all.find((o) => o.request_id === requestId);
    if (dup) return { ornament: dup };
    if (all.filter((o) => kstDay(Date.parse(o.created_at)) === kstDay(now)).length >= TREE.dailyLimit) return { error: 'limit' };
    const ornament = {
      id: all.reduce((m, o) => Math.max(m, o.id), 0) + 1, request_id: requestId, shape, color, wish, mine: true,
      name: String(name || '?').slice(0, TREE.maxName), created_at: new Date(now).toISOString(),
      ...(text ? { note: text } : {}),
    };
    all.push(ornament);
    this._save(all);
    return { ornament };
  }
  async list(now = Date.now()) { const from = seasonStart(now); return { rows: this._all().filter((o) => Date.parse(o.created_at) >= from) }; }
  async hungToday(now = Date.now()) { return this._all().some((o) => kstDay(Date.parse(o.created_at)) === kstDay(now)); }
  async report(id) { return this._all().some((o) => o.id === id && !o.mine) ? 'ok' : 'invalid'; } // (no operators in local play)
}

// In Supabase (shared with everyone). cloud: the game's CloudSave (signed in).
export class SupabaseSquareTree {
  constructor(cloud) {
    this.cloud = cloud;
    this.mine = new Set(); // ids of my ornaments (hung here, or my_square_ornaments())
    this.today = false; // hung one today (as the server last said)
    this.shared = true;
    this.missing = false; // the SQL isn't set up yet
    this.notes = true; // until the server says 152 isn't run (no note column)
  }
  get client() { return this.cloud.client; }
  _err(error) {
    if (!error) return null;
    if (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST202' || /does not exist|schema cache|could not find/i.test(error.message || '')) { this.missing = true; return 'missing'; }
    return 'network';
  }
  async hang({ requestId, shape, color, wish, name, note }) {
    if (!validShape(shape)) return { error: 'shape' };
    if (!validColor(color)) return { error: 'color' };
    if (!validWish(wish)) return { error: 'wish' };
    const text = this.notes ? cleanNote(note) : '';
    const args = { p_request_id: requestId, p_shape: shape, p_color: color, p_wish: wish, p_name: String(name || '?').slice(0, TREE.maxName) };
    if (text) args.p_note = text; // (only then: the call stays the same as before 152)
    const { data, error } = await this.client.rpc('hang_square_ornament', args);
    const e = this._err(error);
    if (e) return { error: e };
    if (!data || data.status !== 'ok') { if (data?.status === 'limit') this.today = true; return { error: data?.status || 'network' }; }
    this.mine.add(Number(data.ornament.id));
    this.today = true;
    return { ornament: { ...data.ornament, mine: true } };
  }
  async list(now = Date.now()) {
    const read = () => this.client.from(TABLE).select('id, shape, color, wish, name, created_at' + (this.notes ? ', note' : '')).gte('created_at', new Date(seasonStart(now)).toISOString()).order('id', { ascending: false }).limit(TREE.slots);
    let [{ data, error }, mine] = await Promise.all([read(), this.client.rpc('my_square_ornaments')]);
    // No note column (152 not run yet): the tree as before, with picked wishes only.
    if (error && this.notes && (error.code === '42703' || /note/i.test(error.message || ''))) {
      this.notes = false;
      ({ data, error } = await read());
    }
    const e = this._err(error);
    if (e) return { error: e };
    if (!mine.error && mine.data) {
      for (const r of mine.data) this.mine.add(Number(r.id));
      this.today = mine.data.some((r) => r.today);
    }
    return { rows: data.map((r) => (this.mine.has(r.id) ? { ...r, mine: true } : r)) };
  }
  async hungToday() { return this.today; }
  // 🚩 Report someone else's ornament (its name): see core/board.js reportContent.
  async report(id) { return this.mine.has(Number(id)) ? 'invalid' : reportContent(this.client, 'tree', id); }
}
