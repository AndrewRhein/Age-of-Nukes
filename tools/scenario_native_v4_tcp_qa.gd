extends "res://tools/scenario_native_v2_tcp_qa.gd"
# Actual native V4 authoring through the local TCP bridge, with the same
# civilian transport/facility document as independent V4 peer QA. No flight,
# launch, weapon or combat orders. Inherited art stubs are presentation-only.
func show_control(e,node):
 if not is_instance_valid(node):return
 if is_instance_valid(e.map_setup_panel) and e.map_setup_panel.is_ancestor_of(node):e.map_setup_panel.scroll.ensure_control_visible(node)
 if is_instance_valid(e.player_panel) and e.player_panel.is_ancestor_of(node):e.player_panel.scroll.ensure_control_visible(node)
 if e.sidebar.is_ancestor_of(node):e.sidebar.ensure_control_visible(node)
 await process_frame;await process_frame
func side_click(e,node):
 await show_control(e,node);await button_click(node)
func switch_mode(e,want):
 await button_click(e.objects_button if want==1 else e.tabs[0]);await process_frame
func palette_row(g,e,seat,layer,kind):
 var panel=e.object_panel
 if not is_instance_valid(panel):check(false,"Missing native V4 palette");return {}
 if e.asset_seat!=seat:
  await show_control(e,panel.owner_picker);await choose(panel.owner_picker,seat)
 if not await until(func():return e.catalog_current() and not e.catalog_request,"actual V4 owner palette"):return {}
 panel=e.object_panel
 panel.recent_toggle.set_pressed_no_signal(false)
 await choose(panel.layer_picker,0);await choose(panel.category_picker,0)
 panel.search.text=kind;panel.search.text_changed.emit(kind);await process_frame
 for i in panel.rows.size():
  var row=panel.rows[i]
  if row.id==kind and row.layer==layer:
   panel.list.select(i);panel.list.item_selected.emit(i);await process_frame;return row
 check(false,"Actual backend catalog missing "+str([seat,layer,kind]));return {}
func place_object(g,e,seat,layer,kind,at,turn=0):
 var row=await palette_row(g,e,seat,layer,kind)
 if row.is_empty():return {}
 check(row.available,"Actual catalog role unavailable: "+kind)
 if layer=="site" and row.get("turnAllowed",false):
  await show_control(e,e.object_panel.rotation_picker);await choose(e.object_panel.rotation_picker,turn)
 await side_click(e,e.object_panel.place_button)
 check(e.object_active.get("kind","")==kind and e.asset_layer==layer and e.asset_seat==seat and e.asset_turn==turn,"Native placement mode incorrect "+str([seat,layer,kind,turn]))
 await tile(e,at)
 if layer=="site":check(e.model.sites.get(at,[])==([seat,kind,turn] if turn else [seat,kind]),"Native authored site missing "+str(at))
 elif layer=="unit":check(e.model.units.get(at,[])==[seat,kind],"Native authored water unit missing "+str(at))
 else:check(e.model.berths.get(at,[]).has([seat,kind]),"Native owner berth missing "+str(at))
 return await validate(g,e)
