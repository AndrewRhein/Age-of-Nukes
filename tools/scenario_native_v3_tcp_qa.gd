extends "res://tools/scenario_native_v2_tcp_qa.gd"
# Actual V3 version conversion, owner-scoped catalog and grouped authoring.
# Placement/history only: no tactical orders, weapon or combat assertions.
func palette_ready(e,seat):
 return await until(func():return e.catalog_current() and is_instance_valid(e.object_panel) and e.asset_seat==seat and not e.object_panel.catalog.is_empty(),"actual owner-scoped palette for seat "+str(seat))
func select_owner(e,seat):
 await choose(e.object_panel.owner_picker,seat)
 return await palette_ready(e,seat)
func object_choice(e,kind,layer,count):
 var panel=e.object_panel
 panel.search.text=kind;panel.search.text_changed.emit(kind);await process_frame
 var index=-1
 for i in panel.rows.size():
  if panel.rows[i].id==kind and panel.rows[i].layer==layer:index=i;break
 check(index>=0,"Actual roster entry absent: "+kind)
 if index<0:return false
 panel.list.select(index);panel.list.item_selected.emit(index);await process_frame
 if panel.rows[index].get("requiresGroup",false):panel.count_spin.value=count;await process_frame
 e.sidebar.ensure_control_visible(panel.place_button);await process_frame;await process_frame
 check(not panel.place_button.disabled,"Actual palette placement disabled: "+kind)
 if panel.place_button.disabled:return false
 await button_click(panel.place_button)
 check(e.object_active.get("kind","")==kind and int(e.object_active.get("count",0))==count,"Actual palette choice not armed for native placement")
 return e.object_active.get("kind","")==kind
func group_members(e,seat,group):
 return e.model.units.keys().filter(func(k):var v=e.model.units[k];return v.size()==3 and int(v[0])==seat and int(v[2])==group)
# Desktop gates run native scripts concurrently in isolated user folders.
# Generate the actual V2 input inside this gate when no specific file is
# provided; never depend on another check's output or a synthetic fixture.
func ensure_v2_input():
 var input=OS.get_environment("AON_QA_V2_INPUT")
 if not input.is_empty():return input
 input=ProjectSettings.globalize_path("user://native-v2-input-"+str(Time.get_ticks_usec())+".json")
 var export_before=OS.get_environment("AON_QA_EXPORT")
 var capture_before=OS.get_environment("AON_QA_CAPTURE_JSON")
 OS.set_environment("AON_QA_EXPORT",input);OS.set_environment("AON_QA_CAPTURE_JSON","")
 var output=[]
 var code=OS.execute(OS.get_executable_path(),["--headless","--audio-driver","Dummy","--script","tools/scenario_native_v2_tcp_qa.gd"],output,true)
 OS.set_environment("AON_QA_EXPORT",export_before);OS.set_environment("AON_QA_CAPTURE_JSON",capture_before)
 for line in output:print(line)
 check(code==0 and FileAccess.file_exists(input),"Actual native V2 prerequisite failed")
 return input if code==0 else ""
