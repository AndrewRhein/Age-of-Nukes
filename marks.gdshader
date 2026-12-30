shader_type spatial;
render_mode unshaded,cull_disabled,depth_test_disabled,depth_draw_never,skip_vertex_transform;
// Health bars and selection rings over the units crowd.gd moves, in one call.
// Custom: health left, 1 ring + 2 armor + 4 not ours, owner, unused.
#include "res://crowd.gdshaderinc"
global uniform float view_zoom;
global uniform bool high_contrast_health;
uniform vec3 colors[12];
varying vec2 px;
varying flat vec3 look;
varying flat float share;
varying flat float flags;
varying flat vec3 team;
void vertex(){
 float t=step_share(MODEL_MATRIX);
 share=INSTANCE_CUSTOM.r;
 flags=floor(INSTANCE_CUSTOM.g+.5);
 team=colors[int(INSTANCE_CUSTOM.b+.5)];
 bool armor=mod(floor(flags/2.),2.)>.5;
 // Bar width, bar height over the feet, ring radius.
 look=vec3(clamp(23.*view_zoom,19.,97.),(armor?1.05:.86)*24.49*view_zoom+(high_contrast_health?6.:4.),view_zoom*(armor?23.:10.));
 vec4 clip=PROJECTION_MATRIX*VIEW_MATRIX*vec4(step_place(MODEL_MATRIX,t),1.);
 // Which way is up differs between drawing to the window and to a texture.
 vec2 way=vec2(1.,-sign(PROJECTION_MATRIX[1].y));
 vec2 foot=floor((clip.xy/clip.w*way*.5+.5)*VIEWPORT_SIZE+.5);
 vec2 lo=vec2(-max(look.x*.5+6.,look.z+3.),-look.y-3.),hi=vec2(-lo.x,look.z*.5+3.);
 px=mix(lo,hi,VERTEX.xy+.5);
 POSITION=vec4(((foot+px)/VIEWPORT_SIZE*2.-1.)*way,clip.z/clip.w,1.);
}
void fragment(){
 vec4 c=vec4(0.);
 if(mod(flags,2.)>.5){
  float d=abs(length(vec2(px.x,px.y*2.))-look.z);
  c=vec4(1.,1.,.953,.88*(1.-smoothstep(.5,1.6,d)));
 }
 vec2 b=px-vec2(-floor(look.x*.5),-floor(look.y));
 float height=high_contrast_health?4.:2.;
 // Keep the thicker bar above, rather than lower on top of the model.
 if(b.x>=-1.&&b.y>=-1.&&b.x<look.x+1.&&b.y<height+1.){
  c=vec4(.075,.094,.078,1.);
  vec3 fill=high_contrast_health?vec3(.616,.937,1.):vec3(.349,.831,.302);
  vec3 empty=high_contrast_health?vec3(.380,.224,.114):vec3(.796,.231,.2);
  // Match HealthDisplay.field_fill_width: a tiny living/damaged sliver
  // remains one visible pixel, while exact zero and full remain exact.
  float filled=share<=0.?0.:share>=1.?look.x:clamp(look.x*share,1.,look.x-1.);
  if(b.x>=0.&&b.y>=0.&&b.x<look.x&&b.y<height)c.rgb=b.x<filled?fill:empty;
 }
 if(flags>3.5&&b.x>=-4.&&b.x<-1.&&b.y>=-1.&&b.y<height+1.)c=vec4(team,1.);
 if(c.a<.01)discard;
 ALBEDO=c.rgb;
 ALPHA=c.a;
}
