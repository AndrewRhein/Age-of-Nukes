shader_type spatial;
render_mode unshaded,depth_draw_never,skip_vertex_transform;
#include "res://atmosphere.gdshaderinc"
// shadow.gdshader for everything crowd.gd moves. Custom: width, depth and
// where the middle lies beside the unit.
#include "res://crowd.gdshaderinc"
void vertex(){
 float t=step_share(MODEL_MATRIX),a=-step_yaw(MODEL_MATRIX,t);
 vec2 p=VERTEX.xz*INSTANCE_CUSTOM.rg;
 float c=cos(a),s=sin(a);
 vec3 world=step_place(MODEL_MATRIX,t)+vec3(p.x*c+p.y*s+INSTANCE_CUSTOM.b,.006,-p.x*s+p.y*c+INSTANCE_CUSTOM.a);
 VERTEX=(VIEW_MATRIX*vec4(world,1.)).xyz;
}
void fragment(){
 float r=length(abs(UV*2.-1.));
 ALBEDO=field_tone(vec3(.055,.039,.014));
 ALPHA=.58*(1.-smoothstep(.48,1.,r));
}
