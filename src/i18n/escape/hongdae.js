// The Hongdae room's words: they come down with the room, not in the first
// download (only escape.hongdae.title stays in src/i18n/<lang>.js), and only
// the language in use and English (what t() falls back to).
export const LANGS = {
  en: () => import('./hongdae/en.js'),
  ko: () => import('./hongdae/ko.js'),
  ja: () => import('./hongdae/ja.js'),
  zh: () => import('./hongdae/zh.js'),
  es: () => import('./hongdae/es.js'),
  fr: () => import('./hongdae/fr.js'),
  id: () => import('./hongdae/id.js'),
  th: () => import('./hongdae/th.js'),
  vi: () => import('./hongdae/vi.js'),
  pt: () => import('./hongdae/pt.js'),
  ar: () => import('./hongdae/ar.js'),
};
export async function strings(lang) {
  const want = lang === 'zht' ? 'zh' : lang;
  const [en, mine] = await Promise.all([LANGS.en(), LANGS[want] && want !== 'en' ? LANGS[want]() : null]);
  return mine ? { en: en.default, [want]: mine.default } : { en: en.default };
}
