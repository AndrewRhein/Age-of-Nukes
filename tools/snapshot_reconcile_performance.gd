extends SceneTree
# Actual main receive path on real local bridge delta packets. The only
# paired variable is whether the original missing-unit scan is forced.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const ChartTest=preload("res://tools/unchanged_chart_test.gd")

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
 func update_intel(fresh,light,ending_god=false,scan_missing=true):
  intel_calls+=1
  if scan_all or scan_missing:scanned+=units.size()
  super.update_intel(fresh,light,ending_god,scan_all or scan_missing)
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

var failures=0
func check(v,why):
 if not v:failures+=1;printerr("SNAPSHOT QA: "+why)

func same(a,b,why):
 check(a.result()==b.result(),why+" exact ordered presentation state")

func receive_pair(a,b,p,why):
 a.receive(p.duplicate(true));b.receive(p.duplicate(true))
 same(a,b,why)

func setup(info,news,old):
 var game=SnapshotGame.new();game.scan_all=old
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

func behavior(info,news):
 # Inspect the same presentation data with a selected seat, rather than
 # omniscient Watch, to test actual remembered-building and fog handling.
 var view=info.duplicate(true);view.watch=false
 var old=setup(view,news,true);var now=setup(view,news,false)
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
 check(now.scanned>scan_before,"nonempty gone packets retain previous-row order and scan")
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
 var changed=home.duplicate(true);changed[2]=0
 receive_pair(old,now,packet(news,false,[changed],[],dark),"generic building ownership display change")
 check(now.units[building_id][2]==0,"owner row not updated")
 # God presentation entry/exit still restores only actual prior memory.
 receive_pair(old,now,packet(news,false,[home],[],dark),"restore visible opponent owner")
 receive_pair(old,now,packet(news,false,[],[building_id],dark),"remember building before God")
 var p=packet(news,false,[],[],light);p.god=true
 receive_pair(old,now,p,"God presentation entry")
 check(not now.last_seen.has(building_id) and now.scouted_buildings.has(building_id),"God entry must retain old scout memory separately")
 p=packet(news,false,[],[],dark);p.god=false
 receive_pair(old,now,p,"God presentation exit without gone")
 check(now.last_seen.has(building_id) and now.scouted_buildings.is_empty(),"God exit failed to restore only prior remembered building")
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
 old.dispose();now.dispose()

func benchmark(fixture):
 var info=fixture.init;var news=fixture.news;var deltas=fixture.deltas
 check(deltas.size()==8 and deltas.all(func(p):return not p.full and p.gone.is_empty()),"actual no-gone delta series")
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
 # Actual later packets may append freshly created rows even though
 # none disappear. Count exact prior IDs from the captured delta series.
 var known={}
 for u in news.units:known[int(u[0])]=true
 var expected_scan=0
 for p in deltas:
  expected_scan+=known.size()
  for u in p.units:known[int(u[0])]=true
  for id in p.gone:known.erase(int(id))
 check(scan_count[0]==expected_scan and scan_count[1]==0,"actual previous-row scan count")
 print(JSON.stringify({"map":info.n,"seats":info.players.size(),"workers":news.units.filter(func(u):return u[1]=="worker").size(),"rows":news.units.size(),"changedRows":deltas.map(func(p):return p.units.size()),"packets":deltas.size(),"oldScanned":scan_count[0],"newScanned":scan_count[1],"oldIntelMedianUsec":intel[0][reps/2],"newIntelMedianUsec":intel[1][reps/2],"oldFullReceiveMedianUsec":total[0][reps/2],"newFullReceiveMedianUsec":total[1][reps/2],"pairedReceiveRatio":ratios[reps/2]}))
 old.dispose();now.dispose()
 behavior(info,news)

func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for size in ["small","colossal"]:
  var fixture=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(size+".json")))
  benchmark(fixture)
  await process_frame
 if failures:quit(1)
 else:
  print("Pass: actual no-gone delta native receive and full/gone/fog/ownership/God/replay ordered presentation parity")
  quit()
