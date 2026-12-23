#!/usr/bin/python3
"""Build the app's two WOFF2 subsets from locally installed Noto CJK faces."""
from pathlib import Path
import os
import re
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = Path(os.environ.get('NOTO_CJK_DIR', '/usr/share/fonts/opentype/noto'))
TARGET = ROOT / 'public' / 'resources'
LICENSE = (ROOT / 'FONTS.md').read_text(encoding='utf-8').split('```text')[1].split('```')[0].strip()
PUNCT = '　，。！？；：、（）【】《》「」『』“”‘’—…·～％￥→←'
ASCII = ''.join(chr(n) for n in range(32, 127))


def texts():
    sources = [ROOT / 'index.html', *sorted(ROOT.glob('*.js'))]
    full = '\n'.join(p.read_text(encoding='utf-8') for p in sources)
    # Match the static and dynamic titles used by the view helpers.
    patterns = [
        r'<h[123]\b[^>]*>(.*?)</h[123]>',
        r'(?:popup|intro|parts)\(\s*[\'"]([^\'"]+)',
        r'(?:menu\(|\[)\s*\'[a-zA-Z]+\',\s*\'[a-zA-Z]+\',\s*\'([^\']+)\'',
        r'(?:title|pair|question|ask|heading|label)\s*[:=]\s*\'([^\']+)\'',
        r'\'([^\'\n]{1,46}？)\'',
        r'\[\s*\'([^\'\n]{1,21})\'\s*,',
        r'(?:const (?:label|title)|heading)\s*=\s*([^;]+);',
        r'parts\(\s*[^\'()]*\?\s*(\'[^\']+\'\s*:\s*\'[^\']+\')',
        r'\bask\s*=\s*([^;]+);',
    ]
    titles = ''.join(s for pat in patterns for s in re.findall(pat, full, re.S))
    common = PUNCT + '之间0123456789 AI'
    return full + common + ASCII, ''.join(c for c in titles if not c.isascii()) + common


def generate(source, family, text, out):
    font = TTFont(FONT_DIR / source, fontNumber=2, recalcTimestamp=False)
    names = font['name']
    assert names.getDebugName(1).endswith('CJK SC')
    style = names.getDebugName(2)
    options = subset.Options()
    options.hinting = False
    options.layout_features = []
    options.drop_tables += ['BASE', 'VORG', 'vhea', 'vmtx', 'GSUB', 'GPOS', 'GDEF']
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    chars = {ord(c) for c in text if c.isprintable() or c == '　'}
    missing = chars - font.getBestCmap().keys()
    if missing:
        raise ValueError('Missing characters: ' + ''.join(map(chr, sorted(missing))))
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=chars)
    sub.subset(font)
    psname = family.replace(' ', '') + '-' + style
    fullname = family + ' ' + style
    for number, value in {1: family, 3: psname, 4: fullname, 6: psname, 13: LICENSE}.items():
        names.removeNames(nameID=number)
        names.setName(value, number, 3, 1, 0x409)
    cff = font['CFF '].cff
    cff.fontNames[0] = psname
    cff.topDictIndex[0].FullName = fullname
    cff.topDictIndex[0].FamilyName = family
    font.flavor = 'woff2'
    target = TARGET / out
    font.save(target)
    with TTFont(target) as check:
        assert check.flavor == 'woff2'
        assert chars <= check.getBestCmap().keys()
        assert check['name'].getDebugName(13) == LICENSE
        assert check['name'].getDebugName(0)
        print(f'{out}: {len(chars)} characters, {target.stat().st_size} bytes')


if __name__ == '__main__':
    TARGET.mkdir(exist_ok=True, parents=True)
    body, title = texts()
    generate('NotoSansCJK-Regular.ttc', 'Between UI SC', body, 'ui.woff2')
    generate('NotoSerifCJK-Bold.ttc', 'Between Title SC', title, 'title.woff2')
