extends "res://tools/scenario_native_room_tcp_qa.gd"
func fixture():
 var doc=Draft.blank(5);doc.template.size="colossal";doc.seats[1].bot=false
 doc.triggers={"format":"age-of-nukes-scenario-triggers","version":3,"regions":[{"id":"far","name":"Far region","x":300,"y":300,"width":8,"height":8}],"objectives":[{"id":"keep","audience":"all","title":"Keep public","description":"Persist"}],"triggers":[{"id":"keep_trigger","name":"Keep trigger","when":[{"kind":"civilianRegion","seat":0,"region":"far","unit":"worker","atLeast":1,"holdTicks":1}],"effects":[{"kind":"complete","objective":"keep"}]}]}
 return doc
func import_exact(g,e,doc):
 e.import_text(JSON.stringify(doc));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid(),"Actual exact parent import: "+str(p.get("error","")))
 return p
func snapshot(e):
 return [e.model.serialized().duplicate(true),e.model.past.duplicate(true),e.model.future.duplicate(true),e.model.revision,e.model.n,e.validated.duplicate(true),e.saved_hash,e.saved_canonical,e.latest_preview,e.preview_geometry.duplicate(true),e.preview_raster_key.duplicate(true),e.map_canvas.raw.duplicate()]
func reject_current(g,e):
 e.validate_now();var p=await packet(g,e.latest_preview)
 check(not p.get("ok",false) and not e.is_valid(),"Actual current trigger/placement validation rejects")
 return p
func shrink(g,e):
 await button_click(e.tabs[2]);e.map_setup_panel.size_picker.select(0);e.map_setup_panel.size_picker.item_selected.emit(0);await reject_current(g,e)
func open_control(g,e,hold=false):
 await button_click(e.tabs[2]);await process_frame
 var button=named(e,"Objectives & triggers…");e.sidebar.ensure_control_visible(button);await process_frame
 var id=g.scenario_serial+1
 if hold:g.hold_ids[id]=true
 await button_click(button);await process_frame
 check(is_instance_valid(e.trigger_panel),"Actual trigger control opens")
 return id
func close_invalid(e):
 var t=e.trigger_panel
 await button_click(t.find_child("CloseEditor",true,false))
 check(e.confirmation.visible,"Invalid/pending panel Close asks before discarding")
 e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 check(not is_instance_valid(e.trigger_panel),"Invalid/pending panel closes after explicit discard")
func verify_readonly(t,original):
 return t.get_document()==original and t.map_edge==0 and not t.is_locally_valid() and not t.validator_available and t.json_mode and not t.json_edit.editable and t.add_button.disabled and t.json_send.disabled
func verify_ready(t,original,n):
 return t.get_document()==original and t.map_edge==n and t.validator_available and not t.is_locally_valid() and t.blocked_source.is_empty()
