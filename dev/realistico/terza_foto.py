import math,subprocess,json
from PIL import Image
W,H=1098,494
A=[(1.0,1.62,.62,4.3,.13,.46),(1.9,1.0,0,6.6,.40,.46),(2.6,.5,0,9.0,.70,.42)]
E=[[(5.4,1.25)],[(5.0,1.25),(9.2,1.15)],[(4.4,1.0),(4.2,-.95)]]
def n(v): l=math.sqrt(sum(a*a for a in v));return [a/l for a in v]
def cr(a,b): return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
out=[]
for i,(tx,ty,tz,d,p,f) in enumerate(A):
    c=i+5;yaw=-1.5
    o=[math.sin(yaw)*math.cos(p),math.sin(p),math.cos(yaw)*math.cos(p)];ro=[tx+o[0]*d,ty+o[1]*d,tz+o[2]*d];fw=[-a for a in o];rt=n(cr(fw,[0,1,0]));up=cr(rt,fw)
    def pr(q): v=[q[k]-ro[k] for k in range(3)];z=sum(a*b for a,b in zip(v,fw));return (W/2+sum(a*b for a,b in zip(v,rt))/z/f*H/2,H/2-sum(a*b for a,b in zip(v,up))/z/f*H/2,z)
    im=Image.open(f'T{c}.ppm').convert('RGB');lab=[]
    for (x,z) in sorted(E[i],reverse=True):
        q=[x,1.15,z];dd=math.dist(q,ro);pp=math.asin((ro[1]-1.15)/dd);subprocess.run(['./terza','3','420',str(H),'en.ppm','2','1','2.6',str(c),f'{dd}',f'{pp}'],check=True)
        e=Image.open('en.ppm');m=Image.open('en.ppm.pgm');X,Y,_=pr(q);im.paste(e,(round(X-210),round(Y-H/2)),m);t=pr([x,2.75,z]);lab.append([t[0],t[1]])
    im.save(f'T{c}.png');out.append(lab)
json.dump(out,open('T.json','w'))
