extends SceneTree
# Actual local options controls, ConfigFile persistence and failure/retry
# under a unique isolated fixture path (never the user's setup.cfg).
const Ground=preload("res://terrain.gd")
class Field extends "res://main.gd":
 var fixture_path=""
 var save_calls=0
 var blocked=false
 func _ready():pass
 func _process(_dt):pass
 func save_profile():
  save_calls+=1
  var cfg=ConfigFile.new()
  var loaded=cfg.load(fixture_path)
  if loaded!=OK:return loaded
  Ground.write_edges(cfg,terrain_edges)
  # Real ConfigFile write error, not a simulated success/failure result:
  # an uncreated parent directory is intentionally unwritable.
  return cfg.save(fixture_path.path_join("missing/settings.cfg") if blocked else fixture_path)
var failures=0
func check(value,message):
 if not value:failures+=1;printerr("SURFACE EDGE SETTINGS: "+message)
func _init():run.call_deferred()
func select(node,index):
 node.select(index);node.item_selected.emit(index)
 await process_frame
func run():
 var path="user://surface-edges-qa-"+Crypto.new().generate_random_bytes(8).hex_encode()+".cfg"
 var cfg=ConfigFile.new();cfg.set_value("options","terrain_surface","snow");cfg.set_value("options","field_atmosphere","daylight");cfg.set_value("setup","name","Unrelated profile sentinel")
 check(Ground.read_edges(cfg)=="smooth","Legacy profiles default Smooth only for authored surface shader")
 cfg.set_value("options","terrain_edges",123);check(Ground.read_edges(cfg)=="smooth","Invalid profile edge value normalized")
 cfg.erase_section_key("options","terrain_edges")
 check(cfg.save(path)==OK,"Actual isolated legacy ConfigFile")
 var g=Field.new();g.fixture_path=path
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 check(g.terrain_edges=="smooth","Native local preference default")
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dims;g.size=Vector2(dims);g.options_ui();await process_frame
  var b=g.terrain_edge_option
  check(is_instance_valid(b) and b.item_count==2 and b.get_item_text(0)=="Smooth" and b.get_item_text(1)=="Crisp","Actual Options Smooth/Crisp control")
  check(Rect2(Vector2.ZERO,Vector2(dims)).encloses(b.get_global_rect()) and g.ui.get_children().all(func(c):return c.position.y>=g.size.y*.5-256 and c.position.y+c.size.y<=g.size.y*.5+256),"All options fit "+str(dims))
 var before=g.profile.duplicate(true);var local=g.terrain_surface
 await select(g.terrain_edge_option,1)
 var disk=ConfigFile.new();check(disk.load(path)==OK and Ground.read_edges(disk)=="crisp" and g.terrain_edges=="crisp","Actual persisted Crisp")
 check(disk.get_value("setup","name")=="Unrelated profile sentinel" and disk.get_value("options","terrain_surface")=="snow","Local option leaves other profile keys unchanged")
 await select(g.terrain_edge_option,0)
 disk=ConfigFile.new();check(disk.load(path)==OK and Ground.read_edges(disk)=="smooth","Actual persisted Smooth")
 var prior=FileAccess.get_file_as_bytes(path)
 g.blocked=true;await select(g.terrain_edge_option,1)
 check(g.terrain_edges=="smooth" and g.terrain_edge_option.selected==0 and "Previous choice kept" in g.terrain_edge_status.text,"Failed actual ConfigFile save rolls back Options and reports status")
 check(FileAccess.get_file_as_bytes(path)==prior,"Failed local write preserves old actual profile")
 g.blocked=false;await select(g.terrain_edge_option,1)
 disk=ConfigFile.new();check(disk.load(path)==OK and Ground.read_edges(disk)=="crisp" and g.terrain_edges=="crisp" and g.terrain_edge_status.text.is_empty(),"Actual retry and fresh load succeed")
 check(g.save_calls==4 and g.profile==before and g.terrain_surface==local,"Only explicit local display selection persisted; no match settings changed")
 DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
 g.queue_free();await process_frame
 if not failures:print("Pass: real local Smooth/Crisp Options, legacy/invalid defaults, exact ConfigFile round-trip, failed write rollback/retry and three view sizes.")
 quit(int(failures>0))
