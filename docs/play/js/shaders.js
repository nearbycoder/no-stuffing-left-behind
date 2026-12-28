// All GLSL. Fabric detail is drawn into a texture array once, at load.
// GLSL leaves some maths undefined, and drivers disagree about what comes out: a
// power of a negative number is NaN on Vulkan and often 0 elsewhere. Every shader
// uses these instead, and tests/shaders.test.mjs keeps the bare ones out.
export const safe = `
float powr(float x,float y){return pow(max(x,0.),y);}
float ramp(float a,float b,float x){float w=b-a;if(abs(w)<1e-6)return step(b,x);float t=clamp((x-a)/w,0.,1.);return t*t*(3.-2.*t);}
vec2 unit(vec2 v){return v*inversesqrt(max(dot(v,v),1e-12));}
vec3 unit(vec3 v){return v*inversesqrt(max(dot(v,v),1e-12));}
float angle(float y,float x){return abs(x)+abs(y)<1e-6?0.:atan(y,x);}
`
export const quadV = `out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`

export const noise = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+7.1));}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+vec2(1,1),per)),f.x),f.y);}
float vn2(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+vec2(1,1),per)),f.x),f.y);}
float fb(vec2 p,float per){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p,per);p*=2.;per*=2.;a*=.5;}return s;}
`

// x height, y strand map, zw slope
export const fabricF =
  noise +
  `
in vec2 uv;out vec4 o;uniform int uL;
vec3 wor(vec2 p,float per){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,per);vec2 r=g+.15+.7*h2(c)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h1(c+3.7);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
float fibres(vec2 u,float per){float s=0.;for(int k=0;k<5;k++){float a=float(k);vec2 v=k==0?u:k==1?u.yx:k==2?vec2(u.x+u.y,u.y-u.x):k==3?vec2(u.x+2.*u.y,u.y-2.*u.x):vec2(2.*u.x+u.y,u.y*2.-u.x);v.y+=.03*sin(v.x*6.2832*3.+a);float n=vn2(v*vec2(6.,64.)+a*17.,vec2(6.,64.));s=max(s,ramp(.62,.98,n)*(.6+.4*h1(vec2(a,3.))));}return s;}
float knit(vec2 u,vec2 n,float tilt){vec2 p=u*n;float col=floor(p.x);float x=fract(p.x)-.5;float y=p.y+abs(x)*tilt;float f=fract(y)-.5;float lens=1.-4.*f*f;float ex=(abs(x)-.25)*4.;float edge=1.-ex*ex*.8;float tw=.5+.5*sin((y*3.+abs(x)*9.)*6.2832);return clamp(lens*edge,0.,1.)*.86+tw*.12*lens;}
float H(vec2 u){
 if(uL==0){float n=fb(u*vec2(24,8),8.)*.5+vn2(u*vec2(96,14),vec2(96,14))*.5;return n;}
 if(uL==1){float r=abs(sin(u.x*3.14159*9.));r=powr(r,.7);return r*.82+.18*fibres(u,1.)+.05*vn(u*90.,90.);}
 if(uL==2)return knit(u,vec2(7,9),.9);
 if(uL==3)return .5+.35*(fb(u*6.,6.)-.5)+.2*vn(u*120.,120.);
 if(uL==4)return fibres(u,1.)*.55+fb(u*10.,10.)*.6;
 if(uL==5)return knit(u,vec2(14,18),.8);
 if(uL==6){vec3 w=wor(u*11.,11.);float d=w.x;return (.5+.5*cos(d*13.+w.z*6.))*ramp(.75,.15,d)*.7+.3*(1.-d);}
 if(uL==7){return fb(u*14.,14.)*.8+.2*vn(u*70.,70.);}
 if(uL==8){float a=fract(u.y*12.+u.x*12.);float s=1.-4.*(a-.5)*(a-.5);return s*.8+.2*vn2(u*vec2(60.,60.),vec2(60.));}
 if(uL==9){vec2 p=u*26.;float c=mod(floor(p.x)+floor(p.y),2.);vec2 f=fract(p)-.5;float w=c<.5?1.-4.*f.y*f.y:1.-4.*f.x*f.x;float ln=c<.5?1.-f.x*f.x*2.4:1.-f.y*f.y*2.4;return w*ln*(.75+.25*h1(mod(vec2(c<.5?floor(p.y):floor(p.x),c),26.)));}
 if(uL==10)return .5+.1*vn(u*40.,40.);
 if(uL==11)return .5+.3*vn2(u*vec2(4,90),vec2(4,90))+.12*vn2(u.yx*vec2(5,60),vec2(5,60));
 if(uL==12){vec3 w=wor(u*14.,14.);return ramp(.0,.22,w.y-w.x)*.7+.3*vn(u*60.,60.);}
 if(uL==13){float g=u.y*9.+.55*sin(u.x*6.2832+u.y*12.566)+1.2*fb(vec2(u.x*3.,u.y*9.),3.);float r=fract(g);return .4+.35*ramp(0.,.75,r)*ramp(1.,.82,r)+.35*vn2(u*vec2(5,150),vec2(5,150));}
 if(uL==14)return .5+.2*fb(u*20.,20.)+.12*sin(u.x*6.2832*16.);
 return .5;}
void main(){float e=1./512.;float h=H(uv);vec2 g=vec2(H(fract(uv+vec2(e,0)))-H(fract(uv-vec2(e,0))),H(fract(uv+vec2(0,e)))-H(fract(uv-vec2(0,e))));
 // strands: each cell grows one hair of its own length
 float n=uL==6?30.:uL==7?52.:uL==2||uL==5?44.:58.;vec3 w=wor(uv*n,n);float s=(.3+.7*w.z)*ramp(.72,.12,w.x);
 o=vec4(h,s,g*3.2+.5);}`

// Vertex layout shared by every cloth pass.
const skin = `
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aB;layout(location=3) in vec4 aC;layout(location=4) in float aF;
uniform vec4 uB[45];uniform float uScale;uniform mat4 uVP;
void bones(out vec4 a,out vec4 b,out vec4 c){int i=int(aB.x)*3,j=int(aB.y)*3;float w=aB.z/255.;a=mix(uB[j],uB[i],w);b=mix(uB[j+1],uB[i+1],w);c=mix(uB[j+2],uB[i+2],w);}
`
export const depthV =
  skin + `void main(){vec4 a,b,c;bones(a,b,c);vec4 p=vec4(aP*uScale,1);gl_Position=uVP*vec4(dot(a,p),dot(b,p),dot(c,p),1);}`
export const depthF = `void main(){}`

export const clothV =
  skin +
  `
