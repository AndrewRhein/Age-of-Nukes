shader_type spatial;
render_mode cull_disabled,unshaded,depth_draw_never,skip_vertex_transform;
#include "res://atmosphere.gdshaderinc"
#define SUN_PASS
#include "res://sun.gdshaderinc"
#include "res://march.gdshaderinc"
void fragment(){
 float alpha=texture(sheet,(cell+UV)/cells).a;
 ALBEDO=field_tone(SHADE_COLOR);
 ALPHA=smoothstep(.12,.76,alpha)*.62;
}
