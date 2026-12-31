extends "res://tools/scenario_trigger_reference_native_tcp_qa.gd"
# Actual native workbench input against the real local canonical bridge.
# Tests run with exact raster fallback or the separately registered real renderer.
const Renderer=preload("res://visuals.gd")
const WorkbenchPreview=preload("res://scenario_preview_image.gd")
var workbench_cases=0
var export_path=""
var export_hash=""
var renderer_expected=false
var both_mode_cases=0
var main_restore_checks=0
var v5_export_path=""
const SurfaceGround=preload("res://terrain.gd")
func import_workbench(g,e,d):
 if int(d.version)<6:return await native_import(g,e,d)
 var before=g.sent.size()
 e.import_text(JSON.stringify(d));var reply=await packet(g,e.import_pending)
 check(reply.get("ok",false) and e.is_valid() and e.host_button.disabled==(e.human_count()<2 or e.draft_locked() or e.region_busy()),"Actual V6 local import and validated Host availability")
 check(not g.sent.slice(before).any(func(q):return q.op=="scenario_room" and q.get("action","") in ["create","join"]),"V6 import never sends room membership")
 return reply

func open_workbench(e):
 var b=e.trigger_button
 await button_click(b);await process_frame;await process_frame
 check(is_instance_valid(e.trigger_panel),"Native trigger workbench unavailable")
 return e.trigger_panel

func workbench_tab(panel,index):
 var rect=panel.tabs.get_tab_rect(index)
 await click(panel.tabs.global_position+rect.get_center());await process_frame
 check(panel.category==index,"Actual workbench category click did not select tab")

func workbench_row(panel,section,index):
 var row=-1
 for i in panel.entry_list.item_count:
  var m=panel.entry_list.get_item_metadata(i)
  if m.get("section")==section and int(m.get("index",-1))==index:row=i;break
 check(row>=0,"Missing actual workbench entry "+section+":"+str(index))
 if row<0:return
 # No selection mutation is made before the actual native click.
 var rect=panel.entry_list.get_item_rect(row,false)
 await click(panel.entry_list.global_position+rect.get_center());await process_frame
 check(panel.entry_section==section and panel.entry_index==index,"Actual Conditions & Effects list clicked wrong row")

func workbench_trigger(panel,index):
 var rect=panel.list.get_item_rect(index,false)
 await click(panel.list.global_position+rect.get_center());await process_frame
 check(panel.selected==index,"Actual trigger row did not select")

func within(control:Control,parent:Rect2)->bool:
 return parent.grow(.1).encloses(control.get_global_rect())

func layout_check(panel,dims):
 var frame=Rect2(Vector2.ZERO,Vector2(dims))
 for n in [panel._frame,panel.list,panel.entry_list,panel.region_picker,panel.detail_scroll,panel.status,panel.area_set,panel.area_go]:
  check(within(n,frame),"Workbench control overflow "+str(n.name)+" "+str(dims))
 check(panel.list.get_global_rect().end.x<panel.region_picker.global_position.x and panel.entry_list.get_global_rect().end.x<panel.region_picker.global_position.x,"Trigger/entry lists overlap map preview")
 check(panel.region_picker.get_global_rect().end.y<panel.detail_scroll.global_position.y,"Selected properties are not beneath map preview")

func capture_workbench(panel,dims,label):
 var dir=OS.get_environment("AON_QA_WORKBENCH_MEDIA")
 if dir.is_empty() or DisplayServer.get_name()=="headless":return
 DirAccess.make_dir_recursive_absolute(dir)
 await process_frame;await process_frame;await RenderingServer.frame_post_draw
 var img=root.get_texture().get_image()
 check(not img.is_empty() and img.get_width()>=dims.x and img.get_height()>=dims.y,"Actual workbench capture missing")
 if not img.is_empty():check(img.save_png(dir.path_join(label+"-"+str(dims.x)+".png"))==OK,"Actual workbench capture failed")

func actual_pan(picker,delta):
 var p=picker.global_position+picker.size*.5
 var press=InputEventMouseButton.new();press.button_index=MOUSE_BUTTON_RIGHT;press.pressed=true;press.position=p;press.global_position=p;root.push_input(press,true);await process_frame
 var motion=InputEventMouseMotion.new();motion.position=p+delta;motion.global_position=p+delta;motion.relative=delta;motion.button_mask=MOUSE_BUTTON_MASK_RIGHT;root.push_input(motion,true);await process_frame
 var release=InputEventMouseButton.new();release.button_index=MOUSE_BUTTON_RIGHT;release.position=p+delta;release.global_position=p+delta;root.push_input(release,true);await process_frame

