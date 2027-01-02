extends SceneTree
# Actual main receive path on real local bridge delta packets. Measure
# the disappearance scan and selection validation separately.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const ChartTest=preload("res://tools/unchanged_chart_test.gd")
const ViewportVisuals=preload("res://visuals.gd")

class RecordedArt extends ChartTest.Art:
 var removed=[]
 var remembered=[]
 func remove(id):
  removed.append(id)
  super.remove(id)
 func update(u,_dt,_clock,intel):
  if intel:remembered.append(u[0])

class SnapshotGame extends Game:
 var scan_all=false
 var scanned=0
 var intel_calls=0
 func _ready():set_process(false)
 func _process(_dt):pass
 func refresh():pass
 func move_camera():pass
 func setup_fixture(info,news):
  test="perf";sound=false
  for node in [world,camera,hud,lens,ui,dash,chart]:add_child(node)
  vis=RecordedArt.new()
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  deck=Deck.new(self)
  receive(info.duplicate(true))
  receive(news.duplicate(true))
 func scan_missing_units(fresh,ending_god):
  scanned+=units.size()
  super.scan_missing_units(fresh,ending_god)
 func update_intel(fresh,light,ending_god=false,gone=null):
  intel_calls+=1
  super.update_intel(fresh,light,ending_god,null if scan_all else gone)
 func prepare_repeat(info,news):
  # Native full opening resets panel/state. Fixture's first eight actual
  # packets have no scenery mutations. Reset any remembered presentation.
  motion.reset(false);units={};last_seen={};scouted_buildings={}
  selected=[];groups={};group_squads={}
  state={};deck_due=false;deck_frame=-1
  receive(news.duplicate(true))
  vis.removed.clear();vis.remembered.clear()
  scanned=0;intel_calls=0;laps.clear();frame_laps.clear()
 func result():
  return [units.keys(),units,last_seen.keys(),last_seen,scouted_buildings.keys(),scouted_buildings,vis.removed.duplicate(),vis.remembered.duplicate(),selected,groups,group_squads,nodes.keys(),nodes,resource_grid.supplies.keys(),vis.visibility.get_data(),motion.frames,state.tick]
 func dispose():
  if is_instance_valid(civ_files):civ_files.free()
  queue_free()

# Pre-reuse receive path. Keep the existing disappearance fast path in
# both arms of the copy benchmark so its savings aren't counted twice.
class CopyGame extends SnapshotGame:
 func snapshot_rows(full,changed:Dictionary,gone)->Dictionary:
  var fresh={} if full else units.duplicate()
  fresh.merge(changed,true)
  for id in gone:fresh.erase(int(id))
  return fresh

var failures=0
func check(v,why):
 if not v:failures+=1;printerr("SNAPSHOT QA: "+why)

func same(a,b,why):
 check(a.result()==b.result(),why+" exact ordered presentation state")

func receive_pair(a,b,p,why):
 a.receive(p.duplicate(true));b.receive(p.duplicate(true))
 same(a,b,why)

func setup(info,news,old,copy_rows=false):
 var game=CopyGame.new() if copy_rows else SnapshotGame.new()
 game.scan_all=old
 root.add_child(game);game.setup_fixture(info,news)
 return game

func packet(news,full,rows,gone,light=null):
 var q=news.duplicate(true)
 q.full=full;q.units=rows.duplicate(true);q.gone=gone.duplicate()
 q.lost=[];q.drain=[]
 if light:
  q.fog=Marshalls.raw_to_base64(light.get_data())
 else:q.fog="";q.shade=""
 return q

func selection_samples(game,ids):
 game.selected=ids.duplicate()
 var repeats=clampi(5000/ids.size(),5,100)
 var times=[[],[]]
 for r in 30:
  for k in ([0,1] if r%2==0 else [1,0]):
   var result
   var start=Time.get_ticks_usec()
   if k==0:
    for j in repeats:result=game.selected.filter(func(id):return game.units.has(id))
   else:
    for j in repeats:result=game.visible_selection()
   var elapsed=Time.get_ticks_usec()-start
   if r>=6:times[k].append(float(elapsed)/repeats)
   check(result==ids and not is_same(result,game.selected),"ordered independent selection copy")
 for series in times:series.sort()
 print(JSON.stringify({"case":"intact selection","map":game.session.n,"selected":ids.size(),
  "oldUsecPerCheckP50P95":percentiles(times[0]),"newUsecPerCheckP50P95":percentiles(times[1])}))

