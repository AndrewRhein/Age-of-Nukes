extends "res://tools/scenario_native_region_tcp_qa.gd"
func configure_region(e,r,a,b,target):
 await select_rect(e,r,a,b)
 await select_target(e,r,target)
 await choose(r.transform_picker,1)
 r.layer_buttons["resources"].button_pressed=true
 r.layer_buttons["civilian-sites"].button_pressed=true
 r.layer_buttons["civilian-units"].button_pressed=true
 await process_frame
 check(r.context.owners==[0] and r.preview_button.disabled,"Explicit owner mapping missing")
 await choose(r.remap_pickers[0],2)
 check(r.operation().layers==["terrain","resources","civilian-sites","civilian-units"] and r.operation().seatMap==[[0,1]] and r.operation().transform=="mirror-x","Actual native repeated copy setup mismatch")
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1920,1080)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","actual region repeat TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):check(false,"No actual editor");g.queue_free();quit(1);return
 await validate(g,e);await button_click(e.version_button);e.version_menu.id_pressed.emit(3);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 await validate(g,e);await button_click(e.tabs[2]);await process_frame
 await choose(e.map_setup_panel.kind,1);await choose(e.map_setup_panel.opening,1);await choose(e.map_setup_panel.size_picker,5)
 var p=await validate(g,e)
 check(e.model.n==448 and e.model.v2() and e.model.config.template.kind=="blank","Actual colossal blank V2 map not 448")
 await button_click(e.tabs[1]);await process_frame
 await choose(e.player_panel.human_picker,1);await validate(g,e)
 for i in 2:
  await choose(e.player_panel.seat_picker,i);await button_click(e.player_panel.place_start)
  await tile(e,Vector2i(100,100) if i==0 else Vector2i(348,348));p=await validate(g,e)
 await button_click(e.tabs[0]);await process_frame
 var a=Vector2i(48,48);var b=Vector2i(60,58)
 await paint(e,"water",Vector2i(50,50));p=await validate(g,e)
 await paint(e,"steel",Vector2i(52,52),321);p=await validate(g,e)
 await button_click(named_button(e.sidebar_items,"Civilian assets"));await process_frame
 p=await place(e,g,"site","road",0,Vector2i(56,54))
 p=await place(e,g,"unit","worker",0,Vector2i(58,56))
 var source_doc=e.model.serialized().duplicate(true);var source_hash=e.validated.hash
 var hashes=[source_hash];var docs=[source_doc];var destinations=[Vector2i(150,150),Vector2i(220,160),Vector2i(285,220)]
 var sizes=[Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]
 var inputs=0
 for i in sizes.size():
  root.size=sizes[i];g.size=Vector2(root.size);e.arrange();await process_frame;await process_frame
  # At the start of each copy the previous source/layer/owner/transform
  # choices are gone, despite still-valid untouched source geometry.
  var r=await start_region(e)
  check(not r.has_source and not r.has_target and r.transform=="copy" and r.active_layers()==["terrain"] and r.seat_map.is_empty(),"Baseline repeated copy unexpectedly retained reusable region setup")
  await configure_region(e,r,a,b,destinations[i]);inputs+=9
  var before=e.model.serialized().duplicate(true);var old_history=e.model.past.size();var old_hash=e.validated.hash
  p=await region_check(g,e,r)
  check(p.get("ok",false) and not r.apply_button.disabled and e.validated.hash==old_hash and e.model.serialized()==before and e.model.past.size()==old_history,"Actual repeated mirror preview was not exact/read-only")
  var sent=g.sent.size();await visible_click(e,r.apply_button);await process_frame;await process_frame
  check(g.sent.size()==sent and e.is_valid() and e.validated.hash==p.hash and e.model.past.size()==old_history+1,"Actual repeat Apply not one validated document transaction")
  check(e.paint_mode==0 and not is_instance_valid(e.region_panel),"Baseline Apply unexpectedly retained copy workflow")
  var dst=destinations[i];var expected_road=Vector2i(dst.x+4,dst.y+6);var expected_worker=Vector2i(dst.x+2,dst.y+8);var expected_resource=Vector2i(dst.x+8,dst.y+4);var expected_water=Vector2i(dst.x+10,dst.y+2)
  check(e.model.sites.get(expected_road)==[1,"road"] and e.model.units.get(expected_worker)==[1,"worker"] and e.model.resources.get(expected_resource)==["steel",321] and e.model.terrain.get(expected_water)=="water","Actual repeated mirror transformed canonical coordinates incorrect")
  check(e.model.sites.get(Vector2i(56,54))==[0,"road"] and e.model.units.get(Vector2i(58,56))==[0,"worker"] and e.model.resources.get(Vector2i(52,52))==["steel",321] and e.model.terrain.get(Vector2i(50,50))=="water","Original source changed unexpectedly")
  docs.append(e.model.serialized().duplicate(true));hashes.append(e.validated.hash)
  print("Actual native ",sizes[i]," 448 map copy ",i+1," source/layers/mirror/owner selection rebuilt; apply returned to terrain, exact new hash ",p.hash," target ",dst)
 check(e.model.resources.size()==4 and e.model.sites.size()==4 and e.model.units.size()==4 and e.model.terrain.size()==4,"Three actual repeated copies did not preserve all authored locations")
 for i in range(2,-1,-1):
  e.undo();p=await validate(g,e);check(p.hash==hashes[i] and e.model.serialized()==docs[i],"Exact separate repeat Undo failed")
 for i in range(1,4):
  e.redo();p=await validate(g,e);check(p.hash==hashes[i] and e.model.serialized()==docs[i],"Exact separate repeat Redo failed")
 var path="user://repeat-region-proof-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 check(e.write_file(path) and FileAccess.get_sha256(path)==hashes[3],"Exact final repeated-copy export failed")
 DirAccess.remove_absolute(path)
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_") or q.op in ["changes","reuse-fog","speed","reset"]),"Unexpected gameplay/network command")
 print("Actual native 448 repeated copy requires ",inputs," logical source/target/layer/transform/owner actions for three targets, plus preview/apply/reopen; source geometry never changes.")
 g.queue_free();await process_frame
 if not failures:print("Pass: actual large-map repeated region authoring resets reusable setup after every Apply, independent authoritative copy/Undo/Redo/export exactness")
 quit(int(failures>0))
