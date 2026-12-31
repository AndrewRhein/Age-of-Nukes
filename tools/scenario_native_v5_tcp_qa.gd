extends "res://tools/scenario_native_authoring_tcp_qa.gd"
const V5Preview=preload("res://scenario_preview_image.gd")
# Actual native V5 named region/continuous civilian dwell authoring and exact
# canonical preview/export/selected-seat objective report. No combat or orders.
func sidebar_click(e,b):
 e.sidebar.ensure_control_visible(b);await process_frame;await process_frame;await button_click(b)
func upgrade_outer(e,id):
 await button_click(e.version_button);e.version_menu.id_pressed.emit(id);await process_frame
 check(e.confirmation.visible,"Explicit scenario format upgrade confirmation missing")
 e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
func panel_category(panel,index):
 panel.tabs.current_tab=index;panel.tabs.tab_changed.emit(index);await process_frame
func native_line(panel,key,value):
 var field=panel.find_child(key,true,false)
 check(is_instance_valid(field),"Missing native field "+key)
 if is_instance_valid(field):
  field.text=value;field.text_submitted.emit(value)
 await process_frame
func native_kind(panel,kind):
 for row in panel.entry_list.item_count:
  var meta=panel.entry_list.get_item_metadata(row)
  if meta.get("section")=="when" and meta.get("index")==0:panel.entry_list.select(row);panel.entry_list.item_selected.emit(row);break
 await process_frame
 var picker=panel.find_child("EntryKind",true,false)
 var index=-1
 if is_instance_valid(picker):
  for i in picker.item_count:
   if picker.get_item_metadata(i)==kind:index=i;break
 check(index>=0,"Missing native condition "+kind)
 if index>=0:await choose(picker,index)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=ReturnGame.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual V5 native TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 await validate(g,e)
 e.select_tab(2,false);await process_frame
 await sidebar_click(e,named_button(e.sidebar_items,"Quick-start templates…"))
 if not await until(func():return is_instance_valid(e.template_panel) and e.template_panel.catalog.size()==7,"actual township catalog"):g.queue_free();quit(1);return
 var tp=e.template_panel;await template_select(tp,"balanced-two-townships")
 var start=g.sent.size();await button_click(tp.verify_button);var p=await packet(g,last_request(g,"scenario_template",start))
 check(p.get("ok",false),"Actual two-human template rejected")
 await button_click(tp.use_button);await process_frame
 if e.confirmation.visible:e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 check(e.model.config.version==2 and e.human_count()==2 and e.is_valid(),"Actual V2 template missing")
 await upgrade_outer(e,6);p=await validate(g,e)
 check(e.model.config.version==4,"Explicit V4 format conversion")
 e.select_tab(2,false);await process_frame;await sidebar_click(e,named_button(e.sidebar_items,"Objectives & triggers…"))
 var panel=e.trigger_panel;panel.toggle_json();await process_frame
 var legacy={"format":"age-of-nukes-scenario-triggers","version":2,"objectives":[{"id":"native_dwell","audience":0,"title":"Private civilian dwell"}],"triggers":[{"id":"phase","name":"Civilian phase","when":[{"kind":"timer","ticks":60}],"effects":[{"kind":"complete","objective":"native_dwell"}]}]}
 var legacy_reply=await canonical_trigger(g,e,panel,JSON.stringify(legacy))
 check(legacy_reply.get("ok",false) and panel.get_document().version==2 and panel.tabs.tab_count==2,"Actual legacy V2 trigger document rejected in V4")
 await button_click(named_button(panel,"Close"));p=await validate(g,e)
 var v4_hash=p.hash;var v4_doc=e.model.serialized().duplicate(true)
 await upgrade_outer(e,9);p=await validate(g,e)
 check(e.model.config.version==5 and e.model.config.triggers.version==2 and p.authoredRegions.is_empty(),"V5 outer upgrade must keep legacy trigger doc exact")
 var v5_legacy_hash=p.hash
 e.undo();p=await validate(g,e);check(p.hash==v4_hash and e.model.serialized()==v4_doc,"Exact V5 outer upgrade undo")
 e.redo();p=await validate(g,e);check(p.hash==v5_legacy_hash,"Exact V5 outer upgrade redo")
 e.select_tab(2,false);await process_frame;await sidebar_click(e,named_button(e.sidebar_items,"Objectives & triggers…"))
 panel=e.trigger_panel
 check(panel.regional_button.visible and panel.get_document().version==2 and panel.tabs.tab_count==2,"Imported legacy trigger must expose explicit conversion only")
 await button_click(panel.regional_button);await process_frame
 check(panel.regional() and panel.tabs.tab_count==3 and panel.document.regions.is_empty(),"Native explicit region enable")
 panel.undo();check(panel.document.version==2 and panel.tabs.tab_count==2,"Undo exact trigger format conversion")
 panel.redo();check(panel.document.version==3 and panel.tabs.tab_count==3,"Redo trigger version conversion")
 await panel_category(panel,2);await button_click(panel.add_button);await process_frame
 check(panel.document.regions.size()==1 and is_instance_valid(panel.region_picker) and panel.region_picker.texture!=null,"Actual map-backed named region picker unavailable")
 await button_click(panel.area_set);await process_frame
 var picker=panel.region_picker
 await drag(picker,picker.tile_at(picker.point_at(Vector2i(41,44))),Vector2i(44,47))
 # Parent drag helper is for editor canvases with the same point_at API.
 check(panel.document.regions[0].x==41 and panel.document.regions[0].y==44 and panel.document.regions[0].width==4 and panel.document.regions[0].height==4,"Actual native picker rectangle mismatch")
 await native_line(panel,"RegionId","yard");await native_line(panel,"RegionName","Town yard")
 await panel_category(panel,1);await native_kind(panel,"civilianRegion")
 check(panel.document.triggers[0].when[0].region=="yard","Named region picker default reference mismatch")
 var amount=panel.find_child("RegionThreshold",true,false);var hold=panel.find_child("RegionDwellTicks",true,false)
 check(is_instance_valid(amount) and is_instance_valid(hold),"Native dwell controls unavailable")
 amount.value=2;hold.value=10;await process_frame
 await panel_category(panel,2);await native_line(panel,"RegionId","market_yard")
 check(panel.document.triggers[0].when[0].region=="market_yard" and panel.remove_button.disabled,"Rename did not atomically update condition or referenced Delete remained active")
 var doc=panel.get_document();panel.delete_item();check(panel.get_document()==doc,"Referenced region deletion mutated draft")
 panel.undo();check(panel.document.triggers[0].when[0].region=="yard","Undo preserved old stable region ID");panel.redo();check(panel.get_document()==doc,"Redo region rename changed document")
 panel.toggle_json();await process_frame
 var bad=doc.duplicate(true);bad.regions[0].width=184
 var rejected=await canonical_trigger(g,e,panel,JSON.stringify(bad))
 check(not rejected.get("ok",false) and panel.get_document()==doc,"Invalid real region bounds changed native document")
 var verified=await canonical_trigger(g,e,panel,JSON.stringify(doc))
 check(verified.get("ok",false) and panel.get_document().version==3 and panel.get_validated_hash()==verified.hash,"Actual V5 trigger canonical validation failed")
 var latest={}
 for sent in g.sent:
  if sent.op=="scenario_triggers_validate":latest=sent
 check(latest.scenarioVersion==5 and latest.mapEdge==e.model.n,"Actual V5 native validation did not send version/actual edge")
 await button_click(named_button(panel,"Close"));p=await validate(g,e)
 check(p.authoredRegions==e.model.config.triggers.regions and p.authoredRegions.size()==1,"Actual canonical named region preview absent")
 e.select_tab(0,false);await process_frame;var brush_edit=run_for(p,1);e.brush_size=1;e.set_brush(brush_edit.brush);await drag(e.map_canvas,brush_edit.a,brush_edit.b);p=await validate(g,e)
 var model=e.model;var authored=model.serialized().duplicate(true);var history=model.past.duplicate(true);var digest=p.hash
 var media=OS.get_environment("AON_QA_V5_MEDIA")
 var media_reports=[]
 if not media.is_empty():
  DirAccess.make_dir_recursive_absolute(media)
  var rendered=V5Preview.render(Marshalls.base64_to_raw(p.preview),int(p.n),p,authored,g.db.get("colors",[]))
  if not rendered.is_empty():rendered.image.save_png(media.path_join("actual-v5-map.png"))
 for seat in 2:
  e.select_tab(1,false);await process_frame;await choose(e.play_seat_picker,seat)
  var cursor=g.received.size();await button_click(e.play_button)
  check(await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"V5 actual selected seat init"),"V5 actual playtest launch")
  check(await until(func():return g.received.slice(cursor).any(func(v):return int(v.get("tick",-1))>=15 and v.has("scenarioObjectives")),"actual regional dwell snapshot"),"No actual region dwell report")
  var report={};var init={}
  for i in range(cursor,g.received.size()):
   var v=g.received[i]
   if v.has("init"):init=v
   if int(v.get("tick",-1))>=15 and v.has("scenarioObjectives"):report=v.scenarioObjectives;break
  check(init.get("scenarioVersion",0)==5 and init.get("scenarioHash","")==digest and int(init.get("seat",-1))==seat,"Actual V5 local selected-seat exact identity")
  if not media.is_empty():media_reports.append({"seat":seat,"report":report.duplicate(true)})
  check(report.get("version",0)==3 and not report.has("regions") and not report.has("regionHolds") and not report.has("holdTicks"),"Actual V5 report version/privacy")
  if seat==0:check(report.get("objectives",[]).any(func(o):return o.id=="native_dwell" and o.completedAt==10),"Actual own civilian dwell did not complete at tick10")
  else:check(report.get("objectives",[]).is_empty(),"Private regional objective leaked to other seat")
  check(g.desk.scenario_ui.current().get("objectives",[]).size()==(1 if seat==0 else 0),"Native scoped V5 objective HUD did not accept valid report")
  g.hold_pause_ack=true;g.menu();await process_frame;var back=named_button(g.ui,"Return to editor")
  if is_instance_valid(back):await return_during_pause_ack(g,back)
  else:check(false,"V5 Return button missing");g.end_match()
  check(await until(func():return g.page=="scenario" and g.scenario_editor==e,"V5 actual Return"),"V5 return lost editor")
  check(e.model==model and model.serialized()==authored and model.past==history and e.validated.hash==digest,"V5 return lost named region authoring history")
 if not media.is_empty():
  var evidence=FileAccess.open(media.path_join("actual-v5-evidence.json"),FileAccess.WRITE)
  if evidence:evidence.store_string(JSON.stringify({"hash":digest,"edge":int(p.n),"scenario":authored,"reports":media_reports},"  "));evidence.close()
 var out=OS.get_environment("AON_QA_EXPORT");var selfcontained=out.is_empty()
 if selfcontained:out=ProjectSettings.globalize_path("user://native-v5-region-result.json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==digest,"Exact V5 native export failed")
 print("Actual native V5 region file: ",out," SHA256 ",digest)
 check(g.profile==profile and g.profile_writes==0,"V5 authoring changed normal profile")
 g.queue_free();await process_frame;await process_frame
 if selfcontained and not failures:
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",out)
  var node=OS.get_environment("AON_QA_NODE")
  if node.is_empty():node="node"
  var report=[];var result=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(result==0,"Actual V5 native exported file peer roundtrip failed")
 if not failures:print("Pass: actual V5 explicit outer/trigger upgrades and undo, map-backed named region, reference rename/delete guard, authoritative dwell validation, private tick10 report and scoped HUD, exact local return/export and actual peers")
 quit(int(failures>0))
