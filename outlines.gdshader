shader_type spatial;
render_mode unshaded, depth_test_disabled, depth_draw_never, cull_disabled;
uniform sampler2D units : filter_nearest, repeat_disable;
uniform sampler2D scene : hint_depth_texture, filter_nearest, repeat_disable;

void vertex(){
 POSITION=vec4(VERTEX.xy*2.,1.,1.);
}
void fragment(){
 vec4 mask=textureLod(units,SCREEN_UV,0.);
 if(mask.a<.5)discard;
 // Reverse Z. Compare against the closest visible surface, allowing for
 // quantization of the unit depth stored in two eight-bit channels.
 float depth=mask.r+mask.g/255.;
 float front=textureLod(scene,SCREEN_UV,0.).r;
 float cover=front-depth;
 if(cover<.00016)discard;
 // Below-water hulls should remain under the surface.
 vec4 clip=vec4(SCREEN_UV*2.-1.,mix(CLIP_SPACE_FAR,1.,front),1.);
 vec4 world=INV_VIEW_MATRIX*INV_PROJECTION_MATRIX*clip;
 if(world.y/world.w<.045)discard;
 vec2 px=1.55/vec2(textureSize(units,0));
 float edge=min(min(textureLod(units,SCREEN_UV+vec2(px.x,0.),0.).a,
                    textureLod(units,SCREEN_UV-vec2(px.x,0.),0.).a),
                min(textureLod(units,SCREEN_UV+vec2(0.,px.y),0.).a,
                    textureLod(units,SCREEN_UV-vec2(0.,px.y),0.).a));
 // The four player colors have distinct blue channels (1, .30, .60, .17).
 vec3 color=mask.b>.8?vec3(.3,.68,1.):mask.b>.48?vec3(.1,.93,.78):
            mask.b>.22?vec3(1.,.39,.32):vec3(1.,.81,.25);
 ALBEDO=mix(mix(color,vec3(1.),.35),color,edge);
 ALPHA=mix(.95,.23,edge);
}
