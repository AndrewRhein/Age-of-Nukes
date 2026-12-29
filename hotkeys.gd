extends RefCounted
# Local key families, not gameplay commands or InputMap actions. Keep the
# established behavior of every modifier on the legacy bindings.
const ACTIONS=["hq","idle","hero","production","workforce"]
const NAMES={"hq":"Find headquarters","idle":"Find idle workers","hero":"Find hero","production":"Find production","workforce":"Workforce dashboard"}
const CTRL=1
const SHIFT=2
const ALT=4
const META=8
const DEFAULTS={"hq":[KEY_H,0],"idle":[KEY_I,0],"hero":[KEY_F7,0],"production":[KEY_F8,0],"workforce":[KEY_B,CTRL]}
const FAMILIES=["hq","idle","production"]
# Existing global/placement/watch letters are not available, even modified.
const RESERVED=[KEY_H,KEY_I,KEY_B,KEY_G,KEY_X,KEY_O,KEY_P,KEY_R,KEY_N,KEY_C]

static func defaults()->Dictionary:
 return DEFAULTS.duplicate(true)

static func flags(e:InputEventKey)->int:
 return (CTRL if e.ctrl_pressed else 0)|(SHIFT if e.shift_pressed else 0)|(ALT if e.alt_pressed else 0)|(META if e.meta_pressed else 0)

static func digit(code)->bool:
 return code>=KEY_0 and code<=KEY_9 or code>=KEY_KP_0 and code<=KEY_KP_9

static func valid(action,value)->bool:
 if not action in ACTIONS or not value is Array or value.size()!=2:return false
 if not value[0] is int or not value[1] is int:return false
 if value==DEFAULTS[action]:return true
 var code=value[0]
 var mod=value[1]
 if code in RESERVED:return false
 # Fixed modal shortcuts cannot become management bindings.
 if mod==CTRL and code in [KEY_F,KEY_T]:return false
 # F1–F11 are already used. New letter bindings must be modified so they
 # cannot steal a dynamic command-grid letter. Families retain Shift/Ctrl.
 if code>=KEY_F12 and code<=KEY_F24:return mod in ([0,ALT] if action in FAMILIES else [0,ALT,CTRL])
 if code>=KEY_A and code<=KEY_Z:return mod==ALT or (not action in FAMILIES and mod==CTRL)
 return false

static func conflict(bindings,action,value)->String:
 if not valid(action,value):return "Reserved or unsupported key. Try F12–F24 or a safe modified letter."
 for other in ACTIONS:
  if other!=action and bindings.get(other,DEFAULTS[other])[0]==value[0]:
   return "Already used by "+NAMES[other]+"."
 # Legacy keys are permanently reserved to their action, even if rebound.
 for other in ACTIONS:
  if other!=action and DEFAULTS[other][0]==value[0]:
   return "Reserved for "+NAMES[other]+"."
 return ""

static func normalized(value)->Dictionary:
 var out=defaults()
 if not value is Dictionary:return out
 for action in ACTIONS:
  var chord=value.get(action,DEFAULTS[action])
  if conflict(out,action,chord)=="":out[action]=chord.duplicate()
 return out

static func read(cfg:ConfigFile)->Dictionary:
 return normalized(cfg.get_value("options","hotkeys",{}))

static func write(cfg:ConfigFile,value):
 cfg.set_value("options","hotkeys",normalized(value))

static func bindings(game)->Dictionary:
 # RefCounted UI fixtures and other callers retain the native controls.
 return game.hotkey_bindings() if game.has_method("hotkey_bindings") else DEFAULTS

static func chord_text(value,extra=0)->String:
 var mod=int(value[1])|extra
 var text=""
 if mod&CTRL:text+="Ctrl+"
 if mod&SHIFT:text+="Shift+"
 if mod&ALT:text+="Alt+"
 if mod&META:text+="Meta+"
 return text+OS.get_keycode_string(value[0])

static func label(game,action,extra=0)->String:
 return chord_text(bindings(game).get(action,DEFAULTS[action]),extra)

static func is_default(game,action)->bool:
 return bindings(game).get(action,DEFAULTS[action])==DEFAULTS[action]

static func matches(game,action,e:InputEventKey)->bool:
 var value=bindings(game).get(action,DEFAULTS[action])
 if e.keycode!=value[0]:return false
 if value==DEFAULTS[action]:
  match action:
   "production":return not e.alt_pressed
   "workforce":return e.ctrl_pressed and not e.alt_pressed and not e.shift_pressed
   _:return true
 # The number row and keypad remain reserved even on layouts whose
 # logical letter is reached through a physical digit position.
 if digit(e.physical_keycode):return false
 var mod=flags(e)
 if action in FAMILIES:
  return (mod&~(CTRL|SHIFT))==value[1]
 return mod==value[1]

static func capture(bindings,action,e:InputEventKey)->Dictionary:
 if digit(e.physical_keycode):return {"error":"The number row and keypad are reserved for control groups."}
 var chord=[int(e.keycode),flags(e)]
 var issue=conflict(bindings,action,chord)
 if issue!="":return {"error":issue}
 return {"value":chord}
