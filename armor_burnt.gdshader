shader_type spatial;
render_mode cull_disabled, unshaded;
// Wrecks are nearly black. A quarter of the light samples looks the same.
#define SOOT
#include "res://armor.gdshaderinc"
