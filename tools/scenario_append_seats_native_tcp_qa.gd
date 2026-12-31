extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Actual native atomic batch preview/apply through the local desktop TCP
# bridge. No match starts, public relay, gameplay orders, or asset changes.
var finished_cases=0
func convert_fixture(source,version):
 var s=source.duplicate(true);s.version=version;s.rules.level=0;s.rules.era=1;s.rules.victory="conquest"
 for i in s.seats.size():s.seats[i].bot=false;s.seats[i].team=0;s.seats[i].color=i
 for i in s.sites.size():
  s.sites[i]=s.sites[i].slice(0,4)
  if version>=4:s.sites[i].append(0)
 for i in s.units.size():
  s.units[i]=s.units[i].slice(0,4)
  if version>=3:s.units[i].append(null)
 if version>=4:s.berths=[]
 else:s.erase("berths")
 s.triggers={"format":"age-of-nukes-scenario-triggers","version":3 if version==5 else 2,"objectives":[{"id":"town","audience":1,"title":"Town supplies"}],"triggers":[{"id":"milestone","name":"Milestone","when":[{"kind":"stock","seat":1,"resource":"timber","atLeast":300}],"effects":[{"kind":"complete","objective":"town"}]}]}
 if version==5:s.triggers.regions=[{"id":"yard","name":"Town yard","x":40,"y":44,"width":5,"height":5}]
 return s
func open_batch_real(e):
 e.select_workspace("tools",false);await process_frame
 var b=named_button(e.sidebar_items,"Apply edit batch…")
 if is_instance_valid(b):e.sidebar.ensure_control_visible(b);await process_frame
 await button_click(b);await process_frame
 check(is_instance_valid(e.batch_panel),"Native batch panel unavailable")
func fixture(source,version,count):
 var full=convert_fixture(source,version);var base=full.duplicate(true);var ops=[]
 if count==3:
  base.template.fairStarts=false;base.terrain.append([95,95,2,"water"])
  if version>=4:base.sites.append([0,"airport",60,46,1]);base.berths=[[0,"airlift",60,46],[0,"airlift",60,46]]
  full=base.duplicate(true);var seat=base.seats[1].duplicate(true);seat.color=2;seat.start=[140,40]
  var site=[2,"home",134,36,0] if version>=4 else [2,"home",134,36]
  var unit=[2,"worker",142,45,null] if version>=3 else [2,"worker",142,45]
  var resource=[148,48,"food",180]
  full.seats.append(seat);full.sites.append(site);full.units.append(unit);full.resources.append(resource)
  ops=[{"op":"append_seats","seats":[seat]},{"op":"add_sites","rows":[site]},{"op":"add_units","rows":[unit]},{"op":"put_resource","row":resource}]
 else:
  base.seats=base.seats.slice(0,2);base.sites=base.sites.filter(func(r):return int(r[0])<2);base.units=base.units.filter(func(r):return int(r[0])<2)
  ops=[{"op":"append_seats","seats":full.seats.slice(2)},{"op":"add_sites","rows":full.sites.filter(func(r):return int(r[0])>=2)},{"op":"add_units","rows":full.units.filter(func(r):return int(r[0])>=2)}]
 return {"base":base,"full":full,"ops":ops}
func actual_import(g,e,d):
 e.import_text(JSON.stringify(d));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid() and not e.host_button.disabled,"Native prior exact authored scenario unavailable: "+str(p.get("error","")))
 return p
