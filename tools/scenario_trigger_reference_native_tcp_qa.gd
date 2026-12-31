extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Actual native batch operation authoring and local TCP canonical validation.
# Only civilian authored objectives and region rectangles; no match starts.
var finished_cases=0
func open_batch_real(e):
 e.select_workspace("tools",false);await process_frame
 var b=named_button(e.sidebar_items,"Apply edit batch…")
 if is_instance_valid(b):e.sidebar.ensure_control_visible(b);await process_frame
 await button_click(b);await process_frame
 check(is_instance_valid(e.batch_panel),"Native batch panel unavailable")
func native_import(g,e,d):
 e.import_text(JSON.stringify(d));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid() and not e.host_button.disabled,"Actual authored scenario import unavailable: "+str(p.get("error","")))
 return p
func fixture(source,version):
 var d=source.duplicate(true);d.version=version;d.template.fairStarts=false;d.rules.level=0;d.rules.era=1;d.rules.victory="conquest"
 for i in d.seats.size():d.seats[i].bot=false;d.seats[i].team=0;d.seats[i].color=i
 for i in d.sites.size():
  d.sites[i]=d.sites[i].slice(0,4)
  if version>=4:d.sites[i].append(0)
 for i in d.units.size():
  d.units[i]=d.units[i].slice(0,4)
  if version>=3:d.units[i].append(null)
 if version>=4:d.berths=[]
 else:d.erase("berths")
 var last=d.seats.size()-1
 var first_when={"kind":"civilianRegion","seat":0,"region":"yard","unit":"worker","atLeast":1,"holdTicks":1} if version==5 else {"kind":"timer","ticks":1}
 var second_when={"kind":"civilianRegion","seat":last,"region":"other","unit":"worker","atLeast":1,"holdTicks":1} if version==5 else {"kind":"timer","ticks":1}
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":3 if version==5 else 2,"objectives":[{"id":"yard","audience":last,"title":"yard","description":"Keep yard literal."},{"id":"trade","audience":"all","title":"Trade ready"}],"triggers":[{"id":"yard","name":"yard","when":[first_when],"effects":[{"kind":"complete","objective":"yard"},{"kind":"message","audience":0,"title":"yard","text":"Keep the word yard."}]},{"id":"trade","name":"Trade","when":[{"kind":"objectiveComplete","objective":"yard"},second_when],"effects":[{"kind":"complete","objective":"trade"},{"kind":"grant","seat":last,"resource":"timber","amount":100}]},{"id":"later","name":"Later","when":[{"kind":"objectiveComplete","objective":"yard"},{"kind":"timer","ticks":3}],"effects":[{"kind":"message","audience":last,"title":"yard","text":"Another literal yard."}]}]}
 if version==5:
  d.triggers.regions=[{"id":"yard","name":"yard","x":79,"y":79,"width":18,"height":20},{"id":"other","name":"Other town","x":130,"y":130,"width":7,"height":8}]
  d.terrain.append([80,80,3,"water"]);d.resources.append([80,90,"timber",567]);d.sites.append([0,"home",90,90,0]);d.units.append([0,"worker",94,95,null]);d.units.append([0,"worker",95,95,null])
 return d
func expected_document(d,version):
 var out=d.duplicate(true);out.triggers.objectives[0].id="arrival";out.triggers.triggers[0].effects[0].objective="arrival";out.triggers.triggers[1].when[0].objective="arrival";out.triggers.triggers[2].when[0].objective="arrival"
 if version==5:
  out.triggers.regions[0].id="town_yard";out.triggers.regions[0].x=80;out.triggers.triggers[0].when[0].region="town_yard"
  for r in out.terrain:
   if int(r[0])==80 and int(r[1])==80:r[0]=81
  for r in out.resources:
   if int(r[0])==80 and int(r[1])==90:r[0]=81
  for r in out.sites:
   if int(r[2])==90 and int(r[3])==90:r[2]=91
  for r in out.units:
   if int(r[3])==95 and int(r[2]) in [94,95]:r[2]+=1
 return out
