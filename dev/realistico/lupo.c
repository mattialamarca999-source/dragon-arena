// Lupo mannaro scolpito in 3D (campi di distanza) con pelo volumetrico, luce, ombre morbide. uso: lupo stile W H out.ppm
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}v3;
static inline v3 V(float a,float b,float c){v3 r={a,b,c};return r;}
static inline v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static inline v3 sub(v3 a,v3 b){return V(a.x-b.x,a.y-b.y,a.z-b.z);} static inline v3 mul(v3 a,float k){return V(a.x*k,a.y*k,a.z*k);} static inline v3 mulv(v3 a,v3 b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline float len(v3 a){return sqrtf(dot(a,a));} static inline v3 norm(v3 a){return mul(a,1.f/(len(a)+1e-9f));} static inline v3 cross(v3 a,v3 b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static inline float mixf(float a,float b,float k){return a+(b-a)*k;} static inline v3 mix3(v3 a,v3 b,float k){return add(mul(a,1-k),mul(b,k));} static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float smin(float a,float b,float k){float h=fmaxf(k-fabsf(a-b),0)/k;return fminf(a,b)-h*h*k*.25f;} static inline float smax(float a,float b,float k){return -smin(-a,-b,k);}
static inline float ell(v3 p,v3 c,v3 r){p=sub(p,c);v3 q=V(p.x/r.x,p.y/r.y,p.z/r.z),w=V(q.x/r.x,q.y/r.y,q.z/r.z);float k0=len(q),k1=len(w);return k0*(k0-1)/(k1+1e-9f);}
static inline float cone(v3 p,v3 a,v3 b,float r1,float r2){v3 ba=sub(b,a);float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il2=1/l2;v3 pa=sub(p,a);float y=dot(pa,ba),z=y-l2;v3 q=sub(mul(pa,l2),mul(ba,y));float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=(rr>0?1:-1)*rr*rr*x2;if((z>0?1:-1)*a2*z2>k)return sqrtf(x2+z2)*il2-r2;if((y>0?1:-1)*a2*y2<k)return sqrtf(x2+y2)*il2-r1;return(sqrtf(x2*a2*il2)+y*rr)*il2-r1;}
static inline float hsh(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;h^=h>>16;return(h&0xffffff)/16777215.f;}
static float noise(v3 p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float x=p.x-X,y=p.y-Y,z=p.z-Z;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);float r=0;for(int i=0;i<8;i++){int a=i&1,b=(i>>1)&1,c=i>>2;r+=hsh(X+a,Y+b,Z+c)*(a?x:1-x)*(b?y:1-y)*(c?z:1-z);}return r;}
static float fbm(v3 p){return .5f*noise(p)+.27f*noise(mul(p,2.1f))+.15f*noise(mul(p,4.3f))+.08f*noise(mul(p,8.7f));}
static int ST; static float HS,BW; static const v3 NK={.24f,1.70f,0};
// testa ingrandita attorno al collo (stile giocattolo)
static inline v3 toHead(v3 p){return add(mul(sub(p,NK),1/HS),NK);}
static float headF(v3 p){ v3 q=toHead(p);q.z=fabsf(q.z);
 float d=ell(q,V(.40f,1.885f,0),V(.195f,.165f,.165f));
 d=smin(d,cone(q,V(.50f,1.845f,0),V(.80f,1.785f,0),.112f,.064f),.09f);
 d=smin(d,cone(q,V(.44f,1.72f,0),V(.715f,1.612f,0),.075f,.042f),.05f);
 d=smin(d,ell(q,V(.32f,1.78f,.13f),V(.14f,.17f,.10f)),.08f); d=smin(d,ell(q,V(.50f,1.93f,0),V(.09f,.06f,.07f)),.06f); d=smin(d,cone(q,V(.60f,1.80f,.055f),V(.80f,1.765f,.032f),.055f,.044f),.03f);
 d=smin(d,cone(q,V(.572f,1.945f,.030f),V(.455f,1.992f,.150f),.040f,.034f),.03f);
 d=smax(d,-(ell(q,V(.565f,1.905f,.10f),V(.05f,.034f,.05f))),.025f);
 float e=cone(q,V(.325f,1.985f,.115f),V(.235f,2.20f,.195f),.088f,.012f);e=smax(e,-ell(q,V(.385f,2.075f,.170f),V(.055f,.115f,.048f)),.02f); if(q.x>.55f)d+=.0045f*sinf(q.x*88-q.y*50)*ss(.56f,.64f,q.x)*ss(.84f,.76f,q.x)*ss(1.80f,1.84f,q.y);d=smin(d,e,.05f);
 return d*HS*.96f;}
static const v3 HA[2]={{.30f,.90f,.52f},{.36f,1.02f,-.50f}},EL[2]={{-.12f,1.16f,.58f},{-.06f,1.20f,-.56f}};
static float bodyF(v3 p){ float d=ell(p,V(.05f,1.37f,0),V(.31f,.33f,.35f*BW));
 d=smin(d,ell(p,V(-.05f,1.05f,0),V(.19f,.25f,.20f*BW)),.16f); d=smin(d,ell(p,V(-.12f,.86f,0),V(.20f,.18f,.22f*BW)),.12f);
 d=smin(d,ell(p,V(-.04f,1.62f,0),V(.27f,.20f,.31f*BW)),.14f); d=smin(d,cone(p,V(.04f,1.60f,0),V(.29f,1.82f,0),.235f,.185f*sqrtf(HS)),.12f);
 { v3 q=p;q.z=fabsf(q.z);d=smin(d,ell(q,V(.25f,1.43f,.15f),V(.14f,.13f,.15f)),.045f); d=smin(d,ell(q,V(.12f,1.13f,.07f),V(.075f,.055f,.075f)),.03f); d=smin(d,ell(q,V(.10f,1.02f,.07f),V(.075f,.05f,.07f)),.03f); }
 for(int i=0;i<2;i++){float s=i?-1:1;v3 S=V(.02f,1.52f,s*.38f*BW),E=EL[i],H=HA[i]; if(len(sub(p,E))>.95f)continue; float a=cone(p,S,E,.155f*BW,.088f);a=smin(a,cone(p,E,H,.105f*BW,.062f),.05f);a=smin(a,ell(p,add(H,V(.05f,-.035f,0)),V(.085f,.06f,.08f)),.04f);d=smin(d,a,.07f);}
 { v3 q=p;q.z=fabsf(q.z);float l=cone(q,V(-.10f,.84f,.16f),V(.10f,.53f,.225f),.165f*BW,.11f);l=smin(l,cone(q,V(.09f,.53f,.225f),V(-.14f,.28f,.225f),.10f,.055f),.05f);l=smin(l,cone(q,V(-.14f,.27f,.225f),V(-.03f,.075f,.235f),.058f,.055f),.04f);l=smin(l,ell(q,V(.05f,.055f,.24f),V(.14f,.06f,.09f)),.05f);d=smin(d,l,.08f); }
 { float t=cone(p,V(-.26f,.90f,0),V(-.52f,.86f,.02f),.06f,.105f);t=smin(t,cone(p,V(-.52f,.86f,.02f),V(-.80f,.70f,.05f),.115f,.115f),.08f);t=smin(t,cone(p,V(-.80f,.70f,.05f),V(-1.0f,.44f,.08f),.115f,.015f),.08f);d=smin(d,t,.06f); }
 return d;}
static float furB(v3 p){float b=bodyF(p),hb=len(sub(p,V(.45f,1.85f,0)))-.62f*HS;if(hb>b+.3f)return b;return smin(b,headF(p),.06f);}
static float scarfD(v3 p){ v3 k=sub(p,V(.12f,1.655f,0));if(len(k)>.85f)return len(k)-.7f;float c=cosf(-.46f),s=sinf(-.46f);v3 r=V(c*k.x+s*k.y,-s*k.x+c*k.y,k.z);float R=ST==1?.375f:.352f,an=atan2f(r.z,r.x),rr=sqrtf(r.x*r.x+r.z*r.z*.94f)-R;float w=sinf(an*2+r.y*34)*.014f+(noise(V(an*4+9,r.y*20,1))-.5f)*.045f;float sc=sqrtf(rr*rr+r.y*r.y*.42f)-.060f-w;
 float y0=1.50f,u=cl((y0-p.y)/.36f,0,1),wv=.02f*sinf(p.y*17+1),zx=.17f+.07f*u+wv,xx=.425f+.035f*u-.06f*u*u;v3 q=V(p.x-xx-.012f*sinf(p.z*42),p.y,p.z-zx);float hw=.062f+.03f*u;float t=fmaxf(fmaxf(fabsf(q.z)-hw,fabsf(q.x)-.013f),fmaxf(p.y-y0,(1.16f+.07f*noise(V(p.z*50,1,2))+.05f*noise(V(p.z*18,4,2)))-p.y));sc=smin(sc,t,.05f);sc=smin(sc,ell(p,V(.425f,1.515f,.17f),V(.055f,.055f,.062f)),.03f);return sc;}
static float furT(v3 p){ v3 q=toHead(p);float t=.052f;
 t=mixf(t,.095f,ss(.34f,.05f,len(sub(p,V(.05f,1.70f,0)))-.1f));            // criniera
 t=mixf(t,.085f,ss(-.40f,-.6f,p.x)); t=mixf(t,.075f,ss(.22f,.06f,len(sub(V(q.x,q.y,fabsf(q.z)),V(.32f,1.76f,.17f)))));
 t=mixf(t,.012f,ss(.46f,.60f,q.x)*ss(1.5f,1.62f,q.y)); if(q.y>1.98f)t=mixf(t,.018f,ss(1.98f,2.06f,q.y));
 t=mixf(t,.02f,ss(.14f,.02f,p.y)); for(int i=0;i<2;i++)t=mixf(t,.016f,ss(.17f,.08f,len(sub(p,add(HA[i],V(.06f,-.04f,0)))))); t*=mixf(.25f,1,ss(.0f,.075f,scarfD(p))); return ST==1?t*.62f+.006f:t;}
enum{EYE=1,NOSE,TOOTH,CLAW,TONGUE,MOUTH,PANTS,SCARF,BELT,BUCK,FING,FLOOR};
#define M(D,I) {float _d=D;if(_d<d){d=_d;*m=I;}}
static float hard(v3 p,int*m){ float d=p.y;*m=FLOOR; v3 q0=toHead(p);
 if(len(sub(q0,V(.6f,1.78f,0)))<.55f){ v3 q=q0;q.z=fabsf(q.z);float K=HS;
  M(K*(len(sub(q,V(.533f,1.910f,.088f)))-(ST==1?.050f:.039f)),EYE) { float n=ell(q,V(.872f,1.812f,0),V(.043f,.036f,.05f));n=smax(n,-ell(q,V(.905f,1.805f,.027f),V(.018f,.012f,.013f)),.01f);M(K*n,NOSE) }
  M(K*ell(q,V(.575f,1.735f,0),V(.17f,.052f,.052f)),MOUTH) M(K*smin(ell(q,V(.62f,1.697f,0),V(.12f,.022f,.036f)),ell(q,V(.735f,1.655f,0),V(.05f,.016f,.03f)),.04f),TONGUE)
  for(int i=0;i<6;i++){float f=i/5.f,x=mixf(.60f,.838f,f),y=mixf(1.752f,1.733f,f),z=mixf(.074f,.034f,f),l=i==4?.085f:i==5?.04f:.036f+.012f*(i&1);M(K*cone(q,V(x,y+.022f,z),V(x+.006f,y-l,z*1.02f),i==4?.0155f:.012f,.0016f),TOOTH) if(i<5){float X=mixf(.58f,.735f,f),Y=mixf(1.712f,1.648f,f),Z=mixf(.066f,.026f,f),L=i==4?.075f:.032f;M(K*cone(q,V(X,Y-.006f,Z),V(X+.008f,Y+L,Z),i==4?.0135f:.0105f,.0016f),TOOTH)}}}
 for(int i=0;i<2;i++){v3 H=add(HA[i],V(.10f,-.045f,0));if(len(sub(p,H))<.4f)for(int k=0;k<4;k++){float o=(k-1.5f)*.043f;v3 a=add(H,V(.01f-fabsf(o)*.4f,.0f,o)),b=add(a,V(.055f,-.045f,o*.45f)),c=add(b,V(.085f,-.02f-.02f*(i),o*.25f)),e=add(c,V(.035f,-.055f,0));M(smin(cone(p,a,b,.03f,.027f),cone(p,b,c,.027f,.019f),.02f),FING) M(cone(p,add(c,V(-.02f,.006f,0)),add(e,V(.02f,-.012f,0)),.0165f,.0014f),CLAW)}}
 { v3 q=p;q.z=fabsf(q.z);if(q.y<.3f)for(int k=0;k<3;k++){float o=(k-1)*.058f;M(cone(q,V(.165f-fabsf(o)*.4f,.055f,.24f+o),V(.265f-fabsf(o)*.4f,.012f,.24f+o*1.25f),.021f,.002f),CLAW)}}
 // calzoni di cuoio strappati
 if(p.y>.3f&&p.y<1.15f){ v3 q=p;q.z=fabsf(q.z);float l=ell(p,V(-.12f,.86f,0),V(.205f,.19f,.225f*BW));l=smin(l,cone(q,V(-.10f,.84f,.16f),V(.10f,.50f,.235f),.17f*BW,.125f),.045f);l=smin(l,ell(p,V(-.06f,1.0f,0),V(.19f,.18f,.20f*BW)),.1f); float fold=(fbm(V(p.x*7,p.y*4,p.z*7))-.5f)*.035f;l-=.05f+fold; float hem=.47f+.07f*noise(V(p.x*16,3,p.z*16))+.05f*noise(V(p.x*40,1,p.z*40));l=smax(l,hem-p.y,.012f);l=smax(l,p.y-1.0f-.05f*p.x,.012f);M(l*.7f,PANTS)
  float r=sqrtf((p.x+.07f)*(p.x+.07f)+p.z*p.z*.9f);float b=fmaxf(fabsf(r-(.262f+.012f*BW))-.022f,fabsf(p.y-.985f-.05f*p.x)-.033f)-.008f;M(b*.8f,BELT) v3 k=sub(p,V(.205f,.99f,0));float bk=fmaxf(fmaxf(fabsf(k.x),fabsf(k.y)-.05f),fabsf(k.z)-.055f)-.012f;bk=fmaxf(bk,-(fmaxf(fabsf(k.y)-.026f,fabsf(k.z)-.03f)));M(bk,BUCK)}
 // sciarpa rossa
 { float k0=scarfD(p);M(k0*.6f,SCARF) }
 return d;}
static v3 grd(float(*f)(v3),v3 p,float e){return norm(V(f(add(p,V(e,0,0)))-f(sub(p,V(e,0,0))),f(add(p,V(0,e,0)))-f(sub(p,V(0,e,0))),f(add(p,V(0,0,e)))-f(sub(p,V(0,0,e)))));}
static float hardD(v3 p){int m;return hard(p,&m);} static float all(v3 p){int m;return fminf(hard(p,&m),furB(p)-furT(p)*.45f);}
static float shadow(v3 p,v3 l,float k){float r=1,t=.03f;for(int i=0;i<44&&t<2.6f;i++){float d=all(add(p,mul(l,t)));r=fminf(r,k*d/t);if(r<.005f)return 0;t+=cl(d,.012f,.14f);}return cl(r,0,1);}
static float ao(v3 p,v3 n){float o=0,s=1;for(int i=1;i<=5;i++){float h=.035f*i;o+=(h-all(add(p,mul(n,h))))*s;s*=.72f;}return cl(1-2.6f*o,.08f,1);}
static v3 LK,LR,LF; static v3 CK,CR,CF,CA;
static v3 lit(v3 alb,v3 n,v3 v,float sh,float a,float rough,float spec){ float d=cl(dot(n,LK),0,1)*sh,r=cl(dot(n,LR),0,1),f=.5f+.5f*dot(n,LF);v3 c=add(mul(CK,d),add(mul(CR,r*(.4f+.6f*a)),add(mul(CF,f*a),mul(CA,(.6f+.4f*n.y)*a))));c=mulv(c,alb); v3 h=norm(add(LK,v)),h2=norm(add(LR,v));float e=2/(rough*rough)-1;float s=spec*powf(cl(dot(n,h),0,1),e)*(e+6)/20*sh,s2=spec*powf(cl(dot(n,h2),0,1),e)*(e+6)/20;float fr=powf(1-cl(dot(n,v),0,1),5)*spec*2*a;return add(c,add(mul(CK,s),add(mul(CR,s2),mul(CF,fr))));}
static v3 furCol(v3 p,v3 n){ v3 q=toHead(p);v3 dk,md,lt; if(ST==1){dk=V(.022f,.030f,.120f);md=V(.050f,.105f,.33f);lt=V(.62f,.50f,.40f);}else{dk=V(.012f,.013f,.019f);md=V(.052f,.050f,.056f);lt=V(.27f,.215f,.155f);}
 float back=ss(-.35f,.75f,-n.x*.6f+n.y*.55f+(fbm(mul(p,5))-.5f)*.9f);v3 c=mix3(md,dk,back); float bel=ss(.05f,.75f,n.x*.95f-n.y*.45f-fabsf(p.z)*1.1f+(fbm(mul(p,7))-.5f)*.5f)*ss(1.75f,1.55f,p.y)*ss(.9f,1.05f,p.y);c=mix3(c,lt,bel*.75f);
 if(q.y>1.55f&&q.x>.2f){float mz=ss(.50f,.68f,q.x)*ss(1.85f,1.79f,q.y+.0f*n.y);float ck=ss(.18f,.06f,len(sub(V(q.x,q.y,fabsf(q.z)),V(.40f,1.76f,.15f))));c=mix3(c,lt,cl(fmaxf(mz,ck*.8f),0,1)*.9f);float br=ss(.05f,.02f,len(sub(V(q.x,q.y,fabsf(q.z)),V(.52f,1.99f,.075f))));c=mix3(c,lt,br*.22f);float ey=ss(.085f,.035f,len(sub(V(q.x,q.y,fabsf(q.z)),V(.55f,1.905f,.095f))));c=mix3(c,mul(dk,.5f),ey);if(q.y>2.02f&&n.x>.1f&&fabsf(q.z)>.1f)c=mix3(c,V(.30f,.14f,.12f),.6f);}
 return c;}
static v3 combD(v3 p){v3 q=toHead(p);v3 c=V(-.35f,-1,0);if(q.y>1.72f&&q.x>.15f)c=mix3(V(-1,-.25f,.25f*(p.z>0?1:-1)),V(-.5f,1,0),ss(1.97f,2.08f,q.y));if(p.x<-.4f)c=V(-1,-.5f,0);return norm(c);}
static float ciuffo(v3 p,v3 cb,v3 sd){float u=dot(p,sd),w=dot(p,cb),n=dot(p,cross(cb,sd));float a=noise(V(u*24+3*noise(V(u*8,w*8,n*8)),w*5.5f,n*9)),b=noise(V(u*58,w*12,n*20));return cl(.7f*a+.35f*b,0,1);}
static __thread float COV;
static v3 trace(v3 ro,v3 rd,v3 bg){ COV=1;float t=.012f*hsh((int)(rd.x*90001),(int)(rd.y*90001),7);v3 acc=V(0,0,0);float T=1;float sh=-1,a=1;v3 view=mul(rd,-1);int m=0;
 for(int i=0;i<230&&t<9;i++){ v3 p=add(ro,mul(rd,t));float h=hard(p,&m),fb=furB(p),L=furT(p),d=fminf(h,fb-L);
  if(h<.0012f*(1+t*.2f)){ v3 n=grd(hardD,p,.0015f),c;float s=shadow(add(p,mul(n,.006f)),LK,11),o=ao(p,n);v3 al=V(.2f,.2f,.2f);float ro_=.5f,sp=.04f;v3 q=toHead(p);
   if(m==FLOOR){COV=1-T;float r=len(V(p.x*.8f,0,p.z));c=mul(bg,mixf(1,.25f+.75f*s*o,ss(2.2f,.7f,r)));return add(acc,mul(c,T));}
   if(m==EYE){v3 k=sub(q,V(.533f,1.912f,q.z>0?.086f:-.086f));v3 dn=norm(k),fw=norm(V(.80f,-.03f,q.z>0?.60f:-.18f));float an=acosf(cl(dot(dn,fw),-1,1));v3 iris=mix3(V(1.0f,.62f,.05f),V(.85f,.18f,.01f),ss(.1f,.62f,an));v3 u=sub(dn,mul(fw,dot(dn,fw)));float pu=sqrtf(u.y*u.y*.16f+(u.x*u.x+u.z*u.z));al=an<.66f?iris:mix3(V(.05f,.02f,.02f),V(.5f,.42f,.36f),ss(.7f,1.0f,an));if(pu<.10f&&an<.62f)al=V(.004f,.003f,.003f);c=add(lit(al,n,view,mixf(s,1,.35f),mixf(o,1,.4f),.12f,.5f),mul(al,an<.62f?.75f:0));v3 hh=norm(add(norm(V(.6f,.7f,.6f)),view));c=add(c,mul(V(1,1,1),2.5f*powf(cl(dot(n,hh),0,1),260)));return add(acc,mul(c,T));}
   if(m==NOSE){al=V(.012f,.011f,.013f);ro_=.32f;sp=.10f;n=norm(add(n,mul(V(noise(mul(p,170))-.5f,noise(mul(p,171))-.5f,noise(mul(p,173))-.5f),.55f)));}
   if(m==TOOTH){al=mix3(V(.78f,.68f,.48f),V(.40f,.24f,.10f),ss(.6f,.2f,noise(mul(p,60)))*.4f);ro_=.3f;sp=.12f;}
   if(m==CLAW){al=mix3(V(.06f,.045f,.035f),V(.30f,.23f,.16f),noise(V(p.x*20,p.y*120,p.z*20))*.6f);ro_=.3f;sp=.14f;if(ST==1)al=V(.75f,.68f,.55f);}
   if(m==FING){al=ST==1?V(.022f,.028f,.075f):V(.028f,.022f,.022f);al=mul(al,.7f+.7f*noise(mul(p,70)));ro_=.42f;sp=.07f;n=norm(add(n,mul(V(noise(mul(p,110))-.5f,noise(mul(p,112))-.5f,noise(mul(p,114))-.5f),.5f)));}
   if(m==TONGUE){al=V(.50f,.10f,.10f);ro_=.25f;sp=.14f;} if(m==MOUTH){al=V(.10f,.012f,.014f);ro_=.3f;sp=.10f;}
   if(m==PANTS){float w=fbm(mul(p,9)),f=noise(mul(p,150));al=mix3(V(.052f,.028f,.016f),V(.17f,.095f,.05f),w);al=mul(al,.75f+.5f*f);if(ST==1)al=mix3(V(.07f,.032f,.016f),V(.17f,.08f,.035f),w);ro_=.55f;sp=.05f;n=norm(add(n,mul(V(f-.5f,noise(mul(p,155))-.5f,noise(mul(p,160))-.5f),.35f)));}
   if(m==SCARF){float wv=.5f+.25f*noise(V(p.x*60,p.y*420,p.z*60))+.25f*noise(V((p.x+p.z)*420,p.y*40,3))-.25f;al=mul(mix3(V(.10f,.005f,.006f),V(.26f,.012f,.010f),fbm(mul(p,8))),.7f+.5f*wv);if(ST==1)al=V(.45f,.012f,.018f);ro_=.85f;sp=.015f;n=norm(add(n,mul(V(wv-.5f,0,wv-.5f),.25f)));}
   if(m==BELT){al=mul(V(.05f,.026f,.014f),.7f+.6f*noise(mul(p,60)));ro_=.4f;sp=.08f;} if(m==BUCK){al=V(.45f,.30f,.10f);ro_=.28f;sp=.55f;}
   c=lit(al,n,view,s,o,ro_,sp);if(m==TOOTH||m==TONGUE)c=add(c,mul(al,.05f));return add(acc,mul(c,T)); }
  if(fb<L){ v3 n=grd(furB,p,.004f);if(sh<0){sh=shadow(add(p,mul(n,L*.8f+.01f)),LK,9);a=ao(p,n);}
   if(fb<.0015f){ v3 al=furCol(p,n);if(ST==1){v3 cb=combD(p);cb=norm(sub(cb,mul(n,dot(cb,n))));v3 sd=cross(n,cb);float e=.006f;
#define CLP(P) ciuffo(P,cb,sd)
     float h0=CLP(p),hs=CLP(add(p,mul(sd,e))),hc=CLP(add(p,mul(cb,e)));n=norm(sub(n,add(mul(sd,(hs-h0)/e*.055f),mul(cb,(hc-h0)/e*.055f))));al=mul(al,.62f+.62f*h0);a*=.75f+.35f*h0;v3 c=lit(al,n,view,sh,a,.45f,.045f);return add(acc,mul(c,T));}
     v3 c=mul(lit(mul(al,.35f),n,view,sh,a,.8f,.0f),1);return add(acc,mul(c,T)); }
   float hgt=cl(fb/L,0,1);v3 cb=combD(p);cb=sub(cb,mul(n,dot(cb,n)));v3 q=sub(sub(p,mul(n,fb)),mul(cb,hgt*hgt*L*1.15f)); float FQ=ST==1?.62f:1.f;float cp=noise(mul(q,24*FQ)),f=.52f*noise(mul(q,150*FQ))+.30f*noise(mul(q,70*FQ))+.18f*noise(mul(q,300*FQ)); float al_=ss(hgt*(.80f-.35f*cp)+.12f,hgt*(.80f-.35f*cp)+.27f,f);
   float st=fmaxf(L*.052f,.0009f); if(al_>.01f){ al_*=.48f; v3 tg=norm(add(mul(n,.55f),mul(cb,.9f)));v3 al=furCol(q,n);al=mul(al,.55f+.95f*noise(mul(q,120)));al=mix3(al,mul(V(.62f,.58f,.55f),.55f),ss(.72f,1.0f,hgt)*.28f*cp); float occ=.22f+.78f*hgt;
     float tl=dot(tg,LK),tr=dot(tg,LR);float dk=sqrtf(cl(1-tl*tl,0,1))*cl(.28f+.85f*dot(n,LK),0,1)*sh,dr=sqrtf(cl(1-tr*tr,0,1))*cl(.35f+.8f*dot(n,LR),0,1); v3 hh=norm(add(LK,view)),h2=norm(add(LR,view));float s1=powf(sqrtf(cl(1-dot(tg,hh)*dot(tg,hh),0,1)),70)*cl(dot(n,LK)+.25f,0,1)*sh,s2=powf(sqrtf(cl(1-dot(tg,h2)*dot(tg,h2),0,1)),40)*cl(dot(n,LR)+.3f,0,1);
     v3 c=mulv(al,add(mul(CK,dk),add(mul(CR,dr),add(mul(CF,(.5f+.5f*dot(n,LF))*a),mul(CA,(.6f+.4f*n.y)*a)))));c=mul(c,occ);c=add(c,add(mul(CK,s1*.055f*occ),mul(CR,s2*.075f*occ))); acc=add(acc,mul(c,al_*T));T*=1-al_;if(T<.02f)return acc; }
   t+=st;continue; }
  t+=fmaxf(d*.82f,.0012f); }
 COV=1-T;return add(acc,mul(bg,T));}
static int W,H; static float*IMG;static unsigned char*MSK; static v3 RO,FW,RT,UP; static float FOV; static int nxt; static pthread_mutex_t mx=PTHREAD_MUTEX_INITIALIZER; static int AA=2;
static void*work(void*u){for(;;){pthread_mutex_lock(&mx);int y=nxt++;pthread_mutex_unlock(&mx);if(y>=H)return 0;for(int x=0;x<W;x++){float cv=0;v3 c=V(0,0,0);for(int s=0;s<AA*AA;s++){float X=(x+(s%AA+.5f)/AA-W*.5f)/H*2,Y=-(y+(s/AA+.5f)/AA-H*.5f)/H*2;v3 rd=norm(add(FW,add(mul(RT,X*FOV),mul(UP,Y*FOV))));float g=len(V(X*.8f+.05f,Y*.9f-.05f,0));v3 bg=ST==1?mix3(V(.42f,.62f,.30f),V(.16f,.32f,.13f),ss(.1f,1.3f,g)):mix3(V(.17f,.17f,.19f),V(.025f,.027f,.036f),ss(.05f,1.15f,g));v3 k=trace(RO,rd,bg);cv+=COV;k=V(fminf(k.x,6),fminf(k.y,6),fminf(k.z,6));c=add(c,k);}c=mul(c,1.f/(AA*AA));MSK[y*W+x]=cl(cv/(AA*AA),0,1)*255;float*o=IMG+(y*W+x)*3;o[0]=c.x;o[1]=c.y;o[2]=c.z;}}}
static float tm(float x){x*=1.05f;x=(x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f);return powf(cl(x,0,1),1/2.2f);}
int main(int n,char**v){ST=atoi(v[1]);W=atoi(v[2]);H=atoi(v[3]);if(n>5)AA=atoi(v[5]);HS=ST==1?1.42f:1.0f;BW=ST==1?1.05f:1.0f;
 float yaw=.72f;v3 tg=V(-.02f,ST==1?1.20f:1.13f,0);RO=add(tg,mul(norm(V(sinf(yaw),.12f,cosf(yaw))),6.2f));FW=norm(sub(tg,RO));RT=norm(cross(FW,V(0,1,0)));UP=cross(RT,FW);FOV=ST==1?.222f:.208f;
 LK=norm(V(.75f,.95f,.62f));LR=norm(V(-.75f,.45f,-.62f));LF=norm(V(-.2f,.25f,1));
 if(ST==1){CK=V(2.9f,2.55f,2.0f);CR=V(1.5f,1.5f,2.6f);CF=V(.34f,.36f,.52f);CA=V(.26f,.28f,.38f);}else{CK=V(3.3f,2.65f,1.9f);CR=V(1.6f,2.4f,4.2f);CF=V(.15f,.18f,.27f);CA=V(.10f,.12f,.16f);}
 IMG=malloc(W*H*12);MSK=malloc(W*H);pthread_t t[8];int N=4;for(int i=0;i<N;i++)pthread_create(t+i,0,work,0);for(int i=0;i<N;i++)pthread_join(t[i],0);FILE*f=fopen(v[4],"wb");fprintf(f,"P6 %d %d 255\n",W,H);for(int i=0;i<W*H*3;i++)fputc((int)(tm(IMG[i])*255+.5f),f);fclose(f);char nm[300];sprintf(nm,"%s.pgm",v[4]);f=fopen(nm,"wb");fprintf(f,"P5 %d %d 255\n",W,H);fwrite(MSK,1,W*H,f);fclose(f);}
