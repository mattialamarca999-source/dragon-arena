# BOZZA TERZA PERSONA: stesso Lupo, telecamera alle spalle, campo che si apre davanti
import re
s=open('lupo5.c').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:90]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
s=s.replace("p.z-1.02f-.18f*sinf(p.x*1.3f)","p.z-.25f*sinf(p.x*.45f)").replace("q.z-1.02f-.18f*sinf(q.x*1.3f)","q.z-.25f*sinf(q.x*.45f)").replace("cz-1.02f-.18f*sinf(cx*1.3f)","cz-.25f*sinf(cx*.45f)").replace("))-.27f","))-.62f")
r("if(p.z<.2f){float b=1e9f;for(int i=0;i<7;i++)","{float b=1e9f;for(int i=0;i<14;i++)")
i=s.index("static const v3 BU[7]=");j=s.index("static float setF(",i)
s=s[:i]+"""static const v3 BU[14]={{3.4f,.40f,2.5f},{4.0f,.45f,2.9f},{4.5f,.40f,2.4f},{8.2f,.5f,-1.9f},{8.8f,.55f,-2.6f},{8.3f,.5f,-3.3f},{13.5f,.9f,-6},{13.8f,1.0f,-3.6f},{14.2f,1.1f,-1.2f},{14.f,1.0f,1.4f},{13.7f,1.1f,3.9f},{13.2f,.9f,6.4f},{2.2f,.4f,-4.3f},{2.9f,.5f,-4.9f}};
static const float BR[14]={.52f,.60f,.48f,.62f,.75f,.62f,1.3f,1.4f,1.5f,1.35f,1.5f,1.3f,.55f,.7f};
"""+s[j:]
r("static const v3 MU[3]={{1.02f,0,-.62f},{1.24f,0,-.46f},{-1.02f,0,.42f}};static const float MS[3]={1.0f,.62f,.72f};","static const v3 MU[3]={{2.6f,0,1.35f},{2.9f,0,1.65f},{4.6f,0,-1.5f}};static const float MS[3]={1.0f,.62f,1.1f};")
# casse grandi come ripari
i=s.index("{v3 k=psub(p,V(-1.12f,.27f,-.28f));");j=s.index("for(int i=0;i<3;i++){v3 k=mul(psub(p,MU[i])",i)
s=s[:i]+"""static const v3 CX[6]={{3.6f,0,-2.1f},{3.75f,0,-3.2f},{6.6f,0,1.7f},{6.5f,0,2.8f},{3.7f,1.1f,-2.7f},{10.4f,0,.2f}};static const float CA_[6]={.06f,-.08f,.05f,-.04f,.3f,.1f};
 for(int c=0;c<6;c++){v3 k=mul(sub(p,add(CX[c],V(0,.55f,0))),.5f);if(len(k)<.62f){float co=cosf(CA_[c]),si=sinf(CA_[c]);k=V(co*k.x+si*k.z,k.y,-si*k.x+co*k.z);float gy=fabsf(fmodf(k.y+5.27f,.135f)-.0675f);float b=box(k,V(.25f,.255f,.25f),.010f)+.016f*ss(.054f,.066f,gy);v3 u=V(fabsf(k.x),fabsf(k.y),fabsf(k.z));float fr=box(V(u.x-.235f,u.y,u.z-.235f),V(.045f,.272f,.045f),.008f);fr=fminf(fr,box(V(u.x,u.y-.245f,u.z-.255f),V(.27f,.038f,.026f),.008f));fr=fminf(fr,box(V(u.x-.255f,u.y-.245f,u.z),V(.026f,.038f,.27f),.008f));b=fminf(b,fr)+.006f*(noise(V(k.x*9,k.y*50,k.z*9+c))-.5f);M(b*1.6f,WOOD)}else{float b=(len(k)-.48f)*2;if(b<d)d=b;}}
 """+s[j:]
r("psub(p,V(.78f,.0f,.50f))","psub(p,V(4.4f,.0f,.35f))")
r("!(!NOW&&fabsf(cx)<.75f&&fabsf(cz)<.45f)&&cz>-1.0f&&","cx<9&&")
r("i<330&&t<15","i<620&&t<26")
r("else if(!cam)","else if(cam>=5){LENS=0;float A[3][6]={{1.0f,1.62f,.62f,4.3f,.13f,.46f},{1.9f,1.0f,0,6.6f,.40f,.46f},{2.6f,.5f,0,9.0f,.70f,.42f}};float*a=A[cam-5];tg=V(a[0],a[1],a[2]);dist=a[3];pit=a[4];FOV=a[5];yaw=-1.5f;}else if(!cam)")
r("LK=norm(V(.62f,1.0f,.42f))","LK=norm(V(-.45f,1.0f,.62f))")
open('terza.c','w').write(s)
s=open('terza.c').read()
r(",7,Z)>.42f",",7,Z)>.84f")
r("yaw=-1.5f;}","yaw=-1.5f;if(SPR){yaw=1.75f;tg=V(0,1.15f,0);dist=atof(v[9]);pit=atof(v[10]);}}")
open('terza.c','w').write(s)
