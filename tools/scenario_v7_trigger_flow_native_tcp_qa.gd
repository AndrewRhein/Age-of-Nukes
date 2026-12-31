extends "res://tools/scenario_trigger_workbench_native_tcp_qa.gd"
const FlowObjectives=preload("res://scenario_objectives_ui.gd")
const FlowForm=preload("res://scenario_trigger_form.gd")
const FlowCompare=preload("res://scenario_compare_panel.gd")
var flow_export=""
func import_workbench(g,e,d):
 if int(d.version)<7:return await super.import_workbench(g,e,d)
 var before=g.sent.size()
 e.import_text(JSON.stringify(d));var reply=await packet(g,e.import_pending)
 check(reply.get("ok",false) and e.is_valid() and e.host_button.disabled==(e.human_count()<2 or e.draft_locked() or e.region_busy()) and int(e.model.config.version)==7,"Actual V7 local import and exact validated Host availability")
 check(not g.sent.slice(before).any(func(q):return q.op=="scenario_room" and q.get("action","") in ["create","join"]),"V7 import never sends room membership")
 return reply

func flow_fixture(base):
 var d=base.duplicate(true);d.version=7
 d.sites=d.sites.map(func(r):return r.slice(0,4)+[0]);d.units=d.units.map(func(r):return r.slice(0,4)+[null]);d.berths=[];d.surfaces=[[26,26,4,"snow"]]
 if d.terrain.is_empty():d.terrain.append([80,80,1,"water"])
 d.triggers={"format":FlowForm.FORMAT,"version":3,"regions":[{"id":"yard","name":"Town yard","x":48,"y":44,"width":6,"height":6}],"objectives":[{"id":"flow_done","title":"Civilian arrival","description":"Private progress","audience":0}],"triggers":[{"id":"boot","name":"Opening chapter","when":[{"kind":"start"}],"effects":[{"kind":"message","audience":"all","title":"Opening","text":"Begin."}]},{"id":"pulse","name":"Civilian reminders","when":[{"kind":"timer","ticks":2}],"effects":[{"kind":"message","audience":0,"title":"Private reminder","text":"Review the civilian objective."},{"kind":"complete","objective":"flow_done"}]}]}
 return d
func properties(p):
 var row=p.entry_list.get_item_rect(0,false)
 await click(p.entry_list.global_position+row.get_center());await process_frame
 check(p.entry_section.is_empty(),"Actual Trigger properties row unavailable")
func flow_choice(p,key,value):
 var field=p.find_child(key,true,false)
 check(is_instance_valid(field),"Actual typed flow choice missing "+key)
 if not is_instance_valid(field):return
 p.detail_scroll.ensure_control_visible(field);await process_frame
 var index=-1
 for i in field.item_count:
  if field.get_item_metadata(i)==value:index=i;break
 check(index>=0,"Actual typed flow option missing "+key+" "+str(value))
 if index>=0:await choose(field,index)
func flow_number(p,key,value):
 var field=p.find_child(key,true,false);check(is_instance_valid(field),"Actual flow numeric field missing "+key)
 if not is_instance_valid(field):return
 p.detail_scroll.ensure_control_visible(field);await process_frame
 check(field.editable,"Actual flow numeric field unexpectedly locked")
 field.value=value;await process_frame;await process_frame
func flow_text(p,key,value):
 var field=p.find_child(key,true,false);check(is_instance_valid(field),"Actual flow text field missing "+key)
 if not is_instance_valid(field):return
 p.detail_scroll.ensure_control_visible(field);await process_frame
 field.text=value;field.text_submitted.emit(value);await process_frame
