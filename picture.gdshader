shader_type spatial;
render_mode cull_disabled,unshaded,depth_prepass_alpha,skip_vertex_transform;
// Vehicles of one kind as pictures, drawn together by crowd.gd. pictures.gd
// takes them when a kind first appears: the hull and the turret from every
// side, with the paint and light of the real model, and how deep every spot
// lies. So a tank costs two flat squares, and still hides what is behind it.
#include "res://crowd.gdshaderinc"
#include "res://atmosphere.gdshaderinc"
uniform sampler2D paint:filter_linear_mipmap,repeat_disable;
uniform sampler2D solid:filter_linear_mipmap,repeat_disable;
uniform vec3 team;
uniform int role=0;
uniform vec3 rest=vec3(0.);
uniform vec3 middle=vec3(0.);
// Half width, half height and half depth of a picture, in tiles.
uniform vec3 half_size=vec3(1.);
uniform vec2 cells=vec2(8.,8.);
uniform bool rocks=false;
varying flat vec2 cell;
varying flat vec2 facing;
const vec3 RIGHT=vec3(.707107,0.,-.707107),UP=vec3(-.353553,.866025,-.353553),NEAR=vec3(.612372,.5,.612372);
vec3 spin(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}
void vertex(){
 float t=step_share(MODEL_MATRIX),yaw=step_yaw(MODEL_MATRIX,t);
 float gun=turn_mix(MODEL_MATRIX[3].x,MODEL_MATRIX[3].y,t),rel=gun-yaw;
 float fire=max(0.,(battle_clock-MODEL_MATRIX[3].z)*.1);
 float rock=rocks&&fire<.25?.045*sin(fire*25.)*(1.-fire/.25):0.;
 float pitch=mix(INSTANCE_CUSTOM.r,INSTANCE_CUSTOM.g,t)+rock*cos(rel);
 float roll=mix(INSTANCE_CUSTOM.b,INSTANCE_CUSTOM.a,t)-rock*sin(rel);
 float n=cells.x*cells.y,way=role==0?yaw:gun,turn=way/6.2831853*n,frame=floor(turn+.5);
 float off=(turn-frame)*6.2831853/n;
 frame=mod(frame,n);
 cell=vec2(mod(frame,cells.x),floor(frame/cells.x));
 facing=vec2(way,0.);
 // The seat of this part on a hull that leans.
 vec3 seat=vec3(rest.x-pitch*rest.y,rest.y+pitch*rest.x-roll*rest.z,rest.z+roll*rest.y);
 vec3 at=step_place(MODEL_MATRIX,t)+spin(seat,-yaw)+spin(middle,-way);
 // Between two pictures, turn the last one the rest of the way as if it lay
 // flat on the ground. The next picture then follows without a jump.
 vec2 p=VERTEX.xy*half_size.xy;
 float a=p.x,b=-2.*p.y,c=cos(off),s=sin(off);
 p=vec2(a*c-b*s,-.5*(b*c+a*s));
 vec3 world=at+RIGHT*p.x+UP*p.y;
 // The hull dips and rises by its ends.
 vec3 ahead=spin(vec3(1.,0.,0.),-way),aside=spin(vec3(0.,0.,1.),-way);
 vec3 flat_spot=RIGHT*p.x+vec3(.707107,0.,.707107)*(-2.*p.y);
 world+=UP*.866*(dot(flat_spot,ahead)*(role==0?pitch:pitch*cos(rel)+roll*sin(rel))-dot(flat_spot,aside)*(role==0?roll:roll*cos(rel)-pitch*sin(rel)));
 VERTEX=(VIEW_MATRIX*vec4(world,1.)).xyz;
}
// Matches sprite.gdshader. outlines.gdshader reads it back.
float owner_key(vec3 c){
 vec3 q=floor(clamp(c,0.,1.)*vec3(7.,7.,3.)+.5);
 return (q.r*32.+q.g*4.+q.b)/255.;
}
void fragment(){
 vec2 at=(cell+UV)/cells;
 vec4 color=texture(paint,at);
 if(color.a<.32)discard;
 vec4 shape=texture(solid,at)/max(color.a,.01);
 float deep;
 vec4 clip=PROJECTION_MATRIX*vec4(VERTEX.xy,VERTEX.z+(shape.r-.5)*2.*half_size.z,1.);
#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
 deep=clip.z/clip.w*.5+.5;
#else
 deep=clip.z/clip.w;
#endif
 DEPTH=deep;
 ALPHA_SCISSOR_THRESHOLD=.32;
 if(CAMERA_VISIBLE_LAYERS==2u){
  float z=deep*255.;
  ALBEDO=vec3(floor(z)/255.,fract(z),owner_key(team));
  ALPHA=1.;
 }else{
  vec3 c=color.rgb/color.a;
  float mid=.5*(max(team.r,max(team.g,team.b))+min(team.r,min(team.g,team.b)));
  c=mix(c,c*mix(vec3(mid),team,.66)/.5,shape.g);
  ALBEDO=shape.g>.01?c:field_tone(c);
  ALPHA=color.a;
 }
}
