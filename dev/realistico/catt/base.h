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
static float tria(v3 p,v3 a,v3 b,v3 c){v3 ba=sub(b,a),pa=sub(p,a),cb=sub(c,b),pb=sub(p,b),ac=sub(a,c),pc=sub(p,c),n=cross(ba,ac);float s=(dot(cross(ba,n),pa)>0?1:-1)+(dot(cross(cb,n),pb)>0?1:-1)+(dot(cross(ac,n),pc)>0?1:-1);if(s<2)return fminf(fminf(seg3(p,a,b),seg3(p,b,c)),seg3(p,c,a));return fabsf(dot(n,pa))/len(n);}
// ================= LA CASSETTA DEGLI ATTREZZI: ogni cattivo è fatto di gruppi (materiale) e pezzi (forma, colore, osso) =================
enum{EL,CO,SK,TRI,LID,TOR,BOX};
typedef struct{int t;v3 a,b,c;float r1,r2,rag,az,ay;int bone,neg,hollow;v3 col;float k;}prim;
typedef struct{int mat;float h,fl,k,wob;int paint;prim p[90];int n;}grp;
static grp G_[14];static int NG=0,CG=0;static float W=1;static int BN=0;static v3 CL;static v3 E1,E0;static float SLIT=1,IRI=.52f,EMI=0,FWZ=.16f;static float LEVEL=1;
static float lin(int v){return powf(v/255.f,2.2f);}
static void col(int x){CL=V(lin(x>>16),lin((x>>8)&255),lin(x&255));}
static int gr_(int mat,float h,float k){grp*g=&G_[NG];memset(g,0,sizeof*g);g->mat=mat;g->h=h;g->k=k;CG=NG;return NG++;}
static void B(int b){BN=b;}
static prim*np(int t){grp*g=&G_[CG];if(g->n>=90){fprintf(stderr,"troppi pezzi\n");exit(1);}prim*p=&g->p[g->n++];memset(p,0,sizeof*p);p->t=t;p->bone=BN;p->col=CL;p->k=-1;return p;}
static int mb(int b){return b>=3&&b<6?b+3:b>=6&&b<9?b-3:b>=9&&b<12?b+3:b>=12&&b<15?b-3:b;}
static prim*mir(prim*p){int b=p->bone;prim*q=np(p->t);prim o=*(q-1);*q=o;q->a.z*=-1;q->b.z*=-1;q->c.z*=-1;if(q->t==EL||q->t==BOX||q->t==LID)q->b.z*=-1;q->ay*=-1;q->bone=mb(b);return q;}
static prim*el(float x,float y,float z,float a,float b,float c){prim*p=np(EL);p->a=V(x,y,z);p->b=V(a,b,c);return p;}
static void elm(float x,float y,float z,float a,float b,float c){mir(el(x,y,z,a,b,c));}
static prim*elr(float x,float y,float z,float a,float b,float c,float az){prim*p=el(x,y,z,a,b,c);p->az=az;return p;}
static prim*co(float x,float y,float z,float X,float Y,float Z,float r,float R){prim*p=np(CO);p->a=V(x,y,z);p->b=V(X,Y,Z);p->r1=r;p->r2=R;return p;}
static void com(float x,float y,float z,float X,float Y,float Z,float r,float R){mir(co(x,y,z,X,Y,Z,r,R));}
static prim*bx(float x,float y,float z,float a,float b,float c,float r){prim*p=np(BOX);p->a=V(x,y,z);p->b=V(a,b,c);p->r1=r;return p;}
static prim*to(float x,float y,float z,float R,float r,float az){prim*p=np(TOR);p->a=V(x,y,z);p->r1=R;p->r2=r;p->az=az;return p;}
static prim*tr(v3 a,v3 b,v3 c,float r){prim*p=np(TRI);p->a=a;p->b=b;p->c=c;p->r1=r;return p;}
// gonna/tunica: dall'alto (x0,y0, raggi ax,az) al basso (x1,y1, raggi bx,bz), orlo frastagliato, pieghe
static prim*sk(float x0,float y0,float ax,float az,float x1,float y1,float bx_,float bz,float rag,float pieghe){prim*p=np(SK);p->a=V(x0,y0,0);p->b=V(x1,y1,0);p->c=V(ax,az,bx_);p->r1=bz;p->rag=rag;p->r2=pieghe;return p;}
static float pd(const prim*q,v3 p){ switch(q->t){
 case EL:{v3 k=sub(p,q->a);if(q->az){float c=cosf(q->az),s=sinf(q->az);k=V(c*k.x+s*k.y,-s*k.x+c*k.y,k.z);}if(q->ay){float c=cosf(q->ay),s=sinf(q->ay);k=V(c*k.x+s*k.z,k.y,-s*k.x+c*k.z);}return ell(k,V(0,0,0),q->b);}
 case CO:return cone(p,q->a,q->b,q->r1,q->r2);
 case TRI:return tria(p,q->a,q->b,q->c)-q->r1;
 case TOR:{v3 k=sub(p,q->a);float c=cosf(q->az),s=sinf(q->az);k=V(c*k.x+s*k.y,-s*k.x+c*k.y,k.z);float r=sqrtf(k.x*k.x+k.z*k.z)-q->r1;return sqrtf(r*r+k.y*k.y)-q->r2;}
 case BOX:{v3 k=sub(p,q->a);if(q->az){float c=cosf(q->az),s=sinf(q->az);k=V(c*k.x+s*k.y,-s*k.x+c*k.y,k.z);}if(q->ay){float c=cosf(q->ay),s=sinf(q->ay);k=V(c*k.x+s*k.z,k.y,-s*k.x+c*k.z);}v3 d=V(fabsf(k.x)-q->b.x+q->r1,fabsf(k.y)-q->b.y+q->r1,fabsf(k.z)-q->b.z+q->r1);return fminf(fmaxf(d.x,fmaxf(d.y,d.z)),0)+len(V(fmaxf(d.x,0),fmaxf(d.y,0),fmaxf(d.z,0)))-q->r1;}
 case LID:{v3 k=sub(p,q->a);float s=len(k)-q->r1;return fmaxf(s,-(k.y*cosf(q->az)+k.x*.25f+(k.z*(q->a.z>0?1:-1))*sinf(q->az)-q->r2));}
 case SK:{float t=(q->a.y-p.y)/(q->a.y-q->b.y),u=cl(t,0,1);float cx=mixf(q->a.x,q->b.x,u),rx=mixf(q->c.x,q->c.z,u),rz=mixf(q->c.y,q->r1,u);float x=(p.x-cx),z=p.z,an=atan2f(z/rz,x/rx);float f=1+(q->r2>0?.055f*u*cosf(an*q->r2):0);float r=sqrtf(x*x/(rx*rx)+z*z/(rz*rz));float d=(r-f)*fminf(rx,rz);if(q->hollow)d=fabsf(d)-.052f;float orlo=q->b.y+(q->rag>0?q->rag*(.5f+.5f*cosf(an*9+1.3f)):0);d=smax(d,orlo-p.y,.03f);return smax(d,p.y-q->a.y,.05f)*.85f;}
 }return 9;}
