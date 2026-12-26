// How crowd.gd packs one moving unit into the rows of its instance matrix:
//  0  x, z and heading at the start of this step
//  1  the same at its end
//  2  the two ticks, and the height of the ground (whole part: gun raised at
//     the start and end, in 1/64 of a radian, see step_lift)
//  3  three values each kind reads its own way
// Past its end a unit keeps going for a moment, until its next step arrives.
// The step runs by the match clock, so a pause freezes everything.
global uniform float battle_clock;
float step_share(mat4 m){return clamp((battle_clock-m[2].x)/max(m[2].y-m[2].x,.001),0.,1.4);}
float turn_mix(float a,float b,float t){
 float d=mod(b-a+3.14159265,6.2831853)-3.14159265;
 return a+d*t;
}
float step_yaw(mat4 m,float t){return turn_mix(m[0].z,m[1].z,t);}
vec3 step_place(mat4 m,float t){
 vec2 p=mix(m[0].xy,m[1].xy,t);
 return vec3(p.x,fract(m[2].z),p.y);
}
float step_lift(mat4 m,float t){
 float q=floor(m[2].z),a=mod(q,64.);
 return mix(a,floor(q/64.),min(t,1.))/64.;
}
