shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
// Camera-facing smoke puffs and painted explosion frames for projectiles.gd.
// Per instance: transform scale = size, COLOR = tint and opacity,
// CUSTOM = (atlas cell or -1 for a procedural puff, rotation, seed, age 0..1).
uniform sampler2D atlas:filter_linear_mipmap;
varying vec4 tint;
varying vec4 info;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void vertex(){
 tint=COLOR;
 info=INSTANCE_CUSTOM;
 float s=length(MODEL_MATRIX[0].xyz);
 float r=info.y;
 vec2 v=VERTEX.xy;
 if(info.x<0.) v=mat2(vec2(cos(r),sin(r)),vec2(-sin(r),cos(r)))*v;
 // Toward the camera by half the size: puffs on the ground stay whole.
 vec3 world=MODEL_MATRIX[3].xyz+(INV_VIEW_MATRIX[0].xyz*v.x+INV_VIEW_MATRIX[1].xyz*v.y)*s+INV_VIEW_MATRIX[2].xyz*s*.5;
 POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(world,1.);
}
void fragment(){
 if(info.x>=0.){
  float c=floor(info.x+.5);
  vec2 cuv=(vec2(mod(c,4.),floor(c/4.))+clamp(UV,.004,.996))*.25;
  vec4 t=texture(atlas,cuv);
  ALBEDO=t.rgb*tint.rgb;
  ALPHA=t.a*tint.a;
 }else{
  vec2 p=UV*2.-1.;
  float seed=info.z;
  float n=noise(p*2.4+seed*7.1)*.55+noise(p*5.1-seed*3.3)*.3+noise(p*10.7+seed)*.15;
  float d=length(p)+(n-.5)*(.5+.35*info.w);
  float a=1.-smoothstep(.3,.95,d);
  // Lit from the upper left like the painted sprites; darker underside.
  float light=clamp(.5-p.y*.42-p.x*.18+(n-.5)*.7,0.,1.);
  ALBEDO=tint.rgb*mix(.62,1.18,light);
  ALPHA=a*tint.a;
 }
}
