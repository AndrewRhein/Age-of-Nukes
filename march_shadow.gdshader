shader_type spatial;
render_mode cull_disabled,unshaded,depth_draw_never,skip_vertex_transform;
#define SUN_PASS
#include "res://sun.gdshaderinc"
#include "res://march.gdshaderinc"
void fragment(){
 float alpha=texture(sheet,(cell+UV)/cells).a;
 ALBEDO=SHADE_COLOR;
 ALPHA=smoothstep(.12,.76,alpha)*.62;
}
