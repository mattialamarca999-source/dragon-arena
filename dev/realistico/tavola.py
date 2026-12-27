import cv2,numpy as np
A=cv2.imread('f1.ppm');B=cv2.imread('f2.ppm');ma=cv2.imread('f1.ppm.pgm',0);mb=cv2.imread('f2.ppm.pgm',0)
def kuw(im,r):
    f=im.astype(np.float32);k=r+1;m=cv2.boxFilter(f,-1,(k,k),anchor=(0,0));m2=cv2.boxFilter(f*f,-1,(k,k),anchor=(0,0));v=(m2-m*m).sum(2);best=None
    for dx,dy in((0,0),(-r,0),(0,-r),(-r,-r)):
        M=np.float32([[1,0,-dx],[0,1,-dy]]);S=(im.shape[1],im.shape[0]);mm=cv2.warpAffine(m,M,S,borderMode=cv2.BORDER_REPLICATE);vv=cv2.warpAffine(v,M,S,borderMode=cv2.BORDER_REPLICATE)
        if best is None: best,bv=mm.copy(),vv.copy()
        else: w=vv<bv;best[w]=mm[w];bv[w]=vv[w]
    return np.clip(best,0,255).astype(np.uint8)
C=kuw(kuw(B,5),3).astype(np.float32)/255
L=C.mean(2,keepdims=True);sh=np.array([.40,.27,.16]);hi=np.array([.55,.86,1.10]);C=np.power(C,1.18)*(sh*(1-L)*1.0+hi*L*.55+.50);C=np.clip(C*1.06,0,1)
rng=np.random.default_rng(3);n=cv2.GaussianBlur(rng.normal(0,1,L.shape[:2]).astype(np.float32),(0,0),1.1);n=cv2.filter2D(n,-1,np.eye(13,dtype=np.float32)/13);C=np.clip(C*(1+n[...,None]*.5),0,1)
C=(C*255).astype(np.uint8);C=cv2.addWeighted(C,1.7,cv2.GaussianBlur(C,(0,0),3),-.7,0)
for n_,i in zip('ABC',(A,B,C)): cv2.imwrite(f's{n_}.png',i)
def cut(im,m,n_):
    ys,xs=np.where(m>40);y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max();o=np.dstack([im,m])[y0:y1,x0:x1];cv2.imwrite(f'c{n_}.png',o);print(n_,o.shape)
cut(A,ma,'A');cut(B,mb,'B');cut(C,mb,'C')
