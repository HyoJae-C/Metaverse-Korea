// First thing the page runs: show the language step of the start screen
// right away, and download the game (main.js, about 1 MB) behind it.
//
// main.js is big, and a phone needs seconds to download and start it. This
// file is tiny, so the start screen is usable almost at once and the game
// arrives while the player picks a language. "Next" stays disabled until
// main.js has set up the following steps (it enables the button).
import './core/phone-preview.js'; // operators' phone view (admin.html): before anything reads the device
import './core/domain-move.js'; // first: brings a save over from the old address
import { setLanguage, getSavedLanguage, loadLanguage, detectLanguage } from './core/i18n.js';
import { renderLangDropdown } from './ui/lang-picker.js';
import { isIOS } from './core/install.js';

const $ = (id) => document.getElementById(id);
// Each phone gets its own tool tab, decided once here (style.css): Android a
// bar along the bottom (also when Chrome hides "Android" from the user agent),
// iPhone / iPad a column above the emote button.
{
  const nav = navigator;
  const android = /Android/i.test(nav.userAgent) || nav.userAgentData?.platform === 'Android';
  if (android) document.documentElement.classList.add('android');
  else if (isIOS(nav.userAgent, nav.platform, nav.maxTouchPoints || 0)) document.documentElement.classList.add('ios');
}

const game = import('./main.js'); // start downloading now; main.js takes over when it runs
$('next-btn').disabled = true;

const code = getSavedLanguage() || detectLanguage(); // the browser's language until you pick one
await loadLanguage(code);
// main.js may already be running on a fast connection: then it drew the picker.
if (!document.body.dataset.gameUp) {
  setLanguage(code);
  const pick = (c) => {
    setLanguage(c);
    if (!document.body.dataset.gameUp) renderLangDropdown($('lang-grid'), pick);
  };
  renderLangDropdown($('lang-grid'), pick);
}
game.catch((e) => console.error('game failed to load', e)); // index.html offers a reload
