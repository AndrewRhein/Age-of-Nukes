shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,depth_test_disabled,fog_disabled;
uniform sampler2D cells : repeat_enable,filter_linear;
uniform int kind;
uniform float age;
uniform float fade;
uniform float width;
uniform float high;
uniform float radius;
uniform float seed;
uniform int samples=36;
float n(vec3 p){
 vec3 f=fract(p); f=f*f*(3.-2.*f);
 vec3 i=floor(p);
 vec2 uv=i.xy+vec2(37.,17.)*i.z+f.xy;
 vec2 q=textureLod(cells,(uv+.5)/256.,0.).rg;
 return mix(q.x,q.y,f.z);
}
float billow(vec3 p){
 return .56*n(p)+.26*n(2.13*p+3.7)+.13*n(p*4.25)+.05*n(p*8.6);
}
void vertex(){
 MODELVIEW_MATRIX=VIEW_MATRIX*mat4(INV_VIEW_MATRIX[0],INV_VIEW_MATRIX[1],INV_VIEW_MATRIX[2],MODEL_MATRIX[3]);
}
void fragment(){
 vec3 eye=INV_VIEW_MATRIX[2].xyz;
 vec3 p0=INV_VIEW_MATRIX[0].xyz*(UV.x-.5)*width+INV_VIEW_MATRIX[1].xyz*(.5-UV.y)*width+vec3(0.,high,0.);
 float off=dot(p0,eye);
 float bound=radius*1.18;
 if(kind==0)bound=radius*2.0;
 float halfpath=sqrt(max(0.,bound*bound-dot(p0-vec3(0.,high,0.),p0-vec3(0.,high,0.))));
 float ds=2.*halfpath/float(samples);
 float jitter=fract(52.982*fract(dot(FRAGCOORD.xy,vec2(.06711056,.00583715))));
 vec3 pos=p0+eye*(halfpath-jitter*ds);
 vec4 acc=vec4(0.);
 float t=age+seed;
 for(int i=0;i<samples;i++){
  vec3 p=pos;pos-=eye*ds;
  if(p.y<.02)continue;
  float h=p.y/radius;
  vec2 x=p.xz/radius;
  float r=length(x);
  float mask=0.;
  vec3 q=vec3(0.);
  float light=.5;
  if(kind==0 || kind==1){
   bool sea=kind==1;
   if(h>(sea?.63:2.65))continue;
   x-=vec2(sin(2.7*h+t),cos(2.*h+t))*.07*h;
   r=length(x);
   float a=atan(x.y,x.x)+t*(sea?1.6:3.)-h*2.4+(sea?4.9*r:.22*r);
   vec2 swirl=vec2(cos(a),sin(a));
   if(sea){
    mask=(1.-smoothstep(.74,1.08,r))*smoothstep(.09,.23,r)*(1.-smoothstep(.09,.46,h));
    mask*=.58+.42*sin(4.*a);
    q=vec3(swirl*r*5.,h*7.-t*.55);
   }else{
    float tube=.085+.11*h+.097*h*h+.15*exp(-h*8.);
    mask=(1.-smoothstep(tube*.52,tube*1.32,r))*(1.-smoothstep(2.17,2.65,h));
    q=vec3(swirl*r*3.9,h*3.4-t*1.35);
   }
   light=.48+.38*dot(normalize(x+.001),vec2(-1.,.1))+.1*h;
  }else if(kind==2){
   mask=1.-smoothstep(.46,1.,length(vec3(x,(h-.12)*1.45)));
   q=vec3(x*4.+t*.23,h*4.-t*.45);
   light=.24+h*.96-x.x*.24;
  }else{
   mask=(1.-smoothstep(.66,1.,r))*(1.-smoothstep(.08,.94,h));
   q=vec3(x*6.+t*.24,h*4.-t*3.6);
  }
  if(mask<.006)continue;
  float f=billow(q+seed);
  float d=smoothstep(.15,.66,mask*.75+f-.44)*mask;
  vec3 col=mix(vec3(.10,.12,.155),vec3(.93,.95,.98),clamp(light+1.2*(f-.5),0.,1.));
  float density=1.85;
  if(kind==1){col=mix(vec3(.13,.32,.4),vec3(1.),f*.94+.24);density=2.6;}
  if(kind==3){
   float heat=clamp((f-.3)*2.8-h*2.3+.32,0.,1.);
   col=mix(vec3(.12,.105,.105)+.15*f,vec3(1.,.18,.008),smoothstep(.04,.46,heat));
   col+=vec3(.6,.78,.28)*smoothstep(.54,1.,heat);
   d*=.68; density=2.45;
  }
  float alpha=1.-exp(-ds*d*density);
  acc+=vec4(col,1.)*alpha*(1.-acc.a);
  if(acc.a>.985)break;
 }
 ALBEDO=acc.rgb/max(.001,acc.a);
 ALPHA=acc.a*fade*(kind==2?.86:.97);
}