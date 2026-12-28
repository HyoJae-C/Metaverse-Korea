// What the noraebang machine shows: the song's name and score, bars for the
// tune with your own voice drawn over them, and the words filling with
// colour as they are sung. Drawn on a canvas that is the room's screen.
import { HEARD, offBy } from '../core/noraebang-rules.js';
const FONT = '"Black Han Sans", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
export const W = 1280, H = 724;

export function scene(g, hue, t, beat) {
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, `hsl(${hue} 80% 20%)`); bg.addColorStop(0.6, `hsl(${hue + 35} 70% ${34 + 7 * beat}%)`); bg.addColorStop(1, `hsl(${hue + 70} 80% 22%)`);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // Seoul at night, going by.
  for (const [far, base, a, sp] of [[0, 0.5, 0.35, 8], [1, 0.62, 0.6, 20]]) {
    g.fillStyle = `rgba(12,8,32,${a})`;
    const off = (t * sp) % 1280;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 20; i++) {
      const x = i * 64 + k * 1280 - off, h = H * (0.08 + 0.17 * Math.abs(Math.sin(i * 2.3 + far * 5)));
      if (x > W || x < -64) continue;
      g.fillRect(x, H * base - h, 58, h + H * (1 - base));
      if (far) { g.fillStyle = 'rgba(255,226,140,0.5)'; for (let q = 0; q < 6; q++) if ((i * 7 + q * 5) % 4) g.fillRect(x + 8 + (q % 3) * 16, H * base - h + 12 + (q > 2 ? 20 : 0), 7, 9); g.fillStyle = `rgba(12,8,32,${a})`; }
    }
  }
}
function text(g, s, x, y, size, { fill = '#fff', edge = '#170f2e', align = 'center', max = W * 0.94 } = {}) {
  g.font = `${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * 0.17; g.strokeStyle = edge; g.strokeText(s, x, y, max); g.fillStyle = fill; g.fillText(s, x, y, max);
}
// One line of words; `t` fills it.
function words(g, notes, t, y, size, reading) {
  g.font = `${size}px ${FONT}`;
  let ws = notes.map((n) => g.measureText(n.w).width), all = ws.reduce((a, b) => a + b, 0);
  const k = Math.min(1, W * 0.94 / all); size *= k; ws = ws.map((w) => w * k); all *= k;
  let x = (W - all) / 2, end = x;
  notes.forEach((n, i) => { // (a held syllable fills over all of its notes)
    if (!n.w) return;
    let to = i; while (notes[to + 1] && !notes[to + 1].w) to++;
    const d = notes[to].t + notes[to].d - n.t, p = Math.max(0, Math.min(1, (t - n.t) / d));
    if (p > 0) end = x + ws[i] * p;
    if (reading && n.r) text(g, n.r, x + g_w(g, n.w.trimEnd(), size) / 2, y + size * 0.82, size * 0.36, { fill: p > 0 ? '#ffd0e4' : '#e9e2ff' });
    x += ws[i];
  });
  const s = notes.map((n) => n.w).join(''), x0 = (W - all) / 2;
  const put = (fill, edge) => { g.font = `${size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.17; g.strokeStyle = edge; g.strokeText(s, x0, y); g.fillStyle = fill; g.fillText(s, x0, y); };
  put('#fff', '#170f2e');
  if (end > x0) { g.save(); g.beginPath(); g.rect(0, y - size, end, size * 2); g.clip(); put('#ff2f86', '#fff'); g.restore(); }
}
const g_w = (g, s, size) => { g.font = `${size}px ${FONT}`; return g.measureText(s).width; };

