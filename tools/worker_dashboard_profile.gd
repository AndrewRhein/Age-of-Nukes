extends SceneTree
# Run tools/minimap_resource_fixture.mjs with AON_QA_HUD_SUMMARY,
# AON_QA_DELTA_FIXTURE and AON_QA_SCORE_PRIVACY set to 1.
# AON_MINIMAP_FIXTURE_DIR points at that output. AON_BOARD_BASELINE points
# to worker_board.gd from f643b27fd5ef1f1ea4a23b1847101f5a030e6d14.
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
  var rows=Board.matching(g.units,0,i,g.desk.worker_subset())
  for actual in [displayed[i],rows]:
   check(actual.size()==groups[i].size(),why+" count "+str(i))
   for j in mini(actual.size(),groups[i].size()):
    check(is_same(actual[j],groups[i][j]),why+" live row and order "+str(i))

func stats(samples):
 samples.sort()
 return [samples[23],samples[45]]

func measure(g,name,group):
 var samples=[[],[]]
 for i in 56:
  for side in [i%2,1-i%2]:
   var start=Time.get_ticks_usec()
   var result
   if side==0:
    result=prior.collect(g.units,0)
    if group>=0:result=result[group]
   elif group<0:result=Board.collect(g.units,0,g.desk.worker_subset())
   else:result=Board.matching(g.units,0,group,g.desk.worker_subset())
   var elapsed=Time.get_ticks_usec()-start
   if i>=8:samples[side].append(elapsed)
 print(name," ",("rebuild" if group<0 else "group "+str(group))," indexed ",g.hud_owned_index.valid," usec p50/p95 ",stats(samples[0])," -> ",stats(samples[1]))

func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_BOARD_BASELINE")
 if FileAccess.get_sha256(path)!=BASE_HASH:
  printerr("Set AON_BOARD_BASELINE to the pinned worker_board.gd")
  quit(1);return
 prior.source_code=FileAccess.get_file_as_string(path)
 if prior.reload()!=OK:quit(1);return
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
  for group in [-1,7,Board.ALL]:measure(g,name,group)
  if name!="dense" and name!="score-privacy":
   check(f.deltas.size()==8,name+" actual packets")
   for packet in f.deltas:
    g.receive(packet.duplicate(true))
    compare(g,name+" before refresh")
    g.refresh_deck_data()
    compare(g,name+" after refresh")
  g.dispose()
  await process_frame
 if not failures:print("PASS workforce dashboard exact ordered row parity")
 quit(int(failures>0))
