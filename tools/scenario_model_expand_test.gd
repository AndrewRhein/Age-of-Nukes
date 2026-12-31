extends "res://tools/scenario_model_preview_test.gd"
# Real native modal input over the existing scenario object palette. The
# enlarged viewer must retain the same stage, model, angle and armed intent.
func settle():
 await process_frame;await process_frame;await process_frame
func keypress(code:int,ctrl=false):
 for down in [true,false]:
  var event=InputEventKey.new();event.keycode=code;event.pressed=down;event.ctrl_pressed=ctrl
  root.push_input(event,true);await process_frame
func open_view(view):
 await button_click(view.enlarge_button);await settle()
 check(view.preview_open() and view.stage.get_parent()==view.expand_holder,"Native preview click did not expand same stage")
 return view.preview_open()
func expanded_bounds(e,view):
 var window=e.get_global_rect();var panel=view.expand_panel.get_global_rect()
 check(view.expand_overlay.get_global_rect()==window and window.encloses(panel),"Expanded modal outside current viewport")
 var controls=[view.expand_title,view.expand_note,view.expand_close,view.expand_holder,view.expand_footer]
 for i in controls.size():
  check(panel.encloses(controls[i].get_global_rect()),"Expanded control outside panel "+str(controls[i]))
  for j in range(i+1,controls.size()):
   check(not controls[i].get_global_rect().intersects(controls[j].get_global_rect()),"Expanded controls overlap")
 var stage=view.stage
 check(stage.size.x>=350 and stage.size.y>=270 and stage.size.x<=650 and stage.size.y<=475,"Expanded stage not meaningfully large or not bounded "+str(stage.size))
 check(stage.viewport.own_world_3d and stage.viewport.msaa_3d==Viewport.MSAA_4X,"Expanded stage lost isolated tech-tree presentation")
 check(root.gui_get_focus_owner()==view.expand_close,"Expanded viewer did not trap keyboard focus")
func same_stage(view,stage,viewport,parts,builds):
 check(view.stage==stage and stage.viewport==viewport and stage.turn.get_children()==parts and view.selection_builds==builds,"Enlarging rebuilt or replaced stage/model/resources")
