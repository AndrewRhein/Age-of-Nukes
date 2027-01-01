extends "res://tools/snapshot_reconcile_performance.gd"

# Replay pairs of real bridge packets before each viewport refresh. The
# baseline drops a pending index on packet two, as the original client did.
func paired_culls(f):
 check(f.deltas.size()==8 and f.deltas.all(func(p):return not p.full and p.gone.is_empty()),"eight real incremental packets")
 var games=[setup(f.init,f.news,false),setup(f.init,f.news,false)]
 var samples=[[],[]]
 var reused=[0,0]
 for r in 24:
  var views=[[],[]]
  for k in ([0,1] if r%2==0 else [1,0]):
   var g=games[k]
   g.vis.objs.clear()
   for node in f.init.nodes.slice(0,12):g.vis.objs[int(node[0])]=true
   g.prepare_repeat(f.init,f.news)
   g.steps=g.units_in_view
   g.update_units_in_view()
   for u in g.units_in_view:g.vis.objs[int(u[0])]=true
   var elapsed=0
   reused[k]=0
   for i in range(0,f.deltas.size(),2):
    var members=g.viewport_index.members
    g.receive(f.deltas[i].duplicate(true))
    if k==0 and g.viewport_index.ready:g.viewport_index.invalidate()
    g.receive(f.deltas[i+1].duplicate(true))
    var start=Time.get_ticks_usec()
    g.update_units_in_view()
    elapsed+=Time.get_ticks_usec()-start
    if g.viewport_index.valid and is_same(members,g.viewport_index.members):reused[k]+=1
    views[k].append(g.units_in_view.duplicate())
    for u in g.units_in_view:
     check(is_same(u,g.units[int(u[0])]),"live row after paired packets")
     g.vis.objs[int(u[0])]=true
   if r>=4:samples[k].append(elapsed)
  same(games[0],games[1],"paired viewport packets")
  check(views[0]==views[1],"ordered viewport at every draw")
 for series in samples:series.sort()
 print(JSON.stringify({"case":"four viewport refreshes after eight paired packets","seats":f.init.players.size(),
  "map":f.init.n,"rows":f.news.units.size(),"visible":games[1].units_in_view.size(),"reused":reused,
  "oldUsecP50P95":percentiles(samples[0]),"newUsecP50P95":percentiles(samples[1])}))
 for g in games:g.dispose()

func burst_behavior(f):
 var g=setup(f.init,f.news,false)
 g.steps=g.units_in_view
 viewport_check(g,"opening")
 var index=g.viewport_index
 var members=index.members
 var empty=packet(f.news,false,[],[])
 var anchor=g.units_in_view[0].duplicate(true)
 var extra=anchor.duplicate(true)
 extra[0]=g.units.keys().max()+1
 anchor[10]+=0.25
 for rows in [[],[anchor,extra],[],[]]:
  g.receive(packet(f.news,false,rows,[]))
  check(index.valid and index.ready and is_same(index.source,g.units),"track latest source across empty packets")
 viewport_check(g,"sparse edit and append between empty packets")
 check(is_same(members,index.members) and not index.ready,"consume the pending change without reseeding")
 check(g.units_in_view.back()[0]==extra[0],"append retains its original merge order")

 g.receive(packet(f.news,false,[anchor],[]))
 g.receive(empty.duplicate(true))
 g.receive(packet(f.news,false,[extra],[]))
 check(not index.valid,"two edits separated by an empty packet still fall back")
 viewport_check(g,"two changes in one burst")
 g.receive(empty.duplicate(true))
 g.receive(packet(f.news,false,[],[extra[0]]))
 check(not index.valid,"removals still invalidate")
 viewport_check(g,"removal after empty packet")
 g.receive(empty.duplicate(true))
 g.receive(packet(f.news,true,f.news.units,[]))
 check(not index.valid,"full snapshot still invalidates")
 viewport_check(g,"full reset after empty packet")
 g.receive(empty.duplicate(true))
 g.units=g.units.duplicate()
 g.receive(empty.duplicate(true))
 check(not index.valid,"reject unrelated source between empty packets")
 viewport_check(g,"source mismatch")
 g.dispose()

func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for size in ["small","medium","colossal"]:
  var path=dir.path_join(size+".json")
  if size=="medium" and not FileAccess.file_exists(path):continue
  var f=JSON.parse_string(FileAccess.get_file_as_string(path))
  if size=="colossal":burst_behavior(f)
  paired_culls(f)
  await process_frame
 if not failures:print("Pass: paired viewport draws, live rows, append order and burst invalidation")
 quit(1 if failures else 0)