func native_flow_case(g,e,base,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
 var initial=await import_workbench(g,e,flow_fixture(base))
 if not initial.get("ok",false):return false
 var parent=e.model.serialized().duplicate(true);var p=await open_workbench(e)
 if not is_instance_valid(p):return false
 check(p.flow_button.visible and not p.flow() and p.regional(),"Actual V7 old V3 document must remain explicitly upgradeable")
 var old=p.get_document()
 await button_click(p.flow_button);await process_frame
 check(p.flow() and p.get_document().version==4 and p.undo_stack.size()==1,"Explicit V4 flow upgrade not one local edit")
 var upgraded=p.get_document()
 for tr in upgraded.triggers:check(tr.initiallyEnabled and tr.maxFires==1 and tr.cooldownTicks==0,"Legacy one-shot semantics changed on flow upgrade")
 await button_click(p.undo_button);check(p.get_document()==old and not p.flow(),"Flow upgrade Undo lost old V3 document")
 await button_click(p.redo_button);check(p.get_document()==upgraded and p.flow(),"Flow upgrade Redo failed")
 await workbench_tab(p,1);await workbench_trigger(p,1);await properties(p)
 layout_check(p,dims)
 await flow_choice(p,"TriggerInitiallyEnabled",false)
 await flow_number(p,"TriggerMaxFires",3)
 await flow_number(p,"TriggerCooldown",120)
 var configured=p.get_document()
 check(configured.triggers[1].initiallyEnabled==false and configured.triggers[1].maxFires==3 and configured.triggers[1].cooldownTicks==120 and p.is_locally_valid(),"Actual typed start/repeat/cooldown fields not exact")
 await workbench_trigger(p,0);await workbench_row(p,"effects",0)
 await flow_choice(p,"EntryKind","setTriggerEnabled")
 await flow_choice(p,"TriggerReference","pulse")
 await flow_choice(p,"TriggerActivationState",false);check(p.get_document().triggers[0].effects[0].enabled==false,"Actual disable state absent")
 await flow_choice(p,"TriggerActivationState",true)
 check(p.get_document().triggers[0].effects[0]=={"kind":"setTriggerEnabled","trigger":"pulse","enabled":true},"Actual typed named activation not exact")
 if renderer_expected and dims.x==1920:
  var shown=p.get_document();var camera_history=p.undo_stack.duplicate(true)
  await workbench_tab(p,2);await workbench_trigger(p,0);await button_click(p.area_go)
  await workbench_tab(p,1);await workbench_trigger(p,0);await workbench_row(p,"effects",0)
  if p.region_picker.is_rendered():await until(func():return p.region_picker.world_view.pending_ids.is_empty(),"actual focused civilian village")
  check(p.get_document()==shown and p.undo_stack==camera_history,"Actual Workbench camera focus mutated trigger authoring")
  await capture_workbench(p,dims,"Future-V7-Trigger-Activation")
 await workbench_trigger(p,1);await properties(p)
 await flow_text(p,"TriggerId","pulse_renamed")
 var renamed=p.get_document()
 check(renamed.triggers[0].effects[0].trigger=="pulse_renamed" and renamed.triggers[1].id=="pulse_renamed","Atomic native trigger rename did not update reference")
 check(p.remove_button.disabled,"Referenced trigger Delete not disabled")
 var history=p.undo_stack.duplicate(true);p.delete_item()
 check(p.get_document()==renamed and p.undo_stack==history,"Direct stale Delete removed referenced trigger")
 await button_click(p.undo_button);check(p.get_document().triggers[0].effects[0].trigger=="pulse","Rename Undo lost reference")
 await button_click(p.redo_button);check(p.get_document()==renamed,"Rename Redo lost exact flow")
 # Direct repeated grant/victory cannot be selected from a repeated trigger.
 await workbench_row(p,"effects",0)
 var pick=p.find_child("EntryKind",true,false);var kinds=[]
 for i in pick.item_count:kinds.append(pick.get_item_metadata(i))
 check(not "grant" in kinds and not "victory" in kinds,"Repeated trigger exposed forbidden effects")
 p.edit_entry("effects",0,"kind","grant");check(p.get_document()==renamed,"Stale direct repeat grant altered flow")
 await properties(p);await flow_number(p,"TriggerCooldown",120)
 if renderer_expected and dims.x==1920:await capture_workbench(p,dims,"Future-V7-Trigger-Flow-Settings")
 # Actual native add/delete uses the new default bounded row.
 await button_click(p.add_button);var added=p.get_document()
 check(added.triggers.size()==3 and added.triggers[2].initiallyEnabled and added.triggers[2].maxFires==1 and added.triggers[2].cooldownTicks==0,"New V7 trigger default not explicit")
 await button_click(p.remove_button);check(p.get_document()==renamed,"Deleting unreferenced new trigger changed existing rows")
 # Real old asynchronous JSON response must never overwrite newer scratch.
 await button_click(p.json_button);var sent=g.sent.size();p.json_send.pressed.emit()
 var held=last_request(g,"scenario_triggers_validate",sent);g.hold_ids[held]=true
 if not await until(func():return g.held.has(held),"Actual held V7 canonical JSON reply"):return false
 p.json_edit.text=p.json_edit.text+" "
 g.release(held);await process_frame
 check(p.get_document()==renamed and p.get_validated_hash()=="" and p.json_mode,"Held stale V7 JSON reply altered current forms")
 p._reset_json();sent=g.sent.size();await button_click(p.json_send)
 var id=last_request(g,"scenario_triggers_validate",sent);var canonical=await packet(g,id)
 check(canonical.get("ok",false),"Actual V7 canonical typed validation failed")
 if not canonical.get("ok",false):return false
 check(await until(func():return p.get_validated_hash()==canonical.hash and not p.json_mode,"Actual accepted V7 flow forms"),"Native validated V7 flow not retained")
 check(e.model.serialized()==parent,"Workbench mutated parent before close")
 var exact=p.get_document()
 await button_click(named_button(p,"Close"));var final=await validate(g,e)
 if not final.get("ok",false):return false
 check(JSON.parse_string(final.canonical).triggers==exact and not e.host_button.disabled and int(e.model.config.version)==7,"Actual two-human V7 scenario adopted exact typed flow and Host availability")
 # Local native authoring test deliberately has no external relay. Only exercise invalid direct actions.
 e.model.painting=true;e.refresh_controls()
 var room_sent=g.sent.size();e.host_room();e.join_code("TEST");await process_frame
 check(g.sent.size()==room_sent and e.host_button.disabled,"Unvalidated V7 direct Host/Join must send no packets")
 e.model.painting=false;e.refresh_controls()
 check(e.is_valid() and not e.host_button.disabled and g.sent.size()==room_sent,"Validated V7 Host restored without sending")
 var path=ProjectSettings.globalize_path("user://native-v7-flow-"+str(dims.x)+".json")
 check(e.write_file(path) and FileAccess.get_sha256(path)==final.hash,"V7 native portable exact export")
 e.import_text(FileAccess.get_file_as_string(path),final.hash)
 var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and imported.hash==final.hash and e.validated.hash==final.hash,"V7 native exact export/import roundtrip")
 if dims.x==1920:
  flow_export=path
  await button_click(e.save_button);await button_click(e.library_button);await process_frame
  check(is_instance_valid(e.library),"Actual V7 local Library unavailable")
  if is_instance_valid(e.library):
   var at=-1
   for i in e.library.rows.size():
    if str(e.library.rows[i].name).contains(final.hash.left(16)) or str(e.library.rows[i].name).contains(final.hash):at=i;break
   check(at>=0,"Actual locally saved V7 file not listed")
   if at>=0:
    e.library.list.select(at);e.library.list.item_selected.emit(at);await process_frame
    check(not e.library.open_button.disabled and "Format version: 7" in e.library.details.text and e.library.selected.get("hash")==final.hash,"Actual V7 Library metadata/hash rejected")
   await button_click(e.library.close_button)
 else:DirAccess.remove_absolute(path)
 # Actual engine comparison sees changed trigger rows, not just document version.
 var cmp_id=e.send_packet("scenario_compare","qa_flow_compare",{"before":initial.canonical,"after":final.canonical,"expectedBeforeHash":initial.hash,"expectedAfterHash":final.hash},e.model.revision)
 var cmp=await packet(g,cmp_id)
 check(cmp.get("ok",false) and cmp.report.summary.triggerChanges>=2 and cmp.report.triggerDocument.changed,"Actual V7 revision compare omitted flow changes")
 if cmp.get("ok",false):
  var compare=FlowCompare.new();root.add_child(compare);await process_frame
  check(compare.setup(Marshalls.base64_to_raw(final.preview),int(final.n),final.hash,initial.canonical,initial.hash,Marshalls.base64_to_raw(final.get("surfaceMask",""))),"Actual V7 compare panel setup failed")
  check(compare.valid_report(cmp.report,initial.hash,final.hash),"Actual V7 compare panel rejected authority result")
  compare.queue_free();await process_frame
 if failures:return false
 print("Pass: actual V7 typed Workbench activation/repeat, local history/rename/delete, stale canonical reply, exact export/import/compare ",dims," rendered=",renderer_expected," hash ",final.hash)
 return true
