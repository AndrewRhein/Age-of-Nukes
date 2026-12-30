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
   float a=atan(x.y,x.x)+t*(sea?.94:2.55)-h*2.4+(sea?4.9*r:.22*r);
   vec2 swirl=vec2(cos(a),sin(a));
   if(sea){
    mask=(1.-smoothstep(.74,1.08,r))*smoothstep(.09,.23,r)*(1.-smoothstep(.09,.46,h));
    mask*=.59+.35*sin(4.*a+2.*n(vec3(x*6.,t*.31)));
    q=vec3(swirl*r*7.,h*10.-t*.55);
   }else{
    float tube=.085+.11*h+.097*h*h+.15*exp(-h*8.);
    mask=(1.-smoothstep(tube*.52,tube*1.32,r))*(1.-smoothstep(2.17,2.65,h));
    q=vec3(swirl*r*6.8,h*5.2-t*2.1);
   }
   light=.32+.42*dot(normalize(x+.001),vec2(-1.,.1))+.1*h;
  }else if(kind==2){
   x+=vec2(h*.26,-h*.22);
   mask=1.-smoothstep(.43,1.,length(vec3(x,(h-.19)*1.39)));
   mask*=.86+.14*sin(10.*x.x+7.*x.y+age*.8);
   q=vec3(x*5.2+t*.38,h*6.-t*.94);
   light=.24+h*.96-x.x*.24;
  }else if(kind==3){
   x+=vec2(.32,-.19)*h;
   r=length(x);
   mask=(1.-smoothstep(.62,1.,r))*(1.-smoothstep(.12,1.12,h));
   q=vec3(x*8.+t*.24,h*4.-t*3.6);
  }else{
   float front=fract(age)*1.1;
   mask=(1.-smoothstep(.64,1.,r))*(1.-smoothstep(.01,kind==4?.26:.38,h));
   if(kind==4)mask*=.44+.55*exp(-abs(front-r)*6.);
   q=vec3(x*5.+t*.38,h*8.-t*1.6);
  }
  if(mask<.006)continue;
  float f=billow(q+seed+.8*n(q*.68));
  float d=smoothstep(.15,.66,mask*.75+f-.44)*mask;
  vec3 col=mix(vec3(.10,.12,.155),vec3(.93,.95,.98),clamp(light+1.2*(f-.5),0.,1.));
  float density=1.85;
  if(kind<3){
   float shadow=billow(q+seed+vec3(-.57,.26,.64));
   float sunlight=clamp(.49+.98*(f-shadow)+.84*(light-.5),0.,1.);
   col=mix(vec3(.115,.135,.159),vec3(.98,.96,.93),sunlight);
   if(kind==1)col=mix(col,vec3(.68,.81,.9),.26);
   if(kind==0)col=mix(col,vec3(.36,.26,.17),.65*exp(-h*3.));
   d*=smoothstep(.16,.62,f+.18*mask);
   density=kind==1?2.32:2.45;
  }
  if(kind>=4){
   col=kind==4?mix(vec3(.33,.23,.16),vec3(.87,.76,.58),f):mix(vec3(.16,.24,.08),vec3(.79,.89,.39),f);
   density=kind==4?.56:.56;
  }
  if(kind==3){
   float heat=clamp((f-.35)*3.4-h*2.28+.53+.24*sin(r*28.+age*2.),0.,1.);
   col=mix(vec3(.12,.105,.105)+.15*f,vec3(1.,.18,.008),smoothstep(.04,.46,heat));
   col+=vec3(.6,.78,.28)*smoothstep(.54,1.,heat);
   d*=.29+heat; density=2.28;
  }
  d*=smoothstep(.0,.068,h);
  float alpha=1.-exp(-ds*d*density);
  acc+=vec4(col,1.)*alpha*(1.-acc.a);
  if(acc.a>.985)break;
 }
 ALBEDO=acc.rgb/max(.001,acc.a);
 ALPHA=acc.a*fade*(kind==2?.83:.97);
}
