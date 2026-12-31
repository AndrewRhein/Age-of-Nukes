extends "res://tools/scenario_native_region_tcp_qa.gd"
const Renderer=preload("res://visuals.gd")
const WorldView=preload("res://scenario_world_view.gd")
class LifecycleHost extends Control:
 var want_rendered=true
func camera_move(e,delta):
 var p=e.map_canvas.global_position+e.map_canvas.size*.5
 var press=InputEventMouseButton.new();press.button_index=MOUSE_BUTTON_RIGHT;press.pressed=true;press.position=p;press.global_position=p;root.push_input(press,true);await process_frame
 var motion=InputEventMouseMotion.new();motion.position=p+delta;motion.global_position=p+delta;motion.relative=delta;motion.button_mask=MOUSE_BUTTON_MASK_RIGHT;root.push_input(motion,true);await process_frame
 var release=InputEventMouseButton.new();release.button_index=MOUSE_BUTTON_RIGHT;release.position=p+delta;release.global_position=p+delta;root.push_input(release,true);await process_frame
func wheel(e,p):
 var global=e.map_canvas.global_position+p
 var event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_WHEEL_UP;event.pressed=true;event.position=global;event.global_position=global;root.push_input(event,true);await process_frame
 event.pressed=false;root.push_input(event,true);await process_frame
func locate(e,p):
 e.map_canvas.center_on_tile(p);await process_frame
func actual_visual(p,k,at):
 for author in p.authoredSites+p.authoredUnits:
  if author[1]!=k or Vector2i(author[2],author[3])!=at:continue
  for row in p.editorVisual.objects:
   if row[1]==k and row[2]==author[0] and Vector2(row[3],row[4]).distance_to(Vector2(author[4],author[5]))<.002:return row
 return []
func render_object(e,row):
 if row.is_empty():return {}
 return e.map_canvas.world_view.vis.objs.get(int(row[0]),{})
func screenshot(name):
 var out=OS.get_environment("AON_EDITOR_WORLD_SCREENSHOT")
 if out=="" or DisplayServer.get_name()=="headless":return
 await process_frame;await RenderingServer.frame_post_draw
 var image=root.get_texture().get_image()
 check(image!=null and image.save_png(out.path_join(name+".png"))==OK,"Actual native viewport screenshot failed")
# Godot prohibits reading rendering globals from a running game via its
# editor-only getter. An actual tiny rendered shader witnesses values instead.
func globals_probe():
 if DisplayServer.get_name()=="headless":return PackedByteArray()
 var vp=SubViewport.new();vp.size=Vector2i(4,4);vp.disable_3d=true;vp.render_target_update_mode=SubViewport.UPDATE_ONCE
 root.add_child(vp)
 var rect=ColorRect.new();rect.size=Vector2(4,4);vp.add_child(rect)
 var shader=Shader.new()
 shader.code="shader_type canvas_item; global uniform float map_edge; global uniform int field_atmosphere; global uniform float view_zoom; void fragment(){ COLOR=vec4(map_edge/1024.,float(field_atmosphere)/4.,view_zoom/4.,1.); }"
 var mat=ShaderMaterial.new();mat.shader=shader;rect.material=mat
 await process_frame;await RenderingServer.frame_post_draw
 var im=vp.get_texture().get_image();var pixels=im.get_data()
 vp.queue_free();await process_frame
 check(not pixels.is_empty() and im.get_pixel(1,1).r>.1 and im.get_pixel(1,1).g>.2 and im.get_pixel(1,1).b>.1,"Actual shader sentinel probe failed to render")
 return pixels
func lifecycle(source,p):
 var host=LifecycleHost.new();host.size=Vector2(640,400);root.add_child(host)
 var view=WorldView.new(source);host.add_child(view);view.set_extent(host.size)
 check(view.load_validated(p,Marshalls.base64_to_raw(p.preview)),"Actual reopened renderer rejected validated packet")
 view.center_on(Vector2i(56,55))
 await until(func():return view.pending_ids.is_empty(),"reopened visible rigs")
 host.queue_free();await process_frame;await process_frame
