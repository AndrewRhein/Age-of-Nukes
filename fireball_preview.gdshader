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
 if(info.x>3.5){
  vec3 axis=MODEL_MATRIX[0].xyz;
  vec3 eye=normalize(INV_VIEW_MATRIX[2].xyz);
  vec3 lat=cross(eye,normalize(axis+vec3(1e-5)));
  lat=length(lat)<1e-3?INV_VIEW_MATRIX[0].xyz:normalize(lat);
  at=center+axis*(VERTEX.x-.5)+lat*VERTEX.y*length(MODEL_MATRIX[1].xyz);
 }else if(info.x>1.5&&info.x<2.5){
  at=center+vec3(VERTEX.x*s,0.,VERTEX.y*s);
 }else{
  vec2 v=VERTEX.xy;
  if(info.x>.5&&info.x<1.5){v.y*=.78;}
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
  // A dense rolling fire cloud, shaded from a hot center to smoky edges.
  float edge=radius+(n-.48)*.43+(n2-.5)*.16;
  heat=clamp((1.-edge)*1.05+(n2-.5)*.30,0.,1.);
  alpha=(1.-smoothstep(.49,.99,edge))*smoothstep(.02,.24,heat);
 }else if(info.x<1.5){
  // Continuous, low flame front. Multiple tongues rise through one broad
  // turbulent envelope; the billboard stays rooted to the same spot.
  float h=clamp((1.-p.y)*.5,0.,1.);
  float edge_x=abs(p.x+(n-.5)*(.18+.26*h));
  float crown=.37+.57*turbulence(vec2(p.x*3.6+seed,clock*.82));
  crown*=1.-.34*pow(abs(p.x),1.6);
  float shape=(1.-smoothstep(crown-.16,crown+.09,h))*(1.-smoothstep(.62,.99,edge_x));
  float detail=turbulence(vec2(p.x*6.7+seed,h*5.8-clock*1.7));
  heat=clamp(.72*(1.-h)+.47*(detail-.28)+.14*(1.-edge_x),0.,.95);
  alpha=shape*smoothstep(0.,.075,h)*(1.-smoothstep(.88,1.,h));
 }else if(info.x<2.5){
  // Low, dark-orange contact heat beneath the flame front.
  float d=radius+(n-.5)*.37;
  heat=clamp(.69-d*.62+(n2-.5)*.45,0.,1.)*.68;
  alpha=(1.-smoothstep(.43,1.,d))*.67;
 }else if(info.x<3.5){
  // A soft inward-moving turbulent shell, never a bright targeting ring.
  float shell=abs(radius-(.63-.29*phase)+(n-.5)*.28);
  heat=.25+.46*(1.-smoothstep(.025,.31,shell));
  alpha=(1.-smoothstep(.02,.29,shell))*smoothstep(.0,.17,radius)*(.58+.42*n2);
 }else{
  // Tapered, continuous comet wake, roughened by flowing noise.
  float along=UV.x;
  float bend=p.y+(n-.5)*.34*(1.-along);
  float width=mix(.10,.70,pow(along,.67));
  float contour=abs(bend)/(width+.008);
  heat=clamp(along*.85+(n2-.5)*.31-contour*.24,0.,.94);
  alpha=(1.-smoothstep(.45,1.04,contour))*smoothstep(0.,.28,along)*(1.-smoothstep(.91,1.,along));
 }
 vec3 col=mix(vec3(.22,.028,.009),vec3(.97,.19,.022),smoothstep(.04,.44,heat));
 col=mix(col,vec3(1.,.61,.075),smoothstep(.38,.79,heat));
 col=mix(col,vec3(1.,.92,.68),smoothstep(.76,1.,heat));
 ALBEDO=col*tint.rgb;
 ALPHA=clamp(alpha*tint.a,0.,1.);
}
