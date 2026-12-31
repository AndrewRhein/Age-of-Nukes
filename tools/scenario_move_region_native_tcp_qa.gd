extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Actual native editor batch preview/apply/undo through local TCP. Only
# authored map layers and civilian placements; no match start or relay.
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
func make_fixture(source,version):
 var d=source.duplicate(true);d.version=version;d.template.fairStarts=false;d.rules.level=0;d.rules.era=1;d.rules.victory="conquest"
 for i in d.seats.size():d.seats[i].bot=false;d.seats[i].team=0;d.seats[i].color=i
 for i in d.sites.size():
  d.sites[i]=d.sites[i].slice(0,4)
  if version>=4:d.sites[i].append(0)
 for i in d.units.size():
  d.units[i]=d.units[i].slice(0,4)
  if version>=3:d.units[i].append(null)
 d.terrain.append([80,80,3,"water"]);d.resources.append([80,90,"timber",567]);d.sites.append([0,"home",90,90,0] if version>=4 else [0,"home",90,90])
 d.units.append([0,"worker",94,95,null] if version>=3 else [0,"worker",94,95]);d.units.append([0,"worker",95,95,null] if version>=3 else [0,"worker",95,95])
 if version>=4:
  d.berths=[]
  if d.seats.size()==2:d.sites.append([0,"airport",60,46,1]);d.berths=[[0,"airlift",60,46],[0,"airlift",60,46]]
 else:d.erase("berths")
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":3 if version==5 else 2,"objectives":[{"id":"town","audience":1,"title":"Town supplies"}],"triggers":[{"id":"milestone","name":"Milestone","when":[{"kind":"stock","seat":1,"resource":"timber","atLeast":300}],"effects":[{"kind":"complete","objective":"town"}]}]}
 if version==5:d.triggers.regions=[{"id":"yard","name":"Town yard","x":80,"y":80,"width":8,"height":8}]
 return d
func manual(d,rotate):
 var out=d.duplicate(true)
 out.terrain=out.terrain.filter(func(r):return not (int(r[0])==80 and int(r[1])==80))
 if rotate:
  for y in [70,71,72]:out.terrain.append([128,y,1,"water"])
 else:out.terrain.append([81,80,3,"water"])
 out.resources=out.resources.filter(func(r):return not (int(r[0])==80 and int(r[1])==90));out.resources.append([118,70,"timber",567] if rotate else [81,90,"timber",567])
 for r in out.sites:
  if int(r[2])==90 and int(r[3])==90:r[2]=118 if rotate else 91;r[3]=80 if rotate else 90
 for r in out.units:
  if int(r[3])==95 and int(r[2]) in [94,95]:
   var x=int(r[2]);r[2]=113 if rotate else x+1;r[3]=70+x-80 if rotate else 95
 return out
