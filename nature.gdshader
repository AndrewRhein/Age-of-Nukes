shader_type spatial;
render_mode unshaded, cull_disabled;

// Only the canopy and palm tips bend. Local phase keeps adjacent crowns
// from moving in lockstep. The trunk, ore and timber stay rooted.
uniform sampler2D sight : filter_linear_mipmap, repeat_disable;
varying vec3 tint;
void vertex(){
 vec2 tile=MODEL_MATRIX[3].xz;
 float phase=dot(tile,vec2(.77,.43));
 float gust=sin(TIME*1.45+phase)+.3*sin(TIME*3.1+phase+VERTEX.y*4.);
 VERTEX.xz+=vec2(.028,.011)*gust*COLOR.a;
 vec3 normal=normalize(mat3(MODEL_MATRIX)*NORMAL);
 float sun=max(0.,dot(normal,normalize(vec3(-.89,1.,-.29))));
 float light=.75+.15*normal.y+.47*sun;
 tint=COLOR.rgb*light*(.94+.10*fract(sin(phase)*171.31));
}
void fragment(){
 float f=textureLod(sight,MODEL_MATRIX[3].xz/208.,1.).r;
 ALBEDO=tint*mix(vec3(.088,.125,.165),vec3(1.),f);
}
