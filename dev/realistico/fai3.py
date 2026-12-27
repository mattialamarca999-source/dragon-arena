# LUPO "PULITO" PER IL GIOCO: via cuffia, fiocco, orecchino, toppe, cuciture, baffi, cestino, bottoni. Restano sciarpa, panciotto, calzoni, benda.
s=open('lupo2.c').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:90]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
r("if(len(sub(q0,V(.3f,2.05f,0)))<.55f){float K=HS;M(K*capD(q0),CAP)","if(0){float K=HS;M(K*capD(q0),CAP)")
r("if(p.z*1.f>0||1){v3 w=toHead(p)","if(0){v3 w=toHead(p)")
r("{v3 k=q;if(k.y>1.85f&&k.x<.6f)","{v3 k=q;if(0)")
r("t*=mixf(.15f,1,ss(-.005f,.03f,patchD(p)));","")
r("if(q.z>0&&q.y<1.9f&&q.y>1.65f)t*=","if(0)t*=")
i=s.index("static void dettagli(){"); j=s.index("static const char*_x" ) if "static const char*_x" in s else s.index("typedef struct{float t,bob",i)
s=s[:i]+"static void dettagli(){NS=NG=NP=0;}\n"+s[j:]
r("if(len(k)<.32f){float w=.007f*sinf(k.y*150)","if(0){float w=.007f*sinf(k.y*150)"); r("else{float b=len(k)-.24f;if(b<d)d=b;} }\n { extern int SETON","}\n { extern int SETON")
# proporzioni da pupazzo: testa grande, orecchie grandi, occhi grandi, mani grandi
r("HS=1.42f;BW=1.05f;","HS=1.60f;BW=1.04f;")
r("cone(q,V(.325f,1.985f,.115f),V(.235f,2.20f,.195f),.088f,.012f)","cone(q,V(.315f,1.975f,.118f),V(.175f,2.285f,.225f),.102f,.014f)")
r("ell(q,V(.385f,2.075f,.170f),V(.055f,.115f,.048f))","ell(q,V(.350f,2.105f,.185f),V(.062f,.140f,.056f))")
r("(ST==1?.050f:.039f)","(ST==1?.064f:.039f)")
r("V(.605f,1.950f,.050f),V(.505f,1.990f,.140f),.012f,.004f","V(.622f,1.955f,.040f),V(.490f,2.020f,.165f),.022f,.014f",0)
r("V(.085f,.06f,.08f)),.04f);d=smin(d,a,.07f)","V(.115f,.085f,.105f)),.05f);d=smin(d,a,.07f)")
r("return ST==1?t*.62f+.006f:t;}","return ST==1?t*.40f+.006f:t;}")
# denti: pochi e grossi
r("M(K*cone(q,V(x,y+.022f,z),V(x+.006f+cr*.022f,y-l*(1+cr*.4f),z*1.02f+cr*.008f),i==4?.0165f:.0135f,.0022f),(i==3&&q0.z>0)?GOLD:TOOTH)","if(i==1||i==3||i==4){if(i<4)l=.045f;M(K*cone(q,V(x,y+.022f,z),V(x+.006f,y-l,z*1.02f),i==4?.024f:.020f,.004f),TOOTH)}")
r("if(i<5){float X=mixf(.58f","if(i==2||i==4){float X=mixf(.58f"); r("L=i==4?.075f:.032f","L=i==4?.070f:.040f"); r("i==4?.0145f:.0115f,.0022f),TOOTH)","i==4?.021f:.018f,.004f),TOOTH)")
# colori netti: dorso blu, muso e petto crema
r("c=mix3(c,mul(dk,.55f),st*.72f);","(void)st;")
r("dk=V(.022f,.030f,.120f);md=V(.050f,.105f,.33f);lt=V(.62f,.50f,.40f);","dk=V(.030f,.055f,.26f);md=V(.055f,.145f,.52f);lt=V(.78f,.64f,.48f);")
r("al=ST==1?V(.022f,.028f,.075f)","al=ST==1?V(.030f,.050f,.19f)")
# niente ombra dipinta sotto la figurina: la mette il gioco
r("if(SPR){float k=.62f*(1-s*(.35f+.65f*o));COV=1-T+T*k;return acc;}","if(SPR){COV=1-T;return acc;}")
r("if(cam==2){","if(cam==3){tg=V(.05f,1.12f,0);dist=8;yaw=.50f;pit=.42f;ORT=n>10?atof(v[10]):1.6f;OX=0;}else if(cam==2){")
open('lupo5.c','w').write(s)