static float gd(const grp*g,v3 p){float d=9;for(int i=0;i<g->n;i++){const prim*q=&g->p[i];float e=pd(q,p),k=q->k>=0?q->k:g->k;if(q->neg)d=smax(d,-e,k>0?k:.01f);else d=k>.001f?smin(d,e,k):fminf(d,e);}if(g->wob>0)d+=g->wob*(noise(mul(p,7))-.5f);return d;}
static float tutti(v3 p,int no){float d=p.y+.01f;for(int i=0;i<NG;i++)if(i!=no&&G_[i].mat!=17)d=fminf(d,gd(&G_[i],p));return d;}
typedef struct{v3 p,n,c;float ao,fl;v3 cb;int b1,b2;float w;int mat;}vtx;static vtx*VV;static int NV=0;static unsigned*TT;static int NT=0;
static v3 grad(const grp*g,v3 p,float e){return norm(V(gd(g,add(p,V(e,0,0)))-gd(g,sub(p,V(e,0,0))),gd(g,add(p,V(0,e,0)))-gd(g,sub(p,V(0,e,0))),gd(g,add(p,V(0,0,e)))-gd(g,sub(p,V(0,0,e)))));}
static float aoc(v3 p,v3 n){float o=0,s=1;for(int i=1;i<=6;i++){float h=.05f*i;o+=fmaxf(0,h-tutti(add(p,mul(n,h)),-1))*s;s*=.8f;}return cl(1-1.3f*o,.2f,1);}
static float stella(v3 p,float s,int seed){float X=floorf(atan2f(p.z,p.x)*3.2f),Y=floorf(p.y/s);float r=9;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){float a=(X+i+.5f+.5f*(hsh(X+i,Y+j,seed)-.5f))/3.2f,y=(Y+j+.5f+.5f*(hsh(X+i,Y+j,seed+1)-.5f))*s;float u=(atan2f(p.z,p.x)-a)*.5f,v=p.y-y;float q=powf(fabsf(u),.55f)+powf(fabsf(v),.55f);r=fminf(r,q);}return r;}
static v3 dipingi(int k,v3 p,v3 n,v3 c){v3 q=V(p.x,p.y,fabsf(p.z));float f=fbm(mul(p,5));c=mul(c,.86f+.30f*f);v3 oro=V(.80f,.52f,.10f);
 switch(k){case 1:{float r=stella(p,.26f,3);c=mix3(c,mul(c,2.2f),ss(1.1f,.15f,p.y)*.45f);(void)r;return c;}
 case 2:{if(p.x>0){float w=.05f+.16f*ss(1.05f,.1f,p.y);if(q.z<w)c=V(.012f,.010f,.016f);else if(q.z<w+.035f)c=oro;}if(p.y<.12f)c=oro;return c;}
 case 3:if(p.x>0&&q.z<.13f)return V(.72f,.68f,.60f);return c;
 case 4:if(dot(V(p.x+.05f,0,p.z),V(n.x,0,n.z))<0)return V(.34f,.012f,.03f);return c;
 case 5:{float s=ss(.012f,.006f,fabsf(q.z-.20f-.05f*sinf(p.y*9)))*ss(.2f,.5f,fabsf(sinf(p.y*45)))*(p.x>0);return mix3(c,V(.05f,.04f,.03f),s);}
 case 6:{float b=ss(.05f,.12f,p.x)*ss(.24f,.14f,q.z);v3 pa=mul(V(.62f,.66f,.26f),1-.4f*ss(.10f,.03f,fabsf(fmodf(p.y+5,.12f)-.06f)));return mix3(c,pa,b);}
 case 7:return mul(c,.45f+.75f*fabsf(sinf(atan2f(p.z,p.x)*22+2*f)));
 case 8:return mul(c,.40f+.80f*sqrtf(fabsf(sinf(p.y*3.14159f/.115f))));
 case 9:{float r=stella(p,.24f,9);(void)r;return mix3(c,V(.10f,.34f,.72f),ss(1.2f,0,p.y)*.65f);}
 case 10:return mul(c,.55f+.75f*fabsf(sinf(atan2f(p.z,p.x+.3f)*16+p.y*3+3*f)));
 case 11:if(p.x>.05f&&q.z<.24f&&p.y<1.45f)return V(.62f,.52f,.42f);return c;
 case 12:return mul(c,.6f+.6f*f);
 case 13:{float b=ss(.05f,.15f,p.x)*ss(.26f,.15f,q.z);return mix3(c,mul(V(.16f,.03f,.30f),1-.5f*ss(.10f,.03f,fabsf(fmodf(p.y+5,.13f)-.065f))),b);}
 }return c;}
