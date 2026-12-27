# PEZZI DEL CAMPO nello stesso stile: erba, sabbia, cassa, cespugli di lana, uovo, nido, fungo, fiori
s=open('lupo5.c').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:90]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
r("int SETON=0;int SPR=0,NOW=0;","int SETON=0;int SPR=0,NOW=0,OBJ=0;")
r("static float setF(v3 p,float*L,int*k){ float g","""static const v3 PO[3][5]={{{-.26f,.34f,.30f},{.25f,.32f,.36f},{.02f,.47f,-.12f},{-.30f,.36f,-.36f},{.31f,.40f,-.40f}},{{.27f,.36f,.26f},{-.22f,.31f,.38f},{-.10f,.48f,-.18f},{.30f,.35f,-.34f},{-.32f,.40f,-.44f}},{{0,.45f,0},{0,.45f,0},{0,.45f,0},{0,.45f,0},{0,.45f,0}}};
static const float PR_[3][5]={{.27f,.25f,.30f,.25f,.26f},{.27f,.24f,.30f,.25f,.26f},{.42f,.42f,.42f,.42f,.42f}};
static float setF(v3 p,float*L,int*k){ if(OBJ>=3){*L=.004f;*k=2;if(OBJ>6||OBJ<4)return 9;*L=.085f;float b=1e9f;for(int i=0;i<5;i++)b=fminf(b,len(sub(p,PO[OBJ-4][i]))-PR_[OBJ-4][i]);return b;} if(OBJ){*k=1;*L=OBJ==1?.115f:.010f;if(NOG){*L=0;return 1e9f;}return p.y-.05f*(noise(V(p.x*1.6f,0,p.z*1.6f))-.5f)-(OBJ==2?.03f*noise(V(p.x*5,0,p.z*5)):0);} float g""")
r("float path=fabsf(q.z-1.02f-.18f*sinf(q.x*1.3f))-.27f+.05f*(noise(mul(q,9))-.5f);v3 g=","float path=OBJ==1?1:OBJ==2?-1:fabsf(q.z-1.02f-.18f*sinf(q.x*1.3f))-.27f+.05f*(noise(mul(q,9))-.5f);v3 g=")
r("float setD(v3 p,int*m,float d){","""float setD(v3 p,int*m,float d){ if(OBJ){ if(OBJ<3)return 9;
 if(OBJ==3){ // cassa: un quadretto preciso
  const float hy=.3945f,hz=.697f;v3 k=sub(p,V(0,hy,0));v3 u=V(fabsf(k.x),fabsf(k.y),fabsf(k.z));float gx=fabsf(fmodf(k.x+5.f+.1125f,.225f)-.1125f),gy=fabsf(fmodf(k.y+5.f+.10f,.20f)-.10f);
  float b=box(k,V(.455f,hy-.045f,hz-.045f),.008f);if(k.y>hy-.06f)b+=.020f*ss(.018f,.004f,gx);else b+=.020f*ss(.016f,.004f,gy);
  float f=box(V(u.x-.435f,u.y,u.z-hz+.065f),V(.052f,hy-.012f,.052f),.012f);f=fminf(f,box(V(u.x,u.y-hy+.065f,u.z-hz+.065f),V(.487f,.052f,.052f),.012f));f=fminf(f,box(V(u.x-.435f,u.y-hy+.065f,u.z),V(.052f,.052f,hz-.012f),.012f));
  M((fminf(b,f)+.007f*(noise(V(k.x*9,k.y*40,k.z*9))-.5f))*.8f,WOOD) M(len(V(u.x-.435f,u.y-.33f,u.z-.690f))-.024f,NAIL) M(len(V(u.x-.435f,u.y-.388f,u.z-.62f))-.024f,NAIL)}
 if(OBJ==7){v3 e=sub(p,V(0,.30f,0));float y=e.y;M(ell(V(e.x*(1+y*.7f),e.y,e.z*(1+y*.7f)),V(0,0,0),V(.23f,.30f,.23f))*.8f,EGG)}
 if(OBJ==8){float an=atan2f(p.z,p.x),rr=sqrtf(p.x*p.x+p.z*p.z);for(int j=0;j<7;j++){float R=.62f+.055f*j*(j<5)+.10f*(j>=5)*(j-4)+.035f*sinf(an*3+j*2),Y=.05f+.045f*j-.09f*(j>=5)*(j-3)+.03f*sinf(an*5+j*1.7f);Y=fmaxf(Y,.04f);M((sqrtf((rr-R)*(rr-R)+(p.y-Y)*(p.y-Y))-.052f-.010f*sinf(an*70+(p.y-Y)*60))*.6f,TWINE)}M(ell(p,V(0,0,0),V(.62f,.06f,.62f))*.6f,TWINE)}
 if(OBJ==9){v3 k=mul(p,1/1.5f);float c=ell(k,V(.01f,.27f,0),V(.20f,.13f,.20f));c=smax(c,.235f-k.y,.03f);M(c*1.35f,MUSH) M(cone(k,V(0,0,0),V(.01f,.27f,0),.062f,.045f)*1.5f,STEM)}
 if(OBJ>=10){float a=atan2f(p.z,p.x),rr=sqrtf(p.x*p.x+p.z*p.z),pe=.20f+.12f*fabsf(cosf(a*2.5f));float f=smax(rr-pe,fabsf(p.y-.05f-rr*.3f)-.03f,.03f);M(f*.6f,PETAL) M(ell(p,V(0,.09f,0),V(.10f,.07f,.10f))*.8f,PETAL)}
 return d; }""")
r("v3 mushCol(v3 p){","v3 mushCol(v3 p){if(OBJ){v3 k=mul(p,1/1.5f);float w=0;for(int j=0;j<9;j++){float A=j*2.4f,R=j?.075f+.012f*j:0;w=fmaxf(w,ss(.040f,.032f,len(V(k.x-cosf(A)*R,0,k.z-sinf(A)*R))));}return mix3(V(.56f,.022f,.018f),V(.85f,.78f,.64f),w);}")
r("v3 petCol(v3 p){","v3 petCol(v3 p){if(OBJ){if(p.x*p.x+p.z*p.z<.0095f)return V(.80f,.42f,.03f);return OBJ==10?V(.80f,.74f,.66f):OBJ==11?V(.75f,.16f,.32f):V(.25f,.22f,.72f);}")
r("NOW=atoi(v[1])==4;","NOW=atoi(v[1])==4;if(atoi(v[1])==5){OBJ=mode;SETON=NOW=1;SPR=OBJ>=3;mode=0;}")
r("if(cam==3){","if(cam==4){tg=V(0,atof(v[9]),0);dist=8;yaw=0;pit=.80f;ORT=atof(v[10]);OX=0;}else if(cam==3){")
r("CA=V(.18f,.21f,.30f);}","CA=V(.18f,.21f,.30f);} if(OBJ)LK=norm(V(-.55f,1.0f,.38f));")
open('campo.c','w').write(s)
