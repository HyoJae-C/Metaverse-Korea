// Level rewards you pick once (Yozi 2026-12-27: "돗자리 저 둘 중에 고르게",
// "50부터", "이미 달성한 사람은 바로 창에 뜨게"). The first: at Lv 50, one of
// two fireworks picnic mats (core/picnic-mat.js MAT_PRIZES, colour 4 and 5),
// spread on a park's lawn like any mat (game/picnic.js). A window comes up
// as soon as the game knows your level is 50 or more and you have not
// picked yet; the server keeps the pick and its receipt (supabase/165,
// level_prize_get / level_prize_pick), so it is once per account on every
// device. Until 165 is run the server says nothing and no window comes.
//   offerLevelPrize({ wallet, bag, t, toast, lv })
import { fireworksCanvas } from '../core/picnic-mat.js';

const KIND = 'mat50', AT = 50, COLOURS = [4, 5];
let busy = false, done = false;

export async function offerLevelPrize({ wallet, bag, t, toast, lv }) {
  const c = wallet?.client;
  if (busy || done || !c?.rpc || !(lv >= AT)) return;
  busy = true;
  try {
    const res = await c.rpc('level_prize_get', { p_kind: KIND });
    if (res?.error || !res?.data) return; // (not on the server yet, or offline: ask again later)
    if (res.data.c != null) { done = true; return; } // (picked already, here or on another device)
    done = await ask({ c, bag, t, toast });
  } catch { /* offline: try again later */ } finally { busy = false; }
}

// The window: the two mats side by side, pick one. Resolves true once one
// is in the bag (closing it asks again the next time the level is read).
function ask({ c, bag, t, toast }) {
  return new Promise((resolve) => {
    const back = document.createElement('div');
    back.className = 'level-back';
    const card = document.createElement('div');
    card.className = 'level-card level-prize';
    card.setAttribute('role', 'dialog');
    const x = document.createElement('button');
    x.className = 'sheet-x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Close');
    const head = document.createElement('small'); head.className = 'lv-head'; head.textContent = t('level.prize.title', { n: AT });
    const say = document.createElement('p'); say.className = 'lv-how'; say.textContent = t('level.prize.pick');
    const row = document.createElement('div'); row.className = 'lp-row';
    const close = (ok) => { back.remove(); resolve(ok); };
    x.onclick = () => close(false);
    for (const k of COLOURS) {
      const b = document.createElement('button');
      b.className = 'lp-pick';
      const pic = fireworksCanvas(k);
      const name = document.createElement('span'); name.textContent = t('level.prize.mat' + k);
      b.append(pic, name);
      b.onclick = async () => {
        if (bag.fullFor?.({ kind: 'gift', g: 'mat', c: k, name: name.textContent, icon: '🎆' })) { toast(t('level.prize.full')); return; }
        row.querySelectorAll('button').forEach((o) => { o.disabled = true; });
        const res = await Promise.resolve(c.rpc('level_prize_pick', { p_kind: KIND, p_c: k })).catch((e) => ({ error: e })); // (an rpc is only a thenable: no .catch of its own)
        if (res?.error || !res?.data) { toast(t('level.prize.later')); close(false); return; }
        const got = res.data.c;
        if (!res.data.again) bag.add({ kind: 'gift', sips: 1, name: t('level.prize.mat' + got), icon: '🎆', g: 'mat', c: got, op: res.data.op });
        toast('🎆 ' + t('level.prize.got', { name: t('level.prize.mat' + got) }));
        close(true);
      };
      row.append(b);
    }
    card.append(x, head, say, row);
    back.append(card);
    if (!document.getElementById('level-prize-css')) {
      const st = document.createElement('style');
      st.id = 'level-prize-css';
      st.textContent = '.level-prize .lp-row{display:flex;gap:10px;margin-top:10px}.level-prize .lp-pick{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px;border-radius:12px;border:2px solid #e5dccb;background:#fffaf0;font:inherit;cursor:pointer}.level-prize .lp-pick:hover{border-color:#e8c25a}.level-prize .lp-pick canvas{width:100%;height:auto;border-radius:6px}.level-prize .lp-pick span{font-weight:700;font-size:13px}';
      document.head.append(st);
    }
    document.body.append(back);
  });
}
