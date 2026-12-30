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

#include <stdio.h>
static float seg3(v3 p,v3 a,v3 b){v3 u=sub(b,a);float t=cl(dot(sub(p,a),u)/dot(u,u),0,1);return len(sub(p,add(a,mul(u,t))));}
static float tria(v3 p,v3 a,v3 b,v3 c){v3 ba=sub(b,a),pa=sub(p,a),cb=sub(c,b),pb=sub(p,b),ac=sub(a,c),pc=sub(p,c),n=cross(ba,ac);
 float s=(dot(cross(ba,n),pa)>0?1:-1)+(dot(cross(cb,n),pb)>0?1:-1)+(dot(cross(ac,n),pc)>0?1:-1);
 if(s<2){return fminf(fminf(seg3(p,a,b),seg3(p,b,c)),seg3(p,c,a));}return fabsf(dot(n,pa))/len(n);}
static v3 zz(v3 p){p.z=fabsf(p.z);return p;}
static const v3 WR={-.36f,1.30f,.34f},WE={-.62f,2.12f,.80f},WT={-.86f,2.72f,1.62f},W1={-.80f,1.62f,1.62f},W2={-.66f,1.12f,1.02f};
static const v3 T0={-.46f,.42f,0},T1={-1.02f,.20f,.10f},T2={-1.52f,.20f,.42f},T3={-1.80f,.34f,.86f},T4={-1.84f,.62f,1.22f};
static float testaD(v3 q){v3 p=zz(q);float d=ell(p,V(.32f,1.98f,0),V(.56f,.50f,.53f));d=smin(d,ell(p,V(.88f,1.80f,0),V(.38f,.27f,.36f)),.10f);d=smin(d,ell(p,V(.80f,1.60f,0),V(.30f,.15f,.27f)),.06f);
 // sorriso, narici, guance
 float b=fmaxf(fabsf(p.y-(1.655f+.10f*ss(.18f,.38f,p.z)+.04f*ss(.9f,.7f,p.x)))-.012f,.62f-p.x);d=smax(d,-(b-.006f),.016f);d=smax(d,-(ell(p,V(1.17f,1.92f,.12f),V(.05f,.035f,.035f))),.015f);d=smin(d,ell(p,V(.52f,1.78f,.36f),V(.17f,.14f,.13f)),.08f);
 d=smin(d,cone(p,V(.80f,2.225f,.10f),V(.66f,2.27f,.40f),.045f,.030f),.03f);return d;}
static float corpoD(v3 p){v3 q=zz(p);float d=ell(p,V(.02f,.84f,0),V(.62f,.74f,.60f));d=smin(d,cone(p,V(.10f,1.35f,0),V(.24f,1.62f,0),.40f,.34f),.12f);
 d=smin(d,ell(q,V(.18f,.34f,.46f),V(.40f,.33f,.24f)),.06f);d=smin(d,ell(q,V(.58f,.16f,.46f),V(.30f,.165f,.19f)),.05f);return d;}
