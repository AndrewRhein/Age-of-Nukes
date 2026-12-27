shader_type spatial;
render_mode unshaded;
// Tiles along one side of the map (visuals.gd resize_map).
global uniform float map_edge;
uniform sampler2D land:filter_linear,repeat_disable;
uniform sampler2D visibility_map:filter_linear_mipmap,repeat_disable;
uniform sampler2D ground:filter_linear_mipmap,repeat_enable;
// 1 on desert maps: dunes and dry scrub replace the grass.
uniform float desert=0.;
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
 vec2 p=UV*map_edge;
 vec3 grass=texture(ground,p/35.).rgb;
 float noise=texture(ground,p/5.).g-.48;
 float height=texture(land,UV).r;
 float h=height+noise*.066;
 vec3 sand=vec3(.865,.763,.509)+noise*.29;
 if(desert>.5){
  float dune=sin(p.x*.21+p.y*.13+noise*3.5)*.5+.5;
  float crest=pow(max(0.,sin(p.x*.21+p.y*.13+noise*3.5+.9)),9.);
  float fine=sin(p.x*2.3+p.y*1.4+noise*11.);
  vec3 dry=mix(vec3(.74,.56,.33),vec3(.92,.78,.54),dune)+noise*.16+fine*.012-crest*.1;
  float scrub=smoothstep(.13,.3,texture(ground,p/13.).g-texture(ground,p/13.).r+noise*.3);
  grass=mix(dry,vec3(.55,.50,.31)+noise*.2,scrub*.35);
  sand=mix(sand,vec3(.86,.74,.50)+noise*.2,.5);
 }
 vec3 color=mix(sand,grass,smoothstep(.51,.63,h));
 // Hills: slopes that face the sun brighten, the far sides fall into
 // soft shade, crests dry out a little and hollows stay greener.
 vec2 relief=texture(hills,UV).rg-.5;
 color*=1.+.62*relief.x;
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
 ALBEDO=color*mix(vec3(.088,.125,.165),vec3(1.),f);
}
