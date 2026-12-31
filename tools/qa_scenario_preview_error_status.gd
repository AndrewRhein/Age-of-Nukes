extends "res://tools/scenario_native_v2_tcp_qa.gd"
func locked_actions(e):
 return [e.save_button,e.export_button,e.play_button,e.watch_button,e.host_button].all(func(b):return b.disabled)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):check(false,"No actual editor");g.queue_free();quit(1);return
 await validate(g,e);await button_click(e.version_button);e.version_menu.id_pressed.emit(3);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 await validate(g,e)
 await button_click(e.tabs[2]);await process_frame
 await choose(e.map_setup_panel.kind,1);await choose(e.map_setup_panel.opening,1)
 var p=await validate(g,e)
 check(e.model.v2() and e.model.config.template.kind=="blank","Actual blank V2 draft missing")
 await button_click(e.tabs[1]);await process_frame
 await choose(e.player_panel.human_picker,1);await validate(g,e)
 for i in 2:
  await choose(e.player_panel.seat_picker,i);await button_click(e.player_panel.place_start)
  await tile(e,Vector2i(40,40) if i==0 else Vector2i(140,140));p=await validate(g,e)
 await button_click(e.tabs[0]);await process_frame
 e.set_brush("water");e.brush_size=7;await drag(e.map_canvas,Vector2i(75,73),Vector2i(79,73));p=await validate(g,e)
 var start_hash=p.hash;var start_doc=e.model.serialized().duplicate(true)
 var base=Vector2i(int(p.bases[0][0]),int(p.bases[0][1]))
 var mask=Marshalls.base64_to_raw(p.editMask)
 check(mask[base.x+base.y*e.model.n]==0,"Fixture start not protected by exact mask")
 check(not locked_actions(e) and not e.host_button.disabled,"Valid two-human scenario not playable/exportable/hostable")
 for viewport in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=viewport;g.size=Vector2(viewport);e.arrange();await process_frame;await process_frame
  await button_click(named_button(e.sidebar_items,"Civilian assets"));await process_frame
  await choose(option_tooltip(e.sidebar_items,"Placement layer"),1)
  await choose(option_tooltip(e.sidebar_items,"Civilian type"),Draft.CIVILIAN_UNITS.find("worker"))
  await choose(option_tooltip(e.sidebar_items,"Owner"),0)
  var wet=Vector2i(75,73);await tile(e,wet)
  check(e.model.units.get(wet)==[0,"worker"] and not e.is_valid() and locked_actions(e),"Unvalidated invalid placement still playable")
  e.preview_due=-1.;e.request_preview();var id=e.latest_preview;g.hold_ids[id]=true
  check(await until(func():return g.held.has(id),"actual held invalid preview"),"No actual authority response")
  check(e.validation_badge.text=="Checking…" and locked_actions(e) and "Checking generated terrain" in e.status_box.text,"Pending native validation state incorrect")
  var response=g.held[id];check(not response.get("ok",true) and "cannot occupy" in str(response.error).to_lower(),"Expected exact authority wet worker error")
  var error=str(response.error);g.release(id);await process_frame
  check(e.validation_badge.text=="Not validated" and locked_actions(e) and e.status_box.text==error and e.status_box.tooltip_text==error and e.validation_badge.tooltip_text==error,"Actual rejection did not show exact error initially")
  var invalid_doc=e.model.serialized().duplicate(true);var rev=e.model.revision;var history=e.model.past.duplicate(true)
  await button_click(named_button(e.sidebar_items,"Terrain / nodes"));await process_frame
  e.set_brush("water");e.brush_size=1
  var sent=g.sent.size()
  await drag(e.map_canvas,base,base)
  check(e.model.serialized()==invalid_doc and e.model.revision==rev and e.model.past==history and g.sent.size()==sent and locked_actions(e),"Protected no-op affected authored invalid revision or emitted validation")
  check("protected tile" in e.status_box.text and "nothing changed" in e.status_box.text and error not in e.status_box.text and error not in e.status_box.tooltip_text and error not in e.validation_badge.tooltip_text,"Baseline lost-error state not reproduced")
  print("Actual native ",viewport," authoritative invalid error '",error,"'; same unchanged revision after no-op: status '",e.status_box.text,"' validation badge '",e.validation_badge.tooltip_text,"'; Save/Export/Play/Watch/Host disabled")
  check(Rect2(Vector2.ZERO,g.size).encloses(e.status_box.get_global_rect()) and Rect2(Vector2.ZERO,g.size).encloses(e.validation_badge.get_global_rect()),"Actual status outside viewport")
  # Explicit Validate retrieves same authority error, but user should not
  # need a redundant server round trip merely to recover the current reason.
  e.preview_due=-1.;e.validate_now();var repeat=await packet(g,e.latest_preview)
  check(not repeat.get("ok",true) and str(repeat.error)==error and e.status_box.text==error,"Explicit revalidate didn't restore exact same authoritative error")
  e.undo();p=await validate(g,e)
  check(p.hash==start_hash and e.model.serialized()==start_doc and e.is_valid() and not locked_actions(e) and not e.host_button.disabled,"Actual undo/repair didn't restore exact valid draft")
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_") or q.op in ["changes","reuse-fog","speed","reset"]),"Unexpected gameplay/network command")
 g.queue_free();await process_frame
 if not failures:print("Pass: actual three-width current invalid scenario reason is lost on protected no-op without revision/validation change, exact authority repeat and Undo recovery")
 quit(int(failures>0))