func selection_behavior(fixture):
 var info=fixture.init;var news=fixture.news
 var game=setup(info,news,false)
 var workers=news.units.filter(func(u):return u[1]=="worker")
 var crew=workers.filter(func(u):return int(u[2])==int(info.seat))
 crew.reverse()
 var ids=crew.map(func(u):return int(u[0]))
 game.selected=ids.duplicate()
 for delta in fixture.deltas:
  var previous=game.selected
  game.receive(delta.duplicate(true))
  check(game.selected==ids and not is_same(game.selected,previous),"ordered independent selection on a live delta")
 selection_samples(game,ids)
 # Observer stress only. Normal orders can include only the local workers.
 if info.players.size()==12:selection_samples(game,workers.map(func(u):return int(u[0])))
 var a=ids[0];var b=ids[1];var c=ids[2]
 game.receive(packet(news,false,[],[c]))
 var count=game.units.size()
 game.groups[1]=[a,b,a]
 game.selected=game.groups[1]
 game.receive(packet(news,false,[],[]))
 check(game.selected==[a,b,a] and not is_same(game.selected,game.groups[1]),"keep duplicates and detach the group")
 game.selected.append(b)
 game.receive(packet(news,false,[crew[2]],[a]))
 check(game.units.size()==count and game.units.has(c) and game.selected==[b,b],"same-size swap removes all stale IDs")
 check(game.groups[1]==[a,b,a],"selection edits do not mutate the saved group")
 game.selected[0]=a
 game.receive(packet(news,false,[],[]))
 check(game.selected==[b],"recheck in-place selection edits even without removals")
 check(game.command_ids(game.selected)==[b] and game.display_command_prefix(game.selected)==[b],"owned survivor and marker")
 var transferred=game.units[b].duplicate(true);transferred[2]=1
 game.receive(packet(news,false,[transferred],[]))
 check(game.selected==[b] and game.command_ids(game.selected).is_empty() and game.display_command_prefix(game.selected).is_empty(),"ownership transfer keeps inspection only")
 game.dispose()

