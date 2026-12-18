// Word study at the Hyojae University academy (단어 외우기): pick a language
// and a level (입문·초급·중급·고급, any of them open from the start), learn
// its words one card at a time, and come back 1, 3 and 7 days
// later to answer again. A word answered right all four times is memorised
// and pays ₩5,000, once. Rules and keepers in core/vocab.js; the server
// (supabase/092_vocab.sql) picks the questions and pays when signed in.
// Loaded the first time someone taps the word study button in the academy's
// course book (ui/academy-ui.js), in the same panel.
import { t, getLanguage } from '../core/i18n.js';
import { won } from '../core/money.js';
import { kstDay } from '../core/country.js';
import { DONE_STEP, FLAG, LEVELS, PAY, LocalVocab, SIZES, SPEECH, SupabaseVocab, bookOf, hasBook, langOf, levelOf, loadWords, meaning, newRequestId, shown, studyChoices, tally } from '../core/vocab.js';
import { did } from '../core/did.js';

const STYLE = `
.ws-lang { --course: #3a7bd5; }
.ws-card { display: grid; justify-items: center; gap: 4px; padding: 18px 12px; margin: 4px 0 10px; border-radius: 16px; background: #fffaf0; border: 2px solid rgba(0, 0, 0, 0.08); }
.ws-word { font-size: 34px; font-weight: 900; line-height: 1.2; text-align: center; }
.ws-help { font-size: 14px; color: var(--ink-soft); }
.ws-mean { margin-top: 6px; font-size: 18px; font-weight: 800; color: #2f6fb0; text-align: center; }
.ws-say { padding: 4px 12px; font-size: 13px; }
.ws-dots { letter-spacing: 3px; font-size: 13px; color: #2f8f6b; }
.ws-stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 6px; margin: 6px 0; }
.ws-stat { padding: 8px 10px; border-radius: 10px; background: #fffaf0; border: 1px solid rgba(0, 0, 0, 0.07); font-size: 12px; }
.ws-stat b { display: block; font-size: 18px; }
.ws-levels { display: flex; gap: 6px; flex-wrap: wrap; margin: 2px 0 8px; }
.ws-levels .chip.on { background: #2f6fb0; color: #fff; border-color: #2f6fb0; }
.ws-levels .chip.soon { opacity: 0.55; }
.ws-streak { margin: 4px 0 8px; padding: 8px 12px; border-radius: 12px; background: #fff1e0; border: 1px solid #f3c58d; font-size: 14px; font-weight: 700; }
.ws-streak small { display: block; font-weight: 400; color: var(--ink-soft); font-size: 12px; margin-top: 2px; }
.ws-book .ac-word.done { border-color: #2f8f6b; background: #e3f4ea; }
`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const when = (day) => {
  const n = day ? Math.round((Date.parse(day) - Date.parse(kstDay())) / 864e5) : 0;
  return n <= 1 ? t('words.tomorrow') : t('words.inDays', { n });
};
const dots = (step) => '●'.repeat(Math.min(step, DONE_STEP)) + '○'.repeat(Math.max(0, DONE_STEP - step));

