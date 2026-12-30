extends SceneTree
# QA only: actual bridge civilian row payloads, native JSON/index and main
# receive rows/panel stages. No frame rendering, model work or fog profiling.
const SnapshotTest=preload("res://tools/snapshot_reconcile_performance.gd")
const Intake=preload("res://intake.gd")
var failures=0

func check(v,why):
 if not v:
  failures+=1
  printerr("NATIVE DATA QA: "+why)
  quit(1)
  assert(v,why)

func stats(values):
 var a=values.duplicate()
 a.sort()
 var n=a.size()
 check(n>0,"nonempty descriptive samples")
 return {"p50":(float(a[(n-1)/2])+float(a[n/2]))/2.0,"p95":a[ceili(float(n)*.95)-1],"max":a[-1]}

func elapsed(start):
 return Time.get_ticks_usec()-start

func load_wire(path):
 var data=[]
 var f=FileAccess.open(path,FileAccess.READ)
 check(f!=null,"actual recorded bridge JSON lines")
 while not f.eof_reached():
  var line=f.get_line()
  if not line.is_empty():data.append(line.to_utf8_buffer())
 return data

func parse_exact(line):
 return JSON.parse_string(line.get_string_from_utf8())

func deck_data(g):
 var d=g.deck
 return [d.own,d.staff,d.troops,d.idle,d.stalled,d.production,d.construction,d.installations,d.totals,d.hauling,d.held]

func own_worker_ids(g):
 var out=[]
 for id in g.units:
  var u=g.units[id]
  if u[1]=="worker" and g.own(u):out.append(id)
 return out

func make_game(info,news,local):
 var context=info.duplicate(true)
 if local:context.watch=false
 var g=SnapshotTest.SnapshotGame.new()
 g.scan_all=false
 root.add_child(g)
 g.setup_fixture(context,news)
 return g

func check_packet(line,expect):
 var p=parse_exact(line)
 check(p is Dictionary and p.units==expect.units and p.tick==expect.tick,"actual JSON packet rows and tick")
 var rows=Intake.new_rows(p)
 check(rows.size()==p.units.size(),"actual row IDs unique")
 for u in p.units:
  check(rows.has(int(u[0])) and is_same(rows[int(u[0])],u),"native index preserves row references")
 return p

func profile_worker(wires,expected,label,info):
 var parsed_times=[];var index_times=[];var combined=[]
 var total_bytes=0;var row_count=0
 for i in wires.size():
  var p=check_packet(wires[i],expected[i])
  total_bytes+=wires[i].size()
  row_count+=p.units.size()
 var reps=36
 for j in range(6+reps):
  var parse_usec=0;var index_usec=0;var actual=[]
  for line in wires:
   var t=Time.get_ticks_usec()
   var p=parse_exact(line)
   parse_usec+=elapsed(t)
   t=Time.get_ticks_usec()
   p.rows=Intake.new_rows(p)
   index_usec+=elapsed(t)
   actual.append(p)
  for i in actual.size():
   check(actual[i].units==expected[i].units and actual[i].tick==expected[i].tick,"exact worker-path rows/tick")
   check(actual[i].rows.keys()==Intake.new_rows(expected[i]).keys(),"exact worker-path ordered index")
  if j>=6:
   parsed_times.append(float(parse_usec)/wires.size())
   index_times.append(float(index_usec)/wires.size())
   combined.append(float(parse_usec+index_usec)/wires.size())
 print(JSON.stringify({"fixture":"actual civilian JSON worker-stage equivalents (no fog decoding)","label":label,"map":info.n,"seats":info.players.size(),"packets":wires.size(),"wireBytes":total_bytes,"changedRows":row_count,"warmup":6,"samples":reps,"jsonUtf8ParseUsecPerPacket":stats(parsed_times),"nativeIndexUsecPerPacket":stats(index_times),"combinedUsecPerPacket":stats(combined),"exactOrderedIndex":true,"actualThread":"production Intake.work off-main; isolated headless operation elapsed, not thread scheduling/CPU/FPS"}))

