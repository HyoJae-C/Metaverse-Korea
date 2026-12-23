// Pictures of the five Rovaniemi fish (core/lapland-fish.js), in the same
// soft clay look as the Seoul fish book: the book, the catch card, the fish
// on the hook, the elf grandpa's stall and the fish tank panel. One sheet
// (Yozi's GPT drawing, 2026-12-24), five 256 × 128 cells, noses to the left.
// It downloads with the first module that shows one of them.
const ORDER = ['fi-perch', 'fi-whitefish', 'fi-burbot', 'fi-pike', 'fi-char'];
const W = 256, H = 128;

let sheet = null;
function theSheet() {
  if (!sheet) { sheet = new Image(); sheet.src = `${import.meta.env.BASE_URL}assets/rovaniemi/fish.webp`; }
  return sheet;
}
if (typeof Image !== 'undefined') theSheet(); // ahead of the first catch

// A canvas element with the fish on it (css px; drawn at 2x), as large as
// fits. drawn(canvas): called once the fish is on it, now or when the sheet
// has arrived.
export function laplandFishIcon(id, w = 96, h = 48, cls = '', drawn = null) {
  const c = document.createElement('canvas'), row = ORDER.indexOf(id);
  c.width = w * 2; c.height = h * 2;
  c.style.width = w + 'px'; c.style.height = h + 'px';
  if (cls) c.className = cls;
  if (row < 0) return c;
  const pic = theSheet(), k = Math.min(c.width / W, c.height / H);
  const draw = () => {
    c.getContext('2d').drawImage(pic, 0, row * H, W, H, (c.width - W * k) / 2, (c.height - H * k) / 2, W * k, H * k);
    drawn?.(c);
  };
  if (pic.complete && pic.naturalWidth) draw();
  else pic.addEventListener('load', draw, { once: true });
  return c;
}