static const int VIC[18][6]={{1,3,6,9,12,15},{0,2,-1},{1,0,-1},{0,4,-1},{3,5,-1},{4,-1},{0,7,-1},{6,8,-1},{7,-1},{0,10,12,-1},{9,11,-1},{10,-1},{0,13,9,-1},{12,14,-1},{13,-1},{0,16,-1},{15,17,-1},{16,-1}};
static void osso(vtx*v,const grp*g){float bd[18];v3 bc[18];for(int i=0;i<18;i++)bd[i]=9;float m=9,m2=9;v3 c1=V(1,1,1),c2=c1;for(int i=0;i<g->n;i++){const prim*q=&g->p[i];if(q->neg)continue;float e=pd(q,v->p);if(e<bd[q->bone]){bd[q->bone]=e;bc[q->bone]=q->col;}if(e<m){m2=m;c2=c1;m=e;c1=q->col;}else if(e<m2){m2=e;c2=q->col;}}
 v->c=mix3(c1,c2,.5f*ss(.035f,0,m2-m));int b=0;for(int i=0;i<18;i++)if(bd[i]<bd[b])b=i;int c=b;float s=9;for(int j=0;j<6&&VIC[b][j]>=0;j++)if(bd[VIC[b][j]]<s){s=bd[VIC[b][j]];c=VIC[b][j];}v->b1=b;v->b2=c;{int sp=(b==0&&(c==3||c==6))||(c==0&&(b==3||b==6));v->w=1-.5f*ss(sp?.055f:.13f,0,s-bd[b]);}}
