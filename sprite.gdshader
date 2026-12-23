shader_type spatial;
render_mode cull_disabled,unshaded,depth_prepass_alpha;
#include "res://damage.gdshaderinc"
uniform sampler2D sheet:filter_linear_mipmap;
uniform sampler2D sight:filter_linear_mipmap,repeat_disable;
uniform vec4 rect;
uniform float anchor;
uniform vec4 upper_rect;
uniform vec2 shift;
uniform vec3 team;
uniform bool is_ground=false;
uniform bool projected_ground=false;
uniform bool blueprint=false;
uniform bool steel=false;
// Up to four solid boxes (in the sprite's own units, origin at its foot)
// that stand in for the drawn structure. Each vertex is put where the
// view ray through it first meets one of them, or on the ground. A gate
// uses this so units in its opening are drawn in front of the far tower
// and under nothing, while the towers still hide what is behind them.
uniform int boxes=0;
uniform vec3 box_lo[4];
uniform vec3 box_hi[4];
void vertex(){
 if(!is_ground&&boxes>0){
  float x=VERTEX.x;
  float y=VERTEX.y+anchor-.5;
  vec3 g=vec3(.707107*x-1.414214*y,0.,-.707107*x-1.414214*y);
  // The view direction: moving along it keeps the screen position.
  vec3 c=vec3(.612372,.5,.612372);
  float best=0.;
  for(int i=0;i<4;i++){
   if(i>=boxes)break;
   vec3 t0=(box_lo[i]-g)/c,t1=(box_hi[i]-g)/c;
   vec3 lo=min(t0,t1),hi=max(t0,t1);
   float a=max(max(lo.x,lo.y),lo.z),b=min(min(hi.x,hi.y),hi.z);
   if(a<=b&&b>best)best=b;
  }
  VERTEX=g+c*best;
 }else if(!is_ground){
  float x=VERTEX.x;
  float y=VERTEX.y+anchor-.5;
  // Preserve the baked screen projection but put the entire field on
  // the terrain plane, including the back half under passing troops.
  float foot=(projected_ground?-y:max(0.,-y))*1.414214;
  VERTEX=vec3(x*.707107+foot,projected_ground?0.:max(0.,y)*1.1547,-x*.707107+foot);
 }else{
  VERTEX=vec3(VERTEX.x,0.,-VERTEX.y);
  UV=vec2(.5+VERTEX.x*.5-VERTEX.z*.5,.5+VERTEX.x*.5+VERTEX.z*.5);
 }
}
void fragment(){
 vec4 texel=texture(sheet,rect.xy+UV*rect.zw);
 if(upper_rect.z>0.){
  vec2 c=UV-shift;
  if(min(c.x,c.y)>0. && max(c.x,c.y)<1.){
   vec4 mount=texture(sheet,upper_rect.xy+c*upper_rect.zw);
   texel.rgb=mix(texel.rgb,mount.rgb,mount.a);
   texel.a=max(texel.a,mount.a);
  }
 }
 if(texel.a<.32)discard;
 vec3 c=texel.rgb;
 if(c.b>c.r*1.32&&c.b>c.g*1.16)c=team*clamp(c.b*1.25,.3,1.24);
 if(steel){
  float l=dot(texel.rgb,vec3(.30,.55,.15));
  c=mix(vec3(.105,.14,.18),vec3(.83,.90,.95),smoothstep(.10,.82,l));
  c+=vec3(.20,.21,.22)*smoothstep(.66,.96,l);
 }
 if(break_a.z>0.){
  vec2 spot=(UV-vec2(.5,anchor))*damage_span;
  // Projected height runs toward negative y.
  if(breached(spot,!is_ground&&!projected_ground&&spot.y<-.12))discard;
  c=fractured(c,spot);
 }
 if(blueprint){
  if(mod(floor(FRAGCOORD.x)+2.*floor(FRAGCOORD.y),4.)<1.)discard;
  c=mix(c,vec3(.40,.67,.81),.51);
 }
 vec2 pos=MODEL_MATRIX[3].xz/208.;
 float f=textureLod(sight,pos,1.).r;
 ALBEDO=c*mix(vec3(.088,.125,.165),vec3(1.),f);
 ALPHA=texel.a;
}
