import sys,re
s=open('toon.js').read()
mark='\nconst DRAW = {'
for f in sys.argv[1:]:
    t=open(f).read(); tag=f'/*<{f}>*/'
    s=re.sub(re.escape(tag)+r'.*?'+re.escape(tag.replace('<','</')),'',s,flags=re.S)
    i=s.index(mark); s=s[:i]+'\n'+tag+t+tag.replace('<','</')+s[i:]
open('toon.js','w').write(s)
