// Does a chat line look like it is in another language than the reader's?
// Decides only whether the 🌐 button shows next to it (game/chat-translate.js);
// the server function finds the real language when it is tapped. Cheap on
// purpose: the script the letters are written in, and for Latin letters a few
// everyday words. A wrong guess only shows or hides a button.

const SCRIPTS = [
  ['hangul', /[\uac00-\ud7a3\u3131-\u318e]/g],
  ['kana', /[\u3040-\u30ff]/g],
  ['han', /[\u4e00-\u9fff\u3400-\u4dbf]/g],
  ['thai', /[\u0e00-\u0e7f]/g],
  ['arabic', /[\u0600-\u06ff]/g],
  ['latin', /[a-zA-Z\u00c0-\u024f\u1e00-\u1eff]/g],
];
const READER_SCRIPT = { ko: 'hangul', ja: 'kana', zh: 'han', zht: 'han', th: 'thai', ar: 'arabic' };
// Latin-letter languages: a line with one of these words is taken as theirs.
const WORDS = {
  en: 'the you i is are am hi hello hey yes no ok okay lol what and to my me it this thanks thank good where how who here there come go nice cool',
  es: 'el la de que y es hola sí si gracias yo tú tu qué muy bien por con los las un una aquí vamos',
  fr: 'le la de et est je tu bonjour salut oui non merci pas les un une vous ici on bien',
  pt: 'o a de que é eu você voce olá ola oi sim não nao obrigado obrigada tudo bem com aqui vamos',
  id: 'saya aku kamu dan yang ini itu halo ya tidak terima kasih apa di ke mau ayo sini',
  vi: 'không khong chào chao tôi toi bạn ban là la có co gì gi đi di',
};
const WORD_SETS = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, new Set(v.split(' '))]));
const VI_MARKS = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

export function mainScript(text) {
  const s = String(text || '');
  let best = null, n = 0;
  const counts = {};
  for (const [name, re] of SCRIPTS) {
    counts[name] = (s.match(re) || []).length;
    if (counts[name] > n) { best = name; n = counts[name]; }
  }
  if (best === 'han' && counts.kana) best = 'kana'; // Japanese mixes kanji and kana
  return best;
}

// true: show the 🌐 button for a reader whose game language is lang.
export function looksForeign(text, lang) {
  const script = mainScript(text);
  if (!script) return false; // emoji, numbers, punctuation
  const mine = READER_SCRIPT[lang] || 'latin';
  if (script !== mine) return true;
  if (mine !== 'latin') return false;
  const s = String(text).toLowerCase();
  if (lang === 'vi') return !VI_MARKS.test(s) && !s.split(/[^\p{L}']+/u).some((w) => WORD_SETS.vi.has(w));
  if (VI_MARKS.test(s)) return true;
  const words = WORD_SETS[lang] || WORD_SETS.en;
  return !s.split(/[^\p{L}']+/u).some((w) => words.has(w));
}
