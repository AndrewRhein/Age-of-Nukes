shader_type spatial;
render_mode unshaded,cull_disabled,depth_test_disabled,depth_draw_never,skip_vertex_transform;
// The same interpolation and pixel-space placement as the existing native
// crowd selection marks. One instanced quad per affected crowd actor.
// Custom data: current authoritative status mask, heal tick modulo 1024 + 1 (0 absent),
// armor footprint flag and stable pulse seed. No motion or game-rule change.
#include "res://crowd.gdshaderinc"
global uniform float view_zoom;
uniform sampler2D magic_atlas : source_color,filter_linear,repeat_disable;
varying vec2 px;
varying flat vec4 cue;
varying flat vec2 dimensions;
const float TAU_F=6.28318530718;
const float PI_F=3.14159265359;
void vertex(){
 cue=INSTANCE_CUSTOM;
 bool armor=cue.b>.5;
 float radius=clamp(view_zoom*(armor?23.*1.13:10.*.95),5.,75.);
 float height=(armor?1.05:.86)*24.49*view_zoom;
 dimensions=vec2(radius,height);
 vec4 clip=PROJECTION_MATRIX*VIEW_MATRIX*vec4(step_place(MODEL_MATRIX,step_share(MODEL_MATRIX)),1.);
 vec2 way=vec2(1.,-sign(PROJECTION_MATRIX[1].y));
 vec2 foot=floor((clip.xy/clip.w*way*.5+.5)*VIEWPORT_SIZE+.5);
 vec2 lo=vec2(-radius*1.6,-min(height*.62,radius*2.4)-max(radius*1.25,8.));
 vec2 hi=vec2(radius*1.6,radius*.9);
 px=mix(lo,hi,VERTEX.xy+.5);
 POSITION=vec4(((foot+px)/VIEWPORT_SIZE*2.-1.)*way,clip.z/clip.w,1.);
}
vec3 hue(int i){
 if(i==0)return vec3(1.,.600,.388);
 if(i==1)return vec3(.961,.867,.502);
 if(i==2)return vec3(.510,.875,1.);
 if(i==3)return vec3(.780,.651,.984);
 return vec3(.514,.906,.851);
}
vec4 stamp(int cell,vec2 rel,vec2 extent,vec3 tint,float opacity){
 vec2 uv=rel/extent+vec2(.5);
 if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.||opacity<=.005)return vec4(0.);
 vec2 base=vec2(float(cell%4),float(cell/4))*.25;
 vec4 value=texture(magic_atlas,base+mix(vec2(.00048828125),vec2(.24951171875),uv));
 value.rgb*=tint;
 value.a*=opacity;
 return vec4(value.rgb*value.a,value.a);
}
vec4 atop(vec4 bottom,vec4 top){return top+bottom*(1.-top.a);}
void fragment(){
 float radius=dimensions.x;
 int mask=int(floor(cue.r+.5));
 int count=0;
 vec3 first=vec3(1.);
 for(int j=0;j<5;j++){
  if((mask & (1<<j))!=0){
   if(count==0)first=hue(j);
   count++;
  }
 }
 // Wrap preserves exact short heal ages even in Compatibility half-float
 // custom data after hours of play. A cursor before the confirmed event
 // wraps to a large age and therefore does not show a premature pulse.
 float age=mod(battle_clock-(cue.g-1.),1024.);
 bool healing=cue.g>.5&&age>=0.&&age<15.;
 float pulse=.8+.2*sin(battle_clock*.24+cue.a*.37);
 vec4 color=vec4(0.);
 if(count>0&&!healing&&radius>8.)color=stamp(13,px,vec2(radius*2.75,radius*1.25),first,.27*pulse);
 if(healing&&radius>8.){
  float t=age/15.;
  float strength=smoothstep(-.025,.12,t)*(1.-smoothstep(.42,1.,t));
  color=stamp(13,px,vec2(radius*(2.6+.35*t),radius*1.15),vec3(.686,.918,.702),.64*strength);
 }
 if(count>0){
  vec2 ellipse=vec2(px.x,px.y*2.);
  float d=abs(length(ellipse)-radius);
  float alpha=(1.-smoothstep(.55,1.8,d))*.87*pulse;
  float angle=mod(atan(ellipse.y,ellipse.x)+PI_F*.5+TAU_F,TAU_F);
  float segment=angle/TAU_F*float(count);
  int slot=int(floor(segment));
  float gap=count==1?1.:smoothstep(.015,.06,min(fract(segment),1.-fract(segment)));
  int idx=0;
  vec3 selected=first;
  for(int j=0;j<5;j++){
   if((mask & (1<<j))!=0){
    if(idx==slot)selected=hue(j);
    idx++;
   }
  }
  alpha*=gap;
  color=atop(color,vec4(selected*alpha,alpha));
 }
 if(healing){
  float t=age/15.;
  float strength=smoothstep(-.025,.12,t)*(1.-smoothstep(.42,1.,t));
  float width=clamp(radius*2.15,12.,105.)*(.78+.3*t);
  float lift=min(dimensions.y*.62,radius*2.4)*(.35+.65*t);
  color=atop(color,stamp(8,px+vec2(0.,lift),vec2(width),mix(vec3(.686,.918,.702),vec3(1.),.4),.83*strength));
 }
 if(color.a<.008)discard;
 ALBEDO=color.rgb/max(color.a,.001);
 ALPHA=color.a;
}