# Actual same warning fixture and native Locate as the registered overhead gate.
# Restore the previous exact validated document before the existing renderer flow.
func rendered_locate_case(g,e,original):
 var selected_id=e.send_packet("scenario_template","qa_template",{"id":"balanced-two-townships"},e.model.revision)
 var selected=await packet(g,selected_id)
 if not selected.get("ok",false):check(false,"Actual rendered warning template unavailable");return false
 var candidate=JSON.parse_string(selected.canonical);candidate.template.fairStarts=false
 candidate.resources=candidate.resources.filter(func(row):return row[2]!="food" or row[0]!=148)
 e.request_preview(JSON.stringify(candidate),true)
 var intro=await packet(g,e.import_pending)
 if not intro.get("ok",false) or not await until(func():return e.is_valid() and e.validated.hash==intro.hash,"actual rendered warning fixture"):check(false,"Rendered warning fixture unavailable");return false
 e.map_canvas.center_on_tile(Vector2i(92,92))
 var frozen=e.model.serialized().duplicate(true);var revision=e.model.revision;var history=e.model.past.duplicate(true);var future=e.model.future.duplicate(true)
 await button_click(e.tools_button);await process_frame
 await visible_click(e,named_button(e.sidebar_items,"Playability Check…"))
 if not is_instance_valid(e.lint_panel):check(false,"Actual rendered Playability modal unavailable");return false
 if e.lint_request:
  var result=await packet(g,e.lint_request)
  check(result.get("ok",false) and result.hash==intro.hash,"Rendered actual lint exact hash")
 if not await until(func():return is_instance_valid(e.lint_panel) and e.lint_panel.current,"current rendered warning"):check(false,"Rendered actual warning unavailable");return false
 check(e.lint_report.summary.warning==1 and e.lint_hash==intro.hash and e.map_canvas.is_rendered(),"Actual rendered warning/identity")
 var focus=named_button(e.lint_panel.body,"Locate")
 if not is_instance_valid(focus):check(false,"Rendered actual warning Locate unavailable");return false
 e.lint_panel.scroll.ensure_control_visible(focus);await process_frame
 var sent=g.sent.size()
 await button_click(focus);await process_frame
 check(not is_instance_valid(e.lint_panel) and not e.play_button.disabled and e.map_canvas.is_rendered() and e.map_canvas.tile_at(e.map_canvas.size*.5)==Vector2i(140,140),"Actual rendered Playability Locate centers exact warning tile")
 check(e.model.serialized()==frozen and e.model.revision==revision and e.model.past==history and e.model.future==future and e.validated.hash==intro.hash and g.sent.size()==sent,"Rendered Locate changed document/history/authority")
 print("Pass: actual rendered warning Locate centered (140,140), exact canonical/history untouched")
 e.import_text(original.canonical,original.hash)
 var restored=await packet(g,e.import_pending)
 if not restored.get("ok",false) or not await until(func():return e.is_valid() and e.validated.hash==original.hash,"restore initial exact rendered fixture"):check(false,"Initial rendered fixture restore failed");return false
 e.select_workspace("terrain",false);e.map_canvas.fit();await process_frame
 return e.map_canvas.is_rendered()
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1920,1080)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","actual editor world TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Renderer.new(g.world);g.vis.configure_models();g.db=g.vis.db
 if DisplayServer.get_name()!="headless":
  RenderingServer.global_shader_parameter_set("map_edge",317.)
  RenderingServer.global_shader_parameter_set("field_atmosphere",2)
  RenderingServer.global_shader_parameter_set("view_zoom",1.31)
 var globals=await globals_probe()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;var p=await validate(g,e);var c=e.map_canvas
 check(c.is_rendered() and is_instance_valid(c.world_view) and c.world_view.viewport.own_world_3d,"Actual default rendered editor not isolated")
 if not c.is_rendered():g.queue_free();quit(1);return
 check(c.world_view.current_hash==p.hash and c.world_view.vis.editor_only and c.world_view.vis.scene!=g.world and c.world_view.vis.fog!=g.vis.fog,"Validated visual renderer leaked live match state")
 if not await rendered_locate_case(g,e,p):g.queue_free();quit(1);return
 await button_click(e.version_button);e.version_menu.id_pressed.emit(3);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 await validate(g,e);await button_click(e.map_button);await process_frame
 await choose(e.map_setup_panel.size_picker,5);p=await validate(g,e)
 check(p.n==448 and p.editorVisual.nodes.size()>1000,"Actual generated 448 stress preview not populated")
 await locate(e,Vector2i(140,140));var w=c.world_view;var cpu=[]
 for i in 100:
  var t=Time.get_ticks_usec();w.pan_by(Vector2(12 if i%2==0 else -12,5 if i%2==0 else -5));cpu.append(Time.get_ticks_usec()-t)
  await process_frame
 cpu.sort()
 check(w.vis.objs.size()<=w.MAX_VISIBLE and cpu[94]<33000,"Max visible renderer rig budget or camera CPU fallback target exceeded")
 print("Pass actual generated 448 world metadata ",p.editorVisual.nodes.size()," camera CPU p95/max µs ",cpu[94],"/",cpu.back()," active rigs ",w.vis.objs.size())
 # Show the genuine generated 448 map too, not only the hand-painted fixture.
 await button_click(e.tabs[0]);await process_frame
 e.grid_button.button_pressed=false;e.mask_button.button_pressed=false
 w.scale=1.15;await locate(e,Vector2i(int(p.bases[0][0])+3,int(p.bases[0][1])+3))
 await until(func():return w.pending_ids.is_empty(),"actual generated scenery")
 await screenshot("Scenario-Editor-Generated-World")
 await button_click(e.map_button);await process_frame
 await choose(e.map_setup_panel.kind,1);await choose(e.map_setup_panel.opening,1);p=await validate(g,e)
 check(e.model.n==448 and c.is_rendered() and w.edge==448,"Actual blank colossal rendered preview not 448")
 await button_click(e.tabs[1]);await process_frame;await choose(e.player_panel.human_picker,1);await validate(g,e)
 for i in 2:
  var start=Vector2i(100,100) if i==0 else Vector2i(348,348)
  await choose(e.player_panel.seat_picker,i);await click_start_placement(e);await locate(e,start);await tile(e,start);p=await validate(g,e)
 await button_click(e.tabs[0]);await process_frame;await locate(e,Vector2i(50,55))
 e.set_brush("deep-water");e.brush_size=11;await drag(c,Vector2i(36,43),Vector2i(36,67));p=await validate(g,e)
 e.set_brush("water");e.brush_size=9;await drag(c,Vector2i(43,43),Vector2i(43,67));p=await validate(g,e)
 check(c.raw[36+55*448]<100 and c.raw[43+55*448]<128,"Native projected terrain drag did not reach exact canonical tiles")
 var terrain_rebuilds=w.vis.editor_terrain_rebuilds
 await paint(e,"steel",Vector2i(52,51),321);p=await validate(g,e)
 await paint(e,"timber",Vector2i(53,47),321);p=await validate(g,e)
 await button_click(e.objects_button);await process_frame
 await locate(e,Vector2i(57,54))
 p=await place(e,g,"site","home",0,Vector2i(58,52))
 p=await place(e,g,"site","road",0,Vector2i(58,58))
 p=await place(e,g,"unit","worker",0,Vector2i(55,54))
 var home=actual_visual(p,"home",Vector2i(58,52));var road=actual_visual(p,"road",Vector2i(58,58));var worker=actual_visual(p,"worker",Vector2i(55,54))
 check(not home.is_empty() and not road.is_empty() and not worker.is_empty(),"Actual validated native preview omitted neutral object poses")
 await until(func():return w.pending_ids.is_empty(),"actual native visible renderer")
 var house_rig=render_object(e,home);var worker_rig=render_object(e,worker);var road_rig=render_object(e,road)
 check(not house_rig.is_empty() and not worker_rig.is_empty() and not road_rig.is_empty(),"Real renderer missing House/worker/road rigs")
 if not house_rig.is_empty() and not worker_rig.is_empty():
  check(house_rig.root.position==Vector3(home[3],0.,home[4]) and worker_rig.root.position==Vector3(worker[3],0.,worker[4]),"Actual asset snapped world positions not exact")
  if house_rig.has("sprite") and worker_rig.has("sprite"):
   var house_tex=house_rig.sprite.material_override.get_shader_parameter("sheet")
   var worker_tex=worker_rig.sprite.material_override.get_shader_parameter("sheet")
   check(house_tex!=null and worker_tex!=null and house_tex.get_width()>0 and worker_tex.get_width()>0,"Real existing House/worker art not loaded")
  else:check(false,"Existing native sprites missing")
 check(w.vis.editor_terrain_rebuilds==terrain_rebuilds,"Object/resource-only edits relit terrain")
 e.set_paint_mode(0);e.set_brush("land");await process_frame
 var world_digest=e.validated.hash
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
  await locate(e,Vector2i(56,55))
  check(c.is_rendered() and w.viewport.size==Vector2i(c.size),"Actual rendered viewport size mismatch "+str(dims))
  for q in [Vector2i(0,0),Vector2i(447,447),Vector2i(56,55),Vector2i(58,52),Vector2i(36,55)]:
   check(c.tile_at(c.point_at(q))==q,"Projection roundtrip at "+str(q))
  var p0=c.size*.5+Vector2(30,20);var anchor=w.at(p0);var focus=w.focus;var sent=g.sent.size()
  await wheel(e,p0);check(w.at(p0).distance_to(anchor)<.002,"Native wheel did not preserve cursor anchor")
  await camera_move(e,Vector2(32,-24))
  check(w.focus!=focus and c.tile_at(c.point_at(Vector2i(56,55)))==Vector2i(56,55) and e.validated.hash==world_digest and g.sent.size()==sent,"Camera gesture modified scenario")
  check(c.visible_tiles().has_point(w.focus),"Navigation extent missed current focus")
  var old_rev=e.model.revision
  await button_click(c.view_button)
  check(not c.is_rendered() and c.tile_at(c.point_at(Vector2i(55,54)))==Vector2i(55,54),"Actual overhead fallback not exact")
  check(e.model.revision==old_rev and not w.is_processing() and w.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"View toggle leaked into map or hidden work")
  await button_click(c.view_button);check(c.is_rendered() and e.validated.hash==world_digest and g.sent.size()==sent,"View toggle mutated draft")
  print("Pass actual native rendered ",dims," projection boundaries/pan/anchored zoom/fallback; rigs ",w.vis.objs.size()," cached build/visible µs ",w.last_build_usec,"/",w.last_visible_usec)
 check(w.vis.editor_terrain_rebuilds==terrain_rebuilds,"Camera/view/resize relit accepted terrain")
 await locate(e,Vector2i(56,55))
 if not e.navigation_open:e.toggle_navigation()
 await process_frame
 e.navigation.x_box.text="57";e.navigation.y_box.text="54";await button_click(e.navigation.jump_button)
 check(c.tile_at(c.size*.5)==Vector2i(57,54),"Actual native navigation jump not exact")
 e.toggle_navigation()
 e.set_paint_mode(0);e.set_brush("water");e.brush_size=1
 await locate(e,Vector2i(100,100));var before=e.model.serialized().duplicate(true);var prior=e.model.past.size()
 await tile(e,Vector2i(100,100));check(e.model.serialized()==before and e.model.past.size()==prior and e.validated.hash==world_digest,"Protected actual opening tile accepted")
 await locate(e,Vector2i(56,55))
 await paint(e,"water",Vector2i(48,57));e.preview_due=-1.;e.validate_now()
 var held=e.latest_preview;g.hold_ids[held]=true
 check(await until(func():return g.held.has(held),"held actual world preview"),"Actual held preview missing")
 await paint(e,"water",Vector2i(49,57));g.release(held);await process_frame
 check(w.current_hash==world_digest and not e.is_valid(),"Stale reply altered accepted world")
 p=await validate(g,e)
 if p.is_empty() or not p.get("ok",false):g.queue_free();quit(1);return
 var delta_hash=p.hash;check(w.current_hash==delta_hash and c.raw[49+57*448]<128,"Fresh world not current")
 var after_rebuild=w.vis.editor_terrain_rebuilds
 e.undo();p=await validate(g,e);check(p.hash!=delta_hash and w.current_hash==p.hash,"Rendered Undo not exact")
 e.redo();p=await validate(g,e);check(p.hash==delta_hash and w.current_hash==p.hash,"Rendered Redo not exact")
 check(w.vis.editor_terrain_rebuilds<=after_rebuild+1,"Recent accepted terrain LRU failed")
 if DisplayServer.get_name()!="headless":
  check(await globals_probe()==globals,"Actual rendering shader globals changed during isolated editor")
  RenderingServer.global_shader_parameter_set("map_edge",208.)
  RenderingServer.global_shader_parameter_set("field_atmosphere",0)
  RenderingServer.global_shader_parameter_set("view_zoom",1.)
 check(w.vis.editor_only and w.vis.surface.material_override.get_shader_parameter("editor_map_edge")==448. and g.vis.mapn==208,"Editor map dimension leaked into game renderer")
 var r=await start_region(e)
 if not is_instance_valid(r):g.queue_free();quit(1);return
 await locate(e,Vector2i(56,55));await select_rect(e,r,Vector2i(51,49),Vector2i(60,60))
 check(r.source==Rect2i(51,49,10,12),"Actual rendered region bounds incorrect")
 e.set_paint_mode(0);e.set_brush("land");e.grid_button.button_pressed=false;e.mask_button.button_pressed=false
 p=await validate(g,e);check(p.hash==delta_hash,"Region selection changed authoring digest")
 w.scale=1.35;await locate(e,Vector2i(54,55));w.sync_camera();await until(func():return w.pending_ids.is_empty(),"settled actual native render")
 if not e.navigation_open:e.toggle_navigation()
 await process_frame
 check(e.navigation.visible and not e.navigation.get_global_rect().intersects(c.get_global_rect()),"Actual docked overview visible without covering rendered canvas")
 await screenshot("Scenario-Editor-Rendered-World")
 await button_click(c.view_button);await screenshot("Scenario-Editor-Overhead-Comparison");await button_click(c.view_button)
 var path="user://scenario-world-proof-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 check(e.write_file(path) and FileAccess.get_sha256(path)==delta_hash,"Exact rendered scenario export mismatch")
 # Bounded component lifecycle on the same authoritative 448 packet,
 # after one warm-up; no public match or user data.
 await lifecycle(g.vis,p)
 var node_count=Performance.get_monitor(Performance.OBJECT_NODE_COUNT)
 var mem=Performance.get_monitor(Performance.MEMORY_STATIC)
 for i in 20:await lifecycle(g.vis,p)
 var node_end=Performance.get_monitor(Performance.OBJECT_NODE_COUNT)
 var mem_end=Performance.get_monitor(Performance.MEMORY_STATIC)
 check(node_end<=node_count+10 and mem_end<=mem*1.10,"Repeated isolated world lifecycle retained scene nodes or excessive memory")
 print("Pass 20 reopened actual renderer components, node/memory before and after ",node_count,"/",node_end," and ",mem,"/",mem_end)
 var old_editor=e
 g.vis=Art.new()
 e.playtest(false)
 check(await until(func():return g.page=="game" and g.session.get("scenarioHash","")==delta_hash,"exact rendered scenario Playtest"),"Actual Playtest digest mismatch")
 check(g.can_return_to_scenario_editor(),"Actual rendered editor not parked")
 g.restore_scenario_playtest();await process_frame;await process_frame
 check(g.scenario_editor==old_editor and old_editor.is_valid() and old_editor.validated.hash==delta_hash and old_editor.map_canvas.is_rendered(),"Actual return lost world or digest")
 DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
 print("Pass: actual editor world native 448 terrain/resource/House/road/worker, protected mask, stale preview, navigation/region, UndoRedo/export and Playtest return ",delta_hash)
 g.queue_free();await process_frame;quit(0 if failures==0 else 1)
