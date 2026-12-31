extends "res://tools/scenario_select_move_native_test.gd"
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","actual local TCP"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var initial=await import_neutral(g,e,2)
 e.map_canvas.zoom_by(6.,e.map_canvas.size*.5);await process_frame
 var token=await select_authored(e,Vector2i(34,36),"site")
 var p=await move_target(g,e,Vector2i(72,80))
 var before=JSON.parse_string(initial.canonical);var after=JSON.parse_string(p.canonical)
 print("DIAG current native notice ",e.move_notice," result ",p.action," baseHash=",p.baseHash==initial.hash," count=",p.operationCount," n=",p.n," current=",e.model.n)
 for key in before:
  if key!="sites":print("DIAG field ",key," equality ",before[key]==after[key]," types ",typeof(before[key]),"/",typeof(after[key]))
 var expected=Move.index_rows(before.sites);var got=Move.index_rows(after.sites)
 var source=Move.row_key(token.row);var old=expected[source]
 print("DIAG source equal ",old==token.row," key ",source," before ",old," token ",token.row)
 expected.erase(source);var row=Move.moved_row(token,Vector2i(72,80));var target=Move.row_key(row)
 expected[target]=row
 print("DIAG target expected ",row," got ",got[target]," cell types ",typeof(row[2]),"/",typeof(got[target][2])," row equal ",row==got[target]," dictionary equal ",expected==got," semantic ",Move.matches(before,after,token,Vector2i(72,80)))
 var preserved=row.duplicate(true);preserved[2]=float(preserved[2]);preserved[3]=float(preserved[3]);expected[target]=preserved
 print("DIAG type-preserved row equal ",preserved==got[target]," dictionary equal ",expected==got)
 # Cancel and test actual inertness in current exact failing candidate.
 await button_click(move_controls(e).cancel)
 var old_doc=e.model.serialized().duplicate(true);var old_history=e.model.past.duplicate(true)
 await move_hit(e,Vector2i(68,70))
 print("DIAG cancellation click same doc/history ",e.model.serialized()==old_doc,"/",e.model.past==old_history)
 g.queue_free();await process_frame;quit(0 if failures==0 else 1)
