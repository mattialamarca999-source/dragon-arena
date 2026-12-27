s=open('lupo.c').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
# ---------- posa ----------
r("static inline v3 toHead(v3 p){return add(mul(sub(p,NK),1/HS),NK);}",'''static float BOB=0,PITCH=0,JAW=0,TS=0,LEAN=0; static v3 LG[2][5]; static v3 HA[2]={{.30f,.90f,.52f},{.36f,1.02f,-.50f}},EL[2]={{-.12f,1.16f,.58f},{-.06f,1.20f,-.56f}};
static inline v3 rz(v3 p,float a){float c=cosf(a),s=sinf(a);return V(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
static const v3 PV={-.1f,.9f,0};
static inline v3 toBody(v3 p){p.y-=BOB;return add(rz(sub(p,PV),LEAN),PV);} static inline v3 frBody(v3 p){p=add(rz(sub(p,PV),-LEAN),PV);p.y+=BOB;return p;}
static inline v3 toHead(v3 p){p=toBody(p);return add(rz(mul(sub(p,NK),1/HS),-PITCH),NK);} static inline v3 frHead(v3 q){return frBody(add(mul(rz(sub(q,NK),PITCH),HS),NK));}
static const v3 JP={.43f,1.77f,0}; static inline v3 toJaw(v3 q){return add(rz(sub(q,JP),JAW),JP);}''')
r("d=smin(d,cone(q,V(.44f,1.72f,0),V(.715f,1.612f,0),.075f,.042f),.05f);","{v3 j=toJaw(q);d=smin(d,cone(j,V(.44f,1.72f,0),V(.715f,1.612f,0),.075f,.042f),.05f);}")
r("e=smax(e,-ell(q,V(.385f,2.075f,.170f),V(.055f,.115f,.048f)),.02f);","e=smax(e,-ell(q,V(.385f,2.075f,.170f),V(.055f,.115f,.048f)),.02f); if(p.z*1.f>0||1){v3 w=toHead(p);if(w.z>0)e=smax(e,-(len(sub(w,V(.225f,2.115f,.215f)))-.034f),.008f);}")
cut("static const v3 HA[2]=","static float furB(v3 p)",r'''static float torso(v3 p){ float d=ell(p,V(.05f,1.37f,0),V(.31f,.33f,.35f*BW));
 d=smin(d,ell(p,V(-.02f,1.05f,0),V(.235f,.25f,.235f*BW)),.16f); d=smin(d,ell(p,V(-.12f,.86f,0),V(.20f,.18f,.22f*BW)),.12f); d=smin(d,ell(p,V(-.04f,1.62f,0),V(.27f,.20f,.31f*BW)),.14f); return d;}
static float legF(v3 p,int i,float k){v3*L=LG[i];float l=cone(p,L[0],L[1],.165f*BW+k,.11f+k);l=smin(l,cone(p,L[1],L[2],.10f+k,.055f+k),.05f);return l;}
static float bodyF(v3 p0){ v3 p=toBody(p0);float d=torso(p); d=smin(d,cone(p,V(.04f,1.60f,0),V(.29f,1.82f,0),.235f,.185f*sqrtf(HS)),.12f);
 { v3 q=p;q.z=fabsf(q.z);d=smin(d,ell(q,V(.25f,1.43f,.15f),V(.14f,.13f,.15f)),.045f); }
 for(int i=0;i<2;i++){float s=i?-1:1;v3 S=V(.02f,1.52f,s*.38f*BW),E=EL[i],H=HA[i]; if(len(sub(p,E))>.95f)continue; float a=cone(p,S,E,.155f*BW,.088f);a=smin(a,cone(p,E,H,.105f*BW,.062f),.05f);a=smin(a,ell(p,add(H,V(.05f,-.035f,0)),V(.085f,.06f,.08f)),.04f);d=smin(d,a,.07f);}
 for(int i=0;i<2;i++){v3*L=LG[i];float l=legF(p0,i,0);l=smin(l,cone(p0,L[2],L[3],.058f,.055f),.04f);l=smin(l,ell(p0,L[4],V(.14f,.06f,.09f)),.05f);d=smin(d,l,.08f);}
 { float a=TS;v3 A=V(-.26f,.90f,0),B=V(-.52f,.86f+a*.05f,.02f+a*.10f),C=V(-.80f,.74f+a*.10f,.05f+a*.26f),D=V(-1.0f,.52f+a*.16f,.08f+a*.42f);float t=cone(p,A,B,.06f,.105f);t=smin(t,cone(p,B,C,.115f,.12f),.08f);t=smin(t,cone(p,C,D,.12f,.015f),.08f);d=smin(d,t,.06f); }
 return d;}
''')
r("hb=len(sub(p,V(.45f,1.85f,0)))-.62f*HS","hb=len(sub(p,frHead(V(.50f,1.87f,0))))-.60f*HS")
# ---------- vestiti e trofei ----------
r("static float scarfD(v3 p){ v3 k=sub(p,V(.12f,1.655f,0));","static float scarfD(v3 p){ p=toBody(p);v3 k=sub(p,V(.12f,1.655f,0));")
r("static float furT(v3 p){ v3 q=toHead(p);",r'''static float capD(v3 q){ float c=ell(q,V(.235f,2.045f,-.01f),V(.185f,.150f,.165f));if(c>.25f)return c-.05f;float an=atan2f(q.z+.01f,q.y-2.0f);c+=.010f*sinf(an*9)*ss(.12f,.36f,q.x+.0f);c=smin(c,ell(q,V(.10f,1.985f,-.02f),V(.10f,.10f,.11f)),.09f);return c;}
static float laceD(v3 q){ v3 k=sub(q,V(.345f,2.035f,-.005f));if(len(k)>.35f)return len(k)-.27f;v3 r=rz(k,-.42f);float an=atan2f(r.z,r.y),rr=sqrtf(r.y*r.y*1.15f+r.z*r.z);float wv=.020f*sinf(an*17);float d=fmaxf(fabsf(r.x-wv-(rr-.13f)*.35f)-.007f,fabsf(rr-.152f)-.040f-.006f*fabsf(sinf(an*26)));return d*.55f;}
static float bowD(v3 q){ v3 k=sub(q,V(.40f,2.16f,.055f));if(len(k)>.2f)return len(k)-.13f;v3 r=k;float d=1e9f;for(int s=-1;s<2;s+=2){v3 u=rz(V(r.x,r.y-s*0,r.z),0);d=fminf(d,ell(V(u.x+.35f*fabsf(u.z),u.y-.25f*fabsf(u.z),u.z),V(0,0,s*.058f),V(.022f,.040f,.056f)));}d=smin(d,len(k)-.020f,.01f);return d*.8f;}
static float vestD(v3 p0){ v3 p=toBody(p0);if(p.y<.85f||p.y>1.75f)return fmaxf(.85f-p.y,p.y-1.75f)+.02f;float t=torso(p),d=fabsf(t-.062f-.012f*fbm(V(p.x*6,p.y*4,p.z*6)))-.013f;float op=.105f+.10f*ss(1.10f,1.45f,p.y)+.05f*ss(1.12f,1.0f,p.y);d=smax(d,-fmaxf(fabsf(p.z)-op,-p.x),.012f);d=smax(d,1.005f+.04f*ss(.0f,.3f,p.x)-p.y,.01f);d=smax(d,p.y-1.56f,.01f);for(int i=0;i<2;i++){float s=i?-1:1;d=smax(d,-(cone(p,V(.03f,1.50f,s*.33f*BW),V(-.02f,1.40f,s*.62f),.205f,.205f)),.012f);}return d*.75f;}
static float pantsD(v3 p0){ v3 p=toBody(p0);if(p.y>1.2f||p0.y<.25f)return fmaxf(p.y-1.2f,.25f-p0.y)+.03f;float l=ell(p,V(-.12f,.86f,0),V(.205f,.19f,.225f*BW));l=smin(l,smin(legF(p0,0,.012f),legF(p0,1,.012f),.045f),.07f);l=smin(l,ell(p,V(-.05f,1.0f,0),V(.225f,.18f,.225f*BW)),.1f);float fold=(fbm(V(p0.x*7,p0.y*4,p0.z*7))-.5f)*.04f;l-=.045f+fold;
 for(int i=0;i<2;i++){v3 A=LG[i][1],B=LG[i][2],u=norm(sub(B,A));float along=dot(sub(p0,A),u);float side=dot(sub(p0,A),V(0,0,i?-1:1));if(p0.z*(i?-1:1)>.02f||0)l=smax(l,along-.055f-.05f*noise(V(p0.x*17,i,p0.z*17))-.04f*noise(V(p0.x*42,1,p0.z*42)),.010f);(void)side;}
 l=smax(l,p.y-1.0f-.05f*p.x,.012f);return l*.68f;}
static float bandD(v3 p0){v3 p=toBody(p0);v3 E=EL[0],H=HA[0],u=sub(H,E);float L=len(u);u=mul(u,1/L);float a=dot(sub(p,E),u);v3 c=add(E,mul(u,a));float rr=len(sub(p,c));float d=fmaxf(rr-(mixf(.105f,.070f,a/L)+.026f+.006f*sinf(a*150+atan2f(p.y-c.y,p.z-c.z)*1.f)),fmaxf(L*.50f-a,a-L*.90f));return d*.8f;}
static v3 PA[3];static float PR[3];static int NP=0;
static float patchD(v3 p){float d=1e9f;for(int i=0;i<NP;i++){float b=len(sub(p,PA[i]))-PR[i];if(b<d)d=b>.12f?b:fminf(d,b);}return d;}
typedef struct{v3 a,b;float r;int m;}cap_t;static cap_t SC[120];static int NS=0;static v3 GC[12];static float GR[12];static int GA[12],GB[12],NG=0;
static float furB(v3 p);
static float furT(v3 p){ v3 q=toHead(p);''')
r("t*=mixf(.25f,1,ss(.0f,.075f,scarfD(p)));","t*=mixf(.25f,1,ss(.0f,.075f,scarfD(p))); {v3 k=q;if(k.y>1.85f&&k.x<.6f)t*=mixf(.12f,1,ss(.0f,.05f,fminf(capD(k)+.012f,laceD(k))));} t*=mixf(.12f,1,ss(.0f,.035f,vestD(p)/.75f+.005f)); t*=mixf(.15f,1,ss(-.005f,.03f,patchD(p))); t*=mixf(.2f,1,ss(.0f,.04f,bandD(p)));")
# furT usa coordinate del corpo
r("ss(.34f,.05f,len(sub(p,V(.05f,1.70f,0)))-.1f));","ss(.34f,.05f,len(sub(toBody(p),V(.05f,1.70f,0)))-.1f));")
r("ss(.17f,.08f,len(sub(p,add(HA[i],V(.06f,-.04f,0))))));","ss(.17f,.08f,len(sub(toBody(p),add(HA[i],V(.06f,-.04f,0))))));")
r("BUCK,FING,FLOOR}","BUCK,FING,CAP,LACE,BOW,VEST,TRIM,PATCH,BAND,THREAD,BTN,GOLD,WHISK,BASK,CLOTH,WOOD,NAIL,MUSH,STEM,EGG,TWINE,PETAL,FLOOR}")
r("float d=p.y;*m=FLOOR; v3 q0=toHead(p);","float d=p.y+.06f;*m=FLOOR; v3 q0=toHead(p),pw=p;")
# bocca che si apre, denti storti e un dente d'oro
r("M(K*ell(q,V(.575f,1.735f,0),V(.17f,.052f,.052f)),MOUTH)","v3 jq=toJaw(q);M(K*ell(add(mul(q,.5f),mul(jq,.5f)),V(.575f,1.735f,0),V(.17f,.052f+.05f*JAW,.052f)),MOUTH)")
r("smin(ell(q,V(.62f,1.697f,0),V(.12f,.022f,.036f)),ell(q,V(.735f,1.655f,0),V(.05f,.016f,.03f)),.04f)","smin(ell(jq,V(.62f,1.697f,0),V(.12f,.022f,.036f)),ell(jq,V(.735f,1.655f,0),V(.05f,.016f,.03f)),.04f)")
r("M(K*cone(q,V(x,y+.022f,z),V(x+.006f,y-l,z*1.02f),i==4?.0155f:.012f,.0016f),TOOTH)","float cr=(hsh(i,q0.z>0,3)-.5f);M(K*cone(q,V(x,y+.022f,z),V(x+.006f+cr*.022f,y-l*(1+cr*.4f),z*1.02f+cr*.008f),i==4?.0165f:.0135f,.0022f),(i==3&&q0.z>0)?GOLD:TOOTH)")
r("M(K*cone(q,V(X,Y-.006f,Z),V(X+.008f,Y+L,Z),i==4?.0135f:.0105f,.0016f),TOOTH)","M(K*cone(jq,V(X,Y-.006f,Z),V(X+.008f+cr*.02f,Y+L,Z),i==4?.0145f:.0115f,.0022f),TOOTH)")
r(" for(int i=0;i<2;i++){v3 H=add(HA[i],V(.10f,-.045f,0));if(len(sub(p,H))<.4f)",r''' if(len(sub(q0,V(.3f,2.05f,0)))<.55f){float K=HS;M(K*capD(q0),CAP) M(K*laceD(q0),LACE) M(K*bowD(q0),BOW) v3 e=sub(q0,V(.245f,2.135f,.225f));float rr=sqrtf(e.x*e.x+e.y*e.y)-.030f;M(K*(sqrtf(rr*rr+e.z*e.z)-.0065f),GOLD)}
 {float v=vestD(p);M(v,VEST)} {float b=bandD(p);M(b,BAND)}
 for(int g=0;g<NG;g++)if(len(sub(p,GC[g]))<GR[g]+.12f){for(int i=GA[g];i<GB[g];i++)M(cone(p,SC[i].a,SC[i].b,SC[i].r,SC[i].r*.9f),SC[i].m)}else{float b=len(sub(p,GC[g]))-GR[g];if(b<d)d=b;}
 if(NP){for(int i=0;i<NP;i++)if(len(sub(p,PA[i]))<PR[i]+.1f){float b=i==0?furB(p)-.016f:pantsD(p)/.68f-.010f;v3 k=sub(p,PA[i]);float rr=fmaxf(fabsf(k.x*.7f+k.z*.7f),fmaxf(fabsf(k.y),fabsf(k.x*.7f-k.z*.7f)))-PR[i]*.80f;if(i==0)rr=len(k)-PR[0];M(smax(b,rr,.012f)*.7f,PATCH)}}
 { v3 k=sub(toBody(p),V(.175f,.775f,.30f));if(len(k)<.32f){float w=.007f*sinf(k.y*150)*sinf(atan2f(k.z,k.x)*13);float b=ell(k,V(0,-.02f,0),V(.115f,.105f,.10f))-w;b=smax(b,k.y-.03f,.01f);b=smax(b,-(ell(k,V(0,.01f,0),V(.095f,.085f,.082f))),.008f);float rm=sqrtf(k.x*k.x*.78f+k.z*k.z)-.096f;b=fminf(b,sqrtf(rm*rm+(k.y-.03f)*(k.y-.03f))-.015f-.003f*sinf(atan2f(k.z,k.x)*34));float hn=sqrtf(k.x*k.x+(k.y-.03f)*(k.y-.03f))-.105f;b=fminf(b,fmaxf(sqrtf(hn*hn+k.z*k.z)-.011f-.0025f*sinf(atan2f(k.y,k.x)*40),-k.y));M(b*.75f,BASK) float cf=ell(k,V(-.01f,.035f,0),V(.085f,.045f+.018f*sinf(k.x*42)*sinf(k.z*38),.078f));M(cf*.7f,CLOTH)}else{float b=len(k)-.24f;if(b<d)d=b;} }
 { extern int SETON;extern float setD(v3,int*,float);if(SETON)d=setD(pw,m,d); }
 p=toBody(p);
 for(int i=0;i<2;i++){v3 H=add(HA[i],V(.10f,-.045f,0));if(len(sub(p,H))<.4f)''')
