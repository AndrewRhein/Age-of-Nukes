extends "res://tools/scenario_editor_world_test.gd"
const Move=preload("res://scenario_object_move.gd")
func neutral_document(v):
 var d={"format":Draft.FORMAT,"version":v,"name":"Neutral relocation","description":"","tags":[],"template":{"map":"heartland","size":"small","seed":42,"kind":"blank","opening":"minimal","fairStarts":false},"rules":{"level":0,"resources":1,"era":2,"pop":200,"victory":"conquest","minutes":30,"reveal":2,"speed":1},"seats":[{"civ":"builtin:france","team":1,"color":0,"bot":false,"stock":null,"era":null,"start":[40,40]},{"civ":"builtin:united-states","team":2,"color":1,"bot":false,"stock":null,"era":null,"start":[140,140]}],"terrain":[[80,80,4,"deep-water"]],"resources":[[70,71,"steel",500]],"removals":[],"sites":[[0,"home",34,36],[1,"home",134,136]],"units":[[0,"worker",42,45],[1,"worker",142,145]],"triggers":null}
 if v>=3:
  for row in d.units:row.append(null)
 if v>=4:
  d.berths=[]
  for row in d.sites:row.append(0)
 if v>=6:d.surfaces=[[72,80,2,"snow"],[80,80,4,"desert"]]
 return d
func move_controls(e):
 if e.model.v3():return {"select":e.object_panel.select_button,"move":e.object_panel.place_button,"cancel":e.object_panel.cancel_button,"rotate":e.object_panel.rotation_picker}
 return {"select":e.v2_select_button,"move":e.v2_move_button,"cancel":e.v2_cancel_button,"rotate":e.v2_rotate_button}
func move_hit(e,p):
 await locate(e,p)
 await click(e.map_canvas.global_position+e.map_canvas.point_at(p))
func import_neutral(g,e,v):
 var d=neutral_document(v)
 e.import_text(JSON.stringify(d))
 var id=e.import_pending
 check(id>0,"Native document import not sent V"+str(v))
 if not id:return {}
 var p=await packet(g,id)
 if not p.get("ok",false):check(false,"Actual neutral fixture rejected "+str(p));return {}
 check(await until(func():return e.is_valid() and e.validated.hash==p.hash,"Actual neutral fixture adopted"),"Native document not adopted")
 await button_click(e.objects_button);await process_frame
 if e.model.v3():check(await until(func():return e.catalog_current(),"Current native civilian catalog"),"Catalog missing after import")
 return p
func select_authored(e,p,layer):
 var buttons=move_controls(e)
 if e.move_mode!="select":await button_click(buttons.select)
 await move_hit(e,p)
 check(e.move_mode=="select" and e.move_selection.get("anchor") == p and e.move_selection.get("layer")==layer and e.move_selection.get("hash")==e.validated.hash,"Actual authored selection identity "+str(p)+" "+str(e.move_selection))
 check(not buttons.move.disabled and buttons.rotate.disabled,"Move availability or unsupported rotation")
 return e.move_selection.duplicate(true)
func move_target(g,e,p):
 var start=g.sent.size()
 await button_click(move_controls(e).move)
 check(e.move_mode=="target","Actual Move did not arm")
 if e.model.v3():check(e.object_panel.catalog_preview.authored_identity.is_empty() and not e.object_panel.catalog_preview.stage.active and not e.model_preview_open(),"Target retained authored preview/modal")
 await move_hit(e,p)
 var id=last_request(g,"scenario_apply",start)
 check(id>0,"Actual Move did not request authoritative transaction")
 if not id:return {}
 return await packet(g,id)
func expect_unchanged(e,canonical,history,why):
 check(e.model.serialized()==canonical and e.model.past==history,why)
