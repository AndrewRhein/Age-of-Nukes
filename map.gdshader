shader_type spatial;
render_mode unshaded;
uniform sampler2D land:filter_linear,repeat_disable;
uniform sampler2D visibility_map:filter_linear_mipmap,repeat_disable;
uniform sampler2D ground:filter_linear_mipmap,repeat_enable;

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
 water+=vec3(.032,.085,.103)*(lit-.46)+vec3(.03,.052,.044)*grain;
 // Broken bands of light move over the bottom only in the shallows.
 float net=abs(sin(swell+rough*3.)+.72*sin(chop*.67+sin(small)*.25));
 water+=vec3(.15,.21,.16)*(1.-smoothstep(.0,.19,net))*depth*depth*detail*.53;
 float shine=smoothstep(.78,.99,lit+grain*.48)*smoothstep(-.12,.23,rough+.15);
 water+=vec3(.59,.76,.78)*shine*shine*(.32+.68*detail);
 // Break on depth contours. Keep a thin wet margin when a crest recedes.
 float edge=1.-depth;
 float tide=sin(edge*37.+clock*1.75+bed*2.+rough*1.8);
 float foam=smoothstep(.63,.99,tide+grain*.62)*smoothstep(.75,.98,depth)*(.6+.4*wind);
 foam+=.72*(1.-smoothstep(.015,.105,edge+grain*.044));
 return mix(water,vec3(.82,.94,.86),clamp(foam,0.,.92));
}

void fragment(){
 vec2 p=UV*208.;
 vec3 grass=texture(ground,p/35.).rgb;
 float noise=texture(ground,p/5.).g-.48;
 float height=texture(land,UV).r;
 float h=height+noise*.066;
 vec3 sand=vec3(.865,.763,.509)+noise*.29;
 vec3 color=mix(sand,grass,smoothstep(.51,.63,h));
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
