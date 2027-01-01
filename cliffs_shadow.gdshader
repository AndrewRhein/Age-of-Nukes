shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never;
#include "res://sun.gdshaderinc"
#include "res://atmosphere.gdshaderinc"
// Vertex alpha is the sun's reach past the cliff. Each ground cell is drawn
// once, so crossing shadows never darken twice.
void fragment(){
 ALBEDO=field_tone(SHADE_COLOR);
 ALPHA=.62*smoothstep(.08,.8,COLOR.a);
}