cut(" { v3 q=p;q.z=fabsf(q.z);if(q.y<.3f)for(int k=0;k<3;k++)"," // calzoni",r''' for(int i=0;i<2;i++){v3 c=sub(LG[i][4],V(.05f,.055f,0));if(len(sub(pw,LG[i][4]))<.45f)for(int k=0;k<3;k++){float o=(k-1)*.058f;M(cone(sub(pw,c),V(.165f-fabsf(o)*.4f,.055f,o),V(.265f-fabsf(o)*.4f,.012f,o*1.25f),.021f,.003f),CLAW)}}
''')
cut(" if(p.y>.3f&&p.y<1.15f){","  float r=sqrtf((p.x+.07f)",r''' {float l=pantsD(pw);M(l,PANTS)} if(p.y>.85f&&p.y<1.15f){
''')
r("r-(.262f+.012f*BW)","r-(.292f+.012f*BW)"); r("v3 k=sub(p,V(.205f,.99f,0))","v3 k=sub(p,V(.238f,.99f,0))")
r("float k0=scarfD(p);","float k0=scarfD(pw);")
# niente testa di riferimento sbagliata per la visiera del naso ecc. (q0 resta)
# ---------- maglia della sciarpa: punti di lana ----------
r("float sc=sqrtf(rr*rr+r.y*r.y*.42f)-.060f-w;","float ph=atan2f(r.y*.65f,rr),U=an*R*(1/.034f),Vv=ph*3.2f;float vv=Vv-floorf(Vv)-.5f,uu=U+fabsf(vv)*.9f;uu=uu-floorf(uu)-.5f;float kn=.011f*(sqrtf(cl(1-uu*uu*3.4f,0,1))*(.55f+.45f*sqrtf(cl(1-vv*vv*2.f,0,1)))-.6f);float sc=sqrtf(rr*rr+r.y*r.y*.42f)-.062f-w-kn;")
r("fmaxf(p.y-y0,(1.16f+.07f*noise(V(p.z*50,1,2))+.05f*noise(V(p.z*18,4,2)))-p.y));","fmaxf(p.y-y0,1.20f-p.y));{float zz=(p.z-zx)/.017f,vv=zz-floorf(zz)-.5f,uu=p.y/.026f+fabsf(vv)*.9f;uu=uu-floorf(uu)-.5f;t-=.006f*(sqrtf(cl(1-uu*uu*3.4f,0,1))-.5f);float fz=(p.z-zx)/.026f;int id=floorf(fz);if(fabsf(p.z-zx)<hw+.02f){float o=(id+.5f)*.026f+zx;float cz=o+.008f*sinf(id*3.1f+p.y*30);float fr=fmaxf(sqrtf((p.z-cz)*(p.z-cz)+(p.x-xx-.012f)*(p.x-xx-.012f))-.0085f,fmaxf(p.y-1.21f,1.11f+.03f*hsh(id,4,4)-p.y));t=fminf(t,fr);}}")
# ---------- materiali ----------
r("   if(m==SCARF){","""   v3 bq=toBody(p);float fuzz=0;
   if(m==CAP){float f=0;v3 g=mul(q,17);v3 c0=V(floorf(g.x+.5f),floorf(g.y+.5f),floorf(g.z+.5f));float dd=len(sub(g,c0));al=mix3(V(.62f,.55f,.44f),V(.74f,.68f,.58f),fbm(mul(p,8)));f=ss(.30f,.24f,dd);al=mix3(al,V(.10f,.22f,.52f),f);al=mix3(al,V(.80f,.50f,.08f),ss(.13f,.09f,dd));al=mul(al,.86f+.2f*noise(V(q.x*260,q.y*60,q.z*260)));ro_=.8f;sp=.02f;fuzz=.6f;}
   if(m==LACE){float h=noise(mul(q,120));al=mix3(V(.80f,.74f,.64f),V(.40f,.33f,.27f),ss(.62f,.75f,h));ro_=.8f;sp=.02f;fuzz=.5f;}
   if(m==BOW){al=mul(V(.62f,.12f,.24f),.8f+.35f*noise(V(q.x*40,q.y*300,q.z*40)));ro_=.35f;sp=.07f;}
   if(m==VEST){float cr=.5f+.5f*sinf(bq.z*170+bq.x*170*(fabsf(n.z)>.6f));al=mix3(V(.20f,.085f,.012f),V(.52f,.25f,.035f),cr*.8f+.2f*fbm(mul(p,20)));float e=vestD(p);(void)e;float op=.105f+.10f*ss(1.10f,1.45f,bq.y)+.05f*ss(1.12f,1.0f,bq.y);float ed=fabsf(fabsf(bq.z)-op);if(bq.x>0&&ed<.03f)al=mix3(V(.12f,.035f,.02f),al,ss(.022f,.028f,ed));if(bq.y<1.045f+.04f*ss(0,.3f,bq.x))al=V(.12f,.035f,.02f);ro_=.85f;sp=.015f;fuzz=.9f;n=norm(add(n,mul(V(0,0,cosf(bq.z*170)),.35f)));}
   if(m==PATCH){v3 k=p;float g=(k.y+k.x*.3f)*62,h2=(k.z*.8f-k.x)*62;float a1=ss(.2f,.35f,fabsf(sinf(g))),b1=ss(.2f,.35f,fabsf(sinf(h2)));int near=len(sub(p,PA[0]))<PR[0]+.06f;v3 A=near?V(.60f,.10f,.06f):V(.08f,.20f,.42f),B=near?V(.75f,.62f,.42f):V(.62f,.55f,.40f);al=mix3(B,A,a1*b1*.85f+.12f);al=mul(al,.8f+.35f*noise(mul(p,230)));ro_=.85f;sp=.015f;fuzz=.7f;}
   if(m==BAND){al=mul(mix3(V(.48f,.38f,.26f),V(.68f,.58f,.44f),fbm(mul(p,14))),.82f+.3f*noise(mul(p,260)));ro_=.9f;sp=.01f;fuzz=.5f;}
   if(m==THREAD){al=V(.70f,.60f,.42f);ro_=.7f;sp=.03f;} if(m==BTN){al=V(.05f,.17f,.20f);ro_=.22f;sp=.12f;} if(m==GOLD){al=V(.80f,.46f,.09f);ro_=.24f;sp=.75f;} if(m==WHISK){al=V(.02f,.02f,.03f);ro_=.4f;}
   if(m==BASK){float w=.5f+.5f*sinf(bq.y*150)*sinf(atan2f(bq.z-.30f,bq.x-.175f)*13);al=mix3(V(.10f,.045f,.015f),V(.50f,.29f,.10f),w*.8f+.25f*noise(mul(p,40)));ro_=.5f;sp=.05f;}
   if(m==CLOTH){float a1=sinf(bq.x*120)>0,b1=sinf(bq.z*120)>0;al=mix3(V(.75f,.70f,.62f),V(.58f,.04f,.05f),(a1+b1)*.5f);ro_=.85f;sp=.01f;fuzz=.5f;}
   if(m==WOOD){float gr=fbm(V(p.x*3+p.z*3,p.y*26,p.z*3-p.x*3)),kn=noise(V(p.x*8,p.y*90,p.z*8));al=mix3(V(.17f,.075f,.026f),V(.52f,.29f,.115f),gr*.75f+.35f*kn-.05f);ro_=.6f;sp=.035f;}
   if(m==NAIL){al=V(.30f,.32f,.36f);ro_=.3f;sp=.5f;} if(m==TWINE){al=mul(V(.42f,.28f,.12f),.6f+.7f*noise(V(p.x*60,p.y*200,p.z*60)));ro_=.8f;fuzz=.5f;}
   if(m==MUSH){extern v3 mushCol(v3);al=mushCol(p);ro_=.32f;sp=.09f;n=norm(add(n,mul(V(noise(mul(p,30))-.5f,noise(mul(p,31))-.5f,noise(mul(p,32))-.5f),.22f)));} if(m==STEM){al=mix3(V(.55f,.45f,.32f),V(.74f,.66f,.52f),noise(mul(p,24)));ro_=.6f;}
   if(m==EGG){float sp1=noise(mul(p,26)),sp2=noise(mul(p,60));al=mix3(V(.22f,.05f,.48f),V(.42f,.13f,.72f),ss(.0f,.5f,p.y));al=mix3(al,V(.92f,.70f,.25f),ss(.66f,.70f,sp1));al=mix3(al,V(.08f,.02f,.20f),ss(.78f,.82f,sp2));ro_=.18f;sp=.12f;}
   if(m==PETAL){extern v3 petCol(v3);al=petCol(p);ro_=.85f;sp=.01f;fuzz=.8f;}
   if(m==PANTS)fuzz=.25f; if(m==SCARF)fuzz=1.0f;
   if(m==SCARF){""")
