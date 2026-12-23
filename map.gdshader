shader_type spatial;
render_mode unshaded;
uniform sampler2D land:filter_linear,repeat_disable;
uniform sampler2D visibility_map:filter_linear_mipmap,repeat_disable;
uniform sampler2D ground:filter_linear_mipmap,repeat_enable;
// 1 on desert maps: dunes and dry scrub replace the grass.
uniform float desert=0.;
void fragment(){
 vec2 p=UV*208.;
 vec3 grass=texture(ground,p/35.).rgb;
 float noise=texture(ground,p/5.).g-.48;
 float h=texture(land,UV).r+noise*.105;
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
 vec3 g=mix(sand,grass,smoothstep(.51,.63,h));
 float ripple=sin(p.x*13.+p.y*15.+TIME*2.3+noise*20.);
 vec3 sea=mix(vec3(.033,.16,.267),vec3(.025,.692,.711),smoothstep(.05,.505,h));
 sea+=noise*.24+max(0.,ripple-.965)*1.1;
 sea+=vec3(.61)*smoothstep(.463,.495,h+.005*ripple);
 float f=textureLod(visibility_map,UV,1.).r;
 ALBEDO=mix(sea,g,smoothstep(.49,.51,h))*mix(vec3(.088,.125,.165),vec3(1.),f);
}
