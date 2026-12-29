#include "res://sun.gdshaderinc"
#include "res://atmosphere.gdshaderinc"
uniform sampler2D cast_sheet:filter_linear_mipmap,repeat_disable;
uniform float span;
uniform float turns;
uniform vec2 pivot;
varying vec2 plate;
varying flat vec2 offset_uv;
varying flat vec2 frames;
varying flat float strength;
#ifdef MOVING
#include "res://crowd.gdshaderinc"
#else
uniform vec3 pose=vec3(0.,0.,1.);
#endif
void vertex(){
#ifdef MOVING
 float t=step_share(MODEL_MATRIX);
 vec3 at=step_place(MODEL_MATRIX,t);
 float yaw=step_yaw(MODEL_MATRIX,t);
 float gun=turn_mix(MODEL_MATRIX[3].x,MODEL_MATRIX[3].y,t);
 float alt=INSTANCE_CUSTOM.g,scale=INSTANCE_CUSTOM.r;
#else
 vec3 at=MODEL_MATRIX[3].xyz;
 float yaw=turns<1.5?0.:atan(MODEL_MATRIX[0].z,MODEL_MATRIX[0].x);
 float gun=pose.x,alt=pose.y,scale=pose.z;
#endif
 plate=VERTEX.xz;
 float c=cos(yaw),s=sin(yaw);
 offset_uv=mat2(vec2(c,s),vec2(-s,c))*pivot/span;
 frames=vec2(yaw,gun)*(turns/6.2831853);
 strength=mix(.62,.29,smoothstep(.04,2.75,alt));
 at.xz+=plate*span*scale+CAST_DIR*alt;
 at.y+=.009;
 VERTEX=(VIEW_MATRIX*vec4(at,1.)).xyz;
}
vec2 sample_cast(vec2 p,float frame,vec2 tiles){
 vec2 cell=vec2(mod(frame,tiles.x),floor(frame/tiles.x));
 return texture(cast_sheet,(cell+clamp(p,vec2(.016),vec2(.984)))/tiles).rg;
}
void fragment(){
 vec2 p=plate+.5;
 float amount;
 if(turns<1.5){
  amount=texture(cast_sheet,p).r;
 }else{
  vec2 tiles=turns>4.?vec2(8.,4.):vec2(4.,1.);
  vec2 a=mod(floor(frames),turns),b=mod(a+1.,turns);
  vec2 f=fract(frames);
  float body=mix(sample_cast(p,a.x,tiles).r,sample_cast(p,b.x,tiles).r,f.x);
  float arm=mix(sample_cast(p-offset_uv,a.y,tiles).g,sample_cast(p-offset_uv,b.y,tiles).g,f.y);
  amount=max(body,arm);
 }
 ALBEDO=field_tone(SHADE_COLOR);
 ALPHA=strength*smoothstep(.045,.96,amount);
}
