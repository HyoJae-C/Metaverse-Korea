// 「서울의 달」: the scroll is hung and the tiger starts back up (Yozi
// 2026-12-13: "show a screen, like the clinic does"; the cause, after two
// other tries: "what if the CCTV comes back?"). Three seconds over the whole
// screen, drawn here: the hall's camera on a monitor, its hacked loop running
// out, then the live picture with the tiger on the rope; then red, and the
// room's alarm takes over. Nobody's mistake. Everyone in the team sees it.
const css = `
.jw-cut { position: fixed; inset: 0; z-index: 70; background: #05060a; display: grid; place-items: center; transition: opacity .35s; }
.jw-cut.out { opacity: 0; }
.jw-cut canvas { width: min(100vw, 177.8vh); height: auto; aspect-ratio: 16 / 9; display: block; }
.jw-cut p { position: absolute; left: 0; right: 0; bottom: 12%; margin: 0; text-align: center; color: #fff; font: 700 clamp(18px, 4.2vw, 34px)/1.3 system-ui, sans-serif; text-shadow: 0 2px 8px #000; opacity: 0; transition: opacity .25s; padding: 0 16px; }
.jw-cut p.on { opacity: 1; }`;

function draw(g, t) {
  const W = 640, H = 360, live = t > 1.2, glitch = t > 0.9 && t < 1.2, red = t > 2.5 ? Math.min(1, (t - 2.5) / 0.3) : 0;
  g.fillStyle = '#05060a'; g.fillRect(0, 0, W, H);
  // the monitor's picture: the hall from the ceiling corner, grey-green
  g.save();
  if (glitch) g.translate((Math.random() - 0.5) * 16, 0);
  g.fillStyle = live ? '#1a2230' : '#16241c'; g.fillRect(20, 20, W - 40, H - 40);
  g.fillStyle = live ? '#222c3e' : '#1b2e23'; g.beginPath(); g.moveTo(20, 250); g.lineTo(W - 20, 215); g.lineTo(W - 20, H - 20); g.lineTo(20, H - 20); g.closePath(); g.fill(); // the floor
  // the case, and what hangs in it
  g.fillStyle = '#2b3550'; g.fillRect(280, 236, 96, 46); g.fillStyle = '#8f7a44'; g.fillRect(274, 230, 108, 8);
  g.strokeStyle = 'rgba(207,230,238,.6)'; g.lineWidth = 2; g.strokeRect(292, 150, 72, 80);
  if (live) { g.fillStyle = '#efe6cf'; g.fillRect(315, 158, 26, 62); g.fillStyle = '#b5482f'; g.fillRect(315, 158, 26, 5); g.fillRect(315, 215, 26, 5); } // (live: the scroll)
  else { g.fillStyle = '#dff6ff'; g.beginPath(); g.moveTo(328, 172); g.lineTo(346, 192); g.lineTo(328, 216); g.lineTo(310, 192); g.closePath(); g.fill(); } // (the loop: the stone, as it was an hour ago)
  if (live) { // and the tiger on the rope, going up
    const x = 440 + Math.sin(t * 5) * 8, y = 190 - (t - 1.2) * 50;
    g.strokeStyle = '#d8d2c0'; g.beginPath(); g.moveTo(440, 20); g.lineTo(x, y - 34); g.stroke();
    g.fillStyle = '#05060a';
    g.beginPath(); g.arc(x, y - 22, 15, 0, 7); g.fill();
    g.beginPath(); g.arc(x - 11, y - 34, 6, 0, 7); g.arc(x + 11, y - 34, 6, 0, 7); g.fill();
    g.fillRect(x - 12, y - 8, 24, 34); g.fillRect(x - 12, y + 24, 9, 26); g.fillRect(x + 3, y + 24, 9, 26); g.fillRect(x - 20, y - 30, 8, 26); g.fillRect(x + 12, y - 30, 8, 26);
    g.strokeStyle = '#ff3b3b'; g.lineWidth = 2; g.strokeRect(x - 34, y - 48, 68, 106); // the camera's box round what moves
  }
  g.restore();
  g.fillStyle = 'rgba(0, 0, 0, .18)'; for (let y = 20; y < H - 20; y += 4) g.fillRect(20, y, W - 40, 1); // scan lines
  if (glitch) { g.fillStyle = 'rgba(255, 255, 255, .25)'; for (let i = 0; i < 6; i++) g.fillRect(20, 20 + Math.random() * (H - 60), W - 40, 4 + Math.random() * 10); }
  // the labels (the same words in every language, like the terminal's)
  g.font = '700 18px ui-monospace, Menlo, monospace'; g.textBaseline = 'top';
  g.fillStyle = '#cfe6ee'; g.fillText('CAM 02 · HALL', 34, 32);
  if (!live) { g.fillStyle = '#58e08a'; g.fillText('LOOP ▶', W - 130, 32); }
  else if (Math.floor(t * 4) % 2 === 0) { g.fillStyle = '#ff3b3b'; g.fillText('● LIVE', W - 130, 32); }
  if (live) { g.fillStyle = '#ff3b3b'; g.fillText('LOOP LOST · MOTION DETECTED', 34, 58); }
  if (red) { g.fillStyle = `rgba(255, 30, 30, ${0.45 * red})`; g.fillRect(0, 0, W, H); }
}

// say: what went wrong, in a line; done(): when it is over (always called once).
export function playAlarmCut(say, done) {
  if (!document.getElementById('jw-cut-css')) { const s = document.createElement('style'); s.id = 'jw-cut-css'; s.textContent = css; document.head.append(s); }
  const box = document.createElement('div'), cv = document.createElement('canvas'), line = document.createElement('p');
  box.className = 'jw-cut'; cv.width = 640; cv.height = 360; line.textContent = '⚠️ ' + say;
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
