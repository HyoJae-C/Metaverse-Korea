// The pictures beside the start card move (computers only): short silent clips
// of the game over their stills, public/wall/<name>.webm (filmed by
// scripts/start-wall/clips.mjs). Each is downloaded when it first shows,
// plays only while it shows, and all go once you are in town.
export function moveWall(start) {
  const net = navigator.connection;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || net?.saveData || /2g|3g/.test(net?.effectiveType || '')) return;
  const clips = [...start.querySelectorAll('.wall-pic')].map((pic) => {
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none' });
    v.dataset.clip = pic.className.match(/p-(\w+)/)[1];
    pic.prepend(v);
    return v;
  });
  const seen = new IntersectionObserver((list) => {
    if (start.hidden) { // in town: nothing left of them
      seen.disconnect();
      for (const v of clips) { v.removeAttribute('src'); v.load(); v.remove(); }
      return;
    }
    for (const { target: v, isIntersecting } of list) {
      if (!isIntersecting) { v.pause(); continue; }
      if (!v.src) v.src = `${import.meta.env?.BASE_URL || './'}wall/${v.dataset.clip}.webm`;
      v.play().catch(() => {}); // (not allowed or not there: the still stays)
    }
  });
  for (const v of clips) seen.observe(v);
}