uniform float uShells;uniform vec3 uLag;uniform float uFur;uniform float uPuff;uniform float uSquint;
out vec3 vP;out vec3 vBN;out vec3 vW;out vec3 vN;out vec3 vC;out vec3 vT;out vec3 vS;out vec3 vX;flat out int vM;out float vL;
void main(){vec4 a,b,c;bones(a,b,c);vec3 n=unit(aN.xyz);vec3 q=aP*uScale;int m=int(aB.w+.5);
 float cloth=m<11||m==16||m==22?1.:0.;q+=n*uPuff*cloth;
 vec4 p=vec4(q,1);vec3 w=vec3(dot(a,p),dot(b,p),dot(c,p));
 vec3 N=unit(vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n)));
 float L=0.;
#ifdef SHELL
 L=(float(gl_InstanceID)+1.)/uShells;float len=aF*.2*uFur;vec3 comb=vec3(0,-.45,0)+uLag;w+=(N*L+comb*L*L*.55)*len;
#endif
 vL=L;vP=q;vBN=n;vW=w;vN=N;vC=aC.rgb*aC.rgb;vX=vec3(aN.w,aC.a,aF);vM=m;
 vT=unit(vec3(a.x,b.x,c.x));vS=unit(vec3(a.y,b.y,c.y));
 gl_Position=uVP*vec4(w,1);}`

export const lights = `
uniform vec3 uEye;uniform vec3 uSun;uniform vec3 uSunC;uniform vec3 uRimD;uniform vec3 uRimC;uniform vec3 uAmbW;uniform vec3 uAmbC;uniform vec3 uLamp;uniform vec3 uLampC;uniform vec4 uFlash;uniform vec3 uFlashC;
uniform highp sampler2DShadow uShadow;uniform mat4 uSVP;uniform sampler2D uGround;uniform vec4 uGR;uniform float uTime;
float pool(vec3 w){return mix(1.12,.34,ramp(6.5,20.5,w.x))*mix(1.,.72,ramp(3.5,8.5,abs(w.z-5.2)));}
float shade0(vec3 w,vec3 n){vec4 s=uSVP*vec4(w+n*.06,1);vec3 q=s.xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;q.z-=.0009;
#ifdef LOW
 return texture(uShadow,q);
#else
 float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;vec2 e=vec2(cos(r),sin(r));float t=0.;const vec2 K[6]=vec2[6](vec2(.12,.05),vec2(-.42,.3),vec2(.35,-.52),vec2(-.3,-.62),vec2(.72,.36),vec2(-.86,.12));
 for(int i=0;i<6;i++){vec2 k=K[i];t+=texture(uShadow,vec3(q.xy+vec2(k.x*e.x-k.y*e.y,k.x*e.y+k.y*e.x)*.0022,q.z));}return t/6.;
#endif
}
float shade(vec3 w,vec3 n){return shade0(w,n)*pool(w);}
vec4 ground(vec2 p){return texture(uGround,(p-uGR.xy)*uGR.zw);}
vec3 lampAt(vec3 w,vec3 n,float wrap){vec3 l=uLamp-w;float d2=max(dot(l,l),1e-6);float nl=max(0.,(dot(n,l*inversesqrt(d2))+wrap)/(1.+wrap));return uLampC*nl/(1.+d2*.14);}
vec3 flashAt(vec3 w,vec3 n){vec3 l=uFlash.xyz-w;float d2=max(dot(l,l),1e-6);return uFlashC*max(0.,.35+.65*dot(n,l*inversesqrt(d2)))*uFlash.w/(1.+d2*.5);}
`
export const clothF =
  `
uniform highp sampler2DArray uFab;uniform highp sampler2DArray uMotif;
in vec3 vP;in vec3 vBN;in vec3 vW;in vec3 vN;in vec3 vC;in vec3 vT;in vec3 vS;in vec3 vX;flat in int vM;in float vL;out vec4 o;
uniform vec4 uTint;uniform vec4 uRim;uniform float uFill;uniform float uWet;uniform vec4 uDec[12];uniform vec4 uDecN[12];uniform int uDecs;uniform float uDark;uniform float uFade;uniform float uShells;
` +
  lights +
  noise +
  `
//            layer scale bump rough
const vec4 K[23]=vec4[23](vec4(0,1.0,.5,.95),vec4(1,1.15,1.5,.9),vec4(2,.82,1.9,.9),vec4(3,1.2,.35,.7),vec4(4,1.1,.8,.96),vec4(5,.9,1.4,.92),vec4(6,.9,1.3,.95),vec4(7,1.1,.7,.95),vec4(8,1.3,1.3,.9),vec4(9,1.0,1.1,.92),vec4(9,.8,.9,.9),
 vec4(10,.8,0.,.12),vec4(11,.9,.3,.3),vec4(12,.8,.9,.5),vec4(13,1.7,.7,.55),vec4(11,.8,.35,.42),vec4(4,1.1,.9,.95),vec4(10,.8,.05,.25),vec4(7,1.4,.6,.14),vec4(10,1.,0.,1.),vec4(14,1.2,.35,.95),vec4(7,1.6,.9,1.),vec4(3,1.1,.5,.8));