func verify_case(g,e,base,expected,op,version,dims,negative=false):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var p=await native_import(g,e,base)
 if not p.get("ok",false):return
 var prior=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var hash=p.hash;var revision=e.model.revision;var edge=e.model.n
 var id=e.send_packet("scenario_preview","qa_expected",{"scenario":JSON.stringify(expected)},e.model.revision);var direct=await packet(g,id)
 check(direct.get("ok",false),"Equivalent explicit moved World invalid: "+str(direct.get("error","")))
 if not direct.get("ok",false):return
 await open_batch_real(e)
 if not is_instance_valid(e.batch_panel):return
 if negative:
  var copy_op={"op":"copy_region","source":[79,79,18,20],"destination":[80,79],"transform":"copy","layers":["terrain","resources","civilian-sites","civilian-units"],"terrainMode":"overlay","seatMap":[[0,0]]}
  var bad=await batch_preview(g,e,JSON.stringify([copy_op]));assert_no_candidate(e,bad,"operation")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"paint","x":83,"y":80,"width":1,"height":1,"brush":"land"},{"op":"move_region","source":[80,80,3,1],"destination":[81,80],"transform":"copy","layers":["terrain"]}]))
  assert_no_candidate(e,bad,"operation");check("unrelated authored terrain" in str(bad.error),"Unrelated paint collision not surfaced")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"move_region","source":[80,90,1,1],"destination":[40,40],"transform":"copy","layers":["resources"]}]))
  assert_no_candidate(e,bad,"world")
  check(e.model.serialized()==prior and e.model.past==history and e.model.revision==revision and e.validated.hash==hash,"Rejected batch changed prior actual draft")
 var candidate=await batch_preview(g,e,JSON.stringify([op]))
 check(candidate.get("ok",false) and candidate.hash==direct.hash and candidate.canonical==direct.canonical and int(candidate.n)==edge,"Move preview differs from actual explicit World: "+str(candidate.get("error","")))
 if not candidate.get("ok",false):e.close_batch();return
 var bp=e.batch_panel
 check(not bp.apply_button.disabled and bp.panel.get_global_rect().encloses(bp.apply_button.get_global_rect()) and e.model.serialized()==prior and e.model.past==history,"Native move preview mutated draft or Apply unavailable")
 await button_click(bp.apply_button);await process_frame;await process_frame
 check(not is_instance_valid(e.batch_panel) and e.model.past.size()==history.size()+1 and e.model.past.back().kind=="document" and e.validated.hash==direct.hash and e.model.n==edge and not e.host_button.disabled,"Move Apply not one actual validated edit")
 var relocated=e.model.serialized().duplicate(true)
 check(relocated.seats==prior.seats and relocated.get("triggers")==prior.get("triggers") and relocated.get("removals",[])==prior.get("removals",[]) and relocated.get("berths",[])==prior.get("berths",[]),"Old seats/starts/trigger regions/removals/berths changed")
 check(relocated.resources.size()==prior.resources.size() and relocated.get("sites",[]).size()==prior.get("sites",[]).size() and relocated.get("units",[]).size()==prior.get("units",[]).size(),"Move duplicated or lost rows")
 e.undo();var restored=await validate(g,e)
 check(restored.hash==hash and e.model.serialized()==prior and e.model.past==history and not e.host_button.disabled,"Single Undo lost exact prior draft")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==direct.hash and e.model.serialized()==relocated and not e.host_button.disabled,"Single Redo lost exact relocated draft")
 finished_cases+=1;print("V%d %d actual native human seats %s %s: exact move/undo/redo, edge %d"%[version,e.human_count(),op.transform,str(dims),edge])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual authoring TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var v1=Draft.blank(1);v1.template.map="heartland";v1.template.seed=42;v1.seats[1].bot=false;var p=await native_import(g,e,v1)
 var r=Marshalls.base64_to_raw(p.resourceMask);var t=Marshalls.base64_to_raw(p.editMask);var edge=int(p.n);var at=Vector2i(-1,-1)
 for y in range(3,edge-3):
  for x in range(3,edge-5):
   if r[x+y*edge] and r[x+1+y*edge] and t[x+(y+1)*edge] and t[x+1+(y+1)*edge]:at=Vector2i(x,y);break
  if at.x>=0:break
 check(at.x>=0,"No actual V1 legal resource/terrain pair")
 if at.x>=0:
  v1.resources=[[at.x,at.y,"food",321]];v1.terrain=[[at.x,at.y+1,1,"land"]]
  var expected=v1.duplicate(true);expected.resources=[[at.x+1,at.y,"food",321]];expected.terrain=[[at.x+1,at.y+1,1,"land"]]
  await verify_case(g,e,v1,expected,{"op":"move_region","source":[at.x,at.y,1,2],"destination":[at.x+1,at.y],"transform":"copy","layers":["terrain","resources"]},1,Vector2i(1024,600))
 for entry in [[2,2,Vector2i(1024,600)],[3,2,Vector2i(1600,900)],[4,2,Vector2i(1920,1080)],[5,12,Vector2i(1920,1080)]]:
  var id=e.send_packet("scenario_template","qa_template",{"id":"twelve-boroughs" if entry[1]==12 else "balanced-two-townships"},e.model.revision)
  var template=await packet(g,id);check(template.get("ok",false),"Actual template failed")
  if not template.get("ok",false):continue
  var d=make_fixture(JSON.parse_string(template.canonical),entry[0]);var rotate=entry[0]==3
  var op={"op":"move_region","source":[80,80,16,19] if rotate else [79,79,18,20],"destination":[110,70] if rotate else [80,79],"transform":"rotate-90" if rotate else "copy","layers":["terrain","resources","civilian-sites","civilian-units"]}
  await verify_case(g,e,d,manual(d,rotate),op,entry[0],entry[2],entry[0]==2)
 check(finished_cases==5,"Not all actual native move cases completed")
 check(g.profile==profile and g.profile_writes==0,"Relocation changed ordinary profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native/TCP move region V1–V5, 2/12 human seats, overlapping translation and rotation, exact World preview/Apply/one Undo/Redo, collision rejection, three viewports")
 quit(1 if failures else 0)
