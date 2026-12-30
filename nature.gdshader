shader_type spatial;
render_mode unshaded, cull_disabled;
#include "res://sun.gdshaderinc"
#include "res://atmosphere.gdshaderinc"

// Tiles along one side of the map (visuals.gd resize_map).
global uniform float map_edge;
uniform sampler2D sight : filter_linear_mipmap, repeat_disable;
uniform sampler2D grain : filter_linear_mipmap, repeat_enable;
uniform sampler2DArray painted_detail : filter_linear_mipmap, repeat_enable;
uniform bool paint_ready=false;
varying flat float paint_layer;
varying vec3 tint;
varying vec2 detail_uv;
varying vec2 detail_weight;
varying flat vec2 stand;

void vertex(){
 vec2 tile=MODEL_MATRIX[3].xz;
 stand=tile;
 paint_layer=UV2.x;
 float phase=dot(tile,vec2(.77,.43));
 // Project the grain before wind displacement. Keep the weave locked
 // to each local face as the camera moves and the branches sway.
 vec3 axis=abs(NORMAL);
 vec2 q=axis.y>max(axis.x,axis.z)?VERTEX.xz:vec2(axis.x>axis.z?VERTEX.z:VERTEX.x,VERTEX.y);
 detail_uv=q;
 detail_weight=vec2(0.,.22);
 if(UV.x==1.){
  detail_uv*=vec2(1.8,.21);
  detail_weight=vec2(0.,.9);
 }else if(UV.x==2.){
  // Rounded foliage normals vary within a face. Use one continuous
  // projection across the crown to avoid stretched bands at transitions.
  vec3 p=mat3(MODEL_MATRIX)*VERTEX;
  detail_uv=vec2(.707107*(p.x-p.z),.866025*p.y-.353553*(p.x+p.z))*1.44+phase;
  detail_weight=vec2(1.04,.16);
 }else if(UV.x==3.){
  detail_uv*=vec2(.54,1.26);
  detail_weight=vec2(.33,.68);
 }
 float gust=sin(TIME*1.45+phase)+.3*sin(TIME*3.1+phase+VERTEX.y*4.);
 VERTEX.xz+=vec2(.028,.011)*gust*COLOR.a;
 // Same high, screen-right sun as building-standard/building-kit.js.
 vec3 normal=normalize(mat3(MODEL_MATRIX)*NORMAL);
 vec3 sun_dir=normalize(DAYLIGHT);
 float sun=max(0.,dot(normal,sun_dir));
 float sky=.44+.16*normal.y;
 // Thin leaves transmit some light even on the shaded side.
 if(UV.x==2.)sun=.16+.74*sun;
 vec3 lit=sky*vec3(.87,.96,1.08)+sun*vec3(.83,.78,.67);
 vec3 halfway=normalize(sun_dir+vec3(.612372,.5,.612372));
 float glint=pow(max(0.,dot(normal,halfway)),16.)*UV.y;
 float contact=mix(.58,1.,smoothstep(0.,.25,VERTEX.y));
 tint=(COLOR.rgb*lit*(.94+.10*fract(sin(phase)*171.31))+vec3(glint*.47))*contact;
}
void fragment(){
 float f=textureLod(sight,stand/map_edge,1.).r;
 vec3 grain_light;
 if(paint_ready&&paint_layer>.5){
  // The material bank has normalized chromatic detail, not a baked sun.
  // A single array lookup replaces the old grain lookup. Individual mip
  // chains keep the adjacent swatches out of the sample.
  vec2 q=detail_uv;
  if(UV.x==0.)q*=.68;
  vec3 detail=texture(painted_detail,vec3(q,paint_layer-1.)).rgb;
  // Keep fine organic details readable without blowing out metallic seams.
  float strength=UV.x==2.?1.16:(UV.x==1.?1.08:.92);
  grain_light=clamp(vec3(1.)+(detail-vec3(.5))*strength,vec3(.48),vec3(1.55));
 }else{
  grain_light=vec3(1.+dot(texture(grain,detail_uv).rg-vec2(.435,.5),detail_weight));
 }
 ALBEDO=field_tone(tint*grain_light)*mix(vec3(.088,.125,.165),vec3(1.),f);
}
