// How to put on the lipstick or blush you just bought (Yozi 2026-12-30: buyers
// didn't know it had to come out of the bag first): a card with the way to it,
// 🎒 › 🪞 › 💄 › Apply, and a button that opens the bag right there. Shown after
// buying until you have put one on yourself (game/lipstick.js), and only
// downloaded then.
import { L, fmt } from '../ui/pocha-ui.js';
import { t } from '../core/i18n.js';
import { BAG_TEXT } from '../ui/bag-ui.js';
import { LIPSTICK_TEXT } from '../core/lipstick.js';
import './lipstick-how.css';

export const HOW_TEXT = {
  title: { en: 'You bought {name}!', ko: '{name} 샀어요!', ja: '{name}を買いました！', zh: '买了{name}！', es: '¡Compraste {name}!', ar: 'اشتريت {name}!', vi: 'Bạn đã mua {name}!', fr: 'Vous avez acheté {name} !', pt: 'Você comprou {name}!', th: 'ซื้อ {name} แล้ว!', id: 'Kamu membeli {name}!' },
  how: { en: 'It\'s not on yet. Take it out of your bag and put it on.', ko: '아직 바른 게 아니에요. 가방에서 꺼내서 발라 주세요.', ja: 'まだぬっていません。バッグから出してぬりましょう。', zh: '现在还没涂上。从背包里拿出来涂吧。', es: 'Aún no lo llevas puesto. Sácalo de la bolsa y aplícalo.', ar: 'لم يوضع بعد. أخرجه من الحقيبة وضعه.', vi: 'Bạn chưa thoa đâu. Hãy lấy ra khỏi túi rồi thoa nhé.', fr: 'Il n\'est pas encore appliqué. Sortez-le du sac et appliquez-le.', pt: 'Ainda não está aplicado. Tire da bolsa e aplique.', th: 'ยังไม่ได้ทานะ หยิบออกจากกระเป๋าแล้วทาได้เลย', id: 'Belum terpakai. Keluarkan dari tas, lalu pakai.' },
  open: { en: 'Take it out', ko: '가방에서 꺼내기', ja: 'バッグから出す', zh: '从背包拿出来', es: 'Sacarlo de la bolsa', ar: 'أخرجه من الحقيبة', vi: 'Lấy ra khỏi túi', fr: 'Le sortir du sac', pt: 'Tirar da bolsa', th: 'หยิบออกจากกระเป๋า', id: 'Keluarkan dari tas' },
};

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
let card = null;

// icon, name, dot (its colour); open(): the bag, on the page that has it.
export function showLipstickHow({ icon, name, dot, open }) {
  card?.remove();
  const box = card = el('div', 'sheet order-panel stick-how');
  const close = () => box.remove();
  const x = el('button', 'sheet-x', '✕');
  x.setAttribute('aria-label', t('order.close'));
  x.onclick = close;
  const title = el('h3', null, `${icon} ${fmt(L(HOW_TEXT.title), { name })} `);
  const shade = el('i', 'stick-how-dot');
  shade.style.background = dot;
  title.append(shade);
  const steps = el('ol', 'stick-how-steps');
  for (const [pic, label] of [['🎒', L(BAG_TEXT.tabBag)], ['🪞', t('style.title')], ['💄', L(BAG_TEXT.beautyTab)], ['👆', L(LIPSTICK_TEXT.apply)]]) {
    const li = el('li');
    li.append(el('span', null, pic), el('small', null, label));
    steps.append(li);
  }
  const go = el('button', 'primary', '🎒 ' + L(HOW_TEXT.open));
  go.onclick = () => { close(); open(); };
  const actions = el('div', 'order-actions');
  actions.append(go);
  box.append(x, title, el('p', 'order-hint', L(HOW_TEXT.how)), steps, actions);
  document.getElementById('hud').append(box);
  document.getElementById('bag-btn')?.addEventListener('click', close, { once: true }); // (on their way there already)
}
