extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Real native transaction panel, local TCP and authoritative World validation.
var finished_cases=0
func open_batch_real(e):
 e.select_workspace("tools",false);await process_frame
 var b=named_button(e.sidebar_items,"Apply edit batch…")
 if is_instance_valid(b):e.sidebar.ensure_control_visible(b);await process_frame
 await button_click(b);await process_frame
 check(is_instance_valid(e.batch_panel),"Native batch panel unavailable")
func fixture(source,v):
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
 var last=d.seats.size()-1
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":3 if v==5 else 2,"objectives":[{"id":"private_supply","title":"Private supply","audience":last,"description":"Keep existing text."},{"id":"old_public","title":"Old public","audience":"all"}],"triggers":[{"id":"supply_ready","name":"Supply ready","when":[{"kind":"timer","ticks":1}],"effects":[{"kind":"complete","objective":"private_supply"},{"kind":"message","audience":last,"title":"Supply ready","text":"Keep private."}]},{"id":"old_public","name":"Old public","when":[{"kind":"timer","ticks":2}],"effects":[{"kind":"complete","objective":"old_public"}]}]}
 if v==5:d.triggers.regions=[{"id":"legacy_yard","name":"Legacy town yard","x":80,"y":80,"width":5,"height":5}]
 return d
func addition(d):
 var regional=d.triggers.version==3
 var worker=d.units.filter(func(r):return int(r[0])==0 and r[1]=="worker")[0]
 var a={"op":"append_trigger_rows","version":d.triggers.version,"objectives":[{"id":"civic_ready","title":"Civic readiness","audience":"all"},{"id":"shared_supplies","title":"Shared supplies","audience":0}],"triggers":[{"id":"arrived","name":"Arrived","when":[{"kind":"objectiveComplete","objective":"private_supply"},{"kind":"civilianRegion","seat":0,"region":"arrival","unit":"worker","atLeast":1,"holdTicks":2} if regional else {"kind":"timer","ticks":3}],"effects":[{"kind":"complete","objective":"civic_ready"}]},{"id":"supplies","name":"Supplies","when":[{"kind":"objectiveComplete","objective":"civic_ready"},{"kind":"timer","ticks":4}],"effects":[{"kind":"complete","objective":"shared_supplies"},{"kind":"grant","seat":0,"resource":"timber","amount":100}]}]}
 if regional:a.regions=[{"id":"arrival","name":"Civic arrival","x":int(worker[2])-1,"y":int(worker[3])-1,"width":4,"height":4}]
 return a
func expected_document(d,a):
 var out=d.duplicate(true)
 for field in ["objectives","triggers","regions"] if a.version==3 else ["objectives","triggers"]:out.triggers[field].append_array(a[field])
 return out
