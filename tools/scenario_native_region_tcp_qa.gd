extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Actual native map drag/target controls and authoritative region transaction,
# no public networking, simulation orders or new object behavior.
func visible_click(e,b):
 e.sidebar.ensure_control_visible(b);await process_frame;await process_frame;await button_click(b)
func start_region(e):
 e.select_tab(0,false);await process_frame
 await visible_click(e,named_button(e.sidebar_items,"Region copy & transform…"))
 check(is_instance_valid(e.region_panel),"Native region tool unavailable")
 return e.region_panel
func select_rect(e,r,a,b):
 await visible_click(e,r.source_button)
 await drag(e.map_canvas,a,b)
 check(r.has_source and r.source.position==Vector2i(mini(a.x,b.x),mini(a.y,b.y)) and r.source.size==Vector2i(absi(a.x-b.x)+1,absi(a.y-b.y)+1),"Actual map source rectangle mismatch")
func select_target(e,r,p):
 await visible_click(e,r.target_button);await tile(e,p)
 check(r.has_target and r.target==p,"Actual native destination tile mismatch")
func region_check(g,e,r):
 var before=g.sent.size()
 await visible_click(e,r.preview_button)
 var id=last_request(g,"scenario_apply",before)
 check(id>0,"Actual native region preview not sent")
 return await packet(g,id)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual region TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 await validate(g,e)
 await button_click(e.tools_button);await process_frame
 await visible_click(e,named_button(e.sidebar_items,"Quick-start templates…"))
 if not await until(func():return is_instance_valid(e.template_panel) and e.template_panel.catalog.size()==7,"actual template catalog"):g.queue_free();quit(1);return
 var tp=e.template_panel;await template_select(tp,"balanced-two-townships")
 var start=g.sent.size();await button_click(tp.verify_button)
 var p=await packet(g,last_request(g,"scenario_template",start))
 check(p.get("ok",false),"Actual township template rejected")
 await button_click(tp.use_button);await process_frame
 if e.confirmation.visible:e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 check(e.model.config.version==2 and e.human_count()==2 and e.is_valid(),"Native actual two-human V2 template not installed")
 # Two-human modal stale direct actions must not start an online room, write
 # any file, open export or discard the draft while the overlay is active.
 e.select_workspace("tools",false);await process_frame
 await visible_click(e,named_button(e.sidebar_items,"Apply edit batch…"))
 var bp=e.batch_panel;var sent=g.sent.size();var protected=e.model.serialized()
 var blocked_path=ProjectSettings.globalize_path("user://region-blocked-export.json")
 e.host_room();e.save_local();e.open_export();e.request_back()
 check(not e.write_file(blocked_path) and not FileAccess.file_exists(blocked_path) and g.sent.size()==sent and not e.in_room() and not e.file_dialog.visible and not e.confirmation.visible and e.model.serialized()==protected,"Two-human stale host/save/export/back callback escaped native modal")
 # Use the actual reviewed batch API to remove the destination settlement
 # and make a non-square terrain copy sample, preserving valid source.
 var data=e.model.serialized();var config=data.template.duplicate(true);config.fairStarts=false
 var ops=[{"op":"set_template","template":config}]
 for resource in data.resources:
  if resource[0]>=100:ops.append({"op":"remove_resource","x":resource[0],"y":resource[1]})
 for site in data.sites:
  if site[0]==1:ops.append({"op":"remove_site","seat":1,"x":site[2],"y":site[3]})
 for unit in data.units:
  if unit[0]==1:ops.append({"op":"remove_unit","seat":1,"x":unit[2],"y":unit[3]})
 for i in 3:ops.append({"op":"paint","x":70+i,"y":70,"width":1,"height":1,"brush":["land","water","deep-water"][i]})
 p=await batch_preview(g,e,JSON.stringify(ops))
 check(p.get("ok",false),"Actual source workshop batch rejected: "+str(p.get("error","")))
 await button_click(bp.apply_button);await process_frame
 check(e.is_valid() and e.model.sites.size()==1 and e.model.units.size()==2 and e.model.resources.size()==3,"Source workshop not prepared")
 var before=e.model.serialized().duplicate(true);var digest=e.validated.hash;var history=e.model.past.duplicate(true)
 var r=await start_region(e)
 await select_rect(e,r,Vector2i(49,50),Vector2i(31,35))
 await select_target(e,r,Vector2i(31,35))
 await choose(r.transform_picker,1)
 r.layer_buttons["terrain"].button_pressed=false;r.layer_buttons["resources"].button_pressed=true;r.layer_buttons["civilian-sites"].button_pressed=true;r.layer_buttons["civilian-units"].button_pressed=true
 await process_frame
 check(r.context.owners==[0] and r.preview_button.disabled,"Source civilian owner must be mapped explicitly")
 await choose(r.remap_pickers[0],2)
 check(r.operation().seatMap==[[0,1]],"Native owner mapping mismatch")
 p=await region_check(g,e,r)
 check(not p.get("ok",false) and "overlap" in str(p.get("error","")).to_lower() or not p.get("ok",false) and "already has" in str(p.get("error","")).to_lower(),"Actual collision rejection missing")
 check(e.model.serialized()==before and e.model.past==history and r.apply_button.disabled,"Collision mutated native source")
 await select_target(e,r,Vector2i(131,135))
 start=g.sent.size();r.preview_button.pressed.emit();var held=last_request(g,"scenario_apply",start);g.hold_ids[held]=true
 if not await until(func():return g.held.has(held),"held actual region preview"):g.queue_free();quit(1);return
 await select_target(e,r,Vector2i(130,135));g.release(held);await process_frame
 check(r.apply_button.disabled and e.region_candidate.is_empty() and e.model.serialized()==before,"Stale real region response became applicable")
 await select_target(e,r,Vector2i(131,135))
 p=await region_check(g,e,r)
 check(p.get("ok",false) and not r.apply_button.disabled and r.image_view.texture!=null,"Actual mirror preview invalid: "+str(p.get("error","")))
 check(r.preview_data.get("compared",false) and r.preview_data.get("counts",{}).get("sites",0)==2 and r.preview_data.get("counts",{}).get("units",0)==4 and r.preview_data.get("markerChanges",0)>0,"Actual mirror preview must show copied civilian markers and changed locations")
 check(e.model.serialized()==before and e.validated.hash==digest and e.model.past==history and e.play_button.disabled and e.host_button.disabled,"Preview must not mutate source or launch stale draft")
 var count=g.sent.size()
 await visible_click(e,r.apply_button);await process_frame
 check(g.sent.size()==count and e.is_valid() and e.model.past.size()==history.size()+1,"Region Apply must be one local authoritative adoption")
 var copied=e.model.serialized();var copied_hash=e.validated.hash
 check(copied.sites==[[0,"home",34,36],[1,"home",146,136]] and copied.units==[[0,"worker",42,45],[0,"worker",43,45],[1,"worker",137,145],[1,"worker",138,145]] and copied.resources.size()==6,"Actual mirror/owner destination did not match authoritative coordinates")
 e.undo();p=await validate(g,e);check(p.hash==digest and e.model.serialized()==before and e.model.past==history,"Exact copy undo")
 e.redo();p=await validate(g,e);check(p.hash==copied_hash and e.model.serialized()==copied,"Exact copy redo")
 # Overlapping terrain copy must use the original source snapshot; no paint
 # from the growing destination may feed back into the source gesture.
 r=await start_region(e)
 await select_rect(e,r,Vector2i(70,70),Vector2i(72,70));await select_target(e,r,Vector2i(71,70))
 await choose(r.terrain_picker,1)
 p=await region_check(g,e,r)
 check(p.get("ok",false),"Actual overlapping terrain preview failed")
 await visible_click(e,r.apply_button);await process_frame
 check(e.model.serialized().terrain==[[70,70,2,"land"],[72,70,1,"water"],[73,70,1,"deep-water"]],"Overlapping region must use a fixed source snapshot")
 var result_hash=e.validated.hash
 var out=OS.get_environment("AON_QA_EXPORT")
 if out.is_empty():out=ProjectSettings.globalize_path("user://native-region-copy-result.json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==result_hash,"Exact native region-copy export failed")
 print("Actual native region-copy file: ",out," SHA256 ",result_hash)
 check(g.profile==profile and g.profile_writes==0,"Region copy changed normal setup profile")
 g.queue_free();await process_frame;await process_frame
 if OS.get_environment("AON_QA_EXPORT").is_empty() and not fails_or_errors():
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",out)
  var node=OS.get_environment("AON_QA_NODE")
  if node.is_empty():node="node"
  var report=[];var status=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(status==0,"Actual native region file two-peer check failed")
 if not failures:print("Pass: actual native source drag and target selection, mirror owner mapping, collision/stale preview and whole-document undo/redo, overlapping snapshot, two-human modal guard and exact export")
 quit(int(failures>0))
func fails_or_errors():return failures!=0
