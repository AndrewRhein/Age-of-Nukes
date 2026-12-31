extends SceneTree
# Actual native receive and command summary on real local TCP packets.
# The baseline always uses the existing authoritative full summary.
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
const Index=preload("res://hud_owned_rows.gd")
const KEYS=["own","staff","troops","idle","stalled","production","construction","installations"]

class Demo extends Snapshot.SnapshotGame:
 var baseline=false
 var hold_refresh=false
 var used=0
 var fallback=0
 func refresh_deck_data():
  if hold_refresh:return
  if baseline:
   hud_owned_index.invalidate()
   deck.update_data()
   chart_dirty=true
  else:
   if hud_owned_index.valid:used+=1
   else:fallback+=1
   super.refresh_deck_data()
 func reset_pair(news):
  hold_refresh=false
  prepare_repeat(session,news)
  used=0;fallback=0
 func summary():
  var out=[]
  for key in KEYS:out.append(deck.get(key))
  out.append_array([deck.totals,deck.hauling,deck.held,deck.marker_center,deck.supply_center])
  out.append_array([desk.needs.first_seen,desk.needs.current,desk.needs.badge,desk.needs.seat,desk.needs.tick])
  return out

var failures=0
func check(v,why):
 if not v:
  failures+=1;printerr("HUD OWNED INDEX QA: "+why)
  quit(1);assert(v,why)
func pair(info,news,observer):
 var view=info.duplicate(true)
 if observer:view.watch=false
 var a=Demo.new();a.baseline=true
 var b=Demo.new()
 for g in [a,b]:
  root.add_child(g);g.setup_fixture(view,news)
  g.economy_needs_on=observer
  g.refresh_deck_data()
 return [a,b]
func equal(a,b,why):
 check(a.result()==b.result(),why+" exact visible rows, fog, motion, selection and memory")
 check(a.summary()==b.summary(),why+" exact ordered HUD and observer state")
 for g in [a,b]:
  for key in KEYS:
   for u in g.deck.get(key):
    check(g.units.has(int(u[0])) and is_same(u,g.units[int(u[0])]) and g.own(u),why+" live owned row "+key)
  for bucket in g.deck.held:
   for u in bucket:check(g.units.has(int(u[0])) and is_same(u,g.units[int(u[0])]) and g.own(u),why+" live held row")
func packet(news,rows,gone=[],full=false,fog=null):
 var p=news.duplicate(true)
 p.full=full;p.units=rows.duplicate(true);p.gone=gone.duplicate()
 p.lost=[];p.drain=[]
 p.fog="";p.shade=""
 if fog:
  p.fog=Marshalls.raw_to_base64(fog.get_data())
  var shade=Image.create_empty(fog.get_width(),fog.get_height(),false,Image.FORMAT_LA8)
  p.shade=Marshalls.raw_to_base64(shade.get_data())
 return p
func drive(a,b,p,why,expect=-1):
 for g in [a,b]:
  g.hold_refresh=true
  g.receive(p.duplicate(true))
  g.hold_refresh=false
 if expect>=0:check(b.hud_owned_index.valid==bool(expect),why+" index state before summary")
 for g in [a,b]:g.refresh_deck_data()
 equal(a,b,why)
