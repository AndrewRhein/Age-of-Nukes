shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
// Original fantasy surface on an actual three-dimensional curved shell.
// Smooth growth is controlled by the confirmed game presentation clock.
uniform float animation_time=0.;
uniform float swell=0.;
uniform float strength=1.;
varying vec3 sphere_local;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
float fbm(vec2 p){return .52*noise(p)+.30*noise(p*2.11+vec2(4.2,8.7))+.18*noise(p*4.37-3.1);}
void vertex(){sphere_local=normalize(VERTEX);}
void fragment(){
 vec3 d=normalize(sphere_local);
 float rim=pow(1.-abs(dot(normalize(NORMAL),normalize(VIEW))),2.6);
 float t=animation_time;
 float a=atan(d.z,d.x);
 float h=asin(clamp(d.y,-1.,1.));
 float drift=fbm(vec2(a*2.8+h*3.1-t*.83,h*5.3+t*.33));
 float fluid=fbm(d.xy*5.2+vec2(t*.57,-t*.71))*.58+fbm(d.zy*4.7+vec2(-t*.41,t*.66))*.42;
 float streak=abs(sin(h*15.+a*3.+drift*10.-t*5.4));
 float thread=pow(1.-smoothstep(.07,.38,streak),1.55);
 float fine=pow(1.-abs(sin(a*18.+h*12.+fluid*11.+t*2.1)),7.)*.66;
 float current=pow(clamp(fluid,0.,1.),2.0);
 float band=pow(1.-smoothstep(.025,.16,abs(h-.16-.09*sin(a*3.-t*1.6))),2.);
 float intensity=clamp(.08+rim*.85+thread*.58+fine*.36+band*.18+swell*.16+current*.25,0.,1.);
 vec3 blue=mix(vec3(.028,.12,.52),vec3(.10,.70,1.),smoothstep(.14,.67,intensity));
 vec3 hot=mix(blue,vec3(.91,.98,1.),smoothstep(.52,1.,intensity));
 // Back surface is visible through the front, but the silhouette is
 // weighted to the rim rather than filling the scene with flat color.
 float alpha=(.085+.36*rim+.22*thread+.10*fine+.11*current+.10*band)*strength;
 alpha*=smoothstep(-.20,.065,d.y);
 ALBEDO=hot;
 ALPHA=clamp(alpha*(.80+.20*swell),0.,.80);
}
