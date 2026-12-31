extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Native read-only revision review through actual local TCP; no simulated
# report counts or masks. All fixture files live in test user:// only.
const CompareUI=preload("res://scenario_compare_panel.gd")
func open_compare(e):
 e.select_workspace("tools",false);await process_frame
 e.sidebar.ensure_control_visible(e.compare_open_button);await process_frame
 await button_click(e.compare_open_button);await process_frame
 check(is_instance_valid(e.compare_panel),"Native Compare revisions modal unavailable")
 return e.compare_panel
func compare_request(g,panel):
 var start=g.sent.size();await button_click(panel.compare_button)
 return last_request(g,"scenario_compare",start)
func select_section(panel,key):
 var i=CompareUI.KEYS.find(key)
 check(i>=0,"Unknown compare section "+key)
 await choose(panel.section,i)
func choose_baseline(panel,path):
 await button_click(panel.file_button);await process_frame
 check(panel.dialog.visible,"Explicit baseline dialog did not open")
 panel.dialog.hide();panel.dialog.file_selected.emit(path);await process_frame
func write_fixture(path,text):
 var f=FileAccess.open(path,FileAccess.WRITE)
 check(f!=null,"Could not write test-only baseline")
 if f:f.store_string(text);f.close()
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual revision compare TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;var baseline=await validate(g,e)
 var panel=await open_compare(e)
 if not is_instance_valid(panel):g.queue_free();quit(1);return
 check(panel.saved_button.disabled and panel.compare_button.disabled and panel.baseline.is_empty() and panel.report.is_empty(),"Unsaved draft got an implicit comparison baseline")
 await button_click(panel.close_button);await process_frame
 var saved_path=ProjectSettings.globalize_path("user://compare-saved-baseline.json")
 check(e.write_file(saved_path) and e.saved_canonical==baseline.canonical,"Exact last saved canonical not held in memory")
 panel=await open_compare(e)
 check(not panel.saved_button.disabled and panel.compare_button.disabled and panel.baseline.is_empty(),"Last-saved baseline applied without explicit selection")
 await button_click(panel.saved_button)
 var same=await packet(g,await compare_request(g,panel))
 check(same.get("ok",false) and same.report.sameHash and same.report.validation.worlds==1 and panel.report.sameHash and panel.viewer.changed_tiles==0,"Actual identical canonical compare did not use one validated World")
 await button_click(panel.close_button);await process_frame
 e.select_tab(0,false);await process_frame
 var edit=run_for(baseline,5);e.set_brush(edit.brush);e.brush_size=1
 await drag(e.map_canvas,edit.a,edit.b)
 var p=await validate(g,e);var deposit=point_for(Marshalls.base64_to_raw(p.resourceMask),e.model.n,e.model.terrain)
 e.set_brush("food");e.stock=321;await drag(e.map_canvas,deposit,deposit)
 e.name_box.text="Compare unsaved native edits";e.name_box.text_changed.emit(e.name_box.text)
 p=await validate(g,e);var original=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var revision=e.model.revision;var digest=e.validated.hash;var raw=e.map_canvas.raw.duplicate()
 var backend_home=ProjectSettings.globalize_path("user://scenario-native-tcp-home")
 # Explicit external baseline with different actual dimensions. Ask the
 # actual backend for a real portable configured V3 opening.
 g.scenario_serial+=1;var larger_id=g.scenario_serial
 g.send({"op":"scenario_template_configure","requestId":larger_id,"id":"four-river-crossings","parameters":{"size":"medium","seatCount":4,"humanCount":2,"seed":0}})
 var larger=await packet(g,larger_id)
 check(larger.get("ok",false) and int(larger.n)>e.model.n,"Actual cross-size baseline unavailable")
 var larger_path=ProjectSettings.globalize_path("user://compare-larger.json")
 var pretty=JSON.stringify(JSON.parse_string(larger.canonical),"  ");write_fixture(larger_path,pretty)
 var bad_path=ProjectSettings.globalize_path("user://compare-duplicate.json")
 var duplicate=baseline.canonical.replace('"version":1','"version":1,"version":1');write_fixture(bad_path,duplicate)
 var dir=ProjectSettings.globalize_path("user://")
 var disk_before=disk_tree(dir);disk_before.erase("logs")
 panel=await open_compare(e)
 check(e.play_button.disabled and e.host_button.disabled and e.save_button.disabled and e.validate_button.disabled and not e.name_box.editable and not e.can_paint(),"Review modal left draft-changing native actions active")
 var sent=g.sent.size();e.playtest(false);e.host_room();e.undo();var changed=e.model.config.duplicate(true);changed.name="Forbidden compare mutation";e.change_config(changed,false)
 check(not e.write_file(ProjectSettings.globalize_path("user://forbidden-compare-write.json")) and g.sent.size()==sent and e.model.serialized()==original,"Underlying modal action mutated or wrote")
 await button_click(panel.saved_button)
 var current=await packet(g,await compare_request(g,panel))
 check(current.get("ok",false) and current.beforeHash==baseline.hash and current.afterHash==digest and panel.report.after.hash==digest and not panel.report.sameHash,"Actual dirty compare exact revision identities")
 check(current.report.summary.metadataFields==1 and current.report.summary.authoredTerrainTiles==5 and current.report.summary.resourceChanges==1,"Actual authored summary differs")
 await select_section(panel,"terrain")
 var v=panel.viewer
 check(v.changed_tiles==5 and v.frame_edge==e.model.n and e.model.terrain.keys().all(func(tile):return v.is_changed(tile)),"Actual terrain overlay missing exact changed cells")
 check(v.display_image.get_pixelv(edit.a).is_equal_approx(preload("res://scenario_compare_map.gd").HIGHLIGHT),"Exact changed pixel not actually painted")
 check(Rect2(Vector2.ZERO,Vector2(root.size)).encloses(panel.shell.get_global_rect()),"Comparison shell exceeds actual viewport before focus")
 await button_click(panel.focus_button)
 check(v.zoom>1 and v.tile_at(v.point_at(edit.a))==edit.a,"Actual Focus changed area maps wrong tile: zoom="+str(v.zoom)+" expected="+str(edit.a)+" got="+str(v.tile_at(v.point_at(edit.a)))+" focus rect="+str(panel.focus_button.get_global_rect())+" shell="+str(panel.shell.get_global_rect())+" map="+str(v.get_global_rect()))
 await select_section(panel,"resources")
 check(v.changed_tiles==1 and v.is_changed(deposit) and not v.is_changed(edit.a),"Resource layer mixed with terrain mask")
 await select_section(panel,"actualTerrain")
 check(v.changed_tiles==int(current.report.actual.terrain.mask.changedTiles),"Actual terrain/land mask not independently decoded")
 # Bad mask cannot retain prior painted overlay; the actual report stays
 # read-only and only its test-side copy is altered for this assertion.
 panel.report.actual.terrain.mask.changedTiles+=1;await select_section(panel,"actualTerrain")
 check(v.changed_tiles==0 and "Invalid returned tile mask" in panel.legend.text,"Malformed mask left a misleading overlay")
 panel.report=current.report.duplicate(true)
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080),Vector2i(1024,600)]:
  root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
  check(Rect2(Vector2.ZERO,Vector2(dims)).encloses(panel.shell.get_global_rect()) and panel.shell.get_global_rect().encloses(panel.compare_button.get_global_rect()) and panel.shell.get_global_rect().encloses(panel.viewer.get_global_rect()) and panel.shell.get_global_rect().encloses(panel.focus_button.get_global_rect()) and panel.shell.get_global_rect().encloses(panel.details.get_global_rect()),"Responsive compare panel overflow "+str(dims))
 # Hold actual earlier response at delivery, then explicitly change selected
 # baseline through the file dialog. It must never overwrite new report.
 var start=g.sent.size();panel.compare_button.pressed.emit();var held=last_request(g,"scenario_compare",start);g.hold_ids[held]=true
 check(await until(func():return g.held.has(held),"held older actual comparison"),"Actual held compare missing")
 await choose_baseline(panel,larger_path)
 check(panel.report.is_empty() and panel.baseline==pretty and panel.expected_before=="" and panel.viewer.changed_tiles==0,"New explicit raw baseline retained stale prior overlay")
 start=g.sent.size();var cross=await packet(g,await compare_request(g,panel))
 var req={}
 for message in g.sent.slice(start):
  if message.op=="scenario_compare":req=message
 check(req.before==pretty and req.after==p.canonical and req.expectedAfterHash==digest and not req.has("expectedBeforeHash"),"Native compare did not preserve raw selected bytes and exact current hash")
 check(cross.get("ok",false) and cross.beforeHash==larger.hash and not cross.report.alignment.actualComparable and panel.report.before.hash==larger.hash,"Cross-size actual baseline identity/alignment wrong")
 g.release(held);await process_frame
 check(panel.report.before.hash==larger.hash,"Delayed actual compare replaced current baseline report")
 await select_section(panel,"resources")
 var outside=Vector2i(-1,-1)
 for row in JSON.parse_string(larger.canonical).resources:
  if int(row[0])>=e.model.n or int(row[1])>=e.model.n:outside=Vector2i(int(row[0]),int(row[1]));break
 check(outside.x>=0 and v.frame_edge==int(larger.n) and v.current_edge==e.model.n and v.is_changed(outside),"Cross-size authored coordinate outside current map lost or rescaled")
 await select_section(panel,"actualTerrain")
 check(v.changed_tiles==0 and "dimensions differ" in panel.legend.text.to_lower(),"Different-size actual terrain falsely aligned")
 await select_section(panel,"actualNeutral")
 check(v.changed_tiles==0 and "stock" in panel.details.text and "no coordinate-level" in panel.details.text,"Different-size actual neutral totals or honesty missing")
 await choose_baseline(panel,bad_path)
 var bad=await packet(g,await compare_request(g,panel))
 check(not bad.get("ok",false) and bad.stage=="before" and panel.report.is_empty() and panel.viewer.changed_tiles==0,"Raw duplicate-key baseline bypassed authoritative validation or retained overlay")
 await button_click(panel.saved_button)
 start=g.sent.size();panel.compare_button.pressed.emit();held=last_request(g,"scenario_compare",start);g.hold_ids[held]=true
 check(await until(func():return g.held.has(held),"held exact response for identity guard"),"No real response held")
 g.held[held].afterHash="0".repeat(64);g.release(held);await process_frame
 check(panel.report.is_empty() and "exact requested revisions" in panel.status.text,"Mismatched current SHA accepted")
 var after_disk=disk_tree(dir);after_disk.erase("logs")
 check(e.model.serialized()==original and e.model.past==history and e.model.revision==revision and e.validated.hash==digest and e.map_canvas.raw==raw and e.saved_canonical==baseline.canonical,"Review changed unsaved draft/history/current raster/last saved baseline")
 check(after_disk==disk_before,"Review wrote a scenario/cache file")
 await button_click(panel.close_button);await process_frame
 check(not is_instance_valid(e.compare_panel) and e.is_valid() and g.page=="scenario" and e.model.serialized()==original and g.profile==profile and not g.profile_writes,"Close changed current scenario or normal profile")
 # A real V5 region-label change affects the named region footprint, never
 # actual terrain. Select its own exact baseline; no inferred cell movement.
 var region_raw=FileAccess.get_file_as_string("res://tools/scenario_v5_regions_example.json")
 e.import_text(region_raw);var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and e.model.config.version==5 and e.saved_canonical==imported.canonical,"Actual V5 revision fixture import unavailable")
 var renamed=JSON.parse_string(imported.canonical);renamed.triggers.regions[0].name="Renamed town yard"
 var region_file=dir.path_join("compare-region-label.json");write_fixture(region_file,JSON.stringify(renamed))
 var v5_before=e.model.serialized();var v5_history=e.model.past.duplicate(true)
 panel=await open_compare(e);await choose_baseline(panel,region_file)
 var region_result=await packet(g,await compare_request(g,panel))
 check(region_result.get("ok",false) and region_result.report.summary.regionChanges==1 and region_result.report.summary.actualTerrainTiles==0,"Actual V5 region label created terrain changes")
 await select_section(panel,"regions")
 check(panel.viewer.changed_tiles==48 and panel.viewer.is_changed(Vector2i(57,43)) and "affected region" in panel.legend.text,"Actual V5 named footprint mask wrong")
 await select_section(panel,"actualTerrain");check(panel.viewer.changed_tiles==0,"V5 label falsely highlighted actual terrain")
 check(e.model.serialized()==v5_before and e.model.past==v5_history and e.validated.hash==imported.hash,"V5 comparison modified current document")
 await button_click(panel.close_button);await process_frame
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native read-only revision compare, explicit last-saved/file baseline, raw duplicate rejection, exact hashes/current/dirty locks, stale/mismatched response, exact layer bitsets and focus, honest cross-size authored/actual distinction, 3 actual viewport sizes, no writes or draft/history change")
 quit(int(failures>0))
