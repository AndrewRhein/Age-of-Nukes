extends "res://tools/scenario_native_tcp_qa.gd"
const Keys=preload("res://hotkeys.gd")
class PrefArt:
 var textures={}
 func save_models(_cfg):pass
 func load_models(_cfg):pass
class LocalGame extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet)
func create_game():
 var g=LocalGame.new()
 for n in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(n)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600);g.vis=PrefArt.new()
 return g
func named(g,caption):
 for n in g.ui.get_children():
  if n is Button and n.text==caption and not n.is_queued_for_deletion():return n
 return null
func capture_key(code,alt=false):
 var e=InputEventKey.new();e.keycode=code;e.physical_keycode=code;e.alt_pressed=alt;e.pressed=true;root.push_input(e,true);await process_frame
 e=InputEventKey.new();e.keycode=code;e.physical_keycode=code;e.alt_pressed=alt;e.pressed=false;root.push_input(e,true);await process_frame
func rebind(g,caption,code,alt=false):
 g.options_ui();await process_frame;await button_click(named(g,"Edit hotkeys…"))
 await button_click(named(g,caption));await capture_key(code,alt)
 check(g.hotkey_capture=="" and g.hotkey_draft.idle==[code,Keys.ALT if alt else 0],"actual idle draft capture")
 await button_click(named(g,"Save hotkeys"))
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var path=ProjectSettings.globalize_path("user://setup.cfg")
 var data_root=OS.get_environment("XDG_DATA_HOME")
 if not data_root.begins_with("/tmp/aon-hotkey-qa-") or not path.begins_with(data_root+"/") or FileAccess.file_exists(path):
  check(false,"isolated hosted preference fixture required");quit(1);return
 var g=create_game()
 await rebind(g,"I",KEY_V,true)
 check(g.page=="options" and g.key_bindings.idle==[KEY_V,Keys.ALT] and FileAccess.file_exists(path),"normal native Save wrote profile")
 var cfg=ConfigFile.new();check(cfg.load(path)==OK and Keys.read(cfg).idle==[KEY_V,Keys.ALT],"actual file stores remapped idle")
 g.queue_free();await process_frame;await process_frame
 var fresh=create_game();fresh.load_profile()
 check(fresh.key_bindings.idle==[KEY_V,Keys.ALT],"fresh actual load restored custom key")
 # Keep the prior valid file intact, but make actual writes unavailable.
 var parent=path.get_base_dir()
 check(OS.execute("chmod",["a-w",path,parent])==0,"hosted isolated permissions changed")
 await rebind(fresh,"Alt+V",KEY_F14)
 check(fresh.page=="options" and fresh.hotkey_draft.is_empty() and fresh.key_bindings.idle==[KEY_F14,0],"native Save silently exits editor and applies unsaved live preference")
 var disk=ConfigFile.new();check(disk.load(path)==OK and Keys.read(disk).idle==[KEY_V,Keys.ALT],"prior actual saved preference retained while write blocked")
 check(fresh.status=="" and not fresh.ui.get_children().any(func(n):return n is Label and ("save failed" in n.text.to_lower() or "could not save" in n.text.to_lower())),"no visible persistence failure")
 OS.execute("chmod",["u+w",parent,path])
 fresh.queue_free();await process_frame;await process_frame
 var reopened=create_game();reopened.load_profile()
 check(reopened.key_bindings.idle==[KEY_V,Keys.ALT],"actual new instance silently loses F14 and restores old binding")
 check(reopened.sent.is_empty(),"local settings sent no command")
 print("HOTKEY PERSISTENCE normal disk Alt+V reload; blocked actual Save exited editor live F14, no warning, disk and fresh load still Alt+V")
 reopened.queue_free();await process_frame
 quit(int(failures>0))