func open_verified(g,e,original,n):
 var before=snapshot(e);var id=await open_control(g,e)
 if not await until(func():return e.trigger_panel.validator_available,"authoritative panel-local map dimensions"):return false
 check(verify_ready(e.trigger_panel,original,n) and snapshot(e)==before,"Verified panel current edge/original rows; parent exact unchanged")
 var q=g.sent.filter(func(p):return p.get("requestId")==id)
 check(q.size()==1 and q[0].op=="scenario_preview" and q[0].scenario.triggers==null,"One detached preview omits only triggers")
 return true
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1280,800)
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://region-repair-"+Crypto.new().generate_random_bytes(8).hex_encode()+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"actual local relay"):await cleanup();quit(1);return
 relay_port=int(FileAccess.get_file_as_string(port_path))
 var g=Game.new();root.add_child(g);games.append(g);g.initialize(relay_port,"Region repair host")
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):await cleanup();quit(1);return
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var p=await import_exact(g,e,fixture())
 if not p.get("ok",false):await cleanup();quit(1);return
 var original=e.model.config.triggers.duplicate(true);var original_hash=e.validated.hash
 # A previously valid map uses existing path, with no detached request.
 var sent=g.sent.size();await open_control(g,e)
 check(e.trigger_panel.map_edge==448 and e.trigger_panel.is_locally_valid() and e.trigger_panel.get_document()==original and g.sent.size()==sent,"Ordinary valid panel uses existing actual preview without extra packet")
 await button_click(e.trigger_panel.find_child("CloseEditor",true,false));await process_frame
 await shrink(g,e)
 var prior=snapshot(e);var id=await open_control(g,e,true)
 if not await until(func():return g.held.has(id),"held genuine panel geometry response"):await cleanup();quit(1);return
 check(verify_readonly(e.trigger_panel,original) and "Checking current map dimensions" in e.trigger_panel.backend_notice and snapshot(e)==prior,"Pending panel retains exact original read-only and parent unchanged")
 # Programmatic old callback protection: change current draft then release
 # actual old response (normal panel overlay already prevents user edits).
 e.undo();await validate(g,e)
 check(e.validated.hash==original_hash,"Undo restores original exact canonical")
 var newer=snapshot(e);g.release(id);await process_frame
 check(verify_readonly(e.trigger_panel,original) and "changed" in e.trigger_panel.backend_notice and snapshot(e)==newer,"Actual held stale reply rejected after Undo")
 await close_invalid(e);check(snapshot(e)==newer,"Closing stale panel retains new exact parent")
 e.redo();await reject_current(g,e);prior=snapshot(e)
 id=await open_control(g,e,true)
 if not await until(func():return g.held.has(id),"held genuine geometry timeout response"):await cleanup();quit(1);return
 e.pending[id].at=Time.get_ticks_msec()-21000
 if not await until(func():return not e.pending.has(id),"native geometry request timeout"):await cleanup();quit(1);return
 check(verify_readonly(e.trigger_panel,original) and "timed out" in e.trigger_panel.backend_notice and snapshot(e)==prior,"Timeout stays original read-only, exact parent preserved")
 g.release(id);await process_frame
 check(verify_readonly(e.trigger_panel,original),"Late geometry after timeout cannot unlock panel")
 await close_invalid(e)
 # Close/reopen exceptionally while old genuine response is still pending;
 # new panel receives its own exact current response only.
 id=await open_control(g,e,true)
 if not await until(func():return g.held.has(id),"held genuine closed-panel response"):await cleanup();quit(1);return
 await close_invalid(e)
 if not await open_verified(g,e,original,184):await cleanup();quit(1);return
 var t=e.trigger_panel;var ready=snapshot(e);g.release(id);await process_frame
 check(e.trigger_panel==t and verify_ready(t,original,184) and snapshot(e)==ready,"Old closed-panel response cannot mutate current verified panel/parent")
 t.tabs.current_tab=2;t.tabs.tab_changed.emit(2);await process_frame
 var rx=t.region_fields.x;var ry=t.region_fields.y
 check(int(rx.value)==300 and int(ry.value)==300 and not rx.editable and not ry.editable and t.region_picker.edge==184 and t.region_picker.texture!=null,"Invalid original exact coordinates shown without silent clamp; actual map available")
 var old_picker=t.region_picker;var inner=t.undo_stack.size()
 check(not t.area_set.disabled and t.area_go.disabled and not old_picker.pick_enabled,"Invalid old rectangle may explicitly Set Area but cannot Go To")
 await drag(old_picker,Vector2i(12,12),Vector2i(19,19));await process_frame
 check(t.get_document()==original and t.undo_stack.size()==inner,"Unarmed invalid-region map drag does not modify original")
 await button_click(t.area_set);await button_click(t.area_cancel)
 check(t.get_document()==original and t.undo_stack.size()==inner and not old_picker.pick_enabled,"Canceled region repair has no mutation/history")
 await button_click(t.area_set);await drag(old_picker,Vector2i(12,12),Vector2i(-1,12))
 check(t.get_document()==original and t.undo_stack.size()==inner and int(t.region_fields.x.value)==300,"Rejected outside repair preserves exact invalid original")
 await button_click(t.area_set)
 await drag(old_picker,Vector2i(12,12),Vector2i(19,19));await process_frame
 check(t.undo_stack.size()==inner+1,"Explicit map repair creates exactly one inner history edit")
 var expected=original.duplicate(true);expected.regions[0].x=12;expected.regions[0].y=12;expected.regions[0].width=8;expected.regions[0].height=8
 print("Actual map drag rect ",str(t.get_document().regions[0]),"; expected ",str(expected.regions[0]))
 check(t.get_document()==expected,"Actual map drag exact coordinates and IDs")
 check(t.is_locally_valid() and t.region_fields.x.editable and t.region_fields.y.editable,"Actual map drag repairs all four fields and unlocks numeric editing")
 t.undo();check(t.get_document()==original and not t.is_locally_valid() and not t.region_fields.x.editable and int(t.region_fields.x.value)==300 and not t.area_set.disabled and t.area_go.disabled,"Panel Undo restores exact invalid region and original value")
 t.redo();check(t.get_document()==expected and t.is_locally_valid() and t.region_fields.x.editable,"Panel Redo restores exact valid repair")
 t.toggle_json();await process_frame;var json_id=g.scenario_serial+1;await button_click(t.json_send)
 var json_result=await packet(g,json_id)
 check(json_result.get("ok",false) and await until(func():return not t.validated_hash.is_empty(),"authoritative panel JSON validation"),"Actual panel canonical validation needs current edge")
 var sent_json=g.sent.filter(func(q):return q.get("requestId")==json_id)
 check(sent_json.size()==1 and sent_json[0].op=="scenario_triggers_validate" and int(sent_json[0].mapEdge)==184 and e.model.n==448,"JSON validator receives verified current edge, not stale parent")
 var canonical_trigger=JSON.parse_string(json_result.canonical)
 var rev=e.model.revision;var hist=e.model.past.size()
 await button_click(t.find_child("CloseEditor",true,false));await process_frame
 check(e.model.revision==rev+1 and e.model.past.size()==hist+1 and e.model.config.triggers==canonical_trigger,"Close applies exactly one repaired region edit")
 var repaired=await validate(g,e)
 check(repaired.get("ok",false) and e.model.n==184 and e.model.config.triggers==canonical_trigger,"Actual entire scenario validates repaired current map before export")
 e.undo();await reject_current(g,e);check(e.model.config.triggers==original,"Outer Undo restores exact invalid old region")
 e.redo();await validate(g,e);check(e.validated.hash==repaired.hash,"Outer Redo restores exact repaired digest")
 var output=ProjectSettings.globalize_path("user://region-repair-"+repaired.hash.left(16)+".json")
 check(e.write_file(output) and FileAccess.get_sha256(output)==repaired.hash,"Actual canonical repaired export")
 var repaired_model=e.model.serialized().duplicate(true);var repaired_history=e.model.past.duplicate(true)
 await button_click(e.play_button)
 if not await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"actual repaired region playtest"):await cleanup();quit(1);return
 check(g.session.get("scenarioHash")==repaired.hash and await until(func():return not g.state.is_empty(),"actual repaired match"),"Actual repaired region starts exact match")
 g.menu();await process_frame;await button_click(named(g.ui,"Return to editor"))
 if not await until(func():return g.page=="scenario" and g.scenario_editor==e,"actual repaired region return"):await cleanup();quit(1);return
 check(e.model.serialized()==repaired_model and e.model.past==repaired_history and e.validated.hash==repaired.hash,"Actual local return preserves repaired authored region/history/digest")
 await button_click(e.host_button)
 if not await until(func():return e.in_room() and not e.room_pending,"actual host repaired region"):await cleanup();quit(1);return
 e.room_poll=10000.;var room_code=str(e.lobby.room.code)
 var guest=await setup_client("Region repair guest")
 if not is_instance_valid(guest):await cleanup();quit(1);return
 var ge=guest.scenario_editor;ge.import_text(FileAccess.get_file_as_string(output),repaired.hash)
 if not await until(func():return not ge.import_pending and ge.is_valid() and ge.validated.hash==repaired.hash,"actual guest exact repaired region file"):await cleanup();quit(1);return
 await button_click(ge.tabs[3])
 if not await until(func():return not ge.room_pending and room_code in ge.room_codes,"actual repaired room listed"):await cleanup();quit(1);return
 ge.room_poll=10000.;await select_code(ge,room_code);await button_click(ge.room_join_button)
 if not await until(func():return ge.in_room() and not ge.room_pending,"actual repaired guest joins"):await cleanup();quit(1);return
 ge.room_poll=10000.;await button_click(named(ge.room_content,"Ready"))
 if not await until(func():return not ge.room_pending and ge.lobby.room.players[1].ready,"actual repaired guest Ready"):await cleanup();quit(1);return
 await activate(g);e.room_request("poll")
 if not await until(func():return not e.room_pending and e.lobby.room.players.size()==2 and e.lobby.room.players[1].ready,"actual host sees guest Ready"):await cleanup();quit(1);return
 check(e.lobby.room.hash==repaired.hash and ge.validated.hash==repaired.hash and ge.model.config.triggers==JSON.parse_string(repaired.canonical).triggers,"Actual two-client repaired scenario setup/Ready exact canonical region")
 await button_click(named(e.room_content,"Leave"))
 if not await until(func():return not e.in_room() and not e.room_pending,"actual repaired room leave"):await cleanup();quit(1);return
 DirAccess.remove_absolute(output)
 # Real size/count/map changes, including nonconstant edge growth.
 p=await import_exact(g,e,fixture());await shrink(g,e)
 await button_click(e.tabs[1]);e.player_panel.count_picker.select(10);e.player_panel.count_picker.item_selected.emit(10);await reject_current(g,e)
 if not await open_verified(g,e,original,184):await cleanup();quit(1);return
 await close_invalid(e)
 for map_index in [6,7]:
  await button_click(e.tabs[2]);e.map_setup_panel.map_picker.select(map_index);e.map_setup_panel.map_picker.item_selected.emit(map_index);await reject_current(g,e)
  if not await open_verified(g,e,original,208):await cleanup();quit(1);return
  await close_invalid(e)
 # Other invalid authoring must prevent edge proof without stripping data.
 p=await import_exact(g,e,fixture())
 var n=int(p.n);var mask=Marshalls.base64_to_raw(p.editMask);var raw=Marshalls.base64_to_raw(p.preview);var tile=Vector2i(-1,-1)
 for y in range(300,n-1):
  for x in range(300,n-1):
   if mask[x+y*n]:tile=Vector2i(x,y);break
  if tile.x>=0:break
 if tile.x<0:check(false,"Actual editable far tile fixture");await cleanup();quit(1);return
 var authored=e.model.serialized();authored.terrain.append([tile.x,tile.y,1,"water" if raw[tile.x+tile.y*n]>=128 else "land"])
 p=await import_exact(g,e,authored);await shrink(g,e);prior=snapshot(e)
 id=await open_control(g,e)
 if not await until(func():return not e.pending.has(id),"actual detached other-invalid response"):await cleanup();quit(1);return
 check(verify_readonly(e.trigger_panel,original) and "could not be verified" in e.trigger_panel.backend_notice and e.model.terrain.has(tile) and snapshot(e)==prior,"Other-invalid authoring remains exact and dimensions/Apply blocked")
 await close_invalid(e);check(snapshot(e)==prior,"Other-invalid close does not mutate")
 if not failures:print("Pass: actual current edge, pending/stale/timeout/closed reply guards, original invalid coordinates and deliberate map redraw, panel/parent Undo/Redo, actual canonical validation/export/playtest and 2-client Ready, crowded/Team Islands geometry and unrelated-invalid retention.")
 await cleanup();quit(1 if failures else 0)
