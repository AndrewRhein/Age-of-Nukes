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

func former_title(deck):
 var counts={}
 for u in deck.group:counts[u[1]]=int(counts.get(u[1],0))+1
 var title=deck.name_for(deck.group[0][1]) if counts.size()==1 else "Task force"
 if deck.squad_totals:title=deck.squad_title(deck.group[0][1]) if deck.squad_totals.size()==deck.group.size() and counts.size()==1 else "Task force"
 if deck.producers:title="Production sites"
 return title

func compare_selection(prior,deck,name):
 prior.selection_rows()
 deck.selection_rows()
 same_rows(prior.group,deck.group,name+" group")
 same_rows(prior.producers,deck.producers,name+" producers")
 check(is_same(prior.unit,deck.unit) and prior.shape==deck.shape and prior.squad_totals==deck.squad_totals,name+" selection")
 if deck.group.size()>1:check(former_title(prior)==deck.formation_title(),name+" title")

func compare(prior,deck,name):
 compare_selection(prior,deck,name)
 for mode in MODES:
  same_rows(prior.production_sites(mode),deck.production_sites(mode),name+" "+mode)

# Original overview list preparation, excluding the draw calls.
func former_list(deck):
 var production=deck.production
 var held=production.filter(func(u):return u[18][0][1]<=0)
 var list=held+production.filter(func(u):return u[18][0][1]>0)+deck.construction if held else production+deck.construction
 list+=deck.installations
 return list

# Measure both original header passes and card preparation together.
func former_panel(deck):
 var total=deck.construction.size()+deck.installations.size()
 for u in deck.production:total+=u[18].size()
 var waiting=0
 for u in deck.production:
  if u[18][0][1]<=0:waiting+=1
 return [Vector2i(total,waiting),former_list(deck)]

func current_panel(deck):
 var counts=deck.production_counts()
 return [counts,deck.production_cards(12,counts.y)]

func preview(deck):
 for n in [0,8,100,500,2000]:
  for period in [0,5,-1]:
   deck.production=[]
   for i in n:
    var u=[]
    u.resize(37)
    u[0]=i+1
    u[18]=[["worker",i%period if period>0 else 0 if period<0 and i==n-1 else 10]]
    if i%3==0:u[18].append(["worker",0])
    deck.production.append(u)
   deck.construction=[["site"]]
   deck.installations=[deck.production[0]] if n else []
   var expected=former_panel(deck)
   var counts=deck.production_counts()
   check(counts==expected[0],"total orders and blocked sites")
   for limit in [0,1,6,12,n+2]:
    same_rows(expected[1].slice(0,limit),deck.production_cards(limit,counts.y),"preview")
   measure("header and preview %d period %d"%[n,period],former_panel.bind(deck),current_panel.bind(deck))

# Mutate existing queue heads between consecutive draws, with no deck
# refresh. Compare the actual header, card order, buttons and tooltips.
func queue_draws(g,prior,current):
 var site=g.units.values().filter(func(u):return g.own(u) and u[1]=="hq").front()
 var rows=[]
 for i in 40:
  var u=site.duplicate(true)
  u[0]=100000+i
  u[18]=[["worker",10,i,20],["worker",0,i+40,20]]
  rows.append(u)
 for deck in [prior,current]:
  deck.production=rows
  deck.construction=[]
  deck.installations=[]
 for width in [1024,1366,1920]:
  g.size=Vector2(width,768)
  for blocked in [0,1,40,3,0]:
   for i in rows.size():rows[i][18][0][1]=0 if i>=rows.size()-blocked else 10
   var captures=[]
   for deck in [prior,current]:
    g.deck=deck
    captures.append(g.record_panel())
   check(captures[0]==captures[1],"live production draw at %d, %d blocked"%[width,blocked])

# Record the actual panel twice with the same textures, presentation
# settings and rows, including a page beyond the first set of portraits.
func panel_parity(f):
 var g=Snapshot.ChartTest.NativePanel.new()
 root.add_child(g)
 g.setup_fixture(f.init,f.news,true)
 g.mouse=Vector2(-100,-100)
 var current=g.deck
 var prior=original.new(g)
 # Each deck generates fresh background texture IDs at construction.
 # Share those two handles so the recorder compares identical inputs.
 prior.paper=current.paper
 prior.plate=current.plate
 prior.mode=current.mode
 for deck in [prior,current]:
  g.deck=deck
  deck.update_data()
 var ids=g.units.keys().filter(func(id):return g.own(g.units[id]) and g.units[id][1]=="worker")
 var reversed=ids.duplicate()
 reversed.reverse()
 for selection in [ids,ids,reversed,ids.slice(0,2),ids.slice(0,1),[]]:
  g.selected=selection.duplicate()
  var captures=[]
  for deck in [prior,current]:
   g.deck=deck
   deck.roster_page=1
   captures.append(g.record_panel())
  check(captures[0]==captures[1] and g.selected==selection,"ordered native draw, labels, buttons and page")
 queue_draws(g,prior,current)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.queue_free()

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
  if name=="colossal":panel_parity(f)
  g.setup_fixture(f.init,f.news)
  g.refresh_deck_data()
  var prior=original.new(g)
  check(g.hud_owned_index.valid==(name=="colossal"),name+" opening index")
  var own_ids=g.units.keys().filter(func(id):return g.own(g.units[id]) and g.units[id][1]=="worker")
  var reversed=own_ids.duplicate()
  reversed.reverse()
  for ids in [[],[99999999],g.units.keys(),reversed,own_ids]:
   g.selected=ids
   compare_selection(prior,g.deck,name)
  compare(prior,g.deck,name)
  measure(name+" selection "+str(own_ids.size()),prior.selection_rows,g.deck.selection_rows)
  if own_ids.size()>1:measure(name+" title",former_title.bind(prior),g.deck.formation_title)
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
