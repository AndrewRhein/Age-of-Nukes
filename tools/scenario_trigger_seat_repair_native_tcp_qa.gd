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
 await button_click(e.trigger_button);await process_frame
 return e.trigger_panel
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1280,800)
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://scenario-trigger-repair-"+Crypto.new().generate_random_bytes(8).hex_encode()+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"actual local room relay"):await cleanup();quit(1);return
 relay_port=int(FileAccess.get_file_as_string(port_path))
 var g=Game.new();root.add_child(g);games.append(g);g.initialize(relay_port,"Repaired host")
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):await cleanup();quit(1);return
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var doc=Draft.blank(2);doc.seats.append(Draft.default_seat(2,2));doc.seats[1].bot=false
 doc.triggers={"format":"age-of-nukes-scenario-triggers","version":2,"objectives":[{"id":"keep","audience":"all","title":"Keep public","description":"Persist"},{"id":"seat_three","audience":2,"title":"Seat three","description":"Third seat"}],"triggers":[{"id":"keep_trigger","name":"Keep trigger","when":[{"kind":"start"}],"effects":[{"kind":"complete","objective":"keep"}]},{"id":"seat_three_trigger","name":"Third seat trigger","when":[{"kind":"stock","seat":2,"resource":"food","atLeast":100}],"effects":[{"kind":"complete","objective":"seat_three"}]}]}
 if not await import_doc(g,e,doc):await cleanup();quit(1);return
 var original=e.model.config.triggers.duplicate(true);var hash=e.validated.hash
 var verified=e.batch_preview_snapshot();var verified_geometry={"edge":e.model.n,"raw":verified.raw,"packet":verified.packet,"document":verified.document,"palette":g.db.get("colors",[]),"hash":hash}
 await button_click(e.tabs[1])
 e.player_panel.count_picker.select(0);e.player_panel.count_picker.item_selected.emit(0)
 check(e.model.config.seats.size()==2 and e.model.config.triggers==original,"Actual native reduction leaves original objective IDs and refs")
 await reject_preview(g,e)
 e.undo();await validate(g,e);check(e.validated.hash==hash and e.model.config.triggers==original,"Undo restores exact original")
 e.redo();await reject_preview(g,e)
 var t=await open_control(e)
 check(is_instance_valid(t),"Native triggers panel open from invalid scenario")
 if not is_instance_valid(t):await cleanup();quit(1);return
 check(t.get_document()==original and not t.is_locally_valid() and "retained" in t.backend_notice,"Exact original rows retained with missing seat diagnostic")
 check(e.save_button.disabled and e.export_button.disabled and e.play_button.disabled and e.host_button.disabled,"Invalid parent cannot save/export/play/host")
 var tabrect=t.tabs.get_tab_rect(1)
 await click(t.tabs.global_position+tabrect.get_center());await process_frame;await process_frame
 await button_click(t.add_button);await process_frame
 check(t.get_document().triggers.size()==3 and not t.is_locally_valid(),"Adding another row does not clear missing seat errors")
 await button_click(t.find_child("CloseEditor",true,false))
 check(e.confirmation.visible and "still have errors" in e.confirmation.dialog_text,"Invalid Close must ask before discarding scratch")
 e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 check(e.model.config.triggers==original and not e.is_valid(),"Invalid Close retained exact parent rows")
 t=await open_control(e)
 t.list.select(1);t.list.item_selected.emit(1);await process_frame
 var audience=t.find_child("ObjectiveAudience",true,false)
 check(audience is OptionButton and "Missing" in audience.get_item_text(audience.selected) and int(audience.get_item_metadata(audience.selected))==2,"Removed audience remains explicit Missing option")
 audience.select(2);audience.item_selected.emit(2);await process_frame
 check(t.document.objectives[1].audience==1 and not t.is_locally_valid(),"Repair audience independently; other stale seat still diagnosed")
 t.tabs.current_tab=1;t.tabs.tab_changed.emit(1)
 t.list.select(1);t.list.item_selected.emit(1);await process_frame
 t.entry_list.select(1);t.entry_list.item_selected.emit(1);await process_frame
 var condition=t.find_child("ConditionSeat",true,false)
 check(condition is OptionButton and "Missing" in condition.get_item_text(condition.selected) and int(condition.get_item_metadata(condition.selected))==2,"Removed condition seat remains explicit Missing option")
 condition.select(1);condition.item_selected.emit(1);await process_frame
 var expected=original.duplicate(true);expected.objectives[1].audience=1;expected.triggers[1].when[0].seat=1
 check(t.get_document()==expected and t.is_locally_valid(),"Both explicit repairs retain every unrelated row and ID")
 t.undo();check(not t.is_locally_valid() and t.document.triggers[1].when[0].seat==2,"Panel Undo restores explicit invalid reference")
 t.redo();check(t.is_locally_valid() and t.document==expected,"Panel Redo restores exact repair")
 var rev=e.model.revision;var history=e.model.past.size()
 await button_click(t.find_child("CloseEditor",true,false));await process_frame
 check(e.model.revision==rev+1 and e.model.past.size()==history+1 and e.model.config.triggers==expected,"Close applies one atomic outer history edit")
 var repaired=await validate(g,e);check(repaired.get("ok",false) and not e.save_button.disabled and not e.export_button.disabled and not e.play_button.disabled and not e.host_button.disabled,"Actual authority validates exact repair before allowing save/export/play/host")
 e.undo();await reject_preview(g,e);check(e.model.config.triggers==original,"Outer Undo retains original invalid references")
 e.redo();await validate(g,e);check(e.validated.hash==repaired.hash and e.model.config.triggers==expected,"Outer Redo restores exact repaired digest")
 var output=ProjectSettings.globalize_path("user://trigger-repair-"+e.validated.hash.left(16)+".json")
 check(e.write_file(output) and FileAccess.get_sha256(output)==repaired.hash,"Actual export retains exact repaired canonical")
 var repaired_model=e.model.serialized().duplicate(true);var repaired_history=e.model.past.duplicate(true);var repaired_revision=e.model.revision
 await button_click(e.play_button)
 if not await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"actual repaired local playtest"):await cleanup();quit(1);return
 check(g.session.get("scenarioHash","")==repaired.hash and await until(func():return not g.state.is_empty(),"actual repaired match state"),"Repaired file initialized actual matching game")
 g.menu();await process_frame
 await button_click(named(g.ui,"Return to editor"))
 if not await until(func():return g.page=="scenario" and g.scenario_editor==e,"actual repaired return"):await cleanup();quit(1);return
 check(e.model.serialized()==repaired_model and e.model.past==repaired_history and e.model.revision==repaired_revision and e.validated.hash==repaired.hash,"Actual playtest return preserves repaired objective IDs, history and digest")
 await button_click(e.host_button)
 if not await until(func():return e.in_room() and not e.room_pending,"actual repaired scenario host"):await cleanup();quit(1);return
 e.room_poll=10000.;check(e.lobby.room.hash==repaired.hash,"Actual room advertises exact repaired digest")
 var code=str(e.lobby.room.code)
 var guest=await setup_client("Repair guest")
 if not is_instance_valid(guest):await cleanup();quit(1);return
 var ge=guest.scenario_editor
 ge.import_text(FileAccess.get_file_as_string(output),repaired.hash)
 if not await until(func():return not ge.import_pending and ge.is_valid() and ge.validated.hash==repaired.hash,"actual guest imports exact repaired file"):await cleanup();quit(1);return
 await button_click(ge.tabs[3])
 if not await until(func():return not ge.room_pending and code in ge.room_codes,"actual repaired room listed"):await cleanup();quit(1);return
 ge.room_poll=10000.;await select_code(ge,code)
 check(not ge.room_join_button.disabled,"Actual matching repaired file can join")
 await button_click(ge.room_join_button)
 if not await until(func():return ge.in_room() and not ge.room_pending,"actual repaired guest joins"):await cleanup();quit(1);return
 ge.room_poll=10000.;await button_click(named(ge.room_content,"Ready"))
 if not await until(func():return not ge.room_pending and ge.lobby.room.players[1].ready,"actual repaired guest Ready"):await cleanup();quit(1);return
 await activate(g);e.room_request("poll")
 if not await until(func():return not e.room_pending and e.lobby.room.players.size()==2 and e.lobby.room.players[1].ready,"host sees repaired guest Ready"):await cleanup();quit(1);return
 await process_frame;await process_frame
 check(is_instance_valid(named(e.room_content,"Start scenario")) and not named(e.room_content,"Start scenario").disabled,"Actual repaired setup enables Start after both seats Ready")
 check(e.model.serialized()==repaired_model,"Actual host locked room preserves repaired model")
 check(ge.validated.hash==repaired.hash and ge.model.config.triggers==JSON.parse_string(repaired.canonical).triggers,"Actual guest exact canonical repaired trigger identities")
 DirAccess.remove_absolute(output)
 # Defensive fallback for unrenderable source: preserve raw exact existing
 # data, block Apply and form changes; no unsupported document is installed.
 var panel=load("res://scenario_triggers_editor.gd").new();root.add_child(panel)
 var malformed={"format":"unsupported","objectives":[{"id":"retained"}]}
 panel.setup(malformed,2,2,verified_geometry);panel.set_validator_available(true)
 check(panel.get_document()==malformed and not panel.is_locally_valid() and panel.json_mode and not panel.json_edit.editable and panel.json_button.disabled and panel.add_button.disabled and panel.json_send.disabled,"Unsafe structure retained in read-only original JSON, never editable empty replacement")
 var blocked_rev=panel.revision;var signals=[0,0,0];var exact_json=panel.get_json()
 panel.changed.connect(func(_data):signals[0]+=1)
 panel.validate_requested.connect(func(_raw,_seats,_request):signals[1]+=1)
 panel.close_requested.connect(func():signals[2]+=1)
 check(not panel.workspace.visible and panel.region_picker.locked and not panel.region_picker.pick_enabled and panel.area_set.disabled and panel.area_go.disabled and panel.area_cancel.disabled and panel.undo_button.disabled and panel.redo_button.disabled,"Blocked exact original cannot expose workspace, map or history actions")
 panel.add_item();panel.delete_item();panel.move_item(1);panel.edit_item("id","mutated");panel.toggle_json();panel.undo();panel.redo()
 panel._tab_changed(1);panel._selection_changed(0);panel._entry_selection_changed(0);panel.enable_regions();panel.add_entry("when");panel.remove_entry("when",0);panel.move_entry("effects",0,1);panel.edit_entry("when",0,"kind","timer");panel.duplicate_entry()
 panel.arm_area();panel.go_to_area();panel._area_selected(Rect2i(2,2,3,3));panel._area_rejected("stale");panel.edit_region_rect(Rect2i(2,2,3,3));panel.edit_region_value("x",4)
 panel.region_picker.selection_changed.emit(Rect2i(3,3,3,3));panel.add_button.pressed.emit();panel.area_set.pressed.emit();panel.json_send.pressed.emit()
 check(not panel.apply_validated_document(original,1,hash),"Blocked source rejects stale canonical application")
 panel.reject_validation(1,"stale");panel._json_changed();await process_frame
 check(panel.get_document()==malformed and panel.get_json()==exact_json and panel.json_edit.text==exact_json and panel.json_mode and panel.request_validation()==0 and panel.revision==blocked_rev and panel.undo_stack.is_empty() and panel.redo_stack.is_empty() and signals==[0,0,0],"Defensive no-op on blocked source and stale row/map/JSON actions")
 var escape=InputEventKey.new();escape.keycode=KEY_ESCAPE;escape.pressed=true;root.push_input(escape,true);await process_frame
 check(signals==[0,0,1] and panel.json_mode and panel.get_document()==malformed,"Escape closes blocked source without enabling forms or mutating")
 panel.queue_free();await process_frame
 if not failures:print("Pass: actual repaired local playtest/return and two independent clients exact file Setup/Join/Ready, actual native 3→2 scenario seat reduction preserves exact original 2 objectives/2 triggers, missing references, invalid discard, independent explicit repairs, inner/outer Undo/Redo, authoritative validation and exact file export; read-only malformed source cannot overwrite.")
 await cleanup();quit(1 if failures else 0)
