shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
// Twin native meshes: a broad travelling ground pulse and a rounded
// toroidal, volumetric-looking leading crest. No screen-wide pass.
uniform float animation_time=0.;
uniform float strength=1.;
uniform float phase=0.;
uniform float crest_mesh=0.;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
float fbm(vec2 p){return .52*noise(p)+.29*noise(p*2.13+3.2)+.19*noise(p*4.31-2.5);}
void vertex(){
 if(crest_mesh>.5){
  float a=atan(VERTEX.z,VERTEX.x);
  float ripple=sin(a*13.-animation_time*6.4)*.017+sin(a*27.+animation_time*3.9)*.010;
  VERTEX.xz*=1.+ripple;
  VERTEX.y*=1.+.30*sin(a*17.+animation_time*5.);
 }
}
void fragment(){
 vec2 p=UV*2.-1.;float r=length(p);float time=animation_time;
 float a=atan(p.y,p.x);
 float n=fbm(p*7.4+vec2(time*.77,-time*1.6));
 float detail=fbm(p*15.+vec2(-time*.9,time*1.3));
 float alpha=0.;float heat=0.;
 if(crest_mesh<.5){
  // Disturbed leading edge, short hot front, broad misted wake, and
  // broken luminous traces that trail behind the outward movement.
  float edge=.82+(n-.5)*.105;
  float crest=exp(-pow((r-edge)*18.,2.));
  float wake=exp(-pow((r-edge+.18)*7.3,2.))*(.23+.55*n);
  float secondary=exp(-pow((r-edge+.30+(detail-.5)*.045)*19.,2.))*.31;
  float radial=(1.-smoothstep(.88,1.,r))*smoothstep(.12,.40,r);
  alpha=radial*(crest*(.38+.56*detail)+wake*.65+secondary*.72)*strength;
  heat=clamp(.21+crest*.62+secondary*.38,0.,1.);
 }else{
  float roll=fbm(vec2(UV.x*18.-time*1.42,UV.y*4.+phase*1.2));
  float threads=pow(1.-abs(sin(UV.x*91.+roll*13.-time*9.)),6.);
  float rim=pow(1.-abs(dot(normalize(NORMAL),normalize(VIEW))),2.);
  alpha=(.12+.38*roll+.19*threads+.16*rim)*strength*(.60+.40*noise(vec2(UV.x*47.+time*2.,UV.y*6.)));
  heat=clamp(.19+.43*roll+.23*threads+.18*rim,0.,1.);
 }
 vec3 cool=mix(vec3(.035,.22,.73),vec3(.10,.70,1.),smoothstep(.0,.73,heat));
 ALBEDO=mix(cool,vec3(.98,.995,1.),smoothstep(.61,1.,heat));
 ALPHA=clamp(alpha,0.,1.);
}
