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


# Preserve exact empty/full and the proportional middle. Only the two
# subpixel endpoints need a one-pixel minimum: a living selection should
# never look dead, and a damage sliver should never look full.
# Keep in step with marks.gdshader (the instanced field bar).
static func field_fill_width(width:float,share:float)->float:
 if share<=0.:return 0.
 if share>=1.:return width
 return clampf(width*share,1.,width-1.)
