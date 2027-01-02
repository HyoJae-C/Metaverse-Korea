// Jongmyo Shrine on the street (data/jongmyo.js): the guide and the
// grandpas, the stone path's manners (the spirits' middle strip: told once),
// and the ritual dance on Jeongjeon's terrace (core/jongmyo-show.js).
// Loaded near the shrine by game/jongmyo-door.js.
import { JongmyoShow } from '../core/jongmyo-show.js';
import { JONGMYO, JongmyoBook, onSamdo, inBox, RITE_WATCH } from '../data/jongmyo.js';
import { L, fmt } from '../ui/pocha-ui.js';

export const JM_TEXT = {
  ask: { en: 'Ask the guide', ko: '해설사에게 묻기', ja: '解説員に聞く', zh: '问讲解员' },
  hi: { en: 'Say hi to the grandpas', ko: '어르신께 인사하기', ja: 'おじいさんにあいさつ', zh: '和老爷爷打招呼' },
  enter: { en: 'Enter Jongmyo', ko: '종묘 입장', ja: '宗廟に入る', zh: '进入宗庙' },
  leave: { en: 'Leave Jongmyo', ko: '종묘에서 나가기', ja: '宗廟を出る', zh: '离开宗庙' },
  sindo: { en: '🛤️ You\'re on the sindo, the middle path for the ancestors\' spirits. When you can, please walk on the side paths.', ko: '🛤️ 가운데 길은 조상의 혼령이 다니는 신도예요. 되도록 양옆 길로 걸어 주세요.', ja: '🛤️ 中央の道は祖先の霊が通る神道です。なるべく両脇の道を歩いてください。', zh: '🛤️ 中间的路是祖先神灵走的神道，请尽量走两侧的路。', es: '🛤️ Estás en el sindo, el camino central de los espíritus de los antepasados. Si puedes, camina por los laterales.', id: '🛤️ Kamu di sindo, jalur tengah untuk arwah leluhur. Kalau bisa, jalanlah di jalur samping.', vi: '🛤️ Bạn đang ở sindo, lối giữa dành cho linh hồn tổ tiên. Nếu được, hãy đi lối hai bên.', fr: '🛤️ Tu es sur le sindo, l\'allée centrale des esprits des ancêtres. Si tu peux, marche sur les côtés.', pt: '🛤️ Você está no sindo, o caminho do meio para os espíritos dos ancestrais. Se puder, ande pelos lados.', th: '🛤️ คุณอยู่บนซินโด ทางกลางของวิญญาณบรรพบุรุษ ถ้าทำได้ กรุณาเดินทางด้านข้าง', ar: '🛤️ أنت على السيندو، الممر الأوسط لأرواح الأجداد. إن أمكن، امشِ على الممرين الجانبيين.' },
  manners: { en: '🙇 You walked the stone path the right way, off the spirits\' strip! (+🪙 {c})', ko: '🙇 혼령의 길을 밟지 않고 돌길을 바르게 걸었어요! (+🪙 {c})', ja: '🙇 霊の道を踏まずに石畳を正しく歩きました！（+🪙 {c}）', zh: '🙇 没有踩神灵的路，正确地走完了石路！（+🪙 {c}）' },
  mannersLedger: { en: 'Jongmyo manners', ko: '종묘 예절', ja: '宗廟のマナー', zh: '宗庙礼仪' },
  rite: { en: '🥁 You watched the ilmu, the ritual dance of Jongmyo Jeryeak. (+🪙 {c})', ko: '🥁 종묘제례악의 일무를 끝까지 지켜봤어요. (+🪙 {c})', ja: '🥁 宗廟祭礼楽の佾舞を見届けました。（+🪙 {c}）', zh: '🥁 看完了宗庙祭礼乐的佾舞。（+🪙 {c}）' },
  riteLedger: { en: 'Jongmyo Jeryeak', ko: '종묘제례악 관람', ja: '宗廟祭礼楽の観覧', zh: '观看宗庙祭礼乐' },
};