// how velvety each fabric is, and how much light it lets through
const vec2 Q[23]=vec2[23](vec2(.55,.3),vec2(.5,.12),vec2(.3,.1),vec2(1.5,.05),vec2(.42,.12),vec2(.35,.15),vec2(.5,.25),vec2(.5,.2),vec2(.3,.1),vec2(.22,.1),vec2(.22,.1),vec2(0,0),vec2(0,0),vec2(.06,0),vec2(.0,0),vec2(.0,0),vec2(.45,.12),vec2(.1,.2),vec2(.1,0),vec2(0,0),vec2(.05,0),vec2(.35,.5),vec2(1.,.3));
vec4 tri(float L,float s,vec3 w){vec4 r=vec4(0);vec3 p=vP*s;
#ifdef LOW
 if(w.x>w.y&&w.x>w.z)return texture(uFab,vec3(p.zy,L));if(w.y>w.z)return texture(uFab,vec3(p.xz,L));return texture(uFab,vec3(p.xy,L));
#else
 if(w.x>.02)r+=w.x*texture(uFab,vec3(p.zy,L));if(w.y>.02)r+=w.y*texture(uFab,vec3(p.xz,L));if(w.z>.02)r+=w.z*texture(uFab,vec3(p.xy,L));return r;
#endif
}
float D(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.1416*d*d+1e-5);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-9),0.,1.));}
float sdBox2(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
void main(){
 vec3 bn=unit(vBN);vec3 w=bn*bn;w*=w*w;w/=w.x+w.y+w.z;
 vec4 k=K[vM];vec2 sh=Q[vM];vec3 own=clamp(vC,0.,1.),alb=own;float rough=k.w,bump=k.z,ao=clamp(vX.y,0.,1.),metal=vM==12||vM==15?1.:0.;vec3 emit=vec3(0);
 vec4 t=tri(k.x,k.y,w);
 vec3 N=unit(vN);if(!gl_FrontFacing&&vL==0.)N=-N;
 // Things sewn on, torn open or left behind.
 float bald=0.,stuff=0.,raise=0.;
 for(int i=0;i<uDecs;i++){vec3 d=vP-uDec[i].xyz;float d2=dot(d,d);if(d2>.2)continue;vec3 n=uDecN[i].xyz;if(dot(n,bn)<.1)continue;
  vec3 tx=unit(cross(vec3(0,1,.13),n));vec3 ty=cross(n,tx);vec2 u=vec2(dot(d,tx),dot(d,ty));float ty0=uDec[i].w,am=uDecN[i].w;int kind=int(floor(ty0));float ang=(ty0-float(kind))*6.2832;u=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*u;
  if(kind==1){float rag=.02*sin(u.x*60.+u.y*20.)+.012*sin(u.x*110.);float e=length(u/vec2(.24,.1)*1./max(am,.15))-1.+rag*6.;
   if(e<0.){stuff=ramp(0.,-.35,e);alb=mix(vec3(.22,.1,.07),vec3(.86,.8,.72),stuff);bump=1.8;sh=vec2(.7,.6);metal=0.;rough=1.;bald=1.;emit+=vec3(.05,.02,.012)*stuff;}
   else if(e<.5){float f=ramp(.5,.0,e);alb*=1.-.45*f;alb+=vec3(.25,.02,.01)*f*(.6+.4*sin(uTime*5.));if(e<.25)bald=1.;}
  }else if(kind==2){ // a darned seam in Thimble's red
   float L=.16*am;float s=1.;float ln=seg(u,vec2(-L,0),vec2(L,0))-.006;s=ln;float c=floor((u.x+L)/.107);c=clamp(c,0.,floor(2.*L/.107)-0.);float x0=-L+.053+c*.107;vec2 v=u-vec2(x0,0);s=min(s,min(seg(v,vec2(-.034,-.05),vec2(.034,.05)),seg(v,vec2(-.034,.05),vec2(.034,-.05)))-.0125);
   float px=fwidth(u.x)+.001;float a=ramp(px,-px,s);bald=max(bald,step(s,.03));alb=mix(alb,vec3(.62,.022,.018)*(.7+.5*fract((u.x+u.y)*46.)),a);raise+=a;alb*=1.-.3*ramp(.03,.0,s)*(1.-a);if(a>.5){metal=0.;rough=.7;sh=vec2(.3,.1);}
  }else if(kind>=40){ // a borrowed patch of someone else's cloth
   float s=sdBox2(u,vec2(.15,.13))+.006*sin(u.x*50.)*sin(u.y*44.);if(s<0.){vec3 pc=vec3(float(int(am)&255),float((int(am)>>8)&255),float((int(am)>>16)&255))/255.;pc*=pc;float ch=step(.5,fract(u.x*9.))*.5+step(.5,fract(u.y*9.))*.5;alb=pc*(kind==41?.6+.6*ch:1.);bald=1.;metal=0.;rough=.95;sh=vec2(.4,.1);
    float ed=abs(s+.024)-.007;float dash=step(.45,fract((abs(u.x)>.12?u.y:u.x)*17.));if(ed<0.&&dash>0.){alb=vec3(.8,.7,.5);raise+=1.;}alb*=1.-.35*ramp(-.02,0.,s);}else if(s<.03)alb*=.6;
  }else if(kind>=10){ // embroidery
   vec2 q=u/.19*.5+.5;q.x=1.-q.x;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 m=texture(uMotif,vec3(q.x,1.-q.y,float(kind-10)));if(m.a>.05){float a=ramp(.3,.6,m.a);vec3 mc=m.rgb/max(m.a,.01);mc*=mc;float satin=.72+.45*powr(abs(sin((q.x+q.y*.55)*105.)),.6);alb=mix(alb,mc*satin*1.2,a);rough=mix(rough,.42,a);raise+=a*m.a;bald=max(bald,step(.12,m.a));metal*=1.-a;sh=mix(sh,vec2(.5,.05),a);}}
  }}
#ifdef SHELL
 if(bald>.5)discard;
 float hs=vM==0?1.5:vM==21?1.:vM==6?1.2:vM==2||vM==5?1.6:2.1;vec3 pw=vP*hs;vec4 st=w.x>w.y&&w.x>w.z?texture(uFab,vec3(pw.zy,k.x)):w.y>w.z?texture(uFab,vec3(pw.xz,k.x)):texture(uFab,vec3(pw.xy,k.x));
 float strand=st.g*(.75+.5*t.x);float th=vL*.92;float al=ramp(th-.1,th+.14,strand);if(vM==21)al*=.75;
 al*=uFade;if(al<.12)discard;
 ao*=mix(.62,1.12,vL);alb*=mix(.72,1.22,vL)*(.86+.28*st.g);
#else
 float al=uFade;if(uFade<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>uFade)discard;
 if(vX.z>.02&&bald<.5){alb*=.78;}
#endif
 if(vM==10){vec2 g=w.z>.5?vP.xy:w.x>.5?vP.zy:vP.xz;g=step(.5,fract(g*7.));alb=mix(alb,vec3(.82,.76,.66),(g.x+g.y)*.42);}
 if(vM==16&&uTint.w>1.5){ // Big Softy: every block is a different friend
  vec3 c=floor(vP*1.75+.4*sin(vP.yzx*2.1));float r=h1(c.xy+c.z*7.3);const vec3 PC[8]=vec3[8](vec3(.4,.17,.045),vec3(.58,.36,.15),vec3(.1,.19,.03),vec3(.5,.05,.04),vec3(.22,.06,.28),vec3(.38,.36,.35),vec3(.72,.62,.42),vec3(.1,.24,.3));alb=PC[int(r*7.99)];vec3 f=abs(fract(vP*1.75+.4*sin(vP.yzx*2.1))-.5);float ed=max(f.x*step(w.x,.6),max(f.y*step(w.y,.6),f.z*step(w.z,.6)));float m=ramp(.45,.475,ed);alb=mix(alb,vec3(.5,.02,.015)*step(.35,fract((vP.x+vP.y+vP.z)*6.)),m);alb*=1.-.4*ramp(.38,.47,ed)*(1.-m);}
 if(vM==14){float g=t.x;alb*=.62+.7*g;}else if(vM<11||vM>=16)alb*=.82+.36*t.x;
 // Fabric relief, tilted in the toy's own space and carried round with it.
 vec2 g=(t.zw-.5)*bump;vec3 gb=vec3(0);{vec2 gx=g*w.x,gy=g*w.y,gz=g*w.z;gb=vec3(gy.x+gz.x,gx.y+gz.y,gx.x+gy.y);}
 vec3 T3=cross(vT,vS);vec3 gw=vT*gb.x+vS*gb.y+T3*gb.z;N=unit(N-(gw-N*dot(gw,N))*1.5);
 // Sewn edges sink a little and show their stitches.
 float sd=vX.x;if(sd<.45&&vM!=11&&vM!=12&&vM!=14&&vM<16){float dent=ramp(.22,0.,sd);ao*=1.-.55*dent;}
 vec3 V=unit(uEye-vW);float nv=max(dot(N,V),0.);
 vec4 gr=ground(vW.xz);float low=exp(-max(vW.y,0.)*1.5);
 float occ=mix(1.,1.-gr.a*.75,low*(N.y<.3?1.:.5));ao*=occ;ao*=mix(1.,ramp(-.25,.55,vW.y)*.45+.55,step(N.y,.2));
 float s=shade(vW,N);
 float wrap=mix(.12,.5,sh.y);vec3 L=uSun;float nl=(dot(N,L)+wrap)/(1.+wrap);nl=max(nl,0.);
 vec3 H=unit(L+V);float nh=max(dot(N,H),0.);
 float wx=ramp(-1.,19.,vW.x);vec3 amb=mix(uAmbW,uAmbC,wx);amb*=mix(.55,1.15,N.y*.5+.5);
 vec3 dif=uSunC*nl*mix(s,1.,.06)+amb*ao*ao+lampAt(vW,N,wrap)*ao+flashAt(vW,N);
 // Thread glow from below and beside.
 dif+=gr.rgb*(.55+.45*max(0.,-N.y+.4))*low*1.6;
 vec3 kk=metal>.5?alb:vec3(.04);vec3 col=alb*(1.-metal*.8)*dif;
 // sheen: cloth is brightest where it turns away
 float f=powr(1.-nv,3.);float charlie=powr(1.-nh*nh,1.6);vec3 tint=mix(vec3(1),alb/(max(max(alb.r,alb.g),alb.b)+.05),.65);
 float rimk=ramp(-.35,.75,dot(N,uRimD));
 col+=tint*sh.x*(f*(uSunC*(.25+.75*s)*.34*(.35+.65*nl)+amb*.75*ao+lampAt(vW,N,.8)*.35)+charlie*uSunC*s*nl*.045);
 col+=tint*uRimC*rimk*powr(1.-nv,2.2)*(.35+sh.x*.8)*ao;
 float sp=D(nh,max(rough,.08));float fr=.04+.96*powr(1.-max(dot(H,V),0.),5.);
 if(metal>.5||rough<.75){vec3 R=reflect(-V,N);vec3 env=mix(uAmbC*.8,uAmbW*1.6,ramp(.2,-.9,R.x))*ramp(-.5,.7,R.y)+uSunC*powr(max(dot(R,L),0.),mix(60.,6.,rough))*1.2*s+uLampC*powr(max(dot(R,unit(uLamp-vW)),0.),24.)*.2;
  vec3 F=metal>.5?alb*1.3+.05:vec3(.04+.5*powr(1.-nv,4.));col+=F*env*ao*(1.-rough*.6)+(metal>.5?alb:vec3(.05))*uSunC*sp*nl*s*(metal>.5?1.2:.8);}
 if(vM==11){vec3 R=reflect(-V,N);float g1=ramp(.93,.985,dot(R,unit(vec3(-.25,.85,.45))))+.35*ramp(.9,.98,dot(R,unit(vec3(.6,.6,.3))));col+=vec3(1.,.9,.75)*g1*1.5;}
 if(vM==18){vec3 R=reflect(-V,N);col+=vec3(.55,.75,.9)*(powr(max(dot(R,L),0.),30.)*1.6*s+powr(1.-nv,4.)*.5);col*=.9;}
 if(vM==19){float fl=.9+.1*sin(uTime*9.+vW.x)*sin(uTime*5.3);emit+=own*2.6*fl;col*=.2;}
 if(raise>.0)col*=1.05;
 if(uWet>0.&&metal<.5&&vM!=19){col*=1.-.5*uWet;col+=vec3(.4,.55,.7)*uWet*(sp*.02+f*.12)*(.3+s);}
 col+=alb*uFill*vec3(1.06,.9,.78)*(.3+.7*nv)*(.6+.4*N.y)*ao;
 col=mix(col,uTint.rgb*(.4+.8*nl),uTint.w>1.?0.:uTint.w);
 col+=uRim.rgb*uRim.w*(powr(1.-nv,1.9)*1.35+.035);
 col*=1.-uDark;
 col+=emit*(1.-uDark);
 o=vec4(clamp(col,0.,64.),al);}`

// Floor and walls are flat, so their boards are drawn in the shader.
export const roomV = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;uniform mat4 uVP;out vec3 vW;flat out vec3 vN;void main(){vW=aP;vN=aN;gl_Position=uVP*vec4(aP,1);}`
export const roomF =
  `uniform highp sampler2DArray uFab;in vec3 vW;flat in vec3 vN;out vec4 o;uniform vec3 uSky0;uniform vec3 uSky1;uniform float uRain;uniform float uMoon;uniform float uLawn;
` +
  lights +
  noise +
  `
// The house on the lawn: boards, and windows with somebody's evening in them.
vec3 house(float u,float y,out vec3 em){em=vec3(0);float b=fract(y/.42);vec3 c=mix(vec3(.10,.125,.15),vec3(.15,.175,.2),h1(vec2(floor(y/.42),3.)))*(.55+.5*ramp(0.,.25,b))*(.85+.3*vn(vec2(u*3.,y*20.),64.));
 for(int i=0;i<3;i++){vec2 k=i==0?vec2(1.6,3.9):i==1?vec2(6.2,4.1):vec2(10.6,3.9);vec2 q=vec2(u-k.x,y-k.y);vec2 a=abs(q)-vec2(.95,1.15);float d=max(a.x,a.y);if(d<.16){c=vec3(.42,.43,.41);if(d<0.){float bar=min(abs(q.x),abs(q.y-.1));float cur=ramp(.35,.75,abs(q.x)+.07*sin(q.x*26.)+.12*(q.y));vec3 g=mix(vec3(1.9,1.0,.36),vec3(.85,.32,.16),cur)*(.75+.35*ramp(1.2,-.8,q.y));if(i==1)g*=.10;c=vec3(.02);em=bar<.045?vec3(.05,.03,.02):g;}}}
 return c;}
void lawn(){vec3 N=vN,V=unit(uEye-vW);float wx=ramp(-1.,19.,vW.x);vec3 amb=mix(uAmbW,uAmbC,wx);
 if(N.y>.5){vec2 p=vW.xz;float a=fb(p*.55+4.,64.),b=fb(p*2.7,64.),c0=vn(p*vec2(19.,13.),256.),wear=ramp(.62,.2,length((p-vec2(8.,5.4))/vec2(9.5,6.))*.7+.35*(a-.5));
  vec3 alb=mix(vec3(.030,.052,.020),vec3(.085,.125,.042),a*.55+b*.45);alb=mix(alb,vec3(.10,.078,.045),wear*ramp(.45,.75,b)*.55);alb*=.62+.75*c0;
  vec3 n=unit(vec3((c0-.5)*.9+(b-.5)*.8,1.,(vn(p*vec2(13.,21.)+7.,256.)-.5)*.9));float s=shade(vW,N);vec4 gd=ground(p);float ao=1.-gd.a*.8;
  vec3 dif=uSunC*max(dot(n,uSun),0.)*s+amb*ao*1.15+lampAt(vW,n,.35)*ao+flashAt(vW,n)+gd.rgb*1.1;vec3 col=alb*dif*1.7;
  vec3 H=unit(uSun+V);col+=uSunC*s*powr(max(dot(n,H),0.),26.)*.10;col+=vec3(.5,.65,.9)*step(.985,h1(floor(p*17.)))*powr(max(0.,sin(uTime*1.3+h1(floor(p*17.)+3.)*40.)),12.)*.35*s;
  float pd=ramp(.60,.67,fb(p*.42+9.,64.))*(1.-wear*.4);float rip=0.;for(int i=0;i<3;i++){vec2 g=p*1.1+float(i)*3.7,id=floor(g);float t=fract(uTime*.7+h1(id+float(i))),r=length(fract(g)-.5);rip+=sin((r-t*.5)*50.)*exp(-abs(r-t*.5)*16.)*(1.-t);}
  vec3 sky=mix(uSky1*.6,uSky0*2.5,.6);col=mix(col,sky*(.35+.5*powr(1.-V.y,3.))+uLampC*.10/(1.+dot(uLamp-vW,uLamp-vW)*.03)+uSunC*powr(max(dot(reflect(-V,unit(vec3(rip*.05,1.,rip*.05))),uSun),0.),60.)*1.2+rip*.02,pd*.8);
  o=vec4(max(col,0.),1);return;}
 vec3 em;float u=N.z>.5?vW.x+2.:11.6-vW.z;vec3 c=house(u,vW.y,em);float s=shade(vW,N);
 if(N.z>.5&&vW.x>11.){vec2 q=vec2(vW.x*.16,vW.y*.12);vec3 sk=mix(uSky1,uSky0,ramp(.0,.8,q.y));float tr=.28+.22*fb(vec2(q.x*5.,1.),64.)+.09*abs(fract(q.x*9.)-.5);sk=mix(sk,vec3(.010,.014,.020),ramp(tr+.02,tr-.02,q.y));o=vec4(sk,1);return;}
 o=vec4(c*(uSunC*max(dot(N,uSun),0.)*s*.8+amb*1.6+lampAt(vW,N,.3))+em,1);}
void main(){if(uLawn>.5){lawn();return;}vec3 N=vN;vec2 u=N.y>.5?vW.xz:N.z>.5?vW.yx+vec2(0,40.):vW.yz+vec2(0,80.);
 float bw=N.y>.5?1.06:.92;float row=floor(u.y/bw);float off=h1(vec2(row,3.))*7.;float len=6.5+2.5*h1(vec2(row,9.));float brd=floor((u.x+off)/len);vec2 id=vec2(brd,row);float r=h1(id),r2=h1(id+11.);
 vec2 e=vec2(fract((u.x+off)/len)*len,fract(u.y/bw)*bw);vec2 dE=min(e,vec2(len,bw)-e);
 vec2 tu=vec2(u.x*.16+r*3.7,u.y*.3+r2*5.1);vec4 t=texture(uFab,vec3(tu,13.));vec4 t2=texture(uFab,vec3(tu*vec2(2.7,1.9)+.3,13.));
 float kn=length((e-vec2(len*(.2+.6*r2),bw*(.3+.4*r)))*vec2(.55,1.));float knot=ramp(.2,.03,kn)*step(.45,r2);
 vec3 alb=mix(vec3(.105,.060,.038),vec3(.225,.135,.082),t.x*.65+t2.x*.35);alb*=.74+.5*r;alb=mix(alb,alb*vec3(1.05,.92,.8),r2);alb*=1.-.38*knot;if(N.y<.5)alb*=.8;
 float gap=min(dE.x*1.6,dE.y);float g=ramp(.0,.035,gap);float bev=ramp(.09,.02,gap);
 vec2 gr=(t.zw-.5)*.55+(t2.zw-.5)*.3;vec2 bv=vec2(0);if(dE.y<.08)bv.y=(e.y<bw*.5?-1.:1.)*bev*.35;if(dE.x*1.6<.08)bv.x=(e.x<len*.5?-1.:1.)*bev*.3;gr+=bv;
 vec3 n=unit(N.y>.5?vec3(-gr.x,1.,-gr.y):N.z>.5?vec3(-gr.y,-gr.x,1.):vec3(1.,-gr.x,-gr.y));
 // Nails.
 vec2 nl2=vec2(min(e.x,len-e.x)-.16,abs(e.y-bw*.5)-bw*.3);float nail=ramp(.034,.02,length(nl2));alb=mix(alb,vec3(.03,.025,.022),nail);
 vec3 V=unit(uEye-vW);float s=shade(vW,N);float nl=max(dot(n,uSun),0.);
 vec4 gd=N.y>.5?ground(vW.xz):vec4(0);float ao=1.-gd.a*.82;
 if(N.y>.5){ao*=.35+.65*ramp(-3.7,-1.2,vW.z);ao*=.35+.65*ramp(-3.7,-1.2,vW.x);}else ao*=.3+.7*ramp(0.,2.2,vW.y);
 float wx=ramp(-1.,19.,vW.x);vec3 amb=mix(uAmbW,uAmbC,wx);
 vec3 dif=uSunC*nl*s+amb*ao+lampAt(vW,n,.25)*ao+flashAt(vW,n)+gd.rgb*1.25;
 vec3 col=alb*dif*mix(.25,1.,g);
 // Old varnish.
 vec3 H=unit(uSun+V);float rough=.42+.25*t.x;float nh=max(dot(n,H),0.);float a=rough*rough;a*=a;float d=nh*nh*(a-1.)+1.;float fr=.03+.5*powr(1.-max(dot(n,V),0.),5.);
 col+=uSunC*s*nl*a/(3.14*d*d)*.05*g;vec3 R=reflect(-V,n);vec3 lt=unit(uLamp-vW);float ll=length(uLamp-vW);col+=uLampC*powr(max(dot(R,lt),0.),14.)*.16/(1.+ll*ll*.03)*g*ao;col+=mix(uAmbW,uAmbC*1.4,wx)*fr*.8*g*ao+gd.rgb*fr*2.;
 if(uRain>0.&&N.y>.5){float p=ramp(.5,.62,fb(vW.xz*.6+3.,64.))*uRain;col=mix(col,col*.5+mix(uAmbW,uAmbC,wx)*(.2+fr*3.)+uSunC*powr(max(dot(reflect(-V,vec3(0,1,0)),uSun),0.),40.)*.6,p);}
 // The window, and what's left of the evening.
 if(N.z>.5&&vW.x>2.2&&vW.x<5.6&&vW.y>3.2&&vW.y<6.){vec2 q=(vW.xy-vec2(2.2,3.2))/vec2(3.4,2.8);vec3 sk=mix(uSky1,uSky0,ramp(.1,.95,q.y));float tree=.16+.12*fb(vec2(q.x*9.,1.),64.)+.2*abs(fract(q.x*7.)-.5)*(.4+.6*h1(vec2(floor(q.x*7.),2.)));tree+=.1*abs(fract(q.x*13.+.3)-.5);sk=mix(sk,vec3(.012,.014,.022),ramp(tree+.012,tree-.012,q.y));
  if(uMoon>0.){float md=length((q-vec2(.72,.74))*vec2(1.2,1.));sk+=vec3(1.4,1.35,1.1)*ramp(.095,.085,md)*uMoon*(.8+.2*vn(q*40.,99.))+vec3(.2,.22,.3)*exp(-md*6.)*uMoon;vec2 sg=floor(q*46.);float st=step(.975,h1(sg));sk+=st*uMoon*.5*step(tree+.1,q.y);}
  col=sk*1.25+fr*.02;}
 o=vec4(max(col,0.),1);}`

