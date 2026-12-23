// Coordinates are measured in projected map tiles around the building origin.
// Static noise keeps fractured edges fixed when the camera moves or zooms.
uniform vec3 break_a = vec3(0.);
uniform vec3 break_b = vec3(0.);
uniform float damage_span = 0.;
// Below a quarter of its health a building is structurally breached: the
// dark cavity opens through the wall and shows what stands behind it.
uniform bool breach = false;

vec2 break_offset(vec2 point) {
 vec2 p=(point-break_a.xy)/break_a.z;
 if(break_b.z>0.){
  vec2 second=(point-break_b.xy)/break_b.z;
  if(dot(second,second)<dot(p,p))p=second;
 }
 return p;
}

float break_chip(vec2 point) {
 vec2 block=floor(point*17.);
 return fract(sin(dot(block,vec2(12.9898,78.233)))*43758.5453);
}

// The caller says whether this fragment is above the lowest course of the
// wall, so a breach never opens into the ground.
bool breached(vec2 point, bool raised) {
 if(!breach||!raised||break_a.z<=0.)return false;
 vec2 p=break_offset(point);
 return length(p)+.24*break_chip(point)<.3;
}

vec3 fractured(vec3 base, vec2 point) {
 vec2 p=break_offset(point);
 float r=length(p);
 if(r>1.2)return base;
 float chip=break_chip(point);
 float edge=r+.24*chip;
 // Jagged exposed material around a dark cavity, with radiating cracks.
 vec3 stone=vec3(.21,.17,.135)*(.65+chip);
 vec3 center=mix(vec3(.019,.014,.012),stone,smoothstep(.34,.45,edge));
 float split=min(abs(p.x-.42*p.y),abs(p.y+.55*p.x));
 float crack=1.-smoothstep(.015,.085,abs(split-.11*chip));
 vec3 surface=base*(1.-(.48+.48*crack)*(1.-smoothstep(.47,1.15,edge)));
 return mix(center,surface,smoothstep(.55,.67,edge));
}
