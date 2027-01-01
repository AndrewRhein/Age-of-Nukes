shader_type spatial;
render_mode unshaded;
#include "res://atmosphere.gdshaderinc"
// Tiles along one side of the map (visuals.gd resize_map).
global uniform float map_edge;
// Private editor map size without a match-global write.
uniform float editor_map_edge=0.;
uniform sampler2D land:filter_linear,repeat_disable;
uniform sampler2D visibility_map:filter_linear_mipmap,repeat_disable;
uniform sampler2D ground:filter_linear_mipmap,repeat_enable;
// Each quadrant has its own mip guard. Reflect the sampling coordinates
// before the guard, with pre-fold gradients to avoid bright seams at turns.
uniform sampler2D materials:filter_linear_mipmap,repeat_disable;
uniform int climate=0;
uniform bool has_authored_surface=false;
// Local authored-surface display option. One existing soil evaluator.
uniform bool feather_authored_surface=false;
vec3 edge_palette(int kind){
 if(kind==0)return vec3(.43,.49,.22);
 if(kind==1)return vec3(.65,.53,.30);
 if(kind==2)return vec3(.79,.64,.44);
 return vec3(.78,.82,.87);
}
vec3 edge_beach(int kind){return kind==3?vec3(.50,.511,.502):vec3(.836,.729,.501);}
float edge_slope(int kind){return kind==3?.24:kind==2?.39:.47;}
uniform sampler2D authored_surface:filter_nearest,repeat_disable;
vec3 swatch(vec2 q,vec2 quadrant){
 vec2 folded=1.-abs(fract(q*.5)*2.-1.);
 return textureGrad(materials,.5*quadrant+.018+.464*folded,dFdx(q)*.464,dFdy(q)*.464).rgb;
}
vec3 soil(vec2 p,vec2 relief,float grain,int local_climate,out vec3 beach){
 // World locked. Long folds, broken margins and grit use unrelated scales.
 vec2 drift=texture(ground,p/57.).rg-vec2(.46,.48);
 float patchiness=texture(ground,p/19.+.07*drift).g-.48;
 vec2 q=p+vec2(sin(.26*p.y+.08*p.x),sin(.31*p.x-.13*p.y))*.47;
 vec2 crosscut=mat2(vec2(.8,.6),vec2(-.6,.8))*q;
 vec3 sand=swatch(q/14.,vec2(0.,1.));
 float fleck=(sand.g-.74)*.95+grain*.34;
 beach=vec3(.836,.729,.501)+fleck*.79;
 float wear=patchiness*.88+drift.y*.84+relief.y*.66+grain*.27;
 vec3 col;
 if(local_climate==2){
  float dune=.5+.5*sin(dot(p,vec2(.157,.11))+1.8*drift.y+patchiness);
  float gravel=smoothstep(.085,.32,wear+.4*fleck);
  vec3 grit=swatch(crosscut/8.,vec2(0.,1.));
  vec3 base=mix(vec3(.71,.537,.342),vec3(.89,.755,.536),dune);
  col=base+.76*fleck+.66*(grit.g-.74)+.12*(sand-sand.g);
  col=mix(col,col*vec3(.79,.79,.73)+grain*.24,gravel*.82);
 }else if(local_climate==3){
  vec3 snow=swatch(q/19.,vec2(1.));
  float drifted=swatch(crosscut/10.,vec2(1.)).g-.89;
  col=vec3(.773,.823,.874)+(snow.g-.89)*.94+drifted*.68+grain*.25;
  float melt=smoothstep(.103,.37,-wear+fleck*.5);
  col=mix(col,vec3(.45,.421,.347)+fleck,col.r*pow(melt,1.65)*.87);
  beach=vec3(.50,.511,.502)+fleck;
 }else{
  vec3 turf=swatch(q/13.,vec2(0.));
  vec3 straw=swatch(crosscut/12.,vec2(1.,0.));
  float dry=local_climate==1?smoothstep(-.39,.03,wear):smoothstep(.121,.416,wear);
  vec3 lawn=vec3(.372,.474,.166)+.63*(turf.g-.39)+.35*(turf-turf.g)*vec3(1.,1.,.45);
  vec3 fall=vec3(.665,.527,.293)+.72*(straw.g-.48)+.16*(straw-straw.g);
  col=mix(lawn,fall,dry)+.29*grain+.18*drift.y;
  float trail=smoothstep(.24,.45,wear+fleck*.55);
  col=mix(col,vec3(.565,.426,.267)+fleck,trail*.88);
 }
 return clamp(col,vec3(.045),vec3(.99));
}

