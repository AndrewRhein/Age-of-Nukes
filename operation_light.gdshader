shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,fog_disabled;
varying vec4 shade;
void vertex(){
 shade=COLOR;
}
void fragment(){
 float r=length(UV-.5)*2.;
 ALBEDO=shade.rgb;
 ALPHA=shade.a*(exp(-5.*r*r)*.72+exp(-36.*r*r)*.7)*(1.-smoothstep(.8,1.,r));
}