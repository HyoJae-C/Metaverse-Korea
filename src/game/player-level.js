// The traveler level on screen (core/player-level.js has the numbers; the
// server keeps the XP, supabase/150_player_level.sql): a "Lv 8" chip next to
// the money, a small card when tapped (progress to the next level, the next
// title, how XP comes), and a burst when the level goes up. The card opens
// with my own hopae, as others see it on my profile card, and shows the next
// post's plate small (Yozi 2026-12-18: "나는 내 프로필 카드를 못 보는 건가"). Asks the server
// a little after money moves (most XP comes with a receipt) and once a
// minute while the page is shown (fish and steps give XP without money).
//
// Downloaded after the wallet opens, only with a server wallet.
//   createPlayerLevel({ wallet, t, toast, before (the wallet chip), name() }) → { refresh(), gained(xp), level() }
import { bandOf, hopaeFont, hopaeOf, levelOf, nextTitle, readLevel, titleOf } from '../core/player-level.js';
import { localName } from '../core/i18n.js';
import '../ui/player-level.css';

const POLL_MS = 60000, AFTER_MONEY_MS = 2500, TIMEOUT_MS = 8000;

export function createPlayerLevel(game) {
  const { wallet, t } = game;
  let cur = null, busy = false, soon = 0, card = null, back = null, notes = null;

  const chip = document.createElement('button');
  chip.className = 'online coin-chip level-chip';
  chip.id = 'level-chip';
  chip.hidden = true;
  chip.setAttribute('aria-label', t('level.title'));
  game.before?.parentNode?.insertBefore(chip, game.before);
  chip.onclick = () => (card ? closeCard() : openCard());

  function paint() {
    if (!cur) return;
    chip.hidden = false;
    chip.textContent = 'Lv ' + cur.lv;
    // Lv and the money sit on my own post's hopae: the Lv chip is its left
    // end with the tassel, the wallet its right end with the mark, the plate
    // stretched between them (Yozi 2026-12-19: "레벨이랑 돈 부분에 자기에
    // 맞는 호패로"). The cut points follow each plate (player-level.css).
    const h = hopaeOf(cur.lv);
    for (const el of [chip, game.before]) {
      if (!el) continue;
      el.classList.add('on-plate');
      el.classList.toggle('plate-dark', h.dark);
      el.style.setProperty('--plate', `url(${h.src})`);
      el.style.setProperty('--pl', h.l - 2);
      el.style.setProperty('--pr', h.r - 1);
    }
    if (card) fillCard();
  }

  async function refresh() {
    if (busy || !wallet?.client) return cur;
    busy = true;
    try {
      const res = await Promise.race([wallet.client.rpc('my_level'), new Promise((r) => setTimeout(() => r({ error: 'timeout' }), TIMEOUT_MS))]);
      const got = res?.error ? null : readLevel(res?.data);
      if (got) {
        const was = cur;
        cur = got;
        paint();
        if (was && got.lv > was.lv) burst(got.lv);
      }
    } catch { /* offline: try again later */ }
    busy = false;
    return cur;
  }

  function burst(lv) {
    const el = document.createElement('div');
    el.className = 'level-up';
    const b = bandOf(lv);
    const big = document.createElement('b');
    big.textContent = 'Lv ' + lv;
    big.style.background = b.c;
    big.style.color = b.ink;
    const s = document.createElement('span');
    s.textContent = t('level.up');
    el.append(s, big);
    document.body.append(el);
    setTimeout(() => el.remove(), 2800);
    const nt = nextTitle(lv - 1);
    if (nt && nt.lv === lv) game.toast?.(t('level.gotTitle', { title: t('level.rank.' + nt.id) }));
  }

  function fillCard() {
    const lv = cur || levelOf(0);
    // My hopae: the plate of my post with my name, the same as on my profile card (style.css .pc-plate).
    const mine = hopaeOf(lv.lv), my = card.querySelector('.lv-plate'), name = game.name?.() || '';
    my.className = 'pc-plate lv-plate on' + (mine.dark ? ' dark' : '');
    if (my.firstChild.getAttribute('src') !== mine.src) my.firstChild.src = mine.src;
    my.lastChild.textContent = name;
    my.lastChild.style.fontSize = hopaeFont(name) + 'cqw';
    my.lastChild.style.inset = mine.inset;
    card.querySelector('.lv-big').textContent = 'Lv ' + lv.lv;
    card.querySelector('.lv-rank').textContent = t('level.rank.' + titleOf(lv.lv).id);
    const note = card.querySelector('.lv-note'), words = notes?.[titleOf(lv.lv).id];
    note.hidden = !words;
    if (words) note.textContent = localName(words);
    const pct = lv.need ? Math.min(100, Math.round((lv.into / lv.need) * 100)) : 100;
    card.querySelector('.lv-bar i').style.width = pct + '%';
    card.querySelector('.lv-num').textContent = lv.need ? t('level.toNext', { n: (lv.need - lv.into).toLocaleString(), lv: lv.lv + 1 }) : t('level.top');
    const nt = nextTitle(lv.lv);
    const nx = card.querySelector('.lv-next');
    card.querySelector('.lv-nextbox').hidden = !nt;
    if (nt) nx.textContent = t('level.nextTitle', { lv: nt.lv, title: t('level.rank.' + nt.id) });
    // The plate that post brings, small and a little faded.
    const np = card.querySelector('.lv-nplate');
    np.hidden = !nt;
    if (nt && np.getAttribute('src') !== hopaeOf(nt.lv).src) np.src = hopaeOf(nt.lv).src;
  }

  // The window opens in the middle of the screen over a dim ground (tap the
  // ground to close). The plate sits alone on a bright stage at the top so it
  // is the first thing seen (Yozi: "명찰이 묻히면 안 되게").
  function openCard() {
    back = document.createElement('div');
    back.className = 'level-back';
    back.onclick = (e) => { if (e.target === back) closeCard(); };
    card = document.createElement('div');
    card.className = 'level-card';
    card.setAttribute('role', 'dialog');
    card.innerHTML = '<button class="sheet-x" aria-label="Close">✕</button><small class="lv-head"></small>'
      + '<div class="lv-stage"><div class="pc-plate lv-plate"><img alt="" width="372" height="96" /><span></span></div></div>'
      + '<div class="lv-line"><b class="lv-big"></b><span class="lv-rank"></span></div><p class="lv-note" hidden></p>'
      + '<div class="lv-bar"><i></i></div><p class="lv-num"></p>'
      + '<div class="lv-nextbox"><p class="lv-next"></p><img class="lv-nplate" alt="" width="372" height="96" hidden /></div><p class="lv-how"></p>';
    card.querySelector('.lv-head').textContent = t('level.title');
    card.querySelector('.lv-how').textContent = t('level.how');
    card.querySelector('.sheet-x').onclick = closeCard;
    back.append(card);
    document.body.append(back);
    fillCard();
    refresh();
    if (!notes) import('../data/rank-notes.js').then((m) => { notes = m.RANK_NOTES; if (card) fillCard(); }).catch(() => {});
  }
  function closeCard() { back?.remove(); back = null; card = null; }

  wallet.onChange?.(() => { clearTimeout(soon); soon = setTimeout(refresh, AFTER_MONEY_MS); });
  setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, POLL_MS);
  refresh();
  // A game round gave XP (core/xp-play.js): "+25 XP" rising from the chip, then the new level.
  function gained(xp) {
    const r = chip.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'xp-float';
    f.textContent = '+' + xp + ' XP';
    if (!chip.hidden) { f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.bottom + 4 + 'px'; }
    document.body.append(f);
    setTimeout(() => f.remove(), 1600);
    refresh();
  }
  return { refresh, gained, level: () => cur };
}
