extends "res://tools/scenario_native_tcp_qa.gd"
# V2 authoring via actual native controls/canvas and actual Node TCP runtime.
# Same presentation-only stubs as the V1 independent audit; no public relay.
class ReturnGame extends Game:
 var hold_pause_ack=false
 var pause_packets=[]
 func receive(p):
  if hold_pause_ack and p.has("tick") and p.get("pause",false):
   pause_packets.append(p)
   return
  super.receive(p)
 func release_pause():
  hold_pause_ack=false
  var packets=pause_packets.duplicate()
  pause_packets.clear()
  for p in packets:super.receive(p)

# A local pause request can acknowledge between the native mouse down/up.
# Hold only actual paused snapshots from the real bridge to force this race.
func return_during_pause_ack(g,b):
 var pt=b.get_global_rect().get_center()
 var motion=InputEventMouseMotion.new();motion.position=pt;motion.global_position=pt;root.push_input(motion,true);await process_frame
 var event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=pt;event.global_position=pt;event.pressed=true;root.push_input(event,true)
 await process_frame
 check(b.button_pressed and not g.state.pause,"Native Return press must precede actual pause acknowledgement")
 check(await until(func():return not g.pause_packets.is_empty(),"actual paused snapshot"),"No actual pause acknowledgement")
 g.release_pause()
 await process_frame
 check(g.state.pause and is_instance_valid(b) and b==named_button(g.ui,"Return to editor"),"Pause acknowledgement rebuilt pressed Return control")
 event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=pt;event.global_position=pt;event.pressed=false;root.push_input(event,true);await process_frame

func choose(picker,index):
 check(is_instance_valid(picker) and index>=0 and index<picker.item_count,"Unavailable native option")
 if is_instance_valid(picker) and index>=0 and index<picker.item_count:
  picker.select(index);picker.item_selected.emit(index)
 await process_frame
func named_button(root_node,label):
 for child in root_node.get_children():
  if child is Button and child.text==label:return child
  var found=named_button(child,label)
  if found:return found
 return null
func option_tooltip(root_node,prefix):
 for child in root_node.get_children():
  if child is OptionButton and child.tooltip_text.begins_with(prefix):return child
  var found=option_tooltip(child,prefix)
  if found:return found
 return null
func tile(e,p):await click(e.map_canvas.global_position+e.map_canvas.point_at(p))
func click_start_placement(e):
 var node=e.player_panel.place_start
 e.player_panel.scroll.ensure_control_visible(node);await process_frame
 e.sidebar.ensure_control_visible(node);await process_frame;await process_frame
 check(e.player_panel.scroll.get_global_rect().encloses(node.get_global_rect()) and e.sidebar.get_global_rect().encloses(node.get_global_rect()),"Actual Place on map control reachable through both scroll panels")
 await button_click(node)
func paint(e,kind,p,stock=1000):
 e.set_brush(kind);e.brush_size=1;e.stock=stock;await drag(e.map_canvas,p,p)
func expect_invalid(g,e,reason):
 e.preview_due=-1.;e.validate_now();var p=await packet(g,e.latest_preview)
 check(not p.get("ok",false) and reason.to_lower() in str(p.get("error","")).to_lower(),"Expected rejection: "+reason+" / "+str(p.get("error","")))
 check(not e.is_valid() and e.play_button.disabled,"Invalid draft became playable")
 return p
func place(e,g,layer,kind,seat,p):
 await choose(option_tooltip(e.sidebar_items,"Placement layer"),0 if layer=="site" else 1)
 var kinds=Draft.CIVILIAN_SITES if layer=="site" else Draft.CIVILIAN_UNITS
 await choose(option_tooltip(e.sidebar_items,"Civilian type"),kinds.find(kind))
 await choose(option_tooltip(e.sidebar_items,"Owner"),seat)
 await tile(e,p)
 var entries=e.model.sites if layer=="site" else e.model.units
 check(entries.get(p)==[seat,kind],"Native authored placement missing: "+str([layer,kind,seat,p]))
 return await validate(g,e)
