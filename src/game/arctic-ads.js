// "Fly to Finland" on the big screens of Gangnam, Hongdae, Itaewon and Seongsu
// (Yozi 2026-12-23), until Santa Claus Village closes: the screens marked
// "ad": "finland" in region.json (core/wall-screen.js) show the village's own
// pictures, one after another, with snow and a plane crossing. Each picture is
// downloaded only when a screen near you is about to show it.
import { ARCTIC_END, TICKET } from '../core/arctic.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const AD_TEXT = {
  head: [
    N('Fly to Finland!', '핀란드로 떠나요!', 'フィンランドへ行こう！', '飞往芬兰吧！'),
    N('See the aurora', '오로라 보러 가자', 'オーロラを見に行こう', '一起去看极光'),
    N('Meet Santa!', '산타를 만나러!', 'サンタに会いに！', '去见圣诞老人！'),
  ],
  where: N('Santa Claus Village · Rovaniemi', '산타클로스 마을 · 로바니에미', 'サンタクロース村・ロヴァニエミ', '圣诞老人村・罗瓦涅米'),
  from: N('MODU AIR · Gimpo Airport International', '모두에어 · 김포공항 국제선', 'MODU AIR・金浦空港 国際線', 'MODU AIR・金浦机场国际线'),
  route: N('Seoul Gimpo → Rovaniemi, Finland', '서울 김포 → 핀란드 로바니에미', 'ソウル金浦 → フィンランド・ロヴァニエミ', '首尔金浦 → 芬兰罗瓦涅米'),
  way: N('Subway to Gimpo Airport, then the international terminal', '지하철 김포공항역에서 내려 국제선으로', '地下鉄で金浦空港駅へ、国際線ターミナルから', '乘地铁到金浦机场站，前往国际航站楼'),
  fare: N('Return ₩{p} · until Dec 31', '왕복 ₩{p} · 12월 31일까지', '往復 ₩{p}・12月31日まで', '往返 ₩{p}・至12月31日'),
};
const PICTURES = ['village', 'aurora', 'sleigh'];
export const SLIDE = 6, FADE = 1; // s

// Which picture is up at `t`, and how far the next one has faded in (0-1).
export function slideAt(t, n = PICTURES.length) {
  const i = Math.floor(t / SLIDE) % n, k = Math.max(0, (t % SLIDE) - (SLIDE - FADE)) / FADE;
  return { i, next: (i + 1) % n, k };
}
// The big line's language and the small line's: yours, with English under it (Korean under English).
export const adLangs = (lang) => (['ko', 'ja', 'zh'].includes(lang) ? [lang, 'en'] : ['en', 'ko']);

