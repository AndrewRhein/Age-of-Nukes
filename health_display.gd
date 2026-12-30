extends RefCounted
# Health-only local display preference. The bright fill and dark empty
# track remain distinct without relying on red/green hue perception.
const FILL=Color("9defff")
const EMPTY=Color("61391d")

static func read(cfg:ConfigFile)->bool:
 var value=cfg.get_value("options","high_contrast_health",false)
 return value is bool and value

static func write(cfg:ConfigFile,enabled:bool):
 cfg.set_value("options","high_contrast_health",enabled)

static func field_height(enabled:bool)->int:
 return 4 if enabled else 2

static func field_fill(enabled:bool)->Color:
 return FILL if enabled else Color("59d34d")

static func field_empty(enabled:bool)->Color:
 return EMPTY if enabled else Color("cb3b33")

# Health bars follow the local selection, independent of owner or batching.
# Crowd instancing changes how a mesh is drawn, not which selected unit is
# inspectable. Hover-only units remain hidden by the caller's selection flag.
static func should_draw_field_bar(selected:bool,_batched:bool)->bool:
 return selected
