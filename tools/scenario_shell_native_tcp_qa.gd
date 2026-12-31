extends "res://tools/scenario_native_v4_tcp_qa.gd"
const RealDeck=preload("res://command.gd")
func safe_layout(e,display):
 var bounds=Rect2(Vector2.ZERO,display)
 for n in [e.header,e.version_button,e.name_box,e.validation_badge,e.back,e.side,e.canvas_bar,e.map_canvas,e.inspector,e.status_box,e.navigation]+e.workspace_buttons+e.footer:
  check(bounds.encloses(n.get_global_rect()),"workspace control outside "+str(display)+" : "+str(n))
 check(not e.map_canvas.get_global_rect().intersects(e.navigation.get_global_rect()),"overview obscures actual canvas")
 for n in [e.navigation.map_view,e.navigation.x_box,e.navigation.y_box,e.navigation.jump_button,e.navigation.fit_button,e.navigation.status]:
  check(e.navigation.get_global_rect().encloses(n.get_global_rect()),"navigation control outside dock: "+str(n))
 check(not e.map_canvas.get_global_rect().intersects(e.inspector.get_global_rect()),"lower inspector obscures actual canvas")
 check(e.map_canvas.get_global_rect().end.y<e.inspector.get_global_rect().position.y and e.map_canvas.get_global_rect().position.x>e.side.get_global_rect().end.x,"continuous center map geometry")
 var canvas_controls=[e.minus,e.plus,e.fit_button,e.grid_button,e.undo_button,e.redo_button,e.mask_button,e.navigation_button,e.canvas_hint]
 for i in canvas_controls.size():
  var a=canvas_controls[i]
  check(e.canvas_bar.get_global_rect().encloses(a.get_global_rect()),"canvas toolbar control outside: "+str(a)+" "+str(a.get_global_rect())+" / "+str(e.canvas_bar.get_global_rect()))
  for j in range(i+1,canvas_controls.size()):check(not a.get_global_rect().intersects(canvas_controls[j].get_global_rect()),"canvas toolbar controls overlap at "+str(display)+": "+str(a)+" "+str(a.get_global_rect())+" / "+str(canvas_controls[j])+" "+str(canvas_controls[j].get_global_rect()))
 if e.paint_mode==1 and e.model.v3():
  var p=e.object_panel
  check(e.object_dock.visible and not e.sidebar.visible and e.object_inspector.visible,"split catalog and inspector visible")
  check(e.side.get_global_rect().encloses(p.list.get_global_rect()) and p.list.size.y>=110,"actual catalog list usable")
  for n in [p.owner_picker,p.place_button,p.cancel_button,p.erase_site,p.erase_unit,p.erase_berth,p.detail_scroll]:
   if n.is_visible_in_tree():check(e.object_inspector.get_global_rect().encloses(n.get_global_rect()),"lower actual inspector control outside dock: "+str(n)+" at "+str(display))
 for b in e.workspace_buttons+e.footer:
  var font=b.get_theme_font("font");var fs=b.get_theme_font_size("font_size")
  check(font.get_string_size(b.text,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x<=b.size.x-12,"workspace/document button clipped: "+b.text+" at "+str(display))
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=ReturnGame.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual shell TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var artless_deck=g.deck;g.deck=RealDeck.new(g)
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):g.queue_free();quit(1);return
 var p=await validate(g,e);var canvas=e.map_canvas
 check(e.workspace_buttons.map(func(b):return b.text)==["Map","Terrain","Players","Teams","Objects","Match rules","Tools","Objectives & triggers","Rooms"],"actual full-width supported workspace modes")
 check(e.objects_button.disabled and e.trigger_button.disabled and e.navigation.visible and e.navigation.current,"V1 unavailable modes and default validated minimap")
 safe_layout(e,Vector2(1024,600))
 await button_click(e.map_button);await process_frame
 check(e.tab==2 and e.config_section=="map" and e.map_canvas==canvas and named_button(e.sidebar_items,"New random seed")!=null,"actual V1 Map mode")
 await button_click(e.tabs[2]);await process_frame
 check(e.config_section=="rules" and option_tooltip(e.sidebar_items,"Starting supplies")!=null,"actual distinct Match rules mode")
 await button_click(e.tools_button);await process_frame
 check(e.config_section=="tools" and named_button(e.sidebar_items,"Quick-start templates…")!=null and named_button(e.sidebar_items,"Apply edit batch…")!=null,"actual dedicated authoring Tools")
 p=await change_version(g,e,3)
 await button_click(e.objects_button);await process_frame
 check(e.model.config.version==2 and e.sidebar.visible and not e.object_inspector.visible and option_tooltip(e.sidebar_items,"Civilian type")!=null,"V2 actual civilian fallback")
 p=await change_version(g,e,7)
 check(e.model.v4() and not e.objects_button.disabled and not e.trigger_button.disabled,"V4 actual supported modes")
 await button_click(e.map_button);await process_frame
 await choose(e.map_setup_panel.map_picker,Draft.MAP_KEYS.find("heartland"))
 await choose(e.map_setup_panel.kind,1);await choose(e.map_setup_panel.opening,1);p=await validate(g,e)
 await button_click(e.tabs[1]);await process_frame
 await choose(e.player_panel.human_picker,1);p=await validate(g,e)
 for i in 2:
  await choose(e.player_panel.seat_picker,i);await click_start_placement(e)
  await tile(e,Vector2i(40,40) if i==0 else Vector2i(140,140));p=await validate(g,e)
 var initial=p.hash
 await button_click(e.objects_button);await process_frame
 if not await until(func():return e.catalog_current() and is_instance_valid(e.object_panel),"real owner-scoped catalog"):g.queue_free();quit(1);return
 var panel=e.object_panel
 var worker=await palette_row(g,e,0,"unit","worker")
 check(worker.get("available",false) and panel.selected_key=="unit:worker","actual worker palette selection")
 var selected=panel.list.get_selected_items()
 check(selected.size()==1 and panel.list.get_item_icon(selected[0]) is AtlasTexture,"actual installed worker illustration icon")
 if selected.size()==1 and panel.list.get_item_icon(selected[0]) is AtlasTexture:
  var icon=panel.list.get_item_icon(selected[0]);check(icon.atlas==g.deck.illustrations.worker[0] and icon.region==g.deck.illustrations.worker[1],"no substitute palette art")
 # Mode switch keeps the same list/filter/selection and camera but clears
 # the armed tool so a later canvas click cannot inadvertently place it.
 await button_click(panel.place_button)
 var z=e.map_canvas.zoom;var pan=e.map_canvas.pan
 await button_click(e.map_button);await process_frame
 check(e.object_active.is_empty() and not e.can_click_map() and e.map_canvas==canvas and e.map_canvas.zoom==z and e.map_canvas.pan==pan,"mode switch clears arm, preserves canvas")
 await button_click(e.objects_button);await process_frame
 check(e.object_panel==panel and panel.search.text=="worker" and panel.selected_key=="unit:worker" and e.object_active.is_empty(),"persistent actual left catalog selection/search")
 var unchanged=e.model.revision;await tile(e,Vector2i(42,45))
 check(e.model.revision==unchanged,"unarmed object click does not author")
 await button_click(panel.place_button);await tile(e,Vector2i(42,45));p=await validate(g,e)
 check(e.model.units.get(Vector2i(42,45),[])==[0,"worker"] and p.hash!=initial,"actual neutral worker authored and validated")
 var worker_hash=p.hash
 await button_click(e.undo_button);p=await validate(g,e);check(p.hash==initial and e.model.units.is_empty(),"native Undo exact prior canonical")
 await button_click(e.redo_button);p=await validate(g,e);check(p.hash==worker_hash,"native Redo exact canonical")
 var home=await palette_row(g,e,0,"site","home")
 check(home.get("available",false),"actual existing civilian home")
 await button_click(panel.place_button);await tile(e,Vector2i(34,36));p=await validate(g,e)
 check(e.model.sites.get(Vector2i(34,36),[])==[0,"home"],"actual neutral home authored")
 var hash=p.hash;var doc=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true)
 for display in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(display);g.size=display;e.arrange();await process_frame;await process_frame
  safe_layout(e,display)
  check(e.validated.hash==hash and e.model.serialized()==doc and e.model.past==history,"responsive shell did not alter draft")
  check(e.navigation.visible and e.navigation.current and e.navigation.raster==e.map_canvas.base_texture,"persistent current validated dock raster")
  var target=Vector2i(80,80)
  await click(e.navigation.map_view.global_position+e.navigation.map_view.point_at(target))
  check(e.map_canvas.tile_at(e.map_canvas.size*.5)==target and e.model.serialized()==doc,"dock exact center, no paint")
  var capture=OS.get_environment("AON_QA_SHELL_CAPTURE")
  if not capture.is_empty() and DisplayServer.get_name()!="headless":
   panel.search.text="";panel.search.text_changed.emit("");await process_frame
   e.map_canvas.fit();e.map_canvas.zoom_by(1.8,e.map_canvas.size*.5);e.navigation.recenter(Vector2i(42,45));await process_frame
   root.get_texture().get_image().save_png(capture+"/scenario-shell-"+str(int(display.x))+"x"+str(int(display.y))+".png")
 # Actual typed save and export preserve exact authoritative bytes.
 await button_click(e.save_button)
 check(e.saved_hash==hash and Array(DirAccess.get_files_at("user://scenarios")).any(func(name):return FileAccess.get_sha256("user://scenarios/"+name)==hash),"actual local Save exact validated hash")
 var out=ProjectSettings.globalize_path("user://shell-preview-export.json")
 await button_click(e.export_button);check(e.file_dialog.visible,"actual native export dialog")
 e.file_dialog.file_selected.emit(out);e.file_dialog.hide();await process_frame
 check(FileAccess.get_sha256(out)==hash and e.host_button.disabled==false,"exact export and host readiness")
 # The existing real playtest/return path remains usable from the new shell.
 g.deck=artless_deck
 await button_click(e.tabs[1]);await process_frame
 await button_click(e.play_button)
 check(await until(func():return g.page=="game" and g.can_return_to_scenario_editor() and not g.state.is_empty(),"actual shell playtest init"),"actual selected-seat playtest")
 g.end_match()
 check(await until(func():return g.page=="scenario" and g.scenario_editor==e,"actual shell Return"),"actual Return to persistent editor")
 check(e.model.serialized()==doc and e.model.past==history and e.validated.hash==hash and e.map_canvas==canvas,"Return preserves exact authored document/history/canvas")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual scenario shell, three sizes, persistent roster+inspector, installed icon, default dock navigation, real neutral placements/UndoRedo/save/export/playtest Return")
 quit(int(failures>0))
