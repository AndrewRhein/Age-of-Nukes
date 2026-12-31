extends "res://tools/scenario_native_compare_tcp_qa.gd"
const SurfaceGround=preload("res://terrain.gd")
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","V6 actual compare TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 await button_click(e.version_button);e.version_menu.id_pressed.emit(12);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 var baseline=await validate(g,e)
 var path="user://v6-surface-compare-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 check(e.write_file(path),"Exact native V6 baseline save")
 e.select_tab(0,false);await process_frame
 var snow=named_button(e.sidebar_items,"Snow")
 e.sidebar.ensure_control_visible(snow);await process_frame;await button_click(snow)
 var raw=e.map_canvas.raw;var n=e.model.n;var at=Vector2i(-1,-1)
 for y in range(30,n-30):
  for x in range(30,n-30):
   if raw[x+y*n]>150:at=Vector2i(x,y);break
  if at.x>=0:break
 check(at.x>=0,"Actual valid dry surface tile")
 await choose(e.brush_size_picker,0);e.map_canvas.center_on_tile(at);await process_frame
 await drag(e.map_canvas,at,at)
 var current=await validate(g,e)
 check(e.model.surfaces.size()==1 and e.model.surfaces.get(at)=="snow" and e.model.terrain.is_empty(),"Actual native single appearance edit")
 var snapshot=e.model.serialized().duplicate(true);var revision=e.model.revision;var history=e.model.past.duplicate(true)
 var panel=await open_compare(e)
 if not is_instance_valid(panel):g.queue_free();quit(1);return
 await button_click(panel.saved_button)
 var result=await packet(g,await compare_request(g,panel))
 check(result.get("ok",false) and result.beforeHash==baseline.hash and result.afterHash==current.hash,"Actual exact surface compare hashes")
 if not result.get("ok",false) or panel.report.is_empty():
  check(false,"Actual V6 native comparison rejected: "+str(panel.status.text));g.queue_free();await process_frame;quit(1);return
 check(result.report.summary.authoredSurfaceTiles==1 and result.report.summary.authoredTerrainTiles==0 and result.report.summary.actualTerrainTiles==0,"Separate actual cosmetic and gameplay change counts")
 check(panel.details.text.find("Authored ground appearance · 1")>=0 and panel.details.text.find("Authored ground appearance · 1")<panel.details.text.find("Actual opening changes"),"Appearance overview remains in authored, not gameplay section")
 await select_section(panel,"surfaces")
 var v=panel.viewer
 check(v.changed_tiles==1 and v.is_changed(at) and v.display_image.get_pixelv(at).is_equal_approx(preload("res://scenario_compare_map.gd").HIGHLIGHT),"Actual surface-only exact comparison overlay")
 check(v.base_image.get_pixelv(at).is_equal_approx(SurfaceGround.appearance_color(4)),"Actual accepted surface color in comparison background")
 await select_section(panel,"actualTerrain");check(v.changed_tiles==0,"No actual gameplay terrain change")
 panel.report.surfaces.mask.changedTiles=2
 await select_section(panel,"surfaces");check(v.changed_tiles==0 and "Invalid returned tile mask" in panel.legend.text,"Invalid visual mask never leaves stale overlay")
 panel.report=result.report.duplicate(true)
 var missing=result.report.duplicate(true);missing.erase("surfaces")
 check(not panel.valid_report(missing,result.beforeHash,result.afterHash),"V6 report requires separate surface section")
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
  await select_section(panel,"surfaces")
  check(v.changed_tiles==1 and Rect2(Vector2.ZERO,Vector2(dims)).encloses(panel.shell.get_global_rect()),"V6 actual compare fits "+str(dims))
 var old_doc=JSON.parse_string(baseline.canonical);old_doc.version=5;old_doc.erase("surfaces")
 var old_path="user://v6-surface-old-compare-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 write_fixture(old_path,JSON.stringify(old_doc))
 var start=g.sent.size();panel.compare_button.pressed.emit();var held=last_request(g,"scenario_compare",start);g.hold_ids[held]=true
 check(await until(func():return g.held.has(held),"Actual held V6 compare"),"Actual held prior same-version compare response")
 await choose_baseline(panel,old_path)
 var mixed=await packet(g,await compare_request(g,panel))
 check(mixed.get("ok",false) and mixed.report.before.version==5 and mixed.report.after.version==6 and mixed.report.summary.authoredSurfaceTiles==1 and mixed.report.summary.actualTerrainTiles==0,"Actual V5 baseline versus V6 separate surface result")
 g.release(held);await process_frame
 check(panel.report.before.version==5 and panel.report.after.hash==current.hash,"Delayed V6/V6 reply did not replace V5/V6 result")
 await select_section(panel,"surfaces");check(v.changed_tiles==1 and v.is_changed(at),"Mixed-version surface mask exact")
 check(e.model.serialized()==snapshot and e.model.revision==revision and e.model.past==history and e.validated.hash==current.hash,"Compare remains read-only exact current")
 DirAccess.remove_absolute(ProjectSettings.globalize_path(old_path))
 DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
 if not failures:print("Pass: actual native V6 appearance comparison, distinct zero gameplay terrain changes, exact overlay, malformed mask rejection, three sizes and read-only draft.")
 g.queue_free();await process_frame;quit(int(failures>0))