func change_version(g,e,id):
 await button_click(e.version_button);e.version_menu.id_pressed.emit(id);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 return await validate(g,e)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=ReturnGame.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","V4 actual TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var old_profile=g.profile.duplicate(true)
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):check(false,"No actual editor");g.queue_free();quit(1);return
 var p=await validate(g,e)
 check(e.model.config.version==1,"Default V1 changed")
 p=await change_version(g,e,4)
 check(e.model.config.version==3 and not JSON.parse_string(p.canonical).has("berths"),"Representative V3 schema changed")
 var v3_hash=p.hash
 p=await change_version(g,e,6)
 check(e.model.v4() and JSON.parse_string(p.canonical).berths==[],"V3→V4 explicit upgrade missing")
 e.undo();p=await validate(g,e)
 check(e.model.config.version==3 and p.hash==v3_hash,"Undo V4 upgrade did not restore exact V3 digest")
 e.redo();p=await validate(g,e);check(e.model.v4(),"Redo V4 upgrade failed")
 p=await change_version(g,e,7)
 check(e.model.v4() and e.model.sites.is_empty(),"New V4 draft retained previous content")
 e.name_box.text="Terminal QA";e.name_box.text_changed.emit(e.name_box.text)
 await button_click(e.map_button);await process_frame
 var setup=e.map_setup_panel
 await choose(setup.map_picker,Draft.MAP_KEYS.find("heartland"))
 await choose(setup.kind,1);await choose(setup.opening,1);setup.seed.value=42
 await button_click(e.tabs[2]);await process_frame
 await choose(option_tooltip(e.sidebar_items,"Difficulty"),0)
 await choose(option_tooltip(e.sidebar_items,"Map visibility"),2)
 p=await validate(g,e)
 check(e.model.config.template.kind=="blank" and e.model.config.template.opening=="minimal" and int(p.n)==184,"Actual V4 blank/minimal map not generated")
 var before=p.duplicate(true)
 await button_click(e.map_button);await process_frame;setup=e.map_setup_panel
 setup.tabs.current_tab=1;await process_frame
 setup.desc.text="Owned civilian transports and authored facilities";setup.desc.text_changed.emit()
 await side_click(e,setup.desc_apply)
 setup.tag_input.text="terminal";setup.tag_input.text_changed.emit("terminal");await side_click(e,setup.tag_add)
 setup.tag_input.text="qa";setup.tag_input.text_changed.emit("qa");await side_click(e,setup.tag_add)
 p=await validate(g,e)
 await button_click(e.tabs[1]);await process_frame
 await choose(e.player_panel.human_picker,1)
 await choose(e.player_panel.seat_picker,0);await choose(e.player_panel.team_picker,1);await choose(e.player_panel.color_picker,4)
 await choose(e.player_panel.seat_picker,1);await choose(e.player_panel.team_picker,2);await choose(e.player_panel.color_picker,7)
 p=await validate(g,e);check(e.human_count()==2,"V4 human slots wrong")
 for i in 2:
  await choose(e.player_panel.seat_picker,i);await side_click(e,e.player_panel.place_start)
  var invalid=Vector2i(5,5) if i==0 else Vector2i(50,40)
  await tile(e,invalid)
  check(("18 tiles" in e.notice if i==0 else "32 tiles" in e.notice) and not e.start_placing.is_empty(),"Actual invalid V4 start feedback missing")
  await tile(e,Vector2i(40,40) if i==0 else Vector2i(140,140));p=await validate(g,e)
 check(p.bases==[[40.,40.],[140.,140.]],"Actual authored V4 starts mismatch")
 await switch_mode(e,1)
 var unavailable=await palette_row(g,e,0,"site","airport")
 check(not unavailable.get("available",true) and e.object_panel.place_button.disabled and unavailable.get("reason","") in e.object_panel.details.text,"Actual era lock missing")
 await button_click(e.tabs[2]);await process_frame
 await choose(option_tooltip(e.sidebar_items,"Epoch"),2);p=await validate(g,e)
 # Actual continuous native brush gestures, never a synthetic raster.
 await switch_mode(e,0);e.set_brush("deep-water");e.brush_size=1
 for y in range(75,95):await drag(e.map_canvas,Vector2i(75,y),Vector2i(94,y))
 p=await validate(g,e)
 check(e.model.terrain.size()==400 and int(Marshalls.base64_to_raw(p.preview)[80+80*e.model.n])<=98,"Actual authored deep-water basin wrong")
 await switch_mode(e,1)
 p=await place_object(g,e,0,"site","airport",Vector2i(60,46),1)
 check(p.authoredSites.any(func(a):return a[0]==0 and a[1]=="airport" and a[6]==1),"Actual rotated airport preview missing")
 p=await place_object(g,e,0,"site","heliport",Vector2i(60,60))
 p=await place_object(g,e,0,"site","home",Vector2i(32,35))
 p=await place_object(g,e,1,"site","airport",Vector2i(120,146))
 p=await place_object(g,e,1,"site","heliport",Vector2i(120,160))
 p=await place_object(g,e,1,"site","home",Vector2i(132,135))
 var row=await palette_row(g,e,0,"unit","landing")
 check(row.get("terrain","")=="deep-water" and "deep water" in e.object_panel.details.text,"Actual depth requirement not shown")
 await side_click(e,e.object_panel.place_button);await tile(e,Vector2i(100,105))
 await expect_invalid(g,e,"cannot occupy tile")
 e.undo();p=await validate(g,e)
 row=await palette_row(g,e,0,"unit","landing")
 await side_click(e,e.object_panel.place_button);await tile(e,Vector2i(75,75))
 await expect_invalid(g,e,"deep-water hull")
 e.undo();p=await validate(g,e)
 p=await place_object(g,e,0,"unit","landing",Vector2i(80,80))
 p=await place_object(g,e,1,"unit","cargo",Vector2i(90,90))
 # Explicit owner facility mode, never arbitrary map/airborne coordinate.
 row=await palette_row(g,e,0,"berth","airlift")
 check(e.object_panel.place_button.text=="Choose facility" and "Capacity: 12" in e.object_panel.details.text,"Actual capacity label missing")
 await side_click(e,e.object_panel.place_button)
 var rev=e.model.revision
 await tile(e,Vector2i(120,146))
 check(e.model.revision==rev and "owner" in e.notice,"Foreign berth anchor not rejected")
 await tile(e,Vector2i(80,80))
 check(e.model.revision==rev and "facility" in e.notice,"Arbitrary free-air tile accepted")
 p=await place_object(g,e,0,"berth","airlift",Vector2i(60,46))
 p=await place_object(g,e,0,"berth","lift",Vector2i(60,60))
 check(e.object_panel.place_button.disabled and "open berths: 0" in e.object_panel.details.text,"Owned helipad capacity not reflected")
 rev=e.model.revision
 await tile(e,Vector2i(60,60))
 check(e.model.revision==rev and "limit" in e.notice,"Full facility accepted second berth")
 await side_click(e,e.object_panel.erase_site);await tile(e,Vector2i(60,46))
 check(e.model.sites.has(Vector2i(60,46)) and "berths before" in e.notice,"Occupied facility erase accepted")
 await side_click(e,e.object_panel.erase_berth);await tile(e,Vector2i(60,60));p=await validate(g,e)
 check(not e.model.berths.has(Vector2i(60,60)),"Explicit berth erase failed")
 e.undo();p=await validate(g,e);check(e.model.berths.has(Vector2i(60,60)),"Undo berth erase failed")
 e.redo();p=await validate(g,e);check(not e.model.berths.has(Vector2i(60,60)),"Redo berth erase failed")
 e.undo();p=await validate(g,e)
 p=await place_object(g,e,1,"berth","airlift",Vector2i(120,146))
 p=await place_object(g,e,1,"berth","lift",Vector2i(120,160))
 check(e.model.berth_count()==4 and p.authoredBerths.size()==4 and p.authoredBerths.filter(func(b):return b[7]=="inside-ready").size()==2,"Actual ready berth preview states wrong")
 var resize_hash=p.hash
 for display in [Vector2(1600,900),Vector2(1920,1080),Vector2(1024,600)]:
  root.size=Vector2i(display);g.size=display;e.arrange();await process_frame;await process_frame
  var bounds=Rect2(Vector2.ZERO,display)
  for control in [e.map_canvas,e.side,e.canvas_bar,e.status_box]+e.footer:
   check(bounds.encloses(control.get_global_rect()),"V4 editor control outside actual display "+str(display))
  check(e.validated.hash==resize_hash and e.is_valid(),"Resize altered validated authorship")
 var out=OS.get_environment("AON_QA_EXPORT")
 if out.is_empty():out=ProjectSettings.globalize_path("user://native-authored-v4-scenario.json")
 await button_click(e.export_button)
 check(e.file_dialog.visible and e.file_dialog.file_mode==FileDialog.FILE_MODE_SAVE_FILE,"Native export did not open exact file dialog")
 e.file_dialog.file_selected.emit(out);e.file_dialog.hide();await process_frame
 check(FileAccess.file_exists(out) and FileAccess.get_sha256(out)==p.hash,"Native exact V4 export hash mismatch")
 check(p.hash=="d0ca3d2bdf6915f427b75c0c0ac3c5d5186b837cb7f1553b8a148cd2da479863","Native export differs from independently verified V4 peer fixture")
 print("Actual V4 authored file: ",out," SHA256 ",p.hash)
 save_preview(OS.get_environment("AON_QA_CAPTURE_JSON"),before,p)
 # Actual selected-seat playtest and Return, no field commands.
 await button_click(e.tabs[1]);await process_frame
 var model=e.model;var data=model.serialized().duplicate(true);var history=model.past.duplicate(true);var digest=p.hash
 for seat in 2:
  await choose(e.play_seat_picker,seat);var cursor=g.received.size()
  await button_click(e.play_button)
  check(await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"actual V4 selected-seat init"),"V4 native actual init failed")
  check(await until(func():return g.received.slice(cursor).any(func(v):return int(v.get("tick",-1))>=1),"Actual V4 snapshot"),"Missing V4 actual snapshot")
  var init={}
  for v in g.received.slice(cursor):
   if v.has("init"):init=v;break
  check(init.get("scenarioVersion",0)==4 and init.get("scenarioHash","")==digest and int(init.get("seat",-1))==seat and init.get("terrain","")==p.preview,"V4 selected-seat exact init mismatch")
  g.hold_pause_ack=true;g.menu();await process_frame
  var b=named_button(g.ui,"Return to editor")
  if is_instance_valid(b):await return_during_pause_ack(g,b)
  else:check(false,"Missing native Return to editor");g.end_match()
  check(await until(func():return g.page=="scenario" and g.scenario_editor==e,"V4 return to exact editor"),"V4 Return lost editor")
  check(e.model==model and model.serialized()==data and model.past==history and e.validated.hash==digest,"V4 Return lost draft/history/hash")
 check(g.profile==old_profile and g.profile_writes==0,"V4 workflow overwrote ordinary setup")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native V4 V3 upgrade/undo, blank deep-water brush, scoped rotated facilities/ready berth authoring, owner/era/capacity/errors/erase and exact export/Return through real TCP")
 quit(int(failures>0))
