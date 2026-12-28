// Star Coin Noraebang: sing with your own microphone in one of its glass rooms
// (core/noraebang-hall.js), one person to a room (Yozi 2026-12-29).
//
// The camera goes up to the booth's screen, which plays the song's words and
// tune (ui/noraebang-screen.js). What the microphone hears is judged on this
// device (core/noraebang-rules.js) and never recorded or sent; only the score
// goes out, as the old rhythm game's does. Whoever can't use a microphone
// plays that rhythm game (ui/karaoke-ui.js) from the same desk.
//
// No money for a score: the browser decides it.
import * as THREE from 'three';
import './noraebang.css';
import { BOOTHS, ROOM_NORAEBANG } from '../core/noraebang-hall.js';
import { HEARD, Judge, pitchOf, rmsOf } from '../core/noraebang-rules.js';
import { backing, envelope } from '../core/noraebang-sound.js';
import { SONGS } from '../data/noraebang-songs.js';
import { H, W, idle, result, singing } from '../ui/noraebang-screen.js';
import { getLanguage, localName } from '../core/i18n.js';
import { xpPlay } from '../core/xp-play.js';

const T = {
  pick: { en: 'Pick a song below', ko: '아래에서 노래를 골라 주세요', ja: '下で曲を選んでね', zh: '请在下方选歌', es: 'Elige una canción abajo', fr: 'Choisis une chanson en bas', pt: 'Escolha uma música abaixo', id: 'Pilih lagu di bawah', th: 'เลือกเพลงด้านล่าง', vi: 'Chọn bài hát bên dưới', ar: 'اختر أغنية بالأسفل' },
  start: { en: 'Mic on, sing!', ko: '마이크 켜고 시작', ja: 'マイクをつけて歌う', zh: '打开麦克风开唱', es: 'Micro y a cantar', fr: 'Micro et on chante', pt: 'Ligar microfone e cantar', id: 'Nyalakan mik, nyanyi!', th: 'เปิดไมค์แล้วร้องเลย', vi: 'Bật micro và hát', ar: 'شغّل الميكروفون وغنِّ' },
  ears: { en: "I'm wearing earphones", ko: '이어폰 꼈어요', ja: 'イヤホン使用中', zh: '我戴着耳机', es: 'Llevo auriculares', fr: "J'ai des écouteurs", pt: 'Estou com fones', id: 'Saya pakai earphone', th: 'ฉันใส่หูฟังอยู่', vi: 'Tôi đang đeo tai nghe', ar: 'أضع سماعات أذن' },
  tap: { en: 'Play without a mic', ko: '마이크 없이 하기', ja: 'マイクなしで遊ぶ', zh: '不用麦克风玩', es: 'Jugar sin micro', fr: 'Jouer sans micro', pt: 'Jogar sem microfone', id: 'Main tanpa mik', th: 'เล่นแบบไม่ใช้ไมค์', vi: 'Chơi không cần micro', ar: 'العب بلا ميكروفون' },
  private: { en: 'Your voice is scored on this device only. It is never recorded or sent.', ko: '목소리는 이 기기에서만 듣고 채점해요. 녹음하거나 보내지 않아요.', ja: '声はこの端末だけで採点します。録音も送信もしません。', zh: '你的声音只在本设备上评分，不会录音或上传。', es: 'Tu voz se puntúa solo en este dispositivo. No se graba ni se envía.', fr: "Ta voix est notée sur cet appareil seulement. Elle n'est ni enregistrée ni envoyée.", pt: 'Sua voz é avaliada só neste aparelho. Não é gravada nem enviada.', id: 'Suaramu dinilai hanya di perangkat ini. Tidak direkam atau dikirim.', th: 'เสียงของคุณให้คะแนนในเครื่องนี้เท่านั้น ไม่บันทึกและไม่ส่งออก', vi: 'Giọng hát chỉ được chấm trên thiết bị này. Không ghi âm, không gửi đi.', ar: 'يُقيَّم صوتك على هذا الجهاز فقط، ولا يُسجَّل ولا يُرسَل.' },
  allow: { en: 'Please allow the microphone.', ko: '마이크를 허용해 주세요.', ja: 'マイクを許可してください。', zh: '请允许使用麦克风。', es: 'Permite el micrófono.', fr: 'Autorise le micro.', pt: 'Permita o microfone.', id: 'Izinkan mikrofon.', th: 'กรุณาอนุญาตไมโครโฟน', vi: 'Hãy cho phép micro.', ar: 'اسمح باستخدام الميكروفون.' },
  blocked: { en: 'The microphone is blocked. Allow it in your browser settings, or play without a mic.', ko: '마이크가 막혀 있어요. 브라우저 설정에서 허용하거나 마이크 없이 해 보세요.', ja: 'マイクがブロックされています。ブラウザの設定で許可するか、マイクなしで遊んでね。', zh: '麦克风被阻止。请在浏览器设置中允许，或不用麦克风玩。', es: 'El micro está bloqueado. Permítelo en el navegador o juega sin micro.', fr: 'Le micro est bloqué. Autorise-le dans le navigateur ou joue sans micro.', pt: 'O microfone está bloqueado. Permita no navegador ou jogue sem ele.', id: 'Mikrofon diblokir. Izinkan di pengaturan browser, atau main tanpa mik.', th: 'ไมโครโฟนถูกบล็อก อนุญาตในการตั้งค่าเบราว์เซอร์ หรือเล่นแบบไม่ใช้ไมค์', vi: 'Micro bị chặn. Hãy cho phép trong trình duyệt hoặc chơi không cần micro.', ar: 'الميكروفون محظور. اسمح به في إعدادات المتصفح أو العب بدونه.' },
  none: { en: 'No microphone found. You can play without one.', ko: '마이크를 못 찾았어요. 마이크 없이도 할 수 있어요.', ja: 'マイクが見つかりません。マイクなしでも遊べます。', zh: '找不到麦克风。不用麦克风也能玩。', es: 'No hay micrófono. Puedes jugar sin él.', fr: 'Aucun micro trouvé. Tu peux jouer sans.', pt: 'Nenhum microfone encontrado. Dá para jogar sem.', id: 'Mikrofon tidak ditemukan. Bisa main tanpa mik.', th: 'ไม่พบไมโครโฟน เล่นแบบไม่ใช้ไมค์ก็ได้', vi: 'Không tìm thấy micro. Bạn vẫn chơi được.', ar: 'لا يوجد ميكروفون. يمكنك اللعب بدونه.' },
  wait: { en: 'Loading the song…', ko: '노래를 불러오는 중이에요…', ja: '曲を読み込み中…', zh: '正在加载歌曲…', es: 'Cargando la canción…', fr: 'Chargement de la chanson…', pt: 'Carregando a música…', id: 'Memuat lagu…', th: 'กำลังโหลดเพลง…', vi: 'Đang tải bài hát…', ar: 'جارٍ تحميل الأغنية…' },
  failed: { en: "The song didn't load. Try again.", ko: '노래를 못 불러왔어요. 다시 눌러 주세요.', ja: '曲を読み込めませんでした。もう一度押してね。', zh: '歌曲加载失败，请重试。', es: 'La canción no cargó. Prueba otra vez.', fr: "La chanson n'a pas chargé. Réessaie.", pt: 'A música não carregou. Tente de novo.', id: 'Lagu gagal dimuat. Coba lagi.', th: 'โหลดเพลงไม่ได้ ลองอีกครั้ง', vi: 'Không tải được bài hát. Thử lại nhé.', ar: 'لم تُحمَّل الأغنية. حاول مجددًا.' },
  mine: { en: 'My voice', ko: '내 목소리', ja: '自分の声', zh: '我的声音', es: 'Mi voz', fr: 'Ma voix', pt: 'Minha voz', id: 'Suaraku', th: 'เสียงของฉัน', vi: 'Giọng của tôi', ar: 'صوتي' },
  guide: { en: 'Singer', ko: '원래 목소리', ja: '歌手の声', zh: '原唱', es: 'Cantante', fr: 'Chanteur', pt: 'Cantor', id: 'Penyanyi', th: 'เสียงนักร้อง', vi: 'Ca sĩ', ar: 'المغني' },
  stop: { en: 'Stop', ko: '그만', ja: 'やめる', zh: '停止', es: 'Parar', fr: 'Arrêter', pt: 'Parar', id: 'Berhenti', th: 'หยุด', vi: 'Dừng', ar: 'إيقاف' },
  close: { en: 'Close', ko: '닫기', ja: '閉じる', zh: '关闭', es: 'Cerrar', fr: 'Fermer', pt: 'Fechar', id: 'Tutup', th: 'ปิด', vi: 'Đóng', ar: 'إغلاق' },
  points: { en: '{n}', ko: '{n}점', ja: '{n}点', zh: '{n}分', es: '{n}', fr: '{n}', pt: '{n}', id: '{n}', th: '{n}', vi: '{n}', ar: '{n}' },
  score: { en: 'Score', ko: '점수', ja: '得点', zh: '得分', es: 'Puntos', fr: 'Score', pt: 'Pontos', id: 'Skor', th: 'คะแนน', vi: 'Điểm', ar: 'النتيجة' },
  rhythm: { en: 'Timing', ko: '박자', ja: 'リズム', zh: '节奏', es: 'Ritmo', fr: 'Rythme', pt: 'Ritmo', id: 'Ritme', th: 'จังหวะ', vi: 'Nhịp', ar: 'الإيقاع' },
  tune: { en: 'Pitch', ko: '음정', ja: '音程', zh: '音准', es: 'Afinación', fr: 'Justesse', pt: 'Afinação', id: 'Nada', th: 'ระดับเสียง', vi: 'Cao độ', ar: 'النغمة' },
  good: { en: 'Good!', ko: '좋아요!', ja: 'いいね！', zh: '不错！', es: '¡Bien!', fr: 'Bien !', pt: 'Boa!', id: 'Bagus!', th: 'ดีมาก!', vi: 'Hay!', ar: 'جيد!' },
  great: { en: 'Perfect!', ko: '딱 맞아요!', ja: 'ぴったり！', zh: '太准了！', es: '¡Perfecto!', fr: 'Parfait !', pt: 'Perfeito!', id: 'Pas banget!', th: 'เป๊ะ!', vi: 'Chuẩn!', ar: 'ممتاز!' },
  r95: { en: 'You could be a singer!', ko: '가수 해도 되겠어요!', ja: '歌手になれるよ！', zh: '可以出道了！', es: '¡Podrías ser cantante!', fr: 'Tu pourrais être chanteur !', pt: 'Você podia ser cantor!', id: 'Bisa jadi penyanyi!', th: 'เป็นนักร้องได้เลย!', vi: 'Làm ca sĩ được đấy!', ar: 'يمكنك أن تصبح مغنيًا!' },
  r80: { en: 'You lit up the room!', ko: '분위기 제대로 띄웠어요!', ja: '盛り上がったね！', zh: '气氛全被你带起来了！', es: '¡Qué ambientazo!', fr: "Quelle ambiance !", pt: 'Você animou a sala!', id: 'Suasananya jadi seru!', th: 'บรรยากาศสนุกสุด ๆ!', vi: 'Khuấy động cả phòng!', ar: 'أشعلتَ الأجواء!' },
  r50: { en: 'Warmed up? One more!', ko: '목 풀렸으니 한 곡 더!', ja: '喉が温まったね、もう一曲！', zh: '嗓子开了，再来一首！', es: '¿Ya calentaste? ¡Otra!', fr: 'Voix chaude ? Encore une !', pt: 'Aqueceu? Mais uma!', id: 'Sudah pemanasan? Satu lagi!', th: 'วอร์มแล้ว ร้องอีกเพลง!', vi: 'Ấm giọng rồi, thêm bài nữa!', ar: 'سخّنت صوتك؟ أغنية أخرى!' },
  r5: { en: 'Sing a little louder!', ko: '조금만 더 크게 불러 봐요!', ja: 'もう少し大きな声で！', zh: '再唱大声一点！', es: '¡Canta un poco más fuerte!', fr: 'Chante un peu plus fort !', pt: 'Cante um pouco mais alto!', id: 'Nyanyi lebih keras!', th: 'ร้องดังขึ้นอีกนิด!', vi: 'Hát to hơn chút nữa!', ar: 'غنِّ بصوت أعلى قليلًا!' },
  r0: { en: "We couldn't hear you", ko: '목소리가 안 들렸어요', ja: '声が聞こえなかったよ', zh: '没听到你的声音', es: 'No te oímos', fr: "On ne t'a pas entendu", pt: 'Não ouvimos você', id: 'Suaramu tidak terdengar', th: 'ไม่ได้ยินเสียงของคุณ', vi: 'Không nghe thấy giọng bạn', ar: 'لم نسمع صوتك' },
};
export const NORAEBANG_TEXT = T;
const say = (k, n) => localName(T[k], getLanguage()).replace('{n}', n);
say.song = (s) => localName(s.name, getLanguage());
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const audioSession = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* older Safari */ } };

