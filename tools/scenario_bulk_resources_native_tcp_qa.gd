extends "res://tools/scenario_native_authoring_tcp_qa.gd"
# Real native preview/apply through local TCP. No relay or game orders.
var finished_cases=0
func open_batch_real(e):
 e.select_workspace("tools",false);await process_frame
 var b=named_button(e.sidebar_items,"Apply edit batch…")
 if is_instance_valid(b):e.sidebar.ensure_control_visible(b);await process_frame
 await button_click(b);await process_frame
 check(is_instance_valid(e.batch_panel),"Native batch panel unavailable")
func fixture(v,count):
 var d=Draft.blank(v);d.name="Resource workshop";d.template.map="heartland";d.template.size="colossal";d.template.seed=42;d.rules.level=0;d.rules.era=2
 if v>=2:d.template.kind="blank";d.template.opening="minimal";d.template.fairStarts=false;d.description="Keep this";d.tags=["workshop"]
 d.seats=[]
 for i in count:
  var seat=Draft.default_seat(i,v);seat.bot=false;seat.team=0;seat.color=i
  if v>=2:seat.start=[[40,160,280,400][i%4],[40,220,410][i/4]]
  d.seats.append(seat)
 return d
func resources_for(p,count,v):
 var mask=Marshalls.base64_to_raw(p.resourceMask);var edge=int(p.n);var rows=[]
 for y in range(4,edge-4,6):
  for x in range(4,edge-4,6):
   if mask[x+y*edge] and rows.size()<count:rows.append([x,y,"oil" if rows.is_empty() and v>=2 else ["food","timber","steel"][rows.size()%3],1000+rows.size()])
 check(rows.size()==count,"Insufficient actual resource mask candidates")
 return rows
func verify_case(g,e,base,version,dims,count):
 root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame
 e.import_text(JSON.stringify(base));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid() and not e.host_button.disabled,"Actual source import unavailable: "+str(p.get("error","")))
 if not p.get("ok",false):return
 var prior=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var hash=p.hash;var revision=e.model.revision
 var rows=resources_for(p,count,version);var expected=base.duplicate(true);expected.resources=rows
 var id=e.send_packet("scenario_preview","qa_expected",{"scenario":JSON.stringify(expected)},e.model.revision);var direct=await packet(g,id)
 check(direct.get("ok",false),"Explicit authored resource World invalid: "+str(direct.get("error","")))
 if not direct.get("ok",false):return
 await open_batch_real(e)
 if not is_instance_valid(e.batch_panel):return
 var add={"op":"add_resources","rows":rows}
 if version==1:
  var invalid=await batch_preview(g,e,JSON.stringify([{"op":"add_resources","rows":[[rows[0][0],rows[0][1],"oil",100]]}]))
  assert_no_candidate(e,invalid,"operation")
 if version==2:
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"set_metadata","changes":{"name":"Must not persist"}},{"op":"add_resources","rows":[rows[0],rows[0]]}]))
  assert_no_candidate(e,bad,"operation");check(int(bad.operationIndex)==1 and "duplicate" in str(bad.error),"Indexed duplicate not surfaced")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"add_resources","rows":[[40,40,"food",100]]}]))
  assert_no_candidate(e,bad,"world")
 check(e.model.serialized()==prior and e.model.past==history and e.model.revision==revision and e.validated.hash==hash,"Rejected batch changed prior draft")
 var candidate=await batch_preview(g,e,JSON.stringify([add]))
 check(candidate.get("ok",false) and candidate.hash==direct.hash and candidate.canonical==direct.canonical and candidate.preview==direct.preview and candidate.nodes==direct.nodes,"Bulk add preview differs from direct actual World: "+str(candidate.get("error","")))
 if not candidate.get("ok",false):e.close_batch();return
 var bp=e.batch_panel
 check(not bp.apply_button.disabled and bp.panel.get_global_rect().encloses(bp.apply_button.get_global_rect()) and e.model.serialized()==prior and e.model.past==history,"Native bulk preview mutated draft or Apply unavailable")
 await button_click(bp.apply_button);await process_frame;await process_frame
 check(not is_instance_valid(e.batch_panel) and e.model.past.size()==history.size()+1 and e.model.past.back().kind=="document" and e.validated.hash==direct.hash and not e.host_button.disabled,"Bulk add not one validated edit")
 var added=e.model.serialized().duplicate(true);check(added.resources.size()==count and added.seats==prior.seats and added.get("triggers")==prior.get("triggers"),"Bulk add changed existing document")
 e.undo();var restored=await validate(g,e)
 check(restored.hash==hash and e.model.serialized()==prior and e.model.past==history and not e.host_button.disabled,"One Undo lost exact original")
 e.redo();var redone=await validate(g,e)
 check(redone.hash==direct.hash and e.model.serialized()==added and not e.host_button.disabled,"One Redo lost exact added deposits")
 if version==5:
  var added_history=e.model.past.duplicate(true);var tiles=rows.map(func(r):return r.slice(0,2))
  await open_batch_real(e)
  if not is_instance_valid(e.batch_panel):return
  var bad=await batch_preview(g,e,JSON.stringify([{"op":"remove_resources","tiles":[tiles[0],tiles[0]]}]))
  assert_no_candidate(e,bad,"operation")
  bad=await batch_preview(g,e,JSON.stringify([{"op":"remove_resources","tiles":[tiles[0],[40,40]]}]))
  assert_no_candidate(e,bad,"operation")
  check(e.model.serialized()==added and e.model.past==added_history,"Rejected bulk removal changed draft")
  var removal=await batch_preview(g,e,JSON.stringify([{"op":"remove_resources","tiles":tiles}]))
  check(removal.get("ok",false) and removal.hash==hash and removal.canonical==p.canonical and removal.preview==p.preview and removal.nodes==p.nodes,"Exact bulk remove differs from prior World")
  if not removal.get("ok",false):e.close_batch();return
  await button_click(e.batch_panel.apply_button);await process_frame;await process_frame
  check(e.model.serialized()==prior and e.model.past.size()==added_history.size()+1 and e.validated.hash==hash and not e.host_button.disabled,"Bulk removal not one exact edit")
  e.undo();restored=await validate(g,e)
  check(restored.hash==direct.hash and e.model.serialized()==added and e.model.past==added_history,"Remove Undo lost exact added rows")
  e.redo();redone=await validate(g,e)
  check(redone.hash==hash and e.model.serialized()==prior and not e.host_button.disabled,"Remove Redo lost original")
 finished_cases+=1;print("V%d %d actual human seats %s: %d exact authored resources, one Apply/Undo/Redo"%[version,e.human_count(),str(dims),count])
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual authoring TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true);g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 for entry in [[1,2,Vector2i(1024,600),300],[2,2,Vector2i(1024,600),300],[3,2,Vector2i(1600,900),300],[4,2,Vector2i(1920,1080),300],[5,12,Vector2i(1920,1080),2048]]:
  await verify_case(g,e,fixture(entry[0],entry[1]),entry[0],entry[2],entry[3])
 check(finished_cases==5,"Not all actual native bulk resource cases completed")
 check(g.profile==profile and g.profile_writes==0,"Bulk changes mutated ordinary profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual native/TCP bulk resources V1–V5, 2/12 humans, three viewports, 300/2048 additions, full removal, exact World/one Apply/Undo/Redo, rejected batches unchanged")
 quit(1 if failures else 0)
