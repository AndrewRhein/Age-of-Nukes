shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,fog_disabled;
uniform int kind;
uniform float age;
uniform float fade;
uniform vec3 hue : source_color;
uniform sampler2D cells : repeat_enable,filter_linear;
float hash(vec2 x){return texture(cells,(x+.5)/256.).r;}
float wave(float d,float w){return exp(-abs(d)/w);}
void fragment(){
 vec2 p=UV*2.-1.;
 float r=length(p);
 float a=atan(p.y,p.x);
 float t=age;
 float u=fract(t*.78);
 float n=hash(p*9.);
 float border=1.-smoothstep(.84,1.,r);
 vec3 c=hue;
 float f=wave(r-.96,.005)*.24+border*.035;
 if(kind==0){
  float angle=mod(a+t*1.85,6.28318);
  float grid=min(abs(fract(p.x*6.+.5)-.5),abs(fract(p.y*6.+.5)-.5));
  f+=border*(.52*exp(-angle*2.)+.76*exp(-angle*80.)+.08*wave(grid,.012));
  f+=.3*wave(fract(3.125*r+.5)-.5,.018);
 }else if(kind==1){
  float r0=fract(t*.87);
  float arc=r-r0+.025*sin(a*23.+t*15.)+.06*(hash(p*28.+floor(t*17.))-.5);
  f+=wave(arc,.014)+.57*wave(r-r0,.1)+.42*wave(r-.75*r0,.014);
  c+=vec3(.65)*wave(arc,.025);
 }else if(kind==2){
  vec2 z=p*4.4+.21*vec2(hash(p*26.),hash(25.*p+3.))+.06*hash(p*89.);
  vec2 id=floor(z);
  float one=9.;float two=9.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 b=id+vec2(float(i),float(j));
   float d=length(b+vec2(hash(b),hash(b+12.))-z);
   two=min(two,max(one,d));one=min(one,d);
  }
  float crack=two-one;
  f=border*(.14+.96*wave(crack,.078)+.3*wave(crack,.21))*smoothstep(0.,.32,age-r*.64);
  c=mix(vec3(.075,.04,.015),vec3(.52,.40,.27),wave(crack,.019)*(.6+.4*sin(t*6.28-r*5.)));
 }else if(kind==3){
  f=border*(.16*wave(r-u,.016)+.08*wave(r-u+.1,.012));
 }else if(kind==4){
  f=border*(.22+.56*n)*(.75+.25*sin(10.*t+n*9.));
 }else if(kind==5){
  f=border*(.08+.18*wave(r-u,.06))*n;
 }else if(kind==7){
  float front=.49+.5*(1.-exp(-1.56*t));
  f=(.45*wave(r-front,.013)+.28*wave(r-front,.094))*exp(-1.26*t);
  f+=wave(r-.62,.096)*(.07+.15*pow(.5+.5*sin(a*5.-t*7.),4.));
 }else if(kind==8){
  float crest=hash(vec2(r*38.,sin(3.*a+r*12.+t*2.5)*1.7)+p*4.);
  c=mix(vec3(.055,.22,.28),vec3(.75,.92,.95),smoothstep(.53,.84,crest));
  f=border*smoothstep(.12,.6,r)*(.29+.69*smoothstep(.6,.93,crest));
 }else{
  f=border*(.24+.46*n);
 }
 ALBEDO=c;
 ALPHA=fade*min(1.,f)*(1.-smoothstep(.975,1.,r));
}
