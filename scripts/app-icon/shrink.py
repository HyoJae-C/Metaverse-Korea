# Cuts the icon files to 256 colours (about a third of the bytes, same look).
# Needs Pillow. Run from the repository root, after build.mjs.
from PIL import Image

for name in ('favicon', 'apple-touch-icon', 'icon-192', 'icon-512', 'icon-maskable-512'):
    path = f'public/{name}.png'
    im = Image.open(path).convert('RGB')
    colours = im.quantize(256, Image.Quantize.MAXCOVERAGE, kmeans=8)
    im.quantize(palette=colours, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True) # (dots, not bands)
