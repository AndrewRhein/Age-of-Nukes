shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
// Smoke, fire, dust rings and scorched earth for projectiles.gd.
// Per instance, in the rows of its matrix: where it starts, how fast it goes,
// (born, life, first size), (last size, drag, rise). COLOR = tint and opacity,
// CUSTOM = (kind, rotation, spin, seed). Kinds:
//   0 and up  a painted cell of art/effects
//   -1        a billow of smoke or dust
//   -2        a billow of fire that cools into smoke of the tint's color
//   -3        a dust ring running out along the ground
//   -4        scorched earth, flat on the ground
//   -5        a standing column of water: first size is its width, last its height
//   -6        the arc of a hand-to-hand blow
global uniform float smoke_clock;
uniform sampler2D atlas:filter_linear_mipmap;
varying vec4 tint;
varying vec4 info;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float billow(vec2 p){
 // Rounded lobes: folded noise reads as rolling cloud, plain noise as fog.
 float a=1.-abs(noise(p*2.1)*2.-1.),b=1.-abs(noise(p*4.6+3.1)*2.-1.);
 return a*.56+b*.29+noise(p*10.3)*.15;
}
void vertex(){
 vec3 start=MODEL_MATRIX[0].xyz,vel=MODEL_MATRIX[1].xyz;
 vec3 when=MODEL_MATRIX[2].xyz,how=MODEL_MATRIX[3].xyz;
 float age=smoke_clock-when.x,u=clamp(age/max(when.y,.001),0.,1.);
 float cell=floor(INSTANCE_CUSTOM.x+.5);
 if(age<0.||age>when.y||when.y<=0.){
  POSITION=vec4(2.,2.,2.,1.);
 }else{
  vec3 at;
  if(how.z<0.){
   // Debris flecks fly ballistically and stop on the ground.
   at=start+vel*age;
   at.y=max(.02,start.y+vel.y*age+how.z*age*age*2.);
  }else at=start+vel*(1.-exp(-how.y*age))/how.y+vec3(.12*age,how.z*age,.05*age);
  float s=mix(when.z,how.x,1.-pow(1.-u,cell==-2.?3.2:1.8));
  float alpha=COLOR.a*min(1.,age*14.+.25)*pow(1.-u,1.25);
  if(cell>=0.&&cell<4.)alpha=COLOR.a*(1.-smoothstep(.6,1.,u));
  else if(cell==-2.)alpha=COLOR.a*min(1.,age*30.+.4)*(1.-smoothstep(.55,1.,u));
  else if(cell==-5.)alpha=COLOR.a*min(1.,age*30.)*(1.-smoothstep(.6,1.,u));
  else if(cell==-6.)alpha=COLOR.a;
  else if(cell==-4.)alpha=COLOR.a*min(1.,age*9.)*(1.-smoothstep(.6,1.,u));
  tint=vec4(COLOR.rgb,alpha);
  float r=INSTANCE_CUSTOM.y+INSTANCE_CUSTOM.z*age;
  info=vec4(cell,r,INSTANCE_CUSTOM.w,u);
  vec2 v=VERTEX.xy;
  vec3 world;
  if(cell==-5.){
   // Shoots up fast, hangs, and falls back into itself.
   float h=how.x*(1.-pow(1.-min(1.,u*2.2),3.))*(1.-.75*smoothstep(.45,1.,u));
   world=at+INV_VIEW_MATRIX[0].xyz*v.x*when.z*(1.+.7*u)+vec3(0.,(v.y+.5)*h,0.);
  }else if(cell==-3.||cell==-4.){
   // Flat on the grass, under everything that stands there.
   world=vec3(at.x,.012,at.z)+vec3(v.x,0.,v.y)*s;
  }else{
   if(cell<0.) v=mat2(vec2(cos(r),sin(r)),vec2(-sin(r),cos(r)))*v;
   // Toward the camera by half the size: puffs on the ground stay whole.
   world=at+(INV_VIEW_MATRIX[0].xyz*v.x+INV_VIEW_MATRIX[1].xyz*v.y)*s+INV_VIEW_MATRIX[2].xyz*s*.5;
  }
  POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(world,1.);
 }
}
void fragment(){
 vec2 p=UV*2.-1.;
 float seed=info.z,u=info.w;
 if(info.x>=0.){
  float c=floor(info.x+.5);
  vec2 cuv=(vec2(mod(c,4.),floor(c/4.))+clamp(UV,.004,.996))*.25;
  vec4 t=texture(atlas,cuv);
  ALBEDO=t.rgb*tint.rgb;
  ALPHA=t.a*tint.a;
 }else if(info.x<-5.5){
  // A bright edge sweeps round and drags a fading tail.
  float r=length(p),a=atan(p.y,p.x)/6.2832+.5;
  float head=.12+.62*smoothstep(0.,.55,u),tail=head-a;
  float thin=.20*clamp(1.-tail*2.2,0.,1.);
  float edge=1.-smoothstep(thin*.3,thin,abs(r-.74));
  ALBEDO=tint.rgb;
  ALPHA=tint.a*edge*smoothstep(0.,.05,tail)*(1.-smoothstep(.1,.46,tail))*(1.-smoothstep(.5,1.,u));
 }else if(info.x<-4.5){
  // Threads of water run upward through a shape that frays at the crown.
  float up=1.-UV.y;
  float run=noise(vec2(p.x*5.+seed*7.,up*3.5-u*5.))*.6+noise(vec2(p.x*13.+seed,up*8.-u*9.))*.4;
  float wide=mix(.62,.34,up)+.22*smoothstep(.6,1.,up);
  float body=1.-smoothstep(wide*.55,wide,abs(p.x)+(run-.5)*.5);
  float crown=1.-smoothstep(.62,.98,up+(run-.5)*.55);
  ALBEDO=tint.rgb*(.72+.42*run);
  ALPHA=tint.a*body*crown*smoothstep(0.,.14,up+(.4-run)*.1-p.x*p.x*.25)*(.45+.7*run);
 }else if(info.x<-3.5){
  float a=atan(p.y,p.x),r=length(p);
  // Rays thrown out of the crater, a burnt middle and a ragged edge.
  float ray=noise(vec2(a*5.+seed*9.,seed))*.5+noise(vec2(a*13.,seed*3.))*.3;
  float edge=1.-smoothstep(.12+.55*ray,.42+.62*ray,r+.25*(noise(p*5.+seed*4.)-.5));
  float ash=smoothstep(.16,.42,r)*noise(p*9.+seed);
  ALBEDO=tint.rgb*(.75+.9*ash);
  ALPHA=tint.a*edge*(.55+.45*(1.-smoothstep(0.,.55,r)));
 }else if(info.x<-2.5){
  float r=length(p),a=atan(p.y,p.x);
  float rough=noise(vec2(a*4.+seed*7.,r*3.-u*2.))*.6+noise(vec2(a*11.,r*9.+seed))*.4;
  float band=smoothstep(.45,.80,r+.22*(rough-.5))*(1.-smoothstep(.80,.99,r+.12*(rough-.5)));
  ALBEDO=tint.rgb*(.8+.45*rough);
  ALPHA=tint.a*band*(.35+.9*rough);
 }else{
  // The billow keeps its place in the world's light while it turns.
  float cr=cos(info.y),sr=sin(info.y);
  vec2 sun=mat2(vec2(cr,-sr),vec2(sr,cr))*vec2(.62,-.78);
  bool fire=info.x<-1.5;
  vec2 q=p*(fire?.92:.85)+seed*vec2(7.1,3.3)+vec2(0.,u*.35);
  q+=.22*(noise(p*1.7+seed*5.)-.5);
  float n=billow(q),toward=billow(q+sun*.13);
  float d=length(p)+(.52-n)*(fire?.44+.35*u:.62+.35*u);
  float a=1.-smoothstep(fire?.46:.30,fire?.82:.95,d);
  float round_=clamp(.5+.46*dot(p,sun),0.,1.);
  float light=clamp(round_*.75+(n-toward)*2.1+.14,0.,1.);
  vec3 c=tint.rgb*mix(.46,1.32,light);
  if(fire){
   // Hottest in the folds near the middle; cools from the rim inward.
   float heat=1.02-u*2.2-d*.62+(n-.5)*.95;
   vec3 glow=mix(vec3(.42,.05,.01),vec3(1.,.36,.05),smoothstep(.05,.42,heat));
   glow=mix(glow,vec3(1.,.80,.30),smoothstep(.38,.74,heat));
   glow=mix(glow,vec3(1.,.97,.82),smoothstep(.74,1.08,heat));
   c=mix(c,glow,smoothstep(-.10,.20,heat));
  }
  ALBEDO=c;
  ALPHA=a*tint.a;
 }
}