// root: the academy panel; back(): the academy's course book; toast(msg);
// sfx(); refreshWallet().
export function createWordStudy({ root, cloud, wallet, refreshWallet, toast, sfx, back }) {
  if (!document.getElementById('ws-style')) {
    const s = el('style');
    s.id = 'ws-style';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const words = {}; // book → the list, once loaded
  const sizes = { ...SIZES }; // local play only; the server says its own
  const LEVEL_KEY = 'mkvocab.level'; // the level last picked in each language (this browser only)
  let levels = {};
  try { levels = JSON.parse(localStorage.getItem(LEVEL_KEY) || '{}') || {}; } catch { /* storage blocked */ }
  const levelFor = (lang) => (LEVELS.includes(levels[lang]) ? levels[lang] : 0);
  const pickLevel = (lang, level) => {
    levels[lang] = level;
    try { localStorage.setItem(LEVEL_KEY, JSON.stringify(levels)); } catch { /* storage blocked */ }
  };
  let keeper = null, busy = false;
  const store = () => {
    const live = cloud.status === 'cloud' && cloud.client && cloud.user;
    if (live && !(keeper instanceof SupabaseVocab)) keeper = new SupabaseVocab(cloud, wallet);
    if (!live && !keeper) keeper = new LocalVocab(wallet, sizes);
    return keeper;
  };
  const list = async (book) => (words[book] ??= await loadWords(book));
  const langName = (lang) => t('words.lang.' + langOf(lang));
  const bookName = (book) => FLAG[langOf(book)] + ' ' + langName(book) + ' · ' + t('words.level.' + levelOf(book));
  // ('lang': the server doesn't know this level yet, its SQL still to run)
  const errText = (e) => t('words.err.' + (e === 'lang' ? 'missing' : ['own', 'cap', 'done', 'closed', 'signin', 'nosave', 'missing', 'fast', 'none'].includes(e) ? e : 'network'));

  function head(title, onBack) {
    root.hidden = false;
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('words.close'));
    x.onclick = () => { root.hidden = true; };
    const kids = [x];
    if (onBack) {
      const b = el('button', 'chip ac-back', t('words.back'));
      b.onclick = onBack;
      kids.push(b);
    }
    kids.push(el('h3', null, title));
    root.replaceChildren(...kids);
    root.scrollTop = 0;
  }
  function actions(...buttons) {
    const a = el('div', 'order-actions');
    a.append(...buttons);
    root.append(a);
  }
  function button(cls, text, onclick) {
    const b = el('button', cls, text);
    b.onclick = onclick;
    return b;
  }
  function say(lang, text) {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = SPEECH[lang];
      u.rate = 0.85;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch { /* no speech in this browser */ }
  }
  function card(lang, entry, withMeaning) {
    const { word, help } = shown(lang, entry);
    const c = el('div', 'ws-card');
    c.append(el('div', 'ws-word', word));
    if (help) c.append(el('div', 'ws-help', help));
    if (globalThis.speechSynthesis) c.append(button('chip ws-say', '🔊 ' + t('words.listen'), () => say(lang, word)));
    if (withMeaning) c.append(el('div', 'ws-mean', meaning(lang, entry, getLanguage())));
    return c;
  }

  // The study streak box: 🔥 days in a row, today's answers, the rule.
  function streakBox(k) {
    const box = el('div', 'ws-streak', '🔥 ' + (k.done ? t('words.streakDone', { d: k.days }) : t('words.streak', { d: k.days, n: k.today_n, need: k.need })));
    box.append(el('small', null, t('words.streakHow', { need: k.need, every: k.every, pay: won(k.pay) })));
    return box;
  }

  // The languages I can study, with how far I am in each.
  async function show() {
    head('📚 ' + t('words.title'), back);
    root.append(el('p', 'order-hint', t('words.intro', { pay: won(PAY) })));
    const streakSlot = el('div');
    root.append(streakSlot);
    const grid = el('div', 'ac-grid');
    root.append(grid);
    for (const lang of studyChoices(getLanguage())) {
      const b = el('button', 'ac-card ws-lang');
      const small = el('small', null, '…');
      b.append(el('span', 'ac-icon', FLAG[lang]), el('strong', null, langName(lang)), small);
      b.onclick = () => language(lang);
      grid.append(b);
      const books = LEVELS.map((l) => bookOf(lang, l)).filter(hasBook);
      Promise.all(books.map((k) => store().info(k))).then((rs) => {
        const ok = rs.filter((r) => !r.error);
        if (!ok.length) { small.textContent = rs[0]?.error === 'missing' ? errText('missing') : ''; return; }
        if (ok[0].streak && !streakSlot.firstChild) streakSlot.append(streakBox(ok[0].streak));
        const d = ok.reduce((a, r) => a + tally(r.words, kstDay()).learned, 0), n = ok.reduce((a, r) => a + r.n, 0);
        small.textContent = ok[0].own ? t('words.err.own') : t('words.learnedOf', { d, n });
      });
    }
  }

  // One language: the level tabs, my numbers in that level, then study or
  // the word book. which: a language ('ko') or a book ('ko1', that level is picked).
  async function language(which, note) {
    const lang = langOf(which);
    if (levelOf(which)) pickLevel(lang, levelOf(which));
    const level = levelFor(lang), bk = bookOf(lang, level);
    head(FLAG[lang] + ' ' + langName(lang), show);
    const tabs = el('div', 'ws-levels');
    for (const l of LEVELS) {
      const ready = hasBook(bookOf(lang, l));
      const b = button('chip' + (l === level ? ' on' : '') + (ready ? '' : ' soon'), t('words.level.' + l), () => { if (l !== level) { pickLevel(lang, l); language(lang); } });
      b.setAttribute('aria-pressed', String(l === level));
      tabs.append(b);
    }
    root.append(tabs);
    if (note) root.append(el('p', 'order-hint claw-note', note));
    if (!hasBook(bk)) { root.append(el('p', 'order-hint', t('words.soon'))); return; }
    const [r] = await Promise.all([store().info(bk), list(bk)]);
    if (levelFor(lang) !== level) return; // another tab was picked meanwhile
    if (r.error) { root.append(el('p', 'order-hint claw-note', errText(r.error))); return; }
    const { learned, learning, due } = tally(r.words, kstDay());
    const stats = el('div', 'ws-stats');
    const stat = (n, label) => { const s = el('div', 'ws-stat'); s.append(el('b', null, String(n)), document.createTextNode(label)); stats.append(s); };
    stat(`${learned} / ${r.n}`, t('words.statLearned'));
    stat(learning, t('words.statLearning'));
    stat(r.due ?? due, t('words.statDue'));
    stat(`${r.today} / ${r.cap}`, t('words.statNew'));
    stat(won(learned * r.pay), t('words.statEarned'));
    if (r.streak) root.append(streakBox(r.streak));
    root.append(stats, el('p', 'order-hint', t('words.how', { pay: won(r.pay) })));
    if (r.own) { root.append(el('p', 'order-hint claw-note', t('words.err.own'))); return; }
    actions(button('primary', '▶ ' + t('words.start'), () => study(bk)), button('chip', '📖 ' + t('words.book'), () => book(bk)));
  }

  // The next question: a new word's card first, then four meanings to pick from.
  async function study(lang) {
    if (busy) return;
    busy = true;
    const [q, ws] = await Promise.all([store().next(lang), list(lang)]).finally(() => { busy = false; });
    if (q.error) { language(lang, (q.error === 'cap' ? '🌙 ' : '') + errText(q.error)); return; }
    const entry = ws[q.word];
    if (!entry) { language(lang, errText('network')); return; }
    if (q.kind === 'new') {
      head('✨ ' + t('words.newWord'), () => language(lang));
    root.append(el('p', 'ac-sub', bookName(lang)));
      root.append(card(lang, entry, true), el('p', 'order-hint', t('words.newHint')));
      actions(button('primary', '✏️ ' + t('words.quizMe'), () => quiz(lang, q, ws)));
    } else quiz(lang, q, ws);
  }

  function quiz(lang, q, ws) {
    head((q.kind === 'new' ? '✏️ ' : '🔁 ') + t(q.kind === 'new' ? 'words.check' : 'words.review'), () => language(lang));
    root.append(card(lang, ws[q.word], false));
    if (q.kind !== 'new') root.append(el('p', 'ac-sub ws-dots', dots(q.step) + '  ' + t('words.stepOf', { s: q.step, n: DONE_STEP })));
    const opts = el('div', 'ac-opts');
    const fb = el('p', 'ac-fb', '');
    const ui = getLanguage();
    q.choices.forEach((id) => {
      const b = el('button', 'ac-opt', meaning(lang, ws[id], ui));
      b.onclick = async () => {
        for (const o of opts.children) o.disabled = true;
        const r = await store().answer({ requestId: q.requestId ??= newRequestId(), lang, pick: id }, { k: 'ledger.vocab' });
        if (r.error) {
          if (r.error === 'network') for (const o of opts.children) o.disabled = false; // try the same answer again
          fb.textContent = errText(r.error);
          if (r.error !== 'network') actions(button('primary', t('words.next'), () => study(lang)));
          return;
        }
        opts.children[q.choices.indexOf(r.word)]?.classList.add('right');
        if (r.right) {
          did('word');
          sfx?.();
          if (r.paid) {
            fb.textContent = '🎉 ' + t('words.memorised', { pay: won(r.paid) });
            refreshWallet?.();
            toast?.('📚 ' + t('words.memorised', { pay: won(r.paid) }));
          } else if (q.kind === 'new') fb.textContent = '✅ ' + t('words.learnedNew', { when: when(r.next) });
          else fb.textContent = '✅ ' + t('words.rightNext', { when: when(r.next) });
        } else {
          b.classList.add('wrong');
          fb.textContent = t(q.kind === 'new' ? 'words.wrongNew' : 'words.wrongReset', { a: meaning(lang, ws[r.word], ui) });
        }
        if (r.step) fb.textContent += '  ' + dots(r.step);
        if (r.bonus) {
          const msg = '🔥 ' + t('words.streakBonus', { d: r.streak, pay: won(r.bonus) });
          root.append(el('p', 'order-hint ws-streak', msg));
          refreshWallet?.();
          toast?.(msg);
        } else if (r.up) root.append(el('p', 'order-hint ws-streak', '🔥 ' + t('words.streakUp', { d: r.streak })));
        actions(button('primary', t('words.next'), () => study(lang)), button('chip', t('words.stop'), () => language(lang)));
      };
      opts.append(b);
    });
    root.append(opts, fb);
  }

  // The word book: every word I have learned or am learning.
  async function book(lang) {
    head('📖 ' + t('words.book'), () => language(lang));
    root.append(el('p', 'ac-sub', bookName(lang)));
    const [r, ws] = await Promise.all([store().info(lang), list(lang)]);
    if (r.error) { root.append(el('p', 'order-hint claw-note', errText(r.error))); return; }
    const ui = getLanguage();
    const mine = r.words.filter((w) => ws[w.word]).sort((a, b) => b.step - a.step || a.word - b.word);
    const { learned } = tally(r.words, kstDay());
    root.append(el('p', 'order-hint', t('words.bookHint', { d: learned, n: r.n, left: Math.max(0, r.n - mine.length) })));
    const grid = el('div', 'ac-words ws-book');
    for (const w of mine) {
      const { word, help } = shown(lang, ws[w.word]);
      const row = el('div', 'ac-word' + (w.step >= DONE_STEP ? ' done' : ''));
      row.append(el('b', null, (w.step >= DONE_STEP ? '✅ ' : '') + word), el('span', null, (help ? help + ' · ' : '') + meaning(lang, ws[w.word], ui)), el('span', 'ws-dots', dots(w.step)));
      row.onclick = () => say(lang, word);
      grid.append(row);
    }
    root.append(grid);
  }

  return {
    show,
    get open() { return !root.hidden; },
    close() { root.hidden = true; },
  };
}