static float bracD(v3 p){v3 q=zz(p);if(p.z>0){float d=smin(cone(p,V(.24f,1.26f,.46f),V(.50f,1.02f,.70f),.15f,.125f),cone(p,V(.50f,1.02f,.70f),V(.80f,1.24f,.60f),.125f,.10f),.05f);d=smin(d,ell(p,V(.86f,1.30f,.58f),V(.135f,.125f,.13f)),.04f);d=smin(d,cone(p,V(.84f,1.38f,.54f),V(.82f,1.62f,.52f),.062f,.052f),.025f);for(int k=0;k<4;k++)d=smin(d,cone(p,V(.95f,1.385f-.058f*k,.66f),V(.99f,1.38f-.058f*k,.50f),.036f,.034f),.012f);return d;}float d=smin(cone(q,V(.24f,1.26f,.46f),V(.44f,.98f,.66f),.15f,.12f),cone(q,V(.44f,.98f,.66f),V(.74f,1.05f,.48f),.12f,.095f),.05f);d=smin(d,ell(q,V(.80f,1.08f,.44f),V(.11f,.10f,.11f)),.04f);for(int k=0;k<3;k++)d=smin(d,cone(q,V(.84f,1.10f-.055f*k+.03f,.42f),V(.93f,1.12f-.06f*k+.03f,.33f),.040f,.034f),.02f);return d;}
static float codaD(v3 p){float t=cone(p,T0,T1,.30f,.22f);t=smin(t,cone(p,T1,T2,.22f,.155f),.06f);t=smin(t,cone(p,T2,T3,.155f,.09f),.05f);return smin(t,cone(p,T3,T4,.09f,.05f),.04f);}
static float pelle(v3 p){float d=smin(corpoD(p),testaD(p),.05f);d=smin(d,bracD(p),.035f);return smin(d,codaD(p),.09f);}
static float corna(v3 p){v3 q=zz(p);float d=cone(q,V(.24f,2.36f,.24f),V(.06f,2.84f,.33f),.115f,.012f);for(int i=0;i<5;i++){float a=.55f+i*.42f;v3 c=V(.02f-.62f*sinf(a+.35f),.86f+.74f*cosf(a+.05f)*1.0f,0);if(i<4)d=fminf(d,cone(p,c,add(c,V(-.20f,.10f+.05f*(2-i),0)),.095f,.010f));}
 d=fminf(d,cone(p,add(T1,V(0,.16f,0)),add(T1,V(-.12f,.36f,.03f)),.08f,.01f));d=fminf(d,cone(p,add(T2,V(0,.10f,0)),add(T2,V(-.09f,.27f,.08f)),.06f,.01f));
 v3 k=sub(p,V(-1.85f,.78f,1.38f));k=V(k.x,.80f*k.y+.60f*k.z,-.60f*k.y+.80f*k.z);float h=ell(V(k.x*2.0f,k.y,k.z*(1+k.y*1.6f)),V(0,-.02f,0),V(.12f,.25f,.17f));return fminf(d,h*.45f);}
static float artigli(v3 p){v3 q=zz(p);float d=1e9f;for(int k=0;k<3;k++)d=fminf(d,cone(q,V(.80f-.03f*fabsf(k-1.f),.10f,.46f+(k-1)*.12f),V(.96f-.03f*fabsf(k-1.f),.05f,.46f+(k-1)*.14f),.052f,.008f));return fminf(d,cone(q,V(1.02f,1.68f,.24f),V(1.04f,1.55f,.25f),.040f,.005f));}
static float lenti(v3 p){v3 q=zz(p);v3 k=sub(q,V(.905f,2.03f,.235f));float c=cosf(.42f),s=sinf(.42f);v3 r=V(c*k.x+s*k.z,k.y,-s*k.x+c*k.z);float sh=ell(V(0,r.y*(r.y>0?1.35f:1),r.z),V(0,0,0),V(1,.195f,.215f));return fmaxf(sh,fabsf(r.x+.25f*(r.y*r.y+r.z*r.z))-.020f)-.012f;}
static float montatura(v3 p){v3 q=zz(p);v3 k=sub(q,V(.905f,2.03f,.235f));float c=cosf(.42f),s=sinf(.42f);v3 r=V(c*k.x+s*k.z,k.y,-s*k.x+c*k.z);float sh=ell(V(0,r.y*(r.y>0?1.35f:1),r.z),V(0,0,0),V(1,.195f,.215f));float x=r.x+.25f*(r.y*r.y+r.z*r.z);float d=sqrtf(sh*sh+x*x)-.030f;
 d=smin(d,cone(q,V(.965f,2.12f,0),V(.935f,2.115f,.09f),.030f,.030f),.02f);return smin(d,cone(q,V(.80f,2.10f,.44f),V(.18f,2.06f,.575f),.032f,.026f),.02f);}
