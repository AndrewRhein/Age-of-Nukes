extends SceneTree
# Generate tools/minimap_resource_fixture.mjs with AON_QA_HUD_SUMMARY,
# AON_QA_DELTA_FIXTURE and AON_QA_SCORE_PRIVACY set to 1. Point
# AON_MINIMAP_FIXTURE_DIR at that folder and AON_PRODUCTION_BASELINE
# at command.gd from 97b930fdb41fe13ed4511faa8ca43dcb493fef2c.
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
const SOURCE_HASH="25ceeab5dba844faac566993e2cdeaf2d8831ea14072c5aeff885cad1227b9c4"
const MODES=["active","waiting","idle"]
var original=GDScript.new()
var failures=0

func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1

func stats(samples):
 samples.sort()
 return [samples[23],samples[45]]

func measure(label,before:Callable,after:Callable):
 var calls=[before,after]
 var samples=[[],[]]
 for i in 56:
  for side in [i%2,1-i%2]:
   var start=Time.get_ticks_usec()
   var result=calls[side].call()
   var duration=Time.get_ticks_usec()-start
   if i>=8:samples[side].append(duration)
 print(label," usec p50/p95 ",stats(samples[0])," -> ",stats(samples[1]))

func same_rows(expected,actual,why):
 check(expected.size()==actual.size(),why+" count")
 for i in mini(expected.size(),actual.size()):
  check(is_same(expected[i],actual[i]),why+" live row and order")

func compare(prior,deck,name):
 for mode in MODES:
  same_rows(prior.production_sites(mode),deck.production_sites(mode),name+" "+mode)

# Original overview list preparation, excluding the draw calls.
func former_list(deck):
 var production=deck.production
 var held=production.filter(func(u):return u[18][0][1]<=0)
 var list=held+production.filter(func(u):return u[18][0][1]>0)+deck.construction if held else production+deck.construction
 list+=deck.installations
 return list

func preview(deck):
 for n in [8,100,500,2000]:
  for period in [0,5]:
   deck.production=[]
   for i in n:
    var u=[]
    u.resize(37)
    u[0]=i+1
    u[18]=[["worker",i%period if period else 10]]
    deck.production.append(u)
   deck.construction=[["site"]]
   deck.installations=[deck.production[0]]
   var expected=former_list(deck)
   for limit in [0,1,6,12,n+2]:
    var result=deck.production_preview(limit)
    check(result.blocked==(ceili(float(n)/period) if period else 0),"waiting count")
    same_rows(expected.slice(0,limit),result.cards,"preview")
   measure("staged queues %d blocked period %d"%[n,period],func():return former_list(deck),func():return deck.production_preview(12))

func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_PRODUCTION_BASELINE")
 if FileAccess.get_sha256(path)!=SOURCE_HASH:
  printerr("AON_PRODUCTION_BASELINE must point at the pinned command.gd")
  quit(1);return
 original.source_code=FileAccess.get_file_as_string(path)
 if original.reload()!=OK:quit(1);return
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
   # Staged fallback with all 2,000 workers on one seat.
   for u in f.news.units:u[2]=0
  g.setup_fixture(f.init,f.news)
  g.refresh_deck_data()
  var prior=original.new(g)
  check(g.hud_owned_index.valid==(name=="colossal"),name+" opening index")
  compare(prior,g.deck,name)
  for mode in MODES:
   measure(name+" "+mode,prior.production_sites.bind(mode),g.deck.production_sites.bind(mode))
  if name=="dense":preview(g.deck)
  elif name!="score-privacy":
   check(f.deltas.size()==8,name+" actual bridge deltas")
   for packet in f.deltas:
    g.receive(packet.duplicate(true))
    compare(prior,g.deck,name+" before summary")
    g.refresh_deck_data()
    compare(prior,g.deck,name+" after summary")
  g.dispose()
  await process_frame
 if not failures:print("PASS production navigation and overview ordered parity")
 quit(int(failures>0))
