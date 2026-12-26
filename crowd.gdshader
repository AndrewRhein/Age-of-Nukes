shader_type spatial;
render_mode cull_disabled,unshaded,depth_prepass_alpha,skip_vertex_transform;
// Soldiers and workers of one sheet, drawn together by crowd.gd: the same
// upright sprite as sprite.gdshader. The step and the frame of the walk come
// from the match clock, so a marching army needs no script.
#include "res://crowd.gdshaderinc"
global uniform float map_edge;
uniform sampler2D sheet:filter_linear_mipmap;
uniform sampler2D sight:filter_linear_mipmap,repeat_disable;
uniform vec2 cells;
uniform float anchor;
uniform float size=1.;
uniform float strides=8.;
uniform float stride_length=1.;
uniform float work_frames=1.;
// aim, fire, low fire, lowest kneeling frame
uniform vec4 shots=vec4(-1.);
uniform vec3 colors[12];
varying flat vec3 root;
varying flat float wide;
varying flat vec2 cell;
varying flat vec3 team;
void vertex(){
 float t=step_share(MODEL_MATRIX),yaw=step_yaw(MODEL_MATRIX,t);
 root=step_place(MODEL_MATRIX,t);
 // Trees come in many sizes. Soldiers leave this at zero.
 wide=INSTANCE_CUSTOM.a>0.?size*INSTANCE_CUSTOM.a:size;
 team=colors[int(INSTANCE_CUSTOM.b+.5)];
 float pose=floor(INSTANCE_CUSTOM.r+.5),mode=floor(INSTANCE_CUSTOM.g+.5);
 float fire=(battle_clock-MODEL_MATRIX[3].z)*.1,low=0.;
 // 0 stand, 1 walk, 2 work, 3 stand but strike back, 4 kneel
 if(mode==1.)pose+=mod(floor(mix(MODEL_MATRIX[3].x,MODEL_MATRIX[3].y,t)*strides/stride_length),strides);
 else if(mode==2.)pose+=mod(floor(battle_clock*.9)+MODEL_MATRIX[3].x,work_frames);
 else if(mode==3.){if(fire>=0.&&fire<.6)pose=MODEL_MATRIX[3].x+min(work_frames-1.,floor(fire/.6*work_frames));}
 else if(mode==4.){low=max(0.,(battle_clock-MODEL_MATRIX[3].x)*.1);pose=min(shots.w,pose+floor(min(low,.26)/.065));}
 if(shots.x>=0.&&mode!=2.&&mode!=3.&&fire>=0.){
  if(fire<.105)pose=low>.16?shots.z:shots.y;
  else if(mode==0.&&fire<.64)pose=shots.x;
 }
 float turn=mod(floor(yaw*cells.x/6.2831853+.5),cells.x);
 cell=vec2(turn,pose);
 float x=VERTEX.x,y=VERTEX.y+anchor-.5,foot=max(0.,-y)*1.414214;
 vec3 world=root+wide*vec3(x*.707107+foot,max(0.,y)*1.1547,-x*.707107+foot);
 VERTEX=(VIEW_MATRIX*vec4(world,1.)).xyz;
}
// Matches sprite.gdshader. outlines.gdshader reads it back.
float owner_key(vec3 c){
 vec3 q=floor(clamp(c,0.,1.)*vec3(7.,7.,3.)+.5);
 return (q.r*32.+q.g*4.+q.b)/255.;
}
void fragment(){
 vec4 texel=texture(sheet,(cell+UV)/cells);
 if(texel.a<.32)discard;
 vec3 c=texel.rgb;
 if(c.b>c.r*1.32&&c.b>c.g*1.16)c=team*clamp(c.b*1.25,.3,1.24);
 // Depth of the standing figure, not of the slanted sprite.
 float r=UV.x-.5,v=anchor-UV.y;
 float foot=v<0.?-2.*v:0.;
 vec3 solid=vec3((foot+r)*.707107,max(v,0.)*1.154701,(foot-r)*.707107);
 vec4 clip=PROJECTION_MATRIX*VIEW_MATRIX*vec4(root+wide*solid,1.);
#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
 float deep=clip.z/clip.w*.5+.5;
#else
 float deep=clip.z/clip.w;
#endif
 DEPTH=deep;
 ALPHA_SCISSOR_THRESHOLD=.32;
 if(CAMERA_VISIBLE_LAYERS==2u){
  float z=deep*255.;
  ALBEDO=vec3(floor(z)/255.,fract(z),owner_key(team));
  ALPHA=1.;
 }else{
  float f=textureLod(sight,root.xz/map_edge,1.).r;
  ALBEDO=c*mix(vec3(.088,.125,.165),vec3(1.),f);
  ALPHA=texel.a;
 }
}
