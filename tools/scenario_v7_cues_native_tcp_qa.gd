extends "res://tools/scenario_v7_trigger_flow_native_tcp_qa.gd"
const CuePresentation=preload("res://scenario_cues_ui.gd")
class CueGame extends Game:
 var reject_preference=false
 func save_profile():
  profile_writes+=1
  return ERR_CANT_CREATE if reject_preference else OK
var cue_export=""
func flow_choice(p,key,value):
 var field=p.find_child(key,true,false);check(is_instance_valid(field),"Actual cue choice missing "+key)
 if not is_instance_valid(field):return
 p.detail_scroll.ensure_control_visible(field);await process_frame
 var index=-1
 for i in field.item_count:
  var item=field.get_item_metadata(i)
  if typeof(item)==typeof(value) and item==value:index=i;break
  if (item is int or item is float) and (value is int or value is float) and float(item)==float(value):index=i;break
 check(index>=0,"Actual typed cue option missing "+key+" "+str(value))
 if index>=0:await choose(field,index)
func cue_fixture(base):
 var d=flow_fixture(base);d.rules.reveal=0
 var row=d.units.filter(func(u):return int(u[0])==0 and u[1]=="worker")[0]
 d.triggers.regions=[{"id":"yard","name":"Town yard","x":int(row[2]),"y":int(row[3]),"width":1,"height":1}]
 return d
func cue_case(g,e,base,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
 var initial=await import_workbench(g,e,cue_fixture(base))
 if not initial.get("ok",false):return false
 var parent=e.model.serialized().duplicate(true)
 var p=await open_workbench(e);await button_click(p.flow_button);await process_frame
 await workbench_tab(p,1);await workbench_trigger(p,0);await workbench_row(p,"effects",0)
 await flow_choice(p,"EntryKind","showCue");await flow_text(p,"CueTitle","Welcome to your town")
 await flow_text(p,"CueText","Begin with your own civilian settlement.");await flow_number(p,"CueDuration",80)
 await flow_choice(p,"CueRegion","yard")
 var authored=p.get_document()
 check(authored.triggers[0].effects[0]=={"kind":"showCue","audience":"all","title":"Welcome to your town","text":"Begin with your own civilian settlement.","durationTicks":80,"region":"yard"},"Actual native cue typed effect mismatch")
 layout_check(p,dims)
 if renderer_expected and dims.x==1920:
  var prior=p.get_document();var history=p.undo_stack.duplicate(true)
  await workbench_tab(p,2);await workbench_trigger(p,0);await button_click(p.area_go)
  await workbench_tab(p,1);await workbench_trigger(p,0);await workbench_row(p,"effects",0)
  if p.region_picker.is_rendered():await until(func():return p.region_picker.world_view.pending_ids.is_empty(),"actual focused tutorial work area")
  check(p.get_document()==prior and p.undo_stack==history,"Tutorial camera focus mutated scenario")
  await capture_workbench(p,dims,"Future-V7-Tutorial-Cue")
 await button_click(p.add_effect_button);await flow_choice(p,"EntryKind","showCue")
 await flow_choice(p,"CueAudience",0);await flow_text(p,"CueTitle","Private setup");await flow_text(p,"CueText","This cue is only for your seat.")
 await flow_number(p,"CueDuration",50)
 var second=p.get_document()
 check(second.triggers[0].effects[1].audience==0 and second.triggers[0].effects[1].region==null,"Private cue or optional no-camera link mismatch")
 if renderer_expected and dims.x==1920:await capture_workbench(p,dims,"Future-V7-Private-Cue")
 await workbench_tab(p,2);await workbench_trigger(p,0)
 await flow_text(p,"RegionId","town")
 var renamed=p.get_document();check(renamed.triggers[0].effects[0].region=="town" and renamed.regions[0].id=="town","Cue region rename did not preserve reference")
 check(p.remove_button.disabled,"Referenced cue region delete not disabled")
 var before=p.undo_stack.duplicate(true);p.delete_item();check(p.get_document()==renamed and p.undo_stack==before,"Stale region delete removed cue reference")
 await button_click(p.undo_button);check(p.get_document().triggers[0].effects[0].region=="yard","Cue region Undo failed")
 await button_click(p.redo_button);check(p.get_document()==renamed,"Cue region Redo failed")
 # Move the public cue last so it is the newest active simultaneous cue;
 # authored order must be exact and no new action happens during editing.
 await workbench_tab(p,1);await workbench_trigger(p,0);await workbench_row(p,"effects",0);await button_click(p.entry_down_button)
 var ordered=p.get_document()
 check(ordered.triggers[0].effects[1].title=="Welcome to your town","Cue authored order failed")
 await button_click(p.json_button);var sent=g.sent.size();p.json_send.pressed.emit()
 var held=last_request(g,"scenario_triggers_validate",sent);g.hold_ids[held]=true
 if not await until(func():return g.held.has(held),"actual held tutorial JSON"):return false
 p.json_edit.text=p.json_edit.text+" ";g.release(held);await process_frame
 check(p.get_document()==ordered and p.get_validated_hash()=="" and p.json_mode,"Stale cue JSON changed form")
 p._reset_json();sent=g.sent.size();await button_click(p.json_send)
 var canonical=await packet(g,last_request(g,"scenario_triggers_validate",sent))
 if not canonical.get("ok",false):check(false,"Native cue canonical rejected");return false
 check(await until(func():return p.get_validated_hash()==canonical.hash and not p.json_mode,"actual accepted cue canonical"),"Cue canonical scope failed")
 check(e.model.serialized()==parent,"Cue form mutated parent before close")
 var exact=p.get_document();await button_click(named_button(p,"Close"));var final=await validate(g,e)
 if not final.get("ok",false):return false
 check(JSON.parse_string(final.canonical).triggers==exact and not e.host_button.disabled,"Actual V7 tutorial cue canonical and validated Host availability")
 var cmp_id=e.send_packet("scenario_compare","qa_cue_compare",{"before":initial.canonical,"after":final.canonical,"expectedBeforeHash":initial.hash,"expectedAfterHash":final.hash},e.model.revision)
 var cmp=await packet(g,cmp_id);check(cmp.get("ok",false) and cmp.report.summary.triggerChanges>=1 and cmp.report.summary.regionChanges>=1,"Actual cue compare omitted changed refs")
 var path=ProjectSettings.globalize_path("user://native-v7-cue-"+str(dims.x)+".json")
 check(e.write_file(path) and FileAccess.get_sha256(path)==final.hash,"Native cue exact export failed")
 e.import_text(FileAccess.get_file_as_string(path),final.hash);var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and imported.hash==final.hash and e.validated.hash==final.hash,"Native cue exact import failed")
 if dims.x==1920:cue_export=path
 else:DirAccess.remove_absolute(path)
 if not failures:print("Pass: actual V7 cue typed authoring, audience/duration/region/rename/Undo/stale/compare/export ",dims," rendered=",renderer_expected)
 return not failures
