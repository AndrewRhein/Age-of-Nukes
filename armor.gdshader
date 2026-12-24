shader_type spatial;
render_mode cull_disabled, unshaded;
#include "res://damage.gdshaderinc"
uniform sampler2D atlas:filter_linear_mipmap;
uniform vec3 team;
uniform bool blueprint=false;
uniform float scorch=0.;
uniform float depth_mix=0.;
varying vec3 n;
varying float h;
varying vec2 site_point;
void vertex(){
 n=normalize(mat3(MODEL_MATRIX)*NORMAL);
 h=VERTEX.y;
 site_point=vec2(.707107*(VERTEX.x-VERTEX.z),.353553*(VERTEX.x+VERTEX.z)-.866025*VERTEX.y);
}
// Matches sprite.gdshader. outlines.gdshader reads it back.
float owner_key(vec3 c){
 vec3 q=floor(clamp(c,0.,1.)*vec3(7.,7.,3.)+.5);
 return (q.r*32.+q.g*4.+q.b)/255.;
}
void fragment(){
 if(CAMERA_VISIBLE_LAYERS==2u){
  float z=FRAGCOORD.z*255.;
  ALBEDO=vec3(floor(z)/255.,fract(z),owner_key(team));
 }else{
  vec3 a=normalize(n);
  if(dot(a,vec3(.612,.5,.612))<0.)a=-a;
  float d=max(0.,dot(a,normalize(vec3(-.89,1.,-.29))));
  float shade=.585+.155*a.y+.458*d+.082*pow(d,9.);
  float id=round(COLOR.a*8.)-1.;
  vec3 base=id>3.5?team:COLOR.rgb;
  if(id>=0.&&id<3.5){
   vec2 q=UV/6.;
   vec2 cell=vec2(mod(id,2.),floor(id*.5));
   float val=textureGrad(atlas,(cell+.024+.952*fract(q))*.5,dFdx(q)*.478,dFdy(q)*.478).g/(id<1.5?.287:.57);
   base*=mix(1.,clamp(val,.32,1.94),id<1.5?.88:.61);
  }
  float grain=fract(sin(dot(floor(FRAGCOORD.xy),vec2(11.133,72.327)))*4182.28)-.5;
  if(id<0.)base*=1.18;
  // A burnt-out wreck: charred paint with only a trace of its camouflage.
 base=mix(base,vec3(.085,.074,.064)+base*.26,scorch);
  // Open the outer wall only. The inside of the far wall stays and takes
  // the dark cavity color, so a breach reads as a hollow, not a cutout.
  if(break_a.z>0.){
   if(FRONT_FACING&&breached(site_point,h>.15))discard;
   base=fractured(base,site_point);
  }
  if(depth_mix>0.){
   if(mod(floor(FRAGCOORD.x)+floor(FRAGCOORD.y),2.)<depth_mix*.9)discard;
   base=mix(base,vec3(.045,.24,.31)+base*.18,depth_mix);
  }
  if(blueprint){
   if(mod(floor(FRAGCOORD.x)+2.*floor(FRAGCOORD.y),4.)<1.)discard;
   base=mix(base,vec3(.40,.67,.81),.51);
  }
  ALBEDO=base*shade*clamp(.72+h*.48,.65,1.)+grain*.049;
 }
}