func run_case(g,e,source,version,count,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var f=fixture(source,version,count);var p=await actual_import(g,e,f.base)
 if not p.get("ok",false):return
 var prior=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var hash=p.hash;var edge=e.model.n;var revision=e.model.revision
 var expected_id=e.send_packet("scenario_preview","qa_expected",{"scenario":JSON.stringify(f.full)},e.model.revision)
 var expected=await packet(g,expected_id);check(expected.get("ok",false),"Direct expected final World invalid: "+str(expected.get("error","")))
 if not expected.get("ok",false):return
 await open_batch_real(e)
 if not is_instance_valid(e.batch_panel):return
 if version==2:
  var legacy=[{"op":"set_seats","seats":f.full.seats}]
  var bad=await batch_preview(g,e,JSON.stringify(legacy));assert_no_candidate(e,bad,"operation");check("clearing" in str(bad.error),"Original resize guard removed")
  var seat=f.full.seats[2].duplicate(true);seat.start=[41,40]
  bad=await batch_preview(g,e,JSON.stringify([{"op":"set_metadata","changes":{"name":"Do not adopt"}},{"op":"append_seats","seats":[seat]}]));assert_no_candidate(e,bad,"world")
  seat.start=null
  bad=await batch_preview(g,e,JSON.stringify([{"op":"append_seats","seats":[seat]}]));assert_no_candidate(e,bad,"operation")
  seat=f.full.seats[2].duplicate(true)
  bad=await batch_preview(g,e,JSON.stringify([{"op":"paint","x":140,"y":40,"width":1,"height":1,"brush":"water"},{"op":"append_seats","seats":[seat]}]));assert_no_candidate(e,bad,"world")
  check(e.model.serialized()==prior and e.model.past==history and e.model.revision==revision and e.validated.hash==hash,"Rejected native batch changed prior draft/history/hash")
 var result=await batch_preview(g,e,JSON.stringify(f.ops))
 check(result.get("ok",false) and result.hash==expected.hash and result.canonical==expected.canonical and int(result.n)==edge,"Actual append batch did not match direct validated canonical: "+str(result.get("error","")))
 if not result.get("ok",false):e.close_batch();return
 var bp=e.batch_panel
 check(not bp.apply_button.disabled and bp.panel.get_global_rect().encloses(bp.apply_button.get_global_rect()),"Native batch Apply unavailable/outside viewport")
 check(e.model.serialized()==prior and e.model.past==history and e.validated.hash==hash,"Preview changed prior draft")
 await button_click(bp.apply_button);await process_frame;await process_frame
 check(not is_instance_valid(e.batch_panel) and e.model.past.size()==history.size()+1 and e.model.past.back().kind=="document" and e.validated.hash==expected.hash and e.model.n==edge and e.model.config.seats.size()==count and e.human_count()==count and not e.host_button.disabled,"Actual append Apply was not one validated playable edit")
 var expanded=e.model.serialized().duplicate(true)
 check(expanded.seats.slice(0,2)==prior.seats and expanded.triggers==prior.triggers and expanded.name==prior.name and expanded.description==prior.description and expanded.tags==prior.tags and expanded.terrain==prior.terrain,"Old seat IDs/metadata/terrain/triggers changed")
 for key in ["resources","sites","units","berths"]:
  for row in prior.get(key,[]):check(expanded.get(key,[]).has(row),"Old authored row changed: "+key)
 e.undo();var restored=await validate(g,e)
 check(restored.hash==hash and e.model.serialized()==prior and e.model.past==history and e.model.config.seats.size()==2 and not e.host_button.disabled,"Single Undo failed to restore exact prior document")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==expected.hash and e.model.serialized()==expanded and e.model.config.seats.size()==count and not e.host_button.disabled,"Single Redo failed to restore exact appended document")
 if count==12:
  await open_batch_real(e)
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"append_seats","seats":[f.full.seats.back()]}]));assert_no_candidate(e,bad,"operation");check("12 total" in str(bad.error),"12-seat cap lost")
  e.close_batch();check(e.validated.hash==expected.hash and e.model.serialized()==expanded,"Rejected 13th seat changed draft")
 finished_cases+=1
 print("V%d actual native 2→%d humans, %s, same edge %d, exact Apply/Undo/Redo and host"%[version,count,str(dims),edge])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual authoring TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 for entry in [[2,3,Vector2i(1024,600)],[3,3,Vector2i(1600,900)],[4,3,Vector2i(1920,1080)],[5,12,Vector2i(1920,1080)]]:
  var id=e.send_packet("scenario_template","qa_template",{"id":"twelve-boroughs" if entry[1]==12 else "balanced-two-townships"},e.model.revision)
  var t=await packet(g,id);check(t.get("ok",false),"Actual template failed")
  if t.get("ok",false):await run_case(g,e,JSON.parse_string(t.canonical),entry[0],entry[1],entry[2])
 check(finished_cases==4,"Not every actual native case completed")
 check(g.profile==profile and g.profile_writes==0,"Atomic append changed ordinary profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native/TCP append-only V2–V5 authoring, 2→3/12 human scenarios, existing layers and IDs unchanged, invalid/overlap atomic rejection, exact single Apply/Undo/Redo, three viewports and Host eligibility")
 quit(1 if failures else 0)