static float ali(v3 p){v3 q=zz(p);float o=cone(q,WR,WE,.085f,.055f);o=smin(o,cone(q,WE,WT,.055f,.018f),.03f);o=smin(o,cone(q,WE,W1,.045f,.016f),.03f);o=smin(o,cone(q,WE,W2,.045f,.018f),.03f);
 float m=fminf(tria(q,WE,WT,W1),fminf(tria(q,WE,W1,W2),tria(q,WR,WE,W2)))-.036f;v3 s1=add(mul(add(WT,W1),.5f),V(-.02f,-.10f,.42f)),s2=add(mul(add(W1,W2),.5f),V(0,-.42f,.18f));m=smax(m,-(len(sub(q,s1))-.52f),.02f);m=smax(m,-(len(sub(q,s2))-.44f),.02f);return smin(o,m,.03f);}
static float uovo(v3 p){v3 k=sub(p,V(.98f,1.06f,0));k=V(k.x,k.y*.98f+.17f*k.z,k.z*.98f-.17f*k.y);return ell(V(k.x*(1+k.y*.7f),k.y,k.z*(1+k.y*.7f)),V(0,0,0),V(.20f,.27f,.21f))*.8f;}
static float (*const F[7])(v3)={pelle,corna,artigli,lenti,montatura,ali,uovo};
static float tutti(v3 p){float d=1e9f;for(int i=0;i<6;i++)d=fminf(d,F[i](p));return fminf(d,p.y);}
typedef struct{v3 p,n,c;float ao,fl;v3 cb;int b1,b2;float w;int mat;}vtx;static vtx*VV;static int NV=0;static unsigned*TT;static int NT=0;
static v3 gr(float(*f)(v3),v3 p,float e){return norm(V(f(add(p,V(e,0,0)))-f(sub(p,V(e,0,0))),f(add(p,V(0,e,0)))-f(sub(p,V(0,e,0))),f(add(p,V(0,0,e)))-f(sub(p,V(0,0,e)))));}
static float aoc(v3 p,v3 n){float o=0,s=1;for(int i=1;i<=6;i++){float h=.05f*i;o+=fmaxf(0,h-tutti(add(p,mul(n,h))))*s;s*=.8f;}return cl(1-1.35f*o,.18f,1);}
static v3 col(int k,v3 p,v3 n){v3 q=zz(p);float f=fbm(mul(p,5));
 if(k==0){v3 g=mix3(V(.035f,.19f,.045f),V(.075f,.36f,.075f),ss(-.4f,.8f,n.y+.5f*(f-.5f)));if(testaD(p)<corpoD(p))g=mul(g,1.12f);float b=ss(.02f,.09f,.40f-len(V((p.y-.80f)*.62f,0,p.z))-.0f)*ss(.12f,.28f,p.x)*ss(1.42f,1.34f,p.y);if(corpoD(p)>.05f)b=0;v3 pa=V(.78f,.66f,.27f);float st=ss(.10f,.03f,fabsf(fmodf(p.y+.06f*q.z*q.z*4+5,.20f)-.10f));pa=mul(pa,1-.38f*st);g=mix3(g,pa,b);
  if(len(sub(q,V(.60f,1.80f,.47f)))<.12f)g=mix3(g,V(.62f,.26f,.12f),.55f*ss(.12f,.05f,len(sub(q,V(.60f,1.80f,.47f)))));if(cone(q,V(.80f,2.225f,.10f),V(.66f,2.27f,.40f),.045f,.030f)<.02f)g=V(.02f,.10f,.035f);if(fabsf(p.y-(1.655f+.10f*ss(.18f,.38f,q.z)+.04f*ss(.9f,.7f,p.x)))<.020f&&p.x>.62f&&testaD(p)<.03f)g=mul(g,.25f);return g;}
 if(k==1)return mix3(V(.80f,.36f,.05f),V(.95f,.66f,.22f),ss(0,1,f*1.4f));if(k==2)return V(.86f,.80f,.66f);if(k==3)return V(.012f,.010f,.035f);if(k==4)return V(.010f,.010f,.012f);
 if(k==5){float o=fminf(fminf(cone(q,WR,WE,.085f,.055f),cone(q,WE,WT,.055f,.018f)),fminf(cone(q,WE,W1,.045f,.016f),cone(q,WE,W2,.045f,.018f)));return mix3(V(.030f,.17f,.045f),V(.13f,.42f,.09f),ss(.0f,.05f,o));}
 return mix3(V(.24f,.06f,.55f),V(.50f,.17f,.75f),ss(.8f,1.3f,p.y));}