func lifecycle(g,e,dims):
 var digest=e.validated.hash;var old=e.model.serialized().duplicate(true);var art=g.vis;g.vis=Art.new();var received_start=g.received.size()
 g.scenario_cue_banners=true;g.scenario_cue_links=true;e.playtest(false)
 if not await until(func():return g.page=="game" and g.session.get("scenarioHash","")==digest,"actual V7 tutorial Playtest"):return false
 check(g.session.get("scenarioCueResume")==false,"Fresh V7 cue local init flag absent")
 var controller=g.desk.scenario_ui.cue_presenter
 if not await until(func():return not controller.active().is_empty(),"actual new tutorial cue on current packet"):return false
 var entry=controller.active()
 check(entry.title=="Welcome to your town" and entry.target!=null and controller.records.size()==2,"Actual timed latest cue or visible own target missing")
 var seen=entry.id;var scope=controller.scope.duplicate();var stamp=controller.accepted_tick;var sequence=controller.receipt
 var initial_focus=g.focus;check(initial_focus.distance_to(Vector2(g.session.center[0],g.session.center[1])+Vector2(1.8,1.8))<.001,"Cue automatically moved initial camera")
 var initial_zoom=g.zoom;var initial_selection=g.selected.duplicate();var sent=g.sent.size()
 # Real current packet parser rejects foreign seat and malformed target.
 var malformed=g.state.duplicate(true);malformed.scenarioObjectiveSeat=1
 check(CuePresentation.read(malformed,0,g.session.players.size(),g.vis.mapn,7).is_empty(),"Foreign cue seat accepted")
 malformed=g.state.duplicate(true);malformed.scenarioObjectives.cues[0].target=[.2,.5]
 check(CuePresentation.read(malformed,0,g.session.players.size(),g.vis.mapn,7).is_empty(),"Malformed camera coordinate accepted")
 g.place="home";check(not controller.view_area(seen,stamp,scope,sequence) and g.focus==initial_focus,"Placement cue view should be disabled");g.place=""
 g.showing_menu=true;check(not controller.view_area(seen,stamp,scope,sequence) and g.focus==initial_focus,"Menu cue view should be disabled");g.showing_menu=false
 g.session.watch=true;check(not controller.view_area(seen,stamp,scope,sequence) and g.focus==initial_focus,"Watch cue camera should be disabled");g.session.watch=false
 var im=g.vis.visibility;var raw=im.get_data();var cell=Vector2i(Vector2(float(entry.target[0]),float(entry.target[1])))
 check(im.get_pixelv(cell).r>=.999,"Actual cue target appeared through fog")
 # Adversarial local fog changes must fail closed without a camera action.
 var color=im.get_pixelv(cell);im.set_pixelv(cell,Color.BLACK)
 check(not controller.view_area(seen,stamp,scope,sequence) and g.focus==initial_focus,"Hidden local cue target moved camera")
 im.set_pixelv(cell,color)
 check(im.get_data()==raw,"Fixture local fog cleanup failed")
 g.reject_preference=true;check(not g.set_scenario_cue_preference("links",false) and g.scenario_cue_links,"Rejected local profile writer did not roll back")
 g.reject_preference=false;check(g.set_scenario_cue_preference("links",false) and not g.scenario_cue_links,"Actual local camera-link preference didn't persist")
 check(not controller.view_area(seen,stamp,scope,sequence) and g.focus==initial_focus,"Disabled camera links still moved camera")
 check(g.set_scenario_cue_preference("links",true),"Enable camera links failed")
 if not await until(func():return controller.receipt>sequence,"new authoritative tutorial snapshot"):return false
 check(not controller.view_area(seen,stamp,scope,sequence) and g.focus==initial_focus,"Stale cue receipt moved camera")
 entry=controller.active();check(not entry.is_empty() and entry.id==seen,"Actual cue active occurrence changed on duplicate snapshot")
 if renderer_expected and DisplayServer.get_name()!="headless":
  var painter=func():controller.banner()
  g.hud.draw.connect(painter)
  for attempt in 4:
   g.hud.queue_redraw();await process_frame;await RenderingServer.frame_post_draw
   check(controller.hit_regions.size()==2,"Actual graphical tutorial banner View area/Dismiss missing")
   if controller.hit_regions.size()==2:
    var link=controller.hit_regions[1][0].get_center();var click_event=InputEventMouseButton.new();click_event.button_index=MOUSE_BUTTON_LEFT;click_event.position=link;click_event.pressed=true
    check(g.desk.mouse(click_event),"Actual cue link press not consumed");click_event.pressed=false;check(g.desk.mouse(click_event),"Actual cue link release leaked to field")
   if g.focus!=initial_focus:break
  g.hud.draw.disconnect(painter)
 else:check(controller.view_area(seen,controller.accepted_tick,controller.scope.duplicate(),controller.receipt),"Explicit current visible tutorial View area failed")
 var expected=Vector2(float(entry.target[0]),float(entry.target[1]))+g.watch.offset()
 check(g.focus.distance_to(expected)<.001 and g.zoom==initial_zoom and g.selected==initial_selection and g.sent.size()==sent,"Explicit local camera cue altered zoom/selection or sent command")
 check(g.vis.visibility.get_pixelv(cell).r>=.999,"Cue camera action altered authoritative fog")
 # Actual Objectives desk navigation, same seat-scoped cue history and local preferences.
 var ui=g.desk.scenario_ui;g.desk.toggle("scenario_objectives")
 var key=InputEventKey.new();key.keycode=KEY_4;key.pressed=true;check(g.desk.key(key) and ui.tab==3,"Actual tutorial cue history tab unavailable")
 ui._layout(Rect2(0,0,minf(884.,dims.x-68.),minf(310.,dims.y-226.)))
 var history_rows=[]
 for rows in ui.layout_pages:history_rows.append_array(rows)
 check(history_rows.size()==2 and history_rows.all(func(row):return not row.cue_id.is_empty()),"Actual cue history omitted authorized rows")
 if renderer_expected and DisplayServer.get_name()!="headless":
  var history_painter=func():g.desk.regions.clear();ui.panel()
  g.hud.draw.connect(history_painter);g.hud.queue_redraw();await process_frame;await RenderingServer.frame_post_draw
  check(g.desk.regions.any(func(r):return r[1]==["scenario_cue_pref","banners"]) and g.desk.regions.any(func(r):return r[1]==["scenario_cue_pref","links"]),"Actual graphical cue-history preference controls missing")
  g.hud.draw.disconnect(history_painter)
 g.desk.toggle("scenario_objectives")
 check(g.desk.page=="" and g.selected==initial_selection and g.sent.size()==sent,"Cue history navigation sent a field order or changed selection")
 # Actual received opening packets drive an independent presentation clock
 # for expiry, without reviving the dismissed live controller.
 var early=CuePresentation.new(g);g.session.scenarioCueResume=true
 for packet in g.received.slice(received_start):
  if not packet.get("scenarioObjectives",{}).get("cues",[]).is_empty():early.receive(packet,{});break
 check(early.active_id.is_empty(),"Resume metadata did not suppress first previously-fired cue")
 early.receive(g.state,{})
 check(early.active().is_empty(),"Resume metadata resurrected previous cue occurrence")
 g.session.scenarioCueResume=false
 var expiry=CuePresentation.new(g)
 for packet in g.received.slice(received_start):
  if packet.has("scenarioObjectives"):expiry.receive(packet,{})
 expiry.receive(g.state,{})
 check(not expiry.active().is_empty(),"Actual independently received active tutorial unavailable")
 check(controller.dismiss(seen,controller.accepted_tick,controller.scope.duplicate(),controller.receipt) and controller.active().is_empty(),"Explicit dismiss did not suppress cue")
 # Local caption preference/dismiss suppress only current occurrence.
 check(g.set_scenario_cue_preference("banners",false) and controller.active().is_empty(),"Local hide banner failed")
 controller.preference("banners")
 check(g.scenario_cue_banners and controller.active().is_empty(),"Re-enable resurrected dismissed old cue")
 var fresh=CuePresentation.new(g);fresh.receive(g.state,{})
 if int(g.state.tick)>5:check(fresh.active().is_empty(),"Late initial report resurrected old cue")
 # Actual game time expiry, no new packets sent by local preferences.
 if not await until(func():return int(g.state.get("tick",0))>=int(entry.tick)+int(entry.durationTicks),"actual tutorial expiry",20.):return false
 expiry.receive(g.state,{})
 check(expiry.active().is_empty() and controller.active().is_empty() and g.sent.size()==sent,"Expired banner resurrected or local action emitted game packet")
 var late=CuePresentation.new(g);late.receive(g.state,{})
 check(late.active().is_empty() and late.records.size()==2,"Rejoin/late history should remain, never auto-show old cue")
 var corrected=g.state.duplicate(true);corrected.correction={};late.receive(corrected,g.state);late.receive(g.state,g.state)
 check(late.active().is_empty(),"Correction resurrected tutorial")
 check(g.can_return_to_scenario_editor(),"Actual V7 tutorial Return unavailable")
 if g.can_return_to_scenario_editor():g.leave();await process_frame;await process_frame
 check(g.scenario_editor==e and e.validated.hash==digest and e.model.serialized()==old,"Tutorial Return lost exact scenario")
 g.vis=art
 if not failures:print("Pass: actual V7 tutorial cue visibility/explicit camera/no packets/rollback/expiry/late and correction/Return ",dims)
 return not failures