func actual_zoom(picker):
 var p=picker.global_position+picker.size*.5
 var wheel=InputEventMouseButton.new();wheel.button_index=MOUSE_BUTTON_WHEEL_UP;wheel.pressed=true;wheel.position=p;wheel.global_position=p;root.push_input(wheel,true);await process_frame
 wheel.pressed=false;root.push_input(wheel,true);await process_frame

func both_modes(panel,w,dims):
 var picker=panel.region_picker;var before=panel.get_document();var history=panel.undo_stack.duplicate(true);var rev=panel.revision
 check(picker.is_rendered() and picker.world_view==w and w.get_parent()==picker and w.viewport.own_world_3d and w.current_hash==panel.map_identity,"Actual single borrowed renderer ownership and accepted hash")
 check(panel.world_mode_button.visible,"Rendered/overhead toggle absent")
 var mode=panel.world_mode_button
 await button_click(mode);check(not picker.is_rendered() and not w.active and not w.is_processing() and w.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"Overhead mode did not suspend borrowed world")
 picker.fit()
 var point=Vector2i(panel.map_edge/2,panel.map_edge/2)
 check(picker.tile_at(picker.point_at(point))==point,"Actual overhead tile projection round trip")
 var z=picker.zoom;await actual_zoom(picker);check(picker.zoom>z,"Actual overhead wheel navigation")
 var oldpan=picker.pan;await actual_pan(picker,Vector2(14,7));check(picker.pan!=oldpan,"Actual overhead pan")
 await button_click(mode);check(picker.is_rendered() and picker.world_view==w and w.active and w.current_hash==panel.map_identity,"World mode failed to reuse same exact renderer")
 picker.fit()
 check(picker.tile_at(picker.point_at(point))==point,"Actual world tile projection round trip")
 for corner in [Vector2.ZERO,Vector2(panel.map_edge,0),Vector2.ONE*panel.map_edge,Vector2(0,panel.map_edge)]:
  check(w.at(w.project(corner)).distance_to(corner)<.001,"Exact projected map corner round trip "+str(corner))
 check(not picker.in_bounds(picker.tile_at(picker.point_at(Vector2i(-1,point.y)))),"World projection clamped outside tile into map")
 var old_scale=w.scale;await actual_zoom(picker);check(w.scale>old_scale,"Actual world wheel navigation")
 var old_focus=w.focus;await actual_pan(picker,Vector2(14,7));check(w.focus.distance_to(old_focus)>.01,"Actual world pan")
 check(panel.get_document()==before and panel.undo_stack==history and panel.revision==rev,"Mode/pan/zoom mutated canonical trigger draft")
 both_mode_cases+=1

func restored_main(canvas,w,focus,scale,mode,extent):
 check(canvas.borrowed_world.is_empty() and canvas.world_view==w and w.get_parent()==canvas and w.focus.distance_to(focus)<.0001 and absf(w.scale-scale)<.0001 and canvas.want_rendered==mode and w.extent==extent,"Main renderer camera/owner/mode/extent not exactly restored")
 check(canvas.view_button.visible and canvas.mouse_filter==Control.MOUSE_FILTER_STOP,"Main canvas toggle/input not restored after close")
 main_restore_checks+=1

