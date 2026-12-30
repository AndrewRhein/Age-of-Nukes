extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Actual objective-ID submission, private typed references and real World
# validation. The native form and its parent scenario each retain Undo/Redo.
var finished_cases=0
func docs(g,e,doc):
 var id=e.send_packet("scenario_preview","qa_expected",{"scenario":JSON.stringify(doc)},e.model.revision)
 return await packet(g,id)
func make_fixture(source,v):
 var d=source.duplicate(true);d.version=v;d.template.fairStarts=false
 for i in d.seats.size():d.seats[i].bot=false;d.seats[i].team=0;d.seats[i].color=i
 for i in d.sites.size():
  d.sites[i]=d.sites[i].slice(0,4)
  if v>=4:d.sites[i].append(0)
 for i in d.units.size():
  d.units[i]=d.units[i].slice(0,4)
  if v>=3:d.units[i].append(null)
 if v>=4:d.berths=[]
 else:d.erase("berths")
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":3 if v==5 else 2,"objectives":[{"id":"supplies","title":"Private supplies","audience":d.seats.size()-1,"description":"Keep literal supplies"},{"id":"town","title":"Town","audience":"all"}],"triggers":[{"id":"prepare","name":"Prepare","when":[{"kind":"timer","ticks":1}],"effects":[{"kind":"complete","objective":"supplies"},{"kind":"message","audience":0,"title":"supplies","text":"Literal supplies"}]},{"id":"town","name":"Town","when":[{"kind":"objectiveComplete","objective":"supplies"},{"kind":"timer","ticks":2}],"effects":[{"kind":"complete","objective":"town"}]}]}
 if v==5:d.triggers.regions=[{"id":"supplies","name":"Same ID is an independent region","x":80,"y":80,"width":5,"height":5}]
 return d
func submit(panel,text,blur=false):
 var id=panel.find_child("ObjectiveId",true,false)
 check(is_instance_valid(id),"Actual ObjectiveId field missing")
 if not is_instance_valid(id):return
 id.grab_focus();id.edit();await process_frame;check(id.is_editing(),"Native Objective ID did not enter editing mode");id.text=text
 if blur:
  panel.find_child("ObjectiveTitle",true,false).grab_focus()
 else:
  var key=InputEventKey.new();key.keycode=KEY_ENTER;key.pressed=true;root.push_input(key,true)
  var release=InputEventKey.new();release.keycode=KEY_ENTER;release.pressed=false;root.push_input(release,true)
 await process_frame;await process_frame
