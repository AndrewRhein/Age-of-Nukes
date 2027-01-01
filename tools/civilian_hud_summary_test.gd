extends SceneTree
# Compare native summary paths with the independent pre-change Deck
# from e23d05b. No drawing, models or simulation changes.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const Intake=preload("res://intake.gd")
const Desk=preload("res://field_desk.gd")
const ARRAYS=["own","staff","troops","idle","stalled","production","construction","installations"]
var prior
var db
var failures=0
class ProbeDesk extends Desk:
 var observed=[]
 func observe_needs(data:Dictionary):
  observed.append(data.duplicate(true))
  super.observe_needs(data)
func check(v,why):
 if not v:
  failures+=1
  printerr("HUD DATA QA: "+why)
  quit(1)
  assert(v,why)
func setup(info,news,local,probe=false):
 var g=Game.new()
 g.session=info.duplicate(true)
 if local:g.session.watch=false
 g.vis={"mapn":int(info.n),"textures":{},"visibility":Image.create_empty(int(info.n),int(info.n),false,Image.FORMAT_L8)}
 g.db=db
 g.units=Intake.new_rows(news.duplicate(true))
 g.page="game"
 g.state=news.duplicate(true)
 g.economy_needs_on=local
 if probe:g.desk=ProbeDesk.new(g)
 return g
func dispose(g):
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:
  if is_instance_valid(node):node.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
func verify_refs(d,g):
 for key in ARRAYS:
  for u in d.get(key):
   check(g.units.has(int(u[0])) and is_same(u,g.units[int(u[0])]),"live row reference "+key)
   check(g.own(u),"only own rows "+key)
 for bucket in d.held:
  for u in bucket:
   check(g.units.has(int(u[0])) and is_same(u,g.units[int(u[0])]),"live held row")
func fingerprint(d,g):
 var out=[]
 for key in ARRAYS:out.append(d.get(key))
 out.append_array([d.totals,d.hauling,d.held,d.marker_center,d.supply_center])
 out.append_array([g.desk.needs.first_seen,g.desk.needs.current,g.desk.needs.badge,g.desk.needs.seat,g.desk.needs.tick])
 if g.desk is ProbeDesk:out.append(g.desk.observed)
 return out
func equal(decks,games,label):
 for j in 2:verify_refs(decks[j],games[j])
 check(fingerprint(decks[0],games[0])==fingerprint(decks[1],games[1]),label+" exact ordered summaries, callback and current observer state")
 for d in decks:check(d.marker_center==null,label+" direct marker invalidation")
func rebuild(decks,games,label):
 for path in ["direct","snapshot","indexed"]:
  for j in 2:
   var d=decks[j]
   d.marker_center=Vector2(2,3)
   d.supply_center=Vector2(4,5)
   if path=="direct":d.update_data()
   elif path=="snapshot":d.update_snapshot_data()
   else:d.update_snapshot_data(games[j].units.values().filter(games[j].own))
   check(d.supply_center==Vector2(4,5),label+" supply layer has its own revision")
  equal(decks,games,label+" "+path)
func build_pair(info,news,local,probe=false):
 var games=[setup(info,news,local,probe),setup(info,news,local,probe)]
 return [games,[prior.new(games[0]),Deck.new(games[1])]]
func stage(g):
 # Native row presentation fixtures, not changes to any game rule or
 # resource. Actual underlying worker rows and structure schema.
 var base=g.units.values().filter(func(u):return g.own(u) and u[1]=="hq")[0]
 var variants=[
  ["townCenter",{"district":{"kind":"districtHousing","left":22}}],
  ["townCenter",{"district":{"kind":"districtHousing","left":0}}],
  ["farm",{"annex":{"left":21}}],
  ["lumber",{"annex":{"left":0}}],
  ["mine",{"annex":{"left":13}}],
  ["farm",null],
  ["townCenter",null],
  ["home",{"district":{"left":99},"annex":{"left":99}}]]
 for i in variants.size():
  var u=base.duplicate(true);u[0]=90000000+i;u[1]=variants[i][0]
  u[9]=0;u[18]=[]
  if variants[i][1]==null:u.resize(34)
  else:
   if u.size()<35:u.resize(35)
   u[34]=variants[i][1]
  g.units[int(u[0])]=u
 var crew=g.units.values().filter(func(u):return g.own(u) and u[1]=="worker")
 check(crew.size()>=5,"actual owned workers")
 var jobs=["idle","gather","return","blocked","build"]
 for i in 5:
  var u=crew[i].duplicate(true);u[15]=jobs[i];u[26]=i%3
  u[21]=17.5 if i==2 or i==3 else 0
  u[22]=1
  u[30]=false;u[31]="Route blocked" if i==4 else ""
  if i==0:
   if u.size()<35:u.resize(35)
   u[34]={"district":{"left":99},"annex":{"left":99}}
  g.units[int(u[0])]=u
# Exercise less common states on copies of real bridge rows. Keep the
# owner, order and ID intact while changing jobs and queues in place.
func mixed_jobs(g):
 var jobs=["gather","return","blocked","build","idle","move","blocked","idle"]
 var i=0
 for u in g.units.values():
  if not g.own(u):continue
  if u[1]=="hq":
   u[18]=[["worker",0]]
  if u[1]!="worker":continue
  var k=i%jobs.size()
  u[15]=jobs[k];u[26]=i%3
  u[21]=17.5 if k in [1,2,5] else 0
  u[22]=(i+1)%3
  u[30]=["queued"] if k==4 else []
  u[31]="Waiting for field supplies" if k==6 else "Route blocked" if k==3 else ""
  i+=1