func workbench_case(g,e,base,version,dims,index):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var d=fixture(base,mini(version,5))
 if version==6:d.version=6;d.surfaces=[[80,80,3,"snow"],[85,86,5,"grass"]]
 var p=await import_workbench(g,e,d)
 if not p.get("ok",false):return
 var before=e.model.serialized().duplicate(true)
 var prior_history=e.model.past.duplicate(true)
 var prior_hash=p.hash
 var canvas=e.map_canvas;var w=canvas.world_view
 var focus=Vector2.ZERO;var scale=0.;var mode=canvas.want_rendered;var extent=canvas.size
 if renderer_expected:
  canvas.set_rendered(true)
  check(canvas.is_rendered() and is_instance_valid(w),"Actual main rendered source unavailable")
  if not is_instance_valid(w):return
  canvas.center_on_tile(Vector2i(91,92));w.zoom_by(1.15,extent*.5)
  # Even a main canvas in overhead mode lends its one existing renderer;
  # closing must return to overhead mode without silently resetting focus.
  if (version+index)%2==0:canvas.set_rendered(false)
  focus=w.focus;scale=w.scale;mode=canvas.want_rendered
 var panel=await open_workbench(e)
 if not is_instance_valid(panel):return
 if renderer_expected:
  check(not canvas.view_button.visible and canvas.mouse_filter==Control.MOUSE_FILTER_IGNORE,"Main elevated canvas toggle/painter must be hidden while workbench open")
  await both_modes(panel,w,dims)
  check(not canvas.view_button.visible and canvas.mouse_filter==Control.MOUSE_FILTER_IGNORE,"Mode change exposed main canvas GUI beneath modal")
 check(panel.get_document()==before.triggers and panel._map_ready(),"Workbench did not use exact authoritative opening snapshot")
 check(panel.map_identity==prior_hash and panel.region_picker.texture!=null,"Validated map snapshot identity lost")
 await workbench_tab(panel,1)
 await workbench_trigger(panel,0)
 check(panel.entry_section.is_empty() and is_instance_valid(panel.find_child("TriggerId",true,false)),"Trigger properties selection missing")
 await workbench_row(panel,"when",0)
 check(is_instance_valid(panel.find_child("Condition0",true,false)) and not is_instance_valid(panel.find_child("Effect0",true,false)),"Inspector must show only the selected typed entry")
 layout_check(panel,dims)
 var initial=panel.get_document();var local_history=panel.undo_stack.duplicate(true);var local_revision=panel.revision
 if version<5:
  check(panel.tabs.tab_count==2 and panel.area_set.disabled and panel.area_go.disabled,"Legacy trigger document offered unsupported area authoring")
  check(is_instance_valid(panel.find_child("TimerTicks",true,false)),"Legacy typed timer control absent")
  await workbench_row(panel,"effects",1)
  check(is_instance_valid(panel.find_child("MessageAudience",true,false)) and not is_instance_valid(panel.find_child("Condition0",true,false)),"Legacy contextual message properties")
  check(panel.get_document()==initial and panel.undo_stack==local_history and panel.revision==local_revision,"Selecting legacy rows mutated canonical draft")
  await button_click(named_button(panel,"Close"))
  if renderer_expected:restored_main(canvas,w,focus,scale,mode,extent)
  var same=await validate(g,e)
  check(same.hash==prior_hash and e.model.serialized()==before and e.model.past==prior_history,"Opening/closing legacy workbench changed canonical scenario")
  workbench_cases+=1;print("Actual V",version," legacy workbench ",dims," exact");return
 check(panel.tabs.tab_count==3 and not panel.area_set.disabled and not panel.area_go.disabled and panel._focused_region_id()=="yard","V5 current civilian-region context unavailable")
 var picker=panel.region_picker
 if version==6:
  check(panel.map_context.packet.get("surfaceMask","")==p.surfaceMask,"Actual V6 Workbench accepted surface mask missing")
  if renderer_expected:
   var material=w.vis.surface.material_override
   check(material.get_shader_parameter("authored_surface").get_image().get_data()==SurfaceGround.surface_mask(p,e.model.n),"Borrowed exact V6 rendered mask differs")
   var canonical=e.model.serialized().duplicate(true);var old_profile=g.profile.duplicate(true);var history=e.model.past.duplicate(true);var sent_before=g.sent.size()
   # The same instance receives the local preference even while borrowed.
   e.apply_local_surface_edges("crisp");check(not material.get_shader_parameter("feather_authored_surface"),"Borrowed V6 local Crisp not applied")
   e.apply_local_surface_edges("smooth");check(material.get_shader_parameter("feather_authored_surface") and e.model.serialized()==canonical and e.model.past==history and g.profile==old_profile and g.sent.size()==sent_before,"Borrowed V6 local edge changed authority")
 var snapshot_packet=panel.map_context.packet.duplicate(true)
 check(not snapshot_packet.get("authoredRegions",[]).is_empty(),"Actual region snapshot missing pre-edit rectangle")
 snapshot_packet.erase("authoredRegions")
 var expected_map=WorkbenchPreview.render(panel.map_context.raw,panel.map_edge,snapshot_packet,panel.map_context.document,panel.map_context.palette)
 var preview_pixels=picker.texture.get_image().get_data()
 check(preview_pixels==expected_map.image.get_data(),"Old snapshot region was baked into persistent map and would duplicate current overlay")
 var area_id=panel._focused_region_id()
 var old_doc=panel.get_document()
 var old_revision=panel.revision
 var old_history=panel.undo_stack.duplicate(true)
 var sent=g.sent.size()
 await button_click(panel.area_go)
 check((picker.is_rendered() and w.focus.distance_to(Vector2(88,89))<.001 or not picker.is_rendered() and picker.zoom>1.) and panel.get_document()==old_doc and panel.revision==old_revision,"Go to area should focus only")
 if renderer_expected:
  # Both real modes support explicit Set/Go. Overhead edits once then
  # Undo restores exact original before the same rendered scope tests.
  await button_click(panel.world_mode_button);await button_click(panel.area_go)
  await button_click(panel.area_set);var over_a=Vector2i(85,86);var over_b=Vector2i(89,90)
  await drag(picker,over_a,over_b)
  check(panel.get_document().regions!=old_doc.regions and panel.undo_stack.size()==old_history.size()+1,"Actual overhead explicit area edit absent")
  panel.undo();await process_frame
  check(panel.get_document()==old_doc,"Overhead area undo failed")
  # Revision is a monotonic local token, so refresh expected after Undo.
  old_revision=panel.revision;old_history=panel.undo_stack.duplicate(true)
  await button_click(panel.world_mode_button);await button_click(panel.area_set)
  await button_click(panel.world_mode_button)
  check(panel.area_arm.is_empty() and panel.get_document()==old_doc,"Mode toggle failed to cancel armed selection")
  await button_click(panel.world_mode_button)
 await button_click(panel.find_child("RegionFit",true,false))
 var a=Vector2i(81+index,82+index);var b=Vector2i(96+index,98+index)
 await drag(picker,a,b)
 check(panel.get_document()==old_doc and panel.revision==old_revision and panel.undo_stack==old_history,"Unarmed map drag changed region")
 await button_click(panel.area_set)
 check(not panel.area_arm.is_empty() and picker.pick_enabled,"Set area did not explicitly arm current rectangle")
 await drag(picker,a,b)
 var changed=panel.get_document()
 var region={}
 for row in changed.regions:
  if row.id==area_id:region=row
 check(Vector2i(int(region.get("x",-1)),int(region.get("y",-1)))==a and Vector2i(int(region.get("width",-1)),int(region.get("height",-1)))==b-a+Vector2i.ONE,"Actual area drag did not update exact named rectangle")
 check(changed.triggers==old_doc.triggers and changed.objectives==old_doc.objectives and panel.revision==old_revision+1 and panel.undo_stack.size()==old_history.size()+1 and not picker.pick_enabled and panel.area_arm.is_empty(),"Area drag changed references or was not one history edit")
 check(e.model.serialized()==before and e.model.past==prior_history and g.sent.size()==sent,"Local rectangle editing changed outer authority before Close")
 check(picker.texture.get_image().get_data()==preview_pixels,"Region edit repainted immutable map raster instead of current overlay")
 var after_revision=panel.revision;var after_history=panel.undo_stack.duplicate(true)
 # Same rectangle is a genuine no-op; rejected/stale/canceled selection never edits.
 await button_click(panel.area_set);await drag(picker,a,b)
 check(panel.get_document()==changed and panel.revision==after_revision and panel.undo_stack==after_history,"Same area added history")
 await button_click(panel.area_set)
 var escape=InputEventKey.new();escape.keycode=KEY_ESCAPE;escape.pressed=true;root.push_input(escape,true);await process_frame
 check(panel.area_arm.is_empty() and is_instance_valid(e.trigger_panel) and panel.get_document()==changed,"Escape did not cancel only area selection")
 await button_click(panel.area_set);await drag(picker,a,Vector2i(-1,a.y))
 check(panel.area_arm.is_empty() and panel.get_document()==changed and panel.revision==after_revision,"Out-of-bounds area drag changed draft")
 await button_click(panel.area_set);await workbench_row(panel,"effects",0)
 picker.selection_changed.emit(Rect2i(20,20,3,3));await process_frame
 check(panel.area_arm.is_empty() and panel.get_document()==changed and panel.revision==after_revision,"Retained stale map callback edited new workbench scope")
 await workbench_row(panel,"when",0);await button_click(panel.area_set)
 await button_click(panel.json_button);await process_frame
 if renderer_expected:check(not w.active and not w.is_processing() and w.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED,"JSON pane leaked active borrowed rendering")
 picker.selection_changed.emit(Rect2i(20,20,3,3));await process_frame
 check(panel.area_arm.is_empty() and panel.get_document()==changed and panel.revision==after_revision,"JSON mode allowed stale area selection")
 await button_click(panel.json_button);await process_frame
 check(not panel.area_set.disabled and not panel.area_go.disabled and panel.area_arm.is_empty(),"Forms return did not restore current area controls")
 # Local history remains exact, and a copy stays within the four-row cap.
 panel.undo();await process_frame
 check(panel.get_document()==old_doc,"Local undo did not restore exact pre-area document")
 panel.redo();await process_frame
 check(panel.get_document()==changed,"Local redo did not restore exact area")
 await workbench_row(panel,"effects",1)
 var ordered=panel.get_document().triggers[0].effects.duplicate(true)
 await button_click(panel.duplicate_button)
 check(panel.get_document().triggers[0].effects.size()==3 and panel.get_document().triggers[0].effects[2]==ordered[1] and panel.entry_index==2,"Copy did not preserve exact selected private message row")
 var title_edit=panel.find_child("MessageTitle",true,false);title_edit.text="Copy only";title_edit.text_submitted.emit(title_edit.text);await process_frame
 check(panel.get_document().triggers[0].effects[1]==ordered[1] and panel.get_document().triggers[0].effects[2].title=="Copy only","Copied row aliases original typed message")
 panel.undo();await process_frame
 await button_click(panel.duplicate_button)
 check(panel.get_document().triggers[0].effects.size()==4 and panel.duplicate_button.disabled and panel.add_effect_button.disabled,"Copy bypassed strict four-effect limit")
 panel.undo();panel.undo();await process_frame
 check(panel.get_document()==changed,"Undo copies changed original ordered effects")
 await workbench_row(panel,"when",0);await button_click(panel.area_go);await process_frame
 if renderer_expected:
  check(await until(func():return w.pending_ids.is_empty(),"actual borrowed visible rigs"),"Borrowed renderer never became idle")
  var found=false
  for row in p.editorVisual.objects:
   if row[1]=="home" and row[2]==0 and Vector2(row[3],row[4]).distance_to(Vector2(90,90))<3.:
    found=w.has_object("home",0,Vector2(row[3],row[4]))
  check(found and w.shown.size()>0,"Actual rendered authored civilian home absent")
 layout_check(panel,dims);await capture_workbench(panel,dims,"trigger-workbench-rendered" if renderer_expected else "trigger-workbench")
 # Real canonical trigger adapter then one actual outer document commit.
 await button_click(panel.json_button);await process_frame
 var canon=await canonical_trigger(g,e,panel,JSON.stringify(changed))
 check(canon.get("ok",false) and panel.get_validated_hash()==canon.hash and panel.get_document()==canon.document,"Real canonical trigger validation did not preserve exact current form")
 var expected=before.duplicate(true);expected.triggers=canon.document.duplicate(true)
 var direct_id=e.send_packet("scenario_preview","qa_workbench_expected",{"scenario":JSON.stringify(expected)},e.model.revision)
 var direct=await packet(g,direct_id)
 check(direct.get("ok",false),"Equivalent actual outer document rejected")
 await button_click(named_button(panel,"Close"))
 if renderer_expected:restored_main(canvas,w,focus,scale,mode,extent)
 var result=await validate(g,e)
 check(result.hash==direct.hash and result.canonical==direct.canonical and e.model.past.size()==prior_history.size()+1 and e.model.serialized().triggers==canon.document,"Workbench Close must commit one exact authoritative document")
 var edited=e.model.serialized().duplicate(true);var edit_history=e.model.past.duplicate(true)
 e.undo();var undone=await validate(g,e)
 check(undone.hash==prior_hash and e.model.serialized()==before and e.model.past==prior_history,"Outer undo lost prior canonical")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==result.hash and e.model.serialized()==edited and e.model.past==edit_history,"Outer redo lost exact authored file")
 export_path=ProjectSettings.globalize_path("user://native-trigger-workbench-"+str(dims.x)+("-v6" if version==6 else "")+".json")
 if version==5:v5_export_path=export_path
 export_hash=result.hash
 check(e.write_file(export_path) and FileAccess.get_sha256(export_path)==export_hash,"Exact native workbench export failed")
 e.import_text(FileAccess.get_file_as_string(export_path));var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and imported.hash==export_hash and e.model.serialized()==edited,"Exact native workbench export/import failed")
 workbench_cases+=1;print("Actual V5 workbench ",dims," exact area, local+outer history, export ",export_hash)

