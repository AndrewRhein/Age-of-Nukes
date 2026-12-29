shader_type spatial;
// Ground left behind where a building burned down or was torn down:
// trampled straw, bare soil and a little char, with ragged edges and
// tufts of surviving grass. It takes the field's own grass texture so the
// patch reads as the same meadow, beaten up.
render_mode unshaded,depth_draw_never,cull_disabled;
#include "res://atmosphere.gdshaderinc"
// Tiles along one side of the map (visuals.gd resize_map).
global uniform float map_edge;
uniform sampler2D ground:filter_linear_mipmap,repeat_enable;
uniform sampler2D sight:filter_linear_mipmap,repeat_disable;
uniform float seed=0.;
uniform float fade=1.;
varying vec2 world;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float fbm(vec2 p){
 float v=0.,a=.5;
 for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}
 return v;
}
void vertex(){
 world=(MODEL_MATRIX*vec4(VERTEX,1.)).xz;
}
void fragment(){
 vec2 q=UV*2.-1.;
 float box=pow(pow(abs(q.x),4.)+pow(abs(q.y),4.),.25);
 vec2 w=world+vec2(seed*13.7,seed*7.3);
 // Ragged outline, ruined most at the middle of the lot.
 float mask=1.-smoothstep(.5,.9,box+(fbm(w*.85)-.5)*.6);
 float core=1.-box;
 vec3 grass=texture(ground,world/35.).rgb;
 float l=dot(grass,vec3(.3,.55,.15));
 // Dead grass keeps the meadow's blades but loses its green.
 vec3 straw=vec3(.98,.84,.47)*(.30+.72*l);
 vec3 dirt=vec3(.45,.35,.23)*(.82+.45*l);
 vec3 soot=vec3(.17,.15,.12)*(.8+.5*l);
 float bare=smoothstep(.52,.68,fbm(w*1.9+3.1)+core*.16);
 vec3 c=mix(straw,dirt,bare);
 c=mix(c,soot,.7*smoothstep(.74,.9,fbm(w*1.3+7.)+core*.2));
 // Tufts of grass that made it, mostly toward the edge.
 float alive=smoothstep(.58,.7,fbm(w*3.4+11.)+box*.1);
 float f=textureLod(sight,world/map_edge,1.).r;
 ALBEDO=field_tone(c)*mix(vec3(.088,.125,.165),vec3(1.),f);
 ALPHA=.9*mask*(1.-.9*alive)*fade;
}
