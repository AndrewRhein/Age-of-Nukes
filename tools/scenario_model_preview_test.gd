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
 check(stage.viewport.own_world_3d and stage.viewport.msaa_3d==Viewport.MSAA_DISABLED,"Model preview not isolated/compact")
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
func capture(name):
 var folder=OS.get_environment("AON_QA_CAPTURE")
 if folder.is_empty() or DisplayServer.get_name()=="headless":return
 await process_frame;await RenderingServer.frame_post_draw
 check(root.get_texture().get_image().save_png(folder+"/"+name+".png")==OK,"Native screenshot failed")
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
 var globals={}
 for key in ["map_edge","field_atmosphere","battle_clock","view_zoom"]:globals[key]=RenderingServer.global_shader_parameter_get(key)
 g.open_scenario_editor();await process_frame
 var e=g.scenario_editor
 e.map_canvas.set_rendered(false)
 e.new_draft(5)
 var cfg=e.model.config.duplicate(true)
 cfg.name="Civilian model workshop";cfg.template.map="heartland";cfg.template.kind="blank";cfg.template.opening="minimal"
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
 for size in [[1024,600],[1600,900],[1920,1080]]:
  await bounds(g,e,size[0],size[1])
  if size[0]==1600:await capture("scenario-worker-model")
 if not await selected(e,"home","site"):g.queue_free();quit(1);return
 check_model(e,"home",civ0,0)
 await bounds(g,e,1600,900);await capture("scenario-house-model")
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
 for key in globals:check(RenderingServer.global_shader_parameter_get(key)==globals[key],"Editor model preview changed global shader "+key)
 check(e.validated.hash==digest and e.model.serialized().units.size()==1,"Visibility/room/park altered scenario")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native catalog model selection, owner/civ, bounded inspector 3 sizes, missing fallback, stale/pause, worker placement Undo/Redo/export ("+("source-only fixture preflight" if fixture else "existing real game meshes")+")")
 quit(int(failures>0))
