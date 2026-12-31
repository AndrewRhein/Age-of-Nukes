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
 // 0 stand, 1 walk, 2 work, 3 stand but strike back, 4 kneel, 5 surge,
 // 6 salute from one tick to another, 7 cheer (real time: the match is over)
 if(mode==1.)pose+=mod(floor(mix(MODEL_MATRIX[3].x,MODEL_MATRIX[3].y,t)*strides/stride_length),strides);
 else if(mode==2.)pose+=mod(floor(battle_clock*.9)+MODEL_MATRIX[3].x,work_frames);
 else if(mode==3.){if(fire>=0.&&fire<.6)pose=MODEL_MATRIX[3].x+min(work_frames-1.,floor(fire/.6*work_frames));}
 else if(mode==4.){low=max(0.,(battle_clock-MODEL_MATRIX[3].x)*.1);pose=min(shots.w,pose+floor(min(low,.26)/.065));}
 else if(mode==5.){
  float first=MODEL_MATRIX[3].x,last=MODEL_MATRIX[3].y,frames=MODEL_MATRIX[3].z;
  float u=clamp((battle_clock-first)/max(last-first,.001),0.,1.);
  float fall=u<.32?clamp(u/.32,0.,1.):u<.53?1.:1.-clamp((u-.53)/.47,0.,1.);
  pose=battle_clock<first||battle_clock>=last?0.:pose+clamp(floor(fall*(frames-1.)+.5),0.,frames-1.);
 }
 else if(mode==6.){
  // Raise the arm, hold, and lower it again.
  float since=battle_clock-MODEL_MATRIX[3].x,left=MODEL_MATRIX[3].y-battle_clock;
  pose=since<0.||left<=0.?0.:pose+(min(since,left)<1.3?0.:1.);
 }else if(mode==7.)pose+=mod(floor(TIME*3.2+MODEL_MATRIX[3].x*.31),2.);
 if(shots.x>=0.&&mode<6.&&mode!=2.&&mode!=3.&&mode!=5.&&fire>=0.){
  if(fire<.105)pose=low>.16?shots.z:shots.y;
  else if(mode==0.&&fire<.64)pose=shots.x;
 }
 float turn=mod(floor(yaw*cells.x/6.2831853+.5),cells.x);
 cell=vec2(turn,pose);
#ifdef SUN_PASS
 // Project this exact pose, including aim, stride and kneeling, down
 // the light ray. A small transverse width keeps the far leg readable.
 vec2 flat_pos=vec2(.707107,-.707107)*VERTEX.x;
 flat_pos+=CAST_DIR*max(0.,VERTEX.y+anchor-.5)*1.1547;
 vec3 world=root+vec3(flat_pos.x*wide,.014,flat_pos.y*wide);
#else
 float x=VERTEX.x,y=VERTEX.y+anchor-.5,foot=max(0.,-y)*1.414214;
 vec3 world=root+wide*vec3(x*.707107+foot,max(0.,y)*1.1547,-x*.707107+foot);
#endif
 VERTEX=(VIEW_MATRIX*vec4(world,1.)).xyz;
}
