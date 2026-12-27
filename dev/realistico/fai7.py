# ESPORTA IL LUPO IN 3D VERO: una maglia per materiale, colori e ombre cotte nei vertici, ossa per muoverlo
s=open('lupo5.c').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:90]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
r("#define M(D,I) {float _d=D;if(_d<d){d=_d;*m=I;}}","static __thread int MF=-1;\n#define M(D,I) if(MF<0||MF==(I)){float _d=D;if(_d<d){d=_d;*m=I;}}")
r("i==4?.021f:.018f,.004f),TOOTH)","i==4?.021f:.018f,.004f),(MF==60||MF==TOOTH)?60:TOOTH)")
i=s.index("int main(int n,char**v)")
s=s[:i]+r'''
typedef struct{v3 p,n,c;float ao,fl;v3 cb;int b1,b2;float w;int mat;}vtx;
static vtx*VV;static int NV=0;static unsigned*TT;static int NT=0;
static float campo_(v3 p){int m;if(MF==-2)return furB(p);NOG=1;float d=hard(p,&m);NOG=0;return d;}
static v3 gr_(v3 p,float e){return norm(V(campo_(add(p,V(e,0,0)))-campo_(sub(p,V(e,0,0))),campo_(add(p,V(0,e,0)))-campo_(sub(p,V(0,e,0))),campo_(add(p,V(0,0,e)))-campo_(sub(p,V(0,0,e)))));}
// distanza da ogni osso
static float osso(int b,v3 p){ v3 q=toHead(p);q.z=fabsf(q.z);
 if(b==0)return torso(p); if(b==1){v3 jq=toJaw(q);(void)jq;return HS*fminf(ell(q,V(.40f,1.93f,0),V(.22f,.20f,.18f)),fminf(cone(q,V(.50f,1.86f,0),V(.80f,1.795f,0),.112f,.064f),cone(q,V(.315f,1.975f,.118f),V(.175f,2.285f,.225f),.102f,.03f)));}
 if(b==2){v3 j=toJaw(q);return HS*cone(j,V(.46f,1.70f,0),V(.715f,1.612f,0),.05f,.05f);}
 if(b>=3&&b<9){int i=(b-3)/3,k=(b-3)%3;v3 S=V(.02f,1.52f,(i?-1:1)*.38f*BW),E=EL[i],H=HA[i];if(k==0)return cone(p,S,E,.13f,.088f);if(k==1)return cone(p,E,H,.105f,.062f);return len(sub(p,add(H,V(.10f,-.06f,0))))-.11f;}
 if(b>=9&&b<15){int i=(b-9)/3,k=(b-9)%3;v3*L=LG[i];if(k==0)return cone(p,L[0],L[1],.165f,.11f);if(k==1)return cone(p,L[1],L[2],.10f,.055f);return fminf(cone(p,L[2],L[3],.05f,.055f),ell(p,add(L[4],V(.05f,0,0)),V(.17f,.06f,.09f)));}
 v3 A=V(-.26f,.90f,0),B=V(-.52f,.86f,.02f),C=V(-.80f,.74f,.05f),D=V(-1.0f,.52f,.08f);return b==15?cone(p,A,B,.06f,.105f):b==16?cone(p,B,C,.115f,.12f):cone(p,C,D,.12f,.03f);}
static const int VIC[18][6]={{1,3,6,9,12,15},{0,2,-1},{1,0,-1},{0,4,-1},{3,5,-1},{4,-1},{0,7,-1},{6,8,-1},{7,-1},{0,10,12,-1},{9,11,-1},{10,-1},{0,13,9,-1},{12,14,-1},{13,-1},{0,16,-1},{15,17,-1},{16,-1}};
static void pesi(vtx*v,int fix){ if(fix>=0){v->b1=v->b2=fix;v->w=1;return;} float bd=1e9f;int b=0;for(int k=0;k<18;k++){float d=osso(k,v->p);if(d<bd){bd=d;b=k;}} float sd=1e9f;int c=b;for(int k=0;k<6&&VIC[b][k]>=0;k++){float d=osso(VIC[b][k],v->p);if(d<sd){sd=d;c=VIC[b][k];}} v->b1=b;v->b2=c;v->w=1-.5f*ss(.13f,0,sd-bd);}
static float aoc(v3 p,v3 n){float o=0,s=1;for(int i=1;i<=6;i++){float h=.045f*i;NOG=1;int m;int f=MF;MF=-1;float d=fminf(hard(add(p,mul(n,h)),&m),furB(add(p,mul(n,h))));MF=f;NOG=0;o+=fmaxf(0,h-d)*s;s*=.8f;}return cl(1-1.5f*o,.15f,1);}
extern float GQ;static void maglia(int mf,int mat,int fix,float h,v3 lo,v3 hi,float gonfia,v3 col){ h*=GQ; MF=mf;int X=(hi.x-lo.x)/h+2,Y=(hi.y-lo.y)/h+2,Z=(hi.z-lo.z)/h+2;float*g=malloc(sizeof(float)*X*Y*Z);int*id=malloc(sizeof(int)*X*Y*Z);
#define G(i,j,k) g[((k)*Y+(j))*X+(i)]
#define ID(i,j,k) id[((k)*Y+(j))*X+(i)]
 #pragma omp parallel for
 for(int k=0;k<Z;k++){MF=mf;for(int j=0;j<Y;j++)for(int i=0;i<X;i++)G(i,j,k)=campo_(V(lo.x+i*h,lo.y+j*h,lo.z+k*h))-gonfia;}
 int v0=NV;for(int k=0;k<Z-1;k++)for(int j=0;j<Y-1;j++)for(int i=0;i<X-1;i++){ID(i,j,k)=-1;int in=0;v3 a=V(0,0,0);int n=0;float c[8];for(int q=0;q<8;q++){c[q]=G(i+(q&1),j+((q>>1)&1),k+(q>>2));in+=c[q]<0;}if(in==0||in==8)continue;
  for(int q=0;q<8;q++)for(int ax=0;ax<3;ax++){int o=q^(1<<ax);if(o<q)continue;if((c[q]<0)==(c[o]<0))continue;float t=c[q]/(c[q]-c[o]);v3 P=V(q&1,(q>>1)&1,q>>2),Q=V(o&1,(o>>1)&1,o>>2);a=add(a,add(P,mul(sub(Q,P),t)));n++;}
  a=mul(a,1.f/n);v3 p=V(lo.x+(i+a.x)*h,lo.y+(j+a.y)*h,lo.z+(k+a.z)*h);vtx*v=VV+NV;v->p=p;ID(i,j,k)=NV++;}
 for(int q=v0;q<NV;q++){vtx*v=VV+q;MF=mf;for(int it=0;it<3;it++){v3 n=gr_(v->p,h*.3f);float d=campo_(v->p)-gonfia;d=cl(d,-h*.4f,h*.4f);v->p=sub(v->p,mul(n,d));}v->n=gr_(v->p,mf==-2?.012f:.006f);v->mat=mat;v->ao=aoc(v->p,v->n);v->fl=0;v->cb=V(1,0,0);if(mf==-2){v->c=furCol(v->p,v->n);v->fl=furT(v->p);v3 cb=combD(v->p);v->cb=norm(sub(cb,mul(v->n,dot(cb,v->n))));}else v->c=col;pesi(v,fix);}
 int t0=NT;(void)t0;
 for(int k=1;k<Z-1;k++)for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++)for(int ax=0;ax<3;ax++){int i2=i+(ax==0),j2=j+(ax==1),k2=k+(ax==2);if(i2>=X||j2>=Y||k2>=Z)continue;float A=G(i,j,k),B=G(i2,j2,k2);if((A<0)==(B<0))continue;int a,b,c,d;
  if(ax==0){a=ID(i,j-1,k-1);b=ID(i,j,k-1);c=ID(i,j,k);d=ID(i,j-1,k);}else if(ax==1){a=ID(i-1,j,k-1);b=ID(i-1,j,k);c=ID(i,j,k);d=ID(i,j,k-1);}else{a=ID(i-1,j-1,k);b=ID(i,j-1,k);c=ID(i,j,k);d=ID(i-1,j,k);}
  if(a<0||b<0||c<0||d<0)continue;
  // via quello che resta nascosto dentro il corpo o sotto i vestiti
  if(mf!=-2){float mx=-1e9f;int q4[4]={a,b,c,d};for(int q=0;q<4;q++)mx=fmaxf(mx,furB(VV[q4[q]].p));if(mx<-.012f)continue;}else{int q4[4]={a,b,c,d};float mx=-1e9f;int sv=MF;for(int q=0;q<4;q++){float w=1e9f;v3 P=VV[q4[q]].p;w=fminf(vestD(P),fminf(pantsD(P),bandD(P)));mx=fmaxf(mx,w);}MF=sv;if(mx<-.02f)continue;}
  unsigned T[6]={a,b,c,a,c,d};if(A>0){unsigned x=T[1];T[1]=T[2];T[2]=x;x=T[4];T[4]=T[5];T[5]=x;}memcpy(TT+NT*3,T,sizeof T);NT+=2;}
 free(g);free(id);fprintf(stderr,"mat %d: vertici %d, triangoli %d\n",mf,NV-v0,NT-t0);}
float GQ=1;
int main(int n,char**v){if(n>2)GQ=atof(v[2]);ST=1;HS=1.60f;BW=1.04f;SPR=1;posa(0,0);JAW=.10f;PITCH=0;LEAN=0;BOB=0;TS=0;dettagli();VV=malloc(sizeof(vtx)*400000);TT=malloc(12*800000);
 v3 lo=V(-1.15f,-.02f,-.85f),hi=V(1.45f,2.85f,.85f);v3 tl=V(.45f,1.45f,-.35f),th=V(1.35f,2.2f,.35f);
 maglia(-2,0,-1,.043f,lo,hi,.004f,V(0,0,0));
 maglia(SCARF,1,0,.034f,V(-.55f,1.0f,-.65f),V(.85f,2.05f,.65f),.006f,V(.55f,.020f,.026f));
 maglia(VEST,2,0,.040f,V(-.5f,.85f,-.6f),V(.6f,1.7f,.6f),.012f,V(.50f,.25f,.040f));
 maglia(PANTS,3,-1,.040f,V(-.6f,.2f,-.6f),V(.6f,1.15f,.6f),.004f,V(.15f,.075f,.035f));
 maglia(BELT,3,0,.030f,V(-.5f,.85f,-.5f),V(.4f,1.1f,.5f),.006f,V(.05f,.026f,.014f)); maglia(BUCK,8,0,.018f,V(.1f,.85f,-.12f),V(.4f,1.1f,.12f),.004f,V(.70f,.45f,.12f));
 maglia(BAND,4,4,.030f,V(-.3f,.6f,.3f),V(.5f,1.4f,.8f),.004f,V(.70f,.62f,.50f));
 maglia(TOOTH,5,1,.013f,tl,th,.001f,V(.85f,.78f,.62f)); maglia(60,5,2,.013f,tl,th,.001f,V(.85f,.78f,.62f));
 maglia(TONGUE,6,2,.024f,tl,th,.002f,V(.60f,.11f,.12f)); maglia(MOUTH,6,2,.030f,tl,th,.0f,V(.13f,.015f,.018f)); maglia(NOSE,6,1,.018f,V(1.0f,1.7f,-.15f),V(1.45f,2.1f,.15f),.0f,V(.016f,.014f,.018f));
 maglia(EYE,7,1,.022f,V(.55f,1.85f,-.35f),V(.95f,2.25f,.35f),.0f,V(1,.6f,.05f));
 maglia(FING,9,5,.018f,V(.2f,.6f,.3f),V(.8f,1.1f,.8f),.0f,V(.035f,.060f,.23f)); maglia(FING,9,8,.018f,V(.2f,.7f,-.8f),V(.8f,1.2f,-.3f),.0f,V(.035f,.060f,.23f));
 maglia(CLAW,5,5,.011f,V(.3f,.55f,.3f),V(.85f,1.05f,.8f),.001f,V(.78f,.70f,.56f)); maglia(CLAW,5,8,.011f,V(.3f,.65f,-.8f),V(.85f,1.15f,-.3f),.001f,V(.78f,.70f,.56f));
 maglia(CLAW,5,11,.013f,V(.05f,-.01f,.1f),V(.45f,.2f,.42f),.001f,V(.78f,.70f,.56f)); maglia(CLAW,5,14,.013f,V(.05f,-.01f,-.42f),V(.45f,.2f,-.1f),.001f,V(.78f,.70f,.56f));
 // file: intestazione, vertici (28 byte), indici
 FILE*f=fopen(v[1],"wb");int hd[2]={NV,NT*3};fwrite(hd,4,2,f);
 for(int i=0;i<NV;i++){vtx*a=VV+i;short P[4]={a->p.x*10000,a->p.y*10000,a->p.z*10000,cl(a->fl,0,.2f)*100000};fwrite(P,2,4,f);signed char N[4]={a->n.x*127,a->n.y*127,a->n.z*127,0},C[4]={a->cb.x*127,a->cb.y*127,a->cb.z*127,0};fwrite(N,1,4,f);fwrite(C,1,4,f);unsigned char K[4]={255*powf(cl(a->c.x,0,1),.4545f),255*powf(cl(a->c.y,0,1),.4545f),255*powf(cl(a->c.z,0,1),.4545f),255*a->ao};fwrite(K,1,4,f);unsigned char B[4]={a->b1,a->b2,255*a->w,a->mat};fwrite(B,1,4,f);}
 for(int i=0;i<NT*3;i++){if(NV<65536){unsigned short q=TT[i];fwrite(&q,2,1,f);}else fwrite(TT+i,4,1,f);}fclose(f);
 for(int s=-1;s<2;s+=2){v3 c=frHead(V(.533f,1.912f,s*.086f));printf("occhio %f %f %f\n",c.x,c.y,c.z);}
 fprintf(stderr,"TOTALE vertici %d triangoli %d\n",NV,NT);}
'''
open('esporta.c','w').write(s)