// `cameFromFar`: you were outside before this loaded, so arriving inside
// counts as walking in.
export function createJongmyo(game, cameFromFar = false) {
  const { scene, at: [ox, oz], camera, wallet, shop } = game;
  const show = new JongmyoShow(scene, [ox, oz], game.labels);
  const book = new JongmyoBook();
  let cardNo = 0, watch = 0, welcomed = false, wasIn = cameFromFar ? false : null;
  const card = (item, sub) => game.card(item, { sub, view: 'jm' });
  function act(p) {
    if (!game.onStreet()) return null;
    // Enter from in front of the stamp; leave from just inside the gate.
    const { entry } = JONGMYO;
    if (Math.hypot(p.x - ox - entry.at[0], p.z - oz - entry.at[1]) < entry.r) return { key: 'jm-enter', label: '🏛️ ' + L(JM_TEXT.enter), run: () => game.moveTo(entry.inside[0] + ox, entry.inside[1] + oz, Math.PI) };
    if (Math.hypot(p.x - ox - entry.leave.at[0], p.z - oz - entry.leave.at[1]) < entry.leave.r) return { key: 'jm-leave', label: '🚪 ' + L(JM_TEXT.leave), run: () => game.moveTo(entry.out[0] + ox, entry.out[1] + oz, 0) };
    if (show.nearGuide(p.x, p.z)) return { key: 'jm-guide', label: 'ℹ️ ' + L(JM_TEXT.ask), run: () => {
      show.greetGuide(p.x, p.z);
      const n = cardNo++ % JONGMYO.guideCards.length;
      card(JONGMYO.guideCards[n], `${n + 1} / ${JONGMYO.guideCards.length}`);
    } };
    const e = show.nearElder(p.x, p.z);
    if (e) return { key: 'jm-elder:' + e.home.x, label: '👴 ' + L(JM_TEXT.hi), run: () => show.greetElder(e, p.x, p.z) };
    return null;
  }
  // Each frame on the street: the walk through the gate, the stone path, the rite.
  function update(p, dt, w, h, placeLabels) {
    show.update(dt, p, camera, w, h, placeLabels);
    const x = p.x - ox, z = p.z - oz;
    const inside = inBox(x, z, JONGMYO.wall);
    if (inside && wasIn === false) { // walked in through Oedaemun
      book.enter();
      if (!welcomed && game.onStreet() && !game.spaceBusy()) {
        welcomed = true;
        const c = JONGMYO.welcome;
        card({ icon: '🏛️', name: c.title, text: c.text }, '🛤️ ' + L(c.rules));
      }
    }
    wasIn = inside;
    if (!inside) { watch = 0; return; }
    // On the spirits' strip: you may cross or walk it (going round is a long
    // way, Yozi 2026-12-05), but the manners are shown once a visit and the
    // clean-walk coins are lost.
    if (onSamdo(x, z) === 'sindo' && book.step()) shop.toast(L(JM_TEXT.sindo));
    if (inBox(x, z, JONGMYO.jeongjeon.woldae)) {
      const c = book.arrive();
      if (c) { wallet.add(c, { name: JM_TEXT.mannersLedger }, { r: 'view', once: 'jongmyo:manners' }); game.refreshWallet(); game.me.play('bow'); shop.toast(fmt(L(JM_TEXT.manners), { c })); }
    }
    if (show.watching(p.x, p.z) && !book.rite) {
      if ((watch += dt) >= RITE_WATCH) {
        const c = book.watched();
        if (c) { wallet.add(c, { name: JM_TEXT.riteLedger }, { r: 'view', once: 'jongmyo:rite' }); game.refreshWallet(); game.me.play('clap'); shop.toast(fmt(L(JM_TEXT.rite), { c })); }
      }
    } else watch = 0;
  }
  return { act, update, hideLabels: () => show.hideLabels() };
}
