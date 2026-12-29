shader_type spatial;
render_mode cull_disabled,unshaded,depth_prepass_alpha,skip_vertex_transform;
// Soldiers and workers of one sheet, drawn together by crowd.gd: the same
// upright sprite as sprite.gdshader. The step and the frame of the walk come
// from the match clock, so a marching army needs no script.
#include "res://march.gdshaderinc"
#include "res://atmosphere.gdshaderinc"
// Matches sprite.gdshader. outlines.gdshader reads it back.
float owner_key(vec3 c){
 vec3 q=floor(clamp(c,0.,1.)*vec3(7.,7.,3.)+.5);
 return (q.r*32.+q.g*4.+q.b)/255.;
}
void fragment(){
 vec4 texel=texture(sheet,(cell+UV)/cells);
 if(texel.a<.32)discard;
 vec3 c=texel.rgb;
 bool owner_paint=c.b>c.r*1.32&&c.b>c.g*1.16;
 if(owner_paint)c=team*clamp(c.b*1.25,.3,1.24);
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
  ALBEDO=(owner_paint?c:field_tone(c))*mix(vec3(.088,.125,.165),vec3(1.),f);
  ALPHA=texel.a;
 }
}
