extends "res://tools/scenario_native_v2_tcp_qa.gd"
# Real local TCP authority and source-only native civilian editor UI path.
# Run with the pinned runtime/local bridge and the same generated fixture:
# AON_SCENARIO_RELOCATION_FIXTURE=/tmp/aon-relocation.json godot --headless --audio-driver Dummy --script tools/scenario_relocation_context_tcp_qa.gd
const Move=preload("res://scenario_object_move.gd")
func run():
 var path=OS.get_environment("AON_SCENARIO_RELOCATION_FIXTURE")
 if path.is_empty() or not FileAccess.file_exists(path):printerr("Actual civilian relocation fixture missing");quit(1);return
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1600,900)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","actual native relocation TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 var f=JSON.parse_string(FileAccess.get_file_as_string(path)).small
 e.import_text(f.canonical,f.hash)
 if not e.import_pending:check(false,"Actual native import not sent");g.queue_free();quit(1);return
 var imported=await packet(g,e.import_pending)
 if not imported.get("ok",false) or not await until(func():return e.is_valid() and e.validated.hash==f.hash,"actual legal V7 canonical accepted"):g.queue_free();quit(1);return
 e.select_workspace("objects",false);await process_frame
 if not await until(func():return e.catalog_current(),"actual civilian roster palette"):g.queue_free();quit(1);return
 var tile=Move.anchor(e.validated.scenario.units[-1]);e.begin_relocation_select();e.map_canvas.center_on_tile(tile);await process_frame
 await click(e.map_canvas.global_position+e.map_canvas.point_at(tile))
 check(e.move_selection.get("anchor")==tile and e.relocation_source_current(),"Actual native worker click selected exact accepted row")
 check(e.relocation_context().can_face and e.relocation_context().can_move and not e.object_panel.rotation_picker.disabled,"Actual native face/Move available")
 var token=e.move_selection.duplicate(true);var before=e.validated.scenario.duplicate(true);var original_hash=e.validated.hash
 e.begin_relocation_facing(2)
 var face_id=e.move_request
 if not face_id:check(false,"Actual native face request missing");g.queue_free();quit(1);return
 var face=await packet(g,face_id)
 if not face.get("ok",false) or not await until(func():return e.is_valid() and e.validated.hash==face.hash,"actual native face accepted"):g.queue_free();quit(1);return
 check(Move.matches(before,e.validated.scenario,token,tile,2) and Move.heading(e.move_selection)==2,"Exact civilian facing operation changed unrelated rows")
 var face_hash=e.validated.hash;e.undo();var p=await validate(g,e);check(p.hash==original_hash,"Native face Undo exact hash")
 e.redo();p=await validate(g,e);check(p.hash==face_hash,"Native face Redo exact hash")
 e.select_workspace("objects",false);e.begin_relocation_select();e.map_canvas.center_on_tile(tile);await process_frame
 await click(e.map_canvas.global_position+e.map_canvas.point_at(tile))
 token=e.move_selection.duplicate(true);before=e.validated.scenario.duplicate(true)
 var dest=Vector2i(-1,-1)
 for y in range(80,105):
  for x in range(80,105):
   var j=x+y*e.model.n;var q=Vector2i(x,y)
   if e.model.resource_mask[j] and e.map_canvas.raw[j]>=128 and not e.model.units.has(q) and not e.model.sites.has(q):
    dest=q;break
  if dest.x>=0:break
 if dest.x<0:check(false,"Actual ordinary legal destination missing");g.queue_free();quit(1);return
 e.begin_relocation_move();e.map_canvas.center_on_tile(dest);await process_frame
 await click(e.map_canvas.global_position+e.map_canvas.point_at(dest))
 var move_id=e.move_request
 if not move_id:check(false,"Actual native move request missing");g.queue_free();quit(1);return
 var moved=await packet(g,move_id)
 if not moved.get("ok",false) or not await until(func():return e.is_valid() and e.validated.hash==moved.hash,"actual native move accepted"):printerr("Move reject ",moved.get("error",""));g.queue_free();quit(1);return
 check(Move.matches(before,e.validated.scenario,token,dest) and e.move_selection.get("anchor")==dest,"Exact civilian move changed unrelated rows")
 var moved_hash=e.validated.hash;e.undo();p=await validate(g,e);check(p.hash==face_hash,"Native move Undo exact hash")
 e.redo();p=await validate(g,e);check(p.hash==moved_hash,"Native move Redo exact hash")
 var out=OS.get_environment("AON_QA_EXPORT")
 if out.is_empty():out=ProjectSettings.globalize_path("user://scenario-native-tcp-home/relocation-"+moved_hash.left(16)+".json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==moved_hash,"Native exact exported move document")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("PASS actual native civilian selection/face/move local TCP authority, exact undo/redo and export ",moved_hash)
 quit(int(failures>0))