func stale_opening_case(g,e,p):
 var c=e.map_canvas
 check(c.relocation_visual_hash==p.hash and c.relocation_visual_rev==e.model.revision and not c.relocation_visual_rows.is_empty(),"Actual current accepted neutral opening cache identity")
 e.name_box.text="Neutral cache edit A";e.name_box.text_changed.emit(e.name_box.text);await process_frame
 check(not e.is_valid() and not e.relocation_active() and e.relocation_guide(Vector2i(40,40)).is_empty() and c.relocation_visual_rows.is_empty() and c.relocation_visual_hash=="" and c.relocation_visual_rev==-1,"Actual draft edit retained stale generated inspection/guide")
 e.validate_now();var held=e.latest_preview;g.hold_ids[held]=true
 if not await until(func():return g.held.has(held),"Actual held previous revision preview"):return false
 e.name_box.text="Neutral cache edit B";e.name_box.text_changed.emit(e.name_box.text);g.release(held);await process_frame
 check(not e.is_valid() and c.relocation_visual_rows.is_empty() and c.relocation_visual_hash=="" and not e.relocation_active(),"Stale real preview revived prior generated opening")
 var fresh=await validate(g,e)
 check(fresh.hash!=p.hash and c.relocation_visual_hash==fresh.hash and c.relocation_visual_rev==e.model.revision and not c.relocation_visual_rows.is_empty(),"Fresh actual accepted preview did not rebind")
 await button_click(e.undo_button);await validate(g,e);await button_click(e.undo_button);var restored=await validate(g,e)
 check(restored.hash==p.hash and c.relocation_visual_hash==p.hash and c.relocation_visual_rev==e.model.revision,"Exact Undo did not restore current accepted cache")
 return restored.hash==p.hash
func check_authored_preview(e,role:String,seat:int):
 if not e.model.v3():return
 var view=e.object_panel.catalog_preview;var owner=e.validated.scenario.seats[seat]
 var civ=e.nation_keys().find(str(owner.civ));var color=int(owner.color)
 check(view.authored_identity==e.move_selection and e.relocation_source_current() and view.stage.active and view.stage.is_processing(),"Authored preview not bound to exact current canonical token")
 check(view.shown_info.get("role")==role and view.shown_info.get("civ")==civ and view.shown_info.get("color")==color,"Authored preview used palette instead of actual canonical role/owner/color")
 var model_key=view.shown_info.get("model_key","")
 var wanted=e.g.vis.model_for(model_key,civ,-1)
 if view.shown_info.get("shared_fallback",false):wanted=e.g.vis.db.catalog.get(model_key,{})
 if view.source_view==null:check(false,"Authored real model unavailable");return
 check(view.source_view.chosen==wanted,"Authored preview model did not use actual owner nation or documented shared fallback")
 var parts=view.static_parts(wanted);var nodes=view.stage.turn.get_children()
 check(nodes.size()==parts.size() and nodes.size()>0,"Authored selected real model parts missing")
 for i in mini(nodes.size(),parts.size()):
  check(nodes[i] is MeshInstance3D and nodes[i].mesh==e.g.vis.meshes[int(parts[i][0])] and nodes[i].material_override==view.source_view.paint,"Authored selected preview did not reuse exact game mesh/material")
 if view.source_view.paint is ShaderMaterial:
  check(view.source_view.paint.get_shader_parameter("team")==e.g.vis.base_mats[color].get_shader_parameter("team"),"Authored selected preview actual owner paint mismatch")