func run_case(g,e,source,v,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var d=fixture(source,v);e.import_text(JSON.stringify(d));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid() and not e.host_button.disabled,"Actual source import unavailable: "+str(p.get("error","")))
 if not p.get("ok",false):return
 var prior=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var hash=p.hash;var revision=e.model.revision
 var a=addition(d);var expected=expected_document(d,a)
 var id=e.send_packet("scenario_preview","qa_expected",{"scenario":JSON.stringify(expected)},e.model.revision);var direct=await packet(g,id)
 check(direct.get("ok",false),"Direct combined World invalid: "+str(direct.get("error","")))
 if not direct.get("ok",false):return
 await open_batch_real(e)
 if not is_instance_valid(e.batch_panel):return
 if v==2:
  var replacement={"format":d.triggers.format,"version":a.version,"objectives":a.objectives,"triggers":a.triggers}
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"set_triggers","document":replacement}]))
  assert_no_candidate(e,bad,"operation");check("unknown objective" in str(bad.error),"Partial replacement should not resolve existing refs")
  var wrong=a.duplicate(true);wrong.version=3
  bad=await batch_preview(g,e,JSON.stringify([wrong]));assert_no_candidate(e,bad,"operation")
  wrong=a.duplicate(true);wrong.triggers[0].when[0].objective="shared_supplies"
  bad=await batch_preview(g,e,JSON.stringify([{"op":"set_metadata","changes":{"name":"Must not persist"}},wrong]))
  assert_no_candidate(e,bad,"operation");check(int(bad.operationIndex)==1 and "dependency cycle" in str(bad.error),"Cycle rollback not surfaced")
 if v==5:
  var wrong=a.duplicate(true);wrong.regions[0].id="legacy_yard"
  var bad=await batch_preview(g,e,JSON.stringify([wrong]));assert_no_candidate(e,bad,"operation")
  wrong=a.duplicate(true);wrong.objectives[0].id="private_supply"
  bad=await batch_preview(g,e,JSON.stringify([wrong]));assert_no_candidate(e,bad,"operation")
  wrong=a.duplicate(true);wrong.regions[0].x=e.model.n
  bad=await batch_preview(g,e,JSON.stringify([wrong]));assert_no_candidate(e,bad,"operation")
 check(e.model.serialized()==prior and e.model.past==history and e.model.revision==revision and e.validated.hash==hash,"Rejected append changed original draft")
 var candidate=await batch_preview(g,e,JSON.stringify([a]))
 check(candidate.get("ok",false) and candidate.hash==direct.hash and candidate.canonical==direct.canonical and candidate.preview==direct.preview,"Append differs from direct actual World: "+str(candidate.get("error","")))
 if not candidate.get("ok",false):e.close_batch();return
 var bp=e.batch_panel;check(not bp.apply_button.disabled and bp.panel.get_global_rect().encloses(bp.apply_button.get_global_rect()) and e.model.serialized()==prior and e.model.past==history,"Preview mutated draft or Apply unavailable")
 await button_click(bp.apply_button);await process_frame;await process_frame
 check(not is_instance_valid(e.batch_panel) and e.model.past.size()==history.size()+1 and e.model.past.back().kind=="document" and e.validated.hash==direct.hash and not e.host_button.disabled,"Append not one actual validated edit")
 var edited=e.model.serialized().duplicate(true)
 check(edited.seats==prior.seats and edited.triggers.objectives.slice(0,2)==prior.triggers.objectives and edited.triggers.triggers.slice(0,2)==prior.triggers.triggers and edited.triggers.objectives.size()==4 and edited.triggers.triggers.size()==4,"Old private objectives/trigger effects changed")
 if v==5:check(edited.triggers.regions.any(func(r):return r.id=="legacy_yard") and edited.triggers.regions.any(func(r):return r.id=="arrival"),"Named regions not preserved")
 e.undo();var restored=await validate(g,e)
 check(restored.hash==hash and e.model.serialized()==prior and e.model.past==history and not e.host_button.disabled,"One Undo lost exact original")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==direct.hash and e.model.serialized()==edited and not e.host_button.disabled,"One Redo lost exact append")
 finished_cases+=1;print("V%d %d actual native human seats %s: additive objective/trigger chain, exact old private rows and one Apply/Undo/Redo"%[v,e.human_count(),str(dims)])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual authoring TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 for entry in [[2,2,Vector2i(1024,600)],[3,2,Vector2i(1600,900)],[4,2,Vector2i(1920,1080)],[5,12,Vector2i(1920,1080)]]:
  var id=e.send_packet("scenario_template","qa_template",{"id":"twelve-boroughs" if entry[1]==12 else "balanced-two-townships"},e.model.revision)
  var template=await packet(g,id);check(template.get("ok",false),"Actual template unavailable")
  if template.get("ok",false):await run_case(g,e,JSON.parse_string(template.canonical),entry[0],entry[2])
 check(finished_cases==4,"Not all actual native append trigger cases completed")
 check(g.profile==profile and g.profile_writes==0,"Append changed ordinary profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native/TCP append trigger rows V2–V5, 2/12 humans, three viewports, exact World/old private rows/single Apply/Undo/Redo/rejected batches unchanged")
 quit(1 if failures else 0)
