extends "res://tools/scenario_select_move_native_test.gd"
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","neutral actual local TCP"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 await actual_move_case(g,e,2,false,false)
 if failures:g.queue_free();await process_frame;quit(1);return
 await import_neutral(g,e,2)
 e.map_canvas.zoom_by(5.,e.map_canvas.size*.5);await process_frame
 await select_authored(e,Vector2i(34,36),"site")
 await button_click(move_controls(e).move)
 var before=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true)
 await button_click(move_controls(e).cancel)
 await move_hit(e,Vector2i(68,70))
 expect_unchanged(e,before,history,"Cancelled V2 move accidentally entered legacy placement")
 if not failures:print("Pass: canceled V2 move is inert until explicit Place")
 g.queue_free();await process_frame;quit(0 if failures==0 else 1)
