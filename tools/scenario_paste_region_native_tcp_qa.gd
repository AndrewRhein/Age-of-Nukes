extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Actual native edit batch with independent canonical source documents.
var finished_cases=0
func open_batch_real(e):
 e.select_workspace("tools",false);await process_frame
 var b=named_button(e.sidebar_items,"Apply edit batch…")
 if is_instance_valid(b):e.sidebar.ensure_control_visible(b);await process_frame
 await button_click(b);await process_frame
 check(is_instance_valid(e.batch_panel),"Native batch panel unavailable")
func fixture(source,v,count,add_district=false):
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
 d.triggers={"format":"age-of-nukes-scenario-triggers","version":3 if v==5 else 2,"objectives":[{"id":"town","title":"Town supplies","audience":1}],"triggers":[{"id":"supplies","name":"Supplies","when":[{"kind":"stock","seat":1,"resource":"timber","atLeast":300}],"effects":[{"kind":"complete","objective":"town"}]}]}
 if v==5:d.triggers.regions=[{"id":"yard","name":"Yard","x":80,"y":80,"width":5,"height":5}]
 if add_district:
  var x=70 if count==2 else 100;var y=x;var owner=0 if count==2 else 11
  d.name="Independent source";d.description="Not copied";d.tags=["source"]
  d.terrain.append([x-1,y,3,"water"]);d.terrain.append([x+5,y+4,2,"land"])
  d.resources.append([x+11,y+3,"timber",777])
  d.sites.append([owner,"home",x+4,y+4,0] if v>=4 else [owner,"home",x+4,y+4])
  d.units.append([owner,"worker",x+9,y+9,null] if v>=3 else [owner,"worker",x+9,y+9])
 return d
func manual(d,op,v,rotate):
 var out=d.duplicate(true);var x=int(op.destination[0]);var y=int(op.destination[1]);var owner=int(op.seatMap[0][1])
 if rotate:
  out.terrain.append([x+13,y,1,"water"]);out.terrain.append([x+13,y+1,1,"water"]);out.terrain.append([x+9,y+5,1,"land"]);out.terrain.append([x+9,y+6,1,"land"])
  out.resources.append([x+10,y+11,"timber",777]);out.sites.append([owner,"home",x+9,y+4,0] if v>=4 else [owner,"home",x+9,y+4]);out.units.append([owner,"worker",x+4,y+9,null] if v>=3 else [owner,"worker",x+4,y+9])
 else:
  out.terrain.append([x,y,2,"water"]);out.terrain.append([x+5,y+4,2,"land"])
  out.resources.append([x+11,y+3,"timber",777]);out.sites.append([owner,"home",x+4,y+4,0] if v>=4 else [owner,"home",x+4,y+4]);out.units.append([owner,"worker",x+9,y+9,null] if v>=3 else [owner,"worker",x+9,y+9])
 return out
func actual_preview(g,e,doc):
 var id=e.send_packet("scenario_preview","qa_expected",{"scenario":JSON.stringify(doc)},e.model.revision)
 return await packet(g,id)
