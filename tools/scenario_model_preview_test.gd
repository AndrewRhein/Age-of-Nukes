extends "res://tools/scenario_native_v3_tcp_qa.gd"
# Actual native catalog entry point, private tech-tree mesh stage and TCP
# authoring. A source-only preflight can use explicit test meshes; the
# release gate (default) always uses the existing imported game art.
class FixtureArt extends RefCounted:
 var db:Dictionary
 var meshes:Array=[BoxMesh.new(),BoxMesh.new(),BoxMesh.new()]
 var base_mats:Array=[]
 var textures={}
 func _init(data):
  db=data.duplicate(true)
  for c in db.colors:
   var mat=StandardMaterial3D.new();mat.albedo_color=Color(c);base_mats.append(mat)
  db.catalog.worker={"studyMesh":0}
  db.catalog.home={"studyMesh":1}
 func native_model(k,civ):return {"studyMesh":2} if k=="worker" and civ==1 else db.catalog.get(k,{})
 func model_for(k,civ,_seat):return native_model(k,civ)
func selected(e,kind,layer):
 var panel=e.object_panel
 panel.search.text=kind;panel.search.text_changed.emit(kind);await process_frame
 for i in panel.rows.size():
  if panel.rows[i].id==kind and panel.rows[i].layer==layer:
   panel.list.select(i);panel.list.item_selected.emit(i);await process_frame;await process_frame;return true
 check(false,"Actual backend palette lacks "+kind);return false
func bounds(g,e,w,h):
 root.size=Vector2i(w,h);g.size=Vector2(w,h);e.arrange()
 await process_frame;await process_frame;await process_frame
 var p=e.object_panel
 var controls=[p.owner_picker,p.place_button,p.cancel_button,p.erase_site,p.erase_unit,p.erase_berth,p.detail_scroll,p.catalog_preview]
 for i in controls.size():
  var a=controls[i]
  if not a.is_visible_in_tree():continue
  check(e.object_inspector.get_global_rect().encloses(a.get_global_rect()),"Inspector overflow at %dx%d: %s %s"%[w,h,str(a),str(a.get_global_rect())])
  for j in range(i+1,controls.size()):
   var b=controls[j]
   if b.is_visible_in_tree():check(not a.get_global_rect().intersects(b.get_global_rect()),"Inspector controls overlap %dx%d: %s / %s"%[w,h,str(a),str(b)])
 var stage=p.catalog_preview.stage
 check(stage.size.x>=60 and stage.size.y>=45 and stage.size.x<=150 and stage.size.y<=160,"Bounded model viewport %s at %dx%d"%[str(stage.size),w,h])
 if w>=1600 and h>=900:check(stage.size.x>=135 and stage.size.y>=108,"Desktop model preview too small: "+str(stage.size))
 check(stage.viewport.own_world_3d and stage.viewport.msaa_3d==Viewport.MSAA_4X,"Model preview not isolated/compact")
