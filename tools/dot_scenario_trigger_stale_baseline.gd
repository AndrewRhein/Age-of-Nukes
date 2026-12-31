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
 var doc=Draft.blank(2);doc.seats.append(Draft.default_seat(2,2));doc.seats[1].bot=false
 doc.triggers={"format":"age-of-nukes-scenario-triggers","version":2,"objectives":[{"id":"keep","audience":"all","title":"Keep public","description":"Persist"},{"id":"seat_three","audience":2,"title":"Seat three","description":"Third seat"}],"triggers":[{"id":"keep_trigger","name":"Keep trigger","when":[{"kind":"start"}],"effects":[{"kind":"complete","objective":"keep"}]},{"id":"seat_three_trigger","name":"Third seat trigger","when":[{"kind":"stock","seat":2,"resource":"food","atLeast":100}],"effects":[{"kind":"complete","objective":"seat_three"}]}]}
 if not await import_doc(g,e,doc):await cleanup();quit(1);return
 var original=e.model.config.triggers.duplicate(true);var hash=e.validated.hash
 await button_click(e.tabs[1])
 e.player_panel.count_picker.select(0);e.player_panel.count_picker.item_selected.emit(0)
 check(e.model.config.seats.size()==2 and e.model.config.triggers==original,"Actual native reduction leaves original objective IDs and refs")
 await reject_preview(g,e)
 e.undo();await validate(g,e);check(e.validated.hash==hash and e.model.config.triggers==original,"Undo restores exact original")
 e.redo();await reject_preview(g,e)
 var t=await open_control(e)
 check(is_instance_valid(t),"Native triggers panel open from invalid scenario")
 if not is_instance_valid(t):await cleanup();quit(1);return
 check(t.document.objectives.is_empty() and t.document.triggers.is_empty() and "Started an empty draft" in t.backend_notice,"BASELINE confirms existing invalid seat refs dropped from visible panel")
 t.tabs.current_tab=1;t.tabs.tab_changed.emit(1)
 await button_click(t.add_button);await button_click(t.find_child("CloseEditor",true,false))
 await process_frame;await validate(g,e)
 check(e.model.config.triggers.objectives.is_empty() and e.model.config.triggers.triggers.size()==1 and e.model.config.triggers.triggers[0].id!="keep_trigger","BASELINE confirms silent original overwrite after add & close")
 e.undo();check(e.model.config.triggers==original,"Outer Undo can restore original after loss only")
 e.redo();check(e.model.config.triggers.objectives.is_empty(),"Outer Redo repeats loss")
 print("Observed: valid original 2 objectives/2 triggers, seat reduction bridge rejects, panel shows 0/0, adding default trigger closes and validates 0/1; undo restores original; redo repeats.")
 await cleanup()
 quit(1 if failures else 0)