func authored_modal_case(g,e,v,rendered):
 if not e.model.v3():return
 if e.asset_seat!=0:
  await choose(e.object_panel.owner_picker,0)
  if not await until(func():return e.catalog_current(),"Actual palette owner zero"):check(false,"Owner palette unavailable");return
 var doc=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var rev=e.model.revision;var hash=e.validated.hash;var original_owner=e.asset_seat
 for spec in [["home","site",Vector2i(134,136)],["worker","unit",Vector2i(142,145)]]:
  var token=await select_authored(e,spec[2],spec[1])
  if token.is_empty():return
  check(int(token.row[0])==1 and e.asset_seat==original_owner and original_owner==0,"Other-owner authored selection changed palette owner")
  check_authored_preview(e,spec[0],1)
  var view=e.object_panel.catalog_preview;var stage=view.stage
  var ids=stage.turn.get_children().map(func(n):return n.get_instance_id());var builds=view.selection_builds;var angle=stage.angle
  for i in 8:e.refresh_controls();await process_frame
  check(view.selection_builds==builds and stage.turn.get_children().map(func(n):return n.get_instance_id())==ids,"Unchanged exact authored token rebuilt preview")
  await create_timer(.13).timeout
  check(stage.angle!=angle,"Actual selected model did not rotate")
  var sent=g.sent.size()
  if v==5 and rendered and root.size==Vector2i(1920,1080) and spec[0]=="worker":
   e.map_canvas.world_view.scale=1.3;e.map_canvas.world_view.sync_camera();await locate(e,spec[2])
   await until(func():return e.map_canvas.world_view.pending_ids.is_empty(),"Actual selected authored rendered worker")
   await screenshot("Scenario-Authored-Selected-Worker")
  await button_click(view.enlarge_button);await process_frame
  check(view.preview_open() and e.model_preview_open() and stage.get_parent()==view.expand_holder and view.authored_identity==token and stage.turn.get_children().map(func(n):return n.get_instance_id())==ids and view.selection_builds==builds,"Actual authored enlarge lost selected token/stage/rig")
  check(not e.can_click_map(),"Enlarged preview allowed authored map click")
  e.map_click(Vector2i(72,80));e.begin_relocation_move();await process_frame
  check(e.move_mode=="select" and e.move_selection==token and g.sent.size()==sent,"Direct covered map/Move action bypassed modal")
  await click(e.map_canvas.get_global_rect().get_center());await process_frame
  check(e.move_selection==token and g.sent.size()==sent,"Actual covered pointer changed selection or sent transaction")
  if v==5 and rendered and root.size==Vector2i(1920,1080) and spec[0]=="worker":await screenshot("Scenario-Authored-Worker-Enlarged")
  var escape=InputEventKey.new();escape.keycode=KEY_ESCAPE;escape.pressed=true;root.push_input(escape,true);await process_frame;await process_frame
  check(not view.preview_open() and not e.model_preview_open() and e.move_mode=="select" and e.move_selection==token and stage.get_parent()==view.compact_picture and stage.turn.get_children().map(func(n):return n.get_instance_id())==ids and view.selection_builds==builds,"Actual Esc did not close only model viewer and preserve exact selected rig")
  check(e.model.serialized()==doc and e.model.past==history and e.model.revision==rev and e.validated.hash==hash and g.sent.size()==sent,"Authored selected inspection mutated canonical document/history/authority")
  check_authored_preview(e,spec[0],1)
 await button_click(move_controls(e).cancel);await process_frame
 check(not e.relocation_active() and e.object_panel.catalog_preview.authored_identity.is_empty() and not e.model_preview_open(),"Cancel retained stale authored preview")
 expect_unchanged(e,doc,history,"Inspection Cancel changed original draft")