func verify_case(g,e,source,v,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var d=make_fixture(source,v);e.import_text(JSON.stringify(d));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid() and not e.host_button.disabled,"Actual source import failed")
 if not p.get("ok",false):return
 var prior=e.model.serialized().duplicate(true);var parent_history=e.model.past.duplicate(true);var parent_revision=e.model.revision;var before_hash=p.hash
 var expected=prior.duplicate(true);expected.triggers.objectives[0].id="arrival";expected.triggers.triggers[0].effects[0].objective="arrival";expected.triggers.triggers[1].when[0].objective="arrival"
 var direct=await docs(g,e,expected)
 check(direct.get("ok",false),"Independent renamed actual World invalid: "+str(direct.get("error","")))
 if not direct.get("ok",false):return
 e.open_triggers();await process_frame;await process_frame
 var panel=e.trigger_panel
 if not is_instance_valid(panel):check(false,"Actual native trigger panel missing");return
 # Obtain real trusted trigger hash through the editor's own JSON validator.
 panel.toggle_json();await process_frame;var sent=g.sent.size();panel.request_validation()
 var id=last_request(g,"scenario_triggers_validate",sent);var validated=await packet(g,id)
 check(validated.get("ok",false) and panel.get_validated_hash()==validated.hash and not panel.json_mode,"Actual local TCP canonical trigger validation failed")
 var original=panel.get_document();var history=panel.undo_stack.duplicate(true);var redo=panel.redo_stack.duplicate(true);var revision=panel.revision;var doc_hash=panel.get_validated_hash();var changed=[]
 panel.changed.connect(func(row):changed.append(row))
 await submit(panel,"supplies")
 check(panel.get_document()==original and panel.revision==revision and panel.get_validated_hash()==doc_hash and panel.undo_stack==history and panel.redo_stack==redo and changed.is_empty(),"Same Objective ID was not a no-op")
 for item in [["town",false],["",true],["Bad ID",false]]:
  await submit(panel,item[0],item[1])
  var field=panel.find_child("ObjectiveId",true,false)
  check(is_instance_valid(field) and field.text=="supplies" and "Objective ID must be valid and unique" in panel.backend_notice and panel.is_locally_valid(),"Invalid objective field was not restored with actionable notice")
  check(panel.get_document()==original and panel.revision==revision and panel.get_validated_hash()==doc_hash and panel.undo_stack==history and panel.redo_stack==redo and changed.is_empty(),"Invalid ID changed document/history/revision/hash/refs")
  check(e.model.serialized()==prior and e.model.revision==parent_revision and e.validated.hash==before_hash,"Invalid form edit mutated parent draft")
 await submit(panel,"arrival",v==5)
 var edited=panel.get_document()
 check(panel.is_locally_valid() and panel.undo_stack.size()==history.size()+1 and panel.revision==revision+1 and panel.get_validated_hash().is_empty() and changed.size()==1,"Valid ID was not exactly one local undoable edit")
 check(edited.objectives[0].id=="arrival" and edited.objectives[0].audience==original.objectives[0].audience and edited.objectives[0].title==original.objectives[0].title and edited.objectives[0].description==original.objectives[0].description and edited.triggers[0].effects[0].objective=="arrival" and edited.triggers[1].when[0].objective=="arrival" and edited.triggers[0].effects[1]==original.triggers[0].effects[1] and edited.get("regions")==original.get("regions"),"Valid rename altered private/literal/region data or missed typed refs")
 var candidate=prior.duplicate(true);candidate.triggers=edited
 var exact=await docs(g,e,candidate);check(exact.get("ok",false) and exact.hash==direct.hash and exact.canonical==direct.canonical,"Actual native renamed World differs from direct expected")
 await submit(panel,"arrival")
 check(panel.undo_stack.size()==history.size()+1 and changed.size()==1,"Same ID after valid rename created history")
 panel.undo();await process_frame;check(panel.get_document()==original and panel.undo_stack==history,"Single form Undo lost exact original")
 panel.redo();await process_frame;check(panel.get_document()==edited and panel.undo_stack.size()==history.size()+1,"Single form Redo lost exact renamed document")
 e.close_triggers();await process_frame;await process_frame;var committed=await validate(g,e)
 check(not is_instance_valid(e.trigger_panel) and committed.hash==direct.hash and e.model.past.size()==parent_history.size()+1 and not e.host_button.disabled,"Actual parent form application did not retain one validated edit")
 var parent_edited=e.model.serialized().duplicate(true)
 e.undo();var restored=await validate(g,e)
 check(restored.hash==before_hash and e.model.serialized()==prior and e.model.past==parent_history and not e.host_button.disabled,"Parent Undo lost exact old scenario")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==direct.hash and e.model.serialized()==parent_edited and not e.host_button.disabled,"Parent Redo lost exact renamed scenario")
 finished_cases+=1;print("V%d %d humans %s: invalid duplicate/empty/malformed Objective ID rejected, exact typed rename, form and parent Undo/Redo, actual direct World"%[v,e.human_count(),str(dims)])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame;var e=g.scenario_editor;await validate(g,e)
 for entry in [[2,2,Vector2i(1024,600)],[3,2,Vector2i(1600,900)],[4,2,Vector2i(1920,1080)],[5,12,Vector2i(1920,1080)]]:
  var id=e.send_packet("scenario_template","qa_template",{"id":"balanced-two-townships" if entry[1]==2 else "twelve-boroughs"},e.model.revision);var t=await packet(g,id)
  if t.get("ok",false):await verify_case(g,e,JSON.parse_string(t.canonical),entry[0],entry[2])
 check(finished_cases==4,"Not all native objective ID cases completed")
 check(g.profile==profile and g.profile_writes==0,"Objective ID edits changed ordinary profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native/TCP Objective ID validation V2–V5, 2/12 humans, three viewports, duplicate/empty/malformed no mutation, exact typed references, form and parent Undo/Redo, actual World")
 quit(1 if failures else 0)