func behavior(info,news):
 # Inspect the same presentation data with a selected seat, rather than
 # omniscient Watch, to test actual remembered-building and fog handling.
 var view=info.duplicate(true);view.watch=false
 var old=setup(view,news,true,true);var now=setup(view,news,false)
 var crew=news.units.filter(func(u):return u[1]=="worker" and int(u[2])==0)[0]
 var home=news.units.filter(func(u):return u[1] in ["hq","home"] and info.allies[int(u[2])]!=info.allies[0])[0]
 var worker_id=int(crew[0]);var building_id=int(home[0])
 var dark=Image.create_empty(info.n,info.n,false,Image.FORMAT_L8)
 old.selected=[worker_id];now.selected=[worker_id]
 # Full replacement and removal-list fallback retain exact original order.
 var missing=news.units.filter(func(u):return int(u[0])!=building_id and int(u[0])!=worker_id)
 var scan_before=now.scanned
 receive_pair(old,now,packet(news,true,missing,[],dark),"full snapshot removal")
 check(now.scanned>scan_before,"full packets retain previous-row scan")
 check(now.last_seen.has(building_id) and not now.units.has(building_id) and not now.selected.has(worker_id),"full fog memory or selection invalidation")
 receive_pair(old,now,packet(news,true,news.units,[],dark),"full snapshot complete restoration")
 var legacy=packet(news,true,news.units,[],dark);legacy.erase("full");legacy.erase("gone")
 receive_pair(old,now,legacy,"legacy complete snapshot without delta flags")
 scan_before=now.scanned
 receive_pair(old,now,packet(news,false,[],[building_id,worker_id],dark),"incremental gone in reversed order")
 check(now.scanned>scan_before,"multiple removals retain previous-row order and scan")
 check(now.last_seen.has(building_id) and not now.units.has(building_id),"incremental fog memory")
 # No-gone packets must still process remembered fog and current rows.
 var before=now.scanned
 receive_pair(old,now,packet(news,false,[],[],dark),"unchanged hidden remembered building")
 check(now.scanned==before and now.last_seen.has(building_id),"no-gone scan or remembered retention")
 var light=dark.duplicate();light.set_pixel(int(home[3]),int(home[4]),Color.WHITE)
 receive_pair(old,now,packet(news,false,[],[],light),"explored tile reveals remembered building is absent")
 check(not now.last_seen.has(building_id) and now.scanned==before,"no-gone fog cleanup")
 # Current row visibility and ownership changes, without disappeared IDs.
 receive_pair(old,now,packet(news,false,[home,crew],[],dark),"same-tick actual absent IDs reappear")
 old.selected=[worker_id];now.selected=[worker_id]
 var removed=now.vis.removed.size()
 receive_pair(old,now,packet(news,false,[crew],[float(worker_id)],dark),"removed ID also in changed rows")
 check(now.selected.is_empty() and now.vis.removed.slice(removed)==[worker_id],"single removal clears selection and rig once")
 receive_pair(old,now,packet(news,false,[],[worker_id],dark),"already absent worker")
 check(now.scanned==before and now.vis.removed.size()==removed+1,"stale single removal does no work")
 receive_pair(old,now,packet(news,false,[crew],[],dark),"worker returns")
 var changed=home.duplicate(true);changed[2]=0
 receive_pair(old,now,packet(news,false,[changed],[],dark),"generic building ownership display change")
 check(now.units[building_id][2]==0,"owner row not updated")
 # God presentation entry/exit still restores only actual prior memory.
 receive_pair(old,now,packet(news,false,[home],[],dark),"restore visible opponent owner")
 receive_pair(old,now,packet(news,false,[],[building_id],dark),"remember building before God")
 check(now.scanned==before and now.last_seen.has(building_id),"single building removal preserves memory without a scan")
 var p=packet(news,false,[],[],light);p.god=true
 receive_pair(old,now,p,"God presentation entry")
 check(not now.last_seen.has(building_id) and now.scouted_buildings.has(building_id),"God entry must retain old scout memory separately")
 p=packet(news,false,[],[],dark);p.god=false
 receive_pair(old,now,p,"God presentation exit without gone")
 check(now.last_seen.has(building_id) and now.scouted_buildings.is_empty(),"God exit failed to restore only prior remembered building")
 # An opponent first seen in God view must leave no memory on exit.
 receive_pair(old,now,packet(news,false,[],[],light),"clear previously scouted building")
 p=packet(news,false,[home],[],light);p.god=true
 receive_pair(old,now,p,"building revealed only in God view")
 p=packet(news,false,[],[building_id],dark);p.god=false
 receive_pair(old,now,p,"single disappearance on God exit")
 check(now.scanned==before and not now.last_seen.has(building_id),"God-only sighting must not leak through fog")
 # Full replay correction discards only unstable rows and restores resource.
 var node=int(info.nodes[0][0]);old.forget_resource(node);now.forget_resource(node)
 var stable=worker_id
 old.selected=[worker_id,building_id];now.selected=[worker_id,building_id]
 old.groups={1:[worker_id,building_id]};now.groups={1:[worker_id,building_id]}
 p=packet(news,true,news.units.filter(func(u):return int(u[0])<=stable),[],dark)
 p.correction={"stable":stable,"restored":[node]}
 receive_pair(old,now,p,"actual replay correction full replacement")
 check(now.nodes.has(node) and now.units.keys().all(func(id):return int(id)<=stable),"replay stable ID/resource")
 # Defensive incremental no-gone correction, though bridge corrections
 # normally force full, still shares same parity after pruning.
 p=packet(news,false,[],[],dark);p.correction={"stable":stable,"restored":[]}
 receive_pair(old,now,p,"no-gone replay after stable prune")
 # Share a new row across ticks, then rewind through it. A retained
 # presentation must never lose a row when the live snapshot is pruned.
 var extra=crew.duplicate(true);extra[0]=stable+1
 receive_pair(old,now,packet(news,false,[extra],[]),"post-replay append")
 var retained=now.units
 p=packet(news,false,[],[]);p.tick+=1
 receive_pair(old,now,p,"post-replay empty delta")
 check(is_same(retained,now.units),"share the post-replay table")
 p.correction={"stable":stable,"restored":[]}
 receive_pair(old,now,p,"prune shared rows on rewind")
 check(retained.has(stable+1) and not now.units.has(stable+1),"preserve pre-rewind rows")
 p=packet(news,true,[],[]);p.erase("full")
 receive_pair(old,now,p,"legacy empty full clears the table")
 check(now.units.is_empty(),"missing full flag must never imply incremental")
 old.dispose();now.dispose()