func actual_move_case(g,e,v,rendered,full):
 var initial=await import_neutral(g,e,v)
 if initial.is_empty():return
 if v==6:
  var panel=e.object_panel
  check(panel._v3() and panel._v4() and panel.erase_berth.visible and panel.owner_picker.item_count==2,"V6 native Objects owner/berth capability absent")
  check(initial.has("surfaceMask") and panel.context.get("version")==6,"Actual V6 neutral catalog context and mask absent")
 var c=e.map_canvas
 if c.is_rendered()!=rendered:await button_click(c.view_button)
 if not rendered:
  c.zoom_by(6.,c.size*.5);await process_frame
 check(c.is_rendered()==rendered,"Actual requested view mode unavailable")
 await authored_modal_case(g,e,v,rendered)
 var source=Vector2i(34,36);var target=Vector2i(72,80)
 var original=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true)
 var token=await select_authored(e,source,"site")
 if token.is_empty():return
 var buttons=move_controls(e)
 for control in [buttons.select,buttons.move,buttons.cancel]:
  check(e.inspector.get_global_rect().encloses(control.get_global_rect()),"Actual relocation control is clipped at "+str(root.size))
 var sent=g.sent.size()
 await button_click(buttons.move);await move_hit(e,source)
 check(g.sent.size()==sent and e.move_mode=="select" and e.validated.hash==initial.hash,"Same anchor emitted transaction")
 expect_unchanged(e,original,history,"Same anchor changed document/history")
 if full:
  var refused=await move_target(g,e,Vector2i(135,136))
  check(not refused.get("ok",false) and e.move_mode=="target","Real adjacent footprint collision accepted")
  expect_unchanged(e,original,history,"Collision changed native document/history")
  await button_click(move_controls(e).cancel);token=await select_authored(e,source,"site")
  await button_click(move_controls(e).move)
  e.map_canvas.center_on_tile(target);await process_frame
  var point=e.map_canvas.global_position+e.map_canvas.point_at(target)
  var motion=InputEventMouseMotion.new();motion.position=point;motion.global_position=point;root.push_input(motion,true);await process_frame
  var guide=e.relocation_guide(target)
  check(guide.has("destination") and (guide.destination-guide.center).distance_to(Vector2(target-source))<.001,"Projected native move ghost did not retain exact anchor")
  if rendered and root.size==Vector2i(1920,1080):
   c.world_view.scale=1.25;c.world_view.sync_camera();await locate(e,Vector2i(37,36))
   var close_destination=Vector2i(39,36)
   var close_point=c.global_position+c.point_at(close_destination)
   var close_motion=InputEventMouseMotion.new();close_motion.position=close_point;close_motion.global_position=close_point;root.push_input(close_motion,true);await process_frame
   await until(func():return c.world_view.pending_ids.is_empty(),"actual selected model/ghost")
   await screenshot("Scenario-Select-Move-Rendered")
   await locate(e,target);point=c.global_position+c.point_at(target)
  var start=g.sent.size()
  var press=InputEventMouseButton.new();press.button_index=MOUSE_BUTTON_LEFT;press.pressed=true;press.position=point;press.global_position=point;root.push_input(press,true)
  var held=e.move_request
  if held==0:held=last_request(g,"scenario_apply",start)
  g.hold_ids[held]=true
  await process_frame
  var release=InputEventMouseButton.new();release.button_index=MOUSE_BUTTON_LEFT;release.pressed=false;release.position=point;release.global_position=point;root.push_input(release,true)
  await process_frame
  check(await until(func():return g.held.has(held),"Held real relocation result"),"Could not hold request")
  check(e.move_request==held and e.draft_locked() and e.save_button.disabled and e.host_button.disabled and e.play_button.disabled,"Pending native move did not protect draft")
  if e.model.v3():check(e.object_panel.catalog_preview.authored_identity.is_empty() and not e.object_panel.catalog_preview.stage.active and not e.model_preview_open(),"Pending relocation retained authored preview")
  var blocked_path="user://blocked-move-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
  var emitted=g.sent.size()
  e.save_local();e.open_export();e.host_room();e.playtest(false);e.undo();e.import_text(initial.canonical)
  check(not e.write_file(blocked_path) and not FileAccess.file_exists(blocked_path) and g.sent.size()==emitted,"Pending move allowed stale direct action")
  await button_click(move_controls(e).cancel);g.release(held);await process_frame
  check(e.move_request==0 and not e.relocation_active() and e.validated.hash==initial.hash,"Late accepted response mutated cancelled selection")
  expect_unchanged(e,original,history,"Cancelled pending response changed draft/history")
  # Actual valid response held, then an independently malformed local reply
  # changes an unrelated canonical field while supplying a valid new SHA.
  # The exact candidate integrity gate must discard it, not adopt it.
  token=await select_authored(e,source,"site")
  await button_click(move_controls(e).move);await locate(e,target)
  var bad_point=c.global_position+c.point_at(target)
  var bad_press=InputEventMouseButton.new();bad_press.button_index=MOUSE_BUTTON_LEFT;bad_press.pressed=true;bad_press.position=bad_point;bad_press.global_position=bad_point;root.push_input(bad_press,true)
  var bad_id=e.move_request;g.hold_ids[bad_id]=true;await process_frame
  var bad_release=InputEventMouseButton.new();bad_release.button_index=MOUSE_BUTTON_LEFT;bad_release.pressed=false;bad_release.position=bad_point;bad_release.global_position=bad_point;root.push_input(bad_release,true);await process_frame
  if not await until(func():return g.held.has(bad_id),"Actual held valid reply for integrity test"):return
  var forged=g.held[bad_id].duplicate(true);var altered=JSON.parse_string(forged.canonical);altered.name="Unrelated local forged name";forged.canonical=JSON.stringify(altered);forged.hash=forged.canonical.sha256_text();g.held[bad_id]=forged
  g.release(bad_id);await process_frame
  check(e.move_mode=="target" and e.validated.hash==initial.hash,"Malformed exact-candidate reply changed current validated scenario")
  expect_unchanged(e,original,history,"Malformed canonical reply changed document/history")
  await button_click(move_controls(e).cancel);token=await select_authored(e,source,"site")
 var result=await move_target(g,e,target)
 check(result.get("ok",false),"Actual native valid site move rejected "+str(result.get("error","")))
 if not result.get("ok",false):return
 if not await until(func():return e.is_valid() and e.validated.hash==result.hash and e.move_request==0,"Accepted exact relocation"):check(false,"Actual move not adopted: "+e.move_notice);return
 if v==6:check(result.surfaceMask==initial.surfaceMask,"V6 move changed exact appearance mask")
 var parsed=JSON.parse_string(result.canonical);var actual_row=Move.exact_row(parsed,"site",target)
 check(not actual_row.is_empty() and typeof(token.row[2])==typeof(actual_row[2]) and typeof(Move.moved_row(token,target)[2])==typeof(actual_row[2]),"Exact canonical coordinate Variant type not preserved")
 check(Move.matches(JSON.parse_string(initial.canonical),parsed,token,target),"Actual canonical site result changed unrelated rows")
 check(e.model.past.size()==history.size()+1 and e.move_selection.get("anchor")==target and e.move_selection.get("row")==Move.moved_row(token,target),"Actual native move selection/history not exact")
 check_authored_preview(e,"home",int(token.row[0]))
 await button_click(e.undo_button);var undo=await validate(g,e)
 check(undo.hash==initial.hash,"One Undo failed exact original digest")
 if e.model.v3():check(e.object_panel.catalog_preview.authored_identity.is_empty() and not e.model_preview_open(),"Undo retained stale authored preview")
 await button_click(e.redo_button);var redo=await validate(g,e)
 check(redo.hash==result.hash,"One Redo failed exact moved digest")
 await button_click(e.objects_button)
 var worker=await select_authored(e,Vector2i(42,45),"unit")
 if worker.is_empty():return
 if full:
  var frozen=e.model.serialized().duplicate(true);var prior=e.model.past.duplicate(true)
  var refused=await move_target(g,e,Vector2i(81,80))
  check(not refused.get("ok",false) and e.move_mode=="target","Actual deep-water worker move accepted")
  expect_unchanged(e,frozen,prior,"Deep-water move changed draft")
  await button_click(move_controls(e).cancel);worker=await select_authored(e,Vector2i(42,45),"unit")
 var next=await move_target(g,e,Vector2i(75,83))
 check(next.get("ok",false),"Actual valid civilian worker move rejected "+str(next.get("error","")))
 if not next.get("ok",false):return
 if not await until(func():return e.is_valid() and e.validated.hash==next.hash and e.move_request==0,"Accepted actual worker relocation"):check(false,"Worker move did not adopt: "+e.move_notice);return
 check(Move.matches(JSON.parse_string(result.canonical),JSON.parse_string(next.canonical),worker,Vector2i(75,83)),"Actual worker owner/suffix/other rows changed")
 check_authored_preview(e,"worker",int(worker.row[0]))
 if v==2:
  await button_click(move_controls(e).cancel)
  var frozen=e.model.serialized().duplicate(true);var prior=e.model.past.duplicate(true)
  await move_hit(e,Vector2i(68,70))
  expect_unchanged(e,frozen,prior,"Cancel from V2 must not stamp a legacy placement until explicit Place")
  check(not e.can_click_map(),"Cancelled V2 movement left an implicit placement tool armed")
  await visible_click(e,e.v2_place_button)
  check(e.can_click_map(),"Explicit V2 Place failed to re-arm existing placement")
  await move_hit(e,Vector2i(68,70))
  var placement=await validate(g,e)
  check(placement.get("ok",false) and placement.hash!=next.hash and e.model.past.size()==prior.size()+1,"Explicit native V2 legacy Place no longer authors one item")
  await button_click(e.undo_button);var restore=await validate(g,e)
  check(restore.hash==next.hash,"Undo after explicit legacy Place failed exact moved hash")
 if full:
  # A different authored owner must not be implicitly replaced by the
  # currently selected placement palette owner.
  var current_palette=e.asset_seat
  var other=await select_authored(e,Vector2i(142,145),"unit")
  check(not other.is_empty() and int(other.row[0])==1,"Actual second-owner authored worker not selectable")
  var second=await move_target(g,e,Vector2i(125,130))
  if not second.get("ok",false):check(false,"Actual second-owner worker move rejected: "+str(second.get("error","")));return
  if not await until(func():return e.is_valid() and e.validated.hash==second.hash and e.move_request==0,"Second-owner exact native relocation"):return
  check(e.asset_seat==current_palette and Move.matches(JSON.parse_string(next.canonical),JSON.parse_string(second.canonical),other,Vector2i(125,130)),"Native relocation changed actual owner or selected palette")
  check_authored_preview(e,"worker",int(other.row[0]))
  next=second
  # Read-only generated opening from actual authority pose; never a durable ID.
  var generated=[]
  for row in next.editorVisual.objects:
   if str(row[1])=="hq" and int(row[2])==0:generated=row;break
  check(not generated.is_empty(),"Actual HQ opening missing")
  if not generated.is_empty():
   await move_hit(e,Vector2i(floori(generated[3]),floori(generated[4])))
   check(e.move_inspected.get("generated",false) and e.move_selection.is_empty() and move_controls(e).move.disabled,"Generated HQ was not inspect-only")
   if e.model.v3():check(e.object_panel.catalog_preview.authored_identity.is_empty() and not e.object_panel.catalog_preview.stage.active and not e.model_preview_open(),"Generated opening retained authored model")
   if not await stale_opening_case(g,e,next):return
  if e.relocation_active():await button_click(move_controls(e).cancel)
 var path="user://neutral-move-"+Crypto.new().generate_random_bytes(8).hex_encode()+".json"
 check(e.write_file(path) and FileAccess.get_sha256(path)==next.hash,"Exact moved canonical save/export")
 e.import_text(FileAccess.get_file_as_string(path),next.hash)
 var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and imported.hash==next.hash and e.validated.hash==next.hash,"Exact moved canonical round trip")
 DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
 if failures:return
 print("Pass: actual native civilian Select/Move V",v," ",root.size," rendered=",rendered," exact site/worker, UndoRedo, export/import ",next.hash)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1920,1080)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","actual neutral relocation TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Renderer.new(g.world);g.vis.configure_models();g.db=g.vis.db
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
  for v in [2,3,4,5,6]:
   for rendered in [false,true]:
    await actual_move_case(g,e,v,rendered,v>=5)
    if failures:g.queue_free();await process_frame;quit(1);return
 var digest=e.validated.hash;var old=e.model.serialized().duplicate(true)
 g.vis=Art.new()
 e.playtest(false)
 check(await until(func():return g.page=="game" and g.session.get("scenarioHash","")==digest,"actual moved scenario Playtest"),"Actual moved scenario Playtest digest mismatch")
 if g.can_return_to_scenario_editor():
  g.restore_scenario_playtest();await process_frame;await process_frame
  check(g.scenario_editor==e and e.is_valid() and e.validated.hash==digest and e.model.serialized()==old,"Playtest return lost moved draft")
 else:check(false,"Actual moved scenario did not park editor")
 print("Pass: actual relocated scenario Playtest and restore, canonical ",digest)
 g.queue_free();await process_frame;quit(0 if failures==0 else 1)
