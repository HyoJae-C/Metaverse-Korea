// The Rovaniemi special's five fish (Yozi 2026-12-23: "5종을 핀란드 물고기로
// 하고, 실제 (집 어항에) 넣을 수도 있게"): Finnish ice-fishing fish, one of
// each rarity. A catch goes in the Lapland bucket (not the fish bag): sold
// only at the elf grandpa's stall in Rovaniemi ("북극 물건은 북극에서만"),
// or put in a home fish tank (core/fish-tank.js, game/fish-tank-ui.js).
// Small on purpose: the fish tank (in the game's download) needs it; the
// rest of the special is core/arctic.js, downloaded at the desk.
const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });

// len: a typical adult's length in metres (the tank's size class).
// price: a Seoul fish of the same stars × 1.25 (Yozi: "1.25배 더 쳐 주는 거");
// ★1 and ★2 cost different amounts by kind there, so their average as they bite
// (₩135 and ₩460) × 1.25.
export const LAPLAND_FISH = [
  { id: 'fi-perch', emoji: '🐟', rarity: 1, len: 0.2, price: 170, ko: '유럽농어', name: N('European perch', '유럽농어', 'ヨーロピアンパーチ', '河鲈') },
  { id: 'fi-whitefish', emoji: '🐟', rarity: 2, len: 0.4, price: 575, ko: '유럽흰송어', name: N('Common whitefish', '유럽흰송어', 'ホワイトフィッシュ', '白鲑') },
  { id: 'fi-burbot', emoji: '🐟', rarity: 3, len: 0.45, price: 3750, ko: '모캐', name: N('Burbot', '모캐', 'カワメンタイ', '江鳕') },
  { id: 'fi-pike', emoji: '🐟', rarity: 4, len: 0.8, price: 18750, ko: '강꼬치고기', name: N('Northern pike', '강꼬치고기', 'ノーザンパイク', '白斑狗鱼') },
  { id: 'fi-char', emoji: '🐟', rarity: 5, len: 0.5, price: 250000, ko: '북극곤들매기', name: N('Arctic char', '북극곤들매기', 'ホッキョクイワナ', '北极红点鲑') },
];
export const laplandFish = (id) => LAPLAND_FISH.find((f) => f.id === id) || null;

// The Lapland bucket: [fish id, …], on this device (and the cloud save, as
// every mk. key). The same few calls as the fish bag (count, sell = take
// out, add, size, list) so a fish tank can take from it and give back.
export const BUCKET_MAX = 30;
const BUCKET_KEY = 'mk.arcticbucket';
export class LaplandBucket {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    let raw = [];
    try { raw = JSON.parse(storage?.getItem(BUCKET_KEY) || '[]'); } catch { /* broken */ }
    this.items = (Array.isArray(raw) ? raw : []).filter((id) => laplandFish(id)).slice(0, BUCKET_MAX);
  }
  get size() { return this.items.length; }
  get full() { return this.items.length >= BUCKET_MAX; }
  get value() { return this.items.reduce((a, id) => a + laplandFish(id).price, 0); }
  count(id) { return this.items.filter((k) => k === id).length; }
  list() { return LAPLAND_FISH.filter((f) => this.count(f.id)).map((f) => ({ fish: f, n: this.count(f.id) })); }
  add(id) { if (!laplandFish(id) || this.full) return false; this.items.push(id); this._save(); return true; }
  // Takes n out (into a tank); the coins it returns are not paid.
  sell(id, n = 1) {
    let k = 0;
    for (let i = this.items.length - 1; i >= 0 && k < n; i--) if (this.items[i] === id) { this.items.splice(i, 1); k++; }
    if (k) this._save();
    return k * (laplandFish(id)?.price || 0);
  }
  // Empties it (sold at the stall): { n, won }.
  takeAll() { const n = this.items.length, won = this.value; this.items = []; this._save(); return { n, won }; }
  _save() { try { this.storage?.setItem(BUCKET_KEY, JSON.stringify(this.items)); } catch { /* storage blocked */ } }
}
