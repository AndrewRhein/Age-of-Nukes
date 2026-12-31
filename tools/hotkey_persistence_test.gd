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
 if not (data_root.begins_with("/tmp/aon-hotkey-qa-") or data_root.begins_with("/tmp/check-")) or not path.begins_with(data_root+"/") or FileAccess.file_exists(path):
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
 check(fresh.page=="hotkeys" and fresh.hotkey_draft.idle==[KEY_F14,0] and fresh.key_bindings.idle==[KEY_V,Keys.ALT],"failed actual Save retains exact draft and previous live binding")
 var disk=ConfigFile.new();check(disk.load(path)==OK and Keys.read(disk).idle==[KEY_V,Keys.ALT],"prior actual saved preference retained while write blocked")
 var notice=fresh.hotkey_save_error
 check("Could not save hotkeys" in notice and "Previous shortcuts are active" in notice and "Retry Save or Cancel" in notice,"truthful actionable save error")
 check("Alt+V" in fresh.desk.finding_help() and "F14" not in fresh.desk.finding_help(),"live F1 hint follows retained saved shortcut")
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dims;fresh.size=Vector2(dims);fresh.hotkeys_ui();await process_frame
  check(fresh.hotkey_feedback.text==notice and Rect2(Vector2.ZERO,Vector2(dims)).encloses(fresh.hotkey_feedback.get_global_rect()),"failure notice survives and fits "+str(dims))
  check(fresh.hotkey_feedback.get_theme_font("font").get_string_size(notice,HORIZONTAL_ALIGNMENT_LEFT,-1,fresh.hotkey_feedback.get_theme_font_size("font_size")).x<=fresh.hotkey_feedback.size.x,"failure notice text fits "+str(dims))
  check(named(fresh,"Save hotkeys")!=null and not named(fresh,"Save hotkeys").disabled and named(fresh,"Cancel")!=null,"retry/cancel remain usable")
 check(OS.execute("chmod",["u+w",parent,path])==0,"restore writable actual file")
 await button_click(named(fresh,"Save hotkeys"))
 check(fresh.page=="options" and fresh.hotkey_draft.is_empty() and fresh.hotkey_save_error=="" and fresh.key_bindings.idle==[KEY_F14,0],"actual writable Retry commits draft")
 check("F14" in fresh.desk.finding_help(),"F1 help updates only after successful retry")
 check(disk.load(path)==OK and Keys.read(disk).idle==[KEY_F14,0],"actual file stores successful retry")
 check(fresh.sent.is_empty(),"local settings sent no command")
 fresh.queue_free();await process_frame;await process_frame
 root.size=Vector2i(1024,600)
 var reopened=create_game();reopened.load_profile()
 check(reopened.key_bindings.idle==[KEY_F14,0] and "F14" in reopened.desk.finding_help(),"actual fresh load restores successful retry")
 # A separate failure followed by Cancel must preserve the already
 # committed live and disk preferences, not persist the failed draft.
 check(OS.execute("chmod",["a-w",path,parent])==0,"second controlled read-only config")
 await rebind(reopened,"F14",KEY_V,true)
 check(reopened.page=="hotkeys" and reopened.hotkey_draft.idle==[KEY_V,Keys.ALT] and reopened.key_bindings.idle==[KEY_F14,0],"second save failure preserves saved live")
 await button_click(named(reopened,"Cancel"))
 check(reopened.page=="options" and reopened.hotkey_draft.is_empty() and reopened.hotkey_save_error=="" and reopened.key_bindings.idle==[KEY_F14,0],"Cancel discards only failed editable draft")
 check(OS.execute("chmod",["u+w",parent,path])==0,"restore permissions")
 check(disk.load(path)==OK and Keys.read(disk).idle==[KEY_F14,0],"Cancel preserves exact saved disk value")
 check(reopened.sent.is_empty(),"local settings sent no command")
 print("Pass: actual hotkey profile write/load, read-only failure preserves prior live and draft, three-size notice, writable retry and fresh reload, failed draft Cancel, truthful F1")
 reopened.queue_free();await process_frame
 quit(int(failures>0))