# Independent original ordered viewport predicate, using the accepted rows
# and known-rig dictionary from the actual native receive fixture.
func viewport_ids(g):
 return g.units_in_view.map(func(row):return int(row[0]))
func viewport_check(g,why):
 var expected=[];var removed=[];var known=g.vis.objs.duplicate()
 var wide:float=(g.size.x*.5+170*g.zoom)/(20.*g.zoom)
 var tall:float=(g.size.y*.5+170*g.zoom)/(10.*g.zoom)
 var across:float=g.focus.x-g.focus.y
 var down:float=g.focus.x+g.focus.y
 for id in g.units:
  var u=g.units[id]
  var x:float=u[3]
  var y:float=u[4]
  var vertical=x+y-down
  var in_height=absf(vertical)<=tall or (vertical>tall and vertical<=tall+5. and u[1] in ViewportVisuals.FIXED_WINGS and not u[13])
  if not in_height and vertical>tall and vertical<=tall+20. and ViewportVisuals.Arrivals.active(u):in_height=true
  if absf(x-y-across)<=wide and in_height:expected.append(u)
  elif known.has(id):removed.append(id);known.erase(id)
 var before=g.vis.removed.size()
 g.update_units_in_view()
 check(not g.view_dirty and is_same(g.steps,g.units_in_view),why+" dirty cadence and step-array identity")
 check(g.units_in_view==expected,why+" ordered visible rows")
 if g.units_in_view.size()==expected.size():
  for i in expected.size():check(is_same(g.units_in_view[i],expected[i]) and is_same(g.units_in_view[i],g.units[int(expected[i][0])]),why+" current row identity")
 check(g.vis.removed.slice(before)==removed and g.vis.objs.keys()==known.keys(),why+" original ordered rig removals")
 for u in g.units_in_view:g.vis.objs[int(u[0])]=true

func viewport_receive(g,p,why):
 g.receive(p.duplicate(true))
 check(g.view_dirty,why+" accepted dirty flag")
 viewport_check(g,why)