// say: the words in the player's language (game/noraebang.js).
export function idle(g, t, song, say) {
  scene(g, song.hue, t, 0.5 + 0.5 * Math.sin(t * 3));
  text(g, say.song(song), W / 2, H * 0.4, 118); text(g, song.by, W / 2, H * 0.56, 46, { fill: '#ffe08a' });
  text(g, say('pick'), W / 2, H * 0.78, 46);
}
// s: { song, t, trace: [[t, midi]], voice, score, cheer: { gold, at } }
export function singing(g, s, say) {
  const { song, t } = s, beat = 60 / song.bpm, ph = 1 - ((t / beat) % 1 + 1) % 1;
  scene(g, song.hue, t, ph * ph);
  text(g, '♪ ' + say.song(song), 34, 46, 42, { align: 'left', max: 700 });
  text(g, say('points', s.score), W - 34, 52, 62, { align: 'right', fill: '#ffe04a' });
  // The tune: bars going by, the line where "now" is, and your voice.
  const top = 104, bot = 384, now = W * 0.27, pps = 215, ms = song.notes.map((n) => n.m), lo = Math.min(...ms) - 2, hi = Math.max(...ms) + 2;
  const Y = (m) => bot - (m - lo) / (hi - lo) * (bot - top), X = (q) => now + (q - t) * pps;
  g.fillStyle = 'rgba(14,8,34,0.62)'; g.fillRect(0, top - 14, W, bot - top + 28);
  g.fillStyle = 'rgba(255,255,255,0.1)'; for (let i = 1; i < 5; i++) g.fillRect(0, top + (bot - top) * i / 5, W, 2);
  for (const n of song.notes) {
    const x = X(n.t), w = Math.max(20, n.d * pps);
    if (x > W || x + w < 0) continue;
    const got = s.got.get(n);
    g.fillStyle = got === 2 ? '#ffe04a' : got === 1 ? '#5fe39a' : got === 0 ? '#6d6190' : t >= n.t && t < n.t + n.d ? '#fff' : '#ff8cc3';
    g.beginPath(); g.roundRect(x, Y(n.m) - 13, w, 26, 13); g.fill();
  }
  g.fillStyle = '#fff'; g.fillRect(now - 3, top - 14, 6, bot - top + 28);
  // (your voice, moved to the octave of the tune)
  g.strokeStyle = '#4fe6ff'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath();
  let last = null, dot = null;
  for (const [q, m] of s.trace) {
    if (q < t - 1.7) continue;
    if (!m) { last = null; continue; }
    const n = song.notes.reduce((a, b) => (Math.abs(b.t + b.d / 2 - q) < Math.abs(a.t + a.d / 2 - q) ? b : a));
    const x = X(q), y = Math.max(top, Math.min(bot, Y(n.m + offBy(m, n.m))));
    if (last && q - last < 0.12 && Math.abs(dot[1] - y) < 90) g.lineTo(x, y); else g.moveTo(x, y);
    last = q; dot = [x, y];
  }
  g.stroke();
  if (s.voice) { g.fillStyle = '#4fe6ff'; g.beginPath(); g.arc(now, dot && s.trace.at(-1)?.[1] ? dot[1] : bot - 20, 17, 0, 7); g.fill(); }
  // The words: this line and the next, changing places as each is done.
  let i = song.lines.findIndex((_, k) => { const l = s.lines[k], e = l.at(-1); return t < e.t + e.d + 0.12; });
  if (i < 0) i = song.lines.length - 1;
  const read = s.lines[0].some((n) => n.r);
  words(g, s.lines[i], t, 482, 82, read);
  if (s.lines[i + 1]) words(g, s.lines[i + 1], -1, 634, 62, read);
  const first = s.lines[i][0].t - t;
  if (first > 0.05 && first < beat * 4 && (i === 0 || first > beat * 2)) text(g, String(Math.ceil(first / beat)), W / 2, 250, 170, { fill: '#ffe04a' });
  if (s.cheer && t - s.cheer.at < 0.7) text(g, say(s.cheer.gold ? 'great' : 'good'), now + 20, top + 34 - (t - s.cheer.at) * 40, 58, { align: 'left', fill: s.cheer.gold ? '#ffe04a' : '#7dffb4' });
}
export function result(g, t, song, r, say) {
  scene(g, song.hue, t, 0.5 + 0.5 * Math.sin(t * 6));
  if (r.score >= 50) for (let i = 0; i < 90; i++) { g.save(); g.translate((i * 137.5) % W + Math.sin(t * 2 + i) * 20, ((i * 83 + t * (120 + i % 5 * 40)) % (H + 40)) - 20); g.rotate(t * 3 + i); g.fillStyle = ['#ff4f9a', '#ffe04a', '#4fe6ff', '#7dffb4'][i % 4]; g.fillRect(-7, -4, 14, 8); g.restore(); }
  const n = Math.round(r.score * Math.min(1, t / 1.3));
  text(g, say('score'), W / 2, 90, 70);
  text(g, String(n), W / 2, 290, 330, { fill: '#ff2f86', edge: '#fff' });
  if (t > 1.3) text(g, say(r.score >= 95 ? 'r95' : r.score >= 80 ? 'r80' : r.score >= 50 ? 'r50' : r.score > HEARD ? 'r5' : 'r0'), W / 2, 520, 72, { fill: '#ffe04a' });
  if (t > 1.3) text(g, `${say('rhythm')} ${Math.round(r.rhythm * 100)}%   ${say('tune')} ${Math.round(r.tune * 100)}%`, W / 2, 630, 50);
}
