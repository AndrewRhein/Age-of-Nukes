extends "res://tools/scenario_select_move_native_test.gd"
var facing_export=""
func choose_facing(g,e,heading:int,held=false):
 var token=e.move_selection.duplicate(true);var prior=e.model.past.size();var old=e.validated.scenario.duplicate(true);var hash=e.validated.hash;var sent=g.sent.size()
 if held:g.hold_ids[g.scenario_serial+1]=true
 await choose(move_controls(e).rotate,heading+1)
 var id=last_request(g,"scenario_apply",sent)
 check(id>0,"Actual worker Facing did not send exact authority operation")
 if not id:return {}
 if held:
  check(await until(func():return g.held.has(id),"Actual held facing candidate"),"Facing not held")
  return {"request":id,"token":token}
 var result=await packet(g,id)
 check(result.get("ok",false),"Actual worker facing candidate rejected: "+str(result.get("error","")))
 if not result.get("ok",false):return result
 check(await until(func():return e.is_valid() and e.validated.hash==result.hash and e.move_request==0,"Actual accepted worker facing"),"Facing preview not adopted")
 check(Move.matches(old,JSON.parse_string(result.canonical),token,token.anchor,heading) and e.model.past.size()==prior+1 and e.move_selection.get("anchor")==token.anchor and Move.heading(e.move_selection)==heading and e.validated.hash!=hash,"Facing changed unrelated rows/history/identity")
 return result
func select_worker(e,at):
 if e.move_mode!="select":await button_click(move_controls(e).select)
 await move_hit(e,at)
 var token=e.move_selection.duplicate(true);var picker=move_controls(e).rotate
 check(e.relocation_source_current() and token.get("anchor")==at and token.get("layer")=="unit" and token.get("row",[]).size()>=5 and not picker.disabled and picker.item_count==5,"V7 selected authored worker facing context missing "+str(at))
 return token
func verify_pose(e,p,at,heading,rendered):
 var row=actual_visual(p,"worker",at)
 var expected=.7 if heading<0 else float(heading)*PI*.5
 check(not row.is_empty() and absf(float(row[5])-expected)<.0011,"Authoritative worker preview wrong initial pose")
 var durable=Move.exact_row(JSON.parse_string(p.canonical),"unit",at)
 check(durable.size()==(6 if heading>=0 else 5) and (heading<0 or int(durable[5])==heading),"Exact durable heading suffix mismatch")
 var authored=[]
 for u in p.authoredUnits:
  if Vector2i(int(u[2]),int(u[3]))==at:authored=u;break
 check(authored.size()==(8 if heading>=0 else 7) and (heading<0 or int(authored[7])==heading),"Authoritative preview heading suffix wrong")
 if rendered and not row.is_empty():
  await locate(e,at)
  check(await until(func():return not render_object(e,row).is_empty(),"Actual rendered worker at authored heading"),"Actual worker rig missing")
  var rig=render_object(e,row)
  if not rig.is_empty():
   check(absf(float(rig.yaw)-float(row[5]))<.0011,"Actual rendered worker yaw did not follow authority")
   var dirs=int(rig.model.dirs);check(dirs==16 and posmod(int(rig.frame),dirs)==posmod(roundi(float(row[5])*dirs/TAU),dirs),"Actual existing 16-way worker frame mismatch")
 # The local internal draft preserves exact full row on future edits.
 var value=e.model.units.get(at,[])
 check(value.size()==(4 if heading>=0 else 2) and (heading<0 or value[2]==null and int(value[3])==heading),"Native draft lost optional worker heading")
func native_region_facing(g,e,at,heading):
 var before=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var hash=e.validated.hash
 if e.relocation_active():await button_click(move_controls(e).cancel)
 await button_click(e.tools_button);await process_frame
 await visible_click(e,named_button(e.sidebar_items,"Region copy & transform…"));await process_frame
 var r=e.region_panel
 if not is_instance_valid(r):check(false,"Actual visible Tools region panel unavailable");return false
 await locate(e,at);await select_rect(e,r,at,at)
 await locate(e,Vector2i(125,130));await select_target(e,r,Vector2i(125,130))
 await choose(r.transform_picker,4)
 for key in r.layer_buttons:r.layer_buttons[key].button_pressed=key=="civilian-units"
 await process_frame
 if not r.remap_pickers.has(1):check(false,"Actual facing region owner mapping missing");return false
 await choose(r.remap_pickers[1],2)
 var result=await region_check(g,e,r)
 check(result.get("ok",false) and not r.apply_button.disabled,"Actual V7 civilian region facing transform rejected: "+str(result.get("error","")))
 if not result.get("ok",false):return false
 var row=Move.exact_row(JSON.parse_string(result.canonical),"unit",Vector2i(125,130))
 check(row.size()==6 and int(row[0])==1 and int(row[5])==(heading+1)%4 and e.model.serialized()==before and e.model.past==history,"Region preview lost heading/owner or mutated draft")
 await visible_click(e,r.apply_button);await process_frame
 check(e.is_valid() and e.validated.hash==result.hash and e.model.past.size()==history.size()+1,"Actual rotated region failed one exact apply")
 await button_click(e.undo_button);var restored=await validate(g,e);check(restored.hash==hash and e.model.serialized()==before and e.model.past==history,"Region worker heading Undo mismatch")
 await button_click(e.redo_button);var redone=await validate(g,e);check(redone.hash==result.hash,"Region worker heading Redo mismatch")
 await button_click(e.undo_button);await validate(g,e)
 return not failures
