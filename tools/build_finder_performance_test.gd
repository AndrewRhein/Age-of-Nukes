extends "res://tools/build_finder_test.gd"
# Real native finder over a bounded large visible-row fixture. Time the
# complete results method, not a stand-in lookup or rendered FPS.
# Oracle preserves the exact prior catalogue order, row dictionaries,
# national metadata, search semantics, cost and blocked reasons.
func reference_matches(g):
 if not g.desk.finder_available():return []
 g.deck.layout()
 var rebuild=not g.units.values().any(func(u):return g.own(u) and u[7]>0 and u[1]=="hq")
 var terms=g.desk.finder_entry.text.to_lower().strip_edges().split(" ",false)
 var result=[]
 for i in 4:
  if g.desk.finder_category>=0 and g.desk.finder_category!=i:continue
  for k in g.deck.construction_slots(i,rebuild):
   if not g.deck.offered(k):continue
   var d=g.db.types[k];var title=g.deck.name_for(k)
   var words=(title+" "+str(d.name)+" "+k+" "+g.deck.CATEGORIES[i]+" "+g.desk.FINDER_ALIASES.get(k,"")).to_lower()
   if k=="road" and g.has_method("unified_roads") and g.unified_roads():words+=" bridge crossing water"
   if not Array(terms).all(func(term):return term in words):continue
   var price=[];var prices=g.deck.prices(d)
   for r in prices.size():
    if prices[r]:price.append("%d %s"%[prices[r],g.db.res[r]])
   result.append({"kind":k,"name":title,"category":g.desk.FINDER_CATEGORIES[i+1],"reason":g.deck.blocked(k),"price":", ".join(price) if price else "Free"})
 return result

func measure(g,label):
 check(g.desk.finder_matches()==reference_matches(g),"Exact baseline catalogue differs: "+label)
 var baseline=[]
 var revised=[]
 var ratios=[]
 var proof=[0,0]
 # Alternate order to reduce host contention and warm-cache bias.
 for sample in range(7):
  var pair=[0.,0.]
  for i in ([0,1] if sample%2==0 else [1,0]):
   var start=Time.get_ticks_usec()
   for _frame in range(100):
    proof[i]+=(reference_matches(g) if i==0 else g.desk.finder_matches()).size()
   pair[i]=(Time.get_ticks_usec()-start)/1000.
  baseline.append(pair[0]);revised.append(pair[1]);ratios.append(pair[1]/maxf(.001,pair[0]))
 baseline.sort();revised.sort();ratios.sort()
 check(proof[0]==proof[1],"Timed legacy/revised result counts differ")
 print("FINDER_PAIRED_MEDIAN_MS ",label," 100 calls: ",baseline[3]," -> ",revised[3]," paired ratio=",ratios[3]," checksum=",proof)

func run():
 var g=Game.new();root.add_child(g)
 for c in [g.world,g.camera,g.chart,g.dash,g.hud,g.lens,g.ui]:g.add_child(c)
 if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
 g.vis=Art.new()
 g.page="game";g.size=Vector2(1280,720);g.sound=false
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.state={"win":-1,"dead":false,"tick":30,"era":2,"stock":[10000,10000,10000,10000,10000],"locks":{},"tech":{},"used":500,"cap":1000,"pending":0}
 var players=[]
 for seat in 12:players.append({"civ":seat%g.db.nations.size(),"name":"Commander "+str(seat)})
 g.session={"seat":0,"players":players,"online":true,"watch":false}
 g.deck=preload("res://command.gd").new(g);g.deck.layout()
 g.units[2]=row(2,"worker",0);g.selected=[2]
 # A capital late in the snapshot is a worst case for the scanning path.
 for id in range(3,3002):g.units[id]=row(id,"worker",id%12)
 g.units[3002]=row(3002,"hq",0)
 check(g.desk.open_finder(),"Finder didn't open in live local fixture")
 g.desk.finder_category=0;set_query(g,"mining camp")
 check(kinds(g)==["mine"],"Filtered economy catalogue changed")
 measure(g,"economy-filtered-owned-capital-late")
 g.desk.finder_category=-1;set_query(g,"")
 check(not kinds(g).has("hq") and kinds(g).has("mine"),"All categories offered duplicate HQ")
 measure(g,"all-owned-capital-late")
 g.units.erase(3002)
 check(kinds(g).has("hq"),"Removed capital didn't immediately reappear")
 measure(g,"all-no-capital")
 g.units[3002]=row(3002,"hq",1)
 check(kinds(g).has("hq"),"Foreign capital suppressed own rebuild")
 g.units[3002]=row(3002,"hq",0,0)
 check(kinds(g).has("hq"),"Dead capital suppressed own rebuild")
 g.units[3002]=row(3002,"hq",0)
 check(not kinds(g).has("hq"),"Restored owned capital didn't suppress rebuild")
 for cat in [-2,-1,0,1,2,3]:
  g.desk.finder_category=cat
  for query in ["","housing","MINING   camp","HQ","not-found","road crossing"]:
   set_query(g,query)
   check(g.desk.finder_matches()==reference_matches(g),"Exact row order/fields differ for "+str([cat,query]))
 g.desk.finder_category=0;set_query(g,"mining camp")
 g.state.locks.mine="Needs a prerequisite"
 check(g.desk.finder_matches()[0].reason=="Needs a prerequisite","Stale dynamic lock")
 g.state.locks.clear();g.state.stock=[0,0,0,0,0]
 check(g.desk.finder_matches()[0].reason.begins_with("Need "),"Stale price state")
 g.units[2][7]=0
 check(g.desk.finder_matches().is_empty(),"Stale worker accepted")
 g.desk.close_finder_input();g.queue_free();await process_frame
 if not failures:print("Pass: 3,001 visible rows, actual native finder, fresh HQ/seat/death/price/lock and search")
 quit(int(failures>0))
