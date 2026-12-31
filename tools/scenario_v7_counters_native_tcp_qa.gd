extends "res://tools/scenario_v7_trigger_flow_native_tcp_qa.gd"
var counter_export=""
func counter_case(g,e,base,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
 var initial=await import_workbench(g,e,flow_fixture(base))
 if not initial.get("ok",false):return false
 var parent=e.model.serialized().duplicate(true);var p=await open_workbench(e)
 await button_click(p.flow_button);await process_frame
 var absent=p.get_document()
 check(p.tabs.tab_count==4 and not absent.has("counters"),"V7 Counter tab or exact absent shape unavailable")
 await workbench_tab(p,3)
 check(p.category==3 and p.tabs.get_tab_rect(3).size.x>0,"Actual Counters tab unreachable")
 for i in 4:
  var r=p.tabs.get_tab_rect(i);check(Rect2(Vector2.ZERO,p.tabs.size).encloses(r) and r.size.x>0,"V7 labeled tab clipped "+str(i))
  if i>0:check(r.position.x>=p.tabs.get_tab_rect(i-1).end.x,"V7 tab rectangles overlap")
 if failures:return false
 await button_click(p.add_button)
 check(p.get_document().counters.size()==1 and p.get_document().counters[0].id=="counter_1","Actual counter add failed")
 # Last declaration removal must omit the field rather than persist empty.
 await button_click(p.remove_button);check(p.get_document()==absent,"Last counter removal did not restore exact absent shape")
 await button_click(p.undo_button);check(p.get_document().counters.size()==1,"Counter delete Undo failed")
 await button_click(p.redo_button);check(p.get_document()==absent,"Counter delete Redo failed")
 await button_click(p.add_button)
 await flow_text(p,"CounterId","progress")
 await flow_text(p,"CounterName","Civilian progress")
 await flow_number(p,"CounterInitial",-7)
 var declaration=p.get_document()
 check(declaration.counters==[{"id":"progress","name":"Civilian progress","initial":-7}],"Typed counter declaration mismatch")
 layout_check(p,dims)
 if renderer_expected and dims.x==1920:
  var old=p.get_document();var history=p.undo_stack.duplicate(true)
  await workbench_tab(p,2);await workbench_trigger(p,0);await button_click(p.area_go)
  await workbench_tab(p,3)
  if p.region_picker.is_rendered():await until(func():return p.region_picker.world_view.pending_ids.is_empty(),"actual focused civilian village")
  check(p.get_document()==old and p.undo_stack==history,"Counter camera focus mutated exact document")
  await capture_workbench(p,dims,"Future-V7-Counter-Declaration")
 # Boot sets the counter. Pulse tests >=1, adds 2, and repeats three times.
 await workbench_tab(p,1);await workbench_trigger(p,0);await workbench_row(p,"effects",0)
 await flow_choice(p,"EntryKind","setCounter")
 await flow_choice(p,"CounterReference","progress");await flow_number(p,"CounterValue",1)
 check(p.get_document().triggers[0].effects[0]=={"kind":"setCounter","counter":"progress","value":1},"Native set counter failed")
 await workbench_trigger(p,1);await workbench_row(p,"when",0)
 await flow_choice(p,"EntryKind","counterCompare")
 await flow_choice(p,"CounterOperator","gte");await flow_number(p,"CounterValue",1)
 check(p.get_document().triggers[1].when[0]=={"kind":"counterCompare","counter":"progress","operator":"gte","value":1},"Native counter condition failed")
 await button_click(p.add_effect_button)
 await flow_choice(p,"EntryKind","addCounter");await flow_number(p,"CounterValue",2)
 check(p.get_document().triggers[1].effects[2]=={"kind":"addCounter","counter":"progress","delta":2},"Native signed add effect failed")
 var pick=p.find_child("EntryKind",true,false);var kinds=[]
 for i in pick.item_count:kinds.append(pick.get_item_metadata(i))
 check(not "grant" in kinds and not "victory" in kinds,"Counter-related effects exposed nonneutral direct actions")
 var before=p.get_document();p.edit_entry("effects",2,"kind","grant");check(p.get_document()==before,"Stale direct grant mutated counter trigger")
 await properties(p);await flow_number(p,"TriggerMaxFires",3);await flow_number(p,"TriggerCooldown",100)
 await workbench_tab(p,3)
 await flow_text(p,"CounterId","chapter")
 var renamed=p.get_document()
 check(renamed.counters[0].id=="chapter" and renamed.triggers[0].effects[0].counter=="chapter" and renamed.triggers[1].when[0].counter=="chapter" and renamed.triggers[1].effects[2].counter=="chapter","Atomic native counter rename failed")
 check(p.remove_button.disabled,"Referenced Counter Delete not disabled")
 var history=p.undo_stack.duplicate(true);p.delete_item();check(p.get_document()==renamed and p.undo_stack==history,"Stale Delete removed referenced counter")
 await button_click(p.undo_button);check(p.get_document().triggers[1].effects[2].counter=="progress","Counter rename Undo lost typed reference")
 await button_click(p.redo_button);check(p.get_document()==renamed,"Counter rename Redo mismatch")
 await workbench_tab(p,1);await workbench_trigger(p,1);await workbench_row(p,"when",0)
 if renderer_expected and dims.x==1920:await capture_workbench(p,dims,"Future-V7-Counter-Condition")
 # Native stale canonical form response cannot replace current authoring.
 await button_click(p.json_button);var sent=g.sent.size();p.json_send.pressed.emit()
 var held=last_request(g,"scenario_triggers_validate",sent);g.hold_ids[held]=true
 if not await until(func():return g.held.has(held),"actual held V7 counters JSON"):return false
 p.json_edit.text=p.json_edit.text+" ";g.release(held);await process_frame
 check(p.get_document()==renamed and p.get_validated_hash()=="" and p.json_mode,"Stale counter JSON altered form")
 p._reset_json();sent=g.sent.size();await button_click(p.json_send)
 var canonical=await packet(g,last_request(g,"scenario_triggers_validate",sent))
 if not canonical.get("ok",false):check(false,"Actual native counter canonical failed");return false
 check(await until(func():return p.get_validated_hash()==canonical.hash and not p.json_mode,"actual accepted counter canonical"),"Counter canonical scope failed")
 check(e.model.serialized()==parent,"Counter workbench mutated parent before Close")
 var exact=p.get_document();await button_click(named_button(p,"Close"));var final=await validate(g,e)
 if not final.get("ok",false):return false
 check(JSON.parse_string(final.canonical).triggers==exact and not e.host_button.disabled,"Counter authoring accepted incorrect exact doc or failed validated Host availability")
 var path=ProjectSettings.globalize_path("user://native-v7-counter-"+str(dims.x)+".json")
 check(e.write_file(path) and FileAccess.get_sha256(path)==final.hash,"Native counter exact export failed")
 e.import_text(FileAccess.get_file_as_string(path),final.hash);var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and imported.hash==final.hash and e.validated.hash==final.hash,"Native counter import mismatch")
 if dims.x==1920:counter_export=path
 else:DirAccess.remove_absolute(path)
 var cmp_id=e.send_packet("scenario_compare","qa_counter_compare",{"before":initial.canonical,"after":final.canonical,"expectedBeforeHash":initial.hash,"expectedAfterHash":final.hash},e.model.revision)
 var cmp=await packet(g,cmp_id)
 check(cmp.get("ok",false) and cmp.report.summary.counterChanges==1 and cmp.report.counters.added==1,"Actual compare omitted declaration")
 if cmp.get("ok",false):
  var panel=FlowCompare.new();root.add_child(panel);await process_frame
  check(panel.setup(Marshalls.base64_to_raw(final.preview),int(final.n),final.hash,initial.canonical,initial.hash,Marshalls.base64_to_raw(final.get("surfaceMask",""))),"Counter compare setup failed")
  panel.pending=panel.revision
  check(panel.show_result(panel.revision,initial.hash,final.hash,cmp.report),"Native compare rejected exact counter result")
  var i=FlowCompare.KEYS.find("counters");check(panel.section.item_count==FlowCompare.KEYS.size() and i>=0,"Native counter compare section not visible")
  if i>=0:panel.section.select(i);panel.section.item_selected.emit(i);await process_frame
  check("chapter" in panel.details.text and "-7" in panel.details.text,"Counter compare omitted exact declaration value")
  panel.queue_free();await process_frame
 if not failures:print("Pass: actual V7 counter declaration/typed effects/conditions/references/history/stale comparison/export ",dims," rendered=",renderer_expected," SHA ",final.hash)
 return not failures