static void maglia(int gi){grp*g=&G_[gi];float h=g->h*LEVEL;v3 lo=V(9,9,9),hi=V(-9,-9,-9);for(int i=0;i<g->n;i++){prim*q=&g->p[i];if(q->neg)continue;v3 a[3]={q->a,q->a,q->a};float r=.05f;if(q->t==EL||q->t==BOX)r=fmaxf(q->b.x,fmaxf(q->b.y,q->b.z))*(q->t==BOX?1.5f:1);else if(q->t==CO){a[1]=q->b;r=fmaxf(q->r1,q->r2);}else if(q->t==TRI){a[1]=q->b;a[2]=q->c;r=q->r1;}else if(q->t==TOR)r=q->r1+q->r2;else if(q->t==LID)r=q->r1;else{a[1]=q->b;r=fmaxf(fmaxf(q->c.x,q->c.y),fmaxf(q->c.z,q->r1))*1.1f;}for(int j=0;j<3;j++){lo.x=fminf(lo.x,a[j].x-r);lo.y=fminf(lo.y,q->t==SK?q->b.y-.05f:a[j].y-r);lo.z=fminf(lo.z,a[j].z-r);hi.x=fmaxf(hi.x,a[j].x+r);hi.y=fmaxf(hi.y,q->t==SK?q->a.y+.05f:a[j].y+r);hi.z=fmaxf(hi.z,a[j].z+r);}}
 lo=sub(lo,V(2*h,2*h,2*h));hi=add(hi,V(2*h,2*h,2*h));int X=(hi.x-lo.x)/h+2,Y=(hi.y-lo.y)/h+2,Z=(hi.z-lo.z)/h+2;float*D=malloc(sizeof(float)*X*Y*Z);int*id=malloc(sizeof(int)*X*Y*Z);
#define G(i,j,k) D[((k)*Y+(j))*X+(i)]
#define ID(i,j,k) id[((k)*Y+(j))*X+(i)]
 #pragma omp parallel for
 for(int c=0;c<Z;c++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++)G(i,j,c)=gd(g,V(lo.x+i*h,lo.y+j*h,lo.z+c*h));
 int v0=NV,t0=NT;for(int c=0;c<Z-1;c++)for(int j=0;j<Y-1;j++)for(int i=0;i<X-1;i++){ID(i,j,c)=-1;int in=0,n=0;float d[8];v3 a=V(0,0,0);for(int q=0;q<8;q++){d[q]=G(i+(q&1),j+((q>>1)&1),c+(q>>2));in+=d[q]<0;}if(!in||in==8)continue;
  for(int q=0;q<8;q++)for(int x=0;x<3;x++){int o=q^(1<<x);if(o<q||(d[q]<0)==(d[o]<0))continue;float t=d[q]/(d[q]-d[o]);v3 P=V(q&1,(q>>1)&1,q>>2),Q=V(o&1,(o>>1)&1,o>>2);a=add(a,add(P,mul(sub(Q,P),t)));n++;}a=mul(a,1.f/n);VV[NV].p=V(lo.x+(i+a.x)*h,lo.y+(j+a.y)*h,lo.z+(c+a.z)*h);ID(i,j,c)=NV++;}
 #pragma omp parallel for
 for(int q=v0;q<NV;q++){vtx*v=VV+q;for(int it=0;it<3;it++){v3 n=grad(g,v->p,h*.3f);float d=cl(gd(g,v->p),-h*.4f,h*.4f);v->p=sub(v->p,mul(n,d));}v->n=grad(g,v->p,.007f);v->mat=g->mat;v->ao=g->mat==17?1:aoc(v->p,v->n);osso(v,g);if(g->mat!=7&&g->mat!=17)v->c=dipingi(g->paint,v->p,v->n,v->c);v->fl=g->fl;v3 cb=V(-.25f,-1,0);v->cb=norm(sub(cb,mul(v->n,dot(cb,v->n))));}
 for(int c=1;c<Z-1;c++)for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++)for(int x=0;x<3;x++){float A=G(i,j,c),Bb=G(i+(x==0),j+(x==1),c+(x==2));if((A<0)==(Bb<0))continue;int a,b,e,d;if(x==0){a=ID(i,j-1,c-1);b=ID(i,j,c-1);e=ID(i,j,c);d=ID(i,j-1,c);}else if(x==1){a=ID(i-1,j,c-1);b=ID(i-1,j,c);e=ID(i,j,c);d=ID(i,j,c-1);}else{a=ID(i-1,j-1,c);b=ID(i,j-1,c);e=ID(i,j,c);d=ID(i-1,j,c);}if(a<0||b<0||e<0||d<0)continue;
  int q4[4]={a,b,e,d};float mx=-9;for(int q=0;q<4;q++)mx=fmaxf(mx,tutti(VV[q4[q]].p,gi));if(mx<-.035f)continue;unsigned T[6]={a,b,e,a,e,d};if(A>0){unsigned y=T[1];T[1]=T[2];T[2]=y;y=T[4];T[4]=T[5];T[5]=y;}memcpy(TT+NT*3,T,sizeof T);NT+=2;}
 free(D);free(id);}

// dove finisce la pelle guardando in faccia (x) o attorno alla veste (raggio): cosi bocche, labbra e decorazioni stanno appoggiate
static float XF=1.6f;static float faccia(int g,float y,float z){float x=XF;for(int i=0;i<200;i++){float d=gd(&G_[g],V(x,y,z));if(d<.004f)return x;x-=fmaxf(d*.7f,.004f);if(x<-.5f)break;}return .3f;}
static v3 attorno(int g,float y,float a){float r=1.4f;for(int i=0;i<200;i++){v3 p=V(r*cosf(a),y,r*sinf(a));float d=gd(&G_[g],p);if(d<.004f)return p;r-=fmaxf(d*.7f,.004f);if(r<.02f)break;}return V(.02f*cosf(a),y,.02f*sinf(a));}
