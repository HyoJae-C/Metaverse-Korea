// Why does the game break up on this computer? An operator types "/렉" (/lag)
// in the chat and a small board shows, for the last 10 seconds: the screen's
// speed, the pictures drawn, the long waits between them and whose they were
// (the game's own work, or the graphics card and the browser), the graphics
// card's name and the times the sound broke up. To photograph and send
// (Yozi 2027-01-03: it broke up on a PC whose card nobody else can measure).
// Operators alone (am_operator, supabase/009_admin.sql). Loaded when asked for.
const SPAN = 10000, DRAW_MS = 1000;

// gaps: { at, gap, work } of each screen frame (ms: since the one before; the
// page's own work in the one before). What the board says of them.
export function readGaps(gaps) {
  const sorted = gaps.map((g) => g.gap).sort((a, b) => a - b), n = sorted.length;
  if (n < 20) return null;
  const tick = sorted[Math.floor(n / 10)], total = sorted.reduce((a, b) => a + b, 0);
  const late = gaps.filter((g) => g.gap > Math.max(tick * 1.8, tick + 8));
  const ours = late.filter((g) => g.work > g.gap * 0.6).length; // (the page was busy for most of the wait)
  return { hz: Math.round(1000 / tick), late: late.length, ours, theirs: late.length - ours, worst: Math.round(sorted[n - 1]), lost: Math.round(late.reduce((a, g) => a + g.gap - tick, 0) / total * 100), work: +(gaps.reduce((a, g) => a + g.work, 0) / n).toFixed(1) };
}

export function gpuName(gl) {
  try {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch { return '?'; }
}

// The board's lines. s: readGaps', fps: pictures drawn a second, holes: the
// sound's breaks since the board opened (undefined: this browser doesn't count).
export function boardLines(s, { fps, gpu, size, holes, heap }, ko = true) {
  const t = (k, e) => (ko ? k : e);
  return [
    t(`화면 ${s.hz} Hz · 그림 ${fps}장/초`, `Screen ${s.hz} Hz · ${fps} pictures a second`),
    t(`끊김 ${s.late}번 (게임 ${s.ours} · 그래픽카드·브라우저 ${s.theirs})`, `${s.late} long waits (game ${s.ours} · graphics card or browser ${s.theirs})`),
    t(`가장 긴 멈춤 ${s.worst} ms · 멈춘 시간 ${s.lost}%`, `Longest ${s.worst} ms · ${s.lost}% of the time`),
    t(`게임 계산 평균 ${s.work} ms`, `The game's work: ${s.work} ms on average`),
    t(`소리 끊김 ${holes ?? '모름'}${holes == null ? '' : '번'}`, `Sound breaks: ${holes ?? 'unknown'}`),
    t(`그리는 크기 ${size}${heap ? ` · 메모리 ${heap} MB` : ''}`, `Drawn at ${size}${heap ? ` · memory ${heap} MB` : ''}`),
    gpu,
  ];
}

// A long wait's own share of the page's long tasks ({ startTime, duration }: timers and arriving data, between the frames).
export const withTasks = (gaps, tasks) => gaps.map((g) => {
  let busy = 0;
  for (const k of tasks) busy += Math.max(0, Math.min(g.at, k.startTime + k.duration) - Math.max(g.at - g.gap, k.startTime));
  return busy > g.work ? { ...g, work: Math.min(busy, g.gap) } : g;
});

let open = null;
// On, off, or null when this account may not. renderer: the game's; holes(): the sound's count.
export async function toggleLagCheck({ client, renderer, holes = () => undefined, ko = true, doc = document }) {
  if (open) { open(); open = null; return false; }
  try {
    const { data, error } = await client.rpc('am_operator');
    if (error || data !== true) return null;
  } catch { return null; }
  if (open) return true; // (asked for twice while the answer was on its way)
  const box = doc.createElement('div');
  box.style.cssText = 'position:fixed;left:12px;top:90px;z-index:9999;max-width:min(360px,80vw);padding:10px 14px;border-radius:12px;background:rgba(15,20,40,.88);color:#fff;font:600 14px/1.55 sans-serif;white-space:pre-wrap;pointer-events:none';
  box.textContent = ko ? '재는 중… 10초쯤 가만히 있어 줘' : 'Measuring… about 10 seconds';
  doc.body.append(box);
  const gaps = [], drawn = [], gpu = gpuName(renderer.getContext()), heard = holes() ?? 0;
  const after = new MessageChannel(); // (answered once the frame's own work is done)
  const tasks = [];
  let watch = null;
  try { watch = new PerformanceObserver((l) => tasks.push(...l.getEntries())); watch.observe({ entryTypes: ['longtask'] }); } catch { /* not in Safari */ }
  let last = null, began = 0, work = null, count = renderer.info.render.frame, shown = performance.now(), raf = 0;
  after.port1.onmessage = () => { work = performance.now() - began; };
  const step = (now) => {
    raf = requestAnimationFrame(step);
    if (last != null && now > last) {
      if (now - last < 2000) gaps.push({ at: now, gap: now - last, work: work ?? now - last }); // (longer: another tab was open)
      if (renderer.info.render.frame !== count) { count = renderer.info.render.frame; drawn.push(now); }
    }
    last = now; began = now; work = null; // (still null at the next frame: busy all the way)
    after.port2.postMessage(0);
    while (gaps.length && gaps[0].at < now - SPAN) gaps.shift();
    while (tasks.length && tasks[0].startTime < now - SPAN * 2) tasks.shift();
    while (drawn.length && drawn[0] < now - SPAN) drawn.shift();
    if (performance.now() - shown < DRAW_MS) return;
    shown = performance.now();
    const s = readGaps(withTasks(gaps, tasks));
    if (!s) return;
    const sum = gaps.reduce((a, g) => a + g.gap, 0), h = holes(), c = renderer.domElement;
    box.textContent = boardLines(s, {
      fps: Math.round(drawn.length / sum * 1000), gpu, size: `${c.width}×${c.height}`,
      holes: h == null ? undefined : h - heard, heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576),
    }, ko).join('\n');
  };
  raf = requestAnimationFrame(step);
  open = () => { cancelAnimationFrame(raf); watch?.disconnect(); after.port1.close(); box.remove(); };
  return true;
}
