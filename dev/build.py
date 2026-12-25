#!/usr/bin/env python3
"""Costruisce Dragon War Arena in out/ (= la cartella arena/ del sito).
ng.js si prende ogni volta da Dragon War (game.html costruito): i disegni dei cattivi restano gli stessi dei due giochi."""
import os, re, shutil, sys, json, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'src'), os.path.join(HERE, 'out')
DW = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/dragon-war/game.html'
os.makedirs(OUT, exist_ok=True)
s = open(DW, encoding='utf-8').read()
i0 = s.index('const NG = (() => {'); i1 = s.index('})();\n', s.index('return { draw, has:', i0)) + 6
j0 = s.index('const NG_H = {'); j1 = s.index('\n', j0)
pre = open(os.path.join(SRC, 'ng_pre.js'), encoding='utf-8').read()
ng = pre + '\n' + s[i0:i1] + '\n' + s[j0:j1] + '\n'
open(os.path.join(OUT, 'ng.js'), 'w', encoding='utf-8').write(ng)
for f in ['sim.js', 'game.js', 'manifest.webmanifest']:
    shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))
# i file con un numero di versione nel nome della richiesta: il telefono non tiene quelli vecchi
h = lambda f: hashlib.sha1(open(os.path.join(OUT, f), 'rb').read()).hexdigest()[:10]
html = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read()
for f in ['ng.js', 'sim.js', 'game.js']:
    html = html.replace(f'<script src="{f}"></script>', f'<script src="{f}?v={h(f)}"></script>')
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
ver = hashlib.sha1(html.encode()).hexdigest()[:10]
open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8').write(open(os.path.join(SRC, 'sw.js'), encoding='utf-8').read().replace('__VER__', ver))
for f in ['icon-192.png', 'icon-512.png', 'icon-mask-192.png', 'icon-mask-512.png']:
    if os.path.exists(os.path.join(SRC, f)): shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))
print('ok', {f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))})

# ---------- la versione da provare dentro Claude (artifact «Dragon Arena»): stessi file, percorsi propri ----------
ART, DWR = os.path.join(HERE, 'art'), '/home/claude/dw-repo'
GH = 'https://mattialamarca999-source.github.io/Dragon-war/'
os.makedirs(os.path.join(ART, 'audio'), exist_ok=True); os.makedirs(os.path.join(ART, 'fonts'), exist_ok=True)
for f in ['ng.js', 'sim.js']: shutil.copy(os.path.join(OUT, f), os.path.join(ART, f))
g = open(os.path.join(OUT, 'game.js'), encoding='utf-8').read().replace("'../audio/", "'audio/")
open(os.path.join(ART, 'game.js'), 'w', encoding='utf-8').write(g)
a = html.replace('../fonts/', 'fonts/').replace('href="../privacy.html"', f'href="{GH}privacy.html"').replace('href="../termini.html"', f'href="{GH}termini.html"').replace('href="../"', f'href="{GH}"')
a = a.replace('<link rel="manifest" href="manifest.webmanifest?v=2">\n', '')
for f in ['ng.js', 'sim.js', 'game.js']: a = re.sub(r'src="%s\?v=[0-9a-f]+"' % re.escape(f), f'src="{f}"', a)   # dentro Claude ogni versione ha già il suo indirizzo
open(os.path.join(ART, 'index.html'), 'w', encoding='utf-8').write(a)
shutil.copy(os.path.join(OUT, 'icon-192.png'), os.path.join(ART, 'icon-192.png'))
for f in ['lilita-one.woff', 'nunito.woff', 'OFL-LilitaOne.txt', 'OFL-Nunito.txt']: shutil.copy(os.path.join(DWR, 'fonts', f), os.path.join(ART, 'fonts', f))
sim = open(os.path.join(SRC, 'sim.js'), encoding='utf-8').read()
keys = re.findall(r"\n  (\w+):\s*\{ name: '[^']*', role:", sim); voices = set()
for k in keys:
    line = re.search(r"\n  %s:[^\n]*" % k, sim).group(0); mv = re.search(r"voice: '(\w+)'", line); voices.add(mv.group(1) if mv else k)
gs = open(os.path.join(SRC, 'game.js'), encoding='utf-8').read(); sfx = re.search(r"const SFX = \[([^\]]+)\]", gs).group(1).replace("'", '').replace(' ', '').split(',')
need = ['mus_menu.mp3', 'mus_w8.mp3', 'CREDITI.txt'] + [x + '.mp3' for x in sfx] + ['v_%s.mp3' % v for v in voices]
for f in need: shutil.copy(os.path.join(DWR, 'audio', f), os.path.join(ART, 'audio', f))
print('art', len(need), 'audio', sum(os.path.getsize(os.path.join(ART, 'audio', f)) for f in need) // 1024, 'KB')
