// The New Year's countdown at Modu Tower, midnight 1 January 2027 KST (Yozi
// 2026-12-31). The times and the bursts are in core/newyear-show.js; here:
// the city's long night, the light climbing the tower, the numbers, the
// fireworks (core/fireworks-sky.js), Bosingak's bell in its lights, the first
// sunrise from Baegundae and the people watching. One night only:
// main.js downloads it a few minutes before the first notice, and this file,
// its core file and the hook can go afterwards.
//
// ?newyear=75: midnight comes 75 seconds after the page opens (testing).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOWER, towerOutline } from '../core/haneul.js';
import { BOSINGAK, newYearRinging } from '../data/bosingak.js';
import { createFirstSunrise, FIRST_SUN } from './newyear-sunrise.js';
import { createFireworksSky } from '../core/fireworks-sky.js';
import { MIDNIGHT, ALERT, LIT, FILL, SHOW, LIGHTS_OUT, TOWER_END, HANDOVER, SUNRISE, showStart, PHOTO, END, hourAt, fillAt, countAt, wallAt, newYearProgram } from '../core/newyear-show.js';

const TEXT = {
  soon: {
    en: '🎆 New Year countdown at Modu Tower in {m} min! Search "Modu Tower" on the map', ko: '🎆 {m}분 뒤 모두타워에서 신년 카운트다운! 지도에서 "모두타워"를 찾아 오세요', ja: '🎆 {m}分後、モドゥタワーで新年カウントダウン！地図で「モドゥタワー」を検索', zh: '🎆 {m}分钟后Modu塔新年倒数！在地图上搜索“Modu塔”',
    es: '🎆 ¡Cuenta atrás de Año Nuevo en Modu Tower en {m} min! Busca "Modu Tower" en el mapa', fr: '🎆 Compte à rebours du Nouvel An à Modu Tower dans {m} min ! Cherche « Modu Tower » sur la carte', pt: '🎆 Contagem regressiva de Ano Novo na Modu Tower em {m} min! Procure "Modu Tower" no mapa', id: '🎆 Hitung mundur Tahun Baru di Modu Tower {m} menit lagi! Cari "Modu Tower" di peta', th: '🎆 นับถอยหลังปีใหม่ที่ Modu Tower ในอีก {m} นาที! ค้นหา "Modu Tower" บนแผนที่', vi: '🎆 Đếm ngược năm mới tại Modu Tower sau {m} phút! Tìm "Modu Tower" trên bản đồ', ar: '🎆 العد التنازلي للعام الجديد عند Modu Tower بعد {m} دقيقة! ابحث عن "Modu Tower" في الخريطة',
  },
  lit: {
    en: '🌃 Modu Tower lights up. Drag the view up to see the top!', ko: '🌃 모두타워에 불이 켜졌어요. 화면을 끌어 꼭대기를 올려다보세요!', ja: '🌃 モドゥタワーに明かりがつきました。画面をドラッグして見上げて！', zh: '🌃 Modu塔亮灯了。拖动画面，抬头看塔顶！',
    es: '🌃 Modu Tower se ilumina. ¡Arrastra la vista para mirar arriba!', fr: '🌃 Modu Tower s\'illumine. Fais glisser la vue pour lever les yeux !', pt: '🌃 A Modu Tower se acende. Arraste a tela para olhar para cima!', id: '🌃 Modu Tower menyala. Geser layar untuk melihat puncaknya!', th: '🌃 Modu Tower เปิดไฟแล้ว ลากหน้าจอเพื่อมองขึ้นไปบนยอด!', vi: '🌃 Modu Tower đã lên đèn. Kéo màn hình để ngước nhìn đỉnh tháp!', ar: '🌃 أضاء Modu Tower. اسحب الشاشة لتنظر إلى القمة!',
  },
  happy: {
    en: 'Happy New Year!', ko: '새해 복 많이 받으세요!', ja: 'あけましておめでとう！', zh: '新年快乐！',
    es: '¡Feliz Año Nuevo!', fr: 'Bonne année !', pt: 'Feliz Ano Novo!', id: 'Selamat Tahun Baru!', th: 'สวัสดีปีใหม่!', vi: 'Chúc mừng năm mới!', ar: 'سنة جديدة سعيدة!',
  },
  photo: {
    en: '📸 Photo time! Golden willows are falling from the tower', ko: '📸 사진 찍을 시간! 탑에서 금빛 버드나무 불꽃이 내려와요', ja: '📸 撮影タイム！タワーから金色の柳の花火', zh: '📸 拍照时间！金色柳树烟花从塔上落下',
    es: '📸 ¡Hora de la foto! Caen sauces dorados de la torre', fr: '📸 C\'est le moment photo ! Des saules dorés tombent de la tour', pt: '📸 Hora da foto! Salgueiros dourados caem da torre', id: '📸 Waktunya foto! Kembang api emas berjatuhan dari menara', th: '📸 ได้เวลาถ่ายรูป! พลุสีทองโปรยลงมาจากหอคอย', vi: '📸 Đến giờ chụp ảnh! Pháo hoa vàng buông xuống từ tháp', ar: '📸 وقت الصور! ألعاب نارية ذهبية تتساقط من البرج',
  },
  bell: {
    en: '🔔 In {m} min Bosingak\'s bell rings 33 times for the New Year. Search "Bosingak" on the map', ko: '🔔 {m}분 뒤 보신각에서 제야의 종을 33번 울려요. 지도에서 "보신각"을 찾아 오세요', ja: '🔔 {m}分後、普信閣で除夜の鐘が33回鳴ります。地図で「Bosingak」を検索', zh: '🔔 {m}分钟后普信阁将敲响33声新年钟。在地图上搜索“Bosingak”',
    es: '🔔 En {m} min la campana de Bosingak suena 33 veces por Año Nuevo. Busca "Bosingak" en el mapa', fr: '🔔 Dans {m} min, la cloche de Bosingak sonne 33 fois pour le Nouvel An. Cherche « Bosingak » sur la carte', pt: '🔔 Em {m} min o sino de Bosingak toca 33 vezes pelo Ano Novo. Procure "Bosingak" no mapa', id: '🔔 {m} menit lagi lonceng Bosingak berbunyi 33 kali menyambut Tahun Baru. Cari "Bosingak" di peta', th: '🔔 อีก {m} นาที ระฆังโพชินกักจะดัง 33 ครั้งรับปีใหม่ ค้นหา "Bosingak" บนแผนที่', vi: '🔔 {m} phút nữa chuông Bosingak sẽ ngân 33 tiếng mừng năm mới. Tìm "Bosingak" trên bản đồ', ar: '🔔 بعد {m} دقائق يُقرع جرس Bosingak 33 مرة احتفالًا بالعام الجديد. ابحث عن "Bosingak" في الخريطة',
  },
  climb: {
    en: '🌅 The first sun of 2027 rises in {m} min. Climb up to Baegundae on Bukhansan to see it!', ko: '🌅 {m}분 뒤 2027년 첫 해가 떠요. 북한산 백운대에 올라가서 보세요!', ja: '🌅 {m}分後、2027年の初日の出です。北漢山の白雲台に登って見ましょう！', zh: '🌅 {m}分钟后2027年的第一轮太阳升起。登上北汉山白云台去看吧！',
    es: '🌅 El primer sol de 2027 sale en {m} min. ¡Sube a Baegundae, en Bukhansan, para verlo!', fr: '🌅 Le premier soleil de 2027 se lève dans {m} min. Monte à Baegundae, sur le Bukhansan, pour le voir !', pt: '🌅 O primeiro sol de 2027 nasce em {m} min. Suba a Baegundae, no Bukhansan, para ver!', id: '🌅 Matahari pertama 2027 terbit {m} menit lagi. Naiklah ke Baegundae di Bukhansan untuk melihatnya!', th: '🌅 พระอาทิตย์แรกของปี 2027 จะขึ้นในอีก {m} นาที ขึ้นไปดูที่แพ็กอุนแด บนเขาพุกฮันซาน!', vi: '🌅 Mặt trời đầu tiên của năm 2027 mọc sau {m} phút. Hãy leo lên Baegundae trên núi Bukhansan để ngắm!', ar: '🌅 تشرق أول شمس في 2027 بعد {m} دقيقة. اصعد إلى Baegundae في Bukhansan لتراها!',
  },
  sun: {
    en: '🌅 The first sun of 2027 is rising. Happy New Year!', ko: '🌅 2027년 첫 해가 떠올라요. 새해 복 많이 받으세요!', ja: '🌅 2027年の初日の出です。あけましておめでとう！', zh: '🌅 2027年的第一轮太阳升起来了。新年快乐！',
    es: '🌅 Sale el primer sol de 2027. ¡Feliz Año Nuevo!', fr: '🌅 Le premier soleil de 2027 se lève. Bonne année !', pt: '🌅 O primeiro sol de 2027 está nascendo. Feliz Ano Novo!', id: '🌅 Matahari pertama 2027 terbit. Selamat Tahun Baru!', th: '🌅 พระอาทิตย์แรกของปี 2027 กำลังขึ้น สวัสดีปีใหม่!', vi: '🌅 Mặt trời đầu tiên của năm 2027 đang mọc. Chúc mừng năm mới!', ar: '🌅 تشرق أول شمس في 2027. سنة جديدة سعيدة!',
  },
};

