import { DANCE_IDS, DANCE_EMOJI } from '../core/dance-moves.js';

// Emote packs. Each pack is data so new (later, paid) packs can be added
// without touching game code. `price: 0` packs are owned by everyone.
//
// An emote's `id` is what goes over the network, so keep ids stable and
// globally unique (prefix with the pack id for non-basic packs).
// `off: true`: taken off the wheel (Yozi 2026-12-14: 😂 😊 🙌 💖 🙇), kept here
// so other players' older games can still send it and so a room's swap in
// that slot (the cathedral's dove, the dharma halls' praying hands) stays.

export const EMOTE_PACKS = [
  {
    id: 'basic',
    name: { en: 'Basics', ko: '기본', ja: 'ベーシック', zh: '基础' },
    price: 0,
    emotes: [
      { id: 'wave', emoji: '👋', anim: 'wave' },
      { id: 'bow', emoji: '🙇', anim: 'bow', off: true },
      { id: 'laugh', emoji: '😂', anim: 'laugh', off: true },
      { id: 'angry', emoji: '😠', anim: 'angry' },
      { id: 'shrug', emoji: '🤷', anim: 'shrug' },
      { id: 'cheer', emoji: '🙌', anim: 'cheer', off: true },
      { id: 'clap', emoji: '👏', anim: 'clap' },
      { id: 'cry', emoji: '😢', anim: 'cry' },
      { id: 'smile', emoji: '😊', off: true },
      { id: 'heart', emoji: '💖', off: true },
      { id: 'photo', emoji: '📸' },
    ],
  },
];

// In some rooms a few emotes are swapped for ones that suit the place, only
// while you are inside (keyed by the room's store.workshop). Inside
// Myeongdong Cathedral (Yozi 2026-11-11): no crying, anger or laughing;
// a book, praying hands and a dove instead.
// In the temples' silent dharma halls (Yozi 2026-11-15) the only emote is
// the praying hands: '*': null hides every other slot.
// On the grounds of Seoul National Cemetery (Yozi 2026-11-24; out of doors,
// keyed 'hyeonchung'): no anger or laughing; praying hands and a dove.
export const ROOM_EMOTES = {
  hyeonchung: {
    angry: { id: 'hc-pray', emoji: '🙏', anim: 'bow' },
    laugh: { id: 'hc-dove', emoji: '🕊️' },
  },
  cathedral: {
    cry: { id: 'book', emoji: '📖' },
    angry: { id: 'pray', emoji: '🙏', anim: 'bow' },
    laugh: { id: 'dove', emoji: '🕊️' },
  },
  dharmahall: {
    bow: { id: 'hapjang', emoji: '🙏', anim: 'bow' }, // (합장: the same hands, an id of its own)
    '*': null,
  },
};

// The emote in that slot in this room (the basic one where nothing is
// swapped), or null where the room hides it.
// An emote taken off the wheel is hidden unless the room swaps in its own.
export function emoteIn(room, em) {
  const r = ROOM_EMOTES[room];
  if (r && em.id in r) return r[em.id];
  if (em.off) return null;
  return r && '*' in r ? r['*'] : em;
}

// Dances learned at Modu Dance Academy (game/dance-academy.js): each one can
// take the place of a basic emote on the wheel (ui/emote-wheel.js). id
// 'dn-<move>' goes over the network; everyone sees the move.
export const DANCE_EMOTES = DANCE_IDS.map((d) => ({ id: 'dn-' + d, emoji: DANCE_EMOJI[d], dance: d }));
export const danceEmote = (move) => DANCE_EMOTES.find((e) => e.dance === move) || null;

const BY_ID = new Map([
  ...DANCE_EMOTES.map((e) => [e.id, { ...e, pack: 'dance' }]),
  ...EMOTE_PACKS.flatMap((p) => p.emotes.map((e) => [e.id, { ...e, pack: p.id }])),
  ...Object.entries(ROOM_EMOTES).flatMap(([room, swaps]) => Object.values(swaps).filter(Boolean).map((e) => [e.id, { ...e, pack: 'room', room }])),
]);

// 'dn-<move>.<beats>': a dance learned only partly, its first beats (1–7).
export function getEmote(id) {
  const e = BY_ID.get(id);
  if (e) return e;
  const m = /^(dn-[a-z]+)\.([1-7])$/.exec(String(id));
  const d = m && BY_ID.get(m[1]);
  return d ? { ...d, id, beats: Number(m[2]) } : null;
}
export const partDanceId = (move, beats) => 'dn-' + move + (beats > 0 && beats < 8 ? '.' + beats : '');

// Which packs the player owns. Free packs for now; a shop/account service
// will supply purchased pack ids later.
export function ownedPacks(purchased = []) {
  return EMOTE_PACKS.filter((p) => p.price === 0 || purchased.includes(p.id));
}
