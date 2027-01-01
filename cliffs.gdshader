shader_type spatial;
render_mode unshaded,cull_disabled;
#include "res://sun.gdshaderinc"
#include "res://atmosphere.gdshaderinc"
// One continuous rock face per run (cliffs.gd). Facets come from screen
// derivatives, so the mesh carries no normals and stays indexed.
uniform sampler2D sight:filter_linear_mipmap,repeat_disable,hint_default_white;
uniform sampler2D ground:filter_linear_mipmap,repeat_enable;
uniform float span=208.;
uniform int climate=0;
varying vec3 place;
varying vec3 part; // recess, height share, turf
void vertex(){
 place=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 part=COLOR.rgb;
}
void fragment(){
 vec3 n=normalize(cross(dFdx(place),dFdy(place)));
 if(dot(n,vec3(.612372,.5,.612372))<0.)n=-n;
 float along=abs(n.x)>abs(n.z)?place.z:place.x;
 float up=smoothstep(.55,.85,n.y);
 // Tall narrow streaks on the walls, long thin beds across them.
 float streak=texture(ground,vec2(along/3.1,place.y/17.)).g-.48;
 float bed=texture(ground,vec2(along/23.,place.y/2.1+.3)).g-.48;
 float grit=texture(ground,place.xz/4.+place.y*vec2(.13,.19)).g-.48;
 vec3 rock=climate==2?vec3(.71,.49,.31):climate==3?vec3(.47,.49,.52):climate==1?vec3(.59,.49,.37):vec3(.51,.475,.415);
 rock*=1.+(1.-up)*(streak*1.1+bed*.9)+grit*.6;
 rock*=mix(.56,1.,part.r)*mix(.66,1.,smoothstep(0.,.42,part.g));
 vec3 turf=climate==2?vec3(.79,.64,.44):climate==3?vec3(.86,.90,.95):climate==1?vec3(.62,.53,.29):vec3(.41,.48,.19);
 turf*=1.+grit*.9;
 // The turf breaks up at the rim instead of ending on a ruled line; snow
 // and dust also settle on ledges.
 float settle=climate>=2?up*.62:up*.25;
 float top=smoothstep(.42,.60,part.b+grit*.9);
 rock=mix(rock,turf,max(top,settle*smoothstep(-.10,.10,grit)));
 float sun=max(0.,dot(n,normalize(DAYLIGHT)));
 vec3 lit=(.44+.16*n.y)*vec3(.87,.96,1.08)+sun*vec3(.83,.78,.67);
 float f=textureLod(sight,place.xz/span,1.).r;
 ALBEDO=field_tone(clamp(rock*lit,0.,.97))*mix(vec3(.088,.125,.165),vec3(1.),f);
}