export const ropeV = `layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;uniform mat4 uVP;out vec4 vA;out vec4 vC;out vec3 vW;void main(){vA=vec4(a.w,b.w,b.xyz.x,0);vW=a.xyz;vC=c;gl_Position=uVP*vec4(a.xyz,1);}`
// a.w along, b.w across, c colour+kind
export const ropeF = `in vec4 vA;in vec4 vC;in vec3 vW;out vec4 o;uniform float uTime;uniform float uHalo;
void main(){float v=vA.y,u=vA.x;if(uHalo>.5){float g=exp(-v*v*5.)*max(0.,1.-v*v);o=vec4(vC.rgb*g*.5*vC.a,0);return;}
 float w=sqrt(max(0.,1.-v*v));float tw=.5+.5*sin(u*46.+v*2.6);float strand=powr(tw,.6);float fz=ramp(1.,.72,abs(v)+.18*sin(u*137.)*sin(u*61.+v*3.));
 float lit=.45+.55*max(0.,-v*.5+w*.7);vec3 c=vC.rgb*(.3+.8*strand)*lit;c+=vC.rgb*vC.a*(.4+.9*powr(w,3.))+vec3(1.,.55,.4)*powr(max(0.,w-.12*abs(v)),12.)*.22*strand*(.4+vC.a);
 o=vec4(c,fz);}`

