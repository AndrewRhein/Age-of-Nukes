shader_type spatial;
render_mode cull_disabled,unshaded,depth_prepass_alpha;
#include "res://damage.gdshaderinc"
#include "res://atmosphere.gdshaderinc"
// Tiles along one side of the map (visuals.gd resize_map).
global uniform float map_edge;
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
// Screen-door fade for rubble being cleared away: 0 solid, 1 gone.
uniform float fade=0.;
uniform bool steel=false;
// Up to four solid boxes (in the sprite's own units, origin at its foot)
// that stand in for the drawn structure. Each vertex is put where the
// view ray through it first meets one of them, or on the ground. A gate
// uses this so units in its opening are drawn in front of the far tower
// and under nothing, while the towers still hide what is behind them.
uniform int boxes=0;
uniform vec3 box_lo[4];
uniform vec3 box_hi[4];
// Half extents of the solid lot under a building frame, in world tiles
// along x and z. Zero for troops, trees and other upright sprites.
uniform vec2 lot=vec2(0.);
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
// Owner color in one 8-bit channel, 3 bits red, 3 green, 2 blue. outlines.gdshader reads it back.
float owner_key(vec3 c){
 vec3 q=floor(clamp(c,0.,1.)*vec3(7.,7.,3.)+.5);
 return (q.r*32.+q.g*4.+q.b)/255.;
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
 // Alpha 254 marks blue paint that is not the player's colour (tools/stages.mjs).
 bool owner_paint=c.b>c.r*1.32&&c.b>c.g*1.16&&!(texel.a>.994&&texel.a<.998);
 if(owner_paint)c=team*clamp(c.b*1.25,.3,1.24);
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
 if(fade>0.&&fract(sin(dot(floor(FRAGCOORD.xy),vec2(12.9898,78.233)))*43758.5453)<fade)discard;
 if(blueprint){
  if(mod(floor(FRAGCOORD.x)+2.*floor(FRAGCOORD.y),4.)<1.)discard;
  c=mix(c,vec3(.40,.67,.81),.51);
 }
 // The quad has only four corners, so its surface is one slanted plane:
 // without this the lower half of every building floats out over the
 // troops standing in front of it. Give each pixel the depth of the solid
 // it shows instead: the footprint prism's front walls for anything above
 // their base, the ground for everything below. Troops can never stand
 // inside a lot, so whatever is in front of a wall draws over it and
 // whatever is behind the building stays hidden.
 // A gate's stand-in boxes already give its surface real depth.
 float deep=FRAGCOORD.z;
 if(!is_ground&&!projected_ground&&boxes==0){
  float r=UV.x-.5,v=anchor-UV.y;
  vec2 side=lot*1.414214/max(length(MODEL_MATRIX[0].xyz),.0001);
  float edge=(side.x+side.y)*.5;
  float face=min(side.x-clamp(r,-edge,edge),side.y+clamp(r,-edge,edge));
  float up=(v+.5*face)*1.154701;
  vec2 rf=up>=0.?vec2(r,face):vec2(r,-2.*v);
  vec3 solid=vec3((rf.y+rf.x)*.707107,max(up,0.),(rf.y-rf.x)*.707107);
  vec4 clip=PROJECTION_MATRIX*VIEW_MATRIX*MODEL_MATRIX*vec4(solid,1.);
#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
  deep=clip.z/clip.w*.5+.5;
#else
  deep=clip.z/clip.w;
#endif
 }
 // A raised floor tile (a bridge deck) is drawn flat on the terrain, so its
 // upper part lands on the tile behind it. Give those pixels the depth of the
 // point where their view ray enters the tile's own footprint, so the nearer
 // deck draws over the tile behind and over troops standing under it, while
 // everything over its own footprint keeps the depth of the ground.
 if(projected_ground&&lot.x>0.){
  vec3 g=(INV_VIEW_MATRIX*vec4(VERTEX,1.)).xyz;
  vec2 back=MODEL_MATRIX[3].xz-lot-g.xz;
  float t=max(max(back.x,back.y),0.)/.612372;
  if(t>0.){
   vec4 clip=PROJECTION_MATRIX*VIEW_MATRIX*vec4(g+vec3(.612372,.5,.612372)*t,1.);
#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
   deep=clip.z/clip.w*.5+.5;
#else
   deep=clip.z/clip.w;
#endif
  }
 }
 DEPTH=deep;
 ALPHA_SCISSOR_THRESHOLD=.32;
 // Silhouette pass (outlines.gd): the same depth in two channels, plus the owner.
 if(CAMERA_VISIBLE_LAYERS==2u){
  float z=deep*255.;
  ALBEDO=vec3(floor(z)/255.,fract(z),owner_key(team));
  ALPHA=1.;
 }else{
 vec2 pos=MODEL_MATRIX[3].xz/map_edge;
 float f=textureLod(sight,pos,1.).r;
 ALBEDO=((owner_paint&&!steel)||blueprint?c:field_tone(c))*mix(vec3(.088,.125,.165),vec3(1.),f);
 ALPHA=texel.a;
 }
}
