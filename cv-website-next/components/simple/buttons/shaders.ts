/** A turned button: `p` is a point on it (radius 1), `M` how it lies, `c` where, `R` how big. */
export const BUTTON_VS = `attribute vec3 p,n;uniform vec2 c,size;uniform float R,z;uniform mat3 M;varying vec3 l,w,ln;
void main(){
  l=p;ln=n;w=M*n;
  vec3 q=M*p*R;q.z+=z;
  vec2 s=c+q.xy*(1.+q.z/1500.);
  gl_Position=vec4(s.x/size.x*2.-1.,1.-s.y/size.y*2.,-q.z/700.,1.);
}`

/**
 * The materials are drawn, not photographed: horn, mother of pearl, brass, walnut and enamel
 * in a brass rim. `cut` engraves the name around the rim, `run` sends a glint along it.
 */
export const BUTTON_FS = `precision highp float;
varying vec3 l,w,ln;
uniform mat3 M;uniform sampler2D tx;uniform vec2 tile,tiles,lamp;
uniform float kind,seed,lit,cut,hf,run;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float tap(vec2 u,float b){return texture2D(tx,(tile+clamp(u,.01,.99))/tiles,b).r;}
float fall(float a,float b,float x){return 1.-smoothstep(a,b,x);}
// the atelier window, its warm floor and a dark room, as a glossy button sees them
vec3 room(vec3 r,float soft){
  vec2 q=r.xy-lamp;
  float win=fall(.22-soft*.6,.24+soft,abs(q.x))*fall(.25-soft*.6,.27+soft,abs(q.y));
  float bar=(1.-soft*2.)*.8;
  win*=1.-fall(.012,.03+soft*.5,abs(q.x))*bar;
  win*=1.-fall(.012,.03+soft*.5,abs(q.y+.04))*bar;
  float up=.5-.5*r.y;
  return vec3(.115,.105,.095)+vec3(.34,.33,.32)*up*up+vec3(.50,.25,.13)*smoothstep(.25,.95,r.y)*.75+vec3(1.55,1.48,1.36)*max(win,0.);
}
void main(){
  float r=length(l.xy),a=atan(l.y,l.x);
  bool front=ln.z>.12;
  vec3 N=normalize(w);
  vec2 uv=l.xy*.5+.5;
  float ink=0.,hole=0.,spark=0.,sheen=0.;
  float turn=fract((atan(l.x,-l.y)+hf+.1)/6.2832);
  if(front){
    float on=cut>=1.?1.:fall(cut*1.04-.035,cut*1.04-.005,turn);
    ink=tap(uv,0.)*on;
    float e=.006,rim=smoothstep(.57,.61,r)*fall(.87,.92,r);
    spark=cut>0.&&cut<1.?exp(-pow((turn-cut*1.03)*26.,2.))*rim:0.;
    sheen=exp(-pow((turn-run)*9.,2.))*ink;
    vec2 g=vec2(tap(uv+vec2(e,0.),.6)-tap(uv-vec2(e,0.),.6),tap(uv+vec2(0.,e),.6)-tap(uv-vec2(0.,e),.6));
    N=normalize(N+M*vec3(g*on,0.)*.42);
    vec2 q=abs(l.xy)-.15;float d=length(q);
    hole=fall(.074,.084,d);
    float b=fall(.082,.118,d)*(1.-hole);
    N=normalize(N-M*vec3(q*sign(l.xy)/max(d,.001),0.)*b*.95);
  }
  vec2 s=l.xy+seed*17.;
  vec3 col,pig;float gloss=.9,soft=.035,metal=0.;
  if(kind<.5){
    float f=fb(s*1.5),t=fb(vec2(s.x*1.3+f*2.4,s.y*4.6+f*1.4)+f);
    col=mix(vec3(.052,.026,.016),vec3(.40,.185,.075),smoothstep(.3,.68,t));
    col=mix(col,vec3(.80,.52,.25),smoothstep(.55,.82,t)*(.35+.6*fract(seed*7.1)));
    pig=vec3(1.25,1.18,1.02);
  }else if(kind<1.5){
    float f=fb(s*1.7),t=ns(s*1.15+f*1.3)*.75+ns(s*2.3+f)*.25;
    float v=.5+.5*sin(t*11.+N.x*4.+N.y*3.+seed*20.);
    col=mix(vec3(.86,.80,.70),vec3(.95,.91,.83),f);
    col=mix(col,mix(vec3(1.,.80,.67),vec3(.74,.90,.82),v),.5);
    pig=vec3(.17,.085,.05);soft=.07;
  }else if(kind<2.5){
    float br=ns(vec2(a*70.,r*5.))*.5+ns(vec2(a*190.,r*9.))*.5;
    N=normalize(N+M*vec3(-l.y,l.x,0.)/max(r,.1)*(br-.5)*.13);
    col=vec3(.93,.67,.29)*(.86+.2*fb(s*3.));
    pig=vec3(.12,.065,.025);metal=1.;soft=.09;
  }else if(kind<3.5){
    float f=fb(s*1.2),g=fb(vec2(s.x*1.1+f,s.y*13.+f*5.)),k=.5+.5*sin((l.y*1.3+f*1.5)*21.);
    col=mix(vec3(.17,.085,.04),vec3(.56,.32,.16),g*.62+k*.3);
    pig=vec3(1.3,1.2,1.);gloss=.35;soft=.16;
  }else{
    float in0=smoothstep(.575,.59,r)*fall(.925,.94,r);
    col=mix(vec3(.90,.64,.28),vec3(.035,.165,.125)*(.8+.5*fb(s*2.)),in0);
    metal=1.-in0;pig=vec3(.95,.76,.42);soft=.03;
  }
  if(!front&&kind>.5)col*=.8;
  col=mix(col,pig,ink*(metal>.5?.9:.94));
  vec3 L=normalize(vec3(lamp*1.15,.8));
  float d=max(dot(N,L),0.),fr=.045+.75*pow(1.-max(N.z,0.),4.);
  vec3 en=room(reflect(vec3(0.,0.,-1.),N),soft);
  vec3 o=col*(.27+.92*d)*(1.-metal*.72)+en*(fr+gloss*.14)*(1.-metal)*(1.-ink*.6)+col*en*metal*1.75*(1.-ink*.55);
  if(front){
    float ao=mix(.62,1.,smoothstep(0.,.1,abs(r-.535)));
    ao=mix(1.,ao,step(r,.64))*mix(.84,1.,smoothstep(.56,.66,r));
    o*=ao;
  }
  o=mix(o,vec3(.018,.013,.01),hole);
  o=mix(o,kind>.5&&kind<1.5?vec3(.86,.25,.08):vec3(1.5,1.02,.52),sheen*.92);
  o+=vec3(1.5,.72,.26)*spark*(.25+.9*tap(uv,0.));
  o*=lit;
  o=o/(1.+max(max(o.r,o.g),o.b)*.12);
  gl_FragColor=vec4(pow(max(o,0.),vec3(.86)),1.);
}`

/** A soft round shadow. */
export const SHADOW_VS = `attribute vec2 q;uniform vec2 c,size;uniform float R;varying vec2 u;
void main(){u=q;vec2 s=c+q*R;gl_Position=vec4(s.x/size.x*2.-1.,1.-s.y/size.y*2.,0.,1.);}`
export const SHADOW_FS = `precision mediump float;varying vec2 u;uniform float k,e;
void main(){float a=k*(1.-smoothstep(1.-e,1.,length(u)));gl_FragColor=vec4(vec3(.03,.018,.01)*a,a);}`