export const spriteV = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aK;uniform mat4 uVP;uniform vec3 uR;uniform vec3 uU;out vec2 q;out vec4 vC;flat out vec2 vK;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c;vC=aC;vK=aK.xy;float s=sin(aK.z),k=cos(aK.z);c=mat2(k,s,-s,k)*c*vec2(1.,aK.w);vec3 w=aP.xyz+(uR*c.x+uU*c.y)*aP.w;gl_Position=uVP*vec4(w,1);}`
export const spriteF =
  noise +
  `in vec2 q;in vec4 vC;flat in vec2 vK;out vec4 o;
float sg(vec2 p,vec2 a,vec2 b){vec2 z=p-a,d=b-a;return length(z-d*clamp(dot(z,d)/max(dot(d,d),1e-9),0.,1.));}
void main(){float r=length(q);int k=int(vK.x);float a=0.;vec3 c=vC.rgb;float add=0.;
 if(k==0){a=exp(-r*r*4.)*(1.-ramp(.8,1.,r));add=1.;}
 else if(k==1){vec2 p=abs(q);a=exp(-p.x*9.)*exp(-p.y*2.)+exp(-p.y*9.)*exp(-p.x*2.);a*=1.-ramp(.7,1.,r);a+=exp(-r*r*26.);add=1.;}
 else if(k==2){float n=fb(q*3.+vK.y*9.,64.);float m=ramp(1.,.35,r+(n-.5)*1.1);a=m;c*=.62+.7*n+.25*(-q.x*.5+q.y*.6);}
 else if(k==3){float n=fb(q*2.+vK.y*7.,64.);a=ramp(1.,.1,r+(n-.5)*.9)*.55;c*=.8+.4*n;}
 else if(k==4){a=ramp(.12,.0,abs(r-.82))*.9;add=.8;}
 else if(k==5){float d=min(sg(q,vec2(-.6,-.6),vec2(.6,.6)),sg(q,vec2(-.6,.6),vec2(.6,-.6)));a=ramp(.2,.14,d);c*=.75+.35*sin((q.x+q.y)*30.);}
 else if(k==6){vec2 p=q*1.15;p.y=p.y*1.05-.18*0.-sqrt(abs(p.x))*.55+.2;a=ramp(.8,.72,length(p));c*=.8+.3*q.y;}
 else if(k==7){vec2 p=vec2(q.x,q.y+.1);float d=length(vec2(p.x*(1.+.6*max(0.,p.y+.3)*1.6),p.y*.9));a=ramp(.62,.5,d);c*=.6+.7*ramp(.5,.1,length(p-vec2(-.15,.1)));}
 else if(k==8){float an=angle(q.y,q.x);float s=.55+.28*cos(an*5.);a=ramp(s+.06,s-.02,r);c*=.75+.45*max(0.,1.-r);}
 else if(k==9){float d=max(abs(q.x)-.86,abs(q.y)-.16);a=ramp(.05,-.05,d);c*=.7+.4*sin(q.x*20.+q.y*8.);}
 a*=vC.a;if(a<.004)discard;o=vec4(c*a,a*(1.-add));}`

// Marks lie on the boards: stitched health rings, blow warnings, ripples.
export const markV = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aK;uniform mat4 uVP;out vec2 q;out vec4 vC;flat out vec4 vK;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c;vC=aC;vK=aK;gl_Position=uVP*vec4(aP.x+c.x*aP.w,aP.y,aP.z+c.y*aP.w,1);}`
export const markF = `in vec2 q;in vec4 vC;flat in vec4 vK;out vec4 o;uniform float uTime;
void main(){float r=length(q);int k=int(vK.x);float a=0.;vec3 c=vC.rgb;float px=fwidth(r)*1.2;
 if(k==0){float n=max(1.,floor(vK.z+.5));float an=fract(angle(q.x,-q.y)/6.28318+.5);float i=floor(an*n);float f=abs(fract(an*n)-.5);float on=step((i+.5)/n,vK.y);float d=max(abs(r-.86)-.085,(f-.36)*6.28*.86/n);float s=ramp(px,-px,d-.02);a=s*mix(.42,1.,on);c=mix(vec3(.07,.05,.05),c*max(0.,1.-35.*(r-.86)*(r-.86)),on);a+=on*.0;float h=ramp(.03+px,.0,d-.02)*.55;c=mix(vec3(0),c,s);a=max(a,h);}
 else if(k==1){float pr=vK.y;float ring=ramp(px+.01,0.,abs(r-.95)-.025);float an=angle(q.y,q.x)/6.28318;ring*=step(.35,fract(an*22.+uTime*.35));float fill=(1.-ramp(pr-.03,pr,r))*.3;float in2=ramp(1.,.93,r)*.14;a=max(ring,max(fill,in2));a*=step(r,1.);}
 else if(k==2){a=ramp(.16,0.,abs(r-vK.y))*max(0.,1.-vK.y);}
 else if(k==3){a=ramp(1.,.2,r)*.8;}
 else if(k==4){float an=angle(q.y,q.x)/6.28318;float d=abs(r-.9)-.035;a=ramp(px,-px,d)*step(.4,fract(an*16.-uTime*.4));a+=ramp(.9,.5,r)*.07;}
 else if(k==5){a=ramp(1.,.96,r)*(.10+.16*ramp(.6,1.,r));}
 else if(k==6){vec2 p=abs(q);float d=max(p.x,p.y);float e=ramp(px,-px,abs(d-.86)-.05)*step(.4,fract((p.x>p.y?q.y:q.x)*4.5+.25));a=e+step(d,.86)*.12;}
 a*=vC.a;if(a<.004)discard;o=vec4(c*a,a);}`
