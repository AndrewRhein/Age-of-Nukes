shader_type spatial;
render_mode unshaded, cull_back, shadows_disabled;
// Thrown earth, sparks and spray for debris.gd. One instance is a whole
// burst: every chunk of the mesh picks its own throw from the burst's seed,
// flies under gravity, bounces once and lies still, with no script per frame.
// Columns of its matrix: where, (born, life, chunk size),
// (throw speed, lift, spread), (lean x, lean z, seed). CUSTOM = (kind, count).
// Kinds: 0 clods and rubble, 1 hot sparks, 2 water drops.
global uniform float smoke_clock;
varying flat vec3 paint;
float hash(float a){ return fract(sin(a*91.345+17.13)*47453.5453); }
mat3 turn(vec3 k,float a){
 float c=cos(a),s=sin(a),t=1.-c;
 return mat3(vec3(t*k.x*k.x+c,t*k.x*k.y+s*k.z,t*k.x*k.z-s*k.y),
  vec3(t*k.x*k.y-s*k.z,t*k.y*k.y+c,t*k.y*k.z+s*k.x),
  vec3(t*k.x*k.z+s*k.y,t*k.y*k.z-s*k.x,t*k.z*k.z+c));
}
void vertex(){
 vec3 start=MODEL_MATRIX[0].xyz,when=MODEL_MATRIX[1].xyz;
 vec3 push=MODEL_MATRIX[2].xyz,lean=MODEL_MATRIX[3].xyz;
 float age=smoke_clock-when.x,id=UV.x,kind=INSTANCE_CUSTOM.x;
 if(age<0.||age>when.y||id+.5>INSTANCE_CUSTOM.y){
  POSITION=vec4(2.,2.,2.,1.);
 }else{
  float seed=lean.z+id*3.17;
  float a=hash(seed)*6.2832,far=.35+.65*hash(seed+1.3),up=.45+.75*hash(seed+2.1);
  vec3 v=vec3(cos(a)*push.z*far+lean.x,0.,sin(a)*push.z*far+lean.y)*push.x;
  float vy=push.x*push.y*up,g=9.;
  // First landing, one low bounce, then rest.
  float land=(vy+sqrt(vy*vy+2.*g*max(0.,start.y)))/g;
  float hop=kind>1.5?0.:(vy*.30+.25),air=2.*hop/g;
  float t1=min(age,land),t2=clamp(age-land,0.,air);
  vec3 at=start+v*t1+v*.4*t2;
  at.y=age<land?start.y+vy*age-.5*g*age*age:hop*t2-.5*g*t2*t2;
  float moving=t1+t2*.6;
  float s=when.z*(.45+1.1*hash(seed+4.7)*hash(seed+5.9)+.2);
  // Clods sink out of sight; drops are gone the moment they land.
  float gone=kind>1.5?step(land,age):smoothstep(.72,1.,age/when.y);
  s*=1.-gone;
  vec3 p=VERTEX,n=NORMAL;
  if(kind>.5){
   // Sparks and drops stretch along their path.
   vec3 dir=normalize(v+vec3(0.,age<land?vy-g*age:.01,0.)+vec3(1e-4));
   vec3 side=normalize(cross(dir,abs(dir.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.)));
   mat3 b=mat3(dir,cross(side,dir),side);
   p=b*(p*vec3(kind<1.5?4.:2.,kind<1.5?.4:.6,kind<1.5?.4:.6));
   n=b*n;
  }else{
   vec3 axis=normalize(vec3(hash(seed+7.)-.5,hash(seed+8.)-.5,hash(seed+9.)-.5)+vec3(.01));
   mat3 b=turn(axis,hash(seed+3.)*6.+moving*(5.+9.*hash(seed+6.)));
   p=b*(p*vec3(1.,.7,.85));
   n=b*n;
  }
  vec3 world=at+vec3(0.,s*.3,0.)+p*s;
  float sun=clamp(dot(n,normalize(vec3(.35,.85,.15)))*.5+.5,0.,1.);
  paint=COLOR.rgb*(kind>.5&&kind<1.5?1.:mix(.45,1.35,sun))*(.8+.4*hash(seed+11.));
  if(kind>.5&&kind<1.5)paint=mix(vec3(1.,.95,.75),paint,smoothstep(0.,.5,age/when.y));
  POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(world,1.);
 }
}
void fragment(){
 ALBEDO=paint;
}