r("if(ST==1)al=V(.45f,.012f,.018f);ro_=.85f;sp=.015f;n=norm(add(n,mul(V(wv-.5f,0,wv-.5f),.25f)));}","al=mul(V(.50f,.012f,.018f),.72f+.5f*noise(V(p.x*220,p.y*70,p.z*220)));ro_=.9f;sp=.012f;}")
r("c=lit(al,n,view,s,o,ro_,sp);if(m==TOOTH","c=lit(al,n,view,s,o,ro_,sp);if(fuzz>0){float fz=powf(1-cl(dot(n,view),0,1),2.6f)*fuzz;c=add(c,mulv(add(mul(al,.8f),V(.03f,.03f,.03f)),mul(add(mul(CK,.35f*s+.1f),add(mul(CR,.35f),CF)),fz*o)));}if(m==TOOTH")
# stile unico: feltro, un solo look
r("static v3 trace(v3 ro,v3 rd,v3 bg){","int SETON=0;\nstatic float setF(v3 p,float*L,int*k);static v3 setCol(v3 q,v3 n,int k,float hgt);\nstatic float SKf;static int SKk;static float setFw(v3 p){float L;int k;return setF(p,&L,&k);}\nstatic v3 trace(v3 ro,v3 rd,v3 bg){")
r("v3 p=add(ro,mul(rd,t));float h=hard(p,&m),fb=furB(p),L=furT(p),d=fminf(h,fb-L);","v3 p=add(ro,mul(rd,t));float h=hard(p,&m),fb=furB(p),L=fb<.25f?furT(p):.06f,d=fminf(h,fb-L);int who=0,kk=0;if(SETON){float L2,f2=setF(p,&L2,&kk);if(f2-L2<fb-L){who=1;fb=f2;L=L2;d=fminf(h,fb-L);}}")
r("v3 n=grd(furB,p,.004f);if(sh<0){","v3 n=grd(who?setFw:furB,p,.004f);if(who&&sh>=0&&fb>L*.8f)sh=-1;if(sh<0){")
r("v3 al=furCol(p,n);if(0)" if "v3 al=furCol(p,n);if(0)" in s else "if(fb<.0015f){ v3 al=furCol(p,n);","if(fb<.0015f){ v3 al=who?setCol(p,n,kk,0):furCol(p,n);")
r("v3 cb=combD(p);cb=sub(cb,mul(n,dot(cb,n)));v3 q=","v3 cb=who?norm(V(noise(mul(p,9))-.5f,kk==1?.9f:-.5f,noise(mul(p,9.7f))-.5f)):combD(p);cb=sub(cb,mul(n,dot(cb,n)));v3 q=")
r("v3 al=furCol(q,n);al=mul(al,.55f","v3 al=who?setCol(q,n,kk,hgt):furCol(q,n);al=mul(al,.55f")
r("float FQ=ST==1?.62f:1.f;","float FQ=who?(kk==1?.50f:.42f):.66f;")
r("static float all(v3 p){int m;return fminf(hard(p,&m),furB(p)-furT(p)*.45f);}","extern int SETON;static float setF(v3 p,float*L,int*k);static float all(v3 p){int m;float fb=furB(p),a=fminf(hard(p,&m),fb-(fb<.2f?furT(p):.05f)*.45f);if(SETON){float L;int k;float f=setF(p,&L,&k);a=fminf(a,f-L*.35f);}return a;}")
# pelo: strisce piu' scure sulla schiena, sopracciglia, punta della coda chiara
r("static v3 furCol(v3 p,v3 n){ v3 q=toHead(p);","static v3 furCol(v3 p,v3 n){ v3 q=toHead(p);p=toBody(p);")
r(" return c;}\nstatic v3 combD(v3 p){"," {float st=ss(.18f,.62f,sinf(p.y*21+p.x*13+3*fbm(mul(p,4))))*ss(.1f,.5f,-n.x*.8f+fabsf(n.z)*.55f+n.y*.2f)*ss(1.75f,1.6f,p.y);c=mix3(c,mul(dk,.55f),st*.72f);} if(p.x<-.72f)c=mix3(c,lt,ss(-.78f,-.90f,p.x+.05f*(noise(mul(p,20))-.5f)));{float eb=ss(.040f,.022f,cone(V(q.x,q.y,fabsf(q.z)),V(.585f,1.965f,.03f),V(.455f,2.02f,.155f),.012f,.012f));if(q.x>.4f)c=mix3(c,V(.010f,.012f,.035f),eb);} return c;}\nstatic v3 combD(v3 p){")
# ---------- il set ----------
r("static int W,H; static float*IMG;",r'''static const v3 BU[7]={{-1.55f,.30f,-1.15f},{-1.15f,.24f,-1.45f},{-1.95f,.26f,-1.30f},{-1.50f,.58f,-1.35f},{1.55f,.27f,-1.75f},{1.95f,.22f,-1.50f},{1.70f,.52f,-1.85f}};static const float BR[7]={.36f,.30f,.30f,.27f,.33f,.27f,.25f};
static float setF(v3 p,float*L,int*k){ float g=p.y+.012f-.035f*(noise(V(p.x*1.6f,0,p.z*1.6f))-.5f);float path=fabsf(p.z-1.02f-.18f*sinf(p.x*1.3f))-.27f;*L=.075f*ss(-.05f,.10f,path)+.004f;*k=1;float d=g; if(p.z<-.4f){float b=1e9f;for(int i=0;i<7;i++)b=fminf(b,len(sub(p,BU[i]))-BR[i]);if(b-.10f<d-*L){d=b;*L=.10f;*k=2;}}return d;}
static v3 setCol(v3 q,v3 n,int k,float h){ if(k==2){v3 c=mix3(V(.012f,.075f,.022f),V(.065f,.24f,.045f),fbm(mul(q,6)));return mix3(c,V(.30f,.42f,.07f),ss(.55f,1.0f,h)*.35f);} float path=fabsf(q.z-1.02f-.18f*sinf(q.x*1.3f))-.27f+.05f*(noise(mul(q,9))-.5f);v3 g=mix3(V(.050f,.155f,.022f),V(.155f,.32f,.045f),fbm(V(q.x*2.2f,0,q.z*2.2f)));g=mix3(g,V(.36f,.40f,.09f),ss(.6f,.75f,noise(mul(q,34)))*.5f);v3 s=mix3(V(.42f,.24f,.11f),V(.66f,.44f,.24f),noise(mul(q,42))*.6f+.4f*noise(mul(q,110)));return mix3(s,g,ss(-.02f,.05f,path));}
static float box(v3 p,v3 b,float r){v3 q=V(fabsf(p.x)-b.x,fabsf(p.y)-b.y,fabsf(p.z)-b.z);return len(V(fmaxf(q.x,0),fmaxf(q.y,0),fmaxf(q.z,0)))+fminf(fmaxf(q.x,fmaxf(q.y,q.z)),0)-r;}
static const v3 MU[3]={{1.02f,0,-.62f},{1.24f,0,-.46f},{-1.02f,0,.42f}};static const float MS[3]={1.0f,.62f,.72f};
v3 mushCol(v3 p){float w=0;for(int i=0;i<3;i++){v3 k=mul(sub(p,MU[i]),1/MS[i]);if(len(V(k.x,k.y-.3f,k.z))<.33f){float a=atan2f(k.z,k.x),r=sqrtf(k.x*k.x+k.z*k.z);for(int j=0;j<9;j++){float A=j*2.4f,R=j?.075f+.012f*j:0;v3 c=V(cosf(A)*R,0,sinf(A)*R);float d=len(V(k.x-c.x,0,k.z-c.z));w=fmaxf(w,ss(.036f,.030f,d));}(void)a;(void)r;}}return mix3(V(.56f,.022f,.018f),V(.85f,.78f,.64f),w);}
static int FLI;v3 petCol(v3 p){float X=floorf(p.x/.46f),Z=floorf(p.z/.46f);float h=hsh(X,3,Z);float cx=(X+.5f+(hsh(X,1,Z)-.5f)*.5f)*.46f,cz=(Z+.5f+(hsh(X,2,Z)-.5f)*.5f)*.46f;float r=sqrtf((p.x-cx)*(p.x-cx)+(p.z-cz)*(p.z-cz));if(r<.020f)return V(.80f,.42f,.03f);return h<.33f?V(.80f,.74f,.66f):h<.66f?V(.75f,.16f,.32f):V(.25f,.22f,.72f);}
float setD(v3 p,int*m,float d){
 // cassa di legno coi chiodi
 {v3 k=sub(p,V(-1.12f,.27f,-.28f));if(len(k)<.75f){float a=.42f,c=cosf(a),s=sinf(a);k=V(c*k.x+s*k.z,k.y,-s*k.x+c*k.z);float gy=fabsf(fmodf(k.y+5.27f,.135f)-.0675f);float b=box(k,V(.25f,.255f,.25f),.012f);b=smax(b,-(fmaxf(.0635f-gy>0?-1:.0f,-1)*0+ (.012f-(.0675f-gy))*-1.f>0?-1:-(gy-.0615f)),.006f)+0; float fr=1e9f;v3 u=V(fabsf(k.x),fabsf(k.y),fabsf(k.z));fr=fminf(fr,box(V(u.x-.235f,u.y,u.z-.235f),V(.045f,.272f,.045f),.008f));fr=fminf(fr,box(V(u.x,u.y-.245f,u.z-.255f),V(.27f,.038f,.026f),.008f));fr=fminf(fr,box(V(u.x-.255f,u.y-.245f,u.z),V(.026f,.038f,.27f),.008f));b=fminf(b,fr)+.006f*(noise(V(k.x*9,k.y*50,k.z*9))-.5f);M(b*.8f,WOOD) M(len(V(u.x-.235f,u.y-.245f,u.z-.292f))-.013f,NAIL) M(len(V(u.x-.292f,u.y-.245f,u.z-.235f))-.013f,NAIL)}else{float b=len(k)-.60f;if(b<d)d=b;}}
 for(int i=0;i<3;i++){v3 k=mul(sub(p,MU[i]),1/MS[i]);if(len(sub(k,V(0,.2f,0)))<.5f){float c=ell(k,V(.01f,.27f,0),V(.20f,.13f,.20f));c=smax(c,.235f-k.y,.03f);M(c*MS[i]*.9f,MUSH) M(cone(k,V(0,0,0),V(.01f,.27f,0),.062f,.045f)*MS[i],STEM)}else{float b=(len(sub(k,V(0,.2f,0)))-.36f)*MS[i];if(b<d)d=b;}}
 // uovo di drago nel nido di spago
 {v3 k=sub(p,V(.78f,.0f,.50f));if(len(sub(k,V(0,.2f,0)))<.55f){v3 e=rz(sub(k,V(0,.225f,0)),.16f);float y=e.y;float g=ell(V(e.x*(1+y*.9f),e.y,e.z*(1+y*.9f)),V(0,0,0),V(.135f,.185f,.135f));M(g*.8f,EGG) float an=atan2f(k.z,k.x),rr=sqrtf(k.x*k.x+k.z*k.z);for(int j=0;j<4;j++){float R=.150f+.022f*(j&1)+.012f*sinf(an*3+j*2),Y=.045f+.026f*j+.014f*sinf(an*5+j*1.7f);M((sqrtf((rr-R)*(rr-R)+(k.y-Y)*(k.y-Y))-.019f-.004f*sinf(an*46+(k.y-Y)*160))*.7f,TWINE)}}else{float b=len(sub(k,V(0,.2f,0)))-.42f;if(b<d)d=b;}}
 // fiori di feltro
 if(p.y<.22f){float X=floorf(p.x/.46f),Z=floorf(p.z/.46f);float cx=(X+.5f+(hsh(X,1,Z)-.5f)*.5f)*.46f,cz=(Z+.5f+(hsh(X,2,Z)-.5f)*.5f)*.46f,path=fabsf(cz-1.02f-.18f*sinf(cx*1.3f))-.27f;int ok=hsh(X,7,Z)>.42f&&path>.08f&&!(fabsf(cx)<.75f&&fabsf(cz)<.45f)&&cz>-1.0f&&len(V(cx-.78f,0,cz-.5f))>.27f&&len(V(cx+1.12f,0,cz+.28f))>.45f;v3 k=V(p.x-cx,p.y-.095f-.03f*hsh(X,9,Z),p.z-cz);if(ok){float a=atan2f(k.z,k.x),r=sqrtf(k.x*k.x+k.z*k.z),pe=.034f+.022f*fabsf(cosf(a*2.5f+hsh(X,5,Z)*6));float f=smax(r-pe,fabsf(k.y-r*.35f)-.007f,.006f);f=fminf(f,ell(k,V(0,.010f,0),V(.019f,.013f,.019f)));M(f*.6f,PETAL)}float bx=fminf(.23f-fabsf(p.x-(X+.5f)*.46f),.23f-fabsf(p.z-(Z+.5f)*.46f))+.05f;if(bx<d)d=fmaxf(bx,.012f);}
 return d;}
static v3 proj(v3 o,v3 dir,float off,int pants){dir=norm(dir);float t=0;for(int i=0;i<400;i++){v3 p=add(o,mul(dir,t));float f=pants?pantsD(p)/.68f:furB(p);if(f>off)break;t+=.0015f+fmaxf(off-f,0)*.4f;}return add(o,mul(dir,t));}
static int gs;static void gbeg(){gs=NS;}static void gend(){v3 c=V(0,0,0);for(int i=gs;i<NS;i++)c=add(c,mul(add(SC[i].a,SC[i].b),.5f/(NS-gs)));float r=0;for(int i=gs;i<NS;i++)r=fmaxf(r,fmaxf(len(sub(SC[i].a,c)),len(sub(SC[i].b,c)))+SC[i].r);GC[NG]=c;GR[NG]=r;GA[NG]=gs;GB[NG]=NS;NG++;}
static void seg(v3 a,v3 b,float r,int m){SC[NS++]=(cap_t){a,b,r,m};}
static void dettagli(){ NS=NG=NP=0;
 // cicatrice ricucita sulla guancia
 gbeg();for(int i=0;i<6;i++){float f=i/5.f;v3 q=V(mixf(.515f,.375f,f),mixf(1.85f,1.695f,f),0);v3 a=frHead(add(q,V(.020f,-.018f,0))),b=frHead(add(q,V(-.020f,.018f,0)));v3 dz=V(.12f,.02f,1);seg(proj(a,dz,.036f,0),proj(b,dz,.036f,0),.0062f,THREAD);}gend();
 // baffi
 gbeg();for(int s=-1;s<2;s+=2)for(int i=0;i<4;i++){v3 a=frHead(V(.70f-.03f*(i&1),1.80f-.014f*i,s*.05f)),b=frHead(V(.62f-.04f*i,1.86f-.055f*i,s*(.24f+.015f*i)));v3 c=add(mul(add(a,b),.5f),V(.035f,.015f,0));seg(a,c,.0036f,WHISK);seg(c,b,.0026f,WHISK);}gend();
 // toppe
 v3 mid=frBody(mul(add(V(.02f,1.52f,.40f),EL[0]),.5f));v3 dd=norm(V(.35f,.25f,1));PA[0]=proj(mid,dd,.012f,0);PR[0]=.098f;NP=1;
 v3 kn=add(mul(LG[0][0],.45f),mul(LG[0][1],.55f));v3 d2=norm(V(.55f,.05f,.85f));PA[1]=proj(kn,d2,.004f,1);PR[1]=.100f;NP=2;
 for(int w=0;w<2;w++){v3 dr=w?d2:dd,u=norm(cross(V(0,1,0),dr)),v=cross(dr,u);gbeg();int n=w?12:11;for(int i=0;i<n;i++){float A=i*6.2832f/n,R=PR[w]*(w?.86f:1.0f);v3 o=w?kn:mid;v3 e=add(mul(u,cosf(A)),mul(v,sinf(A)));v3 a=add(sub(PA[w],mul(dr,.10f)),mul(e,R*.80f)),b=add(sub(PA[w],mul(dr,.10f)),mul(e,R*1.24f));(void)o;seg(proj(a,dr,w?.013f:.022f,w),proj(b,dr,w?.004f:.020f,w),.0062f,THREAD);}gend();}
 // bottoni spaiati sul panciotto
 gbeg();for(int i=0;i<4;i++){float y=1.09f+.095f*i,op=.105f+.10f*ss(1.10f,1.45f,y)+.05f*ss(1.12f,1.0f,y);for(int s=-1;s<2;s+=2){v3 o=V(.02f,y,s*(op+.038f));v3 dr=norm(V(1,0,s*.30f));float t=.05f;for(int k=0;k<500&&torso(add(o,mul(dr,t)))<.082f;k++)t+=.0012f;v3 c=add(o,mul(dr,t));seg(frBody(c),frBody(add(c,mul(dr,.010f))),i==2?.024f:.020f,(i+(s>0))%3==0?GOLD:BTN);}}gend(); }
static void posa(float ph,int run){ float s=sinf(ph),c=cosf(ph); if(!run){BOB=.008f*sinf(ph);PITCH=.02f*sinf(ph-.6f);JAW=.05f+.05f*sinf(ph-.4f);TS=.55f*sinf(ph);LEAN=.008f*sinf(ph-.3f);HA[0]=V(.30f,.90f+.015f*s,.52f);HA[1]=V(.36f,1.02f+.015f*s,-.50f);EL[0]=V(-.12f,1.16f+.008f*s,.58f);EL[1]=V(-.06f,1.20f+.008f*s,-.56f);for(int i=0;i<2;i++){float z=i?-1:1;v3 L[5]={V(-.10f,.84f+BOB,z*.16f),V(.10f,.53f,z*.225f),V(-.14f,.28f,z*.225f),V(-.03f,.075f,z*.235f),V(.05f,.055f,z*.24f)};memcpy(LG[i],L,sizeof L);}return;}
 BOB=-.03f+.055f*fabsf(sinf(ph));PITCH=.10f+.05f*sinf(2*ph-.8f);JAW=.18f+.08f*sinf(2*ph);TS=.8f*sinf(ph-.7f);LEAN=.20f+.03f*sinf(2*ph);
 for(int i=0;i<2;i++){float z=i?-1:1,a=ph+(i?3.14159f:0),S=sinf(a),C=cosf(a);float fx=.02f+.36f*C,fy=.20f*fmaxf(0,-S);v3 hip=frBody(V(-.10f,.84f,z*.16f)),ft=V(fx,.055f+fy,z*.20f),an=add(ft,V(-.19f,.225f+.05f*fmaxf(0,-S),0));v3 kn=add(mul(add(hip,an),.5f),V(.20f+.05f*fmaxf(0,-S),.03f,z*.01f));LG[i][0]=hip;LG[i][1]=kn;LG[i][2]=an;LG[i][3]=add(ft,V(-.08f,.02f,0));LG[i][4]=ft;
  float b=-C;HA[i]=V(.22f+.30f*b,1.02f+.10f*b*b+.06f*b,z*(.50f-.05f*b));EL[i]=V(-.12f+.22f*b,1.20f-.02f*b,z*.585f);} }
static int W,H; static float*IMG;''')
# ---------- camera, luci, sfocato ----------
cut("int main(int n,char**v){"," IMG=malloc",r'''static float hx(int a,int b,int c){return hsh(a*7+1,b*13+3,c*31+7);}
int main(int n,char**v){ST=1;W=atoi(v[2]);H=atoi(v[3]);AA=n>5?atoi(v[5]):2;int mode=n>6?atoi(v[6]):0;float ph=n>7?atof(v[7]):.6f;HS=1.42f;BW=1.05f;
 SETON=atoi(v[1])==2;posa(ph,mode);dettagli();
 float yaw=.72f,pit=.12f,dist=6.2f;v3 tg=V(-.02f,1.20f,0);FOV=.222f; if(SETON){int cam=n>8?atoi(v[8]):0;if(!cam){tg=V(.03f,.98f,0);dist=6.4f;FOV=.262f;yaw=.66f;pit=.17f;LENS=.045f;}else{tg=V(.0f,.62f,-.05f);dist=7.5f;FOV=.30f;yaw=.35f;pit=.72f;LENS=0;}}
 RO=add(tg,mul(norm(V(sinf(yaw)*cosf(pit),sinf(pit),cosf(yaw)*cosf(pit))),dist));FW=norm(sub(tg,RO));RT=norm(cross(FW,V(0,1,0)));UP=cross(RT,FW);FOC=dist;
 LK=norm(V(.80f,1.05f,.66f));LR=norm(V(-.75f,.50f,-.62f));LF=norm(V(-.2f,.25f,1));CK=V(3.3f,2.75f,2.0f);CR=V(1.3f,1.35f,2.3f);CF=V(.30f,.33f,.48f);CA=V(.22f,.25f,.34f);
''')
r("static int AA=2;","static int AA=2;static float LENS=0,FOC=6;static float hx(int,int,int);")
r("v3 k=trace(RO,rd,bg);","v3 ro=RO;if(LENS>0){float a=6.2832f*(s+hx(x,y,s))/(AA*AA)*2.39996f*AA,rr=LENS*sqrtf((s+.5f)/(AA*AA));v3 of=add(mul(RT,cosf(a)*rr),mul(UP,sinf(a)*rr));v3 fp=add(RO,mul(rd,FOC/dot(rd,FW)));ro=add(RO,of);rd=norm(sub(fp,ro));} if(SETON){float e=rd.y*3.2f+.35f,az=atan2f(rd.x,-rd.z);float hl=.10f+.07f*sinf(az*5)+.03f*sinf(az*13),h2=.02f+.05f*sinf(az*8+2);bg=mix3(V(.80f,.62f,.42f),V(.30f,.46f,.62f),ss(.0f,.75f,e));float pap=.94f+.1f*fbm(V(az*60,e*60,1));bg=mul(bg,pap);if(e<hl)bg=mul(V(.22f,.36f,.30f),pap);if(e<h2)bg=mul(V(.13f,.27f,.13f),pap);} v3 k=trace(ro,rd,bg);")
r("i<230&&t<9","i<330&&t<15")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
r("l=smax(l,along-.055f-.05f*noise","l=smax(l,along+.035f-.05f*noise")
r("v3 k=sub(toBody(p),V(.175f,.775f,.30f));if(len(k)<.32f){","v3 k=mul(sub(toBody(p),add(HA[1],V(.13f,-.235f,0))),1/1.22f);if(len(k)<.32f){")
r("M(cf*.7f,CLOTH)}else{float b=len(k)-.24f;","M(cf*.7f,CLOTH) v3 ek=rz(sub(k,V(.012f,.075f,.0f)),.25f);float eg=ell(V(ek.x*(1+ek.y*1.2f),ek.y,ek.z*(1+ek.y*1.2f)),V(0,0,0),V(.062f,.085f,.062f));M(eg*.8f,EGG)}else{float b=len(k)-.24f;")
r("sinf(bq.y*150)*sinf(atan2f(bq.z-.30f,bq.x-.175f)*13)","sinf((bq.y-HA[1].y+.235f)*123)*sinf(atan2f(bq.z-HA[1].z,bq.x-HA[1].x-.13f)*13)")
i=s.index("static const v3 BU[7]="); j=s.index("static const float BR[7]",i)
s=s[:i]+"static const v3 BU[7]={{.30f,.32f,-2.30f},{-.10f,.26f,-2.45f},{.72f,.25f,-2.20f},{.30f,.62f,-2.42f},{-2.30f,.30f,-.62f},{-2.62f,.24f,-.25f},{-2.32f,.58f,-.72f}};"+s[j:]
r("if(p.z<-.4f){float b=1e9f;","if(p.z<.2f){float b=1e9f;")
r("al=mix3(al,V(.92f,.70f,.25f),ss(.66f,.70f,sp1));al=mix3(al,V(.08f,.02f,.20f),ss(.78f,.82f,sp2));","al=mix3(al,V(.95f,.72f,.22f),ss(.74f,.77f,sp1));al=mix3(al,V(.95f,.72f,.22f),ss(.84f,.87f,sp2));")
r("ell(V(u.x+.35f*fabsf(u.z),u.y-.25f*fabsf(u.z),u.z),V(0,0,s*.058f),V(.022f,.040f,.056f))","ell(V(u.x+.35f*fabsf(u.z),u.y-.45f*fabsf(u.z),u.z),V(0,0,s*.052f),V(.016f,.030f,.044f))")
r("else{tg=V(.0f,.62f,-.05f)","else{tg=V(.0f,.62f,-.05f)") 
r(" LK=norm(V(.80f,1.05f,.66f));"," LK=SETON?norm(V(.86f,1.0f,.10f)):norm(V(.80f,1.05f,.66f));")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
r("v3 A=LG[i][1],B=LG[i][2],u=norm(sub(B,A));float along=dot(sub(p0,A),u);","v3 A=LG[i][0],B=LG[i][1],u=norm(sub(B,A));float along=dot(sub(p0,A),u)-.80f*len(sub(B,A))-.075f;")
i=s.index("float gy=fabsf(fmodf("); j=s.index("float fr=1e9f;v3 u=",i)
s=s[:i]+"float gy=fabsf(fmodf(k.y+5.27f,.135f)-.0675f);float b=box(k,V(.25f,.255f,.25f),.010f)+.016f*ss(.054f,.066f,gy);"+s[j:]
r(" M(K*bowD(q0),BOW)","")
r("noise(mul(p,9.7f))-.5f)):combD(p);","noise(mul(p,9.7f))-.5f)):combD(p);if(kk==2&&who)cb=V(.02f,.02f,.02f);")
r("(kk==1?.50f:.42f)","(kk==1?.50f:.30f)")
r("v3 ek=rz(sub(k,V(.012f,.075f,.0f)),.25f)","v3 ek=rz(sub(k,V(.035f,.055f,.03f)),.25f)")
r("int main(int n,char**v){ST=1;","static void dbg(){for(float x=-1.6f;x<1.f;x+=.2f)printf(\"%.1f:%.2f/%.2f \",x,shadow(V(x,.09f,0),LK,9),all(V(x,.09f,0)));puts(\"\");}\nint main(int n,char**v){ST=1;")
r(" IMG=malloc("," if(n>9)dbg(); IMG=malloc(")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
# ombre: il terreno non fa ombra a se stesso
r("static float hard(v3 p,int*m){ float d=p.y+.06f;","static __thread int NOG=0;\nstatic float hard(v3 p,int*m){ float d=NOG?1e9f:p.y+.06f;")
r("static float shadow(v3 p,v3 l,float k){float r=1,t=.03f;for(int i=0;i<44&&t<2.6f;i++){float d=all(add(p,mul(l,t)));r=fminf(r,k*d/t);if(r<.005f)return 0;t+=cl(d,.012f,.14f);}return cl(r,0,1);}",
"static float shadow(v3 p,v3 l,float k){float r=1,t=.03f;NOG=1;for(int i=0;i<64&&t<3.2f;i++){float d=all(add(p,mul(l,t)));r=fminf(r,k*d/t);if(r<.005f){r=0;break;}t+=cl(d*.7f,.012f,.10f);}NOG=0;r=cl(r,0,1);return r*r*(3-2*r);}")
r("*L=.075f*ss(-.05f,.10f,path)+.004f;*k=1;float d=g;","*L=.075f*ss(-.05f,.10f,path)+.004f;*k=1;if(NOG){g=1e9f;*L=0;}float d=g;")
# sopracciglia arrabbiate
r("cone(V(q.x,q.y,fabsf(q.z)),V(.585f,1.965f,.03f),V(.455f,2.02f,.155f),.012f,.012f)","cone(V(q.x,q.y,fabsf(q.z)),V(.605f,1.950f,.050f),V(.505f,1.990f,.140f),.012f,.004f)")
r("float eb=ss(.040f,.022f,","float eb=ss(.020f,.006f,")
r(" return ST==1?t*.62f+.006f:t;}"," if(q.y>1.9f)t=mixf(t,.075f,ss(.024f,.004f,cone(V(q.x,q.y,fabsf(q.z)),V(.605f,1.950f,.050f),V(.505f,1.990f,.140f),.012f,.004f))); if(q.z>0&&q.y<1.9f&&q.y>1.65f)t*=mixf(.25f,1,ss(.004f,.026f,cone(V(q.x,q.y,0),V(.515f,1.85f,0),V(.375f,1.695f,0),.004f,.004f))); return ST==1?t*.62f+.006f:t;}")
# merletto a sbuffo e fiocco
i=s.index("static float laceD(v3 q)"); j=s.index("static float vestD",i)
s=s[:i]+"""static float laceD(v3 q){ v3 k=sub(q,V(.345f,2.035f,-.005f));if(len(k)>.35f)return len(k)-.27f;v3 r=rz(k,-.42f);float an=atan2f(r.z,r.y),rr=sqrtf(r.y*r.y*1.15f+r.z*r.z);float b=fabsf(cosf(an*8));return (sqrtf((rr-.150f)*(rr-.150f)+r.x*r.x)-.022f-.014f*b-.002f*sinf(an*90)*sinf(r.x*160))*.7f;}
static float bowD(v3 q){ v3 k=sub(q,V(.43f,2.135f,.105f));if(len(k)>.2f)return len(k)-.13f;v3 r=V(.94f*k.x-.34f*k.z,k.y,.34f*k.x+.94f*k.z);r.z*=1.7f;float d=len(r)-.021f;float a=fminf(cone(r,V(.01f,0,0),V(.058f,.022f,0),.010f,.032f),cone(r,V(-.01f,0,0),V(-.058f,.026f,0),.010f,.032f));a=smax(a,-fminf(len(sub(r,V(.066f,.024f,.045f)))-.022f,len(sub(r,V(-.066f,.028f,.045f)))-.022f),.008f);return fminf(d,a)*.55f;}
"""+s[j:]
r("M(K*laceD(q0),LACE)","M(K*laceD(q0),LACE) M(K*bowD(q0),BOW)")
r("proj(a,dz,.036f,0),proj(b,dz,.036f,0),.0062f","proj(a,dz,.016f,0),proj(b,dz,.016f,0),.0050f")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
r(" if(p.y<.22f){float X=floorf(p.x/.46f)"," if(p.y<.22f&&!NOG){float X=floorf(p.x/.46f)")
r("CF=V(.30f,.33f,.48f);CA=V(.22f,.25f,.34f);","CF=V(.30f,.33f,.48f);CA=V(.22f,.25f,.34f);if(SETON){LK=norm(V(.62f,1.0f,.42f));CK=V(3.0f,2.45f,1.75f);CF=V(.24f,.27f,.40f);CA=V(.18f,.21f,.30f);}")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
r("return fmaxf(.85f-p.y,p.y-1.75f)+.02f;","return fmaxf(fmaxf(.85f-p.y,p.y-1.75f)+.02f,sqrtf(p.x*p.x+p.z*p.z)-.58f);")
r("return fmaxf(p.y-1.2f,.25f-p0.y)+.03f;","return fmaxf(fmaxf(p.y-1.2f,.25f-p0.y)+.03f,sqrtf(p0.x*p0.x+p0.z*p0.z)-.72f);")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
# colori del prato meno sparati
r("return mix3(s,g,ss(-.02f,.05f,path));}","return mul(mix3(s,g,ss(-.02f,.05f,path)),.60f);}")
r("al=mul(al,.86f+.2f*noise(V(q.x*260,q.y*60,q.z*260)))","al=mul(al,.70f+.2f*noise(V(q.x*260,q.y*60,q.z*260)))")
r("al=mix3(V(.80f,.74f,.64f),V(.40f,.33f,.27f),ss(.62f,.75f,h))","al=mix3(V(.66f,.59f,.49f),V(.36f,.29f,.23f),ss(.55f,.75f,h))")
# modo 3: figurina trasparente con la sua ombra; modo 4: solo il campo, che si ripete
s=s.replace("int SETON=0;","int SETON=0;int SPR=0,NOW=0;static float per(float x){return NOW?x-4.8332f*floorf((x+2.4166f)/4.8332f):x;}",1)
r("static float hard(v3 p,int*m){ float d=NOG?1e9f:p.y+.06f;","extern int SPR,NOW;static float hard(v3 p,int*m){ float d=NOG?1e9f:p.y+(SPR?-.03f:.06f);if(NOW){extern float setD(v3,int*,float);*m=FLOOR;return setD(p,m,NOG?1e9f:p.y+.06f);}")
r("COV=1-T;float r=len(V(p.x*.8f,0,p.z));","if(SPR){float k=.62f*(1-s*(.35f+.65f*o));COV=1-T+T*k;return acc;}COV=1-T;float r=len(V(p.x*.8f,0,p.z));")
i=s.index("static float furB(v3 p){"); s=s[:i]+"static float furB(v3 p){extern int NOW;if(NOW)return 9;"+s[i+len("static float furB(v3 p){"):]
r("static float setF(v3 p,float*L,int*k){ float g","static float setF(v3 p,float*L,int*k){ p.x=per(p.x);float g")
r("float setD(v3 p,int*m,float d){","float setD(v3 p,int*m,float d){ p.x=per(p.x);")
r("v3 mushCol(v3 p){","v3 mushCol(v3 p){p.x=per(p.x);"); r("v3 petCol(v3 p){","v3 petCol(v3 p){p.x=per(p.x);")
# falcata senza pattinare
r("S=sinf(a),C=cosf(a);float fx=.02f+.36f*C","S=sinf(a),C=cosf(a);{float aa=a-6.28318f*floorf(a/6.28318f);if(aa<3.14159f)C=1-2*aa/3.14159f;}float fx=.02f+.403f*C")
# camera piatta da partita
s=s.replace("static float LENS=0","static float ORT=0,OX=0;static float LENS=0",1)
r("v3 ro=RO;if(LENS>0)","v3 ro=RO;if(ORT>0){rd=FW;ro=add(RO,add(mul(RT,X*ORT+OX),mul(UP,Y*ORT)));if(SPR)bg=V(0,0,0);}if(LENS>0)")
r("SETON=atoi(v[1])==2;","SETON=atoi(v[1])==2||atoi(v[1])==4;SPR=atoi(v[1])==3;NOW=atoi(v[1])==4;if(NOW)HS=1.42f;")
r("if(SETON){int cam=n>8?atoi(v[8]):0;if(!cam)","if(SETON||SPR){int cam=n>8?atoi(v[8]):0;if(cam==2){tg=V(0,.75f,0);dist=8;yaw=0;pit=.80f;ORT=1.45f;OX=n>9?atof(v[9]):0;}else if(!cam)")
r("if(SETON){LK=norm(V(.62f","if(SETON||SPR){LK=norm(V(.62f"); r("if(n>9)dbg();","")
r("float*o=IMG+(y*W+x)*3;","if(SPR&&cv>.001f)c=mul(c,AA*AA/cv);float*o=IMG+(y*W+x)*3;")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
# il campo si ripete senza giunte
r("p.x=per(p.x);float g","float g"); r("float setD(v3 p,int*m,float d){ p.x=per(p.x);","float setD(v3 p,int*m,float d){")
r("v3 mushCol(v3 p){p.x=per(p.x);","v3 mushCol(v3 p){"); r("v3 petCol(v3 p){p.x=per(p.x);","v3 petCol(v3 p){")
s=s.replace("sub(p,MU[i])","psub(p,MU[i])").replace("sub(p,BU[i])","psub(p,BU[i])").replace("sub(p,V(-1.12f,.27f,-.28f))","psub(p,V(-1.12f,.27f,-.28f))").replace("sub(p,V(.78f,.0f,.50f))","psub(p,V(.78f,.0f,.50f))")
r("static const v3 BU[7]","static v3 psub(v3 a,v3 b){return V(per(a.x-b.x),a.y-b.y,a.z-b.z);}\nstatic float hm(float X,int k,float Z){return hsh(NOW?X-10*floorf(X/10):X,k,Z);}\nstatic const v3 BU[7]")
i=s.index("v3 petCol(v3 p){"); a,b=s[:i],s[i:]
for k in "1235790": b=b.replace("hsh(X,%s,Z)"%k,"hm(X,%s,Z)"%k)
b=b.replace("p.x/.46f","p.x/.48332f").replace("*.5f)*.46f,c","*.5f)*.48332f,c").replace("(X+.5f)*.46f","(X+.5f)*.48332f").replace("fabsf(p.x-(X+.5f)*.48332f)","fabsf(p.x-(X+.5f)*.48332f)")
b=b.replace("fabsf(cx)<.75f&&fabsf(cz)<.45f","!NOW&&fabsf(cx)<.75f&&fabsf(cz)<.45f").replace("V(cx-.78f,0,cz-.5f)","V(per(cx-.78f),0,cz-.5f)").replace("V(cx+1.12f,0,cz+.28f)","V(per(cx+1.12f),0,cz+.28f)")
s=a+b
r("l=smax","l=smax") if 0 else None
r("d=smax(d,p.y-1.56f,.01f);","d=smax(d,p.y-1.56f+.20f*ss(.05f,-.20f,p.x),.01f);")
r("tg=V(0,.75f,0);dist=8;","tg=V(0,.75f,NOW?.45f:0);dist=8;")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
r("cr*.8f+.2f*fbm(mul(p,20))","cr*.45f+.45f*fbm(mul(p,20))+.08f"); r("cosf(bq.z*170)),.35f)","cosf(bq.z*170)),.16f)")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
r("if(p.y<.85f||p.y>1.75f)return fmaxf(fmaxf(.85f-p.y,p.y-1.75f)+.02f,sqrtf(p.x*p.x+p.z*p.z)-.58f);","{float b=fmaxf(fmaxf(.95f-p.y,p.y-1.62f),sqrtf(p.x*p.x+p.z*p.z)-.50f);if(b>.13f)return b;}")
r("if(p.y>1.2f||p0.y<.25f)return fmaxf(fmaxf(p.y-1.2f,.25f-p0.y)+.03f,sqrtf(p0.x*p0.x+p0.z*p0.z)-.72f);","{float b=fmaxf(fmaxf(p.y-1.08f,.32f-p0.y),sqrtf(p0.x*p0.x+p0.z*p0.z)-.62f);if(b>.13f)return b;}")
open('lupo2.c','w').write(s)
s=open('lupo2.c').read()
r("M(k0*.6f,SCARF)","M(NOG&&k0>.06f?k0*1.4f:k0*.6f,SCARF)")
open('lupo2.c','w').write(s)
# ---- BASE DEI MOVIMENTI: uguale per tutti i cattivi, ognuno cambia solo le chiavi ----
s=open('lupo2.c').read()
r("static void posa(float ph,int run){","""typedef struct{float t,bob,pitch,jaw,lean,ts;v3 h0,h1,e0,e1,f0,f1;float l0,l1;}chiave;
#define RIP {.30f,.90f,.52f},{.36f,1.02f,-.50f},{-.12f,1.16f,.58f},{-.06f,1.20f,-.56f}
#define PF {.05f,.055f,.24f},{.05f,.055f,-.24f},0,0
static const chiave ATT[]={{0,0,.02f,.06f,0,0,RIP,PF},
 {.30f,.03f,-.12f,.10f,-.16f,-.5f,{-.14f,2.05f,.62f},{.48f,1.15f,-.45f},{-.24f,1.60f,.62f},{.05f,1.25f,-.58f},{-.10f,.055f,.24f},{.05f,.055f,-.24f},.03f,0},
 {.48f,-.08f,.16f,.32f,.30f,.6f,{.86f,1.22f,.30f},{.0f,1.05f,-.62f},{.38f,1.42f,.48f},{-.22f,1.25f,-.58f},{.42f,.055f,.24f},{-.10f,.055f,-.24f},0,.06f},
 {.64f,-.10f,.14f,.24f,.32f,.4f,{.60f,.78f,.10f},{-.05f,1.02f,-.62f},{.26f,1.14f,.44f},{-.22f,1.22f,-.58f},{.42f,.055f,.24f},{-.10f,.055f,-.24f},0,.06f},
 {1,0,.02f,.06f,0,0,RIP,PF}};
static const chiave SUP_[]={{0,0,.02f,.06f,0,0,RIP,PF},
 {.20f,-.22f,.12f,.05f,.28f,-.6f,{-.42f,1.0f,.60f},{-.40f,1.02f,-.60f},{-.28f,1.25f,.60f},{-.28f,1.25f,-.60f},PF},
 {.42f,.72f,-.16f,.40f,.38f,.7f,{.62f,2.0f,.50f},{.60f,1.98f,-.50f},{.28f,1.68f,.56f},{.28f,1.68f,-.56f},{-.42f,.80f,.24f},{-.26f,.86f,-.24f},.05f,.05f},
 {.62f,.62f,-.05f,.46f,.30f,.3f,{.62f,2.05f,.46f},{.60f,2.02f,-.46f},{.26f,1.72f,.56f},{.26f,1.72f,-.56f},{.05f,.62f,.24f},{.16f,.66f,-.24f},.02f,.02f},
 {.76f,-.24f,.18f,.34f,.42f,-.6f,{.78f,.86f,.36f},{.76f,.88f,-.36f},{.36f,1.18f,.52f},{.36f,1.18f,-.52f},{.16f,.055f,.26f},{.10f,.055f,-.26f},0,0},
 {1,0,.02f,.06f,0,0,RIP,PF}};
static const chiave COL[]={{0,0,.02f,.06f,0,0,RIP,PF},
 {.28f,.02f,-.24f,.48f,-.30f,-.8f,{.52f,1.72f,.62f},{.50f,1.70f,-.60f},{.10f,1.50f,.66f},{.10f,1.50f,-.64f},{.12f,.12f,.24f},{-.16f,.055f,-.24f},0,0},
 {1,0,.02f,.06f,0,0,RIP,PF}};
static v3 lungo(v3 a,v3 b,float l){return add(a,mul(norm(sub(b,a)),l));}
static void chiavi(const chiave*k,int n,float u){int i=0;while(i<n-2&&u>k[i+1].t)i++;const chiave*a=k+i,*b=k+i+1;float w=ss(0,1,(u-a->t)/(b->t-a->t));
#define F1(X) mixf(a->X,b->X,w)
#define F3(X) mix3(a->X,b->X,w)
 BOB=F1(bob);PITCH=F1(pitch);JAW=F1(jaw);LEAN=F1(lean);TS=F1(ts);for(int j=0;j<2;j++){v3 sp=V(.02f,1.52f,j?-.40f:.40f);EL[j]=lungo(sp,j?F3(e1):F3(e0),.43f);HA[j]=lungo(EL[j],j?F3(h1):F3(h0),.50f);
  float z=j?-1:1,l=j?F1(l1):F1(l0);v3 ft=j?F3(f1):F3(f0),hip=frBody(V(-.10f,.84f,z*.16f)),an=add(ft,V(-.19f,.225f+l,0)),kn=add(mul(add(hip,an),.5f),V(.20f,.03f,z*.01f));LG[j][0]=hip;LG[j][1]=kn;LG[j][2]=an;LG[j][3]=add(ft,V(-.08f,.02f,0));LG[j][4]=ft;}}
static void posa(float ph,int run){ if(run==2){chiavi(ATT,5,ph);return;} if(run==3){chiavi(SUP_,6,ph);return;} if(run==4){chiavi(COL,3,ph);return;}""")
r("ORT=1.45f;","ORT=n>10?atof(v[10]):1.45f;")
open('lupo2.c','w').write(s)