export const fillV = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;out vec4 vC;out vec2 w;void main(){vC=aC;w=aP.xz;gl_Position=uVP*vec4(aP,1);}`
export const fillF = `in vec4 vC;in vec2 w;out vec4 o;uniform float uTime;void main(){float s=.55+.45*step(.5,fract((w.x+w.y)*1.4-uTime*.2));o=vec4(vC.rgb*s,s)*vC.a;o.a*=.35;}`

// Soft floor light and contact shade, seen from above.
export const blobV = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform vec4 uGR;out vec2 q;out vec4 vC;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c;vC=aC;vec2 w=vec2(aP.x,aP.y)+c*aP.zw;gl_Position=vec4((w-uGR.xy)*uGR.zw*2.-1.,0,1);}`
export const blobF = `in vec2 q;in vec4 vC;out vec4 o;void main(){float r=dot(q,q);float a=exp(-r*3.2)*max(0.,1.-r);o=vC*a;}`

export const brightF = `in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=min(texture(a,uv+d*px).rgb,vec3(12.));c+=s;}c*=.25;float l=max(c.r,max(c.g,c.b));c*=max(0.,l-.72)/(l+.35);o=vec4(c,1);}`
export const downF = `in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;void main(){vec3 c=texture(a,uv).rgb*4.;c+=texture(a,uv+px).rgb+texture(a,uv-px).rgb+texture(a,uv+vec2(px.x,-px.y)).rgb+texture(a,uv+vec2(-px.x,px.y)).rgb;o=vec4(c/8.,1);}`
export const upF = `in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=w*texture(a,uv+vec2(x,y)*px).rgb;}o=vec4(c/16.*k,1);}`

