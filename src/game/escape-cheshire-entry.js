// The way into 「웃음이 남은 자리」 while it is being made: only in a test room
// (?debug&room=...&escape=cheshire, main.js). Nothing in the city leads to it
// yet. The room: core/escape-cheshire.js; its rules: core/escape-cheshire-rules.js.
export const CHESHIRE_STORE = {
  id: 'cheshire-tea-escape', category: 'play', workshop: 'escape', escapeRoom: 'cheshire', size: 'escape-cheshire',
  name: { en: 'The Place a Smile Was Left', ko: '웃음이 남은 자리' },
  tagline: { en: 'Escape room (trial)', ko: '방탈출 (시범판)' },
  clerkName: { en: 'Tea house owner', ko: '찻집 주인' },
  clerkLook: { model: 'jacket-indigo', pants: 'navy', shoes: 'black', hair: 'black', hairStyle: 'bun', skin: 'light' },
  colors: { sign: '#4f3220', awning: '#587a4f', accent: '#ffd68a', seat: '#b5452f' },
  products: [],
};
