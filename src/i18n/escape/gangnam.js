// The Gangnam escape room's own words (escape.gangnam.*), downloaded with the
// room (core/escape-rules.js ESCAPE_ROOMS.gangnam.load), not with the first
// download: English and the language in use only, one file each in
// ./gangnam/<lang>.js. Only escape.gangnam.title stays in src/i18n/<lang>.js.
export const LANGS = ['en', 'ko', 'ja', 'zh', 'id', 'fr', 'vi', 'th', 'pt', 'ar', 'es'];
const pack = (lang) => import(`./gangnam/${lang}.js`).then((m) => m.default);

// → { en: {...}, [lang]: {...} } (Traditional Chinese reads the Simplified file; the game converts it).
export async function strings(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const [en, mine] = await Promise.all([pack('en'), LANGS.includes(l) && l !== 'en' ? pack(l) : null]);
  return mine ? { en, [l]: mine } : { en };
}
