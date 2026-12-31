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
func extra_authoring(g,e,all_hash):
 var c=e.map_canvas
 # Native shape picker and actual rectangle drag, then exact Undo.
 await visible_click(e,named_button(e.sidebar_items,"Snow"))
 await choose(e.shape_picker,2)
 await locate(e,Vector2i(73,73));await drag(c,Vector2i(72,72),Vector2i(73,73))
 var reply=await validate(g,e)
 check(e.model.surfaces.size()==488 and e.model.terrain.is_empty(),"Actual four-tile appearance rectangle")
 e.undo();reply=await validate(g,e);check(reply.hash==all_hash,"Appearance shape Undo")
 # Real Fill connected appearance control replaces one 121-cell class.
 await visible_click(e,named_button(e.sidebar_items,"Desert sand"))
 await visible_click(e,e.fill_button);await locate(e,Vector2i(50,50));await tile(e,Vector2i(50,50))
 reply=await validate(g,e)
 check(e.model.surfaces.size()==484 and e.model.surfaces[Vector2i(50,50)]=="desert" and e.model.surfaces[Vector2i(61,50)]=="dead_grass","Actual connected appearance fill")
 e.undo();reply=await validate(g,e);check(reply.hash==all_hash,"Appearance fill Undo")
 if e.fill_mode:e.set_shape("freehand")
 e.set_shape("freehand");await choose(e.brush_size_picker,0)
 # Actual gameplay terrain can change independently; the latent mask remains.
 var prior_surface=reply.surfaceMask
 await visible_click(e,named_button(e.sidebar_items,"Shallow water"));await locate(e,Vector2i(50,50));await tile(e,Vector2i(50,50));reply=await validate(g,e)
 check(reply.get("surfaceMask","")==prior_surface and c.raw[50+50*448]<128,"Latent painted appearance preserved under actual authored water")
 e.undo();reply=await validate(g,e);check(reply.hash==all_hash,"Water Undo restores exact appearance document")
 var r=await start_region(e)
 if not is_instance_valid(r):return {}
 await locate(e,Vector2i(50,50));await select_rect(e,r,Vector2i(50,50),Vector2i(50,50))
 await visible_click(e,r.layer_buttons["terrain"]);await visible_click(e,r.layer_buttons["surfaces"])
 await locate(e,Vector2i(74,74));await select_target(e,r,Vector2i(74,74))
 reply=await region_check(g,e,r)
 check(reply.get("ok",false) and r.preview_data.get("surfaceChanges",0)==1 and r.preview_data.get("terrainChanges",-1)==0 and not r.apply_button.disabled,"Actual region appearance-only preview")
 await visible_click(e,r.apply_button);await process_frame
 check(e.model.surfaces.get(Vector2i(74,74))=="grass" and e.model.terrain.is_empty(),"Actual native region copy applied")
 e.undo();reply=await validate(g,e);check(reply.hash==all_hash,"Appearance region Undo exact")
 e.set_paint_mode(0);await process_frame
 var source=e.validated.canonical
 await button_click(e.tools_button);await process_frame
 await visible_click(e,named_button(e.sidebar_items,"Apply edit batch…"))
 var batch=e.batch_panel
 var ops=[{"op":"paste_region","sourceScenario":source,"sourceHash":all_hash,"source":[50,50,1,1],"destination":[75,75],"transform":"copy","layers":["surfaces"],"seatMap":[]}]
 reply=await batch_preview(g,e,JSON.stringify(ops))
 check(reply.get("ok",false) and batch.preview_data.get("surfaceChanges",0)==1 and batch.preview_data.get("terrainChanges",-1)==0,"Actual native paste review separate appearance")
 await button_click(batch.apply_button);await process_frame
 check(e.model.surfaces.get(Vector2i(75,75))=="grass" and e.model.terrain.is_empty(),"Actual native paste applied")
 e.undo();reply=await validate(g,e);check(reply.hash==all_hash,"Appearance paste Undo exact")
 await button_click(e.tabs[0]);await process_frame
 await visible_click(e,named_button(e.sidebar_items,"Clear authored edits"))
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide();await process_frame
 reply=await validate(g,e)
 check(e.model.surfaces.is_empty() and not reply.has("surfaceMask"),"Actual native Clear appearance and absent mask")
 e.undo();reply=await validate(g,e);check(reply.hash==all_hash,"Native Clear Undo exact")
 return reply
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1920,1080)
 var g=ReturnGame.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","V6 native TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var real=Renderer.new(g.world);real.configure_models();g.vis=real;g.db=real.db
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e);var c=e.map_canvas
 await button_click(e.version_button);e.version_menu.id_pressed.emit(12);await process_frame
 if e.confirmation.visible:e.confirmation.confirmed.emit();e.confirmation.hide()
 var reply_packet=await validate(g,e)
 check(e.model.v6() and reply_packet.get("ok",false) and not reply_packet.has("surfaceMask"),"New explicit V6 empty appearance unchanged")
 await button_click(e.map_button);await process_frame
 await choose(e.map_setup_panel.map_picker,Draft.MAP_KEYS.find("heartland"))
 await choose(e.map_setup_panel.size_picker,5)
 await choose(e.map_setup_panel.kind,1);await choose(e.map_setup_panel.opening,1)
 reply_packet=await validate(g,e)
 check(reply_packet.n==448 and c.is_rendered(),"Actual Colossal V6 preview")
 await button_click(e.tabs[1]);await process_frame;await choose(e.player_panel.human_picker,1);reply_packet=await validate(g,e)
 check(not e.host_button.disabled and "exact validated file" in e.host_button.tooltip_text,"Validated two-human V6 Host available")
 # Local-render fixture has no relay: exercise invalid/stale no-send only.
 e.model.painting=true;e.refresh_controls()
 var before_host=g.sent.size();e.host_room();e.join_code("TEST")
 check(e.host_button.disabled and g.sent.size()==before_host,"Unvalidated V6 Host/Join send no packets")
 e.model.painting=false;e.refresh_controls()
 check(e.is_valid() and not e.host_button.disabled,"Validated V6 Host restored without sending")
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
 var before=reply_packet.hash;var oldraw=c.raw.duplicate();var old_rebuild=c.world_view.vis.editor_terrain_rebuilds;var first_history=e.model.past.size()
 await choose(e.brush_size_picker,5)
 var centers=[Vector2i(50,50),Vector2i(61,50),Vector2i(50,61),Vector2i(61,61)]
 var types=["surface-grass","surface-dead_grass","surface-desert","surface-snow"]
 for i in 4:
  await appearance(e,types[i],centers[i]);reply_packet=await validate(g,e)
  var mask=SurfaceGround.surface_mask(reply_packet,448)
  check(mask.size()==448*448 and mask[centers[i].x+centers[i].y*448]==i+1,"Actual canonical appearance raster "+str(i))
  check(c.raw==oldraw and c.world_view.vis.editor_terrain_rebuilds==old_rebuild,"Appearance only must not rebuild terrain/hills")
 check(e.model.surfaces.size()==4*121 and e.model.terrain.is_empty(),"Four exact 11×11 appearance brushes")
 var all_hash=reply_packet.hash
 var material=c.world_view.vis.surface.material_override
 check(material.get_shader_parameter("has_authored_surface")==true and material.get_shader_parameter("authored_surface") is ImageTexture,"Existing native material accepts mask")
 check(g.terrain_edges=="smooth" and material.get_shader_parameter("feather_authored_surface")==true,"V6 actual authored materials default Smooth")
 var tex=material.get_shader_parameter("authored_surface")
 check(tex.get_width()==448 and tex.get_height()==448,"Single bounded R8 mask")
 var snapshot=tex.get_image().get_data()
 check(snapshot==SurfaceGround.surface_mask(reply_packet,448),"Actual renderer exact R8 data")
 var style_data=e.model.serialized().duplicate(true);var style_history=e.model.past.duplicate(true);var style_rev=e.model.revision;var style_sent=g.sent.size();var style_writes=g.profile_writes;var normal_profile=g.profile.duplicate(true)
 for display in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=display;g.size=Vector2(display);e.arrange();await process_frame;await process_frame
  check(Rect2(Vector2.ZERO,Vector2(display)).encloses(c.get_global_rect()),"V6 canvas fits "+str(display))
  check(e.navigation.visible and not e.navigation.get_global_rect().intersects(c.get_global_rect()),"Persistent overview does not occlude")
  var snow=named_button(e.sidebar_items,"Snow")
  e.sidebar.ensure_control_visible(snow);await process_frame
  check(snow.is_visible_in_tree(),"Appearance controls accessible "+str(display))
  var edge=e.surface_edge_picker
  e.sidebar.ensure_control_visible(edge);await process_frame
  check(is_instance_valid(edge) and edge.is_visible_in_tree() and edge.item_count==2 and e.side.get_global_rect().encloses(edge.get_global_rect()),"Actual local edge control accessible "+str(display))
  await choose(edge,1)
  check(g.terrain_edges=="crisp" and material.get_shader_parameter("feather_authored_surface")==false,"Actual native Crisp toggle "+str(display))
  await choose(edge,0)
  check(g.terrain_edges=="smooth" and material.get_shader_parameter("feather_authored_surface")==true,"Actual native Smooth toggle "+str(display))
  check(material.get_shader_parameter("authored_surface")==tex and c.world_view.vis.editor_terrain_rebuilds==old_rebuild and e.model.serialized()==style_data and e.model.past==style_history and e.model.revision==style_rev and e.validated.hash==all_hash and g.sent.size()==style_sent,"Local edge toggle never rebuilds, edits or sends data")
 check(g.profile==normal_profile and g.profile_writes==style_writes+6,"Only explicit local appearance choices persisted")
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
 await choose(e.brush_size_picker,0);await appearance(e,"erase-surface",centers[0]);reply_packet=await validate(g,e)
 check(not e.model.surfaces.has(centers[0]),"Actual erase appearance")
 await button_click(e.undo_button);reply_packet=await validate(g,e);check(reply_packet.hash==all_hash,"Actual Undo exact authored appearance")
 await button_click(e.redo_button);reply_packet=await validate(g,e);check(reply_packet.hash!=all_hash,"Actual Redo exact appearance")
 await button_click(e.undo_button);reply_packet=await validate(g,e)
 check(reply_packet.hash==all_hash and e.model.past.size()==first_history+4,"Undo retained exact independent brush history")
 reply_packet=await extra_authoring(g,e,all_hash)
 check(reply_packet.get("hash","")==all_hash,"All native appearance tools preserve exact undo baseline")
 var path="user://v6-surface-proof-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 check(e.write_file(path) and FileAccess.get_sha256(path)==all_hash,"Exact native V6 export")
 var old=e
 await choose(e.surface_edge_picker,1)
 check(g.terrain_edges=="crisp" and c.world_view.vis.surface.material_override.get_shader_parameter("feather_authored_surface")==false,"Crisp local preference selected before Playtest")
 g.vis=Art.new();g.terrain_surface="snow"
 e.playtest(false)
 check(await until(func():return g.page=="game" and g.session.get("scenarioHash","")==all_hash,"Actual V6 playtest"),"Exact V6 Playtest")
 var init={}
 for row in g.received:
  if row.get("init",false) and row.get("scenarioHash","")==all_hash:init=row
 check(not init.is_empty() and init.get("surfaceMask","")==reply_packet.surfaceMask and init.get("terrain","")==reply_packet.preview,"Actual match init identical appearance and terrain")
 if not init.is_empty():
  # Render the accepted actual game init using normal native battlefield
  # (not editor material or generated substitute art), with local snow.
  real.battlefield(init,"snow")
  var live=real.surface.material_override
  check(live.get_shader_parameter("has_authored_surface") and live.get_shader_parameter("climate")==3 and live.get_shader_parameter("authored_surface").get_image().get_data()==snapshot,"Actual game material, authored tiles override local snow")
  check(not live.get_shader_parameter("feather_authored_surface"),"Actual local game material retains Crisp preference")
  var live_tex=live.get_shader_parameter("authored_surface");real.set_surface_edges("smooth")
  check(live.get_shader_parameter("feather_authored_surface") and live.get_shader_parameter("authored_surface")==live_tex,"Actual game setting changes only existing shader uniform")
  check(real.mini.get_image()!=null,"Actual match minimap produced")
  # The TCP fixture's Main deliberately stubs the gameplay viewport. Put
  # the actual normal material scene in its own real visible viewport,
  # and sample its raster before saving. Never accept a blank screenshot.
  var vp=SubViewport.new();vp.size=Vector2i(1920,1080);vp.own_world_3d=true;vp.render_target_update_mode=SubViewport.UPDATE_ALWAYS
  root.add_child(vp);g.world.reparent(vp,false)
  var cam=Camera3D.new();vp.add_child(cam);cam.projection=Camera3D.PROJECTION_ORTHOGONAL;cam.size=vp.size.y/(28.28427*1.25);cam.far=900.;cam.current=true
  var focus=Vector3(55.5,-.025,55.5);cam.position=focus+Vector3(1.,.81649658,1.)*190.;cam.look_at(focus)
  for i in 3:
   await process_frame
   if DisplayServer.get_name()!="headless":await RenderingServer.frame_post_draw
  if DisplayServer.get_name()!="headless":
   var im=vp.get_texture().get_image();check(im!=null and im.get_width()==1920,"Actual game-material viewport pixels")
   var swatches=[]
   for point in centers+[Vector2i(44,44)]:
    var at=Vector2i(cam.unproject_position(Vector3(point.x+.5,-.025,point.y+.5)))
    var col=Color(0,0,0,0)
    for y in range(-5,6):
     for x in range(-5,6):col+=im.get_pixelv(at+Vector2i(x,y))
    swatches.append(col/121.)
   check(swatches[0].g>swatches[0].r and swatches[1].r>swatches[1].g and swatches[2].r>swatches[2].g and swatches[3].b>swatches[3].r and swatches[4].b>swatches[4].r,"Actual live material color classes and unpainted local snow: "+str(swatches))
   var out=OS.get_environment("AON_EDITOR_WORLD_SCREENSHOT")
   if out!="":check(im.save_png(out.path_join("V6-Surface-Actual-Match-Material.png"))==OK,"Actual nonblank match-material capture")
  g.world.reparent(g,false);vp.queue_free();real.set_surface_edges("crisp");real.reset()
 check(g.can_return_to_scenario_editor(),"Actual V6 editor parked")
 check(await until(func():return g.state.has("tick"),"Actual game snapshot before Return"),"Actual game reached playable state")
 g.hold_pause_ack=true;g.menu();await process_frame
 var return_button=named_button(g.ui,"Return to editor")
 check(is_instance_valid(return_button),"Actual native Return to editor button")
 if is_instance_valid(return_button):await return_during_pause_ack(g,return_button)
 check(await until(func():return g.page=="scenario" and g.scenario_editor==old,"Actual native Return game reset"),"Actual Return to editor completed")
 check(g.scenario_editor==old and old.is_valid() and old.validated.hash==all_hash and old.model.surfaces.size()==484,"Actual V6 return preserves canonical exact")
 check(g.terrain_edges=="crisp" and old.surface_edge_picker.selected==1 and not old.map_canvas.world_view.vis.surface.material_override.get_shader_parameter("feather_authored_surface"),"Actual parked editor returns with exact local Crisp preference")
 await choose(old.surface_edge_picker,0)
 check(old.validated.hash==all_hash and old.map_canvas.world_view.vis.surface.material_override.get_shader_parameter("feather_authored_surface"),"Actual returned editor Smooth unchanged canonical")
 var library_path="user://scenarios/"+e.safe_name()+"-"+all_hash.left(16)+".json"
 var existed_before=FileAccess.file_exists(library_path)
 e.save_local()
 check(FileAccess.file_exists(library_path) and FileAccess.get_sha256(library_path)==all_hash,"Actual local Library V6 saved file")
 e.open_library();await process_frame;await process_frame
 check(is_instance_valid(e.library) and e.library.rows.any(func(row):return row.name==library_path.get_file()),"Actual Library lists V6 file")
 var import_start=g.sent.size()
 if is_instance_valid(e.library):
  var index=e.library.rows.find_custom(func(row):return row.name==library_path.get_file())
  if index>=0:
   e.library.list.select(index);e.library.list.item_selected.emit(index);await process_frame
   check(not e.library.open_button.disabled,"Library actual V6 metadata preflight")
   await button_click(e.library.open_button);await process_frame
 var import_id=last_request(g,"scenario_preview",import_start)
 check(import_id>0,"Actual Library Open emitted validation request")
 var imported=await packet(g,import_id)
 print("V6 Library actual response id=",import_id," ok=",imported.get("ok",false)," error=",imported.get("error","")," reply SHA=",imported.get("hash","")," accepted SHA=",e.validated.get("hash","")," pending=",e.import_pending," rev=",e.model.revision," accepted rev=",e.validated.get("rev",-1)," appearance cells=",e.model.surfaces.size()," notice=",e.notice)
 check(imported.get("ok",false) and imported.get("hash","")==all_hash,"Actual Library service exact canonical reply")
 check(await until(func():return e.is_valid() and e.validated.hash==all_hash and e.model.surfaces.size()==484,"Actual V6 reopened document accepted",10.),"Actual V6 Library exact reopen")
 if not existed_before:DirAccess.remove_absolute(ProjectSettings.globalize_path(library_path))
 DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
 print("Pass: V6 real native brush controls, four authored materials, exact TCP preview/playtest/export/return, three resolutions and bounded renderer.")
 g.queue_free();await process_frame;quit(0 if failures==0 else 1)