func run_case(g,e,source,version,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var d=fixture(source,version);var p=await native_import(g,e,d)
 if not p.get("ok",false):return
 var prior=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var hash=p.hash;var revision=e.model.revision;var edge=e.model.n
 var expected=expected_document(d,version);var id=e.send_packet("scenario_preview","qa_expected",{"scenario":JSON.stringify(expected)},e.model.revision);var direct=await packet(g,id)
 check(direct.get("ok",false),"Equivalent manual World invalid: "+str(direct.get("error","")))
 if not direct.get("ok",false):return
 await open_batch_real(e)
 if not is_instance_valid(e.batch_panel):return
 if version==2:
  var wrong=d.triggers.duplicate(true);wrong.objectives[0].id="arrival"
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"set_triggers","document":wrong}]));assert_no_candidate(e,bad,"operation");check("unknown objective" in str(bad.error),"Strict manual replacement reference validation lost")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"rename_objective","from":"yard","to":"trade"}]));assert_no_candidate(e,bad,"operation")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"rename_objective","from":"missing","to":"arrival"}]));assert_no_candidate(e,bad,"operation")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"rename_objective","from":"yard","to":"Invalid ID"}]));assert_no_candidate(e,bad,"operation")
 if version==5:
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"rename_objective","from":"yard","to":"arrival"},{"op":"rename_region","from":"yard","to":"other"}]));assert_no_candidate(e,bad,"operation")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"set_region_rect","region":"yard","x":edge-1,"y":edge-1,"width":2,"height":1}]));assert_no_candidate(e,bad,"operation")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"rename_region","from":"missing","to":"town_yard"}]));assert_no_candidate(e,bad,"operation")
 check(e.model.serialized()==prior and e.model.past==history and e.model.revision==revision and e.validated.hash==hash,"Failed typed edit changed prior exact draft")
 var ops=[{"op":"rename_objective","from":"yard","to":"arrival"}]
 if version==5:
  ops.push_front({"op":"move_region","source":[79,79,18,20],"destination":[80,79],"transform":"copy","layers":["terrain","resources","civilian-sites","civilian-units"]})
  ops.append({"op":"rename_region","from":"yard","to":"town_yard"});ops.append({"op":"set_region_rect","region":"town_yard","x":80,"y":79,"width":18,"height":20})
 var candidate=await batch_preview(g,e,JSON.stringify(ops))
 check(candidate.get("ok",false) and candidate.hash==direct.hash and candidate.canonical==direct.canonical and int(candidate.n)==edge,"Typed edit differs from actual manually rebuilt canonical: "+str(candidate.get("error","")))
 if not candidate.get("ok",false):e.close_batch();return
 var bp=e.batch_panel;check(not bp.apply_button.disabled and bp.panel.get_global_rect().encloses(bp.apply_button.get_global_rect()) and e.model.serialized()==prior and e.model.past==history,"Preview mutated draft or Apply unavailable")
 await button_click(bp.apply_button);await process_frame;await process_frame
 check(not is_instance_valid(e.batch_panel) and e.model.past.size()==history.size()+1 and e.model.past.back().kind=="document" and e.validated.hash==direct.hash and e.model.n==edge and not e.host_button.disabled,"Typed edit not one actual validated Apply")
 var edited=e.model.serialized().duplicate(true);var doc=edited.triggers
 check(edited.seats==prior.seats and doc.objectives[0].id=="arrival" and doc.objectives[0].audience==prior.triggers.objectives[0].audience and doc.objectives[0].title=="yard" and doc.triggers[0].id=="yard" and doc.triggers[0].effects[1]==prior.triggers.triggers[0].effects[1] and doc.triggers[1].effects[1]==prior.triggers.triggers[1].effects[1],"Private audience/literal text/trigger/grant metadata changed")
 if version==5:check(doc.regions.any(func(r):return r.id=="town_yard" and int(r.x)==80 and r.name=="yard") and doc.triggers[0].when[0].region=="town_yard","Renamed rectangle/reference mismatch")
 e.undo();var restored=await validate(g,e)
 check(restored.hash==hash and e.model.serialized()==prior and e.model.past==history and not e.host_button.disabled,"Single Undo lost original exact document")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==direct.hash and e.model.serialized()==edited and not e.host_button.disabled,"Single Redo lost exact edited document")
 # Native no-op rename/rect must not add another history edit.
 var after=e.model.past.duplicate(true);await open_batch_real(e)
 var noop=[{"op":"rename_objective","from":"arrival","to":"arrival"}]
 if version==5:noop.append({"op":"rename_region","from":"town_yard","to":"town_yard"});noop.append({"op":"set_region_rect","region":"town_yard","x":80,"y":79,"width":18,"height":20})
 var same=await batch_preview(g,e,JSON.stringify(noop));check(same.get("ok",false) and same.hash==direct.hash,"No-op changed canonical hash")
 if same.get("ok",false):await button_click(e.batch_panel.apply_button);await process_frame
 check(e.model.past==after and e.validated.hash==direct.hash,"No-op created history or changed digest")
 finished_cases+=1;print("V%d %d actual native human seats %s: exact typed rename/rectangle, Apply/Undo/Redo/no-op"%[version,e.human_count(),str(dims)])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual authoring TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 for entry in [[2,2,Vector2i(1024,600)],[3,2,Vector2i(1600,900)],[4,2,Vector2i(1920,1080)],[5,12,Vector2i(1920,1080)]]:
  var id=e.send_packet("scenario_template","qa_template",{"id":"twelve-boroughs" if entry[1]==12 else "balanced-two-townships"},e.model.revision)
  var template=await packet(g,id);check(template.get("ok",false),"Actual template failed")
  if template.get("ok",false):await run_case(g,e,JSON.parse_string(template.canonical),entry[0],entry[2])
 check(finished_cases==4,"Not all actual native reference cases completed")
 check(g.profile==profile and g.profile_writes==0,"Typed edits changed ordinary profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native/TCP typed objective and region reference edits V2–V5, 2/12 humans, exact combined move and rect, single Apply/Undo/Redo/no-op, strict collision/missing/bounds, three viewports")
 quit(1 if failures else 0)