#include "res://ground_types.gdshaderinc"
// Rolling ground (visuals.gd hills): light on each slope in red (0.5 is
// level), height in green. Both already fade to flat at the shore.
uniform sampler2D hills:filter_linear,repeat_disable;

// Wave phase stays in map coordinates as the camera moves. Use the grass
// sheet's grain at two scales to break up the regular wave fronts.
vec3 ocean(vec2 p,float depth,float bed,float grain,float rough,float clock,float pixel){
 vec2 drift=sin(p*vec2(.73,1.31)+p.yx*vec2(.42,-.72)+clock*vec2(.51,-.38));
 float swell=dot(p,vec2(2.2,3.8))+clock*1.4+bed*3.2+drift.x*1.4;
 float chop=dot(p,vec2(-4.8,7.2))-clock*2.1+rough*5.+drift.y*2.3;
 float small=dot(p,vec2(10.2,13.5))+clock*2.8+grain*6.+drift.x*3.;
 float detail=1.-smoothstep(.04,.19,pixel);
 float wind=.56+.44*sin(swell*.42+chop*.23+drift.x*2.+rough*4.);
 vec2 slope=vec2(.10,.25)*cos(swell)+vec2(-.13,.19)*cos(chop)*wind
            +vec2(.11,.14)*cos(small)*detail+vec2(grain,rough)*.32;
 float lit=clamp(.5+(slope.y*.8-slope.x*.32)*(1.-smoothstep(.1,.29,pixel)),0.,1.);
 vec3 lagoon=mix(vec3(.055,.55,.59),vec3(.34,.78,.70),smoothstep(.64,1.,depth));
 vec3 deep=mix(vec3(.025,.135,.224),vec3(.033,.30,.415),.57+bed*.54);
 vec3 water=mix(deep,lagoon,smoothstep(.04,.96,depth+bed*.10));
 water+=vec3(.024,.064,.078)*(lit-.46)+vec3(.024,.042,.036)*grain;
 // Broken bands of light move over the bottom only in the shallows.
 float net=abs(sin(swell+rough*3.)+.72*sin(chop*.67+sin(small)*.25));
 water+=vec3(.15,.21,.16)*(1.-smoothstep(.0,.19,net))*depth*depth*detail*.53;
 // A few soft glints, not a field of sparkles.
 float shine=smoothstep(.86,1.04,lit+grain*.3)*smoothstep(-.12,.23,rough+.15);
 water+=vec3(.36,.47,.48)*shine*shine*(.14+.3*detail);
 // Break on depth contours. Keep a thin wet margin when a crest recedes.
 float edge=1.-depth;
 float tide=sin(edge*37.+clock*1.75+bed*2.+rough*1.8);
 float foam=smoothstep(.63,.99,tide+grain*.62)*smoothstep(.75,.98,depth)*(.6+.4*wind);
 foam+=.72*(1.-smoothstep(.015,.105,edge+grain*.044));
 return mix(water,vec3(.82,.94,.86),clamp(foam,0.,.92));
}

