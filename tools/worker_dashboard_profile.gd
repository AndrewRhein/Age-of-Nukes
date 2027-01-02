extends SceneTree
# Run tools/minimap_resource_fixture.mjs with AON_QA_HUD_SUMMARY,
# AON_QA_DELTA_FIXTURE and AON_QA_SCORE_PRIVACY set to 1.
# AON_MINIMAP_FIXTURE_DIR points at that output. AON_BOARD_BASELINE points
# to worker_board.gd from f643b27fd5ef1f1ea4a23b1847101f5a030e6d14.
# Optional AON_FREIGHT_BOARD_BASELINE points at freight_board.gd from
# the same commit to include paired Ctrl+T measurements.
const Freight=preload("res://freight_board.gd")
const FREIGHT_HASH="7897bb677be568f2d14f18fdfe0c94bd23d1346e39f5329cd0f7a229cf709098"
var prior_freight=GDScript.new()
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
const Board=preload("res://worker_board.gd")
const BASE_HASH="bc5c6c8392a3242ed514fb906ead87b6fc8f25ea18b9cc7aaaddf0e241b35fd3"
var prior=GDScript.new()
var failures=0

func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)

func compare(g,why):
 var groups=prior.collect(g.units,0)
 var displayed=g.desk.current_workers()
 for i in Board.ALL+1:
  var rows=Board.matching(g.units,0,i,g.desk.dashboard_owned_rows())
  for actual in [displayed[i],rows]:
   check(actual.size()==groups[i].size(),why+" count "+str(i))
   for j in mini(actual.size(),groups[i].size()):
    check(is_same(actual[j],groups[i][j]),why+" live row and order "+str(i))

func stats(samples):
 samples.sort()
 return [samples[23],samples[45]]

func measure(g,name,before:Callable,after:Callable):
 var samples=[[],[]]
 var calls=[before,after]
 for i in 56:
  for side in [i%2,1-i%2]:
   var start=Time.get_ticks_usec()
   var result=calls[side].call()
   var elapsed=Time.get_ticks_usec()-start
   if i>=8:samples[side].append(elapsed)
 print(name," indexed ",g.hud_owned_index.valid," usec p50/p95 ",stats(samples[0])," -> ",stats(samples[1]))

func original_route(g,key):
 for route in prior_freight.collect(g.units,0).routes:
  if route.key==key:return route.units
 return []

func freight(g,name):
 # The original civilian packets have no fleet. Measure that scan first,
 # then stage mixed truck/vessel reports without touching the bridge.
 measure(g,name+" no fleet",func():return prior_freight.collect(g.units,0),
  func():return Freight.collect(g.units,0,g.desk.dashboard_owned_rows()))
 g.units=g.units.duplicate(true)
 var i=0
 for u in g.units.values():
  if u[1]!="worker":continue
  var route=i%17
  u[1]="trade" if route<12 else "cargo"
  u[15]="trade"
  u[31]="Route blocked" if i%5==0 else ""
  u[34]={"home":100010+route,"partner":{"id":100110+route,"i":1},"phase":["home","out","back","recall"][i%4],"load":23 if i%4==2 else 0}
  i+=1
 g.hud_owned_index.invalidate()
 g.hud_owned_index.seed(g.units,0,g.units.values().filter(func(u):return u[2]==0))
 var expected=prior_freight.collect(g.units,0)
 check(expected==g.desk.current_freight(),name+" routes, loads and phases")
 for route in expected.routes:
  var rows=Freight.matching(g.units,0,route.key,g.desk.dashboard_owned_rows())
  check(rows.size()==route.units.size(),name+" freight count")
  for j in mini(rows.size(),route.units.size()):
   check(is_same(rows[j],route.units[j]),name+" freight identity and order")
  check(Freight.matching(g.units,0,route.key,g.desk.dashboard_owned_rows(),true)==[route.units[0]],name+" home")
 check(not expected.routes.is_empty(),name+" staged fleet")
 if expected.routes.is_empty():return
 var key=expected.routes.back().key
 measure(g,name+" fleet rebuild",func():return prior_freight.collect(g.units,0),
  func():return Freight.collect(g.units,0,g.desk.dashboard_owned_rows()))
 for first in [false,true]:
  measure(g,name+(" home" if first else " select"),func():return original_route(g,key),
   func():return Freight.matching(g.units,0,key,g.desk.dashboard_owned_rows(),first))

func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_BOARD_BASELINE")
 if FileAccess.get_sha256(path)!=BASE_HASH:
  printerr("Set AON_BOARD_BASELINE to the pinned worker_board.gd")
  quit(1);return
 prior.source_code=FileAccess.get_file_as_string(path)
 if prior.reload()!=OK:quit(1);return
 var freight_path=OS.get_environment("AON_FREIGHT_BOARD_BASELINE")
 if freight_path:
  if FileAccess.get_sha256(freight_path)!=FREIGHT_HASH:
   printerr("Set AON_FREIGHT_BOARD_BASELINE to the pinned freight_board.gd")
   quit(1);return
  prior_freight.source_code=FileAccess.get_file_as_string(freight_path)
  if prior_freight.reload()!=OK:quit(1);return
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for name in ["small","medium","score-privacy","colossal","dense"]:
  var file="colossal" if name=="dense" else name
  var f=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(file+".json")))
  if not f is Dictionary:
   printerr("Missing fixture ",file)
   quit(1);return
  var g=Snapshot.SnapshotGame.new()
  root.add_child(g)
  f.init.watch=false
  if name=="dense":
   # Staged fallback only. Give one seat every row to stress 2,000 workers.
   for row in f.news.units:row[2]=0
  g.setup_fixture(f.init,f.news)
  g.refresh_deck_data()
  check(g.hud_owned_index.valid==(name=="colossal"),name+" opening index")
  compare(g,name)
  measure(g,name+" rebuild",func():return prior.collect(g.units,0),
   func():return Board.collect(g.units,0,g.desk.dashboard_owned_rows()))
  for group in [7,Board.ALL]:
   measure(g,name+" group "+str(group),func():return prior.collect(g.units,0)[group],
    func():return Board.matching(g.units,0,group,g.desk.dashboard_owned_rows()))
  if name!="dense" and name!="score-privacy":
   check(f.deltas.size()==8,name+" actual packets")
   for packet in f.deltas:
    g.receive(packet.duplicate(true))
    compare(g,name+" before refresh")
    g.refresh_deck_data()
    compare(g,name+" after refresh")
  if freight_path:freight(g,name)
  g.dispose()
  await process_frame
 if not failures:print("PASS dashboard exact ordered row parity")
 quit(int(failures>0))