func run():
 renderer_expected=wants_real_renderer()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=CueGame.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual V7 cue bridge"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 if renderer_expected:g.vis=Renderer.new(g.world);g.vis.configure_models();g.db=g.vis.db
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 await button_click(e.version_button);e.version_menu.id_pressed.emit(13);await process_frame
 e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 var upgraded=await validate(g,e);check(upgraded.get("ok",false) and int(e.model.config.version)==7,"Actual V7 cue upgrade unavailable")
 var request=e.send_packet("scenario_template","qa_tutorial_fixture",{"id":"balanced-two-townships"},e.model.revision)
 var p=await packet(g,request)
 if not p.get("ok",false):check(false,"Actual neutral template unavailable");g.queue_free();quit(1);return
 var base=JSON.parse_string(p.canonical)
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  if not await cue_case(g,e,base,dims) or not await lifecycle(g,e,dims):check(false,"Actual cue case failed "+str(dims));g.queue_free();await process_frame;quit(1);return
 g.queue_free();await process_frame;await process_frame
 if not failures and not cue_export.is_empty():
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",cue_export);OS.set_environment("AON_SCENARIO_V7_QA","0");OS.set_environment("AON_SCENARIO_V6_QA","0")
  var output=[];var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
  var result=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],output,true)
  for line in output:print(line)
  check(result==0,"Actual native cue exported-file isolated peer roundtrip failed")
  for k in ["AON_SCENARIO_CASE","AON_SCENARIO_AUTHORED_FILE","AON_SCENARIO_V7_QA","AON_SCENARIO_V6_QA"]:OS.unset_environment(k)
 if not cue_export.is_empty() and FileAccess.file_exists(cue_export):DirAccess.remove_absolute(cue_export)
 if not failures:print("Pass: actual V7 tutorial cue authoring and runtime at three sizes, exact portable peer roundtrip")
 quit(int(failures>0))
