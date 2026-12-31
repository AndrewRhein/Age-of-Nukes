extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Actual native configurable starter controls, exact authoritative preview and
# whole-document adoption, followed by two actual private loopback peers.
func set_choice(panel,key,value):
 var option=panel.controls.get(key)
 var index=-1
 if option is OptionButton:
  for i in option.item_count:
   if panel.same(option.get_item_metadata(i),value):index=i;break
 check(index>=0,"Unavailable template parameter "+key)
 if index>=0:await choose(option,index)
func set_number(panel,key,value):
 var control=panel.controls.get(key)
 check(control is SpinBox,"Missing native whole-number setting "+key)
 if control is SpinBox:control.value=value;await process_frame
func option_request(g,tp):
 var start=g.sent.size();await button_click(tp.settings_button)
 return last_request(g,"scenario_template_options",start)
func preview_request(g,tp,op):
 var start=g.sent.size();await button_click(tp.verify_button)
 return last_request(g,op,start)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual configurable template TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 await validate(g,e)
 e.name_box.text="Keep this unsaved scenario";e.name_box.text_changed.emit(e.name_box.text);var original_packet=await validate(g,e)
 var original=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true)
 var backend_home=ProjectSettings.globalize_path("user://scenario-native-tcp-home")
 var before_disk=disk_tree(backend_home);var local_library=disk_tree(ProjectSettings.globalize_path("user://scenarios"))
 e.select_workspace("tools",false);await process_frame
 await button_click(named_button(e.sidebar_items,"Quick-start templates…"))
 if not await until(func():return is_instance_valid(e.template_panel) and e.template_panel.catalog.size()==7,"actual configurable catalog"):g.queue_free();quit(1);return
 var tp=e.template_panel
 await template_select(tp,"blank-city-canvas")
 var start=g.sent.size();tp.settings_button.pressed.emit()
 var held=last_request(g,"scenario_template_options",start);g.hold_ids[held]=true
 check(await until(func():return g.held.has(held),"held actual options reply"),"No actual held options reply")
 await button_click(tp.settings_button);await template_select(tp,"coastal-logistics")
 var fixed=await packet(g,await option_request(g,tp))
 check(fixed.get("ok",false) and not fixed.configurable and tp.parameter_panel.ready_descriptor and tp.parameter_panel.controls.is_empty() and not tp.verify_button.disabled,"Curated fixed template offered unsupported configuration")
 g.release(held);await process_frame
 check(not tp.parameter_panel.configurable and tp.parameter_panel.controls.is_empty() and tp.choice=="coastal-logistics","Delayed options reply changed active fixed template")
 var curated=await packet(g,await preview_request(g,tp,"scenario_template"))
 check(curated.get("ok",false) and curated.id=="coastal-logistics","Fixed original preview failed")
 await button_click(tp.settings_button);await template_select(tp,"four-river-crossings")
 var default=await packet(g,await preview_request(g,tp,"scenario_template"))
 check(default.get("ok",false),"Original river template unavailable")
 var options=await packet(g,await option_request(g,tp));var f=tp.parameter_panel
 check(options.get("ok",false) and f.configurable and f.controls.size()==6 and not f.controls.has("map") and not f.controls.has("layout"),"River exposed unsupported options or missing actual field")
 var default_config=await packet(g,await preview_request(g,tp,"scenario_template_configure"))
 check(default_config.get("ok",false) and default_config.hash==default.hash and default_config.canonical==default.canonical and not tp.use_button.disabled,"Default configuration changed original exact bytes")
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080),Vector2i(1024,600)]:
  root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
  check(Rect2(Vector2.ZERO,Vector2(dims)).encloses(tp.panel.get_global_rect()) and tp.panel.get_global_rect().encloses(tp.verify_button.get_global_rect()) and tp.panel.get_global_rect().encloses(f.scroll.get_global_rect()),"Native template form overflow "+str(dims))
  f.scroll.ensure_control_visible(f.controls.startWorkers);await process_frame
  check(f.controls.startWorkers.get_global_rect().intersects(f.scroll.get_global_rect()),"Last scroll field unreachable "+str(dims))
 await set_choice(f,"size","medium");await set_number(f,"seatCount",12)
 check(f.values.humanCount==12,"Unspecified humans did not visibly follow seats")
 await set_number(f,"humanCount",11);await set_number(f,"seatCount",4)
 check(f.values.humanCount==11 and tp.verify_button.disabled and tp.use_button.disabled,"Explicit humans were silently clamped or impossible setup accepted")
 await set_number(f,"seatCount",12);await set_number(f,"humanCount",2);await set_number(f,"seed",0)
 await set_choice(f,"resourceStock","rich");await set_choice(f,"startWorkers",12)
 check(f.parameters()=={"size":"medium","seatCount":12,"humanCount":2,"seed":0,"resourceStock":"rich","startWorkers":12},"Exact native parameter values mismatch")
 check(tp.use_button.disabled and e.model.serialized()==original and e.model.past==history,"Settings changes applied draft or retained stale candidate")
 start=g.sent.size();tp.verify_button.pressed.emit();held=last_request(g,"scenario_template_configure",start);g.hold_ids[held]=true
 check(await until(func():return g.held.has(held),"held actual configured response"),"No held configured preview")
 await set_number(f,"seed",1)
 var alternate=await packet(g,await preview_request(g,tp,"scenario_template_configure"))
 check(alternate.get("ok",false) and alternate.parameters.seed==1 and not tp.use_button.disabled,"Actual changed seed preview failed")
 g.release(held);await process_frame
 check(e.template_candidate.get("packet",{}).get("hash","")==alternate.hash and f.values.seed==1,"Stale configured output replaced newer preview")
 await set_number(f,"seed",0)
 var result=await packet(g,await preview_request(g,tp,"scenario_template_configure"))
 check(result.get("ok",false) and result.hash!=alternate.hash and result.parameters.seed==0 and result.baseTemplateHash==default.hash,"Actual explicit zero seed identity or original hash wrong")
 check(result.authoredSites.size()==12 and result.authoredUnits.size()==144 and result.fairness.warnings.is_empty() and not tp.preview_data.is_empty() and not tp.use_button.disabled,"Actual configured opening/fairness/map markers missing")
 check(e.model.serialized()==original and e.model.past==history and disk_tree(backend_home)==before_disk and disk_tree(ProjectSettings.globalize_path("user://scenarios"))==local_library,"Configuration preview mutated or persisted data")
 # Reset is in the separate modal, never the draft. Reapply saved parameters.
 await button_click(f.reset_button)
 check(options.defaults.keys().all(func(k):return f.parameters().has(k) and f.same(f.parameters()[k],options.defaults[k])) and tp.use_button.disabled,"Reset to exact original settings failed: "+str(f.parameters()))
 var reset_actual=await packet(g,await preview_request(g,tp,"scenario_template_configure"))
 check(reset_actual.get("hash","")==default.hash,"Reset preview did not restore exact original canonical bytes")
 await set_choice(f,"size","medium");await set_number(f,"seatCount",12);await set_number(f,"humanCount",2);await set_number(f,"seed",0);await set_choice(f,"resourceStock","rich");await set_choice(f,"startWorkers",12)
 var restored=await packet(g,await preview_request(g,tp,"scenario_template_configure"))
 check(restored.get("hash","")==result.hash,"Same configured settings did not regenerate identical file")
 await button_click(tp.use_button)
 check(e.confirmation.visible and e.model.serialized()==original,"Dirty replacement did not confirm")
 e.confirmation.hide();e.confirmation.canceled.emit();await process_frame
 check(e.model.serialized()==original and e.model.past==history and is_instance_valid(e.template_panel),"Cancel affected current draft")
 await button_click(tp.use_button);e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame;await process_frame
 check(not is_instance_valid(e.template_panel) and e.validated.hash==result.hash and e.model.config.version==3 and e.human_count()==2 and e.model.past.size()==history.size()+1 and e.model.past.back().kind=="document","Configured template not one exact whole-document edit")
 var configured=e.model.serialized().duplicate(true)
 e.undo();var p=await validate(g,e)
 check(p.hash==original_packet.hash and e.model.serialized()==original and e.model.past==history,"Configured template Undo changed previous file")
 e.redo();p=await validate(g,e)
 check(p.hash==result.hash and e.model.serialized()==configured,"Redo changed configured exact file")
 var out=OS.get_environment("AON_QA_EXPORT");var selfcontained=out.is_empty()
 if selfcontained:out=ProjectSettings.globalize_path("user://native-configured-starter.json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==result.hash,"Exact configured native export failed")
 check(g.profile==profile and not g.profile_writes,"Configuration altered normal profile")
 print("Actual native configured starter: ",out," SHA256 ",result.hash)
 g.queue_free();await process_frame;await process_frame
 if selfcontained and not failures:
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",out)
  var node=OS.get_environment("AON_QA_NODE")
  if node.is_empty():node="node"
  var report=[];var status=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(status==0,"Actual configured native-file peer roundtrip failed")
 if not failures:print("Pass: actual bounded configurable native starter settings, fixed curated isolation, explicit zero/12 seats, stale descriptor/preview isolation, exact defaults/reset, three viewport controls, one explicit Apply/undo/redo, exact file and peers")
 quit(int(failures>0))