func globals_probe():
 if DisplayServer.get_name()=="headless":return PackedByteArray()
 var vp=SubViewport.new();vp.size=Vector2i(4,4);vp.disable_3d=true;vp.render_target_update_mode=SubViewport.UPDATE_ONCE;root.add_child(vp)
 var rect=ColorRect.new();rect.size=Vector2(4,4);vp.add_child(rect)
 var shader=Shader.new();shader.code="shader_type canvas_item; global uniform float map_edge; global uniform int field_atmosphere; global uniform float view_zoom; void fragment(){ COLOR=vec4(map_edge/1024.,float(field_atmosphere)/4.,view_zoom/4.,1.); }"
 var mat=ShaderMaterial.new();mat.shader=shader;rect.material=mat
 await process_frame;await RenderingServer.frame_post_draw
 var im=vp.get_texture().get_image();var pixels=im.get_data()
 check(not pixels.is_empty() and im.get_pixel(1,1).r>.1 and im.get_pixel(1,1).g>.2 and im.get_pixel(1,1).b>.1,"Actual shader sentinel did not render")
 vp.queue_free();await process_frame;return pixels

func detached_repair(g,e,version=5):
 var d=Draft.blank(version);
 if version==6:d.surfaces=[[12,12,8,"grass"]]
 d.template.size="colossal";d.seats[1].bot=false
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":3,"regions":[{"id":"far","name":"Far region","x":300,"y":300,"width":8,"height":8}],"objectives":[{"id":"keep","audience":"all","title":"Keep public","description":"Persist"}],"triggers":[{"id":"keep_trigger","name":"Keep trigger","when":[{"kind":"civilianRegion","seat":0,"region":"far","unit":"worker","atLeast":1,"holdTicks":1}],"effects":[{"kind":"complete","objective":"keep"}]}]}
 var original=await import_workbench(g,e,d)
 if not original.get("ok",false):return
 var typed=e.model.config.triggers.duplicate(true)
 var c=e.map_canvas;c.set_rendered(true);c.center_on_tile(Vector2i(140,140))
 var w=c.world_view;var main_focus=w.focus;var main_scale=w.scale
 await button_click(e.map_button);await process_frame
 e.map_setup_panel.size_picker.select(0);e.map_setup_panel.size_picker.item_selected.emit(0)
 e.preview_due=-1.;e.validate_now();var rejected=await packet(g,e.latest_preview)
 check(not rejected.get("ok",false) and not e.is_valid() and e.model.config.triggers==typed,"Actual shrink must reject original far region")
 var parent=e.model.serialized().duplicate(true);var outer=e.model.past.duplicate(true)
 # Actual invalid parent can still have an authoritative owner catalog.
 # Open Workbench from visible Objects to exercise blocked-source pause.
 await button_click(e.objects_button);await process_frame
 if not await until(func():return e.catalog_current() and is_instance_valid(e.object_panel) and not e.catalog_request,"actual detached-repair Objects catalog"):check(false,"Actual preview underlay catalog unavailable");return
 var objects=e.object_panel;objects.search.text="worker";objects.search.text_changed.emit("worker");await process_frame
 for i in objects.rows.size():
  if objects.rows[i].id=="worker" and objects.rows[i].layer=="unit":objects.list.select(i);objects.list.item_selected.emit(i);break
 await process_frame;await process_frame
 var preview=objects.catalog_preview;var stage=preview.stage;var rig_ids=stage.turn.get_children().map(func(n):return n.get_instance_id());var key=preview.current_key.duplicate()
 check(preview.is_visible_in_tree() and stage.active and stage.is_processing() and not rig_ids.is_empty(),"Actual invalid-parent catalog worker preview unavailable")
 var held_id=g.scenario_serial+1;g.hold_ids[held_id]=true
 var t=await open_workbench(e)
 check(await until(func():return g.held.has(held_id),"actual held detached repair preview"),"Detached repair geometry not held")
 check(t.get_document()==typed and not t._map_ready() and not t.region_picker.has_world() and t.area_set.disabled and t.json_mode and not t.json_edit.editable and c.borrowed_world.is_empty(),"Pending detached source rendered or editable")
 check(not c.view_button.visible and c.mouse_filter==Control.MOUSE_FILTER_IGNORE,"Blocked source exposed elevated main toggle or painter")
 var angle=stage.angle;await create_timer(.2).timeout
 check(preview.modal_paused and stage.active and not stage.is_processing() and stage.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED and stage.angle==angle and preview.current_key==key and stage.turn.get_children().map(func(n):return n.get_instance_id())==rig_ids,"Blocked pending Workbench did not pause exact real selected turntable")
 t.arm_area();t.region_picker.selection_changed.emit(Rect2i(12,12,8,8))
 check(t.get_document()==typed and t.area_arm.is_empty() and t.undo_stack.is_empty(),"Blocked source accepted area callback")
 await button_click(named_button(t,"Close"));check(e.confirmation.visible,"Close invalid detached source must confirm discard")
 check(not stage.is_processing(),"Invalid discard confirmation resumed covered preview")
 e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 check(not preview.modal_paused and stage.active and stage.is_processing() and preview.current_key==key and stage.turn.get_children().map(func(n):return n.get_instance_id())==rig_ids,"Blocked discard failed to restore original visible turntable")
 t=await open_workbench(e)
 if not await until(func():return t.validator_available,"actual new verified detached repair preview"):return
 g.release(held_id);await process_frame
 check(t.get_document()==typed and t.map_edge==184 and t.region_picker.is_rendered() and t.region_picker.world_view==w and w.current_hash==t.map_identity and w.current_hash!=original.hash and e.model.n==448,"Verified detached geometry must borrow without adopting parent")
 if version==6:
  var mask=t.map_context.packet.get("surfaceMask","")
  check(not mask.is_empty() and w.vis.surface.material_override.get_shader_parameter("authored_surface").get_image().get_data()==SurfaceGround.surface_mask(t.map_context.packet,184),"Detached V6 exact surface absent")
 check(preview.modal_paused and not stage.is_processing() and stage.viewport.render_target_update_mode==SubViewport.UPDATE_DISABLED and preview.current_key==key,"Verified detached borrow resumed covered catalog preview")
 await workbench_tab(t,2)
 check(w.scale+.0001>=w.min_scale(),"Fresh detached viewport did not fit its laid out extent")
 check(int(t.region_fields.x.value)==300 and not t.region_fields.x.editable and not t.area_set.disabled and t.area_go.disabled,"Retained invalid region is clamped or cannot explicitly repair")
 # Actual rendered replacement and Undo, then precise overhead replacement
 # and Undo; discard must restore old main scene/camera, not detached data.
 await button_click(t.area_set);await drag(t.region_picker,Vector2i(12,12),Vector2i(19,19))
 var expected=typed.duplicate(true);expected.regions[0].x=12;expected.regions[0].y=12;expected.regions[0].width=8;expected.regions[0].height=8
 check(t.get_document()==expected and t.undo_stack.size()==1 and t.is_locally_valid(),"Rendered repair didn't update exact retained rectangle once")
 t.undo();await process_frame
 check(t.get_document()==typed and int(t.region_fields.x.value)==300 and not t.region_fields.x.editable,"Rendered repair Undo lost original coordinates")
 await button_click(t.world_mode_button);await button_click(t.area_set);await drag(t.region_picker,Vector2i(12,12),Vector2i(19,19))
 check(t.get_document()==expected and t.undo_stack.size()==1,"Overhead detached repair didn't match rendered edit")
 t.undo();await process_frame
 check(t.get_document()==typed and e.model.serialized()==parent and e.model.past==outer,"Detached repair changed parent before Close")
 await button_click(named_button(t,"Close"));check(e.confirmation.visible,"Discard repaired scratch Undo expected confirmation")
 e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame
 check(c.borrowed_world.is_empty() and w.get_parent()==c and w.current_hash==original.hash and w.focus.distance_to(main_focus)<.001 and absf(w.scale-main_scale)<.001 and e.model.serialized()==parent,"Discard detached repair did not restore old main render/canonical")
 if version==6:check(w.vis.surface.material_override.get_shader_parameter("authored_surface").get_image().get_data()==SurfaceGround.surface_mask(original,448),"Discard detached V6 did not restore exact old mask")
 t=await open_workbench(e)
 if not await until(func():return t.validator_available,"actual verified repair reopening"):return
 await workbench_tab(t,2);await button_click(t.area_set);await drag(t.region_picker,Vector2i(12,12),Vector2i(19,19))
 check(t.get_document()==expected and t.undo_stack.size()==1 and t.is_locally_valid(),"Reopened rendered repair exact transaction")
 await button_click(named_button(t,"Close"));var final=await validate(g,e)
 check(final.get("ok",false) and e.model.n==184 and e.model.config.triggers==expected and e.model.past.size()==outer.size()+1 and c.borrowed_world.is_empty() and w.get_parent()==c,"Detached rendered repair failed one exact outer commit")
 print("Actual detached rendered and overhead repair, held stale preview, exact discarded scene restored, one canonical outer commit")

