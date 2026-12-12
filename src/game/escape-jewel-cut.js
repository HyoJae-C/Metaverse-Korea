// 「서울의 달」: the moment the scroll is hung (Yozi 2026-12-13: "show a
// screen, like the clinic does: the guard goes 'what was that?', opens the
// door and comes in"). Three seconds over the whole screen, drawn here: the
// dark hall, its door, the guard in the doorway with his torch; then red, and
// the room's alarm takes over. Everyone in the team sees it.
const css = `
.jw-cut { position: fixed; inset: 0; z-index: 70; background: #05060a; display: grid; place-items: center; transition: opacity .35s; }
.jw-cut.out { opacity: 0; }
.jw-cut canvas { width: min(100vw, 177.8vh); height: auto; aspect-ratio: 16 / 9; display: block; }
.jw-cut p { position: absolute; left: 0; right: 0; bottom: 12%; margin: 0; text-align: center; color: #fff; font: 700 clamp(18px, 4.2vw, 34px)/1.3 system-ui, sans-serif; text-shadow: 0 2px 8px #000; opacity: 0; transition: opacity .25s; padding: 0 16px; }
.jw-cut p.on { opacity: 1; }`;

function draw(g, t) {
  const W = 640, H = 360, open = Math.max(0, Math.min(1, (t - 0.7) / 0.6)), red = t > 2.6 ? Math.min(1, (t - 2.6) / 0.25) : 0;
  g.fillStyle = '#0b1020'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#141a2e'; g.fillRect(0, 250, W, 110); // the floor
  // the case, far left: the scroll hangs where the stone was
  g.fillStyle = '#1c2540'; g.fillRect(70, 200, 90, 60);
  g.strokeStyle = 'rgba(207,230,238,.55)'; g.lineWidth = 2; g.strokeRect(80, 110, 70, 90);
  g.fillStyle = '#efe6cf'; g.fillRect(100, 118, 30, 70); g.fillStyle = '#b5482f'; g.fillRect(100, 118, 30, 5); g.fillRect(100, 183, 30, 5);
  // the door, right: its frame, the light behind it as it opens
  const dx = 400, dw = 110, dh = 210, dy = 250 - dh;
  g.fillStyle = '#2a3150'; g.fillRect(dx - 8, dy - 8, dw + 16, dh + 8);
  g.fillStyle = `rgba(255, 233, 168, ${0.9 * open})`; g.fillRect(dx, dy, dw, dh);
  if (open > 0) { // the light on the floor
    const k = open;
    g.fillStyle = `rgba(255, 233, 168, ${0.22 * k})`;
    g.beginPath(); g.moveTo(dx, 250); g.lineTo(dx + dw, 250); g.lineTo(dx + dw + 60 * k, H); g.lineTo(dx - 240 * k, H); g.closePath(); g.fill();
  }
  // the guard in the doorway: cap, shoulders, the torch and its beam
  if (open > 0.5) {
    const a = Math.min(1, (open - 0.5) * 2), cx = dx + dw / 2 + (1 - a) * 30;
    g.fillStyle = '#0d1226';
    g.beginPath(); g.arc(cx, dy + 62, 20, 0, 7); g.fill(); // head
    g.fillRect(cx - 24, dy + 44, 48, 10); g.fillRect(cx - 18, dy + 34, 36, 12); g.fillRect(cx - 24, dy + 50, 62, 5); // the cap and its peak
    g.fillRect(cx - 30, dy + 84, 60, 126); // body
    g.fillRect(cx - 52, dy + 100, 26, 12); // the arm with the torch
    const sweep = Math.sin((t - 1.3) * 3) * 0.12;
    g.fillStyle = `rgba(255, 243, 176, ${0.3 * a})`;
    g.beginPath(); g.moveTo(cx - 52, dy + 106); g.lineTo(60, 150 + sweep * 300); g.lineTo(60, 300 + sweep * 300); g.closePath(); g.fill();
    g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(cx - 54, dy + 106, 5, 0, 7); g.fill();
  }
  // the door leaf, swinging away
  g.fillStyle = '#39415f'; g.fillRect(dx + dw * open, dy, dw * (1 - open), dh);
  if (open < 1) { g.fillStyle = '#d8b25a'; g.fillRect(dx + dw * open + 8, dy + 110, 6, 14); }
  if (red) { g.fillStyle = `rgba(255, 30, 30, ${0.45 * red})`; g.fillRect(0, 0, W, H); }
}

// say: the guard's line; done(): when it is over (always called once).
export function playAlarmCut(say, done) {
  if (!document.getElementById('jw-cut-css')) { const s = document.createElement('style'); s.id = 'jw-cut-css'; s.textContent = css; document.head.append(s); }
  const box = document.createElement('div'), cv = document.createElement('canvas'), line = document.createElement('p');
  box.className = 'jw-cut'; cv.width = 640; cv.height = 360; line.textContent = '💬 ' + say;
  box.append(cv, line);
  document.body.append(box);
  const g = cv.getContext('2d'), t0 = performance.now();
  let over = false, raf = 0;
  const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); box.classList.add('out'); setTimeout(() => box.remove(), 380); done?.(); };
  const step = () => {
    const t = (performance.now() - t0) / 1000;
    draw(g, t);
    if (t > 1.3) line.classList.add('on');
    if (t >= 3) end(); else raf = requestAnimationFrame(step);
  };
  step();
  setTimeout(end, 3600); // (a hidden tab draws nothing: still over in time)
  box.onclick = end;
  return box;
}
