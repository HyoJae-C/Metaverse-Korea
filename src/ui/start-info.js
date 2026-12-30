// What's on, under the "Next" button of the start screen's first card on a
// computer: today's shows (the player's own time), the newest big things and
// the keys. Downloaded once the game is up, never on phones (main.js).
import './start-info.css';
export { moveWall } from './start-wall.js';
import { t, getLanguage, localName, onLanguageChange } from '../core/i18n.js';
import { nextShow, showNoticeText, nextSunset, sunsetNoticeText } from '../core/show-notice.js';
import { START_NEWS } from '../data/start-news.js';

const KEYS = [['W A S D', 'move'], ['Shift', 'run'], ['E', 'act'], ['M', 'map'], ['T', 'chat'], ['V', 'firstPerson']];
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const clock = (ms) => {
  const lang = getLanguage(), d = new Date(ms), o = { hour: 'numeric', minute: '2-digit' };
  try { return d.toLocaleTimeString(lang === 'zht' ? 'zh-TW' : lang, o); } catch { return d.toLocaleTimeString([], o); }
};

export function showStartInfo(box) {
  const draw = () => {
    const now = Date.now();
    const shows = [showNoticeText(nextShow(now), now, t, clock), sunsetNoticeText(nextSunset(now), now, t, clock)];
    const part = (cls, title, ...kids) => el('section', cls, el('h3', '', title), ...kids);
    box.replaceChildren(
      part('si-shows', t('daily.schedule'), ...shows.map((s) => el('p', '', el('b', '', s.label), el('span', '', s.text)))),
      part('si-news', '🆕 ' + t('news.title'), ...START_NEWS.map((n) => el('p', '', localName(n)))),
      part('si-keys', '⌨️ ' + t('keys.title'), el('div', '', ...KEYS.map(([k, name]) => el('span', '', ...k.split(' ').map((c) => el('kbd', c.length > 1 ? 'wide' : '', c)), ' ' + t('keys.' + name))))),
    );
    box.hidden = false;
  };
  draw();
  const off = onLanguageChange(draw);
  const timer = setInterval(() => { // (the countdown, until you are in town)
    if (box.closest('#start')?.hidden) { clearInterval(timer); off(); } else draw();
  }, 15000);
}
