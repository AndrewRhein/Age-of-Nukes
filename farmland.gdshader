shader_type spatial;
render_mode unshaded, cull_disabled, depth_prepass_alpha;
#include "res://atmosphere.gdshaderinc"

global uniform float map_edge;
uniform sampler2D crops : filter_linear_mipmap, repeat_disable;
uniform sampler2D sight : filter_linear_mipmap, repeat_disable;
uniform vec2 grid;
uniform float anchor;
uniform int first_frame;
uniform int growth;
// West, east, north, south. Three bits per tile: zero for open terrain,
// otherwise the adjacent plot's growth stage plus one.
uniform ivec4 edges;
varying vec2 local;
varying vec2 ground;

void vertex(){
 VERTEX=vec3(VERTEX.x,0.,-VERTEX.y);
 local=VERTEX.xz+.5;
 ground=(MODEL_MATRIX*vec4(VERTEX,1.)).xz;
}

int neighbor(int side,float along){
 int segment=int(clamp(floor(along*4.),0.,3.));
 return ((side>>(3*segment))&7)-1;
}

vec2 atlas_uv(vec2 uv,int stage){
 float frame=float(first_frame+stage);
 return (vec2(mod(frame,grid.x),floor(frame/grid.x))+uv)/grid;
}

float grit(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}

vec3 crop_sample(vec2 p,int stage,vec2 dx,vec2 dy){
 vec2 uv=vec2(.5,anchor)+vec2(.34*(p.x-p.y),.17*(p.x+p.y));
 return textureGrad(crops,atlas_uv(uv,stage),dx,dy).rgb;
}

// Sample slightly past the repeat in the sheet's opaque interior. A
// short crossfade joins rows without reversing the lighting on the stalks.
vec3 rows(vec2 p,int stage,vec2 dx,vec2 dy){
 vec2 w=smoothstep(vec2(.42),vec2(.5),abs(p))*.5;
 vec2 q=p-sign(p);
 vec3 c=crop_sample(p,stage,dx,dy);
 if(w.x>0.)c=mix(c,crop_sample(vec2(q.x,p.y),stage,dx,dy),w.x);
 if(w.y>0.){
  vec3 next=crop_sample(vec2(p.x,q.y),stage,dx,dy);
  if(w.x>0.)next=mix(next,crop_sample(q,stage,dx,dy),w.x);
  c=mix(c,next,w.y);
 }
 return c;
}

void fragment(){
 // Anchor the pattern to world tiles, including staggered plots.
 vec2 p=fract(ground*.25)-.5;
 vec2 projected=vec2(.085*(ground.x-ground.y),.0425*(ground.x+ground.y));
 vec2 dx=dFdx(projected)/grid,dy=dFdy(projected)/grid;
 vec3 color=rows(p,growth,dx,dy);
 vec2 dist=min(local,1.-local)*4.;
 int across=neighbor(local.x<.5?edges.x:edges.y,local.y);
 int down=neighbor(local.y<.5?edges.z:edges.w,local.x);
 // A narrow shared transition keeps different harvest stages legible.
 int other=dist.x<dist.y?across:down;
 float seam=min(dist.x,dist.y);
 if(other>=0 && other!=growth && seam<.16){
  vec3 adjacent=rows(p,other,dx,dy);
  color=mix(color,adjacent,.5*(1.-smoothstep(0.,.16,seam)));
 }
 float exposure=min(across<0?dist.x:1.,down<0?dist.y:1.);
 float fleck=grit(floor(ground*13.))*.065+grit(floor(ground*4.))*.07;
 float cover=smoothstep(-.08,.21,exposure-fleck);
 float light=textureLod(sight,MODEL_MATRIX[3].xz/map_edge,1.).r;
 ALBEDO=field_tone(color)*mix(vec3(.088,.125,.165),vec3(1.),light);
 ALPHA=cover;
}
