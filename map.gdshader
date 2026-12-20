shader_type spatial;
render_mode unshaded;
uniform sampler2D land:filter_linear,repeat_disable;
uniform sampler2D visibility_map:filter_linear_mipmap,repeat_disable;
uniform sampler2D ground:filter_linear_mipmap,repeat_enable;
void fragment(){
 vec2 p=UV*208.;
 vec3 grass=texture(ground,p/35.).rgb;
 float noise=texture(ground,p/5.).g-.48;
 float h=texture(land,UV).r+noise*.105;
 vec3 sand=vec3(.865,.763,.509)+noise*.29;
 vec3 g=mix(sand,grass,smoothstep(.51,.63,h));
 float ripple=sin(p.x*13.+p.y*15.+TIME*2.3+noise*20.);
 vec3 sea=mix(vec3(.033,.16,.267),vec3(.025,.692,.711),smoothstep(.05,.505,h));
 sea+=noise*.24+max(0.,ripple-.965)*1.1;
 sea+=vec3(.61)*smoothstep(.463,.495,h+.005*ripple);
 float f=textureLod(visibility_map,UV,1.).r;
 ALBEDO=mix(sea,g,smoothstep(.49,.51,h))*mix(vec3(.088,.125,.165),vec3(1.),f);
}
