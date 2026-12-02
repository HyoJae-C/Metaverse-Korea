// Korean learning books from the library. Carry one out and read it while
// sitting anywhere. Their pages are in data/phrase-pages.js, downloaded with
// the reader (ui/book-ui.js).

import { LIBRARY } from '../data/library-shelf.js';

export const BOOKS = [
  {
    id: 'hangul', icon: '🔤', color: '#d8452f',
    title: { en: 'Hangul in 10 Minutes', ko: '10분 한글', ja: '10分でハングル', zh: '10分钟学韩文' },
  },
  {
    id: 'greetings', icon: '👋', color: '#2f8f6b',
    title: { en: 'Everyday Greetings', ko: '매일 쓰는 인사말', ja: '毎日のあいさつ', zh: '日常问候语' },
  },
  {
    id: 'idioms', icon: '📜', color: '#7a4a2e',
    title: { en: 'Four-Character Idioms', ko: '사자성어', ja: '四字熟語', zh: '四字成语' },
  },
  {
    id: 'slang', icon: '😎', color: '#7b3fe4',
    title: { en: 'Fun New Words', ko: '재미있는 신조어', ja: '面白い新語', zh: '有趣的新词' },
  },
  {
    id: 'netslang', icon: '💬', color: '#1f9e8f',
    title: { en: 'Korean Internet Slang Dictionary', ko: '한국 인터넷 용어 사전', ja: '韓国ネット用語辞典', zh: '韩国网络用语词典' },
  },
  {
    id: 'dadjokes', icon: '🤭', color: '#e07a1f',
    title: { en: 'Dad Joke Dictionary', ko: '아재개그 사전', ja: 'おやじギャグ辞典', zh: '大叔冷笑话词典' },
  },
  {
    id: 'numbers', icon: '🔢', color: '#2f6fd6',
    title: { en: 'Counting in Korean', ko: '숫자 세기', ja: '韓国語の数え方', zh: '韩语数字' },
  },
  {
    id: 'food', icon: '🍚', color: '#c8573a',
    title: { en: 'Food Words', ko: '음식 이름', ja: '食べ物の名前', zh: '食物名称' },
  },
  {
    id: 'polite', icon: '🙇', color: '#4f6b3a',
    title: { en: 'Polite and Casual Speech', ko: '존댓말과 반말', ja: '敬語とタメ口', zh: '敬语和平语' },
  },
  {
    id: 'proverbs', icon: '🐯', color: '#d4a73a',
    title: { en: 'Korean Proverbs', ko: '속담', ja: 'ことわざ', zh: '韩国俗语' },
  },
  {
    id: 'feelings', icon: '💗', color: '#d6458a',
    title: { en: 'Feelings', ko: '감정 표현', ja: '気持ちの表現', zh: '情感表达' },
  },
];

// Korean grammar textbooks (TOPIK 1 to 6), one book per level in three
// editions: English, simplified Chinese (简体) and traditional Chinese
// (繁體). Each page is an image in public/books/<id>/<edition>/NN.webp.
export const EDITIONS = [
  { id: 'en', label: 'English', title: 'Korean Grammar Textbook' },
  { id: 'hans', label: '简体中文', title: '韩语文法教材' },
  { id: 'hant', label: '繁體中文', title: '韓語文法教材' },
];
const TB = (level, pages, color) => ({
  id: 'topik' + level, icon: '📗', color, textbook: { level: level.replace('-', '–'), pages },
  title: { en: `Korean Grammar · TOPIK ${level}`, ko: `한국어 문법 · TOPIK ${level}`, ja: `韓国語文法 · TOPIK ${level}`, zh: `韩语文法 · TOPIK ${level}` },
  pages: [],
});
BOOKS.push(TB('1', 29, '#145249'), TB('2', 36, '#1f6f8b'), TB('3-4', 38, '#6b4fa0'), TB('5-6', 36, '#9c3d54'));
// Free books (public-domain Korean works, retold folk tales, and books
// written for the game, some only in Korean). The shelf knows only the
// title; the text is loaded from public/library/<id>.json when opened.
export const LIT_KINDS = ['lang', 'story', 'poems', 'children', 'life'];
// The library's bookshelves: each shelf holds one section, labeled on top.
export const SHELF_SECTIONS = [
  { id: 'learn', icon: '🇰🇷', name: { en: 'Learn Korean', ko: '한국어', ja: '韓国語', zh: '韩语' } },
  { id: 'lang', icon: '🌏', name: { en: 'Languages', ko: '어학', ja: '語学', zh: '外语' } },
  { id: 'story', icon: '📖', name: { en: 'Stories', ko: '소설', ja: '小説', zh: '小说' } },
  { id: 'poems', icon: '🌸', name: { en: 'Poetry', ko: '시', ja: '詩', zh: '诗' } },
  { id: 'children', icon: '🧸', name: { en: "Children's stories", ko: '동화', ja: '童話', zh: '童话' } },
  { id: 'life', icon: '🍳', name: { en: 'Everyday life', ko: '생활', ja: '暮らし', zh: '生活' } },
];
export const booksInSection = (id) => BOOKS.filter((b) => (id === 'learn' ? !b.lit : b.lit?.kind === id));
for (const b of LIBRARY) {
  BOOKS.push({ id: b.id, icon: b.icon, color: b.color, title: b.title, lit: { kind: b.kind, author: b.author, pages: b.pages }, pages: [] });
}
// (A Korean book's pages: PHRASE_PAGES[id].length, in data/phrase-pages.js.)
export const pageCount = (b) => (b.textbook ? b.textbook.pages : b.lit ? b.lit.pages : 0);
export const litUrl = (b) => `library/${b.id}.json`;
// The edition to show first: the reader's Chinese, else English.
export const defaultEdition = (lang) => (lang === 'zh' ? 'hans' : lang === 'zht' ? 'hant' : 'en');
export const pageUrl = (b, ed, i) => `books/${b.id}/${ed}/${String(i + 1).padStart(2, '0')}.webp`;

export const bookById = (id) => BOOKS.find((b) => b.id === id) || null;