// The people already there: [angle round the tower, m from its middle]. On the
// open paving to its east and south, off the doors (east) and the walks.
const CROWD = [[-0.62, 15], [-0.5, 16.2], [-0.42, 14.4], [0.3, 17], [0.42, 15.4], [0.5, 18], [0.78, 14.6], [0.9, 16.4], [1.02, 14.8], [1.3, 15], [1.42, 16.6], [1.55, 14.4], [1.78, 15.6], [1.9, 14.2]];
const CROWD_NEAR = 130;
// Then Bosingak's bell, ten minutes after the last shell (data/bosingak.js): its own
// notice as the fireworks end, and more people round the square (the district's metres), off the
// steps and the spot where players ring it.
const BELL_AT = BOSINGAK.newYear.starts[0] * 60;
const belled = (start) => !!newYearRinging(MIDNIGHT + (start + BELL_AT) * 1000); // (not after every show again)
const BELL_CROWD = [[146, 173.8], [147.2, 175.1], [148.6, 174], [149.4, 175.5], [154.4, 175.4], [155.2, 174], [156.4, 175], [156.7, 172.7], [156.9, 171.2]], BELL_NEAR = 70;
const BELL_OVER = BELL_AT + BOSINGAK.newYear.strikes * BOSINGAK.newYear.gap;
// And the first sunrise from Baegundae's top: people on the rock, east of the
// flag, looking east (metres from the flag), off the end of the steps and the
// middle, where the sun is seen best: that is for the players.
const HIKERS = [[3.2, -1.2], [2.6, 2.4], [1.2, -3.4], [2.4, -2.6], [0.6, 4.4], [-1, 5.2], [3.9, -2.4], [-2.6, 5.6]];