func check_model(e,kind,civ,seat):
 var preview=e.object_panel.catalog_preview
 check(preview.is_visible_in_tree() and preview.stage.active,"Existing "+kind+" model not shown")
 check(preview.shown_info.get("role")==kind and preview.shown_info.get("civ")==civ and preview.shown_info.get("color")==int(e.model.config.seats[seat].color),"Incorrect actual role/civ/owner color")
 var model_key=preview.shown_info.get("model_key","")
 var wanted=e.g.vis.model_for(model_key,civ,-1)
 if preview.shown_info.get("shared_fallback",false):wanted=e.g.vis.db.catalog.get(model_key,{})
 check(preview.source_view!=null and preview.source_view.chosen==wanted,"Different model than current nation or documented shared fallback")
 if preview.source_view==null:return
 var parts=preview.static_parts(wanted)
 var nodes=preview.stage.turn.get_children()
 check(nodes.size()==parts.size() and nodes.size()>0,"Missing exact real model parts")
 for i in mini(nodes.size(),parts.size()):
  check(nodes[i] is MeshInstance3D and nodes[i].mesh==e.g.vis.meshes[int(parts[i][0])] and nodes[i].material_override==preview.source_view.paint,"Preview did not reuse exact model mesh and material")
 if preview.source_view.paint is ShaderMaterial:
  check(preview.source_view.paint.get_shader_parameter("team")==e.g.vis.base_mats[int(e.model.config.seats[seat].color)].get_shader_parameter("team"),"Actual owner color paint differed")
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
func capture(e,name):
 var folder=OS.get_environment("AON_QA_CAPTURE")
 if folder.is_empty() or DisplayServer.get_name()=="headless":return
 # Use the actual rendered civilian world when showing the preview. The
 # native authoring assertions still run on the exact overhead tile picker.
 var previous=e.map_canvas.is_rendered()
 check(e.map_canvas.set_rendered(true),"Actual rendered scene unavailable for screenshot")
 if e.map_canvas.is_rendered():
  e.map_canvas.center_on_tile(Vector2i(52,52))
  e.map_canvas.zoom_by(2.,e.map_canvas.size*.5)
 for i in 12:await process_frame
 await RenderingServer.frame_post_draw
 check(root.get_texture().get_image().save_png(folder+"/"+name+".png")==OK,"Native screenshot failed")
 if not previous:e.map_canvas.set_rendered(false)
