shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
uniform sampler2D skin : source_color, filter_linear_mipmap, repeat_disable;
uniform float demo_time = 0.0;
uniform float step_alpha = 0.0;
// Model appearance and civilian gait only. Instance custom data holds a
// normalized phase, moving flag, next-step local forward distance and
// signed vertical interpolation offset (biased into the 0..1 range).
void vertex() {
 float tag = COLOR.r;
 float swing = sin(demo_time * 7.8 + INSTANCE_CUSTOM.r * 6.2831853) * INSTANCE_CUSTOM.g;
 float angle = 0.0;
 float pivot_y = 0.0;
 if (tag > 0.1 && tag < 0.3) { angle = swing * 0.54; pivot_y = 0.78; }
 if (tag > 0.3 && tag < 0.5) { angle = -swing * 0.54; pivot_y = 0.78; }
 if (tag > 0.5 && tag < 0.7) { angle = -swing * 0.33; pivot_y = 1.25; }
 if (tag > 0.7) { angle = swing * 0.33; pivot_y = 1.25; }
 if (tag > 0.1) {
  float c = cos(angle), s = sin(angle);
  mat2 rot = mat2(vec2(c,s),vec2(-s,c));
  VERTEX.yz = rot * (VERTEX.yz - vec2(pivot_y,0.0)) + vec2(pivot_y,0.0);
  NORMAL.yz = rot * NORMAL.yz;
 }
 VERTEX.z += INSTANCE_CUSTOM.b * step_alpha;
 VERTEX.y += (INSTANCE_CUSTOM.a - 0.5) * step_alpha;
}
void fragment() {
 ALBEDO = texture(skin, UV).rgb;
 ROUGHNESS = 0.83;
 METALLIC = 0.0;
 SPECULAR = 0.26;
}
