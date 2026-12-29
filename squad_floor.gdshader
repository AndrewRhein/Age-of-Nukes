shader_type canvas_item;
render_mode unshaded;
// Reuse the live unit mask from the silhouette pass. The rear edge of a
// formation should disappear behind the soldiers, not paint their torsos.
uniform sampler2D units : filter_nearest, repeat_disable;
void fragment(){
 COLOR.a *= 1.0 - texture(units,SCREEN_UV).a;
}