func modal_preview_roundtrip(g,e,view,fixture):
 var c=e.map_canvas;var w=c.world_view;var old_mode=c.want_rendered
 if not fixture:check(c.set_rendered(true),"Actual main world unavailable for preview/Workbench handoff")
 var stage=view.stage;var ids=stage.turn.get_children().map(func(n):return n.get_instance_id());var key=view.current_key.duplicate()
 var doc=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var rev=e.model.revision;var hash=e.validated.hash;var sent=g.sent.size()
 await button_click(e.trigger_button);await process_frame
 if not is_instance_valid(e.trigger_panel):check(false,"Actual trigger modal unavailable over object preview");return
 var t=e.trigger_panel
 check(t.is_locally_valid(),"Actual normal trigger fixture must close without discard")
 check(view.modal_paused and stage.active and not stage.is_processing() and stage.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"Visible object preview not paused under actual trigger modal")
 if not fixture:check(not c.borrowed_world.is_empty() and t.region_picker.world_view==w and w.get_parent()==t.region_picker and not c.is_rendered(),"Actual single world renderer not borrowed while turntable paused")
 var angle=stage.angle;await create_timer(.2).timeout
 check(stage.angle==angle and view.current_key==key and stage.turn.get_children().map(func(n):return n.get_instance_id())==ids and not stage.is_processing(),"Covered preview rotated or rebuilt its selected rig")
 await button_click(named_button(t,"Close"));await process_frame
 check(not is_instance_valid(e.trigger_panel) and not e.confirmation.visible and c.borrowed_world.is_empty() and (fixture and not is_instance_valid(w) or is_instance_valid(w) and w.get_parent()==c) and not view.modal_paused and stage.is_processing() and stage.active and view.current_key==key and stage.turn.get_children().map(func(n):return n.get_instance_id())==ids,"Released modal failed to restore exact selected turntable")
 check(e.model.serialized()==doc and e.model.past==history and e.model.revision==rev and e.validated.hash==hash and g.sent.size()==sent,"Preview/Workbench modal handoff changed authority")
 if not fixture:c.set_rendered(old_mode)
 print("Pass: actual visible Objects turntable paused "+("in explicit source-only fixture, exact rig/selection/authority restored" if fixture else "while single Workbench world borrowed, exact rig/selection/authority restored"))
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 var fixture=OS.get_environment("AON_QA_PREVIEW_FIXTURE")=="1"
 if not await until(func():return g.ready_net and g.page=="home","actual preview TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 if fixture:g.vis=FixtureArt.new(g.db)
 else:
  check(FileAccess.file_exists("res://data/meshes.bin"),"Actual imported game meshes missing (run existing normal art build)")
  if failures:g.queue_free();quit(1);return
  g.vis=preload("res://visuals.gd").new(g.world)
  g.vis.configure_models();g.db=g.vis.db
 if DisplayServer.get_name()!="headless":
  RenderingServer.global_shader_parameter_set("map_edge",317.)
  RenderingServer.global_shader_parameter_set("field_atmosphere",2)
  RenderingServer.global_shader_parameter_set("view_zoom",1.31)
 var globals=await globals_probe()
 var source_map=g.vis.mapn if not fixture else 0
 var source_palette=g.vis.team_mats.duplicate() if not fixture else []
 var source_fx=g.vis.fx if not fixture else null
 for path in ["res://scenario_model_preview.gd","res://tech_turntable.gd"]:
  check(not FileAccess.get_file_as_string(path).contains("global_shader_parameter_set("),"Preview may not mutate global shaders: "+path)
 g.open_scenario_editor();await process_frame
 var e=g.scenario_editor
 e.map_canvas.set_rendered(false)
 e.new_draft(5)
 var cfg=e.model.config.duplicate(true)
 cfg.name="Civilian model workshop";cfg.template.map="heartland";cfg.template.kind="blank";cfg.template.opening="minimal"
 # A real valid neutral trigger permits a normal no-edit Close. The
 # independent detached-map gate covers the invalid/read-only discard.
 cfg.triggers={"format":"age-of-nukes-scenario-triggers","version":2,"objectives":[{"id":"preview","audience":"all","title":"Preview check","description":""}],"triggers":[{"id":"preview_intro","name":"Preview intro","when":[{"kind":"start"}],"effects":[{"kind":"message","audience":"all","title":"Preview","text":"Editor fixture"}]}]}
 e.change_config(cfg,true);e.name_box.text=cfg.name
 var before=await validate(g,e)
 if not before.get("ok",false):g.queue_free();quit(1);return
 e.select_workspace("objects",false)
 if not await palette_ready(e,0):g.queue_free();quit(1);return
 var p=e.object_panel;var civ0=e.nation_keys().find(e.model.config.seats[0].civ)
 var civ1=e.nation_keys().find(e.model.config.seats[1].civ)
 check(civ0>=0 and civ1>=0 and civ0!=civ1,"Fixture must use actual distinct nation scopes")
 var hash=e.validated.hash;var revision=e.model.revision;var sent=g.sent.size()
 if not await selected(e,"worker","unit"):g.queue_free();quit(1);return
 check_model(e,"worker",civ0,0)
 var view=p.catalog_preview;var stage=view.stage;var angle=stage.angle
 stage._process(.1);check(stage.angle!=angle,"Native turntable does not rotate")
 var builds=view.selection_builds
 for n in 30:p._refresh_details()
 check(view.selection_builds==builds,"Unchanged selection rebuilt actual model")
 check(e.model.revision==revision and e.validated.hash==hash and g.sent.size()==sent and e.object_active.is_empty(),"Inspecting alone changed document or issued action")
 await modal_preview_roundtrip(g,e,view,fixture)
 for size in [[1024,600],[1600,900],[1920,1080]]:
  await bounds(g,e,size[0],size[1])
  if size[0]==1600:await capture(e,"scenario-worker-model")
 if not await selected(e,"home","site"):g.queue_free();quit(1);return
 check_model(e,"home",civ0,0)
 await bounds(g,e,1600,900);await capture(e,"scenario-house-model")
 for n in 12:
  await selected(e,"worker","unit");await selected(e,"home","site")
  check(stage.turn.get_child_count()>0 and stage.turn.get_child_count()<32,"Repeated selection accumulated mesh parts")
 # Missing model never generates a stand-in. Existing icon remains usable.
 var icon=load("res://art/icons.webp")
 check(not view.show_selection(g.vis,"missing_qa_model",civ0,0,icon,"Unavailable model"),"Unknown role produced a false mesh")
 check(not stage.active and stage.turn.get_child_count()==0 and view.illustration.texture==icon and view.caption.text=="Illustration","Truthful existing illustration fallback missing")
 check(not view.show_selection(g.vis,"missing_qa_model",civ0,0,null,"Unavailable model") and view.caption.text=="No 3D model" and not stage.active,"Missing model/name fallback incorrect")
 p.sync_catalog_preview(p._selected());check_model(e,"home",civ0,0)
 # Hold another owner's real response, switch back before accepting it.
 p.owner_picker.select(1);p.owner_picker.item_selected.emit(1);var held_id=e.catalog_request
 check(not view.visible and not stage.active,"Stale nation selection remains visible")
 if held_id>0:
  g.hold_ids[held_id]=true
  if not await until(func():return g.held.has(held_id),"held owner preview catalog"):g.queue_free();quit(1);return
  p.owner_picker.select(0);p.owner_picker.item_selected.emit(0);g.release(held_id)
  if not await palette_ready(e,0):g.queue_free();quit(1);return
  check(not view.visible and e.asset_seat==0,"Stale real response restored prior owner model")
 if not await select_owner(e,1):g.queue_free();quit(1);return
 await selected(e,"worker","unit");check_model(e,"worker",civ1,1)
 if not await select_owner(e,0):g.queue_free();quit(1);return
 await selected(e,"worker","unit");check_model(e,"worker",civ0,0)
 # Existing native Place and map picker remain authoritative.
 await button_click(p.place_button)
 check(e.object_active.get("kind")=="worker","Preview obscured actual Place action")
 await tile(e,Vector2i(60,60));var placed=await validate(g,e)
 check(placed.get("ok",false) and e.model.units.get(Vector2i(60,60),[])==[0,"worker"],"Actual worker placement changed")
 var digest=placed.get("hash","");e.undo();var undone=await validate(g,e)
 check(undone.get("hash","")==before.hash and e.model.units.is_empty(),"Exact Undo changed")
 e.redo();var redone=await validate(g,e)
 check(redone.get("hash","")==digest,"Exact Redo changed")
 var out=ProjectSettings.globalize_path("user://scenario-model-preview-qa.json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==digest,"Exact native export changed")
 DirAccess.remove_absolute(out)
 await selected(e,"worker","unit")
 # Hidden workspace, actual room page and parked Playtest stop rendering.
 e.select_workspace("terrain",false);await process_frame
 check(not stage.is_processing() and stage.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"Hidden workspace still rendering")
 e.select_workspace("objects",false);if not await palette_ready(e,0):g.queue_free();quit(1);return
 await selected(e,"worker","unit")
 e.select_tab(3,false);await process_frame
 check(not stage.is_processing() and stage.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"Room page still rendering")
 e.select_workspace("objects",false);if not await palette_ready(e,0):g.queue_free();quit(1);return
 await selected(e,"home","site")
 e.park_for_playtest();await process_frame
 check(not stage.is_processing() and stage.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"Parked Playtest still rendering")
 e.resume_after_playtest();await process_frame
 check(stage.is_processing() and stage.active,"Restored editor failed to resume selected model")
 if not fixture:check(g.vis.mapn==source_map and g.vis.team_mats==source_palette and g.vis.fx==source_fx,"Editor model preview mutated live renderer map/palette/effects")
 if DisplayServer.get_name()!="headless":
  check(await globals_probe()==globals,"Actual rendered global shader sentinel changed during scenario preview")
  RenderingServer.global_shader_parameter_set("map_edge",208.)
  RenderingServer.global_shader_parameter_set("field_atmosphere",0)
  RenderingServer.global_shader_parameter_set("view_zoom",1.)
 check(e.validated.hash==digest and e.model.serialized().units.size()==1,"Visibility/room/park altered scenario")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native catalog model selection, owner/civ, bounded inspector 3 sizes, missing fallback, stale/pause, worker placement Undo/Redo/export ("+("source-only fixture preflight" if fixture else "existing real game meshes")+")")
 quit(int(failures>0))
