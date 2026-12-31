shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;
// Additive light for projectiles.gd: muzzle stars, tracers and rocket flames.
// CUSTOM.x picks the shape: 0 soft glow, 1 streak, 2 star, 3 flame, 4 decorative ring,
// 5 firelight falling on the ground.
// Streaks and flames run from the instance origin back along basis X, the
// width is the length of basis Y; glows, stars and rings face the camera.
varying vec4 tint;
varying vec4 info;
void vertex(){
 tint=COLOR;
 info=INSTANCE_CUSTOM;
 vec3 c=MODEL_MATRIX[3].xyz;
 vec3 world;
 if(info.x>.5&&info.x<1.5||info.x>2.5&&info.x<3.5){
  vec3 axis=MODEL_MATRIX[0].xyz;
  vec3 eye=normalize(INV_VIEW_MATRIX[2].xyz);
  vec3 lat=cross(eye,normalize(axis+vec3(1e-5)));
  lat=length(lat)<1e-3?INV_VIEW_MATRIX[0].xyz:normalize(lat);
  float w=length(MODEL_MATRIX[1].xyz);
  world=c+axis*(VERTEX.x-.5)+lat*VERTEX.y*w;
 }else if(info.x>4.5){
  float s=length(MODEL_MATRIX[0].xyz);
  world=vec3(c.x,.016,c.z)+vec3(VERTEX.x,0.,VERTEX.y)*s;
 }else{
  float s=length(MODEL_MATRIX[0].xyz);
  float r=info.y;
  vec2 v=mat2(vec2(cos(r),sin(r)),vec2(-sin(r),cos(r)))*VERTEX.xy;
  // Lift the sprite toward the camera by its own size so a big flash is
  // not cut in half where it meets the ground.
  world=c+(INV_VIEW_MATRIX[0].xyz*v.x+INV_VIEW_MATRIX[1].xyz*v.y)*s+INV_VIEW_MATRIX[2].xyz*s*.6;
 }
 POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(world,1.);
}
void fragment(){
 vec2 p=UV*2.-1.;
 float a=0.;
 vec3 col=tint.rgb;
 if(info.x>4.5){
  a=pow(max(0.,1.-length(p)),1.7);
 }else if(info.x<.5){
  a=pow(max(0.,1.-length(p)),2.2);
 }else if(info.x<1.5){
  float along=UV.x;
  float across=abs(p.y);
  a=smoothstep(0.,.9,along)*(1.-smoothstep(.1,1.,across));
  col=mix(col,vec3(1.,.97,.85),smoothstep(.55,1.,along)*(1.-smoothstep(0.,.35,across)));
 }else if(info.x<2.5){
  float r=length(p);
  float rays=max(exp(-abs(p.x)*16.)*(1.-abs(p.y)),exp(-abs(p.y)*16.)*(1.-abs(p.x)));
  vec2 q=vec2(p.x+p.y,p.x-p.y)*.7071;
  rays=max(rays,.55*max(exp(-abs(q.x)*20.)*(1.-abs(q.y)*1.3),exp(-abs(q.y)*20.)*(1.-abs(q.x)*1.3)));
  a=max(pow(max(0.,1.-r*1.15),2.)*1.4,rays);
  col=mix(col,vec3(1.,.96,.82),pow(max(0.,1.-r*1.6),2.));
 }else if(info.x<3.5){
  float t=1.-UV.x;
  float y=abs(p.y);
  float jet=1.-smoothstep(.05,.95-.55*t,y);
  float heat=(1.-smoothstep(0.,1.,t))*jet;
  col=mix(col,vec3(1.,.95,.78),smoothstep(.45,1.,heat));
  a=heat;
 }else{
  // An art-directed, camera-facing ring; not a radius or force indicator.
  float r=length(p);
  float band=1.-smoothstep(.07,.20,abs(r-.62));
  a=max(band*.95,.30*pow(max(0.,1.-r),2.));
  col=mix(col,vec3(.88,.97,1.),band*.35);
 }
 ALBEDO=col;
 ALPHA=clamp(a*tint.a,0.,1.);
}
