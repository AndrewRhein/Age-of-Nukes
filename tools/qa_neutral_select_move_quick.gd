extends "res://tools/scenario_select_move_native_test.gd"
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","neutral actual local TCP"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 for v in [2,3,4,5]:
  await actual_move_case(g,e,v,false,v==5)
  if failures:g.queue_free();await process_frame;quit(1);return
 print("Pass: exact native overhead V2–V5 move, typed response, cancellation, invalid/altered candidate, UndoRedo and file roundtrip")
 g.queue_free();await process_frame;quit(0 if failures==0 else 1)
