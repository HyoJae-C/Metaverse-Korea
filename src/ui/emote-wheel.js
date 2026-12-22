// Emote wheel: one 😊 button. Press and drag onto a petal, then let go to
// send it; or tap to open the wheel and tap a petal. Keys 1–9 also work.
// In some rooms a few petals change to suit the place (data/emotes.js
// ROOM_EMOTES; game.room(): the room's store.workshop, or null outside).
// With a dance learned at Modu Dance Academy (core/dance-slots.js), one 💃
// petal opens the learned dances in place of the petals (↩ goes back), so
// the wheel stays the same size however many dances there are (Yozi
// 2026-12-02). Not in those rooms.
// The 💬 petal opens the quick chat lines (data/quick-chat.js, sent by
// game/quick-chat.js): set words everyone reads in their own language.
import { ownedPacks, emoteIn, ROOM_EMOTES, danceEmote, partDanceId } from '../data/emotes.js';
import { showBubble } from '../core/players.js';
import { learnedDances, danceProgress, onDanceSlots } from '../core/dance-slots.js';
import { DANCE_IDS, learnedBeats } from '../core/dance-moves.js';
import { QUICK_LINES } from '../data/quick-chat.js';
import { t } from '../core/i18n.js';

export function createEmoteWheel(game) {
  const { $, missionEvent, myLabel } = game;
  const emoteBar = $('emotes');
  const emoteList = ownedPacks().flatMap((pack) => pack.emotes);
  const onWheel = emoteList.filter((em) => !em.off).length;
  $('keys-emote-range').textContent = `1–${Math.min(9, onWheel)}`;
  $('keys-emote-range').closest('li').hidden = !onWheel;
  onDanceSlots(() => { if (wheelOpen) openWheel(); });
  const here = (em) => (em.dance ? em : emoteIn(game.room?.(), em));
  function sendEmote(slot) {
    const em = here(slot);
    if (!em) return; // (hidden in this room)
    missionEvent('emote', em.anim || null); // (its move: someone with you copies it, game/today-people.js)
    if (game.onSquare()) missionEvent('squareEmote');
    // A dance still being learned: only as far as it's learned (core/dance-moves.js learnedBeats).
    const beats = em.dance ? learnedBeats(em.dance, danceProgress()[em.dance] || 0) : 0;
    if (em.dance) game.me.dance(em.dance, beats < 8 ? beats : 0);
    else if (em.anim) game.me.play(em.anim);
    showBubble(myLabel, $('labels'), em.emoji);
    game.net.sendEmote(em.dance ? partDanceId(em.dance, beats) : em.id);
  }
  const petals = emoteList.map((em, i) => {
    const b = document.createElement('button');
    b.textContent = em.emoji;
    b.setAttribute('aria-label', em.id);
    // Fan out in a quarter circle above and to the left of the main button.
    // Rings of 3, 4 and 5 petals so up to 12 fit without overlapping.
    b.onclick = (e) => { e.stopPropagation(); sendEmote(em); closeWheel(); };
    emoteBar.appendChild(b);
    return b;
  });
  // The 💃 petal opens the dances; ↩ comes back to the emotes.
  const petal = (text, cls, label, onclick) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.className = cls;
    b.setAttribute('aria-label', label);
    b.hidden = true;
    b.onclick = (e) => { e.stopPropagation(); onclick(); };
    emoteBar.appendChild(b);
    return b;
  };
  let dancing = false; // showing the dances
  const danceBtn = petal('💃', 'emote-dance-open', 'dances', () => { dancing = true; openWheel(); });
  const backBtn = petal('↩', 'emote-dance-back', 'emotes', () => { dancing = false; openWheel(); });
  // 💬: the quick chat lines in a small grid above the button, ↩ comes back.
  let talking = false;
  const quickBtn = petal('💬', 'emote-quick-open', t('qc.open'), () => { talking = true; dancing = false; openWheel(); });
  const quickPanel = document.createElement('div');
  quickPanel.className = 'quick-chat';
  quickPanel.hidden = true;
  quickPanel.setAttribute('role', 'menu');
  quickPanel.setAttribute('aria-label', t('qc.open'));
  for (const line of QUICK_LINES) {
    const b = document.createElement('button');
    b.setAttribute('role', 'menuitem');
    b.dataset.line = line.id;
    b.append(Object.assign(document.createElement('span'), { textContent: line.emoji }), document.createTextNode(''));
    b.onclick = (e) => { e.stopPropagation(); game.quick?.()?.send(line); closeWheel(); };
    quickPanel.appendChild(b);
  }
  const quickBack = Object.assign(document.createElement('button'), { className: 'quick-back', textContent: '↩' });
  quickBack.setAttribute('aria-label', 'emotes');
  quickBack.onclick = (e) => { e.stopPropagation(); talking = false; openWheel(); };
  quickPanel.appendChild(quickBack);
  emoteBar.appendChild(quickPanel);
  const dancePetals = DANCE_IDS.map((m) => {
    const em = danceEmote(m);
    const b = petal(em.emoji, 'emote-dance', em.id, () => { sendEmote(em); closeWheel(); });
    b.dataset.move = m;
    return b;
  });
  function place(b, i, total) {
    const ring = i < 3 ? 0 : i < 7 ? 1 : 2;
    const start = [0, 3, 7][ring];
    const n = Math.min([3, 4, 5][ring], total - start);
    const ang = Math.PI / 2 + (n > 1 ? ((i - start) / (n - 1)) : 0.5) * (Math.PI / 2);
    const r = [80, 140, 200][ring];
    b.style.setProperty('--dx', `${Math.cos(ang) * r}px`);
    b.style.setProperty('--dy', `${-Math.sin(ang) * r}px`);
  }
  let wheelOpen = false, dragHot = null, dragStart = null;
  function openWheel() {
    const mine = ROOM_EMOTES[game.room?.()] ? [] : learnedDances(); // (no dancing in the cathedral, the dharma halls, the cemetery)
    if (!mine.length) dancing = false;
    const canTalk = !!game.quick?.()?.ok;
    if (!canTalk) talking = false;
    quickPanel.hidden = !talking;
    if (talking) for (const b of quickPanel.querySelectorAll('[data-line]')) b.lastChild.textContent = ' ' + t('qc.' + b.dataset.line); // (in the language now chosen)
    petals.forEach((b, i) => { const em = here(emoteList[i]); b.hidden = talking || dancing || !em; if (em) { b.textContent = em.emoji; b.setAttribute('aria-label', em.id); } });
    // The petals shown here, side by side with no gaps (some are off the wheel or hidden in this room).
    const showing = petals.filter((b, i) => here(emoteList[i]));
    const open = !talking && !dancing && mine.length > 0 && showing.length < 12;
    const talk = !talking && !dancing && canTalk && showing.length + (open ? 1 : 0) < 12;
    danceBtn.hidden = !open;
    quickBtn.hidden = !talk;
    if (!dancing && !talking) {
      const total = showing.length + (open ? 1 : 0) + (talk ? 1 : 0);
      showing.forEach((b, i) => place(b, i, total));
      if (open) place(danceBtn, showing.length, total);
      if (talk) place(quickBtn, total - 1, total);
    }
    const shown = dancePetals.filter((b) => dancing && mine.includes(b.dataset.move));
    dancePetals.forEach((b) => { b.hidden = !shown.includes(b); });
    shown.forEach((b, i) => place(b, i, shown.length + 1));
    backBtn.hidden = !dancing;
    if (dancing) place(backBtn, shown.length, shown.length + 1);
    wheelOpen = true; emoteBar.hidden = false; $('emote-wheel').classList.add('open');
  }
  function closeWheel() {
    wheelOpen = false; dancing = false; talking = false; quickPanel.hidden = true; emoteBar.hidden = true; $('emote-wheel').classList.remove('open');
    [...petals, ...dancePetals].forEach((p) => p.classList.remove('hot'));
    dragHot = null;
  }
  const mainBtn = $('emote-main');
  mainBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    mainBtn.setPointerCapture(e.pointerId);
    dragStart = { x: e.clientX, y: e.clientY, wasOpen: wheelOpen, moved: false };
    openWheel();
  });
  mainBtn.addEventListener('pointermove', (e) => {
    if (!dragStart) return;
    if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 12) dragStart.moved = true;
    dragHot = null;
    let best = 44;
    for (const p of dancing ? dancePetals.filter((b) => !b.hidden) : petals) {
      const r = p.getBoundingClientRect();
      const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      if (d < best) { best = d; dragHot = p; }
    }
    [...petals, ...dancePetals].forEach((p) => p.classList.toggle('hot', p === dragHot));
  });
  const endDrag = () => {
    if (!dragStart) return;
    const { moved, wasOpen } = dragStart;
    dragStart = null;
    if (dragHot) { sendEmote(dragHot.dataset.move ? danceEmote(dragHot.dataset.move) : emoteList[petals.indexOf(dragHot)]); closeWheel(); }
    else if (moved || wasOpen) closeWheel(); // dragged off, or tapped again to close
    // a plain tap leaves the wheel open for tapping a petal
  };
  mainBtn.addEventListener('pointerup', endDrag);
  mainBtn.addEventListener('pointercancel', () => { dragStart = null; closeWheel(); });
  addEventListener('pointerdown', (e) => { if (wheelOpen && !e.target.closest('#emote-wheel')) closeWheel(); });
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    const n = Number(e.key);
    const shown = emoteList.filter((em) => here(em));
    if (n >= 1 && n <= shown.length) sendEmote(shown[n - 1]);
  });
  return { get wheelOpen() { return wheelOpen; }, closeWheel };
}