// Lamplight hanging in the dust.
export const fogF =
  noise +
  `in vec2 uv;out vec4 o;uniform sampler2D uDepth;uniform mat4 uIVP;uniform vec3 uEye;uniform vec3 uLamp;uniform vec3 uLampC;uniform highp sampler2DShadow uShadow;uniform mat4 uSVP;uniform vec3 uSunC;uniform vec3 uFogC;uniform float uTime;uniform float uDust;uniform vec4 uFlash;uniform vec3 uFlashC;
vec3 at(vec2 u,float d){vec4 p=uIVP*vec4(vec3(u,d)*2.-1.,1);return p.xyz/p.w;}
float inS(vec3 o,vec3 d,float t,vec3 l,float k){vec3 q=o-l;float b=dot(d,q),c=dot(q,q)+k;float s=inversesqrt(max(1e-3,c-b*b));return s*(atan((t+b)*s)-atan(b*s));}
void main(){vec2 ds=vec2(textureSize(uDepth,0)),du=(floor(uv*ds+.25)+.5)/ds;vec3 p=at(du,textureLod(uDepth,du,0.).r);vec3 d=p-uEye;float t=max(length(d),1e-6);d/=t;
 vec3 c=uLampC*inS(uEye,d,t,uLamp,.12)*.011;if(uFlash.w>0.)c+=uFlashC*uFlash.w*inS(uEye,d,t,uFlash.xyz,.2)*.02;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 // march only through the slab of air above the boards
 float top=abs(d.y)<1e-6?1e6:(7.-uEye.y)/d.y;float t0=uEye.y>7.?(d.y<0.?top:t):0.;float L=max(0.,(uEye.y<7.&&d.y>0.?min(t,top):t)-t0);float sum=0.;
 for(int i=0;i<STEPS;i++){vec3 w=uEye+d*(t0+L*(float(i)+j)/float(STEPS));vec4 s=uSVP*vec4(w,1);vec3 q=s.xyz*.5+.5;float v=(q.x<0.||q.x>1.||q.y<0.||q.y>1.)?0.:texture(uShadow,q);vec2 m=w.xz*.35+vec2(uTime*.05,w.y*.5-uTime*.03);float n=vn(m,64.)*.6+vn(m*2.7+5.,64.)*.4;sum+=v*(.35+1.1*n)*ramp(7.,2.,w.y)*ramp(15.,1.,w.x);}
 c+=uSunC*sum/float(STEPS)*L*.0065*uDust;
 float far=ramp(8.,24.,p.x)*.55+ramp(26.,44.,t)*.25;float fg=(1.-exp(-L*.035))*far*(.7+.5*fb(p.xz*.25+uTime*.03,64.));
 o=vec4(c+uFogC*fg,fg*.75);}`

