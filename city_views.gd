extends RefCounted
# Match-local active commander camera positions. No entity IDs, fog data,
# selection, zoom or commands are stored; only the presentation mode saves.
const SLOTS=4
var positions={}

static func read(cfg:ConfigFile)->bool:
 var value=cfg.get_value("options","city_views_open",false)
 return value if value is bool else false

static func write(cfg:ConfigFile,on:bool):
 cfg.set_value("options","city_views_open",on)

static func digit(e:InputEventKey)->int:
 # Native numeric/keypad chords belong to city views. Preserve the
 # established physical-position group fallback for a nonnumeric logical
 # key (including one used by a custom hotkey on another layout).
 var code=e.keycode if e.keycode else e.physical_keycode
 if code>=KEY_0 and code<=KEY_9:return code-KEY_0
 if code>=KEY_KP_0 and code<=KEY_KP_9:return code-KEY_KP_0
 return -1

func reset():
 positions.clear()

func save(slot:int,point:Vector2,extent:float)->bool:
 if slot<0 or slot>=SLOTS or not point.is_finite() or not is_finite(extent) or extent<=0.:return false
 positions[slot]=point.clamp(Vector2.ZERO,Vector2.ONE*extent)
 return true

func recall(slot:int,extent:float):
 if slot<0 or slot>=SLOTS or not positions.has(slot) or not is_finite(extent) or extent<=0.:return null
 return positions[slot].clamp(Vector2.ZERO,Vector2.ONE*extent)

func clear(slot:int)->bool:
 return positions.erase(slot)
