shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
// Local, original magic presentation. All dimensions and phases are art only.
// One batched sheet: world-facing flame sprites and a horizontal ground glow.
global uniform float smoke_clock;
varying vec4 info;
varying vec4 tint;
float hash(vec2 p){
 return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
            mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
float turbulence(vec2 p){
 return noise(p)*.54+noise(p*2.13+3.17)*.30+noise(p*4.27-1.89)*.16;
}
void vertex(){
 info=INSTANCE_CUSTOM;
 tint=COLOR;
 vec3 center=MODEL_MATRIX[3].xyz;
 float s=length(MODEL_MATRIX[0].xyz);
 vec3 at;
 if(info.x>1.5&&info.x<2.5){
  at=center+vec3(VERTEX.x*s,0.,VERTEX.y*s);
 }else{
  vec2 v=VERTEX.xy;
  if(info.x>.5&&info.x<1.5){v.y*=1.65;}
  at=center+(INV_VIEW_MATRIX[0].xyz*v.x+INV_VIEW_MATRIX[1].xyz*v.y)*s;
 }
 POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(at,1.);
}
void fragment(){
 vec2 p=UV*2.-1.;
 float clock=smoke_clock;
 float seed=info.y*17.;
 float phase=info.z;
 float n=turbulence(p*3.2+vec2(seed,-clock*2.1));
 float n2=turbulence(p*5.9+vec2(clock*1.4,-seed));
 float radius=length(p);
 float heat=0.;
 float alpha=0.;
 if(info.x<.5){
  // Hot, mottled core, roiling surface and translucent outer flame.
  float edge=radius+(n-.48)*.38+(n2-.5)*.13;
  heat=clamp((1.-edge)*1.2+(n2-.5)*.28,0.,1.);
  alpha=(1.-smoothstep(.55,.98,edge))*smoothstep(.0,.2,heat);
 }else if(info.x<1.5){
  // Flames rooted in the ground; their tips taper, bend and flicker.
  float h=clamp((1.-p.y)*.5,0.,1.);
  float x=p.x+(n-.5)*(.25+.65*h);
  float width=mix(.86,.18,h);
  float edge=abs(x)/(width+.015)+(n2-.48)*.46;
  heat=clamp((1.-edge)*.74+(1.-h)*.20+n*.18,0.,.94);
  alpha=(1.-smoothstep(.55,1.1,edge))*smoothstep(0.,.12,h)*(1.-smoothstep(.78,1.,h));
 }else if(info.x<2.5){
  // Soft orange contact patch mixed with dark, irregular embers.
  float d=radius+(n-.5)*.32;
  heat=clamp(.85-d*.75+(n2-.5)*.5,0.,1.)*.74;
  alpha=(1.-smoothstep(.48,1.,d))*.72;
 }else{
  // An inward-collapsing, turbulent energy shell before the burst.
  float ring=abs(radius-(.68-.24*phase)+(n-.5)*.16);
  heat=.45+.55*(1.-smoothstep(.015,.15,ring));
  alpha=(1.-smoothstep(.02,.18,ring))*smoothstep(.0,.1,radius);
 }
 vec3 col=mix(vec3(.33,.025,.004),vec3(1.,.18,.012),smoothstep(.02,.42,heat));
 col=mix(col,vec3(1.,.66,.045),smoothstep(.35,.76,heat));
 col=mix(col,vec3(1.,.98,.78),smoothstep(.70,1.,heat));
 ALBEDO=col*tint.rgb;
 ALPHA=clamp(alpha*tint.a,0.,1.);
}
