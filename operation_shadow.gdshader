shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,fog_disabled;
varying vec4 tint;
void vertex(){
 tint=COLOR;
}
void fragment(){
 float r=length(UV-.5)*2.;
 ALBEDO=tint.rgb;
 ALPHA=tint.a*pow(max(0.,1.-r*r),2.);
}
