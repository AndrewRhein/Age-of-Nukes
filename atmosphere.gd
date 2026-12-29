extends RefCounted
# A local battlefield color mood, independent of baked sun direction,
# visibility, commander setup, terrain palette and owner colors.
const MODES=["daylight","warm","cool"]
const NAMES=["Daylight (original)","Warm evening","Cool overcast"]

static func preference(value)->String:
 return value if value is String and value in MODES else "daylight"

static func index(value)->int:
 return MODES.find(preference(value))

static func read(cfg:ConfigFile)->String:
 return preference(cfg.get_value("options","field_atmosphere","daylight"))

static func write(cfg:ConfigFile,value):
 cfg.set_value("options","field_atmosphere",preference(value))

static func apply(value)->int:
 var mode=index(value)
 RenderingServer.global_shader_parameter_set("field_atmosphere",mode)
 return mode
