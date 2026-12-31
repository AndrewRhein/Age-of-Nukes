extends "res://tools/scenario_trigger_reference_native_tcp_qa.gd"
# Actual native workbench input against the real local canonical bridge.
# The center shows the existing validated raster preview, not a 3D render.
const WorkbenchPreview=preload("res://scenario_preview_image.gd")
var workbench_cases=0
var export_path=""
var export_hash=""

func open_workbench(e):
 e.select_tab(2,false);await process_frame
 var b=named_button(e.sidebar_items,"Objectives & triggers…")
 if is_instance_valid(b):e.sidebar.ensure_control_visible(b);await process_frame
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

func workbench_case(g,e,base,version,dims,index):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var d=fixture(base,version);var p=await native_import(g,e,d)
 if not p.get("ok",false):return
 var before=e.model.serialized().duplicate(true)
 var prior_history=e.model.past.duplicate(true)
 var prior_hash=p.hash
 var panel=await open_workbench(e)
 if not is_instance_valid(panel):return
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
  await button_click(named_button(panel,"Close"));var same=await validate(g,e)
  check(same.hash==prior_hash and e.model.serialized()==before and e.model.past==prior_history,"Opening/closing legacy workbench changed canonical scenario")
  workbench_cases+=1;print("Actual V",version," legacy workbench ",dims," exact");return
 check(panel.tabs.tab_count==3 and not panel.area_set.disabled and not panel.area_go.disabled and panel._focused_region_id()=="yard","V5 current civilian-region context unavailable")
 var picker=panel.region_picker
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
 check(picker.zoom>1. and panel.get_document()==old_doc and panel.revision==old_revision,"Go to area should focus only")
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
 layout_check(panel,dims);await capture_workbench(panel,dims,"trigger-workbench")
 # Real canonical trigger adapter then one actual outer document commit.
 await button_click(panel.json_button);await process_frame
 var canon=await canonical_trigger(g,e,panel,JSON.stringify(changed))
 check(canon.get("ok",false) and panel.get_validated_hash()==canon.hash and panel.get_document()==canon.document,"Real canonical trigger validation did not preserve exact current form")
 var expected=before.duplicate(true);expected.triggers=canon.document.duplicate(true)
 var direct_id=e.send_packet("scenario_preview","qa_workbench_expected",{"scenario":JSON.stringify(expected)},e.model.revision)
 var direct=await packet(g,direct_id)
 check(direct.get("ok",false),"Equivalent actual outer document rejected")
 await button_click(named_button(panel,"Close"));var result=await validate(g,e)
 check(result.hash==direct.hash and result.canonical==direct.canonical and e.model.past.size()==prior_history.size()+1 and e.model.serialized().triggers==canon.document,"Workbench Close must commit one exact authoritative document")
 var edited=e.model.serialized().duplicate(true);var edit_history=e.model.past.duplicate(true)
 e.undo();var undone=await validate(g,e)
 check(undone.hash==prior_hash and e.model.serialized()==before and e.model.past==prior_history,"Outer undo lost prior canonical")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==result.hash and e.model.serialized()==edited and e.model.past==edit_history,"Outer redo lost exact authored file")
 export_path=ProjectSettings.globalize_path("user://native-trigger-workbench-"+str(dims.x)+".json")
 export_hash=result.hash
 check(e.write_file(export_path) and FileAccess.get_sha256(export_path)==export_hash,"Exact native workbench export failed")
 e.import_text(FileAccess.get_file_as_string(export_path));var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and imported.hash==export_hash and e.model.serialized()==edited,"Exact native workbench export/import failed")
 workbench_cases+=1;print("Actual V5 workbench ",dims," exact area, local+outer history, export ",export_hash)

func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual trigger workbench TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var id=e.send_packet("scenario_template","qa_trigger_fixture",{"id":"balanced-two-townships"},e.model.revision)
 var template=await packet(g,id);check(template.get("ok",false),"Actual workbench neutral template unavailable")
 if template.get("ok",false):
  var base=JSON.parse_string(template.canonical)
  var dims=[Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]
  for i in 3:await workbench_case(g,e,base,2+i,dims[i],i)
  for i in 3:await workbench_case(g,e,base,5,dims[i],i)
 check(workbench_cases==6,"Not all real native trigger workbench cases completed")
 check(g.profile==profile and g.profile_writes==0,"Workbench changed normal setup profile")
 g.queue_free();await process_frame;await process_frame
 if not failures and not export_path.is_empty():
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",export_path)
  var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
  var report=[];var result=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(result==0,"Actual workbench exported-file peer roundtrip failed")
 for width in [1024,1600,1920]:
  var path=ProjectSettings.globalize_path("user://native-trigger-workbench-"+str(width)+".json")
  if FileAccess.file_exists(path):DirAccess.remove_absolute(path)
 if not failures:print("Pass: actual native trigger workbench V2–V5 at 1024/1600/1920; explicit typed rows, current map, area guard, exact limits/history/authority/export/import/peers")
 quit(int(failures>0))
