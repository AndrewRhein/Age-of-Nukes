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
 // Tapered, overlapping shock diamonds inside a cooler, soft-edged plume.
 float cell = pow(abs(cos(t*15.0)), 3.0);
 float radius = (0.54 + 0.16*cell)*(1.0 - 0.81*t);
 float core = 1.0-smoothstep(0.02, radius, y);
 float halo = 1.0-smoothstep(0.0, 0.98-0.38*t, y);
 float heat = core*(0.62 + 0.38*cell);
 vec3 rim = mix(vec3(0.19,0.39,1.0), vec3(1.0,0.32,0.055), smoothstep(0.12,0.73,t));
 ALBEDO = mix(rim,vec3(1.0,0.94,0.73),heat);
 ALPHA = (0.47*halo+0.83*heat)*(1.0-smoothstep(0.18,1.0,t));
}
