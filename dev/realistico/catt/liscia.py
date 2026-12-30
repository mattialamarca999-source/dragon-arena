"""Toglie gli scalini della griglia dai bordi (Taubin): non rimpicciolisce le forme. Solo stoffe (14) e ali (3, 10): dita, corone e occhi restano precisi."""
import numpy as np
def liscia(v,i,giri=6,mat=(3,10,14)):
    p=np.frombuffer(v[:,:8].tobytes(),np.int16).reshape(-1,4).copy();q=p[:,:3].astype(np.float64);nn=v[:,8:12].view(np.int8).astype(np.float64)
    u,k=np.unique(p[:,:3],axis=0,return_inverse=True);k=k.ravel();n=len(u);x=u.astype(np.float64);t=k[i.reshape(-1,3)]
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);g=np.maximum(np.bincount(e[:,0],minlength=n),1)[:,None]
    fer=np.zeros(n,bool);fer[k[~np.isin(v[:,23],mat)]]=True
    def med(a):
        o=np.zeros_like(a)
        for c in range(a.shape[1]):o[:,c]=np.bincount(e[:,0],a[e[:,1],c],n)
        return o/g
    for _ in range(giri):
        for l in (.55,-.57):
            d=l*(med(x)-x);d[fer]=0;x=x+d
    m=np.zeros((n,3))
    for c in range(3):m[:,c]=np.bincount(k,nn[:,c],n)
    for _ in range(2):m=m/np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-6);z=med(m)*.5+m*.5;m=np.where(fer[:,None],m,z)
    m=m/np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-6);ok=~fer[k]
    p[ok,:3]=np.clip(np.round(x[k][ok]),-32767,32767).astype(np.int16);o=v.copy();o[:,:8]=np.frombuffer(p.tobytes(),np.uint8).reshape(-1,8)
    w=o[:,8:11].view(np.int8).copy();w[ok]=np.round(m[k][ok]*127).astype(np.int8);o[:,8:11]=w.view(np.uint8);return o
