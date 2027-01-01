import glob,os,numpy as np
from PIL import Image
for f in sorted(glob.glob('/tmp/fig/*_n.png')):
    k=os.path.basename(f)[:-6];n=np.asarray(Image.open(f).convert('RGB')).astype(float);b=np.asarray(Image.open(f.replace('_n.','_b.')).convert('RGB')).astype(float)
    a=np.clip(1-(b-n).mean(2)/255,0,1);c=np.where(a[...,None]>.02,n/np.maximum(a[...,None],.02),0).clip(0,255);o=Image.fromarray(np.dstack([c,a*255]).astype(np.uint8),'RGBA');x=Image.fromarray((a>.3).astype(np.uint8)*255).getbbox();o.crop((x[0]-6,x[1]-6,x[2]+6,x[3]+6)).save(f'/tmp/fig/{k}.png');print(k,x)
