import { LANGUAGES, PACKS } from '../i18n/languages.js';
import { EN } from '../i18n/en.js';
import { fillLanguage } from './lang-fill.js';

const STORAGE_KEY = 'mk.lang';
let current = 'en';
const listeners = new Set();
// Loaded languages. English is built in; the others arrive with loadLanguage()
// (i18n/languages.js), so a player downloads only the language they use.
const STRINGS = { en: EN };
const loading = {};
// 繁體中文 is made from the simplified text with this table (i18n/hant.js),
// downloaded only by those who pick 繁體.
let s2t = null;
// The text tables' words in es, fr, pt, id, th, vi and ar: in a build they
// are not in the code but in a file per language (scripts/lang-split.mjs,
// core/lang-fill.js). en, ko, ja and zh stay in the code.
const TABLES = {};
const PACKED = ['es', 'fr', 'pt', 'id', 'th', 'vi', 'ar'];
const packUrl = (code) => (import.meta.env?.PROD && PACKED.includes(code) ? new URL(`lang/${code}.json?v=${__BUILD_ID__}`, document.baseURI) : null);

/** Fetch a language's strings (once). Resolves when t() can use them. */
export function loadLanguage(code) {
  const key = code === 'zht' ? 'zht' : code;
  if (isLanguageLoaded(code) || !PACKS[code]) return Promise.resolve();
  const url = packUrl(code);
  return (loading[key] ??= Promise.all([
    STRINGS[code === 'zht' ? 'zh' : code] || PACKS[code](),
    code === 'zht' ? import('../i18n/hant.js').then((m) => m.s2t) : null,
    url ? fetch(url).then((r) => { if (!r.ok) throw new Error(`lang ${code} ${r.status}`); return r.json(); }) : null,
  ]).then(([s, hant, tables]) => {
    STRINGS[code === 'zht' ? 'zh' : code] = s;
    if (hant) s2t = hant;
    if (tables) TABLES[code] = tables;
    if (current === code) fillLanguage(code, TABLES[code] || null);
  }).catch((e) => {
    delete loading[key]; // try again next time (offline for a moment)
    console.warn('language', code, e);
  }));
}
export const isLanguageLoaded = (code) => !!STRINGS[code === 'zht' ? 'zh' : code] && (code !== 'zht' || !!s2t) && (!packUrl(code) || !!TABLES[code]);

export function getSavedLanguage() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.some((l) => l.code === v) ? v : null;
  } catch {
    return null;
  }
}

export function setLanguage(code) {
  if (!LANGUAGES.some((l) => l.code === code)) code = 'en';
  current = code;
  fillLanguage(code, TABLES[code] || null);
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* storage unavailable: language just won't be remembered */
  }
  document.documentElement.lang = code === 'zh' ? 'zh-Hans' : code === 'zht' ? 'zh-Hant' : code;
  document.body?.classList.toggle('rtl', !!LANGUAGES.find((l) => l.code === code)?.rtl);
  applyTranslations(document);
  listeners.forEach((fn) => fn(code));
  // Not downloaded yet: English shows for a moment, then the page redraws in
  // the picked language. (main.js loads the saved language before start-up.)
  if (!isLanguageLoaded(code)) {
    loadLanguage(code).then(() => {
      if (current !== code || !isLanguageLoaded(code)) return;
      applyTranslations(document);
      listeners.forEach((fn) => fn(code));
    });
  }
}

export function getLanguage() {
  return current;
}

export function onLanguageChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Strings that come later, with the thing they belong to (an escape room's
// own text arrives with the room, not with the first download): { en: {...},
// ko: {...}, ... }. Looked up after the language's own file.
const EXTRA = {};
export function addStrings(packs) {
  for (const [lang, strings] of Object.entries(packs || {})) EXTRA[lang] = Object.assign(EXTRA[lang] || {}, strings);
}

export function t(key, vars = {}) {
  const zh = current === 'zht' ? STRINGS.zh?.[key] ?? EXTRA.zh?.[key] : null;
  const s = STRINGS[current]?.[key] ?? EXTRA[current]?.[key] ?? (zh && s2t ? s2t(zh) : zh) ?? STRINGS.en[key] ?? EXTRA.en?.[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

// Pick the best entry from a {en, ko, ...} name object for the current language.
// 繁體中文 (zht) is made from the simplified Chinese text when a name has
// no zht of its own; Spanish and anything else missing falls back to English.
export function localName(names, lang = current) {
  if (!names) return null;
  if (names[lang]) return names[lang];
  if (lang === 'zht' && names.zh) return s2t ? s2t(names.zh) : names.zh;
  return names.en || names.ko || Object.values(names)[0];
}
export const pick = localName;
// Browser language → ours (zh-TW, zh-HK and zh-Hant → 繁體).
export function languageFromBrowser(tag = '') {
  const t2 = tag.toLowerCase();
  if (/^zh-(tw|hk|mo|hant)/.test(t2)) return 'zht';
  return t2.slice(0, 2);
}

// A first visit with no saved language: the browser's own language when the
// game speaks it (a Japanese phone starts in 日本語), otherwise English.
// The picker still shows it, so it is one tap to change.
export function detectLanguage(tags = globalThis.navigator?.languages || [globalThis.navigator?.language]) {
  for (const tag of tags || []) {
    const code = languageFromBrowser(String(tag || ''));
    if (LANGUAGES.some((l) => l.code === code)) return code;
  }
  return 'en';
}

// Fill every element that has data-i18n="key".
export function applyTranslations(root) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
}

export { LANGUAGES };
