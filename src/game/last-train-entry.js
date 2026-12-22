// The way into 「00:17, 없는 막차」: a button on Seoul Station's route map
// (main.js: openRouteMap). The escape room is its own interior behind the
// station, as the haunted house is behind the park: its door leads back to
// the route map. Loaded when that map is opened.
// The room: core/escape-train.js; its rules: core/escape-train-rules.js.
export const TRAIN_STORE = {
  id: 'seoul-last-train-escape', category: 'play', workshop: 'escape', escapeRoom: 'train', size: 'escape-train',
  name: { en: '00:17, the Train That Isn\'t There', ko: '00:17, 없는 막차', ja: '00:17、ないはずの終電', zh: '00:17，不存在的末班车' },
  tagline: { en: 'Escape room · Seoul Station', ko: '방탈출 · 서울역', ja: '脱出ゲーム・ソウル駅', zh: '密室逃脱 · 首尔站' },
  // (the one on night duty at the desk: 역무 backwards. Yozi 2026-12-18)
  clerkName: { en: 'Station staff Kim Mu-yeok', ko: '역무원 김무역', ja: '駅務員 キム・ムヨク', zh: '站务员 金武域' },
  clerkLook: { model: 'jacket-indigo', pants: 'navy', shoes: 'black', head: 'cap-black', hair: 'black', hairStyle: 'short', skin: 'light' }, // (the station's uniform)
  // (the label on the door that leads back)
  back: { en: 'Back to the station', ko: '역으로 돌아가기', ja: '駅に戻る', zh: '回到车站', es: 'Volver a la estación', fr: 'Retour à la gare', id: 'Kembali ke stasiun', th: 'กลับไปที่สถานี', vi: 'Trở lại nhà ga', pt: 'Voltar à estação', ar: 'العودة إلى المحطة' },
  colors: { sign: '#1f3350', awning: '#2b5fa8', accent: '#ffb02e', seat: '#2b5fa8' },
  products: [],
};

// The button above the map. enter(store): walk in (main.js).
export function addEntry(panel, before, { t, enter }) {
  if (panel.querySelector('#last-train-entry')) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.id = 'last-train-entry';
  b.style.cssText = 'min-height:44px;margin:4px 0 8px';
  b.textContent = '🗝️ ' + t('escape.train.title');
  b.onclick = () => enter(TRAIN_STORE);
  panel.insertBefore(b, before);
}
