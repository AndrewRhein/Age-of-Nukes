extends "res://tools/scenario_native_v2_tcp_qa.gd"
# Actual native template and batch preview/apply through the real local TCP
# bridge. All negative requests are local; no scripting, gameplay orders,
# external file access by the engine, or public relay.
func disk_tree(path):
 var out={}
 if not DirAccess.dir_exists_absolute(path):return out
 for f in DirAccess.get_files_at(path):out[f]=FileAccess.get_sha256(path.path_join(f))
 for dir in DirAccess.get_directories_at(path):out[dir]=disk_tree(path.path_join(dir))
 return out
func template_select(panel,id):
 var index=-1
 for i in panel.visible_rows.size():
  if panel.visible_rows[i].id==id:index=i;break
 check(index>=0,"Native template catalog missing "+id)
 if index>=0:panel.list.select(index);panel.list.item_selected.emit(index)
 await process_frame
func last_request(g,op,start):
 for i in range(start,g.sent.size()):
  if g.sent[i].op==op:return int(g.sent[i].requestId)
 return 0
func direct_apply(g,base,ops,expected):
 g.scenario_serial+=1;var id=g.scenario_serial
 g.send({"op":"scenario_apply","requestId":id,"scenario":base.canonical,"expectedHash":expected,"operations":ops,"preview":true})
 return await packet(g,id)
func batch_text(panel,raw):
 panel.operations.text=raw;panel.changed()
func batch_preview(g,e,raw):
 var panel=e.batch_panel;batch_text(panel,raw);var start=g.sent.size()
 await button_click(panel.preview_button)
 var id=last_request(g,"scenario_apply",start)
 check(id>0,"Native batch Preview did not send actual TCP request")
 if not id:return {}
 for req in g.sent.slice(start):
  if req.get("requestId",0)==id:check(req.operations==raw,"Native batch altered original raw JSON before engine parser")
 return await packet(g,id)
