shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
// Original fantasy presentation, entirely local; one batched mesh for all
// spells. Instance mode chooses a volumetric-looking sprite or world-plane.
global uniform float smoke_clock;
varying vec4 info;
varying vec4 tint;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.13+3.17)*.29+noise(p*4.27-1.89)*.16;}
void vertex(){
 tint=COLOR;info=INSTANCE_CUSTOM;
 vec3 c=MODEL_MATRIX[3].xyz; float mode=info.x;
 float sx=length(MODEL_MATRIX[0].xyz),sy=length(MODEL_MATRIX[1].xyz);
 vec3 world;
 if(mode>.5&&mode<1.5||mode>5.5&&mode<6.5){
  world=c+vec3(VERTEX.x*sx,0.,VERTEX.y*sx);
 }else if(mode>1.5&&mode<2.5){
  vec3 axis=MODEL_MATRIX[0].xyz;
  vec3 eye=normalize(INV_VIEW_MATRIX[2].xyz);
  vec3 lat=cross(eye,normalize(axis+vec3(1e-5)));
  lat=length(lat)<1e-3?INV_VIEW_MATRIX[0].xyz:normalize(lat);
  world=c+axis*(VERTEX.x-.5)+lat*VERTEX.y*sy;
 }else if(mode>7.5&&mode<9.5){
  world=c+MODEL_MATRIX[0].xyz*(VERTEX.x-.5)+MODEL_MATRIX[2].xyz*VERTEX.y;
 }else{
  world=c+(INV_VIEW_MATRIX[0].xyz*VERTEX.x*sx+INV_VIEW_MATRIX[1].xyz*VERTEX.y*sy);
 }
 POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(world,1.);
}
void fragment(){
 vec2 p=UV*2.-1.;float r=length(p);float mode=info.x;float seed=info.y*17.;
 float phase=info.z,t=smoke_clock;
 float n=fbm(p*3.5+vec2(seed,-t*1.35));
 float n2=fbm(p*6.1+vec2(-seed,t*.8));
 float a=0.;float heat=0.;vec3 c=tint.rgb;
 if(mode<.5){
  float edge=r+(n-.5)*.45+(n2-.5)*.13;
  a=(1.-smoothstep(.43,1.,edge))*smoothstep(0.,.25,1.-edge);
  heat=clamp((1.-edge)*1.0+(n2-.5)*.37,0.,1.);
 }else if(mode<1.5){
  // Expanding, irregular ground wave: bright crest and softer inner wake.
  float r0=.65+(n-.5)*.27+(n2-.5)*.09;
  float crest=1.-smoothstep(.045,.23,abs(r-r0));
  float inner=(1.-smoothstep(.035,.32,abs(r-.48+(n-.5)*.14)))*.36;
  a=(crest+inner)*(1.-smoothstep(.88,1.,r))*(.30+.70*n2);heat=.25+.57*crest;
 }else if(mode<2.5){
  // Coherent tapered ribbon or electric filament, never separate beads.
  float u=UV.x;float x=abs(p.y+(n-.5)*.36);
  float width=mix(.18,.66,pow(u,.52));
  float edge=x/(width+.01);
  a=(1.-smoothstep(.26,1.05,edge))*smoothstep(0.,.12,u)*(1.-smoothstep(.94,1.,u));
  heat=clamp(.83-edge*.55+(n2-.5)*.42,0.,1.);
 }else if(mode<3.5){
  float edge=r+(n-.5)*.59;
  a=(1.-smoothstep(.22,1.,edge))*(.55+.45*n2);
  c*=mix(.25,1.13,.45+n*.45-p.y*.18);heat=0.;
 }else if(mode<4.5){
  // Grounded flame front with upward-moving detail and broad tongues.
  float h=clamp((1.-p.y)*.5,0.,1.);
  float crown=(.34+.59*fbm(vec2(p.x*3.8+seed,t*.73)))*(1.-.28*pow(abs(p.x),1.6));
  a=(1.-smoothstep(crown-.16,crown+.12,h))*(1.-smoothstep(.6,1.,abs(p.x+(n-.5)*.21)))*smoothstep(0.,.08,h);
  heat=clamp(.68*(1.-h)+.45*n2,0.,.94);
 }else if(mode<5.5){
  // Faceted flecks and crystals, with nonuniform edge transparency.
  float diamond=abs(p.x)*.9+abs(p.y);
  a=(1.-smoothstep(.72,1.07,diamond))*(.76+.24*n);
  heat=.28+.62*(1.-smoothstep(.0,.72,abs(p.x+p.y*.35)));
 }else if(mode<6.5){
  // Original abstract seal: two broken rings and eight pointed marks.
  float theta=atan(p.y,p.x);
  float band=max(1.-smoothstep(.016,.075,abs(r-.77)),.5*(1.-smoothstep(.014,.055,abs(r-.47))));
  float ticks=(1.-smoothstep(.05,.23,abs(sin(theta*4.))))*(1.-smoothstep(.025,.14,abs(r-.63)));
  a=clamp(band+ticks,0.,1.)*(.72+.28*n);heat=.50+.45*band;
 }else if(mode<7.5){
  // Rounded translucent protection veil, luminous edge with moving veil detail.
  float curve=length(vec2(p.x,p.y*.93));
  float rim=1.-smoothstep(.045,.26,abs(curve-.80+(n-.5)*.17));
  float body=(1.-smoothstep(.30,.91,curve))*(.11+.37*n);
  a=(.59*rim+body)*smoothstep(.0,.15,1.-p.y);heat=.25+.43*rim;
 }else if(mode<8.5){
  // Jagged, ground-aligned earth seam with a luminous irregular inner edge.
  float jagged=abs(p.y+(noise(vec2(UV.x*8.+seed,1.))-.5)*.87);
  float cut=(1.-smoothstep(.09,.30,jagged))*smoothstep(0.,.12,UV.x)*(1.-smoothstep(.84,1.,UV.x));
  a=cut;heat=0.;c*=mix(.18,.6,n);
 }else{
  // Wide ground fan: feathered sides, sweeping arced front, rolling streaks.
  float u=UV.x;float wing=mix(.06,.95,u);
  float edge=abs(p.y)/(wing+.01);
  float front=1.-smoothstep(.035,.20,abs(u-.74+(n-.5)*.12));
  a=(1.-smoothstep(.65,1.04,edge))*(.35*n2+front*.72)*smoothstep(0.,.19,u)*(1.-smoothstep(.87,1.,u));
  heat=clamp(front*.63+n2*.42-edge*.25,0.,1.);
 }
 vec3 hot=mix(c,vec3(1.,.98,.91),smoothstep(.40,1.,heat)*.62);
 if(mode>2.5&&mode<3.5)hot=c;
 ALBEDO=hot;
 ALPHA=clamp(a*tint.a,0.,1.);
}
