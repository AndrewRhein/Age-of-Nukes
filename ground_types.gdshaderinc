// Ground types painted over the soil. Codes match engine/ground.mjs GROUND.
// One file per type in res://ground/. Patch edges are broken up by noise and
// blended over about half a tile.
uniform sampler2D ground_types:filter_nearest,repeat_disable;
uniform bool has_ground_types=false;
#include "res://ground/mud.gdshaderinc"
#include "res://ground/tallgrass.gdshaderinc"
#include "res://ground/rough.gdshaderinc"
#include "res://ground/ice.gdshaderinc"
#include "res://ground/deepsnow.gdshaderinc"
#include "res://ground/softsand.gdshaderinc"
#include "res://ground/marsh.gdshaderinc"
#include "res://ground/trail.gdshaderinc"
#include "res://ground/craters.gdshaderinc"
#include "res://ground/salt.gdshaderinc"
#include "res://ground/bramble.gdshaderinc"
#include "res://ground/ash.gdshaderinc"
vec3 ground_look(int code,vec2 p,vec3 base,float n,vec2 relief,float t){
 switch(code){
  case 1:return ground_mud(p,base,n,relief,t);
  case 2:return ground_tallgrass(p,base,n,relief,t);
  case 3:return ground_rough(p,base,n,relief,t);
  case 4:return ground_ice(p,base,n,relief,t);
  case 5:return ground_deepsnow(p,base,n,relief,t);
  case 6:return ground_softsand(p,base,n,relief,t);
  case 7:return ground_marsh(p,base,n,relief,t);
  case 8:return ground_trail(p,base,n,relief,t);
  case 9:return ground_craters(p,base,n,relief,t);
  case 10:return ground_salt(p,base,n,relief,t);
  case 11:return ground_bramble(p,base,n,relief,t);
  case 12:return ground_ash(p,base,n,relief,t);
 }
 return base;
}
vec3 ground_paint(vec2 p,float edge,vec3 base,float n,vec2 relief,float t){
 // Break the tile grid: look the code up at a noise-shifted point, and fade
 // to plain soil by the share of the four nearest tiles that carry it.
 vec2 q=p+vec2(sin(p.y*1.9+p.x*.7),sin(p.x*2.1-p.y*.6))*.28+n*.9;
 vec2 a=q-.5,cell=floor(a),f=smoothstep(.0,1.,a-cell);
 int best=0;float share=0.;
 int codes[4];float w[4];
 w[0]=(1.-f.x)*(1.-f.y);w[1]=f.x*(1.-f.y);w[2]=(1.-f.x)*f.y;w[3]=f.x*f.y;
 for(int i=0;i<4;i++)codes[i]=int(round(textureLod(ground_types,(cell+vec2(float(i%2),float(i/2))+.5)/edge,0.).r*255.));
 for(int i=0;i<4;i++){
  if(codes[i]==0)continue;
  float sum=0.;
  for(int j=0;j<4;j++)if(codes[j]==codes[i])sum+=w[j];
  if(sum>share){share=sum;best=codes[i];}
 }
 if(best==0)return base;
 return mix(base,ground_look(best,p,base,n,relief,t),smoothstep(.22,.62,share));
}
