cd /home/claude/arena3 && python3 innesta3.py && for f in src/*.js; do node --check $f || exit 1; done; rm -rf art3; cp -r /home/claude/arena-pup/art2 art3; cp src/{index.html,game.js,sim.js,pup.js,pup-dati.js,g3.js,g3-dati.js} src/*.webp art3/; python3 - <<'P'
import re
p='/home/claude/arena3/art3/';GH='https://mattialamarca999-source.github.io/Dragon-war/'
g=open(p+'game.js',encoding='utf-8').read().replace("'../audio/","'audio/");open(p+'game.js','w',encoding='utf-8').write(g)
a=open(p+'index.html',encoding='utf-8').read().replace('../fonts/','fonts/').replace('href="../privacy.html"',f'href="{GH}privacy.html"').replace('href="../termini.html"',f'href="{GH}termini.html"').replace('href="../"',f'href="{GH}"')
a=re.sub(r'<link rel="manifest"[^>]*>\n','',a).replace('icon-192.png?v=2','icon-192.png');open(p+'index.html','w',encoding='utf-8').write(a)
P
