extends "res://tools/scenario_editor_world_test.gd"
const SurfaceGround=preload("res://terrain.gd")
func appearance(e,kind,at):
 var choices={"surface-grass":"Grass","surface-dead_grass":"Dry grass","surface-desert":"Desert sand","surface-snow":"Snow","erase-surface":"Erase appearance"}
 var btn=named_button(e.sidebar_items,choices[kind])
 if not is_instance_valid(btn):check(false,"V6 actual appearance button missing "+kind);return
 e.sidebar.ensure_control_visible(btn);await process_frame;await process_frame
 await button_click(btn);await process_frame
 check(e.active_brush()==kind,"Actual appearance button did not arm "+kind)
 await locate(e,at);await tile(e,at)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1920,1080)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","V6 native TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var real=Renderer.new(g.world);real.configure_models();g.vis=real;g.db=real.db
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e);var c=e.map_canvas
 await button_click(e.version_button);e.version_menu.id_pressed.emit(12);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 var packet=await validate(g,e)
 check(e.model.v6() and packet.get("ok",false) and not packet.has("surfaceMask"),"New explicit V6 empty appearance unchanged")
 await button_click(e.map_button);await process_frame
 await choose(e.map_setup_panel.map_picker,Draft.MAP_KEYS.find("heartland"))
 await choose(e.map_setup_panel.size_picker,5)
 await choose(e.map_setup_panel.kind,1);await choose(e.map_setup_panel.opening,1)
 packet=await validate(g,e)
 check(packet.n==448 and c.is_rendered(),"Actual Colossal V6 preview")
 await button_click(e.tabs[0]);await process_frame
 e.grid_button.button_pressed=false;e.mask_button.button_pressed=false
 c.world_view.scale=1.25;await locate(e,Vector2i(55,55))
 var baseline_cpu=[];var baseline_frame=[]
 for i in 60:
  var t=Time.get_ticks_usec();c.world_view.pan_by(Vector2(6 if i%2==0 else -6,3 if i%2==0 else -3));baseline_cpu.append(Time.get_ticks_usec()-t)
  await process_frame
  if DisplayServer.get_name()!="headless":await RenderingServer.frame_post_draw
  baseline_frame.append(Time.get_ticks_usec()-t)
 baseline_cpu.sort();baseline_frame.sort()
 var before=packet.hash;var oldraw=c.raw.duplicate();var old_rebuild=c.world_view.vis.editor_terrain_rebuilds;var first_history=e.model.past.size()
 await choose(e.brush_size_picker,5)
 var centers=[Vector2i(50,50),Vector2i(61,50),Vector2i(50,61),Vector2i(61,61)]
 var types=["surface-grass","surface-dead_grass","surface-desert","surface-snow"]
 for i in 4:
  await appearance(e,types[i],centers[i]);packet=await validate(g,e)
  var mask=SurfaceGround.surface_mask(packet,448)
  check(mask.size()==448*448 and mask[centers[i].x+centers[i].y*448]==i+1,"Actual canonical appearance raster "+str(i))
  check(c.raw==oldraw and c.world_view.vis.editor_terrain_rebuilds==old_rebuild,"Appearance only must not rebuild terrain/hills")
 check(e.model.surfaces.size()==4*121 and e.model.terrain.is_empty(),"Four exact 11×11 appearance brushes")
 var all_hash=packet.hash
 var material=c.world_view.vis.surface.material_override
 check(material.get_shader_parameter("has_authored_surface")==true and material.get_shader_parameter("authored_surface") is ImageTexture,"Existing native material accepts mask")
 var tex=material.get_shader_parameter("authored_surface")
 check(tex.get_width()==448 and tex.get_height()==448,"Single bounded R8 mask")
 var snapshot=tex.get_image().get_data()
 check(snapshot==SurfaceGround.surface_mask(packet,448),"Actual renderer exact R8 data")
 for display in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=display;g.size=Vector2(display);e.arrange();await process_frame;await process_frame
  check(Rect2(Vector2.ZERO,Vector2(display)).encloses(c.get_global_rect()),"V6 canvas fits "+str(display))
  check(e.navigation.visible and not e.navigation.get_global_rect().intersects(c.get_global_rect()),"Persistent overview does not occlude")
  var snow=named_button(e.sidebar_items,"Snow")
  e.sidebar.ensure_control_visible(snow);await process_frame
  check(snow.is_visible_in_tree(),"Appearance controls accessible "+str(display))
 c.world_view.scale=1.25;await locate(e,Vector2i(55,55));await screenshot("V6-Surface-Editor")
 var p0=c.world_view.vis.editor_terrain_rebuilds
 var cpu=[];var rendered_frame=[]
 for i in 60:
  var t=Time.get_ticks_usec();c.world_view.pan_by(Vector2(6 if i%2==0 else -6,3 if i%2==0 else -3));cpu.append(Time.get_ticks_usec()-t)
  await process_frame
  if DisplayServer.get_name()!="headless":await RenderingServer.frame_post_draw
  rendered_frame.append(Time.get_ticks_usec()-t)
 cpu.sort();rendered_frame.sort()
 check(c.world_view.vis.editor_terrain_rebuilds==p0 and material.get_shader_parameter("authored_surface")==tex,"No camera-motion texture/terrain rebuild")
 print("Pass actual 448 authored appearance one R8=",snapshot.size()," bytes, pan CPU p95/max µs ",cpu[56],"/",cpu.back()," baseline CPU p95/max ",baseline_cpu[56],"/",baseline_cpu.back()," frame elapsed p95 baseline/authored ",baseline_frame[56],"/",rendered_frame[56])
 await choose(e.brush_size_picker,0);await appearance(e,"erase-surface",centers[0]);packet=await validate(g,e)
 check(not e.model.surfaces.has(centers[0]),"Actual erase appearance")
 await button_click(e.undo_button);packet=await validate(g,e);check(packet.hash==all_hash,"Actual Undo exact authored appearance")
 await button_click(e.redo_button);packet=await validate(g,e);check(packet.hash!=all_hash,"Actual Redo exact appearance")
 await button_click(e.undo_button);packet=await validate(g,e)
 check(packet.hash==all_hash and e.model.past.size()==first_history+4,"Undo retained exact independent brush history")
 var path="user://v6-surface-proof-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 check(e.write_file(path) and FileAccess.get_sha256(path)==all_hash,"Exact native V6 export")
 var old=e;g.vis=Art.new();g.terrain_surface="snow"
 e.playtest(false)
 check(await until(func():return g.page=="game" and g.session.get("scenarioHash","")==all_hash,"Actual V6 playtest"),"Exact V6 Playtest")
 var init={}
 for row in g.received:
  if row.get("init",false) and row.get("scenarioHash","")==all_hash:init=row
 check(not init.is_empty() and init.get("surfaceMask","")==packet.surfaceMask and init.get("terrain","")==packet.preview,"Actual match init identical appearance and terrain")
 if not init.is_empty():
  # Render the accepted actual game init using normal native battlefield
  # (not editor material or generated substitute art), with local snow.
  real.battlefield(init,"snow")
  var live=real.surface.material_override
  check(live.get_shader_parameter("has_authored_surface") and live.get_shader_parameter("climate")==3 and live.get_shader_parameter("authored_surface").get_image().get_data()==snapshot,"Actual game material, authored tiles override local snow")
  check(real.mini.get_image()!=null,"Actual match minimap produced")
  g.zoom=1.25;g.center_at(Vector2(55,55));await process_frame
  await screenshot("V6-Surface-Actual-Match-Material")
  real.reset()
 check(g.can_return_to_scenario_editor(),"Actual V6 editor parked")
 g.restore_scenario_playtest();await process_frame;await process_frame
 check(g.scenario_editor==old and old.is_valid() and old.validated.hash==all_hash and old.model.surfaces.size()==484,"Actual V6 return preserves canonical exact")
 DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
 print("Pass V6 real native brush controls, four authored materials, exact TCP preview/playtest/export/return, three resolutions and bounded renderer.")
 g.queue_free();await process_frame;quit(0 if failures==0 else 1)