// game: { room() (the built interior), me, others (the other players), lowSpec,
// onStart() / onEnd() (the street's music off and back), onScore(n), noMic() }
export function createNoraebang(game) {
  const root = el('div', 'nb'); root.hidden = true; document.body.append(root);
  let booth = null, screen = null, was = null, map = null, g = null; // the booth I am in, its screen and what it showed before
  let song = SONGS[0], state = 'idle', shownAt = 0, last = null, run = null, ears = false, actx = null, raf = 0, ui = null, turn = 0;
  const files = new Map(), clock = () => performance.now() / 1000, K = game.lowSpec ? 0.75 : 1;

  function desk() {
    const pick = el('div'), sing = el('div'), x = el('button', 'nb-x', '✕');
    x.setAttribute('aria-label', say('close')); x.onclick = close;
    const songs = SONGS.map((s) => {
      const b = el('button', null, say.song(s)); b.setAttribute('aria-pressed', s === song);
      b.onclick = () => { song = s; state = state === 'loading' ? state : 'idle'; songs.forEach((o) => o.setAttribute('aria-pressed', o === b)); };
      return b;
    });
    const note = el('p', null, say('private')), ear = el('button', null, '🎧 ' + say('ears')), go = el('button', 'nb-go', '🎤 ' + say('start')), tap = el('button', null, say('tap'));
    ear.setAttribute('aria-pressed', ears);
    ear.onclick = () => { ears = !ears; ear.setAttribute('aria-pressed', ears); };
    go.onclick = begin; tap.onclick = () => { close(); game.noMic(); };
    pick.append(...songs, note, ear, go, tap);
    const level = el('div', 'nb-level'), guide = el('label', null, say('guide')), vol = el('input'), stop = el('button', null, say('stop'));
    level.append(el('i')); Object.assign(vol, { type: 'range', min: 0, max: 100, value: 35 }); guide.append(vol);
    vol.oninput = () => { if (run) run.vol.gain.value = guide.hidden ? 0 : vol.value / 100; };
    stop.onclick = () => finish(false);
    sing.append(el('span', null, say('mine')), level, stop, guide); sing.hidden = true;
    root.replaceChildren(x, pick, sing); root.style.setProperty('--nb', booth.c);
    ui = { pick, sing, note, level, guide, vol };
  }
  const tell = (k) => { ui.note.textContent = say(k); ui.note.className = k === 'private' ? '' : 'nb-warn'; };

  function show(at) {
    const room = game.room();
    if (booth || !room?.screens?.[at]) return;
    document.activeElement?.blur?.();
    booth = BOOTHS[at]; screen = room.screens[at]; was = screen.material.map; state = 'idle';
    const cv = Object.assign(document.createElement('canvas'), { width: W * K, height: H * K });
    g = cv.getContext('2d'); g.scale(K, K);
    map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
    screen.material.map = map;
    desk(); root.hidden = false; document.body.classList.add('nb-on');
    addEventListener('keydown', onKey, true); document.addEventListener('visibilitychange', onHide);
    frame();
  }
  function close() {
    if (!booth) return;
    turn++; finish(false); cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey, true); document.removeEventListener('visibilitychange', onHide);
    screen.material.map = was; map.dispose(); booth = null;
    root.hidden = true; document.body.classList.remove('nb-on');
    for (const r of bodies()) r.visible = true;
  }
  // (walking, the bag's key and the rest wait; Tab and Enter work the desk)
  function onKey(e) {
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (!root.contains(e.target) || e.code !== 'Tab') e.stopImmediatePropagation();
  }
  const onHide = () => { if (document.hidden) finish(false); }; // (never listening out of sight)
  const bodies = () => [game.me.root, ...[...game.others()].map((p) => p.ch?.root).filter(Boolean)];

  // Up to the screen: all of it in view over the desk. Nobody stands in the way.
  function camera(cam) {
    const inside = (r) => Math.abs(r.position.z - booth.z) < 1.8 && r.position.x * booth.side > 1.5;
    for (const r of bodies()) r.visible = r !== game.me.root && !inside(r);
    const low = Math.min(0.55, root.offsetHeight / innerHeight), half = Math.tan(cam.fov * Math.PI / 360), top = ui.pick.hidden || innerWidth > 700 ? 1.08 : 1.2;
    const far = Math.min(4.6, Math.max(1.22 * top / 2 / half / (1 - low), 2.16 * 1.05 / 2 / half / cam.aspect));
    const x = booth.side * (ROOM_NORAEBANG.w / 2 - 0.12), y = 1.62 - low * half * far;
    cam.position.set(x - booth.side * far, y, booth.z); cam.lookAt(x, y, booth.z);
  }

  async function sounds(s) {
    if (!files.has(s.id)) {
      const load = async (f) => { const r = await fetch(import.meta.env.BASE_URL + f); if (!r.ok) throw new Error(f); return actx.decodeAudioData(await r.arrayBuffer()); };
      const [back, voice] = await Promise.all([s.file ? load(s.file) : backing(s, actx.sampleRate), s.voice ? load(s.voice) : null]);
      files.set(s.id, { back, voice, env: envelope(back) });
    }
    return files.get(s.id);
  }
  async function begin() {
    if (run || state === 'loading') return;
    state = 'loading';
    const mine = ++turn, s = song, drop = (st) => st?.getTracks().forEach((k) => k.stop());
    let stream = null;
    actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume();
    tell('allow'); audioSession('play-and-record');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no microphone');
      // (over speakers the browser takes the song back out of the mic; with earphones the voice comes as it is)
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !ears, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      audioSession('playback');
      if (mine === turn && booth) { state = 'idle'; tell(e.name === 'NotFoundError' ? 'none' : 'blocked'); }
      return;
    }
    try {
      if (mine === turn && booth) tell('wait');
      const f = await sounds(s);
      if (mine !== turn || !booth || document.hidden) { drop(stream); audioSession('playback'); if (booth && mine === turn) { state = 'idle'; tell('private'); } return; } // (left meanwhile)
      const start = actx.currentTime + 0.25, srcs = [], out = actx.createGain(), vol = actx.createGain(), an = actx.createAnalyser(), src = actx.createMediaStreamSource(stream);
      const play = (buf, to) => { const n = actx.createBufferSource(); n.buffer = buf; n.connect(to); n.start(start); srcs.push(n); };
      out.connect(actx.destination); vol.connect(actx.destination); an.fftSize = 2048; src.connect(an);
      ui.guide.hidden = !f.voice || !ears; vol.gain.value = ui.guide.hidden ? 0 : ui.vol.value / 100; // (over speakers the singer would be scored in your place)
      play(f.back, out); if (f.voice) play(f.voice, vol);
      run = { song: s, lines: s.lines.map((_, i) => s.notes.filter((n) => n.line === i)), start, srcs, out, vol, stream, src, an, buf: new Float32Array(2048), judge: new Judge(s.notes, f.env, s.quietTo), trace: [], got: new Map(), score: 0, t: 0, voice: false, cheer: null, streak: 0 };
      state = 'sing'; tell('private'); ui.pick.hidden = true; ui.sing.hidden = false;
      game.onStart();
    } catch (e) { console.warn('noraebang', e); drop(stream); audioSession('playback'); if (booth && mine === turn) { state = 'idle'; tell('failed'); } }
  }
  function finish(whole) {
    const r = run; if (!r) return;
    run = null; turn++;
    for (const n of r.srcs) try { n.stop(); } catch { /* over already */ }
    r.stream.getTracks().forEach((k) => k.stop()); r.src.disconnect(); r.out.disconnect(); r.vol.disconnect();
    audioSession('playback');
    ui.pick.hidden = false; ui.sing.hidden = true; state = 'idle';
    if (whole) {
      last = { song: r.song, ...r.judge.score() }; state = 'result'; shownAt = clock(); fanfare(last.score);
      if (last.score > HEARD) { xpPlay('karaoke'); game.onScore(last.score); } // (silence is not a song sung)
    }
    game.onEnd();
  }
  function fanfare(score) {
    if (score < 50) return;
    [60, 64, 67, 72, 72].forEach((m, i) => { const o = actx.createOscillator(), v = actx.createGain(), t = actx.currentTime + [0, 0.13, 0.26, 0.39, 0.9][i]; o.type = 'square'; o.frequency.value = 440 * 2 ** ((m - 69) / 12); v.gain.setValueAtTime(0.05, t); v.gain.exponentialRampToValueAtTime(0.0005, t + 0.5); o.connect(v).connect(actx.destination); o.start(t); o.stop(t + 0.5); });
  }
  function hear(r) { // one look at the microphone
    const t = r.t = actx.currentTime - r.start;
    r.an.getFloatTimeDomainData(r.buf);
    const rms = rmsOf(r.buf), midi = rms > 0.004 ? pitchOf(r.buf, actx.sampleRate) : 0;
    r.voice = r.judge.push(t, rms, midi); r.trace.push([t, r.voice ? midi : 0]); if (r.trace.length > 400) r.trace.splice(0, 200);
    ui.level.firstChild.style.width = Math.min(100, Math.sqrt(rms) * 220) + '%'; ui.level.classList.toggle('on', r.voice);
    for (const n of r.song.notes) if (!r.got.has(n) && t > n.t + n.d + 0.3) {
      const best = [0, 0.1, 0.2, 0.3].map((l) => r.judge.note(n, l)).reduce((a, b) => (b.voice + b.tune > a.voice + a.tune ? b : a)), v = best.voice < 0.5 ? 0 : best.tune >= 0.5 ? 2 : 1;
      r.got.set(n, v); r.score = r.judge.score(t).score;
      if (!v) r.streak = 0; else if (n.w && ++r.streak % 5 === 0) r.cheer = { gold: v === 2, at: t };
    }
  }
  function frame() {
    raf = requestAnimationFrame(frame);
    if (run) { hear(run); singing(g, run, say); if (run.t > run.song.end) finish(true); }
    else if (state === 'result') result(g, clock() - shownAt, last.song, last, say); else idle(g, clock(), song, say);
    map.needsUpdate = true;
  }
  return {
    get open() { return !!booth; },
    show, close, camera,
    state: () => ({ state, t: run?.t ?? 0, song: song.id, last, backing: run?.srcs[0].buffer ?? null, notes: song.notes, start: run?.start, now: actx?.currentTime }), // (for tests)
  };
}