func behavior(f):
 var games=pair(f.init,f.news,true);var a=games[0];var b=games[1]
 var large=f.news.units.size()>=Index.MIN_VISIBLE
 check(b.hud_owned_index.valid==large,"size gating")
 equal(a,b,"actual full opening")
 var own=f.news.units.filter(func(u):return u[1]=="worker" and int(u[2])==0)
 var foreign=f.news.units.filter(func(u):return u[1]=="worker" and int(u[2])!=0)
 check(own.size()>=2 and foreign.size()>=2,"fixture civilian rows")
 var first=own[0].duplicate(true)
 first[15]="gather";first[26]=1
 var next=own[1].duplicate(true)
 next[0]=99999990;next[15]="return";next[21]=11;next[22]=2
 for g in games:g.selected=[int(own[0][0])]
 drive(a,b,packet(f.news,[first,next],[int(own[1][0])]),"same-count own replacement + selected row job change",1 if large else 0)
 check(b.deck.staff.any(func(u):return int(u[0])==99999990) and not b.deck.staff.any(func(u):return int(u[0])==int(own[1][0])),"live replacement IDs")
 var transfer=foreign[0].duplicate(true);transfer[2]=0
 drive(a,b,packet(f.news,[transfer]),"existing foreign to own original order",0)
 var surrender=transfer.duplicate(true);surrender[2]=foreign[0][2]
 drive(a,b,packet(f.news,[surrender]),"owned to foreign removal",1 if large else 0)
 check(not b.deck.own.any(func(u):return int(u[0])==int(transfer[0])),"foreign never in private HUD")
 var dark=Image.create_empty(int(f.init.n),int(f.init.n),false,Image.FORMAT_L8)
 drive(a,b,packet(f.news,[],[int(first[0])],false,dark),"gone/partial fog selection invalidation",1 if large else 0)
 check(b.selected.is_empty(),"gone selection removed")
 drive(a,b,packet(f.news,f.news.units,[],true,dark),"full restore",0)
 var legacy=packet(f.news,f.news.units,[],true,dark);legacy.erase("full");legacy.erase("gone")
 drive(a,b,legacy,"legacy full packet",0)
 # Dense all-change packet and repeated coalesced deltas trigger cheap fallback.
 var changed=f.news.units.map(func(u):
  var row=u.duplicate(true)
  if row[1]=="worker":row[15]="idle";row[31]="";row[30]=false
  return row)
 drive(a,b,packet(f.news,changed),"dense all-change fallback",0)
 if large:
  check(not b.hud_owned_index.valid and not b.hud_owned_index.can_seed,"dense fallback skips rebuilding membership")
  drive(a,b,packet(f.news,[]),"light packet after dense fallback",0)
  check(b.hud_owned_index.valid,"light packet restores index from authoritative summary")
  for k in 5:
   for g in games:
    g.hold_refresh=true
    g.receive(packet(f.news,[]))
    g.hold_refresh=false
   check(b.hud_owned_index.valid==(k<4),"bounded deferred packet count")
  for g in games:g.refresh_deck_data()
  equal(a,b,"long coalesced burst falls back exactly")
  drive(a,b,packet(f.news,[]),"light packet after deferred burst",0)
  check(b.hud_owned_index.valid,"deferred burst recovers")
 for g in games:g.session.seat=1
 for g in games:g.refresh_deck_data()
 equal(a,b,"seat switch without packet")
 for g in games:g.session.seat=0
 drive(a,b,packet(f.news,f.news.units,[],true),"seat restore full",0)
 # A correction may prune existing native rows before fresh is merged.
 var p=packet(f.news,[],[],false,dark)
 p.correction={"stable":int(first[0]),"restored":[]}
 drive(a,b,p,"incremental replay prune",0)
 check(b.units.keys().all(func(id):return id<=int(first[0])),"replay stable rows only")
 drive(a,b,packet(f.news,f.news.units,[],true),"full replay restore",0)
 # A direct caller never consumes a cached subset even if a fixture mutates
 # a dictionary in place. Production accepted packets use the index only.
 for g in games:
  g.units[99999990]=next.duplicate(true)
  g.deck.update_data()
 check(a.summary()==b.summary() and b.deck.own.any(func(u):return int(u[0])==99999990),"direct caller authoritative fallback")
 for g in games:g.dispose()
func stats(values):
 var a=values.duplicate();a.sort()
 return {"p50":(a[(a.size()-1)/2]+a[a.size()/2])*.5,"p95":a[ceili(a.size()*.95)-1]}
func benchmark(f,observer,every):
 var games=pair(f.init,f.news,observer);var a=games[0];var b=games[1]
 var samples=[[],[]];var usage=[]
 var measured=28 if OS.get_environment("AON_HUD_PROFILE")=="1" else 1
 var warm=8 if measured>1 else 0
 for r in warm+measured:
  for j in ([0,1] if r%2==0 else [1,0]):
   var g=games[j]
   g.reset_pair(f.news)
   var copies=f.deltas.map(func(p):return p.duplicate(true))
   var start=Time.get_ticks_usec()
   for k in copies.size():
    g.hold_refresh=true
    g.receive(copies[k])
    g.hold_refresh=false
    if (k+1)%every==0:g.refresh_deck_data()
   var elapsed=float(Time.get_ticks_usec()-start)/copies.size()
   if r>=warm:
    samples[j].append(elapsed)
    if j==1:usage.append([g.used,g.fallback])
  equal(a,b,"actual repeated coalesced receive")
 print(JSON.stringify({"fixture":"actual current native receive + HUD, other native presentation stubbed","map":f.init.n,"seats":f.init.players.size(),"observer":observer,"summaryEveryPackets":every,"baselineUsecPerPacket":stats(samples[0]),"candidateUsecPerPacket":stats(samples[1]),"indexUse":usage[-1],"pairedSamples":measured,"orderedParity":true}))
 for g in games:g.dispose()
func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for name in ["small","medium","colossal"]:
  var f=JSON.parse_string(FileAccess.get_file_as_string(path.path_join(name+".json")))
  check(f.deltas.size()==8,"actual local TCP delta series")
  behavior(f)
  for every in [1,2,4,8]:
   benchmark(f,false,every);benchmark(f,true,every)
  if name=="colossal" and OS.get_environment("AON_HUD_PROFILE")=="1":
   var dense=f.duplicate(true)
   dense.deltas=[]
   for k in 8:dense.deltas.append(packet(f.news,f.news.units))
   print("DENSE staged all-change packet diagnostic; not an actual TCP delta stream")
   benchmark(dense,false,1);benchmark(dense,true,8)
  await process_frame
 if failures:quit(1)
 else:
  print("PASS actual native HUD ownership index, ordered current rows, privacy, fallback, live coalesced receives")
  quit()