func native_budget_case(g,e,base,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
 var data=flow_fixture(base);data.triggers={"format":FlowForm.FORMAT,"version":4,"regions":[],"objectives":[],"triggers":[]}
 for i in 9:
  var effects=[]
  for j in range(4 if i<8 else 1):effects.append({"kind":"message","audience":"all","title":"Notice","text":"Civilian update"})
  data.triggers.triggers.append({"id":"row_"+str(i),"name":"Row "+str(i),"initiallyEnabled":true,"maxFires":8 if i<7 else 7 if i==7 else 4,"cooldownTicks":100,"when":[{"kind":"timer","ticks":1}],"effects":effects})
 var reply=await import_workbench(g,e,data)
 if not reply.get("ok",false):return false
 var p=await open_workbench(e);await workbench_tab(p,1)
 p.list.select(8);p.list.item_selected.emit(8);await process_frame;await properties(p)
 var field=p.find_child("TriggerMaxFires",true,false);var before=p.get_document();var emitted=g.sent.size()
 check(p.is_locally_valid() and p._executed_effect_total()==256 and int(field.value)==4,"Actual bounded authoring fixture invalid")
 p.detail_scroll.ensure_control_visible(field);await process_frame
 field.value=5;await process_frame;await process_frame
 field=p.find_child("TriggerMaxFires",true,false)
 check(p.get_document()==before and p.undo_stack.is_empty() and int(field.value)==4 and g.sent.size()==emitted,"Rejected native bound displayed or authored an uncommitted repeat count")
 check(p.add_effect_button.disabled and "budget" in p.add_effect_button.tooltip_text,"Actual executed-effect cap did not explain disabled Add effect")
 p.add_entry("effects");check(p.get_document()==before,"Stale direct Add escaped aggregate cap")
 await button_click(named_button(p,"Close"));await process_frame
 check(e.is_valid() and e.validated.hash==reply.hash,"Budget rejection/close changed exact parent")
 print("Pass: actual V7 aggregate cap restores rejected native field and prevents extra effect ",dims)
 return true
func repair_flow(g,e):
 var d=Draft.blank(7);d.template.size="colossal";d.seats[1].bot=false
 d.triggers={"format":FlowForm.FORMAT,"version":4,"regions":[{"id":"far","name":"Far region","x":300,"y":300,"width":8,"height":8}],"objectives":[{"id":"keep","title":"Retained","audience":"all"}],"triggers":[{"id":"keep_trigger","name":"Retained trigger","initiallyEnabled":true,"maxFires":2,"cooldownTicks":100,"when":[{"kind":"civilianRegion","seat":0,"region":"far","unit":"worker","atLeast":1,"holdTicks":2}],"effects":[{"kind":"complete","objective":"keep"}]}]}
 var original=await import_workbench(g,e,d)
 if not original.get("ok",false):return
 var original_triggers=e.model.config.triggers.duplicate(true)
 await button_click(e.map_button);await process_frame
 check(e.map_setup_panel.visible and not e.map_setup_panel.size_picker.disabled,"Actual V7 inherited map size control unavailable")
 await choose(e.map_setup_panel.size_picker,0)
 check(e.model.config.template.size=="small","Actual V7 native map resize did not change current draft")
 e.preview_due=-1.;e.validate_now();var rejected=await packet(g,e.latest_preview)
 check(not rejected.get("ok",false) and not e.is_valid() and e.model.config.triggers==original_triggers,"Actual bad V7 shrink lost flow")
 var p=await open_workbench(e)
 if not await until(func():return p.validator_available,"actual detached V7 flow geometry"):return
 check(p.map_edge==184 and p.get_document()==original_triggers and p.flow(),"V7 invalid geometry did not preserve exact flow against fresh map")
 await workbench_tab(p,2)
 check(int(p.region_fields.x.value)==300 and not p.region_fields.x.editable,"Old out-of-bounds region silently clamped")
 await button_click(p.area_set);await drag(p.region_picker,Vector2i(12,12),Vector2i(19,19))
 var expected=original_triggers.duplicate(true);expected.regions[0].x=12;expected.regions[0].y=12;expected.regions[0].width=8;expected.regions[0].height=8
 check(p.get_document()==expected and p.is_locally_valid() and p.undo_stack.size()==1,"Actual V7 detached repair changed flow or history")
 await button_click(p.undo_button);check(p.get_document()==original_triggers,"V7 detached repair Undo lost exact old flow")
 await button_click(p.redo_button);check(p.get_document()==expected,"V7 detached repair Redo failed")
 await button_click(named_button(p,"Close"));var repaired=await validate(g,e)
 check(repaired.get("ok",false) and e.model.n==184 and JSON.parse_string(repaired.canonical).triggers==JSON.parse_string(JSON.stringify(expected)),"Actual repaired V7 flow did not validate exact new map")
 if not failures:print("Pass: actual V7 detached invalid region repair retains activation/bounds/conditions and exact UndoRedo")
func run():
 renderer_expected=wants_real_renderer()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual V7 flow native bridge handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 if renderer_expected:g.vis=Renderer.new(g.world);g.vis.configure_models();g.db=g.vis.db
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 await button_click(e.version_button)
 var upgrade=e.version_menu.get_item_index(13);check(upgrade>=0,"Native future V7 upgrade menu absent")
 e.version_menu.id_pressed.emit(13);await process_frame
 check(e.confirmation.visible,"Explicit V7 upgrade confirmation absent")
 e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 var upgraded=await validate(g,e);check(upgraded.get("ok",false) and int(e.model.config.version)==7,"Actual V7 outer upgrade unavailable")
 # Generated opening controls retain their actual V6-era capability in V7.
 await button_click(e.tabs[1]);await process_frame
 check(is_instance_valid(e.player_panel) and e.player_panel.start_box.visible and not e.player_panel.place_start.disabled,"Actual V7 inherited player start controls unavailable")
 var at=Vector2i(floori(float(upgraded.bases[0][0])),floori(float(upgraded.bases[0][1])))
 await click_start_placement(e);e.map_canvas.center_on_tile(at);await process_frame;await tile(e,at)
 var authored_start=await validate(g,e)
 check(authored_start.get("ok",false) and e.model.config.seats[0].start==[at.x,at.y] and authored_start.hash!=upgraded.hash,"Actual V7 explicit generated-start placement failed")
 await button_click(e.undo_button);var undone_start=await validate(g,e)
 check(undone_start.hash==upgraded.hash,"Actual V7 start Undo did not restore exact upgraded source")
 var request=e.send_packet("scenario_template","qa_flow_fixture",{"id":"balanced-two-townships"},e.model.revision)
 var p=await packet(g,request)
 if not p.get("ok",false):check(false,"Actual neutral scenario template unavailable");g.queue_free();quit(1);return
 var base=JSON.parse_string(p.canonical)
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  if not await native_budget_case(g,e,base,dims):check(false,"Actual native aggregate budget case failed")
  if failures:g.queue_free();await process_frame;quit(1);return
  if not await native_flow_case(g,e,base,dims):check(false,"Native flow case failed "+str(dims))
  if failures:g.queue_free();await process_frame;quit(1);return
 var digest=e.validated.hash;var old=e.model.serialized().duplicate(true)
 var art=g.vis;g.vis=Art.new();e.playtest(false)
 if not await until(func():return g.page=="game" and g.session.get("scenarioHash","")==digest,"Actual V7 flow Playtest"):g.queue_free();quit(1);return
 if not await until(func():return g.received.any(func(v):return int(v.get("tick",0))>=2 and v.get("scenarioObjectives",{}).get("version")==4),"Actual V7 objective report"):g.queue_free();quit(1);return
 var report={}
 for v in g.received:
  if int(v.get("tick",0))>=2 and v.get("scenarioObjectives",{}).get("version")==4:report=v;break
 check(not FlowObjectives.read(report,0,2,7).is_empty() and FlowObjectives.read(report,0,2,6).is_empty(),"Actual native V7 report parser/old-version gate")
 check(g.can_return_to_scenario_editor(),"Actual V7 Playtest return unavailable")
 if g.can_return_to_scenario_editor():
  var prior=g.sent.size();g.leave();await process_frame;await process_frame
  check(g.sent.slice(prior).count({"op":"reset"})==1,"Actual Return to editor did not reset backend match")
 check(g.scenario_editor==e and e.validated.hash==digest and e.model.serialized()==old,"Actual V7 Playtest return lost exact flow")
 g.vis=art
 if renderer_expected:
  await stale_render_scope(g,e)
  await repair_flow(g,e)
 # Report parser bounds are separately verified; no runtime activation data is accepted.
 var sample=report.duplicate(true);sample.scenarioObjectives.messages=[]
 for i in 256:sample.scenarioObjectives.messages.append({"title":"Bounded notice","text":"Civilian update","tick":2})
 check(not FlowObjectives.read(sample,0,2,7).is_empty(),"V7 bounded 256-message report rejected")
 sample.scenarioObjectives.messages.append({"title":"Excess","text":"Invalid","tick":2})
 check(FlowObjectives.read(sample,0,2,7).is_empty(),"V7 excess message report accepted")
 g.queue_free();await process_frame;await process_frame
 if not failures and not flow_export.is_empty():
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",flow_export);OS.set_environment("AON_SCENARIO_V7_QA","0");OS.set_environment("AON_SCENARIO_V6_QA","0")
  var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
  var output=[];var result=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],output,true)
  for line in output:print(line)
  check(result==0,"Actual native V7 exported-file isolated peer roundtrip failed")
  OS.unset_environment("AON_SCENARIO_V7_QA");OS.unset_environment("AON_SCENARIO_V6_QA");OS.unset_environment("AON_SCENARIO_CASE");OS.unset_environment("AON_SCENARIO_AUTHORED_FILE")
 if not flow_export.is_empty() and FileAccess.file_exists(flow_export):DirAccess.remove_absolute(flow_export)
 if not failures:print("Pass: actual V7 bounded trigger flow native typed controls at all 3 widths, exact authoritative JSON/stale/history/repair/Playtest/report/portable native peer roundtrip")
 quit(int(failures>0))
