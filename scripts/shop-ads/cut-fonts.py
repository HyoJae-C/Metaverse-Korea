"""Cut the shop ads' fonts down to the letters their items and shops use.

  pip install fonttools brotli
  python3 scripts/shop-ads/cut-fonts.py <folder with the fonts from github.com/google/fonts>

Run it after changing CAMPAIGNS in src/game/shop-ads.js (tests/shop-ads.test.mjs
says when). Writes public/ads/fonts/<lang>.woff2 and letters.json.
"""
import json, os, subprocess, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SRC, OUT = sys.argv[1], 'public/ads/fonts'
FONTS = {'ko': 'Jua-Regular.ttf', 'en': 'Fredoka[wdth,wght].ttf', 'ja': 'MPLUSRounded1c-ExtraBold.ttf',
         'zh': 'ZCOOLKuaiLe-Regular.ttf', 'price': 'MPLUSRounded1c-ExtraBold.ttf'}
letters = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', '''
import { readFileSync } from 'node:fs';
import { adLetters } from './src/game/shop-ads.js';
console.log(JSON.stringify(adLetters(JSON.parse(readFileSync('public/regions/another-seoul/stores.json')).stores)));''']))
for lang, file in FONTS.items():
    font = TTFont(os.path.join(SRC, file))
    if 'fvar' in font:
        font = instancer.instantiateVariableFont(font, {'wght': 700, 'wdth': 100})
    missing = [c for c in letters[lang] if ord(c) not in font.getBestCmap()]
    if missing:
        print(lang, 'has no', ''.join(missing), '(shown in the plain font)')
    s = subset.Subsetter(subset.Options(layout_features=['kern'], flavor='woff2'))
    s.populate(text=letters[lang])
    s.subset(font)
    font.flavor = 'woff2'
    font.save(f'{OUT}/{lang}.woff2')
with open(f'{OUT}/letters.json', 'w') as f:
    json.dump(letters, f, ensure_ascii=False, indent=1)
    f.write('\n')