export const finalF =
  noise +
  `in vec2 uv;out vec4 o;uniform sampler2D uC;uniform sampler2D uBl;uniform sampler2D uB2;uniform sampler2D uFog;uniform sampler2D uDepth;uniform mat4 uIVP;uniform vec2 uPx;uniform float uTime;uniform float uFocus;uniform float uBlur;uniform vec3 uGrade;uniform float uVig;uniform float uGrey;uniform vec4 uIris;uniform float uAsp;
vec3 aces(vec3 x){x*=.86;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(uC,uv).rgb;
#ifndef LOW
 float z=texture(uDepth,uv).r;vec4 p=uIVP*vec4(vec3(uv,z)*2.-1.,1);float dy=abs(uv.y-.5)*2.;float co=ramp(.72,1.12,dy+max(0.,p.y/p.w-3.)*.06)*uBlur;
 if(co>.02){vec3 b=vec3(0);float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28;for(int i=0;i<10;i++){float a=r+float(i)*2.4;b+=min(texture(uC,uv+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/10.)*co*uPx*7.).rgb,vec3(6.));}c=b/10.;}
#endif
 vec4 f=texture(uFog,uv);c=c*(1.-f.a)+f.rgb;c+=texture(uBl,uv).rgb*.42+texture(uB2,uv).rgb*.1;
 c*=uGrade;float g=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(g)*vec3(.75,.85,1.05),uGrey);
 c=aces(max(c,0.));c=vec3(powr(c.r,1./2.2),powr(c.g,1./2.2),powr(c.b,1./2.2));c=mix(c,c*c*(3.-2.*c),.22);
 vec2 v=uv-.5;c*=1.-uVig*dot(v,v)*1.35;
 if(uIris.w>0.){vec2 q=(uv-uIris.xy)*vec2(uAsp,1.);float r=length(q)*(1.+.02*sin(angle(q.y,q.x)*24.));c*=ramp(uIris.z+.01,uIris.z-.01,r);}
 c+=(h1(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.014;o=vec4(c,1);}`
export const copyF = `in vec2 uv;out vec4 o;uniform sampler2D a;void main(){o=texture(a,uv);}`
