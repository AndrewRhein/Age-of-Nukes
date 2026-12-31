extends "res://tools/infrastructure_trial_ui_test.gd"
# Actual native Road drag and paused local bridge: paid foundations remain
# when Stop removes all current worker assignments.
func run():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.zoom=.75;g.sound=false;g.vis=Art.new();g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Deck.new(g);g.wire=request
 if not await launch():finish_probe(g);return
 var o=await open(g,2,0,194,"enabled")
 if o.is_empty():finish_probe(g);return
 var workers=g.selected.duplicate()
 check(workers.size()>=2,"Actual owned workers available")
 if workers.size()<2:finish_probe(g);return
 var first=int(workers[0]);var other=int(workers[1])
 g.selected=[first]
 var route=await find_crossing(g,o.init)
 if route.is_empty():finish_probe(g);return
 var from=route.a;var to=route.b;var q=route.quote
 var before=sections(g,o.opening).size()
 g.set_place("road");g.focus=from;event(g,from,true,true);g.preview_site(to)
 var serial1=g.preview_pending;var p=await read(func(v):return int(v.get("request",-1))==serial1)
 if p.is_empty():finish_probe(g);return
 g.receive(p);g.focus=to;event(g,to,false,true)
 var paid=await read(func(v):return v.has("units") and sections(g,v).size()==before+p.segments.size())
 if paid.is_empty():finish_probe(g);return
 receipt(g,o.opening,paid,p)
 var paid_ids=sections(g,paid).map(func(u):return int(u[0]))
 check(sections(g,paid).all(func(u):return u[9]>0),"Actual paid foundations unfinished")
 update(g,paid);g.selected=[first];g.set_place("")
 g.give("stop","",Vector2.ZERO,0,0,false)
 var stopped=await read(func(v):return v.has("units") and rows(g,v).any(func(u):return int(u[0])==first and u[15]=="idle"))
 if stopped.is_empty():finish_probe(g);return
 check(stopped.stock==paid.stock and sections(g,stopped).all(func(u):return u[9]>0),"Actual Stop preserves paid abandoned plans")
 update(g,stopped);g.selected=[other]
 await create_timer(.3).timeout
 g.set_place("road");g.focus=from;event(g,from,true,true);g.preview_site(to)
 var serial2=g.preview_pending;var existing=await read(func(v):return int(v.get("request",-1))==serial2)
 if existing.is_empty():finish_probe(g);return
 g.receive(existing)
 check(g.check==existing and not existing.valid and existing.reason=="existing" and int(existing.get("unfinishedCount",0))==paid_ids.size(),"Actual native quote counts only own paid unfinished sections")
 check("Right-click with a worker to resume" in Corridor.caption(existing) and not "already paved" in Corridor.caption(existing),"Truthful actual native unfinished caption")
 check(existing.path.size()>=paid_ids.size(),"Actual existing path covers paid sections")
 var old_commands=builds(g).size()
 g.focus=to;event(g,to,false,true)
 check(builds(g).size()==old_commands+1,"Native repeated drag sends actual ordinary typed request")
 var note="%d unfinished sections. Right-click with a worker to resume; no new purchase."%paid_ids.size()
 var refused=await read(func(v):return v.has("units") and v.get("note","")==note)
 if refused.is_empty():finish_probe(g);return
 check(refused.stock==stopped.stock and sections(g,refused).map(func(u):return int(u[0]))==paid_ids,"Existing-only rejected drag never charged or replaced sites")
 update(g,refused);g.selected=[other]
 var mixed={}
 var end=Vector2.ZERO
 var n=int(o.init.n)
 for extra in [2,4,6,8]:
  var point=to+Vector2(extra,0)
  serial+=1;request({"op":"check","request":serial,"k":"road","start":int(from.x)+int(from.y)*n,"x":point.x,"y":point.y,"turn":0})
  var answer=await read(func(v):return int(v.get("request",-1))==serial)
  if answer.get("valid",false) and answer.path.size()>answer.segments.size() and answer.path.size()>existing.path.size():
   mixed=answer;end=point;break
 check(not mixed.is_empty(),"Actual route extension over already paid unfinished sections")
 if mixed.is_empty():finish_probe(g);return
 g.set_place("road");g.focus=from;event(g,from,true,true);g.preview_site(end)
 var serial3=g.preview_pending;var actual=await read(func(v):return int(v.get("request",-1))==serial3)
 if actual.is_empty():finish_probe(g);return
 g.receive(actual)
 var path_ids={}
 for j in actual.path:path_ids[int(j)]=true
 var expected=sections(g,refused).filter(func(u):return u[9]>0 and path_ids.has(int(u[3])+int(u[4])*n)).size()
 print("Actual mixed unfinished count: independently counted ",expected," / quote ",actual.get("unfinishedCount",0))
 check(actual.valid and actual.path==mixed.path and actual.cost==mixed.cost and expected>0 and int(actual.get("unfinishedCount",0))==expected,"Actual typed mixed quote counts only existing unfinished plates")
 check("New:" in Corridor.caption(actual) and "existing unfinished" in Corridor.caption(actual) and "Right-click with a worker to resume" in Corridor.caption(actual),"Mixed native caption separates new purchase from old unfinished sections")
 for text in [Corridor.caption(existing),Corridor.caption(actual)]:check(ThemeDB.fallback_font.get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x<g.size.x-54.,"Native unfinished hint fits actual viewport")
 print("Actual native existing caption: "+Corridor.caption(existing)+"; actual note: "+refused.note+"; mixed caption: "+Corridor.caption(actual)+" / "+Corridor.cost(actual,g.db.res))
 g.focus=end;event(g,end,false,true)
 var extended=await read(func(v):return v.has("units") and sections(g,v).size()==paid_ids.size()+actual.segments.size())
 if extended.is_empty():finish_probe(g);return
 receipt(g,refused,extended,actual)
 update(g,extended);g.selected=[other];g.set_place("")
 g.give("stop","",Vector2.ZERO,0,0,false)
 var stopped2=await read(func(v):return v.has("units") and rows(g,v).any(func(u):return int(u[0])==other and u[15]=="idle"))
 if stopped2.is_empty():finish_probe(g);return
 update(g,stopped2);g.selected=[other]
 var bank=sections(g,stopped2).filter(func(u):return u[1]=="road" and int(u[0]) in paid_ids)[0]
 # Actual native right-click target callback, with source-only Art mock
 # omitting 3D picking; production bridge executes the existing go order.
 g.order(Vector2(bank[3],bank[4]),int(bank[0]))
 var resumed=await read(func(v):return v.has("units") and rows(g,v).any(func(u):return int(u[0])==other and u[15]=="build" and int(u[25])==int(bank[0])))
 if resumed.is_empty():finish_probe(g);return
 check(resumed.stock==stopped2.stock and sections(g,resumed).size()==sections(g,stopped2).size(),"Other own worker resumes actual paid site with no extra charge")
 var fixture=OS.get_environment("AON_ROAD_RESUME_FIXTURE")
 if not fixture.is_empty():
  var f=JSON.parse_string(FileAccess.get_file_as_string(fixture))
  check(Corridor.caption(f.finished)=="This stretch is already paved." and not f.finished.has("unfinishedCount"),"Actual completed World quote preserves old native caption")
  check(not "New:" in Corridor.caption(f.newOnly) and not f.newOnly.has("unfinishedCount"),"Actual new-only World quote preserves old native caption")
  check("Right-click with a worker to resume" in Corridor.caption(f.observedOnly) and "existing unfinished" in Corridor.caption(f.mixedPreview),"Actual World and native TCP warning agree")
 finish_probe(g)
func finish_probe(g):
 close_bridge();g.queue_free();await process_frame
 if not failures:print("Pass: actual native TCP Stop/re-drag owner-only unfinished warning and truthful authority note, mixed new cost/existing unfinished, existing right-click resume no charge, finished/new-only unchanged")
 quit(int(failures>0))
