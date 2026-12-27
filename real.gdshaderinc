// The look of the model viewer, for the realistic vehicles, ships and rounds:
// service paint with grime, rain streaks, rust and plating seams, sky occlusion
// and cast shadows from a height map, one warm sun and a filmic curve.
// tools/kit.mjs writes the height maps (art/tops.png) and tools/bake.mjs the
// coordinates: UV is the spot in the height map, UV2 is height and kind
// (0 vehicle, 1 small object, 2 ship).
uniform sampler2D tops:filter_linear,repeat_disable,hint_default_black;
#include "res://sun.gdshaderinc"
const vec3 REAL_SUN=DAYLIGHT/1.891798;

#ifdef SOOT
const int REAL_AO=3,REAL_SUN_STEPS=3;
#else
const int REAL_AO=8,REAL_SUN_STEPS=10;
#endif
float real_hash(vec2 p){
 p=fract(p*vec2(123.34,456.21));
 p+=dot(p,p+45.32);
 return fract(p.x*p.y);
}
// Value noise and four octaves of it, from art/grain.png (tools/grain.mjs).
uniform sampler2D grain_map:filter_linear_mipmap,repeat_enable;
float real_noise(vec2 p){return texture(grain_map,p/64.).r;}
float real_fbm(vec2 p){return texture(grain_map,p/32.).g;}
// Height of the model above its lowest point, in shares of its map, and the
// underside of that surface where it hangs over open air.
vec2 real_top(vec2 spot,vec2 cell){
 return textureLod(tops,(cell+clamp(spot,.004,.996))/8.,0.).rg*.5;
}
vec3 real_fit(vec3 v){
 return (v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);
}
vec3 real_film(vec3 c){
 c*=1.4;
 c=real_fit(vec3(dot(c,vec3(.59719,.35458,.04823)),dot(c,vec3(.076,.90834,.01566)),dot(c,vec3(.0284,.13383,.83777))));
 c=clamp(vec3(dot(c,vec3(1.60475,-.53108,-.07367)),dot(c,vec3(-.10208,1.10813,-.00605)),dot(c,vec3(-.00327,-.07276,1.07602))),0.,1.);
 return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
}
// paint: display color. n: normal in the model's frame. world: the same in the
// world, facing the camera. sun: direction to the sun in the model's frame.
vec3 real_color(vec3 paint,vec2 uv,vec2 lift,vec3 n,vec3 world,vec3 sun,vec2 pixel){
 vec2 cell=floor(uv*8.),spot=uv*8.-cell;
 vec3 p=vec3(spot.x,lift.x,spot.y);
 bool ship=lift.y>1.5,small=lift.y>.5&&!ship;
 vec3 c=mix(paint/12.92,pow((paint+.055)/1.055,vec3(2.4)),step(.04045,paint));
 float lum=dot(c,vec3(.3,.6,.1));
 vec3 q=p*(ship?64.:28.);
 float up=clamp(n.y,0.,1.),wall=1.-smoothstep(.35,.75,abs(n.y));
 float seams=ship?1.:small?0.:.5,wear=ship?1.:small?.15:.7;
 float along=abs(n.x)>abs(n.z)*1.07+.02?q.z:q.x;
 vec2 side=vec2(along,q.y);
 float big=real_fbm(q.xz*.35+q.y*.2),fine=real_fbm(q.xz*2.3+vec2(q.y*2.,0.));
 c*=ship?.74+.36*big+.22*(fine-.4):.62+.5*big+.5*(fine-.4);
 float streak=real_noise(vec2(along*5.5,q.y*.45))*real_noise(vec2(along*1.3+9.,q.y*.25+4.));
 c*=1.-wall*.27*wear*smoothstep(.24,.7,streak);
 float run=real_noise(vec2(along*7.,q.y*.35+20.))*real_fbm(side*vec2(.7,.5)+31.);
 float rust=(wall*smoothstep(.38,.56,run)*.36+up*smoothstep(.62,.8,real_fbm(q.xz*1.4+50.))*.13)*(ship?1.:.35);
 c=mix(c,vec3(.115,.05,.026)*(.6+fine),wear*rust*smoothstep(.01,.06,lum));
 vec2 g=wall>.5?side/vec2(3.2,1.5):q.xz/vec2(3.4,2.2);
 g.x+=.5*mod(floor(g.y),2.);
 vec2 gw=fwidth(q.xz+q.y)*.5+.012;
 vec2 line=1.-smoothstep(vec2(0.),gw,.5-abs(fract(g)-.5));
 c*=1.-.26*seams*max(line.x,line.y)*clamp(1.-max(gw.x,gw.y)*2.6,0.,1.);
 c*=1.+seams*(-.05+.1*real_hash(floor(g)+3.));
 if(ship)c=mix(c,vec3(.045,.055,.035),wall*.55*smoothstep(1.1,0.,q.y+.5*(fine-.5)));
 else if(!small){
  float dust=smoothstep(.1,0.,p.y)*(.25+.75*fine);
  c=mix(c,vec3(.17,.135,.085),.62*dust*wall);
  c=mix(c,vec3(.2,.165,.11),up*.2*smoothstep(.4,.7,big));
 }
 // Sky occlusion from whatever stands taller nearby.
 vec3 base=p+n*mix(.004,.012,wall);
 float spin=real_hash(pixel)*6.283,ao=0.;
 for(int i=0;i<REAL_AO;i++){
  float a=spin+float(i)*2.4,r=.03*sqrt((float(i)+.6)/float(REAL_AO));
  vec2 top=real_top(base.xz+r*vec2(cos(a),sin(a)),cell);
  ao+=clamp((top.x-p.y-.004)/r*.7,0.,1.)*(top.y>.004&&p.y<top.y-.004?.25:1.);
 }
 ao=1.-.78*pow(ao/float(REAL_AO),.75);
 // March toward the sun over the same map for cast shadows.
 float lit=max(0.,dot(world,REAL_SUN));
 if(lit>0.){
  float shade=0.,jitter=real_hash(pixel+3.);
  for(int i=0;i<REAL_SUN_STEPS;i++){
   float t=.008+.32*pow((float(i)+jitter)/float(REAL_SUN_STEPS),1.6);
   vec3 at=base+sun*t;
   vec2 top=real_top(at.xz,cell);
   shade=max(shade,smoothstep(.003,.011,top.x-at.y)*(top.y>.004?smoothstep(-.006,0.,at.y-top.y):1.));
  }
  lit*=1.-shade;
 }
 c*=mix(1.,ao,.42)*.97;
 vec3 sky=mix(vec3(.29,.267,.22),vec3(.769,.824,.886),.5+.5*world.y)*ao;
 float glint=pow(max(0.,dot(world,normalize(REAL_SUN+vec3(.612,.5,.612)))),14.);
 vec3 warm=vec3(2.8,2.59,2.33)*lit;
 vec3 fill=vec3(.254,.281,.329)*max(0.,dot(world,vec3(-.408,.408,.816)));
 return real_film(c*(sky+warm+fill)+warm*glint*.035+sky*.02);
}
