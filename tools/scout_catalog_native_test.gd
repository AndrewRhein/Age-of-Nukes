extends SceneTree
const Guide=preload("res://guide.gd")
func _init():run.call_deferred()
func run():
 var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 assert(db.types.has("scout") and db.types.scout.retired and db.catalog.has("scout"))
 var guide=Guide.new();root.add_child(guide);guide.open(db,0)
 for civ in db.nations.size():
  guide.show_nation(civ);await process_frame
  assert(not "scout" in guide.visible_keys and not "scout" in guide.products("camp"))
  guide.search.text="Scout";guide.search.text_changed.emit("Scout");await process_frame
  assert(not "scout" in guide.visible_keys and "dog" in guide.visible_keys)
  guide.search.text="";guide.search.text_changed.emit("")
 print("Pass: actual native tech-tree hides retired Scout every nation; Scout dog still visible under search, historic data/model metadata retained")
 guide.queue_free();await process_frame;quit(0)