func apply_packet(g,p):
 # Exact receive row semantics for the already parsed real packet; no
 # rendering or new sight decisions in this data-only harness.
 if p.get("full",true):g.units={}
 g.units.merge(Intake.new_rows(p),true)
 for id in p.get("gone",[]):g.units.erase(int(id))
 g.state=p.duplicate(true)
func behavior(fixture):
 var pair=build_pair(fixture.init,fixture.news,true,true)
 var games=pair[0];var decks=pair[1]
 rebuild(decks,games,"actual opening")
 check(games[0].desk.observed.size()>0,"actual needs callback called")
 for p in fixture.deltas:
  for g in games:apply_packet(g,p)
  rebuild(decks,games,"actual coalesced row packet")
 for g in games:
  g.session.civicReview=false
  stage(g)
 rebuild(decks,games,"legacy/site/job civic disabled")
 check(decks[0].installations.map(func(u):return int(u[0])).has(90000000),"live district")
 check(not decks[0].installations.map(func(u):return int(u[0])).has(90000002),"annex disabled")
 for g in games:mixed_jobs(g)
 rebuild(decks,games,"mixed queues, prior cargo, blocked routes and field supplies")
 check(not decks[1].production.is_empty() and decks[1].hauling.max()>0,"queued worker and returning cargo")
 check(decks[1].stalled.all(func(u):return u[31]!="Waiting for field supplies"),"field wait excluded from stalled")
 for g in games:g.session.civicReview=true
 rebuild(decks,games,"active paid site civic enabled")
 var ids=decks[0].installations.map(func(u):return int(u[0]))
 check(ids.has(90000002) and ids.has(90000004) and not ids.has(90000003) and not ids.has(90000005) and not ids.has(90000007),"active annex only and legacy ignored")
 for g in games:
  var u=g.units[90000002].duplicate(true);u[2]=(int(g.session.seat)+1)%g.session.players.size()
  g.units[90000002]=u
 rebuild(decks,games,"same ID changed owner")
 check(not decks[0].installations.map(func(u):return int(u[0])).has(90000002),"owner transition filtered")
 for g in games:
  g.session.seat=(int(g.session.seat)+1)%g.session.players.size()
 rebuild(decks,games,"seat view transition")
 for g in games:
  g.session.seat=0
  apply_packet(g,fixture.news.duplicate(true))
  g.state.correction={"stable":100000000,"restored":[]}
 rebuild(decks,games,"full replay correction")
 for g in games:
  g.economy_needs_on=false
 rebuild(decks,games,"needs collection off")
 var count=games[0].desk.observed.size()
 rebuild(decks,games,"unchanged row snapshot")
 check(games[0].desk.observed.size()==count,"observer disabled exact")
 for g in games:dispose(g)
func stats(a):
 var sorted=a.duplicate();sorted.sort()
 return {"p50":(sorted[(sorted.size()-1)/2]+sorted[sorted.size()/2])*.5,"p95":sorted[ceili(sorted.size()*.95)-1],"max":sorted[-1]}
func profile(fixture,local,indexed=false,mixed=false):
 var pair=build_pair(fixture.init,fixture.news,local)
 var games=pair[0];var decks=pair[1]
 if mixed:
  for g in games:mixed_jobs(g)
 var subsets=[]
 for g in games:subsets.append(g.units.values().filter(g.own) if indexed else null)
 var samples=[[],[]];var ratios=[]
 var reps=8 if int(fixture.init.n)>200 else 24
 var warm=8;var measured=48
 for i in warm+measured:
  var times=[0.,0.]
  for j in ([0,1] if i%2==0 else [1,0]):
   var start=Time.get_ticks_usec()
   for k in reps:decks[j].update_snapshot_data(subsets[j])
   times[j]=float(Time.get_ticks_usec()-start)/reps
   if i>=warm:samples[j].append(times[j])
  equal(decks,games,"timed unchanged snapshot")
  if i>=warm:ratios.append(times[1]/maxf(times[0],.01))
 var own=decks[0].own
 print(JSON.stringify({"map":fixture.init.n,"seats":fixture.init.players.size(),"rows":games[0].units.size(),"owned":own.size(),"indexed":indexed,"mixed":mixed,"needs":local,"warmupPairs":warm,"samplePairs":measured,"callsPerSample":reps,"baselineUsec":stats(samples[0]),"candidateUsec":stats(samples[1]),"pairedRatio":stats(ratios),"orderedParity":true}))
 for g in games:dispose(g)
func _initialize():call_deferred("run")
func run():
 var old_path=OS.get_environment("AON_HUD_BASELINE_COMMAND")
 check(not old_path.is_empty(),"exact unchanged command.gd baseline")
 var old_src=FileAccess.get_file_as_string(old_path)
 check(old_src.sha256_text()=="8b42a4e91a74a9959d5a48a47fbb4a306bc16e3b85b14a2aa5dbbfc53918fe88","expected command.gd from e23d05b")
 prior=GDScript.new();prior.source_code=old_src
 check(prior.reload()==OK,"in-memory exact unchanged native command source loads")
 db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 check(db is Dictionary and db.has("types"),"actual roster DB")
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for name in ["small","medium","colossal"]:
  var f=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(name+".json")))
  check(f is Dictionary and f.deltas.size()==8,"actual fixture/deltas")
  behavior(f)
  profile(f,false);profile(f,true)
  if name=="colossal":
   profile(f,false,true);profile(f,true,true)
   profile(f,true,false,true);profile(f,true,true,true)
  await process_frame
 if failures:quit(1)
 else:
  print("PASS exact native civilian HUD summary candidate and unchanged baseline, ordered callbacks and data")
  quit()
