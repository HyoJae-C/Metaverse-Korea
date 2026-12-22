// Full-screen things with nothing of the street showing round them: the
// textbook reader and the gallery's shooting game. While one is up the 3D view
// behind isn't drawn (the game keeps going), like with the full map, to keep
// phones cool (Yozi, 2026-11-21). Looked up four times a second, not every
// frame.
//
// The bag, 🪞 Style and MODUTALK fill the screen too (Yozi 2026-12-09: "stop the
// screen while they are open"): the view behind stays as it was (dimmed on a
// computer), your character stands still, and the name tags over people are
// hidden (they would keep moving over a still picture). The game itself, and
// the connection to everyone, keep going.
//
//   const covered = createScreenCovered();
//   if (covered(dt)) skip drawing;
//   covered.sheet: a sheet (bag, MODUTALK) is up: don't walk.
export const COVERS = '#book-panel.book-full:not([hidden]), .gallery-fps';
// The notebook's books fill the screen too (Yozi 2026-12-16).
export const BOOKS = ['fishbook', 'stamp', 'dex', 'recipe', 'farmlog', 'escbook'].map((id) => `#${id}-panel:not([hidden])`).join(', ');
export const SHEETS = '#bag-panel:not([hidden]), #style-panel:not([hidden]), #friends-panel.phone-look:not([hidden]), ' + BOOKS;

export function createScreenCovered({ doc = globalThis.document, every = 0.25 } = {}) {
  let t = 0, on = false;
  const covered = (dt) => {
    t -= dt;
    if (t > 0) return on;
    t = every;
    const sheet = !!doc?.querySelector(SHEETS);
    if (sheet !== covered.sheet) doc?.body?.classList.toggle('sheet-up', sheet);
    covered.sheet = sheet;
    on = sheet || !!doc?.querySelector(COVERS);
    return on;
  };
  covered.sheet = false;
  return covered;
}
