import struct,json,gzip,base64,numpy as np
from liscia import liscia
N="goblin orco barbablu uncino morgana tremotino mangiafuoco reginacattiva strega dracula medusa fantasma babajaga ciclope gigante dragonero reginanevi".split()
def pacco(f):
    b=open(f,'rb').read();nv,ni=struct.unpack('ii',b[:8]);v=np.frombuffer(b,np.uint8,nv*24,8).reshape(nv,24).copy();i=np.frombuffer(b,np.uint16,ni,8+nv*24).astype(np.int32)
    v=liscia(v,i);q=v[i,23]!=0;k=int(q.argmax()) if q.any() else ni
    p=np.frombuffer(v[:,:8].tobytes(),np.int16).reshape(nv,4).astype(np.int32);d=np.diff(p,axis=0,prepend=0).astype(np.uint16);o=b''
    for c in range(4):o+=(d[:,c]&255).astype(np.uint8).tobytes()+(d[:,c]>>8).astype(np.uint8).tobytes()
    for c in range(8,24):o+=np.diff(v[:,c].astype(np.int32),prepend=0).astype(np.uint8).tobytes()
    e=np.diff(i,prepend=0).astype(np.uint16);o+=(e&255).astype(np.uint8).tobytes()+(e>>8).astype(np.uint8).tobytes()
    return base64.b64encode(gzip.compress(o,9)).decode(),nv,ni,k
O={};tot=0;T=0
for n in N:
    s,nv,ni,k=pacco(n+'.bin');j=json.load(open(n+'.json'));O[n]={'d':s,'nv':nv,'ni':ni,'pelo':k,'w':j['w'],'e1':j['e1'],'e0':j['e0'],'o':j['o']};tot+=len(s);T+=ni//3
open('/home/claude/dragon-arena/dev/src/g3-catt.js','w').write('/* generato: i 17 cattivi in 3D (cattivi.c), compressi */\nPUP3.catt='+json.dumps(O,separators=(',',':'))+';\n');print(tot//1024,'KB',T//len(N),'triangoli in media')
