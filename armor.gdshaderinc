// Paint and light of every hull. armor.gdshader draws single models with it,
// hull.gdshader whole batches that move by themselves.
// CUT adds holes: breaches, construction ghosts and boats under water. The
// plain version must never discard. The graphics card then draws only the
// nearest surface of a crowd of vehicles, not every one hidden behind it.
#include "res://damage.gdshaderinc"
#include "res://real.gdshaderinc"
#include "res://atmosphere.gdshaderinc"
uniform sampler2D atlas:filter_linear_mipmap;
uniform vec3 team;
uniform bool blueprint=false;
uniform float scorch=0.;
uniform float depth_mix=0.;
varying vec3 n;
varying float h;
varying vec2 site_point;
varying vec3 part_n;
varying vec3 part_sun;
#ifdef PORTRAIT
// pictures.gd photographs a part from every side. First the paint, with the
// owner's color left gray, then how far each spot lies in front of the middle
// of the part and how much of the owner's color it wears.
uniform bool sizes=false;
uniform float reach=1.;
uniform vec3 middle=vec3(0.);
varying float ahead;
#endif
#ifdef CROWD
#include "res://crowd.gdshaderinc"
// Which piece this is: 0 the hull, 1 the turret, 2 the barrel.
uniform int role=0;
uniform vec3 rest=vec3(0.);
// The barrel pitches about its root and kicks back when it fires.
uniform vec3 trunnion=vec3(0.);
uniform float recoil=0.;
uniform bool lifts=false;
uniform bool rocks=false;
mat3 about_x(float a){float c=cos(a),s=sin(a);return mat3(vec3(1.,0.,0.),vec3(0.,c,s),vec3(0.,-s,c));}
mat3 about_y(float a){float c=cos(a),s=sin(a);return mat3(vec3(c,0.,-s),vec3(0.,1.,0.),vec3(s,0.,c));}
mat3 about_z(float a){float c=cos(a),s=sin(a);return mat3(vec3(c,s,0.),vec3(-s,c,0.),vec3(0.,0.,1.));}
void vertex(){
 // Per hull: where, how far turned and aimed at both ends of this step, the
 // tick of the last shot, how it leans and how high the gun is raised.
 float t=step_share(MODEL_MATRIX),yaw=step_yaw(MODEL_MATRIX,t);
 float gun=turn_mix(MODEL_MATRIX[3].x,MODEL_MATRIX[3].y,t),rel=gun-yaw;
 float fire=max(0.,(battle_clock-MODEL_MATRIX[3].z)*.1);
 float rock=rocks&&fire<.25?.045*sin(fire*25.)*(1.-fire/.25):0.;
 float pitch=mix(INSTANCE_CUSTOM.r,INSTANCE_CUSTOM.g,t),roll=mix(INSTANCE_CUSTOM.b,INSTANCE_CUSTOM.a,t);
 mat3 pose=about_y(-yaw)*about_x(roll-rock*sin(rel))*about_z(pitch+rock*cos(rel));
 vec3 at=rest;
 mat3 own=mat3(1.);
 float lift=step_lift(MODEL_MATRIX,t);
 if(role>0)own=about_y(-rel);
 if(role==1&&lifts)own=own*about_z(lift);
 if(role==2){
  mat3 aim=own*about_z(lift);
  float kick=recoil*pow(max(0.,1.-fire/.24),2.);
  at+=own*trunnion-aim*trunnion-aim[0]*kick;
  own=aim;
 }
 pose=pose*own;
 mat3 hull_pose=about_y(-yaw)*about_x(roll-rock*sin(rel))*about_z(pitch+rock*cos(rel));
 vec3 world=step_place(MODEL_MATRIX,t)+hull_pose*at+pose*VERTEX;
 n=pose*NORMAL;
 h=VERTEX.y;
 part_n=NORMAL;
 part_sun=normalize(transpose(pose)*REAL_SUN);
 site_point=vec2(0.);
 VERTEX=(VIEW_MATRIX*vec4(world,1.)).xyz;
 NORMAL=normalize(mat3(VIEW_MATRIX)*n);
}
#else
void vertex(){
 n=normalize(mat3(MODEL_MATRIX)*NORMAL);
 h=VERTEX.y;
 part_n=NORMAL;
 part_sun=normalize(transpose(mat3(MODEL_MATRIX))*REAL_SUN);
#ifdef PORTRAIT
 ahead=dot(vec3(.612372,.5,.612372),mat3(MODEL_MATRIX)*(VERTEX-middle));
#endif
 site_point=vec2(.707107*(VERTEX.x-VERTEX.z),.353553*(VERTEX.x+VERTEX.z)-.866025*VERTEX.y);
}
#endif
// Matches sprite.gdshader. outlines.gdshader reads it back.
float owner_key(vec3 c){
 vec3 q=floor(clamp(c,0.,1.)*vec3(7.,7.,3.)+.5);
 return (q.r*32.+q.g*4.+q.b)/255.;
}
void fragment(){
#ifdef PORTRAIT
 if(sizes){
  float mark=round(COLOR.a*8.);
  ALBEDO=vec3(clamp(.5+ahead/(2.*reach),0.,1.),mark>7.5||mark>4.5&&mark<6.5?1.:0.,0.);
 }else
#endif
 if(CAMERA_VISIBLE_LAYERS==2u){
  float z=FRAGCOORD.z*255.;
  ALBEDO=vec3(floor(z)/255.,fract(z),owner_key(team));
 }else{
  vec3 a=normalize(n);
  if(dot(a,vec3(.612,.5,.612))<0.)a=-a;
  // Two marks above the material numbers select the realistic look.
  float mark=round(COLOR.a*8.);
  if(mark>6.5){
   // The owner's color fades to service paint but keeps its hue.
   float mid=.5*(max(team.r,max(team.g,team.b))+min(team.r,min(team.g,team.b)));
   vec3 tone=mix(vec3(mid),team,.8)*.52;
   vec3 face=dot(n,vec3(.612,.5,.612))<0.?-normalize(part_n):normalize(part_n);
   vec3 look=real_color(mark>7.5?tone:COLOR.rgb,UV,UV2,face,a,part_sun,floor(FRAGCOORD.xy));
   look=mix(look,vec3(.15,.128,.105)+look*.46,scorch);
#ifdef CUT
   if(depth_mix>0.){
    if(mod(floor(FRAGCOORD.x)+floor(FRAGCOORD.y),2.)<depth_mix*.9)discard;
    look=mix(look,vec3(.045,.24,.31)+look*.18,depth_mix);
   }
#endif
#ifdef PORTRAIT
   ALBEDO=look;
#else
   ALBEDO=mark>7.5||blueprint?look:field_tone(look);
#endif
  }else{
  float d=max(0.,dot(a,REAL_SUN));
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
#ifdef CUT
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
#endif
  vec3 lit_color=base*shade*clamp(.72+h*.48,.65,1.)+grain*.049;
#ifdef PORTRAIT
  ALBEDO=lit_color;
#else
  ALBEDO=id>3.5||blueprint?lit_color:field_tone(lit_color);
#endif
  }
 }
}