func stale_render_scope(g,e):
 var initial=e.model.serialized().duplicate(true)
 e.map_canvas.set_rendered(true)
 var p=await open_workbench(e)
 if not is_instance_valid(p):return
 await workbench_tab(p,2);await button_click(p.area_set)
 var picker=p.region_picker;var w=picker.world_view
 var doc=p.get_document();var rev=p.revision
 check(not p.area_arm.is_empty() and picker.is_rendered(),"Stale test requires armed rendered snapshot")
 var draft=e.model.config.duplicate(true);draft.name="Changed while modal was open"
 e.change_config(draft,false);await process_frame;await process_frame
 check(not p._map_ready() and p.area_arm.is_empty() and not picker.pick_enabled and e.map_canvas.borrowed_world.is_empty() and w.get_parent()==e.map_canvas,"Stale outer change did not revoke borrowed map authority")
 picker.selection_changed.emit(Rect2i(30,30,4,4));await process_frame
 check(p.get_document()==doc and p.revision==rev,"Stale callback changed local trigger draft")
 var changed=e.model.serialized().duplicate(true)
 await button_click(named_button(p,"Close"));await process_frame
 check(e.model.serialized()==changed and e.model.config.triggers==initial.triggers,"Closing stale rendered workbench overwrote newer parent")
 await validate(g,e)

