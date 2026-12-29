// Color grade only. No changes to sun position, geometry, alpha, culling,
// visibility or encoded outline metadata. Apply before any fog multiplier.
global uniform int field_atmosphere;
vec3 field_tone(vec3 c){
 if(field_atmosphere==0)return c;
 if(field_atmosphere==1){
  // A warm, softly golden late-day palette. Keep dark detail intact.
  return clamp(c*vec3(1.08,.98,.87),0.,1.);
 }
 if(field_atmosphere==2){
  // A slightly muted, cool palette, without flattening silhouette contrast.
  float l=dot(c,vec3(.2126,.7152,.0722));
  return clamp(mix(c,vec3(l),.12)*vec3(.93,1.025,1.10),0.,1.);
 }
 return c;
}