func shot(name):
 var folder=OS.get_environment("AON_QA_CAPTURE")
 if folder.is_empty() or DisplayServer.get_name()=="headless":return
 for i in 10:await process_frame
 await RenderingServer.frame_post_draw
 check(root.get_texture().get_image().save_png(folder+"/"+name+".png")==OK,"Native screenshot failed")
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 var fixture=OS.get_environment("AON_QA_PREVIEW_FIXTURE")=="1"
 if not await until(func():return g.ready_net and g.page=="home","actual enlarged model TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 if fixture:g.vis=FixtureArt.new(g.db)
 else:
  check(FileAccess.file_exists("res://data/meshes.bin"),"Actual imported game meshes missing")
  if failures:g.queue_free();quit(1);return
  g.vis=preload("res://visuals.gd").new(g.world);g.vis.configure_models();g.db=g.vis.db
 if DisplayServer.get_name()!="headless":
  RenderingServer.global_shader_parameter_set("map_edge",317.)
  RenderingServer.global_shader_parameter_set("field_atmosphere",2)
  RenderingServer.global_shader_parameter_set("view_zoom",1.31)
 var globals=await globals_probe()
 g.open_scenario_editor();await process_frame
 var e=g.scenario_editor;e.map_canvas.set_rendered(false);e.new_draft(5)
 var config=e.model.config.duplicate(true)
 config.name="Civilian model inspection";config.template.map="heartland";config.template.kind="blank";config.template.opening="minimal"
 e.change_config(config,true);e.name_box.text=config.name
 var before=await validate(g,e)
 if not before.get("ok",false):g.queue_free();quit(1);return
 e.select_workspace("objects",false)
 if not await palette_ready(e,0):g.queue_free();quit(1);return
 var p=e.object_panel;var civ=e.nation_keys().find(e.model.config.seats[0].civ)
 await selected(e,"worker","unit");check_model(e,"worker",civ,0)
 var view=p.catalog_preview;var stage=view.stage;var viewport=stage.viewport;var parts=stage.turn.get_children();var builds=view.selection_builds
 await button_click(p.place_button);check(e.object_active.get("kind")=="worker","Could not arm actual worker placement")
 var armed=e.object_active.duplicate(true);var revision=e.model.revision;var digest=e.validated.hash;var sent=g.sent.size()
 for size in [[1024,600],[1600,900],[1920,1080]]:
  await bounds(g,e,size[0],size[1])
  if not await open_view(view):g.queue_free();quit(1);return
  expanded_bounds(e,view);same_stage(view,stage,viewport,parts,builds)
  var angle=stage.angle;stage._process(.1);check(stage.angle!=angle,"Same expanded model stopped rotating")
  check(not e.can_click_map(),"Map placement remained eligible under modal")
  await tile(e,Vector2i(60,60));e.map_click(Vector2i(60,60))
  await click(p.cancel_button.get_global_rect().get_center())
  await keypress(KEY_Z,true)
  check(e.model.revision==revision and e.validated.hash==digest and e.object_active==armed and g.sent.size()==sent,"Modal click/hotkey altered armed placement or draft")
  if size[0]==1024:await keypress(KEY_ESCAPE)
  else:await button_click(view.expand_close)
  await settle()
  check(not view.preview_open() and stage.get_parent()==view.compact_picture and stage.is_processing(),"Native close did not return compact rotating stage")
  same_stage(view,stage,viewport,parts,builds)
  check(e.object_active==armed and e.model.revision==revision and e.validated.hash==digest,"Closing viewer canceled armed placement")
 # Repeat the actual native open/close, never retain an extra stage or overlay.
 var child_count=e.get_child_count()
 for i in 8:
  if not await open_view(view):g.queue_free();quit(1);return
  await button_click(view.expand_close);await settle()
  same_stage(view,stage,viewport,parts,builds)
  check(e.get_child_count()==child_count and e.object_active==armed,"Repeated viewer left extra node or changed intent")
 # Existing explicit Cancel remains a real reachable native button.
 await button_click(p.cancel_button)
 check(e.object_active.is_empty(),"Existing explicit Cancel no longer works")
 await selected(e,"home","site")
 check_model(e,"home",civ,0)
 if not await open_view(view):g.queue_free();quit(1);return
 # An actual external catalog scope change must close the old modal; no
 # retained stale model can masquerade as another owner's current catalog.
 p.owner_picker.select(1);p.owner_picker.item_selected.emit(1)
 await settle();check(not view.preview_open(),"Owner change retained expanded stale model")
 if not await palette_ready(e,1):g.queue_free();quit(1);return
 await selected(e,"worker","unit");check_model(e,"worker",e.nation_keys().find(e.model.config.seats[1].civ),1)
 if not await open_view(view):g.queue_free();quit(1);return
 await selected(e,"home","site")
 check(not view.preview_open() and view.shown_info.get("role")=="home","New catalog row retained stale modal/model")
 if not await open_view(view):g.queue_free();quit(1);return
 e.select_tab(3,false);await settle()
 check(not view.preview_open() and not stage.is_processing() and viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"Room page retained model overlay/render")
 e.select_workspace("objects",false)
 if not await palette_ready(e,1):g.queue_free();quit(1);return
 await selected(e,"worker","unit")
 if not await open_view(view):g.queue_free();quit(1);return
 e.park_for_playtest();await settle()
 check(not view.preview_open() and not stage.is_processing() and viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"Parked editor retained modal/render")
 e.resume_after_playtest();await settle()
 check(stage.is_processing() and not view.preview_open(),"Playtest return did not restore compact preview")
 # Actual native UI renders both modes from the same role and stage.
 if not await select_owner(e,0):g.queue_free();quit(1);return
 await selected(e,"home","site");await bounds(g,e,1600,900)
 if DisplayServer.get_name()!="headless" and not OS.get_environment("AON_QA_CAPTURE").is_empty():
  check(e.map_canvas.set_rendered(true),"Actual rendered world unavailable")
  e.map_canvas.center_on_tile(Vector2i(52,52));e.map_canvas.zoom_by(1.5,e.map_canvas.size*.5)
  await shot("compact-house")
  if not await open_view(view):g.queue_free();quit(1);return
  await shot("expanded-house")
  await keypress(KEY_ESCAPE);await settle();e.map_canvas.set_rendered(false)
 await selected(e,"worker","unit");await button_click(p.place_button)
 await open_view(view);await keypress(KEY_ESCAPE)
 await tile(e,Vector2i(60,60));var placed=await validate(g,e)
 check(placed.get("ok",false) and e.model.units.get(Vector2i(60,60),[])==[0,"worker"],"Actual worker placement after viewer close failed")
 e.undo();var undone=await validate(g,e);check(undone.get("hash","")==before.hash,"Exact Undo changed")
 if DisplayServer.get_name()!="headless":
  check(await globals_probe()==globals,"Actual shader global sentinel changed")
  RenderingServer.global_shader_parameter_set("map_edge",208.);RenderingServer.global_shader_parameter_set("field_atmosphere",0);RenderingServer.global_shader_parameter_set("view_zoom",1.)
 await selected(e,"worker","unit")
 await open_view(view)
 var last_overlay=view.expand_overlay
 g.queue_free();await settle()
 check(not is_instance_valid(last_overlay),"Destroyed editor orphaned expanded overlay")
 if not failures:print("Pass: actual native expanded scenario model, same stage/parts/rotation, 3 sizes, armed intent and input isolation, owner/selection/cancel/room/park/destroy, exact worker placement/Undo ("+("source-only fixture" if fixture else "existing real game meshes")+")")
 quit(int(failures>0))