func wants_real_renderer()->bool:return false

func run():
 renderer_expected=wants_real_renderer()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual trigger workbench TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 if renderer_expected:
  g.vis=Renderer.new(g.world);g.vis.configure_models();g.db=g.vis.db
  if DisplayServer.get_name()!="headless":
   RenderingServer.global_shader_parameter_set("map_edge",317.)
   RenderingServer.global_shader_parameter_set("field_atmosphere",2)
   RenderingServer.global_shader_parameter_set("view_zoom",1.31)
 var globals=await globals_probe() if renderer_expected else PackedByteArray()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var id=e.send_packet("scenario_template","qa_trigger_fixture",{"id":"balanced-two-townships"},e.model.revision)
 var template=await packet(g,id);check(template.get("ok",false),"Actual workbench neutral template unavailable")
 if template.get("ok",false):
  var base=JSON.parse_string(template.canonical)
  var dims=[Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]
  if renderer_expected:
   for version in range(2,7):
    for i in 3:await workbench_case(g,e,base,version,dims[i],i)
   check(both_mode_cases==15 and main_restore_checks==15,"Rendered / overhead version-size matrix or restore cases incomplete")
   await stale_render_scope(g,e)
   await detached_repair(g,e,5)
   await detached_repair(g,e,6)
   if DisplayServer.get_name()!="headless":check(await globals_probe()==globals,"World borrow/reopen changed real global shader sentinel")
  else:
   for i in 3:await workbench_case(g,e,base,2+i,dims[i],i)
   for i in 3:await workbench_case(g,e,base,5,dims[i],i)
   for i in 3:await workbench_case(g,e,base,6,dims[i],i)
 check(workbench_cases==(15 if renderer_expected else 9),"Not all real native trigger workbench cases completed")
 check(g.profile==profile and g.profile_writes==0,"Workbench changed normal setup profile")
 g.queue_free();await process_frame;await process_frame
 if not failures and not v5_export_path.is_empty():
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",v5_export_path)
  var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
  var report=[];var result=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(result==0,"Actual V5 workbench exported-file peer roundtrip failed")
  OS.set_environment("AON_SCENARIO_V6_QA","0");OS.set_environment("AON_SCENARIO_V7_QA","0");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",export_path)
  report=[];result=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(result==0,"Actual V6 workbench exported-file isolated peer roundtrip failed")
  OS.unset_environment("AON_SCENARIO_V6_QA");OS.unset_environment("AON_SCENARIO_V7_QA")
 for width in [1024,1600,1920]:
  var path=ProjectSettings.globalize_path("user://native-trigger-workbench-"+str(width)+".json")
  if FileAccess.file_exists(path):DirAccess.remove_absolute(path)
  path=ProjectSettings.globalize_path("user://native-trigger-workbench-"+str(width)+"-v6.json")
  if FileAccess.file_exists(path):DirAccess.remove_absolute(path)
 if not failures:print("Pass: actual native trigger workbench V2–V6 at 1024/1600/1920; explicit typed rows, current map, area guard, exact limits/history/authority/export/import/peers"+("; all 15 rendered+overhead cases and camera restore/suspension/stale/global sentinel" if renderer_expected else ""))
 quit(int(failures>0))
