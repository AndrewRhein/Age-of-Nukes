shader_type spatial;
render_mode unshaded,depth_draw_never;
#include "res://atmosphere.gdshaderinc"
uniform float box=0.;
void fragment(){
 vec2 p=abs(UV*2.-1.);
 float r=mix(length(p),max(p.x,p.y),box);
 ALBEDO=field_tone(vec3(.055,.039,.014));
 ALPHA=.58*(1.-smoothstep(.48,1.,r));
}
