extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Real native batch validation and single history edit at civilian placement scale.
var finished_cases=0
func open_batch_real(e):
 e.select_workspace("tools",false);await process_frame
 var b=named_button(e.sidebar_items,"Apply edit batch…")
 if is_instance_valid(b):e.sidebar.ensure_control_visible(b);await process_frame
 await button_click(b);await process_frame
 check(is_instance_valid(e.batch_panel),"Native batch panel unavailable")
func fixture(v,count):
 var d=Draft.blank(v);d.name="Civilian workshop";d.template.map="heartland";d.template.size="colossal";d.template.seed=42;d.rules.level=0;d.rules.era=2;d.rules.pop=500
 d.template.kind="blank";d.template.opening="minimal";d.template.fairStarts=false;d.description="Keep this";d.tags=["workshop"]
 d.terrain=[[210,150,2,"water"]];d.resources=[[210,160,"timber",500]]
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":3 if v==5 else 2,"objectives":[{"id":"town","title":"Town supplies","audience":1}],"triggers":[{"id":"supplies","name":"Supplies","when":[{"kind":"stock","seat":1,"resource":"timber","atLeast":300}],"effects":[{"kind":"complete","objective":"town"}]}]}
 if v==5:d.triggers.regions=[]
 var chosen=[];var kept=[];d.seats=[]
 for i in count:
  var seat=Draft.default_seat(i,v);seat.bot=false;seat.team=0;seat.color=i;seat.start=[[40,50],[400,390]][i] if count==2 else [[40,160,280,400][i%4],[50,220,390][i/4]]
  d.seats.append(seat)
  var x=int(seat.start[0]);var y=int(seat.start[1]);var workers=300/count;var retained=18 if count==2 else 3
  for j in workers+retained:
   var xy=[20+i*250+3*(j%17),100+i*180+3*(j/17)] if count==2 else [x-20+j%5*3,y+6+j/5*3]
   # Integer tile coordinates, same explicit rows as independent direct import.
   xy=[int(xy[0]),int(xy[1])]
   var r=[i,"home",xy[0],xy[1]]
   if v>=4:r.append(0)
   d.sites.append(r)
   if j<retained:kept.append(r)
   else:chosen.append(r)
  for j in workers:
   var xy=[90+i*250+2*(j%15),100+i*180+2*(j/15)] if count==2 else [x+12+j%5*2,y-12+j/5*2]
   var r=[i,"worker",int(xy[0]),int(xy[1])]
   if v>=3:r.append(null)
   d.units.append(r)
 return {"base":d,"chosen":chosen,"kept":kept}
func verify_case(g,e,f,version,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var base=f.base
 e.import_text(JSON.stringify(base));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid() and not e.host_button.disabled,"Actual source import unavailable: "+str(p.get("error","")))
 if not p.get("ok",false):return
 var prior=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var hash=p.hash;var revision=e.model.revision
 check(p.authoredUnits.size()==300 and f.chosen.size()==300,"Source not the 300-row civilian district")
 var expected=base.duplicate(true);expected.units=[];expected.sites=f.kept
 var id=e.send_packet("scenario_preview","qa_expected",{"scenario":JSON.stringify(expected)},e.model.revision);var direct=await packet(g,id)
 check(direct.get("ok",false),"Explicit removed civilian World invalid: "+str(direct.get("error","")))
 if not direct.get("ok",false):return
 await open_batch_real(e)
 if not is_instance_valid(e.batch_panel):return
 var remove_units={"op":"remove_civilian_units","rows":base.units}
 var remove_sites={"op":"remove_civilian_sites","rows":f.chosen}
 if version==2:
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"remove_civilian_sites","rows":base.sites}]))
  assert_no_candidate(e,bad,"world");check("population capacity" in str(bad.error),"Missing final actual housing validation")
  var wrong=f.chosen[0].duplicate(true);wrong[0]=1
  bad=await batch_preview(g,e,JSON.stringify([{"op":"remove_civilian_units","rows":base.units},{"op":"remove_civilian_sites","rows":[wrong]}]))
  assert_no_candidate(e,bad,"operation");check(int(bad.operationIndex)==1 and "no exact matching" in str(bad.error),"Wrong owner/later rollback not surfaced")
 if version==5:
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"remove_civilian_units","rows":[base.units[0],base.units[0]]}]))
  assert_no_candidate(e,bad,"operation");check("duplicate" in str(bad.error),"Duplicate not surfaced")
  var wrong=base.units[0].slice(0,4)
  bad=await batch_preview(g,e,JSON.stringify([{"op":"remove_civilian_units","rows":[wrong]}]))
  assert_no_candidate(e,bad,"operation")
 check(e.model.serialized()==prior and e.model.past==history and e.model.revision==revision and e.validated.hash==hash,"Rejected batch changed prior draft")
 var candidate=await batch_preview(g,e,JSON.stringify([remove_units,remove_sites]))
 check(candidate.get("ok",false) and candidate.hash==direct.hash and candidate.canonical==direct.canonical and candidate.preview==direct.preview and candidate.authoredSites==direct.authoredSites and candidate.authoredUnits==direct.authoredUnits,"Bulk civilian removal differs from direct actual World: "+str(candidate.get("error","")))
 if not candidate.get("ok",false):e.close_batch();return
 var bp=e.batch_panel
 check(not bp.apply_button.disabled and bp.panel.get_global_rect().encloses(bp.apply_button.get_global_rect()) and e.model.serialized()==prior and e.model.past==history,"Preview mutated draft or Apply unavailable")
 await button_click(bp.apply_button);await process_frame;await process_frame
 check(not is_instance_valid(e.batch_panel) and e.model.past.size()==history.size()+1 and e.model.past.back().kind=="document" and e.validated.hash==direct.hash and not e.host_button.disabled,"Bulk removal not one validated edit")
 var removed=e.model.serialized().duplicate(true)
 check(removed.sites.size()==f.kept.size() and removed.units.is_empty() and removed.seats==prior.seats and removed.resources==prior.resources and removed.terrain==prior.terrain and removed.triggers==prior.triggers,"Bulk removal changed unrelated authored rows")
 e.undo();var restored=await validate(g,e)
 check(restored.hash==hash and e.model.serialized()==prior and e.model.past==history and not e.host_button.disabled,"One Undo lost exact original")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==direct.hash and e.model.serialized()==removed and not e.host_button.disabled,"One Redo lost exact removed placements")
 finished_cases+=1;print("V%d %d actual human seats %s: 300 sites and 300 units removed, exact direct World and one Apply/Undo/Redo"%[version,e.human_count(),str(dims)])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual authoring TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 for entry in [[2,2,Vector2i(1024,600)],[3,2,Vector2i(1600,900)],[4,2,Vector2i(1920,1080)],[5,12,Vector2i(1920,1080)]]:
  await verify_case(g,e,fixture(entry[0],entry[1]),entry[0],entry[2])
 check(finished_cases==4,"Not all actual native civilian cases completed")
 check(g.profile==profile and g.profile_writes==0,"Bulk civilian edit mutated ordinary profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native/TCP bulk civilian removals V2–V5, 2/12 humans, three viewports, 300 homes and 300 workers, exact World/one Apply/Undo/Redo and rejected batches unchanged")
 quit(1 if failures else 0)