func facing_case(g,e,dims,rendered):
 var initial=await import_neutral(g,e,7)
 if initial.is_empty():return false
 var c=e.map_canvas
 if c.is_rendered()!=rendered:await button_click(c.view_button)
 if not rendered:c.zoom_by(6.,c.size*.5);await process_frame
 check(c.is_rendered()==rendered,"Requested worker facing map view unavailable")
 var at=Vector2i(142,145);var token=await select_worker(e,at);var palette=e.asset_seat
 check(int(token.row[0])==1 and palette==0 and Move.heading(token)==-1,"Initial authored selection owner/default facing mismatch")
 await verify_pose(e,initial,at,-1,rendered)
 var result=initial;var previous_heading_hash=""
 for h in [0,1,2,3]:
  result=await choose_facing(g,e,h)
  if not result.get("ok",false):return false
  check(e.asset_seat==palette,"Facing selection changed placement palette")
  await verify_pose(e,result,at,h,rendered)
  check(move_controls(e).rotate.selected==h+1 and int(e.relocation_guide(at).get("heading",-1))==h,"Current Facing control/map guide did not match accepted heading")
  if h==2:previous_heading_hash=result.hash
  if rendered and dims==Vector2i(1920,1080) and h in [0,3]:
   c.world_view.scale=2.8;c.world_view.sync_camera();await locate(e,at)
   await until(func():return c.world_view.pending_ids.is_empty(),"Actual close-up rendered worker facing")
   await screenshot("Future-V7-Worker-Facing-East" if h==0 else "Future-V7-Worker-Facing-North")
 var final_heading=result.hash
 await button_click(e.undo_button);var heading_undo=await validate(g,e);check(heading_undo.hash==previous_heading_hash and not e.relocation_active(),"One Undo failed exact previous heading or retained stale selection")
 var before_stale=g.sent.size();e.begin_relocation_facing(0);check(g.sent.size()==before_stale,"Stale old selection could still author a heading")
 await button_click(e.redo_button);result=await validate(g,e);check(result.hash==final_heading,"One Redo failed exact accepted heading")
 await button_click(e.objects_button);await process_frame;token=await select_worker(e,at);await verify_pose(e,result,at,3,rendered)
 var frozen=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var digest=e.validated.hash;var sent=g.sent.size()
 e.begin_relocation_facing(3);check(g.sent.size()==sent and e.model.past==history and e.validated.hash==digest,"Same facing selection was not a no-op")
 var held=await choose_facing(g,e,1,true)
 if not held.has("request"):return false
 var blocked_before=g.sent.size();var blocked_path=ProjectSettings.globalize_path("user://v7-facing-blocked-export.json")
 e.undo();e.host_room();e.playtest(false);e.import_text(initial.canonical)
 check(not e.write_file(blocked_path) and not FileAccess.file_exists(blocked_path) and g.sent.size()==blocked_before,"Pending facing escaped exact draft lock")
 await button_click(move_controls(e).cancel);g.release(held.request);await process_frame
 expect_unchanged(e,frozen,history,"Cancelled facing response mutated document")
 check(e.validated.hash==digest and not e.relocation_active(),"Cancelled facing retained pending state")
 token=await select_worker(e,at)
 held=await choose_facing(g,e,2,true)
 if not held.has("request"):return false
 var forged=g.held[held.request].duplicate(true);var altered=JSON.parse_string(forged.canonical)
 for row in altered.units:
  if int(row[0])==1 and Vector2i(int(row[2]),int(row[3]))==at:row[5]=0
 forged.canonical=JSON.stringify(altered);forged.hash=forged.canonical.sha256_text();g.held[held.request]=forged;g.release(held.request);await process_frame
 check(e.move_mode=="select" and e.validated.hash==digest,"Forged heading candidate incorrectly adopted")
 expect_unchanged(e,frozen,history,"Forged heading changed draft or history")
 # Explicit movement retains existing carried heading and exact owner.
 token=await select_worker(e,at);var moved=await move_target(g,e,Vector2i(120,125))
 if not moved.get("ok",false):return false
 check(await until(func():return e.is_valid() and e.validated.hash==moved.hash,"Actual moved headed worker"),"Moved heading not adopted")
 check(Move.heading(e.move_selection)==3 and Move.matches(JSON.parse_string(result.canonical),JSON.parse_string(moved.canonical),token,Vector2i(120,125)),"Move lost heading/owner")
 await button_click(e.undo_button);var undone=await validate(g,e);check(undone.hash==digest,"Headed movement Undo mismatch")
 await button_click(e.redo_button);var redone=await validate(g,e);check(redone.hash==moved.hash,"Headed movement Redo mismatch")
 await button_click(e.undo_button);result=await validate(g,e)
 # Region rotates explicit heading, leaves default absent. One exact undo/redo.
 if not await native_region_facing(g,e,at,3):return false
 await button_click(e.objects_button);await process_frame;check(await until(func():return e.catalog_current(),"Current catalog after facing region"),"Catalog missing")
 token=await select_worker(e,at);result=await choose_facing(g,e,-1)
 if not result.get("ok",false):return false
 check(result.hash==initial.hash,"Default facing did not restore exact old V7 authored document")
 await verify_pose(e,result,at,-1,rendered)
 # Generated opening or completed civilian building cannot rotate.
 var generated=[]
 for row in result.editorVisual.objects:
  if row[1]=="hq" and int(row[2])==0:generated=row;break
 if not generated.is_empty():
  await move_hit(e,Vector2i(floori(generated[3]),floori(generated[4])))
  check(e.move_inspected.get("generated",false) and move_controls(e).rotate.disabled,"Generated opening exposed heading editing")
  var denied=g.sent.size();e.begin_relocation_facing(1);check(g.sent.size()==denied and e.move_selection.is_empty(),"Generated opening stale heading bypassed read-only guard")
 await move_hit(e,Vector2i(34,36))
 check(move_controls(e).rotate.disabled and e.move_selection.get("layer")=="site","Civilian building exposed unsupported rotation")
 # Actual own worker heading persists into portable file/Playtest.
 token=await select_worker(e,Vector2i(42,45));result=await choose_facing(g,e,2)
 if not result.get("ok",false):return false
 await verify_pose(e,result,Vector2i(42,45),2,rendered)
 var path=ProjectSettings.globalize_path("user://v7-worker-facing-"+str(dims.x)+"-"+str(rendered)+".json")
 check(e.write_file(path) and FileAccess.get_sha256(path)==result.hash,"Actual headed worker export lost exact document")
 e.import_text(FileAccess.get_file_as_string(path),result.hash);var imported=await packet(g,e.import_pending)
 check(imported.get("ok",false) and imported.hash==result.hash and e.validated.hash==result.hash,"Actual headed worker import mismatch")
 if dims.x==1920 and rendered:facing_export=path
 else:DirAccess.remove_absolute(path)
 if not failures:print("Pass: actual V7 worker Facing 4 headings/default, exact authority/stale/cancel, native region/UndoRedo/export ",dims," rendered=",rendered)
 return not failures
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1920,1080)
 var g=Game.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","actual V7 worker facing TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Renderer.new(g.world);g.vis.configure_models();g.db=g.vis.db
 g.open_scenario_editor();await process_frame;await process_frame;var e=g.scenario_editor;await validate(g,e)
 for dims in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
  for rendered in [false,true]:
   if not await facing_case(g,e,dims,rendered):check(false,"Actual native worker facing case failed");g.queue_free();await process_frame;quit(1);return
 var digest=e.validated.hash;var old=e.model.serialized().duplicate(true);var received=g.received.size();var art=g.vis;g.vis=Art.new();e.playtest(false)
 if not await until(func():return g.page=="game" and g.session.get("scenarioHash","")==digest,"Actual headed worker Playtest"):g.queue_free();quit(1);return
 if not await until(func():return g.received.slice(received).any(func(p):return p.has("tick") and p.get("units",[]).any(func(u):return u[1]=="worker" and int(u[2])==0 and Vector2(float(u[3]),float(u[4])).distance_to(Vector2(42.5,45.5))<.001)),"Actual authored worker match first pose"):g.queue_free();quit(1);return
 var opening=[]
 for p in g.received.slice(received):
  for u in p.get("units",[]):
   if u[1]=="worker" and int(u[2])==0 and Vector2(float(u[3]),float(u[4])).distance_to(Vector2(42.5,45.5))<.001:opening=u;break
  if not opening.is_empty():break
 check(not opening.is_empty() and absf(float(opening[5])-PI)<.0011,"Actual first match worker pose missing authoritative initial heading")
 if g.can_return_to_scenario_editor():g.leave();await process_frame;await process_frame
 else:check(false,"Actual headed worker Playtest Return unavailable")
 check(g.scenario_editor==e and e.is_valid() and e.validated.hash==digest and e.model.serialized()==old,"Heading Playtest Return lost exact draft")
 g.vis=art;g.queue_free();await process_frame;await process_frame
 if not failures and not facing_export.is_empty():
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",facing_export);OS.set_environment("AON_SCENARIO_V7_QA","1");OS.set_environment("AON_SCENARIO_V6_QA","0")
  var output=[];var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
  var result=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],output,true)
  for line in output:print(line)
  check(result==0,"Actual native headed worker exported-file isolated peer failed")
  for k in ["AON_SCENARIO_CASE","AON_SCENARIO_AUTHORED_FILE","AON_SCENARIO_V7_QA","AON_SCENARIO_V6_QA"]:OS.unset_environment(k)
 if not facing_export.is_empty() and FileAccess.file_exists(facing_export):DirAccess.remove_absolute(facing_export)
 if not failures:print("Pass: actual V7 worker initial facing, native three widths both views, first Playtest pose, portable peer roundtrip")
 quit(int(failures>0))
