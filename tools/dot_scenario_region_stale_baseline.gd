extends "res://tools/scenario_native_room_tcp_qa.gd"
func import_doc(g,e,doc):
 e.import_text(JSON.stringify(doc))
 if not await until(func():return not e.import_pending and e.is_valid(),"actual canonical imported objective fixture"):return false
 return true
func reject_preview(g,e):
 e.validate_now();var p=await packet(g,e.latest_preview)
 check(not p.get("ok",false) and not e.is_valid(),"Actual bridge rejects stale references")
 return not p.get("ok",false)
func open_control(e):
 await button_click(e.tabs[2]);await process_frame
 await button_click(named(e,"Objectives & triggers…"));await process_frame
 return e.trigger_panel
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1280,800)
 var g=Game.new();root.add_child(g);games.append(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):await cleanup();quit(1);return
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var doc=Draft.blank(5);doc.template.size="colossal";doc.seats[1].bot=false
 doc.triggers={"format":"age-of-nukes-scenario-triggers","version":3,"regions":[{"id":"far","name":"Far region","x":300,"y":300,"width":8,"height":8}],"objectives":[{"id":"keep","audience":"all","title":"Keep public","description":"Persist"}],"triggers":[{"id":"keep_trigger","name":"Keep trigger","when":[{"kind":"civilianRegion","seat":0,"region":"far","unit":"worker","atLeast":1,"holdTicks":1}],"effects":[{"kind":"complete","objective":"keep"}]}]}
 if not await import_doc(g,e,doc):await cleanup();quit(1);return
 var original=e.model.config.triggers.duplicate(true);var old_edge=e.model.n;var hash=e.validated.hash
 await button_click(e.tabs[2])
 e.map_setup_panel.size_picker.select(0);e.map_setup_panel.size_picker.item_selected.emit(0)
 check(e.model.config.template.size=="small" and e.model.config.triggers==original,"Actual native shrink leaves old region")
 await reject_preview(g,e)
 var t=await open_control(e)
 check(is_instance_valid(t),"Native trigger panel open")
 if not is_instance_valid(t):await cleanup();quit(1);return
 check(t.document==original and t.map_edge==old_edge and t.is_locally_valid(),"BASELINE stale old edge reports invalid reduced-map document locally valid")
 await button_click(t.find_child("CloseEditor",true,false));await process_frame
 check(e.model.config.triggers==original and not e.is_valid(),"Close without change retains old region, outer still invalid")
 e.undo();await validate(g,e);check(e.validated.hash==hash,"Undo restores exact original")
 print("Observed map shrink: original actual edge %d, target small actual bridge rejects; panel retained exact old region but uses stale %d edge, reports structural valid. Close unchanged retains data; Undo exact original."%[old_edge,t.map_edge if is_instance_valid(t) else old_edge])
 await cleanup();quit(1 if failures else 0)
