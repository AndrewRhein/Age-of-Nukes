shader_type spatial;
// Pressed earth behind a vehicle, one quad per half tile, fading by the match
// clock. Drawn right over the ground, so roads, bridges and buildings cover it.
render_mode unshaded,depth_draw_never,cull_disabled;
global uniform float map_edge;
uniform sampler2D sight:filter_linear_mipmap,repeat_disable;
uniform float now;
uniform float life=30.;
varying flat vec4 mark;
varying vec2 at;
varying vec2 ground;
void vertex(){
 // born, length in tiles, strength, 1 for tracks or 0 for wheels
 mark=INSTANCE_CUSTOM;
 at=vec2(VERTEX.x+.5,VERTEX.z);
 ground=(MODEL_MATRIX*vec4(VERTEX,1.)).xz;
}
float grain(vec2 p){return fract(sin(dot(floor(p),vec2(41.3,289.1)))*43758.5);}
void fragment(){
 float age=now-mark.x;
 if(age<0.||age>life)discard;
 float side=abs(at.y)*2.,along=at.x*mark.y;
 float half_wide=mark.w>.5?.17:.085,center=1.-half_wide-.04;
 float band=1.-smoothstep(half_wide*.72,half_wide,abs(side-center));
 // Cleats of a tank track; the plain ribbed print of a tyre.
 float cleat=mark.w>.5?.62+.38*smoothstep(-.35,.35,sin(along*46.)):.8+.2*sin(along*70.);
 float worn=.62+.38*grain(ground*9.);
 float seen=textureLod(sight,ground/map_edge,1.).r;
 // Rough ends keep neighbouring prints from doubling into a dark seam.
 float ends=smoothstep(0.,.06,at.x)*smoothstep(1.,.94,at.x);
 ALBEDO=vec3(.165,.135,.085)*mix(vec3(.088,.125,.165),vec3(1.),seen);
 ALPHA=band*cleat*worn*ends*mark.z*(1.-smoothstep(life*.35,life,age));
}