func profile_apply(info,news,expected,wires,local):
 var a=make_game(info,news,local)
 var b=make_game(info,news,local)
 var context=info.duplicate(true)
 if local:context.watch=false
 var n=expected.size()
 var names=["thread-preindexed","existing-fallback-index-in-main"]
 var rows=[[],[]];var panel=[[],[]]
 var all_usec=[[],[]]
 var ratio=[];var total_rows_copied=0;var total_selected=0
 var known={}
 for u in news.units:known[int(u[0])]=true
 for p in expected:
  total_rows_copied+=known.size()
  for u in p.units:known[int(u[0])]=true
  for id in p.gone:known.erase(int(id))
 var own_count=0
 for j in range(5+24):
  var pair=[0.,0.]
  for k in ([0,1] if j%2==0 else [1,0]):
   var g=a if k==0 else b
   g.prepare_repeat(context,news)
   g.selected=own_worker_ids(g) if local else []
   own_count=g.selected.size()
   # Parse and optional worker index outside timed native receive.
   var packets=[]
   for line in wires:
    var p=parse_exact(line)
    if k==0:p.rows=Intake.new_rows(p)
    packets.append(p)
   var t=Time.get_ticks_usec()
   for p in packets:g.receive(p)
   var usec=elapsed(t)
   check(g.intel_calls==n and g.scanned==0,"actual no-gone path remains active")
   check(g.selected.size()==own_count,"all legit selected own civilian IDs remain")
   check(g.laps.has("  rows") and g.laps.has("  panel"),"actual native row and panel lap counters")
   if j>=5:
    rows[k].append(float(g.laps["  rows"][0])/n)
    panel[k].append(float(g.laps["  panel"][0])/n)
    all_usec[k].append(float(usec)/n)
    pair[k]=float(g.laps["  rows"][0])
  check(a.result()==b.result(),"actual full native state, motion frame, row/selection order, resource memory equality")
  check(deck_data(a)==deck_data(b),"actual ordered coalesced HUD summary equality")
  if j>=5:ratio.append(pair[1]/maxf(pair[0],1.))
 total_selected=own_count*n
 print(JSON.stringify({"fixture":"actual civilian delta main receive, no rendering; row/panel stage counters only","context":"staged fully observed local civilian selection" if local else "actual Watch empty selection","map":info.n,"seats":info.players.size(),"initialRows":news.units.size(),"changedRows":expected.map(func(p):return p.units.size()),"packets":n,"copiedPreviousDictionaryEntries":total_rows_copied,"indexedRows":expected.reduce(func(s,p):return s+p.units.size(),0),"selectedFilterEntries":total_selected,"ownedSelected":own_count,"warmup":5,"samples":24,"modes":names,"mainRowsUsecPerPacket":rows.map(stats),"mainPanelUsecPerPacket":panel.map(stats),"fullReceiveHeadlessUsecPerPacket":all_usec.map(stats),"fallbackToPreindexedRowsRatio":stats(ratio),"exactOrderedMainState":true,"warning":"full receive contains other existing headless stub stages; only row/panel isolated counters used for conclusions, no frame or FPS claim"}))
 # Actual selected.filter expression, no candidate or altered membership logic.
 var selection=a.selected.duplicate()
 var selection_times=[];var count_times=[]
 var selected_count=a.selection_count(selection)
 for j in range(6+36):
  var sum=0
  var csum=0
  var keep
  var c=0
  for q in 80:
   var t=Time.get_ticks_usec()
   keep=selection.filter(func(id):return a.units.has(id))
   sum+=elapsed(t)
   t=Time.get_ticks_usec()
   c=a.selection_count(selection)
   csum+=elapsed(t)
  check(keep==selection and c==selected_count,"exact original selected filter/count")
  if j>=6:
   selection_times.append(float(sum)/80.)
   count_times.append(float(csum)/80.)
 print(JSON.stringify({"fixture":"actual native selected filter/count expression only","context":"local owned workers" if local else "empty Watch","map":info.n,"seats":info.players.size(),"selected":selection.size(),"callsPerSample":80,"warmup":6,"samples":36,"filterUsec":stats(selection_times),"countUsec":stats(count_times),"exactSelectionOrder":true}))
 # Exact existing deck summary independent cost on current full current rows;
 # local observer off/on explicitly stages the client-only setting.
 var modes=[false,true] if local else [false]
 for active in modes:
  a.economy_needs_on=active
  a.refresh_deck_data()
  var fingerprint=deck_data(a)
  var tms=[]
  for j in range(5+36):
   var t=Time.get_ticks_usec()
   for q in 12:a.refresh_deck_data()
   var usec=elapsed(t)
   check(deck_data(a)==fingerprint,"exact repeated current ordered HUD summary")
   if j>=5:tms.append(float(usec)/12.)
  for u in a.deck.own:check(a.units.has(int(u[0])) and is_same(a.units[int(u[0])],u),"actual current live row references")
  print(JSON.stringify({"fixture":"native exact current coalesced HUD data rebuild independent","context":"local" if local else "Watch","economyObserverEnabled":active,"map":info.n,"seats":info.players.size(),"rows":a.units.size(),"owned":a.deck.own.size(),"warmup":5,"samples":36,"callsPerSample":12,"hudUsec":stats(tms),"exactOrderedSummaryAndLiveRows":true}))
 a.dispose();b.dispose()

func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for name in ["small","colossal"]:
  var fixture=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(name+".json")))
  var wires=load_wire(dir.path_join(name+".wire"))
  var info=fixture.init;var news=fixture.news;var deltas=fixture.deltas
  check(wires.size()==deltas.size()+1 and deltas.size()==8 and news.full,"actual full and eight deltas")
  check(deltas.all(func(p):return not p.full and p.gone.is_empty() and p.fog.is_empty() and p.fx.is_empty() and p.lost.is_empty() and p.get("drain",[]).is_empty() and not p.has("correction")),"actual unchanged visibility/resource/no-effect/no-gone delta series")
  check(news.units.filter(func(u):return u[1]=="worker").size()==(30 if name=="small" else 2000),"actual authored worker count")
  profile_worker([wires[0]],[news],"initial full packet",info)
  profile_worker(wires.slice(1),deltas,"actual active deltas",info)
  profile_apply(info,news,deltas,wires.slice(1),false)
  profile_apply(info,news,deltas,wires.slice(1),true)
  await process_frame
 if failures:quit(1)
 else:
  print("PASS exact current native civilian JSON/index/main receive/selection/HUD stage profile, no product edits")
  quit()
