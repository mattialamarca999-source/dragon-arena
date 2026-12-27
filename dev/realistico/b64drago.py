import base64,struct,numpy as np
b=open('/home/claude/real/drago.bin','rb').read();nv,ni=struct.unpack('ii',b[:8]);v=np.frombuffer(b,np.uint8,nv*24,8).reshape(nv,24);i=np.frombuffer(b,np.uint16,ni,8+nv*24);k=int((v[i,23]!=0).argmax())
open('/home/claude/dragon-arena/dev/src/g3-drago.js','w').write('/* generato: il drago con gli occhiali, in 3D */\nPUP3.drago="%s";PUP3.peloD=%d;\n'%(base64.b64encode(b).decode(),k))