func viewport_behavior(info,news,deltas):
 var view=info.duplicate(true);view.watch=false
 var g=setup(view,news,false)
 g.steps=g.units_in_view
 # Real resource IDs are distinct from the accepted active rows.
 for node in info.nodes.slice(0,12):g.vis.objs[int(node[0])]=true
 viewport_check(g,"actual large opening")
 check(g.viewport_index.valid,"large sparse viewport seeded")
 for p in deltas:viewport_receive(g,p,"actual incremental viewport")
 viewport_receive(g,packet(news,true,news.units,[]),"full opening viewport reset")
 var anchor=g.units_in_view[0]
 var visible=g.id_set(viewport_ids(g))
 var off=null
 for id in g.units:
  if not visible.has(id) and g.units[id][1]=="worker":
   off=g.units[id];break
 check(off!=null,"actual offscreen worker")
 if off==null:g.dispose();return
 var id=int(off[0]);var stable=0
 for key in g.units:stable=maxi(stable,int(key))
 var entering=off.duplicate(true);entering[3]=anchor[3];entering[4]=anchor[4]
 viewport_receive(g,packet(news,false,[entering],[]),"existing row enters in original order")
 check(g.viewport_index.blocked and not g.viewport_index.valid,"entry churn latches off")
 viewport_receive(g,packet(news,false,[off],[]),"existing row exits with ordered removal")
 check(g.viewport_index.blocked and not g.viewport_index.valid,"nonempty repeated churn stays blocked")
 g.units=g.units.duplicate()
 viewport_receive(g,packet(news,false,[],[]),"empty mismatched source remains blocked")
 check(g.viewport_index.blocked,"mismatched source cannot reopen")
 viewport_receive(g,packet(news,false,[],[]),"accepted empty same-source resets")
 check(not g.viewport_index.blocked and g.viewport_index.valid,"safe empty reseeds")
 # An unchanged offscreen active rig must be removed by the full path.
 g.vis.objs[id]=true
 viewport_receive(g,packet(news,false,[],[]),"unexpected unchanged offscreen rig")
 check(g.viewport_index.blocked and not g.vis.objs.has(id),"offscreen guard removes and blocks")
 viewport_receive(g,packet(news,true,g.units.values(),[]),"explicit full reset")
 check(not g.viewport_index.blocked and g.viewport_index.valid,"full reset safely reseeds")
 var appended=entering.duplicate(true);appended[0]=stable+1
 viewport_receive(g,packet(news,false,[appended],[]),"new visible row append")
 check(int(g.units_in_view.back()[0])==int(appended[0]),"new visible ID stays last in merge order")
 var owner=appended.duplicate(true);owner[2]=(int(owner[2])+1)%int(info.players.size())
 for field in [17,18,19,24,30]:owner[field]=[]
 viewport_receive(g,packet(news,false,[owner],[]),"ownership change keeps current visible pointer")
 var first=owner.duplicate(true);first[10]=float(first[10])+.01
 var second=first.duplicate(true);second[10]=float(second[10])+.02
 g.receive(packet(news,false,[first],[]));g.receive(packet(news,false,[second],[]))
 check(not g.viewport_index.valid,"coalesced accepted packets fall back")
 viewport_check(g,"coalesced viewport full scan")
 g.selected=[int(anchor[0]),int(appended[0])];g.groups={1:g.selected.duplicate()}
 var replay=packet(news,true,g.units.values().filter(func(u):return int(u[0])<=stable),[])
 replay.correction={"stable":stable,"restored":[]}
 viewport_receive(g,replay,"stable replay viewport")
 check(not g.viewport_index.blocked and not g.units.has(int(appended[0])) and not g.selected.has(int(appended[0])),"replay resets and discards unstable row")
 g.focus+=Vector2(12.,-8.);g.size=Vector2(1600,900);g.view_dirty=true
 viewport_check(g,"changed viewport geometry full scan")
 g.dispose()
 print("Pass: actual ordered native viewport index, same-source latch, removal, append, ownership, coalesced and replay geometry")

func percentiles(sorted):
 var n=sorted.size()
 return [(sorted[(n-1)/2]+sorted[n/2])*.5,sorted[ceili(.95*n)-1]]

func empty_deltas(f):
 var packets=[]
 for p in f.deltas:
  if p.full or p.units or p.gone:break
  packets.append(p)
 check(packets.size()>=3,"real consecutive empty deltas")
 if packets.is_empty():return
 var games=[setup(f.init,f.news,false,true),setup(f.init,f.news,false)]
 var rows=[[],[]];var total=[[],[]]
 var copies=[0,0]
 for r in 28:
  for k in ([0,1] if r%2==0 else [1,0]):
   var g=games[k]
   g.prepare_repeat(f.init,f.news)
   var batch=packets.duplicate(true)
   for p in batch:preload("res://intake.gd").prepare(p)
   copies[k]=0
   var elapsed=0
   for p in batch:
    var prior=g.units
    var start=Time.get_ticks_usec()
    g.receive(p)
    elapsed+=Time.get_ticks_usec()-start
    if not is_same(prior,g.units):copies[k]+=prior.size()
   if r>=4:
    rows[k].append(g.laps["  rows"][0])
    total[k].append(elapsed)
  same(games[0],games[1],"empty prepared packet batch")
  check(copies==[packets.size()*f.news.units.size(),0],"empty packet table copies")
 for k in 2:
  rows[k].sort();total[k].sort()
  games[k].dispose()
 print(JSON.stringify({"case":"empty delta batch","map":f.init.n,"seats":f.init.players.size(),
  "packets":packets.size(),"entriesCopied":copies,
  "oldRowsUsecP50P95":percentiles(rows[0]),"newRowsUsecP50P95":percentiles(rows[1]),
  "oldReceiveUsecP50P95":percentiles(total[0]),"newReceiveUsecP50P95":percentiles(total[1])}))