// route: the flight and how to get to it along the bottom, larger (Seongsu Square).
export function createFinlandAd({ base = '/', lang = () => 'en', route = false }) {
  const pics = PICTURES.map(() => null);
  const pic = (i) => {
    if (!pics[i]) { pics[i] = new Image(); pics[i].src = `${base}assets/rovaniemi/${PICTURES[i]}.webp`; }
    return pics[i].naturalWidth ? pics[i] : null;
  };
  const line = (g, text, x, y, px, maxW, color, weight = 900) => {
    do g.font = `${weight} ${px}px ${FONT}`; while (g.measureText(text).width > maxW && (px -= 2) > 10);
    g.lineWidth = px * 0.16; g.strokeStyle = 'rgba(6,16,40,.75)'; g.lineJoin = 'round';
    g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y);
  };
  const picture = (g, W, H, i, t, alpha) => {
    const im = pic(i);
    if (!im || alpha <= 0) return;
    const zoom = 1.02 + 0.05 * (0.5 + 0.5 * Math.sin(t * 0.25 + i)), k = Math.max(W / im.width, H / im.height) * zoom;
    const w = im.width * k, h = im.height * k;
    g.globalAlpha = alpha;
    g.drawImage(im, (W - w) * 0.72, (H - h) * 0.6, w, h); // (kept to the right and low: the houses and Santa)
    g.globalAlpha = 1;
  };
  return function draw(g, t, H = g.canvas.height) {
    const W = g.canvas.width, tall = H > W * 0.9, u = Math.min(W * (tall ? 1 : 0.6), H) / 100;
    const s = slideAt(t), [big, small] = adLangs(lang()), bar = H * (tall ? 0.17 : route ? 0.3 : 0.2);
    g.fillStyle = '#10244a'; g.fillRect(0, 0, W, H);
    picture(g, W, H, s.i, t, 1);
    if (s.k) picture(g, W, H, s.next, t, s.k); else if (t % SLIDE > SLIDE / 2) pic(s.next); // (ready for the change)
    const sky = g.createLinearGradient(0, 0, 0, H * 0.55);
    sky.addColorStop(0, 'rgba(8,20,52,.72)'); sky.addColorStop(1, 'rgba(8,20,52,0)');
    g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.55);
    // Snow.
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 36; i++) {
      const y = ((i * 0.137 + t * (0.05 + (i % 5) * 0.012)) % 1) * H, x = ((i * 0.381) % 1) * W + Math.sin(t + i) * u * 2;
      g.beginPath(); g.arc(x, y, u * (0.3 + (i % 3) * 0.22), 0, 7); g.fill();
    }
    // The plane, left to right, a white trail behind it.
    const px = ((t * 0.09) % 1.3 - 0.15) * W, py = H * (tall ? 0.42 : route ? 0.6 : 0.5) - px * 0.12;
    const trail = g.createLinearGradient(px - W * 0.3, 0, px, 0);
    trail.addColorStop(0, 'rgba(255,255,255,0)'); trail.addColorStop(1, 'rgba(255,255,255,.8)');
    g.strokeStyle = trail; g.lineWidth = u * 0.9; g.beginPath(); g.moveTo(px - W * 0.3, py + W * 0.036); g.lineTo(px, py); g.stroke();
    g.save(); g.translate(px, py); g.rotate(-0.12); plane(g, u * 1.1); g.restore();
    // The words.
    g.textBaseline = 'middle'; g.textAlign = tall ? 'center' : 'left';
    const x = tall ? W / 2 : W * 0.045, max = W * (tall ? 0.9 : 0.62), head = AD_TEXT.head[s.k > 0.5 ? s.next : s.i];
    line(g, head[big], x, H * (tall ? 0.1 : 0.17), u * (tall ? 15 : 19), max, '#fff');
    line(g, head[small], x, H * (tall ? 0.19 : 0.33), u * 7.5, max, '#ffd84a', 800);
    line(g, AD_TEXT.where[big], x, H * (tall ? 0.255 : 0.43), u * 5.6, max, '#dff1ff', 700);
    g.fillStyle = '#12304f'; g.fillRect(0, H - bar, W, bar);
    g.fillStyle = '#ffd84a'; g.fillRect(0, H - bar, W, u);
    g.textAlign = 'center';
    const mid = W / 2;
    const fare = AD_TEXT.fare[big].replace('{p}', TICKET.toLocaleString('en-US'));
    line(g, '✈ ' + (route ? AD_TEXT.route : AD_TEXT.from)[big], mid, H - bar * 0.66, u * (route ? 12 : 7), W * 0.94, '#fff', route ? 900 : 800);
    line(g, route && t % (SLIDE * 2) < SLIDE ? AD_TEXT.way[big] : fare, mid, H - bar * 0.24, u * (route ? 7.6 : 6.4), W * 0.94, '#ffd84a', 800); // (in turn: how to get there, what it costs)
  };
}

// A little airliner seen from the side, its nose to the right (u: its scale).
function plane(g, u) {
  g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(9 * u, 0); g.quadraticCurveTo(7 * u, -2 * u, 3 * u, -2 * u); g.lineTo(-7 * u, -1.6 * u); g.lineTo(-9.5 * u, -5.5 * u); g.lineTo(-11 * u, -5.5 * u); g.lineTo(-10 * u, 0.6 * u); g.quadraticCurveTo(-2 * u, 2 * u, 5 * u, 1.7 * u); g.quadraticCurveTo(8.4 * u, 1.4 * u, 9 * u, 0); g.fill();
  g.fillStyle = '#2f74c0';
  g.beginPath(); g.moveTo(2.5 * u, 0.4 * u); g.lineTo(-3.5 * u, 4.6 * u); g.lineTo(-5.4 * u, 4.6 * u); g.lineTo(-2 * u, 0.4 * u); g.fill();
  g.beginPath(); g.moveTo(-7.4 * u, -2 * u); g.lineTo(-9.5 * u, -5.5 * u); g.lineTo(-11 * u, -5.5 * u); g.lineTo(-10.5 * u, -2 * u); g.fill();
  for (let i = 0; i < 7; i++) g.fillRect((-5 + i * 1.6) * u, -0.9 * u, 0.8 * u, 0.8 * u);
}

// screens: the marked wall screens; billboard: Seongsu Square's own (core/billboard.js),
// which shows nothing but this flight until `until` (Yozi 2026-12-24: people did not know
// Finland is there), above the contact strip along its bottom; then its own slides again.
export function finlandAds(screens, billboard, { until = ARCTIC_END, ...opts }) {
  const draw = createFinlandAd(opts);
  if (billboard) {
    const own = billboard.slides, big = createFinlandAd({ ...opts, route: true });
    const show = (slides) => { billboard.slides = slides; billboard.i = 0; billboard.t = 0; };
    show([{ anim(g, t) {
      big(g, t, g.canvas.height - billboard.strip);
      if (Date.now() >= until) show(own);
    } }]);
  }
  for (const ws of screens) ws.draw = draw;
}