// The light on the tower: a thin skin just off its glass, dark until lit, with
// a picture four times round it, turned to face whoever looks (uWall: white where it is drawn).
const LIGHT_VERT = /* glsl */`
  varying vec2 vAt;
  void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LIGHT_FRAG = /* glsl */`
  uniform float uT, uFill, uOn, uFace;
  uniform sampler2D uWall;
  varying vec2 vAt; // round it, up it (0-1)
  vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
  void main() {
    float up = vAt.y, round = vAt.x;
    float panes = smoothstep(0.1, 0.3, fract(up * 56.0)) * (0.55 + 0.45 * smoothstep(0.1, 0.3, fract(round * 40.0)));
    vec3 gold = vec3(1.0, 0.62, 0.18), red = vec3(1.0, 0.06, 0.1), c;
    float lit;
    if (uT < -60.0) { c = red; lit = 0.6 + 0.15 * sin(up * 9.0 - uT * 1.6); }
    else if (uT < 0.0) { // filling: red, a bright gold line at the top of it
      float edge = exp(-abs(up - uFill) * 45.0);
      c = mix(red, gold, edge);
      lit = 0.16 + step(up, uFill) * 0.62 + edge * 1.2;
      if (uT > -10.0) lit *= 0.75 + 0.75 * pow(1.0 - fract(uT), 3.0); // a beat with every number
    } else {
      float calm = smoothstep(${(PHOTO[0] - 1).toFixed(1)}, ${(PHOTO[0] + 2).toFixed(1)}, uT) * (1.0 - smoothstep(${(PHOTO[1] - 1).toFixed(1)}, ${(PHOTO[1] + 1).toFixed(1)}, uT)) + smoothstep(198.0, 200.0, uT);
      float wave = up * 1.4 + abs(fract(round * 2.0) - 0.5) - uT * 0.11;
      c = mix(mix(hue(wave), vec3(1.0), 0.06), gold, min(1.0, calm));
      lit = 0.5 + 0.4 * pow(0.5 + 0.5 * sin((up * 3.0 - uT * 0.45) * 6.2832), 2.0) + 1.4 * exp(-uT * 1.1);
      lit = mix(lit, 0.6 + 0.25 * sin(up * 40.0 + uT * 5.0), min(1.0, calm)); // gold running down it
    }
    float ink = texture2D(uWall, vec2(fract(0.5 - (round - uFace) * 4.0), up)).r; // (the middle of a picture faces you, wherever you stand)
    gl_FragColor = vec4((c * lit * panes * (1.0 - 0.75 * ink) + vec3(1.0, 0.97, 0.86) * ink * 1.15) * uOn, 0.8 * uOn);
  }`;

// The picture on the wall: one side of the tower, about 1 : 12.
const WW = 128, WH = 1536;
function wallPicture() {
  const c = document.createElement('canvas'); c.width = WW; c.height = WH;
  const x = c.getContext('2d'), map = new THREE.CanvasTexture(c);
  map.anisotropy = 4;
  let shown = null;
  // A character in the box (0, y) - (WW, y + h), stretched to fill it.
  const glyph = (ch, y, h, wide = 0.74) => {
    x.save(); x.font = '900 100px "Helvetica Neue", Arial, "Noto Sans KR", system-ui, sans-serif';
    const m = x.measureText(ch), top = m.actualBoundingBoxAscent, tall = top + m.actualBoundingBoxDescent || 1, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 1;
    const sx = Math.min((WW * wide) / w, (h * 0.86) / tall * 1.1), sy = Math.min((h * 0.84) / tall, sx * 1.9);
    x.translate(WW / 2, y + h / 2); x.scale(sx, sy); x.fillText(ch, m.actualBoundingBoxLeft - w / 2, top - tall / 2); x.restore();
  };
  // A sheep's head, for 2027: a woolly cloud, ears, curled horns, a face.
  const sheep = (cy) => {
    const dot = (dx, dy, rx, k = '#fff', ry = rx, turn = 0) => { x.fillStyle = k; x.beginPath(); x.ellipse(64 + dx, cy + dy, rx, ry, turn, 0, 7); x.fill(); };
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 - Math.PI / 2; dot(Math.cos(a) * 28, Math.sin(a) * 34, 15); }
    dot(0, 0, 30);
    for (const s of [-1, 1]) {
      dot(s * 42, 4, 15, '#000', 9, s * 0.4); dot(s * 43, 4, 12, '#fff', 6, s * 0.4); // ears
      x.strokeStyle = '#000'; x.lineWidth = 5; x.beginPath(); x.arc(64 + s * 27, cy - 18, 9, s < 0 ? Math.PI : 0, Math.PI * (s < 0 ? -0.6 : 1.6), s < 0); x.stroke(); // horns
    }
    dot(0, 12, 23, '#000', 27); dot(0, 12, 19, '#fff', 23);
    dot(-8, 8, 3.6, '#000', 5); dot(8, 8, 3.6, '#000', 5); dot(0, 21, 4, '#000', 3);
  };
  return {
    map,
    show(w) {
      const key = JSON.stringify(w);
      if (key === shown) return;
      shown = key;
      x.fillStyle = '#000'; x.fillRect(0, 0, WW, WH); x.fillStyle = '#fff';
      if (w?.number) { // big, three times up the wall
        const s = String(w.number), h = WH / 3;
        for (let k = 0; k < 3; k++) [...s].forEach((ch, i) => glyph(ch, k * h + 24 + (i * (h - 48)) / s.length, (h - 48) / s.length, 0.7));
      } else if (w?.words) {
        const chars = [...w.words], room = chars.reduce((n, ch) => n + (ch === ' ' ? 0.45 : 1), 0), h = Math.min(330, (WH - 70) / room);
        let y = (WH - h * room) / 2;
        for (const ch of chars) { if (ch !== ' ') glyph(ch, y, h); y += ch === ' ' ? h * 0.45 : h; }
      } else if (w?.sheep) for (let k = 0; k < 7; k++) sheep(130 + k * 212);
      map.needsUpdate = true;
    },
  };
}
// Beams of light sweeping round from the crown: one mesh.
function beams(T) {
  const geos = Array.from({ length: 8 }, (_, i) => new THREE.CylinderGeometry(1.5, 0.15, 170, 5, 1, true).translate(0, 85, 0).rotateZ(i % 2 ? 0.75 : 1.12).rotateY((i / 8) * Math.PI * 2));
  for (const g of geos) { // (fading out along the way: five sides, the far ring first)
    const n = g.attributes.position.count, col = new Float32Array(n * 3).fill(1);
    col.fill(0, 0, (n / 2) * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ color: '#ff5a6e', vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  geos.forEach((g) => g.dispose());
  m.position.copy(T.at); m.position.y += T.tip * 0.97;
  m.renderOrder = 4; m.userData.noShadow = true; m.frustumCulled = false;
  return m;
}
function towerLight(tower, wall) {
  const K = 48, J = 48, pos = [], uv = [], idx = [];
  for (let j = 0; j <= J; j++) for (let k = 0; k <= K; k++) {
    const y = 4 + (j / J) * (TOWER.tip - 12), [x, z] = towerOutline((k / K) * Math.PI * 2, y, 0.55);
    pos.push(x, y, z); uv.push(k / K, j / J);
    if (j < J && k < K) { const a = j * (K + 1) + k; idx.push(a, a + K + 1, a + 1, a + 1, a + K + 1, a + K + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: LIGHT_VERT, fragmentShader: LIGHT_FRAG, uniforms: { uT: { value: -999 }, uFill: { value: 0 }, uOn: { value: 0 }, uFace: { value: 0 }, uWall: { value: wall } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false }));
  mesh.position.copy(tower.at); mesh.scale.setScalar(tower.k);
  mesh.renderOrder = 4; mesh.userData.noShadow = true; mesh.frustumCulled = false;
  return mesh;
}

// The number over the tower's tip, read from every side.
function bigNumber(tower) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(60, 30, 1); s.position.copy(tower.at); s.position.y += tower.tip + 19; s.renderOrder = 6;
  let shown = null;
  s.userData.show = (text) => {
    s.visible = !!text;
    if (!text || text === shown) return;
    shown = text;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 512, 256); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.font = '900 190px "Helvetica Neue", Arial, system-ui, sans-serif';
    x.shadowColor = '#ffb020'; x.shadowBlur = 26; x.strokeStyle = '#ffb63d'; x.lineWidth = 16; x.strokeText(text, 256, 134);
    x.shadowBlur = 0; x.fillStyle = '#fffdf2'; x.fillText(text, 256, 134);
    map.needsUpdate = true;
  };
  return s;
}

// The number on the screen, for whoever stands too close to see the tip.
function screenNumber() {
  const box = document.createElement('div');
  box.id = 'newyear-count';
  box.style.cssText = 'position:fixed;left:0;right:0;top:24%;z-index:6;text-align:center;pointer-events:none;color:#fffdf2;font-weight:900;line-height:1.05;text-shadow:0 0 22px #ffb020,0 3px 10px rgba(0,0,0,.45)';
  const big = document.createElement('div'), sub = document.createElement('div');
  big.style.fontSize = 'clamp(84px,17vmin,170px)'; sub.style.cssText = 'font-size:clamp(20px,4.4vmin,38px);padding:0 16px';
  box.append(big, sub); box.hidden = true; document.body.append(box);
  let shown = null;
  return {
    // seen: the tower is on the screen and shows the number itself: only the greeting then, low down.
    show(text, under = '', seen = false) {
      const key = text + '|' + seen;
      if (key === shown) return;
      shown = key; big.hidden = seen; box.style.top = seen ? '68%' : '24%'; box.hidden = text == null;
      if (text == null) return;
      big.textContent = text; sub.textContent = under;
      big.animate?.([{ transform: 'scale(1.5)', opacity: 0.2 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    },
    remove: () => box.remove(),
  };
}

// game: { scene, camera, tower (its landmark), bell (its district's offset), bellHouse(), peak { at, y(x, z) } (Baegundae's flag), sunset (the sky's low sun), sfx(), toast(text, ms), L(table),
// makeNpc(name, look), randomLook(), light (a plain phone), dark(), hold(hour) }
export function createNewYearTower(game, { test = 0 } = {}) {
  const shift = test ? MIDNIGHT - (Date.now() + test * 1000) : 0;
  let frozen = null; // (a time set by hand: the preview video)
  const clock = () => frozen ?? (Date.now() + shift - MIDNIGHT) / 1000;
  const said = new Set();
  const once = (key, on, ms = 7000, vars = {}) => { if (!on || said.has(key)) return; said.add(key); game.toast(Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), game.L(TEXT[key])), ms); };
  let shownAt = 0, rings = true, made = null, people = null, listeners = null, hikers = null, first = null, lamps = null, count = null, lastBoom = 0, cheer = 0;
  const tower = () => { // where it stands and its size in the city now
    const o = game.tower(); if (!o) return null;
    o.updateWorldMatrix(true, false);
    const k = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).x;
    return { at: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), k, tip: TOWER.tip * k };
  };
  let T = null, playing = false;
  const inView = () => { const v = new THREE.Vector3(T.at.x, T.at.y + T.tip * 0.35, T.at.z).project(game.camera); return Math.abs(v.x) < 0.8 && v.z < 1 && v.y > -0.8 && v.y < 1; };
  const away = (p) => Math.hypot(p.x - T.at.x, p.z - T.at.z);

  function build() {
    const wall = wallPicture(), light = towerLight(T, wall.map), number = bigNumber(T), laser = beams(T);
    game.scene.add(light, number, laser);
    const spot = (b) => { const w = towerOutline(b.a, Math.min(TOWER.tip, b.h / T.k), 0.8), r = b.r; return r == null ? [T.at.x + w[0] * T.k, T.at.z + w[1] * T.k] : [T.at.x + Math.cos(b.a) * r, T.at.z + Math.sin(b.a) * r]; };
    const sky = createFireworksSky(game.scene, { phone: game.light, site: { program: newYearProgram(T.tip), spot, origin: [T.at.x, T.at.z], far: 1100, size: 1.5, slots: game.light ? 110 : 190 } });
    made = { light, number, sky, wall, laser };
  }
  function gather(spots, at) {
    return spots.map(([x, z], i) => {
      const n = game.makeNpc('', game.randomLook()), root = n.ch.root;
      n.tag.style.display = 'none';
      root.position.set(x, 0, z);
      root.rotation.y = Math.atan2(at[0] - x, at[1] - z) + ((i * 7) % 5 - 2) * 0.12;
      game.scene.add(root);
      return n;
    });
  }
  function home(list) { for (const n of list || []) { n.ch.root.removeFromParent(); n.tag.remove(); } }
  // The lamps on the bell's pavilion: its own colours, warmer and brighter (k 0-1).
  function bellLight(k) {
    if (!lamps) {
      if (!k) return;
      lamps = new Map();
      game.bellHouse()?.traverse((o) => { if (o.material?.isMeshLambertMaterial) lamps.set(o.material, o.material.color.clone()); });
    }
    for (const [m, c] of lamps) m.color.setRGB(c.r * (1 + 3.4 * k), c.g * (1 + 2.5 * k), c.b * (1 + 1.5 * k));
  }
  function drop() {
    if (made) { for (const o of [made.light, made.number, made.laser]) { o.removeFromParent(); o.geometry?.dispose(); o.material.map?.dispose(); o.material.dispose(); } made.wall.map.dispose(); made.sky.dispose(); made = null; }
    home(people); home(listeners); people = listeners = null; bellLight(0); count?.remove(); count = null;
  }

  // The first morning: the game's own sunrise (core/sunset-sky.js).
  function sunrise(dt, p, street, t) {
    drop(); game.sunset.own = FIRST_SUN;
    once('climb', t > HANDOVER && t < SUNRISE - 120, 12000, { m: Math.round((SUNRISE - t) / 60) }); once('sun', t > SUNRISE, 9000);
    const k = game.peak; if (!k?.at) { playing = false; return; }
    const near = street && t < END && Math.hypot(p.x - k.at[0], p.z - k.at[1]) < 90;
    playing = near && t > SUNRISE - 300;
    if (near) first ||= createFirstSunrise({ scene: game.scene, peak: new THREE.Vector3(k.at[0], k.y(k.at[0], k.at[1]), k.at[1]), sun: () => game.sunset, sfx: game.sfx, light: game.light });
    first?.update(t, dt, near);
    if (near && !hikers) { hikers = gather(HIKERS.map(([x, z]) => [k.at[0] + x, k.at[1] + z]), [k.at[0] + 400, k.at[1] + 70]); for (const o of hikers) o.ch.root.position.y = k.y(o.ch.root.position.x, o.ch.root.position.z); }
    const hurrah = near && t > SUNRISE && t < SUNRISE + 12 && t - cheer > 2 && ((cheer = t), true);
    hikers?.forEach((o, i) => { o.ch.root.visible = near; if (!near) return; if (hurrah) o.ch.play(i % 2 ? 'cheer' : 'clap'); o.ch.animate(dt, 0); });
  }

  return {
    // The sky is clear from the last night of the year to the first morning.
    get clear() { return hourAt(clock()) != null; },
    // By the tower while it plays (phones keep 60 frames then, standing still or not)
    get on() { return playing; },
    // Every frame. street: out on the streets (not inside, not on the map).
    tick(dt, p, street) {
      const real = clock(), start = showStart(real), t = real - start;
      game.hold(hourAt(real));
      if (real > HANDOVER - 60) { sunrise(dt, p, street, real); return; }
      if (start !== shownAt) { shownAt = start; rings = belled(start); drop(); cheer = -1e9; for (const k of ['soon', 'lit', 'photo', 'happy', 'bell']) said.delete(k); } // (the show again)
      if (!(T ||= tower())) return;
      once('soon', t > -ALERT && t < -20, 9000, { m: Math.max(1, Math.round(-t / 60)) });
      const d = street ? away(p) : Infinity, here = d < 900, on = here && t > -LIT && t < TOWER_END;
      playing = on && t < SHOW + 15;
      once('lit', on && t < -FILL); once('photo', on && t > PHOTO[0] && t < PHOTO[0] + 15);
      once('bell', rings && t > SHOW + 12 && t < BELL_AT - 20, 9000, { m: Math.max(1, Math.round((BELL_AT - t) / 60)) });
      const n = countAt(t);
      if (n != null && on) (count ||= screenNumber()).show(n ? String(n) : '2027', n ? '' : game.L(TEXT.happy), inView()); else { count?.show(null); if (n === 0 && !here) once('happy', true); }
      if (on && !made) build();
      if (made) {
        const { light, number, sky, wall, laser } = made, h = innerHeight;
        const pic = on ? wallAt(t) : null;
        light.visible = !!pic; number.visible = false;
        if (pic) { wall.show(pic); light.material.uniforms.uFace.value = Math.atan2(game.camera.position.z - T.at.z, game.camera.position.x - T.at.x) / (Math.PI * 2); }
        laser.visible = on && (t > -10 && t < PHOTO[0] || t > PHOTO[1] && t < SHOW - 10); laser.rotation.y = t * 0.35; laser.material.color.setHSL(((t * 0.04) % 1 + 1) % 1, 1, 0.65);
        light.material.uniforms.uT.value = t; light.material.uniforms.uFill.value = fillAt(t);
        light.material.uniforms.uOn.value = Math.min(1, Math.max(0, (t + LIT) / 6)) * (1 - Math.min(1, Math.max(0, (t - LIGHTS_OUT) / 40)));
        if (on) number.userData.show(n ? String(n) : t >= 0 && t < LIGHTS_OUT ? '2027' : null);
        if (!on) sky.points.visible = false;
        else {
          const night = game.dark();
          for (const b of sky.update(MIDNIGHT, t, night, game.camera, h)) {
            const far = Math.hypot(d, b.y), soft = b.kind === 'jet' || b.kind === 'small' ? 0.45 : b.kind === 'fall' ? 0 : 1, now = performance.now();
            if (!soft || now - lastBoom < 140) continue;
            lastBoom = now;
            setTimeout(() => game.sfx()?.boom?.(Math.min(1, 90 / Math.max(60, far)) * soft, soft === 1), (Math.max(0, b.t - t) + far / 343) * 1000);
          }
        }
      }
      // The crowd: there from the notice until the tower's lights go out.
      if (!people && d < CROWD_NEAR && t > -ALERT && t < TOWER_END) people = gather(CROWD.map(([a, r]) => [T.at.x + Math.cos(a) * r, T.at.z + Math.sin(a) * r]), [T.at.x, T.at.z]);
      if (people) {
        const near = d < CROWD_NEAR && t < TOWER_END;
        const hurrah = near && (t >= 0 && t < 12 || t > SHOW - 5 && t < SHOW + 4) && t - cheer > 1.8 && ((cheer = t), true);
        people.forEach((o, i) => { o.ch.root.visible = near; if (!near) return; if (hurrah) o.ch.play(i % 3 ? 'cheer' : 'clap'); o.ch.animate(dt, 0); });
      }
      // Those at Bosingak: from its notice until the tower's lights go out; they clap once it has rung.
      if (game.bell && rings && t > SHOW + 12) {
        const [ox, oz] = game.bell, at = [ox + BOSINGAK.at[0], oz + BOSINGAK.at[1]], near = street && t < TOWER_END && Math.hypot(p.x - at[0], p.z - at[1]) < BELL_NEAR;
        if (near) listeners ||= gather(BELL_CROWD.map(([x, z]) => [ox + x, oz + z]), at);
        const over = t - BELL_OVER, clap = near && over > 0 && over < 8 && t - cheer > 2 && ((cheer = t), true);
        listeners?.forEach((o, i) => { o.ch.root.visible = near; if (!near) return; if (clap) o.ch.play(i % 3 ? 'clap' : 'cheer'); o.ch.animate(dt, 0); });
        if (near || lamps) bellLight(Math.min(1, Math.max(0, (t - BELL_AT + 125) / 5)) * (1 - Math.min(1, Math.max(0, (t - BELL_OVER - 60) / 20))));
      }
      if (t > TOWER_END + 5 && (made || people || listeners)) drop();
    },
    set: (t) => { frozen = t; }, now: clock,
    ms: () => MIDNIGHT + clock() * 1000, // (Bosingak's bell keeps the same time, also under ?newyear=)
    done: () => (clock() > END ? (drop(), home(hikers), first?.dispose(), game.sunset.own = null, game.hold(null), true) : false),
  };
}
