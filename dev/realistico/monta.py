# mette i fotogrammi in un foglio solo per cattivo (con le misure in un file) e i pezzi del campo in un altro
import json,os
from PIL import Image
def leggi(f):
    a=Image.open(f+'.ppm').convert('RGB');a.putalpha(Image.open(f+'.ppm.pgm'));return a
out='/home/claude/arena-pup/src'
AN={'fer':20,'cor':30,'att':18,'sup':22,'col':6}
fr=[];ai={}
for k,n in AN.items():
    ai[k]=[len(fr),n]
    for i in range(n): fr.append(leggi(f'gi/{k}{i}'))
bb=[f.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox() for f in fr]
x0=min(b[0] for b in bb)-1;y0=min(b[1] for b in bb)-1;x1=max(b[2] for b in bb)+1;y1=max(b[3] for b in bb)+1
w,h=x1-x0,y1-y0;C=10;R=-(-len(fr)//C);S=Image.new('RGBA',(C*w,R*h))
for i,f in enumerate(fr): S.paste(f.crop((x0,y0,x1,y1)),(i%C*w,i//C*h))
S.save(f'{out}/pup-lupo.webp',quality=62,alpha_quality=80,method=6)
A={'lupo':{'w':w,'h':h,'cols':C,'ax':156-x0,'ay':262-y0,'alt':198,'an':ai,'src':'pup-lupo.webp'}}
pz={}
P=['cassa','bushA','bushB','palla','uovo','nido','fungo','fiore10','fiore11','fiore12']
ims=[leggi('ca/'+p) for p in P];X=0;H=max(i.height for i in ims);T=Image.new('RGBA',(sum(i.width+2 for i in ims),H))
for p,i in zip(P,ims): T.paste(i,(X,0));pz[p]=[X,0,i.width,i.height];X+=i.width+2
T.save(f'{out}/pup-campo.webp',quality=90,method=6)
# erba e sabbia senza giunte
import numpy as np
for p in ('erba','sabbia'):
    a=np.asarray(Image.open(f'ca/{p}.ppm')).astype(np.float32);n=512;m=128;t=np.linspace(0,1,m,dtype=np.float32);t=t*t*(3-2*t)
    b=a[:n+m,:n+m].copy();b[:,:m]=b[:,n:n+m]*(1-t)[None,:,None]+b[:,:m]*t[None,:,None];b=b[:,:n];b[:m]=b[n:n+m]*(1-t)[:,None,None]+b[:m]*t[:,None,None];b=b[:n]
    Image.fromarray(b.astype(np.uint8)).save(f'{out}/pup-{p}.webp',quality=82,method=6)
open(f'{out}/pup-dati.js','w').write('/* generato da monta.py: fogli dei pupazzi */\nconst PUPD='+json.dumps({'c':A,'pz':pz},separators=(',',':'))+';\n')
print(w,h,S.size,[ (f,os.path.getsize(f'{out}/{f}')//1024) for f in os.listdir(out) if f.startswith('pup')])