func benchmark(fixture,single=false):
 var info=fixture.init;var news=fixture.news;var deltas=fixture.deltas
 check(deltas.size()==8 and deltas.all(func(p):return not p.full and p.gone.is_empty()),"actual no-gone delta series")
 if single:
  # The peaceful bridge trace has no disappearances. Stage one distinct
  # worker leaving sight per packet on a copy of the captured rows.
  deltas=deltas.duplicate(true)
  var workers=news.units.filter(func(u):return u[1]=="worker")
  for i in deltas.size():
   var id=int(workers[i][0])
   deltas[i].units=deltas[i].units.filter(func(u):return int(u[0])!=id)
   deltas[i].gone=[float(id)]
 var old=setup(info,news,true);var now=setup(info,news,false)
 var reps=18 if info.n>200 else 30
 var total=[[],[]];var intel=[[],[]];var ratios=[]
 var scan_count=[0,0]
 for r in range(4+reps):
  var times=[0.,0.]
  for kind in ([0,1] if r%2==0 else [1,0]):
   var game=old if kind==0 else now
   game.prepare_repeat(info,news)
   var copies=deltas.map(func(p):return p.duplicate(true))
   var start=Time.get_ticks_usec()
   for p in copies:game.receive(p)
   var elapsed=Time.get_ticks_usec()-start
   if r>=4:
    total[kind].append(elapsed);intel[kind].append(game.laps["  intel"][0])
    times[kind]=float(elapsed)
    scan_count[kind]=game.scanned
   check(game.intel_calls==deltas.size(),"actual receive stage count")
  same(old,now,"actual delta series final")
  if r>=4:ratios.append(times[1]/maxf(times[0],1.))
 for k in 2:total[k].sort();intel[k].sort()
 ratios.sort()
 # Later packets may also append rows. Count the exact prior IDs.
 var known={}
 for u in news.units:known[int(u[0])]=true
 var expected_scan=0
 for p in deltas:
  expected_scan+=known.size()
  for u in p.units:known[int(u[0])]=true
  for id in p.gone:known.erase(int(id))
 check(scan_count[0]==expected_scan and scan_count[1]==0,"actual previous-row scan count")
 if single:
  print(JSON.stringify({
   "case":"staged single removal per packet","map":info.n,"seats":info.players.size(),
   "packets":deltas.size(),"priorRowsScanned":scan_count,
   "oldIntelUsecP50P95":percentiles(intel[0]),"newIntelUsecP50P95":percentiles(intel[1]),
   "oldReceiveUsecP50P95":percentiles(total[0]),"newReceiveUsecP50P95":percentiles(total[1])
  }))
  old.dispose();now.dispose()
  return
 print(JSON.stringify({"map":info.n,"seats":info.players.size(),"workers":news.units.filter(func(u):return u[1]=="worker").size(),"rows":news.units.size(),"changedRows":deltas.map(func(p):return p.units.size()),"packets":deltas.size(),"oldScanned":scan_count[0],"newScanned":scan_count[1],"oldIntelMedianUsec":intel[0][reps/2],"newIntelMedianUsec":intel[1][reps/2],"oldFullReceiveMedianUsec":total[0][reps/2],"newFullReceiveMedianUsec":total[1][reps/2],"pairedReceiveRatio":ratios[reps/2]}))
 old.dispose();now.dispose()
 behavior(info,news)
 if info.n>200:viewport_behavior(info,news,deltas)

func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for size in ["small","medium","colossal"]:
  if size=="medium" and not FileAccess.file_exists(dir.path_join("medium.json")):continue
  var fixture=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(size+".json")))
  empty_deltas(fixture)
  await process_frame
  selection_behavior(fixture)
  await process_frame
  if size!="medium":benchmark(fixture)
  await process_frame
  benchmark(fixture,true)
  await process_frame
 if failures:quit(1)
 else:
  print("Pass: actual no-gone delta native receive, staged single removals and full/gone/fog/ownership/God/replay ordered presentation parity")
  quit()
