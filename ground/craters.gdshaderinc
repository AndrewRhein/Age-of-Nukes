// Crater field on the ground. p: map tiles; base: the map's own soil; n: fine grain
// (-.5 to .5); relief: hill light and height; t: seconds.
vec3 ground_craters(vec2 p,vec3 base,float n,vec2 relief,float t){
 return mix(base,vec3(.33,.27,.21),.7)+n*.2;
}
