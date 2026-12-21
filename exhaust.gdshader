shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;

// Local +X is the aircraft nose. Project a camera-facing ribbon from
// the nozzle along -X so a turn never detaches the hot core.
void vertex(){
 vec3 eye = normalize(INV_VIEW_MATRIX[2].xyz);
 vec3 axis = normalize(MODEL_MATRIX[0].xyz);
 vec3 lateral = normalize(cross(eye,axis));
 float width = length(MODEL_MATRIX[1].xyz);
 vec3 world = MODEL_MATRIX[3].xyz + lateral * VERTEX.y * width
            + MODEL_MATRIX[0].xyz * (VERTEX.x - .5);
 POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(world,1.);
}
void fragment(){
 float t = 1.0-UV.x;
 float y = abs(2.0*UV.y-1.0);
 float jet = 1.0-smoothstep(.04,.88-.48*t,y);
 float heat = (1.-smoothstep(.0,.96,t))*jet;
 ALBEDO = mix(vec3(.28,.37,1.),vec3(1.,.64,.24),heat);
 ALPHA = heat*.9;
}