void fragment(){
 vec2 p=UV*(editor_map_edge>0.?editor_map_edge:map_edge);

 float noise=texture(ground,p/5.).g-.48;
 float height=texture(land,UV).r;
 float h=height+noise*.066;
 vec2 relief=texture(hills,UV).rg-.5;
 vec3 sand;
 int local_climate=climate;
 int adjacent_climate=climate;
 float edge_mix=0.;
 bool adjacent_default=false;
 if(has_authored_surface&&height>=.5){
  int authored=int(round(texture(authored_surface,UV).r*255.));
  if(authored>=1&&authored<=4){
   local_climate=authored-1;
   if(feather_authored_surface){
    float edge=editor_map_edge>0.?editor_map_edge:map_edge;
    vec2 cell=floor(p),fraction=fract(p),dist=min(fraction,1.-fraction);
    float band=clamp(.27+noise*.15,.20,.34);
    if(min(dist.x,dist.y)<band){
     bool x_first=dist.x<=dist.y;
     vec2 step_x=vec2(fraction.x<.5?-1.:1.,0.);
     vec2 step_y=vec2(0.,fraction.y<.5?-1.:1.);
     vec2 neighbor=clamp(cell+(x_first?step_x:step_y),vec2(0.),vec2(edge-1.));
     int other=int(round(texture(authored_surface,(neighbor+.5)/edge).r*255.));
     float distance=x_first?dist.x:dist.y;
     if(other==authored&&max(dist.x,dist.y)<band){
      neighbor=clamp(cell+(x_first?step_y:step_x),vec2(0.),vec2(edge-1.));
      other=int(round(texture(authored_surface,(neighbor+.5)/edge).r*255.));
      distance=x_first?dist.y:dist.x;
     }
     if(other>=0&&other<=4&&other!=authored){
      adjacent_default=other==0;
      adjacent_climate=adjacent_default?climate:other-1;
      if(adjacent_climate!=local_climate)edge_mix=(adjacent_default?1.:.5)*(1.-smoothstep(0.,band,distance));
     }
    }
   }
  }
 }
 // One actual material evaluator, switched to the genuine local default
 // only on the inner edge nearest unpainted land. Smooth common hues
 // suppress a hard evaluator-switch line while keeping material texture
 // everywhere outside the narrow boundary band.
 int evaluated=(adjacent_default&&edge_mix>.5)?adjacent_climate:local_climate;
 vec3 grass=soil(p,relief,noise,evaluated,sand);
 float slope_gain=edge_slope(local_climate);
 if(edge_mix>0.){
  float keep=abs(1.-2.*edge_mix);
  vec3 common=mix(edge_palette(local_climate),edge_palette(adjacent_climate),edge_mix);
  grass=common+(grass-edge_palette(evaluated))*keep+noise*.07*(1.-keep);
  vec3 common_beach=mix(edge_beach(local_climate),edge_beach(adjacent_climate),edge_mix);
  sand=common_beach+(sand-edge_beach(evaluated))*keep+noise*.05*(1.-keep);
  slope_gain=mix(slope_gain,edge_slope(adjacent_climate),edge_mix);
 }
 if(has_ground_types&&height>=.5)grass=clamp(ground_paint(p,editor_map_edge>0.?editor_map_edge:map_edge,grass,noise,relief,TIME),vec3(.03),vec3(.99));
 vec3 color=mix(sand,grass,smoothstep(.51,.63,h));
 // Hills: slopes that face the sun brighten, the far sides fall into
 // soft shade, crests dry out a little and hollows stay greener.
 color*=1.+slope_gain*relief.x;
 color=mix(color,color*vec3(1.05,1.03,.9),clamp(relief.y*2.,0.,1.)*.5);
 color*=1.-clamp(-relief.y*2.,0.,1.)*.1;
 float pixel=length(dFdx(p));
 if(height<.57){
  float bed=(textureLod(ground,p/45.,2.).g-.5)*1.8;
  float rough=(textureLod(ground,p/9.+TIME*vec2(.009,-.007),2.).g-.5);
  vec3 sea=ocean(p,clamp(h*2.,0.,1.),bed,noise,rough,TIME,pixel);
  color=mix(sea,color,smoothstep(.487,.51,h));
 }
 float f=textureLod(visibility_map,UV,1.).r;
 ALBEDO=field_tone(min(color,vec3(.89))+.10*(1.-exp(-max(color-.89,vec3(0.))*10.)))*mix(vec3(.088,.125,.165),vec3(1.),f);
}
