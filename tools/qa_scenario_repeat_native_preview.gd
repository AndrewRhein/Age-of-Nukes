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
func capture_native(name):
 var path=OS.get_environment("AON_CAPTURE_DIR")
 if path.is_empty():return
 await process_frame;await process_frame;await RenderingServer.frame_post_draw
 var img=root.get_texture().get_image()
 check(img!=null and not img.is_empty() and img.get_width()==root.size.x and img.get_height()==root.size.y,"Actual native screenshot missing or wrong viewport")
 if img!=null and not img.is_empty():
  var dest=path.path_join(name+".png")
  check(img.save_png(dest)==OK,"Actual rendered screenshot could not save")
  print("Actual native graphical capture ",name," ",img.get_size()," ",dest)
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
 var r
 var expected_transform="mirror-x"
 for i in sizes.size():
  root.size=sizes[i];g.size=Vector2(root.size);e.arrange();await process_frame;await process_frame
  if i==0:
   r=await start_region(e)
   await configure_region(e,r,a,b,destinations[i]);inputs+=9
  else:
   r=e.region_panel
   check(is_instance_valid(r) and r.has_source and not r.has_target and r.source==Rect2i(a,b-a+Vector2i.ONE) and r.transform==expected_transform and r.active_layers()==["terrain","resources","civilian-sites","civilian-units"] and r.seat_map=={0:1},"Repeat lost fixed source, transform, layers or mapped owner")
   check(r.accepted==-1 and r.pending==-1 and r.image_view.texture==null and r.preview_button.disabled and r.apply_button.disabled and r.repeat_button.disabled and e.region_candidate.is_empty(),"Repeat carried target or stale preview")
   if i==1:
    # A previously pasted disjoint target is now an actual collision.
    await select_target(e,r,destinations[0])
    var collision=await region_check(g,e,r)
    check(not collision.get("ok",true) and r.repeat_button.disabled and r.apply_button.disabled and e.region_candidate.is_empty() and e.validated.hash==hashes[i],"Actual collision became repeatable")
    await select_target(e,r,destinations[i])
    var sent=g.sent.size();r.preview_button.pressed.emit();var held=last_request(g,"scenario_apply",sent);g.hold_ids[held]=true
    check(await until(func():return g.held.has(held),"held actual repeat preview"),"No actual repeated preview")
    await select_target(e,r,destinations[i]+Vector2i(1,0));g.release(held);await process_frame
    check(r.repeat_button.disabled and r.apply_button.disabled and e.region_candidate.is_empty() and e.validated.hash==hashes[i],"Stale actual repeat preview became applicable")
   if i==2:
    await choose(r.transform_picker,4);expected_transform="rotate-90";inputs+=1
    check(r.destination_rect().size==Vector2i(11,13),"Rotation did not swap extents")
   await select_target(e,r,destinations[i]);inputs+=2
  var before=e.model.serialized().duplicate(true);var old_history=e.model.past.size();var old_hash=e.validated.hash
  p=await region_check(g,e,r)
  check(p.get("ok",false) and not r.apply_button.disabled and not r.repeat_button.disabled and e.validated.hash==old_hash and e.model.serialized()==before and e.model.past.size()==old_history,"Actual repeat preview was not exact/read-only")
  var font=r.repeat_button.get_theme_font("font")
  check(font.get_string_size(r.repeat_button.text,HORIZONTAL_ALIGNMENT_LEFT,-1,r.repeat_button.get_theme_font_size("font_size")).x+12<=r.repeat_button.size.x,"Repeat button label clipped")
  if i==2:
   e.sidebar.ensure_control_visible(r.repeat_button);await process_frame;await process_frame
   await capture_native("Age-of-Nukes-Apply-and-Repeat-validated")
  var old_panel_id=r.get_instance_id();var sent=g.sent.size();await visible_click(e,r.repeat_button);await process_frame;await process_frame
  check(g.sent.size()==sent and e.is_valid() and e.validated.hash==p.hash and e.model.past.size()==old_history+1,"Actual repeat Apply not one validated document transaction")
  check(e.paint_mode==2 and is_instance_valid(e.region_panel) and e.region_panel.get_instance_id()!=old_panel_id,"Repeat did not retain active workflow in new exact context")
  r=e.region_panel
  check(r.context.hash==p.hash and r.has_source and not r.has_target and r.source==Rect2i(a,b-a+Vector2i.ONE) and r.transform==expected_transform and r.terrain_mode=="overlay" and r.active_layers()==["terrain","resources","civilian-sites","civilian-units"] and r.seat_map=={0:1} and r.preview_button.disabled and r.apply_button.disabled and r.repeat_button.disabled and r.accepted==-1 and r.pending==-1 and r.image_view.texture==null and e.region_candidate.is_empty(),"New exact context did not safely restore only source/settings")
  if i==2:
   e.sidebar.ensure_control_visible(r.target_button);await process_frame;await process_frame
   await capture_native("Age-of-Nukes-Apply-and-Repeat-next-destination")
  var dst=destinations[i];var expected_road=dst+Vector2i(4,8 if i==2 else 6);var expected_worker=dst+Vector2i(2,10 if i==2 else 8);var expected_resource=dst+Vector2i(6 if i==2 else 8,4);var expected_water=dst+Vector2i(8 if i==2 else 10,2)
  check(e.model.sites.get(expected_road)==[1,"road"] and e.model.units.get(expected_worker)==[1,"worker"] and e.model.resources.get(expected_resource)==["steel",321] and e.model.terrain.get(expected_water)=="water","Actual repeated transformed canonical coordinates incorrect")
  check(e.model.sites.get(Vector2i(56,54))==[0,"road"] and e.model.units.get(Vector2i(58,56))==[0,"worker"] and e.model.resources.get(Vector2i(52,52))==["steel",321] and e.model.terrain.get(Vector2i(50,50))=="water","Original source changed unexpectedly")
  docs.append(e.model.serialized().duplicate(true));hashes.append(e.validated.hash)
  print("Actual native ",sizes[i]," 448 map repeat ",i+1," preserved source/layers/",expected_transform,"/owner; fresh target ",dst," exact new hash ",p.hash)
 # Explicit leave/cancel must drop the retained tool setup, not the draft.
 var key=InputEventKey.new();key.keycode=KEY_ESCAPE;key.pressed=true;g._unhandled_input(key);await process_frame
 check(e.paint_mode==0 and not is_instance_valid(e.region_panel) and e.validated.hash==hashes[3],"Escape didn't clear repeat tool without changing draft")
 r=await start_region(e)
 check(not r.has_source and not r.has_target and r.active_layers()==["terrain"] and r.transform=="copy" and r.seat_map.is_empty(),"Reopening after explicit cancel carried repeat state")
 e.set_paint_mode(0)
 check(e.model.resources.size()==4 and e.model.sites.size()==4 and e.model.units.size()==4 and e.model.terrain.size()==4,"Three actual repeated copies did not preserve all authored locations")
 for i in range(2,-1,-1):
  e.undo();p=await validate(g,e);check(p.hash==hashes[i] and e.model.serialized()==docs[i],"Exact separate repeat Undo failed")
 for i in range(1,4):
  e.redo();p=await validate(g,e);check(p.hash==hashes[i] and e.model.serialized()==docs[i],"Exact separate repeat Redo failed")
 var path="user://repeat-region-proof-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 check(e.write_file(path) and FileAccess.get_sha256(path)==hashes[3],"Exact final repeated-copy export failed")
 # A new repeat creates an exact fourth draft, then explicit import of the
 # saved third digest must clear the repeat tool rather than carry state.
 r=await start_region(e);await configure_region(e,r,a,b,Vector2i(330,240))
 p=await region_check(g,e,r);check(p.get("ok",false) and not r.repeat_button.disabled,"Fourth actual repeat not valid")
 await visible_click(e,r.repeat_button);await process_frame
 check(e.paint_mode==2 and e.region_panel.has_source and not e.region_panel.has_target,"Fourth repeat not retained")
 e.import_path(path);var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and e.is_valid() and e.validated.hash==hashes[3] and e.model.serialized()==docs[3] and e.paint_mode==0 and not is_instance_valid(e.region_panel),"Exact roundtrip import retained repeat state or changed saved draft")
 # Overlap is allowed by normal Apply only; no hidden repeat callback may
 # apply it even when the actual validated preview is accepted.
 r=await start_region(e);await select_rect(e,r,Vector2i(50,50),Vector2i(51,50));await select_target(e,r,Vector2i(51,50))
 p=await region_check(g,e,r)
 check(p.get("ok",false) and not r.apply_button.disabled and r.repeat_button.disabled and "overlap" in r.repeat_button.text.to_lower() and "overlap" in r.repeat_button.tooltip_text.to_lower(),"Overlap repeat reason/normal Apply availability incorrect")
 var overlap_before=e.validated.hash;var old_history=e.model.past.size();var sent=g.sent.size()
 r.repeat_apply();e.region_apply(r.revision,true)
 check(e.validated.hash==overlap_before and g.sent.size()==sent and e.model.past.size()==old_history,"Overlapping direct repeat callback applied")
 await visible_click(e,r.apply_button);await process_frame
 check(e.paint_mode==0 and e.validated.hash==p.hash and e.model.past.size()==old_history+1 and e.model.terrain.get(Vector2i(51,50))=="water","Normal overlapping Apply changed behavior")
 e.undo();p=await validate(g,e);check(p.hash==hashes[3],"Normal overlapping Undo no longer exact")
 # A disjoint no-op is not presented as a repeatable applied edit.
 r=await start_region(e);await select_rect(e,r,Vector2i(10,10),Vector2i(10,10));await select_target(e,r,Vector2i(20,20))
 p=await region_check(g,e,r)
 check(p.get("ok",false) and p.hash==hashes[3] and r.repeat_button.disabled and "no change" in r.repeat_button.text.to_lower(),"No-op repeat advertised a change")
 old_history=e.model.past.size();await visible_click(e,r.apply_button);await process_frame
 check(e.paint_mode==0 and e.validated.hash==hashes[3] and e.model.past.size()==old_history,"Normal no-op Apply created history")
 # New document also clears a real retained copy intent.
 r=await start_region(e);await configure_region(e,r,a,b,Vector2i(330,240))
 p=await region_check(g,e,r);check(p.get("ok",false) and not r.repeat_button.disabled,"Final actual repeat not valid")
 await visible_click(e,r.repeat_button);await process_frame
 check(e.paint_mode==2 and e.region_panel.has_source,"Actual repeat not retained before new draft")
 e.new_draft(2);check(e.paint_mode==0 and not is_instance_valid(e.region_panel),"New draft retained prior repeat state")
 p=await validate(g,e);check(p.get("ok",false) and e.is_valid(),"New draft failed to validate")
 DirAccess.remove_absolute(path)
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_") or q.op in ["changes","reuse-fog","speed","reset"]),"Unexpected gameplay/network command")
 print("Actual native 448 repeated copy requires only ",inputs," normal logical setup actions across three targets (includes explicit rotation change); source geometry retained, fresh validation every target.")
 g.queue_free();await process_frame
 if not failures:print("Pass: actual 448 repeated region authoring retains source safely, three-width fresh validation/Undo/Redo/export, overlap/no-op/stale/collision/import/new draft isolation")
 quit(int(failures>0))