func run():
 renderer_expected=wants_real_renderer()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual V7 counter native bridge"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 if renderer_expected:g.vis=Renderer.new(g.world);g.vis.configure_models();g.db=g.vis.db
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 await button_click(e.version_button);e.version_menu.id_pressed.emit(13);await process_frame
 check(e.confirmation.visible,"Actual V7 upgrade confirmation absent")
 e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 var upgraded=await validate(g,e);check(upgraded.get("ok",false) and int(e.model.config.version)==7,"Actual V7 counter upgrade unavailable")
 var request=e.send_packet("scenario_template","qa_counter_fixture",{"id":"balanced-two-townships"},e.model.revision)
 var p=await packet(g,request)
 if not p.get("ok",false):check(false,"Actual neutral scenario template unavailable");g.queue_free();quit(1);return
 var base=JSON.parse_string(p.canonical)
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  if not await counter_case(g,e,base,dims):check(false,"Actual V7 counter case failed "+str(dims));g.queue_free();await process_frame;quit(1);return
 var digest=e.validated.hash;var old=e.model.serialized().duplicate(true)
 var art=g.vis;g.vis=Art.new();e.playtest(false)
 if not await until(func():return g.page=="game" and g.session.get("scenarioHash","")==digest,"Actual V7 counters Playtest"):g.queue_free();quit(1);return
 if not await until(func():return g.received.any(func(v):return int(v.get("tick",0))>=2 and v.get("scenarioObjectives",{}).get("version")==4),"Actual counter report"):g.queue_free();quit(1);return
 var found={}
 for v in g.received:
  if int(v.get("tick",0))>=2 and v.get("scenarioObjectives",{}).get("version")==4:found=v;break
 var scope=found.scenarioObjectives
 check(not scope.has("counters") and not scope.has("flow") and scope.objectives.any(func(v):return v.id=="flow_done" and v.completedAt==2),"Actual native counter next-tick objective/privacy failed")
 check(g.can_return_to_scenario_editor(),"Actual counter Playtest return unavailable")
 if g.can_return_to_scenario_editor():g.leave();await process_frame;await process_frame
 check(g.scenario_editor==e and e.validated.hash==digest and e.model.serialized()==old,"Counter Playtest Return lost exact draft")
 g.vis=art;g.queue_free();await process_frame;await process_frame
 if not failures and not counter_export.is_empty():
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",counter_export);OS.set_environment("AON_SCENARIO_V7_QA","0");OS.set_environment("AON_SCENARIO_V6_QA","0")
  var output=[];var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
  var result=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],output,true)
  for line in output:print(line)
  check(result==0,"Actual native counter file isolated peer failed")
  for k in ["AON_SCENARIO_CASE","AON_SCENARIO_AUTHORED_FILE","AON_SCENARIO_V7_QA","AON_SCENARIO_V6_QA"]:OS.unset_environment(k)
 if not counter_export.is_empty() and FileAccess.file_exists(counter_export):DirAccess.remove_absolute(counter_export)
 if not failures:print("Pass: actual V7 typed counters at all three widths, exact native comparison, Playtest and portable peers")
 quit(int(failures>0))