static void osso(vtx*v,int k){v3 p=v->p;int b=0,c=0;float w=1;if(k==5){b=p.z>0?7:8;}else if(k==1){b=p.y>2.2f?1:p.x<-1.5f?6:p.x<-.85f?5:0;}else if(k==2){b=p.y>1.f?1:0;}else if(k==3||k==4)b=1;else if(k==6)b=0;
 else{float t=testaD(p),k0=corpoD(p),a=bracD(p),co=codaD(p),m=fminf(fminf(t,k0),fminf(a,co));if(m==t){b=1;c=0;w=1-.5f*ss(.16f,0,k0-t);}else if(m==a){b=p.z>0?3:4;c=0;w=1-.5f*ss(.12f,0,k0-a);}else if(m==co){b=p.x<-1.5f?6:5;c=p.x<-1.5f?5:0;w=p.x<-1.5f?1-.5f*ss(-1.7f,-1.5f,p.x):1-.5f*ss(.16f,0,k0-co);}else{b=0;c=t<fminf(a,co)?1:a<co?(p.z>0?3:4):5;w=1-.5f*ss(.16f,0,fminf(t,fminf(a,co))-k0);}}
 v->b1=b;v->b2=c;v->w=w;}
static void maglia(int k,int mat,float h,v3 lo,v3 hi){float(*f)(v3)=F[k];int X=(hi.x-lo.x)/h+2,Y=(hi.y-lo.y)/h+2,Z=(hi.z-lo.z)/h+2;float*g=malloc(sizeof(float)*X*Y*Z);int*id=malloc(sizeof(int)*X*Y*Z);
#define G(i,j,k) g[((k)*Y+(j))*X+(i)]
#define ID(i,j,k) id[((k)*Y+(j))*X+(i)]
 #pragma omp parallel for
 for(int c=0;c<Z;c++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++)G(i,j,c)=f(V(lo.x+i*h,lo.y+j*h,lo.z+c*h));
 int v0=NV,t0=NT;for(int c=0;c<Z-1;c++)for(int j=0;j<Y-1;j++)for(int i=0;i<X-1;i++){ID(i,j,c)=-1;int in=0,n=0;float d[8];v3 a=V(0,0,0);for(int q=0;q<8;q++){d[q]=G(i+(q&1),j+((q>>1)&1),c+(q>>2));in+=d[q]<0;}if(!in||in==8)continue;
  for(int q=0;q<8;q++)for(int x=0;x<3;x++){int o=q^(1<<x);if(o<q||(d[q]<0)==(d[o]<0))continue;float t=d[q]/(d[q]-d[o]);v3 P=V(q&1,(q>>1)&1,q>>2),Q=V(o&1,(o>>1)&1,o>>2);a=add(a,add(P,mul(sub(Q,P),t)));n++;}a=mul(a,1.f/n);VV[NV].p=V(lo.x+(i+a.x)*h,lo.y+(j+a.y)*h,lo.z+(c+a.z)*h);ID(i,j,c)=NV++;}
 for(int q=v0;q<NV;q++){vtx*v=VV+q;for(int it=0;it<3;it++){v3 n=gr(f,v->p,h*.3f);float d=cl(f(v->p),-h*.4f,h*.4f);v->p=sub(v->p,mul(n,d));}v->n=gr(f,v->p,k?.005f:.012f);v->mat=mat;v->ao=aoc(v->p,v->n);v->c=col(k,v->p,v->n);v->fl=k?0:.030f;v3 cb=V(-.6f,-.6f,0);v->cb=norm(sub(cb,mul(v->n,dot(cb,v->n))));osso(v,k);}
 for(int c=1;c<Z-1;c++)for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++)for(int x=0;x<3;x++){float A=G(i,j,c),B=G(i+(x==0),j+(x==1),c+(x==2));if((A<0)==(B<0))continue;int a,b,e,d;if(x==0){a=ID(i,j-1,c-1);b=ID(i,j,c-1);e=ID(i,j,c);d=ID(i,j-1,c);}else if(x==1){a=ID(i-1,j,c-1);b=ID(i-1,j,c);e=ID(i,j,c);d=ID(i,j,c-1);}else{a=ID(i-1,j-1,c);b=ID(i,j-1,c);e=ID(i,j,c);d=ID(i-1,j,c);}if(a<0||b<0||e<0||d<0)continue;
  if(k){int q4[4]={a,b,e,d};float mx=-1e9f;for(int q=0;q<4;q++)mx=fmaxf(mx,pelle(VV[q4[q]].p));if(mx<-.02f)continue;}unsigned T[6]={a,b,e,a,e,d};if(A>0){unsigned y=T[1];T[1]=T[2];T[2]=y;y=T[4];T[4]=T[5];T[5]=y;}memcpy(TT+NT*3,T,sizeof T);NT+=2;}
 free(g);free(id);fprintf(stderr,"parte %d: %d triangoli\n",k,NT-t0);}