func run():
 var generated=OS.get_environment("AON_QA_V2_INPUT").is_empty()
 var input=ensure_v2_input()
 if input.is_empty() or not FileAccess.file_exists(input):check(false,"Actual native V2 input missing");quit(1);return
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","V3 actual TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var normal_profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 await validate(g,e);e.import_path(input);var imported=await packet(g,e.import_pending)
 if generated:DirAccess.remove_absolute(input)
 if not imported.get("ok",false) or not e.is_valid():check(false,"Actual native V2 import failed");g.queue_free();quit(1);return
 var old=e.model.serialized().duplicate(true);var old_hash=e.validated.hash
 await button_click(e.version_button);e.version_menu.id_pressed.emit(4);await process_frame;e.confirmation.hide();e.confirmation.confirmed.emit()
 var p=await validate(g,e);check(e.model.v3() and e.model.terrain.size()>0 and e.model.units.size()==3,"Upgrade did not retain V2 authoring")
 var v3=e.model.serialized();check(v3.terrain==old.terrain and v3.resources==old.resources and v3.sites==old.sites and v3.triggers==old.triggers,"V3 upgrade changed existing authored layers")
 check(v3.units.all(func(u):return u.size()==5 and u[4]==null),"Existing individual assets not upgraded to explicit null group")
 e.undo();p=await validate(g,e);check(not e.model.v3() and p.hash==old_hash,"Undo V3 upgrade failed exact V2 digest")
 e.redo();p=await validate(g,e);check(e.model.v3(),"Redo V3 upgrade failed")
 e.set_rule(1,"era");e.name_box.text="Native V3 grouped workshop";e.name_box.text_changed.emit(e.name_box.text);p=await validate(g,e)
 e.select_tab(0,false);await process_frame
 var mode_button=named_button(e.sidebar_items,"Object palette")
 if is_instance_valid(mode_button):await button_click(mode_button)
 else:check(false,"Actual Object palette toggle missing");e.set_paint_mode(1)
 if not await palette_ready(e,0):g.queue_free();quit(1);return
 var first_scope=e.catalog_scope.duplicate(true)
 # A real response for another owner is delayed at native delivery. Switching
 # back must keep the correct owner palette, not resurrect stale row placement.
 e.object_panel.owner_picker.select(1);e.object_panel.owner_picker.item_selected.emit(1);var held_id=e.catalog_request
 check(held_id>0,"No actual owner change palette request");g.hold_ids[held_id]=true
 if not await until(func():return g.held.has(held_id),"held actual other-owner catalog"):g.queue_free();quit(1);return
 e.object_panel.owner_picker.select(0);e.object_panel.owner_picker.item_selected.emit(0);g.release(held_id);await process_frame
 check(e.catalog_scope==first_scope and e.asset_seat==0 and e.object_active.is_empty(),"Stale actual other-owner palette changed placement scope")
 var original_count=e.model.units.size();var revision=e.model.revision;var full_at=Vector2i(55,50)
 if not await object_choice(e,"rifle","unit",15):g.queue_free();quit(1);return
 await tile(e,full_at);p=await validate(g,e)
 check(e.model.units.size()==original_count+15 and e.model.revision==revision+1 and group_members(e,0,1).size()==15,"Full group is not one atomic authoring history edit")
 var full_hash=p.hash;var full_data=e.model.serialized().duplicate(true)
 # Clicking the same occupied footprint must fail without a partial group.
 await tile(e,full_at);check(e.model.serialized()==full_data and "overlap" in e.model.error.to_lower(),"Overlapping group created partial authored rows")
 var partial_at=Vector2i(58,62);revision=e.model.revision
 if not await object_choice(e,"rifle","unit",3):g.queue_free();quit(1);return
 await tile(e,partial_at);p=await validate(g,e)
 check(group_members(e,0,2).size()==3 and e.model.revision==revision+1,"Partial group did not create a distinct atomic group")
 var partial_hash=p.hash;var partial_data=e.model.serialized().duplicate(true)
 e.undo();p=await validate(g,e);check(p.hash==full_hash and e.model.serialized()==full_data,"Undo partial group did not restore exact previous V3 identity")
 e.redo();p=await validate(g,e);check(p.hash==partial_hash and e.model.serialized()==partial_data,"Redo partial group did not restore exact V3 identity")
 # Owner-only erase must not remove another owner's authored member.
 if not await palette_ready(e,0):g.queue_free();quit(1);return
 if not await select_owner(e,1):g.queue_free();quit(1);return
 var panel=e.object_panel;e.sidebar.ensure_control_visible(panel.erase_unit);await process_frame;await process_frame;await button_click(panel.erase_unit)
 var member=group_members(e,0,1).front();await tile(e,member)
 check(e.model.serialized()==partial_data,"Other-owner erase changed authored group")
 if not await object_choice(e,"rifle","unit",15):g.queue_free();quit(1);return
 await tile(e,Vector2i(152,150));p=await validate(g,e)
 check(group_members(e,1,1).size()==15 and group_members(e,0,1).size()==15,"Owner-scoped group ID reuse lost separate group identity")
 var third_hash=p.hash;var third_data=e.model.serialized().duplicate(true)
 if not await select_owner(e,0):g.queue_free();quit(1);return
 panel=e.object_panel;e.sidebar.ensure_control_visible(panel.erase_unit);await process_frame;await process_frame;await button_click(panel.erase_unit);await tile(e,member);p=await validate(g,e)
 check(group_members(e,0,1).size()==14 and group_members(e,1,1).size()==15 and group_members(e,0,2).size()==3,"Erase one member changed another group/owner")
 e.undo();p=await validate(g,e);check(p.hash==third_hash and e.model.serialized()==third_data,"Undo member erase failed exact group recovery")
 var groups={}
 for u in JSON.parse_string(p.canonical).units:
  if u[4]==null:continue
  var key="%d:%d"%[int(u[0]),int(u[4])];groups[key]=int(groups.get(key,0))+1
 check(groups=={"0:1":15,"0:2":3,"1:1":15},"Canonical V3 grouped rows are not distinctly owner-scoped")
 check(p.authoredUnits.size()==e.model.units.size(),"Actual backend omitted authored group members")
 var out=OS.get_environment("AON_QA_EXPORT")
 if out.is_empty():out=ProjectSettings.globalize_path("user://native-authored-v3-scenario.json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==p.hash,"Native exact V3 export failed")
 print("Actual V3 authored file: ",out," SHA256 ",p.hash)
 save_preview(OS.get_environment("AON_QA_CAPTURE_JSON"),imported,p)
 # A selected local seat receives the exact file and can return to its
 # unsaved group history. No movement/ability/combat orders are issued.
 var model=e.model;var history=model.past.duplicate(true);var exact=model.serialized().duplicate(true);var digest=p.hash
 var cursor=g.received.size();await button_click(e.play_button)
 check(await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"V3 actual Playtest init"),"Actual V3 init failed")
 check(await until(func():return not g.state.is_empty() and g.state.has("pause"),"V3 actual first game snapshot"),"V3 missing real game tick before opening menu")
 var init={}
 for i in range(cursor,g.received.size()):
  if g.received[i].has("init"):init=g.received[i];break
 check(init.get("scenarioVersion",0)==3 and init.get("scenarioHash","")==digest and init.get("terrain","")==p.preview,"Actual V3 playtest identity mismatch")
 g.menu();await process_frame;await process_frame;await button_click(named_button(g.ui,"Return to editor"))
 check(await until(func():return g.page=="scenario" and g.scenario_editor==e,"V3 actual native return"),"V3 returned to different editor")
 check(e.model==model and model.serialized()==exact and model.past==history and e.validated.hash==digest,"V3 return lost group history")
 check(g.profile==normal_profile and g.profile_writes==0,"V3 authoring changed normal setup profile")
 g.queue_free();await process_frame;await process_frame
 # The release gate additionally checks the exact native export using two
 # loopback peers. Standalone callers may supply an existing real V2 input
 # and run this independently as documented.
 if generated and not failures:
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",out)
  var node=OS.get_environment("AON_QA_NODE")
  if node.is_empty():node="node"
  var report=[]
  var status=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(status==0,"Actual native V3 file peer roundtrip failed")
 if not failures:print("Pass: actual native V3 upgrade/undo, stale owner palette, full/partial group atomic placement, overlap guard, scoped erase/history, exact export and Playtest return")
 quit(int(failures>0))