func verify_case(g,e,source,d,op,expected,v,dims):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 var s=await actual_preview(g,e,source);check(s.get("ok",false),"Independent source actual World invalid: "+str(s.get("error","")))
 if not s.get("ok",false):return
 op.sourceScenario=s.canonical;op.sourceHash=s.hash
 e.import_text(JSON.stringify(d));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid() and not e.host_button.disabled,"Actual destination import unavailable: "+str(p.get("error","")))
 if not p.get("ok",false):return
 var prior=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var hash=p.hash;var revision=e.model.revision
 var direct=await actual_preview(g,e,expected)
 check(direct.get("ok",false),"Direct expected World invalid: "+str(direct.get("error","")))
 if not direct.get("ok",false):return
 await open_batch_real(e)
 if not is_instance_valid(e.batch_panel):return
 if v==2:
  var wrong=op.duplicate(true);wrong.sourceHash="0".repeat(64)
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"set_metadata","changes":{"name":"Must not persist"}},wrong]))
  assert_no_candidate(e,bad,"operation");check(int(bad.operationIndex)==1 and "Source scenario changed" in str(bad.error),"Indexed source hash refusal missing")
  wrong=op.duplicate(true);wrong.seatMap=[[2,11]]
  bad=await batch_preview(g,e,JSON.stringify([wrong]));assert_no_candidate(e,bad,"operation")
  wrong=op.duplicate(true);wrong.destination=[36,36]
  bad=await batch_preview(g,e,JSON.stringify([wrong]));assert_no_candidate(e,bad,"world")
 if v==5:
  var bad=await batch_preview(g,e,JSON.stringify([op,op]))
  assert_no_candidate(e,bad,"operation");check(int(bad.operationIndex)==1 and "authored resource" in str(bad.error),"Repeated paste collision not surfaced")
 check(e.model.serialized()==prior and e.model.past==history and e.model.revision==revision and e.validated.hash==hash,"Rejected paste changed destination draft")
 var candidate=await batch_preview(g,e,JSON.stringify([op]))
 check(candidate.get("ok",false) and candidate.hash==direct.hash and candidate.canonical==direct.canonical and candidate.preview==direct.preview and candidate.nodes==direct.nodes and candidate.get("authoredSites",[])==direct.get("authoredSites",[]) and candidate.get("authoredUnits",[])==direct.get("authoredUnits",[]),"Paste differs from direct actual World: "+str(candidate.get("error","")))
 if not candidate.get("ok",false):e.close_batch();return
 var bp=e.batch_panel
 check(not bp.apply_button.disabled and bp.panel.get_global_rect().encloses(bp.apply_button.get_global_rect()) and e.model.serialized()==prior and e.model.past==history,"Preview mutated destination or Apply unavailable")
 await button_click(bp.apply_button);await process_frame;await process_frame
 check(not is_instance_valid(e.batch_panel) and e.model.past.size()==history.size()+1 and e.model.past.back().kind=="document" and e.validated.hash==direct.hash and not e.host_button.disabled,"Paste not one validated edit")
 var pasted=e.model.serialized().duplicate(true)
 check(pasted.seats==prior.seats and pasted.name==prior.name and pasted.get("triggers")==prior.get("triggers"),"Paste changed destination ownership metadata")
 e.undo();var restored=await validate(g,e)
 check(restored.hash==hash and e.model.serialized()==prior and e.model.past==history and not e.host_button.disabled,"One Undo lost exact original")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==direct.hash and e.model.serialized()==pasted and not e.host_button.disabled,"One Redo lost exact pasted district")
 var unchanged=await actual_preview(g,e,source);check(unchanged.hash==s.hash and unchanged.canonical==s.canonical,"Independent source changed")
 finished_cases+=1;print("V%d %d→%d actual human seats %s: %d→%d tile map, exact paste and one Apply/Undo/Redo"%[v,source.seats.size(),e.human_count(),str(dims),int(s.n),int(p.n)])
func legal_tile(p):
 var n=int(p.n);var mask=Marshalls.base64_to_raw(p.resourceMask)
 for y in range(3,n-3):
  for x in range(3,n-3):
   if mask[x+y*n]:return [x,y]
 return []
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual authoring TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var v1=Draft.blank(1);v1.template.map="heartland";v1.template.seed=42;v1.template.size="small";v1.seats[1].bot=false
 var dest=v1.duplicate(true);dest.template.size="medium";dest.template.seed=73
 var p1=await actual_preview(g,e,v1);var p2=await actual_preview(g,e,dest)
 var a=legal_tile(p1);var b=legal_tile(p2);check(a.size()==2 and b.size()==2,"No actual legal V1 resource tiles")
 if a.size()==2 and b.size()==2:
  v1.resources=[[a[0],a[1],"food",321]];var expected=dest.duplicate(true);expected.resources=[[b[0],b[1],"food",321]]
  await verify_case(g,e,v1,dest,{"op":"paste_region","source":[a[0],a[1],1,1],"destination":b,"transform":"copy","layers":["resources"],"seatMap":[]},expected,1,Vector2i(1024,600))
 var id=e.send_packet("scenario_template","qa_template",{"id":"balanced-two-townships"},e.model.revision);var two=await packet(g,id)
 id=e.send_packet("scenario_template","qa_template",{"id":"twelve-boroughs"},e.model.revision);var twelve=await packet(g,id)
 check(two.get("ok",false) and twelve.get("ok",false),"Actual source template unavailable")
 if two.get("ok",false) and twelve.get("ok",false):
  for entry in [[2,2,Vector2i(1024,600)],[3,12,Vector2i(1600,900)],[4,2,Vector2i(1920,1080)],[5,12,Vector2i(1920,1080)]]:
   var v=entry[0];var small=entry[1]==2;var source=fixture(JSON.parse_string(two.canonical if small else twelve.canonical),v,entry[1],true);var d=fixture(JSON.parse_string(twelve.canonical if small else two.canonical),v,12 if small else 2)
   var rotate=v>=3;var op={"op":"paste_region","source":[70,70,16,14] if small else [100,100,16,14],"destination":[100,100] if small else [70,70],"transform":"rotate-90" if rotate else "copy","layers":["terrain","resources","civilian-sites","civilian-units"],"seatMap":[[0,11]] if small else [[11,0]]}
   await verify_case(g,e,source,d,op,manual(d,op,v,rotate),v,entry[2])
 check(finished_cases==5,"Not all actual native paste cases completed")
 check(g.profile==profile and g.profile_writes==0,"Paste modified ordinary profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native/TCP independent region paste V1–V5, 2↔12 humans and different dimensions, three viewports, source exact, destination one Apply/Undo/Redo, negative batches unchanged")
 quit(1 if failures else 0)