int main(int n,char**v){float g=n>2?atof(v[2]):1;VV=malloc(sizeof(vtx)*400000);TT=malloc(12*800000);
 maglia(0,0,.050f*g,V(-2.2f,-.05f,-1.1f),V(1.4f,2.65f,1.5f));maglia(1,10,.040f*g,V(-2.2f,0,-.6f),V(.6f,3.0f,1.8f));maglia(2,5,.022f*g,V(.6f,-.02f,-.75f),V(1.2f,1.8f,.75f));maglia(3,11,.026f*g,V(.65f,1.75f,-.6f),V(1.1f,2.3f,.6f));maglia(4,6,.022f*g,V(.1f,1.75f,-.7f),V(1.1f,2.3f,.7f));maglia(5,3,.034f*g,V(-1.1f,.8f,-1.85f),V(-.2f,2.9f,1.85f));
 FILE*f=fopen(v[1],"wb");int hd[2]={NV,NT*3};fwrite(hd,4,2,f);for(int i=0;i<NV;i++){vtx*a=VV+i;short P[4]={a->p.x*10000,a->p.y*10000,a->p.z*10000,cl(a->fl,0,.2f)*100000};fwrite(P,2,4,f);signed char N[4]={a->n.x*127,a->n.y*127,a->n.z*127,0},C[4]={a->cb.x*127,a->cb.y*127,a->cb.z*127,0};fwrite(N,1,4,f);fwrite(C,1,4,f);unsigned char K[4]={255*powf(cl(a->c.x,0,1),.4545f),255*powf(cl(a->c.y,0,1),.4545f),255*powf(cl(a->c.z,0,1),.4545f),255*a->ao};fwrite(K,1,4,f);unsigned char B[4]={a->b1,a->b2,255*a->w,a->mat};fwrite(B,1,4,f);}
 for(int i=0;i<NT*3;i++){unsigned short q=TT[i];fwrite(&q,2,1,f);}fclose(f);fprintf(stderr,"TOTALE %d vertici %d triangoli\n",NV,NT);}