func assert_no_candidate(e,p,stage):
 check(not p.get("ok",false) and p.get("stage","")==stage and not p.has("canonical") and not p.has("preview"),"Failed transaction yielded partial replacement or wrong validation stage: "+str(p.get("error","")))
 check(e.batch_panel.apply_button.disabled and e.batch_candidate.is_empty(),"Failed batch enabled Apply")
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual authoring TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 var p=await validate(g,e)
 e.name_box.text="Original unsaved city";e.name_box.text_changed.emit(e.name_box.text)
 e.brush_size=1;var edit=run_for(p,1);e.set_brush(edit.brush);await drag(e.map_canvas,edit.a,edit.b);p=await validate(g,e)
 var original=e.model.serialized().duplicate(true);var original_history=e.model.past.duplicate(true);var original_hash=p.hash;var original_edge=e.model.n
 var backend_home=ProjectSettings.globalize_path("user://scenario-native-tcp-home")
 var before_disk=disk_tree(backend_home);var local_library=disk_tree(ProjectSettings.globalize_path("user://scenarios"))
 await button_click(e.tools_button);await process_frame;await process_frame
 await button_click(named_button(e.sidebar_items,"Quick-start templates…"))
 if not await until(func():return is_instance_valid(e.template_panel) and e.template_panel.catalog.size()==7,"actual reviewed template catalog"):g.queue_free();quit(1);return
 var tp=e.template_panel
 check(e.play_button.disabled and e.host_button.disabled and e.save_button.disabled and e.version_button.disabled and not e.name_box.editable,"Template modal leaves underlying editor commands active")
 var sent=g.sent.size();e.playtest(false);e.host_room();e.undo();var mutate=e.model.config.duplicate(true);mutate.name="Forbidden modal mutation";e.change_config(mutate,false)
 check(g.sent.size()==sent and e.model.serialized()==original and not e.can_paint(),"Template modal accepted stale underlying command or mutation")
 await template_select(tp,"blank-city-canvas")
 var first_sent=g.sent.size();tp.verify_button.pressed.emit();var held_id=last_request(g,"scenario_template",first_sent);g.hold_ids[held_id]=true
 if not await until(func():return g.held.has(held_id),"held actual template preview"):g.queue_free();quit(1);return
 await template_select(tp,"coastal-logistics")
 var start=g.sent.size();await button_click(tp.verify_button);var current_id=last_request(g,"scenario_template",start);var template=await packet(g,current_id)
 check(template.get("ok",false) and template.id=="coastal-logistics" and not tp.use_button.disabled,"Actual V4 coastal template preview unavailable")
 g.release(held_id);await process_frame
 check(e.template_candidate.get("template_id","")=="coastal-logistics" and e.template_candidate.get("packet",{}).get("hash","")==template.hash and e.model.serialized()==original and e.model.past==original_history,"Old template preview replaced current candidate or changed draft")
 check(disk_tree(backend_home)==before_disk and disk_tree(ProjectSettings.globalize_path("user://scenarios"))==local_library,"Template preview persisted/cache/imported file without explicit action")
 check(tp.panel.get_global_rect().encloses(tp.verify_button.get_global_rect()) and tp.panel.get_global_rect().encloses(tp.use_button.get_global_rect()),"Native template controls overflow 1024×600")
 await button_click(tp.use_button);check(e.confirmation.visible and e.model.serialized()==original,"Dirty template use did not require explicit confirmation")
 e.confirmation.hide();e.confirmation.canceled.emit();await process_frame
 check(e.model.serialized()==original and is_instance_valid(e.template_panel),"Cancel dirty template replacement changed draft")
 await button_click(tp.use_button);e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame;await process_frame
 check(not is_instance_valid(e.template_panel) and e.validated.hash==template.hash and e.model.v4() and e.model.past.size()==original_history.size()+1 and str(e.model.past.back().kind)=="document","Template use was not exactly one whole-document history edit")
 var template_doc=e.model.serialized().duplicate(true);var template_hash=e.validated.hash;var template_history=e.model.past.duplicate(true)
 check(template_doc.berths.size()==2 and e.model.n==int(template.n),"Actual V4 template lost generic ready facilities/berth records")
 e.undo();p=await validate(g,e);check(p.hash==original_hash and e.model.n==original_edge and e.model.serialized()==original and e.model.past==original_history,"Undo whole-template replacement did not restore prior exact V1 document/history")
 e.redo();p=await validate(g,e);check(p.hash==template_hash and e.model.serialized()==template_doc and e.model.past==template_history,"Redo whole-template replacement changed canonical V4 file")
 # Direct actual bridge negative requests: stale base, excessive brush effort
 # after earlier valid operations, and illegal combined final World.
 var base=p.duplicate(true)
 g.scenario_serial+=1;var unknown_id=g.scenario_serial
 g.send({"op":"scenario_template","requestId":unknown_id,"id":"../not-a-catalog-id"})
 var unknown=await packet(g,unknown_id)
 check(not unknown.get("ok",false) and not unknown.has("canonical") and not unknown.has("preview"),"Unknown/path-like template ID returned document")
 var ambiguous=base.duplicate(true);ambiguous.canonical=base.canonical.replace('"version":4','"version":4,"version":4')
 var duplicate_base=await direct_apply(g,ambiguous,JSON.stringify([{"op":"set_metadata","changes":{"name":"Ambiguous"}}]),base.hash)
 check(not duplicate_base.get("ok",false) and duplicate_base.get("stage")=="base" and not duplicate_base.has("canonical") and not duplicate_base.has("preview"),"Raw duplicate-key base accepted")
 var stale=await direct_apply(g,base,JSON.stringify([{"op":"set_metadata","changes":{"name":"Stale"}}]),"0".repeat(64))
 check(not stale.get("ok",false) and stale.get("stage")=="base" and not stale.has("canonical") and not stale.has("preview"),"Actual backend accepted stale expected base hash")
 var excessive=[{"op":"set_metadata","changes":{"name":"Must not persist"}}]
 for i in 20:excessive.append({"op":"paint","x":1,"y":1,"width":int(base.n)-2,"height":int(base.n)-2,"brush":"land"})
 var large=await direct_apply(g,base,JSON.stringify(excessive),base.hash)
 check(not large.get("ok",false) and large.get("stage")=="operation" and int(large.get("operationIndex",-1))>1 and "brush work limit" in str(large.get("error","")) and not large.has("canonical") and not large.has("preview"),"Large transaction returned partial replacement or did not enforce total brush limit")
 var bx=int(base.bases[0][0]);var by=int(base.bases[0][1])
 var blocked=await direct_apply(g,base,JSON.stringify([{"op":"set_metadata","changes":{"name":"Must not persist"}},{"op":"add_sites","rows":[[0,"home",bx,by,0]]}]),base.hash)
 check(not blocked.get("ok",false) and blocked.get("stage")=="world" and not blocked.has("canonical") and not blocked.has("preview"),"Illegal World formation returned partial data")
 check(e.model.serialized()==template_doc and e.model.past==template_history and e.validated.hash==template_hash and disk_tree(backend_home)==before_disk,"Failed direct edits changed native draft or persisted backend data")
 await button_click(e.tools_button);await process_frame;await process_frame
 await button_click(named_button(e.sidebar_items,"Apply edit batch…"));await process_frame;await process_frame
 var bp=e.batch_panel
 if not is_instance_valid(bp):check(false,"Actual native edit batch panel missing");g.queue_free();quit(1);return
 check(e.play_button.disabled and e.host_button.disabled and e.save_button.disabled and e.version_button.disabled and not e.name_box.editable,"Batch modal leaves underlying native controls active")
 var duplicate='[{"op":"set_metadata","changes":{"name":"A","name":"B"}}]'
 var rejected=await batch_preview(g,e,duplicate);assert_no_candidate(e,rejected,"operations");check("repeated" in str(rejected.get("error","")),"Actual raw duplicate key error missing")
 check(e.model.serialized()==template_doc and e.model.past==template_history,"Duplicate-key batch modified draft")
 # Hold a real prior candidate response, edit operations, then preview a new
 # candidate. The old TCP packet is delivered to actual native intake last.
 batch_text(bp,JSON.stringify([{"op":"set_metadata","changes":{"name":"Stale delayed result"}}]));start=g.sent.size();bp.preview_button.pressed.emit();held_id=last_request(g,"scenario_apply",start);g.hold_ids[held_id]=true
 if not await until(func():return g.held.has(held_id),"held actual batch preview"):g.queue_free();quit(1);return
 var run=run_for(base,4);check(not run.is_empty(),"No actual legal terrain run for atomic batch")
 var exclude={}
 for x in range(run.a.x,run.b.x+1):exclude[Vector2i(x,run.a.y)]=true
 var resource=point_for(Marshalls.base64_to_raw(base.resourceMask),e.model.n,exclude)
 var ops=[{"op":"set_metadata","changes":{"name":"Native atomic coastal workshop","tags":["atomic","coast"]}},{"op":"paint","x":run.a.x,"y":run.a.y,"width":4,"height":1,"brush":run.brush},{"op":"put_resource","row":[resource.x,resource.y,"steel",321]},{"op":"add_sites","rows":[[0,"home",30,60,0]]},{"op":"add_units","rows":[[0,"worker",45,45,null]]},{"op":"add_berths","rows":[[0,"airlift",60,46]]}]
 var good=await batch_preview(g,e,JSON.stringify(ops))
 if not good.get("ok",false):check(false,"Valid multi-layer actual V4 batch rejected: "+str(good.get("error","")));g.queue_free();quit(1);return
 g.release(held_id);await process_frame
 check(e.batch_candidate.get("packet",{}).get("hash","")==good.hash and not bp.apply_button.disabled and e.model.serialized()==template_doc and e.model.past==template_history,"Stale actual batch preview adopted or changed draft before Apply")
 check(bp.panel.get_global_rect().encloses(bp.preview_button.get_global_rect()) and bp.panel.get_global_rect().encloses(bp.apply_button.get_global_rect()) and bp.image_view.texture!=null,"Actual validated preview UI exceeds narrow viewport or has no raster")
 check(disk_tree(backend_home)==before_disk and disk_tree(ProjectSettings.globalize_path("user://scenarios"))==local_library,"Batch preview wrote/cache/imported file")
 var sent_count=g.sent.size();await button_click(bp.apply_button);await process_frame;await process_frame
 check(not is_instance_valid(e.batch_panel) and e.validated.hash==good.hash and e.model.past.size()==template_history.size()+1 and str(e.model.past.back().kind)=="document","Actual batch Apply not one authoritative history edit")
 check(g.sent.slice(sent_count).all(func(q):return q.op!="scenario_apply" and q.op!="scenario_import" and q.op!="scenario_play"),"Apply issued extra engine mutation or import/play")
 var result=e.model.serialized().duplicate(true);var result_hash=e.validated.hash;var result_history=e.model.past.duplicate(true)
 check(result.name=="Native atomic coastal workshop" and result.resources.size()==template_doc.resources.size()+1 and result.sites.size()==template_doc.sites.size()+1 and result.units.size()==template_doc.units.size()+1 and result.berths.size()==template_doc.berths.size()+1,"Atomic authoritative V4 multi-layer result missing authored objects")
 e.undo();p=await validate(g,e);check(p.hash==template_hash and e.model.serialized()==template_doc and e.model.past==template_history,"Undo atomic batch changed prior template/draft history")
 e.redo();p=await validate(g,e);check(p.hash==result_hash and e.model.serialized()==result and e.model.past==result_history,"Redo atomic batch did not restore exact multi-layer document")
 # Same-content transaction has no extra history step after explicit Apply.
 await button_click(e.tools_button);await process_frame;await process_frame;await button_click(named_button(e.sidebar_items,"Apply edit batch…"));await process_frame
 bp=e.batch_panel;var noop=await batch_preview(g,e,JSON.stringify([{"op":"set_metadata","changes":{"name":result.name}}]))
 check(noop.get("ok",false) and noop.hash==result_hash,"No-op batch changed exact canonical digest")
 await button_click(bp.apply_button);await process_frame
 check(e.model.past==result_history and e.validated.hash==result_hash,"No-op batch added an unnecessary history edit")
 check(disk_tree(backend_home)==before_disk and disk_tree(ProjectSettings.globalize_path("user://scenarios"))==local_library and g.profile==profile and g.profile_writes==0,"Template/batch preview or apply persisted hidden data or changed setup profile")
 var out=OS.get_environment("AON_QA_EXPORT")
 var selfcontained=out.is_empty()
 if out.is_empty():out=ProjectSettings.globalize_path("user://native-authoring-v4-result.json")
 check(e.write_file(out) and FileAccess.get_sha256(out)==result_hash,"Atomic authoring exact explicit export failed")
 print("Actual template + batch authored file: ",out," SHA256 ",result_hash)
 save_preview(OS.get_environment("AON_QA_CAPTURE_JSON"),template,p)
 g.queue_free();await process_frame;await process_frame
 if selfcontained and not failures:
  OS.set_environment("AON_SCENARIO_CASE","native-authored");OS.set_environment("AON_SCENARIO_AUTHORED_FILE",out)
  var node=OS.get_environment("AON_QA_NODE")
  if node.is_empty():node="node"
  var report=[]
  var status=OS.execute(node,["tools/scenario_multiplayer_qa.mjs"],report,true)
  for line in report:print(line)
  check(status==0,"Actual native atomic export peer roundtrip failed")
 if not failures:print("Pass: actual native template preview/dirty confirmation/stale rejection, underlying modal locks, exact atomic V4 batch raw/stale/large/final rollback and no disk, stale reply guard, explicit one-step Apply/undo/redo and no-op, exact export")
 quit(int(failures>0))
