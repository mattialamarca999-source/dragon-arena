import sys,re
sys.path.insert(0,'/home/claude/real/catt')
s=open('/home/claude/real/catt/pacco.py').read();exec(s[:s.index('O={}')])   # le stesse funzioni dei cattivi
d,nv,ni,k=pacco('/home/claude/real/drago.bin')
open('/home/claude/dragon-arena/dev/src/g3-drago.js','w').write('/* generato: il drago con gli occhiali, in 3D (compresso) */\nPUP3.drago={d:"%s",nv:%d,ni:%d};PUP3.peloD=%d;\n'%(d,nv,ni,k));print('drago',len(d)//1024,'KB',nv,'vertici')