func trigger_document():
 return {"format":"age-of-nukes-scenario-triggers","version":2,"objectives":[{"id":"arrival","audience":0,"title":"Private arrival"},{"id":"done","audience":"all","title":"Public task"}],"triggers":[{"id":"welcome","name":"Arrival","when":[{"kind":"start"}],"effects":[{"kind":"message","audience":0,"title":"Welcome","text":"Private note"},{"kind":"complete","objective":"arrival"},{"kind":"grant","seat":0,"resource":"food","amount":50}]},{"id":"later","name":"Later","when":[{"kind":"timer","ticks":5}],"effects":[{"kind":"complete","objective":"done"}]}]}
func canonical_trigger(g,e,panel,text):
 panel.json_edit.text=text;panel.json_edit.text_changed.emit()
 var before=g.sent.size();await button_click(panel.json_send)
 var id=0
 for i in range(before,g.sent.size()):
  if g.sent[i].op=="scenario_triggers_validate":id=int(g.sent[i].requestId)
 check(id>0,"Native JSON trigger validation did not route actual TCP")
 if not id:return {}
 return await packet(g,id)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=ReturnGame.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","V2 real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var old_profile=g.profile.duplicate(true)
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):check(false,"No actual scenario editor");g.queue_free();quit(1);return
 var p=await validate(g,e)
 # Explicit, undoable conversion of an existing V1 authored draft.
 var one=run_for(p,1)
 if one.is_empty():check(false,"No V1 legal edit");g.queue_free();quit(1);return
 await paint(e,one.brush,one.a);p=await validate(g,e);var v1_digest=p.hash
 await button_click(e.version_button);e.version_menu.id_pressed.emit(2);await process_frame
 e.confirmation.confirmed.emit();e.confirmation.hide();p=await validate(g,e)
 check(e.model.v2() and e.model.terrain.has(one.a),"Upgrade lost V1 authored terrain")
 e.undo();p=await validate(g,e);check(not e.model.v2() and p.hash==v1_digest,"Undo upgrade did not restore exact V1 file")
 e.redo();p=await validate(g,e);check(e.model.v2(),"Redo upgrade failed")
 # Generated removal is authoritative, not a paint-over of protected sites.
 var mask=Marshalls.base64_to_raw(p.removalMask);var removed=Vector2i(-1,-1)
 for i in mask.size():
  if mask[i]>=1 and mask[i]<=3:removed=Vector2i(i%e.model.n,i/e.model.n);break
 if removed.x<0:check(false,"No real generated resource removal tile");g.queue_free();quit(1);return
 var kind=Draft.RESOURCES[int(mask[removed.x+removed.y*e.model.n])-1]
 await paint(e,"remove",removed);p=await validate(g,e)
 check(e.model.removals.get(removed)==kind and int(Marshalls.base64_to_raw(p.removalMask)[removed.x+removed.y*e.model.n])==0,"Native remove brush did not remove actual neutral node")
 await paint(e,"land",removed);p=await validate(g,e);await paint(e,"steel",removed,333);p=await validate(g,e)
 check(p.nodes.any(func(n):return int(n[0])==removed.x and int(n[1])==removed.y and int(n[2])==2 and int(n[3])==333),"Native replacement did not reach real generated World")
 # New V2 authored blank city: use the real panel settings and player controls.
 await button_click(e.version_button);e.version_menu.id_pressed.emit(3);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 p=await validate(g,e);check(e.model.v2() and e.model.removals.is_empty(),"New V2 retained old generated removal")
 e.name_box.text="Native V2 civic workshop";e.name_box.text_changed.emit(e.name_box.text)
 await button_click(e.map_button);await process_frame
 await choose(e.map_setup_panel.kind,1);await choose(e.map_setup_panel.opening,1)
 p=await validate(g,e);check(e.model.config.template.kind=="blank" and e.model.config.template.opening=="minimal" and p.nodes.is_empty(),"Actual blank minimal selection failed")
 var before=p.duplicate(true)
 e.map_setup_panel.fair.set_pressed_no_signal(true);e.map_setup_panel.fair.toggled.emit(true)
 await expect_invalid(g,e,"Fair starts");e.map_setup_panel.fair.set_pressed_no_signal(false);e.map_setup_panel.fair.toggled.emit(false);p=await validate(g,e)
 e.map_setup_panel.tabs.current_tab=1;await process_frame
 e.map_setup_panel.desc.text="Two custom civic settlements beside a lake.";e.map_setup_panel.desc.text_changed.emit();e.map_setup_panel.desc_apply.pressed.emit()
 e.map_setup_panel.tag_input.text="workshop";e.map_setup_panel.tag_input.text_changed.emit("workshop");e.map_setup_panel.tag_add.pressed.emit();p=await validate(g,e)
 check(JSON.parse_string(p.canonical).description=="Two custom civic settlements beside a lake." and JSON.parse_string(p.canonical).tags==["workshop"],"Native metadata not canonicalized")
 await button_click(e.tabs[1]);await process_frame
 await choose(e.player_panel.human_picker,1);p=await validate(g,e)
 check(e.human_count()==2,"V2 did not select two actual human seats")
 for i in 2:
  await choose(e.player_panel.seat_picker,i)
  await process_frame
  await click_start_placement(e)
  check(not e.start_placing.is_empty(),"Place on map did not initiate native click")
  var at=Vector2i(40,40) if i==0 else Vector2i(140,140)
  await tile(e,at);p=await validate(g,e)
  check(Vector2i(int(e.model.config.seats[i].start[0]),int(e.model.config.seats[i].start[1]))==at and Vector2i(int(p.bases[i][0]),int(p.bases[i][1]))==at,"Custom HQ start not authoritative")
 await button_click(e.tabs[0]);await process_frame
 # Place a small authored water basin and both cities' civilian resources.
 e.set_brush("water");e.brush_size=7;await drag(e.map_canvas,Vector2i(75,73),Vector2i(79,73));p=await validate(g,e)
 var resources=[[48,48,"food",180],[32,48,"timber",300],[48,40,"steel",500],[65,65,"oil",2000],[148,148,"food",180],[132,148,"timber",300],[148,140,"steel",500]]
 for r in resources:
  await paint(e,r[2],Vector2i(r[0],r[1]),r[3]);p=await validate(g,e)
 check(p.oilFields.any(func(o):return int(o[0])==65 and int(o[1])==65 and int(o[2])==2000),"Actual authored oil reserve missing")
 await button_click(e.objects_button);await process_frame
 p=await place(e,g,"site","home",0,Vector2i(34,36));p=await place(e,g,"site","farm",0,Vector2i(48,37));p=await place(e,g,"site","road",0,Vector2i(56,56));p=await place(e,g,"site","home",1,Vector2i(134,136))
 p=await place(e,g,"unit","worker",0,Vector2i(42,45));p=await place(e,g,"unit","worker",1,Vector2i(142,145));p=await place(e,g,"unit","fishing",0,Vector2i(75,73))
 check(p.authoredSites.size()==4 and p.authoredUnits.size()==3,"Actual native civilian assets preview missing")
 # A worker on authored shallow water is a normal editable invalid draft.
 await choose(option_tooltip(e.sidebar_items,"Civilian type"),Draft.CIVILIAN_UNITS.find("worker"))
 await tile(e,Vector2i(76,74));await expect_invalid(g,e,"cannot occupy");e.undo();p=await validate(g,e)
 # Real trigger JSON validation (strict duplicate handling and confirmed source
 # canonicalization) followed by attachment to the portable scenario document.
 await button_click(e.trigger_button)
 await process_frame
 var panel=e.trigger_panel
 if not is_instance_valid(panel):check(false,"Trigger editor failed to mount");g.queue_free();quit(1);return
 await button_click(panel.json_button)
 var raw=JSON.stringify(trigger_document())
 var rejected=await canonical_trigger(g,e,panel,raw.replace('"version":2','"version":2,"version":2'))
 check(not rejected.get("ok",false),"Duplicate raw trigger JSON accepted")
 panel.json_edit.text=raw.replace("Private arrival","Stale arrival");panel.json_edit.text_changed.emit();panel.request_validation()
 var old_id=int(g.sent.back().requestId);g.hold_ids[old_id]=true
 check(await until(func():return g.held.has(old_id),"held real trigger validation"),"No actual old trigger result")
 var good=await canonical_trigger(g,e,panel,raw)
 g.release(old_id);await process_frame
 check(panel.get_document().objectives[0].title=="Private arrival","Stale actual trigger result overwrote newer validated document")
 check(good.get("ok",false) and panel.get_validated_hash()==good.get("hash"),"Actual trigger engine did not validate/apply canonical document")
 await button_click(named_button(panel,"Close"));p=await validate(g,e)
 check(e.model.config.triggers is Dictionary and p.canonical.contains('"arrival"'),"Validated trigger document not attached to canonical scenario")
 var out=OS.get_environment("AON_QA_EXPORT")
 if out.is_empty():out=ProjectSettings.globalize_path("user://native-authored-v2-scenario.json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==p.hash,"Native exact V2 export failed")
 print("Actual V2 authored file: ",out," SHA256 ",p.hash)
 save_preview(OS.get_environment("AON_QA_CAPTURE_JSON"),before,p)
 # Actual Playtest as each human seat; owner-only objectives stay private.
 e.select_tab(1);await process_frame
 var model=e.model;var data=model.serialized().duplicate(true);var history=model.past.duplicate(true);var digest=p.hash
 for seat in 2:
  await choose(e.play_seat_picker,seat)
  var cursor=g.received.size();await button_click(e.play_button)
  check(await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"V2 actual selected-seat init"),"Actual V2 init failed")
  check(await until(func():return g.received.slice(cursor).any(func(v):return int(v.get("tick",-1))>=5 and v.has("scenarioObjectives")),"V2 actual objective report"),"Missing actual objective snapshot")
  var init={};var report={}
  for i in range(cursor,g.received.size()):
   var v=g.received[i]
   if v.has("init"):init=v
   if int(v.get("tick",-1))>=5 and v.has("scenarioObjectives"):report=v.scenarioObjectives;break
  check(init.get("scenarioVersion",0)==2 and init.get("scenarioHash","")==digest and int(init.get("seat",-1))==seat and init.get("terrain","")==p.preview,"Local V2 exact selected-seat init mismatch")
  check(report.get("objectives",[]).any(func(o):return o.id=="arrival")==(seat==0),"Private objective leaked/disappeared in native selected-seat play")
  check(report.get("objectives",[]).any(func(o):return o.id=="done" and o.completedAt==5),"Public timed objective not executed")
  g.hold_pause_ack=true;g.menu();await process_frame;var b=named_button(g.ui,"Return to editor")
  if is_instance_valid(b):await return_during_pause_ack(g,b)
  else:check(false,"Missing actual Return to editor button");g.end_match()
  check(await until(func():return g.page=="scenario" and g.scenario_editor==e,"V2 return to exact editor"),"V2 returned to different editor")
  check(e.model==model and model.serialized()==data and model.past==history and e.validated.hash==digest,"V2 return lost authored city/trigger history")
 check(g.profile==old_profile and g.profile_writes==0,"V2 workflow overwrote normal setup profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native V2 upgrade/undo, generated removal, blank map, fixed starts, civilian assets, trigger validation, exact file and selected-seat private objective/return")
 quit(int(failures>0))
