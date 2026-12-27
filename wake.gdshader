shader_type spatial;
render_mode unshaded, depth_draw_never;

// Local +X points to the bow. Keep both arms flat against the sea.
varying vec2 stern;
void vertex() {
 stern = vec2(.5 - VERTEX.x * .5, VERTEX.z);
}
void fragment() {
 float aft = stern.x;
 float side = abs(stern.y);
 float wave = sin(aft * 27.0 - TIME * 5.0 + stern.y * 3.0);
 float crest = .26 + .56 * aft + .035 * wave;
 float foam = 1.0 - smoothstep(.035, .18, abs(side - crest));
 float wash = (1.0 - smoothstep(.0, crest, side)) * (.3 + .14 * wave);
 ALBEDO = vec3(.73, .91, .93);
 ALPHA = (.54 * foam + wash) * smoothstep(.0, .12, aft) * (1.0 - smoothstep(.18, 1.0, aft));
}
